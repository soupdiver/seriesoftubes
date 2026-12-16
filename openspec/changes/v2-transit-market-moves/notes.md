# Notes: v2-transit-market-moves

## 7.1 (routing part): route cache and routing equivalence on a Wholesale game with a dispute

The routing suites only took classic games, so each got one case, built by a shared helper
(`tests/helpers/wholesale-dispute.js`): a Wholesale game with 13 POPs, two carriers each, every exchange with its route
server, a Selective policy, 60 days of signing prospects (36 transit customers), and PNIs with content and big selective
networks. The dispute state is set directly: Cogentle (restrictive Tier 1, three lit PNIs) in a dispute in effect
(`gw 'ratio'`), a network with sessions at 17 exchanges under notice that turns dark two days later, and a refused network
let in as an exception (`ovr 'peer'`). Then the exception and both grudges are taken back.

| Suite | Case | Result |
| --- | --- | --- |
| `tests/route-cache.slow.test.js` | a Wholesale game with a dispute running routes the same with the kept tables, day after day | green: every step routes the same with and without the kept tables; the dispute, the notice running out, the exception and each undo move the exits key and never the graph key |
| `tests/routing-reference.slow.test.js` | indexed routing matches the simple allocation loop in a Wholesale game with a dispute running | green: `R` equal to the reference allocation after each of the five states |
| `tests/route-fuzz.slow.test.js` | unchanged (its seeded starts are classic games; main has no Wholesale to compare with) | green |

Run on the build box, 2026-12-12. Nothing differed.

## 7.3: five years of play, Open and Selective

`scripts/play-wholesale.js` plays a seeded Wholesale game (seed 7, home Frankfurt, On-call) for five years, once per
policy, moving only through the agent facade (`TUBES.call('act'|'advance')`), a week at a time, with the same plan in
both runs. The player grows city by city from the start's money (POP and broadband, a wave to the nearest POP, the
cheapest transit, every exchange with its route server; 45 cities by year 4), keeps service up (hot waves, ports and
routers a size up, the NOC intern from about day 90, a transit port the size of every customer it signs), takes the
classic customers it can, and answers the market: signs prospects unless one wants more than a quarter of what it
serves (11 to 14 declined in year 1, none after); peering requests yes from 1 Gbps; PNI requests yes when it can pay;
haggles matched up to 15% off, met halfway up to 30%, let go beyond. It never depeers anyone itself. Counts come from
wrapping the market's own functions in the page (counting only).

    node scripts/play-wholesale.js --years 5 [--seed 7] [--home fra] [--pol open,selective] [--md FILE] [--json FILE]
    node scripts/play-wholesale.js --years 2 --tweak "<page JS that redefines a function>"   # try a constant

Both runs are deterministic (a rerun gives the same tables). "Moot" requests went away unanswered because they no longer
applied; "cancelled mid-term" is the classic day-tick cancellation at mood 0; "would switch" is the city panel's count.

### Open policy

The first day it could sell transit at home (day 89), 21 of 25 networks there would have switched at its price (median margin 39%).

| | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 |
|---|--:|--:|--:|--:|--:|
| Transit prospects (offers opened) | 35 | 19 | 10 | 3 | 1 |
| … signed / declined by the player | 24 / 11 | 19 / 0 | 10 / 0 | 3 / 0 | 1 / 0 |
| Peering requests (yes / no / expired / moot) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) |
| PNI requests (yes / no / expired / moot) | 14 (7 / 7 / 0 / 0) | 38 (34 / 4 / 0 / 0) | 26 (10 / 15 / 0 / 0) | 7 (6 / 2 / 0 / 0) | 0 (0 / 0 / 0 / 0) |
| Sessions the policy took by itself | 0 | 0 | 1 | 0 | 0 |
| Haggles (matched / met / let go / unanswered) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 1 (1 / 0 / 0 / 0) | 1 (0 / 1 / 0 / 0) | 1 (1 / 0 / 0 / 0) |
| Renewals (hikes over TX_HIKE) | 0 (0) | 0 (0) | 3 (0) | 7 (0) | 15 (1) |
| Departures at renewal by reason | 0 | 0 | 0 | cheap 2, peer 1 | odd 2, peer 1, cheap 1 |
| Cancelled mid-term over service | 0 | 0 | 1 | 0 | 0 |
| Price cuts (new / deeper / eased / ended), deepest | 7 / 0 / 0 / 0, 10% | 4 / 0 / 0 / 7, 10% | 2 / 0 / 0 / 4, 10% | 0 / 0 / 0 / 2, 0% | 0 / 0 / 0 / 0, 0% |
| Cuts running at year end (city %) | fra 10, lon 10 | fra 10, sin 10, lag 10 | syd 10, fra 10 | none | none |
| Notices / withdrawn / disputes started | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Your content share; closest big peer to a notice (1 = notice) | 255‰; 0.4 | 222‰; 0.36 | 236‰; 0.37 | 256‰; 0.4 | 309‰; 0.46 |
| Grudges started (why) | 0 | 0 | 0 | 0 | 0 |
| Grudges and notices running at year end | 0 | 0 | 0 | 0 | 0 |
| Exceptions (let in) at year end | 0 | 0 | 0 | 0 | 0 |
| Transit customers at year end (Gbps) | 24 (7020) | 43 (14000) | 52 (18820) | 52 (19140) | 49 (18980) |
| Transit revenue in the year | $87k | $299k | $898k | $1020k | $1122k |
| Transit bill in the year | $412k | $1509k | $5564k | $8438k | $9770k |
| Transit revenue / bill a month at year end | $17k / $74k | $61k / $288k | $81k / $556k | $85k / $749k | $94k / $822k |
| Customers pay / your own list price there; traffic over transit | 0.87×; 66% | 0.86×; 57% | 0.86×; 54% | 0.86×; 60% | 0.87×; 66% |
| … a Gbps sold / a Gbps over your transit | $2.41 / $9.71 (7636 Gbps) | $4.34 / $15.01 (19176 Gbps) | $4.29 / $14.95 (37181 Gbps) | $4.44 / $16.42 (45601 Gbps) | $4.97 / $15.05 (54576 Gbps) |
| Revenue / costs a month at year end | $444k / $202k | $2620k / $1286k | $5965k / $3550k | $6995k / $4902k | $8474k / $5577k |
| Cash at year end | $352k | $1636k | $5066k | $22211k | $41395k |
| Network: POPs, level, Gbps served, sessions, PNIs | 7, L3, 11494, 121, 7 | 31, L6, 33703, 465, 41 | 43, L9, 68515, 611, 51 | 45, L9, 76453, 588, 57 | 45, L9, 82488, 576, 57 |
| Classic customers signed | 19 | 31 | 37 | 41 | 36 |
| Would switch at your price: home city (median margin) / all POP cities | 0 of 8 (-17%) / 0 of 11 | 0 of 2 (-16%) / 1 of 9 | 0 of 0 (null%) / 1 of 11 | 0 of 0 (null%) / 0 of 9 | 0 of 0 (null%) / 0 of 9 |

### Selective policy

The first day it could sell transit at home (day 88), 23 of 28 networks there would have switched at its price (median margin 35%).

| | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 |
|---|--:|--:|--:|--:|--:|
| Transit prospects (offers opened) | 38 | 17 | 15 | 5 | 2 |
| … signed / declined by the player | 27 / 11 | 17 / 0 | 15 / 0 | 4 / 0 | 3 / 0 |
| Peering requests (yes / no / expired / moot) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 7 (7 / 0 / 0 / 0) | 2 (2 / 0 / 0 / 0) | 1 (1 / 0 / 0 / 0) |
| PNI requests (yes / no / expired / moot) | 18 (11 / 7 / 0 / 0) | 31 (23 / 8 / 0 / 0) | 19 (7 / 12 / 0 / 0) | 14 (9 / 5 / 0 / 0) | 1 (1 / 0 / 0 / 0) |
| Sessions the policy took by itself | 2 | 0 | 0 | 1 | 0 |
| Haggles (matched / met / let go / unanswered) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 0 (0 / 0 / 0 / 0) | 2 (2 / 0 / 0 / 0) | 4 (1 / 3 / 0 / 0) |
| Renewals (hikes over TX_HIKE) | 0 (0) | 0 (0) | 8 (0) | 8 (0) | 14 (0) |
| Departures at renewal by reason | 0 | 0 | cheap 1 | odd 1, cheap 1 | cheap 2, odd 1 |
| Cancelled mid-term over service | 0 | 0 | 1 | 0 | 0 |
| Price cuts (new / deeper / eased / ended), deepest | 8 / 0 / 0 / 0, 10% | 3 / 0 / 0 / 8, 10% | 3 / 0 / 0 / 3, 10% | 0 / 0 / 0 / 3, 0% | 0 / 0 / 0 / 0, 0% |
| Cuts running at year end (city %) | fra 10, lon 10, par 10 | sin 10, fra 10, hkg 10 | lag 10, syd 10, tok 10 | none | none |
| Notices / withdrawn / disputes started | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Your content share; closest big peer to a notice (1 = notice) | 120‰; 0.25 | 136‰; 0.26 | 206‰; 0.34 | 204‰; 0.34 | 277‰; 0.42 |
| Grudges started (why) | 0 | 0 | 0 | 0 | 0 |
| Grudges and notices running at year end | 0 | 0 | 0 | 0 | 0 |
| Exceptions (let in) at year end | 0 | 0 | 7 | 9 | 10 |
| Transit customers at year end (Gbps) | 27 (7560) | 44 (15500) | 57 (20000) | 59 (21700) | 59 (23560) |
| Transit revenue in the year | $112k | $476k | $941k | $1140k | $1189k |
| Transit bill in the year | $404k | $2529k | $5663k | $7291k | $8436k |
| Transit revenue / bill a month at year end | $19k / $67k | $59k / $330k | $85k / $545k | $96k / $634k | $101k / $769k |
| Customers pay / your own list price there; traffic over transit | 0.83×; 56% | 0.84×; 57% | 0.93×; 59% | 1×; 60% | 1.07×; 69% |
| … a Gbps sold / a Gbps over your transit | $2.51 / $9.40 (7157 Gbps) | $3.78 / $16.53 (19937 Gbps) | $4.23 / $15.17 (35946 Gbps) | $4.41 / $14.21 (44643 Gbps) | $4.27 / $13.23 (58103 Gbps) |
| Revenue / costs a month at year end | $737k / $297k | $2330k / $1465k | $5039k / $3312k | $6896k / $5155k | $6707k / $5338k |
| Cash at year end | $361k | $2214k | $5372k | $16326k | $37125k |
| Network: POPs, level, Gbps served, sessions, PNIs | 12, L4, 12778, 184, 11 | 25, L4, 35247, 346, 34 | 40, L8, 60929, 539, 41 | 45, L9, 74115, 572, 50 | 45, L9, 84401, 553, 51 |
| Classic customers signed | 18 | 37 | 36 | 46 | 42 |
| Would switch at your price: home city (median margin) / all POP cities | 0 of 6 (-19%) / 0 of 8 | 0 of 1 (-5%) / 0 of 3 | 0 of 0 (null%) / 1 of 12 | 0 of 0 (null%) / 0 of 9 | 0 of 0 (null%) / 0 of 9 |

## Findings

Against design.md's intent and its named risks:

1. **The market is too generous at the street price, as the known signal said.** On the first day the player could
   sell at home, 21 of 25 networks in Frankfurt (Open) and 23 of 28 (Selective) would have switched at its price with
   the rule at 0%, and the median one by 35 to 39 points more than it needs (gain − `thrIn()`). The player's own rule
   (`TX_CUT`) is therefore irrelevant: nearly everyone comes at the street price. Players do not feel it as a flood,
   because `TX_OPEN` and the monthly cadence cap the flow at about 35 to 38 prospects in year 1; they feel it as a market
   that is spent: prospects fall 35 → 19 → 10 → 3 → 1 (Open) and 38 → 17 → 15 → 5 → 2 (Selective), and the customer
   count is flat from year 3 (about 50 and 59). The cause is §1's `pay`: a network weighs your street price against its
   own seller's full price, and most networks in a city sit on a seller dearer than the cheapest.
2. **Not buried in requests.** At the busiest (year 2) about 3 PNI requests and 1.5 prospects a month; none expired.
   An Open player gets no peering request at all (the policy admits everyone; the route servers already carry them, so
   even the auto-accepted sessions are 0 to 2 a year). A Selective player gets 7, 2 and 1 in years 3 to 5, all
   answered yes, so 10 exceptions by year 5.
3. **Rivals barely bite.** Renewals start in year 3 (terms are 24 to 60 months): 3, 7 and 15 (Open), 8, 8 and 14
   (Selective). Haggles: 1 a year (Open), 2 and 4 in years 4 and 5 (Selective); departures for a cheaper seller 1 to 2 a
   year. A haggle needs the street price to have fallen since signing by more than the network's loyalty (`thrOut()`,
   about 10% at the median); a 10% cut, which ends a year after the signings that caused it, rarely does that, and the
   signings that cause cuts are over by year 3. No constant fixes this (see the rejected tries below): the rival
   answers when it loses a customer, and by the time that customer renews, two to five years later, the answer is over.
   If rivals should bite at renewals, the change is in kind, not size: for example a seller also cuts (or offers its
   cut price as the alternative) when one of its former customers comes up for renewal with you. Left for the user.
4. **Cuts do not spiral.** 7 to 8 new cuts in year 1, 2 to 4 in years 2 and 3, all 10% deep, all ended by year 4.
   (In an earlier run where the player's service was poor, customers cancelled and came back as prospects, and
   Frankfurt reached the 30% cap in year 2, then eased to 10% by year 4: bounded as designed.)
5. **Disputes never happen to this player.** No notice in ten player-years. The player's content share is 12% to 31%
   (transit customers count as eyeball or carrier), and the closest any big peer came to a notice was 0.25 to 0.46 of
   the threshold. That is the design ("an eyeball-heavy player is not depeered"): with Tier 1s' content at
   `TX_CONT` 50, a restrictive Tier 1 (3:1 × `TX_DRIFT` 1.5) gives notice only from about 575‰ content, a selective one
   from 800‰. No grudges either: the player never depeers, and only one renewal was a hike over `TX_HIKE`.
6. **Transit revenue against the transit bill**: $87k against $412k in year 1, $1.12M against $9.8M in year 5 (Open);
   $1.19M against $8.4M (Selective). The bill carries all of the player's traffic, so the ratio is not a margin, but per
   Gbps customers pay 0.83× to 1.07× the player's own list price in their city, with 54% to 69% of traffic leaving over
   transit: reselling transit earns only on what peering carries. That is v1's pricing (the street price is the
   cheapest seller's list price times `txSize()`, 0.85× from 400G) and outside this change's constants (non-goal: the
   fixed-fee balance pass), noted for that pass.
7. **Also seen (not a constant):** a transit customer whose service mood reaches 0 is cancelled mid-term by the classic
   day tick (`88-days/10-day-tick.js`), which bypasses `clGone()`: no `S.tx.no` cool-down, no "lost" tally, no mood
   change, so the same network can come back as a prospect the next month. 19 of 32 accepted prospects did this in year 1 of the
   poor-service run.
8. The player's bot itself went bankrupt once (Selective, tweak C below, day 426): its cash reserve is simple. That run
   only gives year 1.

## Proposals (not applied)

Each was tried by redefining the one function that reads it in the page (`--tweak`), not by editing the game.

| Finding | Change | Why | Measured (seed 7) |
| --- | --- | --- | --- |
| 1 | A new `TX_PREM = 0.25` in `45-net-ledger.js`: every network counts that share of its seller's premium over the street price in `txLedger()` (`pay = st + (pay − st) × TX_PREM`), quality first half of it (today: quality first ½, everyone else all of it) | A network on a dear seller is there for reasons the ledger does not see (reach, quality, inertia); only part of the premium is money it would move for. At 0.25 the median network at home sits just over its threshold at the street price, so the player's rule (10–30% under street) decides who comes | First-day would-switch at home: Open 21/25 (median +39 pts) → 18/25 (+5); Selective 23/28 (+35) → 18/28 (+3). Year 1 prospects 35/38 → 33/37 (flow is `TX_OPEN`-bound). At 0.5 the median fell only to +21/+17 with 21/25 and 22/28 still switching |
| 5 | Optional: restrictive Tier 1s' ratio in `txCond()` 300 → 200 (2:1) | 2:1 is what published Tier 1 peering policies usually ask; it moves the notice threshold from about 575‰ content to about 350‰, so a player with hosting and content customers meets disputes, an eyeball-led one still does not | Not rerun: this player peaks at 31% content (closest peer would be 0.69 of a notice at 2:1), so it would show nothing here |
| — | Rejected: `TX_WAR_STEP` 0.10 → 0.15 | Tried for finding 3: a step that moves the street price past the median `thrOut()` | Haggles Open 0/0/1/1/1 → 0/0/2/3/2, Selective 0/0/0/2/4 → 0/0/0/2/2; and easing a 15% step raises the street price by 18%, over `TX_HIKE`, so cuts that end start hikes and "price" departures (2) |
| — | Rejected: `TX_WAR_HOLD` 365 → 730 | Tried for finding 3: cuts then run into years 3 and 4 | Haggles unchanged (Open 0/0/1/1/1, Selective 0/0/0/2/1): holding a cut longer does not make the street fall after signing |
| — | Rejected: everyone's `thrIn()` +0.10 | Tried for finding 1 | Would-switch 21/25 → 19/25 (+29), 23/28 → 21/28 (+25): too weak, and as a real `thrIn()` change it would come with `thrOut()` |

Unchanged: `TX_ASK`, `TX_OPEN`, `TX_ASK_DAYS`, `TX_NO_ASK`, `TX_WAR_N`, `TX_WAR_MAX`, `TX_NOTICE`, `TX_DISPUTE`, `TX_HIKE`,
the personalities' weights.

## Decided after play (2026-12-12)

The user took four changes from the findings above. On grudges, in the user's words: "in the end it's business, nobody
won't take your money … if you come back and have money, the grudge won't stop this, so this grudge and holding back
is too hard."

1. **What a network pays is a contract, not the list price** (finding 1): `pay = street + (list − street) × TX_PREM`,
   `TX_PREM = 0.25`, quality first `TX_PREM_Q = 0.125` (first built at 0.5, which made quality-first networks the most eager to
   switch; lowered at the merge so they are the hardest to win on price, as "half the premium" meant), in `txPays()` (`45-net-ledger.js`), read by the ledger, the prospect's card (`txWhy()`), the panel and a
   renewing customer's alternative (`txAlt()`). A seller's cut under the street price is paid as it is.
2. **A grudge raises the price, it does not block business**: while one is in effect `thrIn += TX_GRUDGE` and
   `thrOut −= TX_GRUDGE` (`TX_GRUDGE = 0.20`); the network may become a prospect, ask for peering or a PNI, haggle and
   renew. Only a dispute (`'ratio'`, `'vol'`) or the player's depeer keeps a network dark. A hike no longer has a
   departure of its own: nobody pays more to switch, except in a grudge, where a `thrOut` under 0 takes the network to
   a seller that is no cheaper (`'price'`, named as the grudge). Without that exception a hike could never drive a
   customer away: a hike means the player's quote rose above the signed rate, so the renewal price is that quote, never
   above the street price, which is the alternative; and the grudge (120–365 days) is over before the next renewal
   (terms of 24–60 months).
3. **No cool-down after a network leaves** (at renewal, or cancelled mid-term over outages): its mood and the player's
   service decide when it comes back. The cool-down stays after the player declines a prospect or lets one expire.
4. **Restrictive Tier 1s ask for 2:1** (was 3:1): notice from about 350‰ of the player's traffic being content (was
   about 575‰).

**2026-12-12 evening, from a year of the user's own game** (Wholesale, Tier 2, 23 POPs): an under-built Hong Kong
(demand 1,300 Gbps, served 400) churned. Prospects only asked whether the city was served in full today, so networks
signed, the city drowned, they cancelled over outages, the city looked fine again and they were offered again weeks
later; VNPT signed about 10 times and StarHubble 7 in the year, and every re-signing was a new loss for the rival
seller, whose Hong Kong cut reached 30% on that alone. The user kept "no cool-down after leaving" and took two fixes:
5. **A prospect needs room** (design §5): a network comes only if the city stays served in full with its Gbps added
   (`txFits()`: the spare on the city's exits and the links leaving it, at most its routers' room; the ledger's `fit`).
   The prospect, the network panel and the city's "would switch" agree; the city's Transit tab says how much room it has.
6. **No phantom losses** (design §8): signing again within a year of its last signing (`S.tx.m[id].sg`) is no new loss
   for the seller.

### Year 1 again, with all four

`node scripts/play-wholesale.js --years 1` (seed 7, Frankfurt), against year 1 of the five-year runs above. Year 1 has
no renewal, departure, grudge or notice in either run, so what moves is change 1 (and the game around it).

| | Open, before | Open, after | Selective, before | Selective, after |
|---|--:|--:|--:|--:|
| First day it could sell at home: would switch (median margin) | 21 of 25 (+39%) | 19 of 25 (+21%) | 23 of 28 (+35%) | 21 of 28 (+21%) |
| Transit prospects in year 1 (signed / declined) | 35 (24 / 11) | 34 (23 / 11) | 38 (27 / 11) | 39 (26 / 13) |
| Transit customers at year end (Gbps) | 24 (7020) | 23 (6020) | 27 (7560) | 26 (7960) |
| Transit revenue in the year | $87k | $82k | $112k | $97k |
| Content share; closest big peer to a notice (1 = notice) | 255‰; 0.4 | 177‰; 0.31 | 120‰; 0.25 | 119‰; 0.24 |

The year-1 flow stays `TX_OPEN`-bound (about 35 prospects either way). The quality-first share is what sets the first-day
margin, because Frankfurt's networks on dear sellers are many of them quality first. The same year with only that share
changed (`--tweak` redefining `txLedger()`):

| Quality first counts | Open: would switch (median margin), prospects | Selective: would switch (median margin), prospects |
|---|--:|--:|
| 0.125 (half of `TX_PREM`, the proposal above) | 16 of 25 (+5%), 32 | 16 of 28 (+3%), 36 |
| 0.25 (as everyone) | 19 of 25 (+13%), 34 | 20 of 28 (+12%), 39 |
| 0.5 (chosen) | 19 of 25 (+21%), 34 | 21 of 28 (+21%), 39 |

At 0.5 quality-first networks are the keenest to switch on price at the street price; if the player's own rule should
decide more of who comes (finding 1's aim), `TX_PREM_Q` is the constant to lower.

## 7.1: the test tiers

Fast tier green (1568 on the merged branch). Slow tier 100 of 102: the two failures fail the same way on v1 (57e18bb1)
and touch nothing of v2: `frame-pacing.slow.test.js` "the latency floors read kept hop costs" (82321 floors differ)
and `agent-relay.slow.test.js` "dev.js --https binds loopback too" (a 30 s timeout on the build box).

## 2.3 / 7.2: performance (all of v2 merged, 7b790cf5)

Big-network fixture against `origin/main` (`npm run perf -- --base-ref origin/main` on the build box):

| What | Base | This PR | Change | p | |
|---|--:|--:|--:|--:|---|
| Routing: compute() | 34.1 | 30.9 | -10% | 0.15 | ≈ |
| One game day: dayTick() | 36.5 | 40.9 | +12% | 0.87 | ≈ |
| An action: after() | 2.26 | 2.33 | +3% | 0.68 | ≈ |
| Side panel and left list | 15.5 | 15.8 | +2% | 0.84 | ≈ |
| NOC dashboard tabs | 37.2 | 43.3 | +17% | 0.53 | ≈ |
| Map at three zoom levels | 4.30 | 4.23 | -2% | 0.80 | ≈ |
| The NOC intern's shift: opsDay() | 2.21 | 2.27 | +3% | 0.65 | ≈ |
| One game day in play: page time only | – | – |  |  |  |

✅ Routing results are identical to the base.

No slowdowns beyond noise.

The Wholesale game (`node scripts/perf-wholesale.js --base-ref 57e18bb1`, v1 as the base):

| What | Base (57e18bb1) | This checkout | Change | p | |
|---|--:|--:|--:|--:|---|
| A day, mean | 13.7 (13.1–14.3) | 15.1 (14.4–15.6) | +10% | 0.002 | ≈ |
| A day, median | 12.0 (11.6–12.3) | 13.3 (13.1–13.4) | +11% | 0.002 | ≈ |
| A day, 95th percentile | 20.0 (19.1–20.9) | 21.7 (20.3–21.9) | +8% | 0.003 | ≈ |
| A day, the slowest | 42.9 (27.6–58.1) | 45.1 (32.3–60.5) | +5% | 0.61 | ≈ |
| All 730 days | 10003 (9578–10437) | 11041 (10532–11402) | +10% | 0.002 | ≈ |

A Wholesale day was about 1.3 ms (10%) dearer than in v1, all of it in `txDay()` (0.94 → 2.08 ms; `compute()` the same):
`txFree()` over every exchange once a day (0.47), the ledgers (0.34), `txChoose()` (0.18), the price table (+0.14).
Fixed (branch `v2-speed`): one network is asked about alone (`txFreeOf()`, `ixSesHas()`), and the sellers' prices are
built once a game (`txSellers()`). After, against v1: a day 13.5 ms against 13.8 (−2%, p 0.80), 95th percentile 19.9
against 20.0; the big-network fixture against `origin/main` unchanged, routing identical. v2 still adds about 0.7 ms a
day (the ledgers 0.32, request toasts 0.09), which the sellers' table pays back.

## Agent playtest findings, checked in the code (2026-12-15)

Seven problems agents reported while playing through the game server (milestone 2, part two), each read in the code of
`v2-market` (3a6ccd4d) before it became a task. Five are real and are tasks 10.1–10.4 and 10.6, one is the warning of
10.5, and one is not a game bug.

| Finding | In the code | Task |
| --- | --- | --- |
| `pniAll` ignores the intern's cash floor (cash ~$100k → $6.6k in one call) | Real. `ACT.pniAll` only checks `spend(b.cost)`; the floor (`S.ops.floor`) is only read by the intern's own jobs (`X.can()`), and the intern's PNI order stops at it. A hand order may go under the floor, so the fix is a default that keeps it, not a wall | 10.1 |
| Adding optics passes the dry run, then fails with "No room on Rainbow lite system" | Not reproduced. The `addCh` quote and the action call the same `chWhy(l, o)`, and the dry run reports the reason in `quote.blocked`. A probe (sandbox, Real optics, a Rainbow-in-a-Box fibre Frankfurt–Amsterdam, dry run then real call each time) blocked the 17th 400ZR+ channel in both with "No room on the Rainbow-in-a-Box DWDM: 0 GHz free". Most likely the agent read `outcome: 'quote'` as a pass, or ran several real calls after one dry run. Suggestion only: a `wouldApply` flag on quotes | none |
| "No free router ports" does not say which POP | Partly. "No free router ports in {city}" names the city everywhere (`portGate()`, `pniQuote()`, puzzles, LAG splits); routers at a POP share their ports, so there is no "which router". But "Your router can't take a {port} port" (`actions.your_router_can_t_take_a`: `pniQuote()`, `buyTransit`, `buyIx`, NNI ports, the agent's quotes) names no POP, which in the bulk sheet's list is ambiguous | 10.2 |
| `advance` does not stop when a fibre cut takes the only link to a POP | Real. `apiAdvanceDay()` stops only for `S.lost` and an open window | 10.3 |
| The intern's router budget default is too low | Real. Default $250k a month (`OPS` routers `cap`); the Absolute Unit 3.2T costs $600k and the Arrrhipster 7800R5 $450k (level 7 and 9), and a swap costs the model's price times the POP's routers, so `X.can('routers', cost)` fails every month at the default | 10.4 |
| One fibre cut cancels every business customer at a POP, with no warning | Real (no rule change asked). The day tick takes up to about 43 mood points a day from a customer served at 0% (`(0.95 − sf) × 45`), so three days of a cut-off POP cancels them; the only redundancy lines are the link panel's "only link between these cities" and the city panel's one-router note. Nothing says a POP hangs on one link | 10.5 |
| Many content networks depeering at exchanges is log noise (8 in a year) | Real. `snub()` (big selective networks, 22% per 150-day window per exchange) ends sessions in the day tick with one `toastT1` line per session | 10.6 |

## Group 10: the playtest fixes, measured (2026-12-16)

`npm run perf -- --base-ref origin/main` (big-network fixture, 104 POPs, 146 links; headless, median of 15 runs, ms),
on `v2-fixes` with 10.1–10.6:

| What | Base | This | Change | p | |
|---|--:|--:|--:|--:|---|
| Routing: compute() | 18.4 | 18.6 | +1% | 0.93 | ≈ |
| One game day: dayTick() | 22.9 | 21.4 | -7% | 0.71 | ≈ |
| An action: after() | 1.17 | 1.15 | -1% | 0.80 | ≈ |
| Side panel and left list | 8.79 | 9.57 | +9% | 0.034 | ≈ |
| NOC dashboard tabs | 23.4 | 22.7 | -3% | 0.081 | ≈ |
| Map at three zoom levels | 3.03 | 2.93 | -3% | 0.25 | ≈ |
| The NOC intern's shift: opsDay() | 1.72 | 1.79 | +4% | 0.62 | ≈ |

Routing results identical to the base; no slowdowns beyond noise. `spofOf()` on its own (median of 15): big network
0.38 ms worked out, 0.02 ms kept (same live shape), `spofDay()` 0.04 ms; huge network (402 POPs, 1,054 links, 22 single
links) 4.9 ms worked out, 0.19 ms kept, `spofDay()` 0.16 ms. The side panel's +0.8 ms is the NOC tab's new list
(`spofList()`: the customers behind each link, counted on each draw).

Checked by hand (Chromium, dev page): Amsterdam's Infra tab with the warning at 360×740, 740×360 and 1440×900 in English,
German and Japanese: the line wraps, its two buttons fit, nothing scrolls sideways; the bulk PNI sheet over the floor at
360 px in German (two buttons and Cancel wrap onto two rows).
