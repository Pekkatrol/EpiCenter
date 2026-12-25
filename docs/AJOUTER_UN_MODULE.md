# Ajouter un module

Exemple : un module « Partenaires ».

## Backend

1. Ajouter le modèle dans `backend/prisma/schema.prisma`, puis `bun run --cwd backend db:migrate --name add_partners`.
2. Ajouter `partners:read` et `partners:write` dans `backend/src/auth/permissions.ts`.
3. Créer `backend/src/modules/partners/partners.controller.ts` :

```ts
import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";
import { Title } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

export const partnersController = new Elysia({ prefix: "/partners", tags: ["Partenaires"] })
  .use(authPlugin)
  .get("/", () => prisma.partner.findMany(), { can: "partners:read" })
  .post(
    "/",
    async ({ body, user }) => {
      const partner = await prisma.partner.create({ data: body });
      await audit(user, { action: "create", entity: "partner", entityId: partner.id, summary: `A ajouté ${partner.name}` });
      return partner;
    },
    { can: "partners:write", body: t.Object({ name: Title }) },
  );
```

4. Le brancher dans `backend/src/modules/index.ts`. **Toute route sans `can` ni `signedIn` est publique.**
5. Ajouter la route à la liste du premier test de `backend/tests/auth.test.ts`.

## Frontend

1. Créer `frontend/src/features/partners/PartnersPage.tsx`, avec un export par défaut. `features/memos/MemosPage.tsx` est un bon modèle : liste, formulaire, suppression.
2. Ajouter une entrée dans `frontend/src/app/admin-modules.tsx`. Le menu et la route apparaissent.
3. Ajouter `partner` aux filtres de `features/audit/AuditPage.tsx`.

`api.partners.get()` est déjà typé, il n'y a rien à générer.
