import { beforeAll, describe, expect, test } from "bun:test";
import { call, prisma, signIn } from "./helpers.ts";

const { app } = await import("../src/app.ts");
const { SESSION_COOKIE } = await import("#auth/session");
const { storage } = await import("#lib/storage");

const PDF = "%PDF-1.4\n%%EOF";

describe("factures", () => {
  let as: string;
  let member: string;
  beforeAll(async () => {
    as = (await signIn("TREASURER")).token;
    member = (await signIn("MEMBER")).token;
  });

  async function upload(fields: Record<string, string> = {}, { content = PDF, token = as, fileName = "scan.pdf" } = {}) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ name: "Pizzas", issuedOn: "2026-12-25", ...fields })) form.append(key, value);
    form.append("file", new File([content], fileName, { type: "application/pdf" }));
    const response = await app.handle(new Request("http://localhost:3000/api/invoices", { method: "POST", body: form, headers: { Cookie: `${SESSION_COOKIE}=${token}` } }));
    return { status: response.status, json: (await response.json()) as any };
  }
  const folder = async (name: string, parentId: string | null = null) => (await call("/invoices/folders", { as, body: { name, parentId } })).json.id as string;
  const patch = (path: string, body: unknown) => call(path, { method: "PATCH", as, body });
  const remove = (path: string) => call(path, { method: "DELETE", as });

  test("ajout, lecture par un membre, fichier intact", async () => {
    const { status, json } = await upload({ name: "Pizzas d'été (n°3)", description: "Soirée jeux" });
    expect(status).toBe(200);
    expect(json).toMatchObject({ name: "Pizzas d'été (n°3)", issuedAt: "2026-12-25T12:00:00.000Z", description: "Soirée jeux", folderId: null });
    expect(json.fileName).toBeUndefined();
    const file = await call(`/invoices/${json.id}/file`, { as: member });
    expect(file.json).toBe(PDF);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect(file.headers.get("cache-control")).toContain("no-store");
    expect(file.headers.get("content-disposition")).toEndWith("Pizzas%20d%27%C3%A9t%C3%A9%20%28n%C2%B03%29.pdf");
    expect(JSON.stringify((await call("/invoices", { as: member })).json)).not.toContain("fileName");
  });

  test("un nom qui ressemble à un nombre ou à du JSON reste du texte", async () => {
    for (const name of ["2026", "[2026] EDF", "true"]) expect((await upload({ name })).json.name).toBe(name);
  });

  test("seuls les vrais PDF passent, avec un nom et une date", async () => {
    expect((await upload({}, { content: "<script>alert(1)</script>" })).status).toBe(400);
    expect((await upload({ name: " " })).status).toBe(422);
    expect((await upload({ issuedOn: "" })).status).toBe(422);
    expect((await upload({ issuedOn: "2026-02-31" })).status).toBe(400);
    expect((await upload({ folderId: "inconnu" })).status).toBe(404);
  });

  test("un membre consulte mais ne modifie rien", async () => {
    const { json } = await upload();
    expect((await upload({}, { token: member })).status).toBe(403);
    expect((await call("/invoices/folders", { as: member, body: { name: "X" } })).status).toBe(403);
    expect((await call(`/invoices/${json.id}`, { method: "DELETE", as: member })).status).toBe(403);
  });

  test("les PDF ne passent pas par la route publique des images", async () => {
    const { json } = await upload();
    const { fileName } = await prisma.invoice.findUniqueOrThrow({ where: { id: json.id } });
    for (const path of [fileName, encodeURIComponent(fileName), fileName.replace("invoices/", "")]) {
      expect((await call(`/media/${path}`)).status).not.toBe(200);
    }
  });

  test("supprimer une facture efface son fichier", async () => {
    const { json } = await upload();
    const { fileName } = await prisma.invoice.findUniqueOrThrow({ where: { id: json.id } });
    expect(await storage.read(fileName).exists()).toBe(true);
    expect((await remove(`/invoices/${json.id}`)).status).toBe(200);
    expect(await storage.read(fileName).exists()).toBe(false);
  });

  test("modifier un champ ne touche pas aux autres, et on peut revenir à la racine", async () => {
    const folderId = await folder("Déplacements");
    const { json } = await upload({ folderId, description: "note" });
    await patch(`/invoices/${json.id}`, { name: "Renommée" });
    const read = () => prisma.invoice.findUniqueOrThrow({ where: { id: json.id } });
    expect(await read()).toMatchObject({ name: "Renommée", description: "note", folderId });
    await patch(`/invoices/${json.id}`, { folderId: null });
    expect(await read()).toMatchObject({ folderId: null, issuedAt: new Date("2026-12-25T12:00:00Z") });
  });

  test("dossiers : doublons refusés au même endroit, admis ailleurs", async () => {
    const a = await folder("2026");
    expect((await call("/invoices/folders", { as, body: { name: " 2026 " } })).status).toBe(409);
    expect((await call("/invoices/folders", { as, body: { name: "2026", parentId: a } })).status).toBe(200);
    expect((await patch(`/invoices/folders/${a}`, { name: "2026" })).status).toBe(200);
  });

  test("un dossier ne se range jamais dans lui-même, même en simultané", async () => {
    const a = await folder("A");
    const b = await folder("B", a);
    expect((await patch(`/invoices/folders/${a}`, { parentId: a })).status).toBe(400);
    expect((await patch(`/invoices/folders/${a}`, { parentId: b })).status).toBe(400);
    const [x, y] = [await folder("X"), await folder("Y")];
    const results = await Promise.all([patch(`/invoices/folders/${x}`, { parentId: y }), patch(`/invoices/folders/${y}`, { parentId: x })]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  test("un dossier plein ne se supprime pas", async () => {
    const id = await folder("Plein");
    const { json } = await upload({ folderId: id });
    expect((await remove(`/invoices/folders/${id}`)).status).toBe(409);
    await remove(`/invoices/${json.id}`);
    expect((await remove(`/invoices/folders/${id}`)).status).toBe(200);
  });
});
