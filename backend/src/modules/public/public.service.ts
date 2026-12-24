import { prisma } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";

/**
 * Données servies sans connexion. Chaque requête liste ses champs (`select`) : une colonne
 * interne ajoutée plus tard au schéma ne peut pas se retrouver en ligne par accident.
 */
const publicEvent = {
  id: true,
  title: true,
  description: true,
  startsAt: true,
  endsAt: true,
  location: true,
  category: true,
  imageUrl: true,
  status: true,
  registrationOpen: true,
  capacity: true,
  _count: { select: { registrations: true } },
} as const;

export const publicService = {
  async events() {
    const now = new Date();
    const visible = { status: { not: "DRAFT" as const } };
    const [upcoming, past] = await Promise.all([
      prisma.event.findMany({ where: { ...visible, endsAt: { gte: now } }, orderBy: { startsAt: "asc" }, select: publicEvent }),
      prisma.event.findMany({ where: { ...visible, endsAt: { lt: now } }, orderBy: { startsAt: "desc" }, take: 12, select: publicEvent }),
    ]);
    return { upcoming, past };
  },

  async event(id: string) {
    const event = await prisma.event.findFirst({ where: { id, status: { not: "DRAFT" } }, select: publicEvent });
    if (!event) throw notFound("Événement introuvable");
    return event;
  },

  posts() {
    return prisma.post.findMany({
      where: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 30,
      select: { id: true, title: true, content: true, imageUrl: true, linkUrl: true, pinned: true, publishedAt: true },
    });
  },

  members() {
    return prisma.member.findMany({
      where: { isPublic: true, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, position: true, team: true, bio: true, photoUrl: true },
    });
  },

  memos() {
    return prisma.memo.findMany({
      where: { visibility: "PUBLIC" },
      orderBy: { meetingDate: "desc" },
      select: { id: true, title: true, meetingDate: true, content: true },
    });
  },

  async register(eventId: string, name: string, rawEmail: string) {
    const email = rawEmail.trim().toLowerCase();
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${eventId} FOR UPDATE`;
      const event = await tx.event.findUnique({ where: { id: eventId }, include: { _count: { select: { registrations: true } } } });
      if (!event || event.status !== "PUBLISHED") throw notFound("Événement introuvable");
      if (!event.registrationOpen || event.endsAt < new Date()) throw badRequest("Les inscriptions sont fermées");
      // Déjà inscrit : même réponse qu'une nouvelle inscription, pour ne pas révéler qui vient.
      if (await tx.eventRegistration.findUnique({ where: { eventId_email: { eventId, email } } })) return;
      if (event.capacity !== null && event._count.registrations >= event.capacity) throw conflict("L'événement est complet");
      await tx.eventRegistration.create({ data: { eventId, name: name.trim(), email } });
    });
    return { ok: true };
  },
};
