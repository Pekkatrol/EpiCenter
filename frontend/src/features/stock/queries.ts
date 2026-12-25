import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { STOCK_KIND, STOCK_ROOM } from "@/app/labels";
import { api, unwrap, type ItemOf } from "@/lib/api";
import { isExpired } from "@/lib/format";

export const loadStock = (archived = false) => unwrap(api.stock.get({ query: { archived } }));
export type StockItem = ItemOf<typeof loadStock>;
export const useStock = (archived = false) => useQuery({ queryKey: ["stock", archived], queryFn: () => loadStock(archived) });

export type Room = keyof typeof STOCK_ROOM;
export type Kind = keyof typeof STOCK_KIND;
export const KINDS = Object.keys(STOCK_KIND) as Kind[];

/** Local et type affichés, gardés dans l'adresse : partageables, et conservés en passant au comptage. */
export function useScope() {
  const [params, setParams] = useSearchParams();
  const rawRoom = params.get("local") ?? "";
  const rawKind = params.get("type") ?? "";
  const room: Room = rawRoom in STOCK_ROOM ? (rawRoom as Room) : "LOCAL_BDE";
  const kind: Kind | null = rawKind in STOCK_KIND ? (rawKind as Kind) : null;
  const update = (next: { room: Room; kind: Kind | null }) =>
    setParams({ local: next.room, ...(next.kind && { type: next.kind }) }, { replace: true, preventScrollReset: true });
  return { room, kind, setRoom: (r: Room) => update({ room: r, kind }), setKind: (k: Kind | null) => update({ room, kind: k }), search: params.toString() };
}

export const itemName = (item: Pick<StockItem, "name" | "brand">) =>
  item.brand && !item.name.toLowerCase().includes(item.brand.toLowerCase()) ? `${item.name} ${item.brand}` : item.name;

const SOON_MS = 30 * 86_400_000;
export function expiryState(item: StockItem): "expired" | "soon" | null {
  if (!item.expiresAt || item.quantity === 0) return null;
  if (isExpired(item.expiresAt)) return "expired";
  return item.expiresAt.getTime() - Date.now() < SOON_MS ? "soon" : null;
}
