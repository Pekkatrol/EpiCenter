import { formatLongDate } from "@/lib/format";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { usePublicMemos } from "./queries";

export default function PublicMemosPage() {
  return (
    <>
      <PageHeader eyebrow="transparence" title="Comptes-rendus" />
      <QueryView query={usePublicMemos()}>
        {(memos) => memos.length === 0 ? <Empty>Aucun compte-rendu public.</Empty> : (
          <ul className="flex flex-col gap-3">
            {memos.map((m) => (
              <li key={m.id} className="rounded-lg border border-border bg-surface p-4">
                <details><summary className="cursor-pointer"><span className="font-display text-lg">{m.title}</span><span className="block text-xs text-muted">{formatLongDate(m.meetingDate)}</span></summary><p className="mt-4 border-t border-border pt-4 text-sm whitespace-pre-line">{m.content}</p></details>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}
