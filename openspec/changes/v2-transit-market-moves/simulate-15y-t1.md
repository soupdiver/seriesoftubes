# Fifteen years chasing Tier 1: the base game and Wholesale v2, Global backbone and Cable broker

The user's point: every player is a Tier 1 chaser, and every game pushes towards Tier 1. In all 27 scripted games so far
(`simulate-15y.md` and before) the player stayed Tier 2 and bought transit for ever, because `play-smart` never went for
the game's main goal: "Go transit-free: Tier 1! Peer with every Tier 1 over PNIs and cancel every transit port. Their
customers come along for free, so you only chase the networks nobody sells transit to." This reruns the same matrix with
a player that does. Measured on 2026-12-12 and 13.

## What ran

- **Builds.** main: `c821e8d8`, the base game. v2: branch `v2-t1` (all of v2, milestone 1; game code as on `v2-market`
  at `77a05814`), with the Wholesale mod. Both with Real optics.
- **Games.** Global backbone and Cable broker × main and v2 × Frankfurt seed 7 and Chicago seed 3, Selective peering
  (8 games), and v2 Global in Frankfurt under Open: 9 games of 15 years. Same seeds and setups as `simulate-15y.md`,
  whose games are the "before" in every comparison. None went bankrupt, none stalled, no page errors.
- **The player** is `scripts/play-smart.js --new home,seed,charter,mods,policy --years 15`, now with `--aim t1` as the
  default (`--aim t2` or `t3`: never chases Tier 1 and keeps buying transit, today's behaviour, for a later
  stay-where-you-are personality). Everything else plays as in `simulate-15y.md`. Chasing Tier 1 adds, in order:
  1. **The club.** Until the Tier 1s' own check (`peering_check`, `t1Club()`) says yes (10 POPs, POPs on 3 continents,
     1.5 Tbps served, 20 sessions and transit customers), it grows as before. A broker, which grows over land only,
     builds a POP in the biggest city of a new region by a leased wave every two months once it has 10 POPs.
  2. **A PNI with every Tier 1 at every shared POP** (`pniAll`, again every quarter for new POPs; one PNI with a paid
     network, Doitsche Telekomm, whose fee is per PNI until level 6), and the NOC intern's own PNI order on (every
     willing network where 25 Gbps would move). A Tier 1 we share no POP with gets a POP in one of its cities.
  3. **Once every Tier 1's PNI is up**: `peerAll` at every exchange monthly, and a PNI with every network only transit
     reaches, the biggest first; where it says no, the game's reason is logged; where we have no POP, a POP there.
  4. **Transit cancelled city by city**, smallest transit traffic first. A city is cut only when it has two links to
     other POPs (else a second link first: one link is one fiber cut from an island), and its PNIs, exchange ports and
     links' spare capacity add up to 1.3× its transit traffic (else an augment on each of its Tier 1 PNIs, and it
     waits). A city with over 300 Gbps of transit is cut alone, smaller ones up to four at once. Each cut is watched two
     weeks: if the city, the network, or a city at most two links away falls under 97% served, the port goes back and
     the city waits 60 days (doubling after each failure, a year at most). The last city only once 99.9% of the internet
     is reached without transit (the game's `reachSolo() > 0.999`). The intern keeps twice the traffic (not 1.5×) on
     PNIs and exchange ports once cutting starts. A transit-free city that later falls under 97% gets augments on its
     full PNIs if it is still at 90% or more, else transit back (and the 60-day wait).
  5. **v2 only: content under 17%.** Restrictive Tier 1s peer at up to 2:1 (`txCond`), and what we send them grows with
     our content share (`txMyMix()`): at 20% a Global network is over 2:1. Chasing Tier 1, it signs no content customer
     (hosting, streaming, cloud gaming, metaverse, GPU, AI…) and no content network's transit while content is 17% or
     more. An early run without this rule was depeered by every restrictive Tier 1 in year 7–8 (ratio notices, then
     disputes), which took 18% of its reach away.
  6. **The broker follows its own goals**: while its own cables land on fewer than five continents (Glass Baron, and
     before it "a cable of its own" and "cables on four continents"), a cable to a new continent comes first, whatever
     it pays at list, once cash covers 1.2× its price.
  - Fixes on the way, all charters: a POP built over the sea checks first that a leased wave to it is sold (before, a
    POP could be built and left with no link at all: 7 such island POPs in one game); a POP with no link gets one each
    month; a window left open (a win, say) is closed instead of stalling the game.
- **The records**: `scripts/lib/sim-year.js` as before, plus per year a `tier1` block: tier, the game's reason it is
  not Tier 1 (`t1Why()`), days at Tier 1, transit ports and cities, reach and reach without transit, and each Tier 1
  over how many PNIs (paid or not). Transit bill, traffic shares (transit, exchanges, PNIs) and transit customers'
  revenue were there already. Raw files: `/private/tmp/claude-501/s/236215738772/scratchpad/sim-final/`
  (`<build>-<charter>-<home>-s<seed>-<policy>.json`, `.log`, `all.json`, `tables-t1.md`).
- **Run time** on the build box, 9 games at once: a Global game 18–22 minutes (1,089–1,340 s; 8–10 s in year 1,
  75–100 s a year from year 4, up to 166 s late: about twice `simulate-15y.md`'s, from ~950 PNIs and 400–700 actions a
  year), a broker 3.5–7 minutes (214–404 s). The brokers were rerun alone after two fixes to the cable rule (new continents counted
  once each, cables still being laid counted); the Global games are from play-smart at `95f7a802`, which plays them as
  the final commit does (later commits touch only cable and missing-Tier-1 rules, which no Global game reached).

## Headline

Tier by year 3, 5, 10 and 15; money for the year, before = the same game in `simulate-15y.md`.

| Game | Tier Y3 / Y5 / Y10 / Y15 | First Tier 1 | Days Tier 1 | Transit cities Y15 | Transit bill Y5 / Y15 (before) | Profit Y15 (before) | Transit customers Y15 | Cash Y15 (before) |
|---|---|---|--:|--:|---|---|--:|---|
| main-broker-chi-s3-selective | T2 / T2 / T2 / T2 | never | 0 | 6 | $873k / $405k ($873k / $2.8M) | $35.7M ($15.4M) | $0k | $67.1M ($65.4M) |
| main-broker-fra-s7-selective | T2 / T2 / T2 / T2 | never | 0 | 8 | $919k / $513k ($919k / $2.2M) | $18.4M ($20.6M) | $0k | $39.1M ($97.3M) |
| main-global-chi-s3-selective | T2 / T2 / T2 / T2 | never | 0 | 32 | $3.9M / $6.6M ($8.7M / $20.5M) | $60.4M ($80.8M) | $0k | $898M ($1059M) |
| main-global-fra-s7-selective | T2 / T2 / T2 / T2 | never | 0 | 36 | $3.9M / $7.3M ($8.7M / $16.2M) | $71.0M ($82.0M) | $0k | $950M ($1055M) |
| v2-broker-chi-s3-selective | T2 / T2 / T2 / T2 | never | 0 | 10 | $370k / $1.4M ($603k / $3.7M) | $3.6M ($23.4M) | $1.6M | $16.8M ($90.7M) |
| v2-broker-fra-s7-selective | T3 / T2 / T2 / T2 | never | 0 | 12 | $952k / $1.5M ($936k / $2.9M) | $11.0M ($17.7M) | $1.6M | $7.6M ($76.6M) |
| v2-global-chi-s3-selective | T2 / T2 / T2 / T2 | never | 0 | 40 | $3.5M / $8.1M ($11.6M / $21.7M) | $68.3M ($80.0M) | $1.6M | $841M ($1048M) |
| v2-global-fra-s7-open | T2 / T2 / T2 / T2 | never | 0 | 31 | $4.2M / $4.9M ($8.4M / $19.0M) | $57.7M ($81.6M) | $1.8M | $811M ($1018M) |
| v2-global-fra-s7-selective | T2 / T2 / T2 / T2 | never | 0 | 30 | $3.6M / $5.8M ($10.5M / $20.4M) | $65.2M ($77.3M) | $2.1M | $858M ($973M) |

### Fifteen years of money, against simulate-15y.md's games

| Game | Revenue | Transit bill | Exchanges and PNIs | Running profit | Transit customers | Cash Y15 |
|---|---|---|---|---|---|---|
| main-broker-chi-s3-selective | $636M ($272M) | $7.4M ($22.1M) | $60.1M ($12.4M) | $381M ($187M) | $0k ($0k) | $67.1M ($65.4M) |
| main-broker-fra-s7-selective | $325M ($237M) | $10.2M ($19.7M) | $40.0M ($7.2M) | $164M ($177M) | $0k ($0k) | $39.1M ($97.3M) |
| main-global-chi-s3-selective | $1718M ($1482M) | $73.1M ($174M) | $289M ($133M) | $945M ($1056M) | $0k ($0k) | $898M ($1059M) |
| main-global-fra-s7-selective | $1685M ($1481M) | $71.1M ($166M) | $264M ($147M) | $998M ($1046M) | $0k ($0k) | $950M ($1055M) |
| v2-broker-chi-s3-selective | $370M ($290M) | $12.3M ($20.1M) | $76.6M ($10.7M) | $104M ($215M) | $12.8M ($1.8M) | $16.8M ($90.7M) |
| v2-broker-fra-s7-selective | $205M ($227M) | $12.7M ($21.3M) | $38.5M ($8.0M) | $56.6M ($140M) | $7.5M ($3.7M) | $7.6M ($76.6M) |
| v2-global-chi-s3-selective | $1572M ($1541M) | $53.4M ($205M) | $239M ($157M) | $900M ($1043M) | $17.4M ($15.6M) | $841M ($1048M) |
| v2-global-fra-s7-open | $1536M ($1456M) | $53.8M ($167M) | $236M ($145M) | $868M ($1018M) | $18.3M ($12.0M) | $811M ($1018M) |
| v2-global-fra-s7-selective | $1548M ($1474M) | $58.8M ($206M) | $236M ($156M) | $911M ($980M) | $19.9M ($15.8M) | $858M ($973M) |


### Global backbone, fifteen years by line of the books (before in brackets)

| Game | Eyeballs | Classic business | Transit customers | Transit bill | PNIs | Exchanges | POPs and routers | Links | Running profit | Cash Y15 |
|---|---|---|---|---|---|---|---|---|---|---|
| main-global-fra-s7-selective | $1480M ($1353M) | $204M ($128M) | $0M ($0M) | $71M ($166M) | $141M ($0M) | $124M ($147M) | $143M ($61M) | $169M ($19M) | $998M ($1046M) | $950M ($1055M) |
| v2-global-fra-s7-selective | $1435M ($1297M) | $93M ($160M) | $20M ($16M) | $59M ($206M) | $130M ($1M) | $106M ($155M) | $173M ($69M) | $129M ($21M) | $911M ($980M) | $858M ($973M) |
| v2-global-fra-s7-open | $1434M ($1305M) | $84M ($139M) | $18M ($12M) | $54M ($167M) | $134M ($1M) | $102M ($143M) | $218M ($64M) | $118M ($20M) | $868M ($1018M) | $811M ($1018M) |
| main-global-chi-s3-selective | $1486M ($1403M) | $232M ($79M) | $0M ($0M) | $73M ($174M) | $149M ($0M) | $140M ($133M) | $173M ($58M) | $195M ($17M) | $945M ($1056M) | $898M ($1059M) |
| v2-global-chi-s3-selective | $1435M ($1378M) | $119M ($147M) | $17M ($16M) | $53M ($205M) | $126M ($2M) | $113M ($156M) | $204M ($67M) | $132M ($21M) | $900M ($1043M) | $841M ($1048M) |

### Cable broker, fifteen years (before in brackets)

| Game | Capacity sold | Eyeballs | Classic business | Transit customers | Transit bill | Exchanges and PNIs | POPs and routers | Links and optics | Running profit | POPs Y15 | Own cables Y15 (continents) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| main-broker-fra-s7-selective | $114M ($86M) | $139M ($51M) | $72M ($101M) | $0M ($0M) | $10M ($20M) | $40M ($7M) | $47M ($17M) | $62M ($15M) | $164M ($177M) | 31 (20) | 0, one ordered in Y15 |
| v2-broker-fra-s7-selective | $73M ($84M) | $86M ($38M) | $39M ($102M) | $8M ($4M) | $13M ($21M) | $38M ($8M) | $66M ($36M) | $11M ($13M) | $57M ($140M) | 26 (16) | 0 |
| main-broker-chi-s3-selective | $356M ($129M) | $201M ($50M) | $79M ($93M) | $0M ($0M) | $7M ($22M) | $60M ($12M) | $74M ($23M) | $111M ($24M) | $381M ($187M) | 37 (21) | 3 (2), two more being laid |
| v2-broker-chi-s3-selective | $132M ($177M) | $197M ($46M) | $29M ($65M) | $13M ($2M) | $12M ($20M) | $77M ($11M) | $93M ($16M) | $82M ($25M) | $104M ($215M) | 36 (21) | 0 |

### Every game by year: player actions / market events

| Game | Y1 | Y2 | Y3 | Y4 | Y5 | Y6 | Y7 | Y8 | Y9 | Y10 | Y11 | Y12 | Y13 | Y14 | Y15 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| main-broker-chi-s3-selective | 44 / 0 | 56 / 0 | 56 / 0 | 56 / 0 | 64 / 0 | 377 / 0 | 335 / 0 | 210 / 0 | 209 / 0 | 247 / 0 | 251 / 0 | 201 / 0 | 194 / 0 | 148 / 0 | 192 / 0 |
| main-broker-fra-s7-selective | 35 / 0 | 37 / 0 | 44 / 0 | 48 / 0 | 65 / 0 | 66 / 0 | 70 / 0 | 123 / 0 | 249 / 0 | 197 / 0 | 156 / 0 | 270 / 0 | 208 / 0 | 218 / 0 | 174 / 0 |
| main-global-chi-s3-selective | 133 / 0 | 387 / 0 | 677 / 0 | 709 / 0 | 509 / 0 | 397 / 0 | 468 / 0 | 460 / 0 | 531 / 0 | 426 / 0 | 465 / 0 | 477 / 0 | 386 / 0 | 374 / 0 | 395 / 0 |
| main-global-fra-s7-selective | 110 / 0 | 461 / 0 | 608 / 0 | 687 / 0 | 456 / 0 | 470 / 0 | 458 / 0 | 382 / 0 | 484 / 0 | 404 / 0 | 433 / 0 | 429 / 0 | 440 / 0 | 383 / 0 | 420 / 0 |
| v2-broker-chi-s3-selective | 43 / 0 | 42 / 8 | 45 / 0 | 58 / 0 | 65 / 0 | 405 / 48 | 338 / 22 | 192 / 6 | 217 / 10 | 223 / 7 | 219 / 9 | 219 / 4 | 234 / 3 | 229 / 16 | 259 / 16 |
| v2-broker-fra-s7-selective | 47 / 0 | 96 / 31 | 50 / 8 | 20 / 2 | 38 / 4 | 44 / 4 | 44 / 9 | 83 / 11 | 249 / 54 | 185 / 8 | 174 / 35 | 148 / 21 | 119 / 16 | 302 / 31 | 198 / 7 |
| v2-global-chi-s3-selective | 141 / 18 | 413 / 46 | 656 / 45 | 694 / 37 | 584 / 19 | 426 / 9 | 367 / 9 | 440 / 0 | 406 / 7 | 363 / 1 | 371 / 1 | 347 / 12 | 412 / 5 | 434 / 23 | 590 / 41 |
| v2-global-fra-s7-open | 158 / 40 | 291 / 36 | 742 / 48 | 755 / 31 | 530 / 12 | 564 / 5 | 548 / 16 | 444 / 6 | 427 / 10 | 408 / 3 | 357 / 2 | 373 / 6 | 421 / 6 | 342 / 0 | 337 / 6 |
| v2-global-fra-s7-selective | 126 / 32 | 343 / 33 | 703 / 41 | 692 / 46 | 560 / 14 | 428 / 10 | 425 / 13 | 401 / 7 | 427 / 4 | 413 / 2 | 480 / 4 | 442 / 9 | 349 / 9 | 385 / 2 | 394 / 5 |

### The chase in the logs

From each game's log: when the club let it in, when every Tier 1's PNI was up, transit cuts, cuts put back at the
two-week watch (because of the city itself or the network / because of a city near it), transit put back later because
a transit-free city fell under 97% and an augment would not do, second links ordered or tried before a cut, POPs built
for reach or for a Tier 1, content customers and content networks' transit turned away (v2).

| Game | Club | Every Tier 1 PNI up | Cuts | Put back at the watch (city / near) | Put back later | Second links | POPs for reach | Content turned away |
|---|---|---|--:|--:|--:|--:|--:|--:|
| main-global-fra-s7-selective | Y2 Jun | Y2 Jul | 416 | 95 (18 / 77) | 301 | 305 | 13 | – |
| main-global-chi-s3-selective | Y2 May | Y2 Oct | 400 | 109 (29 / 80) | 272 | 348 | 14 | – |
| v2-global-fra-s7-selective | Y2 Sep | Y2 Oct | 403 | 129 (30 / 99) | 249 | 272 | 13 | 234 |
| v2-global-fra-s7-open | Y2 Aug | Y3 Mar | 369 | 83 (22 / 61) | 260 | 258 | 11 | 183 |
| v2-global-chi-s3-selective | Y2 Apr | Y2 Jun | 400 | 119 (48 / 71) | 274 | 374 | 35 | 242 |
| main-broker-fra-s7-selective | Y8 Nov | Y9 Jul | 72 | 29 (15 / 14) | 33 | 57 | 14 | – |
| main-broker-chi-s3-selective | Y6 Feb | Y6 Jul | 93 | 24 (10 / 14) | 50 | 126 | 18 | – |
| v2-broker-fra-s7-selective | Y9 May | Y9 Jun | 94 | 21 (4 / 17) | 32 | 21 | 14 | 42 |
| v2-broker-chi-s3-selective | Y6 Mar | Y6 May | 94 | 41 (24 / 17) | 46 | 136 | 20 | 80 |

## Findings

1. **No game reached Tier 1 in 15 years, and none got through the last step.** Every Global game met every condition
   but one by year 2–4: the club in year 2, a PNI with all ten Tier 1s in year 2–3 (Doitsche Telekomm paid until level
   6), 100% of the internet reached without transit by year 3 (year 4 in one), about 75% of its traffic over PNIs and
   7–11% over exchanges. The one left is "cancel every transit port", and there it stalls: at year-ends 21–27 of 80
   cities still buy transit at best, 30–40 in year 15, and 16–20% of the traffic leaves over transit (34% in v2 Chicago,
   after the Tier 1s depeered it in year 14, see 5). The brokers get into the club in year 6–9 (they need 10 POPs on 3
   continents) and end year 15 with transit in 6–12 of 26–37 POPs, 4–16% of their traffic over it, and 99–100% of the
   internet reached without it. `whyNotTier1` reads "you buy transit again" in every game-year: the game names only
   the first missing condition, so from year 3 on it tells a player nothing more.

2. **What stops it is service, and the rule that transit must be gone everywhere at once.** About 400 cuts per Global
   game: 85–130 put back at the two-week watch, 250–300 later. The causes, from the logs and saves:
   - *A transit-free city lives on its links.* Its traffic to networks it has no PNI or session with in that city
     (most of the internet, through the Tier 1s' cones elsewhere) crosses the backbone. When a link into it is down (a
     cut fiber, a rented spectrum's maintenance window), it reaches only what its own PNIs reach: Milan in one save
     served 75% with both its links in maintenance windows and its own PNIs and exchange port half empty. Hence the
     second link before every cut; with one link, the first incident ended it. The base plan builds a tree (each city
     from its nearest POP), not the mesh a transit-free network needs.
   - *Augments are slow.* A PNI's extra port lands in about 30 days with the big networks, and 15% of orders take 6 to
     12 months (`PNI_SLOW`). Traffic grows about 15% a year and moves when a neighbour is cut; a transit-free city under
     97% cannot wait a month (its eyeballs leave below 90%), so transit comes back. Twice the traffic in headroom (the
     intern's 2×) did not stop it.
   - *A cut moves traffic onto its neighbours.* In a trial run, Mumbai's cut (2.7 Tbps of transit) pushed Chennai,
     Hyderabad and others under 97% the week after; the watch puts such a cut back, and each retry waits twice as long.
   - *New POPs* start with transit until their glass is lit and their PNIs are up.
   With 80 POPs some city is always in one of these states, and one transit port anywhere is "you buy transit again".

3. **And Tier 1 is one click away for a player who does not mind a bad day.** On a Global save at the end of year 5
   (Chicago, v2, 80 POPs, 49 transit ports in 47 cities, all ten Tier 1 PNIs up, reach without transit 100%),
   cancelling every transit port at once makes `isTier1()` true at once: the label says Tier 1 and the win fires
   (`S.won`), with 79% of the traffic served, 79 of 80 cities under 97% and 64 under 90%. Tier 1 checks PNIs, transit
   ports and reach, never service, and buying transit back the next week drops the label but not the win. The goal is
   unreachable for a careful player and trivial for a careless one, with nothing in between.

4. **What the chase does to the money (Global).** Over 15 years the transit bill falls by 57–74% ($53–73M against
   $166–206M) and eyeball revenue rises 4–11% (a city's growth counts its peering share, `0.7 + 0.6 × R.peerShare`).
   Getting there costs more than it saves: PNIs $126–149M (none before), routers for their ports +$82–154M, second links
   and the rest of the glass +$98–178M, exchanges −$49M to +$7M. In v2 the content rule also turned away 183–242 content
   customers and networks: classic business revenue $84–119M against $139–160M. Running profit over 15 years is 5–15%
   lower ($868–998M against $980–1,056M), year 15's $58–71M against $77–82M, and year 15 cash $811–950M against
   $973–1,059M. A Gbps out of the network costs about the same as before in year 15: $13–18 a month across transit,
   PNIs and exchanges (before $16–22); over transit $12–20, over a PNI $8–12 at the headroom it keeps.

5. **Wholesale does not pay once (mostly) transit-free.** Transit customers pay $3.6–4.0 a Gbps a month in year 15
   (38–50 Tbps of them in the v2 Global games, $1.6–2.1M a year), while the cheapest way out of the network, a PNI kept
   at twice its traffic, costs $8–12 a Gbps, and the transit still bought $12–20. The user's hypothesis was that selling
   transit pays once you no longer buy it, and that carrying more traffic is the point; in this game a transit
   customer's Gbps costs two to five times what it pays even with 80% of all traffic over PNIs, because ports are priced
   per port and the street price is far under a port's cost per Gbps at any fill a network can run at. v2's transit
   customers brought $17–20M over 15 years (before $12–16M: more cities, more prospects signed) against $53–59M of
   transit still bought. And in v2 content has a second price: past 20% content a Global network is over 2:1 with every
   restrictive Tier 1, which sends a notice and depeers it a month later. v2 Chicago, under the 17% rule, still got eight
   notices and eight disputes in year 14 (reach without transit fell to 82%, transit's share rose from 16% to 34%); an
   early run without the rule got the same in year 7. Selling transit to content networks, the obvious customers for a
   Tier 1, is what the Tier 1s punish.

6. **The broker.** Chasing its goals changes the broker more than the Global network: it now builds POPs in new
   regions, where Tier 1s are and where the networks without upstreams are (26–37 POPs in year 15 against 16–21), each
   big one with broadband, so its eyeball revenue is 2–4 times what it was ($86–201M over 15 years against $38–51M).
   Its own goals barely move: cables to new continents came only after year 10, when cash reached $20M+ (Chicago main
   ordered five from year 11, three landed by year 15 on two continents; Frankfurt main one, in year 15; the v2 brokers
   none, their cash never above $22M). Glass Baron was won in no game. The capacity market differs a lot between runs
   (Chicago main sold $356M of capacity against $129M before; v2 Chicago $132M against $177M), so the broker's money
   moves more from its draws than from the chase. The v2 brokers lose most: content customers turned away ($29–39M of
   classic business against $65–102M), and running profit over 15 years $57–104M against $140–215M.

7. **The late game is busier, not more interesting.** A Global player now takes 340–590 actions a year from year 6 to
   15 (before 45–225, mostly 60–150): cuts, ports put back, PNI augments, second links, signing. Market events stay where
   they were, 0–16 a year after year 5, except v2 Chicago's ratio notices and disputes in years 14–15 (23 and 41). The
   chase gives the late game a goal, but the same loop each week: cut a city, watch it, put it back, wait.

8. **Against `simulate-15y.md`.** The tier is the same, Tier 2 from year 1–2 to year 15 in every game. Traffic over
   transit in year 15 falls from 74–77% to 16–34% (Global) and from 44–54% to 4–16% (broker). PNIs up in year 15: about
   950 (Global) and 340–430 (broker), against none in main and 46–55 in v2 before. Revenue is higher (Global
   $1.54–1.72B against $1.46–1.54B over 15 years), profit lower (4). Market events are unchanged; actions about four
   times as many.

### What looks off, for fun or balance

- Tier 1 is all or nothing over every POP, and the check ignores service: careful players never get it, and anyone can
  take it for a day by cancelling every port at once (the win stays). A goal that rewards the reckless click and
  punishes the careful plan is the opposite of the game's tone. Ideas: count a city as transit-free when only a small
  share of its traffic leaves over transit, ask for Tier 1 to hold 30 days at a service level, or ask for no transit
  where the network peers with the Tier 1s.
- `whyNotTier1` says "you buy transit again" for years once everything else is done; it could say how many cities and
  how much traffic are left.
- PNI augments of about 30 days (6–12 months for 15%) against 15% traffic growth make a transit-free network fragile
  even with twice the headroom; transit is the only exit that grows the same day.
- In v2 the restrictive Tier 1s' 2:1 ratio is crossed by a Global network's own classic content customers (metaverse,
  cloud gaming) more than by its transit customers, and every Tier 1 sends its notice in the same week.
- Selling transit loses money per Gbps at every exit price in the game, transit-free or not.
- The broker reaches the Tier 1 club only in year 6–9, and its own win needs cables it can afford only after year 10.

Limits: one scripted plan per charter, two seeds and homes; year-end snapshots (a city cut and put back within a year
does not show in the tables); growth stops at 80 POPs except for reach; the one-click test is one save (v2 Chicago,
year 5, from a trial run of the same plan before its last fixes); the Milan and Mumbai cases are from trial runs; the
games in `simulate-15y.md` had the older player (no PNIs of its own, no cuts), so every money difference is the chase
as a whole, not one rule.

## Every game, year by year

#### main-broker-chi-s3-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T3 | you buy transit again | 8 (2) | $32k | 83.3% / 16.7% / 0% | 32.36% | 0 of 10 | $689k; $540k | 0; $0k | 2, 828 | 44 / 0 |
| 2 | T2 | you buy transit again | 31 (4) | $203k | 72.5% / 27.5% / 0% | 22.33% | 0 of 10 | $3.3M; $2.4M | 0; $0k | 5, 2,896 | 56 / 0 |
| 3 | T2 | you buy transit again | 35 (5) | $342k | 75.1% / 24.9% / 0% | 15.34% | 0 of 10 | $5.6M; $3.3M | 0; $0k | 7, 2,904 | 56 / 0 |
| 4 | T2 | you buy transit again | 56 (6) | $536k | 76.8% / 18.5% / 0% | 15.34% | 0 of 10 | $8.2M; $5.3M | 0; $0k | 7, 5,176 | 56 / 0 |
| 5 | T2 | you buy transit again | 70 (7) | $873k | 67.7% / 16.6% / 0% | 15.34% | 0 of 10 | $11.1M; $7.3M | 0; $0k | 9, 6,858 | 64 / 0 |
| 6 | T2 | you buy transit again | 23 (8) | $947k | 28.4% / 11.1% / 38.2% | 98.01% | 10 of 10 | $18.2M; $11.7M | 0; $0k | 21, 12,819 | 377 / 0 |
| 7 | T2 | you buy transit again | 40 (11) | $575k | 15.1% / 9.6% / 61.1% | 99.46% | 10 of 10 | $31.3M; $18.4M | 0; $0k | 28, 18,546 | 335 / 0 |
| 8 | T2 | you buy transit again | 21 (7) | $588k | 12.4% / 7.1% / 66.5% | 99.46% | 10 of 10 | $36.0M; $19.1M | 0; $0k | 31, 18,054 | 210 / 0 |
| 9 | T2 | you buy transit again | 31 (10) | $406k | 10.6% / 6.5% / 69.3% | 99.46% | 10 of 10 | $37.2M; $17.2M | 0; $0k | 31, 18,182 | 209 / 0 |
| 10 | T2 | you buy transit again | 21 (7) | $450k | 8% / 6% / 59.2% | 99.65% | 10 of 10 | $65.1M; $41.5M | 0; $0k | 33, 22,339 | 247 / 0 |
| 11 | T2 | you buy transit again | 22 (7) | $537k | 6.4% / 6.1% / 55.3% | 99.84% | 10 of 10 | $87.1M; $58.8M | 0; $0k | 34, 23,562 | 251 / 0 |
| 12 | T2 | you buy transit again | 30 (9) | $482k | 4.5% / 6.5% / 60.7% | 99.84% | 10 of 10 | $84.3M; $53.3M | 0; $0k | 35, 25,155 | 201 / 0 |
| 13 | T2 | you buy transit again | 23 (7) | $484k | 3.9% / 6.7% / 62% | 99.84% | 10 of 10 | $84.4M; $51.1M | 0; $0k | 36, 28,431 | 194 / 0 |
| 14 | T2 | you buy transit again | 20 (5) | $548k | 4% / 5.9% / 62.8% | 99.84% | 10 of 10 | $90.3M; $54.9M | 0; $0k | 36, 30,920 | 148 / 0 |
| 15 | T2 | you buy transit again | 20 (6) | $405k | 4% / 6.4% / 66.2% | 99.84% | 10 of 10 | $73.2M; $35.7M | 0; $0k | 37, 31,017 | 192 / 0 |

#### main-broker-fra-s7-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T3 | you buy transit again | 7 (1) | $30k | 85.2% / 14.8% / 0% | 14.93% | 0 of 10 | $596k; $500k | 0; $0k | 2, 570 | 35 / 0 |
| 2 | T3 | you buy transit again | 24 (3) | $167k | 68.1% / 31.9% / 0% | 31.32% | 0 of 10 | $2.3M; $1.5M | 0; $0k | 4, 4,118 | 37 / 0 |
| 3 | T2 | you buy transit again | 44 (5) | $444k | 76.6% / 23.4% / 0% | 18.04% | 0 of 10 | $4.4M; $3.1M | 0; $0k | 6, 5,330 | 44 / 0 |
| 4 | T2 | you buy transit again | 54 (6) | $670k | 73.8% / 15.9% / 0% | 15.7% | 0 of 10 | $6.4M; $4.6M | 0; $0k | 6, 7,447 | 48 / 0 |
| 5 | T2 | you buy transit again | 57 (6) | $919k | 79.8% / 17.8% / 0% | 15.7% | 0 of 10 | $7.6M; $5.3M | 0; $0k | 6, 9,502 | 65 / 0 |
| 6 | T2 | you buy transit again | 59 (6) | $1.1M | 75.8% / 16.7% / 0% | 15.7% | 0 of 10 | $10.7M; $8.0M | 0; $0k | 6, 13,092 | 66 / 0 |
| 7 | T2 | you buy transit again | 68 (7) | $1.4M | 75.1% / 16.5% / 0% | 22.53% | 0 of 10 | $13.1M; $9.7M | 0; $0k | 9, 11,861 | 70 / 0 |
| 8 | T2 | you buy transit again | 81 (10) | $1.5M | 70.8% / 15.4% / 0.4% | 79.19% | 9 of 10 | $16.0M; $12.2M | 0; $0k | 12, 14,863 | 123 / 0 |
| 9 | T2 | you buy transit again | 16 (5) | $1.0M | 19.6% / 6.3% / 53.4% | 98.08% | 10 of 10 (paid: dtk) | $23.4M; $15.9M | 0; $0k | 19, 16,662 | 249 / 0 |
| 10 | T2 | you buy transit again | 25 (7) | $550k | 13.2% / 7.3% / 61.8% | 99.37% | 10 of 10 | $31.2M; $16.3M | 0; $0k | 23, 23,365 | 197 / 0 |
| 11 | T2 | you buy transit again | 19 (9) | $428k | 10.2% / 6.7% / 64.4% | 99.53% | 10 of 10 | $36.3M; $17.1M | 0; $0k | 25, 23,005 | 156 / 0 |
| 12 | T2 | you buy transit again | 22 (7) | $465k | 8.4% / 6.5% / 66.5% | 99.53% | 10 of 10 | $36.5M; $14.5M | 0; $0k | 26, 22,521 | 270 / 0 |
| 13 | T2 | you buy transit again | 18 (6) | $440k | 7.7% / 6.5% / 64% | 99.53% | 10 of 10 | $42.4M; $17.5M | 0; $0k | 28, 23,945 | 208 / 0 |
| 14 | T2 | you buy transit again | 32 (8) | $484k | 7.1% / 7% / 65.1% | 99.72% | 10 of 10 | $46.7M; $19.7M | 0; $0k | 30, 25,691 | 218 / 0 |
| 15 | T2 | you buy transit again | 32 (8) | $513k | 6.4% / 6.8% / 65.4% | 99.72% | 10 of 10 | $47.6M; $18.4M | 0; $0k | 31, 28,683 | 174 / 0 |

#### main-global-chi-s3-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T2 | you buy transit again | 15 (9) | $72k | 59.7% / 34.9% / 0% | 38.73% | 0 of 10 | $1.7M; $1.2M | 0; $0k | 9, 2,524 | 133 / 0 |
| 2 | T2 | you buy transit again | 33 (14) | $568k | 31.9% / 31.1% / 36.1% | 96.96% | 10 of 10 | $12.8M; $8.7M | 0; $0k | 30, 16,105 | 387 / 0 |
| 3 | T2 | you buy transit again | 71 (20) | $1.3M | 22.7% / 21.7% / 55.1% | 100% | 10 of 10 | $44.8M; $27.7M | 0; $0k | 56, 51,113 | 677 / 0 |
| 4 | T2 | you buy transit again | 136 (30) | $2.6M | 18.6% / 17.7% / 63.2% | 100% | 10 of 10 | $96.7M; $64.9M | 0; $0k | 80, 87,764 | 709 / 0 |
| 5 | T2 | you buy transit again | 139 (30) | $3.9M | 18.1% / 15.3% / 65.8% | 100% | 10 of 10 | $133M; $91.4M | 0; $0k | 80, 95,465 | 509 / 0 |
| 6 | T2 | you buy transit again | 138 (30) | $4.2M | 18.1% / 14.4% / 66.3% | 100% | 10 of 10 | $136M; $91.2M | 0; $0k | 80, 103,408 | 397 / 0 |
| 7 | T2 | you buy transit again | 169 (36) | $4.8M | 18.2% / 13.5% / 67.4% | 100% | 10 of 10 | $139M; $91.0M | 0; $0k | 80, 122,155 | 468 / 0 |
| 8 | T2 | you buy transit again | 158 (27) | $5.4M | 18% / 12.8% / 68.5% | 100% | 10 of 10 | $141M; $88.6M | 0; $0k | 80, 129,299 | 460 / 0 |
| 9 | T2 | you buy transit again | 171 (31) | $6.0M | 17.8% / 12.7% / 68.5% | 100% | 10 of 10 | $143M; $82.9M | 0; $0k | 80, 140,366 | 531 / 0 |
| 10 | T2 | you buy transit again | 164 (27) | $6.7M | 17.2% / 12.2% / 69.8% | 100% | 10 of 10 | $143M; $74.2M | 0; $0k | 80, 146,412 | 426 / 0 |
| 11 | T2 | you buy transit again | 190 (32) | $7.9M | 18.1% / 11.8% / 69% | 100% | 10 of 10 | $148M; $70.8M | 0; $0k | 80, 172,579 | 465 / 0 |
| 12 | T2 | you buy transit again | 220 (38) | $8.2M | 17.2% / 11.8% / 70.2% | 100% | 10 of 10 | $146M; $66.5M | 0; $0k | 80, 170,266 | 477 / 0 |
| 13 | T2 | you buy transit again | 170 (31) | $7.6M | 17% / 11% / 71.4% | 100% | 10 of 10 | $145M; $63.8M | 0; $0k | 80, 159,015 | 386 / 0 |
| 14 | T2 | you buy transit again | 226 (39) | $7.2M | 16.9% / 10.6% / 70.4% | 100% | 10 of 10 | $144M; $62.1M | 0; $0k | 80, 161,113 | 374 / 0 |
| 15 | T2 | you buy transit again | 196 (32) | $6.6M | 16.8% / 10.3% / 71.2% | 100% | 10 of 10 | $143M; $60.4M | 0; $0k | 80, 170,368 | 395 / 0 |

#### main-global-fra-s7-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T2 | you buy transit again | 25 (5) | $139k | 65.4% / 34% / 0% | 40.4% | 0 of 10 | $1.9M; $1.3M | 0; $0k | 5, 3,963 | 110 / 0 |
| 2 | T2 | you buy transit again | 36 (11) | $523k | 29% / 38.2% / 31.6% | 98.85% | 10 of 10 | $12.0M; $7.6M | 0; $0k | 27, 18,506 | 461 / 0 |
| 3 | T2 | you buy transit again | 69 (18) | $1.1M | 17.1% / 20.8% / 61.1% | 100% | 10 of 10 | $44.6M; $26.9M | 0; $0k | 53, 50,893 | 608 / 0 |
| 4 | T2 | you buy transit again | 107 (26) | $2.2M | 16.4% / 16.6% / 66.6% | 100% | 10 of 10 | $91.1M; $59.5M | 0; $0k | 79, 86,026 | 687 / 0 |
| 5 | T2 | you buy transit again | 101 (21) | $3.9M | 17.7% / 13.5% / 67.8% | 100% | 10 of 10 | $132M; $90.2M | 0; $0k | 80, 92,989 | 456 / 0 |
| 6 | T2 | you buy transit again | 129 (25) | $4.2M | 17.2% / 12% / 70% | 100% | 10 of 10 | $135M; $88.4M | 0; $0k | 80, 100,510 | 470 / 0 |
| 7 | T2 | you buy transit again | 160 (32) | $5.1M | 17.6% / 10.4% / 70.5% | 100% | 10 of 10 | $142M; $91.8M | 0; $0k | 80, 111,521 | 458 / 0 |
| 8 | T2 | you buy transit again | 134 (28) | $4.4M | 17.5% / 9.7% / 70.4% | 100% | 10 of 10 | $143M; $91.4M | 0; $0k | 80, 114,976 | 382 / 0 |
| 9 | T2 | you buy transit again | 174 (34) | $5.3M | 18% / 8.9% / 70.7% | 100% | 10 of 10 | $143M; $87.8M | 0; $0k | 80, 125,877 | 484 / 0 |
| 10 | T2 | you buy transit again | 165 (30) | $6.7M | 19.3% / 8.5% / 69.1% | 100% | 10 of 10 | $143M; $84.3M | 0; $0k | 80, 119,217 | 404 / 0 |
| 11 | T2 | you buy transit again | 154 (25) | $7.4M | 19.5% / 8% / 70.1% | 100% | 10 of 10 | $140M; $79.3M | 0; $0k | 80, 135,836 | 433 / 0 |
| 12 | T2 | you buy transit again | 213 (39) | $7.5M | 19.2% / 7.5% / 71.5% | 100% | 10 of 10 | $140M; $76.0M | 0; $0k | 80, 142,050 | 429 / 0 |
| 13 | T2 | you buy transit again | 203 (35) | $7.6M | 20.1% / 8.1% / 69.5% | 100% | 10 of 10 | $139M; $72.2M | 0; $0k | 80, 138,903 | 440 / 0 |
| 14 | T2 | you buy transit again | 149 (26) | $7.7M | 20.3% / 7.9% / 69.6% | 100% | 10 of 10 | $138M; $69.8M | 0; $0k | 80, 133,810 | 383 / 0 |
| 15 | T2 | you buy transit again | 209 (36) | $7.3M | 20.2% / 7.2% / 69.7% | 100% | 10 of 10 | $141M; $71.0M | 0; $0k | 80, 168,987 | 420 / 0 |

#### v2-broker-chi-s3-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T3 | you buy transit again | 8 (2) | $33k | 85.6% / 14.4% / 0% | 34.57% | 0 of 10 | $670k; $522k | 0; $0k | 2, 764 | 43 / 0 |
| 2 | T3 | you buy transit again | 28 (3) | $201k | 70.9% / 23.4% / 5.7% | 26.24% | 0 of 10 | $2.7M; $1.3M | 5; $27k | 4, 3,283 | 42 / 8 |
| 3 | T2 | you buy transit again | 31 (5) | $341k | 72.3% / 17.9% / 9.8% | 19.24% | 0 of 10 | $4.7M; $2.8M | 5; $41k | 6, 4,086 | 45 / 0 |
| 4 | T2 | you buy transit again | 31 (5) | $364k | 71.3% / 15.1% / 13.5% | 16.91% | 0 of 10 | $7.4M; $5.6M | 5; $41k | 7, 4,100 | 58 / 0 |
| 5 | T2 | you buy transit again | 33 (5) | $370k | 66.7% / 12.4% / 12.3% | 16.91% | 0 of 10 | $9.5M; $7.3M | 5; $46k | 9, 4,355 | 65 / 0 |
| 6 | T2 | you buy transit again | 34 (11) | $504k | 28.6% / 14.3% / 52.9% | 98.8% | 10 of 10 | $14.3M; $8.6M | 23; $215k | 21, 24,716 | 405 / 48 |
| 7 | T2 | you buy transit again | 41 (9) | $998k | 18.3% / 7.1% / 71.7% | 100% | 10 of 10 | $27.6M; $12.1M | 35; $812k | 27, 40,060 | 338 / 22 |
| 8 | T2 | you buy transit again | 48 (10) | $1.0M | 15.8% / 4.4% / 77.5% | 100% | 10 of 10 | $31.0M; $10.5M | 35; $1.1M | 29, 40,900 | 192 / 6 |
| 9 | T2 | you buy transit again | 39 (8) | $1.0M | 14.2% / 3.8% / 79.6% | 100% | 10 of 10 | $35.0M; $11.7M | 34; $1.2M | 30, 40,855 | 217 / 10 |
| 10 | T2 | you buy transit again | 49 (11) | $1.1M | 14.8% / 4.2% / 79.1% | 100% | 10 of 10 | $36.7M; $10.6M | 35; $1.3M | 30, 46,615 | 223 / 7 |
| 11 | T2 | you buy transit again | 51 (12) | $1.2M | 15.8% / 3.7% / 78.5% | 100% | 10 of 10 | $37.9M; $9.2M | 36; $1.5M | 33, 47,683 | 219 / 9 |
| 12 | T2 | you buy transit again | 58 (14) | $1.3M | 15.9% / 5% / 77.4% | 100% | 10 of 10 | $40.3M; $8.3M | 35; $1.6M | 33, 48,602 | 219 / 4 |
| 13 | T2 | you buy transit again | 49 (10) | $1.3M | 16% / 4.9% / 76.8% | 100% | 10 of 10 | $40.0M; $6.7M | 35; $1.6M | 35, 49,843 | 234 / 3 |
| 14 | T2 | you buy transit again | 47 (10) | $1.2M | 15.1% / 5% / 78.1% | 100% | 10 of 10 | $40.8M; $5.5M | 34; $1.6M | 36, 49,666 | 229 / 16 |
| 15 | T2 | you buy transit again | 45 (10) | $1.4M | 14.2% / 4.9% / 78.4% | 100% | 10 of 10 | $41.3M; $3.6M | 34; $1.6M | 36, 49,474 | 259 / 16 |

#### v2-broker-fra-s7-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T3 | you buy transit again | 11 (2) | $29k | 83.5% / 16.5% / 0% | 22.58% | 0 of 10 | $655k; $434k | 0; $0k | 2, 1,139 | 47 / 0 |
| 2 | T3 | you buy transit again | 51 (3) | $369k | 83.2% / 14.8% / 2% | 16.68% | 0 of 10 | $2.7M; $1.2M | 13; $62k | 4, 5,054 | 96 / 31 |
| 3 | T3 | you buy transit again | 86 (4) | $742k | 83% / 14.2% / 2.8% | 17.65% | 0 of 10 | $3.4M; $1.1M | 20; $121k | 4, 7,480 | 50 / 8 |
| 4 | T2 | you buy transit again | 87 (4) | $933k | 83.3% / 13.6% / 3.1% | 17.87% | 0 of 10 | $4.1M; $931k | 21; $155k | 6, 8,109 | 20 / 2 |
| 5 | T2 | you buy transit again | 91 (5) | $952k | 83.7% / 13.2% / 3.1% | 17.87% | 0 of 10 | $4.8M; $1.1M | 23; $165k | 8, 9,107 | 38 / 4 |
| 6 | T2 | you buy transit again | 100 (6) | $1.0M | 84.8% / 12.3% / 3% | 17.87% | 0 of 10 | $6.4M; $1.8M | 23; $193k | 8, 9,707 | 44 / 4 |
| 7 | T2 | you buy transit again | 102 (7) | $1.2M | 82.7% / 13.7% / 3.6% | 17.93% | 0 of 10 | $7.3M; $2.7M | 24; $213k | 9, 11,915 | 44 / 9 |
| 8 | T2 | you buy transit again | 114 (9) | $1.4M | 80.9% / 15.6% / 3.5% | 42.86% | 0 of 10 | $9.5M; $4.3M | 28; $280k | 12, 16,607 | 83 / 11 |
| 9 | T2 | you buy transit again | 35 (9) | $1.3M | 45% / 14.3% / 32.9% | 91.64% | 10 of 10 (paid: dtk) | $15.6M; $4.5M | 25; $426k | 14, 23,615 | 249 / 54 |
| 10 | T2 | you buy transit again | 22 (7) | $662k | 18.5% / 2.7% / 70.1% | 93.72% | 10 of 10 (paid: dtk) | $19.1M; $6.5M | 31; $544k | 17, 28,168 | 185 / 8 |
| 11 | T2 | you buy transit again | 26 (6) | $554k | 13.5% / 2% / 75.3% | 95.87% | 10 of 10 (paid: dtk) | $21.3M; $5.3M | 36; $733k | 17, 37,316 | 174 / 35 |
| 12 | T2 | you buy transit again | 20 (5) | $615k | 12.7% / 0.7% / 77.8% | 95.87% | 10 of 10 (paid: dtk) | $23.3M; $4.3M | 37; $896k | 18, 43,908 | 148 / 21 |
| 13 | T2 | you buy transit again | 19 (6) | $614k | 12.3% / 0.5% / 77% | 95.87% | 10 of 10 (paid: dtk) | $24.3M; $2.9M | 37; $969k | 19, 45,804 | 119 / 16 |
| 14 | T2 | you buy transit again | 70 (12) | $931k | 14.6% / 2% / 73.2% | 98.97% | 10 of 10 | $27.1M; $8.4M | 49; $1.2M | 25, 65,998 | 302 / 31 |
| 15 | T2 | you buy transit again | 72 (12) | $1.5M | 15.9% / 1.1% / 73.2% | 98.97% | 10 of 10 | $35.7M; $11.0M | 49; $1.6M | 26, 67,461 | 198 / 7 |

#### v2-global-chi-s3-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T2 | you buy transit again | 24 (6) | $154k | 59% / 33.7% / 3.2% | 39.75% | 0 of 10 | $1.8M; $970k | 7; $20k | 7, 3,762 | 141 / 18 |
| 2 | T2 | you buy transit again | 49 (14) | $804k | 30.6% / 25.2% / 41.1% | 98.62% | 10 of 10 | $13.3M; $6.9M | 23; $279k | 22, 24,373 | 413 / 46 |
| 3 | T2 | you buy transit again | 79 (18) | $1.4M | 20% / 12.9% / 65.5% | 100% | 10 of 10 | $37.6M; $19.3M | 45; $741k | 46, 56,490 | 656 / 45 |
| 4 | T2 | you buy transit again | 110 (26) | $2.1M | 16.5% / 10.3% / 72.3% | 100% | 10 of 10 | $77.3M; $44.1M | 64; $1.1M | 72, 94,390 | 694 / 37 |
| 5 | T2 | you buy transit again | 139 (26) | $3.5M | 17.5% / 9.8% / 72.3% | 100% | 10 of 10 | $123M; $78.8M | 62; $1.3M | 80, 115,679 | 584 / 19 |
| 6 | T2 | you buy transit again | 141 (29) | $4.1M | 16.5% / 9.2% / 73.3% | 100% | 10 of 10 | $131M; $82.3M | 59; $1.3M | 80, 116,674 | 426 / 9 |
| 7 | T2 | you buy transit again | 152 (31) | $4.2M | 16.6% / 8.4% / 74% | 100% | 10 of 10 | $132M; $81.6M | 58; $1.2M | 80, 117,377 | 367 / 9 |
| 8 | T2 | you buy transit again | 143 (29) | $3.9M | 16.3% / 7.8% / 74.3% | 100% | 10 of 10 | $133M; $80.8M | 58; $1.3M | 80, 119,237 | 440 / 0 |
| 9 | T2 | you buy transit again | 164 (30) | $4.2M | 16.2% / 7.8% / 75.2% | 100% | 10 of 10 | $132M; $77.1M | 58; $1.4M | 80, 123,375 | 406 / 7 |
| 10 | T2 | you buy transit again | 143 (31) | $4.6M | 16.3% / 8% / 75.2% | 100% | 10 of 10 | $130M; $73.3M | 58; $1.4M | 80, 125,409 | 363 / 1 |
| 11 | T2 | you buy transit again | 151 (30) | $4.0M | 16.4% / 7.8% / 75.1% | 100% | 10 of 10 | $131M; $74.4M | 58; $1.4M | 80, 126,332 | 371 / 1 |
| 12 | T2 | you buy transit again | 161 (30) | $3.9M | 16% / 7.7% / 75.3% | 100% | 10 of 10 | $131M; $73.6M | 58; $1.5M | 80, 141,980 | 347 / 12 |
| 13 | T2 | you buy transit again | 154 (30) | $4.3M | 15.4% / 7.3% / 76.7% | 100% | 10 of 10 | $131M; $70.5M | 57; $1.5M | 80, 139,921 | 412 / 5 |
| 14 | T2 | you buy transit again | 261 (43) | $4.3M | 17.7% / 7.5% / 74.2% | 78.87% | 10 of 10 | $131M; $68.4M | 57; $1.5M | 80, 166,702 | 434 / 23 |
| 15 | T2 | you buy transit again | 313 (40) | $8.1M | 33.7% / 7.5% / 58.1% | 82.12% | 10 of 10 | $138M; $68.3M | 56; $1.6M | 91, 173,606 | 590 / 41 |

#### v2-global-fra-s7-open

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T2 | you buy transit again | 29 (5) | $129k | 67.9% / 28.6% / 3.3% | 41.59% | 0 of 10 | $1.1M; $553k | 14; $27k | 5, 4,786 | 158 / 40 |
| 2 | T2 | you buy transit again | 60 (23) | $686k | 39.8% / 29.7% / 29.1% | 86.42% | 9 of 10 | $8.2M; $5.0M | 23; $176k | 23, 19,687 | 291 / 36 |
| 3 | T2 | you buy transit again | 62 (18) | $1.5M | 21% / 14% / 64.8% | 100% | 10 of 10 | $36.5M; $22.8M | 44; $643k | 49, 49,894 | 742 / 48 |
| 4 | T2 | you buy transit again | 123 (28) | $2.5M | 18.1% / 11.3% / 70.3% | 100% | 10 of 10 | $81.0M; $52.7M | 62; $1.0M | 75, 89,872 | 755 / 31 |
| 5 | T2 | you buy transit again | 130 (26) | $4.2M | 18.7% / 9.9% / 71.4% | 100% | 10 of 10 | $125M; $85.6M | 65; $1.2M | 80, 110,955 | 530 / 12 |
| 6 | T2 | you buy transit again | 122 (25) | $4.0M | 17% / 9.3% / 73.3% | 100% | 10 of 10 | $130M; $87.6M | 64; $1.3M | 80, 112,976 | 564 / 5 |
| 7 | T2 | you buy transit again | 132 (26) | $3.9M | 16.6% / 9.4% / 73.6% | 100% | 10 of 10 | $130M; $83.0M | 63; $1.3M | 80, 113,674 | 548 / 16 |
| 8 | T2 | you buy transit again | 145 (27) | $4.3M | 17.2% / 8.6% / 73.7% | 100% | 10 of 10 | $129M; $76.2M | 61; $1.3M | 80, 113,176 | 444 / 6 |
| 9 | T2 | you buy transit again | 141 (31) | $4.5M | 17.6% / 8.4% / 73.9% | 100% | 10 of 10 | $128M; $72.3M | 62; $1.4M | 80, 111,440 | 427 / 10 |
| 10 | T2 | you buy transit again | 134 (31) | $4.6M | 17.4% / 8% / 74.1% | 100% | 10 of 10 | $129M; $70.2M | 62; $1.5M | 80, 118,084 | 408 / 3 |
| 11 | T2 | you buy transit again | 139 (23) | $4.6M | 16.9% / 7.8% / 74.8% | 100% | 10 of 10 | $130M; $68.8M | 62; $1.6M | 80, 123,245 | 357 / 2 |
| 12 | T2 | you buy transit again | 164 (30) | $4.7M | 16.9% / 7.7% / 75.3% | 100% | 10 of 10 | $127M; $64.5M | 61; $1.6M | 80, 128,036 | 373 / 6 |
| 13 | T2 | you buy transit again | 165 (34) | $4.7M | 16.8% / 7.7% / 75.3% | 100% | 10 of 10 | $127M; $61.2M | 60; $1.7M | 80, 121,980 | 421 / 6 |
| 14 | T2 | you buy transit again | 136 (26) | $4.6M | 15.9% / 8.1% / 75.6% | 100% | 10 of 10 | $127M; $59.5M | 60; $1.8M | 80, 124,799 | 342 / 0 |
| 15 | T2 | you buy transit again | 161 (31) | $4.9M | 15.6% / 7.8% / 75.4% | 100% | 10 of 10 | $127M; $57.7M | 60; $1.8M | 80, 127,736 | 337 / 6 |

#### v2-global-fra-s7-selective

| Year | Tier | Why not Tier 1 | Transit ports (cities) | Transit bill | Traffic: transit / exchanges / PNIs | Reach without transit | Tier 1s over PNIs | Revenue; profit | Transit customers; their revenue | POPs, served Gbps | Actions / market events |
|--:|---|---|---|--:|---|--:|---|---|---|---|---|
| 1 | T3 | you buy transit again | 35 (4) | $141k | 66.2% / 30.7% / 2.9% | 39.96% | 0 of 10 | $1.3M; $806k | 17; $36k | 4, 5,306 | 126 / 32 |
| 2 | T2 | you buy transit again | 37 (7) | $728k | 38.9% / 36% / 23.3% | 93.79% | 10 of 10 (paid: dtk) | $7.6M; $4.6M | 27; $201k | 18, 21,088 | 343 / 33 |
| 3 | T2 | you buy transit again | 61 (21) | $1.2M | 18.9% / 14.1% / 64.8% | 99.81% | 10 of 10 | $30.4M; $18.2M | 46; $586k | 42, 48,477 | 703 / 41 |
| 4 | T2 | you buy transit again | 102 (26) | $2.1M | 17.1% / 11.4% / 70.3% | 100% | 10 of 10 | $70.3M; $43.0M | 69; $1.0M | 68, 81,393 | 692 / 46 |
| 5 | T2 | you buy transit again | 119 (26) | $3.6M | 18.4% / 11% / 70.3% | 100% | 10 of 10 | $120M; $80.6M | 73; $1.3M | 80, 118,518 | 560 / 14 |
| 6 | T2 | you buy transit again | 138 (32) | $4.6M | 18.7% / 10.1% / 71% | 100% | 10 of 10 | $132M; $87.5M | 72; $1.5M | 80, 119,611 | 428 / 10 |
| 7 | T2 | you buy transit again | 162 (32) | $4.7M | 18.2% / 8.9% / 72.6% | 100% | 10 of 10 | $131M; $84.4M | 71; $1.4M | 80, 122,766 | 425 / 13 |
| 8 | T2 | you buy transit again | 165 (34) | $4.8M | 17.7% / 8.7% / 73.4% | 100% | 10 of 10 | $131M; $81.9M | 70; $1.5M | 80, 126,533 | 401 / 7 |
| 9 | T2 | you buy transit again | 120 (22) | $4.6M | 17.2% / 8.4% / 74.1% | 100% | 10 of 10 | $131M; $79.9M | 70; $1.5M | 80, 126,992 | 427 / 4 |
| 10 | T2 | you buy transit again | 144 (25) | $5.0M | 16.8% / 8.1% / 74% | 100% | 10 of 10 | $132M; $78.1M | 69; $1.5M | 80, 127,269 | 413 / 2 |
| 11 | T2 | you buy transit again | 162 (32) | $5.2M | 16.4% / 7.9% / 75.2% | 100% | 10 of 10 | $131M; $72.9M | 69; $1.6M | 80, 130,035 | 480 / 4 |
| 12 | T2 | you buy transit again | 180 (33) | $5.3M | 16.5% / 7.6% / 75.2% | 100% | 10 of 10 | $131M; $71.1M | 69; $1.7M | 80, 142,767 | 442 / 9 |
| 13 | T2 | you buy transit again | 150 (27) | $5.6M | 17% / 7% / 73.4% | 100% | 10 of 10 | $136M; $73.2M | 69; $1.9M | 80, 144,856 | 349 / 9 |
| 14 | T2 | you buy transit again | 177 (38) | $5.5M | 16.7% / 7.2% / 74.3% | 100% | 10 of 10 | $133M; $69.1M | 69; $2.0M | 80, 145,703 | 385 / 2 |
| 15 | T2 | you buy transit again | 166 (30) | $5.8M | 16.6% / 7.1% / 75.1% | 100% | 10 of 10 | $131M; $65.2M | 69; $2.1M | 80, 149,671 | 394 / 5 |

### Run time a game year, seconds

| Game | Y1 | Y2 | Y3 | Y4 | Y5 | Y6 | Y7 | Y8 | Y9 | Y10 | Y11 | Y12 | Y13 | Y14 | Y15 | total |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| main-broker-chi-s3-selective | 10 | 12 | 5 | 6 | 14 | 39 | 22 | 21 | 22 | 27 | 29 | 30 | 40 | 40 | 35 | 352 |
| main-broker-fra-s7-selective | 10 | 12 | 10 | 5 | 5 | 6 | 15 | 15 | 22 | 22 | 20 | 23 | 22 | 25 | 23 | 235 |
| main-global-chi-s3-selective | 8 | 18 | 47 | 81 | 85 | 74 | 81 | 81 | 103 | 119 | 117 | 120 | 166 | 133 | 107 | 1340 |
| main-global-fra-s7-selective | 8 | 19 | 47 | 79 | 82 | 82 | 84 | 80 | 87 | 85 | 90 | 94 | 96 | 130 | 128 | 1191 |
| v2-broker-chi-s3-selective | 10 | 12 | 5 | 5 | 6 | 42 | 23 | 23 | 25 | 31 | 33 | 43 | 51 | 47 | 48 | 404 |
| v2-broker-fra-s7-selective | 15 | 15 | 6 | 10 | 8 | 9 | 9 | 14 | 18 | 12 | 15 | 14 | 13 | 34 | 22 | 214 |
| v2-global-chi-s3-selective | 9 | 19 | 43 | 75 | 96 | 82 | 76 | 81 | 76 | 72 | 75 | 76 | 80 | 85 | 144 | 1089 |
| v2-global-fra-s7-open | 10 | 15 | 51 | 87 | 97 | 96 | 92 | 85 | 83 | 84 | 83 | 86 | 95 | 136 | 105 | 1205 |
| v2-global-fra-s7-selective | 8 | 16 | 43 | 75 | 95 | 84 | 82 | 82 | 81 | 85 | 86 | 88 | 82 | 103 | 126 | 1136 |
