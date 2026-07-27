/* ==========================================================================
   NORDIC OPERATIONS PLATFORM — js/audit.js
   ------------------------------------------------------------------------
   Ægte, fungerende audit-log — ikke en mockup. Hver gang en admin-handling
   udføres (opret/redigér/slet), logges den her med tidspunkt, rolle og
   hvad der blev ændret.

   SAMME BEGRÆNSNING som js/local-cms.js: loggen ligger i localStorage,
   altså pr. browser. Det er ikke en central, manipulationssikker log på
   tværs af enheder — det kræver en rigtig database (Supabase), hvor
   loggen skrives server-side og ikke kan redigeres af klienten selv.
   ========================================================================== */

window.NordicAudit = (function () {
  const KEY = 'no_audit_log';
  const MAX_ENTRIES = 500;

  function readLog() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function writeLog(entries) {
    try {
      localStorage.setItem(KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
    } catch (e) { /* ignore */ }
  }

  /** Log en handling. action: 'create' | 'update' | 'delete'. entityType: fx 'products'. */
  function log(action, entityType, entityId, details) {
    const role = window.NordicAuth ? window.NordicAuth.getRole() : null;
    const entries = readLog();
    entries.push({
      timestamp: new Date().toISOString(),
      action: action,
      entityType: entityType,
      entityId: entityId,
      role: role ? role.label : 'Ukendt',
      details: details || ''
    });
    writeLog(entries);
  }

  function getAll() {
    return readLog().slice().reverse(); // nyeste først
  }

  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }

  return { log, getAll, clear };
})();
