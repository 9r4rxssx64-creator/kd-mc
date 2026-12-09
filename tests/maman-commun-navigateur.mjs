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
    if (ch.startsWith('fichier/')) { const f = B.fichiers[ch.slice(8)]; if (!f) return json(r, { ok: false }, 404); r.writeHead(200, { 'content-type': f.mime }); return r.end(f.octets); }
    const now = Date.now();
    if (ch === 'envoyer') {
      const o = await corps(q); const id = ++B.id; const mime = q.headers['content-type'].split(';')[0];
      B.fichiers[id] = { mime, octets: o }; B.envois.push({ type: q.headers['x-carnet-type'], mime, taille: o.length });
      B.items.push({ id, type: q.headers['x-carnet-type'], quand: now, cree: now, de: 'Essai Un', mien: true, fichier: true, mime, titre: decodeURIComponent(q.headers['x-carnet-titre'] || ''), dossier: decodeURIComponent(q.headers['x-carnet-dossier'] || '') || 'Divers' });
      return json(r, { ok: true, id });
    }
    const b = JSON.parse((await corps(q)).toString() || '{}');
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
const p = await ctx.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('dialog', d => d.accept());
await p.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); localStorage.setItem('moncarnet.v1', JSON.stringify({ prenom: 'Test', contact: { nom: '', tel: '' }, aidant: '', photos: [], rappels: [], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] })); });
const etat = async quoi => {
  const m = await p.evaluate(() => ({ deb: document.documentElement.scrollWidth - innerWidth, petits: [...document.querySelectorAll('button,a.btn,input:not([type=hidden]),summary')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.height < 44; }).map(x => (x.id || x.className || x.tagName) + ':' + Math.round(x.getBoundingClientRect().height)) }));
  v(m.deb <= 0 && !m.petits.length, `${quoi} : rien ne déborde, boutons ≥ 44 px (${m.deb} px ${m.petits.slice(0, 3)})`);
};
const attendre = (s, t) => p.waitForSelector(s, { timeout: t || 5000 }).then(() => true).catch(() => false);

// 1. Pas membre : aucune trace de l'espace.
await p.goto(URL0); await p.waitForTimeout(600);
v(await p.locator('#commun-ouvrir').count() === 0, 'pas membre : pas de tuile « En commun »');
// 2. Membre : la tuile apparaît, l'espace s'ouvre sur 4 rubriques.
B.membre = true; await p.reload();
v(await attendre('#commun-ouvrir'), 'membre : tuile « En commun » à l’accueil'); await etat('accueil membre');
await p.click('#commun-ouvrir'); v(await p.locator('[data-t]').count() === 7, 'espace : 7 rubriques (notes, rendez-vous, vocaux, documents, anniversaires, musique, contacts)'); await etat('espace');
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
await p.click('[data-t="anniv"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire anniversaire');
await p.fill('[name=nom]', 'Essai Quatre'); await p.selectOption('[name=jour]', String(dm.getDate())); await p.selectOption('[name=mois]', String(dm.getMonth() + 1)); await p.fill('[name=annee]', '1960');
await p.click('[type=submit]'); await attendre('.carte b');
v(/Essai Quatre/.test(await p.textContent('#c-liste')) && /[Dd]emain/.test(await p.textContent('#c-liste')), 'anniversaire : ajouté, « demain » affiché'); await etat('anniversaires');
await p.click('#c-retour'); await p.click('#c-retour'); await attendre('#commun-ouvrir');
v(await attendre('#commun-anniv .rappel') && /Essai Quatre/.test(await p.textContent('#commun-anniv')), 'accueil : rappel 🎂 la veille de l’anniversaire');
// 9f. Musique : sans lien → « Chercher sur Spotify » ; avec lien https → « Écouter ».
await p.click('#commun-ouvrir'); await p.click('[data-t="musique"]'); await attendre('#c-ajout'); await p.click('#c-ajout'); await etat('formulaire musique');
await p.fill('[name=titre]', 'La Mer'); await p.fill('[name=artiste]', 'Trenet'); await p.click('[type=submit]'); await attendre('.carte b');
const spot = await p.locator('#c-liste a[href*="open.spotify.com/search/"]').count();
v(spot >= 1, 'musique sans lien : bouton « Chercher sur Spotify »'); await etat('musique');
// 9g. Contact ajouté à la main + Kevin en tête avec « Appeler ».
await p.click('#c-retour'); await p.click('[data-t="contact"]'); await attendre('#c-ajout');
v(await p.locator('#c-liste a[href="tel:+33600000001"]').count() === 1, 'contacts : Kevin en tête avec « Appeler »');
await p.click('#c-ajout'); await p.fill('[name=nom]', 'Essai Cinq'); await p.fill('[name=tel]', '06 00 00 00 02'); await p.click('[type=submit]'); await p.waitForTimeout(500);
v(await p.locator('#c-liste a[href^="tel:06"]').count() === 1, 'contact ajouté à la main : bouton « Appeler »'); await etat('contacts');
// 10. « Qui a accès » : invisible pour un membre, réservé à l'admin ; le domaine dit si le compte existe.
await p.click('#c-retour'); v(await p.locator('#c-membres').count() === 0, 'membre simple : pas de bouton « Qui a accès »');
B.admin = true; B.membres = [{ nom: 'Essai Trois', lie: false, compte: true }]; B.comptes.push('essai trois'); await p.reload(); await attendre('#commun-ouvrir'); await p.click('#commun-ouvrir');
v(await attendre('#c-membres'), 'admin : bouton « Qui a accès »'); await p.click('#c-membres'); await attendre('#c-form-m'); await etat('qui a accès');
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
// 11. Le cache hors ligne ne garde jamais une donnée du domaine.
await p.waitForTimeout(800);
const cles = await p.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) out.push(new URL(q.url).pathname); return out; });
v(cles.length > 0 && !cles.some(x => x.startsWith('/__')), `cache hors ligne : ${cles.length} fichiers de l’app, aucune donnée /__`);
v(!erreurs.length, `aucune erreur JavaScript (${erreurs.slice(0, 2)})`);
await b.close(); srv.close();
console.log(`\n${ok} ✓  ${echecs} ✗`); process.exit(echecs ? 1 : 0);
