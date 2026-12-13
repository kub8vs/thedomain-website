import { Prisma } from "@prisma/client";
import { newCode, newToken } from "./auth";
import { prisma } from "./db";
import { notifyNewBooking } from "./notify";
import { ACTIVE } from "./slots";
import { MIN } from "./time";

export class BookingError extends Error {
  readonly expose = true;
}

/** Tworzy rezerwację na pierwszym wolnym stanowisku (albo wskazanym). Bazowy constraint wyklucza wyścig dwóch klientów. */
export async function createBooking(input: {
  businessId: string; serviceId: string; start: Date; resourceId?: string | null;
  name: string; phone: string; email?: string | null; note?: string | null; source: "ONLINE" | "PANEL";
}) {
  const business = await prisma.business.findUniqueOrThrow({ where: { id: input.businessId } });
  const service = await prisma.service.findFirst({ where: { id: input.serviceId, businessId: business.id, active: true } });
  if (!service) throw new BookingError("Ta usługa nie jest już dostępna.");
  const end = new Date(input.start.getTime() + service.durationMin * MIN);
  const blockEnd = new Date(end.getTime() + business.bufferMin * MIN);

  const resources = await prisma.resource.findMany({ where: { businessId: business.id, active: true }, orderBy: { sort: "asc" } });
  let candidates = input.resourceId ? resources.filter((r) => r.id === input.resourceId) : resources;
  if (!candidates.length) throw new BookingError("Brak wolnego stanowiska.");
  // najmniej obłożone tego dnia idzie pierwsze, żeby rozkładać ruch
  if (!input.resourceId && candidates.length > 1) {
    const dayStart = new Date(input.start.getTime() - 12 * 60 * MIN);
    const dayEnd = new Date(input.start.getTime() + 12 * 60 * MIN);
    const load = await prisma.booking.groupBy({ by: ["resourceId"], where: { businessId: business.id, status: { in: ACTIVE }, start: { gte: dayStart, lt: dayEnd } }, _count: true });
    const n = (id: string) => load.find((l) => l.resourceId === id)?._count ?? 0;
    candidates = [...candidates].sort((a, b) => n(a.id) - n(b.id));
  }

  for (const r of candidates) {
    try {
      const booking = await prisma.booking.create({
        data: {
          code: newCode(), token: newToken(), businessId: business.id, serviceId: service.id, resourceId: r.id,
          start: input.start, end, blockEnd, name: input.name.trim(), phone: input.phone.trim(),
          email: input.email?.trim() || null, note: input.note?.trim() || null, price: service.price, source: input.source,
        },
        include: { business: true, service: true, resource: true },
      });
      await notifyNewBooking(booking).catch(() => {});
      return booking;
    } catch (e) {
      if (isOverlap(e)) continue;
      throw e;
    }
  }
  throw new BookingError("Ktoś właśnie zajął ten termin. Wybierz inną godzinę.");
}

function isOverlap(e: unknown) {
  const s = String((e as { message?: string })?.message ?? e);
  return (e instanceof Prisma.PrismaClientKnownRequestError || e instanceof Prisma.PrismaClientUnknownRequestError) && (s.includes("booking_no_overlap") || s.includes("23P01"));
}
