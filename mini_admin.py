"""Private read-only inbox for contact enquiries and AI chats."""
import hmac
import io
import json
import os
import sqlite3
import time
import threading
from collections import deque
from functools import wraps
from flask import Blueprint, Response, abort, request, render_template_string, send_file
from werkzeug.security import check_password_hash
from contact_inbox import connect
from project_assistant import auto_schema

admin = Blueprint("mini_admin", __name__, url_prefix="/admin")
_lock = threading.Lock()
_failed = deque()

def protected(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        expected = os.getenv("STZ_ADMIN_PASSWORD_HASH", "")
        if not expected:
            abort(404)
        auth = request.authorization
        with _lock:
            now = time.monotonic()
            while _failed and _failed[0] < now - 60:
                _failed.popleft()
            if len(_failed) >= 25:
                return Response("Too many attempts. Try again shortly.", 429)
        if not (auth and auth.type == "basic" and auth.username and auth.password
                and len(auth.password) <= 512
                and hmac.compare_digest(auth.username, os.getenv("STZ_ADMIN_USER", "admin"))
                and check_password_hash(expected, auth.password)):
            if auth:
                with _lock:
                    _failed.append(time.monotonic())
            return Response("Storentez private inbox", 401, {"WWW-Authenticate": 'Basic realm="Storentez private inbox"'})
        return fn(*args, **kwargs)
    return wrapped

@admin.after_request
def private_headers(response):
    response.headers["Cache-Control"] = "no-store, private"
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    return response

STYLE = """
*{box-sizing:border-box}body{margin:0;background:#f5f6f9;color:#181a20;font:15px system-ui,sans-serif}
main{max-width:1080px;margin:auto;padding:28px 20px 60px}header{display:flex;align-items:center;justify-content:space-between;gap:16px}
.logo{width:155px;height:52px;object-fit:contain}h1{font-size:clamp(29px,4vw,45px);letter-spacing:-.05em;margin:30px 0 8px}h2{font-size:21px;letter-spacing:-.03em}
p,small{color:#606773;line-height:1.5}a{color:#333b68;text-decoration:none}a:hover{text-decoration:underline}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:24px 0}.stat{background:linear-gradient(140deg,#fff,#e9e6f2);border-radius:15px;padding:16px}.stat strong{display:block;font-size:30px;letter-spacing:-.04em}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:20px 0}.filters a,.button{display:inline-block;background:#e8e9ef;color:#252934;border-radius:20px;padding:9px 14px;font-size:13px}.filters a.active{background:#25243a;color:#fff}
.entries{background:white;border-radius:18px;padding:4px 16px}.entry{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:18px 0;border-bottom:1px dotted #cbd0da}.entry:last-child{border:0}.entry strong{display:block;overflow-wrap:anywhere}.entry p{margin:5px 0;overflow-wrap:anywhere}.entry small{display:block}
.summary,.chat{background:white;padding:20px;border-radius:16px;margin:16px 0;overflow-wrap:anywhere}.summary div{white-space:pre-wrap;line-height:1.6}.bubble{white-space:pre-wrap;padding:12px 15px;border-radius:12px;background:#f0f1f5;margin:10px 0;line-height:1.5}.bubble.user{background:#eae5f8}.bubble b{display:block;font-size:11px;text-transform:uppercase;color:#5b5770;margin-bottom:5px}
.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;overflow-wrap:anywhere}.meta p{margin:5px 0}.pagination{display:flex;justify-content:space-between;align-items:center;margin:20px 0}.tag{font-size:12px;color:#625c74}.files a{display:block;padding:8px 0}
@media(max-width:520px){main{padding:16px 12px 40px}.stats{gap:6px}.stat{padding:10px}.stat strong{font-size:23px}.entry{grid-template-columns:1fr}.meta{grid-template-columns:1fr}}
"""
BASE = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Storentez | Private inbox</title><style>{{style|safe}}</style><main><header><img class="logo" src="/_assets/images/wXnyZRIxNTskCYfZxaUW8sl0bo.svg" alt="Storentez"><a href="/">Website ↗</a></header>"""

def prepare(db):
    auto_schema(db)
    db.execute("""CREATE TABLE IF NOT EXISTS ai_chat_enquiries (
        submission_id TEXT PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES contact_requests(id) ON DELETE CASCADE,
        transcript TEXT NOT NULL, email_status TEXT NOT NULL DEFAULT 'pending')""")
    db.commit()

@admin.get("/")
@protected
def index():
    db = connect()
    try:
        db.row_factory = sqlite3.Row
        prepare(db)
        kind = request.args.get("type", "all")
        if kind not in ("all", "chat", "contact"):
            kind = "all"
        page = max(1, min(request.args.get("page", 1, type=int), 10000))
        source = """ FROM contact_requests c LEFT JOIN ai_auto_chats a ON a.request_id=c.id
          LEFT JOIN ai_chat_enquiries s ON s.request_id=c.id """
        clause = {"all":"", "chat":" WHERE a.request_id IS NOT NULL OR s.request_id IS NOT NULL",
                  "contact":" WHERE a.request_id IS NULL AND s.request_id IS NULL"}[kind]
        count = db.execute("SELECT COUNT(*)"+source+clause).fetchone()[0]
        total = db.execute("SELECT COUNT(*) FROM contact_requests").fetchone()[0]
        chats = db.execute("SELECT COUNT(*)"+source+" WHERE a.request_id IS NOT NULL OR s.request_id IS NOT NULL").fetchone()[0]
        rows = db.execute("""SELECT c.id,c.reference,c.created_at,c.name,c.email,c.project,
          substr(c.message,1,240) AS preview, COALESCE(a.email_status,s.email_status) AS delivery
          """+source+clause+" ORDER BY c.id DESC LIMIT 40 OFFSET ?", ((page-1)*40,)).fetchall()
    finally:
        db.close()
    return render_template_string(BASE+"""
<h1>Enquiry inbox</h1><p>Contact requests, project enquiries and AI conversations.</p>
<div class="stats"><div class="stat"><small>Total</small><strong>{{total}}</strong></div><div class="stat"><small>AI chats</small><strong>{{chats}}</strong></div><div class="stat"><small>Forms</small><strong>{{total-chats}}</strong></div></div>
<div class="filters">{% for key,label in [('all','All enquiries'),('chat','AI chats'),('contact','Contact & project forms')] %}<a class="{{'active' if kind==key else ''}}" href="/admin/?type={{key}}">{{label}}</a>{% endfor %}</div>
<div class="entries">{% for row in rows %}<div class="entry"><div><a href="/admin/enquiries/{{row.id}}"><strong>{{row.name or 'Website visitor'}} · {{row.reference}}</strong></a><p>{{row.preview}}</p><small>{{row.email or 'No email provided'}} · {{row.created_at[:19].replace('T',' ')}} UTC</small></div><div><span class="tag">{{'AI chat · '+row.delivery if row.delivery else (row.project or 'Contact form')}}</span><p><a href="/admin/enquiries/{{row.id}}">View details ↗</a></p></div></div>{% else %}<p>No enquiries yet.</p>{% endfor %}</div>
<div class="pagination">{% if page>1 %}<a href="/admin/?type={{kind}}&page={{page-1}}">Previous</a>{% else %}<span></span>{% endif %}<small>Page {{page}}</small>{% if page*40<count %}<a href="/admin/?type={{kind}}&page={{page+1}}">Next</a>{% else %}<span></span>{% endif %}</div></main></html>
""",style=STYLE,rows=rows,total=total,chats=chats,kind=kind,page=page,count=count)

@admin.get("/enquiries/<int:entry_id>")
@protected
def detail(entry_id):
    db = connect()
    try:
        db.row_factory = sqlite3.Row
        prepare(db)
        row = db.execute("SELECT * FROM contact_requests WHERE id=?", (entry_id,)).fetchone()
        if row is None:
            abort(404)
        chat = db.execute("SELECT transcript,email_status FROM ai_auto_chats WHERE request_id=?", (entry_id,)).fetchone()
        if chat is None:
            chat = db.execute("SELECT transcript,email_status FROM ai_chat_enquiries WHERE request_id=?", (entry_id,)).fetchone()
        messages = json.loads(chat["transcript"]) if chat else []
        files = db.execute("SELECT id,filename,size_bytes FROM contact_attachments WHERE request_id=?", (entry_id,)).fetchall()
    finally:
        db.close()
    return render_template_string(BASE+"""
<p><a href="/admin/">← All enquiries</a></p><h1>{{row.reference}}</h1><div class="meta"><p>Name: {{row.name}}</p><p>Email: {{row.email or 'Not provided'}}</p><p>Company: {{row.company or 'Not provided'}}</p><p>Phone: {{row.phone or 'Not provided'}}</p><p>Received: {{row.created_at}}</p><p>Type: {{'AI conversation' if chat else (row.project or 'Contact form')}}</p></div>
<section class="summary"><h2>{{'Project summary' if chat else 'Message'}}</h2><div>{{row.message}}</div>{% if chat %}<p>Email delivery: {{chat.email_status}}</p>{% endif %}</section>
{% if messages %}<section class="chat"><h2>Full conversation</h2>{% for m in messages %}<div class="bubble {{'user' if m.role=='user' else 'assistant'}}"><b>{{'Visitor' if m.role=='user' else 'Storentez assistant'}}</b>{{m.text}}</div>{% endfor %}</section>{% endif %}
{% if files %}<section class="summary files"><h2>Attachments</h2>{% for f in files %}<a href="/admin/attachments/{{f.id}}">{{f.filename}} · {{f.size_bytes}} bytes</a>{% endfor %}<small>Attachments are visitor-provided. Verify before opening.</small></section>{% endif %}</main></html>
""",style=STYLE,row=row,chat=chat,messages=messages,files=files)

@admin.get("/attachments/<int:file_id>")
@protected
def attachment(file_id):
    db = connect()
    try:
        row = db.execute("SELECT filename,content FROM contact_attachments WHERE id=?", (file_id,)).fetchone()
        if row is None:
            abort(404)
        return send_file(io.BytesIO(row[1]), download_name=row[0], mimetype="application/octet-stream", as_attachment=True, max_age=0)
    finally:
        db.close()
