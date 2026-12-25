import { useState } from "react";
import { TASK_PRIORITY, TASK_STATUS, toOptions } from "@/app/labels";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap } from "@/lib/api";
import { dateInput, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SelectInput, TextAreaInput, TextInput } from "@/ui/fields";
import { FormModal } from "@/ui/overlays";
import { useUserOptions, type TaskItem } from "./queries";

export function TaskForm({ task, eventId, onClose }: { task?: TaskItem; eventId?: string; onClose: () => void }) {
  const users = useUserOptions();
  const events = useEventOptions();
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? "TODO");
  const [priority, setPriority] = useState(task?.priority ?? "NORMAL");
  const [dueAt, setDueAt] = useState(dateInput(task?.dueAt));
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? null);
  const [linkedEvent, setLinkedEvent] = useState(task?.eventId ?? eventId ?? null);

  const save = useAction(async () => {
    const body = { title, description: orNull(description), status, priority, dueAt: dueAt ? parseDateInput(dueAt) : null, assigneeId, eventId: linkedEvent };
    return task ? unwrap(api.tasks({ id: task.id }).patch(body)) : unwrap(api.tasks.post(body));
  }, task ? "Tâche modifiée" : "Tâche créée");

  return (
    <FormModal title={task ? "Modifier la tâche" : "Nouvelle tâche"} isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <TextInput label="Titre" value={title} onChange={setTitle} isRequired />
      <TextAreaInput label="Détails" value={description} onChange={setDescription} rows={3} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectInput label="Assignée à" value={assigneeId} onChange={setAssigneeId} options={users} emptyLabel="Personne" />
        <TextInput label="Échéance" type="date" value={dueAt} onChange={setDueAt} />
        <SelectInput label="Statut" value={status} onChange={(v) => v && setStatus(v)} options={toOptions(TASK_STATUS)} />
        <SelectInput label="Priorité" value={priority} onChange={(v) => v && setPriority(v)} options={toOptions(TASK_PRIORITY)} />
      </div>
      <SelectInput label="Événement" value={linkedEvent} onChange={setLinkedEvent} options={events} emptyLabel="Aucun" />
    </FormModal>
  );
}
