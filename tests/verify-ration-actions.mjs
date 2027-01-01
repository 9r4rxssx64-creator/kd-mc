/* GARDE — la ration des minutes Actions se lit avant de lancer un robot (Kevin 13.10.2026 : « Prévient toutes tes branches de privilégier le gratuit. Même pour les actions »)
   node tests/verify-ration-actions.mjs      (SABOTAGE=1 : un run refusé par le budget est compté comme du vrai temps → la garde doit rougir)
   La fonction est exécutée pour de vrai sur des runs fictifs (jamais l'API) : minutes bord à bord, jour UTC, refusés à 0, verdicts, top des gourmands. */
import { ration, texte, peutDepenser, idsGratuits, idsGratuitsParFacture, lireTimings, lireRuns, RATION_MIN_PAR_JOUR, MORT_NE_COUTE_RIEN_S } from '../tools/ci/ration-actions.mjs';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SAB = process.env.SABOTAGE === '1';
let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d ? '  → ' + d : ''}`); };
const J = '2026-10-13';
const run = (nom, debut, secondes, o = {}) => ({ name: nom, status: 'completed', conclusion: 'success', run_started_at: `${J}T${debut}Z`, created_at: `${J}T${debut}Z`, updated_at: new Date(Date.parse(`${J}T${debut}Z`) + secondes * 1000).toISOString(), ...o });
const MORT = (debut) => run('Coffre → public', debut, SAB ? 600 : 5);

ok(RATION_MIN_PAR_JOUR === 60 && MORT_NE_COUTE_RIEN_S === 15, '1. ration du jour = 60 min (la règle du 13.10), un refus du budget (< 15 s) ne coûte rien');
let r = ration([run('Chaîne privée', '19:00:00', 17 * 60), run('Audit runtime', '19:20:00', 10 * 60)], J);
ok(r.minutes === 27 && r.reste === 33 && r.verdict === 'vert', '2. 17 + 10 min = 27 min, 33 restantes, vert', JSON.stringify(r));
r = ration([run('Chaîne privée', '19:00:00', 17 * 60), run('Audit runtime', '19:20:00', 10 * 60), run('Autre', '20:00:00', 5 * 60)], J);
ok(r.minutes === 32 && r.verdict === 'orange', '3. plus de la moitié mangée → orange (regroupe)', JSON.stringify(r));
r = ration([run('Chaîne privée', '19:00:00', 50 * 60), run('Audit runtime', '19:55:00', 12 * 60)], J);
ok(r.minutes === 62 && r.reste === 0 && r.verdict === 'rouge', '4. 62 min ≥ 60 → rouge, 0 restante', JSON.stringify(r));
r = ration([MORT('10:00:00'), MORT('10:05:00'), MORT('10:10:00'), run('Chaîne privée', '19:00:00', 600)], J);
ok(r.minutes === 10 && r.ignores === 3 && r.verdict === 'vert', '5. trois runs refusés par le budget (5 s) ne comptent pas : 10 min', JSON.stringify(r));
r = ration([run('Hier', '23:59:00', 3000, { run_started_at: '2026-10-12T23:59:00Z', created_at: '2026-10-12T23:59:00Z' }), run('Aujourd\'hui', '00:30:00', 120)], J);
ok(r.minutes === 2 && r.comptes === 1, '6. seul le jour UTC demandé compte (un run d\'hier est ignoré)', JSON.stringify(r));
r = ration({ workflow_runs: [run('A', '08:00:00', 600), run('B', '09:00:00', 1800), run('A', '10:00:00', 600)] }, J);
ok(r.top[0].nom === 'B' && r.top[0].minutes === 30 && r.top[1].nom === 'A' && r.top[1].minutes === 20, '7. les plus gourmands, du plus coûteux au moins coûteux (le format de l\'API est accepté tel quel)', JSON.stringify(r.top));
ok(/🔴.*MANGÉE.*AUCUN/.test(texte(ration([run('X', '01:00:00', 4000)], J))) && /🟢/.test(texte(ration([], J))), '8. le texte dit clairement quoi faire (rouge : n\'en lance aucun ; vert : il reste de la ration)');
const dossier = mkdtempSync(join(tmpdir(), 'ration-')); const f = join(dossier, 'runs.json');
writeFileSync(f, JSON.stringify({ workflow_runs: [run('Chaîne privée', '19:00:00', 61 * 60)] }));
let code = 0; try { execFileSync(process.execPath, ['tools/ci/ration-actions.mjs', '--runs', f, '--jour', J], { stdio: 'pipe' }); } catch (e) { code = e.status; }
ok(code === 3, '9. en ligne de commande, la ration mangée sort avec le code 3 (une suite de commandes s\'arrête toute seule)', String(code));
/* 10-13. LA PORTE DES GROS ROBOTS (--besoin) : un robot de N min ne part que s'il en reste N */
{
  const u = ration([run('Chaîne privée', '19:00:00', 40 * 60)], J);                       /* 40 min mangées, 20 restantes */
  ok(peutDepenser(u, 20) === (SAB ? false : true) && peutDepenser(u, 21) === false, '10. 40 min mangées : un robot de 20 min part, un de 21 min est refusé', JSON.stringify(u));
  ok(peutDepenser(ration([], J), 60) === true && peutDepenser(ration([], J), 61) === false, '11. ration neuve : 60 min tiennent, 61 non');
  const ec = (besoin, mangees) => { const g = join(dossier, 'b.json'); writeFileSync(g, JSON.stringify({ workflow_runs: mangees ? [run('X', '01:00:00', mangees * 60)] : [] })); try { execFileSync(process.execPath, ['tools/ci/ration-actions.mjs', '--runs', g, '--jour', J, '--besoin', String(besoin)], { stdio: 'pipe' }); return 0; } catch (e) { return e.status; } };
  ok(ec(27, 30) === 0 && ec(27, 40) === 3, '12. en ligne de commande : 27 min tiennent avec 30 mangées, refusés avec 40 mangées (code 3)', ec(27, 30) + ' / ' + ec(27, 40));
  ok(ec(0, 59) === 0 && ec(1, 60) === 3, '13. besoin 0 passe toujours tant que la ration n\'est pas dépassée ; 1 min de plus quand tout est mangé est refusé');
}
/* 14-15. CHAQUE RUN EST FACTURÉ À LA MINUTE ENTAMÉE (25.12.2026) : GitHub n'additionne pas les secondes de
   la journée, il arrondit job par job. Mesuré ce jour-là sur le coffre : 50 runs de 24 à 602 s, somme
   2 487 s — l'ancien calcul annonçait 42 min là où la facture en porte ~70. Une sous-estimation fait
   lancer des robots en croyant qu'il reste de la place. */
{
  const dix = Array.from({ length: 10 }, (_, i) => run('Arbre', String(8 + i).padStart(2, '0') + ':00:00', 30));
  const d = ration(dix, J);
  ok(d.minutes === 10 && d.top[0].minutes === 10, '14. dix runs de 30 s coûtent 10 minutes, pas 5 : chaque run est arrondi à la minute entamée', JSON.stringify(d));
  const m = ration([run('A', '08:00:00', 61), run('A', '09:00:00', 61)], J);
  ok(m.minutes === 4, '15. deux runs de 61 s coûtent 4 minutes (2 + 2), pas 3', JSON.stringify(m));
}
/* 16-20. UN RUN SUR LA MACHINE DE KEVIN NE COÛTE RIEN (26.12.2026). Mesuré ce matin-là : l'outil annonçait
   « 16 min consommées sur 60 » alors que les QUATRE runs de l'arbre avaient tous tourné sur `lenovo-kdmc`
   (vérifié par /actions/runs/<id>/jobs : machine=lenovo-kdmc, labels=kdmc-lenovo). Une SURESTIMATION fait
   renoncer à du travail gratuit — ici l'écriture de l'arbre, qui attendait depuis la veille. */
{
  const L = (nom, debut, secondes, id) => run(nom, debut, secondes, { id });
  const quatre = [L('Arbre', '00:11:00', 170, 101), L('Arbre', '00:20:00', 379, 102), L('Arbre', '00:27:00', 56, 103), L('Chaîne privée', '01:00:00', 600, 104)];
  const libres = idsGratuits([{ id: 101, labels: ['kdmc-lenovo'] }, { id: 102, labels: ['kdmc-lenovo'] }, { id: 103, labels: ['self-hosted', 'Linux'] }]);
  ok(libres.size === 3 && libres.has('101') && libres.has('103'), '16. `idsGratuits` reconnaît une machine à nous par son étiquette (kdmc-… ou self-hosted)', JSON.stringify([...libres]));
  const g = ration(quatre, J, RATION_MIN_PAR_JOUR, libres);
  ok(g.minutes === 10 && g.gratuits === 3 && g.minutesGratuites === 11 && g.comptes === 1,
    '17. trois runs sur le Lenovo (11 min de travail réel) sortent de la ration : 10 min facturées, pas 21', JSON.stringify(g));
  ok(g.top.length === 1 && g.top[0].nom === 'Chaîne privée', '18. un run gratuit ne figure pas parmi les gourmands de la ration', JSON.stringify(g.top));
  ok(/machine à nous/.test(texte(g)) && /11 min de travail réel/.test(texte(g)), '19. le texte dit combien de travail a été fait gratuitement');
  /* sans la liste des jobs, on reste PRUDENT : tout est compté (c'est l'état d'avant le 26.12) */
  const sans = ration(quatre, J);
  ok(sans.minutes === 21 && sans.gratuits === 0, '20. sans la liste des jobs, tout est compté comme facturé : 21 min (prudent, jamais sous-estimé)', JSON.stringify(sans));
  /* une étiquette de machine GitHub ne rend jamais un run gratuit */
  const faux = idsGratuits([{ id: 200, labels: ['ubuntu-24.04'] }, { id: 201, labels: ['ubuntu-latest'] }]);
  ok(faux.size === (SAB ? 2 : 0), '21. `ubuntu-24.04` et `ubuntu-latest` sont des machines GitHub : facturées, jamais gratuites', JSON.stringify([...faux]));
  /* en ligne de commande, --jobs change le verdict */
  const fr = join(dossier, 'r.json'), fj = join(dossier, 'j.json');
  writeFileSync(fr, JSON.stringify({ workflow_runs: [L('Arbre', '01:00:00', 61 * 60, 301)] }));
  writeFileSync(fj, JSON.stringify([{ id: 301, labels: ['kdmc-lenovo'] }]));
  const code = (args) => { try { execFileSync(process.execPath, ['tools/ci/ration-actions.mjs', '--runs', fr, '--jour', J, ...args], { stdio: 'pipe' }); return 0; } catch (e) { return e.status; } };
  ok(code([]) === 3 && code(['--jobs', fj]) === 0, '22. un run de 61 min rougit la ration, mais passe au vert quand --jobs montre qu\'il a tourné sur le Lenovo', code([]) + ' / ' + code(['--jobs', fj]));

  /* 1.01.2027 — LA FACTURE SE DEMANDE (`--timing`). Mesuré ce soir-là sur les 100 vrais runs du jour :
     `--jobs` et `--timing` rendent le MÊME compte (10 min facturées, 77 runs gratuits), et la porte passait
     de « refusé » à « il peut partir » rien qu'en lisant la facture au lieu de la déduire. */
  const parFacture = idsGratuitsParFacture([{ id: 401, billable: [] }, { id: 402, billable: {} }]);
  ok(parFacture.size === 2 && parFacture.has('401') && parFacture.has('402'),
    '23. `billable` VIDE (tableau ou objet) = machine à nous : gratuit', JSON.stringify([...parFacture]));
  /* LE CAS QUI PROTÈGE DE LA SOUS-ESTIMATION : une facture non encore écrite (run en cours, réponse perdue)
     ne rend JAMAIS un run gratuit. Sans ce refus, un robot en cours ferait croire la ration intacte. */
  const payants = idsGratuitsParFacture([{ id: 403, billable: ['UBUNTU'] }, { id: 404, billable: { UBUNTU: {} } }, { id: 405 }, { id: 406, billable: null }]);
  ok(payants.size === (SAB ? 2 : 0),
    '24. `billable` non vide OU ABSENT : facturé — une facture inconnue ne devient jamais gratuite', JSON.stringify([...payants]));
  /* Le NDJSON d'`xargs` : une ligne par run, et une réponse illisible est sautée au lieu de tout perdre. */
  const nd = lireTimings('{"id":7,"billable":[]}\nceci n\'est pas du JSON\n{"id":8,"billable":["UBUNTU"]}');
  ok(nd.length === 2 && idsGratuitsParFacture(nd).size === 1,
    '25. `lireTimings` lit le NDJSON ligne à ligne et saute une réponse illisible', JSON.stringify(nd));
  /* UN NDJSON D'UNE SEULE LIGNE EST DU JSON VALIDE, et c'est ce garde qui l'a attrapé avant la livraison :
     l'objet était alors lu comme une TABLE de timings, où la clé « billable » passait pour un identifiant de
     run et son tableau vide pour une facture gratuite. Le cas reste ici tel quel, une seule ligne. */
  const ft = join(dossier, 't.ndjson');
  writeFileSync(ft, '{"id":301,"billable":[]}\n');
  ok(code(['--timing', ft]) === 0, '26. en ligne de commande, --timing fait passer la ration au vert comme --jobs', code(['--timing', ft]));
  const seul = lireTimings('{"id":301,"billable":[]}');
  ok(Array.isArray(seul) && seul.length === 1 && idsGratuitsParFacture(seul).size === 1 && !idsGratuitsParFacture(seul).has('billable'),
    '26b. un timing seul est une liste d\'un élément, jamais une table où « billable » serait un id', JSON.stringify([...idsGratuitsParFacture(seul)]));
  /* 1.01.2027 — UNE PAGE PLAFONNE À 100 RUNS, ET IL Y EN AVAIT 106 : les six derniers n'étaient comptés
     nulle part. `--paginate --jq '.workflow_runs[]'` rend un run par ligne, et `lireRuns` doit lire cette
     forme comme les deux autres. Mesuré après correction : 11 min au lieu de 10, 106 runs lus au lieu de 100. */
  const ndRuns = [L('A', '02:00:00', 120, 601), L('B', '03:00:00', 120, 602)].map((x) => JSON.stringify(x)).join('\n');
  const lus = lireRuns(ndRuns);
  ok(Array.isArray(lus) && lus.length === 2 && ration(lus, J).minutes === 4,
    '28. `lireRuns` lit le NDJSON de --paginate : deux runs de 2 min font 4 min, aucun perdu', JSON.stringify(lus.length) + ' / ' + ration(lus, J).minutes);
  ok(ration(lireRuns({ workflow_runs: [L('A', '02:00:00', 120, 601)] }), J).minutes === 2
    && ration(lireRuns(JSON.stringify({ workflow_runs: [L('A', '02:00:00', 120, 601)] })), J).minutes === 2,
    '29. les formes d\'avant restent lues : l\'objet d\'une page, et le même objet en texte');
  /* les deux options ensemble : chacune n'AJOUTE que des ids prouvés, l'union ne peut donc rien fausser */
  writeFileSync(ft, '{"id":999,"billable":[]}\n');
  ok(code(['--jobs', fj, '--timing', ft]) === 0,
    '27. --jobs et --timing se combinent : un id connu de l\'une suffit à sortir le run de la ration', code(['--jobs', fj, '--timing', ft]));
}
console.log(`\n${fail ? '❌' : '✅'} ration-actions : ${pass}/${pass + fail}`); process.exit(fail ? 1 : 0);
