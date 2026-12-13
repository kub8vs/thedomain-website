import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/http";
import { owner } from "@/lib/panelApi";

const Schema = z.array(z.object({ id: z.string().optional(), name: z.string().trim().min(1).max(60) })).max(50);

export function PUT(req: Request) {
  return handle(async () => {
    const u = await owner();
    const list = await body(req, Schema);
    if (!list.length) return fail("Potrzebne jest przynajmniej jedno stanowisko.");
    const existing = await prisma.resource.findMany({ where: { businessId: u.businessId } });
    await prisma.$transaction([
      ...existing.filter((e) => !list.some((s) => s.id === e.id)).map((e) => prisma.resource.update({ where: { id: e.id }, data: { active: false } })),
      ...list.map((s, sort) =>
        s.id && existing.some((e) => e.id === s.id)
          ? prisma.resource.update({ where: { id: s.id }, data: { name: s.name, sort, active: true } })
          : prisma.resource.create({ data: { businessId: u.businessId, name: s.name, sort } }),
      ),
    ]);
    return ok();
  });
}
