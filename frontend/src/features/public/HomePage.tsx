import { ArrowRight, Pin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "@/lib/format";
import { LinkButton } from "@/ui/buttons";
import { Empty, Hero, PageHeader, QueryView } from "@/ui/layout";
import { EventCard } from "./EventCard";
import { usePublicEvents, usePublicPosts } from "./queries";

export default function HomePage() {
  const events = usePublicEvents();
  const posts = usePublicPosts();
  return (
    <>
      <Hero tag="BDE Epitech Nice" title="La vie étudiante, c'est ici" subtitle="Les soirées, tournois et projets du BDE. Viens, inscris-toi, propose.">
        <div className="mt-6 flex flex-wrap gap-2">
          <LinkButton to="/evenements" variant="white">Voir les événements <ArrowRight size={16} /></LinkButton>
          <LinkButton to="/contact" variant="white">Nous écrire</LinkButton>
        </div>
      </Hero>
      <PageHeader eyebrow="agenda" title="Prochains événements" />
      <QueryView query={events}>
        {({ upcoming }) => upcoming.length === 0 ? <Empty>Rien de prévu pour l'instant. Une idée ? <Link className="text-brand-text underline" to="/contact">Propose-la</Link>.</Empty> : <ul className="grid gap-4 md:grid-cols-2">{upcoming.slice(0, 4).map((e) => <EventCard key={e.id} event={e} />)}</ul>}
      </QueryView>
      <PageHeader eyebrow="annonces" title="À la une" />
      <QueryView query={posts}>
        {(list) => list.length === 0 ? <Empty>Pas d'annonce pour le moment.</Empty> : (
          <ul className="grid items-start gap-4 md:grid-cols-2">
            {list.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-lg border border-border bg-surface">
                {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" className="max-h-72 w-full object-cover" />}
                <article className="p-5">
                  <p className="flex items-center gap-1.5 font-mono text-xs text-muted">{p.pinned && <Pin size={12} aria-label="Épinglé" className="text-highlight" />}{p.publishedAt && formatDate(p.publishedAt)}</p>
                  <h3 className="mt-1 font-display text-xl">{p.title}</h3>
                  <p className="mt-2 text-sm whitespace-pre-line">{p.content}</p>
                  {p.linkUrl && <a href={p.linkUrl} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-text hover:underline">En savoir plus <ArrowRight size={14} /></a>}
                </article>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}
