/* ==========================================================================
   NORDIC OPERATIONS PLATFORM — design-library.js
   ------------------------------------------------------------------------
   V4.1 PREMIUM DESIGN SYSTEM — genbrugeligt designbibliotek.

   Seks moduler, hver en ren renderfunktion der tager et mount-element og
   et konfigurationsobjekt (farver, logo, fotos, overskrifter, budskaber,
   animationer, knapper, links, visningstid, placering — alt er
   konfigurerbart, intet er hardcodet). Indeholder ingen tekst eller
   produktdata selv — det hentes altid fra data/*.json via
   NordicPlatform/NordicDataSource, præcis som resten af platformen.

   Genbrug i et nyt kundeprojekt: kopiér css/design-library.css +
   js/design-library.js uændret, og kald modulerne med projektets egen
   konfiguration. Se docs/design-library.md for fuld dokumentation.

   Rør IKKE her i selve sideindholdet — kun i renderfunktionerne.
   ========================================================================== */

window.NordicDesignLibrary = (function () {

  function esc(str) {
    return window.NordicPlatform ? window.NordicPlatform.escapeHTML(str) : String(str == null ? '' : str);
  }

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  const VALID_THEMES = ['warehouse', 'logistics', 'business', 'technology', 'association'];
  function themeClass(theme) {
    return 'dl-theme-' + (VALID_THEMES.indexOf(theme) !== -1 ? theme : 'business');
  }

  /** Fælles "foto"-blok: viser et rigtigt billede hvis photoSrc findes, ellers
   *  et tema-baseret gradient-pladsholder. Pladsholderen er ALDRIG markeret
   *  som en rigtig kunde/medarbejder — se docs/design-library.md. */
  function photoBlock(root, photoSrc, theme, extraClass, label) {
    const cls = themeClass(theme) + (extraClass ? ' ' + extraClass : '');
    const src = photoSrc ? (root || '') + photoSrc : '';
    const img = src
      ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" ' +
        'onerror="this.setAttribute(\'data-dl-missing\',\'true\')">'
      : '<img data-dl-missing="true" alt="" loading="lazy">';
    return (
      '<div class="dl-photo ' + cls + '">' +
        img +
        '<div class="dl-photo-fallback"></div>' +
        (label ? '<div class="dl-photo-label">' + esc(label) + '</div>' : '') +
      '</div>'
    );
  }

  /* ========================================================================
     1. CINEMATIC HERO
     options: { root, eyebrow, slides:[{heading,subheading,theme,photo,video,
               cta:{label,href}}], autoplayMs, kenBurns }
     ======================================================================== */
  function renderCinematicHero(mountId, options) {
    const mount = document.getElementById(mountId);
    if (!mount) return;
    const opts = options || {};
    const root = opts.root || '';
    const slides = opts.slides || [];
    if (!slides.length) return;
    const autoplayMs = opts.autoplayMs || 6000;
    const kenBurns = opts.kenBurns !== false;
    const reduced = prefersReducedMotion();

    let active = 0;
    let timer = null;
    let paused = reduced; // respekter reduced-motion: ingen autorotation som standard

    const kbClass = kenBurns && !reduced ? ' dl-kenburns' : '';

    mount.classList.add('dl-cinematic-hero');
    mount.innerHTML =
      slides.map((s, i) => (
        (s.video
          ? '<video class="dl-ch-video" autoplay muted loop playsinline style="display:' + (i === 0 ? 'block' : 'none') + '"><source src="' + esc(root + s.video) + '"></video>'
          : '') +
        '<div class="dl-ch-photo-' + i + '" style="display:' + (i === 0 ? 'block' : 'none') + ';position:absolute;inset:0;">' +
          photoBlock(root, s.photo, s.theme, 'dl-ch-bg' + kbClass) +
        '</div>'
      )).join('') +
      '<div class="dl-ch-slides">' +
        slides.map((s, i) => (
          '<div class="dl-ch-slide' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '">' +
            (opts.eyebrow ? '<div class="dl-ch-eyebrow">' + esc(opts.eyebrow) + '</div>' : '') +
            '<div class="dl-ch-heading">' + esc(s.heading) + '</div>' +
            (s.subheading ? '<div class="dl-ch-subheading">' + esc(s.subheading) + '</div>' : '') +
            (s.cta ? '<div class="dl-ch-cta"><a class="btn btn-primary" href="' + esc(root + s.cta.href) + '">' + esc(s.cta.label) + '</a></div>' : '') +
          '</div>'
        )).join('') +
      '</div>' +
      '<div class="dl-ch-controls">' +
        (reduced ? '' : '<button type="button" class="dl-pause-btn" data-dl-pause aria-label="Sæt skift på pause">&#10073;&#10073;</button>') +
        '<div class="dl-ch-dots">' +
          slides.map((_, i) => '<button type="button" class="dl-ch-dot' + (i === 0 ? ' is-active' : '') + '" data-dl-dot="' + i + '" aria-label="Vis budskab ' + (i + 1) + '"></button>').join('') +
        '</div>' +
      '</div>';

    function show(idx) {
      slides.forEach((_, i) => {
        const slideEl = mount.querySelector('[data-slide="' + i + '"]');
        const photoEl = mount.querySelector('.dl-ch-photo-' + i);
        const videoEl = mount.querySelectorAll('video.dl-ch-video')[i];
        if (slideEl) slideEl.classList.toggle('is-active', i === idx);
        if (photoEl) photoEl.style.display = i === idx ? 'block' : 'none';
        if (videoEl) videoEl.style.display = i === idx ? 'block' : 'none';
        const dot = mount.querySelector('[data-dl-dot="' + i + '"]');
        if (dot) dot.classList.toggle('is-active', i === idx);
      });
      active = idx;
    }

    function next() { show((active + 1) % slides.length); }

    function startTimer() {
      stopTimer();
      if (paused) return;
      timer = setInterval(next, autoplayMs);
    }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

    mount.querySelectorAll('[data-dl-dot]').forEach((dot) => {
      dot.addEventListener('click', () => { show(parseInt(dot.getAttribute('data-dl-dot'), 10)); startTimer(); });
    });
    const pauseBtn = mount.querySelector('[data-dl-pause]');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        paused = !paused;
        pauseBtn.innerHTML = paused ? '&#9654;' : '&#10073;&#10073;';
        pauseBtn.setAttribute('aria-label', paused ? 'Afspil skift' : 'Sæt skift på pause');
        if (paused) stopTimer(); else startTimer();
      });
    }

    if (!reduced) startTimer();
  }

  /* ========================================================================
     2. PREMIUM STORY
     options: { root, eyebrow, heading, body, theme, photo, reverse, brandLabel }
     Bevarer den eksakte tekst der sendes ind — ændrer kun visuel struktur.
     ======================================================================== */
  function renderPremiumStory(mountId, options) {
    const mount = document.getElementById(mountId);
    if (!mount) return;
    const opts = options || {};
    const root = opts.root || '';
    mount.classList.add('dl-premium-story');
    if (opts.reverse) mount.classList.add('dl-reverse');

    mount.innerHTML =
      '<div class="dl-ps-visual">' +
        (opts.brandLabel ? '<div class="dl-ps-brand">' + esc(opts.brandLabel) + '</div>' : '') +
        photoBlock(root, opts.photo, opts.theme) +
      '</div>' +
      '<div class="dl-ps-text">' +
        (opts.eyebrow ? '<div class="eyebrow">' + esc(opts.eyebrow) + '</div>' : '') +
        (opts.heading ? '<h2>' + esc(opts.heading) + '</h2>' : '') +
        (opts.body ? '<p>' + esc(opts.body) + '</p>' : '') +
      '</div>';
  }

  /* ========================================================================
     3. BUSINESS SPLIT
     options: { root, eyebrow, heading, body, theme, photo, diagonal, reverse,
                cta:{label,href}, badges:[string] }
     ======================================================================== */
  function renderBusinessSplit(mountId, options) {
    const mount = document.getElementById(mountId);
    if (!mount) return;
    const opts = options || {};
    const root = opts.root || '';
    mount.classList.add('dl-business-split');
    if (opts.diagonal) mount.classList.add('dl-diagonal');
    if (opts.reverse) mount.classList.add('dl-reverse');

    const badges = (opts.badges || []).map((b) => '<span class="badge"><span class="badge-dot"></span>' + esc(b) + '</span>').join('');

    mount.innerHTML =
      '<div class="dl-bs-visual">' + photoBlock(root, opts.photo, opts.theme) + '</div>' +
      '<div class="dl-bs-text">' +
        (opts.eyebrow ? '<div class="eyebrow">' + esc(opts.eyebrow) + '</div>' : '') +
        (badges ? '<div class="dl-bs-badges">' + badges + '</div>' : '') +
        (opts.heading ? '<h3>' + esc(opts.heading) + '</h3>' : '') +
        (opts.body ? '<p>' + esc(opts.body) + '</p>' : '') +
        (opts.cta ? '<a class="btn btn-primary" href="' + esc(root + opts.cta.href) + '">' + esc(opts.cta.label) + '</a>' : '') +
      '</div>';
  }

  /* ========================================================================
     4. CAMPAIGN POPUP
     options: { root, messages:[{headline, message, href}], rotateMs,
                dismissKey, enabled }
     Deaktiveret pr. standard (se data/config.json → campaignPopup.enabled).
     Må aldrig genvise sig selv samme session, efter brugeren har lukket den.
     ======================================================================== */
  function initCampaignPopup(options) {
    const opts = options || {};
    if (!opts.enabled || !opts.messages || !opts.messages.length) return;

    const dismissKey = opts.dismissKey || 'no_cp_dismissed';
    try {
      if (sessionStorage.getItem(dismissKey) === '1') return;
    } catch (e) { /* sessionStorage utilgængelig — vis alligevel */ }

    const root = opts.root || '';
    const reduced = prefersReducedMotion();
    const rotateMs = opts.rotateMs || 4000;
    const messages = opts.messages;
    let active = 0;
    let timer = null;
    let paused = reduced;

    const el = document.createElement('div');
    el.className = 'dl-campaign-popup';
    el.innerHTML =
      '<button type="button" class="dl-cp-close" data-dl-cp-close aria-label="Luk">&times;</button>' +
      '<div class="dl-cp-body">' +
        messages.map((m, i) => (
          '<div data-cp-msg="' + i + '" style="display:' + (i === 0 ? 'block' : 'none') + ';">' +
            '<p class="dl-cp-headline">' + esc(m.headline) + '</p>' +
            '<p class="dl-cp-message">' + esc(m.message) + '</p>' +
          '</div>'
        )).join('') +
      '</div>' +
      '<div class="dl-cp-footer">' +
        '<div class="dl-cp-dots">' +
          messages.map((_, i) => '<button type="button" class="dl-cp-dot' + (i === 0 ? ' is-active' : '') + '" data-dl-cp-dot="' + i + '" aria-label="Budskab ' + (i + 1) + '"></button>').join('') +
        '</div>' +
        (reduced ? '' : '<button type="button" class="dl-pause-btn dl-cp-pause" data-dl-cp-pause aria-label="Sæt pause">&#10073;&#10073;</button>') +
      '</div>';
    document.body.appendChild(el);

    function linkWrap() {
      const href = messages[active] && messages[active].href;
      el.onclick = null;
      if (href) {
        el.style.cursor = 'pointer';
        el.querySelector('.dl-cp-body').onclick = () => { window.location.href = root + href; };
      }
    }

    function show(idx) {
      messages.forEach((_, i) => {
        const node = el.querySelector('[data-cp-msg="' + i + '"]');
        if (node) node.style.display = i === idx ? 'block' : 'none';
        const dot = el.querySelector('[data-dl-cp-dot="' + i + '"]');
        if (dot) dot.classList.toggle('is-active', i === idx);
      });
      active = idx;
      linkWrap();
    }

    function next() { show((active + 1) % messages.length); }
    function startTimer() { stopTimer(); if (!paused && messages.length > 1) timer = setInterval(next, rotateMs); }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

    el.querySelectorAll('[data-dl-cp-dot]').forEach((dot) => {
      dot.addEventListener('click', (ev) => { ev.stopPropagation(); show(parseInt(dot.getAttribute('data-dl-cp-dot'), 10)); startTimer(); });
    });
    const pauseBtn = el.querySelector('[data-dl-cp-pause]');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        paused = !paused;
        pauseBtn.innerHTML = paused ? '&#9654;' : '&#10073;&#10073;';
        if (paused) stopTimer(); else startTimer();
      });
    }
    el.querySelector('[data-dl-cp-close]').addEventListener('click', (ev) => {
      ev.stopPropagation();
      stopTimer();
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 260);
      try { sessionStorage.setItem(dismissKey, '1'); } catch (e) {}
    });

    linkWrap();
    startTimer();
    // Vis diskret forsinket, så den aldrig springer op midt i siden loader.
    setTimeout(() => el.classList.add('is-visible'), 900);
  }

  /* ========================================================================
     5. PREMIUM CARDS
     items: [{title, description, href, theme, photo, badge}]
     options: { root, columns }
     ======================================================================== */
  function renderPremiumCards(mountId, items, options) {
    const mount = document.getElementById(mountId);
    if (!mount) return;
    const opts = options || {};
    const root = opts.root || '';
    mount.classList.add('dl-premium-cards');
    if (opts.columns === 4) mount.classList.add('dl-cols-4');
    if (opts.columns === 2) mount.classList.add('dl-cols-2');

    mount.innerHTML = (items || []).map((item) => (
      '<a class="dl-pc-card" href="' + esc(root + item.href) + '">' +
        photoBlock(root, item.photo, item.theme) +
        '<div class="dl-pc-body">' +
          (item.badge ? '<span class="badge status-' + esc(item.badgeStatus || '') + '"><span class="badge-dot"></span>' + esc(item.badge) + '</span>' : '') +
          '<h3>' + esc(item.title) + '</h3>' +
          '<p class="dl-pc-desc">' + esc(item.description) + '</p>' +
          '<span class="dl-pc-link">Læs mere →</span>' +
        '</div>' +
      '</a>'
    )).join('');
  }

  /* ========================================================================
     6. OPERATIONAL APP
     options: { root, title, actions:[{icon,label,href}] }
     ======================================================================== */
  function renderOperationalApp(mountId, options) {
    const mount = document.getElementById(mountId);
    if (!mount) return;
    const opts = options || {};
    const root = opts.root || '';
    mount.classList.add('dl-operational-app');

    mount.innerHTML =
      (opts.title ? '<div class="dl-oa-title">' + esc(opts.title) + '</div>' : '') +
      '<div class="dl-oa-grid">' +
        (opts.actions || []).map((a) => (
          '<a class="dl-oa-btn" href="' + esc(root + a.href) + '">' +
            (a.icon ? '<span class="dl-oa-icon">' + esc(a.icon) + '</span>' : '') +
            '<span>' + esc(a.label) + '</span>' +
          '</a>'
        )).join('') +
      '</div>';
  }

  /* ---- Tema-mapping til genbrug: oversætter en fri produktkategori-tekst
     til et af de fem fotografi-temaer, så produkter automatisk får visuel
     spredning uden at hvert enkelt produkt skal tildeles et tema manuelt. ---- */
  function themeForCategory(category) {
    const c = (category || '').toLowerCase();
    if (c.indexOf('drift') !== -1 || c.indexOf('sikkerhed') !== -1 || c.indexOf('arbejdsmiljø') !== -1) return 'warehouse';
    if (c.indexOf('scan') !== -1 || c.indexOf('lager') !== -1 || c.indexOf('logistik') !== -1) return 'logistics';
    if (c.indexOf('medlem') !== -1 || c.indexOf('forening') !== -1) return 'association';
    if (c.indexOf('ai') !== -1 || c.indexOf('værktøj') !== -1) return 'technology';
    return 'business';
  }

  return {
    renderCinematicHero,
    renderPremiumStory,
    renderBusinessSplit,
    initCampaignPopup,
    renderPremiumCards,
    renderOperationalApp,
    themeForCategory,
    prefersReducedMotion
  };
})();
