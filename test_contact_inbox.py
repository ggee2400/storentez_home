import io
import sqlite3
import tempfile
import unittest
from pathlib import Path
from flask import Flask
from contact_inbox import contact

class ContactInboxTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "test.sqlite3"
        self.app = Flask(__name__)
        self.app.config.update(TESTING=True, CONTACT_DB=str(self.path),
                               MAX_CONTENT_LENGTH=32 * 1024 * 1024)
        self.app.register_blueprint(contact)
        self.client = self.app.test_client()
        self.data = dict(name="Test User", email="test@example.com",
                         company="Example", phone="123456789",
                         message="Quote for school management", project="school")

    def tearDown(self):
        self.tmp.cleanup()

    def test_submission_with_attachment(self):
        result = self.client.post("/api/contact", data={
            **self.data, "attachments": (io.BytesIO(b"sample"), "brief.txt")
        }, content_type="multipart/form-data")
        self.assertEqual(result.status_code, 201)
        self.assertTrue(result.json["ok"])
        with sqlite3.connect(self.path) as db:
            self.assertEqual(db.execute("SELECT project FROM contact_requests").fetchone()[0], "school")
            self.assertEqual(db.execute("SELECT filename,content FROM contact_attachments").fetchone(), ("brief.txt", b"sample"))

    def test_rejects_executable(self):
        result = self.client.post("/api/contact", data={
            **self.data, "attachments": (io.BytesIO(b"sample"), "bad.exe")
        }, content_type="multipart/form-data")
        self.assertEqual(result.status_code, 400)
        self.assertFalse(self.path.exists())

    def test_invalid_email(self):
        result = self.client.post("/api/contact", data={**self.data, "email":"invalid"},
                                  content_type="multipart/form-data")
        self.assertEqual(result.status_code, 400)

    def test_cross_site_rejected(self):
        result = self.client.post("/api/contact", data=self.data,
                                  content_type="multipart/form-data",
                                  headers={"Origin":"https://unrelated.example"})
        self.assertEqual(result.status_code, 403)

if __name__ == "__main__":
    unittest.main()
