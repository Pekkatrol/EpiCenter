import { t, type Static } from "elysia";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { notFound } from "#lib/errors";
import { DateTime, LongText, Nullable, OneOf, Title, Url } from "#lib/schemas";
import { audit } from "#modules/audit/audit.service";

export const PostBody = t.Object({
  title: Title,
  content: LongText,
  imageUrl: Nullable(Url),
  linkUrl: Nullable(Url),
  status: OneOf(["DRAFT", "PUBLISHED"]),
  pinned: t.Optional(t.Boolean()),
  /** Date future = publication programmée. Absente à la publication = maintenant. */
  publishedAt: Nullable(DateTime),
  eventId: Nullable(t.String()),
});
export const PostPatch = t.Partial(PostBody);

export const postsService = {
  list() {
    return prisma.post.findMany({
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      include: { createdBy: { select: { name: true } }, event: { select: { id: true, title: true } } },
    });
  },

  async create(input: Static<typeof PostBody>, user: CurrentUser) {
    const publishedAt = input.publishedAt ?? (input.status === "PUBLISHED" ? new Date() : null);
    const post = await prisma.post.create({ data: { ...input, publishedAt, createdById: user.id } });
    await audit(user, { action: "create", entity: "post", entityId: post.id, summary: `A créé le post « ${post.title} »` });
    return post;
  },

  async update(id: string, input: Static<typeof PostPatch>, user: CurrentUser) {
    const current = await prisma.post.findUnique({ where: { id } });
    if (!current) throw notFound("Post introuvable");
    const status = input.status ?? current.status;
    const requested = input.publishedAt === undefined ? current.publishedAt : input.publishedAt;
    const publishedAt = requested ?? (status === "PUBLISHED" ? new Date() : null);
    const post = await prisma.post.update({ where: { id }, data: { ...input, publishedAt } });
    await audit(user, { action: "update", entity: "post", entityId: id, summary: `A modifié le post « ${post.title} »` });
    return post;
  },

  async remove(id: string, user: CurrentUser) {
    const post = await prisma.post.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "post", entityId: id, summary: `A supprimé le post « ${post.title} »` });
    return { ok: true };
  },
};
