import { FileText } from "lucide-react";
import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { dateInput, formatSize, orNull } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SelectInput, TextAreaInput, TextInput } from "@/ui/fields";
import { FormModal } from "@/ui/overlays";
import { pathLabel, pathTo, type Folder, type Invoice } from "./queries";

type FolderSelectProps = { label: string; folders: Folder[]; value: string | null; onChange: (id: string | null) => void };

function FolderSelect({ label, folders, value, onChange }: FolderSelectProps) {
  const options = folders.map((f) => ({ value: f.id, label: pathLabel(folders, f.id) })).sort((a, b) => a.label.localeCompare(b.label, "fr", { numeric: true }));
  return <SelectInput label={label} value={value} onChange={onChange} options={options} emptyLabel="Factures (racine)" />;
}

type InvoiceFormProps = {
  folders: Folder[];
  onClose: () => void;
  onSaved: () => void;
} & ({ invoice: Invoice } | { file: File; folderId: string | null; remaining: number });

/** Ajout d'un PDF déjà choisi, ou modification d'une facture. */
export function InvoiceForm({ folders, onClose, onSaved, ...target }: InvoiceFormProps) {
  const invoice = "invoice" in target ? target.invoice : null;
  const [name, setName] = useState(invoice?.name ?? ("file" in target ? target.file.name.replace(/\.pdf$/i, "") : ""));
  const [issuedOn, setIssuedOn] = useState(dateInput(invoice?.issuedAt));
  const [description, setDescription] = useState(invoice?.description ?? "");
  const [folderId, setFolderId] = useState("file" in target ? target.folderId : target.invoice.folderId);
  const save = useAction(async () => {
    if ("invoice" in target) return unwrap(api.invoices({ id: target.invoice.id }).patch({ name, issuedOn, description: orNull(description), folderId }));
    // Envoi en formulaire : un champ vide doit être absent, null y deviendrait le texte « null ».
    return unwrap(api.invoices.post({ file: target.file, name, issuedOn, ...(description.trim() && { description }), ...(folderId && { folderId }) }));
  }, invoice ? "Facture modifiée" : "Facture ajoutée");
  return (
    <FormModal
      title={invoice ? "Modifier la facture" : "Ajouter une facture"}
      submitLabel={invoice ? "Enregistrer" : "Ajouter"}
      isPending={save.isPending}
      onClose={onClose}
      onSubmit={() => save.mutate(undefined, { onSuccess: onSaved })}
    >
      {"file" in target && (
        <p className="flex items-center gap-3 rounded-lg bg-background p-3 text-sm">
          <FileText size={20} aria-hidden className="shrink-0 text-highlight" />
          <span className="min-w-0 flex-1 truncate">{target.file.name}</span>
          <span className="shrink-0 text-muted">{formatSize(target.file.size)}{target.remaining > 0 && ` · encore ${target.remaining} ensuite`}</span>
        </p>
      )}
      <TextInput label="Nom" value={name} onChange={setName} isRequired />
      <TextInput label="Date de la facture" type="date" value={issuedOn} onChange={setIssuedOn} isRequired />
      <TextAreaInput label="Description (facultatif)" value={description} onChange={setDescription} rows={3} />
      <FolderSelect label="Dossier" folders={folders} value={folderId} onChange={setFolderId} />
    </FormModal>
  );
}

export function FolderForm({ folders, folder, parentId: initialParent, onClose }: { folders: Folder[]; folder?: Folder; parentId: string | null; onClose: () => void }) {
  const [name, setName] = useState(folder?.name ?? "");
  const [parentId, setParentId] = useState(initialParent);
  const save = useAction(
    () => folder ? unwrap(api.invoices.folders({ id: folder.id }).patch({ name, parentId })) : unwrap(api.invoices.folders.post({ name, parentId })),
    folder ? "Dossier modifié" : "Dossier créé",
  );
  // Un dossier ne se range ni dans lui-même ni dans un de ses sous-dossiers.
  const targets = folder ? folders.filter((f) => !pathTo(folders, f.id).includes(folder)) : folders;
  return (
    <FormModal title={folder ? "Modifier le dossier" : "Nouveau dossier"} submitLabel={folder ? "Enregistrer" : "Créer"} size="sm" isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <TextInput label="Nom" value={name} onChange={setName} isRequired />
      <FolderSelect label="Rangé dans" folders={targets} value={parentId} onChange={setParentId} />
    </FormModal>
  );
}
