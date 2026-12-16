# Proposal

## Why

After `v1-transit-customers` the player sells transit to named networks, but the market stands still: networks wait to
be picked, nobody answers a price cut, and refusing to peer costs nothing beyond the transit bill. A market the player
can simply out-price is solved once. This slice makes the other networks act on their own, each from what it pays,
what it could pay elsewhere and how the player treats it, so that pricing and peering stay decisions for the whole
game.

Milestone 2 (decided with the user on 2026-12-12) gives the player the other half of a carrier's life: charging for
peering. Early on a small player peers with everyone; grown, it can withdraw from the public exchanges, make its own
exchange the door, and charge for PNIs. Today none of that is possible: the player's exchange may not stand next to a
public one, its members arrive by chance, pay one fee and never leave, and only a few networks ever charge for
peering, always the player.

## What Changes

All of it only in a Wholesale game (`txOn()`); a classic game and Multimode take no new path, except part two's fixes
from agent playtests and the Tier 1 club's hold, which apply to every game (below).

- **Every network keeps a ledger.** Once a month each network works out what it pays for transit today, its
  alternatives (the cheapest seller in its city, the player's offer, peering with the player) and how well the player
  serves it. Nothing is simulated: the ledger is a few sums over what the network already is (type, size, cities,
  exchanges, upstreams, policy, its seller's price) and what the player's routing already computed (the traffic
  between the two, its ratio).
- **A few numbers that evolve.** Each network has a personality from a seeded hash (price hunter, loyal, quality
  first, touchy), a growth rate, a mood towards the player and, after a depeer or a price hike, a grudge with an end
  date. Only mood and grudges are stored, and only for networks where they differ from the default.
- **Networks decide once a month**, spread over the month: when the best alternative beats what they have by more
  than their loyalty, they act.
- **What they do on their own:**
  - ask the player for peering when traffic and ratio fit their policy, and for a PNI when the traffic outgrows the
    exchange; a PNI they ask for is shared: they pay half of it, or all of it when the player outranks them;
  - ask for transit: the prospects of v1, now earned from the ledger instead of one price test;
  - haggle at renewal, knowing their alternative;
  - leave at the end of a term for a cheaper seller or after being served badly;
  - **sellers fight back:** a seller that loses customers to the player in a city cuts its price there, so the street
    price and the player's margin fall where the player is strong;
  - **big networks depeer** the player, with notice, when the ratio or the volume no longer fits their policy.
- **The player can answer.** Requests arrive in the Deals tab and the market window; the player accepts, declines or
  lets them expire. The player may also depeer one network on purpose, or let one peer despite the policy.
- **Seeing it.** A network's panel says how it sees the player (personality, mood, grudge, what it pays, what would
  win it). The market window gains the price cuts, grudges and open requests. Every move is a line in the log.
- **Copied, not shared.** The shapes come from Multimode's player-to-player deals (policy and conditions, condition
  check, ratio estimate, depeer on a drifted ratio, offer, accept, run, renew), rewritten in a separate local module.
  No Multimode file changes; a Wholesale game can never join Multimode.
- Prices move only as a stored cut on top of each seller's static price; network data, traffic shares and cones are
  never changed at runtime, so routing and Multimode's price ceiling read exactly what they read today.

**Milestone 2: charge for peering, and your own exchange as the door** (also only in a Wholesale game):

- **The policy is one card of separate settings, and it is the automation.** Public exchanges: Open, Selective (with
  the bar), Only on my exchange (with its reach: networks under the bar, networks the player outranks, everyone) or
  Closed. PNI requests: free, cost shared (milestone 1's rule, the default), paid at a flat monthly level, or "join my
  exchange". The player's exchanges: a member price level (cheap, market, premium) and a style (an honest list price
  or DE-KICKS style). The policy answers requests by itself; the player overrules it per network.
- **Your own exchange as a market.** It may stand next to a public exchange. Members join and leave month by month on
  price against what it is worth to them, which grows with the members and traffic already there; DE-KICKS style
  earns more per member until their moods and ledgers catch up; a public exchange that loses members to it cuts its
  port price, as rival transit sellers do.
- **Paid PNIs.** Flat fees a month at a level; every network weighs joining the player's exchange, a PNI on the
  player's terms, buying transit or going around (whose traffic then crosses the player's own transit). A paid level
  re-prices existing PNIs: networks pay, stop using them, or, if big, give notice of depeering, a new reason in
  milestone 1's disputes.
- **PearingDB.** Unlisted, networks ask without knowing the policy, and each request it declines costs a little mood
  (counted in the desk's weekly line). A listing for a small monthly fee publishes the policy and prices, so networks
  go straight to their real choice.
- **Judged by simulation:** the 15-year comparison is run again with a player that turns restrictive mid-game.

**Milestone 2, part two: steer, don't wall** (decided with the user on 2026-12-15, after 15 years of play chasing Tier 1
in `simulate-15y-t1.md` and agent playtests). In the user's words: "a network is organic, steer it with policies
instead of hard all-or-nothing rules"; reaching the goal "may cost money, but you should not go bankrupt or migrate
frantically". In a Wholesale game:

- **A transit policy that steers.** A transit row on the policy card: Keep transit (as today), Transit as backup, or Go
  transit-free. The NOC intern carries it out gradually: a few cities a week where peering and PNIs carry the traffic
  and service stays up, a two-week watch, transit put back where service falls; within its budgets and cash floor.
- **Tier 1 is a state you hold.** Every Tier 1 over a PNI, everyone reached without transit, at most 2% of the traffic
  over transit and 97% served, held for 30 days; up to 14 days in a row of lapses (a cut, a short dispute) are forgiven.
  The one-click win (cancel every port, serve 79%) is gone, and the reason not to be Tier 1 says how many cities and how
  much traffic are left.
- **A softer ratio rule.** A ratio breach costs money first (a settlement for the excess), and a notice comes only far
  past the limit or when the player refuses to pay; content the player's own users watch no longer counts as sent to
  the Tier 1s; each network has its own tolerance and only one starts in any week.
- **Thresholds with grace.** The fix that stopped peering offers flapping at a network's minimum (c7c7a35a) extends to
  the networks' own requests, the Tier 1 club (every game) and the player's rank for the policy.
- **Things only a Tier 1 can do** (the designer, 2026-12-16; no price premium, since a Tier 1 here usually sells cheaper
  than a Tier 2). While the player holds Tier 1: **tenders**, a new kind of big, well-paid business customer
  (ministries, central banks, stock exchanges) that signs only with a Tier 1 carrier, with the requirement on the offer,
  and that re-tenders 90 days after the label is lost unless it is won back; and **the ratio rule from the other side**,
  a Ratio row on the policy card (None, 4:1, 2:1) with which networks that send the player far more than they take
  back (in practice the big content networks) pay a monthly settlement, §29 mirrored, or go around with notice,
  their traffic then crossing the player's PNIs with the Tier 1s. Settlements received are revenue in every money view
  and in Transit Authority.

Fixes from agent playtests, in every game (not only Wholesale), each with its own test: the bulk PNI order keeps the
cash floor, a refused port names its POP, the game server's `advance` stops when a POP is cut off, the intern's router
budget fits the next router, a warning shows which links alone connect POPs and what hangs on them, and content
networks' depeerings at exchanges become one line a week.

Not in this slice, noted so they keep their place in the order:

- Rebalancing the base game's fixed fees (IX ports, PNIs, transit port fees) and regional multipliers that the price
  research found off (`openspec/changes/archive/2026-12-12-v1-transit-customers/research-prices.md` §6.2, items
  3–6). A separate change.
- Prospect pacing (how many prospects, how often): parked (the user, 2026-12-15). The market drying up after year 3
  matters mostly in home-broadband games, where cash floods in, and home broadband is probably overpowered in general:
  a base-game balance item for a later change. In Cable broker games cash is short early and accepting every transit
  prospect overwhelms the network quickly, so the pacing is less of a problem there.
- From the earlier sketch, each a later change: the sales desk's wholesale rules (introductory discount, floor, price
  per region); several doors into the Tier 1 club; a network buying in more than one city; a Tier 1 refusing to peer
  with its own customer; leverage; per-customer "no transit via X". (Paid peering and the player's own exchange as the
  door are milestone 2 above.)
- Parked by the designer (2026-12-16), two more things only a Tier 1 could do: **depeering as a sales tool** (only a
  Tier 1 can cut a Tier 2 off so that it buys transit from the player, the "leverage" above) and **paid PNIs that only
  stick for a Tier 1** (a PNI price a network pays only to a Tier 1, which it cannot route around).

## Capabilities

### New Capabilities

- `network-ledger`: what each network works out once a month, its personality, growth, mood and grudges, when it
  acts, and how the player sees it.
- `network-requests`: what networks ask the player for on their own (peering, a PNI) and how the player answers.
- `transit-rivals`: sellers cutting prices where they lose customers, how a cut is shown, and customers haggling
  before renewal.
- `peering-disputes`: big networks depeering the player when ratio or volume drift, the player depeering a network
  on purpose, and the exceptions the player makes to its own policy.
- `paid-peering` (milestone 2): the PNI setting and its terms, paid PNIs and their re-pricing, how every network
  weighs the player's prices, the policy answering requests by itself, the PearingDB listing, disputes over price, and
  peering income.
- `own-exchange-market` (milestone 2): the player's exchange next to a public one, members joining and leaving on
  price against value, the member price level and DE-KICKS style, and public exchanges cutting their port price.
- `transit-policy` (milestone 2, part two): the transit row on the policy card and the NOC intern carrying it out.
- `tier1-status` (milestone 2, part two): Tier 1 held for a month with grace in a Wholesale game, and how far it is;
  tenders, customers who sign only with a held Tier 1, and the cure period when it is lost.
- `held-thresholds` (milestone 2, part two): bars that, once met, hold until the numbers fall 10% under them.
- `single-points-of-failure` (milestone 2, part two, every game): links that alone connect POPs, and what hangs on
  them.

`peering-disputes` (new in this change) also gains part two's money-first ratio rule and, for a held Tier 1, the
ratio rule from the other side (the card's Ratio row, settlements received, networks going around).

### Modified Capabilities

`v1-transit-customers` is archived and its specs are in `openspec/specs/`; this change modifies two of them.

- `transit-customers`: the street price follows a seller's cut and is no longer always the cheapest price the player
  could buy at ("A network's street price is what it would pay on its own"); prospects come from each network's
  monthly decision instead of one price test, loyalty follows personality and mood, a grudge raises it, and a customer
  that leaves gets no cool-down ("A prospect appears only when the player's offer is good enough"); a customer that
  leaves gets its sessions back only when a dispute or the player's depeer ends ("A network is a customer or a peer,
  never both"); renewal keeps the signed
  price, or today's quote when higher, may follow a haggle, and the departures name their reasons ("Transit customers
  sign for a term and renew on today's terms").
- `peering-policy`: the player's exceptions, disputes and the player's own depeer of one network come before the
  policy (Open, Selective, Closed, the PNI exception, refused traffic, loosening). Milestone 2 adds the policy card of
  separate settings and "Only on my exchange" (ADDED), lets the PNI setting decide PNI terms ("A PNI is the player's
  own exception"), has the policy decline the networks' own refused requests too ("The peering desk follows the
  policy"), and extends the preview to every setting ("The game says what a policy change will do before it
  happens").

## Impact

- **Game code** (`src/game/`): new topic files in `60-features/` after the v1 market files (ledger, requests, price
  cuts, disputes); one-line hooks in the policy filter and `peerOk()` (`70-rules/20-exchanges.js`,
  `70-rules/70-sold-out.js`), the PNI exit and bill, contracts (`80-simulation/75-customer-lifecycle.js`), the v1
  prospect round (`43-transit-prospects.js`) and street price (`42-transit-market.js`); actions in
  `90-actions/54-wholesale.js`; the network panel, the Deals tab and Transit Authority.
- **No Multimode or federation file changes.** `fedCeil` and every fed path read the static prices as today.
- **Saves**: new fields inside the existing `S.tx`, with defaults in `txNew()` and repair in `txFix()`; sparse, so a
  save grows by a few entries per network the player has dealt with.
- **Translations**: every new string in English and the seven other languages.
- **Agent facade** (`src/agent/`): new actions classified, new state documented.
- **Tests**: a new suite `tests/wholesale-2.test.js`, seeded.
- **Performance**: about 11 networks decide per day, each a few sums; nothing per frame and nothing new in routing.
  Measured against `main` on the big-network fixture and on a Wholesale game.
- **Milestone 2**: two new topic files in `60-features/` after the dispute file (the exchange market, paid peering);
  one-line hooks in `txRefuses()`, `ixMul()`, `foundIxWhy()`, the day tick's member join, `compute()`'s revenue and
  PNI exits; the policy card and preview (`70-rules/40-peering-desk.js`); the exchange, PNI and network panels and
  Transit Authority. The player's exchange next to a public one gets its own exchange id (`city~me`), so every read of
  the player's exchanges by city is checked. Saves: new fields in `S.tx`, on the player's exchanges and on PNIs, with
  defaults that reproduce milestone 1. Tests in one new suite, `tests/wholesale-9.test.js`. `scripts/play-smart.js`
  learns a mid-game turn for the 15-year comparison.
- **Milestone 2, part two**: one new file `60-features/49-transit-policy.js` (the transit steps, Tier 1 held); hooks in
  the intern's transit order, `isTier1()`/`t1Why()` and the broker's path behind `txOn()`, `48-peering-disputes.js`
  (settlements, the mix, tolerances), `peerHeldDay()` and `t1Club()`; the cost line in `compute()`. The playtest fixes
  touch the bulk PNI sheet, the port messages, the intern's budget, the day tick's snubs and the peering desk's line,
  the city and link panels (single links) and the agent facade (`status`, `advance`, `hot_spots`, `pniAll`). Saves: new
  fields in `S.tx`, on transit ports, in `S.peerHeld` and `S.pdesk`, all defaulted and repaired. A classic game changes
  only by the club's hold and the fixes. New strings in all eight languages; tests in `tests/wholesale-9.test.js` and
  the topic suites of the fixes; measured as everything else; judged by a 15-year run with the intern going
  transit-free.
- **Only a Tier 1 can do this** (part two, §36): a new business kind `tender` and requirement `tier1`
  (`40-progress/10-businesses.js`, `80-simulation/60-requirements.js`), tenders and the cure in `49-transit-policy.js`,
  the Ratio row on the card, settlements received and going around in `48-peering-disputes.js`, a revenue line in
  `compute()`, and one set read by the Tier 1 PNIs' exits (in the route cache's key). Saves: `S.tx.pp.rr`, `S.tx.ro`,
  `S.tx.tb`, `S.tx.t1.l`, `rs`/`rd` on `S.tx.m`, all defaulted and repaired. A new gameplay rule (M18) with its test;
  new strings in all eight languages; no new action (`txPol` takes the row, tenders are accepted as any offer).
