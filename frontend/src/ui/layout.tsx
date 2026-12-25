import { Spinner } from "@heroui/react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";

/** Titre de page : surtitre mono rose + titre Anton, comme dans l'Espace AER. */
export function PageHeader({ eyebrow, title, aside, children }: { eyebrow: string; title: string; aside?: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-highlight uppercase">
          <span aria-hidden className="h-0.5 w-6 bg-highlight" />
          {eyebrow}_
        </p>
        <h1 className="mt-1 font-display text-3xl uppercase">{title}</h1>
      </div>
      {aside && <span className="font-mono text-xs text-muted">{aside}_</span>}
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

const HERO_PIXELS = [0.4, 0.2, 0.6, 0.2, 0.5];

export function Hero({ tag, title, subtitle, children }: { tag: string; title: string; subtitle: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-lg bg-brand p-6 text-white sm:p-10">
      <div aria-hidden className="absolute top-6 right-8 grid grid-cols-3 gap-1">
        {HERO_PIXELS.map((opacity, i) => <span key={i} className="size-2.5 bg-white" style={{ opacity }} />)}
      </div>
      <p className="font-mono text-sm tracking-[0.2em] text-white/80">{`< ${tag} />`}</p>
      <h1 className="mt-3 pt-1 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.15] uppercase">{title}</h1>
      <div className="mt-3 max-w-2xl text-lg text-white/90">{subtitle}</div>
      {children}
    </section>
  );
}

export function HeroStat({ label, value, caption }: { label: string; value: ReactNode; caption: string }) {
  return (
    <div className="bg-black/30 p-4">
      <p className="font-mono text-xs tracking-[0.15em] text-white/80 uppercase">{label}_</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      <p className="mt-1 font-mono text-xs text-white/75">{caption}</p>
    </div>
  );
}

const TONES = {
  brand: "bg-brand-soft text-brand-text",
  danger: "bg-danger-soft text-danger-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  success: "bg-success-soft text-success-soft-foreground",
};
export type Tone = keyof typeof TONES;

export function IconTile({ icon: Icon, tone = "brand" }: { icon: LucideIcon; tone?: Tone }) {
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TONES[tone]}`}>
      <Icon size={16} />
    </span>
  );
}

type PanelProps = { title?: string; icon?: LucideIcon; tone?: Tone; actions?: ReactNode; className?: string; children: ReactNode };

export function Panel({ title, icon, tone, actions, className = "", children }: PanelProps) {
  return (
    <section className={`rounded-lg border border-border bg-surface p-4 sm:p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center gap-3 border-b border-border pb-4">
          {icon && <IconTile icon={icon} tone={tone} />}
          <h2 className="font-display text-lg">{title}</h2>
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <li className={`flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm ${className}`}>{children}</li>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

export function Loading() {
  return <div className="flex justify-center py-12"><Spinner aria-label="Chargement" /></div>;
}

/** Chargement, erreur et contenu d'une requête, traités pareil partout. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T, Error>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <div role="alert" className="py-10 text-center text-sm">
        <p>{query.error.message}</p>
        <button type="button" className="mt-2 cursor-pointer text-brand-text underline" onClick={() => void query.refetch()}>Réessayer</button>
      </div>
    );
  }
  return <Loading />;
}

type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string };

/** Tableau HTML simple, défilable horizontalement sur mobile. */
export function DataTable<T extends { id: string }>({ label, rows, columns, empty, rowProps }: { label: string; rows: readonly T[]; columns: readonly Column<T>[]; empty: string; rowProps?: (row: T) => HTMLAttributes<HTMLTableRowElement> }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            {columns.map((c, i) => (
              <th key={i} scope="col" className={`px-4 py-3 font-mono text-xs font-normal tracking-wider whitespace-nowrap text-muted uppercase ${c.className ?? ""}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} {...rowProps?.(row)} className="border-b border-border last:border-0 hover:bg-background">
              {columns.map((c, i) => <td key={i} className={`px-4 py-2.5 ${c.className ?? ""}`}>{c.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
