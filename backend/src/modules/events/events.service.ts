import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, notFound } from "#lib/errors";
import { audit } from "#modules/audit/audit.service";
import type { EventInput, EventPatchInput } from "./events.schemas.ts";

function assertDates(startsAt: Date, endsAt: Date) {
  if (endsAt < startsAt) throw badRequest("La fin doit être après le début");
}

export const eventsService = {
  list() {
    return prisma.event.findMany({
      orderBy: { startsAt: "desc" },
      include: { _count: { select: { registrations: true, tasks: true, shifts: true } } },
    });
  },

  /** Tout ce qu'il faut pour piloter un événement depuis une seule page. */
  async get(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        createdBy: { select: { name: true } },
        registrations: { orderBy: { createdAt: "asc" } },
        posts: { select: { id: true, title: true, status: true, publishedAt: true }, orderBy: { createdAt: "desc" } },
        transactions: { orderBy: { occurredAt: "desc" } },
        movements: {
          where: { type: { in: ["OUT", "LOSS"] } },
          include: { item: { select: { name: true, unit: true } } },
          orderBy: { createdAt: "desc" },
        },
        loans: { include: { item: { select: { name: true, unit: true } } }, orderBy: { dueAt: "asc" } },
      },
    });
    if (!event) throw notFound("Événement introuvable");
    return event;
  },

  async create(input: EventInput, user: CurrentUser) {
    assertDates(input.startsAt, input.endsAt);
    const event = await prisma.event.create({ data: { ...input, createdById: user.id } });
    await audit(user, { action: "create", entity: "event", entityId: event.id, summary: `A créé l'événement « ${event.title} »` });
    return event;
  },

  async update(id: string, input: EventPatchInput, user: CurrentUser) {
    const current = await prisma.event.findUnique({ where: { id } });
    if (!current) throw notFound("Événement introuvable");
    assertDates(input.startsAt ?? current.startsAt, input.endsAt ?? current.endsAt);
    const event = await prisma.event.update({ where: { id }, data: input });
    await audit(user, { action: "update", entity: "event", entityId: id, summary: `A modifié l'événement « ${event.title} »` });
    return event;
  },

  /** Copie la fiche, les tâches et les créneaux (décalés) : utile pour une soirée récurrente. */
  async duplicate(id: string, startsAt: Date, user: CurrentUser) {
    const source = await prisma.event.findUnique({ where: { id }, include: { tasks: true, shifts: true } });
    if (!source) throw notFound("Événement introuvable");
    const offset = startsAt.getTime() - source.startsAt.getTime();
    const shift = (date: Date) => new Date(date.getTime() + offset);
    const event = await prisma.event.create({
      data: {
        title: source.title,
        description: source.description,
        location: source.location,
        category: source.category,
        imageUrl: source.imageUrl,
        capacity: source.capacity,
        budgetCents: source.budgetCents,
        startsAt,
        endsAt: shift(source.endsAt),
        createdById: user.id,
        tasks: {
          create: source.tasks.map((task) => ({
            title: task.title,
            description: task.description,
            priority: task.priority,
            assigneeId: task.assigneeId,
            dueAt: task.dueAt && shift(task.dueAt),
            createdById: user.id,
          })),
        },
        shifts: {
          create: source.shifts.map((s) => ({
            title: s.title,
            location: s.location,
            slots: s.slots,
            startsAt: shift(s.startsAt),
            endsAt: shift(s.endsAt),
          })),
        },
      },
    });
    await audit(user, { action: "create", entity: "event", entityId: event.id, summary: `A dupliqué l'événement « ${event.title} »` });
    return event;
  },

  async remove(id: string, user: CurrentUser) {
    const event = await prisma.event.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "event", entityId: id, summary: `A supprimé l'événement « ${event.title} »` });
    return { ok: true };
  },

  setCheckIn(eventId: string, registrationId: string, checkedIn: boolean) {
    return prisma.eventRegistration.update({
      where: { id: registrationId, eventId },
      data: { checkedInAt: checkedIn ? new Date() : null },
    });
  },

  async removeRegistration(eventId: string, registrationId: string, user: CurrentUser) {
    const registration = await prisma.eventRegistration.delete({ where: { id: registrationId, eventId } });
    await audit(user, { action: "delete", entity: "event", entityId: eventId, summary: `A désinscrit ${registration.name}` });
    return { ok: true };
  },
};
