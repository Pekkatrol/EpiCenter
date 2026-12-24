import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";
import { idParams, LongText, Nullable, OneOf } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

export const messagesController = new Elysia({ prefix: "/messages", tags: ["Messages"] })
  .use(authPlugin)
  .get("/", () => prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 500 }), { can: "messages:read" })
  .patch("/:id", ({ params, body }) => prisma.message.update({ where: { id: params.id }, data: body }), {
    can: "messages:write",
    params: idParams,
    body: t.Partial(t.Object({ status: OneOf(["NEW", "IN_PROGRESS", "DONE"]), internalNote: Nullable(LongText) })),
  })
  .delete(
    "/:id",
    async ({ params, user }) => {
      const message = await prisma.message.delete({ where: { id: params.id } });
      await audit(user, { action: "delete", entity: "message", entityId: message.id, summary: `A supprimé le message « ${message.subject} »` });
      return { ok: true };
    },
    { can: "messages:write", params: idParams },
  );
