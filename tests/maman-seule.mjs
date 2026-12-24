// Mon Carnet « toute seule » : proches, rappels et agenda préparés à distance arrivent seuls ; un seul bouton pour les rappels ;
// notification reçue application fermée (vrai service worker) ; réglage à distance par l'admin. Faux /__carnet en mémoire, données inventées.
// MAMAN_DIR=<ancienne version> doit être rouge.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const dans = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); };
const S = { admin: false, profil: { favoris: [{ nom: 'Sœur <b>Essai</b>', tel: '+33611111111' }], rappels: [{ heure: '08:30', texte: 'Petit déjeuner' }], rdv: [], maj: 5 }, abonnes: [], essais: 0, whoami: 0, envois: 0, adminRecu: [],
  ics: `BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:${dans(1)}T100000\nSUMMARY:Coiffeur <i>x</i>\nEND:VEVENT\nEND:VCALENDAR\n` };
const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), json = (o, st) => { r.writeHead(st || 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  let c = ''; for await (const d of q) c += d; const b = c ? JSON.parse(c) : {};
  if (u.pathname === '/__sso/whoami') { S.whoami++; return json({ ok: true }); }
  if (u.pathname.startsWith('/__carnet/')) {
    const ch = u.pathname.slice(10);
    if (ch === 'moi') return json({ ok: true, membre: true, admin: S.admin, ...(S.apercu ? { apercu: 'membre' } : {}), nom: 'Essai Un' });
    if (ch === 'profil' && q.method === 'GET') return json(Object.assign({ ok: true }, S.profil));
    if (ch === 'profil') { S.envois++; S.taille = Math.max(S.taille || 0, c.length);
      if (S.pendant) { S.profil = S.pendant; S.pendant = null; }   /* Kevin règle pile à ce moment-là */
      if (b.maj !== S.profil.maj) { S.refus = (S.refus || 0) + 1; return json({ ok: false, reason: 'change' }, 409); }
      S.profil = { favoris: b.favoris.slice(0, 20).filter(x => !/^0{4}/.test(x.tel)), rappels: b.rappels.slice(0, 20), rdv: b.rdv, maj: S.profil.maj + 1 };
      return json({ ok: true, maj: S.profil.maj, favoris: S.profil.favoris, rappels: S.profil.rappels }); }
    if (ch === 'agenda') return json({ ok: true, lie: true, ics: S.ics, ts: Date.now(), etat: 'ok' });
    if (ch === 'push-cle') return json({ ok: true, cle: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U' });
    if (ch === 'push-abonner') { S.abonnes.push(b); return json({ ok: true, actif: true }); }
    if (ch === 'push-essai') { S.essais++; return json({ ok: true, envoyes: 1 }); }
    if (ch === 'admin/membres') return json({ ok: true, membres: [{ nom: 'Essai Un', lie: true, compte: true }] });
    if (ch === 'admin/etat') return json({ ok: true, favoris: S.profil.favoris, rappels: S.profil.rappels, rdv: 1, maj: 1, agenda: { lie: false, ts: 0, etat: '' }, appareils: 1, vu: u.searchParams.get('cle') });
    if (ch.startsWith('admin/')) { S.adminRecu.push([ch, b]); if (ch === 'admin/agenda' && /mauvais/.test(b.url)) return json({ ok: false, reason: 'site' }, 400); return json({ ok: true, lie: true, evenements: 4 }); }
    if (ch === 'famille') return json({ ok: true, moi: 'Essai Un', personnes: [] });
    return json({ ok: true, items: [], n: 0 });
  }
  const f = path.join(DIR, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(ok => srv.listen(0, ok)); const U = `http://localhost:${srv.address().port}/`;
let ok = 0, ko = 0; const v = (c, m) => { if (c) { ok++; console.log('✓', m); } else { ko++; console.log('✗', m); } };
const b = await chromium.launch(), err = [];
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) ';
const FAUX = perm => { let e = perm; window.__etat = x => { e = x; };
  Object.defineProperty(Notification, 'permission', { get: () => e }); Notification.requestPermission = async () => { window.__demande = 1; return (e = window.__reponse || 'granted'); };
  PushManager.prototype.subscribe = async function (o) { window.__opt = o; return { toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'a', auth: 'b' } }) }; };
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {}; };
async function tel(ua, perm, base) {
  const ctx = await b.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, userAgent: UA + ua });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(FAUX, perm);
  await p.addInitScript(o => { if (!localStorage.getItem('moncarnet.v1')) localStorage.setItem('moncarnet.v1', JSON.stringify(o)); }, Object.assign({ prenom: 'Test', contact: { nom: 'Kevin', tel: '+33600000001' }, aidant: 'Kevin', photos: [], rappels: [], favoris: [{ nom: 'Voisine', tel: '0622222222' }], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] }, base || {}));
  await p.goto(U); await p.waitForTimeout(900); return p;
}
const garde = p => p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')));
try {
  // 1. Samsung Internet, premier lancement
  let p = await tel('SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36', 'default');
  v(await p.locator('#seule-ok').count() === 0 && await p.locator('#instb').isVisible(), 'une seule chose à la fois : d’abord l’icône');
  await p.click('#instb'); v(/Ajouter la page à/.test(await p.textContent('#instd')), 'les bons gestes pour Samsung Internet');
  let D = await garde(p);
  v(D.favoris.map(c => c.tel).sort().join() === '+33611111111,0622222222', 'proches préparés par Kevin réunis avec les siens');
  v(D.rappels.length === 1 && D.rappels[0].heure === '08:30' && !!D.rappels[0].id, 'rappel du jour préparé par Kevin arrivé');
  v(/Coiffeur <i>x<\/i>/.test(await p.textContent('.carte.rappel')), 'rendez-vous de l’agenda affiché, texte échappé');
  v(S.profil.rdv.length === 1 && S.profil.rdv[0].h === '10:00' && S.profil.favoris.length === 2, 'le domaine reçoit ses rendez-vous (pour sonner) et ses proches');
  v(S.whoami === 1, 'connexion prolongée une fois par jour');
  await p.click('#instf'); await p.waitForSelector('#seule-ok');
  v(await p.locator('#inst').count() === 0, 'icône faite → le bouton des rappels prend la place');
  const h = await p.locator('#seule-ok').boundingBox(); v(h.height >= 44 && h.x >= 0 && h.x + h.width <= 375, 'grand bouton, rien ne déborde');
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
  await p.click('#seule-ok'); await p.waitForFunction(() => /C’est fait/.test(document.querySelector('#seule-tuile').textContent));
  v(S.abonnes.length === 1 && !!S.abonnes[0].tz && S.abonnes[0].sub.endpoint.startsWith('https://fcm'), 'un seul toucher : téléphone inscrit avec son fuseau');
  await p.waitForTimeout(200); v(S.essais === 1, 'une notification d’essai part aussitôt');
  const n = S.envois; await p.reload(); await p.waitForTimeout(900);
  v(S.envois === n && S.whoami === 1, 'rien n’est renvoyé si rien n’a changé');
  v(await p.locator('#instb').count() === 0, 'la carte d’installation ne revient pas');
  // Kevin change à distance pendant qu'elle a ajouté un proche : on garde les deux ; puis il retire, elle suit
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moncarnet.v1')); d.favoris.push({ nom: 'Docteur', tel: '0493000000' }); localStorage.setItem('moncarnet.v1', JSON.stringify(d)); });
  S.profil = { favoris: [{ nom: 'Nouveau', tel: '0644444444' }], rappels: [], rdv: [], maj: 900 };
  await p.reload(); await p.waitForTimeout(900); D = await garde(p);
  v(D.favoris.some(c => c.tel === '0644444444') && D.favoris.some(c => c.tel === '0493000000'), 'ajout de Kevin et ajout sur le téléphone : aucun perdu');
  S.profil = { favoris: [{ nom: 'Nouveau', tel: '0644444444' }], rappels: [], rdv: [], maj: 2000 };
  await p.reload(); await p.waitForTimeout(900); D = await garde(p);
  v(D.favoris.length === 1 && D.favoris[0].tel === '0644444444', 'un proche retiré par Kevin disparaît du téléphone');
  // Kevin règle pendant l'envoi du téléphone : refus, relecture, les deux gardés ; et une ligne que le domaine ne garde pas reste
  const ajoute = l => p.evaluate(l => { const d = JSON.parse(localStorage.getItem('moncarnet.v1')); d.favoris = d.favoris.concat(l); localStorage.setItem('moncarnet.v1', JSON.stringify(d)); }, l);
  await ajoute([{ nom: 'SAMU', tel: '15' }, { nom: 'Bizarre', tel: '00001' }]); S.refus = 0;
  S.pendant = { favoris: [{ nom: 'Nouveau', tel: '0644444444' }, { nom: 'Pharmacie', tel: '0655555555' }], rappels: [{ heure: '12:00', texte: 'Déjeuner' }], rdv: [], maj: 3000 };
  await p.reload(); await p.waitForTimeout(900); D = await garde(p); const tels = l => l.map(c => c.tel).sort().join();
  v(S.refus === 1 && tels(D.favoris) === '00001,0644444444,0655555555,15' && D.rappels.length === 1, 'Kevin règle pendant l’envoi : rien d’écrasé, des deux côtés');
  v(tels(S.profil.favoris) === '0644444444,0655555555,15' && S.profil.rappels.length === 1, 'le domaine a les deux, numéro court compris');
  S.profil = { favoris: [{ nom: 'Nouveau', tel: '0644444444' }], rappels: [], rdv: [], maj: 4000 };
  await p.reload(); await p.waitForTimeout(900); D = await garde(p);
  v(tels(D.favoris) === '00001,0644444444', 'une ligne que le domaine n’a jamais gardée n’est pas perdue');
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moncarnet.v1')); d.rdv = Array.from({ length: 120 }, (_, i) => ({ id: i, d: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), h: '10:00', t: 'Rendez-vous très long '.repeat(20) + i })); localStorage.setItem('moncarnet.v1', JSON.stringify(d)); });
  S.taille = 0; await p.reload(); await p.waitForTimeout(900); v(S.taille > 1000 && S.taille < 16 * 1024 * 0.8, 'agenda très rempli : l’envoi reste sous la limite du domaine (' + S.taille + ')');
  await p.context().close();
  // 2. refus
  p = await tel('Chrome/121.0.0.0 Mobile Safari/537.36', 'denied', { instFait: 1 });
  v(/Appelez Kevin/.test(await p.textContent('#seule-tuile')) && await p.locator('#seule-ok').count() === 0, 'rappels refusés : une phrase simple');
  await p.context().close();
  // 3. ouvert dans Facebook / Messenger
  p = await tel('Version/4.0 Chrome/121.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440]', 'default');
  v((await p.getAttribute('#seule-chrome', 'href')).startsWith('intent://') , 'dans Messenger : « Ouvrir dans Chrome »');
  await p.context().close();
  // 4. Kevin règle à distance
  S.admin = true; S.profil = { favoris: [{ nom: 'A <b>', tel: '0611111111' }], rappels: [], rdv: [], maj: 1 }; const env0 = S.envois;
  p = await tel('Chrome/121.0.0.0 Mobile Safari/537.36', 'default', { instFait: 1 });
  v(await p.locator('#seule-ok').count() === 0 && S.envois === env0, 'chez l’admin : ni bouton ni envoi de son carnet');
  await p.evaluate(() => window.MonCarnetCommun.ouvrir()); await p.waitForTimeout(400);
  await p.click('details.c-plus summary'); await p.click('#c-membres'); await p.click('[data-m=regler]'); await p.waitForSelector('#r-ag');
  if (process.env.CAPTURE2) await p.screenshot({ path: process.env.CAPTURE2, fullPage: true });
  v(await p.getAttribute('#r-ag input', 'type') === 'password', 'le lien secret ne s’affiche pas');
  await p.fill('#r-ag input', 'https://mauvais.example/x'); await p.click('#r-ag [type=submit]'); await p.waitForTimeout(300);
  v(/pas un lien Google/.test(await p.textContent('#app')), 'mauvais lien : la raison est dite');
  await p.fill('#r-ag input', 'https://calendar.google.com/calendar/ical/x/basic.ics'); await p.click('#r-ag [type=submit]'); await p.waitForTimeout(400);
  v(/4 rendez-vous lus/.test(await p.textContent('#app')) && !(await p.content()).includes('basic.ics'), 'agenda relié, lien jamais réaffiché');
  await p.fill('#r-pr [name=fav]', 'Sabrina, 06 11 22 33 44\nDocteur Martin +33 4 93 00 00 00\nSAMU, 15'); await p.fill('#r-pr [name=rap]', '8h30 Petit déjeuner\n20:00, Fermer les volets'); await p.click('#r-pr [type=submit]'); await p.waitForTimeout(400);
  const env = S.adminRecu.find(x => x[0] === 'admin/profil');
  v(env && env[1].nom === 'Essai Un' && env[1].favoris.length === 3 && env[1].favoris[2].tel === '15' && env[1].rappels.map(r => r.heure).join() === '08:30,20:00', 'proches et rappels envoyés pour elle');
  await p.fill('#r-pr [name=rap]', '25:90 rien'); await p.click('#r-pr [type=submit]'); v(/Ligne à corriger/.test(await p.textContent('#app')), 'ligne mal écrite signalée');
  await p.click('#r-essai'); await p.waitForTimeout(300); v(S.adminRecu.some(x => x[0] === 'admin/push-essai'), 'rappel d’essai à distance');
  const petits = await p.evaluate(() => [...document.querySelectorAll('#app button, #app input, #app textarea')].filter(e => e.offsetHeight && e.offsetHeight < 44).length); v(petits === 0, 'cibles d’au moins 44 px');
  v(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne déborde (375 px)');
  await p.context().close();
  // 5. vrai service worker, message simulé
  const ctx = await b.newContext(); await ctx.grantPermissions(['notifications'], { origin: U.slice(0, -1) }); p = await ctx.newPage(); await p.goto(U);
  await p.evaluate(() => navigator.serviceWorker.ready); const sw = ctx.serviceWorkers()[0];
  const notes = await sw.evaluate(async () => { const l = []; self.registration.showNotification = async (t, o) => { l.push(t + '|' + o.body); };
    self.dispatchEvent(new PushEvent('push', { data: JSON.stringify({ title: 'Rendez-vous', body: 'Coiffeur à 10:00', tag: 't1' }) })); self.dispatchEvent(new PushEvent('push', { data: 'pas du json' })); await new Promise(r => setTimeout(r, 300)); return l; });
  v(notes.join(';') === 'Rendez-vous|Coiffeur à 10:00;Mon Carnet|', 'le service worker affiche la notification reçue, même mal formée : ' + notes.join(';'));
} catch (e) { v(false, 'arrêt : ' + String(e.message).split('\n')[0]); }
v(err.length === 0, 'aucune erreur de page ' + err.join('|'));
await b.close(); srv.close(); console.log(`maman-seule : ${ok} ✓ · ${ko} ✗`); process.exit(ko ? 1 : 0);
