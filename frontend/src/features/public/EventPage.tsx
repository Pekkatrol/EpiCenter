import { useState } from "react";
import { useParams } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { formatRange, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { PageHeader, Panel, QueryView } from "@/ui/layout";
import { usePublicEvent, type PublicEvent } from "./queries";

export default function PublicEventPage() {
  const { id = "" } = useParams();
  return (
    <QueryView query={usePublicEvent(id)}>
      {(event) => (
        <>
          <PageHeader eyebrow={event.category ?? "événement"} title={event.title} />
          <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
            <div className="flex flex-col gap-4">
              {event.imageUrl && <img src={event.imageUrl} alt="" className="w-full rounded-lg border border-border object-cover" />}
              <p className="font-bold">{formatRange(event.startsAt, event.endsAt)}{event.location && ` · ${event.location}`}</p>
              <p className="whitespace-pre-line">{event.description}</p>
            </div>
            <Registration event={event} />
          </div>
        </>
      )}
    </QueryView>
  );
}

function Registration({ event }: { event: PublicEvent }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const register = useAction(() => unwrap(api.public.events({ id: event.id }).register.post({ name, email })));
  const left = event.capacity === null ? null : event.capacity - event._count.registrations;

  const closedReason =
    event.status === "CANCELLED" ? "Cet événement est annulé."
    : isPast(event.endsAt) ? "Cet événement est terminé."
    : !event.registrationOpen ? "Pas d'inscription en ligne pour cet événement."
    : null;

  let content;
  if (register.isSuccess) content = <p role="status">C'est noté, à bientôt !</p>;
  else if (closedReason) content = <p className="text-sm text-muted">{closedReason}</p>;
  else if (left !== null && left <= 0) content = <p className="text-sm text-muted">C'est complet.</p>;
  else
    content = (
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!register.isPending) register.mutate(undefined); }}>
        {left !== null && <p className="text-sm text-muted">{left} place(s) restante(s)</p>}
        <TextInput label="Prénom et nom" autoComplete="name" value={name} onChange={setName} isRequired />
        <TextInput label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} isRequired />
        <SubmitButton isPending={register.isPending}>Je m'inscris</SubmitButton>
        <p className="text-xs text-muted">Ton nom et ton email ne servent qu'à organiser cet événement, seul le BDE les voit.</p>
      </form>
    );
  return <Panel title="Inscription">{content}</Panel>;
}
