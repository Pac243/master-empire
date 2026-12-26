# 🍎 Installation de Master Empire sur macOS

Ce guide vous explique comment installer et lancer **Master Empire** sur votre ordinateur Mac.

---

## 📦 Ce qui est inclus dans le dossier `setup/`

| Fichier | Description |
|---------|-------------|
| `install-mac.sh` | Script d'installation automatisé pour macOS |
| `build-mac-app.sh` | Script de build de l'application macOS (.app) |
| `Installer-Master-Empire.command` | Installeur double-clic (à placer dans le dossier du projet) |
| `README-MAC.md` | Ce guide d'installation |

---

## 🚀 Installation rapide (recommandé)

### Étape 1 : Ouvrir le Terminal

Appuyez sur **Cmd + Espace**, tapez `Terminal`, puis appuyez sur **Entrée**.

### Étape 2 : Lancer le script d'installation

Copiez et collez cette commande dans le Terminal :

```bash
bash "/Users/mrpac/PAC/MES PROJET/master empire/setup/install-mac.sh"
```

Le script va :
1. Vérifier et installer **Homebrew** (gestionnaire de paquets macOS) si nécessaire
2. Vérifier et installer **Node.js** si nécessaire
3. Installer toutes les dépendances du projet
4. Créer le fichier de configuration `.env` si nécessaire
5. Initialiser la base de données SQLite si nécessaire
6. Lancer le build de production
7. Lancer l'application

### Étape 3 : Accéder à l'application

Une fois lancée, l'application sera disponible à cette adresse :

```
http://localhost:3000
```

Ouvrez **Safari**, **Chrome** ou **Firefox** et allez à cette adresse.

### Alternative : double-clic

Vous pouvez aussi double-cliquer sur le fichier `Installer-Master-Empire.command` (dans le dossier `setup/`) pour lancer l'installation directement depuis le Finder.

---

## 🍎 Créer une application macOS (.app)

Pour créer une application native macOS (Master Empire.app) que vous pouvez déposer dans le dossier Applications :

### Étape 1 : Lancer le script de build

```bash
bash "/Users/mrpac/PAC/MES PROJET/master empire/setup/build-mac-app.sh"
```

### Étape 2 : Copier l'application

Le script crée l'application dans :
```
/Users/mrpac/PAC/MES PROJET/master empire/dist/mac/Master Empire.app
```

Copiez-la dans le dossier Applications :
```bash
cp -R "/Users/mrpac/PAC/MES PROJET/master empire/dist/mac/Master Empire.app" /Applications/
```

### Étape 3 : Lancer l'application

Double-cliquez sur **Master Empire** dans le dossier Applications, ou ouvrez le Terminal et tapez :
```bash
open /Applications/"Master Empire.app"
```

L'application ouvrira le navigateur sur http://localhost:3000.

---

## 💻 Utiliser l'application comme une app Mac (PWA)

Master Empire est une application web progressive (PWA). Vous pouvez l'installer comme une application native sur votre Mac :

1. Ouvrez `http://localhost:3000` dans **Google Chrome** ou **Microsoft Edge**
2. Dans la barre d'adresse, cliquez sur l'icône d'installation (📥) ou allez dans le menu → **Installer cette page comme application**
3. L'application apparaîtra dans votre dossier **Applications** et dans le Launchpad
4. Vous pourrez l'ouvrir comme n'importe quelle autre app Mac

---

## 📁 Emplacement des fichiers sur votre Mac

| Élément | Chemin |
|---------|--------|
| Projet Master Empire | `/Users/mrpac/PAC/MES PROJET/master empire` |
| Script d'installation | `/Users/mrpac/PAC/MES PROJET/master empire/setup/install-mac.sh` |
| Base de données locale | `/Users/mrpac/PAC/MES PROJET/master empire/data/master-empire.db` |
| Fichier de configuration | `/Users/mrpac/PAC/MES PROJET/master empire/.env` |

---

## 🛠️ Dépannage

### "Command not found: npm"
Assurez-vous que Node.js est installé. Vous pouvez l'installer manuellement avec :
```bash
brew install node
```

### L'application ne se lance pas
Vérifiez que le port 3000 n'est pas déjà utilisé par une autre application.

### Erreur de base de données
La base de données SQLite se trouve dans `data/master-empire.db`. Si vous rencontrez des problèmes, vous pouvez supprimer ce fichier et relancer l'application — elle sera recréée automatiquement avec les données de départ.

---

## 🔄 Mettre à jour l'application

Pour mettre à jour Master Empire à l'avenir :
```bash
cd "/Users/mrpac/PAC/MES PROJET/master empire"
npm install
npm run dev
```

---

## 📞 Support

En cas de problème, vous pouvez contacter :
- **WhatsApp** : +243 995014865
- **Email** : eliemubana737@gmail.com

---