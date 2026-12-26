#!/bin/bash
# ==============================================================================
# Master Empire — Build de l'application macOS (.app)
# ==============================================================================
# Produit un fichier Master Empire.app dans le dossier ./dist/mac
# Usage : bash setup/build-mac-app.sh
# ==============================================================================

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$PROJECT_DIR/dist/mac"
APP_NAME="Master Empire"
APP_BUNDLE="$OUT_DIR/$APP_NAME.app"
VERSION="1.0.0"
BUNDLE_ID="com.masterempire.app"
MIN_OS_VERSION="11.0"

echo "=== Build de l'application macOS ==="
cd "$PROJECT_DIR"

# Vérifier que les dépendances sont installées
if [ ! -d "node_modules" ]; then
  echo "Installation des dépendances npm..."
  npm install
fi

# Build de production
echo "Build de production..."
npm run build

# Nettoyer et créer la structure de l'app
rm -rf "$OUT_DIR"
mkdir -p "$APP_BUNDLE/Contents/MacOS"
mkdir -p "$APP_BUNDLE/Contents/Resources"

# Créer une vraie icône .icns avec iconutil (natif macOS)
if [ -f "public/icons/icon-512.png" ] && command -v iconutil &> /dev/null; then
  ICONSET_DIR="$APP_BUNDLE/Contents/Resources/icon.iconset"
  mkdir -p "$ICONSET_DIR"
  cp "public/icons/icon-16.png" "$ICONSET_DIR/icon_16x16.png" 2>/dev/null || true
  cp "public/icons/icon-32.png" "$ICONSET_DIR/icon_16x16@2x.png" 2>/dev/null || true
  cp "public/icons/icon-32.png" "$ICONSET_DIR/icon_32x32.png" 2>/dev/null || true
  cp "public/icons/icon-64.png" "$ICONSET_DIR/icon_32x32@2x.png" 2>/dev/null || true
  cp "public/icons/icon-128.png" "$ICONSET_DIR/icon_128x128.png" 2>/dev/null || true
  cp "public/icons/icon-256.png" "$ICONSET_DIR/icon_128x128@2x.png" 2>/dev/null || true
  cp "public/icons/icon-256.png" "$ICONSET_DIR/icon_256x256.png" 2>/dev/null || true
  cp "public/icons/icon-512.png" "$ICONSET_DIR/icon_256x256@2x.png" 2>/dev/null || true
  cp "public/icons/icon-512.png" "$ICONSET_DIR/icon_512x512.png" 2>/dev/null || true
  iconutil -c icns "$ICONSET_DIR" -o "$APP_BUNDLE/Contents/Resources/icon.icns" 2>/dev/null || true
  rm -rf "$ICONSET_DIR"
  echo "Icône .icns créée."
fi

# Script de lancement : démarre le serveur puis ouvre le navigateur
cat > "$APP_BUNDLE/Contents/MacOS/Master Empire" <<EOF
#!/bin/bash
cd "$PROJECT_DIR"

# Créer le dossier data s'il n'existe pas
mkdir -p data

# Vérifier si le serveur est déjà en cours d'exécution
if ! pgrep -f "dist-server/server/index.js" > /dev/null; then
  nohup node dist-server/server/index.js > /tmp/master-empire.log 2>&1 &
  sleep 3
fi

# Ouvrir l'application dans le navigateur par défaut
open "http://localhost:3000"
EOF
chmod +x "$APP_BUNDLE/Contents/MacOS/Master Empire"

# Créer le fichier Info.plist
cat > "$APP_BUNDLE/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>Master Empire</string>
  <key>CFBundleIdentifier</key><string>$BUNDLE_ID</string>
  <key>CFBundleName</key><string>$APP_NAME</string>
  <key>CFBundleDisplayName</key><string>$APP_NAME</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleIconFile</key><string>icon.icns</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>$MIN_OS_VERSION</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSRequiresAquaSystemAppearance</key><false/>
</dict>
</plist>
EOF

# Ad-hoc signature (nécessaire pour macOS)
codesign --force --deep --sign - "$APP_BUNDLE" 2>/dev/null || true

echo ""
echo "=== Terminé ==="
echo "Application créée : $APP_BUNDLE"
echo "Copiez-la dans le dossier Applications et lancez-la."
