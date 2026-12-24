import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Copy, Link2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ROLES, toOptions } from "@/app/labels";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { useAction } from "@/lib/query";
import { SegmentedControl, SubmitButton } from "@/ui/buttons";
import { SelectInput, TextInput } from "@/ui/fields";
import { PageHeader, Panel, QueryView } from "@/ui/layout";
import { ConfirmDelete, InfoModal } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";

const loadWhitelist = () => unwrap(api.whitelist.get());
type Entry = ItemOf<typeof loadWhitelist>;
type Activation = { email: string; url: string; expiresAt: Date };

export default function WhitelistPage() {
  const query = useQuery({ queryKey: ["whitelist"], queryFn: loadWhitelist });
  const [activation, setActivation] = useState<Activation | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader eyebrow="accès" title="Whitelist" />
      <AddForm onAdded={setActivation} />
      <QueryView query={query}>
        {(entries) => <ul className="flex flex-col gap-2">{entries.map((e) => <EntryRow key={e.id} entry={e} onLink={setActivation} />)}</ul>}
      </QueryView>
      {activation && <ActivationModal activation={activation} onClose={() => setActivation(null)} />}
    </div>
  );
}

function AddForm({ onAdded }: { onAdded: (activation: Activation) => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Entry["role"]>("MEMBER");
  const add = useAction(() => unwrap(api.whitelist.post({ email, role })), "Accès ajouté");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (add.isPending) return;
    add.mutate(undefined, {
      onSuccess: ({ entry, activation }) => {
        setEmail("");
        if (activation) onAdded({ email: entry.email, ...activation });
      },
    });
  }
  return (
    <Panel>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput label="Ajouter un accès" type="email" value={email} onChange={setEmail} placeholder="prenom.nom@epitech.eu" isRequired />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl label="Rôle" value={role} onChange={setRole} options={toOptions(ROLES)} />
          <SubmitButton isPending={add.isPending}><Plus /> Ajouter</SubmitButton>
        </div>
        <p className="text-xs text-muted">Membre : tout sauf la whitelist, le journal, le trombinoscope et la saisie en trésorerie. Trésorerie : membre + saisie en trésorerie. Admin : tout.</p>
      </form>
    </Panel>
  );
}

function EntryRow({ entry, onLink }: { entry: Entry; onLink: (activation: Activation) => void }) {
  const { user } = useAuth();
  const isSelf = entry.email === user?.email;
  const isLocked = entry.isRoot || isSelf;
  const route = api.whitelist({ id: entry.id });
  const setRole = useAction((role: Entry["role"]) => unwrap(route.patch({ role })), "Rôle modifié");
  const createLink = useAction(() => unwrap(route.activation.post()));
  const remove = useAction(() => unwrap(route.delete()), "Accès retiré");
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      <div className="min-w-52 flex-1">
        <p className="font-bold break-all">{entry.email}</p>
        <p className="text-xs text-muted">
          {entry.activated ? (entry.lastLoginAt ? `Vu le ${formatDateTime(entry.lastLoginAt)}` : "Compte activé") : "Pas encore activé"} · ajouté le {formatDate(entry.createdAt)}{entry.addedBy && ` par ${entry.addedBy}`}
        </p>
      </div>
      {entry.isRoot && <Chip size="sm" variant="soft">Par défaut</Chip>}
      {isLocked ? <StatusChip status={ROLES[entry.role]} /> : <SelectInput label={`Rôle de ${entry.email}`} hideLabel className="w-36" value={entry.role} onChange={(role) => role && role !== entry.role && setRole.mutate(role)} options={toOptions(ROLES)} />}
      {(!entry.isRoot || isSelf) && (
        <Button isIconOnly size="sm" variant="ghost" aria-label={`Nouveau lien d'activation pour ${entry.email}`} isPending={createLink.isPending} onPress={() => createLink.mutate(undefined, { onSuccess: (link) => onLink({ email: entry.email, ...link }) })}><Link2 /></Button>
      )}
      {!isLocked && <ConfirmDelete label="Retirer" what={`l'accès de ${entry.email}`} consequence="La personne est déconnectée immédiatement. Ce qu'elle a créé est conservé." onConfirm={() => remove.mutate()} />}
    </li>
  );
}

function ActivationModal({ activation, onClose }: { activation: Activation; onClose: () => void }) {
  const copy = useAction(() => navigator.clipboard.writeText(activation.url), "Lien copié");
  return (
    <InfoModal title="Lien d'activation" onClose={onClose}>
      <div className="flex flex-col gap-4 text-sm">
        <p>Envoie ce lien à <b>{activation.email}</b> pour choisir son mot de passe. Il marche une seule fois, jusqu'au {formatDateTime(activation.expiresAt)}, et ne sera plus affiché ensuite.</p>
        <code className="rounded-lg border border-border bg-background p-3 font-mono text-xs break-all select-all">{activation.url}</code>
        <Button onPress={() => copy.mutate(undefined)}><Copy /> Copier le lien</Button>
      </div>
    </InfoModal>
  );
}
