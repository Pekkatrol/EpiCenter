import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { idParams } from "#lib/schemas";
import { LoanBody, loansService, ReturnBody } from "./loans.service.ts";

export const loansController = new Elysia({ prefix: "/loans", tags: ["Prêts"] })
  .use(authPlugin)
  .get("/", () => loansService.list(), { can: "loans:read" })
  .post("/", ({ body, user }) => loansService.create(body, user), { can: "loans:write", body: LoanBody })
  .post("/:id/return", ({ params, body, user }) => loansService.markReturned(params.id, body.lostQuantity, user), {
    can: "loans:write",
    params: idParams,
    body: ReturnBody,
  });
