# Design

## Context

See `proposal.md` for the motivation and the four specs for the behaviour. What shapes the approach:

- The game is one saved object `S`, a recomputed result `R`, a day loop and an `ACT` map of actions. Code lives in
  small topic files that share one top-level scope; a file may only use top-level values of earlier files.
- A Normal game can start with extra options (`GAME_MODS` in `40-progress/30-rules.js`, read with `modeOn(id)`).
  They are stored in `S.rules.mods`, validated by `makeRules()`, listed automatically on the title screen, locked
  for the life of the save, and already bar the game from multiplayer.
- Networks carry what this needs: `up` (who they buy transit from), `share`, `pops`, `ix`, `pol`, `type`. The cone
  tables `CONE`, `CONE_S`, `DOWN` and `ANC` are built from `up` at load.
- A customer is an entry of `S.biz` with a type from `BIZ_T`. An IP customer adds its `bw` to the demand of its
  city and is billed as `bw × rate × service`. Offers live in `S.offers` and are signed by `ACT.accept` or by the
  sales desk, which trials them first.
- `ixSessions(c)` decides who the player peers with on an exchange; `compute()` turns sessions, PNIs, caches and
  transit ports into the exit list. The route cache keys on every exit and what it reaches.
- Multiplayer already models "a network buys transit from me" (`fedDealExits()`): an exit of kind `p` labelled as a
  customer.
- House rules that bind every step: old saves load, every string is translated in 8 languages, new panels work at
  360 px, performance is measured against `main`, and seeded suites must not change.

## Goals / Non-Goals

**Goals:**

- The whole feature sits behind one check, `txOn()`, so a classic game takes no new code path.
- Reuse offers, signing, the sales desk, billing and contracts instead of building a second customer system.
- No new exit kind in routing.
- Every market decision is a hash of the save's identity and the day, never `Math.random`.

**Non-Goals:**

- No change to routing's core (`29-route-core.js`), to billing formulas, or to the classic offer generator's random
  stream.
- No reaction from other networks to what the player does (that is `v2-transit-market-moves`).
- No balance pass beyond "about the money the made-up ISPs brought".

## Decisions

### 1. A game option, not a new default

Wholesale is a seventh entry in `GAME_MODS`, id `wholesale`. Everything else asks `txOn()`
(`modeOn('wholesale') && !hyper()`). The charter is picked after the game starts, so a Wholesale game can still become
a Hyperscaler; a Hyperscaler sells cloud bundles only, so there the option does nothing.

*Why:* the seeded suites and the big-network fixture are classic games; an option keeps all of them byte-identical
and makes the feature easy to compare against the classic game side by side. The option is locked at the start, so
no save ever holds both made-up ISPs and transit customers, and no migration is needed.

*Alternative:* on for every new game in the fork. Simpler to find, but it changes the seeded suites' offers and
makes every upstream merge harder to verify. It can become the default later by changing one line.

### 2. A transit customer is an `S.biz` entry of a new kind

`BIZ_T.tcust` (flag `net:true`, level 2, rate from the street price). A customer carries `net` (the network's id),
`city`, `bw`, `rate`; its `name` is the network's name at signing. Prospects are ordinary offers of that kind.

*Why:* demand, billing, mood, the customer lists, the sales desk's trial, its per-kind switch and contracts all work
on `S.biz` and `S.offers` already.

*Alternative:* a separate `S.txc` list. Cleaner naming, but every list, sum and panel would need a second branch.

Consequences to handle: `slKinds()` must hide the kind outside Wholesale games (as it hides `br` kinds until seen);
`clKind()` treats it as wholesale (`whole`).

### 3. Street price reuses the multipliers the player already pays

```
street(c)  = ISP_RATE × regionMult(c) × mkt()        ISP_RATE = BIZ_T.isp.rate (15)
myPrice(c) = street(c) × (1 − TX_CUT[S.tx.cut])       TX_CUT = [0, 0.10, 0.20, 0.30]
```

`regionMult()` already holds the regional factor, the thin-market factor and the hand-set markets. In a European
hub this gives exactly today's downstream-ISP rate, so the economy starts where it is. Elsewhere it pays more than
today: the classic downstream ISP pays a flat $15 in every city (only Australia's ARPU differs), so selling in Asia at
2.5× is a deliberate buff, matched by the 2.5× the player pays for transit there. Street prices are worked out once a
day for all cities and kept in a table that the map and the panels read.

*Why:* the price map then mirrors the cost map the player knows, and the arbitrage (buy or peer where it is cheap,
haul, sell where it is dear) appears without new data.

*Alternative:* derive each network's price from its real upstreams' prices. More "true", but many upstreams have no
price of their own, and it would give every network a different price in one city, which a map cannot show.

### 4. Who becomes a prospect

A weekly market round (`txDay()`, called from the day's post step) walks the eligible networks in a fixed order and
opens offers until `TX_OPEN` (3) transit prospects are open.

- **Eligible:** non-empty `up`; type `eye` or `t2`; `pol` not `paid`; not `cn`/`kr`-walled, merged or a player's
  network; present (`pops`) in a city where the player has a working POP; no free reach (below); not a customer, not
  on offer, not cooling down after a decline (180 days) or an expiry (90 days).
- **Free reach:** the network itself is in an exchange session or has a PNI with the player. Being reached only
  through someone else's cone does not count: that network still pays its upstream.
- **Price test:** `TX_CUT[S.tx.cut] > loyalty(net)`, with `loyalty = (hstr(asn|net) % 31 − 5) / 100`, so −5% to
  +25%. At the street price about one network in six comes; at 30% under, all do.
- **Quality test:** reach of the whole internet (`reachSolo()`), and the city served at the usual bar.
- **Where:** the first city of the network's own `pops` list in which the player has a working POP. One contract per
  network in this slice.
- **How much:** `bw = clamp(round to a port-like step (share × TX_VOL), 10, cap by level)`, with `TX_VOL` tuned so a
  0.15% network buys about 200 Gbps, and the cap rising with the customer level (400, 800, 1,600 Gbps).
- **Order:** by `hstr(asn|net|week)`, so the queue differs per save and per week but never per run.

*Why weekly and capped:* the Deals tab must not flood, and a hired sales desk drains the queue without clicks.

Transit prospects are an extra list next to the classic offers. The classic generator only spawns while fewer than 5
offers are open (`S.offers.length<5` in the day tick); that check counts offers that are not `tcust`, so prospects
never take the slots of enterprise, hosting and the rest. Prospects are pushed with `mk` set, so `mktPrice()` never
applies the market a second time to a price that already holds `mkt()`.

### 5. The policy filters exchange sessions

`txRefuses(id)` is true in a Wholesale game when the network is a live transit customer, or when it has upstreams and
either the policy is Closed, or it is Selective and the network's `share` is under `TX_BAR[S.tx.bar]`, with
`TX_BAR = [0.001, 0.003, 0.01]` (0.1%, 0.3% and 1% of traffic). `ixSessions()` skips refused networks in all three of
its branches (requested sessions, route servers, the player's own exchange), and the peering desk declines them.
`S.peers` entries are kept, so loosening the policy, or a customer leaving, brings sessions back without the player
asking again. PNIs are not filtered.

The route-server branch today needs `ppol()==='open'`. In a Wholesale game it also runs under Selective, so the
networks at or above the bar come through the route server as under Open and Selective costs no extra clicks; the
refusal filter takes out the ones under the bar. Under Closed it stays off.

Outside a Wholesale game `txRefuses()` is always false, and the classic meaning of Selective and Closed (fewer desk
requests, no route-server sessions) is untouched.

*Why keep `S.peers`:* it makes a policy change reversible and keeps the save small.

A network is a customer or a peer, never both: `pniQuote()` (`70-rules/35-pni-orders.js`) refuses a PNI with a live
transit customer, with a line that says it is the player's customer. A PNI that already exists stops the network
from becoming a prospect in the first place.

The preview before a stricter policy is worked out by evaluating `ixSessions()` under the new setting without
writing it: sessions lost, networks turned into possible buyers, and the demand towards networks that lose every
free path times the player's current average transit price.

### 6. A customer is reached through an exit of kind `p`

For each live transit customer whose POP is up, `compute()` adds one exit as `fedDealExits()` does for a player who
buys transit: kind `p`, a "customer" label, capacity from the contract, reaching `CONE_S[net]`. It is placed with
the standing routing gives a Prefer-marked peering exit, so it is tried before plain peering and transit. It adds no
session to the session count and nothing to PNI billing.

*Why not a new kind:* about 80 places test an exit's kind (dashboards, traceroute, DDoS, the NOC wall). Kind `p`
already means "a private port to one network and its cone" everywhere.

*Trade-off:* traffic to customers counts in the peering share. It is free and direct, so the number stays honest.

Traceroute builds its own exit list (`50-traceroute.js`) and needs the same addition.

### 6a. Customers count toward the Tier 1 club

`t1Club()` asks for 20 peering sessions. A strict policy that sells well would lose that test, the opposite of how
real Tier 1s work: they are the strictest peers there are. In a Wholesale game the check counts `R.sessions` plus the
live transit customers. `R.sessions` itself does not change (dashboards and other checks read it), only the club's
test and its "missing" line.

### 7. Contracts

Transit customers take the wholesale terms. At the end of a term `txRenew(b)` decides, before the general renewal
rolls: leave to peer (the policy no longer refuses the network), leave over price (the price test fails at today's
rule), otherwise the standard renewal at `myPrice(city)` of that day, growth included. Unhappy customers leave by
the existing rule.

### 8. State

```
S.tx = { cut: 0..3, bar: 0..2, no: { <net id>: <day until which it will not ask> } }
```

Present in every new game (`txNew()` in `newGame()`), repaired in `sanitize()`: indices clamped, `no` keeps known
ids and finite days. Customers and offers of kind `tcust` are dropped by `sanitize()` when the game is not a
Wholesale game or their `net` is unknown, merged or a player's network.

The price view is view state (`UI.pxView`), never saved.

### 9. Where the code goes

| What | Where |
| --- | --- |
| Option id, icon, name | `40-progress/30-rules.js`, title screen strings |
| Market rules: prices, eligibility, the round, renewal, state | new `60-features/42-transit-market.js` |
| Kind `tcust` | same file (`Object.assign(BIZ_T, …)`, as capacity deals do) |
| Offer bag without made-up ISPs | `88-days/10-day-tick.js` (`spawnOffer()`), `36-specialist.js` if a spot can produce one |
| Session filter, route server under Selective, Tier 1 club | `70-rules/20-exchanges.js` |
| Desk | `70-rules/40-peering-desk.js` |
| No PNI with a customer | `70-rules/35-pni-orders.js` (`pniQuote()`) |
| Offer cap without prospects | `88-days/10-day-tick.js` (the deals line of the day) |
| Customer exit | `80-simulation/30-compute.js`, `60-features/50-traceroute.js` |
| Contract end | `80-simulation/75-customer-lifecycle.js` |
| Defaults and repair | `60-features/80-new-game.js`, `80-simulation/50-sanitize.js` |
| Actions | new `90-actions/54-wholesale.js` |
| City panel lines, Deals tab entry | `93-ui/50-city-panel.js`, the deals panel |
| Market window | new `94-dashboard/57-transit-authority.js`, on Lambda Bazaar's pattern |
| Price view | new `96-map/87-price-layer.js`, hooked where the cloud layer is hooked in `60-draw.js` |
| Agent facade | `src/agent/20-commands.js`, `30-docs.js` |

### 10. Working in the fork

The work happens on a branch `wholesale` in the fork, so `main` can keep following the original repository. Nothing
is sent upstream.

## Risks / Trade-offs

- **The market is too generous or too stingy** → all balance numbers are constants at the top of one file
  (`TX_CUT`, `TX_BAR`, `TX_VOL`, `TX_OPEN`, the loyalty range, cool-downs); a played game through the game server
  decides them, and the test pins behaviour, not numbers.
- **Selective turns out to be always right** (refuse the small, lose little, sell a lot) → acceptable for this
  slice; the answer is the rivals and grudges of `v2-transit-market-moves`. Note what a played game shows.
- **The session filter slows `compute()`** → `txRefuses()` is one flag check in a classic game and a constant-time
  test in a Wholesale one; measured on the big-network fixture and on a Wholesale game with a few dozen customers.
- **The route cache serves stale reach after a policy change** → its key is built from every exit and what it
  reaches; the slow route-cache and equivalence suites run once with a Wholesale game.
- **A new kind in `BIZ_T` leaks into classic games** (sales desk kind list, level unlock texts, gameplay rules on
  customer kinds) → hide it by its `net` flag, run `tests/gameplay-rules.test.js` and the customers suites.
- **Exit standing:** the routing rank between caches and peering already exists; what else uses it has to be read
  before the customer exit takes it. If it clashes, the exit falls back to plain peering rank, where the customer's
  own POP is the nearest exit anyway.
- **Merging from upstream** → the feature is mostly new files; the touched lines in shared files are single checks.

- **Closed may be the best policy late in the game** → about a quarter of all traffic goes to networks that buy
  transit, so Closed costs real transit money early; once the player has PNIs with Tier 1s, their cones reach the same
  networks for free. Watch for it in the played games (7.2).

## Settled

- Display names: the option stays "Wholesale" (a plain word, as the house style allows) and the window "Transit
  Authority" (a public-transport pun).
- Decided with the user on 2026-12-11: prospects do not count toward the offer cap; Selective keeps the route server
  for networks at or above the bar; customers count toward the Tier 1 club; customers are refused peering while they
  buy and cannot get a PNI; the bar is 0.1%, 0.3%, 1%; the price view on the map is built last.

## Open Questions

- Whether a network may buy in more than one city belongs to `v2-transit-market-moves`.
