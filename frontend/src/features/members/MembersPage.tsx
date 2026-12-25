import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { orNull } from "@/lib/format";
import { useAction } from "@/lib/query";
import { ImageInput, NumberInput, SwitchInput, TextAreaInput, TextInput } from "@/ui/fields";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";
import { MemberPhoto } from "./MemberPhoto";

const loadMembers = () => unwrap(api.members.get());
type MemberItem = ItemOf<typeof loadMembers>;

export default function MembersPage() {
  const { can } = useAuth();
  const canWrite = can("members:write");
  const query = useQuery({ queryKey: ["members"], queryFn: loadMembers });
  const [form, setForm] = useState<{ member?: MemberItem } | null>(null);
  const remove = useAction((id: string) => unwrap(api.members({ id }).delete()), "Membre supprimé");
  return (
    <>
      <PageHeader eyebrow="équipe" title="Membres du BDE">
        {canWrite && <Button onPress={() => setForm({})}><Plus /> Membre</Button>}
      </PageHeader>
      <p className="text-sm text-muted">Le trombinoscope affiché sur le site. Ajouter quelqu'un ici ne lui donne pas accès au back office : ça, c'est la whitelist.</p>
      <QueryView query={query}>
        {(members) => members.length === 0 ? <Empty>Aucun membre.</Empty> : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((m) => (
              <li key={m.id} className={`flex gap-4 rounded-lg border border-border bg-surface p-4 ${m.isActive ? "" : "opacity-60"}`}>
                <MemberPhoto name={m.name} url={m.photoUrl} className="size-16 text-xl" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-bold">{m.name}</p>
                  <p className="text-brand-text">{m.position}</p>
                  <p className="text-xs text-muted">{[m.team, m.discord, m.email].filter(Boolean).join(" · ")}</p>
                  <div className="mt-1 flex gap-1">{!m.isPublic && <Chip size="sm" variant="soft">Masqué du site</Chip>}{!m.isActive && <Chip size="sm" variant="soft">Ancien</Chip>}</div>
                </div>
                {canWrite && (
                  <div className="flex flex-col">
                    <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${m.name}`} onPress={() => setForm({ member: m })}><Pencil /></Button>
                    <ConfirmDelete what={m.name} consequence="Pour garder une trace des anciens, décoche plutôt « Mandat en cours »." onConfirm={() => remove.mutate(m.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {form && <MemberForm member={form.member} onClose={() => setForm(null)} />}
    </>
  );
}

function MemberForm({ member, onClose }: { member?: MemberItem; onClose: () => void }) {
  const [name, setName] = useState(member?.name ?? "");
  const [position, setPosition] = useState(member?.position ?? "");
  const [team, setTeam] = useState(member?.team ?? "");
  const [bio, setBio] = useState(member?.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl ?? null);
  const [email, setEmail] = useState(member?.email ?? "");
  const [discord, setDiscord] = useState(member?.discord ?? "");
  const [isPublic, setPublic] = useState(member?.isPublic ?? true);
  const [isActive, setActive] = useState(member?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState<number | null>(member?.sortOrder ?? 100);
  const save = useAction(async () => {
    const body = { name, position, team: orNull(team), bio: orNull(bio), photoUrl, email: orNull(email), discord: orNull(discord), isPublic, isActive, sortOrder: sortOrder ?? 100 };
    return member ? unwrap(api.members({ id: member.id }).patch(body)) : unwrap(api.members.post(body));
  }, "Membre enregistré");
  return (
    <FormModal title={member ? "Modifier le membre" : "Nouveau membre"} isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Nom" value={name} onChange={setName} isRequired />
        <TextInput label="Poste" value={position} onChange={setPosition} placeholder="Présidence, communication…" isRequired />
        <TextInput label="Pôle" value={team} onChange={setTeam} placeholder="Bureau, événementiel…" />
        <NumberInput label="Ordre d'affichage" value={sortOrder} onChange={setSortOrder} description="Plus petit = plus haut" />
        <TextInput label="Email" type="email" value={email} onChange={setEmail} description="Interne, jamais sur le site" />
        <TextInput label="Discord" value={discord} onChange={setDiscord} description="Interne, jamais sur le site" />
      </div>
      <TextAreaInput label="Bio" value={bio} onChange={setBio} rows={2} />
      <ImageInput label="Photo" value={photoUrl} onChange={setPhotoUrl} />
      <SwitchInput label="Afficher sur le site" value={isPublic} onChange={setPublic} />
      <SwitchInput label="Mandat en cours" value={isActive} onChange={setActive} />
    </FormModal>
  );
}
