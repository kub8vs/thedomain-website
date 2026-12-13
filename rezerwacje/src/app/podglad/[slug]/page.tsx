import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

// Przykładowa „cudza” strona z wklejonym widgetem: pokazuje właścicielowi, jak to wygląda u niego.
export default async function Page({ params }: { params: { slug: string } }) {
  const b = await prisma.business.findUnique({ where: { slug: params.slug } });
  if (!b) notFound();
  return (
    <main style={{ minHeight: "100vh", background: "#f3f1ec" }}>
      <div style={{ padding: "10px 20px", background: "#111", color: "#fff", fontSize: 13 }}>Podgląd: tak wygląda dowolna strona z wklejonym kodem rezerwacji. Kliknij przycisk w prawym dolnym rogu.</div>
      <div className="wrap" style={{ padding: "80px 24px" }}>
        <p className="eyebrow">Przykładowa strona</p>
        <h1 style={{ fontSize: "clamp(48px,9vw,110px)", maxWidth: 900 }}>{b.name}</h1>
        <p style={{ maxWidth: 520, fontSize: 18, marginTop: 24 }}>Tu jest Twoja normalna strona. Kod dodał tylko przycisk w rogu i okno rezerwacji. Twój własny przycisk też może je otwierać:</p>
        <a href="#rezerwuj" className="btn" style={{ marginTop: 12 }}>Mój przycisk „Umów się”</a>
      </div>
      <script src="/widget.js" data-firma={b.slug} async />
    </main>
  );
}
