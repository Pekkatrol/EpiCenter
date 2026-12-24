import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { TASK_STATUS, toOptions } from "@/app/labels";
import { useAuth } from "@/lib/auth";
import { SegmentedControl } from "@/ui/buttons";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { useTasks } from "./queries";
import { TaskCard } from "./TaskCard";
import { TaskForm } from "./TaskForm";

export default function TasksPage() {
  const { user } = useAuth();
  const query = useTasks();
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [isCreating, setCreating] = useState(false);
  return (
    <>
      <PageHeader eyebrow="organisation" title="Tâches">
        <Button onPress={() => setCreating(true)}><Plus /> Nouvelle tâche</Button>
      </PageHeader>
      <SegmentedControl label="Filtre" value={scope} onChange={setScope} options={[{ value: "all", label: "Toutes" }, { value: "mine", label: "Mes tâches" }]} />
      <QueryView query={query}>
        {(tasks) => {
          const visible = scope === "mine" ? tasks.filter((t) => t.assigneeId === user?.id) : tasks;
          return (
            <div className="grid items-start gap-4 lg:grid-cols-3">
              {toOptions(TASK_STATUS).map(({ value, label }) => {
                const column = visible.filter((t) => t.status === value);
                return (
                  <section key={value} aria-label={label}>
                    <h2 className="mb-3 font-display text-lg">{label} <span className="font-mono text-sm text-muted">{column.length}</span></h2>
                    {column.length === 0 ? <Empty>Rien ici.</Empty> : <ul className="flex flex-col gap-2">{column.map((t) => <TaskCard key={t.id} task={t} />)}</ul>}
                  </section>
                );
              })}
            </div>
          );
        }}
      </QueryView>
      {isCreating && <TaskForm onClose={() => setCreating(false)} />}
    </>
  );
}
