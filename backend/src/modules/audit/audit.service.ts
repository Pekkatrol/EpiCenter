import { prisma, type Tx } from "#db/prisma";
import type { CurrentUser } from "#auth/session";

export type AuditAction = "create" | "update" | "delete" | "access";

type AuditEntry = { action: AuditAction; entity: string; entityId?: string; summary: string };

/** Passer `tx` pour que l'entrée disparaisse si la transaction échoue. */
export async function audit(user: Pick<CurrentUser, "name">, entry: AuditEntry, tx: Tx = prisma) {
  await tx.auditLog.create({ data: { actor: user.name, ...entry } });
}

export const auditService = {
  list({ entity, before }: { entity?: string; before?: Date }) {
    return prisma.auditLog.findMany({
      where: { entity, createdAt: before ? { lt: before } : undefined },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },
};
