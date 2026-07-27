/* ==========================================================================
   NORDIC OPERATIONS PLATFORM — components/notifications.js
   ------------------------------------------------------------------------
   Ægte, fungerende in-app toast-notifikation — bruges i dag til at
   bekræfte admin-handlinger (gemt, slettet, fejl). Dette ER
   "Notification Engine"-arkitekturens frontend-lag.

   IKKE implementeret endnu (kræver Supabase + en server-funktion):
   e-mail-notifikationer, push-notifikationer, eller notifikationer der
   når brugeren, når de IKKE har siden åben. Det kræver et rigtigt
   backend, der kan sende noget, mens klienten er lukket — se
   docs/supabase-migration-plan.md.
   ========================================================================== */

window.NordicNotify = (function () {
  function ensureContainer() {
    let el = document.getElementById('no-toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'no-toast-container';
      el.style.cssText = 'position:fixed;top:1rem;right:1rem;z-index:300;display:flex;flex-direction:column;gap:0.5rem;max-width:320px;';
      document.body.appendChild(el);
    }
    return el;
  }

  const COLORS = {
    success: 'var(--success, #22c55e)',
    error: 'var(--warning, #f59e0b)',
    info: 'var(--accent, #3b82f6)'
  };

  /** type: 'success' | 'error' | 'info' */
  function show(message, type) {
    type = type || 'info';
    const container = ensureContainer();
    const toast = document.createElement('div');
    toast.style.cssText =
      'background:var(--bg-card, #0f172a);border:1px solid ' + (COLORS[type] || COLORS.info) + ';' +
      'border-left-width:4px;border-radius:var(--radius-sm, 8px);padding:0.75rem 1rem;' +
      'color:var(--text, #e5e7eb);font-family:var(--font-body, sans-serif);font-size:0.875rem;' +
      'box-shadow:0 8px 24px rgba(0,0,0,0.3);animation:no-toast-in 150ms ease-out;';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 200ms';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 200);
    }, 3500);
  }

  return { show };
})();
