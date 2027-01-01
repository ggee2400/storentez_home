const galleryBase = '/_assets/showcase/';
const projects = [
  {
    "slug": "school",
    "title": "School management systems",
    "detail": "Timetables, attendance and student records.",
    "views": [
      "School operations desk",
      "School portal landing page",
      "Student record",
      "Attendance register",
      "Class performance",
      "Timetable planner",
      "Staff schedule on iPhone",
      "Parent portal on iPhone"
    ]
  },
  {
    "slug": "marketplace",
    "title": "Multi-vendor marketplaces",
    "detail": "Seller onboarding, listing reviews and payouts.",
    "views": [
      "Marketplace operations",
      "Marketplace landing page",
      "Seller storefront",
      "Listing review queue",
      "Vendor performance",
      "Seller payout setup",
      "Discover on iPhone",
      "Seller orders on iPhone"
    ]
  },
  {
    "slug": "crypto",
    "title": "Crypto platforms",
    "detail": "Wallets, trading workflows and portfolio exposure.",
    "views": [
      "Wallet balances & exposure",
      "Exchange landing page",
      "Profile and security",
      "Exchange orders",
      "Wallet analytics",
      "Transfer assets",
      "Wallet on iPhone",
      "Send assets on iPhone"
    ]
  },
  {
    "slug": "payments",
    "title": "Payment gateways",
    "detail": "Merchant checkout, settlements and payout reconciliation.",
    "views": [
      "Merchant settlement desk",
      "Gateway landing page",
      "Merchant account",
      "Payments",
      "Settlement analytics",
      "Checkout builder",
      "Payments on iPhone",
      "Checkout on iPhone"
    ]
  },
  {
    "slug": "forex",
    "title": "Forex platforms",
    "detail": "Currency charts, order tickets and account risk.",
    "views": [
      "FX trading terminal",
      "Brokerage landing page",
      "Account and watchlist",
      "Trade history",
      "Performance analytics",
      "Order ticket",
      "Markets on iPhone",
      "Trade order on iPhone"
    ]
  },
  {
    "slug": "commerce",
    "title": "WooCommerce stores",
    "detail": "Storefronts, fulfillment and inventory workflows.",
    "views": [
      "Store fulfillment desk",
      "Storefront landing page",
      "Customer account",
      "Order management",
      "Store analytics",
      "Product editor",
      "Collection on iPhone",
      "Cart and checkout on iPhone"
    ]
  },
  {
    "slug": "logistics",
    "title": "Logistics & dispatch",
    "detail": "Driver assignments, live routes and deliveries.",
    "views": [
      "Dispatch control room",
      "Delivery service landing page",
      "Driver profile",
      "Shipment tracking",
      "Delivery performance",
      "Route assignment",
      "Driver route on iPhone",
      "Proof of delivery on iPhone"
    ]
  },
  {
    "slug": "crm",
    "title": "Sales CRM systems",
    "detail": "Deal pipelines, contacts and follow-ups.",
    "views": [
      "Sales pipeline",
      "CRM landing page",
      "Customer profile",
      "Follow-up queue",
      "Pipeline reports",
      "Deal editor",
      "My leads on iPhone",
      "Record a call on iPhone"
    ]
  },
  {
    "slug": "health",
    "title": "Clinic booking systems",
    "detail": "Appointments, room schedules and patient check-in.",
    "views": [
      "Clinic appointment desk",
      "Clinic landing page",
      "Patient appointment profile",
      "Visit calendar",
      "Clinic activity reports",
      "Appointment booking",
      "Book a visit on iPhone",
      "Visit details on iPhone"
    ]
  },
  {
    "slug": "inventory",
    "title": "Inventory management",
    "detail": "Stock control, receiving and reorders.",
    "views": [
      "Warehouse stock desk",
      "Inventory platform landing page",
      "Product stock record",
      "Inbound shipment queue",
      "Stock movement reports",
      "Reorder planner",
      "Stock scanner on iPhone",
      "Receive stock on iPhone"
    ]
  }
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

const interval = 3500;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const imageURL = (project, index, dark = false, portrait = false) => `${galleryBase}${project.slug}-${index + 1}${dark ? '-dark' : ''}${portrait ? '-portrait' : ''}.webp`;
const wrap = index => (index + projects.length) % projects.length;
const arrow = direction => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="${direction < 0 ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const openIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M6 18 18 6M8 6h10v10" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const closeIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>';

function darkPreviewIndices(count) {
  const indices = Array.from({length: count}, (_, i) => i);
  const darkCount = count / 4;
  for (let i = 0; i < darkCount; i += 1) {
    const j = i + Math.floor(Math.random() * (count - i));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return new Set(indices.slice(0, darkCount));
}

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
    this.observer.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    clearInterval(this.timer);
    this.dialog.close();
  }

  mount() {
    this.active = 0;
    this.autoplay = !reducedMotion.matches;
    this.onVisibility = () => this.refreshTimer();
    const root = this.attachShadow({mode: 'open'});
    root.innerHTML = `
      <link rel="stylesheet" href="${galleryBase}projects.css">
      <section class="showcase" aria-labelledby="project-heading">
        <header>
          <h2 id="project-heading">Types of projects we build</h2>
          <p>Explore dashboards, websites, and mobile experiences we can build for your business.</p>
        </header>
        <div class="track" aria-label="Project types" aria-roledescription="carousel">
          ${projects.map((project, i) => `
            <button type="button" class="project-card" data-project="${i}" data-metal="${project.slug}" data-slot="off" aria-label="View ${project.title} concept gallery">
              <div class="cover"><span class="cover-window"><img class="cover-screen" src="${imageURL(project, 0)}" width="1320" height="880" alt="" loading="lazy" decoding="async"></span><img class="cover-art" src="${galleryBase}${project.slug}-art.webp" alt="" loading="lazy" decoding="async"></div>
              <div class="card-body">
                <div><h3>${project.title}</h3><p>${project.detail}</p></div>
                <span class="open-icon">${openIcon}</span>
              </div>
            </button>
          `).join('')}
        </div>
        <div class="controls">
          <button type="button" class="icon" data-move="-1" aria-label="Previous project">${arrow(-1)}</button>
          <div class="dots" aria-label="Select project">${projects.map((project, i) => `<button type="button" data-select="${i}" aria-label="${project.title}"></button>`).join('')}</div>
          <button type="button" class="icon" data-move="1" aria-label="Next project">${arrow(1)}</button>
        </div>
      </section>
      <dialog aria-labelledby="gallery-title">
        <div class="gallery">
          <div class="gallery-top"><h2 id="gallery-title"></h2><button type="button" class="icon close" aria-label="Close gallery" autofocus>${closeIcon}</button></div>
          <div class="gallery-list"></div>
        </div>
      </dialog>`;
    this.track = root.querySelector('.track');
    this.dialog = root.querySelector('dialog');
    this.cards = [...root.querySelectorAll('[data-project]')];
    this.dots = [...root.querySelectorAll('[data-select]')];
    this.galleryTitle = root.querySelector('#gallery-title');
    this.galleryList = root.querySelector('.gallery-list');
    root.addEventListener('click', event => this.click(event));
    root.addEventListener('keydown', event => this.keydown(event));
    this.dialog.addEventListener('close', () => {
      this.galleryList.replaceChildren();
      if (this.isConnected) this.opener?.focus({preventScroll: true});
    });
    this.dialog.addEventListener('click', event => {
      if (event.target === this.dialog) this.dialog.close();
    });
    root.querySelector('.showcase').addEventListener('focusin', () => this.stopAutoplay());
    this.watchSwipe();
    this.positionCards();
  }

  click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if ('project' in data) this.openGallery(Number(data.project), button);
    if ('move' in data) this.select(this.active + Number(data.move));
    if ('select' in data) this.select(Number(data.select));
    if (button.classList.contains('close')) this.dialog.close();
  }

  keydown(event) {
    if (this.dialog.open) return;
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

  openGallery(index, opener) {
    this.opener = opener;
    this.select(index);
    const project = projects[index];
    const dark = darkPreviewIndices(project.views.length);
    this.galleryTitle.textContent = project.title;
    this.galleryList.innerHTML = project.views.map((name, i) => `
      <figure class="preview">
        <figcaption>${name}</figcaption>
        <picture>
          ${i >= 6 ? `<source media="(max-width: 600px)" srcset="${imageURL(project, i, dark.has(i), true)}" width="760" height="960">` : ''}
          <img src="${imageURL(project, i, dark.has(i))}" alt="${project.title} concept: ${name}" width="1320" height="880" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async">
        </picture>
      </figure>`).join('');
    this.dialog.showModal();
    this.dialog.scrollTop = 0;
  }

  stopAutoplay() {
    this.autoplay = false;
    clearInterval(this.timer);
  }

  refreshTimer() {
    clearInterval(this.timer);
    if (this.autoplay && !document.hidden && this.inView && !this.dialog.open) {
      this.timer = setInterval(() => this.select(this.active + 1, false), interval);
    }
  }
}

customElements.define('storentez-projects', ProjectShowcase);
