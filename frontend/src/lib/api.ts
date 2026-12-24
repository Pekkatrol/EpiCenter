import { treaty } from "@elysiajs/eden";
import type { App } from "@epicenter/backend";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const reviveDates = (_key: string, value: unknown) =>
  typeof value === "string" && ISO_DATE.test(value) ? new Date(value) : value;

/**
 * Client typé à partir du backend : une route renommée casse la compilation du front.
 * Eden convertit par défaut tout ce qui ressemble à une date (un titre « 24/12/2026 »
 * deviendrait un objet Date) ; on ne convertit que le format exact envoyé par l'API.
 */
export const api = treaty<App>(window.location.origin, {
  parseDate: false,
  // Seulement si ok : Eden considère toute valeur rendue ici comme un succès, même sur un 401.
  onResponse: async (response) =>
    response.ok && response.headers.get("Content-Type")?.includes("application/json")
      ? JSON.parse(await response.text(), reviveDates)
      : null,
}).api;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Result = { data: unknown; error: unknown; status: number };

/** Renvoie les données ou lève une ApiError au message affichable. */
export async function unwrap<R extends Result>(request: Promise<R>): Promise<NonNullable<R["data"]>> {
  const { data, error, status } = await request;
  if (error) {
    const value = (error as { value?: { error?: unknown } }).value;
    throw new ApiError(status, typeof value?.error === "string" ? value.error : "Le serveur ne répond pas, réessaie");
  }
  return data as NonNullable<R["data"]>;
}

/** Type d'un élément renvoyé par une fonction de chargement (évite de redéclarer les modèles). */
export type ItemOf<F extends (...args: never[]) => Promise<readonly unknown[]>> = Awaited<ReturnType<F>>[number];
