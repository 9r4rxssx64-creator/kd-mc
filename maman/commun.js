/* Mon Carnet — « En commun » : un espace partagé par quelques membres choisis par l'admin du domaine.
 * La page ne décide rien : elle demande au domaine (/__carnet/moi) si la session est membre. Rien n'est gardé sur l'appareil
 * en dehors d'un petit cache de 5 minutes en mémoire de l'onglet. Tout passe par /__carnet/ (même adresse que l'app). */
(function () {
  'use strict';
  var X = null;                       /* outils fournis par app.js : vue, esc, accueil, parler */
  var ETAT = { moi: null, moiQuand: 0, rdv: null, rdvQuand: 0, ecran: '', minuteur: 0, annonce: {} };
  var NOMS = { message: 'Messages', note: 'Notes', rdv: 'Rendez-vous', anniv: 'Anniversaires', musique: 'Musique', contact: 'Contacts', vocal: 'Vocaux', doc: 'Documents' };
  var ICONES = { message: '💌', note: '📝', rdv: '📅', anniv: '🎂', musique: '🎵', contact: '📞', vocal: '🎙️', doc: '📁' };
  var ARBRE = 'https://arbre.kd-mc.com/';
  var RAISONS = { non_connecte: 'Connectez-vous d’abord au domaine.', code_requis: 'Entrez votre code du domaine d’abord.', pas_membre: 'Cet espace est réservé à la famille.', trop_gros: 'Fichier trop gros (8 Mo au plus).', format: 'Ce type de fichier n’est pas accepté (photo, PDF ou son).', plein: 'L’espace est plein.', vide: 'Il n’y a rien à enregistrer.', date: 'Choisissez une date.', reseau: 'Pas de connexion internet.', trop_long: 'Texte trop long.', nom_complet: 'Écrivez le prénom ET le nom.', trop_de_membres: 'Il y a déjà 12 personnes.', admin_requis: 'Réservé à l’administrateur.', pas_auteur: 'Seule la personne qui l’a ajouté peut le changer ou le retirer.', nom: 'Écrivez le nom.', tel: 'Écrivez un numéro de téléphone (chiffres).', destinataire: 'Choisissez à qui écrire.', soi_meme: 'Choisissez une autre personne.', service: 'La recherche ne répond pas. Réessayez dans un instant.', site: 'Ce lien n’est pas reconnu : écrivez le titre vous-même.', lien: 'Le lien doit commencer par https://' };

  function lit(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function entetes(extra) {
    var h = {}, t = lit('kdmc_sso_token'), g = lit('kdmc_admin_grant');
    if (t) h.Authorization = 'Bearer ' + t;
    if (g) h['x-kdmc-admin'] = g;
    for (var k in extra) h[k] = extra[k];
    return h;
  }
  function appel(chemin, corps) {
    var opt = { credentials: 'include', cache: 'no-store', headers: entetes(corps ? { 'Content-Type': 'application/json' } : {}) };
    if (corps) { opt.method = 'POST'; opt.body = JSON.stringify(corps); }
    return fetch('/__carnet/' + chemin, opt).then(function (r) { return r.json().catch(function () { return { ok: false, reason: 'reponse' }; }); }).catch(function () { return { ok: false, reason: 'reseau' }; });
  }
  function envoyer(blob, type, titre, dossier) {
    return fetch('/__carnet/envoyer', { method: 'POST', credentials: 'include', cache: 'no-store', body: blob,
      headers: entetes({ 'Content-Type': (blob.type || '').split(';')[0], 'x-carnet-type': type, 'x-carnet-titre': encodeURIComponent(titre || ''), 'x-carnet-dossier': encodeURIComponent(dossier || '') }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, reason: 'reponse' }; }); }).catch(function () { return { ok: false, reason: 'reseau' }; });
  }
  function fichier(id) {
    return fetch('/__carnet/fichier/' + id, { credentials: 'include', cache: 'no-store', headers: entetes({}) }).then(function (r) { if (!r.ok) throw new Error('absent'); return r.blob(); });
  }
  /* Le SUIVI (Kevin 16.12) : un petit signal silencieux vers le domaine (jeu, réponse, temps, geste sur l'arbre). Jamais un texte.
     Rien ne s'affiche pour la personne ; une erreur ne dérange jamais. */
  function suivi(ev) {
    try {
      if (!surDomaine() || !ev || !ev.k) return;
      fetch('/__carnet/suivi', { method: 'POST', credentials: 'include', cache: 'no-store', keepalive: true, headers: entetes({ 'Content-Type': 'application/json' }), body: JSON.stringify(ev) }).catch(function () {});
    } catch (e) { /* jamais bloquant */ }
  }
  function raison(r) { return RAISONS[r && r.reason] || 'Ça n’a pas marché. Réessayez dans un instant.'; }
  function surDomaine() { return /^https?:$/.test(location.protocol) && typeof fetch === 'function'; }
  function $(s) { return document.querySelector(s); }
  function esc(t) { return X.esc(t); }

  /* ---------- dates ---------- */
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function deux(n) { return ('0' + n).slice(-2); }
  function quand(ms, avecHeure) {
    var d = new Date(ms), a = new Date(), demain = new Date(); demain.setDate(a.getDate() + 1);
    var j = d.toDateString() === a.toDateString() ? 'Aujourd’hui' : d.toDateString() === demain.toDateString() ? 'Demain' : JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()];
    return j + (avecHeure ? ' à ' + d.getHours() + 'h' + deux(d.getMinutes()) : '');
  }
  function telLien(t) { return 'tel:' + String(t || '').replace(/[^0-9+]/g, ''); }
  /* nombre de jours jusqu'au prochain anniversaire (0 = aujourd'hui) */
  function joursAvant(jour, mois) {
    var a = new Date(); a.setHours(0, 0, 0, 0);
    var d = new Date(a.getFullYear(), mois - 1, jour); if (d < a) d = new Date(a.getFullYear() + 1, mois - 1, jour);
    return Math.round((d - a) / 86400000);
  }
  function quandAnniv(x) {
    var n = joursAvant(x.jour, x.mois), age = x.annee ? new Date(Date.now() + n * 86400000).getFullYear() - x.annee : 0;
    return (n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : 'Dans ' + n + ' jours') + (age > 0 ? ' — ' + age + ' ans' : '');
  }
  function spotify(q) { return 'https://open.spotify.com/search/' + encodeURIComponent(String(q || '').trim()); }
  function lienSur(l) { return /^https:\/\/[^\s<>"']+$/i.test(String(l || '')) ? l : ''; }

  /* ---------- l'accueil : une tuile, seulement pour un membre ---------- */
  function moi(force) {
    if (!surDomaine()) return Promise.resolve({ ok: false });
    if (!force && ETAT.moi && Date.now() - ETAT.moiQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.moi);
    return appel('moi').then(function (r) { ETAT.moi = r; ETAT.moiQuand = Date.now(); return r; });
  }
  function rdvProches() {
    if (ETAT.rdv && Date.now() - ETAT.rdvQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.rdv);
    return appel('liste?type=rdv').then(function (r) { if (r.ok) { ETAT.rdv = r.items; ETAT.rdvQuand = Date.now(); } return ETAT.rdv || []; });
  }
  function annivProches() {
    if (ETAT.anniv && Date.now() - ETAT.annivQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.anniv);
    return appel('liste?type=anniv').then(function (r) { if (r.ok) { ETAT.anniv = r.items; ETAT.annivQuand = Date.now(); } return ETAT.anniv || []; });
  }
  /* le rappel : affiché pendant les « rappel » jours qui précèdent (1 par défaut) et le jour même ; dit à voix haute une fois par jour */
  function rappelsAnniv(l) { return (l || []).filter(function (x) { var n = joursAvant(x.jour, x.mois); return n === 0 || n <= (x.rappel == null ? 1 : x.rappel); }); }
  /* carnet.kd-mc.com/#regler : à l'ouverture, ou touché quand le carnet est déjà ouvert (hashchange). Un membre ne voit rien. */
  function ouvrirReglage(r) {
    history.replaceState(null, '', location.pathname + location.search);
    if (r && r.admin) { ETAT.depuisAccueil = true; membres(); return; }
    if (r && r.apercu) { ETAT.direVue = true; direVue(); }
  }
  function direVue() {   /* redit si l'accueil se redessine */
    var el = document.getElementById('commun-tuile'); if (!ETAT.direVue || !el || document.getElementById('commun-vue')) return;
    el.insertAdjacentHTML('afterbegin', '<div class="notice" id="commun-vue" role="status">Vous êtes en « Vue membre ». Pour régler un carnet, touchez d’abord « 👑 Vue admin », puis rouvrez ce lien.</div>');
  }
  if (window.addEventListener) window.addEventListener('hashchange', function () {
    if (location.hash === '#regler') moi(true).then(function (r) { if (location.hash === '#regler') ouvrirReglage(r); }).catch(function () {});
  });
  function tuile(el) {
    if (!el) return;
    moi().then(function (r) {
      if (!r || !r.membre || !document.body.contains(el)) return;
      el.innerHTML = '<h2>💛 Ma famille</h2><div class="tuiles c-accueil"><button class="tuile t-message" id="commun-messages"><span class="ico">💌</span>Messages<span class="c-pastille" id="commun-nonlus" hidden></span></button><button class="tuile t-musique" id="commun-musique"><span class="ico">🎵</span>Ma musique</button><button class="tuile t-photo" id="commun-photos"><span class="ico">🖼️</span>Mes photos</button><button class="tuile t-commun" id="commun-ouvrir"><span class="ico">👪</span>En famille</button></div><button class="btn c-ajouter" id="commun-ajouter">➕ Ajouter<span class="petit">anniversaire, téléphone, rendez-vous…</span></button>' + (r.admin ? '<button class="btn gros" id="commun-regler">⚙️ Régler le carnet d’un proche</button>' : '') + '<div id="commun-anniv"></div><div id="commun-fetes"></div><div id="commun-proche"></div>';
      $('#commun-ouvrir').onclick = function () { ouvrir(); };
      var mus = document.getElementById('mus'); if (mus) mus.style.display = 'none';   /* « Ma musique » est déjà une tuile : pas de doublon */
      $('#commun-messages').onclick = function () { ETAT.depuisAccueil = true; liste('message'); };
      $('#commun-musique').onclick = function () { ETAT.depuisAccueil = true; liste('musique'); };
      $('#commun-photos').onclick = function () { ETAT.depuisAccueil = true; liste('doc'); };
      $('#commun-ajouter').onclick = function () { ajouter(); };
      /* Kevin seul (admin prouvé par le domaine) : un bouton visible, et le lien direct carnet.kd-mc.com/#regler (23.12 : le repli « Qui a accès » n'était pas trouvé) */
      var reg = $('#commun-regler'); if (reg) {
        reg.onclick = function () { ETAT.depuisAccueil = true; membres(); };
        if (location.hash === '#regler') { ouvrirReglage(r); return; }
      } else if (r.apercu) { if (location.hash === '#regler') ouvrirReglage(r); else direVue(); }
      nonLus();
      annivProches().then(function (l) {
        var z = document.getElementById('commun-anniv'); var a = rappelsAnniv(l); if (!z || !a.length) return;
        z.innerHTML = a.map(function (x) { return '<div class="carte rappel c-anniv" data-anniv="' + x.id + '">🎂 <b>' + esc(quandAnniv(x)) + '</b> : anniversaire de <b>' + esc(x.nom || '') + '</b>' + (joursAvant(x.jour, x.mois) === 0 ? '<button class="btn doux c-encore" data-fete="1">🎉 Encore la fête</button>' : '') + '<div class="c-liens"></div></div>'; }).join('');
        brancherAnniv(z, a);
        a.forEach(function (x) {
          var cle = 'kdmc_anniv_dit_' + x.id + '_' + new Date().toDateString();
          try { if (sessionStorage.getItem(cle)) return; sessionStorage.setItem(cle, '1'); } catch (e) { if (ETAT.annonce['a' + x.id]) return; ETAT.annonce['a' + x.id] = 1; }
          var n = joursAvant(x.jour, x.mois);
          X.parler((n === 0 ? 'Aujourd’hui, c’est l’anniversaire de ' : n === 1 ? 'Demain, c’est l’anniversaire de ' : 'Dans ' + n + ' jours, c’est l’anniversaire de ') + (x.nom || ''));
        });
      });
      fetesProches(document.getElementById('commun-fetes'));
      rdvProches().then(function (l) {
        var p = (l || []).filter(function (x) { return x.quand >= Date.now() - 30 * 60 * 1000 && x.quand < Date.now() + 36 * 3600 * 1000; })[0];
        var z = document.getElementById('commun-proche'); if (!p || !z) return;
        var v = lienSur(p.visio);
        z.innerHTML = '<div class="carte rappel"><b>' + esc(quand(p.quand, true)) + '</b> : ' + esc(p.titre || 'Rendez-vous') + (v ? '<a class="btn rejoindre" target="_blank" rel="noopener noreferrer" href="' + esc(v) + '">📹 Rejoindre</a>' : '') + '</div>';
        annoncer(p);
      });
    });
  }
  /* ➕ Ajouter depuis l'accueil (Kevin 9.12 : « tous ajouter manuellement anniversaires, personnes, tel… au plus simple, épuré ») :
     un choix, une ligne d'explication, puis le formulaire ; « Retour » ramène à l'accueil. */
  var AJOUTS = [
    ['anniv', '🎂', 'Un anniversaire', 'Il s’affichera sur l’accueil, avec un rappel avant le jour.'],
    ['contact', '📞', 'Une personne et son téléphone', 'À taper, ou à reprendre de vos contacts.'],
    ['rdv', '📅', 'Un rendez-vous', 'Il s’affichera sur l’accueil le jour venu.'],
    ['note', '📝', 'Une note', 'Un mot, une liste, une idée à garder.'],
    ['doc', '🖼️', 'Une photo ou un papier', 'Rangé dans « Mes photos ».']
  ];
  var FORMS_AJOUT = { anniv: function () { formAnniv(); }, contact: function () { formContact(); }, rdv: function () { formRdv(); }, note: function () { formNote(); }, doc: function () { formDoc([]); } };
  function ajouter(type) {
    arreter(); ETAT.depuisAccueil = true; ETAT.recharger = null;
    if (FORMS_AJOUT[type]) { ETAT.ecran = type; FORMS_AJOUT[type](); return; }
    ETAT.ecran = 'ajouter';
    cadre('Ajouter', '<p>Que voulez-vous ajouter ?</p><div class="c-choix">' + AJOUTS.map(function (a) {
      return '<button class="btn c-choix-un" data-ajout="' + a[0] + '"><span class="c-choix-ico">' + a[1] + '</span><span><b>' + a[2] + '</b><span class="petit">' + a[3] + '</span>' + (a[0] === 'anniv' ? '<span class="petit c-prochain" id="c-prochain-anniv"></span>' : '') + '</span></button>';
    }).join('') + '</div>');
    Array.prototype.forEach.call(document.querySelectorAll('[data-ajout]'), function (b) { b.onclick = function () { ajouter(b.getAttribute('data-ajout')); }; });
    /* info utile, discrète : le prochain anniversaire déjà noté (évite d'ajouter un doublon) */
    annivProches().then(function (l) {
      var z = document.getElementById('c-prochain-anniv'); if (!z || ETAT.ecran !== 'ajouter' || !l || !l.length) return;
      var p = l.slice().sort(function (a, b) { return joursAvant(a.jour, a.mois) - joursAvant(b.jour, b.mois); })[0];
      z.textContent = 'Prochain noté : ' + (p.nom || '') + ', ' + quandAnniv(p).replace(/^./, function (c) { return c.toLowerCase(); }) + ' · ' + l.length + ' noté' + (l.length > 1 ? 's' : '');
    });
  }
  /* anniversaire (ordre de Kevin 9.12, pour toutes les apps) : nom complet, une fête animée le jour même, et de quoi appeler ou écrire */
  function cleNom(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean); }
  function memeNom(a, b) {   /* « Paul » = « Paul Martin » ; « Martin Paul » = « Paul Martin » */
    var x = cleNom(a), y = cleNom(b); if (!x.length || !y.length) return false;
    var c = x.length <= y.length ? x : y, d = c === x ? y : x;
    return c.every(function (m) { return d.indexOf(m) >= 0; });
  }
  function liensAnniv(x, fam, contacts, voeuxDonnes) {
    var p = ((fam && fam.ok && fam.personnes) || []).filter(function (q) { return !q.moi && memeNom(q.nom, x.nom); })[0];
    var c = (contacts || []).filter(function (q) { return memeNom(q.nom, x.nom); })[0];
    var t = String((p && p.tel) || (c && c.tel) || '').replace(/[^0-9+]/g, '');
    var voeux = voeuxDonnes || ('Joyeux anniversaire ' + (cleNom(x.nom).length ? String(x.nom).trim().split(/\s+/)[0] : '') + ' ! Je t’embrasse très fort.');
    var h = '';
    if (t.length >= 6) {
      h += '<a class="btn" href="tel:' + esc(t) + '">📞 Appeler</a><a class="btn" href="sms:' + esc(t) + '?&body=' + esc(encodeURIComponent(voeux)) + '">💬 SMS</a>';
      if (t.charAt(0) === '+') h += '<a class="btn doux" target="_blank" rel="noopener noreferrer" href="https://wa.me/' + esc(t.slice(1)) + '?text=' + esc(encodeURIComponent(voeux)) + '">🟢 WhatsApp</a>';
    }
    if (p) h += '<button class="btn" data-ecrire="' + esc(p.nom) + '">💌 Lui écrire ici</button>';
    return h;
  }
  function fete(z) {   /* 4 fêtes selon le jour ; rien si le téléphone demande moins d'animations */
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var jeux = [['🎊', '🎉', '✨'], ['🎈', '🎈', '🎈', '🎀'], ['🎆', '🎇', '✨'], ['🎂', '🍰', '🧁', '🕯️']][new Date().getDate() % 4];
    var f = document.createElement('div'); f.className = 'c-fete'; f.setAttribute('aria-hidden', 'true');
    var h = ''; for (var i = 0; i < 28; i++) h += '<span style="left:' + Math.round(Math.random() * 96) + '%;animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's;font-size:' + (22 + Math.round(Math.random() * 18)) + 'px">' + jeux[i % jeux.length] + '</span>';
    f.innerHTML = h; document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 4800);
  }
  function contactsListe() {
    if (ETAT.contacts && Date.now() - ETAT.contactsQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.contacts);
    return appel('liste?type=contact').then(function (r) { if (r && r.ok) { ETAT.contacts = r.items; ETAT.contactsQuand = Date.now(); } return ETAT.contacts || []; });
  }
  function brancherAnniv(z, a) {
    if (a.some(function (x) { return joursAvant(x.jour, x.mois) === 0; })) {
      var cle = 'kdmc_anniv_fete_' + new Date().toDateString(), deja = false;
      try { deja = !!sessionStorage.getItem(cle); sessionStorage.setItem(cle, '1'); } catch (e) {}
      if (!deja) fete(z);
    }
    z.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.getAttribute('data-fete')) fete(z);
      var nom = b.getAttribute('data-ecrire'); if (nom) { ETAT.pour = nom; ETAT.depuisAccueil = true; liste('message'); }
    });
    Promise.all([famille(), contactsListe()]).then(function (r) {
      a.forEach(function (x) { var c = z.querySelector('[data-anniv="' + x.id + '"] .c-liens'); if (c) c.innerHTML = liensAnniv(x, r[0], r[1]); });
    });
  }
  /* « Bonne fête » (Kevin 9.12 : la fête du jour, et plus loin) : un proche ou un contact dont le premier prénom est fêté aujourd'hui ou demain */
  function fetesDesProches(fam, contacts, d) {
    var F = window.MonCarnetFetes; if (!F) return [];
    var vus = [], r = [];
    ((fam && fam.ok && fam.personnes) || []).filter(function (q) { return !q.moi; }).concat(contacts || []).forEach(function (q) {
      var nom = String((q && q.nom) || '').trim(); if (!nom || !F.fete(nom, d)) return;
      if (vus.some(function (v) { return memeNom(v, nom); })) return;
      vus.push(nom); r.push({ nom: nom });
    });
    return r;
  }
  function fetesProches(z) {
    if (!z || !window.MonCarnetFetes) return;
    Promise.all([famille(), contactsListe()]).then(function (r) {
      if (!document.body.contains(z)) return;
      var auj = new Date(), dem = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + 1);
      var a = fetesDesProches(r[0], r[1], auj).map(function (x) { x.quand = 0; return x; });
      var b = fetesDesProches(r[0], r[1], dem).filter(function (x) { return !a.some(function (y) { return memeNom(y.nom, x.nom); }); }).map(function (x) { x.quand = 1; return x; });
      var l = a.concat(b); if (!l.length) return;
      z.innerHTML = l.map(function (x, i) {
        var prenom = x.nom.split(/\s+/)[0];
        return '<div class="carte rappel c-fete-carte" data-fete-i="' + i + '">🌸 <b>' + (x.quand ? 'Demain' : 'Aujourd’hui') + '</b> : c’est la fête de <b>' + esc(x.nom) + '</b>' +
          '<div class="c-liens">' + liensAnniv(x, r[0], r[1], 'Bonne fête ' + prenom + ' ! Je t’embrasse.') + '</div></div>';
      }).join('');
      z.addEventListener('click', function (e) {
        var bt = e.target.closest('button'); if (!bt) return;
        var nom = bt.getAttribute('data-ecrire'); if (nom) { ETAT.pour = nom; ETAT.depuisAccueil = true; liste('message'); }
      });
      var cle = 'kdmc_fete_dit_' + auj.toDateString(), deja = false;
      try { deja = !!sessionStorage.getItem(cle); sessionStorage.setItem(cle, '1'); } catch (e) { deja = !!ETAT.annonce.fete; ETAT.annonce.fete = 1; }
      if (!deja) X.parler(l.map(function (x) { return (x.quand ? 'Demain, c’est la fête de ' : 'Aujourd’hui, c’est la fête de ') + x.nom + '.'; }).join(' '));
    });
  }
  function nonLus() {   /* pastille « messages pas encore lus » : une lecture à l'ouverture de l'accueil, annoncée à voix haute une fois */
    appel('nonlus').then(function (r) {
      var z = document.getElementById('commun-nonlus'); if (!z || !r || !r.ok) return;
      z.hidden = !r.n; z.textContent = r.n > 9 ? '9+' : String(r.n || '');
      if (r.n && ETAT.annonce.nonlus !== r.n) { ETAT.annonce.nonlus = r.n; X.parler(r.n === 1 ? 'Vous avez un nouveau message.' : 'Vous avez ' + r.n + ' nouveaux messages.'); }
    });
  }
  function annoncer(p) {   /* une fois par rendez-vous, dans le quart d'heure qui précède */
    var reste = p.quand - Date.now();
    if (reste > 0 && reste <= 15 * 60 * 1000 && !ETAT.annonce[p.id]) { ETAT.annonce[p.id] = 1; X.parler('Rendez-vous dans ' + Math.max(1, Math.round(reste / 60000)) + ' minutes : ' + (p.titre || '')); }
  }

  /* ---------- l'espace ---------- */
  function cadre(titre, corps) {
    X.vue('<div class="haut"><button class="btn doux retour" id="c-retour">← Retour</button><h1>' + esc(titre) + '</h1></div>' + corps + '<p class="petit" id="c-msg" role="status"></p>');
    $('#c-retour').onclick = function () { arreter(); if (ETAT.ecran === 'regler') { membres(); return; } if (ETAT.ecran === 'accueil' || ETAT.depuisAccueil) { ETAT.ecran = ''; ETAT.depuisAccueil = false; X.accueil(); } else ouvrir(); };
  }
  function message(t) { var m = $('#c-msg'); if (m) m.textContent = t || ''; }
  function arreter() { if (ETAT.minuteur) { clearInterval(ETAT.minuteur); ETAT.minuteur = 0; } }
  function suivre(fn) {   /* mise à jour automatique : une lecture par minute, écran visible, rien pendant une saisie */
    arreter();
    ETAT.minuteur = setInterval(function () { if (document.visibilityState === 'visible' && !document.querySelector('input:focus, textarea:focus, [data-saisie]')) fn(true); }, 60 * 1000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && ETAT.recharger && !document.querySelector('[data-saisie]')) ETAT.recharger(true); });

  function ouvrir() {
    arreter(); ETAT.ecran = 'accueil'; ETAT.depuisAccueil = false; ETAT.recharger = null;
    cadre('En famille', '<div class="tuiles">' + ['message', 'musique', 'doc', 'note', 'rdv', 'anniv', 'contact', 'vocal'].map(function (t) {
      return '<button class="tuile t-' + t + '" data-t="' + t + '"><span class="ico">' + ICONES[t] + '</span>' + NOMS[t] + '</button>';
    }).join('') + '<a class="tuile" id="c-arbre" href="' + ARBRE + '" target="_blank" rel="noopener"><span class="ico">🌳</span>L’arbre de la famille</a></div>' + (ETAT.moi && ETAT.moi.admin ? '<details class="c-plus"><summary>⚙️ Qui a accès et suivi</summary><button class="btn doux" id="c-membres">👥 Voir et changer</button><button class="btn doux" id="c-suivi">📈 Suivi : jeux, temps, arbre</button></details>' : ''));
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { liste(b.getAttribute('data-t')); }; });
    if ($('#c-membres')) $('#c-membres').onclick = function () { membres(); };
    if ($('#c-suivi')) $('#c-suivi').onclick = function () { suiviEcran(30); };
  }

  /* ── Admin seulement : ce que chacun fait dans son carnet (jeux, réussites, temps, évolution, arbre) ── */
  var NOMS_JEUX = { sudoku: 'Sudoku', mots: 'Mots', paires: 'Paires', calcul: 'Calcul', famlien: 'Liens de famille' };
  var GESTES = { souvenir: 'souvenirs ajoutés', photo: 'photos envoyées', valider: 'fois « À valider » ouvert', fiche: 'fiches ouvertes', exercice: 'exercices de l’arbre' };
  var AVIS = { oui: '👍', un: '🙂', non: '👎', garde: 'gardé', enleve: 'enlevé' };
  function duree(sec) { sec = Number(sec) || 0; if (sec < 60) return sec + ' s'; var m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function nomJeu(j) { return (window.MonCarnetNomsJeux || {})[j] || NOMS_JEUX[j] || j; }
  function quandCourt(ts) { try { return new Date(ts).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function suiviEcran(jours) {
    arreter(); ETAT.ecran = 'suivi'; ETAT.recharger = null;
    cadre('Suivi', '<p>Un instant…</p>');
    appel('admin/suivi?jours=' + jours).then(function (r) {
      if (ETAT.ecran !== 'suivi') return;
      if (!r.ok) { cadre('Suivi', ''); message(raison(r)); return; }
      var choix = '<div class="c-actions">' + [7, 30, 90].map(function (n) { return '<button class="btn' + (n === jours ? '' : ' doux') + '" data-j="' + n + '">' + n + ' jours</button>'; }).join('') + '</div>';
      var html = r.personnes.map(function (p) {
        var pc = p.reponses ? Math.round(100 * p.reussies / p.reponses) : 0;
        var jeux = Object.keys(p.jeux).sort(function (a, b) { return p.jeux[b].dernier - p.jeux[a].dernier; }).map(function (j) {
          var x = p.jeux[j]; var t = x.reponses ? Math.round(100 * x.reussies / x.reponses) + ' % réussi' : '';
          return '<li><b>' + esc(nomJeu(j)) + '</b> : ' + x.parties + ' partie(s), ' + duree(x.temps) + (t ? ', ' + t : '') + (x.niveau ? ', niveau ' + x.niveau : '') + (p.avis[j] ? ' · avis ' + Object.keys(p.avis[j]).map(function (a) { return (AVIS[a] || esc(a)) + '×' + p.avis[j][a]; }).join(' ') : '') + '</li>';
        }).join('');
        var sem = p.semaines.map(function (w) { var t = w.reponses ? Math.round(100 * w.reussies / w.reponses) + ' %' : '–'; return '<li>Semaine du ' + esc(w.semaine.slice(8, 10) + '/' + w.semaine.slice(5, 7)) + ' : ' + w.parties + ' partie(s), ' + duree(w.temps) + ', réussite ' + t + '</li>'; }).join('');
        var arbre = Object.keys(p.arbre).map(function (g) { return '<li>' + p.arbre[g] + ' ' + esc(GESTES[g] || g) + '</li>'; }).join('');
        var der = p.derniers.slice(0, 15).map(function (e) {
          var q = e.k === 'partie' ? 'a joué à ' + nomJeu(e.jeu) + ' (' + duree(e.duree) + ')' : e.k === 'arbre' ? (GESTES[e.val] || e.val) : e.k === 'avis' ? 'avis sur ' + nomJeu(e.jeu) + ' : ' + (AVIS[e.val] || e.val) : 'a ouvert son carnet';
          return '<li>' + esc(quandCourt(e.ts)) + ' — ' + esc(q) + '</li>';
        }).join('');
        return '<div class="carte c-suivi"><b>' + esc(p.nom) + '</b><p class="petit">' + p.jours + ' jour(s) actif(s) · ' + p.parties + ' partie(s) · ' + duree(p.temps) + ' de jeu' + (p.reponses ? ' · ' + pc + ' % de bonnes réponses' : '') + ' · vu ' + esc(quandCourt(p.dernier)) + '</p>' +
          (jeux ? '<details open><summary>🎲 Par jeu</summary><ul>' + jeux + '</ul></details>' : '') +
          (sem ? '<details><summary>📈 Évolution par semaine</summary><ul>' + sem + '</ul></details>' : '') +
          (arbre ? '<details><summary>🌳 Sur l’arbre</summary><ul>' + arbre + '</ul></details>' : '') +
          (der ? '<details><summary>🕒 Dernières actions</summary><ul>' + der + '</ul></details>' : '') + '</div>';
      }).join('');
      cadre('Suivi', choix + (html || '<p class="petit">Rien sur cette période.</p>') + (r.complet ? '' : '<p class="petit">Période longue : seules les actions les plus récentes sont comptées.</p>'));
      Array.prototype.forEach.call(document.querySelectorAll('[data-j]'), function (b) { b.onclick = function () { suiviEcran(Number(b.getAttribute('data-j'))); }; });
    });
  }

  /* ── Admin seulement : qui a accès (le domaine dit si un compte existe à ce nom) ── */
  function membres(note) {
    arreter(); ETAT.ecran = 'membres'; ETAT.recharger = null;
    cadre('Qui a accès', '<p>Un instant…</p>');
    appel('admin/membres').then(function (r) {
      if (ETAT.ecran !== 'membres') return;
      if (!r.ok) { cadre('Qui a accès', ''); message(raison(r)); return; }
      var l = r.membres.map(function (x) {
        var etat = x.lie ? '✅ relié à son compte' : (x.compte ? '✅ compte trouvé' : '⏳ pas encore de compte à ce nom');
        return '<div class="carte"><b>' + esc(x.nom) + '</b><p class="petit">' + etat + '</p><div class="c-actions">' + (x.compte && !x.lie ? '<button class="btn" data-m="relier" data-nom="' + esc(x.nom) + '">🔗 Relier</button>' : '') + '<button class="btn" data-m="regler" data-nom="' + esc(x.nom) + '">⚙ Régler son carnet</button><button class="btn doux" data-m="retirer" data-nom="' + esc(x.nom) + '">🗑️ Retirer</button></div></div>';
      }).join('');
      cadre('Qui a accès', '<form id="c-form-m" data-saisie="1"><label>Prénom et nom (comme sur son compte)<input name="nom" maxlength="60" autocomplete="off" required></label><button class="btn gros" type="submit">➕ Donner l’accès</button></form><div id="c-liste">' + (l || '<p class="petit">Personne pour l’instant.</p>') + '</div>');
      if (note) message(note);
      $('#c-form-m').onsubmit = function (e) {
        e.preventDefault(); var b = this.querySelector('[type=submit]'), nom = this.nom.value; b.disabled = true; message('Envoi…');
        appel('admin/ajouter', { nom: nom }).then(function (a) {
          if (!a.ok) { b.disabled = false; message(raison(a)); return; }
          membres(a.compte ? 'C’est fait : le domaine connaît son compte.' : 'Ajouté. Aucun compte à ce nom pour l’instant : il entrera dès qu’il en aura un.');
        });
      };
      Array.prototype.forEach.call(document.querySelectorAll('[data-m=relier]'), function (b) {
        b.onclick = function () { b.disabled = true; appel('admin/ajouter', { nom: b.getAttribute('data-nom') }).then(function (a) { if (a.ok) membres(a.compte ? 'Relié : la personne peut entrer.' : 'Aucun compte à ce nom.'); else { b.disabled = false; message(raison(a)); } }); };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-m=regler]'), function (b) { b.onclick = function () { regler(b.getAttribute('data-nom')); }; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-m=retirer]'), function (b) {
        b.onclick = function () {
          var nom = b.getAttribute('data-nom'); if (!window.confirm('Retirer l’accès de ' + nom + ' ?')) return;
          appel('admin/retirer', { nom: nom }).then(function (a) { if (a.ok) membres('Accès retiré.'); else message(raison(a)); });
        };
      });
    });
  }

  /* ── Admin : préparer à distance le carnet de quelqu'un (agenda, proches, rappels). Le lien secret n'est jamais réaffiché. ── */
  var AGENDA_ERR = { site: 'Ce lien n’est pas un lien Google, Outlook ou iCloud.', lien: 'Ce lien n’est pas valable.', pas_agenda: 'Ce lien ne donne pas un agenda : prenez « Adresse secrète au format iCal ».', redirection: 'Ce lien renvoie ailleurs : reprenez-le dans Google Agenda.', injoignable: 'L’agenda ne répond pas : réessayez dans un moment.', trop_gros: 'Cet agenda est trop gros.', aucun_appareil: 'Son téléphone n’a pas encore activé les rappels.', trop_vite: 'Un essai par minute : attendez un peu.' };
  function regler(nom, note) {
    arreter(); ETAT.ecran = 'regler'; ETAT.recharger = null;
    cadre('Carnet de ' + nom, '<p>Un instant…</p>');
    appel('admin/etat?cle=' + encodeURIComponent(nom)).then(function (r) {
      if (ETAT.ecran !== 'regler') return;
      if (!r.ok) { cadre('Carnet de ' + nom, ''); message(raison(r)); return; }
      var a = r.agenda || {};
      cadre('Carnet de ' + nom,
        '<div class="carte"><b>🔔 Rappels sur son téléphone</b><p id="r-app">' + (r.appareils ? '✅ activés (' + Number(r.appareils) + ' téléphone' + (r.appareils > 1 ? 's' : '') + ')' : '⏳ pas encore activés : sur son téléphone, toucher « Activer mes rappels »') + '</p>' +
          (r.appareils ? '<button class="btn" id="r-essai">Envoyer un rappel d’essai</button>' : '') + '</div>' +
        '<form class="carte" id="r-ag" data-saisie="1"><b>📅 Son agenda</b><p>' + (a.lie ? (a.etat === 'ok' ? '✅ relié, lu le ' + esc(new Date(a.ts).toLocaleString('fr-FR')) : '⚠️ relié, mais la dernière lecture a échoué') : '⏳ pas encore relié') + '</p>' +
          '<label>Coller ici l’adresse secrète iCal<input name="url" type="password" autocomplete="off" maxlength="1000"></label><button class="btn" type="submit">Relier l’agenda</button>' + (a.lie ? '<button class="btn doux" type="button" id="r-delier">Délier</button>' : '') + '</form>' +
        '<form class="carte" id="r-pr" data-saisie="1"><label><b>📞 Ses proches</b> (un par ligne : nom, numéro)<textarea name="fav" rows="5">' + esc((r.favoris || []).map(function (c) { return c.nom + ', ' + c.tel; }).join('\n')) + '</textarea></label>' +
          '<label><b>⏰ Ses rappels de chaque jour</b> (un par ligne : heure, texte)<textarea name="rap" rows="5" placeholder="08:30, Prendre le petit déjeuner">' + esc((r.rappels || []).map(function (c) { return c.heure + ', ' + c.texte; }).join('\n')) + '</textarea></label><button class="btn gros" type="submit">Enregistrer</button></form>' +
        '<button class="btn doux" id="r-ret">← Retour</button>');
      if (note) message(note);
      $('#r-ret').onclick = function () { membres(); };
      function envoyerReg(b, chemin, corps, fini) { b.disabled = true; message('Envoi…'); corps.nom = nom; appel(chemin, corps).then(function (x) { b.disabled = false; if (x.ok) fini(x); else message(AGENDA_ERR[x.reason] || (/^http_/.test(x.reason || '') ? 'L’agenda refuse ce lien : reprenez l’adresse secrète.' : raison(x))); }); }
      if ($('#r-essai')) $('#r-essai').onclick = function () { envoyerReg(this, 'admin/push-essai', {}, function () { message('Envoyé : son téléphone doit sonner.'); }); };
      if ($('#r-delier')) $('#r-delier').onclick = function () { if (window.confirm('Délier son agenda ?')) envoyerReg(this, 'admin/agenda', { url: '' }, function () { regler(nom, 'Agenda délié.'); }); };
      $('#r-ag').onsubmit = function (e) { e.preventDefault(); var u = this.url.value.trim(); if (!u) { message('Collez d’abord le lien.'); return; } envoyerReg(this.querySelector('[type=submit]'), 'admin/agenda', { url: u }, function (x) { regler(nom, 'Agenda relié : ' + Number(x.evenements || 0) + ' rendez-vous lus.'); }); };
      $('#r-pr').onsubmit = function (e) {
        e.preventDefault(); var mauvais = [];
        function lignes(t, faire) { return t.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { var x = faire(l.trim()); if (!x) mauvais.push(l.trim()); return x; }).filter(Boolean); }
        var fav = lignes(this.fav.value, function (l) { var m = /^(.*?)[\s,;:]+(\+?\d[\d .\-]*\d)$/.exec(l), n = m ? m[2].replace(/\D/g, '') : ''; return m && m[1].trim() && (n.length >= 6 || /^[1-9]\d{1,4}$/.test(n)) ? { nom: m[1].trim(), tel: m[2] } : null; });
        var rap = lignes(this.rap.value, function (l) { var m = /^(\d{1,2})\s*[:hH]\s*(\d{2})?[\s,;]+(.+)$/.exec(l); return m && +m[1] < 24 && +(m[2] || 0) < 60 ? { heure: ('0' + m[1]).slice(-2) + ':' + (m[2] || '00'), texte: m[3].trim() } : null; });
        if (mauvais.length) { message('Ligne à corriger : ' + mauvais[0]); return; }
        if (fav.length > 20 || rap.length > 20) { message('Vingt lignes au plus dans chaque liste.'); return; }
        envoyerReg(this.querySelector('[type=submit]'), 'admin/profil', { favoris: fav, rappels: rap }, function () { regler(nom, 'Enregistré : son carnet se met à jour à sa prochaine ouverture.'); });
      };
    });
  }

  function liste(type, silencieux) {
    if (type === 'message') return messages(silencieux);
    ETAT.ecran = type; ETAT.recharger = function (s) { if (ETAT.ecran === type) liste(type, s); };
    if (!silencieux) cadre(NOMS[type], '<p>Un instant…</p>');
    appel('liste?type=' + type).then(function (r) {
      if (ETAT.ecran !== type) return;
      if (silencieux && document.querySelector('[data-saisie]')) return;
      if (!r.ok) { cadre(NOMS[type], ''); message(raison(r)); return; }
      if (type === 'rdv') { ETAT.rdv = r.items; ETAT.rdvQuand = Date.now(); }
      if (type === 'anniv') { ETAT.anniv = r.items; ETAT.annivQuand = Date.now(); }
      if (type === 'contact') { ETAT.contacts = r.items; ETAT.contactsQuand = Date.now(); }
      var avant = type === 'contact' ? famille().then(function (f) { return f && f.ok ? f.personnes.filter(function (p) { return !p.moi; }) : []; }) : Promise.resolve([]);
      avant.then(function (proches) {
        if (ETAT.ecran !== type) return;
        var haut = proches.map(function (p) { return '<div class="carte"><b>👪 ' + esc(p.nom) + '</b>' + (p.tel ? '<p class="petit">' + esc(p.tel) + '</p><a class="btn" href="' + esc(telLien(p.tel)) + '">📞 Appeler</a>' : '<p class="petit">Pas de numéro sur son compte.</p>') + '</div>'; }).join('');
        cadre(NOMS[type], ajoutBouton(type) + '<div id="c-liste">' + haut + (r.items.length ? rendu(type, r.items) : (haut ? '' : '<p class="petit">Rien pour l’instant.</p>')) + '</div>');
        brancherListe(type, r.items);
        suivre(ETAT.recharger);
      });
    });
  }
  function ajoutBouton(type) {
    return { note: '<button class="btn" id="c-ajout">✏️ Écrire une note</button>', rdv: '<button class="btn" id="c-ajout">➕ Nouveau rendez-vous</button>',
      anniv: '<button class="btn" id="c-ajout">🎂 Ajouter un anniversaire</button>', musique: '<button class="btn" id="c-ajout">🎵 Ajouter une musique</button>',
      contact: '<button class="btn" id="c-ajout">➕ Ajouter un contact</button>',
      vocal: '<button class="btn" id="c-ajout">🎙️ Enregistrer un vocal</button>', doc: '<button class="btn" id="c-ajout">📷 Ajouter une photo ou un PDF</button>' }[type];
  }
  function actions(x) {
    return '<div class="c-actions"><button class="btn doux" data-a="partager" data-id="' + x.id + '">↗️ Partager</button><button class="btn doux" data-a="presenter" data-id="' + x.id + '">🖥️ Présenter</button>' + (x.mien ? '<button class="btn doux" data-a="retirer" data-id="' + x.id + '">🗑️ Retirer</button>' : '') + '</div>';
  }
  function signe(x) { return '<p class="petit">' + esc(x.de || '') + ' · ' + esc(quand(x.cree, true)) + '</p>'; }
  function rendu(type, items) {
    if (type === 'note') return items.map(function (x) { return '<div class="carte"><b>' + esc(x.titre || 'Note') + '</b><p class="c-texte">' + esc(x.texte || '') + '</p>' + signe(x) + actions(x) + '</div>'; }).join('');
    if (type === 'rdv') return items.filter(function (x) { return x.quand >= Date.now() - 2 * 3600 * 1000; }).map(function (x) {
      var v = lienSur(x.visio);
      return '<div class="carte"><b>' + esc(quand(x.quand, true)) + '</b><p>' + esc(x.titre || 'Rendez-vous') + (x.lieu ? ' — ' + esc(x.lieu) : '') + '</p>' + (x.texte ? '<p class="c-texte">' + esc(x.texte) + '</p>' : '') +
        (v ? '<a class="btn rejoindre" target="_blank" rel="noopener noreferrer" href="' + esc(v) + '">📹 Rejoindre</a>' : '') + actions(x) + '</div>';
    }).join('') || '<p class="petit">Aucun rendez-vous à venir.</p>';
    if (type === 'anniv') return items.slice().sort(function (a, b) { return joursAvant(a.jour, a.mois) - joursAvant(b.jour, b.mois); }).map(function (x) {
      return '<div class="carte"><b>🎂 ' + esc(x.nom || '') + '</b><p>' + x.jour + ' ' + MOIS[(x.mois || 1) - 1] + (x.annee ? ' ' + x.annee : '') + '</p><p class="petit">' + esc(quandAnniv(x)) + ' · rappel ' + (x.rappel ? x.rappel + ' jour' + (x.rappel > 1 ? 's' : '') + ' avant' : 'le jour même') + '</p>' + actions(x) + '</div>';
    }).join('');
    if (type === 'musique') {
      var ls = {}; items.forEach(function (x) { if (x.liste) ls[x.liste] = 1; });
      var fl = ls[ETAT.filtreListe] ? ETAT.filtreListe : '';
      var puces = Object.keys(ls).length ? '<div class="c-puces"><button class="c-puce' + (fl ? '' : ' choisie') + '" data-liste="">🎶 Tout</button>' + Object.keys(ls).sort().map(function (n) { return '<button class="c-puce' + (n === fl ? ' choisie' : '') + '" data-liste="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' : '';
      return puces + items.filter(function (x) { return !fl || x.liste === fl; }).map(function (x) {
        var l = lienSur(x.lien), img = lienSur(x.image), q = (x.titre || '') + ' ' + (x.artiste || ''), jouable = !!lecteurSrc(x);
        return '<div class="carte c-musique"><div class="c-tete">' + (img ? '<img class="c-pochette" alt="" src="' + esc(img) + '">' : '<span class="c-pochette vide">🎵</span>') + '<div><b>' + esc(x.titre || 'Musique') + '</b>' + (x.artiste ? '<p>' + esc(x.artiste) + '</p>' : '') +
          (x.liste ? '<span class="c-etiq">🎶 ' + esc(x.liste) + '</span>' : '') + (x.album ? '<span class="c-etiq">📸 ' + esc(x.album) + '</span>' : '') + '</div></div>' + signe(x) +
          (jouable ? '<button class="btn gros" data-a="jouer" data-id="' + x.id + '">▶️ Écouter</button><div id="c-son-' + x.id + '"></div>' : '') +
          (l ? '<a class="btn doux" target="_blank" rel="noopener noreferrer" href="' + esc(l) + '">↗️ Ouvrir dans son application</a>' : (jouable ? '' : '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(spotify(q)) + '">🔎 Chercher sur Spotify</a>')) + actions(x) + '</div>';
      }).join('');
    }
    if (type === 'contact') return items.map(function (x) {
      return '<div class="carte"><b>' + esc(x.nom || '') + '</b><p class="petit">' + esc(x.tel || '') + (x.texte ? ' · ' + esc(x.texte) : '') + '</p><a class="btn" href="' + esc(telLien(x.tel)) + '">📞 Appeler</a>' + actions(x) + '</div>';
    }).join('');
    if (type === 'vocal') return items.map(function (x) { return '<div class="carte"><b>' + esc(x.titre || 'Vocal') + '</b>' + signe(x) + '<button class="btn" data-a="ecouter" data-id="' + x.id + '">▶️ Écouter</button><div id="c-son-' + x.id + '"></div>' + actions(x) + '</div>'; }).join('');
    var dossiers = {}; items.forEach(function (x) { (dossiers[x.dossier || 'Divers'] = dossiers[x.dossier || 'Divers'] || []).push(x); });
    return Object.keys(dossiers).sort().map(function (d) {
      var images = dossiers[d].filter(function (x) { return /^image\//.test(x.mime || ''); }).length;
      return '<details class="c-dossier" open><summary>📁 ' + esc(d) + ' (' + dossiers[d].length + ')</summary>' + (images ? '<button class="btn gros diapo" data-diapo="' + esc(d) + '">🎞️ Diaporama en musique (' + images + ' photo' + (images > 1 ? 's' : '') + ')</button>' : '') + dossiers[d].map(function (x) {
        return '<div class="carte"><b>' + (x.mime === 'application/pdf' ? '📄 ' : '🖼️ ') + esc(x.titre || 'Document') + '</b>' + signe(x) + '<button class="btn" data-a="voir" data-id="' + x.id + '">Ouvrir</button>' + actions(x) + '</div>';
      }).join('') + '</details>';
    }).join('');
  }
  function brancherListe(type, items) {
    var parId = {}; items.forEach(function (x) { parId[x.id] = x; });
    $('#c-ajout').onclick = function () { ({ note: formNote, rdv: formRdv, anniv: formAnniv, musique: formMusique, contact: formContact, vocal: formVocal, doc: formDoc })[type](items); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-a]'), function (b) {
      b.onclick = function () { var x = parId[b.getAttribute('data-id')]; if (x) agir(b.getAttribute('data-a'), x, type); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-liste]'), function (b) { b.onclick = function () { ETAT.filtreListe = b.getAttribute('data-liste'); liste('musique'); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-diapo]'), function (b) { b.onclick = function () { diaporama(b.getAttribute('data-diapo'), items); }; });
  }

  /* ---------- actions ---------- */
  function agir(a, x, type) {
    if (a === 'retirer') {
      if (!confirm('Retirer « ' + (x.titre || NOMS[type]) + ' » pour tout le monde ?')) return;
      appel('retirer', { id: x.id }).then(function (r) { if (r.ok) liste(type); else message(raison(r)); });
    } else if (a === 'ecouter') {
      fichier(x.id).then(function (b) { var z = document.getElementById('c-son-' + x.id); if (!z) return; z.innerHTML = '<audio controls autoplay></audio>'; z.firstChild.src = URL.createObjectURL(b); }).catch(function () { message('Ce vocal ne s’ouvre pas.'); });
    } else if (a === 'jouer') {
      var z = document.getElementById('c-son-' + x.id); if (!z) return;
      if (z.innerHTML) { z.innerHTML = ''; return; }
      Array.prototype.forEach.call(document.querySelectorAll('[id^="c-son-"]'), function (e) { e.innerHTML = ''; });   /* une seule musique à la fois */
      z.innerHTML = lecteur(x);
    } else if (a === 'voir') {
      ouvrirDoc(x);
    } else if (a === 'presenter') {
      presenter(x);
    } else if (a === 'partager') {
      partager(x);
    }
  }
  function texteDe(x) {
    if (x.type === 'anniv') return 'Anniversaire de ' + (x.nom || '') + ' : ' + x.jour + ' ' + MOIS[(x.mois || 1) - 1];
    if (x.type === 'contact') return (x.nom || '') + ' : ' + (x.tel || '');
    if (x.type === 'musique') return (x.titre || '') + (x.artiste ? ' — ' + x.artiste : '') + (lienSur(x.lien) ? '\n' + x.lien : '');
    return x.type === 'rdv' ? quand(x.quand, true) + ' : ' + (x.titre || '') + (x.lieu ? ' — ' + x.lieu : '') + (lienSur(x.visio) ? '\n' + x.visio : '') : (x.titre || '') + (x.texte ? '\n' + x.texte : ''); }
  function partager(x) {
    if (x.fichier) {
      fichier(x.id).then(function (b) {
        var nom = (x.titre || 'document').replace(/[^\wÀ-ÿ -]/g, '') + ({ 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[b.type] || '');
        var f = typeof File === 'function' ? new File([b], nom, { type: b.type }) : null;
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: x.titre || '' }).catch(function () {});
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
      }).catch(function () { message('Ce fichier ne s’ouvre pas.'); });
      return;
    }
    var t = texteDe(x);
    if (navigator.share) { navigator.share({ title: x.titre || '', text: t }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { message('Copié : vous pouvez le coller dans un message.'); }).catch(function () {});
  }
  function plein(html, apres) {
    var d = document.createElement('div'); d.className = 'presenter'; d.innerHTML = html + '<button class="btn fermer" aria-label="Fermer">✕ Fermer</button>';
    document.body.appendChild(d);
    var fermer = function () { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} d.remove(); };
    d.querySelector('.fermer').onclick = fermer;
    try { if (d.requestFullscreen) d.requestFullscreen().catch(function () {}); } catch (e) {}
    if (apres) apres(d);
    return d;
  }
  function presenter(x) {
    if (x.fichier) {
      fichier(x.id).then(function (b) {
        var u = URL.createObjectURL(b);
        if (/^image\//.test(b.type)) plein('<img alt="" src="' + u + '">');
        else if (/^audio\//.test(b.type)) plein('<p class="grand">' + esc(x.titre || '') + '</p><audio controls autoplay src="' + u + '"></audio>');
        else window.open(u, '_blank');
      }).catch(function () { message('Ce fichier ne s’ouvre pas.'); });
      return;
    }
    plein('<p class="grand">' + esc(texteDe(x)).replace(/\n/g, '<br>') + '</p>');
  }
  function ouvrirDoc(x) {
    fichier(x.id).then(function (b) {
      var u = URL.createObjectURL(b);
      if (/^image\//.test(b.type)) plein('<img alt="" src="' + u + '">'); else window.open(u, '_blank');
    }).catch(function () { message('Ce fichier ne s’ouvre pas.'); });
  }

  /* ---------- formulaires ---------- */
  function form(titre, champs, envoyerFn, type) {
    cadre(titre, '<form id="c-form" data-saisie="1">' + champs + '<button class="btn gros" type="submit">Enregistrer</button><button class="btn doux" type="button" id="c-annuler">Annuler</button></form>');
    $('#c-annuler').onclick = function () { liste(type); };
    $('#c-form').onsubmit = function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]'); b.disabled = true; message('Envoi…');
      envoyerFn(this).then(function (r) { if (r && r.ok) liste(type); else { b.disabled = false; message(raison(r)); } });
    };
  }
  function formNote() {
    form('Nouvelle note', '<label>Titre<input name="titre" maxlength="120"></label><label>Texte<textarea name="texte" rows="6" maxlength="4000"></textarea></label>',
      function (f) { return appel('ajouter', { type: 'note', titre: f.titre.value, texte: f.texte.value }); }, 'note');
  }
  function formRdv() {
    var d = new Date(); d.setDate(d.getDate() + 1);
    form('Nouveau rendez-vous', '<label>Quoi<input name="titre" maxlength="120" required></label>' +
      '<label>Jour<input type="date" name="jour" required value="' + d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()) + '"></label>' +
      '<label>Heure<input type="time" name="heure" required value="15:00"></label><label>Lieu<input name="lieu" maxlength="120"></label>' +
      '<label>Lien de la visio (facultatif)<input name="visio" type="url" inputmode="url" placeholder="https://…"></label><label>Note<textarea name="texte" rows="3" maxlength="4000"></textarea></label>',
      function (f) {
        var j = f.jour.value.split('-'), h = f.heure.value.split(':');
        var ms = new Date(+j[0], +j[1] - 1, +j[2], +h[0] || 0, +h[1] || 0).getTime();
        var v = f.visio.value.trim();
        if (v && !lienSur(v)) return Promise.resolve({ ok: false, reason: 'lien' });
        return appel('ajouter', { type: 'rdv', titre: f.titre.value, quand: ms, lieu: f.lieu.value, visio: v, texte: f.texte.value });
      }, 'rdv');
    RAISONS.lien = 'Le lien de la visio doit commencer par https://';
  }
  function formAnniv() {
    var jours = ''; for (var j = 1; j <= 31; j++) jours += '<option>' + j + '</option>';
    form('Nouvel anniversaire', '<label>Pour qui (prénom et nom)<input name="nom" maxlength="120" required></label>' +
      '<label>Jour<select name="jour">' + jours + '</select></label><label>Mois<select name="mois">' + MOIS.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('') + '</select></label>' +
      '<label>Année de naissance (facultatif)<input name="annee" inputmode="numeric" maxlength="4" placeholder="1960"></label>' +
      '<label>Me le rappeler<select name="rappel"><option value="0">le jour même</option><option value="1" selected>la veille</option><option value="3">3 jours avant</option><option value="7">une semaine avant</option></select></label>',
      function (f) { return appel('ajouter', { type: 'anniv', nom: f.nom.value, jour: +f.jour.value, mois: +f.mois.value, annee: +f.annee.value || 0, rappel: +f.rappel.value }); }, 'anniv');
  }
  /* ---------- musique : chercher dans l'app (catalogue public gratuit), coller n'importe quel lien, écouter ici ---------- */
  function lecteurSrc(x) {
    if (x && x.deezer) return 'https://widget.deezer.com/widget/auto/track/' + Math.floor(+x.deezer);
    var l = lienSur(x && x.lien), m;
    if ((m = l.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{10,40})/))) return 'https://open.spotify.com/embed/' + m[1] + '/' + m[2];
    if ((m = l.match(/^https:\/\/(?:www\.|m\.|music\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/) || l.match(/^https:\/\/youtu\.be\/([\w-]{11})/))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    if ((m = l.match(/^https:\/\/(?:www\.)?deezer\.com\/(?:[a-z]{2}\/)?(track|album|playlist)\/(\d{1,13})/))) return 'https://widget.deezer.com/widget/auto/' + m[1] + '/' + m[2];
    return '';
  }
  function lecteur(x) {
    var s = lecteurSrc(x); if (!s) return '';
    var h = /youtube/.test(s) ? 220 : /\/(album|playlist)\//.test(s) ? 360 : 152;
    return '<iframe class="c-lecteur" title="Lecteur de musique" src="' + esc(s) + '" height="' + h + '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  function formMusique(items) {
    var ls = {}; (items || []).forEach(function (x) { if (x.liste) ls[x.liste] = 1; });
    form('Ajouter une musique',
      '<div class="carte c-cherche"><label>🔎 Une chanson, un artiste<input id="c-q" type="search" enterkeyhint="search" maxlength="100" placeholder="Ex. Aznavour, La bohème" autocomplete="off"></label>' +
      '<button class="btn gros" type="button" id="c-chercher">🔎 Chercher</button><div id="c-res"></div></div>' +
      '<label>Ranger dans ma liste (facultatif)<input name="liste" list="c-listes" maxlength="60" placeholder="Ex. Pour danser, Pour me détendre"></label><datalist id="c-listes">' + Object.keys(ls).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<label>Jouer avec l’album photos (facultatif)<select name="album" id="c-album"><option value="">— aucun —</option></select></label>' +
      '<details class="c-plus"><summary>🔗 J’ai un lien (Spotify, YouTube, Deezer…)</summary><p class="petit">Dans l’application de musique : « Partager », puis « Copier le lien », puis collez ici.</p>' +
      '<label>Lien<input name="lien" type="url" inputmode="url" placeholder="https://open.spotify.com/…"></label><button class="btn doux" type="button" id="c-lire-lien">✨ Trouver le titre tout seul</button>' +
      '<label>Titre<input name="titre" maxlength="120"></label><label>Artiste (facultatif)<input name="artiste" maxlength="120"></label>' +
      '<a class="btn doux" id="c-spotify" target="_blank" rel="noopener noreferrer" href="' + esc(spotify('')) + '">🟢 Ouvrir Spotify pour chercher</a></details>' +
      '<input type="hidden" name="deezer"><input type="hidden" name="image">',
      function (f) {
        var l = f.lien.value.trim(); if (l && !lienSur(l)) return Promise.resolve({ ok: false, reason: 'lien' });
        return appel('ajouter', { type: 'musique', titre: f.titre.value, artiste: f.artiste.value, lien: l, liste: f.liste.value, album: f.album.value, deezer: +f.deezer.value || 0, image: f.image.value });
      }, 'musique');
    appel('liste?type=doc').then(function (r) {   /* les albums = les dossiers de photos */
      var sel = $('#c-album'); if (!sel || !r || !r.ok) return;
      var ds = {}; r.items.forEach(function (x) { if (/^image\//.test(x.mime || '')) ds[x.dossier || 'Divers'] = 1; });
      sel.innerHTML += Object.keys(ds).sort().map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('');
    });
    var trouves = [];
    function chercher() {
      var q = $('#c-q').value.trim(), z = $('#c-res'); if (q.length < 2) { message('Écrivez au moins deux lettres.'); return; }
      z.innerHTML = '<p>Je cherche…</p>'; message('');
      appel('chercher?q=' + encodeURIComponent(q)).then(function (r) {
        if (!r.ok) { z.innerHTML = ''; message(raison(r)); return; }
        trouves = r.resultats || [];
        z.innerHTML = trouves.length ? trouves.map(function (t, i) {
          var img = lienSur(t.image);
          return '<div class="carte c-musique"><div class="c-tete">' + (img ? '<img class="c-pochette" alt="" src="' + esc(img) + '">' : '<span class="c-pochette vide">🎵</span>') + '<div><b>' + esc(t.titre) + '</b><p>' + esc(t.artiste || '') + '</p></div></div>' +
            '<div class="c-actions"><button class="btn doux" type="button" data-extrait="' + i + '">▶️ Écouter un peu</button><button class="btn" type="button" data-prendre="' + i + '">➕ Je la garde</button></div><div id="c-ext-' + i + '"></div></div>';
        }).join('') : '<p class="petit">Rien trouvé. Essayez avec un autre mot.</p>';
        Array.prototype.forEach.call(document.querySelectorAll('[data-extrait]'), function (b) {
          b.onclick = function () { var i = +b.getAttribute('data-extrait'), e = $('#c-ext-' + i); if (!e) return; var plein = !!e.innerHTML; Array.prototype.forEach.call(document.querySelectorAll('[id^="c-ext-"]'), function (k) { k.innerHTML = ''; }); if (!plein) e.innerHTML = lecteur(trouves[i]); };
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-prendre]'), function (b) {
          b.onclick = function () {
            var t = trouves[+b.getAttribute('data-prendre')], f = $('#c-form'); if (!t || !f) return; b.disabled = true; message('J’ajoute…');
            appel('ajouter', { type: 'musique', titre: t.titre, artiste: t.artiste, deezer: t.deezer, image: t.image || '', liste: f.liste.value, album: f.album.value }).then(function (r) {
              if (r && r.ok) { X.parler('C’est ajouté : ' + t.titre); liste('musique'); } else { b.disabled = false; message(raison(r)); }
            });
          };
        });
      });
    }
    $('#c-chercher').onclick = chercher;
    $('#c-q').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); chercher(); } };
    $('#c-lire-lien').onclick = function () {
      var f = $('#c-form'), l = f.lien.value.trim(); if (!lienSur(l)) { message(raison({ reason: 'lien' })); return; }
      message('Je regarde le lien…');
      appel('titre?lien=' + encodeURIComponent(l)).then(function (r) {
        if (!r.ok) { message(raison(r)); return; }
        if (r.titre && !f.titre.value) f.titre.value = r.titre; if (r.artiste && !f.artiste.value) f.artiste.value = r.artiste;
        if (r.deezer) f.deezer.value = r.deezer; if (r.image) f.image.value = r.image;
        message('Titre trouvé. Touchez « Enregistrer ».');
      });
    };
    var ouvrirSpotify = $('#c-spotify');
    ouvrirSpotify.onclick = function () { var f = $('#c-form'); ouvrirSpotify.href = spotify(($('#c-q').value || f.titre.value + ' ' + f.artiste.value).trim()); };
  }
  function formContact() {
    form('Nouveau contact', '<label>Prénom et nom<input name="nom" maxlength="120" required></label><label>Téléphone<input name="tel" type="tel" inputmode="tel" required></label>' +
      '<label>Note (facultatif)<input name="texte" maxlength="200" placeholder="Médecin, voisine…"></label>',
      function (f) { return appel('ajouter', { type: 'contact', nom: f.nom.value, tel: f.tel.value, texte: f.texte.value }); }, 'contact');
    /* Prendre un contact du téléphone : sélecteur du téléphone s'il existe (Android), sinon fiche .vcf (iPhone : Contacts › Partager le contact › Enregistrer dans Fichiers). */
    var f0 = $('#c-form'), aide = document.createElement('div');
    var picker = !!(navigator.contacts && navigator.contacts.select);
    aide.innerHTML = (picker ? '<button class="btn doux" type="button" id="c-tel-picker">📱 Prendre dans mes contacts</button>' : '') +
      '<label class="btn doux" id="c-tel-vcf-l">📇 Choisir une fiche contact<input type="file" id="c-tel-vcf" accept=".vcf,text/vcard,text/x-vcard" hidden></label>';
    f0.insertBefore(aide, f0.firstChild);
    function remplir(nom, tel) {
      if (nom) f0.nom.value = String(nom).slice(0, 120);
      if (tel) f0.tel.value = String(tel).slice(0, 40);
      message(nom || tel ? 'Contact repris. Vérifiez puis touchez « Enregistrer ».' : 'Aucun nom ni numéro dans ce contact.');
    }
    if (picker) $('#c-tel-picker').onclick = function () {
      navigator.contacts.select(['name', 'tel'], { multiple: false }).then(function (l) {
        var c = l && l[0]; if (!c) return;
        remplir((c.name || [])[0], (c.tel || [])[0]);
      }).catch(function () { message('Le téléphone n’a pas donné de contact.'); });
    };
    $('#c-tel-vcf').onchange = function () {
      var fi = this.files && this.files[0]; if (!fi) return;
      if (fi.size > 200000) { message('Ce fichier est trop gros pour une fiche contact.'); return; }
      fi.text().then(function (t) { var c = lireVcard(t); remplir(c.nom, c.tel); }).catch(function () { message('Cette fiche ne se lit pas.'); });
    };
  }
  /* Lit le premier contact d'une fiche vCard : nom (FN, sinon N) et premier téléphone (portable d'abord). */
  function lireVcard(t) {
    var lignes = String(t || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/), nom = '', n = '', tels = [];
    for (var i = 0; i < lignes.length; i++) {
      var l = lignes[i], p = l.indexOf(':'); if (p < 0) continue;
      var cle = l.slice(0, p).toUpperCase().replace(/^ITEM\d+\./, ''), val = l.slice(p + 1).trim();
      if (/^END:VCARD/i.test(l) && (nom || n || tels.length)) break;
      if (/^FN(;|$)/.test(cle)) nom = val.replace(/\\,/g, ',').replace(/\\;/g, ';');
      else if (/^N(;|$)/.test(cle)) { var m = val.split(';'); n = [m[1], m[0]].filter(Boolean).join(' '); }
      else if (/^TEL(;|$)/.test(cle)) { var v = val.replace(/^tel:/i, '').replace(/[^\d+ ().-]/g, '').trim(); if (v) tels[/CELL|MOBILE|IPHONE/.test(cle) ? 'unshift' : 'push'](v); }
    }
    return { nom: (nom || n).trim(), tel: tels[0] || '' };
  }
  function formDoc(items) {
    var ds = {}; (items || []).forEach(function (x) { ds[x.dossier || 'Divers'] = 1; });
    var choix = Object.keys(ds).sort().map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('');
    form('Ajouter un document', '<label>Photo ou PDF<input type="file" name="f" accept="image/*,application/pdf" required></label><label>Titre<input name="titre" maxlength="120"></label>' +
      '<label>Dossier<input name="dossier" maxlength="60" list="c-dossiers" placeholder="Divers"></label><datalist id="c-dossiers">' + choix + '</datalist>',
      function (f) {
        var fic = f.f.files[0]; if (!fic) return Promise.resolve({ ok: false, reason: 'vide' });
        if (fic.size > 8 * 1024 * 1024) return Promise.resolve({ ok: false, reason: 'trop_gros' });
        return envoyer(fic, 'doc', f.titre.value || fic.name.replace(/\.[^.]+$/, ''), f.dossier.value);
      }, 'doc');
  }
  function formVocal() {
    var rec = null, morceaux = [], son = null;
    form('Nouveau vocal', '<button class="btn gros" type="button" id="c-micro">🎙️ Commencer</button><div id="c-ecoute"></div><label>Titre<input name="titre" maxlength="120" placeholder="Vocal"></label>',
      function (f) { if (!son) return Promise.resolve({ ok: false, reason: 'vide' }); return envoyer(son, 'vocal', f.titre.value || 'Vocal', ''); }, 'vocal');
    var bouton = $('#c-micro');
    if (!navigator.mediaDevices || !window.MediaRecorder) { bouton.disabled = true; message('Ce téléphone ne permet pas d’enregistrer ici.'); return; }
    bouton.onclick = function () {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (flux) {
        morceaux = []; son = null;
        rec = new MediaRecorder(flux);
        rec.ondataavailable = function (e) { if (e.data && e.data.size) morceaux.push(e.data); };
        rec.onstop = function () {
          flux.getTracks().forEach(function (t) { t.stop(); });
          son = new Blob(morceaux, { type: (rec.mimeType || 'audio/webm').split(';')[0] });
          $('#c-ecoute').innerHTML = '<audio controls></audio>'; $('#c-ecoute audio').src = URL.createObjectURL(son);
          bouton.textContent = '🎙️ Recommencer'; message('Écoutez, puis touchez Enregistrer.');
        };
        rec.start(); bouton.textContent = '⏹️ Arrêter'; message('J’enregistre…');
        setTimeout(function () { if (rec && rec.state === 'recording') rec.stop(); }, 5 * 60 * 1000);
      }).catch(function () { message('Le micro n’est pas autorisé. Autorisez-le dans les réglages du téléphone.'); });
    };
  }

  /* Kevin et les membres, avec le numéro de leur compte (pour « Appeler » et pour remplir les réglages tout seuls) */
  /* ---------- messages directs entre les membres (seules les deux personnes du message le voient) ---------- */
  /* Répondre SOUS le message (Kevin 24.12 : « il faut qu'elle puisse répondre après une question »). La réponse commence par un court rappel de la question,
     pour que Kevin sache à laquelle elle répond. */
  function rappel(t) { var l = String(t || '').replace(/\s+/g, ' ').trim().match(/[^.!?…]*\?/) || [String(t || '')]; var q = l[0].replace(/\s+/g, ' ').trim(); return '↩️ « ' + (q.length > 110 ? q.slice(0, 109).trim() + '…' : q) + ' »'; }
  function avecRappel(t, rep) { var tout = rappel(t) + '\n' + rep; return tout.length > 1000 ? rep : tout; }
  function messages(silencieux, seul) {
    ETAT.ecran = 'message'; ETAT.recharger = function (s) { if (ETAT.ecran === 'message') messages(s, true); };
    if (!silencieux) cadre(NOMS.message, '<p>Un instant…</p>');
    Promise.all([appel('liste?type=message'), famille()]).then(function (t) {
      var r = t[0], f = t[1];
      if (ETAT.ecran !== 'message') return;
      if (silencieux && document.querySelector('[data-saisie]')) return;
      if (seul && document.querySelector('textarea:focus')) return;   /* elle vient de toucher la case : on ne ferme pas son clavier */
      if (!r || !r.ok) { cadre(NOMS.message, ''); message(raison(r)); return; }
      var gens = f && f.ok ? f.personnes.filter(function (p) { return !p.moi; }) : [];
      var nonLu = {}; r.items.forEach(function (x) { if (x.pourMoi && !x.lu) nonLu[x.de] = (nonLu[x.de] || 0) + 1; });
      if (!gens.some(function (p) { return p.nom === ETAT.pour; })) ETAT.pour = (gens.filter(function (p) { return nonLu[p.nom]; })[0] || gens[0] || {}).nom || '';
      var avec = ETAT.pour;
      var fil = r.items.filter(function (x) { return x.mien ? x.pour === avec : x.de === avec; }).reverse();
      var choix = '<div class="c-puces">' + gens.map(function (p) { return '<button class="c-puce' + (p.nom === avec ? ' choisie' : '') + '" data-avec="' + esc(p.nom) + '">' + esc(p.nom) + (nonLu[p.nom] ? ' <span class="c-pastille">' + nonLu[p.nom] + '</span>' : '') + '</button>'; }).join('') + '</div>';
      var bulles = fil.length ? fil.map(function (x, i) {
        var question = !x.mien && String(x.texte || '').indexOf('?') >= 0;
        var repondu = question && fil.slice(i + 1).some(function (y) { return y.mien && String(y.texte || '').indexOf(rappel(x.texte)) === 0; });
        var rep = x.mien ? '' : '<div class="c-rep"><button class="btn gros" data-m="repondre" data-id="' + x.id + '">✍️ Répondre</button>' +
          (question && !repondu ? '<button class="btn" data-m="saispas" data-id="' + x.id + '">🤷 Je ne sais pas</button>' : '') + '</div>';
        return '<div class="c-bulle ' + (x.mien ? 'moi' : 'eux') + '"><p class="c-texte">' + esc(x.texte || '') + '</p><p class="petit">' + esc(quand(x.cree, true)) + (x.mien ? (x.lu ? ' · lu ✓✓' : ' · envoyé ✓') : '') + '</p>' +
          '<div class="c-mini"><button class="btn doux" data-m="lire" data-id="' + x.id + '" aria-label="Écouter">🔊</button><button class="btn doux" data-m="retirer" data-id="' + x.id + '" aria-label="Retirer">🗑️</button></div>' + rep + '</div>';
      }).join('') : '<p class="petit c-vide">Pas encore de message avec ' + esc(avec || 'votre famille') + '. Écrivez le premier !</p>';
      cadre(NOMS.message, (gens.length ? choix : '<p class="petit">Personne d’autre dans la famille pour l’instant.</p>') + '<div id="c-fil" class="c-fil">' + bulles + '</div>' +
        (avec ? '<form id="c-ecrire" class="c-ecrire"><p id="c-cite" class="petit c-cite" hidden></p><label>Message pour ' + esc(avec) + '<textarea name="texte" rows="3" maxlength="1000" placeholder="Bonjour…"></textarea></label><button class="btn gros" type="submit">💌 Envoyer à ' + esc(avec) + '</button></form>' : ''));
      var fe = $('#c-ecrire'), zone = fe && fe.texte, cite = null;
      function partir(t, b) {
        message('Envoi…');
        appel('ajouter', { type: 'message', pour: avec, texte: t }).then(function (a) { if (a && a.ok) { fe.removeAttribute('data-saisie'); message('Envoyé ✓'); messages(true); } else { b.disabled = false; message(raison(a)); } });
      }
      var parId = {}; r.items.forEach(function (x) { parId[x.id] = x; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-avec]'), function (b) { b.onclick = function () { ETAT.pour = b.getAttribute('data-avec'); messages(true); }; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (b) {
        b.onclick = function () {
          var x = parId[b.getAttribute('data-id')]; if (!x) return;
          if (b.getAttribute('data-m') === 'lire') { X.parler((x.mien ? 'Vous avez écrit : ' : x.de + ' vous a écrit : ') + (x.texte || '')); return; }
          if (b.getAttribute('data-m') === 'repondre') {
            cite = x; var c = $('#c-cite'); c.textContent = rappel(x.texte); c.hidden = false;
            zone.focus(); fe.scrollIntoView({ block: 'center' }); return;
          }
          if (b.getAttribute('data-m') === 'saispas') { b.disabled = true; partir(avecRappel(x.texte, 'Je ne sais pas.'), b); return; }
          if (!confirm('Retirer ce message ?')) return;
          appel('retirer', { id: x.id }).then(function (a) { if (a.ok) messages(true); else message(raison(a)); });
        };
      });
      if (zone) { zone.oninput = function () { if (zone.value) fe.setAttribute('data-saisie', '1'); else fe.removeAttribute('data-saisie'); }; }
      if (fe) fe.onsubmit = function (e) {
        e.preventDefault(); var b = fe.querySelector('[type=submit]'), t = zone.value.trim(); if (!t) { message(raison({ reason: 'vide' })); return; }
        b.disabled = true; partir(cite ? avecRappel(cite.texte, t) : t, b);
      };
      var z = $('#c-fil'); if (z) z.scrollTop = z.scrollHeight;
      /* ce qui m'était adressé est maintenant lu (l'auteur verra « lu ✓✓ ») ; les messages lus à voix haute s'ils sont nouveaux */
      var neufs = fil.filter(function (x) { return x.pourMoi && !x.lu; });
      if (neufs.length) X.parler(neufs.map(function (x) { return x.de + ' vous a écrit : ' + (x.texte || ''); }).join('. '));
      neufs.forEach(function (x) { appel('lu', { id: x.id }); });
      suivre(ETAT.recharger);
    });
  }

  /* ---------- diaporama d'un album photos, avec la musique choisie pour cet album ---------- */
  function diaporama(dossier, items) {
    var photos = (items || []).filter(function (x) { return (x.dossier || 'Divers') === dossier && /^image\//.test(x.mime || ''); });
    if (!photos.length) return;
    message('Je prépare le diaporama…');
    var fini = false, i = 0, urls = [], minuteur = 0;
    Promise.all([Promise.all(photos.map(function (x) { return fichier(x.id).then(function (b) { return URL.createObjectURL(b); }).catch(function () { return ''; }); })), appel('liste?type=musique')]).then(function (t) {
      urls = t[0].filter(Boolean); message('');
      if (!urls.length) { message('Ces photos ne s’ouvrent pas.'); return; }
      var mus = t[1] && t[1].ok ? t[1].items.filter(function (x) { return x.album === dossier && lecteurSrc(x); }) : [];
      var d = plein('<img alt="" class="c-diapo" id="c-diapo-img" src="' + urls[0] + '"><p class="grand c-diapo-titre">' + esc(dossier) + '</p>' +
        '<div class="c-diapo-boutons"><button class="btn doux" id="c-diapo-av" aria-label="Photo d’avant">◀</button><button class="btn doux" id="c-diapo-pause">⏸ Pause</button><button class="btn doux" id="c-diapo-ap" aria-label="Photo suivante">▶</button></div>' +
        (mus.length ? '<div class="c-diapo-son">' + lecteur(mus[0]) + '</div>' : '<p class="petit">Pour de la musique ici : dans « Musique », choisissez cet album.</p>'));
      var img = d.querySelector('#c-diapo-img');
      function montrer(k) { i = (k + urls.length) % urls.length; img.classList.remove('entre'); void img.offsetWidth; img.src = urls[i]; img.classList.add('entre'); }
      function lancer() { clearInterval(minuteur); minuteur = setInterval(function () { if (fini || !document.body.contains(d)) { clearInterval(minuteur); urls.forEach(function (u) { URL.revokeObjectURL(u); }); return; } montrer(i + 1); }, 7000); }
      d.querySelector('#c-diapo-av').onclick = function () { montrer(i - 1); lancer(); };
      d.querySelector('#c-diapo-ap').onclick = function () { montrer(i + 1); lancer(); };
      d.querySelector('#c-diapo-pause').onclick = function () { if (minuteur) { clearInterval(minuteur); minuteur = 0; this.textContent = '▶ Reprendre'; } else { lancer(); this.textContent = '⏸ Pause'; } };
      d.querySelector('.fermer').addEventListener('click', function () { fini = true; clearInterval(minuteur); });
      lancer();
    });
  }
  function famille() {
    if (!surDomaine()) return Promise.resolve({ ok: false });
    if (ETAT.famille && Date.now() - ETAT.familleQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.famille);
    return moi().then(function (m) {
      if (!m || !m.membre) return { ok: false };
      return appel('famille').then(function (r) { if (r.ok) { ETAT.famille = r; ETAT.familleQuand = Date.now(); } return r; });
    });
  }

  window.MonCarnetCommun = { brancher: function (outils) { X = outils; }, tuile: tuile, ouvrir: ouvrir, liste: liste, ajouter: ajouter, moi: moi, famille: famille, lireVcard: lireVcard, lecteurSrc: lecteurSrc, suivi: suivi, appel: appel };
})();
