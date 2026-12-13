"use client";

import { useState } from "react";
import { BusinessEditor, HoursEditor, ResourcesEditor, ServicesEditor } from "./Editors";
import { send } from "./client";

type Props = {
  hours: Parameters<typeof HoursEditor>[0]["initial"]; step: number; buffer: number;
  services: Parameters<typeof ServicesEditor>[0]["initial"]; resources: { id: string; name: string }[];
  resourceLabel: string; biz: Parameters<typeof BusinessEditor>[0]["initial"]; appHost: string;
};

const STEPS = ["Godziny otwarcia", "Usługi i ceny", "Ile osób naraz", "Twoja firma"];

export function Wizard(p: Props) {
  const [i, setI] = useState(0);
  const next = async () => {
    if (i < STEPS.length - 1) { setI(i + 1); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    await send("/api/panel/firma", "PUT", { setupDone: true });
    location.href = "/panel/podlacz";
  };
  const cta = i < STEPS.length - 1 ? "Dalej →" : "Gotowe. Podłącz do strony →";
  return (
    <div>
      <ol className="bf-steps" style={{ marginBottom: 32 }}>
        {STEPS.map((s, j) => <li key={s} className={j === i ? "now" : j < i ? "past" : ""}><b>{j + 1}</b> {s}</li>)}
      </ol>
      <h1 style={{ fontSize: "clamp(32px,6vw,48px)", marginBottom: 8 }}>{["Kiedy jesteś ", "Co ", "Ile rezerwacji ", "Ostatnie "][i]}<em>{["otwarty?", "oferujesz?", "naraz?", "szczegóły."][i]}</em></h1>
      <p className="mute" style={{ marginBottom: 28 }}>{[
        "Ustawiliśmy typowe godziny dla Twojej branży. Popraw, jeśli trzeba.",
        "To zobaczy klient. Ceny podajesz brutto, płatność na miejscu.",
        "Np. 2 fryzjerów = 2 klientów o tej samej godzinie.",
        "Telefon i adres pokażemy klientowi w potwierdzeniu.",
      ][i]}</p>
      <div key={i} className="fade">
        {i === 0 && <HoursEditor initial={p.hours} step={p.step} buffer={p.buffer} onDone={next} cta={cta} />}
        {i === 1 && <ServicesEditor initial={p.services} onDone={next} cta={cta} />}
        {i === 2 && <ResourcesEditor initial={p.resources} label={p.resourceLabel} onDone={next} cta={cta} />}
        {i === 3 && <BusinessEditor initial={p.biz} appHost={p.appHost} onDone={next} cta={cta} />}
      </div>
      {i > 0 && <p style={{ marginTop: 16 }}><button className="link" onClick={() => setI(i - 1)}>← Wróć</button></p>}
    </div>
  );
}
