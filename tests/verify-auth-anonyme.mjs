#!/usr/bin/env node
/* Garde de tools/firebase/auth-anonyme.cjs (11.12.2026) : lecture seule PAR DÉFAUT ; écriture refusée sans « oui-kevin » ; jamais le jeton dans la sortie.
   SABOTAGE=1 : l'outil sabotage (écrit sans demander) → le test doit rougir. */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const SAB = process.env.SABOTAGE === '1' || process.argv.includes('--sabotage');
let src = fs.readFileSync(new URL('../tools/firebase/auth-anonyme.cjs', import.meta.url), 'utf8').replace(/^#!.*\n/, '');
if (SAB) src = src.replace("if (m !== 'lire' && confirmer !== 'oui-kevin')", "if (false)");
const mod = { exports: {} };
new Function('module', 'exports', 'require', src.replace(/if \(require\.main === module\)[\s\S]*$/, ''))(mod, mod.exports, require);
const { executer } = mod.exports;

let ok = 0, ko = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  OK  ', m); } else { ko++; console.log('  FAIL', m); } };

function faux(etatInitial, droit = true) {
  const appels = []; let etat = etatInitial;
  const f = async (url, o = {}) => {
    appels.push({ m: o.method || 'GET', url, auth: (o.headers || {}).Authorization });
    if (!droit) return { status: 403, ok: false, json: async () => ({ error: { status: 'PERMISSION_DENIED' } }) };
    if ((o.method || 'GET') === 'PATCH') { etat = JSON.parse(o.body).signIn.anonymous.enabled; return { status: 200, ok: true, json: async () => ({}) }; }
    return { status: 200, ok: true, json: async () => ({ signIn: { anonymous: { enabled: etat } } }) };
  };
  return { f, appels, etat: () => etat };
}
const jeton = () => Promise.resolve('JETON-SECRET-A-NE-JAMAIS-IMPRIMER');

// 1. lecture : aucun PATCH, état dit
let s = faux(true);
let r = await executer({ f: s.f, getToken: jeton });
chk(r.code === 0 && s.appels.every((a) => a.m === 'GET'), 'lecture par défaut : uniquement des GET (aucune écriture)');
chk(r.lignes.join(' ').includes('allume'), 'lecture : dit que « Anonyme » est allumé');

// 2. écriture sans oui : refus, zéro appel réseau
s = faux(true);
r = await executer({ mode: 'desactiver', f: s.f, getToken: jeton });
chk(r.code === 2 && s.appels.length === 0 && s.etat() === true, 'désactiver SANS « oui-kevin » : refusé, aucun appel, réglage inchangé');

// 3. écriture avec oui : éteint, relit après
s = faux(true);
r = await executer({ mode: 'desactiver', confirmer: 'oui-kevin', f: s.f, getToken: jeton });
chk(r.code === 0 && s.etat() === false && s.appels.some((a) => a.m === 'PATCH' && /updateMask=signIn\.anonymous\.enabled/.test(a.url)), 'désactiver AVEC « oui-kevin » : PATCH ciblé (updateMask), relu éteint');

// 4. retour arrière
r = await executer({ mode: 'activer', confirmer: 'oui-kevin', f: s.f, getToken: jeton });
chk(r.code === 0 && s.etat() === true, 'activer (retour arrière) : le réglage est rallumé');

// 5. pas de droit : le dit, ne plante pas, ne tente aucune écriture
s = faux(true, false);
r = await executer({ mode: 'desactiver', confirmer: 'oui-kevin', f: s.f, getToken: jeton });
chk(r.code === 1 && s.appels.every((a) => a.m === 'GET') && /403|PERMISSION_DENIED/.test(r.lignes.join(' ')), 'compte de service sans droit : 403 dit clairement, aucune écriture tentée');

// 6. jamais le jeton dans la sortie
chk(!JSON.stringify(r.lignes).includes('JETON-SECRET'), 'le jeton Google n\'apparaît jamais dans la sortie');

// 7. mode inconnu
r = await executer({ mode: 'detruire', f: faux(true).f, getToken: jeton });
chk(r.code === 2, 'mode inconnu : refusé');

console.log(`\n=== ${ok} OK / ${ko} FAIL ===`);
if (SAB) { console.log(ko ? 'SABOTAGE : le test rougit comme prévu (preuve de sa valeur)' : 'SABOTAGE : le test NE rougit PAS : il ne prouve rien'); process.exit(ko ? 0 : 1); }
process.exit(ko ? 1 : 0);
