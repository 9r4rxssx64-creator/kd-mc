/* KDMC APEX — Admin domaine : fiches clients (max renseignements, enrichies à
   chaque connexion) + fonctions communes à tous les projets. Réservé admin
   (vérifié côté router via la session SSO ; l'UI ne fait que refléter). */
(function () {
  'use strict';
  /* `null` hors navigateur : ce fichier est aussi chargé par sa garde
     (tests/admin-tuiles.test.mjs) pour EXÉCUTER hub() pour de vrai —
     relire le source à coups d'expressions régulières ne prouve rien. */
  var app = (typeof document !== 'undefined') ? document.getElementById('app') : null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ago(ts) { if (!ts) return '—'; var d = Date.now() - ts, m = Math.floor(d / 6e4), h = Math.floor(d / 36e5), j = Math.floor(d / 864e5); if (m < 1) return "à l'instant"; if (m < 60) return 'il y a ' + m + ' min'; if (h < 24) return 'il y a ' + h + ' h'; return 'il y a ' + j + ' j'; }
  function dt(ts) { if (!ts) return '—'; try { return new Date(ts).toLocaleString('fr-FR'); } catch (e) { return '—'; } }
  function dur(ms) { ms = ms || 0; if (ms < 60000) return '< 1 min'; var m = Math.round(ms / 60000); if (m < 60) return m + ' min'; var h = Math.floor(m / 60); m = m % 60; return h + ' h' + (m ? (' ' + m) : ''); }

  function deny(s) {
    var diag;
    if (!s) {
      diag = 'Aucune <b>session du domaine</b> détectée sur cet appareil.<br>'
        + '<span style="color:var(--subtle)">(Le cookie de connexion n\'a pas été posé, ou il est bloqué par le navigateur.)</span>';
    } else {
      diag = 'Session du domaine OK ✅ — connecté en tant que <b>' + esc(s.name || '?') + '</b><br>'
        + 'identifiant : <code>' + esc(s.uid || '?') + '</code><br>'
        + '<span style="color:var(--subtle)">mais ce compte n\'est pas dans la liste administrateur.</span>';
    }
    app.innerHTML = '<div class="msg">🔒 <b>Accès administrateur</b><br><br>' + diag
      + '<br><br>Connecte-toi sur <a href="/" style="color:var(--gold)">kd-mc.com</a> avec le compte admin (Kevin).</div>';
  }
  function loading() { app.innerHTML = '<div class="kdmc-skel" style="margin-bottom:10px"></div><div class="kdmc-skel" style="margin-bottom:10px;opacity:.7"></div><div class="kdmc-skel" style="opacity:.4"></div>'; }

  function card(i, n, d, h) {
    return '<a class="kdmc-card kdmc-in cardrow" href="' + h + '"><span class="i">' + i + '</span><span class="ct"><span class="n">' + esc(n) + '</span><span class="d">' + esc(d) + '</span></span><span class="arr">›</span></a>';
  }
  /* Tuile d'un outil « admin d'abord » : la tuile ouvre l'outil, l'interrupteur à côté l'ouvre ou le referme à tout le monde (état lu au serveur). */
  function cardOutil(i, n, d, h, id) {
    return '<div class="outil-ouv">' + card(i, n, d, h)
      + '<button type="button" class="ouvtous" data-outil="' + esc(id) + '" role="switch" aria-checked="false" disabled>'
      + '<span class="sw" aria-hidden="true"></span><span class="lb">🔒 Toi seul</span></button></div>';
  }
  /* Les sections choisies à la main : ce que Kevin ouvre le plus souvent, dans son ordre. */
  function hubHaut() {
    /* En premier, les deux pages que Kevin ouvre le plus souvent (demandé le
       24.09.2026) : celle d'où il PILOTE son business, et celle que ses clients
       VOIENT. Le tableau de bord Commerce a été retiré de la section commune
       juste en dessous : une seule tuile par destination, jamais deux (règle
       « zéro doublon UX »). */
    return '<h2 class="cat">⚡ Raccourcis du domaine</h2><div class="grid">'
      /* Kevin 15.10.2026 : « Ajoute les tuiles qu'il manque dans le domaine » → « Raccourcis admin du domaine ». Ce que Kevin fait CHAQUE jour
         dans l'admin (valider, voir qui est là, ouvrir ou supprimer un compte, créer un invité, fermer des apps, lire le journal) avait des boutons
         enfouis plus bas : une fonction qu'on ne voit pas n'existe pas. Une destination, une tuile (zéro doublon). */
      + card('📬', 'Mes messages · inscriptions à valider', 'Messages de toutes les apps, inscriptions et codes à accepter', 'https://kd-mc.com/#messages')
      + card('🟢', 'Qui est en ligne', 'Connectés et récents, dans toutes les apps', '#presence')
      + card('🔎', 'Un compte : état, ouvrir, supprimer', 'Fiches clients : pourquoi quelqu\'un est bloqué, l\'ouvrir, le supprimer', '#list')
      + card('➕', 'Créer un compte invité', 'Un accès pour quelqu\'un, avec son code', '#creer-invite')
      + card('🚫', 'Fermer des applications', 'Pour tout le monde, ou pour des personnes précises', '#fermgen')
      + card('🛡', 'Journal admin', 'Connexions, validations, suppressions, appareils', '#journal')
      + '</div>'
      + '<h2 class="cat">🚀 Mon business</h2><div class="grid">'
      + card('🛒', 'Commerce — Tableau de bord', 'Ventes, file à valider, produits, vidéos, commandes', '/admin/commerce.html')
      + card('🛍', 'Kit IA — ma page de vente', 'Ce que voient mes clients — kit.kd-mc.com', 'https://kit.kd-mc.com/')
      /* Les deux autres produits en vente manquaient ici alors que Kit y etait :
         l'admin ne montrait qu'un tiers de ce que Kevin vend (mesure 26.09). */
      + card('🗓', 'Rotaplan — ma page de vente', 'Planning des equipes qui tournent — rotaplan.kd-mc.com', 'https://rotaplan.kd-mc.com/')
      + card('🃏', 'Devenir croupier — ma page', 'Le guide du metier — croupier.kd-mc.com', 'https://croupier.kd-mc.com/')
      + '</div>'
      + '<h2 class="cat">🧩 Fonctions communes — tous les projets</h2><div class="grid">'
      + card('📅', 'CMCteams — Admin', 'Plannings, équipes, employés', 'https://cmcteams.kd-mc.com/')
      + card('🤖', 'Apex AI — Admin', 'Coffre, RGPD, santé, conso', 'https://apex-ai.kd-mc.com/')
      + card('💬', 'Apex Chat — Admin', 'Users, connexions, sentinelles', 'https://apex-chat.kd-mc.com/')
      + card('📊', 'Boutiques — Dashboard', 'Commandes, produits, finances', 'https://dashboard.kd-mc.com/')
      + card('💶', 'OpenAI — ce qui consomme', 'Chiffres reels + ecouter la voix gratuite', '/admin/openai.html')
      /* Kevin 22.11.2026 : « mets une tuile dans mon domaine, admin seulement » — la valise de diagnostic auto (boîtier ELM327). Garde : tests/admin-tuiles.test.mjs. */
      + card('🚗', 'Valise OBD — diagnostic auto', 'Codes défaut, tous les calculateurs, valeurs en direct', '/admin/obd.html')
      + card('🩺', 'Santé des workers', 'État live de tous les services', 'https://kdmc-uptime.9r4rxssx64.workers.dev/')
      + '</div>'
      /* Deux pages d'administration du domaine n'etaient citees NULLE PART dans l'admin :
         on y arrivait seulement par le portail. Une fonction qu'on ne voit pas n'existe
         pas (mesure 26.09 : l'admin montrait 7 apps sur 26). */
      + '<h2 class="cat">🎛️ Piloter le domaine</h2><div class="grid">'
      + card('🗂️', 'Qui se connecte', 'Historique de chaque personne : apps, appareils, en ligne', 'https://admin.kd-mc.com/')
      + card('🎛️', 'Centre de contrôle', 'Tous mes liens 1-clic : apps, clés, workers, Firebase', '/liens/')
      /* Kevin 23.10.2026 : « que j'ai toutes les tuiles, qu'il ne m'en manque pas ». Mesuré : 7 pages créées (6 ajoutées ici ; « Changer mon code admin » est déjà dans Réglages, tableau.js) par les branches étaient sur le portail
         (cartes admin) ou dans Claude, mais PAS dans l'admin. Garde : tests/admin-tuiles.test.mjs (toute carte admin du portail a sa tuile ici). */
      + card('📋', 'Tableau KDMC', 'Toutes les tâches des branches, qui attend quoi, envoyer du travail', 'https://claude.ai/artifact/TainhAk9Vrd9k2ZZ2VuVP6')
      + card('🧭', 'Annuaire des branches', 'Qui fait quoi : cloud, Lenovo, sans session — ouvrir leur session', 'https://cmcteams.kd-mc.com/tools/pont/annuaire-branches.html')
      + card('🧪', 'Staging KDMC — le tableau', 'Le site d\'essai : état, données de test, remise à zéro', 'https://claude.ai/artifact/5akE9yY4MBoRxFUrYAvXJJ')
      + card('🗃️', 'Toutes mes pages Claude', 'Tableaux, dossiers, études créés pour toi', 'https://claude.ai/code/artifacts')
      + card('💰', 'Finances', 'Coffre finances chiffré : relevés, factures, budget', 'https://cmcteams.kd-mc.com/tools/finances/')
      + card('📨', 'Messages employés', 'Les messages que les employés t\'envoient depuis CMCteams', 'https://cmcteams.kd-mc.com/tools/messages/')
      + card('🧬', 'Cloneur de sites', 'Lire, extraire ou cloner une page web', '/clone/')
      + '</div>'
      /* Kevin 29.10 : « une tuile admin seulement pour l'instant, que je peux cocher pour débloquer pour tout le monde ou pas ».
         Un outil neuf naît ici, réservé à l'admin ; l'interrupteur l'ouvre à tout compte du domaine (POST /__admin/outils-ouverts, routeur). */
      + '<h2 class="cat">🧪 Nouveaux outils — toi d\'abord</h2><div class="grid">'
      + cardOutil('🎙️', 'Studio Voix', 'Cloner une voix et la faire parler, partout', '/voix/', 'voix')
      + '</div>'
      + '<h2 class="cat">🎨 Studios de création</h2><div class="grid">'
      + card('🎨', 'Studio — La Détente', 'Créer logos & produits (POD)', 'https://shops.kd-mc.com/la-detente/studio.html')
      + card('🎨', 'Studio — Chez Lolo', 'Créer logos & produits (POD)', 'https://chez-lolo.kd-mc.com/studio.html')
      + '</div>'
      /* Kevin 26.09.2026 : « je ne vois pas la tuile dans mon domaine admin » (il cherchait
         Tor en clair). MESURE du jour : 21 des 30 apps du registre étaient ABSENTES de cette
         page — Tor était routée, dans le périmètre, dans le custom_domain, surveillée par la
         sonde, et affichée sur le portail… mais pas ici. Même trou que la leçon #142/m128 :
         une liste écrite à la main finit toujours par diverger de la réalité.
         Donc : cette dernière section n'est PAS écrite à la main. Elle se déduit d'APP_NAMES
         — la même liste, déjà tenue à jour depuis /apps.json (source unique) et gardée par
         apps-consistency. Une app ajoutée demain apparaîtra ici TOUTE SEULE, sans que
         personne y pense. */
      ;
  }
  function hub() { return hubHaut() + toutesLesApps(); }
  /* Les apps du registre qui ne sont pas déjà citées plus haut (règle « zéro doublon UX » :
     une destination, une tuile) et sans les alias (cocina/cujina = la même cuisine). */
  function toutesLesApps() {
    var dejaCite = hubHaut();   /* on lit le HTML rendu : rien à tenir à jour en double */
    var vus = {}, tuiles = [];
    Object.keys(APP_NAMES).forEach(function (host) {
      if (/^(www\.)?kd-mc\.com$/.test(host)) return;          /* le portail, pas une app */
      /* « Déjà cité » = la RACINE de l'app est citée en haut. Chercher juste le nom
         d'hôte quelque part dirait à tort « couvert » pour une app dont seule une
         sous-page est citée (mesuré : shops.kd-mc.com n'était présent QUE via
         .../la-detente/studio.html — le portail boutiques n'avait donc aucune tuile). */
      if (dejaCite.indexOf('href="https://' + host + '/"') >= 0) return;
      var nom = APP_NAMES[host];
      if (vus[nom]) return;                                     /* alias du même site */
      vus[nom] = 1;
      var ic = nom.split(' ')[0], lib = nom.slice(ic.length).trim() || host;
      tuiles.push(card(ic, lib, host, 'https://' + host + '/'));
    });
    if (!tuiles.length) return '';
    return '<h2 class="cat">🌐 Toutes mes apps du domaine</h2><div class="grid">'
      + tuiles.join('') + '</div>';
  }
  if (typeof module === 'object' && module && module.exports) module.exports = { hub: hub, nomBeau: nomBeau, cleNom: cleNom, blocLot: function (comptes, apps) { APPS_LISTE = apps || ['cmc', 'arbre']; return blocLot(comptes); } };

  function kvp(k, v, va) { return '<div' + (va ? ' data-va="' + esc(va) + '"' : '') + '><span>' + k + '</span><br>' + v + '</div>'; }
  /* ---- Présence : qui est connecté, combien, cliquable → fiche ---- */
  /* « En ligne » = vu depuis moins de 13 min : le routeur n'écrit la présence que toutes les 10 min
     (ENRICH_CADENCE, services/kdmc-router/worker.js — plafond KV 1 000 écritures/jour, mesuré 1.10.2026). */
  var ONLINE_MS = 13 * 60e3, RECENT_MS = 60 * 60e3;
  function ini(a) { return (String(a.name || a.uid || '?').trim().charAt(0) || '?').toUpperCase(); }
  function prow(a) {
    var on = Date.now() - (a.last_seen || 0) < ONLINE_MS;
    var meta = ago(a.last_seen) + (a.last_device ? ' · ' + a.last_device : '') + (a.last_place ? ' · ' + a.last_place : '');
    return '<a class="kdmc-card kdmc-in cardrow onrow" href="#fiche-' + esc(a.uid) + '">'
      + '<span class="i">' + esc(ini(a)) + '</span>'
      + '<span class="ct"><span class="n">' + esc(a.name || a.uid) + '</span>'
      + '<span class="d"><span class="don' + (on ? '' : ' rec') + '"></span>' + esc(meta) + '</span></span>'
      + '<span class="arr">›</span></a>';
  }
  function globalPills(accounts) {
    var withCgu = accounts.filter(function (a) { return a.cgu_at; }).length;
    var hits = accounts.reduce(function (s, a) { return s + (a.hits || 0); }, 0);
    /* Combien sont limités à une app : c'est la file de ce que Kevin a à décider
       (chaque nouvel inscrit y entre). Visible d'un coup d'œil, sans dérouler. */
    var limites = accounts.filter(function (a) { return a.portee === 'app'; }).length;
    return '<div class="pill kdmc-in" data-va="#list"><b>' + accounts.length + '</b> comptes clients</div>'
      + '<div class="pill kdmc-in" id="pill-limites" data-va="#list" title="Personnes qui n\'ont accès qu\'aux applications cochées sur leur fiche"><b>' + limites + '</b> limité' + (limites > 1 ? 's' : '') + ' à une app</div>'
      + '<div class="pill kdmc-in" data-va="#list"><b>' + withCgu + '</b> CGU acceptées</div>'
      + '<div class="pill kdmc-in" data-va="cat:Historique des connexions"><b>' + hits + '</b> connexions cumulées</div>';
  }
  function presence(accounts) {
    var now = Date.now();
    var on = accounts.filter(function (a) { return a.last_seen && now - a.last_seen < ONLINE_MS; });
    var rec = accounts.filter(function (a) { return a.last_seen && now - a.last_seen >= ONLINE_MS && now - a.last_seen < RECENT_MS; });
    var h = '<h2 class="cat">🟢 Connectés <button class="refresh" id="prefresh" type="button">↻ Rafraîchir</button></h2>'
      + '<div class="stat">'
      + '<div class="pill kdmc-in" data-va="#presence"><b>' + on.length + '</b> en ligne <span style="color:var(--subtle)">vus &lt; 13 min</span></div>'
      + '<div class="pill kdmc-in" data-va="#presence"><b>' + rec.length + '</b> récents <span style="color:var(--subtle)">&lt; 1 h</span></div>'
      + '</div>'
      + (on.length ? '<div>' + on.map(prow).join('') + '</div>'
        : '<div class="msg" style="padding:18px 16px">Personne en ligne à l\'instant.</div>');
    if (rec.length) h += '<h2 class="cat" style="margin-top:14px">🟡 Récents <span style="color:var(--subtle);text-transform:none;letter-spacing:0;font-weight:500">— moins d\'une heure</span></h2><div>' + rec.map(prow).join('') + '</div>';
    return h;
  }
  /* 10.10 (réactivité, mesuré : 1,5 s sans rien à l'écran) : le bouton réagit tout de suite, et revient à la réponse. */
  function wirePresence() {
    var b = document.getElementById('prefresh'); if (!b) return;
    b.addEventListener('click', function () {
      if (b.disabled) return;
      b.disabled = true; b.textContent = '↻ …';
      var rendre = function () { var b2 = document.getElementById('prefresh'); if (b2) { b2.disabled = false; b2.textContent = '↻ Rafraîchir'; } };
      Promise.resolve(loadAccounts(0, true)).then(rendre, rendre);
    });
  }

  /* ---- Historique des connexions : 1 personne (pas de doublon), avec quels sites ---- */
  /* Copie de REPLI (hors-ligne). SOURCE UNIQUE = /apps.json (chargée au boot,
     fusionnée par-dessus). Le test apps-consistency garantit qu'elles ne divergent pas. */
  var APP_NAMES = {
    'cmcteams.kd-mc.com': '📅 CMCteams', 'cmcteams-light.kd-mc.com': '🎯 CMCteams light', 'departs.kd-mc.com': '🎯 CMCteams light',
    'apex-ai.kd-mc.com': '🤖 Apex AI', 'apex-chat.kd-mc.com': '💬 Apex Chat',
    'dashboard.kd-mc.com': '📊 Dashboard', 'sourcing.kd-mc.com': '📦 Sourcing', 'coffre.kd-mc.com': '🔐 Coffre', 'carnet.kd-mc.com': '📒 Mon Carnet',
    'kd-mc.com': '🏠 Portail', 'www.kd-mc.com': '🏠 Portail', 'la-detente.kd-mc.com': '🌿 La Détente', 'chez-lolo.kd-mc.com': '🎨 Chez Lolo', 'bot.kd-mc.com': '🤖 Bot Crypto', 'beatbot.kd-mc.com': '🌊 PoolPilot', 'autorisations.kd-mc.com': '🆔 Autorisations', 'staging.kd-mc.com': '🧪 Staging', 'arbre.kd-mc.com': '🌳 Arbre', 'lingua.kd-mc.com': '🐝 Lingua', 'studio.kd-mc.com': '🎬 Créa Studio', 'cuisine.kd-mc.com': '🍽️ A Cüjina de Mùnegu', 'cocina.kd-mc.com': '🍽️ A Cüjina de Mùnegu', 'cujina.kd-mc.com': '🍽️ A Cüjina de Mùnegu', 'worldmonitor.kd-mc.com': '🌍 World Monitor', 'osint.kd-mc.com': '🔎 OSINT', 'ia.kd-mc.com': '🧠 Outils IA', 'outils.kd-mc.com': '🧰 Mes outils gratuits', 'tor.kd-mc.com': '🧅 Tor en clair', 'shops.kd-mc.com': '🏬 Portail boutiques', 'rotaplan.kd-mc.com': '🗓️ Rotaplan', 'kit.kd-mc.com': '🧰 Kit IA de l\'indépendant', 'croupier.kd-mc.com': '🃏 Devenir croupier', 'javis.kd-mc.com': '🐝 Javis', 'dossiers.kd-mc.com': '🗂️ Dossiers publics'
  };
  try {
    fetch('/apps.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var a = j && j.apps; if (!a) return;
      Object.keys(a).forEach(function (h) { APP_NAMES[h] = (a[h].icon ? a[h].icon + ' ' : '') + (a[h].name || h); });
    }).catch(function () { /* repli intégré */ });
  } catch (e) { /* repli intégré */ }
  /* 05.11 : une app citée dans une ligne (journal, historique) s'ouvre d'un toucher ; un nom qui n'est pas une adresse du domaine reste du texte */
  function lienApp(host, libelle) {
    var h = String(host || '');
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.kd-mc\.com$|^kd-mc\.com$/.test(h)
      ? '<a href="https://' + esc(h) + '/" target="_blank" rel="noopener">' + esc(libelle) + '</a>' : esc(libelle);
  }
  function appName(host) { return APP_NAMES[host] || ('🌐 ' + (host || '?')); }
  function appsSummary(apps) {
    if (!apps) return '—';
    var keys = Object.keys(apps).sort(function (x, y) { return (apps[y].last || 0) - (apps[x].last || 0); });
    if (!keys.length) return '—';
    return keys.map(function (h) { return appName(h) + ' ×' + (apps[h].sessions || 1); }).join(' · ');
  }
  function histRow(a) {
    var hist = a.history || [];
    var tl = hist.length
      ? hist.slice(0, 40).map(function (e) {
        return '<div class="tlrow"' + (a.uid ? ' data-va="fiche:' + esc(a.uid) + '"' : '') + '>' + esc(dt(e.ts)) + ' · <b>' + lienApp(e.app, appName(e.app)) + '</b>'
          + ' · <span class="tdur">⏱ ' + esc(dur((e.end || e.ts) - e.ts)) + '</span>'
          + (e.device ? ' · ' + esc(e.device) : '') + (e.place ? ' · ' + esc(e.place) : '') + '</div>';
      }).join('')
      : '<div class="tlrow" style="color:var(--subtle)">Aucune connexion enregistrée pour l\'instant — l\'historique se remplit à la prochaine connexion.</div>';
    var n = a.hits || 0;
    var total = hist.reduce(function (s, e) { return s + Math.max(0, (e.end || e.ts) - e.ts); }, 0);
    return '<details class="histrow kdmc-card kdmc-in">'
      + '<summary><span class="i">' + esc(ini(a)) + '</span>'
      + '<span class="ct"><span class="n">' + esc(a.name || a.uid) + '</span>'
      + '<span class="d">' + n + ' connexion' + (n > 1 ? 's' : '') + (total ? ' · ⏱ ' + esc(dur(total)) + ' au total' : '') + ' · ' + esc(appsSummary(a.apps)) + '</span></span>'
      + '<span class="when"><span class="kdmc-dot"></span>' + ago(a.last_seen) + '</span></summary>'
      + '<div class="timeline">' + tl + '</div></details>';
  }
  function histSection(accounts) {
    return '<h2 class="cat">🕘 Historique des connexions</h2>'
      + '<input class="search" id="hq" placeholder="🔎 Filtrer (nom, site…)" autocomplete="off" autocapitalize="off">'
      + (accounts.length ? '<div id="histlist">' + accounts.map(histRow).join('') + '</div>'
        : '<div class="msg">Aucune connexion pour l\'instant.</div>');
  }
  function wireHist() {
    var hq = document.getElementById('hq');
    if (hq) hq.addEventListener('input', function () {
      var v = hq.value.toLowerCase(), list = document.querySelectorAll('#histlist .histrow');
      for (var i = 0; i < list.length; i++) list[i].style.display = list[i].textContent.toLowerCase().indexOf(v) >= 0 ? '' : 'none';
    });
  }

  /* Détail par site : nom + dernière fois VU sur ce site (la donnée existait
     déjà dans apps[host].last, elle n'était juste pas affichée). */
  function appsDetail(apps) {
    if (!apps) return '—';
    /* 17.10 (capture de Kevin : « CMCteams light » ×2, « A Cüjina de Mùnegu » ×3 dans la même fiche) : une ligne par APP (les adresses
       d'une même app sont regroupées, connexions additionnées, dernière visite gardée) ; les 5 plus récentes à l'écran, le reste replié. */
    var parNom = {}, ordre = [];
    Object.keys(apps).forEach(function (h) {
      var n = appName(h), a = apps[h] || {};
      if (!parNom[n]) { parNom[n] = { h: h, n: n, s: 0, last: 0 }; ordre.push(n); }
      var g = parNom[n]; g.s += (a.sessions || 1);
      if ((a.last || 0) > g.last) { g.last = a.last || 0; g.h = h; }
    });
    var L = ordre.map(function (n) { return parNom[n]; }).sort(function (x, y) { return y.last - x.last; });
    if (!L.length) return '—';
    var ligne = function (g) {
      /* 16.10 (Kevin : « toutes infos cliquables ») : le nom de l'app ouvre l'app */
      var nom = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.kd-mc\.com$|^kd-mc\.com$/.test(String(g.h)) ? '<a href="https://' + esc(g.h) + '/" target="_blank" rel="noopener">' + esc(g.n) + '</a>' : esc(g.n);
      return nom + ' ×' + g.s + ' <small class="vu">· ' + esc(ago(g.last)) + '</small>';
    };
    var h = L.slice(0, 5).map(ligne).join('<br>');
    if (L.length > 5) h += '<details class="plus"><summary>+ ' + (L.length - 5) + ' autre' + (L.length - 5 > 1 ? 's' : '') + ' site' + (L.length - 5 > 1 ? 's' : '') + '</summary>' + L.slice(5).map(ligne).join('<br>') + '</details>';
    return h;
  }
  /* Renseignements donnés par la personne à sa 1re connexion (light / CMCteams — Kevin
     2026-09-26). Rangés dans SON dossier du domaine, lisibles ici seulement. */
  function ficheRens(f) {
    if (!f || typeof f !== 'object') return '';
    var L = [['matricule', 'Matricule SBM'], ['anneeSbm', 'Entrée à la SBM'], ['anneeJeux', 'Entrée aux jeux'],
      ['poste', 'Poste'], ['telephone', 'Téléphone'], ['email', 'E-mail'], ['dateNaissance', 'Naissance'],
      ['adresse', 'Adresse'], ['usm', 'N° USM']];
    var rows = L.filter(function (x) { return f[x[0]] != null && f[x[0]] !== ''; })
      .map(function (x) { return kvp(x[1], esc(String(f[x[0]]))); });
    if (!rows.length) return '';
    return '<div class="kv"><div style="grid-column:1/-1"><span>📋 Fiche de renseignements'
      + (f.maj ? ' — mise à jour ' + esc(ago(f.maj)) : '') + '</span></div>' + rows.join('') + '</div>';
  }
  /* 8.11 (Kevin : « tout le visuel dans chaque fiche, toutes les infos » + « épuré, simple, intuitif ») : la fiche range TOUT ce que le domaine
     sait de la personne en 4 rubriques repliables — 🪪 Identité · 📈 Activité · 🔐 Droits · 🔑 Code. L'essentiel est sur la ligne fermée
     (nom · dernière connexion · connexions · état du code · ⚠️ si suspecte) ; le détail est un toucher plus bas. Rien n'a été retiré de l'ancienne
     fiche : mêmes champs, mêmes boutons, seulement rangés. Aucune information n'apparaît deux fois. */
  var ADMIN_UID_FICHE = { kdmc_admin: 1, 'kevin-desarzens': 1 };
  function etatCodeCourt(a) {
    if (ADMIN_UID_FICHE[a.uid]) return '🔑 Face ID / code admin';
    return a.code_at ? '🔑 code posé' : '⚠️ sans code';
  }
  function rubrique(cls, titre, resume, corps, attrs) {
    return '<details class="rub ' + cls + '"' + (attrs || '') + '><summary><span class="rt">' + titre + '</span>'
      + (resume ? '<span class="rr">' + resume + '</span>' : '') + '</summary><div class="rc">' + corps + '</div></details>';
  }
  function blocCode(a) {
    if (ADMIN_UID_FICHE[a.uid]) return '<div class="d">Le compte de l\'administrateur s\'ouvre par Face ID ou le code admin, jamais par un code de compte. Rien à régler ici.</div>';
    var u = esc(a.uid);
    return '<div class="codeetat" data-uid="' + u + '">Touche pour lire l\'état du code…</div>'
      + '<div class="codevu" data-uid="' + u + '" hidden></div>'
      + '<div class="coderow"><button class="cbtn" data-act="voir" data-uid="' + u + '" type="button" hidden>👁 Voir le code</button>'
      + '<button class="cbtn" data-act="hasard" data-uid="' + u + '" type="button">🎲 Générer au hasard</button></div>'
      + '<div class="coderow"><input class="codein" data-uid="' + u + '" type="text" inputmode="numeric" autocomplete="off" maxlength="64" placeholder="Nouveau code (6 caractères min.)" aria-label="Nouveau code">'
      + '<button class="cbtn" data-act="poser" data-uid="' + u + '" type="button">✍️ Poser ce code</button></div>'
      + '<div class="coderow"><button class="cbtn cdanger" data-act="effacer" data-uid="' + u + '" type="button">🧹 Effacer (la personne en choisit un)</button>'
      + '<a class="cbtn ctel" data-uid="' + u + '" hidden>📞 Appeler pour dicter le code</a></div>'
      + '<div class="codemsg" data-uid="' + u + '" role="status" aria-live="polite"></div>';
  }
  function fiche(a) {
    var places = (a.places || []).map(esc).join(' · ') || esc(a.last_place || '—');
    var devs = (a.devices || []).map(esc).join(' · ') || esc(a.last_device || '—');
    var anom = a.anomaly && a.anomaly.at
      ? '<div class="anom">⚠️ Connexion suspecte — <b>' + esc(a.anomaly.from || '?') + ' → ' + esc(a.anomaly.to || '?') + '</b> en ' + esc(String(a.anomaly.mins || '?')) + ' min · ' + esc(ago(a.anomaly.at)) + '</div>'
      : '';
    var etatCompte = a.attente_admin === 'refuse' ? '🚫 refusé' : (a.attente_admin ? '⏳ en attente de validation' : '✅ ouvert');
    /* 16.10 nuit (Kevin : « Ferme les fiches par défaut, ça prend trop de place, et fais plus lisible ») : une fiche est une ligne ; tout le détail
       s'ouvre d'un toucher. Une fiche visée (#fiche-<uid>, « Sa fiche admin ») s'ouvre toute seule (tableau.js, aller()). */
    var identite = '<div class="kv">'
      + kvp('Nom', esc(a.name || '—'))
      + kvp('Identifiant', esc(a.uid))
      + kvp('Compte créé', dt(a.created), 'journal:' + a.uid)
      + kvp('CGU acceptée', a.cgu_at ? dt(a.cgu_at) : '—', 'journal:' + a.uid)
      + kvp('État du compte', etatCompte)
      + (a.externe ? kvp('Type', 'Compte invité (créé par toi)') : '')
      + '</div>' + ficheRens(a.fiche)
      /* 21.11 (pont 2989) : le matricule SBM n'était qu'affiché — un matricule retrouvé ne pouvait pas être rangé. Un champ, un bouton, un message. */
      + '<div class="coderow"><input class="matin" data-uid="' + esc(a.uid) + '" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" placeholder="Matricule SBM (U12345)" aria-label="Matricule SBM" value="' + esc((a.fiche && a.fiche.matricule) || '') + '">'
      + '<button class="matbtn" data-act="matricule" data-uid="' + esc(a.uid) + '" type="button">🪪 Enregistrer le matricule</button></div>'
      /* 22.11 (Kevin : « oui entre ») : un matricule posé par toi est montré à la personne à sa prochaine ouverture de CMCteams / la light ; elle confirme ou corrige, et elle entre dans tous les cas. */
      + '<label class="matconf"><input class="matchk" data-uid="' + esc(a.uid) + '" type="checkbox"' + ((a.fiche && a.fiche.matricule && a.fiche.matriculeAConfirmer !== true) ? '' : ' checked') + '> À faire confirmer par la personne à sa prochaine connexion</label>'
      + ((a.fiche && a.fiche.matricule && a.fiche.matriculeAConfirmer === true) ? '<div class="matetat">⏳ En attente de sa confirmation (elle entre quand même).</div>' : '')
      + '<div class="matmsg" data-uid="' + esc(a.uid) + '" role="status" aria-live="polite"></div>';
    /* 18.11 (audit) : « Connexions / Appareils / Lieux » menaient au Journal ADMIN, qui ne contient pas les connexions (« aucun événement »).
       Ils ouvrent maintenant le Journal du domaine filtré sur CETTE personne (connexions, pages, lieux, appareils, enregistrements), le plus récent en haut. */
    var activite = '<div class="kv">'
      + kvp('Connexions', String(a.hits || 0), 'fil:' + a.uid + '|' + (a.name || ''))
      + kvp('Dernière connexion', dt(a.last_seen), 'fil:' + a.uid + '|' + (a.name || ''))
      + kvp('Sites utilisés', appsDetail(a.apps))
      + kvp('Appareils', devs, 'fil:' + a.uid + '|' + (a.name || ''))
      + kvp('Lieux', places, 'fil:' + a.uid + '|' + (a.name || ''))
      + '</div>';
    var droits = blocAcces(a)
      + '<button class="etatcompte" data-uid="' + esc(a.uid) + '" type="button" title="Dit pourquoi cette personne est bloquée (ou pas), et permet de l\'ouvrir.">🔎 État du compte</button>'
      + '<div class="etatbox" data-uid="' + esc(a.uid) + '" hidden></div>'
      + '<button class="revoke" data-uid="' + esc(a.uid) + '" type="button" '
      + 'title="Coupe toutes ses sessions ouvertes (appareil perdu/volé). Il pourra se reconnecter normalement.">🚪 Déconnecter partout</button>';
    var nbApps = a.apps ? Object.keys(a.apps).length : 0;
    return '<details class="kdmc-card kdmc-in fiche" id="fiche-' + esc(a.uid) + '">'
      + '<summary class="fhead"><span class="fqui"><h3>' + esc(a.name || a.uid) + '</h3>'
      + '<span class="fres">' + esc(ago(a.last_seen)) + ' · ' + (a.hits || 0) + ' connexion' + ((a.hits || 0) > 1 ? 's' : '') + ' · ' + etatCodeCourt(a) + (a.anomaly && a.anomaly.at ? ' · <b class="fsusp">⚠️ suspecte</b>' : '') + '</span></span>'
      + '<span class="fchev" aria-hidden="true">›</span></summary>'
      /* 18.11 (audit d'amélioration : « voir ce qu'une personne a fait » = 3 à 5 touchers, caché derrière « Connexions › ») : un bouton en tête de fiche */
      + '<div class="fcorps"><button class="savacc tout-fait" type="button" data-va="fil:' + esc(a.uid) + '|' + esc(a.name || '') + '" style="margin:6px 0 8px;width:100%">🕘 Tout ce qu\'elle a fait (le plus récent en haut)</button>'
      + '<div class="uid">' + esc(a.uid) + ' · <span class="lien-info" data-va="journal:' + esc(a.uid) + '">alertes admin</span></div>'
      + anom
      + (a.uid === 'kdmc_admin' ? '' : '<button class="savacc ouvrir-compte" data-uid="' + esc(a.uid) + '" type="button" style="margin:6px 0 10px" title="Ouvre ce compte : la personne n\'attend plus ton accord.">✅ Ouvrir ce compte</button>')
      + rubrique('rub-id', '🪪 Identité', esc(etatCompte), identite)
      + rubrique('rub-act', '📈 Activité', nbApps + ' app' + (nbApps > 1 ? 's' : ''), activite)
      + rubrique('rub-droits', '🔐 Droits', '', droits)
      + rubrique('rub-code', '🔑 Code', esc(etatCodeCourt(a).replace(/^🔑 |^⚠️ /, '')), blocCode(a), ' data-uid="' + esc(a.uid) + '"')
      + '</div></details>';
  }
  /* ---- 🔑 Code (Kevin 7.11, « Code posé par l'admin, relisible ») : voir · poser · hasard · effacer. Le DOMAINE juge et garde (copie chiffrée) ;
     ici rien n'est gardé : un code affiché s'efface de l'écran après 30 s. */
  var CODE_MINUTEURS = {};
  function codeMontrer(uid, code, titre) {
    var vu = document.querySelector('.codevu[data-uid="' + uid + '"]'); if (!vu) return;
    vu.hidden = false;
    vu.innerHTML = '<span class="d">' + esc(titre) + '</span><b class="codeclair">' + esc(code) + '</b><span class="d">Disparaît de l\'écran dans 30 s.</span>';
    clearTimeout(CODE_MINUTEURS[uid]);
    CODE_MINUTEURS[uid] = setTimeout(function () { vu.innerHTML = ''; vu.hidden = true; }, 30000);
  }
  function codeLire(uid) {
    var etat = document.querySelector('.codeetat[data-uid="' + uid + '"]'); if (!etat) return;
    fetch('/__admin/code-voir?uid=' + encodeURIComponent(uid), { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) { etat.textContent = '⚠️ ' + ((j && j.reason === 'need_admin_code') ? 'Reconnecte-toi en admin.' : 'État illisible — réessaie.'); return; }
        var lignes = { admin_pose: '✅ Code posé par toi : tu peux le revoir.', personne: '🔒 Code choisi par la personne : personne ne peut le lire, même toi.', aucun: '⚠️ Pas de code : pose-lui en un, ou elle en choisira un.', admin: j.message || '' };
        etat.innerHTML = esc(lignes[j.etat] || j.message || '')
          + '<br><span class="d">' + (j.email_masque ? '« Code oublié ? » marche : lien envoyé à ' + esc(j.email_masque) + '.' : 'Pas d\'e-mail : « Code oublié ? » ne peut rien envoyer — dicte-lui un code.') + '</span>';
        var bv = document.querySelector('.cbtn[data-act="voir"][data-uid="' + uid + '"]'); if (bv) bv.hidden = !j.lisible;
        var court = { admin_pose: 'posé par toi', personne: 'choisi par la personne', aucun: 'sans code' }[j.etat];
        var rr = document.querySelector('.rub-code[data-uid="' + uid + '"] > summary .rr'); if (rr && court) rr.textContent = court;
        var tel = document.querySelector('.ctel[data-uid="' + uid + '"]');
        if (tel) { if (j.telephone) { tel.href = 'tel:' + String(j.telephone).replace(/[^+0-9]/g, ''); tel.hidden = false; tel.textContent = '📞 Appeler pour dicter (' + j.telephone + ')'; } else tel.hidden = true; }
      })
      .catch(function () { etat.textContent = '⚠️ Réseau — réessaie.'; });
  }
  /* 21.11 (pont 2989) : enregistrer le matricule SBM tapé dans la rubrique Identité. Vide = effacer (confirmé). */
  function wireMatricule() {
    var list = document.getElementById('list');
    if (!list || list.__mat) return; list.__mat = true;
    list.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button.matbtn') : null;
      if (!b) return;
      var uid = b.getAttribute('data-uid') || '';
      var inp = list.querySelector('.matin[data-uid="' + uid + '"]'), msg = list.querySelector('.matmsg[data-uid="' + uid + '"]');
      var dire = function (t) { if (msg) msg.textContent = t; };
      var m = inp ? inp.value.replace(/\s+/g, '').toUpperCase() : '';
      var chk = list.querySelector('.matchk[data-uid="' + uid + '"]');
      if (m && !/^U\d{3,6}$/.test(m)) { dire('⚠️ Un matricule SBM s\'écrit U puis 3 à 6 chiffres (exemple : U12345).'); return; }
      if (!m && !confirm('Effacer son matricule SBM ?')) return;
      b.disabled = true; dire('…');
      fetch('/__admin/matricule', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uid: uid, matricule: m, a_confirmer: !chk || chk.checked }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          b.disabled = false;
          if (!j || !j.ok) { dire('⚠️ ' + ((j && j.message) || (j && j.reason === 'need_admin_code' ? 'Reconnecte-toi en admin.' : 'Échec — réessaie.'))); return; }
          if (inp) inp.value = j.matricule || '';
          dire(j.inchange ? '✅ Déjà enregistré.' : (j.matricule ? '✅ Matricule ' + j.matricule + ' enregistré.' + (j.a_confirmer ? ' La personne le confirmera à sa prochaine connexion.' : '') : '✅ Matricule effacé.'));
        })
        .catch(function () { b.disabled = false; dire('⚠️ Réseau — réessaie.'); });
    });
  }
  function wireCode() {
    var list = document.getElementById('list');
    if (!list || list.__code) return; list.__code = true;
    list.addEventListener('toggle', function (e) {
      var d = e.target; if (!d || !d.classList || !d.classList.contains('rub-code') || !d.open) return;
      codeLire(d.getAttribute('data-uid') || '');
    }, true);
    list.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button.cbtn') : null;
      if (!b) return;
      var uid = b.getAttribute('data-uid') || '', act = b.getAttribute('data-act');
      var msg = document.querySelector('.codemsg[data-uid="' + uid + '"]');
      var dire = function (t) { if (msg) msg.textContent = t; };
      var H = Object.assign({ 'content-type': 'application/json' }, adminHeaders());
      var fin = function () { b.disabled = false; };
      if (act === 'voir') {
        b.disabled = true;
        return fetch('/__admin/code-voir?uid=' + encodeURIComponent(uid) + '&montrer=1', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
          .then(function (r) { return r.json(); })
          .then(function (j) { fin(); if (j && j.code) { codeMontrer(uid, j.code, 'Son code :'); dire(''); } else dire('⚠️ Ce code ne se lit pas.'); })
          .catch(function () { fin(); dire('⚠️ Réseau — réessaie.'); });
      }
      var corps = { uid: uid };
      if (act === 'poser') {
        var inp = document.querySelector('.codein[data-uid="' + uid + '"]');
        var c = inp ? inp.value.trim() : '';
        if (c.length < 6) { dire('⚠️ Le code doit faire au moins 6 caractères.'); return; }
        corps.code = c;
      }
      if (act === 'effacer' && !confirm('Effacer son code ?\n\nSon code actuel ne marchera plus ; elle en choisira un nouveau à sa prochaine connexion.')) return;
      if ((act === 'poser' || act === 'hasard') && !confirm('Remplacer son code ?\n\nL\'ancien ne marchera plus, dans toutes les apps.')) return;
      b.disabled = true; dire('…');
      fetch(act === 'effacer' ? '/__admin/code' : '/__admin/code-poser', { method: 'POST', credentials: 'include', headers: H, body: JSON.stringify(corps) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          fin();
          if (!j || !j.ok) { dire('⚠️ ' + ((j && j.message) || (j && j.reason === 'need_admin_code' ? 'Reconnecte-toi en admin.' : 'Échec — réessaie.'))); return; }
          var inp2 = document.querySelector('.codein[data-uid="' + uid + '"]'); if (inp2) inp2.value = '';
          if (j.code) { codeMontrer(uid, j.code, j.au_hasard ? 'Nouveau code tiré au hasard :' : 'Nouveau code :'); dire('✅ Enregistré. Donne-le à la personne : il marche tout de suite.'); }
          else { dire('✅ Code effacé.'); var vu0 = document.querySelector('.codevu[data-uid="' + uid + '"]'); if (vu0) { clearTimeout(CODE_MINUTEURS[uid]); vu0.innerHTML = ''; vu0.hidden = true; } }
          codeLire(uid);
        })
        .catch(function () { fin(); dire('⚠️ Réseau — réessaie.'); });
    });
  }

  /* ---- Où cette personne a le droit d'aller (Kevin 2026-09-15) -------------
     « Quelqu'un d'extérieur peut s'enregistrer et être seulement dans une app,
     d'autres font partie du domaine entier […] admin possibilité de bloquer
     dans une app. » Ici c'est LE bouton qui décide — le routeur applique.
     Deux réglages séparés, parce qu'ils répondent à deux questions différentes :
       · la PORTÉE  = « où elle a le droit d'être »
       · la FERMETURE = « sauf ici » (marche même en portée domaine)
     Mélanger les deux dans une seule liste de cases rend le sens ambigu (la même
     case voudrait dire « ouvre » ou « ferme » selon le réglage d'à côté). */
  var APPS_LISTE = [];
  function chip(uid, groupe, app, coche) {
    var id = 'acc-' + groupe + '-' + uid + '-' + app;
    return '<label class="chipacc" for="' + esc(id) + '">'
      + '<input type="checkbox" id="' + esc(id) + '" data-grp="' + groupe + '" data-app="' + esc(app) + '"'
      + (coche ? ' checked' : '') + '> ' + esc(app) + '</label>';
  }
  function blocAcces(a) {
    if (!APPS_LISTE.length) return '';
    var portee = a.portee === 'app' ? 'app' : 'domaine';
    var acces = a.acces || [], bloque = a.bloque || [], roles = Array.isArray(a.roles) ? a.roles : [];
    var resume = portee === 'domaine'
      ? ('Tout le domaine' + (bloque.length ? ' · sauf ' + esc(bloque.join(', ')) : ''))
      : (acces.length ? esc(acces.join(', ')) : '⚠️ aucune app');
    if (roles.indexOf('shops') >= 0) resume += ' · 🛍 boutiques';
    return '<details class="acces" data-uid="' + esc(a.uid) + '">'
      + '<summary>🔐 Où elle peut aller <b>' + resume + '</b></summary>'
      + '<div class="accbody">'
      + '<label class="accradio"><input type="radio" name="p-' + esc(a.uid) + '" data-portee="domaine"'
      + (portee === 'domaine' ? ' checked' : '') + '> Partout dans le domaine <span class="d">(la partie admin reste réservée)</span></label>'
      + '<label class="accradio"><input type="radio" name="p-' + esc(a.uid) + '" data-portee="app"'
      + (portee === 'app' ? ' checked' : '') + '> Seulement les applications cochées</label>'
      + '<div class="chips grpacces">' + APPS_LISTE.map(function (x) { return chip(a.uid, 'acces', x, acces.indexOf(x) >= 0); }).join('') + '</div>'
      /* Le rôle « shops » (25.10, pont 1044) : sans cette case, il n'y avait aucun écran pour voir ni poser le droit qui ouvre
         l'admin de Chez Lolo, La Détente, Sourcing et le tableau des boutiques. Le domaine l'exige en plus du code prouvé. */
      + '<label class="accradio"><input type="checkbox" data-role="shops"' + (roles.indexOf('shops') >= 0 ? ' checked' : '')
      /* 25.10 (capture iPhone de Kevin) : le titre et l'explication étaient deux colonnes serrées ; l'explication passe SOUS le titre */
      + '> <span class="rolelib">🛍 Gère les boutiques<span class="d" style="display:block">Chez Lolo, La Détente, Sourcing, Tableau</span></span></label>'
      + '<details class="sousbloc"><summary>🚫 Fermer une application précise</summary>'
      + '<div class="d">Marche même si la personne a accès à tout le domaine.</div>'
      + '<div class="chips">' + APPS_LISTE.map(function (x) { return chip(a.uid, 'bloque', x, bloque.indexOf(x) >= 0); }).join('') + '</div>'
      + '</details>'
      + '<button class="savacc" data-uid="' + esc(a.uid) + '" type="button">💾 Enregistrer</button>'
      + '<span class="accmsg"></span>'
      + '</div></details>';
  }
  function wireAcces() {
    var list = document.getElementById('list');
    if (!list) return;
    /* Les cases « autorisée » n'ont de sens qu'en portée « une app » : on les
       grise sinon, pour qu'on ne coche pas quelque chose qui ne servira à rien. */
    function majEtat(box) {
      var app = box.querySelector('input[data-portee="app"]');
      var chips = box.querySelector('.grpacces');
      if (!app || !chips) return;
      chips.style.opacity = app.checked ? '1' : '.45';
      var ins = chips.querySelectorAll('input');
      for (var i = 0; i < ins.length; i++) ins[i].disabled = !app.checked;
    }
    var boxes = list.querySelectorAll('details.acces');
    for (var i = 0; i < boxes.length; i++) majEtat(boxes[i]);
    list.addEventListener('change', function (e) {
      var box = e.target && e.target.closest ? e.target.closest('details.acces') : null;
      if (box) majEtat(box);
    });
    list.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.savacc') : null;
      if (!b) return;
      var box = b.closest('details.acces'), uid = b.getAttribute('data-uid') || '';
      var portee = box.querySelector('input[data-portee="app"]').checked ? 'app' : 'domaine';
      var lu = function (grp) {
        var out = [], ins = box.querySelectorAll('input[data-grp="' + grp + '"]');
        for (var i = 0; i < ins.length; i++) if (ins[i].checked) out.push(ins[i].getAttribute('data-app'));
        return out;
      };
      var acces = lu('acces'), bloque = lu('bloque');
      var caseShops = box.querySelector('input[data-role="shops"]');
      var roles = caseShops && caseShops.checked ? ['shops'] : [];
      var msg = box.querySelector('.accmsg');
      /* On prévient AVANT d'enregistrer : « une app » sans app cochée = la
         personne n'a plus accès à rien, et elle ne comprendrait pas pourquoi. */
      if (portee === 'app' && !acces.length) {
        msg.textContent = '⚠️ Coche au moins une application.';
        return;
      }
      b.disabled = true; msg.textContent = '…';
      fetch('/__admin/acces', {
        method: 'POST', credentials: 'include',
        headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()),
        body: JSON.stringify({ uid: uid, portee: portee, acces: acces, bloque: bloque, roles: roles }),
      })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          b.disabled = false;
          if (j && j.ok) {
            msg.textContent = '✅ Enregistré';
            var s = box.querySelector('summary b');
            if (s) s.textContent = portee === 'domaine'
              ? ('Tout le domaine' + (bloque.length ? ' · sauf ' + bloque.join(', ') : ''))
              : acces.join(', ');
            if (s && roles.length) s.textContent += ' · 🛍 boutiques';
            loadAudit();
          } else msg.textContent = '⚠️ ' + ((j && j.reason) || 'Échec — réessaie');
        })
        .catch(function () { b.disabled = false; msg.textContent = '⚠️ Réseau — réessaie'; });
    });
  }
  /* → une promesse qui ne rejette jamais (section optionnelle : sans la liste, le bloc ne s'affiche pas). */
  function chargerApps() {
    /* les deux lectures partent ENSEMBLE (réactivité : jamais une file d'attente de plus) */
    var fermees = fetch('/__admin/apps-fermees', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { FERMEES_GEN = j.fermees || []; FERMEES_DEPUIS = j.depuis || {}; } })
      .catch(function () { /* fail-open */ });
    return fetch('/__admin/acces', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.apps) APPS_LISTE = j.apps; })
      /* 25.10 (pont 1077) : au premier chargement chez Kevin, cette lecture partait AVANT le laissez-passer admin (403) et la promesse
         gardée en mémoire ne repartait jamais → aucune fiche n'avait « Où elle peut aller ». Liste vide = on relira au prochain chargement. */
      .then(function () { if (!APPS_LISTE.length) _appsP = null; return fermees; })
      .catch(function () { _appsP = null; /* fail-open */ });
  }
  /* ---- Fermer une ou plusieurs apps POUR TOUT LE MONDE (Kevin 13.10 : « je peux bloquer un ou plusieurs sites, général et individuel »).
     Général = ici (une liste pour tout le domaine, l'admin entre toujours) ; individuel = « 🚫 Fermer une application précise » sur chaque fiche. */
  var FERMEES_GEN = [], FERMEES_DEPUIS = {};   /* { app: moment de la fermeture } — rangé par le domaine (le journal admin ne garde que 200 lignes) */
  /* 18.11 (Kevin : « possible 1 clic ouvert fermé pour tous, général, sur chaque app de mon domaine ») : UN bouton par app, qui dit son état et le change au
     toucher — plus de cases à cocher ni de bouton « Enregistrer ». Le domaine ne modifie que l'app touchée (/__admin/app-bascule). */
  function boutonBascule(x) {
    var f = FERMEES_GEN.indexOf(x) >= 0;
    return '<button type="button" class="bascule' + (f ? ' fermee' : '') + '" data-bascule="' + esc(x) + '" aria-pressed="' + (f ? 'true' : 'false') + '">'
      + '<span class="e" aria-hidden="true">' + (f ? '🔒' : '🔓') + '</span><span class="n">' + esc(x) + '</span><span class="s">' + (f ? 'fermée pour tous' : 'ouverte') + '</span></button>';
  }
  function blocFermees() {
    if (!APPS_LISTE.length) return '';
    var apps = APPS_LISTE.filter(function (x) { return x !== 'portail'; });
    return '<details class="fermgen" id="fermgen" open>'
      + '<summary>🚧 Ouvrir / fermer une app pour tout le monde <b>' + (FERMEES_GEN.length ? esc(FERMEES_GEN.join(', ')) : 'aucune fermée') + '</b></summary>'
      + '<div class="accbody"><div class="d">Touche une app : elle se ferme pour tout le monde (sauf toi), touche encore : elle rouvre. C\'est immédiat. Pour fermer une app à UNE personne seulement, ouvre sa fiche.</div>'
      + '<div class="bascules">' + apps.map(boutonBascule).join('') + '</div>'
      + '<span class="accmsg" id="fermgen-msg" role="status"></span></div></details>';
  }
  /* ---- Créer un compte INVITÉ (Kevin 13.10 : « un compte pour une personne qui ne fera peut-être pas partie du casino… accès au planning, aux départs, à MC Lite, à CMC Teams, et tout le domaine public sauf les admins ») ----
     Prénom + nom + code (+ téléphone facultatif) → POST /__admin/compte-invite. Le code n'est jamais gardé ici : on le voit UNE fois pour le donner à la personne. */
  var MSG_INVITE = { prenom_nom_requis: 'Il faut un prénom ET un nom (au moins 2 lettres chacun).', nom_reserve: 'Ce nom est réservé à l\'administrateur.',
    code_invalide: 'Le code doit faire au moins 6 caractères.', telephone_invalide: 'Numéro de téléphone mal écrit (ex. +377 06 12 34 56).',
    deja_existe: 'Ce prénom et ce nom ont déjà un compte.', telephone_requis: 'Le téléphone est obligatoire : tape le numéro (ex. +377 06 12 34 56).', whatsapp_pas_pret: 'WhatsApp n\'est pas encore branché sur le domaine : tape le numéro toi-même.', indisponible: 'Le registre est indisponible, réessaie dans un instant.', need_admin_code: 'Reconnecte-toi en admin puis réessaie.' };
  function blocCreer() {
    return '<details class="fermgen" id="creer-invite">'
      + '<summary>➕ Créer un compte pour une personne (invitée, même hors casino)</summary>'
      + '<div class="accbody"><div class="d">La personne n\'a pas besoin d\'être dans le planning ni d\'avoir un matricule SBM. Elle aura le planning, les départs, MC Lite, CMC Teams et tout le domaine public — jamais ta partie admin. Elle se connecte avec ce nom et ce code, accepte les conditions une seule fois, puis entre dans l\'app de son choix.</div>'
      + '<input class="search" id="cinv-prenom" placeholder="Prénom" autocomplete="off" autocapitalize="words">'
      + '<input class="search" id="cinv-nom" placeholder="Nom" autocomplete="off" autocapitalize="words">'
      + '<input class="search" id="cinv-code" placeholder="Code (6 caractères ou plus)" autocomplete="off" autocapitalize="off">'
      + '<div class="d" style="margin-top:8px"><b>📱 Téléphone obligatoire</b></div>'
      /* WhatsApp mis de côté (Kevin 13.10 : « mets de côté la validation WhatsApp tant que je l'ai pas faite, enlève-la du visuel ») : le choix n'apparaît QUE quand le domaine a WhatsApp branché */
      + '<div id="cinv-modes" hidden>'
      + '<label class="chipacc" for="cinv-mode-saisi" style="display:flex;margin:4px 0"><input type="radio" name="cinv-mode" id="cinv-mode-saisi" value="saisi" checked> <span>📝 Je tape le numéro maintenant</span></label>'
      + '<label class="chipacc" for="cinv-mode-wa" id="cinv-wa-lbl" style="display:flex;margin:4px 0"><input type="radio" name="cinv-mode" id="cinv-mode-wa" value="whatsapp"> <span>💬 La personne le confirme elle-même par WhatsApp (rien ne s\'ouvre avant)</span></label>'
      + '</div>'
      + '<input class="search" id="cinv-tel" placeholder="Téléphone (ex. +377 06 12 34 56)" autocomplete="off" inputmode="tel">'
      + '<div><button class="savacc" id="cinv-gen" type="button">🎲 Choisir un code</button> <button class="savacc" id="cinv-go" type="button">➕ Créer le compte</button></div>'
      + '<span class="accmsg" id="cinv-msg"></span></div></details>';
  }
  function wireCreer() {
    var go = document.getElementById('cinv-go'), gen = document.getElementById('cinv-gen');
    if (!go) return;
    function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
    /* WhatsApp branché sur le domaine ? sinon l'option est grisée (le domaine la refuserait de toute façon) */
    function modeWa() { var e = document.getElementById('cinv-mode-wa'); return !!(e && e.checked); }
    function majMode() { var t = document.getElementById('cinv-tel'); if (t) t.style.display = modeWa() ? 'none' : ''; }
    [document.getElementById('cinv-mode-saisi'), document.getElementById('cinv-mode-wa')].forEach(function (e) { if (e) e.addEventListener('change', majMode); });
    fetch('/__sso/tel/etat', { credentials: 'include', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = document.getElementById('cinv-modes');
      if (j && j.pret && m) m.hidden = false;   /* WhatsApp branché : le 2e choix apparaît ; sinon rien de WhatsApp à l'écran, le numéro tapé est cru */
    }).catch(function () { /* domaine muet : pas de choix WhatsApp */ });
    gen.addEventListener('click', function () {
      var t = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(t);
      document.getElementById('cinv-code').value = String(10000000 + (t[0] % 90000000));
    });
    go.addEventListener('click', function () {
      var msg = document.getElementById('cinv-msg'), code = val('cinv-code'), prenom = val('cinv-prenom'), nom = val('cinv-nom');
      if (!prenom || !nom) { msg.textContent = '⚠️ ' + MSG_INVITE.prenom_nom_requis; return; }
      if (code.length < 6) { msg.textContent = '⚠️ ' + MSG_INVITE.code_invalide; return; }
      if (!modeWa() && !val('cinv-tel')) { msg.textContent = '⚠️ ' + MSG_INVITE.telephone_requis; return; }
      go.disabled = true; msg.textContent = '…';
      fetch('/__admin/compte-invite', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()),
        body: JSON.stringify({ prenom: prenom, nom: nom, code: code, tel_mode: modeWa() ? 'whatsapp' : 'saisi', telephone: modeWa() ? '' : val('cinv-tel') }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          go.disabled = false;
          if (j && j.ok) {
            msg.textContent = '✅ Compte créé pour ' + (j.name || prenom + ' ' + nom) + '. Donne-lui son nom complet et ce code : ' + code + ' — il ne sera plus affiché.' + (modeWa() ? ' À sa première connexion elle confirmera son téléphone par WhatsApp.' : '');
            ['cinv-prenom', 'cinv-nom', 'cinv-code', 'cinv-tel'].forEach(function (id) { var e = document.getElementById(id); if (e) e.value = ''; });
            /* pas de rechargement de la liste ici : il reconstruirait l'écran et effacerait le code à transmettre ; la fiche apparaît au prochain « ↻ Rafraîchir » */
          } else msg.textContent = '⚠️ ' + ((j && MSG_INVITE[j.reason]) || 'Impossible de créer le compte pour le moment.');
        })
        .catch(function () { go.disabled = false; msg.textContent = '⚠️ Réseau — réessaie'; });
    });
  }
  /* ---- Fermer / rouvrir des apps à UNE ou PLUSIEURS personnes d'un coup (Kevin 13.10 : « pour une seule personne comme plusieurs ») ---- */
  /* PURES : nom affiché avec ses majuscules (un mot tout en minuscules prend la sienne ; le reste n'est pas touché) ; clé de comparaison de deux noms */
  function nomBeau(n) { return String(n || '').replace(/(^|[\s'’-])([a-zà-ÿ])([a-zà-ÿ]*)(?=$|[\s'’-])/g, function (m, a, b, c) { return a + b.toUpperCase() + c; }); }
  function cleNom(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function blocLot(accounts) {
    if (!APPS_LISTE.length || !accounts || !accounts.length) return '';
    var apps = APPS_LISTE.filter(function (x) { return x !== 'portail'; });
    var pers = accounts.filter(function (a) { return a && a.uid && a.uid !== 'kdmc_admin'; }).sort(function (x, y) { return String(x.name || x.uid).localeCompare(String(y.name || y.uid), 'fr'); });
    /* 12.11 (capture de Kevin : « kevin Desarzens » DEUX fois, impossible de savoir lequel cocher) : deux comptes qui portent le même nom affichent leur identifiant ;
       et un prénom saisi sans majuscule (« jonathan ») s'affiche avec la sienne — l'affichage seulement, la fiche n'est pas touchée. */
    var compte = {}; pers.forEach(function (a) { var k = cleNom(a.name || a.uid); compte[k] = (compte[k] || 0) + 1; });
    return '<details class="fermgen" id="fermlot">'
      + '<summary>🚫 Fermer ou rouvrir des applications à une ou plusieurs personnes</summary>'
      + '<div class="accbody"><div class="d">1) Coche les applications · 2) Coche les personnes · 3) Ferme ou rouvre. On ajoute (ou on retire) seulement ces apps : le reste de leurs réglages ne bouge pas.</div>'
      + '<div class="chips">' + apps.map(function (x) { return chip('lot', 'lotapp', x, false); }).join('') + '</div>'
      + '<input class="search" id="lot-q" placeholder="🔎 Chercher une personne…" autocomplete="off" autocapitalize="off">'
      + '<div id="lot-pers" style="max-height:260px;overflow:auto;-webkit-overflow-scrolling:touch">'
      + pers.map(function (a) { var id = 'lotp-' + a.uid; return '<label class="chipacc" for="' + esc(id) + '" data-nom="' + esc(String(a.name || a.uid).toLowerCase()) + '" style="display:flex;margin:4px 0"><input type="checkbox" id="' + esc(id) + '" data-grp="lotpers" data-uid="' + esc(a.uid) + '"> ' + esc(nomBeau(a.name || a.uid)) + (compte[cleNom(a.name || a.uid)] > 1 ? ' <span class="d" data-doublon="1" style="margin-left:6px">· compte ' + esc(a.uid) + '</span>' : '') + '</label>'; }).join('')
      + '</div>'
      + '<div><button class="savacc" id="lot-fermer" type="button">🚫 Fermer ces apps à ces personnes</button> <button class="savacc" id="lot-rouvrir" type="button">✅ Rouvrir</button></div>'
      + '<span class="accmsg" id="lot-msg"></span></div></details>';
  }
  function wireLot() {
    var q = document.getElementById('lot-q'), fer = document.getElementById('lot-fermer'), rou = document.getElementById('lot-rouvrir');
    if (!fer) return;
    if (q) q.addEventListener('input', function () {
      var v = q.value.toLowerCase(), ls = document.querySelectorAll('#lot-pers label');
      for (var i = 0; i < ls.length; i++) ls[i].style.display = ls[i].getAttribute('data-nom').indexOf(v) >= 0 ? 'flex' : 'none';
    });
    function coches(sel, attr) { var out = [], ins = document.querySelectorAll(sel); for (var i = 0; i < ins.length; i++) if (ins[i].checked) out.push(ins[i].getAttribute(attr)); return out; }
    function agir(action) {
      var apps = coches('#fermlot input[data-grp="lotapp"]', 'data-app'), uids = coches('#fermlot input[data-grp="lotpers"]', 'data-uid'), msg = document.getElementById('lot-msg');
      if (!apps.length) { msg.textContent = '⚠️ Coche au moins une application.'; return; }
      if (!uids.length) { msg.textContent = '⚠️ Coche au moins une personne.'; return; }
      fer.disabled = rou.disabled = true; msg.textContent = '…';
      fetch('/__admin/acces-lot', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uids: uids, apps: apps, action: action }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          fer.disabled = rou.disabled = false;
          if (j && j.ok) msg.textContent = '✅ ' + (action === 'fermer' ? 'Fermé' : 'Rouvert') + ' : ' + apps.join(', ') + ' pour ' + j.faits.length + ' personne' + (j.faits.length > 1 ? 's' : '') + (j.absents && j.absents.length ? ' · ' + j.absents.length + ' introuvable(s)' : '');
          else msg.textContent = '⚠️ ' + ((j && (j.reason || j.message)) || 'refusé');
        })
        .catch(function () { fer.disabled = rou.disabled = false; msg.textContent = '⚠️ Réseau — réessaie'; });
    }
    fer.addEventListener('click', function () { agir('fermer'); });
    rou.addEventListener('click', function () { agir('rouvrir'); });
  }
  /* ---- Interrupteurs « Ouvert à tous » des outils admin d'abord (Kevin 29.10) ---- */
  function wireOutils() {
    var bs = document.querySelectorAll('button.ouvtous[data-outil]:not([data-cable])');
    if (!bs.length) return;
    function peindre(b, ouvert) {
      b.setAttribute('aria-checked', ouvert ? 'true' : 'false'); b.classList.toggle('on', !!ouvert);
      b.querySelector('.lb').textContent = ouvert ? '🌍 Ouvert à tous' : '🔒 Toi seul';
    }
    fetch('/__admin/outils-ouverts', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) return;
        Array.prototype.forEach.call(bs, function (b) { peindre(b, (j.ouverts || []).indexOf(b.getAttribute('data-outil')) >= 0); b.disabled = false; });
      }).catch(function () { /* hors ligne : l'interrupteur reste gris */ });
    Array.prototype.forEach.call(bs, function (b) {
      b.setAttribute('data-cable', '1');
      b.addEventListener('click', function () {
        var veut = b.getAttribute('aria-checked') !== 'true';
        b.disabled = true; b.querySelector('.lb').textContent = '…';
        fetch('/__admin/outils-ouverts', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ id: b.getAttribute('data-outil'), ouvert: veut }) })
          .then(function (r) { return r.json(); })
          .then(function (j) { b.disabled = false; peindre(b, j && j.ok ? (j.ouverts || []).indexOf(b.getAttribute('data-outil')) >= 0 : !veut); })
          .catch(function () { b.disabled = false; peindre(b, !veut); });
      });
    });
  }
  function wireFermees() {
    var z = document.getElementById('fermgen'); if (!z) return;
    z.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-bascule]'); if (!b || b.disabled) return;
      var app = b.getAttribute('data-bascule'), fermer = FERMEES_GEN.indexOf(app) < 0, msg = document.getElementById('fermgen-msg');
      b.disabled = true; if (msg) msg.textContent = '…';
      fetch('/__admin/app-bascule', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ app: app, fermee: fermer }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          b.disabled = false;
          if (j && j.ok) {
            FERMEES_GEN = j.fermees || []; FERMEES_DEPUIS = j.depuis || {};
            var f = FERMEES_GEN.indexOf(app) >= 0;
            b.classList.toggle('fermee', f); b.setAttribute('aria-pressed', f ? 'true' : 'false');
            b.querySelector('.e').textContent = f ? '🔒' : '🔓'; b.querySelector('.s').textContent = f ? 'fermée pour tous' : 'ouverte';
            if (msg) msg.textContent = f ? '🔒 ' + app + ' est fermée pour tout le monde.' : '🔓 ' + app + ' est rouverte à tout le monde.';
            var sb = document.querySelector('#fermgen summary b'); if (sb) sb.textContent = FERMEES_GEN.length ? FERMEES_GEN.join(', ') : 'aucune fermée';
            loadAudit();   /* le journal vient de recevoir la ligne : la date « depuis le … » se met à jour */
          } else if (msg) msg.textContent = '⚠️ ' + ((j && (j.reason || j.message)) || 'refusé');
        })
        .catch(function () { b.disabled = false; if (msg) msg.textContent = '⚠️ Réseau — réessaie'; });
    });
  }

  /* ---- Journal admin (événements sensibles, tracés côté serveur) ---- */
  var AUD_EV = {
    admin_login_ok: '🔓 Connexion admin réussie', admin_login_verif: '🤖 Vérification automatique (robot, lecture seule)', admin_login_fail: '⛔️ Code admin refusé',
    revoke_sessions: '🚪 Déconnexion forcée', new_device: '📱 Nouvel appareil', fbtoken_mint: '🔥 Jeton Firebase admin émis',
    perimetre: '🔐 Périmètre modifié', apps_fermees: '🚧 Apps fermées pour tout le monde', nouvel_inscrit: '🆕 Nouvel inscrit (limité à une app)',
    geo_anomaly: '⚠️ Connexion suspecte', nouvelle_connexion: '🆕 Nouvelle connexion', quota_inscriptions_atteint: '🛑 Inscriptions suspendues',
    matricule_refuse: '🪪 Matricule SBM refusé', matricule_corrige: '🪪 Matricule SBM corrigé', matricule_pose_admin: '🪪 Matricule SBM enregistré par toi', matricule_confirme: '🪪 Matricule SBM confirmé par la personne', compte_invite_cree: '➕ Compte invité créé',
    /* 19.11 (audit des tableaux de bord : 15 événements nommés sur 55 — les autres s'affichaient en nom de code) : chaque événement écrit par le domaine a sa phrase.
       Garde : tests/verify-admin-journal-libelles.mjs relit le routeur et refuse tout événement sans phrase. */
    accounts_merged: '🔗 Deux comptes réunis en un', admin_grant_session: '🔓 Session admin ouverte sur une app', admin_lien_appareil_cree: '🔗 Lien « nouvel appareil » créé',
    admin_lien_appareil_ouvert: '🔗 Lien « nouvel appareil » utilisé', arbre_cle: '🌳 Arbre : clé demandée', arbre_code_rotate: '🌳 Code de l\'arbre changé',
    arbre_seed_publish: '🌳 Arbre publié', arbre_unlock_fail: '🌳 Code de l\'arbre refusé', arbre_unlock_ok: '🌳 Arbre déverrouillé', beatbot_relay: '🎵 BeatBot : demande relayée',
    bee_agir: '🐝 Bee a fait une action', bot_config: '🤖 Réglage du robot changé', bot_ia_annule: '🤖 Décision du robot annulée', bot_ia_decision: '🤖 Décision du robot',
    bot_ia_mode: '🤖 Mode du robot changé', bot_ia_verdict: '🤖 Avis du robot', code_accepte_attendu: '🔑 Code accepté (personne attendue)', code_attente: '🔑 Code en attente de ton accord',
    code_efface: '🔑 Code effacé', code_oublie_mail: '🔑 Code oublié : mail envoyé', code_pose_admin: '🔑 Code posé par toi', code_reinit_mail: '🔑 Code remis à zéro par mail',
    code_vu_admin: '👁 Code regardé par toi', compte_ouvert_admin: '✅ Compte ouvert par toi', compte_ouvert_mail: '✅ Compte ouvert par le lien du mail', compte_supprime: '🗑 Compte supprimé',
    debanni: '✅ Personne débannie', fin_backup: '💾 Sauvegarde des finances', fin_backup_refuse: '💾 Sauvegarde des finances refusée', inscription_admin_attente: '⏳ Inscription en attente de ton accord',
    inscription_attendue_ouverte: '✅ Personne attendue : compte ouvert', inscription_refusee: '🚫 Inscription refusée', journal_vide: '🧹 Journal vidé', mail_ack: '✉️ Mail : accusé reçu',
    outil_ouvert: '🧰 Outil : accès changé', tel_lie: '📱 Téléphone lié au compte', tuya_autostart: '🏊 Piscine : démarrage automatique', tuya_command: '🏊 Piscine : commande envoyée',
    tuya_link: '🏊 Piscine : compte relié', tuya_schedule_set: '🏊 Piscine : horaires changés', tuya_session_logged: '🏊 Piscine : session notée', tuya_stats_baseline: '🏊 Piscine : repère de mesure posé',
    tuya_surface_notif: '🏊 Piscine : alerte de surface', mail_envoye_admin: '✉️ Mail envoyé par toi (Bee)', mail_admin_echec: '✉️ Mail non parti', pointage_loin: '📍 Pointage fait loin du casino', demande_chef: '🙋 Demande d\'un chef d\'équipe'
  };
  /* un événement inconnu se lit quand même : « mon_evenement » → « mon evenement » (jamais un nom de code brut à l'écran) */
  function audNom(ev) { return AUD_EV[ev] || ('• ' + String(ev || 'événement').replace(/[_.:-]+/g, ' ')); }
  /* le NOM de la personne quand sa fiche est à l'écran, sinon son identifiant */
  function audQui(uid) { var f = document.getElementById('fiche-' + uid), h = f && f.querySelector('h3'); return (h && h.textContent.trim()) || uid; }
  /* QUAND une app a été fermée pour tous : la plus ancienne entrée de la dernière série « apps_fermees » qui la contient (le journal garde 200 entrées :
     si la série touche le bout du journal, on dit « avant le … »). Rend { ts, avant } ou null. */
  function fermeeDepuis(log, app) {
    var l = (log || []).filter(function (e) { return e && e.ev === 'apps_fermees' && Array.isArray(e.fermees); });
    if (!l.length || l[0].fermees.indexOf(app) < 0) return null;
    var i = 0; while (i + 1 < l.length && l[i + 1].fermees.indexOf(app) >= 0) i++;
    return { ts: l[i].ts, avant: i === l.length - 1 && (log || []).length >= 200 };
  }
  var AUD_LOG = [], AUD_PAGE = 60;
  function datesFermees() {
    Array.prototype.forEach.call(document.querySelectorAll('.bascule.fermee[data-bascule]'), function (b) {
      var ap = b.getAttribute('data-bascule'), d = FERMEES_DEPUIS[ap] ? { ts: FERMEES_DEPUIS[ap], avant: false } : fermeeDepuis(AUD_LOG, ap), s = b.querySelector('.s'); if (!s) return;
      s.textContent = 'fermée pour tous' + (d ? (d.avant ? ' · avant le ' : ' · depuis le ') + dt(d.ts) : '');
    });
  }
  if (typeof window !== "undefined") window.kdmcDatesFermees = datesFermees;
  /* 16.10 (Kevin : « toutes infos cliquables, au bon endroit ») : depuis une fiche, « Connexions », « Appareils »… ouvrent le journal
     de CETTE personne ; « ✕ Tout voir » rend la liste entière. Rien n'est relu : on masque les lignes des autres. */
  var FILTRE_JOURNAL = '';
  function filtrerJournal(uid) {
    FILTRE_JOURNAL = uid || '';
    var el2 = document.getElementById('audsec'); if (!el2) return;
    var d = el2.querySelector('details'); if (d && uid) d.open = true;
    var n = 0;
    Array.prototype.forEach.call(el2.querySelectorAll('.tlrow'), function (r) {
      var garde = !uid || r.getAttribute('data-uid') === uid; r.hidden = !garde; if (garde && r.getAttribute('data-uid')) n++;
    });
    var b = el2.querySelector('.filtre-journal');
    if (!uid) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'filtre-journal'; el2.insertBefore(b, el2.firstChild.nextSibling); }
    b.textContent = '';
    var t = document.createElement('span'); t.textContent = 'Journal de ' + uid + ' — ' + (n ? n + ' événement(s)' : 'aucun événement sensible pour cette personne') + ' ';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕ Tout voir'; x.onclick = function () { filtrerJournal(''); };
    b.appendChild(t); b.appendChild(x);
  }
  if (typeof window !== "undefined") window.kdmcFiltreJournal = filtrerJournal;
  function audRow(e) {
    /* 19.11 (audit : « chaque information cliquable ») : une ligne SANS personne mène aussi quelque part — l'app concernée, les boutons ouvrir / fermer,
       ou le Journal du domaine (ce que l'admin a fait). */
    var va = e.uid ? 'fiche:' + e.uid : (e.ev === 'apps_fermees' || e.ev === 'outil_ouvert') ? '#fermgen' : e.app ? 'filapp:' + e.app : /^admin_/.test(e.ev || '') ? 'fil:kdmc_admin|Moi' : '#tb-fil';
    return '<div class="tlrow"' + (e.uid ? ' data-uid="' + esc(e.uid) + '"' : '') + ' data-va="' + esc(va) + '">' + esc(dt(e.ts)) + ' · <b>' + esc(audNom(e.ev)) + '</b>'
      + (e.uid ? ' · ' + esc(audQui(e.uid)) : '') + (e.detail ? ' · ' + esc(e.detail) : '') + (e.text ? ' · ' + esc(e.text) : '')
      + (e.app ? ' · depuis ' + lienApp(e.app, e.app) : '') + (e.pays ? ' · ' + esc(e.pays) : '')
      + (e.ip ? ' · <span style="color:var(--subtle)">ip ' + esc(e.ip) + '</span>' : '') + '</div>';
  }
  function loadAudit() {
    fetch('/__admin/audit', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var el2 = document.getElementById('audsec');
        if (!el2 || !j || !j.ok) return;
        var log = (j.log || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });   /* toujours du plus récent au plus ancien */
        /* 6.10 : « Ouvrir le journal des alertes » de la boîte arrive ici (#journal) — section dépliée et amenée à l'écran. */
        var viens = /^#(journal|alertes)$/.test(location.hash || '');
        el2.innerHTML = '<h2 class="cat" id="journal">🛡 Journal admin</h2>'
          + '<details class="histrow kdmc-card kdmc-in"' + (viens ? ' open' : '') + '><summary><span class="i">🛡</span>'
          + '<span class="ct"><span class="n">Événements sensibles</span>'
          + '<span class="d">' + log.length + ' entrée' + (log.length > 1 ? 's' : '') + ' — connexions admin, nouveaux appareils, déconnexions forcées</span></span></summary>'
          + '<div class="timeline">' + (log.length ? log.slice(0, AUD_PAGE).map(audRow).join('') : '<div class="tlrow" style="color:var(--subtle)">Rien pour l\'instant.</div>') + '</div>'
          + (log.length > AUD_PAGE ? '<button type="button" class="aud-plus" id="aud-plus">Voir les ' + (log.length - AUD_PAGE) + ' plus anciens</button>' : '') + '</details>';
        AUD_LOG = log; datesFermees();
        var plus = document.getElementById('aud-plus');
        if (plus) plus.onclick = function () { AUD_PAGE = 200; loadAudit(); };
        if (viens) { try { el2.scrollIntoView({ block: 'start' }); } catch (_) { /* vieux navigateur : la section est dépliée quand même */ } }
        if (FILTRE_JOURNAL) filtrerJournal(FILTRE_JOURNAL);
      })
      .catch(function () { /* silencieux : section optionnelle */ });
  }

  /* ---- ÉTAT DU COMPTE (Kevin 15.10 : « Yann reste bloqué… trouve des solutions pour voir son compte… ajoute le bouton ») ----------------
     PURE : ce que la fiche dit de la personne, en phrases simples. Elle répond à « pourquoi est-elle bloquée ? » avec ce que le domaine
     lit vraiment sur la fiche (jamais un code, jamais un numéro). */
  function etatCompte(a) {
    a = a || {};
    var f = a.fiche || {}, L = [], verdict = '✅ Rien ne bloque cette personne côté domaine.', probleme = false;
    if (a.attente_admin === 'refuse') { L.push('🚫 Inscription REFUSÉE par toi.'); verdict = '🚫 Compte refusé : elle reste fermée tant que tu ne l\'ouvres pas.'; probleme = true; }
    else if (a.attente_admin) { L.push('⏳ En attente de ton accord (fiche marquée « attente_admin »).'); verdict = '⏳ Elle voit « ton compte attend l\'administrateur ». Touche « Ouvrir ce compte ».'; probleme = true; }
    else L.push('✅ Pas en attente de ton accord' + (a.valide_admin_at ? ' (ouverte par toi ' + dt(a.valide_admin_at) + ')' : '') + '.');
    if (a.revoked_at) L.push('🚪 Sessions coupées ' + dt(a.revoked_at) + ' : elle doit se reconnecter.');
    if (!a.cgu_at) { L.push('📜 Conditions pas encore acceptées : elle les verra à sa prochaine page.'); }
    if (!a.code_at) { L.push('🔑 Pas encore de code posé : le portail lui demandera d\'en choisir un.'); }
    if (a.tel_requis && !a.tel) { L.push('📱 Numéro à confirmer : tant que ce n\'est pas fait, rien d\'autre ne s\'ouvre.'); if (!probleme) verdict = '📱 Elle doit confirmer son numéro.'; probleme = true; }
    else L.push('📱 Numéro : ' + (a.tel || f.telephone ? 'confirmé' : 'non demandé') + '.');
    var bq = a.bloque || [];
    L.push('🔐 Portée : ' + (a.portee === 'app' ? 'seulement ' + ((a.acces || []).join(', ') || '⚠️ aucune app') : 'tout le domaine') + (bq.length ? ' · fermé : ' + bq.join(', ') : ''));
    if (a.portee === 'app' && !(a.acces || []).length) { verdict = '⚠️ Portée « une app » sans aucune app cochée : elle n\'a accès à rien.'; probleme = true; }
    if (bq.indexOf('arbre') >= 0) { L.push('🌳 L\'arbre lui est FERMÉ (case « Fermer une application précise »).'); verdict = '🌳 L\'arbre est fermé pour elle : décoche « arbre » dans « Où elle peut aller ».'; probleme = true; }
    L.push('🕓 Dernière connexion ' + dt(a.last_seen) + ' · ' + String(a.hits || 0) + ' connexion(s).');
    return { lignes: L, verdict: verdict, attente: !!a.attente_admin, probleme: probleme };
  }
  var _comptes = [];   /* les comptes de la DERNIÈRE lecture (la liste se rafraîchit toute seule : le bouton lit toujours les plus récents) */
  /* ---- PERSONNES BANNIES (Kevin 15.10 : « l'option bannir… si besoin ») : la liste, et « Autoriser de nouveau ». ---- */
  /* PURE : les comptes FERMÉS « en attente / refusé » d'après les fiches elles-mêmes (pas d'après la file de demandes, qui peut les avoir perdus). */
  function comptesBloques(list) {
    return (list || []).filter(function (a) { return a && a.uid && a.attente_admin && a.uid !== 'kdmc_admin'; })
      .map(function (a) { return { uid: a.uid, nom: a.name || a.uid, refuse: a.attente_admin === 'refuse', vu: a.last_seen || a.created || 0 }; })
      .sort(function (x, y) { return (x.refuse - y.refuse) || (y.vu - x.vu); });
  }
  function blocBloques(accounts) {
    var L = comptesBloques(accounts);
    if (!L.length) return '<div class="note" id="bloques">✅ Personne n\'est bloqué : tous les comptes sont ouverts.</div>';
    return '<div class="note" id="bloques" style="border-color:#c9a227"><b>⏳ ' + L.length + ' compte' + (L.length > 1 ? 's' : '') + ' fermé' + (L.length > 1 ? 's' : '') + ' — ils attendent ton accord</b>'
      + L.map(function (x) {
        return '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><a href="#fiche-' + esc(x.uid) + '" style="flex:1;display:flex;align-items:center;min-height:44px;color:inherit">' + esc(x.nom) + (x.refuse ? ' <span class="d">&nbsp;· refusé</span>' : '') + '</a>'
          + '<button class="savacc ouvrir-bloque" data-uid="' + esc(x.uid) + '" type="button">✅ Ouvrir</button></div>';
      }).join('') + '</div>';
  }
  function wireBloques() {
    var z = document.getElementById('bloques');
    if (!z || z._ok) return; z._ok = true;
    z.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.ouvrir-bloque') : null;
      if (!b) return;
      b.disabled = true; b.textContent = '…';
      fetch('/__admin/compte-ouvrir', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uid: b.getAttribute('data-uid') }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) { b.textContent = '✅ Ouvert'; b.parentNode.style.opacity = '.6'; } else { b.disabled = false; b.textContent = '⚠️ Échec — réessaie'; } })
        .catch(function () { b.disabled = false; b.textContent = '⚠️ Échec — réessaie'; });
    });
  }
  /* PERSONNES ATTENDUES : un nom inscrit d'avance entre sans attendre (usage unique ; code toujours exigé ; jamais un banni). */
  function blocAttendus() {
    return '<details class="fermgen" id="attendus"><summary>👋 Personnes attendues <span class="d">(un nom connu entre sans attendre ton accord)</span></summary>'
      + '<div style="display:flex;gap:8px;margin:8px 0"><input id="attendu-nom" class="search" style="margin:0;flex:1" placeholder="Prénom et nom (ex. Yann Lorenzi)" autocomplete="off">'
      + '<button class="savacc" id="attendu-ajout" type="button">➕ Ajouter</button></div>'
      + '<div id="attendus-liste" class="d">Touche pour charger…</div></details>';
  }
  function wireAttendus() {
    var det = document.getElementById('attendus');
    if (!det || det._ok) return; det._ok = true;
    var liste = document.getElementById('attendus-liste');
    function dessiner(l) {
      l = (l || []).slice().sort(function (x, y) { return (y.at || 0) - (x.at || 0); });   /* 18.11 : le plus récent en haut */
      liste.innerHTML = l.length ? l.map(function (x) {
        return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span style="flex:1">' + esc(x.nom) + ' <span class="d">· ajouté ' + esc(dt(x.at)) + '</span></span>'
          + '<button class="savacc attendu-retirer" data-nom="' + esc(x.nom) + '" type="button">✖ Retirer</button></div>';
      }).join('') : 'Personne n\'est attendu pour l\'instant.';
    }
    function appeler(corps) {
      var opt = corps ? { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify(corps) } : { credentials: 'include', headers: adminHeaders() };
      return fetch('/__admin/attendus', opt).then(function (r) { return r.json(); });
    }
    function charger() { liste.textContent = 'Je lis la liste…'; appeler(null).then(function (j) { dessiner((j && j.attendus) || []); }).catch(function () { liste.textContent = '⚠️ Liste illisible — réessaie.'; }); }
    det.addEventListener('toggle', function () { if (det.open) charger(); });
    det.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var aj = t.closest('#attendu-ajout'), re = t.closest('.attendu-retirer');
      if (aj) {
        var inp = document.getElementById('attendu-nom'), nom = (inp.value || '').trim();
        if (nom.split(/\s+/).length < 2) { liste.textContent = 'Écris le prénom ET le nom.'; return; }
        appeler({ nom: nom }).then(function (j) { if (j && j.ok) { inp.value = ''; dessiner(j.attendus || []); } else liste.textContent = '⚠️ ' + ((j && j.reason) || 'échec') + ' — réessaie.'; }).catch(function () { liste.textContent = '⚠️ Échec — réessaie.'; });
      } else if (re) {
        appeler({ nom: re.getAttribute('data-nom'), retirer: true }).then(function (j) { if (j && j.ok) dessiner(j.attendus || []); }).catch(function () { liste.textContent = '⚠️ Échec — réessaie.'; });
      }
    });
  }
  function blocBannis() {
    return '<details class="fermgen" id="bannis"><summary>🚫 Personnes bannies <span class="d">(ne peuvent pas se réinscrire)</span></summary>'
      + '<div id="bannis-liste" class="d">Touche pour charger…</div></details>';
  }
  function wireBannis() {
    var det = document.getElementById('bannis');
    if (!det || det._ok) return; det._ok = true;
    var liste = document.getElementById('bannis-liste');
    function charger() {
      liste.textContent = 'Je lis la liste…';
      fetch('/__admin/bannis', { credentials: 'include', headers: adminHeaders() }).then(function (r) { return r.json(); }).then(function (j) {
        var l = (j && j.bannis) || [];
        liste.innerHTML = l.length ? l.map(function (x) {
          return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span style="flex:1">' + esc(x.nom || x.uid) + ' <span class="d">· ' + esc(dt(x.at)) + '</span></span>'
            + '<button class="savacc debannir" data-id="' + esc(x.id) + '" type="button">✅ Autoriser de nouveau</button></div>';
        }).join('') : 'Personne n\'est banni.';
      }).catch(function () { liste.textContent = '⚠️ Liste illisible — réessaie.'; });
    }
    det.addEventListener('toggle', function () { if (det.open) charger(); });
    det.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.debannir') : null;
      if (!b) return;
      if (!confirm('Autoriser de nouveau cette personne à s\'inscrire ?')) return;
      b.disabled = true; b.textContent = '…';
      fetch('/__admin/debannir', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ id: b.getAttribute('data-id') }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) charger(); else { b.disabled = false; b.textContent = '⚠️ Échec — réessaie'; } })
        .catch(function () { b.disabled = false; b.textContent = '⚠️ Échec — réessaie'; });
    });
  }
  /* PURE : un compte supprimable depuis l'écran = jamais l'admin (Kevin) ; le domaine refuse aussi, quoi qu'on envoie. */
  function peutSupprimer(a) {
    if (!a || !a.uid || a.uid === 'kdmc_admin') return false;
    var t = String(a.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    var auNomDeKevin = t.indexOf('desarzens') >= 0 && (t.indexOf('kevin') >= 0 || t.indexOf('k') >= 0);
    /* 8.11 : une fiche au nom de Kevin mais VIDE (0 connexion, 0 appareil, 0 app) est un doublon : supprimable ; avec des données elle reste protégée */
    var vide = !(a.hits > 0) && !(a.devices && a.devices.length) && !(a.apps && Object.keys(a.apps).length) && !(a.history && a.history.length) && a.verified !== true;
    return !auNomDeKevin || vide;
  }
  function wireEtat() {
    var list = document.getElementById('list');
    if (!list || list._etat) return; list._etat = true;
    list.addEventListener('click', function (e) {
      var ouvrir = e.target && e.target.closest ? e.target.closest('.ouvrir-compte') : null;
      if (ouvrir) {
        var u = ouvrir.getAttribute('data-uid') || ''; ouvrir.disabled = true; ouvrir.textContent = '…';
        fetch('/__admin/compte-ouvrir', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uid: u }) })
          .then(function (r) { return r.json(); })
          .then(function (j) { ouvrir.textContent = j && j.ok ? '✅ Compte ouvert — demande-lui de rouvrir la page' : '⚠️ Échec — réessaie'; if (!(j && j.ok)) ouvrir.disabled = false; else { try { loadAccounts(0, true); } catch (e) { /* le sondage de 25 s relira la liste */ } } })
          .catch(function () { ouvrir.disabled = false; ouvrir.textContent = '⚠️ Échec — réessaie'; });
        return;
      }
      var suppr = e.target && e.target.closest ? e.target.closest('.supprimer-compte') : null;
      if (suppr) {
        var su = suppr.getAttribute('data-uid') || '', sa = (_comptes || []).filter(function (x) { return x.uid === su; })[0];
        if (!sa || !peutSupprimer(sa)) return;
        var bannir = !!(suppr.parentNode.querySelector('.bannir-aussi') || {}).checked;
        if (!confirm('SUPPRIMER le compte « ' + (sa.name || su) + ' » ?\n\nSa fiche et son code sont effacés. ' + (bannir ? 'BANNI : elle ne pourra PAS se réinscrire (même nom, même téléphone confirmé). Tu pourras l\'autoriser de nouveau dans « Personnes bannies ».' : 'Elle pourra se réinscrire plus tard (son nom redevient libre).') + '\nOn ne peut pas annuler depuis l\'écran.')) return;
        suppr.disabled = true; suppr.textContent = '…';
        fetch('/__admin/compte-supprimer', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uid: su, confirmer: true, bannir: bannir }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (j && j.ok) { suppr.textContent = j.banni ? '✅ Supprimé et banni' : '✅ Compte supprimé'; var f = document.getElementById('fiche-' + su); if (f) f.style.opacity = '.45'; _comptes = (_comptes || []).filter(function (x) { return x.uid !== su; }); setTimeout(function () { var g = document.getElementById('fiche-' + su); if (g && g.parentNode) g.parentNode.removeChild(g); try { loadAccounts(0, true); } catch (e) { /* le sondage de 25 s relira la liste */ } }, 1200); }
            else { suppr.disabled = false; suppr.textContent = j && j.reason === 'admin_protege' ? '🔒 Compte admin : jamais supprimé' : '⚠️ Échec — réessaie'; }
          })
          .catch(function () { suppr.disabled = false; suppr.textContent = '⚠️ Échec — réessaie'; });
        return;
      }
      var b = e.target && e.target.closest ? e.target.closest('.etatcompte') : null;
      if (!b) return;
      var uid = b.getAttribute('data-uid') || '', box = b.parentNode.querySelector('.etatbox[data-uid="' + uid.replace(/"/g, '') + '"]');
      if (!box) return;
      var a = (_comptes || []).filter(function (x) { return x.uid === uid; })[0];
      if (!a) { box.hidden = false; box.textContent = 'Compte introuvable dans la liste : recharge la page.'; return; }
      var r = etatCompte(a);
      box.hidden = false;
      box.innerHTML = '<div><b>' + esc(r.verdict) + '</b></div>' + r.lignes.map(function (l) { return '<div class="d">' + esc(l) + '</div>'; }).join('')
        + '<button class="savacc ouvrir-compte" data-uid="' + esc(uid) + '" type="button">' + (r.attente ? '✅ Ouvrir ce compte' : '✅ Ouvrir ce compte quand même') + '</button>'
        + (peutSupprimer(a) ? ' <label class="chipacc" style="display:flex;margin:8px 0"><input type="checkbox" class="bannir-aussi"> 🚫 Bannir aussi : ne pourra pas se réinscrire (même nom, même téléphone confirmé)</label><button class="savacc supprimer-compte" data-uid="' + esc(uid) + '" type="button" style="background:#5a1d1d;color:#ffd9d9">🗑️ Supprimer ce compte</button>' : '');
    });
  }

  function wireRevoke() {
    var list = document.getElementById('list');
    if (!list) return;
    list.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.revoke') : null;
      if (!b) return;
      var uid = b.getAttribute('data-uid') || '';
      if (!confirm('Déconnecter « ' + uid + ' » de TOUS ses appareils ?\n\nSes sessions ouvertes seront coupées immédiatement.\nIl pourra se reconnecter normalement (Face ID ou nom + code).')) return;
      b.disabled = true; b.textContent = '…';
      fetch('/__admin/revoke', { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, adminHeaders()), body: JSON.stringify({ uid: uid }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) { b.textContent = '✅ Déconnecté partout'; loadAudit(); }
          else { b.disabled = false; b.textContent = '⚠️ Échec — réessaie'; }
        })
        .catch(function () { b.disabled = false; b.textContent = '🚪 Déconnecter partout'; });
    });
  }

  /* 18.11 (audit : la date de création existe mais ne se lisait que dans chaque fiche) : les 6 derniers comptes créés, le plus RÉCENT en haut ;
     un toucher ouvre la fiche. */
  function blocDerniersInscrits(accounts) {
    var l = (accounts || []).filter(function (a) { return a.created && a.uid !== 'kdmc_admin'; }).sort(function (a, b) { return b.created - a.created; }).slice(0, 6);
    if (!l.length) return '';
    return '<h2 class="cat">🆕 Derniers inscrits</h2><div class="inscrits" id="derniers-inscrits">' + l.map(function (a) {
      return '<button type="button" class="inscrit" data-va="fiche:' + esc(a.uid) + '"><b>' + esc(a.name || a.uid) + '</b>'
        + '<span class="d">inscrit ' + esc(ago(a.created)) + '</span><span class="arr" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }
  function render(accounts, kv) {
    app.innerHTML =
      '<div id="presence">' + presence(accounts) + '</div>'
      + (kv ? '' : '<div class="note">⚙️ Le registre central (KV) s\'activera au prochain déploiement du router : les fiches apparaîtront alors automatiquement. Les fonctions communes ci-dessous marchent déjà.</div>')
      + blocBloques(accounts)
      + blocAttendus()
      + blocFermees()
      + blocCreer()
      + blocLot(accounts)
      + blocBannis()
      + blocDerniersInscrits(accounts)
      + '<h2 class="cat">📊 Tous les comptes</h2>'
      + '<div class="stat" id="gstat">' + globalPills(accounts) + '</div>'
      + histSection(accounts)
      + '<input class="search" id="q" placeholder="🔎 Rechercher un client (nom, lieu, appareil)…" autocomplete="off" autocapitalize="off">'
      + '<h2 class="cat">👥 Fiches clients</h2>'
      + (accounts.length ? '<div id="list">' + accounts.map(fiche).join('') + '</div>'
        : '<div class="msg">Aucune fiche pour l\'instant.<br>Les comptes apparaissent ici dès leur 1ʳᵉ connexion sur le domaine.</div>')
      + '<div id="audsec"></div>'
      + (SANS_HUB ? '' : hub());   /* dans le tableau unique, les tuiles sont rangées par thème ailleurs (tableau.js) */
    wirePresence();
    wireHist();
    _comptes = accounts || [];
    /* Les tuiles « Raccourcis » pointent vers des sections repliées : on les déplie quand on y arrive (une seule écoute pour toute la vie de la page). */
    if (!window._ancreEcoutee) {
      window._ancreEcoutee = true;
      window.addEventListener('hashchange', function () { var el = document.getElementById(String(location.hash || '').slice(1)); if (el && el.tagName === 'DETAILS') el.open = true; });
    }
    wireRevoke();
    wireEtat();
    wireBannis();
    wireBloques();
    wireAttendus();
    wireAcces();
    wireCode();
    wireMatricule();
    wireFermees(); wireOutils();
    wireCreer();
    wireLot();
    var q = document.getElementById('q');
    if (q) q.addEventListener('input', function () {
      var v = q.value.toLowerCase();
      var list = document.querySelectorAll('#list .fiche');
      for (var i = 0; i < list.length; i++) list[i].style.display = list[i].textContent.toLowerCase().indexOf(v) >= 0 ? '' : 'none';
    });
    loadAudit();
    startPolling();
  }
  /* Rafraîchissement présence : non-intrusif (ne touche QUE #presence + #gstat,
     ne réinitialise ni la recherche ni le scroll). 25 s, seulement onglet visible. */
  var _poll = null, _lastPres = '', _lastPills = '';
  function startPolling() {
    if (_poll) return;
    _poll = setInterval(function () { if (document.visibilityState === 'visible') loadAccounts(0, true); }, 25000);
  }

  /* Le grant admin (preuve du code) voyage en header x-kdmc-admin pour marcher
     même en PWA installée (cookie isolé par app sur iOS). */
  var ADMIN_TOK = 'kdmc_admin_token';
  function adminHeaders() { var t = '', p = ''; try { t = localStorage.getItem(ADMIN_TOK) || ''; p = localStorage.getItem('kdmc_sso_token') || ''; } catch (e) { /* */ }
    var h = {}; if (t) h['x-kdmc-admin'] = t; if (p) h['Authorization'] = 'Bearer ' + p;   /* (27.09) la session vérifiée de Kevin vaut le code */
    return h; }

  function denyViaWhoami() {
    var who = window.kdmcSSO ? window.kdmcSSO.whoami() : Promise.resolve(null);
    who.then(function (s) { deny(s); }).catch(function () { deny(null); });
  }

  function promptAdminCode(err) {
    app.innerHTML = '<div class="msg" style="max-width:360px;margin:24px auto;text-align:center">'
      + '🔒 <b>Accès administrateur</b><br><br>'
      + 'Entre ton <b>code admin</b> pour voir les fiches clients.<br>'
      + '<span style="color:var(--subtle);font-size:13px">(Le nom seul ne suffit pas — sécurité.)</span><br><br>'
      + '<input id="acode" type="password" inputmode="numeric" autocomplete="off" placeholder="Code admin" '
      + 'style="width:100%;max-width:240px;padding:12px 14px;border-radius:12px;border:1px solid var(--line,#2a2a32);background:#0a120c;color:#f3f0e6;font-size:18px;text-align:center;letter-spacing:4px">'
      + (err ? '<div style="color:#ff6b6b;font-size:13px;margin-top:8px">' + esc(err) + '</div>' : '')
      + '<br><button id="ago2" style="margin-top:12px;padding:12px 22px;border:none;border-radius:12px;background:linear-gradient(135deg,#f6d97a,#e8b830);color:#11160c;font-weight:700;font-size:15px;cursor:pointer;min-height:46px">Déverrouiller</button>'
      + '</div>';
    var inp = document.getElementById('acode'), btn = document.getElementById('ago2');
    function go() {
      var code = (inp.value || '').trim(); if (!code) return;
      btn.disabled = true; btn.textContent = '…';
      fetch('/__admin/login', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code }) })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (j) {
          if (j && j.ok && j.grant) { try { localStorage.setItem(ADMIN_TOK, j.grant); } catch (e) { /* */ } loading(); loadAccounts(0); return; }
          var msg = (j && j.reason === 'code_invalide') ? 'Code invalide.'
            : (j && j.reason === 'admin_pin_not_configured') ? "Le verrou admin n'est pas encore déployé (réessaie dans 1 min)."
              : 'Erreur, réessaie.';
          promptAdminCode(msg);
        })
        .catch(function () { promptAdminCode('Réseau indisponible, réessaie.'); });
    }
    if (btn) btn.addEventListener('click', go);
    if (inp) { inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); inp.focus(); }
  }

  var _appsP = null;
  function loadAccounts(tries, silent) {
    /* La liste des apps du domaine est nécessaire pour afficher le bloc « Où elle
       peut aller ». Chargée UNE fois, avant le premier rendu. Son absence ne bloque
       rien : sans elle, les fiches s'affichent exactement comme avant (fail-open).
       Drapeau DÉDIÉ : réutiliser `silent` ici avalerait la demande du code admin
       au premier chargement (silent = « ne casse pas la vue sur hoquet réseau »). */
    /* 10.10 (réactivité) : la liste des apps et les comptes partent ENSEMBLE (avant : l'un après l'autre, 1 aller-retour de plus) ;
       le premier rendu attend les deux, comme avant. */
    if (!_appsP) _appsP = chargerApps();
    var comptesP = fetch('/__admin/accounts', { credentials: 'include', cache: 'no-store', headers: adminHeaders() })
      .then(function (r) { return r.json().then(function (j) { return { st: r.status, j: j }; }).catch(function () { return { st: r.status, j: null }; }); });
    return Promise.all([comptesP, _appsP]).then(function (x) { return x[0]; })
      .then(function (res) {
        var j = res.j;
        if (res.st === 403 || !j || !j.ok) {
          if (silent) return; /* refresh auto : ne casse pas la vue si hoquet réseau/grant */
          if (j && j.reason === 'need_admin_code') { try { localStorage.removeItem(ADMIN_TOK); } catch (e) { /* */ }
            /* (27.09) d'abord le grant SANS code, par la session vérifiée du domaine ; le code seulement si le domaine ne connaît pas cet appareil */
            fetch('/__admin/grant', { credentials: 'include', headers: adminHeaders() }).then(function (r) { return r.json().catch(function () { return null; }); })
              .then(function (g) { if (g && g.ok && g.grant) { try { localStorage.setItem(ADMIN_TOK, g.grant); } catch (e) { /* */ } loading(); loadAccounts(0); } else promptAdminCode(); })
              .catch(function () { promptAdminCode(); });
            return; }
          denyViaWhoami(); return; /* rollout sans hash : ancien diag par nom */
        }
        var accounts = j.accounts || [];
        /* KV éventuellement cohérent : retente 1-2× (2s) si index vide après 1ʳᵉ connexion. */
        if (accounts.length === 0 && j.kv !== false && (tries || 0) < 2) {
          setTimeout(function () { loadAccounts((tries || 0) + 1, silent); }, 2000);
        }
        if (silent) {
          /* Mise à jour ciblée + IDEMPOTENTE (leçon #94) : ne réécrit le DOM que
             si le HTML a réellement changé → 0 mutation au repos, 0 clignotement. */
          var p = document.getElementById('presence'), g = document.getElementById('gstat');
          if (!p || !g) { render(accounts, j.kv !== false); return; }
          var ph = presence(accounts), gh = globalPills(accounts);
          if (_lastPres !== ph) { _lastPres = ph; p.innerHTML = ph; wirePresence(); }
          if (_lastPills !== gh) { _lastPills = gh; g.innerHTML = gh; }
          return;
        }
        render(accounts, j.kv !== false);
      })
      .catch(function () { if (!silent) denyViaWhoami(); });
  }
  function boot() { loading(); loadAccounts(0); }
  /* 10.10 — TABLEAU DE BORD UNIQUE (Kevin : « un seul tableau de bord admin pour tout ») : kd-mc.com/admin/ porte
     data-tableau-unique ; tableau.js vérifie d'abord la session (admin + Face ID, /__sso/whoami), puis MONTE ces fiches dans
     sa section « Personnes & comptes ». Le serveur garde son propre verrou (/__admin/* → 403 sans preuve). */
  var SANS_HUB = false;
  if (typeof window !== 'undefined') window.kdmcAdmin = { hub: hub, wireOutils: wireOutils, monter: function (el) { if (!el) return; app = el; SANS_HUB = true; boot(); } };
  /* « Qui se connecte » (admin.kd-mc.com) — 15.10.2026. Cette page n'est plus servie sans compte du domaine, et une app
     installée sur l'écran d'accueil a ses cookies à part : un lien nu y arrivait SANS session (porte). Les tuiles de cet
     admin étaient des liens nus, contrairement à celles du portail. On passe donc par kdmcSSO.porte() (comme le portail) :
     admin.kd-mc.com/__sso/entrer remet le pass à la page par le lien (#kdmc_sso=), et le domaine le vérifie. */
  function ouvrirAvecPass(href) {
    var S = window.kdmcSSO;
    if (!(S && S.porte)) { location.href = href; return; }
    S.porte(href).then(function (dest) { location.href = dest; }, function () { location.href = href; });
  }
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    window.kdmcOuvrirAvecPass = ouvrirAvecPass;
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href^="https://admin.kd-mc.com"]') : null;
      if (!a || a.target === '_blank') return;
      e.preventDefault();
      ouvrirAvecPass(a.href);
    }, true);
  }
  /* On ne démarre que dans un navigateur : chargée par sa garde (node), la page
     n'a ni #app ni réseau — seul hub() est appelé, et il doit l'être sans effet de bord. */
  if (app && !document.documentElement.hasAttribute('data-tableau-unique')) boot();
})();
