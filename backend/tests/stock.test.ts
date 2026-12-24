import { beforeAll, describe, expect, test } from "bun:test";
import { call, inDays, prisma, signIn } from "./helpers.ts";

describe("stock et prêts", () => {
  let as: string;
  beforeAll(async () => {
    as = (await signIn("MEMBER")).token;
  });

  const createItem = async (initialQuantity: number, extra = {}) =>
    (await call("/stock", { as, body: { name: "Article", kind: "EQUIPMENT", category: "Test", unit: "pièce", minQuantity: 0, initialQuantity, ...extra } })).json;
  const quantity = async (id: string) => (await prisma.stockItem.findUniqueOrThrow({ where: { id } })).quantity;
  const ledger = async (id: string) => (await prisma.stockMovement.aggregate({ where: { itemId: id }, _sum: { delta: true } }))._sum.delta;

  test("des sorties simultanées ne rendent jamais le stock négatif", async () => {
    const item = await createItem(5);
    const results = await Promise.all(
      Array.from({ length: 10 }, () => call(`/stock/${item.id}/movements`, { as, body: { type: "OUT", quantity: 1 } })),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
    expect(await quantity(item.id)).toBe(0);
    expect(await ledger(item.id)).toBe(0);
  });

  test("la quantité ne se modifie pas en éditant l'article", async () => {
    const item = await createItem(3);
    await call(`/stock/${item.id}`, { method: "PATCH", as, body: { name: "Renommé", quantity: 999 } });
    expect(await quantity(item.id)).toBe(3);
  });

  test("un prêt bloque le matériel, et une perte au retour sort du stock", async () => {
    const item = await createItem(4);
    const body = { itemId: item.id, quantity: 3, borrowerName: "Bob", dueAt: inDays(3) };
    const loan = await call("/loans", { as, body });
    expect(loan.status).toBe(200);
    expect((await call("/loans", { as, body })).status).toBe(409);
    expect((await call(`/stock/${item.id}/movements`, { as, body: { type: "OUT", quantity: 2 } })).status).toBe(409);

    expect((await call(`/loans/${loan.json.id}/return`, { as, body: { lostQuantity: 4 } })).status).toBe(400);
    expect((await call(`/loans/${loan.json.id}/return`, { as, body: { lostQuantity: 1 } })).status).toBe(200);
    expect((await call(`/loans/${loan.json.id}/return`, { as, body: { lostQuantity: 1 } })).status).toBe(409);
    expect(await quantity(item.id)).toBe(3);
    expect((await call(`/stock/${item.id}`, { method: "DELETE", as })).status).toBe(409);
  });

  test("l'inventaire ajuste les écarts et tient compte des prêts", async () => {
    const item = await createItem(10);
    await call("/loans", { as, body: { itemId: item.id, quantity: 2, borrowerName: "Bob", dueAt: inDays(1) } });
    // 8 attendus au local, 7 trouvés : il en manque 1, les 2 prêtés restent à nous.
    const count = await call("/stock/counts", { as, body: { lines: [{ itemId: item.id, expected: 8, counted: 7 }] } });
    expect(count.json).toMatchObject({ counted: 1, adjusted: 1 });
    expect(await quantity(item.id)).toBe(9);
    expect(await ledger(item.id)).toBe(9);
  });

  test("un inventaire périmé est refusé en bloc", async () => {
    const [a, b] = [await createItem(5), await createItem(5)];
    await call(`/stock/${b.id}/movements`, { as, body: { type: "OUT", quantity: 1 } });
    const lines = [{ itemId: a.id, expected: 5, counted: 1 }, { itemId: b.id, expected: 5, counted: 5 }];
    expect((await call("/stock/counts", { as, body: { lines } })).status).toBe(409);
    expect(await quantity(a.id)).toBe(5);
  });
});
