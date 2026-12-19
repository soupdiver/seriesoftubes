# Design

## Context

See `proposal.md` for the motivation and the specs for the behaviour. Milestone 2 (charging for peering, and the
player's own exchange as the door) has its own section after the Migration Plan, and its part two (steering by policy
instead of all-or-nothing rules, and fixes from agent playtests) one after that. What shapes the approach:

- `v1-transit-customers` is built on the branch: `txOn()`, `S.tx = {cut, bar, no}` with `txNew()`/`txFix()`, the
  street price and quotes (`42-transit-market.js`, design §3 there: `txStreet(c, bw, self)`, `txSize(bw)`,
  `txQuote()`), the prospect round (`43-transit-prospects.js`: `txCan`, `txCity`, `txBw`, `txQual`, `txRound`,
  `txAnswer`), the customer exit (`44-transit-exits.js`), the policy filter `txRefuses()` and `t1Club()`
  (`70-rules/20-exchanges.js`), `peerOk()` (`70-rules/70-sold-out.js`), and renewal (`txRenew()`, `clFair()` in
  `80-simulation/75-customer-lifecycle.js`).
- A network is a static `NETS` literal (about 330; 191 `eye`, 109 `t2`, 17 `cdn`, 10 `t1`) with `up`, `share`,
  `pops`, `ix`, `pol` (`open` 155, `selective` 147, `restrictive` 13, `paid` 12), `minIx`/`minPni` and, for sellers,
  `price`. The route worker gets only `S`; NET objects, `NSH` and `CONE` are fixed after load and Multimode's
  `fedCeil` reads the static price through `transitPerG()`.
- Multimode already has player-to-player deal shapes (`89-fedplay-terms.js`, `89-fedplay-deals.js`): conditions,
  `fedCondMiss`, `fedPair`, `fedDepeerDrift`, offer/accept/renew. They are tied to keys, signatures and real time, and a
  Wholesale game can never join Multimode (`fedEligible` needs no challenge option). The read-only map of what to copy
  is in the coordinator's notes (`fed-map.md`); the decisions below take from it.
- Customers already haggle (`clDay()`: `b.hag`, answered by `renewMatch`, `renewMeet`, `renewLet`), and have a
  service mood `b.mood` (0–100) that falls when their POP drops traffic.
- House rules: classic games byte-identical (no extra `Math.random` draw), saves sacred, 8 languages, 360 px, measured
  performance.

## Goals / Non-Goals

**Goals:**

- Networks act from a ledger worked out on demand from data that already exists; the only stored state is what
  cannot be derived (mood, grudges, price cuts, open requests, the player's exceptions), sparse.
- One decision per network per month, spread over the month; a few sums each; nothing per frame, nothing in routing.
- Reuse v1's offers, the customer haggle and renewal machinery, `ixSessions()`/`txRefuses()` and PNI ordering instead
  of new pipelines.
- Every hook in a shared file is one line behind `txOn()`; no Multimode or federation file changes.

**Non-Goals:**

- No change to network data, traffic shares, cones, routing or `transitPerG()`; the player's own transit bill keeps
  its formula.
- No network-to-network market: computer networks never switch between computer sellers; only their dealings with
  the player change.
- No balance pass on fixed fees or regional multipliers (separate change), no prospect pacing (parked, with the
  user's reasoning in `proposal.md`).

## Decisions

### 1. A ledger, not a simulation

`txLedger(n)` is a pure function, called by the monthly driver and by the network panel when it draws. It returns:

```
c      the city it deals in: txCity(n) (first of its cities with a working POP of the player), else its first city
bw     Gbps it needs: txBw(n) × growth (§3), on v1's port-like steps and caps
up     its seller in c: the first of n.up that sells in c, else the cheapest seller there
pay    what it pays per Gbps a month, its contract (txPays()): street + (list − street) × TX_PREM, where list is
       txSeller(up, c, bw) (with any cut, §8) and street txStreet(c, bw, n.id); TX_PREM = 0.25, quality first
       TX_PREM_Q = 0.125 (it values the quality it pays for, so it is the hardest to win on price); a list price at or under the street price (a seller's cut) is paid as it is; the street price
       if up sells nowhere in c
mine   the player's quote: txQuote(c, bw, n.id), or none where the player cannot sell (v1 eligibility, service, reach,
       room: fit below)
fit    false where all else holds but c has no room for bw: txFits(c, bw), §5
peer   what peering with the player saves a month: min(bw, R.demTo[id]) × pay, if its conditions hold (§9), else 0
pni    true when it peers with the player at an exchange in c and R.demTo[id] ≥ its minPni
sf     sfOf(R, c): how well the player serves its city
gain   per option: (pay·bw − cost) / (pay·bw); peering's cost is 0 on the traffic it saves
```

*Why a contract:* a big buyer has negotiated most of its seller's premium over the street price away; the share it
still pays buys reach and quality, and is not money it would move for. A quality-first network keeps more of it (it
pays for the quality it chose). Decided after play (notes.md, 2026-12-12): with the full list price 21 of 25 networks
at home would have switched at the player's street price, the median by 39 points more than it needed, so the player's
own rule decided nothing. The same contract price is what the prospect's card, the network's panel and a renewing
customer's alternative (`txAlt()`) name.

*Why:* the user asked for actors with a ledger, not agents with an economy. Everything above is a lookup or a
product over values `R` and `NET` already hold, so a decision costs microseconds and nothing has to be kept in step.

*Alternative:* store each network's spend and contracts. More state to repair and keep consistent with cones that
never change; no gain in play.

### 2. State: inside `S.tx`, sparse

```
S.tx = { cut, bar, no,                                       // v1
  m:   { <net>: {md, gu, gw, ga, na, sg} }, // mood −100..100; grudge until day, why ('dep'|'hike'|'ratio'|'vol'),
                                          // day it takes effect (a notice runs until then); no peering/PNI ask until day;
                                          // day it last signed with the player, kept a year (§8)
  war: { '<seller>|<city>': {n, d, p} },  // losses to the player in the last year, day of the last, cut 0..TX_WAR_MAX
  ask: [ {id, net, k, city, exp, g, r} ], // open requests: k 'peer'|'pni', Gbps and ratio ×100 when asked
  ovr: { <net>: {k, d} } }                // the player's exceptions: k 'peer' (in despite the policy) | 'cut' (depeered)
```

`txNew()` adds them empty; `txFix()` keeps entries for known networks that are not merged or a player's, clamps
numbers, drops `m` entries that are back to default (mood 0, every day past, the last signing a year ago), keeps `war` keys whose seller sells in
that city, caps `ask` at `TX_ASK` with known kinds, cities and networks, and keeps `ovr` kinds it knows. A save from
before this change has none of them and loads as a market with no history.

*Why inside `S.tx`:* one field already sanitized and defaulted; a classic game carries four empty containers.

One field lives outside `S.tx`, on the PNI it belongs to (§6, PNI cost sharing): `S.pni[i].sh`, the other side's
share of the PNI's cost, 0..1, absent = 0. Only accepting a PNI request sets it (0.5 or 1); `sanitize()` repairs it
where it repairs `S.pni` entries (a number over 0 is clamped to 1, anything else is dropped), so a save from before
has no shared PNI, and `pniMo()` reads it only behind `txOn()`, so a classic game never pays a share.

### 3. Personality, loyalty and growth are derived

```
txSalt()   = S.asn|S.home|S.name   (fixed for a game; the player may type the same ASN every game, so ASN alone is not enough)
txPers(id) = TX_PERS[pick by hstr(txSalt|id|'pers') over the weights of its type]
txGrow(id) = 0.05 + 0.20 × (hstr(txSalt|id|'grow') % 1000) / 1000          (5–25% a year)
bw(n, d)   = txBw(n) × (1 + txGrow)^(d / 365), on TX_STEP, capped as in v1
thrIn(n)   = txLoyal(id) + P.loy − md / 400 (+ TX_GRUDGE in a grudge)   the gain it needs to come to the player (v1 loyalty −5..25%)
thrOut(n)  = txLoyal(id) + P.loy + md / 400 (− TX_GRUDGE in a grudge)   the gain an alternative needs to take it from the player
```

| Personality | weight eye / t2 | `loy` | service weight | haggles | grudge | mood fades per month | leaves below `b.mood` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| price hunter | 40 / 25 | −0.05 | 1 | whenever the alternative wins | 120 d | 20% | 50 |
| loyal | 25 / 30 | +0.10 | 1 | one time in four | 180 d | 10% | 50 |
| quality first | 20 / 35 | +0.05 | 3 | one time in two | 180 d | 10% | 65 |
| touchy | 15 / 10 | 0 | 1.5 | whenever the alternative wins | 365 d | 5% | 50 |

*Why derived:* nothing to save or repair, and the same seed gives the same characters. Growth changes only what a
network buys and asks for, never its traffic share, so routing is untouched.

### 4. Mood and grudges are stored

Mood `md` starts at 0 (no entry). Events move it, clamped to ±100:

| Event | Mood |
| --- | --- |
| signs with the player | +15 |
| a month as a customer with `b.mood` ≥ 90 / < 60 | +3 / −5 × service weight |
| request accepted / declined / expired | +10 / −15 / −5 |
| haggle matched / met halfway | +10 / +5 |
| price hike at renewal over `TX_HIKE` (15%) | −20 |
| exception taken back | −20 |
| depeered by the player | −40 |

At each decision mood fades towards 0 by the personality's share (at least 1). A grudge (`gu`, `gw`) starts when the
player depeers the network or raises its price at renewal by more than `TX_HIKE`: a touchy network always, any other
only when its mood is then under −50 (it was unhappy before; a neutral price hunter depeered falls to −40 and stays
willing to buy), and when the network itself depeers the player (§9, `TX_DISPUTE` = 180 days for everyone). While
`ga ≤ day < gu` a grudge raises the player's price, it does not block business: the network needs `TX_GRUDGE` (0.20)
more gain to come (`thrIn`) and that much less to leave (`thrOut`), and otherwise decides as any other: it may become
a prospect, ask for peering or a PNI, haggle and renew. Only a dispute (`'ratio'`, `'vol'`) or the player's own
depeer (`ovr 'cut'`) takes sessions down (`txDark()`, §9), because then they really are down.

*Why a price, not a wall (decided after play, 2026-12-12):* the user's words: "in the end it's business, nobody won't
take your money … if you come back and have money, the grudge won't stop this". A grudge that blocked everything for
four months to a year made the market go quiet for reasons the player could not trade against.

*Why two moods for customers:* `b.mood` is the existing service mood that billing and the classic lifecycle read;
`md` is the relationship (requests, haggles, hikes, depeers). The ledger reads both; neither replaces the other.

### 5. The monthly driver

`txLedgerDay(d)` runs from `txDay(d)` (the day's deals step, already behind `txOn()`). A network decides on the days
where `(d + hstr(txSalt|id|'slot')) % TX_SLOT === 0`, `TX_SLOT` = 30: about 11 of 330 a day. Candidates are built
once at load (every network with `up`, plus big selective and restrictive networks for §9). Per network, in order:

1. Fade mood; end grudges whose day has passed.
2. If it is in a dispute notice, check again: fits ⇒ withdraw (§9).
3. If it peers with the player and is big: check drift (§9).
4. If it is a transit customer: the service month (§4). Haggling and leaving happen at renewal (§7), not here.
5. Otherwise the best option by gain, acting only when it beats `thrIn` (raised by a grudge, §4):
   - **peering** fits (its own rules from `peerOk()` without the Wholesale filter, ratio within its limit, a shared
     exchange, no session yet): if the player's policy admits it, `S.peers[id@ix] = true` at once and the desk's
     weekly tally counts it; if the policy refuses it, a `peer` request (§6), unless `na` says not yet (milestone 2:
     the policy declines it at once instead, and the choice is the best gain over every option, §20–§21);
   - **PNI** (`pni` true, no PNI yet, the player has the POP): a `pni` request;
   - **transit** (`mine` set, v1's `txCan`, city service and reach hold, and the city has room for it): a v1
     prospect offer, if fewer than `TX_OPEN` are open; otherwise it decides again next month.
   Peering comes before transit: a network that could peer for free asks for that first, and buys only after being
   refused.

The v1 weekly round keeps its housekeeping (pruning `S.tx.no`) and loses its selection; `txWins()` is no longer the
test. Whether a candidate reaches the player for free is asked for that network alone (`txFreeOf()`), not from the
whole list `txFree()` builds for the panels.

**Room** (decided after play, 2026-12-12 evening): a network fits only where the city stays served in full with its
Gbps added: `txFits(c, bw)` is `bw ≤ txSpare(c) = (R.citySrv[c] + txRoom(c)) / TX_SF − R.cityDem[c]`, where
`txRoom(c)` is what the city can still send out today: the spare on its own exits (transit ports, lit PNIs, exchange
ports, `R.useT`/`usePni`/`useIx` against their live capacity) and on the live links leaving it (`R.load` against
`capOf()`), at most what its routers have left (`R.nodeCap − R.nodeLoad`). The first hop only: beyond it the next
city's own traffic shows its own room. Kept per `R` and day, since the city panel asks for every buyer there. The ledger
sets `mine` only when the network fits (`fit` says when that alone stops it), so the prospect, the network panel's
"would buy" (which then says the city has no room for its Gbps) and the city's "would switch" count agree; the city's
Transit tab says how much room it has when a network there needs more. *Why:* `sfOf()` only says how well the city is
served today. In the user's game an under-built Hong Kong kept drawing prospects: they signed, the city drowned, they
cancelled over outages, the city looked fine again and they came back weeks later (no cool-down after leaving), one
network about ten times in a year. *Alternative:* a trial `compute()` with the network added: exact, but a routing run
per decision.

*Why monthly and spread:* the user's cadence; spread so no day carries a spike, and decisions read as a steady trickle
in the log. *Alternative:* weekly, as v1's round. Four times the work and four times the noise for a market that moves
in months.

### 6. Requests

Milestone 2 (§21) changes who waits: the policy declines refused peering requests by itself, so only PNI requests on
the player's terms wait in `S.tx.ask`; the answers below hold for those, and Let in replaces a yes to a refused peer.

Peering and PNI requests live in `S.tx.ask` (at most `TX_ASK` = 3, beside v1's `TX_OPEN` transit prospects and the
classic offer cap, so neither crowds the other). Each expires after `TX_ASK_DAYS` = 30 days. Answers, through one
action `txAsk {id, yes}`:

- `peer`, yes: when the policy admits it, `S.peers[id@ix] = true`; when it refuses, an exception `ovr[id] = {k:'peer'}`
  (§9). Mood +10.
- `pni`, yes: `pniQuote()` then `pniPlace()` exactly as a hand order; a `why` keeps the request open and shows it.
- no, or expiry: mood −15 or −5, and `na = day + TX_NO_ASK` (90) for peering and PNI requests only, so a refused
  network can still come as a transit prospect (v1's `S.tx.no` keeps covering transit offers).

Transit asks stay v1 offers in `S.offers` (kind `tcust`), signed by the player or the sales desk as today; only their
source changes (§5). Their reason line names the seller, what the network pays it and the saving.

*Why not `S.offers` for peering:* offers are customers, priced and billed; a peering request is neither, and the
sales desk must not sign it.

**PNI cost sharing** (decided 2026-12-12, the cheap first step before paid peering, which is milestone 2: there it is
the PNI setting's default, `share`, §20). A PNI
ordered by accepting a network's `pni` request is shared: the asking network pays half of its setup and half of its
monthly cost, and all of both when the player outranks it. The ranks are the ones the game already has: the player's
is `tierLabel()` (70-rules/80-hot-ports-and-rank.js: Tier 1, 2 or 3, what it is now), a network's is its type
(`t1` 1, `t2` 2, `eye` and `cdn` 3); the player outranks a network when its number is smaller. `txAskSh(a)` gives
the share (0.5 or 1) when the card is drawn and when the player accepts; the share is fixed on the PNI then
(`sh`, §2) and does not follow later changes of rank.

- Setup: `txAskAnswer()` charges only the player's part, `q.cost × (1 − sh)`, then `pniPlace()` and sets `sh` on the
  new entry (a request is only ever for a network with no PNI to the player, so there is always a new entry).
- Monthly: `pniMo()` multiplies its result by `1 − sh` (rounded), one property check per PNI per compute; a classic
  game never has `sh` and `txOn()` guards it besides. A shared PNI that goes dark in a dispute bills 0 as any other.
- The share stays with the PNI whatever is done to it later: an upgrade or a LAG member ordered by hand costs its
  full setup, and the monthly price of the bigger port is shared as before (PNI ports are small money; keeping one
  rule beats a second field for the asked size).
- PNIs the player orders by hand have no `sh` and cost what they always did.
- Shown: the request card's price line is the player's part, with a line saying the network pays half, or all
  because the player outranks it (one helper, `txAskBody()`, in the Deals tab, Transit Authority and the network's
  panel); a shared PNI's row in the city panel (`pniRow()`) says the share; every money view that lists PNI costs
  (the connections overview, the bill in `compute()`, the interns' monthly figure) reads the player's part.

### 7. Renewal: signed price, haggles with an alternative

- `clFair()`'s `tcust` branch becomes `txRenewPrice(b) = max(b.rate, txQuote(b.city, b.bw, b.net))`: a quiet renewal
  keeps the signed price; a higher quote is a price hike (§4).
- `clDay()` skips the haggle for `tcust` today; it calls `txHaggle(b)` instead: in the last 30 days, with room under
  `CL_HAG_MAX`, the alternative `alt = min(txStreet(c, bw, id), its seller's price with any cut)` and the player's own
  quote `mine`; when `(renewal − min(alt, mine)) / renewal > thrOut` and the personality haggles (by
  `clR(b,'hag')`, a hash), `b.hag = {rate: min(alt, mine), until: b.te}`. The player answers with the existing
  `renewMatch`, `renewMeet`, `renewLet`; mood moves (§4). An unanswered haggle renews at the asked price, as today.
- `txRenew(b)` (term end, before the general rolls) leaves, in this order: to peer (v1); over service when `b.mood` is
  under the personality's floor (`'sad'`); for a cheaper seller when the alternative beats the renewal price by more
  than `max(0, thrOut)` (`'cheap'`). A hike over `TX_HIKE` is weighed before that test: its mood (−20) and the grudge it
  may start (§4) lower `thrOut`. Nobody pays more to switch, except in a grudge: there a `thrOut` under 0 takes the
  network to a seller that is no cheaper (`'price'`, "it holds a grudge, and another seller's price is good enough").
  That is how a hike drives a touchy network away: a hike means the player's quote rose above the signed rate, so the
  renewal price is that quote, never above the street price, and the `'cheap'` test alone could never fire. Otherwise
  the general rolls run as in v1 and renew at `txRenewPrice()`.
- A customer that leaves (at renewal, or cancelled mid-term at service mood 0 by the day tick) gets no cool-down
  (`S.tx.no`): its mood and the player's service decide when it comes back. The cool-down stays where it is the
  player's choice: a declined prospect (`TX_NO_DECLINE`) or an offer left to expire (`TX_NO_EXPIRE`), so offers are
  not repeated at once. (Decided after play, 2026-12-12.)

*Why change v1's renewal:* with v1's "today's quote" every renewal follows the street price down by itself, so a
rival's cut can never make a customer haggle or leave. Keeping the signed price makes it a decision: loyal customers
are margin, price hunters bring their alternative, and the player matches or lets them go.

### 8. Sellers fight back

`txLoss(net, city)` runs when a transit prospect is signed (wherever v1 calls `txAnswer(o, true)`, through
`txSigned()`), unless the network signed with the player less than a year before (`m[net].sg`, kept a year): a network
that leaves and comes back was lost by its seller once, and a churn would otherwise count as a fight the player keeps
winning (decided after play, 2026-12-12 evening: one seller's Hong Kong cut reached the largest step on re-signings
alone). It charges the
loss to the network's seller in that city (§1's `up`): `war[s|c].n` counts losses in the last 365 days, `d` is the
day of the last. Each `TX_WAR_N` = 2 losses within the year deepen the cut by `TX_WAR_STEP` = 10%, up to
`TX_WAR_MAX` = 30%. A cut holds `TX_WAR_HOLD` = 365 days after the last loss, then eases one step a year; the entry is
dropped at 0.

```
txSeller(s, c, bw) = transitPerG(s, c) × S.priceMul × txSize(bw)                 (no cut)
                   = min(that, base street) × (1 − p)                               (seller s cuts p in c)
txStreet(c, bw, self) = base street × (1 − largest p in c, self excluded)
```

The cutting seller meets the cheapest seller there and goes under it, so every cut lowers the street price, the
player's quotes, and the alternative customers name when they haggle. The daily price table (`TXPX`) includes cuts, so
the map, city panel and window read them with no extra work. `transitPerG()`, `transitMo()` and `fedCeil()` do not
change: the cut is a retention price for buyers in that city, not a new list price, and the player's own transit bill
stays as it is.

*Why per seller and city:* the user's story ("a Tier 1 that loses customers to the player in a city cuts its price
there"); the key is small and the effect local, so the player wins a dear city, is answered, and moves on.

### 9. Disputes and exceptions

Copied from Multimode's shapes, keyed by NET id and counted in game days:

- **Conditions** `txCond(n)`: `minG` = `minIx` at exchanges, `minPni` over a PNI; `maxRatio` ×100 by type and policy
  (restrictive Tier 1 200, the 2:1 published Tier 1 policies usually ask, decided after play on 2026-12-12; selective
  `t2`/`t1` 400, others none). `txMiss(cond, pair)` is `fedCondMiss` without the
  rpki, tier1 and ai lines.
- **Pair** `txPair(n)`: `fedPair`'s formula. `in = R.demTo[id]` Gbps (what the player's side pulls from it), `out =
  in × (my content + 100) / (their content + 100)`; their content by type (cdn 900, eye 100, t1 and t2 `TX_CONT` = 50: a carrier's own content is not what it sends you,
  and with Multimode's 400 the ratio tops out at 2.2, so drift could never fire; at 50 a restrictive Tier 1 gives notice
  from about 35% of the player's traffic being content, a selective one from 80%); mine
  from a copy of `fedMixNow()`'s body (`txMyMix()`, with transit customers counted at their type's content share),
  never `fedMyMix()`, which caches in the Multimode runtime.
- **Drift** (§5 step 3), for networks with `pol` restrictive, or selective with `share ≥ TX_BIG` (1%), that peer with
  the player: notice when `out ≥ 1` Gbps and `out / in > maxRatio × TX_DRIFT` (1.5, `fedDepeerDrift`'s hysteresis),
  or when `in < minG / 2`. Only the player sending too much counts, as the receiving network carries it.
  The notice is a grudge entry with `ga = day + TX_NOTICE` (31: one more than `TX_SLOT`, so the network decides once more before it takes effect) and `gu = ga + TX_DISPUTE` (180); at its next decision
  before `ga` the network checks again without the hysteresis and withdraws when it fits.
- **Effect** `txDark(id) = txOn() && (a dispute ('ratio' or 'vol') in effect || ovr[id].k === 'cut')`; a `'dep'` or
  `'hike'` grudge does not make a network dark (§4). `txRefuses()` refuses it (one line, before the policy),
  `peerOk()` gives the dispute as its reason, `compute()` skips its PNIs when building exits, and
  `pniMo()` bills them 0. The PNI stays in `S.pni`, marked in its row. `pniOn()` is not touched: it also means
  "delivered" to ordering code.
- **The player's depeer** `txDepeer {net}`: offered from the network panel for networks with `up` (never Tier 1s,
  content or paid networks), after a preview (traffic moving to transit and its cost, as v1's policy preview works it
  out). Sets `ovr[id] = {k:'cut', d}`; mood −40 and a grudge by §4; then the network decides at once (§5), so a price
  hunter whose gain wins becomes a prospect the same day, and one in a grudge only when the player's price beats its
  raised `thrIn`. Taking the depeer back brings the sessions back as the policy allows, grudge or not.
- **Exceptions** `txExcept {net, clear}`: takes back `ovr` either way. `txRefuses()` order: customer ⇒ refuse; dark
  ⇒ refuse; `ovr 'peer'` ⇒ admit; then v1's policy.

*Why PNIs too:* real depeerings are mostly private interconnects; a dispute that leaves the PNI up is no dispute. The
PNI goes dark rather than away, so the player's order is not lost.

### 10. What is copied from Multimode, and what is not

| Multimode | Here |
| --- | --- |
| policy + conditions `{minMbps, maxRatio}` | `txCond(n)`, derived from the NET entry and type, no state |
| `fedCondMiss` | `txMiss`, same body without rpki, tier1, ai; its own labels |
| `fedPair`, `fedMixNow` | `txPair`, `txMyMix`, copied; their mix from type |
| `fedDepeerDrift` (1.5×, 1 Gbps, selective only) | §9 drift, monthly, with notice and withdrawal |
| offer → accept → run → renew | v1's `S.offers` / `S.biz` / `clDay` with the haggle (§7) |
| rate card with commit tiers | v1's `txSize(bw)` curve; no card stored |
| `fedCeil` | untouched; it keeps reading the static price |
| keys, signatures, boxes, queue, unix time, IndexedDB, server stats, newcomer price | dropped |

No file under `60-features/8*-fed*`, `89-fedplay-*` or `relay/` changes.

### 11. Where the code goes

| What | Where |
| --- | --- |
| State defaults and repair (`m`, `war`, `ask`, `ovr`) | `txNew()`/`txFix()` in `60-features/42-transit-market.js` |
| Street price with cuts, `txSeller()` | same file, next to v1's `txStreet()` |
| Personality, growth, mood, grudges, `txLedger()`, the driver | new `60-features/45-net-ledger.js` |
| Requests (`S.tx.ask`), auto-accepted peering | new `60-features/46-net-asks.js` |
| Price cuts (`txLoss`, easing) | new `60-features/47-price-cuts.js` |
| Conditions, pair, drift, `txDark`, depeer, exceptions | new `60-features/48-peering-disputes.js` |
| Prospect source | `43-transit-prospects.js` (`txRound` loses its selection; `txAnswer` calls `txLoss`) |
| Filter and reason | `70-rules/20-exchanges.js` (`txRefuses`), `70-rules/70-sold-out.js` (`peerOk`) |
| Dark PNIs | `80-simulation/30-compute.js` (PNI exits), `80-simulation/40-billing.js` (`pniMo`) |
| Renewal price, haggle, leaving | `80-simulation/75-customer-lifecycle.js` (`clFair`, `clDay`, `txRenew`) |
| Actions `txAsk`, `txDepeer`, `txExcept` | `90-actions/54-wholesale.js` |
| Network panel block, depeer and exception buttons | `93-ui/41-networks-tab.js` (beside `txSince()`) |
| Request cards, transit haggles | `93-ui/43-deals-tab.js` |
| Cuts, disputes and grudges, requests, exceptions | `94-dashboard/57-transit-authority.js` |
| City panel line for a cut | `93-ui/50-city-panel.js` |
| Agent facade | `src/agent/20-commands.js`, `30-docs.js` |

Files 45–48 come after the v1 files and before `50-traceroute.js`; they use only values defined earlier.

### 12. Seeded, and cheap

Every choice is `hstr()` of the save's ASN, the network and a tag, or `clR()` for a customer; there is no
`Math.random` call in any new path, so the classic stream is untouched and a Wholesale game replays. Per day: about
11 ledgers (each a handful of lookups and products, and one question per exchange about that network alone:
`txFreeOf()`, `ixSesHas()`), the day's street prices from the sellers' table kept for the game (`txSellers()`), and one
pass over `war` and `ask` for expiry. Per compute: one map lookup per exchange member in `txRefuses()` and per PNI in
`compute()` and `pniMo()`, all after `txOn()`, and one property read per PNI in `pniMo()` for the share (§6).

## Risks / Trade-offs

- **The market becomes too generous** (networks on dear sellers gain far more than v1's flat test allowed) → the
  contract price (`TX_PREM`, `TX_PREM_Q`), the personality offsets and the caps are constants at the top of one file; the test
  pins behaviour, not numbers; a played game tunes them (tasks 7).
- **The player is buried in requests** → `TX_ASK` and `TX_OPEN` caps, monthly cadence, 90-day quiet after a no;
  auto-accept where the policy admits.
- **Disputes feel random or punish a classic-style player** → only big selective and restrictive networks, only when
  the player sends too much, 1.5× hysteresis, a month's notice with withdrawal, and every notice names the ratio it
  wants. An eyeball-heavy player receives more than it sends and is not depeered.
- **Two moods confuse** → the panel shows one word for the relationship and the existing service line for customers.
- **Price cuts spiral to nothing** → one cut per seller and city, 30% at most, easing after a year.
- **Hot paths** (`txRefuses()` in `ixSessions()`, `pniMo()` in every compute) → one flag check in a classic game, one
  or two map lookups in a Wholesale one; measured on the big-network fixture and on a Wholesale game.
- **Superseding v1 requirements** → done as MODIFIED deltas of `transit-customers` and `peering-policy`; see
  Migration Plan.

## Migration Plan

- **Specs.** Done: v1 is archived (`openspec/changes/archive/2026-12-12-v1-transit-customers/`) and the v1 statements
  this change supersedes are MODIFIED deltas, each stated once:
  - `transit-customers`: the price test for prospects ("A prospect appears only when the player's offer is good
    enough", now from the ledger, a grudge raising the gain it needs); the renewal at the player's price of that day and v1's
    departures ("Transit customers sign for a term and renew on today's terms", now the signed price or today's quote
    when higher, after any haggle, held to the term, with the departures in §7's order); the street price equal to the
    cheapest seller ("A network's street price is what it would pay on its own", "One market" now only where no seller
    cuts); and sessions coming back when a customer leaves ("A network is a customer or a peer, never both", not while
    it is in a dispute with the player or depeered by it). "A transit customer does not haggle" was never a spec statement (v1 said it in a code comment
    in `clDay()`), so the haggle itself stays an ADDED requirement of `transit-rivals`, and the renewal requirement
    names it.
  - `peering-policy`: exceptions, disputes and the player's own depeer come before the policy (Open, Selective, Closed,
    "A PNI is the player's own exception", refused traffic, loosening), and the peering desk declines only the requests
    it receives, not a network's own request to the player.
  The ADDED requirements these replaced are gone from `network-requests` ("Transit prospects come from the ledger") and
  `transit-rivals` (the street price, renewal and departure requirements); the cut's display stays there.
- **Saves.** No migration: new fields default empty. Running v1 customers keep their signed `rate`, which v2's
  renewal now respects. An older build opening a v2 save drops the new fields in `txFix()` (it rebuilds `S.tx` from
  `cut`, `bar`, `no`), losing moods and cuts but loading fine.
- **Rollback.** Everything is behind `txOn()`; reverting the files restores v1 behaviour for Wholesale games and
  changes nothing for classic ones.

## Milestone 2: charge for peering, and your own exchange as the door

Decided with the user on 2026-12-12 as part of this change (not a new vN change). Specs: `paid-peering`,
`own-exchange-market`, and milestone 2's parts of `peering-policy` (the card, "Only on my exchange", the preview, the
desk), `network-requests` (the policy declines by itself; exceptions from the panel; PNI terms) and `network-ledger`
(the player's prices among a network's options). The arc it must make possible, in the user's words: early the player
peers widely because it is small; later, grown, it withdraws from public exchanges, moves to restricted peering and
charges. The policy card is where that turn happens, with visible costs (transit bill, disputes, members leaving) and
gains (member fees, PNI income).

### Context for milestone 2

- **The player's exchange today** (`S.myIx[c] = {name, members, next, fab}`, keyed by city): founded for `MYIX_COST`
  ($80k) only where the city has no public exchange (`foundIxWhy()`, `90-actions/90-action-helpers.js`); members join
  every 8–17 days, drawn with `Math.random` from `myIxCands()` (in the city or its region, not a Tier 1,
  `70-rules/20-exchanges.js`) up to the fabric's `max` (`MYIX_FAB`: 12–60), pay a flat `MYIX_FEE` $1,500 a month
  (`compute()`'s `V.ix`) and never leave (`88-days/10-day-tick.js:104-109`). Open and selective members peer with the
  player there automatically (`ixSes()`).
- **Exchange ids**: a city's public exchange is the city id; rival exchanges are `city~n` (`XIX`,
  `30-networks/20-rival-exchanges.js`); `ixCity()` splits on `~`; `isIx()` in `sanitize()` accepts only those.
  `ixMembers()`/`ixMember()` ask `XIXM`, then `S.myIx`, then the city's static list.
- **Exchange price wars today**: `ixPriceWar()` (`70-rules/50-peering-policy.js`, classic and Wholesale alike, EU only,
  `Math.random`) cuts the player's port at an exchange through `S.ixCut`, read by `ixMul()`; DE-KICKS
  (`70-rules/60-de-kicks.js`) prices the player's ports with personalised quotes (`dkMult`), yearly harmonisation
  capped at `DK_MAX`, add-ons (`DK_ADDONS`) and retention offers.
- **Paid peering today** goes one way: twelve networks with `pol 'paid'` charge the player a flat `paidFee` a month on
  a PNI (`pniMo()`, `peerOk()`), free from their `freeLv`. Milestone 1 added PNI cost sharing (§6, `sh` on the PNI).
- **The policy** is `S.ppol` (`open`|`selective`|`closed`, `ppol()`), Selective's bar `S.tx.bar`, applied by
  `txRefuses()`; the peering desk (`40-peering-desk.js`) answers random requests weekly and folds them into one log
  line (`S.pdesk`, `pdeskLine()`); milestone 1's networks file `peer` requests that wait when the policy refuses them
  (§5, §6). The desk's own texts already name PeeringDB, and the game's jokes call it PearingDB.
- **Price scale**: a 100G exchange port lists at $1,500 a month (`PORT[1].ix`), a 10G one at $400; transit lists at
  about $5–12 a Gbps, and a Gbps over the player's transit costs it $13–19 in full (compare.md). So at list prices a
  small network's whole transit bill is less than a port: a member market priced in ports needs networks to value a
  peered Gbps above its transit list price (§17).

### 13. One card, separate settings

```
S.ppol                      'open'|'selective'|'mine'|'closed'   'mine' (Only on my exchange) only when txOn()
S.tx.pp = { r, pni, pf, mf, ms, pdb, tr }
  r    reach of 'mine': 0 under the Selective bar (and buys transit), 1 networks the player outranks, 2 everyone
  pni  'free'|'share'|'paid'|'ix'   terms of a PNI a network asks for ('ix': join my exchange)
  pf   paid level, index into TX_PNIF = [2000, 5000, 10000] $ a month, flat
  mf   member price level, index into TX_IXL = [0.6, 1, 1.6] (cheap, market, premium)
  ms   'list'|'dk'   pricing style of the player's exchanges
  pdb  day the PearingDB listing started, 0 = not listed; TX_PDB = $300 a month while listed
  tr   'keep'|'backup'|'free'   transit, carried out by the NOC intern (part two, §27)
```

`txNew()` adds `pp = {r:0, pni:'share', pf:0, mf:1, ms:'list', pdb:0, tr:'keep'}`, which is milestone 1's behaviour exactly;
`txFix()` clamps the indices and drops unknown values to those defaults; `sanitize()` sets `S.ppol` `'mine'` back to
`'selective'` when the game is not Wholesale. Every reader of `ppol()` is checked: the route servers (`rsPol()`), the
desk's ask rate (`PDESK_ASK`) and the offer rate (`ppol()==='closed'?0.6:1`) treat `'mine'` as `'selective'`.

The card (`pdeskCard()`/`ppolPick()`, also in Transit Authority) keeps its folded one-line head and unfolds into five
rows, each a segmented choice with one line of what it does: public exchanges (with the bar row under Selective and
the reach row under Only on my exchange), PNI requests (with the level row under paid), my exchanges (level and style;
"you run no exchange" with a link to found one when there is none), PearingDB (listed since, the fee, Subscribe or
Cancel), transit (Keep, As backup, Go transit-free, §27). Each row is its own fold on a phone, so the card stays short
at 360 px. A classic game's card is unchanged. One action `txPol {k, v}` sets any of them through the preview (§23); `peerPol` stays for the public-exchange row and
the bar.

*Why separate settings:* the user's decision ("the policy is the automation"): each answers one kind of request, and
the turn from peering widely to charging is a few clicks on one card, each with its own preview.

### 14. Who is refused where

`txRefuses(id)` becomes `txRefuses(id, x)`, `x` the exchange asked about (none for the PNI and preview paths that do
not care). The order stays: customer, dark, exception (`ovr 'peer'`), then the policy, which now has:

```
'mine':  txReach(n) && x is not one of the player's exchanges  ⇒ refuse
         txReach(n): r 0: n buys transit and n.share < TX_BAR[S.tx.bar]; r 1: txNetRank(n) > the player's rank (§6);
                     r 2: every network
```

On the player's own exchange a network in reach peers when it is a member (`ixSes()` already admits open and selective
members there). Selective and Closed refuse as before, on every exchange including the player's. A PNI is not
filtered by the public-exchange setting (`peering-policy`, "A PNI is the player's own exception"). The hot path
(`ixSes()` in `ixSessions()`) gains one comparison per member in a Wholesale game and nothing in a classic one.

### 15. The player's exchange next to a public one

`foundIxWhy(c)` in a Wholesale game no longer refuses a city for its public exchange; China, an exchange of the
player's already in that city and no POP still refuse. The classic answer is untouched, so Multimode's founding
suggestions (`89-fedplay-ix.js`, which calls it) do not change, and a Wholesale game never joins Multimode.

The new exchange cannot take the city id, which the public exchange owns. Its id is `c~me` where the city has a public
exchange, else the city id as today, so every existing save keeps its keys. `S.myIx` and `S.ixp` are keyed by that
exchange id; `myIxAt(c)` gives the player's exchange in a city. Every `S.myIx[...]` read (about 55 outside the
Multimode files) is checked for city against exchange id: most already receive an exchange id (`ixMembers()`,
`ixSes()`, `ixMo()`, `ixCap()`); those that ask by city (`isDk()`, `snub()`, the city panel, the map, standing orders)
move to `myIxAt()`. `isIx()` accepts `c~me` when `c` has a public exchange and the save is Wholesale; anything else is
dropped with its `S.ixp` entry, as today.

### 16. The going port rate and the member price

```
goRate(c, t) = the cheapest public exchange in c for a port of speed t: ixPortMo() there without the remote fee,
               its cuts included (§19)
             = PORT[t].ix where c has no public exchange (PORT[1].ix is MYIX_FEE, $1,500)
port(n)      = the smallest PORT whose g ≥ txBwAt(n), at least 10G
bill(n, x)   = round(TX_IXL[mf] × goRate(ixCity(x), port(n)))                 list style
             = round(TX_IXL[mf] × goRate(...) × h_x × dkq(n)) + Σ add-ons of x  DE-KICKS style (§18)
```

The price is flat a month for a member's port size, as today's paid PNIs are flat. At `market` in a city without a
public exchange a 100G member pays today's `MYIX_FEE`, so an older save's income only moves as members' port sizes
differ. `compute()`'s `V.ix` in a Wholesale game sums the members' bills (worked out once per day and exchange); a
classic game keeps `members.length × MYIX_FEE`.

### 17. Members by ledger

The ledger (§1) gains `ix`: the best exchange `x` of the player's that the network could join (`myIxCands()`'s rule,
fabric not full), with its worth `V`, `bill` and gain:

```
V(n, x)   = pay × TX_PEERV × min(bw, me + bw × Σ share(m) for members m of x that n does not meet on a public
            exchange in c)
me        = R.demTo[id] when n has no other free path to the player (no session it keeps, no PNI in use), else 0
gain.ix   = (V − bill) / (pay × bw)
```

`share(m)` is the member's fixed share of all traffic, so a network's traffic towards a member follows the member's
size; the sum is kept per exchange and day. `TX_PEERV` starts at 3: real networks peer for latency and the transit port
they need not buy, not only the list price per Gbps, and the game's own full cost of a transit Gbps is two to three
times its list price (Context). It is the constant the simulation (§24) tunes.

At its monthly decision (§5) a network that is not a member joins `x` when `gain.ix` is its best option (§20) and
beats `thrIn`; a member leaves when `−gain.ix > thrOut` and it joined at least `TX_IXSTAY` (90) days ago; both are log
lines, the leaving one naming its reason (too dear, the DE-KICKS bill, nothing to meet). Join days are kept sparse in
`S.myIx[x].j = {net: day}`; members of an older save get the day the save is first loaded with milestone 2, so nobody
leaves in its first 90 days. In a Wholesale game the day tick's join loop is skipped (`txOn()`); a classic game keeps
it, with its `Math.random` draws, unchanged.

*Why only what is not already there:* a second exchange where a network meets the same peers is worth nothing to it.
The player's exchange grows by what is only there: the player itself under Only on my exchange, and the networks that
followed it. That is why it is the door: a city's members come when the player closes the public door to them.

### 18. DE-KICKS style, from the other side of the counter

With `ms 'dk'` each exchange of the player's keeps `S.myIx[x].dk = {h, add: [{n, mo, d}]}`:

- **Personalised quote** `dkq(n) = 0.95 + 0.45 × min(1, n.share / 0.03)`: the bigger the member, the more it pays.
- **Harmonisation** once a year on the exchange's own day (`hstr(x) % 365`): `h × (1.08 + 0.07 × hash)`, capped at
  `TX_DKH_MAX` (2); a log line in DE-KICKS's own voice.
- **Add-ons** from the same `DK_ADDONS` names (Route Server Gold, Premium Port LEDs, …), at most three, one on average
  every 150 days by hash, $300–1,500 a month each, added to every member's bill and announced in the log.
- **Moods**: every member −2 a month per add-on, −5 at a harmonisation (`TX_MOOD.dk`, `TX_MOOD.harm`), so `thrOut`
  falls and price hunters and touchy members (low loyalty, fast moods) leave first.

Back to `'list'`: `dk` is dropped, and the next month's bill is the list price. Everything is `hstr()` of the salt, the
exchange and the day; `dkTick()`'s `Math.random` is not used. *Why:* the user's joke turned around: more money per
member, until the members' own ledgers say otherwise.

### 19. The public exchange answers

`txIxLoss(c, id)` runs when a network joins the player's exchange in `c` and is a member of a public exchange there (the
city's own or a rival `c~n`), unless it left the player's exchange there less than a year before (as §8's phantom
rule). Each public exchange it is on counts the loss: `S.tx.ixw = {'<exchange>': {n, d, p}}`, as `war` (§8): every
`TX_IXW_N` (3) losses within a year deepen the cut by `TX_WAR_STEP` (10%) up to `TX_WAR_MAX` (30%); it holds 365 days
after the last loss and eases a step a year; the entry is dropped at 0. `ixMul()` reads it behind `txOn()`, taking the
deeper of it and the classic `S.ixCut` (not their product), so the two never stack past either's floor.

The cut lowers `goRate()` (§16), so the player's member price at every level falls with it, and the player's own port
on that public exchange costs less too: an exchange publishes one price list, unlike a transit seller's retention
price (§8). DE-KICKS answers the same way and calls it a loyalty discount for members who stay. Log lines for a new,
deeper or eased cut; a line in the exchange's panel and in Transit Authority's cuts section.

### 20. The PNI setting, paid PNIs and a network's choice

Terms of a PNI a network asks for, fixed on the PNI when the player accepts:

| `pni` | The network pays | The player |
| --- | --- | --- |
| `free` | nothing (`sh` 0) | all of it, as a hand order |
| `share` | half, or all when the player outranks it (§6) | the rest |
| `paid` | all of it (`sh` 1) and `TX_PNIF[pf]` a month (`fee` on the PNI) | nothing; earns the fee |
| `ix` | no PNI: the request is declined, and the network weighs joining the player's exchange | – |

`ix` answers as `share` where the player runs no exchange the network could join. The ledger gains `pp`, the PNI on
the player's terms: `cost = fee + its part of the PNI's monthly cost + its part of the setup over TX_PAYBACK (24)
months`, `V = pay × TX_PEERV × min(bw, R.demTo[id])`, `gain.pp = (V − cost) / (pay × bw)`. Tier 1s, networks with
`pol 'paid'` (they charge, and pay nobody) and networks with an exception are never asked to pay.

`txChoose()` (§5 step 5) now takes the best gain over the options the settings leave the network: a session where the
policy admits it (`peer`), `ix`, `pp` and transit (`tx`), each at least `thrIn`; on a tie the peering ones come first.
Going around is the option of doing nothing: its gain is 0, and its cost is the player's, whose transit then carries
the traffic. Income: `fee` a month per PNI in use, booked as revenue `V.pf` ("peering fees") beside `V.ix`; a dark or
unused PNI earns nothing.

**Re-pricing.** Moving to `paid` or raising `pf` marks the PNIs with networks asked to pay; at each one's next
decision its ledger weighs the PNI on the new terms. Takes them: `fee` and `sh 1` are set. Refuses: a big network
(§22) gives notice of a `'fee'` dispute; any other gives a month's notice (`q` on the PNI, the day it stops) and then
stops using it: `compute()` skips it as an exit, `pniMo()` still bills the player's side (its port is the player's),
and its row says so; it decides again at its next month. Lowering `pf` or leaving `paid` lowers or removes `fee` at
once. PNIs ordered under `free` or `share` keep their terms; hand-ordered PNIs are never asked to pay.

### 21. The policy answers, and PearingDB

**Not listed** (`pdb` 0): a network decides as in milestone 1, not knowing the policy: it asks for a session or a PNI
when that is worth it. The policy answers the same day: an admitted session starts (§6); a PNI on terms the network
takes is filed as a request that waits for the player (`S.tx.ask`, as today: a PNI is a port and a setup the player
orders); everything else is declined at once (`txAutoNo()`): mood `TX_MOOD.auto` (−3), `na` (90 days without asking
for a session or a PNI), and the desk's week counts it (`D.d`, and `D.n` for the networks' own asks, so the weekly
line can say "4 asks declined by your policy"). Milestone 1's waiting `peer` request under a refusing policy is gone;
the network weighs its other options at its next decision, a month later.

**Listed**: the network reads the policy and terms before it asks: its options are only those the settings leave it
(§20), it asks only for what it will take, and makes its real choice in the same decision. No auto-decline, no mood
cost. `TX_PDB` a month under the other costs while listed; cancelling stops the fee and the reading at once.

**Exceptions**: milestone 1's `ovr 'peer'` now exempts a network from every restrictive setting (sessions as under
Open, PNIs on the terms they had, or `share`). It is set from the network's panel (Let in), and from the list of
networks the policy declined in the last 30 days, which the market window keeps (`S.tx.dl`, at most `TX_DL` 20 entries
`{net, k, d}`, dropped after 30 days).

*Why noise as the price of not publishing:* the user's decision; it is how PeeringDB works in life, where a clear
published policy saves both sides the emails, and it gives the listing a reason to exist.

### 22. Fights over price are disputes

`TX_GW` gains `'fee'` (will not pay the player's price for its PNI) and `'push'` (pushed off the public exchanges by
Only on my exchange, and takes neither the player's exchange nor a PNI on its terms). Big here is §9's (restrictive, or
selective with `share ≥ TX_BIG`) plus every Tier 1. The machinery is §9's: notice `ga = d + TX_NOTICE`, dispute until
`gu = ga + TX_DISPUTE`, withdrawal at its next decision before `ga` when an option fits again (a lower level, an
exception, a narrower reach), and `txDark()` treats `'fee'` and `'push'` as it treats `'ratio'` and `'vol'`: sessions
everywhere (the player's exchange included) refused, PNIs dark and unbilled. The grudge follows §4. Small networks
never dispute: they go around, buy transit, or stop using their PNI (§20).

The user's "money talks" rule holds: moods and grudges only move `thrIn`, `thrOut` and gains; only a dispute or the
player's own depeer takes a session down.

### 23. The preview

`txPrev()` (§9's policy preview) works for every setting: `set()` applies the new settings, the ledgers of the
networks they touch are asked under them, and `undo()` puts the old ones back. It reports what it does today (sessions
ended and back, possible buyers, the transit bill) and: networks sent to the player's exchange and how many of them
would join at its price; PNIs re-priced and how many of their networks would pay, stop using them or give notice (named
when they are big); members won or lost at a new member level or style; the month's member and PNI income before and
after. It asks for confirmation when sessions end, PNIs could fall out of use or a notice could follow, as the window
for a stricter policy does today.

### 24. Judged by simulation

`scripts/play-smart.js` gains a turn: `--restrict-at YEAR` with the settings it switches to (default: Only on my
exchange for networks it outranks, PNIs paid at the middle level, its exchanges at market, listed), founding its own
exchange in its biggest cities first. A rerun of the comparison (15 years; the Global backbone and Cable broker
charters; Frankfurt and one other home; one player that stays open and one that turns at year 6) writes into
`compare.md` what member fees and PNI income do to the money mix and the late game: income by source, the transit
bill, members and PNIs over time, disputes, and cash at years 5, 10 and 15. Constants are adjusted once if the market
is clearly off (`TX_PEERV`, `TX_IXL`, `TX_PNIF`), as in task 7.3.

### 25. Seeded, saved, cheap

- No `Math.random` in any milestone 2 path: joins and leaves at a network's slot, harmonisation and add-ons by
  `hstr()`. A classic game takes none of it, and its day tick, own exchange and price wars are unchanged.
- **State**, all new fields defaulted in `txNew()`/`sanitize()` and repaired there: `S.tx.pp`, `S.tx.ixw`, `S.tx.dl`;
  on an exchange of the player's `j` and `dk`; on a PNI `fee` (a number ≥ 0, else dropped) and `q` (a day, else
  dropped); `S.ppol` may be `'mine'`; exchange ids `c~me`. An older build opening such a save drops all of them,
  including the player's exchanges next to public ones (its `isIx()` does not know `c~me`): it loads, poorer.
- **Per day**: the ~11 ledgers each gain one look at each exchange of the player's they could join (the members' share
  sum kept per exchange and day) and one PNI price; members' bills and PNI fees are summed once per compute. Measured
  on the big-network fixture against `main` and on the Wholesale game of 2.3, with a player that runs three exchanges
  and the paid setting.

### 26. Where the code goes

| What | Where |
| --- | --- |
| `S.tx.pp`, `ixw`, `dl` defaults and repair; `S.ppol 'mine'` repair; `fee`, `q`, `j`, `dk`, `c~me` repair | `42-transit-market.js` (`txNew`/`txFix`), `80-simulation/50-sanitize.js` |
| Founding next to a public exchange, `myIxAt()`, the id audit | `90-actions/90-action-helpers.js`, `60-links.js`, the files that read `S.myIx` by city |
| Going rate, member bills, members by ledger, DE-KICKS style, public exchanges' cuts | new `60-features/49-own-exchange-market.js` |
| PNI terms, paid PNIs, re-pricing, the policy's answers, PearingDB, `'fee'`/`'push'` | new `60-features/49-paid-peering.js` (after `48-peering-disputes.js`) |
| Ledger options and choice (`ix`, `pp`, best gain) | `45-net-ledger.js` (`txLedger`), `46-net-asks.js` (`txChoose`) |
| `txRefuses(id, x)`, `'mine'` | `70-rules/20-exchanges.js` |
| The card, the desk's count, the preview | `70-rules/40-peering-desk.js` |
| `ixMul()` with `S.tx.ixw` | `70-rules/50-peering-policy.js` |
| `V.ix`, `V.pf`, unused PNIs as exits | `80-simulation/30-compute.js`, `40-billing.js` |
| The day tick's join loop skipped in Wholesale | `88-days/10-day-tick.js` |
| Actions `txPol`, `txPdb`, `txLetIn` (and `foundIx` as is) | `90-actions/54-wholesale.js` |
| Exchange panel (members, bills, cut), PNI row (fee, unused), network panel (its options, Let in) | `93-ui/70-link-panels.js`, `52-pni-list.js`, `41-networks-tab.js` |
| Market window: member and PNI income, declined list, exchange cuts | `94-dashboard/57-transit-authority.js` |
| Agent facade: new actions and state | `src/agent/20-commands.js`, `30-docs.js` |

No file under `60-features/8*-fed*`, `89-fedplay-*` or `relay/` changes; Multimode's join terms (`89-fedplay-ix.js`) are
only read for their shape.

### Risks / trade-offs (milestone 2)

- **Port prices dwarf transit prices** (Context), so at list nobody small would join or pay → `TX_PEERV` and the
  levels are constants at the top of one file, tuned by §24; the base-game fee balance stays the separate change it is.
- **Older saves' members leave in a wave** → 90 days' stay counted from the first load, market level at today's fee.
- **Disputes punish a player who turns** → only big networks, a month's notice with withdrawal, and the preview names
  them before the player confirms; that cost is the point of the turn, so it must be seen, not avoided.
- **Noise from auto-declines** → `na` keeps each network quiet 90 days; the desk folds them into its weekly line; the
  listing removes them.
- **The `c~me` audit misses a read** → a missed city-keyed read would treat the public exchange as the player's; a test
  founds next to a public exchange and checks the public one's members, sessions and the player's port there.
- **Hot paths** → one comparison per member in `ixSes()`, sums kept per day; measured as above.

## Milestone 2, part two: steer, don't wall

Decided with the user on 2026-12-15, after the 15-year runs chasing Tier 1 (`simulate-15y-t1.md`, "What looks off")
and agent playtests through the game server. In the user's words: "a network is organic, steer it with policies
instead of hard all-or-nothing rules"; "reaching the goal should have a value in itself, it may cost money, but you
should not go bankrupt or migrate frantically"; and of the rules met in play, "all those strict and harsh
conditions". Four changes follow, in a Wholesale game (§27–§30), and fixes from the playtests that apply to every game
(§31, §32). Specs: `transit-policy`, `tier1-status`, `held-thresholds`, `single-points-of-failure`, and the money-first
ratio rule in `peering-disputes`. The designer's answers of 2026-12-16 add §36, things only a held Tier 1 can do (Tier 1
tenders in `tier1-status`, the ratio rule from the other side in `peering-disputes`).

### Context for part two

- **What the runs found** (`simulate-15y-t1.md`): no game reached Tier 1 in 15 years. Every Global game met every
  condition but "cancel every transit port" by year 2–4 and stalled there, with 16–20% of its traffic over transit in
  21–40 cities. The scripted player cut transit city by city about 400 times a game and put 85–130 cuts back within two
  weeks and 250–300 later: a transit-free city lives on its links, a PNI augment takes about 30 days, a cut pushes
  traffic onto its neighbours, and a new POP starts on transit. Meanwhile cancelling every transit port at once makes
  `isTier1()` true with 79% of the traffic served, and the win stays. The late game became 340–590 actions a year of
  cutting, watching and putting back.
- **Tier 1 today**: `isTier1()` (`70-rules/80-hot-ports-and-rank.js`): a lit PNI with every Tier 1 of `t1Need()`,
  `S.transit.length === 0` and `reachSolo() > 0.999`. Read by the goal `t1` (`40-progress/20-goals.js`; `checkGoals()`
  calls `t1Win()`, which sets `S.won`), `tierLabel()` (Tier 1 only with `S.won` or a Hyperscaler), the day tick's "no
  longer Tier 1" notice (`S.t1Now`), `pieT1()`, the broker's own path in `checkGoals()` (which also asks
  `!S.transit.length`), local breakout (`80-simulation/60-requirements.js`), the Tier 1 card (`t1Card()`,
  `94-dashboard/20-meet-a-network.js`) and the agent's `status` (`tier`, `whyNotTier1` from `t1Why()`). `t1Why()` names
  only the first condition missing, so from year 3 it said "you buy transit again" in every game.
- **Transit and the intern**: the `transit` standing order (`60-features/95-standing-orders.js`) only grows a POP's
  transit to `x` (1.5) times its 30-day peak (`t.hist`), at the provider setting, within its budget ($50k a month) and
  over the cash floor (`S.ops.floor`, $50k, `OPS_FLOORS`); every job passes `X.can()`. A transit port already has an
  exit preference (`t.pref`, `PREF`: prefer, normal, backup only) that routing reads.
- **The ratio** (§9): restrictive Tier 1s accept 2:1 (`txCond()`); `txOff()` gives notice past 1.5 times that with at
  least 1 Gbps sent. `txMyMix()` is one mix for the whole network and counts a classic content customer
  (`FEDP_CONTENT`) as content in full, so every restrictive Tier 1 sees the same ratio and, deciding once a month each,
  all of them crossed within one month.
- **Held bars today** (commit c7c7a35a, every game): `peerNeed()`, `peerBar()` and `peerHeldDay()` in
  `70-rules/70-sold-out.js`. A selective network, or a non-Tier-1 that peers only over PNIs, that found the traffic big
  enough at a day's end keeps saying yes until it falls `PEER_HOLD` (10%) under its minimum (`S.peerHeld`, keys
  `'id:via'`, repaired in `sanitize()`, tested in `tests/peering-2.test.js`).

### 27. A transit policy that steers

The policy card (§13) gains a fifth row, **Transit**, `S.tx.pp.tr`:

| `tr` | What happens |
| --- | --- |
| `keep` (default) | as today: the transit order grows transit with traffic; the player buys and cancels |
| `backup` | where peering and PNIs carry a city's traffic, its transit ports are set to Backup only (`t.pref 'low'`): they carry traffic only when nothing else reaches; the transit order no longer grows them for traffic |
| `free` | as `backup`, then city by city the backup ports are cancelled |

The NOC intern carries it out as part of its transit order, once a week (`tpDay()`), in steps:

1. **Who may step.** A city with transit (a) served at `TP_SF` (97%) or better, with no incident in it or in a city one
   link away; (b) linked to at least two other POPs by links that do not share a trench (`srlgsOf()`, the redundancy
   panel's rule): with one link, the first cut ends it; (c) whose PNIs, exchange ports and the spare on the links
   leaving it add up to the order's headroom `x` times what its transit carried at its 30-day peak (`t.hist`); (d) not
   waiting after a failed step. Under `free` a city's last transit goes only while `R.reachNT > 0.999` without it.
2. **A step**: normal to backup only (every transit port of the city to `low`), or under `free` backup to cancelled (each
   port cancelled as by hand). At most `TP_N` (2) cities a week, the smallest transit traffic first. Each step is a line
   in the intern's shift log.
3. **The watch.** For `TP_WATCH` (14) days the city and every city one link away are watched. Any of them under
   `TP_SF` two days in a row (one day is an incident, not the step) puts the step back (backup to normal, or a port
   bought again at the provider setting, sized to the 30-day peak) and the city waits `TP_WAIT` (60) days, doubled after
   each failure, a year at most.
4. **Back where service falls.** A city with no transit that carries (none, or backup only and too small) and stays
   under `TP_LOW` (90%) for `TP_LOW_D` (3) days gets transit back as in 3, and waits. Once Tier 1 is held (§28), a fall
   that an incident explains (a cut link, a dark PNI) waits for the repair while Tier 1's grace runs: a real Tier 1 with
   enough exits needs no transit even briefly. A fall with nothing behind it, or one that outlasts the grace, gets
   transit back.
5. **Money.** Stepping down costs nothing and saves the port's bill; buying back is a transit order job, within its
   budget and over the cash floor (`X.can()`): when the floor stops it, the shift log says which city waits for transit.
   Without a hired intern nothing moves: the row says so and links to the NOC. Back to `keep`, every port the policy set
   to backup (`t.tp`) is normal again; preferences the player set by hand are left alone. Under `free` the card suggests
   raising the ports order's headroom to 2×, as the scripted player needed; it does not change it.

The preview (§23) covers the row: the cities that could step now, the transit bill they carry, and for `keep` after
`free` the ports that would return to normal. State: `S.tx.pp.tr` (`'keep'`); `S.tx.tw = {'<city>': {w, b, f}}` sparse
(watch ends, may step again from, failures 0..8); `tp: 1` on a transit port the policy set to backup. `txFix()` and
`sanitize()` repair them (unknown cities and ports dropped, days clamped).

*Why:* the user's decision. The scripted player's loop (`play-smart.js`: two links first, headroom, a two-week watch,
doubling waits) is what worked in 15 years of play; made a policy, it runs at a pace a network can absorb (two cities a
week takes an 80-POP network about ten months), and the player sets a direction instead of making 400 cuts.
*Alternatives:* one click that cancels everywhere (the exploit §28 ends); the policy ordering PNI augments and second
links too (left to the ports and PNI orders, which already do it).

### 28. Tier 1 is a state you hold

In a Wholesale game (`txOn()`) `isTier1()` reads a held state instead of one day's check. Classic games, Hyperscalers
and Multimode keep today's rule.

```
t1Today()  every Tier 1 of t1Need() over a lit PNI that is not dark (§9)
           && R.reachNT > 0.999                     the whole internet reached without transit
           && txTShare() <= T1_TX (2%)               transit carries at most 2% of the traffic leaving the network
           && R.served / R.demand >= T1_SF (97%)     the network serves its users
S.tx.t1 = {r, m}    r: days it has held (0..T1_HOLD); m: days in a row it has not (0..T1_GRACE + 1)
isTier1()  = r >= T1_HOLD (30) && m <= T1_GRACE (14)
```

`t1Day()` runs once at the day's end, after `peerHeldDay()`: a day that holds adds one to `r` (up to `T1_HOLD`) and
clears `m`; a day that does not adds one to `m`; past `T1_GRACE` days in a row both start again at 0. A fibre cut, a
week with transit back in one city, a Tier 1's PNI dark for a few days cost nothing; a month without costs the label.
The win is reaching `T1_HOLD`: the goal `t1` still asks `isTier1()` and `t1Win()` sets `S.won`; losing the label never
takes the win, as today. The broker's path in `checkGoals()` asks only `isTier1()` in a Wholesale game.

A city is **transit-free** when transit carries at most `T1_CITY` (5%) of what leaves the network there (its ports'
`R.useT` against the use of all its exits), or under 1 Gbps. It is no condition of its own (the 2% is): it is how the
game counts and names what is left, and what the transit policy works through.

`t1Why()` in a Wholesale game names every part still missing, with numbers, the first first: no PNI with which Tier 1s;
the networks only transit reaches; "N cities still send 6% of your traffic (2.1 Tbps) over transit: Mumbai, Chennai,
Lagos and 9 more"; "your network serves 94%, Tier 1 asks 97%"; "Tier 1 in 12 days: it has held 18 of 30"; and while
Tier 1, "9 days of grace left" when a day has failed. The Tier 1 card (`t1Card()`) gains a row for the hold (days of
30) and one for transit's share (of 2%) with the cities left; the agent's `status` gains `tier1: {held, days, need,
grace, transitShare, citiesLeft}` beside `whyNotTier1`.

Saves: `S.tx.t1` defaults to `{r:0, m:0}`; a Wholesale save that has won (`S.won`) loads with `r = T1_HOLD`, so a
player who holds Tier 1 keeps the label and can lose it only by the grace rule. `txFix()` clamps both.

*Why:* one reckless click won it and no careful plan could; with the hold the reckless click fails on service, and
the careful plan gets there with backup ports and the brief lapses any 80-POP network has. *Why no money of its own:*
the user: the goal has a value in itself and may cost money. It already brings the win, the label, outranking every
Tier 2 in shared PNIs (§6) and Only on my exchange's reach (§14), local breakout over PNIs and the rocket company.
The designer later (2026-12-16) added two things only a held Tier 1 can do (§36), not a price on the label.
*Alternatives:* no transit at all (today's rule, unreachable with 80 POPs); every city transit-free (one new POP on
transit blocks it, where the 2% share lets new POPs start on transit); no transit only where the network peers with
the Tier 1s (close, but harder to show and to count); a hold with no grace (a cut on day 29 restarts the month).

### 29. A softer ratio rule: money first

Three changes to §9's ratio dispute, in the order the player meets them. Volume (`'vol'`) keeps §9's rule: being too
small is not paid off.

1. **Content your own users watch stays home.** `txMyMix()` counts a classic content customer's traffic towards what
   the player sends its peers only past what the player's own eyeball users take from it: `c_out = max(0, c − e ×
   TX_ONNET)`, `TX_ONNET` = 0.5. Transit customers count as today (their content transits). A network with as many
   broadband users as content customers sends the Tier 1s little more than it receives; a network of content alone
   crosses as before. *Why:* in life, content a network hosts for its own users never crosses a peer; it is why
   eyeball networks host caches.
2. **A settlement before a notice.** A ratio past the network's limit times its tolerance no longer gives notice: the
   network asks for a **settlement**, money for the excess: `sx = round((out − in × maxRatio / 100) Gbps × TX_SETTLE ×
   its transit price per Gbps in the player's home city, or the street price there when it sells none)` a month,
   `TX_SETTLE` = 0.5, priced again at each of its decisions and ended when the ratio is back within the limit itself
   (as a withdrawal is, §9). It is billed as a cost
   ("ratio settlements", beside paid peering in `compute()`), and shown on its PNI rows, in its panel, in the market
   window's disputes section and in every money view. A notice (§9: 31 days, then 180 days dark) follows only when the
   ratio passes `TX_DRIFT_HARD` (3) times the limit (6:1 for a Tier 1 that asks 2:1), or when the player refuses to
   pay (`txSettle {net, no}`, from the panel or the window); paying again before the notice runs out withdraws it.
3. **Not all at once.** Each network's tolerance is its own, `1.3 + 0.4 × (txH(id, 'drift') % 1000) / 1000` (1.3 to
   1.7, average 1.5 as today), and at most one ratio step (a settlement or a notice starting) starts across the game per
   `TX_RATIO_GAP` (7) days: a network whose day it is waits for its next decision. A growing content share then meets
   one Tier 1 after another, a month or more apart, each asking for money first.

State: on `S.tx.m[id]`, `sx` ($ a month while a settlement runs) and `sd` (the day it started); `txMSet()` keeps an
entry that has `sx`; `txFix()` clamps `sx` to 0..1e7 and drops it for a network that is no longer big (`txBigSel()`).
`S.tx.rg`: the day the last ratio step started (0 = none). Routing is untouched: a settlement is money; `txDark()` is
unchanged.

*Why:* the user's "money talks" (§4, §22): moods and money move prices, walls only for real outages. A ratio dispute
in life ends in paid peering more often than in a depeering. *Alternatives:* the old 3:1 limit (moves the cliff, keeps
it); a fee from the first day of drift and never a notice (drops the threat the user kept for the extreme); counting
only transit customers in the mix (hides the content the player sells).

### 30. Thresholds with grace

The pattern of commit c7c7a35a (once a network said yes at a day's end, it keeps saying yes until the traffic falls 10%
under its bar) applied to every all-or-nothing edge found in the code:

| Edge | Today | With grace |
| --- | --- | --- |
| A selective network's exchange or PNI minimum; a PNI-only network's 60 Gbps | held (c7c7a35a) | unchanged |
| A network's own request (Wholesale): the ledger's `pni` (`dem ≥ minPni`) and its peering (`txPeerFits()`, whose `txMiss()` reads `minMbps`) | raw, no hold | both read the held bar (`peerBar()`): a network that once qualified keeps asking from 90% |
| The Tier 1 club (`t1Club()`: 10 POPs, 3 continents, 1.5 Tbps served, 20 sessions and customers), which gates ordering and augmenting Tier 1 PNIs | checked each time: an outage that drops service under 1.5 Tbps refuses an augment | once in at a day's end (`S.peerHeld.club`), each count may fall 10% under its bar (9 POPs, 1,350 Gbps, 18), continents stay 3; every game, as c7c7a35a |
| The player's rank for the policy (Wholesale: `txAskSh()`, Only on my exchange's reach 1) from `tierLabel()` and `isTier2()` (5 POPs, 3 exchanges, 15 sessions) | flips with the session count | `txMyRank()`: Tier 2 once held at a day's end (`S.peerHeld.t2`) stays Tier 2 for the policy while the counts stay 10% under the bar; the label and Multimode's `isTier2()` are untouched |
| Tier 1 itself | one day | §28 |
| Disputes, ratio and volume | notice past 1.5× or under half the minimum, withdrawal at the bar | already held (hysteresis); §29 spreads the tolerance |
| A paid network's free level (`paidFree()`) | the customer level | already holds: levels never fall |
| Transit prospects (service, reach, room) | a monthly decision | unchanged: a decision, not a state; `txFits()` is strict on purpose (§5) |
| The player's Selective bar | a network's fixed share | nothing to hold |

`peerHeldDay()` writes the two new keys, and `sanitize()` keeps them; older saves have none and the next day fills them
in, as for c7c7a35a. *Why every game for the club:* the bar lives in `peerOk()`, which c7c7a35a already holds in every
game, and an augment refused during an outage is the same flap. *Alternative:* a hold in days (yes for 30 days after
the last pass): a margin in traffic is what peering desks use, and what c7c7a35a did.

### 31. Fixes from agent playtests (every game)

Agents played through the game server and reported seven problems. Each was checked in the code on 2026-12-15
(notes.md); five are fixed here, one is the warning of §32, and one is not a game bug. These touch every game, so each
fix gets its own CHANGELOG bullet; a classic game's seeded run changes only where 4 changes what the intern buys.

1. **A bulk PNI order keeps the cash floor.** `pniAll` (the bulk sheet, `pniBatch()`) only checks that cash covers the
   batch (`spend()`): one call took an agent's cash from about $100k to $6.6k. The intern's own PNI order already stops
   at the floor. The sheet now orders the most traffic first and, when the batch would take cash under the cash floor
   (`S.ops.floor`, set in the NOC, $50k by default whether or not an intern is hired), says so and offers two buttons:
   one that orders what keeps the floor (the default, naming how many PNIs it leaves out) and one that orders all. The
   `pniAll` command gains `all` (default false) with the same meaning.
2. **A refused port names its POP.** "No free router ports in {city}" already names it (`portGate()`, `pniQuote()`),
   but "Your router can't take a {port} port" (`actions.your_router_can_t_take_a`, from `pniQuote()`, `buyTransit`,
   `buyIx`, NNI ports and the agent's quotes) names none, which in the bulk sheet's list or a two-ended order leaves the
   player guessing. It gains `{city}` in English and every language.
3. **`advance` stops when a POP is cut off.** The agent facade's `advance` (`src/agent/70-time.js`) stops early only
   for a window or bankruptcy. It also stops at the end of a day that leaves one of the player's POPs with no live link
   to the rest of its network (connected parts over live links, compared with the day before), with `stoppedBecause:
   'a POP is cut off'` and the cities and incident named. Facade only: the players' page is unchanged.
4. **The intern's router budget fits the next router.** The default is $250k a month. From level 7 the routers it would
   buy (Absolute Unit 3.2T $600k, Arrrhipster 7800R5 $450k) and every swap (the model's price times the POP's routers,
   less the trade-in) cost more, so a default intern never grows a big POP's routers again. A budget the player has not
   set is now "Auto": the larger of $250k and the dearest single job the order would do this month (one add or one
   swap), so one job a month always fits; the cash floor still applies. The fixed amounts stay on the list.
5. **A warning before one cut takes a POP's customers**: §32.
6. **Depeerings at exchanges are one line a week.** A big content network's snub (`snub()`,
   `70-rules/50-peering-policy.js`) ends its sessions with one log line per session in the day tick: eight a year in an
   agent's game. They fold into the peering desk's weekly line (`pdeskLine()`), each network named once with its
   exchanges and the day it reconsiders; a toast only for the first of a week. `S.pdesk.sn` (at most 8 entries `{net,
   n, until}`) holds the week's, repaired where `S.pdesk` is.
7. **Not a bug: adding optics after a dry run.** The dry run and the real `addCh` share `chWhy()`, and the dry run
   reports "No room on the …" in `quote.blocked`; reproduced on a Rainbow-in-a-Box fibre, the 17th channel is blocked in
   both. An agent reading only `outcome: 'quote'` misses it. No task (notes.md suggests a `wouldApply` flag for the
   facade later).

### 32. Single points of failure are shown before they bite

An agent lost 7 business customers in three days after one Frankfurt–Amsterdam cut, with no warning that Amsterdam hung
on that one link. The rule stays (customers still cancel over outages); the warning is new, in every game:

- `spofOf()`, kept per routing graph (the route cache's graph key, so not per day): the links whose loss alone would cut
  a part of the network off from home (bridges over live links; links that share a trench count as one, `srlgsOf()`),
  and for each the POPs behind it with what hangs on them (business customers and their revenue a month, broadband
  users).
- **City panel** (the bottom sheet on a phone): a red line under the routers' line for each such POP: "One cut on
  Frankfurt–Amsterdam cuts Amsterdam off: 7 business customers ($48k a month) and 120k users", with a button to the
  link and one to add a second link. It wraps at 360 px in every language.
- **Link panel**: the redundancy section names the POPs this link alone connects.
- **Log**: one notice (category `inc`, quiet-able in the notification settings) when a POP with business customers
  first comes to hang on one link (a customer signs there, or a link is removed), not repeated until it is fixed.
- **NOC hot spots and the agent's `hot_spots` read**: a list of single links with the POPs and money behind each.

Nothing on the map is added (no new layer on a phone). A classic game's seeded run is unchanged: it draws nothing.

### 33. Judged by simulation (part two)

`scripts/play-smart.js --aim t1` gains `--t1-by policy`: instead of its own cut loop (§ "The player" in
`simulate-15y-t1.md`), once every Tier 1's PNI is up it picks Transit: Go transit-free on the card and leaves the
cutting to the intern, still building second links, PNIs and exchange ports as it does. The v2 games of
`simulate-15y-t1.md` (Global backbone in Frankfurt under Selective and Open, in Chicago under Selective, Cable broker
in Frankfurt and Chicago) are run again for 15 years and written into a new `simulate-15y-t1-policy.md` against the
old tables: tier by year, first Tier 1 and days held, transit cities and transit's share, steps and put-backs, ratio
settlements, notices and disputes, cash at years 5, 10 and 15, and player actions a year. What it must show for 1–4:
Tier 1 reached and held by the Global games, no bankruptcy, settlements before any notice and notices spread out, late
game actions well under 340–590 a year. Constants are adjusted once if clearly off (`TP_N`, `T1_TX`, `T1_GRACE`,
`TX_SETTLE`, `TX_ONNET`).

With §36 built, the scripted player also accepts every Tier 1 tender its network can serve and, once Tier 1 is held,
sets the card's ratio to 2:1 in the Global games (the broker games leave it at None, as a control). The report adds:
tenders offered, signed and lost (and to which cure period), their revenue a year; settlements received by network and
by year; networks that went around instead and what then crossed the Tier 1 PNIs, with any service lost there. What it
must show: tenders and settlements together worth a few percent of a Tier 1's revenue, not a second business, and no
Tier 1 lost to a network going around. `T1B_RATE`, `T1B_MAX`, `TX_AROUND` and the shared `TX_SETTLE` are adjusted once
if clearly off.

### 34. Where the code goes (part two)

| What | Where |
| --- | --- |
| `S.tx.pp.tr`, `S.tx.tw`, `S.tx.t1`, `S.tx.rg`, `sx`/`sd` defaults and repair; `tp` on transit ports | `42-transit-market.js` (`txNew`/`txFix`), `80-simulation/50-sanitize.js` |
| The transit row, its preview | `70-rules/40-peering-desk.js` (with §13's card) |
| `tpDay()`: steps, watch, put-back | `60-features/95-standing-orders.js` (the transit order), the policy's rules in a new `60-features/49-transit-policy.js` after the milestone 2 files |
| `t1Today()`, `t1Day()`, `txTShare()`, the cities left; `isTier1()` and `t1Why()` behind `txOn()` | `49-transit-policy.js`; one-line hooks in `70-rules/80-hot-ports-and-rank.js`, `88-days/20-badges.js` (broker path), `88-days/10-day-tick.js` |
| The card's hold rows | `94-dashboard/20-meet-a-network.js` (`t1Card()`) |
| `txMyMix()` net of own eyeballs, settlements, tolerance per network, the gap | `48-peering-disputes.js`; the cost line in `80-simulation/30-compute.js` |
| `txSettle` action | `90-actions/54-wholesale.js` |
| Held bars: club, Tier 2, the ledger's asks | `70-rules/70-sold-out.js` (`peerHeldDay()`), `70-rules/20-exchanges.js` (`t1Club()`), `45-net-ledger.js`, `48-peering-disputes.js` (`txPeerFits()`) |
| Bulk PNI floor; port messages | `70-rules/35-pni-orders.js`, `90-actions/40-sites-peering-caches.js`, the bulk sheet; `src/i18n` |
| Router budget Auto | `95-standing-orders.js` (`opsCap()`), `93-ui/57-ops-panel.js` |
| Snubs in the desk's line | `88-days/10-day-tick.js`, `70-rules/40-peering-desk.js` |
| `spofOf()` and its lines | `60-features/39-diverse-why.js` (beside the diverse-path walk), `93-ui/50-city-panel.js`, `93-ui/70-link-panels.js`, the hot-spots view |
| Agent: `tier1` in `status`, `advance`'s new stop, `pniAll`'s `all`, `txSettle`, `singleLinks` in `hot_spots`, new state | `src/agent/40-read.js`, `70-time.js`, `20-commands.js`, `30-docs.js` |

No file under `60-features/8*-fed*`, `89-fedplay-*` or `relay/` changes.

### 35. Seeded, saved, cheap (part two)

- No `Math.random` in any new path: the policy's steps follow city order and days, tolerances and waits are `hstr()`.
  A classic game's seeded run changes only by §30's club hold (as c7c7a35a did) and §31.4's router budget.
- **State**, every field defaulted and repaired: `S.tx.pp.tr`, `S.tx.tw`, `S.tx.t1`, `S.tx.rg`, `sx` and `sd` on
  `S.tx.m` entries, `tp` on transit ports, the `club` and `t2` keys of `S.peerHeld`, `S.pdesk.sn`, and the router
  budget's Auto (an unset budget, as today). An older build opening such a save drops them and loads.
- **Per day**: `t1Day()` reads totals routing already has (`R.egT`, `R.served`, `R.reachNT`) and the Tier 1 PNIs; the
  cities left are worked out only when a panel or the agent asks. `tpDay()` runs once a week over the POPs with
  transit. Settlements are summed once per compute over the few entries that have one. `spofOf()` is a bridge search
  over the POPs and links, once per routing graph. Measured on the big-network fixture against `main` and on the
  Wholesale game of 2.3 with Go transit-free running.

### 36. Only a Tier 1 can do this

Decided with the designer on 2026-12-16 (Open Questions 28, 29 and 31). Tier 1 gets no price premium: in this game a
Tier 1 usually sells cheaper than a Tier 2 (no transit bill of its own under its price, and the street price follows
the rivals' cuts, §8), and in life the big buyers pay a Tier 1 less per Gbps, not more. Instead, a held Tier 1 (§28's
state, `isTier1()` in a Wholesale game, never the raw label or `t1Today()`) can do two things nobody else can. Both
only behind `txOn()`; specs: `tier1-status` (tenders) and `peering-disputes` (the ratio from the other side).

**1. Customers who sign only with a Tier 1.** Government, central bank and stock exchange tenders often ask for a
"Tier 1 IP transit provider" by name. A new kind, not a requirement on an existing one:

```
BIZ_T.tender = {l: 'Tier 1 tender', opts: [10, 40, 100, 200], rate: T1B_RATE (350 $ a Gbps), t1: true, names: [...]}
REQS.tier1   = {only: true, ip: true, bonus: 0, l: 'Only signs with a Tier 1 carrier', ok: t1Holds}
t1Holds()    = isTier1() || S.day < S.tx.t1.l + T1B_CURE        (T1B_CURE 90 days, below)
```

- **Who.** Ministries, central banks, stock exchanges and the odd sovereign fund, by pun: Ministry of Silly Packets,
  Department of Redundancy Department, Federal Bureau of Bandwidth, Central Bank of Packetland, Reserve Bank of
  Routing, Too Big to Fail Savings & Loan, Bourse de Bits, The Ticker Tape Ex-Change, Bull & Bear Market Data, Sovereign
  Wealth Fund of Bitstan (checked against N2's blocklist when built). A bank or an exchange picks a trading city (the
  high-frequency list) where the player has a working POP, a ministry any city with one, by `hstr()`.
- **What.** IP transit for the buyer's own network, so an IP customer like Enterprise DIA, bigger and at a lower rate per
  Gbps (DIA is 1–10 Gbps at $600): 10–200 Gbps at $350, so $3.5k–70k a month, plus one more requirement drawn by hash
  from `gen`, `routers` and `scrubbed` (tenders ask for redundancy and DDoS protection) with its usual bonus. The size is
  the largest of the options the city has room for (§5's `txFits()`), so a tender is something the network can serve
  (F3's spirit); none fits, no tender that time.
- **How often.** The first comes 7–30 days after Tier 1 is first held, then one every 45–90 days (`hstr()` of the
  salt and the day), at most one open at a time (30 days to answer; other offers wait 40) and at most `T1B_MAX` (6)
  signed at once. At six, a Tier 1 earns from them up to about $0.5M a month: about 5–8% of the $73–90M a year the
  Global games earned in years 11–15 (`simulate-15y-t1.md`). Worth holding the label for; not a second business.
- **Where it shows.** An offer in Deals as any other, with the requirement in the offer's list (✓ while Tier 1 is
  held); the kind is never in the random offer bag (`spawnOffer()`), never a sales desk kind or its automation (as
  transit customers), never a specialist spot, and `bizKindOn()` keeps it to Wholesale games. Signed, it follows the
  classic lifecycle (term, renewal, growth, service mood): a tender is a business customer, not a network.
- **When Tier 1 is lost.** The day `isTier1()` turns false (§28: past the 14 days of grace) the game notes the day in
  `S.tx.t1.l`, logs one line and toasts once, naming every tender customer and the day they re-tender: in
  `T1B_CURE` (90) days, as a tender's compliance clause gives a supplier time to cure. Until then they stay and pay,
  their requirement row amber with the date; winning Tier 1 back within the cure clears it (`l` = 0, a good line). Past
  the cure each leaves at the end of that day with a log line, no mood path and no penalty. An open tender offer is
  withdrawn the day the label goes. *Why a cure period:* the user's "money talks": not the same day, and not through
  the service mood (−3 a day mixed with every other reason, warnings that say "fix service" when service is fine).

**2. The ratio rule from the other side.** A held Tier 1 may ask the networks that send it far more than they take
back for a settlement, as eyeball carriers asked streaming networks to pay for the excess in the paid peering fights
of the 2010s. It is §29 mirrored, on the same scale and with the same machinery:

```
S.tx.pp.rr   0 None (default) | 1 4:1 | 2 2:1        TX_RR = [0, 4, 2], the policy card's Ratio row
asked(n)     n peers with the player for free (txFreeOf(), not dark), n.share ≥ TX_BIG (1%), and n is not a Tier 1,
             not pol 'paid', not the player's transit customer, not an exception (ovr), not paying a PNI fee (§20)
in, out      txPair(n) turned around: in = what n sends the player over peering (R.demTo[id] less what the player's
             caches of n serve), out = what the player sends n (§9's mix with §29's on-net rule)
asks         in / out > lim × txTol(id) (§29's 1.3–1.7) and in − out × lim ≥ 1 Gbps
rs           = round((in − out × lim) Gbps × TX_SETTLE (0.5) × the player's own quote per Gbps in its home city) a month
around       = in × p(n) × TX_AROUND (0.5)    what reaching the player's users through its transit costs n a month
             p(n): the ledger's pay (§1) for a network with a seller; for a content network the street price there
pays         rs ≤ around × (1 − thrIn(n))    (a grudge raises thrIn, §4, so a network in a grudge goes around sooner)
```

- **Who is asked, in practice.** By §9's pair a Tier 2 sends the player at most 1.5 times what it takes and an eyeball
  network at most 2 times, under either level with its tolerance (2.6:1 at the least), so the networks that cross are
  the big content networks peering with a Tier 1 that has users of its own (NetChill at 5:1 against an eyeball-heavy
  player). That is the real fight; the rule does not need a type list for it, and a future mix that changes the pair
  changes who crosses.
- **When.** At the network's own monthly decision (§5, step 3, beside §29's drift), so no day scans the networks: the
  candidates built at load gain the big open networks that are not there yet (a handful). At most one of the player's
  asks starts in any `TX_RATIO_GAP` (7) days across the game, counted on its own day `S.tx.ro`, beside §29's `S.tx.rg`.
- **Pay.** `rs` and its start day `rd` on `S.tx.m[id]`, priced again at each of its decisions, booked as revenue
  `V.rs` ("ratio settlements") beside peering fees (`V.pf`); mood `TX_MOOD.rs` (−5) once when it starts. It ends at a
  decision where the ratio is within the limit itself (no tolerance, as §29's), the day the player sets None or lets the
  network in, and at the network's next decision after Tier 1 is lost (a Tier 2 asks nobody; one line each).
- **Go around.** Otherwise it gives notice through §9's machinery with a new reason `'rcv'` (would not pay the
  player's ratio): 31 days, withdrawn at its next decision before then if the ask is gone (a looser level, None, an
  exception, Tier 1 lost) or if paying now passes its test; then 180 days dark (`txDark()` treats `'rcv'` as `'ratio'`:
  sessions refused everywhere, PNIs dark and unbilled) and §4's grudge. Its traffic does not vanish: a network with a
  seller is reached through its upstream's cone, as today; a content network, which has no upstream in this game, is
  reached over the player's PNIs with the Tier 1s while it is in a `'rcv'` dispute, as in life its transit hands it
  over there (one set of networks read by those PNIs' exits and in the route cache's key; nothing else in routing).
  The player then carries its traffic on the Tier 1 PNIs for nothing: a real cost when those PNIs fill (service falls,
  and Tier 1 asks 97%), never a wall. After the dispute it peers again and decides at its next month as any other.
- **Shown.** The Ratio row (None, 4:1, 2:1, one line each, its own fold on a phone, §13) only in a Wholesale game;
  without a held Tier 1 it is greyed with "Only while you hold Tier 1" and asks nobody, the setting kept. Its preview
  (§23) names the networks that would be asked, how each would answer (pay, with the sum, or go around), the month's
  income, and for each that would go around the Gbps that would move onto the Tier 1 PNIs and whether they have room,
  and asks for confirmation when any would. Settlements received show in the network's panel and PNI rows, in Transit
  Authority (a "Settlements received" list beside §29's paid ones, and the networks gone around with their dates), in
  the money views and the ledger as their own revenue line, and in the log (started, re-priced by more than 10%, ended).
  The action is `txPol {k: 'rr', v}`, as every row.

*Why mirrored:* the same formula, constant and pace as §29, so a player who has met the rule from below knows it from
above, and the two cannot drift apart in tuning. *Why only content in practice:* it is where the money and the fights
are, and the pair already says so. *Why a content network goes around over the Tier 1s:* without it, a content network
that refused would be reachable only over transit, a 15% hole in the reach Tier 1 asks for: a wall the player could
not see coming. Over the Tier 1 PNIs it is a cost the preview can name.

State (all defaulted in `txNew()`, repaired in `txFix()`/`sanitize()`; an older build drops them and loads):
`S.tx.pp.rr` (0; an index outside `TX_RR` → 0), `S.tx.ro` (0), `rs` (0..1e7, else dropped) and `rd` on `S.tx.m`
entries, dropped for a network that is no longer `asked()`-able by kind (a Tier 1, `pol 'paid'`, merged); `'rcv'` among
the grudge reasons; `S.tx.t1.l` (0 or a past day, else 0); `S.tx.tb` (the day the next tender may come, 0 = none yet;
clamped to a year ahead); a `tender` customer or offer in a save that is not Wholesale is dropped with the kind
(`bizKindOn()`), and an open tender offer while Tier 1 is not held is dropped.

Cheap: tenders are one day comparison against `S.tx.tb` and the label; the ratio asks ride on the monthly decisions
of networks already deciding, plus a handful; settlements received are summed once per compute over the entries that
have one; the going-around set is empty outside a `'rcv'` dispute, and otherwise costs one `has()` per Tier 1 PNI exit and
network. Measured with the rest of part two (§35).

| What | Where |
| --- | --- |
| `BIZ_T.tender`, `REQS.tier1`, `t1Holds()` | `40-progress/10-businesses.js`, `80-simulation/60-requirements.js` |
| `t1bDay()` (offers, cure, leaving), `S.tx.tb`, `S.tx.t1.l` | `49-transit-policy.js` with `t1Day()`; `bizKindOn()` in `43-transit-prospects.js` |
| The Ratio row and its preview | `70-rules/40-peering-desk.js` (§13's card, `txPrev()`) |
| `asked()`, the turned pair, `rs`, going around, `'rcv'`, `S.tx.ro` | `48-peering-disputes.js` beside §29; the revenue line in `80-simulation/30-compute.js`; the Tier 1 PNI exits in `compute()`'s exit list |
| Panels and lists | the network panel, PNI rows, Transit Authority, the money views; Deals for tenders |
| Agent: tenders in `offers`, `tier1.tenders` and `settlementsIn` in `status`, `rr` in `txPol`, the new state | `src/agent/40-read.js`, `20-commands.js`, `30-docs.js` |
| Gameplay rule M18 (tenders only while Tier 1 is held, leaving only after the cure) | `.claude/skills/gameplay-rules/SKILL.md`, `tests/gameplay-rules.test.js` |

*Alternatives rejected:*

- **A price premium for buying from a Tier 1** (the question as first asked): a Tier 1 here is usually the cheaper
  seller, a premium would turn the price ladder upside down, and real buyers pay a Tier 1 less at volume. What a Tier 1
  really sells is eligibility, so that is the perk.
- **A `tier1` requirement drawn on existing kinds** (Enterprise DIA, DDoS protection, SD-WAN): the random pool draws
  with `Math.random` (milestone 2 draws none), it would be one random extra among many with nothing of a tender's
  flavour, and it would put Tier-1-only offers in front of players who could never sign them.
- **Tender customers leaving the day the label goes, or through the service mood**: a wall, or a warning about service
  when service is fine.
- **Charging the Tier 1s for ratio**: the club peers for free and Tier 1 asks a PNI with each that is not dark; a Tier 1
  that could charge them would be leverage (parked).
- **Moving to buying transit from the player as an answer**: content networks cannot be transit customers here
  (`txKind()`: no seller of their own), and the networks that could never cross the ratio; it would never fire.
- **Shifting part of the traffic away**: needs routing split per network; going around in full, with notice, says the
  same in one rule.
- **A settlement price the player sets**: one more knob, and the two directions would stop sharing one scale.

### Risks / trade-offs (part two)

- **"Tier 1" with transit still bought** → 2% is the game's exaggeration of "transit-free"; backup ports carry next to
  nothing until something breaks. If the designer wants none at all, `T1_TX` = 0 still works with the hold and the
  grace; Tier 1 only comes later.
- **The intern cuts too eagerly, or not at all** → two cities a week, two links, headroom, a watch and doubling waits,
  as the scripted player needed; `TP_N` and `TP_WATCH` are tuned by §33.
- **Settlements so cheap that disputes never come** → the hard bar (3× the limit) still gives notice, and refusing is
  the player's choice; `TX_SETTLE` is tuned by §33.
- **On-net content makes ratio disputes rare** → only for networks with their own users; a content-only network still
  meets them.
- **The single-link warning becomes noise** → only POPs with business customers log, once until fixed; the rest is in
  panels.
- **Fixes in every game** → each with its own test and CHANGELOG bullet; the classic run changes only as §35 says.
- **Tenders become the late game's income** → at most six, $350 a Gbps on at most 200 Gbps, judged by §33's run
  against a few percent of revenue; `T1B_RATE` and `T1B_MAX` are tuned there.
- **A content network going around fills the Tier 1 PNIs** → the preview names the Gbps and the room before the
  player confirms, the notice gives a month to loosen the ratio or let it in, and the 14 days of Tier 1 grace cover an
  augment's wait for a short fill; §33's run must show no Tier 1 lost to it.
- **Settlements received too small to notice** → they are the mirror of §29 on purpose; a price of its own is rejected
  above, and `TX_SETTLE` is tuned for both directions by §33.

## Open Questions

Settled with the user on 2026-12-12: every recommendation below is taken. Two gaps found while reading were settled the
same day and are written into §3 and §4: personalities, growth and slots hash a per-game salt (ASN, home city,
company name), and a depeer or a hike gives a touchy network a grudge always and any other only under mood −50.
v1 is closed separately; this change is built on the `wholesale` branch without waiting for v1's archive. v1 has since
been archived and the superseded v1 statements are re-cut as MODIFIED deltas (Migration Plan).

1. **Personalities and weights.** Recommend the four in §3 (price hunter, loyal, quality first, touchy) with those
   weights: eyeball ISPs lean to price, carriers to quality. (`network-ledger`, "Every network has a personality".)
2. **Show the personality to the player?** Recommend yes, one word and a one-line hint in the network panel: real
   peering coordinators know who haggles, and hidden dice feel unfair. (`network-ledger`, "The player sees how a
   network sees them".)
3. **What a network pays today.** Recommend its own seller's price at its size (§1), so networks on dear sellers come
   first; v1 used the street price for everyone, which makes the ledger collapse back into one flat test. After play
   (2026-12-12): its contract with that seller, the street price plus `TX_PREM` of the premium (§1).
4. **How far a seller may cut.** Recommend 10% per two losses within a year, at most 30%, holding a year after the
   last loss and easing 10% a year. Alternatives: deeper (50%), or never easing (real transit only falls).
5. **Do cuts reach the player's own transit bill?** Recommend no (§8): a retention price for the buyers the seller is
   losing, which squeezes the player's margin as intended and leaves billing and `fedCeil` alone. Yes would be "one
   market" taken further, and softens every cut.
6. **Cadence.** Recommend monthly per network, spread by hash (§5). Weekly is four times the noise.
7. **Requests at once.** Recommend 3 peering/PNI requests beside v1's 3 transit prospects, 30 days to answer, 90 days'
   quiet after a no or an expiry. (`network-requests`, "Few requests at once, and they expire".)
8. **May rivals poach the player's customers mid-term?** Recommend no: rivals act through the street price and the
   renewal haggle only, and a customer is held to its term; bad service works through mood at renewal.
   (`transit-customers`, "Held to the term".)
9. **Renewal price.** Recommend the signed price, or today's quote when higher (§7), replacing v1's "today's price".
   Keeping v1 makes cuts lower every renewal by themselves and haggles never happen.
10. **Do disputes cover PNIs?** Recommend yes, dark and unbilled for the dispute (§9). Exchange-only is milder but
    unlike real depeerings. (`peering-disputes`, "A depeer covers PNIs too".)
11. **Ratio direction.** Recommend only when the player sends too much (§9). Multimode counts either direction,
    which would depeer every eyeball-heavy player from the Tier 1s.
12. **Do grudges spread** ("word gets around")? Recommend not in this slice.
13. **The player's own depeer of one network.** Recommend in this slice: it is one entry in `ovr` and the policy
    already does the rest. (`peering-disputes`, "The player can depeer one network".)
14. **Archive v1 before applying v2.** Recommend yes (Migration Plan), so the overlapping requirements become
    MODIFIED deltas instead of standing side by side. Done on 2026-12-12.

### Milestone 2: settled

Found while writing milestone 2 down. Settled with the user on 2026-12-12: every recommendation below is taken (the user
chose 20, 21, 17 and 16 explicitly), so the specs and sections above stand as written.

15. **Does Closed stay?** The user named three public-exchange levels (Open, Selective, Only on my exchange).
    Recommend keeping Closed as a fourth: saves hold it, and it is the only level that refuses transit buyers on the
    player's own exchange too. (`peering-policy`, "The peering policy is one card of separate settings".)
16. **PearingDB or PeeringDB?** The real PeeringDB is a free non-profit database; the game's jokes already call it
    PearingDB, and one desk text says PeeringDB. Recommend PearingDB for the listing (a pun, as every name in the game),
    with the fee as part of the joke, and the old text left as it is.
17. **One member price, or one per port size?** "Flat a month" read literally is one price per member. Recommend flat
    per port size (§16): at today's prices one 100G-port price is more than a small network's whole transit bill, so
    no small network would ever join, and Only on my exchange "under the bar" would push them all to transit.
18. **How much is a peered Gbps worth to a network?** Recommend `TX_PEERV` = 3 times its transit price (§17), tuned by
    the 15-year run, rather than waiting for the separate change that rebalances the base game's fees; revisit it
    there.
19. **Does a public exchange's cut lower the player's own port there?** Recommend yes (§19): an exchange has one price
    list, unlike a transit seller's retention price. The alternative (members only) needs a second price per
    exchange.
20. **Does a paid level re-price PNIs the player already has?** Recommend yes, at each network's next decision with a
    month's notice (§20): most of the traffic is on existing PNIs, so charging only new ones would barely show, and the
    turn the user described would cost nothing. The alternative is to grandfather them.
21. **A small network that will not pay: stop using its PNI, or keep it free?** Recommend it stops using it while the
    player keeps paying its port (§20): a visible cost of overcharging that the player ends by lowering the price, an
    exception or giving the PNI up.
22. **Should the policy order PNIs on the player's terms by itself?** Recommend no in this milestone: a PNI is a port
    and a setup, so it waits for the player as today; the PNI requests on the player's terms are what "the requests
    the policy leaves open" means. An intern could take it later.
23. **Should the paid PNI level have a reach, as Only on my exchange does?** Recommend no: Tier 1s, networks with their
    own paid policy and the player's exceptions are never asked; everyone else is, and an exception covers the rest.
24. **Selective on the player's own exchange.** v1 refuses networks under the bar there too, so under Selective a
    small member would pay without peering with the player and soon leave. Recommend keeping that rule: Only on my
    exchange is the level that admits them there, and Selective stays the plain one.
25. **Members' first months.** Recommend `TX_IXSTAY` = 90 days before a member may leave, counted for an older save's
    members from the day it is first loaded with milestone 2, so an update starts no exodus.
26. **Rival exchanges in the same city.** Recommend that every public exchange in the city counts (the city's own and
    its rivals `c~n`): each counts its own losses and cuts, and the going rate is the cheapest of them, as the street
    price is the cheapest seller's.
27. **A transit customer on the player's exchange.** Recommend it stays a member and pays (it peers with the other
    members), its worth counting only the other members, since a customer does not peer with the player.

### Milestone 2, part two: settled and open

Settled with the user on 2026-12-15: the four directions (a transit policy the intern carries out, Tier 1 as a state
held with grace, money before a ratio depeering, thresholds with grace) and the playtest fixes. The details below were
filled in while writing them down; the text follows each recommendation. 28, 29 and 31 were settled by the designer on
2026-12-16 (§36 follows from 31); those still marked *open* need the designer.

28. **Wholesale only?** Recommend §27–§29 only in a Wholesale game, as everything in this change, though the base game
    has the same Tier 1 problem (`simulate-15y-t1.md`: the main games never reached it either). *Settled by the
    designer (2026-12-16):* behind the Wholesale gate for now, as specced; the held Tier 1 and the transit row may come
    to classic games in a later change once played here.
29. **What counts as transit-free.** Recommend transit at most 2% of the traffic leaving the network, with a city
    counted transit-free at 5% (§28), so backup ports and a new POP's first transit do not block it. *Settled by the
    designer (2026-12-16):* keep the 2%; idle backup transit ports do not block Tier 1.
30. **Hold and grace.** Recommend 30 days held at 97% served, 14 days in a row of grace, and a save that has won
    keeping the label (§28).
31. **A value of its own.** Recommend no new money for Tier 1 (§28: it is the goal; it already outranks, unlocks and
    wins). *Settled by the designer (2026-12-16):* not a price premium (a Tier 1 here usually sells cheaper than a
    Tier 2), but two things only a held Tier 1 can do, in this part (§36): customers who sign only with a Tier 1
    carrier, and the ratio rule from the other side on the player's own card. Depeering as a sales tool and paid PNIs
    that only stick for a Tier 1 are parked (proposal.md).
32. **Settlement price and who settles.** Recommend half the Tier 1's transit price per excess Gbps (`TX_SETTLE` 0.5),
    for every big network with a ratio limit (restrictive Tier 1s 2:1, large selective carriers 4:1), a notice only past
    3 times the limit or on refusal (§29).
33. **On-net content.** Recommend half of the player's own eyeball traffic as the most its content customers can serve
    at home (`TX_ONNET` 0.5, §29).
34. **The pace of the policy.** Recommend two cities a week, a 14-day watch, waits of 60 days doubling to a year, and
    the club hold in every game as c7c7a35a (§27, §30).
35. **The bulk PNI order.** Recommend ordering what keeps the cash floor by default, with "order all" one click away
    (§31.1): the floor is the player's own setting, and a hand order may still go under it on purpose.
36. **What a tender is worth.** Recommend 10–200 Gbps at $350 a Gbps, one every 45–90 days, at most six at once (§36):
    up to about $0.5M a month, 5–8% of a late Tier 1's revenue. *Open:* bigger and rarer (real national tenders run
    for years and much more), or as recommended?
37. **The cure period.** Recommend 90 days after Tier 1 is lost before tender customers leave, the same for all, cleared
    by winning Tier 1 back (§36).
38. **A content network that will not pay.** Recommend it goes around with notice, reached over the player's Tier 1
    PNIs during the dispute (a small routing rule, §36), so the player carries its traffic for nothing and the Tier 1
    PNIs may fill. *Open:* is going around wanted at all, or should every asked network simply pay (no routing change,
    no risk to the Tier 1 PNIs, and less of a decision)?
