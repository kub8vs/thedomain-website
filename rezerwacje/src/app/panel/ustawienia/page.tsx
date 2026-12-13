import { BusinessEditor, HoursEditor, ResourcesEditor, ServicesEditor } from "@/components/Editors";
import { Closures } from "@/components/Closures";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Hours } from "@/lib/templates";
import { today } from "@/lib/time";

export default async function Page() {
  const u = await requireUser();
  const b = u.business;
  const [services, resources, closures] = await Promise.all([
    prisma.service.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" } }),
    prisma.resource.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" } }),
    prisma.closure.findMany({ where: { businessId: b.id, date: { gte: today(b.timezone) } }, orderBy: { date: "asc" } }),
  ]);
  const appHost = new URL(process.env.APP_URL || "http://localhost:3200").host;
  return (
    <div style={{ maxWidth: 760 }}>
      <h1 style={{ fontSize: 48 }}>Ustawienia</h1>
      <p className="mute">Każda sekcja zapisuje się osobno. Zmiany widać od razu na stronie rezerwacji.</p>
      <section className="sec"><h2>Usługi i ceny</h2><ServicesEditor initial={services.map(({ id, name, durationMin, price, description }) => ({ id, name, durationMin, price, description }))} /></section>
      <section className="sec"><h2>Godziny otwarcia</h2><HoursEditor initial={b.hours as Hours} step={b.slotStepMin} buffer={b.bufferMin} /></section>
      <section className="sec"><h2>Dni wolne i urlopy</h2><p className="mute">Zamknij konkretny dzień: klienci nie zarezerwują, istniejące rezerwacje zostają.</p><Closures initial={closures.map((c) => ({ date: c.date, note: c.note }))} /></section>
      <section className="sec"><h2>{b.resourceLabel}: ile naraz</h2><ResourcesEditor initial={resources.map(({ id, name }) => ({ id, name }))} label={b.resourceLabel} /></section>
      <section className="sec"><h2>Firma i zasady</h2><BusinessEditor appHost={appHost} initial={{ name: b.name, slug: b.slug, phone: b.phone, address: b.address, welcome: b.welcome, accent: b.accent, minLeadMin: b.minLeadMin, maxDaysAhead: b.maxDaysAhead, cancelHours: b.cancelHours }} /></section>
    </div>
  );
}
