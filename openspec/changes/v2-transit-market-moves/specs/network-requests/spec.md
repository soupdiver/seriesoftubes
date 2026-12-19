# Spec Delta

## Purpose

In a Wholesale game networks come to the player on their own: for peering and for a PNI. This capability covers when
they ask, how a request reaches the player, and what each answer does. Transit prospects, which now come from the same
monthly decision, are in `transit-customers`; the terms of a PNI, the policy's own answers and the PearingDB listing
(milestone 2) are in `paid-peering`.

## ADDED Requirements

### Requirement: Networks ask for peering when it fits them
A network SHALL ask the player for peering when the two share an exchange, do not peer yet, the traffic between them
meets the network's own minimum and the ratio fits its policy, and peering saves it more than its loyalty (more
while it holds a grudge). A network in a dispute with the player or depeered by it, a transit customer or a network
that never peers at exchanges does not ask.

#### Scenario: Enough traffic, fair ratio
- **WHEN** a selective network on the player's exchange sends and receives enough traffic with the player at a ratio
  its policy accepts, and does not peer with the player
- **THEN** it asks for a peering session

#### Scenario: Too little traffic
- **WHEN** the traffic between the player and a selective network is under that network's minimum
- **THEN** it does not ask

#### Scenario: Tier 1s do not ask at exchanges
- **WHEN** a Tier 1 is on an exchange with the player
- **THEN** it never asks for a session there

### Requirement: A request the policy allows is accepted at once
When a network asks for peering and the player's peering policy admits it, the session SHALL start at once without the
player answering, and the peering desk's weekly line counts it. A request the policy refuses is declined at once in the
same way (see `paid-peering`, "The policy answers for the player"); no peering request waits for the player.

#### Scenario: Open accepts
- **WHEN** the player is Open and a network asks for peering
- **THEN** the session starts the same day and no request waits in the Deals tab

#### Scenario: Selective declines a small network by itself
- **WHEN** the player is Selective and a network under the bar asks for peering
- **THEN** the request is declined the same day, nothing waits in the Deals tab, and the network's panel and the list
  of networks the policy declined say so, with a way to let it in

### Requirement: Accepting a refused network makes an exception
Letting in a network the player's policy refuses, from its panel or from the list of networks the policy declined,
SHALL let that network peer despite every setting of the policy (sessions as under Open, PNIs on the terms they had or
cost shared) until the player takes the exception back. The network's mood rises. A network the policy declined
weighs buying transit, the player's exchange or a PNI on the player's terms instead at its next decision.

#### Scenario: An exception
- **WHEN** the player is Selective and lets in a network under the bar that the policy declined
- **THEN** that network peers with the player and does not become a transit prospect while the exception stands

#### Scenario: Taking it back
- **WHEN** the player removes the exception
- **THEN** the session ends as the policy says, and the network's mood falls

#### Scenario: Declined, then a buyer
- **WHEN** the player declines a network's peering request and the player's transit offer wins it
- **THEN** that network can become a transit prospect at a later decision

### Requirement: Networks ask for a PNI when the exchange gets too small
A network that peers with the player at an exchange SHALL ask for a PNI in that city when the traffic between them
outgrows what that network carries over exchanges, and it would take a PNI on the player's terms. Accepting orders the
PNI as the player would order it by hand, at the usual lead time, the network paying its part as the PNI setting says
(by default "A PNI a network asks for is shared"; the others are in `paid-peering`).

#### Scenario: Traffic outgrows the exchange
- **WHEN** the traffic between the player and a peer at an exchange passes that peer's PNI minimum
- **THEN** the peer asks for a PNI in that city

#### Scenario: Accepting orders it
- **WHEN** the player accepts a PNI request and has a free router port there
- **THEN** the PNI is ordered at the usual lead time, and the player pays only its own part of the usual cost

#### Scenario: No room
- **WHEN** the player accepts a PNI request but the POP has no free router port
- **THEN** nothing is ordered, the request stays open, and the reason is shown as for a hand-made order

### Requirement: A PNI a network asks for is shared
Under the PNI setting's default, cost shared, a PNI ordered by accepting a network's PNI request SHALL be shared: the
network pays half of its setup and monthly cost, and all of both when the player outranks it, that is when the player's Tier 1/2/3 rank is a smaller number than
the network's tier (eyeballs and content networks 3). The share is fixed on acceptance. Hand-ordered PNIs are
unchanged, a dark PNI costs nothing as before, and a classic game has no shared PNIs.

#### Scenario: Half each
- **WHEN** the player, not outranking a network, accepts its PNI request
- **THEN** the player pays half of the usual setup cost and half of the usual monthly cost

#### Scenario: The player outranks it
- **WHEN** the player is Tier 2 and accepts the PNI request of an eyeball network
- **THEN** the network pays all of the setup and the monthly cost, and the player pays nothing for that PNI

#### Scenario: By hand
- **WHEN** the player orders a PNI to the same kind of network by hand
- **THEN** the player pays the full setup and monthly cost

#### Scenario: Shown
- **WHEN** a PNI request waits, or a shared PNI is in a city panel or a list of costs
- **THEN** the card says what the player pays and that the network pays half or all, the PNI's row says the share,
  and the costs listed are the player's part, at 360 px wide and in every language

#### Scenario: Saved and loaded
- **WHEN** a game with a shared PNI is saved and loaded again
- **THEN** the PNI keeps its share, and a share damaged in the save is repaired

### Requirement: Few requests at once, and they expire
At most a few peering and PNI requests SHALL wait at once, beside the transit prospects and without taking their
places or those of other offers. An unanswered request expires after a month; expiry counts as a mild no, and the
network does not ask again for a while.

#### Scenario: No flood
- **WHEN** many networks would ask in the same month
- **THEN** only a few requests wait, and others ask later

#### Scenario: Left unanswered
- **WHEN** a request is not answered within a month
- **THEN** it is gone, the network's mood falls a little, and it does not ask again for months

### Requirement: Requests are shown and answered anywhere the player looks
Waiting requests SHALL appear in the Deals tab and in the market window, each naming the network, the city, what it
asks for and why, with Accept and Decline. The network's panel shows its open request. All of it works at 360 px wide
and in every language.

#### Scenario: Answering on a phone
- **WHEN** the game runs 360 px wide and a PNI request waits
- **THEN** the player can read it, with who pays what, and accept or decline it from the Deals tab without anything
  cut off
