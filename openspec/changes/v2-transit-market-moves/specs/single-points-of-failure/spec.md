# Spec Delta

## Purpose

Found in agent playtests: one fibre cut cancelled every business customer at a POP within three days, with no warning
beforehand that the POP hung on that one link. The rule stays; the game now shows, in every game, which links alone
connect a part of the network and what hangs on them, before a cut makes the point.

## ADDED Requirements

### Requirement: A link that alone connects POPs is named with what hangs on it
The game SHALL find every link whose loss alone would cut POPs off from the rest of the network (links that share a
trench count as one) and show, for each POP behind it, its business customers with their revenue a month and its
broadband users: in the POP's city panel, with a way to the link and to add a second one, in the link's panel, and in
the hot spots lists of the NOC and the game server. How customers react to outages does not change.

#### Scenario: A POP on one link
- **WHEN** Amsterdam's only link to the network is Frankfurt–Amsterdam and Amsterdam has 7 business customers
- **THEN** Amsterdam's city panel says one cut on that link cuts it off, with the 7 customers and their revenue a
  month, and offers the link and a second link

#### Scenario: Two links in one trench
- **WHEN** Amsterdam has two links to Frankfurt that share a trench
- **THEN** the warning still shows

#### Scenario: Fixed
- **WHEN** the player adds a link from Amsterdam to Brussels
- **THEN** the warning is gone

### Requirement: The warning works on a phone and is not noise
The city panel's warning SHALL read in full at 360 px wide, in portrait and landscape, in every language, as part of
the bottom sheet. The log SHALL carry one notice when a POP with business customers first comes to hang on one link,
not again until that is fixed, in a category the notification settings can quiet. Nothing new is drawn on the map.

#### Scenario: Once in the log
- **WHEN** a second business customer signs at a POP that already hangs on one link
- **THEN** no new notice is logged for that POP

#### Scenario: A phone
- **WHEN** the game runs 360 px wide and the player opens Amsterdam's city panel
- **THEN** the warning, its numbers and its buttons fit without scrolling sideways
