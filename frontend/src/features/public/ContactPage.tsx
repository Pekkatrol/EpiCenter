import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { useAction } from "@/lib/query";
import { SegmentedControl, SubmitButton } from "@/ui/buttons";
import { TextAreaInput, TextInput } from "@/ui/fields";
import { PublicPage } from "./PublicPage";

export default function ContactPage() {
  const [kind, setKind] = useState<"CONTACT" | "SUGGESTION">("CONTACT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const send = useAction(() => unwrap(api.public.messages.post({ kind, name, email: email || undefined, subject, content, website: website || undefined })));
  return (
    <PublicPage title="Écris-nous" lead={<><p>Une question, une idée de soirée, un coup de main : le BDE te lit.</p><a className="mt-4 inline-block font-bold text-brand-text hover:underline" href="mailto:bde.nice@epitech.eu">bde.nice@epitech.eu</a></>}>
      <div className="panel">
        {send.isSuccess ? <p role="status" className="page__subtitle">Merci, ton message est bien arrivé au BDE !</p> : (
          <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!send.isPending) send.mutate(undefined); }}>
            <SegmentedControl label="Type de message" value={kind} onChange={setKind} options={[{ value: "CONTACT", label: "Une question" }, { value: "SUGGESTION", label: "Une idée" }]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Ton nom" autoComplete="name" value={name} onChange={setName} isRequired />
              <TextInput label={kind === "CONTACT" ? "Email" : "Email (facultatif)"} type="email" autoComplete="email" value={email} onChange={setEmail} isRequired={kind === "CONTACT"} />
            </div>
            <TextInput label="Sujet" value={subject} onChange={setSubject} isRequired />
            <TextAreaInput label="Message" value={content} onChange={setContent} rows={10} isRequired />
            {/* Piège à robots : invisible et ignoré par les lecteurs d'écran. */}
            <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} />
            <SubmitButton isPending={send.isPending}>Envoyer</SubmitButton>
          </form>
        )}
      </div>
    </PublicPage>
  );
}
