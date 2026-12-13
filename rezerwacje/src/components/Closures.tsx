"use client";

import { useState } from "react";
import { send } from "./client";

export function Closures({ initial }: { initial: { date: string; note: string | null }[] }) {
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  async function set(d: string, closed: boolean, n?: string) {
    setBusy(true);
    const r = await send("/api/panel/zamkniecia", "POST", { date: d, closed, note: n || null });
    if (r.ok) location.reload(); else setBusy(false);
  }
  return (
    <div>
      {initial.length > 0 && (
        <div className="rows" style={{ marginBottom: 16 }}>
          {initial.map((c) => (
            <div key={c.date} className="row"><strong className="grow">{c.date}{c.note ? <span className="mute" style={{ fontWeight: 400 }}> · {c.note}</span> : null}</strong><button className="btn ghost small" disabled={busy} onClick={() => set(c.date, false)}>Otwórz z powrotem</button></div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 180 }} />
        <input className="input" placeholder="Powód (opcjonalnie), np. urlop" value={note} onChange={(e) => setNote(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <button className="btn" disabled={busy || !date} onClick={() => set(date, true, note)}>Zamknij ten dzień</button>
      </div>
    </div>
  );
}
