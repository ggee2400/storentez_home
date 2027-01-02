#!/usr/bin/env bash
set -Eeuo pipefail
umask 022
cd /opt/storentez/current
REL=$(pwd -P)
REV=11ca7af509c0e9ee89d1f60d459815a54229ba43
URL="https://raw.githubusercontent.com/ggee2400/storentez_home/$REV"
STAGE=$(mktemp -d)
BACKUP="/var/backups/storentez/sitewide-$(date +%Y%m%d-%H%M%S)"
install -d -m 700 "$BACKUP"
FILES=(site/power-ups/index.html assets/sites/3kyggYn2zEOsUx2uAostNa/JNwm9B1iEH3c3MrmEEuky7s7o_0mqFG9vI8v8AWgfL0.BgqT9b5O.mjs app.py project_assistant.py build_fast_home.py blog_pages.py site_motion.py assets/showcase/site-motion.mjs assets/showcase/projects.mjs test_public_performance.py test_fast_site.py test_fast_home.py assets/showcase/ai-experience.mjs assets/showcase/contact-form.mjs assets/showcase/fast-home.mjs)
GENERATED=(fast-home.html fast-pages fast-assets-map.json)
APPLIED=0
cleanup(){
    rc=$?
    if [ "$rc" -ne 0 ] && [ "$APPLIED" -eq 1 ]; then
        echo "Restoring previous application and generated pages."
        for f in "${FILES[@]}" "${GENERATED[@]}"; do
            if [ -e "$BACKUP/$f" ]; then
                if [ "$f" = fast-pages ]; then rm -rf "$REL/fast-pages"; fi
                cp -a "$BACKUP/$f" "$REL/$f"
            else
                if [ "$f" = fast-pages ]; then rm -rf "$REL/fast-pages"; else rm -f "$REL/$f"; fi
            fi
        done
        systemctl restart storentez-web storentez-chat-worker || true
    fi
    rm -rf "$STAGE"
}
trap cleanup EXIT
echo "========== DOWNLOAD AND BACK UP =========="
for f in "${FILES[@]}"; do
    mkdir -p "$STAGE/$(dirname "$f")" "$BACKUP/$(dirname "$f")"
    curl -fsSL --retry 2 --max-time 45 "$URL/$f" -o "$STAGE/$f"
    if [ -e "$f" ]; then cp -a "$f" "$BACKUP/$f"; fi
done
for f in "${GENERATED[@]}"; do
    if [ -e "$f" ]; then cp -a "$f" "$BACKUP/$f"; fi
done
APPLIED=1
for f in "${FILES[@]}"; do
    install -m 644 "$STAGE/$f" "$f"
done
echo "========== BUILD ALL PUBLIC PAGES =========="
.venv/bin/python -c 'from PIL import Image'
.venv/bin/python build_fast_home.py --all --warm
echo "========== REGRESSION TESTS =========="
CONTACT_DB="$STAGE/test.sqlite3" GEMINI_API_KEY="" .venv/bin/python -m unittest test_fast_site test_fast_home test_public_performance test_ai_experience test_contact_inbox test_blog_pages -v
echo "========== RESTART AND VERIFY =========="
systemctl restart storentez-web storentez-chat-worker
for i in $(seq 1 20); do
    if curl -fsS --max-time 3 http://127.0.0.1:15062/healthz >/dev/null 2>&1; then break; fi
    sleep 1
done
curl -fsS --max-time 15 https://storentez.com/healthz
echo
systemctl is-active --quiet storentez-web
systemctl is-active --quiet storentez-chat-worker
for route in / /about /contact /changelog /power-ups /waitlist /blog /legal-pages/privacy-policy; do
    curl -fsS --compressed -o /dev/null --max-time 30 -w "%{url_effective} TTFB=%{time_starttransfer}s HTML=%{size_download} bytes\n" "https://storentez.com$route"
done
curl -fsS https://storentez.com/_assets/showcase/ai-experience.mjs -o "$STAGE/live-ai.mjs"
if grep -qi gemini "$STAGE/live-ai.mjs"; then echo "Old assistant branding still present"; exit 1; fi
STATUS=$(curl -sS --max-time 15 -o "$STAGE/error.html" -w "%{http_code}" https://storentez.com/nonexistent-page-check-404)
test "$STATUS" = 404
grep -q "stz-no-error-nav" "$STAGE/error.html"
curl -fsS --compressed --max-time 15 https://storentez.com/ -o "$STAGE/home.html"
grep -q "data-stz-enter" "$STAGE/home.html"
grep -q "data-stz-loop" "$STAGE/home.html"
grep -q "/_assets/showcase/site-motion.mjs" "$STAGE/home.html"
grep -q "stz-integration-vein-style" "$STAGE/home.html"
grep -q "stz-vein-pulse" "$STAGE/home.html"
grep -q "paper-fold" "$STAGE/live-ai.mjs"
grep -q "launcher-robot" "$STAGE/live-ai.mjs"
grep -q "robot-antenna" "$STAGE/live-ai.mjs"
grep -q "data-chat-open" "$STAGE/live-ai.mjs"
curl -fsS --max-time 20 https://storentez.com/_assets/showcase/site-motion.mjs -o "$STAGE/live-motion.mjs"
grep -q "stz-avatar-orbit" "$STAGE/live-motion.mjs"
grep -q "data-stz-native-nav" "$STAGE/live-motion.mjs"
grep -q "stz-original-nav-style" "$STAGE/home.html"
curl -fsS --max-time 20 https://storentez.com/_assets/sites/3kyggYn2zEOsUx2uAostNa/JNwm9B1iEH3c3MrmEEuky7s7o_0mqFG9vI8v8AWgfL0.BgqT9b5O.mjs -o "$STAGE/live-video.mjs"
grep -q "wzJ9tkUW0sk" "$STAGE/live-video.mjs"
if grep -q "8AHPXm9Y6mI" "$STAGE/live-video.mjs"; then echo "Old video still present"; exit 1; fi
echo "STORENTEZ_ROBOT_LAUNCHER_UPDATED"
echo "Backup: $BACKUP"
