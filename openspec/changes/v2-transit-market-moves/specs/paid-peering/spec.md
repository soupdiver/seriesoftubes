# Spec Delta

## Purpose

Milestone 2 of this change. In a Wholesale game the player can charge for peering: PNI requests are answered on terms
the player sets (free, cost shared, paid at a flat monthly level, or "join my exchange"), every network weighs those
terms against its other ways to reach the player, a PearingDB listing tells networks the player's policy before they
ask, and a big network that will not pay may depeer the player. The policy settings themselves are in
`peering-policy`, the player's exchange as a market in `own-exchange-market`.

## ADDED Requirements

### Requirement: The PNI setting answers PNI requests
In a Wholesale game the peering policy SHALL have a PNI setting that decides the terms of every PNI a network asks
for: free (the player pays all), cost shared (half, or all when the player outranks it; the default), paid (the
network pays all of the PNI and a flat fee a month at a level the player picks), or "join my exchange" (no PNI; the
network is asked to join the player's exchange). Hand-ordered PNIs are not affected.

#### Scenario: Free
- **WHEN** the PNI setting is free and the player accepts a network's PNI request
- **THEN** the player pays the full setup and monthly cost of that PNI

#### Scenario: Paid
- **WHEN** the PNI setting is paid at a level and a network's PNI request on those terms is accepted
- **THEN** the network pays all of the PNI's cost and the level's fee every month, and the player's revenue shows the
  fee

#### Scenario: Join my exchange
- **WHEN** the PNI setting is "join my exchange" and a network that could join the player's exchange asks for a PNI
- **THEN** no PNI is offered, and at its next decision the network weighs joining the player's exchange

#### Scenario: No exchange to send them to
- **WHEN** the PNI setting is "join my exchange" and the player runs no exchange the asking network could join
- **THEN** the request is answered as under cost shared

### Requirement: Every network weighs the player's prices
In a Wholesale game each network that does not reach the player for free SHALL weigh, at its monthly decision, every
way to the player the settings leave it: a session where the policy admits it, the player's exchange at its member
price, a PNI on the player's terms, buying transit, or going around (its traffic with the player then crosses the
player's transit). It takes the best, only when it beats what it has by more than its loyalty.

#### Scenario: Worth the fee
- **WHEN** the PNI setting is paid and a network's traffic with the player is worth clearly more to it than the fee
- **THEN** it asks for a PNI on the paid terms

#### Scenario: Too small to pay
- **WHEN** the PNI setting is paid at a level above what a small network's traffic with the player is worth to it
- **THEN** it does not take a paid PNI, and joins the player's exchange, buys transit or goes around instead

#### Scenario: Overcharging raises the transit bill
- **WHEN** the player raises its PNI fee and member price so high that networks go around
- **THEN** the traffic towards those networks leaves over the player's transit and the transit bill is the same or
  higher

#### Scenario: Tier 1s never pay
- **WHEN** the PNI setting is paid and a Tier 1 has traffic with the player
- **THEN** it never takes a paid PNI

#### Scenario: Paid peering networks do not pay twice
- **WHEN** the PNI setting is paid and a network that charges for peering itself has a PNI with the player
- **THEN** it is not asked to pay, and the player pays its fee as before

### Requirement: A paid level re-prices the PNIs the player has
When the player moves the PNI setting to paid, or raises its level, every PNI with a network asked to pay SHALL be
offered the new terms at that network's next monthly decision. One that takes them pays from then on. One that will
not gives a month's notice and then stops using its PNI, while the player keeps paying its side of the port; a big
network gives notice of depeering instead (see "A fight over price is a dispute"). A lower level applies at once.

#### Scenario: It pays
- **WHEN** the player moves to paid and a network with a PNI finds the fee worth it
- **THEN** from its next decision the network pays the fee every month and the PNI's row shows it

#### Scenario: A small network stops using its PNI
- **WHEN** the player moves to paid and a small network with a PNI finds the fee not worth it
- **THEN** it gives a month's notice, then its PNI carries no traffic while the player still pays its port, and the
  PNI's row says so

#### Scenario: Taking it back in time
- **WHEN** the player lowers the level, or makes an exception for that network, before its notice runs out
- **THEN** the notice is withdrawn and the PNI carries traffic as before

#### Scenario: A lower price is always taken
- **WHEN** the player lowers the paid level, or leaves paid, while networks pay fees or have stopped using PNIs
- **THEN** the fees fall or end at once, and each network that stopped using its PNI decides again at its next month

#### Scenario: Shared PNIs under free or shared
- **WHEN** the PNI setting is free or cost shared
- **THEN** PNIs ordered before keep the terms they were ordered on

### Requirement: The policy answers for the player, and refusing costs a little goodwill
In a Wholesale game the peering policy SHALL answer every peering and PNI request a network makes: it starts the
sessions it admits, declines at once what it refuses, and passes on to the player only PNI requests on the player's
terms. Unless the player is listed on PearingDB, networks ask without knowing the policy, and each request it
declines lowers that network's mood a little, keeps it from asking again for months, and is counted weekly.

#### Scenario: Declined without asking the player
- **WHEN** the player is not listed, the public-exchange setting refuses a network, and that network asks for a session
- **THEN** the request is declined the same day without waiting for the player, the network's mood falls a little,
  and the desk's weekly line counts it

#### Scenario: What the policy refuses
- **WHEN** a network asks for a session the public-exchange setting refuses, for a PNI under "join my exchange", or for
  a PNI whose terms it will not take
- **THEN** the policy declines it the same day

#### Scenario: Terms the player must agree to
- **WHEN** a network asks for a PNI on the terms the PNI setting names and will take them
- **THEN** the request waits in the Deals tab for the player to accept or decline, naming who pays what

### Requirement: A PearingDB listing publishes the policy
In a Wholesale game the player SHALL be able to list its network on PearingDB for a small fee a month, and cancel the
listing at any time. While listed, networks read the player's policy and prices before they ask: they ask only for
what the policy admits and what they will take, go straight to their real choice in the same decision, and lose no
mood to declined requests. The policy card shows whether the player is listed, the fee, and a way to subscribe or
cancel.

#### Scenario: Listed, no noise
- **WHEN** the player is listed and its public-exchange setting refuses a network
- **THEN** that network does not ask for a session, its mood does not fall, and at the same decision it weighs the
  player's exchange, a PNI on the player's terms, transit or going around

#### Scenario: Not listed, slower and noisier
- **WHEN** the same network meets the same policy while the player is not listed
- **THEN** it asks, is declined with a small loss of mood, and makes its real choice only at a later decision

#### Scenario: Cancelling
- **WHEN** the player cancels the listing
- **THEN** the fee stops, and from their next decisions networks again ask without knowing the policy

### Requirement: A fight over price is a dispute
A big network (restrictive, large and selective, or a Tier 1) that will not pay the player's price for its PNI, or
that the policy pushes off the public exchanges and that takes neither the player's exchange nor a PNI, SHALL give a
month's notice of depeering, saying why, as in a dispute over ratio. If the player's terms fit it again before then,
the notice is withdrawn; else its sessions end everywhere and its PNIs go dark, unbilled, until the dispute ends.

#### Scenario: A Tier 1 will not pay
- **WHEN** the player moves to paid while holding a PNI with a Tier 1
- **THEN** the Tier 1 gives notice, and when the notice runs out its PNI goes dark and its traffic leaves over what is
  left

#### Scenario: Pushed off and gone
- **WHEN** the public-exchange setting pushes a big network off the public exchanges and it takes neither the
  player's exchange nor a PNI on the player's terms
- **THEN** it gives notice of depeering naming the policy, and the player can still settle it before the notice runs
  out

#### Scenario: Money talks
- **WHEN** a network's mood towards the player is low or it holds a grudge, and no dispute runs
- **THEN** its sessions and PNIs with the player stay up; only the prices and thresholds at which it acts change

#### Scenario: Small networks do not fight
- **WHEN** a small network will not pay or is pushed off the public exchanges
- **THEN** it gives no notice of depeering, and goes around, buys transit or stops using its PNI instead

### Requirement: Peering income is shown
In a Wholesale game every PNI fee a network pays SHALL be shown in that PNI's row, in the network's panel and in the
market window, and counted as revenue wherever the game lists money, beside the member income of the player's
exchanges. All of it works at 360 px wide and in every language.

#### Scenario: The money from peering
- **WHEN** networks pay PNI fees and members pay for the player's exchange
- **THEN** the market window and the money views show both as income, apart from transit customers' revenue

### Requirement: Paid peering is seeded and saved
Every answer, re-pricing, notice and fee SHALL depend only on the game's seed, the day and the player's moves, and add
no draw to the classic game's random stream. The settings, the listing, each PNI's fee and whether its network stopped
using it survive saving and loading; damaged values are repaired on load, and a save from before milestone 2 loads
with the PNI setting at cost shared, no fees and no listing.

#### Scenario: An older save
- **WHEN** a Wholesale save from before milestone 2 is loaded
- **THEN** its PNI requests are answered as cost shared, no PNI pays a fee, and the player is not listed

#### Scenario: A damaged save
- **WHEN** an imported save holds a negative PNI fee or an unknown PNI setting
- **THEN** the game loads with that fee dropped and the setting at cost shared
