import { Input } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Check, ClipboardCheck, History } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { formatDateTime, orNull, plural } from "@/lib/format";
import { useAction } from "@/lib/query";
import { LinkButton, SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { Empty, PageHeader, Panel, QueryView } from "@/ui/layout";
import { useStock, type StockItem } from "./queries";

const DRAFT_KEY = "stock-count-draft";

/** Comptage en cours, gardé dans le navigateur : verrouiller son téléphone ne perd rien. */
type Draft = Record<string, { expected: number; counted: number }>;

function readDraft(): Draft {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Draft;
  } catch {
    return {};
  }
}

export default function StockCountPage() {
  const stock = useStock();
  return (
    <>
      <PageHeader eyebrow="logistique" title="Inventaire">
        <LinkButton to="/admin/stock" variant="outline">Retour au stock</LinkButton>
      </PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Compter le local" icon={ClipboardCheck}>
          <QueryView query={stock}>{(items) => items.length === 0 ? <Empty>Ajoute d'abord des articles au stock.</Empty> : <CountForm items={items} />}</QueryView>
        </Panel>
        <PastCounts />
      </div>
    </>
  );
}

function CountForm({ items }: { items: StockItem[] }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(readDraft);
  const [note, setNote] = useState("");
  useEffect(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)), [draft]);

  const lines = items.flatMap((i) => (draft[i.id] ? [{ itemId: i.id, ...draft[i.id]! }] : []));
  const gaps = lines.filter((l) => l.counted !== l.expected).length;
  const submit = useAction(async () => {
    const result = await unwrap(api.stock.counts.post({ note: orNull(note), lines }));
    localStorage.removeItem(DRAFT_KEY);
    navigate("/admin/stock");
    return result;
  }, "Inventaire enregistré");

  function setCount(item: StockItem, text: string) {
    setDraft(({ [item.id]: previous, ...rest }) => {
      if (text === "") return rest;
      // `expected` est figé à la première saisie : l'API détecte ainsi un mouvement fait entre-temps.
      const expected = previous?.expected ?? item.available;
      return { ...rest, [item.id]: { expected, counted: Math.max(0, Math.trunc(Number(text))) } };
    });
  }

  // Groupé par emplacement : on compte en se déplaçant d'une étagère à l'autre.
  const groups = Map.groupBy(items, (i) => i.location ?? "Sans emplacement");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!submit.isPending) submit.mutate(undefined); }}>
      <p className="mb-5 text-sm text-muted">Saisis ce que tu vois au local, sans compter le matériel prêté. Une ligne laissée vide n'est pas modifiée.</p>
      {[...groups].sort(([a], [b]) => a.localeCompare(b)).map(([location, group]) => (
        <fieldset key={location} className="mb-6">
          <legend className="mb-2 font-mono text-xs tracking-[0.15em] text-highlight uppercase">{location}_</legend>
          <ul className="flex flex-col gap-2">
            {group.map((item) => {
              const line = draft[item.id];
              const gap = line ? line.counted - line.expected : 0;
              return (
                <li key={item.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1"><b>{item.name}</b><span className="block text-xs text-muted">Attendu : {line?.expected ?? item.available} {item.unit}</span></span>
                  {line && (gap === 0 ? <Check size={16} aria-label="Conforme" className="text-success" /> : <b className="text-danger">{gap > 0 ? "+" : ""}{gap}</b>)}
                  <Input className="w-24 text-right" type="number" inputMode="numeric" min={0} step={1} aria-label={`Quantité comptée pour ${item.name}`} value={line ? String(line.counted) : ""} onChange={(e) => setCount(item, e.target.value)} />
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
      <TextInput label="Note" value={note} onChange={setNote} placeholder="Inventaire après la soirée…" />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <SubmitButton isPending={submit.isPending} isDisabled={lines.length === 0}>Valider l'inventaire</SubmitButton>
        <button type="button" className="cursor-pointer text-sm text-muted underline" onClick={() => setDraft({})}>Tout effacer</button>
        <span className="text-sm text-muted">{lines.length} / {items.length} comptés · {plural(gaps, "écart")}</span>
      </div>
    </form>
  );
}

function PastCounts() {
  const query = useQuery({ queryKey: ["stock", "counts"], queryFn: () => unwrap(api.stock.counts.get()) });
  return (
    <Panel title="Derniers inventaires" icon={History}>
      <QueryView query={query}>
        {(counts) => counts.length === 0 ? <Empty>Aucun inventaire pour l'instant.</Empty> : (
          <ul className="flex flex-col gap-2">
            {counts.map((count) => {
              const gaps = count.lines.filter((l) => l.counted !== l.expected);
              return (
                <li key={count.id} className="rounded-lg border border-border p-3 text-sm">
                  <details>
                    <summary className="cursor-pointer"><b>{formatDateTime(count.createdAt)}</b> · {count.user.name}<span className="block text-xs text-muted">{plural(count.lines.length, "article")}, {plural(gaps.length, "écart")}{count.note && ` · ${count.note}`}</span></summary>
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
