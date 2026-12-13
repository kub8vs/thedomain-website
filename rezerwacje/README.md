# Domain Rezerwacje

Własny system rezerwacji The Domain dla wielu firm naraz. Silnik wzorowany na rezerwacjach 2Real Simracing (Postgres + twarda blokada podwójnych terminów), uproszczony tak, żeby każda firma podłączyła go sama.

- `/` strona produktu, `/start` zakładanie konta (wybór branży = gotowe usługi, ceny, godziny)
- `/panel` Dziś · Rezerwacje · Ustawienia · Podłącz do strony (instrukcje WordPress / Wix / Shopify / Webflow / Squarespace / HTML, link, QR, mail do informatyka, status „Połączono”)
- `/r/<firma>` strona rezerwacji klienta (też w iframe z widgetu), `/podglad/<firma>` przykładowa strona z widgetem
- `public/widget.js` jedna linijka: `<script src="https://ADRES/widget.js" data-firma="slug" async></script>`

## Zmienne środowiskowe
`DATABASE_URL`, `DATABASE_URL_UNPOOLED` (Neon), `AUTH_SECRET`, `APP_URL`; opcjonalnie `RESEND_API_KEY` + `MAIL_FROM`, `SMSAPI_TOKEN` + `SMS_FROM`, `CRON_SECRET`, `DEMO_SLUG`.

## Lokalnie
`npm i && npx prisma migrate deploy && npm run dev` (port 3200).
