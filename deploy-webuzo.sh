#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
DOMAIN=storentez.com
IP=203.161.52.141
PORT=15062
APP=/opt/storentez
DATA=/var/lib/storentez
CFG=/etc/storentez
ACCOUNT=storentezapp
HTTPD=/usr/local/apps/apache2/bin/httpd
CONF=/var/webuzo-data/apache2/custom/domains/$DOMAIN.conf
die(){ echo "STOPPED: $*" >&2; exit 1; }
[[ $EUID -eq 0 && $# -eq 1 ]] || die "Run as root with the release archive."
ARCHIVE="$(realpath "$1")"
command -v webuzo >/dev/null || die "Webuzo CLI not found."
[[ -x "$HTTPD" ]] || die "Webuzo Apache not found; identify the active web server."
"$HTTPD" -t
vhosts=$("$HTTPD" -S 2>&1)
grep -Eq '(^|[[:space:]])storentez\.com([[:space:]]|$)' <<<"$vhosts" || die "Domain not registered in Webuzo Apache virtual hosts."
modules=$("$HTTPD" -M 2>&1)
for module in proxy_module proxy_http_module rewrite_module; do
  grep -qw "$module" <<<"$modules" || die "Apache module $module is missing."
done
if [[ -s "$CONF" ]] && ! grep -q '^# STORENTEZ_MANAGED_PROXY_V1$' "$CONF"; then
  die "Existing domain configuration at $CONF needs review before merging."
fi
getent ahostsv4 "$DOMAIN" | awk '{print $1}' | grep -Fx "$IP" >/dev/null ||
  die "DNS for $DOMAIN does not resolve to $IP. Correct DNS first."
if [[ ! -L "$APP/current" ]] && ss -ltnH "sport = :$PORT" | grep -q .; then
  die "Port $PORT is in use."
fi
echo "PRECHECK_OK"
find_python(){
  local p
  for p in python3.12 python3.11 python3.13 python3.10 python3; do
    if command -v "$p" >/dev/null && "$p" -c 'import sys; assert sys.version_info >= (3,10); import venv, ensurepip' 2>/dev/null; then
      command -v "$p"; return 0
    fi
  done
  return 1
}
if ! PY="$(find_python)"; then
  if command -v apt-get >/dev/null; then
    apt-get update
    apt-get install -y python3 python3-venv python3-pip
  elif command -v dnf >/dev/null; then
    dnf install -y python3.11 python3.11-pip
  else
    die "Install Python 3.10+ with venv and pip."
  fi
  PY="$(find_python)" || die "Python 3.10+ not available."
fi
id "$ACCOUNT" >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell "$(command -v nologin || echo /sbin/nologin)" "$ACCOUNT"
install -d -m 0755 "$APP" "$APP/releases"
install -d -m 0700 -o "$ACCOUNT" -g "$(id -gn "$ACCOUNT")" "$DATA"
install -d -m 0700 "$CFG" /var/backups/storentez
STAMP="$(date -u +%Y%m%dT%H%M%SZ)-$$"
REL="$APP/releases/$STAMP"
install -d -m 0755 "$REL"
tar --no-same-owner -xzf "$ARCHIVE" -C "$REL"
[[ -f "$REL/app.py" && -f "$REL/mini_admin.py" && -f "$REL/ai_chat_delivery.py" ]] || die "Archive incomplete."
for slug in school marketplace crypto payments forex commerce logistics crm health inventory; do
  for image in preview web-1 web-2 mobile-1 mobile-2; do
    [[ -s "$REL/assets/showcase/gallery/$slug/$image.webp" ]] || die "Missing gallery image: $slug/$image.webp"
  done
done
"$PY" -m venv "$REL/.venv"
"$REL/.venv/bin/python" -m pip install --upgrade pip
"$REL/.venv/bin/python" -m pip install -r "$REL/requirements.txt" 'gunicorn>=23,<25'
cd "$REL"
"$REL/.venv/bin/python" -m compileall -q app.py mini_admin.py contact_inbox.py project_assistant.py ai_chat_delivery.py blog_pages.py
testdir=$(mktemp -d)
if ! CONTACT_DB="$testdir/test.sqlite3" GEMINI_API_KEY="" "$REL/.venv/bin/python" -m unittest test_ai_experience test_contact_inbox test_blog_pages -v; then
  rm -rf "$testdir"; die "Tests failed; existing website not switched."
fi
rm -rf "$testdir"
echo "DEPENDENCIES_AND_TESTS_OK"
if [[ ! -f "$CFG/base.env" ]]; then
  "$REL/.venv/bin/python" - "$CFG/base.env" <<'PY'
import getpass, os, sys
from werkzeug.security import generate_password_hash
while True:
    p = getpass.getpass("Create mini admin password (12+ characters): ")
    if len(p) >= 12 and p == getpass.getpass("Confirm password: "):
        break
    print("Password too short or confirmation did not match.")
fd = os.open(sys.argv[1], os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
with os.fdopen(fd, "w") as f:
    f.write("CONTACT_DB=/var/lib/storentez/contact.sqlite3\nSTZ_ADMIN_USER=admin\n")
    f.write("STZ_ADMIN_PASSWORD_HASH=" + generate_password_hash(p) + "\n")
PY
fi
if [[ -f "$DATA/contact.sqlite3" ]]; then
  "$REL/.venv/bin/python" - "$DATA/contact.sqlite3" "/var/backups/storentez/$STAMP.sqlite3" <<'PY'
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as source, sqlite3.connect(sys.argv[2]) as target:
    source.backup(target)
PY
fi
chmod -R a+rX "$REL"
chown -R "$ACCOUNT:$(id -gn "$ACCOUNT")" "$REL/assets"
if ! curl -sS --max-time 15 --resolve "$DOMAIN:443:$IP" -o /dev/null "https://$DOMAIN/"; then
  webuzo --lets_encrypt --action=install --domain="$DOMAIN"
fi
curl -sS --max-time 20 --resolve "$DOMAIN:443:$IP" -o /dev/null "https://$DOMAIN/" ||
  die "Trusted HTTPS certificate not available. Existing website not switched."
echo "SSL_CERTIFICATE_OK"
PREVIOUS=""
if [[ -L "$APP/current" ]]; then PREVIOUS="$(readlink -f "$APP/current")"; fi
BACKUP="/var/backups/storentez/$STAMP-domain.conf"
HAD_CONF=0
if [[ -f "$CONF" ]]; then cp -p "$CONF" "$BACKUP"; HAD_CONF=1; fi
SWITCHED=0
PROXY_CHANGED=0
rollback(){
  rc=$?
  if [[ $rc -ne 0 ]]; then
    echo "Restoring previous routing." >&2
    if [[ $PROXY_CHANGED -eq 1 ]]; then
      if [[ $HAD_CONF -eq 1 ]]; then cp -p "$BACKUP" "$CONF"; else rm -f "$CONF"; fi
      "$HTTPD" -t && "$HTTPD" -k graceful || true
    fi
    if [[ $SWITCHED -eq 1 ]]; then
      systemctl stop storentez-chat-worker storentez-web || true
      if [[ -n "$PREVIOUS" && -d "$PREVIOUS" ]]; then
        ln -sfn "$PREVIOUS" "$APP/current"
        systemctl restart storentez-web storentez-chat-worker || true
      else
        systemctl disable storentez-web storentez-chat-worker || true
        rm -f "$APP/current"
      fi
    fi
  fi
}
trap rollback EXIT
for service in web chat-worker; do
  if [[ "$service" == web ]]; then
    EXEC="$APP/current/.venv/bin/gunicorn --bind 127.0.0.1:$PORT --workers 1 --threads 6 --timeout 90 --access-logfile - --error-logfile - app:app"
  else
    EXEC="$APP/current/.venv/bin/python ai_chat_delivery.py --watch"
  fi
  cat > "/etc/systemd/system/storentez-$service.service" <<EOF
[Unit]
Description=Storentez $service
After=network-online.target
Wants=network-online.target

[Service]
User=$ACCOUNT
WorkingDirectory=$APP/current
EnvironmentFile=$CFG/base.env
EnvironmentFile=-$CFG/ai.env
EnvironmentFile=-$CFG/smtp.env
ExecStart=$EXEC
Restart=always
RestartSec=5
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full

[Install]
WantedBy=multi-user.target
EOF
done
ln -sfn "$REL" "$APP/current"
SWITCHED=1
systemctl daemon-reload
systemctl enable storentez-web storentez-chat-worker
systemctl restart storentez-web storentez-chat-worker
for attempt in $(seq 1 20); do
  if curl -fsS --max-time 3 "http://127.0.0.1:$PORT/healthz" >/dev/null; then break; fi
  sleep 1
done
curl -fsS "http://127.0.0.1:$PORT/healthz" | grep -q storentez
systemctl is-active --quiet storentez-chat-worker
install -d -m 0755 "$(dirname "$CONF")"
PROXY_CHANGED=1
cat > "$CONF" <<EOF
# STORENTEZ_MANAGED_PROXY_V1
RewriteEngine On
RewriteCond %{REQUEST_URI} !^/\\.well-known/(acme-challenge|pki-validation)/
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !^https$ [NC]
RewriteRule ^ https://$DOMAIN%{REQUEST_URI} [R=301,L,NE]
ProxyPreserveHost On
ProxyPass /.well-known/acme-challenge/ !
ProxyPass /.well-known/pki-validation/ !
ProxyPass / http://127.0.0.1:$PORT/ connectiontimeout=5 timeout=80 retry=0
ProxyPassReverse / http://127.0.0.1:$PORT/
EOF
chmod 644 "$CONF"
"$HTTPD" -t
"$HTTPD" -t -D DUMP_INCLUDES 2>&1 | grep -F "$CONF" >/dev/null ||
  die "Domain-specific config is not included by Apache."
"$HTTPD" -k graceful
curl -fsS --max-time 25 --resolve "$DOMAIN:443:$IP" "https://$DOMAIN/healthz" | grep -q storentez ||
  die "HTTPS proxy health check failed."
http_code=$(curl -sS --max-time 15 --resolve "$DOMAIN:80:$IP" -o /dev/null -w '%{http_code}' "http://$DOMAIN/admin/")
[[ "$http_code" == 301 || "$http_code" == 302 || "$http_code" == 307 || "$http_code" == 308 ]] ||
  die "HTTP admin is not redirected to HTTPS."
admin_code=$(curl -sS --max-time 15 --resolve "$DOMAIN:443:$IP" -o /dev/null -w '%{http_code}' "https://$DOMAIN/admin/")
[[ "$admin_code" == 401 ]] || die "Private admin authentication check failed."
trap - EXIT
echo "PRODUCTION_ROUTING_OK"
# Enter credentials only on the server's private terminal.
"$REL/.venv/bin/python" - "$CFG" <<'PY'
import getpass, os, re, sys, tempfile
folder = sys.argv[1]
def ask(prompt):
    with open("/dev/tty", "r+") as tty:
        tty.write(prompt)
        tty.flush()
        return tty.readline().strip()
def write_env(name, values):
    fd, temp = tempfile.mkstemp(dir=folder)
    with os.fdopen(fd, "w") as f:
        for k, v in values.items():
            if any(c in v for c in "\r\n\0"):
                raise ValueError("Invalid environment value")
            v = v.replace("\\", "\\\\").replace('"', '\\"')
            f.write(k + '="' + v + '"\n')
    os.chmod(temp, 0o600)
    os.replace(temp, os.path.join(folder, name))
key = getpass.getpass("Free Gemini API key (Enter to skip/keep existing): ").strip()
if key:
    if not re.fullmatch(r"[A-Za-z0-9_-]+", key):
        raise SystemExit("Invalid key format; configuration unchanged.")
    model = ask("Gemini model [gemini-3.5-flash-lite]: ") or "gemini-3.5-flash-lite"
    if not re.fullmatch(r"gemini-[A-Za-z0-9.-]+", model):
        raise SystemExit("Invalid model name.")
    write_env("ai.env", {"GEMINI_API_KEY":key,"GEMINI_MODEL":model})
email = ask("Team email for chat summaries (Enter to skip SMTP): ")
if email:
    host = ask("SMTP host: ")
    port = ask("SMTP port [587]: ") or "587"
    user = ask("SMTP username: ")
    sender = ask("SMTP sender address: ") or user
    password = getpass.getpass("SMTP password: ")
    write_env("smtp.env", {"AI_ENQUIRY_EMAIL":email,"SMTP_HOST":host,"SMTP_PORT":port,"SMTP_USER":user,"SMTP_FROM":sender,"SMTP_PASSWORD":password})
PY
systemctl restart storentez-web storentez-chat-worker
for attempt in $(seq 1 20); do
  if curl -fsS --max-time 3 "http://127.0.0.1:$PORT/healthz" >/dev/null; then break; fi
  sleep 1
done
curl -fsS "https://$DOMAIN/healthz"
echo
curl -fsS "https://$DOMAIN/api/project-assistant"
echo
systemctl is-active storentez-web storentez-chat-worker
echo "DEPLOYED: https://$DOMAIN/"
echo "ADMIN: https://$DOMAIN/admin/ (username admin)"
echo "DATABASE: $DATA/contact.sqlite3"
