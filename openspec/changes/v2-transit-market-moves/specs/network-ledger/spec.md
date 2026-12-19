# Spec Delta

## Purpose

In a Wholesale game every network on the map weighs its dealings with the player once a month and acts on its own.
This capability covers what a network works out, the few numbers that change over a game, when it acts, and how the
player sees it.

## ADDED Requirements

### Requirement: Each network works out what it pays and what it could pay
In a Wholesale game each network that buys transit SHALL work out, when it decides: what it pays per month today for
the transit it needs, the price of its best alternative among the cheapest seller in its city, the player's offer and
peering with the player (on its terms, see `paid-peering`), and how well the player serves its city. What it pays is a contract, not its seller's list
price. These follow from what the network is and from the player's traffic with it; nothing else is simulated.

#### Scenario: A network on a dear seller
- **WHEN** two networks of the same size in one city buy from a cheap seller and from a dear one
- **THEN** the one on the dear seller pays more today and gains more by switching to the player

#### Scenario: A contract, not the list price
- **WHEN** a network buys from a seller whose list price is well above the street price in its city
- **THEN** what it pays, and what its prospect card and panel say it pays, is the street price plus a quarter of the
  seller's premium over it (half for a quality-first network, which pays for the quality it chose)

#### Scenario: A seller's cut is paid as it is
- **WHEN** a network's seller has cut its price in the city to the street price or under it
- **THEN** the network pays that cut price

#### Scenario: The player's peering prices count too
- **WHEN** the player charges for peering, with a member price on its exchange and a paid PNI setting
- **THEN** a network that does not reach the player for free also weighs joining the player's exchange at its price
  and a PNI on the player's terms

#### Scenario: Peering is worth the traffic it saves
- **WHEN** a network exchanges more traffic with the player
- **THEN** peering with the player is worth more to it

#### Scenario: Nothing changes the networks themselves
- **WHEN** a Wholesale game has run for years with networks acting
- **THEN** every network's cities, exchanges, upstreams, share of traffic and customer cone are as they were at the
  start, and routing reaches the same networks the same way

### Requirement: A network acts when the best alternative beats its loyalty
Each network SHALL decide once a month, on a day of its own so that decisions spread over the month. It acts only when
its best alternative beats what it has by more than its loyalty. A network that likes the player needs less to come
and more to leave; one that holds a grudge needs a clearly larger gain to come and a smaller one to leave, but still
does business with the player.

#### Scenario: Spread over the month
- **WHEN** a Wholesale game runs for one month
- **THEN** every network has decided once, and on no day do more than a small share of them decide

#### Scenario: A small gain is not enough
- **WHEN** the player's offer saves a network less than its loyalty is worth
- **THEN** the network stays where it is

#### Scenario: A large gain moves it
- **WHEN** the player's offer saves a network more than its loyalty is worth and the player serves its city in full
- **THEN** the network asks the player for transit

### Requirement: Every network has a personality
Each network SHALL have one of a short list of personalities (price hunter, loyal, quality first, touchy), fixed for
the game and taken from the game's seed and the network. The personality sets how loyal the network is, how much it
cares about service, whether it haggles, and how long it holds a grudge.

#### Scenario: Stable within a game
- **WHEN** the player looks at a network's personality on two different days of one game
- **THEN** it is the same

#### Scenario: Different games differ
- **WHEN** two Wholesale games with different seeds are started
- **THEN** the same network can have a different personality in each

#### Scenario: Quality first minds outages
- **WHEN** a quality-first network and a price hunter are both served badly by the player for a month
- **THEN** the quality-first network's mood falls further

### Requirement: Networks grow
Each network SHALL grow at a rate of its own, so the transit it needs rises over the years. Growth changes how much
the network buys and asks for, never the traffic the map gives it.

#### Scenario: More to buy later
- **WHEN** a network becomes a prospect in year one and again in year four of a game
- **THEN** it asks for at least as many Gbps the second time

### Requirement: Mood towards the player rises and falls
Each network SHALL have a mood towards the player that starts neutral, rises when the player serves it well, signs it,
accepts its requests or meets it in a haggle, and falls when the player serves it badly, declines or ignores it, or
raises its price. Mood drifts back towards neutral over months.

#### Scenario: Good service
- **WHEN** a transit customer is served in full for months
- **THEN** its mood towards the player rises

#### Scenario: Ignored
- **WHEN** the player lets a network's request expire
- **THEN** that network's mood falls

#### Scenario: Time heals
- **WHEN** nothing happens between the player and a network for a year after its mood fell
- **THEN** its mood is closer to neutral

### Requirement: A grudge raises the price for a while
A network SHALL hold a grudge after the player depeers it or raises its price by a large step, and after a dispute in
which it depeered the player. A grudge does not stop business: while it lasts the network needs a clearly larger
gain to come to the player and a smaller one to leave. Its panel says why and until when. How long depends on its
personality.

#### Scenario: Depeered and angry
- **WHEN** the player depeers a touchy network that buys transit
- **THEN** it holds a grudge, and becomes a prospect only when the player's price saves it more than its loyalty and
  the grudge together

#### Scenario: Twenty points either way
- **WHEN** a network holds a grudge
- **THEN** it needs 20 points more gain to buy or peer, and 20 points less to leave at renewal, down to leaving for a
  seller that is no cheaper

#### Scenario: A grudge leaves sessions up
- **WHEN** a network holds a grudge over a price hike
- **THEN** its peering sessions and PNIs with the player stay up and billed as before; only a dispute or the player's
  own depeer takes them down

#### Scenario: The grudge ends
- **WHEN** a grudge's end date passes
- **THEN** the network decides again as before, from its mood

### Requirement: The player sees how a network sees them
In a Wholesale game a network's panel SHALL say its personality, its mood towards the player, any grudge with its
reason and end date, roughly what it pays today and to whom, and what would win it: the price or the peering it would
take. It works at 360 px wide.

#### Scenario: Reading a network
- **WHEN** the player opens the panel of a network that buys transit
- **THEN** it shows the personality, the mood, what it pays per Gbps and to whom, and the price at which it would buy
  from the player

#### Scenario: Not in a classic game
- **WHEN** the game is not a Wholesale game
- **THEN** the network panel shows none of this

### Requirement: The ledger is seeded and saved
Every decision a network makes SHALL depend only on the game's seed, the day and the player's moves, never on
chance outside the seed, and adds no draw to the classic game's random stream. Moods and grudges survive saving and
loading; damaged values are repaired on load.

#### Scenario: Same seed, same market
- **WHEN** two Wholesale games with the same seed are played with the same moves
- **THEN** the same networks ask, haggle, leave, cut prices and depeer on the same days

#### Scenario: Classic games keep their dice
- **WHEN** a classic game is played with the same seed and moves before and after this change
- **THEN** every day's offers, events and results are identical

#### Scenario: Save and reload
- **WHEN** a Wholesale game with moods, grudges and price cuts is saved and loaded again
- **THEN** they are the same, and a save from before this change loads with none

#### Scenario: A damaged save
- **WHEN** an imported save holds a mood out of range or a grudge for an unknown network
- **THEN** the game loads with the mood clamped and that grudge dropped
