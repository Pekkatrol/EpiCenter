/** Lien d'activation depuis le serveur : bun run auth:invite prenom.nom@epitech.eu */
import { activationService } from "#auth/activation.service";
import { prisma } from "#db/prisma";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage : bun run auth:invite <email>");
  process.exit(1);
}
if (!(await prisma.whitelistEntry.findUnique({ where: { email } }))) {
  console.error(`${email} n'est pas dans la whitelist : ajoute-le d'abord depuis le back office.`);
  process.exit(1);
}
const { url, expiresAt } = await activationService.createLink(email);
console.log(`Lien pour ${email}, valable jusqu'au ${expiresAt.toLocaleString("fr-FR")} :\n${url}`);
await prisma.$disconnect();
