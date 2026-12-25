import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { auditService } from "./audit.service.ts";

export const auditController = new Elysia({ prefix: "/audit", tags: ["Journal"] })
  .use(authPlugin)
  .get("/", ({ query }) => auditService.list(query), {
    can: "audit:read",
    query: t.Object({ entity: t.Optional(t.String()), before: t.Optional(t.Date()) }),
  });
