/* ==========================================================================
   NORDIC OPERATIONS PLATFORM — api/data-source.js
   ------------------------------------------------------------------------
   Dette ER adapterlaget. Alle sider/komponenter henter data via
   NordicDataSource, aldrig via fetch() direkte. I dag læser hver metode
   en JSON-fil. Når Supabase kobles til, udskiftes KUN kroppen af disse
   metoder — signaturen (hvad man kalder, hvad man får tilbage) ændres
   ikke, så intet i pages/ eller components/ skal røres.

   Afhænger af api/supabase.config.js (indlæses før denne fil).
   ========================================================================== */

window.NordicDataSource = (function () {
  const cfg = window.NordicSupabaseConfig || { active: false };

  function loadJSON(root, path) {
    return fetch(root + path).then((res) => {
      if (!res.ok) throw new Error('Kunne ikke hente ' + path + ' (' + res.status + ')');
      return res.json();
    });
  }

  function withOverlay(type, list) {
    if (window.NordicLocalCMS) return window.NordicLocalCMS.applyOverlay(type, list);
    return list;
  }

  // ---- Hver metode tjekker Supabase-flaget først. I dag er "active"
  // altid false, så else-grenen (JSON + lokalt CMS-overlay) er den eneste,
  // der nogensinde kører. Sprint C udfylder if-grenene med rigtige
  // Supabase-kald og fjerner overlay-laget (databasen bliver selv "overlayet").

  function getConfig(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/config.json');
  }

  function getProducts(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/products.json').then((d) => withOverlay('products', d.products));
  }

  function getCases(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/cases.json').then((d) => withOverlay('cases', d.cases));
  }

  function getNews(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/news.json').then((d) => withOverlay('news', d.news));
  }

  function getDocuments(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/documents.json').then((d) => withOverlay('documents', d.documents));
  }

  // AI Assistant Module V1.0: separat konfigurationsfil (additiv metode, samme mønster).
  function getAIConfig(root) {
    if (cfg.active) throw new Error('Supabase-adapter er ikke implementeret endnu.');
    return loadJSON(root, 'data/nordic-ai.json');
  }

  return { getConfig, getProducts, getCases, getNews, getDocuments, getAIConfig, isSupabaseActive: () => cfg.active };
})();
