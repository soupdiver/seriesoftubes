# Spec Delta

## Purpose

In a Wholesale game the other sellers and the player's own customers answer the player's prices. This capability
covers sellers cutting their price where they lose customers, the street price that follows, and transit customers
haggling and leaving at renewal.

## ADDED Requirements

### Requirement: A seller that loses customers in a city cuts its price there
When networks that bought from a seller sign with the player in one city, that seller SHALL cut its transit price in
that city by a step after a few such losses within a year, up to a largest cut. The cut is offered to the networks
buying there, not to the player's own transit, and is named in the log.

#### Scenario: The first cut
- **WHEN** two networks that bought from the same seller sign with the player in one city within a year
- **THEN** that seller cuts its price in that city by one step and the log names the seller, the city and the cut

#### Scenario: A deepest cut
- **WHEN** a seller keeps losing customers to the player in a city
- **THEN** its cut stops at the largest step and goes no deeper

#### Scenario: The player's own bill
- **WHEN** a seller cuts its price in a city where the player buys transit from it
- **THEN** the player's transit bill there is unchanged

### Requirement: The street price follows the cuts
A city's street price SHALL be the lowest price a network can buy at there, cuts included. A seller that cuts meets
the cheapest seller there and goes under it by its cut, so every cut lowers the street price and the player's quotes
in that city. Where no seller has cut, the street price is what v1 defines.

#### Scenario: The margin falls where the player is strong
- **WHEN** a seller cuts its price in a city where the player sells transit
- **THEN** the street price there falls, new prospects there are quoted less, and customers there have a cheaper
  alternative to name when they haggle

#### Scenario: Other cities untouched
- **WHEN** a seller cuts its price in one city
- **THEN** the street price of every other city is unchanged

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

### Requirement: A transit customer renews at its signed price unless the price moves
A transit customer that renews without haggling SHALL keep its signed price, or pay the player's price of that day
when that is higher. A higher price is a price hike, which lowers its mood. This replaces v1's renewal at the
player's price of that day, so a customer that does not ask keeps paying what it signed for.

#### Scenario: A quiet renewal
- **WHEN** a loyal customer renews after the player deepened its undercut, without asking for less
- **THEN** it renews at its signed price

#### Scenario: A price hike
- **WHEN** the player's price on the day of renewal is above the customer's signed price
- **THEN** it renews at the higher price, if it stays, and its mood falls

### Requirement: A transit customer haggles at renewal knowing its alternative
A month before its term ends, a transit customer whose best alternative beats its renewal price by more than its
loyalty SHALL ask for a lower price: its alternative, or the player's price to new networks when that is lower. The
player answers as other haggles: match, meet halfway, or let it go. Price hunters ask first; loyal networks rarely ask.
This replaces v1's rule that transit customers do not haggle.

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

### Requirement: A transit customer leaves for a cheaper seller or after bad service
At the end of a term a transit customer SHALL leave when its best alternative beats the player's price by more than
its loyalty, when it would now peer with the player for free, or when its mood towards the player is low after bad
service. Quality-first networks leave at a higher mood than others. Each departure names its reason.

#### Scenario: Served badly
- **WHEN** a quality-first customer's POP dropped traffic for much of its term
- **THEN** it leaves at the end of the term and names the service

#### Scenario: Price hike
- **WHEN** the player's price at renewal is much higher than the customer's signed price
- **THEN** the customer's mood falls, and a touchy one holds a grudge and leaves

#### Scenario: Held to the term
- **WHEN** a cheaper seller appears in the middle of a customer's term
- **THEN** the customer keeps paying its signed price until the term ends
