// Garde : toute ressource externe versionnée (script / feuille de style) des pages du portail
// porte une empreinte d'intégrité (SRI) + crossorigin + referrerpolicy. 1.01.2027 (Modern Web Guidance,
// « secure-external-subresources ») : osint et worldmonitor chargeaient Leaflet depuis unpkg sans empreinte.
// SABOTAGE=1 : le garde est relancé sur du HTML sans empreinte, il DOIT rougir.
import fs from 'node:fs'; import path from 'node:path';
const RACINE = 'kdmc-home';
function html(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) html(p, out); else if (f.name.endsWith('.html')) out.push(p);
  }
  return out;
}
export function manques(src) {
  const bad = [];
  const re = /<(script|link)\b[^>]*>/gi;
  let m;
  while ((m = re.exec(src))) {
    const tag = m[0];
    const url = /(?:src|href)\s*=\s*["'](https:\/\/[^"']+)["']/i.exec(tag);
    if (!url) continue;
    if (/^<link/i.test(tag) && !/rel\s*=\s*["']stylesheet["']/i.test(tag)) continue;
    if (!/\/[^/@"']+@\d[\w.+-]*\//.test(url[1])) continue; // seulement les versions figées (name@1.2.3, 1.2, 1.2.3-beta.1)
    const ok = /integrity\s*=\s*["']sha(256|384|512)-/i.test(tag) && /crossorigin\s*=\s*["']anonymous["']/i.test(tag)
      && /referrerpolicy\s*=\s*["']no-referrer["']/i.test(tag);
    if (!ok) bad.push(url[1]);
  }
  return bad;
}
let rouge = 0;
const sources = process.env.SABOTAGE
  ? [['sabotage', '<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>']]
  : html(RACINE).map(p => [p, fs.readFileSync(p, 'utf8')]);
for (const [p, s] of sources) {
  const b = manques(s);
  if (b.length) { rouge++; console.log(`  ❌ ${p} : sans empreinte SRI → ${b.join(', ')}`); }
}
if (!process.env.SABOTAGE) {
  const t = manques('<link rel="stylesheet" href="https://unpkg.com/x@1.2.3/a.css">');
  if (t.length !== 1) { rouge++; console.log('  ❌ le détecteur ne voit pas une ressource sans empreinte'); }
  if (manques('<script src="https://unpkg.com/x@1.2.3/a.js" integrity="sha384-AAAA" crossorigin="anonymous" referrerpolicy="no-referrer"></script>').length) { rouge++; console.log('  ❌ faux positif sur une ressource déjà protégée'); }
  if (manques('<script src="https://cdn.x/y@1.2.3-beta.1/a.js" integrity="sha384-AAAA" crossorigin="anonymous"></script>').length !== 1) { rouge++; console.log('  ❌ referrerpolicy manquant non détecté / version pré-publication non vue'); }
}
console.log(rouge ? `❌ ${rouge} problème(s)` : `✅ SRI : ${sources.length} page(s) contrôlée(s), aucune ressource versionnée sans empreinte`);
process.exit(rouge ? 1 : 0);
