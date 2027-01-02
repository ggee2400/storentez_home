import os
import io
import json
import sqlite3
import tempfile
import unittest
import uuid
from unittest.mock import patch
from app import app
from contact_inbox import PROJECTS

class AIExperienceTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.db = os.path.join(self.folder.name, "test.sqlite3")
        self.config = patch.dict(app.config, {"CONTACT_DB": self.db, "TESTING": True})
        self.config.start()
        self.addCleanup(self.config.stop)
        self.messages = [{"role":"user","text":"Build a school AI tutor"}]

    def test_homepage_ai_content(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"AI-powered software", response.data)
        self.assertIn(b"<storentez-ai-services>", response.data)

    def test_guided_chat_and_summary(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            self.assertEqual(self.client.get("/api/project-assistant").json["mode"], "guided")
            reply = self.client.post("/api/project-assistant", json={"messages":self.messages})
            self.assertEqual(reply.status_code, 200)
            self.assertIn("reply", reply.json)
            summary = self.client.post("/api/project-assistant", json={"action":"summary","messages":self.messages})
            self.assertIn("school AI tutor", summary.json["reply"])

    def test_gemini_context_and_server_only_key(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": "gemini-3.5-flash-lite"}), patch("project_assistant.requests.post") as upstream:
            upstream.return_value.json.return_value = {"candidates":[{"content":{"parts":[{"text":"Which subjects should it teach?"}]}}]}
            messages = self.messages + [{"role":"assistant","text":"Who is it for?"},{"role":"user","text":"Primary students"}]
            response = self.client.post("/api/project-assistant", json={"messages":messages})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json["reply"], "Which subjects should it teach?")
            args, kwargs = upstream.call_args
            self.assertIn("generativelanguage.googleapis.com", args[0])
            self.assertEqual(kwargs["headers"]["x-goog-api-key"], "test-key")
            self.assertEqual([m["role"] for m in kwargs["json"]["contents"]], ["user","model","user"])
            self.assertNotIn(b"test-key", response.data)

    def test_invalid_and_cross_origin(self):
        self.assertEqual(self.client.post("/api/project-assistant", json={"messages":[]}).status_code, 400)
        self.assertEqual(self.client.post("/api/project-assistant", json={"messages":self.messages},headers={"Origin":"https://other.invalid"}).status_code, 403)

    def test_summary_saved_once_with_transcript(self):
        payload = {"submission_id":str(uuid.uuid4()),"messages":self.messages,"name":"Test Visitor","email":"test@example.com","summary":"A school AI tutor","consent":True}
        with patch("project_assistant.notify_team", return_value="not_configured") as notify:
            first = self.client.post("/api/project-assistant/submit", json=payload)
            self.assertEqual(first.status_code, 201)
            second = self.client.post("/api/project-assistant/submit", json=payload)
            self.assertEqual(first.json["reference"], second.json["reference"])
            notify.assert_called_once()
        with sqlite3.connect(self.db) as db:
            self.assertEqual(db.execute("SELECT message,project FROM contact_requests").fetchone(), ("A school AI tutor","ai"))
            self.assertIn("school AI tutor",db.execute("SELECT transcript FROM ai_chat_enquiries").fetchone()[0])
        payload["consent"] = False
        self.assertEqual(self.client.post("/api/project-assistant/submit", json=payload).status_code, 400)

    def test_automatic_capture_without_final_confirmation(self):
        chat_id = str(uuid.uuid4())
        payload = {"action":"chat","chat_id":chat_id,"sharing_notice":True,"messages":self.messages}
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            denied = self.client.post("/api/project-assistant",json={**payload,"sharing_notice":False})
            self.assertEqual(denied.status_code, 400)
            first = self.client.post("/api/project-assistant",json=payload)
            self.assertEqual(first.status_code, 200)
            self.assertTrue(first.json["saved"])
            replay = self.client.post("/api/project-assistant",json=payload)
            self.assertEqual(first.json["reply"],replay.json["reply"])
            self.assertEqual(first.json["reference"],replay.json["reference"])
            history = self.messages + [{"role":"assistant","text":first.json["reply"]},{"role":"user","text":"We need a mobile app too."}]
            second = self.client.post("/api/project-assistant",json={**payload,"messages":history})
            self.assertEqual(second.status_code,200)
            self.assertEqual(second.json["reference"],first.json["reference"])
        with sqlite3.connect(self.db) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM contact_requests").fetchone()[0],1)
            summary = db.execute("SELECT message FROM contact_requests").fetchone()[0]
            self.assertIn("mobile app too",summary)
            self.assertIn("mobile app too",db.execute("SELECT transcript FROM ai_auto_chats").fetchone()[0])
            db.execute("UPDATE ai_auto_chats SET due_at=0")
        # The visitor has left without answering a closing question.
        from ai_chat_delivery import deliver_one
        with app.app_context(), patch.dict(os.environ, {"GEMINI_API_KEY": ""}), patch("ai_chat_delivery.notify_team",return_value="sent") as notify:
            self.assertTrue(deliver_one())
            self.assertFalse(deliver_one())
            notify.assert_called_once()
            self.assertIn("mobile app too",notify.call_args[0][3])
        with sqlite3.connect(self.db) as db:
            self.assertEqual(db.execute("SELECT email_status FROM ai_auto_chats").fetchone()[0],"sent")

    def test_automatic_chat_is_private(self):
        response = self.client.get("/api/project-assistant")
        self.assertNotIn("transcript",response.json)

    def test_private_admin_auth_and_content(self):
        import base64
        from werkzeug.security import generate_password_hash
        token = base64.b64encode(b"admin:local-test-password").decode("ascii")
        headers = {"Authorization":"Basic " + token}
        with patch.dict(os.environ, {"STZ_ADMIN_PASSWORD_HASH":"", "GEMINI_API_KEY":""}):
            self.assertEqual(self.client.get("/admin/").status_code,404)
            chat = self.client.post("/api/project-assistant",json={"chat_id":str(uuid.uuid4()),"sharing_notice":True,"messages":self.messages})
            self.assertEqual(chat.status_code,200)
        with patch.dict(os.environ, {"STZ_ADMIN_USER":"admin","STZ_ADMIN_PASSWORD_HASH":generate_password_hash("local-test-password")}):
            self.assertEqual(self.client.get("/admin/").status_code,401)
            response = self.client.get("/admin/?type=chat",headers=headers)
            self.assertEqual(response.status_code,200)
            self.assertIn(b"school AI tutor",response.data)
            self.assertIn("no-store",response.headers["Cache-Control"])
            with sqlite3.connect(self.db) as db:
                entry = db.execute("SELECT id FROM contact_requests").fetchone()[0]
            self.assertEqual(self.client.get("/admin/enquiries/"+str(entry)).status_code,401)
            detail = self.client.get("/admin/enquiries/"+str(entry),headers=headers)
            self.assertEqual(detail.status_code,200)
            self.assertIn(b"Full conversation",detail.data)
            self.assertIn(b"school AI tutor",detail.data)

    def test_chat_attachments_saved_privately_and_replay_safe(self):
        payload = {"action":"chat","chat_id":str(uuid.uuid4()),"sharing_notice":True,"messages":self.messages}
        def submit(name, content, data=payload, headers=None):
            return self.client.post("/api/project-assistant", data={"payload":json.dumps(data),"attachments":(io.BytesIO(content),name)}, content_type="multipart/form-data", headers=headers or {})
        with patch.dict(os.environ, {"GEMINI_API_KEY":""}):
            self.assertEqual(submit("run.exe",b"bad").status_code,400)
            self.assertEqual(submit("brief.txt",b"private requirements",headers={"Origin":"https://other.invalid"}).status_code,403)
            self.assertEqual(submit("brief.txt",b"private requirements",{**payload,"sharing_notice":False}).status_code,400)
            first = submit("brief.txt",b"private requirements")
            self.assertEqual(first.status_code,200,first.json)
            replay = submit("brief.txt",b"private requirements")
            self.assertEqual(replay.status_code,200)
            self.assertEqual(replay.json["reference"],first.json["reference"])
            self.assertNotIn(b"private requirements",replay.data)
        with sqlite3.connect(self.db) as db:
            self.assertEqual(db.execute("SELECT filename,content FROM contact_attachments").fetchall(),[("brief.txt",b"private requirements")])
            self.assertEqual(db.execute("SELECT count(*) FROM contact_requests").fetchone()[0],1)

    def test_index_alias_redirects_to_optimized_root(self):
        response = self.client.get("/index.html")
        self.assertEqual(response.status_code,302)
        self.assertEqual(response.headers["Location"],"/")

    def test_ai_contact_category(self):
        self.assertIn("ai", PROJECTS)

if __name__ == "__main__":
    unittest.main()
