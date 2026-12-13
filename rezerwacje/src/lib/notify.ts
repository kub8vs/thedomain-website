// E-mail przez Resend (RESEND_API_KEY, MAIL_FROM), SMS przez SMSAPI.pl (SMSAPI_TOKEN, SMS_FROM).
// Bez kluczy nic nie wychodzi: wiadomość ląduje tylko w logach (tryb testowy).
import type { Booking, Business, Resource, Service } from "@prisma/client";
import { fmtLong, zl } from "./time";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const appUrl = () => process.env.APP_URL || "http://localhost:3200";

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[mail:test] → ${to} | ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM || "Rezerwacje <rezerwacje@thedomainstudio.com>", to: [to], subject, html, reply_to: replyTo }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendSms(to: string, message: string) {
  const token = process.env.SMSAPI_TOKEN;
  const digits = to.replace(/\D/g, "");
  if (!token || digits.length < 9) {
    console.log(`[sms:test] → ${to} | ${message}`);
    return false;
  }
  const body = new URLSearchParams({ to: digits.length === 9 ? "48" + digits : digits, message, format: "json", encoding: "utf-8" });
  if (process.env.SMS_FROM) body.set("from", process.env.SMS_FROM);
  try {
    const res = await fetch("https://api.smsapi.pl/sms.do", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body });
    return res.ok;
  } catch {
    return false;
  }
}

type Full = Booking & { business: Business; service: Service; resource: Resource };

export const manageUrl = (b: Booking & { business: Business }) => `${appUrl()}/r/${b.business.slug}/rezerwacja/${b.code}?t=${b.token}`;

function mail(title: string, lines: [string, string][], cta?: { href: string; label: string }, foot?: string) {
  return `<div style="background:#f4f4f2;padding:32px 12px;font-family:Inter,Arial,sans-serif;color:#111">
<div style="max-width:520px;margin:0 auto;background:#fff;padding:32px">
<h1 style="font-size:26px;line-height:1.2;margin:0 0 20px;font-weight:600">${title}</h1>
<table style="width:100%;border-collapse:collapse;font-size:15px">${lines
    .map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #e5e5e5;color:#777">${esc(k)}</td><td style="padding:10px 0;border-top:1px solid #e5e5e5;text-align:right;font-weight:600">${esc(v)}</td></tr>`)
    .join("")}</table>
${cta ? `<a href="${cta.href}" style="display:block;margin-top:24px;background:#111;color:#fff;text-align:center;padding:16px;text-decoration:none;font-weight:600">${cta.label}</a>` : ""}
${foot ? `<p style="font-size:13px;color:#777;margin-top:20px">${foot}</p>` : ""}
</div><p style="text-align:center;font-size:12px;color:#999">Rezerwacje online: The Domain</p></div>`;
}

export async function notifyNewBooking(b: Full) {
  const tz = b.business.timezone;
  const when = fmtLong(b.start, tz);
  const lines: [string, string][] = [
    ["Usługa", b.service.name],
    ["Kiedy", when],
    [b.business.resourceLabel, b.resource.name],
    ["Cena", b.price ? zl(b.price) + " (na miejscu)" : "bezpłatnie"],
    ["Kod", b.code],
  ];
  if (b.business.address) lines.push(["Adres", b.business.address]);
  const jobs: Promise<unknown>[] = [];
  if (b.email) {
    jobs.push(
      sendEmail(
        b.email,
        `Rezerwacja potwierdzona: ${b.business.name}, ${when}`,
        mail(`Do zobaczenia, ${esc(b.name.split(" ")[0])}!`, lines, { href: manageUrl(b), label: "Zmień albo odwołaj" }, b.business.phone ? `Pytania? Zadzwoń: ${esc(b.business.phone)}` : undefined),
        b.business.email,
      ),
    );
  }
  jobs.push(sendSms(b.phone, `${b.business.name}: rezerwacja ${when}, ${b.service.name}. Kod ${b.code}. Zmiana: ${manageUrl(b)}`));
  if (b.source === "ONLINE") {
    jobs.push(
      sendEmail(
        b.business.email,
        `Nowa rezerwacja: ${b.name}, ${when}`,
        mail("Nowa rezerwacja", [["Klient", b.name], ["Telefon", b.phone], ...lines], { href: `${appUrl()}/panel`, label: "Otwórz panel" }),
      ),
    );
  }
  await Promise.allSettled(jobs);
}

export async function notifyCancelled(b: Full, byOwner: boolean) {
  const when = fmtLong(b.start, b.business.timezone);
  const jobs: Promise<unknown>[] = [];
  if (byOwner) {
    if (b.email) jobs.push(sendEmail(b.email, `Rezerwacja odwołana: ${b.business.name}`, mail("Rezerwacja odwołana", [["Usługa", b.service.name], ["Kiedy", when]], { href: `${appUrl()}/r/${b.business.slug}`, label: "Wybierz inny termin" })));
    jobs.push(sendSms(b.phone, `${b.business.name}: Twoja rezerwacja ${when} została odwołana. Nowy termin: ${appUrl()}/r/${b.business.slug}`));
  } else {
    jobs.push(sendEmail(b.business.email, `Klient odwołał: ${b.name}, ${when}`, mail("Klient odwołał rezerwację", [["Klient", b.name], ["Telefon", b.phone], ["Usługa", b.service.name], ["Kiedy", when]])));
  }
  await Promise.allSettled(jobs);
}

export async function notifyReminder(b: Full) {
  const when = fmtLong(b.start, b.business.timezone);
  await sendSms(b.phone, `Przypomnienie: ${b.business.name}, ${when}. Nie możesz? Odwołaj: ${manageUrl(b)}`);
}
