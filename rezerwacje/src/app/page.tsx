import Link from "next/link";
import { Logo } from "@/components/Logo";

const FEATURES: [string, string][] = [
  ["Jedna linijka kodu", "Działa na WordPressie, Wixie, Shopify, Webflow i każdej stronie od programisty. Bez strony? Dajesz link w bio i kod QR."],
  ["Kreator w 3 minuty", "Wybierasz branżę, a usługi, ceny i godziny ustawiają się same. Zmieniasz jednym kliknięciem."],
  ["Zero podwójnych rezerwacji", "Termin blokuje sama baza danych. Dwóch klientów nie złapie tej samej godziny, nawet w tej samej sekundzie."],
  ["SMS i e-mail same", "Potwierdzenie od razu, przypomnienie dzień wcześniej, odwołanie jednym kliknięciem. Mniej nieobecności."],
  ["Panel na telefonie", "Dziś, rezerwacje, „przyszedł / nie przyszedł”, dni wolne, rezerwacja z telefonu w 10 sekund."],
  ["Kilka osób naraz", "Fryzjerzy, stanowiska, pokoje, symulatory. Klient wybiera konkretną osobę albo „bez znaczenia”."],
];

const FAQ: [string, string][] = [
  ["Muszę umieć programować?", "Nie. Kopiujesz jeden kod i wklejasz go w miejsce, które pokazujemy krok po kroku dla Twojej platformy. Panel sam pokaże „Połączono”, gdy wszystko działa."],
  ["A jeśli nie mam strony?", "Dostajesz własną stronę rezerwacji z linkiem i kodem QR. Wklejasz link w bio na Instagramie, w Google i na Facebooku."],
  ["Czy klient płaci online?", "Na start klient płaci na miejscu. Płatności online (BLIK, karty) przez Tpay włączamy na życzenie. Ten sam system obsługuje 2Real Simracing w Warszawie."],
  ["Ile to kosztuje?", "Okres próbny jest darmowy. Potem stały miesięczny abonament bez prowizji od rezerwacji. Szczegóły dostaniesz przy rozmowie."],
  ["Kto za tym stoi?", "The Domain: studio z Łodzi, które buduje strony i systemy dla firm. Ten system to nasz własny produkt."],
];

export default function Home() {
  return (
    <main>
      <header className="wrap" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 76 }}>
        <Logo />
        <nav style={{ display: "flex", gap: 20, alignItems: "center", fontWeight: 500 }}>
          <Link href="/logowanie">Zaloguj</Link>
          <Link className="btn small" href="/start">Załóż za darmo</Link>
        </nav>
      </header>

      <section className="wrap lp-hero">
        <p className="eyebrow">System rezerwacji · The Domain</p>
        <h1>Klienci rezerwują sami. <em>Ty robisz swoje.</em></h1>
        <p className="lp-lead">Rezerwacje online, które podłączysz do każdej strony jedną linijką. Kalendarz, SMS-y, panel. Ustawione w 5 minut.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link className="btn" href="/start">Załóż rezerwacje za darmo →</Link>
          <a className="btn ghost" href="#rezerwuj">Wypróbuj jako klient</a>
        </div>
        <p className="mute" style={{ fontSize: 14, marginTop: 14 }}>Przewiń w dół ↓</p>
      </section>

      <section className="lp-bar">
        <div className="wrap lp-bar-in">
          <span><b>1</b> linijka kodu</span><span><b>5</b> minut do startu</span><span><b>24/7</b> klienci rezerwują sami</span><span><b>0</b> podwójnych rezerwacji</span>
        </div>
      </section>

      <section className="wrap lp-sec">
        <h2>Jak to <em>działa</em></h2>
        <div className="lp-steps">
          <div><b>01</b><h3>Wybierasz branżę</h3><p>Barber, kosmetyczka, symulatory, escape room, gabinet. Usługi i godziny ustawiają się same.</p></div>
          <div><b>02</b><h3>Wklejasz jedną linijkę</h3><p>Pokazujemy dokładnie gdzie, dla Twojej platformy. Panel sam potwierdzi „Połączono”.</p></div>
          <div><b>03</b><h3>Rezerwacje wpadają same</h3><p>Klient wybiera usługę, dzień i godzinę. Ty dostajesz maila, on SMS-a.</p></div>
        </div>
      </section>

      <section className="wrap lp-sec">
        <h2>Wszystko, czego potrzebujesz. <em>Nic więcej.</em></h2>
        <div className="rows">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="row lp-feat"><strong>{t}</strong><span className="mute">{d}</span></div>
          ))}
        </div>
      </section>

      <section className="lp-dark">
        <div className="wrap">
          <p className="eyebrow" style={{ color: "#999" }}>Sprawdzone w boju</p>
          <h2>Ten silnik obsługuje rezerwacje <em>2Real Simracing</em> w Warszawie.</h2>
          <p style={{ color: "#bbb", maxWidth: 620 }}>Płatności, przypomnienia SMS, recepcja, raporty. Teraz w wersji, którą każda firma podłączy sama.</p>
        </div>
      </section>

      <section className="wrap lp-sec">
        <h2>Pytania</h2>
        <div className="rows">
          {FAQ.map(([q, a]) => (
            <details key={q} className="lp-faq"><summary>{q}</summary><p className="mute">{a}</p></details>
          ))}
        </div>
      </section>

      <section className="wrap lp-sec" style={{ textAlign: "center" }}>
        <h2 style={{ fontSize: "clamp(40px,7vw,80px)" }}>Twoja firma. <em>Rezerwacje 24/7.</em></h2>
        <p style={{ marginTop: 24 }}><Link className="btn" href="/start">Załóż za darmo →</Link></p>
      </section>

      <footer className="wrap" style={{ borderTop: "1px solid var(--line)", padding: "28px 24px 48px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 14 }}>
        <span><strong>D.</strong> the domain · <em>built to grow.</em></span>
        <span className="mute">tel. 798 200 855 · IG @aixkuba · thedomainstudio.com</span>
      </footer>
      {process.env.DEMO_SLUG && <script src="/widget.js" data-firma={process.env.DEMO_SLUG} data-przycisk="nie" async />}
    </main>
  );
}
