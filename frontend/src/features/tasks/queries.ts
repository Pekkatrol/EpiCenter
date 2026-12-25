import { useQuery } from "@tanstack/react-query";
import { api, unwrap, type ItemOf } from "@/lib/api";

export const loadTasks = (eventId?: string) => unwrap(api.tasks.get({ query: { eventId } }));
export type TaskItem = ItemOf<typeof loadTasks>;
export const useTasks = (eventId?: string) => useQuery({ queryKey: ["tasks", eventId ?? "all"], queryFn: () => loadTasks(eventId) });

export function useUserOptions() {
  const { data = [] } = useQuery({ queryKey: ["users"], queryFn: () => unwrap(api.users.get()) });
  return data.map((u) => ({ value: u.id, label: u.name }));
}
