import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { AuthCard } from "./AuthCard";

export default function ActivationPage() {
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const client = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const activate = useMutation({
    mutationFn: async () => {
      if (password !== confirmation) throw new Error("Les deux mots de passe sont différents");
      return unwrap(api.auth.activate.post({ token, password }));
    },
    onSuccess: async () => {
      await client.invalidateQueries();
      navigate("/admin", { replace: true });
    },
  });
  if (!token) return <AuthCard title="Lien incomplet"><p>Copie le lien d'activation en entier, ou demandes-en un nouveau à un admin.</p></AuthCard>;
  return (
    <AuthCard title="Choisis ton mot de passe">
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!activate.isPending) activate.mutate(); }}>
        <TextInput label="Mot de passe" type="password" autoComplete="new-password" minLength={10} value={password} onChange={setPassword} description="10 caractères minimum" isRequired />
        <TextInput label="Confirmation" type="password" autoComplete="new-password" minLength={10} value={confirmation} onChange={setConfirmation} isRequired />
        {activate.error && <p role="alert" className="text-sm text-danger">{activate.error.message}</p>}
        <SubmitButton isPending={activate.isPending} fullWidth>Activer mon compte</SubmitButton>
      </form>
    </AuthCard>
  );
}
