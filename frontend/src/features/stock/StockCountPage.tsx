import { Input } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Check, ClipboardCheck, History } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { STOCK_KIND, STOCK_ROOM } from "@/app/labels";
import { api, unwrap } from "@/lib/api";
import { formatDateTime, formatUnits, orNull, plural } from "@/lib/format";
import { useAction } from "@/lib/query";
import { LinkButton, SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { Empty, PageHeader, Panel, QueryView } from "@/ui/layout";
import { itemName, KINDS, useScope, useStock, type Kind, type Room, type StockItem } from "./queries";
import { KindFilter, RoomTabs } from "./scope";

const DRAFT_KEY = "stock-count-draft";

/** Comptage en cours, gardé dans le navigateur : verrouiller son téléphone ne perd rien. */
type Draft = Record<string, { expected: number; counted: number; pieceCount?: number; openedCount?: number }>;

function readDraft(): Draft {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Draft;
  } catch {
    return {};
  }
}

export default function StockCountPage() {
  const scope = useScope();
  const stock = useStock();
  return (
    <>
      <PageHeader eyebrow="logistique" title="Comptage">
        <LinkButton to={`/admin/stock?${scope.search}`} variant="outline">Retour à l'inventaire</LinkButton>
      </PageHeader>
      <QueryView query={stock}>
        {(items) => {
          const inRoom = items.filter((i) => i.room === scope.room);
          return (
            <>
              <RoomTabs room={scope.room} onChange={scope.setRoom} items={items} />
              <KindFilter kind={scope.kind} onChange={scope.setKind} items={inRoom} />
              <div className="grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
                <Panel title={`${STOCK_ROOM[scope.room].label}${scope.kind ? ` · ${STOCK_KIND[scope.kind].label}` : ""}`} icon={ClipboardCheck}>
                  <CountForm items={inRoom.filter((i) => !scope.kind || i.kind === scope.kind)} room={scope.room} kind={scope.kind} />
                </Panel>
                <PastCounts />
              </div>
            </>
          );
        }}
      </QueryView>
    </>
  );
}

const parseCount = (text: string) => Math.max(0, Math.trunc(Number(text)));

function CountForm({ items, room, kind }: { items: StockItem[]; room: Room; kind: Kind | null }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(readDraft);
  const [note, setNote] = useState("");
  useEffect(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)), [draft]);

  // Seul ce qui est affiché est validé : le brouillon des autres listes est conservé.
  const lines = items.flatMap((i) => (draft[i.id] ? [{ itemId: i.id, ...draft[i.id]! }] : []));
  const gaps = lines.filter((l) => l.counted !== l.expected).length;
  const clearVisible = () => {
    const ids = new Set(items.map((i) => i.id));
    return Object.fromEntries(Object.entries(draft).filter(([id]) => !ids.has(id)));
  };
  const submit = useAction(async () => {
    const result = await unwrap(api.stock.counts.post({ room, kind, note: orNull(note), lines }));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(clearVisible()));
    navigate(`/admin/stock?local=${room}${kind ? `&type=${kind}` : ""}`);
    return result;
  }, "Comptage enregistré");

  function setCount(item: StockItem, text: string) {
    setDraft(({ [item.id]: previous, ...rest }) => {
      if (text === "") return rest;
      // `expected` est figé à la première saisie : l'API détecte ainsi un mouvement fait entre-temps.
      return { ...rest, [item.id]: { ...previous, expected: previous?.expected ?? item.available, counted: parseCount(text) } };
    });
  }
  /** Vide = inchangé. */
  function setDetail(item: StockItem, field: "pieceCount" | "openedCount", text: string) {
    setDraft((current) => {
      const { [field]: _, ...line } = current[item.id]!;
      return { ...current, [item.id]: text === "" ? line : { ...line, [field]: parseCount(text) } };
    });
  }

  if (items.length === 0) return <Empty>Rien à compter ici.</Empty>;
  // Groupé par type, puis par rangement : on compte en se déplaçant d'une étagère à l'autre.
  const groups = KINDS.flatMap((k) =>
    [...Map.groupBy(items.filter((i) => i.kind === k), (i) => i.location ?? "")]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([location, group]) => ({ title: [STOCK_KIND[k].label, location].filter(Boolean).join(" · "), group })),
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!submit.isPending) submit.mutate(undefined); }}>
      <p className="mb-5 text-sm text-muted">Saisis ce que tu vois, sans compter le matériel prêté. Une ligne laissée vide n'est pas modifiée.</p>
      {groups.map(({ title, group }) => (
        <fieldset key={title} className="mb-6">
          <legend className="mb-2 font-mono text-xs tracking-[0.15em] text-highlight uppercase">{title}_</legend>
          <ul className="flex flex-col gap-2">
            {group.map((item) => {
              const line = draft[item.id];
              const gap = line ? line.counted - line.expected : 0;
              const name = itemName(item);
              return (
                <li key={item.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1"><b>{name}</b><span className="block text-xs text-muted">Attendu : {formatUnits(line?.expected ?? item.available, item.unit)}</span></span>
                    {line && (gap === 0 ? <Check size={16} aria-label="Conforme" className="text-success" /> : <b className="text-danger">{gap > 0 ? "+" : ""}{gap}</b>)}
                    <Input className="w-24 text-right" type="number" inputMode="numeric" min={0} step={1} aria-label={`Quantité comptée pour ${name}`} value={line ? String(line.counted) : ""} onChange={(e) => setCount(item, e.target.value)} />
                  </div>
                  {line && line.counted > 0 && (item.kind === "FOOD" || item.pieceCount !== null || item.openedCount !== null) && (
                    <div className="mt-2 flex flex-wrap justify-end gap-x-4 gap-y-2 text-xs text-muted">
                      <DetailInput label="Individuel" item={name} current={item.pieceCount} value={line.pieceCount} onChange={(text) => setDetail(item, "pieceCount", text)} />
                      <DetailInput label="Ouverts" item={name} current={item.openedCount} value={line.openedCount} max={line.counted + item.loaned} onChange={(text) => setDetail(item, "openedCount", text)} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
      <TextInput label="Note" value={note} onChange={setNote} placeholder="Comptage après la soirée…" />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <SubmitButton isPending={submit.isPending} isDisabled={lines.length === 0}>Valider le comptage</SubmitButton>
        <button type="button" className="cursor-pointer text-sm text-muted underline" onClick={() => setDraft(clearVisible())}>Tout effacer</button>
        <span className="text-sm text-muted">{lines.length} / {items.length} comptés · {plural(gaps, "écart")}</span>
      </div>
    </form>
  );
}

type DetailProps = { label: string; item: string; current: number | null; value?: number; max?: number; onChange: (text: string) => void };

function DetailInput({ label, item, current, value, max, onChange }: DetailProps) {
  return (
    <label className="flex items-center gap-2">
      {label}
      <Input className="w-20 text-right" type="number" inputMode="numeric" min={0} max={max} step={1} aria-label={`${label} pour ${item}`} placeholder={current === null ? "–" : String(current)} value={value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function PastCounts() {
  const query = useQuery({ queryKey: ["stock", "counts"], queryFn: () => unwrap(api.stock.counts.get()) });
  return (
    <Panel title="Derniers comptages" icon={History}>
      <QueryView query={query}>
        {(counts) => counts.length === 0 ? <Empty>Aucun comptage pour l'instant.</Empty> : (
          <ul className="flex flex-col gap-2">
            {counts.map((count) => {
              const gaps = count.lines.filter((l) => l.counted !== l.expected);
              return (
                <li key={count.id} className="rounded-lg border border-border p-3 text-sm">
                  <details>
                    <summary className="cursor-pointer"><b>{formatDateTime(count.createdAt)}</b> · {count.user.name}<span className="block text-xs text-muted">{STOCK_ROOM[count.room].label}{count.kind && ` · ${STOCK_KIND[count.kind].label}`} · {plural(count.lines.length, "article")}, {plural(gaps.length, "écart")}{count.note && ` · ${count.note}`}</span></summary>
                    <ul className="mt-2 text-xs">{gaps.map((l) => <li key={l.id}>{l.item.name} : {l.expected} → <b>{l.counted}</b></li>)}{gaps.length === 0 && <li>Tout était conforme.</li>}</ul>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </QueryView>
    </Panel>
  );
}
