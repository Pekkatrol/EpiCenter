import { Elysia } from "elysia";
import { authController } from "#auth/auth.controller";
import { prisma } from "#db/prisma";
import { httpPlugin } from "#lib/http.plugin";
import { modules } from "#modules/index";

/** L'application sans écoute réseau : importée par server.ts, les tests et le typage du front. */
export const app = new Elysia({ prefix: "/api" })
  .use(httpPlugin)
  .get("/health", async () => {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "ok" };
  })
  .use(authController)
  .use(modules);

export type App = typeof app;
