# Źródła danych

| Dane | Źródło | Pobrane |
|---|---|---|
| Świece dzienne 22 monet, od 2022-10-22 (memy krócej) | Coinbase Exchange API `/products/{X}-USD/candles?granularity=86400` | 2026-11-30 |
| Świece godzinowe SOL + 8 memów, 180 dni | Coinbase | 2026-11-23 |
| Świece minutowe 9 monet, 50 h | Coinbase | 2026-11-26 |

**Ograniczenia (uczciwie):** tylko monety, które dziś istnieją na Coinbase (brak np. LUNA, FTT – to zawyża wyniki); ok. 4,1 roku zamiast pełnych 4+ lat z hossą 2021; transakcje liczone po kolei, bez nakładania się pozycji w portfelu.
