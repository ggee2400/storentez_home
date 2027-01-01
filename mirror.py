import re
import os
import tempfile
import json
import time
import hashlib
import mimetypes
import html
from pathlib import Path
from collections import deque
from urllib.parse import urljoin, urlsplit, urlunsplit
from concurrent.futures import ThreadPoolExecutor

import requests
from bs4 import BeautifulSoup

ORIGIN = "https://draftr-wbs.framer.website"
CDN = "https://framerusercontent.com"

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "site"
ASSETS = ROOT / "assets"

SITE.mkdir(exist_ok=True)
ASSETS.mkdir(exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                  "AppleWebKit/537.36 Chrome/120.0 Safari/537.36"
}

CDN_PATTERN = re.compile(
    r"""https://framerusercontent\.com/[^\s"'`<>(),\\]+"""
)

REL_PATTERN = re.compile(
    r"""["']((?:\.{1,2}/)[^"']+\.(?:mjs|js|css|json|svg|wasm|woff2?|png|webp|jpg)(?:\?[^"']*)?)["']"""
)

def fetch(url, timeout=(15, 90)):
    response = requests.get(
        url,
        headers=HEADERS,
        timeout=timeout
    )

    if response.status_code != 404:
        response.raise_for_status()

    return response

def page_path(path):
    target = (SITE / path.strip("/") / "index.html").resolve()

    if SITE not in target.parents:
        raise ValueError("Invalid page path")

    return target

def asset_path(url):
    parsed = urlsplit(url)
    target = ASSETS / parsed.path.lstrip("/")

    if parsed.query:
        digest = hashlib.sha256(
            parsed.query.encode()
        ).hexdigest()[:12]

        target = target.with_name(
            target.stem + "__" + digest + target.suffix
        )

    target = target.resolve()

    if ASSETS not in target.parents:
        raise ValueError("Invalid asset path")

    return target

def asset_urls(text, base):
    found = {
        html.unescape(url)
        for url in CDN_PATTERN.findall(text)
    }

    if base.startswith(CDN):
        for link in REL_PATTERN.findall(text):
            found.add(urljoin(base, link))

        for link in re.findall(
            r"""url\(\s*['"]?([^'")]+)""", text
        ):
            if link.startswith(("./", "../")):
                found.add(urljoin(base, link))

    return {
        url for url in found
        if urlsplit(url).netloc == "framerusercontent.com"
    }

def rewrite_assets(text):
    return text.replace(
        CDN + "/", "/_assets/"
    )

def download_asset(url, timeout=(15, 90)):
    try:
        target = asset_path(url)

        if target.exists():
            data = target.read_bytes()
            content_type = ""
        else:
            response = fetch(url, timeout=timeout)

            if response.status_code == 404:
                raise RuntimeError("Asset not found")

            data = response.content
            content_type = response.headers.get(
                "Content-Type", ""
            )

        dependencies = set()

        is_text = (
            target.suffix.lower() in {
                ".js", ".mjs", ".css", ".json",
                ".svg", ".html", ".txt"
            }
            or "javascript" in content_type
            or content_type.startswith("text/")
        )

        if is_text:
            text = data.decode("utf-8", errors="replace")
            dependencies = asset_urls(text, url)
            data = rewrite_assets(text).encode("utf-8")

        target.parent.mkdir(parents=True, exist_ok=True)
        fd, temporary = tempfile.mkstemp(dir=target.parent, prefix='.asset-')
        try:
            with os.fdopen(fd, 'wb') as output:
                output.write(data)
            os.chmod(temporary, 0o644)
            os.replace(temporary, target)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)

        return dependencies, None

    except Exception as error:
        return set(), str(error)

def crawl():
    queue = deque([
        "/",
        "/about",
        "/blog",
        "/changelog",
        "/contact",
        "/power-ups",
        "/waitlist",
        "/legal-pages/privacy-policy",
        "/404",
    ])

    seen = set()
    saved = []
    assets = set()
    failed = []

    def add_page(link, base=ORIGIN):
        parsed = urlsplit(urljoin(base, link))

        if parsed.netloc != urlsplit(ORIGIN).netloc:
            return

        path = parsed.path.rstrip("/") or "/"

        if path.startswith("/_"):
            return

        if Path(path).suffix not in ("", ".html"):
            return

        if path not in seen:
            queue.append(path)

    print("\n===== DISCOVERING WEBSITE PAGES =====\n")

    try:
        sitemap = fetch(ORIGIN + "/sitemap.xml")

        if sitemap.ok:
            xml = BeautifulSoup(
                sitemap.text, "html.parser"
            )

            for loc in xml.find_all("loc"):
                add_page(loc.get_text(strip=True))

    except Exception:
        print("Sitemap unavailable; using recursive discovery.")

    while queue and len(seen) < 300:
        path = queue.popleft()

        if path in seen:
            continue

        seen.add(path)
        url = ORIGIN + path

        try:
            response = fetch(url)

            if response.status_code == 404 and path != "/404":
                raise RuntimeError("Page not found")

            if urlsplit(response.url).netloc != urlsplit(ORIGIN).netloc:
                continue

            if "text/html" not in response.headers.get(
                "Content-Type", ""
            ):
                continue

            source = response.content.decode("utf-8")
            soup = BeautifulSoup(source, "html.parser")

            for anchor in soup.find_all("a", href=True):
                add_page(anchor["href"], url)

            # Framer search index may expose additional CMS pages.
            for meta in soup.find_all("meta"):
                if meta.get("name") not in (
                    "framer-search-index",
                    "framer-search-index-fallback"
                ):
                    continue

                index_url = meta.get("content", "")

                if not index_url.startswith(CDN + "/"):
                    continue

                if index_url in assets:
                    continue

                try:
                    index_data = fetch(index_url).content.decode("utf-8")

                    for link in re.findall(
                        r'''["']((?:https://draftr-wbs\.framer\.website)?/blog/[^"'?#\s]+)["']''',
                        index_data
                    ):
                        add_page(link)

                except Exception:
                    pass

            assets.update(asset_urls(source, url))

            # Keep public navigation local.
            source = source.replace(ORIGIN + "/", "/")
            source = rewrite_assets(source)

            # Disable the known Framer analytics script locally.
            source = re.sub(
                r'<script\b[^>]*src=["\']https://events\.framer\.com/[^"\']+["\'][^>]*>.*?</script>',
                "",
                source,
                flags=re.I | re.S
            )

            target = page_path(path)
            target.parent.mkdir(parents=True, exist_ok=True)

            target.write_text(source, encoding="utf-8")

            saved.append(path)
            print(f"[PAGE {len(saved):02d}] {path}")

            time.sleep(0.2)

        except Exception as error:
            failed.append({"url": url, "error": str(error)})
            print(f"[FAILED] {path}: {error}")

    print("\n===== DOWNLOADING FRAMER ASSETS =====\n")

    pending = set(assets)
    downloaded = set()
    asset_errors = []

    with ThreadPoolExecutor(max_workers=4) as pool:

        while pending:
            batch = sorted(pending - downloaded)[:40]

            if not batch:
                break

            pending.difference_update(batch)

            results = pool.map(download_asset, batch)

            for url, result in zip(batch, results):
                dependencies, error = result

                downloaded.add(url)
                pending.update(dependencies - downloaded)

                if error:
                    asset_errors.append({
                        "url": url,
                        "error": error
                    })

                print(
                    f"[ASSET {len(downloaded):04d}] "
                    f"{'FAILED' if error else 'OK'} "
                    f"{urlsplit(url).path.split('/')[-1]}"
                )

    manifest = {
        "origin": ORIGIN,
        "pages": saved,
        "asset_count": len(downloaded) - len(asset_errors),
        "failed_pages": failed,
        "failed_assets": asset_errors
    }

    (ROOT / "manifest.json").write_text(
        json.dumps(manifest, indent=2),
        encoding="utf-8"
    )

    print("\n====================================")
    print("DRAFTR WEBSITE CAPTURE COMPLETE")
    print("====================================")
    print("Pages:", len(saved))
    print("Assets:", manifest["asset_count"])
    print("Failed pages:", len(failed))
    print("Failed assets:", len(asset_errors))
    print("Report:", ROOT / "manifest.json")
    print("Project:", ROOT)

if __name__ == "__main__":
    crawl()
