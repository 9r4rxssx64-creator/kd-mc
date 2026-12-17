/* GARDE — un compte qui a un code doit TOUJOURS se retrouver par son nom (vécu 16.12.2026 : Ronan Desarzens refusé avec le bon code :
   sa fiche n'avait plus de clé `nm:` et portait un renvoi `merged_into` vers le compte de l'admin, reste de l'ancienne fusion d'août).
   node services/kdmc-router/compte-introuvable.test.mjs
   Rouge avant le correctif (compteParFiche), vert après. */
import { createHash } from 'node:crypto';
import mod from './worker.js';

let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 300) : ''}`); };
const kv = new Map();
const ACCOUNTS = { get: async (k) => (kv.has(k) ? kv.get(k) : null), put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); } };
const env = { KDMC_SSO_SECRET: 'sec', KDMC_ADMIN_PIN_SHA256: createHash('sha256').update('424242').digest('hex'), ACCOUNTS };
globalThis.fetch = async () => new Response('null', { status: 200, headers: { 'content-type': 'application/json' } });
const enFond = []; const ctx = { waitUntil(p) { enFond.push(p); } };
const vider = async () => { while (enFond.length) await enFond.shift(); };
const appel = async (path, body) => {
  const r = await mod.fetch(new Request('https://kd-mc.com' + path, { method: 'POST', headers: { 'cf-connecting-ip': '203.0.113.9', origin: 'https://kd-mc.com', 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, ctx);
  let j = null; try { j = JSON.parse(await r.text()); } catch { /* */ } return { st: r.status, j };
};
const login = (name, code) => appel('/__sso/login', { name, code });

console.log('\nCompte retrouvé par son nom, même si l\'index des noms l\'a perdu\n');

/* Mise en place : deux comptes réels créés par la porte, codes avec lettres et symboles */
let r = await appel('/__sso/issue', { uid: 'ronan-test', name: 'Ronan Test', cgu: true, code: 'Ab#12345', telephone: '+377 06 00 00 01' });
ok(r.j && r.j.ok, '0a. compte « Ronan Test » créé (code avec lettres et symbole)', r.j);
r = await appel('/__sso/issue', { uid: 'jeanne-autre', name: 'Jeanne Autre', cgu: true, code: '11112222', telephone: '+377 06 00 00 02' });
ok(r.j && r.j.ok, '0b. compte « Jeanne Autre » créé', r.j);
await vider();
ok((await login('Ronan Test', 'Ab#12345')).j?.ok === true, '1. code avec lettres et symbole accepté');

/* Le cas vécu : index effacé + renvoi vers un compte d'un AUTRE nom */
kv.delete('nm:ronan test');
{ const a = JSON.parse(kv.get('acc:ronan-test')); a.merged_into = 'jeanne-autre'; a.merged_at = 1; kv.set('acc:ronan-test', JSON.stringify(a)); }
r = await login('Ronan Test', 'Ab#12345');
ok(r.j && r.j.ok === true && r.j.uid === 'ronan-test', '2. index perdu + fusion erronée : le bon code ouvre quand même SON compte', r.j);
ok(kv.get('nm:ronan test') === 'ronan-test', '3. l\'index est réparé tout seul', kv.get('nm:ronan test'));

kv.delete('nm:ronan test');
ok((await login('Test Ronan', 'Ab#12345')).j?.ok === true, '4. nom et prénom inversés : retrouvé aussi');
ok((await login('Ronan Test', 'mauvais1')).st === 401, '5. mauvais code : toujours refusé');
ok((await login('Jeanne Autre', 'Ab#12345')).st === 401, '6. le code de Ronan n\'ouvre pas le compte de Jeanne');
kv.delete('nm:kevin desarzens');
ok((await login('Kevin Desarzens', 'Ab#12345')).j?.ok !== true, '7. le nom de l\'admin ne s\'ouvre jamais par ce repli');

console.log(`\n${pass} ✅ / ${fail} ❌`);
process.exit(fail ? 1 : 0);
