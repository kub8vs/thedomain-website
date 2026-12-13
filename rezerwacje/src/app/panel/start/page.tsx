import { Wizard } from "@/components/Wizard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Hours } from "@/lib/templates";

export default async function Page() {
  const u = await requireUser();
  const b = u.business;
  const [services, resources] = await Promise.all([
    prisma.service.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" } }),
    prisma.resource.findMany({ where: { businessId: b.id, active: true }, orderBy: { sort: "asc" } }),
  ]);
  const appHost = new URL(process.env.APP_URL || "http://localhost:3200").host;
  return (
    <div style={{ maxWidth: 760 }}>
      <Wizard
        hours={b.hours as Hours} step={b.slotStepMin} buffer={b.bufferMin}
        services={services.map(({ id, name, durationMin, price, description }) => ({ id, name, durationMin, price, description }))}
        resources={resources.map(({ id, name }) => ({ id, name }))} resourceLabel={b.resourceLabel}
        biz={{ name: b.name, slug: b.slug, phone: b.phone, address: b.address, welcome: b.welcome, accent: b.accent, minLeadMin: b.minLeadMin, maxDaysAhead: b.maxDaysAhead, cancelHours: b.cancelHours }}
        appHost={appHost}
      />
    </div>
  );
}
