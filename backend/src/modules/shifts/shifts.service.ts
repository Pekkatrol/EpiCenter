import { t, type Static } from "elysia";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import { DateTime, Nullable, ShortText, Title } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

export const ShiftBody = t.Object({
  title: Title,
  startsAt: DateTime,
  endsAt: DateTime,
  slots: t.Integer({ minimum: 1, maximum: 100 }),
  location: Nullable(ShortText),
  eventId: Nullable(t.String()),
});

const include = {
  event: { select: { id: true, title: true } },
  signups: { select: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
} as const;

export const shiftsService = {
  list({ eventId, past }: { eventId?: string; past?: boolean }) {
    return prisma.shift.findMany({
      where: { eventId, endsAt: past || eventId ? undefined : { gte: new Date() } },
      include,
      orderBy: { startsAt: past ? "desc" : "asc" },
      take: 200,
    });
  },

  create(input: Static<typeof ShiftBody>) {
    if (input.endsAt <= input.startsAt) throw badRequest("La fin doit être après le début");
    return prisma.shift.create({ data: input, include });
  },

  async signUp(shiftId: string, user: CurrentUser) {
    await prisma.$transaction(async (tx) => {
      // Verrou : deux personnes ne peuvent pas prendre la dernière place en même temps.
      await tx.$queryRaw`SELECT "id" FROM "Shift" WHERE "id" = ${shiftId} FOR UPDATE`;
      const shift = await tx.shift.findUnique({ where: { id: shiftId }, include: { signups: true } });
      if (!shift) throw notFound("Créneau introuvable");
      if (shift.endsAt < new Date()) throw badRequest("Ce créneau est passé");
      if (shift.signups.some((s) => s.userId === user.id)) return;
      if (shift.signups.length >= shift.slots) throw conflict("Ce créneau est complet");
      await tx.shiftSignup.create({ data: { shiftId, userId: user.id } });
    });
    return { ok: true };
  },

  async leave(shiftId: string, user: CurrentUser) {
    await prisma.shiftSignup.deleteMany({ where: { shiftId, userId: user.id } });
    return { ok: true };
  },

  async remove(id: string, user: CurrentUser) {
    const shift = await prisma.shift.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "shift", entityId: id, summary: `A supprimé le créneau « ${shift.title} »` });
    return { ok: true };
  },
};
