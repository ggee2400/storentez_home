"""Private local contact inbox; no public read or attachment download endpoint."""
import os
import re
import sqlite3
import uuid
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlsplit

from flask import Blueprint, current_app, jsonify, request
from werkzeug.utils import secure_filename
from werkzeug.exceptions import RequestEntityTooLarge

contact = Blueprint("contact_inbox", __name__)
MAX_FILE = 10 * 1024 * 1024
ALLOWED = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
           ".txt", ".csv", ".png", ".jpg", ".jpeg", ".webp", ".zip"}
PROJECTS = {"school", "marketplace", "crypto", "payments", "forex",
            "commerce", "logistics", "crm", "health", "inventory", "ai"}

def error(message, status=400):
    return jsonify(ok=False, error=message), status

def database_path():
    return Path(current_app.config.get("CONTACT_DB") or
                Path(current_app.instance_path) / "contact.sqlite3")

def connect():
    path = database_path()
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    # Create the private inbox with restrictive permissions before SQLite opens it.
    fd = os.open(str(path), os.O_CREAT | os.O_RDWR, 0o600)
    os.close(fd)
    db = sqlite3.connect(str(path), timeout=10)
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript("""
    CREATE TABLE IF NOT EXISTS contact_requests (
        id INTEGER PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
        company TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL,
        project TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new'
    );
    CREATE TABLE IF NOT EXISTS contact_attachments (
        id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL
            REFERENCES contact_requests(id) ON DELETE CASCADE,
        filename TEXT NOT NULL, size_bytes INTEGER NOT NULL, content BLOB NOT NULL
    );
    """)
    return db

@contact.errorhandler(RequestEntityTooLarge)
def too_large(_):
    return error("The total upload is too large.", 413)

@contact.post("/api/contact")
def submit_contact():
    origin = request.headers.get("Origin")
    if request.headers.get("Sec-Fetch-Site") == "cross-site" or (
        origin and (urlsplit(origin).netloc.lower() != request.host.lower()
                    or urlsplit(origin).scheme not in {"http", "https"})
    ):
        return error("Invalid request origin.", 403)
    if request.mimetype != "multipart/form-data":
        return error("Expected a contact form submission.", 415)
    if request.form.get("website"):
        return error("Invalid submission.")
    limits = {"name": 150, "email": 254, "company": 200, "phone": 80,
              "message": 12000}
    fields = {}
    for key, limit in limits.items():
        value = request.form.get(key, "").strip()
        if not value or len(value) > limit:
            return error("Please provide a valid " + key + ".")
        fields[key] = value
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", fields["email"]):
        return error("Please enter a valid email address.")
    project = request.form.get("project", "")
    if project and project not in PROJECTS:
        return error("Invalid project type.")
    files = [f for f in request.files.getlist("attachments") if f.filename]
    if len(files) > 3:
        return error("A maximum of 3 attachments is allowed.")
    attachments = []
    for item in files:
        name = secure_filename(item.filename)
        if not name or len(name) > 220 or Path(name).suffix.lower() not in ALLOWED:
            return error("Unsupported attachment type or filename.")
        content = item.stream.read(MAX_FILE + 1)
        if not content or len(content) > MAX_FILE:
            return error("Each attachment must be non-empty and no larger than 10 MB.")
        attachments.append((name, len(content), sqlite3.Binary(content)))
    reference = "STZ-" + uuid.uuid4().hex[:16].upper()
    db = None
    try:
        db = connect()
        with db:
            cursor = db.execute(
                "INSERT INTO contact_requests (reference,created_at,name,email,company,phone,message,project) VALUES (?,?,?,?,?,?,?,?)",
                (reference, datetime.now(timezone.utc).isoformat(), fields["name"],
                 fields["email"], fields["company"], fields["phone"], fields["message"], project))
            db.executemany(
                "INSERT INTO contact_attachments (request_id,filename,size_bytes,content) VALUES (?,?,?,?)",
                [(cursor.lastrowid, *attachment) for attachment in attachments])
    except (sqlite3.Error, OSError):
        current_app.logger.exception("Contact inbox write failed")
        return error("Unable to save your request. Please try again.", 503)
    finally:
        if db is not None:
            db.close()
    return jsonify(ok=True, reference=reference), 201
