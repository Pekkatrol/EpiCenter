import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Undo2 } from "lucide-react";
import { useState } from "react";
import { useEventOptions } from "@/features/events/queries";
import { STOCK_ROOM } from "@/app/labels";
import { itemName, useStock } from "@/features/stock/queries";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { dateInput, formatDate, isPast, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SegmentedControl } from "@/ui/buttons";
import { NumberInput, SelectInput, TextInput } from "@/ui/fields";
import { DataTable, PageHeader, QueryView } from "@/ui/layout";
import { FormModal } from "@/ui/overlays";

const loadLoans = () => unwrap(api.loans.get());
type LoanItem = ItemOf<typeof loadLoans>;

export default function LoansPage() {
  const query = useQuery({ queryKey: ["loans"], queryFn: loadLoans });
  const [view, setView] = useState<"open" | "returned">("open");
  const [isCreating, setCreating] = useState(false);
  const [returning, setReturning] = useState<LoanItem | null>(null);
  return (
    <>
      <PageHeader eyebrow="logistique" title="Prêts de matériel">
        <Button onPress={() => setCreating(true)}><Plus /> Nouveau prêt</Button>
      </PageHeader>
      <SegmentedControl label="État" value={view} onChange={setView} options={[{ value: "open", label: "En cours" }, { value: "returned", label: "Rendus" }]} />
      <QueryView query={query}>
        {(loans) => (
          <DataTable
            label="Prêts"
            rows={loans.filter((l) => (view === "open") === (l.returnedAt === null))}
            empty={view === "open" ? "Tout le matériel est au local." : "Aucun prêt terminé."}
            columns={[
              { header: "Matériel", cell: (l) => <><b>{l.item.name}</b> × {l.quantity}{l.event && <span className="block text-xs text-muted">{l.event.title}</span>}</> },
              { header: "Emprunteur", cell: (l) => <>{l.borrowerName}{l.borrowerContact && <span className="block text-xs text-muted">{l.borrowerContact}</span>}</> },
              { header: "Retour prévu", className: "whitespace-nowrap", cell: (l) => formatDate(l.dueAt) },
              {
                header: "État",
                cell: (l) => l.returnedAt
                  ? <Chip size="sm" variant="soft" color={l.lostQuantity ? "danger" : "success"}>{l.lostQuantity ? `${l.lostQuantity} perdu(s)` : `Rendu le ${formatDate(l.returnedAt)}`}</Chip>
                  : <Chip size="sm" variant="soft" color={isPast(l.dueAt) ? "danger" : "accent"}>{isPast(l.dueAt) ? "En retard" : "En cours"}</Chip>,
              },
              { header: "Prêté par", cell: (l) => l.createdBy.name },
              { header: "", cell: (l) => !l.returnedAt && <Button size="sm" variant="outline" onPress={() => setReturning(l)}><Undo2 /> Rendu</Button> },
            ]}
          />
        )}
      </QueryView>
      {isCreating && <LoanForm onClose={() => setCreating(false)} />}
      {returning && <ReturnForm loan={returning} onClose={() => setReturning(null)} />}
    </>
  );
}

function LoanForm({ onClose }: { onClose: () => void }) {
  const { data: stock = [] } = useStock();
  const events = useEventOptions();
  const items = stock.filter((i) => i.available > 0).sort((a, b) => Number(b.kind === "EQUIPMENT") - Number(a.kind === "EQUIPMENT"));
  const [itemId, setItemId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | null>(1);
  const [borrowerName, setBorrowerName] = useState("");
  const [borrowerContact, setBorrowerContact] = useState("");
  const [dueAt, setDueAt] = useState(dateInput(new Date(Date.now() + 7 * 86_400_000)));
  const [note, setNote] = useState("");
  const [eventId, setEventId] = useState<string | null>(null);
  const save = useAction(async () => {
    if (!itemId) throw new Error("Choisis le matériel prêté");
    return unwrap(api.loans.post({ itemId, quantity: quantity ?? 0, borrowerName, borrowerContact: orNull(borrowerContact), dueAt: parseDateInput(dueAt), note: orNull(note), eventId }));
  }, "Prêt enregistré");
  return (
    <FormModal title="Nouveau prêt" submitLabel="Prêter" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <SelectInput label="Matériel" value={itemId} onChange={setItemId} options={items.map((i) => ({ value: i.id, label: `${itemName(i)} · ${STOCK_ROOM[i.room].label} (${i.available} dispo)` }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberInput label="Quantité" value={quantity} onChange={setQuantity} min={1} max={items.find((i) => i.id === itemId)?.available} isRequired />
        <TextInput label="Retour prévu" type="date" value={dueAt} onChange={setDueAt} isRequired />
        <TextInput label="Emprunteur" value={borrowerName} onChange={setBorrowerName} isRequired />
        <TextInput label="Contact" value={borrowerContact} onChange={setBorrowerContact} placeholder="Email, Discord, téléphone" />
      </div>
      <SelectInput label="Pour l'événement" value={eventId} onChange={setEventId} options={events} emptyLabel="Aucun" />
      <TextInput label="Note" value={note} onChange={setNote} placeholder="Caution, état du matériel…" />
    </FormModal>
  );
}

function ReturnForm({ loan, onClose }: { loan: LoanItem; onClose: () => void }) {
  const [lost, setLost] = useState<number | null>(0);
  const save = useAction(() => unwrap(api.loans({ id: loan.id }).return.post({ lostQuantity: lost ?? 0 })), "Retour enregistré");
  return (
    <FormModal title="Retour de matériel" submitLabel="Confirmer le retour" size="sm" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <p className="text-sm">{loan.quantity} × <b>{loan.item.name}</b> prêté à {loan.borrowerName}.</p>
      <NumberInput label="Quantité perdue ou cassée" value={lost} onChange={setLost} max={loan.quantity} description="Sera retirée du stock" />
    </FormModal>
  );
}
