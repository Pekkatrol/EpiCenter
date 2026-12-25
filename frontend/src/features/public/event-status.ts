import type { PublicEvent } from "./queries";

function countdown({ startsAt, endsAt, status }: PublicEvent) {
  if (status === "CANCELLED") return "Annulé";
  const now = new Date();
  if (endsAt < now) return "Terminé";
  if (startsAt <= now) return "En ce moment";
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(startsAt) - midnight(now)) / 86_400_000);
  return days === 0 ? "Aujourd'hui" : days === 1 ? "Demain" : `Dans ${days} jours`;
}

export function eventStatus(event: PublicEvent) {
  return {
    countdown: countdown(event),
    isOpen: event.registrationOpen && event.status === "PUBLISHED" && event.endsAt > new Date(),
    /** Places restantes, ou null si elles ne sont pas limitées. */
    left: event.capacity === null ? null : Math.max(0, event.capacity - event._count.registrations),
  };
}
