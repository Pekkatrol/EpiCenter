import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MOVEMENT_TYPE, STOCK_KIND, STOCK_ROOM, toOptions } from "@/app/labels";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap } from "@/lib/api";
import { dateInput, formatDateTime, formatUnits, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SegmentedControl } from "@/ui/buttons";
import { NumberInput, SelectInput, TextAreaInput, TextInput } from "@/ui/fields";
import { Empty, QueryView, Row } from "@/ui/layout";
import { FormModal, InfoModal } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import { itemName, useStock, type Kind, type Room, type StockItem } from "./queries";

type FormProps = { item?: StockItem; defaults?: { room: Room; kind: Kind }; onClose: () => void };

export function StockItemForm({ item, defaults = { room: "LOCAL_BDE", kind: "FOOD" }, onClose }: FormProps) {
  const { data: items = [] } = useStock();
  const [name, setName] = useState(item?.name ?? "");
  const [brand, setBrand] = useState(item?.brand ?? "");
  const [room, setRoom] = useState(item?.room ?? defaults.room);
  const [kind, setKind] = useState(item?.kind ?? defaults.kind);
  const [category, setCategory] = useState(item?.category ?? "");
  const [location, setLocation] = useState(item?.location ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "unité");
  const [initialQuantity, setInitialQuantity] = useState<number | null>(1);
  const [pieceCount, setPieceCount] = useState<number | null>(item?.pieceCount ?? null);
  const [pieceUnit, setPieceUnit] = useState(item?.pieceUnit ?? "");
  const [openedCount, setOpenedCount] = useState<number | null>(item?.openedCount ?? null);
  const [minQuantity, setMinQuantity] = useState<number | null>(item?.minQuantity ?? 0);
  const [purchasedAt, setPurchasedAt] = useState(dateInput(item?.purchasedAt));
  const [expiresAt, setExpiresAt] = useState(dateInput(item?.expiresAt));
  const [note, setNote] = useState(item?.note ?? "");
  const quantity = item?.quantity ?? initialQuantity ?? 0;
  const sameKind = items.filter((i) => i.kind === kind);

  const save = useAction(async () => {
    const body = {
      name, room, kind, unit, pieceCount, openedCount,
      brand: orNull(brand),
      category: category.trim() || "Divers",
      location: orNull(location),
      pieceUnit: orNull(pieceUnit),
      minQuantity: minQuantity ?? 0,
      purchasedAt: purchasedAt ? parseDateInput(purchasedAt) : null,
      expiresAt: expiresAt ? parseDateInput(expiresAt) : null,
      note: orNull(note),
    };
    if (item) await unwrap(api.stock({ id: item.id }).patch(body));
    else await unwrap(api.stock.post({ ...body, initialQuantity: initialQuantity ?? 0 }));
  }, item ? "Article modifié" : "Article ajouté");

  return (
    <FormModal title={item ? "Modifier l'article" : "Nouvel article"} isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <div className="flex flex-wrap gap-2">
        <SegmentedControl label="Local" value={room} onChange={setRoom} options={toOptions(STOCK_ROOM)} />
        <SegmentedControl label="Type" value={kind} onChange={setKind} options={toOptions(STOCK_KIND)} />
      </div>
      <TextInput label="Nom" value={name} onChange={setName} isRequired />
      <div className="grid gap-4 sm:grid-cols-2">
        {!item && <NumberInput label="Quantité en stock" value={initialQuantity} onChange={setInitialQuantity} isRequired />}
        <TextInput label="Unité" value={unit} onChange={setUnit} placeholder="paquet, boîte, bouteille…" suggestions={items.map((i) => i.unit)} isRequired />
      </div>
      {item && <p className="text-xs text-muted">En stock : <b>{formatUnits(item.quantity, item.unit)}</b>. La quantité se modifie par une entrée, une sortie ou un comptage, pour garder l'historique juste.</p>}
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="pr-3 font-mono text-xs tracking-[0.15em] text-muted uppercase">Facultatif_</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Marque" value={brand} onChange={setBrand} suggestions={items.map((i) => i.brand)} />
          <TextInput label="Catégorie" value={category} onChange={setCategory} placeholder="Boissons, cuisine…" suggestions={sameKind.map((i) => i.category)} />
          <NumberInput label="Compte individuel" value={pieceCount} onChange={setPieceCount} description="Total restant, ex. 45 sachets" />
          <TextInput label="Unité individuelle" value={pieceUnit} onChange={setPieceUnit} placeholder="sachet, brique…" suggestions={items.map((i) => i.pieceUnit)} />
          <NumberInput label="Dont ouverts" value={openedCount} onChange={setOpenedCount} max={quantity} description="0 = tout est fermé" />
          <NumberInput label="Seuil d'alerte" value={minQuantity} onChange={setMinQuantity} description="En dessous : à racheter" />
          <TextInput label="Date d'achat" type="date" value={purchasedAt} onChange={setPurchasedAt} />
          <TextInput label="Date de péremption" type="date" value={expiresAt} onChange={setExpiresAt} />
          <TextInput label="Rangement" value={location} onChange={setLocation} placeholder="Étagère A, frigo…" suggestions={items.filter((i) => i.room === room).map((i) => i.location)} />
        </div>
        <TextAreaInput label="Note" value={note} onChange={setNote} rows={2} />
      </fieldset>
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
  const [pieceCount, setPieceCount] = useState(item.pieceCount);
  const [openedCount, setOpenedCount] = useState(item.openedCount);
  // Envoyés seulement s'ils ont été corrigés : sinon l'API les accorde à la nouvelle quantité.
  const details = {
    ...(pieceCount !== item.pieceCount && { pieceCount }),
    ...(openedCount !== item.openedCount && { openedCount }),
  };
  const save = useAction(() => unwrap(api.stock({ id: item.id }).movements.post({ type, quantity: quantity ?? 0, reason: orNull(reason), eventId: type === "IN" ? null : eventId, ...details })), "Stock mis à jour");
  return (
    <FormModal title={itemName(item)} submitLabel="Valider" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <p className="text-sm text-muted">Disponible : <b className="text-foreground">{formatUnits(item.available, item.unit)}</b>{item.loaned > 0 && ` (+ ${item.loaned} en prêt)`}</p>
      <SegmentedControl label="Type de mouvement" value={type} onChange={setType} options={MOVES} />
      <NumberInput label="Quantité" value={quantity} onChange={setQuantity} min={1} max={type === "IN" ? undefined : item.available} isRequired />
      {(item.pieceCount !== null || item.openedCount !== null) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {item.pieceCount !== null && <NumberInput label="Individuel restant" value={pieceCount} onChange={setPieceCount} description="Après ce mouvement" />}
          {item.openedCount !== null && <NumberInput label="Ouverts restants" value={openedCount} onChange={setOpenedCount} description="Après ce mouvement" />}
        </div>
      )}
      <TextInput label="Motif" value={reason} onChange={setReason} placeholder={type === "IN" ? "Courses, don…" : "Soirée, casse…"} />
      {type !== "IN" && <SelectInput label="Pour l'événement" value={eventId} onChange={setEventId} options={events} emptyLabel="Aucun" />}
    </FormModal>
  );
}

export function HistoryModal({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const query = useQuery({ queryKey: ["stock", item.id, "movements"], queryFn: () => unwrap(api.stock({ id: item.id }).movements.get()) });
  return (
    <InfoModal title={`Historique · ${itemName(item)}`} onClose={onClose}>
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
