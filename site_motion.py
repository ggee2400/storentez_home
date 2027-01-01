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


# Original SVG Path Shimmer files and direction from the captured home module.
VEINS = (
    ("framer-1ofnu4y-container", "6NkkVQcDWJSAuhcggjC7jf46HU", False),
    ("framer-se1vy1-container", "Rq6dk3tZvSFdOdWVUHCqR9bbinw", True),
    ("framer-8kqejq-container", "tY4igrqHQkt9DtMR5Wlz8d3iAA", True),
    ("framer-vuordy-container", "juNnTJb4XhIwb2Zm1MqO2UMjhM", True),
    ("framer-hgyyj3-container", "UAjP2h0lT2nZg3OKnZgPEnLtc", True),
    ("framer-4j6m4t-container", "cQtObXMqoOENBJFNHvGo8HO2w", True),
)
VEIN_CSS = """
.stz-vein-svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}
.stz-vein-pulse{opacity:0;stroke-dasharray:30 100;stroke-dashoffset:160}
.stz-vein-pulse[data-reverse]{stroke-dashoffset:30}
@keyframes stz-vein-forward{0%{stroke-dashoffset:160}86.9565%,100%{stroke-dashoffset:30}}
@keyframes stz-vein-reverse{0%{stroke-dashoffset:30}86.9565%,100%{stroke-dashoffset:160}}
@media(prefers-reduced-motion:no-preference){
[data-stz-veins] .stz-vein-pulse{opacity:1;animation:stz-vein-forward 2.3s cubic-bezier(.95,.04,.44,1) infinite;animation-play-state:paused}
[data-stz-veins] .stz-vein-pulse[data-reverse]{animation-name:stz-vein-reverse}
[data-stz-veins][data-stz-veins-playing] .stz-vein-pulse{animation-play-state:running}
}
@media(max-width:809.98px){
[data-stz-veins]{display:flex!important;min-height:72px;overflow:visible!important}
[data-stz-veins]>.framer-1ofnu4y-container,[data-stz-veins]>.framer-se1vy1-container,[data-stz-veins]>.framer-8kqejq-container,[data-stz-veins]>.framer-vuordy-container,[data-stz-veins]>.framer-hgyyj3-container,[data-stz-veins]>.framer-4j6m4t-container{display:block!important;position:absolute;inset:0}
}
"""

def attach_integration_veins(soup):
    from bs4 import BeautifulSoup
    for group in soup.select('[data-framer-name="SVG Path"]'):
        if not group.select_one(".framer-1ofnu4y-container"):
            continue
        group["data-stz-veins"] = ""
        group["aria-hidden"] = "true"
        for cls, file, reverse in VEINS:
            slot = group.select_one("." + cls)
            if slot is None:
                raise ValueError("Missing original integration path: " + cls)
            source = asset_path(CDN + "/assets/" + file + ".svg")
            original = BeautifulSoup(source.read_text(encoding="utf-8"),"html.parser")
            root = original.find("svg")
            path = original.find("path")
            if root is None or path is None or not path.get("d"):
                raise ValueError("Invalid captured integration SVG: " + file)
            viewbox = root.get("viewbox") or "0 0 " + root["width"] + " " + root["height"]
            svg = soup.new_tag("svg", attrs={"xmlns":"http://www.w3.org/2000/svg","viewBox":viewbox,"class":"stz-vein-svg","preserveAspectRatio":"xMidYMid meet","aria-hidden":"true","focusable":"false"})
            common = {"d":path["d"],"fill":"none","stroke-width":path.get("stroke-width","1.5"),"stroke-linecap":path.get("stroke-linecap","round"),"stroke-linejoin":path.get("stroke-linejoin","round")}
            svg.append(soup.new_tag("path", attrs={**common,"stroke":"rgba(82,53,239,0.2)","class":"stz-vein-track"}))
            pulse = soup.new_tag("path", attrs={**common,"stroke":"var(--token-0ebb4cb9-ebaa-4615-a594-9cba57efb1be, #5235ef)","pathLength":"100","class":"stz-vein-pulse"})
            if reverse:
                pulse["data-reverse"] = ""
            svg.append(pulse)
            slot.clear()
            slot.append(svg)
        style = soup.new_tag("style", id="stz-integration-vein-style")
        style.string = VEIN_CSS
        soup.head.append(style)
