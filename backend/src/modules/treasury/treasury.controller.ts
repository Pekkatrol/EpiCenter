import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { csvResponse } from "#lib/csv";
import { idParams } from "#lib/schemas";
import { TransactionBody, TransactionPatch, treasuryService } from "./treasury.service.ts";

export const treasuryController = new Elysia({ prefix: "/treasury", tags: ["Trésorerie"] })
  .use(authPlugin)
  .get("/", () => treasuryService.list(), { can: "treasury:read" })
  .get("/summary", () => treasuryService.summary(), { can: "treasury:read" })
  .get(
    "/export.csv",
    async () =>
      csvResponse(
        "tresorerie.csv",
        ["Date", "Type", "Libellé", "Catégorie", "Montant (€)", "Événement", "Avancé par", "Remboursement"],
        (await treasuryService.list()).map((x) => [
          x.occurredAt.toISOString().slice(0, 10),
          x.type === "INCOME" ? "Recette" : "Dépense",
          x.label,
          x.category,
          // Zéro échappement de formule ici : c'est bien un nombre qu'Excel doit lire.
          Number(((x.type === "INCOME" ? 1 : -1) * x.amountCents) / 100),
          x.event?.title,
          x.advancedBy,
          { NONE: "", PENDING: "À rembourser", DONE: "Remboursé" }[x.reimbursement],
        ]),
      ),
    { can: "treasury:read" },
  )
  .post("/", ({ body, user }) => treasuryService.create(body, user), { can: "treasury:write", body: TransactionBody })
  .patch("/:id", ({ params, body, user }) => treasuryService.update(params.id, body, user), {
    can: "treasury:write",
    params: idParams,
    body: TransactionPatch,
  })
  .delete("/:id", ({ params, user }) => treasuryService.remove(params.id, user), { can: "treasury:write", params: idParams });
