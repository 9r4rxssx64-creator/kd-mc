#!/usr/bin/env node
/* Prépare une machine neuve pour la chaîne de gardes (2.01.2027, leçon 1329).
 *
 * POURQUOI — mesuré ce jour-là : `test:ci` annonce 926 étapes et s'arrêtait à la 45ᵉ. Après la réparation
 * des neuf imports Playwright (leçon 1327) puis de `preuve-journal-app` (leçon 1328), elle s'arrêtait
 * encore à la 74ᵉ puis à la 110ᵉ — à chaque fois sur un défaut d'ENVIRONNEMENT, pas de code :
 *   · `node_modules` ne portait que `playwright` et `playwright-core`, posés par l'environnement ;
 *     9 des 10 dépendances déclarées étaient absentes, et `verify-staging-worker` plantait sur
 *     « Cannot find module 'js-yaml' » en emportant 852 étapes ;
 *   · le lien `/CMCteams` manquait, alors que `index.html` charge ses modules par ce chemin ABSOLU :
 *     sans lui `matricule-sbm.js` n'est pas chargé et ~40 fiches d'absents ne sont pas créées, en
 *     silence (`tools/shared/_mois-import.mjs` le dit depuis le 30.10).
 *
 * LE PIÈGE QUE CET OUTIL EXISTE SURTOUT POUR ÉVITER : `npm install` dans ce dépôt ÉCRASE le Playwright
 * aligné sur le navigateur fourni. Playwright est présent sans être déclaré dans package.json, donc npm
 * « répare » l'arbre et le met à jour. Mesuré : passé en 1.56.0, il cherche
 * `chromium_headless_shell-1194` quand l'environnement fournit le 1243, et `verify-modale-aria` est
 * tombé de 0 à 1 sur-le-champ. On réaligne donc TOUJOURS le local sur la version de l'installation
 * globale, APRÈS l'installation.
 *
 * Idempotent : relancé, il ne fait que ce qui manque, et il dit ce qu'il a trouvé en place.
 * Lecture seule par défaut ; `--appliquer` agit. Aucun secret, aucun réseau hors registre npm.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, realpathSync, readFileSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/* Le chemin absolu qu'`index.html` emploie pour ses modules partagés. Il n'est pas négociable : c'est
   celui que le site sert, donc la machine doit le présenter, jamais l'inverse. */
export const LIEN_ABSOLU = '/CMCteams';

/* Les paquets dont la chaîne a besoin pour MESURER, par ordre de ce qu'ils débloquent. Les lourds
   (canvas, sharp, puppeteer, ffmpeg) ne sont pas ici : aucun garde de la chaîne ne les a réclamés dans
   les mesures du 2.01, et ils compilent du natif ou téléchargent un second navigateur. On les ajoutera
   le jour où une étape s'arrête dessus, avec sa mesure. */
export const PAQUETS_DE_MESURE = ['js-yaml@^4.1.0', 'axe-core', 'terser'];

/* On LIT le package.json : lancer `node` pour cela ferait résoudre un exécutable par le PATH,
   que rien ne garantit (SonarCloud javascript:S4036), pour un travail que `readFileSync` fait. */
export function versionLue(fichier) {
  if (!existsSync(fichier)) { return null; }
  try {
    const v = JSON.parse(readFileSync(fichier, 'utf8')).version;
    return typeof v === 'string' && v ? v : null;
  } catch (e) {
    /* Un package.json absent, tronqué ou illisible est une installation ABÎMÉE : l'appelant doit la
       traiter comme « pas de version », pas comme une panne à remonter. L'exception n'est donc pas
       propagée — mais elle n'est pas jetée pour autant (SonarCloud javascript:S2486) : PREPARER_MACHINE_TRACE=1
       la fait dire, ce qui est la seule façon de distinguer un fichier absent d'un fichier corrompu.
       Le paramètre s'appelle « e » comme partout ailleurs dans le dépôt (765 occurrences, dont la ligne 82
       de ce fichier) : « erreur » a été refusé par javascript:S7718, qui attend un nom de la convention. */
    if (process.env.PREPARER_MACHINE_TRACE) { console.log('   · version illisible dans ' + fichier + ' : ' + e.message); }
    return null;
  }
}

export function versionGlobaleDePlaywright(racines) {
  for (const r of racines) {
    const v = versionLue(join(r, 'playwright', 'package.json'));
    if (v) { return { version: v, racine: r }; }
  }
  return null;
}

/* npm reste un processus à lancer, mais jamais par son nom : on le prend à côté de l'exécutable de
   Node qui nous fait tourner, et on ne retombe sur le nom que si ce voisin n'existe pas. */
export function cheminNpm(execPath = process.execPath) {
  const voisin = resolve(execPath, '..', process.platform === 'win32' ? 'npm.cmd' : 'npm');
  return existsSync(voisin) ? voisin : 'npm';
}

function installer(paquets, racine = RACINE) {
  execFileSync(cheminNpm(), ['install', '--no-save', '--no-audit', '--no-fund', ...paquets], { cwd: racine, stdio: 'inherit' });
}

export function etatDuLien(lien = LIEN_ABSOLU, racine = RACINE) {
  if (!existsSync(lien)) { return { present: false, juste: false, pourquoi: 'absent' }; }
  try {
    const st = lstatSync(lien);
    const cible = st.isSymbolicLink() ? realpathSync(lien) : lien;
    return { present: true, juste: cible === realpathSync(racine), cible };
  } catch (e) { return { present: true, juste: false, pourquoi: e.code || e.message }; }
}

/* Chaque geste est une fonction à part : elle rend ses lignes et dit s'il reste quelque chose à
   faire. `main` ne fait plus qu'enchaîner et conclure — SonarCloud comptait 23 de complexité
   cognitive pour 15 permis, et il avait raison : trois gestes indépendants tenaient dans un seul bloc. */
export function gesteLien(appliquer, dit) {
  const lien = etatDuLien();
  if (lien.juste) { dit.push(`✅ ${LIEN_ABSOLU} pointe déjà sur ce dépôt`); return 0; }
  if (lien.present) {
    dit.push(`❌ ${LIEN_ABSOLU} existe mais ne pointe PAS sur ce dépôt (${lien.cible || lien.pourquoi})`
      + ' — à régler à la main, on n\'écrase pas le lien d\'un autre');
    return 1;
  }
  if (appliquer) {
    symlinkSync(RACINE, LIEN_ABSOLU);
    dit.push(`✅ ${LIEN_ABSOLU} créé → ${RACINE} (sans lui, ~40 fiches d'absents disparaissent en silence)`);
  } else {
    dit.push(`⏭  ${LIEN_ABSOLU} manque — à créer (ln -s ${RACINE} ${LIEN_ABSOLU})`);
  }
  return 1;
}

export function gestePaquets(appliquer, dit) {
  const noms = PAQUETS_DE_MESURE.map((x) => x.split('@')[0]);
  const manquants = noms.filter((n) => !existsSync(join(RACINE, 'node_modules', n)));
  if (!manquants.length) { dit.push('✅ les paquets de mesure sont installés (' + noms.join(', ') + ')'); return 0; }
  if (appliquer) { installer(PAQUETS_DE_MESURE); dit.push('✅ paquets installés : ' + manquants.join(', ')); }
  else { dit.push('⏭  paquets absents : ' + manquants.join(', ')); }
  return 1;
}

/* TOUJOURS après l'installation : npm met à jour le Playwright qu'il trouve sans le voir déclaré,
   et une version qui ne va pas avec le navigateur fourni fait rougir tous les gardes d'écran. */
export function gestePlaywright(appliquer, dit) {
  const glob = versionGlobaleDePlaywright([
    resolve(process.execPath, '../../lib/node_modules'),
    '/usr/local/lib/node_modules',
    '/usr/lib/node_modules',
  ]);
  const local = versionLue(join(RACINE, 'node_modules', 'playwright', 'package.json'));
  if (!glob) { dit.push('⏭  aucune installation globale de Playwright : rien à réaligner (le chargeur commun le dira de lui-même)'); return 0; }
  if (!local) { dit.push(`✅ aucun Playwright local : le chargeur commun prendra le global (${glob.version})`); return 0; }
  if (local === glob.version) { dit.push(`✅ Playwright local ${local} = global ${glob.version}`); return 0; }
  if (appliquer) {
    installer([`playwright@${glob.version}`, `playwright-core@${glob.version}`]);
    dit.push(`✅ Playwright local ${local} → ${glob.version} (le navigateur fourni ne répond qu'à la version du global)`);
  } else {
    dit.push(`⏭  Playwright local ${local} ≠ global ${glob.version} — à réaligner, sinon les gardes de navigateur rougissent`);
  }
  return 1;
}

function main() {
  const appliquer = process.argv.includes('--appliquer');
  const dit = [];
  const aFaire = gesteLien(appliquer, dit) + gestePaquets(appliquer, dit) + gestePlaywright(appliquer, dit);
  for (const l of dit) { console.log(l); }
  if (!appliquer && aFaire) {
    console.log(`\n${aFaire} point(s) à régler — relancer avec --appliquer`);
    process.exit(1);
  }
  console.log(aFaire ? '\n✅ machine préparée' : '\n✅ machine déjà prête');
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { main(); }
