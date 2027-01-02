from flask import (
    Flask, send_file, request,
    abort, jsonify, redirect
)

import mimetypes
import os
import gzip
import json
import re
import io
import hashlib
import threading
import time
from pathlib import Path
from functools import lru_cache
from collections import OrderedDict
from mirror import (
    ROOT, SITE, CDN, asset_path,
    page_path, download_asset
)

app = Flask(__name__, static_folder=None)
app.url_map.strict_slashes = False

from contact_inbox import contact
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024
app.register_blueprint(contact)
from project_assistant import assistant
app.register_blueprint(assistant)
from mini_admin import admin
app.register_blueprint(admin)
if os.getenv('CONTACT_DB'):
    app.config['CONTACT_DB'] = os.environ['CONTACT_DB']

@app.get('/healthz')
def healthz():
    return jsonify(ok=True, service='storentez')

@app.after_request
def avoid_private_cache(response):
    if request.path.startswith(('/api/', '/admin')):
        response.headers['Cache-Control'] = 'no-store'
    elif response.mimetype == 'text/html':
        response.headers['Cache-Control'] = 'public, no-cache' if response.status_code == 200 else 'no-store'
    return response

@app.get('/chat-privacy')
def chat_privacy():
    return """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Storentez chat privacy</title><main style="max-width:720px;margin:50px auto;padding:20px;font:16px/1.65 system-ui"><a href="/">Storentez</a><h1>Project chat privacy</h1><p>Messages you send through the project assistant are saved in our private enquiry database and shared with the Storentez team to assess your project and follow up when contact details are provided. Messages may also be processed by a third-party AI service under its applicable data-processing terms. Attachments are stored with your private enquiry for the team and are not sent to the AI service for analysis. Browser voice dictation, when supported and explicitly activated, may use a speech recognition service; review the transcription before sending. Do not submit secrets or confidential information.</p><p>Your browser stores chat history for continuity for up to 30 days after the last saved activity. Start a new chat using the plus button to clear the previous conversation from this browser. Clearing browser storage does not delete enquiries already shared with our team.</p><p>For privacy questions or a request concerning your stored enquiry, contact us through <a href="/contact">our contact form</a>. See also our <a href="/legal-pages/privacy-policy">privacy policy</a>.</p></main></html>"""

mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/wasm", ".wasm")

# Keep compressed representations in memory; never compress private API/admin data.
@lru_cache(maxsize=48)
def compressed_file(path, mtime_ns, size):
    data = gzip.compress(Path(path).read_bytes(), compresslevel=5, mtime=0)
    return data, hashlib.sha256(data).hexdigest()

def public_file(path, mimetype=None, max_age=3600):
    mime = mimetype or mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    info = path.stat()
    compressible = (mime.startswith("text/") or mime in {
        "application/javascript", "application/json", "application/xml",
        "image/svg+xml", "application/x-javascript"
    }) and 1024 <= info.st_size <= 8 * 1024 * 1024
    if compressible and request.accept_encodings["gzip"] > 0 and not request.headers.get("Range"):
        data, etag = compressed_file(str(path), info.st_mtime_ns, info.st_size)
        response = send_file(io.BytesIO(data), mimetype=mime, conditional=True,
                             etag=etag, last_modified=info.st_mtime, max_age=max_age)
        response.headers["Content-Encoding"] = "gzip"
    else:
        response = send_file(path, mimetype=mime, conditional=True, max_age=max_age)
    if compressible:
        response.vary.add("Accept-Encoding")
    return response

_asset_lock = threading.Lock()
_fetch_slots = threading.BoundedSemaphore(2)
_missing = OrderedDict()
_inflight = set()

def fetch_missing_asset(url, target):
    # Limit concurrent upstream work and avoid repeated failed CDN calls.
    with _asset_lock:
        if target.is_file():
            return True
        until = _missing.get(url, 0)
        if until > time.monotonic() or url in _inflight:
            return False
        if not _fetch_slots.acquire(blocking=False):
            return False
        _inflight.add(url)
    try:
        _, error = download_asset(url, timeout=(3, 7))
        if error:
            with _asset_lock:
                _missing[url] = time.monotonic() + 300
                _missing.move_to_end(url)
                while len(_missing) > 512:
                    _missing.popitem(last=False)
        return target.is_file()
    finally:
        with _asset_lock:
            _inflight.discard(url)
            _fetch_slots.release()

@lru_cache(maxsize=2)
def optimized_mapping(mtime_ns):
    return json.loads((ROOT / "fast-assets-map.json").read_text(encoding="utf-8"))

def mapped_media(name):
    manifest = ROOT / "fast-assets-map.json"
    if not manifest.is_file():
        return None
    key = "/_assets/" + name
    if request.query_string:
        key += "?" + request.query_string.decode("ascii", errors="replace")
    try:
        entry = optimized_mapping(manifest.stat().st_mtime_ns).get(key, "")
    except (OSError, ValueError):
        return None
    if re.fullmatch(r"/_fast-assets/[a-f0-9]{32}\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?)", entry):
        file = ROOT / "fast-public" / entry.rsplit("/",1)[-1]
        if file.is_file():
            return public_file(file, max_age=3600)
    return None

@app.route("/_assets/<path:name>")
def serve_asset(name):
    if Path(name).suffix.lower() in {".png",".jpg",".jpeg",".webp",".avif",".gif",".svg",".ico",".woff",".woff2"}:
        media = mapped_media(name)
        if media is not None:
            return media
    # STORENTEZ_BRAND_ALIAS_V1
    brand_aliases = {'wXnyZRIxNTskCYfZxaUW8sl0bo': 'header.svg', 'eDQ7HIqAK4kdYZ3DQ5CyZeQqhV0': 'footer.svg', 'k1nDp5coKhmkbZjPAmSKhLZETA': 'emblem.svg', 'qFI9mNVjll1GethbbZE3aHfnMYY': 'favicon.png', 'f3BE62cPHjDKlnX96Ec1fPR4o0': 'apple-touch-icon.png'}
    brand_file = brand_aliases.get(Path(name).stem.split("__", 1)[0])
    if name.startswith("images/") and brand_file:
        return public_file(ROOT / "assets" / "brand" / brand_file, max_age=0)


    url = CDN + "/" + name

    if request.query_string:
        url += "?" + request.query_string.decode("ascii")

    try:
        target = asset_path(url)
    except ValueError:
        abort(404)

    if not target.is_file():
        # These are the asset types used by the mirror. Local custom assets
        # must not fall through to an upstream request.
        if name.startswith(("showcase/", "brand/")) or target.suffix.lower() not in {
            ".js", ".mjs", ".css", ".json", ".svg", ".woff", ".woff2",
            ".png", ".jpeg", ".jpg", ".webp", ".avif", ".gif", ".ico",
            ".wasm", ".framercms", ".mp4", ".webm", ".txt", ".map"
        } or len(url) > 2000:
            abort(404)
        if target.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".woff", ".woff2", ".mp4", ".webm"}:
            # For an uncached image or font, let the browser use the original CDN
            # instead of holding a Gunicorn thread on a remote download.
            response = redirect(url, code=302)
            response.headers["Cache-Control"] = "public, max-age=60"
            return response
        if target.suffix.lower() == ".map" or not fetch_missing_asset(url, target):
            abort(404)

    # Framer may request distinct byte ranges using its own query protocol.
    if target.suffix == ".framercms":
        return send_file(target, conditional=True, max_age=3600)
    return public_file(target, max_age=0 if name.startswith("showcase/") else 3600)

@app.get("/_fast-assets/<name>")
def fast_asset(name):
    import re
    if not re.fullmatch(r"[a-f0-9]{32}\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?)", name):
        abort(404)
    target = ROOT / "fast-public" / name
    if not target.is_file():
        abort(404)
    response = public_file(target, max_age=31536000)
    response.cache_control.immutable = True
    return response

@app.route("/favicon.ico")
def storentez_favicon():
    return send_file(ROOT / "assets" / "brand" / "favicon.ico", mimetype="image/x-icon", conditional=True, max_age=0)

@app.route("/_mirror/status")
def status():
    manifest = ROOT / "manifest.json"

    if manifest.exists():
        import json
        return jsonify(json.loads(manifest.read_text()))

    return jsonify({"status": "not captured"})

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_page(path):
    if path.strip("/") == "index.html":
        return redirect("/", code=302)
    if not path.strip("/") and request.args.get("classic") != "1":
        optimized = ROOT / "fast-home.html"
        if optimized.is_file():
            return public_file(optimized, mimetype="text/html", max_age=0)

    try:
        target = page_path(path)
    except ValueError:
        abort(404)

    if target.is_file():
        if path.strip("/") == "404":
            return not_found_page()
        if path.strip("/") and request.args.get("classic") != "1":
            fast_dir = ROOT / "fast-pages"
            optimized = (fast_dir / target.relative_to(SITE)).resolve()
            if fast_dir in optimized.parents and optimized.is_file():
                return public_file(optimized, mimetype="text/html", max_age=0)
        if path.strip("/") == "blog" or path.strip("/").startswith("blog/"):
            from blog_pages import render_blog
            return app.response_class(
                render_blog(target, path, SITE / "blog"),
                mimetype="text/html",
                headers={"Cache-Control": "no-cache"}
            )
        return public_file(target, mimetype="text/html", max_age=0)

    return not_found_page()

def not_found_page():
    optimized = ROOT / "fast-pages" / "404" / "index.html"
    custom_404 = optimized if optimized.is_file() else SITE / "404" / "index.html"
    if custom_404.is_file():
        response = public_file(custom_404, mimetype="text/html", max_age=0)
        response.status_code = 404
        response.headers["Cache-Control"] = "no-store"
        return response
    abort(404)

if __name__ == "__main__":
    print("\n===================================")
    print("STORENTEZ LOCAL WEBSITE")
    print("http://127.0.0.1:5062")
    print("===================================\n")

    app.run(
        host="127.0.0.1",
        port=5062,
        debug=False,
        threaded=True
    )
