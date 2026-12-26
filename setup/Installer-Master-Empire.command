#!/bin/bash
# ==============================================================================
# Master Empire — Installeur macOS (double-clic)
# ==============================================================================
# Ce fichier .command peut être double-cliqué dans le Finder pour lancer
# l'installation de Master Empire sur macOS.
# ==============================================================================

# Se placer dans le dossier du script
cd "$(dirname "$0")"

# Lancer le script d'installation principal
bash "./install-mac.sh"

# Garder la fenêtre ouverte en cas d'erreur
if [ $? -ne 0 ]; then
  echo ""
  echo "Une erreur est survenue. Appuyez sur Entrée pour fermer."
  read -r
fi