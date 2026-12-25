import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { idParams } from "#lib/schemas";
import { FolderBody, FolderPatch, InvoicePatch, invoicesService, InvoiceUpload } from "./invoices.service.ts";

export const invoicesController = new Elysia({ prefix: "/invoices", tags: ["Factures"] })
  .use(authPlugin)
  .get("/", () => invoicesService.list(), { can: "invoices:read" })
  .post("/", ({ body, user }) => invoicesService.create(body, user), { can: "invoices:write", body: InvoiceUpload })
  .post("/folders", ({ body, user }) => invoicesService.createFolder(body, user), { can: "invoices:write", body: FolderBody })
  .patch("/folders/:id", ({ params, body, user }) => invoicesService.updateFolder(params.id, body, user), {
    can: "invoices:write",
    params: idParams,
    body: FolderPatch,
  })
  .delete("/folders/:id", ({ params, user }) => invoicesService.removeFolder(params.id, user), { can: "invoices:write", params: idParams })
  .patch("/:id", ({ params, body, user }) => invoicesService.update(params.id, body, user), {
    can: "invoices:write",
    params: idParams,
    body: InvoicePatch,
  })
  .delete("/:id", ({ params, user }) => invoicesService.remove(params.id, user), { can: "invoices:write", params: idParams })
  // Contrairement aux images, un fichier n'est servi qu'à une personne connectée et autorisée.
  .get(
    "/:id/file",
    async ({ params }) => {
      const { file, name } = await invoicesService.file(params.id);
      return new Response(file, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="facture.pdf"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    },
    { can: "invoices:read", params: idParams },
  );
