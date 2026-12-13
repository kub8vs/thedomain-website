import { handle, ok } from "@/lib/http";
import { owner } from "@/lib/panelApi";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => {
    const u = await owner();
    return ok({ connectedHost: u.business.connectedHost, connectedAt: u.business.connectedAt });
  });
}
