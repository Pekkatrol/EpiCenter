import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { formatRange, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { QueryView } from "@/ui/layout";
import { eventStatus } from "./event-status";
import { usePublicEvent, type PublicEvent } from "./queries";

export default function PublicEventPage() {
  const { id = "" } = useParams();
  return (
    <QueryView query={usePublicEvent(id)}>
      {(event) => (
        <article className="page page--even">
          <div className="page__body">
            <Link to="/evenements" className="inline-flex items-center gap-2 text-muted hover:text-brand-text"><ArrowLeft size={18} aria-hidden /> Tous les événements</Link>
            <h1 className="page__title mt-6">{event.title}</h1>
            <p className="mt-2 font-bold">{[eventStatus(event).countdown, event.category].filter(Boolean).join(" · ")}</p>
            <dl className="mt-8 grid gap-x-8 gap-y-4 border-y border-border py-6 text-lg sm:grid-cols-2">
              <div><dt className="text-sm text-muted">Quand</dt><dd>{formatRange(event.startsAt, event.endsAt)}</dd></div>
              {event.location && <div><dt className="text-sm text-muted">Où</dt><dd>{event.location}</dd></div>}
            </dl>
            <p className="mt-8 max-w-prose text-lg whitespace-pre-line">{event.description}</p>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            {event.imageUrl && <img src={event.imageUrl} alt="" className="max-h-[80dvh] w-full rounded-2xl object-contain" />}
            <Registration event={event} />
          </div>
        </article>
      )}
    </QueryView>
  );
}

function Registration({ event }: { event: PublicEvent }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const register = useAction(() => unwrap(api.public.events({ id: event.id }).register.post({ name, email })));
  const { left } = eventStatus(event);

  const closedReason =
    event.status === "CANCELLED" ? "Cet événement est annulé."
    : isPast(event.endsAt) ? "Cet événement est terminé."
    : !event.registrationOpen ? "Pas d'inscription en ligne pour cet événement."
    : null;

  let content;
  if (register.isSuccess) content = <p role="status">C'est noté, à bientôt !</p>;
  else if (closedReason) content = <p className="text-sm text-muted">{closedReason}</p>;
  else if (left === 0) content = <p className="text-sm text-muted">C'est complet.</p>;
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
    <section className="panel">
      <h2 className="page__subtitle mb-4">Inscription</h2>
      {content}
    </section>
  );
}
