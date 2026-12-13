import { prisma } from "@/lib/db";

// Widget na stronie klienta melduje się tutaj. Dzięki temu panel pokazuje „Połączono z twojastrona.pl”.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const raw = await req.text().catch(() => "");
  let host = "";
  try {
    host = String(JSON.parse(raw).host ?? "").toLowerCase().slice(0, 120);
  } catch {}
  const appHost = new URL(process.env.APP_URL || req.url).host;
  if (host && /^[a-z0-9.:-]+$/.test(host) && host !== appHost && !host.startsWith("localhost")) {
    await prisma.business.updateMany({ where: { slug: params.slug }, data: { connectedHost: host, connectedAt: new Date() } }).catch(() => {});
  }
  return new Response(null, { status: 204, headers: cors });
}
