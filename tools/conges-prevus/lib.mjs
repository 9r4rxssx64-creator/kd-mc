// Outils communs du bilan « congés prévus / réel » des chefs américains (Kevin 11.12.2026).
// Lecture / écriture du bloc DATA du module `tools/shared/conges-prevus.js` (copie identique dans tools/departs/).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const FICHIERS = ["tools/shared/conges-prevus.js", "tools/departs/conges-prevus.js"];
export const DEB = "/*DATA-DEB*/", FIN = "/*DATA-FIN*/";

// Les codes de la légende (Kevin 1.12 / 10.12) : CP = congé payé ; récup = RRT & co ; le reste est « autre absence ».
export const CP = new Set(["CP", "CRH", "CPS", "CPM", "CDP", "CDH", "BRCP", "BRTCP"]);
export const REC = new Set(["RRT", "RHS", "RTR", "RTP", "DP", "BRTC"]);
export const ABS = /^(CP|CRH|CPS|CPM|CDP|CDH|RRT|RHS|RTR|RTP|DP|CLM|PAT|PRT|MT|CL|CEO|CSC|FL|CFL|FTP|FTR|RFT|DELPT|DELDS|DELTTRA|DEPL|M|AF|AT|MAL|CTTR|F|FOR|ABS|A|AA|CSS|BRCP|BRTCP|BRTC)$/;

export function lireData(fichier = FICHIERS[0]) {
  const t = fs.readFileSync(path.join(RACINE, fichier), "utf8");
  const i = t.indexOf(DEB), j = t.indexOf(FIN);
  if (i < 0 || j < 0) throw new Error("bloc DATA introuvable dans " + fichier);
  const m = t.slice(i + DEB.length, j).match(/var D = ([\s\S]*?);\s*$/);
  if (!m) throw new Error("var D introuvable dans " + fichier);
  return JSON.parse(m[1]);
}

export function ecrireData(data) {
  for (const f of FICHIERS) {
    const p = path.join(RACINE, f);
    const t = fs.readFileSync(p, "utf8");
    const i = t.indexOf(DEB), j = t.indexOf(FIN);
    fs.writeFileSync(p, t.slice(0, i + DEB.length) + "\n  var D = " + JSON.stringify(data) + ";\n  " + t.slice(j));
  }
}

export function nbJours(cle) { const [y, m] = cle.split("-").map(Number); return new Date(y, m + 1, 0).getDate(); }
export function ordre(a, b) { const [x, y] = a.split("-").map(Number), [u, v] = b.split("-").map(Number); return x * 12 + y - (u * 12 + v); }

// Trouve le chef dans un planning ({id:{n,a}}) : noms exacts connus (chefs[SURNAME]) sinon « NOM ... ».
export function trouver(planning, chef, chefs) {
  const noms = chefs[chef] && chefs[chef].length ? chefs[chef] : null;
  const ent = Object.values(planning);
  if (noms) { for (const n of noms) { const e = ent.find(p => p.n === n); if (e) return e; } return null; }
  const c = ent.filter(p => p.n === chef || String(p.n).startsWith(chef + " "));
  return c.length ? c[0] : null;
}

// Le réel d'un chef sur un mois : [CP 1-15, CP 16-fin, récup, {autres codes: jours}, nom lu].
export function releveChef(p) {
  let a = 0, b = 0, rec = 0; const o = {};
  for (const [d, v] of Object.entries(p.a || {})) {
    if (CP.has(v)) { +d <= 15 ? a++ : b++; } else if (REC.has(v)) rec++; else o[v] = (o[v] || 0) + 1;
  }
  return [a, b, rec, o, p.n];
}

// Planning du seed (planning-seed.js) → {cle:{id:{n,a}}} pour les mois demandés.
export function planningsDuSeed(cles) {
  const rq = createRequire(path.join(RACINE, "package.json"));
  globalThis.window = globalThis.window || {};
  const seed = rq(path.join(RACINE, "tools/shared/planning-seed.js"));
  const M = (globalThis.window.CMC_PLANNING_SEED || seed).months;
  const out = {};
  for (const k of cles) {
    const m = M[k]; if (!m) continue; out[k] = {};
    const byId = {}; for (const e of m.emps || []) byId[e.id] = e;
    for (const [id, days] of Object.entries(m.ov || {})) {
      const a = {};
      for (const [d, c] of Object.entries(days)) { const cc = String(c).replace(/[^A-Za-zéÉ]/g, "").toUpperCase(); if (ABS.test(cc)) a[d] = cc; }
      const e = byId[id] || {};
      out[k][id] = { n: e.name || id, a };
    }
  }
  return out;
}

// Reconstruit data.reel[cle] à partir d'un planning {id:{n,a}}.
export function reelDuMois(planning, data) {
  const out = {};
  const tous = new Set(); for (const s of data.saisons) for (const m of Object.values(s.mois)) for (const c of [].concat(m.a || [], m.b || [], m.c || [])) tous.add(c);
  for (const c of tous) { const p = trouver(planning, c, data.chefs); if (p) out[c] = releveChef(p); }
  return out;
}
