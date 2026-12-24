import { beforeAll, describe, expect, test } from "bun:test";
import { call, inDays, prisma, signIn } from "./helpers.ts";

describe("stock et prêts", () => {
  let as: string;
  beforeAll(async () => {
    as = (await signIn("MEMBER")).token;
  });

  const createItem = async (initialQuantity: number, extra = {}) =>
    (await call("/stock", { as, body: { name: "Article", room: "LOCAL_BDE", kind: "EQUIPMENT", category: "Test", unit: "pièce", minQuantity: 0, initialQuantity, ...extra } })).json;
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

  test("modifier un champ ne touche pas aux autres", async () => {
    const item = await createItem(1, { room: "LOCAL_4EME", kind: "DECORATION" });
    await call(`/stock/${item.id}`, { method: "PATCH", as, body: { archived: true } });
    const saved = await prisma.stockItem.findUniqueOrThrow({ where: { id: item.id } });
    expect(saved).toMatchObject({ room: "LOCAL_4EME", kind: "DECORATION" });
    const task = await prisma.task.create({ data: { title: "T", status: "DONE", priority: "HIGH", createdById: (await prisma.user.findFirstOrThrow()).id } });
    await call(`/tasks/${task.id}`, { method: "PATCH", as, body: { title: "T2" } });
    expect(await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).toMatchObject({ title: "T2", status: "DONE", priority: "HIGH" });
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
    const count = await call("/stock/counts", { as, body: { room: "LOCAL_BDE", lines: [{ itemId: item.id, expected: 8, counted: 7 }] } });
    expect(count.json).toMatchObject({ counted: 1, adjusted: 1 });
    expect(await quantity(item.id)).toBe(9);
    expect(await ledger(item.id)).toBe(9);
  });

  test("un inventaire périmé est refusé en bloc", async () => {
    const [a, b] = [await createItem(5), await createItem(5)];
    await call(`/stock/${b.id}/movements`, { as, body: { type: "OUT", quantity: 1 } });
    const lines = [{ itemId: a.id, expected: 5, counted: 1 }, { itemId: b.id, expected: 5, counted: 5 }];
    expect((await call("/stock/counts", { as, body: { room: "LOCAL_BDE", lines } })).status).toBe(409);
    expect(await quantity(a.id)).toBe(5);
  });

  const details = (id: string) => prisma.stockItem.findUniqueOrThrow({ where: { id }, select: { pieceCount: true, openedCount: true } });

  test("les champs facultatifs le restent, et « ouverts » ne dépasse jamais le stock", async () => {
    const plain = await createItem(2);
    expect(plain).toMatchObject({ brand: null, pieceCount: null, openedCount: null, purchasedAt: null, expiresAt: null });
    const invalid = { name: "Sucre", room: "LOCAL_BDE", kind: "FOOD", category: "Test", unit: "paquet", minQuantity: 0, initialQuantity: 2, openedCount: 3 };
    expect((await call("/stock", { as, body: invalid })).status).toBe(400);

    const sugar = await createItem(3, { kind: "FOOD", openedCount: 2, pieceCount: 30 });
    expect((await call(`/stock/${sugar.id}`, { method: "PATCH", as, body: { openedCount: 4 } })).status).toBe(400);
    await call(`/stock/${sugar.id}/movements`, { as, body: { type: "OUT", quantity: 2, pieceCount: 10 } });
    expect(await details(sugar.id)).toEqual({ pieceCount: 10, openedCount: 1 });
    await call(`/stock/${sugar.id}/movements`, { as, body: { type: "OUT", quantity: 1 } });
    expect(await details(sugar.id)).toEqual({ pieceCount: 0, openedCount: 0 });
  });

  test("les locaux et les types sont séparés, à la lecture comme au comptage", async () => {
    const [food, tree] = [await createItem(4, { kind: "FOOD", pieceCount: 40 }), await createItem(1, { kind: "DECORATION", room: "LOCAL_4EME" })];
    const ids = async (query: string) => (await call(`/stock${query}`, { as })).json.map((i: { id: string }) => i.id);
    expect(await ids("?room=LOCAL_4EME")).toEqual([tree.id]);
    expect(await ids("?room=LOCAL_BDE&kind=FOOD")).toContain(food.id);
    expect(await ids("?room=LOCAL_BDE&kind=EQUIPMENT")).not.toContain(food.id);

    const line = { itemId: food.id, expected: 4, counted: 4, openedCount: 1, pieceCount: 35 };
    expect((await call("/stock/counts", { as, body: { room: "LOCAL_4EME", lines: [line] } })).status).toBe(409);
    expect((await call("/stock/counts", { as, body: { room: "LOCAL_BDE", kind: "EQUIPMENT", lines: [line] } })).status).toBe(409);
    // Quantité conforme : aucun mouvement, mais le détail est mis à jour.
    expect((await call("/stock/counts", { as, body: { room: "LOCAL_BDE", kind: "FOOD", lines: [line] } })).json).toMatchObject({ adjusted: 0 });
    expect(await details(food.id)).toEqual({ pieceCount: 35, openedCount: 1 });
    expect(await prisma.stockMovement.count({ where: { itemId: food.id } })).toBe(1);
  });

  test("l'import de l'inventaire est complet et relançable", async () => {
    const { user } = await signIn("ADMIN");
    const { importInventory } = await import("../src/scripts/inventory/import.ts");
    expect(await importInventory(user.id)).toEqual({ created: 41, skipped: 0 });
    expect(await importInventory(user.id)).toEqual({ created: 0, skipped: 41 });
    const sugar = await prisma.stockItem.findFirstOrThrow({ where: { name: "Sucre en poudre" } });
    expect(sugar).toMatchObject({ quantity: 9, openedCount: 2, room: "LOCAL_BDE", kind: "FOOD" });
  });
});
