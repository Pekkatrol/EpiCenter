import { app } from "./app.ts";
import { bootstrapRootAdmin } from "#auth/bootstrap";
import { env } from "#config/env";

await bootstrapRootAdmin();
app.listen({ port: env.port, maxRequestBodySize: 25 * 1024 * 1024 });
console.log(`API EpiCenter sur le port ${env.port} (connexion : ${env.authProviders.join(", ")})`);
