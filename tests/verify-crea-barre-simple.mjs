/* PREUVE — Créa Studio v9.22.19 : « les commandes générales sont trop brouillonnes, simple
 * d'utilisation toujours » (Kevin, 1.01.2027).
 * Avant : 10 boutons dans une barre du bas qui défilait ou passait sur plusieurs lignes, et
 * les outils de la photo mélangés aux boutons Plein écran / Enregistrer / Retirer.
 * Après : 4 studios + « ⋯ Plus » sur UNE ligne (les 6 autres dans le panneau), et les
 * actions de la photo sur leur propre ligne. Chromium mobile 320 / 375 / 390 px.
 * Lancer : node tests/verify-crea-barre-simple.mjs   (SABOTAGE=1 : ancienne structure → rouge)
 */
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';

const ROOT = path.resolve(new URL('../tools/crea-studio', import.meta.url).pathname), PORT = 8271;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SAB = process.env.SABOTAGE === '1';
const srv = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end('x'); }
  let body = fs.readFileSync(f);
  // sabotage : on sert l'ANCIEN index.html (avant la barre simplifiée, git HEAD)
  if (SAB && p === '/index.html') body = execSync('git show HEAD:tools/crea-studio/index.html', { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  s.end(body);
});
await new Promise((r) => srv.listen(PORT, r));

const R = { ok: [], ko: [] }; const chk = (c, m) => (c ? R.ok : R.ko).push(m);
const browser = await chromium.launch();
for (const w of [320, 375, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.fill('#gateName', 'Test Barre'); await page.fill('#gateCode', '123456');
  await page.click('#gateGo'); await page.waitForTimeout(250);

  try {
  const m = await page.evaluate(() => {
    const row = [...document.querySelectorAll('#brow button')];
    const more = [...document.querySelectorAll('#bmore button[data-go]')];
    const rc = row.map((b) => b.getBoundingClientRect());
    return {
      row: row.length, more: more.length,
      goRow: row.map((b) => b.dataset.go || b.id).join(','),
      goMore: more.map((b) => b.dataset.go).sort().join(','),
      minW: Math.round(Math.min(...rc.map((r) => r.width))), minH: Math.round(Math.min(...rc.map((r) => r.height))),
      uneLigne: new Set(rc.map((r) => Math.round(r.top))).size === 1,
      moreCache: !!(document.getElementById('bmore') || {}).hidden,
      pageDeborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      actions: [...document.querySelectorAll('#photoActions button')].map((b) => b.id).join(','),
      outilsSansActions: !document.querySelector('#photoTools #photoSave, #photoTools #photoFull, #photoTools #photoRemove'),
    };
  });
  chk(m.row === 5, `${w}px : 5 entrées sur la ligne (4 studios + Plus) — ${m.row} : ${m.goRow}`);
  chk(m.more === 6 && m.goMore === 'aivid,anim,cam,fam,mine,mini', `${w}px : les 6 autres studios sont dans « Plus » — ${m.goMore}`);
  chk(m.uneLigne && !m.pageDeborde, `${w}px : une seule ligne, la page ne déborde pas`);
  chk(m.minW >= 44 && m.minH >= 44, `${w}px : boutons de la ligne ≥ 44 px (${m.minW}×${m.minH})`);
  chk(m.moreCache, `${w}px : le panneau « Plus » est fermé au départ`);
  chk(m.actions === 'photoFull,photoSave,photoRemove' && m.outilsSansActions, `${w}px : Plein écran / Enregistrer / Retirer ont leur propre ligne (${m.actions})`);

  await page.click('#bplus'); await page.waitForTimeout(150);
  const o = await page.evaluate(() => {
    const p = document.getElementById('bmore'); const r = p.getBoundingClientRect();
    const bs = [...p.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    return { ouvert: !p.hidden, expanded: document.getElementById('bplus').getAttribute('aria-expanded'),
      dansEcran: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0,
      minH: Math.round(Math.min(...bs.map((b) => b.height))), minW: Math.round(Math.min(...bs.map((b) => b.width))) };
  });
  chk(o.ouvert && o.expanded === 'true' && o.dansEcran, `${w}px : « Plus » s'ouvre, reste dans l'écran`);
  chk(o.minW >= 44 && o.minH >= 44, `${w}px : boutons du panneau ≥ 44 px (${o.minW}×${o.minH})`);

  await page.click('#bmore button[data-go="mine"]'); await page.waitForTimeout(250);
  const a = await page.evaluate(() => ({
    ferme: document.getElementById('bmore').hidden,
    studio: !document.getElementById('s-mine').classList.contains('hidden'),
    plusAllume: document.getElementById('bplus').classList.contains('on'),
    photoEteint: !document.querySelector('#brow button[data-go="photo"]').classList.contains('on'),
  }));
  chk(a.studio && a.ferme, `${w}px : choisir un studio l'ouvre ET referme le panneau`);
  chk(a.plusAllume && a.photoEteint, `${w}px : « Plus » s'allume quand le studio choisi est dedans`);

  await page.click('#bplus'); await page.waitForTimeout(100);
  await page.mouse.click(w / 2, 120); await page.waitForTimeout(100);
  chk(await page.evaluate(() => document.getElementById('bmore').hidden), `${w}px : un toucher ailleurs referme « Plus »`);
  await page.click('#bplus'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  chk(await page.evaluate(() => document.getElementById('bmore').hidden), `${w}px : Échap referme « Plus »`);

  await page.click('#brow button[data-go="photo"]'); await page.waitForTimeout(150);
  chk(await page.evaluate(() => !document.getElementById('s-photo').classList.contains('hidden') && !document.getElementById('bplus').classList.contains('on')),
    `${w}px : retour à Photo, « Plus » s'éteint`);
  chk(errs.length === 0, `${w}px : 0 erreur JS ${errs.join(' | ').slice(0, 120)}`);
  } catch (e) { chk(false, `${w}px : structure absente — ${String(e.message).split('\n')[0].slice(0, 100)}`); }
  await ctx.close();
}
await browser.close(); srv.close();
for (const m of R.ok) console.log('  OK ' + m);
for (const m of R.ko) console.log('  KO ' + m);
console.log(`=== ${R.ok.length} OK / ${R.ko.length} FAIL ===`);
process.exit(R.ko.length ? 1 : 0);
