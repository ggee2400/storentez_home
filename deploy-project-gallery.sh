#!/usr/bin/env bash
# Install a pinned Storentez gallery update on the existing Webuzo VPS.
set -Eeuo pipefail
umask 022
revision=${1:?Pass the gallery commit SHA}
[[ "$revision" =~ ^[a-f0-9]{40}$ ]]
cd /opt/storentez/current
release=$(pwd -P)
stage=$(mktemp -d)
backup=$(mktemp -d /var/backups/storentez/gallery.XXXXXXXX)
base=https://raw.githubusercontent.com/ggee2400/storentez_home/$revision
assets=assets/showcase
files=()
for category in school marketplace crypto payments forex commerce logistics crm health inventory ai; do
    for part in preview detail mobile; do
        files+=("$assets/concepts/$category/$part.webp")
    done
done
for category in marketplace crypto payments commerce logistics ai; do
    files+=("$assets/concepts/$category/motion.mp4")
done
files+=("$assets/projects.css" "$assets/project-types.mjs" "$assets/contact-form.mjs" "$assets/projects.mjs")
applied=0

cleanup() {
    local status=$?
    if ((status != 0 && applied)); then
        for file in "${files[@]}"; do
            if [[ -f "$backup/$file" ]]; then
                install -m 644 "$backup/$file" "$release/$file"
            else
                rm -f "$release/$file"
            fi
        done
    fi
    rm -rf "$stage"
}
trap cleanup EXIT
for file in "${files[@]}"; do
    mkdir -p "$stage/$(dirname "$file")"
    curl -fsSL --retry 2 --max-time 40 "$base/$file" -o "$stage/$file"
    test -s "$stage/$file"
    if [[ -f "$file" ]]; then
        mkdir -p "$backup/$(dirname "$file")"
        cp -p "$file" "$backup/$file"
    fi
done
.venv/bin/python - "$stage/$assets/concepts" <<'PY'
from pathlib import Path
import sys
from PIL import Image

root = Path(sys.argv[1])
images = list(root.glob("*/*.webp"))
movies = list(root.glob("*/*.mp4"))
assert len(images) == 33 and len(movies) == 6
for path in images:
    with Image.open(path) as image:
        assert image.format == "WEBP"
        image.verify()
for path in movies:
    assert path.open("rb").read(8)[4:8] == b"ftyp", path
PY

applied=1
for file in "${files[@]}"; do
    mkdir -p "$(dirname "$file")"
    temp="$file.gallery-new"
    install -m 644 "$stage/$file" "$temp"
    mv -f "$temp" "$file"
done
for file in "$assets/projects.mjs" "$assets/projects.css" "$assets/concepts/ai/preview.webp"; do
    printf 'Verifying %s\n' "$file"
    curl -fsSL --max-time 20 "https://storentez.com/_$file" -o "$stage/live"
    cmp "$stage/$file" "$stage/live"
done
printf 'Verifying %s\n' "$assets/concepts/ai/motion.mp4"
curl -fsSL --max-time 20 "https://storentez.com/_$assets/concepts/ai/motion.mp4" -o "$stage/live"
cmp "$stage/$assets/concepts/ai/motion.mp4" "$stage/live"
printf '%s\n' 'STORENTEZ_PROJECT_GALLERY_UPDATED' "Backups are in $backup"
