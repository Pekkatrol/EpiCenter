import { t, type Static } from "elysia";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import { DateTime, NonNegativeInt, Nullable, PositiveInt, ShortText, Title } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";
import { assertAvailable, lockItem, recordMovement } from "#modules/stock/stock.ledger";

export const LoanBody = t.Object({
  itemId: t.String(),
  quantity: PositiveInt,
  borrowerName: Title,
  borrowerContact: Nullable(ShortText),
  dueAt: DateTime,
  note: Nullable(ShortText),
  eventId: Nullable(t.String()),
});
export const ReturnBody = t.Object({ lostQuantity: NonNegativeInt });

export const loansService = {
  list() {
    return prisma.loan.findMany({
      include: {
        item: { select: { name: true, unit: true } },
        createdBy: { select: { name: true } },
        event: { select: { id: true, title: true } },
      },
      orderBy: [{ returnedAt: { sort: "desc", nulls: "first" } }, { dueAt: "asc" }],
      take: 300,
    });
  },

  async create(input: Static<typeof LoanBody>, user: CurrentUser) {
    return prisma.$transaction(async (tx) => {
      const item = await lockItem(tx, input.itemId);
      if (item.archivedAt) throw badRequest("Cet article est archivé");
      await assertAvailable(tx, item, input.quantity);
      const loan = await tx.loan.create({ data: { ...input, createdById: user.id } });
      await audit(
        user,
        { action: "create", entity: "loan", entityId: loan.id, summary: `A prêté ${input.quantity} × ${item.name} à ${input.borrowerName}` },
        tx,
      );
      return loan;
    });
  },

  /** Clôt le prêt ; ce qui n'est pas revenu sort du stock en « perte ». */
  async markReturned(id: string, lostQuantity: number, user: CurrentUser) {
    return prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({ where: { id } });
      if (!loan) throw notFound("Prêt introuvable");
      const item = await lockItem(tx, loan.itemId);
      if (lostQuantity > loan.quantity) throw badRequest("Plus de pertes que d'articles prêtés");
      const closed = await tx.loan.updateMany({ where: { id, returnedAt: null }, data: { returnedAt: new Date(), lostQuantity } });
      if (closed.count !== 1) throw conflict("Ce prêt est déjà rendu");
      if (lostQuantity > 0) {
        await recordMovement(tx, item, {
          type: "LOSS",
          delta: -lostQuantity,
          userId: user.id,
          eventId: loan.eventId,
          reason: `Non rendu par ${loan.borrowerName}`,
        });
      }
      await audit(
        user,
        { action: "update", entity: "loan", entityId: id, summary: `Retour de ${item.name} par ${loan.borrowerName}${lostQuantity ? ` (${lostQuantity} perdu)` : ""}` },
        tx,
      );
      return { ok: true };
    });
  },
};
