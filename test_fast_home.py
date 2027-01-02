import re
import unittest
import tempfile
from pathlib import Path
from unittest.mock import patch
from bs4 import BeautifulSoup
import build_fast_home as builder
from app import app

class FastHomeTest(unittest.TestCase):
    def test_builder(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            with patch.object(builder,"PUBLIC",folder/"media"), patch.object(builder,"OUTPUT",folder/"home.html"):
                builder.build()
                soup = BeautifulSoup(builder.OUTPUT.read_text(),"html.parser")
                self.assertIsNotNone(soup.select_one("h1"))
                self.assertIn("Build", soup.h1.get_text())
                self.assertIsNone(soup.select_one("script[data-framer-bundle]"))
                self.assertIsNone(soup.select_one('link[rel="modulepreload"]'))
                self.assertIsNotNone(soup.select_one("storentez-projects"))
                self.assertIsNotNone(soup.select_one("storentez-ai-services"))
                menu = soup.select_one("#stz-fast-menu")
                self.assertIsNotNone(menu)
                self.assertEqual([a.get_text(strip=True) for a in menu.select("a[href]")], ["About", "Blog", "Updates", "Contact", "Solutions"])
                self.assertIsNotNone(menu.select_one(".framer-v-3z45sm"))
                self.assertIsNotNone(soup.select_one("[data-stz-native-nav] .framer-116ya7h"))
                self.assertIsNotNone(soup.select_one("#stz-original-nav-style"))
                self.assertIsNotNone(soup.select_one('script[src="/_assets/showcase/fast-home.mjs"]'))
                self.assertTrue(soup.select('img[loading="lazy"]'))
                self.assertTrue(soup.select('img[fetchpriority="high"]'))
                self.assertEqual(len(soup.select("[data-stz-veins] .stz-vein-svg")),6)
                self.assertEqual(len(soup.select(".stz-vein-track")),6)
                self.assertEqual(len(soup.select(".stz-vein-pulse[pathlength=\"100\"]")),6)
                self.assertEqual(len(soup.select(".stz-vein-pulse[data-reverse]")),5)
                self.assertIsNotNone(soup.select_one("#stz-integration-vein-style"))
                self.assertTrue(list(builder.PUBLIC.glob("*")))
                for file in builder.PUBLIC.iterdir():
                    self.assertRegex(file.name,r"^[a-f0-9]{32}\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?)$")
    def test_classic_recovery(self):
        with app.test_client().get("/?classic=1") as response:
            self.assertEqual(response.status_code,200)
            self.assertIn(b"data-framer-bundle",response.data)
    def test_public_fast_asset_path(self):
        with app.test_client().get("/_fast-assets/secret.env") as response:
            self.assertEqual(response.status_code,404)

if __name__ == "__main__":
    unittest.main()
