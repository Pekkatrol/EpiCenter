import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { dateInput, formatLongDate, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SwitchInput, TextAreaInput, TextInput } from "@/ui/fields";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";

const loadMemos = () => unwrap(api.memos.get());
type MemoItem = ItemOf<typeof loadMemos>;

export default function MemosPage() {
  const query = useQuery({ queryKey: ["memos"], queryFn: loadMemos });
  const [form, setForm] = useState<{ memo?: MemoItem } | null>(null);
  const remove = useAction((id: string) => unwrap(api.memos({ id }).delete()), "Compte-rendu supprimé");
  return (
    <>
      <PageHeader eyebrow="réunions" title="Comptes-rendus">
        <Button onPress={() => setForm({})}><Plus /> Nouveau compte-rendu</Button>
      </PageHeader>
      <QueryView query={query}>
        {(memos) => memos.length === 0 ? <Empty>Aucun compte-rendu.</Empty> : (
          <ul className="flex max-w-4xl flex-col gap-3">
            {memos.map((m) => (
              <li key={m.id} className="rounded-lg border border-border bg-surface p-4">
                <details>
                  <summary className="cursor-pointer">
                    <span className="font-display text-lg">{m.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">{formatLongDate(m.meetingDate)} · {m.createdBy.name}{m.visibility === "PUBLIC" && <Chip size="sm" variant="soft" color="warning">Visible sur le site</Chip>}</span>
                  </summary>
                  <p className="mt-4 border-t border-border pt-4 text-sm whitespace-pre-line">{m.content}</p>
                  <div className="mt-3 flex justify-end">
                    <Button size="sm" variant="ghost" onPress={() => setForm({ memo: m })}><Pencil /> Modifier</Button>
                    <ConfirmDelete what={`le compte-rendu ${m.title}`} onConfirm={() => remove.mutate(m.id)} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {form && <MemoForm memo={form.memo} onClose={() => setForm(null)} />}
    </>
  );
}

const TEMPLATE = "Présents :\n\nOrdre du jour :\n- \n\nDécisions :\n- \n\nÀ faire :\n- ";

function MemoForm({ memo, onClose }: { memo?: MemoItem; onClose: () => void }) {
  const [title, setTitle] = useState(memo?.title ?? "");
  const [meetingDate, setMeetingDate] = useState(dateInput(memo?.meetingDate ?? new Date()));
  const [content, setContent] = useState(memo?.content ?? TEMPLATE);
  const [isPublic, setPublic] = useState(memo?.visibility === "PUBLIC");
  const save = useAction(async () => {
    const body = { title, meetingDate: parseDateInput(meetingDate), content, visibility: isPublic ? ("PUBLIC" as const) : ("INTERNAL" as const) };
    return memo ? unwrap(api.memos({ id: memo.id }).patch(body)) : unwrap(api.memos.post(body));
  }, "Compte-rendu enregistré");
  return (
    <FormModal title={memo ? "Modifier le compte-rendu" : "Nouveau compte-rendu"} size="lg" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <TextInput label="Titre" value={title} onChange={setTitle} isRequired />
        <TextInput label="Date de la réunion" type="date" value={meetingDate} onChange={setMeetingDate} isRequired />
      </div>
      <TextAreaInput label="Contenu" value={content} onChange={setContent} rows={12} isRequired />
      <SwitchInput label="Visible par tous sur le site public" value={isPublic} onChange={setPublic} />
    </FormModal>
  );
}
