import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { csvResponse } from "#lib/csv";
import { idParams } from "#lib/schemas";
import { CountBody, MovementBody, StockFilter, StockItemBody, StockItemPatch } from "./stock.schemas.ts";
import { stockService } from "./stock.service.ts";

const ROOM_LABEL = { LOCAL_BDE: "Local BDE", LOCAL_4EME: "Local 4ème" };
const KIND_LABEL = { FOOD: "Nourriture", EQUIPMENT: "Matériel", DECORATION: "Décoration" };

export const stockController = new Elysia({ prefix: "/stock", tags: ["Stock"] })
  .use(authPlugin)
  .get("/", ({ query }) => stockService.list(query), {
    can: "stock:read",
    query: t.Composite([StockFilter, t.Object({ archived: t.Optional(t.BooleanString()) })]),
  })
  .post("/", ({ body, user }) => stockService.create(body, user), { can: "stock:write", body: StockItemBody })
  .get("/counts", () => stockService.counts(), { can: "stock:read" })
  .post("/counts", ({ body, user }) => stockService.submitCount(body, user), { can: "stock:write", body: CountBody })
  .get(
    "/export.csv",
    async ({ query }) =>
      csvResponse(
        "inventaire.csv",
        ["Local", "Type", "Article", "Marque", "Catégorie", "Rangement", "En stock", "Unité", "Prêté", "Individuel", "Unité individuelle", "Ouverts", "Achat", "Péremption", "Seuil", "À racheter", "Note"],
        (await stockService.list(query)).map((i) => [
          ROOM_LABEL[i.room],
          KIND_LABEL[i.kind],
          i.name,
          i.brand,
          i.category,
          i.location,
          i.quantity,
          i.unit,
          i.loaned,
          i.pieceCount,
          i.pieceUnit,
          i.openedCount,
          i.purchasedAt,
          i.expiresAt,
          i.minQuantity,
          Math.max(0, i.minQuantity - i.quantity),
          i.note,
        ]),
      ),
    { can: "stock:read", query: StockFilter },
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
