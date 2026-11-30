# Domain Fund – playbook

**Mandat:** krypto spot (22 największe monety na Coinbase + memy SOL/PEPE/BONK/WIF), tylko pozycje długie, bez dźwigni (1x). Pieniądze wirtualne (paper). Na prawdziwe pieniądze nic nie idzie bez pisemnego „go live” od kuba i co najmniej 30 transakcji testowych zgodnych z testem.

| Zasada | Wartość |
|---|---|
| Kapitał (paper) | 200 zł, start 2026-11-30 |
| Ryzyko na transakcję | 0,9% konta (rozmiar = ryzyko ÷ odległość do stopu), max 25% konta w jednej monecie |
| Max pozycji naraz | 4 |
| Dzienny limit straty | -3% → brak nowych wejść do następnego dnia UTC |
| Wyłącznik | -15% od szczytu konta → stop wszystkiego, czekamy na kuba |
| Stop | ustawiony od pierwszej sekundy, sprawdzany co 5 minut |
| Koszty w symulacji | 0,10% prowizji za stronę + prawdziwy spread z Coinbase |
| Strefa czasowa | Europa/Warszawa, raport o 8:00 (push w aplikacji) |
| Doświadczenie kuba | początkujący: wszystko tłumaczone prosto |

## Aktywne setupy (przeszły 7 bramek)
1. **Ściśnięcie zmienności + filtr reżimu** – zakres z 10 dni w najniższych 20% ostatnich 100 dni, dzienne zamknięcie nad szczytem zakresu, obrót > 1,5x średniej z 20 dni, BTC NIE w bessie (cena i SMA50 pod SMA200). Stop: dołek zakresu. Wyjście: stop albo po 20 dniach. Kto traci: sprzedający w ciszy przed ruchem i spóźnieni shorty. Test: patrz `gates.csv`.

## Lista obserwacyjna (6/7 bramek, nie handlujemy)
- **Wybicie trendu z filtrem reżimu** – nie przechodzi bramki „szczęście”: 5% najgorszych losowań daje 23% obsunięcia przy ryzyku 1%. Wraca, jeśli przejdzie przy niższym ryzyku na świeżych danych.
- **Odbicie po wyprzedaży (flush)** – świetne liczby, ale tylko 27 transakcji poza próbą (potrzeba 50+). Potrzebne więcej danych (świece godzinowe, więcej monet).

## Zmiany zasad
Tylko jedna zmiana naraz, zapisana tutaj z datą. Każda zmiana zasad, rozmiaru, rynków albo przejście na prawdziwe pieniądze: najpierw zgoda kuba.
