import { notFound } from "next/navigation";
import { CancelButton } from "@/components/CancelButton";
import { prisma } from "@/lib/db";
import { fmtLong, MIN, zl } from "@/lib/time";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { CONFIRMED: "Aktywna", CANCELLED: "Odwołana", COMPLETED: "Zakończona", NO_SHOW: "Nieobecność" };

export default async function Page({ params, searchParams }: { params: { slug: string; code: string }; searchParams: { t?: string } }) {
  const b = await prisma.booking.findFirst({ where: { code: params.code, token: searchParams.t ?? "-", business: { slug: params.slug } }, include: { business: true, service: true, resource: true } });
  if (!b) notFound();
  const tz = b.business.timezone;
  const canCancel = b.status === "CONFIRMED" && b.start.getTime() - Date.now() >= b.business.cancelHours * 60 * MIN;
  return (
    <main className="bf" style={{ ["--accent" as string]: b.business.accent }}>
      <p className="eyebrow">Twoja rezerwacja · {b.business.name}</p>
      <h1 style={{ fontSize: 40, margin: "8px 0 24px" }}>{b.status === "CANCELLED" ? <em>Odwołana.</em> : <>Do zobaczenia, <em>{b.name.split(" ")[0]}</em>.</>}</h1>
      <div className="rows">
        <div className="row"><span className="grow mute">Kiedy</span><strong>{fmtLong(b.start, tz)}</strong></div>
        <div className="row"><span className="grow mute">Usługa</span><strong>{b.service.name}</strong></div>
        <div className="row"><span className="grow mute">{b.business.resourceLabel}</span><strong>{b.resource.name}</strong></div>
        <div className="row"><span className="grow mute">Cena</span><strong>{b.price ? zl(b.price) : "bezpłatnie"}</strong></div>
        {b.business.address && <div className="row"><span className="grow mute">Adres</span><strong>{b.business.address}</strong></div>}
        <div className="row"><span className="grow mute">Status</span><strong>{LABEL[b.status] ?? b.status}</strong></div>
      </div>
      <div className="stack" style={{ marginTop: 28 }}>
        {canCancel && <CancelButton slug={b.business.slug} code={b.code} token={b.token} />}
        {b.status === "CONFIRMED" && !canCancel && b.start > new Date() && (
          <p className="mute">Na odwołanie online jest już za późno ({b.business.cancelHours} h przed wizytą). {b.business.phone ? `Zadzwoń: ${b.business.phone}` : ""}</p>
        )}
        <a className="btn ghost wide" href={`/r/${b.business.slug}`}>Zarezerwuj kolejny termin</a>
      </div>
    </main>
  );
}
