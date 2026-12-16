/* Mon Carnet — les jeux. Neutre : aucun nom, aucune donnée personnelle. Tout est fabriqué sur l'appareil.
   Utilisé par app.js : MonCarnetJeux(ctx) rend { CATEGORIES, ouvrirCategorie, ouvrirJeu, sudoku, motsCroises, retrouver, maintenant, nomJeu }. */
(function () {
  'use strict';

  /* ---------- sudoku : grille complète au hasard, puis on enlève des cases tant qu'il reste UNE seule solution ---------- */
  var FORMES = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // taille : [lignes d'un bloc, colonnes d'un bloc]
  function sdkPeut(g, n, i, v) {
    var r = Math.floor(i / n), c = i % n, br = FORMES[n][0], bc = FORMES[n][1], r0 = r - r % br, c0 = c - c % bc, k;
    for (k = 0; k < n; k++) { if (g[r * n + k] === v || g[k * n + c] === v) return false; }
    for (var a = 0; a < br; a++) for (var b = 0; b < bc; b++) if (g[(r0 + a) * n + c0 + b] === v) return false;
    return true;
  }
  function sdkCompter(g, n, limite) { // nombre de solutions, arrêté à « limite »
    var i = g.indexOf(0); if (i < 0) return 1;
    var t = 0;
    for (var v = 1; v <= n; v++) { if (sdkPeut(g, n, i, v)) { g[i] = v; t += sdkCompter(g, n, limite); g[i] = 0; if (t >= limite) return t; } }
    return t;
  }
  function sdkRemplir(g, n, melange) {
    var i = g.indexOf(0); if (i < 0) return true;
    var vals = melange(Array.apply(null, { length: n }).map(function (_, k) { return k + 1; }));
    for (var k = 0; k < vals.length; k++) { if (sdkPeut(g, n, i, vals[k])) { g[i] = vals[k]; if (sdkRemplir(g, n, melange)) return true; g[i] = 0; } }
    return false;
  }
  function sdkFabriquer(n, aGarder, melange) {
    var sol = []; for (var i = 0; i < n * n; i++) sol.push(0);
    sdkRemplir(sol, n, melange);
    var g = sol.slice(), ordre = melange(sol.map(function (_, k) { return k; }));
    for (var j = 0; j < ordre.length; j++) {
      if (g.filter(function (x) { return x; }).length <= aGarder) break;
      var p = ordre[j], ancien = g[p]; g[p] = 0;
      if (sdkCompter(g.slice(), n, 2) !== 1) g[p] = ancien;
    }
    return { n: n, sol: sol, depart: g.slice(), jeu: g.slice() };
  }

  /* ---------- mots croisés : petite grille fabriquée à partir d'une liste de mots courants ---------- */
  var MOTS = [
    ['CHAT', 'Animal qui miaule'], ['CHIEN', 'Animal qui aboie'], ['PAIN', 'On l’achète chez le boulanger'], ['MER', 'Grande étendue d’eau salée'],
    ['SOLEIL', 'Il brille dans le ciel le jour'], ['LUNE', 'Elle éclaire la nuit'], ['ROSE', 'Fleur qui a des épines'], ['POMME', 'Fruit rouge, vert ou jaune'],
    ['TABLE', 'On y mange'], ['CHAISE', 'On s’assoit dessus'], ['LIVRE', 'On le lit page après page'], ['ROBE', 'Vêtement d’une seule pièce'],
    ['NEIGE', 'Elle tombe blanche en hiver'], ['PLUIE', 'Eau qui tombe des nuages'], ['ARBRE', 'Il a un tronc et des branches'], ['FLEUR', 'On l’offre en bouquet'],
    ['LAIT', 'Boisson blanche de la vache'], ['MIEL', 'Les abeilles le fabriquent'], ['SEL', 'Il donne du goût, il est blanc'], ['SUCRE', 'Il rend le café plus doux'],
    ['CAFE', 'Boisson du matin, noire'], ['THE', 'On le boit chaud, en sachet'], ['VIN', 'Boisson faite avec du raisin'], ['EAU', 'On la boit quand on a soif'],
    ['NUIT', 'On dort pendant ce moment'], ['JOUR', 'Il commence le matin'], ['ETE', 'Saison la plus chaude'], ['HIVER', 'Saison la plus froide'],
    ['PORTE', 'On l’ouvre pour entrer'], ['CLE', 'Elle ouvre la serrure'], ['LIT', 'On y dort'], ['TOIT', 'Il couvre la maison'],
    ['MAIN', 'Elle a cinq doigts'], ['PIED', 'On marche dessus'], ['NEZ', 'Il sert à sentir'], ['OEIL', 'Il sert à voir'],
    ['BATEAU', 'Il flotte sur l’eau'], ['TRAIN', 'Il roule sur des rails'], ['VELO', 'Il a deux roues et des pédales'], ['AVION', 'Il vole dans le ciel'],
    ['GATEAU', 'On le mange pour un anniversaire'], ['TARTE', 'Pâte garnie de fruits, cuite au four'], ['SOUPE', 'On la mange à la cuillère, chaude'], ['OEUF', 'La poule le pond'],
    ['POULE', 'Elle pond des œufs'], ['VACHE', 'Elle donne du lait'], ['CHEVAL', 'On peut monter sur son dos'], ['OISEAU', 'Il a des plumes et vole'],
    ['POISSON', 'Il vit dans l’eau et nage'], ['LAPIN', 'Il a de longues oreilles'], ['SOURIS', 'Petit animal qui aime le fromage'], ['ABEILLE', 'Elle fait le miel'],
    ['ORANGE', 'Fruit rond, on en fait du jus'], ['CITRON', 'Fruit jaune et acide'], ['FRAISE', 'Petit fruit rouge du printemps'], ['RAISIN', 'Il pousse en grappes'],
    ['TOMATE', 'Rouge, on la met en salade'], ['CAROTTE', 'Légume orange'], ['SALADE', 'Feuilles vertes avec de la vinaigrette'], ['RIZ', 'Petits grains blancs que l’on cuit'],
    ['PLAGE', 'Sable au bord de la mer'], ['MONTAGNE', 'Très haute, on y fait du ski'], ['JARDIN', 'On y fait pousser des fleurs'], ['FORET', 'Beaucoup d’arbres ensemble'],
    ['RADIO', 'On y écoute des chansons'], ['LETTRE', 'On la met dans une enveloppe'], ['TIMBRE', 'On le colle sur l’enveloppe'], ['PHOTO', 'Image d’un souvenir'],
    ['MUSIQUE', 'On l’écoute, on danse dessus'], ['DANSE', 'On la fait sur la musique'], ['CHANSON', 'Musique avec des paroles'], ['PIANO', 'Instrument à touches noires et blanches'],
    ['VERRE', 'On boit dedans'], ['ASSIETTE', 'On mange dedans'], ['FOURCHETTE', 'Couvert avec des dents'], ['CUILLERE', 'Couvert pour la soupe'],
    ['BLEU', 'Couleur du ciel'], ['VERT', 'Couleur de l’herbe'], ['ROUGE', 'Couleur de la fraise'], ['JAUNE', 'Couleur du citron'],
    ['LUNDI', 'Premier jour de la semaine'], ['DIMANCHE', 'Dernier jour de la semaine'], ['MIDI', 'Le milieu de la journée'], ['MATIN', 'Le début de la journée'],
    ['NOEL', 'Fête du 25 décembre'], ['SAPIN', 'Arbre que l’on décore en décembre'], ['CADEAU', 'On l’offre avec un ruban'], ['BOUGIE', 'On la souffle sur le gâteau'],
    ['ECOLE', 'Les enfants y apprennent'], ['CRAYON', 'On écrit ou dessine avec'], ['MONTRE', 'Elle donne l’heure au poignet'], ['HORLOGE', 'Elle donne l’heure au mur'],
    ['NUAGE', 'Il est blanc ou gris dans le ciel'], ['VENT', 'Il fait bouger les feuilles'], ['ETOILE', 'Elle brille la nuit'], ['FEU', 'Il brûle et réchauffe'],
    ['PONT', 'On le traverse au-dessus de l’eau'], ['RUE', 'Chemin dans la ville'], ['VILLE', 'Beaucoup de maisons et de rues'], ['MAISON', 'On y habite'],
    ['MER', 'On s’y baigne l’été'], ['SABLE', 'On fait des châteaux avec'], ['ILE', 'Terre entourée d’eau'], ['PORT', 'Les bateaux s’y arrêtent']
  ];
  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Œ/g, 'OE').replace(/œ/g, 'oe').toUpperCase().replace(/[^A-Z]/g, ''); }
  function mcFabriquer(nbMots, maxLong, melange) {
    var dejaVus = {}, liste = melange(MOTS.filter(function (m) { if (dejaVus[m[0]] || m[0].length > maxLong) return false; dejaVus[m[0]] = 1; return true; }));
    for (var essai = 0; essai < 30; essai++) {
      var T = 17, g = {}, places = [], depart = liste[(essai * 7) % liste.length];
      function lire(r, c) { return g[r + ',' + c]; }
      function poser(m, r, c, dir) {
        for (var k = 0; k < m[0].length; k++) g[(dir ? r + k : r) + ',' + (dir ? c : c + k)] = m[0][k];
        places.push({ mot: m[0], def: m[1], r: r, c: c, dir: dir });
      }
      function possible(mot, r, c, dir) { // dir 0 = horizontal, 1 = vertical
        if (r < 0 || c < 0 || (dir ? r + mot.length : c + mot.length) > T || (dir ? c : r) >= T) return false;
        var croise = 0;
        var av = dir ? lire(r - 1, c) : lire(r, c - 1), ap = dir ? lire(r + mot.length, c) : lire(r, c + mot.length);
        if (av || ap) return false;
        for (var k = 0; k < mot.length; k++) {
          var rr = dir ? r + k : r, cc = dir ? c : c + k, x = lire(rr, cc);
          if (x) { if (x !== mot[k]) return false; croise++; }
          else {
            var v1 = dir ? lire(rr, cc - 1) : lire(rr - 1, cc), v2 = dir ? lire(rr, cc + 1) : lire(rr + 1, cc);
            if (v1 || v2) return false;
          }
        }
        return croise > 0;
      }
      poser(depart, 8, Math.max(0, Math.floor((T - depart[0].length) / 2)), 0);
      for (var i = 0; i < liste.length && places.length < nbMots; i++) {
        var m = liste[i]; if (places.some(function (p) { return p.mot === m[0]; })) continue;
        var options = [];
        places.forEach(function (p) {
          for (var a = 0; a < p.mot.length; a++) for (var b = 0; b < m[0].length; b++) {
            if (p.mot[a] !== m[0][b]) continue;
            var dir = p.dir ? 0 : 1, r = p.dir ? p.r + a : p.r - b, c = p.dir ? p.c - b : p.c + a;
            if (possible(m[0], r, c, dir)) options.push([r, c, dir]);
          }
        });
        if (options.length) { var o = options[Math.floor(Math.random() * options.length)]; poser(m, o[0], o[1], o[2]); }
      }
      if (places.length < nbMots) continue;
      var r0 = T, c0 = T, r1 = 0, c1 = 0;
      Object.keys(g).forEach(function (k) { var p = k.split(','), r = +p[0], c = +p[1]; r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); });
      if (c1 - c0 + 1 > 9 || r1 - r0 + 1 > 11) continue; // tient sur un écran de téléphone
      places.sort(function (a, b) { return a.r - b.r || a.c - b.c; });
      var num = 0, numeros = {};
      places.forEach(function (p) { p.r -= r0; p.c -= c0; var k = p.r + ',' + p.c; if (!numeros[k]) numeros[k] = ++num; p.n = numeros[k]; p.trouve = false; });
      return { l: r1 - r0 + 1, h: c1 - c0 + 1, mots: places };
    }
    return null;
  }

  /* ---------- taquin : on part de la grille rangée et on mélange par de vrais déplacements (toujours faisable) ---------- */
  function taquinFabriquer(n, coups) {
    var t = []; for (var i = 1; i < n * n; i++) t.push(i); t.push(0);
    var vide = n * n - 1, avant = -1;
    for (var k = 0; k < coups; k++) {
      var r = Math.floor(vide / n), c = vide % n, v = [];
      if (r > 0) v.push(vide - n); if (r < n - 1) v.push(vide + n); if (c > 0) v.push(vide - 1); if (c < n - 1) v.push(vide + 1);
      v = v.filter(function (x) { return x !== avant; });
      var p = v[Math.floor(Math.random() * v.length)]; t[vide] = t[p]; t[p] = 0; avant = vide; vide = p;
    }
    return t;
  }

  /* ---------- l'intrus : 3 objets d'une même famille et 1 d'une autre (faits simples et sûrs) ---------- */
  var FAMILLES = {
    'des fruits': ['🍎', '🍐', '🍌', '🍇', '🍓', '🍒', '🍑', '🍋'], 'des animaux': ['🐶', '🐱', '🐴', '🐮', '🐷', '🐰', '🐑', '🐔'],
    'des moyens de transport': ['🚗', '🚲', '🚌', '🚂', '⛵', '✈️', '🚕', '🛵'], 'des légumes': ['🥕', '🥦', '🌽', '🍅', '🥔', '🧅', '🥒', '🫑'],
    'des fleurs': ['🌹', '🌻', '🌷', '🌼', '🌸', '🌺'], 'des instruments de musique': ['🎹', '🎸', '🎺', '🎻', '🥁', '🪗']
  };

  window.MonCarnetJeux = function (ctx) {
    var $ = ctx.$, esc = ctx.esc, vue = ctx.vue, parler = ctx.parler, melange = ctx.melange, alea = ctx.alea, niv = ctx.niv, noter = ctx.noter, D = ctx.D, sauver = ctx.sauver, accueil = ctx.accueil;
    var NOMS = { sudoku: 'Sudoku', mots: 'Mots croisés', paires: 'Les paires', taquin: 'Le taquin', proverbes: 'Les proverbes', plusmoins: 'Plus ou moins', morpion: 'Le morpion', intrus: 'L’intrus', retrouver: 'Retrouver les visages', respiration: 'Respirer', suite: 'La suite de couleurs', calcul: 'Le calcul', melange: 'Le mot mélangé', cherche: 'Cherche et trouve', bataille: 'La bataille',
      liste: 'La liste de courses', ou: 'Où était-il ?', heure: 'Lire l’heure', monnaie: 'Les courses et la monnaie', couleurs: 'La couleur du mot', compter: 'Combien y en a-t-il ?', contraires: 'Les contraires', rimes: 'Les rimes', ordre: 'Remettre dans l’ordre', quiz: 'Le quiz' };
    var CATEGORIES = [
      { id: 'memoire', ico: '🧠', nom: 'Mémoire', jeux: ['paires', 'suite', 'liste', 'ou', 'retrouver'] },
      { id: 'logique', ico: '🧩', nom: 'Logique', jeux: ['sudoku', 'taquin', 'ordre'] },
      { id: 'mots', ico: '🔤', nom: 'Mots', jeux: ['mots', 'proverbes', 'melange', 'contraires', 'rimes'] },
      { id: 'chiffres', ico: '🔢', nom: 'Chiffres', jeux: ['plusmoins', 'calcul', 'monnaie'] },
      { id: 'plateau', ico: '🎲', nom: 'Cartes et plateau', jeux: ['morpion', 'bataille'] },
      { id: 'images', ico: '🖼️', nom: 'Images', jeux: ['intrus', 'cherche', 'compter', 'couleurs'] },
      { id: 'culture', ico: '🌍', nom: 'Culture et repères', jeux: ['quiz', 'heure'] },
      { id: 'souvenirs', ico: '🎵', nom: 'Musique et souvenirs', jeux: ['retrouver'], liens: [['souv', 'Mes souvenirs'], ['mus', 'Ma musique']] },
      { id: 'calme', ico: '🌿', nom: 'Calme', jeux: ['respiration'] },
      /* v3.12 : l'exercice de l'arbre — SA famille, lue dans l'arbre (maman/arbre.js), avec SON compte. Pas dans le jeu surprise. */
      { id: 'famille', ico: '🌳', nom: 'L’exercice de l’arbre', jeux: ['famlien', 'famparents', 'famannee', 'famphoto'], liens: [['famille', 'Ma famille : fiches, histoires, souvenirs'], ['confirmer', 'Photos et informations à confirmer']] }
    ];
    function retourBtn(id, texte) { return '<button class="btn doux" id="' + id + '">' + esc(texte || 'Retour') + '</button>'; }
    function bravo(texte, rejouer, retour) {
      vue('<div class="bravo">' + esc(texte) + '</div><button class="btn gros" id="enc">Encore une partie</button>' + retourBtn('fin', 'Retour à l’accueil'));
      parler(texte); $('#enc').onclick = rejouer; $('#fin').onclick = retour || accueil;
    }

    /* ================= v3.10 : SON AVIS APRÈS CHAQUE JEU, ET LE TRI SELON SES GOÛTS =================
       À la sortie d'un jeu (fini ou quitté), une fois par jour et par jeu : « Ce jeu vous a plu ? » puis « On le garde ? ».
       Un jeu enlevé disparaît des catégories et du jeu surprise ; il se remet dans les réglages. Rien ne sort du téléphone. */
    var AUTRES_NOMS = { seance: 'L’exercice du jour', bouger: 'Bouger un peu', famlien: 'Qui est-ce pour vous ?', famparents: 'Les parents de…', famannee: 'L’année de naissance', famphoto: 'La photo de famille' };
    var ICO = { sudoku: '🔢', mots: '✏️', paires: '🃏', taquin: '🧩', proverbes: '📜', plusmoins: '↕️', morpion: '⭕', intrus: '🔍', retrouver: '🙂', respiration: '🌿', suite: '🎨', calcul: '➕', melange: '🔤', cherche: '👀', bataille: '🂡',
      liste: '🛒', ou: '📍', heure: '🕰️', monnaie: '💶', couleurs: '🖍️', compter: '🔢', contraires: '↔️', rimes: '🎶', ordre: '📋', quiz: '❓', seance: '⭐', bouger: '🪑', famlien: '👪', famparents: '🌳', famannee: '📅', famphoto: '🖼️' };
    function nomJeu(j) { return NOMS[j] || AUTRES_NOMS[j] || j; }
    /* les noms des jeux, pour l'écran « Suivi » de Kevin (commun.js) */
    try { window.MonCarnetNomsJeux = Object.assign({}, NOMS, AUTRES_NOMS); } catch (e) { /* vieux navigateur */ }
    /* Suivi silencieux (Kevin 16.12) : la partie, son temps, son avis partent au domaine ; rien ne s'affiche pour elle */
    function sv(ev) { try { var c = window.MonCarnetCommun; if (c && c.suivi) c.suivi(ev); } catch (e) { /* jamais bloquant */ } }
    function avisDe(j) { D.avis = D.avis || {}; return D.avis[j] || (D.avis[j] = { oui: 0, un: 0, non: 0 }); }
    function estRetire(j) { return !!(D.retires && D.retires[j]); }
    function retirer(j, oui) { D.retires = D.retires || {}; if (oui) D.retires[j] = ctx.aujourdhui(); else delete D.retires[j]; sauver(); }
    function gout(j) { var a = (D.avis || {})[j]; return a ? 2 * a.oui + a.un - 2 * a.non : 0; }
    function minAvis() { return typeof window.__carnetAvisMin === 'number' ? window.__carnetAvisMin : 4000; }
    function merci(texte, suite) {
      vue('<div class="bravo">' + esc(texte) + '</div><button class="btn gros" id="cont">Continuer</button>'); parler(texte);
      var parti = false, tm = setTimeout(go, 2600);
      function go() { if (parti) return; parti = true; clearTimeout(tm); suite(); }
      $('#cont').onclick = go;
    }
    function avis(j, suite) {
      var a = avisDe(j), auj = ctx.aujourdhui();
      if (a.d === auj) return suite();
      vue('<h1>' + (ICO[j] || '🎲') + ' ' + esc(nomJeu(j)) + '</h1><div class="q">Ce jeu vous a plu ?</div>' +
        '<button class="btn avis" data-a="oui">😍 J’aime beaucoup</button><button class="btn avis" data-a="un">🙂 Un peu</button><button class="btn avis" data-a="non">🙁 Pas trop</button>' + retourBtn('passer', 'Passer'));
      parler('Ce jeu vous a plu ?');
      Array.prototype.forEach.call(document.querySelectorAll('[data-a]'), function (b) {
        b.onclick = function () {
          var r = b.getAttribute('data-a'); a[r]++; a.d = auj; a.dernier = r; sauver(); sv({ k: 'avis', jeu: j, val: r });
          if (r === 'oui') return merci('Merci ! On le garde.', suite);
          vue('<div class="q">On garde « ' + esc(nomJeu(j)) + ' » dans le carnet ?</div><button class="btn gros" id="g-oui">✅ Oui, on le garde</button><button class="btn" id="g-non">🗑️ Non, on l’enlève</button>');
          parler('On le garde dans le carnet ?');
          $('#g-oui').onclick = function () { sv({ k: 'avis', jeu: j, val: 'garde' }); merci('Très bien, on le garde.', suite); };
          $('#g-non').onclick = function () { sv({ k: 'avis', jeu: j, val: 'enleve' }); retirer(j, true); merci('C’est noté : il ne sera plus proposé. On pourra le remettre plus tard.', suite); };
        };
      });
      $('#passer').onclick = function () { a.d = auj; sauver(); suite(); };
    }
    /* Appelé à la sortie d'un jeu : rien si la partie a duré moins de 4 secondes (simple coup d'œil). */
    function apresJeu(j, debut, suite) { if (Date.now() - debut < minAvis()) return suite(); avis(j, suite); }
    function categories() {
      return CATEGORIES.map(function (c) { return { id: c.id, ico: c.ico, nom: c.nom, liens: c.liens, jeux: c.jeux.filter(function (j) { return !estRetire(j); }) }; })
        .filter(function (c) { return c.jeux.length || (c.liens && c.liens.length); });
    }
    /* Ses préférés : les jeux qu'elle a aimés, le mieux aimé d'abord (4 au plus), complétés par le sudoku et les mots croisés. */
    function preferes() {
      var l = Object.keys(NOMS).filter(function (j) { return !estRetire(j) && (D.avis || {})[j] && D.avis[j].oui > 0 && gout(j) > 0; })
        .sort(function (x, y) { return gout(y) - gout(x); }).slice(0, 4);
      ['sudoku', 'mots'].forEach(function (j) { if (l.length < 4 && l.indexOf(j) < 0 && !estRetire(j)) l.push(j); });
      return l.map(function (j) { return { id: j, nom: NOMS[j], ico: ICO[j] || '🎲' }; });
    }
    function poids(j) { var a = (D.avis || {})[j] || { oui: 0, un: 0, non: 0 }; return Math.max(1, 2 + 2 * a.oui + a.un - 2 * a.non); }
    function tirer(liste) {
      var total = 0; liste.forEach(function (j) { total += poids(j); });
      var x = alea(total); for (var i = 0; i < liste.length; i++) { x -= poids(liste[i]); if (x < 0) return liste[i]; }
      return liste[liste.length - 1];
    }
    /* Ses goûts, pour la personne qui aide (réglages) : ce qu'elle aime, et les jeux enlevés, avec « Remettre ». */
    function goutsHtml() {
      var vus = Object.keys(D.avis || {}).filter(function (j) { return nomJeu(j) !== j; }).sort(function (x, y) { return gout(y) - gout(x); });
      var ret = Object.keys(D.retires || {}).filter(function (j) { return nomJeu(j) !== j; });
      return '<div class="notice">Après chaque jeu, elle peut dire si elle aime. Les jeux qu’elle aime sont proposés plus souvent.</div>' +
        (vus.length ? '<ul>' + vus.map(function (j) { var a = D.avis[j]; return '<li>' + (ICO[j] || '') + ' ' + esc(nomJeu(j)) + ' : 😍 ' + a.oui + ' · 🙂 ' + a.un + ' · 🙁 ' + a.non + '</li>'; }).join('') + '</ul>' : '<div class="petit">Pas encore d’avis.</div>') +
        (ret.length ? '<h3>Jeux enlevés</h3>' + ret.map(function (j) { return '<div class="carte ligne"><div>' + esc(nomJeu(j)) + '</div><button class="btn doux" data-remettre="' + esc(j) + '">Remettre</button></div>'; }).join('') : '');
    }


    function ouvrirCategorie(id) {
      var cat = categories().filter(function (c) { return c.id === id; })[0]; if (!cat) return accueil();
      vue('<h1>' + cat.ico + ' ' + esc(cat.nom) + '</h1>' + cat.jeux.map(function (j) { return '<button class="btn" data-j="' + esc(j) + '">' + (ICO[j] || '') + ' ' + esc(nomJeu(j)) + '</button>'; }).join('') +
        (cat.liens || []).map(function (l) { return '<button class="btn" data-l="' + esc(l[0]) + '">' + esc(l[1]) + '</button>'; }).join('') + retourBtn('r'));
      Array.prototype.forEach.call(document.querySelectorAll('[data-j]'), function (b) { b.onclick = function () { ouvrirJeu(b.getAttribute('data-j'), function () { ouvrirCategorie(id); }); }; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-l]'), function (b) { b.onclick = function () { ctx.lien(b.getAttribute('data-l')); }; });
      $('#r').onclick = accueil;
    }
    function ouvrirJeu(j, retour) {
      retour = retour || accueil;
      var f = { sudoku: choixSudoku, mots: motsCroises, paires: paires, taquin: taquin, proverbes: proverbes, plusmoins: plusMoins, morpion: morpion, intrus: intrus, retrouver: retrouver, respiration: respiration, suite: suite, calcul: calcul, melange: motMelange, cherche: cherche, bataille: bataille,
        liste: liste, ou: ou, heure: heure, monnaie: monnaie, couleurs: couleurs, compter: compter, contraires: contraires, rimes: rimes, ordre: ordre, quiz: quiz, famlien: famlien, famparents: famparents, famannee: famannee, famphoto: famphoto }[j];
      if (!f) return;
      var debut = Date.now();
      f(function () { var s = Math.round((Date.now() - debut) / 1000); if (s >= 3) sv({ k: 'partie', jeu: j, duree: Math.min(s, 4 * 3600) }); apresJeu(j, debut, retour); });
    }

    /* ---------- SUDOKU ---------- */
    function choixSudoku(retour) {
      var en = D.sudoku && D.sudoku.jeu && D.sudoku.jeu.indexOf(0) >= 0 ? D.sudoku : null, n = niv('sudoku').n;
      vue('<h1>Sudoku</h1>' + (en ? '<button class="btn gros" id="rep">Reprendre ma grille</button>' : '') +
        '<button class="btn" data-n="4">Petite grille (4 × 4)</button><button class="btn" data-n="6">Moyenne grille (6 × 6)</button><button class="btn" data-n="9">Grande grille (9 × 9)</button>' +
        '<div class="aide">Conseil : ' + (n <= 1 ? 'la petite grille' : n <= 2 ? 'la moyenne grille' : 'la grande grille') + '.</div>' + retourBtn('r'));
      if (en) $('#rep').onclick = function () { sudoku(en, retour); };
      Array.prototype.forEach.call(document.querySelectorAll('[data-n]'), function (b) {
        b.onclick = function () {
          var taille = +b.getAttribute('data-n'), lv = niv('sudoku').n;
          var garder = taille === 4 ? (lv <= 1 ? 10 : lv <= 3 ? 8 : 6) : taille === 6 ? (lv <= 2 ? 22 : lv <= 4 ? 18 : 15) : (lv <= 2 ? 40 : lv === 3 ? 34 : lv === 4 ? 30 : 26);
          vue('<div class="q">Je prépare la grille…</div>');
          setTimeout(function () { D.sudoku = sdkFabriquer(taille, garder, melange); sauver(); sudoku(D.sudoku, retour); }, 30);
        };
      });
      $('#r').onclick = retour;
    }
    function sudoku(s, retour) {
      var n = s.n, sel = -1, revoir = {};
      function dessiner() {
        var br = FORMES[n][0], bc = FORMES[n][1], h = '';
        for (var i = 0; i < n * n; i++) {
          var r = Math.floor(i / n), c = i % n, fixe = s.depart[i] > 0, cl = 'sdk-c' + (fixe ? ' fixe' : '') + (i === sel ? ' sel' : '') + (revoir[i] ? ' revoir' : '') +
            ((c + 1) % bc === 0 && c < n - 1 ? ' bd' : '') + ((r + 1) % br === 0 && r < n - 1 ? ' bb' : '');
          h += '<button class="' + cl + '" data-i="' + i + '"' + (fixe ? ' disabled' : '') + ' aria-label="Case ' + (r + 1) + ', ' + (c + 1) + '">' + (s.jeu[i] || '') + '</button>';
        }
        var pave = ''; for (var v = 1; v <= n; v++) pave += '<button class="btn chiffre" data-v="' + v + '">' + v + '</button>';
        vue('<div class="q">Sudoku</div><div class="aide petit">Chaque ligne, chaque colonne et chaque bloc ont tous les chiffres de 1 à ' + n + ', une seule fois.</div>' +
          '<div class="sdk n' + n + '" style="grid-template-columns:repeat(' + n + ',1fr)">' + h + '</div>' +
          '<div class="pave">' + pave + '<button class="btn chiffre" data-v="0" aria-label="Effacer">⌫</button></div>' +
          '<div class="ligne"><button class="btn doux" id="ind">Un indice</button><button class="btn doux" id="ver">Vérifier</button></div>' + retourBtn('r', 'Garder pour plus tard'));
        Array.prototype.forEach.call(document.querySelectorAll('.sdk-c'), function (b) { b.onclick = function () { sel = +b.getAttribute('data-i'); dessiner(); }; });
        Array.prototype.forEach.call(document.querySelectorAll('[data-v]'), function (b) {
          b.onclick = function () {
            if (sel < 0 || s.depart[sel]) return;
            s.jeu[sel] = +b.getAttribute('data-v'); delete revoir[sel]; sauver();
            if (s.jeu.indexOf(0) < 0 && s.jeu.join() === s.sol.join()) { noter('sudoku', Object.keys(revoir).length === 0); D.sudoku = null; sauver(); return bravo('La grille est terminée. Bravo !', choixSudoku.bind(null, retour), retour); }
            dessiner();
          };
        });
        $('#ind').onclick = function () {
          var vides = []; s.jeu.forEach(function (x, i) { if (x !== s.sol[i]) vides.push(i); });
          if (!vides.length) return; var i = sel >= 0 && s.jeu[sel] !== s.sol[sel] ? sel : vides[alea(vides.length)];
          s.jeu[i] = s.sol[i]; sel = i; delete revoir[i]; sauver();
          if (s.jeu.join() === s.sol.join()) { noter('sudoku', false); D.sudoku = null; sauver(); return bravo('La grille est terminée. Bravo !', choixSudoku.bind(null, retour), retour); }
          dessiner();
        };
        $('#ver').onclick = function () { revoir = {}; var k = 0; s.jeu.forEach(function (x, i) { if (x && x !== s.sol[i]) { revoir[i] = 1; k++; } }); dessiner(); parler(k ? 'Il y a ' + k + ' case' + (k > 1 ? 's' : '') + ' à revoir, en orange.' : 'Tout ce qui est rempli est juste.'); };
        $('#r').onclick = retour;
      }
      dessiner();
    }

    /* ---------- MOTS CROISÉS ---------- */
    function motsCroises(retour) {
      var lv = niv('mots').n, nb = lv <= 1 ? 4 : lv <= 2 ? 5 : lv <= 3 ? 6 : lv === 4 ? 7 : 8, mx = lv <= 2 ? 6 : lv <= 3 ? 8 : 9;
      var en = D.motsCroises && D.motsCroises.mots && D.motsCroises.mots.some(function (m) { return !m.trouve; }) ? D.motsCroises : null;
      var g = en; for (var e = 0; !g && e < 12; e++) g = mcFabriquer(Math.max(4, nb - (e >> 2)), mx, melange); // si les mots ne se croisent pas, on réessaie (puis un mot de moins) if (!g) return vue('<div class="carte">Pas de grille pour l’instant.</div>' + retourBtn('r')), ($('#r').onclick = retour);
      D.motsCroises = g; sauver();
      var aides = 0;
      function dessiner(choisi, message) {
        var cases = {}, nums = {};
        g.mots.forEach(function (m) {
          for (var k = 0; k < m.mot.length; k++) { var key = (m.dir ? m.r + k : m.r) + ',' + (m.dir ? m.c : m.c + k); cases[key] = cases[key] || { l: m.mot[k], vu: false }; if (m.trouve) cases[key].vu = true; }
          nums[m.r + ',' + m.c] = m.n;
        });
        var h = '';
        for (var r = 0; r < g.l; r++) for (var c = 0; c < g.h; c++) {
          var k = r + ',' + c, x = cases[k];
          h += x ? '<div class="mc-c">' + (nums[k] ? '<span class="mc-n">' + nums[k] + '</span>' : '') + (x.vu ? esc(x.l) : '') + '</div>' : '<div class="mc-c noir"></div>';
        }
        var defs = function (dir) {
          return g.mots.filter(function (m) { return m.dir === dir; }).map(function (m) {
            var i = g.mots.indexOf(m);
            return '<button class="btn def' + (m.trouve ? ' fait' : '') + (choisi === i ? ' sel' : '') + '" data-m="' + i + '">' + m.n + '. ' + esc(m.def) + ' <small>(' + m.mot.length + ' lettres)</small></button>';
          }).join('');
        };
        var m = choisi != null ? g.mots[choisi] : null;
        vue('<div class="q">Mots croisés</div><div class="mc" style="grid-template-columns:repeat(' + g.h + ',1fr)">' + h + '</div>' +
          (m ? '<div class="carte"><b>' + m.n + '. ' + esc(m.def) + '</b> (' + m.mot.length + ' lettres)' + (message ? '<div class="aide">' + esc(message) + '</div>' : '') +
            '<input id="rep" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="' + m.mot.length + '" placeholder="Votre mot">' +
            '<button class="btn gros" id="ok">Écrire ce mot</button><div class="ligne"><button class="btn doux" id="let">Une lettre</button><button class="btn doux" id="voir">Voir le mot</button></div></div>' : '<div class="aide">Touchez une définition.</div>') +
          '<h2>Horizontal →</h2>' + defs(0) + '<h2>Vertical ↓</h2>' + defs(1) + retourBtn('r', 'Garder pour plus tard'));
        Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-m'); if (!g.mots[i].trouve) dessiner(i); }; });
        if (m) {
          var champ = $('#rep'), indice = 0;
          $('#ok').onclick = function () {
            if (sansAccent(champ.value) === m.mot) { m.trouve = true; sauver(); parler(m.mot); finiOuPas(); }
            else dessiner(choisi, champ.value.trim() ? 'Pas tout à fait. Essayons encore : il commence par « ' + m.mot[0] + ' ».' : 'Écrivez le mot dans la case.');
          };
          $('#let').onclick = function () { aides++; indice = Math.min(m.mot.length, (sansAccent(champ.value).length || 0) + 1); champ.value = m.mot.slice(0, indice); champ.focus(); };
          $('#voir').onclick = function () { aides += 2; m.trouve = true; sauver(); dessiner(null, ''); parler('Le mot était ' + m.mot); setTimeout(finiOuPas, 0); };
        }
        $('#r').onclick = retour;
      }
      function finiOuPas() {
        if (g.mots.every(function (x) { return x.trouve; })) { noter('mots', aides <= 2); D.motsCroises = null; sauver(); return bravo('La grille est remplie. Bravo !', motsCroises.bind(null, retour), retour); }
        dessiner(null);
      }
      dessiner(null);
    }

    /* ---------- LES PAIRES ---------- */
    var SYMB = ['🍎', '🌻', '🐟', '🚲', '☕', '🎈', '🏠', '🍰', '⭐', '🐦', '🌙', '🎁'];
    function paires(retour) {
      var lv = niv('paires').n, nb = lv <= 1 ? 3 : lv === 2 ? 4 : lv === 3 ? 6 : 8;
      var sym = melange(SYMB).slice(0, nb), cartes = melange(sym.concat(sym)), ouv = [], trouves = {}, coups = 0, bloque = false;
      function dessiner() {
        vue('<div class="q">Retrouvez les paires</div><div class="cartes" id="g"></div>' + retourBtn('r'));
        cartes.forEach(function (c, i) {
          var b = document.createElement('button'), vis = ouv.indexOf(i) >= 0 || trouves[c];
          b.className = 'btn carte-jeu' + (trouves[c] ? ' fait' : vis ? ' vue' : ''); b.textContent = vis ? c : '?'; b.setAttribute('aria-label', vis ? c : 'Carte retournée');
          b.onclick = function () {
            if (bloque || vis) return; ouv.push(i); dessiner();
            if (ouv.length === 2) {
              coups++; bloque = true;
              setTimeout(function () {
                if (cartes[ouv[0]] === cartes[ouv[1]]) trouves[cartes[ouv[0]]] = 1; ouv = []; bloque = false;
                if (Object.keys(trouves).length === nb) { noter('paires', coups <= nb * 2); return bravo('Toutes les paires sont trouvées. Bravo !', paires.bind(null, retour), retour); }
                dessiner();
              }, 900);
            }
          };
          $('#g').appendChild(b);
        });
        $('#r').onclick = retour;
      }
      dessiner();
    }

    /* ---------- LE TAQUIN ---------- */
    function taquin(retour) {
      var lv = niv('taquin').n, n = 3, t = taquinFabriquer(n, lv <= 1 ? 8 : lv === 2 ? 14 : lv === 3 ? 24 : 40), coups = 0;
      function range() { for (var i = 0; i < n * n - 1; i++) if (t[i] !== i + 1) return false; return true; }
      function dessiner() {
        vue('<div class="q">Le taquin</div><div class="aide petit">Rangez les nombres de 1 à 8. Touchez un nombre à côté de la case vide.</div><div class="cartes" id="g"></div>' + retourBtn('r'));
        t.forEach(function (v, i) {
          var b = document.createElement('button'); b.className = 'btn carte-jeu' + (v ? '' : ' vide'); b.textContent = v || ''; b.setAttribute('aria-label', v ? 'Nombre ' + v : 'Case vide');
          b.onclick = function () {
            var z = t.indexOf(0), rz = Math.floor(z / n), cz = z % n, r = Math.floor(i / n), c = i % n;
            if (!v || Math.abs(rz - r) + Math.abs(cz - c) !== 1) return;
            t[z] = v; t[i] = 0; coups++;
            if (range()) { noter('taquin', coups <= 60); return bravo('Tout est rangé. Bravo !', taquin.bind(null, retour), retour); }
            dessiner();
          };
          $('#g').appendChild(b);
        });
        $('#r').onclick = retour;
      }
      dessiner();
    }

    /* ---------- LES PROVERBES ---------- */
    function proverbes(retour) {
      var P = ctx.PROVERBES, pv = P[alea(P.length)], lv = niv('langage').n, k = lv <= 1 ? 2 : lv === 2 ? 3 : 4;
      var choix = melange(melange(P.filter(function (x) { return x !== pv; })).slice(0, k - 1).map(function (x) { return x[1]; }).concat([pv[1]])), essai = 0;
      function dessiner(msg) {
        vue('<div class="q">' + esc(pv[0]) + ' …</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') + '<div id="z"></div><button class="btn doux" id="sais">Je ne sais pas</button>' + retourBtn('r'));
        choix.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn'; b.textContent = c;
          b.onclick = function () {
            if (c === pv[1]) { noter('langage', essai === 0); return bravo(pv[0] + ' ' + pv[1] + '.', proverbes.bind(null, retour), retour); }
            essai++; choix = choix.filter(function (x) { return x !== c; }); dessiner('Essayons encore ensemble.');
          };
          $('#z').appendChild(b);
        });
        $('#sais').onclick = function () { noter('langage', false); bravo('C’était : ' + pv[0] + ' ' + pv[1] + '.', proverbes.bind(null, retour), retour); };
        $('#r').onclick = retour;
      }
      dessiner('');
    }

    /* ---------- PLUS OU MOINS ---------- */
    function plusMoins(retour) {
      var lv = niv('plusmoins').n, max = lv <= 1 ? 10 : lv === 2 ? 20 : lv <= 4 ? 50 : 100, cible = 1 + alea(max), essais = 0, bas = 1, haut = max;
      function dessiner(msg) {
        var h = '';
        if (max <= 20) { for (var v = bas; v <= haut; v++) h += '<button class="btn chiffre" data-v="' + v + '">' + v + '</button>'; }
        vue('<div class="q">J’ai choisi un nombre entre 1 et ' + max + '.</div><div class="aide">' + esc(msg || 'À vous de le trouver !') + '</div>' +
          (max <= 20 ? '<div class="pave">' + h + '</div>' : '<input id="pm" inputmode="numeric" placeholder="Un nombre entre ' + bas + ' et ' + haut + '"><button class="btn gros" id="ok">Essayer</button>') + retourBtn('r'));
        function essayer(v) {
          if (!(v >= 1 && v <= max)) return dessiner('Un nombre entre 1 et ' + max + ', s’il vous plaît.');
          essais++;
          if (v === cible) { noter('plusmoins', essais <= Math.ceil(Math.log2(max)) + 2); return bravo('Bravo, c’était ' + cible + ' !', plusMoins.bind(null, retour), retour); }
          if (v < cible) { bas = Math.max(bas, v + 1); dessiner('C’est plus grand que ' + v + '.'); } else { haut = Math.min(haut, v - 1); dessiner('C’est plus petit que ' + v + '.'); }
          parler(v < cible ? 'C’est plus grand.' : 'C’est plus petit.');
        }
        Array.prototype.forEach.call(document.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { essayer(+b.getAttribute('data-v')); }; });
        if ($('#ok')) $('#ok').onclick = function () { essayer(parseInt($('#pm').value, 10)); };
        $('#r').onclick = retour;
      }
      dessiner('');
    }

    /* ---------- LE MORPION (le téléphone joue gentiment) ---------- */
    var LIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    function gagnant(p) { for (var i = 0; i < LIGNES.length; i++) { var l = LIGNES[i]; if (p[l[0]] && p[l[0]] === p[l[1]] && p[l[1]] === p[l[2]]) return p[l[0]]; } return p.indexOf('') < 0 ? 'nul' : ''; }
    function morpion(retour) {
      var p = ['', '', '', '', '', '', '', '', ''], lv = niv('morpion').n, fin = '';
      function coupTel() {
        var libres = []; p.forEach(function (x, i) { if (!x) libres.push(i); });
        function chercher(sig) { for (var i = 0; i < libres.length; i++) { var q = p.slice(); q[libres[i]] = sig; if (gagnant(q) === sig) return libres[i]; } return -1; }
        var malin = alea(5) < lv; // plus le niveau monte, plus le téléphone réfléchit
        var c = malin ? chercher('◯') : -1; if (c < 0 && malin) c = chercher('✕');
        if (c < 0) c = libres[alea(libres.length)];
        p[c] = '◯';
      }
      function dessiner() {
        vue('<div class="q">Le morpion</div><div class="aide petit">Vous avez les ✕. Alignez-en trois.</div><div class="cartes" id="g"></div>' + (fin ? '' : retourBtn('r')));
        p.forEach(function (x, i) {
          var b = document.createElement('button'); b.className = 'btn carte-jeu'; b.textContent = x; b.setAttribute('aria-label', x ? (x === '✕' ? 'Votre croix' : 'Rond du téléphone') : 'Case libre');
          b.onclick = function () {
            if (x || fin) return; p[i] = '✕'; fin = gagnant(p);
            if (!fin) { coupTel(); fin = gagnant(p); }
            if (fin) {
              noter('morpion', fin === '✕');
              return setTimeout(function () { bravo(fin === '✕' ? 'Vous avez gagné. Bravo !' : fin === 'nul' ? 'Match nul, bien joué !' : 'Le téléphone a gagné cette fois. Une revanche ?', morpion.bind(null, retour), retour); }, 700), dessiner();
            }
            dessiner();
          };
          $('#g').appendChild(b);
        });
        if ($('#r')) $('#r').onclick = retour;
      }
      dessiner();
    }

    /* ---------- L'INTRUS ---------- */
    function intrus(retour) {
      var noms = Object.keys(FAMILLES), f = noms[alea(noms.length)], autre = melange(noms.filter(function (x) { return x !== f; }))[0];
      var bons = melange(FAMILLES[f]).slice(0, 3), x = FAMILLES[autre][alea(FAMILLES[autre].length)], choix = melange(bons.concat([x])), essai = 0;
      function dessiner(msg) {
        vue('<div class="q">Lequel n’est pas comme les autres ?</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') + '<div class="cartes deux" id="g"></div><button class="btn doux" id="sais">Je ne sais pas</button>' + retourBtn('r'));
        choix.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn carte-jeu'; b.textContent = c;
          b.onclick = function () {
            if (c === x) { noter('intrus', essai === 0); return bravo('Oui ! Les autres sont ' + f + '.', intrus.bind(null, retour), retour); }
            essai++; dessiner('Regardez bien : trois vont ensemble.');
          };
          $('#g').appendChild(b);
        });
        $('#sais').onclick = function () { noter('intrus', false); bravo('C’était ' + x + ' : les autres sont ' + f + '.', intrus.bind(null, retour), retour); };
        $('#r').onclick = retour;
      }
      dessiner('');
    }

    /* ---------- RETROUVER LES VISAGES : récupération espacée, sur les photos ajoutées sur cet appareil ---------- */
    var DELAIS = [0, 1, 2, 4, 7, 14, 30]; // jours avant de redemander, selon la boîte
    function retrouver(retour) {
      var ph = D.photos.filter(function (p) { return p.nom; });
      if (ph.length < 2) { vue('<h1>Retrouver les visages</h1><div class="carte">Il faut au moins deux photos avec un prénom. La personne qui aide peut les ajouter dans les réglages.</div>' + retourBtn('r')); $('#r').onclick = retour; return; }
      D.retrouver = D.retrouver || {};
      var auj = ctx.aujourdhui(), dus = ph.filter(function (p) { var e = D.retrouver[p.nom]; return !e || e.pro <= auj; });
      if (!dus.length) dus = melange(ph).slice(0, 2);
      var file = melange(dus).slice(0, 5), dejaRevu = {}, bons = 0;
      function plusJours(j) { var d = new Date(); d.setDate(d.getDate() + j); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
      function noterPhoto(p, ok) {
        var e = D.retrouver[p.nom] || { b: 0 }; e.b = ok ? Math.min(DELAIS.length - 1, e.b + 1) : 0; e.pro = plusJours(DELAIS[e.b]); D.retrouver[p.nom] = e; sauver();
      }
      function suivante() {
        if (!file.length) return bravo(bons ? 'Vous avez retrouvé ' + bons + ' visage' + (bons > 1 ? 's' : '') + '. Bravo !' : 'C’est fini pour aujourd’hui. Merci !', retrouver.bind(null, retour), retour);
        var p = file.shift(), noms = ph.map(function (x) { return x.nom; }).filter(function (v, i, a) { return a.indexOf(v) === i && v !== p.nom; });
        var choix = melange(melange(noms).slice(0, Math.min(3, noms.length)).concat([p.nom]));
        vue('<div class="q">Qui est-ce ?</div><img class="photo" alt="" src="' + p.data + '"><div id="z"></div><button class="btn doux" id="sais">Je ne sais pas</button>' + retourBtn('r'));
        choix.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn'; b.textContent = c;
          b.onclick = function () { montrer(p, c === p.nom); };
          $('#z').appendChild(b);
        });
        $('#sais').onclick = function () { montrer(p, false); };
        $('#r').onclick = retour;
      }
      function montrer(p, ok) {
        if (!dejaRevu[p.nom]) { noterPhoto(p, ok); noter('personnes', ok); }
        if (ok) bons++;
        else if (!dejaRevu[p.nom]) { dejaRevu[p.nom] = 1; file.push(p); } // on la revoit un peu plus tard, dans la même séance
        var t = p.nom + (p.lien ? ', ' + p.lien : '') + '.';
        vue((ok ? '<div class="bravo">Oui, c’est bien ça.</div>' : '<div class="q">C’est :</div>') + '<img class="photo" alt="" src="' + p.data + '"><div class="bravo">' + esc(t) + '</div>' +
          (p.legende ? '<div class="carte">' + esc(p.legende) + '</div>' : '') + '<button class="btn gros" id="s">Continuer</button>');
        parler(t); $('#s').onclick = suivante;
      }
      suivante();
    }

    /* ---------- RESPIRER ---------- */
    function respiration(retour) {
      var tours = 0, minuteur = null;
      vue('<div class="q">Respirer doucement</div><div class="souffle"><div class="bulle" id="b"></div></div><div class="q" id="t">Installez-vous.</div>' + retourBtn('r', 'Arrêter'));
      function cycle() {
        var b = $('#b'), t = $('#t'); if (!b) return;
        t.textContent = 'On inspire…'; b.className = 'bulle grand';
        minuteur = setTimeout(function () {
          if (!$('#b')) return; t.textContent = 'On souffle…'; b.className = 'bulle';
          minuteur = setTimeout(function () { tours++; if (tours >= 6) { noter('respiration', true); return bravo('Bien. On a respiré une minute ensemble.', respiration.bind(null, retour), retour); } cycle(); }, 5000);
        }, 4000);
      }
      $('#r').onclick = function () { clearTimeout(minuteur); retour(); };
      minuteur = setTimeout(cycle, 1500);
    }

    /* ---------- MAINTENANT : l'heure, le jour, ce qui vient ---------- */
    function saison(d) { var m = d.getMonth() + 1, j = d.getDate(), k = m * 100 + j; return k >= 321 && k < 621 ? 'le printemps' : k >= 621 && k < 923 ? 'l’été' : k >= 923 && k < 1221 ? 'l’automne' : 'l’hiver'; }
    function maintenant() {
      var d = new Date(), hh = d.getHours(), mm = ('0' + d.getMinutes()).slice(-2), r = ctx.prochainRappel(), rv = ctx.rdvAVenir()[0];
      var jour = ctx.JOURS[d.getDay()], date = d.getDate() + ' ' + ctx.MOIS[d.getMonth()] + ' ' + d.getFullYear();
      var phrase = 'Nous sommes ' + jour + ' ' + date + '. Il est ' + hh + ' heures ' + (+mm ? +mm : '') + '. ' + ctx.moment() + '. C’est ' + saison(d) + '.' + (window.MonCarnetFetes ? ' ' + window.MonCarnetFetes.phrase(d) : '');
      var fetes = window.MonCarnetFetes ? window.MonCarnetFetes.du(d) : [];
      vue('<h1>Maintenant</h1><div class="grand-heure">' + hh + ' h ' + mm + '</div><div class="date">' + esc(jour) + '<br>' + esc(date) + '</div>' +
        '<div class="moment">' + esc(ctx.moment()) + ' · c’est ' + esc(saison(d)) + '</div>' +
        (fetes.length ? '<div class="carte fete-jour">🌸 <b>Fête du jour</b> : ' + esc(fetes.join(', ')) + '</div>' : '') +
        (r ? '<div class="carte rappel"><b>À ' + esc(r.heure) + '</b> : ' + esc(r.texte) + '</div>' : '<div class="carte">Rien d’autre de prévu aujourd’hui.</div>') +
        (rv ? '<div class="carte rappel"><b>Prochain rendez-vous</b> : ' + esc(ctx.libelleJour(rv.d)) + (rv.h ? ' à ' + esc(rv.h) : '') + ' — ' + esc(rv.t) + '</div>' : '') +
        '<button class="btn gros" id="l">🔊 Écouter</button>' + retourBtn('r'));
      $('#l').onclick = function () { parler(phrase + (r ? ' À ' + r.heure + ' : ' + r.texte + '.' : '')); };
      $('#r').onclick = accueil;
      parler(phrase);
    }

    /* ---------- LA SUITE DE COULEURS : regarder, puis refaire (mémoire) ---------- */
    var COULEURS = [['rouge', '#e0524f'], ['bleu', '#3d7fd9'], ['vert', '#3aa857'], ['jaune', '#e8b923']];
    function bip(i) {
      try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; bip.c = bip.c || new A(); var o = bip.c.createOscillator(), g = bip.c.createGain();
        o.frequency.value = [330, 392, 494, 587][i] || 440; g.gain.value = 0.12; o.connect(g); g.connect(bip.c.destination); o.start(); o.stop(bip.c.currentTime + 0.3); } catch (e) {}
    }
    function suiteLongueur(n) { return Math.min(7, Math.max(2, n + 1)); }
    function suite(retour) {
      var long = suiteLongueur(niv('suite').n), seq = [], pos = 0, actif = false, rates = 0, minuteur = null;
      for (var k = 0; k < long; k++) seq.push(alea(4));
      vue('<div class="q">Regardez la suite de ' + long + ' couleurs, puis refaites-la.</div><div class="aide" id="m">Regardez bien…</div><div class="simon" id="g"></div>' + retourBtn('r'));
      COULEURS.forEach(function (c, i) {
        var b = document.createElement('button'); b.className = 'simon-b'; b.style.background = c[1]; b.setAttribute('aria-label', c[0]); b.setAttribute('data-i', i);
        b.onclick = function () { toucher(i, b); }; $('#g').appendChild(b);
      });
      function allumer(i) { var b = document.querySelector('.simon-b[data-i="' + i + '"]'); if (!b) return; b.classList.add('allume'); bip(i); setTimeout(function () { b.classList.remove('allume'); }, 450); }
      function montrer() {
        actif = false; pos = 0; var k = 0; $('#m').textContent = 'Regardez bien…';
        (function pas() { if (!$('#g')) return; if (k >= seq.length) { actif = true; $('#m').textContent = 'À vous ! Touchez les couleurs dans le même ordre.'; return; } allumer(seq[k++]); minuteur = setTimeout(pas, 800); })();
      }
      function toucher(i) {
        if (!actif) return; allumer(i);
        if (i === seq[pos]) { pos++; if (pos === seq.length) { actif = false; noter('suite', rates === 0); setTimeout(function () { bravo('Bravo, toute la suite de ' + long + ' couleurs !', suite.bind(null, retour), retour); }, 500); } return; }
        rates++; actif = false;
        if (rates >= 2) { noter('suite', false); return bravo('Cette suite était longue. On en refait une ?', suite.bind(null, retour), retour); }
        $('#m').textContent = 'Presque ! On regarde encore une fois.'; parler('Presque ! On regarde encore une fois.'); minuteur = setTimeout(montrer, 1500);
      }
      $('#r').onclick = function () { clearTimeout(minuteur); retour(); };
      minuteur = setTimeout(montrer, 1000);
    }

    /* ---------- LE CALCUL : trois réponses, une seule bonne (chiffres) ---------- */
    function calculFabriquer(n) {
      var a, b, op, res;
      if (n <= 1) { a = 1 + alea(9); b = 1 + alea(9); op = '+'; }
      else if (n === 2) { a = 10 + alea(40); b = 1 + alea(9); op = alea(2) ? '+' : '−'; }
      else if (n === 3) { a = 20 + alea(80); b = 10 + alea(40); op = alea(2) ? '+' : '−'; }
      else if (n === 4) { a = 2 + alea(8); b = 2 + alea(8); op = '×'; }
      else { var t = alea(3); if (t === 0) { a = 2 + alea(8); b = 2 + alea(8); op = '×'; } else { a = 50 + alea(150); b = 10 + alea(90); op = t === 1 ? '+' : '−'; } }
      if (op === '−' && b > a) { var x = a; a = b; b = x; }
      res = op === '+' ? a + b : op === '−' ? a - b : a * b;
      var choix = [res], ecart = Math.max(2, Math.round(res / 10));
      for (var essai = 0; choix.length < 3 && essai < 50; essai++) { var v = res + (alea(2) ? 1 : -1) * (1 + alea(ecart)); if (v >= 0 && choix.indexOf(v) < 0) choix.push(v); }
      return { q: a + ' ' + op + ' ' + b, res: res, choix: choix };
    }
    function calcul(retour) {
      var ex = calculFabriquer(niv('calcul').n), choix = melange(ex.choix), essai = 0;
      function dessiner(msg) {
        vue('<div class="q">Combien font ' + esc(ex.q) + ' ?</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') + '<div class="pave" id="g"></div>' + retourBtn('r'));
        choix.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn chiffre grand-chiffre'; b.textContent = c;
          b.onclick = function () {
            if (c === ex.res) { noter('calcul', essai === 0); return bravo('Oui ! ' + ex.q + ' = ' + ex.res + '.', calcul.bind(null, retour), retour); }
            essai++; if (essai >= 2) { noter('calcul', false); return bravo('C’était ' + ex.res + ' (' + ex.q + '). On en fait un autre ?', calcul.bind(null, retour), retour); }
            choix = choix.filter(function (x) { return x !== c; }); dessiner('Pas tout à fait. Essayez encore !');
          };
          $('#g').appendChild(b);
        });
        $('#r').onclick = retour;
      }
      dessiner(''); parler('Combien font ' + ex.q.replace('−', 'moins').replace('×', 'fois') + ' ?');
    }

    /* ---------- LE MOT MÉLANGÉ : remettre les lettres dans l'ordre (mots) ---------- */
    function melangeFabriquer(n) {
      var maxL = n <= 1 ? 4 : n === 2 ? 5 : n === 3 ? 6 : 8, minL = n <= 2 ? 3 : 4;
      var l = MOTS.filter(function (m) { var w = sansAccent(m[0]); return w.length >= minL && w.length <= maxL; });
      var m = l[alea(l.length)], mot = sansAccent(m[0]), lettres = mot.split(''), t = 0;
      do { lettres = melange(lettres); t++; } while (lettres.join('') === mot && t < 20);
      return { mot: mot, indice: m[1], lettres: lettres };
    }
    function motMelange(retour) {
      var ex = melangeFabriquer(niv('melange').n), pris = [], essai = 0;
      function dessiner(msg) {
        var rep = pris.map(function (k) { return ex.lettres[k]; }).join('');
        vue('<div class="q">Remettez les lettres dans l’ordre</div><div class="aide">Indice : ' + esc(ex.indice) + '</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') +
          '<div class="mot-rep">' + (esc(rep) || '&nbsp;') + '<span class="reste">' + '_'.repeat(ex.mot.length - rep.length) + '</span></div><div class="pave" id="g"></div>' +
          '<button class="btn doux" id="eff">⌫ Effacer</button><button class="btn doux" id="sais">Je ne sais pas</button>' + retourBtn('r'));
        ex.lettres.forEach(function (c, k) {
          if (pris.indexOf(k) >= 0) return;
          var b = document.createElement('button'); b.className = 'btn chiffre'; b.textContent = c;
          b.onclick = function () {
            pris.push(k);
            if (pris.length < ex.mot.length) return dessiner(msg);
            var fait = pris.map(function (j) { return ex.lettres[j]; }).join('');
            if (fait === ex.mot) { noter('melange', essai === 0); return bravo('Bravo ! C’était « ' + ex.mot + ' ».', motMelange.bind(null, retour), retour); }
            essai++; pris = []; dessiner('Ce n’est pas encore ça. Réessayez !');
          };
          $('#g').appendChild(b);
        });
        $('#eff').onclick = function () { pris.pop(); dessiner(msg); };
        $('#sais').onclick = function () { noter('melange', false); bravo('C’était « ' + ex.mot + ' ».', motMelange.bind(null, retour), retour); };
        $('#r').onclick = retour;
      }
      dessiner('');
    }

    /* ---------- CHERCHE ET TROUVE : retrouver une image parmi d'autres (attention) ---------- */
    function chercheFabriquer(n) {
      var tous = []; Object.keys(FAMILLES).forEach(function (f) { tous = tous.concat(FAMILLES[f]); });
      var nb = n <= 1 ? 6 : n === 2 ? 9 : n === 3 ? 12 : 16, l = melange(tous).slice(0, nb);
      return { cible: l[alea(l.length)], grille: l };
    }
    function cherche(retour) {
      var ex = chercheFabriquer(niv('cherche').n), rates = 0;
      vue('<div class="q">Où est ' + ex.cible + ' ?</div><div class="aide" id="m">Touchez-le quand vous l’avez trouvé.</div><div class="cartes ' + (ex.grille.length > 9 ? 'quatre' : '') + '" id="g"></div>' + retourBtn('r'));
      ex.grille.forEach(function (c) {
        var b = document.createElement('button'); b.className = 'btn carte-jeu'; b.textContent = c;
        b.onclick = function () {
          if (c === ex.cible) { noter('cherche', rates === 0); return bravo('Trouvé ! Bravo.', cherche.bind(null, retour), retour); }
          rates++; b.classList.add('vide'); $('#m').textContent = 'Non, pas celui-là. Cherchez encore !';
        };
        $('#g').appendChild(b);
      });
      $('#r').onclick = retour;
    }

    /* ---------- LA BATAILLE : la carte la plus forte gagne (pour le plaisir) ---------- */
    var RANGS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi', 'As'], COULEURS_CARTES = ['♥', '♦', '♣', '♠'];
    function carteHtml(c) { return '<div class="carte-bataille' + (c.c < 2 ? ' rouge' : '') + '"><span>' + esc(RANGS[c.r]) + '</span><span class="sym">' + COULEURS_CARTES[c.c] + '</span></div>'; }
    function bataille(retour) {
      var paquet = []; for (var r = 0; r < 13; r++) for (var c = 0; c < 4; c++) paquet.push({ r: r, c: c });
      paquet = melange(paquet); var tour = 0, moi = 0, lui = 0, TOURS = 10;
      function dessiner(haut) {
        vue('<h1>La bataille</h1><div class="aide">Tour ' + Math.min(tour + 1, TOURS) + ' sur ' + TOURS + ' · Vous ' + moi + ' – ' + lui + ' Téléphone</div>' + (haut || '<div class="q">Touchez « Retourner » pour voir les cartes.</div>') +
          '<button class="btn gros" id="ret">🂠 Retourner</button>' + retourBtn('r'));
        $('#ret').onclick = jouer; $('#r').onclick = retour;
      }
      function jouer() {
        var a = paquet.pop(), b = paquet.pop(), msg; tour++;
        if (a.r > b.r) { moi++; msg = 'Vous gagnez ce tour ! 🎉'; } else if (a.r < b.r) { lui++; msg = 'Le téléphone gagne ce tour.'; } else msg = 'Égalité !';
        var duel = '<div class="duel"><div>Vous' + carteHtml(a) + '</div><div>Téléphone' + carteHtml(b) + '</div></div>';
        if (tour >= TOURS) {
          noter('bataille', true);
          bravo(moi > lui ? 'Vous gagnez la partie ' + moi + ' à ' + lui + ' ! 🏆' : moi < lui ? 'Le téléphone gagne ' + lui + ' à ' + moi + '. La revanche ?' : 'Égalité ' + moi + ' partout !', bataille.bind(null, retour), retour);
          var z = document.querySelector('.bravo'); if (z) z.insertAdjacentHTML('beforebegin', duel + '<div class="aide">Dernier tour : ' + esc(msg.replace(/ ?🎉/, '')) + '</div>');
          return;
        }
        dessiner(duel + '<div class="bravo">' + esc(msg) + '</div>'); parler(msg);
      }
      dessiner('');
    }

    /* ================= v3.10 : DIX NOUVEAUX EXERCICES (mémoire, attention, langage, repères, calcul de tous les jours) =================
       Chacun garde son niveau (niv), s'adapte (noter) et ne dit jamais qu'une réponse est mauvaise : il aide, puis donne la réponse. */

    /* Question à choix : deux essais, puis la réponse avec douceur. */
    function qcm(id, ex, rejouer, retour) {
      var essai = 0, choix = melange(ex.choix.slice());
      function dessiner(msg) {
        vue((ex.haut || '') + '<div class="q">' + esc(ex.q) + '</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') + '<div class="' + (ex.grille || 'choix') + '" id="g"></div>' +
          '<button class="btn doux" id="lire">🔊 Écouter</button>' + retourBtn('r'));
        choix.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn' + (ex.classe ? ' ' + ex.classe : ''); b.textContent = c.t;
          if (c.fond) { b.style.background = c.fond; b.style.color = '#fff'; b.style.borderColor = c.fond; }
          b.onclick = function () {
            if (c.v === ex.bon) { noter(id, essai === 0); return bravo(ex.oui || 'Oui, c’est bien ça !', rejouer, retour); }
            essai++; if (essai >= 2) { noter(id, false); return bravo('C’était : ' + ex.solution + '. On en fait un autre ?', rejouer, retour); }
            choix = choix.filter(function (x) { return x !== c; }); dessiner('Pas tout à fait. Essayez encore !');
          };
          $('#g').appendChild(b);
        });
        $('#lire').onclick = function () { parler(ex.dire || ex.q); }; $('#r').onclick = retour;
      }
      dessiner(''); parler(ex.dire || ex.q);
    }
    function autres(liste, sauf, k) { return melange(liste.filter(function (x) { return sauf.indexOf(x) < 0; })).slice(0, k); }

    /* ---------- L'EXERCICE DE L'ARBRE (v3.12) : sa famille, lue dans l'arbre avec SON compte ----------
       Les questions sont fabriquées par maman/arbre.js à partir de l'arbre ; rien de la famille n'est écrit dans ce fichier. */
    function famOutils() { return { vue: vue, esc: esc, parler: parler, accueil: accueil }; }
    function famPasAssez(retour) {
      vue('<div class="notice">L’arbre n’a pas encore assez de renseignements pour cet exercice. Il s’enrichit avec les photos et les souvenirs de chacun.</div>' + retourBtn('r'));
      $('#r').onclick = retour;
    }
    function famJeu(id, fabriquer) {
      return function jouer(retour) {
        var A = window.MonCarnetArbre; if (!A) return retour();
        A.attendre(famOutils(), function () {
          var ex = fabriquer(A, A.famille(), niv(id).n <= 2 ? 2 : 3);
          if (!ex) return famPasAssez(retour);
          qcm(id, { q: ex.q, choix: ex.choix.map(function (c) { return { t: c, v: c }; }), bon: ex.bon, solution: ex.bon, oui: ex.oui, haut: ex.haut }, jouer.bind(null, retour), retour);
        }, retour);
      };
    }
    var famlien = famJeu('famlien', function (A, fam, k) { return A.exLien(fam, k, alea); });
    var famparents = famJeu('famparents', function (A, fam, k) { return A.exParents(fam, k - 1, alea); });
    var famannee = famJeu('famannee', function (A, fam, k) { return A.exAnnee(fam, k, alea); });
    /* La photo de famille : une photo de l'arbre, à qui appartient cette fiche ? Les photos viennent de la base de l'arbre. */
    function famphoto(retour) {
      var A = window.MonCarnetArbre; if (!A) return retour();
      A.attendre(famOutils(), function () {
        var fam = A.famille(), avec = melange(fam.filter(function (x) { return x.photos > 0; }));
        if (!avec.length) return famPasAssez(retour);
        vue('<div class="q">Je cherche une photo…</div>');
        var x = avec[0];
        A.photos(x.id).then(function (l) {
          if (!l.length) return famPasAssez(retour);
          var k = niv('famphoto').n <= 2 ? 2 : 3, noms = [];
          melange(fam.filter(function (y) { return y.id !== x.id && y.sexe === x.sexe; })).forEach(function (y) { if (noms.length < k && noms.indexOf(y.nom) < 0 && y.nom !== x.nom) noms.push(y.nom); });
          if (!noms.length) return famPasAssez(retour);
          qcm('famphoto', { q: 'Cette photo est dans la fiche de qui ?', haut: '<div class="fam-photos"><img src="' + esc(l[alea(l.length)]) + '" alt="Une photo de famille"></div>',
            choix: [x.nom].concat(noms).map(function (c) { return { t: c, v: c }; }), bon: x.nom, solution: x.nom + ' (' + x.lien + ')', oui: 'Oui ! C’est ' + x.nom + ', ' + x.lien + '.' }, famphoto.bind(null, retour), retour);
        });
      }, retour);
    }

    /* ---------- LES CONTRAIRES (mots) ---------- */
    var CONTRAIRES = [['chaud', 'froid'], ['grand', 'petit'], ['le jour', 'la nuit'], ['haut', 'bas'], ['ouvert', 'fermé'], ['lourd', 'léger'], ['rapide', 'lent'], ['plein', 'vide'], ['dur', 'mou'], ['propre', 'sale'],
      ['gauche', 'droite'], ['entrer', 'sortir'], ['monter', 'descendre'], ['acheter', 'vendre'], ['gagner', 'perdre'], ['toujours', 'jamais'], ['avant', 'après'], ['dedans', 'dehors'], ['allumer', 'éteindre'],
      ['commencer', 'finir'], ['sec', 'mouillé'], ['facile', 'difficile'], ['joyeux', 'triste'], ['large', 'étroit'], ['clair', 'sombre'], ['premier', 'dernier'], ['rire', 'pleurer'], ['devant', 'derrière'],
      ['se lever', 'se coucher'], ['donner', 'recevoir'], ['loin', 'près'], ['doux', 'piquant'], ['vrai', 'inventé'], ['beaucoup', 'peu'], ['l’été', 'l’hiver'], ['le matin', 'le soir']];
    function contrairesFabriquer(n) {
      var p = CONTRAIRES[alea(CONTRAIRES.length)], sens = alea(2), mot = p[sens], bon = p[1 - sens], k = n <= 2 ? 2 : 3;
      var leurres = autres(CONTRAIRES.map(function (x) { return x[alea(2)]; }), [mot, bon], k);
      return { mot: mot, bon: bon, choix: [bon].concat(leurres) };
    }
    function contraires(retour) {
      var ex = contrairesFabriquer(niv('contraires').n);
      qcm('contraires', { q: 'Le contraire de « ' + ex.mot + ' » ?', choix: ex.choix.map(function (c) { return { t: c, v: c }; }), bon: ex.bon, solution: ex.bon, oui: 'Oui ! « ' + ex.mot + ' » et « ' + ex.bon + ' ».' }, contraires.bind(null, retour), retour);
    }

    /* ---------- LES RIMES (mots, sons) ---------- */
    var RIMES = [['chapeau', 'gâteau', 'bateau', 'château', 'oiseau'], ['maison', 'saison', 'poisson', 'chanson', 'raison'], ['fleur', 'cœur', 'beurre', 'heure', 'sœur'], ['soleil', 'abeille', 'oreille', 'bouteille'],
      ['lune', 'plume', 'prune', 'dune'], ['main', 'pain', 'train', 'lapin', 'jardin'], ['nuit', 'fruit', 'bruit', 'pluie'], ['montagne', 'campagne', 'Espagne', 'champagne'], ['bouche', 'mouche', 'douche', 'souche'],
      ['carotte', 'botte', 'marmotte', 'culotte'], ['étoile', 'voile', 'toile'], ['cheval', 'bal', 'journal', 'canal'], ['chaussure', 'voiture', 'confiture', 'peinture']];
    function rimesFabriquer(n) {
      var gi = alea(RIMES.length), g = melange(RIMES[gi]), mot = g[0], bon = g[1], k = n <= 2 ? 2 : 3;
      var leurres = melange(RIMES.filter(function (_, i) { return i !== gi; })).slice(0, k).map(function (x) { return x[alea(x.length)]; });
      return { mot: mot, bon: bon, choix: [bon].concat(leurres) };
    }
    function rimes(retour) {
      var ex = rimesFabriquer(niv('rimes').n);
      qcm('rimes', { q: 'Quel mot rime avec « ' + ex.mot + ' » ?', choix: ex.choix.map(function (c) { return { t: c, v: c }; }), bon: ex.bon, solution: ex.bon, oui: 'Oui ! « ' + ex.mot + ' » et « ' + ex.bon + ' », ça rime.' }, rimes.bind(null, retour), retour);
    }

    /* ---------- L'HEURE (repères) : une horloge, trois heures possibles ---------- */
    function heureTexte(h, m) { return h + ' h' + (m ? ' ' + ('0' + m).slice(-2) : ''); }
    function heureFabriquer(n) {
      var pas = n <= 2 ? 60 : n === 3 ? 30 : n === 4 ? 15 : 5, h = 1 + alea(12), m = pas === 60 ? 0 : pas * alea(60 / pas), bon = heureTexte(h, m), choix = [bon];
      for (var t = 0; choix.length < 3 && t < 60; t++) {
        var h2 = alea(2) ? h : 1 + alea(12), m2 = pas === 60 ? 0 : pas * alea(60 / pas); if (h2 === h && m2 === m) h2 = h % 12 + 1;
        var x = heureTexte(h2, m2); if (choix.indexOf(x) < 0) choix.push(x);
      }
      return { h: h, m: m, bon: bon, choix: choix };
    }
    function horloge(h, m) {
      var s = '<svg class="horloge" viewBox="0 0 200 200" role="img" aria-label="Une horloge"><circle cx="100" cy="100" r="94" fill="#fff" stroke="#1d4e89" stroke-width="6"/>';
      for (var k = 1; k <= 12; k++) { var a = k * Math.PI / 6; s += '<text x="' + (100 + 74 * Math.sin(a)).toFixed(1) + '" y="' + (100 - 74 * Math.cos(a) + 8).toFixed(1) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#1a1a1a">' + k + '</text>'; }
      var am = m * Math.PI / 30, ah = ((h % 12) + m / 60) * Math.PI / 6;
      s += '<line x1="100" y1="100" x2="' + (100 + 46 * Math.sin(ah)).toFixed(1) + '" y2="' + (100 - 46 * Math.cos(ah)).toFixed(1) + '" stroke="#1a1a1a" stroke-width="9" stroke-linecap="round"/>';
      s += '<line x1="100" y1="100" x2="' + (100 + 70 * Math.sin(am)).toFixed(1) + '" y2="' + (100 - 70 * Math.cos(am)).toFixed(1) + '" stroke="#1d4e89" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="#1a1a1a"/></svg>';
      return s;
    }
    function heure(retour) {
      var ex = heureFabriquer(niv('heure').n);
      qcm('heure', { haut: horloge(ex.h, ex.m), q: 'Quelle heure indique l’horloge ?', dire: 'Quelle heure indique l’horloge ? La petite aiguille montre les heures, la grande les minutes.', choix: ex.choix.map(function (c) { return { t: c, v: c }; }), bon: ex.bon, solution: ex.bon, oui: 'Oui ! Il est ' + ex.bon + '.' }, heure.bind(null, retour), retour);
    }

    /* ---------- LA MONNAIE (chiffres de tous les jours) : calcul en centimes, jamais d'arrondi surprise ---------- */
    var ARTICLES = [['une baguette', 120], ['un journal', 250], ['un café', 180], ['un kilo de pommes', 300], ['un bouquet de fleurs', 1200], ['un pot de confiture', 450], ['une boîte d’œufs', 320],
      ['un litre de lait', 110], ['un carnet de timbres', 1500], ['un croissant', 130], ['un fromage', 680], ['un melon', 350], ['une tarte', 1450], ['un savon', 290]];
    function euros(c) { return (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €'; }
    function monnaieFabriquer(n) {
      var a = ARTICLES[alea(ARTICLES.length)], b = autres(ARTICLES, [a], 1)[0], pa = a[1], pb = b[1], q, bon, pas;
      if (n <= 2) { pa = Math.max(1, Math.round(pa / 100)) * 100; pb = Math.max(1, Math.round(pb / 100)) * 100; }
      if (n <= 3) { q = 'Vous achetez ' + a[0] + ' à ' + euros(pa) + ' et ' + b[0] + ' à ' + euros(pb) + '. Combien en tout ?'; bon = pa + pb; }
      else { var total = pa + pb, billet = total < 500 ? 500 : total < 1000 ? 1000 : total < 2000 ? 2000 : 5000; q = 'Vous achetez ' + a[0] + ' à ' + euros(pa) + ' et ' + b[0] + ' à ' + euros(pb) + '. Vous payez avec un billet de ' + euros(billet) + '. Combien vous rend-on ?'; bon = billet - total; }
      pas = n <= 2 ? 100 : 10; var choix = [bon];
      for (var t = 0; choix.length < 3 && t < 60; t++) { var x = bon + (alea(2) ? 1 : -1) * pas * (1 + alea(5)); if (x > 0 && choix.indexOf(x) < 0) choix.push(x); }
      return { q: q, bon: bon, choix: choix };
    }
    function monnaie(retour) {
      var ex = monnaieFabriquer(niv('monnaie').n);
      qcm('monnaie', { q: ex.q, choix: ex.choix.map(function (c) { return { t: euros(c), v: c }; }), bon: ex.bon, solution: euros(ex.bon), oui: 'Oui ! ' + euros(ex.bon) + '.' }, monnaie.bind(null, retour), retour);
    }

    /* ---------- LA COULEUR DE L'ENCRE (attention : lire le mot ou voir la couleur ?) ---------- */
    var TEINTES = [['rouge', '#c62828'], ['bleu', '#1565c0'], ['vert', '#2e7d32'], ['violet', '#6a1b9a'], ['orange', '#e65100'], ['marron', '#5d4037']];
    var MOTS_NEUTRES = ['MAISON', 'JARDIN', 'TABLE', 'SOLEIL', 'CHAISE', 'PAIN'];
    function couleursFabriquer(n) {
      var encre = TEINTES[alea(TEINTES.length)], k = n <= 2 ? 3 : 4, mot;
      if (n <= 2) mot = MOTS_NEUTRES[alea(MOTS_NEUTRES.length)];
      else mot = autres(TEINTES, [encre], 1)[0][0].toUpperCase();   // le mot dit une autre couleur que l'encre : c'est tout l'exercice
      var choix = [encre].concat(autres(TEINTES, [encre], k - 1));
      if (n > 2 && !choix.some(function (c) { return c[0].toUpperCase() === mot; })) choix[1] = TEINTES.filter(function (c) { return c[0].toUpperCase() === mot; })[0];
      return { mot: mot, encre: encre, choix: choix };
    }
    function couleurs(retour) {
      var ex = couleursFabriquer(niv('couleurs').n);
      qcm('couleurs', { haut: '<div class="mot-encre" style="color:' + ex.encre[1] + '">' + esc(ex.mot) + '</div>', q: 'De quelle couleur est écrit ce mot ?', dire: 'De quelle couleur est écrit ce mot ? Regardez la couleur, pas ce qui est écrit.',
        choix: ex.choix.map(function (c) { return { t: c[0], v: c[0], fond: c[1] }; }), bon: ex.encre[0], solution: 'en ' + ex.encre[0], oui: 'Oui ! Il est écrit en ' + ex.encre[0] + '.' }, couleurs.bind(null, retour), retour);
    }

    /* ---------- COMPTER (attention) : combien de pommes dans le panier ? ---------- */
    function compterFabriquer(n) {
      var fams = melange(Object.keys(FAMILLES)).slice(0, 2), l = FAMILLES[fams[0]].concat(FAMILLES[fams[1]]), cible = l[alea(l.length)];
      var total = n <= 1 ? 6 : n === 2 ? 9 : n === 3 ? 12 : 16, nb = 2 + alea(n <= 2 ? 3 : 5), g = [];
      for (var i = 0; i < nb; i++) g.push(cible);
      var reste = l.filter(function (x) { return x !== cible; });
      while (g.length < total) g.push(reste[alea(reste.length)]);
      var choix = [nb]; for (var t = 0; choix.length < 3 && t < 30; t++) { var x = nb + (alea(2) ? 1 : -1) * (1 + alea(2)); if (x > 0 && choix.indexOf(x) < 0) choix.push(x); }
      return { cible: cible, nb: nb, grille: melange(g), choix: choix };
    }
    function compter(retour) {
      var ex = compterFabriquer(niv('compter').n);
      qcm('compter', { haut: '<div class="cartes ' + (ex.grille.length > 9 ? 'quatre' : '') + ' a-compter">' + ex.grille.map(function (c) { return '<div class="carte-jeu compte">' + c + '</div>'; }).join('') + '</div>',
        q: 'Combien y a-t-il de ' + ex.cible + ' ?', grille: 'pave', classe: 'chiffre grand-chiffre', choix: ex.choix.map(function (c) { return { t: String(c), v: c }; }), bon: ex.nb, solution: String(ex.nb), oui: 'Oui ! Il y en a ' + ex.nb + '.' }, compter.bind(null, retour), retour);
    }

    /* ---------- LA LISTE DE COURSES (mémoire) : regarder, retenir, retrouver ---------- */
    var COURSES = [['🍎', 'des pommes'], ['🥖', 'du pain'], ['🧀', 'du fromage'], ['🥛', 'du lait'], ['🥚', 'des œufs'], ['🍌', 'des bananes'], ['🥕', 'des carottes'], ['🍅', 'des tomates'], ['☕', 'du café'], ['🧈', 'du beurre'],
      ['🍫', 'du chocolat'], ['🍯', 'du miel'], ['🐟', 'du poisson'], ['🍗', 'du poulet'], ['🍋', 'des citrons'], ['🥔', 'des pommes de terre'], ['🍇', 'du raisin'], ['🧅', 'des oignons'], ['🍓', 'des fraises'], ['🍝', 'des pâtes']];
    function listeTaille(n) { return Math.min(6, Math.max(2, n + 1)); }
    function liste(retour) {
      var k = listeTaille(niv('liste').n), tous = melange(COURSES), a = tous.slice(0, k), choix = melange(tous.slice(0, 2 * k)), pris = {};
      vue('<h1>🛒 La liste de courses</h1><div class="q">Regardez bien et retenez :</div><div class="carte liste-c">' + a.map(function (x) { return '<div>' + x[0] + ' ' + esc(x[1]) + '</div>'; }).join('') + '</div>' +
        '<button class="btn gros" id="ret">J’ai retenu ✔</button>' + retourBtn('r'));
      parler('Retenez : ' + a.map(function (x) { return x[1]; }).join(', ') + '.');
      $('#r').onclick = retour; $('#ret').onclick = retrouverListe;
      function retrouverListe(msg) {
        vue('<div class="q">Qu’y avait-il sur la liste ?</div><div class="aide">' + esc(msg || 'Touchez les ' + k + ' choses, puis « C’est tout ».') + '</div><div class="cartes deux" id="g"></div><button class="btn gros" id="fini">C’est tout</button>' + retourBtn('r'));
        choix.forEach(function (x) {
          var b = document.createElement('button'); b.className = 'btn carte-jeu mot-liste' + (pris[x[1]] ? ' vue' : ''); b.textContent = x[0] + ' ' + x[1];
          b.onclick = function () { if (pris[x[1]]) delete pris[x[1]]; else pris[x[1]] = 1; b.classList.toggle('vue'); };
          $('#g').appendChild(b);
        });
        $('#r').onclick = retour;
        $('#fini').onclick = function () {
          var bons = a.filter(function (x) { return pris[x[1]]; }).length, ajoutes = Object.keys(pris).length - bons, ok = bons === k && !ajoutes;
          noter('liste', ok);
          bravo(ok ? 'Bravo ! Toute la liste est retrouvée.' : 'Vous en avez retrouvé ' + bons + ' sur ' + k + '. La liste était : ' + a.map(function (x) { return x[1]; }).join(', ') + '.', liste.bind(null, retour), retour);
        };
      }
    }

    /* ---------- OÙ ÉTAIT-IL ? (mémoire des places) ---------- */
    function ouFabriquer(n) {
      var nb = n <= 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : n === 4 ? 5 : 6, tous = []; Object.keys(FAMILLES).forEach(function (f) { tous = tous.concat(FAMILLES[f]); });
      var objets = melange(tous).slice(0, nb), places = melange([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, nb), grille = ['', '', '', '', '', '', '', '', ''];
      objets.forEach(function (o, i) { grille[places[i]] = o; });
      var c = alea(nb); return { grille: grille, cible: objets[c], place: places[c], temps: 2500 + nb * 900 };
    }
    function ou(retour) {
      var ex = ouFabriquer(niv('ou').n), essai = 0, minuteur;
      function dessiner(cache, msg) {
        vue('<div class="q">' + (cache ? 'Où était ' + ex.cible + ' ?' : 'Retenez où sont les images') + '</div><div class="aide" id="m">' + esc(msg || (cache ? 'Touchez la bonne case.' : 'Elles vont se cacher.')) + '</div><div class="cartes" id="g"></div>' + retourBtn('r'));
        ex.grille.forEach(function (c, i) {
          var b = document.createElement('button'); b.className = 'btn carte-jeu'; b.textContent = cache ? '?' : (c || ' '); b.setAttribute('aria-label', cache ? 'case ' + (i + 1) : (c || 'case vide'));
          if (cache) b.onclick = function () {
            if (i === ex.place) { noter('ou', essai === 0); return bravo('Oui ! ' + ex.cible + ' était là.', ou.bind(null, retour), retour); }
            essai++; if (essai >= 2) { noter('ou', false); b.textContent = ex.grille[i] || ' '; var bonne = document.querySelectorAll('#g .btn')[ex.place]; bonne.textContent = ex.cible; bonne.classList.add('fait'); $('#m').textContent = 'Il était ici. On en refait un ?'; minuteur = setTimeout(function () { bravo('Il était dans la case en vert. On recommence ?', ou.bind(null, retour), retour); }, 1800); return; }
            b.textContent = ex.grille[i] || ' '; b.classList.add('vide'); $('#m').textContent = 'Pas ici. Essayez encore !';
          };
          $('#g').appendChild(b);
        });
        $('#r').onclick = function () { clearTimeout(minuteur); retour(); };
      }
      dessiner(false); parler('Retenez où sont les images.');
      minuteur = setTimeout(function () { dessiner(true); parler('Où était-il ?'); }, ex.temps);
    }

    /* ---------- REMETTRE DANS L'ORDRE (logique, gestes de tous les jours) ---------- */
    var JOURS_S = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], MOIS_A = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var ETAPES = [['Remplir la bouilloire', 'Faire chauffer l’eau', 'Verser l’eau sur le thé', 'Laisser infuser', 'Boire le thé'],
      ['Se lever', 'Faire sa toilette', 'S’habiller', 'Prendre le petit-déjeuner', 'Sortir se promener'],
      ['Éplucher les pommes de terre', 'Les couper en morceaux', 'Les mettre dans l’eau', 'Les faire cuire', 'Les servir'],
      ['Écrire la lettre', 'La plier', 'La mettre dans l’enveloppe', 'Coller le timbre', 'La poster'],
      ['Le printemps', 'L’été', 'L’automne', 'L’hiver'],
      ['Semer la graine', 'Arroser', 'La plante pousse', 'La fleur s’ouvre', 'Cueillir la fleur']];
    function ordreFabriquer(n) {
      var k = n <= 2 ? 3 : n === 3 ? 4 : 5, t = alea(3), suite;
      if (t === 0) { var d = alea(JOURS_S.length - k + 1); suite = JOURS_S.slice(d, d + k); }
      else if (t === 1) { var m = alea(MOIS_A.length - k + 1); suite = MOIS_A.slice(m, m + k); }
      else { var e = ETAPES.filter(function (x) { return x.length >= k; }); e = e[alea(e.length)]; suite = e.slice(0, k); }
      return { etapes: suite };
    }
    function ordre(retour) {
      var ex = ordreFabriquer(niv('ordre').n), melangees = melange(ex.etapes), choisis = [], rates = 0, aide = false;
      function dessiner(msg) {
        vue('<div class="q">Remettez dans l’ordre</div>' + (msg ? '<div class="aide">' + esc(msg) + '</div>' : '') + '<div class="carte">' + (choisis.length ? choisis.map(function (c, i) { return (i + 1) + '. ' + esc(c); }).join('<br>') : 'Touchez ce qui vient en premier.') + '</div><div id="g"></div>' + retourBtn('r'));
        melangees.filter(function (o) { return choisis.indexOf(o) < 0; }).forEach(function (o) {
          var b = document.createElement('button'); b.className = 'btn' + (aide && o === ex.etapes[choisis.length] ? ' aide-vert' : ''); b.textContent = o;
          b.onclick = function () {
            if (o === ex.etapes[choisis.length]) { aide = false; choisis.push(o); if (choisis.length < ex.etapes.length) return dessiner(''); noter('ordre', rates <= 1); return bravo('Voilà, tout est dans l’ordre !', ordre.bind(null, retour), retour); }
            rates++; aide = true; dessiner('Pas encore. Ce qui vient maintenant est en vert.');
          };
          $('#g').appendChild(b);
        });
        $('#r').onclick = retour;
      }
      dessiner(''); parler('Remettez dans l’ordre.');
    }

    /* ---------- LE QUIZ (culture générale, savoirs bien ancrés) ---------- */
    var QUIZ = [['La capitale de l’Italie ?', 'Rome', ['Milan', 'Naples', 'Turin']], ['La capitale de l’Espagne ?', 'Madrid', ['Barcelone', 'Séville', 'Valence']], ['La capitale de la Belgique ?', 'Bruxelles', ['Liège', 'Anvers', 'Gand']],
      ['Combien de jours dans une semaine ?', '7', ['5', '6', '8']], ['Combien de mois dans une année ?', '12', ['10', '11', '13']], ['Combien de pattes a une araignée ?', '8', ['6', '4', '10']],
      ['Quel animal donne le lait ?', 'La vache', ['Le cheval', 'Le chien', 'Le mouton']], ['Où vit le poisson ?', 'Dans l’eau', ['Dans un arbre', 'Sous la terre', 'Dans le ciel']],
      ['Quelle couleur obtient-on avec du bleu et du jaune ?', 'Le vert', ['Le violet', 'L’orange', 'Le rose']], ['Quel fruit est jaune et courbé ?', 'La banane', ['La pomme', 'La fraise', 'La prune']],
      ['De quelle couleur est le ciel par beau temps ?', 'Bleu', ['Vert', 'Rouge', 'Jaune']], ['Avec quoi écrit-on au tableau ?', 'Une craie', ['Une cuillère', 'Une fourchette', 'Un peigne']],
      ['Quel est le plus grand océan ?', 'Le Pacifique', ['L’Atlantique', 'L’Indien', 'L’Arctique']], ['Combien de minutes dans une heure ?', '60', ['30', '100', '24']],
      ['Quelle saison vient après l’été ?', 'L’automne', ['Le printemps', 'L’hiver', 'L’été']], ['Combien de côtés a un triangle ?', '3', ['4', '5', '6']],
      ['Quel oiseau chante « cocorico » ?', 'Le coq', ['Le pigeon', 'Le canard', 'Le hibou']], ['Que fabrique l’abeille ?', 'Le miel', ['Le lait', 'La laine', 'Le pain']],
      ['Quel instrument a des touches noires et blanches ?', 'Le piano', ['La guitare', 'La flûte', 'Le tambour']], ['Avec quoi fait-on une omelette ?', 'Des œufs', ['Du riz', 'Des pâtes', 'Du pain']],
      ['Quel est le plus haut sommet d’Europe de l’Ouest ?', 'Le mont Blanc', ['Le mont Ventoux', 'Le Cervin', 'Le puy de Dôme']], ['Quelle ville a la tour Eiffel ?', 'Paris', ['Lyon', 'Marseille', 'Nice']],
      ['Combien font une douzaine ?', '12', ['10', '6', '20']], ['Quelle planète habitons-nous ?', 'La Terre', ['Mars', 'Vénus', 'Jupiter']], ['Quel légume est orange et long ?', 'La carotte', ['Le poireau', 'Le radis', 'Le chou']],
      ['Quel jour vient après le samedi ?', 'Le dimanche', ['Le lundi', 'Le vendredi', 'Le jeudi']], ['Qu’utilise-t-on quand il pleut ?', 'Un parapluie', ['Une pelle', 'Un balai', 'Un marteau']]];
    function quizFabriquer(n) { var x = QUIZ[alea(QUIZ.length)], k = n <= 2 ? 2 : 3; return { q: x[0], bon: x[1], choix: [x[1]].concat(melange(x[2]).slice(0, k)) }; }
    function quiz(retour) {
      var ex = quizFabriquer(niv('quiz').n);
      qcm('quiz', { q: ex.q, choix: ex.choix.map(function (c) { return { t: c, v: c }; }), bon: ex.bon, solution: ex.bon, oui: 'Oui ! ' + ex.bon + '.' }, quiz.bind(null, retour), retour);
    }

    var SURPRISES = ['paires', 'suite', 'proverbes', 'melange', 'plusmoins', 'calcul', 'morpion', 'bataille', 'intrus', 'cherche', 'taquin',
      'liste', 'ou', 'heure', 'monnaie', 'couleurs', 'compter', 'contraires', 'rimes', 'ordre', 'quiz'];
    function surprise() {
      var l = SURPRISES.filter(function (j) { return !estRetire(j); });
      if (!l.length) l = Object.keys(NOMS).filter(function (j) { return !estRetire(j); });
      if (!l.length) return accueil();
      ouvrirJeu(tirer(l));
    }

    return { CATEGORIES: CATEGORIES, NOMS: NOMS, ouvrirCategorie: ouvrirCategorie, ouvrirJeu: ouvrirJeu, maintenant: maintenant, surprise: surprise,
      avis: avis, apresJeu: apresJeu, estRetire: estRetire, retirer: retirer, categories: categories, preferes: preferes, nomJeu: nomJeu, goutsHtml: goutsHtml,
      _test: { sdkFabriquer: sdkFabriquer, sdkCompter: sdkCompter, mcFabriquer: mcFabriquer, taquinFabriquer: taquinFabriquer, sansAccent: sansAccent, MOTS: MOTS, FAMILLES: FAMILLES, saison: saison, calculFabriquer: calculFabriquer, melangeFabriquer: melangeFabriquer, chercheFabriquer: chercheFabriquer, suiteLongueur: suiteLongueur, SURPRISES: SURPRISES,
        contrairesFabriquer: contrairesFabriquer, rimesFabriquer: rimesFabriquer, heureFabriquer: heureFabriquer, heureTexte: heureTexte, monnaieFabriquer: monnaieFabriquer, euros: euros, couleursFabriquer: couleursFabriquer,
        compterFabriquer: compterFabriquer, listeTaille: listeTaille, ouFabriquer: ouFabriquer, ordreFabriquer: ordreFabriquer, quizFabriquer: quizFabriquer, CONTRAIRES: CONTRAIRES, RIMES: RIMES, QUIZ: QUIZ, COURSES: COURSES, ETAPES: ETAPES, poids: poids } };
  };
})();
