import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import { audit } from "#modules/audit/audit.service";
import type { CountInput, MovementInput, StockFilterInput, StockItemInput, StockItemPatchInput } from "./stock.schemas.ts";
import { assertAvailable, loanedQuantity, lockItem, reconcileDetails, recordMovement } from "./stock.ledger.ts";

export const stockService = {
  async list({ archived = false, ...filter }: StockFilterInput & { archived?: boolean } = {}) {
    const [items, loans] = await Promise.all([
      prisma.stockItem.findMany({
        where: { ...filter, archivedAt: archived ? { not: null } : null },
        orderBy: [{ name: "asc" }, { brand: "asc" }],
      }),
      prisma.loan.groupBy({ by: ["itemId"], where: { returnedAt: null }, _sum: { quantity: true } }),
    ]);
    const loaned = new Map(loans.map((l) => [l.itemId, l._sum.quantity ?? 0]));
    return items.map((item) => {
      const loanedCount = loaned.get(item.id) ?? 0;
      return { ...item, loaned: loanedCount, available: item.quantity - loanedCount, isLow: item.quantity < item.minQuantity };
    });
  },

  async movements(itemId: string) {
    return prisma.stockMovement.findMany({
      where: { itemId },
      include: { user: { select: { name: true } }, event: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  async create({ initialQuantity, ...data }: StockItemInput, user: CurrentUser) {
    const details = reconcileDetails({}, data, initialQuantity);
    return prisma.$transaction(async (tx) => {
      const item = await tx.stockItem.create({ data: { ...data, ...details } });
      if (initialQuantity > 0) {
        await recordMovement(tx, item, { type: "IN", delta: initialQuantity, userId: user.id, reason: "Stock initial" });
      }
      await audit(user, { action: "create", entity: "stock", entityId: item.id, summary: `A ajouté l'article « ${item.name} »` }, tx);
      return { ...item, quantity: initialQuantity };
    });
  },

  async update(id: string, { archived, ...data }: StockItemPatchInput, user: CurrentUser) {
    return prisma.$transaction(async (tx) => {
      const current = await lockItem(tx, id);
      if (archived && (await loanedQuantity(tx, id)) > 0) throw conflict("Impossible d'archiver : des prêts sont en cours");
      const archivedAt = archived === undefined ? undefined : archived ? (current.archivedAt ?? new Date()) : null;
      const item = await tx.stockItem.update({ where: { id }, data: { ...data, ...reconcileDetails(current, data, current.quantity), archivedAt } });
      await audit(user, { action: "update", entity: "stock", entityId: id, summary: `A modifié l'article « ${item.name} »` }, tx);
      return item;
    });
  },

  async move(id: string, input: MovementInput, user: CurrentUser) {
    return prisma.$transaction(async (tx) => {
      const item = await lockItem(tx, id);
      if (item.archivedAt) throw badRequest("Cet article est archivé");
      if (input.type !== "IN") await assertAvailable(tx, item, input.quantity);
      return recordMovement(tx, item, {
        type: input.type,
        delta: input.type === "IN" ? input.quantity : -input.quantity,
        reason: input.reason,
        eventId: input.eventId,
        userId: user.id,
      }, input);
    });
  },

  counts() {
    return prisma.stockCount.findMany({
      include: {
        user: { select: { name: true } },
        lines: { include: { item: { select: { name: true, unit: true } } }, orderBy: { item: { name: "asc" } } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  },

  /**
   * Inventaire physique. `counted` porte sur ce qui est au local, donc on y rajoute les
   * prêts en cours. `expected` est la valeur affichée au moment du comptage : si le stock
   * a bougé entre-temps, on refuse plutôt que d'écraser le mouvement d'un autre membre.
   */
  async submitCount({ room, kind, note, lines }: CountInput, user: CurrentUser) {
    if (new Set(lines.map((l) => l.itemId)).size !== lines.length) throw badRequest("Un article est compté deux fois");
    return prisma.$transaction(
      async (tx) => {
        const count = await tx.stockCount.create({ data: { room, kind, note, userId: user.id } });
        let adjusted = 0;
        // Ordre de verrouillage stable pour éviter un interblocage entre deux inventaires.
        for (const line of lines.toSorted((a, b) => a.itemId.localeCompare(b.itemId))) {
          const item = await lockItem(tx, line.itemId);
          if (item.room !== room || (kind && item.kind !== kind)) {
            throw conflict(`« ${item.name} » a été déplacé hors de cet inventaire. Recharge la page.`);
          }
          const available = item.quantity - (await loanedQuantity(tx, item.id));
          if (available !== line.expected) {
            throw conflict(`« ${item.name} » a changé pendant l'inventaire (${line.expected} → ${available}). Recompte-le.`);
          }
          await tx.stockCountLine.create({
            data: { countId: count.id, itemId: item.id, expected: line.expected, counted: line.counted },
          });
          const delta = line.counted - available;
          if (delta !== 0) {
            adjusted += 1;
            await recordMovement(tx, item, { type: "COUNT", delta, userId: user.id, reason: note || "Inventaire" }, line);
          } else {
            await tx.stockItem.update({ where: { id: item.id }, data: reconcileDetails(item, line, item.quantity) });
          }
        }
        await audit(
          user,
          {
            action: "create",
            entity: "stock",
            entityId: count.id,
            summary: `A fait l'inventaire : ${lines.length} article(s) comptés, ${adjusted} écart(s)`,
          },
          tx,
        );
        return { id: count.id, counted: lines.length, adjusted };
      },
      { timeout: 30_000 },
    );
  },

  async remove(id: string, user: CurrentUser) {
    const item = await prisma.stockItem.findUnique({ where: { id }, include: { _count: { select: { loans: true } } } });
    if (!item) throw notFound("Article introuvable");
    if (item._count.loans > 0) throw conflict("Cet article a un historique de prêts : archive-le plutôt");
    await prisma.stockItem.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "stock", entityId: id, summary: `A supprimé l'article « ${item.name} »` });
    return { ok: true };
  },
};
