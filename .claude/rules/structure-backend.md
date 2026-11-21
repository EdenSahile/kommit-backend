# Structure des dossiers — backend

Le découpage est **par couche technique**, pas par domaine. Cette structure est figée : ne pas en inventer une autre, ne pas ajouter de dossier de premier niveau sous `src/` sans accord explicite de l'utilisateur.

```
src/
├── index.ts          # démarrage du serveur : lit la config, écoute. Rien d'autre.
├── app.ts            # assemblage de l'app Express. Ne connaît aucune route.
├── config/           # configuration (variables d'environnement…)
├── middlewares/      # middlewares Express (404, gestion des erreurs…)
├── routes/           # déclaration des routes. Aucun corps de handler.
├── controllers/      # les handlers : lire la requête, appeler un service, répondre.
└── services/         # la logique métier. Ne connaît ni Express, ni req, ni res.
```

## Le rôle de chaque emplacement

**`index.ts`** : le point d'entrée. Il crée l'app et l'écoute sur le port. Aucune route, aucun middleware ici.

**`app.ts`** assemble, dans cet ordre : les middlewares globaux (`express.json()`…), le router principal, le 404, puis le middleware d'erreur. Il importe `routes` et rien de plus : **`app.ts` ne doit jamais déclarer une route lui-même**.

**`routes/index.ts`** : le router principal. Il monte les routers des autres fichiers de `routes/` (`routes.use('/commits', commitsRoutes)`). C'est le seul endroit à modifier quand on branche un nouveau groupe de routes.

**`routes/`** contient un fichier par groupe de routes (`commitsRoutes.ts`, `usersRoutes.ts`). Chaque fichier ne contient que des associations méthode + chemin + handler importé :

```ts
commitsRoutes.get('/', getCommits)
```

**Interdit d'écrire le corps d'un handler dans `routes/`**, même pour une réponse d'une ligne. Un fichier de route se lit comme la liste des URL exposées, sans logique à sauter.

**`controllers/`** : un fichier par groupe de routes, qui exporte les handlers. Un controller lit `req`, appelle un service, écrit dans `res`. Il ne contient pas de logique métier : dès qu'il y a une décision, un calcul ou un accès aux données, ça part dans `services/`.

**`services/`** : la logique métier, en fonctions qui prennent et rendent des données. **Un service ne reçoit jamais `req` ni `res`** et n'importe jamais Express : il doit rester appelable depuis un test ou un script sans serveur HTTP.

Chaque service vit dans un **sous-dossier** qui porte le nom du fichier principal. Le fichier de prod et son fichier de test sont colocalisés dans ce sous-dossier :

```
services/
├── authService/
│   ├── authService.ts
│   └── authService.test.ts
├── authErrorMapper/
│   ├── authErrorMapper.ts
│   └── authErrorMapper.test.ts
└── healthService/
    └── healthService.ts
```

Ne pas laisser un fichier de service directement à la racine de `services/` : toujours créer le sous-dossier, même s'il n'y a pas encore de test.

## Nommage des fichiers

**camelCase** partout, sans point ni tiret : `rootController.ts`, `errorHandler.ts`, `commitsRoutes.ts`, `commitsService.ts`. Pas de `root.controller.ts`, pas de `error-handler.ts`.

Le suffixe de couche dépend de la place du fichier dans sa couche, **fichier principal ou module**.

**Le fichier principal d'une couche porte le suffixe de sa couche** (`…Controller`, `…Routes`, `…Service`, `…Repository`). Il y en a un seul par domaine et par couche, et c'est justement celui qui entrerait en collision avec les autres couches du même domaine : `commitsController.ts`, `commitsRoutes.ts`, `commitsService.ts`, `commitsRepository.ts`. Le suffixe garde chaque onglet distinguable quand ils sont ouverts côte à côte, puisqu'un onglet n'affiche que le nom du fichier, pas le dossier. Sans lui, le service et le repository seraient tous les deux `commits.ts`.

**Un module à l'intérieur d'une couche est nommé par son rôle, sans suffixe de couche.** Quand un service est découpé en plusieurs fichiers, seul l'orchestrateur garde `…Service` ; les modules qu'il appelle prennent le nom de ce qu'ils font : `commitsValidation.ts`, `commitsFormat.ts`. Ils n'entrent en collision avec personne, donc le suffixe ne sert à rien.

## Quand découper un fichier en modules

Le nommage dit **comment** appeler un module, pas **quand** en créer un. La règle : **un fichier, une responsabilité**. Dès qu'un fichier de couche mêle plusieurs responsabilités indépendantes (pour un service : la validation d'entrée, le mapping vers un format externe, la persistance, un calcul métier), on le découpe en modules, un par responsabilité, et l'orchestrateur garde le suffixe de couche.

Le signal concret : **si on ressent le besoin de tracer des bandeaux de commentaires pour séparer des sections d'un fichier, c'est que ces sections veulent devenir des modules.** Le commentaire de section compense un découpage manquant.

Calibrage, pour ne pas créer le défaut inverse : on découpe par responsabilité **réellement indépendante**, pas mécaniquement. Un fichier par fonction est un défaut autant qu'un fichier qui fait tout. Deux morceaux qui changent toujours ensemble et ne se comprennent qu'ensemble restent dans le même fichier.

## Imports

Le projet est en ESM (`"type": "module"`, `moduleResolution: NodeNext`) : **tous les imports relatifs portent l'extension `.js`**, même si le fichier source est un `.ts`.

```ts
import { getRoot } from '../controllers/rootController.js'
```

## Sens des dépendances

`routes/` → `controllers/` → `services/`, jamais l'inverse. Un service n'importe pas un controller ; un controller n'importe pas un fichier de routes.
