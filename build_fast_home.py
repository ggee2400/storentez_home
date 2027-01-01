"""Build a fast static home from the captured, branded markup.

Do not mutate the original capture. Other routes retain their existing runtime.
Only explicitly published image/font files are copied into the Apache asset tree.
"""
import hashlib
import html
import json
import os
import re
import shutil
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, Comment
from blog_pages import _reveal, _absolute_links
from mirror import ROOT, SITE, CDN, asset_path

PUBLIC = ROOT / "fast-public"
OUTPUT = ROOT / "fast-home.html"
ASSET = re.compile(r"""(?:/_assets/)[^<>"'\x60\s\\(),;]+""")
EXT = {".png",".jpg",".jpeg",".webp",".avif",".gif",".svg",".ico",".woff",".woff2"}
BRAND = {"wXnyZRIxNTskCYfZxaUW8sl0bo":"header.svg","eDQ7HIqAK4kdYZ3DQ5CyZeQqhV0":"footer.svg","k1nDp5coKhmkbZjPAmSKhLZETA":"emblem.svg","qFI9mNVjll1GethbbZE3aHfnMYY":"favicon.png","f3BE62cPHjDKlnX96Ec1fPR4o0":"apple-touch-icon.png"}
STYLE = """
[data-framer-name="Navigation Close - Phone"] [data-framer-name="Icon"]{cursor:pointer}
.stz-fast-menu{display:none;position:fixed;top:78px;left:12px;right:12px;z-index:10000;background:#fff;box-shadow:0 12px 30px #14172820;border-radius:16px;padding:18px;flex-direction:column;gap:15px}
.stz-fast-menu[data-open]{display:flex}
.stz-fast-menu a{color:#17171d;text-decoration:none;font:500 16px Inter,Arial,sans-serif;padding:5px}
.stz-fast-menu a:last-child{color:#fff;background:#5235ef;border-radius:24px;padding:12px;text-align:center}
@media(min-width:810px){.stz-fast-menu{display:none!important}}
[data-framer-name="Avatar Image"][role="button"]{cursor:pointer}
[data-framer-name="Avatar Image"][role="button"]:focus-visible{outline:2px solid #5235ef;outline-offset:4px}
@media(prefers-reduced-motion:no-preference){[data-framer-name="Hero Section"]{animation:stz-fast-in .3s ease-out}@keyframes stz-fast-in{from{opacity:.85}to{opacity:1}}}
"""

def build():
    soup = BeautifulSoup((SITE / "index.html").read_text(encoding="utf-8"), "html.parser")
    for script in list(soup.find_all("script")):
        if script.get("id") == "storentez-cta-v2" or script.get("type") == "application/ld+json":
            continue
        if script.get("src") == "/_assets/showcase/projects.mjs":
            continue
        script.decompose()
    for link in list(soup.find_all("link")):
        if "modulepreload" in link.get("rel", []):
            link.decompose()
    main = soup.select_one("#main")
    if main:
        main.attrs.pop("data-framer-hydrate-v2", None)
    for tag in soup.select("[data-framer-appear-id]"):
        tag.attrs.pop("data-framer-appear-id", None)
    for comment in soup.find_all(string=lambda s: isinstance(s, Comment)):
        comment.extract()
    _reveal(soup)
    _absolute_links(soup, "/")
    # The native ticker replaces these old client logos.
    for section in soup.select('[data-framer-name="Client Section"]'):
        section.clear()
    header = soup.select_one('[data-framer-name="Navigation Close - Phone"]')
    if header:
        toggle = header.select_one('[data-framer-name="Icon"]')
        if toggle:
            toggle["role"] = "button"
            toggle["aria-label"] = "Open navigation"
            toggle["aria-expanded"] = "false"
            toggle["aria-controls"] = "stz-fast-menu"
            menu = soup.new_tag("nav", id="stz-fast-menu", attrs={"class":"stz-fast-menu","aria-label":"Mobile navigation"})
            for href, label in [("/", "Home"),("/about","About"),("/blog","Blog"),("/changelog","Updates"),("/power-ups","Solutions"),("/contact","Get a quote")]:
                anchor = soup.new_tag("a", href=href)
                anchor.string = label
                menu.append(anchor)
            soup.body.append(menu)
    style = soup.new_tag("style")
    style.string = STYLE
    soup.head.append(style)
    script = soup.new_tag("script", type="module", src="/_assets/showcase/fast-home.mjs")
    soup.body.append(script)
    hero = soup.select_one('[data-framer-name="Hero Section"]')
    for img in soup.find_all("img"):
        critical = bool(hero and hero in img.parents) or img.get("alt") == "Storentez" and any(p.name == "header" for p in img.parents)
        img["loading"] = "eager" if critical else "lazy"
        img["decoding"] = "async"
        if img.get("alt") == "Hero Image" and critical:
            img["fetchpriority"] = "high"
        elif not critical:
            img["fetchpriority"] = "low"
    # Publish a content-addressed, image/font-only directory; no secrets or source files.
    PUBLIC.mkdir(mode=0o755, exist_ok=True)
    mapping = {}
    def localize(raw):
        raw = html.unescape(raw)
        if raw in mapping:
            return mapping[raw]
        try:
            path = urlsplit(raw).path
            suffix = Path(path).suffix.lower()
            if suffix not in EXT:
                return raw
            brand = BRAND.get(Path(path).stem) if path.startswith("/_assets/images/") else None
            if brand:
                source = ROOT / "assets" / "brand" / brand
            else:
                source = asset_path(CDN + raw[len("/_assets"):])
            if not source.is_file():
                return raw
            data = source.read_bytes()
            key = hashlib.sha256(data).hexdigest()[:32] + source.suffix.lower()
            dest = PUBLIC / key
            if not dest.exists():
                fd, tmp = tempfile.mkstemp(dir=PUBLIC)
                with os.fdopen(fd,"wb") as out:
                    out.write(data)
                os.chmod(tmp,0o644)
                os.replace(tmp,dest)
            mapping[raw] = "/_fast-assets/" + key
            return mapping[raw]
        except (ValueError, OSError):
            return raw
    def replace(value):
        return ASSET.sub(lambda m: localize(m.group()), value)
    for tag in soup.find_all(True):
        for key in ("src","srcset","href","style","poster"):
            value = tag.get(key)
            if isinstance(value,str):
                tag[key] = replace(value)
        if tag.name == "style" and tag.string:
            tag.string.replace_with(replace(str(tag.string)))
    result = str(soup)
    assert "storentez-projects" in result and "storentez-ai-services" in result
    assert "data-framer-bundle" not in result and "modulepreload" not in result
    tmp = OUTPUT.with_suffix(".tmp")
    tmp.write_text(result,encoding="utf-8")
    os.chmod(tmp,0o644)
    os.replace(tmp,OUTPUT)
    print("FAST_HOME_BUILT", "bytes:",len(result.encode()),"localized assets:",len(mapping))

if __name__ == "__main__":
    build()
