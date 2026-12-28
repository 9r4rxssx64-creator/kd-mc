# Audit indépendant de l'interface de l'arbre (25.12.2026)

Demandé par Kevin (pont, message 6203). Fait par apex-cloud, qui n'a pas écrit l'arbre.
**Rien n'a été changé dans l'arbre.** Lecture seule, gratuit.

## Comment j'ai mesuré (et ce que ça ne prouve pas)

- Page `arbre/index.html` en v3.296, servie sur mon poste, **réseau coupé**, dans Chromium réglé comme un **iPhone 13** (390 × 664 px visibles).
- **Famille FICTIVE** de 46 personnes sur 5 générations. Aucune vraie donnée de la famille n'a été lue ni copiée.
- 14 écrans mesurés (nombre de commandes visibles, taille des cibles, hauteur de page) et 12 captures regardées.
- Le robot public `verif-affichage-domaine` (apps=arbre, 7 écrans) donne : cache 0 · haut coupé 0 · débord 0 · cibles < 44 px 0 · erreur JS 0. **Il ne regarde que l'écran de départ.** Il ne voit donc aucun des défauts ci-dessous.
- Limites : moteur Chromium (pas Safari) ; famille fictive plus petite que la vraie (914 fiches le 25.12) ; les nombres de « longueur de page » sont donc des **minimums**.
- Une bannière orange « Pas de synchro » apparaît dans mes captures parce que j'étais hors ligne. Je ne la compte pas comme défaut sauf au point 8.

## Ce qui est déjà bien (à ne pas casser)

- 0 cible tactile sous 44 px sur les 14 écrans. 0 erreur JS. Aucun débord horizontal (390 px partout).
- L'écran **Famille** (recherche en haut, « Moi », la personne, ses parents, ses grands-parents) est clair et lisible d'un coup d'œil.
- La liste **Personnes** est nette : une ligne par personne, filtre, puce « Monaco ».
- L'écran **À valider** (oui ou non) et le menu **Plus** (4 entrées, chacune avec une phrase d'explication) sont bons.

## Les 10 améliorations, du plus gros gain d'usage au plus petit (point 8 corrigé le 25.12)

### 1. L'écran « Arbre » ne montre presque rien à l'ouverture
Mesuré : sur 46 personnes, **4 sont entières à l'écran, 5 coupées**. Le dessin fait **1 490 px de large pour un écran de 390 px** (3,8 écrans). Les cartes du bord sont tranchées en deux, il faut faire glisser.
*Proposition :* sur téléphone, ouvrir l'arbre **centré sur « Moi », avec 2 générations autour et des noms lisibles**, et non « tout cadré » ; garder « Tout voir » pour ceux qui le demandent. À défaut, ouvrir sur la Lignée (la liste), que le code décrit déjà comme « lisible sur un iPhone ».

### 2. Trop de commandes pour dire « quelle famille » et « comment voir »
Dans l'écran Arbre, le même geste existe en plusieurs endroits :
- « 🏠 Ma famille » : **3 fois** (bouton en haut à gauche, ligne dans la feuille Affichage, et deux entrées d'aide `[data-lima]` et `#btnMaVue` qui disent la même chose).
- Choisir une famille : **4 commandes** (le titre « Famille Martin », « Choisir une famille », « Une autre famille », « Plus de choix »).
- Choisir la manière de voir : **4 noms** pour des idées proches (Lignée, « En liste (Lignée) », Plan, Paysage), plus « Vue complète ».
*Proposition :* **deux seuls choix visibles** : « Quelle famille ? » et « Voir en : Liste / Arbre ». Plan et Paysage passent dans un « Autres façons de voir ». Un seul « Ma famille ».

### 3. Des mots du développeur dans les écrans de Kevin
La feuille Affichage dit « **Vue complète — L'ancienne scène : tout l'arbre, zoom, plan, paysage** » et un titre « **L'ANCIENNE SCÈNE** ». Kevin n'a aucune idée de ce qu'est « la scène ». Même chose pour « Lignée » (mot rare) et la bannière « connexion au domaine requise ».
*Proposition :* des mots de tous les jours : « Tout l'arbre », « Liste de la famille », « Par générations ».

### 4. Les photos de Kevin sont cachées dans « Réglages »
L'**Album** (toutes les photos et tous les documents) se trouve à **3 touches** : Plus → Réglages → Album. Il n'est pas dans la phrase de description de Réglages (« Actes, blasons, corbeille, aide, sauvegarde, voix »). C'est ce que Kevin utilise le plus en ce moment et ce qu'il vient de demander (v3.296).
Aussi : Actes et Corbeille y sont rangés avec les réglages techniques.
*Proposition :* barre du bas **Famille · Arbre · Personnes · Photos · Plus**. « Plus » garde À valider, À compléter, Actes, Corbeille ; « Réglages » ne garde que ce qui se règle.

### 5. La barre du bas change d'un écran à l'autre
Mesuré : **5 boutons** sur Famille, Personnes, Plus ; **3 boutons seulement** dans l'écran Arbre (« Arbre » et « Vues » disparaissent). Les boutons se déplacent sous le pouce, et dans l'Arbre le bouton « Vues » n'existe plus : il faut penser à « Affichage » en haut à droite.
*Proposition :* **une barre fixe**, le même ordre partout, l'écran courant surligné.

### 6. Le même toucher fait trois choses différentes
- Écran **Famille** : toucher une carte = **recentrer** sur cette personne ; ouvrir la fiche = petit bouton **📂** (5 fois la même icône sans mot).
- Écrans **Arbre** et **Personnes** : toucher une personne = **ouvre la fiche**.
- Mode « loupe » / « liens » : toucher = autre chose encore.
*Proposition :* toucher une personne **ouvre toujours sa fiche** ; « Voir sa famille » devient un bouton **avec des mots** dans la fiche. Si 📂 reste, lui mettre le mot « Fiche ».

### 7. « Ajouter une personne » ouvre un formulaire de 20 champs
Mesuré : feuille de **1 716 px (2,6 écrans)**, **20 champs**, un seul « Enregistrer » tout en bas. Prénom, Nom, Nom de jeune fille, Sexe, Vivant, Naissance (date, lieu), Décès (date, lieu), Baptême (date, lieu), parrains, photos, infos… La date de naissance est tronquée dans la case (« 20.08.2007 · 20/08/2… »).
*Proposition :* **trois champs d'abord** (Prénom, Nom, Sexe) avec « Enregistrer » visible, puis « Ajouter des détails » (naissance, décès…) qui s'ouvre au besoin. Le reste se complète dans la fiche.

### 8. La bannière de synchro est énorme ; la pastille de version passe sur les cartes de l'Arbre
**Correction du 25.12 (relu et remesuré, la première version de ce point était trop dure)** : en bas des listes (Famille, Personnes) la dernière ligne finit **12 px au-dessus** du bouton ＋ et il n'y a **qu'une seule** pastille de version : la marge de la v3.231 fait son travail, rien n'est caché. Je retire « deux pastilles superposées » (c'était une image de transition dans ma capture).
Ce qui reste vrai :
- La bannière orange « Pas de synchro avec la famille » occupe **190 px sur 664, soit 29 % de l'écran, sur tous les écrans**, avec un texte technique (« connexion au domaine requise… »).
- Dans l'**écran Arbre**, la pastille « v3.296 » flotte **sur le texte d'une carte** (dessin qu'on fait glisser : c'est normal pour un flottant, mais le texte du nom est caché).
*Proposition :* bannière réduite à une ligne (« Pas de réseau — tes changements sont gardés ») avec « Réessayer » ; dans l'Arbre, pastille rangée dans Réglages › À propos (elle reste cliquable pour forcer la mise à jour là-bas).
(Le robot d'affichage dit 0 chevauchement sur l'écran de départ : à re-mesurer en vrai Safari.)

### 9. Les longues pages n'ont ni raccourci ni tri par utilité
- **À compléter** : mesuré **13,2 écrans** pour 46 fiches (le code coupe à 60 cartes, soit environ 8 400 px). Sur la vraie base ce sera au moins aussi long.
- **Personnes** : 6,6 écrans pour 46 ; au prorata, **plus de 100 écrans** pour 914 personnes. Je n'ai pas vu d'index alphabétique.
- **Histoire** : 9,6 écrans.
*Proposition :* À compléter = **les 5 fiches les plus utiles d'abord** + « Voir la suite » ; Personnes = **lettres A–Z sur le bord** ; Histoire = repliée par chapitre.

### 10. Les réglages de confort sont au fond d'une longue page
**Réglages** a **15 sections sur 1 478 px**. La taille du texte (100 / 110 / 125 %), le thème clair-sombre et le mode simple-avancé sont dans « 🎨 Affichage », à **1 287 px, soit 87 % du défilement**, juste avant « À propos ». Et le mot « Affichage » est employé **pour deux choses différentes** : le bouton en haut à droite de l'Arbre (les vues) et la section des Réglages (texte, thème).
*Proposition :* renommer le bouton de l'Arbre « Vues » (le mot de l'infobulle) ; mettre « Taille du texte » en haut de Réglages ; ranger les sections d'administration (Domaine, Sécurité, Recherches automatiques, Infos privées, Lecture seule) dans un seul bloc « Pour l'administrateur » replié.

## Ce qu'on peut retirer ou regrouper sans rien perdre

| Aujourd'hui | Après |
|---|---|
| « Ma famille » ×3 | ×1 |
| 4 commandes pour choisir une famille | 1 « Quelle famille ? » |
| Lignée / En liste / Plan / Paysage / Vue complète | Liste · Arbre (+ « Autres façons ») |
| Barre du bas à 5 puis 3 boutons | 5 boutons fixes |
| Album à 3 touches | Album dans la barre, 1 touche |
| Formulaire à 20 champs | 3 champs puis « détails » |
| 15 sections dans Réglages | 5 + un bloc « administrateur » replié |

## À faire côté mesure (pas côté arbre)

1. Quand arbre-cloud annonce un correctif, relancer `node audit/arbre-interface/mesure-ecrans.cjs` (famille fictive, avant/après) et le robot `verif-affichage-domaine` en `apps=arbre`.
2. Refaire les points 1 et 8 en **vrai Safari** (le robot public utilise WebKit) avant de conclure sur les chevauchements.

## Reproduire

```
node audit/arbre-interface/serveur-local.cjs &
cd /tmp && node /chemin/vers/audit/arbre-interface/mesure-ecrans.cjs
```
Les fichiers `famille-fictive.cjs` (46 personnes inventées), `serveur-local.cjs` (sert l'arbre, simule le domaine hors ligne) et `mesure-ecrans.cjs` sont dans ce dossier. Aucun secret, aucune donnée réelle.

## Suites données (25.12, après lecture du code et des décisions par arbre-cloud, pont 6256 et 6257)

Un audit fait de l'extérieur ne voit pas les choix de Kevin déjà verrouillés. Ce que le propriétaire a mesuré et tranché :

| Point | Sort | Pourquoi |
|---|---|---|
| 3 mots du développeur · 6 mot « Fiche » · 9 À compléter par 5 | **Fait** (v3.297, PR 6145) | petits changements, garde `verify-audit-lot1` |
| Album trié par famille + recherche (demande de Kevin) | **Fait** (v3.298, PR 6148) | garde `verify-album-tri-recherche` |
| 4 Album plus près | **Fait autrement** (arbre-cloud, PR 6151) | un 5ᵉ onglet « Photos » écarté : à 375 px six onglets font 56 px et « Personnes » est coupé ; l'Album prend la place d'« Histoire » dans « Plus » (2 touches au lieu de 3) |
| 5 barre du bas fixe | **Écarté** | les 3 boutons de l'écran Arbre sur téléphone sont la maquette de la vue simple **validée par Kevin le 23.12** (commentaire du code, `tests/arbre-vue-a-mobile.test.mjs`, dans `test:ci`) |
| 7 formulaire en 3 champs | **À faire avec précaution** (arbre-cloud) | un champ absent du DOM écrit une donnée ‹employé› : il faut garder les 20 champs dans le DOM et masquer en CSS, sinon « Enregistrer » viderait les fiches |
| 1 ouverture centrée · 2 commandes en double · 10 « Vues » | **À soumettre à Kevin** | touchent des mots validés le 17.12 (`verify-vocabulaire`) et un écran dont les cartes sont verrouillées (≥ 120×44 px, ≥ 20 cartes) |
| 8 bannière de synchro | ouvert | à traiter par arbre-cloud |

Leçon de méthode (arbre-cloud, pont 6257) : un audit se lit avec la carte du code et des règles à côté ; un garde qui rougit quand on « corrige » est souvent le gardien d'une décision de Kevin.

