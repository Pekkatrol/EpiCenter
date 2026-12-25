/**
 * Qui peut faire quoi. Importé aussi par le frontend (menus et boutons), mais seul le
 * contrôle fait par l'API compte.
 *
 * Ajouter une permission : l'ajouter à MEMBER, TREASURER ou ADMIN ci-dessous, puis la
 * demander sur la route avec `{ can: "ma:permission" }`.
 */
const MEMBER = [
  "dashboard:read",
  "events:read",
  "events:write",
  "posts:read",
  "posts:write",
  "stock:read",
  "stock:write",
  "loans:read",
  "loans:write",
  "members:read",
  "tasks:read",
  "tasks:write",
  "shifts:read",
  "shifts:write",
  "memos:read",
  "memos:write",
  "polls:read",
  "polls:write",
  "messages:read",
  "messages:write",
  "treasury:read",
  "invoices:read",
  "media:write",
] as const;

const TREASURER = [...MEMBER, "treasury:write", "invoices:write"] as const;

const ADMIN = [...TREASURER, "members:write", "whitelist:manage", "audit:read"] as const;

export type Permission = (typeof ADMIN)[number];
export type RoleName = "ADMIN" | "TREASURER" | "MEMBER";

const ROLE_PERMISSIONS: Record<RoleName, ReadonlySet<Permission>> = {
  MEMBER: new Set<Permission>(MEMBER),
  TREASURER: new Set<Permission>(TREASURER),
  ADMIN: new Set<Permission>(ADMIN),
};

export function hasPermission(role: RoleName, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
