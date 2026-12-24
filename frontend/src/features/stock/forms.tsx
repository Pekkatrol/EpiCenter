import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MOVEMENT_TYPE, STOCK_KIND, toOptions } from "@/app/labels";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap } from "@/lib/api";
import { dateInput, formatDateTime, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SegmentedControl } from "@/ui/buttons";
import { NumberInput, SelectInput, TextAreaInput, TextInput } from "@/ui/fields";
import { Empty, QueryView, Row } from "@/ui/layout";
import { FormModal, InfoModal } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import { useStock, type StockItem } from "./queries";

export function StockItemForm({ item, onClose }: { item?: StockItem; onClose: () => void }) {
  const { data: items = [] } = useStock();
  const [name, setName] = useState(item?.name ?? "");
  const [kind, setKind] = useState(item?.kind ?? "CONSUMABLE");
  const [category, setCategory] = useState(item?.category ?? "");
  const [location, setLocation] = useState(item?.location ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "unité");
  const [initialQuantity, setInitialQuantity] = useState<number | null>(0);
  const [minQuantity, setMinQuantity] = useState<number | null>(item?.minQuantity ?? 0);
  const [expiresAt, setExpiresAt] = useState(dateInput(item?.expiresAt));
  const [note, setNote] = useState(item?.note ?? "");

  const save = useAction(async () => {
    const body = { name, kind, category: category.trim() || "Divers", location: orNull(location), unit, minQuantity: minQuantity ?? 0, expiresAt: expiresAt ? parseDateInput(expiresAt) : null, note: orNull(note) };
    if (item) await unwrap(api.stock({ id: item.id }).patch(body));
    else await unwrap(api.stock.post({ ...body, initialQuantity: initialQuantity ?? 0 }));
  }, item ? "Article modifié" : "Article ajouté");

  return (
    <FormModal title={item ? "Modifier l'article" : "Nouvel article"} isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <TextInput label="Nom" value={name} onChange={setName} isRequired />
      <SegmentedControl label="Type" value={kind} onChange={setKind} options={toOptions(STOCK_KIND)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Catégorie" value={category} onChange={setCategory} placeholder="Boissons, son…" suggestions={items.map((i) => i.category)} />
        <TextInput label="Emplacement" value={location} onChange={setLocation} placeholder="Étagère A, frigo…" suggestions={items.map((i) => i.location)} />
        <TextInput label="Unité" value={unit} onChange={setUnit} placeholder="canette, pièce…" suggestions={items.map((i) => i.unit)} isRequired />
        {!item && <NumberInput label="Quantité actuelle" value={initialQuantity} onChange={setInitialQuantity} isRequired />}
        <NumberInput label="Seuil d'alerte" value={minQuantity} onChange={setMinQuantity} description="En dessous : à racheter" />
        <TextInput label="Péremption" type="date" value={expiresAt} onChange={setExpiresAt} />
      </div>
      <TextAreaInput label="Note" value={note} onChange={setNote} rows={2} />
      {item && <p className="text-xs text-muted">La quantité se modifie par une entrée, une sortie ou un inventaire, pour garder l'historique juste.</p>}
    </FormModal>
  );
}

const MOVES = (["IN", "OUT", "LOSS"] as const).map((value) => ({ value, label: MOVEMENT_TYPE[value].label }));

export function MovementForm({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const events = useEventOptions();
  const [type, setType] = useState<"IN" | "OUT" | "LOSS">("OUT");
  const [quantity, setQuantity] = useState<number | null>(1);
  const [reason, setReason] = useState("");
  const [eventId, setEventId] = useState<string | null>(null);
  const save = useAction(() => unwrap(api.stock({ id: item.id }).movements.post({ type, quantity: quantity ?? 0, reason: orNull(reason), eventId })), "Stock mis à jour");
  return (
    <FormModal title={item.name} submitLabel="Valider" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <p className="text-sm text-muted">Disponible : <b className="text-foreground">{item.available} {item.unit}</b>{item.loaned > 0 && ` (+ ${item.loaned} prêté)`}</p>
      <SegmentedControl label="Type de mouvement" value={type} onChange={setType} options={MOVES} />
      <NumberInput label="Quantité" value={quantity} onChange={setQuantity} min={1} max={type === "IN" ? undefined : item.available} isRequired />
      <TextInput label="Motif" value={reason} onChange={setReason} placeholder={type === "IN" ? "Courses, don…" : "Soirée, casse…"} />
      {type !== "IN" && <SelectInput label="Pour l'événement" value={eventId} onChange={setEventId} options={events} emptyLabel="Aucun" />}
    </FormModal>
  );
}

export function HistoryModal({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const query = useQuery({ queryKey: ["stock", item.id, "movements"], queryFn: () => unwrap(api.stock({ id: item.id }).movements.get()) });
  return (
    <InfoModal title={`Historique · ${item.name}`} onClose={onClose}>
      <QueryView query={query}>
        {(movements) => movements.length === 0 ? <Empty>Aucun mouvement.</Empty> : (
          <ul className="flex flex-col gap-2">
            {movements.map((m) => (
              <Row key={m.id}>
                <StatusChip status={MOVEMENT_TYPE[m.type]} />
                <span className="min-w-0 flex-1">
                  {m.reason ?? "Sans motif"}{m.event && ` · ${m.event.title}`}
                  <span className="block text-xs text-muted">{m.user.name} · {formatDateTime(m.createdAt)}</span>
                </span>
                <span className="text-right font-bold">{m.delta > 0 ? "+" : ""}{m.delta}<span className="block text-xs font-normal text-muted">→ {m.quantityAfter}</span></span>
              </Row>
            ))}
          </ul>
        )}
      </QueryView>
    </InfoModal>
  );
}
