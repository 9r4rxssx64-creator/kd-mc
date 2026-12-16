/* Test ANTI-DÉRIVE des apps du domaine kd-mc.com (source unique = kdmc-home/apps.json).
   Échoue si l'ensemble des sous-domaines diverge entre :
   - kdmc-home/apps.json (SOURCE UNIQUE)
   - services/kdmc-router/worker.js  (ROUTES du routeur)
   - services/kdmc-router/wrangler.toml (routes custom_domain)
   - kdmc-home/kdmc-portal.js (repli APP_NM)
   - kdmc-home/admin/admin.js (repli APP_NAMES)
   + vérifie que les liens de kdmc-home/liens/liens.js ne pointent que vers des hosts connus.
   node apps-consistency.test.mjs */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(DIR, '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('  ✗ ' + m)); };
const S = (arr) => JSON.stringify([...new Set(arr)].sort());
/* tous les hosts *.kd-mc.com d'un texte (mots entiers) */
const hostsIn = (txt) => (txt.match(/\b(?:[a-z0-9-]+\.)?kd-mc\.com\b/g) || []);

/* 1) SOURCE UNIQUE */
const apps = JSON.parse(read('kdmc-home/apps.json')).apps;
const appsHosts = Object.keys(apps);
ok(appsHosts.length >= 10, 'apps.json contient les apps du domaine (≥10)');

/* 2) worker ROUTES — extrait le bloc const ROUTES = { ... } */
const worker = read('services/kdmc-router/worker.js');
const routesBlock = (worker.match(/const ROUTES = \{[\s\S]*?\};/) || [''])[0];
const routesHosts = hostsIn(routesBlock);
ok(S(routesHosts) === S(appsHosts), 'apps.json ≡ ROUTES du worker (' + S(routesHosts) + ')');

/* 3) wrangler.toml routes custom_domain */
const wrangler = read('services/kdmc-router/wrangler.toml');
const wranglerHosts = hostsIn((wrangler.match(/routes = \[[\s\S]*?\]/) || [''])[0]);
ok(S(wranglerHosts) === S(appsHosts), 'apps.json ≡ routes wrangler.toml');

/* 4) repli portail APP_NM */
const portal = read('kdmc-home/kdmc-portal.js');
const apnmHosts = hostsIn((portal.match(/var APP_NM = \{[\s\S]*?\};/) || [''])[0]);
ok(S(apnmHosts) === S(appsHosts), 'apps.json ≡ repli APP_NM du portail');

/* 5) repli admin APP_NAMES */
const admin = read('kdmc-home/admin/admin.js');
const apnamesHosts = hostsIn((admin.match(/var APP_NAMES = \{[\s\S]*?\};/) || [''])[0]);
ok(S(apnamesHosts) === S(appsHosts), 'apps.json ≡ repli APP_NAMES de l\'admin');

/* 6) liens.js : aucun host kd-mc.com inconnu (sous-ensemble d'apps.json) */
const liens = read('kdmc-home/liens/liens.js');
const known = new Set(appsHosts);
const unknown = [...new Set(hostsIn(liens))].filter((h) => !known.has(h));
ok(unknown.length === 0, 'liens.js ne pointe que vers des hosts connus (inconnus: ' + JSON.stringify(unknown) + ')');

/* 7) chaque app a un nom + une icône non vides */
ok(appsHosts.every((h) => apps[h].name && apps[h].icon), 'chaque app a un nom + une icône');

/* 8) AUTOMATIQUE POUR TOUTE APP NOUVELLE (Kevin 16.12.2026 : « à chaque fois qu'on crée quelque chose, ça s'ajoute à mon domaine, à tout ce que
   j'ai comme visuel, historique, etc. ; je ne suis pas censé te le dire ») : une app ajoutée à apps.json doit être, dans la MÊME livraison,
   dans la matrice d'affichage (les robots la mesurent), dans la porte d'identité (qui peut entrer), dans les versions du tableau de bord
   et dans « Qui se connecte » (son nom lisible). Les connexions, visites et lieux sont notés par le routeur pour toute adresse ;
   ses écritures doivent appeler le journal (`noter`), comme carnet.js (garde : carnet.test.mjs 7b). */
{
  const adr = (read('tools/plateformes/verif-affichage-domaine.mjs').match(/export const ADRESSES = \[([\s\S]*?)\]/) || ['', ''])[1];
  const matrice = (adr.match(/'[^']+'/g) || []).map((x) => x.slice(1, -1)).map((h) => (h.includes('.') ? h : h + '.kd-mc.com'));
  ok(S(matrice) === S(appsHosts), 'apps.json ≡ matrice d\'affichage (verif-affichage-domaine ADRESSES) — manque : ' + JSON.stringify(appsHosts.filter((h) => !matrice.includes(h))));
  /* La porte d'identité est un test PRIVÉ (il lit des chemins du coffre) : le dépôt public ne l'a pas (16.12, run public 49797624220).
     Au coffre (test:ci de chaque session) le contrôle tourne en entier ; au public on le dit, sans faux vert ni plantage. */
  if (existsSync(join(ROOT, 'tests/verify-identite-domaine.mjs'))) {
    const identite = read('tests/verify-identite-domaine.mjs');
    const sansPorte = appsHosts.filter((h) => !identite.includes("'" + h + "'"));
    ok(sansPorte.length === 0, 'chaque app a sa ligne dans la porte d\'identité (verify-identite-domaine) — manque : ' + JSON.stringify(sansPorte));
  } else console.log('⏭ porte d\'identité : fichier du coffre privé, absent de cette copie publique — contrôlé au coffre (test:ci)');
  const versions = Object.keys(JSON.parse(read('kdmc-home/admin/apps-versions.json')).apps || {});
  const sansVersion = appsHosts.filter((h) => !versions.includes(h) && !versions.includes(h.replace(/\.kd-mc\.com$/, '')));
  ok(sansVersion.length === 0, 'chaque app est dans les versions du tableau de bord (apps-versions.json) — manque : ' + JSON.stringify(sansVersion));
  const appnm = (read('services/kdmc-access/page.js').match(/var APPNM=\{([\s\S]*?)\};/) || ['', ''])[1];
  const sansNom = appsHosts.filter((h) => !appnm.includes("'" + h + "'"));
  ok(sansNom.length === 0, 'chaque app a son nom dans « Qui se connecte » (APPNM) — manque : ' + JSON.stringify(sansNom));
  const w = read('services/kdmc-router/worker.js');
  ok(/handleCarnet\(request, url, env, outilsDm\(env\)\)/.test(w) && /noter: \(ev\) => activite\.noter\(env, ev\)/.test(w), 'le Carnet reçoit le journal du domaine (outilsDm → noter)');
}

console.log(`Apps consistency test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
