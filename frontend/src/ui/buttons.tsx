import { Button, Spinner, type ButtonProps } from "@heroui/react";
import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function SubmitButton({ children, isPending, ...props }: ButtonProps & { children: ReactNode }) {
  return (
    <Button type="submit" isPending={isPending} {...props}>
      {isPending && <Spinner color="current" size="sm" />}
      {children}
    </Button>
  );
}

/** Lien de navigation à l'allure de bouton (reste un vrai <a> : clic molette, copie…). */
export function LinkButton({ to, variant = "primary", children }: { to: string; variant?: "primary" | "white" | "outline"; children: ReactNode }) {
  const styles = {
    primary: "bg-brand text-white hover:opacity-90",
    white: "bg-white text-[#2b2b2b] hover:bg-white/90",
    outline: "border border-border bg-surface hover:border-brand-text hover:text-brand-text",
  };
  return (
    <Link to={to} className={`inline-flex h-9 w-fit items-center gap-2 rounded-lg px-4 text-sm font-bold transition ${styles[variant]}`}>
      {children}
    </Link>
  );
}

export function CsvLink({ href }: { href: string }) {
  return (
    <a href={href} download className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm hover:text-brand-text">
      <Download size={16} /> Export CSV
    </a>
  );
}

type Segment<T extends string> = { value: T; label: string };

export function SegmentedControl<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: readonly Segment<T>[] }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-border bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="cursor-pointer rounded-md px-3 py-1 text-sm text-muted transition hover:text-foreground aria-pressed:bg-nav-active aria-pressed:font-bold aria-pressed:text-nav-active-foreground"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
