import os
import unittest
from unittest.mock import patch
from app import app
from contact_inbox import PROJECTS

class AIExperienceTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_homepage_ai_content(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"AI-powered software", response.data)
        self.assertIn(b"<storentez-ai-services>", response.data)

    def test_guided_mode_without_credentials(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "", "OPENAI_MODEL": ""}):
            self.assertEqual(self.client.get("/api/project-assistant").json["mode"], "guided")
            self.assertEqual(self.client.post("/api/project-assistant", json={"idea":"AI assistant"}).status_code, 503)

    def test_live_mode_validation(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-not-a-real-key", "OPENAI_MODEL": "test"}):
            self.assertEqual(self.client.get("/api/project-assistant").json["mode"], "ai")
            self.assertEqual(self.client.post("/api/project-assistant", json={"idea":""}).status_code, 400)
            self.assertEqual(self.client.post("/api/project-assistant", json={"idea":"AI"},headers={"Origin":"https://other.invalid"}).status_code, 403)

    def test_ai_contact_category(self):
        self.assertIn("ai", PROJECTS)

if __name__ == "__main__":
    unittest.main()
