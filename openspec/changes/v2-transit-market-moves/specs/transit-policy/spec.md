# Spec Delta

## Purpose

Milestone 2, part two. In a Wholesale game the player steers transit with a setting on the peering policy card instead
of cancelling ports by hand: keep it, keep it only as a backup, or go transit-free. The NOC intern carries the setting
out gradually, city by city, and puts transit back where service falls.

## ADDED Requirements

### Requirement: The policy card has a transit setting
In a Wholesale game the peering policy card SHALL have a transit setting: Keep transit (the default, as today),
Transit as backup (where peering and PNIs carry a city's traffic, its transit carries traffic only when nothing else
reaches), or Go transit-free (backup first, then cancelled). The card shows what a change would do now: the cities
that could step and the transit bill they carry. A classic game has no such setting.

#### Scenario: Choosing a setting
- **WHEN** the player of a Wholesale game picks Go transit-free on the policy card
- **THEN** the card shows how many cities could step now and the transit bill they carry, and from then on the NOC
  intern works towards it

#### Scenario: The card on a phone
- **WHEN** a Wholesale game runs 360 px wide, in portrait or landscape, and the player opens the transit row
- **THEN** its three choices and their one-line explanations can be read and picked in every language, nothing cut off
  sideways

#### Scenario: A classic game
- **WHEN** the player opens the peering policy in a game without Wholesale
- **THEN** there is no transit setting and transit works as before

### Requirement: The NOC intern moves a few cities at a time
With Transit as backup or Go transit-free, the NOC intern SHALL step at most two cities a week, the least transit
traffic first. A step moves a city's transit to backup or, under Go transit-free, cancels the backup ports, and is a
line in the intern's shift log. Under Go transit-free a city's last transit stays while some networks would be reached
only over it.

#### Scenario: One city at a time
- **WHEN** a Wholesale network with 40 cities on transit picks Go transit-free with an intern hired
- **THEN** in the first week at most two cities change, and each city's transit is backup before it is cancelled

### Requirement: Only a city that can do without transit steps
The intern SHALL step only a city that is served well with no incident in it or next to it, is linked to at least two
other POPs by links that do not share a trench, and whose PNIs, exchange ports and spare link capacity carry its
transit traffic with the intern's headroom.

#### Scenario: A city on one link keeps its transit
- **WHEN** a city that qualifies otherwise hangs on a single link, or on two links in one trench
- **THEN** the intern does not step it, and the city's panel says it needs a second link first

#### Scenario: Not while something is broken
- **WHEN** a fibre cut runs next to a city that would otherwise step
- **THEN** the intern waits until the network is whole again

### Requirement: A step that hurts is put back, and transit returns where service falls
For two weeks after a step the intern SHALL watch the city and the cities one link away. If any of them stays under
97% served for two days in a row, the step is put back and that city waits before trying again, longer after each
failure. Later, a city without working transit that stays under 90% served for three days gets transit back. Once
the player holds Tier 1, a fall that a running incident explains waits for the repair while Tier 1's grace lasts.

#### Scenario: The watch catches it
- **WHEN** a city's transit was moved to backup and a neighbouring city falls under 97% for two days in the next two
  weeks
- **THEN** the city's transit carries traffic again, the log says why, and the city is not tried again for two months

#### Scenario: Waiting longer after each failure
- **WHEN** the same city fails its watch a second time
- **THEN** it waits twice as long before the next try, never more than a year

#### Scenario: A Tier 1 rides out a cut
- **WHEN** the player holds Tier 1 under Go transit-free and a fibre cut takes one city under 90% for three days
- **THEN** the intern does not buy transit there while the cut is being repaired and Tier 1's grace lasts

### Requirement: The transit setting minds money and the player's own choices
Stepping down SHALL cost nothing; buying transit back is a job of the intern's transit order and stays within its
budget and over the cash floor, and when the floor stops it the shift log names the city that waits. Without a hired
intern nothing moves and the transit row says that the NOC intern carries it out. Going back to Keep transit returns
every port the setting moved to backup to normal; ports whose preference the player set by hand are left as they are.

#### Scenario: The cash floor holds
- **WHEN** a city needs transit back and buying it would take cash under the cash floor
- **THEN** the intern buys nothing there and the shift log says the city waits for transit

#### Scenario: No intern
- **WHEN** the player picks Go transit-free without a NOC intern
- **THEN** no transit changes, and the row says the intern carries it out, with a way to the NOC

#### Scenario: Back to Keep
- **WHEN** the player returns to Keep transit after the intern moved ten cities to backup, and had set one port to
  backup by hand before
- **THEN** the ten cities' ports are normal again and the hand-set port stays backup

### Requirement: The transit setting is seeded and saved
Every step, watch and put-back SHALL depend only on the game's seed, the day and the player's moves, and add no draw to
the classic random stream. The setting, the cities on watch or waiting, and which ports the setting moved survive
saving and loading; damaged values are repaired, and a save from before has Keep transit and no city waiting.

#### Scenario: An older save
- **WHEN** a Wholesale save from before this setting is loaded
- **THEN** its transit setting is Keep transit and nothing waits

#### Scenario: A damaged save
- **WHEN** an imported save holds an unknown transit setting and a wait for a city with no POP
- **THEN** it loads with Keep transit and without that wait
