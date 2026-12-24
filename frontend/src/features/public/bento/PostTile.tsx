import { ArrowRight, Pin } from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { InfoModal } from "@/ui/overlays";
import type { PublicPost } from "../queries";
import { Tile } from "./Tile";

/** Aperçu d'une annonce. Le clic l'ouvre en entier, avec son image non rognée. */
export function PostTile({ post, as, order, className = "" }: { post: PublicPost; as?: "article" | "li"; order?: number; className?: string }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Tile as={as ?? "article"} image={post.imageUrl} order={order} className={className} to={() => setOpen(true)} linkLabel={`Lire l'annonce : ${post.title}`}>
        <p className="flex items-center gap-1.5 pr-14 text-sm font-bold">
          {post.pinned && <Pin size={14} aria-label="Épinglé" />}{post.publishedAt && formatDate(post.publishedAt)}
        </p>
        <div className="tile__foot pt-3">
          <h2 className={`tile__title ${post.imageUrl ? "tile__title--lg" : "tile__title--md"} line-clamp-3`}>{post.title}</h2>
          <p className="tile__meta mt-1.5 line-clamp-2">{post.content}</p>
        </div>
      </Tile>
      {isOpen && (
        <InfoModal title={post.title} size="lg" onClose={() => setOpen(false)}>
          {post.imageUrl && <img src={post.imageUrl} alt="" className="mb-4 max-h-[60dvh] w-full rounded-lg object-contain" />}
          <p className="whitespace-pre-line">{post.content}</p>
          {post.linkUrl && <a href={post.linkUrl} className="mt-4 inline-flex items-center gap-1.5 font-bold text-brand-text hover:underline">En savoir plus <ArrowRight size={16} /></a>}
        </InfoModal>
      )}
    </>
  );
}
