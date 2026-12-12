# Notes: v1-transit-customers

## 5.7 Performance (measured 2026-12-12)

Both runs on the Linux build box, headless (jsdom), on `tests/fixtures/big-network.json` (104 POPs, 146 links,
950 PNIs, 832 cache boxes, 113 IX ports, 167 customers).

### Classic game against `upstream/main` (`npm run perf -- --base-ref upstream/main`)

Median of 15 runs, in milliseconds.

| What | Base | This change | Change | p | |
|---|--:|--:|--:|--:|---|
| Routing: compute() | 33.9 | 31.0 | -9% | 0.21 | ≈ |
| One game day: dayTick() | 38.1 | 39.2 | +3% | 0.93 | ≈ |
| An action: after() | 2.26 | 2.29 | +1% | 0.97 | ≈ |
| Side panel and left list | 15.0 | 15.2 | +1% | 1.00 | ≈ |
| NOC dashboard tabs | 37.9 | 38.2 | +1% | 0.68 | ≈ |
| Map at three zoom levels | 4.22 | 4.08 | -3% | 0.90 | ≈ |
| The NOC intern's shift: opsDay() | 2.28 | 2.39 | +5% | 0.65 | ≈ |

Routing results are identical to the base: a game without the option routes exactly as before. No slowdowns beyond
noise.

### A Wholesale game with 36 transit customers

The same fixture three ways, loaded side by side in one process and timed in alternating turns: as it is (classic),
with the Wholesale option switched on, and with the option on and 36 named networks signed as transit customers
(eligible eye and t2 networks with an upstream in a city with a POP, at `txBw()` sizes and `txQuote()` prices: 22,630
Gbps bought, about $170k a month; 12 of them had been peering with the player before). The month restarts from the
save each run. Median of 25 runs (15 for the month), in milliseconds.

| Workload | Classic | Wholesale, no customers | Wholesale, 36 customers |
|---|--:|--:|--:|
| Routing: compute() | 32.3 | 32.2 | 31.0 |
| One game day: dayTick() | 35.8 | 39.4 | 44.0 |
| The market step: txDay() on a round day | 1.1 | 2.1 | 2.2 |
| A month: 30 × dayTick() | 1123 | 1177 | 1253 |

A second run gave the same picture (month 1124 / 1188 / 1246 ms). After the month all 36 customers were still
signed and their ports carried about 2,670 Gbps.

Why the Wholesale columns are slower, and why that is acceptable:

- **Routing does not get slower with customers.** Each customer is one more exit of kind `p` (like a PNI) and takes
  its network out of the exchange sessions, so `compute()` is level (31.0 against 32.2 ms, within noise).
- **The market step costs about 1 ms a day.** `txDay()` rebuilds the street-price table (`txPx(true)`, every seller in
  every city) daily and runs the round of prospects (`txQual()`) once a week. Measured inside a played month it is
  31.6 ms of 30 days, with or without customers. That is most of the gap between the classic and the
  no-customer column (+54 ms a month, about 5%). It runs in Wholesale games only.
- **The rest of the gap with customers is the customers themselves.** Split by where the time goes, a played month
  spends the same time in `compute()` (1002 against 996 ms, 30 calls each) and in `txDay()` in both Wholesale games;
  the 36-customer game spends about 52 ms more in the rest of the day (billing, the customer lifecycle, renewals and
  the lists of a book with more customers in it: 89 against 76 at the month's end). That is the same per-customer cost
  any other customer has, not a cost of the feature. A single day from the same save takes the same time in both
  (50.7 against 50.2 ms); the single-day row above repeats days on one evolving save, so it carries that growth.

If the daily price table ever shows up on a phone, it only needs rebuilding when a seller or a price multiplier changes, not
every day.
