# Design

## Context

See `proposal.md` for the motivation and the specs for the behaviour. Milestone 2 (charging for peering, and the
player's own exchange as the door) has its own section after the Migration Plan. What shapes the approach:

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
- No balance pass on fixed fees or regional multipliers (separate change), no prospect pacing (after play).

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
S.tx.pp = { r, pni, pf, mf, ms, pdb }
  r    reach of 'mine': 0 under the Selective bar (and buys transit), 1 networks the player outranks, 2 everyone
  pni  'free'|'share'|'paid'|'ix'   terms of a PNI a network asks for ('ix': join my exchange)
  pf   paid level, index into TX_PNIF = [2000, 5000, 10000] $ a month, flat
  mf   member price level, index into TX_IXL = [0.6, 1, 1.6] (cheap, market, premium)
  ms   'list'|'dk'   pricing style of the player's exchanges
  pdb  day the PearingDB listing started, 0 = not listed; TX_PDB = $300 a month while listed
```

`txNew()` adds `pp = {r:0, pni:'share', pf:0, mf:1, ms:'list', pdb:0}`, which is milestone 1's behaviour exactly;
`txFix()` clamps the indices and drops unknown values to those defaults; `sanitize()` sets `S.ppol` `'mine'` back to
`'selective'` when the game is not Wholesale. Every reader of `ppol()` is checked: the route servers (`rsPol()`), the
desk's ask rate (`PDESK_ASK`) and the offer rate (`ppol()==='closed'?0.6:1`) treat `'mine'` as `'selective'`.

The card (`pdeskCard()`/`ppolPick()`, also in Transit Authority) keeps its folded one-line head and unfolds into four
rows, each a segmented choice with one line of what it does: public exchanges (with the bar row under Selective and
the reach row under Only on my exchange), PNI requests (with the level row under paid), my exchanges (level and style;
"you run no exchange" with a link to found one when there is none), PearingDB (listed since, the fee, Subscribe or
Cancel). Each row is its own fold on a phone, so the card stays short at 360 px. A classic game's card is unchanged.
One action `txPol {k, v}` sets any of them through the preview (§23); `peerPol` stays for the public-exchange row and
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
