import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { useAction } from "@/lib/query";
import { SegmentedControl, SubmitButton } from "@/ui/buttons";
import { TextAreaInput, TextInput } from "@/ui/fields";
import { PageHeader, Panel } from "@/ui/layout";

export default function ContactPage() {
  const [kind, setKind] = useState<"CONTACT" | "SUGGESTION">("CONTACT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const send = useAction(() => unwrap(api.public.messages.post({ kind, name, email: email || undefined, subject, content, website: website || undefined })));
  return (
    <>
      <PageHeader eyebrow="contact" title="Écris-nous" />
      <Panel className="max-w-2xl">
        {send.isSuccess ? <p role="status">Merci, ton message est bien arrivé au BDE !</p> : (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!send.isPending) send.mutate(undefined); }}>
            <SegmentedControl label="Type de message" value={kind} onChange={setKind} options={[{ value: "CONTACT", label: "Une question" }, { value: "SUGGESTION", label: "Une idée" }]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Ton nom" autoComplete="name" value={name} onChange={setName} isRequired />
              <TextInput label={kind === "CONTACT" ? "Email" : "Email (facultatif)"} type="email" autoComplete="email" value={email} onChange={setEmail} isRequired={kind === "CONTACT"} />
            </div>
            <TextInput label="Sujet" value={subject} onChange={setSubject} isRequired />
            <TextAreaInput label="Message" value={content} onChange={setContent} rows={6} isRequired />
            {/* Piège à robots : invisible et ignoré par les lecteurs d'écran. */}
            <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} />
            <SubmitButton isPending={send.isPending}>Envoyer</SubmitButton>
          </form>
        )}
      </Panel>
      <p className="text-sm text-muted">Ou par email : <a className="text-brand-text underline" href="mailto:bde.nice@epitech.eu">bde.nice@epitech.eu</a></p>
    </>
  );
}
