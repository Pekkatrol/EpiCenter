import { KeyRound, UserRound } from "lucide-react";
import { useState } from "react";
import { ROLES } from "@/app/labels";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction } from "@/lib/query";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { PageHeader, Panel } from "@/ui/layout";
import { StatusChip } from "@/ui/status-chip";

export default function AccountPage() {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const change = useAction(() => unwrap(api.auth.password.post({ current, next })), "Mot de passe changé, tes autres appareils sont déconnectés");
  if (!user) return null;
  return (
    <>
      <PageHeader eyebrow="profil" title="Mon compte" />
      <div className="grid max-w-4xl items-start gap-4 md:grid-cols-2">
        <Panel title="Identité" icon={UserRound}>
          <p className="font-bold">{user.name}</p>
          <p className="mb-3 text-sm text-muted">{user.email}</p>
          <StatusChip status={ROLES[user.role]} />
        </Panel>
        {user.hasPassword && (
          <Panel title="Mot de passe" icon={KeyRound}>
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!change.isPending) change.mutate(undefined, { onSuccess: () => { setCurrent(""); setNext(""); } }); }}>
              <TextInput label="Mot de passe actuel" type="password" autoComplete="current-password" value={current} onChange={setCurrent} isRequired />
              <TextInput label="Nouveau mot de passe" type="password" autoComplete="new-password" minLength={10} value={next} onChange={setNext} description="10 caractères minimum" isRequired />
              <SubmitButton isPending={change.isPending}>Changer</SubmitButton>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}
