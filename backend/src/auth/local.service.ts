import { prisma } from "#db/prisma";
import { badRequest, unauthorized } from "#lib/errors";
import { createRateLimiter } from "#lib/rate-limit";

const perAccount = createRateLimiter({ max: 8, windowMs: 15 * 60_000 });
const perIp = createRateLimiter({ max: 40, windowMs: 15 * 60_000 });
const dummyHash = Bun.password.hash("mot-de-passe-inexistant");

export const localAuthService = {
  async login(rawEmail: string, password: string, ip: string): Promise<string> {
    const email = rawEmail.trim().toLowerCase();
    perIp.consume(ip);
    perAccount.consume(`${ip}:${email}`);

    const [user, access] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.whitelistEntry.findUnique({ where: { email } }),
    ]);
    // Toujours vérifier un hash et répondre pareil : on ne révèle pas quels comptes existent.
    const valid = await Bun.password.verify(password, user?.passwordHash ?? (await dummyHash));
    if (!valid || !user?.passwordHash || !access) throw unauthorized("Email ou mot de passe incorrect");

    perAccount.reset(`${ip}:${email}`);
    return user.id;
  },

  async changePassword(userId: string, current: string, next: string) {
    perAccount.consume(userId);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.passwordHash || !(await Bun.password.verify(current, user.passwordHash))) {
      throw badRequest("Mot de passe actuel incorrect");
    }
    const passwordHash = await Bun.password.hash(next);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      prisma.session.deleteMany({ where: { userId } }),
    ]);
  },
};
