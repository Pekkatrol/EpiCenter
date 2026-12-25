const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("fr-FR", options);
  return (date: Date) => formatter.format(date);
};

export const formatDate = format({ day: "numeric", month: "short", year: "numeric" });
export const formatDay = format({ weekday: "short", day: "numeric", month: "short" });
export const formatLongDate = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const formatTime = format({ hour: "2-digit", minute: "2-digit" });
export const formatDateTime = (date: Date) => `${formatDay(date)} · ${formatTime(date)}`;

/** « sam. 3 janv. · 18:30 – 02:00 ». Le jour de fin n'apparaît qu'au-delà d'une soirée (12 h). */
export function formatRange(start: Date, end: Date) {
  const isShort = start.toDateString() === end.toDateString() || end.getTime() - start.getTime() < 12 * 3_600_000;
  return `${formatDateTime(start)} – ${isShort ? formatTime(end) : formatDateTime(end)}`;
}

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
export const formatMoney = (cents: number) => euro.format(cents / 100);

/** « 12,50 » → 1250. Renvoie null si ce n'est pas un montant valide. */
export function parseMoney(text: string): number | null {
  const normalized = text.replace(/[\s€]/g, "").replace(",", ".");
  return /^\d{1,7}(\.\d{1,2})?$/.test(normalized) ? Math.round(Number(normalized) * 100) : null;
}
export const moneyInput = (cents: number | null | undefined) =>
  cents == null ? "" : (cents / 100).toFixed(2).replace(".", ",");

const pad = (n: number) => String(n).padStart(2, "0");
/** Valeurs des <input type="date"> et "datetime-local", en heure locale. */
export const dateInput = (date: Date | null | undefined) =>
  date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : "";
export const dateTimeInput = (date: Date | null | undefined) =>
  date ? `${dateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}` : "";
/** `new Date("2026-01-03")` serait lu en UTC et pourrait reculer d'un jour. */
export const parseDateInput = (value: string) => new Date(value.includes("T") ? value : `${value}T12:00`);

export const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;
/** « 3 paquets », « 2 packs », « 1 boîte ». L'unité est enregistrée au singulier. */
export const formatUnits = (count: number, unit: string) => plural(count, unit, /[sxz]$/i.test(unit) ? unit : `${unit}s`);
/** Pour chercher sans tenir compte des accents ni des majuscules. */
export const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export const orNull = (text: string) => text.trim() || null;

const megabytes = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const formatSize = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} Ko` : `${megabytes.format(bytes / 1e6)} Mo`);

/** Une date de péremption reste valable jusqu'au soir. */
export const isExpired = (date: Date) => dateInput(date) < dateInput(new Date());

export const isPast = (date: Date) => date.getTime() < Date.now();

export function weekNumber(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
}
