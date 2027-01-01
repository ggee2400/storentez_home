const galleryBase = '/_assets/showcase/';
const interval = 3500;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const projects = [
  {
    slug: 'crypto', title: 'Crypto platforms', theme: 'crypto', previewTheme: 'dark',
    detail: 'Wallets, exchange workflows and portfolio dashboards.',
    views: ['Portfolio dashboard', 'Exchange landing page', 'Account and profile', 'Exchange orders', 'Wallet analytics', 'Asset transfer', 'Wallet on iPhone', 'Send assets on iPhone'],
  },
  {
    slug: 'payments', title: 'Payment gateways', theme: 'payments', previewTheme: 'light',
    detail: 'Merchant portals, checkout flows and settlement reporting.',
    views: ['Merchant dashboard', 'Gateway landing page', 'Merchant account', 'Payments list', 'Settlement analytics', 'Checkout builder', 'Payments on iPhone', 'Checkout on iPhone'],
  },
  {
    slug: 'forex', title: 'Forex platforms', theme: 'forex', previewTheme: 'dark',
    detail: 'Trading terminals, market views and account management.',
    views: ['Trading dashboard', 'Brokerage landing page', 'Account and watchlist', 'Trade history', 'Performance analytics', 'Order ticket', 'Markets on iPhone', 'Trade order on iPhone'],
  },
  {
    slug: 'commerce', title: 'WooCommerce stores', theme: 'commerce', previewTheme: 'light',
    detail: 'Storefronts, customer accounts and commerce dashboards.',
    views: ['Store dashboard', 'Storefront landing page', 'Customer account', 'Orders list', 'Store analytics', 'Product editor', 'Collection on iPhone', 'Cart and checkout on iPhone'],
  },
];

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

const imageURL = (project, index, theme = project.previewTheme) => `${galleryBase}${project.slug}-${index + 1}${theme === 'dark' ? '-dark' : ''}.webp`;
const wrap = (index, size) => (index + size) % size;
const arrow = direction => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="${direction < 0 ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const closeIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

class ProjectShowcase extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.mount();
    this.observer = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.refreshTimers();
    }, {threshold: 0.2});
    this.observer.observe(this);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    clearInterval(this.projectTimer);
    clearInterval(this.galleryTimer);
    this.dialog.close();
  }

  mount() {
    this.active = 0;
    this.preview = 0;
    this.themeByProject = new Map();
    this.auto = !reducedMotion.matches;
    this.galleryAuto = false;
    this.onVisibility = () => this.refreshTimers();
    const root = this.attachShadow({mode: 'open'});
    root.innerHTML = `
      <link rel="stylesheet" href="${galleryBase}projects.css">
      <section class="showcase" aria-labelledby="project-heading">
        <header>
          <h2 id="project-heading">Types of projects we build</h2>
          <p>Explore concept previews of the dashboards, websites, and mobile experiences we can build for your business.</p>
        </header>
        <div class="track" aria-label="Project types" aria-roledescription="carousel">
          ${projects.map((project, index) => `
            <button type="button" class="project-card ${project.theme}" data-project="${index}" data-slot="${index === 3 ? -1 : index}" aria-label="View ${project.title} concept gallery">
              <div class="cover"><span class="cover-window"><img class="cover-screen" src="${imageURL(project, 0)}" width="750" height="500" alt="" loading="lazy" decoding="async"></span><img class="cover-art" src="${galleryBase}${project.slug}-art.webp" alt="" loading="lazy" decoding="async"></div>
              <div class="card-body">
                <div><h3>${project.title}</h3><p>${project.detail}</p></div>
                <span class="open-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M6 18 18 6M8 6h10v10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              </div>
            </button>
          `).join('')}
        </div>
        <div class="controls">
          <button type="button" class="icon" data-move="-1" aria-label="Previous project">${arrow(-1)}</button>
          <div class="dots" aria-label="Select project">${projects.map((project, index) => `<button type="button" data-select="${index}" aria-label="${project.title}"></button>`).join('')}</div>
          <button type="button" class="icon" data-move="1" aria-label="Next project">${arrow(1)}</button>
          <button type="button" class="play" data-play></button>
        </div>
      </section>
      <dialog aria-labelledby="gallery-title">
        <div class="gallery" data-theme="light">
          <div class="gallery-top">
            <div><h2 id="gallery-title"></h2><p class="gallery-caption"></p></div>
            <div class="gallery-actions">
              <div class="theme-toggle" role="group" aria-label="Preview appearance">
                <button type="button" data-theme-choice="light">Light</button>
                <button type="button" data-theme-choice="dark">Dark</button>
              </div>
              <button type="button" class="icon close" aria-label="Close gallery" autofocus>${closeIcon}</button>
            </div>
          </div>
          <div class="gallery-frame"><picture><source class="portrait-source" media="(max-width: 600px)"><img class="main-image" alt=""></picture></div>
          <div class="gallery-controls">
            <button type="button" class="icon" data-gallery-move="-1" aria-label="Previous image">${arrow(-1)}</button>
            <span class="image-count" aria-live="off"></span>
            <button type="button" class="icon" data-gallery-move="1" aria-label="Next image">${arrow(1)}</button>
            <button type="button" class="play" data-gallery-play></button>
          </div>
          <div class="thumbs" aria-label="Choose preview image"></div>
        </div>
      </dialog>`;
    this.track = root.querySelector('.track');
    this.dialog = root.querySelector('dialog');
    this.cards = [...root.querySelectorAll('[data-project]')];
    this.dots = [...root.querySelectorAll('[data-select]')];
    this.thumbs = root.querySelector('.thumbs');
    this.play = root.querySelector('[data-play]');
    this.galleryPlay = root.querySelector('[data-gallery-play]');
    this.image = root.querySelector('.main-image');
    this.portrait = root.querySelector('.portrait-source');
    this.galleryCaption = root.querySelector('.gallery-caption');
    this.gallery = root.querySelector('.gallery');
    this.appearance = [...root.querySelectorAll('[data-theme-choice]')];
    this.imageCount = root.querySelector('.image-count');
    root.addEventListener('click', event => this.click(event));
    root.addEventListener('keydown', event => this.keydown(event));
    this.dialog.addEventListener('close', () => {
      this.galleryAuto = false;
      this.refreshTimers();
      if (this.isConnected) this.opener?.focus({preventScroll: true});
    });
    this.dialog.addEventListener('click', event => {
      if (event.target === this.dialog) this.dialog.close();
    });
    this.track.addEventListener('focusin', () => {
      if (!this.auto) return;
      this.auto = false;
      this.refreshTimers();
    });
    this.watchSwipe(this.track, step => this.select(this.active + step));
    this.watchSwipe(root.querySelector('.gallery-frame'), step => this.showPreview(this.preview + step));
    this.positionCards();
  }

  click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if ('project' in data) this.openGallery(Number(data.project), button);
    if ('move' in data) this.select(this.active + Number(data.move));
    if ('select' in data) this.select(Number(data.select));
    if ('play' in data) {
      this.auto = !this.auto;
      this.refreshTimers();
    }
    if ('themeChoice' in data) this.setAppearance(data.themeChoice);
    if ('galleryMove' in data) this.showPreview(this.preview + Number(data.galleryMove));
    if ('preview' in data) this.showPreview(Number(data.preview));
    if ('galleryPlay' in data) {
      this.galleryAuto = !this.galleryAuto;
      this.refreshTimers();
    }
    if (button.classList.contains('close')) this.dialog.close();
  }

  keydown(event) {
    const steps = {ArrowLeft: -1, ArrowRight: 1};
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    if (this.dialog.open) this.showPreview(this.preview + step);
    else this.select(this.active + step);
  }

  watchSwipe(area, move) {
    let start = null;
    let suppressClick = false;
    area.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? [event.touches[0].clientX, event.touches[0].clientY] : null;
      suppressClick = false;
    }, {passive: true});
    area.addEventListener('touchcancel', () => { start = null; });
    area.addEventListener('touchend', event => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const x = touch.clientX - start[0];
      const y = touch.clientY - start[1];
      start = null;
      if (Math.abs(x) < 42 || Math.abs(x) <= Math.abs(y)) return;
      suppressClick = true;
      move(x > 0 ? -1 : 1);
    }, {passive: true});
    area.addEventListener('click', event => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  select(index, manual = true) {
    this.active = wrap(index, projects.length);
    this.positionCards();
    if (manual) {
      this.auto = false;
      this.refreshTimers();
    }
  }

  positionCards() {
    this.cards.forEach((card, index) => {
      const forward = wrap(index - this.active, projects.length);
      const slot = forward === projects.length - 1 ? -1 : forward;
      card.dataset.slot = slot;
      card.inert = slot === 2;
      card.tabIndex = slot === 0 ? 0 : -1;
      card.setAttribute('aria-hidden', slot === 2 ? 'true' : 'false');
      this.dots[index].setAttribute('aria-current', slot === 0 ? 'true' : 'false');
    });
  }

  openGallery(index, opener) {
    this.opener = opener;
    this.select(index);
    this.galleryAuto = !reducedMotion.matches;
    const project = projects[index];
    this.shadowRoot.querySelector('#gallery-title').textContent = project.title;
    this.preview = 0;
    this.setAppearance(this.themeByProject.get(project.slug) ?? project.previewTheme, false);
    this.dialog.showModal();
    this.refreshTimers();
  }

  setAppearance(theme, manual = true) {
    const project = projects[this.active];
    this.themeByProject.set(project.slug, theme);
    this.gallery.dataset.theme = theme;
    this.appearance.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
    this.thumbs.innerHTML = project.views.map((title, i) => `<button type="button" data-preview="${i}" aria-label="${title}"><img src="${imageURL(project, i, theme)}" width="100" height="72" alt="" loading="lazy"></button>`).join('');
    this.showPreview(this.preview, manual);
  }

  showPreview(index, manual = true) {
    const project = projects[this.active];
    this.preview = wrap(index, project.views.length);
    const src = imageURL(project, this.preview, this.gallery.dataset.theme);
    if (this.preview >= 6) this.portrait.srcset = src.replace('.webp', '-portrait.webp');
    else this.portrait.removeAttribute('srcset');
    this.image.src = src;
    this.image.alt = `${project.title} concept: ${project.views[this.preview]}`;
    this.galleryCaption.textContent = project.views[this.preview];
    this.imageCount.textContent = `${this.preview + 1} / ${project.views.length}`;
    this.thumbs.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-current', String(i === this.preview)));
    if (manual) {
      this.galleryAuto = false;
      this.refreshTimers();
    }
  }

  refreshTimers() {
    clearInterval(this.projectTimer);
    clearInterval(this.galleryTimer);
    this.play.textContent = this.auto ? 'Pause' : 'Play';
    this.play.setAttribute('aria-label', this.auto ? 'Pause project autoplay' : 'Play project autoplay');
    this.galleryPlay.textContent = this.galleryAuto ? 'Pause' : 'Play';
    this.galleryPlay.setAttribute('aria-label', this.galleryAuto ? 'Pause gallery autoplay' : 'Play gallery autoplay');
    if (document.hidden || !this.isConnected) return;
    if (this.dialog.open) {
      if (this.galleryAuto) this.galleryTimer = setInterval(() => this.showPreview(this.preview + 1, false), interval);
    } else if (this.auto && this.inView) {
      this.projectTimer = setInterval(() => this.select(this.active + 1, false), interval);
    }
  }
}

customElements.define('storentez-projects', ProjectShowcase);
