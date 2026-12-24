import type { Tx } from "#db/prisma";
import { conflict, notFound } from "#lib/errors";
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

type Movement = { type: MovementType; delta: number; userId: string; reason?: string | null; eventId?: string | null };

/** Seul point d'écriture de StockItem.quantity. L'article doit avoir été verrouillé. */
export async function recordMovement(tx: Tx, item: StockItem, movement: Movement) {
  const quantityAfter = item.quantity + movement.delta;
  if (quantityAfter < 0) throw conflict(`Le stock de « ${item.name} » deviendrait négatif`);
  await tx.stockItem.update({ where: { id: item.id }, data: { quantity: quantityAfter } });
  return tx.stockMovement.create({ data: { ...movement, itemId: item.id, quantityAfter } });
}
