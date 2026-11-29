# Nordic AI proxy (forberedt, ikke deployet)

Supabase Edge Function der holder AI-nøglen server-side. Frontend sender kun `{question}`.

Filer: `index.ts` (funktionen), `schema.sql` (daglig kvotetæller `nordic_ai_hit`), `tests/proxy.test.mjs` (14 tests, `node tests/proxy.test.mjs`).

Secrets (aldrig i Git): `AI_PROVIDER` (`cloudflare` | `openai-compatible`), `AI_MODEL`, `AI_API_KEY`, `CF_ACCOUNT_ID` / `AI_BASE_URL`, `ALLOWED_ORIGINS`, `KNOWLEDGE_BASE_URL`, `IP_SALT`, valgfrit `PER_IP_DAILY`, `GLOBAL_DAILY`.

Fuld aktiveringsvejledning og sikkerhedsmodel: `docs/nordic-ai-modul.md`.
Aktivér ikke uden at du har valgt udbyder og godkendt eventuelle omkostninger.
