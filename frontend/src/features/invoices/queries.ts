import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

const loadInvoices = () => unwrap(api.invoices.get());
type InvoiceDrive = Awaited<ReturnType<typeof loadInvoices>>;
export type Invoice = InvoiceDrive["invoices"][number];
export type Folder = InvoiceDrive["folders"][number];

export const useInvoices = () => useQuery({ queryKey: ["invoices"], queryFn: loadInvoices });

export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export const fileUrl = (invoice: Invoice) => `/api/invoices/${invoice.id}/file`;

/** Du premier niveau jusqu'au dossier demandé, inclus. Vide pour la racine. */
export function pathTo(folders: readonly Folder[], id: string | null): Folder[] {
  const folder = folders.find((f) => f.id === id);
  return folder ? [...pathTo(folders, folder.parentId), folder] : [];
}
export const pathLabel = (folders: readonly Folder[], id: string | null) => ["Factures", ...pathTo(folders, id).map((f) => f.name)].join(" / ");
