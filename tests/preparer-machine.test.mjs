/* Garde de tools/ci/preparer-machine.mjs (2.01.2027, leçon 1329).
 *
 * Ce que ce garde protège, et pourquoi chaque contrôle existe :
 *  · le chemin `/CMCteams` n'est pas un réglage mais ce qu'`index.html` emploie : s'il change ici sans
 *    changer là-bas, ~40 fiches d'absents disparaissent en silence ;
 *  · `js-yaml` doit rester dans les paquets de mesure : son absence a planté `verify-staging-worker` et
 *    emporté 852 étapes de `test:ci` ;
 *  · les paquets LOURDS (canvas, sharp, puppeteer, ffmpeg) doivent rester DEHORS tant qu'aucune étape ne
 *    s'arrête dessus : ils compilent du natif ou téléchargent un second navigateur ;
 *  · un lien qui pointe ailleurs ne doit JAMAIS être déclaré juste, sinon l'outil écraserait le lien d'un
 *    autre ou laisserait passer une machine mal montée ;
 *  · une installation de Playwright ABÎMÉE ne doit pas passer pour une version (leçon du 1.01 : un module
 *    cassé n'est pas un module absent).
 *
 * `SABOTAGE=1` remet la version d'avant des deux fonctions mesurées ici : le garde doit ROUGIR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as OUTIL from '../tools/ci/preparer-machine.mjs';

const SABOTE = process.env.SABOTAGE === '1';
/* L'outil d'avant ce chantier n'existait pas : le sabotage rejoue ce que faisaient les trois gestes à la
   main — on regardait si le lien EXISTE, sans vérifier où il pointe, et on prenait la première version
   trouvée sans vérifier qu'elle se lit. C'est exactement ce que ces contrôles doivent refuser. */
const etatDuLien = SABOTE
  ? (lien) => ({ present: true, juste: true })
  : OUTIL.etatDuLien;
const versionGlobaleDePlaywright = SABOTE
  ? (racines) => ({ version: '0.0.0', racine: racines[0] })
  : OUTIL.versionGlobaleDePlaywright;

const bac = () => mkdtempSync(join(tmpdir(), 'prepmach-'));

test('le chemin des modules partagés est celui qu\'index.html emploie, jamais un autre', () => {
  assert.equal(OUTIL.LIEN_ABSOLU, '/CMCteams',
    'changer ce chemin sans changer index.html fait disparaître ~40 fiches d\'absents en silence');
});

test('js-yaml reste dans les paquets de mesure : son absence a emporté 852 étapes', () => {
  const noms = OUTIL.PAQUETS_DE_MESURE.map((p) => p.split('@')[0]);
  assert.ok(noms.includes('js-yaml'), 'js-yaml manquant : verify-staging-worker replanterait');
  assert.ok(noms.includes('axe-core'), 'axe-core manquant : les gardes d\'accessibilité ne mesureraient pas');
});

test('les paquets lourds restent dehors tant qu\'aucune étape ne s\'arrête dessus', () => {
  const noms = OUTIL.PAQUETS_DE_MESURE.map((p) => p.split('@')[0]);
  for (const lourd of ['canvas', 'sharp', 'puppeteer', 'fluent-ffmpeg', '@ffmpeg-installer/ffmpeg']) {
    assert.ok(!noms.includes(lourd),
      lourd + ' compile du natif ou télécharge un second navigateur : il n\'entre ici qu\'avec la mesure d\'une étape qui s\'arrête dessus');
  }
});

test('playwright n\'est JAMAIS dans les paquets à installer : npm écraserait la version du navigateur fourni', () => {
  const noms = OUTIL.PAQUETS_DE_MESURE.map((p) => p.split('@')[0]);
  assert.ok(!noms.includes('playwright') && !noms.includes('playwright-core'),
    'installer playwright ici le désalignerait du navigateur de l\'environnement — il se réaligne APRÈS, sur la version du global');
});

test('un lien absent est dit absent', () => {
  const d = bac();
  try { assert.deepEqual(etatDuLien(join(d, 'pas-la'), d).present, false); } finally { rmSync(d, { recursive: true, force: true }); }
});

test('un lien qui pointe AILLEURS n\'est jamais déclaré juste', () => {
  const d = bac();
  try {
    const vrai = join(d, 'depot'); const autre = join(d, 'autre'); const lien = join(d, 'lien');
    mkdirSync(vrai); mkdirSync(autre); symlinkSync(autre, lien);
    const r = etatDuLien(lien, vrai);
    assert.equal(r.present, true, 'le lien existe');
    assert.equal(r.juste, false, 'il pointe ailleurs : l\'outil ne doit pas l\'écraser ni le croire bon');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('un lien qui pointe sur le dépôt est déclaré juste', () => {
  const d = bac();
  try {
    const vrai = join(d, 'depot'); const lien = join(d, 'lien');
    mkdirSync(vrai); symlinkSync(vrai, lien);
    assert.equal(etatDuLien(lien, vrai).juste, true);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('une installation de Playwright ABÎMÉE ne passe pas pour une version', () => {
  const d = bac();
  try {
    mkdirSync(join(d, 'playwright'), { recursive: true });
    writeFileSync(join(d, 'playwright', 'package.json'), '{ ceci n\'est pas du JSON');
    assert.equal(versionGlobaleDePlaywright([d]), null,
      'un package.json illisible est une installation abîmée, pas une version');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('la version globale est lue là où elle est, et la racine est rendue', () => {
  const d = bac();
  try {
    mkdirSync(join(d, 'playwright'), { recursive: true });
    writeFileSync(join(d, 'playwright', 'package.json'), JSON.stringify({ name: 'playwright', version: '1.63.0' }));
    const r = versionGlobaleDePlaywright(['/rien/du/tout', d]);
    assert.equal(r.version, '1.63.0');
    assert.equal(r.racine, d, 'la racine sert à dire OÙ la version a été lue');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('npm se prend à côté de l\'exécutable de Node, jamais par le seul nom quand le voisin existe', () => {
  const d = bac();
  try {
    const faux = join(d, process.platform === 'win32' ? 'npm.cmd' : 'npm');
    writeFileSync(faux, '');
    assert.equal(OUTIL.cheminNpm(join(d, 'node')), faux,
      'un exécutable résolu par le PATH n\'est pas un chemin fixe (SonarCloud javascript:S4036)');
    assert.equal(OUTIL.cheminNpm(join(d, 'sans-voisin', 'node')), 'npm',
      'sans voisin on retombe sur le nom, mais on ne rend jamais un chemin vide');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('versionLue rend null sur un fichier absent, illisible ou sans version', () => {
  const d = bac();
  try {
    assert.equal(OUTIL.versionLue(join(d, 'pas-la.json')), null, 'absent');
    const casse = join(d, 'casse.json'); writeFileSync(casse, '{ pas du JSON');
    assert.equal(OUTIL.versionLue(casse), null, 'illisible');
    const vide = join(d, 'vide.json'); writeFileSync(vide, JSON.stringify({ name: 'x' }));
    assert.equal(OUTIL.versionLue(vide), null, 'sans version');
    const bon = join(d, 'bon.json'); writeFileSync(bon, JSON.stringify({ version: '1.63.0' }));
    assert.equal(OUTIL.versionLue(bon), '1.63.0');
  } finally { rmSync(d, { recursive: true, force: true }); }
});
