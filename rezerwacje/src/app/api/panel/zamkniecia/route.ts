import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, handle, ok } from "@/lib/http";
import { owner } from "@/lib/panelApi";

const Schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), closed: z.boolean(), note: z.string().max(100).nullish() });

export function POST(req: Request) {
  return handle(async () => {
    const u = await owner();
    const d = await body(req, Schema);
    if (d.closed) await prisma.closure.upsert({ where: { businessId_date: { businessId: u.businessId, date: d.date } }, create: { businessId: u.businessId, date: d.date, note: d.note }, update: { note: d.note } });
    else await prisma.closure.deleteMany({ where: { businessId: u.businessId, date: d.date } });
    return ok();
  });
}
