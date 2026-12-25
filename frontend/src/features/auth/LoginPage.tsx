import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SubmitButton } from "@/ui/buttons";
import { TextInput } from "@/ui/fields";
import { QueryView } from "@/ui/layout";
import { AuthCard } from "./AuthCard";

const ERRORS: Record<string, string> = {
  whitelist: "Ce compte n'est pas dans la whitelist. Demande l'accès à un admin du BDE.",
  oauth: "La connexion Microsoft a échoué, réessaie.",
};

export default function LoginPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const providers = useQuery({ queryKey: ["auth", "providers"], queryFn: () => unwrap(api.auth.providers.get()), staleTime: Infinity });
  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? "/admin"} replace />;
  const error = ERRORS[params.get("erreur") ?? ""];
  return (
    <AuthCard title="Espace BDE">
      {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft p-3 text-sm text-danger-soft-foreground">{error}</p>}
      <QueryView query={providers}>
        {({ local, microsoft }) => (
          <div className="flex flex-col gap-6">
            {microsoft && <a href="/api/auth/microsoft" className="rounded-lg bg-brand px-4 py-2.5 text-center text-sm font-bold text-white hover:opacity-90">Se connecter avec Microsoft</a>}
            {local && <PasswordForm />}
          </div>
        )}
      </QueryView>
    </AuthCard>
  );
}

function PasswordForm() {
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useMutation({
    mutationFn: () => unwrap(api.auth.login.post({ email, password })),
    onSuccess: () => client.invalidateQueries({ queryKey: ["auth", "me"] }),
  });
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!login.isPending) login.mutate(); }}>
      <TextInput label="Email" type="email" autoComplete="username" value={email} onChange={setEmail} placeholder="prenom.nom@epitech.eu" isRequired />
      <TextInput label="Mot de passe" type="password" autoComplete="current-password" value={password} onChange={setPassword} isRequired />
      {login.error && <p role="alert" className="text-sm text-danger">{login.error.message}</p>}
      <SubmitButton isPending={login.isPending} fullWidth>Se connecter</SubmitButton>
      <p className="text-xs text-muted">Première connexion ou mot de passe oublié ? Demande un lien d'activation à un admin.</p>
    </form>
  );
}
