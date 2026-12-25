#!/usr/bin/env node
/* Le LOGO de l'arbre dit ce que l'application EST (Kevin 25.12.2026 : « Mets un logo plus explicite »).
   Avant : un carré bleu nuit avec l'emoji 🌳 dans le manifeste, et un arbre vert tout simple sur l'iPhone —
   un arbre, oui, mais rien qui dise « arbre GÉNÉALOGIQUE de la famille ». Maintenant : trois générations de
   médaillons reliés (trois grands-parents, deux parents, un enfant cerclé d'or) dans le feuillage.
   Ce contrôle vérifie ce qui se voit, pas le goût : le dessin porte bien des personnes reliées, il est
   original (aucune image d'un tiers), et l'icône de l'iPhone est une vraie image carrée de 180 px.
   Rouge sur la version d'avant : ARBRE_DIR=<ancien arbre> node tests/arbre-logo.test.mjs */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = process.env.ARBRE_DIR || join(import.meta.dirname, '..', 'arbre');
let n = 0, ko = 0;
const ok = (c, l, d) => { n++; if (!c) { ko++; } console.log((c ? '  ✅ ' : '  ❌ ') + l + (!c && d ? ' — ' + d : '')); };

const svg = readFileSync(join(DIR, 'icon.svg'), 'utf8');
const cercles = (svg.match(/<circle/g) || []).length;
const chemins = (svg.match(/<path/g) || []).length;

ok(!/<text/.test(svg) && !/emoji|🌳/.test(svg), "le logo est DESSINÉ, pas un emoji posé dans un carré", svg.slice(0, 80));
ok(cercles >= 10, `il porte des médaillons de personnes (${cercles} cercles : les visages et les épaules)`, String(cercles));
ok(chemins >= 4, `il porte un tronc et les traits qui relient les générations (${chemins} tracés)`, String(chemins));
ok(/stroke-linecap|stroke-width/.test(svg) && /M136 170h240|h\d{3}/.test(svg), 'les générations sont RELIÉES entre elles (traits horizontaux et verticaux)', 'aucun trait de liaison');
ok(/#d4a521/i.test(svg), "l'enfant du bas est cerclé d'or, comme la personne choisie dans l'application");
ok(/aria-label=/.test(svg) && /généalogique/i.test(svg), 'le dessin se nomme pour les lecteurs d\'écran (aria-label)');
ok(!/xlink:href|<image/.test(svg), "aucune image d'un tiers n'est incrustée : le dessin est original");
ok(/viewBox="0 0 512 512"/.test(svg), 'le dessin est carré, 512 × 512');

const png = readFileSync(join(DIR, 'apple-touch-icon.png'));
const large = png.readUInt32BE(16), haut = png.readUInt32BE(20);
ok(png.slice(1, 4).toString() === 'PNG', "l'icône de l'iPhone est bien une image PNG");
ok(large === 180 && haut === 180, `elle fait 180 × 180 (${large} × ${haut})`);
ok(statSync(join(DIR, 'apple-touch-icon.png')).size > 6000, "elle porte un vrai dessin, pas un aplat (poids > 6 Ko)", String(statSync(join(DIR, 'apple-touch-icon.png')).size));

const man = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8'));
ok((man.icons || []).some((i) => i.src === 'icon.svg'), 'le manifeste sert ce logo');
ok(/généalogique/i.test(man.name || ''), "le nom de l'application dit « généalogique »", man.name);

console.log(`\n${ko ? '❌' : '✅'} logo de l'arbre : ${n - ko}/${n}`);
process.exit(ko ? 1 : 0);
