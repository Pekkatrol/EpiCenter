import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, unwrap } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { SelectInput } from "@/ui/fields";
import { DataTable, PageHeader, QueryView } from "@/ui/layout";

const ENTITIES = [
  { value: "whitelist", label: "Whitelist" }, { value: "event", label: "Événements" }, { value: "post", label: "Posts" }, { value: "stock", label: "Stock" },
  { value: "loan", label: "Prêts" }, { value: "treasury", label: "Trésorerie" }, { value: "invoice", label: "Factures" }, { value: "member", label: "Membres" }, { value: "memo", label: "Comptes-rendus" },
  { value: "task", label: "Tâches" }, { value: "shift", label: "Créneaux" }, { value: "poll", label: "Sondages" }, { value: "message", label: "Messages" },
];

export default function AuditPage() {
  const [entity, setEntity] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["audit", entity], queryFn: () => unwrap(api.audit.get({ query: { entity: entity ?? undefined } })) });
  return (
    <>
      <PageHeader eyebrow="administration" title="Journal" aside="100 dernières actions" />
      <SelectInput label="Module" className="w-60" value={entity} onChange={setEntity} options={ENTITIES} emptyLabel="Tous" />
      <QueryView query={query}>
        {(logs) => (
          <DataTable label="Journal" rows={logs} empty="Rien à signaler." columns={[
            { header: "Quand", className: "whitespace-nowrap text-muted", cell: (l) => formatDateTime(l.createdAt) },
            { header: "Qui", className: "whitespace-nowrap font-bold", cell: (l) => l.actor },
            { header: "Action", cell: (l) => l.summary },
          ]} />
        )}
      </QueryView>
    </>
  );
}
