# transit-customers Specification

## Purpose
In a Wholesale game, named networks buy IP transit from the player. This capability covers a transit customer's
whole life: what transit sells for, who becomes a prospect, signing, money, traffic, how the customer is reached,
and renewal.

## Requirements

### Requirement: A network's street price is what it would pay on its own
Each network SHALL have a street price in each city: what it would pay per Gbps a month to buy transit there itself,
from the cheapest seller in that city, at the prices the player sees, and at its size, a small network paying more
per Gbps than a large one. A city's street price is that of a 10 Gbps buyer.

#### Scenario: One market
- **WHEN** the street price of a 100 Gbps network in a city is compared with the cheapest transit the player could
  buy there per Gbps
- **THEN** they are the same

#### Scenario: Small networks pay more per Gbps
- **WHEN** a 10 Gbps network and a 400 Gbps network in the same city are compared
- **THEN** the smaller one has the higher street price per Gbps

#### Scenario: Dear regions sell dear
- **WHEN** the street prices of a European hub and of a city in a region where transit costs the player a multiple
  are compared for the same size
- **THEN** the second city's street price is higher

### Requirement: The player sets one wholesale rule
The player SHALL set how far under the street price the network sells transit, as one network-wide choice from a
short list that starts at "at the street price". The price quoted to a network is its street price less that share.
The rule can be changed at any time and applies to new prospects and to renewals, never to a running term.

#### Scenario: Setting the rule
- **WHEN** the player picks a deeper undercut
- **THEN** the price quoted to new prospects in every city falls by that share

#### Scenario: Running contracts keep their price
- **WHEN** the player changes the rule while a transit customer is in its term
- **THEN** that customer pays its signed price until the term ends

### Requirement: Only networks that could really buy become prospects
A network SHALL become a transit prospect only when all of this holds: the player has a working POP in a city where
the network is present; the network buys transit from someone today; it is not a Tier 1, a content network, a
paid-peering network or behind a border that hands traffic over only at gateways; it has no peering with the player
that reaches it for free; and it is not already a customer or a prospect.

#### Scenario: A small network in the player's city
- **WHEN** the player has a POP where a small network that buys transit is present and the two do not peer
- **THEN** that network can become a prospect

#### Scenario: A peer does not buy
- **WHEN** a network reaches the player for free over an exchange session or a PNI
- **THEN** it never becomes a prospect while that peering lasts

#### Scenario: Networks that buy from nobody
- **WHEN** a network is a Tier 1, a content network or an incumbent with no upstream
- **THEN** it never becomes a prospect

### Requirement: A prospect appears only when the player's offer is good enough
An eligible network SHALL turn into a prospect only when the price quoted to it beats its street price by
more than that network's loyalty to its current upstream, and the player's network reaches the whole internet and
serves that city's traffic in full. Loyalty differs from network to network and stays the same for a network.

#### Scenario: A deeper undercut wins more networks
- **WHEN** the player moves from a small undercut to a large one
- **THEN** more of the eligible networks become prospects, and none that was a prospect before stops being one

#### Scenario: A network that drops traffic sells nothing
- **WHEN** the player's POP in a city is dropping traffic or the network cannot reach the whole internet
- **THEN** no network in that city becomes a prospect

### Requirement: Prospects are offers the player or the sales desk signs
A prospect SHALL arrive as an offer in the Deals tab that names the network, the city, the Gbps it buys and the
monthly price, with a reason it came. It is signed or declined like any offer, by the player or by the sales desk
when one is hired and allowed to sign that kind. Only a few transit prospects are open at once, and an unsigned one
expires.

#### Scenario: Signing by hand
- **WHEN** the player accepts a transit prospect
- **THEN** the network becomes a transit customer at that POP and the offer is gone

#### Scenario: The sales desk signs
- **WHEN** a salesperson who checks deals is on the desk and transit deals are left to the desk
- **THEN** prospects the network can serve are signed without the player

#### Scenario: Transit can be kept off the desk
- **WHEN** the player takes transit deals off the desk
- **THEN** prospects wait in the Deals tab for the player

#### Scenario: No flood
- **WHEN** many networks qualify at once
- **THEN** only a few prospects are open, and the others come as those are signed, declined or expire

#### Scenario: Prospects don't crowd out other offers
- **WHEN** the most transit prospects allowed are open at once
- **THEN** other customers' offers still arrive as often, and as many of them can be open, as with no prospect open

### Requirement: Transit prospects begin when downstream ISPs used to
Transit prospects SHALL begin at the customer level that brings downstream ISPs in a classic game, and the amount a
network buys SHALL follow its size: a small national operator buys tens of Gbps, a large one hundreds.

#### Scenario: Not before the level
- **WHEN** a Wholesale game is at the first customer level
- **THEN** no transit prospect appears

#### Scenario: Size follows the network
- **WHEN** two networks of very different size become prospects
- **THEN** the larger one asks for more Gbps

### Requirement: A transit customer pays for what the player delivers
A transit customer SHALL pay its signed price per Gbps for the Gbps it buys each month, reduced when the player
serves less than the usual service bar at its POP, exactly as other IP customers are billed. Its revenue shows with
the other customers' in the monthly figures.

#### Scenario: Full service, full price
- **WHEN** the customer's POP serves its traffic in full for a month
- **THEN** the customer pays its Gbps times its signed price

#### Scenario: Dropped traffic costs revenue
- **WHEN** the customer's POP drops part of its traffic
- **THEN** the customer pays less and its mood falls

### Requirement: A transit customer's traffic is carried by the player's network
The traffic a transit customer buys SHALL enter the player's network at its POP and leave over the player's caches,
peering and transit like the traffic of any other IP customer, using capacity on links, routers and ports. It counts
toward traffic served, peaks and levels.

#### Scenario: More customers need more network
- **WHEN** a transit customer signs for more Gbps than the POP has spare
- **THEN** that POP's ports or links fill and the player has to add capacity

#### Scenario: It counts as served traffic
- **WHEN** a transit customer's traffic is delivered
- **THEN** the traffic-served figure rises by that amount

### Requirement: Customers and their customers are reached over the customer's port
Traffic from the rest of the player's network towards a transit customer, and towards every network that buys
transit from that customer, SHALL leave on the customer's port at its POP, ahead of peering and transit, at no
charge to the player. Those networks count as reached without transit.

#### Scenario: No transit bill for reaching a customer
- **WHEN** the player's home users ask for traffic from a network that is a transit customer
- **THEN** that traffic leaves on the customer's port and adds nothing to the transit bill

#### Scenario: The customer's own customers come along
- **WHEN** a transit customer is itself the upstream of other networks
- **THEN** those networks are reached over its port too

#### Scenario: Traceroute shows it
- **WHEN** the player traces a route to a transit customer
- **THEN** the trace names the customer's port as the exit

### Requirement: A network is a customer or a peer, never both
When a network becomes a transit customer its peering sessions with the player SHALL end, and it SHALL NOT take
new ones, nor a PNI, while it is a customer. When it stops being a customer, the sessions the player's policy allows
come back without the player asking again.

#### Scenario: Signing ends the sessions
- **WHEN** a network that had been refused peering signs for transit
- **THEN** it has no peering session with the player and is reached over its customer port

#### Scenario: No PNI with your own customer
- **WHEN** the player tries to order a PNI with a network that is a transit customer
- **THEN** the order is refused with a line that says the network is the player's customer

#### Scenario: Leaving brings the session back
- **WHEN** a transit customer that once had a peering session leaves to peer
- **THEN** the session it had comes back on its own

### Requirement: Transit customers count toward the Tier 1 club
In a Wholesale game, the Tier 1 club's test for peering sessions SHALL count every live transit customer as one
session, so a strict policy that sells transit well is not locked out of the club. The session count shown elsewhere
stays the count of peering sessions.

#### Scenario: Customers fill the club's session count
- **WHEN** a Wholesale game has 12 peering sessions and 8 transit customers
- **THEN** the club's session requirement of 20 is met

### Requirement: Transit customers sign for a term and renew on today's terms
A transit customer SHALL sign for a wholesale term. When the term ends it renews at the player's price of that day
if that price still wins it and it was served well; it may grow when it was happy. It leaves when the price no
longer wins it, when it was unhappy, or when the player's peering policy would now give it free peering.

#### Scenario: Renewal at the new price
- **WHEN** a happy transit customer reaches the end of its term and the player's price still beats its loyalty
- **THEN** it renews at the player's price of that day

#### Scenario: Leaving for free peering
- **WHEN** a transit customer's term ends after the player has opened the peering policy to networks of its size
- **THEN** it does not renew and says it will peer instead

#### Scenario: Leaving over price
- **WHEN** a transit customer's term ends after the player has raised the price past what wins that network
- **THEN** it does not renew and names the price as the reason

### Requirement: The transit market is seeded
Which networks become prospects, when, and what they decide at renewal SHALL depend only on the game's seed and the
player's moves, never on chance outside the seed.

#### Scenario: Same seed, same market
- **WHEN** two Wholesale games with the same seed are played with the same moves
- **THEN** the same networks become prospects on the same days and renew or leave on the same days
