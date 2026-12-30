#!/usr/bin/env bash
# REMONTER LE RAPPORT D'UN ROBOT SANS EN PERDRE LES TROIS QUARTS (30.12.2026, leçon 1285)
# ======================================================================================
# CE QUI A ÉTÉ MESURÉ. Le pas `audit_lignes` de `arbre-nuage.yml` émettait jusqu'à 70 lignes de
# verdict en annotations. Run 52828548655, lu le 30.12 à 20 h : **42 notices émises, 11 gardées**.
# GitHub n'en retient que DIX par pas et jette les suivantes SANS RIEN DIRE — et comme l'outil
# imprime le détail avant la synthèse, ce sont justement les lignes de verdict qui tombaient :
# la synthèse par marque, le compte des étiquettes, et le SECOND verdict (« toute personne nommée
# par une ligne fermée a sa fiche »), que je n'ai vu qu'en lisant le journal brut.
# C'est la leçon 1273 d'un cran plus loin : elle avait corrigé le FILTRE (des lignes calculées puis
# jetées par un motif trop étroit) ; ici le filtre est juste et c'est le PLAFOND qui mange le verdict.
#
# CE QUE FAIT CE SCRIPT :
#   1. le rapport ENTIER va dans le résumé du job (`$GITHUB_STEP_SUMMARY`), qui n'a pas ce plafond ;
#   2. les annotations prennent la SYNTHÈSE d'abord — une ligne de détail commence par deux espaces,
#      une ligne de verdict par son marqueur — pour que ce qui compte passe en premier ;
#   3. quand il reste des lignes, il le DIT, avec leur nombre, et renvoie au résumé du job. Un rapport
#      tronqué qui ne dit pas qu'il l'est se lit comme un rapport complet (leçon 1250).
#
# USAGE : bash tools/ci/rapport-robot.sh <fichier.log> <motif grep -E> [max] [motif prioritaire]
# Le défaut de 8 laisse deux places au pas appelant, dans les dix que GitHub garde : la ligne de
# dépassement que ce script émet, et la ligne « code de sortie » que le pas émet après.
# Le 4ᵉ argument dit ce qui est du VERDICT quand l'indentation ne suffit pas à le distinguer : le pas
# d'application, par exemple, imprime son résumé et son détail avec des emojis dans les deux cas.
# Sans lui, est verdict toute ligne qui ne commence pas par un blanc.
#
# CE QU'IL N'EST PAS : un filtre de confidentialité. Le motif reste la liste fermée du pas appelant,
# et ce qui passe ici est déjà fait de NOS phrases (règle : rien de l'extérieur ne s'imprime brut).
set -u

LOG="${1:?usage : rapport-robot.sh <fichier.log> <motif> [max]}"
MOTIF="${2:?usage : rapport-robot.sh <fichier.log> <motif> [max]}"
MAX="${3:-8}"
PRIORITE="${4:-}"

if [[ ! -f "$LOG" ]]; then
  echo "::notice::arbre ▸ aucun rapport à remonter : $(basename "$LOG") n'existe pas"
  exit 0
fi

# `|| true` ne doit couvrir QUE « aucune correspondance » (code 1). Un motif invalide sort en 2, et le
# masquer rendrait un rapport VIDE en silence — exactement ce que la leçon 1250 interdit. Le `--` protège
# un motif qui commencerait par un tiret : grep le prendrait pour une option (relecture gratuite, 30.12).
LIGNES="$(grep -E -- "$MOTIF" "$LOG")"
RC_GREP=$?
if [[ "$RC_GREP" -ge 2 ]]; then
  echo "::error::arbre ▸ le motif du rapport est refusé par grep : AUCUNE ligne n'a été remontée (le rapport n'est pas vide, il n'a pas été lu)"
  exit 2
fi
if [[ -z "$LIGNES" ]]; then
  echo "::notice::arbre ▸ le rapport ne porte aucune ligne de verdict (motif sans correspondance)"
  exit 0
fi

TOTAL="$(printf '%s\n' "$LIGNES" | wc -l | tr -d ' ')"

# 1. Le résumé du job prend tout, dans l'ordre d'origine.
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo "### Rapport du robot — $TOTAL ligne(s)"
    echo ''
    echo '```'
    printf '%s\n' "$LIGNES"
    echo '```'
  } >> "$GITHUB_STEP_SUMMARY"
fi

# 2. Les annotations : verdict d'abord, détail ensuite.
if [[ -n "$PRIORITE" ]]; then
  VERDICT="$(printf '%s\n' "$LIGNES" | grep -E -- "$PRIORITE")" || VERDICT=''
  DETAIL="$(printf '%s\n' "$LIGNES" | grep -vE -- "$PRIORITE")" || DETAIL=''
  if [[ -z "$VERDICT" ]] && [[ -z "$DETAIL" ]]; then
    echo "::error::arbre ▸ le motif de priorité est refusé par grep : le rapport n'a pas été trié"
    exit 2
  fi
else
  VERDICT="$(printf '%s\n' "$LIGNES" | grep -vE '^[[:space:]]' || true)"
  DETAIL="$(printf '%s\n' "$LIGNES" | grep -E '^[[:space:]]' || true)"
fi
{ [[ -n "$VERDICT" ]] && printf '%s\n' "$VERDICT"; [[ -n "$DETAIL" ]] && printf '%s\n' "$DETAIL"; } \
  | head -"$MAX" | while IFS= read -r L; do echo "::notice::arbre ▸ $L"; done

# 3. Ce qui n'a pas tenu se dit, au lieu de disparaître.
if [[ "$TOTAL" -gt "$MAX" ]]; then
  RESTE=$((TOTAL - MAX))
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    echo "::notice::arbre ▸ … et $RESTE ligne(s) de plus : le rapport ENTIER est dans le résumé du job (GitHub ne garde que dix annotations par pas)"
  else
    echo "::notice::arbre ▸ … et $RESTE ligne(s) de plus, non affichée(s) ici"
  fi
fi
