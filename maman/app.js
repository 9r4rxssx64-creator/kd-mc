/* Mon Carnet — PWA neutre. Les données personnelles restent sur CET appareil (localStorage). Seul l'espace « En commun » (commun.js)
 * parle au domaine, et seulement pour un membre que le domaine reconnaît. */
(function () {
  'use strict';
  var CLE = 'moncarnet.v1';
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var PROVERBES = [['Qui sème le vent', 'récolte la tempête'], ['Petit à petit', "l'oiseau fait son nid"], ['Après la pluie', 'le beau temps'], ['Pierre qui roule', "n'amasse pas mousse"], ["L'habit ne fait pas", 'le moine'], ['Chat échaudé', "craint l'eau froide"], ['Tout vient à point', 'à qui sait attendre'], ["À chaque jour", 'suffit sa peine'], ['Rien ne sert de courir', "il faut partir à point"], ['Qui va à la chasse', 'perd sa place'], ['Les petits ruisseaux', 'font les grandes rivières'], ["Un tiens vaut mieux", "que deux tu l'auras"]];
  var GESTES = [['Se réveiller', 'Se lever', 'Se laver', 'S’habiller', 'Prendre le café'], ['Mettre l’eau à chauffer', 'Poser une tasse', 'Verser l’eau', 'Boire le café'], ['Ouvrir le robinet', 'Se mouiller les mains', 'Prendre le savon', 'Se rincer', 'Se sécher'], ['Sortir le pain', 'Couper une tranche', 'Mettre du beurre', 'Manger']];
  var SYMBOLES = ['🍎', '🌻', '🐟', '🚲', '☕', '🎈', '🏠', '🍰', '⭐', '🐦'];
  var DOMAINES = { personnes: 'Les visages', langage: 'Les mots', reperes: 'Les repères', gestes: 'Les gestes', attention: 'L’attention' };

  function charger() { try { var d = JSON.parse(localStorage.getItem(CLE)); if (d) return d; } catch (e) {} return { prenom: '', contact: { nom: '', tel: '' }, aidant: '', photos: [], rappels: [], rdv: [], musiques: [], niveaux: {}, journal: [], jours: [] }; }
  var D = charger(); D.rdv = D.rdv || []; D.musiques = D.musiques || [];
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { alert('Plus de place sur le téléphone : enlevez quelques photos.'); } }
  function $(s) { return document.querySelector(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function alea(n) { return Math.floor(Math.random() * n); }
  function melange(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = alea(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function moment() { var h = new Date().getHours(); return h < 12 ? 'Ce matin' : h < 18 ? 'Cet après-midi' : 'Ce soir'; }
  function parler(t) { try { if (!window.speechSynthesis) return; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {} }

  /* ---------- niveaux (par domaine, 1 à 5) : on commence au niveau 4, la personne a toute sa tête ---------- */
  var NIV_DEPART = 4;
  function niv(dom) { var n = D.niveaux[dom]; if (!n) n = D.niveaux[dom] = { n: NIV_DEPART, s: 0, e: 0 }; return n; }
  function noter(dom, ok) {
    var n = niv(dom);
    if (ok) { n.s++; n.e = 0; if (n.s >= 3 && n.n < 5) { n.n++; n.s = 0; } } else { n.e++; n.s = 0; if (n.e >= 2 && n.n > 1) { n.n--; n.e = 0; } }
    D.journal.push({ d: aujourdhui(), dom: dom, ok: ok ? 1 : 0, n: n.n }); if (D.journal.length > 400) D.journal = D.journal.slice(-400);
    sauver();
    /* le suivi silencieux de Kevin (16.12) : la réponse et le niveau, jamais montrés à elle */
    if (window.MonCarnetCommun && window.MonCarnetCommun.suivi) window.MonCarnetCommun.suivi({ k: 'rep', jeu: String(dom).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24), ok: ok ? 1 : 0, niv: n.n });
  }


  /* ---------- import d'un agenda (.ics) et de contacts (.vcf) : fichiers lus sur l'appareil, rien n'est envoyé ---------- */
  function pad2(n) { return ('0' + n).slice(-2); }
  function jourDe(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  /* Un agenda Google / Samsung répète ses rendez-vous (RRULE) : on les déplie sur 6 mois, sans les dates retirées (EXDATE). */
  function lireIcs(txt, depuis) {
    var out = [], bloc = String(txt).replace(/\r?\n[ \t]/g, '').split(/BEGIN:VEVENT/).slice(1);
    var debut = depuis ? new Date(depuis) : new Date(); debut.setHours(0, 0, 0, 0);
    var fin = new Date(debut.getTime() + 183 * 864e5);
    bloc.forEach(function (b) {
      var m = /DTSTART[^:\n]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(b), t = /SUMMARY[^:\n]*:(.*)/.exec(b);
      if (!m || !t || /STATUS:CANCELLED/i.test(b)) return;
      var zulu = /DTSTART[^:\n]*:\d{8}T\d{6}Z/.test(b), h = m[4] != null;
      var d0 = zulu ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0))) : new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
      var titre = t[1].replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ').trim().slice(0, 120);
      var retires = {}; (b.match(/EXDATE[^:\n]*:[^\n]*/g) || []).forEach(function (l) { (l.split(':')[1] || '').split(',').forEach(function (x) { var e = /(\d{4})(\d{2})(\d{2})/.exec(x); if (e) retires[e[1] + '-' + e[2] + '-' + e[3]] = 1; }); });
      function ajouter(d) { var j = jourDe(d); if (retires[j]) return; out.push({ d: j, h: h ? pad2(d.getHours()) + ':' + pad2(d.getMinutes()) : '', t: titre }); }
      var r = /RRULE:([^\n]*)/.exec(b);
      if (!r) { ajouter(d0); return; }
      var p = {}; r[1].split(';').forEach(function (x) { var k = x.split('='); p[k[0]] = k[1]; });
      var pas = Math.max(1, +p.INTERVAL || 1), max = +p.COUNT || 400, jusque = fin;
      if (p.UNTIL) { var u = /(\d{4})(\d{2})(\d{2})/.exec(p.UNTIL); if (u) { var ud = new Date(+u[1], +u[2] - 1, +u[3], 23, 59); if (ud < jusque) jusque = ud; } }
      var JS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }, n = 0, d = new Date(d0.getTime()), garde = 0;
      var jours = (p.BYDAY || '').split(',').map(function (x) { return JS[x.slice(-2)]; }).filter(function (x) { return x != null; });
      if (p.FREQ === 'WEEKLY' && !jours.length) jours = [d0.getDay()];
      while (d <= jusque && n < max && garde++ < 5000) {
        if (p.FREQ === 'DAILY') { n++; if (d >= debut) ajouter(d); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + pas, d.getHours(), d.getMinutes()); }
        else if (p.FREQ === 'WEEKLY') {
          var lundi = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay(), d.getHours(), d.getMinutes());
          jours.slice().sort().forEach(function (jw) { var x = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + jw, lundi.getHours(), lundi.getMinutes()); if (x >= d0 && x <= jusque && n < max) { n++; if (x >= debut) ajouter(x); } });
          d = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 7 * pas, lundi.getHours(), lundi.getMinutes());
        }
        else if (p.FREQ === 'MONTHLY') { n++; if (d >= debut) ajouter(d); d = new Date(d.getFullYear(), d.getMonth() + pas, d0.getDate(), d.getHours(), d.getMinutes()); }
        else if (p.FREQ === 'YEARLY') { n++; if (d >= debut) ajouter(d); d = new Date(d.getFullYear() + pas, d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()); }
        else { ajouter(d0); break; }
      }
    });
    out.sort(function (a, b) { return (a.d + a.h) < (b.d + b.h) ? -1 : 1; });
    return out.slice(0, 400);
  }
  function lireVcf(txt) {
    var out = [];
    txt.replace(/\r?\n[ \t]/g, '').split(/BEGIN:VCARD/).slice(1).forEach(function (b) {
      var fn = /\nFN[^:\n]*:(.*)/.exec('\n' + b), tel = /\nTEL[^:\n]*:(.*)/.exec('\n' + b); if (fn) out.push({ nom: fn[1].trim(), tel: tel ? tel[1].trim() : '' });
    });
    return out;
  }
  /* Les proches à appeler : le premier choisi + les favoris. Un seul numéro par personne. */
  function proches() {
    var l = [], vus = {};
    [D.contact].concat(D.favoris || []).forEach(function (c) {
      var tel = c && String(c.tel || '').replace(/[^0-9+]/g, ''); if (!tel || vus[tel]) return; vus[tel] = 1; l.push({ nom: String(c.nom || '').trim() || 'mon proche', tel: tel });
    });
    return l.slice(0, 8);
  }
  function boutonsProches() {
    return proches().map(function (c) {
      return '<div class="ligne proche"><a class="btn appeler" href="tel:' + esc(c.tel) + '" style="text-decoration:none">📞 Appeler ' + esc(c.nom) + '</a>' +
        '<a class="btn doux" href="sms:' + esc(c.tel) + '" style="text-decoration:none" aria-label="Écrire à ' + esc(c.nom) + '">💬 Écrire</a></div>';
    }).join('');
  }
  var invite = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; if ($('#inst')) $('#inst').hidden = false; });
  function dejaInstallee() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  function carteInstall() {
    if (dejaInstallee() || D.instFait || D.instPlusTard === aujourdhui()) return '';
    return '<div class="carte" id="inst"><b>📲 Mettre Mon Carnet sur votre écran</b><br>Il s’ouvrira d’un seul toucher, comme les autres applications.' +
      '<button class="btn" id="instb">Mettre sur mon écran</button><div id="instd" hidden></div><button class="btn doux" id="instp">Plus tard</button></div>';
  }
  function finInstall(fait) { if (fait) D.instFait = 1; else D.instPlusTard = aujourdhui(); sauver(); var c = $('#inst'); if (c) c.remove(); if (window.MonCarnetSeule) window.MonCarnetSeule.tuile(); }
  window.addEventListener('appinstalled', function () { finInstall(true); });
  function brancherInstall() {
    var b = $('#instb'); if (!b) return;
    $('#instp').onclick = function () { finInstall(false); };
    b.onclick = function () {
      if (invite) { invite.prompt(); invite.userChoice.then(function (r) { invite = null; if (r && r.outcome === 'accepted') finInstall(true); }); return; }
      var d = $('#instd'); d.hidden = false;
      d.innerHTML = (/SamsungBrowser/.test(navigator.userAgent) ? '<ol><li>Touchez les <b>trois traits ☰</b> en bas à droite.</li><li>Touchez <b>« Ajouter la page à »</b>.</li><li>Touchez <b>« Écran d’accueil »</b>, puis <b>« Ajouter »</b>.</li></ol>' : '<ol><li>Touchez les <b>trois petits points</b> (ou le bouton <b>≡ menu</b>) en haut ou en bas du navigateur.</li><li>Touchez <b>« Ajouter à l’écran d’accueil »</b> (ou « Installer l’application »).</li><li>Touchez <b>« Ajouter »</b>. L’icône apparaît sur votre écran.</li></ol>') + '<button class="btn" id="instf">✅ C’est fait</button>';
      $('#instf').onclick = function () { finInstall(true); };
    };
  }
  function rdvAVenir() { var t = aujourdhui(); var vus = {}; return D.rdv.concat(D.rdvAgenda || []).filter(function (r) { var k = r.d + r.h + r.t; if (r.d < t || vus[k]) return false; vus[k] = 1; return true; }).sort(function (a, b) { return (a.d + a.h) < (b.d + b.h) ? -1 : 1; }); }
  function libelleJour(j) { var p = j.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return j === aujourdhui() ? 'Aujourd’hui' : JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function agenda() {
    var l = rdvAVenir();
    vue('<h1>Mes rendez-vous</h1>' + (l.length ? l.slice(0, 12).map(function (r) { return '<div class="carte"><b>' + esc(libelleJour(r.d)) + (r.h ? ' à ' + esc(r.h) : '') + '</b><br>' + esc(r.t) + '</div>'; }).join('') : '<div class="carte">Aucun rendez-vous prévu.</div>') + '<button class="btn" id="r">Retour</button>');
    $('#r').onclick = accueil;
  }
  function musique() {
    var C = window.MonCarnetCommun;   /* membre de la famille : la musique partagée (chercher, écouter ici, listes) */
    if (C && C.moi) { C.moi().then(function (r) { if (r && r.membre) C.liste('musique'); else musiqueIci(); }); return; }
    musiqueIci();
  }
  function musiqueIci() {
    var l = D.musiques.filter(function (m) { return /^https?:\/\//i.test(m.url); });
    vue('<h1>Ma musique</h1>' + (l.length ? l.map(function (m) { return '<a class="btn" target="_blank" rel="noopener" href="' + esc(m.url) + '" style="text-decoration:none">▶ ' + esc(m.titre) + '</a>'; }).join('') : '<div class="carte">Pas encore de musique. Votre proche peut en ajouter.</div>') + '<button class="btn" id="r">Retour</button>');
    $('#r').onclick = accueil;
  }

  /* ---------- bouger un peu, assis : des gestes doux, lus à voix haute, un minuteur par geste ---------- */
  var GESTES = [
    { t: 'Les épaules', d: 'Montez les épaules vers les oreilles, puis relâchez doucement. Cinq fois.', s: 25 },
    { t: 'Les bras', d: 'Levez un bras vers le ciel, puis l’autre. Comme pour cueillir une pomme.', s: 30 },
    { t: 'Les mains', d: 'Ouvrez grand les mains, puis fermez les poings. Dix fois, tranquillement.', s: 20 },
    { t: 'La tête', d: 'Tournez doucement la tête à droite, puis à gauche. Sans forcer.', s: 20 },
    { t: 'Les jambes', d: 'Tendez une jambe devant vous, puis reposez-la. Puis l’autre jambe.', s: 30 },
    { t: 'Les pieds', d: 'Pointes des pieds en l’air, puis talons en l’air. Comme une marche sur place.', s: 25 },
    { t: 'Respirer', d: 'Inspirez par le nez en gonflant le ventre, soufflez doucement par la bouche.', s: 30 }
  ];
  function bouger(i) {
    i = i || 0; clearInterval(bouger.m); if (!i) bouger.debut = Date.now();
    function sortie() { clearInterval(bouger.m); J.apresJeu('bouger', bouger.debut || Date.now(), accueil); }
    if (i >= GESTES.length) { if (D.jours.indexOf(aujourdhui()) < 0) { D.jours.push(aujourdhui()); sauver(); } vue('<h1>Bravo !</h1><div class="bravo">🎉 Tous les gestes sont faits.</div><p class="q">Buvez un verre d’eau.</p><button class="btn gros" id="r">Retour</button>'); parler('Bravo ! Tous les gestes sont faits. Pensez à boire un verre d’eau.'); $('#r').onclick = sortie; return; }
    var g = GESTES[i], reste = g.s;
    vue('<div class="haut"><h1>🪑 Bouger un peu</h1><button class="btn doux" id="r">Retour</button></div><p class="petit">Restez bien assise. Si ça tire ou fait mal : on arrête.</p>' +
      '<div class="carte geste"><p class="petit">Geste ' + (i + 1) + ' sur ' + GESTES.length + '</p><h2>' + esc(g.t) + '</h2><p class="q">' + esc(g.d) + '</p><div class="grand-heure" id="chrono">' + reste + '</div><div class="barre"><i id="avance" style="width:0"></i></div></div>' +
      '<button class="btn gros" id="suiv">Geste suivant ▶</button><button class="btn doux" id="redire">🔊 Redire</button>');
    parler(g.t + '. ' + g.d);
    $('#r').onclick = sortie; $('#suiv').onclick = function () { bouger(i + 1); }; $('#redire').onclick = function () { parler(g.d); };
    bouger.m = setInterval(function () {
      var c = document.getElementById('chrono'); if (!c) { clearInterval(bouger.m); return; }
      reste--; c.textContent = Math.max(0, reste); document.getElementById('avance').style.width = Math.round(100 * (g.s - reste) / g.s) + '%';
      if (reste <= 0) { clearInterval(bouger.m); parler('Très bien.'); }
    }, 1000);
  }

  /* ---------- écrans ---------- */
  var app = document.getElementById('app'), tempsRappel = null;
  function vue(html) { app.innerHTML = html; window.scrollTo(0, 0); }

  function prochainRappel() {
    var maintenant = new Date(), hm = ('0' + maintenant.getHours()).slice(-2) + ':' + ('0' + maintenant.getMinutes()).slice(-2);
    var liste = D.rappels.slice().sort(function (a, b) { return a.heure < b.heure ? -1 : 1; });
    return liste.filter(function (r) { return r.heure >= hm; })[0] || null;
  }
  var J = null; // les jeux (jeux.js), branchés plus bas
  function serieJours() { // jours de suite où elle a joué (exercice du jour, gestes ou un jeu), jusqu'à aujourd'hui ou hier
    var vus = {}; D.jours.forEach(function (j) { vus[j] = 1; }); D.journal.forEach(function (e) { vus[e.d] = 1; });
    var d = new Date(), n = 0; function cle(x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
    if (!vus[cle(d)]) d.setDate(d.getDate() - 1);
    while (vus[cle(d)] && n < 400) { n++; d.setDate(d.getDate() - 1); }
    return { n: n, aujourdhui: !!vus[aujourdhui()], parties: D.journal.filter(function (e) { return e.d === aujourdhui(); }).length };
  }
  function serieHtml() {
    var s = serieJours();
    if (s.n >= 2) return '<div class="carte serie">🔥 <b>' + s.n + ' jours de suite</b>' + (s.aujourdhui ? ' — bravo, continuez !' : ' — une partie aujourd’hui pour garder la série ?') + (s.parties ? '<br>⭐ ' + s.parties + ' partie' + (s.parties > 1 ? 's' : '') + ' aujourd’hui' : '') + '</div>';
    if (s.parties) return '<div class="carte serie">⭐ ' + s.parties + ' partie' + (s.parties > 1 ? 's' : '') + ' aujourd’hui. Bravo !</div>';
    return '';
  }
  function accueil() {
    var d = new Date(), fait = D.jours.indexOf(aujourdhui()) >= 0;
    vue('<div class="haut"><h1>' + (d.getHours() < 18 ? '☀️ Bonjour' : '🌙 Bonsoir') + (D.prenom ? ' ' + esc(D.prenom) : '') + '</h1><button class="btn doux" id="aide-btn" aria-label="Réglages">⚙</button></div>' +
      '<button class="btn gros maintenant" id="mnt"><span class="petit-titre">Maintenant</span>' + JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()] + '<br><small>' + moment() + '</small></button>' +
      '<div id="seule-tuile"></div>' + carteInstall() +
      (window.MonCarnetFetes && window.MonCarnetFetes.du(d).length ? '<div class="carte fete-jour" id="fete-jour">🌸 <b>Fête du jour</b> · ' + esc(JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]) + '<br>' + esc(window.MonCarnetFetes.du(d).join(', ')) + '</div>' : '') +
      (rdvAVenir()[0] ? '<div class="carte rappel"><b>Prochain rendez-vous</b> : ' + esc(libelleJour(rdvAVenir()[0].d)) + (rdvAVenir()[0].h ? ' à ' + esc(rdvAVenir()[0].h) : '') + ' — ' + esc(rdvAVenir()[0].t) + '</div>' : '') +
      (prochainRappel() ? '<div class="carte rappel"><b>À ' + esc(prochainRappel().heure) + '</b> : ' + esc(prochainRappel().texte) + '</div>' : '') +
      serieHtml() +
      '<div id="commun-tuile"></div>' +
      (J.preferes().length ? '<h2>⭐ Mes jeux préférés</h2><div class="tuiles deux">' + J.preferes().map(function (f) { return '<button class="tuile fav" id="j-' + esc(f.id) + '" data-fav="' + esc(f.id) + '"><span class="ico">' + f.ico + '</span>' + esc(f.nom) + '</button>'; }).join('') + '</div>' : '') +
      '<button class="btn gros surprise" id="surp">🎲 Un jeu surprise !</button>' +
      '<h2>Tous les jeux</h2><div class="tuiles">' + J.categories().map(function (c) { return '<button class="tuile" data-cat="' + esc(c.id) + '"><span class="ico">' + c.ico + '</span>' + esc(c.nom) + '</button>'; }).join('') + '</div>' +
      (J.estRetire('bouger') ? '' : '<button class="btn bouger" id="bou">🪑 Bouger un peu (assise)</button>') +
      (J.estRetire('seance') ? '' : '<button class="btn" id="go">' + (fait ? 'Encore un petit exercice' : 'Mon exercice du jour') + '</button>') +
      '<button class="btn" id="souv">Mes souvenirs</button>' +
      '<button class="btn" id="qui">Qui est qui</button>' +
      '<button class="btn" id="agd">Mes rendez-vous</button>' +
      '<button class="btn" id="mus">🎵 Ma musique</button>' +
      '<button class="btn" id="arb">🌳 L’exercice de l’arbre</button>' +
      boutonsProches() +
      '<a class="portail" href="https://kd-mc.com/" rel="noopener">kd-mc.com</a>');
    brancherInstall();
    $('#mnt').onclick = J.maintenant; $('#surp').onclick = J.surprise;
    Array.prototype.forEach.call(document.querySelectorAll('[data-fav]'), function (b) { b.onclick = function () { J.ouvrirJeu(b.getAttribute('data-fav')); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cat]'), function (b) { b.onclick = function () { J.ouvrirCategorie(b.getAttribute('data-cat')); }; });
    if ($('#go')) $('#go').onclick = seance; if ($('#bou')) $('#bou').onclick = function () { bouger(0); };
    $('#souv').onclick = function () { souvenirs(0); }; $('#qui').onclick = quiEstQui; $('#agd').onclick = agenda; $('#mus').onclick = musique; $('#aide-btn').onclick = reglages; $('#arb').onclick = function () { J.ouvrirCategorie('famille'); };
    if (window.MonCarnetCommun) window.MonCarnetCommun.tuile(document.getElementById('commun-tuile'));
    if (window.MonCarnetSeule) window.MonCarnetSeule.tuile();
  }

  /* ---------- exercices : chaque fabrique rend {dom, q, choix:[...], bon, photo?} ou un jeu spécial ---------- */
  function fabrique(dom) {
    var n = niv(dom).n;
    if (dom === 'personnes') {
      var ph = D.photos.filter(function (p) { return p.nom; }); if (ph.length < 2) return null;
      var p = ph[alea(ph.length)], k = Math.min(ph.length, n <= 1 ? 2 : n === 2 ? 3 : 4);
      var autres = melange(ph.filter(function (x) { return x !== p; }).map(function (x) { return x.nom; })).filter(function (v, i, a) { return a.indexOf(v) === i && v !== p.nom; }).slice(0, k - 1);
      return { dom: dom, q: 'Qui est-ce ?', photo: p.data, choix: melange(autres.concat([p.nom])), bon: p.nom, apres: p.lien ? p.nom + ', ' + p.lien + '.' + (p.legende ? ' ' + p.legende : '') : '' };
    }
    if (dom === 'langage') {
      var pv = PROVERBES[alea(PROVERBES.length)], k2 = n <= 1 ? 2 : n === 2 ? 3 : 4;
      var autres2 = melange(PROVERBES.filter(function (x) { return x !== pv; }).map(function (x) { return x[1]; })).slice(0, k2 - 1);
      return { dom: dom, q: pv[0] + ' …', choix: melange(autres2.concat([pv[1]])), bon: pv[1], apres: pv[0] + ' ' + pv[1] + '.' };
    }
    if (dom === 'reperes') {
      var d = new Date(), qj = n >= 4 && alea(2) ? 'mois' : 'jour', bon = qj === 'jour' ? JOURS[d.getDay()] : MOIS[d.getMonth()], base = qj === 'jour' ? JOURS : MOIS, k3 = n <= 1 ? 2 : n === 2 ? 3 : 4;
      var autres3 = melange(base.filter(function (x) { return x !== bon; })).slice(0, k3 - 1);
      return { dom: dom, q: qj === 'jour' ? 'Quel jour sommes-nous ?' : 'Quel mois sommes-nous ?', rappel: n === 1 ? 'Aujourd’hui : ' + bon : '', choix: melange(autres3.concat([bon])), bon: bon, apres: qj === 'jour' ? 'Nous sommes ' + bon + '.' : 'Nous sommes en ' + bon + '.' };
    }
    if (dom === 'gestes') { var g = GESTES[alea(GESTES.length)], m = n <= 2 ? 3 : n <= 4 ? 4 : 5; return { dom: dom, jeu: 'ordre', q: 'Dans quel ordre ?', etapes: g.slice(0, Math.min(m, g.length)) }; }
    if (dom === 'attention') { var pr = n <= 1 ? 3 : n === 2 ? 4 : n === 3 ? 6 : 8; return { dom: dom, jeu: 'paires', q: 'Retrouvez les paires', paires: pr }; }
    return null;
  }

  var etat = null;
  function finSeance() { J.apresJeu('seance', etat && etat.debut || Date.now(), accueil); }
  function seance() {
    var doms = melange(Object.keys(DOMAINES)).filter(function (d) { return fabrique(d); }).slice(0, 3);
    if (!doms.length) { vue('<h1>Un peu de patience</h1><div class="carte">Ajoutez d’abord quelques photos avec leur prénom dans les réglages.</div><button class="btn" id="ret">Retour</button>'); $('#ret').onclick = accueil; return; }
    etat = { doms: doms, i: 0, ok: 0, debut: Date.now() }; suivant();
  }
  function suivant() {
    if (etat.i >= etat.doms.length) { if (D.jours.indexOf(aujourdhui()) < 0) { D.jours.push(aujourdhui()); D.jours = D.jours.slice(-120); sauver(); } vue('<h1>Bravo !</h1><div class="bravo">C’est fini pour aujourd’hui.<br>Vous avez bien travaillé.</div><button class="btn gros" id="ok">Revenir à l’accueil</button>'); parler('Séance terminée.'); $('#ok').onclick = finSeance; return; }
    var ex = fabrique(etat.doms[etat.i]); if (!ex) { etat.i++; return suivant(); }
    if (ex.jeu === 'ordre') return jeuOrdre(ex);
    if (ex.jeu === 'paires') return jeuPaires(ex);
    question(ex, 0);
  }
  function question(ex, essai) {
    var barre = '<div class="barre"><i style="width:' + Math.round(100 * etat.i / etat.doms.length) + '%"></i></div>';
    vue(barre + '<div class="q">' + esc(ex.q) + '</div>' + (ex.photo ? '<img class="photo" alt="" src="' + ex.photo + '">' : '') + (ex.rappel ? '<div class="aide">' + esc(ex.rappel) + '</div>' : '') + '<div id="zone"></div><button class="btn doux" id="lire">🔊 Écouter</button><button class="btn doux" id="stop">Arrêter pour aujourd’hui</button>');
    var zone = $('#zone'); ex.choix.forEach(function (c) { var b = document.createElement('button'); b.className = 'btn'; b.textContent = c; b.onclick = function () { repondre(ex, c, essai, b); }; zone.appendChild(b); });
    $('#lire').onclick = function () { parler(ex.q + ' ' + ex.choix.join(', ou ')); }; $('#stop').onclick = finSeance;
  }
  function repondre(ex, c, essai, bouton) {
    if (c === ex.bon) { if (essai === 0) etat.ok++; noter(ex.dom, essai === 0); vue('<div class="bravo">Oui, c’est bien ça.</div>' + (ex.apres ? '<div class="q">' + esc(ex.apres) + '</div>' : '') + '<button class="btn gros" id="s">Continuer</button>'); parler('Oui, c’est bien ça. ' + (ex.apres || '')); $('#s').onclick = function () { etat.i++; suivant(); }; return; }
    if (essai === 0) { ex.choix = ex.choix.filter(function (x) { return x !== c; }); question(ex, 1); var z = document.createElement('div'); z.className = 'aide'; z.textContent = 'Essayons encore ensemble.'; $('#zone').parentNode.insertBefore(z, $('#zone')); return; }
    noter(ex.dom, false); vue('<div class="q">La réponse est :</div><div class="bravo">' + esc(ex.bon) + '</div>' + (ex.apres ? '<div class="q">' + esc(ex.apres) + '</div>' : '') + '<button class="btn gros" id="s">Continuer</button>'); parler('La réponse est ' + ex.bon + '. ' + (ex.apres || '')); $('#s').onclick = function () { etat.i++; suivant(); };
  }
  function jeuOrdre(ex) {
    var attendu = ex.etapes, ordre = melange(attendu), choisis = [], rates = 0;
    function dessiner() {
      vue('<div class="barre"><i style="width:' + Math.round(100 * etat.i / etat.doms.length) + '%"></i></div><div class="q">' + esc(ex.q) + '</div><div class="carte">' + (choisis.length ? choisis.map(function (c, i) { return (i + 1) + '. ' + esc(c); }).join('<br>') : 'Touchez dans l’ordre.') + '</div><div id="zone"></div><button class="btn doux" id="stop">Arrêter pour aujourd’hui</button>');
      ordre.filter(function (o) { return choisis.indexOf(o) < 0; }).forEach(function (o) { var b = document.createElement('button'); b.className = 'btn'; b.textContent = o; b.onclick = function () { if (o === attendu[choisis.length]) { choisis.push(o); if (choisis.length === attendu.length) fini(); else dessiner(); } else { rates++; dessiner(); var a = document.createElement('div'); a.className = 'aide'; a.textContent = 'Essayons autre chose. Il y a un indice : ' + (attendu[choisis.length].charAt(0)) + '…'; $('#zone').parentNode.insertBefore(a, $('#zone')); } }; $('#zone').appendChild(b); });
      $('#stop').onclick = finSeance;
    }
    function fini() { var ok = rates <= 1; if (ok) etat.ok++; noter(ex.dom, ok); vue('<div class="bravo">Voilà, tout est dans l’ordre.</div><div class="carte">' + attendu.map(function (c, i) { return (i + 1) + '. ' + esc(c); }).join('<br>') + '</div><button class="btn gros" id="s">Continuer</button>'); parler('Voilà, tout est dans l’ordre.'); $('#s').onclick = function () { etat.i++; suivant(); }; }
    dessiner();
  }
  function jeuPaires(ex) {
    var sym = melange(SYMBOLES).slice(0, ex.paires), cartes = melange(sym.concat(sym)), ouvertes = [], trouves = {}, coups = 0, bloque = false;
    function dessiner() {
      vue('<div class="barre"><i style="width:' + Math.round(100 * etat.i / etat.doms.length) + '%"></i></div><div class="q">' + esc(ex.q) + '</div><div class="cartes" id="g"></div><button class="btn doux" id="stop">Arrêter pour aujourd’hui</button>');
      var g = $('#g'); cartes.forEach(function (c, i) { var b = document.createElement('button'); var vis = ouvertes.indexOf(i) >= 0 || trouves[c]; b.className = 'btn carte-jeu' + (trouves[c] ? ' fait' : vis ? ' vue' : ''); b.textContent = vis ? c : '?'; b.setAttribute('aria-label', vis ? c : 'carte cachée'); b.onclick = function () { if (bloque || vis) return; ouvertes.push(i); if (ouvertes.length === 2) { coups++; var a = cartes[ouvertes[0]], bb = cartes[ouvertes[1]]; if (a === bb) { trouves[a] = 1; ouvertes = []; dessiner(); if (Object.keys(trouves).length === ex.paires) setTimeout(fini, 500); } else { bloque = true; dessiner(); setTimeout(function () { ouvertes = []; bloque = false; dessiner(); }, 1400); } } else dessiner(); }; g.appendChild(b); });
      $('#stop').onclick = finSeance;
    }
    function fini() { var ok = coups <= ex.paires * 2; if (ok) etat.ok++; noter(ex.dom, ok); vue('<div class="bravo">Toutes les paires sont trouvées. Bravo !</div><button class="btn gros" id="s">Continuer</button>'); parler('Toutes les paires sont trouvées. Bravo.'); $('#s').onclick = function () { etat.i++; suivant(); }; }
    dessiner();
  }

  /* ---------- souvenirs, qui est qui ---------- */
  function souvenirs(i) {
    var l = D.photos; if (!l.length) { vue('<h1>Mes souvenirs</h1><div class="carte">Il n’y a pas encore de photos. Votre proche peut en ajouter pour vous.</div><button class="btn" id="r">Retour</button>'); $('#r').onclick = accueil; return; }
    i = (i + l.length) % l.length; var p = l[i];
    vue('<h1>Mes souvenirs</h1><img class="photo" alt="" src="' + p.data + '"><div class="q">' + esc(p.nom || '') + (p.lien ? ' — ' + esc(p.lien) : '') + '</div><div class="carte">' + esc(p.legende || '') + '</div><div class="ligne"><button class="btn" id="pr">◀ Avant</button><button class="btn" id="su">Après ▶</button></div><button class="btn doux" id="l">🔊 Écouter</button><button class="btn doux" id="r">Retour</button>');
    $('#pr').onclick = function () { souvenirs(i - 1); }; $('#su').onclick = function () { souvenirs(i + 1); }; $('#r').onclick = accueil; $('#l').onclick = function () { parler((p.nom ? p.nom + (p.lien ? ', ' + p.lien : '') + '. ' : '') + (p.legende || '')); };
  }
  function quiEstQui() {
    var l = D.photos.filter(function (p) { return p.nom; });
    vue('<h1>Qui est qui</h1>' + (l.length ? l.map(function (p) { return '<div class="carte ligne"><img src="' + p.data + '" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:12px;flex:0 0 84px"><div><b>' + esc(p.nom) + '</b><br>' + esc(p.lien || '') + '</div></div>'; }).join('') : '<div class="carte">Pas encore de personnes. Votre proche peut les ajouter.</div>') + '<button class="btn" id="r">Retour</button>');
    $('#r').onclick = accueil;
  }

  /* ---------- réglages (aidant) ---------- */
  function reduire(fichier, cb) {
    var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { var m = 640, r = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.72)); }; im.onerror = function () { alert('Cette image ne peut pas être lue.'); }; im.src = fr.result; }; fr.readAsDataURL(fichier);
  }
  function reglages() {
    vue('<div class="haut"><h1>Réglages</h1><button class="btn doux" id="r">Retour</button></div><div class="notice">Pour la personne qui aide. Tout reste sur ce téléphone.</div>' +
      '<label>Prénom de la personne</label><input id="pn" autocomplete="off" value="' + esc(D.prenom) + '">' +
      '<label>Prénom de la personne qui aide</label><input id="an" autocomplete="off" value="' + esc(D.aidant) + '">' +
      '<label>Proche à appeler : prénom</label><input id="cn" value="' + esc(D.contact.nom) + '">' +
      '<label>Proche à appeler : téléphone</label><input id="ct" inputmode="tel" value="' + esc(D.contact.tel) + '">' +
      '<button class="btn" id="sv">Enregistrer</button>' +
      '<h2>Mes proches à appeler (' + proches().length + ')</h2><div id="lfav"></div>' +
      (navigator.contacts && navigator.contacts.select ? '<button class="btn" id="favp">📱 Choisir dans les contacts du téléphone</button>' : '') +
      '<label class="btn doux" style="text-align:center">📇 Ajouter des fiches contact<input type="file" id="favv" accept=".vcf,text/vcard,text/x-vcard" multiple hidden></label>' +
      '<h2>Photos et personnes (' + D.photos.length + ')</h2><input type="file" id="pf" accept="image/*"><input id="pnom" placeholder="Prénom (ex. Marie)"><input id="plien" placeholder="Lien (ex. ta petite-fille)"><textarea id="pleg" rows="2" placeholder="Un souvenir en une phrase"></textarea><button class="btn" id="pa">Ajouter la photo</button><div id="lp"></div>' +
      '<h2>Rappels du jour (' + D.rappels.length + ')</h2><div class="ligne"><input id="rh" type="time"><input id="rt" placeholder="Ex. Prendre le médicament"></div><button class="btn" id="ra">Ajouter le rappel</button><div id="lr"></div>' +
      '<h2>Rendez-vous (' + D.rdv.length + ')</h2><div class="notice">Dans votre agenda (Google, Apple, Outlook) : exportez le calendrier en fichier .ics, puis reprenez-le ici. Un seul fichier remplace les rendez-vous précédents.</div><input type="file" id="ics" accept=".ics,text/calendar"><div class="ligne"><input id="rd" type="date"><input id="rh2" type="time"></div><input id="rtx" placeholder="Ex. Docteur, coiffeur"><button class="btn" id="rda">Ajouter un rendez-vous</button>' +
      '<h2>Contacts</h2><input type="file" id="vcf" accept=".vcf,text/vcard"><div class="petit">Les noms et numéros du fichier sont gardés sur ce téléphone. Les photos se choisissent plus haut.</div>' +
      '<h2>Musique (' + D.musiques.length + ')</h2><input id="mt" placeholder="Titre (ex. Édith Piaf, La vie en rose)"><input id="mu" placeholder="Lien https:// de la chanson"><button class="btn" id="ma">Ajouter la chanson</button><div id="lm"></div>' +
      '<h2>Prêter ou sauvegarder</h2><button class="btn doux" id="ex">Sauvegarder dans un fichier</button><input type="file" id="im" accept="application/json" style="display:none"><button class="btn doux" id="imb">Reprendre un fichier</button>' +
      '<details class="c-plus" id="gouts"><summary>😍 Ses goûts</summary>' + J.goutsHtml() + '</details>' +
      '<h2>Version ' + esc(VERSION) + '</h2><button class="btn doux" id="maj">🔄 Mettre à jour le carnet</button><p class="petit" id="maj-msg" role="status"></p>' +
      '<h2>Données</h2><button class="btn doux" id="ef">Tout effacer sur ce téléphone</button>');
    $('#r').onclick = accueil;
    $('#maj').onclick = function () {
      $('#maj-msg').textContent = 'Un instant…';
      forcerMaj().then(function (fait) { var m = $('#maj-msg'); if (m && !fait) m.textContent = 'Pas possible pour l’instant. Vérifiez internet, puis réessayez.'; });
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-remettre]'), function (b) { b.onclick = function () { J.retirer(b.getAttribute('data-remettre'), false); reglages(); var g = $('#gouts'); if (g) g.open = true; }; });
    $('#sv').onclick = function () { D.prenom = $('#pn').value.trim(); D.aidant = $('#an').value.trim(); D.contact = { nom: $('#cn').value.trim(), tel: $('#ct').value.trim() }; sauver(); reglages(); };
    $('#pa').onclick = function () { var f = $('#pf').files[0]; if (!f) { alert('Choisissez d’abord une photo.'); return; } reduire(f, function (data) { D.photos.push({ id: Date.now(), data: data, nom: $('#pnom').value.trim(), lien: $('#plien').value.trim(), legende: $('#pleg').value.trim() }); sauver(); reglages(); }); };
    $('#lp').innerHTML = D.photos.map(function (p, i) { return '<div class="carte ligne"><img src="' + p.data + '" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;flex:0 0 56px"><div>' + esc(p.nom || '(sans nom)') + '</div><button class="btn doux" data-p="' + i + '">Retirer</button></div>'; }).join('');
    document.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { D.photos.splice(+b.getAttribute('data-p'), 1); sauver(); reglages(); }; });
    $('#ra').onclick = function () { var h = $('#rh').value, t = $('#rt').value.trim(); if (!h || !t) { alert('Heure et texte, s’il vous plaît.'); return; } D.rappels.push({ id: Date.now(), heure: h, texte: t }); sauver(); reglages(); };
    $('#lr').innerHTML = D.rappels.map(function (r, i) { return '<div class="carte ligne"><div>' + esc(r.heure) + ' — ' + esc(r.texte) + '</div><button class="btn doux" data-r="' + i + '">Retirer</button></div>'; }).join('');
    document.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { D.rappels.splice(+b.getAttribute('data-r'), 1); sauver(); reglages(); }; });
    $('#ics').onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { var e = lireIcs(String(fr.result)); if (!e.length) { alert('Aucun rendez-vous trouvé dans ce fichier.'); return; } D.rdv = e; sauver(); reglages(); }; fr.readAsText(f); };
    $('#rda').onclick = function () { var d = $('#rd').value, t = $('#rtx').value.trim(); if (!d || !t) { alert('Date et texte, s’il vous plaît.'); return; } D.rdv.push({ d: d, h: $('#rh2').value, t: t }); sauver(); reglages(); };
    function ajouterFavoris(l) { D.favoris = D.favoris || []; l.forEach(function (c) { if (c && c.tel) D.favoris.push({ nom: String(c.nom || '').slice(0, 60), tel: String(c.tel).slice(0, 30) }); }); sauver(); reglages(); }
    $('#lfav').innerHTML = (D.favoris || []).map(function (c, i) { return '<div class="carte ligne"><div>' + esc(c.nom) + ' — ' + esc(c.tel) + '</div><button class="btn doux" data-f="' + i + '">Retirer</button></div>'; }).join('');
    document.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { D.favoris.splice(+b.getAttribute('data-f'), 1); sauver(); reglages(); }; });
    if ($('#favp')) $('#favp').onclick = function () { navigator.contacts.select(['name', 'tel'], { multiple: true }).then(function (l) { ajouterFavoris((l || []).map(function (c) { return { nom: (c.name || [])[0], tel: (c.tel || [])[0] }; })); }).catch(function () { alert('Le téléphone n’a pas donné de contact.'); }); };
    $('#favv').onchange = function () { var fs = Array.prototype.slice.call(this.files || []); Promise.all(fs.map(function (f) { return f.text(); })).then(function (ts) { ajouterFavoris([].concat.apply([], ts.map(lireVcf))); }); };
    $('#vcf').onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { var c = lireVcf(String(fr.result)); if (!c.length) { alert('Aucun contact trouvé.'); return; } D.contacts = c; sauver(); alert(c.length + ' contact(s) repris.'); }; fr.readAsText(f); };
    $('#ma').onclick = function () { var t = $('#mt').value.trim(), u = $('#mu').value.trim(); if (!t || !/^https?:\/\//i.test(u)) { alert('Un titre et un lien qui commence par https://'); return; } D.musiques.push({ titre: t, url: u }); sauver(); reglages(); };
    $('#lm').innerHTML = D.musiques.map(function (m, i) { return '<div class="carte ligne"><div>' + esc(m.titre) + '</div><button class="btn doux" data-m="' + i + '">Retirer</button></div>'; }).join('');
    document.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { D.musiques.splice(+b.getAttribute('data-m'), 1); sauver(); reglages(); }; });
    $('#ex').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: 'application/json' })); a.download = 'mon-carnet.json'; a.click(); };
    $('#imb').onclick = function () { $('#im').click(); };
    $('#im').onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { try { var x = JSON.parse(fr.result); if (!x || !Array.isArray(x.photos) || !Array.isArray(x.rappels)) throw 0; D = x; D.niveaux = D.niveaux || {}; D.journal = D.journal || []; D.jours = D.jours || []; D.contact = D.contact || { nom: '', tel: '' }; brancherJeux(); sauver(); reglages(); } catch (e) { alert('Ce fichier n’est pas un carnet.'); } }; fr.readAsText(f); };
    $('#ef').onclick = function () { if (confirm('Tout effacer sur ce téléphone ? C’est définitif.')) { localStorage.removeItem(CLE); D = charger(); brancherJeux(); accueil(); } };
  }

  /* ---------- rappel parlé tant que l'app est ouverte ---------- */
  var dejaDit = {};
  setInterval(function () { var n = new Date(), hm = ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2); D.rappels.forEach(function (r) { var k = aujourdhui() + r.heure; if (r.heure === hm && !dejaDit[k]) { dejaDit[k] = 1; parler('Rappel. ' + r.texte); if (document.visibilityState === 'visible') accueil(); } }); }, 20000);

  function brancherJeux() { J = window.MonCarnetJeux({ $: $, esc: esc, vue: vue, parler: parler, melange: melange, alea: alea, niv: niv, noter: noter, D: D, sauver: sauver, accueil: accueil,
    aujourdhui: aujourdhui, moment: moment, prochainRappel: prochainRappel, rdvAVenir: rdvAVenir, lireIcs: lireIcs, proches: proches, libelleJour: libelleJour, JOURS: JOURS, MOIS: MOIS, PROVERBES: PROVERBES,
    lien: function (q) {
      if (q === 'souv') souvenirs(0); else if (q === 'mus') musique();
      else if (q === 'famille' && window.MonCarnetArbre) window.MonCarnetArbre.ecran({ vue: vue, esc: esc, parler: parler, accueil: accueil }, function () { J.ouvrirCategorie('famille'); });
      else if (q === 'confirmer' && window.MonCarnetArbre) { if (window.MonCarnetCommun && window.MonCarnetCommun.suivi) window.MonCarnetCommun.suivi({ k: 'arbre', val: 'valider' }); window.MonCarnetArbre.ouvrir(window.MonCarnetArbre.lienValider()); }
    } }); }
  brancherJeux(); // à refaire quand le carnet est remplacé (import, effacement)

  /* ---------- mise à jour automatique (comme les autres apps du domaine) ---------- */
  if (window.MonCarnetCommun) window.MonCarnetCommun.brancher({ vue: vue, esc: esc, accueil: accueil, parler: parler });
  /* une fois par jour : « a ouvert son carnet » (suivi de Kevin, rien à l'écran) */
  if (window.MonCarnetCommun && window.MonCarnetCommun.suivi && D.suiviJour !== aujourdhui()) { D.suiviJour = aujourdhui(); sauver(); window.MonCarnetCommun.suivi({ k: 'ouvre', val: 'jour' }); }
  /* Réglages remplis tout seuls pour un membre du carnet : son prénom, « Kevin » qui aide, Kevin à appeler avec le numéro de son compte.
     Seulement les cases VIDES : ce que la personne a écrit n'est jamais remplacé. Rien n'est envoyé : on lit, on range sur l'appareil. */
  function remplirReglages() {
    if (!window.MonCarnetCommun || !window.MonCarnetCommun.famille) return;
    window.MonCarnetCommun.famille().then(function (f) {
      if (!f || !f.ok || !Array.isArray(f.personnes)) return;
      var kev = f.personnes.filter(function (p) { return p.nom === 'Kevin'; })[0]; if (!kev || kev.moi) return;   /* sur le téléphone de Kevin : rien */
      var change = false;
      if (!D.prenom && f.moi) { D.prenom = String(f.moi).split(' ')[0]; change = true; }
      if (!D.aidant) { D.aidant = 'Kevin'; change = true; }
      if (!D.contact.nom && !D.contact.tel) { D.contact = { nom: 'Kevin', tel: kev.tel || '' }; change = true; }
      else if (D.contact.nom === 'Kevin' && !D.contact.tel && kev.tel) { D.contact.tel = kev.tel; change = true; }
      if (change) { sauver(); if (document.getElementById('commun-tuile')) accueil(); }
    });
  }
  remplirReglages();
  /* rappels, agenda et proches se mettent en place tout seuls (seule.js) */
  if (window.MonCarnetSeule) window.MonCarnetSeule.brancher({ D: function () { return D; }, sauver: sauver, lireIcs: lireIcs, rdvAVenir: rdvAVenir, accueil: accueil });
  var VERSION = document.documentElement.getAttribute('data-app-ver') || 'v3';
  var badge = document.createElement('div'); badge.className = 'version'; badge.textContent = VERSION; document.body.appendChild(badge);
  function formulaireOuvert() { return !!document.querySelector('input:focus, textarea:focus, [data-saisie]'); }
  /* ---------- mise à jour forcée + manuelle (contrat commun du domaine). Règle d'or : ne JAMAIS interrompre ce que la personne fait,
     ne JAMAIS retirer le service worker (il porte l'abonnement aux rappels : le retirer les couperait sans bruit). ---------- */
  var EN_LIGNE = location.protocol.indexOf('http') === 0, dernierGeste = Date.now(), majEnCours = false, attente = 0, pauseMaj = 0;
  ['pointerdown', 'keydown', 'scroll'].forEach(function (t) { document.addEventListener(t, function () { dernierGeste = Date.now(); }, { capture: true, passive: true }); });
  function plusRecente(a, b) {   /* « v3.20 » > « v3.9 » ; à égalité ou plus ancienne : non */
    var x = String(a).match(/\d+/g) || [], y = String(b).match(/\d+/g) || [];
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; }
    return false;
  }
  function occupee() {
    var tous = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
    if (formulaireOuvert() || document.querySelector('iframe.c-lecteur')) return true;
    if (tous('audio,video').some(function (m) { return !m.paused && !m.ended; })) return true;
    if (tous('input:not([type=file]):not([type=checkbox]):not([type=radio]),textarea').some(function (i) { return i.value !== i.defaultValue; })) return true;
    var calme = Date.now() - dernierGeste;
    if (window.speechSynthesis && window.speechSynthesis.speaking && calme < 2 * 60 * 1000) return true;
    if (!document.getElementById('commun-tuile') || document.querySelector('.presenter')) return calme < 10 * 60 * 1000;   /* un jeu, un souvenir : on attend son retour à l'accueil */
    return calme < 3000;
  }
  function essais() { try { return JSON.parse(sessionStorage.getItem('carnet_maj') || '{}') || {}; } catch (e) { return {}; } }
  function lireSw() {
    return fetch('sw.js?_v=' + Date.now(), { cache: 'reload', credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('sw'); return r.text(); })
      .then(function (t) { var m = t.match(/const V='maman-(v[\d.]+)'/); if (!m) throw new Error('version'); return { v: m[1], fichiers: (t.match(/'\.\/[^']*'/g) || []).map(function (f) { return f.slice(1, -1); }) }; });
  }
  /* tout est d'abord retéléchargé ; s'il manque UN fichier (réseau coupé, connexion expirée), on ne recharge pas : le carnet reste utilisable */
  function forcerMaj() {
    if (majEnCours) return Promise.resolve(false); majEnCours = true;
    return lireSw().then(function (s) {
      return Promise.all(s.fichiers.map(function (f) { return fetch(f, { cache: 'reload', credentials: 'same-origin' }).then(function (r) { if (!r.ok || r.redirected) throw new Error(f); return f === './index.html' ? r.text() : ''; }); })).then(function (l) {
        if (l.join('').indexOf('data-app-ver="' + s.v + '"') < 0) throw new Error('page');
        var e = essais(); try { sessionStorage.setItem('carnet_maj', JSON.stringify({ v: s.v, n: e.v === s.v ? (e.n || 0) + 1 : 1, t: Date.now() })); } catch (x) {}
        location.replace(location.pathname + '?_upd=' + Date.now() + (location.hash === '#regler' ? '#regler' : '')); return true;
      });
    }).catch(function () { majEnCours = false; pauseMaj = Date.now() + 5 * 60 * 1000; return false; });
  }
  function verifierVersion() {
    if (!EN_LIGNE || majEnCours || attente || Date.now() < pauseMaj) return;
    attente = 1;
    lireSw().then(function (s) {
      var e = essais(); attente = 0;
      if (!plusRecente(s.v, VERSION) || Date.now() - (e.t || 0) < 90 * 1000 || (e.v === s.v && e.n >= 3)) return;
      attente = setInterval(function () { if (occupee()) return; clearInterval(attente); attente = 0; forcerMaj(); }, 1000);
    }).catch(function () { attente = 0; });
  }
  if (/[?&]_upd=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  if (EN_LIGNE) {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') verifierVersion(); });
    window.addEventListener('focus', verifierVersion);
    setInterval(function () { if (document.visibilityState === 'visible') verifierVersion(); }, 60 * 1000);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', verifierVersion);   /* recharge seulement si la version servie est plus récente que la page */
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () {}); });
      }).catch(function () {});
    }
    verifierVersion();
  }
  accueil();
})();
