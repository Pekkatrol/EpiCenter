import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { MemberPhoto } from "@/features/members/MemberPhoto";
import { Loading } from "@/ui/layout";
import { EventTile } from "./bento/EventTile";
import { PostTile } from "./bento/PostTile";
import { Tile } from "./bento/Tile";
import { Waves } from "./bento/Waves";
import { usePublicEvents, usePublicMembers, usePublicPosts } from "./queries";

export default function HomePage() {
  const events = usePublicEvents();
  const posts = usePublicPosts();
  const upcoming = events.data?.upcoming ?? [];
  const next = upcoming.find((e) => e.status !== "CANCELLED") ?? upcoming[0];
  const later = upcoming.filter((e) => e !== next);
  // La grande tuile revient à la première annonce illustrée ; les autres suivent dans l'ordre.
  const featured = posts.data?.find((p) => p.imageUrl) ?? posts.data?.[0];
  const [second, ...more] = posts.data?.filter((p) => p !== featured) ?? [];

  return (
    <>
      <div className="bento bento--screen">
        <div className="bento__col">
          <Tile tone="blue" className="hero">
            <Waves />
            <h1 className="hero__title"><span>La vie</span> <span>étudiante,</span> <span>c'est ici</span></h1>
            <div className="hero__aside">
              <p className="text-lg">Soirées, tournois, projets : le BDE d'Epitech Nice t'attend.</p>
              <Link to="/evenements" className="cta">Voir les événements <ArrowRight size={18} /></Link>
            </div>
          </Tile>
          <div className="bento__row">
            <TeamTile />
            {second && <PostTile post={second} order={4} className="tile--grow" />}
            <Tile tone="ink" order={5} to="/contact" linkLabel="Proposer une idée au BDE">
              <h2 className="tile__title tile__title--md tile__foot">Une idée&nbsp;?</h2>
              <p className="tile__meta">Propose-la au BDE.</p>
            </Tile>
          </div>
        </div>
        <div className="bento__col">
          {next ? <EventTile event={next} order={1} /> : (
            <Tile tone="pink" order={1} className="event" to={events.isPending ? undefined : "/contact"} linkLabel="Proposer un événement">
              {events.isPending ? <Loading /> : (
                <>
                <Waves />
                <div className="tile__foot">
                  <h2 className="tile__title tile__title--lg">{events.isError ? "L'agenda ne répond pas" : "Rien de prévu, pour l'instant"}</h2>
                  <p className="tile__meta mt-1">{events.isError ? "Recharge la page dans un moment." : "La prochaine soirée peut venir de toi."}</p>
                </div>
                </>
              )}
            </Tile>
          )}
          {posts.isPending ? <Tile order={2}><Loading /></Tile> : featured && <PostTile post={featured} order={2} />}
        </div>
      </div>
      {later.length + more.length > 0 && (
        <div className="bento pt-0"><ul className="bento__flow">
          {later.map((e, i) => <EventTile key={e.id} as="li" event={e} tone={i % 2 ? "pink" : "blue"} className="" />)}
          {more.map((p) => <PostTile key={p.id} as="li" post={p} />)}
        </ul></div>
      )}
    </>
  );
}

function TeamTile() {
  const { data: members = [] } = usePublicMembers();
  return (
    <Tile tone="photo" order={3} to="/equipe" linkLabel="Découvrir l'équipe">
      <span className="portraits">
        {members.slice(0, 3).map((m) => <MemberPhoto key={m.id} name={m.name} url={m.photoUrl} className="text-5xl" />)}
      </span>
      <span className="tile__shade" />
      <h2 className="tile__title tile__title--md tile__foot">L'équipe</h2>
      <p className="tile__meta">Qui fait tourner le BDE.</p>
    </Tile>
  );
}
