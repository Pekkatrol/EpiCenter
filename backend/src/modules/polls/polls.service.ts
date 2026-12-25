import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { badRequest, notFound } from "#lib/errors";
import { audit } from "#modules/audit/audit.service";

export const pollsService = {
  /** Votes anonymes entre membres : seuls les totaux et son propre choix sont renvoyés. */
  async list(user: CurrentUser) {
    const polls = await prisma.poll.findMany({
      include: {
        createdBy: { select: { name: true } },
        options: { include: { _count: { select: { votes: true } } } },
        votes: { where: { userId: user.id }, select: { optionId: true } },
      },
      orderBy: [{ closed: "asc" }, { createdAt: "desc" }],
    });
    return polls.map(({ votes, options, ...poll }) => ({
      ...poll,
      myOptionId: votes[0]?.optionId ?? null,
      options: options.map((o) => ({ id: o.id, text: o.text, votes: o._count.votes })),
    }));
  },

  async create(question: string, options: string[], user: CurrentUser) {
    const texts = [...new Set(options.map((o) => o.trim()).filter(Boolean))];
    if (texts.length < 2) throw badRequest("Il faut au moins deux réponses différentes");
    const poll = await prisma.poll.create({
      data: { question, createdById: user.id, options: { create: texts.map((text) => ({ text })) } },
    });
    await audit(user, { action: "create", entity: "poll", entityId: poll.id, summary: `A lancé le sondage « ${question} »` });
    return poll;
  },

  /** On peut changer d'avis tant que le sondage est ouvert. */
  async vote(pollId: string, optionId: string, user: CurrentUser) {
    const option = await prisma.pollOption.findUnique({ where: { id: optionId }, include: { poll: true } });
    if (!option || option.pollId !== pollId) throw notFound("Réponse introuvable");
    if (option.poll.closed) throw badRequest("Ce sondage est fermé");
    await prisma.pollVote.upsert({
      where: { pollId_userId: { pollId, userId: user.id } },
      update: { optionId },
      create: { pollId, optionId, userId: user.id },
    });
    return { ok: true };
  },

  setClosed(id: string, closed: boolean) {
    return prisma.poll.update({ where: { id }, data: { closed } });
  },

  async remove(id: string, user: CurrentUser) {
    const poll = await prisma.poll.delete({ where: { id } });
    await audit(user, { action: "delete", entity: "poll", entityId: id, summary: `A supprimé le sondage « ${poll.question} »` });
    return { ok: true };
  },
};
