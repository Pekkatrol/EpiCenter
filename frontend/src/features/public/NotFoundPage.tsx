import { Link } from "react-router-dom";
import { TitleTile } from "./bento/Tile";

export default function NotFoundPage() {
  return <div className="bento"><div className="bento__flow bento--fill"><TitleTile title="Page introuvable"><Link to="/" className="cta mt-3">Retour à l'accueil</Link></TitleTile></div></div>;
}
