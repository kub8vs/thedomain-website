import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok, slugify } from "@/lib/http";
import { owner } from "@/lib/panelApi";

const Time = z.string().regex(/^([01]\d|2[0-4]):[0-5]\d$/);
const Schema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(40),
  phone: z.string().trim().max(30).nullish(),
  address: z.string().trim().max(160).nullish(),
  welcome: z.string().trim().max(300).nullish(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  resourceLabel: z.string().trim().min(2).max(30),
  hours: z.array(z.object({ open: Time, close: Time }).nullable()).length(7),
  slotStepMin: z.number().int().refine((n) => [5, 10, 15, 20, 30, 60].includes(n)),
  bufferMin: z.number().int().min(0).max(120),
  minLeadMin: z.number().int().min(0).max(10080),
  maxDaysAhead: z.number().int().min(1).max(365),
  cancelHours: z.number().int().min(0).max(168),
  setupDone: z.boolean().optional(),
}).partial();

export function PUT(req: Request) {
  return handle(async () => {
    const u = await owner();
    const d = await body(req, Schema);
    if (d.hours?.some((h) => h && h.open >= h.close)) return fail("Godzina zamknięcia musi być po otwarciu.");
    if (d.slug) {
      d.slug = slugify(d.slug);
      const taken = await prisma.business.findFirst({ where: { slug: d.slug, id: { not: u.businessId } } });
      if (taken) return fail("Ten adres jest zajęty. Wybierz inny.", 409);
    }
    const b = await prisma.business.update({ where: { id: u.businessId }, data: d });
    return ok({ ok: true, slug: b.slug });
  });
}
