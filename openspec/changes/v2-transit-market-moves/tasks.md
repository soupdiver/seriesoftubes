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

- [ ] 9.1 State (design §13, §25): `S.tx.pp`, `S.tx.ixw`, `S.tx.dl` in `txNew()`/`txFix()`, `S.ppol 'mine'`, `fee`
      and `q` on PNIs, `j` and `dk` on the player's exchanges, `c~me` in `isIx()`, all repaired in `sanitize()`; verify
      with tests that a milestone 1 save loads with defaults that play as milestone 1, that a damaged save (an unknown
      PNI setting, a negative fee, a harmonisation over its cap, a cut for an exchange that does not exist, `'mine'` in
      a classic save) loads repaired, and that a classic game's seeded run is identical before and after
- [ ] 9.2 Founding next to a public exchange (§15): `foundIxWhy()` behind `txOn()`, the `c~me` id, `myIxAt()`, and every
      read of `S.myIx` by city checked; verify with tests that founding next to Frankfurt's public exchange leaves its
      members, the player's port and sessions there as they were, that a classic game still refuses, and that the
      save round-trips both exchanges
- [ ] 9.3 The card and Only on my exchange (§13, §14): the four rows, `txRefuses(id, x)` with `'mine'` and its reach,
      `rsPol()` and the other `ppol()` readers, the action `txPol {k, v}`; verify with tests that each reach level ends
      exactly the public sessions of networks within it, that members of the player's exchange keep theirs there, that
      leaving the setting brings the sessions back, and that a classic game's card is unchanged; by hand at 1440 px and
      360 px (portrait and landscape)
- [ ] 9.4 The exchange market (§16, §17): the going rate, member bills and `V.ix`, the ledger's `ix`, joins and leaves at
      the networks' slots, `TX_PEERV`, `TX_IXSTAY` and the grace for older saves, the day tick's join loop skipped in a
      Wholesale game; verify with tests that a busier exchange draws a network a quiet one does not, that a network
      meeting every member on the public exchange does not join, that premium raises the bill and members leave after
      their stay, that a full fabric takes nobody, that an older save's members stay their first 90 days, and that a
      classic game's members join as before
- [ ] 9.5 DE-KICKS style (§18); verify with tests that every member's bill is at least the list bill, that a bigger
      member's quote is higher, that add-ons and a harmonisation come on their hashed days and lower moods, that price
      hunters and touchy members leave before loyal ones, and that going back to list ends the extras the next month
- [ ] 9.6 Public exchanges answer (§19): `txIxLoss()`, `S.tx.ixw` easing, `ixMul()` taking the deeper of it and
      `S.ixCut`; verify with tests that losses cut a step and lower the going rate, members' bills and the player's port
      there, that the cut stops at 30% and eases after a quiet year, that a rejoin within a year is no loss, that other
      cities do not move, and that a classic game's price wars are unchanged
- [ ] 9.7 PNI terms and the choice (§20): the four settings, the ledger's `pp`, `txChoose()` taking the best gain,
      `V.pf`; verify with tests for each setting's terms (setup and monthly), "join my exchange" with and without an
      exchange to join, that Tier 1s and paid-policy networks never pay, that a small network turns to the exchange,
      transit or around when the fee is too high, and that overcharging leaves the transit bill the same or higher
- [ ] 9.8 Re-pricing and fights (§20, §22): marking PNIs, `fee` set or `q` and unused PNIs as exits still billed,
      `'fee'` and `'push'` disputes through §9's machinery; verify with tests that a network that finds the fee worth it
      pays, that a small one stops using its PNI after a month, that a lower level withdraws notices and restores PNIs,
      that a Tier 1 gives notice and goes dark, that a big network pushed off the public exchanges with nowhere to go
      gives notice, that small networks never dispute, and that a grudge alone takes nothing down
- [ ] 9.9 The policy answers and PearingDB (§21): `txAutoNo()`, the desk's count, `S.tx.dl`, the listing and its fee,
      Let in (`ovr 'peer'` for every setting), the actions `txPdb` and `txLetIn`; verify with tests that unlisted a
      refused request is declined the same day with a small mood loss, 90 days' quiet and the desk's count, that listed
      the network asks for nothing refused and makes its choice the same decision, that cancelling stops the fee, and
      that letting a network in overrides every setting until taken back
- [ ] 9.10 The preview (§23) for every setting; verify with tests that turning to paid names the PNI income, the
      networks that would stop or give notice and the transit cost of a Tier 1 going dark, that Only on my exchange
      counts the networks that would join at its price, and that settings that end nothing take effect at once
- [ ] 9.11 Show it: the exchange's panel (members, ports, bills, join dates, who finds it too dear, a public exchange's
      cut), the PNI row (fee, unused since), the network panel (its options under the player's terms, Let in),
      Transit Authority (member and PNI income, the declined list, exchange cuts), and peering fees in every money view;
      strings in all eight languages (`scripts/i18n-add.js`, `node scripts/i18n-check.js` clean); CHANGELOG bullets under
      `## [Unreleased]`; verify by hand at 1440 px and 360 px (portrait and landscape) and through the game server's
      `panel`, `network` and `screen` reads
- [ ] 9.12 The agent facade: `txPol`, `txPdb`, `txLetIn` classified in `src/agent/20-commands.js`, the new state in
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

## Workflow follow-up

- Done: `v1-transit-customers` is archived and the superseded requirements are MODIFIED deltas of
  `transit-customers` and `peering-policy` (design.md, Migration Plan).
- Archive this change once the user has played it, milestone 2 included, and the open notes are settled.
- The separate change for the base game's fixed fees and regional multipliers, and the look at prospect pacing,
  follow after play.
- Milestone 2 (charge for peering, and your own exchange as the door) was decided with the user on 2026-12-12 and is
  group 9; its open questions (design.md, 15–27) are settled before 9.1.
