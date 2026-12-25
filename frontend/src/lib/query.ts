import { toast } from "@heroui/react";
import { QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
});

/**
 * Écriture + notification + rafraîchissement. Tout le cache est invalidé exprès : un prêt
 * touche le stock, le tableau de bord et l'événement, et seules les requêtes affichées
 * à l'écran sont réellement relancées.
 */
export function useAction<Input, Output>(action: (input: Input) => Promise<Output>, success?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      if (success) toast.success(success);
      await client.invalidateQueries();
    },
    onError: (error) => toast.danger(error.message),
  });
}
