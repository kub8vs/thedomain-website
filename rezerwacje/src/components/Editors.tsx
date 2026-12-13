"use client";

import { useState } from "react";
import { send } from "./client";

const DAYS = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // wyświetlamy od poniedziałku, zapisujemy od niedzieli
type H = ({ open: string; close: string } | null)[];

function SaveBar({ busy, msg, err, label = "Zapisz" }: { busy: boolean; msg: string; err: string; label?: string }) {
  return (
    <div style={{ marginTop: 20 }}>
      {err && <p className="err">{err}</p>}
      {msg && <p className="okmsg">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Zapisuję…" : label}</button>
    </div>
  );
}

function useSave(onDone?: () => void) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  async function save(url: string, data: unknown) {
    setBusy(true); setMsg(""); setErr("");
    const r = await send(url, "PUT", data);
    setBusy(false);
    if (r.ok) { setMsg("Zapisane ✓"); onDone?.(); } else setErr(r.data.error ?? "Nie udało się zapisać.");
    return r.ok;
  }
  return { busy, msg, err, save };
}

export function HoursEditor({ initial, step, buffer, onDone, cta }: { initial: H; step: number; buffer: number; onDone?: () => void; cta?: string }) {
  const [h, setH] = useState<H>(initial);
  const [slot, setSlot] = useState(step);
  const [buf, setBuf] = useState(buffer);
  const s = useSave(onDone);
  const set = (d: number, v: { open: string; close: string } | null) => setH(h.map((x, i) => (i === d ? v : x)));
  const copyMon = () => setH(h.map((x, i) => (i >= 2 && i <= 5 ? h[1] : x)));
  return (
    <form onSubmit={(e) => { e.preventDefault(); s.save("/api/panel/firma", { hours: h, slotStepMin: slot, bufferMin: buf }); }}>
      <div className="rows">
        {ORDER.map((d, idx) => {
          const v = h[d];
          return (
            <div key={d} className="row" style={{ flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 10, width: 170, cursor: "pointer" }}>
                <input type="checkbox" checked={!!v} onChange={(e) => set(d, e.target.checked ? { open: "10:00", close: "18:00" } : null)} style={{ width: 20, height: 20, accentColor: "#111" }} />
                <strong>{DAYS[idx]}</strong>
              </label>
              {v ? (
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input className="input" type="time" step={300} value={v.open} onChange={(e) => set(d, { ...v, open: e.target.value })} style={{ width: 120 }} />
                  <span>–</span>
                  <input className="input" type="time" step={300} value={v.close} onChange={(e) => set(d, { ...v, close: e.target.value })} style={{ width: 120 }} />
                </div>
              ) : <span className="mute">zamknięte</span>}
            </div>
          );
        })}
      </div>
      <p><button type="button" className="link" onClick={copyMon}>Skopiuj godziny z poniedziałku na wtorek–piątek</button></p>
      <div className="grid2" style={{ marginTop: 16 }}>
        <label className="field"><span>Co ile minut można zacząć?</span>
          <select className="input" value={slot} onChange={(e) => setSlot(+e.target.value)}>{[5, 10, 15, 20, 30, 60].map((n) => <option key={n} value={n}>co {n} min</option>)}</select>
        </label>
        <label className="field"><span>Przerwa po każdej wizycie</span>
          <select className="input" value={buf} onChange={(e) => setBuf(+e.target.value)}>{[0, 5, 10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n ? `${n} min` : "bez przerwy"}</option>)}</select>
        </label>
      </div>
      <SaveBar {...s} label={cta ?? "Zapisz godziny"} />
    </form>
  );
}

type Svc = { id?: string; name: string; durationMin: number; price: number; description?: string | null };

export function ServicesEditor({ initial, onDone, cta }: { initial: Svc[]; onDone?: () => void; cta?: string }) {
  const [list, setList] = useState(initial.map((s) => ({ ...s, priceZl: String(s.price / 100) })));
  const s = useSave(onDone);
  const upd = (i: number, p: Partial<(typeof list)[number]>) => setList(list.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <form onSubmit={(e) => { e.preventDefault(); s.save("/api/panel/uslugi", list.map(({ id, name, durationMin, priceZl, description }) => ({ id, name, durationMin, description, price: Math.round(parseFloat(priceZl.replace(",", ".") || "0") * 100) }))); }}>
      <div className="rows">
        {list.map((x, i) => (
          <div key={x.id ?? i} className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
            <label className="field grow" style={{ margin: 0, minWidth: 200 }}><span>Usługa</span><input className="input" required value={x.name} onChange={(e) => upd(i, { name: e.target.value })} /></label>
            <label className="field" style={{ margin: 0, width: 130 }}><span>Czas</span>
              <select className="input" value={x.durationMin} onChange={(e) => upd(i, { durationMin: +e.target.value })}>
                {[10, 15, 20, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180, 240, 300, 480].map((n) => <option key={n} value={n}>{n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60}` : ""}`}</option>)}
              </select>
            </label>
            <label className="field" style={{ margin: 0, width: 110 }}><span>Cena zł</span><input className="input" inputMode="decimal" value={x.priceZl} onChange={(e) => upd(i, { priceZl: e.target.value })} /></label>
            <button type="button" className="btn ghost small" aria-label="Usuń" onClick={() => setList(list.filter((_, j) => j !== i))} disabled={list.length === 1}>Usuń</button>
          </div>
        ))}
      </div>
      <p><button type="button" className="link" onClick={() => setList([...list, { name: "", durationMin: 60, price: 0, priceZl: "0" }])}>+ Dodaj usługę</button></p>
      <SaveBar {...s} label={cta ?? "Zapisz usługi"} />
    </form>
  );
}

export function ResourcesEditor({ initial, label, onDone, cta }: { initial: { id?: string; name: string }[]; label: string; onDone?: () => void; cta?: string }) {
  const [list, setList] = useState(initial);
  const [lab, setLab] = useState(label);
  const s = useSave(onDone);
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await send("/api/panel/firma", "PUT", { resourceLabel: lab }); await s.save("/api/panel/stanowiska", list); }}>
      <label className="field"><span>Jak to nazywasz?</span>
        <select className="input" value={lab} onChange={(e) => setLab(e.target.value)}>
          {["Stanowisko", "Fryzjer", "Specjalista", "Symulator", "Pokój", "Sala", "Tor", "Kort", "Trener"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <small>Tyle rezerwacji naraz przyjmiesz, ile masz pozycji na liście. Klient może wybrać konkretną albo „bez znaczenia”.</small>
      </label>
      <div className="rows">
        {list.map((x, i) => (
          <div key={x.id ?? i} className="row">
            <input className="input grow" required value={x.name} onChange={(e) => setList(list.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
            <button type="button" className="btn ghost small" onClick={() => setList(list.filter((_, j) => j !== i))} disabled={list.length === 1}>Usuń</button>
          </div>
        ))}
      </div>
      <p><button type="button" className="link" onClick={() => setList([...list, { name: `${lab} ${list.length + 1}` }])}>+ Dodaj</button></p>
      <SaveBar {...s} label={cta ?? "Zapisz"} />
    </form>
  );
}

type Biz = { name: string; slug: string; phone: string | null; address: string | null; welcome: string | null; accent: string; minLeadMin: number; maxDaysAhead: number; cancelHours: number };

export function BusinessEditor({ initial, appHost, onDone, cta }: { initial: Biz; appHost: string; onDone?: () => void; cta?: string }) {
  const [b, setB] = useState(initial);
  const s = useSave(onDone);
  return (
    <form onSubmit={(e) => { e.preventDefault(); s.save("/api/panel/firma", b); }}>
      <label className="field"><span>Nazwa firmy</span><input className="input" required value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} /></label>
      <label className="field"><span>Adres Twojej strony rezerwacji</span>
        <div style={{ display: "flex", alignItems: "center" }}><span className="mute" style={{ padding: "0 8px 0 0", whiteSpace: "nowrap" }}>{appHost}/r/</span><input className="input" required value={b.slug} onChange={(e) => setB({ ...b, slug: e.target.value })} /></div>
      </label>
      <div className="grid2">
        <label className="field"><span>Telefon</span><input className="input" value={b.phone ?? ""} onChange={(e) => setB({ ...b, phone: e.target.value })} placeholder="np. 600 100 200" /></label>
        <label className="field"><span>Adres lokalu</span><input className="input" value={b.address ?? ""} onChange={(e) => setB({ ...b, address: e.target.value })} placeholder="ul. Piotrkowska 1, Łódź" /></label>
      </div>
      <label className="field"><span>Powitanie nad listą usług <span className="mute" style={{ fontWeight: 400 }}>(opcjonalnie)</span></span><input className="input" value={b.welcome ?? ""} onChange={(e) => setB({ ...b, welcome: e.target.value })} placeholder="np. Parking za budynkiem, wejście od podwórza." /></label>
      <div className="grid2">
        <label className="field"><span>Kolor przycisków</span>
          <div style={{ display: "flex", gap: 8 }}>
            <input type="color" value={b.accent} onChange={(e) => setB({ ...b, accent: e.target.value })} style={{ width: 56, height: 52, border: "1.5px solid var(--line)", padding: 4, background: "#fff" }} />
            <div className="chips">{["#111111", "#2F4AF0", "#B42318", "#0F7B3F", "#7A3EF0"].map((c) => <button type="button" key={c} className="chip" aria-label={c} onClick={() => setB({ ...b, accent: c })} style={{ background: c, borderColor: b.accent === c ? "#000" : c, width: 44, padding: 0 }} />)}</div>
          </div>
        </label>
        <label className="field"><span>Odwołanie online najpóźniej</span>
          <select className="input" value={b.cancelHours} onChange={(e) => setB({ ...b, cancelHours: +e.target.value })}>{[0, 2, 3, 6, 12, 24, 48].map((n) => <option key={n} value={n}>{n ? `${n} h przed wizytą` : "do samego końca"}</option>)}</select>
        </label>
        <label className="field"><span>Najwcześniej od teraz</span>
          <select className="input" value={b.minLeadMin} onChange={(e) => setB({ ...b, minLeadMin: +e.target.value })}>{[0, 30, 60, 120, 180, 720, 1440].map((n) => <option key={n} value={n}>{n === 0 ? "od razu" : n < 60 ? `za ${n} min` : n < 1440 ? `za ${n / 60} h` : "od jutra"}</option>)}</select>
        </label>
        <label className="field"><span>Ile dni do przodu</span>
          <select className="input" value={b.maxDaysAhead} onChange={(e) => setB({ ...b, maxDaysAhead: +e.target.value })}>{[7, 14, 30, 60, 90, 180].map((n) => <option key={n} value={n}>{n} dni</option>)}</select>
        </label>
      </div>
      <SaveBar {...s} label={cta ?? "Zapisz"} />
    </form>
  );
}
