// Prouve que les gardes de la section « Prévu / réel » sont DISCRIMINANTS (règle : tout garde est rouge sans le correctif).
//  - la logique faussée (« non pris » compté « pris ») doit faire échouer tests/conges-prevus.test.mjs
//  - le fichier de données refusé doit faire échouer tests/verify-conges-prevus.mjs (onglet qui ne charge plus)
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
const d = dirname(fileURLToPath(import.meta.url));
let mal = 0;
for (const [f, motif, lib] of [
  ['conges-prevus.test.mjs', /✗ prévu 1-15 sans aucun CP → NON PRIS/, 'logique faussée'],
  ['verify-conges-prevus.mjs', /✗ l'onglet « 📝 Prévu \/ réel » charge ses données/, 'données refusées']]) {
  const r = spawnSync('node', [resolve(d, f)], { env: { ...process.env, SABOTAGE: '1' }, encoding: 'utf8' });
  const rouge = r.status === 1 && motif.test(r.stdout);
  console.log((rouge ? '✓ ' : '✗ ') + lib + ' → ' + f + (rouge ? ' est ROUGE (discriminant)' : ' reste vert ou rouge pour une autre raison\n' + r.stdout.slice(-400)));
  if (!rouge) mal++;
}
process.exit(mal ? 1 : 0);
