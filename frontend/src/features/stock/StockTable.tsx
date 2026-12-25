import { Button } from "@heroui/react";
import { Archive, ArchiveRestore, ArrowLeftRight, History, Pencil } from "lucide-react";
import { api, unwrap } from "@/lib/api";
import { formatDate, formatUnits } from "@/lib/format";
import { useAction } from "@/lib/query";
import { DataTable } from "@/ui/layout";
import { ConfirmDelete } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import { expiryState, itemName, type Kind, type StockItem } from "./queries";

export type ItemDialog = "edit" | "move" | "history";
type Props = { label: string; kind: Kind; items: StockItem[]; onOpen: (kind: ItemDialog, item: StockItem) => void };

/** Tableau sur grand écran, fiches sur téléphone. */
export function StockTable({ label, kind, items, onOpen }: Props) {
  const isFood = kind === "FOOD";
  return (
    <>
      <div className="hidden lg:block">
        <DataTable
          label={label}
          rows={items}
          empty="Aucun article."
          columns={[
            { header: "Article", cell: (i) => <Name item={i} /> },
            { header: "Marque", cell: (i) => i.brand ?? "–" },
            { header: "En stock", className: "whitespace-nowrap", cell: (i) => <Quantity item={i} /> },
            { header: "Individuel", className: "whitespace-nowrap", cell: (i) => pieces(i) ?? "–" },
            { header: "État", cell: (i) => <Status item={i} fallback="–" /> },
            { header: "Achat", className: "whitespace-nowrap", cell: (i) => (i.purchasedAt ? formatDate(i.purchasedAt) : "–") },
            ...(isFood ? [{ header: "Péremption", className: "whitespace-nowrap", cell: (i: StockItem) => <Expiry item={i} /> }] : []),
            { header: "", className: "w-0", cell: (i) => <ItemActions item={i} open={(d) => onOpen(d, i)} /> },
          ]}
        />
      </div>
      <ul className="flex flex-col gap-2 lg:hidden">
        {items.map((i) => (
          <li key={i.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><Name item={i} /></div>
              <div className="shrink-0 text-right"><Quantity item={i} /></div>
            </div>
            <div className="mt-1 flex items-end justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                {[i.brand, pieces(i)].filter(Boolean).join(" · ")}
                <Status item={i} />
                {i.expiresAt && <span>Périme le <Expiry item={i} /></span>}
                {i.purchasedAt && <span>Acheté le {formatDate(i.purchasedAt)}</span>}
              </div>
              <ItemActions item={i} open={(d) => onOpen(d, i)} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const pieces = (item: StockItem) => (item.pieceCount === null ? null : formatUnits(item.pieceCount, item.pieceUnit ?? "pièce"));

function Name({ item }: { item: StockItem }) {
  return (
    <>
      <b>{item.name}</b>
      <span className="block text-xs text-muted">{[item.category, item.location].filter(Boolean).join(" · ")}</span>
      {item.note && <span className="block text-xs text-muted italic">{item.note}</span>}
    </>
  );
}

function Quantity({ item }: { item: StockItem }) {
  return (
    <>
      <b className={item.isLow ? "text-danger" : ""}>{formatUnits(item.available, item.unit)}</b>
      {item.loaned > 0 && <span className="block text-xs text-muted">+ {item.loaned} en prêt</span>}
      {item.isLow && <span className="block text-xs text-danger">racheter {item.minQuantity - item.quantity}</span>}
    </>
  );
}

function Expiry({ item }: { item: StockItem }) {
  if (!item.expiresAt) return "–";
  const state = expiryState(item);
  return <span className={state === "expired" ? "font-bold text-danger" : state === "soon" ? "font-bold" : ""}>{formatDate(item.expiresAt)}</span>;
}

function Status({ item, fallback = null }: { item: StockItem; fallback?: string | null }) {
  const expiry = expiryState(item);
  const opened = item.openedCount ?? 0;
  if (!expiry && item.openedCount === null) return fallback;
  return (
    <span className="flex flex-wrap gap-1">
      {expiry === "expired" && <StatusChip status={{ label: "Date dépassée", color: "danger" }} />}
      {expiry === "soon" && <StatusChip status={{ label: "Bientôt périmé", color: "warning" }} />}
      {opened > 0 && <StatusChip status={{ label: item.quantity === 1 ? "Ouvert" : `${opened} ouvert${opened > 1 ? "s" : ""}`, color: "accent" }} />}
      {item.openedCount === 0 && item.quantity > 0 && <StatusChip status={{ label: "Fermé", color: "default" }} />}
    </span>
  );
}

function ItemActions({ item, open }: { item: StockItem; open: (kind: ItemDialog) => void }) {
  const name = itemName(item);
  const isArchived = item.archivedAt !== null;
  const archive = useAction(() => unwrap(api.stock({ id: item.id }).patch({ archived: !isArchived })), isArchived ? "Article restauré" : "Article archivé");
  const remove = useAction(() => unwrap(api.stock({ id: item.id }).delete()), "Article supprimé");
  return (
    <div className="flex shrink-0 justify-end">
      {!isArchived && <Button isIconOnly size="sm" variant="ghost" aria-label={`Entrée ou sortie de ${name}`} onPress={() => open("move")}><ArrowLeftRight /></Button>}
      <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${name}`} onPress={() => open("edit")}><Pencil /></Button>
      <Button isIconOnly size="sm" variant="ghost" aria-label={`Historique de ${name}`} onPress={() => open("history")}><History /></Button>
      <Button isIconOnly size="sm" variant="ghost" aria-label={`${isArchived ? "Restaurer" : "Archiver"} ${name}`} onPress={() => archive.mutate()}>{isArchived ? <ArchiveRestore /> : <Archive />}</Button>
      {isArchived && <ConfirmDelete what={name} consequence="L'article et tout son historique de mouvements seront supprimés." onConfirm={() => remove.mutate()} />}
    </div>
  );
}
