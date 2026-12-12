# transit-price-map Specification

## Purpose
In a Wholesale game the player needs to see what transit sells for and where, so that a dear region reads as an
invitation to build there. This capability covers the map's price view, the city panel and the market window.

## Requirements

### Requirement: The map has a price view
A Wholesale game SHALL offer a price view of the world map, switched on and off with one control. While it is on,
every city shows its street price (that of a 10 Gbps buyer) as a colour on one scale from cheap to dear, with a legend that names both ends in
dollars per Gbps. Cities where the player sells transit are marked.

#### Scenario: Switching the view on
- **WHEN** the player switches the price view on
- **THEN** cities are coloured by street price, a legend shows the cheapest and the dearest price, and the tubes and
  POPs stay visible

#### Scenario: Switching it off
- **WHEN** the player switches the price view off
- **THEN** the map looks as it did before

#### Scenario: Not in a classic game
- **WHEN** the game is not a Wholesale game
- **THEN** there is no price view control

### Requirement: The price view never relies on colour alone
A city's street price SHALL also be readable as a number: on the city when the map is zoomed in, and for any city
by selecting it.

#### Scenario: Reading a price
- **WHEN** the price view is on and the player selects a city
- **THEN** the city's panel states its street price in dollars per Gbps a month

### Requirement: The city panel says what transit sells for there
In a Wholesale game the Transit tab of a city SHALL state the street price, the player's price there, how many
networks in that city could buy, and how many already do. Where the player has no POP it says what a POP there
could sell at.

#### Scenario: A city with a POP
- **WHEN** the player opens the Transit tab of a city with a POP
- **THEN** it shows the street price, the player's price, the count of possible buyers and the count of customers

#### Scenario: A city without a POP
- **WHEN** the player opens the Transit tab of a city without a POP
- **THEN** it shows the street price and the count of networks that could buy if the player were there

### Requirement: One market window gathers the carrier game
A Wholesale game SHALL have a market window, reached from the Deals tab, that holds: the wholesale rule; the peering
policy with its bar; the player's transit customers with city, Gbps, price and term; the size of the player's
customer cone; and the dearest cities where the player has no POP, each with a way to go there on the map.

#### Scenario: Changing the rule in the window
- **WHEN** the player changes the wholesale rule in the market window
- **THEN** the quoted prices in the window update at once

#### Scenario: Where to go next
- **WHEN** the player opens the list of dearest cities without a POP and picks one
- **THEN** the map goes to that city

#### Scenario: The cone
- **WHEN** the player has transit customers
- **THEN** the window says how many networks are reached through customers and what share of traffic they stand for

### Requirement: Everything works on a phone
The price view control, the legend, the city panel's lines and the market window SHALL be usable at 360 px wide, in
portrait and landscape, with the market window as a bottom sheet.

#### Scenario: Phone, portrait
- **WHEN** the game runs 360 px wide and the player opens the market window
- **THEN** it opens as a bottom sheet, nothing is cut off sideways, and every control can be tapped

### Requirement: Transit customers show among the customers
A transit customer SHALL appear in the customer lists and overviews with the other customers, named as the network
it is, with a way to open that network's panel. The network's own panel says that it is the player's customer and
since when.

#### Scenario: From the customer to the network
- **WHEN** the player selects a transit customer in the customers overview
- **THEN** the network's panel can be opened from it, and that panel names it as a transit customer

### Requirement: Every new text is translated
Every text this capability adds SHALL exist in English and in each of the game's other languages.

#### Scenario: Another language
- **WHEN** the game runs in any of its languages
- **THEN** the price view, the city panel's lines and the market window show no English fallback and no bare label
