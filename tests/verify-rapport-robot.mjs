#!/usr/bin/env node
/* LE RAPPORT D'UN ROBOT NE PERD PLUS LES TROIS QUARTS DE SON VERDICT (30.12.2026, leçon 1285)
   ==========================================================================================
   CE QUI EST MESURÉ ICI. GitHub ne garde que DIX annotations « notice » par pas et jette les
   suivantes sans rien dire. Mesuré sur le run 52828548655 de `arbre-nuage.yml` : **42 notices
   émises, 11 gardées** — et comme l'outil d'audit imprime son détail avant sa synthèse, ce sont
   les lignes de VERDICT qui tombaient, le second verdict compris (« toute personne nommée par une
   ligne fermée a sa fiche »), que je n'ai vu qu'en lisant le journal brut du robot.
   C'est la leçon 1273 d'un cran plus loin : elle avait corrigé un FILTRE trop étroit qui jetait des
   lignes calculées ; ici le filtre est juste, et c'est le PLAFOND qui mange le verdict.

   `SABOTAGE=1` remet la version d'avant — un `grep | head | while echo ::notice::` nu, sans résumé
   de job ni tri — et les contrôles rougissent point par point. Comme pour `verify-relire-acte`, le
   défaut est fabriqué ICI, jamais relu depuis `origin/main` : un sabotage qui compare à une
   référence git mouvante se vide le jour de la fusion (leçon 1284). */
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const SAB = process.env.SABOTAGE === '1';
let ko = 0;
const ok = (n, c, d = '') => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (d ? ' — ' + d : '')); if (!c) ko++; };
const SCRIPT = 'tools/ci/rapport-robot.sh';

/* La version d'avant, écrite ici même : elle émet tout en annotations, dans l'ordre du fichier. */
const AVANT = `#!/usr/bin/env bash
set -u
LOG="$1"; MOTIF="$2"; MAX="\${3:-70}"
{ grep -E "$MOTIF" "$LOG" || true; } | head -"$MAX" | while IFS= read -r L; do echo "::notice::arbre ▸ $L"; done
`;

const base = mkdtempSync(join(tmpdir(), 'rapport-robot-'));
let outil = SCRIPT;
if (SAB) {
  outil = join(base, 'avant.sh');
  writeFileSync(outil, AVANT);
  ok('la version d\'avant est fabriquée ici, pas relue dans git', existsSync(outil));
}

/* Le rapport type de l'audit : cinq lignes de détail AVANT six lignes de verdict — l'ordre réel qui
   faisait tomber le verdict. */
const RAPPORT = [
  '  • ligne 704 · revel_honorepascal · 2 source(s) → 🔍 2E 564',
  '  • ligne 677 · paravy_charles_1821 · 12 source(s) → 🔍 4E 254',
  '  • ligne 621 · vuillermet_jean · 23 source(s) → ❓ 4E 2617',
  '  • ligne 727 · vuillermet_jeanclaude · 14 source(s) → 📋 4E 249',
  '  • ligne 513 · dejean_joseph_pere · 15 source(s) → ❓ 5MI 129',
  'du bruit qui ne doit pas passer le filtre',
  '🏷 4 visent une étiquette de travail',
  '📊 dont 📜 0 acte(s) LU(S) non rattaché(s)',
  '⚠️ 34 ligne(s) citent 73 cote(s) qu\'aucune fiche ne porte',
  '📖 605 ligne(s) fermée(s) lues',
  '📤 arbre exporté : 1189 fiches',
  '✅ toute personne nommée par une ligne fermée a sa fiche',
].join('\n') + '\n';
const MOTIF = '^(📖|📤|📊|👻|⚠️|🔴|🟠|🏷|✅|❌|  •|  …|REFUSÉ|INCHANGÉ)';

const lancer = (log, motif = MOTIF, max = '8', priorite = null, resume = null) => {
  const env = { ...process.env };
  delete env.GITHUB_STEP_SUMMARY;
  if (resume) env.GITHUB_STEP_SUMMARY = resume;
  const args = [outil, log, motif, max];
  if (priorite) args.push(priorite);
  try {
    const out = execFileSync('bash', args, { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, lignes: out.split('\n').filter((l) => l.startsWith('::notice::')) };
  } catch (e) {
    return { code: e.status, lignes: String(e.stdout || '').split('\n').filter((l) => l.startsWith('::notice::')) };
  }
};

const log = join(base, 'audit.log');
writeFileSync(log, RAPPORT);

{
  const r = lancer(log);
  const verdicts = r.lignes.filter((l) => /🏷|📊|⚠️|📖|📤|✅/.test(l)).length;
  ok('les six lignes de verdict passent, même quand le détail vient avant elles',
    verdicts === 6, verdicts + '/6 — ' + r.lignes.length + ' annotation(s)');
  ok('jamais plus de dix annotations, le plafond que GitHub garde',
    r.lignes.length <= 10, r.lignes.length + ' émise(s)');
  ok('le bruit qui ne passe pas le filtre reste dehors',
    !r.lignes.some((l) => /du bruit/.test(l)));
  ok('ce qui ne tient pas est DIT, avec son nombre',
    r.lignes.some((l) => /et 3 ligne\(s\) de plus/.test(l)), r.lignes[r.lignes.length - 1] || '(rien)');
}

{
  const resume = join(base, 'resume.md');
  const r = lancer(log, MOTIF, '8', null, resume);
  const texte = existsSync(resume) ? readFileSync(resume, 'utf8') : '';
  const toutes = ['🏷 4', '📊 dont', '⚠️ 34', '📖 605', '📤 arbre', '✅ toute', 'ligne 704', 'ligne 513'];
  const manquantes = toutes.filter((t) => !texte.includes(t));
  ok('le rapport ENTIER atterrit dans le résumé du job, où rien n\'est jeté',
    manquantes.length === 0 && /11 ligne\(s\)/.test(texte),
    manquantes.length ? 'manque : ' + manquantes.join(', ') : texte.length + ' caractères');
  ok('et le dépassement renvoie le lecteur vers ce résumé',
    r.lignes.some((l) => /résumé du job/.test(l)));
}

{
  /* Le pas d'application imprime son résumé ET son détail avec des emojis : l'indentation ne suffit
     pas à les distinguer, d'où le 4ᵉ argument. */
  const log2 = join(base, 'appli.log');
  writeFileSync(log2, '🔍 detail A\n☁️ Nuage AVANT : 1189 fiche(s)\n🔎 detail B\n✍️ 1 fiche écrite\n🌐 detail C\n✅ conformes\n');
  const r = lancer(log2, '^(☁️|✍️|✅|🔍|🔎|🌐)', '3', '^(☁️|✍️|✅)');
  const troisPremieres = r.lignes.slice(0, 3).join(' ');
  ok('un motif de priorité fait passer le résumé avant le détail, emojis des deux côtés',
    /Nuage AVANT/.test(troisPremieres) && /1 fiche écrite/.test(troisPremieres) && /conformes/.test(troisPremieres)
    && !/detail/.test(troisPremieres), troisPremieres.slice(0, 70));
}

{
  const r = lancer(join(base, 'jamais-ecrit.log'));
  ok('un journal absent ne fait pas échouer le pas, et le dit',
    r.code === 0 && r.lignes.length === 1 && /n'existe pas/.test(r.lignes[0]), 'sortie ' + r.code);
}

{
  const vide = join(base, 'vide.log');
  writeFileSync(vide, 'rien de tout cela ne commence par un marqueur\n');
  const r = lancer(vide);
  ok('un rapport sans ligne de verdict le dit, au lieu de se taire',
    r.code === 0 && r.lignes.length === 1 && /aucune ligne de verdict/.test(r.lignes[0]), 'sortie ' + r.code);
}

{
  /* Règle de Kevin : rien de ce qui vient de l'extérieur ne s'imprime brut dans le journal d'un robot
     (leçon 1253). Un nom de fichier vient du disque : il ne doit pas fabriquer de fausse annotation. */
  const piege = join(base, 'acte\n::error::fausse ligne.log');
  const r = lancer(piege);
  const fausses = r.lignes.filter((l) => l.includes('::error::')).length
    + String(r.lignes.join('\n')).split('\n').filter((l) => l.startsWith('::error::')).length;
  ok('un nom de fichier du disque ne peut pas fabriquer de fausse annotation',
    fausses === 0 && r.code === 0, fausses + ' fausse(s) ligne(s)');
}

{
  /* Reproche FONDÉ de la relecture gratuite du 30.12 : `grep` sort en 2 sur un motif invalide, et
     `|| true` le masquait — le rapport devenait vide en silence, ce que la leçon 1250 interdit. */
  const r = lancer(log, '^(', '8');
  const dit = r.lignes.length === 0;
  ok('un motif refusé par grep est DIT et fait échouer le pas, au lieu d\'un rapport vide',
    r.code === 2 && dit, 'sortie ' + r.code);
}

{
  /* Second reproche fondé : un motif qui commence par un tiret était pris pour une option de grep. */
  const log3 = join(base, 'tiret.log');
  writeFileSync(log3, '-x une ligne de détail\n📖 un verdict\n');
  const r = lancer(log3, '^(📖|-x)', '8');
  ok('un motif qui commence par un tiret n\'est pas pris pour une option de grep',
    r.code === 0 && r.lignes.length === 2, 'sortie ' + r.code + ', ' + r.lignes.length + ' ligne(s)');
}

try { rmSync(base, { recursive: true }); } catch { /* le dossier temporaire partira avec la machine */ }
console.log(ko ? `\n${ko} échec(s)` : '\nrapport des robots : tout est conforme');
process.exit(ko ? 1 : 0);
