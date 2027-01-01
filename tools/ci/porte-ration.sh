#!/bin/bash
# PORTE DE RATION des gros robots du coffre (Kevin 15.10.2026 : « Économise le forfait action. Au maximum, trouve des solutions pour ne
# jamais plus être bloqué »). Premier pas d'un gros robot : lire ce qui est DÉJÀ consommé aujourd'hui (jour UTC) et refuser de démarrer si
# la ration restante ne couvre pas le coût du robot (un robot de 27 min ne démarre pas quand il n'en reste que 10 : il aurait fait
# basculer le dépôt dans le « quota épuisé » qui bloque TOUS les autres, comme le 12.10).
#   usage : bash tools/ci/porte-ration.sh <minutes que ce robot coûte>
# Fail-OUVERT : si la ration ne peut pas être lue (API muette), on laisse partir — la porte ne doit jamais bloquer à tort.
# Contournement explicite : l'entrée « forcer_ration » du robot (à n'utiliser qu'avec l'accord de Kevin).
set -uo pipefail
besoin="${1:-10}"
jour=$(date -u +%F)
dest="${RATION_JSON:-/tmp/ration-runs.json}"
# 1.01.2027 : `--paginate` parce qu'une page plafonne à 100 runs et qu'il y en avait 106 ce jour-là — les six
# derniers n'étaient comptés nulle part, une SOUS-estimation. Avec `--jq '.workflow_runs[]'` la sortie est un
# run par ligne (NDJSON), que `lireRuns` sait lire au même titre que l'objet d'une page.
if ! gh api --paginate "repos/${GITHUB_REPOSITORY}/actions/runs?created=%3E%3D${jour}&per_page=100" \
     --jq '.workflow_runs[]' > "$dest" 2>/tmp/ration-err.txt; then
  echo "::warning title=Porte de ration::la ration du jour n'a pas pu être lue ($(head -c 120 /tmp/ration-err.txt)) — on laisse partir (fail-ouvert)."
  exit 0
fi
# LA PORTE DOIT COMPTER LA VRAIE FACTURE, PAS UN PLAFOND (1.01.2027, leçon 1213 appliquée à l'APPELANT).
# Mesuré ce soir-là : la porte appelait l'outil SANS --jobs, donc elle comptait les 77 runs du Lenovo comme
# facturés — « 115 min sur 60, ration MANGÉE » quand la facture réelle du jour était de 10 min — et elle
# refusait TOUS les robots du coffre (run 53193421410, sortie 3), précisément les jours où l'on n'a rien
# dépensé parce que la machine de Kevin a tout porté. La leçon 1213 avait corrigé l'outil le 26.12 et laissé
# son appelant principal avec l'ancienne mesure.
# On demande donc la FACTURE de chaque run TERMINÉ (`billable` vide = machine à nous), en parallèle : mesuré
# 3,9 s pour 100 runs, contre 40 s par --jobs en série. Un run non terminé n'est pas interrogé : sa facture
# n'est pas encore écrite, et le compter gratuit serait une SOUS-estimation (il reste donc dans la ration).
# Fail-OUVERT conservé dans l'autre sens : si la facture ne peut pas être lue, on retombe sur le compte
# prudent d'avant (tout facturé) — jamais sur « tout gratuit ».
tim="${RATION_TIMING:-/tmp/ration-timing.ndjson}"
: > "$tim"
if command -v jq >/dev/null 2>&1; then
  jq -r 'if type=="object" and has("workflow_runs") then .workflow_runs[] else . end | select(.status=="completed") | .id' "$dest" 2>/dev/null \
    | xargs -r -P 8 -I{} gh api "repos/${GITHUB_REPOSITORY}/actions/runs/{}/timing" \
        --jq '{id:{}, billable:(.billable|keys)}' >> "$tim" 2>/dev/null || true
fi
if [[ -s "$tim" ]]; then
  node tools/ci/ration-actions.mjs --runs "$dest" --timing "$tim" --besoin "$besoin"
else
  echo "::warning title=Porte de ration::la facture par run n'a pas pu être lue — on retombe sur le compte prudent (tout facturé)."
  node tools/ci/ration-actions.mjs --runs "$dest" --besoin "$besoin"
fi
code=$?
if [ "$code" -ne 0 ]; then
  echo "::error title=Ration du jour insuffisante::ce robot coûte ~${besoin} min et la ration du jour ne les couvre pas. Il ne démarre pas. Relance-le demain (jour UTC), lance-le en LOCAL, ou coche « forcer_ration » avec l'accord de Kevin."
fi
exit "$code"
