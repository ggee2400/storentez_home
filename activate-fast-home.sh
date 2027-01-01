#!/usr/bin/env bash
# Run only against the deployed Storentez installation.
set -Eeuo pipefail
umask 022
REL=$(readlink -f /opt/storentez/current)
cd "$REL"
CONF=/var/webuzo-data/apache2/custom/domains/storentez.com.conf
HTTPD=/usr/local/apps/apache2/bin/httpd
test -f "$CONF"
grep -q '^# STORENTEZ_MANAGED_PROXY_V1$' "$CONF"
test -x .venv/bin/python
test -f build_fast_home.py
test -f test_fast_home.py
test -f assets/showcase/fast-home.mjs
BACKUP="/var/backups/storentez/fast-home-$(date +%Y%m%d-%H%M%S)"
install -d -m 700 "$BACKUP"
cp -a "$CONF" "$BACKUP/domain.conf"
if [ -f fast-home.html ]; then cp -a fast-home.html "$BACKUP/home.html"; fi
rollback(){
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "Fast homepage activation failed; restoring prior routing."
    cp -p "$BACKUP/domain.conf" "$CONF"
    if [ -f "$BACKUP/home.html" ]; then cp -p "$BACKUP/home.html" fast-home.html; else rm -f fast-home.html; fi
    "$HTTPD" -t && "$HTTPD" -k graceful || true
    systemctl restart storentez-web || true
  fi
}
trap rollback EXIT
echo "========== OPTIMIZING IMAGES =========="
.venv/bin/python -m pip install --disable-pip-version-check 'Pillow>=11,<14'
echo "========== BUILDING FAST HOMEPAGE =========="
.venv/bin/python build_fast_home.py --warm
chmod 755 fast-public
chmod 644 fast-home.html
echo "========== TESTING =========="
TMPDB=$(mktemp -d)
CONTACT_DB="$TMPDB/test.sqlite3" GEMINI_API_KEY="" .venv/bin/python -m unittest test_fast_home test_public_performance test_ai_experience test_contact_inbox test_blog_pages -v
rm -rf "$TMPDB"
echo "========== DIRECT APACHE ASSET DELIVERY =========="
.venv/bin/python - "$CONF" "$REL" <<'PY'
from pathlib import Path
import sys,re
p=Path(sys.argv[1])
rel=Path(sys.argv[2])
s=p.read_text()
s=re.sub(r"(?ms)^# BEGIN STORENTEZ_FAST_ASSETS\n.*?^# END STORENTEZ_FAST_ASSETS\n?", "",s)
rule=re.search(r"(?m)^ProxyPass\s+/\s+http://127\.0\.0\.1:15062/[^\n]*$",s)
if not rule:
    raise SystemExit("Expected Storentez proxy route not found; Apache config unchanged.")
block='''# BEGIN STORENTEZ_FAST_ASSETS
ProxyPass /_fast-assets/ !
Alias /_fast-assets/ "/opt/storentez/current/fast-public/"
<Directory "/opt/storentez/current/fast-public/">
    Options -Indexes +FollowSymLinks
    AllowOverride None
    Require all granted
    <IfModule mod_headers.c>
        Header set Cache-Control "public, max-age=31536000, immutable"
        Header set X-Content-Type-Options "nosniff"
    </IfModule>
    <IfModule mod_mime.c>
        AddType image/webp .webp
        AddType font/woff2 .woff2
        AddType font/woff .woff
        AddType image/svg+xml .svg
    </IfModule>
</Directory>
# END STORENTEZ_FAST_ASSETS
'''
p.write_text(s[:rule.start()]+block+s[rule.start():])
PY
"$HTTPD" -t
"$HTTPD" -k graceful
systemctl restart storentez-web
for i in $(seq 1 20); do
    if curl -fsS --max-time 3 http://127.0.0.1:15062/healthz >/dev/null 2>&1; then break; fi
    sleep 1
done
curl -fsS --max-time 15 https://storentez.com/healthz
echo
echo "========== VERIFY LIVE HOMEPAGE =========="
OUT=$(mktemp)
curl -fsS --compressed --max-time 30 https://storentez.com/ -o "$OUT"
grep -q '/_assets/showcase/fast-home.mjs' "$OUT"
if grep -q 'data-framer-bundle' "$OUT"; then echo "Old runtime still present"; exit 1; fi
ASSET=$(grep -oE '/_fast-assets/[a-f0-9]{32}\.[a-z0-9]+' "$OUT" | head -n 1 || true)
test -n "$ASSET"
curl -fsSI --max-time 15 "https://storentez.com$ASSET" | grep -Ei 'HTTP/|content-type|content-length|cache-control'
rm -f "$OUT"
echo "========== PRODUCTION TIMING =========="
for url in https://storentez.com/ https://storentez.com/?classic=1; do
    curl -fsS --compressed -o /dev/null --max-time 30 -w 'URL: %{url_effective}\nTTFB: %{time_starttransfer}s\nTransfer: %{time_total}s\nDownloaded: %{size_download} bytes\n\n' "$url"
done
systemctl is-active --quiet storentez-web
systemctl is-active --quiet storentez-chat-worker
trap - EXIT
echo "FAST_HOMEPAGE_LIVE"
echo "Original homepage fallback: https://storentez.com/?classic=1"
