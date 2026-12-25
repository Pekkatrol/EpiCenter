import { beforeAll, describe, expect, test } from "bun:test";
import { call, prisma, signIn } from "./helpers.ts";

const { bootstrapRootAdmin } = await import("#auth/bootstrap");

describe("accès", () => {
  let admin: Awaited<ReturnType<typeof signIn>>;
  beforeAll(async () => {
    await bootstrapRootAdmin();
    admin = await signIn("ADMIN");
  });

  test("toutes les routes du back office refusent un visiteur", async () => {
    for (const path of ["dashboard", "events", "posts", "stock", "stock/export.csv", "loans", "members", "tasks", "shifts", "memos", "polls", "messages", "treasury", "treasury/export.csv", "invoices", "invoices/x/file", "users", "whitelist", "audit"]) {
      expect(`${path} ${(await call(`/${path}`)).status}`).toBe(`${path} 401`);
    }
  });

  test("un membre n'accède ni à la whitelist, ni au journal, ni à l'écriture de trésorerie", async () => {
    const { token } = await signIn("MEMBER");
    expect((await call("/whitelist", { as: token })).status).toBe(403);
    expect((await call("/audit", { as: token })).status).toBe(403);
    expect((await call("/treasury", { as: token })).status).toBe(200);
    const body = { type: "INCOME", label: "x", amountCents: 100, category: "x", occurredAt: new Date(), reimbursement: "NONE" };
    expect((await call("/treasury", { as: token, body })).status).toBe(403);
    expect((await call("/treasury", { as: (await signIn("TREASURER")).token, body })).status).toBe(200);
  });

  test("whitelist → activation → connexion → retrait", async () => {
    const added = await call("/whitelist", { as: admin.token, body: { email: "Nouveau@Epitech.eu", role: "MEMBER" } });
    expect(added.status).toBe(200);
    const token = added.json.activation.url.split("#")[1];
    const password = "un-bon-mot-de-passe";

    expect((await call("/auth/activate", { body: { token, password: "court" } })).status).toBe(422);
    expect((await call("/auth/activate", { body: { token, password } })).status).toBe(200);
    // Usage unique
    expect((await call("/auth/activate", { body: { token, password } })).status).toBe(400);

    expect((await call("/auth/login", { body: { email: "nouveau@epitech.eu", password: "mauvais-mdp" } })).status).toBe(401);
    const login = await call("/auth/login", { body: { email: "NOUVEAU@epitech.eu", password } });
    expect(login.status).toBe(200);
    const cookie = login.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    const session = cookie.match(/epicenter_session=([^;]+)/)![1]!;
    expect((await call("/auth/me", { as: session })).json.role).toBe("MEMBER");
    expect(JSON.stringify((await call("/auth/me", { as: session })).json)).not.toContain("argon2");

    expect((await call(`/whitelist/${added.json.entry.id}`, { method: "DELETE", as: admin.token })).status).toBe(200);
    expect((await call("/auth/me", { as: session })).status).toBe(401);
    expect((await call("/auth/login", { body: { email: "nouveau@epitech.eu", password } })).status).toBe(401);
  });

  test("l'admin par défaut est protégé, et personne ne modifie son propre accès", async () => {
    const root = await prisma.whitelistEntry.findUniqueOrThrow({ where: { email: "root@epitech.eu" } });
    const self = await prisma.whitelistEntry.findUniqueOrThrow({ where: { email: admin.email } });
    expect((await call(`/whitelist/${root.id}`, { method: "DELETE", as: admin.token })).status).toBe(400);
    expect((await call(`/whitelist/${root.id}/activation`, { method: "POST", as: admin.token })).status).toBe(400);
    expect((await call(`/whitelist/${self.id}`, { method: "PATCH", body: { role: "MEMBER" }, as: admin.token })).status).toBe(400);
  });

  test("un admin repris de l'ancien site (Microsoft, sans mot de passe) reçoit un lien", async () => {
    const email = "root@epitech.eu";
    await prisma.user.create({ data: { email, name: "Root", microsoftId: "ancien-id" } });
    await prisma.activationToken.deleteMany({ where: { email } });
    await bootstrapRootAdmin();
    expect(await prisma.activationToken.count({ where: { email } })).toBe(1);
  });

  test("Microsoft reste inactif tant qu'il n'est pas configuré", async () => {
    expect((await call("/auth/providers")).json).toEqual({ local: true, microsoft: false });
    expect((await call("/auth/microsoft")).status).toBe(404);
  });

  test("une écriture venant d'un autre site est refusée", async () => {
    const res = await call("/auth/logout", { method: "POST", headers: { Origin: "https://evil.example" } });
    expect(res.status).toBe(403);
  });

  test("trop d'essais de mot de passe → 429", async () => {
    let status = 0;
    for (let i = 0; i < 9; i++) status = (await call("/auth/login", { body: { email: "cible@epitech.eu", password: "x" } })).status;
    expect(status).toBe(429);
  });
});
