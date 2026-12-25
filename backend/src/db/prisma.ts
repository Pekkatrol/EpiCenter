import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "#prisma";
import { env } from "#config/env";

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });

/** Client disponible à l'intérieur d'un prisma.$transaction. */
export type Tx = Prisma.TransactionClient;
