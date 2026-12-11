// Prouve que les gardes « light = admin de CMCteams » sont DISCRIMINANTS (règle : tout garde est rouge sans le correctif).
//  - une entrée du panneau CMCteams sans ligne dans la light doit faire échouer le garde de parité
//  - un module admin de la light qui ne se charge pas doit faire échouer le test d'écran (vrai navigateur 375 px)
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
const d = dirname(fileURLToPath(import.meta.url));
let mal = 0;
for (const [f, motif, lib] of [
  ['verify-light-admin-parite.mjs', /ENTRÉE DE CMCteams SANS LIGNE DANS LA LIGHT/, 'une entrée oubliée'],
  ['verify-light-admin-ecran.mjs', /le bouton « 🛠 Panneau admin » est visible/, 'module admin non chargé']]) {
  const r = spawnSync('node', [resolve(d, f)], { env: { ...process.env, SABOTAGE: '1' }, encoding: 'utf8', cwd: resolve(d, '..') });
  const sortie = r.stdout + r.stderr; const rouge = r.status === 1 && motif.test(sortie);
  console.log((rouge ? '✓ ' : '✗ ') + lib + ' → ' + f + (rouge ? ' est ROUGE (discriminant)' : ' reste vert ou rouge pour une autre raison\n' + sortie.slice(-400)));
  if (!rouge) mal++;
}
process.exit(mal ? 1 : 0);
