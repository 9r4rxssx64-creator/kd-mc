/* GARDE — LE CARNET EN COMMUN (carnet.kd-mc.com, Kevin 8-9.12.2026).
 * D1 simulée par le SQLite de Node, R2 simulé en mémoire. Prouve : seuls les membres de la liste (code prouvé, compte lié) et l'admin entrent ;
 * un nom déclaré sans code, un homonyme dans l'autre ordre, un compte en attente : refusés ; tout est CHIFFRÉ en base et dans le stockage ;
 * notes, rendez-vous, fichiers : ajouter / lire / modifier / retirer ; limites ; origine du domaine exigée ; coût borné.
 * 9.12 : anniversaires (rappel), musique (lien https), contacts (numéro propre), famille (téléphones des fiches), ligne « clair: » chiffrée à la lecture.
 * 9.12 (refonte) : messages directs à deux (même Kevin ne lit pas ceux des autres), musique (liste, album, Deezer), recherche et titre d'un lien (sites permis seulement).
 * SABOTAGE=porte|prouve|lien|chiffre|admin|clair|anniv|famille|message|messageLu|titre|suivi|suiviPlafond|suiviAdmin|apercu|apercuPreuve → le garde doit rougir.   node services/kdmc-router/carnet.test.mjs */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SAB = process.env.SABOTAGE || '';
let chemin = new URL('./carnet.js', import.meta.url);
if (SAB) {
  let code = readFileSync(chemin, 'utf8'); const avant = code;
  if (SAB === 'prouve') code = code.replace('if (!q.prouve || q.attente) return', 'if (false) return');
  if (SAB === 'lien') code = code.replace("if (!m.uid || m.uid !== q.uid) return { admin: false, membre: false, raison: 'pas_membre' };", '');
  if (SAB === 'auteur') code = code.replace("if (!qui.admin && x.auteur !== qui.auteur) return", 'if (false) return');
  if (SAB === 'passes') code = code.replace("AND quand >= ? ORDER BY", 'AND quand >= ? * 0 ORDER BY');
  if (SAB === 'chiffre') code = code.replace("b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + id)), id);\n    return J({ ok: true, id });", "b64(enc(JSON.stringify(c))), id);\n    return J({ ok: true, id });");
  if (SAB === 'clair') code = code.replace("await faire(db, 'UPDATE carnet_items SET data = ? WHERE id = ?', b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + x.id)), x.id);", '');
  if (SAB === 'anniv') code = code.replace("!cleAnniv(c.jour, c.mois) ? 'date' : ''", "''");
  if (SAB === 'famille') code = code.replace("      if (!x.uid) continue;\n", '');
  if (SAB === 'message') code = code.replace("WHERE type = ? AND retire = 0 AND (auteur = ? OR pour = ?) ORDER BY", "WHERE type = ? AND retire = 0 AND (auteur = ? OR pour = ? OR 1) ORDER BY");
  if (SAB === 'messageLu') code = code.replace("if (x.pour !== qui.auteur) return J({ ok: false, reason: 'pas_destinataire' }, 403); ", '');
  if (SAB === 'titre') code = code.replace("if (!o) return J({ ok: false, reason: 'site' }, 400);", "if (!o) return J({ ok: true, titre: String(await (await f(lien)).text()).slice(0, 9) });");
  if (SAB === 'porte') code = code.replace('return q && q.membre ? { ok: true }', 'return q ? { ok: true }');
  if (SAB === 'suivi') code = code.replace('if (!b || !SUIVI_K.includes(b.k)) return null;', 'if (!b) return null;');
  if (SAB === 'suiviPlafond') code = code.replace("if (r && Number(r.n) > SUIVI.jour) return J({ ok: false, reason: 'plafond' }, 429);", '');
  if (SAB === 'suiviAdmin') code = code.replace("    if (act === 'suivi' && m === 'GET') {", "    if (false) {");
  if (SAB === 'apercu') code = code.replace("/(?:^|;\\s*)kdmc_vue=membre(?:;|$)/.test(request.headers.get('cookie') || '')", 'false');
  if (SAB === 'apercuPreuve') code = code.replace('const apercu = !!qui?.admin && ', 'const apercu = ');
  if (SAB === 'admin') code = code.replace("if (!qui.admin) return J({ ok: false, reason: 'admin_requis' }, 401);", '');
  if (code === avant) { console.log('SABOTAGE inconnu ou sans effet : ' + SAB); process.exit(2); }
  const f = join(mkdtempSync(join(tmpdir(), 'carnet-sab-')), 'carnet.js'); writeFileSync(f, code); chemin = pathToFileURL(f);
}
const { handleCarnet, cleDe, LIMITES, cleAnniv, telPropre, membreDuCarnet, SUIVI, evenementSuivi } = await import(chemin.href);

let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 300) : ''}`); };

const s = new DatabaseSync(':memory:'); let lignes = 0;
const stmt = (sql, p = []) => ({
  bind: (...x) => stmt(sql, x),
  first: async () => { const r = s.prepare(sql).get(...p) ?? null; if (r) lignes++; return r; },
  all: async () => { const rs = s.prepare(sql).all(...p); lignes += rs.length; return { results: rs }; },
  run: async () => { const r = s.prepare(sql).run(...p); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
});
const r2 = new Map();
const env = {
  CERCLE_DB: { prepare: (sql) => stmt(sql) },
  KDMC_SSO_SECRET: 'secret-de-test-seulement',
  ARBRE_MEDIA: {
    put: async (k, v, o) => { r2.set(k, { v: new Uint8Array(v), m: (o && o.customMetadata) || {} }); },
    get: async (k) => { const x = r2.get(k); return x ? { arrayBuffer: async () => x.v.slice().buffer, customMetadata: x.m } : null; },
    delete: async (k) => { r2.delete(k); },
  },
};
const gens = {
  kev: { uid: 'kdmc_admin', nom: 'Admin KDMC', admin: true, prouve: true },
  ana: { uid: 'u-ana', nom: 'Ana TESTEUR', admin: false, prouve: true },
  bea: { uid: 'u-bea', nom: 'Béa Essai', admin: false, prouve: true },
  sanscode: { uid: 'u-ana', nom: 'Ana TESTEUR', admin: false, prouve: false },   /* le vrai compte, mais session sans code */
  faux: { uid: 'u-faux', nom: 'Ana Testeur', admin: false, prouve: false },
  homo: { uid: 'u-homo', nom: 'TESTEUR Ana', admin: false, prouve: true },
  att: { uid: 'u-att', nom: 'Béa Essai', admin: false, prouve: true, attente: true },
  autre: { uid: 'u-autre', nom: 'Zed INCONNU', admin: false, prouve: true },
  zoe: { uid: 'u-zoe', nom: 'Zoe Absente', admin: false, prouve: true },
};
const vrais = { 'ana-testeur': 'u-ana', 'bea-essai': 'u-bea' };
const tels = { kdmc_admin: '+377 06 11 22 33 44', 'u-ana': '06 00 00 00 01<script>' };
const appels = [];
const fauxFetch = async (u) => {
  appels.push(String(u));
  const J = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
  if (String(u).startsWith('https://api.deezer.com/search')) return J({ data: [{ id: 3135556, title: 'Chanson <b>douce</b>', duration: 200, artist: { name: 'Artiste Test' }, album: { cover_medium: 'https://e-cdns-images.dzcdn.net/x.jpg' } }, { id: 0, title: 'sans id' }, { id: 7, title: 'Piège', album: { cover_medium: 'javascript:alert(1)' } }] });
  if (String(u).startsWith('https://api.deezer.com/track/')) return J({ title: 'Morceau Deezer', artist: { name: 'A' }, album: { cover_medium: 'https://e-cdns-images.dzcdn.net/y.jpg' } });
  if (String(u).startsWith('https://open.spotify.com/oembed')) return J({ title: 'Titre Spotify', thumbnail_url: 'https://i.scdn.co/image/z' });
  if (String(u).startsWith('https://www.youtube.com/oembed')) return J({ title: 'Titre YouTube', author_name: 'Chaîne' });
  return new Response('SECRET-INTERNE', { status: 200 });
};
const journalVu = [];
const outils = { noter: async (ev) => { journalVu.push(ev); }, appareilDe: () => 'iPhone · Safari', qui: async (r) => gens[r.headers.get('x-test')] || null, uidDe: async (nom) => vrais[cleDe(nom)] || '', telDe: async (uid) => tels[uid] || '', now: () => 1765270800000, fetch: fauxFetch };
const O = 'https://carnet.kd-mc.com';
async function ap(qui, chemin, { methode = 'GET', corps, origine = O, entetes = {} } = {}) {
  const h = Object.assign({ 'x-test': qui || '', origin: origine }, entetes);
  const init = { method: methode, headers: h };
  if (corps !== undefined) init.body = corps instanceof Uint8Array ? corps : JSON.stringify(corps);
  const rep = await handleCarnet(new Request('https://carnet.kd-mc.com/__carnet/' + chemin, init), new URL('https://carnet.kd-mc.com/__carnet/' + chemin), env, outils);
  const t = rep.headers.get('content-type') || '';
  return { st: rep.status, j: t.includes('json') ? await rep.json() : null, rep };
}
const post = (q, c, corps, x = {}) => ap(q, c, Object.assign({ methode: 'POST', corps }, x));

console.log('1. Personne n\'entre sans être sur la liste');
ok((await ap('', 'moi')).j.connecte === false, 'inconnu : non connecté');
ok((await ap('', 'liste?type=note')).st === 401, 'inconnu : liste refusée 401');
ok((await ap('ana', 'liste?type=note')).st === 403, 'compte non membre : 403');
ok((await post('ana', 'admin/ajouter', { nom: 'Ana TESTEUR' })).st === 401, 'un membre ne gère pas la liste');

console.log('2. Kevin ajoute deux membres');
{ const a = await post('kev', 'admin/ajouter', { nom: 'Ana TESTEUR' }); ok(a.j.ok && a.j.compte === true, 'ajout Ana : le domaine connaît son compte'); }
ok((await post('kev', 'admin/ajouter', { nom: 'Béa Essai' })).j.ok, 'ajout Béa');
ok((await post('kev', 'admin/ajouter', { nom: 'Seul' })).st === 400, 'un prénom seul refusé');
ok((await ap('kev', 'admin/membres')).j.membres.length === 2, 'liste : 2 membres');
{ const z = await post('kev', 'admin/ajouter', { nom: 'Zoe Absente' }); ok(z.j.ok && z.j.compte === false, 'nom sans compte : compte=false (Kevin le voit)'); }
{ const l = (await ap('kev', 'admin/membres')).j.membres; ok(l.find((x) => x.cle === cleDe('Zoe Absente')).compte === false && l.find((x) => x.cle === cleDe('Ana TESTEUR')).compte === true, 'liste : compte trouvé / pas trouvé'); }
ok((await ap('zoe', 'liste?type=note')).st === 403, 'compte créé APRÈS l\'ajout : pas relié tout seul');
vrais[cleDe('Zoe Absente')] = 'u-zoe';
{ const m = await ap('zoe', 'moi'); ok(m.j.membre === false && m.j.raison === 'pas_membre', 'pas de lien au premier passage (le premier compte venu ne prend pas la place)', m.j); }
{ const z = await post('kev', 'admin/ajouter', { nom: 'Zoe Absente' }); ok(z.j.compte === true && (await ap('zoe', 'moi')).j.membre === true, 'Kevin « Relier » : le compte entre'); }
await post('kev', 'admin/retirer', { nom: 'Zoe Absente' });

console.log('3. Qui entre');
ok((await ap('faux', 'liste?type=note')).st === 403, 'nom déclaré sans code : refusé');
ok((await ap('sanscode', 'liste?type=note')).st === 403, 'le bon compte SANS code prouvé : refusé');
ok((await ap('att', 'liste?type=note')).st === 403, 'compte en attente : refusé');
{ const h = await ap('homo', 'liste?type=note'); ok(h.st === 403 && h.j.reason === 'pas_membre', 'homonyme dans l\'autre ordre, autre compte : refusé, sans dire que le nom est sur la liste', h.j); }
const m1 = await ap('ana', 'moi'); ok(m1.j.membre === true && m1.j.nom === 'Ana TESTEUR', 'Ana est membre', m1.j);
ok((await ap('homo', 'liste?type=note')).st === 403, 'après le lien, l\'homonyme reste dehors');
ok((await ap('kev', 'moi')).j.admin === true && !('apercu' in (await ap('kev', 'moi')).j), 'Kevin : admin');
{ /* 24.12 : « Vue membre » (cookie d'affichage) → son carnet s'affiche comme celui d'un membre ; ses droits, eux, ne bougent pas. */
  const vue = { entetes: { cookie: 'a=1; kdmc_vue=membre; b=2' } }, k = (await ap('kev', 'moi', vue)).j;
  ok(k.admin === false && k.apercu === 'membre' && k.membre === true, 'Vue membre : Kevin voit le carnet comme un membre');
  ok((await ap('kev', 'moi', { entetes: { cookie: 'xkdmc_vue=membre; kdmc_vue=membres' } })).j.admin === true, 'un cookie ressemblant ne change rien');
  ok((await ap('kev', 'admin/membres', vue)).st === 200, 'Vue membre : affichage seulement, les droits du serveur ne bougent pas');
  const h = (await ap('homo', 'moi', vue)).j; ok(h.admin === false && !('apercu' in h), 'une autre personne avec ce cookie : ni admin, ni aperçu');
}

console.log('4. Notes et rendez-vous');
ok((await post('ana', 'ajouter', { type: 'note', titre: 'Courses', texte: 'Pain, lait' }, { origine: 'https://pirate.example' })).st === 403, 'écriture depuis un autre site : 403');
const n1 = await post('ana', 'ajouter', { type: 'note', titre: 'Courses', texte: 'Pain, lait' }); ok(n1.j.ok, 'note ajoutée');
const r1 = await post('bea', 'ajouter', { type: 'rdv', titre: 'Rendez-vous', quand: 1765400000000, visio: 'https://meet.example.org/abc', lieu: 'Ici' }); ok(r1.j.ok, 'rendez-vous ajouté');
ok((await post('bea', 'ajouter', { type: 'rdv', titre: 'Sans date' })).st === 400, 'rendez-vous sans date refusé');
const rv = await post('bea', 'ajouter', { type: 'rdv', titre: 'Lien piégé', quand: 1765500000000, visio: 'javascript:alert(1)' });
const lr = (await ap('kev', 'liste?type=rdv')).j.items;
ok(lr.length === 2 && lr[0].visio === 'https://meet.example.org/abc', 'Kevin voit les rendez-vous, lien de visio gardé', lr);
ok(lr.find((x) => x.id === rv.j.id).visio === '', 'un lien de visio non https est jeté');
const ln = (await ap('bea', 'liste?type=note')).j.items;
ok(ln.length === 1 && ln[0].texte === 'Pain, lait' && ln[0].de === 'Ana TESTEUR', 'Béa lit la note d\'Ana (signée de son nom, jamais de la clé)', ln);
{ const x = await post('bea', 'modifier', { id: n1.j.id, texte: 'piraté' }); ok(x.st === 403 && x.j.reason === 'pas_auteur', 'Béa ne modifie pas la note d\'Ana', x.j); }
ok((await post('bea', 'retirer', { id: n1.j.id })).st === 403, 'Béa ne retire pas la note d\'Ana');
ok((await post('ana', 'modifier', { id: n1.j.id, texte: 'Pain, lait, œufs' })).j.ok, 'Ana modifie sa note');
ok((await post('kev', 'modifier', { id: r1.j.id, lieu: 'Là' })).j.ok, 'Kevin peut tout modifier');
{ await post('bea', 'ajouter', { type: 'rdv', titre: 'Passé', quand: 1765270800000 - 3 * 3600 * 1000 }); const l = (await ap('bea', 'liste?type=rdv')).j.items; ok(l.length === 2 && !l.some((x) => x.titre === 'Passé'), 'un rendez-vous passé (plus de 2 h) ne s\'affiche plus', l.map((x) => x.titre)); }
ok((await ap('ana', 'liste?type=note')).j.items[0].texte === 'Pain, lait, œufs', 'la modification est lue');
ok((await post('ana', 'ajouter', { type: 'note', texte: 'x'.repeat(LIMITES.corpsMax + 10) })).st === 413, 'corps trop long : 413');

console.log('5. Tout est chiffré en base');
const brut = s.prepare('SELECT data FROM carnet_items').all().map((x) => x.data).join(' ');
ok(!/Pain|Courses|meet\.example|Rendez/.test(brut), 'aucun texte en clair dans la base');
ok(!/Ana|Béa/i.test(s.prepare('SELECT type, auteur FROM carnet_items').all().map((x) => x.type + x.auteur).join(' ').replace(/ana-testeur|bea-essai/g, '')), 'la base des éléments ne contient pas de nom en clair hors clé');

console.log('6. Fichiers (document, vocal)');
const pdf = new TextEncoder().encode('%PDF-1.4 contenu secret de test');
const f1 = await post('ana', 'envoyer', pdf, { entetes: { 'content-type': 'application/pdf', 'x-carnet-titre': encodeURIComponent('Facture'), 'x-carnet-dossier': encodeURIComponent('Papiers') } });
ok(f1.j && f1.j.ok, 'document envoyé', f1.j);
const stock = [...r2.values()][0];
ok(stock && !new TextDecoder().decode(stock.v).includes('contenu secret'), 'stocké CHIFFRÉ');
const lf = await ap('bea', 'fichier/' + f1.j.id);
ok(lf.st === 200 && new TextDecoder().decode(new Uint8Array(await lf.rep.arrayBuffer())).includes('contenu secret'), 'Béa relit le document en clair');
ok(lf.rep.headers.get('content-type') === 'application/pdf' && /sandbox/.test(lf.rep.headers.get('content-security-policy')), 'servi en PDF, page isolée');
ok((await ap('homo', 'fichier/' + f1.j.id)).st === 403, 'l\'homonyme ne lit pas le fichier');
const ld = (await ap('ana', 'liste?type=doc')).j.items; ok(ld[0].titre === 'Facture' && ld[0].dossier === 'Papiers' && ld[0].fichier, 'document listé avec son dossier', ld);
ok((await post('ana', 'envoyer', pdf, { entetes: { 'content-type': 'text/html' } })).st === 415, 'un fichier HTML est refusé');
const voc = await post('bea', 'envoyer', new Uint8Array([1, 2, 3, 4]), { entetes: { 'content-type': 'audio/webm', 'x-carnet-type': 'vocal' } });
ok(voc.j.ok && (await ap('ana', 'liste?type=vocal')).j.items.length === 1, 'vocal envoyé et listé');
const tot = () => s.prepare('SELECT octets FROM carnet_total').get().octets;
ok(tot() === pdf.length + 4, 'la place prise est comptée', tot());
ok((await post('bea', 'retirer', { id: f1.j.id })).st === 403 && r2.size === 2, 'Béa ne peut pas effacer le fichier d\'Ana');
ok((await post('ana', 'retirer', { id: f1.j.id })).j.ok && r2.size === 1 && tot() === 4, 'retirer efface le fichier et rend la place');
ok((await ap('ana', 'fichier/' + f1.j.id)).st === 404, 'fichier retiré : introuvable');

console.log('6b. Anniversaires, musique, contacts, famille');
ok(cleAnniv(29, 2) === 229 && cleAnniv(31, 4) === 0 && cleAnniv(0, 1) === 0 && cleAnniv(1, 13) === 0, 'dates d\'anniversaire : valides / invalides');
ok(telPropre('12<b>34') === '' && telPropre('+33 6 00 00 00 09') === '+33 6 00 00 00 09' && telPropre('abc') === '', 'numéro : chiffres seulement, 6 au moins');
const a1 = await post('ana', 'ajouter', { type: 'anniv', nom: 'Tata Test', jour: 14, mois: 7, annee: 1960, rappel: 3 }); ok(a1.j.ok, 'anniversaire ajouté', a1.j);
await post('bea', 'ajouter', { type: 'anniv', nom: 'Papi Test', jour: 2, mois: 1 });
{ const x = await post('ana', 'ajouter', { type: 'anniv', nom: 'Faux', jour: 31, mois: 2 }); ok(x.st === 400 && x.j.reason === 'date', '31 février refusé', x.j); }
ok((await post('ana', 'ajouter', { type: 'anniv', jour: 3, mois: 3 })).st === 400, 'anniversaire sans nom refusé');
{ const l = (await ap('bea', 'liste?type=anniv')).j.items; ok(l.length === 2 && l[0].nom === 'Papi Test' && l[1].rappel === 3 && l[1].annee === 1960, 'anniversaires triés par jour de l\'année (janvier avant juillet), rappel gardé', l); }
ok((await post('ana', 'modifier', { id: a1.j.id, jour: 1, mois: 1 })).j.ok && (await ap('ana', 'liste?type=anniv')).j.items[0].nom === 'Tata Test', 'changer la date re-trie');
const mu = await post('bea', 'ajouter', { type: 'musique', titre: 'Chanson', artiste: 'Quelqu\'un', lien: 'https://open.spotify.com/track/abc' }); ok(mu.j.ok, 'musique ajoutée');
await post('bea', 'ajouter', { type: 'musique', titre: 'Piégée', lien: 'javascript:alert(1)' });
{ const l = (await ap('ana', 'liste?type=musique')).j.items; ok(l.length === 2 && l.find((x) => x.titre === 'Chanson').lien.startsWith('https://open.spotify.com') && l.find((x) => x.titre === 'Piégée').lien === '', 'lien de musique https gardé, autre lien jeté', l); }
ok((await post('ana', 'ajouter', { type: 'contact', nom: 'Docteur Test', tel: '04 93 00 00 00' })).j.ok, 'contact ajouté à la main');
ok((await post('ana', 'ajouter', { type: 'contact', nom: 'Sans numéro', tel: 'abc' })).st === 400, 'contact sans vrai numéro refusé');
s.prepare("INSERT INTO carnet_items (type, quand, cree, maj, auteur, data) VALUES ('contact', 1, 1, 1, 'admin', ?)").run('clair:' + JSON.stringify({ nom: 'Posé Main', tel: '06 99 88 77 66', pirate: '<x>' }));
{ const l = (await ap('bea', 'liste?type=contact')).j.items; const p = l.find((x) => x.nom === 'Posé Main'); ok(p && p.tel === '06 99 88 77 66' && !('pirate' in p), 'ligne posée en clair par l\'admin : lue et nettoyée', l); }
ok(!s.prepare("SELECT data FROM carnet_items WHERE type = 'contact'").all().some((x) => x.data.startsWith('clair:') || x.data.includes('99 88')), 'la ligne en clair est chiffrée dès la première lecture');
{ const f = (await ap('bea', 'famille')).j; ok(f.ok && f.arbre === 'https://arbre.kd-mc.com/' && f.moi === 'Béa Essai', 'famille : lien de l\'arbre et mon nom', f);
  ok(f.personnes[0].nom === 'Kevin' && f.personnes[0].tel === '+377 06 11 22 33 44', 'famille : le numéro de Kevin vient de sa fiche', f.personnes);
  ok(f.personnes.find((x) => x.nom === 'Ana TESTEUR').tel === '06 00 00 00 01', 'numéro d\'un membre nettoyé (rien d\'autre que chiffres)', f.personnes);
  ok(f.personnes.find((x) => x.nom === 'Béa Essai').moi === true && f.personnes.length === 3, 'famille : les membres reliés seulement, « moi » marqué', f.personnes); }
ok((await ap('homo', 'famille')).st === 403 && (await ap('', 'famille')).st === 401, 'famille : fermée aux autres comptes et aux inconnus');

console.log('6c. Messages directs, musique, recherche');
{ const x = await post('ana', 'ajouter', { type: 'message', pour: 'Béa Essai', texte: 'Coucou Béa' }); ok(x.j.ok, 'Ana écrit à Béa', x.j); }
{ const x = await post('ana', 'ajouter', { type: 'message', pour: 'Kevin', texte: 'Coucou Kevin' }); ok(x.j.ok, 'Ana écrit à Kevin'); }
ok((await post('ana', 'ajouter', { type: 'message', pour: 'Ana TESTEUR', texte: 'moi' })).j.reason === 'soi_meme', 'pas de message à soi-même');
ok((await post('ana', 'ajouter', { type: 'message', pour: 'Zed INCONNU', texte: 'x' })).j.reason === 'destinataire', 'pas de message à quelqu\'un hors du carnet');
ok((await post('ana', 'ajouter', { type: 'message', pour: 'Kevin', texte: '  ' })).st === 400, 'message vide refusé');
{ const l = (await ap('bea', 'liste?type=message')).j.items; ok(l.length === 1 && l[0].texte === 'Coucou Béa' && l[0].de === 'Ana TESTEUR' && l[0].pourMoi === true && l[0].lu === false, 'Béa ne voit QUE le message qui lui est adressé', l); }
{ const l = (await ap('kev', 'liste?type=message')).j.items; ok(l.length === 1 && l[0].texte === 'Coucou Kevin', 'même Kevin ne lit pas le message d\'Ana à Béa', l); }
ok((await ap('bea', 'nonlus')).j.n === 1 && (await ap('kev', 'nonlus')).j.n === 1 && (await ap('ana', 'nonlus')).j.n === 0, 'pastille : un message non lu chacun');
{ const id = (await ap('bea', 'liste?type=message')).j.items[0].id;
  ok((await post('ana', 'lu', { id })).st === 403, 'l\'auteur ne marque pas « lu » à la place du destinataire');
  ok((await post('kev', 'lu', { id })).st === 404 && (await post('kev', 'retirer', { id })).st === 404, 'Kevin ne touche pas un message qui n\'est pas à lui');
  ok((await post('bea', 'modifier', { id, texte: 'x' })).st === 403, 'un message ne se modifie pas');
  ok((await post('bea', 'lu', { id })).j.ok && (await ap('bea', 'nonlus')).j.n === 0, 'Béa le lit : pastille à 0');
  ok((await post('bea', 'retirer', { id })).j.ok && (await ap('ana', 'liste?type=message')).j.items.length === 1, 'le destinataire peut effacer la conversation'); }
ok(!/Coucou/.test(s.prepare("SELECT data FROM carnet_items WHERE type = 'message'").all().map((x) => x.data).join(' ')), 'messages chiffrés en base');
{ const x = await post('bea', 'ajouter', { type: 'musique', titre: 'Douce', artiste: 'X', deezer: 3135556, liste: 'Pour se détendre', album: 'Vacances', image: 'https://e-cdns-images.dzcdn.net/x.jpg' }); ok(x.j.ok, 'musique trouvée ajoutée (liste + album)');
  const m = (await ap('ana', 'liste?type=musique')).j.items.find((y) => y.id === x.j.id); ok(m.liste === 'Pour se détendre' && m.album === 'Vacances' && m.deezer === 3135556, 'liste, album et numéro gardés', m); }
ok((await post('bea', 'ajouter', { type: 'musique', deezer: 42 })).j.ok, 'un numéro seul suffit');
{ const c = await ap('ana', 'chercher?q=douce'); ok(c.j.ok && c.j.resultats.length === 2 && c.j.resultats[0].deezer === 3135556 && c.j.resultats[0].image.startsWith('https://') && c.j.resultats[1].image === '', 'recherche : résultats nettoyés (sans numéro jetés, image non https vidée)', c.j); }
ok((await ap('ana', 'chercher?q=d')).st === 400 && (await ap('homo', 'chercher?q=douce')).st === 403 && (await ap('', 'chercher?q=douce')).st === 401, 'recherche : membres seulement, 2 lettres au moins');
ok((await ap('ana', 'titre?lien=' + encodeURIComponent('https://open.spotify.com/track/abc'))).j.titre === 'Titre Spotify', 'titre d\'un lien Spotify');
ok((await ap('ana', 'titre?lien=' + encodeURIComponent('https://youtu.be/abc'))).j.titre === 'Titre YouTube', 'titre d\'un lien YouTube');
ok((await ap('ana', 'titre?lien=' + encodeURIComponent('https://www.deezer.com/fr/track/123'))).j.deezer === 123, 'titre d\'un lien Deezer');
{ const n = appels.length; const t = await ap('ana', 'titre?lien=' + encodeURIComponent('https://interne.example/secret')); ok(t.st === 400 && appels.length === n, 'autre site : refusé SANS que le domaine aille le lire', t.j); }

console.log('6b. La PAGE elle-même : seulement l\'admin et les membres reliés (Kevin 14.12 : « personne sauf ma mère, ma sœur et moi »)');
{ const pm = async (k) => membreDuCarnet(new Request(O + '/', { headers: { 'x-test': k } }), env, outils);
  ok((await pm('kev')).ok && (await pm('ana')).ok && (await pm('bea')).ok, 'admin + deux membres reliés : la page s\'ouvre');
  for (const k of ['autre', 'homo', 'att', 'faux', 'zoe', '']) { const r = await pm(k); ok(!r.ok, 'page refusée : ' + (k || 'inconnu'), r); }
  ok((await pm('sanscode')).raison === 'code_requis', 'le vrai compte sans code : « reconnecte-toi avec ton code »');
  ok(!(await membreDuCarnet(new Request(O + '/', { headers: { 'x-test': 'ana' } }), {}, outils)).ok, 'sans base : refus (jamais ouvert par défaut)');
  const w = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
  ok(/dossier: '\/CMCteams\/maman', niveau: 'fiche', membres: 'carnet'/.test(w), 'routeur : la porte du Carnet exige la liste des membres');
  const i = w.indexOf("g.membres === 'carnet'"), j = w.indexOf('if (per.ok || estAdmin) return null;                    /* connu et ouvert ici');
  ok(i > 0 && j > i && /membreDuCarnet\(request, env, outilsDm\(env\)\)/.test(w.slice(i, j)), 'routeur : le contrôle passe AVANT l\'entrée d\'un compte ordinaire'); }

console.log('6c. Le SUIVI de ce que fait la personne (Kevin 16.12 : « les jeux, les scores, le temps, l\'évolution… quand elle intervient sur l\'arbre »)');
{ const n0 = journalVu.length;
  ok((await post('ana', 'suivi', { k: 'rep', jeu: 'sudoku', ok: 1, niv: 2 })).j.ok, 'une réponse de jeu est notée');
  ok((await post('ana', 'suivi', { k: 'rep', jeu: 'sudoku', ok: 0, niv: 2 })).j.ok, 'une réponse ratée aussi (pour l\'évolution, jamais montrée à elle)');
  ok((await post('ana', 'suivi', { k: 'partie', jeu: 'sudoku', duree: 125 })).j.ok, 'une partie et son temps');
  ok((await post('ana', 'suivi', { k: 'avis', jeu: 'mots', val: 'oui' })).j.ok, 'son avis sur un jeu');
  ok((await post('ana', 'suivi', { k: 'arbre', val: 'photo' })).j.ok && (await post('ana', 'suivi', { k: 'arbre', val: 'valider' })).j.ok, 'ses gestes sur l\'arbre (photo, À valider)');
  ok((await post('ana', 'suivi', { k: 'ouvre', val: 'jour' })).j.ok, 'ouverture du jour');
  for (const [c, why] of [[{ k: 'pirate' }, 'type inconnu'], [{ k: 'rep', jeu: 'Sudoku<b>' }, 'nom de jeu sale'], [{ k: 'rep' }, 'réponse sans jeu'], [{ k: 'arbre', val: 'supprimer' }, 'geste d\'arbre inconnu'], [{ k: 'avis', jeu: 'mots', val: 'texte libre' }, 'avis libre']]) {
    const r = await post('ana', 'suivi', c); ok(r.st === 400 && r.j.reason === 'evenement', 'refusé : ' + why, r.j); }
  ok(evenementSuivi({ k: 'partie', jeu: 'calcul', duree: 99999999 }).duree === 0 && evenementSuivi({ k: 'rep', jeu: 'calcul', ok: 7 }).ok === -1, 'durée et résultat hors bornes : remis à zéro');
  ok((await post('homo', 'suivi', { k: 'ouvre', val: '' })).st === 403 && (await post('', 'suivi', { k: 'ouvre', val: '' })).st === 401, 'suivi : membres seulement');
  { const r = await post('kev', 'suivi', { k: 'partie', jeu: 'sudoku', duree: 10 }); ok(r.j.ok && r.j.garde === false, 'Kevin qui essaie ne brouille pas le suivi'); }
  const lus = journalVu.slice(n0);
  ok(lus.length === 3 && lus.every((e) => e.type === 'modif' && e.app === 'carnet.kd-mc.com' && e.uid === 'u-ana'), 'au journal du domaine : la partie et les 2 gestes sur l\'arbre seulement', lus.map((e) => e.detail));
  ok(lus.some((e) => e.detail === 'a joué : sudoku') && lus.some((e) => /photo à l’arbre/.test(e.detail)), 'le journal dit QUOI sans aucun contenu', lus.map((e) => e.detail));
  const v = await ap('kev', 'admin/suivi?jours=30'); const p = v.j.personnes && v.j.personnes[0];
  ok(v.j.ok && p && p.nom === 'Ana TESTEUR', 'Kevin lit le suivi, au nom de la personne', v.j);
  ok(p.parties === 1 && p.temps === 125 && p.reponses === 2 && p.reussies === 1 && p.jours === 1, 'totaux : parties, temps, réponses, réussies, jours', p);
  ok(p.jeux.sudoku && p.jeux.sudoku.niveau === 2 && p.jeux.sudoku.temps === 125, 'par jeu : niveau et temps', p.jeux);
  ok(p.arbre.photo === 1 && p.arbre.valider === 1 && p.avis.mots.oui === 1 && p.semaines.length === 1, 'arbre, avis et semaine (évolution)', p);
  ok((await ap('ana', 'admin/suivi')).st === 401 && (await ap('bea', 'admin/suivi')).st === 401, 'le suivi : Kevin seul le lit');
  s.prepare("UPDATE carnet_suivi_jour SET n = ? WHERE qui = ?").run(SUIVI.jour, cleDe('Ana TESTEUR'));
  { const r = await post('ana', 'suivi', { k: 'ouvre', val: '' }); ok(r.st === 429 && r.j.reason === 'plafond', 'plafond du jour : 429 (gratuit, jamais de débordement)', r.j); }
  const avant = s.prepare('SELECT COUNT(*) n FROM carnet_suivi').get().n;
  s.prepare("INSERT INTO carnet_suivi (qui, ts, k) VALUES ('vieux', ?, 'ouvre')").run(1765270800000 - SUIVI.garde - 864e5);
  s.prepare('DELETE FROM carnet_suivi_jour').run();
  await post('bea', 'suivi', { k: 'ouvre', val: '' });
  ok(s.prepare("SELECT COUNT(*) n FROM carnet_suivi WHERE qui = 'vieux'").get().n === 0 && s.prepare('SELECT COUNT(*) n FROM carnet_suivi').get().n === avant + 1, 'ménage : plus de 400 jours effacé tout seul'); }

console.log('7. Kevin délie et retire');
ok((await post('kev', 'admin/delier', { nom: 'Ana TESTEUR' })).j.ok, 'délier');
ok((await ap('ana', 'liste?type=note')).st === 403, 'délié : Ana n\'entre plus (pas de lien automatique)');
ok(!(await membreDuCarnet(new Request(O + '/', { headers: { 'x-test': 'ana' } }), env, outils)).ok, 'déliée : la page ne s\'ouvre plus non plus');
ok((await post('kev', 'admin/retirer', { nom: 'Béa Essai' })).j.ok, 'retirer Béa');
ok((await ap('bea', 'liste?type=note')).st === 403, 'Béa retirée : refusée');

console.log('7b. Le journal du domaine (Kevin 16.12 : « l\'historique des modifications… pour mon carnet, dans mon domaine aussi »)');
{ const parType = (t) => journalVu.filter((e) => e.type === t);
  ok(journalVu.length >= 8, 'les écritures sont notées au journal', journalVu.length);
  ok(journalVu.every((e) => e.app === 'carnet.kd-mc.com' && e.uid && e.appareil === 'iPhone · Safari'), 'chaque ligne : app Carnet, compte, appareil');
  ok(journalVu.some((e) => e.uid === 'kdmc_admin') && journalVu.some((e) => e.uid === 'u-ana'), 'Kevin ET les membres sont notés');
  ok(parType('modif').some((e) => /a ajouté un rendez-vous|a ajouté une note/.test(e.detail)), 'un ajout est noté en « modif »', parType('modif').map((e) => e.detail));
  ok(parType('modif').some((e) => /^a modifié /.test(e.detail)) && parType('modif').some((e) => /^a retiré /.test(e.detail)), 'modifier et retirer sont notés');
  ok(parType('message').some((e) => /a écrit un message à (Kevin|un membre)/.test(e.detail)), 'un message est noté en « message », sans son texte');
  const tout = JSON.stringify(journalVu);
  const details = journalVu.map((e) => e.detail).join(' | ');
  ok(!/Courses|Pain|Coucou|Rendez-vous|Chanson|Piég|meet\.example|spotify|Béa|TESTEUR/.test(details) && journalVu.every((e) => e.detail.length <= 40), 'AUCUN contenu ne part au journal (titres, textes)', journalVu.map((e) => e.detail));
  ok(!/[<>]/.test(tout), 'rien d\'injectable dans le journal');
  /* le journal en panne ne bloque jamais le Carnet */
  const casse = Object.assign({}, outils, { noter: async () => { throw new Error('panne'); } });
  const r = await handleCarnet(new Request(O + '/__carnet/ajouter', { method: 'POST', headers: { 'x-test': 'kev', Origin: O, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'note', titre: 'x', texte: 'y' }) }), new URL(O + '/__carnet/ajouter'), env, casse);
  ok(r.status === 200, 'journal en panne : la note est quand même enregistrée', r.status); }

console.log('8. Coût borné');
lignes = 0; await ap('ana', 'liste?type=note'); ok(lignes <= LIMITES.liste + 3, 'une liste lit peu de lignes', lignes);
const plan = s.prepare("EXPLAIN QUERY PLAN SELECT id FROM carnet_items WHERE type = 'note' AND retire = 0 ORDER BY quand DESC LIMIT 200").all().map((x) => x.detail).join(' ');
ok(/USING (COVERING )?INDEX carnet_items_type/.test(plan), 'la liste passe par l\'index', plan);
ok(!/COUNT\(\*\)/i.test(readFileSync(new URL('./carnet.js', import.meta.url), 'utf8')), 'aucun COUNT(*)');

console.log('9. Caractères invisibles (Sonar S6389)');
{ const code = readFileSync(new URL('./carnet.js', import.meta.url), 'utf8') + readFileSync(new URL('./carnet-rappels.js', import.meta.url), 'utf8');
  ok(!/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(code), 'aucun caractère invisible ou qui retourne le texte écrit en dur dans le code');
  const { propre } = await import(chemin.href || chemin);
  const pieges = [0x200b, 0x200f, 0x202a, 0x202e, 0x2066, 0x2069, 0x00, 0x7f].map((n) => String.fromCharCode(n));
  ok(pieges.every((c) => propre('a' + c + 'b', 9) === 'ab'), 'ces caractères sont retirés de ce que la famille écrit');
  ok(propre('Éà – « ok » 😀\nligne', 40) === 'Éà – « ok » 😀\nligne', 'accents, tirets, émojis et retours à la ligne gardés'); }

console.log(`\n${pass} ✓ · ${fail} ✗`);
process.exit(fail ? 1 : 0);
