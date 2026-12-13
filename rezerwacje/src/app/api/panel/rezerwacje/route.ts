import { z } from "zod";
import { createBooking } from "@/lib/bookings";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/http";
import { owner } from "@/lib/panelApi";
import { validStart } from "@/lib/slots";

const Schema = z.object({
  serviceId: z.string(),
  start: z.string().datetime(),
  resourceId: z.string().nullish(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().or(z.literal("")).nullish(),
  note: z.string().max(500).nullish(),
});

/** Rezerwacja dodana ręcznie (np. klient zadzwonił). Bez limitu wyprzedzenia. */
export function POST(req: Request) {
  return handle(async () => {
    const u = await owner();
    const d = await body(req, Schema);
    const b = u.business;
    const service = await prisma.service.findFirst({ where: { id: d.serviceId, businessId: b.id } });
    if (!service) return fail("Nie ma takiej usługi");
    const start = new Date(d.start);
    if (!validStart(b, service, start, new Date(), true)) return fail("Ta godzina jest poza godzinami otwarcia.");
    const booking = await createBooking({ ...d, start, businessId: b.id, source: "PANEL" });
    return ok({ code: booking.code });
  });
}
