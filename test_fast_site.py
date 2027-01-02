import unittest
import json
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
                    self.assertEqual(response.status_code,404 if path == '/404' else 200)
                    soup = BeautifulSoup(response.data,"html.parser")
                    if path != "/power-ups":
                        self.assertIsNone(soup.select_one("script[data-framer-bundle]"))
                        self.assertFalse([a for a in soup.select("a[href]") if a.get_text(strip=True) == "404"])
                        self.assertIsNotNone(soup.select_one('script[src="/_assets/showcase/site-motion.mjs"]'))
                        for tag in soup.select("[data-stz-enter]"):
                            self.assertTrue(tag.has_attr("data-stz-preset") or tag.has_attr("data-stz-appear-key"))
                    self.assertIsNotNone(soup.select_one("#stz-no-error-nav"))
                    if path == "/contact":
                        self.assertTrue(soup.select("form.framer-q62u99 button[type=submit]"))
                        self.assertEqual(len(soup.select('[data-framer-name="question"]')),5)
                    if path == "/waitlist":
                        self.assertTrue(soup.select("form.framer-bnswu1 input[type=email]"))
                    if path != "/power-ups" and path != "/404":
                        self.assertTrue(soup.select('img[src^="/_fast-assets/"]') or soup.select('link[href^="/_fast-assets/"]'))
        with client.get("/") as response:
            soup = BeautifulSoup(response.data,"html.parser")
            self.assertIsNotNone(soup.select_one("#stz-canonical-home-nav"))
            self.assertIsNotNone(soup.select_one('[data-framer-name="Client Section"] > storentez-countries'))
            self.assertTrue(all(a.get("href")=="/" for a in soup.select('a.framer-17grir, a[data-framer-name="Footer Logo"]')))
            self.assertGreater(len(soup.select("[data-stz-enter]")),20)
            self.assertTrue(soup.select("[data-stz-word]"))
            self.assertTrue(soup.select(".framer-1a6stmn[data-stz-loop]"))
            original = BeautifulSoup((root/"site"/"index.html").read_text(),"html.parser")
            captured = json.loads(original.select_one("#__framer__appearAnimationsContent").string)
            restored = json.loads(soup.select_one("#stz-original-appear").string)["presets"]
            self.assertEqual(captured,restored)
            self.assertEqual(restored["naz84"]["igtmte"]["animate"]["transition"]["delay"],.1)
            self.assertEqual(restored["naz84"]["default"]["animate"]["transition"]["delay"],.2)
            self.assertEqual(json.loads(soup.select_one(".framer-1a6stmn[data-stz-loop]")["data-stz-loop"])["seconds"],5)
            footer = soup.select_one(".framer-1av08z4[data-stz-preset]")
            self.assertIsNotNone(footer)
            self.assertEqual(json.loads(footer["data-stz-preset"])["desktop"]["delay"],1)
        with client.get("/this-page-does-not-exist/test") as response:
            self.assertEqual(response.status_code,404)
            self.assertIn("no-store",response.headers["Cache-Control"])
            soup = BeautifulSoup(response.data,"html.parser")
            self.assertIsNotNone(soup.select_one("#stz-no-error-nav"))
            self.assertFalse([a for a in soup.select("a[href]") if a.get_text(strip=True) == "404"])
        with client.get("/api/project-assistant") as response:
            self.assertNotIn("provider",response.json)
        with client.get("/_assets/showcase/ai-experience.mjs") as response:
            self.assertNotIn(b"gemini",response.data.lower())
            self.assertIn(b"liquidTiles(open)",response.data)
            self.assertIn(b"liquid-tile",response.data)
            self.assertIn(b"liquid-sheen",response.data)
            self.assertNotIn(b"journal-cover",response.data)
            self.assertNotIn(b"paper-fold",response.data)
        with client.get("/_assets/showcase/fast-home.mjs") as response:
            self.assertEqual(response.status_code,200)
            self.assertIn(b"stz-original-accordion-motion",response.data)
            self.assertIn(b"duration:600,bounce:.2",response.data)
            self.assertIn(b"stiffness:300,damping:40,mass:1",response.data)
        with client.get("/_assets/showcase/original-motion-engine.mjs") as response:
            self.assertEqual(response.status_code,200)
            self.assertIn(b"animateAppearEffects",response.data)
        with client.get("/chat-privacy") as response:
            self.assertNotIn(b"gemini",response.data.lower())
            self.assertIn(b"third-party AI service",response.data)

if __name__ == "__main__":
    unittest.main()
