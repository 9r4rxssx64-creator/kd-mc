/* GARDE — LE CARNET QUAND ELLE EST SEULE (Kevin 23.12.2026) : profil au domaine, agenda lié, rappels qui sonnent app fermée.
 * D1 simulée par le SQLite de Node. Prouve : seuls les membres entrent ; le profil, le lien de l'agenda et sa copie sont CHIFFRÉS en base ;
 * le lien secret ne ressort JAMAIS (ni réponse, ni journal) ; seuls Google / Outlook / iCloud sont lus (redirections revérifiées) ;
 * Kevin seul règle à distance ; un rappel sonne dans sa fenêtre et UNE seule fois (même si l'envoi échoue) ; 404/410 retire le téléphone ;
 * 3 téléphones au plus ; aucun COUNT(*).
 * SABOTAGE=porte|admin|site|redirection|chiffre|lien|fenetre|une_fois|avant|appareils|essai|membre|conflit|panne|delai|court|minuit|gros|oubli → le garde doit rougir.
 *   node services/kdmc-router/carnet-rappels.test.mjs */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/* SABOTAGE=oubli : retirer une personne ou supprimer son compte n'efface plus rien (carnet.js) */
let cheminCarnet = new URL('./carnet.js', import.meta.url).href;
if (process.env.SABOTAGE === 'oubli') {
  const c = readFileSync(new URL('./carnet.js', import.meta.url), 'utf8'), m = c.replace("try { await faire(db, `DELETE FROM ${t} WHERE cle = ?`, cle); }", 'try { void t; }');
  if (m === c) { console.log('SABOTAGE sans effet : oubli'); process.exit(2); }
  const f = join(mkdtempSync(join(tmpdir(), 'carnet-oubli-')), 'carnet.js'); writeFileSync(f, m); cheminCarnet = pathToFileURL(f).href;
}
const { handleCarnet, cleDe, carnetCompteSupprime } = await import(cheminCarnet);

const SAB = process.env.SABOTAGE === 'oubli' ? '' : process.env.SABOTAGE || '';
let chemin = new URL('./carnet-rappels.js', import.meta.url);
const SOURCE = readFileSync(chemin, 'utf8');
if (SAB) {
  let code = SOURCE; const avant = code;
  if (SAB === 'porte') code = code.replace("if (!qui.membre) return J({ ok: false, reason: qui.raison || 'pas_membre' }, 403);", '');
  if (SAB === 'admin') code = code.replace("if (!qui.admin) return J({ ok: false, reason: 'admin_requis' }, 401);", '');
  if (SAB === 'site') code = code.replace("|| !AGENDA_HOTES.test(o.hostname) ||", '||');
  if (SAB === 'redirection') code = code.replace("u = new URL(l, o).href; continue;", "return { ok: true, texte: 'BEGIN:VCALENDAR\\nEND:VCALENDAR' };");
  if (SAB === 'chiffre') code = code.replace("const data = b64(await chiffrer(secret, enc(JSON.stringify(profilPropre(p))), 'carnetprofil:' + cle));", "const data = b64(enc(JSON.stringify(profilPropre(p))));");
  if (SAB === 'lien') code = code.replace("cle, b64(await chiffrer(secret, enc(adresse.replace(/^webcal:/i, 'https:')), 'carnetagenda-url:' + cle)),", "cle, adresse,");
  if (SAB === 'fenetre') code = code.replace("if (d >= 0 && d < PROFIL.fenetre)", 'if (true)');
  if (SAB === 'une_fois') code = code.replace("if (!(r && r.meta && r.meta.changes > 0)) continue;\n      const suites", 'const suites');
  if (SAB === 'avant') code = code.replace("suites.includes('echec') && !suites.includes('ok') && !suites.includes('inconnu')", "!suites.includes('ok')");
  if (SAB === 'membre') code = code.replace(" JOIN carnet_membres m ON m.cle = p.cle WHERE m.uid <> ''", '');
  if (SAB === 'conflit') code = code.replace(" WHERE carnet_profil.maj = ?', cle, data, maj, lu)", "', cle, data, maj)");
  if (SAB === 'panne') code = code.replace("await faire(db, 'DELETE FROM carnet_envoye WHERE k = ?', cle + '|' + e.k);", ';');
  if (SAB === 'delai') code = code.replace("payload: msg }), signal: AbortSignal.timeout(DELAI) }", 'payload: msg }) }');
  if (SAB === 'court') code = code.replace('tel: telGarde(c && c.tel)', 'tel: telPropre(c && c.tel)');
  if (SAB === 'minuit') code = code.replace('+ (hier ? 1440 : 0)', '').replace('enMin(r.h) + j * 1440', 'enMin(r.h)');
  if (SAB === 'gros') code = code.replace('if (n > max)', 'if (false)');
  if (SAB === 'appareils') code = code.replace("mes.length >= PROFIL.appareils) await faire", "false) await faire");
  if (SAB === 'essai') code = code.replace("if (!(prise && prise.meta && prise.meta.changes > 0)) return J({ ok: false, reason: 'trop_vite' }, 429);", '');
  if (code === avant) { console.log('SABOTAGE inconnu ou sans effet : ' + SAB); process.exit(2); }
  code = code.replace("from './carnet.js'", "from '" + new URL('./carnet.js', import.meta.url).href + "'");
  const f = join(mkdtempSync(join(tmpdir(), 'carnet-rap-')), 'carnet-rappels.js'); writeFileSync(f, code); chemin = pathToFileURL(f);
}
const { handleCarnetRappels, tickCarnet, alleger, dues, localDe } = await import(chemin.href);

let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 300) : ''}`); };

const s = new DatabaseSync(':memory:'); let lignes = 0;
const stmt = (sql, p = []) => ({
  bind: (...x) => stmt(sql, x),
  first: async () => { const r = s.prepare(sql).get(...p) ?? null; if (r) lignes++; return r; },
  all: async () => { const rs = s.prepare(sql).all(...p); lignes += rs.length; return { results: rs }; },
  run: async () => { const r = s.prepare(sql).run(...p); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
});
const env = { CERCLE_DB: { prepare: (sql) => stmt(sql) }, KDMC_SSO_SECRET: 'secret-de-test-seulement', KDMC_PUSH_URL: 'https://push.test', KDMC_PUSH_TOKEN: 'jeton-de-test' };
const gens = {
  kev: { uid: 'kdmc_admin', nom: 'Admin KDMC', admin: true, prouve: true },
  ana: { uid: 'u-ana', nom: 'Ana TESTEUR', admin: false, prouve: true },
  sanscode: { uid: 'u-ana', nom: 'Ana TESTEUR', admin: false, prouve: false },
  autre: { uid: 'u-autre', nom: 'Zed INCONNU', admin: false, prouve: true },
};
const vrais = { 'ana-testeur': 'u-ana' };
const SECRET_LIEN = 'private-JETONSECRETDELAGENDA';
const LIEN = 'https://calendar.google.com/calendar/ical/ana%40exemple.org/' + SECRET_LIEN + '/basic.ics';
const ICS = (extra = '') => 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:20261224T140000\r\nSUMMARY:Docteur Martin\r\nDESCRIPTION:note privee longue\r\nEND:VEVENT\r\n'
  + 'BEGIN:VEVENT\r\nDTSTART:20190101T100000\r\nSUMMARY:Tres vieux\r\nEND:VEVENT\r\n'
  + 'BEGIN:VEVENT\r\nDTSTART:20190105T100000\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:Marche du jeudi\r\nEND:VEVENT\r\n' + extra + 'END:VCALENDAR\r\n';
const MAINTENANT = Date.parse('2026-12-23T08:05:00Z');   /* 09 h 05 à Paris */
let poussees = [], statutPush = 201, vus = [], redir = null, sansDelai = 0, gros = false;
const fauxFetch = async (u, init) => {
  const url = String(u); vus.push(url);
  if (url.startsWith('https://push.test/') && !(init && init.signal)) sansDelai++;
  if (url === 'https://push.test/health') return new Response(JSON.stringify({ vapidPublic: 'CLE-PUBLIQUE-TEST' }), { headers: { 'content-type': 'application/json' } });
  if (url === 'https://push.test/web-push') {
    if (statutPush === 0) throw new Error('réseau');
    poussees.push(JSON.parse(init.body)); return new Response('', { status: statutPush });
  }
  if (gros) { let n = 0; return new Response(new ReadableStream({ pull(c) { if (n++ > 40) { gros = 'tout lu'; c.close(); } else c.enqueue(new Uint8Array(1024 * 1024).fill(65)); } })); }
  if (redir && url.startsWith('https://calendar.google.com/')) return new Response('', { status: 302, headers: { location: redir } });
  if (url.startsWith('https://calendar.google.com/') || url.startsWith('https://p01-caldav.icloud.com/')) return new Response(ICS(), { status: 200, headers: { 'content-type': 'text/calendar' } });
  return new Response('SECRET-INTERNE', { status: 200 });
};
const journalVu = [];
const outils = { noter: async (ev) => { journalVu.push(ev); }, appareilDe: () => 'Android · Chrome', qui: async (r) => gens[r.headers.get('x-test')] || null, uidDe: async (nom) => vrais[cleDe(nom)] || '', telDe: async () => '', now: () => MAINTENANT, fetch: fauxFetch };
const O = 'https://carnet.kd-mc.com';
async function ap(qui, chemin, { methode = 'GET', corps, origine = O } = {}) {
  const init = { method: methode, headers: { 'x-test': qui || '', origin: origine } };
  if (corps !== undefined) init.body = JSON.stringify(corps);
  const url = new URL('https://carnet.kd-mc.com/__carnet/' + chemin);
  const rep = await handleCarnetRappels(new Request(url, init), url, env, outils);
  if (!rep) return { st: 0, j: null, nul: true };
  const t = rep.headers.get('content-type') || '';
  return { st: rep.status, j: t.includes('json') ? await rep.json() : null, rep };
}
const post = (q, c, corps, x = {}) => ap(q, c, Object.assign({ methode: 'POST', corps }, x));
const tout = () => JSON.stringify(s.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().flatMap((t) => s.prepare(`SELECT * FROM ${t.name}`).all()));
const SUB = (id) => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + id, keys: { p256dh: 'P256-' + id, auth: 'AUTH-' + id } });

/* Kevin ajoute Ana (par le carnet lui-même : même base) */
{ const url = new URL('https://carnet.kd-mc.com/__carnet/admin/ajouter');
  const r = await handleCarnet(new Request(url, { method: 'POST', headers: { 'x-test': 'kev', origin: O }, body: JSON.stringify({ nom: 'Ana TESTEUR' }) }), url, env, outils); ok(r.status === 200, 'préparation : Ana est membre'); }

console.log('1. Ce n\'est pas ma route → null (le carnet normal continue)');
ok((await ap('ana', 'liste')).nul === true, 'une route du carnet normal n\'est pas prise');

console.log('2. Personne n\'entre sans être membre');
ok((await ap('', 'profil')).st === 401, 'inconnu : 401');
ok((await ap('autre', 'profil')).st === 403, 'compte non membre : 403');
ok((await ap('sanscode', 'profil')).st === 403, 'le bon compte SANS code prouvé : 403');
ok((await post('ana', 'profil', { favoris: [] }, { origine: 'https://pirate.example' })).st === 403, 'écriture depuis un autre site : 403');

console.log('3. Profil : favoris, rappels, rendez-vous');
{ const r = await post('ana', 'profil', { favoris: [{ nom: 'Sabrina', tel: '06 11 22 33 44' }, { nom: 'Mauvais', tel: '1' }, { nom: 'SAMU', tel: '15' }, { nom: 'Écoute', tel: '39 19' }], rappels: [{ heure: '09:00', texte: 'Prendre le comprimé' }, { heure: '99:99', texte: 'x' }], rdv: [{ d: '2026-12-24', h: '14:00', t: 'Docteur <b>Martin</b>' }] }); ok(r.j.ok, 'profil enregistré'); }
{ const p = (await ap('ana', 'profil')).j; ok(p.favoris.map((c) => c.tel.replace(/\D/g, '')).join() === '0611223344,15,3919', 'numéro impossible écarté, numéros d\'aide courts (15, 3919) gardés', p.favoris); ok(p.rappels.length === 1, 'heure fausse écartée'); ok(p.rdv.length === 1, 'rendez-vous gardé'); }
ok(!tout().includes('comprimé') && !tout().includes('Sabrina'), 'rien de lisible en base (chiffré)');

console.log('4. Kevin règle à distance, la personne ne règle pas pour une autre');
ok((await post('ana', 'admin/profil', { cle: 'ana-testeur', favoris: [] })).st === 401, 'un membre ne passe pas par la porte admin');
ok((await ap('ana', 'admin/etat?cle=ana-testeur')).st === 401, 'un membre ne lit pas l\'état d\'un autre');
ok((await post('kev', 'admin/profil', { cle: 'inconnu-total', favoris: [] })).st === 404, 'personne hors liste : 404');
{ const r = await post('kev', 'admin/profil', { cle: 'ana-testeur', favoris: [{ nom: 'Kevin', tel: '+377 06 00 00 00 01' }], rappels: [{ heure: '09:00', texte: 'Prendre le comprimé' }, { heure: '20:00', texte: 'Fermer les volets' }] }); ok(r.j.ok, 'Kevin pose favoris et rappels'); }
{ const p = (await ap('ana', 'profil')).j; ok(p.favoris[0].nom === 'Kevin' && p.rappels.length === 2, 'elle les retrouve', p); ok(p.rdv.length === 1, 'ses rendez-vous restent'); }
{ const e = (await ap('kev', 'admin/etat?cle=ana-testeur')).j; ok(e.ok && e.rappels.length === 2 && e.agenda.lie === false, 'état vu par Kevin', e); }
{ const lu = (await ap('ana', 'profil')).j, w = (await post('ana', 'profil', { maj: lu.maj, favoris: lu.favoris, rappels: [{ heure: '08:30', texte: 'essai' }], rdv: lu.rdv })).j, g = (await ap('ana', 'profil')).j;
  ok(w.ok && w.maj > lu.maj && w.maj === g.maj, 'l\'envoi du carnet rend la même date que la lecture (sinon le téléphone se croirait en retard)', w);
  ok(JSON.stringify(w.rappels) === JSON.stringify(g.rappels) && g.rappels[0].heure === '08:30' && JSON.stringify(w.favoris) === JSON.stringify(g.favoris), 'il rend aussi ce que le domaine a vraiment gardé');
  /* Kevin règle pendant que le téléphone croit encore à l'ancienne version */
  ok((await post('kev', 'admin/profil', { cle: 'ana-testeur', favoris: lu.favoris, rappels: lu.rappels })).j.ok, 'Kevin règle entre-temps');
  const c = await post('ana', 'profil', { maj: w.maj, favoris: [], rappels: [], rdv: [] }), h = (await ap('ana', 'profil')).j;
  ok(c.st === 409 && c.j.reason === 'change' && h.rappels.length === 2 && h.favoris.length === 1 && h.rdv.length === 1, 'un téléphone en retard n\'efface pas le réglage de Kevin (409, il relit)', { c: c.j, h }); }

console.log('5. Agenda lié : liste fermée, lien secret jamais montré');
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: 'https://exemple.pirate/agenda.ics' })).st === 400, 'site hors liste : refusé');
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: 'http://169.254.169.254/latest' })).st === 400, 'adresse interne : refusée');
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: 'https://calendar.google.com.pirate.example/x.ics' })).st === 400, 'nom qui ressemble : refusé');
redir = 'http://127.0.0.1/secret';
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: LIEN })).st === 400, 'redirection vers l\'intérieur : refusée');
redir = null;
ok(!vus.some((u) => u.includes('127.0.0.1')), 'jamais appelé hors de la liste');
{ const r = await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: LIEN }); ok(r.j.ok && r.j.lie === true && r.j.evenements === 2, 'agenda Google lié : 2 événements gardés (le très vieux écarté)', r.j); ok(!JSON.stringify(r.j).includes('JETONSECRET'), 'la réponse ne contient pas le lien'); }
ok(!tout().includes('JETONSECRET') && !tout().includes('Docteur Martin'), 'lien et agenda chiffrés en base');
{ const a = (await ap('ana', 'agenda')).j; ok(a.lie && a.ics.includes('Docteur Martin') && !a.ics.includes('note privee') && !a.ics.includes('JETONSECRET'), 'elle reçoit l\'agenda allégé, sans le lien ni les notes', a); }
ok(!JSON.stringify((await ap('kev', 'admin/etat?cle=ana-testeur')).j).includes('JETONSECRET'), 'Kevin non plus ne revoit pas le lien');
ok(!JSON.stringify(journalVu).includes('JETONSECRET'), 'le journal du domaine ne porte pas le lien');
gros = true; { const r = await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: LIEN }); ok(r.st === 502 && r.j.reason === 'trop_gros' && gros === true, 'fichier énorme : coupé en route, jamais chargé en entier', { j: r.j, gros }); } gros = false;
{ const n = vus.length; await ap('ana', 'agenda'); ok(vus.length === n, 'copie fraîche : aucune relecture chez Google'); }
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: 'webcal://p01-caldav.icloud.com/published/2/abc' })).j.ok, 'webcal iCloud accepté');
ok((await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: '' })).j.lie === false && (await ap('ana', 'agenda')).j.lie === false, 'Kevin délie');

console.log('6. Alléger');
{ const t = alleger(ICS(), MAINTENANT); ok(t.includes('Marche du jeudi') && !t.includes('Tres vieux'), 'le répétitif reste, le passé simple part'); }

console.log('7. Abonnement push');
{ const r = await ap('ana', 'push-cle'); ok(r.j.ok && r.j.cle === 'CLE-PUBLIQUE-TEST', 'clé publique rendue'); }
ok((await post('ana', 'push-abonner', { sub: { endpoint: 'https://pirate.example/x', keys: { p256dh: 'a', auth: 'b' } }, tz: 'Europe/Paris' })).st === 400, 'service push inconnu : refusé');
ok((await post('ana', 'push-abonner', { sub: SUB('tel1'), tz: 'Pas/Unfuseau' })).st === 400, 'fuseau faux : refusé');
ok((await post('ana', 'push-abonner', { sub: SUB('tel1'), tz: 'Europe/Paris' })).j.ok, 'téléphone 1 abonné');
ok((await post('ana', 'push-abonner', { sub: SUB('tel1'), tz: 'Europe/Paris' })).j.ok && s.prepare('SELECT id FROM carnet_push').all().length === 1, 'même téléphone : pas de doublon');
ok((await post('kev', 'push-abonner', { sub: SUB('kev'), tz: 'Europe/Paris' })).st === 400, 'le téléphone de l\'admin ne s\'inscrit pas (il ne sonnerait jamais)');
for (const n of ['tel2', 'tel3', 'tel4']) await post('ana', 'push-abonner', { sub: SUB(n), tz: 'Europe/Paris' });
ok(s.prepare('SELECT id FROM carnet_push').all().length === 3, 'trois téléphones au plus');
ok(!s.prepare('SELECT endpoint FROM carnet_push').all().some((x) => x.endpoint.endsWith('tel1')), 'le plus ancien part');
for (const n of ['tel2', 'tel3']) await post('ana', 'push-retirer', { endpoint: SUB(n).endpoint });
ok(s.prepare('SELECT id FROM carnet_push').all().length === 1, 'retirer un téléphone');

console.log('8. Les rappels sonnent, une seule fois');
ok(localDe('Europe/Paris', MAINTENANT).minutes === 9 * 60 + 5 && localDe('Nimporte/Quoi', MAINTENANT) === null, 'heure locale du téléphone');
{ const d = dues({ rappels: [{ heure: '09:00', texte: 'A' }, { heure: '09:30', texte: 'B' }, { heure: '07:00', texte: 'C' }], rdv: [{ d: '2026-12-23', h: '09:40', t: 'D' }, { d: '2026-12-23', h: '15:00', t: 'E' }, { d: '2026-12-23', h: '', t: 'F' }, { d: '2026-12-24', h: '09:10', t: 'G' }] }, { date: '2026-12-23', minutes: 9 * 60 + 5 });
  const t = d.map((x) => x.msg.body).sort().join(''); ok(t === 'AD' + 'F'.slice(0, 0) + (d.some((x) => x.msg.body === 'F') ? 'F' : ''), 'dans la fenêtre : A (09h00) et D (rdv 09h40, 1 h avant) ; pas B, C, E, G', t); }
{ const r = await tickCarnet(env, MAINTENANT, fauxFetch); ok(r === 1, 'un abonnement restant', r); }
{ const corps = poussees.map((p) => p.payload.body).sort(); ok(corps.length === 1 && corps[0] === 'Prendre le comprimé', 'sonne : le comprimé de 9 h (le rendez-vous est demain, le rappel de 20 h plus tard)', corps); }
ok(poussees.every((p) => p.subscription.endpoint.endsWith('tel4') && p.payload.url === 'https://carnet.kd-mc.com/'), 'envoyé au bon téléphone, vers le Carnet');
{ const n = poussees.length; await tickCarnet(env, MAINTENANT + 3 * 60e3, fauxFetch); ok(poussees.length === n, 'trois minutes plus tard : rien de plus (une seule fois)'); }
{ poussees = []; const r = await tickCarnet(env, Date.parse('2026-12-23T07:30:00Z'), fauxFetch); ok(poussees.length === 0, '08 h 30 : rien ne sonne'); void r; }
console.log('9. Un envoi qui échoue ne se rejoue pas ; un téléphone parti est retiré');
s.prepare('DELETE FROM carnet_envoye').run(); poussees = [];
statutPush = 0; await tickCarnet(env, MAINTENANT, fauxFetch); statutPush = 201;
{ await tickCarnet(env, MAINTENANT + 3 * 60e3, fauxFetch); ok(poussees.length === 0, 'réseau coupé puis revenu : le même rappel ne revient pas'); }
const echecs = () => s.prepare('SELECT echecs FROM carnet_push').get().echecs;
ok(echecs() === 0, 'une coupure réseau n\'est pas reprochée au téléphone');
s.prepare('DELETE FROM carnet_envoye').run(); poussees = []; statutPush = 503; await tickCarnet(env, MAINTENANT, fauxFetch); statutPush = 201;
await tickCarnet(env, MAINTENANT + 3 * 60e3, fauxFetch); await tickCarnet(env, MAINTENANT + 6 * 60e3, fauxFetch);
ok(poussees.length === 2 && echecs() === 0, 'service d\'envoi en panne (503) : réessayé au passage suivant, puis plus rien', poussees.length);
s.prepare('DELETE FROM carnet_envoye').run(); poussees = []; statutPush = 400; await tickCarnet(env, MAINTENANT, fauxFetch); await tickCarnet(env, MAINTENANT + 3 * 60e3, fauxFetch); statutPush = 201;
ok(poussees.length === 1 && echecs() === 1, 'téléphone refusé (400) : compté, pas répété', { n: poussees.length, e: echecs() });
console.log('9 bis. Minuit');
{ const p = { rappels: [{ heure: '23:55', texte: 'N' }, { heure: '00:10', texte: 'M' }], rdv: [{ d: '2026-12-24', h: '00:30', t: 'R' }, { d: '2026-12-24', h: '', t: 'J' }] };
  const a = dues(p, { date: '2026-12-24', minutes: 5 }), c = dues(p, { date: '2026-12-23', minutes: 23 * 60 + 56 });
  ok(a.map((x) => x.msg.body).sort().join('') === 'NR', 'à 00 h 05 : le rappel de 23 h 55 et le rendez-vous de 00 h 30', a);
  ok(c.map((x) => x.msg.body).sort().join('') === 'NR' && a.map((x) => x.k).sort().join() === c.map((x) => x.k).sort().join(), 'à 23 h 56 : les mêmes, avec la même clé (jamais deux fois)', c); }
s.prepare('DELETE FROM carnet_envoye').run(); statutPush = 410;
{ const r = await tickCarnet(env, MAINTENANT, fauxFetch); ok(r === 0 && s.prepare('SELECT id FROM carnet_push').all().length === 0, '410 : le téléphone est retiré, l\'horloge peut s\'arrêter', r); }
statutPush = 201;
ok((await tickCarnet({ CERCLE_DB: env.CERCLE_DB, KDMC_SSO_SECRET: 'x' }, MAINTENANT, fauxFetch)) === 0, 'sans clés push : rien, sans erreur');

console.log('10. Notification d\'essai');
await post('ana', 'push-abonner', { sub: SUB('tel9'), tz: 'Europe/Paris' }); poussees = [];
{ const r = await post('ana', 'push-essai', {}); ok(r.j.ok && r.j.envoyes === 1 && poussees.length === 1, 'essai envoyé'); }
ok((await post('ana', 'push-essai', {})).st === 429, 'deux essais dans la minute : refusé');
{ const r = await post('kev', 'admin/push-essai', { cle: 'ana-testeur' }); ok(r.st === 200 || r.st === 429, 'Kevin peut en envoyer un à distance', r.j); }

console.log('10 bis. Personne retirée, déliée ou compte supprimé : silence, et plus rien en base');
{ const carnet = async (act) => { const url = new URL('https://carnet.kd-mc.com/__carnet/admin/' + act); return (await handleCarnet(new Request(url, { method: 'POST', headers: { 'x-test': 'kev', origin: O }, body: JSON.stringify({ nom: 'Ana TESTEUR', cle: 'ana-testeur' }) }), url, env, outils)).status; };
  const n = (t) => s.prepare(`SELECT cle FROM ${t}`).all().length, reste = () => [n('carnet_push'), n('carnet_agenda'), n('carnet_profil')].join();
  const remettre = async (tel) => { const p = (await ap('ana', 'profil')).j; await post('ana', 'profil', { maj: p.maj, favoris: [], rappels: [{ heure: '09:00', texte: 'Prendre le comprimé' }], rdv: [] }); await post('kev', 'admin/agenda', { cle: 'ana-testeur', url: LIEN }); await post('ana', 'push-abonner', { sub: SUB(tel), tz: 'Europe/Paris' }); s.prepare('DELETE FROM carnet_envoye').run(); poussees = []; };
  await remettre('tel9'); ok(reste() === '1,1,1', 'préparation : tout est rempli', reste());
  s.prepare("UPDATE carnet_membres SET uid = ''").run(); await tickCarnet(env, MAINTENANT, fauxFetch); ok(poussees.length === 0, 'compte plus relié : l\'horloge ne sonne pas, même si l\'abonnement traîne');
  s.prepare("UPDATE carnet_membres SET uid = 'u-ana'").run(); await tickCarnet(env, MAINTENANT, fauxFetch); ok(poussees.length === 1, 'relié de nouveau : il sonne');
  ok(await carnet('delier') === 200 && reste() === '0,1,1', 'délier : le téléphone est oublié', reste());
  s.prepare("UPDATE carnet_membres SET uid = 'u-ana'").run(); await remettre('tel10');
  await carnetCompteSupprime(env, 'u-autre'); ok(reste() === '1,1,1', 'le compte d\'un autre supprimé : rien ne bouge');
  await carnetCompteSupprime(env, 'u-ana'); ok(reste() === '0,0,0' && s.prepare('SELECT uid FROM carnet_membres').get().uid === '', 'compte supprimé : tout est effacé', reste());
  s.prepare("UPDATE carnet_membres SET uid = 'u-ana'").run(); await remettre('tel11'); ok(await carnet('retirer') === 200 && reste() === '0,0,0', 'personne retirée : tout est effacé', reste()); }

console.log('11. Coût');
ok(sansDelai === 0, 'chaque appel au service d\'envoi a un délai (jamais une horloge bloquée)', sansDelai);
ok(!/COUNT\s*\(\s*\*\s*\)/i.test(SOURCE), 'aucun COUNT(*)');
ok(readFileSync(new URL('./worker.js', import.meta.url), 'utf8').includes('await carnetCompteSupprime(env, uid)'), 'la suppression d\'un compte du domaine passe par là');
ok(/LIMIT/.test(SOURCE.split('export async function tickCarnet')[1]), 'lecture des abonnements bornée');
console.log(`\n${pass} ✓ · ${fail} ✗`);
process.exit(fail ? 1 : 0);
