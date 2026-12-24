import { Elysia, t } from "elysia";
import { prisma } from "#db/prisma";
import { clientIp } from "#lib/client-ip";
import { createRateLimiter } from "#lib/rate-limit";
import { Email, idParams, OneOf, Title } from "#lib/schemas";
import { publicService } from "./public.service.ts";

// Large pour le campus : tout Epitech sort par la même IP.
const formLimiter = createRateLimiter({ max: 60, windowMs: 10 * 60_000 });

export const publicController = new Elysia({ prefix: "/public", tags: ["Site public"] })
  .get("/events", () => publicService.events())
  .get("/events/:id", ({ params }) => publicService.event(params.id), { params: idParams })
  .get("/posts", () => publicService.posts())
  .get("/members", () => publicService.members())
  .get("/memos", () => publicService.memos())
  .post(
    "/events/:id/register",
    ({ params, body, request, server }) => {
      formLimiter.consume(clientIp(request, server));
      return publicService.register(params.id, body.name, body.email);
    },
    { params: idParams, body: t.Object({ name: Title, email: Email }) },
  )
  .post(
    "/messages",
    async ({ body: { website, ...data }, request, server }) => {
      formLimiter.consume(clientIp(request, server));
      // Champ piège invisible : seuls les robots le remplissent, on leur répond « ok ».
      if (!website) await prisma.message.create({ data });
      return { ok: true };
    },
    {
      body: t.Object({
        kind: OneOf(["CONTACT", "SUGGESTION"]),
        name: Title,
        email: t.Optional(Email),
        subject: Title,
        content: t.String({ minLength: 1, maxLength: 5000 }),
        website: t.Optional(t.String({ maxLength: 200 })),
      }),
    },
  );
