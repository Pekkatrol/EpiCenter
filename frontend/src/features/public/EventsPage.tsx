import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { EventCard } from "./EventCard";
import { usePublicEvents } from "./queries";

export default function PublicEventsPage() {
  return (
    <>
      <PageHeader eyebrow="agenda" title="Événements" />
      <QueryView query={usePublicEvents()}>
        {({ upcoming, past }) => (
          <>
            {upcoming.length === 0 ? <Empty>Aucun événement à venir.</Empty> : <ul className="grid gap-4 md:grid-cols-2">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</ul>}
            {past.length > 0 && <><h2 className="mt-8 mb-4 font-display text-2xl">Déjà passés</h2><ul className="grid gap-4 md:grid-cols-2">{past.map((e) => <EventCard key={e.id} event={e} />)}</ul></>}
          </>
        )}
      </QueryView>
    </>
  );
}
