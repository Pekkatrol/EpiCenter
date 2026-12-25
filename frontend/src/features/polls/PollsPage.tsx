import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { formatDate, plural } from "@/lib/format";
import { useAction } from "@/lib/query";
import { TextAreaInput, TextInput } from "@/ui/fields";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";

const loadPolls = () => unwrap(api.polls.get());
type PollItem = ItemOf<typeof loadPolls>;

export default function PollsPage() {
  const query = useQuery({ queryKey: ["polls"], queryFn: loadPolls });
  const [isCreating, setCreating] = useState(false);
  return (
    <>
      <PageHeader eyebrow="décisions" title="Sondages internes">
        <Button onPress={() => setCreating(true)}><Plus /> Nouveau sondage</Button>
      </PageHeader>
      <p className="text-sm text-muted">Entre membres du BDE. Seuls les totaux sont affichés, et tu peux changer d'avis tant que le sondage est ouvert.</p>
      <QueryView query={query}>
        {(polls) => polls.length === 0 ? <Empty>Aucun sondage.</Empty> : <ul className="grid items-start gap-4 lg:grid-cols-2">{polls.map((p) => <PollCard key={p.id} poll={p} />)}</ul>}
      </QueryView>
      {isCreating && <PollForm onClose={() => setCreating(false)} />}
    </>
  );
}

function PollCard({ poll }: { poll: PollItem }) {
  const route = api.polls({ id: poll.id });
  const vote = useAction((optionId: string) => unwrap(route.vote.post({ optionId })), "Vote enregistré");
  const setClosed = useAction((closed: boolean) => unwrap(route.patch({ closed })));
  const remove = useAction(() => unwrap(route.delete()), "Sondage supprimé");
  const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
  return (
    <li className="rounded-lg border border-border bg-surface p-4">
      <h2 className="flex items-start justify-between gap-3 font-bold">{poll.question}{poll.closed && <Chip size="sm" variant="soft">Fermé</Chip>}</h2>
      <p className="mt-1 text-xs text-muted">{poll.createdBy.name} · {formatDate(poll.createdAt)} · {plural(total, "vote")}</p>
      <div className="mt-4 flex flex-col gap-2">
        {poll.options.map((o) => {
          const percent = total ? Math.round((o.votes / total) * 100) : 0;
          const isMine = o.id === poll.myOptionId;
          return (
            <button key={o.id} type="button" disabled={poll.closed || vote.isPending} aria-pressed={isMine} onClick={() => vote.mutate(o.id)}
              className={`relative overflow-hidden rounded-lg border px-3 py-2 text-left text-sm enabled:cursor-pointer enabled:hover:border-brand-text ${isMine ? "border-brand-text font-bold" : "border-border"}`}>
              <span aria-hidden className="absolute inset-y-0 left-0 bg-brand-soft" style={{ width: `${percent}%` }} />
              <span className="relative flex justify-between gap-3"><span>{o.text}{isMine && " (ton vote)"}</span><span>{o.votes} · {percent} %</span></span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-end">
        <Button size="sm" variant="ghost" onPress={() => setClosed.mutate(!poll.closed)}>{poll.closed ? "Rouvrir" : "Fermer le vote"}</Button>
        <ConfirmDelete what="ce sondage" onConfirm={() => remove.mutate()} />
      </div>
    </li>
  );
}

function PollForm({ onClose }: { onClose: () => void }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("Oui\nNon");
  const save = useAction(async () => {
    const list = options.split("\n").map((o) => o.trim()).filter(Boolean);
    if (list.length < 2 || list.length > 10) throw new Error("Il faut entre 2 et 10 réponses, une par ligne");
    return unwrap(api.polls.post({ question, options: list }));
  }, "Sondage lancé");
  return (
    <FormModal title="Nouveau sondage" submitLabel="Lancer" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <TextInput label="Question" value={question} onChange={setQuestion} isRequired />
      <TextAreaInput label="Réponses possibles" value={options} onChange={setOptions} description="Une par ligne" isRequired />
    </FormModal>
  );
}
