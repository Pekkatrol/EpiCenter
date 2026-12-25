import { randomUUID } from "node:crypto";
import { t, type Static } from "elysia";
import type { CurrentUser } from "#auth/session";
import { prisma, type Tx } from "#db/prisma";
import { badRequest, conflict, notFound } from "#lib/errors";
import { LongText, Nullable, Title } from "#lib/schemas";
import { storage } from "#lib/storage";
import { audit } from "#modules/audit/audit.service";

const FolderId = Nullable(t.String({ minLength: 1, maxLength: 64 }));

const InvoiceFields = t.Object({
  name: Title,
  /** Jour civil (AAAA-MM-JJ), sans heure ni fuseau. */
  issuedOn: t.String({ format: "date" }),
  description: Nullable(LongText),
  folderId: FolderId,
});
export const InvoiceUpload = t.Composite([InvoiceFields, t.Object({ file: t.File({ maxSize: "20m" }) })]);
export const InvoicePatch = t.Partial(InvoiceFields);
export const FolderBody = t.Object({ name: Title, parentId: FolderId });
export const FolderPatch = t.Partial(FolderBody);

/** Midi UTC : le jour affiché est le même en France, été comme hiver. */
function toDate(day: string) {
  const date = new Date(`${day}T12:00:00.000Z`);
  // JavaScript lirait le 31 février comme un 3 mars.
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(day)) throw badRequest("Cette date n'existe pas");
  return date;
}

/** Se fie au contenu, pas au nom ni au type annoncé. La norme tolère quelques octets avant l'en-tête. */
const isPdf = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-");

/**
 * Une modification de l'arborescence à la fois : deux déplacements simultanés pourraient
 * sinon ranger A dans B et B dans A.
 */
function withFolderLock<T>(run: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('invoice-folders'))`;
    return run(tx);
  });
}

async function assertNameIsFree(tx: Tx, name: string, parentId: string | null, exceptId?: string) {
  const twin = await tx.invoiceFolder.findFirst({ where: { parentId, name: { equals: name, mode: "insensitive" }, id: { not: exceptId } } });
  if (twin) throw conflict(`Un dossier « ${twin.name} » existe déjà à cet endroit`);
}

async function assertFolderExists(tx: Tx, id: string | null | undefined) {
  if (id && !(await tx.invoiceFolder.findUnique({ where: { id } }))) throw notFound("Ce dossier n'existe plus");
}

async function assertNotInside(tx: Tx, folderId: string, target: string | null) {
  for (let id = target; id; ) {
    if (id === folderId) throw badRequest("Un dossier ne peut pas être rangé dans lui-même");
    id = (await tx.invoiceFolder.findUnique({ where: { id } }))?.parentId ?? null;
  }
}

export const invoicesService = {
  /** Toute l'arborescence d'un coup : navigation et recherche se font ensuite sans appel. */
  async list() {
    const [folders, invoices] = await Promise.all([
      prisma.invoiceFolder.findMany({ select: { id: true, name: true, parentId: true }, orderBy: { name: "asc" } }),
      prisma.invoice.findMany({
        select: { id: true, name: true, issuedAt: true, description: true, size: true, folderId: true, createdAt: true, createdBy: { select: { name: true } } },
        orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    return { folders, invoices };
  },

  async create({ file, issuedOn, name, description, folderId }: Static<typeof InvoiceUpload>, user: CurrentUser) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isPdf(bytes)) throw badRequest("Ce fichier n'est pas un PDF");
    const issuedAt = toDate(issuedOn);
    await assertFolderExists(prisma, folderId);
    const fileName = `invoices/${randomUUID()}.pdf`;
    await storage.save(fileName, bytes);
    try {
      return await prisma.$transaction(async (tx) => {
        const { fileName: _, ...invoice } = await tx.invoice.create({
          data: { name: name.trim(), issuedAt, description: description?.trim() || null, folderId, fileName, size: bytes.length, createdById: user.id },
        });
        await audit(user, { action: "create", entity: "invoice", entityId: invoice.id, summary: `A ajouté la facture « ${invoice.name} »` }, tx);
        return invoice;
      });
    } catch (error) {
      await storage.remove(fileName);
      throw error;
    }
  },

  async update(id: string, { issuedOn, name, description, folderId }: Static<typeof InvoicePatch>, user: CurrentUser) {
    await assertFolderExists(prisma, folderId);
    const { fileName: _, ...invoice } = await prisma.invoice.update({
      where: { id },
      data: { name: name?.trim(), issuedAt: issuedOn && toDate(issuedOn), description: description === undefined ? undefined : description?.trim() || null, folderId },
    });
    await audit(user, { action: "update", entity: "invoice", entityId: id, summary: `A modifié la facture « ${invoice.name} »` });
    return invoice;
  },

  async remove(id: string, user: CurrentUser) {
    const invoice = await prisma.invoice.delete({ where: { id } });
    await storage.remove(invoice.fileName);
    await audit(user, { action: "delete", entity: "invoice", entityId: id, summary: `A supprimé la facture « ${invoice.name} »` });
    return { ok: true };
  },

  async file(id: string) {
    const invoice = await prisma.invoice.findUnique({ where: { id } });
    const file = invoice && storage.read(invoice.fileName);
    if (!file || !(await file.exists())) throw notFound("Fichier introuvable");
    return { file, name: `${invoice.name.replace(/\.pdf$/i, "")}.pdf` };
  },

  createFolder({ name, parentId = null }: Static<typeof FolderBody>, user: CurrentUser) {
    return withFolderLock(async (tx) => {
      await assertFolderExists(tx, parentId);
      await assertNameIsFree(tx, name.trim(), parentId);
      const folder = await tx.invoiceFolder.create({ data: { name: name.trim(), parentId } });
      await audit(user, { action: "create", entity: "invoice", entityId: folder.id, summary: `A créé le dossier de factures « ${folder.name} »` }, tx);
      return folder;
    });
  },

  updateFolder(id: string, input: Static<typeof FolderPatch>, user: CurrentUser) {
    return withFolderLock(async (tx) => {
      const current = await tx.invoiceFolder.findUniqueOrThrow({ where: { id } });
      const name = input.name?.trim() ?? current.name;
      const parentId = input.parentId === undefined ? current.parentId : input.parentId;
      await assertFolderExists(tx, parentId);
      await assertNotInside(tx, id, parentId);
      await assertNameIsFree(tx, name, parentId, id);
      const folder = await tx.invoiceFolder.update({ where: { id }, data: { name, parentId } });
      await audit(user, { action: "update", entity: "invoice", entityId: id, summary: `A modifié le dossier de factures « ${name} »` }, tx);
      return folder;
    });
  },

  /** Seulement s'il est vide : on n'efface pas des factures par mégarde. */
  removeFolder(id: string, user: CurrentUser) {
    return withFolderLock(async (tx) => {
      const folder = await tx.invoiceFolder.findUniqueOrThrow({ where: { id }, include: { _count: true } });
      if (folder._count.children + folder._count.invoices > 0) throw conflict("Ce dossier n'est pas vide : déplace ou supprime d'abord son contenu");
      await tx.invoiceFolder.delete({ where: { id } });
      await audit(user, { action: "delete", entity: "invoice", entityId: id, summary: `A supprimé le dossier de factures « ${folder.name} »` }, tx);
      return { ok: true };
    });
  },
};
