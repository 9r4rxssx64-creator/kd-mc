/* GARDE — Créa Studio « Marionnette en scène » : le CLIENT (écran + corps de la demande) — Kevin 1.01.2027
 * « choisir les décors etc, tout personnalisé avec max ressemblance ».
 * Mesure (jamais « ça devrait ») :
 *  A. l'écran : le panneau #avScene existe, caché par défaut, avec décor / instrument / tenue / décor libre (60 car.) / ressemblance / refaire ;
 *  B. les clés proposées à l'écran = EXACTEMENT celles du Worker (une clé inconnue serait ignorée : un bouton mort) ;
 *  C. le corps envoyé à /cartoon : les choix ne partent QUE pour « feutrescene », rien de vide, texte libre nettoyé et coupé à 60,
 *     ressemblance seulement si vrai ; les autres looks gardent le corps d'avant (non-régression) ;
 *  D. le câblage : le corps passe par corpsCartoon, le panneau suit le look choisi, il se peint une seule fois.
 * Sabotage (--sabotage) : chaque mutation DOIT faire rougir au moins un contrôle. Ancien code : AVATAR_SCENE_DIR=<dossier>. */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(R, 'tools/crea-studio');
const DIR = process.env.AVATAR_SCENE_DIR || SOURCE;
const WORKER = path.join(R, 'services/kdmc-crea-ai/worker.js');

const MUTATIONS = [
  ['les choix partent pour tous les looks', 'avatar-studio.js', "if (style === 'feutrescene' && S.scene) {", 'if (S.scene) {'],
  ['la ressemblance part même décochée', 'avatar-studio.js', 'if (S.scene.ressemblance === true) c.ressemblance = true;', 'c.ressemblance = S.scene.ressemblance;'],
  ['le texte libre n\'est plus coupé à 60', 'avatar-studio.js', '.trim().slice(0, 60)', '.trim()'],
  ['le corps n\'utilise plus corpsCartoon', 'avatar-studio.js', 'JSON.stringify(corpsCartoon(grand, petit, style))', 'JSON.stringify({ image: grand, image_petite: petit, style: style, avatar: true })'],
  ['le panneau ne suit plus le look', 'avatar-studio.js', "S.look = id; chipOn('avLooks', '.chip', id); majScene();", "S.look = id; chipOn('avLooks', '.chip', id);"],
  ['une clé de décor ne correspond plus au Worker', 'avatar-studio.js', "['plage', '🏖️', 'Plage']", "['plages', '🏖️', 'Plage']"],
  ['le panneau est visible d\'office', 'index.html', '<div id="avScene" class="hidden">', '<div id="avScene">'],
  ['le champ libre n\'est plus limité', 'index.html', 'id="avDecorLibre" maxlength="60"', 'id="avDecorLibre"']
];

function lire(d, f) { return fs.readFileSync(path.join(d, f), 'utf8'); }
function cles(src, nom) { const m = src.match(new RegExp('const ' + nom + ' = \\{([\\s\\S]*?)\\n\\};')); return m ? [...m[1].matchAll(/^\s*([a-z_]+):/gm)].map(x => x[1]) : []; }
function cliUI(src, nom) { const m = src.match(new RegExp('var ' + nom + ' = \\[([\\s\\S]*?)\\];')); return m ? [...m[1].matchAll(/\['([a-z_]+)'/g)].map(x => x[1]) : []; }

function controles(d) {
  const out = []; const ok = (nom, cond, detail) => out.push([nom, !!cond, detail || '']);
  const html = lire(d, 'index.html'); const js = lire(d, 'avatar-studio.js'); const wk = fs.readFileSync(WORKER, 'utf8');
  // A. l'écran
  ok('A1 panneau #avScene caché par défaut', /<div id="avScene" class="hidden">/.test(html));
  for (const id of ['avDecors', 'avInstruments', 'avTenues', 'avDecorLibre', 'avRessemblance', 'avSceneRefaire']) ok('A2 #' + id + ' présent', html.includes('id="' + id + '"'));
  ok('A3 décor libre limité à 60 caractères', /id="avDecorLibre" maxlength="60"/.test(html));
  ok('A4 champ libre ≥ 44 px de haut', /id="avDecorLibre"[^>]*min-height:44px/.test(html));
  // B. clés = Worker
  for (const [ui, w] of [['DECORS_UI', 'DECORS'], ['INSTRUMENTS_UI', 'INSTRUMENTS'], ['TENUES_UI', 'TENUES']]) {
    const a = cliUI(js, ui).sort().join(','), b = cles(wk, w).sort().join(',');
    ok('B ' + ui + ' = clés du Worker', a && a === b, a === b ? '' : 'écran : ' + a + ' | worker : ' + b);
  }
  // C. le corps de la demande
  const m = js.match(/function corpsCartoon\(grand, petit, style\) \{[\s\S]*?\n  \}\n/);
  ok('C0 corpsCartoon trouvée', m);
  if (m) {
    const corps = (scene, style) => vm.runInNewContext('var S = ' + JSON.stringify({ scene }) + '; ' + m[0] + ' corpsCartoon("G", "P", ' + JSON.stringify(style) + ')');
    const plein = { decor: 'plage', instrument: 'batterie', tenue: 'rockstar', decor_libre: '  un   phare breton ', ressemblance: true };
    const a = JSON.parse(JSON.stringify(corps(plein, 'feutrescene')));
    ok('C1 feutrescene porte décor / instrument / tenue', a.decor === 'plage' && a.instrument === 'batterie' && a.tenue === 'rockstar', JSON.stringify(a));
    ok('C2 texte libre nettoyé (espaces)', a.decor_libre === 'un phare breton', a.decor_libre);
    ok('C3 ressemblance vraie part', a.ressemblance === true);
    ok('C4 image / petite / style / avatar gardés', a.image === 'G' && a.image_petite === 'P' && a.style === 'feutrescene' && a.avatar === true);
    const b = JSON.parse(JSON.stringify(corps(plein, 'toon3d')));
    ok('C5 un autre look garde le corps d\'avant', Object.keys(b).sort().join() === 'avatar,image,image_petite,style', Object.keys(b).join());
    const c = JSON.parse(JSON.stringify(corps({ decor: '', instrument: '', tenue: '', decor_libre: '', ressemblance: false }, 'feutrescene')));
    ok('C6 rien choisi : rien d\'envoyé', Object.keys(c).sort().join() === 'avatar,image,image_petite,style', Object.keys(c).join());
    const e = JSON.parse(JSON.stringify(corps({ decor: '', instrument: '', tenue: '', decor_libre: 'x'.repeat(200), ressemblance: 'oui' }, 'feutrescene')));
    ok('C7 texte libre coupé à 60', e.decor_libre && e.decor_libre.length === 60, e.decor_libre && e.decor_libre.length);
    ok('C8 ressemblance seulement si vrai (« oui » refusé)', e.ressemblance === undefined);
  }
  // D. le câblage
  ok('D1 le corps passe par corpsCartoon', js.includes('JSON.stringify(corpsCartoon(grand, petit, style))'));
  ok('D2 le panneau suit le look choisi', js.includes("S.look = id; chipOn('avLooks', '.chip', id); majScene();"));
  ok('D3 le panneau se peint avant les looks', js.includes("peindreScene(); var lo = $('avLooks');"));
  ok('D4 un seul peintre par rangée (__fait)', (js.match(/\.__fait/g) || []).length >= 6);
  ok('D5 « Refaire » relance le look marionnette', js.includes("appliquerLook('feutrescene')"));
  ok('D6 le client n\'écrit aucun réseau de plus (un seul /cartoon)', (js.match(/\/cartoon/g) || []).length === 1, (js.match(/\/cartoon/g) || []).length);
  return out;
}

if (process.argv.includes('--sabotage')) {
  let rouges = 0; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-sabotage-'));
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(tmp, 'm-')); for (const f of ['index.html', 'avatar-studio.js']) fs.copyFileSync(path.join(SOURCE, f), path.join(d, f));
    const src = lire(d, fichier);
    if (!src.includes(avant)) { console.log(`  ❌ mutation « ${nom} » : le texte à saboter n'existe plus (le garde ne protège plus rien)`); continue; }
    fs.writeFileSync(path.join(d, fichier), src.replace(avant, apres));
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, AVATAR_SCENE_DIR: d }, encoding: 'utf8' });
    const fails = (r.stdout.match(/^ {2}❌/gm) || []).length; const rouge = r.status !== 0 && fails > 0; if (rouge) rouges++;
    console.log(`  ${rouge ? '✅' : '❌'} sabotage « ${nom} » → ${fails} contrôle(s) rouge(s)${rouge ? '' : ' (DEVAIT rougir)'}`);
  }
  console.log(`\n=== ${rouges}/${MUTATIONS.length} sabotages détectés ${rouges === MUTATIONS.length ? '— le garde est discriminant' : '— GARDE TROP MOU'}`); process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
for (const [nom, bon, detail] of controles(DIR)) { if (bon) { ok++; console.log(`  ✅ ${nom}`); } else { ko++; console.log(`  ❌ ${nom}${detail ? ' — ' + detail : ''}`); } }
console.log(`\n=== ${ok} OK / ${ko} FAIL ===`); process.exit(ko ? 1 : 0);
