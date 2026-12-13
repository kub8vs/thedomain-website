import bcrypt from "bcryptjs";
import { z } from "zod";
import { setSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { body, fail, handle, limited, ok } from "@/lib/http";

const Schema = z.object({ email: z.string().trim().toLowerCase().email(), haslo: z.string().min(1) });

export function POST(req: Request) {
  return handle(async () => {
    if (limited(req, "login", 10)) return fail("Za dużo prób. Odczekaj minutę.", 429);
    const d = await body(req, Schema);
    const user = await prisma.user.findUnique({ where: { email: d.email } });
    if (!user || !(await bcrypt.compare(d.haslo, user.passwordHash))) return fail("Zły e-mail albo hasło.", 401);
    setSession(user.id);
    return ok();
  });
}
