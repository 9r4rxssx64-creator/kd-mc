/* ═══ LE CARNET, QUAND ELLE EST SEULE : profil gardé au domaine, agenda lié, rappels qui sonnent app fermée ═══
 *
 * Kevin, 23.12.2026 : « je voudrais qu'elle arrive à le faire toute seule… je ne suis pas avec elle… facilite et automatise au maximum, anticipe. »
 * Trois choses, toutes gratuites (aucun cron de plus : les 5 gratuits sont pris ; on partage l'horloge « AppelReveil » du Durable Object) :
 *   1. PROFIL au domaine (favoris à appeler, rappels du jour, rendez-vous à venir) : une réinstallation ou un nouveau téléphone ne perd rien,
 *      et Kevin peut le régler À DISTANCE depuis son iPhone. Profil, lien d'agenda et copie d'agenda sont CHIFFRÉS
 *      (même clé que le carnet, étiquettes propres) ; l'abonnement push du téléphone, lui, est rangé tel quel (il n'ouvre rien).
 *   2. AGENDA LIÉ : Kevin colle UNE FOIS le lien secret iCal de son agenda (jamais dans le dépôt, jamais dans un chat). Le domaine le lit à
 *      sa place (pas de CORS, le lien ne vit pas sur le téléphone), garde une copie allégée chiffrée, la rafraîchit au plus toutes les 6 h.
 *      Seuls Google, Outlook et iCloud sont permis (liste fermée, redirections revérifiées).
 *   3. RAPPELS PUSH : l'abonnement du téléphone est rangé ici ; à chaque réveil d'horloge (3 min), les rappels du jour et les rendez-vous
 *      (1 h avant) sonnent même si l'app est fermée. « Envoyé » est noté AVANT l'envoi (leçon 386) : jamais deux fois ;
 *      seule une panne franche du service (il a répondu « non ») rend la main au passage suivant. Personne retirée ou déliée = silence tout de suite.
 * LIMITE DITE : les rendez-vous qui viennent de l'agenda sont lus par le téléphone à l'ouverture de l'app (ses fuseaux), puis recopiés ici :
 *   un rendez-vous ajouté le matin même, app jamais ouverte depuis, ne sonnera pas.
 * COÛT : un membre = une ligne (clé primaire) ; une horloge = au plus 200 abonnements lus, une ligne de profil par personne ;
 *   la table des « envoyés » se purge toute seule (3 jours) ; jamais de comptage de table. */
import { moi, chiffrer, dechiffrer, cleDe, propre, lireCorps, journal, schema, telPropre } from './carnet.js';

export const PROFIL = { favoris: 20, rappels: 20, rdv: 80, icsMax: 600 * 1024, rafraichir: 6 * 3600e3, reessai: 15 * 60e3, appareils: 3, fenetre: 20, avantRdv: 60, matin: 8 * 60, abonnes: 200 };
const ORIGINE_DOMAINE = /^https:\/\/([a-z0-9-]+\.)*kd-mc\.com$/i;
const SERVICES_PUSH = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)\//i;
/* liste FERMÉE des agendas lus par le domaine : jamais une adresse libre (le serveur ne va pas où on veut) */
export const AGENDA_HOTES = /^(calendar\.google\.com|outlook\.(live|office365|office)\.com|[a-z0-9-]+\.icloud\.com)$/i;
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

const enc = (s) => new TextEncoder().encode(s);
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const un = (db, sql, ...p) => db.prepare(sql).bind(...p).first();
const tous = async (db, sql, ...p) => (await db.prepare(sql).bind(...p).all()).results || [];
const faire = (db, sql, ...p) => db.prepare(sql).bind(...p).run();
const enMin = (h) => { const m = HEURE.test(String(h || '')) ? String(h).split(':') : null; return m ? (+m[0]) * 60 + (+m[1]) : -1; };
/* un numéro complet, ou un numéro court d'aide (15, 112, 3919) : 2 à 5 chiffres, jamais commencé par 0 */
const telGarde = (t) => { const c = String(t == null ? '' : t).replace(/[ .-]/g, ''); return telPropre(t) || (/^[1-9][0-9]{1,4}$/.test(c) ? c : ''); };
const DELAI = 8000;   /* un service qui ne répond pas ne bloque jamais l'horloge */
const court = (t) => { let h = 5381; for (const c of String(t)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS carnet_profil (cle TEXT PRIMARY KEY, data TEXT NOT NULL, maj INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS carnet_agenda (cle TEXT PRIMARY KEY, url TEXT NOT NULL DEFAULT '', ics TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL DEFAULT 0, essai INTEGER NOT NULL DEFAULT 0, etat TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS carnet_push (id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE, sub TEXT NOT NULL, tz TEXT NOT NULL, ajoute INTEGER NOT NULL DEFAULT 0, echecs INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS carnet_push_cle ON carnet_push (cle)`,
  `CREATE TABLE IF NOT EXISTS carnet_envoye (k TEXT PRIMARY KEY, ts INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS carnet_envoye_ts ON carnet_envoye (ts)`,
];
const _prets = new WeakSet();
async function base(db) { if (_prets.has(db)) return; for (const s of SCHEMA) await db.prepare(s).run(); _prets.add(db); }

/* ── le profil : favoris, rappels, rendez-vous (nettoyés avant d'être gardés) ── */
export function profilPropre(b) {
  b = b || {};
  const liste = (x, n) => (Array.isArray(x) ? x : []).slice(0, n);
  return {
    favoris: liste(b.favoris, PROFIL.favoris).map((c) => ({ nom: propre(c && c.nom, 60), tel: telGarde(c && c.tel) })).filter((c) => c.tel),
    rappels: liste(b.rappels, PROFIL.rappels).map((r) => ({ heure: HEURE.test(String(r && r.heure)) ? r.heure : '', texte: propre(r && r.texte, 120) })).filter((r) => r.heure && r.texte),
    rdv: liste(b.rdv, PROFIL.rdv).map((r) => ({ d: /^\d{4}-\d{2}-\d{2}$/.test(String(r && r.d)) ? r.d : '', h: HEURE.test(String(r && r.h)) ? r.h : '', t: propre(r && r.t, 120) })).filter((r) => r.d && r.t),
  };
}
async function lireProfil(db, secret, cle) {
  const l = await un(db, 'SELECT data, maj FROM carnet_profil WHERE cle = ?', cle);
  if (!l) return { favoris: [], rappels: [], rdv: [], maj: 0 };
  try { const p = JSON.parse(new TextDecoder().decode(await dechiffrer(secret, deB64(l.data), 'carnetprofil:' + cle))); return Object.assign(profilPropre(p), { maj: Number(l.maj) || 0 }); }
  catch { return { favoris: [], rappels: [], rdv: [], maj: Number(l.maj) || 0 }; }   /* illisible : on garde sa date, sinon plus rien ne pourrait le remplacer */
}
/* Écrit seulement si le profil est encore celui qui a été LU (`lu` = sa date) : le téléphone n'efface jamais un réglage
   que Kevin vient de faire. Rend la nouvelle date, ou 0 si quelqu'un a écrit entre-temps. */
async function ecrireProfil(db, secret, cle, p, now, lu) {
  const maj = Math.max(now, lu + 1);
  const data = b64(await chiffrer(secret, enc(JSON.stringify(profilPropre(p))), 'carnetprofil:' + cle));
  const r = await faire(db, 'INSERT INTO carnet_profil (cle, data, maj) VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET data = excluded.data, maj = excluded.maj WHERE carnet_profil.maj = ?', cle, data, maj, lu);
  return r && r.meta && r.meta.changes > 0 ? maj : 0;
}

/* ── l'agenda : copie allégée (seulement ce que l'app lit) ── */
export function alleger(txt, now) {
  const t = String(txt).replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '');
  const seuil = new Date(now - 2 * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const gardes = []; let taille = 0;
  for (const b of t.split('BEGIN:VEVENT').slice(1)) {
    const bloc = b.split('END:VEVENT')[0];
    const d = /DTSTART[^:\n]*:(\d{8})/.exec(bloc); if (!d) continue;
    if (/\nRRULE:/.test('\n' + bloc)) { const u = /UNTIL=(\d{8})/.exec(bloc); if (u && u[1] < seuil) continue; } else if (d[1] < seuil) continue;
    const lignes = bloc.split('\n').filter((x) => /^(DTSTART|SUMMARY|RRULE|EXDATE|STATUS)[:;]/.test(x)).map((x) => x.slice(0, 400));
    const e = 'BEGIN:VEVENT\n' + lignes.join('\n') + '\nEND:VEVENT\n';
    if (taille + e.length > PROFIL.icsMax) break;
    taille += e.length; gardes.push(e);
  }
  return 'BEGIN:VCALENDAR\n' + gardes.join('') + 'END:VCALENDAR\n';
}
/* lit au plus `max` octets : au-delà on coupe sans tout charger en mémoire (null = trop gros) */
async function lireBorne(r, max) {
  if (!r.body) return '';
  const l = r.body.getReader(), d = new TextDecoder(); let n = 0, t = '';
  for (;;) { const { done, value } = await l.read(); if (done) return t + d.decode(); n += value.length; if (n > max) { await l.cancel().catch(() => {}); return null; } t += d.decode(value, { stream: true }); }
}
/* lit l'agenda chez Google / Outlook / iCloud ; chaque redirection est revérifiée contre la liste fermée */
export async function recupererIcs(adresse, f) {
  let u = String(adresse || '').replace(/^webcal:/i, 'https:');
  for (let i = 0; i < 4; i++) {
    let o; try { o = new URL(u); } catch { return { ok: false, raison: 'lien' }; }
    if (o.protocol !== 'https:' || !AGENDA_HOTES.test(o.hostname) || o.username || o.password) return { ok: false, raison: 'site' };
    let r; try { r = await f(o.href, { redirect: 'manual', headers: { accept: 'text/calendar' }, signal: AbortSignal.timeout(8000) }); } catch { return { ok: false, raison: 'injoignable' }; }
    if (r.status >= 300 && r.status < 400) { const l = r.headers.get('location'); if (!l) return { ok: false, raison: 'redirection' }; try { u = new URL(l, o).href; continue; } catch { return { ok: false, raison: 'redirection' }; } }
    if (!r.ok) return { ok: false, raison: 'http_' + r.status };
    let texte; try { texte = await lireBorne(r, 12 * 1024 * 1024); } catch { return { ok: false, raison: 'injoignable' }; }
    if (texte === null) return { ok: false, raison: 'trop_gros' };
    if (!/BEGIN:VCALENDAR/.test(texte)) return { ok: false, raison: 'pas_agenda' };
    return { ok: true, texte };
  }
  return { ok: false, raison: 'redirection' };
}
/* l'agenda d'une personne : la copie si elle a moins de 6 h, sinon on relit (au plus un essai toutes les 15 min) */
async function agendaDe(db, secret, cle, f, now, forcer) {
  const l = await un(db, 'SELECT url, ics, ts, essai, etat FROM carnet_agenda WHERE cle = ?', cle);
  if (!l || !l.url) return { lie: false, ics: '', ts: 0, etat: '' };
  const lireCopie = async () => (l.ics ? new TextDecoder().decode(await dechiffrer(secret, deB64(l.ics), 'carnetagenda-ics:' + cle)) : '');
  const frais = now - Number(l.ts) < PROFIL.rafraichir, calme = now - Number(l.essai) < PROFIL.reessai;
  if (!forcer && (frais || calme)) return { lie: true, ics: await lireCopie(), ts: Number(l.ts), etat: l.etat };
  let adresse = ''; try { adresse = new TextDecoder().decode(await dechiffrer(secret, deB64(l.url), 'carnetagenda-url:' + cle)); } catch { return { lie: true, ics: '', ts: 0, etat: 'illisible' }; }
  const r = await recupererIcs(adresse, f);
  if (!r.ok) { await faire(db, 'UPDATE carnet_agenda SET essai = ?, etat = ? WHERE cle = ?', now, r.raison, cle); return { lie: true, ics: await lireCopie(), ts: Number(l.ts), etat: r.raison }; }
  const ics = alleger(r.texte, now);
  await faire(db, 'UPDATE carnet_agenda SET ics = ?, ts = ?, essai = ?, etat = ? WHERE cle = ?', b64(await chiffrer(secret, enc(ics), 'carnetagenda-ics:' + cle)), now, now, 'ok', cle);
  return { lie: true, ics, ts: now, etat: 'ok' };
}

/* ── les rappels qui doivent sonner maintenant ── */
export function localDe(tz, now) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: (+p.hour) * 60 + (+p.minute) };
  } catch { return null; }
}
/* écart en jours entre deux dates AAAA-MM-JJ (0 = le même jour) */
const ecart = (d, ref) => Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(ref + 'T00:00:00Z')) / 864e5);
const veille = (d) => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const hm = (h) => h.replace(':', 'h');
export function dues(profil, loc) {
  const out = [], base = { url: 'https://carnet.kd-mc.com/', requireInteraction: true };
  for (const r of profil.rappels || []) {
    /* 23 h 58 sonne encore à 00 h 01 : c'est le rappel de la veille */
    const hier = loc.minutes < enMin(r.heure), d = loc.minutes - enMin(r.heure) + (hier ? 1440 : 0);
    if (d >= 0 && d < PROFIL.fenetre) out.push({ k: `r|${hier ? veille(loc.date) : loc.date}|${r.heure}|${court(r.texte)}`, msg: Object.assign({ title: '⏰ Mon Carnet', body: r.texte, tag: 'carnet-rappel' }, base) });
  }
  for (const r of profil.rdv || []) {
    const j = ecart(r.d, loc.date);
    if (!(Math.abs(j) <= 1) || (!r.h && j !== 0)) continue;
    if (r.h) {
      const dbt = enMin(r.h) + j * 1440;   /* 00 h 30 demain s'annonce ce soir à 23 h 30 */
      if (loc.minutes >= dbt - PROFIL.avantRdv && loc.minutes < dbt + 10) out.push({ k: `d|${r.d}|${r.h}|${court(r.t)}`, msg: Object.assign({ title: '📅 Rendez-vous à ' + hm(r.h), body: r.t, tag: 'carnet-rdv' }, base) });
    } else if (loc.minutes >= PROFIL.matin && loc.minutes < PROFIL.matin + PROFIL.fenetre) out.push({ k: `d|${r.d}||${court(r.t)}`, msg: Object.assign({ title: '📅 Aujourd’hui', body: r.t, tag: 'carnet-rdv' }, base) });
  }
  return out;
}
async function envoyerA(env, db, s, msg, f) {
  let statut = 0;
  try {
    const r = await f(env.KDMC_PUSH_URL.replace(/\/$/, '') + '/web-push', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.KDMC_PUSH_TOKEN }, body: JSON.stringify({ subscription: JSON.parse(s.sub), payload: msg }), signal: AbortSignal.timeout(DELAI) });
    statut = r.status;
  } catch { statut = 0; }
  if (statut === 404 || statut === 410) { await faire(db, 'DELETE FROM carnet_push WHERE id = ?', s.id); return 'parti'; }
  if (statut >= 200 && statut < 300) { if (s.echecs) await faire(db, 'UPDATE carnet_push SET echecs = 0 WHERE id = ?', s.id); return 'ok'; }
  /* pas de réponse : le message est peut-être parti, on ne le renvoie pas */
  if (!statut) return 'inconnu';
  /* 401, 403, 429, 5xx : panne de NOTRE service d'envoi, pas du téléphone → on ne le punit pas */
  if (statut === 401 || statut === 403 || statut === 429 || statut >= 500) return 'echec';
  await faire(db, 'UPDATE carnet_push SET echecs = echecs + 1 WHERE id = ?', s.id);
  if ((s.echecs | 0) + 1 >= 20) { await faire(db, 'DELETE FROM carnet_push WHERE id = ?', s.id); return 'parti'; }
  return 'refus';   /* c'est CE téléphone qui est refusé : le renvoyer ne changerait rien */
}
/* Un passage d'horloge (toutes les 3 min tant qu'un téléphone est abonné). Renvoie le nombre d'abonnements restants. */
export async function tickCarnet(env, now = Date.now(), f = fetch) {
  const db = env && env.CERCLE_DB, secret = env && env.KDMC_SSO_SECRET;
  if (!db || !secret || !env.KDMC_PUSH_URL || !env.KDMC_PUSH_TOKEN) return 0;
  await schema(db); await base(db);
  /* seulement les membres dont le compte est encore relié : retirer ou délier une personne la fait taire tout de suite */
  const subs = await tous(db, "SELECT p.id, p.cle, p.sub, p.tz, p.echecs FROM carnet_push p JOIN carnet_membres m ON m.cle = p.cle WHERE m.uid <> '' ORDER BY p.id LIMIT ?", PROFIL.abonnes);
  if (!subs.length) return 0;
  await faire(db, 'DELETE FROM carnet_envoye WHERE ts < ?', now - 3 * 864e5);
  const parCle = new Map(); for (const s of subs) { if (!parCle.has(s.cle)) parCle.set(s.cle, []); parCle.get(s.cle).push(s); }
  let restants = subs.length;
  for (const [cle, l] of parCle) {
    const loc = localDe(l[0].tz, now); if (!loc) continue;
    const profil = await lireProfil(db, secret, cle);
    for (const e of dues(profil, loc)) {
      /* « envoyé » d'abord : un second réveil, une reprise ou un double appareil ne sonnent jamais deux fois */
      const r = await faire(db, 'INSERT OR IGNORE INTO carnet_envoye (k, ts) VALUES (?, ?)', cle + '|' + e.k, now);
      if (!(r && r.meta && r.meta.changes > 0)) continue;
      const suites = []; for (const s of l) { const x = await envoyerA(env, db, s, e.msg, f); suites.push(x); if (x === 'parti') restants--; }
      /* le service d'envoi est en panne pour tous (il a répondu « non ») : rien n'a sonné → on réessaie au prochain passage, tant que c'est l'heure */
      if (suites.includes('echec') && !suites.includes('ok') && !suites.includes('inconnu')) await faire(db, 'DELETE FROM carnet_envoye WHERE k = ?', cle + '|' + e.k);
    }
  }
  return restants;
}
async function armer(env) { try { if (!env.APPEL_REVEIL) return; await env.APPEL_REVEIL.get(env.APPEL_REVEIL.idFromName('horloge')).fetch('https://horloge/armer'); } catch { /* l'horloge se réarme à la prochaine ouverture */ } }

/* ── les routes ── */
const CHEMINS = new Set(['profil', 'agenda', 'push-cle', 'push-abonner', 'push-retirer', 'push-essai', 'admin/etat', 'admin/agenda', 'admin/profil', 'admin/push-essai']);
export async function handleCarnetRappels(request, url, env, outils) {
  const chemin = url.pathname.replace(/^\/__carnet\/?/, '');
  if (!CHEMINS.has(chemin)) return null;
  const origine = request.headers.get('Origin') || '';
  const cors = ORIGINE_DOMAINE.test(origine) ? { 'Access-Control-Allow-Origin': origine, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' } : {};
  const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: Object.assign({ 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, cors) });
  const m = request.method;
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: Object.assign({ 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'content-type,authorization,x-kdmc-sso,x-kdmc-admin' }, cors) });
  const db = env && env.CERCLE_DB, secret = env && env.KDMC_SSO_SECRET;
  if (!db || !secret) return J({ ok: false, reason: 'indisponible' }, 503);
  if (m === 'POST' && !ORIGINE_DOMAINE.test(origine)) return J({ ok: false, reason: 'origine' }, 403);
  await schema(db); await base(db);
  const now = outils.now ? outils.now() : Date.now();
  const f = outils.fetch || fetch;
  const qui = await moi(db, outils, request);
  if (!qui) return J({ ok: false, reason: 'non_connecte' }, 401);
  if (!qui.membre) return J({ ok: false, reason: qui.raison || 'pas_membre' }, 403);

  /* la clé de la personne visée : la sienne, ou (admin) celle qu'il désigne parmi les membres */
  let cle = qui.auteur;
  if (chemin.startsWith('admin/') || (qui.admin && url.searchParams.get('cle'))) {
    if (!qui.admin) return J({ ok: false, reason: 'admin_requis' }, 401);
    let b = {};
    if (m === 'POST') { b = await lireCorps(request); if (b.trop) return J({ ok: false, reason: 'trop_long' }, 413); }
    const visee = cleDe(b.cle || b.nom || url.searchParams.get('cle'));
    if (!visee) return J({ ok: false, reason: 'nom_complet' }, 400);
    if (!await un(db, 'SELECT cle FROM carnet_membres WHERE cle = ?', visee)) return J({ ok: false, reason: 'pas_membre' }, 404);
    cle = visee; request._corps = b;
  }
  const corps = async () => { if (request._corps) return request._corps; const b = await lireCorps(request); return b.trop ? null : b; };

  if (chemin === 'admin/etat' && m === 'GET') {
    const p = await lireProfil(db, secret, cle), a = await un(db, 'SELECT url, ts, etat FROM carnet_agenda WHERE cle = ?', cle);
    const n = await tous(db, 'SELECT id FROM carnet_push WHERE cle = ? LIMIT ?', cle, PROFIL.appareils + 1);
    return J({ ok: true, favoris: p.favoris, rappels: p.rappels, rdv: p.rdv.length, maj: p.maj, agenda: { lie: !!(a && a.url), ts: a ? Number(a.ts) : 0, etat: a ? a.etat : '' }, appareils: n.length });
  }
  if (chemin === 'admin/agenda' && m === 'POST') {
    const b = request._corps, adresse = String(b.url == null ? '' : b.url).trim();
    if (!adresse) { await faire(db, 'DELETE FROM carnet_agenda WHERE cle = ?', cle); await journal(outils, request, qui, 'modifié', 'membre'); return J({ ok: true, lie: false }); }
    const r = await recupererIcs(adresse, f);
    if (!r.ok) return J({ ok: false, reason: r.raison }, r.raison === 'site' || r.raison === 'lien' ? 400 : 502);
    const ics = alleger(r.texte, now);
    await faire(db, `INSERT INTO carnet_agenda (cle, url, ics, ts, essai, etat) VALUES (?, ?, ?, ?, ?, 'ok')
      ON CONFLICT(cle) DO UPDATE SET url = excluded.url, ics = excluded.ics, ts = excluded.ts, essai = excluded.essai, etat = 'ok'`,
      cle, b64(await chiffrer(secret, enc(adresse.replace(/^webcal:/i, 'https:')), 'carnetagenda-url:' + cle)), b64(await chiffrer(secret, enc(ics), 'carnetagenda-ics:' + cle)), now, now);
    await journal(outils, request, qui, 'modifié', 'membre');
    return J({ ok: true, lie: true, evenements: (ics.match(/BEGIN:VEVENT/g) || []).length });
  }
  if (chemin === 'admin/profil' && m === 'POST') {
    const b = request._corps; let maj = 0;
    for (let i = 0; i < 3 && !maj; i++) { const avant = await lireProfil(db, secret, cle); maj = await ecrireProfil(db, secret, cle, { favoris: b.favoris, rappels: b.rappels, rdv: avant.rdv }, now, avant.maj); }
    if (!maj) return J({ ok: false, reason: 'change' }, 409);
    await journal(outils, request, qui, 'modifié', 'membre');
    return J({ ok: true });
  }
  if (chemin === 'profil') {
    if (m === 'GET') { const p = await lireProfil(db, secret, cle); return J({ ok: true, favoris: p.favoris, rappels: p.rappels, rdv: p.rdv, maj: p.maj }); }
    if (m !== 'POST') return J({ ok: false, reason: 'methode' }, 405);
    const b = await corps(); if (!b) return J({ ok: false, reason: 'trop_long' }, 413);
    const maj = await ecrireProfil(db, secret, cle, b, now, Number(b.maj) || 0);
    if (!maj) return J({ ok: false, reason: 'change' }, 409);   /* le téléphone relit, réunit, puis renvoie */
    const p = profilPropre(b);
    return J({ ok: true, maj, favoris: p.favoris, rappels: p.rappels });
  }
  if (chemin === 'agenda' && m === 'GET') {
    const a = await agendaDe(db, secret, cle, f, now, false);
    return J({ ok: true, lie: a.lie, ics: a.ics, ts: a.ts, etat: a.etat });
  }
  if (chemin === 'push-cle' && m === 'GET') {
    try {
      if (!env.KDMC_PUSH_URL) return J({ ok: false, reason: 'push_absent' });
      const h = await (await f(env.KDMC_PUSH_URL.replace(/\/$/, '') + '/health', { signal: AbortSignal.timeout(DELAI) })).json();
      return h && h.vapidPublic ? J({ ok: true, cle: h.vapidPublic }) : J({ ok: false, reason: 'cle_absente' });
    } catch { return J({ ok: false, reason: 'push_injoignable' }); }
  }
  if (m !== 'POST') return J({ ok: false, reason: 'methode' }, 405);
  const b = request._corps || await corps(); if (!b) return J({ ok: false, reason: 'trop_long' }, 413);
  if (chemin === 'push-abonner' || chemin === 'push-retirer') {
    if (chemin === 'push-abonner' && qui.admin) return J({ ok: false, reason: 'admin' }, 400);   /* l'admin n'est pas un membre : son téléphone ne sonnerait jamais */
    const sub = b.sub, endpoint = String((sub && sub.endpoint) || b.endpoint || '');
    if (chemin === 'push-retirer') { await faire(db, 'DELETE FROM carnet_push WHERE endpoint = ? AND cle = ?', endpoint, cle); return J({ ok: true, actif: false }); }
    if (!SERVICES_PUSH.test(endpoint) || endpoint.length > 600 || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return J({ ok: false, reason: 'abonnement_invalide' }, 400);
    const tz = String(b.tz || '').slice(0, 60); if (!localDe(tz, now)) return J({ ok: false, reason: 'fuseau_invalide' }, 400);
    const propre1 = JSON.stringify({ endpoint, keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) } });
    /* au plus 3 téléphones par personne : le plus ancien part quand un nouveau arrive */
    const mes = await tous(db, 'SELECT id, endpoint FROM carnet_push WHERE cle = ? ORDER BY id LIMIT ?', cle, PROFIL.appareils + 1);
    if (!mes.some((x) => x.endpoint === endpoint) && mes.length >= PROFIL.appareils) await faire(db, 'DELETE FROM carnet_push WHERE id = ?', mes[0].id);
    await faire(db, `INSERT INTO carnet_push (cle, endpoint, sub, tz, ajoute, echecs) VALUES (?, ?, ?, ?, ?, 0)
      ON CONFLICT(endpoint) DO UPDATE SET sub = excluded.sub, tz = excluded.tz, cle = excluded.cle, echecs = 0`, cle, endpoint, propre1, tz, now);
    await armer(env);
    return J({ ok: true, actif: true });
  }
  if (chemin === 'push-essai' || chemin === 'admin/push-essai') {
    /* une notification d'essai : « Si vous voyez ceci, tout est en place. » ; une par minute au plus */
    const prise = await faire(db, 'INSERT OR IGNORE INTO carnet_envoye (k, ts) VALUES (?, ?)', 'essai|' + cle + '|' + Math.floor(now / 60e3), now);
    if (!(prise && prise.meta && prise.meta.changes > 0)) return J({ ok: false, reason: 'trop_vite' }, 429);
    const l = await tous(db, 'SELECT id, sub, echecs FROM carnet_push WHERE cle = ? LIMIT ?', cle, PROFIL.appareils);
    if (!l.length) return J({ ok: false, reason: 'aucun_appareil' }, 404);
    let n = 0; for (const s of l) if (await envoyerA(env, db, s, { title: '✅ Mon Carnet', body: 'Si vous voyez ce message, les rappels sonneront même quand l’application est fermée.', url: 'https://carnet.kd-mc.com/', tag: 'carnet-essai' }, f) === 'ok') n++;
    return J({ ok: n > 0, envoyes: n }, n > 0 ? 200 : 502);
  }
  return J({ ok: false, reason: 'inconnu' }, 404);
}
