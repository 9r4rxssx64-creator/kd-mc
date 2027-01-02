/* PREUVE — Créa Studio v9.22.20 : « améliore tout le studio : performance, qualité, rendu, au maximum »
 * (Kevin, 2.01.2027). Mesuré avant : 102 appels à drawImage() sans aucun réglage de lissage (le navigateur
 * choisit « basse qualité » par défaut → photos et exports adoucis en escalier), et six débits vidéo à
 * 6 Mb/s + un à 8 Mb/s écrits chacun dans son coin.
 * Après : chaque image dessinée est lissée en « high » (une vidéo en direct en « medium », pour rester
 * fluide) ; UN seul débit vidéo commun `VIDEO_BPS` (≥ 8 Mb/s) pour tous les enregistrements.
 * Lancer : node tests/verify-crea-rendu-qualite.mjs   (SABOTAGE=1 : lissage retiré + débit 1 Mb/s → rouge)
 */
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';

const ROOT = path.resolve(new URL('../tools/crea-studio', import.meta.url).pathname), PORT = 8272;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SAB = process.env.SABOTAGE === '1';
let htmlServi = '';
const srv = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end('x'); }
  let body = fs.readFileSync(f);
  if (SAB && p === '/index.html') {
    body = Buffer.from(body.toString('utf8').replace('P.drawImage=function(src){', 'P.__off=function(src){').replace('var VIDEO_BPS=8000000;', 'var VIDEO_BPS=1000000;'));
  }
  if (p === '/index.html') htmlServi = body.toString('utf8');
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  s.end(body);
});
await new Promise((r) => srv.listen(PORT, r));

const R = { ok: [], ko: [] }; const chk = (c, m) => (c ? R.ok : R.ko).push(m);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('dialog', (d) => d.accept());
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(300);
await page.fill('#gateName', 'Test Rendu'); await page.fill('#gateCode', '123456');
await page.click('#gateGo'); await page.waitForTimeout(250);

const m = await page.evaluate(() => {
  const src = document.createElement('canvas'); src.width = 40; src.height = 40;
  const c = document.createElement('canvas'); c.width = 20; c.height = 20; const g = c.getContext('2d');
  const avant = g.imageSmoothingQuality;
  g.drawImage(src, 0, 0, 20, 20); const apresImage = g.imageSmoothingQuality;
  const v = document.createElement('video');
  try { g.drawImage(v, 0, 0, 20, 20); } catch (e) { /* vidéo vide : on ne mesure que le réglage */ }
  const apresVideo = g.imageSmoothingQuality;
  g.drawImage(src, 0, 0, 20, 20); const retourImage = g.imageSmoothingQuality;
  return { avant, apresImage, apresVideo, retourImage, bps: typeof VIDEO_BPS !== 'undefined' ? VIDEO_BPS : 0, ver: APP_VER };
});
chk(m.avant === 'low', `réglage d'origine du navigateur = « ${m.avant} » (ce que l'ancienne version laissait)`);
chk(m.apresImage === 'high', `image dessinée → lissage « ${m.apresImage} » (attendu high)`);
chk(m.apresVideo === 'medium', `vidéo en direct → lissage « ${m.apresVideo} » (attendu medium, fluide)`);
chk(m.retourImage === 'high', `retour à une image → « ${m.retourImage} » (attendu high)`);
chk(m.bps >= 8000000, `débit vidéo commun VIDEO_BPS = ${m.bps} (attendu ≥ 8 000 000)`);

const enr = htmlServi.match(/videoBitsPerSecond:\s*[^,}\s]+/g) || [];
chk(enr.length >= 7, `${enr.length} enregistreurs vidéo repérés (attendu ≥ 7)`);
chk(enr.every((x) => /VIDEO_BPS$/.test(x)), `tous les enregistreurs utilisent VIDEO_BPS (aucun débit écrit en dur) : ${[...new Set(enr)].join(' ')}`);

const av = SAB ? execSync('git show HEAD:tools/crea-studio/avatar-studio.js', { cwd: path.resolve(ROOT, '../..'), maxBuffer: 64 * 1024 * 1024 }).toString('utf8') : fs.readFileSync(path.join(ROOT, 'avatar-studio.js'), 'utf8');
const avBps = (av.match(/videoBitsPerSecond:\s*\d+/g) || []).map((x) => +x.replace(/\D+/g, ''));
chk(avBps.length >= 2 && avBps.every((n) => n >= 8000000), `enregistreurs des avatars : ${avBps.join(', ')} b/s (attendu ≥ 8 000 000)`);

const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const vSw = (sw.match(/CACHE_VERSION\s*=\s*'crea-studio-(v[\d.]+)'/) || [])[1];
const vBadge = (htmlServi.match(/data-project="crea-studio" data-version="(v[\d.]+)"/) || [])[1];
chk(vSw === m.ver && vBadge === m.ver, `version identique partout : app ${m.ver} · sw ${vSw} · pastille ${vBadge}`);
chk(errs.length === 0, `0 erreur JS ${errs.join(' | ').slice(0, 120)}`);
await ctx.close(); await browser.close(); srv.close();
for (const x of R.ok) console.log('  OK ' + x);
for (const x of R.ko) console.log('  KO ' + x);
console.log(`=== ${R.ok.length} OK / ${R.ko.length} FAIL ===`);
process.exit(R.ko.length ? 1 : 0);
