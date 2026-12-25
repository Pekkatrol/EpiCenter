import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Receipt } from "lucide-react";
import { useState } from "react";
import { REIMBURSEMENT, toOptions } from "@/app/labels";
import { useEventOptions } from "@/features/events/queries";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateInput, formatDate, formatMoney, moneyInput, orNull, parseDateInput, parseMoney, plural } from "@/lib/format";
import { useAction } from "@/lib/query";
import { CsvLink, SegmentedControl } from "@/ui/buttons";
import { ImageInput, SelectInput, TextInput } from "@/ui/fields";
import { DataTable, PageHeader, QueryView } from "@/ui/layout";
import { ConfirmDelete, FormModal } from "@/ui/overlays";
import { StatusChip } from "@/ui/status-chip";

const loadTransactions = () => unwrap(api.treasury.get());
type TransactionItem = ItemOf<typeof loadTransactions>;

export default function TreasuryPage() {
  const { can } = useAuth();
  const canWrite = can("treasury:write");
  const summary = useQuery({ queryKey: ["treasury", "summary"], queryFn: () => unwrap(api.treasury.summary.get()) });
  const query = useQuery({ queryKey: ["treasury"], queryFn: loadTransactions });
  const [view, setView] = useState<"all" | "pending">("all");
  const [form, setForm] = useState<{ transaction?: TransactionItem } | null>(null);
  const settle = useAction((id: string) => unwrap(api.treasury({ id }).patch({ reimbursement: "DONE" })), "Remboursement noté");
  const remove = useAction((id: string) => unwrap(api.treasury({ id }).delete()), "Opération supprimée");

  return (
    <>
      <PageHeader eyebrow="finances" title="Trésorerie">
        <CsvLink href="/api/treasury/export.csv" />
        {canWrite && <Button onPress={() => setForm({})}><Plus /> Opération</Button>}
      </PageHeader>
      <QueryView query={summary}>
        {(s) => (
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Solde", value: s.balanceCents, danger: s.balanceCents < 0 },
              { label: "Recettes", value: s.incomeCents },
              { label: "Dépenses", value: s.expenseCents },
              { label: `À rembourser (${plural(s.pendingReimbursementCount, "avance")})`, value: s.pendingReimbursementCents, danger: s.pendingReimbursementCount > 0 },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-border bg-surface p-4">
                <dt className="font-mono text-xs tracking-wider text-muted uppercase">{stat.label}_</dt>
                <dd className={`mt-1 font-display text-2xl ${stat.danger ? "text-danger" : ""}`}>{formatMoney(stat.value)}</dd>
              </div>
            ))}
          </dl>
        )}
      </QueryView>
      <SegmentedControl label="Filtre" value={view} onChange={setView} options={[{ value: "all", label: "Toutes" }, { value: "pending", label: "À rembourser" }]} />
      <QueryView query={query}>
        {(transactions) => (
          <DataTable
            label="Opérations"
            rows={view === "all" ? transactions : transactions.filter((x) => x.reimbursement === "PENDING")}
            empty="Aucune opération."
            columns={[
              { header: "Date", className: "whitespace-nowrap", cell: (x) => formatDate(x.occurredAt) },
              { header: "Libellé", cell: (x) => <><b>{x.label}</b><span className="block text-xs text-muted">{x.category}{x.event && ` · ${x.event.title}`}</span></> },
              { header: "Montant", className: "text-right whitespace-nowrap", cell: (x) => <b className={x.type === "INCOME" ? "text-success-soft-foreground" : ""}>{x.type === "INCOME" ? "+" : "−"} {formatMoney(x.amountCents)}</b> },
              { header: "Avance", cell: (x) => x.reimbursement === "NONE" ? "–" : <><StatusChip status={REIMBURSEMENT[x.reimbursement]} />{x.advancedBy && <span className="block text-xs text-muted">{x.advancedBy}</span>}</> },
              { header: "Justificatif", cell: (x) => x.receiptUrl ? <a href={x.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-text hover:underline"><Receipt size={14} /> Voir</a> : "–" },
              {
                header: "",
                cell: (x) => canWrite && (
                  <div className="flex justify-end">
                    {x.reimbursement === "PENDING" && <Button size="sm" variant="outline" onPress={() => settle.mutate(x.id)}>Remboursé</Button>}
                    <Button isIconOnly size="sm" variant="ghost" aria-label={`Modifier ${x.label}`} onPress={() => setForm({ transaction: x })}><Pencil /></Button>
                    <ConfirmDelete what={`l'opération ${x.label}`} onConfirm={() => remove.mutate(x.id)} />
                  </div>
                ),
              },
            ]}
          />
        )}
      </QueryView>
      {form && <TransactionForm transaction={form.transaction} categories={(query.data ?? []).map((x) => x.category)} onClose={() => setForm(null)} />}
    </>
  );
}

function TransactionForm({ transaction, categories, onClose }: { transaction?: TransactionItem; categories: string[]; onClose: () => void }) {
  const events = useEventOptions();
  const [type, setType] = useState(transaction?.type ?? "EXPENSE");
  const [label, setLabel] = useState(transaction?.label ?? "");
  const [amount, setAmount] = useState(moneyInput(transaction?.amountCents));
  const [category, setCategory] = useState(transaction?.category ?? "");
  const [occurredAt, setOccurredAt] = useState(dateInput(transaction?.occurredAt ?? new Date()));
  const [advancedBy, setAdvancedBy] = useState(transaction?.advancedBy ?? "");
  const [reimbursement, setReimbursement] = useState(transaction?.reimbursement ?? "NONE");
  const [receiptUrl, setReceiptUrl] = useState(transaction?.receiptUrl ?? null);
  const [eventId, setEventId] = useState(transaction?.eventId ?? null);
  const save = useAction(async () => {
    const amountCents = parseMoney(amount);
    if (!amountCents) throw new Error("Montant invalide : écris par exemple 12,50");
    const advance = type === "EXPENSE" ? { advancedBy: orNull(advancedBy), reimbursement } : { advancedBy: null, reimbursement: "NONE" as const };
    const body = { type, label, amountCents, category: category.trim() || "Divers", occurredAt: parseDateInput(occurredAt), receiptUrl, eventId, ...advance };
    return transaction ? unwrap(api.treasury({ id: transaction.id }).patch(body)) : unwrap(api.treasury.post(body));
  }, "Opération enregistrée");
  return (
    <FormModal title={transaction ? "Modifier l'opération" : "Nouvelle opération"} isPending={save.isPending} onClose={onClose} onSubmit={() => save.mutate(undefined, { onSuccess: onClose })}>
      <SegmentedControl label="Type" value={type} onChange={setType} options={[{ value: "EXPENSE", label: "Dépense" }, { value: "INCOME", label: "Recette" }]} />
      <TextInput label="Libellé" value={label} onChange={setLabel} isRequired />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Montant (€)" value={amount} onChange={setAmount} placeholder="12,50" isRequired />
        <TextInput label="Date" type="date" value={occurredAt} onChange={setOccurredAt} isRequired />
        <TextInput label="Catégorie" value={category} onChange={setCategory} placeholder="Courses, subvention…" suggestions={categories} />
        <SelectInput label="Événement" value={eventId} onChange={setEventId} options={events} emptyLabel="Aucun" />
        {type === "EXPENSE" && (
          <>
            <TextInput label="Avancé par" value={advancedBy} onChange={(v) => { setAdvancedBy(v); setReimbursement((r) => (v && r === "NONE" ? "PENDING" : v ? r : "NONE")); }} placeholder="Si un membre a payé" />
            <SelectInput label="Remboursement" value={reimbursement} onChange={(v) => v && setReimbursement(v)} options={toOptions(REIMBURSEMENT)} />
          </>
        )}
      </div>
      <ImageInput label="Photo du justificatif" value={receiptUrl} onChange={setReceiptUrl} />
    </FormModal>
  );
}
