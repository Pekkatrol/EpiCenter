/** Données de démonstration, pour le développement uniquement. Sans effet si déjà lancé. */
import { nameFromEmail } from "#auth/activation.service";
import { env } from "#config/env";
import { prisma } from "#db/prisma";
import { importInventory } from "./inventory/import.ts";

const DEV_PASSWORD = "epicenter-dev";

if (env.isProd) {
  console.error("Seed refusé en production : il crée un compte au mot de passe connu.");
  process.exit(1);
}

const at = (days: number, hour = 18, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minutes, 0, 0);
  return date;
};

const email = env.rootAdminEmail;
await prisma.whitelistEntry.upsert({
  where: { email },
  update: {},
  create: { email, role: "ADMIN", note: "Administrateur par défaut" },
});
const existing = await prisma.user.findUnique({ where: { email } });
const passwordHash = existing?.passwordHash ?? (await Bun.password.hash(DEV_PASSWORD));
const admin = await prisma.user.upsert({
  where: { email },
  update: { passwordHash },
  create: { email, name: nameFromEmail(email), passwordHash },
});
const createdById = admin.id;

if ((await prisma.stockItem.count()) + (await prisma.event.count()) > 0) {
  console.log("[seed] Données déjà présentes.");
  process.exit(0);
}

const party = await prisma.event.create({
  data: {
    title: "Soirée jeux de société",
    description: "Une soirée détente autour de jeux de plateau et de pizzas.\nViens avec tes jeux si tu veux !",
    startsAt: at(9, 18, 30), endsAt: at(9, 23), location: "Foyer", category: "Soirée",
    status: "PUBLISHED", registrationOpen: true, capacity: 40, budgetCents: 15_000, createdById,
    registrations: { create: [{ name: "Camille Exemple", email: "camille@example.com" }, { name: "Alex Exemple", email: "alex@example.com" }] },
    tasks: {
      create: [
        { title: "Commander les pizzas", dueAt: at(8, 12), priority: "HIGH", assigneeId: admin.id, createdById },
        { title: "Créer l'affiche", dueAt: at(3, 18), status: "DOING", createdById },
        { title: "Réserver le foyer", status: "DONE", createdById },
      ],
    },
    shifts: {
      create: [
        { title: "Installation", startsAt: at(9, 17), endsAt: at(9, 18, 30), slots: 3 },
        { title: "Bar", startsAt: at(9, 18, 30), endsAt: at(9, 21), slots: 2, signups: { create: { userId: admin.id } } },
        { title: "Rangement", startsAt: at(9, 22, 30), endsAt: at(10, 0), slots: 4 },
      ],
    },
  },
});
await prisma.event.create({
  data: {
    title: "Tournoi Smash Bros", description: "Tournoi en double élimination.", startsAt: at(23, 14), endsAt: at(23, 19),
    location: "Salle Pacman", category: "Tournoi", status: "DRAFT", createdById,
  },
});
await prisma.shift.create({ data: { title: "Permanence au local", startsAt: at(2, 12), endsAt: at(2, 14), slots: 2, location: "Local BDE" } });

await importInventory(admin.id);

await prisma.post.create({
  data: {
    title: "Soirée jeux : les inscriptions sont ouvertes", content: "40 places, premier arrivé premier servi.",
    status: "PUBLISHED", publishedAt: new Date(), pinned: true, eventId: party.id, linkUrl: `/evenements/${party.id}`, createdById,
  },
});
await prisma.message.create({
  data: { kind: "SUGGESTION", name: "Camille Exemple", subject: "Un babyfoot au foyer ?", content: "Ce serait cool d'en avoir un pour les pauses." },
});
await prisma.transaction.createMany({
  data: [
    { type: "INCOME", label: "Subvention (exemple)", amountCents: 80_000, category: "Subvention", occurredAt: at(-30), createdById },
    { type: "EXPENSE", label: "Courses boissons", amountCents: 6_430, category: "Courses", occurredAt: at(-5), advancedBy: "Aryan", reimbursement: "PENDING", createdById },
  ],
});
await prisma.memo.create({
  data: { title: "Réunion de rentrée (exemple)", meetingDate: at(-7), content: "Ordre du jour :\n- Bilan des stocks\n- Calendrier des soirées", createdById },
});
console.log(`[seed] Données de démo créées. Connexion : ${email} / ${DEV_PASSWORD}`);
process.exit(0);
