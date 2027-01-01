import gzip
import unittest
from unittest.mock import patch
from app import app

class PublicPerformanceTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_homepage_compression(self):
        with self.client.get("/") as plain, self.client.get("/",headers={"Accept-Encoding":"gzip"}) as zipped:
            self.assertEqual(zipped.status_code,200)
            self.assertEqual(zipped.headers.get("Content-Encoding"),"gzip")
            self.assertEqual(gzip.decompress(zipped.data),plain.data)
            self.assertLess(len(zipped.data),len(plain.data))
            self.assertIn("Accept-Encoding",zipped.headers.get("Vary",""))
            etag = zipped.headers["ETag"]
        with self.client.get("/",headers={"Accept-Encoding":"gzip","If-None-Match":etag}) as cached:
            self.assertEqual(cached.status_code,304)

    def test_public_asset_cache_and_private_api(self):
        with self.client.get("/_assets/showcase/projects.mjs",headers={"Accept-Encoding":"gzip"}) as asset:
            self.assertEqual(asset.status_code,200)
            self.assertEqual(asset.headers.get("Content-Encoding"),"gzip")
            self.assertIn("max-age=0",asset.headers["Cache-Control"])
            self.assertIn("no-cache",asset.headers["Cache-Control"])
        with self.client.get("/api/project-assistant") as api:
            self.assertEqual(api.headers["Cache-Control"],"no-store")
            self.assertNotIn("Content-Encoding",api.headers)

    def test_missing_local_asset_never_downloaded(self):
        with patch("app.download_asset") as download:
            with self.client.get("/_assets/showcase/nonexistent.webp") as response:
                self.assertEqual(response.status_code,404)
            download.assert_not_called()

if __name__ == "__main__":
    unittest.main()
