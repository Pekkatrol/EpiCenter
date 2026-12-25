import { AlertDialog, Button, Modal } from "@heroui/react";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { SubmitButton } from "@/ui/buttons";

type FormModalProps = {
  title: string;
  submitLabel?: string;
  isPending: boolean;
  onClose: () => void;
  onSubmit: () => void;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
};

/** À monter seulement quand elle est ouverte : le formulaire repart alors de zéro. */
export function FormModal({ title, submitLabel = "Enregistrer", isPending, onClose, onSubmit, size = "md", children }: FormModalProps) {
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isPending) onSubmit();
  }
  return (
    // Un clic à côté ne ferme pas : on perdrait la saisie.
    <Modal.Backdrop isOpen isDismissable={false} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container size={size}>
        <Modal.Dialog>
          <Modal.CloseTrigger aria-label="Fermer" />
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <Modal.Header>
              <Modal.Heading className="font-display text-xl">{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4 overflow-y-auto p-1 pt-4">{children}</Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" onPress={onClose}>Annuler</Button>
              <SubmitButton isPending={isPending}>{submitLabel}</SubmitButton>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function InfoModal({ title, onClose, size = "md", children }: Pick<FormModalProps, "title" | "onClose" | "size" | "children">) {
  return (
    <Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Container size={size}>
        <Modal.Dialog>
          <Modal.CloseTrigger aria-label="Fermer" />
          <Modal.Header>
            <Modal.Heading className="font-display text-xl">{title}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="overflow-y-auto pt-4">{children}</Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

type ConfirmDeleteProps = { what: string; consequence?: string; onConfirm: () => void; label?: string };

/** Icône poubelle + confirmation. `what` : « l'événement Soirée jeux ». */
export function ConfirmDelete({ what, consequence, onConfirm, label = "Supprimer" }: ConfirmDeleteProps) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button isIconOnly size="sm" variant="ghost" aria-label={`${label} ${what}`} onPress={() => setOpen(true)}>
        <Trash2 />
      </Button>
      <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={setOpen}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[420px]">
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger" />
              <AlertDialog.Heading>{label} {what} ?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>{consequence ?? "Cette action est définitive."}</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">Annuler</Button>
              <Button slot="close" variant="danger" onPress={onConfirm}>{label}</Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </>
  );
}
