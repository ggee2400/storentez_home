"""Build optimized public pages from the branded capture without modifying the originals."""
import hashlib
import argparse
import base64
import io
from concurrent.futures import ThreadPoolExecutor
import html
import json
import os
import re
import shutil
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, Comment
from blog_pages import _reveal, _absolute_links, render_blog
from site_motion import collect_loops, attach_loops, attach_motion_script, remove_error_navigation, attach_integration_veins, attach_original_mobile_nav, restore_captured_settings
from mirror import ROOT, SITE, CDN, asset_path, download_asset

PUBLIC = ROOT / "fast-public"
OUTPUT = ROOT / "fast-home.html"
PAGES = ROOT / "fast-pages"
ASSET = re.compile(r"""(?:/_assets/)[^<>"'\x60\s\\(),;]+""")
EXT = {".png",".jpg",".jpeg",".webp",".avif",".gif",".svg",".ico",".woff",".woff2"}
BRAND = {"wXnyZRIxNTskCYfZxaUW8sl0bo":"header.svg","eDQ7HIqAK4kdYZ3DQ5CyZeQqhV0":"footer.svg","k1nDp5coKhmkbZjPAmSKhLZETA":"emblem.svg","qFI9mNVjll1GethbbZE3aHfnMYY":"favicon.png","f3BE62cPHjDKlnX96Ec1fPR4o0":"apple-touch-icon.png"}
STYLE = """
.stz-faq-wrap{height:auto!important;min-height:60px!important}.stz-faq-card{height:auto!important;min-height:60px;flex-direction:column!important;overflow:visible!important}.stz-faq-card [data-framer-name="question"]{cursor:pointer;width:100%}.stz-faq-answer{padding:0 22px 20px;color:#606266;font:400 15px/1.65 Inter,Arial,sans-serif;width:100%;box-sizing:border-box}.stz-faq-answer[hidden]{display:none!important}.stz-faq-card[data-stz-open] .framer-1d84p0r{transform:rotate(90deg)!important}

[data-framer-name="Navigation Close - Phone"] [data-framer-name="Icon"]{cursor:pointer}
.stz-fast-menu{display:none;position:fixed;top:78px;left:12px;right:12px;z-index:10000;background:#fff;box-shadow:0 12px 30px #14172820;border-radius:16px;padding:18px;flex-direction:column;gap:15px}
.stz-fast-menu[data-open]{display:flex}
.stz-fast-menu a{color:#17171d;text-decoration:none;font:500 16px Inter,Arial,sans-serif;padding:5px}
.stz-fast-menu a:last-child{color:#fff;background:#5235ef;border-radius:24px;padding:12px;text-align:center}
@media(min-width:810px){.stz-fast-menu{display:none!important}}
[data-framer-name="Avatar Image"][role="button"]{cursor:pointer}
[data-framer-name="Avatar Image"][role="button"]:focus-visible{outline:2px solid #5235ef;outline-offset:4px}

"""

def optimized_media(data, suffix, brand=None):
    try:
        from PIL import Image, ImageOps
        if brand in {"header.svg","footer.svg"}:
            match = re.search(rb'data:image/png;base64,([A-Za-z0-9+/=]+)', data)
            if not match:
                return data, suffix
            original = Image.open(io.BytesIO(base64.b64decode(match.group(1))))
            original.thumbnail((720, 250), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            original.convert("RGBA").save(output, format="WEBP", lossless=True, method=4)
            if len(output.getvalue()) < len(data):
                return output.getvalue(), ".webp"
        elif suffix in {".png",".jpg",".jpeg",".webp",".avif"} and len(data) > 80000:
            with Image.open(io.BytesIO(data)) as original:
                if getattr(original, "n_frames", 1) != 1:
                    return data, suffix
                image = ImageOps.exif_transpose(original)
                image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
                output = io.BytesIO()
                image.save(output, format="WEBP", quality=88, method=4)
                if len(output.getvalue()) < len(data) * .85:
                    return output.getvalue(), ".webp"
    except Exception:
        # An unsupported or malformed image remains byte-for-byte unchanged.
        pass
    return data, suffix

def warm_home(soup):
    urls = []
    seen = set()
    # Prioritize actual homepage image src/srcset before font/style references.
    values = [str(tag.get(key,"")) for tag in soup.select("img") for key in ("src","srcset")]
    values += [str(tag.string or "") for tag in soup.find_all("style")]
    values += [str(tag.get("style","")) for tag in soup.select("[style]")]
    for value in values:
        for match in ASSET.finditer(value):
            raw = html.unescape(match.group())
            path = urlsplit(raw).path
            if Path(path).suffix.lower() not in EXT or Path(path).stem in BRAND or path.startswith("/_assets/showcase/"):
                continue
            url = CDN + raw[len("/_assets"):]
            if url not in seen:
                seen.add(url)
                if not asset_path(url).is_file():
                    urls.append(url)
    print("Warming missing homepage media:", len(urls), flush=True)
    def fetch(url):
        return not download_asset(url, timeout=(3,6))[1]
    with ThreadPoolExecutor(max_workers=8) as pool:
        print("Homepage assets recovered:", sum(pool.map(fetch, urls[:120])), flush=True)

def build(warm=False, route="/", output=None, shared=None):
    source = SITE / route.strip("/") / "index.html"
    output = output or OUTPUT
    is_blog = route == "/blog" or route.startswith("/blog/")
    runtime = route == "/power-ups"
    raw = render_blog(source, route, SITE / "blog") if is_blog else source.read_text(encoding="utf-8")
    soup = BeautifulSoup(raw, "html.parser")
    if not runtime:
        original = BeautifulSoup(source.read_text(encoding="utf-8"), "html.parser")
        captured_loops = collect_loops(original)
    if not runtime and not is_blog:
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
        _absolute_links(soup, route)
        # The native ticker replaces these old client logos.
        if route == "/":
            for section in soup.select('[data-framer-name="Client Section"]'):
                section.clear()
                section.append(soup.new_tag("storentez-countries"))
        attach_original_mobile_nav(soup)
        style = soup.new_tag("style")
        style.string = STYLE
        soup.head.append(style)
        script = soup.new_tag("script", type="module", src="/_assets/showcase/fast-home.mjs")
        soup.body.append(script)
    elif is_blog:
        _absolute_links(soup, route)
    if not is_blog:
        remove_error_navigation(soup, runtime=runtime)
    if not runtime:
        attach_loops(soup, captured_loops)
        restore_captured_settings(soup, original, route)
        if route == '/':
            attach_integration_veins(soup)
        if not is_blog:
            attach_motion_script(soup)
    hero = soup.select_one('[data-framer-name="Hero Section"]') or soup.select_one("section")
    for img in soup.find_all("img"):
        critical = bool(hero and hero in img.parents) or img.get("alt") == "Storentez" and any(p.name == "header" for p in img.parents)
        img["loading"] = "eager" if critical else "lazy"
        img["decoding"] = "async"
        if img.get("alt") == "Hero Image" and critical:
            img["fetchpriority"] = "high"
        elif not critical:
            img["fetchpriority"] = "low"
    # Publish a content-addressed, image/font-only directory; no secrets or source files.
    if warm:
        warm_home(soup)
    PUBLIC.mkdir(mode=0o755, exist_ok=True)
    mapping = {} if shared is None else shared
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
            data, extension = optimized_media(data, source.suffix.lower(), brand)
            key = hashlib.sha256(data).hexdigest()[:32] + extension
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
                updated = replace(value)
                if not runtime:
                    tag[key] = updated
        if tag.name == "style" and tag.string:
            updated = replace(str(tag.string))
            if not runtime:
                tag.string.replace_with(updated)
    # Register before Framer hydration, so navigation never renders the legacy home.
    for logo in soup.select('a.framer-17grir, a[data-framer-name="Footer Logo"]'):
        logo["href"] = "/"
    home_navigation = soup.new_tag("script", id="stz-canonical-home-nav")
    home_navigation.string = """window.addEventListener('click',function(event){
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      var a=event.composedPath().find(function(n){return n instanceof HTMLAnchorElement;});
      if(!a||a.download||(a.target&&a.target!=='_self'))return;
      var u=new URL(a.href,location.href);
      if(u.origin!==location.origin)return;
      if(a.matches('.framer-17grir,[data-framer-name="Footer Logo"]')||u.pathname==='/'||u.pathname==='/index.html'){
        event.preventDefault();event.stopImmediatePropagation();location.assign('/');
      }
    },true);"""
    soup.head.insert(0, home_navigation)
    for icon in soup.select('link[rel="icon"]'):
        icon["href"] = "/favicon.ico?v=3"
    brand_style = soup.new_tag("style", id="stz-brand-layout")
    brand_style.string = ".framer-X4rtT .framer-17grir{width:166px!important}.framer-ctUua .framer-qainju{width:172px!important}.framer-ctUua [data-framer-name=\"Footer Logo\"] img,.framer-X4rtT .framer-17grir img{object-fit:contain!important;object-position:left center!important}@media(max-width:480px){.framer-X4rtT .framer-17grir{width:150px!important}.framer-ctUua .framer-qainju{width:155px!important}}"
    soup.head.append(brand_style)
    result = str(soup)
    if route == "/":
        assert "storentez-projects" in result and "storentez-ai-services" in result
    if not runtime:
        assert "data-framer-bundle" not in result and "modulepreload" not in result
    output.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
    tmp = output.with_suffix(".tmp")
    tmp.write_text(result,encoding="utf-8")
    os.chmod(tmp,0o644)
    os.replace(tmp,output)
    print("FAST_HOME_BUILT" if route == "/" else "FAST_PAGE_BUILT", route, "bytes:",len(result.encode()),"localized assets:",len(mapping))
    return mapping

def build_all(warm=False):
    shared = {}
    build(warm, "/", OUTPUT, shared)
    for target in sorted(SITE.rglob("index.html")):
        if target.parent == SITE:
            continue
        route = "/" + target.parent.relative_to(SITE).as_posix()
        build(warm, route, PAGES / route.strip("/") / "index.html", shared)
    mapping = ROOT / "fast-assets-map.json"
    temp = mapping.with_suffix(".tmp")
    temp.write_text(json.dumps(shared, separators=(",",":")), encoding="utf-8")
    os.chmod(temp, 0o644)
    os.replace(temp,mapping)
    print("ALL_PUBLIC_PAGES_BUILT")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--warm", action="store_true")
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    if args.all:
        build_all(args.warm)
    else:
        build(args.warm)
