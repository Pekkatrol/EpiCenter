import { Button } from "@heroui/react";
import { useState } from "react";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { dateTimeInput, orNull, parseDateInput } from "@/lib/format";
import { useAction } from "@/lib/query";
import { ImageInput, SelectInput, SwitchInput, TextAreaInput, TextInput } from "@/ui/fields";

export const loadPosts = () => unwrap(api.posts.get());
export type PostItem = ItemOf<typeof loadPosts>;

/** Création (en haut de la page) et modification (dans une fenêtre). */
export function PostEditor({ post, onDone }: { post?: PostItem; onDone: () => void }) {
  const events = useEventOptions();
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [imageUrl, setImageUrl] = useState(post?.imageUrl ?? null);
  const [linkUrl, setLinkUrl] = useState(post?.linkUrl ?? "");
  const [eventId, setEventId] = useState(post?.eventId ?? null);
  const [pinned, setPinned] = useState(post?.pinned ?? false);
  const [publishedAt, setPublishedAt] = useState(dateTimeInput(post?.publishedAt));

  const save = useAction(async (status: "DRAFT" | "PUBLISHED") => {
    if (!title.trim()) throw new Error("Il manque un titre");
    const body = { title, content, imageUrl, linkUrl: orNull(linkUrl), eventId, pinned, status, publishedAt: publishedAt ? parseDateInput(publishedAt) : null };
    return post ? unwrap(api.posts({ id: post.id }).patch(body)) : unwrap(api.posts.post(body));
  }, "Post enregistré");
  const submit = (status: "DRAFT" | "PUBLISHED") => save.mutate(status, { onSuccess: onDone });
  const isScheduled = !!publishedAt && parseDateInput(publishedAt) > new Date();

  return (
    <div className="flex flex-col gap-4">
      <TextInput label="Titre" value={title} onChange={setTitle} placeholder="Soirée jeux jeudi soir !" isRequired />
      <TextAreaInput label="Message" value={content} onChange={setContent} placeholder="Quoi, où, quand…" />
      <ImageInput label="Image" value={imageUrl} onChange={setImageUrl} />
      <details className="text-sm" open={!!post}>
        <summary className="cursor-pointer text-muted hover:text-foreground">Programmer, lier à un événement, épingler…</summary>
        <div className="mt-4 grid items-end gap-4 sm:grid-cols-2">
          <TextInput label="Date de publication" type="datetime-local" value={publishedAt} onChange={setPublishedAt} description="Vide = tout de suite. Date future = publication programmée." />
          <TextInput label="Lien" value={linkUrl} onChange={setLinkUrl} placeholder="https://…" />
          <SelectInput label="Événement" value={eventId} onChange={(id) => { setEventId(id); if (id && !linkUrl) setLinkUrl(`/evenements/${id}`); }} options={events} emptyLabel="Aucun" />
          <SwitchInput label="Épingler en haut du site" value={pinned} onChange={setPinned} />
        </div>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button isDisabled={save.isPending} onPress={() => submit("PUBLISHED")}>{isScheduled ? "Programmer" : "Publier"}</Button>
        <Button isDisabled={save.isPending} variant="outline" onPress={() => submit("DRAFT")}>Garder en brouillon</Button>
      </div>
    </div>
  );
}
