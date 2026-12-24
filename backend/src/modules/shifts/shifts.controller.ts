import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { idParams } from "#lib/schemas";
import { ShiftBody, shiftsService } from "./shifts.service.ts";

export const shiftsController = new Elysia({ prefix: "/shifts", tags: ["Permanences"] })
  .use(authPlugin)
  .get("/", ({ query }) => shiftsService.list(query), {
    can: "shifts:read",
    query: t.Object({ eventId: t.Optional(t.String()), past: t.Optional(t.BooleanString()) }),
  })
  .post("/", ({ body }) => shiftsService.create(body), { can: "shifts:write", body: ShiftBody })
  .delete("/:id", ({ params, user }) => shiftsService.remove(params.id, user), { can: "shifts:write", params: idParams })
  .post("/:id/signup", ({ params, user }) => shiftsService.signUp(params.id, user), { can: "shifts:write", params: idParams })
  .delete("/:id/signup", ({ params, user }) => shiftsService.leave(params.id, user), { can: "shifts:write", params: idParams });
