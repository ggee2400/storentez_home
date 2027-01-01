import unittest
from pathlib import Path
from bs4 import BeautifulSoup
from app import app

class FastSiteTest(unittest.TestCase):
    def test_all_built_pages(self):
        root = Path(__file__).resolve().parent
        if not (root / "fast-assets-map.json").is_file():
            self.skipTest("Run build_fast_home.py --all first")
        client = app.test_client()
        for source in (root / "site").rglob("index.html"):
            path = "/" if source.parent == root / "site" else "/" + source.parent.relative_to(root / "site").as_posix()
            with self.subTest(path=path):
                with client.get(path, headers={"Accept-Encoding":"identity"}) as response:
                    self.assertEqual(response.status_code,200)
                    soup = BeautifulSoup(response.data,"html.parser")
                    if path != "/power-ups":
                        self.assertIsNone(soup.select_one("script[data-framer-bundle]"))
                    if path == "/contact":
                        self.assertTrue(soup.select("form.framer-q62u99 button[type=submit]"))
                        self.assertEqual(len(soup.select('[data-framer-name="question"]')),5)
                    if path == "/waitlist":
                        self.assertTrue(soup.select("form.framer-bnswu1 input[type=email]"))
                    if path != "/power-ups" and path != "/404":
                        self.assertTrue(soup.select('img[src^="/_fast-assets/"]') or soup.select('link[href^="/_fast-assets/"]'))
        with client.get("/api/project-assistant") as response:
            self.assertNotIn("provider",response.json)
        with client.get("/_assets/showcase/ai-experience.mjs") as response:
            self.assertNotIn(b"gemini",response.data.lower())
        with client.get("/chat-privacy") as response:
            self.assertNotIn(b"gemini",response.data.lower())
            self.assertIn(b"third-party AI service",response.data)

if __name__ == "__main__":
    unittest.main()
