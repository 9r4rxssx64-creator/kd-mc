/* Mon Carnet — « En commun » : un espace partagé par quelques membres choisis par l'admin du domaine.
 * La page ne décide rien : elle demande au domaine (/__carnet/moi) si la session est membre. Rien n'est gardé sur l'appareil
 * en dehors d'un petit cache de 5 minutes en mémoire de l'onglet. Tout passe par /__carnet/ (même adresse que l'app). */
(function () {
  'use strict';
  var X = null;                       /* outils fournis par app.js : vue, esc, accueil, parler */
  var ETAT = { moi: null, moiQuand: 0, rdv: null, rdvQuand: 0, ecran: '', minuteur: 0, annonce: {} };
  var NOMS = { note: 'Notes', rdv: 'Rendez-vous', anniv: 'Anniversaires', musique: 'Musique', contact: 'Contacts', vocal: 'Vocaux', doc: 'Documents' };
  var ICONES = { note: '📝', rdv: '📅', anniv: '🎂', musique: '🎵', contact: '📞', vocal: '🎙️', doc: '📁' };
  var ARBRE = 'https://arbre.kd-mc.com/';
  var RAISONS = { non_connecte: 'Connectez-vous d’abord au domaine.', code_requis: 'Entrez votre code du domaine d’abord.', pas_membre: 'Cet espace est réservé à la famille.', trop_gros: 'Fichier trop gros (8 Mo au plus).', format: 'Ce type de fichier n’est pas accepté (photo, PDF ou son).', plein: 'L’espace est plein.', vide: 'Il n’y a rien à enregistrer.', date: 'Choisissez une date.', reseau: 'Pas de connexion internet.', trop_long: 'Texte trop long.', nom_complet: 'Écrivez le prénom ET le nom.', trop_de_membres: 'Il y a déjà 12 personnes.', admin_requis: 'Réservé à l’administrateur.', pas_auteur: 'Seule la personne qui l’a ajouté peut le changer ou le retirer.', nom: 'Écrivez le nom.', tel: 'Écrivez un numéro de téléphone (chiffres).' };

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
  function tuile(el) {
    if (!el) return;
    moi().then(function (r) {
      if (!r || !r.membre || !document.body.contains(el)) return;
      el.innerHTML = '<button class="btn commun" id="commun-ouvrir">👪 En commun</button><div id="commun-anniv"></div><div id="commun-proche"></div>';
      $('#commun-ouvrir').onclick = function () { ouvrir(); };
      annivProches().then(function (l) {
        var z = document.getElementById('commun-anniv'); var a = rappelsAnniv(l); if (!z || !a.length) return;
        z.innerHTML = a.map(function (x) { return '<div class="carte rappel">🎂 <b>' + esc(quandAnniv(x)) + '</b> : anniversaire de ' + esc(x.nom || '') + '</div>'; }).join('');
        a.forEach(function (x) {
          var cle = 'kdmc_anniv_dit_' + x.id + '_' + new Date().toDateString();
          try { if (sessionStorage.getItem(cle)) return; sessionStorage.setItem(cle, '1'); } catch (e) { if (ETAT.annonce['a' + x.id]) return; ETAT.annonce['a' + x.id] = 1; }
          var n = joursAvant(x.jour, x.mois);
          X.parler((n === 0 ? 'Aujourd’hui, c’est l’anniversaire de ' : n === 1 ? 'Demain, c’est l’anniversaire de ' : 'Dans ' + n + ' jours, c’est l’anniversaire de ') + (x.nom || ''));
        });
      });
      rdvProches().then(function (l) {
        var p = (l || []).filter(function (x) { return x.quand >= Date.now() - 30 * 60 * 1000 && x.quand < Date.now() + 36 * 3600 * 1000; })[0];
        var z = document.getElementById('commun-proche'); if (!p || !z) return;
        var v = lienSur(p.visio);
        z.innerHTML = '<div class="carte rappel"><b>' + esc(quand(p.quand, true)) + '</b> : ' + esc(p.titre || 'Rendez-vous') + (v ? '<a class="btn rejoindre" target="_blank" rel="noopener noreferrer" href="' + esc(v) + '">📹 Rejoindre</a>' : '') + '</div>';
        annoncer(p);
      });
    });
  }
  function annoncer(p) {   /* une fois par rendez-vous, dans le quart d'heure qui précède */
    var reste = p.quand - Date.now();
    if (reste > 0 && reste <= 15 * 60 * 1000 && !ETAT.annonce[p.id]) { ETAT.annonce[p.id] = 1; X.parler('Rendez-vous dans ' + Math.max(1, Math.round(reste / 60000)) + ' minutes : ' + (p.titre || '')); }
  }

  /* ---------- l'espace ---------- */
  function cadre(titre, corps) {
    X.vue('<div class="haut"><button class="btn doux retour" id="c-retour">← Retour</button><h1>' + esc(titre) + '</h1></div>' + corps + '<p class="petit" id="c-msg" role="status"></p>');
    $('#c-retour').onclick = function () { arreter(); if (ETAT.ecran === 'accueil') { ETAT.ecran = ''; X.accueil(); } else ouvrir(); };
  }
  function message(t) { var m = $('#c-msg'); if (m) m.textContent = t || ''; }
  function arreter() { if (ETAT.minuteur) { clearInterval(ETAT.minuteur); ETAT.minuteur = 0; } }
  function suivre(fn) {   /* mise à jour automatique : une lecture par minute, écran visible, rien pendant une saisie */
    arreter();
    ETAT.minuteur = setInterval(function () { if (document.visibilityState === 'visible' && !document.querySelector('input:focus, textarea:focus, [data-saisie]')) fn(true); }, 60 * 1000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && ETAT.recharger && !document.querySelector('[data-saisie]')) ETAT.recharger(true); });

  function ouvrir() {
    arreter(); ETAT.ecran = 'accueil'; ETAT.recharger = null;
    cadre('En commun', '<div class="tuiles">' + ['note', 'rdv', 'anniv', 'musique', 'contact', 'vocal', 'doc'].map(function (t) {
      return '<button class="tuile" data-t="' + t + '"><span class="ico">' + ICONES[t] + '</span>' + NOMS[t] + '</button>';
    }).join('') + '<a class="tuile" id="c-arbre" href="' + ARBRE + '" target="_blank" rel="noopener"><span class="ico">🌳</span>L’arbre de la famille</a></div>' + (ETAT.moi && ETAT.moi.admin ? '<button class="btn doux" id="c-membres">👥 Qui a accès</button>' : ''));
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { liste(b.getAttribute('data-t')); }; });
    if ($('#c-membres')) $('#c-membres').onclick = function () { membres(); };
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
        return '<div class="carte"><b>' + esc(x.nom) + '</b><p class="petit">' + etat + '</p><div class="c-actions">' + (x.compte && !x.lie ? '<button class="btn" data-m="relier" data-nom="' + esc(x.nom) + '">🔗 Relier</button>' : '') + '<button class="btn doux" data-m="retirer" data-nom="' + esc(x.nom) + '">🗑️ Retirer</button></div></div>';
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
      Array.prototype.forEach.call(document.querySelectorAll('[data-m=retirer]'), function (b) {
        b.onclick = function () {
          var nom = b.getAttribute('data-nom'); if (!window.confirm('Retirer l’accès de ' + nom + ' ?')) return;
          appel('admin/retirer', { nom: nom }).then(function (a) { if (a.ok) membres('Accès retiré.'); else message(raison(a)); });
        };
      });
    });
  }

  function liste(type, silencieux) {
    ETAT.ecran = type; ETAT.recharger = function (s) { if (ETAT.ecran === type) liste(type, s); };
    if (!silencieux) cadre(NOMS[type], '<p>Un instant…</p>');
    appel('liste?type=' + type).then(function (r) {
      if (ETAT.ecran !== type) return;
      if (silencieux && document.querySelector('[data-saisie]')) return;
      if (!r.ok) { cadre(NOMS[type], ''); message(raison(r)); return; }
      if (type === 'rdv') { ETAT.rdv = r.items; ETAT.rdvQuand = Date.now(); }
      if (type === 'anniv') { ETAT.anniv = r.items; ETAT.annivQuand = Date.now(); }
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
    if (type === 'musique') return items.map(function (x) {
      var l = lienSur(x.lien), q = (x.titre || '') + ' ' + (x.artiste || '');
      return '<div class="carte"><b>🎵 ' + esc(x.titre || 'Musique') + '</b>' + (x.artiste ? '<p>' + esc(x.artiste) + '</p>' : '') + signe(x) +
        (l ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(l) + '">▶️ Écouter</a>' : '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(spotify(q)) + '">🔎 Chercher sur Spotify</a>') + actions(x) + '</div>';
    }).join('');
    if (type === 'contact') return items.map(function (x) {
      return '<div class="carte"><b>' + esc(x.nom || '') + '</b><p class="petit">' + esc(x.tel || '') + (x.texte ? ' · ' + esc(x.texte) : '') + '</p><a class="btn" href="' + esc(telLien(x.tel)) + '">📞 Appeler</a>' + actions(x) + '</div>';
    }).join('');
    if (type === 'vocal') return items.map(function (x) { return '<div class="carte"><b>' + esc(x.titre || 'Vocal') + '</b>' + signe(x) + '<button class="btn" data-a="ecouter" data-id="' + x.id + '">▶️ Écouter</button><div id="c-son-' + x.id + '"></div>' + actions(x) + '</div>'; }).join('');
    var dossiers = {}; items.forEach(function (x) { (dossiers[x.dossier || 'Divers'] = dossiers[x.dossier || 'Divers'] || []).push(x); });
    return Object.keys(dossiers).sort().map(function (d) {
      return '<details class="c-dossier" open><summary>📁 ' + esc(d) + ' (' + dossiers[d].length + ')</summary>' + dossiers[d].map(function (x) {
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
  }

  /* ---------- actions ---------- */
  function agir(a, x, type) {
    if (a === 'retirer') {
      if (!confirm('Retirer « ' + (x.titre || NOMS[type]) + ' » pour tout le monde ?')) return;
      appel('retirer', { id: x.id }).then(function (r) { if (r.ok) liste(type); else message(raison(r)); });
    } else if (a === 'ecouter') {
      fichier(x.id).then(function (b) { var z = document.getElementById('c-son-' + x.id); if (!z) return; z.innerHTML = '<audio controls autoplay></audio>'; z.firstChild.src = URL.createObjectURL(b); }).catch(function () { message('Ce vocal ne s’ouvre pas.'); });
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
  function formMusique() {
    form('Ajouter une musique', '<label>Titre<input name="titre" maxlength="120" required></label><label>Artiste (facultatif)<input name="artiste" maxlength="120"></label>' +
      '<button class="btn doux" type="button" id="c-spotify">🔎 Chercher sur Spotify</button>' +
      '<label>Lien (Spotify, YouTube, Deezer… : touchez « Partager › Copier le lien » puis collez ici)<input name="lien" type="url" inputmode="url" placeholder="https://open.spotify.com/…"></label>',
      function (f) {
        var l = f.lien.value.trim(); if (l && !lienSur(l)) return Promise.resolve({ ok: false, reason: 'lien' });
        return appel('ajouter', { type: 'musique', titre: f.titre.value, artiste: f.artiste.value, lien: l });
      }, 'musique');
    RAISONS.lien = 'Le lien doit commencer par https://';
    $('#c-spotify').onclick = function () { var f = $('#c-form'); window.open(spotify(f.titre.value + ' ' + f.artiste.value), '_blank', 'noopener'); };
  }
  function formContact() {
    form('Nouveau contact', '<label>Prénom et nom<input name="nom" maxlength="120" required></label><label>Téléphone<input name="tel" type="tel" inputmode="tel" required></label>' +
      '<label>Note (facultatif)<input name="texte" maxlength="200" placeholder="Médecin, voisine…"></label>',
      function (f) { return appel('ajouter', { type: 'contact', nom: f.nom.value, tel: f.tel.value, texte: f.texte.value }); }, 'contact');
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
  function famille() {
    if (!surDomaine()) return Promise.resolve({ ok: false });
    if (ETAT.famille && Date.now() - ETAT.familleQuand < 5 * 60 * 1000) return Promise.resolve(ETAT.famille);
    return moi().then(function (m) {
      if (!m || !m.membre) return { ok: false };
      return appel('famille').then(function (r) { if (r.ok) { ETAT.famille = r; ETAT.familleQuand = Date.now(); } return r; });
    });
  }

  window.MonCarnetCommun = { brancher: function (outils) { X = outils; }, tuile: tuile, ouvrir: ouvrir, famille: famille };
})();
