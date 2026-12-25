import { env } from "#config/env";
import { prisma } from "#db/prisma";
import { randomToken, sha256 } from "#lib/crypto";
import type { RoleName } from "#auth/permissions";

export const SESSION_COOKIE = "epicenter_session";
const TTL_SECONDS = 60 * 60 * 24 * 7;

export type CurrentUser = { id: string; email: string; name: string; role: RoleName; hasPassword: boolean };

export async function createSession(userId: string): Promise<string> {
  const token = randomToken();
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.session.create({
      data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TTL_SECONDS * 1000) },
    }),
    prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } }),
  ]);
  return token;
}

/**
 * Le rôle est relu dans la whitelist à chaque requête : retirer quelqu'un ou changer
 * son rôle prend effet immédiatement, sans attendre l'expiration de sa session.
 */
export async function resolveSession(token: unknown): Promise<CurrentUser | null> {
  if (typeof token !== "string" || !token) return null;
  const session = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  const { user } = session;
  const access = await prisma.whitelistEntry.findUnique({ where: { email: user.email } });
  if (!access) return null;
  return { id: user.id, email: user.email, name: user.name, role: access.role, hasPassword: !!user.passwordHash };
}

export async function destroySession(token: unknown) {
  if (typeof token === "string" && token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
}

const cookieBase = {
  httpOnly: true,
  secure: env.appUrl.startsWith("https://"),
  // "lax" et non "strict" : sinon le cookie n'est pas envoyé au retour de Microsoft.
  sameSite: "lax" as const,
  path: "/",
};

export const sessionCookie = (token: string) => ({ ...cookieBase, value: token, maxAge: TTL_SECONDS });
export const oauthCookie = (value: string) => ({ ...cookieBase, value, maxAge: 600 });
export const expiredCookie = () => ({ ...cookieBase, value: "", maxAge: 0 });
