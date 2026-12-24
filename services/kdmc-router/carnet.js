/* ═══ LE CARNET EN COMMUN (carnet.kd-mc.com) ═══
 *
 * Kevin, 8 et 9.12.2026 : un espace privé partagé par quelques membres choisis par lui (trois personnes), avec leurs comptes du domaine
 * déjà existants. On y range : notes en commun, rendez-vous (avec un lien de visio), vocaux, documents (photo ou PDF) par dossier.
 * « Sécurisé par rapport aux données », « tout gratuit, vérifie les quotas », « au plus simple ».
 *
 * QUI ENTRE (rien n'est décidé par la page) :
 *   - Kevin = l'admin PROUVÉ par le domaine. Il voit tout et gère la liste des membres (/admin/*).
 *   - Un membre = une session du domaine au code PROUVÉ (code ou Face ID), pas en attente, dont le nom (mots triés, sans accent) est sur la
 *     liste des membres. La ligne du membre est LIÉE à l'uid de son compte : au premier passage seulement si le domaine confirme que ce nom
 *     appartient à cet uid (`uidDe`), ensuite tout autre compte est refusé (un homonyme inscrit dans l'autre ordre n'entre pas).
 *   - Écriture : origine *.kd-mc.com exigée.
 * CE QUI EST RANGÉ : base D1 gratuite `kdmc-cercle` (tables carnet_*) et fichiers dans R2 (préfixe `carnet/`). TOUT le contenu est CHIFFRÉ
 *   (AES-GCM 256, clé dérivée par HKDF du secret des sessions avec l'étiquette dédiée ci-dessous) : la base et le stockage ne contiennent
 *   que du chiffré. Ce n'est pas un chiffrement « de bout en bout » : le domaine sait déchiffrer pour servir les membres.
 *   Les noms des membres ne vivent que dans la base, jamais dans le dépôt. Aucune IA, aucun service extérieur, rien dans les journaux.
 * COÛT (quotas gratuits) : une liste = 200 lignes au plus par l'index (type, quand) ; un membre = 1 ligne (clé primaire) ; jamais de comptage de table entière ;
 *   la place prise est un total tenu à jour (carnet_total), plafonné à 1 Go (R2 gratuit : 10 Go pour tout le compte) ; fichier ≤ 8 Mo.
 * Tests : services/kdmc-router/carnet.test.mjs (D1 sur SQLite, R2 simulé, sabotages). */

export const LIMITES = { texteMax: 4000, titreMax: 120, lienMax: 500, liste: 200, fichierMax: 8 * 1024 * 1024, totalMax: 1024 * 1024 * 1024, membres: 12, corpsMax: 16 * 1024 };
export const TYPES = ['note', 'rdv', 'doc', 'vocal', 'anniv', 'musique', 'contact', 'message'];
/* types écrits par POST ajouter (les fichiers passent par « envoyer ») */
const TYPES_TEXTE = ['note', 'rdv', 'anniv', 'musique', 'contact', 'message'];
/* recherche de musique et titre d'un lien : services publics gratuits, sans clé ; seule la recherche tapée (ou le lien) part, jamais un nom de la famille */
const DEEZER = 'https://api.deezer.com';
const OEMBED = [[/^https:\/\/open\.spotify\.com\//, 'https://open.spotify.com/oembed?url='], [/^https:\/\/(www\.|m\.|music\.)?youtube\.com\/|^https:\/\/youtu\.be\//, 'https://www.youtube.com/oembed?format=json&url=']];
export const ARBRE = 'https://arbre.kd-mc.com/';
const ETIQUETTE = 'kdmc-carnet-v1';
const ORIGINE_DOMAINE = /^https:\/\/([a-z0-9-]+\.)*kd-mc\.com$/i;
const MIME_OK = /^(image\/(jpeg|png|webp|heic|heif|gif)|application\/pdf|audio\/(webm|mp4|mpeg|ogg|aac|x-m4a|wav))$/;

export function cleDe(nom) {
  const mots = String(nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  if (mots.length < 2 || mots.length > 8) return '';
  const cle = mots.sort().join('-');
  return cle.length <= 80 ? cle : '';
}
export const propre = (t, max) => String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
const lienPropre = (l) => { const s = propre(l, LIMITES.lienMax); return /^https:\/\/[^\s<>"']+$/i.test(s) ? s : ''; };
/* un numéro : chiffres, « + » et espaces seulement, au moins 6 chiffres */
export const telPropre = (t) => { const s = propre(t, 30).replace(/[^0-9+ ]/g, '').replace(/\s+/g, ' ').trim(); return (s.match(/[0-9]/g) || []).length >= 6 ? s : ''; };
/* jour/mois valides → clé de tri mois*100+jour (1er janvier = 101) ; 0 sinon */
export function cleAnniv(jour, mois) {
  const j = Number(jour), mo = Number(mois);
  if (!Number.isInteger(j) || !Number.isInteger(mo) || mo < 1 || mo > 12 || j < 1) return 0;
  return j <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1] ? mo * 100 + j : 0;
}

/* ── chiffrement ── */
const enc = (s) => new TextEncoder().encode(s);
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const _cles = new Map();
async function cle(secret) {
  if (_cles.has(secret)) return _cles.get(secret);
  const ikm = await crypto.subtle.importKey('raw', enc(secret), 'HKDF', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc('kd-mc.com'), info: enc(ETIQUETTE) }, ikm, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  _cles.set(secret, k); return k;
}
export async function chiffrer(secret, octets, ad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc(ad) }, await cle(secret), octets));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
export async function dechiffrer(secret, octets, ad) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets.subarray(0, 12), additionalData: enc(ad) }, await cle(secret), octets.subarray(12)));
}

/* ── base ── */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS carnet_membres (cle TEXT PRIMARY KEY, nom TEXT NOT NULL, uid TEXT NOT NULL DEFAULT '', ajoute INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS carnet_items (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, quand INTEGER NOT NULL DEFAULT 0, cree INTEGER NOT NULL,
    maj INTEGER NOT NULL, auteur TEXT NOT NULL DEFAULT '', taille INTEGER NOT NULL DEFAULT 0, fichier TEXT NOT NULL DEFAULT '', retire INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS carnet_items_type ON carnet_items (type, retire, quand)`,
  `CREATE TABLE IF NOT EXISTS carnet_total (k INTEGER PRIMARY KEY, octets INTEGER NOT NULL DEFAULT 0)`,
  /* le SUIVI (Kevin 16.12.2026) : ce que la personne fait dans son carnet (jeux, réponses, temps, avis, arbre) ; jamais un texte, jamais un nom */
  `CREATE TABLE IF NOT EXISTS carnet_suivi (id INTEGER PRIMARY KEY AUTOINCREMENT, qui TEXT NOT NULL, ts INTEGER NOT NULL, k TEXT NOT NULL,
    jeu TEXT NOT NULL DEFAULT '', ok INTEGER NOT NULL DEFAULT -1, niv INTEGER NOT NULL DEFAULT 0, duree INTEGER NOT NULL DEFAULT 0, val TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS carnet_suivi_ts ON carnet_suivi (ts)`,
  `CREATE TABLE IF NOT EXISTS carnet_suivi_jour (qui TEXT NOT NULL, jour TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (qui, jour))`,
];
/* messages directs (9.12) : destinataire et « lu » ; colonnes ajoutées sans toucher aux lignes existantes */
const AJOUTS = [`ALTER TABLE carnet_items ADD COLUMN pour TEXT NOT NULL DEFAULT ''`, `ALTER TABLE carnet_items ADD COLUMN lu INTEGER NOT NULL DEFAULT 0`];
const INDEX_POUR = `CREATE INDEX IF NOT EXISTS carnet_items_pour ON carnet_items (pour, lu)`;
const _prets = new WeakSet();
export async function schema(db) {
  if (_prets.has(db)) return;
  for (const s of SCHEMA) await db.prepare(s).run();
  for (const s of AJOUTS) { try { await db.prepare(s).run(); } catch { /* colonne déjà là */ } }
  await db.prepare(INDEX_POUR).run();
  _prets.add(db);
}
const un = (db, sql, ...p) => db.prepare(sql).bind(...p).first();
const tous = async (db, sql, ...p) => (await db.prepare(sql).bind(...p).all()).results || [];
const faire = (db, sql, ...p) => db.prepare(sql).bind(...p).run();

async function total(db) { const r = await un(db, 'SELECT octets FROM carnet_total WHERE k = 1'); return r ? Number(r.octets) : 0; }
async function ajouterTotal(db, n) { await faire(db, 'INSERT INTO carnet_total (k, octets) VALUES (1, ?) ON CONFLICT(k) DO UPDATE SET octets = MAX(0, carnet_total.octets + ?)', Math.max(0, n), n); }

/* Une personne retirée, déliée ou au compte supprimé : ses rappels se taisent tout de suite ; retirée ou supprimée,
   son profil et le lien de son agenda partent aussi. Tables de carnet-rappels.js : absentes = rien à effacer. */
async function oublier(db, cle, toutEffacer) {
  for (const t of toutEffacer ? ['carnet_push', 'carnet_agenda', 'carnet_profil'] : ['carnet_push']) { try { await faire(db, `DELETE FROM ${t} WHERE cle = ?`, cle); } catch { /* table absente */ } }
}
export async function carnetCompteSupprime(env, uid) {
  const db = env && env.CERCLE_DB; if (!db || !uid) return;
  try {
    for (const x of await tous(db, 'SELECT cle FROM carnet_membres WHERE uid = ? LIMIT 5', uid)) { await oublier(db, x.cle, true); await faire(db, "UPDATE carnet_membres SET uid = '' WHERE cle = ?", x.cle); }
  } catch { /* carnet jamais ouvert */ }
}

/* Qui est-ce pour le carnet ? → { admin, membre, nom, cle } ; null = personne. */
export async function moi(db, outils, request) {
  const q = await outils.qui(request);
  if (!q) return null;
  if (q.admin) return { admin: true, membre: true, nom: 'Kevin', auteur: 'admin', uid: q.uid || 'kdmc_admin' };
  if (!q.prouve || q.attente) return { admin: false, membre: false, raison: q.attente ? 'compte_en_attente' : 'code_requis' };
  const c = cleDe(q.nom);
  if (!c) return { admin: false, membre: false, raison: 'pas_membre' };
  const m = await un(db, 'SELECT cle, nom, uid FROM carnet_membres WHERE cle = ?', c);
  if (!m) return { admin: false, membre: false, raison: 'pas_membre' };
  /* Le compte est relié par Kevin quand il ajoute la personne (jamais au premier passage) ;
     sans lien, ou avec un autre compte : même réponse que « pas sur la liste » (on ne révèle rien). */
  if (!m.uid || m.uid !== q.uid) return { admin: false, membre: false, raison: 'pas_membre' };
  return { admin: false, membre: true, nom: m.nom, auteur: c, uid: q.uid };
}

/* LE JOURNAL DU DOMAINE (Kevin 16.12.2026 : « les connexions, l'historique des modifications, des visites… pour mon carnet, dans mon domaine aussi ;
   à chaque fois qu'on crée quelque chose, ça s'ajoute à mon domaine, à tout ce que j'ai comme historique ») : chaque écriture du Carnet
   va dans le fil « Qui se connecte » (table activite) comme les autres apps. JAMAIS le contenu (texte, titre, nom, fichier) : seulement
   ce qui a été fait et sur quel genre d'élément. Ne bloque jamais l'écriture (une panne du journal ne coûte pas une note de la maman). */
export const APP_JOURNAL = 'carnet.kd-mc.com';
const GENRE = { membre: 'un membre du Carnet', note: 'une note', rdv: 'un rendez-vous', anniv: 'un anniversaire', musique: 'une musique', contact: 'un contact', message: 'un message', doc: 'un document', vocal: 'un message vocal' };
export function detailJournal(action, type, pour) {
  const g = GENRE[type] || 'un élément';
  if (type === 'message' && action === 'ajouté') return 'a écrit un message ' + (pour === 'admin' ? 'à Kevin' : 'à un membre');
  if (type === 'message' && action === 'lu') return 'a lu un message';
  return 'a ' + action + ' ' + g;
}
export async function journal(outils, request, qui, action, type, pour) {
  try {
    if (!outils || typeof outils.noter !== 'function' || !qui || !qui.uid) return;
    await outils.noter({ uid: qui.uid, nom: qui.nom || '', type: type === 'message' ? 'message' : 'modif', app: APP_JOURNAL, detail: detailJournal(action, type, pour),
      appareil: outils.appareilDe ? outils.appareilDe(request) : '' }, request);
  } catch { /* le journal ne fait jamais échouer le Carnet */ }
}

/* LE SUIVI DE LA PERSONNE (Kevin 16.12.2026 : « les retours et l'historique des actions, du temps de toutes les actions de ma mère, l'évolution de son
   travail, les jeux auxquels elle joue, les scores… quand elle confirme les photos, qu'elle intervient sur l'arbre, n'importe où ») : l'appli envoie
   en silence de petits événements fermés (pas un mot de texte) ; Kevin seul les relit (admin/suivi). Son appli à elle n'affiche rien de tout ça.
   Gratuit : une ligne par événement, plafond par personne et par jour (compteur à clé primaire), lecture de Kevin bornée (index ts + LIMIT). */
export const SUIVI = { jour: 400, garde: 400 * 864e5, lecture: 3000, joursMax: 120, dureeMax: 4 * 3600 };
const SUIVI_K = ['rep', 'partie', 'avis', 'arbre', 'ouvre'];
const SUIVI_VAL = { avis: ['oui', 'un', 'non', 'garde', 'enleve'], arbre: ['souvenir', 'photo', 'valider', 'fiche', 'exercice'], ouvre: ['', 'jour'] };
const ARBRE_DIT = { souvenir: 'a ajouté un souvenir à l’arbre', photo: 'a envoyé une photo à l’arbre', valider: 'a ouvert « À valider » dans l’arbre', fiche: 'a ouvert une fiche de l’arbre', exercice: 'a fait un exercice de l’arbre' };
const jourParis = (ts) => { try { return new Date(ts).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); } catch { return new Date(ts).toISOString().slice(0, 10); } };
/* un événement reçu → la ligne propre, ou null si quelque chose ne va pas (rien d'inconnu ne passe) */
export function evenementSuivi(b) {
  if (!b || !SUIVI_K.includes(b.k)) return null;
  const jeu = typeof b.jeu === 'string' && /^[a-z0-9]{1,24}$/.test(b.jeu) ? b.jeu : '';
  if ((b.k === 'rep' || b.k === 'partie') && !jeu) return null;
  const val = typeof b.val === 'string' ? b.val : '';
  if (SUIVI_VAL[b.k] && !SUIVI_VAL[b.k].includes(val)) return null;
  const n = (v, min, max, def) => { const x = Number(v); return Number.isInteger(x) && x >= min && x <= max ? x : def; };
  return { k: b.k, jeu, val, ok: b.k === 'rep' ? n(b.ok, 0, 1, -1) : -1, niv: n(b.niv, 0, 5, 0), duree: b.k === 'partie' ? n(Math.round(Number(b.duree)), 0, SUIVI.dureeMax, 0) : 0 };
}
/* Ce que Kevin lit : par personne, par jeu, par semaine (évolution), les gestes sur l'arbre et les derniers événements. Calculé ici, rien de lourd côté page. */
export function resumeSuivi(lignes, noms, now) {
  const gens = {};
  for (const e of lignes) {
    const g = gens[e.qui] || (gens[e.qui] = { nom: noms[e.qui] || 'Un membre', jours: {}, temps: 0, parties: 0, reponses: 0, reussies: 0, jeux: {}, semaines: {}, arbre: {}, avis: {}, derniers: [], dernier: 0 });
    const j = jourParis(e.ts); g.jours[j] = 1; if (e.ts > g.dernier) g.dernier = e.ts;
    const sem = jourParis(e.ts - ((new Date(e.ts).getUTCDay() + 6) % 7) * 864e5);
    const s = g.semaines[sem] || (g.semaines[sem] = { parties: 0, temps: 0, reponses: 0, reussies: 0 });
    if (e.jeu && (e.k === 'rep' || e.k === 'partie')) {
      const x = g.jeux[e.jeu] || (g.jeux[e.jeu] = { parties: 0, temps: 0, reponses: 0, reussies: 0, niveau: 0, dernier: 0 });
      if (e.k === 'partie') { x.parties++; x.temps += e.duree; g.parties++; g.temps += e.duree; s.parties++; s.temps += e.duree; }
      if (e.k === 'rep') { x.reponses++; g.reponses++; s.reponses++; if (e.ok === 1) { x.reussies++; g.reussies++; s.reussies++; } if (e.ts >= x.dernier && e.niv) x.niveau = e.niv; }
      if (e.ts > x.dernier) x.dernier = e.ts;
    }
    if (e.k === 'arbre') g.arbre[e.val] = (g.arbre[e.val] || 0) + 1;
    if (e.k === 'avis' && e.jeu) { const a = g.avis[e.jeu] || (g.avis[e.jeu] = {}); a[e.val] = (a[e.val] || 0) + 1; }
    if (g.derniers.length < 40 && e.k !== 'rep') g.derniers.push({ ts: e.ts, k: e.k, jeu: e.jeu, val: e.val, duree: e.duree });
  }
  return Object.keys(gens).map((q) => { const g = gens[q]; g.jours = Object.keys(g.jours).length; g.semaines = Object.keys(g.semaines).sort().map((w) => Object.assign({ semaine: w }, g.semaines[w])); return g; })
    .sort((a, b) => b.dernier - a.dernier);
}

/* LA PORTE DE LA PAGE (Kevin 14.12.2026 : « Personne ne doit pouvoir se connecter sauf ma mère, ma sœur et moi ») : le routeur demande ici,
   avant de servir un fichier de carnet.kd-mc.com, si la personne est l'admin ou un membre RELIÉ de la liste. Même règle que l'API (moi) ;
   sans base ou en cas d'erreur : refus (l'admin passe déjà avant, au routeur). Une lecture par clé primaire, jamais la table. */
export async function membreDuCarnet(request, env, outils) {
  const db = env && env.CERCLE_DB;
  if (!db) return { ok: false, raison: 'pas_membre' };
  try {
    await schema(db); const q = await moi(db, outils, request);
    return q && q.membre ? { ok: true } : { ok: false, raison: q && q.raison === 'code_requis' ? 'code_requis' : 'pas_membre' };
  } catch { return { ok: false, raison: 'pas_membre' }; }
}

export async function lireCorps(request) {
  const t = await request.text();
  if (t.length > LIMITES.corpsMax) return { trop: true };
  try { return JSON.parse(t || '{}') || {}; } catch { return {}; }
}

/* Contenu d'un élément selon son type (tout le reste est jeté). */
function contenu(type, b) {
  const titre = propre(b.titre, LIMITES.titreMax);
  if (type === 'note') return { titre, texte: propre(b.texte, LIMITES.texteMax) };
  if (type === 'rdv') return { titre, texte: propre(b.texte, LIMITES.texteMax), lieu: propre(b.lieu, LIMITES.titreMax), visio: lienPropre(b.visio), rappel: Math.min(Math.max(Number(b.rappel) || 0, 0), 10080) };
  if (type === 'anniv') {
    const an = Number(b.annee); const nom = propre(b.nom || b.titre, LIMITES.titreMax);
    return { titre: nom, nom, jour: Number(b.jour) || 0, mois: Number(b.mois) || 0, annee: Number.isInteger(an) && an >= 1900 && an <= 2100 ? an : 0, rappel: Math.min(Math.max(Number.isFinite(Number(b.rappel)) ? Number(b.rappel) : 1, 0), 30), texte: propre(b.texte, 500) };
  }
  if (type === 'musique') {
    const dz = Number(b.deezer);
    return { titre, artiste: propre(b.artiste, LIMITES.titreMax), lien: lienPropre(b.lien), texte: propre(b.texte, 500), liste: propre(b.liste, 60), album: propre(b.album, 60),
      deezer: Number.isInteger(dz) && dz > 0 && dz < 1e13 ? dz : 0, image: lienPropre(b.image) };
  }
  if (type === 'message') return { texte: propre(b.texte, 1000) };
  if (type === 'contact') { const nom = propre(b.nom || b.titre, LIMITES.titreMax); return { titre: nom, nom, tel: telPropre(b.tel), texte: propre(b.texte, 500) }; }
  return { titre, texte: propre(b.texte, LIMITES.texteMax), dossier: propre(b.dossier, 60) || 'Divers' };
}
/* un élément est-il assez rempli pour être gardé ? '' = oui, sinon la raison */
function manque(type, c) {
  if (type === 'anniv') return !c.nom ? 'nom' : !cleAnniv(c.jour, c.mois) ? 'date' : '';
  if (type === 'contact') return !c.nom ? 'nom' : !c.tel ? 'tel' : '';
  if (type === 'musique') return !c.titre && !c.lien && !c.deezer ? 'vide' : '';
  if (type === 'message') return !c.texte ? 'vide' : '';
  return !c.titre && !c.texte ? 'vide' : '';
}

export async function handleCarnet(request, url, env, outils) {
  const origine = request.headers.get('Origin') || '';
  const cors = ORIGINE_DOMAINE.test(origine) ? { 'Access-Control-Allow-Origin': origine, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' } : {};
  const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: Object.assign({ 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, cors) });
  const m = request.method;
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: Object.assign({ 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'content-type,authorization,x-kdmc-sso,x-kdmc-admin,x-carnet-titre,x-carnet-dossier,x-carnet-type' }, cors) });
  const db = env && env.CERCLE_DB; const secret = env && env.KDMC_SSO_SECRET;
  if (!db || !secret) return J({ ok: false, reason: 'indisponible' }, 503);
  if (m === 'POST' && !ORIGINE_DOMAINE.test(origine)) return J({ ok: false, reason: 'origine' }, 403);
  await schema(db);
  const chemin = url.pathname.replace(/^\/__carnet\/?/, '');
  const now = outils.now ? outils.now() : Date.now();
  const qui = await moi(db, outils, request);

  if (chemin === 'moi' && m === 'GET') {
    /* « Vue membre » (cookie d'AFFICHAGE, jamais une preuve) : l'admin voit son carnet comme un membre. Ne fait que baisser la vue ; admin/* vérifie toujours qui.admin. */
    const apercu = !!qui?.admin && /(?:^|;\s*)kdmc_vue=membre(?:;|$)/.test(request.headers.get('cookie') || '');
    return J({ ok: true, connecte: !!qui, membre: !!qui?.membre, admin: !!qui?.admin && !apercu, nom: qui?.membre ? qui.nom : '', raison: qui ? qui.raison || '' : 'non_connecte', ...(apercu ? { apercu: 'membre' } : {}) });
  }
  if (!qui) return J({ ok: false, reason: 'non_connecte' }, 401);

  /* ── admin : la liste des membres ── */
  if (chemin.startsWith('admin/')) {
    if (!qui.admin) return J({ ok: false, reason: 'admin_requis' }, 401);
    const act = chemin.slice(6);
    if (act === 'membres' && m === 'GET') {
      const l = await tous(db, 'SELECT cle, nom, uid != \'\' AS lie, ajoute FROM carnet_membres ORDER BY ajoute LIMIT ?', LIMITES.membres);
      /* « compte » = le domaine connaît un compte à ce nom (au plus 12 lectures, à la demande de l'admin seulement) */
      for (const x of l) x.compte = !!x.lie || !!(outils.uidDe && await outils.uidDe(x.nom));
      return J({ ok: true, membres: l });
    }
    /* le suivi de chacun (Kevin seul) : les N derniers jours, au plus SUIVI.lecture lignes, par l'index ts */
    if (act === 'suivi' && m === 'GET') {
      const jours = Math.min(Math.max(Number(url.searchParams.get('jours')) || 30, 1), SUIVI.joursMax);
      const l = await tous(db, 'SELECT qui, ts, k, jeu, ok, niv, duree, val FROM carnet_suivi WHERE ts >= ? ORDER BY ts DESC LIMIT ?', now - jours * 864e5, SUIVI.lecture);
      const noms = {}; for (const x of await tous(db, 'SELECT cle, nom FROM carnet_membres LIMIT ?', LIMITES.membres)) noms[x.cle] = x.nom;
      return J({ ok: true, jours, complet: l.length < SUIVI.lecture, personnes: resumeSuivi(l, noms, now) });
    }
    if (m !== 'POST') return J({ ok: false, reason: 'methode' }, 405);
    const b = await lireCorps(request); if (b.trop) return J({ ok: false, reason: 'trop_long' }, 413);
    const nom = propre(b.nom, 60).replace(/[<>]/g, ' ').replace(/\s+/g, ' '); const c = cleDe(nom || b.cle);
    if (!c) return J({ ok: false, reason: 'nom_complet' }, 400);
    if (act === 'ajouter') {
      const n = await tous(db, 'SELECT cle FROM carnet_membres LIMIT ?', LIMITES.membres + 1);
      if (n.length >= LIMITES.membres && !n.some((x) => x.cle === c)) return J({ ok: false, reason: 'trop_de_membres' }, 400);
      /* Kevin relie ici le compte du domaine qui porte ce nom (sinon : relié plus tard par « Relier ») */
      const uid = (outils.uidDe && await outils.uidDe(nom)) || '';
      await faire(db, "INSERT INTO carnet_membres (cle, nom, ajoute, uid) VALUES (?, ?, ?, ?) ON CONFLICT(cle) DO UPDATE SET nom = excluded.nom, uid = CASE WHEN excluded.uid != '' THEN excluded.uid ELSE carnet_membres.uid END", c, nom, now, uid);
      await journal(outils, request, qui, 'ajouté', 'membre');
      return J({ ok: true, cle: c, compte: !!uid });
    }
    if (act === 'retirer') { await faire(db, 'DELETE FROM carnet_membres WHERE cle = ?', c); await oublier(db, c, true); await journal(outils, request, qui, 'retiré', 'membre'); return J({ ok: true }); }
    if (act === 'delier') { await faire(db, "UPDATE carnet_membres SET uid = '' WHERE cle = ?", c); await oublier(db, c, false); await journal(outils, request, qui, 'délié', 'membre'); return J({ ok: true }); }
    return J({ ok: false, reason: 'inconnu' }, 404);
  }

  if (!qui.membre) return J({ ok: false, reason: qui.raison || 'pas_membre' }, 403);

  /* ── lire ── */
  if (chemin === 'liste' && m === 'GET') {
    const type = url.searchParams.get('type');
    if (!TYPES.includes(type)) return J({ ok: false, reason: 'type' }, 400);
    const ordre = type === 'rdv' || type === 'anniv' ? 'ASC' : 'DESC';
    /* rendez-vous : seulement ceux à venir (ou commencés il y a moins de 2 h), sinon les vieux cachent les prochains */
    const depuis = type === 'rdv' ? now - 2 * 3600 * 1000 : 0;
    /* messages : seulement ceux que j'ai écrits ou qui me sont adressés (même Kevin ne lit pas ceux des autres) */
    const l = type === 'message'
      ? await tous(db, 'SELECT id, type, quand, cree, maj, auteur, pour, lu, taille, fichier, data FROM carnet_items WHERE type = ? AND retire = 0 AND (auteur = ? OR pour = ?) ORDER BY quand DESC, id DESC LIMIT ?', type, qui.auteur, qui.auteur, LIMITES.liste)
      : await tous(db, `SELECT id, type, quand, cree, maj, auteur, taille, fichier, data FROM carnet_items WHERE type = ? AND retire = 0 AND quand >= ? ORDER BY quand ${ordre}, id ${ordre} LIMIT ?`, type, depuis, LIMITES.liste);
    /* « de » = le nom du membre (jamais la clé technique) ; l'admin = Kevin */
    const noms = { admin: 'Kevin' };
    for (const x of await tous(db, 'SELECT cle, nom FROM carnet_membres LIMIT ?', LIMITES.membres)) noms[x.cle] = x.nom;
    const out = [];
    for (const x of l) {
      let c = {};
      if (x.data.startsWith('clair:')) {
        /* ligne posée à la main par l'admin dans la base (ex. un contact donné par Kevin) : nettoyée, chiffrée tout de suite, plus jamais en clair */
        try { c = contenu(x.type, JSON.parse(x.data.slice(6))); } catch { c = {}; }
        await faire(db, 'UPDATE carnet_items SET data = ? WHERE id = ?', b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + x.id)), x.id);
      } else {
        try { c = JSON.parse(new TextDecoder().decode(await dechiffrer(secret, deB64(x.data), 'carnet:' + x.id))); } catch { c = { titre: '(illisible)' }; }
      }
      const o = Object.assign(c, { id: x.id, type: x.type, quand: x.quand, cree: x.cree, maj: x.maj, de: noms[x.auteur] || '', mien: !!qui.admin || x.auteur === qui.auteur, taille: x.taille, fichier: !!x.fichier });
      if (type === 'message') Object.assign(o, { mien: x.auteur === qui.auteur, pour: noms[x.pour] || '', pourMoi: x.pour === qui.auteur, lu: !!x.lu });
      out.push(o);
    }
    return J({ ok: true, items: out });
  }
  /* la famille : Kevin + les membres, avec le téléphone de leur fiche d'inscription (au plus 13 lectures, membres seulement), et le lien de l'arbre */
  if (chemin === 'famille' && m === 'GET') {
    const tel = async (uid) => (outils.telDe ? telPropre(await outils.telDe(uid)) : '');
    const gens = [{ nom: 'Kevin', tel: await tel('kdmc_admin'), moi: !!qui.admin }];
    for (const x of await tous(db, 'SELECT cle, nom, uid FROM carnet_membres ORDER BY ajoute LIMIT ?', LIMITES.membres)) {
      if (!x.uid) continue;
      gens.push({ nom: x.nom, tel: await tel(x.uid), moi: x.cle === qui.auteur });
    }
    return J({ ok: true, moi: qui.nom, personnes: gens, arbre: ARBRE });
  }
  /* messages pas encore lus, pour la pastille de l'accueil (index pour, lu ; 50 au plus) */
  if (chemin === 'nonlus' && m === 'GET') {
    const l = await tous(db, "SELECT id FROM carnet_items WHERE pour = ? AND lu = 0 AND retire = 0 AND type = 'message' LIMIT 50", qui.auteur);
    return J({ ok: true, n: l.length });
  }
  /* chercher une musique (catalogue public de Deezer, sans clé) : titre, artiste, pochette, numéro pour l'extrait de 30 s */
  if (chemin === 'chercher' && m === 'GET') {
    const q = propre(url.searchParams.get('q'), 100);
    if (q.length < 2) return J({ ok: false, reason: 'vide' }, 400);
    const f = outils.fetch || fetch;
    let d; try { const r = await f(DEEZER + '/search?limit=20&q=' + encodeURIComponent(q), { headers: { accept: 'application/json' } }); if (!r.ok) throw new Error(); d = await r.json(); } catch { return J({ ok: false, reason: 'service' }, 502); }
    const res = (d && Array.isArray(d.data) ? d.data : []).slice(0, 20).map((t) => ({
      deezer: Number(t.id) > 0 ? Number(t.id) : 0, titre: propre(t.title, LIMITES.titreMax), artiste: propre(t.artist && t.artist.name, LIMITES.titreMax),
      image: lienPropre(t.album && (t.album.cover_medium || t.album.cover)), duree: Math.max(0, Number(t.duration) || 0),
    })).filter((t) => t.deezer && t.titre);
    return J({ ok: true, resultats: res });
  }
  /* le titre d'un lien collé (Spotify, YouTube : leur « oEmbed » public ; Deezer : son catalogue) — seulement ces sites */
  if (chemin === 'titre' && m === 'GET') {
    const lien = lienPropre(url.searchParams.get('lien'));
    if (!lien) return J({ ok: false, reason: 'lien' }, 400);
    const f = outils.fetch || fetch;
    try {
      const dz = lien.match(/^https:\/\/(www\.)?deezer\.com\/(?:[a-z]{2}\/)?track\/(\d{1,13})/);
      if (dz) {
        const t = await (await f(DEEZER + '/track/' + dz[2])).json();
        return J({ ok: true, titre: propre(t.title, LIMITES.titreMax), artiste: propre(t.artist && t.artist.name, LIMITES.titreMax), deezer: Number(dz[2]), image: lienPropre(t.album && t.album.cover_medium) });
      }
      const o = OEMBED.find(([re]) => re.test(lien));
      if (!o) return J({ ok: false, reason: 'site' }, 400);
      const r = await f(o[1] + encodeURIComponent(lien)); if (!r.ok) throw new Error();
      const t = await r.json();
      return J({ ok: true, titre: propre(t.title, LIMITES.titreMax), artiste: propre(t.author_name, LIMITES.titreMax), image: lienPropre(t.thumbnail_url) });
    } catch { return J({ ok: false, reason: 'service' }, 502); }
  }
  if (chemin.startsWith('fichier/') && m === 'GET') {
    const id = Number(chemin.slice(8)); if (!Number.isInteger(id) || id < 1) return J({ ok: false, reason: 'id' }, 400);
    const x = await un(db, 'SELECT fichier FROM carnet_items WHERE id = ? AND retire = 0', id);
    if (!x || !x.fichier || !env.ARBRE_MEDIA) return J({ ok: false, reason: 'absent' }, 404);
    const o = await env.ARBRE_MEDIA.get(x.fichier); if (!o) return J({ ok: false, reason: 'absent' }, 404);
    let clair; try { clair = await dechiffrer(secret, new Uint8Array(await o.arrayBuffer()), x.fichier); } catch { return J({ ok: false, reason: 'illisible' }, 500); }
    const mime = (o.customMetadata && o.customMetadata.m) || 'application/octet-stream';
    return new Response(clair, { headers: Object.assign({ 'content-type': MIME_OK.test(mime) ? mime : 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-disposition': 'inline', 'content-security-policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox" }, cors) });
  }

  /* ── écrire ── */
  if (m !== 'POST') return J({ ok: false, reason: 'methode' }, 405);

  if (chemin === 'envoyer') {   /* fichier brut (photo, PDF, vocal) + son élément */
    const type = (request.headers.get('x-carnet-type') || 'doc') === 'vocal' ? 'vocal' : 'doc';
    const mime = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!MIME_OK.test(mime)) return J({ ok: false, reason: 'format' }, 415);
    const lg = Number(request.headers.get('content-length') || 0);
    if (lg > LIMITES.fichierMax) return J({ ok: false, reason: 'trop_gros' }, 413);
    const octets = new Uint8Array(await request.arrayBuffer());
    if (!octets.length) return J({ ok: false, reason: 'vide' }, 400);
    if (octets.length > LIMITES.fichierMax) return J({ ok: false, reason: 'trop_gros' }, 413);
    if ((await total(db)) + octets.length > LIMITES.totalMax) return J({ ok: false, reason: 'plein' }, 507);
    if (!env.ARBRE_MEDIA) return J({ ok: false, reason: 'indisponible' }, 503);
    const dec = (h) => { try { return decodeURIComponent(request.headers.get(h) || ''); } catch { return ''; } };
    const c = contenu(type, { titre: dec('x-carnet-titre') || (type === 'vocal' ? 'Vocal' : 'Document'), dossier: dec('x-carnet-dossier') });
    c.mime = mime;
    const cleR2 = 'carnet/' + Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');
    await env.ARBRE_MEDIA.put(cleR2, await chiffrer(secret, octets, cleR2), { customMetadata: { m: mime } });
    const r = await faire(db, 'INSERT INTO carnet_items (type, quand, cree, maj, auteur, taille, fichier, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', type, now, now, now, qui.auteur, octets.length, cleR2, '');
    const id = r.meta.last_row_id;
    await faire(db, 'UPDATE carnet_items SET data = ? WHERE id = ?', b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + id)), id);
    await ajouterTotal(db, octets.length);
    await journal(outils, request, qui, 'envoyé', type);
    return J({ ok: true, id });
  }

  const b = await lireCorps(request); if (b.trop) return J({ ok: false, reason: 'trop_long' }, 413);
  if (chemin === 'suivi') {
    /* Kevin ne se suit pas lui-même (ses essais ne brouillent pas le suivi de sa mère) */
    if (qui.admin) return J({ ok: true, garde: false });
    const ev = evenementSuivi(b); if (!ev) return J({ ok: false, reason: 'evenement' }, 400);
    const r = await un(db, 'INSERT INTO carnet_suivi_jour (qui, jour, n) VALUES (?, ?, 1) ON CONFLICT(qui, jour) DO UPDATE SET n = n + 1 RETURNING n', qui.auteur, jourParis(now));
    if (r && Number(r.n) > SUIVI.jour) return J({ ok: false, reason: 'plafond' }, 429);
    await faire(db, 'INSERT INTO carnet_suivi (qui, ts, k, jeu, ok, niv, duree, val) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', qui.auteur, now, ev.k, ev.jeu, ev.ok, ev.niv, ev.duree, ev.val);
    /* au journal du domaine : une partie finie, un geste sur l'arbre (le reste n'est que dans le suivi) ; une ligne par heure et par jeu au plus */
    if (ev.k === 'partie' || ev.k === 'arbre') {
      try { if (outils && typeof outils.noter === 'function') await outils.noter({ uid: qui.uid, nom: qui.nom || '', type: 'modif', app: APP_JOURNAL,
        detail: ev.k === 'partie' ? 'a joué : ' + ev.jeu : ARBRE_DIT[ev.val], appareil: outils.appareilDe ? outils.appareilDe(request) : '' }, request); } catch { /* fail-open */ }
    }
    /* ménage, rarement : plus de 400 jours */
    if (r && Number(r.n) === 1) { try { await faire(db, 'DELETE FROM carnet_suivi WHERE ts < ?', now - SUIVI.garde); await faire(db, 'DELETE FROM carnet_suivi_jour WHERE jour < ?', jourParis(now - SUIVI.garde)); } catch { /* plus tard */ } }
    return J({ ok: true });
  }
  if (chemin === 'ajouter') {
    const type = b.type; if (!TYPES_TEXTE.includes(type)) return J({ ok: false, reason: 'type' }, 400);
    const c = contenu(type, b); const pb = manque(type, c); if (pb) return J({ ok: false, reason: pb }, 400);
    const quand = type === 'rdv' ? Number(b.quand) || 0 : type === 'anniv' ? cleAnniv(c.jour, c.mois) : now;
    if (type === 'rdv' && !quand) return J({ ok: false, reason: 'date' }, 400);
    /* message : à Kevin ou à un membre relié, jamais à soi-même ; le nom est donné, la clé est retrouvée ici */
    let pour = '';
    if (type === 'message') {
      const p = propre(b.pour, 60);
      if (/^kevin$/i.test(p)) pour = 'admin';
      else { const cp = cleDe(p); const mb = cp && await un(db, "SELECT cle FROM carnet_membres WHERE cle = ? AND uid != ''", cp); pour = mb ? mb.cle : ''; }
      if (!pour) return J({ ok: false, reason: 'destinataire' }, 400);
      if (pour === qui.auteur) return J({ ok: false, reason: 'soi_meme' }, 400);
    }
    const r = await faire(db, 'INSERT INTO carnet_items (type, quand, cree, maj, auteur, pour, data) VALUES (?, ?, ?, ?, ?, ?, ?)', type, quand, now, now, qui.auteur, pour, '');
    const id = r.meta.last_row_id;
    await faire(db, 'UPDATE carnet_items SET data = ? WHERE id = ?', b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + id)), id);
    await journal(outils, request, qui, 'ajouté', type, pour);
    return J({ ok: true, id });
  }
  const id = Number(b.id); if (!Number.isInteger(id) || id < 1) return J({ ok: false, reason: 'id' }, 400);
  const x = await un(db, 'SELECT id, type, auteur, pour, taille, fichier, data FROM carnet_items WHERE id = ? AND retire = 0', id);
  if (!x) return J({ ok: false, reason: 'absent' }, 404);
  if (x.type === 'message') {
    /* un message n'appartient qu'à ses deux personnes : lu (destinataire), retiré (l'une ou l'autre), jamais modifié */
    if (x.auteur !== qui.auteur && x.pour !== qui.auteur) return J({ ok: false, reason: 'absent' }, 404);
    if (chemin === 'lu') { if (x.pour !== qui.auteur) return J({ ok: false, reason: 'pas_destinataire' }, 403); await faire(db, 'UPDATE carnet_items SET lu = 1 WHERE id = ?', id); await journal(outils, request, qui, 'lu', 'message'); return J({ ok: true }); }
    if (chemin === 'retirer') { await faire(db, "UPDATE carnet_items SET retire = 1, data = '', maj = ? WHERE id = ?", now, id); await journal(outils, request, qui, 'retiré', 'message'); return J({ ok: true }); }
    return J({ ok: false, reason: 'pas_auteur' }, 403);
  }
  /* seule la personne qui l'a ajouté (ou Kevin) le change ou le retire */
  if (!qui.admin && x.auteur !== qui.auteur) return J({ ok: false, reason: 'pas_auteur' }, 403);
  if (chemin === 'modifier') {
    let ancien = {}; try { ancien = JSON.parse(new TextDecoder().decode(await dechiffrer(secret, deB64(x.data), 'carnet:' + id))); } catch { ancien = {}; }
    const c = Object.assign(contenu(x.type, Object.assign({}, ancien, b)), ancien.mime ? { mime: ancien.mime } : {});
    const pb = manque(x.type, c); if (pb) return J({ ok: false, reason: pb }, 400);
    const quand = x.type === 'rdv' && Number(b.quand) ? Number(b.quand) : x.type === 'anniv' ? cleAnniv(c.jour, c.mois) : null;
    await faire(db, 'UPDATE carnet_items SET data = ?, maj = ?, quand = CASE WHEN ? > 0 THEN ? ELSE quand END WHERE id = ?', b64(await chiffrer(secret, enc(JSON.stringify(c)), 'carnet:' + id)), now, quand || 0, quand || 0, id);
    await journal(outils, request, qui, 'modifié', x.type);
    return J({ ok: true });
  }
  if (chemin === 'retirer') {
    if (x.fichier && env.ARBRE_MEDIA) { try { await env.ARBRE_MEDIA.delete(x.fichier); } catch { /* le total reste juste */ } }
    await faire(db, "UPDATE carnet_items SET retire = 1, data = '', fichier = '', maj = ? WHERE id = ?", now, id);
    if (x.taille) await ajouterTotal(db, -x.taille);
    await journal(outils, request, qui, 'retiré', x.type);
    return J({ ok: true });
  }
  return J({ ok: false, reason: 'inconnu' }, 404);
}
