import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/http";
import { notifyCancelled } from "@/lib/notify";
import { MIN } from "@/lib/time";

const Schema = z.object({ code: z.string(), token: z.string() });

export function POST(req: Request, { params }: { params: { slug: string } }) {
  return handle(async () => {
    const d = await body(req, Schema);
    const b = await prisma.booking.findFirst({ where: { code: d.code, token: d.token, business: { slug: params.slug } }, include: { business: true, service: true, resource: true } });
    if (!b) return fail("Nie znaleziono rezerwacji", 404);
    if (b.status !== "CONFIRMED") return fail("Ta rezerwacja jest już nieaktywna.");
    if (b.start.getTime() - Date.now() < b.business.cancelHours * 60 * MIN) return fail(`Odwołać online można najpóźniej ${b.business.cancelHours} h przed wizytą. Zadzwoń do nas.`);
    const updated = await prisma.booking.update({ where: { id: b.id }, data: { status: "CANCELLED", cancelledAt: new Date() }, include: { business: true, service: true, resource: true } });
    await notifyCancelled(updated, false).catch(() => {});
    return ok();
  });
}
