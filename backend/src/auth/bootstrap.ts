import { env } from "#config/env";
import { activationService } from "#auth/activation.service";
import { prisma } from "#db/prisma";

/** Au démarrage : garantit que l'admin racine est whitelisté et peut se connecter. */
export async function bootstrapRootAdmin() {
  const email = env.rootAdminEmail;
  await prisma.whitelistEntry.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { email, role: "ADMIN", note: "Administrateur par défaut" },
  });
  if (!env.authProviders.includes("local")) return;
  const user = await prisma.user.findUnique({ where: { email } });
  // Un compte repris de l'ancien site a un microsoftId, inutilisable si Microsoft est désactivé.
  if (user?.passwordHash || (user?.microsoftId && env.authProviders.includes("microsoft"))) return;
  const { url } = await activationService.createLink(email);
  console.log(`\n[auth] ${email} n'a pas encore de mot de passe. Lien d'activation (72 h) :\n${url}\n`);
}
