# wholesale-mode Specification

## Purpose
Wholesale is the opt-in game option that turns the carrier game on: named networks buy transit from the player and
the peering policy has consequences. This capability says how it is chosen and what it leaves untouched.

## Requirements

### Requirement: Wholesale is chosen when a Normal game starts
The game SHALL offer Wholesale among the challenge options of a Normal game on the title screen. It is chosen before
the game starts, shown wherever the game lists its options, and cannot be turned on or off afterwards.

#### Scenario: Starting a Wholesale game
- **WHEN** the player ticks Wholesale under the challenge options and starts a Normal game
- **THEN** the new network is a Wholesale game and its rules summary names Wholesale

#### Scenario: The option is locked
- **WHEN** a game is running
- **THEN** nothing in the game lets the player switch Wholesale on or off for that network

#### Scenario: Other kinds of game do not offer it
- **WHEN** the player starts a sandbox, a puzzle, a scenario or the weekly challenge
- **THEN** Wholesale is not on offer and the game is not a Wholesale game

#### Scenario: A Hyperscaler game ignores Wholesale
- **WHEN** a game started with Wholesale picks the Hyperscaler charter
- **THEN** no transit prospect or transit customer ever appears, and the peering policy works as in a classic game

### Requirement: Games without Wholesale are unchanged
A game that is not a Wholesale game SHALL behave exactly as before this change: the same offers, the same peering
sessions, the same routing, prices and results for the same seed and the same moves.

#### Scenario: A classic game plays the same
- **WHEN** a seeded On-call game without Wholesale is played with the same moves as before this change
- **THEN** every day's cash, customers, offers and traffic are identical

#### Scenario: An old save loads as it was
- **WHEN** a save made before this change is loaded
- **THEN** it loads, it is not a Wholesale game, and its downstream ISP customers and offers are kept

### Requirement: Wholesale replaces the made-up downstream ISPs
In a Wholesale game the offer generator SHALL never produce the made-up downstream ISP kinds (the downstream ISP and
the Brazilian provedor). Every customer that buys IP transit as a network is one of the named networks on the map.
All other customer kinds keep arriving as before.

#### Scenario: No made-up ISP is offered
- **WHEN** a Wholesale game runs for several years at any level
- **THEN** no offer and no customer is a made-up downstream ISP or provedor

#### Scenario: Other customers still come
- **WHEN** a Wholesale game reaches the level that brings enterprise, hosting and streaming customers
- **THEN** those offers appear as they do in a classic game

### Requirement: Wholesale state survives saving and loading
A Wholesale game SHALL keep its wholesale settings, transit customers and open prospects across save, export and
import. State that names an unknown or merged network, or holds values out of range, is repaired on load rather than
breaking the game.

#### Scenario: Save and reload
- **WHEN** a Wholesale game with transit customers and a changed wholesale rule is saved and loaded again
- **THEN** the customers, their terms and the rule are the same

#### Scenario: A damaged save is repaired
- **WHEN** an imported Wholesale save lists a transit customer whose network no longer exists
- **THEN** the game loads, that customer is dropped and everything else is kept

### Requirement: Wholesale is played alone
A Wholesale game SHALL follow the rule the other challenge options follow: it cannot join multiplayer.

#### Scenario: Multiplayer is closed to it
- **WHEN** the player opens multiplayer from a Wholesale game
- **THEN** the game says challenge options are played alone and names Wholesale
