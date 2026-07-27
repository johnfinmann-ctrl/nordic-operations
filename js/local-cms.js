/* ==========================================================================
   NORDIC OPERATIONS PLATFORM — js/local-cms.js
   ------------------------------------------------------------------------
   Dette er en ÆGTE, fungerende CMS-persistering — ikke en mockup. Den
   gemmer redigeringer i browserens localStorage og lægger dem oven på
   base-dataen fra data/*.json, så admin-redigeringer rent faktisk slår
   igennem på siden med det samme.

   VIGTIG BEGRÆNSNING (skal stå tydeligt overalt, hvor dette bruges):
   localStorage er PR. BROWSER, ikke pr. server. Redigeringer synkroniseres
   IKKE mellem enheder eller brugere. Det er en reel, brugbar overgang —
   men det er ikke det samme som en database. Ægte flerbruger-CMS kræver
   Supabase (se docs/supabase-migration-plan.md).

   Datamodel: hver overlay gemmes under nøglen "no_cms:<type>", som et
   objekt af { [id]: { ...felter, _deleted?: true } }. Et "_deleted: true"
   flag betyder posten er slettet, uden at vi behøver mutere original-JSON.
   ========================================================================== */

window.NordicLocalCMS = (function () {
  function storageKey(type) {
    return 'no_cms:' + type;
  }

  function readOverlay(type) {
    try {
      const raw = localStorage.getItem(storageKey(type));
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function writeOverlay(type, overlay) {
    try {
      localStorage.setItem(storageKey(type), JSON.stringify(overlay));
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Lægger overlay-ændringer oven på en liste af base-poster (matcher på "id"). */
  function applyOverlay(type, baseList) {
    const overlay = readOverlay(type);
    const overlayIds = Object.keys(overlay);
    const merged = baseList
      .map((item) => (overlay[item.id] ? Object.assign({}, item, overlay[item.id]) : item))
      .filter((item) => !(overlay[item.id] && overlay[item.id]._deleted));

    // Tilføj helt nye poster (oprettet i admin, findes ikke i base-JSON endnu)
    overlayIds.forEach((id) => {
      const exists = baseList.some((item) => item.id === id);
      if (!exists && !overlay[id]._deleted) {
        merged.push(Object.assign({ id: id }, overlay[id]));
      }
    });

    return merged;
  }

  /** Opret eller opdatér én post. */
  function upsert(type, id, fields) {
    const overlay = readOverlay(type);
    overlay[id] = Object.assign({}, overlay[id], fields, { id: id });
    writeOverlay(type, overlay);
  }

  /** Markér en post som slettet (soft-delete, så vi ikke skal røre original-JSON). */
  function remove(type, id) {
    const overlay = readOverlay(type);
    overlay[id] = { id: id, _deleted: true };
    writeOverlay(type, overlay);
  }

  function clearOverlay(type) {
    try { localStorage.removeItem(storageKey(type)); } catch (e) { /* ignore */ }
  }

  function hasOverlay(type) {
    const overlay = readOverlay(type);
    return Object.keys(overlay).length > 0;
  }

  return { applyOverlay, upsert, remove, clearOverlay, hasOverlay, readOverlay };
})();
