import { ArrowUpRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";

export type TileTone = "blue" | "pink" | "ink" | "paper" | "photo";

type TileProps = {
  tone?: TileTone;
  as?: "section" | "article" | "li" | "div";
  className?: string;
  image?: string | null;
  /** Rang d'apparition à l'ouverture de la page. */
  order?: number;
  /** Rend toute la tuile cliquable : une adresse, ou une action. */
  to?: string | (() => void);
  linkLabel?: string;
  children: ReactNode;
};

/** Brique du bento. Le style vit dans styles/bento.css. */
export function Tile({ tone = "paper", as: Tag = "section", className = "", image, order = 0, to, linkLabel, children }: TileProps) {
  return (
    <Tag className={`tile tile--${image ? "photo" : tone} ${className}`} style={{ "--i": order } as CSSProperties}>
      {image && <><img src={image} alt="" className="tile__media" /><span className="tile__scrim" /></>}
      {children}
      {to && <span aria-hidden className="tile__arrow"><ArrowUpRight size={20} /></span>}
      {typeof to === "function" && <button type="button" className="tile__link" aria-label={linkLabel} onClick={to} />}
      {typeof to === "string" && (/^https?:/.test(to)
        ? <a className="tile__link" href={to} aria-label={linkLabel} />
        : <Link className="tile__link" to={to} aria-label={linkLabel} />)}
    </Tag>
  );
}
