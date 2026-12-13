"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Svc = { id: string; name: string; description: string | null; durationMin: number; price: number };
type Res = { id: string; name: string };
type Biz = { slug: string; name: string; address: string | null; phone: string | null; welcome: string | null; accent: string; resourceLabel: string; timezone: string; cancelHours: number };
type Slot = { start: string; time: string; free: string[] };

const zl = (g: number) => (g ? (g % 100 ? (g / 100).toFixed(2).replace(".", ",") : g / 100) + " zł" : "bezpłatnie");
const dur = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

export function BookingFlow({ biz, services, resources, days, embed }: { biz: Biz; services: Svc[]; resources: Res[]; days: { date: string; open: boolean }[]; embed: boolean }) {
  const [step, setStep] = useState(services.length === 1 ? 2 : 1);
  const [svc, setSvc] = useState<Svc | null>(services.length === 1 ? services[0] : null);
  const [who, setWho] = useState<string>("");
  const firstOpen = days.find((d) => d.open)?.date ?? days[0]?.date;
  const [date, setDate] = useState(firstOpen);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", note: "", www: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ code: string; token: string } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const dayFmt = useMemo(() => new Intl.DateTimeFormat("pl-PL", { timeZone: "UTC", weekday: "short", day: "numeric" }), []);
  const monthFmt = useMemo(() => new Intl.DateTimeFormat("pl-PL", { timeZone: "UTC", month: "long" }), []);
  const longFmt = useMemo(() => new Intl.DateTimeFormat("pl-PL", { timeZone: biz.timezone, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }), [biz.timezone]);

  // w iframe: mów stronie-rodzicowi, jak wysoka jest treść
  useEffect(() => {
    if (!embed || !root.current) return;
    const send = () => window.parent.postMessage({ domainRezerwacje: "height", h: root.current!.scrollHeight }, "*");
    const ro = new ResizeObserver(send);
    ro.observe(root.current);
    send();
    return () => ro.disconnect();
  }, [embed]);

  useEffect(() => {
    if (!svc || !date || step !== 2) return;
    let live = true;
    setSlots(null);
    const q = new URLSearchParams({ usluga: svc.id, data: date });
    if (who) q.set("osoba", who);
    fetch(`/api/public/${biz.slug}/sloty?${q}`)
      .then((r) => r.json())
      .then((d) => live && setSlots(d.slots ?? []))
      .catch(() => live && setSlots([]));
    return () => { live = false; };
  }, [svc, date, who, step, biz.slug]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!svc || !slot) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/public/${biz.slug}/rezerwuj`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: svc.id, start: slot.start, resourceId: who || null, ...form }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) {
      setError(data?.error ?? "Brak połączenia. Spróbuj jeszcze raz.");
      if (res?.status === 409) { setSlot(null); setStep(2); }
      return;
    }
    setDone(data);
    setStep(4);
    if (embed) window.parent.postMessage({ domainRezerwacje: "booked", code: data.code }, "*");
  }

  const months = [...new Set(days.map((d) => monthFmt.format(new Date(d.date + "T12:00:00Z"))))];
  const steps = ["Usługa", "Termin", "Dane"];
  const calUrl = (() => {
    if (!svc || !slot) return "#";
    const s = new Date(slot.start);
    const e = new Date(s.getTime() + svc.durationMin * 60000);
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${svc.name}: ${biz.name}`)}&dates=${f(s)}/${f(e)}&location=${encodeURIComponent(biz.address ?? "")}`;
  })();

  return (
    <div ref={root} className="bf" style={{ ["--accent" as string]: biz.accent }}>
      <header className="bf-head">
        <div>
          <p className="eyebrow">Rezerwacja online</p>
          <h1>{biz.name}</h1>
        </div>
        {step < 4 && (
          <ol className="bf-steps" aria-label="Kroki">
            {steps.map((s, i) => (
              <li key={s} className={i + 1 === step ? "now" : i + 1 < step ? "past" : ""}>
                <b>{i + 1}</b> {s}
              </li>
            ))}
          </ol>
        )}
      </header>

      {step === 1 && (
        <section className="fade">
          <h2 className="bf-q">Co chcesz <em>zarezerwować?</em></h2>
          {biz.welcome && <p className="mute">{biz.welcome}</p>}
          <div className="rows">
            {services.map((s) => (
              <button key={s.id} className={`row ${svc?.id === s.id ? "on" : ""}`} onClick={() => { setSvc(s); setSlot(null); setStep(2); }}>
                <div className="grow">
                  <strong>{s.name}</strong>
                  <div className="mute" style={{ fontSize: 14 }}>{dur(s.durationMin)}{s.description ? ` · ${s.description}` : ""}</div>
                </div>
                <strong>{zl(s.price)}</strong>
                <span aria-hidden>→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && svc && (
        <section className="fade">
          <div className="bf-picked">
            <span><strong>{svc.name}</strong> · {dur(svc.durationMin)} · {zl(svc.price)}</span>
            {services.length > 1 && <button className="link" onClick={() => setStep(1)}>zmień</button>}
          </div>
          <h2 className="bf-q">Kiedy <em>pasuje?</em></h2>

          {resources.length > 1 && (
            <div className="bf-block">
              <p className="bf-label">{biz.resourceLabel}</p>
              <div className="chips">
                <button className={`chip ${who === "" ? "on" : ""}`} onClick={() => { setWho(""); setSlot(null); }}>Bez znaczenia</button>
                {resources.map((r) => (
                  <button key={r.id} className={`chip ${who === r.id ? "on" : ""}`} onClick={() => { setWho(r.id); setSlot(null); }}>{r.name}</button>
                ))}
              </div>
            </div>
          )}

          <div className="bf-block">
            <p className="bf-label">Dzień <span className="mute" style={{ fontWeight: 400 }}>· {months.join(" / ")}</span></p>
            <div className="bf-days">
              {days.map((d) => (
                <button key={d.date} disabled={!d.open} className={`bf-day ${date === d.date ? "on" : ""}`} onClick={() => { setDate(d.date); setSlot(null); }}>
                  <small>{dayFmt.format(new Date(d.date + "T12:00:00Z")).split(" ")[0].replace(".", "")}</small>
                  <b>{d.date.slice(8).replace(/^0/, "")}</b>
                </button>
              ))}
            </div>
          </div>

          <div className="bf-block">
            <p className="bf-label">Godzina</p>
            {slots === null ? (
              <p className="mute pulse">Sprawdzam wolne godziny…</p>
            ) : slots.length === 0 ? (
              <p className="mute">Ten dzień jest już pełny albo zamknięty. Wybierz inny dzień powyżej.</p>
            ) : (
              <div className="chips">
                {slots.map((s) => (
                  <button key={s.start} className={`chip ${slot?.start === s.start ? "on" : ""}`} onClick={() => { setSlot(s); setStep(3); }}>{s.time}</button>
                ))}
              </div>
            )}
          </div>
          {error && <p className="err">{error}</p>}
        </section>
      )}

      {step === 3 && svc && slot && (
        <section className="fade">
          <div className="bf-picked">
            <span><strong>{svc.name}</strong> · {longFmt.format(new Date(slot.start))}</span>
            <button className="link" onClick={() => setStep(2)}>zmień</button>
          </div>
          <h2 className="bf-q">Ostatni krok. <em>Kto przyjdzie?</em></h2>
          <form onSubmit={submit}>
            <label className="field"><span>Imię i nazwisko</span>
              <input className="input" required minLength={2} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="field"><span>Telefon</span>
              <input className="input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="np. 600 100 200" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <small>Wyślemy SMS z potwierdzeniem i przypomnieniem dzień wcześniej.</small>
            </label>
            <label className="field"><span>E-mail <span className="mute" style={{ fontWeight: 400 }}>(opcjonalnie)</span></span>
              <input className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="field"><span>Uwagi <span className="mute" style={{ fontWeight: 400 }}>(opcjonalnie)</span></span>
              <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <label className="sr" aria-hidden>Strona www<input tabIndex={-1} autoComplete="off" value={form.www} onChange={(e) => setForm({ ...form, www: e.target.value })} /></label>
            {error && <p className="err">{error}</p>}
            <button className="btn wide" disabled={busy}>{busy ? "Rezerwuję…" : `Rezerwuję · ${zl(svc.price)}`}</button>
            <p className="mute" style={{ fontSize: 13, marginTop: 12 }}>Płacisz na miejscu. Odwołać możesz do {biz.cancelHours} h przed wizytą, jednym kliknięciem w SMS-ie.</p>
          </form>
        </section>
      )}

      {step === 4 && done && svc && slot && (
        <section className="fade bf-done">
          <p className="eyebrow">Gotowe</p>
          <h2><em>Zarezerwowane.</em></h2>
          <div className="rows" style={{ marginTop: 24 }}>
            <div className="row"><span className="grow mute">Kiedy</span><strong>{longFmt.format(new Date(slot.start))}</strong></div>
            <div className="row"><span className="grow mute">Usługa</span><strong>{svc.name}</strong></div>
            {biz.address && <div className="row"><span className="grow mute">Adres</span><strong>{biz.address}</strong></div>}
            <div className="row"><span className="grow mute">Kod rezerwacji</span><strong style={{ letterSpacing: ".1em" }}>{done.code}</strong></div>
          </div>
          <div className="grid2" style={{ marginTop: 24 }}>
            <a className="btn" href={calUrl} target="_blank" rel="noreferrer">Dodaj do kalendarza</a>
            <a className="btn ghost" href={`/r/${biz.slug}/rezerwacja/${done.code}?t=${done.token}`} target={embed ? "_blank" : undefined}>Zmień albo odwołaj</a>
          </div>
          <p className="mute" style={{ fontSize: 14, marginTop: 16 }}>Potwierdzenie wysłaliśmy SMS-em{form.email ? " i e-mailem" : ""}.</p>
        </section>
      )}

      <footer className="bf-foot">
        {biz.phone && <a href={`tel:${biz.phone.replace(/\s/g, "")}`}>Wolisz zadzwonić? {biz.phone}</a>}
        <a href="https://thedomainstudio.com" target="_blank" rel="noreferrer" className="mute">Rezerwacje: The Domain</a>
      </footer>
    </div>
  );
}
