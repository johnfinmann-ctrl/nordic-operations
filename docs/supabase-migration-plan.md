# Supabase-aktiveringsplan

Status: **plan, ikke aktiveret.** `api/supabase.config.js` har `active: false`,
og ingen kode kalder Supabase endnu. Dette dokument beskriver præcis, hvad
der sker, når I er klar — så det ikke kræver gætværk senere.

## v4-opdatering: hvad der ER blevet reelt funktionelt (uden Supabase)

Denne runde tilføjede en ægte, lokal CMS-arkitektur — ikke en mockup, men
heller ikke en database:

- **`js/local-cms.js`**: et overlay-lag i localStorage. Admin-redigeringer
  af produkter lægges oven på `data/products.json` og slår igennem på hele
  sitet med det samme, i den browser hvor de er lavet.
- **`admin/produkter.html`**: en fuldt fungerende produkt-editor (opret,
  redigér, slet), rollestyret via `manage_products`-rettigheden.
- **`js/audit.js` + `admin/audit.html`**: en ægte, fungerende log over
  admin-handlinger (hvem, hvad, hvornår) — men lokal, ikke central.
- **`components/notifications.js`**: et rigtigt in-app toast-system, der
  bekræfter handlinger. Dette ER frontend-halvdelen af "Notification
  Engine" — server-halvdelen (e-mail/push, når brugeren ikke har siden
  åben) kræver Supabase.
- **`data/documents.json` + Drift & Sikkerhed-siden**: guides, artikler og
  beregnere er nu data-drevne, ikke hardcodet i HTML.
- **`data/config.json`**: har fået et `organizationId`-felt — forberedelse
  til flere organisationer, men IKKE håndhævet noget sted endnu. Det er
  et skema-stub, ikke en fungerende multi-tenant-model.

**Vigtig grænse:** localStorage er pr. browser. To administratorer på to
forskellige computere ser IKKE hinandens ændringer. Det er en reel,
brugbar mellemstation — ikke en database.

## Hvad der stadig UDELUKKENDE kan aktiveres med et rigtigt Supabase-projekt

| Funktion | Hvorfor det kræver Supabase |
|---|---|
| Rigtig Authentication | Kræver et sikkert, server-valideret login — ikke en adgangskode i JavaScript |
| Organisationer (håndhævet) | Kræver Row Level Security, der reelt forhindrer én organisation i at se en andens data |
| Storage (filupload) | Browseren kan ikke gemme filer permanent og delt — det kræver en server |
| Notifikationer til lukket browser (e-mail/push) | Kræver en server, der kan sende noget, mens klienten er lukket |
| Flerbruger-CMS på tværs af enheder | localStorage synkroniserer aldrig mellem enheder |
| Manipulationssikker audit-log | En log, klienten selv kan skrive til, kan også ændres af klienten selv |

## Aktiveringstrin (når I er klar)

1. Opret Supabase-projekt.
2. Udfyld `url` og `anonKey` i `api/supabase.config.js`, sæt `active: true`.
   **Kun** anon/public key — aldrig service_role.
3. Opret tabellerne `organizations`, `products`, `cases`, `news`,
   `documents` og `audit_log` (samme feltnavne som i de nuværende
   JSON-filer og `js/local-cms.js`/`js/audit.js`, så overgangen er 1:1).
4. Udfyld de `if (cfg.active) { ... }`-grene i `api/data-source.js` med
   rigtige Supabase-kald. Alt andet i platformen (pages/, components/,
   admin/produkter.html) ændres ikke — det er netop pointen med
   adapterlaget og overlay-mønsteret.
5. Slå Row Level Security til på alle tabeller, og skriv policies der
   matcher rollerne i `js/auth.js` (Superadmin/Admin/Redaktør) og
   organisationerne.
6. Erstat `js/auth.js`'s demo-login med Supabase Auth.
7. Slå localStorage-overlayet fra (`js/local-cms.js` bliver overflødigt,
   når databasen selv er "overlayet").

## Sikkerhedsregler, der IKKE må brydes ved aktivering

- Service Role Key må **aldrig** committes til Git eller ligge i nogen
  fil under `css/`, `js/`, `pages/`, `admin/` eller `api/`. Den bruges
  udelukkende server-side (fx i en Supabase Edge Function eller en
  GitHub Actions "secret" til automatiserede opgaver).
- Alt der rører ved medlems- eller betalingsdata (se
  `docs/booking-betaling-arkitektur.md`) skal have RLS slået til, før
  det går i produktion — ikke bagefter.

## Advarsel, indtil da

Dagens admin-login (`admin/index.html`) er en **front-end demo-gate**.
Den er nyttig til at vise UI-flowet, rollestrukturen og nu også en ægte
lokal CMS-arbejdsgang, men forhindrer ikke en teknisk bruger i at tilgå
`/admin/`-siderne direkte, og synkroniserer intet mellem enheder. Brug
den aldrig til rigtige kunde- eller medlemsdata, før trin 1-7 herover er
gennemført.
