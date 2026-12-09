#!/usr/bin/env bash
# Preuve par l'émulateur officiel Firebase (voir tests/verify-anon-lock-emulateur.mjs). Aucun accès au vrai projet.
# Prérequis : Java, et `npm i firebase-tools @firebase/rules-unit-testing firebase` dans un dossier de travail (WORK, défaut /tmp/emu).
set -euo pipefail
RACINE="$(cd "$(dirname "$0")/../.." && pwd)"; WORK="${WORK:-/tmp/emu}"
mkdir -p "$WORK"
DUMP_RULES="$WORK/regles" node "$RACINE/tools/firebase/verify-anon-lock.cjs" >/dev/null
cp "$RACINE/tests/verify-anon-lock-emulateur.mjs" "$WORK/test.mjs"
cd "$WORK"
echo '{"database":{"rules":"regles-off.json"},"emulators":{"database":{"port":9000},"ui":{"enabled":false}}}' > firebase.json
REGLES_OFF="$WORK/regles-off.json" REGLES_ON="$WORK/regles-on.json" npx firebase emulators:exec --only database --project demo-anon "node test.mjs"
