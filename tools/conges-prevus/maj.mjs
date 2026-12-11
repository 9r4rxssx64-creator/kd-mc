#!/usr/bin/env node
// Tient à jour le bilan « congés prévus / réel » des chefs américains (Kevin 11.12.2026 : « un bilan que tu tiens à jour »).
//   node tools/conges-prevus/maj.mjs              → relit le RÉEL dans les plannings du seed (planning-seed.js), réécrit le
//                                                   bloc DATA des deux copies du module ET le document BILAN-CONGES-CHEFS.md
//   node tools/conges-prevus/maj.mjs --verifier   → ne touche à rien : sort 1 si le bilan écrit n'est plus celui qu'on recalcule
//   node tools/conges-prevus/maj.mjs --ajouter f.json → fusionne un relevé {"<année-mois>":{id:{n,a:{jour:code}}}} (mois passé
//                                                   lu dans un PDF, ex. quand Kevin ajoute le planning qui manquait)
//   node tools/conges-prevus/maj.mjs --prevu f.json   → remplace/ajoute une saison {id,lb,mois:{cle:{a,b,c}}} (nouvelle feuille « Congé taff »)
// Une quinzaine « prise » = au moins la moitié de ses jours en CP. Rien n'est deviné : un mois sans planning est dit « pas de planning ».
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as L from "./lib.mjs";

const args = process.argv.slice(2);
const verifier = args.includes("--verifier");
const val = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const data = L.lireData();

if (val("--prevu")) {
  const s = JSON.parse(fs.readFileSync(val("--prevu"), "utf8"));
  const i = data.saisons.findIndex(x => x.id === s.id);
  if (i >= 0) data.saisons[i] = s; else data.saisons.push(s);
}
const cles = new Set(); for (const s of data.saisons) for (const k of Object.keys(s.mois)) cles.add(k);
if (val("--ajouter")) {
  const r = JSON.parse(fs.readFileSync(val("--ajouter"), "utf8"));
  for (const [k, pl] of Object.entries(r)) { data.reel[k] = L.reelDuMois(pl, data); delete data.manques[k]; }
}
// Le réel des mois présents dans le seed : relu tel quel (le seed = les PDF importés).
const seed = L.planningsDuSeed([...cles]);
for (const [k, pl] of Object.entries(seed)) data.reel[k] = L.reelDuMois(pl, data);
data.maj = new Date().toISOString().slice(0, 10);

const rq = createRequire(import.meta.url);
function bilanTexte(d) {
  globalThis.window = globalThis.window || {};
  const M = rq(path.join(L.RACINE, "tools/shared/conges-prevus.js"));
  M.setData(d);
  const out = [];
  const nom = c => M.nomAff(c);
  out.push("# Bilan des congés des chefs américains — prévu, réel, décompte");
  out.push("");
  out.push("> Tenu à jour par `node tools/conges-prevus/maj.mjs` (relit les plannings importés). Mis à jour le **" + d.maj + "**. Gardé par `npm run test:conges-prevus`.");
  out.push("> Prévu = les feuilles « Congé taff » (photos du Drive, avant changements). Réel = les plannings importés. Une quinzaine est « prise » quand au moins la moitié de ses jours sont en CP. Ce n'est qu'un suivi consultatif pour l'admin.");
  out.push("");
  out.push("## Ce qui manque");
  for (const [k, t] of Object.entries(d.manques || {}).sort((a, b) => L.ordre(a[0], b[0]))) out.push("- **" + M.libMois(k) + "** : " + t);
  const sansReel = new Set();
  for (const s of d.saisons) for (const k of Object.keys(s.mois)) if (!d.reel[k]) sansReel.add(k);
  [...sansReel].sort(L.ordre).forEach(k => { if (!(d.manques || {})[k]) out.push("- **" + M.libMois(k) + "** : pas encore de planning réel (le prévu est noté, la comparaison viendra à l'import)"); });
  out.push("");
  d.saisons.filter(s => !s.brouillon).forEach(s => {
    const b = M.bilanSaison(s.id);
    out.push("## Saison " + s.lb);
    out.push("");
    out.push("### Écarts entre le prévu et le réel (" + b.ecarts.length + ")");
    if (!b.ecarts.length) out.push("Aucun écart relevé.");
    else { out.push("| Mois | Chef | Prévu | Constat |"); out.push("|---|---|---|---|");
      b.ecarts.forEach(l => out.push("| " + M.libMois(l.cle) + " | " + nom(l.chef) + " | " + M.prevuTxt(l) + " | " + (l.detail.trim() || l.codes.map(M.libelle).join(", ")) + " |")); }
    if (b.notes.length) { out.push(""); out.push("### À noter (chef listé sans période marquée, ou CP pris sans être sur la feuille — pas forcément une erreur)");
      b.notes.forEach(l => out.push("- " + M.libMois(l.cle) + " : " + nom(l.chef) + " — " + (l.detail.trim() || M.libelle(l.codes[0])))); }
    if (b.surcharge.length) { out.push(""); out.push("### Quinzaines très chargées (5 chefs ou plus en même temps)");
      b.surcharge.forEach(x => out.push("- " + M.libMois(x.cle) + ", " + (x.h === "a" ? "1-15" : "16-fin") + " : " + x.n + " chefs (" + x.chefs.map(nom).join(", ") + ")")); }
    out.push("");
  });
  out.push("## Décompte par chef et par saison"); out.push("");
  out.push("Quinzaines prévues → prises (feuille), puis jours réels de CP, de récup (RRT…) et d'autres absences (maladie, formation…) sur tous les mois de la saison disponibles dans les plannings importés.");
  out.push("");
  const dec = M.decompte(), ss = d.saisons.filter(s => !s.brouillon);
  out.push("| Chef | " + ss.map(s => s.id).join(" | ") + " |"); out.push("|---|" + ss.map(() => "---").join("|") + "|");
  Object.keys(dec).sort().forEach(c => out.push("| " + nom(c) + " | " + ss.map(s => { const x = dec[c][s.id]; return x ? x.prevues + " prévue(s) → " + x.prises + " prise(s) · " + x.cp + " j CP · " + x.rec + " j récup · " + x.autres + " j autres" + (x.ecarts ? " · ⚠ " + x.ecarts : "") : "—"; }).join(" | ") + " |"));
  const bf = M.brouillonFinal();
  if (bf.length) { out.push(""); out.push("## Brouillon (24.08.2023) → feuille finale (31.08.2023)");
    bf.forEach(x => out.push("- " + M.libMois(x.cle) + " " + (x.h === "a" ? "1-15" : "16-fin") + " : " + nom(x.chef) + " " + x.sens + " sur la feuille finale")); }
  out.push(""); out.push("## Identités à confirmer");
  out.push("- Plusieurs personnes portent le même nom de famille (MORRA, MANFREDI, AGLIARDI, EL MISSOURI, BONO, DESSI, MALGHERINI) : la comparaison suit le nom exact lu dans le planning (colonne « nom lu » du détail). Si une feuille parle d'une autre personne, dis-le et on corrige.");
  out.push(""); out.push("## Sources");
  d.sources.forEach(s => out.push("- " + s.lb + " — " + s.date + " (Drive : dossier « Congé taff », fichier " + s.drive + ")"));
  out.push("");
  return out.join("\n");
}

const md = bilanTexte(data);
const cible = path.join(L.RACINE, "BILAN-CONGES-CHEFS.md");
if (verifier) {
  const sain = fs.existsSync(cible) && fs.readFileSync(cible, "utf8") === md &&
    JSON.stringify(L.lireData()) === JSON.stringify(data) && fs.readFileSync(path.join(L.RACINE, L.FICHIERS[0]), "utf8") === fs.readFileSync(path.join(L.RACINE, L.FICHIERS[1]), "utf8");
  console.log(sain ? "✓ bilan à jour" : "✗ bilan périmé : lancer `node tools/conges-prevus/maj.mjs`");
  process.exit(sain ? 0 : 1);
}
L.ecrireData(data);
fs.writeFileSync(cible, md);
console.log("✓ bilan écrit : " + Object.keys(data.reel).length + " mois de réel, " + md.split("\n").length + " lignes");
