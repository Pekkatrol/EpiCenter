import { Button, toast } from "@heroui/react";
import { ChevronRight, Download, FileText, FolderPlus, Folder as FolderIcon, Pencil, Upload } from "lucide-react";
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatSize, normalize, plural } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SelectInput, TextInput } from "@/ui/fields";
import { DataTable, Empty, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete } from "@/ui/overlays";
import { FolderForm, InvoiceForm } from "./forms";
import { fileUrl, MAX_PDF_BYTES, pathLabel, pathTo, useInvoices, type Folder, type Invoice } from "./queries";

type Dialog = { kind: "upload"; files: File[] } | { kind: "invoice"; invoice: Invoice } | { kind: "folder"; folder?: Folder };
/** Ce qu'on fait glisser d'un dossier à l'autre. */
type Dragged = { type: "invoice" | "folder"; id: string };
type Sort = "recent" | "old" | "name";

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "fr", { numeric: true });
const SORTS: Record<Sort, (a: Invoice, b: Invoice) => number> = {
  recent: (a, b) => b.issuedAt.getTime() - a.issuedAt.getTime(),
  old: (a, b) => a.issuedAt.getTime() - b.issuedAt.getTime(),
  name: byName,
};
const folderLink = (id: string | null) => (id ? `/admin/factures?dossier=${id}` : "/admin/factures");
const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

/** Garde les PDF de taille acceptable et signale les autres. */
function pickPdfs(files: Iterable<File>): File[] {
  return [...files].filter((file) => {
    const problem = !/\.pdf$/i.test(file.name) ? "seuls les PDF sont acceptés" : file.size > MAX_PDF_BYTES ? "20 Mo maximum" : null;
    if (problem) toast.danger(`${file.name} : ${problem}`);
    return !problem;
  });
}

export default function InvoicesPage() {
  const canWrite = useAuth().can("invoices:write");
  const query = useInvoices();
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const [isDropping, setDropping] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const removeInvoice = useAction((id: string) => unwrap(api.invoices({ id }).delete()), "Facture supprimée");
  const removeFolder = useAction((id: string) => unwrap(api.invoices.folders({ id }).delete()), "Dossier supprimé");
  const move = useAction(async ({ item, to }: { item: Dragged; to: string | null }): Promise<unknown> =>
    item.type === "invoice" ? unwrap(api.invoices({ id: item.id }).patch({ folderId: to })) : unwrap(api.invoices.folders({ id: item.id }).patch({ parentId: to })), "Déplacé");

  const folders = query.data?.folders ?? [];
  const invoices = query.data?.invoices ?? [];
  const path = pathTo(folders, params.get("dossier"));
  const folderId = path.at(-1)?.id ?? null;
  const wanted = normalize(search);
  // La recherche porte sur tous les dossiers, la navigation sur un seul.
  const shownFolders = folders.filter((f) => (wanted ? normalize(f.name).includes(wanted) : f.parentId === folderId)).sort(byName);
  const shownInvoices = invoices.filter((i) => (wanted ? normalize(`${i.name} ${i.description ?? ""}`).includes(wanted) : i.folderId === folderId)).sort(SORTS[sort]);

  const close = () => setDialog(null);
  function addFiles(list: Iterable<File>) {
    const files = pickPdfs(list);
    if (files.length > 0) setDialog({ kind: "upload", files });
  }
  const nextFile = () => setDialog((d) => (d?.kind === "upload" && d.files.length > 1 ? { kind: "upload", files: d.files.slice(1) } : null));
  const dragProps = (item: Dragged) => (canWrite ? {
    draggable: true,
    onDragStart: (e: DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", item.id); setDragged(item); },
    onDragEnd: () => setDragged(null),
  } : {});
  const drop = (to: string | null) => (item: Dragged) => { setDragged(null); setSearch(""); move.mutate({ item, to }); };

  return (
    <div
      className={`flex min-h-[calc(100dvh-8rem)] flex-col gap-6 rounded-lg ${isDropping ? "outline-2 outline-offset-8 outline-brand-text outline-dashed" : ""}`}
      onDragOver={(e) => { if (canWrite && hasFiles(e)) { e.preventDefault(); setDropping(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false); }}
      onDrop={(e) => { if (canWrite && hasFiles(e)) { e.preventDefault(); setDropping(false); addFiles(e.dataTransfer.files); } }}
    >
      <PageHeader eyebrow="finances" title="Factures">
        {canWrite && (
          <>
            <Button variant="outline" onPress={() => setDialog({ kind: "folder" })}><FolderPlus /> Nouveau dossier</Button>
            <Button onPress={() => picker.current?.click()}><Upload /> Ajouter une facture</Button>
            <input ref={picker} type="file" accept="application/pdf,.pdf" multiple hidden aria-label="Fichiers PDF" onChange={(e) => { addFiles(e.target.files ?? []); e.target.value = ""; }} />
          </>
        )}
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <TextInput label="Rechercher" value={search} onChange={setSearch} placeholder="Dans tous les dossiers" />
        <SelectInput label="Trier par" value={sort} onChange={(v) => setSort(v ?? "recent")} options={[{ value: "recent", label: "Plus récentes" }, { value: "old", label: "Plus anciennes" }, { value: "name", label: "Nom" }]} />
      </div>
      <nav aria-label="Dossier actuel">
        <ol className="flex flex-wrap items-center gap-1 text-sm">
          {[{ id: null, name: "Factures" }, ...path].map((f, i) => (
            <li key={f.id ?? "root"} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} aria-hidden className="text-muted" />}
              <DropZone dragged={f.id === folderId ? null : dragged} onDrop={drop(f.id)}>
                <Link to={folderLink(f.id)} draggable={false} onClick={() => setSearch("")} aria-current={f.id === folderId ? "page" : undefined} className="block rounded px-2 py-1 hover:text-brand-text aria-[current]:font-bold">{f.name}</Link>
              </DropZone>
            </li>
          ))}
        </ol>
      </nav>
      <QueryView query={query}>
        {() => (
          <>
            {shownFolders.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {shownFolders.map((f) => {
                  const count = invoices.filter((i) => i.folderId === f.id).length;
                  const children = folders.filter((x) => x.parentId === f.id).length;
                  return (
                    <li key={f.id} {...dragProps({ type: "folder", id: f.id })}>
                      <DropZone dragged={dragged?.id === f.id ? null : dragged} onDrop={drop(f.id)}>
                        <div className="relative flex items-center gap-3 rounded-lg border border-border bg-surface p-3 focus-within:border-brand-text hover:border-brand-text">
                          <FolderIcon aria-hidden className="shrink-0 fill-brand-soft text-brand-text" size={26} />
                          <div className="min-w-0 flex-1">
                            <Link to={folderLink(f.id)} draggable={false} onClick={() => setSearch("")} title={f.name} className="block truncate font-bold outline-none after:absolute after:inset-0">{f.name}</Link>
                            <p className="truncate text-xs text-muted">{wanted ? pathLabel(folders, f.parentId) : [plural(count, "facture"), children > 0 && plural(children, "dossier")].filter(Boolean).join(" · ")}</p>
                          </div>
                          {canWrite && (
                            <div className="relative z-10 flex shrink-0">
                              <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier le dossier ${f.name}`} onPress={() => setDialog({ kind: "folder", folder: f })}><Pencil /></Button>
                              <ConfirmDelete what={`le dossier ${f.name}`} consequence="Seul un dossier vide peut être supprimé." onConfirm={() => removeFolder.mutate(f.id)} />
                            </div>
                          )}
                        </div>
                      </DropZone>
                    </li>
                  );
                })}
              </ul>
            )}
            {shownInvoices.length > 0 && (
              <DataTable
                label="Factures"
                rows={shownInvoices}
                empty=""
                rowProps={(i) => dragProps({ type: "invoice", id: i.id })}
                columns={[
                  {
                    header: "Facture",
                    className: "w-full",
                    cell: (i) => (
                      <div className="flex items-start gap-3">
                        <FileText size={20} aria-hidden className="mt-0.5 shrink-0 text-highlight" />
                        <div className="min-w-0">
                          <a href={fileUrl(i)} target="_blank" rel="noreferrer" draggable={false} className="font-bold break-words hover:text-brand-text hover:underline">{i.name}</a>
                          <p className="text-xs text-muted sm:hidden">{formatDate(i.issuedAt)}</p>
                          {i.description && <p className="text-xs whitespace-pre-line text-muted">{i.description}</p>}
                          {wanted && <Link to={folderLink(i.folderId)} onClick={() => setSearch("")} className="text-xs text-brand-text hover:underline">{pathLabel(folders, i.folderId)}</Link>}
                        </div>
                      </div>
                    ),
                  },
                  { header: "Date", className: "hidden whitespace-nowrap sm:table-cell", cell: (i) => formatDate(i.issuedAt) },
                  { header: "Ajoutée par", className: "hidden whitespace-nowrap lg:table-cell", cell: (i) => i.createdBy.name },
                  { header: "Taille", className: "hidden whitespace-nowrap md:table-cell", cell: (i) => formatSize(i.size) },
                  {
                    header: "",
                    cell: (i) => (
                      <div className="flex justify-end">
                        <a href={fileUrl(i)} download={`${i.name}.pdf`} draggable={false} aria-label={`Télécharger ${i.name}`} className="hidden rounded-lg p-2 hover:bg-background hover:text-brand-text sm:block"><Download size={16} /></a>
                        {canWrite && (
                          <>
                            <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${i.name}`} onPress={() => setDialog({ kind: "invoice", invoice: i })}><Pencil /></Button>
                            <ConfirmDelete what={`la facture ${i.name}`} consequence="Le PDF sera effacé définitivement." onConfirm={() => removeInvoice.mutate(i.id)} />
                          </>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            )}
            {shownFolders.length + shownInvoices.length === 0 && (
              <Empty>{wanted ? "Rien ne correspond à cette recherche." : canWrite ? "Ce dossier est vide. Glisse des PDF ici, ou utilise le bouton « Ajouter une facture »." : "Ce dossier est vide."}</Empty>
            )}
          </>
        )}
      </QueryView>
      {dialog?.kind === "upload" && (
        <InvoiceForm key={dialog.files.length} file={dialog.files[0]!} remaining={dialog.files.length - 1} folderId={folderId} folders={folders} onClose={close} onSaved={nextFile} />
      )}
      {dialog?.kind === "invoice" && <InvoiceForm invoice={dialog.invoice} folders={folders} onClose={close} onSaved={close} />}
      {dialog?.kind === "folder" && <FolderForm folder={dialog.folder} parentId={dialog.folder ? dialog.folder.parentId : folderId} folders={folders} onClose={close} />}
    </div>
  );
}

/** Reçoit un élément glissé. Inerte si `dragged` est vide. */
function DropZone({ dragged, onDrop, children }: { dragged: Dragged | null; onDrop: (item: Dragged) => void; children: ReactNode }) {
  const [isOver, setOver] = useState(false);
  return (
    <div
      className={`rounded-lg ${dragged && isOver ? "outline-2 outline-brand-text" : ""}`}
      onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { setOver(false); if (dragged) { e.preventDefault(); onDrop(dragged); } }}
    >
      {children}
    </div>
  );
}
