# Spec Delta

## Purpose

In a Wholesale game peering can end on purpose, from either side. This capability covers big networks depeering the
player when the traffic no longer fits their policy, the player depeering one network to make it buy, and the
per-network exceptions the player makes to its own policy.

## ADDED Requirements

### Requirement: Big networks depeer when ratio or volume drift
A large network with a selective or restrictive policy that peers with the player SHALL give notice of depeering when
the traffic ratio between them runs well past what its policy accepts, or the traffic falls well under its minimum.
A restrictive Tier 1 accepts 2:1, as published Tier 1 policies usually ask, a selective carrier 4:1. Small or open
networks never depeer the player.

#### Scenario: A content-heavy player meets a restrictive Tier 1
- **WHEN** well over a third of the player's traffic is content and a restrictive Tier 1 peers with the player
- **THEN** that Tier 1 gives notice; an eyeball-heavy player keeps peering with it

#### Scenario: The ratio drifts
- **WHEN** the player sends a large selective network far more traffic than it sends back, well past its ratio
- **THEN** that network gives notice that it will end peering with the player

#### Scenario: Not for a small swing
- **WHEN** the ratio is just over the network's limit
- **THEN** nothing happens

#### Scenario: Open networks stay
- **WHEN** the ratio with an open network drifts far
- **THEN** it keeps peering

### Requirement: A depeer comes with notice and can be avoided
A notice SHALL say which network, why, the ratio or traffic it wants and the day peering ends, about a month ahead,
in the log and the market window. If the traffic fits the network's policy again at its next decision before that
day, the notice is withdrawn.

#### Scenario: Fixing it in time
- **WHEN** the player brings the ratio back within the network's limit before the notice runs out
- **THEN** the notice is withdrawn and peering continues

#### Scenario: The notice runs out
- **WHEN** the notice runs out with the ratio still far off
- **THEN** the exchange sessions with that network end and its traffic goes over what is left

### Requirement: A depeer covers PNIs too
When a network depeers the player, a PNI with it SHALL go dark: it carries no traffic and costs nothing while the
dispute lasts, stays in the player's list marked as depeered with the end date, and comes back on its own when the
dispute ends.

#### Scenario: The PNI goes dark
- **WHEN** a network with a PNI to the player depeers
- **THEN** that PNI carries no traffic, is not billed, and its row says depeered until a date

#### Scenario: Peace again
- **WHEN** the dispute's end date passes
- **THEN** the PNI carries traffic and is billed again, and the exchange sessions the policy allows come back

### Requirement: The player can depeer one network
In a Wholesale game the player SHALL be able to depeer a single network that buys transit, from its panel, after a
preview of the traffic that would move to transit and its rough cost. Its sessions end and its PNIs go dark as in a
dispute. It then reacts by its personality: it may ask to buy transit, or hold a grudge, which raises the price at
which it would buy.

#### Scenario: Depeering to sell
- **WHEN** the player depeers a price hunter whose transit the player's offer beats
- **THEN** its sessions end and it becomes a transit prospect at its next decision

#### Scenario: Depeering a touchy one
- **WHEN** the player depeers a touchy network
- **THEN** its sessions end and it holds a grudge: until the grudge ends it buys from the player only at a price that
  beats its loyalty and the grudge together

#### Scenario: Not the networks that buy from nobody
- **WHEN** the player opens the panel of a Tier 1 or a content network
- **THEN** there is no depeer action for it there

### Requirement: Exceptions are the player's and can be taken back
The player's per-network exceptions (a network let in despite the policy, or one depeered despite it) SHALL be listed
in the market window, each with a way to take it back. Taking one back restores what the policy says, and the
exceptions survive saving and loading.

#### Scenario: Listing exceptions
- **WHEN** the player has let one network in and depeered another
- **THEN** the market window lists both with the day each was made and a way to undo it

#### Scenario: Undoing a depeer
- **WHEN** the player takes back a depeer of a network, with or without a grudge
- **THEN** that network peers again as the policy allows
