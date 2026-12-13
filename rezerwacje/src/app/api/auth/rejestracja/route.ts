import bcrypt from "bcryptjs";
import { z } from "zod";
import { setSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { body, fail, handle, limited, ok, slugify } from "@/lib/http";
import { template } from "@/lib/templates";

const Schema = z.object({
  firma: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  haslo: z.string().min(8).max(100),
  branza: z.string().optional(),
});

export function POST(req: Request) {
  return handle(async () => {
    if (limited(req, "signup", 5)) return fail("Za dużo prób. Odczekaj minutę.", 429);
    const d = await body(req, Schema);
    if (await prisma.user.findUnique({ where: { email: d.email } })) return fail("To konto już istnieje. Zaloguj się.", 409);
    const t = template(d.branza ?? "inne");
    let slug = slugify(d.firma);
    for (let i = 2; await prisma.business.findUnique({ where: { slug } }); i++) slug = `${slugify(d.firma)}-${i}`;
    const business = await prisma.business.create({
      data: {
        slug, name: d.firma, email: d.email, industry: t.id, hours: t.hours, slotStepMin: t.slotStepMin, bufferMin: t.bufferMin,
        resourceLabel: t.resourceLabel,
        resources: { create: t.resources.map((name, sort) => ({ name, sort })) },
        services: { create: t.services.map((s, sort) => ({ ...s, sort })) },
        users: { create: { email: d.email, passwordHash: await bcrypt.hash(d.haslo, 10), role: "OWNER" } },
      },
      include: { users: true },
    });
    setSession(business.users[0].id);
    return ok({ ok: true, slug });
  });
}
