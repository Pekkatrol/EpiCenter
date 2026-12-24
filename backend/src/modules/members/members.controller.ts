import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";
import { Email, idParams, NonNegativeInt, Nullable, ShortText, Title, Url } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

const MemberBody = t.Object({
  name: Title,
  position: Title,
  team: Nullable(ShortText),
  bio: Nullable(t.String({ maxLength: 1000 })),
  photoUrl: Nullable(Url),
  email: Nullable(Email),
  discord: Nullable(ShortText),
  isPublic: t.Boolean(),
  isActive: t.Boolean(),
  sortOrder: NonNegativeInt,
});

export const membersController = new Elysia({ prefix: "/members", tags: ["Membres"] })
  .use(authPlugin)
  .get(
    "/",
    () => prisma.member.findMany({ orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }, { name: "asc" }] }),
    { can: "members:read" },
  )
  .post(
    "/",
    async ({ body, user }) => {
      const member = await prisma.member.create({ data: body });
      await audit(user, { action: "create", entity: "member", entityId: member.id, summary: `A ajouté le membre ${member.name}` });
      return member;
    },
    { can: "members:write", body: MemberBody },
  )
  .patch(
    "/:id",
    async ({ params, body, user }) => {
      const member = await prisma.member.update({ where: { id: params.id }, data: body });
      await audit(user, { action: "update", entity: "member", entityId: member.id, summary: `A modifié le membre ${member.name}` });
      return member;
    },
    { can: "members:write", params: idParams, body: t.Partial(MemberBody) },
  )
  .delete(
    "/:id",
    async ({ params, user }) => {
      const member = await prisma.member.delete({ where: { id: params.id } });
      await audit(user, { action: "delete", entity: "member", entityId: member.id, summary: `A supprimé le membre ${member.name}` });
      return { ok: true };
    },
    { can: "members:write", params: idParams },
  );
