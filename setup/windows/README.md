# Setup Windows — Master Empire

Ce dossier propose **deux solutions Windows** utilisant le logo officiel multi-tailles (`master-empire.ico` : `16×16`, `32×32`, `48×48`, `64×64`, `128×128`, `256×256`) :

## Option 1 — Setup Windows instantané (prêt à télécharger sur le site)
- Fichiers : `Installer-Master-Empire.bat`, `Desinstaller-Master-Empire.bat`, `master-empire.ico`, `LISEZ-MOI.txt`
- Archive publiée sur le site : `public/downloads/Master-Empire-Windows-Setup.zip` (téléchargeable sur `https://master-empire.vercel.app/installer`)
- Crée le raccourci **Master Empire** sur le Bureau et dans le Menu Démarrer avec le logo officiel `.ico`, en mode fenêtre applicative sans barre d'adresse.

## Option 2 — Installateur natif `.exe` (NSIS via Electron)
Dans le sous-dossier `electron/`, sur un PC Windows (avec Node.js installé), double-cliquez sur `build-windows-exe.bat` (ou exécutez `npm install && npm run build:win`).
Vous obtiendrez `dist-win/Master-Empire-Setup-1.0.0.exe`.
