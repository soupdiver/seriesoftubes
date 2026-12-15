# Spec Delta

## Purpose

In a Wholesale game peering can end on purpose, from either side. This capability covers big networks charging and
then depeering the player when the traffic no longer fits their policy (milestone 2, part two: a ratio breach costs
money first), the player depeering one network to make it buy, and the per-network exceptions the player makes to its
own policy.

## ADDED Requirements

### Requirement: Big networks charge, then depeer, when ratio or volume drift
A large selective or restrictive network that peers with the player SHALL ask for a settlement when the ratio runs
well past what its policy accepts (a restrictive Tier 1 2:1, as published Tier 1 policies usually ask, a selective
carrier 4:1), and give notice of depeering when the traffic falls well under its minimum. Small or open networks
never charge or depeer the player.

#### Scenario: A content-heavy player meets a restrictive Tier 1
- **WHEN** well over a third of what the player sends its peers is content and a restrictive Tier 1 peers with the
  player
- **THEN** that Tier 1 asks for a settlement; an eyeball-heavy player pays nothing and keeps peering with it

#### Scenario: The ratio drifts
- **WHEN** the player sends a large selective network far more traffic than it sends back, well past its ratio
- **THEN** that network asks for a settlement for the excess, and keeps peering

#### Scenario: Too little traffic
- **WHEN** the traffic between the player and a big selective network falls under half its minimum
- **THEN** that network gives notice that it will end peering, with no settlement offered

#### Scenario: Not for a small swing
- **WHEN** the ratio is just over the network's limit
- **THEN** nothing happens

#### Scenario: Open networks stay
- **WHEN** the ratio with an open network drifts far
- **THEN** it keeps peering

### Requirement: A ratio breach costs money before it costs peering
A settlement SHALL be a monthly charge for the traffic the player sends past the network's ratio, at half that
network's transit price per Gbps, priced again at each of its monthly decisions and ended when the ratio is back within
the limit. It is a cost wherever the game lists money, shown on the network's PNI rows, in its panel and in the market
window with the ratio it wants.

#### Scenario: Paying for the excess
- **WHEN** a restrictive Tier 1 that accepts 2:1 receives 3.6 Gbps for every Gbps it sends, past its tolerance
- **THEN** the player is charged every month for the Gbps over 2:1, its sessions and PNIs carry traffic as before, and
  the market window shows the settlement and the ratio wanted

#### Scenario: Back within the limit
- **WHEN** the player brings the ratio under 2:1 before the network's next monthly decision
- **THEN** the settlement ends at that decision

### Requirement: A ratio notice follows only far past the limit or a refusal
A network with a settlement running SHALL give notice of depeering only when the ratio passes three times its limit,
or when the player refuses to pay; paying again before the notice runs out withdraws it.

#### Scenario: Far past the limit
- **WHEN** the ratio passes 6:1 while a settlement runs
- **THEN** the network gives notice of depeering as in a dispute, and the settlement runs until the notice ends

#### Scenario: Refusing to pay
- **WHEN** the player refuses a settlement
- **THEN** the network gives notice the same day, and the player can still pay before the notice runs out to withdraw it

### Requirement: Content the player's own users watch stays home
What the player sends its peers SHALL count its classic content customers' traffic only past what the player's own
broadband users take from them, up to half of their traffic; content its transit customers send counts in full.

#### Scenario: Broadband and content in balance
- **WHEN** a Wholesale network's broadband users take as much traffic as its classic content customers send
- **THEN** the restrictive Tier 1s see little more traffic from it than they send, and ask for no settlement

#### Scenario: A content-only network
- **WHEN** a network with no broadband users of its own hosts the same content customers
- **THEN** the Tier 1s see that content as sent to them, as before

### Requirement: Settlements and notices come one at a time
Each big network SHALL have its own tolerance before it acts on a ratio, and across the game at most one settlement or
ratio notice starts in any seven days, so that a player whose content share grows meets the networks one after another.

#### Scenario: A growing content share
- **WHEN** the player's content share grows past what every restrictive Tier 1 tolerates within one month
- **THEN** no two of them start a settlement or a notice within the same seven days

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
