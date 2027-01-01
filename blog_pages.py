"""Render the saved Framer blog without depending on the missing remote CMS."""
import copy
import re
from urllib.parse import urljoin, urlsplit

from bs4 import BeautifulSoup
from site_motion import mark_entrance, remove_error_navigation, attach_motion_script

MOBILE_STYLE = """
.stz-blog-mobile-menu{display:none;padding:12px 18px 18px;background:#fff;
border-radius:0 0 18px 18px;box-shadow:0 12px 24px #10152115}
.stz-blog-mobile-menu[data-open]{display:flex;flex-direction:column;gap:14px}
.stz-blog-mobile-menu a{color:#14171d;text-decoration:none;font:500 16px Inter,Arial,sans-serif}
.stz-blog-mobile-menu a:last-child{color:white;background:#5235ef;border-radius:24px;padding:12px 18px;text-align:center}
[data-framer-name="Navigation Close - Phone"] [data-framer-name="Icon"]{cursor:pointer}
"""

MOBILE_SCRIPT = """
(function(){
  const header=document.querySelector('[data-framer-name="Navigation Close - Phone"]');
  if(!header)return;
  const toggle=header.querySelector('[data-framer-name="Icon"]');
  const menu=header.querySelector('.stz-blog-mobile-menu');
  if(!toggle||!menu)return;
  function setOpen(open){menu.toggleAttribute('data-open',open);toggle.setAttribute('aria-expanded',String(open));}
  toggle.addEventListener('click',()=>setOpen(!menu.hasAttribute('data-open')));
  toggle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle.click();}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false);});
  document.addEventListener('click',e=>{if(!header.contains(e.target))setOpen(false);});
})();
"""

def _reveal(soup):
    for tag in soup.select("[style]"):
        style = tag["style"]
        if not re.search(r"(?:^|;)\s*opacity\s*:\s*(?:0(?:\.0+)?|0\.001)\s*(?:;|$)", style):
            continue
        # Only initial entrance states, not the intentionally hidden button faces.
        if not re.search(r"translateY\(|translateX\(0(?:px)?\).*translateY\(", style):
            continue
        if "rotateX(-60" in style or "scale(0)" in style:
            continue
        mark_entrance(tag, style)
        parts = [part for part in style.split(";")
                 if part.split(":", 1)[0].strip() not in {"opacity", "transform", "filter", "will-change"}]
        tag["style"] = ";".join(parts) + ";opacity:1;transform:none;filter:none"

def _absolute_links(soup, path):
    # Framer generated these links for the non-trailing-slash document URLs.
    base = "https://local.invalid/" + path.strip("/")
    for anchor in soup.select("a[href]"):
        href = anchor["href"]
        if href.startswith(("./", "../")):
            parsed = urlsplit(urljoin(base, href))
            anchor["href"] = parsed.path + (("?" + parsed.query) if parsed.query else "") + (("#" + parsed.fragment) if parsed.fragment else "")

def _append_remaining_posts(soup, blog_dir):
    grid = soup.select_one('[data-framer-name="Blog Section"] .framer-2lkdeh')
    if not grid:
        return
    cards = grid.select("a.framer-yx97tn[href]")
    if not cards:
        return
    existing = {urlsplit(card["href"]).path.rstrip("/").split("/")[-1] for card in cards}
    button = grid.select_one(".framer-1uezk70-container")
    for target in sorted(blog_dir.glob("*/index.html")):
        slug = target.parent.name
        if slug in existing:
            continue
        article = BeautifulSoup(target.read_text(encoding="utf-8"), "html.parser")
        detail = article.select_one('[data-framer-name="Blog Detail"]')
        if not detail:
            continue
        title = detail.select_one("h1")
        image = detail.select_one('[data-framer-name="Image"] img[src]')
        date = detail.select_one('[data-framer-name="Date"]')
        if not title or not image:
            continue
        card = copy.deepcopy(cards[-1])
        card["href"] = "/blog/" + slug
        card.attrs.pop("data-framer-appear-id", None)
        card["style"] = "opacity:1;transform:none"
        for heading in card.select('[data-framer-name="Title"] h6'):
            heading.clear()
            heading.append(title.get_text(" ", strip=True))
        for node in card.select('[data-framer-name="Date"] p'):
            node.clear()
            if date:
                node.append(date.get_text(" ", strip=True))
        for img in card.select('img[alt="Blog Image"]'):
            img["src"] = image["src"]
            img.attrs.pop("srcset", None)
            img.attrs.pop("sizes", None)
        for badge in card.select('[data-framer-name="Featured Icon"]'):
            badge.decompose()
        if button:
            button.insert_before(card)
        else:
            grid.append(card)
        existing.add(slug)
    # All captured articles are visible; no remote pagination required.
    if button:
        button.decompose()

def render_blog(target, path, blog_dir):
    soup = BeautifulSoup(target.read_text(encoding="utf-8"), "html.parser")
    # Framer hydration fetches a missing CMS collection and unmounts the visible SSR.
    # Use the existing captured HTML and styles instead, without its runtime.
    for script in list(soup.find_all("script")):
        if script.get("id") != "storentez-cta-v2" and script.get("type") != "application/ld+json":
            script.decompose()
    for link in list(soup.find_all("link")):
        if "modulepreload" in link.get("rel", []):
            link.decompose()
    main = soup.select_one("#main")
    if main:
        main.attrs.pop("data-framer-hydrate-v2", None)
    _absolute_links(soup, path)
    if path.strip("/") == "blog":
        _append_remaining_posts(soup, blog_dir)
    _reveal(soup)
    header = soup.select_one('[data-framer-name="Navigation Close - Phone"]')
    if header:
        toggle = header.select_one('[data-framer-name="Icon"]')
        if toggle:
            toggle["role"] = "button"
            toggle["aria-label"] = "Open navigation"
            toggle["aria-expanded"] = "false"
            toggle["aria-controls"] = "stz-blog-mobile-menu"
            menu = soup.new_tag("nav", id="stz-blog-mobile-menu", attrs={"class": "stz-blog-mobile-menu", "aria-label": "Mobile navigation"})
            for href, text in [("/", "Home"), ("/about", "About"), ("/blog", "Blog"), ("/changelog", "Updates"), ("/power-ups", "Solutions"), ("/contact", "Get a quote")]:
                anchor = soup.new_tag("a", href=href)
                anchor.string = text
                menu.append(anchor)
            header.append(menu)
            style = soup.new_tag("style")
            style.string = MOBILE_STYLE
            soup.head.append(style)
            script = soup.new_tag("script")
            script.string = MOBILE_SCRIPT
            soup.body.append(script)
    ai_script = soup.new_tag("script", type="module", src="/_assets/showcase/ai-experience.mjs")
    soup.body.append(ai_script)
    remove_error_navigation(soup)
    attach_motion_script(soup)
    return str(soup)
