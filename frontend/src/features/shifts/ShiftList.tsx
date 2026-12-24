import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatRange, isPast, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { NumberInput, SelectInput, TextInput } from "@/ui/fields";
import { Empty, QueryView } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";

const loadShifts = (query: { eventId?: string; past?: boolean }) => unwrap(api.shifts.get({ query }));
type ShiftItem = ItemOf<typeof loadShifts>;

/** Créneaux d'un événement, ou tous les créneaux si `eventId` est absent. */
export function ShiftList({ eventId, past }: { eventId?: string; past?: boolean }) {
  const [isCreating, setCreating] = useState(false);
  const query = useQuery({ queryKey: ["shifts", eventId ?? "all", !!past], queryFn: () => loadShifts({ eventId, past }) });
  return (
    <>
      <QueryView query={query}>
        {(shifts) => shifts.length === 0 ? <Empty>Aucun créneau.</Empty> : (
          <ul className="flex flex-col gap-2">{shifts.map((s) => <ShiftRow key={s.id} shift={s} showEvent={!eventId} />)}</ul>
        )}
      </QueryView>
      <Button className="mt-3" size="sm" variant="outline" onPress={() => setCreating(true)}><Plus /> Ajouter un créneau</Button>
      {isCreating && <ShiftForm eventId={eventId} onClose={() => setCreating(false)} />}
    </>
  );
}

function ShiftRow({ shift, showEvent }: { shift: ShiftItem; showEvent: boolean }) {
  const { user } = useAuth();
  const isMine = shift.signups.some((s) => s.user.id === user?.id);
  const missing = shift.slots - shift.signups.length;
  const route = api.shifts({ id: shift.id });
  const toggle = useAction(() => (isMine ? unwrap(route.signup.delete()) : unwrap(route.signup.post())), isMine ? "Tu n'es plus sur ce créneau" : "Tu es sur ce créneau");
  const remove = useAction(() => unwrap(route.delete()), "Créneau supprimé");
  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-lg border bg-surface p-3 text-sm ${isMine ? "border-l-3 border-brand-text" : "border-border"}`}>
      <div className="min-w-48 flex-1">
        <p className="font-bold">{shift.title}{showEvent && shift.event && <span className="font-normal text-muted"> · {shift.event.title}</span>}</p>
        <p className="text-xs text-muted">{formatRange(shift.startsAt, shift.endsAt)}{shift.location && ` · ${shift.location}`}</p>
        <p className="mt-1 text-xs">
          {shift.signups.map((s) => s.user.name).join(", ") || "Personne pour l'instant"}
          {missing > 0 ? <b className="text-highlight"> · {missing} place(s) à prendre</b> : <span className="text-muted"> · complet</span>}
        </p>
      </div>
      {!isPast(shift.endsAt) && (isMine || missing > 0) && (
        <Button size="sm" variant={isMine ? "tertiary" : "primary"} isPending={toggle.isPending} onPress={() => toggle.mutate()}>{isMine ? "Me retirer" : "Je prends"}</Button>
      )}
      <ConfirmDelete what={`le créneau ${shift.title}`} onConfirm={() => remove.mutate()} />
    </li>
  );
}

function ShiftForm({ eventId, onClose }: { eventId?: string; onClose: () => void }) {
  const events = useEventOptions();
  const [title, setTitle] = useState(eventId ? "" : "Permanence au local");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [slots, setSlots] = useState<number | null>(2);
  const [location, setLocation] = useState("");
  const [linkedEvent, setLinkedEvent] = useState<string | null>(eventId ?? null);
  const save = useAction(
    () => unwrap(api.shifts.post({ title, startsAt: parseDateInput(startsAt), endsAt: parseDateInput(endsAt), slots: slots ?? 1, location: orNull(location), eventId: linkedEvent })),
    "Créneau ajouté",
  );
  return (
    <FormModal title="Nouveau créneau" submitLabel="Ajouter" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <TextInput label="Intitulé" value={title} onChange={setTitle} placeholder="Bar, installation, accueil…" isRequired />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Début" type="datetime-local" value={startsAt} onChange={(v) => { setStartsAt(v); if (!endsAt || endsAt < v) setEndsAt(v); }} isRequired />
        <TextInput label="Fin" type="datetime-local" value={endsAt} onChange={setEndsAt} isRequired />
        <NumberInput label="Personnes nécessaires" value={slots} onChange={setSlots} min={1} max={100} isRequired />
        <TextInput label="Lieu" value={location} onChange={setLocation} />
      </div>
      {!eventId && <SelectInput label="Événement" value={linkedEvent} onChange={setLinkedEvent} options={events} emptyLabel="Aucun (permanence)" />}
    </FormModal>
  );
}
