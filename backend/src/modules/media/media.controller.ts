import { randomUUID } from "node:crypto";
import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { badRequest, notFound } from "#lib/errors";
import { mediaStorage } from "./media.storage.ts";

const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/** Se fie au contenu, pas au nom ni au type annoncé. SVG refusé : il peut contenir du script. */
function detectImage(b: Uint8Array): keyof typeof MIME | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...b.slice(start, end));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

export const mediaController = new Elysia({ prefix: "/media", tags: ["Médias"] })
  .use(authPlugin)
  .post(
    "/",
    async ({ body }) => {
      const bytes = new Uint8Array(await body.file.arrayBuffer());
      const extension = detectImage(bytes);
      if (!extension) throw badRequest("Formats acceptés : JPEG, PNG, WebP");
      const name = `${randomUUID()}.${extension}`;
      await mediaStorage.save(name, bytes);
      return { url: `/api/media/${name}` };
    },
    { can: "media:write", body: t.Object({ file: t.File({ maxSize: "8m" }) }) },
  )
  .get(
    "/:name",
    async ({ params }) => {
      const file = mediaStorage.read(params.name);
      if (!(await file.exists())) throw notFound("Image introuvable");
      return new Response(file, {
        headers: {
          "Content-Type": MIME[params.name.split(".")[1] as keyof typeof MIME],
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    },
    { params: t.Object({ name: t.String({ pattern: "^[0-9a-f-]{36}\\.(jpg|png|webp)$" }) }) },
  );
