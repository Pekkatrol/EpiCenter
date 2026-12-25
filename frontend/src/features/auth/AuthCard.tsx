import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="dotted grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="font-mono text-sm tracking-[0.2em] text-brand-text">{"< EpiCenter />"}</Link>
        <div className="mt-3 rounded-lg border border-border bg-surface p-6 sm:p-8">
          <h1 className="mb-6 font-display text-3xl uppercase">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
