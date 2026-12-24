import type { Tx } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import type { MovementType, StockItem } from "#prisma";

/** Verrouille l'article jusqu'à la fin de la transaction : pas de double sortie simultanée. */
export async function lockItem(tx: Tx, itemId: string): Promise<StockItem> {
  await tx.$queryRaw`SELECT "id" FROM "StockItem" WHERE "id" = ${itemId} FOR UPDATE`;
  const item = await tx.stockItem.findUnique({ where: { id: itemId } });
  if (!item) throw notFound("Article introuvable");
  return item;
}

export async function loanedQuantity(tx: Tx, itemId: string): Promise<number> {
  const { _sum } = await tx.loan.aggregate({ where: { itemId, returnedAt: null }, _sum: { quantity: true } });
  return _sum.quantity ?? 0;
}

/** Quantité physiquement au local : le matériel prêté nous appartient mais n'y est pas. */
export async function assertAvailable(tx: Tx, item: StockItem, quantity: number) {
  const available = item.quantity - (await loanedQuantity(tx, item.id));
  if (quantity > available) throw conflict(`Stock insuffisant : ${available} ${item.unit} disponible(s) pour « ${item.name} »`);
}

type Details = { pieceCount?: number | null; openedCount?: number | null };

/**
 * Accorde « ouverts » et « à l'unité » avec une quantité : une valeur saisie doit être
 * cohérente, une valeur déjà connue est ramenée à ce qui reste.
 */
export function reconcileDetails(current: Details, input: Details, quantity: number) {
  if (input.openedCount != null && input.openedCount > quantity) {
    throw badRequest(`${input.openedCount} ouvert(s) pour ${quantity} en stock : impossible`);
  }
  const openedCount = input.openedCount !== undefined ? input.openedCount : (current.openedCount ?? null);
  const pieceCount = input.pieceCount !== undefined ? input.pieceCount : (current.pieceCount ?? null);
  return {
    openedCount: openedCount === null ? null : Math.min(openedCount, quantity),
    pieceCount: pieceCount === null || quantity > 0 ? pieceCount : 0,
  };
}

type Movement = { type: MovementType; delta: number; userId: string; reason?: string | null; eventId?: string | null };

/** Seul point d'écriture de StockItem.quantity. L'article doit avoir été verrouillé. */
export async function recordMovement(tx: Tx, item: StockItem, movement: Movement, details: Details = {}) {
  const quantityAfter = item.quantity + movement.delta;
  if (quantityAfter < 0) throw conflict(`Le stock de « ${item.name} » deviendrait négatif`);
  await tx.stockItem.update({ where: { id: item.id }, data: { quantity: quantityAfter, ...reconcileDetails(item, details, quantityAfter) } });
  return tx.stockMovement.create({ data: { ...movement, itemId: item.id, quantityAfter } });
}
