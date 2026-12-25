import { env } from "#config/env";

type IpServer = { requestIP(request: Request): { address: string } | null } | null;

export function clientIp(request: Request, server: IpServer): string {
  const forwarded = env.trustProxy ? request.headers.get("x-real-ip") : null;
  return forwarded ?? server?.requestIP(request)?.address ?? "unknown";
}
