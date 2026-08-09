# Inventaire des tests -- KOM-06 Authentification backend

---

### 1. Cas nominaux : creation, connexion, deconnexion

| CA | Ce qu'on verifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| CA8 | Signup valide, utilisateur connecte automatiquement | 🔴 | Entierement gere par Better Auth (route, creation du compte, cookie de session). Aucun code a nous dans le happy path : on configure, on ne code pas. | Manuel (smoke) |
| CA12 | Signin valide, utilisateur connecte | 🔴 | Meme raison que CA8 : Better Auth gere le signin et pose le cookie. Pas de code a nous a mocker. | Manuel (smoke) |
| CA5 | Signout, session fermee | 🔴 | Meme raison : Better Auth gere le signout via sa route native. | Manuel (smoke) |

### 2. Valeurs refusees

| CA | Ce qu'on verifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| CA10 | Email mal forme ou mot de passe < 8 chars, requete refusee | 🟠 | La validation (format email, longueur mdp) est le comportement natif de Better Auth -- pas notre code. En revanche, le re-emballage de l'erreur Better Auth en `ApiError { code, message }` est notre code, testable en mockant la forme d'erreur de Better Auth. Le smoke confirme que Better Auth refuse effectivement ces valeurs. | Unitaire (mapping d'erreur) + smoke manuel |
| CA11 | Signup sans prenom, requete refusee | 🟢 | Validation Zod ecrite par nous (trim + chaine non vide). Logique pure, entierement mockable. | Unitaire, test-first |
| CA20 | Prenom d'espaces seulement, requete refusee | 🟢 | Meme schema Zod que CA11 : le trim transforme les espaces en chaine vide, qui echoue la validation. | Unitaire, test-first |

### 3. Unicite de l'email

| CA | Ce qu'on verifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| CA9 | Email deja utilise, reponse EMAIL_ALREADY_EXISTS (jamais 500) | 🟠 | Le re-emballage de la violation UNIQUE Prisma en `EMAIL_ALREADY_EXISTS` est notre code (mockable : on simule l'erreur Prisma P2002). Mais la contrainte `UNIQUE` elle-meme est Postgres/Prisma -- il faut un smoke pour confirmer qu'elle se declenche et traverse bien toute la chaine. | Unitaire (mapping) + smoke manuel |
| CA21 | Unicite insensible a la casse et aux espaces | 🟠 | La normalisation de l'email (lowercase + trim) avant stockage et avant controle d'unicite est notre code, testable unitairement. L'unicite reelle depend de la contrainte DB -- le smoke verifie que deux emails qui ne different que par la casse/espaces sont bien rejetes bout en bout. | Unitaire (normalisation) + smoke manuel |

### 4. Gestion des erreurs et pannes

| CA | Ce qu'on verifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| CA13 | Identifiants incorrects, reponse INVALID_CREDENTIALS | 🟠 | Le re-emballage de l'erreur Better Auth en `INVALID_CREDENTIALS` est notre code (mockable). La verification des identifiants est Better Auth -- le smoke confirme que Better Auth renvoie bien une erreur dans la forme qu'on mocke. | Unitaire (mapping) + smoke manuel |
| CA18/CA19 | Panne (5xx, timeout), reponse INTERNAL_ERROR distincte des erreurs metier | 🟠 | La classification des erreurs (INTERNAL_ERROR vs erreur metier) dans notre error handler est notre code, testable en injectant differentes formes d'erreur. Mais les vraies formes d'erreur des dependances (Prisma down, Better Auth timeout) doivent etre confirmees par un smoke. | Unitaire (classification) + smoke manuel |
| CA2 | Route protegee sans session, reponse 401 | 🟠 | Le middleware d'auth (pas de session -> 401) est notre code, testable en mockant la verification de session. La verification de session elle-meme est Better Auth -- le smoke confirme que le middleware fonctionne avec de vrais cookies. | Unitaire (middleware) + smoke manuel |

### 5. CORS

| CA | Ce qu'on verifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| CX | Whitelist des origines autorisees (localhost:5173-5176) | 🔴 | Configuration pure : une liste d'origines passee a la lib `cors`. Le comportement (bloquer/autoriser) est celui de la lib, pas le notre. | Manuel (smoke) |

---

## Recap

### Test unitaire automatise (-> `unit-test-writer`)

- **CA11** -- validation Zod du prenom (champ absent -> refus)
- **CA20** -- validation Zod du prenom (espaces seulement -> refus apres trim)

### Couverture partielle : unitaire + smoke manuel

- **CA10** -- unitaire : mapping de l'erreur Better Auth (email/mdp invalide) en ApiError. Smoke : signup avec email mal forme, signup avec mdp de 7 chars.
- **CA9** -- unitaire : mapping de l'erreur Prisma P2002 en EMAIL_ALREADY_EXISTS. Smoke : signup avec un email deja pris.
- **CA21** -- unitaire : normalisation de l'email (lowercase + trim). Smoke : signup avec ` MARC@x.com ` quand `marc@x.com` existe.
- **CA13** -- unitaire : mapping de l'erreur Better Auth en INVALID_CREDENTIALS. Smoke : signin avec mauvais mot de passe.
- **CA18/CA19** -- unitaire : classification INTERNAL_ERROR vs erreur metier dans l'error handler. Smoke : couper la connexion Postgres et tenter un signup.
- **CA2** -- unitaire : middleware d'auth (getSession mocke a null -> 401). Smoke : requete sans cookie de session sur une route protegee.

### Verification manuelle uniquement (-> `smoke-test-writer`)

- **CA8** -- signup valide + connexion automatique (comportement Better Auth natif)
- **CA12** -- signin valide (comportement Better Auth natif)
- **CA5** -- signout (comportement Better Auth natif)
- **CX** -- CORS whitelist (comportement de la lib `cors`)
