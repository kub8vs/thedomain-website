"use client";

import { useEffect, useMemo, useState } from "react";

type P = { id: string; name: string; steps: string[]; where: string };

const PLATFORMS: P[] = [
  { id: "wordpress", name: "WordPress", where: "na końcu strony (footer)", steps: [
    "Zaloguj się do WordPressa (twojastrona.pl/wp-admin).",
    "Wtyczki → Dodaj nową → wpisz „WPCode” → Zainstaluj → Włącz.",
    "Code Snippets → Header & Footer → pole „Footer”: wklej skopiowany kod.",
    "Kliknij Zapisz. Odśwież swoją stronę: w rogu pojawi się przycisk „Zarezerwuj”.",
  ] },
  { id: "wix", name: "Wix", where: "Body – end", steps: [
    "Otwórz panel Wix swojej strony (nie edytor).",
    "Ustawienia → Zaawansowane → Kod niestandardowy → „+ Dodaj kod”.",
    "Wklej kod. Dodaj do: „Wszystkie strony”. Umieść kod w: „Body – koniec”.",
    "Zastosuj i opublikuj stronę. Odśwież ją: przycisk już jest.",
  ] },
  { id: "shopify", name: "Shopify", where: "theme.liquid przed </body>", steps: [
    "Shopify → Sklep online → Motywy → przy aktywnym motywie „…” → Edytuj kod.",
    "Po lewej otwórz plik layout/theme.liquid.",
    "Znajdź na samym dole </body> i wklej kod tuż nad nim.",
    "Zapisz. Odśwież sklep: przycisk „Zarezerwuj” jest w rogu.",
  ] },
  { id: "webflow", name: "Webflow", where: "Footer code", steps: [
    "Webflow → Site settings → zakładka Custom code.",
    "W polu „Footer code” wklej kod.",
    "Save changes, potem Publish.",
    "Odśwież opublikowaną stronę.",
  ] },
  { id: "squarespace", name: "Squarespace", where: "Code Injection → Footer", steps: [
    "Ustawienia → Zaawansowane (Developer tools) → Wstrzykiwanie kodu (Code Injection).",
    "W polu „Stopka / Footer” wklej kod.",
    "Zapisz i odśwież stronę.",
  ] },
  { id: "html", name: "Strona od programisty", where: "przed </body>", steps: [
    "Otwórz plik strony (np. index.html) albo szablon wspólny dla wszystkich podstron.",
    "Wklej kod tuż przed znacznikiem </body>.",
    "Opublikuj zmiany i odśwież stronę.",
    "Każdy link z href=\"#rezerwuj\" też otworzy okno rezerwacji.",
  ] },
  { id: "brak", name: "Nie mam strony / tylko Instagram", where: "", steps: [] },
];

export function ConnectGuide({ slug, appUrl, initialHost, qr }: { slug: string; appUrl: string; initialHost: string | null; qr: string }) {
  const [pl, setPl] = useState<string>("");
  const [host, setHost] = useState(initialHost);
  const [copied, setCopied] = useState("");
  const [text, setText] = useState("Zarezerwuj");
  const [left, setLeft] = useState(false);
  const [color, setColor] = useState("#111111");
  const link = `${appUrl}/r/${slug}`;
  const snippet = useMemo(() => {
    const attrs = [`data-firma="${slug}"`];
    if (text !== "Zarezerwuj") attrs.push(`data-tekst="${text.replace(/"/g, "")}"`);
    if (color.toLowerCase() !== "#111111") attrs.push(`data-kolor="${color}"`);
    if (left) attrs.push(`data-pozycja="lewo"`);
    return `<script src="${appUrl}/widget.js" ${attrs.join(" ")} async></script>`;
  }, [slug, appUrl, text, color, left]);

  useEffect(() => {
    if (host) return;
    const id = setInterval(async () => {
      const r = await fetch("/api/panel/status").then((x) => x.json()).catch(() => null);
      if (r?.connectedHost) setHost(r.connectedHost);
    }, 4000);
    return () => clearInterval(id);
  }, [host]);

  async function copy(what: string, v: string) {
    await navigator.clipboard.writeText(v).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(""), 2500);
  }

  const p = PLATFORMS.find((x) => x.id === pl);
  const mail = `mailto:?subject=${encodeURIComponent("Proszę o wklejenie kodu rezerwacji na stronę")}&body=${encodeURIComponent(`Cześć,\n\nproszę wklej na naszej stronie, na każdej podstronie, tuż przed </body>, ten jeden kod:\n\n${snippet}\n\nPo wklejeniu w rogu strony pojawi się przycisk „${text}”. Każdy link z href="#rezerwuj" też otworzy rezerwację.\n\nDzięki!`)}`;

  return (
    <div>
      <div className={`band`} style={{ background: host ? "var(--ok)" : "var(--ink)" }}>
        {host ? (
          <div><strong style={{ fontSize: 20 }}>Połączono ✓ Rezerwacje działają na {host}</strong><p style={{ color: "#dff5e7" }}>Każda rezerwacja pojawi się w zakładce Dziś i przyjdzie do Ciebie mailem.</p></div>
        ) : (
          <div><strong style={{ fontSize: 20 }}><span className="dot pulse" style={{ marginRight: 10 }} />Czekam na Twoją stronę…</strong><p>Wklej kod według kroków poniżej i odśwież swoją stronę. Ten pasek sam zmieni się na zielony.</p></div>
        )}
      </div>

      <p className="eyebrow">Krok 1</p>
      <h2 style={{ fontSize: 32, margin: "6px 0 16px" }}>Na czym jest <em>Twoja strona?</em></h2>
      <div className="chips" style={{ marginBottom: 36 }}>
        {PLATFORMS.map((x) => <button key={x.id} className={`chip ${pl === x.id ? "on" : ""}`} onClick={() => setPl(x.id)}>{x.name}</button>)}
        <button className={`chip ${pl === "?" ? "on" : ""}`} onClick={() => setPl("?")}>Nie wiem</button>
      </div>

      {pl === "?" && (
        <div className="fade" style={{ marginBottom: 36 }}>
          <p>Nic nie szkodzi. Masz dwie proste drogi:</p>
          <div className="rows">
            <div className="row"><div className="grow"><strong>Wyślij kod osobie, która robiła Ci stronę</strong><div className="mute" style={{ fontSize: 14 }}>Przygotowaliśmy gotowego maila z instrukcją. Wystarczy wpisać adres.</div></div><a className="btn small" href={mail}>Otwórz maila</a></div>
            <div className="row"><div className="grow"><strong>Albo daj link zamiast kodu</strong><div className="mute" style={{ fontSize: 14 }}>Działa od razu: w bio na Instagramie, w Google, na Facebooku. Przewiń niżej.</div></div></div>
          </div>
        </div>
      )}

      {p && p.steps.length > 0 && (
        <div className="fade" style={{ marginBottom: 40 }}>
          <p className="eyebrow">Krok 2</p>
          <h2 style={{ fontSize: 32, margin: "6px 0 16px" }}>Skopiuj <em>ten jeden kod</em></h2>
          <div className="code">{snippet}</div>
          <button className="btn wide" style={{ marginTop: 8 }} onClick={() => copy("kod", snippet)}>{copied === "kod" ? "Skopiowano ✓" : "Kopiuj kod"}</button>

          <p className="eyebrow" style={{ marginTop: 36 }}>Krok 3</p>
          <h2 style={{ fontSize: 32, margin: "6px 0 16px" }}>Wklej w {p.name}{p.where ? <em> · {p.where}</em> : null}</h2>
          <ol className="rows" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {p.steps.map((s, i) => (
              <li key={i} className="row" style={{ alignItems: "flex-start" }}><b style={{ fontSize: 28, width: 40, lineHeight: 1 }}>{i + 1}</b><span className="grow" style={{ paddingTop: 4 }}>{s}</span></li>
            ))}
          </ol>
          <p className="mute" style={{ marginTop: 16 }}>Utknąłeś? <a href={mail}>Wyślij kod informatykowi</a> albo napisz do nas: podłączymy za Ciebie.</p>
        </div>
      )}

      <details style={{ marginBottom: 40, borderTop: "1px solid var(--line)", paddingTop: 16 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Wygląd przycisku na Twojej stronie</summary>
        <div className="grid2" style={{ marginTop: 16 }}>
          <label className="field"><span>Napis</span><select className="input" value={text} onChange={(e) => setText(e.target.value)}>{["Zarezerwuj", "Umów wizytę", "Zarezerwuj termin", "Zapisz się", "Book now"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="field"><span>Kolor</span><input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: "100%", height: 52, border: "1.5px solid var(--line)", padding: 4, background: "#fff" }} /></label>
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" checked={left} onChange={(e) => setLeft(e.target.checked)} style={{ width: 20, height: 20 }} /> Przycisk w lewym rogu</label>
        </div>
        <p className="mute" style={{ fontSize: 14 }}>Po zmianie skopiuj kod jeszcze raz. Masz już własny przycisk „Rezerwuj” na stronie? Ustaw mu link <code>#rezerwuj</code>, a otworzy nasze okno.</p>
      </details>

      <p className="eyebrow">Bez strony albo dodatkowo</p>
      <h2 style={{ fontSize: 32, margin: "6px 0 16px" }}>Twój <em>link do rezerwacji</em></h2>
      <div className="row" style={{ borderTop: "1px solid var(--ink)", flexWrap: "wrap" }}>
        <a className="grow" href={link} target="_blank" rel="noreferrer" style={{ fontWeight: 600, wordBreak: "break-all" }}>{link}</a>
        <button className="btn small" onClick={() => copy("link", link)}>{copied === "link" ? "Skopiowano ✓" : "Kopiuj link"}</button>
      </div>
      <div className="grid2" style={{ marginTop: 20, alignItems: "start" }}>
        <div className="rows">
          <div className="row"><span className="grow"><strong>Instagram</strong><br /><span className="mute" style={{ fontSize: 14 }}>Edytuj profil → Linki → Dodaj link zewnętrzny → wklej.</span></span></div>
          <div className="row"><span className="grow"><strong>Google (Wizytówka firmy)</strong><br /><span className="mute" style={{ fontSize: 14 }}>Edytuj profil → Rezerwacje → Link do rezerwacji → wklej.</span></span></div>
          <div className="row"><span className="grow"><strong>Facebook</strong><br /><span className="mute" style={{ fontSize: 14 }}>Strona → Dodaj przycisk → Zarezerwuj → wklej link.</span></span></div>
        </div>
        <div style={{ textAlign: "center" }}>
          <img src={qr} alt="Kod QR do rezerwacji" width={220} height={220} style={{ imageRendering: "pixelated", border: "1px solid var(--line)" }} />
          <p className="mute" style={{ fontSize: 13 }}>Kod QR na ladę, ulotkę, wizytówkę.<br /><a href={qr} download={`rezerwacje-${slug}-qr.png`}>Pobierz QR</a></p>
        </div>
      </div>

      <p style={{ marginTop: 40 }}><a className="btn ghost" href={`/podglad/${slug}`} target="_blank" rel="noreferrer">Zobacz, jak to wygląda na przykładowej stronie ↗</a></p>
    </div>
  );
}
