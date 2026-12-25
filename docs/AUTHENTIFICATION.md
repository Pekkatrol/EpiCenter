# Authentification

La **whitelist** décide de qui entre et avec quel rôle, quelle que soit la méthode de connexion. `ROOT_ADMIN_EMAIL` (par défaut `aryan.bhotey@epitech.eu`) y est remis à chaque démarrage et ne peut être ni retiré ni rétrogradé.

## Aujourd'hui : mot de passe

1. Un admin ajoute un email dans **Whitelist**.
2. Un lien d'activation s'affiche une seule fois. L'admin le transmet (Teams, Discord…).
3. La personne choisit son mot de passe. Le lien marche une fois, pendant 72 h.

Mot de passe oublié : l'icône « lien » de la ligne en crée un nouveau. L'ancien mot de passe marche jusqu'à l'utilisation du lien.

**Premier admin** : le lien s'affiche dans les logs du backend au démarrage. Pour en refaire un depuis le serveur :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend bun run auth:invite aryan.bhotey@epitech.eu
```

## Activer Microsoft plus tard

Le code est prêt (`backend/src/auth/microsoft.service.ts`) mais **n'a pas pu être testé avec un vrai tenant Azure**. À vérifier en premier le jour de l'activation.

1. Portail Azure → Microsoft Entra ID → Inscriptions d'applications → Nouvelle inscription, limitée à **ce tenant uniquement**.
2. URI de redirection, type **Web** : `https://<DOMAINE>/api/auth/microsoft/callback` (en dev : `http://localhost:5173/api/auth/microsoft/callback`).
3. Certificats et secrets → créer un secret client.
4. Renseigner et redémarrer :

```env
AUTH_PROVIDERS=local,microsoft
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
MICROSOFT_TENANT_ID=
```

Le bouton « Se connecter avec Microsoft » apparaît alors tout seul. Une fois validé, `AUTH_PROVIDERS=microsoft` coupe les mots de passe. Les comptes existants sont reliés par leur email.

`MICROSOFT_TENANT_ID` doit être l'identifiant du tenant Epitech, **pas `common`** : l'application vérifie que le jeton vient de ce tenant, sinon n'importe qui pourrait créer un compte Azure portant l'email d'un admin.

## Ajouter une permission

Tout est dans `backend/src/auth/permissions.ts`. Une route la demande avec `{ can: "stock:write" }`. Le front s'en sert pour masquer menus et boutons, mais c'est l'API qui fait foi.
