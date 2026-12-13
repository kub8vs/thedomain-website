import type { Business, Resource, Service } from "@prisma/client";
import { prisma } from "./db";
import type { Hours } from "./templates";
import { addDays, at, dowOf, MIN, today, zoned } from "./time";

export const ACTIVE = ["CONFIRMED", "COMPLETED", "NO_SHOW"];

export function dayWindow(b: Business, dateStr: string) {
  const h = (b.hours as Hours)[dowOf(dateStr)];
  if (!h) return null;
  return { open: at(dateStr, h.open, b.timezone), close: at(dateStr, h.close, b.timezone) };
}

/** Dni do wyboru w kalendarzu klienta (z informacją, czy w ogóle otwarte). */
export async function bookableDays(b: Business, count = 21) {
  const start = today(b.timezone);
  const closures = new Set((await prisma.closure.findMany({ where: { businessId: b.id }, select: { date: true } })).map((c) => c.date));
  const out: { date: string; open: boolean }[] = [];
  for (let i = 0; i < Math.min(count, b.maxDaysAhead + 1); i++) {
    const date = addDays(start, i);
    out.push({ date, open: !!dayWindow(b, date) && !closures.has(date) });
  }
  return out;
}

export type Slot = { start: string; time: string; free: string[] };

export async function daySlots(b: Business, resources: Resource[], service: Service, dateStr: string, now = new Date()): Promise<Slot[]> {
  const win = dayWindow(b, dateStr);
  if (!win) return [];
  const first = today(b.timezone);
  if (dateStr < first || dateStr > addDays(first, b.maxDaysAhead)) return [];
  if (await prisma.closure.findFirst({ where: { businessId: b.id, date: dateStr } })) return [];
  const ids = resources.filter((r) => r.active).map((r) => r.id);
  if (!ids.length) return [];

  const existing = await prisma.booking.findMany({
    where: { resourceId: { in: ids }, status: { in: ACTIVE }, start: { lt: win.close }, blockEnd: { gt: win.open } },
    select: { resourceId: true, start: true, blockEnd: true },
  });

  const dur = service.durationMin * MIN;
  const pad = b.bufferMin * MIN;
  const earliest = now.getTime() + b.minLeadMin * MIN;
  const out: Slot[] = [];
  for (let t = win.open.getTime(); t + dur <= win.close.getTime(); t += b.slotStepMin * MIN) {
    if (t < earliest) continue;
    const s = t;
    const e = t + dur + pad;
    const free = ids.filter((rid) => !existing.some((x) => x.resourceId === rid && x.start.getTime() < e && x.blockEnd.getTime() > s));
    if (free.length) out.push({ start: new Date(t).toISOString(), time: zoned(new Date(t), b.timezone).timeStr, free });
  }
  return out;
}

/** Czy start jest poprawny: w godzinach, w siatce, z wyprzedzeniem, w zakresie dni. */
export function validStart(b: Business, service: Service, start: Date, now = new Date(), ignoreLead = false) {
  const { dateStr } = zoned(start, b.timezone);
  const win = dayWindow(b, dateStr);
  if (!win) return false;
  if (start < win.open || start.getTime() + service.durationMin * MIN > win.close.getTime()) return false;
  if ((start.getTime() - win.open.getTime()) % (b.slotStepMin * MIN) !== 0) return false;
  if (ignoreLead) return true;
  if (start.getTime() < now.getTime() + b.minLeadMin * MIN) return false;
  return dateStr <= addDays(today(b.timezone), b.maxDaysAhead);
}
