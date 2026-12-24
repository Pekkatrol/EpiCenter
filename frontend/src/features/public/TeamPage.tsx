import { MemberPhoto } from "@/features/members/MemberPhoto";
import { Empty, PageHeader, QueryView } from "@/ui/layout";
import { usePublicMembers } from "./queries";

export default function TeamPage() {
  return (
    <>
      <PageHeader eyebrow="équipe" title="Qui sommes-nous ?" />
      <QueryView query={usePublicMembers()}>
        {(members) => members.length === 0 ? <Empty>L'équipe arrive bientôt.</Empty> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <li key={m.id} className="rounded-lg border border-border bg-surface p-5">
                <MemberPhoto name={m.name} url={m.photoUrl} className="size-28 text-4xl" />
                <h2 className="mt-4 font-display text-xl">{m.name}</h2>
                <p className="text-sm font-bold text-brand-text">{m.position}{m.team && <span className="font-normal text-muted"> · {m.team}</span>}</p>
                {m.bio && <p className="mt-2 text-sm">{m.bio}</p>}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}
