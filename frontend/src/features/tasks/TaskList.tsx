import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Empty, QueryView } from "@/ui/layout";
import { useTasks } from "./queries";
import { TaskCard } from "./TaskCard";
import { TaskForm } from "./TaskForm";

const ORDER = { DOING: 0, TODO: 1, DONE: 2 };

export function TaskList({ eventId }: { eventId: string }) {
  const [isCreating, setCreating] = useState(false);
  return (
    <>
      <QueryView query={useTasks(eventId)}>
        {(tasks) => tasks.length === 0 ? <Empty>Aucune tâche.</Empty> : (
          <>
            <p className="mb-3 text-sm text-muted">{tasks.filter((t) => t.status === "DONE").length} / {tasks.length} terminée(s)</p>
            <ul className="flex flex-col gap-2">
              {tasks.toSorted((a, b) => ORDER[a.status] - ORDER[b.status]).map((t) => <TaskCard key={t.id} task={t} showEvent={false} />)}
            </ul>
          </>
        )}
      </QueryView>
      <Button className="mt-3" size="sm" variant="outline" onPress={() => setCreating(true)}><Plus /> Ajouter une tâche</Button>
      {isCreating && <TaskForm eventId={eventId} onClose={() => setCreating(false)} />}
    </>
  );
}
