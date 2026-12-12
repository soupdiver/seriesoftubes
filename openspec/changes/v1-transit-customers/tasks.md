# Tasks

Every group that adds player-facing text adds it with `scripts/i18n-add.js` in English and all seven translations
(see the `add-strings` skill); `node scripts/i18n-check.js` must report "0 missing, 0 unused, 0 broken" at the end of
each group. New tests go in a new suite `tests/wholesale-1.test.js` (see the `write-tests` skill): seeded, one test
per behaviour, no wording or layout pins.

## 1. The option

- [x] 1.1 Create the branch `wholesale` from `main` in the fork and commit `openspec/` as its first commit; verify
      `git status` is clean and `npm test` is green before any change
- [x] 1.2 Add `wholesale` to `GAME_MODS` with its icon, name and one-line description, and a helper `txOn()`
      (`modeOn('wholesale') && !hyper()`); verify the title screen lists it under the challenge options at 1440 px and
      at 360 px, and with a test that a Wholesale game that picks the Hyperscaler charter has `txOn()` false
- [x] 1.3 Add `S.tx` (`txNew()`) to `newGame()` and its repair to `sanitize()`; verify with a test that a save
      without `tx`, and one with out-of-range values, both load with valid defaults
- [x] 1.4 Add the test "a classic game and an old save are not Wholesale games" and update any existing test that
      lists the game options; verify `npm test` is green and no seeded suite changed its expectations
- [x] 1.5 Add gameplay rule M17 (Wholesale is opt-in and locked; a game without it never has a network as a transit
      customer; a game with it never has a made-up downstream ISP) to `.claude/skills/gameplay-rules/SKILL.md` with
      its `test('M17: …')`; verify `npm test -- tests/gameplay-rules.test.js` passes

## 2. Street price and the wholesale rule

- [x] 2.1 Create `src/game/60-features/42-transit-market.js` with the constants (`TX_CUT`, `TX_BAR`, `TX_VOL`,
      `TX_OPEN`, cool-downs), `street(c)`, `myPrice(c)` and the once-a-day price table; verify with a test that a
      European hub's street price equals the downstream-ISP rate on day 0, that a city with a regional multiplier
      is dearer by that multiple, and that the price follows `mkt()`
- [x] 2.2 Add the action that sets the wholesale rule (`90-actions/54-wholesale.js`), reject values outside the
      list, and classify it in `src/agent/20-commands.js` with `S.tx` documented in `30-docs.js`; verify
      `npm test -- tests/tooling.test.js` passes and a test shows quoted prices fall when the rule deepens

## 3. Peering policy with consequences

- [x] 3.1 Add `txRefuses(id)` (`TX_BAR = [0.001, 0.003, 0.01]`; live transit customers are always refused) and
      apply it in all three branches of `ixSessions()` and in the peering desk; in a Wholesale game let the
      route-server branch run under Selective too; verify with tests that a network under the bar has no session under
      Selective, that an open network above the bar gets a route-server session under Selective, that Closed keeps
      only networks without upstreams, that a PNI with a refused network keeps carrying traffic, and that the same game
      without the option has identical sessions to before
- [x] 3.2 Keep `S.peers` entries when the policy refuses them; verify with a test that Open, then Closed, then Open
      again ends with the sessions it started with
- [x] 3.3 Add the bar to the policy picker and the preview before a stricter policy (sessions ended, possible buyers,
      estimated extra transit cost) with a confirmation; extend the policy action for the bar and the confirmation and
      keep the agent facade's command in step; verify with a test that an unconfirmed change alters nothing, and check
      the picker by hand at 360 px
- [x] 3.4 Verify the route cache with a policy change: run `npm test -- --slow tests/route-cache.slow.test.js` and the
      routing equivalence suite once on a Wholesale game; all green

## 4. Prospects

- [x] 4.1 Add the kind `tcust` to `BIZ_T` and hide it from `slKinds()` and the level-unlock lists outside Wholesale
      games; verify `tests/gameplay-rules.test.js` and the customers suites stay green
- [x] 4.2 Implement eligibility, free reach, the price test, the quality test, city choice and volume; verify with
      tests: a non-peered small network in the player's city qualifies; a peered one, a Tier 1, a content network and
      a paid-peering network never do; a deeper rule only ever adds prospects
- [x] 4.3 Implement the weekly round `txDay()` (hash-ordered, at most `TX_OPEN` open, cool-downs after decline and
      expiry, offers pushed with `mk` set) and call it from the day's post step; make the classic offer cap of 5 count
      only offers that are not `tcust`; verify with tests that two games with the same seed and moves open the same
      prospects on the same days, that nothing appears before customer level 2, and that with `TX_OPEN` prospects open
      other offers still spawn up to 5
- [x] 4.4 Remove the made-up kinds (`isp`, `provedor`) from the offer bag and from any other place that creates one,
      only when `txOn()`; verify with a test that five played years of a Wholesale game hold no offer or customer of
      those kinds while enterprise and hosting offers still arrive, and that classic suites are unchanged
- [x] 4.5 Show a transit prospect in the Deals tab with network, city, Gbps, monthly price and its reason; verify by
      hand at 1440 px and 360 px and through the game server's `panel` read

## 5. Customers

- [x] 5.1 Make signing a prospect create the customer, which ends its exchange sessions through `txRefuses()` while
      keeping its `S.peers` entries; refuse a PNI with a live transit customer in `pniQuote()`; let the sales desk sign
      the kind and let the player take it off the desk; verify with tests: accept creates the customer, removes the
      offer and ends its sessions; a PNI order with the customer is refused; a customer that leaves gets its old session
      back; a checking salesperson signs a serviceable prospect; with the kind off the desk it waits
- [x] 5.2 Add the customer exit in `compute()` (kind `p`, customer label, reaching the network and its cone, tried
      before plain peering and transit, no session counted, no PNI billing) and the same in traceroute; verify with
      tests that traffic to the customer and to a network in its cone leaves on its port, that the transit bill for
      that traffic is zero, that the customer's own traffic raises served traffic, and that a trace names the port
- [x] 5.3 Bill the customer like other IP customers; verify with a test that full service pays Gbps times the signed
      price and a starved POP pays less
- [x] 5.4 Hook the end of a term: leave to peer, leave over price, otherwise the standard renewal at that day's price;
      verify with tests for each of the three outcomes, and that changing the rule mid-term leaves the signed price
- [x] 5.5 In a Wholesale game count live transit customers toward `t1Club()`'s 20 sessions, without changing
      `R.sessions`; verify with a test that 12 sessions and 8 customers meet the requirement and the same game without
      the option does not
- [x] 5.6 Repair on load: drop `tcust` customers and offers whose network is unknown, merged or a player's, or whose
      game is not Wholesale; verify with a save-and-reload test and a damaged-import test
- [x] 5.7 Measure: `npm run perf -- --base-ref origin/main` on the big-network fixture, plus one timing of a
      Wholesale game with at least 30 transit customers; record both tables in the change's notes; anything slower
      gets a reason or a fix

## 6. Seeing the market

- [x] 6.1 Add the Transit tab's lines to the city panel (street price, your price, possible buyers, customers; without
      a POP: street price and possible buyers); verify by hand at 1440 px and 360 px
- [x] 6.2 Build the market window `94-dashboard/57-transit-authority.js` on Lambda Bazaar's pattern (wholesale rule,
      policy and bar, customers with city, Gbps, price and term, cone size and share, dearest cities without a POP
      with "go there") and its entry in the Deals tab; verify in the browser at 1440 px, and at 360 px in portrait
      and landscape as a bottom sheet
- [ ] 6.3 (Build last in this group, after 6.4 and a first playable pass.) Add the price view `96-map/87-price-layer.js` with its control and legend, for the WebGL map and the 2D
      fallback, reading the daily price table; verify both renderers by hand, that the map is unchanged when the view
      is off, and that `npm test -- --slow tests/frame-pacing.slow.test.js` stays green — deferred to a later change (decided 2026-12-12)
- [x] 6.4 Show transit customers in the customer lists and overviews under the network's name, and mark the network's
      own panel as a customer since a date; verify by hand and through the game server's `network` read
- [x] 6.5 Classify the new view actions in the agent facade and add one short section on Wholesale to
      `docs/ARCHITECTURE.md` (the `60-features/` row) and a bullet under `## [Unreleased]` in `CHANGELOG.md`; verify
      `npm test -- tests/tooling.test.js` passes

## 7. Play it

- [x] 7.1 Run the whole fast tier and the slow tier (`npm test`, `npm test -- --slow`); all green — fast 1527/1527; slow 100/102, the 2 failures not from Wholesale (frame-pacing fails the same on upstream main c821e8d8; the dev.js --https test needs openssl, which the test box lacks)
- [ ] 7.2 Play one Wholesale game through the game server to customer level 4, once Open and once Selective, and
      write down in the change's notes: monthly transit revenue against transit cost, how many prospects came, and
      whether any policy was plainly best; adjust the constants once if the market is clearly off — deferred to a later change (decided 2026-12-12)
- [x] 7.3 Hand the game to the user to play in the browser (`npm run dev`) and collect what felt good and what did
      not as input for `v2-transit-market-moves` — played by the user on 2026-12-12; feedback went into group 8 and v2

## 8. One market (decided 2026-12-12, after a played game)

- [x] 8.1 Replace the street price with the transit market (design §3): `txSize()`, `txStreet(c, bw, self)`,
      `txQuote()`, `street(c)` for a 10 Gbps buyer in the daily table; drop `mkt()`; quote each prospect and renewal
      its own price, to the cent; update the reason line, the city panel's labels (say "for a 10G network"), the market
      window's quotes and the policy preview; verify with tests that a 100G network's street price equals the cheapest
      transit the player can buy there, that a 10G network pays more per Gbps than a 400G one, and that a dear region
      is dearer; old saves keep their signed prices
- [ ] 8.2 Play a seeded Wholesale game to three transit customers and write down in the change's notes their monthly
      revenue against the transit bill, before and after the change — deferred to a later change (decided 2026-12-12)
