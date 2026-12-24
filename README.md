# Master Empire

Application full-stack responsive pour présenter les formations, proposer des services, enregistrer les inscriptions et administrer le catalogue.

## Démarrage rapide

```bash
cp .env.example .env
npm install
npm run dev
```

- Frontend : http://localhost:5173
- API : http://localhost:3000
- Dashboard : http://localhost:5173/admin
- Mot de passe local par défaut : `masterempire`

Pour changer le mot de passe administrateur :

```bash
npm run hash-password -- "votre-mot-de-passe"
```

Copiez le hash obtenu dans `ADMIN_PASSWORD_HASH` du fichier `.env`.

## Production

```bash
npm run build
NODE_ENV=production npm start
```

En production, `SESSION_SECRET` et `ADMIN_PASSWORD_HASH` sont obligatoires. L'application est servie sur `http://localhost:3000`.

## Configuration

- `VITE_WHATSAPP_NUMBER` : numéro WhatsApp au format international sans `+`, par exemple `243995014865`.
- `SESSION_SECRET` : secret de session long et aléatoire.
- `ADMIN_PASSWORD_HASH` : hash bcrypt créé avec `npm run hash-password`.
- `TURSO_DATABASE_URL` : URL de la base Turso persistante.
- `TURSO_AUTH_TOKEN` : jeton d’accès Turso avec droits lecture/écriture.
- `PORT` : port de l'API (3000 par défaut).
- `WHATSAPP_ACCESS_TOKEN` : jeton permanent WhatsApp Cloud API.
- `WHATSAPP_PHONE_NUMBER_ID` : identifiant du numéro WhatsApp Business utilisé pour envoyer les notifications.
- `WHATSAPP_ADMIN_PHONE` : numéro WhatsApp administrateur au format international sans `+`.
- `WHATSAPP_TEMPLATE_NAME` : nom du modèle WhatsApp approuvé pour les nouvelles inscriptions.
- `WHATSAPP_TEMPLATE_LANGUAGE` : code langue du modèle (par exemple `fr`).

Les données sont stockées dans Turso lorsque `TURSO_DATABASE_URL` est configurée. En développement local sans Turso, l'application utilise automatiquement un fichier SQLite local.

Le modèle WhatsApp doit être approuvé dans Meta Business Manager avec six variables dans cet ordre : nom complet, formation ou service, téléphone, e-mail, niveau actuel et créneau souhaité.
