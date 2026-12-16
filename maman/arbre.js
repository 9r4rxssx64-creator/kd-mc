/* Mon Carnet — « Ma famille » : le carnet lit l'arbre de la famille (arbre.kd-mc.com) pour la personne qui l'utilise.
 * Rien n'est écrit ici en dur : aucun nom, aucune fiche. Tout vient de l'arbre, à l'ouverture, pour le compte connecté.
 * · La clé de l'arbre est demandée au DOMAINE (/__arbre/cle) : il ne la rend qu'à un compte reconnu, à qui Kevin a ouvert l'arbre.
 *   Elle reste en mémoire de l'onglet, jamais sur l'appareil, jamais envoyée ailleurs.
 * · La famille montrée est celle de SON sang : ses ancêtres (6 générations), tous leurs descendants, et leurs conjoints.
 * · Ce qu'elle ajoute (souvenir, date, anecdote, photo et qui est dessus) part dans « À valider » de l'arbre :
 *   un membre de la famille le confirme, et c'est alors écrit dans la fiche, avec son nom.
 * · Aucune donnée ne part vers une IA ni un service extérieur : seulement le domaine et la base de l'arbre. */
(function () {
  'use strict';
  var FB = 'https://cmcteams-c16ab-default-rtdb.europe-west1.firebasedatabase.app';
  var FB_KEY = 'AIzaSyDciW-0sIIg9msdmgZjQHBksqzsfA6DCMs';   /* clé publique de la base de l'arbre (la même que l'app arbre) */
  var ARBRE = 'https://arbre.kd-mc.com/';
  var CLE_MOI = 'moncarnet.arbre.moi';
  var MAX_GEN = 6, MAX_PERS = 400, IMG_MAX = 60 * 1024;
  var RAISONS = {
    session: 'Connectez-vous d’abord au domaine.', compte_requis: 'Connectez-vous d’abord au domaine.', compte: 'Votre compte n’est pas reconnu.',
    code_requis: 'Entrez votre code du domaine, puis revenez ici.', face_id_requis: 'Ouvrez d’abord le domaine avec Face ID.',
    cgu: 'Acceptez d’abord les conditions du domaine.', perimetre: 'L’arbre n’est pas encore ouvert pour votre compte. Kevin peut l’ouvrir.',
    code_famille: 'L’arbre n’est pas encore ouvert pour votre compte. Kevin peut l’ouvrir.', code_non_publie: 'L’arbre n’est pas encore prêt.',
    reseau: 'Pas de connexion pour le moment. Réessayez dans un instant.', vide: 'L’arbre est vide pour le moment.'
  };

  /* ================= calculs (purs, testés) ================= */
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[-'’.,]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function mots(t) { return norm(t).split(' ').filter(Boolean); }
  function nomComplet(p) { return ((p.prenom || '') + ' ' + (p.nom || '')).replace(/\s+/g, ' ').trim() || 'Sans nom'; }
  function annee(d) { var m = /(\d{4})/.exec(String((d && d.date) || d || '')); return m ? +m[1] : 0; }
  function annees(p) { var a = annee(p.naissance), b = annee(p.deces); return a && b ? a + ' – ' + b : a ? (p.sexe === 'M' ? 'né en ' : 'née en ') + a : b ? '† ' + b : ''; }

  /* La fiche de la personne connectée (Kevin 14.12 : « tout dépend qui est connecté, on doit savoir auto »).
     Même règle que l'arbre (moiAuto) : tous les mots du compte dans la fiche, OU tous les mots de la fiche dans le compte ;
     jamais une fiche de défunt ; la plus complète d'abord (liens, conjoint, photos). On ne demande plus : la meilleure est prise. */
  function trouverMoi(persons, nomCompte) {
    var m = mots(nomCompte); if (m.length < 2) return [];
    var r = [];
    Object.keys(persons || {}).forEach(function (id) {
      var p = persons[id]; if (!p || p.vivant === false || (p.deces && (p.deces.date || typeof p.deces === 'string'))) return;
      var pt = mots(nomComplet(p)), tout = pt.concat(mots(p.nomNaissance));
      var a = m.every(function (x) { return tout.indexOf(x) >= 0; }), b = pt.length >= 2 && pt.every(function (x) { return m.indexOf(x) >= 0; });
      if (!a && !b) return;
      r.push({ id: id, sc: (a && b ? 10 : 5) + (pt.length === m.length ? 3 : 0) + ((p.pere || p.mere) ? 2 : 0) + ((p.conjoints || []).length ? 1 : 0) + ((p.photos || []).length || p.photoCount ? 1 : 0) });
    });
    r.sort(function (x, y) { return y.sc - x.sc; });
    return r.map(function (x) { return x.id; });
  }

  function libelle(u, d, sexe) {
    var F = sexe === 'F';
    function g(f, m) { return 'votre ' + (F ? f : m); }
    if (!u && !d) return 'vous-même';
    if (!u) return d === 1 ? g('fille', 'fils') : d === 2 ? g('petite-fille', 'petit-fils') : d === 3 ? g('arrière-petite-fille', 'arrière-petit-fils') : (F ? 'une de vos descendantes' : 'un de vos descendants');
    if (!d) return u === 1 ? g('mère', 'père') : u === 2 ? g('grand-mère', 'grand-père') : u === 3 ? g('arrière-grand-mère', 'arrière-grand-père') : u === 4 ? g('arrière-arrière-grand-mère', 'arrière-arrière-grand-père') : (F ? 'une de vos ancêtres' : 'un de vos ancêtres');
    if (u === 1) return d === 1 ? g('sœur', 'frère') : d === 2 ? g('nièce', 'neveu') : d === 3 ? g('petite-nièce', 'petit-neveu') : g('arrière-petite-nièce', 'arrière-petit-neveu');
    if (d === 1) return u === 2 ? g('tante', 'oncle') : u === 3 ? g('grand-tante', 'grand-oncle') : g('arrière-grand-tante', 'arrière-grand-oncle');
    if (u === 2 && d === 2) return g('cousine germaine', 'cousin germain');
    return g('cousine', 'cousin');
  }

  /* Sa famille de sang : ancêtres (côté père / côté mère), tous leurs descendants, puis les conjoints. */
  function familleDe(persons, moiId) {
    var P = persons || {}, moi = P[moiId]; if (!moi) return [];
    var enfants = {};
    Object.keys(P).forEach(function (id) { var p = P[id]; if (!p) return; ['pere', 'mere'].forEach(function (k) { if (p[k] && P[p[k]]) (enfants[p[k]] = enfants[p[k]] || []).push(id); }); });
    var anc = {}, file = [moiId]; anc[moiId] = { u: 0, cote: 'proche' };
    while (file.length) {
      var id = file.shift(), a = anc[id], p = P[id]; if (!p || a.u >= MAX_GEN) continue;
      ['pere', 'mere'].forEach(function (k) { var q = p[k]; if (q && P[q] && !anc[q]) { anc[q] = { u: a.u + 1, cote: a.u === 0 ? k : a.cote }; file.push(q); } });
    }
    var rel = {};
    Object.keys(anc).forEach(function (aid) {
      var u = anc[aid].u, vus = {}, f = [[aid, 0]]; vus[aid] = 1;
      while (f.length) {
        var c = f.shift(), x = c[0], d = c[1], r = rel[x];
        if (!r || u + d < r.u + r.d || (u + d === r.u + r.d && u < r.u)) rel[x] = { u: u, d: d, cote: u <= 1 ? 'proche' : anc[aid].cote };
        if (d < MAX_GEN) (enfants[x] || []).forEach(function (e) { if (!vus[e]) { vus[e] = 1; f.push([e, d + 1]); } });
      }
    });
    var liste = Object.keys(rel).filter(function (id) { return id !== moiId; }).map(function (id) {
      var p = P[id], r = rel[id];
      return { id: id, nom: nomComplet(p), sexe: p.sexe || '', lien: libelle(r.u, r.d, p.sexe), u: r.u, d: r.d, cote: r.cote, sang: true };
    }).sort(function (a, b) { return (a.u + a.d) - (b.u + b.d) || a.u - b.u || a.nom.localeCompare(b.nom); }).slice(0, MAX_PERS);
    var dans = {}; liste.forEach(function (x) { dans[x.id] = x; }); dans[moiId] = { id: moiId, nom: nomComplet(moi), cote: 'proche', u: 0, d: 0 };
    var conj = [];
    Object.keys(dans).forEach(function (id) {
      var r = dans[id], p = P[id];
      (p.conjoints || []).forEach(function (c) {
        var q = P[c]; if (!q || dans[c] || conj.some(function (x) { return x.id === c; })) return;
        var F = q.sexe === 'F', lien = id === moiId ? (F ? 'votre épouse' : 'votre mari') : (F ? 'l’épouse de ' : 'l’époux de ') + ((p.prenom || '').split(' ')[0] || r.nom);
        conj.push({ id: c, nom: nomComplet(q), sexe: q.sexe || '', lien: lien, u: r.u, d: r.d, cote: r.cote, sang: false, de: id });
      });
    });
    return liste.concat(conj).map(function (x) {
      var p = P[x.id];
      x.annees = annees(p); x.photos = +p.photoCount || 0; x.pere = p.pere || ''; x.mere = p.mere || '';
      x.histoire = String(p.notesReecrite || p.notes || '').trim(); x.vivant = p.vivant !== false && !p.deces;
      return x;
    });
  }

  /* ---------- les exercices (fabriqués à partir de SA famille) ---------- */
  function hasard(n, alea) { return alea ? alea(n) : Math.floor(Math.random() * n); }
  function melanger(l, alea) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = hasard(i + 1, alea), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  var TOUS_LIENS = { F: ['votre mère', 'votre grand-mère', 'votre sœur', 'votre tante', 'votre cousine germaine', 'votre nièce', 'votre fille', 'votre petite-fille', 'votre arrière-grand-mère', 'votre grand-tante', 'votre cousine'],
    M: ['votre père', 'votre grand-père', 'votre frère', 'votre oncle', 'votre cousin germain', 'votre neveu', 'votre fils', 'votre petit-fils', 'votre arrière-grand-père', 'votre grand-oncle', 'votre cousin'] };
  /* « Pour vous, X est… ? » — les réponses proposées sont du même genre que la personne. */
  function exLien(fam, k, alea) {
    var l = fam.filter(function (x) { return x.sang && (x.sexe === 'F' || x.sexe === 'M') && /^votre /.test(x.lien); }); if (!l.length) return null;
    var x = l[hasard(l.length, alea)], pool = TOUS_LIENS[x.sexe].filter(function (t) { return t !== x.lien; });
    return { id: x.id, q: 'Pour vous, ' + x.nom + ' est… ?', bon: x.lien, choix: [x.lien].concat(melanger(pool, alea).slice(0, k || 3)), oui: 'Oui ! ' + x.nom + ' est ' + x.lien + '.' };
  }
  function couple(fam, idx, x) { var p = idx[x.pere], m = idx[x.mere]; return p && m ? p.nom + ' et ' + m.nom : p ? p.nom : m ? m.nom : ''; }
  /* « X est l'enfant de… ? » */
  function exParents(fam, k, alea) {
    var idx = {}; fam.forEach(function (x) { idx[x.id] = x; });
    var l = fam.filter(function (x) { return x.sang && couple(fam, idx, x); }); if (l.length < 2) return null;
    var x = l[hasard(l.length, alea)], bon = couple(fam, idx, x), autres = [];
    melanger(l, alea).forEach(function (y) { var c = couple(fam, idx, y); if (c && c !== bon && autres.indexOf(c) < 0) autres.push(c); });
    if (!autres.length) return null;
    var enf = x.sexe === 'F' ? 'la fille' : x.sexe === 'M' ? 'le fils' : 'l’enfant';
    return { id: x.id, q: x.nom + ' est ' + enf + ' de… ?', bon: bon, choix: [bon].concat(autres.slice(0, k || 2)), oui: 'Oui ! ' + x.nom + ' est ' + enf + ' de ' + bon + '.' };
  }
  /* « En quelle année est né(e) X ? » — seulement quand l'arbre connaît l'année. */
  function exAnnee(fam, persons, k, alea) {
    var l = fam.filter(function (x) { return annee((persons[x.id] || {}).naissance); }); if (!l.length) return null;
    var x = l[hasard(l.length, alea)], a = annee(persons[x.id].naissance), ecarts = melanger([-12, -7, -4, -2, 3, 5, 9, 14], alea).slice(0, k || 2);
    var ne = x.sexe === 'F' ? 'née' : 'né';
    return { id: x.id, q: 'En quelle année est ' + ne + ' ' + x.nom + ' ?', bon: String(a), choix: [String(a)].concat(ecarts.map(function (e) { return String(a + e); })), oui: 'Oui ! ' + x.nom + ' est ' + ne + ' en ' + a + '.' };
  }

  /* ================= le nuage de l'arbre ================= */
  var ETAT = { cle: '', promesse: null, hash: '', persons: null, moi: '', candidats: [], tok: '', tokExp: 0, photos: {} };
  function lit(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ecrit(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function entetes() { var h = {}, t = lit('kdmc_sso_token'), g = lit('kdmc_admin_grant'); if (t) h.Authorization = 'Bearer ' + t; if (g) h['x-kdmc-admin'] = g; return h; }
  /* Le nom du compte CONNECTÉ : d'abord le carnet partagé, sinon le domaine lui-même (whoami), qui connaît toujours la session. */
  function nomDomaine() {
    return fetch('/__sso/whoami', { credentials: 'include', cache: 'no-store', headers: entetes() })
      .then(function (r) { return r.json(); }).then(function (j) { return (j && j.ok && j.name) || ''; }).catch(function () { return ''; });
  }
  function nomCompte() {
    var C = window.MonCarnetCommun;
    var p = (C && C.famille) ? C.famille().then(function (f) { return (f && f.moi) || ''; }).catch(function () { return ''; }) : Promise.resolve('');
    return p.then(function (n) { return mots(n).length >= 2 ? n : nomDomaine(); });
  }
  function charger(forcer) {
    if (ETAT.promesse && !forcer) return ETAT.promesse;
    ETAT.promesse = fetch('/__arbre/cle', { credentials: 'include', cache: 'no-store', headers: entetes() })
      .then(function (r) { return r.json().catch(function () { return { ok: false, reason: 'reseau' }; }); })
      .catch(function () { return { ok: false, reason: 'reseau' }; })
      .then(function (j) {
        if (!j || !j.ok) { ETAT.promesse = null; return { ok: false, raison: (j && j.reason) || 'reseau' }; }
        var persons = j.seed && j.seed.persons; if (!persons || !Object.keys(persons).length) { ETAT.promesse = null; return { ok: false, raison: 'vide' }; }
        ETAT.hash = /^[a-f0-9]{64}$/.test(j.hash || '') ? j.hash : ''; ETAT.persons = persons;
        /* Chacun avec SON compte (Kevin 10.12) : le choix gardé sur l'appareil est rangé SOUS le nom du compte connecté. */
        return nomCompte().then(function (n) {
          ETAT.nom = n;
          ETAT.cle = CLE_MOI + '.' + norm(n).replace(/ /g, '_');
          var garde = n ? lit(ETAT.cle) : '';
          if (garde && persons[garde]) { ETAT.moi = garde; return { ok: true, moi: garde }; }
          var c = trouverMoi(persons, n);
          if (c.length) { ETAT.moi = c[0]; ecrit(ETAT.cle, c[0]); return { ok: true, moi: c[0] }; }
          ETAT.candidats = c; return { ok: true, moi: '', candidats: c };
        });
      });
    return ETAT.promesse;
  }
  function choisirMoi(id) { if (ETAT.persons && ETAT.persons[id]) { ETAT.moi = id; ecrit(ETAT.cle || CLE_MOI, id); return true; } return false; }
  function famille() { return ETAT.moi ? familleDe(ETAT.persons, ETAT.moi) : []; }

  function jeton() {
    if (ETAT.tok && Date.now() < ETAT.tokExp - 60000) return Promise.resolve(ETAT.tok);
    var rt = lit('moncarnet.arbre.rt');
    function garder(id, exp, r) { ETAT.tok = id; ETAT.tokExp = Date.now() + (+exp || 3600) * 1000; if (r) ecrit('moncarnet.arbre.rt', r); return id; }
    /* 11.12 : plus de compte invité (connexion Anonyme de Firebase éteinte) — le jeton du DOMAINE d'abord (session prouvée). */
    function creer() {
      var hd = { 'content-type': 'application/json' };
      try { var pt = localStorage.getItem('kdmc_sso_token'); if (pt) hd.Authorization = 'Bearer ' + pt; } catch (e) { /* rien */ }
      return fetch('/__sso/fbtoken', { method: 'POST', credentials: 'include', headers: hd, body: '{"scope":"cmc"}', cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('auth'); return r.json(); })
        .then(function (j) { if (!j || !j.ok || !j.id_token) throw new Error('auth'); return garder(String(j.id_token), j.expires_in, ''); });
    }
    if (!rt) return creer();
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + FB_KEY, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt) })
      .then(function (r) { if (!r.ok) { ecrit('moncarnet.arbre.rt', ''); throw new Error('rt'); } return r.json(); })
      .then(function (j) { return garder(j.id_token, j.expires_in, j.refresh_token); })
      .catch(function () { return creer(); });
  }
  function base() { return FB + '/arbre/' + ETAT.hash; }
  /* Les photos d'une fiche : seulement celles rangées au stockage de l'arbre (m:<empreinte>), servies par le domaine. */
  function photos(id) {
    if (ETAT.photos[id]) return Promise.resolve(ETAT.photos[id]);
    if (!ETAT.hash) return Promise.resolve([]);
    return jeton().then(function (t) { return fetch(base() + '/persons/' + encodeURIComponent(id) + '/photos.json?auth=' + encodeURIComponent(t)); })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (l) {
        var u = (Array.isArray(l) ? l : l && typeof l === 'object' ? Object.keys(l).map(function (k) { return l[k]; }) : [])
          .filter(function (x) { return typeof x === 'string' && /^m:[a-f0-9]{64}$/.test(x); })
          .map(function (x) { return '/__arbre/media/' + x.slice(2) + '?c=' + ETAT.hash; });
        ETAT.photos[id] = u; return u;
      }).catch(function () { return []; });
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function sha(t) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(hex); }
  /* La même fiche « À valider » que les recherches (tools/arbre/session/candidats.mjs) : même identifiant, mêmes bornes. */
  function preparer(e, moiNom) {
    var img = /^data:image\/(png|jpeg|webp);base64,/.test(e.img || '') ? e.img : '';
    if (img && Math.floor((img.length - img.indexOf(',') - 1) * 3 / 4) > IMG_MAX) return Promise.resolve({ ok: false, raison: 'trop_lourde' });
    var extrait = String(e.extrait || '').trim();
    if (e.type === 'info' && extrait.length < 10) return Promise.resolve({ ok: false, raison: 'trop_court' });
    if (e.type !== 'info' && !img) return Promise.resolve({ ok: false, raison: 'sans_image' });
    return (img ? sha(img) : Promise.resolve('')).then(function (hi) {
      return sha(e.pid + '|' + '' + '|' + hi + (e.type === 'info' ? '|info|' + extrait : ''));
    }).then(function (h) {
      return { ok: true, cid: h.slice(0, 16), rec: { statut: 'attente', pid: e.pid, type: e.type, titre: String(e.titre || '').slice(0, 200), extrait: extrait.slice(0, 600), url: '', img: img,
        licence: '', preuve: ('Souvenir de ' + (moiNom || 'la famille') + ', ajouté depuis Mon Carnet').slice(0, 400), date: String(e.date || '').slice(0, 40), par: String(moiNom || '').slice(0, 60), trouve: Date.now() } };
    });
  }
  /* suivi silencieux de Kevin (16.12) : ce qu'elle fait sur l'arbre (jamais le texte ni la photo) */
  function sv(val) { try { var c = window.MonCarnetCommun; if (c && c.suivi) c.suivi({ k: 'arbre', val: val }); } catch (e) { /* jamais bloquant */ } }
  function proposer(e) {
    if (!ETAT.hash) return Promise.resolve({ ok: false, raison: 'reseau' });
    var moiNom = ETAT.moi && ETAT.persons[ETAT.moi] ? nomComplet(ETAT.persons[ETAT.moi]) : '';
    return preparer(e, moiNom).then(function (p) {
      if (!p.ok) return p;
      return jeton().then(function (t) {
        var q = '.json?auth=' + encodeURIComponent(t);
        return fetch(base() + '/candidats/' + p.cid + q, { method: 'PUT', body: JSON.stringify(p.rec) })
          .then(function (r) { if (!r.ok) throw new Error('put'); return fetch(base() + '/candidats_attente/' + p.cid + q, { method: 'PUT', body: 'true' }); })
          .then(function (r) { if (!r.ok) throw new Error('put'); sv(e.type === 'photo' ? 'photo' : 'souvenir'); return { ok: true, cid: p.cid }; });
      }).catch(function () { return { ok: false, raison: 'reseau' }; });
    });
  }
  /* Photo du téléphone → miniature JPEG de 60 Ko au plus (la taille que « À valider » accepte). */
  function miniature(fichier) {
    return new Promise(function (ok, ko) {
      var fr = new FileReader();
      fr.onerror = ko;
      fr.onload = function () {
        var im = new Image(); im.onerror = ko;
        im.onload = function () {
          var cotes = [640, 520, 420, 340], qualites = [0.7, 0.55, 0.42];
          for (var i = 0; i < cotes.length; i++) for (var j = 0; j < qualites.length; j++) {
            var s = Math.min(1, cotes[i] / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            var u = c.toDataURL('image/jpeg', qualites[j]);
            if ((u.length - 23) * 3 / 4 <= IMG_MAX) return ok(u);
          }
          ko(new Error('trop_lourde'));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(fichier);
    });
  }

  /* ================= l'écran « Ma famille » ================= */
  var X = null;
  function $(s) { return document.querySelector(s); }
  function esc(t) { return X.esc(t); }
  function lienFiche(id) { return ARBRE + '#fiche=' + encodeURIComponent(id); }
  function raison(r) { return RAISONS[r] || RAISONS.reseau; }
  function ouvrir(url) { try { window.open(url, '_blank', 'noopener'); } catch (e) { location.href = url; } }

  /* Face ID sur place (Kevin 10.12, pont 4366/4369) : pour le compte admin, le domaine ne remet la clé de l'arbre qu'à une
     session prouvée par Face ID (403 face_id_requis). Le carnet fait la même vérification que la porte du domaine
     (/__sso/webauthn), sans rien assouplir : c'est le domaine qui vérifie la signature. Le cookie posé vaut pour tout *.kd-mc.com. */
  function b64uBuf(s) { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
  function bufB64u(x) { var a = new Uint8Array(x), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function faceIdPossible() { try { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.get); } catch (e) { return false; } }
  function faceId() {
    if (!faceIdPossible()) return Promise.resolve({ ok: false });
    var json = { 'content-type': 'application/json' };
    return fetch('/__sso/webauthn/auth/options', { method: 'POST', credentials: 'include', headers: json, body: '{"uid":""}', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (o) {
        if (!o || !o.ok) return { ok: false };
        return navigator.credentials.get({ publicKey: { challenge: b64uBuf(o.challenge), rpId: o.rpId, userVerification: 'required', timeout: 60000 } }).then(function (c) {
          var a = c.response, uid = ''; try { uid = new TextDecoder().decode(a.userHandle); } catch (e) { /* rien */ }
          if (!uid) return { ok: false };
          return fetch('/__sso/webauthn/auth/verify', { method: 'POST', credentials: 'include', headers: json, cache: 'no-store',
            body: JSON.stringify({ uid: uid, credId: c.id, clientDataJSON: bufB64u(a.clientDataJSON), authenticatorData: bufB64u(a.authenticatorData), signature: bufB64u(a.signature) }) })
            .then(function (r) { return r.json(); })
            .then(function (j) { if (j && j.ok && j.token) ecrit('kdmc_sso_token', String(j.token)); return { ok: !!(j && j.ok) }; });
        });
      })
      .catch(function () { return { ok: false }; });
  }

  function attendre(suite, retour) {
    X.vue('<div class="q">Je prépare votre famille…</div>');
    charger().then(function (r) {
      if (!r.ok) {
        var fid = r.raison === 'face_id_requis' && faceIdPossible();
        X.vue('<h1>🌳 L’exercice de l’arbre</h1><div class="notice">' + esc(fid ? 'Touchez « Face ID » pour ouvrir votre famille.' : raison(r.raison)) + '</div>' +
          (fid ? '<button class="btn gros" id="fid">🔓 Ouvrir avec Face ID</button>' : '') +
          '<button class="btn' + (fid ? ' doux' : '') + '" id="re">Réessayer</button><button class="btn doux" id="r">Retour</button>');
        $('#re').onclick = function () { ETAT.promesse = null; attendre(suite, retour); }; $('#r').onclick = retour;
        if (fid) $('#fid').onclick = function () {
          X.vue('<div class="q">Face ID…</div>');
          faceId().then(function (f) {
            ETAT.promesse = null;
            if (f.ok) return attendre(suite, retour);
            X.vue('<h1>🌳 L’exercice de l’arbre</h1><div class="notice">Face ID n’a pas abouti. Vous pouvez réessayer.</div><button class="btn gros" id="re">Réessayer</button><button class="btn doux" id="r">Retour</button>');
            $('#re').onclick = function () { attendre(suite, retour); }; $('#r').onclick = retour;
          });
        };
        return;
      }
      if (!ETAT.moi) return choisir(function () { suite(); }, retour);
      suite();
    });
  }
  /* Dernier recours seulement (Kevin 14.12 : on ne demande plus « qui êtes-vous ») : le compte connecté n'a AUCUNE fiche
     à son nom. On le dit, et on propose de la choisir une fois (gardé sous ce compte, sur ce téléphone). */
  function choisir(suite, retour) {
    var n = ETAT.nom || '';
    X.vue('<h1>🌳 L’exercice de l’arbre</h1><div class="aide">' + (n ? 'Vous êtes connecté(e) : <b>' + esc(n) + '</b>. Aucune fiche de l’arbre ne porte encore ce nom.' : 'Le compte connecté n’a pas encore de fiche dans l’arbre.') + '</div><button class="btn gros" id="ch">Choisir ma fiche</button><div id="zone"></div><button class="btn doux" id="r">Retour</button>');
    $('#r').onclick = retour;
    $('#ch').onclick = function () { $('#ch').style.display = 'none'; $('#zone').innerHTML = '<input id="qui" class="champ" autocomplete="off" aria-label="Votre prénom et votre nom" placeholder="Prénom et nom"><div id="res"></div>'; $('#qui').oninput = montrer; montrer(); };
    function montrer() {
      var m = mots($('#qui').value), l = [];
      if (m.length) Object.keys(ETAT.persons).forEach(function (id) { var p = ETAT.persons[id]; if (!p) return; var t = mots(nomComplet(p) + ' ' + (p.nomNaissance || '')); if (m.every(function (x) { return t.some(function (y) { return y.indexOf(x) === 0; }); })) l.push(id); });
      if (!m.length && ETAT.candidats.length) l = ETAT.candidats.slice();
      $('#res').innerHTML = l.slice(0, 12).map(function (id) { var p = ETAT.persons[id]; return '<button class="btn" data-moi="' + esc(id) + '">' + esc(nomComplet(p)) + (annees(p) ? ' <span class="petit">' + esc(annees(p)) + '</span>' : '') + '</button>'; }).join('');
      Array.prototype.forEach.call(document.querySelectorAll('[data-moi]'), function (b) { b.onclick = function () { choisirMoi(b.getAttribute('data-moi')); suite(); }; });
    }
  }
  var GROUPES = [['proche', 'Vos proches'], ['pere', 'Côté de votre père'], ['mere', 'Côté de votre mère']];
  function ecran(outils, retour) {
    X = outils; retour = retour || X.accueil;
    attendre(function () { liste(retour); }, retour);
  }
  function liste(retour, filtre) {
    var fam = famille(), f = mots(filtre || '');
    var vus = f.length ? fam.filter(function (x) { var t = mots(x.nom + ' ' + x.lien); return f.every(function (m) { return t.some(function (y) { return y.indexOf(m) === 0; }); }); }) : fam;
    var h = '<h1>🌳 L’exercice de l’arbre</h1><div class="aide">Votre famille, telle qu’elle est dans l’arbre.</div>' +
      '<button class="btn" id="tout">🌳 Ouvrir tout l’arbre</button>' +
      '<button class="btn" id="conf">✅ Photos et informations à confirmer</button>' +
      '<input id="cherche" class="champ" placeholder="Chercher un nom" autocomplete="off" aria-label="Chercher un nom" value="' + esc(filtre || '') + '">';
    GROUPES.forEach(function (g) {
      var l = vus.filter(function (x) { return x.cote === g[0]; }); if (!l.length) return;
      h += '<h3>' + esc(g[1]) + '</h3>' + l.map(function (x) {
        return '<button class="btn fam-ligne" data-p="' + esc(x.id) + '">' + esc(x.nom) + '<span class="petit"> · ' + esc(x.lien) + (x.annees ? ' · ' + esc(x.annees) : '') + (x.photos ? ' · 📷 ' + x.photos : '') + '</span></button>';
      }).join('');
    });
    if (!vus.length) h += '<div class="aide">Personne de ce nom.</div>';
    X.vue(h + '<button class="btn doux" id="r">Retour</button>');
    $('#tout').onclick = function () { ouvrir(ETAT.moi ? ARBRE + '#famille=' + encodeURIComponent(ETAT.moi) : ARBRE); };
    $('#conf').onclick = function () { sv('valider'); ouvrir(ARBRE + '#valider'); };
    $('#cherche').onchange = function () { liste(retour, this.value); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-p]'), function (b) { b.onclick = function () { fiche(b.getAttribute('data-p'), function () { liste(retour, filtre); }); }; });
    $('#r').onclick = retour;
  }
  function fiche(id, retour) {
    var x = famille().filter(function (y) { return y.id === id; })[0]; if (!x) return retour();
    X.vue('<h1>' + esc(x.nom) + '</h1><div class="aide">' + esc(x.lien) + (x.annees ? ' · ' + esc(x.annees) : '') + '</div><div id="ph" class="fam-photos"></div>' +
      (x.histoire ? '<button class="btn gros" id="ecoute">🔊 Écouter son histoire</button>' : '') +
      '<button class="btn" id="voir">📖 Voir toute sa fiche dans l’arbre</button>' +
      '<button class="btn" id="souv">✍️ Ajouter un souvenir, une date, une anecdote</button>' +
      '<button class="btn" id="photo">📷 Ajouter une photo, et qui est dessus</button>' +
      '<button class="btn doux" id="r">Retour</button>');
    if (x.histoire) $('#ecoute').onclick = function () { X.parler(x.histoire); };
    $('#voir').onclick = function () { ouvrir(lienFiche(id)); };
    $('#souv').onclick = function () { souvenir(x, function () { fiche(id, retour); }); };
    $('#photo').onclick = function () { photo(x, function () { fiche(id, retour); }); };
    $('#r').onclick = retour;
    if (x.photos) photos(id).then(function (l) { var el = $('#ph'); if (!el || !l.length) return; el.innerHTML = l.slice(0, 6).map(function (u) { return '<img src="' + esc(u) + '" alt="Photo de ' + esc(x.nom) + '" loading="lazy">'; }).join(''); });
  }
  function merci(r, retour) {
    var ok = r && r.ok;
    X.vue('<div class="' + (ok ? 'bravo' : 'notice') + '">' + esc(ok ? 'Merci ! C’est envoyé. Quelqu’un de la famille le confirmera, puis ce sera dans sa fiche.' :
      r && r.raison === 'trop_court' ? 'Écrivez quelques mots de plus.' : r && r.raison === 'trop_lourde' ? 'Cette photo est trop lourde. Essayez une autre.' : RAISONS.reseau) + '</div><button class="btn gros" id="ok">D’accord</button>');
    if (ok) X.parler('Merci, c’est envoyé.');
    $('#ok').onclick = retour;
  }
  function souvenir(x, retour) {
    X.vue('<h1>✍️ ' + esc(x.nom) + '</h1><div class="aide">Un souvenir, une date, un lieu, une anecdote : ce que vous savez.</div>' +
      '<textarea id="txt" class="champ" rows="6" maxlength="600" aria-label="Votre souvenir"></textarea><input id="dt" class="champ" placeholder="Une date (si vous la savez)" maxlength="40" aria-label="Une date">' +
      '<button class="btn gros" id="env">Envoyer</button><button class="btn doux" id="r">Retour</button>');
    $('#env').onclick = function () {
      var t = $('#txt').value; this.disabled = true;
      proposer({ pid: x.id, type: 'info', titre: 'Souvenir pour ' + x.nom, extrait: t, date: $('#dt').value }).then(function (r) { if (r.raison === 'trop_court') { $('#env').disabled = false; return merci(r, function () { souvenir(x, retour); }); } merci(r, retour); });
    };
    $('#r').onclick = retour;
  }
  function photo(x, retour) {
    X.vue('<h1>📷 ' + esc(x.nom) + '</h1><div class="aide">Choisissez une photo, puis dites qui est dessus.</div>' +
      '<label class="btn" for="fi">Choisir une photo</label><input id="fi" type="file" accept="image/*" hidden><div id="ap" class="fam-photos"></div>' +
      '<input id="qui" class="champ" placeholder="Qui est sur la photo ?" maxlength="200" aria-label="Qui est sur la photo" value="' + esc(x.nom) + '">' +
      '<input id="dt" class="champ" placeholder="Une date, un lieu (si vous savez)" maxlength="40" aria-label="Une date ou un lieu">' +
      '<button class="btn gros" id="env" disabled>Envoyer</button><button class="btn doux" id="r">Retour</button>');
    var img = '';
    $('#fi').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      miniature(f).then(function (u) { img = u; $('#ap').innerHTML = '<img src="' + esc(u) + '" alt="La photo choisie">'; $('#env').disabled = false; })
        .catch(function () { merci({ ok: false, raison: 'trop_lourde' }, function () { photo(x, retour); }); });
    };
    $('#env').onclick = function () {
      if (!img) return; this.disabled = true;
      proposer({ pid: x.id, type: 'photo', titre: ($('#qui').value || x.nom).trim(), img: img, date: $('#dt').value }).then(function (r) { merci(r, retour); });
    };
    $('#r').onclick = retour;
  }

  window.MonCarnetArbre = {
    charger: charger, attendre: function (outils, suite, retour) { X = outils; attendre(suite, retour); }, ecran: ecran, famille: famille,
    personnes: function () { return ETAT.persons || {}; }, photos: photos, proposer: proposer, lienFiche: lienFiche,
    lienValider: function () { return ARBRE + '#valider'; }, ouvrir: ouvrir,
    exLien: exLien, exParents: exParents, exAnnee: function (fam, k, alea) { return exAnnee(fam, ETAT.persons || {}, k, alea); },
    _test: { faceId: faceId, attendreInterne: attendre, setX: function (o) { X = o; }, norm: norm, trouverMoi: trouverMoi, nomCompte: nomCompte, charger: charger, libelle: libelle, familleDe: familleDe, exLien: exLien, exParents: exParents, exAnnee: exAnnee, preparer: preparer, annees: annees, ETAT: ETAT }
  };
})();
