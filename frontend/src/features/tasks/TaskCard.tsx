import { Button } from "@heroui/react";
import { Check, Pencil, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { TASK_PRIORITY } from "@/app/labels";
import { api, unwrap } from "@/lib/api";
import { formatDay, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { ConfirmDelete } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";
import type { TaskItem } from "./queries";
import { TaskForm } from "./TaskForm";

const NEXT = {
  TODO: { status: "DOING", label: "Commencer", icon: Play },
  DOING: { status: "DONE", label: "Terminer", icon: Check },
  DONE: { status: "TODO", label: "Rouvrir", icon: RotateCcw },
} as const;

export function TaskCard({ task, showEvent = true }: { task: TaskItem; showEvent?: boolean }) {
  const [isEditing, setEditing] = useState(false);
  const next = NEXT[task.status];
  const advance = useAction(() => unwrap(api.tasks({ id: task.id }).patch({ status: next.status })));
  const remove = useAction(() => unwrap(api.tasks({ id: task.id }).delete()), "Tâche supprimée");
  const isDone = task.status === "DONE";
  const isLate = !isDone && task.dueAt !== null && isPast(new Date(task.dueAt.getTime() + 86_400_000 / 2));

  return (
    <li className="rounded-lg border border-border bg-surface p-3 text-sm">
      <div className="flex items-start gap-2">
        <span className={`min-w-0 flex-1 font-bold break-words ${isDone ? "text-muted line-through" : ""}`}>{task.title}</span>
        {task.priority === "HIGH" && !isDone && <StatusChip status={TASK_PRIORITY.HIGH} />}
      </div>
      {task.description && <p className="mt-1 line-clamp-3 whitespace-pre-line text-muted">{task.description}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{task.assignee?.name ?? "Non assignée"}</span>
        {task.dueAt && <span className={isLate ? "font-bold text-danger" : ""}>{isLate ? "En retard · " : ""}{formatDay(task.dueAt)}</span>}
        {showEvent && task.event && <span>{task.event.title}</span>}
        <span className="ml-auto flex">
          <Button isIconOnly size="sm" variant="ghost" aria-label={`${next.label} ${task.title}`} isPending={advance.isPending} onPress={() => advance.mutate()}><next.icon /></Button>
          <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${task.title}`} onPress={() => setEditing(true)}><Pencil /></Button>
          <ConfirmDelete what={`la tâche ${task.title}`} onConfirm={() => remove.mutate()} />
        </span>
      </div>
      {isEditing && <TaskForm task={task} onClose={() => setEditing(false)} />}
    </li>
  );
}
