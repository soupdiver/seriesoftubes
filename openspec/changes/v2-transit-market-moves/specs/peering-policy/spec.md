# Spec Delta

## Purpose

The peering policy, as networks now act on their own: the player's per-network exceptions come before the policy,
a dispute or the player's depeer of one network overrides it, and the policy answers the networks' own requests too.
Milestone 2 makes the policy one card of separate settings (public exchanges, PNI requests, the player's exchanges,
PearingDB), adds "Only on my exchange", and says what a change of any setting will do before it happens.

## ADDED Requirements

### Requirement: The peering policy is one card of separate settings
In a Wholesale game the peering policy SHALL be one card of separate settings, each a short choice: public exchanges
(Open, Selective with its bar, Only on my exchange with its reach, Closed); PNI requests (see `paid-peering`); the
player's exchanges' price level and style (see `own-exchange-market`); and the PearingDB listing. The player can
overrule it for one network from that network's panel. A classic game keeps its three choices.

#### Scenario: The card on a phone
- **WHEN** a Wholesale game runs 360 px wide, in portrait or landscape, and the player opens the peering policy card in
  the Networks tab or the market window
- **THEN** every setting can be read and changed without anything cut off sideways, in every language

#### Scenario: Overruling the policy for one network
- **WHEN** the player lets one network in from its panel while the policy refuses it
- **THEN** that network peers with the player despite every setting, until the player takes the exception back

#### Scenario: A classic game's card
- **WHEN** the player opens the peering policy in a classic game
- **THEN** it offers Open, Selective and Closed as before, and none of the other settings

#### Scenario: Defaults keep the game it was
- **WHEN** a Wholesale save from before milestone 2 is loaded
- **THEN** its public-exchange choice and bar are as saved, PNI requests are cost shared, the member price is market
  and list-priced, and the player is not listed

### Requirement: Only on my exchange sends networks to the player's exchange
With "Only on my exchange", networks within its reach SHALL get no session with the player at any public exchange;
they peer with the player only as members of an exchange the player runs, or over a PNI on the player's terms. The
reach is one of: networks under the Selective bar that buy transit, networks the player outranks, or every network.
Networks outside it peer as under Open, route servers included.

#### Scenario: Pushed to the player's exchange
- **WHEN** the player picks "Only on my exchange" for networks it outranks, and an eyeball network peers with it at a
  public exchange where the player also runs an exchange
- **THEN** that public session ends, and the network peers with the player again only once it joins the player's
  exchange or takes a PNI on the player's terms

#### Scenario: Loosening it
- **WHEN** the player leaves "Only on my exchange" or narrows its reach
- **THEN** the public sessions it ended come back as the new setting allows

#### Scenario: Outside the reach
- **WHEN** the reach is networks under the bar and a network above the bar is on a public exchange with the player
- **THEN** it peers there as under Open

#### Scenario: No exchange of the player's
- **WHEN** the player picks "Only on my exchange" while it runs no exchange
- **THEN** the card says that networks within the reach can then reach it only over a PNI or around, and the preview
  counts them as leaving peering

## MODIFIED Requirements

### Requirement: Open peers with every network that will
With the Open policy the player SHALL peer with every network that accepts, as in a classic game, apart from a
network in a dispute with the player or one the player has depeered. Networks that reach the player for free have
no reason to buy, so an Open network gains few transit prospects.

#### Scenario: Open keeps today's sessions
- **WHEN** a Wholesale game runs with the Open policy and no network is in a dispute with the player or depeered by it
- **THEN** its peering sessions are the ones a classic game would have with the same ports and requests, plus those
  of networks that asked the player for peering on their own

#### Scenario: Open sells little
- **WHEN** the player is Open and on an exchange with a route server
- **THEN** the open networks on that exchange peer with the player and do not become prospects

### Requirement: Selective refuses networks under the player's bar
With the Selective policy the player SHALL set a size bar from a short list. Networks smaller than the bar that buy
transit from someone get no exchange session with the player: not by request, not through a route server, not on an
exchange the player runs, unless the player has made an exception for that one network. Networks at or above the
bar, and networks that buy transit from nobody, peer as under Open.

#### Scenario: A small network is refused
- **WHEN** the player is Selective and a network under the bar is on the player's exchange
- **THEN** there is no session with it and it can become a transit prospect

#### Scenario: A big network still peers
- **WHEN** the player is Selective and a network above the bar accepts peering
- **THEN** the session stands

#### Scenario: Selective still uses the route server for the big networks
- **WHEN** the player is Selective and on an exchange with a route server
- **THEN** the open networks at or above the bar peer with the player through it without being asked one by one,
  and the ones under the bar do not

#### Scenario: Choosing the bar
- **WHEN** the player picks the Selective bar
- **THEN** the choices are 0.1%, 0.3% and 1% of all traffic

#### Scenario: Raising the bar
- **WHEN** the player raises the bar
- **THEN** sessions with networks now under it end

### Requirement: Closed peers only with networks that buy from nobody
With the Closed policy the player SHALL peer only with networks that buy transit from nobody (Tier 1s, content
networks and transit-free incumbents). Every network that buys transit gets no session, unless the player has made an
exception for that one network.

#### Scenario: Closed drops everyone who buys transit
- **WHEN** the player switches to Closed
- **THEN** every session with a network that buys transit ends, and sessions with Tier 1s and content networks stand

### Requirement: A PNI is the player's own exception
The policy's public-exchange setting SHALL govern exchange sessions only. A PNI is ordered network by network, so a PNI
with a network that setting would refuse stays up and can still be ordered; that network then reaches the player for
free and does not become a prospect. The PNI setting decides only the terms of PNIs that networks ask for, and of
existing ones when it asks networks to pay (see `paid-peering`). Only a dispute with that network, the player
depeering it, or the network stopping using a PNI it will not pay for, takes a PNI out of use.

#### Scenario: A PNI survives a stricter policy
- **WHEN** the player switches to Closed while holding a PNI with a network that buys transit
- **THEN** the PNI keeps carrying traffic and that network does not become a prospect

### Requirement: Refusing a network sends its traffic over what is left
Traffic towards a network the policy refuses SHALL travel as towards any network the player does not peer with:
through another peer's customer cone if one reaches it, otherwise over transit, which the player pays for. This
lasts until that network becomes a customer, joins an exchange the player runs, takes a PNI, or the policy or an
exception the player makes for it lets it peer again.

#### Scenario: A stricter policy raises the transit bill
- **WHEN** the player moves from Open to Selective and nothing else changes
- **THEN** less traffic leaves over peering and the transit bill is the same or higher

#### Scenario: Signing the network ends the detour
- **WHEN** a refused network signs as a transit customer
- **THEN** traffic towards it leaves on its customer port and no longer over transit

### Requirement: Loosening the policy brings peering back
When the policy or bar is loosened, networks that it now admits SHALL peer again wherever a session with them
existed before or a route server offers one, except networks that are transit customers, which stay customers until
their term ends, and networks in a dispute with the player or depeered by the player, which come back when the
dispute ends or the depeer is taken back.

#### Scenario: Back to Open
- **WHEN** the player returns to Open after a time as Selective
- **THEN** the sessions the stricter policy ended come back, and networks that became customers meanwhile stay
  customers for the rest of their term

### Requirement: The game says what a policy change will do before it happens
Before a change of any setting of the peering policy takes effect, the game SHALL show how many peering sessions it
ends or brings back, how many networks it turns into possible buyers, and roughly what it adds to or takes off the
monthly transit bill. In a Wholesale game it also shows, from the networks' own weighing under the new settings, how
many networks it sends to the player's exchange and how many of them would join at its price, how many PNIs it
re-prices and how many of their networks would pay, stop using them or give notice, and roughly what it adds to or
takes off the month's member and PNI income. The game asks the player to confirm when sessions would end, PNIs would
fall out of use or notices could follow.

#### Scenario: Confirming a stricter policy
- **WHEN** the player picks Closed while peering with networks that buy transit
- **THEN** the game shows the sessions that would end, the possible buyers and the estimated extra transit cost, and
  changes nothing until the player confirms

#### Scenario: Turning to paid peering
- **WHEN** the player of a Wholesale game picks the paid PNI setting while holding PNIs with an eyeball network and a
  Tier 1
- **THEN** the game shows the PNI income it expects, that the Tier 1 would give notice, and the extra transit cost if
  it goes dark, and changes nothing until the player confirms

#### Scenario: A looser policy needs no confirmation
- **WHEN** the player picks settings that end no session, re-price no PNI and start no notice
- **THEN** they take effect at once

### Requirement: The peering desk follows the policy
The weekly peering requests answered by the peering desk, and the requests networks make on their own from their
monthly decision, SHALL follow the same rule: a request from a network the policy refuses is declined at once, and the
desk's weekly line counts it as declined. Only PNI requests on the player's terms wait for the player.

#### Scenario: Selective declines the small ones
- **WHEN** a network under the bar asks the peering desk for a session in a Selective Wholesale game
- **THEN** the desk declines the request and no session is made

#### Scenario: A network's own request
- **WHEN** a network under the bar asks the player for a session from its own monthly decision in a Selective
  Wholesale game
- **THEN** the request is declined the same day, nothing waits in the Deals tab, and the desk's weekly line counts it
