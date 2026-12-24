import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { csvResponse } from "#lib/csv";
import { idParams } from "#lib/schemas";
import { CountBody, MovementBody, StockItemBody, StockItemPatch } from "./stock.schemas.ts";
import { stockService } from "./stock.service.ts";

export const stockController = new Elysia({ prefix: "/stock", tags: ["Stock"] })
  .use(authPlugin)
  .get("/", ({ query }) => stockService.list(query), {
    can: "stock:read",
    query: t.Object({ archived: t.Optional(t.BooleanString()) }),
  })
  .post("/", ({ body, user }) => stockService.create(body, user), { can: "stock:write", body: StockItemBody })
  .get("/counts", () => stockService.counts(), { can: "stock:read" })
  .post("/counts", ({ body, user }) => stockService.submitCount(body, user), { can: "stock:write", body: CountBody })
  .get(
    "/export.csv",
    async () =>
      csvResponse(
        "stock.csv",
        ["Article", "Type", "Catégorie", "Emplacement", "Quantité", "Prêté", "Unité", "Seuil", "À racheter", "Péremption"],
        (await stockService.list()).map((i) => [
          i.name,
          i.kind === "EQUIPMENT" ? "Matériel" : "Consommable",
          i.category,
          i.location,
          i.quantity,
          i.loaned,
          i.unit,
          i.minQuantity,
          Math.max(0, i.minQuantity - i.quantity),
          i.expiresAt,
        ]),
      ),
    { can: "stock:read" },
  )
  .patch("/:id", ({ params, body, user }) => stockService.update(params.id, body, user), {
    can: "stock:write",
    params: idParams,
    body: StockItemPatch,
  })
  .delete("/:id", ({ params, user }) => stockService.remove(params.id, user), { can: "stock:write", params: idParams })
  .get("/:id/movements", ({ params }) => stockService.movements(params.id), { can: "stock:read", params: idParams })
  .post("/:id/movements", ({ params, body, user }) => stockService.move(params.id, body, user), {
    can: "stock:write",
    params: idParams,
    body: MovementBody,
  });
