import { hasPermission, type Permission } from "@epicenter/backend/permissions";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError, unwrap } from "@/lib/api";

export function useAuth() {
  const { data, isPending, error } = useQuery({
    queryKey: ["auth", "me"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      try {
        return await unwrap(api.auth.me.get());
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
  });
  const user = data ?? null;
  return { user, isPending, error, can: (permission: Permission) => !!user && hasPermission(user.role, permission) };
}
