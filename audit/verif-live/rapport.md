# Vérif ‹employé› — page Départs + CMCteams (2026-09-27 20:32 UTC)

> Contrôle exécuté par la CI (réseau ouvert) sur le VRAI domaine, puis écrit ici pour être
> relu depuis la session (le domaine est injoignable depuis l'agent). Lecture seule.

**Version attendue (dépôt) : v1.59**

## 1. Ce que le domaine sert vraiment
- ✅ version.txt lisible en ligne — « v1.59 » via domaine (cmcteams.kd-mc.com)
- ✅ page Départs lisible en ligne — via domaine (cmcteams.kd-mc.com)
- ✅ la version publiée est bien celle du dépôt (v1.59) — en ligne : v1.59
- ✅ les trois numéros de version concordent (badge, APP_VER, version.txt) — badge=v1.59 · APP_VER=v1.59 · fichier=v1.59
- ✅ application CMCteams lisible en ligne — via domaine (cmcteams.kd-mc.com)

## 2. Le correctif « mon équipe / mon miroir » est-il en ligne ?
- ✅ v1.39 : la page retrouve mon équipe par MON NOM (repère stable)
- ✅ v1.37/38 : report d'équipe quand le nom est inconnu (session anonyme)
- ✅ aucune empreinte du code admin dans la page servie (règle absolue)
- ✅ le code admin est vérifié par le domaine, pas dans la page

## 3. Dans un vrai navigateur, sur le vrai domaine
- ✅ la page affiche bien le badge v1.59 — affiché : v1.59
- ✅ ouvre sur Septembre 2026 — « Septembre 2026 — BJ Éq.3 (16/22) »
- ✅ Kevin figure bien dans le tableau affiché
- ✅ le miroir est affiché et daté du mois courant — « Septembre 2026 — BJ Éq.9 (16/3) » — BID=2026-09-3 · mois Firebase= · miroir=2026-09-9
- ℹ️ simulation du téléphone : tableau du mois passé mémorisé — « Août 2026 — BJ Éq.8 (19/4) »
- ✅ malgré le vieux tableau mémorisé → SON équipe du mois courant — « Septembre 2026 — BJ Éq.3 (16/22) » — BID=2026-09-3 · mois Firebase= · miroir=2026-09-9
- ✅ et SON miroir, le même que sur une session neuve — « Septembre 2026 — BJ Éq.9 (16/3) »
- ✅ aucune erreur JavaScript sur la page en ligne — aucune

## 4. CMCteams sur le vrai domaine : les séances de chaque personne (vraie base)
- ✅ la page CMCteams servie est la version du dépôt — en ligne : v9.926
- ✅ le correctif « personnes du seul PDF » est chargé par la page en ligne
- ✅ chaque inscrit (83) est retrouvé dans l'app APRÈS l'arrivée de la base en direct
- ✅ badges 🎓 aux jours exacts du PDF des séances pour chaque personne (83/83) — 140 badges vus
- ✅ les couleurs des cases ne changent pas avec un badge (comparé avec et sans séances)
- ✅ les 7 jours tiennent dans l'écran (390 px) pour chaque personne
- ✅ les 30 personnes du seul PDF (2026-9) ont leur planning malgré la base en direct
- ✅ aucune erreur JavaScript sur CMCteams en ligne — aucune
- ℹ️ lecture seule garantie — 324 requête(s) d'écriture coupée(s) par le contrôle

## ✅ Tout est conforme en ligne
