#!/usr/bin/env bash
set -Eeuo pipefail
umask 022
cd /opt/storentez/current
REL=$(pwd -P)
REV=89cc0d7621f40fe49a555b46b0d0dd385963bd96
URL="https://raw.githubusercontent.com/ggee2400/storentez_home/$REV"
STAGE=$(mktemp -d)
BACKUP="/var/backups/storentez/sitewide-$(date +%Y%m%d-%H%M%S)"
install -d -m 700 "$BACKUP"
FILES=(assets/showcase/original-motion-engine.mjs test_ai_experience.py assets/showcase/countries.mjs assets/showcase/project-types.mjs assets/brand/header.svg assets/brand/footer.svg assets/brand/emblem.svg assets/brand/favicon.ico assets/brand/favicon.png assets/brand/apple-touch-icon.png site/power-ups/index.html assets/sites/3kyggYn2zEOsUx2uAostNa/JNwm9B1iEH3c3MrmEEuky7s7o_0mqFG9vI8v8AWgfL0.BgqT9b5O.mjs app.py project_assistant.py build_fast_home.py blog_pages.py site_motion.py assets/showcase/site-motion.mjs assets/showcase/projects.mjs test_public_performance.py test_fast_site.py test_fast_home.py assets/showcase/ai-experience.mjs assets/showcase/contact-form.mjs assets/showcase/fast-home.mjs)
FILES+=(assets/showcase/projects.css
    assets/showcase/concepts/ai/detail.webp
    assets/showcase/concepts/ai/mobile.webp
    assets/showcase/concepts/ai/motion.mp4
    assets/showcase/concepts/ai/preview.webp
    assets/showcase/concepts/commerce/detail.webp
    assets/showcase/concepts/commerce/mobile.webp
    assets/showcase/concepts/commerce/motion.mp4
    assets/showcase/concepts/commerce/preview.webp
    assets/showcase/concepts/crm/detail.webp
    assets/showcase/concepts/crm/mobile.webp
    assets/showcase/concepts/crm/preview.webp
    assets/showcase/concepts/crypto/detail.webp
    assets/showcase/concepts/crypto/mobile.webp
    assets/showcase/concepts/crypto/motion.mp4
    assets/showcase/concepts/crypto/preview.webp
    assets/showcase/concepts/forex/detail.webp
    assets/showcase/concepts/forex/mobile.webp
    assets/showcase/concepts/forex/preview.webp
    assets/showcase/concepts/health/detail.webp
    assets/showcase/concepts/health/mobile.webp
    assets/showcase/concepts/health/preview.webp
    assets/showcase/concepts/inventory/detail.webp
    assets/showcase/concepts/inventory/mobile.webp
    assets/showcase/concepts/inventory/preview.webp
    assets/showcase/concepts/logistics/detail.webp
    assets/showcase/concepts/logistics/mobile.webp
    assets/showcase/concepts/logistics/motion.mp4
    assets/showcase/concepts/logistics/preview.webp
    assets/showcase/concepts/marketplace/detail.webp
    assets/showcase/concepts/marketplace/mobile.webp
    assets/showcase/concepts/marketplace/motion.mp4
    assets/showcase/concepts/marketplace/preview.webp
    assets/showcase/concepts/payments/detail.webp
    assets/showcase/concepts/payments/mobile.webp
    assets/showcase/concepts/payments/motion.mp4
    assets/showcase/concepts/payments/preview.webp
    assets/showcase/concepts/school/detail.webp
    assets/showcase/concepts/school/mobile.webp
    assets/showcase/concepts/school/preview.webp
)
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
grep -q "liquidTiles(open)" "$STAGE/live-ai.mjs"
grep -q "liquid-tile" "$STAGE/live-ai.mjs"
grep -q "const cols=2,rows=3;" "$STAGE/live-ai.mjs"
grep -q "liquid-metal-rim" "$STAGE/live-ai.mjs"
if grep -q "journal-cover" "$STAGE/live-ai.mjs"; then echo "Old journal effect remains"; exit 1; fi
curl -fsS --max-time 20 https://storentez.com/_assets/showcase/fast-home.mjs -o "$STAGE/live-faq.mjs"
grep -q "stz-original-accordion-motion" "$STAGE/live-faq.mjs"
grep -q "duration:600,bounce:.2" "$STAGE/live-faq.mjs"
grep -q "launcher-robot" "$STAGE/live-ai.mjs"
grep -q "launcher chatBtn" "$STAGE/live-ai.mjs"
grep -q "linear-gradient(147deg,#FFE53B,#FF2525,#FFE53B)" "$STAGE/live-ai.mjs"
grep -q "data-chat-open" "$STAGE/live-ai.mjs"
curl -fsS --max-time 20 https://storentez.com/_assets/showcase/site-motion.mjs -o "$STAGE/live-motion.mjs"
grep -q "stz-avatar-orbit" "$STAGE/live-motion.mjs"
grep -q "stz-original-appear" "$STAGE/home.html"
grep -q "stz-original-button-motion" "$STAGE/live-motion.mjs"
curl -fsS --max-time 20 https://storentez.com/_assets/showcase/original-motion-engine.mjs -o "$STAGE/live-engine.mjs"
grep -q "animateAppearEffects" "$STAGE/live-engine.mjs"
grep -q "data-stz-native-nav" "$STAGE/live-motion.mjs"
grep -q "stz-original-nav-style" "$STAGE/home.html"
curl -fsS --max-time 20 https://storentez.com/_assets/sites/3kyggYn2zEOsUx2uAostNa/JNwm9B1iEH3c3MrmEEuky7s7o_0mqFG9vI8v8AWgfL0.BgqT9b5O.mjs -o "$STAGE/live-video.mjs"
grep -q "wzJ9tkUW0sk" "$STAGE/live-video.mjs"
if grep -q "8AHPXm9Y6mI" "$STAGE/live-video.mjs"; then echo "Old video still present"; exit 1; fi
echo "========== VERIFY BRAND ASSETS =========="
.venv/bin/python - <<'CHECK_ICONS'
from PIL import Image
from pathlib import Path
p = Path("assets/brand")
with Image.open(p/"favicon.ico") as im:
    assert im.format == "ICO"
    assert {(16,16),(32,32),(48,48)} <= im.ico.sizes()
    im.load()
for f, size in [("favicon.png", (64,64)), ("apple-touch-icon.png", (180,180))]:
    with Image.open(p/f) as im:
        assert im.format == "PNG" and im.size == size
        im.load()
print("BRAND_ICONS_VALID")
CHECK_ICONS
curl -fsS --compressed --max-time 20 "https://storentez.com/favicon.ico?v=3" -o "$STAGE/live-favicon.ico"
cmp "$STAGE/live-favicon.ico" assets/brand/favicon.ico
grep -q 'favicon.ico?v=3' "$STAGE/home.html"
grep -q 'stz-brand-layout' "$STAGE/home.html"
grep -q "stz-canonical-home-nav" "$STAGE/home.html"
grep -q "<storentez-countries" "$STAGE/home.html"
grep -q "container-ia-chat" "$STAGE/live-ai.mjs"
grep -q "voice-card" "$STAGE/live-ai.mjs"
if grep -q '<p class="sharing">Project chats are saved on this browser' "$STAGE/live-ai.mjs"; then echo "Old chat notice still visible"; exit 1; fi
grep -q "grid-template-columns:repeat(2,minmax(0,1fr))" "$STAGE/live-ai.mjs"
grep -q "<h2>What are you looking to build?</h2>" "$STAGE/live-ai.mjs"
echo "STORENTEZ_ACCORDION_AND_LIQUID_CHAT_UPDATED"
echo "Backup: $BACKUP"
