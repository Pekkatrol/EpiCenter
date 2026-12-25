import { Elysia } from "elysia";
import { env } from "#config/env";
import { AppError, forbidden } from "#lib/errors";

/** Codes d'erreur Prisma qui correspondent à une erreur de l'appelant, pas à un bug. */
const PRISMA_ERRORS: Record<string, [number, string]> = {
  P2025: [404, "Introuvable"],
  P2002: [409, "Cette valeur existe déjà"],
  P2003: [409, "Élément lié introuvable ou encore utilisé"],
};

function prismaCode(error: unknown): string | undefined {
  return error instanceof Error && "code" in error && typeof error.code === "string" ? error.code : undefined;
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** En production, seule APP_URL est admise. En dev, toute adresse de la machine locale l'est aussi. */
export function isAllowedOrigin(origin: string, { appUrl, isProd } = env): boolean {
  if (origin === appUrl) return true;
  return !isProd && URL.canParse(origin) && LOOPBACK.has(new URL(origin).hostname);
}

export const httpPlugin = new Elysia({ name: "http" })
  .onRequest(({ request }) => {
    // CSRF : en plus de SameSite=Lax, une écriture venant d'un autre site est refusée.
    if (request.method === "GET" || request.method === "HEAD") return;
    const origin = request.headers.get("origin");
    if (origin && !isAllowedOrigin(origin)) {
      console.warn(`[api] Origine refusée : ${JSON.stringify(origin)} (APP_URL : ${env.appUrl})`);
      throw forbidden("Origine refusée");
    }
  })
  .onError({ as: "global" }, ({ error, code, set }) => {
    if (error instanceof AppError) {
      set.status = error.status;
      return { error: error.message };
    }
    if (code === "VALIDATION") {
      set.status = 422;
      const first = error.all[0] as { path?: string; summary?: string } | undefined;
      return { error: `Champ invalide : ${first?.path?.slice(1) || "requête"}`, detail: first?.summary };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: "Route introuvable" };
    }
    if (code === "PARSE") {
      set.status = 400;
      return { error: "Requête illisible" };
    }
    const known = PRISMA_ERRORS[prismaCode(error) ?? ""];
    if (known) {
      set.status = known[0];
      return { error: known[1] };
    }
    console.error("[api]", error);
    set.status = 500;
    return { error: "Erreur interne" };
  });
