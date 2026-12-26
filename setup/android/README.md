# Setup Android — Master Empire

Ce dossier contient le kit complet d'icônes Android (générées à partir de `public/logo.jpg`) et la configuration TWA pour installer **Master Empire** (`https://master-empire.vercel.app`) sur Android.

## Contenu des icônes Android
- `res/mipmap-mdpi/ic_launcher.png` (`48×48`)
- `res/mipmap-hdpi/ic_launcher.png` (`72×72`)
- `res/mipmap-xhdpi/ic_launcher.png` (`96×96`)
- `res/mipmap-xxhdpi/ic_launcher.png` (`144×144`)
- `res/mipmap-xxxhdpi/ic_launcher.png` (`192×192`)
- `playstore-icon-512.png` (`512×512`)
- `maskable-icon-512.png` (`512×512`, avec marge de sécurité pour les icônes rondes/arrondies Android)
- `twa-manifest.json` (configuration Bubblewrap / TWA)

## Option 1 — Installation directe (déjà prête sur téléphone Android)
1. Ouvrez `https://master-empire.vercel.app/installer` dans **Chrome** ou **Edge** sur Android.
2. Appuyez sur **Installer sur Android** (ou menu `⋮` → **Installer l'application** / **Ajouter à l'écran d'accueil**).
3. L'icône **Master Empire** apparaît sur le téléphone et s'ouvre en plein écran comme une vraie application.

## Option 2 — Générer un vrai fichier `.apk` (sans Android Studio)
1. Allez sur [https://www.pwabuilder.com/](https://www.pwabuilder.com/).
2. Entrez `https://master-empire.vercel.app` et cliquez sur **Start**.
3. Cliquez sur **Package for stores → Android → Download**.
4. Vous obtenez directement un fichier `.apk` installable (et `.aab` pour Google Play Store) avec le logo et les dimensions Android déjà intégrés.

## Option 3 — Compiler localement avec Bubblewrap
Nécessite Java JDK 17+ et Android SDK :
```bash
npm install -g @bubblewrap/cli
cd setup/android
bubblewrap update
bubblewrap build
```
