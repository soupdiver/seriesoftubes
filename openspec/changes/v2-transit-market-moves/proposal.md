# Proposal

> **Status: a sketch.** This holds the ideas for the second slice so they are not lost. It is refined after
> `v1-transit-customers` has been built and played; specs, design and tasks are written then. Everything below may
> change with what the first slice teaches.

## Why

After `v1-transit-customers` the player can sell transit to named networks, but the market stands still: nobody
answers a price cut, refusing to peer has no lasting cost, and there is one way into the Tier 1 club. A market the
player can simply out-price is solved once. This slice makes the other networks act, so that pricing and peering
stay decisions for the whole game.

## What Changes

Ideas, in rough order of how sure we are:

- **Rivals answer.** When the player wins customers in a city, the carriers who lost them cut their price there, so
  the street price falls where the player is strong. The first mover earns most and then has to move on to the next
  dear city. A lost customer's old upstream may try to win it back at renewal.
- **De-peering as a move.** The player can cut off a peer to make it buy. Some networks sign; others go to a rival
  and hold a grudge: no peering and no business with the player for a long while, and word gets around among the
  open networks.
- **Upstreams notice poaching.** Taking customers from a Tier 1 cools that Tier 1's welcome when the player asks it
  for a PNI. A Tier 1 does not peer with a network that is still its customer.
- **Deals without clicking.** The sales desk gets a wholesale rule beyond one undercut: an introductory discount
  (for example 30% off the first year), a floor ("never below cost plus a margin"), perhaps a price per region. The
  desk applies it; the player does not work each network. No new manager: it is the desk the game already has.
- **Several doors into the Tier 1 club.** Each Tier 1 cares about something different: the size of the player's
  customer cone, the home users it holds, or the traffic it carries. A carrier and a home ISP both get in, by
  different doors, instead of one checklist.
- **A network may buy in more than one city**, and bigger networks split what they buy across the cities where they
  meet the player.
- **The market window grows** with what the above needs: who is cutting prices where, grudges and their end dates,
  each Tier 1's door and how far the player is from it.

Not in this slice, noted so they keep their place in the order:

- Leverage and paid peering, the eyeball giant's game: charging content networks to reach the player's home users,
  with standoffs that hurt both sides. A later change.
- The player's own exchange as the only door when the policy is Closed (others reach the player only there and pay
  for the port). It belongs with the work on exchanges.
- A per-customer rule for "no transit via X" instead of the network-wide ban.

## Capabilities

To be settled when this is refined. Likely:

### New Capabilities

- `transit-rivals`: how other carriers answer the player's prices and win customers back.
- `tier1-club`: the ways into the Tier 1 club.

### Modified Capabilities

- `transit-customers`: discounts, floors, regional prices, more than one city per network.
- `peering-policy`: de-peering as a deliberate move, and grudges.
- `transit-price-map`: street prices that move with competition; the larger market window.

## Impact

Unknown until refined. It builds on the market file, the contracts and the policy filter of `v1-transit-customers`,
and stays behind the same Wholesale option, in the fork only.
