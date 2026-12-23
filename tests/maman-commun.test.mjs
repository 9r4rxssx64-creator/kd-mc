// Garde statique (test:ci) de « Mon Carnet » : l'espace « En commun » est chargé, le cache hors ligne ne garde jamais une donnée
// du domaine (/__…) ni un envoi, et la version de la page = celle du cache. Vrai navigateur : npm run verif:maman-commun.
// MAMAN_DIR=<ancienne version> doit être rouge.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const lire = f => fs.existsSync(path.join(DIR, f)) ? fs.readFileSync(path.join(DIR, f), 'utf8') : '';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
const index = lire('index.html'), sw = lire('sw.js'), commun = lire('commun.js'), app = lire('app.js');
v(/<script src="commun\.js"><\/script><script src="seule\.js"><\/script><script src="app\.js">/.test(index), 'index.html charge commun.js avant app.js');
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
v(/navigator\.contacts\.select/.test(commun) && /lireVcard/.test(commun) && /accept="\.vcf/.test(commun), 'contact pris du téléphone : sélecteur Android + fiche .vcf iPhone');
v(/function remplirReglages/.test(app) && /remplirReglages\(\)/.test(app), 'réglages pré-remplis depuis le domaine');
v(!/\d{2} \d{2} \d{2} \d{2} \d{2}/.test(commun + app), 'aucun numéro de téléphone écrit dans le code');
// Lecteur de musique : seules des adresses connues et sûres deviennent un lecteur intégré (jamais un lien arbitraire).
const bac = { window: {}, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, visibilityState: 'visible' }, navigator: {}, setInterval() { return 0; }, clearInterval() {}, setTimeout() { return 0; }, console };
bac.window = bac; let L = null;
try { vm.runInNewContext(commun, bac); L = bac.MonCarnetCommun && bac.MonCarnetCommun.lecteurSrc; } catch (e) { console.log('commun.js ne se charge pas :', e.message); }
v(typeof L === 'function', 'commun.js expose lecteurSrc');
if (typeof L === 'function') {
  v(L({ deezer: 3135556 }) === 'https://widget.deezer.com/widget/auto/track/3135556', 'lecteur : morceau Deezer trouvé par la recherche');
  v(L({ lien: 'https://open.spotify.com/intl-fr/track/4uLU6hMCjMI75M1A2tKUQC?si=x' }) === 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC', 'lecteur : lien Spotify (morceau) collé');
  v(L({ lien: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M' }) === 'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M', 'lecteur : playlist Spotify');
  v(L({ lien: 'https://youtu.be/dQw4w9WgXcQ' }) === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'lecteur : YouTube court, sans cookie');
  v(L({ lien: 'https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ' }) === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'lecteur : YouTube long');
  v(L({ lien: 'https://www.deezer.com/fr/album/302127' }) === 'https://widget.deezer.com/widget/auto/album/302127', 'lecteur : album Deezer');
  v(L({ lien: 'javascript:alert(1)' }) === '' && L({ lien: 'http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC' }) === '' && L({ lien: 'https://evil.example/open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC' }) === '', 'lecteur : lien piégé, http ou autre site = pas de lecteur');
  v(L({}) === '' && L(null) === '', 'lecteur : rien sans lien');
}
// « ➕ Ajouter » pour tous sur l'accueil (Kevin 9.12) : bouton, 5 choix expliqués, retour à l'accueil, exposé par l'API
v(/id="commun-ajouter"/.test(commun) && /function ajouter\(/.test(commun) && /ajouter: ajouter/.test(commun), 'accueil : « ➕ Ajouter » branché et exposé');
v(['anniv', 'contact', 'rdv', 'note', 'doc'].every(t => new RegExp("\\['" + t + "', '").test(commun)), 'ajouter : anniversaire, personne, rendez-vous, note, photo');
v(/function ajouter\([^)]*\) \{\s*arreter\(\); ETAT\.depuisAccueil = true/.test(commun), 'ajouter : « Retour » ramène à l’accueil');
// fête du jour (Kevin 9.12) : fichier chargé avant jeux.js, en cache, 366 jours propres, valeurs connues de la source ouverte
{
  const f = lire('fetes.js');
  v(/<script src="fetes\.js"><\/script><script src="jeux\.js">/.test(index) && /'\.\/fetes\.js'/.test(sw), 'fetes.js chargé avant jeux.js et mis en cache');
  const w = {}; try { vm.runInNewContext(f, { window: w }); } catch (e) {}
  const F = w.MonCarnetFetes;
  v(F && typeof F.du === 'function', 'fetes.js expose MonCarnetFetes');
  if (F) {
    let vides = 0; for (let m = 0; m < 12; m++) for (let j = 1; j <= 31; j++) { const d = new Date(2024, m, j); if (d.getMonth() === m && !F.du(d).length) vides++; }
    v(vides === 0, `366 jours avec une fête (${vides} vides)`);
    v(F.du(new Date(2026, 11, 9)).join() === 'sainte Léocadie,saint Pierre Fourier', '9 décembre : sainte Léocadie, saint Pierre Fourier');
    v(F.du(new Date(2026, 11, 25)).includes('Noël') && F.du(new Date(2024, 1, 29)).length > 0, 'Noël écrit juste, 29 février présent');
    v(!/Ã|à«|à®|Converstion/.test(f), 'aucune faute d’encodage (Ã, à«) ni coquille');
    v(F.fete('Pierre Martin', new Date(2026, 11, 9)) && !F.fete('Martin Pierre', new Date(2026, 11, 9)) && !F.fete('', new Date()), 'fête : premier prénom seulement, rien pour un nom vide');
    v(F.prenoms(new Date(2026, 0, 12)).includes('tatiana'), 'fête : prénom alternatif « (ou Tatiana) » compris');
    v(/fêtée? aujourd|on fête/.test(F.phrase(new Date(2026, 11, 9))), 'phrase lue à voix haute');
  }
  v(/fetesProches\(/.test(commun) && /Bonne fête/.test(commun), 'commun.js : carte « Bonne fête » pour un proche');
  v(/fete-jour/.test(app) && /MonCarnetFetes/.test(lire('jeux.js')), 'accueil et « Maintenant » montrent la fête du jour');
}
console.log(`maman-commun : ${ok} ✓${ko ? `, ${ko} ✗` : ''}`); process.exit(ko ? 1 : 0);
