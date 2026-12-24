/* Mon Carnet — « toute seule » : tout se met en place sans rien demander à la personne.
   Proches, rappels et agenda préparés par Kevin arrivent seuls ; elle ne touche qu'UN bouton (les rappels),
   parce que le téléphone exige ce toucher. Ce que la personne a écrit n'est jamais perdu. */
(function () {
  'use strict';
  var X = null, occupe = false;
  function C() { return window.MonCarnetCommun; }
  function appel(c, b) { return C().appel(c, b); }
  function jour() { return new Date().toDateString(); }
  function peutSonner() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function octets(s) { var t = atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
  function tel(t) { return String(t || '').replace(/[^0-9+]/g, ''); }

  function court(t, n) { return String(t || '').trim().slice(0, n); }   /* l'envoi reste petit (le domaine refuse au-delà de 16 Ko) */
  function cleFav(c) { return 'f' + tel(c.tel); }
  function cleRap(r) { return 'r' + r.heure + '|' + court(r.texte, 120); }
  function cles(o) { return (o.favoris || []).map(cleFav).concat((o.rappels || []).map(cleRap)); }
  /* Le domaine a changé (Kevin a préparé à distance) → il gagne ; sinon ce qui est sur le téléphone part au domaine.
     Une ligne du téléphone que le domaine n'a jamais gardée (ajoutée depuis, ou refusée) reste TOUJOURS sur le téléphone. */
  function synchro(essai) {
    var D = X.D(), lu = 0;
    return appel('profil').then(function (p) {
      if (!p.ok) return false;
      var change = false; lu = p.maj || 0;
      if (p.maj && p.maj !== D.profilMaj) {
        var connu = {}; (D.profilGarde || []).concat(cles(p)).forEach(function (k) { connu[k] = 1; });
        var fav = p.favoris.concat((D.favoris || []).filter(function (c) { return !connu[cleFav(c)]; }));
        var rap = p.rappels.concat((D.rappels || []).filter(function (r) { return !connu[cleRap(r)]; }));
        D.favoris = fav.map(function (c) { return { nom: c.nom, tel: c.tel }; });
        D.rappels = rap.map(function (r, i) { return { id: r.id || Date.now() + i, heure: r.heure, texte: r.texte }; });
        D.profilMaj = p.maj; D.profilGarde = cles(p); change = true;
      }
      return appel('agenda').then(function (a) {
        if (a.ok) {
          var l = a.lie && a.ics ? X.lireIcs(a.ics) : [];
          if (JSON.stringify(l) !== JSON.stringify(D.rdvAgenda || [])) { D.rdvAgenda = l; change = true; }
        }
        var fin = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
        var corps = { favoris: (D.favoris || []).slice(0, 20).map(function (c) { return { nom: court(c.nom, 60), tel: court(c.tel, 30) }; }), rappels: (D.rappels || []).slice(0, 20).map(function (r) { return { heure: r.heure, texte: court(r.texte, 120) }; }), rdv: X.rdvAVenir().filter(function (r) { return r.d <= fin; }).slice(0, 40).map(function (r) { return { d: r.d, h: r.h, t: court(r.t, 120) }; }) };
        var s = JSON.stringify(corps);
        if (change) X.sauver();
        if (s === D.profilEnvoye) return change;
        corps.maj = lu;   /* « j'ai lu cette version » : si Kevin a réglé entre-temps, le domaine refuse et on recommence */
        return appel('profil', corps).then(function (r) {
          if (r.ok) { D.profilMaj = r.maj; D.profilEnvoye = s; D.profilGarde = cles(r); X.sauver(); return change; }
          if (r.reason === 'change' && (essai || 0) < 2) return synchro((essai || 0) + 1).then(function (c) { return c || change; });
          return change;
        });
      });
    });
  }

  function abonner() {
    var reg;
    return navigator.serviceWorker.ready.then(function (r) { reg = r; return appel('push-cle'); }).then(function (k) {
      if (!k.ok) throw new Error('cle');
      var opt = { userVisibleOnly: true, applicationServerKey: octets(k.cle) };
      return reg.pushManager.subscribe(opt).catch(function () {   /* ancien abonnement avec une autre clé */
        return reg.pushManager.getSubscription().then(function (s) { return s && s.unsubscribe(); }).then(function () { return reg.pushManager.subscribe(opt); });
      });
    }).then(function (s) { return appel('push-abonner', { sub: s.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); })
      .then(function (r) { if (!r.ok) throw new Error(r.reason || 'refus'); var D = X.D(); D.pushJour = jour(); X.sauver(); return true; });
  }

  function dire(t, avecBouton) {
    var el = document.getElementById('seule-tuile'); if (!el) return;
    el.innerHTML = t ? '<div class="carte" id="seule">' + t + (avecBouton ? '<button class="btn gros" id="seule-ok">🔔 Activer mes rappels</button>' : '') + '</div>' : '';
    var b = document.getElementById('seule-ok'); if (b) b.onclick = activer;
  }
  function activer() {
    if (occupe) return; occupe = true;
    dire('<b>Touchez « Autoriser »</b> quand le téléphone vous le demande.');
    Promise.resolve(Notification.requestPermission()).then(function (p) {
      if (p !== 'granted') { occupe = false; tuile(); return; }
      dire('<b>Un instant…</b>');
      return abonner().then(function () { occupe = false; dire('✅ <b>C’est fait !</b> Votre téléphone vous préviendra pour vos rendez-vous.'); return appel('push-essai', {}); });
    }).catch(function () { occupe = false; dire('<b>Cela n’a pas marché cette fois.</b> Réessayez dans un moment.', true); });
  }
  /* un écran Facebook / Instagram / Messenger ne sait ni installer ni prévenir : on propose Chrome */
  function dansUneAutreApp() { return /Android/.test(navigator.userAgent) && /; wv\)|FBAN|FBAV|Instagram/.test(navigator.userAgent); }
  function tuile() {
    if (!X || occupe) return;
    if (dansUneAutreApp()) { dire('<b>Ouvrez votre carnet dans Chrome</b> pour le garder sur votre écran.<a class="btn gros" id="seule-chrome" style="text-decoration:none" href="intent://' + location.host + '/#Intent;scheme=https;package=com.android.chrome;end">Ouvrir dans Chrome</a>'); return; }
    var inst = document.getElementById('inst');
    if (!X.membre || !peutSonner() || (inst && !inst.hidden)) { dire(''); return; }   /* une seule chose à la fois : d'abord l'icône */
    if (Notification.permission === 'denied') { dire('🔕 <b>Les rappels sont coupés sur ce téléphone.</b><br>Appelez Kevin : il vous aidera à les remettre.'); return; }
    if (Notification.permission === 'default') { dire('<b>🔔 Être prévenue de vos rendez-vous</b><br>Même quand le carnet est fermé.', true); return; }
    dire('');
  }

  /* une fois par jour : le domaine prolonge sa connexion (30 jours glissants) — elle n'a jamais à retaper son code tant qu'elle ouvre son carnet */
  function resterConnectee() {
    var D = X.D(); if (D.connexionJour === jour()) return;
    fetch('/__sso/whoami', { credentials: 'include', cache: 'no-store' }).then(function (r) { if (r.ok) { D.connexionJour = jour(); X.sauver(); } }).catch(function () {});
  }
  function demarrer() {
    if (!C() || !C().moi) return;
    C().moi().then(function (r) {
      X.membre = !!(r && r.ok !== false && r.membre && !r.admin && !r.apercu); tuile();   /* apercu = Kevin en « Vue membre » : son téléphone n’est pas celui du carnet */
      if (!X.membre) return;
      resterConnectee();
      synchro().then(function (change) { if (change && document.getElementById('commun-tuile')) X.accueil(); }).catch(function () {});
      if (peutSonner() && Notification.permission === 'granted' && X.D().pushJour !== jour()) abonner().catch(function () {});
    });
  }
  window.MonCarnetSeule = {
    brancher: function (o) {
      X = o; demarrer();
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') demarrer(); });
    },
    tuile: tuile
  };
})();
