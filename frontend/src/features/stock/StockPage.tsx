import { Button } from "@heroui/react";
import { Archive, ArchiveRestore, ArrowLeftRight, ClipboardCheck, History, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { STOCK_KIND } from "@/app/labels";
import { api, unwrap } from "@/lib/api";
import { formatDate, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { CsvLink, LinkButton, SegmentedControl } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { DataTable, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import { HistoryModal, MovementForm, StockItemForm } from "./forms";
import { useStock, type StockItem } from "./queries";

type View = "all" | "low" | "archived";
type Dialog = { kind: "create" } | { kind: "edit" | "move" | "history"; item: StockItem };

const matches = (item: StockItem, search: string) =>
  [item.name, item.category, item.location ?? ""].some((text) => text.toLowerCase().includes(search.trim().toLowerCase()));

export default function StockPage() {
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const query = useStock(view === "archived");
  const close = () => setDialog(null);

  return (
    <>
      <PageHeader eyebrow="logistique" title="Stock du local">
        <CsvLink href="/api/stock/export.csv" />
        <LinkButton to="/admin/stock/inventaire" variant="outline"><ClipboardCheck size={16} /> Faire l'inventaire</LinkButton>
        <Button onPress={() => setDialog({ kind: "create" })}><Plus /> Article</Button>
      </PageHeader>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SegmentedControl label="Affichage" value={view} onChange={setView} options={[{ value: "all", label: "Tout" }, { value: "low", label: "À racheter" }, { value: "archived", label: "Archivés" }]} />
        <div className="w-full sm:w-72"><TextInput label="Rechercher" value={search} onChange={setSearch} placeholder="Nom, catégorie, emplacement" /></div>
      </div>
      <QueryView query={query}>
        {(items) => (
          <DataTable
            label="Articles en stock"
            rows={items.filter((i) => matches(i, search) && (view !== "low" || i.isLow))}
            empty={view === "low" ? "Rien à racheter, le stock est bon." : "Aucun article."}
            columns={[
              { header: "Article", cell: (i) => <><b>{i.name}</b>{i.expiresAt && <span className={`block text-xs ${isPast(i.expiresAt) ? "font-bold text-danger" : "text-muted"}`}>{isPast(i.expiresAt) ? "Périmé le" : "Périme le"} {formatDate(i.expiresAt)}</span>}</> },
              { header: "Type", cell: (i) => <StatusChip status={STOCK_KIND[i.kind]} /> },
              { header: "Catégorie", cell: (i) => i.category },
              { header: "Emplacement", cell: (i) => i.location ?? "–" },
              {
                header: "Disponible",
                className: "whitespace-nowrap",
                cell: (i) => <><b className={i.isLow ? "text-danger" : ""}>{i.available}</b> {i.unit}{i.loaned > 0 && <span className="block text-xs text-muted">+ {i.loaned} prêté</span>}{i.isLow && <span className="block text-xs text-danger">racheter {i.minQuantity - i.quantity}</span>}</>,
              },
              { header: "", className: "w-0", cell: (i) => <ItemActions item={i} open={(kind) => setDialog({ kind, item: i })} /> },
            ]}
          />
        )}
      </QueryView>
      {dialog?.kind === "create" && <StockItemForm onClose={close} />}
      {dialog?.kind === "edit" && <StockItemForm item={dialog.item} onClose={close} />}
      {dialog?.kind === "move" && <MovementForm item={dialog.item} onClose={close} />}
      {dialog?.kind === "history" && <HistoryModal item={dialog.item} onClose={close} />}
    </>
  );
}

function ItemActions({ item, open }: { item: StockItem; open: (kind: "edit" | "move" | "history") => void }) {
  const isArchived = item.archivedAt !== null;
  const archive = useAction(() => unwrap(api.stock({ id: item.id }).patch({ archived: !isArchived })), isArchived ? "Article restauré" : "Article archivé");
  const remove = useAction(() => unwrap(api.stock({ id: item.id }).delete()), "Article supprimé");
  return (
    <div className="flex justify-end">
      {!isArchived && <Button isIconOnly size="sm" variant="ghost" aria-label={`Entrée ou sortie de ${item.name}`} onPress={() => open("move")}><ArrowLeftRight /></Button>}
      <Button isIconOnly size="sm" variant="ghost" aria-label={`Historique de ${item.name}`} onPress={() => open("history")}><History /></Button>
      <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${item.name}`} onPress={() => open("edit")}><Pencil /></Button>
      <Button isIconOnly size="sm" variant="ghost" aria-label={`${isArchived ? "Restaurer" : "Archiver"} ${item.name}`} onPress={() => archive.mutate()}>{isArchived ? <ArchiveRestore /> : <Archive />}</Button>
      {isArchived && <ConfirmDelete what={item.name} consequence="L'article et tout son historique de mouvements seront supprimés." onConfirm={() => remove.mutate()} />}
    </div>
  );
}
