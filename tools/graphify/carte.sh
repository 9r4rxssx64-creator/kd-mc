#!/usr/bin/env bash
# Carte du code (Graphify, gratuit, 100 % local, sans modèle, sans réseau).
# Mesuré le 13.12.2026 sur le dépôt entier : 96 s, pic 814 Mo, 85 218 repères.
# Réponse tronquée (les repères passent avant les liens) : ajouter --budget 5000.
# Usage : tools/graphify/carte.sh            -> construit la carte dans $HOME/.cache/kdmc-carte
#         tools/graphify/carte.sh query "qui appelle workersAiRun"
# La carte n'entre JAMAIS dans le dépôt (121 Mo). Paquet officiel : graphifyy (deux « y »), version fixée.
set -euo pipefail
VERSION="0.9.129"
RACINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CACHE="${KDMC_CARTE_DIR:-$HOME/.cache/kdmc-carte}"
mkdir -p "$CACHE"
if [[ ! -x "$CACHE/venv/bin/graphify" ]]; then
  python3 -m venv "$CACHE/venv"
  "$CACHE/venv/bin/pip" install -q "graphifyy==$VERSION"
fi
G="$CACHE/venv/bin/graphify"
SANS_RESEAU=()
if command -v unshare >/dev/null 2>&1 && unshare -n true 2>/dev/null; then SANS_RESEAU=(unshare -n); fi
if [[ "${1:-}" == "query" ]]; then
  cd "$CACHE/copie" && exec "${SANS_RESEAU[@]}" "$G" query "${2:?question}" "${@:3}"
fi
rm -rf "$CACHE/copie" && mkdir -p "$CACHE/copie"
( cd "$RACINE" && tar --exclude=.git --exclude=node_modules --exclude=graphify-out -cf - . ) | tar -xf - -C "$CACHE/copie"
cd "$CACHE/copie" && "${SANS_RESEAU[@]}" "$G" update . | tail -3
echo "Carte prête : $CACHE/copie/graphify-out (interroger : tools/graphify/carte.sh query \"...\")"
