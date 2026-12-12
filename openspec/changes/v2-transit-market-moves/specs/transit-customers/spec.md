# Spec Delta

## Purpose

The transit market, as the networks' own decisions now shape it: the street price follows sellers' cuts, prospects
come from each network's monthly decision, a customer leaving holds any grudge it has, and renewal keeps the signed
price and may be haggled.

## MODIFIED Requirements

### Requirement: A network's street price is what it would pay on its own
Each network SHALL have a street price in each city: what it would pay per Gbps a month to buy transit there itself,
from the cheapest seller in that city, at the prices the player sees, and at its size, a small network paying more
per Gbps than a large one. A city's street price is that of a 10 Gbps buyer. Where a seller has cut its price in a
city to win buyers back, the street price there is the lowest price a network can buy at, the cut included: the
cutting seller meets the cheapest seller and goes under it by its cut, so every cut lowers the street price and the
player's quotes in that city and in no other, while the player's own transit there keeps its price.

#### Scenario: One market
- **WHEN** no seller has cut its price in a city, and the street price of a 100 Gbps network there is compared with
  the cheapest transit the player could buy there per Gbps
- **THEN** they are the same

#### Scenario: A cut lowers the street price
- **WHEN** a seller cuts its price in a city where the player sells transit
- **THEN** the street price there falls below the cheapest transit the player could buy there, new prospects there
  are quoted less, and customers there have a cheaper alternative to name when they haggle

#### Scenario: Other cities untouched
- **WHEN** a seller cuts its price in one city
- **THEN** the street price of every other city is unchanged

#### Scenario: Small networks pay more per Gbps
- **WHEN** a 10 Gbps network and a 400 Gbps network in the same city are compared
- **THEN** the smaller one has the higher street price per Gbps

#### Scenario: Dear regions sell dear
- **WHEN** the street prices of a European hub and of a city in a region where transit costs the player a multiple
  are compared for the same size
- **THEN** the second city's street price is higher

### Requirement: A prospect appears only when the player's offer is good enough
An eligible network SHALL turn into a prospect only when its monthly decision finds the player's offer its best
alternative, saving it more than its loyalty on what it pays its own seller today, and the player's network reaches
the whole internet and serves that city's traffic in full. Loyalty differs from network to network: its personality
sets it, and its mood towards the player shifts it. A network that holds a grudge against the player never becomes a
prospect while the grudge lasts.

#### Scenario: A deeper undercut wins more networks
- **WHEN** the player moves from a small undercut to a large one
- **THEN** more of the eligible networks become prospects, and none that was a prospect before stops being one

#### Scenario: A network on a dear seller comes first
- **WHEN** the player sells at the street price and two eligible networks pay a dear seller and a cheap one
- **THEN** the one on the dear seller can become a prospect and the one on the cheap seller does not

#### Scenario: A grudge blocks it
- **WHEN** an eligible network holds a grudge against the player
- **THEN** it does not become a prospect, however low the player's price

#### Scenario: A network that drops traffic sells nothing
- **WHEN** the player's POP in a city is dropping traffic or the network cannot reach the whole internet
- **THEN** no network in that city becomes a prospect

### Requirement: A network is a customer or a peer, never both
When a network becomes a transit customer its peering sessions with the player SHALL end, and it SHALL NOT take
new ones, nor a PNI, while it is a customer. When it stops being a customer, the sessions the player's policy allows
come back without the player asking again, unless it leaves holding a grudge, in which case they come back when the
grudge ends.

#### Scenario: Signing ends the sessions
- **WHEN** a network that had been refused peering signs for transit
- **THEN** it has no peering session with the player and is reached over its customer port

#### Scenario: No PNI with your own customer
- **WHEN** the player tries to order a PNI with a network that is a transit customer
- **THEN** the order is refused with a line that says the network is the player's customer

#### Scenario: Leaving brings the session back
- **WHEN** a transit customer that once had a peering session leaves to peer
- **THEN** the session it had comes back on its own

### Requirement: Transit customers sign for a term and renew on today's terms
A transit customer SHALL sign for a wholesale term and is held to it: a cheaper seller in the middle of the term
changes nothing until the term ends. In the last month of the term it may haggle for a lower price. When the term
ends it leaves when its best alternative beats the player's renewal price by more than its loyalty, when the player's
peering policy would now give it free peering, when it was served badly (a quality-first network leaves at a higher
mood than others), or when a price hike left a touchy network holding a grudge; each departure names its reason.
Otherwise it renews at the price agreed in its haggle, or else at its signed price, or at the player's price of that
day when that is higher. A higher price is a price hike, which lowers its mood. It may grow when it was happy.

#### Scenario: A quiet renewal
- **WHEN** a loyal customer renews after the player deepened its undercut, without asking for less
- **THEN** it renews at its signed price

#### Scenario: Renewal at the new price
- **WHEN** the player's price on the day of renewal is above the customer's signed price
- **THEN** it renews at the player's price of that day, if it stays, and its mood falls

#### Scenario: A touchy customer after a large hike
- **WHEN** the player's price at renewal is much higher than a touchy customer's signed price
- **THEN** its mood falls, it holds a grudge and it leaves, naming the price

#### Scenario: Leaving for free peering
- **WHEN** a transit customer's term ends after the player has opened the peering policy to networks of its size
- **THEN** it does not renew and says it will peer instead

#### Scenario: Leaving over price
- **WHEN** a transit customer's term ends and another seller in its city now beats the player's renewal price by
  more than its loyalty
- **THEN** it does not renew and names the cheaper seller as the reason

#### Scenario: Served badly
- **WHEN** a quality-first customer's POP dropped traffic for much of its term
- **THEN** it leaves at the end of the term and names the service

#### Scenario: Held to the term
- **WHEN** a cheaper seller appears in the middle of a customer's term
- **THEN** the customer keeps paying its signed price until the term ends
