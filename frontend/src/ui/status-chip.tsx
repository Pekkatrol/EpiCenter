import { Chip } from "@heroui/react";

type ChipColor = "accent" | "default" | "success" | "warning" | "danger";

export function StatusChip({ status }: { status: { label: string; color: ChipColor } }) {
  return <Chip size="sm" variant="soft" color={status.color}>{status.label}</Chip>;
}
