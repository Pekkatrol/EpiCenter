import { LinkButton } from "@/ui/buttons";
import { PublicPage } from "./PublicPage";

export default function NotFoundPage() {
  return <PublicPage title="Page introuvable" lead={<><p className="mb-5">Cette page n'existe pas, ou plus.</p><LinkButton to="/">Retour à l'accueil</LinkButton></>} />;
}
