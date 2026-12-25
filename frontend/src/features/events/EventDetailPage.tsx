import { Button, Checkbox } from "@heroui/react";
import { CalendarClock, Copy, ExternalLink, ListChecks, Package, Pencil, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EVENT_STATUS } from "@/app/labels";
import { ShiftList } from "@/features/shifts/ShiftList";
import { TaskList } from "@/features/tasks/TaskList";
import { api, unwrap } from "@/lib/api";
import { dateTimeInput, formatMoney, formatRange, formatUnits, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { CsvLink } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { Empty, PageHeader, Panel, QueryView, Row } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import { EventForm } from "./EventForm";
import { useEvent, type EventDetail } from "./queries";

export default function EventDetailPage() {
  const { id = "" } = useParams();
  return <QueryView query={useEvent(id)}>{(event) => <EventView event={event} />}</QueryView>;
}

function EventView({ event }: { event: EventDetail }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<"edit" | "duplicate" | null>(null);
  const remove = useAction(async () => {
    const result = await unwrap(api.events({ id: event.id }).delete());
    // Avant le rafraîchissement du cache, sinon la page rechargerait un événement supprimé.
    navigate("/admin/evenements", { replace: true });
    return result;
  }, "Événement supprimé");

  return (
    <>
      <PageHeader eyebrow={event.category ?? "événement"} title={event.title}>
        {event.status !== "DRAFT" && (
          <Link to={`/evenements/${event.id}`} className="inline-flex items-center gap-1.5 px-2 text-sm hover:text-brand-text"><ExternalLink size={16} /> Page publique</Link>
        )}
        <Button variant="outline" onPress={() => setDialog("duplicate")}><Copy /> Dupliquer</Button>
        <Button onPress={() => setDialog("edit")}><Pencil /> Modifier</Button>
        <ConfirmDelete what={`l'événement ${event.title}`} consequence="Ses tâches, créneaux et inscriptions seront aussi supprimés. Les mouvements de stock et la trésorerie sont conservés." onConfirm={() => remove.mutate()} />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <StatusChip status={EVENT_STATUS[event.status]} />
        <span>{formatRange(event.startsAt, event.endsAt)}</span>
        {event.location && <span>· {event.location}</span>}
        <span>· créé par {event.createdBy.name}</span>
      </div>
      {event.description && <p className="max-w-3xl whitespace-pre-line">{event.description}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Tâches" icon={ListChecks}><TaskList eventId={event.id} /></Panel>
        <Panel title="Créneaux" icon={CalendarClock}><ShiftList eventId={event.id} /></Panel>
        <Registrations event={event} />
        <Finances event={event} />
        <Logistics event={event} />
      </div>

      {dialog === "edit" && <EventForm event={event} onClose={() => setDialog(null)} />}
      {dialog === "duplicate" && <DuplicateForm event={event} onClose={() => setDialog(null)} />}
    </>
  );
}

function DuplicateForm({ event, onClose }: { event: EventDetail; onClose: () => void }) {
  const navigate = useNavigate();
  const [startsAt, setStartsAt] = useState(dateTimeInput(new Date(event.startsAt.getTime() + 7 * 86_400_000)));
  const duplicate = useAction(() => unwrap(api.events({ id: event.id }).duplicate.post({ startsAt: parseDateInput(startsAt) })), "Événement dupliqué en brouillon");
  return (
    <FormModal title="Dupliquer l'événement" submitLabel="Dupliquer" size="sm" isPending={duplicate.isPending} onClose={onClose}
      onSubmit={() => duplicate.mutate(undefined, { onSuccess: (copy) => { onClose(); navigate(`/admin/evenements/${copy.id}`); } })}>
      <p className="text-sm text-muted">Copie la fiche, les tâches et les créneaux, décalés à la nouvelle date. Les inscrits ne sont pas repris.</p>
      <TextInput label="Nouvelle date de début" type="datetime-local" value={startsAt} onChange={setStartsAt} isRequired />
    </FormModal>
  );
}

function Registrations({ event }: { event: EventDetail }) {
  const route = (registrationId: string) => api.events({ id: event.id }).registrations({ registrationId });
  const checkIn = useAction((input: { id: string; checkedIn: boolean }) => unwrap(route(input.id).patch({ checkedIn: input.checkedIn })));
  const remove = useAction((id: string) => unwrap(route(id).delete()), "Inscription supprimée");
  const present = event.registrations.filter((r) => r.checkedInAt).length;

  return (
    <Panel title="Inscriptions" icon={Users} tone="success" actions={event.registrations.length > 0 && <CsvLink href={`/api/events/${event.id}/registrations.csv`} />}>
      <p className="mb-3 text-sm text-muted">
        {event.registrations.length}{event.capacity ? ` / ${event.capacity}` : ""} inscrit(s), {present} présent(s) · inscriptions {event.registrationOpen ? "ouvertes" : "fermées"}
      </p>
      {event.registrations.length === 0 ? <Empty>Personne n'est encore inscrit.</Empty> : (
        <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
          {event.registrations.map((r) => (
            <Row key={r.id}>
              <Checkbox aria-label={`${r.name} est présent(e)`} isSelected={!!r.checkedInAt} onChange={(checkedIn) => checkIn.mutate({ id: r.id, checkedIn })}>
                <Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content>
              </Checkbox>
              <span className="min-w-0 flex-1"><b>{r.name}</b><span className="block truncate text-xs text-muted">{r.email}</span></span>
              <ConfirmDelete what={`l'inscription de ${r.name}`} onConfirm={() => remove.mutate(r.id)} />
            </Row>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Finances({ event }: { event: EventDetail }) {
  const sum = (type: "INCOME" | "EXPENSE") => event.transactions.filter((x) => x.type === type).reduce((total, x) => total + x.amountCents, 0);
  const [income, spent] = [sum("INCOME"), sum("EXPENSE")];
  const overBudget = event.budgetCents !== null && spent > event.budgetCents;
  return (
    <Panel title="Budget" icon={Wallet} tone="warning">
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div><dt className="text-muted">Dépensé</dt><dd className={`font-display text-xl ${overBudget ? "text-danger" : ""}`}>{formatMoney(spent)}</dd></div>
        <div><dt className="text-muted">Budget prévu</dt><dd className="font-display text-xl">{event.budgetCents === null ? "–" : formatMoney(event.budgetCents)}</dd></div>
        <div><dt className="text-muted">Résultat</dt><dd className="font-display text-xl">{formatMoney(income - spent)}</dd></div>
      </dl>
      {overBudget && <p className="mt-3 text-sm text-danger">Budget dépassé de {formatMoney(spent - event.budgetCents!)}.</p>}
      <ul className="mt-4 flex flex-col gap-2">
        {event.transactions.map((x) => (
          <Row key={x.id}><span className="flex-1">{x.label}</span><span>{x.type === "INCOME" ? "+" : "−"} {formatMoney(x.amountCents)}</span></Row>
        ))}
      </ul>
      <Link to="/admin/tresorerie" className="mt-4 inline-block text-sm text-brand-text hover:underline">Saisir une opération</Link>
    </Panel>
  );
}

function Logistics({ event }: { event: EventDetail }) {
  return (
    <Panel title="Stock utilisé" icon={Package}>
      {event.movements.length + event.loans.length === 0 ? <Empty>Aucune sortie de stock ni prêt lié à cet événement.</Empty> : (
        <ul className="flex flex-col gap-2">
          {event.movements.map((m) => <Row key={m.id}><span className="flex-1">{m.item.name}</span><span className="text-muted">{formatUnits(-m.delta, m.item.unit)}</span></Row>)}
          {event.loans.map((l) => <Row key={l.id}><span className="flex-1">{l.item.name} prêté à {l.borrowerName}</span><span className="text-muted">{l.returnedAt ? "rendu" : formatUnits(l.quantity, l.item.unit)}</span></Row>)}
        </ul>
      )}
      <Link to="/admin/stock" className="mt-4 inline-block text-sm text-brand-text hover:underline">Sortir du stock</Link>
    </Panel>
  );
}
