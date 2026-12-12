# The base game, Wholesale v1 and v2: five seeded years side by side

How does peering look in the end, how much money flows and where, how does the cash flow change, and what do v1 and v2
change against the base game? Measured on 2026-12-12 with `scripts/play-wholesale.js`, the same reasonable player on
three builds:

- **main**: `c821e8d8`, the base game, a classic game (`--classic`: the same plan, nothing to answer in the market);
- **v1**: `493a4697`, Wholesale v1 as archived (transit customers at the street price, no market moves);
- **v2**: branch `v2-cmp` (`5a10abc7`, all of v2 with the tuning after play), Wholesale v2.

Five games of five years each per build: Frankfurt seed 7 and Chicago seed 3, each under Selective and Open, and
London seed 11 under Selective. 15 games, none bankrupt, no page errors. The plan (see the script's header) grows city
by city to the 45 biggest, joins every exchange with its route server, keeps links and ports under three quarters
full, takes every classic offer it can pay for, and in Wholesale signs every transit prospect up to a quarter of what it
serves (buying a transit port that size where it signs), says yes to peering with 1 Gbps or more and to any PNI it can
pay for, matches haggles up to 15% and meets up to 30%. It never orders a PNI, depeers or changes a price on its own;
v1 keeps its default price rule (the street price).

The books are the game's own: what `dayTick()` adds to the cash each day (`R.rev` and `R.cost` over the month's
days), summed over the year. Transit customers are split out of business revenue. "Running profit" is revenue less
every monthly cost, loan payments included; "builds and one-offs" is the rest of the cash's change (POPs, links,
ports and setups, events), net of loans taken. Traffic shares are what went out of each kind of exit over the year
(`R.egT`). Raw outputs: `/private/tmp/claude-501/s/236215738772/scratchpad/cmp/` (one `.md` and `.json` per game).

## Frankfurt, seed 7, Selective: years 1, 3 and 5


### Cash flow

| | main Y1 | v1 Y1 | v2 Y1 | main Y3 | v1 Y3 | v2 Y3 | main Y5 | v1 Y5 | v2 Y5 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Cash at year end | $410k | $389k | $153k | $5.10M | $4.92M | $6.68M | $35.81M | $36.62M | $36.60M |
| Running profit in the year (after loan payments) | $2.15M | $1.74M | $1.90M | $26.85M | $23.19M | $24.02M | $22.27M | $19.54M | $17.17M |
| Builds and one-offs in the year | $-2.22M | $-1.64M | $-2.03M | $-23.74M | $-21.22M | $-20.34M | $-4.84M | $-4.07M | $-4.27M |
| Loans taken in the year | $280k | $87k | $87k | $0k | $0k | $0k | $0k | $0k | $0k |
| Revenue / running costs a month at year end | $828k / $317k | $579k / $214k | $818k / $262k | $5.23M / $3.36M | $5.95M / $3.82M | $6.18M / $4.27M | $6.38M / $5.06M | $6.75M / $5.03M | $6.98M / $5.45M |
| Margin a month at year end | 62% | 63% | 68% | 36% | 36% | 31% | 21% | 25% | 22% |

### Money by source and cost (in the year)

| | main Y1 | v1 Y1 | v2 Y1 | main Y3 | v1 Y3 | v2 Y3 | main Y5 | v1 Y5 | v2 Y5 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Revenue: eyeballs | $2.89M | $2.18M | $2.01M | $53.82M | $52.78M | $52.96M | $66.48M | $66.52M | $66.44M |
| Revenue: classic business customers | $334k | $456k | $922k | $3.29M | $5.66M | $9.06M | $15.20M | $11.73M | $14.91M |
| Revenue: transit customers | $0k | $14k | $74k | $0k | $116k | $782k | $0k | $100k | $951k |
| Revenue: the rest | $0k | $0k | $0k | $0k | $0k | $0k | $0k | $0k | $0k |
| Cost: transit bill | $163k | $166k | $334k | $5.13M | $4.97M | $6.94M | $7.06M | $7.25M | $12.60M |
| Cost: exchange ports | $207k | $199k | $218k | $2.99M | $3.91M | $3.84M | $5.28M | $5.81M | $5.99M |
| Cost: PNIs | $0k | $0k | $6k | $0k | $0k | $34k | $0k | $0k | $34k |
| Cost: links, fibre, waves | $307k | $239k | $224k | $13.62M | $19.32M | $19.97M | $33.63M | $33.99M | $34.75M |
| Cost: POPs and routers | $296k | $230k | $254k | $6.88M | $5.70M | $6.17M | $11.51M | $9.81M | $9.83M |
| Cost: loans | $47k | $17k | $16k | $0k | $30k | $29k | $0k | $25k | $25k |
| Cost: the rest | $53k | $55k | $55k | $1.64M | $1.44M | $1.82M | $1.92M | $1.92M | $1.91M |
| Transit bill / transit-customer revenue | – | 12.0× | 4.5× | – | 43.0× | 8.9× | – | 72.8× | 13.2× |

### Peering at year end

| | main Y1 | v1 Y1 | v2 Y1 | main Y3 | v1 Y3 | v2 Y3 | main Y5 | v1 Y5 | v2 Y5 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Exchanges joined | 27 | 23 | 20 | 60 | 61 | 62 | 62 | 62 | 62 |
| Exchange sessions | 259 | 218 | 191 | 536 | 521 | 549 | 511 | 484 | 503 |
| Networks peered (any way) | 47 | 41 | 38 | 111 | 97 | 107 | 110 | 96 | 110 |
| PNIs up (shared) | 0 (0) | 0 (0) | 7 (8) | 0 (0) | 0 (0) | 48 (48) | 0 (0) | 0 (0) | 52 (52) |
| Traffic in the year: exchanges / PNIs / transit / caches | 44% / 0% / 56% / 0% | 43% / 1% / 55% / 0% | 28% / 8% / 62% / 0% | 35% / 0% / 65% / 0% | 36% / 0% / 63% / 0% | 30% / 9% / 59% / 0% | 28% / 0% / 67% / 0% | 25% / 0% / 73% / 0% | 22% / 9% / 68% / 0% |
| Gbps over transit at year end / served | 3838 / 6834 | 3367 / 6161 | 6523 / 11401 | 25829 / 41540 | 40489 / 59551 | 44034 / 72733 | 37169 / 50097 | 47521 / 62364 | 64505 / 89706 |
| Transit bill a Gbps a month at year end | $12.30 | $10.84 | $9.91 | $17.49 | $14.37 | $16.07 | $16.23 | $13.29 | $17.50 |
| Tier rank | Tier 2 | Tier 2 | Tier 2 | Tier 2 | Tier 2 | Tier 2 | Tier 2 | Tier 2 | Tier 2 |
| POPs, level | 19, L4 | 15, L4 | 13, L4 | 43, L9 | 44, L9 | 45, L9 | 45, L9 | 45, L9 | 45, L9 |

### Customers and the market

| | main Y1 | v1 Y1 | v2 Y1 | main Y3 | v1 Y3 | v2 Y3 | main Y5 | v1 Y5 | v2 Y5 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Classic customers (Gbps) | 10 (1976) | 10 (948) | 21 (3719) | 29 (6665) | 29 (23318) | 39 (22259) | 56 (13657) | 46 (26113) | 61 (35866) |
| Transit customers (Gbps) | 0 (0) | 6 (1800) | 23 (5620) | 0 (0) | 11 (2410) | 49 (14680) | 0 (0) | 11 (2410) | 46 (16260) |
| Transit customers a month | $0k | $5k | $15k | $0k | $9k | $67k | $0k | $8k | $81k |
| Transit prospects (signed / declined) | 0 (0 / 0) | 12 (6 / 6) | 36 (23 / 13) | 0 (0 / 0) | 1 (1 / 0) | 6 (6 / 0) | 0 (0 / 0) | 2 (2 / 0) | 0 (0 / 0) |
| Classic offers signed in the year | 12 | 16 | 33 | 45 | 39 | 43 | 40 | 40 | 45 |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 16 (8) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 4 (4) / 21 (10) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 1 (1) / 2 (2) |
| Haggles; departures at renewal | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; cheap 1 | 0; 0 | 0; 0 | 0; cheap 2, peer 1 |
| Price cuts started, deepest | 0, 0% | 0, 0% | 8, 10% | 0, 0% | 0, 0% | 0, 0% | 0, 0% | 0, 0% | 0, 0% |
| Notices / disputes; grudges started | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 | 0 / 0; 0 |

## Five years in all, every run

| Run | Build | Cash Y5 | Running profit | Builds and one-offs | Transit customers' revenue | Transit bill | PNIs: count / cost | Served Y5 (Gbps) | Transit customers Y5 (Gbps) |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|
| s7-fra selective | main | $35.81M | $84.39M | $-49.05M | $0k | $20.60M | 0 / $0k | 50097 | 0 (0) |
| s7-fra selective | v1 | $36.62M | $80.07M | $-43.74M | $428k | $21.21M | 0 / $0k | 62364 | 11 (2410) |
| s7-fra selective | v2 | $36.60M | $79.21M | $-42.89M | $3.09M | $32.48M | 52 / $132k | 89706 | 46 (16260) |
| s7-fra open | main | $35.97M | $82.29M | $-46.75M | $0k | $22.18M | 0 / $0k | 57600 | 0 (0) |
| s7-fra open | v1 | $58.48M | $92.39M | $-34.11M | $383k | $26.37M | 0 / $0k | 66461 | 9 (2410) |
| s7-fra open | v2 | $22.31M | $67.31M | $-47.50M | $2.91M | $22.24M | 55 / $142k | 86556 | 48 (19140) |
| s3-chi selective | main | $24.55M | $74.83M | $-50.49M | $0k | $17.33M | 0 / $0k | 63236 | 0 (0) |
| s3-chi selective | v1 | $43.93M | $92.37M | $-48.64M | $685k | $17.12M | 0 / $0k | 66755 | 11 (3060) |
| s3-chi selective | v2 | $32.81M | $68.15M | $-36.07M | $2.44M | $17.93M | 48 / $76k | 69644 | 44 (21480) |
| s3-chi open | main | $41.85M | $72.42M | $-30.77M | $0k | $13.42M | 0 / $0k | 59842 | 0 (0) |
| s3-chi open | v1 | $60.98M | $105.91M | $-45.13M | $620k | $16.45M | 0 / $0k | 66433 | 9 (2880) |
| s3-chi open | v2 | $40.89M | $70.71M | $-30.19M | $1.98M | $17.03M | 54 / $77k | 68053 | 38 (18540) |
| s11-lon selective | main | $31.85M | $74.95M | $-43.60M | $0k | $26.03M | 0 / $0k | 53911 | 0 (0) |
| s11-lon selective | v1 | $89.20M | $130.69M | $-41.69M | $895k | $22.39M | 0 / $0k | 52545 | 11 (3140) |
| s11-lon selective | v2 | $28.92M | $66.07M | $-37.74M | $2.62M | $22.42M | 48 / $73k | 69885 | 49 (18220) |

"Running profit" and the money columns are the five years summed; "Served" is the Gbps the network carries at the
end of year 5, transit customers' traffic included.

## Peering and the market, every run

| Run | Build | Sessions / peers Y5 | PNIs Y5 | Traffic, 5 years: exchanges / PNIs / transit | Prospects (signed) | Peering / PNI requests (yes) | Haggles | Left at renewal | Price cuts | Notices / disputes / grudges |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| s7-fra selective | main | 511 / 110 | 0 | 33% / 0% / 65% | 0 (0) | 0 (0) / 0 (0) | 0 | 0 | 0 | 0 / 0 / 0 |
| s7-fra selective | v1 | 484 / 96 | 0 | 32% / 0% / 67% | 20 (14) | 0 (0) / 0 (0) | 0 | 2 | 0 | 0 / 0 / 0 |
| s7-fra selective | v2 | 555 / 110 | 52 | 26% / 9% / 63% | 65 (52) | 10 (10) / 89 (52) | 0 | 6 | 13 | 0 / 0 / 0 |
| s7-fra open | main | 510 / 111 | 0 | 33% / 0% / 63% | 0 (0) | 0 (0) / 0 (0) | 0 | 0 | 0 | 0 / 0 / 0 |
| s7-fra open | v1 | 514 / 113 | 0 | 33% / 0% / 61% | 15 (11) | 0 (0) / 0 (0) | 0 | 2 | 0 | 0 / 0 / 0 |
| s7-fra open | v2 | 570 / 113 | 55 | 27% / 10% / 59% | 68 (57) | 0 (0) / 84 (55) | 3 | 9 | 15 | 0 / 0 / 0 |
| s3-chi selective | main | 546 / 118 | 0 | 39% / 0% / 60% | 0 (0) | 0 (0) / 0 (0) | 0 | 0 | 0 | 0 / 0 / 0 |
| s3-chi selective | v1 | 515 / 105 | 0 | 37% / 0% / 60% | 15 (14) | 0 (0) / 0 (0) | 0 | 1 | 0 | 0 / 0 / 0 |
| s3-chi selective | v2 | 576 / 110 | 48 | 32% / 9% / 56% | 59 (51) | 8 (6) / 92 (48) | 5 | 7 | 11 | 0 / 0 / 0 |
| s3-chi open | main | 557 / 118 | 0 | 41% / 0% / 58% | 0 (0) | 0 (0) / 0 (0) | 0 | 0 | 0 | 0 / 0 / 0 |
| s3-chi open | v1 | 538 / 117 | 0 | 35% / 0% / 56% | 11 (10) | 0 (0) / 0 (0) | 0 | 1 | 0 | 0 / 0 / 0 |
| s3-chi open | v2 | 604 / 117 | 54 | 33% / 9% / 56% | 48 (41) | 0 (0) / 78 (54) | 0 | 3 | 8 | 0 / 0 / 0 |
| s11-lon selective | main | 511 / 107 | 0 | 30% / 0% / 67% | 0 (0) | 0 (0) / 0 (0) | 0 | 0 | 0 | 0 / 0 / 0 |
| s11-lon selective | v1 | 498 / 100 | 0 | 32% / 0% / 62% | 15 (13) | 0 (0) / 0 (0) | 0 | 1 | 0 | 0 / 0 / 0 |
| s11-lon selective | v2 | 549 / 103 | 48 | 29% / 7% / 61% | 79 (55) | 6 (5) / 72 (48) | 2 | 6 | 16 | 0 / 0 / 0 |

Classic customers by revenue over the five years (from the same runs): main $20.5–27.7M, v1 $28.4–81.5M, v2
$22.6–42.5M; eyeballs main $152–226M, v1 $172–216M, v2 $151–209M.

## Findings

1. **The money is eyeballs in every build, and Wholesale does not change that.** Broadband users bring about 80% of
   revenue in all three (Frankfurt Selective, year 5: $66.5M of $81.7M, $78.4M and $82.3M). The cash flow has the same
   shape everywhere: year 1 earns $0.9–2.4M and spends all of it on builds; years 2–4 earn $4.5–28M a year and put
   most of it into the build-out ($3.5–25M a year); in year 5, with the plan's 45 cities built, builds fall to $2–10M
   and the cash piles up to $22–89M. Wholesale adds no new phase to that curve.

2. **Transit customers are a rounding error in the books.** v2 ends with 38–49 named transit customers buying 16–21
   Tbps, for $70–85k a month: about 1% of revenue, $2.0–3.1M over five years. v1 ends with 9–11 buying 2.4–3.1 Tbps
   for $8–21k a month ($0.4–0.9M in five years). For scale, the made-up downstream ISPs and provedores that Wholesale
   removes bring main $23–39k a month at year 5 (11–26 of them, 1.9–3.3 Tbps): v2 makes that line two to three times
   bigger, v1 makes it smaller. A Gbps sold brings $3.9–5.0 a month in v2 (customers pay about 0.87× the player's own
   list price in their city) and $3.4–7.4 in v1, while a Gbps over the player's transit costs $13–19 a month on
   average in every build (port fees and the 20% commit on top of the list price). Selling at the street price is
   selling under the player's own average cost; it does not lose money only where most of that traffic leaves over
   peering (3).

3. **Transit customers bring traffic, and sometimes the bill with it.** v2 carries 6–40 Tbps more than main at year 5
   (68–90 Tbps against 50–63). In four of five runs the five-year transit bill stayed within $3.6M of main's; in
   Frankfurt Selective it rose by $11.9M against $3.1M sold. v1's smaller customers move the bill by −$3.6M to +$4.2M,
   within the noise.

4. **Peering at the end barely moves, except PNIs.** Every build ends with 484–604 sessions and 96–118 networks
   peered, and transit carries 56–67% of the traffic over five years in all three: Wholesale does not make the player
   less dependent on transit. The difference is PNIs: v2 ends with 48–55, every one a network's request and every one
   shared, carrying 7–10% of the traffic: taken mostly from the exchanges (their share falls 1–8 points against main)
   and partly from transit (2–6 points). main and v1 have none because this plan never orders a PNI itself; a player
   of the base game would buy some.

5. **v2's PNIs are close to free.** 48–55 PNIs cost the player $73–142k over five years in all, under $1k a PNI a year
   (a PNI's port alone lists at $2.4–19k a year), because the asking network pays all of a PNI when the player
   outranks it, and the player is Tier 2 (5 POPs, 3 exchanges, 15 sessions) from year 1 in every run of every build.
   So every eyeball and CDN network pays the whole PNI from the first months. Tier rank never moves otherwise: Tier 2
   in all 15 games, year 1 to 5.

6. **v2's market is busy for three years, then quiet, and never hostile.** Prospects come early (12–44 in year 1,
   48–79 a game) and thin out from year 4 (0–8 a year in years 4–5). Peering and PNI requests: 0–10 and 72–92 a game,
   most in years 2–3. Price cuts: 8–16 a game, never deeper than 10%, none still running at any year's end. Haggles
   0–5, departures at renewal 3–9 a game (too cheap elsewhere, unhappy, peering instead, acquired). In 15 games no
   notice, no dispute and no grudge: the plan never depeers or hikes, and no big peer's ratio came near a notice. v1
   has none of the moves by design: 11–20 prospects a game and 1–2 departures.

7. **Cash between builds differs by less than between seeds, with two patterns that held in every run.** main ends
   with $24.6–42.0M, v1 $36.6–89.2M, v2 $22.3–40.9M. v2's five-year running profit was below main's in all five runs
   (by 2–18%): its year-1 wave of prospects, each with a transit port bought where it signs, slowed the first year's
   growth in four of five (9–13 POPs at year 1 against 7–19 in main), and v2's Chicago Selective game needed a $0.5M
   loan in year 1. v1 earned more from classic customers than main in all five runs (1.0–3.4×), which made it the
   richest build; both Wholesale builds drop the made-up ISPs from the offer draw, and those draws go to other, mostly
   bigger, classic kinds. Why v1 gains much more from that than v2 is not established here.

### What looks off, for fun or realism

- A transit customer is worth $4–5 a Gbps a month, a Gbps over your own transit costs $13–19: at year 5 the
  whole wholesale business is ~1% of revenue. It cannot change a decision, which also takes the sting out of
  everything v2 makes the market do about it (cuts, haggles, departures).
- PNIs the other side pays in full from year 1, because Tier 2 is reached with 5 POPs and 3 exchanges. Real eyeball
  networks rarely pay a regional carrier's PNI; the share rule meets an easy rank.
- No notice, dispute or grudge in 15 games of five years: for a reasonable player who never depeers or hikes, that
  half of v2 does not exist.
- The early wave: up to 44 prospects in year 1 while the network has 9–13 POPs, then a handful a year after year 3.
- v1's classic revenue jump (up to 3.4× main) is a side effect of the changed offer draw, not of selling transit.

Limits: one plan, five seeds and homes; the plan stops at 45 cities, so every build has the same network from year 4;
it never buys PNIs, depeers or sets a price; classic haggles are left to their default. Loan payments count as running
costs, as the game books them.
