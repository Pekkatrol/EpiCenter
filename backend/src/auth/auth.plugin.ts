import { Elysia } from "elysia";
import { hasPermission, type Permission } from "#auth/permissions";
import { resolveSession, SESSION_COOKIE } from "#auth/session";
import { forbidden, unauthorized } from "#lib/errors";

/**
 * Protège une route et fournit `user` au handler :
 *   .get("/", ({ user }) => …, { can: "stock:read" })
 *   .get("/me", ({ user }) => …, { signedIn: true })
 */
export const authPlugin = new Elysia({ name: "auth" }).macro({
  signedIn: {
    async resolve({ cookie }) {
      const user = await resolveSession(cookie[SESSION_COOKIE]?.value);
      if (!user) throw unauthorized();
      return { user };
    },
  },
  can: (permission: Permission) => ({
    async resolve({ cookie }) {
      const user = await resolveSession(cookie[SESSION_COOKIE]?.value);
      if (!user) throw unauthorized();
      if (!hasPermission(user.role, permission)) throw forbidden();
      return { user };
    },
  }),
});
