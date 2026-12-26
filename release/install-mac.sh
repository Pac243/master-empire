#!/bin/bash
# ==============================================================================
# Master Empire — Installeur macOS (dossier release/)
# ==============================================================================
# Exécute le build et génère Master Empire.app + Master Empire.dmg dans release/mac/.
# Usage : bash release/install-mac.sh
# ==============================================================================

set -e

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/release/mac"
APP_NAME="Master Empire"
APP_BUNDLE="$OUT/$APP_NAME.app"
VERSION="1.0.0"
BUNDLE_ID="com.masterempire.app"

echo "=== Installation macOS de Master Empire ==="
cd "$ROOT"

# Vérifier que les dépendances sont installées
if [ ! -d "node_modules" ]; then
  echo "Installation des dépendances npm..."
  npm install
fi

echo "Build de production..."
npm run build

rm -rf "$OUT"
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
cat > "$APP_BUNDLE/Contents/MacOS/$APP_NAME" <<EOF
#!/bin/bash
cd "$ROOT"
mkdir -p data
if ! pgrep -f "dist-server/server/index.js" > /dev/null; then
  nohup node dist-server/server/index.js > /tmp/master-empire.log 2>&1 &
  sleep 3
fi
open "http://localhost:3000"
EOF
chmod +x "$APP_BUNDLE/Contents/MacOS/$APP_NAME"

# Créer le fichier Info.plist
cat > "$APP_BUNDLE/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>$APP_NAME</string>
  <key>CFBundleIdentifier</key><string>$BUNDLE_ID</string>
  <key>CFBundleName</key><string>$APP_NAME</string>
  <key>CFBundleDisplayName</key><string>$APP_NAME</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleIconFile</key><string>icon.icns</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
EOF

# Ad-hoc signature (nécessaire pour macOS)
codesign --force --deep --sign - "$APP_BUNDLE" 2>/dev/null || true

# Création d'un vrai fichier .dmg
echo "Création du fichier .dmg..."
mkdir -p "$OUT/dmg"
cp -R "$APP_BUNDLE" "$OUT/dmg/"
ln -s /Applications "$OUT/dmg/Applications"
hdiutil create -volname "Master Empire" -srcfolder "$OUT/dmg" -ov -format UDZO "$OUT/$APP_NAME.dmg"
rm -rf "$OUT/dmg"

echo ""
echo "=== Terminé ==="
echo "Application créée : $APP_BUNDLE"
echo "Installateur .dmg : $OUT/$APP_NAME.dmg"
echo ""
echo "Pour installer :"
echo "  1. Double-cliquez sur le fichier .dmg"
echo "  2. Glissez Master Empire.app dans le dossier Applications"
echo "  3. Lancez l'application depuis le dossier Applications"
