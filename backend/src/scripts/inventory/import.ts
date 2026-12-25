import { prisma } from "#db/prisma";
import { recordMovement } from "#modules/stock/stock.ledger";
import { INVENTORY } from "./data.ts";

/** Ajoute les articles du relevé absents de la base. Ne touche jamais à un article existant. */
export async function importInventory(userId: string) {
  return prisma.$transaction(
    async (tx) => {
      let created = 0;
      for (const { quantity, ...data } of INVENTORY) {
        const { name, room, brand = null } = data;
        if (await tx.stockItem.findFirst({ where: { name, room, brand } })) continue;
        const item = await tx.stockItem.create({ data });
        await recordMovement(tx, item, { type: "IN", delta: quantity, userId, reason: "Inventaire initial" });
        created += 1;
      }
      return { created, skipped: INVENTORY.length - created };
    },
    { timeout: 30_000 },
  );
}
