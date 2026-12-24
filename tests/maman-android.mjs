// Mon Carnet sur un Samsung / Android : installation, proches à appeler, agenda qui se répète. Vrai Chromium Android, aucune donnée réelle.
// MAMAN_DIR=<ancien dossier> doit rendre ce contrôle rouge.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
await new Promise(ok => srv.listen(0, ok)); const U = `http://127.0.0.1:${srv.address().port}/`;
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
// 1. manifest installable sur Android
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.webmanifest'), 'utf8'));
const tailles = (man.icons || []).filter(i => i.type === 'image/png').map(i => i.sizes + ':' + i.purpose);
v(tailles.includes('192x192:any') && tailles.includes('512x512:any'), 'icônes PNG 192 et 512');
v(tailles.includes('512x512:maskable'), 'icône ronde (maskable) pour Samsung');
v(!!man.id, 'identifiant de l’application');
for (const i of man.icons) if (i.type === 'image/png') v(fs.existsSync(path.join(DIR, i.src)), 'fichier présent : ' + i.src);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', acceptDownloads: true });
const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
await p.addInitScript(() => {
  window.speechSynthesis && (window.speechSynthesis.speak = () => {});
  // faux sélecteur de contacts Android (plusieurs d'un coup)
  Object.defineProperty(navigator, 'contacts', { value: { select: async (props, o) => { window.__pick = o; return [{ name: ['Sabrina'], tel: ['06 11 22 33 44'] }, { name: ['Docteur Martin'], tel: ['04 93 00 00 00'] }]; } } });
});
await p.goto(U);
await p.evaluate(() => localStorage.setItem('moncarnet.v1', JSON.stringify({ prenom: 'Test', contact: { nom: 'Kevin', tel: '+33 6 00 00 00 01' }, aidant: '', photos: [], rappels: [], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] })));
await p.reload();
// 2. installation : bouton simple + pas à pas Samsung
v(await p.locator('#instb').count() === 1, 'bouton « Mettre sur mon écran » visible');
await p.click('#instb'); const pas = await p.textContent('#instd');
v(/Ajouter à l’écran d’accueil/.test(pas) && /trois petits points/.test(pas), 'pas à pas pour Samsung');
// avec l'invite du navigateur : un seul toucher la déclenche
await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__invite = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });
await p.click('#instb'); v(await p.evaluate(() => window.__invite) === 1, 'l’invite d’installation du navigateur s’ouvre');
// 3. proches : appeler + écrire
v(await p.locator('a[href^="tel:"]').count() === 1 && await p.locator('a[href^="sms:"]').count() === 1, 'un proche : Appeler + Écrire');
await p.click('#aide-btn');
v(await p.locator('#favp').count() === 1, 'choisir dans les contacts du téléphone proposé');
await p.click('#favp'); await p.waitForSelector('[data-f]');
v(await p.evaluate(() => window.__pick && window.__pick.multiple === true), 'plusieurs contacts d’un coup');
const liste = await p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')).favoris.map(c => c.nom));
v(liste.join() === 'Sabrina,Docteur Martin', 'les favoris sont gardés : ' + liste);
// 4. agenda qui se répète (Google / Samsung)
const demain = new Date(Date.now() + 864e5), f = d => d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
const sans = new Date(Date.now() + 8 * 864e5);
const ics = `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:${f(demain)}T100000\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE:${f(sans)}T100000\r\nSUMMARY:Kiné\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:${f(demain)}\r\nSUMMARY:Médecin\r\nEND:VEVENT\r\nEND:VCALENDAR`;
await p.locator('#ics').setInputFiles({ name: 'a.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) });
await p.waitForTimeout(300);
const rdv = await p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')).rdv);
v(rdv.filter(r => r.t === 'Kiné').length === 3, 'chaque semaine, 4 fois moins la date retirée : 3 (' + rdv.filter(r => r.t === 'Kiné').length + ')');
v(rdv.filter(r => r.t === 'Médecin').length === 1, 'rendez-vous d’une journée entière gardé');
v(!rdv.some(r => r.d === `${sans.getFullYear()}-${('0' + (sans.getMonth() + 1)).slice(-2)}-${('0' + sans.getDate()).slice(-2)}`), 'la date retirée (EXDATE) n’apparaît pas');
v(err.length === 0, 'aucune erreur de page ' + err.join('|'));
await b.close(); srv.close();
console.log(`maman-android : ${ok} ✓ · ${ko} ✗`); process.exit(ko ? 1 : 0);
