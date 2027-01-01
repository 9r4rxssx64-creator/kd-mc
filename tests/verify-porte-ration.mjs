/* GARDE — la PORTE DE RATION des gros robots (Kevin 15.10.2026 : « Économise le forfait action. Au maximum, trouve des solutions pour ne
   jamais plus être bloqué »). Mesuré : le 12.10 le quota du coffre a été mangé par des robots de 18 à 29 min lancés sans regarder ce qu'il
   restait — et un quota épuisé bloque TOUS les autres robots. Désormais chaque gros robot commence par lire la ration du jour et ne démarre pas
   si elle ne couvre pas son coût (sauf « forcer »). Le script est exécuté POUR DE VRAI avec un faux `gh` ; les 6 workflows sont lus tels quels.
   node tests/verify-porte-ration.mjs      (SABOTAGE=1 : la chaîne privée perd sa porte → la garde doit rougir) */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { mkdtempSync, writeFileSync, mkdirSync, chmodSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d ? '  → ' + String(d).slice(0, 200) : ''}`); };
const SAB = process.env.SABOTAGE === '1';
const dir = mkdtempSync(join(tmpdir(), 'porte-'));
mkdirSync(join(dir, 'bin'));
const jour = new Date().toISOString().slice(0, 10);
const run = (min) => ({ name: 'Chaîne', status: 'completed', conclusion: 'success', run_started_at: `${jour}T00:30:00Z`, created_at: `${jour}T00:30:00Z`, updated_at: new Date(Date.parse(`${jour}T00:30:00Z`) + min * 60000).toISOString() });
const faux = (min) => { writeFileSync(join(dir, 'bin/gh'), `#!/bin/bash\n[ "$GH_MODE" = muet ] && { echo boom >&2; exit 1; }\ncat <<'J'\n${JSON.stringify({ workflow_runs: [run(min)] })}\nJ\n`); chmodSync(join(dir, 'bin/gh'), 0o755); };
const porte = (besoin, extra = {}) => { try { execFileSync('bash', ['tools/ci/porte-ration.sh', String(besoin)], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, PATH: join(dir, 'bin') + ':' + process.env.PATH, GITHUB_REPOSITORY: 'x/y', RATION_JSON: join(dir, 'r.json'), ...extra } }); return 0; } catch (e) { return e.status; } };

faux(50);   /* 50 min mangées, 10 restantes */
ok(porte(30) === 3, '1. 50 min mangées : une chaîne de 30 min NE DÉMARRE PAS (code 3)', porte(30));
ok(porte(10) === 0, '2. 50 min mangées : un robot de 10 min tient dans la ration');
faux(5);
ok(porte(30) === 0, '3. 5 min mangées : la chaîne de 30 min part');
ok(porte(30, { GH_MODE: 'muet' }) === 0, '4. FAIL-OUVERT : si la ration ne peut pas être lue, la porte laisse partir (elle ne bloque jamais à tort)');

/* 1.01.2027 — LA PORTE COMPTAIT LES RUNS DU LENOVO COMME FACTURÉS, ET REFUSAIT TOUT.
   Mesuré ce soir-là : elle appelait l'outil SANS la machine de chaque run, donc les 77 runs passés sur le
   runner de Kevin entraient dans la ration — « 115 min sur 60, MANGÉE » quand la facture du jour était de
   10 min — et le robot de lecture de l'arbre a été refusé (run 53193421410, sortie 3). La leçon 1213 avait
   corrigé l'OUTIL le 26.12 et laissé son appelant principal avec l'ancienne mesure : une surestimation fait
   renoncer au travail gratuit, exactement les jours où l'on n'a rien dépensé.
   Ce faux `gh` répond aux DEUX appels : la liste des runs, puis la facture de chacun (`billable` vide). */
const fauxAvecFacture = (min, gratuit) => {
  writeFileSync(join(dir, 'bin/gh'), `#!/bin/bash\n`
    + `for a in "$@"; do case "$a" in *"/timing"*) echo '{"id":501,"billable":${gratuit ? '[]' : '["UBUNTU"]'}}'; exit 0;; esac; done\n`
    + `cat <<'J'\n${JSON.stringify({ workflow_runs: [{ ...run(min), id: 501 }] })}\nJ\n`);
  chmodSync(join(dir, 'bin/gh'), 0o755);
};
fauxAvecFacture(61, true);
ok(porte(10) === 0, '5. un run de 61 min passé sur une machine à NOUS ne mange pas la ration : le robot suivant part', porte(10));
fauxAvecFacture(61, false);
ok(porte(10) === 3, '6. le même run de 61 min sur une machine GITHUB mange bien la ration : le robot suivant est refusé', porte(10));
/* SABOTAGE DU SCRIPT LUI-MÊME : on lui retire la lecture de la facture et il doit refuser à tort. */
{
  const sabote = join(dir, 'porte-sabotee.sh');
  writeFileSync(sabote, readFileSync('tools/ci/porte-ration.sh', 'utf8').replace(/--timing "\$tim" /g, ''));
  fauxAvecFacture(61, true);
  let code = 0;
  try { execFileSync('bash', [sabote, '10'], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, PATH: join(dir, 'bin') + ':' + process.env.PATH, GITHUB_REPOSITORY: 'x/y', RATION_JSON: join(dir, 'r.json'), RATION_TIMING: join(dir, 't.ndjson') } }); } catch (e) { code = e.status; }
  ok(code === (SAB ? 0 : 3), '7. sans la lecture de la facture, la porte refuse un robot alors que la ration est intacte (le défaut du 1.01)', code);
}

/* les 6 gros robots portent la porte, l'entrée « forcer », le droit de lire les runs, et la porte passe AVANT l'installation des paquets */
/* 25.12.2026 : `arbre-nuage` ne réserve plus un chiffre unique. Mesuré ce jour-là : une écriture ou une lecture
   dure 34 à 66 s, quand la réserve en retenait 4 — à 60 minutes par jour, c'était 15 passages possibles au lieu
   de 60. La réserve suit donc le MODE, comme le `timeout-minutes` du job : 45 pour les originaux, 10 dès qu'un
   navigateur démarre, 1 sinon. Un chiffre FIXE remis ici doit faire rougir ce garde. */
const BESOIN_ARBRE = "${{ inputs.originaux != '' && 45 || (inputs.visuel || inputs.synchro || inputs.visite != '') && 10 || 1 }}";
const ROBOTS = { 'coffre-chaine-privee': 30, 'cmc-runtime-audit': 10, 'arbre-nuage': BESOIN_ARBRE, 'verif-reelle': 15, 'audit-lingua': 10, 'voir-comme-kevin': 8 };
for (const [nom, besoin] of Object.entries(ROBOTS)) {
  let y = readFileSync(`.github/workflows/${nom}.yml`, 'utf8');
  if (SAB && nom === 'coffre-chaine-privee') y = y.replace(/\n\s*- name: Porte de ration[\s\S]*?porte-ration\.sh \d+\n/, '\n');
  /* 27.12.2026 : la reserve d'arbre-nuage arrive par une variable d'environnement (RESERVE), plus
     interpolee dans la commande — sinon `test:workflows-shell` rougit (aucune entree du dispatch dans un
     shell). On accepte donc les DEUX formes, et on exige, pour la forme par environnement, que l'expression
     du mode soit bien celle-la : sans ce second controle on pourrait y mettre n'importe quel chiffre. */
  const parEnv = typeof besoin === 'string' && y.includes('RESERVE: ' + besoin) && y.includes('porte-ration.sh "$RESERVE"');
  const porteAt = parEnv
    ? y.indexOf('bash tools/ci/porte-ration.sh "$RESERVE"')
    : y.indexOf('bash tools/ci/porte-ration.sh ' + besoin);
  const install = y.search(/npm (install|ci)\b/);
  ok(porteAt > 0 && (install < 0 || porteAt < install), `5.${nom} : la porte (${typeof besoin === 'number' ? besoin + ' min' : 'réserve selon le mode'}) existe et passe avant l'installation des paquets`);
  if (nom === 'arbre-nuage') {
    ok(!/porte-ration\.sh \d+\s/.test(y), `5b.${nom} : aucune réserve FIXE : elle suit le mode (1 sans navigateur, 10 avec, 45 pour les originaux)`, (y.match(/porte-ration\.sh[^\n]*/) || [''])[0]);
    /* 5c. Le clone a son propre délai — un checkout bloqué a mangé 11 minutes de la ration le 25.12.
       26.12 : ce délai SUIT LA MACHINE. Chez GitHub il protège des minutes payantes, donc il reste
       court (3) ; sur notre runner les minutes sont gratuites et le PREMIER clone à froid dépasse
       légitimement 3 minutes — il a d'ailleurs tué le premier run du Lenovo (« has timed out after
       3 minutes »). La garde exige donc les deux : un délai propre au clone, et un repli GitHub court. */
    const clone = (y.match(/^\s*timeout-minutes: [^\n]*$/gm) || []).filter((l) => !/inputs\.originaux/.test(l));
    ok(clone.length > 0, `5c.${nom} : le clone a son propre délai (un checkout bloqué a mangé 11 minutes le 25.12)`, clone.join(' | '));
    ok(clone.some((l) => /\|\| 3 \}\}/.test(l) || /timeout-minutes: 3\s*$/.test(l)),
      `5c2.${nom} : chez GitHub le délai du clone reste court (3 min) — c'est la ration payante qu'il protège`, clone.join(' | '));
    ok(clone.some((l) => /vars\.KDMC_RUNNER_ARBRE != '' && [1-9]\d/.test(l)),
      `5c3.${nom} : sur NOTRE machine le clone a plus de temps (minutes gratuites, premier clone long)`, clone.join(' | '));
  }
  ok(/forcer_ration:\s*\n\s*description:[^\n]*\n\s*type: boolean/.test(y) && /if: \$\{\{ !inputs\.forcer_ration \}\}/.test(y), `6.${nom} : l'entrée « forcer_ration » (accord de Kevin) contourne la porte`);
  ok(/actions: read/.test(y), `7.${nom} : le robot a le droit de lire la liste des runs du jour`);
}
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
/* 8. AUCUNE clé en double, NULLE PART, dans AUCUN workflow : une clé dupliquée rend le fichier invalide pour GitHub (PyYAML, plus tolérant, ne le voit pas).
   Mesuré le 15.10 : « forcer » (inputs) puis « actions: read » (permissions) ajoutés en double dans 3 workflows → des runs rouges « workflow file issue » à
   CHAQUE push sur main. La détection lit l'indentation (les blocs `run: |` sont sautés) et compare les clés sœurs sous un même parent. */
export function clesEnDouble(texte) {
  const L = texte.split('\n'), pile = [], doubles = []; let sautJusqua = -1;
  for (let i = 0; i < L.length; i++) {
    let l = L[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
    let ind = l.length - l.trimStart().length;
    if (sautJusqua >= 0) { if (ind > sautJusqua) continue; sautJusqua = -1; }
    if (/^\s*-\s/.test(l)) {   /* nouvel élément de liste : son dictionnaire est NEUF ; ses clés sont alignées après « - » */
      while (pile.length && pile[pile.length - 1].ind > ind) pile.pop();
      const reste = l.trimStart().replace(/^-\s+/, ''); const dec = l.length - reste.length;
      l = ' '.repeat(dec) + reste; ind = dec;
    }
    const m = /^(\s*)([A-Za-z0-9_.\/-]+|"[^"]+"|'[^']+'):(\s|$)/.exec(l); if (!m) continue;
    while (pile.length && pile[pile.length - 1].ind > ind) pile.pop();
    if (!pile.length || pile[pile.length - 1].ind < ind) pile.push({ ind, cles: new Set() });
    const niveau = pile[pile.length - 1]; const cle = m[2];
    if (niveau.cles.has(cle)) doubles.push(cle + ' (ligne ' + (i + 1) + ')'); niveau.cles.add(cle);
    if (/:\s*[|>][+-]?\s*(#.*)?$/.test(l)) sautJusqua = ind;
  }
  return doubles;
}
{
  const dossier = '.github/workflows'; const doubles = [];
  for (const f of readdirSync(dossier).filter((x) => /\.ya?ml$/.test(x))) for (const d of clesEnDouble(readFileSync(join(dossier, f), 'utf8'))) doubles.push(f + ' → ' + d);
  ok(doubles.length === 0, '8. aucune clé en double dans aucun workflow (fichier invalide pour GitHub sinon)', doubles.slice(0, 6).join(' ; '));
  ok(clesEnDouble('on:\n  workflow_dispatch:\n    inputs:\n      a:\n        x: 1\n      a:\n        x: 2\n').length === 1 && clesEnDouble('permissions:\n  actions: read\n\n  actions: read\n  contents: read\n').length === 1, '9. le détecteur voit les doublons (inputs ET permissions) et ne crie pas sur un fichier sain');
  ok(clesEnDouble('jobs:\n  a:\n    steps:\n      - run: |\n          x: 1\n          x: 2\n      - name: z\n').length === 0, '10. et il saute le contenu des blocs `run: |`');
}
console.log(`\n${fail ? '❌' : '✅'} porte-ration : ${pass}/${pass + fail}`); process.exit(fail ? 1 : 0);
