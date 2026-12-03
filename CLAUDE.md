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

Postgres hébergé chez Neon, déploiement sur Render. Les noms de projets, de
branches et la façon de retrouver la bonne `DATABASE_URL` sont dans
`docs/infra-locale.md`, qui n'est pas versionné.
