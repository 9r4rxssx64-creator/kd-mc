// Garde : le Bot Crypto porte le lien « Marchés (Terminal Zero) » (Kevin 2.01.2027), sûr, et sa version SW = celle de la page.
// SABOTAGE=1 : on retire rel=noopener et le garde DOIT rougir.
import fs from 'node:fs';
const dir = 'tools/crypto-bot-dashboard/';
let html = fs.readFileSync(dir + 'index.html', 'utf8');
const sw = fs.readFileSync(dir + 'sw.js', 'utf8');
if (process.env.SABOTAGE) html = html.replace('rel="noopener noreferrer"', '');
let bad = 0; const ko = (m) => { bad++; console.log('  ❌ ' + m); };
const a = /<a [^>]*id="marchesLien"[^>]*>/.exec(html);
if (!a) ko('lien marchesLien absent');
else {
  if (!/href="https:\/\/ritonchain\.github\.io\/terminal-zero\/"/.test(a[0])) ko('adresse inattendue');
  if (!/rel="noopener noreferrer"/.test(a[0])) ko('rel="noopener noreferrer" manquant');
  if (!/target="_blank"/.test(a[0])) ko('target=_blank manquant');
  if (!/min-height:44px/.test(a[0])) ko('cible tactile < 44 px');
}
const hv = /data-project="crypto-bot" data-version="(v[\d.]+)"/.exec(html);
const sv = /CACHE_VERSION = 'kdmc-bot-(v[\d.]+)'/.exec(sw);
if (!hv || !sv || hv[1] !== sv[1]) ko(`version page ${hv && hv[1]} ≠ service worker ${sv && sv[1]}`);
// aucune donnée de Kevin dans le lien : ni paramètre, ni fragment
if (a && /terminal-zero\/[?#]/.test(a[0])) ko('le lien porte un paramètre');
console.log(bad ? `❌ ${bad} problème(s)` : '✅ lien Marchés sûr, version alignée');
process.exit(bad ? 1 : 0);
