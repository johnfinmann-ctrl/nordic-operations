# AI Assistant Module V1.0 — "Nordic AI"

Synlig assistent på alle offentlige sider: flydende afrundet knap med en
diskret animeret kugle og teksten "Spørg Nordic AI – din digitale
rådgiver." Åbner et chatpanel (bundark på mobil).

## Hvad det er i dag — og hvad det ikke er

**Nordic AI er i dag en FAQ-assistent, ikke aktiv AI.** Den svarer lokalt i
browseren ud fra produktregisteret (`data/products.json`, alle 16 løsninger)
og en FAQ (`data/nordic-ai.json`). Intet forlader browseren. Panelet viser
tydeligt "FAQ-assistent" og "Ikke aktiv AI". En rigtig AI-model er
**ikke tilsluttet**, og intet er aktiveret, der koster penge.

Tilstand "AI-assistent" (mærkningen skifter automatisk) kræver, at du selv
sætter `backend.enabled: true` og en `endpoint` i `data/nordic-ai.json` efter
at have deployet proxyen i `server/nordic-ai-proxy/`.

## Svarregler (håndhævet i kode)

- Produktnavn nævnt i spørgsmålet vinder (også delnavne som "smartpack").
- Hvert produkt vises med status: *Aktiv løsning*, *Pilotklar* eller *Under udvikling*. Pilotklare og under-udvikling-løsninger får en forklarende note om, at de ikke er færdige standardløsninger.
- Priser: kun det, der står i registret. Mangler prisen, står der "Pris er ikke offentliggjort", aldrig et beløb og aldrig 0. I dag er alle "Kontakt for pris".
- Kunder, referencer og besparelser: assistenten oplyser ingen og siger det. Spørgsmål om besparelser får en fast afvisning.
- Ejerskab/overdragelse: assistenten gentager kun sloganet og henviser til dialog; den lover ikke kildekode, licens eller vilkår.
- Ved intet match gætter den ikke: den henviser til kontakt.
- Svarlinks bygges kun ud fra produkt-id'er, der findes i registret.

## Filer

| Fil | Rolle |
|---|---|
| `components/nordic-ai.js` | Modulet (UI + svarmotor + valgfri backend-klient). Ingen virksomhedsspecifik tekst. |
| `css/nordic-ai.css` | Udseende. Farver arves fra platformens variabler eller sættes via `assistant.colors`. |
| `data/nordic-ai.json` | Al konfiguration og FAQ. |
| `api/data-source.js` | Ny metode `getAIConfig` (additiv, samme adapter-mønster som resten, klar til Supabase). |
| `server/nordic-ai-proxy/` | Server-side proxy (Supabase Edge Function), schema, tests. **Ikke deployet.** |

Modulet indlæses med `<link css/nordic-ai.css>` og `<script components/nordic-ai.js>` og starter selv. Det ligger på alle sider i `index.html` og `pages/`, ikke i `admin/`.

## Genbrug til en anden virksomhed eller forening

Kopiér de tre modulfiler og ret `data/nordic-ai.json`:

- `assistant.name`, `launcherTitle`, `launcherSubtitle`, `message`: eget navn og budskab
- `assistant.logo`: sti til eget logo (vises i panelhovedet i stedet for kuglen)
- `assistant.colors.primary/secondary`: egne farver
- `welcome`, `suggestions`, `faq`, `texts`: egne tekster og eget vidensgrundlag
- Egne produkter: modulet læser kundens egen `data/products.json` (felterne id, name, status, tagline, category, audience, pricing)
- Egne kontaktoplysninger: `texts.contactHref` peger på kundens kontaktside
- `placement`: side (højre/venstre), afstand og hvilke bundelementer launcheren skal ligge over

## Placering

Fast nederst til højre, over iPhone-hjemmelinjen (`safe-area`). Findes en fast bundnavigation (`[data-bottom-nav]`, `.bottom-nav`) eller installationsbanneren, løftes knappen automatisk over dem. Footeren får ekstra bundmargen, så sidens sidste links altid kan nås. Kampagnepopup'en (hvis aktiveret) løftes over knappen.

## Animation

Rolig rotation og "vejrtrækning" på kuglen og et svagt pulsring. Alt slås fra under `prefers-reduced-motion`, og `assistant.animated: false` slår det fra permanent. Ingen robotikoner, ingen emojis.

## Gratis AI-modeller: undersøgelse og valg

Undersøgt november 2026 (kilder nederst). Priser og kvoter ændrer sig ofte, så tjek udbyderens egen side før aktivering.

| Udbyder | Gratis niveau | Begrænsninger | Vurdering |
|---|---|---|---|
| **Cloudflare Workers AI** | 10.000 Neurons/dag, nulstilles 00:00 UTC, ingen kort krævet | Samlet pulje på tværs af modeller; på gratisplanen stopper kald, når puljen er brugt. Fra juli 2026 kræver nogle ressourcetunge modeller betalt plan. Kun åbne modeller. | **Anbefalet første valg.** Træner ikke på data, og hårdt dagsloft giver indbygget omkostningsbeskyttelse. |
| **Groq** (OpenAI-kompatibel) | Gratis plan; fx gpt-oss-120b: 30 req/min, 1.000 req/dag, 8.000 tokens/min, 200.000 tokens/dag | Grænser gælder pr. organisation og kan ændres; den præcise grænse står i konsollen. | Godt alternativ. Kræver ingen kodeændring: bare `AI_PROVIDER=openai-compatible`. |
| **Google Gemini API** | Gratis niveau med lave grænser | På gratisniveauet bruges indhold til at forbedre Googles produkter, og menneskelige reviewere kan læse det. Modelnavne udfases hyppigt. | **Fravalgt til kundehenvendelser** af hensyn til persondata. Kan bruges, hvis du aktivt vælger det og ændrer privatlivsteksten. |
| Lokal model | Ingen kvote | Kræver egen server | Ikke relevant uden hosting. |

Intet er tilmeldt eller bestilt. Valg og kontooprettelse er dit. Det kræver din godkendelse, hvis det på noget tidspunkt kan koste penge.

## Server-side proxy (forberedt, ikke aktiv)

`server/nordic-ai-proxy/index.ts` er en Supabase Edge Function. Frontend sender kun `{question}`; nøglen ligger som secret på serveren.

- **Ingen hemmelige nøgler i frontend eller Git.** `data/nordic-ai.json` indeholder kun den offentlige endpoint-URL.
- **Udskiftelig model:** `AI_PROVIDER` (`cloudflare` eller `openai-compatible`), `AI_MODEL`, `AI_BASE_URL`. Ingen frontendændring ved modelskifte.
- **Vidensgrundlag:** funktionen henter selv produktregister og FAQ fra den offentlige side, så frontend ikke kan sende eget "vidensgrundlag" ind.
- **Forbrugsbegrænsning:** døgnloft pr. hashet IP (standard 15) og samlet døgnloft (standard 150) via en atomisk tæller i databasen (`schema.sql`). Fejler tælleren, svarer funktionen 503 og kalder ikke modellen (fejler lukket).
- **Misbrugsbeskyttelse:** tilladt-origin-liste (CORS), kun POST, maks. 2 KB body og 300 tegn pr. spørgsmål, spørgsmålet behandles som data i prompten, og modelsvar med beløb eller procenter, der ikke står i vidensgrundlaget, blokeres.
- **Persondata:** samtalen gemmes ikke. Der gemmes kun et døgnantal pr. saltet SHA-256-hash af IP. Ingen spørgsmål eller svar logges.
- **Fallback:** ved fejl, timeout, 429 eller ugyldigt svar viser frontend et FAQ-svar og siger tydeligt, at AI ikke var tilgængelig.

### Aktivering (kræver din godkendelse og et rigtigt Supabase-projekt)

1. Vælg model/udbyder og opret konto (gratis niveau).
2. Kør `server/nordic-ai-proxy/schema.sql` i projektet.
3. `supabase secrets set AI_PROVIDER=… AI_MODEL=… AI_API_KEY=… ALLOWED_ORIGINS=https://<jeres-domæne> KNOWLEDGE_BASE_URL=https://<jeres-domæne>/<sti> IP_SALT=<tilfældig>` (plus `CF_ACCOUNT_ID` eller `AI_BASE_URL`).
4. `supabase functions deploy nordic-ai-proxy`.
5. Sæt `backend.enabled: true` og `backend.endpoint` i `data/nordic-ai.json`.
6. Opdatér privatlivsteksten, hvis udbyderen kræver det.

Kør `node server/nordic-ai-proxy/tests/proxy.test.mjs` for at gentage proxyens tests.

## Kendte begrænsninger

- Svarmotoren er nøgleordsbaseret. Den forstår ikke frie, sammensatte spørgsmål som en rigtig model; den svarer "det kan jeg ikke svare sikkert på" frem for at gætte. Det er bevidst.
- Den samlede døgnkvote kan overskrides med enkelte kald ved samtidige forespørgsler (tjek og tælling er to trin). Loftet er et værn, ikke en regnskabsmæssig garanti.
- Telefonnummeret i kontaktoplysningerne i `data/config.json` er stadig pladsholderen "+45 00 00 00 00" fra tidligere version. Assistenten henviser til kontaktsiden og gentager ikke nummeret, men siden bør rettes, før den går i produktion.

## Kilder

- Cloudflare Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare changelog 2026-07-28 (modeller kræver Workers Paid): https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
- Gemini API pricing og datavilkår: https://ai.google.dev/pricing
- Groq rate limits: https://console.groq.com/docs/rate-limits
