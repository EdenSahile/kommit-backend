# Smoke tests manuels -- KOM-06 Authentification backend

> Ces scenarios s'ecrivent **avant** l'implementation (test-first).
> Ils s'executent **apres**, une fois le code en place et le serveur lance (`pnpm dev`).
>
> Variables utilisees dans les commandes :
> - `BASE=http://localhost:3000` -- ajuster si le port change.
> - `PROTECTED_URL` -- a remplacer par la vraie route protegee une fois implementee (voir CA2).

---

### 1. Cas nominaux : creation, connexion, deconnexion

| CA | Inventaire | Ce qu'on verifie | Scenario |
|---|---|---|---|
| CA8 | 🔴 Manuel | Signup valide cree le compte et connecte automatiquement (cookie de session pose) | Ci-dessous |
| CA12 | 🔴 Manuel | Signin valide connecte l'utilisateur (cookie de session pose) | Ci-dessous |
| CA5 | 🔴 Manuel | Signout ferme la session (cookie invalide apres) | Ci-dessous |

#### CA8 -- Signup valide, connecte automatiquement

> **Ce qu'on verifie :**
> - Un signup avec prenom, email non utilise et mot de passe valide cree le compte et pose un cookie de session dans la meme reponse.
> - Pas besoin d'un signin separee apres le signup : l'utilisateur est connecte automatiquement.
> - Ce comportement est entierement gere par Better Auth (route, creation du compte, cookie). Il n'y a pas de code a nous dans le happy path, d'ou le smoke.

**Preconditions**
- Serveur lance (`pnpm dev`), base de donnees accessible.
- Aucun compte avec l'email `smoke-ca8@test.com`.

**Etapes**

```bash
# 1. Signup
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"smoke-ca8@test.com","password":"Motdepasse8"}' \
  -c cookies-ca8.txt
```

```bash
# 2. Verifier la session avec le cookie obtenu
curl -v "$BASE/api/auth/get-session" \
  -b cookies-ca8.txt
```

**Resultat attendu**
- Etape 1 : code HTTP **200**. La reponse contient un objet `user` avec `name: "Alice"` et `email: "smoke-ca8@test.com"`. Un header `Set-Cookie` pose le cookie de session.
- Etape 2 : code HTTP **200**. La reponse confirme une session active avec le meme utilisateur.

- [ ] Execute et conforme

---

#### CA12 -- Signin valide, connecte

> **Ce qu'on verifie :**
> - Un signin avec email et mot de passe corrects connecte l'utilisateur (cookie de session pose).
> - Comportement natif de Better Auth, pas de code a nous : d'ou le smoke.

**Preconditions**
- Serveur lance, base accessible.
- Un compte existe avec `smoke-ca8@test.com` / `Motdepasse8` (cree par CA8).

**Etapes**

```bash
# 1. Signin
curl -v -X POST "$BASE/api/auth/sign-in/email" \
  -H "Content-Type: application/json" \
  -d '{"email":"smoke-ca8@test.com","password":"Motdepasse8"}' \
  -c cookies-ca12.txt
```

```bash
# 2. Verifier la session
curl -v "$BASE/api/auth/get-session" \
  -b cookies-ca12.txt
```

**Resultat attendu**
- Etape 1 : code HTTP **200**. La reponse contient l'utilisateur. Un header `Set-Cookie` pose le cookie de session.
- Etape 2 : code HTTP **200**. Session active confirmee.

- [ ] Execute et conforme

---

#### CA5 -- Signout, session fermee

> **Ce qu'on verifie :**
> - Apres un signout, la session est fermee : le cookie de session ne donne plus acces a la session.
> - Comportement natif de Better Auth : d'ou le smoke.

**Preconditions**
- Serveur lance, base accessible.
- Une session active (cookie obtenu par CA8 ou CA12).

**Etapes**

```bash
# 1. Signout
curl -v -X POST "$BASE/api/auth/sign-out" \
  -b cookies-ca12.txt \
  -c cookies-ca5.txt
```

```bash
# 2. Tenter d'acceder a la session avec l'ancien cookie
curl -v "$BASE/api/auth/get-session" \
  -b cookies-ca12.txt
```

**Resultat attendu**
- Etape 1 : code HTTP **200**.
- Etape 2 : la reponse indique qu'il n'y a **pas de session active** (reponse nulle ou objet sans utilisateur). Le cookie de session a ete invalide.

- [ ] Execute et conforme

---

### 2. Valeurs refusees

| CA | Inventaire | Ce qu'on verifie | Scenario |
|---|---|---|---|
| CA10 | 🟠 Smoke | Email mal forme ou mdp < 8 chars refuse par Better Auth, erreur re-emballee en ApiError | Ci-dessous |
| CA11 | 🟢 Unitaire | Validation Zod du prenom (champ absent) | Aucun smoke, couvert en unitaire |
| CA20 | 🟢 Unitaire | Validation Zod du prenom (espaces seulement, trim) | Aucun smoke, couvert en unitaire |

#### CA10 -- Email mal forme ou mot de passe court, refuse

> **Ce qu'on verifie :**
> - Better Auth refuse effectivement un email mal forme et un mot de passe de moins de 8 caracteres (c'est son comportement natif, pas notre code).
> - L'erreur est re-emballee en `ApiError { code: "VALIDATION_ERROR", message }` (le re-emballage est notre code, teste en unitaire ; le smoke confirme la chaine bout en bout).

**Preconditions**
- Serveur lance, base accessible.

**Etapes**

```bash
# 1. Signup avec email mal forme
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","email":"pas-un-email","password":"Motdepasse8"}'
```

```bash
# 2. Signup avec mot de passe de 7 caracteres
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","email":"smoke-ca10@test.com","password":"Court7x"}'
```

**Resultat attendu**
- Etape 1 : code HTTP **422** (ou 400). Corps : `{ "code": "VALIDATION_ERROR", "message": "..." }`. Aucun compte cree.
- Etape 2 : code HTTP **422** (ou 400). Corps : `{ "code": "VALIDATION_ERROR", "message": "..." }`. Aucun compte cree.
- Dans les deux cas, le `code` est exactement `"VALIDATION_ERROR"` (pas une erreur brute de Better Auth).

- [ ] Execute et conforme

---

### 3. Unicite de l'email

| CA | Inventaire | Ce qu'on verifie | Scenario |
|---|---|---|---|
| CA9 | 🟠 Smoke | Email deja pris -> EMAIL_ALREADY_EXISTS (jamais 500) | Ci-dessous |
| CA21 | 🟠 Smoke | Unicite insensible a la casse et aux espaces | Ci-dessous |

#### CA9 -- Email deja utilise, EMAIL_ALREADY_EXISTS

> **Ce qu'on verifie :**
> - Quand un email est deja pris, le serveur repond `EMAIL_ALREADY_EXISTS` et non pas un 500 brut.
> - La contrainte `UNIQUE` de Postgres/Prisma se declenche et traverse bien toute la chaine jusqu'au re-emballage en `ApiError`.
> - Le mapping de l'erreur Prisma P2002 est teste en unitaire ; le smoke confirme que la vraie contrainte DB produit le bon code.

**Preconditions**
- Serveur lance, base accessible.
- Un compte existe avec `smoke-ca8@test.com` (cree par CA8).

**Etapes**

```bash
# 1. Signup avec le meme email
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","email":"smoke-ca8@test.com","password":"Autremotdepasse9"}'
```

**Resultat attendu**
- Code HTTP **409** (ou 422). Corps : `{ "code": "EMAIL_ALREADY_EXISTS", "message": "..." }`.
- Le code n'est **pas** 500.
- Aucun second compte cree.

- [ ] Execute et conforme

---

#### CA21 -- Unicite insensible a la casse et aux espaces

> **Ce qu'on verifie :**
> - Deux emails qui ne different que par la casse ou les espaces sont consideres comme identiques.
> - La normalisation (lowercase + trim) avant stockage et avant controle d'unicite fonctionne bout en bout.
> - La normalisation elle-meme est testee en unitaire ; le smoke verifie que la chaine complete (normalisation + contrainte DB) rejette bien le doublon.

**Preconditions**
- Serveur lance, base accessible.
- Un compte existe avec `smoke-ca8@test.com` (cree par CA8 -- stocke comme `smoke-ca8@test.com` apres normalisation).

**Etapes**

```bash
# 1. Signup avec casse differente et espaces
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Charlie","email":" SMOKE-CA8@TEST.COM ","password":"Autremotdepasse9"}'
```

**Resultat attendu**
- Code HTTP **409** (ou 422). Corps : `{ "code": "EMAIL_ALREADY_EXISTS", "message": "..." }`.
- Aucun second compte cree.

- [ ] Execute et conforme

---

### 4. Gestion des erreurs et pannes

| CA | Inventaire | Ce qu'on verifie | Scenario |
|---|---|---|---|
| CA13 | 🟠 Smoke | Identifiants incorrects -> INVALID_CREDENTIALS | Ci-dessous |
| CA18/CA19 | 🟠 Smoke | Panne (DB coupee) -> INTERNAL_ERROR distinct du metier | Ci-dessous |
| CA2 | 🟠 Smoke | Route protegee sans session -> 401 | Ci-dessous |

#### CA13 -- Identifiants incorrects, INVALID_CREDENTIALS

> **Ce qu'on verifie :**
> - Un signin avec email ou mot de passe faux repond `INVALID_CREDENTIALS` (message generique, sans dire lequel est faux).
> - Better Auth renvoie bien une erreur dans la forme que notre code re-emballe.
> - Le re-emballage est teste en unitaire ; le smoke confirme la chaine bout en bout.

**Preconditions**
- Serveur lance, base accessible.
- Un compte existe avec `smoke-ca8@test.com` / `Motdepasse8`.

**Etapes**

```bash
# 1. Signin avec mauvais mot de passe
curl -v -X POST "$BASE/api/auth/sign-in/email" \
  -H "Content-Type: application/json" \
  -d '{"email":"smoke-ca8@test.com","password":"MauvaisMotDePasse"}'
```

```bash
# 2. Signin avec email inexistant
curl -v -X POST "$BASE/api/auth/sign-in/email" \
  -H "Content-Type: application/json" \
  -d '{"email":"nexiste-pas@test.com","password":"Motdepasse8"}'
```

**Resultat attendu**
- Etape 1 : code HTTP **401** (ou 403). Corps : `{ "code": "INVALID_CREDENTIALS", "message": "..." }`. Pas de cookie pose.
- Etape 2 : **meme code HTTP et meme `code`** (`INVALID_CREDENTIALS`). Le serveur ne revele pas si l'email existe ou non.

- [ ] Execute et conforme

---

#### CA18/CA19 -- Panne, INTERNAL_ERROR distinct du metier

> **Ce qu'on verifie :**
> - Quand la base de donnees est inaccessible, le serveur repond `INTERNAL_ERROR` et non pas une erreur metier ni un 500 brut sans `code`.
> - Le front peut distinguer une panne d'une erreur metier grace au `code`.
> - La classification dans l'error handler est testee en unitaire ; le smoke confirme que la vraie forme d'erreur de Prisma/Better Auth declenche bien le bon chemin.

**Preconditions**
- Serveur lance.
- **Base de donnees coupee** : couper la connexion Postgres (arreter le container Docker, ou mettre un `DATABASE_URL` invalide et relancer le serveur).

**Etapes**

```bash
# 1. Tenter un signup avec la base coupee
curl -v -X POST "$BASE/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d '{"name":"Dan","email":"smoke-ca18@test.com","password":"Motdepasse8"}'
```

**Resultat attendu**
- Code HTTP **500**. Corps : `{ "code": "INTERNAL_ERROR", "message": "..." }`.
- Le `code` est exactement `"INTERNAL_ERROR"`, **pas** `"EMAIL_ALREADY_EXISTS"`, `"VALIDATION_ERROR"`, ni une erreur brute Prisma/Better Auth sans `code`.

> **Note :** si le serveur ne demarre pas du tout avec un `DATABASE_URL` invalide, il faut couper la base **apres** le demarrage (par exemple en arretant le container Docker). Adapter la methode selon l'infrastructure locale.

- [ ] Execute et conforme

---

#### CA2 -- Route protegee sans session, 401

> **Ce qu'on verifie :**
> - Une requete sans cookie de session sur une route protegee recoit un **401**.
> - Le middleware d'auth (pas de session -> 401) fonctionne avec de vrais cookies (pas seulement avec un mock).
> - Le middleware est teste en unitaire avec `getSession` mocke ; le smoke confirme le comportement reel.

**Preconditions**
- Serveur lance, base accessible.
- La route protegee existe (voir `PROTECTED_URL` ci-dessous).

> **`PROTECTED_URL` a ajuster.** Au moment de l'ecriture, aucune route protegee n'existe
> encore dans le repo (seuls `/` et `/db-health` sont declares). La route sera ajoutee
> avec l'implementation. Remplacer `PROTECTED_URL` par la vraie URL une fois connue
> (probablement `GET /standups` de F2, ou une route de test).
>
> Si la requete retourne **404** au lieu de **401**, cela signifie que la route n'est pas
> encore montee -- ce n'est pas un echec du CA2 mais un livrable manquant.

```bash
PROTECTED_URL="$BASE/standups"
```

**Etapes**

```bash
# 1. Requete sans cookie de session
curl -v "$PROTECTED_URL"
```

```bash
# 2. Requete avec un cookie invalide/expire
curl -v "$PROTECTED_URL" \
  -H "Cookie: better-auth.session_token=token-invalide-inexistant"
```

**Resultat attendu**
- Etape 1 : code HTTP **401**. Corps : forme `ApiError` ou reponse indiquant l'absence d'authentification.
- Etape 2 : code HTTP **401**. Meme comportement qu'une requete sans cookie.

- [ ] Execute et conforme

---

### 5. CORS

| CA | Inventaire | Ce qu'on verifie | Scenario |
|---|---|---|---|
| CX | 🔴 Manuel | Whitelist des origines autorisees (localhost:5173-5176) | Ci-dessous |

#### CX -- Whitelist des origines autorisees

> **Ce qu'on verifie :**
> - Les origines `http://localhost:5173` a `http://localhost:5176` recoivent un header `Access-Control-Allow-Origin` et `Access-Control-Allow-Credentials: true`.
> - Une origine hors whitelist ne recoit **pas** le header `Access-Control-Allow-Origin`.
> - C'est la configuration de la lib `cors`, pas notre code : d'ou le smoke.

**Preconditions**
- Serveur lance.

**Etapes**

```bash
# 1. Preflight depuis une origine autorisee (5173)
curl -v -X OPTIONS "$BASE/api/auth/sign-in/email" \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type"
```

```bash
# 2. Preflight depuis une autre origine autorisee (5176)
curl -v -X OPTIONS "$BASE/api/auth/sign-in/email" \
  -H "Origin: http://localhost:5176" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type"
```

```bash
# 3. Preflight depuis une origine NON autorisee
curl -v -X OPTIONS "$BASE/api/auth/sign-in/email" \
  -H "Origin: http://localhost:9999" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type"
```

**Resultat attendu**
- Etape 1 : les headers de reponse contiennent `Access-Control-Allow-Origin: http://localhost:5173` et `Access-Control-Allow-Credentials: true`.
- Etape 2 : les headers contiennent `Access-Control-Allow-Origin: http://localhost:5176` et `Access-Control-Allow-Credentials: true`.
- Etape 3 : le header `Access-Control-Allow-Origin` est **absent**. L'origine non autorisee est bloquee.

- [ ] Execute et conforme
