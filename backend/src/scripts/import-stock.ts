/** Importe le relevé de `inventory/data.ts`. Relançable : les articles déjà présents sont ignorés. */
import { nameFromEmail } from "#auth/activation.service";
import { env } from "#config/env";
import { prisma } from "#db/prisma";
import { importInventory } from "./inventory/import.ts";

const email = env.rootAdminEmail;
const author = await prisma.user.upsert({ where: { email }, update: {}, create: { email, name: nameFromEmail(email) } });
const { created, skipped } = await importInventory(author.id);
console.log(`[stock] ${created} article(s) ajouté(s), ${skipped} déjà présent(s).`);
process.exit(0);
