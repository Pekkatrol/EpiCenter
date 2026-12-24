import { MemberPhoto } from "@/features/members/MemberPhoto";
import { QueryView } from "@/ui/layout";
import { PublicPage } from "./PublicPage";
import { usePublicMembers } from "./queries";

export default function TeamPage() {
  return (
    <PublicPage title="L'équipe" lead="Les visages du BDE.">
      <QueryView query={usePublicMembers()}>
        {(members) => members.length === 0 ? <p className="panel">L'équipe arrive bientôt.</p> : (
          <ul className="team">
            {members.map((m) => (
              <li key={m.id}>
                <MemberPhoto name={m.name} url={m.photoUrl} className="team__photo text-7xl" />
                <h2 className="page__subtitle mt-4">{m.name}</h2>
                <p className="mt-1 font-bold">{m.position}</p>
                {m.team && <p className="text-muted">{m.team}</p>}
                {m.bio && <p className="mt-2">{m.bio}</p>}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </PublicPage>
  );
}
