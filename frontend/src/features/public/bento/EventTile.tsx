import { MapPin } from "lucide-react";
import { formatRange, plural } from "@/lib/format";
import { eventStatus } from "../event-status";
import type { PublicEvent } from "../queries";
import { Tile, type TileTone } from "./Tile";

const month = new Intl.DateTimeFormat("fr-FR", { month: "long" });

type Props = { event: PublicEvent; as?: "section" | "li"; tone?: TileTone; order?: number; className?: string };

export function EventTile({ event, as, tone = "pink", order, className = "event" }: Props) {
  const { countdown, isOpen, left } = eventStatus(event);
  return (
    <Tile as={as} tone={tone} image={event.imageUrl} order={order} className={className} to={`/evenements/${event.id}`} linkLabel={event.title}>
      {!event.imageUrl && <span aria-hidden className="event__day">{event.startsAt.getDate()}</span>}
      <span className="pill">{countdown}</span>
      <div className="tile__foot max-w-[34rem]">
        <p className="tile__meta font-bold">{event.startsAt.getDate()} {month.format(event.startsAt)}{event.category && ` · ${event.category}`}</p>
        <h2 className="tile__title tile__title--lg mt-1 line-clamp-2">{event.title}</h2>
        <p className="tile__meta mt-1">{formatRange(event.startsAt, event.endsAt)}</p>
        {event.location && <p className="tile__meta flex items-center gap-1.5"><MapPin size={16} aria-hidden /> {event.location}</p>}
        {isOpen && left !== null && event.capacity ? (
          <div className="mt-4 max-w-xs">
            <p className="mb-1.5 text-sm font-bold">{left === 0 ? "Complet" : `${plural(left, "place")} sur ${event.capacity}`}</p>
            <div className="gauge" aria-hidden><span style={{ width: `${Math.max(3, (left / event.capacity) * 100)}%` }} /></div>
          </div>
        ) : null}
      </div>
    </Tile>
  );
}
