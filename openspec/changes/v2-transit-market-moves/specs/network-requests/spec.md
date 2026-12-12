# Spec Delta

## Purpose

In a Wholesale game networks come to the player on their own: for peering, for a PNI and for transit. This
capability covers when they ask, how a request reaches the player, and what each answer does.

## ADDED Requirements

### Requirement: Networks ask for peering when it fits them
A network SHALL ask the player for peering when the two share an exchange, do not peer yet, the traffic between them
meets the network's own minimum and the ratio fits its policy, and peering saves it more than its loyalty. A network
that holds a grudge, is a transit customer or never peers at exchanges does not ask.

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
player answering, and the peering desk's weekly line counts it. Only requests the policy would refuse wait for the
player.

#### Scenario: Open accepts
- **WHEN** the player is Open and a network asks for peering
- **THEN** the session starts the same day and no request waits in the Deals tab

#### Scenario: Selective asks the player about a small network
- **WHEN** the player is Selective and a network under the bar asks for peering
- **THEN** a request waits for the player, saying how much traffic the two exchange, at what ratio, and what the
  network would otherwise buy

### Requirement: Accepting a refused network makes an exception
Accepting a peering request from a network the player's policy refuses SHALL let that network peer despite the
policy until the player takes the exception back. The network's mood rises. Declining it lowers its mood, and the
network weighs buying transit instead at its next decision.

#### Scenario: An exception
- **WHEN** the player is Selective and accepts the request of a network under the bar
- **THEN** that network peers with the player and does not become a transit prospect while the exception stands

#### Scenario: Taking it back
- **WHEN** the player removes the exception
- **THEN** the session ends as the policy says, and the network's mood falls

#### Scenario: Declined, then a buyer
- **WHEN** the player declines a network's peering request and the player's transit offer wins it
- **THEN** that network can become a transit prospect at a later decision

### Requirement: Networks ask for a PNI when the exchange gets too small
A network that peers with the player at an exchange SHALL ask for a PNI in that city when the traffic between them
outgrows what that network carries over exchanges, and it would take a PNI from the player. Accepting orders the PNI
as the player would order it by hand, at the usual price and lead time.

#### Scenario: Traffic outgrows the exchange
- **WHEN** the traffic between the player and a peer at an exchange passes that peer's PNI minimum
- **THEN** the peer asks for a PNI in that city

#### Scenario: Accepting orders it
- **WHEN** the player accepts a PNI request and has a free router port there
- **THEN** the PNI is ordered at the usual cost and lead time

#### Scenario: No room
- **WHEN** the player accepts a PNI request but the POP has no free router port
- **THEN** nothing is ordered, the request stays open, and the reason is shown as for a hand-made order

### Requirement: Transit prospects come from the ledger
A network SHALL become a transit prospect when its monthly decision finds the player's offer its best alternative by
more than its loyalty, and v1's eligibility, service and size rules hold. This replaces v1's single price test; the
limit on open prospects and the cool-downs stay.

#### Scenario: A network on a dear seller comes first
- **WHEN** the player sells at the street price and two eligible networks pay a dear seller and a cheap one
- **THEN** the one on the dear seller can become a prospect and the one on the cheap seller does not

#### Scenario: A grudge blocks it
- **WHEN** an eligible network holds a grudge against the player
- **THEN** it does not become a prospect, however low the player's price

### Requirement: Few requests at once, and they expire
At most a few peering and PNI requests SHALL wait at once, beside v1's transit prospects and without taking their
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
- **WHEN** the game runs 360 px wide and a peering request waits
- **THEN** the player can read it and accept or decline it from the Deals tab without anything cut off
