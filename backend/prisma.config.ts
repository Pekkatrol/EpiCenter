import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Absente pendant `prisma generate` (build Docker, CI) : seule la connexion en a besoin.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
