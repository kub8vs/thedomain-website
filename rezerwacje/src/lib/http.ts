import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";

export const ok = (data: unknown = { ok: true }, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function body<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  const raw = await req.json().catch(() => ({}));
  return schema.parse(raw);
}

export function handle(fn: () => Promise<Response>) {
  return fn().catch((e) => {
    if (e?.status === 401) return fail("Zaloguj się ponownie.", 401);
    if (e instanceof ZodError) return fail("Sprawdź pola formularza: " + e.issues.map((i) => i.path.join(".")).join(", "));
    if (e?.expose) return fail(e.message, 409);
    console.error(e);
    return fail("Coś poszło nie tak. Spróbuj jeszcze raz.", 500);
  });
}

// Prosty limit zapytań na instancję (wystarczy na boty klikające formularz).
const hits = new Map<string, number[]>();
export function limited(req: Request, key: string, max = 20, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  const k = `${key}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(k, arr);
  return arr.length > max;
}

export function slugify(s: string) {
  const map: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  return s.toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => map[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "firma";
}
