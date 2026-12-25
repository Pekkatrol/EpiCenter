import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EVENT_STATUS } from "@/app/labels";
import { formatDateTime, isPast } from "@/lib/format";
import { SegmentedControl } from "@/ui/buttons";
import { DataTable, PageHeader, QueryView } from "@/ui/layout";
import { StatusChip } from "@/ui/status-chip";
import { EventForm } from "./EventForm";
import { useEvents } from "./queries";

export default function EventsPage() {
  const query = useEvents();
  const navigate = useNavigate();
  const [isCreating, setCreating] = useState(false);
  const [view, setView] = useState<"upcoming" | "past">("upcoming");

  return (
    <>
      <PageHeader eyebrow="agenda" title="Événements">
        <Button onPress={() => setCreating(true)}><Plus /> Nouvel événement</Button>
      </PageHeader>
      <SegmentedControl label="Période" value={view} onChange={setView} options={[{ value: "upcoming", label: "À venir" }, { value: "past", label: "Passés" }]} />
      <QueryView query={query}>
        {(events) => {
          const past = events.filter((e) => isPast(e.endsAt));
          const upcoming = events.filter((e) => !isPast(e.endsAt)).reverse();
          return (
            <DataTable
              label="Événements"
              rows={view === "past" ? past : upcoming}
              empty={view === "past" ? "Aucun événement passé." : "Aucun événement prévu. Crée le premier !"}
              columns={[
                { header: "Événement", cell: (e) => <Link className="font-bold hover:text-brand-text" to={e.id}>{e.title}</Link> },
                { header: "Date", className: "whitespace-nowrap", cell: (e) => formatDateTime(e.startsAt) },
                { header: "Lieu", cell: (e) => e.location ?? "–" },
                { header: "Statut", cell: (e) => <StatusChip status={EVENT_STATUS[e.status]} /> },
                { header: "Inscrits", cell: (e) => `${e._count.registrations}${e.capacity ? ` / ${e.capacity}` : ""}` },
                { header: "Tâches", cell: (e) => e._count.tasks },
              ]}
            />
          );
        }}
      </QueryView>
      {isCreating && <EventForm onClose={() => setCreating(false)} onSaved={(id) => navigate(id)} />}
    </>
  );
}
