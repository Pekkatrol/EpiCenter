import { useQuery } from "@tanstack/react-query";
import { api, unwrap, type ItemOf } from "@/lib/api";

export const loadStock = (archived = false) => unwrap(api.stock.get({ query: { archived } }));
export type StockItem = ItemOf<typeof loadStock>;
export const useStock = (archived = false) => useQuery({ queryKey: ["stock", archived], queryFn: () => loadStock(archived) });
