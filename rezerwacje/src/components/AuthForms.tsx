"use client";

import { useState } from "react";
import { send } from "./client";

type T = { id: string; label: string; hint: string };

export function SignupForm({ templates }: { templates: T[] }) {
  const [branza, setBranza] = useState("");
  const [f, setF] = useState({ firma: "", email: "", haslo: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await send("/api/auth/rejestracja", "POST", { ...f, branza: branza || "inne" });
    if (r.ok) location.href = "/panel/start";
    else { setError(r.data.error); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <p className="eyebrow">Krok 1 z 2</p>
      <h2 style={{ fontSize: 28, margin: "6px 0 16px" }}>Czym się <em>zajmujesz?</em></h2>
      <div className="rows" style={{ marginBottom: 28 }}>
        {templates.map((t) => (
          <button type="button" key={t.id} className={`row ${branza === t.id ? "on" : ""}`} onClick={() => setBranza(t.id)}>
            <div className="grow"><strong>{t.label}</strong><div className="mute" style={{ fontSize: 14 }}>{t.hint}</div></div>
            <span aria-hidden>{branza === t.id ? "✓" : "→"}</span>
          </button>
        ))}
      </div>
      <p className="eyebrow">Krok 2 z 2</p>
      <h2 style={{ fontSize: 28, margin: "6px 0 16px" }}>Twoje <em>konto</em></h2>
      <label className="field"><span>Nazwa firmy</span><input className="input" required minLength={2} value={f.firma} onChange={(e) => setF({ ...f, firma: e.target.value })} placeholder="np. Barber Kuba" /></label>
      <label className="field"><span>E-mail</span><input className="input" required type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /><small>Tu przyjdą powiadomienia o nowych rezerwacjach.</small></label>
      <label className="field"><span>Hasło</span><input className="input" required type="password" minLength={8} autoComplete="new-password" value={f.haslo} onChange={(e) => setF({ ...f, haslo: e.target.value })} /><small>Minimum 8 znaków.</small></label>
      {error && <p className="err">{error}</p>}
      <button className="btn wide" disabled={busy || !branza}>{busy ? "Zakładam…" : branza ? "Załóż konto i ustaw rezerwacje" : "Najpierw wybierz branżę powyżej"}</button>
    </form>
  );
}

export function LoginForm() {
  const [f, setF] = useState({ email: "", haslo: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await send("/api/auth/logowanie", "POST", f);
    if (r.ok) location.href = "/panel";
    else { setError(r.data.error); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <label className="field"><span>E-mail</span><input className="input" required type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className="field"><span>Hasło</span><input className="input" required type="password" autoComplete="current-password" value={f.haslo} onChange={(e) => setF({ ...f, haslo: e.target.value })} /></label>
      {error && <p className="err">{error}</p>}
      <button className="btn wide" disabled={busy}>{busy ? "Loguję…" : "Zaloguj"}</button>
    </form>
  );
}
