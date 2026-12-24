import { QueryView } from "@/ui/layout";
import { EventTile } from "./bento/EventTile";
import { Tile, TitleTile } from "./bento/Tile";
import { usePublicEvents } from "./queries";

export default function PublicEventsPage() {
  return (
    <div className="bento">
      <QueryView query={usePublicEvents()}>
        {({ upcoming, past }) => (
          <>
            <div className="bento__flow bento--fill">
              <TitleTile title="Événements">Soirées, tournois, sorties : tout ce que le BDE prépare.</TitleTile>
              {upcoming.map((e, i) => <EventTile key={e.id} event={e} order={i + 1} tone={i % 2 ? "blue" : "pink"} className="" />)}
              {upcoming.length === 0 && (
                <Tile tone="pink" order={1} to="/contact" linkLabel="Proposer un événement">
                  <h2 className="tile__title tile__title--lg tile__foot">Rien de prévu, pour l'instant</h2>
                  <p className="tile__meta mt-1">La prochaine soirée peut venir de toi.</p>
                </Tile>
              )}
            </div>
            {past.length > 0 && (
              <>
                <h2 className="mt-8 px-2 font-display text-4xl">Déjà passés</h2>
                <ul className="bento__flow">{past.map((e) => <EventTile key={e.id} as="li" event={e} tone="ink" className="" />)}</ul>
              </>
            )}
          </>
        )}
      </QueryView>
    </div>
  );
}
