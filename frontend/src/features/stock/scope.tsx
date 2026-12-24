import { STOCK_KIND, STOCK_ROOM, toOptions } from "@/app/labels";
import { SegmentedControl } from "@/ui/buttons";
import type { Kind, Room, StockItem } from "./queries";

/** Onglets des locaux, avec leur nombre d'articles. */
export function RoomTabs({ room, onChange, items }: { room: Room; onChange: (room: Room) => void; items: StockItem[] }) {
  return (
    <nav aria-label="Local" className="flex gap-6 border-b border-border">
      {toOptions(STOCK_ROOM).map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === room}
          onClick={() => onChange(value)}
          className="-mb-px cursor-pointer border-b-3 border-transparent pb-2 font-display text-xl text-muted transition hover:text-foreground aria-pressed:border-brand-text aria-pressed:text-foreground"
        >
          {label} <span className="font-mono text-xs">{items.filter((i) => i.room === value).length}</span>
        </button>
      ))}
    </nav>
  );
}

export function KindFilter({ kind, onChange, items }: { kind: Kind | null; onChange: (kind: Kind | null) => void; items: StockItem[] }) {
  const options = [
    { value: "ALL" as const, label: `Tout (${items.length})` },
    ...toOptions(STOCK_KIND).map((o) => ({ ...o, label: `${o.label} (${items.filter((i) => i.kind === o.value).length})` })),
  ];
  return <SegmentedControl label="Type" value={kind ?? "ALL"} onChange={(v) => onChange(v === "ALL" ? null : v)} options={options} />;
}
