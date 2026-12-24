import { Chip } from "@heroui/react";
import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatRange } from "@/lib/format";
import type { PublicEvent } from "./queries";

const month = new Intl.DateTimeFormat("fr-FR", { month: "short" });

export function EventCard({ event }: { event: PublicEvent }) {
  return (
    <li>
      <Link to={`/evenements/${event.id}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition hover:border-brand-text">
        {event.imageUrl && <img src={event.imageUrl} alt="" loading="lazy" className="h-40 w-full object-cover" />}
        <div className="flex flex-1 gap-4 p-4">
          <div aria-hidden className="grid h-16 w-14 shrink-0 content-center rounded-lg bg-brand text-center text-white">
            <span className="font-display text-2xl leading-tight">{event.startsAt.getDate()}</span>
            <span className="font-mono text-xs uppercase">{month.format(event.startsAt)}</span>
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <h3 className="font-display text-xl group-hover:text-brand-text">{event.title}</h3>
            <p className="mt-1 text-muted">{formatRange(event.startsAt, event.endsAt)}</p>
            {event.location && <p className="mt-1 flex items-center gap-1 text-muted"><MapPin size={14} /> {event.location}</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {event.status === "CANCELLED" && <Chip size="sm" variant="soft" color="danger">Annulé</Chip>}
              {event.category && <Chip size="sm" variant="soft">{event.category}</Chip>}
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}
