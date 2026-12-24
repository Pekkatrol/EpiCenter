import { useQuery } from "@tanstack/react-query";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { formatDate } from "@/lib/format";

export const loadEvents = () => unwrap(api.events.get());
export type EventItem = ItemOf<typeof loadEvents>;
export const loadEvent = (id: string) => unwrap(api.events({ id }).get());
export type EventDetail = Awaited<ReturnType<typeof loadEvent>>;

export const useEvents = () => useQuery({ queryKey: ["events"], queryFn: loadEvents });
export const useEvent = (id: string) => useQuery({ queryKey: ["events", id], queryFn: () => loadEvent(id) });

/** Pour les champs « lié à un événement » des autres modules. */
export function useEventOptions() {
  const { data = [] } = useEvents();
  return data.map((e) => ({ value: e.id, label: `${e.title} (${formatDate(e.startsAt)})` }));
}
