# Architecture de Master Empire

## Vue d'ensemble

```text
Navigateur mobile/desktop
        |
        | React + React Router (Vite)
        v
API REST Express ----------------> SQLite (WAL)
  |  |  |                            |
  |  |  +--> Sessions admin          +--> catalog_items
  |  +-----> Validation Zod          +--> registrations
  +--------> SSE temps réel
```

## Structure du projet

```text
src/frontend/       Interface React responsive
  App.tsx           Pages publiques, navigation, formulaire
  Admin.tsx         Authentification et dashboard
  api.ts            Client HTTP partagé
  types.ts          Types métier
  styles.css        Design mobile-first
src/server/         API Express
  index.ts          Routes, auth, SSE, sécurité
  db.ts             Initialisation SQLite et données de départ
db/schema.sql       Schéma relationnel
data/               Base SQLite générée au démarrage
docs/               Documentation technique
```

## Modèle de données

### `catalog_items`

| Colonne | Type | Rôle |
|---|---|---|
| id | INTEGER PK | Identifiant |
| type | TEXT | `formation` ou `service` |
| category | TEXT | Catégorie affichée |
| title | TEXT UNIQUE | Titre |
| short_description | TEXT | Résumé de carte |
| details | TEXT | Programme ou détail du service |
| duration | TEXT NULL | Durée |
| level | TEXT NULL | Niveau requis |
| price | TEXT NULL | Tarif/modalités |
| active | INTEGER | Visible sur le site |
| created_at / updated_at | TEXT | Horodatage |

### `registrations`

| Colonne | Type | Rôle |
|---|---|---|
| id | INTEGER PK | Identifiant |
| full_name | TEXT | Nom complet |
| phone | TEXT | WhatsApp |
| email | TEXT | E-mail |
| item_type | TEXT | Formation ou service |
| item_id | INTEGER NULL FK | Référence catalogue |
| item_title | TEXT | Titre figé au moment de l'inscription |
| current_level | TEXT | Niveau actuel |
| preferred_schedule | TEXT | Créneau souhaité |
| status | TEXT | nouveau/contacté/confirmé/annulé |
| created_at / updated_at | TEXT | Horodatage |

La clé étrangère utilise `ON DELETE SET NULL`, afin de conserver l'inscription si un élément du catalogue est supprimé.

## API

### Public

- `GET /api/catalog?type=formation|service`
- `POST /api/registrations`

### Administration (session HTTP-only)

- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/me`
- `GET /api/admin/registrations`
- `PATCH /api/admin/registrations/:id/status`
- `GET /api/admin/export.csv`
- `GET /api/admin/catalog`
- `POST /api/admin/catalog`
- `PUT /api/admin/catalog/:id`
- `DELETE /api/admin/catalog/:id`
- `GET /api/admin/events` — SSE pour rafraîchir le dashboard

## Flux d'inscription

1. Le lien « Choisir cette formation » ouvre `/inscription` avec `type`, `id` et `title`.
2. Le formulaire charge le catalogue, pré-remplit le choix et adapte la liste au type.
3. Zod valide les données côté serveur.
4. SQLite enregistre l'inscription.
5. Un événement SSE notifie les dashboards ouverts.
6. Une confirmation immédiate affiche le récapitulatif et ouvre WhatsApp avec le message prérempli.

## Sécurité et fiabilité

- Session Express avec cookie HTTP-only, SameSite Strict et Secure en production.
- Mot de passe administrateur stocké uniquement sous forme de hash bcrypt.
- Validation stricte des entrées avec Zod.
- Helmet pour les en-têtes HTTP.
- Clé étrangère activée et contraintes SQL sur les statuts/types.
- Journal SQLite WAL pour des lectures/écritures concurrentes fiables.
- En production, secret de session et hash administrateur sont obligatoires.

## Évolutions possibles

Pour un déploiement multi-instance ou à forte charge, remplacer la session mémoire par Redis, utiliser PostgreSQL, ajouter une limitation de débit sur la connexion et la création d'inscriptions, puis placer l'application derrière un CDN/proxy HTTPS.
