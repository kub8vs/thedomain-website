import Link from "next/link";
import { AddBooking } from "@/components/AddBooking";
import { BookingActions } from "@/components/BookingActions";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayBookings, stats } from "@/lib/panelData";
import { addDays, fmtDay, fmtTime, today, zl } from "@/lib/time";

const STATUS: Record<string, string> = { CONFIRMED: "", CANCELLED: "odwołana", COMPLETED: "przyszedł ✓", NO_SHOW: "nie przyszedł" };

export default async function Page({ searchParams }: { searchParams: { dzien?: string } }) {
  const u = await requireUser();
  const b = u.business;
  const tz = b.timezone;
  const t = today(tz);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.dzien ?? "") ? searchParams.dzien! : t;
  const [list, s, services, resources] = await Promise.all([
    dayBookings(b.id, tz, day),
    stats(b.id, tz),
    prisma.service.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" }, select: { id: true, name: true } }),
    prisma.resource.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" }, select: { id: true, name: true } }),
  ]);
  const dayDate = new Date(day + "T12:00:00Z");
  const now = new Date();

  return (
    <>
      {!b.setupDone ? (
        <div className="band"><div><strong style={{ fontSize: 20 }}>Dokończ ustawienia: 4 krótkie kroki.</strong><p>Godziny, usługi, stanowiska, dane firmy. Około 3 minut.</p></div><Link className="btn" href="/panel/start">Ustaw teraz →</Link></div>
      ) : !b.connectedHost ? (
        <div className="band"><div><strong style={{ fontSize: 20 }}>Ostatni krok: podłącz rezerwacje do swojej strony.</strong><p>Jedna linijka do wklejenia. Pokażemy dokładnie gdzie.</p></div><Link className="btn" href="/panel/podlacz">Podłącz →</Link></div>
      ) : null}

      <p className="eyebrow">{day === t ? "Dziś" : "Dzień"}</p>
      <h1 style={{ fontSize: "clamp(36px,6vw,56px)", textTransform: "capitalize" }}>{fmtDay(dayDate, "UTC")}</h1>

      <div className="stats">
        <div><b>{s.todayN}</b><span>wizyt dziś</span></div>
        <div><b>{s.weekN}</b><span>wizyt w tym tygodniu</span></div>
        <div><b>{zl(s.weekValue)}</b><span>wartość tygodnia</span></div>
        <div><b>{s.online30}</b><span>rezerwacji online (30 dni)</span></div>
      </div>

      <div className="daynav" style={{ marginBottom: 20 }}>
        <Link className="btn ghost small" href={`/panel?dzien=${addDays(day, -1)}`}>← Poprzedni</Link>
        {day !== t && <Link className="btn ghost small" href="/panel">Dziś</Link>}
        <Link className="btn ghost small" href={`/panel?dzien=${addDays(day, 1)}`}>Następny →</Link>
      </div>

      {list.length === 0 ? (
        <p className="mute" style={{ padding: "28px 0", borderTop: "1px solid var(--ink)" }}>Brak rezerwacji tego dnia.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="t">
            <thead><tr><th>Godzina</th><th>Klient</th><th>Usługa</th><th>{b.resourceLabel}</th><th></th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id} className={`st-${x.status}`}>
                  <td><strong style={{ fontSize: 18 }}>{fmtTime(x.start, tz)}</strong><div className="mute" style={{ fontSize: 13 }}>do {fmtTime(x.end, tz)}</div></td>
                  <td><strong>{x.name}</strong><div><a href={`tel:${x.phone.replace(/\s/g, "")}`}>{x.phone}</a></div>{x.note && <div className="mute" style={{ fontSize: 13 }}>„{x.note}”</div>}</td>
                  <td>{x.service.name}<div className="mute" style={{ fontSize: 13 }}>{x.price ? zl(x.price) : "bezpłatnie"} · {x.source === "ONLINE" ? "online" : "dodana w panelu"}</div></td>
                  <td>{x.resource.name}</td>
                  <td style={{ textAlign: "right" }}>{STATUS[x.status] && <div className="mute" style={{ fontSize: 13, marginBottom: 6 }}>{STATUS[x.status]}</div>}<BookingActions id={x.id} status={x.status} past={x.start < now} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="sec">
        <AddBooking slug={b.slug} services={services} resources={resources} date={day} label={b.resourceLabel} />
      </div>
    </>
  );
}
