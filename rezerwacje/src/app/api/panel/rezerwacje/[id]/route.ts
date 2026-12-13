import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/http";
import { notifyCancelled } from "@/lib/notify";
import { owner } from "@/lib/panelApi";

const Schema = z.object({ status: z.enum(["CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]) });

export function PATCH(req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const u = await owner();
    const { status } = await body(req, Schema);
    const b = await prisma.booking.findFirst({ where: { id: params.id, businessId: u.businessId } });
    if (!b) return fail("Nie ma takiej rezerwacji", 404);
    const updated = await prisma.booking.update({
      where: { id: b.id },
      data: { status, cancelledAt: status === "CANCELLED" ? new Date() : null },
      include: { business: true, service: true, resource: true },
    });
    if (status === "CANCELLED" && b.status !== "CANCELLED") await notifyCancelled(updated, true).catch(() => {});
    return ok();
  });
}
