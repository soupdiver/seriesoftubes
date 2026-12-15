# Spec Delta

## Purpose

Milestone 2, part two. No all-or-nothing edges: a bar a network or the game once found met keeps holding until the
numbers fall clearly under it, as peering desks judge sustained traffic and not one moment. This extends the fix for
peering offers that flapped at a network's minimum (a selective or PNI-only network that said yes keeps saying yes
until the traffic falls 10% under its bar) to the other edges found.

## ADDED Requirements

### Requirement: A network that said yes keeps saying yes
A selective network's exchange and PNI minimum, and a PNI-only network's minimum, SHALL hold once the player's traffic
met them at a day's end: the network keeps accepting until the traffic falls 10% under its bar. The same held bar
decides when a network asks the player on its own for peering or a PNI in a Wholesale game.

#### Scenario: Just under the bar after meeting it
- **WHEN** a selective network wants 40 Gbps for a PNI, found the player's traffic big enough yesterday, and today it
  is 39.9 Gbps
- **THEN** a PNI order to it is accepted

#### Scenario: Never met
- **WHEN** the same network has never found the traffic big enough and it is 39.9 Gbps
- **THEN** the order is refused with the traffic it wants

#### Scenario: A network's own request
- **WHEN** in a Wholesale game a network's traffic with the player once passed its PNI minimum and now sits 5% under it
- **THEN** at its monthly decision it may still ask for a PNI

### Requirement: The Tier 1 club holds a member
Once the Tier 1 club let the player in at a day's end, it SHALL keep the player in while each of its counts stays
within 10% of its bar (9 POPs, 1,350 Gbps served, 18 sessions and customers) with POPs on three continents, so an
outage does not stop the player ordering or enlarging a PNI with a Tier 1. This holds in every game.

#### Scenario: An outage during an augment
- **WHEN** a club member serving 1.6 Tbps loses a link and serves 1.4 Tbps for a week, and orders a bigger PNI with a
  Tier 1
- **THEN** the order is accepted

#### Scenario: Really smaller
- **WHEN** the same network falls to 1.2 Tbps served
- **THEN** Tier 1s refuse new and bigger PNIs and say what the club misses

### Requirement: The player's rank for the policy does not flap
In a Wholesale game the rank the peering policy reads (who pays all of a shared PNI, and which networks "Only on my
exchange" reaches when it is set to the networks the player outranks) SHALL hold Tier 2 once reached at a day's end
while the counts stay within 10% of the Tier 2 bar. The tier the game shows is not changed by this.

#### Scenario: A session lost for a day
- **WHEN** a Wholesale Tier 2 player under "Only on my exchange" for the networks it outranks drops from 15 to 14
  sessions for a day
- **THEN** no public session ends or comes back because of it

### Requirement: Edges that already hold stay as they are
Ratio and volume disputes SHALL keep their margin between giving notice and withdrawing it, paid peering networks'
free level SHALL keep holding because levels never fall, and decisions made once a month (a transit prospect's
service, reach and room) SHALL stay decisions, not held states.

#### Scenario: A ratio at the line
- **WHEN** the ratio with a big network sits just over its limit
- **THEN** nothing happens, as before
