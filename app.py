from flask import (
    Flask, send_file, request,
    abort, jsonify
)

import mimetypes
import os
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
    if request.path.startswith(('/api/', '/admin')) or response.mimetype == 'text/html':
        response.headers['Cache-Control'] = 'no-store'
    return response

@app.get('/chat-privacy')
def chat_privacy():
    return """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Storentez chat privacy</title><main style="max-width:720px;margin:50px auto;padding:20px;font:16px/1.65 system-ui"><a href="/">Storentez</a><h1>Project chat privacy</h1><p>Messages you send through the project assistant are saved in our private enquiry database and shared with the Storentez team to assess your project and follow up when contact details are provided. Live AI messages may be processed by Google Gemini under its applicable service terms, including free-tier data terms. Do not submit secrets or confidential information.</p><p>Your browser stores chat history for continuity for up to 30 days after the last saved activity. Start a new chat using the plus button to clear the previous conversation from this browser. Clearing browser storage does not delete enquiries already shared with our team.</p><p>For privacy questions or a request concerning your stored enquiry, contact us through <a href="/contact">our contact form</a>. See also our <a href="/legal-pages/privacy-policy">privacy policy</a>.</p></main></html>"""

mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/wasm", ".wasm")

@app.route("/_assets/<path:name>")
def serve_asset(name):
    # STORENTEZ_BRAND_ALIAS_V1
    from pathlib import Path
    brand_aliases = {'wXnyZRIxNTskCYfZxaUW8sl0bo': 'header.svg', 'eDQ7HIqAK4kdYZ3DQ5CyZeQqhV0': 'footer.svg', 'k1nDp5coKhmkbZjPAmSKhLZETA': 'emblem.svg', 'qFI9mNVjll1GethbbZE3aHfnMYY': 'favicon.png', 'f3BE62cPHjDKlnX96Ec1fPR4o0': 'apple-touch-icon.png'}
    brand_file = brand_aliases.get(Path(name).stem.split("__", 1)[0])
    if name.startswith("images/") and brand_file:
        return send_file(ROOT / "assets" / "brand" / brand_file, conditional=True)


    url = CDN + "/" + name

    if request.query_string:
        url += "?" + request.query_string.decode("ascii")

    try:
        target = asset_path(url)
    except ValueError:
        abort(404)

    # Cache assets that are loaded dynamically by Framer.
    if not target.is_file():
        _, error = download_asset(url)

        if error:
            abort(404)

    if not target.is_file():
        abort(404)

    mime = mimetypes.guess_type(str(target))[0]

    return send_file(
        target,
        mimetype=mime or "application/octet-stream",
        conditional=True
    )

@app.route("/favicon.ico")
def storentez_favicon():
    return send_file(ROOT / "assets" / "brand" / "favicon.ico", mimetype="image/x-icon", conditional=True)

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

    try:
        target = page_path(path)
    except ValueError:
        abort(404)

    if target.is_file():
        if path.strip("/") == "blog" or path.strip("/").startswith("blog/"):
            from blog_pages import render_blog
            return app.response_class(
                render_blog(target, path, SITE / "blog"),
                mimetype="text/html",
                headers={"Cache-Control": "no-cache"}
            )
        return send_file(target, mimetype="text/html")

    custom_404 = SITE / "404" / "index.html"

    if custom_404.is_file():
        return send_file(
            custom_404, mimetype="text/html"
        ), 404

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
