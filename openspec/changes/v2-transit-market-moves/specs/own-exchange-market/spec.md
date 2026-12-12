# Spec Delta

## Purpose

Milestone 2 of this change. In a Wholesale game the player's own exchange is a business with a market: the player may
open one next to a public exchange, networks join and leave it month by month on its price against what it is worth to
them, the player sets its price as a level and a style, and the public exchange it takes members from answers by
cutting its own port price. A classic game keeps today's own exchange: members drawn by chance, one flat fee, nobody
leaving.

## ADDED Requirements

### Requirement: The player may open an exchange next to a public one
In a Wholesale game the player SHALL be able to found its own exchange in a city that already has a public exchange,
at the usual cost and with a POP there, as in a city without one. Both exchanges then stand side by side: the public
one keeps its members, its sessions with the player and the player's port on it. Only China, an exchange of the
player's own already in that city, and no POP still refuse. A classic game keeps today's rule (no own exchange where a
public one runs).

#### Scenario: Next to the public exchange
- **WHEN** the player, in a Wholesale game with a POP in a city that has a public exchange, founds an exchange there
- **THEN** the player's exchange opens beside the public one, and the public exchange's members, the player's port
  and sessions there are as they were

#### Scenario: Not in a classic game
- **WHEN** the player of a classic game looks at a city that has a public exchange
- **THEN** founding an exchange there is refused as today, naming the public exchange

#### Scenario: Saved and loaded
- **WHEN** a Wholesale game with an exchange of the player's next to a public one is saved and loaded again
- **THEN** both exchanges, their members and the player's ports on them are as they were

### Requirement: Members join and leave month by month on price against value
In a Wholesale game each network that could join the player's exchange (in its city or region, no Tier 1) SHALL
weigh it monthly against what peering there is worth to it: the player's traffic when it reaches the player
nowhere else for free, and members it does not already meet on a public exchange there. It joins when the
worth beats the price by more than its loyalty and the fabric has room, and leaves (not in its first months) when
the price beats the worth by more than its loyalty.

#### Scenario: A busy exchange draws more
- **WHEN** two exchanges of the player at the same price, one with many members and one with few, are both open to a
  network
- **THEN** that network finds the busier one worth more, and joins it at a price at which it would not join the other

#### Scenario: Nothing new to meet
- **WHEN** every member of the player's exchange is also on the public exchange in that city, as the network is, and
  the player peers with it there
- **THEN** the network does not join the player's exchange

#### Scenario: Too dear, members leave
- **WHEN** the player raises the member price well above what membership is worth to its members
- **THEN** members leave at their monthly decisions after their first months, each with a line in the log naming the
  price

#### Scenario: A full fabric takes nobody
- **WHEN** the player's exchange has as many members as its fabric allows
- **THEN** no network joins until the fabric is upgraded, and the exchange's panel says why

#### Scenario: Members of an older save
- **WHEN** a Wholesale save from before milestone 2 with members on the player's exchange is loaded
- **THEN** every member stays, and none leaves before its first months counted from that load

#### Scenario: A classic game keeps today's members
- **WHEN** a classic game runs with an exchange of the player's
- **THEN** networks join it as before, pay the flat member fee and never leave

### Requirement: The member price is a level the player sets
The player SHALL set the price of its exchanges as one level for all of them: cheap, market or premium. A member pays
a flat price a month for its port size: the city's going rate for a port of that speed, times the level. The going
rate is what the public exchange in that city charges for that port, its cuts included; in a city without a public
exchange it is today's member fee for a 100G port and the port price ladder for the other speeds. The level applies to
members from their next month.

#### Scenario: Market keeps today's fee
- **WHEN** a Wholesale game from before milestone 2 is loaded with an exchange of the player's in a city without a
  public exchange
- **THEN** a member on a 100G port pays today's member fee

#### Scenario: Premium earns more per member and keeps fewer
- **WHEN** the player moves its member price from market to premium
- **THEN** each member pays more from its next month, and members to which the exchange is worth less than the new
  price leave over the following months

#### Scenario: Shown at 360 px
- **WHEN** the player opens the exchange's panel or the peering policy card on a phone 360 px wide
- **THEN** the member price level, what a member pays and the member income can be read and changed without anything
  cut off, in every language

### Requirement: The exchange can be priced DE-KICKS style
The player SHALL be able to price its exchanges in one of two styles: an honest list price, or DE-KICKS style, the
way the DE-KICKS Group prices its own exchanges. DE-KICKS style gives each member a personalised quote (bigger
members pay more), enrols members in add-ons from time to time and raises prices once a year ("harmonisation"), up to
a cap. Each member weighs the whole bill, and every add-on and harmonisation lowers its mood.

#### Scenario: More money per member
- **WHEN** the player switches its exchange from list price to DE-KICKS style at the same level
- **THEN** each member's monthly bill is at least what it paid before, and the log announces add-ons and yearly
  harmonisations as they come

#### Scenario: Bigger members pay more
- **WHEN** a large and a small network are members of the same DE-KICKS-style exchange on the same port
- **THEN** the large one's quote is higher

#### Scenario: The bill catches up
- **WHEN** an exchange has run DE-KICKS style for a few years
- **THEN** its members' moods are lower than under the list price, and price hunters and touchy members have left
  before loyal ones

#### Scenario: Back to honest
- **WHEN** the player switches back to the list price
- **THEN** from the next month every member pays the list price for its port at the chosen level, with no add-ons

### Requirement: The public exchange answers by cutting its port price
When members of a public exchange join the player's exchange in the same city, that public exchange SHALL cut its
port price there by a step after a few such losses within a year, up to a largest cut, and ease it a step a year once
a year passes with no new loss. A network that joins again within a year of leaving is no new loss. The cut lowers
the city's going rate, so the player's member price at every level and the player's own port there cost less.

#### Scenario: The public exchange fights back
- **WHEN** several members of a city's public exchange join the player's exchange there within a year
- **THEN** the public exchange cuts its port price by one step, the log, the exchange's panel and the market window
  name the exchange, the step and since when, and the player's members there pay less from their next month

#### Scenario: A deepest cut
- **WHEN** the public exchange keeps losing members to the player's exchange
- **THEN** its cut stops at the largest step

#### Scenario: Peace
- **WHEN** a year passes with no member lost to the player's exchange
- **THEN** the public exchange's cut eases by one step

#### Scenario: Coming back is no new loss
- **WHEN** a network leaves the player's exchange and joins it again within a year
- **THEN** the public exchange counts no new loss

#### Scenario: Other cities untouched
- **WHEN** a public exchange in one city cuts its port price
- **THEN** port prices and member prices in every other city are unchanged

### Requirement: Members and their money are shown
In a Wholesale game the player's exchange's panel SHALL list its members with their port, what each pays a month and
since when, and mark members that are thinking of leaving; the market window SHALL show the member income of every
exchange of the player's and any running cut of a public exchange next to one. All of it works at 360 px wide and in
every language.

#### Scenario: Reading the exchange
- **WHEN** the player opens the panel of its own exchange in a Wholesale game
- **THEN** it lists each member with its port, its monthly bill and its join date, and says which members find it too
  dear

### Requirement: The exchange market is seeded and saved
Every join, departure, add-on, harmonisation and cut SHALL depend only on the game's seed, the day and the player's
moves, and add no draw to the classic game's random stream. Members, their join dates, the price level and style, the
DE-KICKS-style extras and the public exchanges' cuts survive saving and loading; damaged values are repaired on load.

#### Scenario: Same seed, same members
- **WHEN** two Wholesale games with the same seed are played with the same moves
- **THEN** the same networks join and leave the player's exchanges on the same days and pay the same bills

#### Scenario: A damaged save
- **WHEN** an imported save holds a price level out of range, a harmonisation over its cap, or a cut for an exchange
  that does not exist
- **THEN** the game loads with the level and harmonisation clamped and that cut dropped
