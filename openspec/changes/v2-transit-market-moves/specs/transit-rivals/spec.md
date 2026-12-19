# Spec Delta

## Purpose

In a Wholesale game the other sellers and the player's own customers answer the player's prices. This capability
covers sellers cutting their price where they lose customers, how a cut is shown, and transit customers haggling
before renewal. The street price a cut lowers, and the renewal price and departures, are in `transit-customers`.

## ADDED Requirements

### Requirement: A seller that loses customers in a city cuts its price there
When networks that bought from a seller sign with the player in one city, that seller SHALL cut its transit price in
that city by a step after a few such losses within a year, up to a largest cut. A network that signs with the player
again within a year of its last signing is not a new loss. The cut is offered to the networks
buying there, not to the player's own transit, and is named in the log.

#### Scenario: The first cut
- **WHEN** two networks that bought from the same seller sign with the player in one city within a year
- **THEN** that seller cuts its price in that city by one step and the log names the seller, the city and the cut

#### Scenario: Coming back is no new loss
- **WHEN** a transit customer leaves the player and signs again within a year of its last signing
- **THEN** its seller counts no new loss, and a network that signs again more than a year after its last signing
  counts as one

#### Scenario: A deepest cut
- **WHEN** a seller keeps losing customers to the player in a city
- **THEN** its cut stops at the largest step and goes no deeper

#### Scenario: The player's own bill
- **WHEN** a seller cuts its price in a city where the player buys transit from it
- **THEN** the player's transit bill there is unchanged

### Requirement: A running cut is shown where prices are read
Every cut that runs SHALL be shown in the city panel and in the market window, saying which seller cut, by how much
and since when. The street price it lowers is defined in `transit-customers`.

#### Scenario: The map shows it
- **WHEN** a cut runs in a city
- **THEN** the city panel and the market window say who cut, by how much and since when

### Requirement: Cuts ease when the fight is over
A cut SHALL hold for at least a year after the seller's last loss in that city and then ease one step a year, so the
street price recovers slowly where the player stops winning.

#### Scenario: Still fighting
- **WHEN** the seller lost a customer to the player in that city less than a year ago
- **THEN** its cut does not ease

#### Scenario: Peace
- **WHEN** a year passes with no new loss for a seller in a city
- **THEN** its cut there eases by one step

### Requirement: A transit customer haggles at renewal knowing its alternative
A month before its term ends, a transit customer whose best alternative beats its renewal price by more than its
loyalty SHALL ask for a lower price: its alternative, or the player's price to new networks when that is lower. The
player answers as other haggles: match, meet halfway, or let it go. Price hunters ask first; loyal networks rarely ask.
A haggle left unanswered renews at the asked price.

#### Scenario: A rival cut makes it ask
- **WHEN** a price hunter's term ends within a month and a seller in its city now sells cheaper than its renewal price
- **THEN** it asks for a lower price, shown in the Deals tab with the alternative it names

#### Scenario: It knows the player's own price
- **WHEN** the player now quotes new networks in that city less than a customer's signed price
- **THEN** a price hunter asks for the player's price to new networks

#### Scenario: Matching it
- **WHEN** the player matches the asked price
- **THEN** the customer renews at that price and its mood rises

#### Scenario: Letting it go
- **WHEN** the player lets a haggling customer go
- **THEN** the customer leaves and says it found a cheaper seller
