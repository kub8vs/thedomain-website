import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/BookingFlow";
import { prisma } from "@/lib/db";
import { bookableDays } from "@/lib/slots";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  return prisma.business.findUnique({
    where: { slug },
    include: { services: { where: { active: true }, orderBy: { sort: "asc" } }, resources: { where: { active: true }, orderBy: { sort: "asc" } } },
  });
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const b = await load(params.slug);
  return { title: b ? `Rezerwacja online · ${b.name}` : "Rezerwacja" };
}

export default async function Page({ params, searchParams }: { params: { slug: string }; searchParams: { embed?: string } }) {
  const b = await load(params.slug);
  if (!b) notFound();
  const days = await bookableDays(b, Math.min(b.maxDaysAhead + 1, 28));
  return (
    <main>
      <BookingFlow
        embed={searchParams.embed === "1"}
        biz={{ slug: b.slug, name: b.name, address: b.address, phone: b.phone, welcome: b.welcome, accent: b.accent, resourceLabel: b.resourceLabel, timezone: b.timezone, cancelHours: b.cancelHours }}
        services={b.services.map(({ id, name, description, durationMin, price }) => ({ id, name, description, durationMin, price }))}
        resources={b.resources.map(({ id, name }) => ({ id, name }))}
        days={days}
      />
    </main>
  );
}
