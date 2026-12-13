import { prisma } from "@/lib/db";
import { notifyReminder } from "@/lib/notify";
import { ok, fail } from "@/lib/http";

export const dynamic = "force-dynamic";

// Co godzinę: SMS-y z przypomnieniem dla wizyt za 20–26 h (każda dostaje jeden).
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return fail("401", 401);
  const now = Date.now();
  const due = await prisma.booking.findMany({
    where: { status: "CONFIRMED", remindedAt: null, start: { gte: new Date(now + 20 * 3600e3), lt: new Date(now + 26 * 3600e3) } },
    include: { business: true, service: true, resource: true },
    take: 200,
  });
  for (const b of due) {
    await notifyReminder(b).catch(() => {});
    await prisma.booking.update({ where: { id: b.id }, data: { remindedAt: new Date() } });
  }
  return ok({ sent: due.length });
}
