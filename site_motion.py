"""Recover native animation metadata from the original Framer capture."""
import json
import re
from functools import lru_cache
from urllib.parse import urlsplit

from mirror import CDN, asset_path

# Footer variants all use this same captured link wrapper.
FOOTER_STYLE = """.framer-1v5990x{display:none!important}footer a[href="/404"],footer a[href="./404"],footer a[href="../404"],footer a[href="../../404"]{display:none!important}"""

def remove_error_navigation(soup, runtime=False):
    if not runtime:
        for a in list(soup.select("a[href]")):
            if a.get_text(strip=True) == "404" and urlsplit(a["href"]).path.rstrip("/").split("/")[-1] == "404":
                wrapper = a.find_parent(class_="framer-1v5990x")
                (wrapper or a).decompose()
    style = soup.new_tag("style", id="stz-no-error-nav")
    style.string = FOOTER_STYLE
    soup.head.append(style)

def mark_entrance(tag, style):
    # Preserve the initial state as metadata before making static markup visible.
    transform = re.search(r"(?:^|;)\s*transform\s*:\s*([^;]+)", style)
    if not transform:
        return
    initial = transform.group(1).strip()
    if not re.fullmatch(r"[\w\s.,()%+\-]+", initial):
        return
    tag["data-stz-enter"] = initial
    blur = re.search(r"filter\s*:\s*blur\(([\d.]+)px\)", style)
    if blur:
        tag["data-stz-blur"] = blur.group(1)
    if tag.name == "span" and blur:
        tag["data-stz-word"] = ""

@lru_cache(maxsize=64)
def module_loops(url):
    try:
        path = asset_path(CDN + url[len("/_assets"):])
        if not path.is_file() or path.stat().st_size > 12*1024*1024:
            return {}
        source = path.read_text(encoding="utf-8")
    except (OSError, ValueError):
        return {}
    result = {}
    for hit in re.finditer(r"__framer__loop:([\w$]+),__framer__loopEffectEnabled:!0", source):
        part = source[hit.end():hit.end()+2000].split("__framer__loop:",1)[0]
        cls = re.search(r"className:\x60(framer-[\w-]+)(?: [^\x60]*)?\x60", part)
        trans = re.search(r"__framer__loopTransition:([\w$]+)", part)
        if not cls or not trans:
            continue
        def object_fields(name):
            matches = re.findall(r"(?<![\w$])"+re.escape(name)+r"=\{([^{}]{1,500})\}", source)
            return matches[-1] if matches else ""
        values = object_fields(hit.group(1))
        transition = object_fields(trans.group(1))
        if not values or not transition:
            continue
        def number(fields, key, default):
            m = re.search(r"(?:^|,)"+key+r":(-?(?:\d+(?:\.\d*)?|\.\d+))(?:,|$)", fields)
            return float(m.group(1)) if m else default
        loop = {k:number(values,k,v) for k,v in {"x":0,"y":0,"rotate":0,"rotateX":0,"rotateY":0,"scale":1,"opacity":1,"skewX":0,"skewY":0}.items()}
        if loop == {"x":0,"y":0,"rotate":0,"rotateX":0,"rotateY":0,"scale":1,"opacity":1,"skewX":0,"skewY":0}:
            continue
        loop["seconds"] = max(.3,min(15,number(transition,"duration",3)))
        loop["delay"] = number(part,"__framer__loopRepeatDelay",0) if part.startswith("__framer__loopRepeatDelay") else 0
        delay = re.search(r"__framer__loopRepeatDelay:([\d.]+)",part)
        if delay:
            loop["delay"] = float(delay.group(1))
        loop["alternate"] = "__framer__loopRepeatType:\x60mirror\x60" in part
        result[cls.group(1)] = loop
    return result

def collect_loops(soup):
    loops = {}
    for link in soup.select('link[rel="modulepreload"][href]'):
        url = link["href"]
        if url.startswith("/_assets/") and url.endswith(".mjs"):
            loops.update(module_loops(url))
    return loops

def attach_loops(soup, loops):
    for cls, loop in loops.items():
        for tag in soup.find_all(class_=cls):
            tag["data-stz-loop"] = json.dumps(loop,separators=(",",":"))
    # This floating accent is present in the SSR markup but comes from a shared
    # component whose minified motion settings are not always captured.
    for tag in soup.select('[data-framer-name="Element 1"][style*="will-change:transform"],[data-framer-name="Element 2"][style*="will-change:transform"]'):
        if not tag.has_attr("data-stz-loop"):
            tag["data-stz-loop"] = '{"x":10,"y":-8,"seconds":4,"alternate":true}'

def attach_motion_script(soup):
    tag = soup.new_tag("script", type="module", src="/_assets/showcase/site-motion.mjs")
    soup.body.append(tag)
