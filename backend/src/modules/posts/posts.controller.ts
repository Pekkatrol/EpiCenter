import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { idParams } from "#lib/schemas";
import { PostBody, PostPatch, postsService } from "./posts.service.ts";

export const postsController = new Elysia({ prefix: "/posts", tags: ["Posts"] })
  .use(authPlugin)
  .get("/", () => postsService.list(), { can: "posts:read" })
  .post("/", ({ body, user }) => postsService.create(body, user), { can: "posts:write", body: PostBody })
  .patch("/:id", ({ params, body, user }) => postsService.update(params.id, body, user), {
    can: "posts:write",
    params: idParams,
    body: PostPatch,
  })
  .delete("/:id", ({ params, user }) => postsService.remove(params.id, user), { can: "posts:write", params: idParams });
