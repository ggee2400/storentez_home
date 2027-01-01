"""Warm missing mirror assets ahead of traffic; never overwrite local custom assets."""
import argparse
import html
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

from mirror import ROOT, SITE, ASSETS, CDN, asset_path, download_asset

PATTERN = re.compile(r"""(?:https://framerusercontent\.com|)/_assets/[^<>"'\x60\s\\(),;]+""")
LOCAL = re.compile(r"""/_assets/[^<>"'\x60\s\\(),;]+""")
EXTENSIONS = {".js",".mjs",".css",".json",".svg",".woff",".woff2",".png",".jpg",".jpeg",".webp",".avif",".gif",".ico",".wasm",".framercms",".mp4",".webm"}

def clean(url):
    url = html.unescape(url).rstrip("\x60\\")
    if url.startswith("/_assets/"):
        url = CDN + url[len("/_assets"):]
    p = urlsplit(url)
    if p.scheme != "https" or p.netloc != "framerusercontent.com" or len(url) > 1800:
        return None
    if p.path.startswith(("/showcase/","/brand/")) or Path(p.path).suffix.lower() not in EXTENSIONS:
        return None
    try:
        asset_path(url)
    except ValueError:
        return None
    return url

def discover():
    urls = set()
    manifest = ROOT / "manifest.json"
    if manifest.is_file():
        for item in json.loads(manifest.read_text()).get("failed_assets", []):
            u = clean(item.get("url",""))
            if u:
                urls.add(u)
    files = list(SITE.rglob("*.html")) + list(ASSETS.rglob("*.mjs")) + list(ASSETS.rglob("*.css"))
    for file in files:
        if file.stat().st_size > 8 * 1024 * 1024:
            continue
        for match in LOCAL.finditer(file.read_text(errors="replace")):
            u = clean(match.group())
            if u:
                urls.add(u)
    return sorted(u for u in urls if not asset_path(u).is_file())

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=600)
    parser.add_argument("--workers", type=int, default=5)
    args = parser.parse_args()
    urls = discover()
    selected = urls[:max(0, min(args.limit, 3000))]
    print("Missing cacheable assets:", len(urls), "| attempting:", len(selected), flush=True)
    def one(url):
        _, err = download_asset(url, timeout=(4, 10))
        return not bool(err)
    count = 0
    with ThreadPoolExecutor(max_workers=max(1,min(args.workers,8))) as pool:
        for i, ok in enumerate(pool.map(one, selected), 1):
            count += ok
            if i % 25 == 0:
                print("Processed:", i, "cached:", count, flush=True)
    print("ASSET_WARMUP_COMPLETE", "cached:", count, "unavailable:", len(selected)-count, flush=True)

if __name__ == "__main__":
    main()
