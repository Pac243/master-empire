#!/bin/bash
# ==============================================================================
# Master Empire — Installation Automatique pour macOS
# ==============================================================================
# Ce script installe et configure Master Empire sur votre Mac.
# L'application fonctionne en local avec une base de données SQLite (hors ligne).
# ==============================================================================

set -e

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Détection automatique du dossier du projet (si exécuté depuis le projet)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo ""
echo "=============================================================================="
echo -e "${BLUE}  Master Empire — Installation pour macOS${NC}"
echo "=============================================================================="
echo ""

# Étape 1 : Vérifier que nous sommes dans le bon dossier
if [ ! -d "$PROJECT_DIR" ]; then
  echo -e "${RED}ERREUR : Le dossier du projet est introuvable :$NC"
  echo "  $PROJECT_DIR"
  exit 1
fi

cd "$PROJECT_DIR"
echo -e "${GREEN}✓${NC} Dossier du projet : $PROJECT_DIR"

# Étape 2 : Vérifier/installer Homebrew
if ! command -v brew &> /dev/null; then
  echo -e "${YELLOW}→${NC} Homebrew n'est pas installé. Installation en cours..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  echo -e "${GREEN}✓${NC} Homebrew installé."
else
  echo -e "${GREEN}✓${NC} Homebrew est déjà installé."
fi

# Étape 3 : Vérifier/installer Node.js
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}→${NC} Node.js n'est pas installé. Installation en cours (cela peut prendre quelques minutes)..."
  brew install node
  echo -e "${GREEN}✓${NC} Node.js installé."
else
  NODE_VERSION=$(node --version)
  echo -e "${GREEN}✓${NC} Node.js est déjà installé ($NODE_VERSION)."
fi

# Étape 4 : Vérifier npm
if ! command -v npm &> /dev/null; then
  echo -e "${RED}ERREUR : npm n'est pas trouvé après l'installation de Node.js.${NC}"
  exit 1
fi
echo -e "${GREEN}✓${NC} npm est disponible."

# Étape 5 : Installer les dépendances npm
echo ""
echo -e "${BLUE}→${NC} Installation des dépendances npm (cela peut prendre quelques minutes)..."
npm install
echo -e "${GREEN}✓${NC} Dépendances installées."

# Étape 6 : Créer le fichier .env s'il n'existe pas
if [ ! -f ".env" ]; then
  echo -e "${YELLOW}→${NC} Création du fichier .env à partir de .env.example..."
  if [ -f ".env.example" ]; then
    cp .env.example .env
    echo -e "${GREEN}✓${NC} Fichier .env créé à partir du modèle."
  else
    echo -e "${YELLOW}!${NC} Fichier .env.example introuvable, création d'un .env basique..."
    cat > .env <<'EOF'
# API
PORT=3000
SESSION_SECRET=masterempire-change-this-secret
ADMIN_PASSWORD_HASH=$2b$12$remplacer.par.un.vrai.hash

# Base de données locale SQLite
DATABASE_URL=./data/master-empire.db

# Frontend (optionnel)
VITE_WHATSAPP_NUMBER=243995014865
VITE_WEBSITE_URL=http://localhost:3000

# Notifications WhatsApp Business Cloud API
WHATSAPP_ACCESS_TOKEN=remplacer.par.le.token.meta
WHATSAPP_PHONE_NUMBER_ID=remplacer.par.l.identifiant.du.numero
WHATSAPP_ADMIN_PHONE=243995014865
WHATSAPP_TEMPLATE_NAME=registration_notification
WHATSAPP_TEMPLATE_LANGUAGE=fr
WHATSAPP_API_VERSION=v22.0

# Production
NODE_ENV=development
EOF
    echo -e "${GREEN}✓${NC} Fichier .env créé avec valeurs par défaut."
  fi
else
  echo -e "${GREEN}✓${NC} Fichier .env existe déjà."
fi

# Étape 7 : Vérifier la base de données et exécuter les migrations si nécessaire
echo ""
echo -e "${BLUE}→${NC} Vérification de la base de données..."
if [ ! -d "data" ]; then
  mkdir -p data
fi
if [ ! -f "data/master-empire.db" ]; then
  echo -e "${YELLOW}→${NC} Initialisation de la base de données SQLite..."
  if command -v sqlite3 &> /dev/null; then
    sqlite3 data/master-empire.db < db/schema.sql
    echo -e "${GREEN}✓${NC} Base de données créée avec le schéma."
  else
    echo -e "${YELLOW}!${NC} sqlite3 non trouvé, la base sera créée au premier lancement."
  fi
else
  echo -e "${GREEN}✓${NC} Base de données existante détectée."
fi

# Étape 8 : Build de production
echo ""
echo -e "${BLUE}→${NC} Build de production (may take a few minutes)..."
npm run build
echo -e "${GREEN}✓${NC} Build terminé."

# Étape 9 : Lancer l'application (serveur production)
echo ""
echo "=============================================================================="
echo -e "${GREEN}  Installation terminée avec succès !${NC}"
echo "=============================================================================="
echo ""
echo -e "${BLUE}→${NC} Lancement de l'application Master Empire..."
echo ""
echo "L'application sera accessible à :"
echo -e "  ${YELLOW}http://localhost:3000${NC}"
echo ""
echo "Appuyez sur Ctrl+C pour arrêter l'application."
echo ""

# Lancer l'application production
npm run start