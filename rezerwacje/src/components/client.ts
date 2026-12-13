"use client";

export async function send(url: string, method: string, data: unknown): Promise<{ ok: boolean; data: any }> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) location.href = "/logowanie";
    return { ok: res.ok, data: json };
  } catch {
    return { ok: false, data: { error: "Brak internetu. Spróbuj jeszcze raz." } };
  }
}
