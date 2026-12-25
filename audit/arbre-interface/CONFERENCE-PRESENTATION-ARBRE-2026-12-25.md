# Conférence d'experts : comment présenter l'arbre, les branches et les familles (25.12.2026)

Demandé par Kevin : « Fais-toi aider par d'autres IA indépendantes… plusieurs pages, une par famille, plusieurs arbres ? Au plus clair, au plus simple, au plus joli, au plus tendance. Va plus loin. »

## Comment la conférence s'est tenue

- **4 experts indépendants** (4 agents qui ne se voient pas entre eux, chacun avec ses recherches sur Internet) : designer UX mobile pour non-techniciens · généalogiste / analyste produit · architecte de l'information (visualisation de grands arbres) · designer « tendances 2026 » doublé d'un avocat du diable.
- **2 IA gratuites du domaine** sur le même énoncé (une troisième a refusé : quota atteint). Leur avis sert de contre-épreuve : l'une propose de retirer « À valider », ce qui est faux (c'est la fonction que la famille utilise), je l'écarte.
- L'énoncé ne contenait **aucun nom de personne** : seulement la structure (≈ 900 personnes, ≈ 10 générations, familles reliées par mariage, iPhone, utilisateur non technicien) et les mesures de l'audit.
- Limite dite par chaque expert : aucune source ne prouve qu'un choix marche pour des seniors français ; Geni, Famberry et la version mobile d'Ancestry n'ont pas pu être vus. À trancher par un essai réel (voir « Essai »).

## Ce sur quoi les 4 experts sont d'accord (c'est le cœur)

| # | Constat commun | Pourquoi |
|---|---|---|
| 1 | **UN SEUL arbre, jamais plusieurs.** Une « page par famille » n'est qu'un **filtre** du même arbre. | Des familles reliées par mariage dupliquent les personnes dans des arbres séparés ; on cherche « Jeanne » au mauvais endroit, on la croit absente, on la recrée. |
| 2 | **On ouvre sur UNE personne (« Moi ») et ses proches, jamais sur le dessin entier.** | Mesuré : 4 personnes entières sur 46 à l'ouverture. FamilySearch, MobileFamilyTree, Ancestry, MyHeritage, Gramps partent tous d'une « personne d'accueil » avec un bouton « Moi ». |
| 3 | **Barre du bas FIXE**, mêmes boutons partout, l'écran courant surligné. | Aujourd'hui 5 boutons puis 3. |
| 4 | **Toucher une carte = recentrer ; ouvrir la fiche = un bouton avec un mot.** | Aujourd'hui le même toucher fait trois choses. L'article de G. Malik décrit exactement cette séparation (« inspecter avant de voyager »). |
| 5 | **Une couleur par famille, mais le nom toujours écrit.** | MyHeritage colore par côté, Gramps par nom de famille ; la couleur seule ne se lit pas (daltonisme, vue qui baisse). 5 ou 6 familles au plus. |
| 6 | **2 façons de voir seulement** (« Autour de moi » et « Liste par générations »). Plan / Paysage / éventail rangés dans « Autres présentations ». | Les outils en offrent 4 à 6 pour des généalogistes : trop pour Kevin. |
| 7 | **Les mariages entre familles : un jeton, jamais un trait.** Le conjoint est dessiné une fois, dans sa famille de naissance ; dans l'autre famille il apparaît comme un petit jeton coloré qu'on touche pour y aller. | L'étude de Toronto (dual trees) montre que le même couple dessiné à deux endroits crée des cycles et du fouillis. |
| 8 | **Toujours un moyen de revenir** : fil d'Ariane (« Moi › Côté maman › Durand › Marie ») + bouton « Revenir à moi ». | Ne jamais se perdre. |
| 9 | **« Comment suis-je lié à… ? » en une ligne** (Gramps, WikiTree). | Meilleur outil anti-perte, marche même avec des familles croisées. |
| 10 | **Le dessin zoomable à pincer n'est plus l'écran d'accueil** (il reste, en « Tout l'arbre », pour qui le veut). | Cibles sous 44 px au dézoom ; geste difficile pour un senior. |

## Mots simples proposés (les 4 experts convergent)

- **Famille** = un nom de famille (« les Durand »). **Côté** = papa / maman. **Branche** : à réserver, ou à supprimer (deux sens = confusion).
- **D'origine / par mariage** plutôt que « de naissance / d'alliance ».
- **Parents · Grands-parents · Arrière-grands-parents** plutôt que « Génération 3 ».
- **Vue** : « Autour de moi » · « Liste » · (« Tout l'arbre » pour avancés).
- Fin de « l'ancienne scène » : fait dans le lot 1 (v3.297).

## Règle de tri (une seule phrase à afficher)

1. Chacun appartient à **la famille de ses parents** (famille d'origine). 2. **Côté papa à gauche, côté maman à droite.** 3. Le conjoint reste dans **sa** famille et porte un jeton dans l'autre : jamais deux fois dessiné. 4. Dans un groupe : par année de naissance, puis par nom.

## Les 3 propositions pour Kevin

### A. « Moi au centre + portes de familles » — **recommandée** (4 experts sur 4 la retiennent, avec des variantes)
Ouverture = **Famille** : toi au centre, tes parents au-dessus, ton conjoint à côté, tes enfants en dessous (5 à 9 personnes, grosses lignes lisibles, pas de zoom). En haut, une rangée de **pastilles de familles** colorées avec leur nombre (Toutes · Durand · Martin · …) : un toucher filtre tout l'écran. Les familles s'ouvrent aussi en grandes tuiles depuis « Familles ».
```
┌───────────────────────┐
│ 🔍 Chercher un nom…   │
│ ● Toutes ● Durand ● Martin ●…   ← pastilles (filtre)
│ Moi › Côté maman › Marie       ← fil d'Ariane
│  [Père]  ─  [Mère]            │
│  ╔═══════════════════╗        │
│  ║  MOI  + conjoint  ║  [Fiche]
│  ╚═══════════════════╝        │
│  Enfants : [A] [B] [C]        │
│  Comment suis-je lié à… ?      │
├───────────────────────┤
│ Famille│Arbre│Personnes│Photos│Plus │  ← fixe
└───────────────────────┘
```
Barre fixe à 5 boutons : **Famille · Arbre · Personnes · Photos · Plus** (Plus = À valider, À compléter, Actes, Corbeille, Réglages).

### B. « Album de familles » (A avec une autre porte d'entrée)
Ouverture = **mur de grandes tuiles** (une par famille : photo de couverture, nom, « 143 personnes », période). Toucher une tuile entre dans la famille (lignée en liste, côté papa / maman). Plus joli et plus « album », mais un clic de plus pour arriver à soi ; à réserver si Kevin préfère voir « ses familles » d'abord.

### C. « Générations en étages » (pour le plaisir de lire le temps)
Étages pliables : Arrière-grands-parents / Grands-parents / Parents / **Moi**, avec un filtre « Tous · Papa · Maman ». Très lisible, mais ne montre pas les cousins ni les alliances aussi bien : bon **second écran** (c'est déjà la « Lignée »), pas l'accueil.

**Écartées** : « une page par famille » (doublons, personne à deux endroits) · « plusieurs arbres » (idem) · « éventail » à l'accueil (illisible à 390 px au-delà de 4 générations) · « carte du monde » (joli mais ne répond à aucune question).

## Objections de l'avocat du diable, à garder en tête

- **Un filtre actif se fait oublier** : « il manque mon oncle » alors qu'il est masqué → le filtre actif doit être **écrit en haut** (« Famille : Durand ») et toujours défaisable d'un toucher (« Toutes »).
- **Les gestes seuls sont des pièges** : chaque geste (balayage) a son bouton équivalent.
- **Texte qui suit la taille choisie** (Dynamic Type) : les cartes s'agrandissent, rien n'est tronqué.
- **Mode sombre facultatif** (pas exclusif) ; animations ≤ 250 ms.

## Sources lues (par les experts)

- Gagan Malik, « Family Trees Grow Wide, Not Tall » (sablier / pedigree / éventail ; focus ; couple = une unité ; inspecter avant de voyager) — https://www.gaganmalik.io/en/newsroom/family-trees-grow-wide-not-tall
- McGuffin & Balakrishnan, visualisation de généalogies (sablier, dual trees, repli de sous-arbres) — https://www.dgp.toronto.edu/~mjmcguff/research/genealogyVis/genealogyVis.pdf et https://www.dgp.toronto.edu/~ravin/papers/infovis2005_geneology.pdf
- Draper & Riesenfeld, fan charts (BYU Family History Technology Workshop) — https://fhtw.byu.edu/archive/2008/
- FamilySearch : vues, éventail, « mettre cette personne au centre » — https://www.familysearch.org/en/blog/family-tree-views · https://articles.familysearch.org/hc/en-us/articles/40935414044827-How-do-I-use-the-Fan-Chart-view-in-Family-Tree · https://articles.familysearch.org/hc/en-us/articles/41618272689051-What-are-the-different-pedigree-views-in-Family-Tree
- MyHeritage, Fan view (bordures par côté, mode couleur) — https://magazine.myheritage.com/myheritage-news/introducing-fan-view-for-family-trees/
- Gramps Web (personne d'accueil, couleur par nom, « connexion à une autre personne ») — https://www.grampsweb.org/user-guide/tree/
- Geneanet, « branches patronymiques » — https://www.geneanet.org/aide/bien-travailler-arbre-outils-de-travail ; WikiTree Relationship Finder — https://www.wikitree.com/wiki/Help:Relationship_Finder
- MobileFamilyTree (sablier centré) — https://www.syniumsoftware.com/mobilefamilytree/manual/moft10/Charts
- Cockburn et al., revue Overview+Detail / Zoom / Focus+Context — https://worrydream.com/refs/Cockburn_2007_-_A_Review_of_Overview+Detail,_Zooming,_and_Focus+Context_Interfaces.pdf
- Apple HIG accessibilité (cibles 44×44, Dynamic Type) — https://developer.apple.com/design/human-interface-guidelines/accessibility ; NN/g divulgation progressive — https://www.nngroup.com/articles/progressive-disclosure/ ; contenu secondaire sur mobile — https://www.nngroup.com/articles/defer-secondary-content-for-mobile/

## Plan de réalisation (si Kevin dit oui à A)

- **Lot 1 (fait, v3.297)** : À compléter par 5, 📂 « Fiche », fin de « l'ancienne scène ».
- **Lot 2** : barre du bas fixe à 5 boutons (Famille · Arbre · Personnes · Photos · Plus) ; Album dans la barre ; « Ma famille » en un seul exemplaire ; un seul sélecteur de famille (pastilles).
- **Lot 3** : l'Arbre s'ouvre **centré sur Moi, 2 générations autour**, noms lisibles ; toucher = recentrer, bouton « Fiche » avec le mot ; fil d'Ariane + « Revenir à moi ».
- **Lot 4** : jetons d'alliance ; « Comment suis-je lié à… ? » ; formulaire « Ajouter » en 3 champs puis « détails » ; bannière de synchro sur une ligne.
- Chaque lot : test discriminant (rouge sur l'ancienne version) **et** avant/après avec `audit/arbre-interface/mesure-ecrans.cjs`. L'arbre étant le terrain d'`arbre-cloud` (et des 116 gardes existants), chaque lot passe par une PR, après son accord.

## Essai à faire avec de vrais utilisateurs (3 ou 4 personnes, 5 minutes)
Tâche : « retrouve la grand-mère de ta mère » et « ajoute un petit-enfant ». On mesure le temps et les erreurs, A contre l'écran actuel. C'est ce qui tranchera entre A et B.

## Décision de Kevin et contraintes à respecter (25.12, soir)

- **Kevin a dit « Essaie A »** (Moi au centre + pastilles de familles).
- **Contraintes déjà décidées par Kevin, à ne pas défaire** (relevées par arbre-cloud, pont 6256) : la vue simple sur téléphone a **3 boutons en bas** (maquette validée le 23.12, test `arbre-vue-a-mobile` dans `test:ci`) ; les mots validés le 17.12 (`verify-vocabulaire`) ; les cartes de l'écran Famille ≥ 120×44 px et ≥ 20 cartes ; un 5ᵉ onglet « Photos » ne tient pas à 375 px (« Personnes » coupé) — l'Album est donc dans « Plus ».
- Conséquence pour A : la barre du bas « Famille · Arbre · Personnes · Photos · Plus » devient « **barre actuelle + Album dans Plus** » ; les pastilles de familles, l'ouverture centrée sur Moi, le fil d'Ariane et les jetons d'alliance restent à faire, chacun soumis à Kevin quand il change un mot ou une maquette qu'il a validés.

