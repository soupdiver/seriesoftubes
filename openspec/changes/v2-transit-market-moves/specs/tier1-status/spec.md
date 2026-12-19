# Spec Delta

## Purpose

Milestone 2, part two. In a Wholesale game Tier 1, the game's main goal, is a state the player reaches and holds, not a
one-day check: it asks for the Tier 1 PNIs, the whole internet without transit, little traffic over transit and good
service, held for a month, and forgives brief lapses. The game says how far the player is. Holding it brings customers who sign
only with a Tier 1 carrier, as government, bank and stock exchange tenders ask.

## ADDED Requirements

### Requirement: Tier 1 is held for a month at a service level
In a Wholesale game the player SHALL become Tier 1 when, for 30 days, every day ends with a working PNI to every Tier 1
(not dark in a dispute), every network reached without transit, at most 2% of the traffic leaving the network over
transit, and at least 97% of the traffic served. Reaching it is the win, as before. Classic games, Hyperscaler games
and Multimode keep their rule.

#### Scenario: The reckless click
- **WHEN** a Wholesale player with every Tier 1 PNI cancels every transit port at once and its network then serves 79%
  of its traffic
- **THEN** it does not become Tier 1, and the game says the network serves too little

#### Scenario: The careful plan
- **WHEN** a Wholesale network keeps PNIs to every Tier 1, reaches everyone without transit, sends 1% of its traffic
  over a few backup ports and serves 99% for 30 days in a row
- **THEN** it becomes Tier 1 on the thirtieth day and the win fires

#### Scenario: A classic game
- **WHEN** a game without Wholesale cancels its last transit port with every Tier 1 PNI up and everyone reached
- **THEN** it is Tier 1 at once, as before

### Requirement: A city is transit-free when transit carries little of its traffic
In a Wholesale game a city SHALL count as transit-free when transit carries at most 5% of the traffic leaving the
network there, or under 1 Gbps. The count is shown where the game says how far Tier 1 is, and it is the measure the
transit setting works through; Tier 1 itself asks for the network's share.

#### Scenario: A backup port does not count against a city
- **WHEN** a city keeps a transit port set to backup only that carries nothing on a normal day
- **THEN** the city counts as transit-free

### Requirement: Brief lapses are forgiven
Once the player holds Tier 1, days that miss a condition SHALL cost nothing while there are at most 14 of them in a
row; past that, the player is no longer Tier 1 and must hold it 30 days again, and the win stays. While working
towards Tier 1, a day that misses pauses the count, and more than 14 such days in a row start it again.

#### Scenario: A fibre cut
- **WHEN** a Tier 1 network loses a link for five days and serves 93% meanwhile
- **THEN** it stays Tier 1, and the game says how many days of grace are left

#### Scenario: A month without
- **WHEN** a Tier 1 network's PNI to one Tier 1 is dark in a dispute for 20 days
- **THEN** on the fifteenth day it is no longer Tier 1, the game says why, and its win stays

#### Scenario: A pause on the way
- **WHEN** a network that has held the conditions for 20 days misses two days and then holds again
- **THEN** it becomes Tier 1 after ten more days

### Requirement: The game says how far Tier 1 is
In a Wholesale game the reason the player is not Tier 1 SHALL name every part still missing, with numbers: the Tier 1s
without a PNI, the networks only transit reaches, how many cities still send how much traffic over transit (naming the
biggest), the service level against 97%, and the days held out of 30; while Tier 1, the days of grace left after a
missed day. The Tier 1 card and the game server's status read show the same, and the card works at 360 px wide in
every language.

#### Scenario: Cities left
- **WHEN** a Wholesale network meets every condition but sends 6% of its traffic over transit in 12 cities
- **THEN** the reason names 12 cities, 6% of the traffic and its amount, and the three biggest cities by name

#### Scenario: Counting down
- **WHEN** the conditions have held for 18 days
- **THEN** the reason says Tier 1 comes in 12 days

### Requirement: Saves keep the held state
The days held and missed SHALL survive saving and loading, damaged values are repaired, and a Wholesale save from
before this change that has already won loads as holding Tier 1, so the label stays unless the grace rule ends it.

#### Scenario: A winner's older save
- **WHEN** a Wholesale save from before this change, with the Tier 1 win, is loaded
- **THEN** the player is Tier 1 while the conditions hold, and loses the label only after 14 days in a row without
  them

#### Scenario: A damaged save
- **WHEN** an imported save holds negative days held
- **THEN** it loads with the count at 0

### Requirement: Some customers sign only with a Tier 1
In a Wholesale game, while the player holds Tier 1 (held for 30 days, not one day's check), tenders SHALL be offered:
big, well-paid IP customers (ministries, central banks, stock exchanges) of 10 to 200 Gbps that the city can carry,
about one every 45 to 90 days, at most one open and six signed at once. Each lists the requirement "only signs with a
Tier 1 carrier"; no other offer carries it, and a game without Wholesale has none.

#### Scenario: A held Tier 1 gets a tender
- **WHEN** a Wholesale player has held Tier 1 for a month
- **THEN** a tender appears in Deals within the next month, in a city where the player has a working POP, with the
  Tier 1 requirement met and shown

#### Scenario: Not yet Tier 1
- **WHEN** a Wholesale network meets every Tier 1 condition today but has held them for 20 days
- **THEN** no tender is offered

#### Scenario: The label goes while an offer waits
- **WHEN** a tender offer is open and the player stops being Tier 1
- **THEN** the offer is withdrawn the same day

#### Scenario: A classic game
- **WHEN** a game without Wholesale reaches Tier 1
- **THEN** no tender is ever offered

#### Scenario: Never from the sales desk
- **WHEN** a held Tier 1 has the sales desk and its automation working
- **THEN** they never sell a tender, and random offers never carry the Tier 1 requirement

### Requirement: Tender customers leave only after a cure period
When the player stops being Tier 1, its tender customers SHALL be told once, by name, the day they will re-tender, 90
days later; until then they stay and pay, and their requirement shows that date. Winning Tier 1 back before then
keeps them. Past the date each leaves with a log line, without a penalty and without first losing mood over it.

#### Scenario: Losing the label
- **WHEN** a Tier 1 with three tender customers stops being Tier 1 after its 14 days of grace
- **THEN** one notice names the three and the day 90 days ahead, and all three keep paying meanwhile

#### Scenario: Won back in time
- **WHEN** the player is Tier 1 again 60 days later
- **THEN** the three tender customers stay and their requirement is met again

#### Scenario: Not won back
- **WHEN** the 90 days pass without Tier 1
- **THEN** the three leave that day, each with a line in the log, and other customers are not affected

### Requirement: Tenders are seeded and saved
Which tender comes, when, where and how big SHALL follow the game's seed and days, never chance, and the next tender's
day and the day Tier 1 was lost survive saving and loading, repaired when damaged.

#### Scenario: The same game twice
- **WHEN** the same Wholesale save is played the same way twice
- **THEN** the same tenders come on the same days

#### Scenario: A damaged save
- **WHEN** an imported save has a tender customer in a game without Wholesale, or a day Tier 1 was lost in the future
- **THEN** it loads with the tender customer gone and the lost day cleared

