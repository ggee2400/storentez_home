import unittest
from pathlib import Path
from bs4 import BeautifulSoup
from app import app

class BlogPagesTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.blog_dir = Path(__file__).resolve().parent / "site" / "blog"

    def test_blog_listing_includes_every_local_article(self):
        response = self.client.get("/blog")
        self.assertEqual(response.status_code, 200)
        soup = BeautifulSoup(response.data, "html.parser")
        links = {a["href"] for a in soup.select('[data-framer-name="Blog Section"] a[href]')}
        expected = {"/blog/" + p.parent.name for p in self.blog_dir.glob("*/index.html")}
        self.assertGreaterEqual(len(expected), 8)
        self.assertTrue(expected.issubset(links), expected - links)
        self.assertIsNone(soup.select_one("script[data-framer-bundle]"))
        self.assertIsNotNone(soup.select_one("#stz-blog-mobile-menu"))

    def test_all_articles_are_readable_without_hydration(self):
        for p in self.blog_dir.glob("*/index.html"):
            with self.subTest(slug=p.parent.name):
                response = self.client.get("/blog/" + p.parent.name)
                self.assertEqual(response.status_code, 200)
                soup = BeautifulSoup(response.data, "html.parser")
                detail = soup.select_one('[data-framer-name="Blog Detail"]')
                self.assertIsNotNone(detail)
                self.assertTrue(detail.select_one("h1").get_text(strip=True))
                self.assertGreater(len(detail.get_text(strip=True)), 200)
                self.assertIsNone(soup.select_one("script[data-framer-bundle]"))
                for span in detail.select("h1 span[style]"):
                    self.assertNotIn("opacity:0.001", span["style"])
                self.assertIsNotNone(soup.select_one('a[href="/blog"]'))

    def test_trailing_slash_links_are_normalized(self):
        response = self.client.get("/blog/")
        self.assertEqual(response.status_code, 200)
        soup = BeautifulSoup(response.data, "html.parser")
        self.assertIsNotNone(soup.select_one('a[href="/about"]'))
        self.assertIsNotNone(soup.select_one('a[href="/blog"]'))

if __name__ == "__main__":
    unittest.main()
