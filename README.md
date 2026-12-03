# kommit-backend

API backend du projet Kommit : TypeScript sur Express 5, Prisma avec PostgreSQL, authentification betterAuth.

Projet de formation mené ticket par ticket avec Claude Code. Le dispositif agentique du dépôt (agents, skills, hooks) vient du formateur ; la conduite du projet et l'exécution des tickets sont les miennes.

## Ce que fait l'API

Socle d'authentification complet appuyé sur betterAuth : inscription, connexion, sessions persistées en base, et une route de santé. Les modèles `User`, `Session`, `Account` et `Verification` sont gérés par Prisma, avec migrations versionnées.

## Stack

| Couche | Choix |
|---|---|
| Langage | TypeScript, ESM (`moduleResolution: NodeNext`) |
| Serveur | Express 5 |
| Base de données | PostgreSQL via Prisma 7, hébergée chez Neon |
| Authentification | betterAuth avec son adaptateur Prisma |
| Validation | Zod |
| Supervision | Sentry |
| Tests | Vitest |
| Gestionnaire de paquets | pnpm |

## Architecture

Le découpage est par couche technique, et il est strict : `routes/` déclare les URL sans aucun corps de handler, `controllers/` lit la requête et appelle un service, `services/` porte la logique métier et ne connaît ni Express, ni `req`, ni `res`.

```
src/
├── index.ts          # démarrage du serveur
├── app.ts            # assemblage Express, ne déclare aucune route
├── config/           # variables d'environnement, client Prisma, betterAuth
├── middlewares/      # CORS, 404, erreurs, auth
├── routes/           # déclaration des routes uniquement
├── controllers/      # handlers : lire, appeler un service, répondre
└── services/         # logique métier, testable sans serveur HTTP
    ├── authService/
    ├── authErrorMapper/
    └── healthService/
```

Chaque service vit dans son propre dossier, avec son test à côté. Le sens des dépendances ne s'inverse jamais : `routes/` vers `controllers/` vers `services/`.

Le détail des conventions (structure, nommage, périmètre d'écriture, pnpm) est dans `.claude/rules/`, et sert aussi bien au développement qu'aux agents de revue.

## Démarrer

```bash
pnpm install
cp .env.example .env     # puis renseigner les trois variables
pnpm prisma migrate dev  # applique les migrations sur la base de développement
pnpm dev                 # tsx watch sur src/index.ts
```

Trois variables d'environnement sont nécessaires, décrites dans `.env.example` : `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` et `DATABASE_URL`.

## Commandes

```bash
pnpm dev         # serveur en rechargement à chaud
pnpm build       # prisma generate puis tsc
pnpm start       # exécute le build
pnpm typecheck   # tsc --noEmit
pnpm test        # Vitest
pnpm lint        # ESLint
```

## Intégration continue

Un workflow GitHub Actions lance l'installation avec lockfile figé, le build et la suite de tests à chaque passage.

## Méthode

Le projet avance ticket par ticket depuis un board Notion, avec une branche par ticket et une pull request vers `dev`. Les skills du dépôt (`run-ticket`, `open-pr`, `merge-pr`, `setup-ci`, `setup-cd`) encadrent ce cycle, et des agents dédiés écrivent les tests et relisent le code avant la revue humaine.

## Auteur

Eden Sahilé, [LinkedIn](https://www.linkedin.com/in/edensahile/)
