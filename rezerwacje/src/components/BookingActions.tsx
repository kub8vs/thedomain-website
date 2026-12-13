"use client";

import { useState } from "react";
import { send } from "./client";

export function BookingActions({ id, status, past }: { id: string; status: string; past: boolean }) {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  async function set(s: string) {
    setBusy(true);
    const r = await send(`/api/panel/rezerwacje/${id}`, "PATCH", { status: s });
    if (r.ok) location.reload();
    else { alertLike(r.data.error); setBusy(false); }
  }
  if (status === "CANCELLED") return <button className="link mute" disabled={busy} onClick={() => set("CONFIRMED")}>przywróć</button>;
  if (status !== "CONFIRMED") return <button className="link mute" disabled={busy} onClick={() => set("CONFIRMED")}>cofnij</button>;
  if (ask)
    return (
      <span style={{ display: "inline-flex", gap: 8 }}>
        <button className="btn danger small" disabled={busy} onClick={() => set("CANCELLED")}>Odwołaj i wyślij SMS</button>
        <button className="btn ghost small" onClick={() => setAsk(false)}>Nie</button>
      </span>
    );
  return (
    <span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap" }}>
      <button className="btn small" disabled={busy} onClick={() => set("COMPLETED")}>Przyszedł ✓</button>
      {past && <button className="btn ghost small" disabled={busy} onClick={() => set("NO_SHOW")}>Nie przyszedł</button>}
      {!past && <button className="btn ghost small" disabled={busy} onClick={() => setAsk(true)}>Odwołaj</button>}
    </span>
  );
}

function alertLike(msg?: string) {
  console.warn(msg ?? "Nie udało się");
}
