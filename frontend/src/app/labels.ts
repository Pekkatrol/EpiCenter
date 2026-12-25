/** Libellés français et couleurs des enums de l'API, au même endroit pour tout le site. */
type ChipColor = "accent" | "default" | "success" | "warning" | "danger";
type Labels<K extends string> = Record<K, { label: string; color: ChipColor }>;

export const EVENT_STATUS: Labels<"DRAFT" | "PUBLISHED" | "CANCELLED"> = {
  DRAFT: { label: "Brouillon", color: "default" },
  PUBLISHED: { label: "Publié", color: "success" },
  CANCELLED: { label: "Annulé", color: "danger" },
};
export const TASK_STATUS: Labels<"TODO" | "DOING" | "DONE"> = {
  TODO: { label: "À faire", color: "default" },
  DOING: { label: "En cours", color: "accent" },
  DONE: { label: "Terminé", color: "success" },
};
export const TASK_PRIORITY: Labels<"LOW" | "NORMAL" | "HIGH"> = {
  LOW: { label: "Basse", color: "default" },
  NORMAL: { label: "Normale", color: "accent" },
  HIGH: { label: "Urgente", color: "danger" },
};
export const MESSAGE_STATUS: Labels<"NEW" | "IN_PROGRESS" | "DONE"> = {
  NEW: { label: "Nouveau", color: "accent" },
  IN_PROGRESS: { label: "En cours", color: "warning" },
  DONE: { label: "Traité", color: "success" },
};
export const ROLES: Labels<"ADMIN" | "TREASURER" | "MEMBER"> = {
  ADMIN: { label: "Admin", color: "accent" },
  TREASURER: { label: "Trésorerie", color: "warning" },
  MEMBER: { label: "Membre", color: "success" },
};
export const STOCK_ROOM: Labels<"LOCAL_BDE" | "LOCAL_4EME"> = {
  LOCAL_BDE: { label: "Local BDE", color: "accent" },
  LOCAL_4EME: { label: "Local 4ème", color: "accent" },
};
export const STOCK_KIND: Labels<"FOOD" | "EQUIPMENT" | "DECORATION"> = {
  FOOD: { label: "Nourriture", color: "success" },
  EQUIPMENT: { label: "Matériel", color: "accent" },
  DECORATION: { label: "Décoration", color: "warning" },
};
export const MOVEMENT_TYPE: Labels<"IN" | "OUT" | "LOSS" | "COUNT"> = {
  IN: { label: "Entrée", color: "success" },
  OUT: { label: "Sortie", color: "warning" },
  LOSS: { label: "Perte", color: "danger" },
  COUNT: { label: "Inventaire", color: "accent" },
};
export const REIMBURSEMENT: Labels<"NONE" | "PENDING" | "DONE"> = {
  NONE: { label: "Aucun", color: "default" },
  PENDING: { label: "À rembourser", color: "warning" },
  DONE: { label: "Remboursé", color: "success" },
};

export function toOptions<K extends string>(labels: Labels<K>) {
  return (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value].label }));
}
