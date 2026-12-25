import type { RoleName } from "#auth/permissions";

// Import dynamique : env.ts doit être lu après la configuration faite par setup.ts.
const { app } = await import("../src/app.ts");
export const { prisma } = await import("#db/prisma");
const { createSession, SESSION_COOKIE } = await import("#auth/session");

type Options = { method?: string; body?: unknown; as?: string; headers?: Record<string, string> };

export async function call(path: string, { method, body, as, headers }: Options = {}) {
  const response = await app.handle(
    new Request(`http://localhost:3000/api${path}`, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(as ? { Cookie: `${SESSION_COOKIE}=${as}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await response.text();
  let json: any = text;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: response.status, json, headers: response.headers };
}

let counter = 0;
/** Crée un compte whitelisté et renvoie son jeton de session. */
export async function signIn(role: RoleName, email = `user${++counter}@epitech.eu`) {
  await prisma.whitelistEntry.upsert({ where: { email }, update: { role }, create: { email, role } });
  const user = await prisma.user.upsert({ where: { email }, update: {}, create: { email, name: email } });
  return { token: await createSession(user.id), user, email };
}

export const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
