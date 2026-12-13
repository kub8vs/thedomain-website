import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <div>
      <header className="ph">
        <div className="wrap ph-in">
          <Logo href="/panel" sub={u.business.name} />
          <nav className="ph-nav">
            <Link href="/panel">Dziś</Link>
            <Link href="/panel/rezerwacje">Rezerwacje</Link>
            <Link href="/panel/ustawienia">Ustawienia</Link>
            <Link href="/panel/podlacz">Podłącz do strony</Link>
            <a href={`/r/${u.business.slug}`} target="_blank" rel="noreferrer">Twoja strona rezerwacji ↗</a>
            <form action="/api/auth/wyloguj" method="post"><button className="link mute">Wyloguj</button></form>
          </nav>
        </div>
      </header>
      <main className="wrap" style={{ padding: "36px 24px 96px" }}>{children}</main>
    </div>
  );
}
