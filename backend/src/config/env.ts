/**
 * Seul endroit qui lit process.env. Une variable manquante fait échouer le démarrage
 * plutôt qu'une requête trois jours plus tard.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
}

const AUTH_PROVIDERS = ["local", "microsoft"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

function parseProviders(raw: string): AuthProvider[] {
  const names = raw.split(",").map((s) => s.trim()).filter(Boolean);
  for (const name of names) {
    if (!AUTH_PROVIDERS.includes(name as AuthProvider)) throw new Error(`AUTH_PROVIDERS inconnu : ${name}`);
  }
  if (names.length === 0) throw new Error("AUTH_PROVIDERS ne peut pas être vide");
  return names as AuthProvider[];
}

const authProviders = parseProviders(process.env.AUTH_PROVIDERS || "local");
const isProd = process.env.NODE_ENV === "production";

export const env = {
  isProd,
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  /** Origine publique du site : liens d'activation, redirections OAuth, contrôle CSRF. */
  appUrl: (process.env.APP_URL ?? "http://localhost:5173").replace(/\/$/, ""),
  /** true uniquement derrière notre reverse proxy, qui réécrit X-Real-IP. */
  trustProxy: process.env.TRUST_PROXY === "true",
  uploadsDir: process.env.UPLOADS_DIR ?? "./uploads",
  rootAdminEmail: (process.env.ROOT_ADMIN_EMAIL || "aryan.bhotey@epitech.eu").toLowerCase(),
  authProviders,
  microsoft: authProviders.includes("microsoft")
    ? {
        clientId: required("MICROSOFT_CLIENT_ID"),
        clientSecret: required("MICROSOFT_CLIENT_SECRET"),
        tenantId: required("MICROSOFT_TENANT_ID"),
      }
    : null,
};
