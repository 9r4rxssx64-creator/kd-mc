#!/usr/bin/env node
// GARDE de `tools/firebase/cause-jeton.cjs` (27.12.2026, leçon 1253).
//
// Ce que le classeur promet, et que ce garde mesure :
//   1. une panne de RÉSEAU n'est jamais annoncée comme un problème de secret (le défaut du 27.12 :
//      « vérifier les secrets » une ligne après « clé: OK ») ;
//   2. un refus de Google (HTTP 400/401/403) dit au contraire de regarder le compte de service ;
//   3. une clé absente et une clé illisible sont deux causes DIFFÉRENTES ;
//   4. aucun texte venu de l'extérieur n'entre dans la phrase imprimée — seulement nos mots, un code
//      d'erreur de Node et un statut HTTP ;
//   5. une erreur qu'il ne sait pas classer le DIT, au lieu d'accuser au hasard.
//
//   node tests/verify-cause-jeton.mjs
//   SABOTAGE=1 node tests/verify-cause-jeton.mjs   → doit ROUGIR (on remet le message fixe d'avant)

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SAB = process.env.SABOTAGE === '1';
const vrai = require('../tools/firebase/cause-jeton.cjs');
/* Le sabotage remet EXACTEMENT le comportement d'avant : une seule phrase, pour toutes les causes. */
const AVANT = { cause: 'fixe', message: '❌ jeton du compte de service indisponible : vérifier les secrets FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY' };
const causeDuRefus = SAB ? () => AVANT : vrai.causeDuRefus;

let ok = 0; const rouges = [];
const check = (t, c, d = '') => {
  if (c) { ok++; console.log('  ✓ ' + t); }
  else { rouges.push(t + (d ? ' — ' + d : '')); console.log('  ✗ ' + t + (d ? ' — ' + d : '')); }
};

/** L'erreur que `fetch` lève quand la machine n'atteint pas l'hôte : le code est dans `cause`. */
function echecReseau(code) {
  const e = new TypeError('fetch failed');
  e.cause = Object.assign(new Error('connect ' + code + ' 142.250.1.95:443'), { code, errno: -110 });
  return e;
}

console.log('\n— une panne de réseau n’accuse JAMAIS les secrets —');
for (const code of ['ETIMEDOUT', 'ENETUNREACH', 'ECONNREFUSED', 'EAI_AGAIN']) {
  const r = causeDuRefus(echecReseau(code));
  check(`${code} : classé « reseau »`, r.cause === 'reseau', r.cause);
  check(`${code} : la phrase dit que les secrets ne sont PAS en cause`, /ne sont PAS en cause/.test(r.message) && !/vérifier les secrets/.test(r.message), r.message.slice(0, 90));
  check(`${code} : le code est nommé, et la sortie de secours rappelée`, r.message.includes(code) && /machine de secours/.test(r.message));
}

console.log('\n— un refus de Google renvoie, lui, au compte de service —');
{
  const r = causeDuRefus(new Error('OAuth token KO : HTTP 401 {"error":"invalid_grant","error_description":"Invalid JWT Signature."}'));
  check('HTTP 401 : classé « oauth_refus »', r.cause === 'oauth_refus', r.cause);
  check('le statut est dit', r.message.includes('401'));
  check("l'horloge est citée pour un 400/401 (une assertion signée se rejette sur un décalage)", /HORLOGE/.test(r.message));
  check("AUCUN texte de Google n'est recopié", !/invalid_grant|Invalid JWT/.test(r.message), r.message.slice(0, 90));
  const r403 = causeDuRefus(new Error('OAuth token KO : HTTP 403 {"error":"forbidden"}'));
  check('HTTP 403 : pas de mention d’horloge (ce sont les droits)', r403.cause === 'oauth_refus' && !/HORLOGE/.test(r403.message));
}

console.log('\n— clé absente et clé illisible sont deux causes différentes —');
{
  const a = causeDuRefus(new Error('Secrets manquants : FIREBASE_CLIENT_EMAIL et/ou FIREBASE_PRIVATE_KEY'));
  const b = causeDuRefus(new Error('FIREBASE_PRIVATE_KEY illisible (PEM + DER pkcs8 échoués) — der-pkcs8'));
  check('secret absent : classé « secret_absent »', a.cause === 'secret_absent', a.cause);
  check('clé illisible : classé « cle_illisible »', b.cause === 'cle_illisible', b.cause);
  check('et les deux phrases diffèrent', a.message !== b.message);
  check('celle de la clé illisible dit qu’elle a été TROUVÉE', /trouvée/.test(b.message), b.message.slice(0, 90));
}

console.log('\n— hors workflow, et jeton vide —');
{
  check('GITHUB_ENV absent', causeDuRefus(new Error('GITHUB_ENV absent : ce script ne tourne que dans un workflow')).cause === 'hors_workflow');
  check('jeton illisible', causeDuRefus(new Error('jeton du compte de service illisible')).cause === 'jeton_illisible');
}

console.log('\n— ce qu’il ne sait pas classer, il le DIT —');
{
  const r = causeDuRefus(new Error('quelque chose de tout à fait nouveau'));
  check('classé « inconnue »', r.cause === 'inconnue', r.cause);
  check('il n’accuse pas les secrets au hasard', !/vérifier les secrets/.test(r.message), r.message.slice(0, 90));
  check('et il dit où regarder', /journal du pas précédent/.test(r.message));
}

console.log('\n— rien d’extérieur n’entre dans la phrase, quelle que soit l’erreur —');
{
  const poison = new Error('OAuth token KO : HTTP 500 {"x":"\\n::notice::faux"}');
  const r = causeDuRefus(poison);
  check('aucun retour à la ligne dans la phrase', !/[\r\n]/.test(r.message), JSON.stringify(r.message.slice(0, 80)));
  check('aucun « ::notice:: » recopié', !r.message.includes('::notice::'));
}

console.log('\n' + (rouges.length ? `❌ ${rouges.length} rouge(s) sur ${ok + rouges.length}` : `✅ ${ok} contrôles verts`));
if (rouges.length) { for (const r of rouges) console.log('   · ' + r); process.exit(1); }
