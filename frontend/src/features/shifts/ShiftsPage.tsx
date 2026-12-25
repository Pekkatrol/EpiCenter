import { useState } from "react";
import { SegmentedControl } from "@/ui/buttons";
import { PageHeader } from "@/ui/layout";
import { ShiftList } from "./ShiftList";

export default function ShiftsPage() {
  const [view, setView] = useState<"upcoming" | "all">("upcoming");
  return (
    <>
      <PageHeader eyebrow="organisation" title="Permanences & créneaux" />
      <SegmentedControl label="Période" value={view} onChange={setView} options={[{ value: "upcoming", label: "À venir" }, { value: "all", label: "Tout l'historique" }]} />
      <div className="max-w-3xl"><ShiftList past={view === "all"} /></div>
    </>
  );
}
