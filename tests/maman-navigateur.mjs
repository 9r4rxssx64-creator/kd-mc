// Vrai navigateur : chaque écran et chaque jeu de « Mon Carnet » s'ouvre, se joue jusqu'au bout, sans erreur ni débordement.
// MAMAN_DIR=<autre dossier> pour lancer contre une ancienne version (doit être rouge).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const DIR = path.resolve(process.env.MAMAN_DIR || new URL('../maman/', import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let SW_V = null; // version servie du sw.js (changée en cours de test pour la mise à jour automatique)
const srv = http.createServer((q, r) => { if (SW_V && q.url.startsWith('/sw.js')) { r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8').replace(/const V='[^']*'/, `const V='${SW_V}'`)); } const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(ok => srv.listen(0, ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const ECRANS = [{ nom: 'iPhone SE', w: 375, h: 667 }, { nom: 'iPhone 13', w: 390, h: 664 }, { nom: 'Android', w: 412, h: 915 }];
const b = await chromium.launch(); let echecs = 0, ok = 0;
const v = (c, m) => { if (c) ok++; else { echecs++; console.log('✗', m); } };
for (const E of ECRANS) {
  const p = await b.newPage({ viewport: { width: E.w, height: E.h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); window.__carnetAvisMin = 1e9; });
  await p.goto(URL0); await p.evaluate(() => {
    const img = c => { const k = document.createElement('canvas'); k.width = k.height = 40; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 40, 40); return k.toDataURL('image/jpeg'); };
    localStorage.setItem('moncarnet.v1', JSON.stringify({ prenom: 'Test', contact: { nom: '', tel: '' }, aidant: '', photos: [{ nom: 'Alpha', lien: 'ami', data: img('red') }, { nom: 'Bravo', lien: 'voisin', data: img('blue') }, { nom: 'Charlie', data: img('green') }], rappels: [{ heure: '23:59', texte: 'Essai' }], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] }));
  });
  await p.reload();
  const etat = async (quoi) => {
    const m = await p.evaluate(() => { const w = innerWidth; const petits = [...document.querySelectorAll('button,a.btn,input')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44) && !x.closest('.sdk.n9'); }).map(x => x.className + ':' + Math.round(x.getBoundingClientRect().height)); return { deb: document.documentElement.scrollWidth - w, petits }; });
    v(m.deb <= 0, `${E.nom} · ${quoi} : rien ne déborde (${m.deb} px)`); v(!m.petits.length, `${E.nom} · ${quoi} : boutons ≥ 44 px (${m.petits.slice(0, 3)})`);
  };
  const clic = s => p.click(s);
  await etat('accueil'); v(await p.locator('.tuile').count() === 11, `${E.nom} : 2 jeux préférés + 9 catégories`);
  // Maintenant
  await clic('#mnt'); v(/h \d\d/.test(await p.textContent('.grand-heure')), `${E.nom} : Maintenant affiche l'heure`); await etat('maintenant'); await clic('#r');
  // Sudoku 4×4, résolu avec la solution gardée sur l'appareil
  await clic('#j-sudoku'); await etat('choix sudoku'); await clic('[data-n="4"]'); await p.waitForSelector('.sdk'); await etat('sudoku 4');
  for (let tour = 0; tour < 20; tour++) {
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')).sudoku); if (!s) break;
    const i = s.jeu.findIndex((x, k) => x !== s.sol[k]); if (i < 0) break;
    await clic(`[data-i="${i}"]`); await clic(`[data-v="${s.sol[i]}"]`);
  }
  v(/terminée/.test(await p.textContent('.bravo')), `${E.nom} : sudoku 4×4 terminé`); await clic('#enc');
  await clic('[data-n="9"]'); await p.waitForSelector('.sdk.n9', { timeout: 15000 }); await etat('sudoku 9');
  const t9 = await p.evaluate(() => Math.round(document.querySelector('.sdk-c').getBoundingClientRect().width)); console.log(`  ${E.nom} : case du 9×9 = ${t9} px`);
  await clic('#ver'); await clic('#r'); v(await p.locator('#j-sudoku').count() === 1, `${E.nom} : retour à l'accueil, grille gardée`); await clic('#j-sudoku'); v(await p.locator('#rep').count() === 1, `${E.nom} : « Reprendre ma grille »`); await clic('#r');
  // Mots croisés, résolus avec les mots gardés sur l'appareil
  await clic('#j-mots'); await p.waitForSelector('.mc'); await etat('mots croisés');
  for (let tour = 0; tour < 10; tour++) {
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('moncarnet.v1')).motsCroises); if (!g) break;
    const i = g.mots.findIndex(m => !m.trouve); if (i < 0) break;
    await clic(`[data-m="${i}"]`); if (tour === 0) { await p.fill('#rep', 'zzz'); await clic('#ok'); v(/Pas tout à fait/.test(await p.textContent('.carte')), `${E.nom} : mauvais mot = aide douce`); }
    await p.fill('#rep', g.mots[i].mot.toLowerCase()); await clic('#ok');
  }
  v(/remplie/.test(await p.textContent('.bravo')), `${E.nom} : mots croisés remplis`); await clic('#fin');
  // Chaque catégorie s'ouvre ; chaque jeu démarre
  for (const cat of ['memoire', 'logique', 'mots', 'chiffres', 'plateau', 'images', 'culture', 'souvenirs', 'calme']) {
    await clic(`[data-cat="${cat}"]`); await etat('catégorie ' + cat); const n = await p.locator('[data-j]').count();
    for (let k = 0; k < n; k++) { await p.locator('[data-j]').nth(k).click(); await p.waitForTimeout(150); await etat(`${cat} jeu ${k + 1}`); const r = p.locator('#r'); if (await r.count()) await r.click(); else await p.goto(URL0); if (!(await p.locator('[data-j]').count())) { await p.goto(URL0); await clic(`[data-cat="${cat}"]`); } }
    await p.goto(URL0);
  }
  // Jeux joués jusqu'au bout
  await clic('[data-cat="chiffres"]'); await clic('[data-j="plusmoins"]');
  for (let k = 0; k < 25 && !(await p.locator('.bravo').count()); k++) {
    if (await p.locator('#pm').count()) { const [a, b] = ((await p.getAttribute('#pm', 'placeholder')).match(/\d+/g) || []).map(Number); await p.fill('#pm', String(Math.floor((a + b) / 2))); await clic('#ok'); }
    else await p.locator('[data-v]').first().click();
  }
  v(await p.locator('.bravo').count() === 1, `${E.nom} : plus ou moins trouvé`); await p.goto(URL0);
  await clic('[data-cat="plateau"]'); await clic('[data-j="morpion"]');
  for (let k = 0; k < 9 && !(await p.locator('.bravo').count()); k++) { const c = p.locator('.carte-jeu', { hasText: /^$/ }); if (await c.count()) await c.first().click(); await p.waitForTimeout(800); }
  v(await p.locator('.bravo').count() === 1, `${E.nom} : morpion terminé`); await p.goto(URL0);
  await clic('[data-cat="images"]'); await clic('[data-j="intrus"]'); await clic('#sais'); v(/autres sont/.test(await p.textContent('.bravo')), `${E.nom} : intrus, « je ne sais pas » accepté`); await p.goto(URL0);
  await clic('[data-cat="memoire"]'); await clic('[data-j="retrouver"]'); await p.waitForSelector('img.photo');
  for (let k = 0; k < 12 && !(await p.locator('#enc').count()); k++) { if (await p.locator('#sais').count()) await clic('#sais'); else await clic('#s'); }
  v(await p.locator('#enc').count() === 1, `${E.nom} : retrouver les visages terminé`);
  v((await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('moncarnet.v1')).retrouver || {}).length)) >= 2, `${E.nom} : prochaine date gardée par photo`);
  await p.goto(URL0); v(await p.locator('#prog').count() === 0, `${E.nom} : l’accueil reste simple (progrès rangés dans les réglages)`); await clic('#aide-btn'); await clic('#vu summary'); v(await p.isVisible('#vu .carte, #vu p'), `${E.nom} : réglages › « Ce que … voit » s’ouvre`); await etat('ce que voit l’aidant'); await p.goto(URL0);
  // v3.9 : série de jours, jeu surprise, et les 5 nouveaux jeux joués jusqu'au bout
  await p.goto(URL0); v(await p.locator('.carte.serie').count() === 1, `${E.nom} : carte « jours de suite / parties du jour »`);
  v(await p.locator('#surp').count() === 1, `${E.nom} : bouton « Un jeu surprise »`); await clic('#surp'); await p.waitForTimeout(300);
  v(await p.locator('#r, .bravo').count() >= 1, `${E.nom} : le jeu surprise ouvre un jeu`); await etat('jeu surprise'); await p.goto(URL0);
  await clic('[data-cat="chiffres"]'); await clic('[data-j="calcul"]'); await etat('calcul');
  { const q = (await p.textContent('.q')).match(/(\d+) (.) (\d+)/); const a = +q[1], o = q[2], c = +q[3]; const res = o === '+' ? a + c : o === '×' ? a * c : a - c;
    await p.locator('.grand-chiffre', { hasText: new RegExp('^' + res + '$') }).click(); v(/Oui/.test(await p.textContent('.bravo')), `${E.nom} : calcul juste = bravo (${a} ${o} ${c})`); }
  await p.goto(URL0); await clic('[data-cat="mots"]'); await clic('[data-j="melange"]'); await etat('mot mélangé');
  { const n = await p.locator('#g .btn').count(); for (let k = 0; k < n; k++) await p.locator('#g .btn').first().click();
    v(await p.locator('.bravo').count() === 1 || /Réessayez/.test(await p.textContent('body')), `${E.nom} : mot mélangé rempli → bravo ou « Réessayez »`);
    if (!(await p.locator('.bravo').count())) { await clic('#sais'); v(/C’était/.test(await p.textContent('.bravo')), `${E.nom} : mot mélangé, « je ne sais pas » donne le mot`); } }
  await p.goto(URL0); await clic('[data-cat="images"]'); await clic('[data-j="cherche"]'); await etat('cherche et trouve');
  { const cible = (await p.textContent('.q')).replace(/^Où est /, '').replace(/ \?$/, '').trim();
    await p.locator('#g .carte-jeu').filter({ hasText: cible }).first().click(); v(/Trouvé/.test(await p.textContent('.bravo')), `${E.nom} : cherche et trouve réussi`); }
  await p.goto(URL0); await clic('[data-cat="plateau"]'); await clic('[data-j="bataille"]'); await etat('bataille');
  for (let k = 0; k < 10 && (await p.locator('#ret').count()); k++) await clic('#ret');
  v(await p.locator('.bravo').count() === 1 && await p.locator('.duel').count() === 1, `${E.nom} : bataille, 10 tours puis résultat`); await etat('bataille fin');
  // 9.12 (pont 4244) : à la fin, le titre suit le résultat ; plus de « Gagné ! 🎉 » du dernier tour au-dessus d'une partie perdue.
  for (let partie = 0; partie < 6; partie++) {
    const fin = await p.evaluate(() => { const b = document.querySelector('.bravo'); return { titre: b ? b.textContent : '', tout: document.body.innerText }; });
    const perdu = /téléphone gagne|Égalité/.test(fin.titre);
    v(!/Gagné !/.test(fin.tout) && !(perdu && /🎉/.test(fin.tout)) && /Dernier tour :/.test(fin.tout), `${E.nom} : bataille partie ${partie + 1}, fin cohérente (${perdu ? 'pas gagnée' : 'gagnée'})`);
    await clic('#enc'); for (let k = 0; k < 10 && (await p.locator('#ret').count()); k++) await clic('#ret');
  }
  await p.goto(URL0); await clic('[data-cat="memoire"]');
  await p.evaluate(() => { window.__seq = []; new MutationObserver(ms => ms.forEach(m => { const t = m.target; if (t.classList && t.classList.contains('allume') && !(m.oldValue || '').includes('allume')) window.__seq.push(t.dataset.i); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
  await clic('[data-j="suite"]'); await etat('suite de couleurs');
  await p.waitForFunction(() => /À vous/.test((document.querySelector('#m') || {}).textContent || ''), null, { timeout: 15000 });
  { const seq = await p.evaluate(() => window.__seq.slice()); for (const i of seq) { await clic(`.simon-b[data-i="${i}"]`); await p.waitForTimeout(80); }
    await p.waitForSelector('.bravo', { timeout: 3000 }).catch(() => {}); v(/toute la suite/.test(await p.textContent('body')), `${E.nom} : suite de ${seq.length} couleurs refaite = bravo`); }

  // v3.10 : les 10 nouveaux exercices, joués jusqu'au bout (réponse juste ou aide puis réponse donnée)
  const finir = async () => { for (let k = 0; k < 20 && !(await p.locator('.bravo').count()); k++) { const a = p.locator('#g .aide-vert'); if (await a.count()) await a.first().click(); else await p.locator('#g .btn').first().click(); await p.waitForTimeout(60); } };
  for (const [cat, j] of [['memoire', 'liste'], ['memoire', 'ou'], ['culture', 'heure'], ['culture', 'quiz'], ['chiffres', 'monnaie'], ['images', 'couleurs'], ['images', 'compter'], ['mots', 'contraires'], ['mots', 'rimes'], ['logique', 'ordre']]) {
    await p.goto(URL0); await clic(`[data-cat="${cat}"]`); await clic(`[data-j="${j}"]`); await p.waitForTimeout(120); await etat('exercice ' + j);
    if (j === 'heure') v(await p.locator('svg.horloge').count() === 1, `${E.nom} : l’horloge est dessinée`);
    if (j === 'couleurs') v(await p.locator('.mot-encre').count() === 1, `${E.nom} : le mot en couleur est affiché`);
    if (j === 'liste') { await clic('#ret'); await etat('liste, retrouver'); await p.locator('#g .btn').first().click(); await clic('#fini'); }
    else if (j === 'ou') { await p.waitForFunction(() => [...document.querySelectorAll('#g .btn')].some(b => b.textContent === '?'), null, { timeout: 15000 }); await etat('où était-il, caché');
      await p.locator('#g .btn').first().click(); if (!(await p.locator('.bravo').count())) await p.locator('#g .btn').first().click(); await p.waitForSelector('.bravo', { timeout: 5000 }).catch(() => {}); }
    else await finir();
    v(await p.locator('.bravo').count() === 1 && await p.locator('#enc').count() === 1, `${E.nom} : ${j} joué jusqu’au bout`); await etat(j + ' fin');
  }
  // v3.10 : son avis à la sortie, « on l’enlève », « Remettre », et ses préférés qui suivent ses goûts
  await p.goto(URL0); await p.evaluate(() => { window.__carnetAvisMin = 0; });
  await clic('[data-cat="culture"]'); await clic('[data-j="quiz"]'); await finir(); await clic('#fin');
  v(await p.locator('.btn.avis').count() === 3, `${E.nom} : à la sortie, « Ce jeu vous a plu ? » (3 réponses)`); await etat('avis');
  await clic('[data-a="non"]'); v(await p.locator('#g-oui').count() === 1 && await p.locator('#g-non').count() === 1, `${E.nom} : « Pas trop » → « On le garde ? »`); await etat('on le garde');
  await clic('#g-non'); v(/plus proposé/.test(await p.textContent('.bravo')), `${E.nom} : « on l’enlève » confirmé avec douceur`); await clic('#cont');
  v(await p.locator('[data-j="quiz"]').count() === 0 && await p.locator('[data-j="heure"]').count() === 1, `${E.nom} : le quiz a disparu de sa catégorie`);
  v(await p.evaluate(() => !!JSON.parse(localStorage.getItem('moncarnet.v1')).retires.quiz), `${E.nom} : retrait gardé sur l’appareil`);
  await clic('[data-j="heure"]'); await clic('#r'); v(await p.locator('.btn.avis').count() === 3, `${E.nom} : avis aussi quand on quitte en cours`); await clic('#passer');
  v(await p.locator('[data-j="heure"]').count() === 1, `${E.nom} : « Passer » revient à la catégorie`);
  await clic('[data-j="heure"]'); await clic('#r'); v(await p.locator('.btn.avis').count() === 0, `${E.nom} : une seule fois par jour et par jeu`);
  await clic('#r'); await clic('[data-cat="mots"]'); await clic('[data-j="contraires"]'); await finir(); await clic('#fin'); await clic('[data-a="oui"]'); await clic('#cont'); await clic('#r');
  v(await p.locator('#j-contraires').count() === 1, `${E.nom} : un jeu aimé arrive dans « Mes jeux préférés »`);
  await clic('#aide-btn'); await clic('#gouts summary'); await etat('ses goûts');
  v(await p.locator('[data-remettre="quiz"]').count() === 1, `${E.nom} : réglages › « Ses goûts » montre le jeu enlevé`); await clic('[data-remettre="quiz"]');
  v(await p.locator('[data-remettre="quiz"]').count() === 0 && await p.evaluate(() => !JSON.parse(localStorage.getItem('moncarnet.v1')).retires.quiz), `${E.nom} : « Remettre » le remet`);
  await p.goto(URL0); await clic('[data-cat="culture"]'); v(await p.locator('[data-j="quiz"]').count() === 1, `${E.nom} : le quiz est revenu dans sa catégorie`);
  await p.goto(URL0);
  v(!erreurs.length, `${E.nom} : 0 erreur JavaScript (${erreurs.slice(0, 2)})`);
  await p.screenshot({ path: `/tmp/claude-0/s/931687426426/scratchpad/maman-${E.w}.png` });
  await p.close();
}
// Mise à jour automatique : une nouvelle version publiée recharge l'app toute seule (pas de geste).
{
  SW_V = 'essai-1';
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(URL0); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 });
  v((await p.locator('.version').count()) === 1 && /^v\d+/.test(await p.locator('.version').textContent()), 'pastille de version visible');
  await p.evaluate(() => { window.__avant = 1; });
  SW_V = 'essai-2';
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  let recharge = false;
  for (let k = 0; k < 40 && !recharge; k++) { await p.waitForTimeout(250); recharge = await p.evaluate(() => !window.__avant).catch(() => false); }
  v(recharge, 'nouvelle version → l’app se recharge toute seule');
  await ctx.close(); SW_V = null;
}
await b.close(); srv.close();
console.log(`maman-navigateur : ${ok} ✓, ${echecs} ✗`); process.exit(echecs ? 1 : 0);
