// Czas zawsze w strefie firmy (domyślnie Europe/Warsaw). W bazie trzymamy UTC.
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
    });
    fmtCache.set(tz, f);
  }
  return f;
}
const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function zoned(date: Date, tz: string) {
  const p: Record<string, string> = {};
  for (const x of partsFmt(tz).formatToParts(date)) p[x.type] = x.value;
  return {
    y: +p.year, m: +p.month, d: +p.day, hh: +p.hour, mm: +p.minute, ss: +p.second,
    dow: DOW[p.weekday], dateStr: `${p.year}-${p.month}-${p.day}`, timeStr: `${p.hour}:${p.minute}`,
  };
}

function offsetMs(date: Date, tz: string) {
  const z = zoned(date, tz);
  return Date.UTC(z.y, z.m - 1, z.d, z.hh, z.mm, z.ss) - Math.floor(date.getTime() / 1000) * 1000;
}

/** "2027-01-15" + "18:30" w strefie firmy → Date (UTC). Obsługuje "24:00". */
export function at(dateStr: string, timeStr: string, tz: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  let [hh, mm] = timeStr.split(":").map(Number);
  let extra = 0;
  if (hh >= 24) { hh -= 24; extra = 1; }
  const guess = Date.UTC(y, m - 1, d + extra, hh, mm);
  let t = guess - offsetMs(new Date(guess), tz);
  t = guess - offsetMs(new Date(t), tz);
  return new Date(t);
}

export const today = (tz: string) => zoned(new Date(), tz).dateStr;

export function addDays(dateStr: string, n: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function dowOf(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export const MIN = 60_000;

export function fmtDay(date: Date, tz: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: tz, ...opts }).format(date);
}
export const fmtTime = (date: Date, tz: string) => zoned(date, tz).timeStr;
export const fmtLong = (date: Date, tz: string) => `${fmtDay(date, tz)}, ${fmtTime(date, tz)}`;
export const zl = (grosze: number) => (grosze % 100 ? (grosze / 100).toFixed(2).replace(".", ",") : String(grosze / 100)) + " zł";
