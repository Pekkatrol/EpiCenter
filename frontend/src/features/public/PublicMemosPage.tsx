import { ChevronDown } from "lucide-react";
import { formatLongDate } from "@/lib/format";
import { QueryView } from "@/ui/layout";
import { PublicPage } from "./PublicPage";
import { usePublicMemos } from "./queries";

export default function PublicMemosPage() {
  return (
    <PublicPage title="Comptes-rendus" lead="Ce que le BDE décide en réunion.">
      <QueryView query={usePublicMemos()}>
        {(memos) => memos.length === 0 ? <p className="panel">Aucun compte-rendu public pour l'instant.</p> : (
          <ul className="agenda">
            {memos.map((m) => (
              <li key={m.id} className="border-b border-border">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 hover:text-brand-text">
                    <span><span className="page__subtitle block">{m.title}</span><span className="text-muted">{formatLongDate(m.meetingDate)}</span></span>
                    <ChevronDown aria-hidden className="shrink-0 transition group-open:rotate-180" />
                  </summary>
                  <p className="max-w-prose pb-8 whitespace-pre-line">{m.content}</p>
                </details>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </PublicPage>
  );
}
