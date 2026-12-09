// Vrai navigateur : l'espace « En commun » de Mon Carnet, contre un faux /__carnet en mémoire (aucune donnée réelle, rien sur le nuage).
// Vérifie : tuile réservée aux membres, notes, rendez-vous + « Rejoindre », documents par dossier, vocal au micro (micro simulé),
// Présenter, Retirer, mise à jour automatique, échappement du texte, aucun /__ dans le cache hors ligne, boutons ≥ 44 px.
// MAMAN_DIR=<ancienne version> doit être rouge.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const B = { famille: [{ nom: 'Kevin', tel: '+33 6 00 00 00 01', moi: false }, { nom: 'Essai Un', tel: '', moi: true }], membre: false, admin: false, membres: [], comptes: ['essai deux'], items: [], fichiers: {}, id: 0, envois: [] };
const json = (r, o, st) => { r.writeHead(st || 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
const corps = q => new Promise(ok => { const c = []; q.on('data', d => c.push(d)); q.on('end', () => ok(Buffer.concat(c))); });
const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/__carnet/')) {
    const ch = u.pathname.slice(10);
    if (ch === 'moi') return json(r, { ok: true, connecte: true, membre: B.membre, admin: B.admin, nom: B.membre ? 'Essai Un' : '' });
    if (ch.startsWith('admin/')) {
      if (!B.admin) return json(r, { ok: false, reason: 'admin_requis' }, 401);
      if (ch === 'admin/membres') return json(r, { ok: true, membres: B.membres });
      const nom = String(JSON.parse((await corps(q)).toString() || '{}').nom || '').trim();
      if (nom.split(/\s+/).length < 2) return json(r, { ok: false, reason: 'nom_complet' }, 400);
      const compte = B.comptes.includes(nom.toLowerCase());
      if (ch === 'admin/ajouter') { B.membres = B.membres.filter(x => x.nom !== nom).concat({ nom, lie: compte, compte }); return json(r, { ok: true, compte }); }
      if (ch === 'admin/retirer') { B.membres = B.membres.filter(x => x.nom !== nom); return json(r, { ok: true }); }
    }
    if (!B.membre) return json(r, { ok: false, reason: 'pas_membre' }, 403);
    if (ch === 'famille') return json(r, { ok: true, moi: 'Essai Un', personnes: B.famille, arbre: 'https://arbre.kd-mc.com/' });
    if (ch === 'liste') { const t = u.searchParams.get('type'); const l = B.items.filter(x => x.type === t).sort((a, b) => (t === 'rdv' || t === 'anniv') ? a.quand - b.quand : b.quand - a.quand); return json(r, { ok: true, items: l }); }
    if (ch === 'nonlus') return json(r, { ok: true, n: B.items.filter(x => x.type === 'message' && x.pourMoi && !x.lu).length });
    if (ch === 'chercher') return json(r, { ok: true, resultats: [{ deezer: 3135556, titre: 'La Mer', artiste: 'Charles Trenet', image: '', duree: 180 }] });
    if (ch === 'titre') return /^https:\/\/open\.spotify\.com\//.test(u.searchParams.get('lien') || '') ? json(r, { ok: true, titre: 'Essai Spotify', artiste: 'Essai Artiste' }) : json(r, { ok: false, reason: 'site' }, 400);
    if (ch.startsWith('fichier/')) { const f = B.fichiers[ch.slice(8)]; if (!f) return json(r, { ok: false }, 404); r.writeHead(200, { 'content-type': f.mime }); return r.end(f.octets); }
    const now = Date.now();
    if (ch === 'envoyer') {
      const o = await corps(q); const id = ++B.id; const mime = q.headers['content-type'].split(';')[0];
      B.fichiers[id] = { mime, octets: o }; B.envois.push({ type: q.headers['x-carnet-type'], mime, taille: o.length });
      B.items.push({ id, type: q.headers['x-carnet-type'], quand: now, cree: now, de: 'Essai Un', mien: true, fichier: true, mime, titre: decodeURIComponent(q.headers['x-carnet-titre'] || ''), dossier: decodeURIComponent(q.headers['x-carnet-dossier'] || '') || 'Divers' });
      return json(r, { ok: true, id });
    }
    const b = JSON.parse((await corps(q)).toString() || '{}');
    if (ch === 'lu') { B.items.forEach(x => { if (x.id === b.id && x.pourMoi) x.lu = true; }); return json(r, { ok: true }); }
    if (ch === 'ajouter' && b.type === 'message') { if (!b.pour || b.pour === 'Essai Un') return json(r, { ok: false, reason: 'destinataire' }, 400); const id = ++B.id; B.items.push({ id, type: 'message', texte: b.texte, pour: b.pour, de: 'Essai Un', mien: true, pourMoi: false, lu: false, quand: now, cree: now }); return json(r, { ok: true, id }); }
    if (ch === 'ajouter') { const id = ++B.id; B.items.push(Object.assign({}, b, { id, quand: b.type === 'rdv' ? b.quand : b.type === 'anniv' ? b.mois * 100 + b.jour : now, cree: now, de: 'Essai Un', mien: true })); return json(r, { ok: true, id }); }
    if (ch === 'retirer') { B.items = B.items.filter(x => x.id !== b.id); return json(r, { ok: true }); }
    return json(r, { ok: false }, 404);
  }
  const f = path.join(DIR, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(ok => srv.listen(0, ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let echecs = 0, ok = 0; const v = (c, m) => { if (c) { ok++; console.log('✓', m); } else { echecs++; console.log('✗', m); } };
const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, permissions: ['microphone'] });
await ctx.route(/^https:\/\//, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>lecteur</title>' }));   /* lecteurs Deezer / Spotify : rien ne sort */
const p = await ctx.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('dialog', d => d.accept());
await p.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); localStorage.setItem('moncarnet.v1', JSON.stringify({ prenom: 'Test', contact: { nom: '', tel: '' }, aidant: '', photos: [], rappels: [], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] })); });
const etat = async quoi => {
  if (process.env.CAPTURES) await p.screenshot({ path: path.join(process.env.CAPTURES, quoi.replace(/[^a-z0-9]+/gi, '-') + '.png'), fullPage: true });   // pour regarder les écrans
  const m = await p.evaluate(() => ({ deb: document.documentElement.scrollWidth - innerWidth, petits: [...document.querySelectorAll('button,a.btn,input:not([type=hidden]),summary')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.height < 44; }).map(x => (x.id || x.className || x.tagName) + ':' + Math.round(x.getBoundingClientRect().height)) }));
  v(m.deb <= 0 && !m.petits.length, `${quoi} : rien ne déborde, boutons ≥ 44 px (${m.deb} px ${m.petits.slice(0, 3)})`);
};
const attendre = (s, t) => p.waitForSelector(s, { timeout: t || 5000 }).then(() => true).catch(() => false);

// 1. Pas membre : aucune trace de l'espace.
await p.goto(URL0); await p.waitForTimeout(600);
v(await p.locator('#commun-ouvrir').count() === 0, 'pas membre : pas de tuile « En commun »');
v(await p.locator('#prog').count() === 0, 'accueil : « Ce que mes proches voient » n’encombre plus l’accueil');
await p.click('#aide-btn'); v(await p.locator('details#vu summary').count() === 1 && !(await p.locator('details#vu').getAttribute('open') !== null), 'réglages : « Ce que mes proches voient » rangé, replié');
await p.click('details#vu summary'); v(/jours où vous avez joué/.test(await p.textContent('details#vu')), 'réglages : le bloc s’ouvre et dit ce que voient les proches'); await p.click('#r');
await p.click('#bou'); v(await attendre('#chrono') && /Geste 1 sur/.test(await p.textContent('.geste')), 'bouger assise : premier geste avec minuteur'); await etat('bouger');
await p.waitForTimeout(1300); v(+(await p.textContent('#chrono')) < 25, 'bouger : le minuteur descend');
await p.click('#suiv'); v(/Geste 2 sur/.test(await p.textContent('.geste')), 'bouger : « Geste suivant »'); await p.click('#r');
// 2. Membre : la tuile apparaît, l'espace s'ouvre sur 4 rubriques.
B.membre = true; await p.reload();
v(await attendre('#commun-ouvrir'), 'membre : tuile « En commun » à l’accueil');
v(!(await p.isVisible('#commun-nonlus')), 'accueil : pas de pastille rouge vide sans message');
v(!(await p.isVisible('#mus')), 'accueil : « Ma musique » pas en double (déjà une tuile)');
v(await p.evaluate(() => document.querySelector('#commun-messages').getBoundingClientRect().top < document.querySelector('#j-sudoku').getBoundingClientRect().top), 'accueil : la famille passe avant les jeux'); await etat('accueil membre');
v(await p.locator('#commun-messages').count() === 1 && await p.locator('#commun-musique').count() === 1 && await p.locator('#commun-photos').count() === 1, 'accueil : Messages, Ma musique, Mes photos en un geste');
await p.click('#commun-ouvrir'); v(await p.locator('[data-t]').count() === 8, 'espace : 8 rubriques (messages, musique, photos, notes, rendez-vous, anniversaires, contacts, vocaux)');
await etat('espace');
// 3. Note, avec un texte piégé qui doit rester du texte.
await p.click('[data-t="note"]'); await attendre('#c-ajout'); await etat('notes'); await p.click('#c-ajout');
await p.fill('[name=titre]', '<img src=x onerror="window.__pirate=1">Courses'); await p.fill('[name=texte]', 'Pain\nLait'); await etat('formulaire note');
await p.click('[type=submit]'); await attendre('.carte b');
await etat('notes avec une carte (Partager, Présenter, Retirer)');
v((await p.textContent('#c-liste')).includes('<img src=x'), 'note : le texte piégé s’affiche comme du texte'); v(!(await p.evaluate(() => window.__pirate)), 'note : aucun code exécuté');
await p.click('[data-a="presenter"]'); v(await attendre('.presenter .grand'), 'Présenter : plein écran avec le texte'); await p.click('.presenter .fermer');
v(await p.locator('.presenter').count() === 0, 'Présenter : « Fermer » referme');
// 4. Mise à jour automatique : une note écrite par un autre membre apparaît au retour sur l'écran.
B.items.push({ id: ++B.id, type: 'note', quand: Date.now() + 5, cree: Date.now(), de: 'Essai Deux', titre: 'Note de l’autre', texte: '' });
await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(500);
v((await p.textContent('#c-liste')).includes('Note de l’autre'), 'temps réel : la note d’un autre membre arrive toute seule');
// 5. Retirer.
const avant = B.items.length; await p.locator('[data-a="retirer"]').last().click(); await p.waitForTimeout(400);
v(B.items.length === avant - 1, 'Retirer : l’élément est retiré pour tout le monde');
// 6. Rendez-vous : lien http refusé, https accepté, bouton « Rejoindre » en un clic.
await p.click('#c-retour'); await p.click('[data-t="rdv"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire rendez-vous');
const dem = new Date(Date.now() + 3600 * 1000); const deux = n => ('0' + n).slice(-2);
await p.fill('[name=titre]', 'Appel famille'); await p.fill('[name=jour]', `${dem.getFullYear()}-${deux(dem.getMonth() + 1)}-${deux(dem.getDate())}`); await p.fill('[name=heure]', `${deux(dem.getHours())}:${deux(dem.getMinutes())}`);
await p.evaluate(() => { document.querySelector('[name=visio]').type = 'text'; }); await p.fill('[name=visio]', 'http://exemple.test/salle');
await p.click('[type=submit]'); await p.waitForTimeout(300); v(/https/.test(await p.textContent('#c-msg')), 'rendez-vous : un lien non https est refusé avec une phrase claire');
await p.fill('[name=visio]', 'https://meet.jit.si/essai-carnet'); await p.click('[type=submit]'); await attendre('a.rejoindre');
v(await p.getAttribute('a.rejoindre', 'href') === 'https://meet.jit.si/essai-carnet' && await p.getAttribute('a.rejoindre', 'target') === '_blank', 'rendez-vous : « Rejoindre » ouvre la visio en un clic'); await etat('rendez-vous');
// 7. L'accueil annonce le rendez-vous proche avec « Rejoindre ».
await p.click('#c-retour'); await p.click('#c-retour'); v(await attendre('#commun-proche a.rejoindre'), 'accueil : prochain rendez-vous en commun + « Rejoindre »');
// 8. Document (photo) rangé dans un dossier, ouvert en grand.
await p.click('#commun-ouvrir'); await p.click('[data-t="doc"]'); await attendre('#c-ajout'); await p.click('#c-ajout');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await p.setInputFiles('[name=f]', { name: 'facture.png', mimeType: 'image/png', buffer: png }); await p.fill('[name=dossier]', 'Papiers');
await p.click('[type=submit]'); await attendre('.c-dossier');
v((await p.textContent('.c-dossier summary')).includes('Papiers') && B.envois.some(e => e.type === 'doc' && e.mime === 'image/png'), 'document : envoyé et rangé dans son dossier'); await etat('documents');
await p.click('[data-a="voir"]'); v(await attendre('.presenter img'), 'document : « Ouvrir » montre la photo en grand'); await p.click('.presenter .fermer');
// 9. Vocal au micro (micro simulé du navigateur).
await p.click('#c-retour'); await p.click('[data-t="vocal"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire vocal');
await p.click('#c-micro'); await p.waitForTimeout(1200); await p.click('#c-micro'); v(await attendre('#c-ecoute audio'), 'vocal : enregistré, prêt à écouter avant l’envoi');
await p.click('[type=submit]'); await attendre('[data-a="ecouter"]');
v(B.envois.some(e => e.type === 'vocal' && /^audio\//.test(e.mime) && e.taille > 0), 'vocal : envoyé comme son');
await p.click('[data-a="ecouter"]'); v(await attendre('[id^="c-son-"] audio'), 'vocal : « Écouter » le lit');
// 9b. L'élément d'un autre membre : pas de bouton « Retirer » (le domaine refuse de toute façon : pas_auteur).
B.items.push({ id: ++B.id, type: 'vocal', quand: Date.now(), cree: Date.now(), de: 'Essai Deux', mien: false, fichier: true, mime: 'audio/webm', titre: 'Pas à moi' });
await p.click('#c-retour'); await p.click('[data-t="vocal"]'); await attendre('[data-a="ecouter"]');
await etat('vocaux avec des cartes (Écouter, Retirer)');
v(await p.locator('.carte', { hasText: 'Pas à moi' }).locator('[data-a="retirer"]').count() === 0 && await p.locator('[data-a="retirer"]').count() >= 1, 'l’élément d’un autre : pas de « Retirer » ; les miens : oui');
// 9c. Réglages remplis tout seuls (prénom, aidant, contact = Kevin et son numéro), sans écraser ce qui est déjà rempli.
const D0 = await p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')));
v(D0.prenom === 'Test' && D0.aidant === 'Kevin' && D0.contact.nom === 'Kevin' && D0.contact.tel === '+33 6 00 00 00 01', `réglages pré-remplis : prénom gardé, aidant et contact = Kevin + son numéro (${D0.aidant}/${D0.contact.nom})`);
// 9d. Lien direct vers l'arbre.
await p.click('#c-retour');
v(await p.getAttribute('#c-arbre', 'href') === 'https://arbre.kd-mc.com/' && await p.getAttribute('#c-arbre', 'target') === '_blank', 'tuile « L’arbre de la famille » : lien direct');
// 9e. Anniversaire de demain : ajouté, rappel « Demain » dans la liste et sur l'accueil.
const dm = new Date(Date.now() + 86400000);
const auj = new Date(); B.items.push({ type: 'anniv', id: 900, nom: 'Martin Kevin', jour: auj.getDate(), mois: auj.getMonth() + 1, annee: 0, rappel: 1, quand: (auj.getMonth() + 1) * 100 + auj.getDate(), cree: Date.now(), de: 'Essai Un', mien: true });
await p.click('[data-t="anniv"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire anniversaire');
await p.fill('[name=nom]', 'Essai Quatre'); await p.selectOption('[name=jour]', String(dm.getDate())); await p.selectOption('[name=mois]', String(dm.getMonth() + 1)); await p.fill('[name=annee]', '1960');
await p.click('[type=submit]'); await attendre('.carte b');
v(/Essai Quatre/.test(await p.textContent('#c-liste')) && /[Dd]emain/.test(await p.textContent('#c-liste')), 'anniversaire : ajouté, « demain » affiché'); await etat('anniversaires');
await p.click('#c-retour'); await p.click('#c-retour'); await attendre('#commun-ouvrir');
v(await attendre('#commun-anniv .rappel') && /Essai Quatre/.test(await p.textContent('#commun-anniv')), 'accueil : rappel 🎂 la veille de l’anniversaire');
// 9e2. Anniversaire du jour (ordre de Kevin 9.12) : nom complet, fête animée, appeler / SMS / WhatsApp / écrire dans l'app.
const k = '#commun-anniv [data-anniv="900"]';
v(/Martin Kevin/.test(await p.textContent(k)), 'anniversaire du jour : nom ET prénom affichés');
v(await attendre(k + ' a[href="tel:+33600000001"]'), 'anniversaire : « Appeler » avec le numéro de la famille');
v(/^sms:\+33600000001\?&body=Joyeux/.test(await p.getAttribute(k + ' a[href^="sms:"]', 'href') || ''), 'anniversaire : SMS avec les vœux déjà écrits');
v(/^https:\/\/wa\.me\/33600000001\?text=/.test(await p.getAttribute(k + ' a[href^="https://wa.me/"]', 'href') || ''), 'anniversaire : WhatsApp');
v(await p.locator(k + ' [data-ecrire="Kevin"]').count() === 1, 'anniversaire : « Lui écrire ici » (message par l’app)');
v(await p.locator('#commun-anniv [data-anniv]:not([data-anniv="900"]) a[href^="tel:"]').count() === 0, 'anniversaire : pas de numéro inventé pour quelqu’un sans contact');
await p.click(k + ' [data-fete]'); v(await p.locator('.c-fete span').count() >= 28, 'anniversaire : « Encore la fête » relance l’animation'); await etat('anniversaire du jour');
await p.click(k + ' [data-ecrire="Kevin"]'); await attendre('.c-puce.choisie');
v((await p.textContent('.c-puce.choisie')).trim().startsWith('Kevin'), 'anniversaire : « Lui écrire ici » ouvre les messages avec cette personne');
await p.click('#c-retour'); await attendre('#commun-ouvrir');
// 9f. Musique : chercher dans l'app, écouter un peu, garder dans une liste ; coller un lien Spotify ; lecteur dans l'app.
await p.click('#commun-ouvrir'); await p.click('[data-t="musique"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire musique');
await p.fill('#c-q', 'Trenet'); await p.click('#c-chercher'); v(await attendre('[data-prendre]'), 'musique : la recherche dans l’app montre des chansons');
await p.click('[data-extrait="0"]'); v(await p.getAttribute('#c-ext-0 iframe', 'src') === 'https://widget.deezer.com/widget/auto/track/3135556', 'musique : « Écouter un peu » ouvre le lecteur ici');
await p.fill('[name=liste]', 'Pour danser'); await p.click('[data-prendre="0"]'); await attendre('.c-puce[data-liste="Pour danser"]');
const m1 = B.items.find(x => x.type === 'musique'); v(m1 && m1.deezer === 3135556 && m1.liste === 'Pour danser', 'musique : « Je la garde » l’ajoute dans sa liste'); await etat('musique');
v(await p.locator('.c-puce[data-liste="Pour danser"]').count() === 1, 'musique : la liste « Pour danser » apparaît');
await p.click('[data-a="jouer"]'); v(await p.getAttribute('.c-lecteur', 'src') === 'https://widget.deezer.com/widget/auto/track/3135556', 'musique : « Écouter » joue dans l’app');
await p.click('#c-ajout'); await p.click('#c-form .c-plus summary'); await p.fill('[name=lien]', 'https://open.spotify.com/track/' + 'A'.repeat(22)); await p.click('#c-lire-lien'); await p.waitForTimeout(300);
v(await p.inputValue('[name=titre]') === 'Essai Spotify', 'lien Spotify collé : titre trouvé tout seul');
await p.selectOption('[name=album]', 'Papiers'); await p.click('#c-form [type=submit]'); await p.waitForTimeout(400);
const m2 = B.items.find(x => x.type === 'musique' && x.lien); v(m2 && m2.album === 'Papiers', 'lien Spotify : enregistré, rattaché à l’album « Papiers »');
v(await p.locator('.c-puce[data-liste=""]').count() === 1, 'musique : puce « Tout » pour revoir toutes les listes');
// 9f2. Diaporama de l'album avec sa musique.
await p.click('#c-retour'); await p.click('[data-t="doc"]'); await attendre('[data-diapo="Papiers"]'); await p.click('[data-diapo="Papiers"]');
v(await attendre('.presenter #c-diapo-img'), 'diaporama : les photos de l’album en grand');
v(/open\.spotify\.com\/embed\/track\//.test(await p.getAttribute('.c-diapo-son iframe', 'src') || ''), 'diaporama : la musique de l’album joue en même temps'); await etat('diaporama');
await p.click('.presenter .fermer');
// 9f3. Messages : écrire à Kevin ; un message reçu → pastille à l'accueil, lu à l'ouverture.
await p.click('#c-retour'); await p.click('[data-t="message"]'); await attendre('#c-ecrire');
v(await p.locator('.c-puce.choisie[data-avec="Kevin"]').count() === 1, 'messages : Kevin choisi d’office'); await etat('messages');
await p.fill('#c-ecrire textarea', '<img src=x onerror="window.__pirate=2">Coucou'); await p.click('#c-ecrire [type=submit]'); await attendre('.c-bulle.moi');
v(B.items.some(x => x.type === 'message' && x.pour === 'Kevin'), 'messages : envoyé à Kevin'); v((await p.textContent('#c-fil')).includes('<img src=x') && !(await p.evaluate(() => window.__pirate)), 'messages : le texte reste du texte');
B.items.push({ id: ++B.id, type: 'message', texte: 'Bonjour de Kevin', de: 'Kevin', pour: 'Essai Un', pourMoi: true, mien: false, lu: false, quand: Date.now(), cree: Date.now() });
await p.reload(); await attendre('#commun-messages');
v(await attendre('#commun-nonlus:not([hidden])') && (await p.textContent('#commun-nonlus')).trim() === '1', 'accueil : pastille « 1 message pas lu »');
await p.click('#commun-messages'); await attendre('.c-bulle.eux'); await p.waitForTimeout(400);
v(/Bonjour de Kevin/.test(await p.textContent('#c-fil')) && B.items.find(x => x.texte === 'Bonjour de Kevin').lu === true, 'messages : le message de Kevin s’affiche et passe « lu »');
await p.click('#c-retour'); await attendre('#commun-ouvrir'); await p.click('#commun-ouvrir'); await p.click('[data-t="note"]'); await attendre('#c-ajout');
// 9g. Contact ajouté à la main + Kevin en tête avec « Appeler ».
await p.click('#c-retour'); await p.click('[data-t="contact"]'); await attendre('#c-ajout');
v(await p.locator('#c-liste a[href="tel:+33600000001"]').count() === 1, 'contacts : Kevin en tête avec « Appeler »');
await p.click('#c-ajout'); await p.fill('[name=nom]', 'Essai Cinq'); await p.fill('[name=tel]', '06 00 00 00 02'); await p.click('[type=submit]'); await p.waitForTimeout(500);
v(await p.locator('#c-liste a[href^="tel:06"]').count() === 1, 'contact ajouté à la main : bouton « Appeler »'); await etat('contacts');
// 9h. Prendre un contact du téléphone : fiche .vcf (iPhone) et sélecteur du téléphone (Android), sans rien enregistrer tout seul.
await p.click('#c-ajout'); await attendre('#c-tel-vcf');
v(await p.locator('#c-tel-picker').count() === 0, 'contact du téléphone : sans sélecteur, pas de bouton « Prendre dans mes contacts »');
await p.setInputFiles('#c-tel-vcf', { name: 'essai.vcf', mimeType: 'text/vcard', buffer: Buffer.from('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Sept;Essai;;;\r\nFN:Essai Sept\r\nitem1.TEL;type=HOME:+33 1 00 00 00 00\r\nTEL;type=CELL:+33 6 00 00 00 07\r\nEND:VCARD\r\n') });
await p.waitForTimeout(300);
v(await p.inputValue('[name=nom]') === 'Essai Sept' && await p.inputValue('[name=tel]') === '+33 6 00 00 00 07', 'fiche .vcf : nom et portable repris dans le formulaire');
await p.click('#c-annuler'); await attendre('#c-ajout');
await p.evaluate(() => { navigator.contacts = { select: async () => [{ name: ['Essai Huit'], tel: ['+33 6 00 00 00 08'] }] }; });
await p.click('#c-ajout'); v(await attendre('#c-tel-picker'), 'sélecteur du téléphone présent : bouton « Prendre dans mes contacts »');
await p.click('#c-tel-picker'); await p.waitForTimeout(300);
v(await p.inputValue('[name=nom]') === 'Essai Huit' && await p.inputValue('[name=tel]') === '+33 6 00 00 00 08', 'sélecteur du téléphone : nom et numéro repris');
await p.click('#c-annuler'); await attendre('#c-ajout');
v(await p.locator('#c-liste a[href^="tel:+33600000008"]').count() === 0, 'rien n’est enregistré sans « Enregistrer »'); await etat('contact du téléphone');
// 10. « Qui a accès » : invisible pour un membre, réservé à l'admin ; le domaine dit si le compte existe.
await p.click('#c-retour'); v(await p.locator('#c-membres').count() === 0, 'membre simple : pas de bouton « Qui a accès »');
B.admin = true; B.membres = [{ nom: 'Essai Trois', lie: false, compte: true }]; B.comptes.push('essai trois'); await p.reload(); await attendre('#commun-ouvrir'); await p.click('#commun-ouvrir');
v(await p.locator('#c-membres').count() === 1 && !(await p.isVisible('#c-membres')), 'admin : « Qui a accès » rangé dans un repli discret'); await p.click('details.c-plus summary'); v(await attendre('#c-membres'), 'admin : bouton « Qui a accès »'); await p.click('#c-membres'); await attendre('#c-form-m'); await etat('qui a accès');
await p.fill('[name=nom]', 'Seul'); await p.click('#c-form-m [type=submit]'); await p.waitForTimeout(300);
v(/prénom ET le nom/.test(await p.textContent('#c-msg')), 'qui a accès : un prénom seul est refusé avec une phrase claire');
await p.fill('[name=nom]', 'Essai Deux'); await p.click('#c-form-m [type=submit]'); await p.waitForTimeout(400);
v(/connaît son compte/.test(await p.textContent('#c-msg')) && /compte trouvé/.test(await p.textContent('#c-liste')), 'qui a accès : compte trouvé, dit en clair');
await p.fill('[name=nom]', '<b>Sans</b> Compte'); await p.click('#c-form-m [type=submit]'); await p.waitForTimeout(400);
v(/pas encore de compte/.test(await p.textContent('#c-liste')) && (await p.textContent('#c-liste')).includes('<b>Sans</b>'), 'qui a accès : pas de compte → « pas encore », nom affiché comme du texte');
v(await p.locator('[data-m="relier"]').count() === 1, 'qui a accès : compte trouvé mais pas relié → bouton « Relier »');
await p.click('[data-m="relier"]'); await p.waitForTimeout(400);
v(B.membres.find(x => x.nom === 'Essai Trois').lie === true && /Relié/.test(await p.textContent('#c-msg')) && await p.locator('[data-m="relier"]').count() === 0, 'qui a accès : « Relier » relie le compte');
for (const n of ['Essai Trois', '<b>Sans</b> Compte']) { await p.locator(`[data-m="retirer"][data-nom="${n.replace(/"/g, '\\"')}"]`).click(); await p.waitForTimeout(400); }
v(B.membres.length === 1 && B.membres[0].nom === 'Essai Deux', 'qui a accès : « Retirer » enlève l’accès');
// 10b. La fête du jour (Kevin 9.12 : « donne la fête du jour avec la date, va plus loin ») : carte datée à l'accueil, écran « Maintenant »,
// et « Bonne fête » pour un contact dont le prénom est fêté aujourd'hui ou demain (prénoms lus dans fetes.js : le test marche chaque jour).
{
  const F = await p.evaluate(() => { const a = new Date(), d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), M = window.MonCarnetFetes;
    return M ? { du: M.du(a), auj: M.prenoms(a), dem: M.prenoms(d).filter(x => M.prenoms(a).indexOf(x) < 0) } : null; });
  v(F && F.du.length > 0, `fête du jour : fetes.js chargé (${F ? F.du.join(', ') : 'absent'})`);
  const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
  if (F && F.auj.length) B.items.push({ id: ++B.id, type: 'contact', nom: maj(F.auj[0]) + ' Essai', tel: '+33 6 00 00 00 09', quand: 1, cree: 1, de: 'Essai Un', mien: true });
  if (F && F.dem.length) B.items.push({ id: ++B.id, type: 'contact', nom: maj(F.dem[0]) + ' Demain', tel: '', quand: 1, cree: 1, de: 'Essai Un', mien: true });
  B.items.push({ id: ++B.id, type: 'contact', nom: 'Zzqx Personne', tel: '+33 6 00 00 00 10', quand: 1, cree: 1, de: 'Essai Un', mien: true });
  await p.reload(); await attendre('#commun-ouvrir');
  const fj = await p.textContent('#fete-jour').catch(() => '');
  const d0 = new Date(), mois = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  v(/Fête du jour/.test(fj) && fj.includes(d0.getDate() + ' ' + mois[d0.getMonth()]) && F && F.du.every(n => fj.includes(n)), 'accueil : carte « Fête du jour » avec la date et les saints');
  v(await attendre('#commun-fetes .c-fete-carte'), 'accueil : carte « Bonne fête » pour un proche fêté');
  const tf = await p.textContent('#commun-fetes');
  v(F && tf.includes(maj(F.auj[0]) + ' Essai') && /Aujourd’hui/.test(tf), 'bonne fête : nom complet du contact fêté aujourd’hui');
  v(!/Zzqx/.test(tf), 'bonne fête : personne d’autre (pas de fête inventée)');
  v(/^sms:\+33600000009\?&body=Bonne%20f/.test(await p.getAttribute('#commun-fetes a[href^="sms:"]', 'href') || ''), 'bonne fête : SMS avec « Bonne fête » déjà écrit');
  v(await p.locator('#commun-fetes a[href="tel:+33600000009"]').count() === 1, 'bonne fête : « Appeler »');
  if (F && F.dem.length) v(tf.includes(maj(F.dem[0]) + ' Demain') && /Demain/.test(tf), 'bonne fête : prévient la veille');
  await etat('fête du jour');
  await p.click('#mnt'); await attendre('.grand-heure');
  const mt = await p.textContent('#app');
  v(/Fête du jour/.test(mt) && F && F.du.every(n => mt.includes(n)), 'écran « Maintenant » : la fête du jour');
  await p.click('#r'); await attendre('#commun-ouvrir');
}
// 10c. « ➕ Ajouter » sur l'accueil (Kevin 9.12 : « pouvoir tous ajouter manuellement anniversaires, personnes, tel… au plus simple,
// clairement expliqué, épuré ») : un bouton, cinq choix expliqués d'une ligne, le formulaire, et « Retour » ramène à l'accueil.
{
  v(await attendre('#commun-ajouter'), 'accueil : bouton « ➕ Ajouter » pour tous');
  await p.click('#commun-ajouter'); await attendre('[data-ajout]');
  const choix = await p.$$eval('[data-ajout]', l => l.map(b => ({ t: b.getAttribute('data-ajout'), x: b.textContent, h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().right })));
  v(['anniv', 'contact', 'rdv', 'note', 'doc'].every(t => choix.some(c => c.t === t)) && choix.length === 5, `ajouter : 5 choix (${choix.map(c => c.t)})`);
  v(choix.every(c => c.h >= 44) && choix.every(c => c.w <= (p.viewportSize() || { width: 9999 }).width + 1), 'ajouter : choix ≥ 44 px, rien ne déborde');
  v(/rappel/.test(choix.find(c => c.t === 'anniv').x) && /téléphone/.test(choix.find(c => c.t === 'contact').x), 'ajouter : chaque choix expliqué en une ligne');
  if (B.items.some(x => x.type === 'anniv')) { await p.waitForFunction(() => /Prochain noté/.test((document.getElementById('c-prochain-anniv') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {}); v(/Prochain noté : .+ · \d+ noté/.test(await p.textContent('#c-prochain-anniv')), 'ajouter : info utile, le prochain anniversaire déjà noté'); }
  await etat('ajouter le choix');
  await p.click('[data-ajout="anniv"]'); await attendre('#c-form');
  await p.fill('#c-form [name=nom]', 'Paul Martin'); await p.selectOption('#c-form [name=jour]', '3'); await p.selectOption('#c-form [name=mois]', '5');
  await p.click('#c-form [type=submit]'); await p.waitForFunction(() => /Paul Martin/.test((document.getElementById('c-liste') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
  v(B.items.some(x => x.type === 'anniv' && x.nom === 'Paul Martin' && x.jour === 3 && x.mois === 5), 'ajouter : anniversaire enregistré (nom, jour, mois)');
  await p.click('#c-retour'); v(await attendre('#commun-ajouter'), 'ajouter : « Retour » ramène à l’accueil');
  await p.click('#commun-ajouter'); await attendre('[data-ajout]'); await p.click('[data-ajout="contact"]'); await attendre('#c-form');
  v(await p.locator('#c-tel-vcf-l').count() === 1, 'ajouter une personne : « Choisir une fiche contact » du téléphone proposé');
  await p.fill('#c-form [name=nom]', 'Essai Voisine'); await p.fill('#c-form [name=tel]', '+33 6 00 00 00 11');
  await p.click('#c-form [type=submit]'); await p.waitForFunction(() => /Essai Voisine/.test((document.getElementById('c-liste') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
  v(B.items.some(x => x.type === 'contact' && x.nom === 'Essai Voisine' && x.tel === '+33 6 00 00 00 11'), 'ajouter : personne et téléphone enregistrés');
  await p.click('#c-retour'); await attendre('#commun-ajouter');
  await p.click('#commun-ajouter'); await attendre('[data-ajout]'); await p.click('[data-ajout="rdv"]'); await attendre('#c-form');
  await p.click('#c-annuler'); await attendre('#c-liste'); await p.click('#c-retour');
  v(await attendre('#commun-ajouter'), 'ajouter : « Annuler » puis « Retour » ramène à l’accueil');
  await etat('ajouter');
}
// 11. Le cache hors ligne ne garde jamais une donnée du domaine.
await p.waitForTimeout(800);
const cles = await p.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) out.push(new URL(q.url).pathname); return out; });
v(cles.length > 0 && !cles.some(x => x.startsWith('/__')), `cache hors ligne : ${cles.length} fichiers de l’app, aucune donnée /__`);
v(!erreurs.length, `aucune erreur JavaScript (${erreurs.slice(0, 2)})`);
await b.close(); srv.close();
console.log(`\n${ok} ✓  ${echecs} ✗`); process.exit(echecs ? 1 : 0);
