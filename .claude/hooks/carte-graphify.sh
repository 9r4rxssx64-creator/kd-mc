#!/bin/bash
# SessionStart — CARTE DU CODE (Graphify, gratuit, local, sans réseau à l'analyse).
#
# Kevin 13.12.2026 : « branche les réglages de sessions optimisés ». Le dépôt pèse 9 322 fichiers ;
# lire des fichiers entiers pour savoir « qui appelle X » remplit le contexte. La carte répond en ~5 Ko
# (mesuré : 4,7 Ko contre 750 Ko de sources pour la même question).
# Ce hook ne bloque JAMAIS : la carte se construit en ARRIÈRE-PLAN (≈2 min, pic 814 Mo), seulement
# si elle manque ou a plus de 24 h, et s'il reste au moins 2 Go de mémoire libre.
# Il n'écrit qu'UNE ligne dans la session, et seulement quand la carte est prête.
set -uo pipefail
ROOT="${CLAUDE_PROJECT_DIR:-/home/user/cmcteams}"
CACHE="${KDMC_CARTE_DIR:-$HOME/.cache/kdmc-carte}"
GRAPHE="$CACHE/copie/graphify-out/graph.json"
VERROU="$CACHE/construction.verrou"
mkdir -p "$CACHE" 2>/dev/null || exit 0

PRET=0
[[ -s "$GRAPHE" ]] && PRET=1
PERIME=1
if [[ $PRET -eq 1 ]] && [[ -z "$(find "$GRAPHE" -mmin +1440 2>/dev/null)" ]]; then PERIME=0; fi

if [[ $PERIME -eq 1 ]]; then
  # verrou périmé après 30 min (construction morte)
  if [[ -e "$VERROU" ]] && [[ -n "$(find "$VERROU" -mmin +30 2>/dev/null)" ]]; then rm -f "$VERROU"; fi
  LIBRE_MO=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)
  if [[ ! -e "$VERROU" ]] && [[ "${LIBRE_MO:-0}" -ge 2048 ]] && [[ -x "$ROOT/tools/graphify/carte.sh" ]]; then
    : > "$VERROU"
    ( setsid nohup nice -n 15 bash -c "cd '$ROOT' && '$ROOT/tools/graphify/carte.sh' >'$CACHE/construction.log' 2>&1; rm -f '$VERROU'" >/dev/null 2>&1 & ) 2>/dev/null
  fi
fi

if [[ $PRET -eq 1 ]]; then
  echo "Carte du code prête (Graphify, locale) : pour « qui appelle X / où est X », lance d'abord tools/graphify/carte.sh query \"question\" [--budget 5000 si tronqué] au lieu de lire de gros fichiers. Vérifie la ligne citée avant d'écrire."
fi
exit 0
