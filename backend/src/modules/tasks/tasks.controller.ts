import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";
import { DateTime, idParams, LongText, Nullable, Title } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

const TaskBody = t.Object({
  title: Title,
  description: Nullable(LongText),
  status: t.Optional(t.UnionEnum(["TODO", "DOING", "DONE"])),
  priority: t.Optional(t.UnionEnum(["LOW", "NORMAL", "HIGH"])),
  dueAt: Nullable(DateTime),
  assigneeId: Nullable(t.String()),
  eventId: Nullable(t.String()),
});

const include = {
  assignee: { select: { id: true, name: true } },
  event: { select: { id: true, title: true } },
} as const;

export const tasksController = new Elysia({ prefix: "/tasks", tags: ["Tâches"] })
  .use(authPlugin)
  .get(
    "/",
    ({ query }) =>
      prisma.task.findMany({
        where: { eventId: query.eventId },
        include,
        orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      }),
    { can: "tasks:read", query: t.Object({ eventId: t.Optional(t.String()) }) },
  )
  .post("/", ({ body, user }) => prisma.task.create({ data: { ...body, createdById: user.id }, include }), {
    can: "tasks:write",
    body: TaskBody,
  })
  .patch("/:id", ({ params, body }) => prisma.task.update({ where: { id: params.id }, data: body, include }), {
    can: "tasks:write",
    params: idParams,
    body: t.Partial(TaskBody),
  })
  .delete(
    "/:id",
    async ({ params, user }) => {
      const task = await prisma.task.delete({ where: { id: params.id } });
      await audit(user, { action: "delete", entity: "task", entityId: task.id, summary: `A supprimé la tâche « ${task.title} »` });
      return { ok: true };
    },
    { can: "tasks:write", params: idParams },
  );
