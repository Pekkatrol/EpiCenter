import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { idParams, ShortText, Title } from "#lib/schemas";
import { pollsService } from "./polls.service.ts";

export const pollsController = new Elysia({ prefix: "/polls", tags: ["Sondages"] })
  .use(authPlugin)
  .get("/", ({ user }) => pollsService.list(user), { can: "polls:read" })
  .post("/", ({ body, user }) => pollsService.create(body.question, body.options, user), {
    can: "polls:write",
    body: t.Object({ question: Title, options: t.Array(ShortText, { minItems: 2, maxItems: 10 }) }),
  })
  .post("/:id/vote", ({ params, body, user }) => pollsService.vote(params.id, body.optionId, user), {
    can: "polls:read",
    params: idParams,
    body: t.Object({ optionId: t.String() }),
  })
  .patch("/:id", ({ params, body }) => pollsService.setClosed(params.id, body.closed), {
    can: "polls:write",
    params: idParams,
    body: t.Object({ closed: t.Boolean() }),
  })
  .delete("/:id", ({ params, user }) => pollsService.remove(params.id, user), { can: "polls:write", params: idParams });
