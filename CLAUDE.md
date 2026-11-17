# kommit-backend

API backend du projet Kommit, en TypeScript sur Express, avec Prisma (Postgres/Neon) pour la base de données et betterAuth pour l'authentification.

## Arborescence

```
kommit-backend/
├── prisma/
│   ├── schema.prisma       # modèles de données
│   └── migrations/         # historique des migrations
├── src/
│   ├── index.ts             # point d'entrée : démarre le serveur
│   ├── app.ts                # assemblage de l'app Express (middlewares, routes)
│   ├── config/                # configuration (env, client Prisma, betterAuth)
│   ├── middlewares/           # middlewares Express (CORS, 404, erreurs, auth)
│   ├── routes/                # déclaration des routes
│   ├── controllers/           # handlers : lisent la requête, appellent un service
│   └── services/               # logique métier, indépendante d'Express
├── prisma.config.ts          # config CLI/migrations de Prisma
├── tsconfig.json
└── package.json
```

Détail des conventions (structure, nommage, périmètre, pnpm) : voir `.claude/rules/`.

## Où vit la base de données

Postgres hébergé chez **Neon** ([console.neon.tech](https://console.neon.tech)).

| | Projet Neon | Branche | `DATABASE_URL` lue depuis |
|---|---|---|---|
| **Production** (app déployée) | `kommit` | `production` | Render, onglet Environment |
| **Développement** (local) | `kommit` | `developpement` | le `.env` à la racine du repo |

Même nom de variable, valeur différente selon l'endroit où le code tourne. L'URL de production n'a donc rien à faire dans le `.env` local : un `prisma migrate reset` lancé en local effacerait la base de production.

Attention : le compte Neon contient aussi un projet `KOMMIT-BACKEND`, qui est vide, et le projet `kommit` a plusieurs branches. Une branche Neon a ses propres données : regarder la mauvaise branche donne une base qui semble vide ou périmée. Le sélecteur de branche est en haut de la console.

Pour identifier la bonne base avec certitude, comparer la partie `ep-...` de `DATABASE_URL` (dans Render, service `kommit-backend-eden-dev`, onglet Environment) avec la chaîne de connexion affichée par Neon. Ou chercher un compte récent :

```sql
SELECT id, name, email, "createdAt"
FROM "user"
ORDER BY "createdAt" DESC
LIMIT 10;
```

Les guillemets doubles sont obligatoires : `user` est un mot réservé SQL, et sans eux Postgres cherche une colonne `createdat` en minuscules.
