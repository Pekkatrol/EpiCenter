import { beforeAll, describe, expect, test } from "bun:test";
import { toCsv } from "#lib/csv";
import { call, inDays, prisma, signIn } from "./helpers.ts";

describe("site public", () => {
  let as: string;
  beforeAll(async () => {
    as = (await signIn("MEMBER")).token;
  });

  const event = async (extra = {}) =>
    (await call("/events", { as, body: { title: "Soirée", startsAt: inDays(1), endsAt: inDays(2), status: "PUBLISHED", budgetCents: 12345, ...extra } })).json;

  test("ni brouillon, ni budget, ni inscrits en ligne", async () => {
    const draft = await event({ status: "DRAFT", title: "Secret" });
    const shown = await event({ registrationOpen: true });
    await call(`/public/events/${shown.id}/register`, { body: { name: "Alice", email: "alice@epitech.eu" } });
    const list = JSON.stringify((await call("/public/events")).json);
    expect(list).toContain(shown.id);
    expect(list).not.toContain("Secret");
    expect(list).not.toContain("budget");
    expect(list).not.toContain("alice");
    expect((await call(`/public/events/${draft.id}`)).status).toBe(404);
  });

  test("un post programmé reste caché jusqu'à sa date", async () => {
    const body = { content: "", status: "PUBLISHED" };
    await call("/posts", { as, body: { ...body, title: "Plus tard", publishedAt: inDays(1) } });
    await call("/posts", { as, body: { ...body, title: "Maintenant", publishedAt: null } });
    const titles = (await call("/public/posts")).json.map((p: any) => p.title);
    expect(titles).toContain("Maintenant");
    expect(titles).not.toContain("Plus tard");
  });

  test("la capacité tient face à des inscriptions simultanées", async () => {
    const { id } = await event({ registrationOpen: true, capacity: 2 });
    const results = await Promise.all(
      ["a", "b", "c", "d"].map((n) => call(`/public/events/${id}/register`, { body: { name: n, email: `${n}@epitech.eu` } })),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(2);
    expect(await prisma.eventRegistration.count({ where: { eventId: id } })).toBe(2);
  });

  test("le champ piège écarte les robots sans le leur dire", async () => {
    const body = { kind: "CONTACT", name: "Bot", subject: "Spam", content: "…" };
    expect((await call("/public/messages", { body: { ...body, website: "http://spam" } })).status).toBe(200);
    expect(await prisma.message.count({ where: { name: "Bot" } })).toBe(0);
    expect((await call("/public/messages", { body: { ...body, name: "Humain" } })).status).toBe(200);
    expect(await prisma.message.count({ where: { name: "Humain" } })).toBe(1);
  });

  test("liens javascript: et dates inversées refusés", async () => {
    expect((await call("/posts", { as, body: { title: "x", content: "", status: "DRAFT", linkUrl: "javascript:alert(1)" } })).status).toBe(422);
    expect((await call("/events", { as, body: { title: "x", startsAt: inDays(2), endsAt: inDays(1) } })).status).toBe(400);
  });

  test("dupliquer un événement décale tâches et créneaux, sans les inscrits", async () => {
    const source = await event({ registrationOpen: true });
    await call("/tasks", { as, body: { title: "T", dueAt: inDays(0), eventId: source.id } });
    await call("/shifts", { as, body: { title: "S", startsAt: inDays(1), endsAt: inDays(2), slots: 1, eventId: source.id } });
    const copy = (await call(`/events/${source.id}/duplicate`, { as, body: { startsAt: inDays(8) } })).json;
    expect(copy.status).toBe("DRAFT");
    const [task] = (await call(`/tasks?eventId=${copy.id}`, { as })).json;
    expect(Math.round((Date.parse(task.dueAt) - Date.now()) / 86_400_000)).toBe(7);
    expect((await call(`/shifts?eventId=${copy.id}`, { as })).json).toHaveLength(1);
  });

  test("un faux PNG est refusé à l'upload", async () => {
    const { app } = await import("../src/app.ts");
    const upload = async (bytes: Uint8Array<ArrayBuffer>) => {
      const form = new FormData();
      form.append("file", new File([bytes], "image.png", { type: "image/png" }));
      return app.handle(new Request("http://localhost/api/media", { method: "POST", body: form, headers: { Cookie: `epicenter_session=${as}` } }));
    };
    expect((await upload(new TextEncoder().encode("<script>alert(1)</script>"))).status).toBe(400);
    const ok = await upload(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]));
    expect(ok.status).toBe(200);
    const { url } = (await ok.json()) as { url: string };
    expect((await call(url.replace("/api", ""))).headers.get("content-type")).toBe("image/png");
  });
});

test("le CSV neutralise les formules Excel", () => {
  expect(toCsv(["Nom"], [["=HYPERLINK(1)"], ['a;"b"']])).toBe('\uFEFFNom\r\n\'=HYPERLINK(1)\r\n"a;""b"""');
});
