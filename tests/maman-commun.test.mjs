// Garde statique (test:ci) de « Mon Carnet » : l'espace « En commun » est chargé, le cache hors ligne ne garde jamais une donnée
// du domaine (/__…) ni un envoi, et la version de la page = celle du cache. Vrai navigateur : npm run verif:maman-commun.
// MAMAN_DIR=<ancienne version> doit être rouge.
import fs from 'node:fs'; import path from 'node:path';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const lire = f => fs.existsSync(path.join(DIR, f)) ? fs.readFileSync(path.join(DIR, f), 'utf8') : '';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
const index = lire('index.html'), sw = lire('sw.js'), commun = lire('commun.js'), app = lire('app.js');
v(/<script src="commun\.js"><\/script><script src="app\.js">/.test(index), 'index.html charge commun.js avant app.js');
v(/'\.\/commun\.js'/.test(sw), 'sw.js met commun.js dans le cache');
v(/method!=='GET'/.test(sw) && /pathname\.indexOf\('\/__'\)===0/.test(sw), 'sw.js ne met jamais en cache /__ ni un envoi');
const vp = (index.match(/data-app-ver="v([\d.]+)"/) || [])[1], vs = (sw.match(/const V='maman-v([\d.]+)'/) || [])[1];
v(vp && vp === vs, `version de la page (${vp}) = version du cache (${vs})`);
v(/MonCarnetCommun\.tuile\(/.test(app) && /MonCarnetCommun\.brancher\(/.test(app), 'app.js branche la tuile « En commun »');
const appels = commun.match(/fetch\([^,)]*/g) || [];
v(appels.length >= 3 && appels.every(a => /^fetch\('\/__carnet\//.test(a)), `commun.js ne parle qu’à /__carnet de la même adresse (${appels.length} appels)`);
v(/rel="noopener noreferrer"/.test(commun) && /\^https:/.test(commun), 'visio : https seulement, ouverte sans donner la page');
v(/id="c-arbre"/.test(commun) && /arbre\.kd-mc\.com/.test(commun), 'tuile « L’arbre de la famille » avec le lien direct');
v(/formAnniv/.test(commun) && /rappelsAnniv/.test(commun) && /joursAvant/.test(commun), 'anniversaires : formulaire + rappel avant la date');
v(/formMusique/.test(commun) && /open\.spotify\.com\/search\//.test(commun), 'musique : recherche Spotify gratuite (lien)');
v(/formContact/.test(commun) && /tel:/.test(commun), 'contacts ajoutés à la main, bouton Appeler');
v(/function remplirReglages/.test(app) && /remplirReglages\(\)/.test(app), 'réglages pré-remplis depuis le domaine');
v(!/\d{2} \d{2} \d{2} \d{2} \d{2}/.test(commun + app), 'aucun numéro de téléphone écrit dans le code');
console.log(`maman-commun : ${ok} ✓${ko ? `, ${ko} ✗` : ''}`); process.exit(ko ? 1 : 0);
