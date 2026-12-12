# Research: home broadband economics (for `v3-broadband-access`)

Collected 2026-12-12 from public pages only. "Search summary" means the number came from a search engine's summary of
the page and the page itself was not opened: treat it as likely but unchecked. "Anecdotal" means a blog, forum or
unsourced analyst remark. Currency as published.

## 1. Revenue: ARPU per home per month

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| $73.08 | Comcast domestic broadband ARPU, Q4 | US | 2025 | [Broadband Breakfast: Comcast down 181,000 subs](https://broadbandbreakfast.com/comcast-down-181-000-broadband-subs-in-line-with-expectations/) | search summary |
| +1.1% y/y | Comcast broadband ARPU growth, "next big growth obstacle" | US | 2025 | [Fierce: Comcast ARPU](https://www.fierce-network.com/broadband/comcast-arpu-next-big-growth-obstacle) | search summary |
| $79.72 | Cable One residential data ARPU, Q4 | US | 2024 | [Cable One Q4 2024 release](https://www.silicon.co.uk/press-release/cable-one-reports-fourth-quarter-and-full-year-2024-results) | search summary |
| ≈AUD 90–100 retail, ≈AUD 50 wholesale | Australian home bill and the national wholesaler's cut | AU | 2025–26 | already in the game (`AU_ARPU`, `AU_WHOLESALE` comment, `10-economy.js`) | game's own sourcing |
| ₱1,450 (≈US$25) | Philippine incumbent's home bill | PH | 2025 | already in the game (`PH_ARPU` comment) | game's own sourcing |

Rule of thumb used below: US $55–80, Western Europe €25–40, emerging markets $10–30 per home a month.

## 2. Churn

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| 1.1% a month | BT Consumer broadband churn, "stable" | UK | 2026 | [ISPreview, BT trading update](https://www.ispreview.co.uk/?p=44659) | search summary |
| −90 bp y/y, "three-year low" | Altice USA annualised broadband churn | US | Q1 2025 | [Altice USA Q1 2025 release](https://www.businesswire.com/news/home/20250508196852/en) | search summary |
| ≈40% lower | Charter: churn of internet customers who also take mobile vs those who do not | US | 2025 | [Charter Q3 2025 call](https://www.fool.com/earnings/call-transcripts/2025/10/31/charter-q3-2025-earnings-call-transcript/) | search summary |
| "historically low" | Charter internet churn incl. non-pay | US | 2025 | same | search summary |

Rule of thumb: 1.0–1.5% a month (12–18% a year) for cable and telco broadband, lower on fibre and for bundles;
about a 6–8 year average customer life.

## 3. Winning a home: acquisition and connection

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| $600–830 | Drop and install to connect a paying FTTH customer | US | 2024 | [ipcarrier blog, citing Cartesian/FBA](https://ipcarrier.blogspot.com/2024/02/private-equity-overbuilder-and-telco.html) | anecdotal (second-hand) |
| $210–800 a year | Operating plus marketing cost per FTTH customer | US | 2024 | same | anecdotal |
| "elevated subscriber acquisition spending across the industry" | Altice USA on competition for price-sensitive homes | US | Q3 2025 | [Altice USA Q3 2025 call](https://allmind.ai/earnings/event/2816597) | search summary, qualitative |
| ₹293–396 per gross add | Indian mobile SAC (commission), for scale only | IN | FY25–26 | [TelecomLead CAC 2026](https://telecomlead.com/5g/telecom-customer-acquisition-cost-2026-jio-airtel-vi-verizon-and-att-compared-128000) | analyst (Jefferies, Motilal Oswal) |

US cable and telco operators do not publish a cost per gross add. Combining the connect cost above with
marketing, commissions and promotional months, a common industry estimate is a few hundred dollars per gross add,
which is 4–10 months of ARPU (anecdotal; see the open gap below).

## 4. Building the access network: cost per home passed and connected

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| $1,000–1,100 per passing | Frontier FTTH build, CEO estimate | US | 2023–24 | [Light Reading: Frontier 10M FTTP by 2025](https://www.lightreading.com/opticalip/fttx/frontiers-fiber-frenzy-10m-fttp-locations-by-end-of-2025/d/d-id/771336) | search summary |
| $900–1,000; wave 1 $500–600 | Frontier, chief network officer; first 600k homes | US | 2021–22 | [Telecompetitor](https://www.telecompetitor.com/chief-network-officer-details-frontier-fiber-first-strategy/) | search summary |
| $1,600–2,600 per home passed | Underground FTTH | US | 2024 | [ipcarrier blog, citing Cartesian](https://ipcarrier.blogspot.com/2024/02/private-equity-overbuilder-and-telco.html) | anecdotal |
| £250–350 per premises (≈£280–300 lately) | Openreach FTTP build cost per premises passed | UK | 2024–25 | [ISPreview Jan 2024](https://www.ispreview.co.uk/?p=36807), [ISPreview Jan 2025, Scotland £300](https://www.ispreview.co.uk/index.php/2025/01/openreach-expand-fttp-broadband-to-half-of-scotland-1-45-million-premises.html) | search summary |
| < €100 per premises | Spain, much of Eastern Europe (ducts, aerial) | EU | 2024 | [Omdia, FTTH Conference Berlin](https://omdia.tech.informa.com/om121943/ftth-conference-berlin-interest-in-fiber-in-europe-remains-high) | search summary |
| several thousand £ | Rural premises | UK | — | [ISPreview, FTTH Council's R. Kelly](https://www.ispreview.co.uk/?p=13780) | search summary |
| $500–1,000 per home passed | FTTH investment, vendor rule of thumb | global | 2024 | [Nokia](https://www.nokia.com/asset/f/213480) | vendor |
| AUD 4,395 FTTP greenfield; ≈AUD 2,800 FTTN→FTTP | NBN cost per premises (Senate Estimates) | AU | c. 2017 | [iTnews: FTTC at $2,800](https://www.itnews.com.au/news/nbn-co-puts-initial-fttc-cost-at-2800-per-premises-453855) | search summary, old |
| AUD 840–11,156 per premises | NBN "area switch" quotes, by distance from the node | AU | c. 2018 | [iTnews](https://www.itnews.com.au/news/nbn-co-asks-11k-per-premises-in-area-switch-upgrade-498566) | search summary, old |
| ≈622,000 remaining FTTN premises | NBN to move the rest of FTTN to (mostly) FTTP | AU | Jan 2025 | [DITRDCSA, SAU policy notice Nov 2025](https://www.infrastructure.gov.au/sites/default/files/documents/special-access-undertaking-nbn-transformation-projects-government-policy-project-notice-2025-12-november-2025-pdf.pdf) | government |

## 5. Take-up after passing

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| 269 M homes passed, 53% take-up | FTTH/B in the EU39 | EU | Sep 2024 | [FTTH Council Europe, Market Panorama 2025](https://www.ftthcouncil.eu/resources/all-publications-and-assets/2358/european-ftth-b-market-panorama-2025) | industry body |
| 50% | Take rate assumed in a US FTTH business case | US | 2024 | [ipcarrier blog](https://ipcarrier.blogspot.com/2024/02/private-equity-overbuilder-and-telco.html) | anecdotal |

Rule of thumb: an overbuilder reaches 15–25% of passed homes after a year and 35–50% after four to five years;
an incumbent replacing its own copper reaches more, because it migrates its existing customers.

## 6. Upgrades: generations and their cost

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| ≈$100 per passing, $5.5 bn over ~55 M passings | Charter "network evolution" (high split, 1.2→1.8 GHz, DOCSIS 4.0 on part) | US | 2022–24 | [Light Reading](https://www.lightreading.com/cable-technology/docsis-4-0-network-upgrade-costs-should-be-reasonable-charter-cfo), [Next TV](https://www.nexttv.com/news/charter-outlines-a-relatively-cheap-dollar55-billion-10g-network-upgrade-plan-but-wall-street-is-unimpressed) | search summary |
| ≈$200 per passing | Comcast's DOCSIS 4.0 pledge; Cable One ≈$200 per household | US | 2022–23 | [Light Reading: Cable One $200](https://www.lightreading.com/cable-tech/cable-one-pins-docsis-40-network-upgrades-at-$200-per-household/d/d-id/784744) | search summary |
| $180; $200–300; bear case $400–600 | Analysts' DOCSIS 4.0 cost per home passed | US | 2022–23 | [Light Reading: $180](https://www.lightreading.com:443/cable-technology/analysts-peg-docsis-4-0-network-upgrade-costs-at-180-per-home-passed) | analyst |
| +2–3% (combo PON) to +20–30% | XGS-PON vs GPON capex; the fibre plant is the same, only optics and ONTs change | global | 2024 | [Adtran blog](https://www.blog.adtran.com/en/taking-the-big-step-in-ftth-innovation), SCTE Broadband May 2024 | vendor / trade press |
| no OLT replacement | KPN's GPON→XGS-PON: line cards already did both | NL | 2024 | [Nokia asset](https://www.nokia.com/asset/f/213480) (search summary) | vendor |

Generations, in the order a player meets them (deployment years for scale):

| Game generation | Real technology | Top sold speed | Real deployment | Upgrade from the one before |
| --- | --- | --- | --- | --- |
| 0 Copper | ADSL2+ | ~16–24 Mbps | 2005–2012 | — |
| 1 Street cabinet / cable | VDSL2 (FTTC), DOCSIS 3.0 | 50–250 Mbps | 2010–2018 | cabinets/nodes deeper: mid |
| 2 Gigabit | GPON (2.5G shared by 32–64), DOCSIS 3.1 | 1 Gbps | 2016– | copper→fibre: a new build; cable: ≈$100 |
| 3 Multi-gig | XGS-PON (10G), DOCSIS 4.0 | 2–8 Gbps | 2021– | fibre: optics only; cable: $100–300 |
| 4 Tomorrow | 25G/50G-PON | 10–25 Gbps | 2024– (first) | optics only |

## 7. Busy-hour traffic per home and its growth

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| 2.74 → 2.84 → 3.01 → 3.12 Mbps | NBN capacity (CVC) bought per user for the 7–11 pm busy hour | AU | Jun 2021 → Jun 2023 | [ACCC Wholesale Market Indicators](https://www.accc.gov.au/by-industry/telecommunications-and-internet/national-broadband-network-nbn-access-regulation/nbn-wholesale-market-indicators-report/previous-reports) | search summary |
| 585.8 → 664.2 GB/month (+13.4%) | US average home usage, Q2 2024 → Q2 2025 | US | 2025 | [Advanced Television: OpenVault Q2 2025](https://www.advanced-television.com/2025/08/21/openvault-historic-shift-in-qoq-broadband-usage) | search summary |
| 767.4 GB/month (+9.9% y/y) | US average home usage, Q4 | US | 2025 | [TV Technology: OpenVault Q4 2025](https://www.tvtechnology.com/infrastructure/ip-networking/broadband-usage-jumps-by-9-9-percent-in-q4) | search summary |

Rule of thumb: 3–4 Mbps per home in the evening peak (2023–25), growing 8–15% a year (it was 25–30% a decade
ago). So **1 Gbps of busy-hour traffic ≈ 250–330 homes**, the figure the coordinator's note uses (≈250 × $40 ≈
$10k a month per Gbps). Usage grows a few times faster than ARPU, which is nearly flat.

## 8. Opex per home

| Number | What | Where | Year | Source | Quality |
| --- | --- | --- | --- | --- | --- |
| $210–800 a year | Operating and marketing cost per FTTH customer | US | 2024 | [ipcarrier blog](https://ipcarrier.blogspot.com/2024/02/private-equity-overbuilder-and-telco.html) | anecdotal |

Rule of thumb (anecdotal, operator presentations): network operations, care and billing 10–20% of ARPU; fibre
has markedly fewer faults and truck rolls than copper, the usual argument for switching copper off.

## 9. Mapping to the game's money

- The game charges `EYE_RATE` = 150 per Gbps of served home demand a month. At ≈250 homes per Gbps that is 0.60 per
  home against a real $50–75 (US) or €25–40 (EU): **broadband money runs at about 0.01 of real dollars**, against
  ≈0.05–0.06 for transit (`price-research.md`). The difference stands for everything the game does not model: the
  access network, acquisition, care, power and overhead.
- The game fills a city in one to two game years (seeded On-call, Frankfurt, the F2 build: 18 Gbps at launch, 30
  at day 30, 64 at day 90, ≈110 at day 365, then limited by the 10G port). Real take-up takes five to ten years. So
  one-time costs, which real operators spread over a 6–8 year customer life, are divided by about five; monthly
  costs keep their real share of ARPU.
- In months of ARPU (real), the anchors the proposal uses: connect 3–6 (≈$200–400 on a $70 bill: CPE plus a
  truck roll), marketing 4–8, build 12–25 per home passed (Openreach's £300 on a £30 bill is 10; Frontier's
  $1,050 on $65 is 16), electronics upgrade 1.5–4 per home passed (Charter $100, Comcast $200, XGS-PON optics),
  care 0.10–0.20 a month, churn 1.0–1.5% a month.

## 10. Gaps

- No US operator publishes a cost per gross add; the 4–10 months figure is an industry rule of thumb, not sourced.
- No 2024–26 ACCC busy-hour-per-user figure found (the series stops in these results at 3.12 Mbps, June 2023).
- Opex per subscriber is almost never broken out; only the blog estimate above.
- No published cohort take-up curve was opened (Frontier and AT&T show them in investor decks).
- Most numbers above come from search summaries of trade press; before balance is final, the four that set
  constants (Openreach build cost, Frontier passing cost, Charter/Comcast upgrade cost, BT churn) should be read at
  the source.
