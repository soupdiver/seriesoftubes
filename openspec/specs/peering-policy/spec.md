# peering-policy Specification

## Purpose
The player's peering policy (Open, Selective, Closed) decides which networks the player peers with for free. In a
Wholesale game that decides who has a reason to buy transit, so the policy is the player's main strategic lever.

## Requirements

### Requirement: Open peers with every network that will
With the Open policy the player SHALL peer with every network that accepts, as in a classic game. Networks that
reach the player for free have no reason to buy, so an Open network gains few transit prospects.

#### Scenario: Open keeps today's sessions
- **WHEN** a Wholesale game runs with the Open policy
- **THEN** its peering sessions are the ones a classic game would have with the same ports and requests

#### Scenario: Open sells little
- **WHEN** the player is Open and on an exchange with a route server
- **THEN** the open networks on that exchange peer with the player and do not become prospects

### Requirement: Selective refuses networks under the player's bar
With the Selective policy the player SHALL set a size bar from a short list. Networks smaller than the bar that buy
transit from someone get no exchange session with the player: not by request, not through a route server, not on an
exchange the player runs. Networks at or above the bar, and networks that buy transit from nobody, peer as under
Open.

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
networks and transit-free incumbents). Every network that buys transit gets no session.

#### Scenario: Closed drops everyone who buys transit
- **WHEN** the player switches to Closed
- **THEN** every session with a network that buys transit ends, and sessions with Tier 1s and content networks stand

### Requirement: A PNI is the player's own exception
The policy SHALL govern exchange sessions only. A PNI is ordered network by network, so a PNI with a network the
policy would refuse stays up and can still be ordered; that network then reaches the player for free and does not
become a prospect.

#### Scenario: A PNI survives a stricter policy
- **WHEN** the player switches to Closed while holding a PNI with a network that buys transit
- **THEN** the PNI keeps carrying traffic and that network does not become a prospect

### Requirement: Refusing a network sends its traffic over what is left
Traffic towards a network the policy refuses SHALL travel as towards any network the player does not peer with:
through another peer's customer cone if one reaches it, otherwise over transit, which the player pays for. This
lasts until that network becomes a customer or the policy lets it peer again.

#### Scenario: A stricter policy raises the transit bill
- **WHEN** the player moves from Open to Selective and nothing else changes
- **THEN** less traffic leaves over peering and the transit bill is the same or higher

#### Scenario: Signing the network ends the detour
- **WHEN** a refused network signs as a transit customer
- **THEN** traffic towards it leaves on its customer port and no longer over transit

### Requirement: The game says what a policy change will do before it happens
Before a change of policy or bar takes effect, the game SHALL show how many peering sessions it ends or brings
back, how many networks it turns into possible buyers, and roughly what it adds to or takes off the monthly transit
bill, and ask the player to confirm when sessions would end.

#### Scenario: Confirming a stricter policy
- **WHEN** the player picks Closed while peering with networks that buy transit
- **THEN** the game shows the sessions that would end, the possible buyers and the estimated extra transit cost, and
  changes nothing until the player confirms

#### Scenario: A looser policy needs no confirmation
- **WHEN** the player picks a policy that ends no session
- **THEN** it takes effect at once

### Requirement: Loosening the policy brings peering back
When the policy or bar is loosened, networks that it now admits SHALL peer again wherever a session with them
existed before or a route server offers one, except networks that are transit customers, which stay customers until
their term ends.

#### Scenario: Back to Open
- **WHEN** the player returns to Open after a time as Selective
- **THEN** the sessions the stricter policy ended come back, and networks that became customers meanwhile stay
  customers for the rest of their term

### Requirement: The peering desk follows the policy
The weekly peering requests answered by the peering desk SHALL follow the same rule: a request from a network the
policy refuses is declined, and the desk's weekly line counts it as declined.

#### Scenario: Selective declines the small ones
- **WHEN** a network under the bar asks for a session in a Selective Wholesale game
- **THEN** the request is declined and no session is made
