# Proposal (DRAFT for discussion)

> Status: draft, 2026-12-12. Nothing here is decided. Numbers are starting points for a seeded headless sweep, not
> balance. Sources for every real-world number are in [`research.md`](research.md).

## Why

Home broadband is the first thing every player builds and still the most passive: press "Launch broadband" once, and
homes arrive on their own and pay $150 per Gbps a month for ever, as long as the backbone carries them. Nothing in
the access network (the lines into the homes) costs money after launch, nothing ages, and the only lever is an $8k
ad that doubles growth. Real ISPs live and die on exactly the part the game skips: what it costs to win a home, to
keep it, to repair its line, and to rebuild the line every decade because the neighbours sell faster speeds. This
change makes that part a small set of decisions, recognisable to anyone who has run an access network, without
turning the city panel into a spreadsheet.

## What Changes

Proposed as an opt-in game mode first (a new entry in `GAME_MODS`, working name **Last Mile**, like Real optics), so
classic games, old saves, scenarios, puzzles, the weekly challenge and Multimode do not move at all. Once tuned it
could become part of On-call for new games (open question 1).

- **Homes, shown as homes.** A POP's broadband keeps its demand in Gbps (`p.bb.d`, routing untouched) and shows it as
  homes: one Gbps of busy-hour traffic is about 250 homes at the start (≈4 Mbps per home at the evening peak), fewer
  homes per Gbps as eras make every home watch more. Pure display; nothing is stored in homes.
- **Homes passed vs connected.** Launching broadband passes the first district (about a third of the city's homes)
  and connects the first few per cent, as today. Customers grow only inside the footprint you have built. "Pass
  another district" builds more street fibre (capex per home passed, a build time of weeks, crews as for links).
- **Winning a home costs money.** Every new home pays a **connect cost** (the install visit and the box on the wall);
  homes that come by word of mouth pay only that. The ad campaign becomes a **sales push**: while on, it wins a steady
  share of the passed-but-not-connected homes every day, each at the connect cost plus a **marketing cost** (door
  knockers, comparison sites, the free first three months).
- **Homes leave.** A small base **churn** every month (people move, a rival's teaser deal), more when service is bad
  (today's rule for served below 90% stays) and more when your access technology is behind the market. A home that
  leaves has to be won again at full price: keeping a customer is cheaper than winning one.
- **Upkeep.** A monthly **care and repairs** cost per connected home (call centre, truck rolls, the dug-up drop
  cable) and a small **plant** cost per home passed (cabinet power, pole rent, duct). Copper costs more to keep than
  fibre.
- **The access network ages.** Each broadband POP has an **access generation** (copper DSL, VDSL/cable, gigabit
  GPON/DOCSIS 3.1, multi-gig XGS-PON/DOCSIS 4.0, 50G-PON) and the day it was installed. The market's speed moves up
  every year; when what you sell falls behind what the rivals sell, growth slows and churn rises. **Upgrade access**
  is a one-time cost per home passed: a new plant (copper to fibre) is dear, a new optic on the same fibre is cheap.
  New generations unlock by level, like routers; a POP launched late starts on the current generation.
- **Seeing it.** The city panel's Home broadband section gets one compact block: homes connected / passed (bar),
  the generation chip with its age and the market's speed, the sales-push toggle, "Pass another district" and
  "Upgrade access" buttons with their price. The month's money splits eyeballs into revenue and access costs
  (connect, marketing, care, plant). Built for 360 px first: the same block in the phone bottom sheet.
- **Rebalance (only in the mode):** `EYE_RATE` becomes a gross price, about 175 instead of 150, so that a mature,
  well-kept city nets about what it nets today; `bbCost` becomes "first district + head end"; the $8k ad is replaced
  by the sales push. `POP_COST`/`POP_MO` stay (they are the core site, not the access network).

Not in this change: per-home pricing tiers the player sets; a cable vs fibre branch at the gigabit step (open
question 6); wholesale access (renting someone else's lines, as the Australian cities already do through
`AU_WHOLESALE`); subsidies for rural districts (the Pie fund already covers rural builds).

### The formula (sketch)

Per broadband POP `c`, once a day, in Gbps of busy-hour demand (`E` = `EYE_RATE × arpuOf(c)`, per month):

```
M    = eyeP(c) × pass                     homes passed, in Gbps (pass: share of the city built, 0..1)
d    = p.bb.d                             homes connected, in Gbps (as today)
q    = sf × gapF(gen, day)                service (today's sfOf × DDoS) times how far behind the market you are
org  = g0 × mult × q × d × (1 − d/M)      word of mouth: today's growth term, only while sf ≥ 0.9
push = push ? 0.004 × (M − d) : 0         sales push: ~12% a month of passed homes not yet connected
out  = d × (0.0004 + bad(sf) + old(gap))  churn: 1.2%/month base, plus bad service, plus being behind
d'   = clamp(d + org + push − out, floor, M)

once:     (org + push) × K_CONN  +  push × K_MKT          (a home that churned and returns pays again)
monthly:  d × K_CARE × careF(gen)  +  M × K_PLANT
capex:    Pass a district: ΔM × K_PASS        Upgrade: M × K_UP[from→to]
```

`gapF` and `old` come from one number, the **speed gap**: the market's usual sold speed today (it grows about 30%
a game year and jumps with each era) over the top speed your generation sells. At or below 1 nothing happens; at 2
growth halves and churn doubles; past 4 growth stops.

Starting constants, as multiples of `E` (so they follow `arpuOf` and regions on their own):

| Constant | Value | Real-world anchor (research.md) | Compression |
| --- | --- | --- | --- |
| `K_CONN` (one-time, per Gbps won) | 0.5 E | install + CPE ≈ 3–6 months of ARPU (FTTH drop $600–830 is ~10) | ÷ ~6–10 |
| `K_MKT` (one-time, push only) | 1.0 E | marketing + commission + promo ≈ 4–8 months of ARPU (rule of thumb, unsourced) | ÷ ~5 |
| `K_CARE` (monthly, per Gbps connected) | 0.12 E | network + care opex ≈ 10–20% of ARPU | none |
| `K_PLANT` (monthly, per Gbps passed) | 0.02 E | plant upkeep ≈ $1–2 per home passed a month | none |
| `K_PASS` (one-time, per Gbps passed) | 3 E | FTTH £300 (Openreach) to $1,100 (Frontier) per home passed ≈ 10–16 months of ARPU | ÷ ~4–5 |
| `K_UP` electronics step (GPON→XGS-PON, D3.1→D4.0) | 0.5 E | $100 (Charter) to $200–300 (Comcast, analysts) per home passed ≈ 1.5–4 months | ÷ ~4 |
| `K_UP` new plant (copper→fibre) | = `K_PASS` | a new build in all but name | ÷ ~5 |
| churn base | 1.2%/month | 1–1.5%/month (cable/telco), fibre lower | none |
| `careF` | copper 1.5, cable 1.2, fibre 0.7 | fibre has fewer faults than copper | none |

**Why compress one-time costs and not monthly ones.** The game fills a city in one to two game years; a real ISP
takes five to ten years to reach the same take-up. Monthly money (revenue, care) keeps its real ratio to ARPU, but
one-time money (connect, marketing, building) is spread over a customer's whole life, which the game shortens about
five times, so it is divided by about five. Stated as "months of revenue", every number stays recognisable: a home won
by a sales push (1.5 E) pays back in about two game months at 0.85 E net a month; a district (3 E per Gbps passed)
in about a game year, its ramp included. (`eyeP` is already the homes that would ever buy from you, not every
home in the city, so `M` is the player's reachable market in the built districts and real take-up is folded in.)

**The money mapping.** At 4 Mbps per home in the busy hour, 1 Gbps is about 250 homes, so `E` = 175 per Gbps is
0.70 game dollars per home a month against a real ARPU of $50–75 (US) or €25–35 (EU): broadband money runs at about
0.01–0.015 of real dollars, about a fifth of the scale transit uses (≈0.06). That gap is the "costs the game does not
model" the 150 already hides; this change models some of them, so the gross price rises a little.

**F2 check (to be re-measured headless).** Seeded On-call, Frankfurt, the F2 build today: 18 Gbps at launch, 30 at
day 30 (profit $2.0k/month), 64 at day 90 ($5.6k/month), about 110 by day 365 when the 10G port fills. With the
sketch, month 1 adds 12 Gbps by word of mouth: revenue 30 × 175 = $5.2k instead of $4.4k; connect 12 × 88 ≈ $1.0k,
care 30 × 21 ≈ $0.6k, plant 200 × 3.5 = $0.7k; so month 1 nets about $0.4k (today $2.0k) and month 3 about $3.7k
(today $5.6k). F2 holds on paper, barely in month 1; the plant cost is the one to cut first (0.01 E halves it), and
the sweep must confirm New York, Singapore and Johannesburg. The first district (a third of the city) does not bind
in the first three months (Frankfurt's third is 200 Gbps).

## Capabilities

### New Capabilities

- `broadband-access`: homes passed and connected per POP, how homes are won (word of mouth, sales push) and what
  that costs, churn, the monthly care and plant costs, access generations, the speed gap and upgrades, and how the
  player sees all of it. Only in games with the mode on.

### Modified Capabilities

None yet: `openspec/specs/` is empty. The gameplay rules F1 (gentle start) and F2 (start city profit in 3 months)
must keep holding; if the mode later becomes part of On-call, F2's test gains this build.

## Impact

- **Code:** a new topic file (e.g. `src/game/60-features/NN-last-mile.js`) for the constants, the generation table,
  the day step and the money; actions in `src/game/90-actions/20-pops-transit-ix.js` (`launchBB`, `ad` → push,
  `passDistrict`, `upgradeAccess`); the growth/churn loop in `src/game/88-days/10-day-tick.js` calls the new step when
  the mode is on; `computeMoney` (`30-compute.js`) adds `C.access` (one line, split in the month view); the city
  panel (`50-city-panel.js`) and the dashboard's broadband list; `96-capaicity.js` and the day-1 revenue floater
  read net eyeball revenue; `GAME_MODS` and the title screen gain the mode.
- **Saves:** new optional fields on `p.bb` only (`pass`, `g` generation, `gd` day installed, `push`, `up` upgrade in
  progress), each with a default in `newGame()`/`launchBB` and a check in `sanitize()`; a save without them loads
  as "whole city passed, starting generation, no push", which is today's game.
- **Determinism:** no `Math.random`; the market speed curve is a function of the day and the era; any per-city
  variation (the starting generation by country) is a hash, as customer lifecycles do.
- **Performance:** one O(POPs) loop a day and a few sums in `computeMoney`; no effect on routing or the worker.
  Measured on the big-network fixture as always.
- **i18n:** every new label through `scripts/i18n-add.js` (panel block, buttons, mode name and blurb, month lines,
  notices such as "the market now sells gigabit").
- **Tests:** one suite `tests/last-mile-1.test.js` (pushing costs and wins homes, churned homes cost again, the
  speed gap slows growth and an upgrade clears it, old saves load unchanged), and an F2 case with the mode on.
- **Not affected:** routing, the traffic model, business customers, Hyperscaler (no broadband, M7), Multimode
  (the mode is off there), Wholesale work.

## Open questions (each with a recommendation)

1. **Opt-in mode or the new On-call?** Recommend: opt-in mode first, like Real optics; make it default for new
   On-call games only after a release of play and an F2 sweep in all four start cities.
2. **Revenue per Gbps or per home?** Real ARPU is per home and nearly flat while traffic per home doubles in five
   years, so revenue per Gbps really falls with every era. Recommend: keep per Gbps (eras stay a reward, the
   backbone game is about Gbps) and let homes be display only; revisit if eras feel like free money.
3. **How big is a district?** Recommend: thirds of the city (launch = first third), so a city is at most three
   decisions; small towns (P < 30) are one district.
4. **Does the speed race follow the calendar or the era?** Recommend: both, a slow yearly drift (~30%/game year)
   plus a jump at each era, tuned so the starting VDSL/cable generation falls behind around game year 2–3,
   gigabit lasts into the late game, and multi-gig is the late-game flex.
5. **Sales push: a toggle or a budget slider?** Recommend: a toggle per POP (on/off, with the monthly spend shown),
   plus a network-wide "push everywhere" in the dashboard. A slider is a spreadsheet on a phone.
6. **Cable or fibre at the gigabit step?** Real operators choose: DOCSIS 3.1 is cheap now and needs another round
   soon (mid/high split, DOCSIS 4.0); fibre is dear now, cheap to keep and cheap to upgrade. A nice engineer's
   decision, but a second ladder. Recommend: not in the first slice; one ladder (copper → gigabit fibre →
   multi-gig → 50G-PON) and the cable branch as a follow-up.
7. **What does the start city start on?** Recommend: VDSL/cable for every start city in the first slice (by
   country later: Spain, France, Korea and Japan were fibre-first, Germany and the UK copper-heavy).
8. **Does a congested access network hurt service directly (busy-hour per home above what the generation
   carries)?** Recommend: no; the speed gap covers it. The eyeballs' Gbps are already carried (or not) by the
   player's ports, and two congestion meters on one city confuse.
9. **Scenarios that already model broadband money (Fibre to the Basement, Pitcairn, Gangnam Style, the
   Australian wholesale cut):** Recommend: the mode stays off in scenarios; their own rules stay as they are.
10. **Upgrade downtime?** Recommend: none, but an upgrade takes weeks (a migration, like line systems) and its
    homes count as "behind" until it finishes; no outage, because the real thing is done street by street at
    night.
