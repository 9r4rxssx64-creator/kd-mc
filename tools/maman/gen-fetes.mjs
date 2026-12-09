#!/usr/bin/env node
/* Fabrique maman/fetes.js (fête du jour) à partir du jeu de données ouvert
 * « Les saints et fêtes du calendrier » (data.gouv.fr, Licence Ouverte / fr-lo) :
 * https://static.data.gouv.fr/resources/les-saints-et-fetes-du-calendrier/20240907-201819/saints.json
 * Usage : node tools/maman/gen-fetes.mjs <saints.json>   (rien n'est téléchargé ici : le fichier est donné)
 * Nettoyage : fautes d'encodage (Ã« → ë…), espaces, retours à la ligne, coquilles connues. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = process.argv[2];
if (!src) { console.error('Usage : node tools/maman/gen-fetes.mjs <saints.json>'); process.exit(2); }
const brut = JSON.parse(readFileSync(src, 'utf8'));

export function nettoyer(n) {
  return String(n)
    .replace(/à«/g, 'ë').replace(/à®/g, 'î').replace(/à¯/g, 'ï').replace(/à¼/g, 'ü').replace(/à´/g, 'ô')
    .replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()
    .replace(/^Converstion\b/, 'Conversion');
}

const mois = [];
let total = 0;
for (let m = 1; m <= 12; m++) {
  const jours = [];
  const nb = new Date(2024, m, 0).getDate();   /* 2024 : année bissextile, février a 29 jours */
  for (let j = 1; j <= nb; j++) {
    const l = ((brut[m] || {})[j] || []).map(nettoyer).filter(Boolean);
    if (!l.length) { console.error('Jour vide : ' + j + '/' + m); process.exit(1); }
    if (l.some((n) => n.includes('|') || /Ã|à[«®¯¼´]/.test(n))) { console.error('Caractère interdit : ' + j + '/' + m); process.exit(1); }
    total += l.length;
    jours.push(l.join('|'));
  }
  mois.push(jours);
}

const sortie = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'maman', 'fetes.js');
const js = `/* Mon Carnet — la fête du jour (fichier FABRIQUÉ par tools/maman/gen-fetes.mjs, ne pas éditer à la main).
 * Source : « Les saints et fêtes du calendrier », data.gouv.fr, Licence Ouverte (fr-lo).
 * ${total} noms, 366 jours. Aucune donnée personnelle ici. */
(function () {
  'use strict';
  var M = ${JSON.stringify(mois)};
  function sansAccent(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim(); }
  function brut(d) { d = d || new Date(); var j = (M[d.getMonth()] || [])[d.getDate() - 1]; return j ? j.split('|') : []; }
  /* « Ste-Léocadie » → « sainte Léocadie » ; les fêtes (Noël, Toussaint…) restent telles quelles */
  function joli(n) {
    var m = /^(Sts|Ste|St)[- ](.*)$/.exec(n);
    if (!m) return n;
    return (m[1] === 'Sts' ? 'saints ' : m[1] === 'Ste' ? 'sainte ' : 'saint ') + m[2];
  }
  function du(d) { return brut(d).map(joli); }
  /* les prénoms fêtés : « St-Pierre Fourier » → pierre ; « Ste-Tatienne (ou Tatiana) » → tatienne, tatiana */
  function prenoms(d) {
    var r = [];
    brut(d).forEach(function (n) {
      var m = /^(?:Sts|Ste|St)[- ](.*)$/.exec(n); if (!m) return;
      var reste = m[1], alt = /\\(ou ([^)]+)\\)/.exec(reste);
      var p = sansAccent(reste.replace(/\\(.*?\\)/g, '').split(/[ ,]/)[0]);
      if (p && r.indexOf(p) < 0) r.push(p);
      if (alt) { var a = sansAccent(alt[1].split(/[ ,]/)[0]); if (a && r.indexOf(a) < 0) r.push(a); }
    });
    return r;
  }
  /* la personne est-elle fêtée ? on compare son PREMIER prénom (le premier mot de son nom) */
  function fete(nom, d) {
    var p = sansAccent(String(nom || '').trim().split(/\\s+/)[0]);
    return !!p && prenoms(d).indexOf(p) >= 0;
  }
  function phrase(d) {
    var l = du(d); if (!l.length) return '';
    return 'Aujourd’hui, on fête ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0]) + '.';
  }
  window.MonCarnetFetes = { du: du, prenoms: prenoms, fete: fete, phrase: phrase };
})();
`;
writeFileSync(sortie, js);
console.log('maman/fetes.js : ' + total + ' noms, ' + js.length + ' octets');
