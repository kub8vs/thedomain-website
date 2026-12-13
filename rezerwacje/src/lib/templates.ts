// Gotowe ustawienia dla branż: właściciel wybiera jedną kafelkę i ma od razu usługi, ceny i godziny.
export type Hours = ({ open: string; close: string } | null)[]; // 0 = niedziela

const h = (wd: [string, string] | null, sat: [string, string] | null, sun: [string, string] | null): Hours => {
  const o = (x: [string, string] | null) => (x ? { open: x[0], close: x[1] } : null);
  return [o(sun), o(wd), o(wd), o(wd), o(wd), o(wd), o(sat)];
};

export type Template = {
  id: string;
  label: string;
  hint: string;
  resourceLabel: string;
  resources: string[];
  services: { name: string; durationMin: number; price: number }[];
  hours: Hours;
  slotStepMin: number;
  bufferMin: number;
};

export const TEMPLATES: Template[] = [
  {
    id: "barber", label: "Barber / fryzjer", hint: "Strzyżenie, broda, farbowanie", resourceLabel: "Fryzjer",
    resources: ["Fryzjer 1", "Fryzjer 2"],
    services: [
      { name: "Strzyżenie męskie", durationMin: 45, price: 8000 },
      { name: "Broda", durationMin: 30, price: 5000 },
      { name: "Strzyżenie + broda", durationMin: 75, price: 12000 },
    ],
    hours: h(["10:00", "20:00"], ["09:00", "15:00"], null), slotStepMin: 15, bufferMin: 0,
  },
  {
    id: "beauty", label: "Kosmetyczka / paznokcie", hint: "Manicure, rzęsy, zabiegi", resourceLabel: "Stanowisko",
    resources: ["Stanowisko 1"],
    services: [
      { name: "Manicure hybrydowy", durationMin: 60, price: 12000 },
      { name: "Przedłużanie rzęs", durationMin: 120, price: 22000 },
      { name: "Konsultacja", durationMin: 15, price: 0 },
    ],
    hours: h(["09:00", "19:00"], ["09:00", "14:00"], null), slotStepMin: 15, bufferMin: 10,
  },
  {
    id: "gaming", label: "Symulatory / VR / gry", hint: "Simracing, VR, laser tag", resourceLabel: "Stanowisko",
    resources: ["Stanowisko 1", "Stanowisko 2", "Stanowisko 3", "Stanowisko 4"],
    services: [
      { name: "30 minut", durationMin: 30, price: 6000 },
      { name: "60 minut", durationMin: 60, price: 10000 },
      { name: "90 minut", durationMin: 90, price: 14000 },
    ],
    hours: h(["14:00", "22:00"], ["10:00", "22:00"], ["10:00", "20:00"]), slotStepMin: 15, bufferMin: 5,
  },
  {
    id: "escape", label: "Escape room / sale", hint: "Pokoje, sale, wynajem na godziny", resourceLabel: "Pokój",
    resources: ["Pokój 1", "Pokój 2"],
    services: [{ name: "Gra 60 minut (do 6 osób)", durationMin: 60, price: 18000 }],
    hours: h(["15:00", "22:00"], ["10:00", "23:00"], ["10:00", "21:00"]), slotStepMin: 30, bufferMin: 30,
  },
  {
    id: "auto", label: "Detailing / warsztat", hint: "Mycie, oklejanie, serwis", resourceLabel: "Stanowisko",
    resources: ["Stanowisko 1"],
    services: [
      { name: "Mycie premium", durationMin: 120, price: 25000 },
      { name: "Pranie tapicerki", durationMin: 180, price: 40000 },
      { name: "Wycena na miejscu", durationMin: 30, price: 0 },
    ],
    hours: h(["08:00", "18:00"], ["09:00", "14:00"], null), slotStepMin: 30, bufferMin: 0,
  },
  {
    id: "health", label: "Gabinet / trener / zdrowie", hint: "Fizjo, trening, konsultacje", resourceLabel: "Specjalista",
    resources: ["Specjalista 1"],
    services: [
      { name: "Wizyta 50 minut", durationMin: 50, price: 18000 },
      { name: "Pierwsza konsultacja", durationMin: 30, price: 10000 },
    ],
    hours: h(["08:00", "20:00"], null, null), slotStepMin: 10, bufferMin: 10,
  },
  {
    id: "inne", label: "Coś innego", hint: "Ustawisz wszystko sam", resourceLabel: "Stanowisko",
    resources: ["Stanowisko 1"],
    services: [{ name: "Wizyta", durationMin: 60, price: 10000 }],
    hours: h(["09:00", "17:00"], null, null), slotStepMin: 15, bufferMin: 0,
  },
];

export const template = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[TEMPLATES.length - 1];
export const DAY_NAMES = ["Niedziela", "Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota"];
