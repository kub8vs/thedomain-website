import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/http";
import { owner } from "@/lib/panelApi";

const Schema = z.array(z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(200).nullish(),
  durationMin: z.number().int().min(5).max(720),
  price: z.number().int().min(0).max(10_000_000),
})).max(50);

/** Zapisuje całą listę usług naraz. Usunięte z listy znikają ze strony (dezaktywacja, historia zostaje). */
export function PUT(req: Request) {
  return handle(async () => {
    const u = await owner();
    const list = await body(req, Schema);
    if (!list.length) return fail("Dodaj przynajmniej jedną usługę.");
    const existing = await prisma.service.findMany({ where: { businessId: u.businessId } });
    await prisma.$transaction([
      ...existing.filter((e) => !list.some((s) => s.id === e.id)).map((e) => prisma.service.update({ where: { id: e.id }, data: { active: false } })),
      ...list.map((s, sort) =>
        s.id && existing.some((e) => e.id === s.id)
          ? prisma.service.update({ where: { id: s.id }, data: { name: s.name, description: s.description, durationMin: s.durationMin, price: s.price, sort, active: true } })
          : prisma.service.create({ data: { businessId: u.businessId, name: s.name, description: s.description, durationMin: s.durationMin, price: s.price, sort } }),
      ),
    ]);
    return ok();
  });
}
