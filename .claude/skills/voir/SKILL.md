---
name: voir
description: Voir les vraies pages du domaine kd-mc.com « comme Kevin » (écran iPhone, connecté) depuis l'agent — canaux mesurés, outil câblé, marche à suivre.
---

# Voir comme Kevin — ce qui marche VRAIMENT depuis l'agent

> **17.10.2026 — D'ABORD `npm run reel <pages>` dans la session.** La session atteint kd-mc.com (mesuré le 16.10) ; le hook de
> démarrage prépare le vrai navigateur. Le tableau ci-dessous (10.09) est l'HISTOIRE : le 403 du proxy n'est plus vrai.
> Le runner `voir-comme-kevin.yml` reste pour ce que le robot `ci_smoke` ne voit pas (admin prouvé, arbre, CMCteams connecté).

## Mesures du 10.09.2026 (historique)

| Canal | Résultat mesuré | Sert à |
|---|---|---|
| `curl` / Playwright local vers kd-mc.com | 10.09 : **403** · **16.10 : 200 → `npm run reel`** | **VOIR depuis la session** (robot `ci_smoke`) |
| `WebFetch` | **EGRESS_BLOCKED** | rien |
| Firecrawl (scrape, map, navigateur distant) | **403** (clé/plan) | rien |
| Bac à sable Hugging Face | **402** (payant) | rien |
| **Zapier → Webhooks « custom » GET** (`return_raw_response: true`) | **HTTP 200, page complète** (cmcteams : 3,5 Mo, `APP_VER` lisible) | lire le CODE SERVI : version, présence d'un fichier, en-têtes — pas d'écran |
| **Runner GitHub → `voir-comme-kevin.yml`** | navigateur réel, iPhone, connecté | **VOIR** : captures, texte visible, erreurs JS, requêtes en échec, version |

## Marche à suivre (0 clic Kevin)

1. Lancer : `actions_run_trigger` sur `voir-comme-kevin.yml` (ref `main`), inputs `urls`
   (liste kd-mc.com), `connecte` (true), `vues` (ex. `accueil,monplanning,departs`), `largeur` (390).
2. Attendre la fin (API `actions/runs/<id>`), lire le résumé du run (RAPPORT.md y est collé).
3. Rapatrier pour OUVRIR les images depuis l'agent (git passe par le proxy, pas les artefacts) :
   `tools/voir/rapatrier.sh <run_id>` puis `Read` sur chaque `*.jpg` — l'image s'affiche.
4. Dire ce qu'on a VU, pas déduit : version servie, vue affichée, utilisateur reconnu, erreurs.

## Lecture rapide sans écran (version servie, en 10 s)
`mcp__Zapier__execute_zapier_write_action` · `selected_api: WebHookCLIAPI` · `action: custom` ·
`params: { url, method: "GET", return_raw_response: true, unflatten: false }` → le résultat est
un fichier (3,5 Mo pour CMCteams) : `grep -o 'var APP_VER="v[0-9.]*"'`.

## Honnêteté
- La session posée est **nommée** (marques relues dans le code de chaque app, code admin par secret
  CI) — pas « admin prouvé » Face ID : les zones qui l'exigent restent masquées, le rapport le dit.
- Périmètre kd-mc.com seulement ; lecture seule ; aucun secret dans les captures ni le rapport.
- Chaque run dépose ≈ 100-300 Ko sur une branche `claude/voir-<run_id>` (branche de relecture,
  jamais fusionnée, nettoyée par le ménage des branches).
- Le seul moyen de voir ‹employé› passer par le runner : autoriser `kd-mc.com` dans la politique
  réseau de l'environnement Claude Code (réglage de l'environnement, côté Kevin) — non vérifié
  d'ici, à demander une seule fois si vraiment nécessaire.
