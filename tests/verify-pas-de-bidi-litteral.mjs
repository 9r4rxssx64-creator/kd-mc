// Garde « cliquet » : un caractère de direction du texte (U+200B-200F, U+202A-202E, U+2066-2069)
// ne s'écrit JAMAIS en clair dans un fichier de code : on l'écrit en séquence \uXXXX
// (Sonar « bidirectional character », 30.11.2026, mini-chat).
// Les fichiers d'autres branches qui en contenaient déjà sont listés dans tests/bidi-litteral-baseline.json :
// la liste ne peut que RÉTRÉCIR (un fichier corrigé en sort), jamais grandir.
// SABOTAGE=1 : un fichier de code hors liste « contient » un caractère en clair → doit être rouge.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BIDI = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/;
const liste = JSON.parse(readFileSync(new URL('./bidi-litteral-baseline.json', import.meta.url), 'utf8'));
// Une entrée qui finit par « / » est un dossier de FICHIERS GÉNÉRÉS (bundles Apex AI, noms à empreinte qui changent à chaque build) :
// tout ce qui est dessous est toléré, la source (apex-ai/v13) reste listée fichier par fichier.
const dossiers = liste.filter(e => e.endsWith('/'));
const base = new Set(liste.filter(e => !e.endsWith('/')));
const toleré = f => base.has(f) || dossiers.some(d => f.startsWith(d));
const fichiers = execSync("git ls-files '*.js' '*.mjs' '*.cjs' '*.ts'", { encoding: 'utf8', maxBuffer: 64e6 })
  .split('\n').filter(Boolean);
const nouveaux = [];
const corriges = [];
for (const f of fichiers) {
  let s; try { s = readFileSync(f, 'utf8'); } catch { continue; }
  const a = BIDI.test(s);
  if (a && !toleré(f)) nouveaux.push(f);
  if (!a && base.has(f)) corriges.push(f);
}
if (process.env.SABOTAGE === '1') nouveaux.push('(sabotage) fichier-hors-liste.js');
if (nouveaux.length) {
  console.error('✗ caractère de direction en clair (hors liste) dans : ' + nouveaux.join(', ') + ' — l\'écrire en \\uXXXX');
  process.exit(1);
}
if (corriges.length) {
  console.error('✗ ces fichiers sont corrigés : les retirer de tests/bidi-litteral-baseline.json (la liste ne fait que rétrécir) : ' + corriges.join(', '));
  process.exit(1);
}
console.log(`✓ pas-de-bidi : ${fichiers.length} fichiers de code, ${base.size} anciens fichiers + ${dossiers.length} dossier(s) généré(s) (liste figée), 0 nouveau`);
