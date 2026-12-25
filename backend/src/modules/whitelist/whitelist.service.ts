import { env } from "#config/env";
import { activationService } from "#auth/activation.service";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import type { Role } from "#prisma";
import { audit } from "#modules/audit/audit.service";

async function findEditable(id: string, user: CurrentUser) {
  const entry = await prisma.whitelistEntry.findUnique({ where: { id } });
  if (!entry) throw notFound("Accès introuvable");
  if (entry.email === env.rootAdminEmail) throw badRequest("L'administrateur par défaut ne peut pas être modifié");
  // Évite de se verrouiller dehors par erreur ; un autre admin peut le faire.
  if (entry.email === user.email) throw badRequest("Tu ne peux pas modifier ton propre accès");
  return entry;
}

const activationLink = (email: string) =>
  env.authProviders.includes("local") ? activationService.createLink(email) : null;

export const whitelistService = {
  async list() {
    const entries = await prisma.whitelistEntry.findMany({ orderBy: { email: "asc" } });
    const users = await prisma.user.findMany({
      where: { email: { in: entries.map((e) => e.email) } },
      select: { email: true, name: true, passwordHash: true, microsoftId: true, lastLoginAt: true },
    });
    const byEmail = new Map(users.map((u) => [u.email, u]));
    return entries.map((entry) => {
      const account = byEmail.get(entry.email);
      return {
        ...entry,
        name: account?.name ?? null,
        lastLoginAt: account?.lastLoginAt ?? null,
        activated: !!(account?.passwordHash || (account?.microsoftId && env.authProviders.includes("microsoft"))),
        isRoot: entry.email === env.rootAdminEmail,
      };
    });
  },

  async add(input: { email: string; role: Role; note?: string | null }, user: CurrentUser) {
    const email = input.email.trim().toLowerCase();
    if (await prisma.whitelistEntry.findUnique({ where: { email } })) throw conflict("Cet email est déjà whitelisté");
    const entry = await prisma.whitelistEntry.create({
      data: { email, role: input.role, note: input.note, addedBy: user.name },
    });
    await audit(user, {
      action: "access",
      entity: "whitelist",
      entityId: entry.id,
      summary: `A donné l'accès ${input.role} à ${email}`,
    });
    return { entry, activation: await activationLink(email) };
  },

  async updateRole(id: string, role: Role, user: CurrentUser) {
    const entry = await findEditable(id, user);
    const updated = await prisma.whitelistEntry.update({ where: { id }, data: { role } });
    await audit(user, {
      action: "access",
      entity: "whitelist",
      entityId: id,
      summary: `A changé le rôle de ${entry.email} : ${entry.role} → ${role}`,
    });
    return updated;
  },

  /** Pour une première connexion ou un mot de passe oublié. */
  async createActivationLink(id: string, user: CurrentUser) {
    const entry = await prisma.whitelistEntry.findUnique({ where: { id } });
    if (!entry) throw notFound("Accès introuvable");
    // Sinon n'importe quel admin pourrait prendre la main sur le compte racine.
    if (entry.email === env.rootAdminEmail && user.email !== entry.email) {
      throw badRequest("Le lien de l'administrateur par défaut se génère depuis le serveur (bun run auth:invite)");
    }
    const activation = await activationLink(entry.email);
    if (!activation) throw badRequest("Connexion par mot de passe désactivée");
    await audit(user, {
      action: "access",
      entity: "whitelist",
      entityId: id,
      summary: `A généré un lien d'activation pour ${entry.email}`,
    });
    return activation;
  },

  async remove(id: string, user: CurrentUser) {
    const entry = await findEditable(id, user);
    await prisma.$transaction([
      prisma.whitelistEntry.delete({ where: { id } }),
      prisma.activationToken.deleteMany({ where: { email: entry.email } }),
      prisma.session.deleteMany({ where: { user: { email: entry.email } } }),
    ]);
    await audit(user, {
      action: "access",
      entity: "whitelist",
      entityId: id,
      summary: `A retiré l'accès de ${entry.email}`,
    });
    return { ok: true };
  },
};
