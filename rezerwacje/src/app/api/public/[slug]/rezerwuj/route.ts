import { z } from "zod";
import { createBooking } from "@/lib/bookings";
import { prisma } from "@/lib/db";
import { body, fail, handle, limited, ok } from "@/lib/http";
import { validStart } from "@/lib/slots";
import { zoned } from "@/lib/time";

const Schema = z.object({
  serviceId: z.string(),
  start: z.string().datetime(),
  resourceId: z.string().nullish(),
  name: z.string().trim().min(2, "Imię").max(80),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,16}$/),
  email: z.string().trim().email().max(120).or(z.literal("")).nullish(),
  note: z.string().max(500).nullish(),
  www: z.string().optional(), // pułapka na boty: człowiek tego pola nie widzi
});

export function POST(req: Request, { params }: { params: { slug: string } }) {
  return handle(async () => {
    if (limited(req, "book", 8)) return fail("Za dużo prób. Odczekaj minutę.", 429);
    const d = await body(req, Schema);
    if (d.www) return ok({ ok: true });
    const b = await prisma.business.findUnique({ where: { slug: params.slug } });
    if (!b) return fail("Nie ma takiej firmy", 404);
    const service = await prisma.service.findFirst({ where: { id: d.serviceId, businessId: b.id, active: true } });
    if (!service) return fail("Ta usługa nie jest już dostępna.");
    const start = new Date(d.start);
    if (!validStart(b, service, start)) return fail("Ten termin nie jest już dostępny. Wybierz inny.", 409);
    const closed = await prisma.closure.findFirst({ where: { businessId: b.id, date: zoned(start, b.timezone).dateStr } });
    if (closed) return fail("Tego dnia jest zamknięte.", 409);
    const booking = await createBooking({ businessId: b.id, serviceId: service.id, start, resourceId: d.resourceId, name: d.name, phone: d.phone, email: d.email, note: d.note, source: "ONLINE" });
    return ok({ code: booking.code, token: booking.token });
  });
}
