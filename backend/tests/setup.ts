/** Base dédiée aux tests, recréée à chaque lancement : la base de dev n'est jamais touchée. */
import pg from "pg";

const base = new URL(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5436/epicenter");
const admin = new pg.Client({ connectionString: base.toString() });
await admin.connect();
await admin.query('DROP DATABASE IF EXISTS "epicenter_test" WITH (FORCE)');
await admin.query('CREATE DATABASE "epicenter_test"');
await admin.end();

base.pathname = "/epicenter_test";
process.env.DATABASE_URL = base.toString();
process.env.APP_URL = "http://localhost:5173";
process.env.AUTH_PROVIDERS = "local";
process.env.ROOT_ADMIN_EMAIL = "root@epitech.eu";
process.env.UPLOADS_DIR = `${process.env.TMPDIR ?? "/tmp"}/epicenter-test-uploads`;

const migrate = Bun.spawnSync(["bunx", "--bun", "prisma", "migrate", "deploy"], {
  cwd: `${import.meta.dir}/..`,
  env: process.env,
});
if (migrate.exitCode !== 0) throw new Error(migrate.stderr.toString());
