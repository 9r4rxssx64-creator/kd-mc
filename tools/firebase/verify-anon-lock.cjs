#!/usr/bin/env node
/* 9.12.2026 : prouve que le VRAI deploy-rules.cjs applique le verrou « PAS D'ANONYME » (ANON_LOCK on/off/keep) :
   /cmcteams + /cmcteams_prive exigent le jeton du domaine (scope cmc) ou le rôle admin, /coffre_vault le rôle admin,
   rien d'autre ne bouge, et le DÉFAUT ne verrouille jamais (0 régression au merge). fetch + OAuth mockés. */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DB = 'https://cmcteams-c16ab-default-rtdb.europe-west1.firebasedatabase.app';
const SCRIPT = process.env.DEPLOY_SCRIPT || path.join(__dirname, 'deploy-rules.cjs');
const FILE = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'firebase-rules-apex.json'), 'utf8'));
const AL = FILE._phase_anon_lock;

const { privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

let pass = 0, fail = 0;
const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '✅' : '❌') + ' ' + m); };

function baseLive() {
  // état LIVE de départ : cmcteams/apex hardened (fichier), orders/.read public (la fuite).
  const r = JSON.parse(JSON.stringify(FILE.rules));
  r.shops_admin_v1.orders['.read'] = true;
  return r;
}

async function run(env) {
  const live = { rules: baseLive() };
  const captured = { put: null };
  const origFetch = global.fetch;
  const origExit = process.exit;
  let exitCode = 0;
  process.exit = (c) => { exitCode = c || 0; throw new Error('__exit__' + exitCode); };

  global.fetch = async (url, opts) => {
    const u = String(url), m = (opts && opts.method) || 'GET';
    if (u.startsWith('https://oauth2.googleapis.com/token')) return { ok: true, status: 200, json: async () => ({ access_token: 'AT', expires_in: 3600 }) };
    if (u.includes('/.settings/rules.json')) {
      if (m === 'PUT') { captured.put = JSON.parse(opts.body); live.rules = captured.put.rules; return { ok: true, status: 200, text: async () => 'ok' }; }
      return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(live)) };
    }
    // sondes anonymes (.json?shallow, sans access_token) + purge credentials (avec access_token)
    if (u.includes('/apex/') && u.includes('access_token')) { // purge : chk GET / DELETE
      if (m === 'DELETE') return { ok: true, status: 200, text: async () => '' };
      return { ok: true, status: 200, json: async () => null };
    }
    const anon = !u.includes('access_token');
    if (anon && u.includes('/shops_admin_v1/orders.json')) {
      const rr = String(live.rules.shops_admin_v1.orders['.read'] || '');
      return { ok: !/role/.test(rr), status: /role/.test(rr) ? 401 : 200, json: async () => ({}) };
    }
    /* 8.10.2026 : le déployeur sonde aussi /cmcteams_prive et /cmcteams_secret (ajoutés le 27.09) —
       sans ces deux lignes, ce test échouait AVANT même d'atteindre ce qu'il mesure (vu sur main). */
    if (anon && (u.includes('/apex.json') || u.includes('/coffre_vault.json') || u.includes('/cmcteams.json')
        || u.includes('/cmcteams_prive.json') || u.includes('/cmcteams_secret.json'))) {
      return { ok: false, status: 401, json: async () => ({}) }; // hardened
    }
    return { ok: true, status: 200, json: async () => ({}), text: async () => '' };
  };

  Object.assign(process.env, { RULES_STATE: 'hardened', APEX_STATE: 'hardened', SHOPS_LOCK: 'keep', FIREBASE_CLIENT_EMAIL: 'sa@x.iam', FIREBASE_PRIVATE_KEY: privateKey }, env);
  delete require.cache[require.resolve(SCRIPT)];
  let err = null;
  try { require(SCRIPT); } catch (e) { err = e; }
  // laisser l'IIFE async se dérouler
  for (let i = 0; i < 200 && !captured.put; i++) await new Promise((r) => setTimeout(r, 5));
  await new Promise((r) => setTimeout(r, 30));

  global.fetch = origFetch; process.exit = origExit;
  if (process.env.DUMP_RULES && captured.put && env.ANON_LOCK && !env.RULES_STATE) fs.writeFileSync(process.env.DUMP_RULES + '-' + env.ANON_LOCK + '.json', JSON.stringify({ rules: captured.put.rules }));   // pour le test d'ÉMULATEUR (tests/verify-anon-lock-emulateur.mjs)
  return { put: captured.put, exitCode, thrown: err };
}

(async () => {
  ok(AL && /scope === 'cmc'/.test(AL.cmc) && /role === 'admin'/.test(AL.cmc) && /role === 'admin'/.test(AL.admin), 'le fichier porte _phase_anon_lock (cmc = scope cmc ou admin, admin = rôle admin)');
  ok(FILE.rules.cmcteams['.read'] === 'auth != null' && FILE.rules.coffre_vault['.read'] === 'auth != null', 'le fichier lui-même reste inchangé (état actuel) : le verrou ne s\'active que par ANON_LOCK=on');
  // DÉFAUT (absent) = keep, live ouvert → AUCUN verrou
  {
    const r = await run({ CMC_ADMIN_LOCK: 'on' });
    ok(r.put && r.put.rules.cmcteams['.read'] === 'auth != null' && r.put.rules.coffre_vault['.read'] === 'auth != null', 'défaut/ live ouvert → publié sans verrou (0 régression au merge)');
  }
  // ANON_LOCK=on
  {
    const r = await run({ ANON_LOCK: 'on', CMC_ADMIN_LOCK: 'on' });
    ok(r.put, 'on/ publication effectuée (PUT capturé)' + (r.thrown ? ' ' + r.thrown.message : ''));
    const R = r.put && r.put.rules;
    ok(R && R.cmcteams['.read'] === AL.cmc, 'on/ /cmcteams .read = jeton du domaine (scope cmc) ou admin');
    ok(R && R.cmcteams.$key['.write'] === AL.cmc, 'on/ /cmcteams/$key .write = scope cmc ou admin (plus d\'écriture anonyme)');
    ok(R && ['cmc_e', 'cmc_ov', 'cmc_pw'].every((k) => R.cmcteams[k]['.write'] === AL.cmc), 'on/ cmc_e / cmc_ov / cmc_pw .write = scope cmc ou admin');
    ok(R && /role/.test(String(R.cmcteams.cmc_motd['.write'])) && /role/.test(String(R.cmcteams.cmc_admin_cfg['.write'])), 'on/ config admin (cmc_motd, cmc_admin_cfg) reste role:admin');
    ok(R && R.cmcteams.cmc_admin_pin['.write'] === false && R.cmcteams.cmc_ia_key['.write'] === false, 'on/ secrets restent .write:false');
    ok(R && R.coffre_vault['.read'] === AL.admin && R.coffre_vault['.write'] === AL.admin, 'on/ /coffre_vault = rôle admin seul (lecture + écriture)');
    ok(R && R.cmcteams_prive.$uid['.write'] === AL.cmc, 'on/ /cmcteams_prive/$uid .write = scope cmc ou admin');
    ok(R && /role === 'admin'/.test(String(R.cmcteams_prive['.read'])), 'on/ /cmcteams_prive lecture reste admin seul');
    ok(R && R['.read'] === false && R['.write'] === false, 'on/ deny racine conservé');
    ok(R && R.apex.$key['.read'] === 'auth != null && !$key.matches(/^ax_pin_/)'.replace('$key','$key'), 'on/ /apex INCHANGÉ (Apex AI garde son jeton anonyme voulu le 4.07 : étape suivante)');
    ok(R && JSON.stringify(R.arbre.$code['.read']).includes('auth != null'), 'on/ /arbre INCHANGÉ (partage familial)');
  }
  // ANON_LOCK=off → ouvert (rollback)
  {
    const r = await run({ ANON_LOCK: 'off' });
    ok(r.put && r.put.rules.cmcteams['.read'] === 'auth != null' && r.put.rules.coffre_vault['.write'] === 'auth != null', 'off/ rollback : /cmcteams et /coffre_vault = auth != null');
  }
  // rollback ouvert (rules_state=open) : jamais de verrou même si ANON_LOCK=on
  {
    const r = await run({ ANON_LOCK: 'on', RULES_STATE: 'open' });
    ok(r.put && r.put.rules.cmcteams['.read'] === true, 'open/ rules_state=open gagne : /cmcteams ouvert, le verrou ne s\'applique pas');
  }
  console.log(`\nverify-anon-lock : ${pass} OK / ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
