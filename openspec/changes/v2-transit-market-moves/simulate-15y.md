# Fifteen years: the base game and Wholesale v2, Global backbone and Cable broker

The user's questions: the game is exciting early and repetitive later, and v2's market is busy for about three years and
then fizzles; how Wholesale works for a Cable broker, who lives off glass and capacity rather than end customers, and
what its money mix is; and what long games of 10 to 15 years look like. Measured on 2026-12-12.

## What ran

- **Builds.** main: `c821e8d8`, the base game. v2: branch `v2-sim` (all of v2 with the latest fixes; game code as at
  `b972d850`), with the Wholesale mod. Both with Real optics, which the player needs (rented spectrum, transponders).
- **Charters.** Global backbone and Cable broker (`S.charter`, signed at the start).
- **Setups.** Frankfurt seed 7 and Chicago seed 3, Selective peering: 2 builds × 2 charters × 2 setups = 8 games.
  Also v2 under Open, both charters, both setups: 4 more. 12 games of 15 years, same seed and plan per pair. None went
  bankrupt, none stalled, no page errors. One game (v2 broker, Frankfurt, Open) was killed by the build box's
  out-of-memory killer in year 6 while 12 ran at once, and was rerun alone; games are seeded, so the rerun is the game.
- **The player** is `scripts/play-smart.js --new home,seed,charter,mods,policy --years 15` (commits `a213bed8`,
  `a3ce59d3`), the careful player, in this process through the same agent facade the MCP server serves. Both charters:
  every POP served (routers, optics on rented spectrum or IRUs, transit LAGs), the NOC intern on transit, ports,
  routers and repairs with budgets that grow with revenue, the cheapest plain bank loan when cash runs out, every
  classic offer it can pay for, and the Wholesale market answered as before (prospects signed where the city has room,
  peering yes from 1 Gbps, PNIs yes, haggles matched to 15% and met to 30%). It never orders a PNI, depeers or sets a
  price itself.
  - **Global backbone** grows a city every two weeks while cash allows (a big city near a POP, every fourth one the
    biggest in a region it is not in yet, over the sea by a leased wave), up to 80 POPs, each with broadband, transit
    and every exchange.
  - **Cable broker** turns the capacity market on for every product (and keeps 10% back), digs its own land fiber on
    the route the market's own values (`cmBuildVal`) say pays most for the digging, from any POP to any city within
    1,500 km, at most three digs at once; a bank loan for a dig only while the month's profit covers the payment;
    lights fiber with transponders when handed over and adds more where buyers want waves it has no room for; buys a
    consortium seat when cash is ample and its own subsea cable once cash covers 1.2× the best one (a new continent
    counting half again); takes capacity deals it can deliver (pairs or waves on a land route it has or can dig in
    time, waves on its own cable or seat); broadband, transit and exchanges only at home and in the world's 15
    biggest cities.
- **The records** (one per game year): `scripts/lib/sim-year.js` counts in the page. Money is the game's own books
  (`R.rev`, `R.cost` each day), with business revenue split the way `compute()` books it: transit customers; capacity
  sold to carriers (alien waves, managed waves, dark pairs, capacity deals: `wwave`, `mwave`, `dfpair`, `pairs`,
  `capw`, `capsub`, `capfib`); and the classic rest. An IRU's price up front is cash, counted apart. "Builds and
  one-offs" is the rest of the cash's change, net of loans taken (goal rewards and event fees make it positive in quiet
  years). "Market events" are v2's moves the player sees: transit prospects, peering and PNI requests, haggles, transit
  customers gone, price cuts started or deepened, notices, disputes and grudges. "Player actions" are the actions the
  script applied (answers included). Raw files: one JSON per game in `/private/tmp/claude-501/s/236215738772/scratchpad/sim/`
  (`<build>-<charter>-<home>-s<seed>-<policy>.json`), all 180 game-years in
  `/private/tmp/claude-501/s/236215738772/scratchpad/sim/all.json`, logs in `…/sim/out/`.
- **Run time** on the build box (24 cores), 12 games at once: a Global game 11–12 minutes (17–21 s in year 1, 40–76 s
  a year from year 3), a Cable broker 5.5–6 minutes (10–14 s early, 20–35 s late, one year near 60 s when it first
  prices subsea cables); a broker game alone took 3 minutes. 15 years is fast enough; nothing had to stop at 10.

## Year 1, 3, 5, 10 and 15, side by side

Each table: one setup, one year, the four games side by side (main or v2, Global or broker; all Selective). Money in
the year unless it says a month; the shares in brackets are of the year's revenue. The traffic shares leave out
layer-2 circuits (a broker's carriers' circuits), so they need not add up to 100%.

### Frankfurt, seed 7, Selective

**Year 1**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $431k | $335k | $343k | $642k |
| Revenue in the year | $1.9M | $1.3M | $596k | $655k |
| … eyeballs | $1.5M (79%) | $1.0M (79%) | $498k (83%) | $601k (92%) |
| … classic business customers | $396k (21%) | $229k (18%) | $98k (16%) | $53k (8%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $0k (0%) | $0k (0%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $0k | $0k |
| … transit customers | $0k (0%) | $36k (3%) | $0k (0%) | $0k (0%) |
| Running costs in the year | $600k | $475k | $96k | $221k |
| … transit bill | $139k | $141k | $30k | $29k |
| … links, fiber, optics | $68k | $54k | $0k | $0k |
| … POPs and routers | $191k | $155k | $41k | $52k |
| … exchanges and PNIs | $163k | $113k | $26k | $35k |
| … loans | $0k | $0k | $0k | $104k |
| Running profit; builds and one-offs | $1.3M; -$1.0M | $805k; -$670k | $500k; -$358k | $434k; -$323k |
| POPs (with broadband), level, tier | 5 (5), L2, T2 | 4 (3), L2, T3 | 2 (1), L1, T3 | 2 (2), L1, T3 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 0 / 0; 0, 0 |
| Served Gbps | 3,963 | 5,306 | 570 | 1,139 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 0 (0), $0k | 0 (0), $0k |
| Classic customers | 9 | 8 | 2 | 4 |
| Transit customers (Gbps), a month | 0 (0), $0k | 17 (3,640), $9k | 0 (0), $0k | 0 (0), $0k |
| Prospects (signed / declined) | 0 (0 / 0) | 18 (18 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 7 (6) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 0; 1 (sad 1) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 6 (10%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 97; 0 (0) | 78; 2 (6) | 26; 0 (0) | 43; 0 (0) |
| Traffic: exchanges / PNIs / transit | 34% / 0% / 65.4% | 30.7% / 2.9% / 66.2% | 14.8% / 0% / 85.2% | 16.5% / 0% / 83.5% |
| Market events in the year | 0 | 32 | 0 | 0 |
| Capacity sales in the year | 0 | 0 | 0 | 0 |
| Player actions in the year | 110 | 127 | 35 | 47 |

**Year 3**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $35.4M | $19.0M | $3.3M | $924k |
| Revenue in the year | $42.5M | $32.2M | $4.4M | $3.4M |
| … eyeballs | $39.5M (93%) | $28.7M (89%) | $2.7M (62%) | $2.6M (76%) |
| … classic business customers | $3.0M (7%) | $2.9M (9%) | $1.5M (34%) | $685k (20%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $193k (4%) | $75k (2%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $118k | $78k |
| … transit customers | $0k (0%) | $575k (2%) | $0k (0%) | $65k (2%) |
| Running costs in the year | $11.0M | $9.6M | $1.3M | $2.1M |
| … transit bill | $2.6M | $2.6M | $444k | $538k |
| … links, fiber, optics | $1.0M | $793k | $39k | $44k |
| … POPs and routers | $1.9M | $1.8M | $412k | $1.3M |
| … exchanges and PNIs | $4.2M | $3.7M | $331k | $178k |
| … loans | $0k | $0k | $2k | $48k |
| Running profit; builds and one-offs | $31.4M; -$2.6M | $22.6M; -$6.1M | $3.1M; -$1.3M | $1.3M; -$1.2M |
| POPs (with broadband), level, tier | 54 (54), L10, T2 | 46 (45), L9, T2 | 6 (2), L3, T2 | 4 (2), L2, T3 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 1,093 / 0; 0, 0 | 1,053 / 0; 0, 0 |
| Served Gbps | 45,871 | 47,471 | 5,330 | 5,777 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 36 (20,100), $42k | 8 (6,000), $16k |
| Classic customers | 40 | 25 | 15 | 8 |
| Transit customers (Gbps), a month | 0 (0), $0k | 52 (18,100), $66k | 0 (0), $0k | 11 (3,240), $7k |
| Prospects (signed / declined) | 0 (0 / 0) | 26 (25 / 0) | 0 (0 / 0) | 19 (19 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 4 (3) / 7 (6) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 1; 0 | 0; 0 | 0; 13 (sad 13) |
| Price cuts started (deepest) | 0 (0%) | 3 (10%) | 0 (0%) | 5 (10%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 635; 0 (0) | 549; 34 (34) | 46; 0 (0) | 43; 3 (3) |
| Traffic: exchanges / PNIs / transit | 45.7% / 0% / 54% | 37.4% / 9.4% / 52.6% | 23.4% / 0% / 76.6% | 13.7% / 2.5% / 83.8% |
| Market events in the year | 0 | 41 | 0 | 37 |
| Capacity sales in the year | 0 | 0 | 45 | 8 |
| Player actions in the year | 344 | 375 | 44 | 48 |

**Year 5**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $186M | $144M | $8.7M | $656k |
| Revenue in the year | $116M | $114M | $7.6M | $5.1M |
| … eyeballs | $108M (93%) | $102M (90%) | $2.7M (35%) | $2.7M (53%) |
| … classic business customers | $7.6M (7%) | $10.6M (9%) | $2.9M (38%) | $1.3M (26%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $2.1M (27%) | $957k (19%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $76k | $104k |
| … transit customers | $0k (0%) | $1.0M (1%) | $0k (0%) | $171k (3%) |
| Running costs in the year | $27.9M | $31.0M | $2.3M | $3.9M |
| … transit bill | $8.7M | $10.5M | $919k | $936k |
| … links, fiber, optics | $1.9M | $1.9M | $223k | $279k |
| … POPs and routers | $3.7M | $4.3M | $747k | $2.0M |
| … exchanges and PNIs | $10.0M | $11.0M | $343k | $363k |
| … loans | $0k | $0k | $0k | $205k |
| Running profit; builds and one-offs | $87.9M; $485k | $82.6M; -$2.2M | $5.3M; -$2.6M | $1.2M; -$3.6M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 6 (2), L3, T2 | 7 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 4,867 / 0; 0, 0 | 4,664 / 0; 0, 0 |
| Served Gbps | 81,451 | 118,822 | 9,502 | 12,013 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 119 (108,300), $242k | 73 (60,300), $173k |
| Classic customers | 50 | 40 | 31 | 16 |
| Transit customers (Gbps), a month | 0 (0), $0k | 64 (24,180), $92k | 0 (0), $0k | 22 (6,840), $15k |
| Prospects (signed / declined) | 0 (0 / 0) | 3 (3 / 0) | 0 (0 / 0) | 2 (2 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 1 (1) / 2 (2) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 0; 2 (sad 1, peer 1) | 0; 0 | 2; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 743; 0 (0) | 722; 42 (42) | 45; 0 (0) | 43; 3 (3) |
| Traffic: exchanges / PNIs / transit | 35.4% / 0% / 64.5% | 31.5% / 7.1% / 61.1% | 17.8% / 0% / 79.8% | 13.7% / 3.7% / 82.6% |
| Market events in the year | 0 | 8 | 0 | 4 |
| Capacity sales in the year | 0 | 0 | 75 | 72 |
| Player actions in the year | 62 | 201 | 65 | 60 |

**Year 10**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $633M | $572M | $56.9M | $29.7M |
| Revenue in the year | $124M | $126M | $22.6M | $22.6M |
| … eyeballs | $112M (90%) | $109M (87%) | $4.3M (19%) | $2.7M (12%) |
| … classic business customers | $11.8M (10%) | $15.5M (12%) | $10.1M (45%) | $10.5M (46%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $8.2M (36%) | $9.0M (40%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $130k | $114k |
| … transit customers | $0k (0%) | $1.2M (1%) | $0k (0%) | $330k (1%) |
| Running costs in the year | $37.6M | $45.6M | $4.9M | $6.7M |
| … transit bill | $15.3M | $21.2M | $1.7M | $1.8M |
| … links, fiber, optics | $1.4M | $1.7M | $926k | $1.1M |
| … POPs and routers | $5.1M | $5.8M | $1.5M | $3.0M |
| … exchanges and PNIs | $12.3M | $13.3M | $619k | $737k |
| … loans | $0k | $0k | $0k | $0k |
| Running profit; builds and one-offs | $86.1M; $2.6M | $80.5M; -$693k | $17.7M; -$5.0M | $15.9M; -$4.2M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 14 (3), L3, T2 | 12 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 15,083 / 0; 0, 0 | 16,300 / 0; 0, 0 |
| Served Gbps | 109,077 | 147,822 | 16,856 | 22,943 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 327 (450,900), $721k | 320 (485,400), $785k |
| Classic customers | 87 | 66 | 50 | 41 |
| Transit customers (Gbps), a month | 0 (0), $0k | 59 (26,500), $104k | 0 (0), $0k | 31 (13,540), $27k |
| Prospects (signed / declined) | 0 (0 / 0) | 0 (0 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 1; 0 | 0; 0 | 3; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 694; 0 (0) | 663; 46 (46) | 53; 0 (0) | 43; 3 (3) |
| Traffic: exchanges / PNIs / transit | 22.4% / 0% / 77.6% | 16.5% / 7.5% / 75.9% | 12.9% / 0% / 58.2% | 10.1% / 5.1% / 55.9% |
| Market events in the year | 0 | 1 | 0 | 3 |
| Capacity sales in the year | 0 | 0 | 78 | 103 |
| Player actions in the year | 93 | 74 | 88 | 100 |

**Year 15**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $1055M | $973M | $97.3M | $76.6M |
| Revenue in the year | $122M | $123M | $28.9M | $27.3M |
| … eyeballs | $112M (92%) | $111M (90%) | $4.8M (17%) | $2.7M (10%) |
| … classic business customers | $10.0M (8%) | $11.2M (9%) | $12.8M (44%) | $13.7M (50%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $11.4M (39%) | $10.4M (38%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $70k | $17k |
| … transit customers | $0k (0%) | $1.7M (1%) | $0k (0%) | $526k (2%) |
| Running costs in the year | $40.1M | $46.1M | $8.3M | $9.6M |
| … transit bill | $16.2M | $20.4M | $2.2M | $2.9M |
| … links, fiber, optics | $1.1M | $1.3M | $3.0M | $2.3M |
| … POPs and routers | $5.9M | $6.9M | $2.2M | $3.6M |
| … exchanges and PNIs | $13.3M | $13.8M | $758k | $729k |
| … loans | $0k | $0k | $0k | $0k |
| Running profit; builds and one-offs | $82.0M; -$1.0M | $77.3M; -$271k | $20.6M; -$2.1M | $17.7M; -$2.9M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 20 (4), L3, T2 | 16 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 21,641 / 0; 2, 1 | 22,472 / 0; 1, 1 |
| Served Gbps | 124,936 | 164,909 | 21,240 | 40,173 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 394 (761,400), $960k | 383 (814,600), $931k |
| Classic customers | 121 | 78 | 67 | 63 |
| Transit customers (Gbps), a month | 0 (0), $0k | 59 (42,080), $147k | 0 (0), $0k | 44 (27,800), $49k |
| Prospects (signed / declined) | 0 (0 / 0) | 3 (3 / 0) | 0 (0 / 0) | 10 (10 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 1; 3 (sad 2, cheap 1) | 0; 0 | 4; 7 (cheap 7) |
| Price cuts started (deepest) | 0 (0%) | 1 (10%) | 0 (0%) | 4 (10%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 694; 0 (0) | 663; 46 (46) | 65; 0 (0) | 43; 3 (3) |
| Traffic: exchanges / PNIs / transit | 23.2% / 0% / 76.7% | 16.1% / 7.4% / 76.2% | 11.2% / 0% / 43.7% | 9.2% / 7.2% / 51.6% |
| Market events in the year | 0 | 8 | 0 | 25 |
| Capacity sales in the year | 0 | 0 | 76 | 61 |
| Player actions in the year | 141 | 108 | 85 | 117 |

### Chicago, seed 3, Selective

**Year 1**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $344k | $647k | $603k | $424k |
| Revenue in the year | $1.7M | $1.8M | $689k | $670k |
| … eyeballs | $1.4M (87%) | $1.3M (75%) | $578k (84%) | $549k (82%) |
| … classic business customers | $212k (13%) | $431k (24%) | $111k (16%) | $121k (18%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $0k (0%) | $0k (0%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $0k | $0k |
| … transit customers | $0k (0%) | $20k (1%) | $0k (0%) | $0k (0%) |
| Running costs in the year | $431k | $811k | $149k | $149k |
| … transit bill | $72k | $154k | $32k | $33k |
| … links, fiber, optics | $103k | $138k | $1k | $0k |
| … POPs and routers | $172k | $203k | $45k | $41k |
| … exchanges and PNIs | $85k | $243k | $36k | $33k |
| … loans | $0k | $30k | $35k | $42k |
| Running profit; builds and one-offs | $1.2M; -$1.1M | $969k; -$1.2M | $540k; -$478k | $522k; -$458k |
| POPs (with broadband), level, tier | 9 (9), L3, T2 | 7 (6), L3, T2 | 2 (2), L1, T3 | 2 (2), L1, T3 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 0 / 0; 0, 0 |
| Served Gbps | 2,524 | 3,762 | 828 | 764 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 0 (0), $0k | 0 (0), $0k |
| Classic customers | 5 | 12 | 9 | 11 |
| Transit customers (Gbps), a month | 0 (0), $0k | 7 (1,500), $4k | 0 (0), $0k | 0 (0), $0k |
| Prospects (signed / declined) | 0 (0 / 0) | 8 (8 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 1 (1) / 8 (5) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 0; 1 (sad 1) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 112; 0 (0) | 84; 5 (5) | 40; 0 (0) | 38; 0 (0) |
| Traffic: exchanges / PNIs / transit | 34.9% / 0% / 59.7% | 33.7% / 3.2% / 59% | 16.7% / 0% / 83.3% | 14.4% / 0% / 85.6% |
| Market events in the year | 0 | 18 | 0 | 0 |
| Capacity sales in the year | 0 | 0 | 0 | 0 |
| Player actions in the year | 133 | 141 | 44 | 43 |

**Year 3**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $32.7M | $33.2M | $1.6M | $2.9M |
| Revenue in the year | $40.9M | $42.1M | $5.6M | $4.6M |
| … eyeballs | $39.9M (97%) | $39.1M (93%) | $3.2M (58%) | $3.2M (70%) |
| … classic business customers | $1.0M (3%) | $2.4M (6%) | $873k (16%) | $973k (21%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $1.5M (27%) | $357k (8%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $171k | $181k |
| … transit customers | $0k (0%) | $601k (1%) | $0k (0%) | $41k (1%) |
| Running costs in the year | $12.3M | $15.6M | $2.2M | $1.9M |
| … transit bill | $3.8M | $4.8M | $342k | $371k |
| … links, fiber, optics | $1.0M | $1.3M | $139k | $83k |
| … POPs and routers | $2.1M | $2.4M | $938k | $402k |
| … exchanges and PNIs | $3.9M | $5.0M | $523k | $513k |
| … loans | $0k | $441k | $230k | $429k |
| Running profit; builds and one-offs | $28.6M; -$2.9M | $26.5M; $88k | $3.3M; -$2.4M | $2.7M; -$1.5M |
| POPs (with broadband), level, tier | 57 (57), L10, T2 | 57 (56), L10, T2 | 7 (2), L3, T2 | 7 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 3,608 / 0; 0, 0 | 3,703 / 0; 0, 0 |
| Served Gbps | 36,310 | 56,411 | 2,904 | 4,932 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 66 (66,300), $237k | 48 (31,800), $139k |
| Classic customers | 35 | 32 | 20 | 19 |
| Transit customers (Gbps), a month | 0 (0), $0k | 43 (16,200), $69k | 0 (0), $0k | 5 (1,300), $3k |
| Prospects (signed / declined) | 0 (0 / 0) | 18 (17 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 15 (15) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 0; 1 (peer 1) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 4 (10%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 662; 0 (0) | 636; 39 (39) | 33; 0 (0) | 30; 3 (3) |
| Traffic: exchanges / PNIs / transit | 36.7% / 0% / 63% | 33% / 7% / 59.7% | 24.9% / 0% / 75.1% | 17.6% / 9.8% / 71.5% |
| Market events in the year | 0 | 38 | 0 | 0 |
| Capacity sales in the year | 0 | 0 | 84 | 56 |
| Player actions in the year | 362 | 405 | 56 | 54 |

**Year 5**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $182M | $180M | $12.8M | $11.3M |
| Revenue in the year | $115M | $121M | $11.1M | $10.0M |
| … eyeballs | $112M (97%) | $111M (92%) | $3.2M (29%) | $3.2M (33%) |
| … classic business customers | $3.0M (3%) | $8.5M (7%) | $3.0M (27%) | $1.7M (17%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $4.8M (44%) | $5.0M (50%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $276k | $76k |
| … transit customers | $0k (0%) | $1.1M (1%) | $0k (0%) | $46k (0%) |
| Running costs in the year | $26.5M | $34.3M | $3.8M | $2.4M |
| … transit bill | $8.7M | $11.6M | $873k | $603k |
| … links, fiber, optics | $1.7M | $2.1M | $371k | $397k |
| … POPs and routers | $3.6M | $4.4M | $1.3M | $769k |
| … exchanges and PNIs | $9.0M | $11.1M | $550k | $606k |
| … loans | $0k | $1.4M | $664k | $0k |
| Running profit; builds and one-offs | $88.9M; -$510k | $86.6M; $3.0M | $7.3M; -$1.4M | $7.5M; -$2.9M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 9 (2), L3, T2 | 8 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 7,132 / 0; 0, 0 | 6,303 / 0; 0, 0 |
| Served Gbps | 74,258 | 103,973 | 6,858 | 6,392 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 153 (160,200), $478k | 149 (172,600), $493k |
| Classic customers | 60 | 39 | 34 | 23 |
| Transit customers (Gbps), a month | 0 (0), $0k | 54 (22,690), $91k | 0 (0), $0k | 5 (1,500), $4k |
| Prospects (signed / declined) | 0 (0 / 0) | 2 (2 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 3 (3) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 0; 3 (cheap 1, odd 1, peer 1) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 763; 0 (0) | 729; 48 (48) | 33; 0 (0) | 29; 3 (3) |
| Traffic: exchanges / PNIs / transit | 36.5% / 0% / 63.3% | 30.5% / 6.8% / 62.3% | 16.6% / 0% / 67.7% | 13% / 12.9% / 71.2% |
| Market events in the year | 0 | 8 | 0 | 0 |
| Capacity sales in the year | 0 | 0 | 74 | 105 |
| Player actions in the year | 73 | 69 | 64 | 84 |

**Year 10**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $634M | $629M | $75.4M | $74.4M |
| Revenue in the year | $123M | $131M | $25.9M | $25.6M |
| … eyeballs | $116M (94%) | $113M (87%) | $3.2M (12%) | $3.2M (13%) |
| … classic business customers | $7.0M (6%) | $16.0M (12%) | $8.8M (34%) | $3.4M (13%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $13.9M (54%) | $18.8M (74%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $50k | $0k |
| … transit customers | $0k (0%) | $1.3M (1%) | $0k (0%) | $114k (0%) |
| Running costs in the year | $35.0M | $40.9M | $6.2M | $5.0M |
| … transit bill | $14.3M | $17.4M | $1.8M | $1.4M |
| … links, fiber, optics | $1.3M | $1.5M | $1.4M | $1.5M |
| … POPs and routers | $4.6M | $5.3M | $1.8M | $1.3M |
| … exchanges and PNIs | $11.1M | $13.1M | $1.0M | $819k |
| … loans | $0k | $0k | $0k | $0k |
| Running profit; builds and one-offs | $88.0M; $1.8M | $89.9M; $110k | $19.7M; -$3.4M | $20.5M; -$2.7M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 15 (2), L3, T2 | 14 (2), L3, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 15,002 / 0; 0, 1 | 15,490 / 0; 0, 1 |
| Served Gbps | 94,658 | 139,720 | 12,901 | 11,774 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 350 (525,500), $1.2M | 368 (570,400), $1.6M |
| Classic customers | 85 | 68 | 60 | 44 |
| Transit customers (Gbps), a month | 0 (0), $0k | 51 (27,100), $113k | 0 (0), $0k | 6 (3,400), $10k |
| Prospects (signed / declined) | 0 (0 / 0) | 3 (3 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 0 | 3; 4 (cheap 3, acq 1) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 714; 0 (0) | 685; 49 (49) | 33; 0 (0) | 29; 3 (3) |
| Traffic: exchanges / PNIs / transit | 23.2% / 0% / 76.7% | 17.2% / 7.7% / 74.8% | 13.5% / 0% / 48.3% | 12% / 11.9% / 64.2% |
| Market events in the year | 0 | 11 | 0 | 0 |
| Capacity sales in the year | 0 | 0 | 77 | 90 |
| Player actions in the year | 72 | 174 | 88 | 98 |

**Year 15**

| | main global | v2 global | main broker | v2 broker |
|---|--:|--:|--:|--:|
| Cash at year end | $1059M | $1048M | $65.4M | $90.7M |
| Revenue in the year | $124M | $127M | $27.3M | $35.8M |
| … eyeballs | $115M (93%) | $113M (90%) | $5.0M (18%) | $4.0M (11%) |
| … classic business customers | $8.6M (7%) | $11.9M (9%) | $9.6M (35%) | $10.4M (29%) |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $12.7M (46%) | $20.8M (58%) |
| … IRU prices paid up front (cash, apart) | $0k | $0k | $208k | $36k |
| … transit customers | $0k (0%) | $1.2M (1%) | $0k (0%) | $498k (1%) |
| Running costs in the year | $43.0M | $46.5M | $11.9M | $12.4M |
| … transit bill | $20.5M | $21.7M | $2.8M | $3.7M |
| … links, fiber, optics | $942k | $1.1M | $4.8M | $4.8M |
| … POPs and routers | $5.7M | $6.7M | $2.8M | $2.1M |
| … exchanges and PNIs | $12.3M | $13.4M | $1.4M | $1.7M |
| … loans | $0k | $0k | $0k | $0k |
| Running profit; builds and one-offs | $80.8M; $1.8M | $80.0M; $758k | $15.4M; -$4.7M | $23.4M; -$4.0M |
| POPs (with broadband), level, tier | 80 (80), L13, T2 | 80 (79), L13, T2 | 21 (3), L4, T2 | 21 (3), L4, T2 |
| Own fiber dug km / IRU km; own cables, seats | 0 / 0; 0, 0 | 0 / 0; 0, 0 | 21,896 / 0; 2, 2 | 21,510 / 0; 2, 2 |
| Served Gbps | 123,224 | 147,666 | 23,761 | 39,086 |
| Capacity customers (Gbps sold), a month | 0 (0), $0k | 0 (0), $0k | 415 (837,600), $1.1M | 455 (913,200), $1.7M |
| Classic customers | 119 | 74 | 76 | 71 |
| Transit customers (Gbps), a month | 0 (0), $0k | 43 (26,200), $97k | 0 (0), $0k | 18 (20,200), $43k |
| Prospects (signed / declined) | 0 (0 / 0) | 0 (0 / 0) | 0 (0 / 0) | 1 (1 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 0 (0) | 0 (0) / 1 (1) |
| Haggles; transit customers gone | 0; 0 | 4; 2 (cheap 2) | 0; 0 | 0; 0 |
| Price cuts started (deepest) | 0 (0%) | 0 (0%) | 0 (0%) | 0 (0%) |
| Notices / disputes / grudges | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Sessions; PNIs up (shared) | 714; 0 (0) | 697; 53 (53) | 56; 0 (0) | 45; 4 (4) |
| Traffic: exchanges / PNIs / transit | 23.1% / 0% / 76.8% | 18.2% / 7.6% / 74.1% | 16.1% / 0% / 54.3% | 18.3% / 9.5% / 48.5% |
| Market events in the year | 0 | 7 | 0 | 2 |
| Capacity sales in the year | 0 | 0 | 114 | 82 |
| Player actions in the year | 144 | 75 | 97 | 104 |

### v2, Selective against Open, year 5

| | global fra Sel. | global fra Open | global chi Sel. | global chi Open | broker fra Sel. | broker fra Open | broker chi Sel. | broker chi Open |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| Cash at year end | $144M | $154M | $180M | $175M | $656k | $9.8M | $11.3M | $9.9M |
| Revenue in the year | $114M | $109M | $121M | $120M | $5.1M | $10.1M | $10.0M | $9.2M |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $0k (0%) | $0k (0%) | $957k (19%) | $3.3M (33%) | $5.0M (50%) | $4.1M (45%) |
| … transit customers | $1.0M (1%) | $904k (1%) | $1.1M (1%) | $813k (1%) | $171k (3%) | $179k (2%) | $46k (0%) | $24k (0%) |
| … transit bill | $10.5M | $8.4M | $11.6M | $11.1M | $936k | $996k | $603k | $629k |
| Served Gbps | 118,822 | 91,543 | 103,973 | 100,796 | 12,013 | 13,971 | 6,392 | 6,788 |
| Transit customers (Gbps), a month | 64 (24,180), $92k | 57 (21,840), $83k | 54 (22,690), $91k | 45 (18,780), $66k | 22 (6,840), $15k | 21 (6,440), $16k | 5 (1,500), $4k | 2 (800), $2k |
| Prospects (signed / declined) | 3 (3 / 0) | 1 (2 / 0) | 2 (2 / 0) | 3 (3 / 0) | 2 (2 / 0) | 0 (0 / 0) | 0 (0 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 1 (1) / 2 (2) | 0 (0) / 1 (1) | 3 (3) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 0 (0) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 0; 2 (sad 1, peer 1) | 1; 0 | 0; 3 (cheap 1, odd 1, peer 1) | 1; 6 (cheap 1, sad 1, peer 4) | 2; 0 | 2; 0 | 0; 0 | 0; 0 |
| Sessions; PNIs up (shared) | 722; 42 (42) | 735; 48 (48) | 729; 48 (48) | 751; 50 (50) | 43; 3 (3) | 70; 6 (6) | 29; 3 (3) | 33; 3 (3) |
| Traffic: exchanges / PNIs / transit | 31.5% / 7.1% / 61.1% | 31.7% / 7.8% / 60.4% | 30.5% / 6.8% / 62.3% | 30.4% / 6.1% / 62.8% | 13.7% / 3.7% / 82.6% | 31.3% / 7.6% / 59.8% | 13% / 12.9% / 71.2% | 13.1% / 12.8% / 69.6% |
| Market events in the year | 8 | 3 | 8 | 11 | 4 | 3 | 0 | 0 |
| Player actions in the year | 201 | 117 | 69 | 70 | 60 | 58 | 84 | 64 |

### v2, Selective against Open, year 15

| | global fra Sel. | global fra Open | global chi Sel. | global chi Open | broker fra Sel. | broker fra Open | broker chi Sel. | broker chi Open |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| Cash at year end | $973M | $1018M | $1048M | $1065M | $76.6M | $112M | $90.7M | $56.8M |
| Revenue in the year | $123M | $125M | $127M | $131M | $27.3M | $43.6M | $35.8M | $25.2M |
| … capacity sold (waves, pairs, deals) | $0k (0%) | $0k (0%) | $0k (0%) | $0k (0%) | $10.4M (38%) | $28.2M (65%) | $20.8M (58%) | $11.7M (46%) |
| … transit customers | $1.7M (1%) | $1.2M (1%) | $1.2M (1%) | $943k (1%) | $526k (2%) | $588k (1%) | $498k (1%) | $138k (1%) |
| … transit bill | $20.4M | $19.0M | $21.7M | $21.5M | $2.9M | $3.1M | $3.7M | $1.8M |
| Served Gbps | 164,909 | 169,745 | 147,666 | 171,144 | 40,173 | 37,564 | 39,086 | 20,430 |
| Transit customers (Gbps), a month | 59 (42,080), $147k | 46 (33,880), $103k | 43 (26,200), $97k | 36 (23,700), $79k | 44 (27,800), $49k | 41 (24,900), $49k | 18 (20,200), $43k | 6 (4,400), $11k |
| Prospects (signed / declined) | 3 (3 / 0) | 3 (3 / 0) | 0 (0 / 0) | 1 (1 / 0) | 10 (10 / 0) | 6 (6 / 0) | 1 (1 / 0) | 0 (0 / 0) |
| Peering / PNI requests (yes) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 2 (2) | 0 (0) / 0 (0) | 0 (0) / 0 (0) | 0 (0) / 1 (1) | 0 (0) / 0 (0) |
| Haggles; transit customers gone | 1; 3 (sad 2, cheap 1) | 3; 3 (sad 1, cheap 1, odd 1) | 4; 2 (cheap 2) | 4; 3 (cheap 2, acq 1) | 4; 7 (cheap 7) | 2; 3 (sad 2, cheap 1) | 0; 0 | 0; 0 |
| Sessions; PNIs up (shared) | 663; 46 (46) | 690; 54 (54) | 697; 53 (53) | 712; 55 (55) | 43; 3 (3) | 66; 7 (7) | 45; 4 (4) | 33; 3 (3) |
| Traffic: exchanges / PNIs / transit | 16.1% / 7.4% / 76.2% | 17.1% / 7.5% / 75.1% | 18.2% / 7.6% / 74.1% | 17.2% / 7.5% / 75% | 9.2% / 7.2% / 51.6% | 10.9% / 6.8% / 40.8% | 18.3% / 9.5% / 48.5% | 8.7% / 8.8% / 45.9% |
| Market events in the year | 8 | 9 | 7 | 11 | 25 | 13 | 2 | 0 |
| Player actions in the year | 108 | 75 | 75 | 96 | 117 | 106 | 104 | 103 |

### Every game by year: actions / market events / capacity share of revenue

| Game | Y1 | Y2 | Y3 | Y4 | Y5 | Y6 | Y7 | Y8 | Y9 | Y10 | Y11 | Y12 | Y13 | Y14 | Y15 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| main-broker-chi-s3-selective | 44 / 0 / 0% | 56 / 0 / 1% | 56 / 0 / 27% | 56 / 0 / 45% | 64 / 0 / 44% | 101 / 0 / 46% | 101 / 0 / 46% | 84 / 0 / 50% | 76 / 0 / 50% | 88 / 0 / 54% | 93 / 0 / 52% | 101 / 0 / 52% | 113 / 0 / 45% | 80 / 0 / 47% | 97 / 0 / 46% |
| main-broker-fra-s7-selective | 35 / 0 / 0% | 37 / 0 / 0% | 44 / 0 / 4% | 48 / 0 / 12% | 65 / 0 / 27% | 66 / 0 / 34% | 70 / 0 / 39% | 87 / 0 / 41% | 78 / 0 / 37% | 88 / 0 / 36% | 74 / 0 / 37% | 81 / 0 / 39% | 128 / 0 / 38% | 74 / 0 / 41% | 85 / 0 / 39% |
| main-global-chi-s3-selective | 133 / 0 / 0% | 267 / 0 / 0% | 362 / 0 / 0% | 300 / 0 / 0% | 73 / 0 / 0% | 75 / 0 / 0% | 183 / 0 / 0% | 71 / 0 / 0% | 63 / 0 / 0% | 72 / 0 / 0% | 153 / 0 / 0% | 86 / 0 / 0% | 72 / 0 / 0% | 49 / 0 / 0% | 144 / 0 / 0% |
| main-global-fra-s7-selective | 110 / 0 / 0% | 289 / 0 / 0% | 344 / 0 / 0% | 348 / 0 / 0% | 62 / 0 / 0% | 82 / 0 / 0% | 120 / 0 / 0% | 59 / 0 / 0% | 145 / 0 / 0% | 93 / 0 / 0% | 64 / 0 / 0% | 78 / 0 / 0% | 64 / 0 / 0% | 164 / 0 / 0% | 141 / 0 / 0% |
| v2-broker-chi-s3-open | 42 / 0 / 0% | 40 / 5 / 0% | 39 / 0 / 5% | 62 / 0 / 28% | 64 / 0 / 45% | 67 / 1 / 52% | 77 / 0 / 59% | 76 / 0 / 65% | 68 / 4 / 66% | 78 / 0 / 66% | 70 / 0 / 62% | 84 / 2 / 56% | 67 / 0 / 51% | 90 / 3 / 49% | 103 / 0 / 46% |
| v2-broker-chi-s3-selective | 43 / 0 / 0% | 42 / 8 / 0% | 54 / 0 / 8% | 56 / 0 / 39% | 84 / 0 / 50% | 77 / 3 / 54% | 96 / 0 / 52% | 81 / 0 / 67% | 86 / 0 / 74% | 98 / 0 / 74% | 95 / 1 / 70% | 82 / 4 / 65% | 112 / 17 / 61% | 137 / 10 / 60% | 104 / 2 / 58% |
| v2-broker-fra-s7-open | 32 / 0 / 0% | 44 / 16 / 0% | 66 / 14 / 8% | 62 / 5 / 27% | 58 / 3 / 33% | 71 / 8 / 35% | 67 / 2 / 39% | 76 / 4 / 39% | 72 / 4 / 42% | 61 / 3 / 43% | 91 / 7 / 48% | 93 / 8 / 64% | 102 / 8 / 64% | 108 / 17 / 66% | 106 / 13 / 65% |
| v2-broker-fra-s7-selective | 47 / 0 / 0% | 104 / 45 / 0% | 48 / 37 / 2% | 30 / 12 / 10% | 60 / 4 / 19% | 70 / 5 / 31% | 106 / 8 / 42% | 90 / 6 / 44% | 65 / 4 / 44% | 100 / 3 / 40% | 109 / 5 / 39% | 111 / 10 / 38% | 96 / 16 / 37% | 101 / 14 / 36% | 117 / 25 / 38% |
| v2-global-chi-s3-open | 117 / 9 / 0% | 302 / 37 / 0% | 371 / 37 / 0% | 381 / 31 / 0% | 70 / 11 / 0% | 86 / 11 / 0% | 191 / 7 / 0% | 102 / 4 / 0% | 73 / 9 / 0% | 148 / 3 / 0% | 106 / 10 / 0% | 69 / 8 / 0% | 71 / 7 / 0% | 152 / 17 / 0% | 96 / 11 / 0% |
| v2-global-chi-s3-selective | 141 / 18 / 0% | 329 / 47 / 0% | 405 / 38 / 0% | 331 / 24 / 0% | 69 / 8 / 0% | 45 / 2 / 0% | 92 / 6 / 0% | 72 / 3 / 0% | 65 / 5 / 0% | 174 / 11 / 0% | 73 / 16 / 0% | 223 / 19 / 0% | 134 / 9 / 0% | 161 / 10 / 0% | 75 / 7 / 0% |
| v2-global-fra-s7-open | 145 / 49 / 0% | 281 / 44 / 0% | 368 / 43 / 0% | 319 / 19 / 0% | 117 / 3 / 0% | 70 / 8 / 0% | 155 / 15 / 0% | 111 / 9 / 0% | 90 / 13 / 0% | 104 / 20 / 0% | 57 / 8 / 0% | 64 / 2 / 0% | 61 / 7 / 0% | 64 / 6 / 0% | 75 / 9 / 0% |
| v2-global-fra-s7-selective | 127 / 32 / 0% | 248 / 35 / 0% | 375 / 41 / 0% | 361 / 20 / 0% | 201 / 8 / 0% | 89 / 8 / 0% | 70 / 6 / 0% | 81 / 2 / 0% | 58 / 3 / 0% | 74 / 1 / 0% | 113 / 7 / 0% | 116 / 5 / 0% | 71 / 7 / 0% | 59 / 4 / 0% | 108 / 8 / 0% |

### Run time a game year, seconds

| Game | Y1 | Y2 | Y3 | Y4 | Y5 | Y6 | Y7 | Y8 | Y9 | Y10 | Y11 | Y12 | Y13 | Y14 | Y15 | total |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| main-broker-chi-s3-selective | 11 | 13 | 13 | 12 | 16 | 18 | 60 | 22 | 23 | 23 | 24 | 43 | 32 | 31 | 30 | 371 |
| main-broker-fra-s7-selective | 11 | 9 | 13 | 12 | 11 | 14 | 68 | 19 | 20 | 22 | 25 | 39 | 24 | 23 | 29 | 339 |
| main-global-chi-s3-selective | 17 | 24 | 48 | 70 | 48 | 44 | 57 | 48 | 41 | 41 | 48 | 45 | 40 | 37 | 43 | 651 |
| main-global-fra-s7-selective | 18 | 25 | 49 | 70 | 47 | 45 | 50 | 44 | 47 | 43 | 40 | 42 | 37 | 42 | 44 | 643 |
| v2-broker-chi-s3-open | 11 | 10 | 13 | 13 | 14 | 18 | 21 | 60 | 20 | 22 | 21 | 24 | 25 | 26 | 36 | 334 |
| v2-broker-chi-s3-selective | 13 | 12 | 11 | 12 | 14 | 15 | 61 | 21 | 22 | 23 | 26 | 51 | 28 | 34 | 33 | 376 |
| v2-broker-fra-s7-open | 5 | 5 | 5 | 6 | 6 | 7 | 26 | 8 | 9 | 14 | 19 | 11 | 19 | 14 | 20 | 174 |
| v2-broker-fra-s7-selective | 13 | 14 | 13 | 14 | 15 | 17 | 23 | 22 | 23 | 78 | 22 | 34 | 34 | 25 | 27 | 374 |
| v2-global-chi-s3-open | 18 | 25 | 49 | 76 | 52 | 48 | 64 | 50 | 43 | 53 | 52 | 42 | 40 | 45 | 40 | 697 |
| v2-global-chi-s3-selective | 21 | 31 | 62 | 73 | 52 | 48 | 52 | 46 | 41 | 54 | 47 | 54 | 48 | 47 | 38 | 714 |
| v2-global-fra-s7-open | 19 | 26 | 51 | 70 | 56 | 48 | 54 | 51 | 42 | 46 | 42 | 41 | 37 | 36 | 37 | 656 |
| v2-global-fra-s7-selective | 18 | 23 | 47 | 74 | 65 | 55 | 51 | 45 | 39 | 41 | 44 | 45 | 39 | 38 | 38 | 662 |

## Findings

1. **The money mix follows the charter, and Wholesale does not change it.** Over 15 years a Global backbone earns
   88–95% from eyeballs, 5–11% from classic business customers and 1% or less from transit customers ($11–16M of
   $1.46–1.55B). A Cable broker earns 36–61% from capacity sold (38–65% in year 15), 22–45% from classic business
   customers, 16–21% from eyeballs (home and one to three big cities, $2.7–5M a year, flat) and 0–2% from transit
   customers ($1.2–3.7M of $211–290M). The broker's "classic" customers are mostly the ones its own dark fiber calls
   in: hyperscalers, sovereign networks, AI training, cloud gaming, cloud on-ramps. Of capacity, managed waves are
   about 60% (a broker's 600–800 waves and the market's renewals at market price), alien waves about 25%, pairs and
   deals the rest; IRU prices paid up front come to only $1.2–1.5M in 15 years.

2. **Selling transit loses money in both charters.** Transit customers pay $3.0–4.0 a Gbps a month to a Global
   backbone and $1.8–2.7 to a broker, while a Gbps over the player's own transit costs it $8–17 on average. Under
   Selective, v2's Global games carried 24–45 Tbps more than main (+20–48% in years 5, 10 and 15), paid $31–40M more transit over 15 years
   for $16M of transit customers' revenue, and ended with $11M (Chicago) and $82M (Frankfurt) less cash. For a broker,
   transit customers are 22–69% of all the traffic it carries in year 15 and 1–2% of its revenue; its transit bill moved
   by under $1M a year. The broker's other differences between main and v2 (cash −$21M in Frankfurt, +$25M in Chicago)
   are no bigger than Selective against Open in the same build ($77M against $112M, $91M against $57M): that is the
   capacity market's draws, not Wholesale.

3. **v2's market fizzles for the Global backbone, and barely starts for the broker.** Global v2 sees 28–45 market
   events a year on average in years 1–3 (12–22 prospects and 13–15 peering and PNI requests a year, 3–5 price cuts),
   10–15 in years 4–7 and 5–10 in years 8–15, by then mostly haggles and customers leaving at renewal; at most one price
   cut after year 5. The broker in Chicago saw 0–17 a year, 0 in most years; in Frankfurt a burst of 37–45 a year in
   years 2–3 under Selective (14–16 under Open: its first transit prospects at home), then 2–25, with a price cut now and
   then as it opens cities. In 12 games and 180 game-years: no notice, no dispute, no grudge, and no price cut deeper
   than 10%. What the broker has instead is the capacity market, which does not fizzle: 3–19 sales a year in years 1–3,
   54–98 a year from year 4 to 15, as demand grows 15% a year.

4. **The Global game goes quiet in year 5.** Every Global game reaches the last level (13) and the 80-POP plan by year
   4–5, then earns $115–131M a year, flat within a few percent for ten years, while cash piles up to about $1B by year
   15 with nothing to spend it on. The player's actions follow: 110–145 in year 1, 250–405 a year in years 2–4 (the
   build-out), then 45–225 (mostly 60–150), most of them signing classic offers (about 50 a year), optics and LAGs. Tier
   rank never moves: Tier 2 in every game from year 1 or 2 to year 15. Revenue stops growing while traffic does not:
   served traffic grows 39–66% from year 5 to 15, the transit bill with it, eyeball revenue not at all.

5. **The broker is the long game.** Its revenue grows every year of the 15 ($0.5–0.7M in year 1, $25–44M in year 15),
   its network keeps growing (16–21 POPs, 21,000–24,000 km of its own fiber dug), and its actions grow from 35–47 a year
   to 85–117. But it starts slow: $200k of cash, a 900 km dig costs $310k and takes 340 days, and transponders need
   800G routers at both ends ($90k and up a city). Its first capacity money comes in year 2 or 3, and capacity passes
   eyeballs in years 4–7. It lives on bank loans until then: with an earlier, looser loan rule one broker went bankrupt
   in year 4 on short loans' payments ($2M a year against $4M of revenue).

6. **Glass Baron asks for cables the market does not pay for.** Digging a land route pays 127–1,253% a year at the
   market's list prices (median 392%), so the broker digs land fiber all game. Its own subsea cables cost $19–55M and pay
   7–13% a year at list. By year 15 the brokers sell $0.9–2.3M a month of capacity (the win wants $1M) but own 0–3 cables
   landing on 0–2 continents (the win wants 5). Nothing in the market pulls a broker under the sea; the win does.

7. **The broker never levels up.** Levels count peak traffic, and capacity sold to carriers is not traffic, so brokers
   sit at level 3–4 from year 3 to year 15 (Global games reach 13 in year 4). Capacity deals from conferences open at
   level 3, so they come; much else that levels unlock stays locked for the whole game.

8. **Peering does not keep up.** In Global games the share of traffic leaving over transit rises from 58–69% in year 1
   to 74–77% in year 15, with about 700 exchange sessions; v2 adds 46–55 PNIs (every one requested and shared by the
   other side), carrying 7–8% of the traffic, and main has none (the plan never orders one). For a Global backbone, Open
   against Selective in v2 moves year 15 by a few points at most (cash within 5%, the same shares of traffic).

### What looks off, for fun or balance

- A Global game has nothing left to do after year 5: every level and the whole plan are done, revenue is flat, cash
  grows to $1B. Wholesale v2 adds no late-game pressure: its market thins to a few haggles a year, and its hostile half
  (notices, disputes, grudges) never fires for a player who does not provoke it.
- Transit customers are a loss-maker at the street price in both charters: they pay a quarter to a third of what a
  Gbps of the player's own transit costs, and bring a lot of traffic. A broker carries more transit customers' traffic
  than anything else and earns 1–2% from it.
- The broker's game is the capacity market, not Wholesale; and its win wants subsea cables that earn a tenth of what
  land fiber does.
- The broker's first two years are slow and fragile (one dig a year, loans), then it runs steadily for a decade.

Limits: one scripted plan per charter, two seeds and homes; the plan stops at 80 POPs and never buys a PNI, depeers,
sets a transit price or uses the intern's own PNI orders; the broker has broadband in at most a few cities by design.
A PNI request that needs a bigger router waits for the swap (3 were still refused in these runs).
Loan payments count as running costs, as the game books them.
