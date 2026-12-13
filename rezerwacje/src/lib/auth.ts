import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";

const COOKIE = "dr_sesja";
const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("Brak AUTH_SECRET");
  return s;
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function sessionValue(userId: string, days = 30) {
  const v = `${userId}.${Date.now() + days * 864e5}`;
  return `${v}.${sign(v)}`;
}

export function setSession(userId: string) {
  cookies().set(COOKIE, sessionValue(userId), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86400,
  });
}

export function clearSession() {
  cookies().delete(COOKIE);
}

function readUserId(): string | null {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const v = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const ok = sign(v);
  if (sig.length !== ok.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(ok))) return null;
  const [id, exp] = v.split(".");
  if (+exp < Date.now()) return null;
  return id;
}

export async function currentUser() {
  const id = readUserId();
  if (!id) return null;
  return prisma.user.findUnique({ where: { id }, include: { business: true } });
}

/** Dla stron panelu: zalogowany albo przekierowanie na logowanie. */
export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/logowanie");
  return u;
}

export const newToken = (n = 18) => randomBytes(n).toString("base64url");

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newCode() {
  const b = randomBytes(6);
  return Array.from(b, (x) => ALPHA[x % ALPHA.length]).join("");
}
