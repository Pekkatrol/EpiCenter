import { MemberPhoto } from "@/features/members/MemberPhoto";
import { QueryView } from "@/ui/layout";
import { Tile, TitleTile } from "./bento/Tile";
import { usePublicMembers } from "./queries";

export default function TeamPage() {
  return (
    <div className="bento">
      <QueryView query={usePublicMembers()}>
        {(members) => (
          <div className="bento__flow bento--fill">
            <TitleTile title="L'équipe">{members.length === 0 ? "Elle arrive bientôt." : "Les visages du BDE."}</TitleTile>
            {members.map((m, i) => (
              <Tile key={m.id} as="article" tone="photo" order={i + 1}>
                <span className="portraits"><MemberPhoto name={m.name} url={m.photoUrl} className="text-8xl" /></span>
                <span className="tile__shade" />
                <h2 className="tile__title tile__title--lg tile__foot">{m.name}</h2>
                <p className="tile__meta font-bold">{m.position}{m.team && ` · ${m.team}`}</p>
                {m.bio && <p className="tile__meta">{m.bio}</p>}
              </Tile>
            ))}
          </div>
        )}
      </QueryView>
    </div>
  );
}
