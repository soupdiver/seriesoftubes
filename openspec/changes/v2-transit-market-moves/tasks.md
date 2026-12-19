# Tasks

Before starting: the open questions in `design.md` are settled (2026-12-12, see there). v1 is archived, and the
requirements this change supersedes are MODIFIED deltas of `transit-customers` and `peering-policy` (design.md,
Migration Plan).

Every group that adds player-facing text adds it with `scripts/i18n-add.js` in English and all seven translations
(see `add-strings`); `node scripts/i18n-check.js` must report "0 missing, 0 unused, 0 broken" at the end of each such
group. Tests go in a new suite `tests/wholesale-2.test.js` (see `write-tests`): seeded Wholesale games, one test per
behaviour, no wording or layout pins. Every new path asks `txOn()` first; no file under `60-features/8*-fed*`,
`89-fedplay-*` or `relay/` changes.

## 1. State and the ledger

- [x] 1.1 Extend `txNew()` and `txFix()` with `m`, `war`, `ask` and `ovr` (design §2); verify with tests that a v1
      save without them loads with empty defaults, that a damaged save (mood 500, a grudge for an unknown network, a
      cut for a seller that does not sell in that city, eight requests) loads repaired, and that `npm test` is green
      with no seeded suite changed
- [x] 1.2 Create `60-features/45-net-ledger.js` with `TX_PERS`, `txPers()`, `txGrow()`, the size over time,
      `thrIn()`/`thrOut()` and the mood helpers (event table, fade, clamp, sparse write and drop); verify with tests
      that a network's personality is the same on two days of one game and that the weights per type hold over all
      networks within a few points
- [x] 1.3 Add `txSeller()` and the cut-aware `txStreet()` to `42-transit-market.js` (no cut runs yet, so the street
      price is v1's), and `txLedger(n)` (design §1); verify with tests that two networks of one size in one city on a
      dear and a cheap seller differ in `pay` and gain, that `peer` grows with `R.demTo`, and that NET objects, `NSH`
      and `CONE` are unchanged after a year of ledgers
- [x] 1.4 Add the "how they see you" block to the network panel (`93-ui/41-networks-tab.js`): personality word and
      hint, mood, grudge with reason and date, pays per Gbps and to whom, the price or peering that would win it;
      verify by hand at 1440 px and 360 px and through the game server's `network` read, and that a classic game shows
      none of it
- [x] 1.5 Add the four new files' row to `docs/ARCHITECTURE.md` (the `60-features/` market files) and document the new
      `S.tx` fields in `src/agent/30-docs.js`; verify `npm test -- tests/tooling.test.js` passes

## 2. The monthly driver

- [x] 2.1 Implement `txLedgerDay(d)` from `txDay()`: the slot per network, candidates built once at load, mood fade,
      grudge ends, the customer's service month (design §4, §5 steps 1 and 4); verify with tests that over 30 days
      every candidate decides exactly once, that no day has more than twice the average, and that a classic game's
      seeded run is identical before and after (no `Math.random` draw added)
- [x] 2.2 Grudges: start, effect on asking and buying, end (design §4); verify with a test that a network in a grudge
      neither asks nor becomes a prospect and decides normally again after `gu`
- [x] 2.3 Measure: `npm run perf -- --base-ref origin/main` on the big-network fixture, plus a timing of a Wholesale
      game with 30 transit customers over two simulated years; record both in the change's notes; anything slower
      gets a reason or a fix

## 3. Requests

- [x] 3.1 Create `60-features/46-net-asks.js`: peering when it fits (auto session when the policy admits it, counted
      in the desk's tally; otherwise a `peer` request), PNI when traffic passes `minPni`, caps, expiry, `na` (design §5
      step 5, §6); verify with tests that under Open a fitting network gets a session the same day with no request,
      that under Selective a network under the bar files a request, that a Tier 1 never asks at an exchange, that at
      most `TX_ASK` wait, and that an expired request lowers mood and silences the network for 90 days
- [x] 3.2 Make transit prospects come from the ledger: `txRound()` keeps its housekeeping and loses its selection,
      the driver opens v1 offers under `TX_OPEN`, and the reason line names the seller, its price and the saving;
      verify with tests that at the street price a network on a dear seller becomes a prospect and one on a cheap
      seller does not, that a grudge blocks it, and that v1's eligibility tests still pass
- [x] 3.3 Add the action `txAsk {id, yes}` in `90-actions/54-wholesale.js` (peering yes: session or exception; PNI yes:
      `pniQuote`/`pniPlace` as a hand order, `why` keeps it open; no: mood and `na`), classify it in
      `src/agent/20-commands.js`; verify with tests for each answer, including a PNI request with no free port, and
      `npm test -- tests/tooling.test.js`
- [x] 3.4 Show requests in the Deals tab and in Transit Authority (network, city, what, why, Accept, Decline) and the
      open request in the network panel; add the CHANGELOG bullet under `## [Unreleased]` for networks that act on
      their own; verify by hand at 1440 px and 360 px (portrait and landscape) and through the game server's `panel`
      read

## 4. Sellers fight back

- [x] 4.1 Create `60-features/47-price-cuts.js`: `txLoss()` from `txAnswer(o, true)`, steps, the largest cut, holding
      and easing (design §8); fold cuts into the daily price table; verify with tests that two losses to one seller in
      one city within a year cut its price there one step and lower that city's street price and quotes, that no
      other city moves, that the cut stops at 30%, that it eases a step after a quiet year, and that the player's
      `transitMo()` and `fedCeil()` there are unchanged
- [x] 4.2 Log lines for a new or deeper cut and for easing; a line in the city panel's Transit tab (who, how much,
      since); a "price cuts" section in Transit Authority with "go there"; verify by hand at 1440 px and 360 px

## 5. Renewal and haggles

- [x] 5.1 Change `clFair()`'s `tcust` branch to `txRenewPrice()` (signed price, or today's quote when higher; a hike
      over 15% lowers mood) (design §7); verify with tests that a quiet renewal after a deeper undercut keeps the signed
      price, that a renewal after a shallower one renews higher and lowers mood, and that a v1 customer keeps its
      signed rate after loading
- [x] 5.2 Add `txHaggle(b)` in `clDay()` for `tcust` (the alternative, the player's own quote, `thrOut`, the
      personality's habit, `CL_HAG_MAX`); answers through `renewMatch`/`renewMeet`/`renewLet` with mood; verify with
      tests that a price hunter facing a rival cut asks for the alternative, that one facing a deeper player undercut
      asks for the player's price, that a loyal one mostly does not, and that matching renews at the ask
- [x] 5.3 Extend `txRenew()` with the departures in order (peer, service under the personality's floor, cheaper
      seller, a touchy network's hike grudge), each naming its reason; verify with tests for each departure, and that a
      cheaper seller mid-term changes nothing until the term ends

## 6. Disputes and exceptions

- [x] 6.1 Create `60-features/48-peering-disputes.js` with `txCond()`, `txMiss()`, `txMyMix()` and `txPair()` copied
      from Multimode's shapes (design §9, §10); verify with a test that `txPair()` gives the ratio `fedPair()` would
      give for the same traffic and mixes, without loading any Multimode state
- [x] 6.2 Drift: notice, withdrawal at the next decision, start, end (design §9); `txDark()` in `txRefuses()`,
      `peerOk()` (reason), the PNI exits in `compute()` and `pniMo()`; verify with tests that a big selective network
      receiving far more than it sends gives notice, that a small swing or an open network does nothing, that fixing
      the ratio withdraws the notice, that after notice its sessions end and its PNI carries nothing and bills 0, and
      that both come back after the dispute
- [x] 6.3 The player's depeer `txDepeer {net}` with its preview, and exceptions `txExcept {net, clear}`, in
      `90-actions/54-wholesale.js`, classified in the agent facade; the order in `txRefuses()` (customer, dark,
      exception, policy); verify with tests that depeering a price hunter whose gain wins makes it a prospect the same
      day, that depeering a touchy one starts a grudge, that no depeer is offered for a Tier 1 or content network, and
      that taking an exception back restores the policy; `npm test -- tests/tooling.test.js`
- [x] 6.4 Notices, disputes, grudges and exceptions in Transit Authority (each with its date and an undo for
      exceptions), the depeered mark on a PNI row, the depeer button and preview in the network panel, log lines;
      verify by hand at 1440 px and 360 px and through the game server's `panel` and `network` reads

## 7. Play it

- [x] 7.1 Run the whole fast tier and the slow tier (`npm test`, `npm test -- --slow`), including the route-cache and
      routing-equivalence suites once on a Wholesale game with a dispute running; all green
- [x] 7.2 Measure again on the big-network fixture and the Wholesale game of 2.3 and record both tables in the
      change's notes and the summary
- [ ] 7.3 Play one seeded Wholesale game through the game server for five years, once Open and once Selective, and
      write down in the change's notes: prospects, requests, haggles, departures by reason, price cuts by city, and
      disputes per year, and transit revenue against the transit bill; adjust the constants once if the market is
      clearly off
- [ ] 7.4 Hand the game to the user to play in the browser (`npm run dev`) and collect what felt good and what did
      not

## 8. PNI cost sharing

- [x] 8.1 Share the cost of a PNI ordered from a request (design §6, §2): `txAskSh()` from `tierLabel()` and the
      network's type, the player's part charged in `txAskAnswer()`, `sh` set on the new `S.pni` entry, `pniMo()`
      multiplied by `1 − sh` behind `txOn()`, `sh` repaired in `sanitize()`; verify with tests in
      `tests/market-2.test.js` that a shared PNI costs the player half (setup and monthly), nothing when the player
      outranks the network, that a hand-ordered PNI stays full, and that a save keeps the share and repairs a damaged
      one
- [x] 8.2 Show it: the request card's price is the player's part with a line naming the network's half or all
      (`txAskBody()`), a shared PNI's row in the city panel says the share, the interns' monthly figure reads the
      player's part; strings in all eight languages; verify at 360 px through the tests' phone width
- [x] 8.3 Document `sh` in `src/agent/30-docs.js` and the share in the `txAsk` doc in `src/agent/20-commands.js`
      (`npm test -- tests/tooling.test.js`); extend the CHANGELOG bullet for requests

## 9. Milestone 2: charge for peering, and your own exchange as the door

Design §13–§26 and the specs `paid-peering`, `own-exchange-market` and milestone 2's parts of `peering-policy`,
`network-requests` and `network-ledger`. Before starting, the user settles the milestone's open questions (design.md,
"Milestone 2: open", 15–27); the text already follows each recommendation. Tests go in one new suite,
`tests/wholesale-9.test.js` (seeded Wholesale games, one test per behaviour); `tests/gameplay-rules.test.js` runs
before any balance constant changes. Every new path asks `txOn()` first and draws no `Math.random`; no Multimode file
changes.

- [x] 9.1 State (design §13, §25): `S.tx.pp`, `S.tx.ixw`, `S.tx.dl` in `txNew()`/`txFix()`, `S.ppol 'mine'`, `fee`
      and `q` on PNIs, `j` and `dk` on the player's exchanges, `c~me` in `isIx()`, all repaired in `sanitize()`; verify
      with tests that a milestone 1 save loads with defaults that play as milestone 1, that a damaged save (an unknown
      PNI setting, a negative fee, a harmonisation over its cap, a cut for an exchange that does not exist, `'mine'` in
      a classic save) loads repaired, and that a classic game's seeded run is identical before and after
- [x] 9.2 Founding next to a public exchange (§15): `foundIxWhy()` behind `txOn()`, the `c~me` id, `myIxAt()`, and every
      read of `S.myIx` by city checked; verify with tests that founding next to Frankfurt's public exchange leaves its
      members, the player's port and sessions there as they were, that a classic game still refuses, and that the
      save round-trips both exchanges
- [x] 9.3 The card and Only on my exchange (§13, §14): the four rows, `txRefuses(id, x)` with `'mine'` and its reach,
      `rsPol()` and the other `ppol()` readers, the action `txPol {k, v}`; verify with tests that each reach level ends
      exactly the public sessions of networks within it, that members of the player's exchange keep theirs there, that
      leaving the setting brings the sessions back, and that a classic game's card is unchanged; by hand at 1440 px and
      360 px (portrait and landscape)
- [x] 9.4 The exchange market (§16, §17): the going rate, member bills and `V.ix`, the ledger's `ix`, joins and leaves at
      the networks' slots, `TX_PEERV`, `TX_IXSTAY` and the grace for older saves, the day tick's join loop skipped in a
      Wholesale game; verify with tests that a busier exchange draws a network a quiet one does not, that a network
      meeting every member on the public exchange does not join, that premium raises the bill and members leave after
      their stay, that a full fabric takes nobody, that an older save's members stay their first 90 days, and that a
      classic game's members join as before
- [x] 9.5 DE-KICKS style (§18); verify with tests that every member's bill is at least the list bill, that a bigger
      member's quote is higher, that add-ons and a harmonisation come on their hashed days and lower moods, that price
      hunters and touchy members leave before loyal ones, and that going back to list ends the extras the next month
- [x] 9.6 Public exchanges answer (§19): `txIxLoss()`, `S.tx.ixw` easing, `ixMul()` taking the deeper of it and
      `S.ixCut`; verify with tests that losses cut a step and lower the going rate, members' bills and the player's port
      there, that the cut stops at 30% and eases after a quiet year, that a rejoin within a year is no loss, that other
      cities do not move, and that a classic game's price wars are unchanged
- [x] 9.7 PNI terms and the choice (§20): the four settings, the ledger's `pp`, `txChoose()` taking the best gain,
      `V.pf`; verify with tests for each setting's terms (setup and monthly), "join my exchange" with and without an
      exchange to join, that Tier 1s and paid-policy networks never pay, that a small network turns to the exchange,
      transit or around when the fee is too high, and that overcharging leaves the transit bill the same or higher
- [x] 9.8 Re-pricing and fights (§20, §22): marking PNIs, `fee` set or `q` and unused PNIs as exits still billed,
      `'fee'` and `'push'` disputes through §9's machinery; verify with tests that a network that finds the fee worth it
      pays, that a small one stops using its PNI after a month, that a lower level withdraws notices and restores PNIs,
      that a Tier 1 gives notice and goes dark, that a big network pushed off the public exchanges with nowhere to go
      gives notice, that small networks never dispute, and that a grudge alone takes nothing down
- [x] 9.9 The policy answers and PearingDB (§21): `txAutoNo()`, the desk's count, `S.tx.dl`, the listing and its fee,
      Let in (`ovr 'peer'` for every setting), the actions `txPdb` and `txLetIn`; verify with tests that unlisted a
      refused request is declined the same day with a small mood loss, 90 days' quiet and the desk's count, that listed
      the network asks for nothing refused and makes its choice the same decision, that cancelling stops the fee, and
      that letting a network in overrides every setting until taken back
- [x] 9.10 The preview (§23) for every setting; verify with tests that turning to paid names the PNI income, the
      networks that would stop or give notice and the transit cost of a Tier 1 going dark, that Only on my exchange
      counts the networks that would join at its price, and that settings that end nothing take effect at once
- [x] 9.11 Show it: the exchange's panel (members, ports, bills, join dates, who finds it too dear, a public exchange's
      cut), the PNI row (fee, unused since), the network panel (its options under the player's terms, Let in),
      Transit Authority (member and PNI income, the declined list, exchange cuts), and peering fees in every money view;
      strings in all eight languages (`scripts/i18n-add.js`, `node scripts/i18n-check.js` clean); CHANGELOG bullets under
      `## [Unreleased]`; verify by hand at 1440 px and 360 px (portrait and landscape) and through the game server's
      `panel`, `network` and `screen` reads
- [x] 9.12 The agent facade: `txPol`, `txPdb`, `txLetIn` classified in `src/agent/20-commands.js`, the new state in
      `30-docs.js`; the two new files in `docs/ARCHITECTURE.md`; verify `npm test -- tests/tooling.test.js`
- [ ] 9.13 Measure: `npm run perf -- --base-ref origin/main` on the big-network fixture, and the Wholesale game of 2.3
      with three exchanges of the player's and the paid setting against this change's milestone 1; record both tables
      in the notes and the summary; anything slower gets a reason or a fix
- [ ] 9.14 Judge it by simulation (§24): `scripts/play-smart.js --restrict-at`, 15 years on the Global backbone and
      Cable broker charters, a player that stays open and one that turns at year 6; write into `compare.md` what member
      fees and PNI income do to the money mix and the late game (income by source, transit bill, members and PNIs over
      time, disputes, cash at years 5, 10 and 15); adjust `TX_PEERV`, `TX_IXL` or `TX_PNIF` once if the market is clearly
      off, and record why
- [ ] 9.15 Run the whole fast tier and the slow tier (`npm test`, `npm test -- --slow`), all green, and hand the turn to
      the user to play in the browser (`npm run dev`)

### Milestone 2, part two: steer, don't wall

Design §27–§30, §33–§36 and the specs `transit-policy`, `tier1-status`, `held-thresholds` and `peering-disputes`
(the money-first ratio rule, and the ratio from the other side). Decided with the user on 2026-12-15; the details
follow design.md's recommendations 28–38; the designer settled 28, 29 and 31 on 2026-12-16 (§36 follows from 31), and
36 and 38 are still open without blocking 9.16. Tests in `tests/wholesale-9.test.js` unless a task names another
suite; every new path in 9.16–9.20 and 9.26–9.31 asks `txOn()` first, except the club's hold (every game, as
c7c7a35a). 9.26–9.31 (only a Tier 1 can do this) are built before 9.23–9.25, which measure, simulate and hand over
part two with them included.

- [x] 9.16 State (§27–§30, §35): `S.tx.pp.tr`, `S.tx.tw`, `S.tx.t1`, `S.tx.rg`, `sx`/`sd` on `S.tx.m` entries, `tp` on
      transit ports, the `club` and `t2` keys of `S.peerHeld`, in `txNew()`/`txFix()` and `sanitize()`; verify with
      tests that a save from before loads with Keep transit, nothing waiting and `t1` at 0 (and at 30 when it has won),
      that a damaged save (an unknown transit setting, a wait for a city with no POP, negative days held, a negative
      settlement, `tp` on a port that is gone) loads repaired, and that a classic game's seeded run of a year is
      identical before and after
- [x] 9.17 The transit row and the intern's steps (§27): the row and its preview, `tpDay()` in the transit order (who
      may step, the step, the watch, the put-back, the wait doubling to a year, the last transit kept while
      `R.reachNT` needs it, buying back within budget and floor), back to Keep; verify with tests that Go transit-free
      steps at most two cities a week and each through backup first, that a city on one link or two links in one
      trench never steps, that a neighbour falling under 97% two days in its watch puts the step back and the second
      failure waits twice as long, that a city under 90% for three days gets transit back, that the cash floor stops a
      buy-back with a shift log line naming the city, that nothing moves without an intern, and that Keep restores the
      ports the policy moved and leaves a hand-set backup port; by hand at 1440 px and 360 px (portrait and landscape)
- [x] 9.18 Tier 1 held (§28): `t1Today()`, `t1Day()`, `txTShare()`, the cities left, `isTier1()` and `t1Why()` behind
      `txOn()`, the broker's path in `checkGoals()`, the Tier 1 card's rows; verify with tests that cancelling every
      transit port at once with 79% served does not win, that 30 days at 1% over backup ports and 99% served win on
      the thirtieth day, that five days at 93% after a cut keep the label and report the grace left, that a Tier 1 PNI
      dark for 20 days drops the label on the fifteenth day and keeps `S.won`, that two missed days on the way only
      pause the count, that the reason names the cities, share and traffic left, that a won save from before keeps the
      label, and that a classic game is Tier 1 at once as before
- [ ] 9.19 The softer ratio rule (§29): `txMyMix()` net of the player's own eyeballs (`TX_ONNET`), settlements (`sx`,
      priced at each decision, the cost line in `compute()`), the notice past `TX_DRIFT_HARD` or on refusal, the
      action `txSettle {net, no}`, tolerances per network and `TX_RATIO_GAP`; update milestone 1's drift tests in
      `tests/market-5.test.js` to the new order (settlement, then notice) rather than deleting them; verify with tests
      that a network whose broadband users take as much as its content customers send is charged nothing, that a
      content-only network is, that a settlement is charged every month with sessions and PNIs up, that it ends when
      the ratio is back within the limit, that 6:1 or a refusal gives notice and paying again withdraws it, that no two
      ratio steps start within seven days when every restrictive Tier 1 crosses in one month, and that volume notices
      are unchanged
- [ ] 9.20 Thresholds with grace (§30): `peerBar()` in the ledger's PNI ask and in `txPeerFits()`, the club's and Tier
      2's keys in `peerHeldDay()`, `t1Club()` reading the held counts, `txMyRank()` for `txAskSh()` and the reach;
      verify with tests in `tests/peering-2.test.js` that a club member at 1.4 Tbps served after an outage may still
      order a bigger Tier 1 PNI, that one at 1.2 Tbps may not, that a network never in the club at 1.4 Tbps is
      refused, and in `tests/wholesale-9.test.js` that a network once over its PNI minimum still asks at 95% of it, and
      that under Only on my exchange for the networks the player outranks a day at 14 sessions ends no public session
- [ ] 9.21 Show it: the transit row (choices, one line each, the intern link when none is hired), the city panel's
      "needs a second link first", the intern's step and put-back lines, the Tier 1 card's hold and transit rows and
      `t1Why()`'s new lines, settlements on PNI rows, in the network panel, in Transit Authority's disputes section and
      in every money view; strings in all eight languages (`scripts/i18n-add.js`, `node scripts/i18n-check.js` clean);
      CHANGELOG bullets under `## [Unreleased]` (one for the transit setting, one for Tier 1 held, one for the ratio
      rule); verify by hand at 1440 px and 360 px (portrait and landscape) and through the game server's `panel`,
      `network`, `status` and `screen` reads
- [ ] 9.22 The agent facade: `txSettle` classified in `src/agent/20-commands.js`, `tier1` in `status`
      (`src/agent/40-read.js`), the new state in `30-docs.js`, `49-transit-policy.js` in `docs/ARCHITECTURE.md`;
      verify `npm test -- tests/tooling.test.js`
- [ ] 9.23 Measure: `npm run perf -- --base-ref origin/main` on the big-network fixture, and the Wholesale game of 2.3
      with Go transit-free running, a held Tier 1 at Ratio 2:1 and one content network going around, against 9.13's
      build; record both tables in the notes and the summary; anything
      slower gets a reason or a fix
- [ ] 9.24 Judge 1–4 by simulation (§33): `scripts/play-smart.js --aim t1 --t1-by policy`, the five v2 games of
      `simulate-15y-t1.md` for 15 years; write `simulate-15y-t1-policy.md` against that file's tables (tier by year,
      first Tier 1 and days held, transit's share and cities, steps and put-backs, settlements, notices and disputes
      and how far apart, cash at years 5, 10 and 15, player actions a year, bankruptcies); it must show Tier 1 reached
      and held in the Global games without bankruptcy, settlements before any ratio notice, notices spread out, and
      late-game actions well under the old 340–590 a year; with §36 (§33's last paragraph) the scripted player accepts
      every tender it can serve and the Global games set Ratio 2:1 once Tier 1 is held, and the report adds tenders
      offered, signed and lost (with their cure periods) and their revenue a year, settlements received by network and
      year, and the networks that went around with what then crossed the Tier 1 PNIs and any service lost there; it
      must show tenders and settlements together at a few percent of revenue and no Tier 1 lost to a network going
      around; adjust `TP_N`, `T1_TX`, `T1_GRACE`, `TX_SETTLE`, `TX_ONNET`, `T1B_RATE`, `T1B_MAX` or `TX_AROUND` once if
      clearly off, and record why
- [ ] 9.25 Run the whole fast tier and the slow tier (`npm test`, `npm test -- --slow`), all green, and hand part two
      (9.26–9.31 included) to the user to play in the browser (`npm run dev`)

#### Only a Tier 1 can do this (design §36)

- [x] 9.26 State (§36): `S.tx.pp.rr`, `S.tx.ro`, `S.tx.tb`, `S.tx.t1.l`, `rs`/`rd` on `S.tx.m` entries and `'rcv'` among
      the grudge reasons, in `txNew()`/`txFix()` and `sanitize()`; `bizKindOn()` keeping `tender` to Wholesale games;
      verify with tests that a save from before loads with Ratio None, no tender day and nothing lost, that a damaged
      save (a ratio index out of range, a negative settlement received, one on a Tier 1 or a paid-policy network, a lost
      day in the future, a tender customer or offer in a classic save, a tender offer while Tier 1 is not held) loads
      repaired, and that a classic game's seeded run of a year is identical before and after
- [x] 9.27 Tenders (§36.1): `BIZ_T.tender` with pun names checked by N2's blocklist, `REQS.tier1` (`only`, `ip`)
      reading `t1Holds()`, `t1bDay()` (the first 7–30 days after Tier 1 is first held, then every 45–90 days by hash,
      one open, at most `T1B_MAX` signed, the size the city has room for, the second requirement by hash, the trading
      cities for banks and exchanges), kept out of `spawnOffer()`, the sales desk and its automation and specialist
      spots; the cure (`S.tx.t1.l`, one notice naming every tender customer and the date, the amber requirement row,
      won back clears it, leaving at `T1B_CURE` with a log line), the open offer withdrawn when the label goes; verify
      with tests that a game holding Tier 1 for a month gets a tender within 30 days with the requirement met, that a
      network meeting the conditions for 20 days gets none, that a classic game at Tier 1 never gets one, that seven
      held years never bring a seventh signed tender, that the same seed gives the same tenders on the same days, that
      losing the label withdraws an open offer and gives one notice, that the customers pay through the cure and stay
      when Tier 1 is back on day 60, and that they leave on day 90 without it and other customers stay; run
      `npm test -- tests/gameplay-rules.test.js` before and after
- [ ] 9.28 The ratio from the other side (§36.2): the Ratio row through `txPol {k: 'rr', v}` and its preview,
      `asked()`, the turned pair net of the player's caches, `rs` at the network's decision with `TX_SETTLE`, the
      player's quote and its tolerance, `S.tx.ro` and the seven-day gap, `V.rs` in `compute()`, the pay-or-go-around
      test with `TX_AROUND` and `thrIn`, `'rcv'` notices and withdrawal through §9's machinery, `txDark()` for `'rcv'`,
      the going-around set read by the Tier 1 PNIs' exits and the route cache's key, the end of settlements at None,
      at an exception, back within the ratio and after Tier 1 is lost; verify with tests that an eyeball-heavy held
      Tier 1 at 2:1 is paid every month by a big content network at 5:1 with its sessions and PNIs up, that a Tier 1, a
      network under 1%, a paid-policy network, a transit customer, a let-in network and one paying a PNI fee are never
      asked, that a cache's traffic does not count, that no two asks start within seven days, that a network in a
      grudge gives notice and goes dark after it, that its traffic then crosses the Tier 1 PNIs and reach without
      transit stays over 99.9%, that setting None during the notice withdraws it, that None ends every settlement the
      same day, that losing Tier 1 ends each at the network's next decision, that a player that does not hold Tier 1
      asks nobody, and that §29's settlements the player pays are unchanged
- [ ] 9.29 Show it: the Ratio row (three choices, one line each, its own fold on a phone, greyed with "only while you
      hold Tier 1" when not held) and its preview; tenders in Deals with the Tier 1 requirement row (✓, amber with the
      date during the cure); the loss notice and leaving lines; settlements received in the network panel, on PNI rows,
      in Transit Authority (a "Settlements received" list beside the paid ones, the networks gone around and until
      when) and in every money view as their own revenue line; the log lines (started, re-priced by more than 10%,
      ended, notice, gone around); strings in all eight languages (`scripts/i18n-add.js`, `node scripts/i18n-check.js`
      clean); CHANGELOG bullets under `## [Unreleased]` (one for tenders, one for the ratio a Tier 1 sets; first
      sentence standing on its own); verify by hand at 1440 px and 360 px (portrait and landscape) in two languages,
      and through the game server's `panel`, `network`, `status` and `screen` reads
- [ ] 9.30 The agent facade: `rr` among `txPol`'s keys in `src/agent/20-commands.js` (no new action: tenders are
      accepted with `accept`), `tier1.tenders` (signed, open offer, cure ends) and `settlementsIn` in `status`
      (`src/agent/40-read.js`), the settlement received on the `network` read, the new state and the `tender` kind in
      `30-docs.js`; verify `npm test -- tests/tooling.test.js`
- [x] 9.31 Gameplay rule M18 in `.claude/skills/gameplay-rules/SKILL.md` ("A Tier 1 tender is offered only in a
      Wholesale game while the player holds Tier 1, carries the Tier 1 requirement, and its customer leaves only after
      the cure period once Tier 1 is lost"), enforced in `tests/gameplay-rules.test.js` on a seeded Wholesale game;
      verify `npm test -- tests/gameplay-rules.test.js`

## 10. Fixes from agent playtests (every game)

Design §31 and §32, the spec `single-points-of-failure`. Each was checked in the code on 2026-12-15 (notes.md); the
`addCh` dry run is not a bug and has no task. These apply to every game, so each gets its own CHANGELOG bullet under
`## [Unreleased]`, its strings in all eight languages, and a test in the topic suite it belongs to; a classic game's
seeded run changes only by 10.4.

- [x] 10.1 The bulk PNI order keeps the cash floor (§31.1): most traffic first, "order what keeps the floor" by default
      with the count left out, "order all" beside it, `pniAll`'s `all` argument and its dry run; verify with tests in
      `tests/peering-2.test.js` that a batch that would take $100k to $6.6k stops above the $50k floor with the
      biggest PNIs ordered, that "order all" orders everything, that the floor applies with no intern hired, and in
      `tests/tooling.test.js` that `pniAll` without `all` keeps the floor
- [x] 10.2 A refused port names its POP (§31.2): `actions.your_router_can_t_take_a` gains `{city}` at every caller and
      in every language; verify with a test in `tests/peering-2.test.js` that a bulk PNI batch over two POPs whose one
      router is too small names that city in its refusal, and `node scripts/i18n-check.js` clean
- [x] 10.3 `advance` stops when a POP is cut off (§31.3): the component check in `src/agent/70-time.js`, `stoppedBecause`
      with the cities and the incident; verify with a test in `tests/tooling.test.js` that a seeded game with a POP on
      one link, its cut forced, stops on the day of the cut naming the POP, and that a cut with a second path left does
      not stop it; document the reason in the `advance` doc
- [x] 10.4 The intern's router budget fits the next router (§31.4): Auto as the unset budget (`opsCap()`), its amount
      in the NOC panel; verify with tests in `tests/intern-2.test.js` that a level-7 network whose busiest POP needs a
      3.2T router gets it within the month with a default intern and cash over the floor, that a budget the player set
      to $250k still holds it back, and that the floor still stops it
- [x] 10.5 Single points of failure shown (§32): `spofOf()` per routing graph (trench-aware), the city panel's line with
      its buttons, the link panel's line, the one-time log notice for POPs with business customers, the hot spots
      list and the agent's `hot_spots` `singleLinks`; verify with tests that a POP whose only link is Frankfurt–Amsterdam
      shows its business customers and revenue, that two links in one trench still warn, that a diverse second link
      clears it, that a second customer signing logs nothing new, and that a classic game's seeded run is identical; by
      hand at 1440 px and 360 px (portrait and landscape) in two languages
- [x] 10.6 Depeerings at exchanges in the desk's weekly line (§31.6): `S.pdesk.sn`, `pdeskLine()`, one toast a week;
      verify with a test in `tests/peering-2.test.js` that snubs at several exchanges in one week give one line naming
      each network once with its exchanges and day, at most one toast, and that a save with a damaged `sn` loads
      repaired
- [x] 10.7 Measure the fixes on the big-network fixture against `main` (`npm run perf -- --base-ref origin/main`,
      `spofOf()` included) and record the table in the notes; run `npm test`, all green

## Workflow follow-up

- Done: `v1-transit-customers` is archived and the superseded requirements are MODIFIED deltas of
  `transit-customers` and `peering-policy` (design.md, Migration Plan).
- Archive this change once the user has played it, milestone 2 included, and the open notes are settled.
- The separate change for the base game's fixed fees and regional multipliers follows after play. Prospect pacing is
  parked with the user's reasoning (proposal.md): it matters mostly in home-broadband games, whose balance is a
  base-game item for a later change.
- Milestone 2, part two (steer, don't wall, and the playtest fixes) was decided with the user on 2026-12-15: 9.16–9.25
  and group 10. The designer settled design.md's questions 28, 29 and 31 on 2026-12-16, which added 9.26–9.31 (§36);
  questions 36 (what a tender is worth) and 38 (whether a content network may go around) are open for the designer.
- Milestone 2 (charge for peering, and your own exchange as the door) was decided with the user on 2026-12-12 and is
  group 9; its open questions (design.md, 15–27) are settled before 9.1.
