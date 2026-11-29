# Nordic Operations — Designbibliotek (V4.1 Premium Design System)

Genbrugeligt designbibliotek bestående af seks visuelle moduler. Bygget
additivt oven på v4-platformen — intet eksisterende er fjernet eller omdøbt.

Filer:
- `css/design-library.css` — alle seks moduler, bruger udelukkende CSS-variabler fra `css/core.css` (farver/fonte/spacing), så branding automatisk følger med pr. kundeinstans.
- `js/design-library.js` — `window.NordicDesignLibrary`, én ren renderfunktion pr. modul.
- `pages/designbibliotek.html` — visuelle, levende eksempler på alle seks moduler (interngt, `noindex`, ikke i hovednavigationen).

Indlæsning på en side (efter `js/app.js`, før `js/nav.js`):
```html
<link rel="stylesheet" href="css/design-library.css">
...
<script src="js/app.js"></script>
<script src="js/design-library.js"></script>
```

Al tekst/data kommer stadig udelukkende fra `data/*.json` — biblioteket
indeholder ingen hardcodet indhold. De nye datanøgler (`cinematicHero`,
`premiumStory`, `campaignPopup`, samt `theme`/`photo` på eksisterende
kategori- og produktobjekter) er **additive** i `data/config.json` —
ingen eksisterende nøgle er ændret eller fjernet.

---

## Fælles princip: fotografi-pladsholdere

Der er endnu ikke leveret eller godkendt rigtig fotografi. Hvert modul
viser derfor automatisk et elegant, tema-baseret gradient-pladsholder
(5 temaer: `warehouse`, `logistics`, `business`, `technology`,
`association` — svarende til lager, logistik, virksomheder, teknologi
og foreningsliv). Pladsholderen er **aldrig** præsenteret som et billede
af en rigtig kunde eller medarbejder.

Så snart en rigtig WebP-fil lægges på den sti, `photo`-feltet peger på
(se `assets/img/story/README.txt`), erstattes pladsholderen automatisk —
ingen kodeændring. Mangler filen, falder modulet umærkeligt tilbage til
pladsholderen (`onerror`-håndtering), uden at smide fejl i konsollen.

---

## Modul 1 — Cinematic Hero

Store fotografier, diskret Ken Burns-effekt, skiftende budskaber,
valgfri video, tydelige navigationspunkter.

```js
NordicDesignLibrary.renderCinematicHero('mount-id', {
  root: NordicPlatform.ROOT,
  eyebrow: 'Nordic Operations',
  autoplayMs: 6000,
  kenBurns: true,
  slides: [
    { heading: 'Digitalisering.', subheading: 'Med praktisk erfaring.',
      theme: 'warehouse', photo: 'assets/img/story/lager.webp',
      video: null, // valgfri .mp4/.webm — vises i stedet for foto
      cta: { label: 'Se vores løsninger', href: 'pages/produkter.html' } }
    // ... 2-4 slides anbefales
  ]
});
```
Konfigurerbart: eyebrow, antal/rækkefølge af slides, overskrift,
underoverskrift, tema/foto pr. slide, valgfri video, CTA-knap pr. slide,
`autoplayMs` (visningstid), `kenBurns` (til/fra).

**Kvalitet:** Under `prefers-reduced-motion: reduce` slås automatisk
autorotation og Ken Burns-zoom fra — brugeren navigerer selv via
punkterne. Uanset indstilling vises altid en synlig pause/afspil-knap,
så brugeren selv kan stoppe skiftet.

---

## Modul 2 — Premium Story

Store fotografier, elegante overskrifter, korte budskaber, tynde
grafiske rammer, diskret branding-mærke i hjørnet.

```js
NordicDesignLibrary.renderPremiumStory('mount-id', {
  root: NordicPlatform.ROOT,
  eyebrow: 'Derfor Nordic Operations',
  heading: 'Vi bygger løsninger, vi selv ville have ønsket fandtes.',
  body: '…', // uændret tekst, kun ny visuel struktur
  theme: 'business',
  photo: 'assets/img/story/virksomhed.webp',
  brandLabel: 'Nordic Operations', // valgfrit diskret mærke på billedet
  reverse: false // true: billede og tekst bytter plads
});
```
Konfigurerbart: eyebrow, overskrift, budskab, tema/foto, diskret
brand-label, venstre/højre-orientering (`reverse`).

---

## Modul 3 — Business Split

Billede/tekst i opdelt layout, valgfri skrå grafisk opdeling,
professionelt B2B-udtryk. Velegnet til produktpræsentationer — bruges
i toppen af hver produktdetaljeside (`pages/produkt.html`).

```js
NordicDesignLibrary.renderBusinessSplit('mount-id', {
  root: NordicPlatform.ROOT,
  eyebrow: 'Kategori',
  heading: 'Produktnavn',
  body: 'Kort tekst/tagline.',
  theme: 'logistics',
  photo: 'assets/img/story/logistik.webp',
  diagonal: false, // true: skrå grafisk opdeling af billedsiden
  reverse: false,  // true: billede/tekst bytter side
  badges: ['Aktiv løsning'],
  cta: { label: 'Book en uforpligtende gennemgang', href: 'pages/kontakt.html' }
});
```
Konfigurerbart: eyebrow, overskrift, tekst, tema/foto, skrå opdeling
(til/fra), billed-/tekstside, badges, CTA-knap (tekst + link).

Tema vælges automatisk pr. produkt via `NordicDesignLibrary.themeForCategory(product.category)`,
så hvert produkt får visuel spredning uden manuel temaopmærkning i
`data/products.json`.

---

## Modul 4 — Campaign Popup

3-4 skiftende reklamebudskaber, 4 sekunder mellem hvert, tydeligt
lukkekryds, valgfri klikbar reklameflade. **Må aldrig forstyrre den
daglige bruger** — derfor slået fra som standard.

```js
// data/config.json:
"campaignPopup": {
  "enabled": false,      // sæt til true for at aktivere ved en konkret kampagne
  "rotateMs": 4000,
  "dismissKey": "no_cp_dismissed",
  "messages": [
    { "headline": "…", "message": "…", "href": "pages/…" }
  ]
}
```
```js
// Initialiseres automatisk fra index.html, hvis config.campaignPopup findes:
NordicDesignLibrary.initCampaignPopup(Object.assign({ root }, config.campaignPopup));
```
Konfigurerbart: aktiv/inaktiv, budskaber (3-4 anbefalet), visningstid
pr. budskab, klikbar reklameflade (via `href` pr. budskab), placering
(nederst til højre som standard, defineret i CSS — kan ændres pr.
kundeinstans).

**Kvalitet:** Lukkes popup'en, vises den ikke igen i samme
browser-session (`sessionStorage`). Indeholder en synlig pause-knap.
Under `prefers-reduced-motion: reduce` roterer budskaberne ikke
automatisk — brugeren skifter selv via punkterne.

---

## Modul 5 — Premium Cards

Store billeder, korte overskrifter, maksimalt to linjers beskrivelse
(håndhævet via `-webkit-line-clamp`, ikke tekstafkortning i data),
tydelig visuel identitet, klik videre til produkt/løsning. Bruges på
forsidens "Hvad vi laver" og på `pages/produkter.html`.

```js
NordicDesignLibrary.renderPremiumCards('mount-id', [
  { title: '…', description: '…', href: 'pages/…', theme: 'technology', photo: '…', badge: 'Aktiv løsning', badgeStatus: 'live' }
], { root: NordicPlatform.ROOT, columns: 4 }); // columns: 2, 3 (standard) eller 4
```
Konfigurerbart: antal kolonner, og pr. kort: titel, beskrivelse, link,
tema/foto, valgfrit badge.

---

## Modul 6 — Operational App

Funktionalitet før reklame: direkte adgang til arbejdsopgaver, store
og tydelige knapper, minimal scrolling. Ingen fotografi/branding —
modulet er bevidst "kedeligt" og opgave-fokuseret.

```js
NordicDesignLibrary.renderOperationalApp('mount-id', {
  root: NordicPlatform.ROOT,
  title: 'Dagens opgaver',
  actions: [
    { icon: '📋', label: 'Nyt eftersyn', href: '…' },
    { icon: '📷', label: 'Scan dokument', href: '…' }
  ]
});
```
Konfigurerbart: titel, antal/rækkefølge af handlinger, ikon + label +
link pr. handling. Velegnet til fremtidige operationelle apps (fx
SafetyScan-/ReolScan-lignende værktøjer) — endnu ikke koblet på nogen
eksisterende produktion, kun dokumenteret og demonstreret, for ikke at
ændre noget, der ikke var en del af denne opgave.

---

## Modul 7 — AI Assistant Module V1.0

Selvstændigt modul (flydende assistent-knap + chatpanel). Har sin egen
dokumentation: `docs/nordic-ai-modul.md`. Konfigureres udelukkende via
`data/nordic-ai.json` (navn, logo, farver, tekster, FAQ, kontaktlinks,
grænser, backend) og produktregisteret.

---

## Genbrug i et nyt kundeprojekt

1. Kopiér `css/design-library.css` og `js/design-library.js` uændret.
2. Indlæs dem som vist ovenfor.
3. Kald de relevante render-funktioner med kundens egen konfiguration
   (farver arves automatisk fra kundens `css/core.css`-variabler).
4. Læg kundens egne WebP-fotografier i `assets/img/story/` efter samme
   navngivningsprincip, eller lad pladsholderne stå til fotografering
   er klar.

Ingen af disse filer refererer til Nordic Operations-specifikt indhold
— hele biblioteket er hvidmærke-klart fra dag ét.

---

## Kvalitetskrav — status

| Krav | Status |
|---|---|
| Mobile first | Opfyldt — testet ned til 390px bredde, ingen horisontal overflow |
| iPhone/Android/iPad/PC | Opfyldt via responsive grid + eksisterende breakpoints i `css/responsive.css` |
| WebP-billeder | Konvention dokumenteret (`assets/img/story/README.txt`); afventer levering/godkendelse af rigtig fotografi |
| `prefers-reduced-motion` | Opfyldt — autorotation/Ken Burns slås fra, testet med Puppeteers `emulateMediaFeatures` |
| Brugerstyret pause | Opfyldt — synlig pause-knap på Cinematic Hero og Campaign Popup |
| Hurtig indlæsning | Opfyldt — ingen eksterne biblioteker, ren CSS/JS, billeder `loading="lazy"` |
| Bevaret SEO/PWA | Opfyldt — ingen ændring af `js/app.js`'s SEO-logik; service worker opdateret med nye filer |
| Ingen dekorative AI-emojis | Opfyldt i nye modul-komponenter (nav-prikker, knapper = ren CSS, ingen emojis tilføjet) |
| Ingen kundenavne/logoer uden godkendelse | Opfyldt — ingen nye navne/logoer tilføjet |
| Ingen påstand om ægte kundefoto | Opfyldt — se afsnit om pladsholdere ovenfor |
