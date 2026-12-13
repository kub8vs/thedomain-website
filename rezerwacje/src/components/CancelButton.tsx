"use client";

import { useState } from "react";

export function CancelButton({ slug, code, token }: { slug: string; code: string; token: string }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function cancel() {
    setBusy(true);
    const res = await fetch(`/api/public/${slug}/odwolaj`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, token }) });
    setBusy(false);
    if (res.ok) location.reload();
    else setError((await res.json().catch(() => ({}))).error ?? "Nie udało się odwołać.");
  }
  if (!ask) return <button className="btn danger wide" onClick={() => setAsk(true)}>Odwołaj rezerwację</button>;
  return (
    <div className="stack">
      <p><strong>Na pewno odwołać?</strong> Termin wróci do wolnych.</p>
      <div className="grid2">
        <button className="btn danger" disabled={busy} onClick={cancel}>{busy ? "Odwołuję…" : "Tak, odwołaj"}</button>
        <button className="btn ghost" onClick={() => setAsk(false)}>Nie, zostaw</button>
      </div>
      {error && <p className="err">{error}</p>}
    </div>
  );
}
