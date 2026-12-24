import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { Email, idParams, Nullable, OneOf, ShortText } from "#lib/schemas";
import { whitelistService } from "./whitelist.service.ts";

const Role = OneOf(["ADMIN", "TREASURER", "MEMBER"]);

export const whitelistController = new Elysia({ prefix: "/whitelist", tags: ["Whitelist"] })
  .use(authPlugin)
  .get("/", () => whitelistService.list(), { can: "whitelist:manage" })
  .post("/", ({ body, user }) => whitelistService.add(body, user), {
    can: "whitelist:manage",
    body: t.Object({ email: Email, role: Role, note: Nullable(ShortText) }),
  })
  .patch("/:id", ({ params, body, user }) => whitelistService.updateRole(params.id, body.role, user), {
    can: "whitelist:manage",
    params: idParams,
    body: t.Object({ role: Role }),
  })
  .post("/:id/activation", ({ params, user }) => whitelistService.createActivationLink(params.id, user), {
    can: "whitelist:manage",
    params: idParams,
  })
  .delete("/:id", ({ params, user }) => whitelistService.remove(params.id, user), {
    can: "whitelist:manage",
    params: idParams,
  });
