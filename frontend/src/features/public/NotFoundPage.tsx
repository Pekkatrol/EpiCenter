import { LinkButton } from "@/ui/buttons";
import { PageHeader } from "@/ui/layout";

export default function NotFoundPage() {
  return <><PageHeader eyebrow="erreur 404" title="Page introuvable" /><LinkButton to="/">Retour à l'accueil</LinkButton></>;
}
