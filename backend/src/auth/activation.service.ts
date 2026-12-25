import { env } from "#config/env";
import { prisma } from "#db/prisma";
import { randomToken, sha256 } from "#lib/crypto";
import { badRequest } from "#lib/errors";

const TTL_MS = 1000 * 60 * 60 * 72;

/** "jean-luc.dupont1@epitech.eu" → "Jean-Luc Dupont", en attendant le nom fourni par Microsoft. */
export function nameFromEmail(email: string): string {
  return (email.split("@")[0] ?? email)
    .replace(/\d+/g, "")
    .split(/[._]/)
    .filter(Boolean)
    .map((part) => part.replace(/(^|-)(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase()))
    .join(" ");
}

export const activationService = {
  /** Crée un lien à usage unique ; les liens précédents de cette personne ne marchent plus. */
  async createLink(email: string): Promise<{ url: string; expiresAt: Date }> {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + TTL_MS);
    await prisma.$transaction([
      prisma.activationToken.deleteMany({ where: { email } }),
      prisma.activationToken.create({ data: { email, tokenHash: sha256(token), expiresAt } }),
    ]);
    // Dans le fragment (#) : il n'est jamais envoyé au serveur, donc absent des logs d'accès.
    return { url: `${env.appUrl}/activation#${token}`, expiresAt };
  },

  /** Définit le mot de passe et renvoie l'id de l'utilisateur, prêt à être connecté. */
  async redeem(token: string, password: string): Promise<string> {
    const passwordHash = await Bun.password.hash(password);
    return prisma.$transaction(async (tx) => {
      const tokenHash = sha256(token);
      const claimed = await tx.activationToken.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      const invalid = badRequest("Ce lien est invalide ou a expiré, demandes-en un nouveau à un admin");
      if (claimed.count !== 1) throw invalid;
      const { email } = await tx.activationToken.findUniqueOrThrow({ where: { tokenHash } });
      if (!(await tx.whitelistEntry.findUnique({ where: { email } }))) throw invalid;
      const user = await tx.user.upsert({
        where: { email },
        update: { passwordHash },
        create: { email, name: nameFromEmail(email), passwordHash },
      });
      // Une réinitialisation doit aussi éjecter une éventuelle session volée.
      await tx.session.deleteMany({ where: { userId: user.id } });
      return user.id;
    });
  },
};
