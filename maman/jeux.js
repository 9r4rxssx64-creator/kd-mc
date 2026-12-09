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
    var NOMS = { sudoku: 'Sudoku', mots: 'Mots croisés', paires: 'Les paires', taquin: 'Le taquin', proverbes: 'Les proverbes', plusmoins: 'Plus ou moins', morpion: 'Le morpion', intrus: 'L’intrus', retrouver: 'Retrouver les visages', respiration: 'Respirer', suite: 'La suite de couleurs', calcul: 'Le calcul', melange: 'Le mot mélangé', cherche: 'Cherche et trouve', bataille: 'La bataille' };
    var CATEGORIES = [
      { id: 'memoire', ico: '🧠', nom: 'Mémoire', jeux: ['paires', 'suite', 'retrouver'] },
      { id: 'logique', ico: '🧩', nom: 'Logique', jeux: ['sudoku', 'taquin'] },
      { id: 'mots', ico: '🔤', nom: 'Mots', jeux: ['mots', 'proverbes', 'melange'] },
      { id: 'chiffres', ico: '🔢', nom: 'Chiffres', jeux: ['plusmoins', 'calcul'] },
      { id: 'plateau', ico: '🎲', nom: 'Cartes et plateau', jeux: ['morpion', 'bataille'] },
      { id: 'images', ico: '🖼️', nom: 'Images', jeux: ['intrus', 'cherche'] },
      { id: 'souvenirs', ico: '🎵', nom: 'Musique et souvenirs', jeux: ['retrouver'], liens: [['souv', 'Mes souvenirs'], ['mus', 'Ma musique']] },
      { id: 'calme', ico: '🌿', nom: 'Calme', jeux: ['respiration'] }
    ];
    function retourBtn(id, texte) { return '<button class="btn doux" id="' + id + '">' + esc(texte || 'Retour') + '</button>'; }
    function bravo(texte, rejouer, retour) {
      vue('<div class="bravo">' + esc(texte) + '</div><button class="btn gros" id="enc">Encore une partie</button>' + retourBtn('fin', 'Retour à l’accueil'));
      parler(texte); $('#enc').onclick = rejouer; $('#fin').onclick = retour || accueil;
    }

    function ouvrirCategorie(id) {
      var cat = CATEGORIES.filter(function (c) { return c.id === id; })[0]; if (!cat) return accueil();
      vue('<h1>' + cat.ico + ' ' + esc(cat.nom) + '</h1>' + cat.jeux.map(function (j) { return '<button class="btn" data-j="' + esc(j) + '">' + esc(NOMS[j]) + '</button>'; }).join('') +
        (cat.liens || []).map(function (l) { return '<button class="btn" data-l="' + esc(l[0]) + '">' + esc(l[1]) + '</button>'; }).join('') + retourBtn('r'));
      Array.prototype.forEach.call(document.querySelectorAll('[data-j]'), function (b) { b.onclick = function () { ouvrirJeu(b.getAttribute('data-j'), function () { ouvrirCategorie(id); }); }; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-l]'), function (b) { b.onclick = function () { ctx.lien(b.getAttribute('data-l')); }; });
      $('#r').onclick = accueil;
    }
    function ouvrirJeu(j, retour) {
      retour = retour || accueil;
      var f = { sudoku: choixSudoku, mots: motsCroises, paires: paires, taquin: taquin, proverbes: proverbes, plusmoins: plusMoins, morpion: morpion, intrus: intrus, retrouver: retrouver, respiration: respiration, suite: suite, calcul: calcul, melange: motMelange, cherche: cherche, bataille: bataille }[j];
      if (f) f(retour);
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
        if (rates >= 2) { noter('suite', false); return bravo('Ce n’est pas grave, c’était difficile. On en refait une ?', suite.bind(null, retour), retour); }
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
        if (a.r > b.r) { moi++; msg = 'Gagné ! 🎉'; } else if (a.r < b.r) { lui++; msg = 'Le téléphone gagne ce tour.'; } else msg = 'Égalité !';
        var duel = '<div class="duel"><div>Vous' + carteHtml(a) + '</div><div>Téléphone' + carteHtml(b) + '</div></div>';
        if (tour >= TOURS) {
          noter('bataille', true);
          bravo(moi > lui ? 'Vous gagnez la partie ' + moi + ' à ' + lui + ' ! 🏆' : moi < lui ? 'Le téléphone gagne ' + lui + ' à ' + moi + '. La revanche ?' : 'Égalité ' + moi + ' partout !', bataille.bind(null, retour), retour);
          var z = document.querySelector('.bravo'); if (z) z.insertAdjacentHTML('beforebegin', duel + '<div class="aide">' + esc(msg) + '</div>');
          return;
        }
        dessiner(duel + '<div class="bravo">' + esc(msg) + '</div>'); parler(msg);
      }
      dessiner('');
    }

    var SURPRISES = ['paires', 'suite', 'proverbes', 'melange', 'plusmoins', 'calcul', 'morpion', 'bataille', 'intrus', 'cherche', 'taquin'];
    function surprise() { ouvrirJeu(SURPRISES[alea(SURPRISES.length)]); }

    return { CATEGORIES: CATEGORIES, NOMS: NOMS, ouvrirCategorie: ouvrirCategorie, ouvrirJeu: ouvrirJeu, maintenant: maintenant, surprise: surprise,
      _test: { sdkFabriquer: sdkFabriquer, sdkCompter: sdkCompter, mcFabriquer: mcFabriquer, taquinFabriquer: taquinFabriquer, sansAccent: sansAccent, MOTS: MOTS, FAMILLES: FAMILLES, saison: saison, calculFabriquer: calculFabriquer, melangeFabriquer: melangeFabriquer, chercheFabriquer: chercheFabriquer, suiteLongueur: suiteLongueur, SURPRISES: SURPRISES } };
  };
})();
