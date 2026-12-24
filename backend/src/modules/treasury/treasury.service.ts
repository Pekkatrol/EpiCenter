import { t, type Static } from "elysia";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { DateTime, Nullable, PositiveInt, ShortText, Title, Url } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

export const TransactionBody = t.Object({
  type: t.UnionEnum(["INCOME", "EXPENSE"]),
  label: Title,
  amountCents: PositiveInt,
  category: Title,
  occurredAt: DateTime,
  advancedBy: Nullable(ShortText),
  reimbursement: t.UnionEnum(["NONE", "PENDING", "DONE"]),
  receiptUrl: Nullable(Url),
  eventId: Nullable(t.String()),
});
export const TransactionPatch = t.Partial(TransactionBody);

const euros = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

export const treasuryService = {
  list() {
    return prisma.transaction.findMany({
      include: { event: { select: { id: true, title: true } }, createdBy: { select: { name: true } } },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    });
  },

  async summary() {
    const [totals, pending] = await Promise.all([
      prisma.transaction.groupBy({ by: ["type"], _sum: { amountCents: true } }),
      prisma.transaction.aggregate({ where: { reimbursement: "PENDING" }, _sum: { amountCents: true }, _count: true }),
    ]);
    const total = (type: "INCOME" | "EXPENSE") => totals.find((x) => x.type === type)?._sum.amountCents ?? 0;
    return {
      incomeCents: total("INCOME"),
      expenseCents: total("EXPENSE"),
      balanceCents: total("INCOME") - total("EXPENSE"),
      pendingReimbursementCents: pending._sum.amountCents ?? 0,
      pendingReimbursementCount: pending._count,
    };
  },

  async create(input: Static<typeof TransactionBody>, user: CurrentUser) {
    const transaction = await prisma.transaction.create({ data: { ...input, createdById: user.id } });
    await audit(user, { action: "create", entity: "treasury", entityId: transaction.id, summary: `A saisi « ${input.label} » (${euros(input.amountCents)})` });
    return transaction;
  },

  async update(id: string, input: Static<typeof TransactionPatch>, user: CurrentUser) {
    const transaction = await prisma.transaction.update({ where: { id }, data: input });
    await audit(user, { action: "update", entity: "treasury", entityId: id, summary: `A modifié « ${transaction.label} » (${euros(transaction.amountCents)})` });
    return transaction;
  },

  async remove(id: string, user: CurrentUser) {
    const transaction = await prisma.transaction.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "treasury", entityId: id, summary: `A supprimé « ${transaction.label} » (${euros(transaction.amountCents)})` });
    return { ok: true };
  },
};
