import { formatLongDate } from "@/lib/format";
import { QueryView } from "@/ui/layout";
import { Tile, TitleTile } from "./bento/Tile";
import { usePublicMemos } from "./queries";

export default function PublicMemosPage() {
  return (
    <div className="bento">
      <div className="bento__split bento--fill">
      <TitleTile title="Comptes-rendus">Ce que le BDE décide en réunion.</TitleTile>
      <QueryView query={usePublicMemos()}>
        {(memos) => memos.length === 0 ? <Tile as="div" order={1}><p className="tile__title tile__title--md tile__foot">Aucun compte-rendu public pour l'instant</p></Tile> : (
          <ul className="flex flex-col gap-(--gap)">
            {memos.map((m) => (
              <li key={m.id} className="rounded-(--tile-radius) border border-border bg-surface p-(--pad)">
                <details><summary className="cursor-pointer"><span className="font-display text-2xl">{m.title}</span><span className="block text-xs text-muted">{formatLongDate(m.meetingDate)}</span></summary><p className="mt-4 border-t border-border pt-4 max-w-prose whitespace-pre-line">{m.content}</p></details>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      </div>
    </div>
  );
}
