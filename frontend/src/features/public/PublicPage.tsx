import type { ReactNode } from "react";

/** Gabarit des pages intérieures : titre à gauche, contenu à droite. */
export function PublicPage({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">{title}</h1>
        {lead && <div className="page__lead">{lead}</div>}
      </header>
      <div className="page__body">{children}</div>
    </div>
  );
}
