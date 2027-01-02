import { projects } from './project-types.mjs';
import './contact-form.mjs';
import './countries.mjs';
import './ai-experience.mjs';

// Keep the error page out of every responsive footer, including the classic runtime.
const footerVisibility=document.createElement('style');
footerVisibility.textContent='.framer-1v5990x{display:none!important}';
document.head.append(footerVisibility);
 
// A full document navigation keeps the blog independent of Framer's CMS router.
window.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.composedPath().find(node => node instanceof HTMLAnchorElement);
  if (!anchor || anchor.download || (anchor.target && anchor.target !== '_self')) return;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || !(/^\/(?:blog|contact|waitlist)(?:\/|$)/.test(url.pathname) || url.pathname === '/' || url.pathname === '/index.html')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  location.assign(url.pathname === '/' || url.pathname === '/index.html' ? '/' : url.href);
}, true);


const galleryBase = '/_assets/showcase/';

const platforms = [
  ['Android', 'android', 'https://www.android.com/'],
  ['Linux', 'linux', 'https://www.kernel.org/'],
  ['ChromeOS', 'chromeos', 'https://chromeos.google/'],
];

class StorentezPlatforms extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({mode: 'open'}).innerHTML = `
      <style>
        :host{display:contents}
        a{width:44px;height:44px;display:grid;place-items:center;flex:none;border-radius:50%;background:#fff;box-shadow:0 2px 8px #1e255412;transition:transform .2s,box-shadow .2s}
        a:hover{transform:translateY(-2px);box-shadow:0 5px 13px #1e255424}
        a:focus-visible{outline:2px solid #5b4dff;outline-offset:3px}
        img{display:block;width:20px;height:20px;object-fit:contain}
        @media(max-width:480px){a{width:40px;height:40px}}
      </style>
      ${platforms.map(([label, icon, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}"><img width="20" height="20" src="${galleryBase}${icon}.svg" alt=""></a>`).join('')}
    `;
  }
}
customElements.define('storentez-platforms', StorentezPlatforms);

const interval = 3500;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const galleryRoot = project => `${galleryBase}concepts/${project.slug}/`;
const projectCover = project => `${galleryRoot(project)}preview.webp`;
const motionProjects = new Set(['marketplace', 'crypto', 'payments', 'commerce', 'logistics', 'ai']);
const galleryImages = [
  ['preview', 'Main concept', 960, 560],
  ['detail', 'Second screen', 960, 560],
  ['mobile', 'Mobile concept', 380, 710],
];
const wrap = index => (index + projects.length) % projects.length;
const arrow = direction => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="${direction < 0 ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const openIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M6 18 18 6M8 6h10v10" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';

class ProjectShowcase extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.mount();
    this.observer = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.refreshTimer();
    }, {threshold: 0.2});
    this.observer.observe(this);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    clearTimeout(this.galleryCloseTimer);
    if (this.dialog?.open) this.dialog.close();
    this.unlockPage();
    document.removeEventListener('visibilitychange', this.onVisibility);
    clearInterval(this.timer);
  }

  mount() {
    this.active = 0;
    this.autoplay = !reducedMotion.matches;
    this.onVisibility = () => this.refreshTimer();
    const root = this.attachShadow({mode: 'open'});
    root.innerHTML = `
      <link rel="stylesheet" href="${galleryBase}projects.css">
      <style>
        .project-card{cursor:pointer}
        .gallery-dialog{position:fixed;inset:0;width:100%;max-width:none;height:100%;max-height:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:transparent;overflow:hidden;overscroll-behavior:contain;color:inherit;--gallery-ease:cubic-bezier(.19,1,.22,1);--return-x:0px;--return-y:0px;--return-scale:.2}
        .gallery-dialog::backdrop{background:transparent;backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px);transition:backdrop-filter .46s ease,-webkit-backdrop-filter .46s ease}
        .gallery-dialog[data-state="open"]::backdrop{backdrop-filter:blur(32px) saturate(.78);-webkit-backdrop-filter:blur(32px) saturate(.78)}
        .gallery-scroll{position:absolute;inset:0;box-sizing:border-box;width:100%;height:100%;height:100dvh;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:clamp(18px,4vw,58px) clamp(12px,4vw,60px) calc(118px + env(safe-area-inset-bottom));touch-action:pan-y;background:transparent}
        .gallery-grid{transform-origin:50% 50%;transform:translate3d(var(--return-x),var(--return-y),0) scale(var(--return-scale));opacity:0;transition:transform .62s var(--gallery-ease),opacity .34s ease;will-change:transform,opacity}
        .gallery-dialog[data-state="open"] .gallery-grid{transform:translate3d(0,0,0) scale(1);opacity:1}
        .gallery-dialog[data-state="closing"] .gallery-grid{transition:transform .46s cubic-bezier(.55,.02,.72,.4),opacity .35s ease}
        .gallery-grid{width:min(100%,960px);margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:clamp(24px,4vw,62px);background:transparent;border:0;box-shadow:none}
        .gallery-image{display:block;flex:none;width:100%;height:auto;max-width:100%;object-fit:contain;min-width:0;border:0;border-radius:0;background:transparent;box-shadow:none}
        .gallery-image[data-kind="mobile"]{width:min(100%,470px)}
        .gallery-actions{position:fixed;z-index:2;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translate3d(-50%,18px,0) scale(.82);opacity:0;display:flex;gap:10px;align-items:center;max-width:calc(100% - 24px);transition:transform .55s var(--gallery-ease),opacity .28s ease;pointer-events:none}
        .gallery-close,.gallery-quote{position:relative;pointer-events:auto;isolation:isolate;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;padding:13px 25px;min-height:50px;border:0;border-radius:999px;background:linear-gradient(158deg,#ff8c91a8 0%,#fa424fd9 33%,#dc172de8 75%,#b80e2bdd 100%);color:white;font-weight:650;letter-spacing:-.015em;box-shadow:inset 0 2px 3px #ffffff85,inset 0 -3px 5px #940d354d,0 10px 30px #b71b3240,0 2px 7px #ad16352b;backdrop-filter:blur(22px) saturate(1.6);-webkit-backdrop-filter:blur(22px) saturate(1.6);white-space:nowrap;transition:transform .55s var(--gallery-ease),opacity .28s ease,box-shadow .22s ease;cursor:pointer;-webkit-tap-highlight-color:transparent}
        .gallery-close::before,.gallery-quote::before{content:"";position:absolute;z-index:-1;inset:1px 3px auto;height:48%;border-radius:999px;background:linear-gradient(180deg,#ffffff66,#ffffff00);pointer-events:none}
        .gallery-dialog[data-state="open"] .gallery-actions{transform:translate3d(-50%,0,0) scale(1);opacity:1}
        .gallery-quote{background:linear-gradient(158deg,#91d4ffa8 0%,#3c90ffd9 33%,#1263e8ed 75%,#104acadd 100%);box-shadow:inset 0 2px 3px #ffffff85,inset 0 -3px 5px #13398c4d,0 10px 30px #1765d640,0 2px 7px #1a52b92b;text-decoration:none}
        .gallery-dialog[data-state="open"] :is(.gallery-close,.gallery-quote):hover{transform:translateY(-2px) scale(1.04)}
        .gallery-dialog[data-state="open"] :is(.gallery-close,.gallery-quote):active{transform:translateY(2px) scale(.94);transition:transform .14s ease}
        .gallery-dialog[data-state="closing"] .gallery-actions{transform:translate3d(-50%,18px,0) scale(.82);opacity:0}
        .gallery-close svg,.gallery-quote svg{width:18px;height:18px;flex:none}
        .gallery-close:focus-visible,.gallery-quote:focus-visible{outline:2px solid #fff;outline-offset:4px}
        @media(max-width:750px){.gallery-scroll{padding:20px 12px calc(110px + env(safe-area-inset-bottom))}.gallery-grid{gap:28px}.gallery-image[data-kind="mobile"]{width:min(100%,370px)}.gallery-actions{bottom:calc(16px + env(safe-area-inset-bottom));gap:8px}.gallery-close,.gallery-quote{padding:11px clamp(10px,3vw,18px);font-size:14px}}
        @media(prefers-reduced-motion:reduce){.gallery-grid,.gallery-close,.gallery-quote,.gallery-dialog::backdrop{transition:none!important;transform:none!important}.gallery-actions{transition:none!important;transform:translateX(-50%)!important}}
      </style>
      <section class="showcase" aria-labelledby="project-heading">
        <header>
          <h2 id="project-heading">Types of projects we build</h2>
          <p>Explore dashboards, websites, AI-enabled platforms and mobile experiences we can build for your business.</p>
        </header>
        <div class="track" aria-label="Project types" aria-roledescription="carousel">
          ${projects.map((project, i) => `
            <a class="project-card" href="/contact?project=${project.slug}" data-project="${i}" data-slot="off" aria-haspopup="dialog" aria-label="View ${project.title} designs">
              <div class="cover"><span class="cover-window"><img class="cover-screen" src="${projectCover(project)}" width="960" height="560" alt="" loading="lazy" decoding="async"></span></div>
              <div class="card-body">
                <div><h3>${project.title}</h3><p>${project.detail}</p></div>
                <span class="open-icon">${openIcon}</span>
              </div>
            </a>
          `).join('')}
        </div>
        <div class="controls">
          <button type="button" class="icon" data-move="-1" aria-label="Previous project">${arrow(-1)}</button>
          <div class="dots" aria-label="Select project">${projects.map((project, i) => `<button type="button" data-select="${i}" aria-label="${project.title}"></button>`).join('')}</div>
          <button type="button" class="icon" data-move="1" aria-label="Next project">${arrow(1)}</button>
        </div>
      </section>
      <dialog class="gallery-dialog" aria-label="Project designs" data-lenis-prevent><div class="gallery-scroll" data-lenis-prevent tabindex="0" aria-label="Scroll project images"><div class="gallery-grid"></div></div><div class="gallery-actions"><button class="gallery-close" type="button" aria-label="Close project gallery"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Cancel</button><a class="gallery-quote" href="/contact"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Request quote</a></div></dialog>`;
    this.track = root.querySelector('.track');
    this.cards = [...root.querySelectorAll('[data-project]')];
    this.dots = [...root.querySelectorAll('[data-select]')];
    this.dialog = root.querySelector('.gallery-dialog');
    this.galleryGrid = root.querySelector('.gallery-grid');
    this.galleryScroll = root.querySelector('.gallery-scroll');
    this.closeButton = root.querySelector('.gallery-close');
    this.quoteButton = root.querySelector('.gallery-quote');
    // Keep Lenis (site-wide scroll) from consuming native gallery gestures.
    this.setAttribute('data-lenis-prevent', '');
    for (const type of ['wheel','touchstart','touchmove','touchend']) {
      this.dialog.addEventListener(type, event => event.stopPropagation(), {passive:true});
    }
    this.closeButton.addEventListener('click', () => this.closeGallery());
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); this.closeGallery(); });
    this.dialog.addEventListener('close', () => {
      clearTimeout(this.galleryCloseTimer);
      this.dialog.dataset.state = 'idle';
      this.unlockPage();
      this.galleryGrid.querySelectorAll('video').forEach(video => video.pause());
      this.galleryGrid.replaceChildren();
      if (this.isConnected) this.returnFocus?.focus({preventScroll:true});
    });
    root.addEventListener('click', event => this.click(event));
    root.addEventListener('keydown', event => this.keydown(event));
    root.querySelector('.showcase').addEventListener('focusin', () => this.stopAutoplay());
    this.watchSwipe();
    this.positionCards();
  }

  click(event) {
    const card = event.target.closest('[data-project]');
    if (card && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      this.openGallery(Number(card.dataset.project), card);
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if ('move' in data) this.select(this.active + Number(data.move));
    if ('select' in data) this.select(Number(data.select));
  }

  openGallery(index, card) {
    if (this.dialog.open) return;
    const project = projects[index];
    if (!project) return;
    this.select(index);
    this.returnFocus = card;
    this.quoteButton.href = '/contact?project=' + encodeURIComponent(project.slug);
    this.dialog.setAttribute('aria-label', `${project.title} designs`);
    const media = galleryImages.map(([name, description, width, height]) => {
      const img = document.createElement('img');
      img.className = 'gallery-image';
      img.dataset.kind = name;
      img.alt = `${project.title} — ${description}`;
      img.width = width;
      img.height = height;
      img.decoding = 'async';
      img.loading = name === 'preview' ? 'eager' : 'lazy';
      img.src = `${galleryRoot(project)}${name}.webp`;
      return img;
    });
    if (motionProjects.has(project.slug)) {
      const video = document.createElement('video');
      video.className = 'gallery-image gallery-video';
      video.setAttribute('aria-label', `${project.title} — silent motion preview`);
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.width = 960;
      video.height = 560;
      video.poster = projectCover(project);
      video.src = `${galleryRoot(project)}motion.mp4`;
      media.push(video);
    }
    this.galleryGrid.replaceChildren(...media);
    this.previousOverflow = [document.documentElement.style.overflow,document.body.style.overflow];
    this.dialog.dataset.state = 'opening';
    this.setGalleryOrigin(card);
    this.dialog.showModal();
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    this.galleryScroll.scrollTop = 0;
    this.closeButton.focus({preventScroll:true});
    // Flush the starting state so the gallery expands out of the selected card.
    this.galleryGrid.getBoundingClientRect();
    this.dialog.dataset.state = 'open';
  }

  setGalleryOrigin(card) {
    const rect = card?.getBoundingClientRect();
    const width = window.innerWidth, height = window.innerHeight;
    const x = rect ? Math.max(0,Math.min(width,rect.left + rect.width / 2)) : width / 2;
    const y = rect ? Math.max(0,Math.min(height,rect.top + rect.height / 2)) : height / 2;
    const scale = rect ? Math.max(.08,Math.min(.45,rect.width / width,rect.height / height)) : .2;
    this.dialog.style.setProperty('--return-x', (x - width / 2) + 'px');
    this.dialog.style.setProperty('--return-y', (y - height / 2) + 'px');
    this.dialog.style.setProperty('--return-scale', String(scale));
  }

  closeGallery() {
    if (!this.dialog.open || this.dialog.dataset.state === 'closing') return;
    if (reducedMotion.matches) { this.dialog.close(); return; }
    this.setGalleryOrigin(this.returnFocus);
    this.dialog.dataset.state = 'closing';
    this.galleryCloseTimer = setTimeout(() => {
      if (this.dialog.open) this.dialog.close();
    }, 470);
  }

  unlockPage() {
    if (!this.previousOverflow) return;
    [document.documentElement.style.overflow,document.body.style.overflow] = this.previousOverflow;
    this.previousOverflow = null;
  }

  keydown(event) {
    if (this.dialog?.open) return;
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!step) return;
    event.preventDefault();
    this.select(this.active + step);
    if (this.cards.includes(event.target)) this.cards[this.active].focus({preventScroll: true});
  }

  watchSwipe() {
    let start;
    let suppressClick = false;
    this.track.addEventListener('touchstart', event => {
      const touch = event.touches[0];
      start = event.touches.length === 1 ? [touch.clientX, touch.clientY] : null;
      suppressClick = false;
    }, {passive: true});
    this.track.addEventListener('touchcancel', () => { start = null; });
    this.track.addEventListener('touchend', event => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const x = touch.clientX - start[0];
      const y = touch.clientY - start[1];
      start = null;
      if (Math.abs(x) < 42 || Math.abs(x) <= Math.abs(y)) return;
      suppressClick = true;
      this.select(this.active + (x > 0 ? -1 : 1));
    }, {passive: true});
    this.track.addEventListener('click', event => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  select(index, manual = true) {
    this.active = wrap(index);
    this.positionCards();
    if (manual) this.stopAutoplay();
  }

  positionCards() {
    const previous = wrap(this.active - 1);
    const next = wrap(this.active + 1);
    this.cards.forEach((card, i) => {
      const slot = i === this.active ? '0' : i === previous ? '-1' : i === next ? '1' : 'off';
      card.dataset.slot = slot;
      card.inert = slot === 'off';
      card.tabIndex = slot === '0' ? 0 : -1;
      this.dots[i].setAttribute('aria-current', String(slot === '0'));
    });
  }

  stopAutoplay() {
    this.autoplay = false;
    clearInterval(this.timer);
  }

  refreshTimer() {
    clearInterval(this.timer);
    if (this.autoplay && !document.hidden && this.inView) {
      this.timer = setInterval(() => this.select(this.active + 1, false), interval);
    }
  }
}

customElements.define('storentez-projects', ProjectShowcase);

