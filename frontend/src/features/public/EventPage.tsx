import { useState } from "react";
import { useParams } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { formatRange, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { QueryView } from "@/ui/layout";
import { Tile } from "./bento/Tile";
import { Waves } from "./bento/Waves";
import { usePublicEvent, type PublicEvent } from "./queries";

export default function PublicEventPage() {
  const { id = "" } = useParams();
  return (
    <QueryView query={usePublicEvent(id)}>
      {(event) => (
        <div className="bento">
          <div className="bento__split bento--fill">
            <div className="bento__col">
            <EventBanner event={event} />
            <Tile as="div" className="tile--auto gap-4 text-lg" order={1}>
              {event.imageUrl && <img src={event.imageUrl} alt="" className="max-h-[80dvh] w-full rounded-lg object-contain" />}
              <p className="font-bold">{formatRange(event.startsAt, event.endsAt)}{event.location && ` · ${event.location}`}</p>
              <p className="max-w-prose whitespace-pre-line">{event.description}</p>
            </Tile>
            </div>
            <Registration event={event} />
          </div>
        </div>
      )}
    </QueryView>
  );
}

function EventBanner({ event }: { event: PublicEvent }) {
  return (
    <Tile as="div" tone="pink" className="tile--lead">
      <Waves />
      <div className="tile__foot">
        {event.category && <span className="pill">{event.category}</span>}
        <h1 className="tile__title tile__title--xl mt-2">{event.title}</h1>
      </div>
    </Tile>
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
        {left !== null && <p className="text-sm text-muted">{left > 1 ? `${left} places restantes` : "Dernière place"}</p>}
        <TextInput label="Prénom et nom" autoComplete="name" value={name} onChange={setName} isRequired />
        <TextInput label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} isRequired />
        <SubmitButton isPending={register.isPending}>Je m'inscris</SubmitButton>
        <p className="text-xs text-muted">Ton nom et ton email ne servent qu'à organiser cet événement, seul le BDE les voit.</p>
      </form>
    );
  return (
    <Tile className="tile--auto" order={2}>
      <h2 className="tile__title tile__title--md mb-4">Inscription</h2>
      {content}
    </Tile>
  );
}
