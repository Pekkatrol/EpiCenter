import { Button, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Megaphone, Pencil, Pin } from "lucide-react";
import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { formatDateTime, isPast } from "@/lib/format";
import { useAction } from "@/lib/query";
import { Empty, PageHeader, Panel, QueryView } from "@/ui/layout";
import { ConfirmDelete, InfoModal } from "@/ui/overlays";
import { loadPosts, PostEditor, type PostItem } from "./PostEditor";

export default function PostsPage() {
  const query = useQuery({ queryKey: ["posts"], queryFn: loadPosts });
  const [editing, setEditing] = useState<PostItem | null>(null);
  const [draftKey, setDraftKey] = useState(0);
  return (
    <>
      <PageHeader eyebrow="communication" title="Posts" />
      <div className="grid items-start gap-4 xl:grid-cols-[2fr_3fr]">
        <Panel title="Nouvelle annonce" icon={Megaphone}>
          {/* Changer la clé vide le formulaire après l'enregistrement. */}
          <PostEditor key={draftKey} onDone={() => setDraftKey((k) => k + 1)} />
        </Panel>
        <QueryView query={query}>
          {(posts) => posts.length === 0 ? <Empty>Aucun post pour l'instant.</Empty> : (
            <ul className="flex flex-col gap-3">{posts.map((p) => <PostRow key={p.id} post={p} onEdit={() => setEditing(p)} />)}</ul>
          )}
        </QueryView>
      </div>
      {editing && <InfoModal title="Modifier le post" size="lg" onClose={() => setEditing(null)}><PostEditor post={editing} onDone={() => setEditing(null)} /></InfoModal>}
    </>
  );
}

function PostRow({ post, onEdit }: { post: PostItem; onEdit: () => void }) {
  const remove = useAction(() => unwrap(api.posts({ id: post.id }).delete()), "Post supprimé");
  const isLive = post.status === "PUBLISHED" && post.publishedAt !== null && isPast(post.publishedAt);
  return (
    <li className="flex gap-4 rounded-lg border border-border bg-surface p-4">
      {post.imageUrl && <img src={post.imageUrl} alt="" className="size-20 shrink-0 rounded-lg object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          {post.pinned && <Pin size={14} aria-label="Épinglé" className="text-highlight" />}
          {post.title}
          <Chip size="sm" variant="soft" color={isLive ? "success" : post.status === "DRAFT" ? "default" : "warning"}>{isLive ? "En ligne" : post.status === "DRAFT" ? "Brouillon" : "Programmé"}</Chip>
        </p>
        <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-muted">{post.content}</p>
        <p className="mt-2 text-xs text-muted">{post.createdBy.name}{post.publishedAt && ` · ${formatDateTime(post.publishedAt)}`}{post.event && ` · ${post.event.title}`}</p>
      </div>
      <div className="flex items-start">
        <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${post.title}`} onPress={onEdit}><Pencil /></Button>
        <ConfirmDelete what={`le post ${post.title}`} onConfirm={() => remove.mutate()} />
      </div>
    </li>
  );
}
