import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";
import { DateTime, idParams, LongText, OneOf, Title } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

const MemoBody = t.Object({
  title: Title,
  meetingDate: DateTime,
  content: LongText,
  visibility: OneOf(["PUBLIC", "INTERNAL"]),
});

export const memosController = new Elysia({ prefix: "/memos", tags: ["Comptes-rendus"] })
  .use(authPlugin)
  .get(
    "/",
    () => prisma.memo.findMany({ include: { createdBy: { select: { name: true } } }, orderBy: { meetingDate: "desc" } }),
    { can: "memos:read" },
  )
  .post(
    "/",
    async ({ body, user }) => {
      const memo = await prisma.memo.create({ data: { ...body, createdById: user.id } });
      await audit(user, { action: "create", entity: "memo", entityId: memo.id, summary: `A rédigé le compte-rendu « ${memo.title} »` });
      return memo;
    },
    { can: "memos:write", body: MemoBody },
  )
  .patch(
    "/:id",
    async ({ params, body, user }) => {
      const memo = await prisma.memo.update({ where: { id: params.id }, data: body });
      await audit(user, { action: "update", entity: "memo", entityId: memo.id, summary: `A modifié le compte-rendu « ${memo.title} »` });
      return memo;
    },
    { can: "memos:write", params: idParams, body: t.Partial(MemoBody) },
  )
  .delete(
    "/:id",
    async ({ params, user }) => {
      const memo = await prisma.memo.delete({ where: { id: params.id } });
      await audit(user, { action: "delete", entity: "memo", entityId: memo.id, summary: `A supprimé le compte-rendu « ${memo.title} »` });
      return { ok: true };
    },
    { can: "memos:write", params: idParams },
  );
