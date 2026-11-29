// Kør: node server/nordic-ai-proxy/tests/proxy.test.mjs
// Tester proxyens logik med falske fetch-svar. Kalder ingen rigtig AI-tjeneste.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = path.join(os.tmpdir(), 'nai-proxy-' + process.pid + '.mjs');
fs.copyFileSync(path.join(here, '..', 'index.ts'), tmp);
const { handle, _resetCache } = await import(pathToFileURL(tmp).href);
const root = path.join(here, '..', '..', '..');
const products = fs.readFileSync(path.join(root, 'data/products.json'), 'utf8');
const aiCfg = fs.readFileSync(path.join(root, 'data/nordic-ai.json'), 'utf8');

const env = { ALLOWED_ORIGINS: 'https://ok.example', AI_PROVIDER: 'openai-compatible', AI_MODEL: 'm', AI_API_KEY: 'SECRET-KEY', AI_BASE_URL: 'https://ai.example/v1',
  KNOWLEDGE_BASE_URL: 'https://site.example', SUPABASE_URL: 'https://sb.example', SUPABASE_SERVICE_ROLE_KEY: 'SRK', IP_SALT: 's' };
let quota = 'ok', modelOut = '{"answer":"ReolScan er pilotklar.","productIds":["reolscan","findes-ikke"]}', modelCalls = 0, lastModelBody = null, quotaStatus = 200;
const fetchFn = async (url, init) => {
  if (url.endsWith('/data/products.json')) return new Response(products);
  if (url.endsWith('/data/nordic-ai.json')) return new Response(aiCfg);
  if (url.includes('/rpc/nordic_ai_hit')) return new Response(JSON.stringify(quota), { status: quotaStatus });
  if (url.includes('/chat/completions')) { modelCalls++; lastModelBody = JSON.parse(init.body); return new Response(JSON.stringify({ choices: [{ message: { content: modelOut } }] })); }
  throw new Error('unexpected ' + url);
};
const req = (o = {}) => new Request('https://fn.example/', { method: o.method || 'POST', headers: Object.assign({ Origin: 'https://ok.example', 'x-forwarded-for': '1.2.3.4' }, o.headers), body: o.method === 'OPTIONS' || o.method === 'GET' ? undefined : (o.body ?? JSON.stringify({ question: 'Hvad er ReolScan?' })) });
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('OK   ', name); } catch (e) { fail++; console.log('FEJL ', name, '-', e.message); } };
const eq = (a, b, m) => { if (a !== b) throw new Error((m || '') + ' forventet ' + b + ' fik ' + a); };

await t('afviser ukendt origin (403)', async () => eq((await handle(req({ headers: { Origin: 'https://evil.example' } }), env, fetchFn)).status, 403));
await t('OPTIONS preflight fra tilladt origin (204)', async () => eq((await handle(req({ method: 'OPTIONS' }), env, fetchFn)).status, 204));
await t('afviser GET (405)', async () => eq((await handle(req({ method: 'GET' }), env, fetchFn)).status, 405));
await t('afviser ugyldig JSON (400)', async () => eq((await handle(req({ body: '{' }), env, fetchFn)).status, 400));
await t('afviser for langt spørgsmål (400)', async () => eq((await handle(req({ body: JSON.stringify({ question: 'x'.repeat(301) }) }), env, fetchFn)).status, 400));
await t('afviser for stor body (413)', async () => eq((await handle(req({ body: JSON.stringify({ question: 'a', pad: 'x'.repeat(3000) }) }), env, fetchFn)).status, 413));
await t('gyldigt svar: filtrerer ukendte produkt-id', async () => { const r = await handle(req(), env, fetchFn); eq(r.status, 200); const d = await r.json(); eq(d.productIds.join(), 'reolscan'); eq(r.headers.get('Access-Control-Allow-Origin'), 'https://ok.example'); });
await t('systemprompt indeholder produktregister og regler, men ingen nøgle', async () => { const s = lastModelBody.messages[0].content; if (!s.includes('reolscan | ReolScan | Pilotklar')) throw new Error('mangler register'); if (!s.includes('ALDRIG opfinde')) throw new Error('mangler regler'); if (s.includes('SECRET-KEY') || s.includes('SRK')) throw new Error('hemmelighed lækket'); eq(lastModelBody.messages[1].content, 'Hvad er ReolScan?'); });
await t('IP-loft giver 429', async () => { quota = 'ip_cap'; eq((await handle(req(), env, fetchFn)).status, 429); quota = 'ok'; });
await t('globalt loft giver 429 og kalder ikke modellen', async () => { quota = 'global_cap'; const before = modelCalls; eq((await handle(req(), env, fetchFn)).status, 429); eq(modelCalls, before); quota = 'ok'; });
await t('lukker ved fejl i tæller (503) og kalder ikke modellen', async () => { quotaStatus = 500; const before = modelCalls; eq((await handle(req(), env, fetchFn)).status, 503); eq(modelCalls, before); quotaStatus = 200; });
await t('blokerer opfundet pris/procent i modelsvar (502)', async () => { modelOut = '{"answer":"Det koster 4.999 kr. om måneden.","productIds":[]}'; eq((await handle(req(), env, fetchFn)).status, 502); modelOut = '{"answer":"Du sparer 30 % på lager.","productIds":[]}'; eq((await handle(req(), env, fetchFn)).status, 502); });
await t('ubrugeligt modelsvar (ikke JSON) giver 502', async () => { modelOut = 'bare tekst'; eq((await handle(req(), env, fetchFn)).status, 502); });
await t('fejl i model giver 502 uden detaljer', async () => { _resetCache(); const bad = async (u, i) => u.includes('/chat/completions') ? new Response('x', { status: 500 }) : fetchFn(u, i); const r = await handle(req(), env, bad); eq(r.status, 502); eq(JSON.stringify(await r.json()), '{"error":"upstream"}'); });
console.log(`\n${pass} bestået, ${fail} fejlet`); fs.unlinkSync(tmp); process.exit(fail ? 1 : 0);
