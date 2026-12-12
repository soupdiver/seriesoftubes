# Proposal

## Why

Peering in Series of Tubes costs nothing and earns nothing: the player pays for transit, ports and PNIs, no network
ever pays the player, and the player's own peering policy (Open, Selective, Closed) only changes how many small
networks get a session. The transit the player does sell goes to made-up "downstream ISP" names from the offer bag,
unrelated to the roughly 330 named networks on the map, so peering with everyone is always right and there is no
carrier game to play.

The pieces for a real one already exist. About 250 networks name the upstreams they buy transit from, the game builds
every customer cone from that, and transit already costs a different price in every city. This change lets the player
become a network's upstream and sell into that price map. It is the first of two slices; the second
(`v2-transit-market-moves`) makes the market react.

## What Changes

- A new opt-in game option, **Wholesale**, chosen with the other challenge options when a Normal game starts. Without
  it nothing changes: the classic game, old saves and the seeded test suites stay exactly as they are.
- In a Wholesale game the made-up downstream ISPs ("Downstream ISP", "Provedor") are no longer offered. Named
  networks buy transit instead.
- Every city gets a **street price** for transit, built from the regional and competition multipliers the game
  already applies to what the player pays. The player sets one wholesale rule: how far under the street price to sell.
- A network becomes a **prospect** when the player has a POP in one of its cities, the network buys transit from
  someone today, it has no free peering with the player, and the player's price beats what the network's loyalty to
  its current upstream is worth. Prospects arrive as offers in the Deals tab; the player signs them by hand, or the
  sales desk does once one is hired. They are an extra list: they never take the slots other customers' offers use.
- A signed network is a **transit customer**: it pays per Gbps a month, its traffic enters the player's network at
  that POP and has to be carried, and traffic towards it and its own customers leaves on its port instead of over the
  player's transit. It signs for a term and renews, grows or leaves as other wholesale customers do.
- The **peering policy starts to matter**. Open peers with everyone who will, so few networks ever need to buy.
  Selective refuses networks under a size the player sets; they become prospects, and until they buy their traffic
  goes over the player's transit. Networks at or above that size still come through the route server, so Selective
  needs no more clicks than Open. Closed peers only with networks that buy transit from nobody. A network that is a
  transit customer is never also a peer: no exchange session and no PNI while it buys.
- **Customers count toward the Tier 1 club.** In a Wholesale game every transit customer counts as a session toward
  the club's 20, so a strict policy that sells well does not lock the player out of it.
- A **price view** on the world map colours cities by street price, the city panel's Transit tab says what transit
  sells for there and who could buy, and a market window (working name "Transit Authority") lists the dearest cities,
  the player's customers and the size of their cone.

Out of scope here, kept for `v2-transit-market-moves`: rivals cutting prices, de-peering a network to make it buy,
introductory discounts, other ways into the Tier 1 club than its checklist, and prices set per region.

## Capabilities

### New Capabilities

- `wholesale-mode`: the opt-in game option that turns the carrier game on, what it replaces, and what it leaves alone.
- `transit-customers`: how a named network becomes a prospect, signs, pays, sends traffic, is reached, renews and
  leaves.
- `peering-policy`: what the player's Open, Selective and Closed policies do to peering sessions and to who needs to
  buy.
- `transit-price-map`: where the player sees what transit sells for: the map's price view, the city panel and the
  market window.

### Modified Capabilities

None. The project has no specs yet.

## Impact

- **Game code** (`src/game/`): the ruleset's game options (`40-progress/30-rules.js`) and the title screen; a new
  topic file for the market in `60-features/`; the offer generator (`88-days/10-day-tick.js`); exchange sessions
  and the Tier 1 club (`70-rules/20-exchanges.js`), PNI ordering (`70-rules/35-pni-orders.js`), the peering desk
  (`70-rules/40-peering-desk.js`); the exit list in `compute()`
  (`80-simulation/30-compute.js`); contracts (`80-simulation/75-customer-lifecycle.js`); `newGame()` and
  `sanitize()`; new actions in `90-actions/`; the city panel, the Deals tab, a new window and a new map layer.
- **Saves**: one new state field with a default and a repair. The option is chosen at the start and locked, so no
  existing save ever has it.
- **Translations**: every new string in English and the seven other languages.
- **Agent facade** (`src/agent/`): new actions are classified and new state is documented, as its tests require.
- **Tests**: a new suite for the system, and a gameplay rule for the option.
- **Performance**: `compute()` gains one exit per transit customer and a filter on exchange sessions; measured
  against `main` on the big-network fixture.
- **Not affected**: the Hyperscaler charter (it sells cloud, not transit, so Wholesale does nothing in a Hyperscaler
  game), the Cable broker charter, scenarios, puzzles, sandbox, multiplayer (challenge options are already played
  alone), routing itself, and the original repository: this stays in the fork, on the branch `wholesale`.
