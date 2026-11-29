/* ==========================================================================
   AI ASSISTANT MODULE V1.0 — components/nordic-ai.js
   ------------------------------------------------------------------------
   Genbrugeligt assistent-modul (kaldet "Nordic AI" hos Nordic Operations).
   ALT der er specifikt for en virksomhed ligger i data/nordic-ai.json
   (navn, logo, farver, tekster, FAQ, kontaktlinks, backend, grænser) og i
   produktregisteret (data/products.json via NordicPlatform.getProducts()).
   Denne fil indeholder INGEN virksomhedsspecifik tekst.

   To tilstande, og brugeren får altid at vide hvilken:
   1. FAQ-assistent (standard): svarer lokalt i browseren ud fra FAQ +
      produktregister. Intet sendes nogen steder. Er IKKE aktiv AI.
   2. AI-assistent: kun hvis backend.enabled=true og endpoint er sat.
      Spørgsmålet sendes til EGEN server-side proxy (server/nordic-ai-proxy),
      som holder API-nøglen. Fejler/begrænses kaldet, falder modulet tilbage
      til FAQ-svar og siger det højt.

   Sikkerhed: ingen nøgler i frontend. Al tekst fra data/server indsættes
   med textContent (aldrig innerHTML). Samtalen gemmes ikke; kun en tæller
   (antal spørgsmål) ligger i sessionStorage. Links bygges kun ud fra
   produkt-id'er, der findes i produktregisteret.

   Offentligt API: window.NordicAI = { init, answerLocal, _internals }
   ========================================================================== */

window.NordicAI = (function () {
  'use strict';

  const SESSION_KEY = 'no_ai_count';
  const STOPWORDS = ['og', 'i', 'jeg', 'vi', 'er', 'at', 'en', 'et', 'det', 'der', 'den', 'de', 'til', 'på', 'for', 'med', 'af', 'om', 'har', 'kan', 'vil', 'skal', 'hvad', 'hvordan', 'hvem', 'hvor', 'hvilke', 'hvilken', 'jer', 'din', 'dit', 'dine', 'vores', 'min', 'mit', 'mine', 'ikke', 'som', 'så', 'men', 'eller', 'fra', 'selv', 'være', 'bliver', 'ved', 'os', 'du', 'mig', 'lave', 'hjælpe', 'hjælp'];

  /* ---------------------------------------------------------------------
     Tekstmatch (ren logik, ingen DOM — testbar)
     --------------------------------------------------------------------- */
  function normalize(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9æøå\s&]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function tokens(s) {
    return normalize(s).split(' ').filter((t) => t && STOPWORDS.indexOf(t) === -1);
  }
  /** Løs dansk "stamme": præfiks på 5 tegn for lange ord, ellers eksakt. */
  function sameStem(a, b) {
    if (a === b) return true;
    if (a.length < 4 || b.length < 4) return false;
    const n = Math.min(5, a.length, b.length);
    return a.slice(0, n) === b.slice(0, n);
  }
  function hasToken(qTokens, word) {
    return qTokens.some((t) => sameStem(t, word));
  }

  function scoreFaq(entry, qNorm, qTokens) {
    let score = 0;
    (entry.keywords || []).forEach((kw) => {
      const k = normalize(kw);
      if (!k) return;
      if (k.indexOf(' ') !== -1) {
        if (qNorm.indexOf(k) !== -1) score += 3;
      } else if (k.length <= 3) {
        if (qNorm.split(' ').indexOf(k) !== -1) score += 2;
      } else if (hasToken(qTokens, k)) {
        score += 2;
      }
    });
    // Svage nøgleord (generiske ord som "løsninger") tæller kun 1, så et specifikt emne vinder ved lighed.
    (entry.weakKeywords || []).forEach((kw) => { if (hasToken(qTokens, normalize(kw))) score += 1; });
    return score;
  }

  function nameMatch(product, qNorm, qTokens) {
    const name = normalize(product.name);
    if (!name) return 0;
    if (qNorm.indexOf(name) !== -1) return 10;
    const compact = name.replace(/\s/g, '');
    if (compact !== name && qNorm.replace(/\s/g, '').indexOf(compact) !== -1) return 10;
    const parts = name.split(' ');
    // Delvist navn: et enkelt-ords navn (stamme), første ord i længere navn (>=6 tegn), eller et ord der er begyndelsen af det sammenskrevne navn (>=6 tegn).
    if (parts.length === 1 && hasToken(qTokens, name)) return 8;
    if (parts.length > 1 && parts[0].length >= 6 && qTokens.some((t) => t === parts[0] || (t.length >= 6 && sameStem(t, parts[0])))) return 6;
    if (parts.length > 1 && qTokens.some((t) => t.length >= 6 && compact.indexOf(t) === 0)) return 6;
    return 0;
  }

  function scoreProductText(product, qTokens) {
    const hay = tokens([product.tagline, product.category, product.problem, product.solution, product.audience, (product.benefits || []).join(' ')].join(' '));
    let score = 0;
    qTokens.forEach((t) => { if (hay.some((h) => sameStem(h, t))) score += 1; });
    return score;
  }

  function statusSummary(products, texts) {
    const c = { live: 0, pilot: 0, development: 0 };
    products.forEach((p) => { if (c[p.status] != null) c[p.status] += 1; });
    return (texts.statusSummary || '')
      .replace('{total}', products.length).replace('{live}', c.live)
      .replace('{pilot}', c.pilot).replace('{development}', c.development);
  }

  function priceText(product, texts) {
    const p = product.pricing || {};
    // Manglende pris er IKKE nul: vi siger det aldrig som et beløb.
    if (p.priceFrom) return (p.priceLabel ? p.priceLabel + ': ' : '') + p.priceFrom + (p.billingNote ? ' (' + p.billingNote + ')' : '');
    return texts.priceNotStated;
  }

  /** Returnerer { kind, text, products:[{id,name,status,statusLabel,statusNote,tagline,href}], links:[{label,href}] }.
   *  Rent lokalt svar; samme funktion bruges som fallback til AI-tilstanden. */
  function answerLocal(question, ctx) {
    const cfg = ctx.config;
    const texts = cfg.texts || {};
    const products = ctx.products || [];
    const byId = {};
    products.forEach((p) => { byId[p.id] = p; });
    const qNorm = normalize(question);
    const qTokens = tokens(question);

    function card(p) {
      const st = p.status;
      return {
        id: p.id,
        name: p.name,
        status: st,
        statusLabel: (texts.statusLabels && texts.statusLabels[st]) || p.statusLabel || '',
        statusNote: (texts.statusNotes && texts.statusNotes[st]) || '',
        tagline: p.tagline || '',
        href: 'pages/produkt.html?id=' + encodeURIComponent(p.id)
      };
    }

    // 1) Eksplicit produktnavn vinder altid.
    const named = products.map((p) => ({ p, s: nameMatch(p, qNorm, qTokens) })).filter((x) => x.s > 0);
    if (named.length) {
      const p = named[0].p;
      const wantsPrice = /kost|pris|betal|budget/.test(qNorm);
      const wantsSavings = /spar|besparels|gevinst|\broi\b|resultat/.test(qNorm);
      const text = [p.tagline, p.audience, wantsPrice ? priceText(p, texts) : '', wantsSavings ? texts.noSavings : ''].filter(Boolean).join(' ');
      return { kind: 'product', text: text, products: named.slice(0, 3).map((x) => card(x.p)), links: [] };
    }

    // 2) Bedste FAQ-emne.
    let best = null;
    (cfg.faq || []).forEach((f) => {
      const s = scoreFaq(f, qNorm, qTokens);
      if (s > 0 && (!best || s > best.s)) best = { f, s };
    });

    // 3) Bedste produkt ud fra indhold (kun hvis intet FAQ-emne er stærkt).
    const ranked = products.map((p) => ({ p, s: scoreProductText(p, qTokens) })).filter((x) => x.s >= 2).sort((a, b) => b.s - a.s);

    if (best && (best.s >= 2 || !ranked.length)) {
      const f = best.f;
      let text = String(f.answer || '').replace('{{statusSummary}}', statusSummary(products, texts));
      const cards = (f.productIds || []).filter((id) => byId[id]).map((id) => card(byId[id]));
      return { kind: 'faq', faqId: f.id, text: text, answerAi: f.answerAi || null, products: cards, links: f.links || [] };
    }
    if (ranked.length) {
      return { kind: 'product-search', text: 'Det her passer bedst til dit spørgsmål:', products: ranked.slice(0, 3).map((x) => card(x.p)), links: [] };
    }
    return { kind: 'none', text: texts.notFound || '', products: [], links: [{ label: texts.contactLabel, href: texts.contactHref }] };
  }

  /* ---------------------------------------------------------------------
     DOM / UI
     --------------------------------------------------------------------- */
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function init(options) {
    const opts = options || {};
    const root = opts.root != null ? opts.root : (document.documentElement.dataset.root || './');
    if (document.getElementById('nai-root')) return Promise.resolve();

    const loadCfg = window.NordicDataSource && window.NordicDataSource.getAIConfig
      ? window.NordicDataSource.getAIConfig(root)
      : fetch(root + 'data/nordic-ai.json').then((r) => { if (!r.ok) throw new Error('nordic-ai.json ' + r.status); return r.json(); });

    return loadCfg.then(build).catch(() => { /* Assistent er tilvalg: fejl må aldrig påvirke siden. */ });

    function build(config) {
      const a = config.assistant || {};
      const texts = config.texts || {};
      const limits = config.limits || {};
      const modeCfg = config.mode || {};
      const backendOn = !!(config.backend && config.backend.enabled && config.backend.endpoint);

      let products = null;
      let productsPromise = null;
      function getProducts() {
        if (products) return Promise.resolve(products);
        if (!productsPromise) {
          const src = window.NordicPlatform ? window.NordicPlatform.getProducts() : fetch(root + 'data/products.json').then((r) => r.json()).then((d) => d.products);
          productsPromise = src.then((p) => { products = p || []; return products; }).catch(() => { products = []; return products; });
        }
        return productsPromise;
      }

      const host = el('div');
      host.id = 'nai-root';
      host.setAttribute('data-nai-side', (config.placement && config.placement.side) === 'left' ? 'left' : 'right');
      if (a.colors && a.colors.primary) host.style.setProperty('--nai-c1', a.colors.primary);
      if (a.colors && a.colors.secondary) host.style.setProperty('--nai-c2', a.colors.secondary);
      if (a.animated === false) host.classList.add('nai-static');

      /* ---- Launcher ---- */
      const launcher = el('button', 'nai-launcher');
      launcher.type = 'button';
      launcher.setAttribute('aria-haspopup', 'dialog');
      launcher.setAttribute('aria-expanded', 'false');
      launcher.setAttribute('aria-controls', 'nai-panel');
      launcher.setAttribute('aria-label', (texts.open || 'Åbn') + ': ' + (a.message || a.name));
      launcher.appendChild(el('span', 'nai-orb'));
      const lText = el('span', 'nai-launcher-text');
      lText.appendChild(el('span', 'nai-launcher-title', a.launcherTitle || a.name));
      if (a.launcherSubtitle) lText.appendChild(el('span', 'nai-launcher-sub', a.launcherSubtitle));
      launcher.appendChild(lText);

      /* ---- Panel ---- */
      const panel = el('div', 'nai-panel');
      panel.id = 'nai-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', a.name || 'Assistent');
      panel.hidden = true;
      panel.tabIndex = -1;

      const head = el('div', 'nai-head');
      if (a.logo) {
        const logo = el('img', 'nai-logo');
        logo.src = root + a.logo; logo.alt = ''; logo.width = 28; logo.height = 28;
        head.appendChild(logo);
      } else {
        head.appendChild(el('span', 'nai-orb nai-orb-sm'));
      }
      const hText = el('div', 'nai-head-text');
      hText.appendChild(el('div', 'nai-name', a.name));
      const modeChip = el('span', 'nai-chip', backendOn ? modeCfg.aiLabel : modeCfg.faqLabel);
      hText.appendChild(modeChip);
      head.appendChild(hText);
      const closeBtn = el('button', 'nai-close', '×');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', texts.close || 'Luk');
      head.appendChild(closeBtn);

      const note = el('p', 'nai-note', backendOn ? modeCfg.aiNote : modeCfg.faqNote);

      const body = el('div', 'nai-body');
      const log = el('div', 'nai-log');
      log.setAttribute('role', 'log');
      log.setAttribute('aria-live', 'polite');
      const intro = el('div', 'nai-intro');
      intro.appendChild(el('h2', 'nai-welcome-title', (config.welcome || {}).title));
      intro.appendChild(el('p', 'nai-welcome-text', (config.welcome || {}).text));
      const chips = el('div', 'nai-suggestions');
      (config.suggestions || []).forEach((s) => {
        const b = el('button', 'nai-suggestion', s);
        b.type = 'button';
        b.addEventListener('click', () => ask(s));
        chips.appendChild(b);
      });
      intro.appendChild(chips);
      body.appendChild(intro);
      body.appendChild(log);

      const form = el('form', 'nai-form');
      form.setAttribute('novalidate', '');
      const label = el('label', 'nai-sr', texts.inputLabel);
      label.setAttribute('for', 'nai-input');
      const input = el('input', 'nai-input');
      input.id = 'nai-input'; input.type = 'text';
      input.maxLength = limits.maxQuestionChars || 300;
      input.placeholder = texts.inputPlaceholder || '';
      input.autocomplete = 'off';
      input.setAttribute('enterkeyhint', 'send');
      const send = el('button', 'nai-send', texts.send || 'Send');
      send.type = 'submit';
      form.appendChild(label); form.appendChild(input); form.appendChild(send);
      const privacy = el('p', 'nai-privacy', texts.privacy);

      panel.appendChild(head); panel.appendChild(note); panel.appendChild(body); panel.appendChild(form); panel.appendChild(privacy);
      host.appendChild(panel); host.appendChild(launcher);
      document.body.appendChild(host);
      document.documentElement.classList.add('nai-on');

      /* ---- Placering over bundnavigation / banner ---- */
      const baseOffset = (config.placement && config.placement.offsetPx) || 16;
      const selectors = ((config.placement && config.placement.extraBottomSelectors) || []).join(',');
      function reposition() {
        let extra = 0;
        if (selectors) {
          document.querySelectorAll(selectors).forEach((n) => {
            const r = n.getBoundingClientRect();
            const cs = getComputedStyle(n);
            if (r.height > 0 && cs.position === 'fixed' && r.bottom >= window.innerHeight - 40) {
              extra = Math.max(extra, window.innerHeight - r.top);
            }
          });
        }
        host.style.setProperty('--nai-bottom', (baseOffset + extra) + 'px');
        const h = launcher.getBoundingClientRect().height || 56;
        document.documentElement.style.setProperty('--nai-reserved', (extra + h + 8) + 'px');
      }
      reposition();
      window.addEventListener('resize', reposition);
      if (selectors && window.MutationObserver) {
        new MutationObserver(reposition).observe(document.body, { childList: true });
      }

      /* ---- Åbn/luk ---- */
      function open() {
        panel.hidden = false;
        host.classList.add('nai-open');
        launcher.setAttribute('aria-expanded', 'true');
        getProducts();
        setTimeout(() => input.focus(), 30);
      }
      function close() {
        panel.hidden = true;
        host.classList.remove('nai-open');
        launcher.setAttribute('aria-expanded', 'false');
        launcher.focus();
      }
      launcher.addEventListener('click', () => (panel.hidden ? open() : close()));
      closeBtn.addEventListener('click', close);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(); }
      });
      panel.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          const f = panel.querySelectorAll('button:not([disabled]), input, a[href]');
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });

      /* ---- Beskeder ---- */
      function addUser(text) {
        const m = el('div', 'nai-msg nai-user');
        m.appendChild(el('p', null, text));
        log.appendChild(m);
        scrollDown();
      }
      function addBot(res, extraNotice) {
        const m = el('div', 'nai-msg nai-bot');
        if (extraNotice) m.appendChild(el('p', 'nai-notice', extraNotice));
        if (res.text) m.appendChild(el('p', null, res.text));
        (res.products || []).forEach((p) => {
          const c = el('a', 'nai-card');
          c.href = root + p.href;
          const top = el('span', 'nai-card-top');
          top.appendChild(el('span', 'nai-card-name', p.name));
          if (p.statusLabel) top.appendChild(el('span', 'nai-status nai-status-' + (p.status || 'x'), p.statusLabel));
          c.appendChild(top);
          if (p.tagline) c.appendChild(el('span', 'nai-card-tag', p.tagline));
          if (p.statusNote && p.status !== 'live') c.appendChild(el('span', 'nai-card-note', p.statusNote));
          c.appendChild(el('span', 'nai-card-cta', (texts.productLink || 'Se {name}').replace('{name}', p.name)));
          m.appendChild(c);
        });
        if ((res.links || []).length) {
          const row = el('div', 'nai-links');
          res.links.forEach((l) => {
            const x = el('a', 'nai-link', l.label);
            x.href = root + l.href;
            row.appendChild(x);
          });
          m.appendChild(row);
        }
        log.appendChild(m);
        scrollDown();
      }
      function scrollDown() {
        // Skjules forslagene, mens fokus står på et af dem, flyttes fokus til panelet (ikke inputfeltet: undgår at tastaturet popper op på mobil).
        const hadFocus = intro.contains(document.activeElement);
        intro.hidden = true;
        if (hadFocus) panel.focus({ preventScroll: true });
        body.scrollTop = body.scrollHeight;
      }

      /* ---- Grænser ---- */
      let lastAsk = 0;
      let busy = false;
      function count() { try { return parseInt(sessionStorage.getItem(SESSION_KEY) || '0', 10) || 0; } catch (e) { return 0; } }
      function bump() { try { sessionStorage.setItem(SESSION_KEY, String(count() + 1)); } catch (e) { /* ignore */ } }

      function ask(raw) {
        const q = String(raw || '').trim();
        if (!q || busy) return;
        if (q.length > (limits.maxQuestionChars || 300)) { addBot({ text: texts.tooLong }); return; }
        const now = Date.now();
        if (now - lastAsk < (limits.minIntervalMs || 0)) { addBot({ text: texts.tooFast }); return; }
        if (count() >= (limits.maxQuestionsPerSession || 25)) {
          addBot({ text: texts.sessionLimit, links: [{ label: texts.contactLabel, href: texts.contactHref }] });
          return;
        }
        lastAsk = now; bump(); busy = true;
        input.value = '';
        addUser(q);
        const think = el('div', 'nai-msg nai-bot nai-thinking');
        think.appendChild(el('p', null, (texts.thinking || '') + '…'));
        log.appendChild(think); scrollDown();

        getProducts().then((list) => {
          const local = answerLocal(q, { config: config, products: list });
          function finish(res, notice) { think.remove(); addBot(res, notice); busy = false; }
          if (!backendOn) { finish(modeText(local, false)); return; }
          askBackend(q, list).then((res) => finish(res), () => finish(modeText(local, false), modeCfg.fallbackNotice));
        });
      }
      function modeText(res, ai) {
        if (ai && res.answerAi) return Object.assign({}, res, { text: res.answerAi });
        return res;
      }
      function askBackend(q, list) {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), (config.backend.timeoutMs || 12000));
        return fetch(config.backend.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, lang: 'da', v: 1 }),
          signal: ctl.signal,
          credentials: 'omit'
        }).then((r) => {
          clearTimeout(t);
          if (!r.ok) throw new Error('backend ' + r.status);
          return r.json();
        }).then((d) => {
          if (!d || typeof d.answer !== 'string' || !d.answer.trim()) throw new Error('bad response');
          const byId = {}; list.forEach((p) => { byId[p.id] = p; });
          const cards = (Array.isArray(d.productIds) ? d.productIds : []).filter((id) => byId[id]).slice(0, 3).map((id) => {
            const p = byId[id];
            return { id: p.id, name: p.name, status: p.status, statusLabel: (texts.statusLabels || {})[p.status] || p.statusLabel, statusNote: (texts.statusNotes || {})[p.status] || '', tagline: p.tagline, href: 'pages/produkt.html?id=' + encodeURIComponent(p.id) };
          });
          return { kind: 'ai', text: d.answer.slice(0, 1500), products: cards, links: [{ label: texts.contactLabel, href: texts.contactHref }] };
        });
      }

      form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
    }
  }

  return {
    init,
    answerLocal,
    _internals: { normalize, tokens, sameStem }
  };
})();

// Selv-start på alle offentlige sider, hvor scriptet er indlæst.
(function () {
  function go() { if (window.NordicAI) window.NordicAI.init(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
