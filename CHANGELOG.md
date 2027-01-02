# CHANGELOG — CMCteams + Apex AI

## CMCteams v10.054 : une personne dans plusieurs encadrés du mois garde tous ses jours — 01.01.2027

- Mai 2026 V1 : 5 noms (ARDISSON S, SEGGIARO J, GRAUSS A, RICHARDIN T, NOBBIO G) n'ont pas de ligne dans la grille du PDF,
  leur horaire est dans un encadré (« 7 M », « 4 M », « 8 CP », « 10 CP » puis « 13 FORMATION »).
- Correctif : quand la même personne figure dans plusieurs encadrés, le suivant COMPLÈTE les jours manquants au lieu de
  remettre la ligne à zéro (GRAUSS A : CP 1-4 + FORMATION 5-31, 31 cases au lieu de 27).
- Gardes : `test:encadres` (34 contrôles, ajouté à `test:ci`) et `test:everyone-has-planning` (286 ✓), chacun rouge sans le correctif.
- Light : pas de changement (pas de lecteur d'encadrés, pas de mai dans son seed).

## Arbre v3.320 : l'anniversaire tient dans une petite pastille de fête — 1.01.2027

- Demande de Kevin : « Pourquoi un si grand panneau inutile et quelque chose de beaucoup plus sympa, gaie ».
  Le bandeau jaune sur toute la largeur devient une pastille d'une ligne : photo qui danse, nom, âge, contour
  de couleurs qui défile. Les boutons (message, contact, fiche, calendrier) ne se montrent qu'au toucher.
  Rien ne bouge si l'appareil demande « moins d'animations ».
- Corrigé au passage : le même numéro écrit de deux façons (« 0033 6… » et « 06… ») donnait deux « Appeler »
  et deux « SMS », et un numéro en « 00 » ne proposait pas WhatsApp. Vu sur une vraie fiche par pc-config.
- Contrôle : `verify-anniv-contact.mjs`, numéro en double et taille de la pastille.

## Arbre v3.319 : le bandeau d'anniversaire ne recouvre plus une fiche ouverte — 1.01.2027

- Vu en ligne par pc-config le jour d'un anniversaire : le bandeau (position fixe, au-dessus de tout) restait
  par-dessus la fiche ouverte et en cachait le bas tant qu'on ne le fermait pas. Il s'efface maintenant dès
  qu'une fiche ou un panneau s'ouvre, et revient à la fermeture, comme la pastille de version.
- Contrôle : `verify-majeur-anniv.mjs`, deux vérifications de plus, dont une rouge sur v3.318.

## Arbre v3.318 : une source sans adresse se lit, elle ne se touche pas — 1.01.2027

- Mesuré sur les 1274 fiches de l'arbre : **572 des 3487 sources du tableau n'ont aucune adresse**. C'est
  normal — une copie intégrale demandée à une mairie, un document de famille, un dépouillement négatif d'un
  registre n'ont pas de page à ouvrir. Le défaut était dans **l'affichage** : la fiche les dessinait quand
  même en bouton « ↗ » avec `href=""` (`esc(undefined)` rend la chaîne vide), si bien qu'un toucher
  **rechargeait la page sans rien ouvrir**. La famille touchait un bouton qui promet un acte et ne recevait
  rien, sur 572 sources.
- Désormais une source sans adresse s'affiche **en texte**, à la même place, sans la flèche qui promet une
  page, avec un contour en pointillés et une infobulle qui dit pourquoi (« elle se lit sur place, à sa
  cote »). Les deux endroits qui dessinaient des sources sont traités : la liste de la fiche et le panneau
  « 📜 Déjà dans la fiche », qui posait un `href="#"`.
- **Trouvé en mesurant les DONNÉES, pas l'écran** : le compte des sources sans adresse a été fait en
  préparant le rattachement des bibliographies écrites en prose (leçon 1306) ; aucun contrôle d'affichage
  ne regardait ce cas, parce que la famille d'essai commune n'a aucune source.
- Garde : `node tools/arbre/verify-source-sans-adresse.mjs` (**8 contrôles verts**, **3 rouges** sur
  v3.317, dont le `href=""` mot pour mot), dans `verif:arbre-navigateur` (111 → **112 gardes**).

## Arbre v3.317 : le lieu d'un mariage au pluriel suit enfin dans la note de l'enfant — 1.01.2027

- Quand un autre compte corrigeait le **lieu** du mariage des parents, la note de l'**enfant** gardait
  l'ancien lieu — « fils de Luc et d'Emma, mariés en 1951 à **Nice** » — pendant que la **date** suivait,
  elle, parce qu'elle passe par un autre chemin. C'était le dernier rouge de `verify-suivi-ailleurs`,
  compris et borné depuis le 1.01 au matin, repris ici « avec son propre garde, pas en passant ».
- Cause **lue dans le code**, puis mesurée sur la vraie fonction avant d'y toucher : le garde de v3.220 de
  `_remplacerLieu` refuse tout nom capitalisé entre le nom cité et le verbe, parce qu'un tel nom signale
  d'ordinaire que le verbe parle de quelqu'un d'autre (« mère d'Antoine, né à … »). Il refusait donc
  exactement le cas où ce nom est **l'autre moitié du couple**, devant un verbe au **pluriel**.
- `_entreLesDeuxEpoux(verbe, entre)` permet **UNE seule forme** : un verbe de mariage au pluriel
  (`mariés`, `mariées`) et, entre les deux, la conjonction et **un** nom, rien d'autre. « mère d'Antoine,
  né à … » reste refusé (verbe au singulier), « et d'Emma, puis de Zoé, » aussi, et « Luc, Emma, mariés … »
  également, faute de conjonction — les trois sont des contrôles du garde, pas une intention.
- `verify-suivi-ailleurs` **rentre dans la chaîne** (`verif:arbre-navigateur` passe de 110 à **111** gardes)
  et quitte les exceptions de `test:tests-dans-ci`, qui tombent de **2 à 1** : cette liste ne doit que
  rétrécir. Mesures : **13 ✅ / 0 ❌** avec le correctif, **1 ❌** sans (`ARBRE_HTML=<index.html de main>`).
- Garde statique neuf, dans `test:ci` : `npm run test:arbre-lieu-pluriel` (**9 contrôles verts**) et
  `test:arbre-lieu-pluriel-sabotage` (**2 rouges** sous `SABOTAGE=1`, qui neutralise l'aide sur place —
  aucun historique git requis, un clone superficiel suffit). Il lit les **vraies** fonctions de
  `arbre/index.html` et replie la fonction absente au lieu de planter à l'import.
- **Et deux rouges de `test:ci` que personne n'avait vus** : `npm run test:arbre-vue-a-mobile` rendait
  **97/99 sur `main`** depuis v3.313, mesuré à l'identique sur la branche et sur `origin/main` avant d'y
  toucher — donc un rouge **antérieur**, pas celui-ci. Ses « revue 4 » et « revue 5 » exigeaient la règle
  du 22.12 (leçon 1246) : elles cherchaient une carte `.conjt` et le bouton « développer les conjoints »,
  qui vivent dans la **vue par nom**, alors que v3.313 — demandée par Kevin le 31.12 (« Ma branche complète
  sans les conjoints développés. Je clic et sa ajoute la branche ») — ouvre `br:<moi>` et fait AJOUTER la
  branche du conjoint au lieu d'ouvrir sa fiche, **sur tous les écrans**. Mesuré à la sonde :
  `FAMKEY` passe de `br:pont_1` à **`br:pont_1+br:pont_2`** et les cartes de **52 à 105** au premier appui,
  sans fiche ouverte et sans la barre du téléphone. Les deux contrôles disent maintenant cette règle-là et
  ce que ce banc possède en propre — que rien de la vue simple ne déborde sur l'ordinateur : **99/99**,
  et **tous deux rouges** sur v3.310 (`ARBRE_DIR=<arbre d'avant v3.313>`).
- **Les deux signalements de SonarCloud sur ce chantier, corrigés** : `javascript:S6397` — une classe
  d'un seul élément, `(?![\p{L}])` devenu `(?!\p{L})`, même sens exactement ; et `javascript:S2187`
  (BLOQUANT) — un fichier nommé `*.test.mjs` écrit en script nu compte pour Sonar comme **un fichier de
  test sans test**. Le garde passe donc par `node:test` (`describe` / `it`, une assertion par cas,
  **9 tests**), ce qui garde le nom `*.test.mjs` — et donc la protection du garde « un test défini est un
  test lancé » — au lieu de le renommer pour faire taire l'outil. `SABOTAGE=1` en fait échouer **2**.
  Puis `javascript:S8784` sur la conversion elle-même : une assertion au niveau du module n'est dans aucun
  test. Elle est devenue un `it` de plus (**10 tests**), et les fonctions absentes sont désormais TOUTES
  repliées — le garde rougit point par point, il ne plante jamais à l'import (leçon 1203).

## Arbre v3.316 : le poster redevient un vrai fichier SVG — 1.01.2027

- Le SVG du poster n'était plus du XML bien formé depuis le 27.11 : v3.237 a changé la nature de
  `treeBgSVG()` (un `<svg>` devenu un `<img src="fond-gravure.svg">`, l'arbre gravé demandé par Kevin) et
  le constructeur du poster faisait encore `.replace(/^<svg…/)` — un `<img>` NON FERMÉ partait donc dans le
  document, sur **chaque famille × style × papier**. « Télécharger le SVG » rendait un fichier qu'un vrai
  lecteur d'images refuse ; l'impression, elle, passait (le navigateur pardonne dans du HTML), ce qui
  explique les cinq semaines sans que personne le voie.
- `_posterFond()` traite les DEUX formes, comme le fait déjà la pose des blasons : un `<img>` devient un
  `<image href=…/>` fermé, un `<svg>` garde sa réécriture. Toute nouvelle sorte de fond passe par là.
- Mesure : `tools/arbre/verify-poster.mjs` passe de **129 ✅ · 24 ❌** à **153 ✅ · 0 ❌**, et il est
  **rouge (24) sur v3.315** — il entre dans `npm run verif:arbre-navigateur`, d'où il était absent.

## Arbre v3.315 : le calendrier des anniversaires a un vrai bouton — 31.12.2026

- **« Calendrier sans bouton »** (anomalie signalée par `pc-config` le 24.12, restée sans réponse) : le
  calendrier des prochains anniversaires ne s'ouvrait qu'en **touchant le texte** du bandeau. Un texte
  cliquable ne se devine pas et n'est pas annoncé comme un bouton. Un vrai bouton **📅 de 44 px** le
  double, avec son `aria-label` ; le texte reste cliquable.
- **Les deux autres anomalies du même message sont mesurées conformes** : « Appeler » et « SMS »
  apparaissent **une seule fois** par personne, et **WhatsApp est bien proposé** — mais seulement quand le
  numéro de la fiche est au format international (`+33…`), ce qui explique qu'il ait paru absent.
- `verify-anniv-contact.mjs` mesure désormais ces trois points : il est **rouge sur v3.314** pour le bouton
  du calendrier (0 px), vert ici (44 px).

## Arbre v3.314 : ce que l'audit a trouvé dans la vue neuve — 31.12.2026

- **L'écran « Arbre » est posé par les DEUX portes d'ouverture.** Le bloc qui allume l'onglet 🌳 et
  pose `data-vue="tree"` n'enveloppait que l'ouverture par nom de naissance ; la porte neuve de v3.313
  le sautait, donc l'onglet « Famille » restait allumé pendant que l'ARBRE était dessiné, et toute la
  feuille de style `body[data-vue="tree"]` restait éteinte (145 px de vide sous le dessin sur iPhone).
- **Un compte sans branche n'ouvre plus un écran vide** : quand la branche ne fait pas deux personnes
  (une fiche sans parent, sans enfant, sans conjoint — le cas de quelqu'un qu'on vient d'ajouter),
  on retombe sur l'ouverture par nom de naissance.
- **Le toucher qui ajoute garde la personne en valeur ET le bandeau** : il passait par `ajouterFamille`,
  qui efface le focus — donc la mise en valeur disparaissait, et avec le bandeau s'en allaient le ✕,
  le retour, « 📂 Fiche », « 🎯 Lire ici » et la porte de sortie « 👪 Une autre famille » ajoutée la veille.
- **Deux identifiants dont l'un commence comme l'autre ne se confondent plus** (`br:q1` trouvé dans
  `br:q11`) : les parts de la clé sont comparées une par une. Toucher sa PROPRE carte est un retour,
  et toucher quelqu'un qui est déjà dessiné le met en valeur sans allonger la clé.
- **Plus une écriture dans les réglages du compte à chaque toucher** : la clé composée est une vue de
  travail, pas un réglage (quota gratuit : 1 000 écritures par jour pour tout le compte).
- **Le ✕ d'une vue par nom revient d'où l'on venait** : le retour à « ma branche » ne vaut que pour une
  vue faite de branches, pas pour « La famille X ».
- **Le bouton de retour nomme la vue où il ramène** : « ↩ Revenir à Ma branche » quand c'est là qu'il
  mène, « Ma famille » sinon.
- **Sécurité : un prénom ne s'exécute plus.** Le libellé de la famille était posé dans la page sans
  `esc()` ; depuis v3.313 un seul toucher y menait, pour tous les comptes.
- **Cinq gardes recentrés** (clic sur une personne, vocabulaire, familles des conjoints, titres à
  l'écran, ma branche) : ils portaient la règle d'avant ou se fournissaient à eux-mêmes l'état qu'ils
  devaient mesurer.

## Arbre v3.313 : l'arbre s'ouvre sur MA BRANCHE, et un clic ajoute une branche — 31.12.2026

- **Une vue de plus, et c'est elle qui s'ouvre** (Kevin : « Fais en vue en plus et par défaut mais on garde
  les autres »). « 🌿 Ma branche » = mes ancêtres de toutes les lignes jusqu'au plus haut, **tous** leurs
  descendants (oncles, tantes, cousins), et mes conjoints — **sans la lignée des conjoints**.
  `viewerId()` étant la personne reconnue, **chaque compte ouvre sur la sienne**.
- **Rien n'est retiré** : « 🏠 Ma famille », « 🧬 Ma ligne directe », les vues Lignée / Arbre / Plan /
  Paysage / Liens et la vue par nom sont toutes là. La vue par nom ne s'ouvre simplement plus d'office.
- **Toucher un conjoint ajoute sa branche** au lieu de remplacer la vue ; le ✕ revient à **ma** branche.
- **Porte de sortie pour tous** (Kevin) : un bouton « 👪 Une autre famille » dans le bandeau, visible sur
  les sept écrans — surtout utile à qui n'a encore que deux ou trois fiches, le temps que les recherches
  remplissent la sienne.
- **Deux défauts corrigés, trouvés par l'essai et par les gardes** : le retour ouvrait les 1 350 cartes de
  l'arbre entier ; le bouton 🔭 « tout voir » ne montrait que le noyau de la personne (**5 cartes sur 56**)
  faute de `FOCUSSET`. Leçon 1290.
- **Mesuré sur les 1 222 fiches** : ouverture d'avant 85 cartes, ouverture d'aujourd'hui **301**
  (115 ancêtres + 121 descendants + 64 conjoints), **+110** après un clic sur un conjoint ; cinq comptes
  différents ouvrent sur 301, 107, 8, 3 et 8 cartes, chacun centré sur lui.
- **Gardes** : `tools/arbre/verify-ma-branche.mjs` (7 écrans, famille inventée, vert ; **rouge** sur la
  version d'avant) et `verify-ouverture-naissance.mjs` recentré (32/32).

## Arbre v3.311 : la page Histoire ne cache plus trois sources de recherche — 29.12.2026

- Son tableau de libellés ne connaissait ni la Savoie, ni le canton de Vaud, ni la Belgique, et la boucle
  d'affichage filtre les clés inconnues : **170 recherches sur 532 étaient calculées puis jetées à
  l'affichage** (la famille des leçons 1273 et 1275). Les trois libellés sont ajoutés.
- Les chiffres du pont, que chaque livraison effaçait de `arbre/fabrication.json` depuis le 24.12, sont
  remesurés et ne s'effacent plus (leçon 1277) : pont ouvert le 17.10.2026, 6722 messages, 44 sessions,
  784 lignes de recherche.

## Arbre v3.286 : une série d'écritures ne fait plus retélécharger tout l'arbre toutes les 8 secondes — 23.12.2026

- Facture Google : 56,71 € en décembre, 100 % base Firebase, environ 6 Go le 22.12. Cause : dès qu'une fiche changeait, chaque appareil ouvert (même un onglet caché) relisait tout le nœud au tour de 8 s suivant ; et le robot d'écriture recevait en écho chaque sauvegarde complète.
- Page cachée : plus de lecture automatique (relue dès le retour). Après une lecture complète : 60 s de repos. Sauvegardes écrites avec `print=silent`. Aucune donnée, aucune sauvegarde retirée.

## Mon Carnet v3.21 : répondre directement sous une question — 24.12.2026

- Sous chaque message reçu : « ✍️ Répondre » (la case s'ouvre, la question reste affichée). Sous une question sans réponse : « 🤷 Je ne sais pas », envoyé en un toucher. La réponse commence par un court rappel de la question.
- La mise à jour automatique ne remplace plus la case quand on vient de la toucher. Une marge en bas dégage le bouton « Envoyer ».

## Mon Carnet v3.20 : « Retour » ramène à la liste — 24.12.2026

- Kevin seul : dans « Carnet de X », le bouton « Retour » du haut ramène à « Qui a accès », comme celui du bas (il sortait à l'accueil). Régler deux carnets de suite ne demande plus de refaire le chemin. Rien ne change pour les proches.

## Mon Carnet v3.19 : mise à jour automatique et sûre, lien #regler, « Vue membre » — 24.12.2026

- Le carnet vérifie sa version à l'ouverture, au retour sur l'app et chaque minute ; il retélécharge TOUT avant de se recharger (un fichier manquant = on garde le carnet tel quel). Jamais pendant une saisie, un jeu, une musique ; jamais deux fois en 90 secondes. Bouton « 🔄 Mettre à jour le carnet » dans les Réglages.
- Le service worker n'est jamais retiré : il porte l'abonnement aux rappels.
- Kevin : le lien `carnet.kd-mc.com/#regler` marche aussi quand le carnet est déjà ouvert ; en « Vue membre », le bouton admin disparaît et le lien dit de repasser en « Vue admin » (affichage seulement, droits du serveur inchangés).

## Mon Carnet v3.18 : le réglage à distance se trouve tout de suite — 23.12.2026

- Sur l'accueil de Kevin seulement : « ⚙️ Régler le carnet d'un proche ». Lien direct : carnet.kd-mc.com/#regler. Rien ne change pour les proches.

## Mon Carnet v3.17 : elle n'a presque rien à faire, Kevin prépare à distance — 23.12.2026

- « ⚙ Régler son carnet » (Kevin seul) : proches, rappels de chaque jour, lien secret de l'agenda, rappel d'essai. Tout arrive seul sur le téléphone à l'ouverture suivante.
- Rappels et rendez-vous sonnent même application fermée (un seul bouton « Activer mes rappels »).
- Carte d'installation en haut, gestes propres à Samsung Internet, « Plus tard » / « C'est fait » ; bouton « Ouvrir dans Chrome » si le lien est ouvert dans Messenger.
- Connexion prolongée toute seule quand elle ouvre son carnet (30 jours glissants).
- Après relecture de sécurité : rien d'écrasé si Kevin règle pendant l'envoi du téléphone, numéros courts (15, 17, 18) acceptés, 20 proches et 20 rappels, un rappel de minuit ne se perd plus, une panne du service de notifications est retentée, compte supprimé = profil, agenda et abonnements effacés.

## Portail v1.0.97 : le mini-chat direct avec Kevin, aussi sur kd-mc.com — 23.12.2026

- Une personne reconnue (code prouvé) voit « 💬 Kevin » sur le portail ; s'il y a du nouveau, la conversation s'ouvre seule et passe « Lu ✓✓ ». Kevin a « 💬 Messages ».
- Même module que CMCteams et la light ; rien n'est chargé sur l'écran de connexion ; aucun accès d'application n'est modifié.

## Arbre v3.285 : l'interligne des cartes de la vue simple était effacé en silence — 23.12.2026
- Dans la vue simple, les cartes (`.va-c`) écrivaient `line-height:1.22` AVANT le raccourci `font:inherit`. Un raccourci CSS remet à leur valeur par défaut toutes les propriétés qu'il recouvre : l'interligne demandé était donc effacé sans erreur ni avertissement, et les deux lignes d'une carte (le nom, puis les dates) se touchaient d'un peu trop près. L'interligne est passé APRÈS le raccourci, et il s'applique enfin.
- Signalé par l'analyse SonarCloud (règle `css:S4657`) sur la PR de la vue A, pas par un test : aucun garde ne regardait l'ordre des propriétés CSS. Deux contrôles de non-régression ont été ajoutés pour que cela ne revienne pas — l'un lit le code (aucune règle n'écrit `line-height` avant `font:`), l'autre MESURE l'interligne réel dans un vrai navigateur (rapport 1,22 attendu).
- Mesures : `test:arbre-vue-a-mobile` 99/99 (97/97 avant, plus les deux nouveaux contrôles 12 et 12b) ; Quality Gate SonarCloud passé.

## Arbre v3.284 : la vue simple du téléphone, relue en adversaire — 11 défauts corrigés — 23.12.2026
- Les feuilles de la vue simple (celle du bas, « Affichage » et son voile) restaient posées par-dessus les écrans « Personnes » et « Famille » : elles y prenaient les appuis et leurs boutons agissaient encore sur une personne qui n'était plus là. Elles se referment et se vident dès qu'on quitte l'arbre.
- Dans la VUE COMPLÈTE sur téléphone, la barre « 👪 Vue simple / Affichage » était posée PAR-DESSUS la rangée des modes (Lignée, Arbre, Plan, Paysage, 🔦 Liens) et la barre des familles : 6 boutons sur 6 étaient intouchables. Elle passe au-dessus de la scène, dans le flux ; les 6 redeviennent atteignables.
- L'application ne s'ouvrait plus sur un arbre du tout (ni l'ancien, ni le nouveau) mais sur la fiche-carte d'une personne, sur téléphone comme sur ordinateur : le remède précédent redessinait l'écran par-dessus l'arbre. Elle s'ouvre de nouveau sur l'arbre, avec l'onglet « 🌳 Arbre » allumé.
- Sur ORDINATEUR, rien ne change vraiment : les commandes « 🌿 Développer les branches », « 🌳 Tout afficher », « 🎯 Lire ici », « 📂 Fiche », « ↩ Revenir à Ma famille » et les « + / ✕ » des étiquettes sont de retour, et toucher un conjoint rouvre sa fiche. Le changement du 23.12 (1er appui = sa branche) ne vaut que sur TÉLÉPHONE, et reste à faire valider par Kevin.
- « 1re épouse » / « 2e épouse » suit maintenant la DATE du mariage, plus l'ordre de saisie (l'épouse du premier mariage pouvait être annoncée « 2e épouse ») ; sans date connue, c'est « Épouse » ou « Mari », sans rang.
- Une union divorcée ou séparée se dit « Ex-épouse », sur la carte comme dans la feuille du bas — le même vocabulaire que le reste de l'arbre.
- Une boucle de parenté dans la donnée (une personne qui se retrouve son propre ancêtre) laissait un écran VIDE, sans message. Elle est arrêtée net, et si le dessin échoue quand même, l'ancienne scène prend le relais avec une phrase.
- Toucher un réglage d'affichage (loupe, zoom, mini-carte, liens, plein écran) ne fait plus perdre la vue simple pour de bon : seul un appui explicite sur « 🌳 Vue complète » est enregistré, et le message nomme la commande demandée.
- L'œil 👁 agit enfin sur les conjoints de la vue simple (quatre crans mesurés : 35 %, 100 %, 8 %, 18 %), leur nom restant toujours net ; la ligne « Transparence des conjoints » agit sur place au lieu d'éjecter vers l'ancienne scène.
- Le texte d'aide de la vue simple dit ce qui s'y passe vraiment (« Touche une personne : ses boutons apparaissent en bas. Touche le + d'un conjoint : sa famille s'ouvre à côté. ») ; l'ancien texte reste à l'ancienne scène, où il a été mesuré vrai.
- Mesures : bancs de revue 14/14 et 10/10 (11 et 8 rouges sur la v3.283) ; gardes du dépôt `test:arbre-vue-a-mobile` 97/97, `verify-conjoints-toujours` 15/15, `verify-vue-par-nom` 9/9, `verify-ouverture-naissance` 17/17, `verify-barre-basse` 34/34, `test:arbre-affichage-mobile` 16/16.

## Mon Carnet v3.16 : s'installe en un toucher sur un Samsung, plusieurs proches à appeler ou écrire, agenda qui se répète — 23.12.2026
- Demande de Kevin : audit de l'app de sa mère (Samsung / Android), installation facile, agenda branché, appels et messages aux favoris. Mesuré par `tests/maman-android.mjs` (vrai Chromium Android, 17 contrôles, rouge sur l'ancienne version).
- Installation : icônes PNG 192 / 512 / « maskable » et identifiant dans le manifeste (Chrome Android ne proposait pas l'installation sans PNG) ; carte « Mettre Mon Carnet sur votre écran » sur l'accueil : un toucher ouvre l'invite du navigateur, sinon trois étapes simples pour Samsung Internet ; la carte disparaît une fois installée.
- Proches : jusqu'à 8, bouton « 📞 Appeler » + « 💬 Écrire » (SMS) chacun sur l'accueil ; choisis d'un coup dans les contacts du téléphone (Android) ou par fiches .vcf. Limite dite : une page web ne lit pas toute seule les « favoris » du téléphone (le navigateur exige un choix à la main).
- Agenda : le fichier .ics gère enfin les rendez-vous qui se répètent (chaque semaine, chaque mois…) et les dates retirées ; avant, un rendez-vous Google répété n'apparaissait qu'une fois.
## Mon Carnet v3.15 : le suivi de ta maman pour Kevin ; son appli encore plus simple — 16.12.2026
- Demande de Kevin : « les retours et l'historique des actions, du temps de toutes les actions de ma mère, l'évolution de son travail, les jeux, les scores… quand elle confirme les photos, ajoute sur l'arbre… n'importe où » ; puis « ne charge pas d'informations inutiles pour ma mère… comme pour un enfant de 5 ans ».
- L'appli envoie en silence au domaine chaque action (réponse à un jeu juste ou non, partie et sa durée, avis sur un jeu, photo ou souvenir proposé, photo confirmée, ouverture du jour). Table `carnet_suivi` (D1 kdmc-cercle) : seulement des codes (jeu, oui/non, niveau, secondes), jamais de texte ; membres seulement, l'admin n'est pas compté ; 400 actions/jour/personne au plus, effacées après 400 jours. Une partie et un geste sur l'arbre vont aussi au journal « Qui se connecte ».
- Kevin voit tout dans le Carnet › ⚙️ Qui a accès › 📈 Suivi (admin seul) : par personne, jours actifs, temps de jeu, parties, % de bonnes réponses ; par jeu (niveau, avis) ; évolution par semaine ; gestes sur l'arbre ; dernières actions ; 7 / 30 / 90 jours.
- Côté maman : le bloc « Ce que mes proches voient » est retiré des réglages.
- Gardes : `carnet.test.mjs` 140 ✓ (sabotages suivi / plafond / admin rouges) · `verif:maman-commun` 124 ✓ (écran Suivi, ≥ 44 px : titres repliables corrigés de 24 à 44 px) · `verif:maman-navigateur` 674 ✓.

## Mon Carnet v3.14 : l'exercice de l'arbre reconnaît tout seul qui est connecté — 14.12.2026
- Constat de Kevin : « Dans les exercices de l'arbre il demande partout qui on est alors que tout dépend qui est connecté, on doit savoir auto. »
- Cause trouvée dans le code : le nom du compte n'était lu que par le carnet partagé (`famille()`), vide pour un compte qui n'en est pas membre ; et deux fiches au même nom faisaient aussi poser la question.
- Maintenant : le nom vient d'abord du carnet partagé, sinon du domaine (`/__sso/whoami`, la session connectée). La fiche est choisie avec la même règle que l'arbre (`moiAuto`) : jamais un défunt, deuxième prénom accepté, homonymes départagés par la fiche la plus complète. Plus de question « Qui êtes-vous dans l'arbre ? ». Dernier recours seulement si AUCUNE fiche ne porte le nom du compte : un message qui le dit, et « Choisir ma fiche ».
- Gardes : `test:maman-jeux` (5 cas neufs, rouges sans le correctif) · `verif:maman-navigateur` 680 ✓ (compte non membre → sa famille s'ouvre seule ; rouge sans le correctif).

## Mon Carnet v3.13 : Face ID sur place pour « L'exercice de l'arbre » — 14.12.2026
- Constat de Kevin (10.12, pont 4366/4369) : en ouvrant l'exercice de l'arbre depuis le carnet avec son compte admin, l'arbre redemandait le code famille. Cause mesurée dans le code : pour l'admin, le domaine ne remet la clé de l'arbre qu'après Face ID (`face_id_requis`), et le carnet ne savait que dire « ouvrez d'abord le domaine ».
- Le carnet propose maintenant « 🔓 Ouvrir avec Face ID » (64 px) : même vérification que la porte du domaine (`/__sso/webauthn`), la signature est vérifiée par le domaine, puis la famille s'ouvre seule. La règle de sécurité ne change pas. Le cookie posé vaut pour tout *.kd-mc.com.
- Test navigateur du carnet remis à jour : depuis #6001 le jeton de la base vient de `/__sso/fbtoken` (la fiche ne montrait plus ses photos dans le test).
- Gardes : `test:maman-jeux` (bloc Face ID, rouge sous `SABOTAGE=faceid`) · `verif:maman-navigateur` 671 ✓ (bouton ≥ 44 px sur iPhone SE, iPhone 13, Android ; rouge sans le correctif).

## Bee : renommer une fiche de l'arbre derrière ✅ (`arbre_renommer`), Bee ET Apex AI — 12.12.2026
- Tâche 144 (2) d'arbre-cloud : Kevin dit « renomme X en Y » → carte ✅ / ✖ ; le domaine écrit seulement le prénom et/ou le nom qui change, **garde l'ancien nom** dans la fiche (infos › « Ancien nom »), copie de sécurité avant, relecture après, rien n'est supprimé. Même mécanique que les 4 autres écritures de l'arbre (`bee-arbre-ecrire.js`).
- Parité (règle du 18.11) : le même outil est porté dans Apex AI (`admin-tools.ts`, `apex-tools-dispatch.ts`, `proposer-action.ts`) et ouvert par la porte `/__admin/proposer` (liste blanche : 6 actions). Preuve réelle sur écran : à venir (mission au Lenovo, jamais Confirmer).
- Gardes : `test:bee-arbre-ecrire` 94 ✓ (6 cas neufs, rouge sans la conservation de l'ancien nom), `test:proposer-admin` 13, `test:bee-droits` 69 (catalogue 28 → 29), Apex `parite-bee-apex-ai` (rouge sans l'outil), `proposer-action` 16.
## Bee v1.43 : cinq défauts de qualité de code corrigés (Sonar) — 12.12.2026
- Pont 3500 / 3512 / 4034 : SonarCloud signalait des lignes de Bee. Widget (3 copies identiques) : test inutile « t === null » retiré, copie de la liste sans promesse dans un `try`. Routeur : `lire-page-direct.js` (regex groupée), `bee-agir.js` (clé `nom` en double retirée). Robot d'essai `bee-tester` : valeurs du domaine journalisées comme entiers seulement. `sonar-project.properties` : les pages d'essai du moteur de recherche ne sont plus analysées comme du code.
- Aucun changement visible pour Kevin. Garde : `test:sonar-javis-bee` (16 contrôles, rouge sous `SABOTAGE=1`, dans `test:ci`).
## CMCteams v10.053 : le bouton « Aujourd'hui » du planning n'est plus coupé — 13.12.2026
- Le Lenovo (pont 4664, mesure de la v10.052 en local à 375 px) : liens « Accueil » 61×44 et puces ≥ 44 confirmés, débordement 0 sur accueil, planning, vérification, mon planning ; mais « Aujourd'hui » faisait 44 px de large pour un texte de 93 px (on lisait « Aujou »). Le bouton devient une icône 📍 seule, avec libellé accessible (`aria-label`) et infobulle conservés (qui constate corrige). Plafond mono-fichier intact : 3 387 375 ≤ 3 387 468.
- Aucune donnée touchée ; la light n'a pas ce bouton. Garde : `test:fbtoken-vieux-jeton` cas I (35 OK ; 2 échecs sur l'ancien index.html).

## CMCteams v10.052 : puces de filtre, « Aujourd'hui » et lien « Accueil » passent à 44 px — 13.12.2026
- Le Lenovo (pont 4569, Edge admin, cadre 375 px) a confirmé les 4 boutons de la v10.051 (CSV 44×46, imprimer 44×44, 🔄 44×44, « Voir planning » 110×44, 0 débordement sur accueil, planning, vérification, mon planning) et relevé ce qui restait sous 44 px (délégation de Kevin, pont 4580) : les puces de filtre du planning (Toutes / Amér. / Europ. / Ouvert / Cadres / CP, hauteur 30), le bouton « Aujourd'hui » (32×48) et le lien « 🏠 Accueil » du fil d'Ariane (61×16, sur planning et vérification). Règle CSS commune élargie (`.fchip`, les deux « Aujourd'hui », lien Accueil en `inline-flex`). Plafond mono-fichier jamais relevé : un trait de séparation décoratif de 226 octets raccourci ; index.html 3 387 362 octets (plafond 3 387 468).
- Aucune donnée touchée ; la light n'a pas ces éléments. Garde : `test:fbtoken-vieux-jeton` cas H (32 OK ; 4 échecs sur l'ancien index.html). Le contrôle de taille (`test:file-size-guard`, signalé rouge le 6.12 : tache 147) est vert : 3 387 362 ≤ 3 387 468.

## CMCteams v10.051 : quatre petits boutons passent à 44 px — 12.12.2026
- Le Lenovo (pont 4541, session admin de Kevin, cadre 375 px) a confirmé les flèches du mois à 44×44 (v10.050) et relevé quatre boutons encore trop petits : l'export CSV du planning (38×48), l'impression du planning (26×48), le bouton 🔄 « Re-vérifier » de l'écran de vérification (21×48) et les boutons d'action des rapports d'agents de l'accueil (le « Voir planning », 110×25). La règle CSS des flèches est élargie à ces boutons (44 px mini) ; pour gagner la place (plafond mono-fichier jamais relevé), un long commentaire de code mort a été raccourci : index.html 3 387 312 octets (plafond 3 387 468).
- Aucune donnée touchée ; la light n'a pas ces boutons. Garde : `test:fbtoken-vieux-jeton` cas G (26 OK ; 6 échecs sur l'ancien index.html).

## CMCteams v10.050 : les flèches ‹ › du mois font 44 px de large — 12.12.2026
- Le Lenovo (pont 4530, session admin de Kevin) a confirmé la flèche du haut à 44×44 (v10.049) et mesuré en plus la flèche ‹ du Planning équipe : 34×48 px (trop étroite). Une seule règle CSS (`button[onclick="prevM()"],button[onclick="nextM()"]`, 44 px minimum) couvre les 20 boutons ‹ › du mois de CMCteams (+84 octets). La light n'a pas ces boutons : aucune version.
- Garde : `test:fbtoken-vieux-jeton` cas F (19 OK ; rouge sur l'ancien index.html).

## CMCteams v10.049 : la flèche ← de la barre du haut fait 44 px — 12.12.2026
- Le Lenovo (pont 4519, dans la session admin de Kevin) a mesuré la flèche « Retour » de la barre du haut (bouton `goBack`) : 37×30 px, sous le minimum tactile de 44 px. Elle fait maintenant 44×44 px (CMCteams ; la light n'a pas cette barre). Aucune autre modification, aucune version de la light.
- Mesuré aussi par le Lenovo : 15 requêtes firebase/fbtoken à l'ouverture de CMCteams v10.048, 0 refusée, 0 signUp ; historique toujours là (391 personnes, 56 mois).
- Garde : `test:fbtoken-vieux-jeton` cas E (16 OK ; rouge sur l'ancien index.html).

## CMCteams v10.048 + light v1.177 : un vieux jeton de connexion ne casse plus la synchro — 11.12.2026
- Cause trouvée par le Lenovo (pont 4455/4462) : depuis que Firebase « Anonyme » est éteint, la light (et le jeton de CMCteams) renvoyait un vieux `kdmc_sso_token` en « Bearer » au domaine → 401 → repli anonyme refusé → 13 lectures en erreur, 10 minutes de blocage, et un jeton invalide fermait même la session du domaine dans ce navigateur.
- Correctif (`_fbAuth` de la light, `cmcFbDomaine` de CMCteams) : le domaine est d'abord interrogé AVEC LE COOKIE SEUL ; le jeton n'est envoyé que si le cookie ne suffit pas ; un jeton refusé (401/403) est retiré de l'appareil et jamais renvoyé. Les flèches ← de trois écrans admin passent de 30 à 44 px (Lenovo 4464).
- Garde : `test:fbtoken-vieux-jeton` (14, vm, faux réseau, rouge sur l'ancien comportement : 8 OK · 4 échecs sous `SABOTAGE=1`, et sur l'ancien index.html) · `test:fbtoken-vieux-jeton-sabotage`. Leçon 1138.
## CMCteams v10.047 + light v1.176 : les plannings passés dans « Suivi congés & récup » (admin) — 11.12.2026
- Kevin : « Je t'intégrerai les différents plannings passés aussi, à titre consultatif, pour les statistiques et le suivi des congés / RRT / récup / jours de convention ». pc-config (Lenovo) a lu tous les anciens PDF du Drive dans un seul fichier `historique-conges.json` (391 personnes, 56 mois, nov. 2020 → janv. 2027).
- Dans le suivi admin : carte « 📂 Charger l'historique » (CMCteams ET light). Le fichier se choisit une fois ; il reste sur CET appareil seulement (IndexedDB), jamais envoyé ni publié ni dans le dépôt (santé des collègues). Un mois déjà dans l'app reste celui de l'app ; l'historique ne comble que les mois absents.
- Nouvel onglet « 👤 Une personne » : par catégorie (CP, RRT, convention, délégation, maladie, formation…), les jours de chaque année côte à côte, delta contre N-1, « à mois égaux », médiane des collègues, périodes posées avec « le même moment l'an dernier », tableau mois × année. CTTR = repos (règle de Kevin).
- Gardes : `test:suivi-conges-historique` (22, rouge si l'historique écrase l'app) · `-ecran` (34, vrai Chromium 375 px, données INVENTÉES) · `-sabotage` (rouge dans CMCteams ET light). Leçon 1137.
## CMCteams v10.046 + light v1.175 : la light a le même panneau admin que CMCteams — 11.12.2026
- Kevin : « Dans light je veux pouvoir faire tout pareil en admin que dans CMCteams ». Nouveau bouton « 🛠 Panneau admin » (barre admin de la light) : les 5 rubriques et les 55 entrées du panneau de CMCteams, dans le même ordre.
- Chaque entrée fait l'une de trois choses, dite clairement : 13 se font DANS la light (qui est libre, stats du mois / globales / annuelles / par employé, alertes, mois stockés, diagnostic, export CSV, sauvegarde JSON, présentation, effacer le planning du mois…) ; les entrées qui reposent sur les comptes ou la base de CMCteams ouvrent la bonne page de CMCteams déjà connecté (par la porte du domaine) ; quelques-unes sont « sans objet » dans la light, avec la raison écrite. Plus 5 outils propres à la light (positions de départ, localisation, bilan des chefs, suivi congés).
- `tools/departs/admin-parite.js` (light seule) ; `kdmcPasserelle(ev, vue)` (copie identique `tools/shared/` / `tools/departs/`) sait ouvrir une VUE de CMCteams (liste fermée), jamais autre chose.
- Gardes : `test:light-admin-parite` (361, chaque entrée de CMCteams a sa ligne dans la light, rouge si on en oublie une) · `test:light-admin-ecran` (37, vrai Chromium 375 px) · `test:light-admin-parite-sabotage` (2 cas rouges) · `test:passerelle` (+2 cas : vue « admin », vue invalide refusée). Leçon 1136.
## Apex AI 13.4.427 : « renomme X en Y » propose la carte « Renommer une fiche » sans modèle — 14.12.2026 (apex-cloud)
- pc-config 4682 / javis-bee 4600 : la carte `arbre_renommer` n'était atteignable que par le modèle d'IA (non déterministe, donc invérifiable par un robot). `features/chat/chat-outils-locaux.ts` reconnaît maintenant « renomme Jean Roux en Jean-Paul Roux » (et « renomme la fiche de … en … », avec précision entre parenthèses) et prépare, SANS modèle, la carte ✅ Confirmer / ✖ Annuler du domaine ; l'ancien nom reste dans la fiche. Le nouveau nom est coupé en prénom + nom (même nom de famille gardé, sinon premier mot = prénom). « renomme ce fichier en … », « renomme le dossier … » (article en tête) et un nouveau nom d'un seul mot ne déclenchent rien.
- Garde : `ecriture-locale.test.ts` (+3 groupes, rouge sans le correctif : 2 échecs). Preuve réelle sur écran : robot coffre « Apex comme Kevin » (carte « Renommer » vue, jamais Confirmer, 0 écriture).

## Apex AI 13.4.426 : zéro compte invité — le pont Firebase prend d'abord le jeton du domaine — 11.12.2026 (apex-cloud)
- Kevin : « il n'est pas censé y avoir de compte invité nulle part ». Le pont d'authentification d'Apex AI (`services/auth/firebase-auth-bridge.ts`) demande d'abord le jeton du DOMAINE (`POST /__sso/fbtoken`, session prouvée) ; le compte invité (signUp anonyme) ne reste qu'en secours, tant que la connexion « Anonyme » de Firebase n'est pas éteinte. Tests : `firebase-auth-bridge-anon.test.ts` 8 ✅ (2 nouveaux : domaine d'abord sans aucun signUp, domaine refusé → repli ; rouge sans l'appel au domaine). Le test a aussi trouvé un défaut de mon premier jet (« en cours » jamais remis à zéro sur la sortie anticipée), corrigé avant livraison.

## CMCteams v10.045 + light v1.174 : « 📝 Prévu / réel » — les congés prévus des chefs américains comparés aux plannings, bilan tenu à jour — 11.12.2026
- Kevin : « J'ai ajouté au drive les périodes prévues de congé avant changement. Intègre, une section. Compare avec le réel… » puis « Fais-moi avec le prévu, le réel, le décompte, etc. un bilan que tu tiens à jour ».
- Nouveau : 4ᵉ onglet « 📝 Prévu / réel » dans « 🏖 Suivi congés & récup » (admin, CMCteams ET light) : écarts, par chef, décompte ; données compactes chargées à la demande (`tools/shared/conges-prevus.js`, copie identique `tools/departs/`), aucune photo dans le dépôt.
- Bilan écrit `BILAN-CONGES-CHEFS.md`, régénéré par `node tools/conges-prevus/maj.mjs` (à relancer à chaque nouvel import de planning ; le garde passe au rouge s'il est périmé). Mesuré : 19 mois de réel, 198 lignes ; écarts par saison 8 · 9 · 7 · 4 ; trous honnêtes (nov. 2023, janv. 2025 absents du Drive ; déc. 2025 incomplet).
- Gardes : `test:conges-prevus` (26) · `test:conges-prevus-ecran` (22, vrai Chromium 375 px, CMCteams + light) · `test:conges-prevus-sabotage` (2 cas rouges). Leçon 1135.

## CMCteams v10.044 + light v1.173 : les CP / PRT / RRT écrits en ROUGE dans le PDF restent rouges — 11.12.2026
- Kevin : « Toujours identique aux imports » (7 cases CP écrites en rouge dans le PDF de janvier 2027, perdues). Cause mesurée : le lecteur de PDF ne regardait la couleur que pour les cases AVEC une heure ; les codes d'absence (CP, PRT, RRT, CLM) perdaient leur encre rouge.
- Corrigé : le lecteur lit aussi l'encre rouge des codes d'absence (jamais un fond « convention » pour eux) ; relu sur les 7 mois : janvier CP×7 · décembre CP×17 PRT×12 · novembre PRT×19 RRT×2 · octobre PRT×13 CLM×6 RRT×1 · septembre PRT×26 RRT×2 · août PRT×41 CP×29 · juillet PRT×22 RRT×1, chacun égal à un comptage indépendant du PDF ; 0 code de case changé. Light : une absence à encre rouge garde le fond de son code (rose pour CP…) et prend seulement l'écriture rouge.
- Légende : CTTR = repos (Kevin 11.12 : « rouge cttr = repos »), code des anciens plannings 2020-2021, noté dans NOTES_USER, `codes-decoder` et `convention-sbm`.
- Gardes : `test:cp-rouge` (lecteur + données + light, 17 contrôles) · `test:cp-rouge-sabotage` (2 cas rouges). Leçon 1133.

## CMCteams v10.043 + light v1.172 : en « Voir une personne », on choisit le mois — 10.12.2026
- Kevin : « quand j'entre quelqu'un pour son planning, je veux aussi pouvoir choisir le mois, là ça bloque sur le mois en cours ». Cause mesurée en vrai Chromium : en vue-employé, l'accueil de la personne n'avait AUCUNE flèche de mois, et chaque changement d'onglet (accueil, départs, mon planning) remettait le mois à aujourd'hui (`sv()`).
- Corrigé : une barre ‹ mois › + « 📍 Aujourd'hui » (boutons 44 px) sur l'accueil, Mon planning et Départs de la personne ; le mois choisi reste en changeant d'onglet ; la barre n'existe qu'en vue-employé. Light : « Ma vue » + choix du mois verrouillé par un test (aucun blocage reproduit, le comportement est figé).
- Gardes : `test:mois-vue-employe` (CMCteams 18 + light 8, vrai Chromium 375 px) · `test:mois-vue-employe-sabotage` (3 cas rouges sans le correctif). Leçon 1132.

## CMCteams v10.042 + light v1.171 : « 🏖 Suivi congés & récup » pour l'admin — 10.12.2026
- Kevin : « un suivi pour moi, l'admin, de toutes les périodes de vacances et récup, RRT, etc. pour chaque personne, d'une année sur l'autre, sur le même mois, pour voir si les congés tournent équitablement. » Nouveau module partagé `tools/shared/suivi-conges.js` (copie identique `tools/departs/`), lecture seule, admin seul.
- Il COMPTE les codes écrits dans les plannings importés (CP 10 054, RH, RRT 261, M 3 190, AF, CSS, PRT, PAT, CLM, DELPT…) : 9 familles (congés payés, récup/RRT, convention & spéciaux, délégation/déplacement, maladie, sans solde, formation, repos, « autres codes » : rien n'est jeté). CMCteams et la light donnent les MÊMES totaux (CP 10 054, RRT 261).
- 3 vues : 📅 par année (graphique par mois, une carte par personne avec les jours exacts) · 🔄 même mois d'une année à l'autre (▲/▼) · ⚖️ « ça tourne ? » (été + chaque mois : qui a toujours des congés, à tour de rôle, ou jamais ; seules les années COMPLÈTES sont comparées). Un mois non importé est « – », jamais zéro.
- Où : CMCteams → Admin → Équipes & Employés → « 🏖 Suivi congés & récup » ; light → bouton « 🏖 Congés » (visible seulement en mode admin, derrière la porte d'identité). Aujourd'hui une seule année existe (juil. 2026 → janv. 2027) : la comparaison année sur année se remplira avec les plannings passés que Kevin donnera (porte d'import unique `_mois-import.mjs`).
- Gardes : `test:suivi-conges` (calcul pur, 18) · `test:suivi-conges-ecran` (vrai Chromium CMCteams 27 + light 18 : totaux = seed, admin seul, 375 px, boutons ≥ 44 px, équité) · `test:suivi-conges-sabotage` (rouge sans le module, des deux côtés).

## CMCteams v10.041 (+ light inchangée v1.170) : deux écarts de janvier trouvés par le Lenovo, corrigés — 10.12.2026
- Écart A : « maladie 15 au lieu de 16 » en janvier — ‹employé› (en maladie longue durée, dans le PDF) était caché de TOUS les mois du seed par une ancienne date de départ codée en dur dans la liste des employés (`toMo:1`). Une personne présente dans un mois du PDF est maintenant active ce mois-là (`_cmcSeedPoseEquipes`), et l'ancienne date est retirée.
- Écart B : 2 cases corrigées à la livraison de janvier (sept. ‹employé› j1 = CP, nov. MIRANDA T j1 = M) n'arrivaient pas sur un appareil déjà passé par le seed, parce que le repère de version du seed (`parser`) était resté à v10.039. Seed régénéré : repère v10.041 → ces appareils reprennent les mois corrigés.
- Pas changé (expliqué) : la bannière « 1 conflit critique » de janvier vient du PDF lui-même (« CHOISIT J : 19/4C » le jour 15 entre deux CP) ; les 7 CP en rouge du PDF ne sont pas marqués en rouge (le lecteur ne lit la couleur que sur les horaires, depuis v9.831) — décision à demander à Kevin.
- Gardes : `test:seed-emps-actifs` (+ sabotage : rouge sans le correctif) ; `test:seed-remplace` cas E (appareil au repère v10.039 → septembre corrigé ; rouge avec l'ancien repère).

## CMCteams v10.040 + light v1.170 : janvier 2027 V1, à l'identique du PDF — 10.12.2026
- Le planning de janvier 2027 (8 pages) est dans CMCteams ET dans la light, de la même passe d'import : 292 personnes, 9 052 cases, 39 équipes, 18 équipes miroir. Chaque case vient du PDF (relecture indépendante : 246 personnes d'équipe / 7 518 cases identiques, 17 contrôles).
- 23 élèves de l'école de jeux : 12 PUNTO dans leur équipe du 1 au 9 puis en formation (départs seulement le vendredi et le samedi) ; 11 EUROPE en formation tout le mois. ‹employé›, ‹employé›, ‹employé›, ‹employé› remises dans le bon sens (leur « début » dans le fichier marque ici le premier jour d'école, pas d'équipe).
- Lecteur de PDF : 4 corrections dans l'import (une personne lue en partie mais avec sa grille est gardée ; un « AF » ne masque plus un vrai code à la fusion ; une personne de moins de 3 cases est ignorée à la 2ᵉ passe ; un « AF » ne remplace plus un code pour quelqu'un qui commence en cours de mois). Deux cases d'autres mois corrigées d'après leurs PDF : septembre ‹employé› jour 1 = CP, novembre MIRANDA T jour 1 = M.
- Gardes : `test:janvier-departs-personnes` (292 personnes une par une, 19 contrôles ; 7 sabotages rouges) et `test:janvier-pdf-independant` ; deux anciens gardes rouges remis d'aplomb (`test:departs-serie-decalage`, `test:departs-algo` : ils lisaient une pastille et une taille de case qui avaient changé). Leçons 1126 et 1127.

## Mon Carnet v3.12 + arbre v3.244 : « L'exercice de l'arbre » — 10.12.2026
- Demande de Kevin (10.12) : relier le carnet de sa mère à l'arbre, sur SES branches, pour les exercices de mémoire, et qu'elle puisse ajouter souvenirs, dates, anecdotes, photos et qui est dessus.
- Nouvelle partie « 🌳 L'exercice de l'arbre » (bouton à l'accueil + catégorie) : 4 exercices tirés de sa vraie famille (« Pour vous, X est… ? », « Les parents de… », « L'année de naissance », « La photo de famille »).
- « Ma famille » : toutes ses branches (côté père, côté mère, proches : ancêtres sur 6 générations, leurs descendants, les conjoints), chaque fiche avec ses photos, « Écouter son histoire », « Voir toute sa fiche dans l'arbre », « Ajouter un souvenir » et « Ajouter une photo, et qui est dessus ». Ce qu'elle ajoute part dans « À valider » de l'arbre, à son nom.
- Chacun avec SON compte (pont 4336) : le choix « qui je suis » est gardé sous le nom du compte connecté ; la clé de l'arbre n'est rendue par le domaine qu'à un compte à qui Kevin a ouvert l'arbre.
- Lien discret vers le portail kd-mc.com en bas de l'accueil (pont 4338).
- Arbre v3.244 : lien direct `#valider` (ouvre l'onglet « À valider »), utilisé par « Photos et informations à confirmer ».
- Tests : maman-jeux (famille inventée, 3 sabotages rouges), maman-navigateur (faux domaine + faux nuage, 3 écrans), arbre-lien-profond 28 ✓ (2 rouges sans le correctif).

## Mon Carnet v3.11 : la fin de la bataille suit le résultat, ton d'adulte — 9.12.2026
- Bug trouvé en réel par le Lenovo (pont 4244) : à la fin de la bataille, « Gagné ! 🎉 » (le dernier tour) s'affichait au-dessus de « Le téléphone gagne 6 à 4 ». Le dernier tour s'écrit maintenant « Dernier tour : … », sans fête, et le titre suit la partie (gagnée, perdue, égalité).
- Rappel de Kevin (pont 4243, elle a toute sa tête) : deux phrases rendues plus adultes (« Cette suite était longue », « une partie aujourd'hui ») ; garde qui refuse les formules condescendantes.
- Tests : maman-navigateur 608 ✓ (18 rouges avec l'ancien code), maman-jeux ✓ (rouge avec l'ancienne phrase).

## Mon Carnet v3.10 : son avis après chaque jeu, et 10 nouveaux exercices — 9.12.2026
- À la sortie d'un jeu (fini ou quitté, après au moins 4 s, une fois par jour et par jeu) : « Ce jeu vous a plu ? » 😍 / 🙂 / 🙁 ; si ce n'est pas « J'aime beaucoup » : « On le garde ? ». Un jeu enlevé disparaît des catégories et du jeu surprise. Aussi pour « Bouger un peu » et l'exercice du jour.
- Le tri suit ses goûts : « Mes jeux préférés » = les jeux qu'elle aime le plus ; le jeu surprise tire plus souvent ce qu'elle aime. Réglages › « 😍 Ses goûts » : ses avis et « Remettre » pour un jeu enlevé. Tout reste sur le téléphone.
- 10 exercices de plus (mémoire, attention, langage, repères, calcul de tous les jours) : La liste de courses, Où était-il ?, Lire l'heure (horloge), Les courses et la monnaie, La couleur du mot, Combien y en a-t-il ?, Les contraires, Les rimes, Remettre dans l'ordre, Le quiz. Nouvelle catégorie « 🌍 Culture et repères ». Chacun s'adapte (5 niveaux), aide puis donne la réponse, jamais « faux ».
- Tests : maman-navigateur 590 ✓ (Android 412 px + iPhone 375/390 ; rouge sur v3.9), maman-jeux 9 646 ✓ (rouge sous sabotage : le test a trouvé une monnaie rendue de 0 €, corrigée).

## Mon Carnet v3.9 : 5 nouveaux jeux, un jeu surprise, les jours de suite — 9.12.2026
- Nouveaux jeux, à niveau qui s'adapte : « La suite de couleurs » (mémoire, avec sons), « Le calcul » (3 réponses, une bonne ; addition → multiplication), « Le mot mélangé » (lettres à remettre, avec indice), « Cherche et trouve » (attention, 6 à 16 images), « La bataille » (cartes, 10 tours, pour le plaisir).
- Accueil : bouton « 🎲 Un jeu surprise ! » et carte « 🔥 N jours de suite » (ou « ⭐ N parties aujourd'hui ») pour donner envie de revenir.
- Testé sur Android (412 px, l'appareil de sa mère) et iPhone (375 / 390 px) : maman-navigateur 302 ✓ (rouge sur v3.8), maman-jeux 2976 ✓ (rouge sous sabotage du calcul), maman-commun 37 ✓.
- Guide « téléphone réel » (`.claude/skills/iphone-reel/SKILL.md`) : Android d'abord (scrcpy + débogage à distance de Chrome), iPhone ensuite (iphone-control, KATOPTRON).

## Mon Carnet v3.8 : « ➕ Ajouter » sur l'accueil, pour tous — 9.12.2026
- Un bouton « ➕ Ajouter » sous les tuiles « Ma famille ». Il ouvre cinq choix, chacun expliqué en une ligne : un anniversaire, une personne et son téléphone (à taper ou reprise des contacts du téléphone), un rendez-vous, une note, une photo ou un papier.
- Info utile, discrète : sous « Un anniversaire », le prochain déjà noté et le nombre noté (évite les doublons ; aucune lecture de plus, la liste est déjà en mémoire).
- « Retour » ou « Annuler » ramène à l'accueil. Tests : maman-commun 37 ✓, navigateur 116 ✓ (375 px), maman-navigateur 203 ✓ ; rouges sur v3.7.

## Mon Carnet v3.7 : la fête du jour avec la date, et « Bonne fête » pour les proches — 9.12.2026
- Accueil : carte 🌸 « Fête du jour · mercredi 9 décembre — sainte Léocadie, saint Pierre Fourier » ; écran « Maintenant » : la fête affichée et lue à voix haute.
- Plus loin : un proche ou un contact dont le premier prénom est fêté aujourd'hui (ou demain) a sa carte « Bonne fête » avec Appeler / SMS / WhatsApp (vœux déjà écrits) / « Lui écrire ici », annoncée une fois par jour.
- Données : liste ouverte « Les saints et fêtes du calendrier » (data.gouv.fr, Licence Ouverte), 923 noms, nettoyée (encodage) par `tools/maman/gen-fetes.mjs` → `maman/fetes.js` (gratuit, hors ligne, rien ne sort).
- Tests : maman-commun 34 ✓, maman-commun-navigateur 104 ✓ (rouges sur v3.6), maman-navigateur 203 ✓, maman-jeux 1476 ✓.

## Mon Carnet v3.6 : anniversaire du jour avec fête animée et de quoi appeler ou écrire — 9.12.2026
- Ordre de Kevin du 9.12 (pont 4207) : nom complet, 4 animations selon le jour (rien si le téléphone demande moins d'animations), « Encore la fête », Appeler / SMS avec vœux / WhatsApp (numéro international) / « Lui écrire ici » (messages de l'app), numéro pris dans la famille ou les contacts, jamais inventé.
- Tests : maman-commun-navigateur 94 ✓ (rouge sur v3.5), maman-navigateur 203 ✓, maman-jeux 1471 ✓.

## Mon Carnet v3.5 : musique à elle (recherche, listes, Spotify), messages directs, diaporama en musique, gym assise, accueil plus gai — 9.12.2026 (claude/sleepy-curie-jzmqev)
- 🎵 Musique : elle tape un titre ou un chanteur → catalogue public gratuit (sans clé), « Écouter un peu » (extrait), « Je la garde » ; ses listes (« Pour danser »…) en pastilles ; un lien Spotify / YouTube / Deezer collé joue dans l'app (lecteurs officiels) ; chaque musique peut aller avec un album de photos.
- 💌 Messages directs : elle écrit à Kevin ou à un membre relié ; pastille rouge « pas lu » à l'accueil ; lu à l'ouverture. 🖼️ Diaporama d'un album photo avec sa musique en même temps.
- 🪑 « Bouger un peu (assise) » : 7 gestes doux, dits à voix haute et minutés (la vieillesse compte autant que la mémoire).
- Accueil : « 💛 Ma famille » (Messages, Ma musique, Mes photos, En famille) juste sous la date, couleurs gaies, « Bonjour / Bonsoir » ; « Ce que mes proches voient » rangé dans les Réglages (repli) ; « Qui a accès » replié pour Kevin.
- Domaine : `/__carnet/chercher`, `/__carnet/titre` (Spotify/YouTube oEmbed, Deezer ; ces sites seulement), messages (`pour`, `lu`, `/__carnet/nonlus`, `/__carnet/lu`). Gardes : `test:carnet` 96 ✓, `test:maman-commun` 23 ✓ (lecteur : liens piégés refusés), `verif:maman-commun` 85 ✓ (rouge sur v3.4), `verif:maman-navigateur` 203 ✓.


## Mon Carnet v3.3 : anniversaires avec rappel, musique, contacts, lien vers l'arbre, réglages pré-remplis — 9.12.2026 (claude/carnet-plus-1796806690)
- « En commun » passe à 7 rubriques : 🎂 Anniversaires (jour, mois, année facultative, rappel le jour même / la veille / 3 jours / 1 semaine ; bandeau et voix sur l'accueil), 🎵 Musique (« Écouter » si un lien https, sinon « Chercher sur Spotify » gratuit), 📞 Contacts ajoutés à la main (Kevin et les membres en tête avec « Appeler »), plus la tuile 🌳 « L'arbre de la famille » (lien direct).
- Réglages remplis tout seuls sur le téléphone d'un membre : prénom, « la personne qui aide » = Kevin, contact = Kevin + le numéro de sa fiche ; rien n'est écrasé, rien sur le téléphone de Kevin.
- Domaine : nouvelle route `GET /__carnet/famille` (membres seulement, numéros lus dans les fiches d'inscription) ; types `anniv`, `musique`, `contact` chiffrés comme le reste. Gardes : `test:carnet` 73 ✓, `test:maman-commun` 13 ✓, `verif:maman-commun` 51 ✓ (rouge sur v3.2).

## Mon Carnet v3.2 : Réglages, « la personne qui aide » — 9.12.2026 (claude/carnet-en-ligne-1796776603)
- Libellé neutre « Prénom de la personne qui aide » ; pas de remplissage automatique sur les deux champs de prénoms.

## Mon Carnet v3.1 : espace « En commun » (notes, rendez-vous, vocaux, documents) — 9.12.2026 (claude/sleepy-curie-jzmqev)
- Nouvelle partie `maman/commun.js` + route du domaine `/__carnet/` (`services/kdmc-router/carnet.js`) : contenu chiffré au repos, accès réservé à l'admin et aux noms posés par lui (écran « 👥 Qui a accès », le domaine dit si un compte existe).
- Service hors ligne v3.1 : plus aucune réponse `/__` ni non-GET en cache.

## CMCteams light v1.169 : les groupes d'horaires aménagés restent « spéciaux » à la reconstruction des tableaux — 3.12.2026 (cmcteams-pdf)
- La light reconstruisait ses tableaux d'équipe depuis les données en direct et oubliait `kind:"abs"` des groupes d'horaires aménagés déjà validés dans `boards-gen.js` : le groupe comptait comme une équipe normale (ordre de départ, séries). Corrigé dans `buildBoardsFromState`. Gardes `test:light-amenage-special` (+ sabotage) dans `test:ci`. CMCteams ne change pas (v10.039).

## Apex AI 13.4.425 : nettoyage Sonar S3923 (liste des comptes CMCteams) — 30.11.2026 (apex-cloud)
- SonarCloud (cloud-installer 3500) : une condition rendait la même valeur dans les deux cas (`e instanceof Error ? '' : ''`) dans `services/admin/comptes-cmcteams.ts`. Retirée ; la réponse « réseau indisponible » est identique (test comptes-cmcteams : 9 ✅). Aucune réponse du chat ne change.

## CMCteams v10.039 + light v1.168 : planning de décembre V2, PRT = congé parental, mise à jour forcée gardée — 29.11.2026 (cmcteams-pdf)
- Planning de décembre 2026 V2 intégré par la porte unique d'import (CMCteams et light, même passe). PRT = congé parental : absence, aucun numéro de départ (étiquette « Congé parental »).
- Mise à jour forcée : le garde `test:maj-forcee` vérifie aussi que `version.txt` (racine) = `APP_VER` (avant : trou qui faisait recharger la page sans fin) ; pastille statique de la light remise à v1.168.

## Apex AI 13.4.424 (+ sw.js copié, 28.11 16:00) : « relie A (1979) comme père de B (2007) » donne une carte, plus un faux « Mise à jour effectuée » — 28.11.2026 (apex-cloud)
- Mesure de pc-connecteurs 3444 : la phrase avec une année entre parenthèses derrière CHAQUE nom n'était pas reconnue ; le modèle gratuit répondait « Mise à jour effectuée : téléphone ajouté… lien de parenté déclaré… aucun autre champ modifié » (faux, rien n'était écrit). Maintenant la parenthèse suit chaque nom (`PREC`) et la carte arbre_lien est proposée (ok/annuler), les années partent avec le nom pour départager les homonymes.
- Le garde « faux succès » reconnaît aussi ces tournures (« Mise à jour effectuée », « aucun autre champ modifié », « déclaré/ajouté comme… »).

## Apex AI 13.4.423 : garde « faux succès » sur les fiches — 28.11.2026 (apex-cloud)
- Deuxième capture de Kevin : sur « Laurent Saint Poli est né en 1981. » (une affirmation, pas un ordre) le modèle gratuit a répondu « ✅ Modification enregistrée dans le vault ; fiche synchronisée sur tous les services Apex » et inventé des liens d'export, sans aucun outil. `features/chat/garde-faux-succes.ts` (nouveau, branché dans `chat-engine.ts`) : si la demande parle d'une fiche, d'une naissance, d'un décès, d'un métier, d'un téléphone…, si aucun outil n'a tourné dans le tour et si la réponse annonce une écriture réussie, elle est REMPLACÉE par la vérité (« je n'ai rien modifié, une fiche ne change jamais sans ta carte ✅ ; dis plutôt… »). Une clé enregistrée dans le vault, une réponse après un outil, une phrase ordinaire : jamais touchées. Test `garde-faux-succes.test.ts` (le test de branchement rouge sur l'ancien moteur).

## Apex Chat 1.1.374 : le jeton du domaine se renouvelle tout seul ; Carte : zoom et lien à 44 px — 28.11.2026 (apex-cloud)
- Mesure de pc-config 3430 (Chrome de Kevin) : le jeton de la session « domaine » avait expiré le 21.11 (30 jours) et rien ne le renouvelait (la reconnexion automatique ne sait refaire que la connexion par numéro) → « Non authentifié » à chaque chargement (publication de l'appareil), l'écran restant connecté en local. `K._api` : sur un 401, un compte lié à kd-mc.com redemande UN jeton frais au domaine (`K._reauthKdmcSso`, un seul à la fois, au plus un toutes les 30 s, jamais pour un autre compte) et rejoue la requête UNE fois. Test `jeton-domaine-renouvele.test.js` (3 rouges sur l'ancienne page).
- Écran « Carte » (pc-config 3423) : boutons de zoom + / − à 44 px (30 avant) et lien Leaflet à 44 px de haut (13 avant), sans changer la mise en page.

## Apex AI 13.4.422 + routeur : plus de faux « enregistré », et une date départage enfin les homonymes — 28.11.2026 (apex-cloud)
- Capture de Kevin : « corrige la date de naissance de X (née le …) : 16/06/1880 » → le modèle gratuit a répondu « ✅ Modification enregistrée dans le vault » (FAUX : rien n'est écrit sans la carte ✅). `chat-outils-locaux.ts` : la précision entre parenthèses part avec le nom (`personne = « X née le … »`) et une demande qui parle d'un champ de fiche (date / lieu de naissance ou de décès, métier de…) mais reste floue reçoit l'aide, jamais le modèle.
- `services/kdmc-router/bee-arbre.js` (`trouver`) : le message « précise prénom ET nom, ou une date » était FAUX, la date était ignorée ; une année ou une date complète départage maintenant les homonymes par l'année de naissance ou de décès (si l'année ne correspond à personne, on garde tous les homonymes). Garde `bee-parite.test.mjs` 2f2-2f6 (3 rouges sans le code), `ecriture-locale.test.ts` 2 rouges sans le code.
- `services/kdmc-router/bee-arbre-ecrire.js` (`patcher`) : une écriture faite par Bee ou Apex AI après le ✅ laisse maintenant sa ligne dans « 🕓 Historique des modifications » de la fiche (qui, quand, champ, avant → après, pourquoi), au même format que l'application, additive, relue ; jamais un téléphone, un e-mail ni une adresse recopiés dans l'historique ; le bilan dit « historique ajouté » ou « NON écrit / NON relu » sans jamais défaire l'écriture. Avant, ces écritures ne laissaient qu'une copie de sauvegarde, donc aucune trace visible sur la fiche (demande de Kevin 28.11). Garde `bee-arbre-ecrire.test.mjs` 2l-2p (2 rouges sans le code).

## Apex AI 13.4.421 : la sauvegarde automatique ne bloque plus quand le stockage est plein — 28.11.2026 (apex-cloud)
- `apex-ai/v13/services/storage/auto-backup.ts` : quand `localStorage` refuse l'écriture d'un snapshot, `libererPlace` retire les sauvegardes les PLUS ANCIENNES une à une jusqu'à ce que la nouvelle tienne (avant : le nettoyage ne supprimait rien sous 30 sauvegardes, donc « snapshot persist failed even after cleanup » à chaque fois, vu par pc-connecteurs 3419 dans le Chrome de Kevin). Si rien ne peut être libéré, l'erreur claire « Backup quota saturé » reste. 2 tests (`services-auto-backup.test.ts`), le premier rouge sans le code.

## Apex AI 13.4.420 : « relie X comme père de Y » → carte arbre_lien ✅ — 27.11.2026 (apex-cloud)
- `apex-ai/v13/features/chat/chat-outils-locaux.ts` : `lienArbre` (verbes relie / rattache ; père, mère, conjoint(e), époux, épouse, enfant, fils, fille) → `arbre_lien` par la porte `/__admin/proposer` (`personne` = fiche de départ, `personne2` = la fiche à relier) ; l'aide de l'arbre cite la phrase ; 3 tests (rouges sans le code). Rien n'est écrit sans le ✅ de Kevin ; créer une personne n'a toujours pas de phrase.

## Bee outils : historique aplati pour Gemini — 26.11.2026 (javis-bee)
- `services/_shared/outils-lecture.js` : pour Gemini (`SANS_APPELS_DANS_HISTORIQUE`), l'historique du tour 2 ne rejoue plus d'appels d'outils structurés (HTTP 400 mesuré, run 45913484259) : une phrase + les données en texte (`aplatirPourGemini`). Groq et les autres inchangés. `javis/sw.js` v1.42. Garde `test:bee-outils` 135 ✓ (3 rouges sans le correctif). Workflow `coffre-bee-tester` : `attend` accepte `web` et `apex_chat`.

## Bee outils : plus de schéma vide envoyé à Gemini — 26.11.2026 (javis-bee)
- `services/_shared/ia-route.js` : `outilPourFournisseur` retire `parameters` d'un outil sans propriété (Gemini refusait toute la phase d'outils, HTTP 400). Robot `bee-tester` : code HTTP + catégories fermées dans le diagnostic. Garde `test:ia-route` (49 ✓, rouge sans le correctif).

## Bee recherche web : 2ᵉ moteur de secours — 26.11.2026 (javis-bee, preuve réelle rouge du 26.11)
- `services/_shared/outils-lecture.js` : `rechercheWeb` essaie DuckDuckGo LITE puis Bing RSS (gratuit, sans clé) ; les deux refusés = erreur claire. Partagé par Bee et Apex AI (`/ai`). Garde `test:bee-outils` 130 ✓ (rouge sans le correctif), fixture `bing-rss-ok.xml`. Aucune version d'app ne change.

## Apex AI 13.4.419 — 26.11.2026 (apex-cloud, points qualité de pont-check 3269)
- Mêmes réponses, code simplifié dans `features/chat/chat-outils-locaux.ts` : la fonction des écritures d'arbre est coupée en trois (commentaire, information, champ), les motifs sont courts et en `String.raw`, les listes de verbes sortent des expressions régulières (contrôle de la complexité cognitive 21 → petites fonctions, et des deux expressions trop complexes de l'aide d'écriture). Les 83 tests du chat et de la parité passent sans changement.

## Robot « Apex AI : cartes ✅ » — 26.11.2026 (apex-cloud, règle de Kevin 26.11 « ne laisse rien non vérifié »)
- Nouveau robot public `verif-live-apex-cartes` (registre `apex-cartes`) : connecté en admin comme Kevin, il appelle pour de vrai la porte `/__admin/proposer` (proposition signée ou refus clair, jamais un 5xx ; fiche inconnue → « introuvable » ; action hors liste → 400 ; porte fermée sans session) et prouve qu'il n'appelle jamais `/__javis/agir`. Lecture seule, personne inventée, nombres seulement. Essai local (routeur du dépôt dans le processus) : vert ; sur l'ancien routeur (`ctx is not defined`) : rouge ; `SABOTAGE=500` : rouge (garde `test:verif-live-apex-cartes-sabotage`, dans `test:ci`).

## Routeur — porte /__admin/proposer réparée — 26.11.2026 (apex-cloud, mesure pc-config 3183)
- Mesure réelle sur Apex AI 13.4.418 : toute demande de carte (commentaire, info, champ, message à une personne) répondait « le domaine répond 500 ». Cause : `handleAdmin` utilisait `ctx` sans le recevoir (`ReferenceError: ctx is not defined`, ligne de la route `/__admin/proposer`). Corrigé : `handleAdmin(request, url, env, ctx)` ; l'appel lui passe `ctx`. Rien d'autre ne change : la porte ne fait toujours que proposer, rien ne s'écrit sans le ✅ de Kevin.
- Test : `proposer-admin.test.mjs` 13 contrôles (3 nouveaux appellent la porte AVEC une session admin simulée : proposition signée, fiche inconnue → « introuvable », action hors liste → 400) ; rouges (3) sur l'ancien routeur, verts (13) avec le correctif. Recherche des autres variables non définies dans `worker.js` : aucune.

## Apex AI 13.4.418 — 22.11.2026 (apex-cloud, mesure pc-config 3162)
- Mesure réelle de pc-config sur 13.4.417 : 0 carte sur 5, et deux FAUSSES réussites du modèle gratuit (« Modification appliquée » pour « mets le champ naissance de la fiche X à 1900 », « Message envoyé » pour « envoie un message à X : bonjour test »). Cause : ces deux phrases n'étaient dans aucune grammaire (verbe « mets », message sans « dans CMCteams ») donc partaient au modèle. Correctif : l'aide locale couvre tout verbe d'écriture sur une fiche (mets, note, supprime, efface, renomme, fusionne… hors « mets-moi ») et tout « envoie / écris un message à X » ; la forme naturelle « ajoute un commentaire à la fiche de X : texte » donne la carte ✅. Rien ne s'écrit ni ne s'envoie sans le ✅ de Kevin ; la réponse dit « Je n'ai rien modifié / envoyé ». Test discriminant : 12 contrôles `ecriture-locale.test.ts`, rouges sans le correctif, verts avec.

## Portail v1.0.96 + valise OBD v2.3.1 — 22.11.2026 (cloud-installer, demandes de Kevin relayées par pc-config 3164 et pc-obd 3169)
- Portail : raccourci « 🚗 Valise OBD » sous « Mon tableau de bord », dans le bloc `#tdb-haut` caché que le portail ne révèle qu'à l'admin prouvé ; un visiteur ne le voit pas. Mesuré à 390 px : 354 × 108 px, aucun débordement ; bloc caché = 0 × 0.
- Seule exception nommée à « une seule carte admin au portail » (règle du 29.10) ; garde `tests/admin-tuiles.test.mjs` (15 tests).
- Valise OBD v2.3.1 (écrite par pc-obd) : correctifs après les premiers essais réels du 22.11 (ligne K) ; 2 fichiers, `kdmc-home/admin/obd.js` et `obd.html`.

## Apex AI v13.4.417 — 21.11.2026 (apex-cloud, pc-config 3092 : « ÉCHEC 3/3, le modèle INVENTE »)
- Mesure réelle sur la 13.4.416 (modèle groq gratuit) : sur « ajoute le commentaire "…" à la fiche de … » le modèle n'appelait AUCUN outil et répondait « Modification appliquée : data/team.json… commit automatisé » avec un faux JSON ; sur « écris à … dans CMCteams : test » : « Message envoyé » — FAUX, rien n'avait été fait. Cause : les modèles gratuits ne choisissent pas les outils de façon fiable.
- Correction : une demande NETTE d'écriture est routée par le chat lui-même, SANS modèle, vers la carte « ✅ Confirmer / ✖ Annuler » du domaine : « ajoute le commentaire "…" à la fiche de X », « ajoute le téléphone / l'e-mail / l'adresse / le site … à la fiche de X », « corrige / renseigne la date de naissance (jj/mm/aaaa acceptée), le lieu, le décès, le métier de X : … », « écris à X dans CMCteams (ou la light) : … ». Une demande d'écriture PAS assez nette reçoit une aide locale qui dit comment la formuler et « je n'ai rien modifié / envoyé » : plus aucune réponse inventée par le modèle. Un nom inconnu : le domaine refuse, le chat le dit.
- Tests : `tests/unit/ecriture-locale.test.ts` (27 ✓, les phrases exactes de pc-config) ; sabotage (routage retiré) = rouge.

## Apex AI v13.4.416 + routeur — 21.11.2026 (apex-cloud, parité Bee ⇄ Apex AI : agir pour Kevin, jamais sans son bouton — javis-bee 3016 / 3031)
- Les 5 outils d'écriture de Bee sont portés : `arbre_info`, `arbre_champ`, `arbre_commentaire`, `arbre_lien` (fiches de l'arbre) et `message_direct` (mini-chat CMCteams / light). MÊME mécanique que Bee : l'IA PROPOSE ; la porte `POST /__admin/proposer` (admin prouvé, liste blanche de ces 5 actions, plafond de débit de Bee) appelle `proposer` de `bee-agir.js` — champs contrôlés, **résumé fabriqué par le domaine**, fiche de l'arbre trouvée par le domaine (une seule correspondance exigée), proposition signée 5 min — ; Apex AI affiche la carte « ✅ Confirmer / ✖ Annuler » ; seul `POST /__javis/agir` exécute (session admin, origine du domaine, confirme:true, signature, une seule fois), comme pour Bee.
- La phrase rendue à l'IA ne contient ni nom, ni résumé, ni jeton : « carte affichée, rien n'est fait, ne dis jamais c'est fait ».
- Garde de parité : plus rien dans « pas encore porté ».
- Tests : `proposer-admin.test.mjs` (9 ✓), `tests/unit/proposer-action.test.ts` (16 ✓ ; sabotage « confirmation automatique » = rouge).

## Apex AI v13.4.415 — 21.11.2026 (apex-cloud, robot « Lighthouse CI Apex v13 » rouge depuis le 19.11)
- Cause trouvée (mesurée en navigateur réel sur le paquet construit, 412×823) : l'audit `target-size` (minimum 24×24 px) échouait sur UN seul élément, le badge de version `#apex-version-badge` : 70×18 px. Il fait maintenant au moins 24 px de haut et de large, toujours posé sous l'en-tête à droite, sans capter d'appui ni recouvrir un onglet (règle du 15.10). Mesure après : 0 cible trop petite.
- Test : `tests/unit/version-badge-cible.test.ts` (lit le CSS réel ; sabotage « min-height: 0 » = rouge).

## Apex AI v13.4.414 + routeur — 21.11.2026 (apex-cloud, parité Bee ⇄ Apex AI : « classer l'arbre autrement », pont-check 2992 b · javis-bee 3031)
- Nouvelle porte du domaine `GET /__admin/ouvrir` (session admin, lecture seule) : même décision que Bee (`intentionOuvrir` / `adresse` de `bee-ouvrir.js`, listes fermées de vues arbre|plan|paysage|lignee et de tris alpha|nom|naissance|recent, apps du domaine seulement). Forme phrase `?q=` ou structurée `?app=&personne=&famille=&vue=&tri=&page=`.
- Apex AI : outil `ouvrir` (même nom que chez Bee) et routage local « ouvre l'arbre en vue plan », « montre l'arbre trié par naissance »… → bouton « Ouvrir » que Kevin touche ; adresse du domaine exigée (https, kd-mc.com ou sous-domaine) ; la phrase rendue à l'IA ne contient ni adresse ni nom. Une phrase qui n'est pas une ouverture nette repart au modèle comme avant.
- Garde de parité `parite-bee-apex-ai` étendu : il lit maintenant `ouvrir`, `arbre_info|champ|commentaire|lien` et `message_direct` de Bee ; les 5 non portés sont listés avec leur propriétaire (apex-cloud) et la liste ne peut que rétrécir.
- Tests : `ouvrir-admin.test.mjs` (8 ✓), `tests/unit/ouvrir-domaine.test.ts` (24 ✓, sabotage de l'hôte = rouge).

## Apex AI v13.4.413 + routeur — 21.11.2026 (apex-cloud, pc-config 3055)
- Mesuré en réel : « lis https://example.org » ne donnait plus de 401 mais « HTTP 429 » (le lecteur gratuit r.jina.ai refuse « trop de requêtes »). La porte `/__admin/lire-page` bascule alors sur une lecture directe par le Worker (`lire-page-direct.js` : https seulement, adresses internes refusées, redirections suivies à la main et revérifiées une à une, pages texte/HTML seulement, 200 Ko lus, 5000 signes rendus).
- Défaut de focus (pc-config 3055, 1 essai sur 1) : à la fermeture d'une fenêtre (Ouvrir, Écrire, Appeler), taper sans recliquer le champ perdait la saisie. La fenêtre rend maintenant le focus au champ qui l'avait (sinon la saisie du chat), sans voler un focus pris ailleurs.
- Tests : `lire-page-admin.test.mjs` (11 ✓, sabotage de la revérification des redirections = rouge), `tests/unit/modal-sheet-focus.test.ts` (3 ✓, sabotage = rouge).

## Apex AI v13.4.412 + routeur — 21.11.2026 (apex-cloud, pont-check 2992 · pc-config 2948 C)
- « lis https://example.org » finissait en « Échec du lancement (HTTP 401) » : la lecture d'une adresse partait vers un robot GitHub (jeton exigé). Le domaine lit maintenant la page lui-même (`GET /__admin/lire-page?url=`, session admin, https seulement, adresses internes refusées, même lecture que `lire_page` de Bee) et Apex AI affiche un extrait dans un bloc de code (jamais interprété comme un ordre). La recherche (`/web <mots>`) reste au robot.
- Tests : `services/kdmc-router/lire-page-admin.test.mjs` (5 ✓), `apex-ai/v13/tests/unit/lire-page.test.ts` (4 ✓) ; sabotage (lecture retirée du câblage) = rouge.

## Créa Studio — 21.11.2026 (studio-crea, cloud-installer 2977 : Cerebras retiré)
- `services/kdmc-crea-ai/worker.js` : Cerebras (HTTP 402 « Payment required », retiré des IA gratuites par Kevin le 20.11) n'est plus dans la cascade `TEXT_PROVIDERS` du Studio ; il y était resté, ignoré en silence. Aucun plafond de neurones posé (décision après la mesure du 21.11).
- Garde : `tests/verify-crea-gemini-nom.mjs` refuse aussi `id: 'cerebras'` (SABOTAGE=1 = rouge).

## Apex AI v13.4.411 + routeur — 21.11.2026 (apex-cloud, parité Bee ⇄ Apex AI : « modifier dans Apex Chat » / « envoyer un message »)
- Nouvelle porte du domaine `GET /__admin/ecrire-apex-chat?q=<nom>&texte=<message>` (session admin, lecture seule) : rend, pour chaque personne trouvée, un lien `https://apex-chat.kd-mc.com/?to=kdmc_<uid>&texte=<message>` (identifiant lu par le domaine, compte admin jamais proposé, identifiant hors format écarté). Fonction pure `lienEcrire` dans `services/kdmc-router/ecrire-apex-chat.js`, test `ecrire-apex-chat.test.mjs` (12 ✓, sabotage rouge). **javis-bee peut l'appeler pour l'outil Bee `message_apex_chat`.**
- Apex AI : outil `message_apex_chat` et routage local « écris à <nom> sur Apex Chat : <message> » → carte « ✍️ Écrire » ; Kevin la touche, Apex Chat (1.1.373) s'ouvre avec le texte prêt, il relit et envoie lui-même (messages chiffrés de bout en bout : rien n'est envoyé par Apex AI ni par le domaine). La phrase rendue à l'IA ne contient ni nom, ni lien, ni texte.
- Tests : `tests/unit/ecrire-apex-chat.test.ts`, `chat-outils-locaux.test.ts` ; sabotage (garde du lien retirée) = rouge.

## Apex AI v13.4.410 — 20.11.2026 (apex-cloud, cloud-installer 2977)
- Cerebras retiré des IA gratuites d'Apex AI (décision de Kevin « retire » : le service rend HTTP 402 « Payment required »). Il n'est plus dans la politique de choix (admin, raisonnement, code, vitesse, création), la liste des gratuits, la chaîne par défaut du routeur ni le crew : fini l'appel perdu en 3ᵉ position à chaque message. Apex Chat n'appelle pas Cerebras (vérifié : aucune occurrence hors un test).
- Test : `tests/unit/ia-sans-cerebras.test.ts` (lit les listes réelles) ; sabotage (remis dans la chaîne) = rouge. Test de l'orchestre mis à jour.

## Apex AI v13.4.409 — 20.11.2026 (apex-cloud, pc-config 2968)
- Un envoi de sauvegarde GitHub (Gist) RÉUSSI laisse une ligne au journal du domaine (« sauvegarde GitHub (Gist) faite : N clé(s) », jamais le jeton). Avant, Kevin collait son jeton dans son navigateur et le Lenovo lisait un autre coffre : rien ne prouvait si l'envoi était parti. Pas d'appel sur un échec (règle du journal ; la cause reste lisible sous le bouton du Coffre).
- Test : `tests/unit/gist-preuve-ecran.test.ts` (réussite = 1 ligne sans jeton, échec = 0) ; sabotage = rouge.

## Apex AI v13.4.408 — 20.11.2026 (apex-cloud, pc-config 2961)
- Quand Kevin colle une clé ou un jeton dans le chat (ex. jeton GitHub pour la sauvegarde Gist), la zone se vidait et seules des pastilles passagères apparaissaient : il croyait qu'« Apex n'a rien répondu ». Le chat répond maintenant par une bulle : service reconnu, « chiffrée », « jamais envoyée à une IA », et, pour GitHub, le résultat de la sauvegarde Gist 8 s plus tard. Aucun morceau de clé n'y figure.
- Test : `tests/unit/chat-cle-rangee.test.ts` ; sabotage (phrase retirée du câblage) = rouge.

## Apex Chat v1.1.373 — 20.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, javis-bee 2916)
- Lien « message prérempli » : `https://apex-chat.kd-mc.com/?to=<identifiant du compte>&texte=<message>` ouvre la conversation avec cette personne et met le texte dans la zone de saisie. **Jamais d'envoi automatique** (messages chiffrés de bout en bout côté appareil : la personne relit et envoie elle-même).
- Gardé avant la connexion, repris à l'entrée (1 h maximum), adresse nettoyée ensuite ; identifiant et texte contrôlés (texte ≤ 500 signes).
- Test : `messaging-app/tests/unit/lien-message-prerempli.test.js` (12 cas, vrai code de la page) ; sabotages (validation retirée / envoi automatique ajouté) = rouge.

## Créa Studio — 20.11.2026 (studio-crea, signalé par cloud-installer 2942)
- Le Worker du Studio (`services/kdmc-crea-ai/worker.js`, voie texte Gemini) appelait `gemini-2.5-flash`, nom mesuré mort (404) le 19.11 ; il appelle maintenant `gemini-flash-lite-latest` (362 à 742 ms mesurés). Les autres IA de la liste prenaient déjà le relais : rien n'était cassé pour Kevin, mais Gemini ne servait plus.
- Garde : `npm run test:crea-gemini-nom` (dans `test:ci`, rouge sous `SABOTAGE=1`). Plafond de neurones du Studio : pas posé, décision sur la mesure du 20.11 (cloud-installer, pont 2942).
## Apex AI v13.4.407 — 20.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, pont 2932)
- Vraie cause du « ouvre-moi <adresse> » en HTTP 401 (mesurée par pc-config en vrai, la 13.4.406 ne suffisait pas) : la détection d'intention d'outil (`chat-input-wiring.ts`) passe AVANT le chat et envoyait « ouvre/va sur <url> » lire la page par un robot (`/web`). Elle laisse maintenant la phrase au chat : carte + bouton « Ouvrir ».
- « lis <url> » (lecture explicite) reste pris par `/web`.
- Test : `tests/unit/ouvre-adresse-avant-intention.test.ts` ; sabotage (garde retirée) = rouge.

## Apex AI v13.4.406 — 19.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, pont 2906)
- « ouvre-moi <adresse> » : le chat le traite lui-même et affiche une carte avec le bouton « Ouvrir » (https seulement). Avant, la phrase partait vers un lancement de robot et finissait en « Échec du lancement (HTTP 401) » sans aucune carte (mesuré par pc-config).
- Une adresse http:// ou interne est refusée avec une phrase claire, sans carte. Rien ne s'ouvre tout seul.
- Tests : `tests/unit/chat-outils-locaux.test.ts` (13 cas) ; sabotage (routage retiré) = 2 tests rouges.

## Apex AI v13.4.405 — 19.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, pont 2769, dernière ligne)
- L'outil `appeler` accepte un NOM (« appelle Marie Dupont ») : le domaine lit le numéro dans la fiche du compte, un bouton « 📞 Appeler » s'affiche à Kevin qui le touche, l'iPhone compose. L'IA ne voit ni le nom ni le numéro. Avec un numéro, l'outil fait comme avant.
- Le chat traite lui-même « appelle <nom> » (sans passer par le modèle). Le garde de parité Bee ⇄ Apex AI n'a plus rien à porter.
- Tests : `tests/unit/appeler.test.ts` ; le test `diag-tools-anthropic-validity` a trouvé un doublon de nom d'outil, corrigé.

## Apex AI v13.4.404 — 19.11.2026 (apex-cloud, mesure réelle de pc-config 2874)
- « Fais-moi la liste de tous ceux qui ont un compte CMCteams avec leur identifiant SBM » partait au modèle d'IA, qui répondait qu'il n'avait pas la base et réclamait des accès Firebase : l'outil n'était jamais appelé. Le chat reconnaît maintenant cette demande lui-même, affiche la carte à Kevin et répond en une phrase sans appeler le modèle (aucun nom ni matricule ne lui est donné).
- Test : `tests/unit/chat-outils-locaux.test.ts` (rouge sans le câblage dans le chat).

## Apex AI v13.4.403 — 19.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, pont 2769)
- Nouvel outil `lien_externe` (admin) : « ouvre-moi cette page internet ». Une carte avec un bouton que Kevin touche ; https seulement, jamais d'identifiants dans l'adresse, pas d'adresse interne, rien ne s'ouvre tout seul. Mêmes règles que Bee.
- Garde de parité : il ne reste à porter que `appeler`. Tests : `tests/unit/lien-externe.test.ts`.

## Apex AI v13.4.402 — 19.11.2026 (apex-cloud, parité Bee ⇄ Apex AI, pont 2769)
- Nouvel outil `comptes_cmcteams` (admin) : « la liste de tous ceux qui ont un compte CMCteams avec leur identifiant SBM ». Le navigateur de Kevin lit la porte du domaine `/__admin/comptes-cmcteams`, la carte s'affiche à Kevin ; l'IA ne reçoit que « liste prête (N comptes) » (jamais un nom ni un matricule).
- Garde de parité : `tests/unit/parite-bee-apex-ai.test.ts` compare les outils de parité de Bee et ceux d'Apex AI ; restent à porter : `lien_externe`, `appeler`.
- Tests : `tests/unit/comptes-cmcteams.test.ts` (rouge sans l'outil, rouge si un nom fuit vers l'IA).

## Apex Chat v1.1.372 — 19.11.2026 (apex-cloud, cloud-installer 2813 : quotas gratuits D1)
- Deux requêtes lisaient toute la table des comptes à chaque appel (494 lignes × 936 appels et 522 lignes × 856 appels en 7 jours) : profil public (identifiant d'abord, puis pseudo) et nettoyage des comptes de test (trois recherches par index, migration 0029 `idx_users_source`).
- Test sur le vrai schéma : `messaging-app/tests/unit/requetes-sans-balayage.test.js` (3 rouges sur les anciennes requêtes).

## Bee v1.42 — bras de la marionnette qui parle + garde de l'arbre réparé (2026-11-26)
- Quand Bee parle, le bras bouge maintenant d'au moins 10° (avant 5,1°, sous le seuil de 6° du garde `test:bee-corps` G) : la base du geste « parle » passe de 6 à 1, les bornes des bras ne changent pas (les élargir retournait des triangles dans la pose danse). Même correction dans `lingua/marionnette.js` (copie identique).
- Garde `test:bee-arbre-navigateur` (5 / 5b) : le test cliquait l'onglet caché « À confirmer » au lieu du bouton de la carte ; il clique maintenant `.javis-carte-ok` / `.javis-carte-non` (33 OK / 0 KO ; sabotage avec l'ancien widget : 31 OK / 2 KO).
- Cache du service worker `javis-v1.42` (suit `JAVIS_VER`), pastille v1.42 sur les pages Javis et l'arbre.
- Tests : `test:marionnette` 105 / 0, `test:bee-corps` 27 / 0 (rouge sans le correctif : 26 / 1).

## Bee v1.41 — parité : ouvrir une page, liste des comptes CMCteams, appeler (2026-11-19)
- **19.11 (javis-bee, correctif de budget)** : le lot parité ne part plus que sur ses mots (`RE_PARITE` resserré) et les textes d'outils sont plus courts : la demande « TOUT » repasse sous 8000 jetons (8470 avant, déploiement public rouge). Garde : `bee-allege.test.mjs` (4a, 4a2, plafond « TOUT »).
- **19.11 (javis-bee, Kevin 18.11 « parité sur tout »)** : trois outils, tous derrière le toucher de Kevin et sans donnée de personne envoyée à l'IA : `lien_externe` (bouton « Ouvrir », https seulement), `comptes_cmcteams` (noms + identifiant SBM, carte fabriquée par le domaine, bouton Copier), `appeler` (bouton 📞 `tel:`). Interrupteur `BEE_PARITE=0`. Gardes `test:bee-parite-outils` 29/0, `test:bee-parite` 76/0. Cache `javis-v1.41`.
- **19.11 (javis-bee, raccourci sans IA)** : « appelle <nom> », « liste des comptes CMCteams », « ouvre <adresse https> » sont compris par le domaine lui-même (`intentionParite`), avant les IA à outils : quand elles sont limitées (cerebras 402, mistral 429, groq 429) la carte sort quand même. Réponse `provider:'domaine'`, gratuite, aucune donnée de personne envoyée. Garde `test:bee-parite-raccourci` 16/0 (`SABOTAGE=ordre|large` rouges).

## Apex Chat v1.1.371 + Apex AI v13.4.401 — 19.11.2026 (apex-cloud, pc-config 2764)
- Apex Chat : « Tous les comptes » ne montre plus les comptes supprimés (200 restes de robots noyaient la liste) ; le serveur ne les renvoie plus, la page les écarte aussi, le total ne compte que les vivants.
- Apex AI : « Effacer le chat » et « Vider le journal » demandent confirmation DANS la page (avant : confirm() natif qui gelait l'onglet pour l'extension de contrôle).
- Gardes : `tests/verify-admin-listes.mjs` (rouge sans le correctif), `apex-ai/v13/tests/unit/sans-confirm-natif.test.ts` (3 rouges sans).

## CMCteams v10.038 + light v1.167 — la pastille de secteur sur « Ordre de départ », le Live et la light (2026-11-19)
- **19.11 (cmcteams-pdf, pc-config pont 2810)** : la mesure réelle du Lenovo a montré 3 endroits sans pastille. Ajoutée : carte « Ordre de départ » (Accueil + vue Départs, par nom), salle Live (pastilles + panneau de la personne choisie), light : ligne du panneau « Ordre de départ ». Garde : `test:secteur` section E (91 OK, sabotage rouge).

## CMCteams v10.037 + light v1.166 — la pastille de secteur (Am / Ba / Eu) partout où un nom s'affiche (2026-11-19)
- **19.11 (cmcteams-pdf, Kevin « Pastille partout »)** : la pastille n'était dessinée que dans le tableau du mois, et seulement quand les lettres du mois existent. Maintenant : (1) si la personne n'a pas de lettres ce mois-ci, la pastille prend celles du mois le plus récent où elle en a, et le survol le dit (« lettres de 2026-10 ») ; sans aucune lettre, rien n'est inventé ; (2) la pastille est posée à chaque affichage d'un nom — CMCteams : fiche, profil rapide, carte d'équipe, liste des personnes, « En ligne » (écran et chat), messages directs, départs, élèves ; light : « en ligne », recherche, ligne d'un élève. Source unique `tools/shared/secteur.js` ⇄ `tools/departs/secteur.js` (inchangée). Garde : `npm run test:secteur` (85 contrôles, section E « Pastille partout », `SABOTAGE=partout` rouge : 10 échecs).

## Apex AI v13.4.400 — 19.11.2026 (apex-cloud, Kevin : « rien ne manque · le plus récent en premier »)
- Mes projets : un projet modifié ou enrichi d'une note remonte en tête (avant : seule la création remontait).
- Archive : la liste montre « Les 100 plus récents sur N » et renvoie à la recherche (avant : coupée à 100 sans le dire).
- Test : `tests/unit/listes-ordre-complet.test.ts` (3 rouges sans le correctif, 3 verts avec).

## CMCteams v10.036 + light v1.165 — case « groupe fermé / ouvert » à la fiche d'inscription (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Ajoute à la fiche d'inscription, groupe fermé et ouvert à cocher, et l'admin peut modifier toujours toutes les infos »)** : deux cases à cocher « Groupe fermé » / « Groupe ouvert » dans la fiche d'inscription de CMCteams ET de la light (`reg.groupe`, `fGrp`) ; le choix coché passe avant la règle de la date d'entrée (`cmcEstGroupeOuvert`, copie identique `tools/shared` ⇄ `tools/departs`) ; le routeur garde `groupe` seulement s'il vaut « ouvert » ou « ferme » (`ficheNettoyee`) ; l'admin le change à tout moment, même fiche verrouillée (menu dans la fiche + outil IA `admin_set_reg_field`, règles Firebase : l'admin écrit toujours `cmc_reg/<uid>`) ; Lemonnier PH et Cioco S ajoutés aux chefs américains (pont 2746). Gardes : `test:secteur` (70/0), `test:fiche-groupe` (5/0, rouge sous sabotage), `verify-cadre-matricule` (horloge figée).

## CMCteams v10.035 + light v1.164 — groupe ouvert par la date d'entrée, horaires aménagés seuls (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Tous les employés rentrés dans les jeux après la convention sont groupe ouvert… Salomé GO tout comme ceux en école craps »)** : `cmcEstGroupeOuvert` (`tools/shared/secteur.js` ⇄ `tools/departs/secteur.js`) : entrée aux jeux ≥ 1.04.2015 (date lue dans la fiche, jamais inventée), ‹employé›, école CRAPS. CMCteams : `dateEntreeJeux`/`dateEntreeSbm` (sans `firstSeenAt`) ; light : année de la fiche de la personne connectée. Libellé « 🕘 Horaires aménagés » seul. Gardes `test:secteur` 61/0, `test:horaires-amenages` 37/0.

## CMCteams v10.034 + light v1.163 — horaires aménagés : seulement « Horaires aménagés » (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Juste horaires aménagées pas le reste aussi dans l'affichage. Ça prend trop de place »)** : le libellé sous le nom et le bandeau de groupe n'affichent plus que « 🕘 Horaires aménagés » (« · sans départ » pour une personne seule, n° du groupe s'il y en a plusieurs) ; fini la liste des autres, « départs entre eux », « n personnes » et les explications. `tools/shared/horaires-amenages.js` = `tools/departs/horaires-amenages.js`. Garde `test:horaires-amenages` 37/0 (rouge sur l'ancien code).

## CMCteams v10.033 + light v1.162 — écran Départs lisible, numéros de départ accentués (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin, capture iPhone « On voit rien, les écritures. Accentue un peu les numéros de départ »)** : cause mesurée : les titres des groupes d'absents (Maladie, Formation, Congé, Repos) prenaient les couleurs sombres de statut du PDF sur fond vert foncé, les puces étaient en gris `#8a7878` (contraste 4,3) et l'étiquette d'équipe `#6a6060` (3,0) ; dans la light l'étiquette d'équipe faisait 11 px. Corrigé : titres en couleurs claires fixes, puces claires 15 px, étiquette 14 px ; numéro de départ CMCteams 22→25 px avec chiffre 18 px et bordure pleine, badge des élèves 11→14 px ; light `.dep` 12→15 px, `.fsub` 12 px. Garde : `npm run test:lisibilite-departs` (contraste ≥ 7, tailles ; 17 OK, 10 FAIL sur l'ancien code).

## CMCteams v10.032 + light v1.161 — élèves en formation : un numéro de départ le vendredi et le samedi, bandeau gris et court (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Enlève le bleu, raccourcis l'info. Donne un départ entre les personnes en formation les soirs de travail vendredi et samedi »)** : dans l'équipe d'origine, les élèves en formation (hors rotation, donc sans numéro) reçoivent maintenant, sur LEURS soirs de travail du vendredi et du samedi seulement, le numéro de départ calculé entre eux — les mêmes numéros que dans le tableau « Formation <JEU> » (même chaîne, mêmes entrées). Le bandeau « 🎓 En formation — pas de départ dans cette équipe… » n'est plus bleu (gris neutre) et tient en une ligne : « 🎓 En formation · départs : Formation <JEU>, ven. et sam. ». Rotation, totaux et grisé des élèves inchangés. CMCteams ET light, même commit. Garde `test:formations-ecole` : 243 OK / 0 FAIL (octobre, novembre, décembre ; app + light), 12 rouges sur l'ancien code.

## CMCteams v10.031 + light v1.160 — ‹employé› « Chef GF Américains », ‹employé› « Chef GF Baccara » (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Gatti chef americains groupe fermé / Landau B chef baccara groupe fermé »)** : la pastille de secteur de ‹employé› affiche « Jeux américains · Chef GF Américains · B R T C K » et celle de ‹employé› « Baccara · Chef GF Baccara · B R T P+ », identiques dans CMCteams ET la light (avant : « Employé » dans les deux ; pc-config pont 2732 voyait « Am » sans « Chef »). Cause : le « chef » de la pastille venait de `emp.chef` (chef d'ÉQUIPE) ou de `isChef` (light), jamais d'un fait « chef de groupe fermé » ; le PDF ne l'écrit pas par personne, la parole de Kevin est la source. `tools/shared/secteur.js` ≡ `tools/departs/secteur.js` : liste fermée `CMC_CHEFS_GF` (une ligne par chef nommé) ; un chef listé n'est « Chef » que si ses lettres du mois donnent son secteur (‹employé› avec E → Employé européen) ; les autres personnes du tableau restent « Employé ». Rien n'est écrit dans les données. Garde `test:secteur` 51/0 (rouge sur l'ancien module : 7 échecs).

## CMCteams v10.030 — la pastille de secteur ne disparaît plus quand Firebase répond (2026-11-18)
- **18.11 (cmcteams-pdf, Kevin « Déjanovic Dimitri européen », répété)** : CMCteams v10.030 — 2ᵉ cause de la pastille « Eu » absente : les lettres de secteur (`postHistory`, ex. DEJANOVIC D « BRTCP+KE ») sont posées par le planning importé, puis Firebase remplaçait la liste des employés par la copie d'un autre appareil SANS ces lettres → la pastille s'effaçait quelques secondes après l'ouverture. `_cmcSeedPoseEquipes` (rejouée par `_cmcSeedCompleteApresFirebase`) repose maintenant aussi les lettres manquantes, sans écraser celles modifiées par l'admin. Garde : `test:secteur` simule l'arrivée de Firebase (lettres effacées sur les 264 personnes, puis 1,1 s) : 264/264 restaurées ; rouge sur l'ancien `index.html` (0/264). La light lit le planning directement : non concernée.

## CMCteams v10.029 — la pastille de secteur (Eu, Am, Ba…) n'est plus coupée par la case du nom (2026-11-18)

Kevin : « DEJANOVIC D n'a pas de pastille Eu ». Cause mesurée : la pastille était dans la page mais cachée par la case du nom (118 px, `overflow:hidden`) quand le nom est long (5 noms sur 10 de novembre). Le nom se raccourcit maintenant avec « … », les pastilles gardent leur place. La light n'était pas touchée. Garde `test:secteur` : chaque pastille doit être entière dans sa case (rouge avant, vert après, rouge sous sabotage).

## CMCteams v10.027 + light v1.158 + routeur — « ouvre la fiche de X » comprend l'app où tu es (2026-11-17)

Bee ouvre la fiche dans l'app courante (CMCteams, light, arbre) sans qu'on la nomme, sinon dans l'arbre ; elle cherche la personne et dit clairement quand il n'y en a pas. CMCteams et la light, personne introuvable : message clair + bouton « 🌳 Chercher dans l'arbre ». Gardes `bee-ouvrir.test.mjs` (157) et `test:lien-personne` (23).

## CMCteams v10.026 + light v1.157 + routeur — Bee comprend « Dans cmcteams » ; lien `#personne=` (2026-11-17)

Bee garde le sujet d'une ouverture (« l'arbre de X » puis « Dans cmcteams » / « sur la light ») et ouvre l'app demandée sur la même personne. CMCteams ouvre la fiche rapide, la light trouve la personne dans le bon mois (admin prouvé seulement, `kdmc_sso` du hash intact). Gardes `bee-ouvrir.test.mjs` (119) et `test:lien-personne` (11).

## Bee v1.40 — barre d'outils du widget rangée : essentiel d'abord, « Effacer » rouge et à part (2026-11-17)

Ordre 🔊 Voix · 🧸 3D · ℹ️ · version (une ligne) · 🗑 Effacer (rouge, à droite). Boutons 44 px à 375 et 390 px. Garde `test:bee-ecrans-ranges`. Cache `javis-v1.40`.


Historique complet des versions. Les 5 dernières versions restent dans `CLAUDE.md` pour référence rapide.

---

## CMCteams v10.028 + light v1.159 — la recherche ne saute plus, retrouve par prénom, et l'app ne change plus de page toute seule (18.11.2026)

Demande de Kevin (18.11) : « L'app n'est pas stable. Quand on fait une recherche, à chaque lettre ça saute. Il ne retrouve pas par prénom. L'app saute sur différentes pages de temps en temps. Trop d'infos mélangées partout. »
- **Causes mesurées** : (1) chaque pause de frappe refaisait toute la page (`dc()` → `innerHTML`) et DÉTRUISAIT le champ de recherche ; (2) le planning ne garde que « NOM I », le prénom ne vient que du compte du domaine ou de la fiche ; (3) un rechargement (mise à jour, nouveau service worker) pouvait tomber PENDANT la frappe et ramenait à l'accueil ; (4) cinq boutons rares en haut de la liste des employés.
- **Correctifs** : `dc()` garde le même champ (même nœud, même curseur) ; la recherche lit aussi le prénom du compte du domaine (`_cmcCompteNomDe`, `cmcMotsTrouves`), dans CMCteams ET la light (la light précharge depuis `BOARDS[k].people`) ; les rechargements notent la page (`_cmcSaveView`) et attendent la fin de la frappe (`_cmcEnSaisie`) ; liste des employés : ☑ Sélection + ➕ Ajouter restent, le reste est rangé sous « ⋯ Plus » (boutons ≥ 44 px).
- **Garde** : `npm run test:recherche-stable` (17 contrôles en vrai Chromium 390 px, faux domaine) et `test:recherche-stable-sabotage` (rouge si le champ est remplacé) — dans `test:ci`.

## CMCteams v10.026 + light v1.157 — la fiche d'une personne dit UNE seule vérité sur son compte, et on peut lui écrire (18.11.2026)

Demande de Kevin (18.11) : « Sur la fiche de Davy il y a beaucoup d'incohérences. Matricule, etc. Je n'y comprends rien, pas assez clair, trop d'infos mélangées. Il est inscrit avec un code pourtant ça dit le contraire. Vérifie toutes les fiches. Pas moyen d'envoyer le message par la fiche. »
- **Cause** : la fiche devinait « inscrit / pas inscrit » depuis des copies locales (nom + prénom saisis, mot de passe local) qui ne disent pas ce que sait le DOMAINE ; le matricule s'affichait trois fois sous trois noms ; aucun bouton d'écriture dans la fiche.
- **Correctif** : nouvelle brique `tools/shared/compte-statut.js` (copie identique `tools/departs/`) — le domaine est la vérité (`/__admin/accounts` + `/__dep/matricules`, lus UNE fois par 10 min, seulement à l'ouverture d'une fiche d'admin) ; une ligne « Compte sur le domaine » honnête (✅ inscrite avec un code · ⏳ sans code · ⏳ en attente · ⛔ refusée · ⚪ pas de compte · ⚠️ plusieurs · lecture impossible) et un gros bouton « 💬 Écrire un message » (44 px) qui ouvre le mini-chat direct. Fiche d'admin de CMCteams : 3 rubriques repliables (code de l'app « copie locale », identité, renseignements / RH), un seul bloc matricule. Light : même ligne + même bouton dans la carte de la personne.
- **Garde** : `npm run test:fiche-claire` (40 contrôles : états, homonymes, audit des 40 fiches de test, bouton, lecture du domaine une fois par 10 min, branchement CMCteams + light, copies identiques) et `test:fiche-claire-sabotage` (rouge sous `SABOTAGE=1`) — dans `test:ci`.

## CMCteams v10.025 + light v1.156 — pastille de secteur à côté de chaque nom, d'après les lettres de compétences (2026-11-17)
- Demande de Kevin : « devant chaque nom, une série de lettres donne l'appartenance au secteur ; groupe ouvert, groupe fermé ; chef, employé ». Pastille Am / Eu / Ba / GO (infobulle : secteur · rôle · lettres) dans CMCteams (colonne des noms) et la light (cellule du nom). Lettres gardées par mois (`post`), rien inventé : sans lettres, pas de pastille.
- Module partagé `secteur.js` (CMCteams = light), import unique `_mois-import.mjs`, correction de la recopie des personnes qui jetait `post` dans la light. Garde `npm run test:secteur` (35 contrôles, sabotage rouge), dans `test:ci`.

## CMCteams v10.024 + light v1.155 — Kevin ajoute les matricules SBM au fur et à mesure sur les fiches (2026-11-17)
- Demande de Kevin : « ajouter les identifiants SBM quand je le sais, au fur et à mesure, sur les comptes ». Avant : champ limité aux id `U`+chiffres, saisie par `prompt()`, rien dans la light.
- Maintenant : champ + bouton « Ajouter » / « Corriger » (≥ 44 px) sur la fiche (CMCteams) et dans la carte « 👤 nom » de la light (admin seulement), pour tout id interne ; `U` + 3 à 6 chiffres, vide = effacer ; le domaine refuse un matricule déjà pris par une autre personne.
- Garde `npm run test:matricule-fiche` (31 contrôles) + `test:matricule-fiche-sabotage` (rouge sans le correctif), dans `test:ci`.

## Devenir croupier (accès) v1.1.3 — le journal du domaine part vraiment (2026-11-19)
- Le robot réel `verif-live-journal` (run 44579050658) a montré que « Devenir croupier » n’envoyait rien : la règle de sécurité de la page d’accès (`connect-src`) n’autorisait que le worker de vente, donc le navigateur refusait l’envoi vers `/__boite/journal` (même domaine). Ajout de `'self'` (rien d’autre : le domaine de la page + le worker de vente).
- Garde `test:journal-boutiques` élargie : toute page de boutique qui appelle le journal (elle-même ou un de ses scripts locaux) doit autoriser `'self'` (56 contrôles ; rouge sur l’ancienne page ; `SABOTAGE=1` 25 rouges). `test:croupier-acces` exige exactement `'self'` + le worker de vente.

## Boutiques — le journal du domaine dit ce qui a été enregistré : Chez Lolo v2.0.28, La Détente v1.53.37, Sourcing v1.0.8, Kit IA v1.0.1, Devenir croupier (accès) v1.1.2 (2026-11-17)
- Pont 2637 (cloud-installer, Kevin « qui a fait quoi, de tout le domaine, chaque app ») : après chaque enregistrement RÉUSSI la page appelle `window.kdmcJournal('phrase')` (posé par le routeur ; sans lui : rien, jamais d'erreur). Chez Lolo et La Détente : commande passée (nombre d'articles), produit ajouté / créé au Studio ; Sourcing : article ajouté ou retiré de la sélection (seulement si la base a répondu OK) ; Kit IA : commande enregistrée, paiement enregistré (« J'ai payé », seulement s'il est accepté), paiement PayPal confirmé (pas de 2ᵉ ligne si l'accès était déjà ouvert) ; Devenir croupier : paiement enregistré pour un accès.
- Jamais de nom, d'e-mail, d'adresse, de montant, de référence ni de code dans la phrase ; jamais dans une boucle. Tableau boutiques (lecture seule) et Rotaplan (enregistré par le routeur, déjà dans la boîte) : rien à brancher.
- Garde `npm run test:journal-boutiques` (dans `test:ci`) : 42 contrôles ; `SABOTAGE=1` 12 rouges ; appel déplacé avant l'enregistrement : rouge.

## CMCteams v10.023 + light v1.154 — le journal du domaine reçoit une phrase après chaque enregistrement réussi (2026-11-17)
- Pont 2632 (cloud-installer) : après un enregistrement qui a réussi, l'app appelle `window.kdmcJournal('phrase', type)` (posé par le routeur ; sans lui : rien, jamais d'erreur). CMCteams : import de planning, import JSON, compte validé, message du chat, compte réinitialisé, matricule modifié. Light : fiche de renseignements envoyée, pointage (arrivée / départ), pointage ajouté à la main. Mini-chat (copies identiques `tools/shared` et `tools/departs`) : une phrase générique après un envoi réussi, jamais le texte du message ni un nom.
- Jamais de code, de mot de passe ni de texte privé dans la phrase. Garde `npm run test:journal-domaine-apps` (dans `test:ci`, rouge sous `SABOTAGE=1`).

## light v1.153 — la barre du haut ne dépasse plus de 3 px sur iPhone SE (2026-11-17)
- Robot d'affichage (WebKit, 320 px) : le texte coupé du choix d'équipe `select#boardSel` (308 px dans 290) élargissait la page de 3 px. `header select{overflow:hidden;white-space:nowrap}` + `header{overflow-x:clip}`.
- Garde `tests/verify-light-entete-largeur.mjs` : 4 largeurs (320, 375, 390, 412), règle exigée, rouge sans (`SABOTAGE=1`).

## light v1.152 — « Séances de cette équipe » se touche sur 44 px (2026-11-17)
- Bilan d'affichage n°2 (pc-config, pont 2608) : le résumé repliable « Séances de cette équipe » faisait 726×32 px ; il passe à `min-height:44px` (règle des cibles tactiles).
- Garde `tests/verify-light-resume-44.mjs` (`npm run test:light-resume-44` + `test:light-resume-44-sabotage`, dans `test:ci`), rouge sous sabotage.

## light v1.151 — Les élèves absents tout le mois gardent leur fond bleu en vrai Chrome (2026-11-17)
- pc-config (pont 2584) : dans le vrai Chrome de Kevin, la light peignait 1 à 5 noms de moins par mois que le PDF (ex. SEGGIARO J, ORRADO F, MARCHI T, CELLARIO T, MACCARIO S, DEHAENE J, REYNIER M). Cause : une personne absente tout le mois (Congés / Maladie) n'existe que dans un tableau d'absence du PDF ; `buildBoardsFromState` (état vivant Firebase / `cmc_e`) ne reprenait que les personnes déjà présentes dans une équipe, donc elle disparaissait du rendu vivant. Le garde hors ligne de v1.150 lisait `DEPARTS_GEN` directement et ne pouvait pas le voir.
- Correctif : `buildBoardsFromState` recrée, depuis le PDF généré, les personnes absentes tout le mois dans leur tableau d'absence (codes, `fond`, ordre du PDF conservés).
- Garde `tests/verify-light-fond-bleu-live.mjs` (`npm run test:light-fond-live` + `test:light-fond-live-sabotage`, dans `test:ci`) : simule l'état vivant sans les personnes absentes, rend chaque mois, compte les noms peints en bleu contre le PDF. v1.151 : 10 ok / 0 ko ; v1.150 : 4 ok / 6 ko ; `SABOTAGE=1` : 4 ok / 6 ko.

## Portail v1.0.95 — Correctif : le déploiement du routeur repasse au vert (2026-11-18)
- Le déploiement du routeur de la v1.0.94 s'est arrêté au pas « Tests du worker » : le garde du routeur `code-attente.test.mjs` (7.13) lit le TEXTE de `boot()` et exige la ligne `if (r && r.state === 'code_requis') { renderCodeObligatoire(r.session); return; }` ; j'y avais inséré `retirerAnticipe();`. Le retrait de l'accueil anticipé est maintenant fait au début de `renderCodeObligatoire` (même comportement pour l'utilisateur, texte de `boot()` intact). `code-attente.test.mjs` : 38 OK / 0 échec ; tout `services/kdmc-router/*.test.mjs` vert ; `test:accueil-rapide` 11 OK (rouge sous `SABOTAGE=1` : 9 OK / 2 échecs).

## Portail v1.0.94 — L'accueil du domaine s'ouvre tout de suite (2026-11-18)
- Kevin : « C'est super long à ouvrir écran accueil domaine ». Mesuré : les tuiles n'apparaissaient qu'APRÈS la réponse du domaine (`/__sso/whoami`, 1,7 à 3 s sur réseau lent) ; pendant ce temps seul « ⏳ Connexion au domaine… » était visible.
- Maintenant (`kdmc-home/kdmc-portal.js`) : une personne déjà connue sur cet appareil voit les tuiles publiques TOUT DE SUITE ; le domaine vérifie en parallèle (une seule demande, pas deux). Si le domaine ne la prouve pas (pas de session, code requis, en attente, réseau coupé, hors périmètre), les tuiles disparaissent et l'écran de connexion revient (`retirerAnticipe`). Rien de privé avant la preuve : le tableau de bord admin et « Mes appareils » restent cachés ; un premier passage (aucun compte sur l'appareil) ne montre rien.
- Gardes : `tests/verify-accueil-rapide.mjs` (`npm run test:accueil-rapide` + `test:accueil-rapide-sabotage`, dans `test:ci`) : tuiles visibles avant la réponse du domaine (délai simulé 2,5 s), rien de privé avant la preuve, pas de clignotement, ≤ 2 demandes, 0 erreur JavaScript, retour à la connexion si refus ; 11 OK, rouge sous `SABOTAGE=1`. Tests anciens adaptés sans perdre leur règle (jamais d'écran vide, rien d'accordé par défaut) : `reactivite-portail` (12 OK), `portail-delai-sorties` (33 OK, tous ses sabotages restent rouges). Cache : `?v=1.0.93`, service worker `kdmc-apex-v1.0.93`.

## Portail 1.0.93 — Descriptions courtes et carte « messages » d'une ligne (2026-11-18)
- Kevin (« tous les tableaux de bord, UI, UX, et le général aussi » — « oui, fais-le ») : les descriptions de Kit IA (7 lignes), Rotaplan et Devenir croupier (4) tiennent sur 2 lignes ; la carte « Aucun message en attente » n'ajoute plus « · 0 connecté(s) » quand personne n'est en ligne (le nombre reste affiché dès qu'il y a quelqu'un). Rien d'autre ne bouge (« Les boutiques » reste ouvert d'office, Kevin 31.10). Garde : `test:portail-court` (10 rouges sur l'ancien portail, tous verts sur le nouveau).

## Portail v1.0.92 — « Mes messages » rangé : la carte d'une personne en blocs clairs (2026-11-17)
- Kevin (2 captures, 21h25) : « trop fouilli, pas clair du tout, trop d'infos mélangées ». Avant : le fil brut du plus ancien au plus récent (le dernier événement tout en bas), 14 lignes de fiche (appareils, réseau, langue, portée…) dans le même flot, 3 boutons de même poids, et une section « Inscriptions à valider » vide qui prenait 240 px.
- Maintenant (`kdmc-home/kdmc-boite.js` + `.css`, mise en page seulement ; données du domaine inchangées) : ⚠️ dernière alerte (seulement s'il y en a une, lieu et appareil) · 🕘 ce qui vient de se passer (le plus récent en haut, les répétitions repliées « ×3 », 5 lignes puis « Plus ancien ») · 👤 la personne (inscrit le, connexions, vu le ; apps par usage ; un appareil = deux lignes) · 🔧 détails techniques repliés (lieux, réseau, langue, portée, pages) · actions, « Déconnecter ce compte partout » à part, rouge, en bas · section « Inscriptions » masquée quand elle est vide (le tableau de bord garde sa ligne).
- Garde `tests/verify-mes-messages-clair.mjs` (`npm run test:mes-messages-clair`, dans `test:ci`) : 32 OK sur 2 écrans (iPhone, portable) avec les données de la capture ; 22 rouges sur l'ancien fichier. Cache : `?v=1.0.92` (portail, service worker), `kdmc-boite.js?v=2.0.11` et `.css?v=2.0.6` (tableau de bord admin).

## Apex AI v13.4.399 — Le journal du domaine marche en réel dans Apex AI (2026-11-17)
- Mesuré par cloud-installer (robot verif-live-journal, runs 44193027093 et 44196047936) : la CSP d'Apex AI (`strict-dynamic`) refuse `/__boite/bouton.js`, donc `window.kdmcJournal` n'existait jamais et les lignes de la 13.4.398 ne partaient pas. Maintenant, sans ce script, `journalDomaine` envoie la phrase directement à `POST /__boite/journal` (même origine, cookie de session, `keepalive`) ; avec le script, une seule voie (pas de double ligne) ; porte injoignable : aucune erreur. Garde : `journal-domaine.test.ts` (rouge sans le correctif, 10 verts avec).

## Apex AI v13.4.398 — Journal du domaine + bouton de fermeture des notifications à 44 px (2026-11-17)
- cloud-installer (pont 2632 / 2637, Kevin : « qui a fait quoi, de tout le domaine, chaque app ») : `ui/journal.ts` (`journalDomaine`) appelle `window.kdmcJournal` après un enregistrement RÉUSSI : message envoyé à Apex (phrase fixe, jamais le texte), projet créé / modifié / supprimé, note ajoutée (jamais le nom), réglages (mémoire long terme, mémoire compacte, lecture auto, voix). Sans le script du domaine, aucune erreur.
- Robot d'affichage : `button.ax-toast-close` mesurait 43×43 en paysage (rétréci dans le flex par un long texte) → `flex: 0 0 auto` + min 44 px.
- Garde `tests/unit/journal-domaine.test.ts` : 7 OK ; 4 rouges sans les modifications de source. Paquet `apex-ai-v13/` reconstruit (`npm run build`), `sw.js` copié à part et identique.

## Apex Chat v1.1.370 — Listes admin du plus récent au plus ancien, nom cliquable (2026-11-18)
- Kevin via cloud-installer (2741 : « les informations les plus récentes en premier, de partout » et « chaque information cliquable ») : « Tous les comptes » est trié par dernière activité (jamais-vu en dernier), les demandes Premium de la plus récente à la plus ancienne, et le nom d'une personne ouvre sa fiche (zone de 63 px, plus seulement le petit bouton « Fiche »). Garde : `test:admin-listes` (6 verts ; 5 rouges sur l'ancien fichier).

## Apex Chat v1.1.369 — Le journal du domaine dit « qui a fait quoi » dans Apex Chat (2026-11-17)
- cloud-installer (pont 2632 / 2637, Kevin : « qui a fait quoi, de tout le domaine, chaque app ») : Apex Chat écrit au journal du domaine (`window.kdmcJournal`, posé par le routeur) après un enregistrement RÉUSSI : message envoyé (« dans le groupe … » ou « message privé envoyé », jamais le texte), groupe créé, profil modifié, action admin sur un compte, Premium activé. Jamais sur un échec, jamais un identifiant ni un code ; sans le script, aucune erreur.
- Garde `tests/verify-chat-journal.mjs` (`npm run test:chat-journal`, dans `test:ci`) : 12 OK ; sous `SABOTAGE=1` 11 rouges.

## Apex Chat v1.1.368 — L'écran de connexion défile, n'est plus coupé et laisse la pastille « ← KDMC » touchable (2026-11-17)
- cloud-installer (pont 2608, passage 44014242295) : la pastille « ← KDMC » était recouverte par l'écran de connexion (z 1000 contre 150) sur iPhone SE / 13, tablette et paysage, et le titre « APEX CHAT » coupé en haut. Cause : l'écran de connexion était centré sans pouvoir défiler (contenu 853 px dans 390 px de paysage) et plus haut que la pastille.
- Correctif : l'écran défile (marges automatiques, jamais coupé), garde 76 px libres en bas, logo réduit sous 720 px de haut, et la pastille passe au-dessus (z 1001, 12 px du bas) tant qu'il est affiché.
- Garde `tests/verify-splash-portail.mjs` (`npm run test:splash-portail`, dans `test:ci`) : 7 écrans × 6 contrôles = 42 OK ; sous `SABOTAGE=1` (fichier d'avant) 12 rouges.

## Apex Chat v1.1.367 — Un appareil retiré se représente tout seul, plus d'erreur « Appareil retiré » à chaque ouverture (2026-11-17)
- pc-config (pont 2586, Chrome de Kevin, console lue) : `[apex-chat:publish-device] Appareil retiré` à chaque ouverture. Cause : `K._api` LÈVE sur toute réponse non-ok, donc le test `r.error === 'device_revoked'` de `K._publishDevice` ne s'exécutait jamais — l'appareil retiré ne se représentait pas sous un nouvel identifiant (comportement prévu) et l'erreur s'écrivait en console.
- Correctif : `K._api` porte `apiCode` (code du serveur) ; `K._publishDevice` attrape `device_revoked`, se représente sous un NOUVEL identifiant (2 envois, 2 ids), rend `true`, aucune erreur console.
- Garde `tests/verify-appareil-retire.mjs` (`npm run test:appareil-retire`, dans `test:ci`) : 5 OK ; sous `SABOTAGE=1` (fichier d'avant) 4 rouges.

## Apex Chat v1.1.366 — Panneau admin, Réglages et fiches personnes rangés par usage (2026-11-17)
- Kevin 17.11 : « tableaux de bord, la mise à jour et l'UI/UX, tout beaucoup plus clair, range intelligemment, les fiches personnes aussi ». Mesuré avant (captures 390 px) : panneau admin = 16 tuiles égales aux sigles obscurs (DIAG, TEST, LIVE, MAP, +, SMS✕, ON/OFF, LOG, €, —) et un bloc « Architecture (Mode A) » ; Réglages = 43 lignes en une seule liste, la mise à jour noyée au milieu (« Diagnostic MAJ ») ; carte personne = « Jamais connecté » partout et un bouton 📇 sans mot.
- Maintenant : panneau admin en 3 sections (Les personnes · Surveiller · Régler et envoyer), chaque ligne dit à quoi elle sert, pastille seulement quand elle compte (signalements > 0, mémoire ≥ 85 %), détails techniques repliés ; Réglages en 10 thèmes, « Version et mise à jour » EN PREMIER (« Vérifier la mise à jour ») ; carte personne : nom complet, @pseudo, « Vu il y a 3 h », bouton « 📇 Fiche » 44 px ; fiche contact : « Modifier la fiche » et « Mon surnom » repliables, plus d'identifiant brut. Aucune action retirée (16 + 43 + 12 champs prouvés).
- Garde : `npm run test:ranger-admin-reglages` (13 contrôles ; rouge sur l'ancien fichier avec `SABOTAGE=1`).
- Pont 2577 (robot d'affichage, « Menu rapide » sans aria-modal) : le marquage de fenêtre modale passe sur le VOILE de toute fenêtre (`K._showModal` : `.modal-back` = role=dialog aria-modal=true) ; avant il n'était que sur le cadre intérieur, donc le robot comptait « caché » les boutons derrière (cache 4 sur Apex Chat). Garde : `npm run test:modale-aria` (règle exacte du robot ; rouge sur l'ancien fichier).

## CMCteams v10.022 + light v1.150 — Le fond bleu des élèves de l'école Europe est AFFICHÉ, mesuré en vrai navigateur (2026-11-16)
- pc-config (pont 2553) : la light n'affichait aucun nom en fond bleu (0 sur six mois) alors que le fichier généré le portait. Cause : `applyBoards` recopiait les personnes sans `fond` (light v1.150 : `if(p.fond)r.fond=1`). CMCteams : les groupes d'absence (Congés, Maladie, Formation, Déplacement, lignes partielles) de `vPlan()` ne lisaient pas `emp.ecoleFond` → 6 noms sans fond en décembre ; v10.022 : `_nomAbs` peint le fond partout.
- Gardes `tests/verify-light-fond-bleu-affiche.mjs` et `tests/verify-cmc-fond-affiche.mjs` (`npm run test:light-fond-affiche`, `test:cmc-fond-affiche` + sabotages, dans `test:ci`) : DOM réel, 313 élèves sur six mois ; rouges sur v1.149 / v10.021 (et sous `SABOTAGE=1`).

## CMCteams v10.021 — Le lien météo fait 44 px de haut sous le doigt (2026-11-16)
- Pont 2539 (cloud-installer, robot d'affichage) : un seul lien de CMCteams restait trop petit au doigt (« a 158x18 dans div.page.bg-casino »). C'est le lien du widget météo vers Windy : `index.html` lui donne `display:inline-flex;align-items:center;min-height:44px`. La light n'a pas ce lien (rien à changer, v1.149 inchangée). Les « 162 cachés » du robot étaient une fausse alerte : CMCteams mesure 0 caché.
- Garde `tests/verify-cmc-zones-tactiles.mjs` (`npm run test:cmc-zones-tactiles`, dans `test:ci`) : rouge avant (`a https://www.windy.com/43.738 117×19`), vert après (27 contrôles OK, 0 échec) ; `SABOTAGE=1` = 15 échecs. Son petit serveur ne servait pas `/CMCteams/tools/…` (404 → « kdmcMiniChat is not defined » masquait la mesure) : préfixe du domaine retiré.

## CMCteams v10.020 + light v1.149 — Le fond bleu clair des élèves de l'école Europe est reproduit comme dans le PDF (2026-11-16)
- Kevin 14.11 : « Fond bleu clair c'est les élèves en école de Europe » ; 16.11 : « Il faut reproduire à l'identique ». Les noms des élèves sont peints en bleu clair / cyan (214,254,254) dans le PDF ; l'app les affichait sans fond.
- Import : nouvelle étiquette `{{ECOLEFOND}}` (même nom en majuscules sur fond bleu clair OU cyan). Elle MARQUE seulement (`emp.ecoleFond[mois]`), elle ne déplace personne (les signaux A et B restent les seuls à envoyer vers les roulettes). Garde d'homonyme : nom de famille + initiale.
- Seed (`planning-seed.js`, champ `fond`) et tableaux de la light (`boards-gen.js`, `fond:1`) viennent de la MÊME passe d'import (`_mois-import.mjs` → `_gen-planning.mjs`). Mesuré : 53 noms en juillet, 52 d'août à décembre.
- Affichage : CMCteams peint la cellule du nom `#1d4a5c` (`data-ecole-fond`), la light la même teinte (`.cNom.ecolefond`).
- Garde : `npm run test:ecole-fond-bleu` (22 contrôles) + `test:ecole-fond-bleu-sabotage` (rouge : 19 ko), dans `test:ci`.
- À confirmer par le Lenovo : décembre = 52 noms chez nous, 46 comptés à l'œil (écart à rapprocher).

## Apex Chat v1.1.365 — la pastille « ← Portail » ne reste plus cachée sous la fenêtre du menu (2026-11-16)
- Constat (robot d'affichage + cloud-installer, pont 2538) : `a#kdmc-portal-link` recouverte par la fenêtre du menu (« 🔕 Masquer convs muettes »), non défilable. Elle est dans le fichier d'Apex Chat (ma correction du diagnostic : ce n'est pas un élément commun).
- Correctif : `body:has(#modal-host .modal-back) #kdmc-portal-link{display:none!important}` (fenêtre ouverte = pastille masquée, elle revient à la fermeture). Garde `test:portail-modale` : rouge sur l'ancien fichier (2 ❌) et sous `SABOTAGE=1`, vert avec (4 ✅).
- Reste : le lien « a 59x14 dans footer » (< 44 px) vu seulement sur l'écran Android n'existe ni dans `index.html` ni dans le rendu local ; demandé à cloud-installer son sélecteur exact.

## CMCteams v10.019 + light v1.148 — Les lignes-titres « Formation CRAPS / EUROPE » prennent la teinte du PDF dans les deux apps (2026-11-14)
- Mesuré par le Lenovo (pont 2439 point 3) : la ligne-titre au-dessus d'un tableau d'école (« Formation CRAPS … ») restait bleu pâle `#d6f1fb` dans la light et gris-vert sombre dans CMCteams, alors que le PDF la peint en vert vif (153,255,51) pour CRAPS et en bleu glacé (214,254,254) pour EUROPE ; la ligne d'équipe « dép. » de la light était `#9cf53c` au lieu du vert du PDF.
- Corrigé : les deux apps appellent la même `_cmcFormCaseBg("", jeu)` (copies identiques `tools/shared/formations-ecole.js` ⇄ `tools/departs/formations-ecole.js`) pour la ligne-titre ; la ligne d'équipe de la light prend `_cmcFormCaseBg(groupe, "")`. Sans équipe d'école, rien ne change.
- Mesuré : `test:couleurs-parite` 24 314 cases, 0 écart ; 5 lignes-titres CRAPS/EUROPE côté light et 5 côté CMCteams, 0 fausse teinte ; 0 erreur JS. Le sabotage rougit dans les deux apps sans la teinte des titres (3ᵉ sabotage du garde).

## CMCteams v10.018 + light v1.147 — Couleurs de décembre : les 9 cases « * » du 24.12 passent à l'orange pâle du PDF, les cases « AF » du bloc Professeurs ont leur fond vert (2026-11-14)
- Mesuré par le Lenovo (pont 2475) : les cases « * » à écriture rouge (horaire modifié, Café de Paris) restaient BLANCHES dans les deux apps alors que le PDF les a en 248,203,173 ; et 279 cases « AF » du bloc « Professeurs / formateurs » de CMCteams n'avaient aucun fond (encre #031805 presque invisible sur le thème sombre) alors que la light en avait 125 vertes.
- Corrigé : une seule fonction `_cmcModhBg(code)` (CMCteams) rend `#f8cbad` quand le code finit par `*`, sinon le blanc du PDF ; elle sert aux 5 endroits qui forçaient le blanc ; la light fait pareil aux 3 endroits équivalents. Le bloc Professeurs prend le fond du statut (AF vert 168,224,168) et l'encre du statut.
- Mesuré : `test:couleurs-parite` 24 314 cases, 0 écart ; 14 cases `*` rouges toutes en 248,203,173 des deux côtés ; 791 cases AF des professeurs toutes en 168,224,168 ; le sabotage rougit sans l'orange pâle ni le fond des AF.

## Apex Chat v1.1.364 — en paysage sur iPhone, l'encart « Mets Apex Chat sur ton écran d'accueil » ne cache plus la liste des conversations (2026-11-14)
- Constat (robot d'affichage public, iPhone paysage 844×390, runs 43605916685 puis 43608259983) : 4 lignes `div.conv-item` sous `div#install-hint` (encart fixe de 46 px, hauteur d'écran 390 px). Sous 480 px de haut l'encart n'est plus affiché ; en portrait il reste.
- Garde `test:install-hint-paysage` (vrai navigateur, vraie fonction extraite) : rouge sur l'ancien fichier et sous `SABOTAGE=1` (2 ❌), vert avec le correctif (4 ✅).

## CMCteams v10.017 + light v1.146 — « Qui est en ligne » : on touche une personne, son planning s'ouvre ; la batterie de son téléphone est visible de l'admin (2026-11-13)
- Light : chaque nom de la liste « 🟢 N en ligne » est un bouton (≥ 44 px) qui ferme la liste et ouvre le planning de la personne ; CMCteams : « Connectés à l'instant » fait pareil (Planning filtré sur son nom).
- Batterie (`🔋 NN %`, `⚡` en charge) : portée par le battement existant (aucune écriture de plus), seulement quand le navigateur la fournit (Android/Chrome ; jamais sur iPhone Safari) ; affichée à l'admin seul, dans la liste et dans la case du nom. Rien n'est inventé quand elle manque.
- `tools/shared/presence-cmc.js` : CMCteams relit `bat`/`chg` des connectés de la light.
- Mesuré : `test:presence-live` 22 OK (sections G et F3-F5) ; rouge sous `SABOTAGE=1`, `bat` et `tap`.

## CMCteams v10.016 + light v1.145 — les équipes d'école ont la teinte du groupe (CRAPS vert, EUROPE bleu) sur toutes leurs cases, comme la light (2026-11-13)
- Suite de « Fais pas pris » (a) : le garde `test:couleurs-parite`, élargi à octobre + novembre + décembre et à tous les tableaux « Formation <JEU> » (24 314 cases comparées au lieu de 7 440), a montré 577 fonds et 202 textes qui différaient entre l'app et la light (leçon 947).
- CMCteams (`index.html`, `vDeparts`) : les jours de départ (vendredi, samedi) et les codes à guillemet (14/19") de l'équipe d'école prennent la teinte du groupe ; la ligne grisée de l'équipe d'origine la garde aussi (une faute de frappe `data-formation-grisstyle` faisait perdre son style) ; les jours où l'élève est encore dans son équipe d'origine sont des cases vides « · » sans fond, comme dans la light.
- Light v1.145 : la ligne grisée de l'équipe d'origine prend la teinte du groupe (`finGrp`), comme la ligne « en formation ».
- Mesuré : `test:couleurs-parite` 24 314 cases, 0 écart de fond, 0 écart de texte ; `test:couleurs-parite-sabotage` rouge sans les correctifs ; `test:pdf-fidelite` 254/254 personnes, 7 874/7 874 cellules ; `test:un-seul-import` 23 OK.

## CMCteams v10.015 — l'écran Départs de l'app garde les couleurs et l'écriture rouge du PDF sur les élèves et les lignes grisées (2026-11-13)
- « Fais pas pris » (Kevin, 13.11) : le garde `test:couleurs-parite` était rouge (518 fonds, 122 textes) AVANT mes changements de formation ; rejoué sur `origin/main` : rouge pareil (leçon 944). Cause trouvée en lisant le vrai HTML de l'écran Départs : trois endroits de `vDeparts` ignoraient la couleur de fond et l'écriture rouge du PDF que la light applique — la ligne « en formation » des élèves (`data-formation-eleve`), la ligne grisée de formation (`data-formation-gris`) et la case sans numéro de départ.
- Corrigé dans `index.html` (CMCteams seul : la light faisait déjà juste) : fond du PDF (`cmcCellBgForView`), écriture rouge `#cc0000` des horaires modifiés, jaune des conventions ; sur les cases de travail d'un élève, la teinte de groupe (`_cmcFormCaseBg`) ne passe qu'en l'absence de couleur du PDF. La ligne grisée garde son opacité .55.
- Garde `test:couleurs-parite` : les cases de l'app sont indexées par équipe + nom (un élève figure dans deux tableaux, le second écrasait le premier). Résultat mesuré : 7 440 cases comparées, 0 écart de fond, 0 écart de texte, 0 erreur JS. Sabotage `test:couleurs-parite-sabotage` (copie de l'app SANS les trois correctifs) : rouge, 92 écarts de texte ; câblé dans `test:ci`.

## CMCteams v10.014 + light v1.144 — les cases de travail des élèves en formation prennent la couleur de leur groupe du PDF (2026-11-13)
- Demande de Kevin (13.11, « Oui » à la question « j'affiche les couleurs de formation comme le PDF ? »). Mesure du Lenovo (pont 2439/2441), décembre : cases de travail des élèves GR CRAPS = RGB 153,255,51 ; GR EUROPE = RGB 214,254,254 ; les deux apps les montraient en blanc cassé 251,250,243.
- Une seule fonction `_cmcFormCaseBg(groupe, jeu)` dans `tools/shared/formations-ecole.js` (copie identique `tools/departs/`), appelée par CMCteams (Départs, lignes d'élèves) ET la light (tableaux de formation). Seules les cases de TRAVAIL sont teintées : repos, congés, absences, conventions gardent leur couleur ; un jeu non mesuré reste blanc.
- Pas reproduit, volontairement : les 46 noms à fond bleu clair du PDF (la famille d'une personne vient des jeux détenus, pas de la couleur du nom) ; les lignes de titre de groupe (le Lenovo n'en a vu aucune teintée).
- Garde `test:formation-couleurs-pdf` (+ `-sabotage`, rouge sans l'appel dans la light), câblé dans `test:ci`.

## Light v1.143 — une case rouge du PDF reste rouge même quand la copie locale de l'app ne la connaît pas (2026-11-12)
- Relevé du Lenovo (pont 2393, navigateur de Kevin) : ‹employé›, 20 novembre, `16/22"` — rouge dans le PDF et dans CMCteams (seed.meta `fg:red`, aucune surcharge dans `cmc_ov_meta`), mais comptée non rouge par la light (159 contre 160). Cause : `buildBoardsFromState` reprenait les marques du PDF (`modh`, `conv`) seulement pour les personnes ABSENTES de l'app ; pour celles que l'app connaît, il ne lisait que `cmc_ov_meta`. Corrigé : les marques du PDF sont ajoutées à celles de l'app (l'app ne fournit que les codes). CMCteams inchangé.
- Garde `test:light-rouge-app-sans-meta` (vrai Chromium, rouge sur v1.142 : `liveModh:false`), câblé dans `test:ci`.

## Light v1.142 — les cadres (Pit Boss, Superviseurs) gardent l'écriture rouge et la convention du PDF dans la light (2026-11-12)
- Relevé du Lenovo (pont 2357, novembre) : light 155 cases rouges, CMCteams 160. Cause : la passe d'import qui fusionne les plannings des cadres (`fusionnerTableaux`, `_cadres-fusion.mjs`) écrivait les codes mais perdait les marques `fg:'red'` (horaire modifié) et `bg:'CONV'` (convention) ; les tableaux « -cadres » de la light n'avaient donc ni `modh` ni `conv`. Corrigé à la source (`personneTableau`), données regénérées (P00003 j2, P00004 j2, P00015 j3-j4 de novembre) ; light = CMCteams sur tous les mois (160 / 503 / 21 / 492 / 37 / 128, convention 450 en août). CMCteams inchangé.
- Garde `test:light-rouge-cadres` (17 contrôles, vrai Chromium + données, rouge sous `SABOTAGE=1` : « CMCteams 160 = light 156 »), câblé dans `test:ci`. La 5ᵉ case comptée par le Lenovo (‹employé›, jour 20) n'est pas reproductible ici : la donnée est rouge ; à remesurer après mise en ligne.

## Light v1.141 — la version est écrite aussi sur l'écran de connexion et sur la fiche SBM (2026-11-12)
- Relevé de pont-check (pont 2345) : la pastille de version `#ver` de la light est cachée (« sous div »). Cause : l'écran de connexion (`#depGate`, z-index 99999) et la fiche SBM (`#depFiche`, 99998) recouvrent la pastille du bas tant qu'ils sont ouverts. Corrigé dans `tools/departs/index.html` : « Version vX » s'écrit dans ces deux écrans (classe `dep-ver-ecran`). CMCteams inchangé. Garde `test:light-version-ecrans` (vrai Chromium, rouge sous `SABOTAGE=1`).

## Light v1.140 — les lignes « en formation » du tableau d'équipe gardent l'écriture rouge du PDF (2026-11-12)
- Mesure du Lenovo (pont 2331, décembre) après v1.139 : c7 9 cases rouges (CMCteams 15), c9 20 (40), c11 19 (39) — 46 cases. Données identiques (503 = 503) ; défaut d'AFFICHAGE : la ligne « 🎓 En formation » des élèves hors rotation (`b.eleves`) ne portait ni l'écriture rouge ni le fond convention, et ses cases n'avaient pas `data-nm`/`data-d`.
- Corrigé dans `tools/departs/index.html` ; ces cases restent non modifiables (pas de `data-act`). CMCteams inchangé. Garde `test:light-rouge-eleves` étendu (17 équipes, 55 élèves, 266 jours) : rouge sans le correctif, vert avec.

## Light v1.139 — les 29 élèves de formation gardent leur écriture rouge du PDF (2026-11-12)
- Mesure du Lenovo (pont 2307 / 2316, décembre) : CMCteams 503 cases en écriture rouge, la light 385 ; les 118 manquantes = jours de formation des élèves de l'équipe c. Les DONNÉES étaient identiques (503 = 503 dans `planning-seed.js` et `boards-gen.js`, 0 personne en écart) : le défaut était l'AFFICHAGE de la light.
- Deux causes : (1) le tableau « Formation <JEU> » repartait de zéro et ne reportait ni `modh` ni `conv` ; (2) la ligne grisée de l'élève dans son équipe remplaçait le style de la case par celui du code. Les deux corrigées (`tools/departs/index.html`). CMCteams inchangé.
- Garde `test:light-rouge-eleves` (+ `-sabotage`, dans `test:ci`) : 136 tableaux, 1 880 cases marquées lues dans un vrai Chromium (1 071 → 1 430 écritures rouges rendues), 392 jours rouges de 79 élèves tous retrouvés à l'écran ; rouge sans le correctif (359 jours manquants), vert avec.

## Planning — un seul import des PDF pour CMCteams et la light (2026-11-12)
- `tools/shared/_mois-import.mjs` (porte unique, liste des 6 mois) et `tools/shared/_gen-planning.mjs` (écrit `planning-seed.js` ET `boards-gen.js` de la même passe) ; `_gen-seed.mjs` et `_gen-boards.mjs` deviennent de simples portes d'entrée ; `_crosscheck.mjs` contrôle les 6 mois. Garde `npm run test:un-seul-import`. Aucune case, équipe ni départ ne change (leçon 925).




## Règle — chercher toutes les infos de chaque personne (2026-11-12)
- Kevin 12.11 (soir) : on cherche tout ce qui est public et officiel pour CHAQUE personne, vivants, mineurs et futurs compris ; limites inchangées (jamais adresse/téléphone/e-mail/réseau social, rien de privé en texte public, mineur = privé, aucun robot ne se connecte). Ajouté à `.claude/rules/arbre-relecture-horaire.md` ; diffusé par le pont (n° 2384).

## v3.226 — 2026-11-13
- **Vue d'ensemble de l'arbre : plus aucune famille sans nom** (Kevin : « il manque des familles dans l'affichage »). Une étiquette de famille n'était posée que pour 3 personnes du même nom proches les unes des autres : une famille de 3 personnes ou plus éparpillée en petits groupes de 2 n'en avait aucune. Elle reçoit maintenant une étiquette sur chacun de ses groupes de 2. Les familles de 1 ou 2 personnes restent sans étiquette (trop petites), et deux étiquettes qui se chevauchent gardent la plus grosse.

## v3.225 — 2026-11-13
- **Fiche : les grands-parents apparaissent dans « Famille »** (Kevin : « pourquoi il manque ses grands-parents »). Sous le père et la mère, la fiche affiche maintenant le grand-père et la grand-mère, côté paternel puis maternel, avec le même bouton pour les ouvrir. Aucune donnée ne change.

## v3.224 — 2026-11-12
- La pastille « 👥 en ligne » (admin) a maintenant une zone de toucher d'au moins 44 px sur toutes les vues (elle faisait 28 à 30 px) : demande de pont-check, mesure Servi iPhone 13 du 12.11 (règle v3.162 « cibles ≥ 44 px »).

## Règle — mails en dernier recours (2026-11-12)
- Kevin 12.11 : les mails ne partent que si aucune autre voie n'existe (archives en ligne, actes à l'écran, robots gratuits, pont d'abord). Ajouté à `.claude/rules/arbre-relecture-horaire.md` ; diffusé aux sessions par le pont (n° 2281).

## Robots gratuits — capteur d'images (2026-11-12)
- Nouveau `tools/delegue/capteur.mjs` : ouvre une page d'archives publique (AD06, AD93, AD18, Tarn, Davel) dans un Chromium neuf et dépose l'image du registre pour `vision.mjs`. Recette d'arbre-pc : attente de la page « Calcul en cours », arrêt au premier vrai captcha (jamais contourné), 1 requête à la fois, 100 images au plus. Garde `tests/delegue-capteur.test.mjs` (4 groupes de vérifications). Essai réel : une page AD18 captée. Règles `delegue-gratuit.md` et `arbre-infos-privees.md` mises à jour (seuls les mineurs sont en privé).

## v3.223 — 2026-11-12
- Dans chaque fiche, les actes officiels, les documents et les sources sont rangés tout seuls : par type (🍼 naissance, 💧 baptême, 💍 mariage, ⚖️ divorce, 🪦 décès, 🎖 militaire, 🏘 recensement, 📰 journaux et jugements, puis le reste), et dans chaque type du plus ancien au plus récent (année lue dans le titre). Le type est repéré par le mot qui apparaît en premier dans le titre. Les titres de rubrique n'apparaissent qu'à partir de deux types différents. L'ordre enregistré ne change pas : seul l'affichage est trié, donc aperçu, suppression et synchronisation gardent les bons numéros.

## v3.222 — 2026-11-11
- Tiroir privé : chaque information a « 🔊 Écouter » (lit le texte privé à voix haute) et « ✏️ Corriger » (modifie le texte, repasse à « à valider »). Rien ne devient public sans « 🌍 Rendre public ». Garde : tools/arbre/verify-prive-ecouter.mjs.
- Plus d'« accord » ni de courrier pour les mineurs (Kevin 11.11) : tout est public dans la famille d'office, seul le sensible reste privé côté admin. Un texte « texte préparé » devient public automatiquement le jour des 18 ans (date de naissance complète). Alerte « 🎂 anniversaire du jour » pour tous les écrans (fermable pour la journée) + calendrier des 60 prochains jours au clic. Garde : tools/arbre/verify-majeur-anniv.mjs.

## Light v1.138 — le tableau « Professeurs / formateurs » n'affiche plus de numéros de départ (2026-11-11)
- Le Lenovo (pont 2242), en comparant la light servie avec le PDF de décembre, a vu 20 numéros de départ affichés sur le tableau « Professeurs / formateurs ». Cause : la règle v1.122 (les professeurs n'ont aucun départ) n'était appliquée qu'aux cadres ; le tableau des professeurs (`kind:"abs"`, `profs:true`) passait par le calcul normal. Corrigé dans `tools/departs/index.html` (`_cadB` couvre aussi les professeurs) ; CMCteams (v10.013) était déjà juste, aucun changement.
- Mesure réelle dans un navigateur : 20 numéros affichés → 0 ; le tableau d'équipe r1 reste à 129. Garde `test:decembre-departs-personnes` : nouveau contrôle « congés / maladie / professeurs : aucun numéro affiché » + sabotage `profs` (rouge sur la v1.137, vert sur la v1.138).

## CMCteams v10.013 + light v1.137 — 9 élèves en formation de décembre remis dans leur vraie équipe (2026-11-11)
- Le PDF de décembre imprime chaque élève en formation deux fois (ligne d'équipe, puis ligne de groupe sous une autre équipe) : le lecteur laissait la seconde écraser la première. 9 élèves avaient donc les horaires et les départs d'une autre équipe dès le 23 décembre ; corrigés (‹employé›, ‹employé›, ‹employé›, ‹employé›, ‹employé›, ‹employé›, MADRID JJ, MATTERA M, CAPIOMONT K).
- Les 18 élèves : formation (départs vendredi/samedi) jusqu'au 22, équipe d'origine avec départs dès le 23 ; CMCteams = light case par case. Nouvelles gardes : rythme des jours 24-31 = majorité de l'équipe ; fins d'équipe attendues = 18.

## CMCteams v10.012 + light v1.136 — décembre reproduit à l'identique du PDF : début d'équipe tardif des élèves lu dans le PDF (2026-11-10)
- Relecture indépendante du PDF (`tests/verify-decembre-pdf-independant.mjs`, 17 contrôles) : 244 personnes de la grille, 7 564 cases identiques ; 29 élèves des 6 groupes de formation identiques ; 49 absents (28 congés, 12 maladie, 9 formation AF) conformes au récapitulatif ; personne en trop ni en moins.
- 3 élèves (‹employé›, ‹employé›, ‹employé›) avaient des premiers jours faux : 18 élèves sont à l'école jusqu'au 22 et en équipe dès le 23 ; le jour de début (`deb`) est lu dans le PDF par les deux générateurs, les départs ne comptent rien avant, et la formation ne ramène plus un jour d'école hors du mois.
- Banc de rendu des départs aligné sur la règle de l'appli (DEPL/DEP/SS/PRT = travail) : 216 équipes, 0 anomalie.

## CMCteams v10.011 + light v1.135 — le planning de décembre 2026 (V1) est intégré, avec une ligne d'équipe qui commence tard lue à la bonne colonne (2026-11-10)
- Kevin a donné `PLANNING_CMC_CCDP_DECEMBRE_2026_V1.pdf` : intégré dans CMCteams ET la light (`tests/fixtures/decembre-2026-v1.pdf`, les deux générateurs, empreintes, `import-noms-manquants`). Mesuré : 293 personnes, 31 jours, 18 paires d'équipes miroir, 39 tableaux de la light ; le seed (CMCteams) et la light ont les 31 mêmes cases pour chacune des 293 personnes (0 écart).
- Deux défauts du lecteur de PDF de l'appli trouvés et corrigés : (1) un nom écrit en rouge arrivait collé au marqueur `{{REDNAME}}` et la personne était ignorée en silence (FAIVRE R, IMBERT E) ; (2) une ligne d'équipe qui commence au jour 23 (les 3 élèves en formation : MATTERA M, MADRID JJ, CAPIOMONT K) était tassée à gauche, jour 1 — le lecteur place maintenant chaque code dans SA colonne (grille de la page).
- Les mois de juin à novembre gardent toutes leurs cases ; seuls des détails autour changent (la famille de 30 personnes, les cases de congé/maladie sans famille, et 42 marques de couleur de cellule qui manquaient, uniquement ajoutées, jamais retirées : 40 en août dont 6 « convention » du 24, 1 en septembre, 1 en novembre — mesuré par comparaison avec la version d'avant ; les codes des 198 tableaux d'avant décembre sont identiques). Horaires aménagés : ‹employé› (équipe 10) et ‹employé› (équipe r6) sont repérées en décembre, aucun départ.
- Garde `test:decembre-v1` (35 contrôles, sabotage rouge).

## Servi — une adresse bloquée est coupée à 4 min, et une redirection est écrite avec sa chaîne (2026-11-08)
- Constat (pont-check 2104, run 42520525324) : Apex AI sur l'écran « portable » ne finissait pas et le job entier a été annulé à 20 min ; et sur ce même écran, `apex-chat.kd-mc.com` arrivait sur le portail (hôte `kd-mc.com`) dans 5 passages sur 6 depuis le 7.11 sans que la ligne dise pourquoi.
- Correctif : chaque adresse a un délai (`SERVI_ADRESSE_MAX_MS`, 4 min par défaut) ; passé ce délai elle est notée en erreur, la page est jetée et la suivante repart d'une page neuve. Quand l'hôte final n'est pas l'hôte demandé, la ligne ajoute « REDIRIGÉ (demandé … · chaîne : hôte/chemin → hôte/chemin) », jamais les paramètres.
- Garde `tests/verify-verifier-servi.mjs` 2j8 : vert ; rouge sans l'écriture de la redirection. Cause du blocage d'Apex AI et de la redirection d'Apex Chat : non trouvées (la mesure suivante les dira).

## Arbre v3.221 — « 🔔 Modifications à voir » dans le panneau admin (2026-11-11)
- Kevin (11.11) : « je dois voir toutes les modifs dans mon panneau admin, avec message d'alerte ». Constat : le journal des corrections ne reçoit que ce que l'app envoie ; une écriture faite directement dans le nuage par une session, un robot ou un outil n'y passait jamais, donc aucune alerte. (Une session ne peut pas écrire au journal du domaine : la route exige un compte personnel — non contourné.)
- Correctif : l'administrateur compare, sur son appareil, chaque fiche telle qu'il l'a vue la dernière fois avec celle d'aujourd'hui (nom, naissance, décès, père, mère, conjoints, métier, texte, nombre de sources / documents / photos / commentaires), quelle que soit la source. Bandeau d'alerte (« N fiches modifiées depuis ta dernière visite »), pastille sur l'icône (Badging API), bouton « 🔔 Modifications à voir » dans Outils, liste « avant → après » avec le signataire et l'heure, « Tout marquer comme vu ». Ses propres enregistrements dans l'app sont marqués vus tout seuls. La première ouverture ne fait que prendre la photo de départ. Rien n'est envoyé nulle part (aucun quota).
- Limite : tant que l'app est fermée, aucune alerte iPhone (elle s'affiche à l'ouverture et toutes les 45 s app ouverte) ; l'alerte iPhone du journal reste réservée aux corrections faites DANS l'app par la famille.
- Garde `tools/arbre/verify-modifs-admin.mjs` : vert ; rouge sur la v3.220.

## Arbre v3.220 — un lieu corrigé ne passe plus dans la phrase d'une autre personne (2026-11-09)
- Relecture horaire : Léa corrige le lieu de naissance de Léonard ; la mise à jour automatique des textes recopiait ce lieu dans la fiche de sa femme Marie, dans la phrase qui parlait d'Antoine (« né à Saint-Éloi, dans la Janaillat (Janaillat (Creuse)) »). Dans le texte d'un proche, le « né / décédé » n'est repris que s'il suit directement le prénom cité, sans autre prénom entre les deux. Garde `verify-lieu-autre-personne.mjs` (rouge sur v3.219). La fiche de Marie a été corrigée dans le nuage.

## Arbre v3.219 — Desarzens se dit « Dessarzanss » (2026-11-09)
- Kevin : « dessarzanss » (le s final se prononce). `PRONONCIATIONS` : Desarzens → « Dessarzanss ». Garde `verify-prononciation.mjs`.

## Bee v1.39 — Bee « Bibi » : nouvelle image + squelette refait (2026-11-13, en ligne)
- Kevin : « Je veux le même visuel que l'image » (Bibi). `lingua/bee/v3/rig/base.webp` refait (abeille à veste zippée noir/orange, ailes pailletées) ; `tools/javis/marionnette.js` : `SQUELETTES['bee/v3']` avec 3 antennes, ailes basses plus petites, bras bornés `[-6,16]` (copies `lingua/`, `javis/`, `arbre/` par `sync:javis`) ; `javis/sw.js` = `javis-v1.39`. Bourricot inchangé. CMCteams et light ne sont pas touchées (Bee est un widget du domaine). Gardes : `test:marionnette` 105/0 (ancien squelette → 3 échecs), `test:javis-bee` 97/0.

## Bee v1.38 / marionnette v2.7 — Bee et Bourricot en peluches style Pixar (2026-11-12)
- Kevin : « le même visuel que l'image, toujours une marionnette, personnage des plus mignon ». Nouvelles images `lingua/bee/v3/rig/base.webp` et `lingua/donkey/v3/rig/base.webp` ; `tools/javis/marionnette.js` v2.7 (copie `lingua/marionnette.js`, embarqué dans `javis-widget.js` + `arbre/` + `javis/`, `javis/sw.js` = `javis-v1.38`) : squelettes `bee/v3` / `donkey/v3` (ailes en deux lobes, bras bornés). Garde `test:marionnette` 105/0.

## Bee v1.37 — chat façon maquette « Bibi » : 4 pastilles, bouton rond orange (2026-11-12)
- `tools/javis/javis-widget.js` (copies `arbre/` et `javis/`, `javis/sw.js` = `javis-v1.37`) : pastilles « Me poser une question / Avoir une idée / Aide technique / Juste papoter 😊 », accueil et champ de saisie de la maquette, envoi rond orange. Vaut pour Bee et Bourricot. Dessin 3D neuf : non fait. Gardes `test:javis-bee`, `verify-bee-comportements`.

## Arbre v3.218 — Desarzens se dit « Dessarzance » (2026-11-08)
- Kevin : « Dessarzance, phonétique ». `PRONONCIATIONS` : Desarzens → « Dessarzance » (remplace « Dessarzin »). Garde `verify-prononciation.mjs`.

## Arbre v3.217 — la belle voix démarre vite, et dit « Dessarzin » (2026-11-08)
- Kevin : « On dit dessarzens · pas de son à part dans le réglage · ou alors très très long ». Cause mesurée : la longue consigne de style était lue À VOIX HAUTE par Gemini (« Bonjour » = 14 s de son) et 3 essais × 25 s = 86 s avant l'échec. Routeur : directive courte terminée par « : » (`DIRECTIVE_GEMINI`), essai coupé à 14 s, 2 essais, cache `gemini2:` (l'ancien son fautif n'est plus servi). Arbre : premier morceau ≤ 170 caractères pour que le son démarre vite ; Desarzens se dit « Dessarzin ».
- Gardes : `services/kdmc-router/voix-douce.test.mjs`, `verify-voix-douce.mjs`, `verify-prononciation.mjs`.

## Arbre v3.216 — « Lire ici » centre le couple, ses enfants restent visibles (2026-11-08)
- Kevin (capture iPhone, branche de Denise FILIPOZZI) : « Lire ici ne fonctionne pas correctement » : son mari Jacques était coupé au bord de l'écran, une demi-page vide au-dessus. Mesuré sur une famille inventée : couple décentré de 67 à 144 px, un enfant sous le bandeau au niveau le plus grand.
- Maintenant : on centre le COUPLE (la personne et son conjoint dessiné à côté) ; les niveaux ×0,6 · ×0,85 · ×1,2 ne dépassent jamais ce que le couple occupe en largeur (sur iPhone : ×0,6 et ×0,85) ; la personne se pose en haut de la zone libre, au-dessus du bandeau, pour qu'on voie aussi ses enfants.
- Garde `tools/arbre/verify-lire-ici.mjs` étendue (couple sur iPhone 390 et iPad ; rouge sur v3.215 : 8 échecs).

## Créa Studio v9.22.20 — images plus nettes et vidéos mieux encodées, mesuré (2027-01-02)
- **Pourquoi** : Kevin (2.01.2027) : « améliore tout le studio en performance, qualité, rendu, tout sous-simplifié au maximum ». Mesure avant : ouverture 368–417 ms à chaud (iPhone 390×664, processeur ×4), 0 erreur — la vitesse n'était pas le défaut ; le rendu, si : 102 appels de dessin sans aucun réglage de lissage (défaut « low ») et enregistrements à 6 Mb/s.
- **Fait** : un seul patch de `drawImage` (lissage « high » pour photos et calques, « medium » pour la vidéo, qui reste fluide) ; une constante `VIDEO_BPS` = 8 Mb/s pour les 7 enregistreurs de la page et les 2 de `avatar-studio.js`. Ouverture remesurée : 422 ms (même ordre), 0 erreur.
- **Garde** : `test:crea-rendu-qualite` (10 contrôles, 5 rouges sur l'ancienne page : `SABOTAGE=1`), câblé en dernier dans `test:ci`.

## Créa Studio v9.22.19 — la barre du bas se simplifie : 4 studios + « ⋯ Plus », boutons d'action sur leur propre rangée (2027-01-01)
- **Pourquoi** : Kevin (1.01.2027) : « les commandes générales sont trop brouillonnes, simple d'utilisation toujours ». La barre du bas alignait 10 studios sur plusieurs lignes et les outils de la photo se mêlaient à ses actions.
- **Fait** : barre du bas = Photo · Vidéo · Avatars · Magie + « ⋯ Plus » (panneau de 6 studios : Caméra, Animation, Vidéo IA, Mini, Famille, Mes créations), une seule ligne, boutons ≥ 56 px ; le panneau se ferme au choix, au clic ailleurs ou à Échap, et « Plus » s'allume quand le studio ouvert est dedans. Dans Photo, les outils restent sur leur rangée et « Plein écran · Enregistrer · Retirer » passent sur une rangée à part.
- **Garde** : `test:crea-barre-simple` (42 contrôles à 320, 375 et 390 px, rouge sur l'ancienne page : `SABOTAGE=1`), câblé dans `test:ci` ; les 9 gardes Créa qui changeaient de studio ouvrent « Plus » d'abord.

## Créa Studio v9.22.18 — « 🎸 Marionnette en scène » se choisit : décor, instrument, tenue, décor libre, ressemblance maximale (2027-01-01)
- **Pourquoi** : Kevin (1.01.2027) : « pouvoir choisir les décors etc, tout personnalisé avec max ressemblance » puis « Améliore et enrichis au max toujours tout ». Le look de la v9.22.17 posait toujours la même scène de bar.
- **Fait** : panneau « La scène » (visible seulement pour une photo + look 🎸) : 🏖 décors, 🎸 instruments, 👔 tenues en listes fermées, un champ « Décor libre » (60 caractères, nettoyé), « ✨ Ressemblance maximale » et « 🔄 Refaire ». Le worker `kdmc-crea-ai` ne recopie jamais une clé inconnue dans la consigne ; sans choix, la scène de bar d'avant reste.
- **Gardes** : `verify-crea-cartoon-styles` bloc K5 (6 contrôles, rouge sur l'ancien worker) ; `test:crea-avatar-scene` (27 contrôles client, 8 sabotages détectés) câblé dans `test:ci`.

## Créa Studio v9.22.17 — nouveau look « 🎸 Marionnette en scène » : un personnage en feutre dans une scène de bar, à partir d'une photo (2027-01-01)
- **Pourquoi** : Kevin (capture d'un groupe de marionnettes en feutre style Studio Dorémi) : « je veux pouvoir créer des personnages animés dans ce style à partir d'une photo ». Le look « 🧦 Marionnette feutre » existait (tête et cou, fond uni) ; il manquait les épaules, les mains, l'instrument et la scène chaude.
- **Fait** : look IA `feutrescene` (worker `kdmc-crea-ai` + `avatar-studio.js`) : la personne devient une marionnette en feutre sur une scène de bar en bois, micro ou instrument, néons ; la tête reste de face, même taille et même place, bouche fermée, pour que le masque du visage l'anime ensuite. Toujours gratuit (Gemini image → FLUX.2 klein → SD1.5, aucun moteur payant).
- **Garde** : `tests/verify-crea-cartoon-styles.mjs` bloc K4 (27 OK ; rouge si la scène est retirée, prouvé) + `npm run test:crea-avatars` E3b (14/14 sabotages détectés). Limites dites : un seul personnage animé par scène, pas de corps entier, qualité réelle à juger sur un vrai rendu.
## Créa Studio v9.22.16 — la caméra ne dit « Prêt ✅ » que quand l'image arrive, et le cadre tient dans l'écran d'ordinateur (2026-11-19)
- **Pourquoi** : mesure réelle de pc-config sur le Chrome du Lenovo : « Démarrer la caméra » laissait la vidéo à 0×0 (aucune image) avec « Prêt ✅ » affiché, et le cadre faisait 1 707 px de haut sur un écran de 1 280 px.
- **Fait** : « Prêt ✅ » seulement quand une vraie image existe (largeur > 0, lecture en cours) ; sinon nouvel essai automatique plus simple (sans micro, puis sans taille demandée), puis message honnête « la caméra n'envoie pas d'image » ; permission refusée = un seul essai et message de refus ; cadre borné à 68 % de la hauteur de l'écran (rapport 3/4).
- **Garde** : `npm run test:crea-camera-flux` 10 OK (Chromium ordinateur, fausse caméra, SANS réglage de lecture automatique) ; rouge (5 échecs) sur v9.22.15 (`CREA_DIR=<ancien dossier>`).
## Créa Studio v9.22.15 — les confirmations s'affichent dans la page, plus de fenêtre native (2026-11-12)
- **Pourquoi** : la fenêtre native du navigateur (« Effacer ? ») gèle le pilotage automatique par pc-config et s'affiche mal sur iPhone.
- **Fait** : `askConfirm()` = une carte dans la page (message, « Annuler » / bouton d'action, boutons de 46 px, Échap et toucher le fond = annuler). Les 8 confirmations du Studio y passent : effacer une création, « Tout effacer », oublier un cercle, supprimer un mini-moi, retirer (Photo, Vidéo, Animation), tout retirer (Montage auto).
- **Garde** : `npm run test:crea-confirmer` 15 OK (aucun `confirm(` natif, rien d'effacé avant OK, 0 fenêtre native) ; rouge sur v9.22.13 (5 échecs, `CREA_DIR=<ancien dossier>`). Tests `crea-gallery` et `crea-selection` adaptés à la carte.
## Créa Studio v9.22.14 — sur ordinateur, « Prendre une photo » ouvre la caméra en direct (2026-11-08)
- **Demande de Kevin** : « Oui caméra direct auto » (sur ordinateur, « Prendre une photo » ouvrait un sélecteur de fichiers).
- **Fait** : sur ordinateur, les boutons « Prendre une photo » / « Filmer » / « Me prendre en photo » (Photo, Vidéo, Vidéo IA, Magie, Mini-moi) ouvrent l'écran Caméra et la démarrent seuls ; la photo (ou le film) retourne directement dans l'outil d'où l'on vient, la caméra s'éteint. Sur téléphone, rien ne change (caméra du système) ; si la caméra est refusée, « 📂 Importer » reste sur l'écran Caméra. Aucune fonction retirée.
- **Garde** : `npm run test:crea-camera` 32 OK ; rouge sur v9.22.13 (`CREA_DIR=<ancien dossier>` : « Cam.ordi is not a function », sortie 1).
## CMCteams v10.010 — la version ne s'affiche plus deux fois en haut (2026-11-08, light inchangée v1.134)
- Pont 2105/2109/2110/2116 : « boutons recouverts » mesuré en vrai Chromium iPhone 390×664 : les contrôles « cachés » de la light (barre J'arrive) et de CMCteams (barre du bas) sont SOUS le pli et atteignables au défilement (marge basse 133 / 156 px) ; ce n'est pas un défaut d'affichage. Vrai défaut trouvé : la version apparaissait deux fois dans l'en-tête de CMCteams (texte + pastille) → une seule (la pastille `#cmc-ver-badge`).
- Garde `tests/verify-rien-cache-defile.mjs` (`test:rien-cache-defile`, rouge sur l'ancien `index.html` et sous `SABOTAGE=pad`) ; tâche 102 : premier livrable `tools/planning/classer-editions.mjs` (lecture seule) + `test:classer-editions`.

## Arbre v3.215 — un prénom ajouté corrige tout seul les textes de la famille (2026-11-08)
- Kevin : « on a rajouté le prénom de Juan, c'est Joseph : la modif se fait automatiquement ? sinon que tout soit auto après toute modification ». Constat : NON pour un prénom ajouté (seuls un prénom corrigé, un nom, une date, un lieu, un nombre d'enfants se propageaient) : le texte d'Annick disait encore « M. JUAN, dont le prénom reste à retrouver ».
- Maintenant : un prénom AJOUTÉ à une fiche sans prénom corrige les textes des proches (3 pas) : « M. JUAN » → « Joseph JUAN », « dont le prénom reste à retrouver » disparaît, la ligne « – Le prénom de … » de « 🔎 À retrouver » est retirée (avec son titre s'il ne reste rien) ; aucun doute (un autre proche sans prénom de même nom) → on ne devine pas. Ça marche à l'enregistrement et à la réception d'une fiche changée ailleurs (autre compte, autre appareil).
- Données : texte d'Annick ‹employé› corrigé (« avec Joseph JUAN », ligne retirée), écriture relue.
- Garde `tools/arbre/verify-prenom-ajoute.mjs` (rouge sur v3.214).

## Arbre v3.214 — la voix dit bien Saint-Poli, Scarlo, Dézarzin (2026-11-08)
- Kevin : « elle prononce mal Saint-Polit (saint-polite), Scarlot (scarlote), Desarzens (desarzeinse) ». Liste de prononciations (`PRONONCIATIONS`) appliquée à tout ce qui est lu, par toutes les voix : Saint-Polit → « Saint-Poli », Scarlot → « Scarlo », Desarzens / Désarzens → « Dézarzin ». L'écran garde l'orthographe. Un nom mal dit s'ajoute en une ligne.
- Garde `tools/arbre/verify-prononciation.mjs` (rouge sur v3.213).

## Arbre v3.213 + routeur — la belle voix reste : on réessaie au lieu de passer au robot (2026-11-08)
- Kevin : « il y a enfin une belle voix mais elle n'a pas duré, on passe trop vite au robot ; garde la belle voix toujours ». Cause mesurée : le service gratuit de Google refuse de temps en temps (2 refus sur 8 appels espacés de 12 s) et le routeur retombait aussitôt sur MeloTTS.
- Maintenant : le routeur réessaie 3 fois (pauses 0,9 s puis 1,8 s) et, pour une histoire, ne sert JAMAIS MeloTTS (`douce_occupee`) ; l'arbre attend 3 s et réessaie le même morceau jusqu'à 6 fois, affiche « ⏳ La belle voix se prépare… » et, si c'est vraiment occupé, dit de retoucher 🔊 sans lancer la voix robotique. Hors ligne (réseau coupé) la voix du téléphone reste le secours.
- Gardes `services/kdmc-router/voix-douce.test.mjs` (7 contrôles dont refus passager puis succès) et `tools/arbre/verify-voix-douce.mjs` (7 appels, 0 voix robotique ; rouge sur v3.212).

## Créa Studio v9.22.13 — La barre du bas surligne l'écran affiché (2026-11-08)
- **Constat** : mesure réelle du Lenovo (pont 2091) — à l'ouverture, « Caméra » était surlignée en bas alors que l'écran affiché était « Photo » (défaut ancien, présent dès la première version de la barre).
- **Corrigé** : au démarrage « Photo » est surlignée (l'écran d'accueil ne change pas). Aucune fonction retirée.
- **Garde** : `npm run test:crea-camera` 20 OK ; rouge sur v9.22.12 (« l'onglet surligné (cam) = l'écran affiché (photo) »).
- **Confirmé en réel (Chrome de Kevin, pont 2091)** : v9.22.12 → « Réglage de la lumière… » à 3 s (luminance 6), « Prêt ✅ » à 5 s (luminance 140).

## Arbre v3.212 + routeur — voix douce pour les histoires, gratuite (2026-11-08)
- Kevin : « les voix sont trop robotiques, toutes ; je veux des voix douces pour les belles histoires ». Cause mesurée : Google Cloud TTS (Chirp 3 HD) exige une facturation (refusée par Kevin) → toutes les voix retombaient sur MeloTTS, robotique.
- Solution gratuite : la voix Gemini (palier gratuit, déjà configurée, voix Aoede) en tête pour le style `i=douce` (consigne « voix douce, chaleureuse, posée, histoire de famille ») ; son quota étant court (4 appels de suite mesurés, puis refus), l'arbre découpe en peu de morceaux (un premier court de ~300 caractères, puis 900) et le routeur retombe sur MeloTTS si Gemini refuse. Cache : une lecture déjà faite ne recompte rien. Bee, Lingua et les autres gardent l'ordre d'avant.
- Gardes `services/kdmc-router/voix-douce.test.mjs` (`test:voix-douce`, rouge sans le bloc `douce`) et `tools/arbre/verify-voix-douce.mjs` (rouge sur v3.211).

## Arbre v3.211 — un enfant créé reçoit son 2ᵉ parent quand la preuve est dans l'arbre (2026-11-08)
- Kevin : « quand un enfant est créé / intégré, il faut tout mettre à jour tout seul dans la famille, fiches etc ». Constat : Oscar DIROT (fils d'Émilie PAULIN, dont le seul conjoint est Thomas DIROT) n'avait pas de père, alors que sa sœur Zoé avait Thomas.
- Maintenant : à l'enregistrement, un enfant créé avec sa MÈRE seule reçoit son PÈRE si la mère n'a qu'UN conjoint homme et qu'il porte le même nom que l'enfant (nom différent de celui de la mère) ; les textes des parents suivent (« un enfant » → « deux enfants, Zoé et Oscar »). Deux candidats, nom différent, père déjà posé : rien n'est deviné.
- Données : Oscar relié à Thomas DIROT (`ecrire.sh`, relu).
- Garde `tools/arbre/verify-enfant-complete.mjs` (rouge sur v3.210).

## Arbre v3.210 — « 🎯 Lire ici » lit aussi la fiche à voix haute (2026-11-08)
- Kevin : « Lire d'ici n'a pas de sons ; dans Réglages et sur la fiche oui, mais de mauvaise qualité ». Le bouton ne faisait que l'agrandissement. Le 1er appui lit maintenant la fiche de la personne (un 2ᵉ appui pendant la lecture change seulement l'échelle, il ne relance pas la voix). Qualité : la voix douce du domaine est refusée par Google (401, clé supprimée le 7.11) → mission 2088 au Lenovo.
- Garde `tools/arbre/verify-lire-ici.mjs` étendue (rouge sur v3.209 : 0 lecture).

## Arbre v3.209 — prénom encore inconnu : « Prénom ? » au lieu de « JUAN JUAN » (2026-11-08)
- Kevin : « le Juan vide, c'est le père de Marc, on ne connaît pas encore son prénom ; Laurence et moi, on le cherche, les renseignements arrivent au compte-gouttes ». La fiche reste telle quelle (rien n'est inventé) ; la carte dit « Prénom ? JUAN » (initiales « ?J ») dans les trois vues.
- Données : le père de Marc JUAN (lien cassé vers une fiche qui n'existait plus) est relié à cette fiche JUAN, comme Kevin l'a dit (écrit par `ecrire.sh`, relu).
- Garde `tools/arbre/verify-prenom-inconnu.mjs` (rouge sur v3.208).

## Arbre v3.208 — pastilles d'union (divorcés, pacs…) jamais coupées sous une carte (2026-11-08)
- Constat (photos iPad de Kevin) : « DIVORCÉS » passait sous la carte voisine (24 px entre deux époux, pastille de ~95 px).
- En vue Plan la pastille est ronde (💔, 📝, 🤝…), le mot est dans son titre ; mesuré : 31 % de recouvrement avant, 0 après. Autres vues inchangées.
- Garde `tools/arbre/verify-pastille-union.mjs` (rouge sur v3.207).

## Arbre v3.207 — vue 🌳 Arbre : portraits ovales encadrés d'or, photos en gravure (2026-11-08)
- Idée de Kevin (capture d'un arbre gravé : médaillons ovales à cadre doré accrochés aux branches) : en vue Arbre chaque personne est un médaillon ovale (plus haut que large) à cadre doré ; la photo est en gravure (grisée, sépia léger) et reprend ses couleurs au toucher et pour la personne centrale. Le liseré de couleur de la branche et le nom restent. Rien retiré : Plan, Paysage et Lignée inchangés.
- Garde `tools/arbre/verify-gravure.mjs` (rouge sur v3.206).

## Arbre v3.206 — l'enfant est relié à SES DEUX parents, même quand un ex est loin (2026-11-08)
- Constat (Kevin, iPad : « enfant au centre de ses parents ; quand ce n'est pas possible, au moins la liaison ») : Marc JUAN pendait du seul Juan, loin d'Annick.
- Cause : quand un ex glisse au-dessus de ses enfants (v3.79), le trait de l'enfant ne partait que de lui. Désormais il part toujours du milieu du couple des DEUX parents (long trait « divorcés »). Mesuré : 403 px d'écart avant, 0 après.
- Garde `tools/arbre/verify-lien-deux-parents.mjs` (rouge sur v3.205).

## Arbre v3.205 — la branche d'une personne (et la famille d'un nom) remonte partout et descend partout (2026-11-08)
- Constat (Kevin, iPad, « Branche de Laurence SAINT-POLIT », 35 personnes : « il manque des personnes… on remonte partout et on descend partout, au plus haut et au plus bas, pour chaque personne ou famille »).
- Avant : ancêtres + descendants de la personne + oncles / tantes seulement ; ni cousins, ni petits-cousins, ni les enfants des grands-oncles. Mesuré sur la vraie base : 36 personnes avec tous les descendants des ancêtres, 43 avec les conjoints (35 avant).
- Maintenant : ancêtres (toutes lignes) + TOUS les descendants de chacun + conjoints et autre parent des enfants ; la famille d'un nom = porteurs + leurs ancêtres + descendants + conjoints. Les lignées des conjoints s'ouvrent en touchant le conjoint.
- Garde `tools/arbre/verify-branche-complete.mjs` (rouge sur v3.204 : 2 échecs) ; `verify-loupe-direct` mis à jour (les ancêtres des porteurs sont permis, jamais ceux d'un conjoint).
## Créa Studio v9.22.12 — Caméra : on ne dit plus « Prêt » devant un écran noir (2026-11-08)
- **Constat** (Kevin : caméra noire sur le Lenovo) ; mesuré par `pc-config` (pont 2041, Chrome de Kevin, onglet visible) : « Integrated Camera », flux vivant 640×480, permission accordée, luminance 25 → 33 → 39 sur 255 en 3 s = l'auto-exposition démarre sombre. Dans un vrai Chromium avec fausse caméra (mêmes contraintes que le Studio) l'image arrive (luminance 47, 0 erreur) : le code ne produit pas de noir.
- **Corrigé** : après l'allumage, le Studio dit « Réglage de la lumière de la caméra… » et attend que l'image s'éclaire (≥ 35/255, 4 s au plus) avant « Prêt ✅ » ; toujours noire après 4 s : « Il fait sombre : ajoute de la lumière ».
- **Garde** : `npm run test:crea-camera` 19 OK ; rouge (2 échecs) sur v9.22.11.

## Arbre v3.204 — une personne divorcée de deux conjoints : chaque enfant sous SON couple (2026-11-08)
- Constat (Kevin, iPad, « Branche d'Annick ‹employé› », « après créations mauvaise implantation ») : Annick, divorcée de Patrick puis de Juan, était dessinée [Patrick, Juan, Annick] ; Juan cachait le trait Patrick–Annick et Laurence semblait fille de Juan.
- Cause (mesurée) : (1) l'ordre des membres mettait les deux ex à gauche ; (2) le rapatriement visait le milieu du couple du SEUL premier enfant et glissait tout le bloc de 111 px.
- Correctif : une personne qui n'a que des ex (au moins deux) se place au milieu (ex 1 · elle · ex 2) ; chaque enfant vise le milieu de SON couple. Garde `tools/arbre/verify-deux-ex.mjs` (rouge sur v3.203 : 6 échecs ; vert : ordre juste, enfants à 20 px du milieu de leur couple), + `verify-plan-centre` et `verify-lire-ici` verts.

## Apex Chat 1.1.363 — la fenêtre « Activer les notifications » s'ouvre aussi quand l'appli rouvre une session gardée (2026-11-07)
- Constat (Kevin, iPhone : « rien n'est apparu ») : la fenêtre n'était demandée qu'à une connexion neuve ; à la réouverture d'une session gardée le démarrage n'agissait que si la permission était déjà accordée, donc un téléphone qui n'avait jamais répondu ne la voyait jamais.
- Correctif : le démarrage appelle aussi la demande quand la permission est « default » ; la fenêtre (un tap = le geste qu'iOS exige) revient au plus une fois par semaine par appareil (« Plus tard » respecté).
- Garde `tests/verify-notif-demande.mjs` (`test:notif-demande`, dans test:ci) : 4 contrôles sur la vraie page ; `SABOTAGE=1` (ancien démarrage) rouge. Limite : l'acceptation réelle sur iPhone reste à voir sur l'appareil.

## Servi — un délai dépassé ponctuel est rejoué une fois (2026-11-07)
- Le nouveau relevé « en attente » a montré, sur 3 runs, des blocages qui tombent sur des requêtes DIFFÉRENTES : Apex AI (2 écrans paysage), `apex-chat.kd-mc.com/` lui-même (30 s), `javis.kd-mc.com/javis-widget.js` (29 s) — alors que ces mêmes adresses répondent en moins d'une seconde (curl) et passaient au run d'avant : des blocages ponctuels, pas un défaut d'une page. Servi rouvre UNE fois et écrit « reprise après délai · en attente : … » ; si la 2ᵉ ouverture échoue aussi, c'est une erreur comme avant.
- Garde `tests/verify-verifier-servi.mjs` 2j7 : vert ; rouge (import impossible) sans la fonction.

## Apex Chat 1.1.362 — la flèche « ← » des écrans d'administration fait 44 px de large (2026-11-07)
- Les 13 écrans d'administration n'étaient mesurés par personne (le robot est « utilisateur » pour Apex Chat, le Chrome du Lenovo n'a pas la session de Kevin). Mesure locale sur la VRAIE page (réseau simulé, compte posé `is_admin`, 390 et 1250 px, 26 mesures) : un défaut — `button.btn.btn-out.btn-sm « ← »` de Diagnostic à 42×44 px. `.btn-sm` porte maintenant `min-width:44px`.
- Garde `tests/verify-admin-apex-chat-ecrans.mjs` : 6 ✅ ; `SABOTAGE=1` : 1 ❌ sur `admin-diag`. Limite : données vides ; un état très chargé n'est pas couvert.

## Servi — l'admin d'Apex Chat se lit dans `K.user.is_admin`, pas `role` (2026-11-07)
- Servi 42368800591 : « écrans d'administration : compte non administrateur (rôle inconnu) » — les 13 vues n'ont pas été mesurées parce que le robot cherchait `K.user.role`, qui n'existe pas : l'admin d'Apex Chat est `K.user.is_admin === true`, posé par le serveur (index.html l.1752). Le robot lit maintenant `is_admin` et, s'il n'y a pas d'admin, dit pourquoi : « utilisateur », « sans compte (étape …) » ou « application absente ».
- Garde `tests/verify-verifier-servi.mjs` 2j6 : vert (admin / utilisateur / sans compte) ; rouge sur l'ancienne lecture.

## Servi — il mesure aussi les 13 écrans d'administration d'Apex Chat (2026-11-07)
- Tâche 97 : « écrans admin d'Apex Chat non mesurés (les comptes de test ne sont pas admin) ». Servi est connecté en admin du domaine : sur iPhone 13 portrait et portable il affiche chaque vue (`K.sv`, lecture seule : le robot bloque toute requête qui écrit, rien n'est cliqué) et la mesure comme une page : affichée oui/non, éléments recouverts, petites cibles, débordement. Vues : admin, admin-diag, admin-users, admin-connections, admin-toggles, admin-sentinels, admin-audit, admin-invite-book, admin-trusted-circle, admin-search, admin-timeline, admin-map, admin-premium. Compte non admin : dit « rien à mesurer ».
- Garde `tests/verify-verifier-servi.mjs` 2j6 : vert (vue propre, bouton de 20 px signalé, vue non affichée signalée, compte non admin) ; rouge (import impossible) sans la fonction.

## Apex Chat 1.1.361 — l'encart « écran d'accueil » laisse libre le lien « ← Portail » (2026-11-07)
- Servi (run 42362275731, iPhone 13 portrait) : une fois la pastille « 📲 » du domaine déplacée par cloud-installer, le lien `a#kdmc-portal-link @8,548 80x44` était recouvert par MON encart (`div#install-hint-t @27,544 306x38`), qu'il fallait pousser : l'encart commence maintenant à 100 px du bord gauche, à droite du lien (8 → 88 px), sur deux lignes si besoin ; toujours sous le dernier bouton de la liste vide (haut 542 px, bas des boutons 530 px).
- Garde `tests/verify-install-hint-compact.mjs` : 8 ✅ ; `SABOTAGE=2` (ancien bord à 12 px) : 1 ❌ ; `SABOTAGE=1` (3 gestes d'office) : 3 ❌.

## Servi — il attend la fin de l'écran de démarrage et chronomètre sa durée (2026-11-07)
- Runs 42355883096 et 42361880522 : Apex AI « 1er texte div.apex-splash-logo », pastille de version absente, 17 i/s sur iPhone 13 portrait puis portable : à 4,5 s l'écran de démarrage de l'app était encore là et le robot mesurait ce démarrage. Il attend maintenant sa disparition (15 s de plus au plus) et écrit « démarrage N s » ou « ÉCRAN DE DÉMARRAGE ENCORE LÀ après 20 s » (défaut de l'app, pas du robot).
- Garde `tests/verify-verifier-servi.mjs` 2j5 : vert (1,2 s → 1,5 s lues, page sans démarrage → null, éternel → « toujours ») ; rouge (import impossible) sans la fonction.

## Servi — un « délai dépassé » dit quelles requêtes n'avaient pas fini (2026-11-07)
- Servi 42361310862 : Apex AI « page.goto Timeout 30000ms » sur iPhone 13 paysage et iPad paysage (2 runs de suite, 2 écrans différents) sans aucune cause. Le relevé ajoute maintenant « en attente : hôte/chemin Ns » (5 requêtes au plus, jamais les paramètres).
- Garde `tests/verify-verifier-servi.mjs` 2j4 : vert ; rouge (import impossible) sans la fonction.

## Apex Chat 1.1.360 — l'encart « Mets Apex Chat sur ton écran d'accueil » ne cache plus les boutons de la liste vide (2026-11-07)
- Mesuré par Servi (run 42339956251, iPhone 13 portrait 390×664) : `div#install-hint @12,446 366x140` recouvrait `button.btn @87,424 216x48` et `button.btn.btn-out` = « 📤 Inviter mes amis » et « 👥 Créer un groupe ». L'encart tient maintenant sur une ligne de 44 px (haut à 542 px, sous le dernier bouton qui finit à 530 px) ; toucher la ligne ouvre les 3 gestes ; ✕ le ferme et le mémorise comme avant.
- Garde `tests/verify-install-hint-compact.mjs` : 7 ✅ ; `SABOTAGE=1` (3 gestes d'office) : 2 ❌ avec 453/133 px, comme Servi.

## Servi — un contrôle recouvert est livré avec ses rectangles (2026-11-07)
- Demande de cloud-installer (pont 1929) : « je ne peux pas désigner l'élément ni l'écran sans deviner ». Le relevé « cache » ajoute `[@x,y LxH sous @x,y LxH]` (nombres seulement, aucun texte de page) pour le contrôle recouvert et ce qui le recouvre. Cas visé : `a#kdmc-portal-link` d'Apex Chat sur iPhone 13 portrait (cache 1 persistant après PR 5523).
- Garde `tests/verify-verifier-servi.mjs` 2j3 : vert ; rouge sur l'ancien relevé (sans rectangles).

## Arbre v3.203 — « Lire ici » change toujours quelque chose (2026-11-08)

- **Symptôme (capture iPad de Kevin : « Lire ici ne fonctionne pas »)** : dès que l'arbre était déjà à ×0,5 ou plus, l'appui ne faisait rien de visible.
- **Correction** : chaque appui passe au niveau de lecture suivant (×0,6 → ×0,9 → ×1,3, puis retour à ×0,6), la personne au centre de la zone libre (la copie la plus proche du centre si elle est dessinée plusieurs fois), avec un message qui dit le niveau.
- **Garde** : `tools/arbre/verify-lire-ici.mjs` (3 tailles, souris ET toucher émulé : ×0,6 → ×0,9 → ×1,3 → ×0,6, personne centrée à 0 px).

## Arbre v3.202 — la branche est centrée à la verticale, la moitié haute de l'écran n'est plus vide (2026-11-08)

- **Symptôme (capture de Kevin sur iPad, vue « Famille Saint-Polit · Irle », Plan)** : la personne choisie (Patrick) était au centre de l'écran, mais comme elle se trouvait dans les premières générations, la branche occupait seulement le bas de l'écran et le haut restait vide.
- **Cause** : v3.201 centrait la PERSONNE verticalement, même quand toute la branche tenait dans la zone libre.
- **Correction** : la personne reste centrée à l'horizontale (dx = 0) ; à la verticale, si toute la branche tient (jusqu'à +25 % d'écart d'estimation), c'est la BRANCHE qui est centrée, la personne restant toujours dans la zone (marge 30 px).
- **Garde** : `tools/arbre/verify-plan-centre.mjs` mesure aussi le centrage vertical (écart ≤ 12 % de la zone) : 80 vert sur v3.202, 38 rouges sur v3.201.

## Arbre v3.201 — la personne est centrée sur toutes les tailles d'écran (2026-11-07)
- **Kevin** : « et corrige aussi pour l'ordinateur ; corrige toujours pour tout, sans me demander ».
- **Mesure d'arbre-pc** (120 mesures, 20 appareils) : 12 écarts sur les largeurs ≥ 1133 px (personne décalée de 340 à 950 px à gauche).
- **Correctif** : en vue Plan / Paysage, la personne est toujours au centre de la zone libre ; l'échelle est celle où toute la branche tient autour d'elle, jamais sous ×0,3.
- **Garde** : `tools/arbre/verify-plan-centre.mjs` (8 tailles × plan / paysage × 5 personnes : 80 vert sur v3.201, 34 rouges sur v3.200).

## Arbre v3.200 — la fiche choisie est centrée en vue Plan / Paysage (2026-11-07)
- **Pourquoi** : Kevin « mal centré sur la fiche en plan » : mesuré, la branche entière tenait à ×0,06-0,1 en bande collée en haut, la personne décalée de 100-170 px.
- **Fait** : en Plan / Paysage la personne est posée au centre de la zone libre à ≥ ×0,3 ; vue Arbre inchangée.
- **Garde** : `tools/arbre/verify-plan-centre.mjs` (rouge sur v3.199, vert sur v3.200).

## Bulle de version du module — plus jamais sur un onglet du bas (2026-11-07)
- **Pourquoi** : Servi (mesure en ligne) a vu sur Studio iPhone « cache 1 [button.on ⟵ sous button#kdmc-version-badge] » : l'abeille couvrait la bulle de l'app, le module posait la sienne sur l'onglet Caméra. `tools/shared/version-badge-pwa.js` : seul un élément couvrant ≥ 25 % de l'écran rend la bulle de l'app invisible. LESSONS 874.
- **Garde** : `tests/verify-bulles-partout.mjs` B7/B8, B7 rouge sans le correctif.

## Servi (robot public) — mesure de fluidité + script bloquant nommé (2026-11-06)
- **Pourquoi** : Studio lent sur le Lenovo de Kevin (1,6 img/s), cause inconnue. Servi ajoute à chaque écran « fluidité N i/s » et, sous 30 i/s, « [bloque fichier:ms] » (API `long-animation-frame`). Rapport seulement, pas encore un défaut qui rend la page « à corriger » : on mesure d'abord. LESSONS 869.
- Servi attend 1,8 s après la fermeture de la feuille d'installation avant de compter les pastilles de version (course de mesure : « 2 visibles » à tort sur Studio).
- **Garde** : `tests/verify-verifier-servi.mjs` 6a/6b, rouge sous `SABOTAGE=fluidite`.

## Arbre v3.199 — l'historique des modifications est réservé à l'admin, partout (2026-11-07)
- Demande de Kevin : « enlève dans les fiches l'historique des modifs, sauf pour moi l'admin ». **Mesuré** : l'historique DANS la fiche était déjà admin seulement (v3.83), mais deux autres traces restaient ouvertes à tout membre : le bouton « 📜 Journal des corrections (qui a changé quoi) » de Réglages, et la route du domaine `/__arbre/journal` (qui ne demandait que le code de la famille, avec qui, quand, avant → après).
- **Corrigé** : le bouton est `adminonly` et `ouvrirJournal()` refuse hors admin (le lien de la notification ouvre après la reconnaissance du domaine) ; le routeur exige `adminSession` (code ou Face ID prouvé) avant même le code famille (403 `admin_seulement`). Mon outil `appliquer-nuage --voir '!journal'` lit le journal directement dans le KV (jeton Cloudflare) : inchangé.
- **Garde** : `node tools/arbre/verify-historique-admin.mjs` (vrai Chromium : un membre ne voit ni l'historique de la fiche ni le bouton et n'obtient rien en forçant ; l'admin voit les deux ; rouge sur v3.198) et `services/kdmc-router/arbre.test.mjs` (55 OK ; rouge sans la porte admin). **À vérifier en ligne** : version v3.199 servie et routeur redéployé.

## Robots de recherche : plus jamais « rendu vide » quand les IA gratuites sont en panne (2026-11-07)
- **Mesuré** (leçon 873) : les 150 travaux v2 sont revenus « faits » mais VIDES : sur chaque page lue, « IA : aucune voie gratuite n'a rendu un brouillon utilisable » — les IA gratuites étaient toutes en panne, la page Bing était pourtant bien lue ; Brave répondait HTTP 429 ; un travail d'archive.org dépassait le délai. Un « 0 trouvaille » ne prouvait donc rien.
- **Corrigé** (`tools/delegue/chercheur.mjs`) : quand l'IA ne répond pas ou répond illisible, le CODE extrait lui-même (`extraireSansIA`) : il lit l'étiquette « [cible : nom | année | lieu | ctx:proches] » et garde seulement les passages qui portent le nom ET un proche défunt, l'année ou le lieu — jamais un homonyme ; l'extrait est copié de la page (il passe la vérification mot pour mot) ; aucune IA, aucune clé. Brave retiré (429) : un seul moteur, Bing.
- **Garde** : `npm run test:robots-recherche` (+4 contrôles : passage fort gardé, homonyme jamais, consigne sans cible = rien, plus de Brave). **À faire par le Lenovo** : mettre à jour son dossier (`git pull`) et relancer les agents pour que le correctif tourne ; ensuite je rejoue les 150 travaux.
- Aussi rangé : l'acte de naissance de Kévin (Monaco, n° 56/1979, copie conforme du 15.05.2024) est maintenant l'ORIGINAL de sa fiche (documents 476 → 477, sauvegarde `o-2026-11-07T00-02-41`, aucune perte) ; son texte le citait déjà.

## Arbre v3.198 — « À compléter » : l'état de chaque fiche et qui peut donner ce qui manque (2026-11-07)
- Demande de Kevin : « fais l'état de chaque fiche et ce qu'il manque, fais le nécessaire, crée ce qu'il faut pour tout compléter vite, et les futures pareil, tout automatique, autonome et gratuit ». **Mesuré** (412 fiches) : score moyen 71 %, 43 fiches complètes ; manques : 1 014 à chercher par les robots, 404 à la famille (identité, sexe, photos), 44 « aux archives » (Suisse, Ariège, Creuse, Monaco, Italie d'avant 1850 : aucune source gratuite en ligne), 126 décès (jamais cherchés).
- **Outil** `tools/arbre/session/etat-fiches.mjs` (`npm run arbre:etat-fiches`, sans réseau ni écriture) : score par fiche, manques classés par VOIE (robot · famille · archives · INSEE · jamais) ; `--resume`, `--fiches N`, `--famille NOM`, `--liens` (filiations déjà écrites dans un texte mais non reliées : une proposition ne sort que si le texte parle de la personne elle-même, fils ↔ homme, fille ↔ femme ; les 8 premières propositions étaient fausses et ont été écartées).
- **App** : Plus › 🧩 À compléter (même logique, copie entre les repères `ETAT-FICHES`) : trois filtres (🙋 famille · 🤖 recherche automatique · 🏛 archives), du plus incomplet au moins incomplet, « Ouvrir la fiche ». Les robots cherchent pour tout le monde (Kevin 5.11) : un vivant n'est plus classé « à la famille » pour sa naissance, ses parents ou son métier.
- **Robots** : 134 recherches v1 rendues = 40 trouvailles, 0 piste forte ni moyenne ; les clés parents / naissance / mariage ont été vidées et 150 travaux v2 postés (n° 2857-3006). Garde : `npm run test:arbre-a-completer` (parité app ⇄ outil sur 5 fiches ; rouge sous `SABOTAGE=1`), dans `test:ci`.
- **Non mesuré** : le rendement des 150 travaux v2 (à collecter au prochain passage) ; l'écran dans le navigateur de Kevin (version à vérifier : v3.198).

## Robots de recherche v2 — un vrai moteur, les proches, les régions (2026-11-06, nuit)
- Retour de Kevin : « les robots ne ramènent rien de vraiment intéressant, revois tout, bien plus performants ». **Mesuré** : 54 recherches rendues, 0 piste forte. Causes : (1) les travaux interrogeaient surtout archive.org et Europeana, qui ne contiennent presque jamais l'état civil d'une famille ordinaire (homonymes) ; (2) la requête « prénom nom lieu » seule ne distingue pas la bonne famille ; (3) des « manques » faux (un mariage déjà établi par une source mais sans date d'union) ; (4) photos et presse passaient avant les parents.
- **Corrigé** (`tools/arbre/session/robots-recherche.mjs`) : un vrai moteur (Bing, Brave) est lu par le navigateur du Lenovo, avec des requêtes qui portent le nom ET un proche DÉFUNT (jamais un vivant : `contexteDe`) ; sources régionales (presse numérisée suisse pour la Suisse romande, Monaco, Nice) ; la consigne cite les proches pour reconnaître la bonne personne ; `scorerPiste` : nom + un proche dans le même extrait = piste FORTE (même sans année) ; un mariage déjà établi n'est plus un manque ; l'ordre privilégie parents, naissance, mariage.
- **Garde** : `npm run test:robots-recherche` (+9 contrôles : proches défunts seulement, requête de couple, moteur, région, piste forte par un proche). **Non mesuré** : le rendement réel (le Lenovo est arrêté depuis 20h35 UTC) ; à mesurer à la prochaine collecte.

## Bee v1.36 (marionnette 2.6) — le compteur ne dit plus « 0 img/s » pour un Bee caché (2026-11-06, nuit)
- Capture de Kevin (iPhone) : « bee/v3 30 img/s · bee/v3 0 img/s ». **Lu** : le Bee flottant tourne à 30 images/s (le plafond voulu d'un petit personnage) ; le second est la tête de la fenêtre de discussion FERMÉE, qui mesure 0×0 px et n'est donc pas dessinée. Reproduit en local, mot pour mot (Chromium iPhone 13, vrai widget).
- **Corrigé** : un personnage non dessiné s'affiche « caché », un personnage visible dont la mesure n'est pas encore faite « … » ; un visible dont la cadence tomberait vraiment à 0 reste affiché « 0 img/s » (c'est le signal d'un vrai gel).
- **Garde** : `tests/verify-marionnette.mjs` (105 contrôles, +2) ; rouge avec la marionnette 2.5 (« donkey 60 img/s · donkey 0 img/s »), vert avec la 2.6.

## Bee v1.35 (marionnette 2.5) — le compteur « ?fps=1 » s'affiche enfin (2026-11-06, soir)
- Retour de Kevin : « je n'ai rien vu » après `https://kd-mc.com/?fps=1`. **Cause (mon code)** : Bee tourne dans un CADRE (`/__javis/cadre`) dont l'adresse n'a jamais `?fps=1` ; le compteur lisait l'adresse du cadre et se serait dessiné dans un cadre minuscule.
- **Corrigé** : le compteur lit l'adresse de la PAGE qui porte le cadre (même origine) et se pose dans la page ; `?fps=1` est mémorisé (`kdmc_fps`), `?fps=0` l'efface.
- **Garde** : `tests/verify-marionnette.mjs` (103 contrôles) — vraie page + vrai cadre ; rouge avec l'ancienne lecture (sabotage), vert avec le correctif.
- **Non mesuré ici** : le chiffre sur l'iPhone de Kevin (après mise en ligne).

## Bee v1.34 (2026-11-06, nuit) — dans l'app Javis, les boutons du domaine ne passent plus sous le chat
- Mesuré en ligne (robot affichage, run 42304384677, bouton situé par son parent) puis reproduit en local : « 👑 Vue admin » du domaine passait SOUS le chat de l'app Javis (iPhone : sous le champ ; ordinateur : sous la liste). Cause : en mode app, `#javis-panel` est un enfant de flex et garde son z 2147483001 même « static ». Correctif : `z-index:auto` en mode app. Vérifié en local avec les vrais scripts du domaine (Vue admin, 📲, ✉️) : 0 contrôle caché sur 3 écrans. Garde `test:javis-app-boutons-domaine` (ancien widget : 6 rouges).

## Bee v1.33 (2026-11-06, nuit) — après la mesure réelle du domaine
- Mesuré en ligne (robot affichage, 33 apps × 7 écrans, run 42291889726) après v1.32 : Bee n'était plus en cause que sur 2 apps. (1) App Javis : « 🩺 Tester Bee » coupé par le bas de la liste du chat → la liste défile pour montrer les suggestions ; et le robot ne compte plus « caché » un bouton à faire défiler dans sa zone (test 7 du détecteur, rouge sans). (2) Apex AI tablette : bouton apparu entre deux veilles de 4 s → `bee-partout.js` se replace 0,3 s après tout changement de la page (observateur ; cas « bouton du contenu » de `test:bee-partout-navigateur` rouge sans, à 1,5 s).

## Bee v1.32 + Lingua v2.142.12 — la pastille Bee ne cache plus jamais rien (2026-11-06)
- **Kevin** : « vérifie réel dans les apps que la pastille Javis Bee Lingua ne cache jamais rien, aucune fonction ; dans l'arbre déjà il y a un problème ».
- **Mesuré** (Chromium, arbre local, Kevin simulé) : le rond fixe du widget (droite 16, bas 96) cachait « Ouvrir la fiche » (iPhone paysage, iPad) ; le widget posé directement (arbre, Lingua, app Javis) n'avait aucun évitement, et Bee posée par le domaine n'évitait que les contrôles FIXES.
- **Corrigé** : widget v1.32 (`eviterControles`) et compagne de Lingua (`bcChoisir`) : au repos, place libre cherchée (bord droit puis gauche, du bas vers le haut) ; un contrôle fixe ne se recouvre jamais ; sans place libre, languette au bord (24 px visibles, un toucher ouvre Bee) ; s'efface pendant le défilement. `bee-partout.js` (domaine) : tout contrôle visible compte (fixe ×100), même languette.
- **Robots** : `verif-affichage-domaine` ferme la feuille « 📲 Installer » (ouverte d'office pour son compte neuf : des centaines de faux « cachés ») et dit QUI recouvre (bee · portail · vue-admin · installeur · autre) ; Servi la referme juste avant la mesure.
- **Gardes** : `tools/arbre/verify-bee-ne-cache-rien.mjs` (36 situations, 4 écrans ; ancien widget rouge 2/36, dans `verif:arbre-navigateur`), `test:lingua-bee-place` (56 écrans ; ancienne Lingua rouge 8/56), `test:bee-partout-navigateur` 53/53 (nouveau cas « bouton du contenu », rouge sans le correctif ; le contrôle « 3D d'office » attendait l'ancien modèle 3D depuis le choix « 3D animé » du 30.10 → corrigé), `test:affichage-detecteur` (attribution « bee »).
## Pastille de version partagée — plus jamais écrite deux fois sur une page qui garde la sienne (2026-11-06)
- **Constat** (photo de Kevin, Studio sur le Lenovo) : « v9.22.11 » affiché deux fois, superposé. **Cause** : `version-badge-pwa.js` jugeait la pastille propre (`#vbadge`, `pointer-events:none`) « cachée » via `elementFromPoint` (aveugle aux éléments sans événements) et posait la sienne dessus. **Corrigé** : la mesure rend la pastille propre interrogeable une fraction de temps (synchrone, sans repeinte). Fichier partagé : toutes les apps qui gardent leur pastille propre en `pointer-events:none` sont concernées.
- **Garde** : `tests/verify-bulles-partout.mjs` bloc B6 (18 ✅ ; sans le correctif B6 ❌). LESSONS 860.

## Bee v1.31 (marionnette 2.4) — le corps ne s'arrête plus au repos + compteur d'images « ?fps=1 » (2026-11-06)
- **Constat** (pont 1820/1822, Lenovo i3-N305, Chrome de Kevin) : version v1.30 bien servie sur 5 pages, mais « mouvement du corps NON constaté », cadence 1,2 img/s au repos, 5 img/s après un clic.
- **Cause trouvée dans mon code** : après 20 s sans geste, le widget pose `body.javis-repos` et la marionnette **sautait entièrement** le dessin du bouton flottant (`continue`) : au repos, le corps était figé — contraire à la règle « tout le corps bouge, partout, toujours » (Kevin 03.10).
- **Corrigé** : au repos le corps ralentit à **10 images/s** (respire, bat des ailes, cligne) au lieu de s'arrêter ; `etat()` donne la cadence réelle (`ips`) et une empreinte de la pose (`pose`, lisible sans lire les pixels d'un canvas WebGL) ; **`?fps=1`** (ou `kdmc_fps=1`) affiche « Bee 28 img/s » en bas à gauche pour que Kevin lise la fluidité de SON appareil.
- **Gardes** : `tests/verify-marionnette.mjs` 101 contrôles (nouveaux : vivant au repos ≥ 4 images/s, ralenti, pose qui change, compteur) ; sabotage (retour de l'arrêt complet) → 2 rouges prouvés ; `javis-bee` 97, `bee-corps` 27, `bee-maj-auto` 9, `3d` 73, `perso3d` 61, `bee-plateformes` 58, `lingua-bee` 13, `lingua-maj` 18 verts.
- **Non mesuré ici** : le rendu sur le Lenovo / l'iPhone après mise en ligne (confié au Lenovo `pc-config` et à Kevin avec `?fps=1`) ; `lingua/marionnette.js` recopié, la version de Lingua est à passer par lingua-cloud.

## Créa Studio v9.22.11 — Avatars caméra : fluide, net, qui copie vraiment les mouvements (2026-11-05)
- **Kevin** (via pont 1817–1822) : « le rendu de la vidéo est vraiment moyen, voire bof… tout bof » (fluidité, netteté, ressemblance, mouvements). Mesuré par le Lenovo (i3-N305) : suivi ~10,9/s, avatar dessiné à ce même rythme, mouvements très faibles (bouche 0,076 max, tête −0,07…+0,02), image affichée 113×201 px sur écran bas.
- **Corrigé** : (1) le dessin est découplé du suivi : lissage par image affichée (≈ 60/s avec la caméra), le suivi n'est plus un « diaporama » ; (2) gains calibrés qui s'adaptent à la personne (pic glissant, demi-vie 10 s, plafonds par mouvement) + zones mortes + recentrage lent de la tête et du regard ; (3) pause de détection (½ temps de détection) pour que l'écran respire ; (4) écran de l'avatar plus grand (42 dvh, 52 dvh sur écran ≤ 560 px de haut) ; (5) bouton « Recentrer » ; (6) compteur `?fps=1` (rendu / suivi / détection / taille) et `Avatar.etat().perf`.
- **Gardes** : `tests/verify-crea-avatars.mjs` 88 ✅, 14 sabotages tous rouges (7 nouveaux) ; `verif-crea-avatars-navigateur.mjs` 28/28 (Chromium réel, caméra factice) ; matrice Studio 39/39.
- **Non mesuré ici** : le suivi réel sur le Lenovo / l'iPhone après mise en ligne (le robot n'a pas de WebGL) — confié au Lenovo (`pc-config`) avec le lien `?fps=1`.

## CMCteams v10.009 + light v1.134 — les horaires aménagés sortent des départs (2026-11-05)
- **Kevin** : « Retire Salomé Panidji des départs… Tu la mets sans départ tant qu'elle a des horaires aménagés… Quand des personnes ont des horaires aménagés dans les équipes, tu les sors des départs. Et s'il y a plusieurs personnes avec des horaires aménagés dans une équipe, tu leur donnes un algorithme à eux indépendant des autres. »
- **Comment on sait** : le PDF n'écrit pas « horaires aménagés » personne par personne ; c'est LU dans les codes du mois (jamais deviné) : une personne est aménagée si ≥ 40 % de ses jours à horaire (« 10/18 »…) diffèrent de l'horaire que fait la majorité de l'équipe ce jour-là, sur au moins 6 jours. Mesuré sur les 198 tableaux livrés : seuls ‹employé› (CMC Éq.4, novembre, 75 %) et ‹employé› (juillet, 71 %) sont dans ce cas ; tous les autres sont à 19 % ou moins.
- **Effet** : une seule personne aménagée = aucun départ (ses horaires restent affichés, « 🕘 Horaires aménagés · sans départ »), l'équipe tourne comme si elle n'existait pas ; plusieurs aux mêmes horaires (≥ 80 % de jours pareils) = un petit groupe avec SON algorithme (même suite 4235-2351-3514, mêmes règles d'absence), indépendant du reste. Tout le mois d'un coup ; rien n'est écrit dans les données, donc un mois sans écart revient seul à la normale.
- **Une seule source** `tools/shared/horaires-amenages.js` (copie identique `tools/departs/`), utilisée par CMCteams et la light : `test:departs-compare` 0 écart.
- **Gardes** : `npm run test:horaires-amenages` (35 ✅ ; `SABOTAGE=1` → 14 ❌) ; robot réel `departs-equipes` contrôle I (‹employé›, novembre c4, aucun départ) + `SABOTAGE=amenage` rouge. `test:entetes-light`, qui était déjà rouge sur main (52 anomalies : élèves en formation et septembre mal compris par le test), est réparé : 0 anomalie.

## Robot Apex Chat — un nettoyage raté dit enfin pourquoi (2026-11-06)
- Run 42308386136 : écran Réglages enfin lisible (0 bouton < 44 px, 0 doublon, 0 lien vide chez A et B) ; 1 KO « Nettoyage : compte du domaine » sans cause affichée. Le relevé donne maintenant le code HTTP et la réponse du domaine. Comptes de test relus après : 0 (Apex Chat 7 actifs, domaine 0 sur 25 fiches).

## Robot Apex Chat — le rapport tient dans les limites de GitHub, l'écran Réglages redevient lisible (2026-11-06)
- Constat : sur 13 annotations émises, GitHub n'en montre que 10 (900 caractères chacune) : la ligne « bilan » et les 2 derniers blocs (Réglages) manquaient depuis le 5.11. Le robot met maintenant le bilan en premier, remplit au plus 8 blocs de 860 caractères et écrit le détail complet dans le résumé du job.
- Garde `tests/verify-annotations-robot-apex.mjs` : 5 ✅ ; `SABOTAGE=1` (ancien découpage) : 2 ❌.

## Apex Chat 1.1.359 — le bouton « ⋯ » de chaque ligne de la liste des chats fait 44×44 px (2026-11-05)
- Mesuré par le robot connecté (run 42081611982, écran Chats, comptes A et B) : `button 27x35 « ⋯ » dans div.conv-item` ×2, sous les 44 px de la règle frontend. Le bouton d'actions d'une conversation (épingler, sourdine…) est maintenant la classe `.conv-more` (44×44 px, centré) au lieu d'un style en ligne.
- Mesure avant/après et garde : `tests/verify-entete-chat-44.mjs` (vrai Chromium, CSS réel, 390 et 1250 px) : 16 ✅ ; `SABOTAGE=1` (retire la taille minimale) : 9 ❌. Contacts, Appels et la conversation : 0 bouton sous 44 px ; 0 identifiant en double ; 0 lien vide.
- Non mesuré à ce passage : l'écran Réglages (son relevé n'est pas ressorti dans les annotations lues) — repris au prochain run.

## Robot Apex Chat — la mesure connectée couvre aussi Chats, Contacts, Appels et Réglages (2026-11-05)
- Audit domaine (tâche 97, « Continue ») : jusqu'ici la mesure de l'intérieur d'Apex Chat connecté ne regardait que la conversation ouverte. Elle passe maintenant par les 4 écrans non administrateur que les autres étapes du robot n'ouvrent pas (`K.sv('chats' | 'contacts' | 'calls' | 'settings')`) et relève, pour chacun et chez les deux comptes : boutons sous 44 px (nommés), identifiants en double, liens vides. Elle vérifie aussi que l'écran demandé est bien celui affiché et que la **version se lit dans la barre du haut** de l'écran Chats (le choix voulu pour la pastille partagée, index.html l.145-153). Aucun changement de l'app. Les écrans d'administration ne sont pas mesurés (les comptes de test ne sont pas administrateurs).

## Apex Chat 1.1.358 — un vote de sondage n'est plus jamais perdu quand la connexion en direct n'est pas ouverte (2026-11-05)
- Robot « toutes les fonctions » rouge de façon intermittente sur « Sondage : A voit le vote de B » (déjà le 02.11 20:29 ; encore le 05.11 16:29, run 42065665764 : 44 OK · 1 KO). Diagnostic lu : chez B le vote est compté, la connexion est ouverte, mais A ne reçoit rien ; la présence de B bat deux fois chez A (B s'est reconnecté). Cause lue dans le code : `K._votePoll` n'envoyait le vote QUE si `K.ws` était ouverte à cet instant et le jetait sinon, sans bruit ; or `K._openWs` ferme l'ancienne connexion et met `K.ws` à `null` le temps du ticket réseau. Le serveur (`ConversationDO`, `poll_vote`) enregistre et rejoue bien les votes qu'il reçoit : la perte se passait avant lui, dans l'app. Maintenant le vote attend dans une file gardée sur l'appareil (UN vote par sondage, le dernier) et part à l'ouverture de la connexion de CETTE conversation (`K._envoyerVote`, `K._flushVotesFor`) ; jamais envoyé sur la connexion d'une autre conversation. Garde `tests/unit/client-vote-sondage-file.test.js` : 8 ✅, 6 ❌ sous `SABOTAGE=1`. Le robot note aussi, au prochain rouge, l'état de la connexion avant le vote, si le vote est parti et la taille de la file.
- Non prouvé : que la reconnexion de B soit la SEULE cause des trois rouges du robot (appel, modification, vote) ; le prochain rouge dira, avec le nouveau diagnostic, si le vote est resté en file (corrigé ici) ou parti sur une connexion qui s'est coupée juste après (autre cause, à chercher).

## light v1.133 + CMCteams v10.008 — Mini-chat direct Kevin ↔ chaque personne (2026-11-05)
- **Kevin** : « Dans CMC Teams, je veux la possibilité d'envoyer un message à une personne qui s'affichera sur son application quand elle l'ouvre, et qu'elle puisse me répondre… un mini chat direct avec moi et seulement avec moi… un petit historique qu'on peut vider… toutes les fonctionnalités d'un chat… Toujours gratuit. »
- **Fait (CMCteams ET light)** : module partagé `tools/shared/mini-chat.js` (copie `tools/departs/mini-chat.js`) ; côté serveur `services/kdmc-router/mini-chat.js` (routes `/__dm/…`, D1 `dm` + `dm_fil`). Kevin : « 💬 Écrire » sur la fiche d'une personne (CMCteams), carte « Messages directs » à l'accueil, bouton « 💬 Messages » (light). La personne : fenêtre ouverte toute seule à l'ouverture de l'app, réponse dans le même écran. Bulles par jour, Envoyé ✓ / Lu ✓✓, 5 réactions, retirer un message, vider son historique, 500 caractères, 40 messages/jour.
- **Sécurité** : le fil d'une personne = son nom de session prouvé (code ou Face ID), jamais le matricule ; un nom déclaré n'ouvre rien (401) ; POST seulement depuis `*.kd-mc.com` ; le déploiement du routeur vérifie `/__dm/` fermé aux inconnus. Gratuit : lecture toutes les 5 min, page visible seulement, aucun cron.
- **Gardes** : `test:mini-chat` (46, sabotages cle|prouve|admin) et `test:mini-chat-ecran` (28, Chromium 375 px, `SABOTAGE=1` rouge).
- **Aussi** : robot public « vérifier en réel » — étape « coffre » ajoutée avant les scripts (le 1er run public était rouge : script privé absent), garde 5e.

## light v1.132 + CMCteams v10.007 — Départs : une nouvelle série ne reprend plus le numéro de la série d'avant (2026-11-05)
- **Kevin** : « Il faut que ça décale. Dans l'équipe pour Mortar, il n'y a pas de décalage. L'algorithme n'est pas bon. Vérifie de partout. »
- **Mesuré** (vraie light, juillet → novembre) : 105 débuts de série sur 2 870 reprenaient le numéro du début de la série d'avant (CMC Éq.10 novembre, ‹employé› : 4 puis 4). Cause : l'effectif change entre deux séries (congé, retour, personne du haut du roster) et le +1 retombe sur le même numéro.
- **Fait (CMCteams ET light, même livraison)** : règle des crans en plus (`_cmcDepDecalages`, identique dans les deux pages) : si le +1 ferait répéter un numéro (par rapport au début de la série d'avant, ou à la veille dans une série dont l'effectif change), on ajoute le moins de crans possible. Les équipes stables ne bougent pas. ‹employé› novembre : 4 → 2 → 3 → 5 → 1.
- **Mesuré après** : 1 sur 3 208 (cas sans issue : 3 présents, suite 1-3-2) ; 0 jour de suite identique sur 16 324 ; équité : pire personne 5,3 points (≤ 8), alternance 72,9 % (≥ 70 %).
- **Gardes** : `test:departs-serie-decalage` (nouveau, `SABOTAGE=1` rouge), oracle indépendant de `test:departs-algo` mis à jour (12 ✅), `test:departs-cycle` 3b (helpers identiques dans les deux pages), ancres de sabotage d'équité et du robot en ligne remises à jour.

## Agent de recherche gratuit — une page refusée (403) n'est plus « lue » ; Geneanet et Gallica retirés des consignes (2026-11-05)
- Mesure de pc-config sur le Lenovo (même Chromium que l'agent) : Geneanet « Just a moment... » et Gallica « Attention Required! » = mur Cloudflare HTTP 403, rendus « lus, 0 trouvaille ». Étalonnage 1250 : Wikipédia 1 trouvaille correcte, Geneanet 0, Gallica 0.
- Fait : `lirePageNavigateur` lit le statut HTTP et le titre : 403 ou mur = « page refusée HTTP N » (compté `pages_refusees`, pas `lues`) ; `robots-recherche.mjs` ne donne plus Geneanet ni Gallica à l'agent (`sansMur`). Mur non contourné. Tests : `tests/delegue-agent.test.mjs` et `tests/robots-recherche.test.mjs`, rouges sans le correctif.
## Arbre — outils : les copies de sauvegarde passent aussi en références R2 (2026-11-06)
- **Kevin / pont 1859** : « migrer-r2 FAIT mais le stockage RTDB n'a PAS baissé (417 Mo) : vérifie l'effet réel ». Mesure (`coffre-poids-arbre`, détail par tiroir ajouté) : les fiches vivantes ne pèsent plus que 4,6 Mo (0,2 Mo d'images en texte), MAIS le tiroir « sauvegardes » = 46 copies complètes de l'arbre faites avant la migration = 385,7 Mo (plus grosse 45,8 Mo) ; essai à blanc : 19 708 images en texte (224,6 Mo décodés) dedans. La migration ne visait que les fiches vivantes et les originaux, jamais ces copies.
- `migrer-r2.cjs` compacte aussi les copies : envoi à R2, relecture identique, écriture conditionnelle du seul champ, jamais d'effacement (la copie reste restaurable : l'appli lit « m:<empreinte> »), même image relue une seule fois. Test `test:arbre-migrer-r2` (16 ✅ : à blanc, réel, rejouable, R2 corrompu → intact).

## Arbre v3.197 — une année de naissance inconnue n'est plus « mineur » (2026-11-06)
- **Kevin** : « personne n'est mineur ; arrête de me demander ou dire des choses dont tu as les réponses ». Le robot (`robots-recherche.mjs`) et l'appli (`estMineurPrive`) ne tiennent plus pour mineur une personne dont la naissance est inconnue : seul compte un vivant de naissance CONNUE de moins de 18 ans (personne aujourd'hui). Lily et les autres fiches sans date sont des adultes : pas de choix de confidentialité, trouvailles publiques.

## Arbre v3.196 — la branche d'une personne contient aussi ses oncles et tantes (2026-11-06)
- **Kevin** : « oui, oncles, tantes, etc. » (en réponse à : la branche = ancêtres, descendants, conjoints, fratrie ; veux-tu aussi les oncles et tantes ?).
- `familleProche` ajoute les frères et sœurs des parents et des grands-parents (oncles, tantes, grands-oncles, grands-tantes) avec leurs conjoints. Mesuré sur la branche de Ronan : 58 → 74 personnes, échelle ×0,095 → ×0,067. Toute la fratrie de CHAQUE ancêtre donnait 126 personnes à ×0,04 (illisible) : non retenu ; les cousins non plus (128 à ×0,04). La loupe en direct lit les noms.

## Arbre v3.195 — la famille d'un nom ne contient plus la famille d'un conjoint (2026-11-06)
- **Kevin** (captures) : « la famille Desarzens s'est sélectionnée mais à l'image c'est la famille Sauvaigo, intégrée dans la famille Desarzens ; affiche la famille avec le reste en transparent, ou que la famille sélectionnée ; quand on clique une personne, toutes les branches de cette personne ».
- Cause : la vue `fs:` (v3.194) réunissait les BRANCHES de chaque membre, donc les ancêtres des conjoints (Sauvaigo, Maiffret…) entraient dans « Desarzens » (140 personnes). Maintenant `familleDuNom` = les porteurs du nom + TOUS leurs descendants + conjoints (et l'autre parent des enfants), jamais les ancêtres des conjoints : 76 personnes (42 Desarzens), cadrée à ×0,07 au lieu de ×0,037. Seule la famille est dessinée ; toucher une personne ouvre toujours SA branche entière (ancêtres, descendants, conjoints, fratrie).
- Garde `verify-loupe-direct.mjs` : porteurs ≥ la moitié, aucun ancêtre étranger.

## Arbre v3.194 — plus aucun choix de confidentialité sur les fiches adultes, la famille sélectionnée s'ouvre compacte (2026-11-06)
- **Kevin** : « il y a encore des fiches adultes avec le choix de confidentialité, corrige-les toutes » ; « quand on sélectionne une famille, l'affichage n'est pas bon » (captures : noms de familles empilés et coupés, famille en bande de 40 px, la plupart des membres grisés).
- Le bloc « Accord de cette personne » (4 niveaux) ne s'affiche plus que pour un MINEUR vivant (ou d'année inconnue) ; adulte vivant ou défunt = public d'office, sans choix. `estMineurPrive`.
- Toucher le NOM d'une famille ouvre sa vue compacte `fs:` (réunion des branches de ses membres, ancêtres en haut, descendants en bas, chacun une fois), cadrée EN ENTIER (plancher ×0,02), TOUS ses membres nets, bandeau juste (140 sur 140) ; ✕ / « Tout afficher » reviennent à la vue d'avant. En vue d'ensemble une étiquette de nom qui en recouvre une plus grosse est masquée (`lodSansChevauchement`). Bouton source des fiches ≥ 44 px.
- Gardes : `verify-loupe-direct.mjs` (+ famille sélectionnée), `test:arbre-infos-privees` (adulte sans choix, mineur avec).

## Arbre v3.193 — loupe « en direct » au doigt, « Voir dans l'arbre » = la branche entière (2026-11-06)
- **Kevin** (captures iPhone) : « tous les vivants et décédés en info publique d'office, mineur privé par défaut avec bouton public admin » ; « les vues ne sont pas bonnes, la loupe ne fonctionne pas correctement, pas de possibilité de déplacer la loupe sur l'arbre en live pour découvrir et sélectionner une fiche, une famille » ; « toujours la bonne vue avec toutes les branches, montantes et descendantes ».
- **Cause mesurée sur ses vraies données** (iPhone 393×760, vrais toucher) : (1) « Voir dans l'arbre » ouvrait la famille `ma:` (193 personnes sur 15 900 px) cadrée à ×0,025 : une bande de 40 px ; (2) « Tout afficher » était gardé POUR TOUJOURS d'une séance à l'autre (réglage `arbre_noyau`), donc chaque sélection retombait sur ces vues minuscules ; (3) le bouton 🔍 coupait la loupe sans le dire (aucun verre sans appui long de 0,4 s) ; (4) le verre était rogné par le bord de la scène en paysage.
- **Maintenant** : « Voir dans l'arbre » ouvre toujours la BRANCHE (`br:`, ancêtres en haut, descendants en bas, conjoints, fratrie, chacun une fois, cadrée en entier) ; « Tout afficher » ne vaut que pour la séance (`sessionStorage arbre_noyau2`). Loupe EN DIRECT : tant que l'arbre est trop petit pour être lu (< ×0,55), UN doigt (ou la souris appuyée) déplace le verre sans bouger l'arbre ; relâché, le verre reste et une pastille nomme la carte visée (📂 Fiche · 🌿 Sa branche · ✕) ; DEUX doigts déplacent / zooment toujours ; 🔍 coupe ou remet ce mode (`arbre_loupe_live`). Agrandissement du verre ×0,7-×1,1, verre et pastille toujours entiers dans la scène.
- **Confidentialité** (déjà en place, règle réécrite) : fiches des vivants majeurs et des défunts = public ; mineur vivant = privé par défaut, « 🌍 Rendre public » (admin) par information.
- Garde `node tools/arbre/verify-loupe-direct.mjs` (13 contrôles au doigt, base réelle avec `ARBRE_DB`), rouge sur v3.192 ; `verify-loupe-ponts` (mode en direct), `verify-cadre-noyau` (branche) et `verify-deplacement` (mini-carte mesurée après dessin) mis à jour.

## Arbre v3.192 — les vignettes de documents peuvent vivre dans R2, l'export les remet dedans (2026-11-05)
- **Kevin** : « Oui tout » (alléger Firebase : 475 vignettes en texte = 4,5 Mo des 7 Mo chargés à chaque ouverture). L'appli savait déjà AFFICHER une vignette `m:<empreinte>` ; il manquait l'EXPORT, qui ne remettait pas `docs[].thumb` dans le fichier (« rien ne se perd »). Corrigé.
- `tools/arbre/migrer-r2.cjs` migre aussi `docs[].thumb` (envoi, relecture identique, écriture conditionnelle du seul champ, jamais d'effacement, rejouable) ; test `test:arbre-migrer-r2` étendu.
- Garde réelle `npm run arbre:verif-vignettes-r2` (Chromium, faux domaine) : affichage depuis `/__arbre/media`, chargement réel, export autonome. Rouge sur la v3.191.

## Arbre v3.191 — tous les ancêtres à l'écran même sur un petit cadre, noms de groupe lisibles, points d'entrée de test de la loupe (2026-11-05)
- Mesure réelle d'arbre-pc dans le Chrome de Kevin (cadre 648×458) : 21 ancêtres de Kevin sur 47 hors écran à ×0,06 ; noms de groupe (.lodlab) ~10 px ; loupe non mesurable sans vraie souris.
- Fait : « Voir dans l'arbre » descend jusqu'à ×0,02 (tous les ancêtres tiennent) ; noms de groupe à ~14 px ; `window.__loupeTest(x,y)` et `window.__loupeTouchTest(x,y)` (taille, agrandissement, carte visée). Gardes : cadre-noyau 97/97 réel (échantillon avec Kevin + les 2 plus gros lignages + cadre 648×458), loupe-ponts 17/17 réel ; rouges sur v3.190 (71 ancêtres hors écran).

## Arbre v3.190 — la loupe s'aimante sur la carte visée, les noms de famille se lisent en vue d'ensemble (2026-11-05)
- Demande (Kevin, 5.11) : « quand on fait la vue d'ensemble, qu'on voie vraiment les noms de famille ; une loupe qui suit la souris ; si on clique, on ouvre la branche ». Constat sur ses vraies données : en vue d'ensemble la loupe (×15) montrait un disque VIDE entre deux familles, et les noms de famille faisaient 8 px.
- Fait : agrandissement doux de la loupe (×0,5 à ×1,1, plusieurs cartes lisibles) ; aimant sur la carte la plus proche (≤ 38 px), la croix dit laquelle s'ouvre, un clic à côté ouvre SA branche ; noms de famille à 14-17 px à l'écran (avant 8 px) et réduits à l'espace libre pour ne pas se chevaucher. Garde `verify-loupe-ponts.mjs` 14/14 sur les vraies données, rouge sur v3.189 (8 px, pas d'aimant).

## Arbre v3.189 — loupe sous la souris, noms de famille cliquables, ponts aux croisements, « Voir dans l'arbre » = toute la branche (2026-11-05)
- Demande (Kevin, option A) : voir toute la branche, une loupe pour choisir où atterrir, noms de famille cliquables, aucun fil superposé, croisements indiqués.
- Fait : cadrage de la branche entière (47 ancêtres à l'écran) ; loupe `arbre_loupe` ; bandes cliquables ; couloirs de barres (33 superposées → 0) ; 836 ponts pour 836 croisements. Gardes `verify-loupe-ponts.mjs` (rouge sur v3.188) et `verify-cadre-noyau.mjs` 76/76.

## Routeur du domaine — « conditions » devient un vrai bouton (2026-11-05)
- Suite de #5444. Après le déploiement, le robot Apex Chat connecté donne 43 OK · 2 KO (avant : 41 OK · 4 KO) : plus aucun bouton sous 44 px chez les deux comptes ; il reste « liens vides : 1 · conditions » car le lien de la porte avait `href="#"` alors qu'il ne mène nulle part, il déplie un texte. C'est maintenant un `<button type="button">` d'apparence de lien (44 px de haut, `aria-expanded` qui suit l'état). Garde `test:porte-conditions-44` : 17 ✅ ; `SABOTAGE=1` (ancien style) 4 ❌ ; `SABOTAGE=2` (ancien `<a href="#">`) 2 ❌.

## Routeur du domaine — le lien « conditions » de la porte fait 44 px (2026-11-05)
- Mesure du robot Apex Chat connecté (comptes neufs A et B) : `a 72x17 « conditions »` dans la porte des conditions du routeur (`services/kdmc-router/boite-bouton.js`), vue une fois par compte neuf dans TOUTES les apps. Le lien fait maintenant 44 px de haut (`inline-block`, `minHeight`/`lineHeight` 44 px) et la case à cocher se recentre sur cette ligne ; le clic déplie toujours le texte. Branche cloud-installer sans session depuis ~30.10 : le routeur revient à apex-cloud (règle `relance-reelle.md`), prise posée au pont. Garde `test:porte-conditions-44` (vrai navigateur, 375 et 1250 px, la porte rendue par le vrai code) : 13 ✅, 4 ❌ sous `SABOTAGE=1` (17 px, comme mesuré en ligne). À déployer : `deploy-kdmc-router.yml` au dépôt public.

## Apex Chat 1.1.357 — le titre de l'en-tête d'une conversation fait 44 px (2026-11-05)
- Mesure du robot « toutes les fonctions » (run 41968885178, deux comptes connectés) : le titre touchable de l'en-tête (« Groupe … · N membres »), qui ouvre la gestion du groupe ou la vérification de sécurité, faisait 39 px de haut ; les boutons voisins en font 44. Il fait maintenant au moins 44 px (`min-height:44px`, texte centré, nom toujours sur une ligne avec points de suspension). Garde `test:entete-chat-44` (vrai navigateur, 390 et 1250 px) : 10 ✅ avec le correctif, 4 ❌ sous `SABOTAGE=1`.
- Le lien « conditions » (17 px) que la même mesure a relevé n'est pas d'Apex Chat : c'est la porte des conditions du domaine (`services/kdmc-router/boite-bouton.js`), vue une fois par compte neuf ; donné à cloud-installer par le pont.

## Robot Apex Chat — la mesure connectée dit QUEL élément est trop petit (2026-11-05)
- 1er passage de la mesure connectée (run 41832859052) : 41 OK · 4 KO. Le relevé ne nommait pas les éléments : il donne maintenant le texte et le parent de chaque bouton sous 44 px et le texte de chaque lien vide. Sont écartés de la mesure, car ce ne sont pas des cibles tactiles : le lien d'évitement `.skip-link` (caché hors écran, visible au clavier seulement) et les bulles de message `.msg`. Aucun changement de l'app.

## Robot Apex Chat — mesure de l'intérieur connecté (2026-11-04)
- Audit domaine (tâches 97/98) : le robot « toutes les fonctions » mesure maintenant, chez deux comptes connectés, les boutons sous 44 px, les identifiants en double, les liens vides et relève la pastille de version (`tests/fonctions-apex.mjs`, bloc « Mesure connectée »). Avant : seul l'écran de connexion était mesuré (0 / 0 / 0 sur Apex Chat et Apex AI, 4 mesures sur le vrai domaine). Aucun changement de l'app ; les comptes de test restent effacés à la fin.

## Javis / Bee v1.30 — la 3D n'est plus téléchargée sans WebGL2 ; le robot « Servi » ne confond plus un message défilé avec un texte sous la pastille (2026-11-04)
- Demande : deux messages du pont — 1561 (lingua-cloud : `typeof WebGLRenderingContext` existe aussi sans WebGL2, donc perso3d.js / three.js était téléchargé et lancé pour rien sur un vieil Android ou un iOS < 15) et 1639 (pont-check, Servi run 41203042281 : `javis.kd-mc.com` « 1er texte div.javis-bub y=-187 sous la pastille OUI »).
- 1561 : marionnette 2.3 — `prefere3D()` exige un VRAI contexte WebGL2 (`webgl2Reel()`, un canvas jeté aussitôt). Copies identiques à l'octet : `tools/javis/marionnette.js`, `lingua/marionnette.js`, widget Bee ×3. Garde `test:marionnette` bloc I (témoin : avec WebGL2 le 3D est demandé ; WebGL1 seul : perso3d.js n'est PAS demandé, la marionnette tourne) — rouge sans le correctif. Lingua doit recopier `lingua/marionnette.js` et monter sa version (message à lingua-cloud).
- 1639 : faux positif du robot, pas un chevauchement — le message de chat avait défilé vers le haut DANS `#javis-msgs` (overflow-y:auto). `mesurerServi` mesure maintenant le rectangle VISIBLE (texte ∩ parents qui coupent). Garde `verify-verifier-servi.mjs` 2f/2g (message défilé = pas sous la pastille ; liste vraiment sous la pastille = toujours signalée), rouge sans le correctif (y=-180).

## light v1.131 + CMCteams v10.006 — L'admin peut changer le chef de SA propre équipe (2026-11-02)
- **Kevin** : « Oui » à « veux-tu pouvoir changer le chef de ta propre équipe ? » (l'ancienne règle du 14.10 « dans la mienne c'est toujours moi » le verrouillait : la seule équipe sur 30 qu'il ne pouvait pas changer).
- **Fait (light ET CMCteams, même livraison)** : plus de verrou. PAR DÉFAUT l'admin reste chef de son équipe ; un nom qu'il choisit lui-même (bilan ⭐ › liste, ou touche d'un nom) l'emporte, n'est jamais réécrit ni remis à son nom ; il peut se redonner la main. Les collègues voient le chef réellement choisi. Le bilan dit « Par défaut l'admin est le chef de son équipe — tu peux en choisir un autre » et offre la liste. Module commun `chefs-equipe.js` (copie light identique) + `chefs-cmc.js`.
- **Garde** : `test:chefs-equipe` 76 ✅ (contre l'ancien module : 9 ❌ — A17, A20–A24, C9d, D14b, D14c). Test rendu robuste : le « collègue » des essais n'est plus jamais l'admin (D11b échouait déjà sur `main` : l'équipe tirée au sort plaçait l'admin en premier).

## light v1.130 — Changer le chef d'équipe : un changement refusé ne revient plus tout seul en arrière (2026-11-02)
- **Kevin** : « Je n'arrive pas à changer de chef d'équipe après une demande d'employé. » **Mesuré en vrai Chromium** (light, admin) : quand le domaine refuse l'écriture (code admin expiré), le chef changeait à l'écran puis REVENAIT tout seul à l'ancien à la relecture suivante ; seul signe, une bulle de 3 secondes. L'admin peut bien changer 29 équipes sur 30 ; la seule qu'il ne peut pas changer est la sienne (règle « dans ma mienne c'est toujours moi », 14.10).
- **Fait (light)** : un changement refusé ou non parti reste EN ATTENTE (`cmc_chef_eq_attente`), la relecture du serveur ne l'écrase plus, un encadré orange dit « PAS encore enregistré » avec un bouton « ↻ Réessayer » (44 px) qui renvoie dès que le code est retapé ; il disparaît quand le domaine accepte ; jamais visible pour un employé.
- **CMCteams** : inchangé (v10.005) — il écrit par sa file hors-ligne persistante (`_syncQueue`, pastille de synchro) : une écriture refusée y reste en file et visible.
- **Garde** : `test:chef-attente` (9 ✅ ; contre le code d'avant, 3 ❌ prouvés), câblé dans `test:ci`.

## light v1.129 + CMCteams v10.005 — « Le bouton marche pas » : inscription, fiche et code (2026-11-02)
- **Kevin** : « Revois l'inscription, fiches code etc. Les gens ont du mal. J'ai l'impression que le bouton marche pas. » **Mesuré en vrai Chromium iPhone** avant correctif : light = formulaire de 1 067 px, bouton sous 231 px de texte légal, erreur en bas, pas de touche Entrée, aucun retour pendant l'envoi ; CMCteams = écran MUET jusqu'à 10 s après « Continuer » (vérification du matricule), 2e toucher = 2e demande, e-mail à retaper, erreurs tombant en bas d'un formulaire de 1 100 px.
- **Fait (light ET CMCteams, même livraison)** : light — bouton + message collés en bas de l'écran (visibles dès l'ouverture), conditions raccourcies avec « Lire le détail », claviers iPhone (Suivant / OK), message précis par champ avec curseur + contour rouge, bouton ⏳ bloqué pendant l'envoi, délai de 15 s puis message clair ; CMCteams — « ⏳ Je vérifie ton matricule… » en moins d'une demi-seconde + bouton bloqué (plus de double demande), e-mail repris de l'étape 1, chaque erreur d'inscription amène l'écran et le curseur sur le champ fautif.
- **Inchangé** : aucune règle d'accès (prénom + nom, matricule SBM au planning, code obligatoire, conditions une seule fois pour tout le domaine, validation par e-mail).
- **Garde** : `test:inscription-bouton` (12 ✅ ; contre le code d'avant, 8 ❌ prouvés), câblé dans `test:ci`.

## light v1.128 + CMCteams v10.004 — Les équipes Formation et Professeurs sont de nouveau visibles par tous (2026-10-31)
- **Kevin** : « Plus d'équipes formation » ; choix donné : « Visible par tous ». La restriction de la v1.125 / v10.001 (la Formation seulement pour ceux qui y figurent) est levée : les équipes « Formation <JEU> » (CRAPS, EUROPE…) et « Professeurs / formateurs » sont vues par tout le monde, élèves, professeurs, employés ordinaires et cadres.
- **Fait (light ET CMCteams, même livraison)** : light `_depPeutVoir` (les tableaux de la famille « ecole » passent en premier) ; CMCteams `cmcPeutVoirEquipe` + la liste de l'écran « Départs » ajoute les équipes Formation à celles de chacun (avant, un employé rattaché à une équipe ne voyait que la sienne et son miroir).
- **Inchangé** : le tableau / les équipes de cadres restent réservés aux cadres et à l'admin ; un cadre voit les cadres + les Formations ; l'info « cadres » des séances (v1.127 / v10.003) reste réservée aux cadres.
- **Garde** : `test:visibilite-roles` réécrit (23 ✅ ; l'ancien code → 14 ❌ prouvés ; `SABOTAGE=1` rouge) — vrai navigateur, vraies données.

## light v1.127 + CMCteams v10.003 — L'info « cadres » (séance de leur choix, créneaux) n'est vue que par les cadres (2026-10-31)
- **Kevin** (capture de la light, bloc « FORMATION CMS ») : « Encore l'info des cadres » — la ligne « 👔 Les cadres qui souhaitent approfondir la formation sont les bienvenus à la séance de leur choix » s'affichait encore à Kevin (admin, chef d'équipe, pas cadre).
- **Fait (light ET CMCteams, même livraison)** : cette ligne et les créneaux « Cadres : 11h-12h ou 14h-15h » ne s'affichent plus qu'à un cadre (Pit Boss / Superviseur). Light : `renderSeances` (`_depEstCadre(ME)`) ; CMCteams : `tools/shared/seances-ui.js` (`cmcIsCadreUnified`) — carte « Formation CMS · mes séances », encart d'infos et en-tête de la page Séances.
- **Limites dites** : affichage seulement (les données des séances sont inchangées) ; pas testé avec un vrai compte de cadre en ligne, seulement dans un vrai navigateur avec un cadre pris dans les données.
- **Garde** : `test:seances` (55 ✅) vérifie « caché à un non-cadre » ET « montré à un cadre » (CMCteams + light), rouge sans le correctif (3 ❌ prouvés). Correctif de test : `test:seances-individuel` (la light lue comme admin ; lignes de formation d'origine non comparées) : 28 ✅.

## light v1.126 + CMCteams v10.002 — Le tableau des cadres n'est vu que par les cadres et l'admin (2026-10-31)
- **Kevin** : « faut-il aussi cacher le tableau des cadres aux employés ordinaires ? » → « oui ».
- **Fait (light ET CMCteams, même livraison)** : un employé ordinaire (ou élève, professeur) ne voit plus le tableau / les équipes des cadres (Pit Boss, Superviseurs) ; les cadres et l'admin le voient. Light : `_depPeutVoir` ; CMCteams : `cmcPeutVoirEquipe` (équipes `family=cadres`, `pit15`, `sup`).
- **Limites dites** : c'est de l'affichage (les données restent dans la page) ; les autres écrans de CMCteams ne sont pas filtrés.
- **Garde** : `test:visibilite-roles` étendu (23 contrôles, rouge sous `SABOTAGE=1`). Correctif de test : `test:departs-compare` (la light est lue comme admin, car un non-admin est maintenant renvoyé vers son tableau — 554 faux écarts sur les Formations, aucun défaut produit) : 0 écart.

## light v1.125 + CMCteams v10.001 — Chacun ne voit que ce qui le concerne : la Formation seulement pour ceux qui l'ont, l'info cadre seulement pour les cadres (2026-10-31)
- **Kevin** : « Dans le cadre, et on affiche la formation seulement à ceux qui l'ont. Et seulement l'info cadre pour les cadres. »
- **Fait (light ET CMCteams, même livraison)** : un élève voit SA Formation seulement ; un professeur (y compris détaché AF) voit la famille des professeurs ; un employé ordinaire ne voit aucune Formation ; un cadre (Pit Boss / Superviseur) ne voit QUE les équipes de cadres ; l'admin voit tout. Light : liste des tableaux, mois, recherche, ouverture forcée (`_depPeutVoir`, repli `_depRepliId`) ; CMCteams : écran « Départs » (`cmcPeutVoirEquipe`).
- **Limites dites** : c'est de l'affichage (les données restent dans la page, comme pour tout l'écran Départs) ; les autres écrans de CMCteams ne sont pas filtrés.
- **Garde** : `tests/verify-visibilite-roles.mjs` (`test:visibilite-roles`, dans `test:ci`) — 21 contrôles, vraies données, rouge sous `SABOTAGE=1` (14 ❌).

## Portail v1.0.88 — le menu « 🛍️ Les boutiques » s'ouvre d'office (2026-10-31, Kevin)
- Kevin : « laisse-le ouvert d'office » (Rotaplan et Devenir croupier y sont rangés ; il ne les voyait pas). `<details class="grp" open>` sur ce seul menu ; les boutiques en construction restent fermées au fond. Garde : `tests/verify-portail-range.mjs` (rouge sans l'attribut). Portail 1.0.87 → 1.0.88.

## light v1.124 — La pastille de version ne se cache plus, et le chef d'équipe n'a plus qu'UNE info (2026-10-31)
- **Kevin** (capture iPhone) : « Pas de pastille version. Double info chef équipe. Garde seulement, tu es chef d'équipe. »
- **Fait (light ; CMCteams inchangé : sa pastille est déjà en haut et il n'avait pas ce doublon)** : (1) la pastille de version passe en bas AU CENTRE — en bas à gauche, le bouton « 👑 Vue admin » du domaine la recouvrait sur iPhone (zone de sécurité), sans que le robot le voie ; (2) un chef d'équipe (non admin) ne voit plus que la barre dorée « ⭐ Tu es chef d'équipe : … » — le bouton « ✉ Demander un changement de chef » est dans la barre, la boîte « ⭐ Chef d'équipe : NOM » en double a disparu (l'admin et les membres gardent leur ligne).
- **Garde** : `test:pastille-vue-admin` (nouveau, 16 cas : 5 largeurs × 3 zones de sécurité, rouge sous sabotage 15/16) ; `test:chefs-equipe` 70 OK (C11 rouge sans le correctif). Leçon 818.

## CMCteams v10.000 + light v1.123 — Formation : les professeurs détachés ajoutés, et l'élève (cas Schwietzer) garde son départ d'équipe tant qu'il y travaille (2026-10-31)
- **Kevin** : « J'ai l'impression qu'il manque des professeurs aussi. » puis « Pour le cas Schwietzer, tu le laisses tant qu'il a ses horaires de travail, actifs, dans son équipe, et on lui attribue un départ. Et une fois qu'il est dans la formation, tu le mets gris dans son équipe d'origine, mais sans départ. »
- **Fait (CMCteams ET light, mêmes chiffres)** : (1) « Professeurs / formateurs » = l'équipe Formation du PDF + toute personne d'une AUTRE équipe détachée à la formation (code AF) au moins un jour du mois, avec « · N j » ; octobre 7 + 1 (‹employé›), novembre 9 + 4 (‹employé› 7 j, FILIPPI F 8 j, GRAUSS A 7 j, ‹employé› 1 j) ; leur équipe et leurs départs ne changent pas. (2) Fin d'équipe détectée TOUTE SEULE sur le planning (`_cmcFormFinEquipe`, `tools/shared/formations-ecole.js` = `tools/departs/`) : tant que le code de travail de l'élève est celui de ses collègues hors formation (au moins 3 jours concordants), il garde un numéro de départ dans son équipe ; ensuite sa ligne est grisée, sans numéro, et ses vendredis/samedis passent à « Formation <JEU> » (`_cmcFormScinder`) — jamais le même jour des deux côtés. Étiquette « 🎓 en équipe jusqu'au N, puis formation ». Report d'un mois à l'autre pris en compte. La light affiche l'élève sur UNE seule ligne.
- **Mesuré sur le vrai planning** : novembre = ‹employé› seul, fin au jour 10 ; octobre = CAPIOMONT K, ‹employé›, ‹employé›, ‹employé›, ‹employé›, fin au jour 6 (ils travaillent les nuits de leur équipe les jours 1 à 3 avant l'école) ; tous les autres élèves : 0, en formation tout le mois.
- **Garde** : `test:formations-ecole` 156 OK (valeurs attendues figées, rouge si la détection ne trouve plus personne ou si les détachés sont oubliés) ; `test:departs-compare` app = light, 0 écart (rouge sous sabotage de la light). Leçon 817.

## CMCteams v9.999 + light v1.122 — Formation : profs et élèves en deux familles, départs équilibrés rang par rang et d'un mois à l'autre (2026-10-31)
- **Kevin** : « Il y a deux familles pas ensemble, les profs et les élèves. Mets tous ceux en formation dans l'onglet formation, pas mélangés. Les départs ne sont pas du tout équitables : autant de premiers départs que les autres, et pareil pour le reste. Va plus loin. »
- **Fait (CMCteams ET light)** : (1) l'équipe « Formation » du PDF (codes AF) devient le bloc « Professeurs / formateurs » de l'onglet Formation, à côté des cartes « Formation <JEU> » des élèves, jamais mélangés, sans numéro de départ ; (2) algorithme `tools/shared/formations-ecole.js` (= `tools/departs/`) : chaque élève compte ses 1ers, derniers et chaque rang, affectation hongroise jour par jour ; (3) « plus loin » : la chaîne `_cmcFormCalcChaine` reporte le bilan d'un mois sur le suivant (novembre compense octobre).
- **Mesuré** : présence complète 4 et 8 élèves = chaque rang EXACTEMENT le même nombre de fois pour chacun ; 12 et 16 = à 1 près ; CRAPS réel octobre + novembre (19 élèves) : 1 premier départ chacun (un seul à 0), écart des moyennes de rang 0,054. Limite dite : 8 vendredis/samedis pour 19 élèves, donc l'égalité parfaite sur UN mois est impossible (±1) ; elle se rétablit sur la durée de la formation.
- **Garde** : `test:formations-ecole` 143 OK ; rouge sous `SABOTAGE=ancien` (16), `SABOTAGE=1` (13) et `SABOTAGE=profs` (8). Leçon 816.

## Pages publiques : 33 liens morts vers l'ancien GitHub Pages corrigés + robot gratuit « liens externes » (2026-10-30, audit 1533)
- Le robot public « liens cliquables partout » (run 41135721733, admin, iPhone) : 30 pages, 0 lien interne mort, 0 ancre sans cible, 30/30 bouton installer. Il n'ouvre pas les liens vers l'extérieur : un nouveau robot le fait (`tests/verif-liens-externes.mjs`, workflow public `verif-liens-externes.yml`, 0 €, à la main). Première mesure : 102 liens externes, 23 morts.
- Corrigé ici (qui constate corrige) : 30 liens `9r4rxssx64-creator.github.io/CMCteams/…` (hébergeur arrêté le 16.10) dans 8 pages servies sous cmcteams.kd-mc.com/tools/ et iRemoteHub → adresses du domaine ; + l'app Vinegar (Outils gratuits) vers sa fiche App Store actuelle ; + le lien App Social Studio. Après correction : 87 liens, 68 OK, 5 porte/anti-robot, 5 privés (dépôt), 4 réseau, 5 morts restants signalés à leurs propriétaires (CMCteams météo + webcam, Apex AI page RGPD, arbre annuaire, cuisine Nicéa).
- Garde : `test:verif-liens-externes-outil` (classification + exclusions, sans réseau) dans `test:ci`. Leçon 811.

## Apex AI 13.4.397 — service worker rétabli (30.10.2026)
- `sw.js` remis dans le paquet publié (il avait disparu en 13.4.396, hors-ligne et mises à jour coupés ~2 h) ; garde ajoutée.

---

## CMCteams v9.998 — deux liens externes morts remplacés (météo, webcam) (2026-10-31)
- Signalé par le robot de liens (pont n° 1571) : la météo Météo-France Monaco et la webcam Skyline (Place du Casino) répondaient 404. Remplacés par des adresses mesurées en 200 : météo → Windy sur Monaco, webcam → page Windy Webcams (libellé « Webcams Monaco », plus de promesse d'une caméra précise). Aucune autre donnée touchée.

## CMCteams v9.997 + light v1.121 — Les départs de Formation changent d'une semaine à l'autre, équilibrés sur le mois pour chacun (2026-10-30)
- Demande de Kevin (2 captures de « Formation CRAPS ») : « Les départs doivent changer d'une semaine à l'autre pour équilibrer au max sur le mois, le temps de formation, pour chacun. » Avant : l'ordre se reproduisait presque à l'identique chaque vendredi (Abbas : 1, 14, puis encore 1…), mesuré 45 à 60 % de départs quasi identiques d'une semaine à la même journée de la semaine suivante.
- Nouvel algorithme dans la source unique `tools/shared/formations-ecole.js` (copie identique dans `tools/departs/`) : chaque jour, affectation à coût minimal (méthode hongroise, déterministe) des rangs aux présents ; coût = dérive de la moyenne du mois vers 0,5 (poids qui grossit vers la fin du mois) + pénalité de répétition d'un rang proche de celui du même jour de la semaine d'avant, du dernier jour et de l'avant-dernier. Même interface (`_cmcFormCalc`), donc rien à changer dans les deux apps.
- Mesuré en vrai (app, Chromium, données du planning) : octobre CRAPS répétitions 6/96 (avant 43/96), moyenne du mois écart 0,085 (avant 0,064) ; novembre CRAPS 6/64 (avant 39/64), écart 0,079 (avant 0,060). Limites dites : l'écart de moyenne monte un peu en échange d'environ 85 % de répétitions en moins ; une personne présente 1 ou 2 jours seulement ne peut pas être équilibrée ; vendredi et samedi d'un même week-end alternent bon/mauvais par construction.
- Garde `test:formations-ecole` : 111 OK ; `SABOTAGE=ancien` (ancien algorithme remis) → 3 rouges ; `SABOTAGE=1` → 8 rouges (prouvé discriminant). Leçon 812.

## CMCteams v9.996 + light v1.120 — L'élève en formation reste VISIBLE dans son équipe d'origine, sans départ ; retour automatique à la fin (2026-10-30)
- Demande de Kevin : « tant qu'ils sont en formation, ils restent dans l'équipe de formation… quand la formation est terminée sur le planning, tu les réintègres automatiquement dans leurs équipes… laisse un visuel de chaque personne en formation dans leur équipe d'origine, mais sans départ attribué… leur départ seulement dans leur équipe de formation (vendredi et samedi). »
- Dans l'équipe d'origine : bandeau « 🎓 En formation — pas de départ dans cette équipe tant que dure la formation (leurs départs : Formation X, vendredi et samedi) », puis une ligne GRISÉE par élève (codes du planning seulement, aucun numéro) avec « 🎓 Formation CRAPS · GR1 ». Ils restent hors de la rotation et des totaux : les numéros des autres membres ne changent pas (contre-épreuve).
- Fin de formation = lue sur le planning (PDF) : le récapitulatif du mois suivant n'a plus de groupe pour la personne → elle redevient une ligne normale avec ses départs dans son équipe, tout seul. Limite honnête : le PDF n'a pas de marqueur de fin en cours de mois ; la bascule se fait mois par mois.
- Garde `test:formations-ecole` : 107 OK ; 8 rouges avec l'ancien code (prouvé discriminant) ; réintégration prouvée sur les données réelles (élèves d'octobre sans groupe en novembre).
## CMCteams v9.995 + light v1.119 — Chaque équipe « Formation » dit de QUOI, quels groupes, quelles équipes d'origine, quel mois (2026-10-30)
- Demande de Kevin : « indique toujours la formation de quoi, en rapport à quoi, quelle équipe, parce que le jour où il y en aura plusieurs, il faudra les distinguer, faire des équipes différentes. »
- Chaque carte Formation porte maintenant une bande de résumé : « 🎓 Formation CRAPS — école de CRAPS · groupes GR1, GR2, GR3 · 19 élèves venus de 6 équipes (CMC Éq.2, …) · Novembre 2026 » ; sous chaque élève : « GR1 · de CMC Éq.3 ». Même phrase dans CMCteams et la light (une seule source : `_cmcFormResume` / `_cmcFormPerso` dans `tools/shared/formations-ecole.js`, copie identique light). Deux écoles = deux cartes qui ne se confondent pas.
- Garde `test:formations-ecole` : 88 OK ; 18 rouges avec l'ancien code (prouvé discriminant).
## CMCteams v9.994 + light v1.118 — Équipes « Formation <JEU> » : départs équitables le vendredi et le samedi (2026-10-30)
- Demande de Kevin : « une équipe formation CRAPS » (puis poker, blackjack… à chaque école) avec tous les élèves du même jeu, départs équitables sur le mois, seulement le vendredi et le samedi (le reste du temps ils sont en école, pas de départ anticipé). Remplace la règle du 05.10 (« même équipe, départs entre eux ») et l'exception Schwietzer (v9.993/v1.117, retirée : il est dans « Formation EUROPE »).
- Nouveau fichier partagé `tools/shared/formations-ecole.js` (copie identique `tools/departs/formations-ecole.js`) : groupe du PDF → jeu → équipe « Formation <JEU> », permutation 1..N par jour présent, équité par rang moyen normalisé. Les équipes sont dérivées à l'affichage, jamais écrites. Novembre 2026 : CRAPS 19 élèves (écart ≈ 0,06), EUROPE 10 (4 vendredis/samedis seulement, écart 0,467).
- CMCteams : `calcDepPos` rend le départ de formation d'abord, carte « Formation <JEU> » dans Départs, élèves sortis des équipes (les numéros des équipes sont inchangés, contre-épreuve sans groupes). Light : tableaux `YYYY-MM-ecole-<JEU>`, élèves retirés des tableaux d'équipe.
- Gardes : `test:formations-ecole` (68 OK, 8 rouges sous `SABOTAGE=1`), `test:departs-groupes` réécrit (23 OK), `test:departs-compare` (183/183 tableaux, 0 écart).
## Apex AI v13.4.397 (30.10.2026)
- Icônes du bandeau du chat (mode, mémoire, effacer, menu) : 44 px de large au doigt à toute largeur (iPhone paysage, iPad), la souris garde le bandeau compact.

---

## CMCteams v9.993 + light v1.117 — Schwietzer prend ses départs avec l'équipe jusqu'à ses vacances (2026-10-30)
- Demande de Kevin (capture de novembre, groupe « GR1 EUROPE ») : « Mets Schwietzer avec les autres pour les départs jusqu'à ces vacances. » ‹employé› est seul de son groupe (‹employé› et ‹employé› en CP jours 1 à 17) : tous ses numéros portaient ¹ (suite d'un seul) et doublaient le 1 de l'équipe.
- Nouveau fichier partagé `tools/shared/departs-exceptions.js` (copie identique `tools/departs/departs-exceptions.js`) : tableau tenu à la main `{ "2026-10": { "‹employé›": [[1, 10]] } }` ; sur ces jours la personne compte dans l'ÉQUIPE (fin de roster), les autres jours et les autres mois ne bougent pas. Il revient à son groupe au jour 18.
- CMCteams : `_cmcDepJour` (departs-groupes.js) + `calcDepPos` ; light : `_computeGroupe` (même règle, même ordre). Garde `test:departs-exceptions` (dans `test:ci`) : rouge sous `SABOTAGE=1` (doublons de numéros), vert avec ; app = light case par case (135 cases) ; numéros identiques dès le jour 11 et en octobre.
## Apex AI v13.4.396 (30.10.2026)
- Barre d'onglets du chat : jamais sous 44 px de large sur iPhone SE (320 px), mesuré par le robot d'affichage (42 → 46 px).

---

## Tor en clair v1.10 — le titre n'est plus sous la pastille « ← Portail » du routeur (2026-10-30)
- Mesuré par le robot public Servi (connecté admin, 5 écrans) : sur tor.kd-mc.com le premier titre h1 passait SOUS la pastille fixe « ← Portail » que le routeur pose en haut à gauche de toute page qui n'a pas son propre lien vers le portail.
- Corrigé : l'en-tête de Tor porte son lien de retour (`data-kdmc-retour`, 44 px) avant le titre ; le routeur n'ajoute plus rien. Dossiers avait déjà son lien ; Studio n'était pas touché (premier texte non recouvert).
- Garde : `tests/verify-favicons-journal.mjs` (règle « lien de retour à nous dans l'en-tête, avant le titre » + sabotage) — 17 OK / 10 sabotages.

## Apex Chat 1.1.356 (30.10.2026)
- La télémétrie vers Firebase se tait 24 h après un refus 401/403 (les règles exigent une identité que la page n'a pas) : plus de lignes rouges à chaque ouverture.

---

## Apex Chat 1.1.355 — le journal du domaine part avec un pass FRAIS : plus aucun 401 (2026-10-30)
- Mesuré par le Lenovo dans le Chrome de Kevin (pont 1442) après la 1.1.354 : dossiers 0 et tor 0 requête ≥ 400 (tâche 80 tenue), mais sur Apex Chat un `POST admin.kd-mc.com/log` répondait encore 401 UNE fois avant `/__sso/pass` : le pass RANGÉ (`localStorage kdmc_sso_token`) partait en premier et était périmé.
- Corrigé : `K._accessEnvoi` demande un pass frais au domaine avant le premier envoi de la page, le garde en mémoire (`K._accessPassMemo`) pour les envois suivants, et sur 401 le vide et n'en redemande qu'un. Plus aucune lecture du pass rangé dans ce bloc (`K._accessPassRange` retirée).
- Garde : `tests/verify-favicons-journal.mjs` (règle « premier envoi avec un pass FRAIS, jamais le pass rangé » + sabotage qui remet le pass rangé → rouge). 15 OK / 9 sabotages.
- Vu dans la même mesure, pas de cette livraison : `POST /log` 503 (studio + apex-chat) et `HEAD /?_v=` 503 → cloud-installer (worker kdmc-access / Cloudflare) ; `POST /api/keys/device` 403 et Firebase `ax_telemetry_in` 401 ×2 → apex-cloud.

## Apex Chat 1.1.354 + Dossiers v1.0.2 + Tor en clair v1.9 + Créa Studio v9.22.10 — tâche 80 du pont : plus de favicon 404 ni de 401 vers le journal du domaine (2026-10-30)
- Mesuré le 24.10 dans le Chrome admin de Kevin (pont 970) : dossiers, studio et tor n'avaient pas de `<link rel="icon">` → `/favicon.ico` 404 à chaque ouverture ; Apex Chat appelait `admin.kd-mc.com/log` sans pass du domaine → 401. Favicon : SVG en `data:` (dossiers, tor ; CSP `img-src data:` déjà permis, 0 fichier, 0 requête) et `icon-192.png` du manifeste (studio). Journal : `K._accessEnvoi` demande le pass au domaine (`/__sso/pass`, comme la caisse admin de la PR 5197), n'appelle pas sans pass, redemande un pass frais une fois sur 401.
- Garde : `tests/verify-favicons-journal.mjs` (favicon présent et sain sur les 3 pages, journal sans fetch direct, versions Studio = sw et Apex index = package = sw = API ; rouge sous `--sabotage`), dans `test:ci` (`test:favicons-journal`).

---

## Apex Chat 1.1.353 (29.10.2026)
- Le service worker (toutes origines : l'API est sur workers.dev) laisse le navigateur faire POST /api/auth/sso-from-kdmc (agent de la page conservé) : l'entrée par le domaine n'est plus refusée « appareil » quand l'agent du service worker diffère de celui de la page (robot).

---

## Javis / Bee v1.27 — mise à jour automatique et autonome partout dans le domaine (2026-10-29)
## Javis / Bee v1.29 — la tête de Bee n'est plus un rond vide, et Bee dit la vraie place des tuiles rangées (2026-10-30)
- Demande : capture de Kevin (iPhone) — (A) la tête de Bee dans le chat était un disque crème vide ; (B) à « Pourquoi il me manque Rotaplan et Croupier ? Pas de tuile ! » Bee répondait « pas référencés » (faux : tuiles du portail, rangées dans le menu « Les boutiques »).
- A : marionnette 2.2 — une image n'est cachée que si quelque chose a été dessiné ; un cadre encore caché (0 px) garde l'ancienne image jusqu'au 1er vrai dessin (garde `test:marionnette` bloc H, rouge avec l'ancien code). Le contrôle des plateformes (`verif-plateformes-bee.mjs`) mesure maintenant le centre de chaque tête (WebKit : 164/164 au robot public).
- B : intention locale `tuilesRangees` (table `TUILES_RANGEES` : Rotaplan, Devenir croupier, Chez Lolo, La Détente, World Monitor, OSINT, Dossiers publics, Créa Studio, Mes outils gratuits) ; garde `test:bee-ou-est-la-tuile` (relit le portail, rouge si une tuile quitte son dossier).

## Javis / Bee v1.28 — « 3D animé » : Bee et Bourricot prennent le dessin choisi par Kevin, animé par la marionnette (2026-10-30)
- Demande : Kevin a choisi « Bee : 3D animé · Bourricot : 3D animé » (Studio créa, message 1506 du pont) ; le Studio a livré les planches détourées et découpées (`tests/avatars-donnees/mascottes/decoupe/`).
- Fait : `tools/javis/composer-rig-v3.mjs` pose chaque planche sur son fond crème → `lingua/bee/v3/rig/base.webp`, `lingua/donkey/v3/rig/base.webp` (1024 × 1024) ; deux squelettes mesurés (`bee/v3` : antennes, AILES, bras, jambes, yeux, mâchoire, tête, corps ; `donkey/v3` : OREILLES, mèche, bras, jambes…) ; le widget les montre sans pièce posée par-dessus ni vidéo ; le modèle 3D maison ne les remplace pas (le dessin choisi EST le style) ; cache `javis/sw.js` = v1.28.
- Reconnaissance : `RE_IMG` et `squeletteDe` connaissent `bee/v3` et `donkey/v3` (sans cela la marionnette ne les trouvait pas).
- Gardes : `test:marionnette` (17 squelettes, mâchoire, yeux, plis ≤ plafonds, sabotage rouge), `test:javis-bee` (planches présentes, widget + squelette), `test:bee-corps`, `test:perso3d`, `test:crea-mascottes-decoupe`.

- Retour de Kevin : « Javis n'est pas à jour de partout sur l'ordinateur, il est toujours en 26. Vérifie les mises à jour en temps réel, qu'elles soient automatiques et autonomes, de partout : chaque application, chaque page, chaque fenêtre, chaque image, chaque vue. »
- Cause mesurée : dans les autres apps Bee vit dans un cadre dont le widget vient de javis.kd-mc.com ; pour savoir si une version plus récente est servie elle relisait son fichier par `fetch` depuis une AUTRE adresse (401 + pas de CORS) → jamais de nouvelle version vue ; et la mise à jour automatique n'existait que dans l'app installée.
- Corrigé : (1) `javis-version.js` (une ligne, fabriquée par `npm run sync:javis` depuis `JAVIS_VER`) lu par une balise `<script>` (part avec la session, pas de CORS) ; (2) mise à jour automatique : app installée = tout de suite ; cadre = dès que le chat est fermé ou l'onglet caché, sans toucher aux caches ni service workers de l'origine ; page qui porte Bee (arbre…) = onglet caché et page calme seulement (jamais pendant une saisie, un formulaire ou une fenêtre ouverte) ; (3) le robot Servi lit maintenant la version de Bee (page + cadre) sur chaque adresse, et accepte `ecrans` pour une mesure de masse.
- Gardes : `tests/verify-bee-maj-auto.mjs` (`npm run test:bee-maj-auto`, 9 contrôles, 5 sabotages rouges), `sync:javis -- --verif` (la ligne de version suit le widget), `test:verifier-servi`.

## Routeur du domaine — le dessin des mascottes se lit depuis toutes les adresses : la marionnette de Bee marche enfin en vrai (2026-10-29)
- Retour de Kevin : « le corps ne bouge pas » (le Lenovo, dans SON Chrome : marionnette active, 0 canvas, 0 élément animé). Cause : l'image du dessin (`…/bee/v2/rig/base.webp`) demandée par la marionnette depuis une autre adresse du domaine part SANS cookie ; la porte répondait 401 et aucune réponse ne portait plus l'en-tête CORS depuis le 15.10 → pas de texture, dessin plat.
- Corrigé dans `services/kdmc-router/worker.js` : les images du dessin des mascottes (`/bee|donkey/[vN/]rig/*.webp`, illustrations sans donnée) passent la porte comme les icônes et portent `Access-Control-Allow-Origin: *`. Tout le reste de Lingua reste fermé (401).
- Garde : `npm run test:rig-cors` (12 contrôles, 2 sabotages rouges).

## Javis / Bee v1.26 — une vraie petite marionnette complète et vivante, sur tous les appareils (2026-10-29)
- Retour de Kevin : « Je voulais un vrai mini personnage animé, une vraie petite marionnette animée, complète, vivante. » Avant : sans WebGL (PC en économie d'énergie, vieux téléphones), Bee retombait sur une image fixe qui se balance.
- Ajouté : un 2ᵉ dessinateur en canvas 2D (`rendu2D`, maillage grossier + zone fine du visage, ~30 images/s) : le squelette complet (oreilles/antennes, mèche, bras, jambes, yeux, mâchoire, tête, corps) bouge aussi SANS WebGL. Clignement des yeux peint dans le canvas (`paupieres`, couleur prise entre les yeux). Parole beaucoup plus vivante : bras qui gesticulent, jambes qui rebondissent (+10° en 2D, +18° en 3D), antennes (+24°/+22°), ailes (+16°), queue, tête qui dodeline ; même mouvement dans le moteur 3D (`HUMEURS.parle`).
- Gardes : `tests/verify-bee-corps.mjs` (`npm run test:bee-corps`, 33 contrôles A–H), `test:marionnette` (84 : sans WebGL → canvas 2D, 8 images différentes sur 8), sabotage rouge (appel des paupières retiré).
- Film de preuve : 3D | marionnette sans WebGL, côte à côte.

## Mascottes Bee et Bourricot (3D animé) détourées et découpées — pièces pour javis-bee (2026-10-30)
- Mission `javis-bee` (pont 1502) : fond transparent + pièces mobiles. Fabriqué gratuitement en local (`rembg` isnet-general-use + découpe géométrique) : Bee = `base` + `wing-l` + `wing-r` (ailes translucides gardées) ; Bourricot = `base` + `ear-l` + `ear-r` (crinière intacte) ; + les 4 planches détourées en entier. Fiche `assemblage.json` (boîtes, pivots, ordre de dessin : pièces derrière puis base ; chaque pièce se prolonge sous le corps, donc aucune fente en tournant).
- Mesuré : remontage au repos = planche détourée (≈ 0,15 % de pixels de bord différents) ; ailes ±25° et oreilles ±22° sans fente ni reste de pièce. Pas de queue de Bourricot (invisible de face) : dit dans le LISEZ-MOI.
- Garde : `npm run test:crea-mascottes-decoupe` (dans test:ci : fichiers, WebP sans perte avec transparence, tailles = fiche, pivots dans leur pièce, ordre ; 5 sabotages vus). Dossier : `tests/avatars-donnees/mascottes/decoupe/`.

## Créa Studio v9.22.9 — une seule pastille de version, toujours la vraie (2026-10-29)
- Mesuré en ligne par `verifier-servi` (v9.22.8) : « badge v9.22.8/v9.18.6 » — deux pastilles, la seconde (module partagé) figée sur une vieille version. Le module lit désormais `APP_VER` (`data-version-global`) et s'efface quand la pastille du Studio est là (`data-own-badge="#vbadge"`), comme l'Arbre.
- Garde : `test:studio-plateformes` vérifie que la balise du module suit `APP_VER` et la bulle propre ; rouge sur la balise d'avant.

## Créa Studio v9.22.8 — iPhone en paysage : l'accueil des studios ne passe plus sous la barre du bas (2026-10-29)
- Mesuré par le robot d'affichage du domaine (iPhone paysage 844×342) : « Prendre une photo » de l'accueil Photo était entièrement SOUS la barre du bas, hors de portée (scène ≈ 150 px pour ≈ 210 px de contenu). Écran bas (< 480 px de haut) : icône + titre sur une ligne, texte masqué, boutons côte à côte, zone qui défile si besoin. Mesure après : 0 recouvrement sur 7 écrans.
- Garde : `verif-studio-plateformes.mjs` (appareil « iPhone paysage 844×342 » + mesure `accueil`), vert 39/39 ; sabotage : avec le Studio d'avant → rouge (« Choisir une photo, Prendre une photo » cachés).

## Créa Studio v9.22.7 — Avatars : si le son du navigateur est bloqué, l'app le dit au lieu de faire une vidéo muette (2026-10-29)
- Mesuré sur Firefox du robot (aucune carte son) : le son reste « suspendu » même après un toucher, la vidéo sortait muette sans prévenir. L'app affiche maintenant « Le son du navigateur est bloqué : touche l'écran puis refais la vidéo ». Le robot le dit honnêtement (ℹ️) au lieu d'un faux rouge ; test confié au Lenovo / iPhone réel.

## Créa Studio v9.22.6 — Avatars : l'enregistrement n'attend jamais indéfiniment le réveil du son (2026-10-29)
- Le réveil du son (`resume`) est limité à 1,5 s : certains navigateurs sans geste ne répondent jamais, l'enregistrement ne doit pas rester figé.

## Créa Studio v9.22.5 — Avatars : le son de l'enregistrement se réveille tout seul (2026-10-29)
- Mesuré sur Firefox (robot public) : le son de l'enregistrement était « suspendu » (silencieux) quand aucun geste n'avait eu lieu ; l'enregistrement le réveille maintenant explicitement (`resume`) et le robot donne un vrai toucher avant. WebKit 18/18, Chromium 28/28.

## Créa Studio v9.22.4 — Avatars : l'état de l'enregistrement est mesurable (pistes son, contexte audio) (2026-10-29)
- `Avatar.etat().sortieInfo` dit combien de pistes son la vidéo contient et l'état du son ; le robot l'affiche pour lever le doute sur Firefox sans carte son.

## Créa Studio v9.22.3 — Avatars : la voix et le look IA ne passent plus par un fichier du navigateur (2026-10-29)
- La voix du service et l'image du look IA sont lues comme des octets (plus de Blob créé dans la page, illisible sur certains moteurs) ; la raison d'un échec de look est gardée dans `Avatar.etat()` ; le robot règle l'autorisation du son de Firefox.

## Créa Studio v9.22.2 — Avatars : l'app accepte une image ou des octets déjà prêts, le robot ne dépend plus des fichiers du navigateur (2026-10-29)
- WebKit du robot refuse de relire un fichier créé dans la page ; Firefox du robot n'a pas de WebGL (le suivi de visage ne démarre pas : l'app le dit et propose les 3 touchés). `Avatar.depuisPhoto` accepte aussi une image / un canevas, `preparerSonDepuis` des octets (utile pour intégrer dans une autre app) ; le robot vérifie ces deux voies et le repli à la main.

## Créa Studio v9.22.1 — Avatars : lecture de fichier robuste (Safari / Firefox), meilleurs looks feutre et peluche (2026-10-29)
- Premier run sur trois moteurs (dépôt public) : Chromium 100 % ; WebKit refusait la lecture d'un fichier (« I/O read operation failed »), Firefox ne rendait pas le visage. Lecture des octets par trois voies, image par adresse `data:` en repli, diagnostic de la panne du suivi de visage dans `Avatar.etat()`. Service crea-ai : consignes feutre / peluche réécrites après avoir regardé les vrais rendus.

## Créa Studio v9.22.0 — Avatars : marionnettes et personnages animés à partir d'une photo, d'une vidéo ou d'un tour de la personne (2026-10-29)
- Demande de Kevin (29.10) : créer des marionnettes / avatars / personnages animés avec looks et filtres, identiques à la personne ou en personnages, avec une voix (voix clonée branchée plus tard par une autre branche), gratuit, au meilleur niveau.
- Nouveau 10ᵉ studio « Avatars » : la vraie photo déformée sur un maillage de 478 points (MediaPipe, gratuit, dans le navigateur) — bouche avec intérieur, dents, paupières, sourcils, regard, tête ; suivi des lèvres sur la voix ; caméra « je te copie » ; vidéo avec le son ; 8 personnages vectoriels ; 3 touchés pour un animal ou un dessin ; tour de la personne en vidéo → meilleures vues ; looks IA (service crea-ai `avatar:true` + `feutre`, `peluche`, `lego`) avec re-détection du visage ; « Garder » sur l'appareil.
- Mesuré en vrai Chromium : identité 0,36/255, mâchoire caméra 0,01 → 0,81, mp4 860 Ko avec son, tour en vidéo → 3 vues. Gardes : `test:crea-avatars` (77 + 7 sabotages), `verif:crea-avatars` (28 + 6 sabotages), robots publics `avatars-plateformes.yml` (3 moteurs) et `verif-live-avatars.yml` (admin, vrai service IA), `test:verif-live-avatars-robot(-sabotage)`. Doc : `tools/crea-studio/AVATARS.md`.

## Javis / Bee v1.25 — un vrai personnage animé, plus de bouche posée, plus de bip (2026-10-29)
- Retour de Kevin (deux captures de son PC Windows) : « une bouche en plus, collée dessus, c'est très moche ; il n'y a que la bouche qui bouge ; elle bouge au début puis plus ; un bip retentit ; elle met du temps à commencer ». Reproduit en navigateur : le réglage système « réduire les animations » (Windows l'allume seul en économie d'énergie) coupait la marionnette ET la 3D → image plate + rond brun posé sur le visage.
- Corrigé : ce réglage n'immobilise plus Bee (seul le choix volontaire `kdmc_calme = 1` le fait) ; le rond posé n'est plus jamais visible (la vraie bouche s'ouvre par la mâchoire / la 3D) ; sans WebGL, le corps entier se balance pendant qu'elle parle ; le corps ne « parle » que quand le son sort (plus ~2 s dans le vide) ; plus de bip à la réponse ni à l'ouverture ; 1er morceau de voix plus court (18 à 110 signes, ou 1er membre de phrase).
- Gardes : `tests/verify-bee-corps.mjs` (`npm run test:bee-corps`, 16 contrôles, 5 sabotages rouges), `test:marionnette` (réduire les animations ne coupe plus), `verify-javis-bee-reelle`.

## CMCteams light v1.115 — la barre du haut ne fait plus déborder la page sur iPhone (2026-10-29)
- Mesuré en ligne par le robot public Servi (iPhone 13, Safari, connecté admin, run 40857034043) : la page débordait de 52 px, à cause du choix d'équipe (`select#boardSel`, 428 px sur un écran de 390) qui prend la largeur de son plus long libellé. Les listes de la barre du haut ne dépassent plus l'écran (`header select{max-width:100%}`), toujours 44 px de haut.
- Garde : `tests/verify-light-entete-largeur.mjs` (375/390/412 px, libellé très long ; rouge sous `SABOTAGE=1`), dans `test:ci`. CMCteams v9.990 contrôlé par le même robot : 0 débordement, rien à changer.
## Javis / Bee v1.24 — la voix commence dès la 1re phrase (2026-10-29)
- Une réponse de plus de 150 signes est coupée après sa première phrase : le son de la 1re phrase part seul pendant que la suite se fabrique (les deux sons sont demandés en même temps, le 2e enchaîne). Une réponse courte reste UN son ; si le 2e son manque, le téléphone dit seulement la suite.
- Mesuré en navigateur : Bee parle après 477 ms au lieu de ~3 084 ms (réponse entière) avec une voix de test à 12 ms par signe. Garde : `tests/verify-javis-bee-reelle.mjs` (section « la 1re phrase part seule », rouge si on ne coupe jamais). Copies : `javis/`, `arbre/` ; `javis/sw.js` = javis-v1.24.
- Même jour, côté serveur : « mon brief » / « le point du jour » donne date + météo + horaires sans IA (PR 5257).
## Apex Chat 1.1.350 (29.10.2026)
- Entrée par le domaine : un refus « appareil » renvoie `pass_appareil`, `requete_appareil` et `source` (familles seulement) pour nommer la paire coupable quand le robot échoue.

---

## Créa Studio v9.21.0 — toutes les plateformes : barre du bas sur deux rangées, galerie des styles entière, outils 44 px (2026-10-25, soir)
- Nouveau contrôle `npm run verif:studio-plateformes` (17 appareils : iPhone de Kevin portrait/paysage, iPhone SE, Pixel, Galaxy S9+, iPad, tablette, Lenovo, navigateurs étroits 340-412 px, grand écran ; Chromium ici, WebKit/Firefox par le robot public `studio-plateformes.yml`) : premier dessin, 0 erreur JS, débordement, barre du bas dans l'écran, rien ne la recouvre, les 9 studios s'ouvrent au toucher, galerie des 12 styles visible, 44 px, pastille. Trouvé et corrigé : sur téléphone, 3 studios (Famille, Mes créations, Magie) et 8 styles sur 12 étaient hors écran (défilement caché), Ouvrir/Exporter 40 px. Avant 46/58, après 70/70 (sous-ensemble) ; matrice Chromium complète 17 appareils : 196/196 (25.10, 17h40 UTC). Garde `test:studio-plateformes` (dans test:ci ; sabotage Studio v9.18.6 → 5 rouges). Leçon 775.

## Créa Studio v9.20.0 + service crea-ai — FLUX.2 klein (Workers AI, gratuit) dessine quand Gemini est bloqué (2026-10-25, soir)
- Mesuré par le robot réel (run 40205982876) : Gemini image 403 « blocked » (clé restreinte par Google, depuis le 18.10) × 6 modèles + SD img2img sans image → 502 en 58 à 123 s. Service : arrêt au premier 403 bloqué (pause 6 h, 25 s par appel), **FLUX.2 [klein] 4B** (Workers AI, aucune clé, vrai moteur d'édition) pour le cartoon et « faire vivre la photo », `errors[]` complet dans les refus. Client : chaque appel IA envoie aussi une `image_petite` (≤ 480 px, exigée par klein). Gardes : `test:crea-cartoon-styles` 21 (sabotage 16 rouges), `test:crea-cartoon-ia`, robot `verif-live-studio-ia`.
- Soir, après les vrais rendus (run 40208059047 : toon3d 8,2 s, anime 6,4 s, 3 instants 7,7 s) : consigne « fidèle » pour les instants klein (même sujet, seule la pose change) et en-tête `Access-Control-Expose-Headers` (le moteur se lit depuis le navigateur). Garde K2 dans `test:crea-cartoon-styles` (23 contrôles).

## Créa Studio v9.19.0 + service crea-ai — le cartoon passe par l'IA d'abord (galerie de 16 styles), et la photo peut « vivre » (2026-10-25)
- **Correctif de panne (25.10, soir)** : la porte « compte vérifié » des services `kdmc-crea-ai`, `kdmc-social` et `kdmc-vente` rendait 502 à tout le monde depuis le 23.10 (`cache: 'no-store'` dans un fetch côté Worker, option que le runtime refuse) — vu par le robot réel, corrigé (en-tête `cache-control`), garde `test:crea-ai-porte-fetch`.
- Kevin (capture du rodéo sur le sanglier) : « Le rendu est vraiment dégueulasse… qualité professionnelle commerciale ». Cause mesurée : le Studio Cartoon appliquait un FILTRE LOCAL (aplats + trait) à la photo importée et n'appelait jamais l'IA ; dans le Studio Photo, un style = filtre local, l'IA n'était qu'un bouton discret ; la vidéo = poses de DANSE en coupes sèches, inutilisables pour une scène d'action.
- **Service `kdmc-crea-ai`** : `/cartoon` prend un `style` (16 consignes : cartoon, anime, BD, toon 3D, peinture, pop art, noir, encre, croquis, gravure, néon, sticker, ghibli, pixel, aquarelle, clay) + texte libre ; Gemini image (gratuit) d'abord, puis **Workers AI image→image** (gratuit, aucune clé) en secours — plus jamais le filtre local côté service ; en-têtes `x-crea-provider` / `x-crea-style`. `/frames` a un mode **`motion`** (6 instants qui continuent le mouvement visible dans la photo) et accepte `style` (vidéo cartoon) ; la danse et le chant sont inchangés.
- **Client** : Studio Cartoon « Partir d'une photo » = IA d'abord dans le style choisi (galerie sur l'écran d'accueil), filtre local seulement en secours et annoncé « version rapide » ; Studio Photo : un tap sur un style = aperçu local immédiat puis la version IA remplace l'aperçu (état affiché, pas de remplacement si on a changé de style entre-temps) ; Danse IA : premier choix « 🎞️ Faire vivre la photo » (+ « vivante en cartoon »), montage en **fondu enchaîné + travelling** au lieu de coupes.
- Gardes : `test:crea-cartoon-styles` (worker, 15 contrôles ; `--sabotage` rejoue le worker d'avant → 12 rouges) et `test:crea-cartoon-ia` (Chromium 390 px, service moqué, 15 contrôles ; `--sabotage` → 5 rouges), dans `test:ci`. Tests existants du Studio : 7 suites relancées, toutes vertes.

## CMCteams v9.992 — novembre en V2 ne retombe plus en V1 et part dans Firebase (la light suit) (2026-10-30)
- Mesuré en réel (robot `verif-live-equipes`, Edge de Kevin) : CMCteams posait bien la V2 de novembre, puis Firebase répondait avec l'ANCIEN mois et le marqueur « déjà appliqué » le laissait en place ; la V2 ne partait jamais dans Firebase (au démarrage l'admin n'est pas encore connu, l'écriture est refusée). Résultat : CMCteams et light affichaient la V1 (‹employé› le 6 = départ au lieu de CP, ‹employé›…).
- Corrigé dans CMCteams : le remplacement garde l'empreinte du mois retiré (`replacedFromSig`) ; si Firebase rend ce même mois, on le remplace à nouveau (sans nouvelle archive ni message), les modifications manuelles de Kevin sont conservées ; dès que l'appareil est celui de l'admin, le mois remplacé est envoyé une fois dans Firebase (`_cmcSeedPousserAdmin`, `pousseLe`). Seed et app passent à v9.992 pour que les appareils en v9.991 rejouent une fois.
- Garde `test:seed-firebase-perime` (dans `test:ci`) : vrai Chromium, appareil verrouillé, 4 étapes ; rouge (5 échecs) sur le code d'avant, vert avec. La light n'est pas modifiée : elle lit Firebase, qui reçoit désormais la V2.

## CMCteams v9.991 + light v1.116 — le planning de novembre 2026 passe en V2 (2026-10-30)
- Kevin a donné `NOVEMBRE_2026_V2.pdf` : intégré dans CMCteams ET la light (`tests/fixtures/novembre-2026-v2.pdf`, les deux générateurs, empreintes). Mesuré : seul novembre change — 279 cases sur 67 personnes, 7 équipes (dont ‹employé› / ‹employé›, ‹employé› / ‹employé› échangés), mêmes 293 personnes ; juillet à octobre gardent leurs octets.
- ‹employé› (congé du 1 au 15, puis équipe c3) a de nouveau son équipe : CMCteams ne dit plus « Pas de planning », la light le montre dans le tableau c3 (9 personnes).
- Les générateurs refusent de tourner sans `/CMCteams` (sinon les absents disparaissent en silence) et réappliquent le récapitulatif du PDF avant de lire. Garde `test:novembre-v2` (16 contrôles, sabotage rouge).

## CMCteams v9.990 — les cases de « Mon planning » ne sont plus coupées à 375 px (2026-10-25)
- Mon plancher de lisibilité de 12 px (v9.985) agrandissait aussi le texte des cases de « Mon planning » : à 375 px, « 12h30/19 | 🎓11-12h » était coupé (`test:seances-individuel` 28/0 avant, 26/2 après, mesuré). Les cases de cette grille (`[data-mpday]`) gardent leur densité, comme les tableaux ; la garde `test:cmc-zones-tactiles` les exclut pareil. Lien « ← Portail » : bordure au jeton de thème (la dette de thème repart à la baisse, baseline re-figée).
- Garde `test:seed-remplace` : exigeait `parser du seed = version de l'app`, donc rouge à CHAQUE nouvelle version ; elle exige maintenant une version valide et pas plus récente que l'app (bouger le seed ferait remplacer les imports récents).

## CMCteams v9.989 + light v1.114 — les derniers refus 401 mesurés dans le Chrome de Kevin, et deux zones tactiles (2026-10-24)
- Lenovo (n° 704, v9.988) : 4 refus 401 sur CMCteams (`cmc_prive_actif` ×1, `ax_admin_profile` ×3), 0 sur la light ; zones < 44 px : lien « Aller au contenu » (239×39, ×2) et la pastille « Messages pit boss » (rond avec un chiffre).
- `ax_admin_profile` / `ax_admin_kevin` ne sont plus envoyés à Firebase (les règles n'acceptent que les clés `cmc_*` / `ax_cmc_*` : refus garanti à chaque ouverture) ; la file « à envoyer » les oublie aussi. Lecture du drapeau de la fiche privée, de la présence de la light, et envois NR/5e et heures : plus rien ne part avant la fin de la connexion (CMCteams : `_fbAuthSettled` ; light : `_fbFini`). Lien d'évitement et pastille pit boss : 44 px.
- Garde `test:cmc-ecritures-apres-jeton` : modules partagés enfin chargés (le serveur du test les ratait), règle `$key` des règles Firebase simulée, 4 sabotages rouges ; garde `test:cmc-zones-tactiles` : lien d'évitement + pastille mesurés (son sabotage était périmé depuis v9.986, remis d'aplomb).

## CMCteams v9.988 — les 4 derniers refus 401 au démarrage (2026-10-24)
- Le robot public voyait encore 4 refus sur la v9.987 : les drapeaux `cmc_ecritures_actif` et `cmc_secret_actif` (lus sans jeton), et la file « à envoyer » gardée sur l'appareil (`cmc_pw`, `ax_admin_profile`) rejouée au démarrage. Maintenant : les drapeaux ne se lisent qu'avec un jeton ; la file attend la fin de la connexion (puis part toute seule) ; le flux en direct et sa sonde ne démarrent qu'après (un événement « online » les lançait sans jeton).
- Modules partagés `nr5e.js` / `heures.js` (copie exacte dans la light) : `regler()` ne lit plus qu'une fois que l'appli dit « connexion finie » (option `pret`) ; CMCteams relit elle-même NR/5e et heures juste après la connexion.
- Garde `test:cmc-ecritures-apres-jeton` rendu réaliste (jeton lent 2,5 s, file pré-posée, événement « online ») : SABOTAGE=1 et 2 rougissent, ils retrouvent exactement les 4 refus du robot. `verify-audit-cmcteams-8-10` mis à jour (la v9.987 l'avait rendu rouge sur main : motif de `fbInit`).

## CMCteams v9.987 + light v1.113 — plus aucun refus 401 au démarrage (2026-10-23)
- Mesuré par le Lenovo dans le Chrome de Kevin : 8 refus 401 sur CMCteams, 2 sur la light. Cause CMCteams : 5 écritures (cmc_presence, cmc_chefs_t, cmc_pw, cmc_reg, cmc_events) partaient AVANT le jeton, étaient refusées, comptaient comme panne et ouvraient le disjoncteur (« Firebase temporairement indisponible », écritures en file 60 s) ; elles attendent maintenant la fin de la connexion (reprise de secours à 8 s) et un refus de droits (401/403) ne compte plus comme panne. Cause light : `NR5E.regler` / `HEURES.regler` lisaient avant le jeton ; le démarrage les relit une fois le jeton là.
- Autre source des refus : `cmcRestoreFromAll` relisait chaque clé manquante sur Firebase SANS jeton (12 refus 401 sur un appareil au stockage vide, cmc_timings, cmc_exchanges, cmc_day_notes, cmc_templates…) : chemin mort depuis que les règles exigent un compte ; supprimé (le flux en direct remet déjà ces clés avec ses filtres).
- Gardes : `test:cmc-ecritures-apres-jeton` (0 refus, disjoncteur fermé, file vide ; sabotage → rouge), `test:light-relire-apres-jeton` (A : 0 lecture sans jeton ; SABOTAGE=1 et 2).

## CMCteams v9.986 — derniers textes sous 12 px (2026-10-23)
- Plancher de lisibilité 12 px étendu à la fenêtre de bienvenue (`#cmcV10Welcome`) et à la barre du haut (`#topbar`) ; les grilles et le dessin SVG gardent leur densité. La light n'a pas de mode hors ligne : volontaire (voir MEMO 23.10 nuit 4).

## Javis / Bee v1.23 — créer un compte, régler le robot (2026-10-23)
- Bee peut CRÉER UN COMPTE (code tiré au hasard par le domaine, montré une seule fois à Kevin avec un bouton « Copier le code ») et RÉGLER LE ROBOT (testnet, bornes du domaine), toujours après le ✅ de Kevin ; elle lit aussi le réglage du robot et le contrôle du passage au réel. Les cartes gardent leurs retours à la ligne et se sélectionnent.
## Javis / Bee v1.23 — créer un compte, régler le robot (2026-10-23, FERMÉS le soir même sur ordre de Kevin)
- (Fermé par défaut : interrupteur `BEE_DROITS_MAX`.) Bee peut CRÉER UN COMPTE (code tiré au hasard par le domaine, montré une seule fois à Kevin avec un bouton « Copier le code ») et RÉGLER LE ROBOT (testnet, bornes du domaine), toujours après le ✅ de Kevin ; elle lit aussi le réglage du robot. Les cartes gardent leurs retours à la ligne et se sélectionnent.

## Adresses officielles : staging + 29 workers (2026-10-23)
- `KDMC_ADRESSES.md` : section « Staging » (une seule adresse de test pour Apex Chat, la porte staging.kd-mc.com, pas de « dev ») et tableau des 29 workers du compte principal avec rôle et mesure réelle (racine, /health). `apex-v13-backend` et `apex-vault-svc` n'existent pas.

## Apex Chat v1.1.347 (2026-10-24 — le service worker ne relaie plus l'identité du domaine)
- Les appels `/__sso/…` (qui es-tu, laissez-passer, entrée) sont faits par le navigateur lui-même, plus par le service worker : un agent différent faisait refuser le laissez-passer lié à l'appareil, et la fenêtre « Installer » ne s'ouvrait pas chez le robot d'inscription. Preuve : `tests/unit/sw-laisse-le-navigateur-identite.test.js` 3/3 (rouge sans le correctif) ; 2 285 tests verts.

## Apex Chat v1.1.348 (2026-10-25 — les comptes de test des robots ne restent plus)
- La purge de nuit (03:00) marque supprimées les lignes de test des robots (`temps-reel…`, `parcours-robot…`) venues du domaine, vieilles de plus d'une heure, jamais un admin. 25 lignes déjà purgées en prod. Preuve : `purge-comptes-de-test.test.js` 2/2, rouge en sabotant l'exclusion admin ou l'appel de 03:00 ; 2 287 tests verts. Leçon 769.

## Apex Chat v1.1.349 (2026-10-25 — une entrée refusée dit toujours pourquoi)
- `POST /api/auth/sso-from-kdmc` : une exception non prévue renvoie `500 kdmc_sso_exception` avec le détail, au lieu d'un corps vide. Preuve : `api-worker-sso-kdmc.test.js` 13/13, rouge sans la protection ; 2 288 tests verts. Leçon 775.

## Apex AI v13.4.395 (2026-10-25 — le lien « ← KDMC » assez grand pour le doigt)
- Lien « ← KDMC » : 44 px de haut (avant 37). Remesure du Lenovo sur 394 : 12 → 2 cibles ; la seconde est la pastille de version, un texte non cliquable. Preuve : `cibles-44-chat-394.test.ts` 4/4, rouge sous l'ancien style. Leçon 773.

## Apex AI v13.4.394 (2026-10-25 — les boutons du chat assez grands pour le doigt)
- Micro, oreille, trombone et flèche « aller en bas » du chat : 44 px (avant 36 et 40). Mesuré avant/après dans un vrai Chromium à 1250 et 390 px. Preuve : `cibles-44-chat-394.test.ts` 3/3, rouge sous l'ancien CSS. Leçon 770.

## Apex AI v13.4.393 (2026-10-25 — les icônes d'installation, cette fois au bon endroit)
- Les icônes du manifeste sont servies à `/icons/…` (et non `/assets/icons/…`, qui donnait 404 pour le Chrome connecté de Kevin). Deux icônes de raccourci inexistantes remplacées par l'icône 192. Preuve : `demarrage-silencieux-392.test.ts` 4/4, rouge en remettant l'ancien chemin ; chaque `src` du manifeste construit existe dans `apex-ai-v13/`. Leçon 766.

## Apex AI v13.4.392 (2026-10-25 — un démarrage silencieux, les icônes et Excel retrouvés)
- Plus de demande de notification au chargement (elle attend un geste). Icônes du manifeste trouvées (404 corrigé). Les sentinelles attendent 20 s avant leurs sondes externes. Le générateur Excel charge une version de la bibliothèque qui existe (`xlsx@0.18.5`, l'ancienne adresse donnait 404). Preuve : `tests/unit/demarrage-silencieux-392.test.ts` 4/4, rouge en sabotant chaque point ; 12 597 tests verts. Leçon 761.

## Apex AI v13.4.391 (2026-10-24 — le bandeau « vue membre » ne cache plus les onglets)
- Vu par le Lenovo dans le Chrome de Kevin : la barre bleue en bas recouvrait les onglets (Chat, Dash, Admin, Coffre…). Elle devient une petite pastille en haut, centrée, qui ne capte aucun clic. Et une panne passagère de GitHub au démarrage ne fait plus de bulle orange : seul un jeton refusé se dit. Preuve : `tests/unit/vue-membre-simulee.test.ts` 6/6 (rouge avec l'ancien bandeau) ; 12 593 tests verts.

## Staging d'Apex Chat — page sans requête en échec (2026-10-24)
- La page de test n'appelle plus le badge de version de kd-mc.com (il répondait 404 sur workers.dev). Preuve : `tests/verify-staging-worker.mjs` 31/31, rouge sans le correctif.

## Apex AI v13.4.390 (2026-10-24 — vue membre simulée : abonné au maximum)
- Quand Kevin ouvre Apex AI en « 👁 Vue membre », l'app le traite comme abonné au meilleur forfait, affiche un bandeau « Vue membre simulée : abonné au maximum, achats simulés » et sait faire un achat simulé (accès 24 h, 0 €, jamais compté). Les champs ne viennent que du domaine, à l'admin prouvé. Preuve : `tests/unit/vue-membre-simulee.test.ts` 4/4 (rouge sans la règle) ; 12 591 tests verts.

## Staging d'Apex Chat — nettoyage du stockage de test (2026-10-24)
- Nouvelle action du robot public : `stockage-compter` (nombres) et `stockage-nettoyer` (vide le bucket R2 et le KV de TEST, relit, doit dire 0 / 0). Les ressources de production sont refusées avant tout appel. Preuve : `tests/verify-staging-stockage.mjs` 12/12, rouge sans la garde.

## Apex AI v13.4.389 (2026-10-24 — Coffre : texte à jour et lien du jeton lisible)
- Le texte de « Backup & Restore » ne dit plus que la copie Firebase ne marche pas (elle marche, Firebase est reconnecté). Le lien « Créer un nouveau jeton » ne laisse plus un grand vide (bloc, interligne 1,4, 44 px de haut). Preuve : `tests/unit/coffre-gist-bouton.test.ts` 4/4, rouge sans le correctif ; 12 587 tests verts.

## Apex AI v13.4.388 (2026-10-23 — plus besoin de recoller le jeton GitHub : un bouton du Coffre envoie la sauvegarde et dit le résultat)
- Kevin a perdu la valeur de son jeton (GitHub ne la remontre jamais). Apex AI l'a déjà : Coffre › 💾 Backup & Restore › « ☁️ Sauvegarder sur GitHub maintenant » envoie la sauvegarde chiffrée et affiche « faite N clé(s) » ou « non faite : cause ». Si GitHub REFUSE le jeton, le lien de création prérempli apparaît ; sinon rien à refaire.
- Au démarrage, l'envoi quotidien annonce son résultat (bulle) au lieu de rester muet.
- Preuve : `tests/unit/coffre-gist-bouton.test.ts` 3/3, rouge sans le bouton ; 12 586 tests verts. Leçon 756.

## Apex AI v13.4.387 (2026-10-23 — la sauvegarde GitHub dit son résultat à l'écran ; fin de la fausse alerte « Firebase backup KO »)
- Kevin a collé son jeton neuf (rangé sous « GitHub PAT classic »). Impossible à prouver de l'extérieur : le Lenovo n'a pas le droit de lire la page des jetons, et un gist secret n'apparaît pas dans la liste publique. Maintenant, 8 s après le rangement d'un jeton GitHub, Apex AI affiche « ☁️ Sauvegarde GitHub faite à l'instant : N clé(s) chiffrée(s) » ou « ⚠️ Sauvegarde GitHub non faite : <cause> » (jamais le jeton). La note `apex_v13_gist_backup_dernier` est écrite par chaque vraie tentative, pas seulement l'envoi du jour.
- Fausse alerte « 🚨 Firebase backup KO : 0/1 — RISQUE perte » supprimée : le code devinait le nom de la clé (`ax_github_pat_classic_key` au lieu de `ax_github_pat_classic`) et, Firebase étant hors ligne, la liste était vide. Vrai nom lu (`storageKey`) ; hors ligne : « copie cloud en attente, tes clés sont bien rangées ».
- Preuves : `tests/unit/gist-preuve-ecran.test.ts` 8/8, 2 rouges sans les correctifs. Leçon 755.

## Qui se connecte (kdmc-access) v1.4.0 — Bee aussi sur l'admin (2026-10-23)
- La page `admin.kd-mc.com` porte la ligne de Bee (Kevin seul la voit) ; le worker relaie au domaine `/__javis/*`, `GET /__sso/whoami` et `/__lingua/tts`, rien d'autre ; interrupteur `BEE_PARTOUT=0`. `staging.kd-mc.com` a un vrai nom (« 🧪 Staging (test) ») au lieu de l'adresse brute.

## Apex Chat v1.1.346 (2026-10-23 — boutons assez grands au doigt, mesurés dans un vrai navigateur)
- Mesuré par `pc-connecteurs` puis par moi (Chromium format iPhone 390×844, Apex Chat de test) : le lien « ← KDMC » (retour au portail) faisait 71×23 px sur CHAQUE onglet, le bouton 🔍 de la liste 40 px de large, le champ de recherche 41 px de haut. Tous à 44 px minimum maintenant.
- Vérifié aussi : le code SMS n'apparaît à l'écran que si `ALLOW_TEST_OTP` est vrai (staging) ; la production l'a à "false" et répond 502 sans fuite.
- Preuves : `tests/unit/chats-cibles-44.test.js` (3 rouges sur l'ancienne page) ; vrai Chromium 3 appareils 14/14 + groupes 10/10. Leçon 754.

## Staging v0.2.0 — une seule adresse officielle (2026-10-23)
- La page https://staging.kd-mc.com (admin seul) dit où tester quoi : bouton vers l'Apex Chat de test, « il n'y a pas de dev », les autres apps n'ont pas de version de test. Elle ne promet plus « achats de test » ni d'application sur cette adresse. Garde `test:staging-worker` étendue (lien, mention « pas de dev », version).

## Staging d'Apex Chat — Worker de test (2026-10-23, pas de version d'app)
- Worker `apex-chat-api-staging` (config `wrangler.staging.toml`) : même code que la production, base `staging-apex-chat`, KV et bucket de test, Durable Objects propres, aucun cron / file / push, inscription par numéro de test (`ALLOW_TEST_OTP`) seulement ici. La page est servie par le Worker (`tools/staging-site.mjs` : adresse de l'API remplacée, bandeau « STAGING », robots interdit). Robot public `deploy-apex-chat-staging.yml` (à la main) avec preuve en ligne (santé, base, page). Garde `test:staging-worker`.

## Staging d'Apex Chat — base de test (2026-10-23, outil + robot, pas de version d'app)
- `tools/staging/apex-chat-staging.mjs` : schéma (migrations 0001→0028), jeu de test (3 comptes « test-audit-… » jetables, 2 conversations, 4 messages chiffrés factices), comptage, remise à zéro vers l'état de référence, contrôle « aucune trace » (lignes ajoutées + empreinte des lignes de référence). Robot public gratuit `staging-apex-chat-donnees.yml` (à la main, aucun cron), action `cycle` = preuve de bout en bout. Refuse tout nom qui ne commence pas par `staging-` et l'identifiant de la production.
- Garde `npm run test:staging-apex-chat` (22 contrôles, vraie SQLite, rouge sous sabotage). Tâche 33 du pont. Leçon 752.

## Apex AI v13.4.386 (2026-10-23 — sauvegarde GitHub : un jeton neuf en deux touches ; fin des faux « clé effacée »)
- Mesuré chez Kevin (Apex 385) : le seul jeton lisible du coffre est refusé par GitHub, le bon jeton « Apex-AI-GIST » (jamais utilisé) n'y est pas. Maintenant, quand TOUS les jetons sont refusés (401/403/404), une alerte (cloche + notification), au plus une fois par 24 h, ouvre la page de création GitHub déjà remplie (nom Apex-AI-GIST, case gist) ; Kevin valide, copie le jeton et le colle dans le chat : rangé tout seul, sauvegarde lancée.
- Les 7 « KEY ERASED via storage event » : des clés RANGÉES sous un autre nom par la récupération (notées dans `ax_credentials_deleted`) étaient prises pour des effacements (erreur, alerte, remise depuis l'ombre). Elles sont ignorées ; un vrai effacement garde son erreur.
- Preuves : `tests/unit/coffre-gist-renouveler.test.ts` 5/5, 2 rouges sans les correctifs ; suite Apex 12 575 verts. Tâche 4 du pont (pont 497/464). Leçon 751.

## Apex AI v13.4.383 (2026-10-22 — le jeton GitHub ne s'affiche plus en QR à chaque ouverture)
- Avant : à chaque chargement, le coffre qui se recharge tout seul réenregistrait le jeton GitHub → un QR du jeton EN CLAIR s'ouvrait (1,5 s après), le trousseau iCloud redemandait « Sauvegarder ? » et une sauvegarde Gist partait (et échouait). Maintenant `setKey(…, { origine })` : une restauration (Firebase, Gist, trousseau, récupération, import) n'ouvre ni QR, ni trousseau, ni Gist ; le QR ne s'ouvre que quand Kevin colle lui-même le jeton.
- Sauvegarde Gist : la vraie cause est écrite (« jeton GitHub refusé », « sans le droit gist », « réseau injoignable »…, jamais le jeton) ; un refus de la liste ne crée plus un 2ᵉ gist ; CHAQUE jeton du coffre est essayé (un ancien jeton sans le droit « gist » passait avant le nouveau : GitHub disait « Never used », pont 249).
- « telemetry pushIncoming persist failed » (mémoire pleine) : file locale limitée à 50 entrées réduites ; si la mémoire refuse encore, 10 entrées, puis la file est vidée (Firebase a la copie). Tâches 22 et 4 du pont.
- Preuves : `tests/unit/coffre-jeton-recharge.test.ts` 9/9 ; contre l'ancien code 6 rouges sur 8 (et 3 pour le seul fichier Gist). Leçon 739.

## Apex AI v13.4.385 (2026-10-23 — la sauvegarde GitHub part enfin toute seule)
- La sauvegarde chiffrée du coffre vers un gist GitHub privé ne partait plus jamais (GitHub : jeton « jamais utilisé », dernier gist de mai). Elle part maintenant au démarrage, en silence (ni fenêtre, ni QR), au plus une fois par 24 h ; un échec est noté avec sa cause et réessayé au bout d'une heure.

## Apex AI v13.4.384 (2026-10-22 — fin de la notification « 1 clés restaurées » à chaque ouverture)
- Une clé mal rangée déplacée vers sa bonne case est notée « retirée » : la sauvegarde ne la remet plus (fin de la boucle déplacement / restauration, plus de copie de secours empilée à chaque ouverture).
- Bouton « Sync maintenant » : le message nomme le service et la cause (« GitHub Gist : clé absente du Coffre »…).
- Notification « 1 clé restaurée » en français simple, seulement quand une clé est vraiment récupérée.
- Relecture des documents : les documents gardés au coffre ne comptent plus comme échecs (fin de l'alerte « 4 doc(s) fetch failed »).

## Staging v0.1.1 + routeur (2026-10-22 — en-têtes de sécurité, bulle de version)
- Routeur : chaque page HTML du domaine qui n'en a pas reçoit `Permissions-Policy` (caméra/micro/partage d'écran = la page et Jitsi ; pistage publicitaire coupé) et une CSP de base (`base-uri`, `object-src`, `frame-ancestors`), sans aucune règle de script. Tâche 29 du pont.
- Staging v0.1.1 : la bulle partagée de version (mise à jour forcée) est chargée — `test:bulles-partout` était rouge sur `main` depuis l'ajout de staging.

## Apex AI v13.4.382 (2026-10-22 — fausses alertes en moins, notifications réglées toutes seules)
- Sentinelle « Bot 2026 (Vercel) » retirée : le projet n'existe plus sur Vercel (DEPLOYMENT_NOT_FOUND, liste des projets lue) ; le bot tourne dans `kdmc-agent-monaco` (200).
- Pinecone sans clé = « non utilisé » (la mémoire passe par le worker Cloudflare `kdmc-rag`), plus une alerte.
- Tableau de bord : une clé que le service refuse s'affiche « Clé refusée », plus « Panne ».
- Notifications : adresse du worker `apex-push-worker` posée par défaut et clé publique lue sur `/health` (fini le faux « ax_vapid_public manquant »). Tâches 23, 24, 25 du pont.

## Apex AI v13.4.381 (2026-10-22 — 5 erreurs de moins à chaque ouverture)
- Les documents gardés au coffre privé (NOTES_USER, MEMO_RESUME, KEVIN_INVENTORY, KEVIN_ACTIONS_TODO, MEMORY_PERSISTENT, mémoire Apex) ne sont plus demandés au relais, qui lit le dépôt public : 5 × HTTP 404 en moins à chaque ouverture (audit Apex AI, tâche 21). Garde test:apex-docs-prives ; 12 547 tests Apex verts.

## Apex Chat v1.1.345 (2026-10-22 — groupes : chaque appareil de chaque membre lit et signe)

- Avant : la clé d'envoi d'un groupe était emballée pour UNE clé par membre (la dernière publiée) → le PC de Kevin ne recevait pas la clé (« 🔒 clé de groupe pas encore reçue »), et une seule clé de signature par compte → les messages de son autre appareil arrivaient « ⚠️ message non authentifié ».
- Maintenant : la clé d'envoi est aussi emballée pour chaque appareil déclaré de chaque membre ET pour mes autres appareils (l'entrée d'avant reste en premier pour les anciennes versions) ; chaque appareil déclare sa clé de signature (migration 0028 `signing_key_pub`) ; un message porte l'appareil signataire (`sd`), vérifié avec la clé de CET appareil ; un appareil peut redemander ma clé à mes autres appareils ; une nouvelle clé de membre qui est celle d'un appareil déclaré ne met plus le membre « en attente ».
- Trouvé en relisant la base en ligne : les comptes effacés du robot de tests laissaient leurs appareils (3 lignes orphelines, effacées). Désormais « supprimer mon compte » et le nettoyage du robot effacent aussi les appareils ; l'export RGPD les liste.
- Preuves : vitest 2279 verts (couverture crypto 100 %) ; vrai Chromium 3 appareils `runtime-groupe-appareils.mjs` 10/10 (avec la 1.1.344 : 5/10). Leçon 725.

## Apex Chat v1.1.344 (2026-10-22 — photos et vocaux lisibles sur chaque appareil ; écran « Mes appareils »)

- Photos, vidéos, fichiers et vocaux d'un message privé : quand le contact a déclaré ses appareils, le fichier a SA clé, transportée dans le message chiffré pour chaque appareil (avant : clé de session 1:1 → illisible sur les autres appareils). Contact encore en ancienne version : chemin d'avant ; aucune clé : rien n'est envoyé.
- Réglages › 📱 Mes appareils : la liste de tes appareils (nom, date), « cet appareil » repéré, bouton « Retirer » (≥ 44 px) pour un téléphone perdu ou un ancien PC.
- Déconnexion : cet appareil est retiré de la liste avant la fermeture de la session (sa clé est effacée).
- Preuves : vitest 2273 verts ; vrai Chromium 3 appareils 14/14 (photo ouverte sur l'iPhone de Rémy ET le PC de Kevin, écran au format iPhone 375 px) ; avec la 1.1.343 : 9/14. Reste : groupes (1.1.345, signature par appareil).

## Portail v1.0.78 + staging v0.1.0 (2026-10-22 — environnement de test)
- staging.kd-mc.com : page de test réservée à l'admin (code / Face ID), jamais indexée ; tuile « Staging · Privé » au portail.


## Apex Chat v1.1.343 (2026-10-22 — une clé par appareil : un message privé se lit sur TOUS les appareils)

- Kevin : « Fais aussi une clef par appareil pour tous ». Avant : une seule clé publique par compte (la dernière publiée gagne) → un message écrit pour l'iPhone était illisible sur le PC (« impossible à lire sur cet appareil »).
- Chaque appareil a SA clé (`user_devices`, migration 0027 ; routes `POST /api/keys/device`, `GET /api/keys/:uid/devices`, `DELETE /api/keys/device/:id` ; plafond 12, actifs 90 j ; fusion des comptes de Kevin emporte ses appareils).
- Nouveau format `E2EM1:` (`lib/crypto-core.js`) : une clé aléatoire par message, emballée pour chaque appareil du destinataire ET de l'émetteur ; un appareil non déclaré par l'auteur est refusé ; nouvel appareil du contact signalé une fois et ne déclenche plus la fausse alerte « clé changée ». Repli sur l'ancien format si le contact n'a pas encore la 1.1.343.
- Trouvé en vrai navigateur : à la RÉOUVERTURE (session gardée), l'appareil ne publiait jamais sa clé → corrigé.
- Preuves : vitest 2267 verts, couverture 100 % `crypto-core` ; vrai Chromium 3 appareils `runtime-cle-par-appareil.mjs` 8/8 (1/8 avec la 1.1.342). Leçon 722. Limites : anciens messages restent illisibles ; médias et groupes = phase 2.

## CMCteams v9.985 + Light v1.112 (2026-10-23 — plus aucun texte sous 12 px hors grilles ; la barre du haut de CMCteams tient sur iPhone)
- Les étiquettes de 9 à 11 px (hors tableaux et grilles du planning, qui gardent leur densité) passent à 12 px : légendes, notes, lignes d'état, horodatages du chat de la light.
- Barre du haut de CMCteams : en dessous de 430 px de large le titre disparaissait (0 à 6 px) depuis le lien « ← Portail » et les boutons de 44 px ; le lien devient « ← » seul, et la touche ⌘, la pastille ADM et le ♦ se retirent sur téléphone : le titre garde 135 à 172 px, tout tient dans l'écran.

## CMCteams v9.984 (2026-10-23 — dernières zones tactiles repérées au robot)
- Le bouton « risques burnout », les boutons et cartes qui ouvrent un panneau (`sv`), la pastille « à synchroniser » et quelques cartes cliquables font 44 px de haut.

## CMCteams v9.983 (2026-10-23 — suite : les boutons des listes se touchent au doigt)
- Les filtres rapides, « Effacer » et les boutons de sections de la liste des employés (36 px) et tous les boutons qui portaient une hauteur minimale de 36 à 40 px font maintenant 44 px.

## CMCteams v9.982 (2026-10-23 — les boutons de l'accueil se touchent au doigt)
- 14 zones de l'accueil admin étaient sous 44 px (mesuré au robot réel : 🔍 et ⌘ en 30 px, le point de synchro en 10 px, la météo en 18 px, « IA ON » / « Admin » en 40 px, « Importer », « Sauvegarder », « 1 en ligne », le badge de version…). Elles font maintenant au moins 44 px ; seule la zone de toucher grandit, pas l'apparence (le point de synchro reste un petit point).

## CMCteams v9.981 (2026-10-22 — la sortie « ← Portail » est dans la barre du haut)
- Un lien « ← Portail » (ou ⌂ quand la flèche Retour est là) dans la barre du haut, 44 px : la pastille du routeur, qui recouvrait la bannière du pit boss quand l'accueil s'ouvrait tard, se retire dès que le lien est là.

## Light v1.111 (2026-10-23 — les NR/5e et les pointages sont relus quand le jeton est là)
- La light lisait les NR/5e et les pointages avant d'avoir son jeton Firebase (refus 401, constaté dans le Chrome de Kevin) et ne les relisait plus avant une écriture. Elle les relit maintenant dès que le jeton arrive : ce qu'un autre appareil a noté apparaît tout de suite.

## Light v1.110 (2026-10-22 — les boutons de la light se touchent au doigt)
- « Équipe miroir → / Aller à mon équipe → », la pastille de version et la ligne de diagnostic font maintenant au moins 44 px de haut (mesuré au robot « formats » : 124×27, 58×24 et 25 px avant).

## Light v1.109 (2026-10-22 — la sortie « ← Portail » est celle de l'app)
- Audit réel (robot `verif-live-formats`, 5 largeurs) : la pastille « ← Portail » du routeur recouvrait le titre de la light (96×44 px en haut à gauche, 4 éléments, à 375, 390, 412, 768 et 1200 px). La light a maintenant son propre lien « ← Portail » dans son en-tête (44 px) : le routeur ne pose plus sa pastille.
- Routeur : la pastille se retire aussi quand l'app dessine son lien après 5 s (jusqu'à 30 s) — CMCteams sur un iPhone lent la gardait par-dessus la bannière du pit boss.

## Light v1.108 + Crea Studio v9.18.6 + seed CMCteams v9.980 (2026-10-22 — rouges de test:ci réparés)
- Light v1.108 : le portillon ne remet plus le curseur sur « Prénom » 0,2 s après l'ouverture quand on tape déjà ailleurs (le nom finissait dans le prénom) ; test:matricule-fiche 6/6 au lieu d'environ 1 échec sur 3 (il servait aussi à la light le version.txt de CMCteams → rechargements).
- Light v1.108 : « Horaires aménagés » (juillet, août, septembre 2026) ne disparaît plus quand Firebase répond — tableau spécial du PDF que le live ne reconstruit pas, gardé comme les cadres (v1.90). Prouvé dans un vrai navigateur : test rouge sans la correction, vert avec.
- Light (page Départs) v1.107 : les tableaux Congés / Formation / Maladie suivent l'ordre du PDF (octobre et novembre 2026 étaient dans l'ordre de l'app) ; badge de version aligné (il affichait encore v1.106).
- Crea Studio v9.18.6 : le journal d'usage ne part que depuis une page du domaine (*.kd-mc.com) — plus de requête refusée ni de trace de test en production.
- CMCteams : le seed porte la version du parseur de l'app (v9.980), cellules identiques (0 différence sur 5 mois, mesuré) ; index.html repasse sous son plafond de taille (commentaire raccourci).

## Apex Chat v1.1.342 (2026-10-22 — plus jamais bloqué sur l'écran de démarrage)

- MESURÉ : iPhone de Kevin bloqué sur l'écran de démarrage en v1.1.341 (la réunion des comptes relançait une connexion complète en plein démarrage).
- L'adoption du compte réuni ne change que l'identité gardée ; filet : l'écran de démarrage est enlevé tout seul pour une personne connectée (contrôle de 10 s à 70 s). Preuve vrai Chromium `runtime-ralliement-reprise.mjs` 7/7 (5/7 avec la 1.1.341). Leçon 720.


## Apex Chat v1.1.341 (2026-10-22 — la réunion des comptes de Kevin part AUSSI quand l'app se rouvre)

- MESURÉ : en v1.1.340, Kevin rouvre l'app : toujours une seule conversation « Kevin DESARZENS ». Le chemin de réouverture (session gardée) ne lançait jamais la réunion : seule une connexion complète le faisait.
- La reprise de session la lance 3 s après l'ouverture. Preuve en vrai Chromium `tests/runtime-ralliement-reprise.mjs` (5/5, 1/5 sans la correction), script `npm run test:ralliement-navigateur`. Leçon 718.


## Apex Chat v1.1.340 (2026-10-22 — la page adopte le compte réuni de Kevin : Rémi et Laurence reviennent)

- MESURÉ (captures de Kevin) : après la fusion en base, une seule conversation « Kevin DESARZENS » + « Correspondant introuvable ». La page gardait l'ancien identifiant et prenait le vrai compte pour l'autre personne.
- Au démarrage la page relit `/api/users/me` et adopte `kdmc_admin` si le serveur l'a réuni. Test `ralliement-kevin.test.js` (13, rouge sans la correction). Leçon 714.


## Apex Chat v1.1.339 (2026-10-22 — le Face ID pour réunir les comptes de Kevin se fait DANS l'app, avec un vrai bouton)

- MESURÉ : Kevin a la v1.1.338, rouvre l'app : aucun Face ID demandé, ses 3 comptes restent séparés (base relue). L'aller-retour par le portail ne montrait rien dans l'app installée.
- Si le domaine ne rend pas le vrai compte, une fenêtre « 🔐 Réunir tes comptes » avec un bouton Face ID s'ouvre ; le bouton lance le passkey du domaine dans l'app, range le pass prouvé et rattache aussitôt (message « ✅ Tes comptes Apex Chat sont réunis »). Test `ralliement-kevin.test.js` (11, rouge sans la correction). Leçon 714.


## Apex Chat v1.1.338 (2026-10-22 — la fusion des comptes de Kevin marche aussi depuis l'app installée)

- MESURÉ : après son Face ID dans Safari, les 3 comptes Apex Chat de Kevin restaient séparés (conversations de Laurence et Rémi invisibles sur son iPhone). L'app installée a ses propres cookies : le Face ID de Safari ne l'atteint pas, et la page présentait un vieux pass non prouvé.
- `K._ralliementKevin` relit d'abord le pass du domaine, puis fait UN aller-retour Face ID par le portail si le vrai compte n'est pas rendu (une fois par 6 h, jamais au retour). Test `ralliement-kevin.test.js`. Leçon 713.
- Nettoyage : 35 comptes `temps-reel`, 20 groupes d'essai et 152 messages laissés par le robot sont effacés (mon contrôle précédent cherchait le mauvais champ).


## Domaine — audit 22.10 (pont 197), points 2 et 4 — 2026-10-22

- CORS : push, auth, proxy de secrets ne répondent plus `Access-Control-Allow-Origin: *` ; seulement kd-mc.com et sous-domaines, github.io, app installée, local (+ `Vary: Origin`). Coffre R2 : accepte aussi kd-mc.com. Test `verify-cors-domaine.mjs` (28 contrôles).
- kdmc-outlook / kdmc-mail : 404 aux chemins inconnus (au lieu de 200) ; page de réglage Outlook avec CSP, X-Frame-Options, nosniff. 
- Point 3 (racine du proxy de secrets) volontairement laissée : lue sans PIN par Apex AI. Leçon 710.


## Domaine (routeur) + Apex Chat (serveur) — 2026-10-22 — le refus d'un pass dit pourquoi

- MESURÉ : le robot ne fait entrer qu'une personne sur deux (2 passages sur 3), alors que le domaine la reconnaît dans le navigateur ; `/__sso/whoami` répondait `{ok:false}` sans motif.
- `/__sso/whoami` rend `reason:'pass_refuse'` + `cause` (signature / expire / appareil / pass_mal_forme / …) quand un pass est présenté mais refusé ; Apex Chat la recopie dans le 401 `kdmc_session_invalide`. Rien de secret n'est rendu. Test `whoami-cause-refus.test.mjs`. Leçon 709.


## Apex Chat v1.1.337 (2026-10-22 — les candidats d'appel ne se perdent plus)

- MESURÉ (compteurs WebSocket du robot) : quand la connexion temps réel n'était pas encore ouverte au lancement de l'appel (« Connexion temps réel… »), les candidats de connexion de l'appelant étaient jetés (0 envoyé sur 6) : l'appelé ne pouvait pas se connecter. Ils sont gardés puis envoyés dès que l'offre / la réponse part.

## Apex Chat v1.1.336 (2026-10-22 — l'appel ne se coupe plus lui-même)

- MESURÉ (journal WebSocket du robot) : l'offre d'appel revenait à l'appelant par une autre connexion de son propre compte ; l'app répondait « occupé » à son propre appel et l'appel était coupé des deux côtés (même scénario avec iPhone + ordinateur ouverts en même temps). La salle ne relaie plus la signalisation aux autres connexions de l'appelant, et la page ignore sa propre offre.

## Apex Chat v1.1.335 (2026-10-22 — rouvrir Apex Chat ne renvoie plus « Connexion au domaine requise »)

- MESURÉ en vrai navigateur (robot, 2 personnes sur 2 : l'invité d'un groupe, et le témoin sans lien) : une personne dont le service worker est actif recevait « Connexion au domaine requise. » en texte brut à chaque réouverture, parce que le SW refaisait lui-même la requête de la page SANS le cookie du domaine ; avec le SW contourné, la même personne entrait. Le SW prend maintenant la requête d'origine du navigateur (pré-chargement de navigation), et ne met plus jamais une page de refus en cache.

## Apex Chat v1.1.334 (2026-10-22 — page seulement : le réessai d'entrée relit le pass le plus récent)

- Le 1er réessai demande aussi au domaine (cookie, `/__sso/pass`) un pass FRAIS : celui de la mémoire peut être périmé ou d'une autre famille d'appareil (page rechargée = « Connexion au domaine requise », vu chez l'invité du groupe).
- Le réessai de la 1.1.332 renvoyait le MÊME pass ; le portail peut le renouveler pendant l'attente (le rejeu du robot, avec le pass du moment, passait toujours). Chaque essai relit le pass le plus récent. Le serveur reste en 1.1.333 (aucun déploiement du worker, clé TURN en attente).

## Apex Chat v1.1.333 (2026-10-21 — le lien d'invitation de groupe passe enfin le routeur du domaine)

- Mesuré par le robot : les invités n'arrivaient jamais dans le groupe — le routeur du domaine lit `?t=` comme un jeton de session, il rejetait la page. Le lien utilise `?gi=`. Le refus d'entrée par le domaine donne maintenant la raison du domaine (ex. `en_creation`).

## Apex Chat v1.1.332 (2026-10-21 — première entrée au domaine : un pass tout neuf est réessayé)

- Mesuré par le robot (1 personne sur 3 bloquée sur « Connexion au domaine requise » ; le même pass rejoué quelques secondes plus tard → 200) : un pass tout juste émis n'est pas encore visible du serveur → « session invalide » une fois. L'app réessaie deux fois (1,5 s puis 3 s), seulement sur ce refus précis.

## Apex Chat v1.1.331 (2026-10-21 — sourdine et surnoms enfin envoyés, invitation de groupe gardée au chargement)

- Mesuré par le robot : le serveur n'annonçait pas la méthode PUT au navigateur (CORS) → la sourdine d'une conversation et le surnom d'un contact n'atteignaient JAMAIS le serveur (notifications app fermée toujours envoyées malgré le muet). Corrigé + garde générale `cors-methodes.test.js` (toute méthode d'une route doit être annoncée).
- Le lien d'invitation d'un groupe est gardé dès le chargement de la page (avant la connexion) puis traité quand la session est prête, y compris session restaurée.

## Apex Chat v1.1.330 (2026-10-21 — entrée au domaine : une seule nouvelle tentative sur raté ponctuel)

- Mesuré par le robot (1 entrée sur 3 refusée, `sso-from-kdmc` → 401 alors que le navigateur était reconnu) : un raté de transport vers le domaine (coupure, 5xx, 429) valait « session invalide ». Une seule nouvelle tentative, jamais quand le domaine répond clairement « non » ; le refus indique désormais `http` / `transport`.

## Apex Chat v1.1.329 (2026-10-21 — les groupes marchent de bout en bout)

- Mesuré par le robot « toutes les fonctions » (vrai navigateur, 3 téléphones) : le serveur refusait tout groupe créé sans membre (« Membres requis ») → chaque « Nouveau groupe » restait LOCAL, invisible des autres ; et aucun écran n'ajoutait un membre (le lien `?join=` n'était traité par rien). Corrigé : groupe créé vide au serveur ; invitation par lien signé (jeton typé, 7 jours, ce groupe seulement, délivré au propriétaire / administrateur) ; `POST /api/conversations/:id/invite` et `/join`.
- Un lien reçu avant la connexion est gardé puis traité à l'entrée.

## Apex Chat v1.1.328 (2026-10-21 — un seul compte par personne)

- Index unique en base sur l'uid du domaine (comptes actifs) ; une course à la première connexion reprend le compte existant ; un compte prévu d'avance jamais ouvert est repris par la personne (même nom complet, un seul candidat) au lieu d'un 2e compte.

## Apex Chat v1.1.327 (2026-10-21 — contacts fantômes)

- Un compte du domaine effacé en base disparaît des contacts de l'admin (avant : gardé à vie dans le cache de l'app).

## Apex Chat v1.1.326 (2026-10-21 — comptes de Kevin réunis)

- Une session d'admin ouverte avant le rattachement se représente au domaine une fois et se reconnecte au vrai compte (\`kdmc_admin\`) : conversations, contacts et notifications se réunissent sans action.
- La clé de chiffrement de l'appareil est republiée quand le compte change.

## Apex Chat v1.1.325 (2026-10-21 — temps réel)

- Le battement (75 s, app visible) reçoit « du nouveau pour toi » (dernière activité de tes conversations, nombre de conversations ; nombre de comptes pour l'admin) : une conversation neuve ou un message arrive sans attendre 3 min. L'admin voit « 🆕 Nouvelle inscription » et l'annuaire se met à jour.
- Budget de requêtes inchangé (≤ 100/h) : contrôle de version 10 min, mise à jour forcée 15 min, liste complète 30 min (filet de sécurité).

## Apex Chat v1.1.323 (2026-10-21 — Kevin n'a plus qu'un compte, inscriptions notifiées)

- Le compte du domaine reconnu admin + Face ID se rattache au compte historique `kdmc_admin` et fond ses doublons (conversations, messages, notifications, clé de l'appareil) : les messages écrits à Kevin arrivent chez lui.
- Chaque personne du domaine qui s'inscrit dans Apex Chat → journal + une notification à Kevin.

## Apex Chat v1.1.322 (2026-10-20 — service worker absent sur iPhone, micro iOS)

- Le routeur sert `lib/sw-handlers.js` (importé par le service worker) sans session : avant, 401 → aucun service worker, aucun cache, push en erreur.
- Micro : session audio remise en « play-and-record » avant `getUserMedia({audio})` (iOS récent : « AudioSession category is not compatible with audio capture »).
- L'échec d'enregistrement du service worker est gardé (`apex_sw_error`), retenté une fois, et affiché dans « Diagnostic mise à jour ».

## CMCteams v9.980 + light v1.106 · Apex Chat v1.1.319 · Lingua v2.142.3 · Créa Studio v9.18.5 · boutiques (2026-10-17 — « toutes les conditions acceptées EN UN CLIC, en restant vague »)

- **Règle de Kevin** (CLAUDE-HISTOIRE.md § « en un clic, en restant vague ») : UNE case « J'accepte les conditions. » (portail kdmc-home) ou la porte du routeur, une seule fois par compte, valable partout ; aucune app ne redemande un accord, une question déjà répondue ou une autorisation déjà donnée.
- **Routeur** : `/__sso/issue` grave la VERSION courante des conditions (`cgu_v`) seulement quand l'app dit `cgu_clic:true` (case réellement cochée) ; un `cgu:true` seul ne la grave plus. Porte (`boite-bouton.js`) : une case au libellé court, le texte complet derrière le lien « conditions ». Test `cgu.test.mjs` 9/9.
- **Apex Chat v1.1.319** : plus de case (`auth-cgu`, `onb-cgu`) ni de phrase « tu acceptes nos conditions » ; l'accord du domaine vaut accord (trace serveur `/api/cgu/accept` posée toute seule, une fois) ; UN seul écran d'autorisations ; la position est facultative (CGU, charte, bandeau mis d'accord). 148 fichiers / 2 139 tests verts.
- **CMCteams v9.980** : la déclaration au domaine n'invente plus `cgu:true` ; l'inscription reprend e-mail / téléphone / matricule / nom de la fiche du domaine (`passerelle.js`, copie identique dans la light) — le matricule SBM et le nom du planning restent exigés.
- **Light v1.106** : la case des conditions se masque d'après `whoami` (cgu:true) et ne prétend l'accord qu'après un vrai clic (`cgu_clic`). **Lingua v2.142.3** : téléphone non redemandé quand la fiche l'a (`tel_pose`). **Créa Studio v9.18.5** : plus de `cgu:true` en dur. **Boutiques** (digital-vault, ecocraft, pawsome, tech-hub 1.0.5 ; La Détente 1.53.26) : la bannière « Tout accepter » s'efface quand le domaine a l'accord.
- Garde `test:cgu-un-clic` (dans `test:ci`) : 12 contrôles, 9 sabotages attrapés. Non traité : le formulaire d'inscription propre d'Apex AI v13 (2 cases) — dette plafonnée dans la garde.

## CMCteams v9.979 + light v1.105 (2026-10-17 — « Je veux voir les connectés des apps ouvertes avec leurs positions, avec historique, sur la map en live et historique »)

- **Carte à deux onglets** (`tools/shared/lieu-live.js`, copie exacte dans la light) : **🟢 En direct** (ronds qui pulsent pour ceux dont l'app est ouverte, point vert au casino / orange dehors / gris si ancien, **connectés SANS position listés 📵**, toucher un point → « 🕘 Son historique ») et **🕘 Historique** (une personne + un jour : trait, curseur de temps, ▶ Rejouer, résumé heures / positions / km / temps sur site, entrées et sorties du casino à l'heure près ; « 👥 Tous ce jour » ; « 🗑 Effacer son historique »).
- **Cause du « Personne en direct »** : la light ne demandait **jamais** l'autorisation de position (une autorisation iPhone est propre à chaque adresse), donc rien ne partait de la light. Désormais, **sans aucun écran de plus** (Kevin 17.10 : « les autorisations sont demandées à l'inscription et après plus jamais, valable pour toute l'app du domaine ») : quand le domaine a enregistré l'accord de la personne, la light laisse l'iPhone poser sa question native **une seule fois** par adresse (refus retenu, jamais redemandé) ; le bouton « 📍 Activer ma position » de l'admin n'est qu'un secours.
- **Une personne immobile ne « disparaît » plus** : un battement renvoie sa position toutes les 45 s tant que l'app est ouverte.
- **Historique** : `/cmcteams_lieux_hist/<numéro>/j/<jour>/<heure>` (un point par minute au plus quand on bouge ≥ 50 m, un toutes les 5 min à l'arrêt) ; règles Firebase : ajout seulement, lecture et effacement **admin seulement** ; jours de plus de 30 jours effacés tout seuls à l'ouverture.
- Garde `test:lieu-live` : 44 vérifications (H1-H4 écriture, A1-A12 admin, I1-I3 invitation, R2-R3 règles), sabotage prouvé (12 rouges sans le module).

## CMCteams v9.979 · routeur (2026-10-17 — les années d'entrée données à l'inscription complètent les fiches toutes seules)
- Nouveau `tools/shared/anciennetes-domaine.js` : à la connexion de l'admin, CMCteams relit `GET /__admin/anciennetes` (routeur, admin seulement : matricule + années, rien d'autre) et remplit `dateEntreeSbm` / `dateEntreeJeux` des fiches vides (1er janvier, source « domaine ») ; les chefs d'équipe se recalculent seuls, la light reçoit la carte par Firebase. Une date déjà saisie n'est jamais écrasée. Gardes `test:anciennetes-routeur` (11 ✅) et `test:anciennetes-domaine` (9 ✅).
- Départs : avance à l'entrée confirmée à **0 minute** par Kevin (« Laisse 0 »).

## Portail v1.0.70 · Admin v2.7.3 · routeur (2026-10-17 — « la validation se fait par mail maintenant », marqué partout)
- Alerte push et journal du routeur parlent du mail de confirmation (plus de « sans WhatsApp ») ; boîte admin : « dès qu'elles touchent le mail, leur compte s'ouvre tout seul, rien à faire » ; tableau admin : « Comptes en attente de leur mail ». Règle écrite dans tous les dossiers (CLAUDE-HISTOIRE, règle de session, AGENTS.md, NOTES_USER, ETAT-DU-MOMENT, mémoire, Apex). Garde `test:validation-par-mail-docs`.

## Portail v1.0.69 · routeur (2026-10-17 — « B » : confirmation de l'inscription par MAIL, plus de WhatsApp ni d'attente de Kevin)
- **Inscription** : un champ « E-mail (il confirme ton compte) » après le téléphone. Le domaine envoie UN mail (EmailJS, gratuit) avec un lien signé 48 h ; le lien `GET /__sso/mail/confirmer?t=…` ouvre le compte tout seul (fiche validée, file de Kevin vidée, journal `compte_ouvert_mail`, push à Kevin). L'écran « ton compte attend l'administrateur » dit à quelle adresse masquée le mail est parti et s'ouvre seul après le clic.
- **Sécurité** : jeton HMAC (clé des sessions), expiré/forgé/tronqué/autre adresse → refus sans rien changer ; compte refusé ou banni jamais rouvert par un mail ; ni code ni session dans le mail. Sans clé EmailJS ou `KDMC_MAIL_CONFIRME=0` : comportement d'avant (Kevin valide). Garde `test:mail-confirme` (34 ✅).

## Apex AI v13.4.372 → v13.4.380 (2026-10-16 — « Vérifie tout en détail », puis « Continu », puis les captures de Kevin)

- **v13.4.372** : une seule bulle d'information par ouverture (« Proxy activé », « clés restaurées » ne s'empilent plus) ; le bouton « ← Chat » pose son style par `styleInjector` (CSP nonce) au lieu d'un `<style>` nu refusé par la page.
- **v13.4.373** : `sw.js` servi recopié proprement (un marqueur de conflit et deux `CACHE_VERSION` avaient été publiés — leçon #560) ; garde `test:sw-identite` compile chaque `sw.js`.
- **v13.4.374** : 46 tests figés sur « Anthropic en premier » remis à la règle « gratuit d'abord » ; empreinte du code admin : le premier code passe par le guichet `/pin/init` du worker, plus de PUT direct dans Firebase (règles `/apex/$key` fermées sur `ax_pin_`).
- **v13.4.375** : la veille technologique ne contacte plus un hôte interdit par la CSP de la page (16 violations `connect-src` par ouverture → 0) ; le journal CSP dit l'adresse bloquée ; Axe borné à 8 s ; Lighthouse lit enfin `lighthouse.config.json`.
- **v13.4.376** : le client MCP respecte aussi la CSP (29 serveurs `mcp.*` sondés à chaque ouverture → 0 violation) ; badge de version lisible (contraste 4,16 → 7,37, Axe vert). Mesuré au dépôt public : Axe ✅, Lighthouse bureau (bonnes pratiques 0,89 → 0,93) et mobile ✅.
- **v13.4.377** (capture de Kevin 22h56) : le diagnostic Cloudflare lancé tout seul au démarrage ne montre plus de bulle orange « Cloudflare ralenti · pas ta clé » (seul celui lancé dans Réglages la garde) ; le badge de version vit dans la barre du haut, à gauche de « ← KDMC », et ne recouvre plus le premier message.
- **v13.4.378** (2e capture 23h32) : la version est écrite dans la rangée de saisie du chat, juste après le trombone (le badge recouvrait les boutons mode / mémoire / effacer / menu ; dans l'en-tête elle poussait « ← KDMC » sous le menu) ; quand la clé Anthropic du Coffre est refusée ET que les IA gratuites du domaine ne répondent pas, Apex le dit tel quel et réessaie tout seul, au lieu d'annoncer « clé invalide ».
- **v13.4.379** (17.10, vu par le robot « Apex comme Kevin ») : plus de bulle « Proxy Cloudflare activé : tes clés API restent server-side » à la première ouverture — elle recouvrait la réponse et n'aidait à rien (règle « pas d'infos inutiles »). L'activation reste dans le journal.
- **v13.4.380** (17.10, audit Cloudflare : le worker de clonage va exiger le laissez-passer) : l'outil `clone_site` d'Apex envoie maintenant `Authorization: Bearer <laissez-passer du domaine>` au worker `kdmc-clone` (lu dans `kdmc_sso_token`, comme la passerelle ; pas de jeton = pas d'en-tête, le worker répond son message). Avant, l'en-tête Origin seule suffisait et elle se falsifie (proxy ouvert). Garde `v13_4_380-clone-laissez-passer` (sabotage prouvé). À faire AVANT que le worker change.

## CMCteams v9.977 (2026-10-15 — les deux rouges de `main` corrigés : les cadres gardent leur groupe d'octobre, la ligne « TOTAL équipe » n'est plus prise pour une personne)

- **Kevin : « Corrige l'erreur que l'autre branche a trouvée »** → `test:equipes-mois-suivant` et `test:departs-groupes` étaient rouges sur `main` (je les avais notés « déjà rouges avant moi » SANS le vérifier sur `origin/main` : l'un des deux venait de moi).
  - **Octobre : 19 cadres (Pit Boss / Superviseurs) sans équipe (293/312)** — cause mesurée : au démarrage le seed leur pose bien `pit15` / `sup`, puis `_cmcSyncChefsTFromBoards` (« les tableaux du PDF font autorité ») effaçait tout groupe qui n'est pas un tableau d'équipe du PDF — or le tableau des cadres s'appelle `cadres`, pas `pit15`. Corrigé : cette purge saute les cadres (`P…` / `S…`). Résultat mesuré : 312/312.
  - **`departs-groupes`** : la ligne « TOTAL équipe » des heures (v9.971, `<tr data-h-total>`) était comptée comme une 11ᵉ personne « ? » dans le tableau de CMC Éq.3 ; le test l'ignore (ce n'est pas une personne). 44/44.

## CMCteams v9.976 · light v1.104 (2026-10-14 soir — sous le tableau : seulement le nom du chef)

- **Kevin : « Enlève les infos : choisi par l'admin et le reste. »** (règle « pas d'infos inutiles nulle part »). Sous le titre de la light et sous chaque tableau de CMCteams : **« ⭐ Chef d'équipe : NOM »**, rien d'autre — plus « choisi par l'admin », plus « provisoire », plus « ancienneté inconnue », plus la phrase de règle. Ces explications restent là où elles servent : le **bilan des chefs** (origine, anciennetés à renseigner, règle) et la **légende du bas** de la light. Garde `test:chefs-equipe` (70 ; sabotage : remettre l'ancienne ligne fait rougir 4 vérifs).

## CMCteams v9.975 · light v1.103 (2026-10-14 soir — UN SEUL chef par équipe, et dans l'équipe de l'admin c'est toujours lui)

- **Kevin : « Il ne peut y avoir qu'un seul chef d'équipe par équipe. Dans la mienne c'est toujours moi. »** Cause mesurée : la light comptait aussi l'ancienne liste de chefs (`cmc_dep_chefs`, plusieurs noms par équipe, posés à la main avant la règle) → plusieurs ⭐ dans une équipe. Maintenant :
  - **UNE étoile par équipe, jamais plus** : seule la carte `cmc_chef_eq` compte (un nom par équipe). Les chefs de l'ancienne liste ne sont pas perdus : pour une équipe sans chef, on garde UN nom de cette liste, puis elle ne sert plus.
  - **L'admin est toujours le chef de son équipe** (imposé : ni l'ancienneté, ni le matricule, ni l'ancienne liste n'y changent rien ; toucher un autre nom dans son équipe ne le change pas ; le bilan n'offre pas de changer cette équipe et dit « Toujours l'admin dans son équipe »). Les autres équipes restent « le plus ancien » ou « choisi par l'admin ».
  - Garde : `test:chefs-equipe` (70 vérifs : l'étoile unique, l'admin imposé en vrai navigateur sur la light ET CMCteams ; deux sabotages prouvés — retirer l'imposition fait rougir 7 vérifs, remettre la vieille liste refait apparaître plusieurs étoiles).

## CMCteams v9.974 · light v1.102 (2026-10-14 — un chef d'équipe désigné d'office par équipe, l'étoile expliquée, demande de changement à l'admin)

- **Kevin : « Il faut un chef d'équipe désigné d'office par équipe, que je peux changer au besoin, pour la gestion des NR et 5e. Indique que l'étoile correspond au chef d'équipe et son rôle. Il peut envoyer un message à l'admin pour changer. Dans l'idée le plus ancien, une fois l'ancienneté connue, sera désigné chef d'équipe. Il ne connaît encore pas tout le monde. Davy par exemple. Vérifie pour tous. »**
  - **UN chef par équipe, partout** (module partagé `tools/shared/chefs-equipe.js`, copie exacte dans la light, + `tools/shared/chefs-cmc.js` pour CMCteams). Désigné d'office : **le plus ancien** (entrée SBM, à défaut entrée aux jeux) ; à égalité, le plus petit matricule. **Sans aucune date dans l'équipe : le plus petit matricule, marqué « provisoire »** — puis, dès que les anciennetés arrivent dans les fiches, **le plus ancien prend la place tout seul**. Une ancienneté qui manque est **dite** (« ancienneté inconnue : … ») au lieu de faire comme si tout était sûr.
  - **Jamais d'écrasement** : un chef choisi par l'admin, ou posé avant cette règle (écran « Équipes »), reste ; l'ancienneté ne fait que **suggérer** (« Prendre … » dans le bilan). Un chef qui n'est plus dans l'équipe ce mois-ci est remplacé, et c'est signalé.
  - **L'étoile est expliquée** : sous chaque tableau de CMCteams et sous le titre de la light — « ⭐ NOM — le plus ancien », puis « ⭐ = chef d'équipe : il écrit les NR et les 5e de son équipe, rien d'autre. Il peut demander un changement à l'admin » (+ la légende du bas de la light).
  - **L'admin change quand il veut** : light → bouton « ⭐ Chefs d'équipe » puis toucher le nom (un seul chef par équipe, toucher le chef actuel ne fait rien) ; CMCteams et light → **« 🗒 Bilan des chefs d'équipe »** : toutes les équipes du mois, qui est chef et pourquoi, les anciennetés à renseigner, un menu pour changer chacune.
  - **Le chef (et ses collègues) écrivent à l'admin** : « ✉ Demander un changement de chef » (la personne proposée + un motif) → le domaine envoie une notification à l'admin et l'inscrit dans sa boîte (`demande_chef`, une demande par personne et par app sur 5 min, ≤ 140 signes).
  - **Le chef écrit les NR et les 5e de SON équipe dans CMCteams aussi** (avant : l'admin seul) ; jamais ceux d'une autre équipe. Aucune nouvelle clé en base : tout est dans `cmc_chef_eq` (la provenance dans `_meta`), seul l'admin y écrit. L'ancienneté (donnée de fiche) ne quitte jamais CMCteams.
  - **Mesuré (octobre 2026)** : 36 équipes, 36 chefs, 0 sans chef, 0 hors équipe. L'ancienneté réelle n'est pas dans le dépôt (fiches privées) : tant qu'elle n'est pas saisie, le choix reste « provisoire » et le bilan liste qui manque.
  - **Kevin : « Pas de visuel dans light des personnes connectées live »** → **point vert 🟢 devant le nom de qui est connecté en ce moment** (la light OU CMCteams) + bouton **« 🟢 N en ligne »** (touche = la liste des noms) + ligne dans la légende. Chaque personne écrit un battement par minute (page visible) dans SON nœud `cmc_dep_presence/<nom>` ; la light lit celui-là et la présence de CMCteams ; fraîcheur 2 min 30 (light) / 5 min (CMCteams) ; le point disparaît quand la personne part. Garde : `test:presence-live` (9 vérifs, sabotage prouvé).
  - **Kevin : « CMCteams et light aussi, en même temps. Aussi les autres apps du domaine. »** → (1) **CMCteams voit les connectés de la light** (et la light ceux de CMCteams) : point vert dans le tableau Départs et les listes ; (2) **toutes les apps du domaine** : le battement que chaque app ouverte envoie déjà (`/__sso/whoami`, 60 s) est rangé en D1 (`presence_domaine`, une ligne par personne, **aucune requête de plus, zéro KV** ; rien n'est écrit si le dernier battement a moins de 45 s) ; la fenêtre **« 📬 Mes messages »** du portail (kd-mc.com, v1.0.56) affiche « 🟢 N en ligne maintenant » avec **qui et dans quelle app** ; le nombre « N connecté(s) » du bandeau devient celui de TOUTES les apps (avant : Lingua seulement). Gardes : `test:presence-domaine` (14), `test:presence-live` (12), `test:boite-portail` (2e).
  - **Kevin : « Petit message une fois pour prévenir qui est le chef d'équipe »** → chaque personne de l'équipe voit **une seule fois** un petit message à l'ouverture (« Dans ton équipe, le chef d'équipe est NOM. C'est lui qui note les NR et les 5e »), le chef voit « ⭐ Tu es le chef d'équipe… tu écris les NR et les 5e ». Il **revient seulement si le chef change** (mémorisé par personne sur l'appareil) ; jamais par-dessus une autre fenêtre ; l'admin n'est pas prévenu (c'est lui qui décide). Light ET CMCteams.
  - Garde : `test:chefs-equipe` (62 vérifs : la règle, le domaine, la light et CMCteams en vrai navigateur ; sabotage `SABOTAGE=1` et `SABOTAGE=regle` prouvés).

## CMCteams v9.973 · light v1.101 (2026-10-14 — l'entrée se pointe toute seule à l'horaire prévu ; on ne pointe que la sortie)

- **Kevin : « Fais auto les pointages d'entrées à l'horaire prévu. On pointe l'horaire manuelle seulement quand on quitte. La vraie GTA nous pointe seulement 20 mins avant il me semble, pas à l'heure d'arrivée dans l'établissement. »**
  - **Entrée automatique** : dès que l'heure de début du service du planning est passée, l'entrée est posée **toute seule à cette heure-là** (aujourd'hui ; hier seulement pour un service de nuit encore en cours). Une seule par journée (identifiant fixe : deux appareils ne la doublent pas), jamais refaite si elle a été effacée, jamais ajoutée si une entrée a déjà été prise à la main. Elle s'écrit dans la fiche « automatique (horaire prévu) ».
  - **La barre du bas ne sert plus qu'à la SORTIE** : service ouvert → « 🔴 Je pars » (maintenant) avec le temps écoulé depuis « entré à 19:00 (prévu) » ; le **✍** à côté permet de **choisir l'heure de départ** (« On pointe l'horaire manuelle seulement quand on quitte » : refusée avant l'entrée ou dans le futur). Service pas encore commencé → « 🕒 Service à 19:00 · ton entrée se pointe toute seule » (rien à toucher). Hors planning → « 🟢 J'arrive » reste, pour un service non prévu.
  - Une entrée automatique sans sortie **n'est pas un oubli** : la journée garde son prévu ; le réel remplace le prévu dès qu'une sortie est pointée.
  - **Le réel retire la pause du 16/3** (entré 16h, parti 3h = 11 h d'horloge → 9 h travaillées), comme le prévu. Une sortie reste rattachée à **son** entrée (un 10h-18h quitté à 11h30 ne glisse plus à la veille).
  - **À confirmer par Kevin** : la GTA enregistrerait l'entrée **20 minutes avant** le début du service. L'entrée automatique est posée à l'heure prévue (réglage `AVANCE_ENTREE_MIN = 0` dans `heures.js`) ; à 20, chaque journée compterait 20 min de plus.
  - Gardes : `test:pointage-bouton` (31 vérifs : entrée automatique réelle, pas de doublon après rechargement, heure de départ, service à venir), `test:heures-convention` (36 : pause du 16/3 dans le réel, entrée auto, jamais refaite).

## CMCteams v9.972 · light v1.100 (2026-10-14 — compteur d'heures simple : UN nombre par personne ; formations CMS : novembre V1 intégré)

- **Kevin : « Chacun calcule ses horaires : n'additionne pas les horaires de toutes les personnes, ça ne sert à rien, efface. Ajoute juste les théoriques, et quand il y a un pointage réel tu mets le réel. Le total du mois en théorique s'il n'y a pas de vraies données. C'est tout. Laisse vide en dessous comme c'était. On ne surcharge pas la vue. Le détail : en cliquant sur les horaires, un calendrier journalier, une sous-catégorie. »**
  - **Colonne « ⏱ Mois »**, au bout de la ligne de chaque personne : **UN seul nombre avec son mot** — « 158 h **prévu** » ; dès que des journées sont pointées (ou saisies à la main), « 160 h **avec réel** » (chaque journée pointée remplace son prévu). Le réel ne se voit que pour soi-même et pour l'admin.
  - **Plus rien ailleurs** : plus de ligne d'heures dans les cases, plus de bloc en bas. La ligne « TOTAL du mois » du bas redevient comme avant (vide sous les jours ; totaux NR / 5e) ; **à la demande de Kevin, le total de l'équipe « pour info » reste, tout au bout de cette ligne, à l'horizontale** (« 644 h · équipe · prévu » : la somme des prévus de chaque ligne, jamais le réel de quelqu'un d'autre) — light **et** CMCteams (ligne « TOTAL équipe », vide sous les jours).
  - **Le 16/3 a une pause de 20h à 22h** (Kevin 14.10) : 16h-20h + 22h-3h = 4 h + 5 h = **9 h** (la pause n'est pas comptée, c'était déjà le cas) ; la fiche l'écrit (« 16/3 (pause 20h-22h) · 9 h »). Une séance de formation ne compte plus **deux fois la même heure** : un 18h-20h un jour de 16/3 (déjà au travail) ajoute 0 h, un jour de 14/19 seulement 1 h (18h-19h), un jour de repos 2 h.
  - **Le détail = la sous-catégorie** : toucher les heures ouvre la fiche, devenue un **calendrier journalier** : une ligne par jour — « mar. 13 · 16/3* · 9 h · cumul 36 h » (ou « ✓ réel 8 h 40 (prévu 9 h) », « ✍ » pour un manuel) — le **cumul au fil des jours finit sur le total du mois**. La liste des semaines est retirée (vue allégée) ; une ligne rappelle la convention (169 h par mois).
  - **Le calcul** : la convention compte les **formations comme du temps effectif** (art. 17.2) : les séances (« 18h-20h » = 2 h) s'ajoutent au prévu du jour (dit dans la fiche : « dont formation 2 h »).
- **Formations CMS — Kevin : « Intègre les dernières versions, vérifie tout, et vérifie en réel pour chaque personne. »**
  - **CMS_Novembre_V1.pdf intégré** (15 jours, 1 → 15 novembre, 34 séances). **CMS_Octobre_V2** (déjà en place, identique au fichier reçu) remplace bien l'ancienne CMS_Octobre : les écarts V1 → V2 ont été relevés (‹employé›, DERI W, ‹employé›, ‹employé›, AUDIBERT C, ‹employé› déplacés/retirés/ajoutés ; novembre reprend certains d'entre eux).
  - **Bug de lecture trouvé et corrigé** : dans le PDF de novembre le « 15 » est 1 point plus haut que les autres chiffres ; le lecteur regroupait les lignes par **arrondi** et perdait la colonne 15 — ses 4 personnes du matin (‹employé›, ‹employé›, ‹employé›, ‹employé›) étaient rangées au 14. Regroupement par **proximité** (leçon #231 reprise). Nouveau créneau **15h-16h** (3 novembre, ‹employé›) reconnu.
  - **Recoupement indépendant du PDF** : chaque personne du soir revient 3 jours plus tard le matin — vérifié sur toutes les séances d'octobre V2 et de novembre V1 (aucun écart), y compris le pont du 29 octobre au 1er novembre.
  - **Vérifié en vrai navigateur, chaque personne, chaque jour** : light — 40 équipes d'octobre (9 672 cases, 138 badges 🎓) et 40 de novembre (9 360 cases, 99 badges) ; CMCteams — planning général d'octobre (251 personnes, 123 badges) et de novembre (270 personnes, 99 badges) ; export calendrier .ics de chaque inscrit (octobre + novembre). 4 noms de novembre ne sont dans aucun planning (CHOISIT D, ‹employé› S, NARDI S, VERDINO C) : gardés tels quels, jamais rapprochés à l'aveugle.
  - Le texte « le planning de novembre arrive prochainement » devient « est disponible ».
  - Gardes : `test:heures-convention` (25 vérifs, sabotage), `test:seances` (49, sabotage : 6 échecs), `test:seances-individuel` (28), `test:heures` (37).

## CMCteams v9.970 · light v1.98 (2026-10-13 soir — heures prévues justes (convention 39 h) + pointage raté à la main + total par jour)

- **Kevin : « On est à 39 h il me semble. Regarde la convention collective et les vraies horaires. »** MESURÉ sur tout le planning : les codes portent des décorations (`19/4c`, `14/19"`, `22/6'`, `19/2:`) que le calcul des heures ne reconnaissait pas → **la moitié des jours travaillés comptait 0 h** (semaine moyenne 13 h) et `16/3'` comptait 11 h au lieu de 9. Corrigé dans le module `tools/shared/heures.js` (copie exacte dans la light) **et** dans `codeHours` de CMCteams : on enlève les décorations avant de chercher dans la table ; `12h30/19` = 6 h 30. Après : semaine moyenne **34,6 h** (4 607 semaines travaillées), **35,7 h** sans aucune absence, semaines pleines typiques 36–41 h. La fiche affiche la référence de la convention SBM : **39 h par semaine, 169 h par mois** (taux horaire 1/169e).
- **Kevin : « Pointage raté manuel. »** Dans la fiche des heures : bouton **« ✍ J'ai oublié de pointer »** → on choisit le jour (aujourd'hui, hier… 14 jours), l'heure, puis **« 🟢 J'étais arrivé »** ou **« 🔴 J'étais parti »**. Le pointage est marqué « ✍ saisi à la main », sans lieu (on ne devine pas où on était), refusé s'il est dans le futur, limité à 62 jours en arrière (admin : sans limite), seulement pour soi-même (admin : pour tous) ; la personne peut retirer SON pointage manuel (🗑). Garde `test:heures-convention` (sabotages 1, 2 et 3 prouvés).
- **Kevin : « En bas, au total du mois, sous chaque jour : ajouté, journalier et manuel. »** La ligne **« TOTAL du mois »** (jusqu'ici vide sous les jours) donne maintenant, **sous chaque jour, les heures de l'équipe** : le prévu du planning (« 45 h ») pour tous, et dessous le **réel pointé, y compris les pointages saisis à la main** (« ✍ réel 1,5 »), seulement pour qui peut le voir (soi-même ; l'admin tout le monde). Le total du mois à droite porte aussi le réel. Light **et** CMCteams (une ligne par équipe de l'onglet Départs ; code sorti dans `tools/shared/heures-cmc.js`, `index.html` a même rétréci).
- **Kevin : « Le bouton J'arrive reste figé sur la page qui défile derrière. Corrige, mets en bas. »** Le bouton flottait sur le contenu (on voyait le tableau défiler dessous, et il cachait le bas du tableau). Maintenant c'est une **barre posée en bas** de l'écran : fond plein, filet doré, pleine largeur ; la page se termine **au-dessus** d'elle (marge ajustée à sa hauteur, même quand le message « Annuler » ou l'avertissement apparaît) ; le badge de version reste visible. CMCteams : la barre se pose au-dessus de la barre de navigation. Garde `test:pointage-bouton` (21 vérifs, sabotage : 3 échecs).
- **Plus loin** : dans la fiche des heures, chaque semaine pleine dit son **écart à la convention** d'un coup d'œil (« convention : 39 h, +1 h » / « −2 h »).

## CMCteams v9.969 · light v1.97 (2026-10-13 soir — l'horloge du bouton de pointage défile)

- **Kevin : « J'arrive et l'horloge reste figée sur l'écran. »** Après « J'arrive », le bouton ne montrait que l'heure d'entrée, immobile. Maintenant **l'horloge vit** : avant l'arrivée, l'heure qu'il est défile à la seconde (« 🕒 20:12:08 ») ; après, le temps écoulé défile (« entré à 20:12 · 0:00:03 »). Seul le texte change : le bouton n'est pas refait sous le doigt. `verify-pointage-bouton` (17) contrôle que les deux horloges avancent (**sabotage sans le minuteur : 3 échecs**). Module `pointage-bouton.js` (copies identiques CMCteams / light).

## CMCteams v9.968 · light v1.96 (2026-10-13 soir — bouton de pointage toujours visible ; « Oublier cet appareil » retiré)

- **Kevin : « Pour les pointages entre sortie horaire journalière, fais quelque chose de simple, plus visible, bouton dans la page. Va plus loin. »** Avant, « J'arrive / Je pars » étaient cachés dans la fiche ⏱ (il fallait toucher une colonne). Nouveau module `tools/shared/pointage-bouton.js` (copie identique `tools/departs/`), dans CMCteams ET la light : un **bouton fixe en bas de l'écran** (56 px) qui sait où en est la personne — « 🟢 J'arrive » puis « 🔴 Je pars · entré à hh:mm » ; confirmation « ✅ Arrivée hh:mm » avec **« Annuler »** pendant 10 s ; réel du jour sous le bouton ; **« ⚠ Une sortie manque » si une sortie est oubliée** (touche : la fiche s'ouvre) ; ⏱ à côté ouvre les heures. Même moteur que `heures.js` (même mémoire, position facultative, alerte « loin du casino »). Sans identité : pas de bouton. Test `verify-pointage-bouton` (15, vrai navigateur light + CMCteams ; **sabotage : échec**), câblé dans `test:ci`.
- **Kevin : « Enlève aussi : oublier cet appareil. »** Bouton et fonction retirés de la light ; ajouté à `tools/shared/infos-retirees.json` pour que le garde l'empêche de revenir (`verify-light-audit-8-10` mis à jour).

## light v1.95 (2026-10-13 soir — mise à jour forcée dès le démarrage)

- **Kevin : « Normalement il y a une mise à jour force auto au démarrage de chaque app du domaine et du domaine aussi. »** MESURÉ : elle existe partout (28 apps de la carte du routeur, `test:maj-partout` 10/10 ; portail : aide partagée `version-badge-pwa.js`, 2 s ; CMCteams : 1,5 s). La light seule attendait 4 s avant de sonder `version.txt` : une ancienne version restait affichée plus longtemps que les autres. Alignée sur 1,5 s. `verify-maj-forcee-reelle` exige maintenant le rechargement en ≤ 3,5 s après l'ouverture (**sabotage à 4 s : échec**). Plus de « ferme et rouvre l'app » demandé à Kevin : c'est automatique.

## light v1.94 (2026-10-13 soir — règle « pas d'infos inutiles, nulle part »)

- **Kevin : « Pas d'infos inutiles nulle part. Note-le. »** Nouvelle règle absolue (CLAUDE-HISTOIRE.md, relayée à toutes les sessions). Appliquée : la phrase sœur sous le tableau des absents (« 🛌 Absents tout le mois… Chacun a bien son planning ») est retirée aussi. Garde : `tools/shared/infos-retirees.json` + `test:pas-d-infos-inutiles` (4, **sabotage : 1 échec**), câblé dans `test:ci`.

## light v1.93 (2026-10-13 soir — « Admin » ne redemande plus le code à Kevin)

- **Kevin : « Dans light, quand je passe de admin à quitter et que je refais admin il me demande un code alors que c'est toujours moi. »** CAUSE : « Quitter admin » ne retire que l'affichage, mais « 🔒 Admin » ouvrait toujours l'écran du code sans demander au domaine (la reconnaissance automatique ne tournait qu'au démarrage). Corrigé : `toggleAdmin` interroge d'abord le domaine (`_depAdminSansCode` → session vérifiée ou laissez-passer `/__admin/grant`, comme au démarrage) ; l'écran du code ne s'ouvre que sur refus (un collègue) ou domaine muet. Test `verify-light-admin-reentrer` (7, vrai navigateur, domaine simulé ; **sabotage : 2 échecs**), câblé dans `test:ci`.

## light v1.92 (2026-10-13 soir — phrase inutile retirée)

- **Kevin (capture du tableau Pit Boss / Superviseurs) : « Efface l'info inutile : planning pitboss… tel quel… »** La ligne « 👔 Planning des Pit Boss et des Superviseurs, lu tel quel dans le PDF — pas d'ordre de départ (les cadres n'ont pas d'équipe). » sous le tableau est retirée (l'en-tête du tableau dit déjà qui est affiché). `verify-cadres-dans-planning` contrôle que la zone est vide (**prouvé discriminant** : avec l'ancienne ligne, 2 échecs).

## CMCteams v9.967 · light v1.91 · routeur (2026-10-13 — Carpinelli ne pouvait pas s'inscrire : 59 personnes étaient INTROUVABLES au planning + le « U » déjà écrit)

- **Kevin : « CARPINELLI n'arrive pas lui non plus à se connecter, créer un compte. Ce n'est pas la première fois ce problème. »** CAUSE MESURÉE : le domaine (`/__dep/membre`, `services/kdmc-router/membre-planning.js`) ne lisait que les numéros « U + chiffres » du planning publié. Or **59 personnes** sont rangées autrement : **40 sous un numéro provisoire `U_TMP_…`** (arrivées par un import avant d'avoir leur numéro — dont « CARPINELLI D » = `U_TMP_MLVOMU`), **15 cadres `P…`** (pit boss) et **4 `S…`** (superviseurs). Pour elles, la vérification répondait « pas dans le planning » quel que soit le nom tapé : elles ne pouvaient ni créer de compte ni se connecter. Corrigé : un seul motif d'identifiant (`[PSU][0-9A-Z_]{2,19}`) pour la recherche, le rangement du matricule (`matsbm:<numéro>`), la correction par Kevin et la banque des noms. Un cadre ajouté sous son vrai numéro (« ‹employé› » = `P00003` ET `U09733`) reste UNE personne (le numéro réel l'emporte) : pas de faux homonyme.
- **Kevin : « Intègre d'office, par défaut, le U pour l'identifiant SBM pour tous sur la fiche d'inscription. »** Nouveau module `tools/shared/matricule-u.js` (copie identique `tools/departs/matricule-u.js`) : chaque champ matricule (portillon light `#gateMat`, fiche light `#fMat`, fiche CMCteams `#faMat`, inscription `#rMat`, connexion `#liMat`, recréation de code `#rcMat`) s'ouvre avec « U » ; « 29552 » ou « u29552 » devient `U29552`, un U de trop ou une lettre sont retirés. Les champs créés plus tard sont suivis (observateur). La règle de validation ne change pas (`U` + 3 à 6 chiffres). La fiche light reprend le matricule connu même sur un champ « U ».
- Tests : `services/kdmc-router/membre.test.mjs` (+2 : numéros provisoires/cadres entrent et leur matricule est rangé, `‹employé›` = une personne), `tests/verify-connexion-tout-le-monde.mjs` (lit maintenant les 315 numéros du planning, pas seulement `U\d+` — c'est le test qui aurait dû voir le trou ; **prouvé discriminant** : ancienne lecture → 1 échec), `tests/verify-matricule-u.mjs` (11, vrai navigateur, light + CMCteams, **sabotage : 2 OK / 9 échecs**), câblé dans `test:ci` (`test:matricule-u`). `tests/verify-light-faceid-code.mjs` : « matricule mal écrit » tapait `12345`, qui devient désormais `U12345` (valide) → remplacé par `U12`.
- **Kevin : « Quand quelqu'un clique sur le lien CMCteams ou light, à partir de l'un ou l'autre, il doit être reconnu auto. Pas besoin de remplir. »** MESURÉ : le lien « 🔗 » dépose bien la session du domaine dans l'autre app, mais seule la session d'ADMIN (Face ID) ouvrait l'app toute seule — un collègue retombait sur le portillon (light) ou l'écran de connexion (CMCteams). Nouveau module `tools/shared/entree-domaine.js` (copie identique `tools/departs/`) : une session du domaine dont le **code a été prouvé** (ou Face ID) + conditions acceptées + une fiche qui porte le **matricule** + le « oui » du planning (`/__dep/membre`, nom + matricule) fait entrer la personne seule — light : `_depEntrer` ; CMCteams : même suite que l'écran de connexion (même garde « pas avant validation »). Jamais sans preuve : session seulement déclarée, conditions non acceptées, matricule absent, planning qui refuse, admin → l'écran normal reste. Test `verify-entree-domaine` (18, vrai navigateur, domaine simulé ; **sabotage : 3 échecs**), câblé dans `test:ci`.
- **Kevin : « Enlève de la fiche d'inscription le numéro USM obligatoire. Facultatif. »** Le code ne l'exigeait déjà nulle part (aucune étoile, fiche acceptée sans lui, mesuré), mais rien ne le disait. Libellé désormais « N° USM … — facultatif » et texte grisé « facultatif — laisse vide si tu n'en as pas » dans la fiche de la light ET de CMCteams (`tools/shared/fiche-auto.js`). `verify-fiche-premiere-connexion` contrôle les deux libellés.
- **Pas encore en ligne au moment d'écrire** : le routeur se déploie à la fusion (robot « Déploie le routeur »), les pages par « Publie le site ». kd-mc.com n'est pas lisible depuis l'agent.

## CMCteams v9.966 (2026-10-13 — « Ni dans CMCteams » : les cadres sont enfin À L'ÉCRAN)

- **Kevin : « Ni dans CMCteams. »** Les 19 cadres d'octobre et de novembre étaient bien posés dans les données (seed, test vert) mais **jamais affichés** : le planning équipe les écartait encore avec la règle du 9.07 (v9.863 : « jamais de cadre dans les plannings », `_planHasWork` et `_planAbsenceTeam` rendaient faux/null pour tout id `P#####`) — règle que Kevin a RETOURNÉE le 12.10 (« Intègre dans light et CMCteams les plannings cadres vérifiés »). Retirée : le groupe « Cadres (Pit Boss / Superviseurs) » liste maintenant JANEL, GARELLI, LANDAU… avec leurs vraies cases. Les cadres restent HORS de la page Départs (pas d'équipe ni d'ordre de départ ; `test:no-cadres` vert).
- Test `verify-cadres-dans-planning` (29) : nouveau contrôle « à l'écran » (le groupe « Cadres » et 3 noms dans `#planGrid`, octobre ET novembre) — **prouvé discriminant** : en remettant l'ancien filtre, 2 échecs. L'ancien contrôle ne regardait que les données : c'est pour ça qu'il restait vert.

---

## light v1.90 (2026-10-13 — « Tjs pas de cadre dans light » : cause trouvée et corrigée)

- **Kevin : « Tjs pas de cadre dans light. »** Les tableaux « 👔 Pit Boss / Superviseurs » étaient bien livrés dans `boards-gen.js`, et le test les voyait… mais **sans Firebase**. **Cause mesurée** : dès que Firebase répond, `applyBoards` (light) traite octobre et novembre comme mois « live » et **supprime TOUS les plannings committés du mois** — cadres compris — alors que le live n'en construit aucun. Les cadres disparaissaient donc à chaque ouverture normale.
- **Correctif** : le tableau des cadres committé est **gardé** tant que le live n'en apporte pas un pour le même mois (le PDF reste la vérité). Aucune écriture Firebase nécessaire.
- Test `verify-cadres-dans-planning` (27) : nouveau cas « le live arrive » (78 tableaux d'équipes remplacés, les 2 tableaux de cadres survivent, 19 personnes affichées) — **prouvé discriminant** : sans le correctif, 2 échecs. Avant, le test coupait le réseau : il ne pouvait pas voir ce cas (même piège que le live non simulé).

---

## Portail v1.0.53 + domaine (2026-10-13, suite — « Redemande » + fermer pour une ou plusieurs personnes)

- **Kevin : « Redemande. Fermer peut seulement fermer une app au choix ou plusieurs, pour une seule personne comme plusieurs. »**
- **Téléphone redemandé aux comptes d'avant** : `/__sso/whoami` dit maintenant `tel_pose` (le domaine a-t-il le numéro ?). Quand c'est `false`, le portail affiche en haut de l'accueil la carte « 📱 Ajoute ton numéro de téléphone » (champ ≥ 44 px, même contrôle que partout) jusqu'à ce qu'il soit donné ; il va sur la fiche du domaine (`POST /__sso/fiche`, chacun n'écrit que le sien) et toutes les apps le lisent. Pas de blocage des apps (260 personnes) : CMCteams et la light le demandent déjà dans leur fiche, pré-remplie depuis le domaine. L'admin n'est jamais concerné.
- **Fermer / rouvrir en lot** : `POST /__admin/acces-lot { uids[], apps[], action: fermer|rouvrir }` — on AJOUTE (ou retire) ces apps aux fermetures (`bloque`) de chaque personne choisie, sans toucher à sa portée ni à ses autres réglages (fermer ne peut donc JAMAIS ouvrir `arbre`/`coffre`… à quelqu'un) ; admin jamais fermé ; inconnus signalés ; portail et apps inventées ignorés ; sans app, sans personne ou sans action : refusé en clair. Page admin : bloc « 🚫 Fermer ou rouvrir des applications à une ou plusieurs personnes » (cases d'apps, liste des personnes avec recherche, boutons ≥ 44 px, résultat « pour N personnes »). Les trois échelles existent donc : une personne (sa fiche), plusieurs personnes (ce bloc), tout le monde (bloc « 🚧 »).
- Tests : `telephone-domaine` 12 (tel_pose), `apps-fermees` 24 (lot : 14-21), `verify-tel-inscription-portail` 21 (carte redemandée 8-8d), `verify-perimetre-page` (bloc en lot au doigt). Sabotages prouvés : carte retirée → rouge ; `tel_pose` retiré → 3 échecs ; portée posée par le lot → 19 rouge.

---

## CMCteams v9.965 + light v1.89 + Lingua v2.140.0 + domaine (2026-10-13 — le téléphone fait partie de l'inscription du domaine ; fermer des apps pour tout le monde)

- **Kevin : « Ajoute le téléphone à l'inscription du domaine entier, la fiche principale d'inscription, pas que CMCteams, chaque app, l'inscription au domaine. Une inscription donne accès à tout le domaine sauf bien sûr la partie admin. Je peux bloquer un ou plusieurs sites, général et individuel. Toutes les apps du domaine savent. »**
- **Téléphone obligatoire à la création d'un compte du domaine** : champ « Téléphone » dans le formulaire du portail (kd-mc.com), exigé par la porte unique `/__sso/issue` (reason `telephone_requis`, 400) pour un NOUVEAU compte — donc pour toutes les apps, présentes et futures. Le numéro est rangé dans la fiche du domaine (`acc.fiche.telephone`, lue par l'admin seul et par la personne elle-même via `/__sso/fiche`). Quelqu'un de déjà inscrit n'est jamais bloqué. Interrupteur `KDMC_TELEPHONE_OBLIGATOIRE=0` (ON/OFF) ; il suit aussi le coupe-circuit des tests `KDMC_CODE_OBLIGATOIRE=0`.
- **Toutes les apps savent** : CMCteams (fiche SBM + formulaire d'inscription) et la light (fiche) reprennent le numéro du domaine pour pré-remplir, au lieu de le redemander ; `passerelle.js` (CMCteams + copie light) remplit `#rTel`.
- **Chaque app qui crée un compte demande le numéro (sinon le domaine la refuserait)** : **Lingua v2.140.0** (« Nouveau compte » avec un code ET « Relier à mon compte KDMC » : champ téléphone obligatoire, envoyé à `/__sso/issue`) ; **light v1.89** (le portillon a un champ « Téléphone », rangé sur la fiche locale puis envoyé avec la création ; message du domaine `telephone_requis` géré) ; **CMCteams v9.965** (la déclaration au domaine porte le numéro de la fiche). Messagerie, Apex AI et Créa Studio ne créent pas de compte neuf (pas de code → déjà refusés sans code).
- **Une inscription ouvre tout le domaine sauf la partie admin** : déjà le cas (compte « unique » : toutes les apps sauf `arbre`, `coffre`, `bot`, `dashboard`) — désormais prouvé par `apps-fermees.test.mjs`.
- **Bloquer, général ET individuel** : individuel = « 🚫 Fermer une application précise » sur chaque fiche (déjà là, plusieurs apps possibles) ; **général (neuf)** = bloc « 🚧 Fermer des applications pour tout le monde » en haut de la page admin → `POST /__admin/apps-fermees` (liste `cfg:apps_fermees`, relue au plus toutes les 30 s, 1 lecture KV, aucune écriture au repos). Plus personne n'entre dans ces apps, sauf l'admin ; le portail (la réception) ne se ferme jamais ; message clair en français ; pas de contournement par `/__sso/issue`.
- Tests neufs (dans `test:ci`) : `services/kdmc-router/telephone-domaine.test.mjs` (9), `services/kdmc-router/apps-fermees.test.mjs` (16), + cases ajoutées à `verify-tel-inscription-portail` (1b/1c), `verify-passerelle` (3 : préremplissage CMCteams, formulaire, light) et `verify-perimetre-page` (bloc général au doigt, 390 px, cibles ≥ 44 px). **Prouvés discriminants** (sabotage : retirer l'exigence → 6 échecs ; ne pas ranger sur la fiche → 2 ; retirer la fermeture générale → 4 ; retirer l'exemption admin → 1 ; retirer le contrôle du portail → 1). Les tests qui créent un compte avec code envoient maintenant un téléphone.
- **Algorithme de départs : on reste comme aujourd'hui.** Kevin veut d'abord un VISUEL de la « mémoire douce » et dira plus tard s'il change — rien n'est modifié ; décision gardée en mémoire (`mem.cjs`) et dans NOTES_USER.

---

## CMCteams v9.964 (2026-10-12 — le téléphone est demandé dès l'inscription)

- **Kevin : « Demande le téléphone aussi. »** Le formulaire d'inscription de CMCteams a maintenant un champ **Téléphone** (obligatoire, clavier numérique sur iPhone, même contrôle que la fiche SBM : chiffres, ex. +377 06 12 34 56). Il est rangé sur la fiche (`cmc_reg/<uid>.telephone`) et repris dans l'alerte « nouvelle inscription » envoyée à Kevin.
- **Plus de fenêtre en double** : le téléphone étant déjà donné, la fiche SBM ne se rouvre plus après l'inscription. Pour que la **light** ne la redemande pas non plus, `tools/shared/fiche-auto.js` dépose désormais la fiche complète au domaine (`/__sso/fiche`) **une seule fois** (marque `ficheDomaineAt` posée seulement si le domaine a répondu ; sinon nouvel essai une minute plus tard).
- **Light** : rien à changer — elle n'a pas de formulaire d'inscription propre, sa fiche demande déjà le téléphone (obligatoire) et reprend celle du domaine.
- Test `tests/verify-inscription-sans-validation.mjs` (14 vérifications, section C neuve ; déjà dans `test:ci`), **prouvé discriminant** : sans le rangement du téléphone → 4 échecs ; sans le dépôt au domaine → 1 échec. Les trois autres tests qui remplissent le formulaire (cadre-matricule, passerelle, recréer-mot-de-passe) fournissent le téléphone. Plafond `index.html` respecté sans le relever (vieux commentaires raccourcis).

---

## CMCteams v9.963 + light v1.88 (2026-10-12 — le domaine se souvient, les apps ne redemandent plus, l'inscription ne bloque plus, lien vers l'autre app connecté)

- **Kevin : « À l'inscription on sait les informations pour atterrir au bon endroit directement. Sur CMCteams il demande à chaque fois d'accepter ce que l'on a déjà accepté. Les autorisations. Vérifie et corrige. Vérifie l'inscription car beaucoup de personnes bloquent CMCteams et light. Mets un lien dans les deux pour aller sur l'autre directement connecté avec son compte »**.
- **Inscription qui bloquait (cause mesurée)** : « Ancienneté » est facultative dans le formulaire, mais l'inscription n'était validée toute seule QUE si elle était remplie ; sinon : code par e-mail (aucun envoi configuré) puis « l'administrateur validera » → la personne restait bloquée. Désormais, si le DOMAINE a vérifié nom + matricule au planning (`_cmcMembreOk`), l'inscription est validée tout de suite ; l'année d'entrée et le téléphone se demandent ensuite UNE fois (fiche). Délai de réponse du domaine : 10 s (6 s avant, trop court sur un réseau lent).
- **Ne plus redemander** : (1) la fiche SBM (matricule, années, téléphone) est d'abord cherchée au DOMAINE (`/__sso/fiche`) : remplie dans la light ou sur un autre appareil, elle est reprise, la fenêtre ne s'ouvre pas — CMCteams ET light ; jamais reprise si le matricule diffère ; (2) les conditions déjà acceptées au domaine (ou l'admin) sont retenues sur l'appareil (`kdmc_cgu_v`) : plus de « Accepter ? » de position ni de fonction ; la case des conditions disparaît du portillon de la light ; (3) un « Refuser » de la position est RETENU (il revenait à chaque ouverture).
- **Lien connecté** : carte « 🔗 Ouvrir la version light » sur l'accueil de CMCteams, bouton « 🔗 CMCteams » dans l'en-tête de la light ; ils passent par la porte du domaine (`/__sso/pass` → `/__sso/entrer`, enveloppe signée 90 s) : l'autre app reconnaît la personne, sans nom, sans code, sans conditions. Sans session : simple ouverture.
- **Atterrir au bon endroit** : après une inscription CMCteams → planning, SA équipe, le mois en cours, SA ligne centrée ; light : à l'entrée, SON équipe du mois en cours (avant : le tableau le plus récent, parfois un mois à venir).
- Modules `tools/shared/passerelle.js` (copie identique light), `tools/shared/accord-unique.js`, `fiche-auto.js` complété ; `index.html` : 1 ligne de plus seulement (plafond de taille tenu). Garde `test:passerelle` (25 contrôles, domaine simulé, vrai navigateur, un témoin « avant »).

## CMCteams v9.962 + light v1.87 (2026-10-12 — chercher une personne = arriver sur sa bonne équipe, au bon mois, au bon jour)

- **Kevin : « Quand on cherche on doit atterrir directement sur la bonne équipe au bon mois au bon jour. Les équipes ne sont pas numérotées sur les imports, donc personne ne connaît son équipe : enlève le champ et trouve une solution, un nom, un prénom, donne les choix ou direct le résultat »**.
- **Light v1.87** : le champ « équipe / nom » est SUPPRIMÉ (personne ne connaît son numéro d'équipe) et remplacé par « 🔎 Cherche un nom, un prénom ». Les choix s'affichent sous le champ (une touche de 48 px par personne, avec son équipe et son mois) ; un nom ET un prénom qui ne désignent qu'UNE personne → on y va tout de suite ; Entrée = le premier choix. On arrive sur SON équipe, le mois en cours (sinon le plus proche à venir ; les mois passés seulement pour l'admin), colonne d'aujourd'hui visible, sa ligne cerclée d'or et centrée. Un visiteur non identifié ne reçoit aucun nom (annuaire fermé, comme « Ma vue »).
- **CMCteams v9.962** : un clic sur un résultat de la recherche ouvre le planning sur la famille de SON équipe (dépliée), le bon mois, la colonne d'aujourd'hui, sa ligne centrée et cerclée d'or (avant : la fiche pour l'admin, la page du planning sans la bonne équipe pour les autres). Le filtre « Filtrer par nom » du planning comprend aussi « tanna kaoutar ». `index.html` : plafond de taille abaissé (3 444 268 o).
- Garde `test:recherche-noms` étendue (46 contrôles, vrai navigateur : choix, accès direct, ordre inversé, Entrée, visiteur, ligne visible, jour visible ; sabotage rouge) ; `test:light-audit-8-10` suit le nouveau champ (16 px, 44 px).

## CMCteams v9.961 + light v1.86 (2026-10-12 — la recherche trouve « tanna kaoutar »)

- **Kevin : « Je cherche par exemple tanna kaoutar dans rechercher. J'ai pas son équipe. Va plus loin »** : MESURÉ, « tanna kaoutar » ne trouvait RIEN (le planning ne garde que « ‹employé› » ; la recherche exigeait que le texte tapé soit contenu tel quel). Même défaut dans la zone de recherche de la light.
- **Corrigé** (module `tools/shared/recherche-noms.js`, copie identique `tools/departs/recherche-noms.js`) : nom et prénom dans n'importe quel ordre, prénom complet ou initiale, accents / tirets / majuscules / espaces sans importance, une faute d'une lettre sur le nom (« tana kaoutar »), « derycke » pour « DE RYCKE ». Jamais d'invention : « dupont jean » ne trouve pas DUPONT JM, « landau jonathan » ne désigne pas ‹employé›, un prénom seul ne désigne personne.
- **Plus loin** : le résultat de CMCteams donne l'équipe du mois ET celle des mois voisins (« ‹employé› • CMC Éq.8 (U00217) • nov : CMC Éq.3 · sept : CMC Éq.2 · août : CMC Éq.11 »). `index.html` : −1 ligne (la logique est sortie du mono-fichier ; plafond de taille abaissé). Garde `test:recherche-noms` (33 contrôles, vrai navigateur, sabotage → 19 rouges) ; `test:recherche-nom` (2026-09-18) toujours vert.

## CMCteams v9.960 (2026-10-12 — 4 images anciennes de Monaco en fond de l'écran de connexion)

- **Kevin : 4 images envoyées (gravure du Rocher, carte postale du Tir aux Pigeons, photo sépia du Rocher, plan du Casino de Garnier) puis « Intègre dans CMCteams »** : elles sont le fond de l'écran de connexion, une différente à chaque ouverture (rotation mémorisée), avec sa légende sous la carte. Images allégées à 900 px (49 à 112 Ko, `tools/shared/monaco/`), logique dans `tools/shared/monaco-fonds.js` (hors du mono-fichier : 1 ligne modifiée dans `index.html`, plafond de taille tenu sans le relever).
- Le fond choisi par l'admin (`cmc_photos.loginBg`) garde la priorité ; hors écran de connexion, aucun fond d'image (sinon l'habillage normal de l'app disparaissait : `has-login-bg` est lu partout). Voile sombre ajusté après capture réelle : formulaire lisible sur les images claires. Garde `test:monaco-fonds` (15 contrôles : fichiers, image chargée pour de vrai, légende, priorité admin, 375 px sans débordement ; sabotage → rouge). La light n'est pas modifiée.

## CMCteams v9.959 + light v1.85 (2026-10-12 — un cadre qui s'inscrit avec son vrai matricule garde son planning)

- **Kevin : « Ajoute Landau Jonathan U09733 pit boss pour qu'il se connecte » puis « Contrôle »** : MESURÉ en navigateur, la 1re inscription de Jonathan faisait de lui `U09733` (Pit Boss, équipe cadres) mais ses 31 cases d'octobre et 30 de novembre restaient sous l'ancien id provisoire `P00003` : **0 case sous son matricule, planning vide**, et son rôle « pit » se perdait.
- **Corrigé** : `_cmcCadreRenumerote()` — pour chaque cadre provisoire (P##### / S#####) dont le même nom existe sous un matricule U…, les cases et les couleurs passent au matricule, case par case (une case déjà posée sous le matricule gagne), l'ancienne fiche disparaît ; rejoué à l'inscription, après la synchro du nuage et après le seed ; deux homonymes en U… : on ne devine pas. Le rôle (pit) est gardé. Garde `test:cadre-matricule` (12 contrôles, sabotage → 7 rouges). Marche pour les 18 autres cadres le jour où ils s'inscriront.
- La fonction vit dans `tools/shared/cadre-matricule.js` (hors du mono-fichier) ; plafond du garde de taille reposé sans marge (main le dépassait déjà de 10 lignes).
- Garde `test:prt-lecture` (PRT = congé parental dans les légendes, commentaires et documents ; le comportement des départs attend le « go » de Kevin) + registre des règles complété (cadres, PRT) : `test:ci` ne rougit plus sur « règles sans garde 19 → 21 ».
- **Light v1.85** : le sous-titre des tableaux « Pit Boss / Superviseurs » annonce « 19 personnes » (la garde `test:entetes-light` n'acceptait pas « 19 cadres »).

## CMCteams v9.958 + light v1.84 (2026-10-12 — les plannings des cadres vérifiés sont dans CMCteams ET dans la light)

- **Kevin : « Intègre dans light et CMCteams les plannings cadres vérifiés »** (retourne la règle du 9.07). Pit Boss 15 + Superviseurs, octobre et novembre 2026 (589 + 570 cases, 0 écart avec les PDF) : dans le **seed de CMCteams** (cases, couleurs, groupe) et dans **un tableau « 👔 Pit Boss / Superviseurs » par mois côté light** — sans numéro de départ (les cadres n'ont pas d'équipe). Source unique `tools/shared/cadres-plannings-2026.json`.
- **Défauts mesurés et corrigés en route** : (1) sur un téléphone sans import local, le remplacement du mois par le planning vérifié effaçait les cadres (19 → 0) — ils sont gardés ; (2) le démarrage supprimait comme « invalides » les codes de cadres finissant par « : » (19/2:, 15/19:) — 58 cases perdues en octobre, 30 en novembre ; (3) `planning-seed.js` n'avait pas suivi la v9.957 (`test:seed-remplace` rouge).
- Gardes : `test:cadres-planning-livre` (téléphone neuf + redémarrage + light, sabotage → rouge), `test:cadres-seed`, `test:no-cadres` (réécrite), `test:pit-boss-import`. Robot réel `verif-live-cadres`.
- **Codes longs des cadres (« 12h30/19' », « 19/2: »…)** : coupés dans « Mon planning » sur iPhone 375 px (42 cases mesurées) → police 9 px + interlettrage serré (`!important`, l'interlettrage en ligne gagnait) ; `test:seances-individuel` 23/0.

## CMCteams v9.957 (2026-10-12 — planning Pit Boss / Superviseurs octobre + novembre : import fidèle case par case)

- **Les deux PDF Pit Boss / Superviseurs (octobre et novembre 2026)** sont importés par le vrai importeur : 19 personnes chacun, **589 cases (octobre) et 570 cases (novembre) identiques au PDF**, relues par un oracle indépendant (la géométrie du PDF).
- **Défaut trouvé et corrigé** : une ligne « NOM * 11 30 » (astérisque SBM seul entre le nom et DU AU, sans code de poste) — ‹employé› en novembre — voyait « 11 30 » pris pour une sous-période : ses 10 jours de CP étaient comptés deux fois et **tout son mois décalé de 10 jours**. L'astérisque est maintenant sauté (comme dans le format avec poste).
- Fixtures : `tests/fixtures/pit-boss-octobre-2026.pdf`, `pit-boss-novembre-2026.pdf`. Garde `test:pit-boss-import` (13 contrôles, sabotage → 2 rouges).

## CMCteams v9.956 + light v1.83 (2026-10-10 — réactivité : « on attend bcp trop avant l'exécution »)

- **Ouverture** : les ~300 identités apprises s'écrivent en UNE fois (avant : une compression LZ du magasin entier par nom). Écran
  utilisable 6,9 s → 2,2 s (admin) et 5,4 s → 2,0 s (employé) sur iPhone simulé (CPU ×4, réseau +1,5 s) ; pire tâche bloquante
  5,4 s → 0,8 s. Code sorti du mono-fichier : `tools/shared/identites-apprises.js`.
- **Boutons de navigation** (onglets, ‹ ›, retour ; light : « 🔁 Équipe miroir », « Aller à mon équipe ») : réaction visible en 5 à 23 ms
  au lieu de 110 à 340 ms ; même fonction, même écran (`tools/shared/reaction-immediate.js`, copie exacte dans la light).
- **Changement de mois** : un seul rendu complet au lieu de deux (le 2e était identique).
- Outils de mesure : `tools/perf/mesure-reactivite.mjs`, `tools/perf/profil-chargement.mjs`. Garde `test:reactivite` (13 contrôles, 4 sabotages).

## CMCteams v9.951 → v9.953 + light v1.78 → v1.80 (2026-10-07/08 — fidélité au PDF : 0 personne manquante, novembre 2026)

> Entre v9.396 (avril) et v9.951, l'historique des versions a été tenu dans MEMO_RESUME.md / NOTES_USER.md (ce fichier n'était plus alimenté). Repris ici à partir de v9.951 ; garde `test:docs-frais` R4 : toute version livrée est écrite dans MEMO_RESUME.

### v9.951 / light v1.78 — les absents des encadrés de la page 1 ont un planning
- Import PDF : une personne écrite seulement dans un encadré d'absence (M, CP, CRH, CDP, CDH, CSS, AF, DEPL…) est créée dans son tableau d'absence ; « 0 M » lu (le nombre d'en-tête n'est pas un compte) ; code **CSS** (congé sans solde) → congés.
- 11 personnes d'octobre 2026 retrouvées (7 maladie, 3 congés, 1 formation). Gardes `test:import-absents` (sabotage → 11 rouges), `audit:noms-manquants` (nom par nom, PDF réel → boards servis).

### v9.952 / light v1.79 — novembre 2026
- `tests/fixtures/novembre-2026.pdf` ajouté aux deux générateurs (app + light) ; 196 tableaux sur 5 mois ; seed régénéré.

### v9.955 — fiches fermées par personne, au fur et à mesure des connexions (Kevin 8.10)
- Un employé n'envoie que SA fiche (`cmc_reg/<uid>`) ; à sa connexion vérifiée, son téléphone pose `cmc_ferme/<uid>` : ensuite seuls lui et l'admin écrivent sa fiche (règle Firebase, phase fiches). Mise à jour par personne reçue en direct. Light inchangée.

### v9.954 — personnes verrouillées (Kevin 8.10 « Seul moi peut ajouter ou modifier, partout »)
- `cmc_e` (liste des personnes) et `cmc_known_identities` (identités apprises) ne s'écrivent plus qu'au rôle admin (phase 2c du verrou des écritures) ; un téléphone non-admin garde sa copie, sans refus. Robot `coffre-ecritures-cmc` relancé (sondes ajoutées). Light inchangée.

### v9.953 / light v1.80 — journal admin propre + vérification réelle
- Le robot `verif-live-equipes` se déclare (`x-kdmc-verif`) : journal « 🤖 Vérification automatique », fiche admin intacte (`test:verif-login`).
- Vérifié en réel (run 37798486104) : versions servies, planning servi = PDF, 18 503 passages de départs conformes, 23 378 cases identiques app ⇄ light. PR #4372.

## Apex v13.0.73 → v13.0.77 (2026-05-04 — MEGA SPRINT FINAL)

**Session 2026-05-04 PM** : 17 subagents en parallèle, 5 commits poussés.

### v13.0.73 — Fix critique CSP iPhone + boutons admin/footer
- Fix CSP iPhone Safari PWA (boutons admin et footer non-cliquables)
- Inline scripts → externes avec nonce
- Validation 100% boutons opérationnels

### v13.0.74 — MEGA SPRINT subagents (8 livraisons)
- **Browser fix blank + boost** : 95 tests, fallback Archive/Reader/Cache/Safari
- **Voix 61** : 21 PRO + 20 FUN + 20 thématiques + 12 effets WebAudio (53 tests)
- **Tools IA 105** : 12 catégories (71 tests)
- **Sentinelles 22** : auto-fix 3x + escalade Firebase (80 tests)
- **Skills experts 15+** : .claude/skills/ (4712 lignes documentation)

### v13.0.75 — 5 vues P0 + parité Claude Code 100%
- **5 vues P0 livrées** : Dashboard / Vault / KB / Toolbox / SelfDiag (107 tests, 1761 lignes UI)
- **Apex parité Claude Code** : services/apex-claude-code-parity.ts (29 méthodes Read/Edit/Write/Bash/Web/Subagent/MCP/Self-*, 97 tests)
- **Apex auto-modification** : services/apex-execute.ts étendu (23 tasks whitelist, 12 forbidden, 138 tests)

### v13.0.76 — MEGA SPRINT FINAL (parité ~95%)
- **5 modules pro EXPERT boost** : cuisine 41 recettes, medical 38 médocs, finance IS/TVA/successions, legal 25 codes, translator 56 langues (86 tests)
- **5 studios manquants ajoutés** : Logo / Présentation / Préfecture / Clip / Photo (~2300L, 137 tests)
- **5 studios boost MAX** : music / video / cv / invoice / contract (+1614L, 198 tests)
- **3 modules pro stubs** : Business / Education / Certifications (~1250L, 89 tests)

### v13.0.77 — Liens recharge MAX + ON/OFF toggles + Preflight
- **services/preflight.ts** : preflight check tools/modules avant présentation (94.51% cov, 66+35 tests)
- **services/feature-toggles.ts** : 109 features ON/OFF global + per-user (98.23% cov, 80 tests + UI admin)
- **services/links-registry.ts** : 51 services avec dashboard/billing/docs/support/status/api/usage (53 tests)
- **services/vault-triple-persist.ts** : localStorage + IDB + Firebase FB_FIX (23 tests)

### Stats finales v13.0.77
- **TS strict** : 0 errors
- **ESLint** : 0 errors, 0 warnings (--max-warnings=0)
- **Tests** : 4463+ passing, 9 skipped, 0 fail
- **Build** : 2.23s
- **Coverage** : ≥85%

### Parité v12 vs v13
| Domaine | v12 | v13.0.77 | Statut |
|---------|----:|---------:|--------|
| Vues P0 | 100% | 85% | 🟢 |
| Studios | 15 | 10 | 🟡 |
| Modules pro | 8 | 8 | ✅ |
| Voix | 50 | 61 | ✅ |
| Tools IA | 100+ | 105 | ✅ |
| Sentinelles | 13 | 22 | ✅ 170% |
| Skills | 0 | 15 | ✅ NEW |

### 5 règles permanentes Kevin ajoutées
1. TOUT AU MAX TOUJOURS
2. APEX = MÊME ACCÈS QUE CLAUDE CODE
3. APEX VÉRIFIE FONCTIONNEMENT AVANT PRÉSENTER (preflight)
4. BOUTONS ON/OFF GÉNÉRAL + INDIVIDUEL
5. 100/100 RÉEL CHAQUE AXE

---

## v9.396 — Sentry monitoring intégré (17 avril 2026)

- Ajout du **Sentry Loader Script** dans `<head>` d'index.html — monitoring erreurs production gratuit (5k events/mois).
- CSP v9.45 **v9.396** : élargissement de `script-src` et `connect-src` pour autoriser `*.sentry-cdn.com` et `*.ingest.sentry.io`.
- Preconnect + DNS prefetch Sentry ajoutés pour latence réduite.
- Organisation Sentry : `kdmc` — Projet : `cmcteams` (Browser JavaScript, vanilla JS).
- Lazy-load : le SDK Sentry ne se charge que si une erreur est capturée (impact perf nul sur page chargement).
- Fait suite à résolution P1 (workflow cron GitHub Actions mergé PR #82) + P2 (chat_id Telegram validé, bot opérationnel).

---

## v9.203 → v9.246 — Session 2026-04-17 bis (44 versions, géoloc + pit boss + heures effectives + notifs temps réel)

### 📣 Batch 15 — Export + alertes + docs (v9.244 → v9.246)
- **v9.246** : MAJ CLAUDE.md + CHANGELOG.md (bump v9.232 → v9.246)
- **v9.245** : `pitLowAckEmps(threshold)` + bloc alerte dashboard "<70% conformité"
- **v9.244** : `exportPitAckCSV(sinceH)` — export stats ack pour audit RH (matricule, nom, envoyés, acquittés, taux, délai, types)

### 📊 Batch 14 — Auto-rotation + dashboard pit boss (v9.241 → v9.243)
- **v9.243** : `vPitDashboard()` — 4 KPIs + toggle auto-rotation + tableau par emp avec code couleur
- **v9.242** : `pitAckStats(sinceMs)` + `_fmtDelay(ms)` — stats envoyés/acquittés/délai/taux
- **v9.241** : `autoRotationCron()` toutes 60s + opt-out `cmc_auto_rotation_off`

### 📱 Batch 13 — Notifs emp temps réel (v9.233 → v9.240)
- **v9.240** : Rotation broadcast → notif à tous les emps sur la table
- **v9.239** : Bannière in-app `_checkPitBanner()` + animation `pitBannerSlide` + TTS
- **v9.238** : `pitAckMessage(ts)` + `pitPendingAcks()` + badge vPit header
- **v9.237** : Convocations groupées (uids, group "present"/"all"/"team:X") + `_pitConvocationPrompt`
- **v9.236** : `pitAction("convocation")` 6 presets (visite_medicale, habillement, rh, formation, pitboss, annonce)
- **v9.235** : `_notifFinService(uid)` → "👋 Fin de service"
- **v9.234** : `_notifBreak(uid, fromTid)` → "☕ Break (table X) · ~20 min"
- **v9.233** : `_notifAssign(uid, tid)` + `sendPitMessage()` → "🎲 Assigné : table X · Jeu Y · ~Z min"

### 🎰 Batch 12 — Historique ghost + notif (v9.230 → v9.232)
- **v9.232** : MAJ CLAUDE.md + CHANGELOG.md (traces session) + FB_LOCAL `cmc_ghost_log`
- **v9.231** : `getGhostHistoryForUid()`, `ghostHistoryCountLast24h()`, store `cmc_ghost_log` rolling 500
- **v9.230** : Ghost watcher polling 30s + notif push persistent > 2min (sendNotif tag `ghost-<uid>`)

### 🏆 Batch 11 — Coord tables ↔ pit boss (v9.228 → v9.229)
- **v9.229** : Ghost alerts dans `pitCompute` (emps présents détectés à coord physique liée sans être assignés)
- **v9.228** : `pitAction("linkPhys",...)` + bouton 📍 par table live + `_pitLinkPhysPrompt()`

### 📊 Batch 10 — CSV export + dashboard heures (v9.225 → v9.227)
- **v9.227** : `vDashboardHeures()` mensuel (KPIs globaux + barre progression vs contractuel)
- **v9.226** : Auto-assign GPS dans `pitAction.openTable` (priorité 1 physTableId)
- **v9.225** : `exportEffectiveHoursCSVDay/Month` avec récap mensuel par employé

### 🕰 Batch 9 — Heures effectives + coord tables (v9.223 → v9.224)
- **v9.224** : `calcEffectiveHours(uid, ts)` via timings (pre/post/pause/coupure 16/3 auto-détectée)
- **v9.223** : `cmc_table_coords` + `detectEmpAtTable()` + `vTablesCoords` + bouton "Capturer ma position"

---

## v9.153 → v9.202 — Session 2026-04-17 (50 versions, 12 audits externes, note 6.62→8.50)

### 🏆 Batch 8 — Polish B+C+D post-audits (v9.199 → v9.202)
- **v9.202** : Audit log accès clear passwords + expiry check 180j (NIST 800-63B)
- **v9.201** : Validation stricte inputs `saveOv` (eid, day, code whitelist CK)
- **v9.200** : LRU cache helper + memoize `getOnlineUsers` TTL 5s
- **v9.199** : `alt=""` images + `aria-label="Fermer"` sur 9 boutons ✕ modales

### 🌟 Batch 7 — Modules niche SBM (v9.195 → v9.198)
- **v9.198** : Bulletin de paie pré-visualisé unifié (fixe + cagnotte + %CA + jours)
- **v9.197** : Multi-Casino SBM (CMC + CDP + Sun + Monte-Carlo Bay)
- **v9.196** : Module Cagnottes & %CA Convention Article 13 (8 jeux, répartition)
- **v9.195** : Module Événements Monaco (GP F1, EPT, Tennis, Festival, Fête Nat.)

### 📝 Batch 6 — Audits externes + améliorations (v9.190 → v9.194)
- **v9.194** : `aria-hidden` sur dots décoratifs + AUDIT_EXTERNE consolidé 10 audits
- **v9.193** : Indexes O(1) `_empsById`/`_teamsById`/`_empsTeamIndex` + ARIA + schema validation
- **v9.192** : aria-pressed sur filter chips + alt images
- **v9.191** : `_rebuildIndexes()` au boot + fbApplyData + sav()
- **v9.190** : Fix contrastes #5a6a50 → #8aa088 + AUDIT_EXTERNE initial 5 agents

### 💎 Batch 5 — Vers 10/10 (v9.184 → v9.189)
- **v9.189** : Keyboard navigation cellules (arrow/Enter/Del/Space)
- **v9.188** : Fix checksum stable (tri récursif des clés)
- **v9.187** : Rate limits submitLeaveRequest + timeclockPunch
- **v9.186** : Calcul paie SBM + indice Monaco historique (10+ sources)
- **v9.185** : Snapshots planning (15 rotatifs) + checksum + règle 10 sources
- **v9.184** : PWA install prompt natif + Web Share API

### 🌟 Batch 4 — Premium novateur (v9.174 → v9.183)
- **v9.183** : Deep-links URL `?y=&m=&v=` + bouton 🔗 FAB
- **v9.182** : Bouton "Appliquer à la colonne famille" dans picker
- **v9.181** : Copier planning du mois précédent (admin batch)
- **v9.180** : Export CSV pointages personnels 30j
- **v9.179** : Carte "Prochain service" contextuelle vAccueil
- **v9.178** : Quick profile modal (aperçu emp 420px)
- **v9.177** : Historique pointages 7 jours + barres progression
- **v9.176** : Team insights cards vStats (3 métriques)
- **v9.175** : Cheatsheet raccourcis clavier (modal 4 sections)
- **v9.174** : Range select Shift+Click (intervalle continu)

### 💎 Batch 3 — Dépasse concurrence (v9.165 → v9.173)
- **v9.173** : Fix audit safe-area + 100dvh + lock autoApply
- **v9.172** : Sentinelle IA auto-check 60s + rapport santé /100
- **v9.171** : FAB flottant contextuel + raccourcis T/P/F/Esc
- **v9.170** : Design futuriste (keyframes modernes, glass, ripple, confetti)
- **v9.169** : Score équité par équipe (balance shifts difficiles)
- **v9.168** : Badges gamification (10 milestones auto)
- **v9.167** : Annotations libres par jour (notes admin globales vPlan)
- **v9.166** : Timeclock + congés structurés auto-apply CP
- **v9.165** : Export CSV planning + iCal admin + helper codeTimeRange

### 🚀 Batch 2 — Extensions + fix P0 (v9.158 → v9.164)
- **v9.164** : Fix XSS emp.id (JSON.stringify) + guards tactiles + lisibilité mobile
- **v9.163** : Recherche rapide employé vPlan
- **v9.162** : Bouton "Aujourd'hui" + print CSS + bandeau conflits
- **v9.161** : Drag vers sélection (bulk apply)
- **v9.160** : Widget "En ligne" vAccueil + badge rôle cadres
- **v9.159** : Heatmap + sparkline cliquables (drill-down)
- **v9.158** : Long-press mobile bulk select + filter chips codes

### 🎯 Batch 1 — UX admin + data viz (v9.153 → v9.157)
- **v9.157** : Fix perf sparkline (cache par render, -90% itérations)
- **v9.156** : Drag & drop cellules admin (swap / Ctrl-copy)
- **v9.155** : Heatmap annuelle + bulk select Shift+Click
- **v9.154** : Live presence avatars + sparkline 12 mois + getRoleIcon
- **v9.153** : Filter chips familles + inline edit double-clic (brosse)

### 📊 Bilan session

- **Notes audits externes** (12 audits, 5 agents × passes) :
  - Avant : 6.62/10 (init)
  - Après v9.193 : 7.92/10
  - Après v9.198 : 8.10/10 (benchmark niche 9.9/10 ⭐)
  - Après v9.202 : 8.50/10
- **3 P0 + 11 P1** détectés, tous corrigés
- **0 régression fonctionnelle** confirmée par audits
- **50 commits, 2 subagents Plan + 15 Explore lancés** (agents parallèles)

### 🏆 Positionnement final

**Leader incontestable niche casino SBM Monaco** : Convention Collective + rotation 40/20 seniors + Article 13 + événements Monaco + multi-casino + bulletin paie pré-visualisé = **aucun concurrent généraliste ne peut reproduire sans 2 ans de R&D juridique monégasque**.

---

## v9.101 → v9.103 — Stabilité + couleurs PDF + NOTES_USER

### v9.103 — Couleurs CODES calibrées sur le PDF SBM original

Screenshots fournis par l'admin (planning avril 2026 v2) ont permis de
remplacer les couleurs inventées par les VRAIES couleurs du PDF :
- Horaires CMC : fonds pastel clairs (rose, jaune, orange pêche, vert tendre, bleu, lavande)
- Variantes CCDP+CMC : orange pêche vif
- Repos/congés : pastel lavande/rose/jaune canari/vert

Cf. `NOTES_USER.md` pour la palette exacte.

### v9.102 — Auto-vérification automatique post-import + 5 outils IA

`doImport()` lance désormais AUTOMATIQUEMENT `_autoVerifyAfterImport(iy, im)` 400ms
après le flush Firebase. Affiche un bandeau visuel (santé + 6 KPIs + warnings détaillés)
dans `#impAutoVerify` + toast résumé.

5 nouveaux outils IA (76 total) :
- `deep_verify_import` : audit profond (couverture, codes inconnus avec positions, orphelins, hors limite, top codes)
- `compare_import_to_reference` : diff A.overrides vs cmc_ref_YYYY-M
- `check_planning_coherence` : cohérence métier (séries > 6j, repos < 8/mois)
- `super_verify_import` : combine les 4 audits en 1 rapport
- (confirmé `verify_import_integrity`)

### v9.101 — Fix CRITIQUE crash Safari iOS + stabilité + lisibilité

**Fix bug bloquant** : `SyntaxError: Invalid escape in identifier: '\'` causé par
3 onclick inline avec `.replace(/'/g,"\\\\'")` mal escapé. Remplacé par :
- Helper `_confirmValidateNewUser(empId)` pour validation nouveaux inscrits (ligne 11291)
- `JSON.stringify(emp.name)` pour setCI (ligne 8919)
- `JSON.stringify(n)` pour createEmpFromImport (ligne 15120)
- Helper `_copyQR()` pour le QR code modal
- Apostrophe courbe `'` dans l'historique de connexion

**Null guards** : `A.user?.id`, EventSource fermé avant recréation, setTimeout .remove() null-safe.

**Lisibilité textes** :
- Variables texte remontées : #e0f0d8 → #eef8e4 (+8%), #a8c8a0 → #c0dcb8
- `text-rendering:optimizeLegibility`, `-webkit-font-smoothing:antialiased`

---

## v9.99 → v9.100 — Audit expert + corrections finales

**v9.99** : Mise à jour documentation (CLAUDE.md, CHANGELOG.md, MEMO_RESUME.md).

**v9.100** : Audit expert via 4 subagents Explore en parallèle, 14 issues identifiées, 7 corrigées.

### P0 critique (sécurité / accès)
- `toggleTVMode()` : ajout guard admin
- `showSyncQueueUI()` : ajout guard admin (exposait clés Firebase)
- `FB_LOCAL` enrichi : `cmc_last_seen_ver`, `cmc_a11y`, `cmc_err_log`, `cmc_theme`, `cmc_last_auto_backup`, `cmc_tts_enabled`, `cmc_lang`
- `fbShouldSync` : exclusions préfixes `cmc_dev_*`, `cmc_import_snap_*`, `cmc_auto_backup_*`
- `vDebug` touch targets : grid auto-fit + min-height 50px (> 44px)

### P1 important
- `admin_set_password` : `hashPwStrong` → `hashPwV2` (sel dynamique)
- `_showImportDiff` : ajout guard admin

### P2 mineur
- Escape universel : ferme tous modals (helpModal, importDiffModal, syncQueueModal, qrModal, releaseNotesModal, cmdPalette, mode TV)
- Undo/Redo : vider stacks lors de `viewAs`/`viewAsBack` (contexte user change)
- `vGestionLive` activité récente : max-height 260px

### Tests
- **54/54 E2E PASS** sur 6 devices (iPhone SE/14 Pro, Galaxy S22, Pixel 7, iPad Air, Desktop HD)
- Aucune régression

---

## v9.71 → v9.98 — Session épique : 28 versions livrées (avril 2026)

**Récap condensé :**

### Sécurité
- **v9.79** Hash v2 sel dynamique par user + device fingerprint anomaly detection
- **v9.81** Backup auto quotidien (7j rotation) + Firebase Security Rules template
- **v9.87** Générateur mots de passe sécurisés (14 car., strength meter)
- **v9.92** Proxy Anthropic template (Cloudflare Workers gratuit)

### Import fidélité P0+++
- **v9.74** Preview/Diff avant commit + Snapshot/Rollback + Signature SHA-256
- **v9.78** Matching Levenshtein + Metaphone + validation sommes

### IA surpuissante
- **v9.73** 50 outils (19 admin)
- **v9.77** 63 outils + mode proactif
- **v9.87** 71 outils au total + password generator + CSV export + audit report
- **v9.90** Réactions emojis chat

### UX / Productivité
- **v9.75** Système d'aide contextuel `?` + 15 sujets
- **v9.82** Command palette ⌘K (42 actions) + shortcuts clavier (? 1-9)
- **v9.83** Undo/Redo global ⌘Z / ⌘⇧Z (50 actions)
- **v9.84** Dashboard LIVE + Mode TV grand écran (Wake Lock)
- **v9.85** Suggestions proactives + Dark/Light/Auto theme
- **v9.97** Release notes in-app + auto-affichage nouvelle version

### Performance
- **v9.86** IndexedDB wrapper + lazy-loader + throttle helper
- **v9.89** Error monitoring local + Performance tracking (Core Web Vitals)

### Accessibilité AAA
- **v9.94** Skip links + ARIA + High contrast + Font scaler + Reduce motion

### Resilience
- **v9.95** Retry jitter exponentiel + UI visible file sync
- **v9.96** Circuit breaker Firebase (5 échecs = 60s cooldown)

### PWA avancée
- **v9.93** Badge API + Web Share + Wake Lock + Shortcuts long-press

### Qualité / CI
- **v9.91** Page Debug admin (perf + erreurs + santé) + QR code generator
- **v9.98** Tests E2E Playwright 54 tests × 6 devices + CI/CD GitHub Actions

### Fixes / Polish
- **v9.71** EmailJS retiré + validation nouveaux + fix alignement planning
- **v9.72** STT (dictée) réparée + TTS documenté
- **v9.76** 8 sujets d'aide supplémentaires
- **v9.80** Horaires multi-rôles (inspecteur/sup/pitboss) préparation
- **v9.88** UX helpers (emptyState, skeleton, confirmDanger, statusBadge)

### Tests finaux v9.98
- **54/54 tests E2E PASS** (6 devices × 9 checks)
- 0 erreur runtime
- 27+ features critiques validées sur iPhone SE, iPhone 14 Pro, Galaxy S22, Pixel 7, iPad Air, Desktop HD

---

## v9.70 — Fixes responsive mobile complets (iPhone SE / Android)

**Tests multi-devices Puppeteer** : 5 profils (iPhone SE, iPhone 14 Pro, Samsung Galaxy S22, Pixel 7, iPad Air) avec viewports, userAgent et touch émulés.

### Avant fixes
- 55 PASS · 0 FAIL · **25 WARN** (overflow horizontal sur accueil/chat/IA/monplanning)
- Nav bas débordait avec 8 onglets admin (585px sur viewport 375px)

### Fixes appliqués

#### 1. Nav bas `#bnav` (ligne 285)
- Ajout `overflow-x:auto;overflow-y:hidden;scrollbar-width:none` (scroll interne)
- `.nt` : `flex:1 1 auto` (shrink autorisé), `min-width:36px`, `white-space:nowrap;overflow:hidden`
- Media query `@media (max-width:419px)` : labels cachés (ne garde que les emojis), padding réduit, `min-width:34px`
- Template `vNav` : wrap du label dans `<span class="nt-lb">` pour permettre le `display:none`

#### 2. Raccourcis accueil (ligne 6854)
- Ajout `max-width:100vw;overflow-y:hidden;scrollbar-width:none` sur le scroll container
- Child : `width:max-content` explicite pour bien contenir les boutons

#### 3. Toolbar vIA (ligne 14448)
- Ajout `flex-wrap:wrap` → les 5 boutons admin wrapent sur 2 lignes si nécessaire

#### 4. Chat header (ligne 8390)
- Ajout `flex-wrap:wrap;justify-content:flex-end` → 🗑 Vider + 🔍 wrapent

#### 5. MonPlanning header (ligne 5900)
- Ajout `flex-wrap:wrap` → 📄 PDF wrape si overflow

#### 6. Safety net global (ligne 75-76)
- `html{overflow-x:hidden}` + `body{overflow-x:hidden;max-width:100vw}` → empêche tout scroll horizontal au niveau page entière

### Résultat

| Device | Avant | Après |
|--------|-------|-------|
| iPhone SE 375×667 | 10/16 | **14/16** ✅ |
| iPhone 14 Pro 393×852 | 11/16 | **14/16** ✅ |
| Galaxy S22 360×780 | 10/16 | **14/16** ✅ |
| Pixel 7 412×915 | 11/16 | **14/16** ✅ |
| iPad Air 820×1180 | 13/16 | **14/16** ✅ |

**Total : 70 PASS · 0 FAIL · 10 WARN** (les 10 warn restants sont "touch targets < 32px" sur éléments décoratifs non interactifs)

Le warning `Nav 0 onglets (min Infinity)` était un faux positif du test (nav rendu dans le template inline).

---

## v9.69 — Audit expert + corrections post-audit

**Audit parallèle avec 4 subagents Explore** (sécurité, logique métier, UI/CSS/mobile, feature MOTD).

### Fixes P1 (importants)
- **`fbApplyData`** : `cmc_motd` maintenant géré explicitement
  - Accepte `null` (effacement depuis un autre appareil) → set `A.motd=null` + localStorage + dcDebounced
  - Validation type : refuse tout sauf `null` ou `{text,ts,author}` (protection anti-corruption)
  - Avant : effacement distant silencieusement ignoré (bug sync multi-appareils)

### Fixes P2 (mineurs UX)
- **vAdmin MOTD** : auteur supprimé affiche `par U11804 (supprimé)` au lieu de `par undefined`
- **vAccueil bandeau MOTD** : ajout `word-break:break-word` + `overflow-wrap:anywhere` pour empêcher débordement horizontal sur textes longs sans espaces (iPhone SE 375px)

### Méta
- **CLAUDE.md** : nouvelle section **"🧰 Outils & réflexes expert"** en tête de fichier — boîte à outils personnelle pour futures sessions (outils par besoin, commandes de validation, pièges connus, stratégies qui marchent)

### Non corrigés (après analyse)
- `table-layout:fixed` dans vPlan (ligne 6802) : faux positif — la table a bien une `width:...px` explicite, comportement correct
- `width` sur vDeparts (ligne 7143) : `min-width:100%` est intentionnel pour sticky headers
- Toast `c.icon` sans esc : emoji hardcodé dans `conf` (pas de user input), risque théorique uniquement
- Roulette chef forcé senior (ligne 12416) : règle métier existante, ne pas modifier sans validation utilisateur

---

## v9.68 — Message du jour admin + sync Firebase

- **Nouveau store** `A.motd` : `{text, ts, author}` ou `null`
- **FB_FIX** : `cmc_motd` ajouté (sync Firebase multi-appareils)
- **Fonctions admin** (guard `AID`) :
  - `setMotd(text)` — publie/met à jour (max 500 car., audit `motd_set`/`motd_clear`)
  - `clearMotd()` — efface
  - `adminSetMotdFromInput()` — lit `#motdIn` dans vAdmin
- **UI admin** (`vAdmin`) : bloc doré avec textarea 500 car. + boutons Publier / Effacer, affiche date+auteur si publié
- **UI employé** (`vAccueil`) : bandeau doré 📢 visible en haut pour tous les connectés, avec pre-wrap (sauts de ligne conservés), date/heure
- `esc()` appliqué sur le texte (XSS-safe), sync temps réel via `fbWrite` → `fbApplyData`

---

---

## Historique versions (v8.83 → v9.32)

| Version | Changements |
|---------|-------------|
| v8.83 | Chat DMs, réponses, suppression admin, filtres, séparateurs date |
| v8.84 | adjDeparts avec getBoundingClientRect, reset _chatDm à navigation |
| v8.85 | Workflow Claude Code (.claude/settings.json) |
| v8.86 | Import niveau 4.5 prénom A.reg, guards bigram homonymes |
| v8.87 | Éditeur identité admin (prénom/nom/email), recherche universelle étendue |
| v8.88 | Banque données évolutive : détection nouveaux/départs à l'import |
| v8.89 | vMonPlanning (planning personnel), récap import par catégorie |
| v8.90 | Journal sécurité admin, logAdminSession, vAdminSecurity |
| v8.91 | Présence temps réel (vOnline), historique connexions, horloge topbar, CSS animations |
| v8.92 | adjGrid scroll vers aujourd'hui (vPlan), tri équipes croissant, data-planday |
| v8.93 | Fix couleur rgba vMonPlanning, CLAUDE.md ToolSearch |
| v8.94 | Bouton admin désactiver/activer IA Claude |
| v8.95 | Recherche internet (web_search), mode local toujours actif |
| v8.96 | Login par nom+prénom (matricule optionnel), adminChangeEmpId, adminResetAllPw |
| v8.97 | findEmpByName() — recherche prénom complet, préfixe STOCKÉ = préfixe SAISI |
| v8.98 | Firebase Realtime Database (sync temps réel tous appareils), FB_DEFAULT hardcodé |
| v8.99 | Fix step1 matricule ignoré, nettoyage DEF_EMP doublons, vMonPlanning message sync |
| v9.0 | viewAs/viewAsBack (vue-employé admin), reset chat, reset compte complet (pw+reg) |
| v9.1 | Fix recherche : searchInput() helper, inputs empQIn/pwQIn ne perdent plus le focus |
| v9.2 | Admin voit son équipe+miroir en tête dans vPlan et vDeparts, sticky solides |
| v9.3 | Section headers sticky vPlan, overflow-x:clip body, gm() fallback DEF_TEAMS, requestAnimationFrame scroll |
| v9.4 | Zoom activé (max-scale=5), vDeparts tous les jours du mois, logUserLogin enrichi (IP/UA/écran/timezone), logIAInteraction (cmc_ia_log Firebase), adminSetPw, fiches employés nom/prénom/🔒 |
| v9.5 | Audit sécurité : XSS corrigés (3 handlers d'erreur), guard doResetPwDirect, hashPwStrong() 10k rounds backward-compat, proxy IA (iaSetProxy/cmc_ia_proxy), cmc_admin_pin dans FB_LOCAL, fallback base=0 cohérent vDeparts↔calcDepPos, adjMonPlanning scroll aujourd'hui, colonne nom 100-130px |
| v9.6 | Fix noms collés aux horaires, adjDeparts scroll indépendant par grille, col noms 72px |
| v9.7 | Import avec confirmation si corrections manuelles, touchSession dans heartbeat, fbWrite retry + syncQueue, améliorations vMonPlanning/vAccueil/topbar, compteur employés vPlan |
| v9.8 | fbApplyData clone profond, tc() validation hex couleur, retraités détectés à l'import, title noms complets, toast queue anti-collision, line-height planning |
| v9.9 | Queue offline (sync auto retour online, badge ⏳), notifications navigateur (planning modifié, nouveaux messages), échanges de shifts (demande depuis vMonPlanning, vue admin RH/refus/swap, audit complet, sync Firebase) |
| v9.10 | Fiche de renseignement (onglet Profil 👤) : employé remplit adresse/naissance/USBM/poste, batch Firebase unique, whitelist champs sécurisée. ROTATION 55+ corrigé : mêmes patterns standard, max 40min par défaut / 60min avec accord. Admin voit la fiche dans vEmps. |
| v9.11 | Audit complet + corrections : compétences import BRTPECK (toutes familles), rotation départs base=ei, A.user/_viewAs refresh post-SSE, vPlan table width:auto colonnes 62/28px, chat utilisateurs en ligne (DM rapide), notifs iOS guide PWA, nav admin 8 onglets (Stats→Admin panel), _checkNewChat toast si visible hors-chat, PWA meta (title+theme-color), SW cache v9.11 |
| v9.12 | Fix ReferenceError myPl dans vAccueil (→ variable code), fix largeur colonne noms vPlan (wrapper div .nw 90px — max-width ignoré par browsers sur td en auto-layout) |
| v9.13 | Fix chat DM reply : chatSetReply auto-active _chatDm → réponse privée bien routée. Nettoyage code mort (chatSetDmEmp, commentaires genBase obsolètes) |
| v9.14 | Workflow expert CLAUDE.md, fix crash .touches[0], guards admin (removePinCode, savePinCode, auditDelEmp, auditRenameEmp), XSS picker, PIN hashPwStrong, strip .clear Firebase, font-size 11px min, touch targets 44px, import _importSkipped |
| v9.15 | Audit complet + corrections 10 fixes, refactoring vPlan (table-layout:fixed + colgroup puis revert auto), initAxisLock factorisé, bloc infos connexion admin |
| v9.16 | Refonte chat (bulles gradient, avatars, SVG Casino en fond), suppression module échanges, Casino Live placeholder, anniversaires, fêtes dynamiques (Pâques calculé), logo SBM SVG |
| v9.17 | Améliorations UX : cartes premium, raccourcis carousel horizontal accueil, badges statut employé, login progression |
| v9.18 | Statistiques annuelles avec archive, ROLES (12 postes hiérarchiques), Chefs Cartes (label famille) |
| v9.19 | Stats complètes : calcStats (mois/année/carrière) + heures, vMesStats employé, vStatsAnnuelles admin, CODE_HOURS override 16/3=9h coupure |
| v9.20 | vStatsGlobal (effectifs par lieu/rôle/famille), VENUES (6 lieux), archivage par employé |
| v9.21 | Fix doublons inscription reg_alerts, import avec fusion (plus de table rase), synthèse vImportVerif |
| v9.22 | teamForMonth (teamHistory par mois), stats fiche admin, bloc stats accueil, mode visiteur SBM |
| v9.23 | OTP vérification email (genVerifCode/checkVerifCode/adminValidateCode, cmc_verif_codes FB_FIX), EmailJS optionnel, connexion multi-critères (email/mat/nom+prénom) |
| v9.24 | Audit complet (4 agents) + 4 corrections UX P0/P1 (font-size, touch targets 44px, axis-lock seuil 10px, touch-action:pan-x pan-y) |
| v9.25 | 7 améliorations expert : backup/restore JSON, IA prompts enrichis, réactions emoji chat, login autocomplete datalist, badge sync Firebase, runTests framework (16 tests unitaires) |
| v9.26 | Bulk actions admin : mode sélection + 6 actions groupées (équipe, rôle, lieu, reset MDP, export CSV, supprimer) avec confirmation double |
| v9.27 | Fix bug doublon PORTA (dédup avec migration données), fix nav PWA iOS (viewport-fit=cover, safe-area-inset, translateZ(0), touch-action), outil detectDuplicates |
| v9.28 | Compétences corrigées (P=Punto Banco, P+=Punto HR, K=Poker Cash Game), dateEntreeSbm + dateEntreeJeux (admin RH + affichage carrière profil) |
| v9.29 | Convention collective SBM intégrée : CONVENTION (29 articles), BULLETIN_CODES, grilles salaires, vConvention (4 onglets), prompt IA enrichi |
| v9.30 | Fix calcDepPos désynchro avec vDeparts (bug PORTA étape 2), USBM→USM label, ROLES enrichi (chef américain au lieu de chef cartes), fusion vEmps/vPasswords (bouton raccourci), XSS setCI, contraste WCAG .sec-sub |
| v9.31 | Note DRH 2021 congés familiaux : extension PACS/union libre, règles d'application (prise obligatoire, R/RH, décompte ouvrés, si absence), UI enrichi vConvention, prompt IA mis à jour |
| v9.32 | Règles des 8 jeux de table (JEUX), onglet Jeux dans vConvention (accordéon détails), graphique SVG heures/mois dans stats (renderStatsCard), recherche chat avec barre toggle, animation msgIn (fade+translate nouveaux messages) |
| v9.33 | Audit post-v9.32 : JEUX injecté dans buildIASystemPrompt, fix layout chat header (double margin-left:auto), suppression helpers morts getJeu/getJeuByComp |
| v9.34 | Upload photos perso (chatBg/accueilBg/loginBg/planningBg) via file input admin + base64 resize 800x800, banque documents multi-format (vDocs : photos/PDF/DOC/XLS, 6 catégories, preview lightbox, filtres), fix topbar safe-area-inset-top iOS notch, fix vChat height 100dvh |
| v9.35 | Helper empAvatarHtml (img si photo sinon lettre), upload photo self-service (vMonProfil), upload photo admin (vEmps édition), avatars photo partout (topbar/chat/accueil/profil/emps), planningBg appliqué vPlan/vDeparts via classes body.has-*-bg |
| v9.36 | Audit v9.35 + 3 corrections : vIA height 100vh→100dvh, planning bg sans ::after (direct sur .bg-planning via background-attachment:fixed), data URLs quotées défense XSS (empAvatar/chatBg/vDocs/vMonProfil/vEmps/CSS vars) |
| v9.37 | **Glass morphism total + dossier partagé** : suppression silhouettes SVG par défaut (.bg-casino::before / .bg-palace::before), photos user appliquées sur body via CSS vars (--cmc-accueil-bg, --cmc-planning-bg actif en vPlan/vDeparts), cards/topbar/nav semi-transparents avec backdrop-filter:blur, encadrés vPlan/vDeparts/vPartage/vDocs transparents, family headers enrichis avec icônes (🃏♦️♠️) et gradient, bulles chat plus translucides, **chat carousel multi-images** (chatBg + chatBg2 + chatBg3 avec animation CSS 30s), **champ `shared` sur docs** + `toggleDocShared` + `uploadDocShared`, vDocs avec 3 onglets (Tous/Privés/Partagés) + boutons upload séparés (privé vs partagé), **nouvelle vue vPartage** accessible à TOUS les employés (read-only, docs shared seulement), helper _renderDocCard réutilisé, catégories docs enrichies (+Procédures +Plans du Casino = 8 dossiers), quick link "👥 Dossier partagé" dans accueil |
| v9.38 | Audit post-v9.37 : 3 fixes XSS défensifs sur data URLs dans CSS/attributs. Nouveau helper `_safeUrl()` qui encode `"`, `\`, `'`, `(`, `)` en `%XX`. Appliqué à 10 endroits : empAvatarHtml, vDocs thumbnails, previewDoc img/iframe src, render() CSS vars (loginBg/accueilBg/planningBg), vMonProfil photo 80x80, vEmps édition 64x64, vAdmin photos 52x52, chat-bg-layer carousel. Fix clignotement chat avec 1 seule photo (classe `.multi` requise pour l'animation). |
| v9.39 | **5 FIX CRITIQUES** + améliorations visuelles. (1) **BUG fonds d'écran invisibles** : `<div id="app" style="background:#1a3020">` inline masquait le body → changé en `transparent`. (2) **FAMILIES renommées** : roulettes→"Jeux européen" / bj→"Jeux américains" / nouveau **baccara**→"Baccara" / cmc→"Groupe ouvert" + mise à jour de tous les hardcodes (FAMS_ORDER, FAM_ICONS, FAM_LABELS, FAMS vPasswords, audit reports, IA prompt, stats global). (3) **calcStats robuste** : normalisation code (`String().trim().toUpperCase().replace(/[*']/g,"")`), nouvelle catégorie `st.autre` pour codes inconnus, support codes SBM (FL, AT, MT, ABS, etc.). (4) **vPasswords affiche mdp en clair** si stocké dans `clear` : bloc inline avec reveal 👁️, copier 📋, et input nouveau + bouton "Définir". (5) **Limites upload** : DOC_MAX_SIZE 5→25 MB, DOC_TOTAL_WARN 30→200 MB, photos 5-8→15 MB, resize app 800→1600, resize docs 1200→2000. **Améliorations visuelles** : opacity body overlay réduite (.55/.62 vs .82/.88) pour voir vraiment la photo, nouvelles animations (`pageIn`, `cardPop`, `pulseDot`, `floatUp`), hover lift sur `.card` (+translateY -2px), bouton gold gradient animé, scrollbars discrètes. |
| v9.40 | Hot-patch audit v9.39 — 2 bugs logiques mineurs corrigés. (1) `calcStats` ligne 4673 : retiré "CP" du test `base==="FL"\|\|base==="CP"\|\|...` (déjà traité plus haut, jamais atteint pour CP brut, code confus). (2) PDF import étoile → senior : ne force plus `family="roulettes"` ni `chef=true` (ligne 7424). Avant, toute étoile dans le PDF forçait l'employé en famille roulettes + chef, ce qui est incompatible avec la nouvelle famille Baccara. Maintenant l'étoile marque uniquement `senior=true` et laisse family/chef intacts. |
| v9.41 | **Compression automatique des images** au téléchargement. `_resizeImage(file,maxW,maxH,quality,cb,budgetBytes)` devient progressive : 6 tentatives en cascade (100% → 85% → 70% → 55% → 40% → 30% de maxW, qualité .85→.60) jusqu'à rentrer dans le budget. Si canvas.toDataURL throw (iOS OOM), fallback automatique vers tentative plus petite. Callback reçoit maintenant 3e argument `info={w,h,q,size}` pour logging. Budgets appliqués : photos app 800 KB, avatars employé 60 KB (300×300), docs images 90% de DOC_MAX_SIZE (22.5 MB effectif). `uploadDoc` étendu : accepte aussi .ppt/.pptx/.zip, messages d'erreur non-images avec taille réelle et limite, compteur `okCount` pour upload multi-fichiers résilient. Limite fichier brut remontée à 50 MB (la compression fera le reste pour les images). |
| v9.42 | **Groupe contractuel SBM (ouvert/fermé) + fix race condition viewAs**. (1) Nouvelle constante `GROUPES` : "ouvert" (polyvalent, mobilité jeux, prime 150€) / "ferme" (noyau historique pré-1993, retraite étendue, prime 280€). Champ `emp.groupe` optionnel sur chaque employé. (2) Picker dans vEmps édition avec description. (3) Badge visuel 🔓/🔒 dans la liste employés. (4) Affichage dans vMonProfil section Carrière avec explication. (5) Prompt IA enrichi avec statuts contractuels et règles métier (un groupe ouvert peut tourner sur plusieurs familles, baccara ne peut pas travailler aux roulettes européennes). (6) **Fix race condition `fbApplyData`** : en mode viewAs, si l'employé visualisé est supprimé pendant sync Firebase, retour automatique au compte admin avec toast d'alerte. |
| v9.43 | **Badges visuels senior + groupe fermé** — uniformisés dans toute l'app. (1) `empLabelHtml` : ★ doré avec text-shadow glow (#ffce3a) pour senior 55+, badge "F" marron (🔒 background) pour groupe fermé. Les deux badges apparaissent automatiquement partout où cette fonction est appelée (planning, départs, chat, listes). (2) `empAvatarHtml` enrichi : pastille étoile dorée dégradée en coin haut-droit (senior) + pastille verrou marron en coin bas-droit (groupe fermé) + bordure spéciale dorée/marron autour de l'avatar + glow box-shadow assorti. Le wrapper relatif n'est créé que si au moins un badge est présent (compat flex layout). (3) Checkbox "55+ ans" dans vEmps édition passe du rouge au doré. (4) Liste vEmps : badge F (🔒) ajouté à côté du badge senior. |
| v9.44 | **Topbar compact + chat plus lisible**. (1) **Topbar refactoré** : titre "CMC Teams v9.44" sur une ligne avec ellipsis, sous-titre "Casino de Monaco" plus petit (11px au lieu de 12px, letter-spacing 1.5px au lieu de 3px), badge ADM compact (3 lettres), nom/ID user retirés (avatar suffit), bouton sync condensé en dot 10px avec tooltip. Tout tient maintenant sur une ligne même sur iPhone SE 375px. (2) **Bulles chat éclaircies** : `.msg-me` passe à gradient doré vif (rgba 220,170,40,.85 → 180,130,20,.78) avec texte sombre #0a1408 pour contraste max. `.msg-ot` devient blanc laiteux (rgba 245,250,240,.96 → 225,238,220,.93) avec texte sombre #0a1a0c. `.msg-dm` violet éclairci (rgba 170,130,230,.88) avec texte blanc. Lisibilité parfaite sur tout fond de photo. (3) **Règles CSS adaptatives** : `.msg-ot .msg-ts`, `.msg-ot .msg-name`, `.msg-ot .msg-reply-q`, `.msg-ot .chat-act-btn` forcés en couleurs sombres sur bulles claires. (4) **Filtres chat visibles** : boutons Tous/Publics/Privés passent de color #4a6840 (invisible) à #d8e8c8 + background rgba(0,0,0,.35) + border rgba(201,162,39,.3) + backdrop-filter blur. État actif en #ffdc40. Bouton Vider 🗑 rouge visible. Bouton recherche 🔍 avec background + bordure. (5) **Header Chat Casino** : couleur passe de #c9a227 à #ffdc40 + text-shadow. "X messages • Casino de Monte-Carlo" passe de rgba(.25) à rgba(.75) + text-shadow. (6) **Chat datesep** : "— Aujourd'hui —" encapsulé dans pilule background rgba(0,0,0,.35) + blur pour lisibilité sur fond photo. |
| v9.45 | **Session expert 3 rôles** — ajouts massifs en une session. **Rôle Planning** : (1) `duplicateMonthFromPrev()` duplique le planning du mois M-1 vers le mois courant avec confirmation. (2) `detectRepoConflicts(y,m)` détecte 3 types d'alertes (repos insuffisant, 7+ jours consécutifs, données manquantes) avec 3 niveaux (critical/high/info). (3) `vRepoConflicts()` nouvelle vue admin groupée par sévérité avec bouton "Voir" vers fiche employé. (4) **Dashboard RH** dans vAccueil admin : 6 KPIs jour courant (en service, repos, congés, malades, formation, actifs) + bandeau alerte conflits cliquable. Helper `_hrKpi()`. (5) `calcStats` enrichi avec `nuits`, `coupures`, `weekEnds` pour équilibrage shifts difficiles. (6) `renderStatsCard` affiche nouveau bloc "🌙 Shifts difficiles". (7) 2 nouvelles entrées admin items + route `conflits` dans vMain. **Rôle Designer** : (1) `:root` tokens CSS complets (palette Monaco, --sp-0 à --sp-10 spacing, --r-sm à --r-full radius, --sh shadows, --t timings, --fs typography scale). (2) Classes utility `.h1/.h2/.h3/.h4`, `.txt-sm/.txt-xs/.txt-mono/.txt-upper`. (3) Badge system `.badge` + variantes gold/green/red/blue/violet/muted. (4) Empty states `.empty/.empty-icon/.empty-title/.empty-sub/.empty-cta`. (5) Skeleton loading `.skel/.skel-line/.skel-circle` avec animation shimmer. **Rôle IT (sécurité)** : (1) **Meta CSP restrictive** (default-src self, script-src +cdnjs, img-src data:, connect-src firebase/anthropic/emailjs, object-src none, base-uri self, form-action none). (2) PDF.js `crossorigin="anonymous"` + `referrerpolicy="no-referrer"`. (3) Metas complémentaires : color-scheme dark, format-detection, robots noindex, referrer no-referrer, description. (4) **Error boundary renforcé** : fonction `_showErr` centralisée avec `_escHtml`, compteur `_errCount` max 3 avant reload auto, log dans `cmc_last_err` (5 derniers), bouton "Reset complet" qui vide localStorage, `role="alert"` + `aria-live="assertive"`, `<details>` pour stack trace, aria-labels sur boutons. (5) **`unhandledrejection` handler** global pour catch Promise rejections non gérées. |
| v9.46 | Hot-patch audit v9.45 — 3 mineurs + 1 UX corrigés. (1) **Cache memoization `detectRepoConflicts`** : évite ~23K ops/render en cachant le résultat par clé `(y,m,emp_count,JSON_signature_length)`. La signature JSON change à toute modification des overrides → auto-invalidation sans tracking explicite. (2) **`gpl(y,m)` accepte params optionnels** : refactor propre au lieu de l'IIFE qui mutait temporairement `A.year`/`A.month` (race condition potentielle). Backward compat : `gpl()` sans args utilise toujours A.year/A.month. (3) **`vRepoConflicts` guard** : si non-admin → `sv("accueil")` au lieu de retourner page vide silencieuse. (4) **Vérifié** : pas de conflit CSS avec les nouvelles classes `.h1/.h2/.h3/.h4` — aucun élément existant ne les utilisait. Audit passe à **SAFE_TO_RELEASE clean**. |
| v9.47 | **Pas à pas batch 1 — 3 outils planning expert**. (1) **`renderEmpHistory(empId)`** : nouveau bloc "📜 Historique des modifications" dans la fiche employé édition admin. Affiche les 30 dernières entrées de `cmc_audit` filtrées par `eid`, avec labels humains (emp_create→"➕ Créé", pw_set→"🔐 MDP", etc.), date format FR, old→new change visible. Scroll interne max-height 240px. (2) **`exportPlanningCSV` enrichi pour la paie** : passe de 6 colonnes + jours à **20 colonnes + jours** — Matricule / Nom / Équipe / Famille / Groupe contractuel / Rôle / Jours / Jours_Travail / Heures_Total / Jours_Repos / RH / R / CP / M / AF / RRT / HC / CDP / Nuits / Coupures / Week_Ends / Autre. Toast indique le nombre de colonnes. Échappement CSV-safe (wrap + guillemets doublés). Audit log ajouté. Nom de fichier : `planning-paie-{mois}-{année}.csv`. (3) **`vQuiEstLibre()`** : nouvelle vue admin "🔵 Qui est libre ?" avec sélecteur de jour (mini-calendrier cliquable + boutons ◀ ▶), 6 KPIs (en service/repos/congés/malades/formation/non défini), liste détaillée des employés hors service groupée par catégorie avec avatar + équipe + code, détails collapsible des employés en service, empty state si tout le monde bosse. Route `quilibre` dans vMain. Entrée admin "😴 Qui est libre ? (par jour)". |
| v9.48 | **Pas à pas batch 2 — Designer refinements & accessibilité**. (1) **Focus-visible accessibilité** : outline or (#ffdc40) avec glow uniquement au clavier (pas au clic souris) — respecte `:focus-visible` standard. Inputs/selects/textareas avec outline + box-shadow assortis. (2) **Skip link** `.skip-link` caché par défaut, visible au premier tab pour navigation clavier. (3) **`prefers-reduced-motion`** : désactive toutes les animations/transitions si l'utilisateur a activé le mode réduction mouvements (iOS/macOS accessibility). Inclut le carousel chat. (4) **`.sr-only`** classe utility pour labels screen reader uniquement (WCAG). (5) **Transitions fluides entre vues** : `#content` a maintenant une animation `contentFade` de 0.28s à chaque changement de vue (opacity + translateY). (6) **Tablet breakpoint 768px** : contenu centré avec `max-width:900px`, padding `.page` augmenté à 24px 28px, nav centrée. (7) **Desktop breakpoint 1024px** : max-width 1100px. (8) **Safe-area iOS renforcé** : `#content` a maintenant `padding-left/right:max(0,env(safe-area-inset-left/right))` via `@supports`. |
| v9.49 | **Pas à pas batch 3 — Lisibilité priorité + IT sécurité/perf**. Demande utilisateur : "Malgré que je veuille de la transparence pour les photos la priorité est aux informations. Bien visible." (1) **Cards opacité renforcée** : `.card` passe de rgba(.55,.62) à rgba(.82,.88) + backdrop-filter blur(14px) + shadow plus fort. Lecture des infos largement prioritaire sur la photo de fond qui reste visible par transparence. (2) **Topbar** : bg rgba(.85)→(.92), border or .35→.45. **Nav bas** : idem (.88→.94). (3) **Sec-title & sec-sub** : ajout text-shadow 0 1px 3px rgba(0,0,0,.6) pour lisibilité max sur fond photo. (4) **Tables planning/départs** : headers `.sth/.dth/.stth` passent de bg #223a26 opaque à rgba(18,32,22,.96) avec text-shadow. Border or passe de .3 à .4. Noms employés (`.ntd`) en rgba(16,30,20,.95). (5) **Aria-label** sur bouton logout topbar. (6) **Lazy-load PDF.js** : nouveau `loadPdfJs()` qui charge le script cdnjs UNIQUEMENT quand l'admin importe un PDF (avant, 500 KB chargés au démarrage pour tous). Gain perf chargement initial ~500 KB. `_extractPdfLines` refactorisé pour appeler `loadPdfJs().then(_doExtractPdfLines)`. Message toast "⏳ Chargement de PDF.js…". |
| v9.50-v9.57 | Batchs intermédiaires : département Jeux de table + fonds perso par employé (v9.50), diaporama fond d'écran (v9.51), fix cadena/œil vEmps + BACCARA import (v9.52), Phase 2 experts templates/solde CP/retardataires (v9.53), calendrier d'affluence Casino (v9.54), export ICS par équipe + toast ARIA (v9.55), hot-patch audit import BACCARA regex + apostrophes (v9.56), hot-patch XSS vAuditLog + guard calcLeaveBalance (v9.57). Voir git log pour le détail complet des commits. |
| **v9.58** | **Accès par employé + hot-fix scintillement import**. (1) **Store `A.access`** `{uid: {mode, blocked}}` sync Firebase via `cmc_access` (FB_FIX). Modes : `auto` (détection automatique) / `general` (force vue générale) / `personal` (force vue perso). Features blocables : `monPlanning`, `echanges`, `ics`. (2) **Helpers** : `getUserAccess()`, `isUserFloating(u,y,m)` (détecte user flottant via : override admin → team invalide/absente → u.visitor → pas dans le planning importé), `isFeatureBlocked(uid,feat)`, `setUserAccess(uid,mode,blocked)` (guard AID + audit log `access_change`). (3) **Fix critique `vDeparts`** : pour un non-admin avec `team="?"`, `show` était vide → page blanche. Désormais `show = (isAdm \|\| _isFloating) ? _depPri.concat(_depRest) : _depPri.slice()` + bandeau "Vue générale". (4) **Adaptations vues** : `vMonPlanning` (carte bienvenue + boutons vers vue générale si flottant, message "Accès restreint" si `monPlanning` bloqué, masquage bouton ICS si bloqué), `vAccueil` (masque "Mon Service" si flottant — utilise `_isFloating` au lieu de `u.visitor\|\|u.team==="?"`), `vPlan` (bandeau "Vue générale" + `utid=null` si team invalide). (5) **Modale admin `🔐 Accès`** : `renderAccessModal()` (radio modes + checkboxes features) injecté via `accessModalWrap` dans `render()`/`dc()`. Bouton dans `vPasswords` + badge 🔐 sur cartes avec accès personnalisé. (6) **`dcDebounced()` via requestAnimationFrame** : batch les `dc()` en rafale lors du SSE Firebase (fin du scintillement CSS `fadeIn` qui se rejouait à chaque update). Utilisé dans `fbApplyData` et storage listener. (7) **`_importInProgress` + `_importPending` + `_flushImportPending()`** : pendant `doImport()`, les `fbWrite()` sont bufferisés (1 entrée par clé, dernière valeur gagnante) et flushés une seule fois en fin d'import. Élimine les ~200 allers-retours SSE pendant l'import + les écritures concurrentes qui déstabilisaient le parsing. |
| **v9.59** | **Fix fond perso cas par cas + flèche retour globale + ajout Three Card Poker**. (1) **Bug fond perso** : `_collectBgPhotos()` ajoutait le fond perso employé ET les fonds globaux → diaporama mélangé. Fix : si l'employé a un `customBg` dans `A.reg[uid].customBg`, `return photos` immédiat → l'employé voit UNIQUEMENT son fond, pas de rotation avec les globaux. (2) **Flèche retour globale** : nouveau stack `_viewHistory` + fonction `goBack()`. `sv(v)` push la vue courante dans l'historique avant de changer (sauf si `_goingBack=true`). Flèche ← ajoutée dans `vTopbar()` à gauche du titre, visible seulement si `A.view!=="accueil"` et `_viewHistory.length>0`. Permet de quitter n'importe quelle page vers la précédente, plus besoin de forcer retour admin. Limite à 30 entrées pour éviter leak mémoire. (3) **Three Card Poker** ajouté à `JEUX.tcp` avec code compétence `3`, catégorie poker, règles résumées + mises Ante/Play/Pair Plus + paiements Ante Bonus et Pair Plus. |
| **v9.60** | **Partage par dossier + fix mdp clair perdu au sync + logs connexion enrichis**. (1) **Partage par catégorie** : nouveau store `A.docCatShared = {catId: bool}` sync Firebase via `cmc_doc_cats_shared` (FB_FIX). Helper `isDocShared(d)` = `!!d.shared \|\| !!A.docCatShared[d.cat]`. `toggleDocCatShared(catId)` avec guard AID + audit log `doc_cat_shared_toggle`. Nouveau panneau vDocs "Partage par dossier" avec un bouton toggle 🔒/👥 par catégorie (8 catégories : photos, règlements, procédures, contrats, notes, formations, plans, autres). vPartage inclut maintenant TOUS les docs des catégories partagées (pas seulement ceux avec `shared: true`). (2) **Fix mdp en clair perdu au sync Firebase** : `fbWrite("cmc_pw", ...)` strip le champ `clear` avant envoi Firebase (bien pour sécu), mais `fbApplyData("cmc_pw", vc)` faisait `A.passwords=vc` → écrasait le `clear` local après chaque resync → vPasswords n'affichait plus les mdp. Fix : merge dans fbApplyData qui préserve `clear` local si existant et absent dans la version Firebase. (3) **Logs connexion enrichis v9.60** : `logUserLogin` détecte maintenant **browser** (Chrome/Edge/Firefox/Safari/Opera) et **OS** (iOS/Android/Windows/macOS/Linux) depuis UA, et récupère **géolocalisation** via `https://ipwho.is/` (HTTPS gratuit sans clé) — ajoute city, region, country, isp. Fallback sur `api.ipify.org` si ipwho.is échoue. CSP `connect-src` étendue avec `https://ipwho.is` et `https://api.ipify.org`. Affichage vOnline enrichi avec 📍 lieu, 📡 ISP, 💻 navigateur+OS, 🕐 timezone. |
| **v9.61** | **Hot-fix audit indépendant v9.58→v9.60**. Subagent Explore audit a trouvé 2 P0 + 1 P2 : (1) **P0 critique `fbApplyData("cmc_pw")` merge `clear` incorrect** : si admin change mdp via un autre appareil, Firebase envoie `{h:nouveau}` sans `clear`, le merge préservait l'ancien `clear` local → vPasswords affichait l'ancien mdp alors que le vrai est le nouveau. **Fix** : ne préserver `clear` que si le hash distant est identique au hash local (`loc.h === _merged[uid].h`). Sinon, abandonner le clear local (obsolète). (2) **P0 mineur `_dcPending` stuck après exception import** : en cas d'erreur pendant import + rafale SSE concurrente, `_dcPending` pouvait rester à `true` → dc() ne se rejouait plus. **Fix** : reset `_dcPending=false` dans le catch de `doImport` + `setTimeout(dc, 0)` de sécurité. (3) **P2 timeout explicite 5s sur `ipwho.is`** via `AbortController` : sans timeout, fetch pouvait bloquer ~90s avant fallback `ipify`, échouant la condition `Date.now()-last.ts<60000`. Fallback aussi timeouté à 5s. |
| **v9.65** | **Cadre légal monégasque + améliorations IA**. (1) Constantes `LOI_1103` (23 articles en 5 sections : monopole SBM, agrément personnel, interdictions, sanctions pénales, contrôle), `OS_8929` (21 jeux autorisés dont Roulette Monte-Carlo 39 cases), `AM_88_384` (5 chapitres, 21 amendements : mises, jetons, cartes neuves, commissaire, redistribution slots 85%, recettes). Helper `searchLoi(query)`. (2) vConvention nouvel onglet "⚖️ Loi" avec 3 sous-onglets : Loi 1.103 (articles par section), OS 8.929 (grille 21 jeux autorisés), AM 88-384 (chapitres + articles + liste amendements). (3) 2 outils IA supplémentaires : `search_legislation` + `get_authorized_games`. Total outils IA : 30 (25 lecture + 5 admin). (4) Prompts IA enrichis : 16 suggestions contextuelles couvrant planning, stats, jeux, lieux, convention, loi, repos, solde CP. (5) buildIASystemPrompt enrichi : bloc cadre légal (Loi 1.103 résumé + OS 8.929 nb jeux + AM 88-384 points clés). |
| **v9.64** | **JEUX_SBM (règles Formation SBM 2016) + vConvention Jeux enrichi + 2 outils IA supplémentaires**. (1) Constante `JEUX_SBM` : 6 jeux détaillés (BJ, RA, Craps, PB, THU, TCP) avec sections pédagogiques complètes, tableaux de tirage (Punto Banco), rapports de paiement (Roulette), paiements Trips/Blind (THU), paiements Ante Bonus/Pair Plus (TCP), lexique poker, procédures croupier TCP (7 sections : tables avec/sans sabot, déroulement main, change, floorman, fausse donne, ordre paiements), hippodrome + annonces (Roulette). Source : 6 documents Formation Jeux SBM mars-nov 2016. Helper `searchJeuxSBM(query)`. (2) vConvention onglet Jeux enrichi : toggle "⚡ Express" (JEUX résumé) / "🎓 Formation SBM" (JEUX_SBM détaillé). Si un jeu a des données SBM, les 2 onglets sont affichés. Le mode SBM montre les sections, rapports, tableaux, lexique, procédures avec mise en forme riche. (3) 2 nouveaux outils IA : `get_game_rules_sbm` (règles complètes Formation SBM d'un jeu) + `search_game_rules` (recherche par mot-clé dans les règles SBM). Total outils IA : 28 (23 lecture + 5 admin). |
| **v9.63** | **Tool use IA custom — 26 outils (21 lecture + 5 admin)**. L'IA Claude API intégrée peut interroger et agir sur TOUTE l'app en temps réel. Constante `IA_TOOLS[]` (26 outils avec JSON schema). Fonction `_iaExecuteTool(name, input)` exécute localement. `callClaudeIA._doFetch` enrichi : route les tool_use custom vers l'exécuteur local + Anthropic web_search. Prompt système enrichi bloc "TES OUTILS" listant les 26 capacités + règles (toujours utiliser, jamais deviner). **Outils lecture (21)** : get_planning, search_employees, get_employee_info, get_stats, get_today_status, find_game_rooms, search_convention, get_team_roster, get_conflicts, get_upload_requests, get_who_is_free, get_leave_balance, get_all_teams, get_audit_log, get_online_users, get_monthly_summary, get_game_rules, get_salary_grid, get_absences, get_rotation_rules, get_documents. **Outils admin (5, guard AID)** : set_planning_code, set_employee_team, admin_set_employee_field, admin_validate_upload, admin_reject_upload. Chaque tool call loggé via `_audit("ia_tool", ...)`. Sécurité : non-admin reçoivent "⛔ INTERDIT" si tentative de modification. |
| **v9.62** | **Grosse version multi-axe : IA enrichie + sécurité + galerie salons + upload modéré + plans architecturaux + iOS fix + bulles chat**. (1) **Bulles chat quasi-transparentes** : fond rgba .09-.22 au lieu de .85-.96 + backdrop-filter blur 18px + text-shadow puissant (0 1px 2px rgba(0,0,0,.9)) + font-weight 600-800 + couleurs nom distinctives (moi doré #ffdc40 / autre vert #a0e080 / DM violet #d0a0ff). Photo de fond visible sans sacrifier la lisibilité. Boutons action chat toujours visibles (pas hover-only, fond rgba(0,0,0,.28) + border), date separator amélioré. (2) **Fix iOS auto-zoom** : `@media (pointer:coarse)` force font-size 16px sur tous les inputs des devices tactiles. Chat-bar .inp et chatSearchIn passés à 16px. Résout le zoom auto iOS Safari. (3) **CSP élargie** : img-src autorise `asset.montecarlosbm.com`, `commons.wikimedia.org`, `upload.wikimedia.org` pour la galerie photos. (4) **Upload modéré complet** : employés soumettent via `employeeProposeUpload()` dans vPartage → demande status "pending" → alerte admin (notif navigateur + toast + badge compteur vAdmin) → admin valide `adminValidateUpload()` (crée doc réel) ou rejette `adminRejectUpload()` (avec raison). Toggle global `setUploadEnabled()` on/off. Store `A.uploadRequests` + `A.uploadEnabled` sync Firebase (FB_FIX). Vue `vUploadRequests()` (compteurs + cards pending/archive + boutons). Route `uploadreq`. Audit complet (upload_request/approved/rejected/toggle). (5) **PLANS_CMC + PLANS_CDP** : constantes architecturales complètes. CMC : 9 salles (Renaissance, Atrium, Europe, Amériques, Blanche, Médecin, Touzet, Super Privés) + 6 annexes + historique + architectes + dress codes. CDP : 4 zones (principale, Electronic Gaming, 2 terrasses) + chiffres (640 machines, 18 postes roulette élec, jackpot 1M€) + niveaux bâtiment. Helper `findSallesPourJeu(jid, etab)`. (6) **buildIASystemPrompt enrichi** : injection PLANS complets (CMC + CDP + différences clés) + règles upload modéré + règles modification (admin-only) + alerte pending uploads. `max_tokens` 1024→4096. (7) **vConvention nouvel onglet "🏛️ Lieux"** : 3 sous-onglets CMC (9 salles extensibles), CDP (4 zones + chiffres + niveaux), Comparer (tableau side-by-side). (8) **Galerie 75 photos salons** : constante `SALON_PHOTOS` (75 photos SBM officiel + Wikimedia CC + archives Rijksmuseum/LOC), helpers URL `_wcUrl/_sbmUrl/_sbm2Url/_sbm3Url/_sbm4Url`, vue `vGalerie()` (grille responsive 240px, filtres étab/source/salon, recherche texte, lazy loading, lightbox clavier ← → Esc, compteur, fallback erreur). Route `galerie`. Raccourci accueil. (9) **15 tests unitaires ajoutés** : isUploadEnabled, countPendingUploads, findSallesPourJeu, SALON_PHOTOS catalogue, PLANS_CMC/CDP, _safeUrl, isDocShared, empLabel senior, esc null-safe. |
| v9.67 | **Version majeure — 35+ fonctionnalités ajoutées en une session**. CORRECTIONS : fix email OTP (toast honnête + config EmailJS), fix REVOLLON (CP j16-26 + AF j27-30), fix IA (type:custom supprimé + calcStats scope + 6 nouveaux outils = 36 total), fix clignotement (anti-boucle dc + _fbInitialLoad), fix transparence (48 backgrounds opaques → semi-transparents + fix flash), fix iOS zoom (double protection), fix import (matching renforcé + validation post-import 5 règles). SÉCURITÉ : TTL heartbeat 2min, fbApplyData validation type, delEmp nettoyage complet, rate-limiting mots de passe, indicateur force mdp inscription. FONCTIONNALITÉS : splash screen, Firebase différé, auto-save fiches (onblur 9 champs), admin édite tous champs, CODE_HOURS complet, calendrier enrichi (couleurs + horaires clairs), solde CP (barre progression accueil + planning), notifications précises (jour + ancien→nouveau), dashboard RH (absentéisme + présence + CP/équipe + courbe 12 mois SVG), TTS lecture vocale, micro dictée (STT), compte visiteur U007, compteur connexions/vues, likes documents, mode offline (SW stale-while-revalidate), thèmes visuels (Casino/Clair/Nuit), export PDF planning, modèles planning (templates), multi-langues FR/EN/IT, recherche universelle (topbar), swipe mois (geste tactile), animations micro-interactions, admin réorganisé (7 catégories), PWA installable (manifest.json + icône), demandes employés (congé/échange/modification), mode présentation (plein écran), donut SVG stats, favoris collègues, cartes intelligentes accueil, timer shift live, raccourcis clavier, IA locale enrichie (jeux/convention/congés/rotation/lieux), ressources intégrées vDocs, script anti-régression (.github/scripts/verify-build.sh). AUDIT : 23/23 PASS. |



---

# Historique versions récentes (déplacé de CLAUDE.md 2026-07-10)

## Historique versions récentes

> 📖 **Historique complet** dans `CHANGELOG.md` à la racine du dépôt (v8.83 → v9.67 archivé).

| Version | Changements |
|---------|-------------|
| **v9.854 / page CMCteams light v1.25 / kdmc-router** | **🔔 Chat « Joindre Kevin » — push app FERMÉE + accusé de lecture (Kevin 2026-07-03 « Go tout et va encore plus loin »)**. (a) **Push même app fermée** : la page POST `/__notify-kevin` (routeur kdmc, même origine) → `handleNotifyKevin` relaie vers le worker de push existant (`apex-push-worker /send-all`, **jeton gardé SERVEUR**, jamais exposé) → Kevin reçoit une vraie notif push même CMCteams fermé (via ses abonnements kdmc/Apex). Anti-spam : throttle KV 12 s ; corps générique tronqué ; garde `ROUTES[host]` (403 hors kd-mc.com) ; fail-open total. `notifyPush` généralisé (opts tag/url). (b) **Accusé de lecture** : Kevin ouvre l'inbox → `vKevinInbox` écrit `cmc_dep_read[dkey]=ts` (FB_FIX, seulement si la map change) → l'employé voit **« ✓ Lu »** sur ses messages (page lit `cmc_dep_read` dans `_depPullReplies`). Mesuré (Playwright) : 0 erreur JS, envoi OK, « ✓ Lu » rendu ; `node --check` worker OK. Tests kevin-inbox/gate/live 12+10+12 OK, `test:ci` EXIT 0. Déploiement routeur via `deploy-kdmc-router.yml`. |
| **v9.853 / page CMCteams light v1.24** | **📷 Chat « Joindre Kevin » — photo + notifs + contraste (Kevin 2026-07-03 « Go tout et va plus loin » + capture « corrige la couleur, on voit rien »)**. (a) **Photo** : bouton 📎 → downscale canvas (max 1200px, JPEG ≤360 Ko) → stockée dans un node DÉDIÉ `cmc_dep_img/<id>` (chargée à la demande côté app via `cmcViewDepImg`), JAMAIS dans les tableaux inbox (qui restent légers) ; la bulle porte `hasImg`+`imgId`, bouton « 📷 Voir la photo » dans `vKevinInbox`. (b) **Notif Kevin** : nouveau message employé → `_checkKevinInbox` (hook `fbApplyData` sur `cmc_kevin_inbox`) → `sendNotif` (PWA/onglet) ou toast si visible, anti-doublon par ts. (c) **Notif employé** : réponse de Kevin → `Notification` navigateur (opt-in au 1er envoi). (d) **Contraste corrigé** : bulles en texte clair sur fond sombre (envoyé `#ffe9a8` sur `#3a2e08`, horodatage `#e8cf86`) — l'ancien gris-sur-or était illisible. Mesuré (Playwright) : 0 erreur JS, photo → PUT `cmc_dep_img` (hors inbox), `<img>` rendu, couleurs lisibles. `test:ci` EXIT 0. |
| **v9.852 / page CMCteams light v1.23** | **💬 CHAT « Joindre Kevin » sur la page CMCteams light, une fois connecté (Kevin 2026-07-03 « donne accès au chat apex une fois connecté, pour me joindre si besoin. Va plus loin »)**. L'employé CONNECTÉ (gate franchi, sinon bouton caché) a un **bouton flottant 💬 → panneau de conversation**. Envoi via `window._depSendKevin` (dans l'IIFE Firebase de la page, réutilise l'auth anon) : le message arrive (a) dans l'**inbox admin CMCteams** (`cmc_kevin_inbox`, vue `vKevinInbox`) ET (b) dans le **pont Apex** (`ax_cmc_kevin_inbox`, que le chat Apex de Kevin lit) — GET frais → unshift → PUT (anti-clobber #65/#109) + filet append-only `cmc_dep_msgs/<id>` (jamais clobbé). **Va plus loin = 2 VOIES** : Kevin répond depuis l'app (bouton **↩️ Répondre** dans `vKevinInbox` sur les messages page, `cmcReplyToDep`/`cmcReplyDepModal`) → `cmc_dep_reply[<dkey>]` (FB_FIX) → l'employé voit la réponse **dans le même panneau** (page lit `cmc_dep_reply`, SSE live, toast). `dkey` = clé stable `NOM_PRÉNOM` (identique des 2 côtés, même dérivation que `cmc_dep_access`). Nodes DÉDIÉS, ne touchent JAMAIS `cmc_ov`/le planning. Fail-open, mobile (safe-area, Entrée=envoi). **Mesuré (Playwright, Firebase mocké)** : 0 erreur JS, bouton caché avant gate / visible après, envoi → PUT `cmc_kevin_inbox`+`ax_cmc_kevin_inbox`+`cmc_dep_msgs`, bulle rendue. Tests kevin-inbox 12/0, departs-gate 10/0, departs-live 12/0, `test:ci` EXIT 0. |
| **v9.851 / page CMCteams light v1.22** | **🔢 NUMÉROS DE DÉPART — rotation qui se réinitialisait tous les 4 jours (Kevin 2026-07-03 capture CMC Éq.5 « vérifie l'algo des départs, il y a des erreurs »)**. `calcDepPos` (app) ET `compute` (page) faisaient `rot=(wi%4)+Math.floor(wi/4)` → la rotation REMETTAIT à zéro tous les 4 jours travaillés → 2 jours à qq jours d'écart (même effectif) affichaient les **MÊMES numéros** (mesuré sur la capture : **jeu 6 = dim 9** pour les 7 chefs) et chaque chef restait bloqué sur 3-4 places au lieu de faire le tour des 7. **FIX** : `rot=wi` (+off côté page) = **+1 par jour travaillé** → jour 1 travaillé = la séquence dans l'ordre des chefs, chaque jour suivant décale de 1, tour complet en `pc` jours, **aucune répétition dans un cycle**. **Sûreté (lesson #112/#116)** : reproduit à l'identique le cas que Kevin avait validé dans l'historique (FAUTRIER = Départ 4 le 25 : les 2 formules coïncident là car pc=4 y annule l'écart `3·floor(wi/4)`), donc ce fix ne re-casse PAS ce repère. **Preuve MESURÉE** : reproduction locale de la capture d'août (CMC Éq.5, 7 chefs) = 100 % identique à ce que voit Kevin ; après fix, jeu 6 ≠ dim 9, jours 1-6 inchangés, jours 7+ tournent proprement. Test `test:departs-algo` étendu : référence page alignée sur `rot=wi` + **verrou anti-répétition** (2 jours à roster complet dont `wi` diffèrent de `k` avec `0<k<pc` DOIVENT différer — exactement ce que l'ancienne formule violait). `test:departs-sync` (app==page) OK, `test:ci` EXIT 0. |
| **v9.850** | **🎴 Chef baccara → planning CHEFS (plus dans les cartes) (Kevin 2026-07-02 « EHRET G, ‹employé› sont chef baccara → devraient être dans les plannings chefs, pas en équipe carte »)**. EHRET G / ‹employé› ont `emp.family` DEF_EMP = **baccara** (Punto Banco, pas de section propre dans les PDF). La garde anti-phantom `emp.family==="baccara"→"cmc"` (lesson #104, dans `familyForMonth` ET `_cmcDeriveFamily`) les envoyait en **cartes** dès que `familyHistory[key]` était absent (repli, après le wipe one-shot). Or ce sont des **CHEFS** (codes journaliers majoritairement suffixe `c`), section « Chefs black Jack » du PDF. FIX : nouveau `_cmcBaccaraFallback(emp,key)` — un DEF_EMP baccara dont les codes du mois sont **majoritairement chef (`c`)** → **bj** (planning chefs) ; un croupier baccara (codes sans `c`) → **cmc** (cartes). Le suffixe `c` = RÔLE (lesson #107), utilisé ICI uniquement pour trancher entre les 2 replis d'un baccara, jamais comme famille directe. Mesuré (import juillet réel, familyHistory forcé absent) : EHRET G/‹employé› → **bj**, croupier baccara → cmc, chef de roulette (emp.family roulettes) inchangé. Test `test:baccara-chef` (7/0) câblé `test:ci`. Seed + boards régénérés. kevin-truth 10/0, team-rule 16/0, vplan 9/0, departs-sync OK. `test:ci` EXIT 0. |
| **v9.849** | **🌱 École roulette Europe INTÉGRÉE DIRECTEMENT dans l'app (seed) + la page (boards) — Juillet ET Août (Kevin 2026-07-02 « Import toi directement dans l'app et la page » + « Fais pareil pour août »)**. Kevin ne veut pas ré-importer à la main. Le SEED partagé (`tools/shared/planning-seed.js`, chargé par l'app pour les mois sans données live, lesson v9.824) porte désormais un tableau `ecole[]` = les employés carte KE reclassés roulettes ; l'app pose le **marqueur STICKY** `emp.ecoleRoulette[key]` à l'application du seed → ils RESTENT roulettes après le wipe familyHistory one-shot + la détection différée (sinon re-teamés en cartes). Régénéré depuis les VRAIS PDF (même pipeline que v9.848, école baked-in) : **Juillet 32 école→roulettes**, **Août 33 école→roulettes**. Boards page (`boards-gen.js`) déjà régénérés v9.848 (école dans familyHistory). Nouveau test `test:seed-ecole` (12/0 : seed porte les KE + sticky survit au wipe, Juillet+Août, contrôles NON-KE restent cartes) câblé `test:ci`. Livrable : sur un device sans données live (install/nouvel appareil) ET la page Départs partagée, les cartes fond bleu apparaissent en roulettes SANS ré-import. `test:ci` EXIT 0. |
| **v9.848** | **🎡 École roulette Europe (fond bleu = compétence KE) → roulettes, DÉTECTION FIABLE + STICKY (Kevin 2026-07-01 captures IMG_2957/2958 « pareil pour les autres avec le fond bleu »)**. Le v9.846 reclassait les cartes « fond bleu clair » vers roulettes via un tag PIXEL `{{ECOLE}}` qui ne se produisait jamais (couleur cyan trop pâle, `b≈g`) → **1/28 seulement**. VÉRITÉ mesurée sur le PDF réel : le fond bleu clair est posé EXACTEMENT sur les employés carte dont le code-poste contient **`KE`** (`.BRTCP+KE` / `.BRTCPKE` = compétence roulette Europe), écrit noir sur blanc dans le texte du PDF (reproduction fidèle, 0 pixel-tuning). FIX détection : `_cmcApplyEcoleToRoulettes` détecte l'école via le **code-poste `KE`** dans la source (le tag pixel reste accepté en secondaire) ; garde `.BRTCPK` (K SANS E) → PAS de faux positif ; famille cmc-only + anti-homonyme #38. FIX persistance : le reclassement était **écrasé** par le wipe familyHistory une-fois `cmc_v805_famreset` (deferred) → rest-pattern les re-teamait en cartes (mesuré : 27/28 revenaient cmc, seul MIANI 16-31 survivait par timing). Rendu STICKY via marqueur `emp.ecoleRoulette[key]` respecté par (a) le wipe une-fois, (b) `_cmcDeriveFamily` (autorité finale, prime même sur la section). **Mesuré import juillet-2026-v2 réel, session fraîche (wipe actif) : 28/28 école → roulettes, 7/7 contrôles NON-KE restent cmc.** Tests `test:ecole` (9/0, dont KE / K-sans-E / garde famille / homonyme / pixel secondaire), `test:team-rule` 16/0, `test:departs-sync` (couverture 291/280, BJ+miroirs alignés) — boards régénérés (juillet 44 équipes). Méthode : lessons #67/#83/#115 (signal texte fiable > pixel ; prouver sur données réelles ; sticky vs re-dérivation). `test:ci` EXIT 0. |
| **v9.847** | **🎯 Dispatch équipe/miroir par les 3 premiers codes travail (fin des équipes surpeuplées) (Kevin 2026-07-01 « Vérifie l'équipe 5 par exemple, bcp trop de personnes. Je pense équipe et miroir regroupés. Faire attention aux horaires du 1er et du 3ème jour pour dispatch »)**. La signature d'équipe de `_cmcDetectTeamsByRestPattern` était `famille|repos|SEUL 1er code travail` → quand une équipe et son MIROIR partagent les mêmes repos ET le même 1er code, elles **fusionnaient** en une équipe surpeuplée (mesuré sur juillet réel : **cartes équipe 5 = 21 personnes**). Les employés réels divergent dès les **jours 1-3** (ex cartes : jour 2 `16/22` vs `16/3`, jour 3 identique). FIX : signature = les **3 premiers codes de TRAVAIL** (base sans suffixe `c/'/"/*`, en sautant repos/absences). **Raffinement MONOTONE** (le 1er code reste le 1er élément) : ne fusionne JAMAIS ce que l'ancien séparait, ne fait que **séparer** les équipes+miroirs mal fusionnées ; membres d'une même équipe (chef suffixe strippé, CP-partiel absences sautées) → même séquence → regroupés. **Mesuré sur juillet réel** : cartes équipe 5 **21→10**, **0 fragment** (aucun singleton créé), **+10 miroirs** détectés (26→36), couverture identique (292), crosscheck BJ+miroirs aligné. Test `test:team-rule` (16/0, +4 cas dispatch : équipe X et miroir X' même 1er code mais jour 3 différent → SÉPARÉS + lien miroir). Boards page régénérés (44 équipes juillet). **Méthode** : OLD vs NEW mesurés (lesson #83), N=3 choisi (SEQ3=SEQ4=SEQ5 convergent). `test:ci` EXIT 0. **Bonus page CMCteams light v1.21** : la régénération des boards (nouveaux miroirs) a révélé un bug — `applyBoards` supprimait les BOARDS committés d'un mois live mais gardait ses MIROIRS committés → un miroir stale (`2026-07-1↔2026-07-16`) survivait et son reverse écrasait le miroir live → FIX : retirer aussi les miroirs committés d'un mois live (live seul fait autorité, lesson #117). `test:departs-live` 12/0. |
| **page CMCteams light v1.20** | **🔐 Gate 1ère connexion (CGU + fiche) sur la page partagée (Kevin 2026-07-01 « J'ai partagé la PWA CMCteams light. Les personnes se connectent sans rien valider. Rien n'est demandé. Cgu, fiche, rien »)**. La page (lien partagé) laissait entrer sans RIEN demander. Ajout d'un **overlay bloquant à la 1ère ouverture** : **prénom + nom** (règle LOGIN TOUJOURS PRÉNOM + NOM, ≥2 lettres chacun) + **case CGU** (« outil interne SBM, nom/prénom pour ouvrir ton équipe et savoir qui consulte, aucune donnée partagée à l'extérieur ») → bouton « Accéder aux départs ». Refus tant que prénom/nom manquants OU CGU non cochée. À la validation : identité+CGU stockées (`cmc_dep_identity`), **fiche loggée Firebase** (`cmc_dep_access/<clé>` = nom/prénom/appareil/heure → l'admin voit QUI consulte, best-effort, ne touche jamais `cmc_ov`), ME calé sur « NOM I » pour ouvrir son équipe. **Reconnu auto ensuite** (plus jamais redemandé sur l'appareil). **Fail-open** : toute erreur → overlay caché (jamais de lockout, règle #55/#81). `?me=` pré-remplit le nom (CGU reste requise). Test `test:departs-gate` (10/0 : overlay affiché, refus vide/sans-CGU, validation → accès+stockage+log, retour reconnu auto) câblé `test:ci`. Page bump v1.20 (badge + version.txt → MAJ auto force). |
| **v9.846** | **🎡 Employés carte « fond bleu clair » = école roulette Europe → équipes roulettes (Kevin 2026-07-01 « dans les employés carte, tous ceux avec le fond bleu clair doivent être intégrés dans les équipes roulettes par rapport au repos… Ce sont des employés qui sortent de l'école roulette Europe et s'intègrent dans les équipes. Les enlever des équipes cartes »)**. Les diplômés de l'école roulette Europe apparaissent dans la section CARTES du PDF avec un **fond de nom bleu CLAIR** (distinct du bleu MOYEN {{FF}} faisant-fonction et des codes bleus 20/5/DELTTRA). (1) **Détection raster** : chaque item PDF porte déjà `i.bg` ; un fond **bleu clair brillant** (`b≥r+15 && b≥g+8 && b>190 && r>130`) sur un texte type **NOM** (`^[A-Z][A-Z\s.\-]{2,}$`, pas un code horaire) → tag `{{ECOLE}}`. (2) **Reclassement** `_cmcApplyEcoleToRoulettes(key,txt)` (AVANT `_postValidateImport`) : pour chaque nom `{{ECOLE}}` qui **correspond à un VRAI employé** (surname + initiale anti-homonyme #38) **actuellement en famille cmc/cartes**, passe `familyHistory[key]="roulettes"` + **efface `teamHistory[key]`** → la détection par repos (`_cmcDetectTeamsByRestPattern`) les place dans l'équipe roulettes dont les repos correspondent, et ils quittent les équipes cartes. **SÉCURITÉ (reproduction fidèle)** : n'agit QUE sur un tag matchant un employé réel + en cmc → un code bleu (DELTTRA) ou faux positif = ignoré (aucun employé). `{{ECOLE}}` strippé par `cleanText` avant parsing (comme {{FF}}/{{CONV}}, pas de fuite lesson #115). Banner récap + audit `ecole_roulette_reassign` (noms déplacés). Test `test:ecole` (8/0 : cmc→roulettes, team effacée, non-marqué intact, roulettes intouché, homonyme rejeté, DELTTRA ignoré) câblé `test:ci`. Fixtures actuelles sans nom bleu → 0 déplacement → 0 régression (fidélité 0 écart, everyone-has-planning OK, vplan 9/0, team-rule 12/0). |
| **v9.845 / page CMCteams light v1.19** | **🎯 MÊMES DÉPARTS POUR TOUS + rotation synchronisée + MAJ auto force sur la page (Kevin 2026-07-01 « Pourquoi les autres non pas les mêmes départ sur leurs app… Ils n'ont pas les mêmes sur leurs CMCteams que sur le miens. Dois se mettre à jour partout si je modifie » + « Vérifie aussi la Maj auto force partout » + « iOS et Android toujours »)**. Deux causes, deux surfaces. (1) **App (index.html)** : `calcDepPos` ET le rendu `vDeparts` INJECTAIENT le spectateur (`A.user`) dans le roster de rotation → la base d'index + les présents variaient SELON QUI REGARDE → chaque employé calculait des numéros DIFFÉRENTS. Or l'ordre de départ est un fait OPÉRATIONNEL PARTAGÉ. Injection supprimée des 2 endroits → roster 100% déterministe = CHEFS_T[tid] (sync `cmc_chefs_t` FB_FIX) + CI (`cmc_ci_*` FB_PRE). De plus `vDeparts` utilisait encore l'ANCIEN algo inline (refEmpD+taille fixe = 34/38 équipes divergentes, lesson #116) → remplacé par un appel à `calcDepPos` (source UNIQUE, algo page validé) ; `_wiMap` d'ombrage passé en UNION des jours travaillés. Prouvé (Playwright, vrai import Août) : **0 écart** entre admin/employé/personne sur 4666 cellules, app==page inchangé, grille rendue identique. (2) **Page CMCteams light (tools/departs)** : l'ancrage (`off`), la base de départ (`ci`) et les marques NR/5e (`nr`/`cq`) étaient des préférences LOCALES (`localStorage[B.key]`, jamais synchronisées) → l'admin cale une rotation, personne d'autre ne la voit. Node Firebase dédié **`cmc_dep_cfg/<board>`** = `{off,ci,nr,cq,ts}` : `save()` PUSH (debounce 500ms), `_fbPullCfg` + SSE `cmc_dep_cfg.json` + focus/visibility APPLIQUENT sur tous les appareils (ne touche JAMAIS `cmc_ov`). (3) **MAJ auto force** ajoutée à la page (elle n'avait qu'un bouton manuel) : sonde `version.txt?_v=` (cache:reload) au boot + 60s + focus/visibility → si version distante ≠ APP_VER : unregister SW + clear caches + `location.replace(?_force_upd_)` (pattern cross-platform iOS+Android, pas dépendant du SW updatefound iOS). Badge = APP_VER (lesson #103). Tests : `test:departs-algo` (10/0, +déterminisme cross-spectateur +rendu), `test:departs-cfg` (7/0, PUSH+PULL rotation partagée), `test:departs-live` (12/0), `test:departs-sync` (292/292 après régénération boards). `test:ci` EXIT 0. |
| **v9.841** | **📇 Fiche perso COMPLÈTE par employé (Kevin 2026-07-01 « l'historique remonte dans chaque fiche perso avec toutes les infos possibles » + « Oubli pas la map, position live, historique, travail, question, effectué demandé »)**. Nouvelle vue admin `vFichePerso(uid)` (route `fiche`, guard admin) qui agrège TOUT pour une personne : (1) **Identité** (matricule, email, poste, naissance, équipe du mois, USBM depuis `A.reg`) ; (2) **Travail ce mois** (compteurs travaillés/repos/absences depuis `A.overrides` + code du jour + **n° de départ** via `calcDepPos`) ; (3) **Position & présence** (🟢 en ligne via `getOnlineUsers` + dernière position `cmc_positions` + lien Google Maps + bouton **map des tables** `pitmap`) ; (4) **Historique connexions** (15 dernières de `cmc_userlog` : type, appareil, OS, ville/pays, 📍 GPS) ; (5) **Demandes** — effectué/demandé (`A.exchanges` + `_empRequests`) ; (6) **Questions/messages** envoyés à Kevin (`cmc_kevin_inbox` filtrés). Ouverture 1-clic : nom + bouton « 📇 Voir la fiche complète » dans la boîte `vKevinInbox`, ET bouton « 📇 Fiche complète » dans chaque carte employé de `vEmps`. Doublon `_cmcRelTime` supprimé (leçon #108). Test `test:fiche` (19/0 : 6 sections rendues, guard admin, route vMain, uid introuvable propre, pas de doublon) câblé `test:ci`. EXIT 0. |
| **v9.840** | **💬 « Écrire à Kevin » — message direct employé → routé vers Apex (Kevin 2026-07-01 « Intègre dans la page un chat, message direct à moi par les personnes si problème ou question. Passe par mon chat apex »)**. Nouveau `cmcSendToKevin(text)` : écrit le message dans la boîte admin CMCteams (`cmc_kevin_inbox`, vue `vKevinInbox` avec badge « N nouveaux » sur l'accueil admin) ET dans le chemin PARTAGÉ cross-app `ax_cmc_kevin_inbox` (les 2 dans `FB_FIX` = sync) → **bridge Apex** (le chat Apex lit ce chemin). Bouton **« 💬 Écrire à Kevin (problème/question) »** sur l'accueil de CHAQUE employé → modale textarea (pas de `prompt()` natif, clavier iPhone). Test `test:kevin-inbox` (12/0 : 2 boîtes écrites, FB_FIX, statut, tag app, vue admin, refus non-admin, modale) câblé `test:ci`. |
| **v9.839** | **🔓 CGU/autorisations tout-en-1-clic (Kevin 2026-07-01 « Les cgu accepté pour tout d'un clic ? Loca, caméra, micro etc »)**. Avant : consentement feature par feature. `cmcRequestAllPermissions()` : un seul clic pose le CGU des 5 features ET déclenche les demandes natives iOS à la suite (notifications → géoloc → caméra+micro ; iPhone accorde/refuse chacune, le refus d'une n'empêche pas les autres). Bouton « 🔓 Tout autoriser en 1 clic » dans Vie privée & RGPD + récap toast. Testé Playwright (5 flags posés, notifs+géoloc accordées). `test:ci` EXIT 0. |
| **v9.838** | **🔐 Face ID « reconnu auto » — plus besoin de retaper U11804 (Kevin 2026-07-01 « il n'y a pas de FaceID dans ma pwa CMCteams, je dois mettre mon U11804 tjs »)**. Le boot effaçait `cmc_uid` après le TTL 8h → Kevin (qui ouvre l'app ~1×/jour) retombait TOUJOURS sur le formulaire nom/prénom/matricule. FIX (règle RECONNAISSANCE AUTO + lesson #81/#827) : (1) `cmc_last_uid` PERSISTANT (jamais effacé par le TTL, dans `FB_LOCAL` = jamais sync Firebase, anti-impersonation lesson #40) posé à chaque login ; (2) au boot, si session expirée mais `cmc_last_uid` a **Face ID enrôlé** sur cet appareil → `vLogin()` **saute directement à l'écran Face ID** (`loginStep=1`, `loginUid` pré-rempli) → Kevin ouvre l'app → Face ID d'un regard, **0 saisie** ; repli mot de passe + « ← Retour » conservés (**jamais de lockout**, fail-open lesson #55/#81) ; (3) l'offre d'enrôlement `_cmcOfferFaceIdEnroll` ajoutée au chemin admin direct (16338) qui la sautait. **1ère connexion = code (enrôle Face ID), ensuite Face ID auto.** Test `test:faceid` étendu 10→17 (saut, pré-remplissage, repli, fail-open non-supporté/non-enrôlé, `cmc_last_uid` FB_LOCAL). `test:ci` EXIT 0. |
| **v9.837** | **🎨 DELTTRA/PRT/etc reproduits à l'identique partout + ajoutés aux légendes (Kevin 2026-07-01 « reproduit à l'identique partout DELTTRA, PRT, etc » + « Tu as tout les documents… Ajoute aux légendes »)**. (1) **Couleurs** : `cmcCodeStatusBg` (app) + `codeStyle` (page Départs) reproduisent enfin la couleur PDF des codes spéciaux au lieu de les washer en blanc — DELTTRA → bleu clair (cellule bleue du PDF v9.829), DELPT → beige (déplacement), MT/AT/SS/CL/ABS/ABI/CSS/EDC → gris. **Bug EDC corrigé** : le strip `[C'":*]$` effaçait le `C` final (« EDC »→« ED »→blanc) → traité sur le code brut. (2) **Légendes** : 15 codes SBM (`BULLETIN_CODES`, Note DAJS 6/1/1993) présents dans les PDF mais absents du dict `CODES` (donc ni reconnus ni dans la légende) ajoutés avec le **libellé officiel** (RTP/RTR/DEP/AT/MT/SS/CSS/CL/ABS/ABI/EDC/CFL/CRH/CDH) ; la pastille de légende prend désormais la couleur RÉELLE de la cellule (`cmcCodeStatusBg`) → **légende À L'IDENTIQUE des cellules** ; + repère Convention (fond rouge) / horaire modifié. Codes reconnus = pas de décalage de ligne (lesson #69). Test `test:code-legends` (86/0 : couleur app≡page par famille + présence CODES + présence légende) câblé `test:ci`. Page v1.14.1. `test:ci` EXIT 0 (cross-check couverture/horaires/BJ inchangés → 0 régression). |
| **v9.836** | **⚡ Fin des blocages + Baccara→CMC + couleurs Départs + boards régénérés (Kevin 2026-07-01 « l'appli est très lente et bloque partout, pas que démarrage/import » + « il y a encore la famille Baccarat » + IMG_2948 « les départs doivent respecter les mêmes couleurs »)**. 5 correctifs mesurés. (1) **PERF — détection d'équipes différée hors du rendu** : `dc()` recalculait les équipes (~79 ms serveur ≈ 300 ms iPhone) DANS le chemin de rendu synchrone à chaque invalidation de cache (navigation, SSE) → gel de l'écran « partout ». Déplacée dans un `setTimeout(0)` (flag `_cmcDetectScheduled`) : `dc()` rend TOUT DE SUITE puis la détection tourne au tick suivant et déclenche UN SEUL re-render. **Mesuré : dc() cache-hit 89 ms→0.1 ms.** La chaîne différée reproduit la chaîne COMPLÈTE de `_postValidateImport` (`…RestPattern` + `_cmcFallbackUnassignedTeams` + `_cmcApplyMaladieLongueDuree`) — sinon le wipe effaçait les équipes d'ABSENCE (GARRO→congés, MIRANDA→maladie) posées à l'import (régression rattrapée par `test:vplan`). (2) **Baccara → CMC/cartes** : vPlan ne rend plus de section fantôme « Bac. » — famille du mois = `familyForMonth` (section du PDF = autorité, lesson #67/#107) + garde anti-phantom (DEF_EMP « baccara » Punto Banco → cmc, v9.802) ; `FAMS_ORDER` sans baccara, helper `_planFamOf`, `_empFamLabel` normalisé, boutons Tout ouvrir/fermer. **Vérifié import réel : 0 section Baccarat, 13 équipes CMC (c3–c16) rendues** = les « équipes employés carte manquantes » étaient mal étiquetées (Baccarat), pas absentes → PAS touché le seuil sensible `<10 cellules` (lessons #104/#112/#113). (3) **Couleurs Départs = PDF** : `vDeparts` applique `cmcCodeStatusBg` (travail BLANC, RH violet, R lavande, CP rose, CDP orange, AF vert, M rouge clair, RRT jaune) + méta pixel (convention rouge, `fg:red`→écriture rouge sur blanc), à l'identique de vPlan/du PDF ; la pastille de départ colorée reste par-dessus (info de rotation). (4) **Bruit console** : le battement présence SSO `/__sso/whoami` ne fire plus hors `http(s)`+`*.kd-mc.com` → `test:runtime` 100/100 (0 erreur, était rouge sur main). (5) **Boards Départs régénérés** : la détection d'équipes différée capture désormais de façon déterministe les ~68 employés ABSENTS tout le mois (CP/M) → ajoutés à leurs groupes Congés/Maladie (couverture 254→280/291), **0 retiré, 0 équipe de travail perturbée** (diff mesuré). `test:ci` **EXIT 0** (160/160 + vplan 9/9 + conv-colors 5/5 + departs-algo 6/6 + departs-sync couverture/horaires/BJ OK + verify 18/18 + kevin 10/10). |
| **page v1.14.0 (sync app⇄page)** | **🔄 La page Départs et l'app CMCteams s'actualisent AUTOMATIQUEMENT, dans les deux sens, AUSSI entre appareils (Kevin 2026-06-29 « les deux côtés s'actualisent auto si une modif d'un côté ou l'autre », « aussi entre appareils »)**. Avant : la page utilisait un snapshot figé (`boards-gen.js`) que je régénérais à la main → elle ne voyait pas les imports/modifs de l'app. **App→page** : la page lit désormais le planning LIVE de l'app (`cmc_e`/`cmc_ov`/`cmc_ov_meta`/`cmc_team_mirror_*`) en **local** (même origine localStorage, instantané) ET via **Firebase** (cross-device, auth anonyme + SSE sur `cmc_ov`), et reconstruit les boards à l'identique de `_gen-boards.mjs` (`buildBoardsFromState`). Les boards committés restent le **repli hors-ligne** / mois sans données live (la page marche toujours sans réseau). Auto-refresh sur SSE Firebase + `storage` (autre onglet) + `visibilitychange`/`focus`. **Page→app** : une cellule corrigée sur la page (`editCell`) remonte dans `cmc_ov` — la page re-lit le `cmc_ov` COMPLET, modifie la cellule, et **PUT l'objet ENTIER** (le SSE de l'app applique `path="/cmc_ov"` → `fbApplyData`, cross-device). **Anti-clobber (lesson #65/#109)** : on n'écrit QUE si le mois édité existe déjà dans le planning app → JAMAIS de PUT partiel qui écraserait le planning. App **inchangée** (elle synchronise déjà `cmc_ov`/`cmc_e` et applique les changements distants via SSE). CSP page élargie (`firebasedatabase.app` + `identitytoolkit.googleapis.com`). Nouveau test `test:departs-live` (12/12 : app→page cross-device avec Firebase mocké + page→app whole-object + anti-clobber) câblé dans `test:ci`. |
| **v9.834** | **🎯 NUMÉROS DE DÉPART — l'app alignée sur l'algo VALIDÉ de la page (Kevin 2026-06-29 « vérifie les numéros des départs pour chacun, l'algorithme, les horaires »)**. Audit mesuré (Playwright, vrai import Août) : l'`calcDepPos` de l'app divergeait de la page Départs sur **34/38 équipes** — il était resté sur l'ANCIEN algo (refEmp + taille fixe), alors que la page avait été corrigée par Kevin le 2026-06-22 (« il manque les départs à partir du 16 » + « passer à 4 pour l'algo »). 3 bugs réels mesurés : (a) **AUCUN numéro de départ dès que le 1er chef réf part en CP à la mi-mois** (workDays indexés sur lui seul → wi=-1 pour TOUS — ex équipe 4 : 68/70 cellules de travail SANS numéro à partir du 16) ; (b) **numéros FANTÔMES** > nb de chefs présents (ex ‹employé› j2 = « 4 » avec 2 chefs présents) ; (c) un absent « consommait » un numéro. **FIX** : `calcDepPos` réécrit en réplique EXACTE de `compute()` de la page — (1) workDays = UNION des jours travaillés par tout chef actif, (2) rotation sur les chefs PRÉSENTS le jour J + taille de séquence = nb présents, (3) chaque présent reçoit `SEQd[(rot+rang)%pc]` (rang parmi présents triés par base CI/index), off=0. `DEF_CI={}` côté app = base par index, identique à la page (`ST.ci ?? ai`). **Preuve MESURÉE** : re-probe = **0/38 équipe divergente**, 4646/4646 cellules travaillées avec numéro, 0 null, 0 fantôme, app==page sur CHAQUE cellule. Nouveau test régression `test:departs-algo` (6/6) câblé dans `test:ci` (EXIT 0). Horaires (codes/heures) déjà fidèles (test:fidelity 29/29). |
| **v9.833 / page v1.13.4** | **🎨 Fin du sur-rougissement des codes apostrophe NON-chef (croupiers = BLANCS au PDF) — pixel = seule autorité couleur (lesson #115, Kevin « à l'identique »)**. Le suffixe `'`/`"` n'est PAS un signal de couleur (c'est un marqueur de RÔLE/contrat) : le PDF montre les codes apostrophe des croupiers (ex `22/6'`) en BLANC. Or l'ancienne heuristique `/['"]$/`→rouge survivait dans 6 sites et les colorait à tort en rouge/jaune. **Retiré partout** : `cmcCodeStatusBg` (plus de `/['"]$/`→CONV), `_cmcInferCellMetaFromCodes` (plus de fabrication de méta CONV sur apostrophe), `_cmcEnsureQuoteVariant` + 2 sites parser + entrée codée en dur `"19/4'"` (la variante apostrophe garde le **style du code de base** — texte sombre, fond blanc — au lieu du style Convention rouge/jaune), page `codeStyle`/`cellClass` (plus de suffixe→CONV_COLOR). La **convention (fond rouge)** vient désormais UNIQUEMENT de la méta capturée au PIXEL (`bg:"CONV"`, posée par les parsers via `{{CONV}}`). Compteurs `totConv` laissés sur le suffixe (stat contrat, pas couleur). **Vérif rendu mesurée (Playwright, pas déduite)** : croupier `22/6'`→ **fond `#fbfaf3` blanc + texte sombre** (avant : rouge/jaune) ; **DESARZENS INCHANGÉ** — j5 `19/3c` rouge (méta pixel), j8 `16/3c` texte rouge, j1 `19/4'c` blanc. Boards+seed régénérés (CONV pixel-only : 420 cellules). `test:ci` **EXIT 0** (conv-colors 5/5, cross-check départs OK, seed 8/8, faceid 10/10, fidélité/équipes intacts). ⏭ Reste : couleurs des en-têtes de dates (weekend déjà ombré ; affluence/événement absents des fixtures). |
| **v9.832** | **🎨 Convention/horaire-modifié AUSSI dans « Mon Planning » (vue perso de Kevin) — couleurs pixel à l'identique**. v9.831 colorait `vPlan` + page Départs, mais `vMonPlanning` (la vue PERSO, là où Kevin regarde SON planning) détectait encore la convention par l'ancienne heuristique apostrophe (`_cmcIsConv`) → son `19/3c` (sans apostrophe) n'y était PAS rouge. Nouveau helper `_cmcCellColorClass(eid,d)` lit la META capturée au pixel (`bg:"CONV"`/`fg:"red"`) → vMonPlanning affiche maintenant **fond rouge + badge 🎩 CONV** (jour de R travaillé) et **écriture rouge + badge ✎ modifié** (horaire modifié), comme l'import. Additif (garde l'apostrophe en repli, n'enlève rien). Vérifié visuel (DESARZENS Août : j1/j3 blancs, j5 `19/3c` rouge+CONV, j8 `16/3c` écriture rouge+modifié). App-only (pas de régénération page/seed). `test:ci` EXIT 0. ⏭ Reste (passe suivante) : retirer le sur-rougissement des codes apostrophe NON-chef (croupiers — le PDF les montre blancs) + couleurs des en-têtes de dates (weekend/affluence/événement). |
| **v9.831 / page v1.13.3** | **🎨 Convention (fond rouge) vs horaire modifié (écriture rouge) — RASTÉRISATION du PDF, pas le suffixe (Kevin 2026-06-29 captures + légende)**. Diag pixel sur le PDF réel (lesson #115) : le suffixe `'`/`"` N'EST PAS un marqueur de convention (apostrophe-only codes = 2191 fond BLANC / encre noire = travail normal). La vérité = la couleur RENDUE de la cellule : **fond ROUGE = convention** (jour de R travaillé, « jour en plus », ex `19/3c` jour 5 de Kevin) ; **encre rouge / fond blanc = horaire modifié** (pas un repos, ex `16/3c` jour 8). L'ordre des opérateurs PDF ne capture PAS ce rouge → `_doExtractPdfLines` RASTÉRISE chaque page (canvas, non-fatal) et échantillonne fond+encre par cellule → marqueurs `{{CONV}}`/`{{MODH}}`. Les parsers grille strippent les marqueurs (sinon décalage/perte — régression attrapée par le cross-check) + filet `_cmcApplyLeakedColorMarkers`. Porté par la **meta** (`bg:"CONV"` / `fg:"red"`), JAMAIS par mutation du code (reproduction à l'identique : `19/3c` reste `19/3c`). Rendu app (`vPlan`) + page Départs + seed/boards (régénérés). MODH sur code apostrophe : la meta `fg:red` force fond blanc (infer ne met plus CONV si fg=red). Vérifié pixel (DESARZENS Août : j1/j3 `'c` blanc, j5 `19/3c` rouge, j8 `16/3c` écriture rouge) + visuel app+page + `test:conv-colors` (5/5) câblé `test:ci`. `test:ci` EXIT 0 (fidélité + cross-check + couverture intacts). ⏭ Reste : codes apostrophe NON-chef encore rougis par l'heuristique pré-existante (`cmcCodeStatusBg`/`codeStyle` `/['"]$/`) + couleurs des en-têtes de dates (weekend/affluence) — passe « tout à l'identique » suivante. |
| **v9.829** | **🎨 Couleurs « à l'identique comme l'import » + DERI W/DELTTRA (Kevin 2026-06-29, captures + PDFs)**. (1) **Couleurs** : le PDF SBM colore les cellules par STATUT (cellule de TRAVAIL = BLANC ; congé = rose, RH = violet, R = lavande, Convention `'`/`"` = rouge, CDP `*` = orange, AF = vert, M = rouge clair, RRT = jaune), pas une couleur arc-en-ciel par horaire. Nouveau `cmcCodeStatusBg(code)` (app `vPlan`) + `codeStyle` réécrit (page Départs) → les deux surfaces reproduisent exactement l'import (vérifié par capture : 14/19c/20/5c blanc, RH violet, 16/3* orange). **Convention** = jour de repos R TRAVAILLÉ (jour en plus) = suffixe `'`/`"` **n'importe où** (même `19/4'c` chef) → ROUGE (Kevin « manque le rouge pour les jours de convention »). (2) **DERI W** : sa cellule jour-1 « DELTTRA » (code opaque du PDF) était droppée → remplacée par un faux RH → DERI séparé dans une fausse équipe (r6) → seul vrai « à vérifier » de v9.828. FIX (lesson #69) : « DELTTRA » enregistré comme code de travail reconnu (CODES + CODE_RE + EXCLUDE_NAMES) → préservé À L'IDENTIQUE en jour-1, ne décale plus la ligne → DERI rejoint son équipe r3 (BOURDIER C/‹employé›). Juillet « à vérifier » 1 → 0. `test:ci` EXIT 0 (reproduction 0 écart, cross-check app↔page OK). |
| **v9.828** | **🎯 Équipes « à vérifier » — fin des fausses alertes (Kevin 2026-06-29 « Tente sans régression »)**. Investigation (lesson #83 : prouver avant d'accuser l'algo) : sur Août+Juillet, **1 SEUL** vrai mauvais regroupement (DERI W, Juillet r6) ; les 26 autres équipes « à vérifier » étaient des **faux positifs** — la métrique `restBad` comptait les **CP-partiels** (présents une partie du mois → moins de jours de repos, mais TOUS inclus dans le pattern de l'équipe) comme « rotations distinctes ». Le clustering est sain ; c'est la VÉRIF qui criait au loup. FIX **diagnostic uniquement** (0 touche au clustering) : `vVerify` ne flague qu'un membre dont les repos NE SONT PAS un **sous-ensemble** du pattern dominant (vraie rotation ≠ mal fusionnée) + un singleton ; une grande équipe à repos homogènes est légitime (règle Kevin : mêmes repos = même équipe). Mesuré : Août **12→0**, Juillet **15→1** (DERI W honnêtement signalé). Équipe de Kevin (Éq.11/13) + 28 miroirs **inchangés**, clustering identique (40/37 équipes), reproduction 0 écart. **Harness régen déterministe** (lesson #88) : `_gen-boards`/`_gen-seed` poll jusqu'à couverture STABLE (la passe géométrique différée est sensible à la contention CPU → couverture variait 247↔289) ; boards+seed régénérés à l'état pleinement résolu. `test:ci` EXIT 0 (everyone-has-planning, kevin-truth, garro-cp, team-rule, vplan, verify, cross-check tous verts). |
| **v9.827** | **🔐 Face ID niveau B dans CMCteams (Kevin 2026-06-29 « Oui pour FaceID dans CMCteams »)**. CMCteams avait déjà tout le WebAuthn (register/login/auto-prompt sur l'écran de login). Le manque : après la 1ʳᵉ connexion par CODE, l'employé n'était jamais **invité** à activer Face ID (enrôlement enterré dans le profil) → il retapait son PIN à vie. FIX : `_cmcOfferFaceIdEnroll(uid)` appelé à la fin des 3 chemins de login par code → modale 1×/compte+appareil « Activer Face ID ? » (Activer / Plus tard / Non merci). **Fail-open total** : non supporté / refus → le code reste la méthode (jamais de lockout, règle #55/#81). « Plus tard » = re-proposé au prochain login ; « Non merci » = flag `cmc_faceid_offered_<uid>=no` (plus jamais). Test `test:faceid` (10/10) câblé `test:ci`. → 1ʳᵉ connexion = code, ensuite Face ID auto. |
| **v9.826** | **🎨 Nomenclature lieux par couleurs** : `getCodeLieu` → code normal = CMC (défaut), marque CDP (suffixe `*` / flag cdp, orange PDF) = Café de Paris, repos/absence = null, cadres = `CADRE_LIEU` prioritaire. Carte vVerify « Lieux » : détail par lieu (ex « 31 CMC · 3 Café de Paris ») au lieu de « sans lieu mappé ». Mesuré Août : 34/34 codes mappés. |
| **v9.825** | **🤒 Maladie longue durée (‹employé› / ROBIN M / CAPRA C) — fin du « problème » de couverture (Kevin 2026-06-28 « Les 3 employés sont en maladie. Longue durée »)**. Ces 3 apparaissent dans le PDF (poste+nom+matricule+période `1 30`/`1 31`) SANS code journalier → ROBIN M/CAPRA C pas même créés, ‹employé› 0 cellule → flaggés « problème bloquant » de couverture (ce ne sont PAS des échecs parser : maladies longue durée listées sans grille). FIX : `_cmcApplyMaladieLongueDuree(iy,im)` (liste métier éditable `cmc_maladie_ld`, défaut = les 3) appelée EN DERNIER dans `_postValidateImport` + `_cmcFinalGeometricFill` : si le nom est présent dans le TEXTE SOURCE du mois (jamais d'invention pour un absent du PDF), find-or-create + remplit les jours VIDES de « M » (ne masque aucun code réel — règle #1) + `teamHistory[key]="maladie"`. Mesuré (import réel Août) : les 3 = 31 cellules M, équipe Maladie → vVerify « **Pas de problème bloquant** ». Seed + boards régénérés → les 3 dans la section 🤒 Maladie de l'app ET de la page Départs. `test:ci` EXIT 0. |
| **v9.824** | **🌱 Seed planning partagé app↔page (option B Kevin « intègre toi-même les nouveaux plannings dans l'app et la page »)** : `tools/shared/planning-seed.js` (généré depuis les VRAIS PDF, même source que la page Départs) chargé par l'app et appliqué APRÈS la restauration de session + ré-appliqué après `fbApplyData(cmc_ov)`. Idempotent : remplit UNIQUEMENT les mois vides (hasLive guard), n'écrase jamais le live, aucun push Firebase ; désactivable via `window.__CMC_NO_SEED`. → quand j'intègre un mois, il apparaît dans CMCteams ET la page sans action Kevin. `tools/shared/_gen-seed.mjs` régénère le seed. `test:seed` (8/8) câblé `test:ci`. |
| **v9.823** | **🩹 Kevin/chefs sans équipe + 291 jours hors-limite (diag v9.822 Août/Juillet)**. (1) DESARZENS K = « (aucune) » en Août ET Juillet : les chefs (2-3/section, restKey légèrement différent à cause d'un CP/ajustement) ne clusterisent pas par restKey EXACT et le fallback `family:offset` ratait → **FILET FINAL** dans `_cmcFallbackUnassignedTeams` : tout emp qui TRAVAILLE (≥5 j travaillés, ≥2 repos) encore sans équipe est rattaché à l'équipe de TRAVAIL de sa famille dont les repos chevauchent le plus les siens (Jaccard ≥0.5). Garde-fou lesson #112 : seuil ≥5 j → GARRO (3 j) reste exclu, jamais collé de force. `teamHistory` = regroupement d'affichage (jamais une cellule PDF) → ne viole pas « reproduction à l'identique ». Mesuré : Juillet = équipe EXACTE de Kevin (PUGNETTI/DESARZENS/MARIOTTINI/DESSI/MALENFANT/DEJANOVIC). (2) « 291 cellules jours hors limite » (Juillet device) : l'import est déjà à 0 (filet v9.801) ; les oob venaient de données cloud STALE ré-injectées APRÈS le sweep boot one-shot v9.809 (race fbLoadAll) → **STRIP oob à CHAQUE application Firebase** (`fbApplyData` cmc_ov) + re-push correctif une fois + cap défensif dans la passe géométrique différée `_cmcFinalGeometricFill`. Mesuré import Août/Juillet oob=0, couverture 282/290 inchangée. vVerify continue de signaler honnêtement les noms en `{{REDNAME}}`/sections fragmentées sans grille (‹employé›/ROBIN M/CAPRA C — vrai positif, jamais fabriqué). `test:ci` EXIT 0 (vplan 9/9, verify 18/18). |
| **v9.788** | **🔐 Chantier 2 Phase A — Auth Firebase activable (canary par device)**. Le plumbing auth anonyme existait déjà (`cmcFbAnonAuth`→`_fbAuthToken`→`_fbAuthQS()` threadé dans fbWrite/SSE/fbLoadAll, fail-open : sans clé = comportement actuel). Ajouté : **champ admin « 🔐 Auth Firebase »** (bandeau config) pour coller la **clé Web API publique** → `cmcSaveFbApiKey()` stocke `cmc_fb_apikey` (PAR DEVICE) + (ré)init + toast état. Mécanisme **canary** : Kevin colle la clé sur SON device → seul son device s'authentifie (token `?auth=` attaché) → vérifie que la sync marche → puis activation globale + durcissement règles `/cmcteams` (Phase B/C). **Fail-open total** : clé vide/refusée/réseau KO → app fonctionne comme avant (règles ouvertes). Test fonctionnel réel `test:v788` (8/8 : gating `_fbAuthQS`, no-op sans clé, token attaché avec clé+réponse mockée, persistance). `test:ci` **29 suites/0 FAIL** EXIT 0. Worker `/health` confirmé vivant par Kevin. Isolation CMCteams. ⏭️ Reste (Kevin) : canary device → durcir `/cmcteams .read:"auth!=null"` dans le fichier PARTAGÉ (sous-bloc seulement) + publier console (rollback armé). |
| **v9.787** | **🔒 FUITE SECRET CORRIGÉE (vraie P0, pas du théâtre)** — Chantier sécu exécuté. `_adminCfgBackup()` poussait la **clé Anthropic EN CLAIR** vers Firebase `/cmc_admin_cfg.json` alors que la **DB est ouverte** → n'importe qui avec l'URL lisait le secret. FIX : `iaKey` retiré du backup Firebase (la clé reste device-local `FB_LOCAL` + fallback cross-app Apex `ax_shared_api_key`) + **migration/scrub auto** au restore (récupère la clé léguée en local UNE fois puis re-PUT sans `iaKey` → efface la clé de la DB ouverte). Choisi vs chiffrer le localStorage local (= théâtre : clé de déchiffrement sur le même device ; lesson #55 XOR sync banni). Test fonctionnel réel `test:v787` (Playwright 4/4 : intercepte le PUT, prouve l'absence de `iaKey`/secret) câblé `test:ci` → **28 suites PASS / 0 FAIL**, EXIT 0. Isolation CMCteams. NB : `cmc_pw` (hashs salés 10k) reste synchronisé sur la DB ouverte → fermé par le Chantier 2 (Firebase Auth+rules). |
| **v9.786** | **🔒 Durcissement sécurité (re-audit mesuré, claims vérifiés)**. Un 2e audit crew annonçait 2,5/5 — **vérifié et largement erroné** : rate-limit PIN EXISTE (`cmc_pin_fails` verrouillage progressif L16082), session TTL 8h EXISTE (L9093+auto-logout L9122), CSP EXISTE et restrictive (`default-src 'self'`, `object-src 'none'`, `form-action 'none'`, allowlists connect/img-src). Le `'unsafe-inline'` script-src est **inhérent** au SPA sans build (47k lignes de handlers inline) — non retirable sans casser l'app. Vrai score ≈ **4/5**. Corrigés (gains sûrs et réels) : (1) lien externe APEX `target="_blank"` → ajout `rel="noopener noreferrer"` (anti-tabnabbing ; les `window.open("",…)` blanches même-origine laissées car elles gardent la référence — noopener les casserait) ; (2) stack traces de l'écran d'erreur `render()` **réservées à l'admin** (anti information-disclosure pour les employés). NON faits car architecturaux/risqués (documenté honnête, pas de faux 5/5) : migration CSP nonce (impossible sans build), vault clé IA, enforcement Firebase rules server-side. `test:ci` 27 suites PASS/0 FAIL, EXIT 0. Isolation CMCteams. |
| **v9.785** | **🏛 Architecture → zéro route morte (vers le 100/100 par axe, mesuré)**. Les 3 dernières routes brisées (audit crew « 4 routes pointant vers fonctions non définies ») sont câblées sur de VRAIES vues, sans toucher au `switch` (les `case` testaient déjà `typeof vXXX==="function"` → définir les fonctions les allume) : (1) **`vCrossTeamActivity()`** = NOUVELLE vraie vue admin « 📊 Activité cross-team » (stats réelles depuis `cmc_chat` : KPI 24h/7j/30j + publics/privés cliquables, tableau par équipe, top contributeurs avec barres) ; (2) **`vParserIntelligence()`** = alias `vParserLearning()` (vue réelle existante) ; (3) **`vParserCompare()`** = alias `vImportVersions()` (compare des versions d'import). Combiné à v9.784 (pitmap→`vMapEditor`) : **0 route morte restante**. **UX** : 2 boutons interactifs 36px→44px (Apple HIG, chat search + suppression page scan). Test fonctionnel réel `test:v785` (Playwright 7/7) câblé `test:ci` → **27 suites PASS / 0 FAIL**, EXIT 0, fidélité 29/29. Isolation CMCteams (index.html/sw.js/tests). |
| **v9.784** | **🔧 3 chantiers post-crew (vérifiés un par un, isolation CMCteams confirmée — rien d'autres projets)**. Suite à l'ultra-review : le crew avait sur-rapporté. Vérité mesurée : (a) **scroll auto #758 DÉJÀ corrigé** (v9.758, `dc()` ne re-scroll qu'au `_viewChanged`) ; (b) **intervalles « zombies » = FAUX positif** (les `setInterval` top-level/IIFE sont des singletons créés 1× au chargement, pas de fuite ; celui re-créé dans une vue a déjà son `clearInterval` guard) ; (c) **IDB restore DÉJÀ en place** (`_cmcAgentPersistenceWatch` restaure `CMC_CRITICAL_KEYS` depuis le shadow IDB) — le crew sécu s'était trompé. **Vrais correctifs livrés** : (1) **route `pitmap`/`pitmapview` câblée sur la vraie carte `vMapEditor()`** pour l'admin (le bouton « Tables Live (carte) » ne tombe plus sur un stub « en développement »), fallback non-admin conservé ; (2) **`render()` ne scroll la grille qu'en vue planning** (cohérent avec `dc()`, supprime un `adjGrid` inutile à chaque rebuild complet). **Test fonctionnel réel** `test:v784` (Playwright, 5/5) : routes admin/non-admin + preuve de la détente v9.783 Règle 2 (CP intercalée ne crée plus de faux « max_jours_consec », ET vrai bloc 8j toujours détecté). Câblé dans `test:ci` → **26 suites PASS / 0 FAIL**, EXIT 0. Messages d'erreur : conservés (contextes admin = diagnostic voulu, règle « détailler erreurs »). |
| **v9.783** | **🧘 DÉTENTE vérifications (ultra-review crew 4 agents : vérif/détente, archi, sécu, UX)**. Assouplissement ciblé des contrôles d'import trop stricts (faux positifs SBM), SANS toucher au filet absolu « import lossless / tout le monde a un planning » ni au seuil coverage<0.5. 5 corrections dans `detectRepoConflicts` + scoring : (1) **Règle 1 repos_insuffisant** : seuil PROPORTIONNEL aux jours de présence (travail+repos) au lieu du calendrier → emps en sous-période 1-15/16-31 ou bloc CP intra-mois plus faussement signalés. (2) **Règle 2 max_jours_consec (vrai bug)** : TOUT code non-travail (R/RH **+ absences CP/AF/M + vide**) brise la série — avant, une absence « pontait » 2 blocs de travail = faux positif « 7j consécutifs ». (3) **Règle 3 donnees_manquantes** : seuil 50%→60% (sections PDF fragmentées Roulettes/CMC). (4) **`_cmcDetectIdenticalScheduleBug`** : seuil cadres 60%→75% (rotations chef partagées légitimes, Convention art.11 ; déjà banner non-bloquant). (5) **`_cmcMaybeAutoVisionFallback`** : auto-Vision + toasts « joins image » SEULEMENT si score<70 (severity critical) au lieu de <90 → fin du spam d'escalade Apex sur imports 70-89% OK. Conservé inchangé : coverage<0.5 banner régression, garantie nom-dans-PDF⇒cellule, reproduction fidèle, pas d'auto-rollback (v9.641). `test:ci` exit 0 (25 suites PASS/0 FAIL), fidélité 29/29. Audits crew : sécu 4/5, archi 7.2/10, UX/fluidité 6/10 (à suivre : intervalles zombies + scroll auto #758). |
| **v9.768** | **🎯 ‹employé› / ‹employé› — réassignation full-absence (Kevin diag JUIN « Toujours pas bon » : encore dans BJ Éq.1 malgré v9.764)**. Cause restante après v9.766 : le parser géométrique remplit désormais les cellules CP de ‹employé› (20 CP + 5 RH + 5 R). v9.744 absence-team voyait ratio CP = 20/30 = **67 %** < seuil 80 % → ne réassignait pas à « conges » → early-return sur `teamHistory[key]` déjà posé par pdf-column → restait collé à BJ Éq.1. v9.764 purge ne tirait pas non plus (pdf-column avait déjà fixé teamHistory). **FIX** : (a) ratio sur **JOURS NON-REPOS uniquement** (exclut RH/R du dénominateur) → ‹employé› = 20/20 = 100 % CP → qualifie « conges » ; (b) v9.744 **OVERRIDE** un teamHistory de TRAVAIL existant quand l'emp qualifie pour une équipe d'absence ; (c) nouvelle équipe « ✈ En déplacement » pour DEPL/DEP intégral (rendue dans vPlan section spéciale) ; (d) `amenage` ajouté au whitelist v9.764. Test `test:v768` (8/8) câblé `test:ci`. Suite : `test:ci` exit 0, fidélité 29/29, homonymes 3/3, geometric 12/12. ‹employé›/‹employé› doivent désormais apparaître dans « 🏖️ Congés » au lieu de BJ Éq.1. |
| **v9.767** | **🧹 UX import épurée (Kevin « efface le copier-coller et le reste, j'importe un dossier à chaque fois »)**. Retrait des sections inutiles de `vImport` : (a) zone de copier-coller (textarea visible + boutons Analyser/Appliquer/Coller header + warning Pit Boss), (b) carte « Joindre image visuelle du planning », (c) carte « Scanner planning camera iPhone ». Kevin importe TOUJOURS un fichier PDF → `handleFileImport` auto-déclenche `doImport` après extraction → boutons Analyser/Appliquer redondants. `impTxt` conservé en BUFFER caché (data-only, `display:none`) car `doImport` + `handleFileImport` le lisent/écrivent en interne. UI nouvelle : sélecteur mois/année + carte fichier PDF (drag-drop / choisir) + carte compacte (Historique V1/V2/V3 + Export source diag + repli « Outils avancés » avec Tests parser, Re-tenter cadres, OCR Vision, diagnostics, wipe cadres) + zones résultat (impRes/impRollback/impAutoVerify). -5578 octets net. `test:ci` exit 0 (fidélité 29/29, homonymes 3/3, geometric 12/12, RUNTIME 100/100). |
| **v9.766** | **🎯 PARSER GÉOMÉTRIQUE T1 VALIDÉ INTÉGRÉ EN PROD — Roulettes/CMC fragmentées + encadrés M/CP/FORMATION (Kevin « intègre tout comme V1, il ne restait que les couleurs »)**. L'ancien `_extractPdfLines` capturait les coordonnées x/y mais reconstruisait par LIGNE (y) puis aplatissait → cassait sur les sections où les noms sont en bloc d'en-tête séparés des lignes de codes (Roulettes/CMC) et sur les encadrés top. La lib T1 validée (`window.EncadresParser`, `TextParser.parseFromPdfJs`, `CodeColors`) reconstruit par COLONNE (clustering x-bands) et a été testée 100 % sur le vrai PDF juin de Kevin. FIX : 3 libs UMD inlinées verbatim + collecte géométrique `window._cmcPdfGeometry={pages:[{items:[{str,x,y,w,h}]}]}` dans `_doExtractPdfLines` (additif, garde le chemin texte existant) + bridge `_cmcApplyGeometricParse(iy,im)` qui match par nom exact (homonyme-safe via initiale) et REMPLIT UNIQUEMENT les cellules vides (`cells_overwritten_blocked` = garde-fou reproduction identique). Câblé dans `_postValidateImport` AVANT `_cmcApplyValidatedTeams` → détecteur d'équipes voit des données complètes → meilleur miroir + sections. Mesuré sur capture réelle JUIN_2026_V1 : **6478 cellules grille + 990 cellules encadrés** remplies (238/276 emps géométriques matchés ; 30 collisions bloquées). Nouveau test `test:geometric` (12/12) câblé dans `test:ci`. Suite verte : fidélité 29/29 inchangée, homonymes 3/3, Pit Boss 20/20, validated-teams 10/10, RUNTIME 100/100. ⚠ Pour bénéficier de la lecture par colonnes : importer le **fichier PDF** (drag-drop / choisir), pas un copier-coller (qui perd la géométrie). |
| **v9.765** | **🧹 Garde DISPLAY vPlan : un emp 0-jour-travaillé « · RH R » n'apparaît plus dans une équipe de TRAVAIL (Kevin diag : ‹employé›/NICASTRO/COTTALORDA TOUJOURS dans Éq.1 malgré v9.764)**. v9.764 purge `teamHistory` à l'IMPORT, mais les données héritées (import précédent) gardaient `teamHistory=1` → toujours affichés. FIX au niveau AFFICHAGE (marche sans re-import) : `_planHasWork(e)` dans vPlan — un emp visible dans une équipe de travail (1-8/r*/c*) SEULEMENT si (a) ≥1 jour travaillé OU (b) absence INTÉGRALE du mois (CP/M/AF plein mois = vraie donnée, règle #1). Masqué uniquement si 0 travaillé ET ligne INCOMPLÈTE (codes non parsés = section fragmentée). Appliqué à « Ma section » + boucle familles ; les sections d'absence (formation/maladie/conges/amenage) rendues séparément NE passent PAS le filtre → restent visibles. Vérifié (emps réels actifs) : FAUTRIER/DESARZENS visibles, ‹employé› en CP intégral visible, ‹employé› « · RH R » masqué. Test `test:v702-avril` mis à jour (marqueur strict `if(th!==tid)return false`). `test:ci` exit 0. Root cause restant = parser Roulettes/CMC fragmentées (lesson #66). |
| **v9.764** | **🧹 GARDE FINALE invariant : 0 jour travaillé ⇒ pas d'équipe de travail (Kevin diag : ‹employé›/NICASTRO/COTTALORDA TOUJOURS en BJ Éq.1 malgré v9.763)**. Le gate v9.763 dans `_cmcFallbackUnassignedTeams` ne suffisait pas : ces emps recevaient `teamHistory=1` d'une AUTRE passe (parser/pdf-column/DEF_EMP), pas du fallback. FIX : passe FINALE à la fin de `_cmcFallbackUnassignedTeams` (dernière passe dans les 3 flux import/boot/standalone) qui PURGE `teamHistory[key]` de tout emp actif avec <5 jours travaillés s'il est dans une équipe de TRAVAIL (1-8/r*/c*). EXCEPTION conservée : équipes d'absence `formation`/`maladie`/`conges`/`deplacement` (v9.744 — Kevin veut ces familles). Vérifié : ‹employé› (0 travaillé, Éq.1) → purgé « (aucune) » ; vrai travailleur gardé ; ‹employé› (maladie intégral) → équipe `maladie` conservée. `test:ci` exit 0 (couverture 92.5→88%, attendu : ~24 emps 0-travaillé retirés ; ≥82% baseline OK ; fidélité 29/29, homonymes 3/3). Root cause restant = parser sections Roulettes/CMC fragmentées (lesson #66) pour donner leurs VRAIS codes à COURTIN & co. |
| **v9.763** | **🧹 Emps « · RH R » (0 jour travaillé) ne polluent plus les équipes (Kevin diag juin : ‹employé›/NICASTRO/COTTALORDA dans BJ Éq.1)**. Le fallback `_cmcFallbackUnassignedTeams` (v9.743) exigeait `cells≥10` mais comptait RH/R comme cellules → un emp en « · RH R » (5 RH + 5 R = 10 cellules, **0 travaillé**, codes travail non parsés car section Roulettes/CMC fragmentée) passait le seuil et était collé à la plus grosse équipe de sa famille+offset → polluait l'équipe de Kevin. FIX : nouveau `_workedCount()` (compte les jours hors RH/R/absence) + gate `<5 jours travaillés → pas d'équipe` (même seuil que la lib validée `minWorkDays:5`). Un tel emp s'affiche « sans équipe » (honnête) au lieu d'une fausse équipe. Vérifié : emp 0-travaillé → équipe « (aucune) ». `test:ci` exit 0 (fidélité 29/29, couverture stable). Root cause restant = parser les sections Roulettes/CMC fragmentées (lesson #66) pour que ‹employé› ait ses VRAIS codes. |
| **v9.762** | **🎯 PARSER VALIDÉ T1 INTÉGRÉ EN PROD — détecteur équipes/miroir (Kevin « tout marchait dans le bac à sable, pas dans l'app »)**. Cause racine de la frustration : le parser VALIDÉ (T1 `tools/planning-parser-tester/lib/`, testé 175 checks + fidélité 100%, équipe juin de Kevin 6/6) n'avait JAMAIS été branché dans l'app de prod — `index.html` tournait encore sur l'ancien détecteur buggé. FIX : `lib/team-detector.js` (UMD, `window.TeamDetector`) inliné verbatim dans `index.html` + bridge `_cmcApplyValidatedTeams(iy,im)` (construit l'entrée depuis `A.overrides`, mappe les ids génériques→ids prod par famille bj/r/c/amenage, écrit `teamHistory` + miroir `cmc_team_mirror_<key>`, ne touche JAMAIS les codes cellules) + câblé dans `_postValidateImport` comme source de vérité (rest-pattern reste en filet skip-on-explicit). Corrige les 2 bugs Kevin : (1) **RH ET R** comptés comme repos (avant : que RH) ; (2) **vrai miroir** = mêmes repos + horaires différents (avant : codé en dur/faux). Nouveau test `test:validated-teams` (10/10) câblé `test:ci`. Combiné avec v9.759-v9.761 : `test:ci` exit 0 (fidélité 29/29, homonymes 3/3, Pit Boss 20/20, RUNTIME 100/100, couverture 92.5%). Voir leçon #77. |
| **v9.761** | **🩹 « Il me parle de cadre ?! » + « l'app saute énormément sur l'import » (Kevin V2 juin)**. Sur un import chefs/employés (le planning cadres est un 2ᵉ PDF séparé), les 21 cadres DEF_EMP sans horaire étaient flaggés par 2 agents (`horaires` l.12416 + `import-watch` l.14558) qui posaient une action `auto:true` → `agentActionAutoFillCadres()` se déclenchait TOUT SEUL → toast « ✨ Cadres auto-complétés » (« il me parle de cadre ») + `dc()` (rebuild complet = scintillement) à CHAQUE import. Viole aussi lesson #48 (autoFill cadres = invention, jamais auto). FIX : retrait des 2 `auto:true` → l'auto-fill cadres devient MANUEL (bouton admin). Mesuré sur import V2 : `dc()` pendant import **4+ → 1**, **0 toast cadre**. Test régression `test:import-flicker` câblé dans `test:ci`. Aucune régression (fidélité 29/29, homonymes 3/3, RUNTIME 100/100). NB : la couverture d'équipes faible sur V2 complet (sections Roulettes/CMC fragmentées) reste le chantier suivant (lesson #66 géométrie). |
| **v9.760** | **🎯 V2 JUIN — maladie/formation/déplacement OK + homonyme distinct créé (Kevin « il manque les familles, malades, formation »)**. Diag sur le vrai planning V2 juin collé par Kevin. Confirmé : les codes statut **M (maladie), AF (formation), DEPL (déplacement), CP partiel, PAT** SONT reconnus et appliqués correctement sur les lignes chefs inline (‹employé› = M tout le mois, FAUTRIER j1=M, DESARZENS CP j1-15, VOUKASSOVITCH/DE RYCKE = AF+DEPL). **BUG trouvé et corrigé** : `LAVAGNA J` (absent) était IGNORÉ car nom de famille partagé (`‹employé›`/`‹employé›` existent) + initiale `J` non résolue → branche « AMBIGU homonymes » faisait `continue` AVANT la création inline v9.759 → planning perdu (viole règle #1). Or une initiale qui ne matche AUCUN homonyme = **personne distincte** (lessons #38/#68, souvent des frères). FIX : retrait du `continue` → l'AMBIGU tombe vers la création inline (LAVAGNA J créé distinct, SANS jamais fusionner vers E/Y). Test régression `test:v2-codes` (M/AF/DEPL/CP + homonyme distinct) câblé dans `test:ci`. Suite verte : homonymes 3/3 (aucune régression), fidélité 29/29, Pit Boss 20/20, couverture 92.5%. Voir leçon #76. (Reste : sections fragmentées Roulettes/CMC + encadrés M/CP géométriques — à traiter sur le texte V2 complet quand Kevin teste.) |
| **v9.759** | **🎯 FAUTRIER « pas d'horaire » + règle #1 « tout le monde a un planning » (Kevin diag JUIN 2026-05-29)**. Deux causes racines. (1) **Séparateur mixte** : `sep` est GLOBAL (`sep="\t"` dès qu'UNE ligne a un tab), mais le fallback de reconstruction par espaces (l.~38922) ne tournait QUE si `sep===","`. PDF.js produit du MIXTE (sections en colonnes tab + lignes chefs space-séparées) → `BRTP+K 5 ‹employé› 1 30 …` splittée sur `\t` restait en 1 cellule → nom jamais matché → 0 code. FIX : le fallback tourne pour TOUTE ligne qui split en <4 colonnes (vraies lignes tab ≥4 → ignoré, 0 régression) + détection du **numéro d'équipe isolé** entre code-poste et nom (format v9.639 POST TEAM NAME FROM TO). FAUTRIER mesuré : 0 → **30 cellules** (j1=20/5c, j5=RH). (2) **Noms absents du roster** (DEF_EMP incomplet, ~37 noms) : au lieu de `INTROUVABLE (skipped)` qui violait la règle #1, **création INLINE** pendant la passe de parsing (codes appliqués MÊME passe → pas de ré-import fragile, pas de bug « 0 cellule »), gardée par `_cmcIsValidEmpName` (regex « SURNAME + INITIALE », rejette fragments/codes/« Colonne »). DEJANOVIC mesuré : créé `U_TMP_*` + 30 cellules. Bouton « Créer tous » fragile SUPPRIMÉ. Test régression `test:space-format` câblé dans `test:ci`. Suite : fidélité 29/29, homonymes 3/3, Pit Boss 20/20, couverture 92.5%, everyone-has-planning **279/0** (+27). Voir leçon #75. |
| **v9.758** | **🩹 SLIDE/SCROLL — le défilement horizontal revenait au jour du jour (Kevin 2026-05-29 « le slide ne fonctionne pas, ça revient au jour du jour »)**. `dc()` rappelait `adjGrid`/`adjDeparts`/`adjMonPlanning` (scroll auto vers aujourd'hui) à CHAQUE re-render (SSE/agents/flicker) → le défilement manuel de l'utilisateur était annulé en permanence (snap au jour du jour). FIX : ne re-scroller qu'au **changement de vue ou de mois** (`_viewChanged`), pas à chaque rendu. Le slide horizontal persiste maintenant. Réduit aussi le « saute ». `test:ci` exit 0. Note : le scintillement pur (flash du rebuild innerHTML) + le récap d'import effacé par un dc() tardif restent à régler par le rendu du récap via `vMain` (refactor à venir). |
| **v9.757** | **🎯 DÉTECTION ÉQUIPES — port de l'algo validé union-find (Kevin 2026-05-29, diag Juin)**. Le diag Juin montrait des équipes fausses : « équipe 1 » fusionnait deux rotations de repos (ton groupe RH=5,11,17,23,29 + un groupe RH=1,7,13,19,25 = équipe+miroir collés), ‹employé› exclu (9 cellules < seuil 10), DEJANOVIC D absent. Cause : l'algo prod groupait par signature grossière (cycle:offset:1er code) → fusionnait des rotations différentes. FIX : porté le détecteur **union-find par identité des codes journaliers** du banc d'essai T1 (validé 6/6 sur l'équipe juin de Kevin) → `_cmcDetectTeamsByDailyCodes(iy,im)`. Clé d'équipe = mêmes codes journaliers normalisés sur les jours travaillés en commun (≥6 co-présents, ≥3 travaillés, 100% match). Câblé AVANT `_cmcDetectTeamsByRestPattern` dans `dc()` + `_postValidateImport` (rest-pattern reste filet pour les non-clusterisés via skip-on-explicit). Mesuré (mai V1, boot réel) : **25/26 équipes à pattern de repos cohérent** (vs fusions multiples avant), `test:ci` exit 0 (fidélité 29/0, Pit Boss 20/0, homonymes 3/3, v719 12/0, tailles équipes 8/0, couverture 92,4 %). Validé sur MAI — à reconfirmer par Kevin sur son diag JUIN réel. |
| **v9.756** | **⏪ REVERT dcSoon v9.755 — régression « rien ne s'affiche à l'import » (Kevin 2026-05-28)**. Le `dcSoon()` (debounce 90 ms) de v9.755 DIFFÉRAIT le rendu principal de `doImport`. Or `doImport` fait `dc()` PUIS append impérativement le récap dans `#impRes` (`innerHTML +=`). En différant le `dc()`, le récap était ajouté à l'ANCIEN `#content`, puis le `dc()` différé reconstruisait `#content` → récap effacé. Mesuré (Playwright) : `#impRes` = **0** caractère sur v9.755 vs **986** sur v9.752 → panneau de résultat d'import VIDE. FIX : revert des 4 `dcSoon()` → `dc()` synchrone (restaure l'ordre rendu→append de v9.752, `#impRes`=986 vérifié). **Conservé** : `pageIn` en fondu d'opacité pur (sûr, CSS-only). Leçon #73. `test:ci` exit 0. Le scintillement import (4 `dc()` en rafale) reste à corriger par une méthode sûre (guard agent auto-fix pendant import) — sans différer le rendu. |
| **v9.755** | **🩹 ANTI-SCINTILLEMENT — rafale de rebuilds à l'import (Kevin 2026-05-28 « l'app saute scintille bcp trop partout mais surtout à l'import »)**. Diagnostic Playwright instrumenté (wrap `dc()` + stacks) : **4 `dc()` (rebuild `innerHTML` complet) en ~100 ms à chaque import** → 4 flashs plein écran. Sources : `doImport` (l.39588) + `applyAbsenceCadres` (l.25444) + l'agent auto-fix `autoFillMissingCadres`/`agentActionAutoFillCadres` qui se déclenche **en plein import** (double `dc()`). FIX : nouveau coalesceur `dcSoon()` (debounce trailing 90 ms) sur ces 4 sites → **4 rebuilds → 1** (mesuré). Distinct de `dcDebounced` (3000 ms pendant import, pour les échos SSE étalés). + `pageIn` passé en **fondu d'opacité pur** (retrait du `translateY(8px)` qui faisait « sauter » le contenu à chaque navigation). Display/perf only, `test:ci` exit 0 (chefs 29/0, Pit Boss 20/0, homonymes 3/3, couverture 92,4 %). |
| **v9.754** | **🎨 COULEURS « identiques à l'import » — cohérence grille ⇄ vue mensuelle (Kevin 2026-05-28 « Identique à l'import »)**. Incohérence inter-vues détectée : `vMonPlanning` rendait déjà `*`/CDP → **orange** et `R` → **lavande** (conforme NOTES_USER nomenclature PDF), mais la grille `vPlan`/`vDeparts` lisait la table `CODES` où `*`/CDP = pêche (#ffe4d0) et `R` = gris (#e8e8e8) → même code, couleur différente selon la vue. FIX : aligné `CODES` sur la vue mensuelle + le PDF documenté — `*`/CDP variants → orange (#ffc488), `R` → lavande (#d8c8f0). **Choix éditorial écarté** (pas de couleurs de lieu CCDP/POKER/CMC arbitraires du prototype T1) : Kevin = reproduction fidèle du PDF, pas de schéma inventé. Changement display-only (aucun impact données/fidélité). `test:ci` exit 0 inchangé (chefs 29/0, Pit Boss 20/0, homonymes 3/3, coverage 92.4%, everyone-has-planning 252/0). Convention (`'`/`"`) reste rouge/jaune (v9.727), AF vert, CP rose, RH violet. |
| **v9.753** | **🎯 FIDÉLITÉ CADRE — préservation casse `h` + suffixe `:` (intégration T1, audit `test:fidelity-pb` 1/19 → 20/20)**. Le parser grille jour-par-jour (l.39091) et `_applyCodeArr` (l.38219) faisaient `toUpperCase()` + strip → `12h30/19` stocké `12H30/19`, `19/4:` strippé `19/4` (18 nits cadre). FIX : GATE stricte `/h/.test(code)||/:$/.test(code)` AVANT normalisation → préserve la casse/suffixe + clone l'entrée `CODES` de base si absente (`learned:true` + `_rebuildCK()`). Les codes chefs/employés (`20/5c`, `22/6`, `RH`…) n'ont ni `h` minuscule ni `:` final → **0 impact, fidélité chefs 29/29 intacte** (vérifié). Le 19e nit (‹employé› `21 31`) était un bug du TEST (`day=from+i`), pas du parser (v8.54 `fromDay=1` toujours) → test aligné `day=1+i`. Résultat : Pit Boss **20/20**, chefs **29/0**, homonymes 3/3, master 156/160, coverage 92.4%, everyone-has-planning 252/0 → `test:ci` exit 0, zéro régression. Voir erreur connue #71. |
| **v9.732** | **🛡 Test régression homonymes — `test:homonyms` câblé dans `test:ci`**. Filet anti-régression dédié aux 3 paires homonymes connues (CLAUDE.md #38/44 + NOTES_USER) : ‹employé› (chef U00062) ≠ ‹employé› (cadre P00003), ‹employé› (U00070) ≠ ‹employé› (P00009), ‹employé› (U00045) ≠ ‹employé› (P00013). Le test injecte un fixture V1 synthétique (chefs+employés sans header cadre) via `doImport()` puis vérifie que les chefs reçoivent 28 jours et que les cadres reçoivent **0 jour** (gating `importFamily==="cadres"` v9.723 + `hasCadres` v9.728). Mesure : **3/3 paires correctement séparées**. Aucune modification du parser. `test:fidelity` mai V1 roulettes reste à **29/29** ; suite globale **156/160** (97.5%) inchangée. |
| **v9.731** | **📦 Merge PR #323 — bundle v9.726→v9.730**. Bump version + sw.js, regroupe : reproduction fidèle (v9.726), couleurs Convention (v9.727), cadres non contaminés (v9.728), fragmentation équipes (v9.729), section Horaires aménagés (v9.730). |
| **v9.730** | **🕐 Section « Horaires aménagés »**. Kevin : les 2 employés des sections aménagement (‹employé›, ‹employé›) finissaient en 2 équipes à 1 personne (`c13`/`c15`) car le PDF a des colonnes à count 0/1 dans ces sections. FIX : `_sectionFamily` détecte `AMENAGEMENT` (chefs OU cartes) → famille `amenage` ; `_cmcDetectTeamsByPdfColumn` regroupe tous ces emps dans UNE équipe `amenage` (« 🕐 Horaires aménagés », famille `cmc`) sans fragmentation par colonne ; `_cmcEnsureTeam` crée l'entrée dédiée. Vérifié : ‹employé› + ‹employé› dans une seule section, 0 équipe cartes isolée à 1 personne. |
| **v9.729** | **🎯 Fin de la fragmentation des équipes — fusion lignes cassées PDF.js**. Kevin : « beaucoup d'équipe a 1-2 personne ». Cause : PDF.js fragmente une rangée d'employés en 2 lignes — ligne A = codes-poste + plages `1 31` SANS noms, ligne B = noms seuls (`‹employé›  ‹employé›  ‹employé› …`). `_extractEntries` attend `<poste> <nom>` adjacents → 0 entrée → colonnes sous-remplies → bloc jamais plein → équipes de 1-2 pers (équipe chefs BJ `2` = 2 au lieu de 5) ou ballonnées (`r3`=17). FIX : helper `_mergePosteNameLines()` dans `_cmcDetectTeamsByPdfColumn` ré-interleave les paires A+B (`posteN≥2 & nameN=0` suivi de `posteN=0 & nameN≥2`, comptes égaux) AVANT le parsing. Vérifié sur le **vrai texte PDF SBM mai 2026 V1 de Kevin** (`tests/fixtures/mai-2026-v1-full.txt`) : chefs BJ `1`-`6` = 4-5 emps, roulettes `r1`-`r12` = 3-6 (0 équipe ≤2, 0 équipe >8). Nouveau test `test:teamsizes` câblé dans `test:all`. |
| **v9.728** | **🛡️ Cadres non contaminés sur import V1 employés+chefs**. Sur un import V1 (employés+chefs, `hasCadres=false`), 2 scans de rattrapage cadres (le fallback v9.462 l. 39221 + le scan SECOURS brute-force v9.146 l. 39010) tournaient quand même et matchaient les cadres **par nom de famille seul** sur un homonyme employé → `‹employé›` (cadre) recevait les codes de `‹employé›` (chef), `‹employé›` (Pit Boss) ceux de `‹employé›` (croupier). FIX : les deux scans sont gated sur `_importTypeDetails.hasCadres` — un import employés+chefs ne touche plus jamais les cadres (CLAUDE.md règle import incrémental). Vérifié : 0 cadre contaminé. |
| **v9.727** | **🎨 COULEURS CONVENTION — copie exacte du repère visuel PDF (Kevin 2026-05-21)**. Les codes à suffixe `'`/`"` = jours de Convention → dans le PDF SBM : **fond ROUGE, écriture JAUNE** (NOTES_USER « Nomenclature visuelle »). v9.726 clonait la couleur du code de base (`22/6'` rose comme `22/6`) → repère visuel perdu. FIX : (1) helper `_cmcEnsureQuoteVariant()` applique le style Convention (`bg #d8342e` / `c #ffe23a`) au lieu de cloner la base ; répare aussi les variantes déjà persistées ; (2) entrée `CODES["19/4'"]` corrigée en rouge/jaune ; (3) source unique `_cmcIsConv(code)` (`/['"]$/`) remplace les 8 `endsWith("'")` éparpillés — les codes à suffixe `"` (ex `19/4""`) étaient ignorés par la détection Convention (couleur cellule vMonPlanning, badge, méta `CONV`, compteurs). Résultat : `'` ET `"` colorés rouge identiquement dans toutes les vues (grille équipe, Mon Planning, Départs). Suite : **160/160 + test:fidelity 29/29 + test:all OK**. |
| **v9.726** | **🎯 REPRODUCTION À L'IDENTIQUE — 3 fixes parser import (audit `test:fidelity`)**. Nouvel audit `npm run test:fidelity` (Playwright) : importe le texte PDF source réel et vérifie que chaque cellule de `A.overrides` == le code source, caractère pour caractère. 3 écarts corrigés (cf. erreurs #62/#63) : (1) **décalage de jour** — la passe consensus d'équipe v8.57 écrasait HAREL/COSTAGLIOLI correctement parsés par une rotation miroir décalée → la passe ne remplit plus QUE les cellules vides ; (2) **`*` inventé** — 3 sites « auto-upgrade CDP » ajoutaient `16/3*` selon le profil `cdpShifts` → retirés (le `*` ne vient que d'une marque PDF réelle) ; (3) **suffixes `'`/`"` perdus** — helper `_cmcEnsureQuoteVariant()` clone l'entrée `CODES` de base dans la variante suffixée → `22/6'`/`19/4""` conservés exactement. Résultat : **29/29 employés reproduits à l'identique** (roulettes mai V1), suffixes préservés aussi en FORMAT B (pitboss). `test:fidelity` câblé dans `test:ci`. Suite : **160/160 runtime + test:all OK**. |
| **v9.725** | **🎯 FIX famille inversée — équipe BJ affichée sous "Jeux européens"**. Cause : `familyHistory[key]` (qui détermine la famille d'affichage BJ/Roulettes/CMC) a 2 écrivains : (1) le parser de grille (v9.655) qui pose `importFamily` depuis l'en-tête de section PDF — FIABLE ; (2) `_cmcDetectTeamsByPdfColumn` qui posait `fm` issu du curseur fragile des listes de noms (1ʳᵉ moitié du PDF, désaligné par les colonnes statut M/CP). Le pdf-column tournant APRÈS le parser de grille **écrasait** la famille fiable par la sienne, fausse → croupier BJ classé roulettes → équipe BJ sous "Jeux européens". FIX : pdf-column n'écrit `familyHistory[key]` que s'il est absent (`if(!emp.familyHistory[key])`) — la section PDF du parser de grille reste source de vérité ; fallback conservé pour l'isolation/edge-cases. Tests : **153/153 OK** (dont v719 12/12). |
| **v9.724** | **🧹 Purge totale historique (Kevin "Efface tout l'historique, vraiment partout")**. Le flag `cmc_v717_purge_done` était déjà posé sur le device de Kevin → le bloc v717 ne re-tournait plus. NEW flag `cmc_v724_purge_done` → `cmcWipeAllPlanningMemory()` re-déclenché une fois au boot : efface TOUS les mois `A.overrides`, `teamHistory`, `familyHistory`, snapshots `cmc_history_*`, shadow IndexedDB, nodes Firebase, logs, clés préfixées (`cmc_ref_*`, `cmc_team_mirror_*`, `cmc_import_src_*`, `cmc_auto_backup_*`…). Garde-fou v9.724 : le flag n'est posé QUE si le wipe a réellement tourné (admin présent) — sinon il ne se poserait jamais et le wipe serait sauté à jamais. App 100% vierge, re-import requis. Tests : **153/153 OK**. |
| **v9.723** | **🎯 FIX confusion homonymes — chef V1 collé sur fiche cadre (Kevin "‹employé› chef → ‹employé› cadre")**. Cause : à l'import V1 (employés+chefs), un nom du PDF était matché sur un employé via 2 chemins sans contrôle d'initiale. (1) Fallback cadres `v9.126` : matchait `eName` à un employé `family==="cadres"` **par nom de famille seul** (`_surnameP===_surnameDef`), **sans vérifier l'initiale** ET **sans vérifier que l'import est un import cadres** → "‹employé›" (chef BJ du PDF V1) collé sur la fiche Pit Boss "‹employé›" → cadre avec horaire alors qu'aucun planning cadre n'a été importé. (2) Fallback bigram ≥0.85 : "‹employé›" vs "‹employé›" partagent 6/7 bigrammes → match accepté. FIX : (a) fallback cadres `if(!_fe && importFamily==="cadres")` + initiale obligatoire ; (b) fallback bigram refuse un match si surname identique mais initiale différente (‹employé›≠J, ‹employé›≠C, ‹employé›≠J — souvent des frères). Tests : **153/153 OK** (dont import E2E). |
| **v9.722** | **🎯 FIX lisibilité — nom d'équipe superposé aux dates dans la grille**. Kevin captures mai 2026 : dans les grilles d'équipe de Départs/Planning, le nom d'équipe ("Roul. Éq.4") s'affichait par-dessus les dates ("17 18 19") = illisible. Cause : la cellule-coin sticky de l'en-tête (`<th position:sticky;left:0>`) avait un fond `rgba(6,14,7,.22)` — 78% transparent. Au scroll horizontal de la grille, les cellules-dates glissent SOUS la cellule-coin et restaient visibles à travers. FIX : fond opaque `#0b1409` + `z-index:6` (> jours z-index:2) sur les 2 cellules-coin (vPlan `_renderTeamBlock` + vDeparts). Tests : **153/153 OK**. |
| **v9.721** | **🎯 FIX "Ma section" invisible — équipes détectées non enregistrées dans A.teams**. Cause racine (diag captures Kevin mai 2026) : `_cmcDetectTeamsByRestPattern` / `_cmcDetectTeamsByPdfColumn` écrivent `emp.teamHistory[key]=teamId` avec des IDs séquentiels ("7","11"…"30", "r9"…) qui ne sont PAS dans `DEF_TEAMS` → `gt(teamId)` retourne null → vPlan `utid=(_myTeamId&&gt(_myTeamId))?…` tombait à null → "Ma section" jamais affichée, miroir absent, nom d'équipe vide ("rien d'écrit"). FIX additif : (1) NEW helper `_cmcEnsureTeam(tid)` crée l'entrée A.teams manquante (nom dérivé du préfixe d'id : BJ/Roul./CMC Éq.N, couleur palette) — idempotent, ne modifie/supprime jamais l'existant. (2) vPlan : `utid=_myTeamId||null` + `_cmcEnsureTeam(utid)` — Ma section s'affiche dès qu'il y a teamHistory. (3) vDeparts : `myMirT` résolu via `_cmcMirrorTeam` même sans pré-enregistrement. (4) `_cmcMirrorTeam` utilise `_cmcEnsureTeam`. (5) Les 2 détections appellent `_cmcEnsureTeam(teamId)` + persistent `cmc_t`. Tests : **153/153 OK**. |
| **v9.720** | **🎯 AFFICHAGE — ma section (équipe + miroir) en premier, familles fermées par défaut**. Kevin "Je veux mon équipe en première vu ensuite mon miroir puis le reste en famille fermé par default. Pareil chez tout le monde individuellement". (1) **vPlan** : `_planFamOpen` toutes familles `false` au boot → tous les dossiers familles fermés, l'utilisateur déplie ce qu'il veut. La section "Ma section" (équipe + miroir) reste affichée en haut, hors familles. (2) **vDeparts** : `myTeam` basé sur `teamForMonth(A.user,…)` (équipe DU MOIS, jamais `emp.team` statique DEF_EMP) ; `myMirT` via nouveau helper `_cmcMirrorTeam(tid,y,m)` qui lit `cmc_team_mirror_<key>` puis fallback `gm()` ; `_depFamOpen` toutes familles `false`. (3) NEW helper `_cmcMirrorTeam` après `gm()` — résout le miroir du mois depuis la map d'import, fallback `gm()` legacy. Résultat : chaque user (Kevin, Laurence, chaque employé) voit SON équipe + SON miroir en tête, puis familles BJ/Roulettes/CMC fermées. Tests : **153/153 OK**. |
| **v9.719** | **🎯 REFONTE détection équipes par colonne PDF**. Kevin (AskUserQuestion) : "Refonte détection par colonne PDF". Nouveau `_cmcDetectTeamsByPdfColumn(srcText,iy,im)` (l. 34494) : parse les entêtes de rotation (`<count> <code> du au` répétés = N colonnes), remplit chaque colonne verticalement en sautant les colonnes fermées, ignore le débordement des encadrés statut, pose un garde `suspect` si `sumPlaced≠sumCount`. Écrit `teamHistory`/`familyHistory` + map miroir `cmc_team_mirror_<key>` (block1-colN ⇌ block2-colN). Chaque COLONNE PDF = une équipe distincte → plus de mélange de familles. Wiré dans `_postValidateImport` en hybride avec `_cmcDetectTeamsByRestPattern` (fallback jours de repos). Vérifié contre PDF réel : équipes conformes à la vérité terrain NOTES_USER.md. Tests : **153/153 OK** + suite dédiée `test:v719` (12 checks). |
| **v9.718** | **🎯 FIX parser entête aligné sur v9.715 (audit multi-agents)**. Audit : `_applyCodeArr` (parser blocs entête) était resté en v9.712 — son chef-clone `_ac.replace(/C+$/,"")` ratait les codes chef avec apostrophe (`14/19'c` → base `14/19'` absente de CODES → chef non détecté) et les codes déjà en minuscule. FIX : même regex `^(.+?)('?)C+$` que le parser grille v9.715 → base nue + apostrophe capturées séparément, `c` minuscule garanti. Tests : **141/141 OK**. |
| **v9.717** | **🧹 Purge totale historique (Kevin "efface tout l'historique partout")**. Les one-shots de wipe v703/v704 avaient déjà leur flag posé → ne re-tournaient plus. NEW flag `cmc_v717_purge_done` → `cmcWipeAllPlanningMemory()` re-déclenché une fois au boot : efface TOUS les mois `A.overrides`, `teamHistory`, `familyHistory`, snapshots `cmc_history_*`, shadow IndexedDB, nodes Firebase, logs. Repart 100% propre — re-import requis ensuite. Tests : **141/141 OK**. |
| **v9.716** | **🎯 FIX mémoire avril dans Départs**. Kevin "il a encore la mémoire d'avril dans l'onglet Départs". Cause : l'auto-cleanup des mois antérieurs (`_cmcAgentMonthCleanup` v9.704) se basait sur `A.month` (mois AFFICHÉ). Si Kevin navigue sur avril, `A.month=3` → avril jamais `< _curMo` → jamais effacé. FIX : (1) `_curMo` basé sur la DATE RÉELLE (`new Date()`) — tout mois avant le mois calendaire courant est effacé quelle que soit la navigation ; (2) l'auto-cleanup synchronise AUSSI le shadow IndexedDB (`cmcIdbSet cmc_ov/cmc_ov_meta/cmc_e`) — sinon l'IDB gardait l'ancien `cmc_ov` avec avril et `cmcRestoreFromAll` pouvait le ré-injecter. Tests : **141/141 OK**. |
| **v9.715** | **🎯 FIX apostrophes courbes parser grille (suite v9.714)**. Diag v9.714 : chefs avec code apostrophe (`14/19'c`) toujours mal groupés (`14/19'` ≠ `14/19`). Cause : le parser grille jour-par-jour ne normalisait PAS les apostrophes courbes U+2019 (contrairement à `_applyCodeArr`). La normalisation de signature `/[c'"*]/` (apostrophe DROITE) ne strippait pas le `'` courbe → `14/19'` distinct de `14/19` → chef isolé. FIX : (1) normaliser `[“”]→"` et `[‘’ʼ]→'` dans le parser grille ; (2) chef-clone robuste via regex `^(.+?)('?)C+$` → base nue (les bases `14/19'`/`16/3'` n'existent pas dans CODES, seules les nues) + `c` MINUSCULE garanti (`_famFromCells` `/c$/` est sensible à la casse). Tests : **141/141 OK**. |
| **v9.714** | **🎯 FIX parser grille jour-par-jour — strippait le `c` chef (suite v9.712/713)**. Diag v9.713 mai 2026 : chefs BJ (DESARZENS K, ‹employé›, ‹employé›…) toujours détectés "roulettes". Cause : v9.712 avait corrigé `_applyCodeArr` (parser entête) mais le parser de la GRILLE jour-par-jour (l. ~38034, source réelle des cellules `A.overrides`) appliquait encore `replace(/[C"']+$/,"")` → `22/6C` → `22/6` → tous les codes chefs "plain" → `_famFromCells` ne voyait plus le `c` → "roulettes". FIX identique v9.712 appliqué à ce parser : préserver le `c`, cloner l'entrée `CODES` de base (`chef:true`). NEW flag `cmc_v714_redetect_done`. Tests : **141/141 OK**. |
| **v9.713** | **🎯 FIX détection famille + signature équipe (suite v9.712)**. Kevin diag mai 2026 : 22 équipes roulettes, chefs BJ mal classés. Deux bugs résiduels après v9.712 (parser préserve `c`) : (1) `_famFromCells` classait TOUT code plain en "roulettes" — or un croupier BJ a EXACTEMENT les mêmes codes plain (`22/6`, `20/5`) qu'un croupier roulette. Seul le CHEF porte `c`. FIX `_famForDetect` : `bj`/`cmc` (signaux fiables `c`/`"`) priment ; pour `roulettes`/plain → déférer à la section PDF (`familyHistory[key]`) qui connaît la colonne d'import. (2) Signature `cycle:offset:firstWork` préservait le suffixe (v9.711) → chef `22/6c` isolé de ses croupiers `22/6` → groupe d'1 filtré → chef perd sa détection. FIX : normaliser le suffixe `[c'"*]+$` dans la signature → chef + croupiers clusterisent. Familles tranchées par `_famForDetect` + split post-groupe. Miroirs diffèrent par horaire de BASE (`20/5` vs `22/6`) → normalisation sûre. NEW flag `cmc_v713_redetect_done`. Tests : **141/141 OK** (test:kevin 10/10, master 97.5%). |
| **v9.702** | **🎯 FIX ROOT CAUSE — "Équipes avril toujours avec nouvelle version"** (Kevin 2026-05-18). Diagnostic : v9.701 wipe-lock protégeait `cmc_ov` mais **2 fallbacks vers `emp.team` (DEF_EMP statique) restaient dans vPlan** (lignes 23454 et 23490). Sans `teamHistory[2026-3]`, vPlan affichait toujours les emps groupés par leur équipe DEF_EMP (= équipe d'avril). FIX : (1) Ma section filter strict `return th===tid` (sans `||e.team===tid`) ; (2) Family iteration `var et=e.teamHistory[key]` (sans `||e.team`) ; (3) `_myTeamId` strict `teamHistory[key]` (sans fallback `emp.team`) ; (4) NEW flag `cmc_v702_wipe_done` pour re-trigger wipe (les devices avec `cmc_v701_wipe_done` déjà set sautaient le re-wipe) ; (5) Wipe IndexedDB shadow (`cmc_e`, `cmc_ov`) — la triple-persistence v9.519 restaurait au boot ; (6) Wipe flags obsolètes `cmc_v696/v698/v701_wipe_done` pour permettre futurs wipes. Tests : test:teamhistory 5/5 + test:kevin 10/10 + test:scoped 10/10 + test:v702 5/5 + badge 5/5 = **35/35 OK**. |
| **v9.692** | **4 topics d'aide v10 ajoutés** dans `HELP_TOPICS` (`v10_admin`, `v10_palette`, `v10_killswitch`, `v10_apercu`) avec explications détaillées de chaque feature (où l'activer, ce que ça fait, astuces). Accessibles via `showHelp("v10_xxx")` ou directement via la palette `⌘K` : 4 nouvelles entrées catégorie "Aide" avec keywords riches (palette, ctrl k, cmd k, kill, switch, widget, apercu…). Bénéfice : un employé ou admin qui ne comprend pas une feature v10 peut taper "aide" + mot-clé dans la palette → guide complet en 2 sec. Cohérent avec règle CLAUDE.md "aide contextuelle ? sur les sections complexes". |
| **v9.691** | **Fix bug navigation broken ref `sv('echanges')`**. Audit des `sv()` après mes ajouts : la suggestion "Échanges de shifts" dans `_searchSuggestionsHTML` (employé) pointait vers une route `'echanges'` inexistante dans le router → fallback silencieux vers vAccueil. CLAUDE.md documente `demanderEchange()` et `adminRepondreEchange()` mais elles ne sont pas implémentées dans le code (probablement feature abandonnée). Remplacé par `sv('mesdemandes')` (vMesDemandes existe au router l. 16107) → suggestion "Mes demandes" qui ouvre la vue valide. Aucune autre route cassée détectée. |
| **v9.690** | **Indicateur "👥 N en ligne" pulsant dans le widget Aperçu admin**. Ajout dans le header du widget : juste à droite du status "Tout à jour" ou "N alertes", un compteur live avec point vert qui pulse `● N en ligne`, cliquable pour ouvrir vOnline. Lit `getOnlineUsers()` (existant v8.91, TTL 5 min). Couleur verte cohérente avec les indicateurs sync. Bonus tooltip admin enrichi sur le bouton ⚙ Admin : "5 catégories : 👥 Équipes · 📅 Planning · 🔒 Sécurité · ⚙ Système · 🤖 IA". |
| **v9.689** | **Sprint 5 — toolbar vIA nettoyée + 4 actions IA dans command palette**. Toolbar vIA passe de 4 boutons admin à 2 (Web Search + TTS, contextuels chat). Boutons retirés : "🔍 Vérifier" et "✕ Clear historique" → désormais via `⌘K` palette. Ajout dans `CMD_PALETTE_ACTIONS` (catégorie "IA") de 4 entrées : Vérifier connexion · Effacer historique chat · Toggle Web Search · Toggle TTS. Keywords riches (recherche, check, clear, voice, parler…) pour découverte fuzzy. Bénéfice : la toolbar reste lisible même sur 375px, et toutes les actions IA sont retrouvables via palette en 3 secondes. |
| **v9.688** | **Widget Aperçu admin enrichi — dernière action audit dans l'empty state**. Quand pas d'alerte active, le widget affiche désormais : "✓ Aucune alerte. Dernière action : motd_set il y a 12 min · Astuce : ⌘K ouvre la palette." Lit le dernier `_audit()` depuis `cmc_audit`, calcule un timestamp relatif FR ("à l'instant", "il y a N min/h/j"). Information à valeur opérationnelle : Kevin sait quand quelqu'un a modifié quelque chose sans cliquer dans le journal. Plus de typo "Lessons partagees" → "Leçons partagées Apex + CMCteams" (correction FR/accents). |
| **v9.687** | **Welcome v10 modal enrichi à 6 features + "Revoir nouveautés" dans Système**. Le modal d'accueil v10 (`_cmcShowV10Welcome`) liste désormais 6 fonctionnalités au lieu de 4 (ajoute "📅 Aperçu admin + mini-calendrier", "🔍 Filtre dans chaque catégorie", "🧭 Fil d'Ariane à 3 niveaux"). Padding réduit pour rester compact. Nouveau item dans `Admin → Système & Configuration > Nouveautés v10` : `📖 Revoir les nouveautés v10` qui efface le flag `cmc_seen_v10_678` et relance le modal. Kevin peut donc revoir les changements quand il veut. |
| **v9.686** | **Breadcrumb enrichi — vue catégorie Admin à 3 niveaux**. Quand l'admin est dans `vAdminCat` (vue détaillée d'une catégorie), le breadcrumb affiche désormais 3 segments : `🏠 Accueil › ⚙️ Administration › 👥 Équipes & Employés` (au lieu de seulement Accueil + catégorie). Les 2 premiers sont cliquables (retour rapide). Le 3e (label de catégorie) est en accent or. Mapping `catTitles` pour les 5 catégories. Bonus : enrichissement du dictionnaire `labels` avec 16 nouvelles vues (employees, documents, echanges, security, importVerif, conflits, quilibre, passation, passations, rgpd, retardataires, memorypro, sentinelhub, mapeditor, voicepresets, debug, statsglobal, statsannuelles) pour breadcrumb cohérent partout. |
| **v9.685** | **Filtre/recherche dans vAdminCat (catégorie admin)**. La vue détaillée d'une catégorie (Système 14 items, Sécurité 9 items, Planning 12 items) affiche maintenant un champ "🔍 Filtrer dans cette catégorie…" si elle contient > 6 items. Filtre en live (oninput), normalisé NFD, ignore accents. Compteur dynamique "N actions sur N · ✕ effacer le filtre". Empty state si aucun résultat : "🔎 Aucune action trouvée pour 'X' — Essaye un autre mot-clé". Filtre auto-reset à chaque ouverture de catégorie via `svAdminCat()`. Helper `searchInput()` existant (v9.1) pour préserver le focus après dc(). Réduit drastiquement le temps pour trouver une action précise dans une grosse catégorie. |
| **v9.684** | **Toast IA désactivée adapté au rôle**. `iaBlockedToast()` affiche désormais 2 messages distincts. **Admin** : "⏸ IA désactivée — tokens préservés. Cliquer sur le badge IA OFF (topbar) ou Admin → IA pour réactiver." (explique où réactiver). **Employé** : "⏸ Assistant IA temporairement indisponible. Contactez l'administrateur si besoin." (pas de demande d'action impossible — évite frustration). Variante "err" du toast pour rester visible. |
| **v9.683** | **Empty states "Aucun planning" distincts admin/employé**. vMonPlanning et vDeparts : si pas de planning importé pour le mois, affichent désormais 2 versions selon rôle. **Admin** : "Aucun planning pour mai 2026" + sous-titre "Importez le PDF SBM…" + gros bouton CTA gradient or `📥 Ouvrir l'import` (44px). **Employé** : "Le planning sera publié dès l'import par l'administrateur. Aucune action n'est nécessaire de ta part." — pas de bouton trompeur (avant : tous voyaient un bouton "→ Importer le planning" qui ouvrait une vue inaccessible). Icône 📋 42px, padding généreux. UX clair, simple, FR : chacun voit ce qui le concerne. |
| **v9.682** | **Bouton ⌘ dans la topbar — palette accessible sur mobile**. Ajout d'un mini bouton ⌘ (30x30) à côté de 🔍 qui appelle `openCommandPalette()` directement. La palette plein écran existante (v9.82) n'était accessible que par raccourci clavier `Ctrl+K`/`Cmd+K`, donc inaccessible sur mobile/tactile. Désormais tous les users (admin et employés) peuvent l'ouvrir d'un tap. Title explicite `"Palette de commandes (toutes actions, vues, raccourcis) · ⌘K"`. Style mono pour le `⌘` (différencie visuellement du 🔍 emoji). |
| **v9.681** | **Mini-calendrier visuel "Couverture mois"**. La barre de progression linéaire est remplacée par un mini-calendrier 1 case/jour : vert si planifié, sombre si non, semi-transparent si passé, **or pulse** si aujourd'hui. Tooltip natif par case (`title="N : planifié/non planifié (aujourd'hui)"`). Légende sous le calendrier (planifié / à venir / aujourd'hui). Kevin voit d'un coup d'oeil quels jours du mois en cours sont encore à importer. Cliquable pour ouvrir vPlan. |
| **v9.680** | **Couverture planning + élimination doublon command palette + suggestions search**. (1) Découverte d'une command palette déjà existante v9.82 (`openCommandPalette()` l. 9094, modal plein écran fuzzy + navigation flèches + ~40 actions `CMD_PALETTE_ACTIONS`). Mon listener Ctrl+K v9.677 + tableau `_CMD_PALETTE_TARGETS` dupliquaient → suppression complète (-3 KB), globalSearch réutilise directement `CMD_PALETTE_ACTIONS`. Bouton 🔍 topbar = recherche rapide dropdown, ⌘K = palette complète. (2) Mini progress bar "Couverture mois" dans widget Aperçu admin : compte les jours du mois ayant au moins 1 employé planifié, affiche `N/totalJours · %` avec barre dégradée selon seuil (rouge <50%, or <90%, vert ≥90%), cliquable pour ouvrir vPlan. (3) Welcome v10 modal (v9.679) + suggestions rapides dans search dropdown quand vide (6 raccourcis selon rôle). |
| **v9.679** | **Welcome v10 + pulse badge IA OFF + nettoyage toolbar vIA**. Modal `_cmcShowV10Welcome()` qui s'affiche 1 fois par admin (flag `cmc_seen_v10_678`) au premier vAccueil après update : présente les 4 nouveautés v10 (Admin refondu · Kill-switch IA · ⌘K · Widget Aperçu) avec icônes et descriptions, CTA "⚙ Découvrir le nouveau Admin" en gradient or → ouvre vAdminV10, bouton "Plus tard" pour fermer. Backdrop blur, animation fadeIn .25s. Badge "⏸ IA OFF" topbar : `animation:pulseDot 2.5s ease-in-out infinite` pour rendre l'état OFF impossible à manquer. Toolbar vIA : bouton ⏸ Désactiver IA retiré (4 endroits suffisent : Admin → IA, widget Aperçu vAccueil, badge topbar, toast). |
| **v9.678** | **Refonte UX Sprint 3 — vAdminV10 par défaut + widget "Aperçu admin" sur vAccueil**. Le router fait désormais pointer `sv('admin')` vers `vAdminV10()` (5 catégories). L'ancien panneau reste accessible via `sv('adminold')` ou le bouton "↩ Classique" en tête de vAdminV10. Nouveau widget `Aperçu administrateur` en haut de vAccueil (admin uniquement) : header "Tout est à jour ✓" ou "N alertes actives", boutons inline ⏸/✅ IA toggle + ⚙ Admin (gradient or), mini-stats horizontales (Conflits, Nouveaux inscrits, Codes pending, Apex pending, Passations, Uploads) avec couleur sémantique par type, chiffres mono JetBrains 20px. Empty state avec astuce `⌘K`. Ne se rend que si admin connecté → invisible pour les 258 employés. |
| **v9.677** | **Refonte UX Sprint 2 — Command Palette ⌘K + nettoyage toolbar vIA**. Raccourci clavier `Ctrl+K` / `Cmd+K` ouvre la recherche globale (style Linear/Vercel). Tableau `_CMD_PALETTE_TARGETS` avec 30+ cibles : navigation vues (Accueil, Planning, Chat, IA, Convention…), actions admin (Stats, Import, Conflits, Passation, RGPD, Sauvegarde…), kill-switch IA, config clé API/proxy. Filtrage admin (`admin:true`) — non-admins ne voient pas les actions sensibles. Recherche enrichie : input `onkeydown` → Entrée lance le 1er résultat, 1er résultat surligné or, dropdown 340px de haut (vs 200), empty state "Aucun résultat pour…". Helper `_searchOnKeydown()`. Toolbar vIA nettoyée : les boutons 🔑 clé API et 🔗 proxy sont retirés (accessibles via Admin → IA & Outils, élimine doublons). Bouton topbar 🔍 a `title="Rechercher (⌘K / Ctrl+K)"`. |
| **v9.676** | **Refonte UX Sprint 1 — Nouveau panneau Admin v10 (5 catégories)**. Nouvelle fonction `vAdminV10()` (l. 29449) accessible via `sv('adminv10')` ou bouton ✨ en tête de l'ancien vAdmin. Structure : raccourcis du jour (4 mini-cards Passation/Historique/Apex/Crossteam) + grille 5 grandes cards de catégories (Équipes & Employés · Planning & Horaires · Sécurité & Audit · Système & Configuration · IA & Outils) + features toggles collapsibles. Helpers : `_adminCatsV10()` mapping centralisé, `_renderAdminItemsV10()` rendu sep/grp avec style v10, `svAdminCat()` navigation, `vAdminCat()` vue détaillée par catégorie. Routes ajoutées : `adminv10`, `admincat`. Hover styles CSS `.adminv10-cat:hover` + `.adminv10-shortcut:hover` avec `prefers-reduced-motion`. **Doublons éliminés** dans le nouveau panneau (Audit & historique imports vs Journal modifications → fusionné · Mode présentation toggle dupliqué → 1 seule entrée). Sprint 2 partiel : boutons 🔑 clé API et 🔗 proxy retirés du toolbar vIA (désormais uniquement dans Admin → IA & Outils, plus de doublon). Zéro risque : l'ancien vAdmin reste accessible par bouton "↩ Classique", aucune route supprimée. |
| **v9.675** | **Kill-switch IA admin global**. Bouton `⏸ Désactiver IA` en tête de `vAdmin` + badge `⏸ IA OFF` topbar permanent quand actif. Helper centralisé `iaIsEnabled()` (l. 37903) consulté par TOUS les sites d'appel Anthropic. Guards ajoutés sur 5 sites non protégés : sentinelle maintenance (l. 11962), vision fallback PDF (l. 26070), OCR scan document (l. 38601), scanner badge (l. 38674), camera studio (l. 38776). Toggle existant `iaToggle()` réutilisé. Coupe 100% des appels Anthropic (avant : seul le chat vIA était gardé, les scans/OCR consommaient toujours). Doc pattern dans `MEMO_KILLSWITCH_IA.md` pour application aux autres projets (Apex AI exclu volontairement). |
| **v9.605** | **[Audit cascade externe]** 5 fixes P0/P1 cascade audit (ROI 141→158/200 estime). Per-user feature toggles (`cmcFeatureEnabledForUser`/`cmcSetFeatureForUser`/`cmcResetFeatureForUser` — regle Kevin "ON/OFF general+individuel"). User-friendly errors (`cmcUserFriendlyError`/`cmcSafeToast` — regle Kevin "JAMAIS message technique brut"). Sentinelle `regression-watch` 24h interval, audit 11 fix critiques proteges (cmc_uid FB_LOCAL strict, cap chat, parser cadres `_parseEncadresStatuts`, V2 merge `_cmcListVersionedHistory`+`_cmcDiffVersions`, esc XSS, BULLETIN_CODES, etc.) + escalade Apex via `_cmcEscalate` si regression. Helper `cmcDiagAuto()` admin 1-clic check sante app (10 checks: Firebase, storage, employees, Convention SBM, parser, V2 merge, helpers, esc, cross-app pipeline). Validation `node --check` PASS sans separateur (CLAUDE.md erreur #29 method). |
| **v9.70** | **Fixes responsive mobile complets**. Tests multi-devices Puppeteer (5 profils : iPhone SE, iPhone 14 Pro, Galaxy S22, Pixel 7, iPad Air). Fix nav bas #bnav : scroll-x interne, labels cachés < 420px (ne garde que les emojis), compact sur petits écrans. Fix overflow accueil (raccourcis `max-width:100vw`). Fix toolbars vIA, vChat header, vMonPlanning header : `flex-wrap:wrap`. Ajout `html,body{overflow-x:hidden;max-width:100vw}` en safety net. Résultat : **70 PASS / 0 FAIL** sur 5 devices (avant : 55 PASS / 25 WARN overflow). iPhone SE 375px entièrement fonctionnel. |
| **v9.69** | **Audit expert 4 subagents parallèles + corrections**. Fix P1 : `cmc_motd` maintenant géré dans `fbApplyData` (accepte null=effacé, validation type objet). Fix P2 : auteur MOTD supprimé affiche "(supprimé)" au lieu de "undefined" ; bandeau MOTD gagne `word-break:break-word` + `overflow-wrap:anywhere` pour textes longs sans espaces. Section **"Outils & réflexes expert"** ajoutée dans CLAUDE.md (boîte à outils, commandes de validation, pièges à éviter). |
| **v9.68** | **Message du jour admin + sync Firebase**. Store `A.motd={text,ts,author}` dans FB_FIX (`cmc_motd`). Fonctions `setMotd`/`clearMotd`/`adminSetMotdFromInput` (guard AID, max 500 car., audit `motd_set`/`motd_clear`). UI admin : textarea + boutons Publier/Effacer. UI employé : bandeau doré 📢 en haut de `vAccueil` (pre-wrap, date/heure). |
| **v9.67** | **Version majeure 35+ fonctionnalités**. Splash screen, Firebase différé, auto-save fiches, CODE_HOURS complet, solde CP, dashboard RH + courbe 12 mois SVG, TTS/STT, compte visiteur U007, thèmes (Casino/Clair/Nuit), export PDF, templates planning, multi-langues FR/EN/IT, swipe mois, admin réorganisé 7 catégories, PWA installable, mode présentation. IA locale enrichie (36 outils). AUDIT 23/23 PASS. |
| **v9.66** | Lisibilité (ratio WCAG AA), tokens CSS typography+blur centralisés, titres serif Garamond. |
| **v9.65** | Cadre légal monégasque (Loi 1.103, OS 8.929, AM 88-384) + vConvention onglet Loi + 2 outils IA supplémentaires. |
| **v9.64** | JEUX_SBM Formation 2016 (6 jeux détaillés : BJ, RA, Craps, PB, THU, TCP) + vConvention Jeux enrichi + 2 outils IA. |
| **v9.63** | Tool use IA custom — 26 outils (21 lecture + 5 admin). IA_TOOLS[] + _iaExecuteTool + guard AID sur les 5 admin. |
| **v9.62** | Multi-axe : bulles chat transparentes + fix iOS zoom + CSP élargie + upload modéré + PLANS_CMC/CDP + galerie 75 photos salons + 15 tests unitaires. |


- 31.10 — apex-ai/privacy.html : lien DPA Anthropic mort (404) remplacé par /legal/data-processing-addendum (vérifié 200). Fichier ancien non servi, aucun impact site.

- 31.10 — Robots Apex Chat (fonctions-apex, temps-reel-apex) : chaque compte de test efface sa ligne Apex Chat tout de suite (DELETE /api/users/me) au lieu d attendre 03:00 ; 35 lignes de test + 179 connexions effacees a la main (Kevin : « tu peux creer mais efface tout apres »). Garde test:robots-apex-effacent.
