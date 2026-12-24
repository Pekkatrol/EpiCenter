import { Button } from "@heroui/react";
import { Armchair, ClipboardCheck, Cookie, PartyPopper, Plus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { STOCK_KIND } from "@/app/labels";
import { CsvLink, LinkButton } from "@/ui/buttons";
import { SelectInput, TextInput } from "@/ui/fields";
import { Empty, IconTile, PageHeader, QueryView, type Tone } from "@/ui/layout";
import { HistoryModal, MovementForm, StockItemForm } from "./forms";
import { expiryState, KINDS, useScope, useStock, type Kind, type StockItem } from "./queries";
import { KindFilter, RoomTabs } from "./scope";
import { StockTable, type ItemDialog } from "./StockTable";

const STATES = [
  { value: "opened", label: "Ouverts" },
  { value: "expiring", label: "Périmés ou bientôt" },
  { value: "low", label: "À racheter" },
  { value: "archived", label: "Archivés" },
] as const;
type State = (typeof STATES)[number]["value"];
type Sort = "name" | "expiry" | "quantity";

const KIND_STYLE: Record<Kind, { icon: LucideIcon; tone: Tone }> = {
  FOOD: { icon: Cookie, tone: "success" },
  EQUIPMENT: { icon: Armchair, tone: "brand" },
  DECORATION: { icon: PartyPopper, tone: "warning" },
};

/** Sans accents ni majuscules : « peche » trouve « Pêche ». */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const matches = (item: StockItem, search: string) =>
  normalize([item.name, item.brand, item.category, item.location, item.note].join(" ")).includes(normalize(search));

const STATE_TEST: Record<State, (item: StockItem) => boolean> = {
  opened: (i) => (i.openedCount ?? 0) > 0,
  expiring: (i) => expiryState(i) !== null,
  low: (i) => i.isLow,
  archived: () => true,
};
const SORTS: Record<Sort, (a: StockItem, b: StockItem) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, "fr"),
  expiry: (a, b) => (a.expiresAt?.getTime() ?? Infinity) - (b.expiresAt?.getTime() ?? Infinity) || SORTS.name(a, b),
  quantity: (a, b) => a.available - b.available || SORTS.name(a, b),
};

const unique = (values: (string | null)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "fr")).map((value) => ({ value, label: value }));

export default function StockPage() {
  const scope = useScope();
  const [search, setSearch] = useState("");
  const [state, setState] = useState<State | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("name");
  const [dialog, setDialog] = useState<{ kind: "create" } | { kind: ItemDialog; item: StockItem } | null>(null);
  const query = useStock(state === "archived");
  const close = () => setDialog(null);
  const isFiltered = !!(search || state || brand || category);
  const reset = () => { setSearch(""); setState(null); setBrand(null); setCategory(null); };
  // Une marque ou une catégorie peut ne pas exister dans l'autre local.
  const changeRoom = (room: typeof scope.room) => { setBrand(null); setCategory(null); scope.setRoom(room); };
  const changeKind = (kind: Kind | null) => { setBrand(null); setCategory(null); scope.setKind(kind); };

  return (
    <>
      <PageHeader eyebrow="logistique" title="Inventaire">
        <CsvLink href={`/api/stock/export.csv?room=${scope.room}${scope.kind ? `&kind=${scope.kind}` : ""}`} />
        <LinkButton to={`/admin/stock/comptage?${scope.search}`} variant="outline"><ClipboardCheck size={16} /> Compter</LinkButton>
        <Button onPress={() => setDialog({ kind: "create" })}><Plus /> Article</Button>
      </PageHeader>
      <QueryView query={query}>
        {(items) => {
          const inRoom = items.filter((i) => i.room === scope.room);
          const inScope = inRoom.filter((i) => !scope.kind || i.kind === scope.kind);
          const visible = inScope
            .filter((i) => matches(i, search) && (!brand || i.brand === brand) && (!category || i.category === category) && (!state || STATE_TEST[state](i)))
            .sort(SORTS[sort]);
          const groups = KINDS.map((kind) => ({ kind, rows: visible.filter((i) => i.kind === kind) })).filter((g) => g.rows.length > 0);
          return (
            <>
              <RoomTabs room={scope.room} onChange={changeRoom} items={items} />
              <KindFilter kind={scope.kind} onChange={changeKind} items={inRoom} />
              <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
                <div className="col-span-2 lg:col-span-1"><TextInput label="Rechercher" value={search} onChange={setSearch} placeholder="Nom, marque, catégorie…" /></div>
                <SelectInput label="État" value={state} onChange={setState} options={STATES} emptyLabel="Tous" />
                <SelectInput label="Marque" value={brand} onChange={setBrand} options={unique(inScope.map((i) => i.brand))} emptyLabel="Toutes" />
                <SelectInput label="Catégorie" value={category} onChange={setCategory} options={unique(inScope.map((i) => i.category))} emptyLabel="Toutes" />
                <SelectInput label="Trier par" value={sort} onChange={(v) => setSort(v ?? "name")} options={[{ value: "name", label: "Nom" }, { value: "expiry", label: "Péremption" }, { value: "quantity", label: "Quantité" }]} />
              </div>
              {isFiltered && (
                <p className="text-sm text-muted" role="status">
                  {visible.length} sur {inScope.length} · <button type="button" className="cursor-pointer text-brand-text underline" onClick={reset}>Effacer les filtres</button>
                </p>
              )}
              {groups.length === 0 && <Empty>{isFiltered ? "Aucun article ne correspond à ces filtres." : "Aucun article ici pour l'instant."}</Empty>}
              {groups.map(({ kind, rows }) => (
                <section key={kind} aria-label={STOCK_KIND[kind].label} className="flex flex-col gap-3">
                  <h2 className="flex items-center gap-3 font-display text-xl">
                    <IconTile {...KIND_STYLE[kind]} /> {STOCK_KIND[kind].label} <span className="font-mono text-xs text-muted">{rows.length}</span>
                  </h2>
                  <StockTable label={STOCK_KIND[kind].label} kind={kind} items={rows} onOpen={(d, item) => setDialog({ kind: d, item })} />
                </section>
              ))}
            </>
          );
        }}
      </QueryView>
      {dialog?.kind === "create" && <StockItemForm defaults={{ room: scope.room, kind: scope.kind ?? "FOOD" }} onClose={close} />}
      {dialog?.kind === "edit" && <StockItemForm item={dialog.item} onClose={close} />}
      {dialog?.kind === "move" && <MovementForm item={dialog.item} onClose={close} />}
      {dialog?.kind === "history" && <HistoryModal item={dialog.item} onClose={close} />}
    </>
  );
}
