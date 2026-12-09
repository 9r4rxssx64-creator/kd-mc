/* 9.12.2026 (Kevin « Fait faire les preuves ») : PREUVE par l'ÉMULATEUR OFFICIEL de Firebase Realtime Database (le vrai moteur de règles de Google,
   pas une imitation) que le verrou « pas d'anonyme » fait ce qu'on dit, sur les règles EXACTES que fabrique tools/firebase/deploy-rules.cjs.
   Trois identités : compte ANONYME (clé Web publique), jeton du DOMAINE (scope cmc), ADMIN (role admin). Rien ne touche le vrai projet.
   Lancement : tools/firebase/prouver-anon-lock.sh (génère les deux jeux de règles, démarre l'émulateur, lance ce fichier).
   Entrées : REGLES_OFF, REGLES_ON = chemins des règles { rules: … } ; SABOTAGE=1 donne les règles « off » au jeu « on » (le test doit alors rougir). */
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set } from 'firebase/database';

const off = JSON.parse(readFileSync(process.env.REGLES_OFF, 'utf8')).rules;
const on = JSON.parse(readFileSync(process.env.SABOTAGE === '1' ? process.env.REGLES_OFF : process.env.REGLES_ON, 'utf8')).rules;
const [host, port] = String(process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
let ok = 0, ko = 0;
const verdict = (c, m) => { c ? ok++ : ko++; console.log((c ? '✅ ' : '❌ ') + m); };
const essai = async (p, m) => { try { await p; verdict(true, m); } catch (e) { verdict(false, m + ' — ' + String(e.message).slice(0, 80)); } };

async function jeu(nom, regles, attendu) {
  const env = await initializeTestEnvironment({ projectId: 'demo-anon-' + nom, database: { host, port: Number(port), rules: JSON.stringify({ rules: regles }) } });
  await env.withSecurityRulesDisabled(async (ctx) => { const db = ctx.database(); await set(ref(db, 'cmcteams/cmc_seed'), 1); await set(ref(db, 'coffre_vault/u_x/salt'), 's'); });
  const id = {
    sansCompte: env.unauthenticatedContext().database(),
    anonyme: env.authenticatedContext('anon1', { firebase: { sign_in_provider: 'anonymous' } }).database(),
    domaine: env.authenticatedContext('cmc_U1', { scope: 'cmc', firebase: { sign_in_provider: 'custom' } }).database(),
    admin: env.authenticatedContext('kdmc_admin', { role: 'admin', scope: 'cmc', firebase: { sign_in_provider: 'custom' } }).database(),
  };
  const lit = (db, chemin) => get(ref(db, chemin));
  const ecrit = (db, chemin) => set(ref(db, chemin), 2);
  const T = async (db, qui, chemin, action, doitPasser) => {
    const f = action === 'lire' ? () => lit(db, chemin) : () => ecrit(db, chemin);
    await essai(doitPasser ? assertSucceeds(f()) : assertFails(f()), `${nom} : ${qui} ${action} /${chemin} → ${doitPasser ? 'AUTORISÉ' : 'REFUSÉ'}`);
  };
  for (const [qui, chemin, action, passe] of attendu) await T(id[qui], qui, chemin, action, passe);
  await env.cleanup();
}

// ÉTAT ACTUEL (anon_lock absent) : le trou, prouvé par le moteur de Google
await jeu('actuel', off, [
  ['sansCompte', 'cmcteams', 'lire', false],
  ['anonyme', 'cmcteams', 'lire', true],
  ['anonyme', 'coffre_vault', 'lire', true],
  ['anonyme', 'cmcteams/cmc_test', 'ecrire', true],
  ['admin', 'cmcteams', 'lire', true],
]);
// ANON_LOCK=on : le trou est fermé, personne de légitime n'est mis dehors
await jeu('verrou', on, [
  ['sansCompte', 'cmcteams', 'lire', false],
  ['anonyme', 'cmcteams', 'lire', false],
  ['anonyme', 'coffre_vault', 'lire', false],
  ['anonyme', 'coffre_vault/u_x/salt', 'ecrire', false],
  ['anonyme', 'cmcteams/cmc_test', 'ecrire', false],
  ['domaine', 'cmcteams', 'lire', true],
  ['domaine', 'cmcteams/cmc_test', 'ecrire', true],
  ['domaine', 'coffre_vault', 'lire', false],
  ['admin', 'cmcteams', 'lire', true],
  ['admin', 'cmcteams/cmc_test', 'ecrire', true],
  ['admin', 'coffre_vault', 'lire', true],
]);
console.log(`\nverify-anon-lock-emulateur : ${ok} OK / ${ko} FAIL`);
process.exit(ko ? 1 : 0);
