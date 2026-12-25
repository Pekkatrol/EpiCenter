import { useState } from "react";
import { EVENT_STATUS, toOptions } from "@/app/labels";
import { api, unwrap } from "@/lib/api";
import { dateTimeInput, moneyInput, orNull, parseDateInput, parseMoney } from "@/lib/format";
import { useAction } from "@/lib/query";
import { ImageInput, NumberInput, SelectInput, SwitchInput, TextAreaInput, TextInput } from "@/ui/fields";
import { FormModal } from "@/ui/overlays";
import { useEvents, type EventDetail, type EventItem } from "./queries";

type Props = { event?: EventItem | EventDetail; onClose: () => void; onSaved?: (id: string) => void };

export function EventForm({ event, onClose, onSaved }: Props) {
  const { data: events = [] } = useEvents();
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [startsAt, setStartsAt] = useState(dateTimeInput(event?.startsAt));
  const [endsAt, setEndsAt] = useState(dateTimeInput(event?.endsAt));
  const [location, setLocation] = useState(event?.location ?? "");
  const [category, setCategory] = useState(event?.category ?? "");
  const [imageUrl, setImageUrl] = useState(event?.imageUrl ?? null);
  const [status, setStatus] = useState(event?.status ?? "DRAFT");
  const [registrationOpen, setRegistrationOpen] = useState(event?.registrationOpen ?? false);
  const [capacity, setCapacity] = useState(event?.capacity ?? null);
  const [budget, setBudget] = useState(moneyInput(event?.budgetCents));

  const save = useAction(async () => {
    const budgetCents = budget.trim() ? parseMoney(budget) : null;
    if (budget.trim() && budgetCents === null) throw new Error("Budget invalide : écris par exemple 150 ou 150,50");
    const body = {
      title, description: orNull(description), startsAt: parseDateInput(startsAt), endsAt: parseDateInput(endsAt),
      location: orNull(location), category: orNull(category), imageUrl, status, registrationOpen, capacity: capacity || null, budgetCents,
    };
    return event ? unwrap(api.events({ id: event.id }).patch(body)) : unwrap(api.events.post(body));
  }, event ? "Événement modifié" : "Événement créé");

  return (
    <FormModal
      title={event ? "Modifier l'événement" : "Nouvel événement"}
      size="lg"
      isPending={save.isPending}
      onClose={onClose}
      onSubmit={() => save.mutate(undefined, { onSuccess: (saved) => { onClose(); onSaved?.(saved.id); } })}
    >
      <TextInput label="Titre" value={title} onChange={setTitle} isRequired />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Début" type="datetime-local" value={startsAt} isRequired
          onChange={(value) => {
            setStartsAt(value);
            // Propose une fin plausible, sans écraser une saisie valide.
            if (value && (!endsAt || endsAt < value)) setEndsAt(dateTimeInput(new Date(parseDateInput(value).getTime() + 3 * 3_600_000)));
          }}
        />
        <TextInput label="Fin" type="datetime-local" value={endsAt} onChange={setEndsAt} isRequired />
        <TextInput label="Lieu" value={location} onChange={setLocation} suggestions={events.map((e) => e.location)} />
        <TextInput label="Catégorie" value={category} onChange={setCategory} placeholder="Soirée, tournoi…" suggestions={events.map((e) => e.category)} />
      </div>
      <TextAreaInput label="Description" value={description} onChange={setDescription} />
      <ImageInput label="Affiche" value={imageUrl} onChange={setImageUrl} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectInput label="Statut" value={status} onChange={(v) => v && setStatus(v)} options={toOptions(EVENT_STATUS)} />
        <NumberInput label="Places" value={capacity} onChange={setCapacity} min={1} placeholder="Illimité" />
        <TextInput label="Budget prévu (€)" value={budget} onChange={setBudget} placeholder="150,00" />
      </div>
      <SwitchInput label="Inscriptions ouvertes sur le site" value={registrationOpen} onChange={setRegistrationOpen} />
    </FormModal>
  );
}
