#!/usr/bin/env node
/* RATION DES MINUTES GITHUB ACTIONS DU COFFRE — « Prévient toutes tes branches de privilégier le gratuit. Même pour les actions » (Kevin 13.10.2026).
 * =========================================================================================================================
 * Le budget Actions du coffre est une ration (13.10 : 10 $ restants jusqu'au 31.10 ≈ 60 min/jour). AVANT de lancer, de relancer ou de
 * déclencher un robot du coffre, une session lit ce qui est DÉJÀ consommé aujourd'hui (jour UTC) et ce que chaque robot a coûté :
 *
 *   gh api "repos/9r4rxssx64-creator/CMCteams/actions/runs?created=>=$(date -u +%F)&per_page=100" > /tmp/runs.json
 *   node tools/ci/ration-actions.mjs --runs /tmp/runs.json            (lecture seule : rien n'est écrit, rien n'est lancé)
 *
 * UN RUN PASSÉ SUR LE LENOVO NE COÛTE RIEN (26.12.2026) : GitHub ne facture que ses machines. L'API des runs ne dit pas
 * sur laquelle un run a tourné — il faut lire ses jobs. Pour que la ration dise la vraie facture, ajouter --jobs :
 *
 *   for id in $(jq -r '.workflow_runs[].id' /tmp/runs.json); do \
 *     gh api repos/9r4rxssx64-creator/CMCteams/actions/runs/$id/jobs \
 *       --jq "{id: $id, labels: [.jobs[].labels[]] | unique}"; done | jq -s . > /tmp/jobs.json
 *   node tools/ci/ration-actions.mjs --runs /tmp/runs.json --jobs /tmp/jobs.json
 *
 * Sans --jobs, tout est compté comme facturé : prudent, mais cela peut faire renoncer à du travail gratuit.
 *
 * Sortie : minutes consommées aujourd'hui (bord à bord = un peu au-dessus de la facture réelle, donc prudent), la ration restante, les
 * robots qui ont le plus coûté, et un verdict : « 🟢 il reste de la ration », « 🟠 plus de la moitié mangée : regroupe », « 🔴 ration
 * mangée : n'en lance AUCUN, teste en local ». Un run mort en < 15 s sans étape (budget refusé) ne coûte rien et n'est pas compté.
 * Code de sortie : 0 si vert/orange, 3 si rouge — une session qui enchaîne des commandes s'arrête ainsi toute seule.
 * La fonction `ration` est pure : elle est testée (tests/verify-ration-actions.mjs), y compris sa preuve par sabotage. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RATION_MIN_PAR_JOUR = 60;
export const MORT_NE_COUTE_RIEN_S = 15;

/* 26.12.2026 — UN RUN QUI TOURNE SUR LE LENOVO NE COÛTE RIEN. GitHub ne facture que ses machines ;
   un runner auto-hébergé (la machine de Kevin, étiquette `kdmc-lenovo`) est gratuit et illimité.
   Mesuré ce matin-là : l'outil annonçait « 16 min consommées » alors que les QUATRE runs de la journée
   avaient tous tourné sur `lenovo-kdmc` — zéro minute facturée. Une surestimation est aussi nuisible
   qu'une sous-estimation : elle fait renoncer à du travail gratuit (ici, l'écriture de l'arbre).
   L'API `/actions/runs` ne dit PAS sur quelle machine un run a tourné : il faut lire ses jobs
   (`/actions/runs/<id>/jobs`, champ `labels`). Le tri est donc donné à la fonction, qui reste pure. */
export const ETIQUETTES_GRATUITES = [/^self-hosted$/i, /^kdmc-/i];

/* jobs : soit { "<runId>": ["kdmc-lenovo", …] }, soit [ { id, labels: [...] }, … ] (ce que rend l'API).
   → Set des ids de runs qui ont tourné sur une machine à nous, donc gratuits. */
export function idsGratuits(jobs) {
  const out = new Set();
  const gratuite = (l) => ETIQUETTES_GRATUITES.some((m) => m.test(String(l || '')));
  const ajoute = (id, labels) => { if (id !== undefined && id !== null && [labels ?? []].flat().some(gratuite)) out.add(String(id)); };
  if (Array.isArray(jobs)) for (const j of jobs) ajoute(j?.id ?? j?.run_id, j?.labels);
  else if (jobs && typeof jobs === 'object') {
    if (Array.isArray(jobs.jobs)) for (const j of jobs.jobs) ajoute(j?.run_id ?? j?.id, j?.labels);
    else for (const [id, labels] of Object.entries(jobs)) ajoute(id, labels);
  }
  return out;
}

const dur = (r) => { const a = Date.parse(r.run_started_at || r.created_at), b = Date.parse(r.updated_at); return Number.isFinite(a) && Number.isFinite(b) && b > a ? (b - a) / 1000 : 0; };

/* runs : le tableau `workflow_runs` de l'API ; jour : 'AAAA-MM-JJ' (UTC) ;
   gratuits : ids des runs passés sur une machine à nous (voir `idsGratuits`) — ils ne sont PAS facturés ;
   → { minutes, reste, top, comptes, ignores, gratuits, minutesGratuites, verdict } */
export function ration(runs, jour, max = RATION_MIN_PAR_JOUR, gratuits = []) {
  const liste = (Array.isArray(runs) ? runs : (runs && runs.workflow_runs) || []).filter((r) => r && String(r.run_started_at || r.created_at || '').startsWith(jour));
  /* 25.12.2026 — GitHub facture CHAQUE job à la minute ENTAMÉE, pas la somme des secondes de la journée.
     Avant, on additionnait les secondes puis on arrondissait UNE fois : 50 runs de 35 s étaient comptés 30 min
     alors que la facture en porte 50. Mesuré le 25.12 sur les vrais runs du coffre : 53 min annoncées contre
     ~70 facturées — on se croyait sous la ration alors qu'on l'avait dépassée. On arrondit donc run par run. */
  const libres = gratuits instanceof Set ? gratuits : new Set([gratuits ?? []].flat().map(String));
  let minutes = 0, ignores = 0, nGratuits = 0, minutesGratuites = 0; const parNom = {};
  for (const r of liste) {
    const s = dur(r);
    if (r.status === 'completed' && s < MORT_NE_COUTE_RIEN_S) { ignores++; continue; }   /* refusé par le budget ou sauté : 0 minute */
    const m = Math.max(1, Math.ceil(s / 60));
    /* machine à nous : le travail a bien eu lieu, mais GitHub ne le facture pas — hors ration */
    if (libres.has(String(r.id))) { nGratuits++; minutesGratuites += m; continue; }
    minutes += m; parNom[r.name || '?'] = (parNom[r.name || '?'] || 0) + m;
  }
  const top = Object.entries(parNom).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nom, m]) => ({ nom, minutes: m }));
  const reste = Math.max(0, max - minutes);
  const verdict = minutes >= max ? 'rouge' : minutes >= max / 2 ? 'orange' : 'vert';
  return { jour, minutes, max, reste, top, comptes: liste.length - ignores - nGratuits, ignores, gratuits: nGratuits, minutesGratuites, verdict };
}

/* Peut-on lancer un robot qui coûtera `besoin` minutes ? Oui seulement s'il reste au moins `besoin` minutes de ration aujourd'hui.
   Utilisée par la PORTE de ration des gros robots (chaîne privée, audit runtime…) : un robot de 27 min ne démarre pas quand il n'en reste que 10. */
export function peutDepenser(r, besoin) {
  const b = Math.max(0, Number(besoin) || 0);
  return r.minutes + b <= r.max;
}

export function texte(r) {
  const tete = { vert: '🟢 il reste de la ration', orange: '🟠 plus de la moitié de la ration est mangée : regroupe tes changements, un seul robot', rouge: '🔴 ration du jour MANGÉE : ne lance AUCUN robot du coffre, teste en local et fusionne' }[r.verdict];
  return [`Ration Actions du coffre — ${r.jour} (UTC)`, `${r.minutes} min consommées sur ${r.max} (${r.reste} restantes) · ${r.comptes} run(s) comptés, ${r.ignores} refusé(s)/sauté(s) à 0 min`, tete,
    ...(r.gratuits ? [`🖥️ ${r.gratuits} run(s) sur une machine à nous (${r.minutesGratuites} min de travail réel) : GRATUITS, hors ration`] : []),
    ...(r.top.length ? ['Les plus gourmands : ' + r.top.map((t) => `${t.nom} ${t.minutes} min`).join(' · ')] : [])].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf('--runs');
  if (i < 0 || !process.argv[i + 1]) { console.error('Usage : node tools/ci/ration-actions.mjs --runs <fichier.json>  (voir l\'en-tête pour la commande gh api)'); process.exit(2); }
  const jourArg = process.argv.indexOf('--jour');
  const jour = jourArg > 0 ? process.argv[jourArg + 1] : new Date().toISOString().slice(0, 10);
  /* --jobs <fichier.json> : les jobs des runs du jour, pour savoir lesquels ont tourné sur une machine à nous
     (gratuits). Sans ce fichier, TOUT est compté comme facturé : c'est prudent, mais cela peut faire renoncer
     à du travail gratuit — la commande pour le fabriquer est dans l'en-tête. */
  const ji = process.argv.indexOf('--jobs');
  let gratuits;
  if (ji > 0 && process.argv[ji + 1]) gratuits = idsGratuits(JSON.parse(readFileSync(process.argv[ji + 1], 'utf8')));
  const r = ration(JSON.parse(readFileSync(process.argv[i + 1], 'utf8')), jour, RATION_MIN_PAR_JOUR, gratuits);
  console.log(texte(r));
  if (!gratuits) console.log('ℹ️  sans --jobs, un run passé sur le Lenovo est compté comme facturé : la ration annoncée est un plafond, pas la facture.');
  /* --besoin N : « ce robot coûtera N minutes » → code 3 s'il n'en reste pas assez (la porte des gros robots) */
  const bi = process.argv.indexOf('--besoin');
  if (bi > 0) {
    const besoin = Number(process.argv[bi + 1]);
    if (!peutDepenser(r, besoin)) { console.log(`⛔ ce robot coûterait ~${besoin} min, il n'en reste que ${r.reste} aujourd'hui : refusé (relance-le demain, ou en local, ou avec « forcer »).`); process.exit(3); }
    console.log(`✅ ce robot (~${besoin} min) tient dans la ration : il peut partir.`);
    process.exit(0);
  }
  process.exit(r.verdict === 'rouge' ? 3 : 0);
}
