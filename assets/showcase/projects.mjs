import { projects } from './project-types.mjs';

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
const galleryRoot = project => `${galleryBase}gallery/${project.slug}/`;
const projectCover = project => `${galleryRoot(project)}preview.webp`;
const projectImages = project => ['preview','web-1','web-2','mobile-1','mobile-2'].map(name => ({name,src:`${galleryRoot(project)}${name}.webp`}));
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
        .project-card .cover{background:transparent;border-radius:0;display:grid;place-items:center}
        .project-card .cover::before,.project-card .cover::after{display:none}
        .project-card .cover-window,.project-card:hover .cover-window,.project-card:focus-visible .cover-window{position:static;width:100%;height:100%;transform:none;box-shadow:none;border-radius:0;display:grid;place-items:center}
        .project-card .cover-screen{width:100%;height:100%;object-fit:contain}
        .project-card{cursor:pointer}
        .gallery-dialog{position:fixed;inset:0;width:100%;max-width:none;height:100%;max-height:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:transparent;overflow:hidden;color:inherit}
        .gallery-dialog::backdrop{background:rgba(247,249,252,.94);backdrop-filter:blur(18px)}
        .gallery-scroll{width:100%;height:100%;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:clamp(12px,3vw,42px) clamp(12px,3vw,48px) calc(100px + env(safe-area-inset-bottom));touch-action:pan-y}
        .gallery-grid{max-width:1700px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(14px,2.5vw,36px);align-items:center}
        .gallery-image{grid-column:span 2;display:block;width:100%;height:auto;object-fit:contain;min-width:0;border:0;border-radius:0;background:transparent;box-shadow:none}
        .gallery-image[data-kind="preview"]{grid-column:2 / span 2}
        .gallery-image[data-kind^="mobile"]{grid-column:span 2;max-width:460px;justify-self:center}
        .gallery-close{position:fixed;z-index:2;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:9px;padding:13px 23px;min-height:48px;border:0;border-radius:999px;background:#df292f;color:white;font-weight:650;box-shadow:0 9px 25px #b71b3240;white-space:nowrap}
        .gallery-close svg{width:18px;height:18px}
        .gallery-close:focus-visible{outline:2px solid #111;outline-offset:3px}
        @media(max-width:750px){.gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 10px}.gallery-image,.gallery-image[data-kind="preview"]{grid-column:1 / -1}.gallery-image[data-kind^="mobile"]{grid-column:span 1;max-width:100%}.gallery-scroll{padding-top:16px}.gallery-close{bottom:calc(16px + env(safe-area-inset-bottom))}}
      </style>
      <section class="showcase" aria-labelledby="project-heading">
        <header>
          <h2 id="project-heading">Types of projects we build</h2>
          <p>Explore dashboards, websites, and mobile experiences we can build for your business.</p>
        </header>
        <div class="track" aria-label="Project types" aria-roledescription="carousel">
          ${projects.map((project, i) => `
            <a class="project-card" href="/contact?project=${project.slug}" data-project="${i}" data-metal="${project.slug}" data-slot="off" aria-haspopup="dialog" aria-label="View ${project.title} designs">
              <div class="cover"><span class="cover-window"><img class="cover-screen" src="${projectCover(project)}" width="1320" height="880" alt="" loading="lazy" decoding="async"></span></div>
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
      <dialog class="gallery-dialog" aria-label="Project designs"><div class="gallery-scroll"><div class="gallery-grid"></div></div><button class="gallery-close" type="button" aria-label="Close project gallery"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Cancel</button></dialog>`;
    this.track = root.querySelector('.track');
    this.cards = [...root.querySelectorAll('[data-project]')];
    this.dots = [...root.querySelectorAll('[data-select]')];
    this.dialog = root.querySelector('.gallery-dialog');
    this.galleryGrid = root.querySelector('.gallery-grid');
    this.galleryScroll = root.querySelector('.gallery-scroll');
    this.closeButton = root.querySelector('.gallery-close');
    this.closeButton.addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('close', () => { this.unlockPage(); this.galleryGrid.replaceChildren(); this.returnFocus?.focus({preventScroll:true}); });
    this.cards.forEach((card,i) => { const img = card.querySelector('.cover-screen'); img.addEventListener('error', () => { img.src = `${galleryBase}${projects[i].slug}-1.webp`; }, {once:true}); });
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
    this.dialog.setAttribute('aria-label', `${project.title} designs`);
    this.galleryGrid.replaceChildren(...projectImages(project).map(({name,src}) => {
      const img = document.createElement('img');
      img.className = 'gallery-image'; img.dataset.kind = name; img.alt = `${project.title} — ${name.replace('-', ' ')}`;
      img.decoding = 'async'; img.loading = 'lazy';
      img.addEventListener('error', () => { if (name === 'preview') img.src = `${galleryBase}${project.slug}-1.webp`; else img.remove(); }, {once:true});
      img.src = src; return img;
    }));
    this.previousOverflow = [document.documentElement.style.overflow,document.body.style.overflow];
    this.dialog.showModal();
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    this.galleryScroll.scrollTop = 0;
    this.closeButton.focus({preventScroll:true});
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
