import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { useState } from "react";
import { MESSAGE_STATUS, toOptions } from "@/app/labels";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { formatDateTime, orNull } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SegmentedControl } from "@/ui/buttons";
import { SelectInput, TextAreaInput } from "@/ui/fields";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete } from "@/ui/overlays";

const loadMessages = () => unwrap(api.messages.get());
type MessageItem = ItemOf<typeof loadMessages>;

export default function MessagesPage() {
  const query = useQuery({ queryKey: ["messages"], queryFn: loadMessages });
  const [view, setView] = useState<"open" | "CONTACT" | "SUGGESTION" | "done">("open");
  const isVisible = (m: MessageItem) => view === "open" ? m.status !== "DONE" : view === "done" ? m.status === "DONE" : m.kind === view;
  return (
    <>
      <PageHeader eyebrow="étudiants" title="Messages & suggestions" />
      <SegmentedControl label="Filtre" value={view} onChange={setView} options={[{ value: "open", label: "À traiter" }, { value: "CONTACT", label: "Contacts" }, { value: "SUGGESTION", label: "Suggestions" }, { value: "done", label: "Traités" }]} />
      <QueryView query={query}>
        {(messages) => {
          const rows = messages.filter(isVisible);
          return rows.length === 0 ? <Empty>Aucun message ici.</Empty> : <ul className="flex max-w-4xl flex-col gap-3">{rows.map((m) => <MessageCard key={m.id} message={m} />)}</ul>;
        }}
      </QueryView>
    </>
  );
}

function MessageCard({ message }: { message: MessageItem }) {
  const [note, setNote] = useState(message.internalNote ?? "");
  const route = api.messages({ id: message.id });
  const update = useAction((body: { status?: MessageItem["status"]; internalNote?: string | null }) => unwrap(route.patch(body)), "Message mis à jour");
  const remove = useAction(() => unwrap(route.delete()), "Message supprimé");
  return (
    <li className={`rounded-lg border bg-surface p-4 ${message.status === "NEW" ? "border-l-3 border-brand-text" : "border-border"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">{message.subject}<Chip size="sm" variant="soft" color={message.kind === "CONTACT" ? "accent" : "warning"}>{message.kind === "CONTACT" ? "Contact" : "Suggestion"}</Chip></p>
          <p className="text-xs text-muted">{message.name} · {formatDateTime(message.createdAt)}</p>
        </div>
        <SelectInput label="Statut" hideLabel className="w-36" value={message.status} onChange={(status) => status && update.mutate({ status })} options={toOptions(MESSAGE_STATUS)} />
        <ConfirmDelete what="ce message" onConfirm={() => remove.mutate()} />
      </div>
      <p className="mt-3 text-sm break-words whitespace-pre-line">{message.content}</p>
      <div className="mt-4 flex flex-col items-start gap-3">
        {message.email && <a className="inline-flex items-center gap-1.5 text-sm text-brand-text hover:underline" href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}><Mail size={14} /> Répondre à {message.email}</a>}
        <TextAreaInput label="Note interne" value={note} onChange={setNote} rows={2} />
        {note !== (message.internalNote ?? "") && <Button size="sm" variant="outline" onPress={() => update.mutate({ internalNote: orNull(note) })}>Enregistrer la note</Button>}
      </div>
    </li>
  );
}
