import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatRange, plural } from "@/lib/format";
import { LinkButton } from "@/ui/buttons";
import { QueryView } from "@/ui/layout";
import { eventStatus } from "./event-status";
import { PublicPage } from "./PublicPage";
import { usePublicEvents, type PublicEvent } from "./queries";

const month = new Intl.DateTimeFormat("fr-FR", { month: "short" });

export default function PublicEventsPage() {
  return (
    <PublicPage title="Événements" lead="Soirées, tournois, sorties : tout ce que le BDE prépare.">
      <QueryView query={usePublicEvents()}>
        {({ upcoming, past }) => (
          <>
            {upcoming.length > 0 ? <Agenda events={upcoming} /> : (
              <div className="panel">
                <h2 className="page__subtitle">Rien de prévu, pour l'instant</h2>
                <p className="mt-2 mb-5">La prochaine soirée peut venir de toi.</p>
                <LinkButton to="/contact">Proposer une idée</LinkButton>
              </div>
            )}
            {past.length > 0 && (
              <>
                <h2 className="page__subtitle mt-14 mb-4">Déjà passés</h2>
                <Agenda events={past} isPast />
              </>
            )}
          </>
        )}
      </QueryView>
    </PublicPage>
  );
}

function Agenda({ events, isPast = false }: { events: PublicEvent[]; isPast?: boolean }) {
  return (
    <ul className={`agenda ${isPast ? "agenda--past" : ""}`}>
      {events.map((event) => {
        const { isOpen, left, countdown } = eventStatus(event);
        const seats = isOpen && left !== null ? (left === 0 ? "Complet" : `${plural(left, "place")} sur ${event.capacity}`) : null;
        return (
          <li key={event.id}>
            <Link to={`/evenements/${event.id}`} className="agenda__row">
              <span>
                <span className="agenda__day">{event.startsAt.getDate()}</span>
                <span className="agenda__month">{month.format(event.startsAt)}{isPast && ` ${event.startsAt.getFullYear()}`}</span>
              </span>
              <span className="min-w-0">
                {!isPast && <span className="text-sm font-bold">{[countdown, event.category].filter(Boolean).join(" · ")}</span>}
                <h2 className="agenda__title">{event.title}</h2>
                <span className="agenda__meta">{[formatRange(event.startsAt, event.endsAt), event.location].filter(Boolean).join(" · ")}</span>
                {seats && <span className="mt-2 block font-bold">{seats}</span>}
              </span>
              {event.imageUrl ? <img src={event.imageUrl} alt="" className="agenda__image" /> : <ArrowRight aria-hidden className="agenda__arrow" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
