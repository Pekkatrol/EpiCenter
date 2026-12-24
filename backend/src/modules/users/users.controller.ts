import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { prisma } from "#db/prisma";

/** Comptes ayant encore accès au back office, pour les listes « assigné à ». */
export const usersController = new Elysia({ prefix: "/users", tags: ["Utilisateurs"] })
  .use(authPlugin)
  .get(
    "/",
    async () => {
      const access = await prisma.whitelistEntry.findMany({ select: { email: true } });
      return prisma.user.findMany({
        where: { email: { in: access.map((a) => a.email) } },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      });
    },
    { signedIn: true },
  );
