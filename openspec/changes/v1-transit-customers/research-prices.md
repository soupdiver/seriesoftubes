# Real-world IP transit, IX, cross-connect and peering economics: numbers for calibrating the wholesale mode

Research date: 12 Dec 2026. Public pages only. Every number has its source and the year of the data.
"Anecdotal" marks forum posts and other self-reported quotes. "Snippet" marks numbers I saw only in a
search-engine summary and could not open the page to check. FX conversions (rough, for ratios only):
1 EUR ≈ 1.10 USD, 1 GBP ≈ 1.30 USD, 10.5 SEK ≈ 1 USD, 1 SGD ≈ 0.77 USD, 1 AUD ≈ 0.66 USD, 1 HKD ≈ 0.128 USD.

How to read TeleGeography (TG) numbers: "weighted median price per Mbps" of a **full port** (e.g. 10 GigE
= 10,000 Mbps), monthly, USD, excluding local access and installation. So it is the price per Mbps of a
fully committed port of that size, with the port itself included.

---

## 1. IP transit prices

### 1.1 Price by port / commit size

| Data | Number | Year of data | Source |
|---|---|---|---|
| MRC of a 100 GigE port ÷ MRC of a 10 GigE port (avg of London, Miami, Frankfurt, LA, HK, SG, São Paulo) | **6.8×** (so per Mbps, 100G ≈ 0.68 of 10G) | Q2 2024 | [TG State of the Network 2025](https://www2.telegeography.com/hubfs/LP-Assets/Ebooks/state-of-the-network-2025.pdf) |
| same ratio | 6.9× / 6.7× / "just over 7×" | 2023 / 2022 / 2021 | [SotN 2024](https://www2.telegeography.com/hubfs/LP-Assets/Ebooks/state-of-the-network-2024.pdf), [SotN 2023](https://www2.telegeography.com/hubfs/LP-Assets/Ebooks/state-of-the-network-2023.pdf), [SotN 2022](https://www2.telegeography.com/hubfs/LP-Assets/Ebooks/state-of-the-network-2022.pdf) |
| same ratio in thinner markets: Manila, Jakarta | 9.4×, 8.1× | 2026 | [TG, IP transit pricing trends in Asia (Sep 2026)](https://resources.telegeography.com/ip-transit-pricing-trends-asia) |
| MRC 400 GigE ÷ MRC 100 GigE (key US/EU cities) | **2.8×** (2024), **3.5×** (Q2 2026); carriers first signalled "at or near 4×" (2022) | 2022–2026 | [SotN 2025](https://www2.telegeography.com/hubfs/LP-Assets/Ebooks/state-of-the-network-2025.pdf), [TG IP Networks exec summary 2026](https://www2.telegeography.com/hubfs/assets/product-tear-sheets/product-page-content-samples/global-internet-geography/telegeography-global-internet-geography-executive-summary.pdf), [TG Oct 2022](https://resources.telegeography.com/price-erosion-remains-the-universal-norm) |
| 400 GigE weighted median, key US & EU cities | **$0.08/Mbps** (an earlier 2024 range: $0.07–0.08) | Q2 2026 / Q2 2024 | exec summary 2026; SotN 2025 |
| Lowest 100 GigE offers in most competitive markets | $0.06 (2021–22) → $0.05 (2024) → **$0.03** (2026) | 2021–2026 | SotN 2022/2023/2025; [TG Sep 2026](https://resources.telegeography.com/ip-transit-price-erosion-significant-regional-differences-remain) |
| Lowest 10 GigE offers | $0.09 (2021–22) → **$0.07** (2024–2026) | 2021–2026 | same |
| Implied US/EU 100 GigE weighted median | **≈ $0.09/Mbps** (derived by me: $0.08 × 4 ÷ 3.5; TG does not print the 100G figure for US/EU in text) | 2026 | derived from exec summary 2026 |
| Miami 10 GigE weighted median | ≈ $0.19 (derived: São Paulo $0.30 ÷ 1.6) | Q4 2023 | [TG, Latin America (Apr 2024)](https://resources.telegeography.com/the-reality-of-latin-american-connectivity) |
| London 10 GigE weighted median | $0.26 | ~2020 | TG data quoted in [Research ICT Solutions 2021](https://researchictsolutions.com/home/wp-content/uploads/2021/03/DRC-Bandwith-Tax-FINAL.pdf) |

Published price lists of small sellers (show how per-Mbps price falls with commit):

| Seller (where) | 100M | 1G | 10G | 100G | Burst/overage | Year | Source |
|---|---|---|---|---|---|---|---|
| IDACORE (Boise, US regional) | $1.70 | $0.60 | $0.20 | $0.111 | $2.25 / $0.80 / $0.27 (≈1.3× commit) | 2026 | [idacore.com/ip-transit](https://idacore.com/ip-transit) |
| Xenyth (NA/EU) | – | $0.199 (1G on 10G port) | $0.099 flat; 4G on 10G $0.149 | $0.075 flat; 10G on 100G $0.139 | 1.5× commit | 2026 | [xenyth.net](https://xenyth.net/products/isp/iptransit/) |
| Eranium (NL, DDoS-filtered) | – | €0.15 (1G commit, €150) | €0.095 (10G flat, €950) | 10G commit on 100G €0.15 | €0.50 / €0.35 (≈2.3–3.3×) | 2026 | [eranium.io](https://www.eranium.io/ip-transit) |
| Epiture (Tokyo) | – | $0.25 flat | $0.25 flat | quote | burst $0.35/$0.30 | 2026 | [epiture.net](https://epiture.net/pricing/ip-transit) |
| Epiture (Seoul) | $3.10 at 10 Mbps commit | – | – | – | – | 2026 | same |

Per-Mbps ratio vs a 100G commit: IDACORE 100M 15×, 1G 5.4×, 10G 1.8×; Xenyth 1G 2.7×, 10G 1.3×;
TG medians 10G ≈ 1.47×, 400G ≈ 0.80–0.88×.

Anecdotal quotes (LowEndTalk, 2026; forum shows no year, so current year): 10G from Cogent $1,000–1,500/mo,
HE $1,250/mo, cross-connect ~$500/mo ([thread](https://lowendtalk.com/discussion/216773/ip-transit-pricing));
"10G on a 10G port should be under $800 from Zayo and Cogent"; in the EU, 10G flat €950–1,500, Cogent
"10/10 flat around $150/month on special campaigns" ([thread](https://lowendtalk.com/discussion/214300/how-to-get-low-colocation-bandwidth-costs)).
So a full 10G costs roughly $0.08–0.15/Mbps to small buyers in hubs.

### 1.2 Price by region (relative multiples)

| Market | Number | Year | Source |
|---|---|---|---|
| Hong Kong / Singapore / Tokyo, 100 GigE weighted median | **$0.25 / $0.26 / $0.28**; low offers down to $0.15 | Q2 2026 | [TG Asia (Sep 2026)](https://resources.telegeography.com/ip-transit-pricing-trends-asia) |
| Taipei, 100 GigE | $0.42 = 1.6× Singapore (2.3× in 2023) | 2026 | same |
| Mumbai, 100 GigE | $0.97 = **3.7× Singapore** (9.2× in 2023; falling 35%/yr) | 2026 | same |
| Seoul, 100 GigE | **$0.82** (= 3.2× SG); only −4%/yr since 2023 (sender-pays regulation) | Q2 2026 | same |
| Seoul vs Paris / New York | 8.3× / 4.8× | 2021 | TG quoted in [WIK-Consult for BNetzA, Feb 2022](https://www.editionmultimedia.fr/wp-content/uploads/2022/11/Wik-Consult-Report-Transit-and-Peering-markets-28-02-22.pdf) |
| Jakarta / Manila / Mumbai, 10 GigE vs Singapore | 2.9× / 4.1× / 3.3× | 2024 | [TG PTC 2025 workshop deck](https://www2.telegeography.com/hubfs/2025%20Content/Presentations/2025%20PTC%20Workshop.pdf) |
| Singapore vs London, 10 GigE | 4× (2015) → 2× (2018) → "hovered at about 3×" (2017–2020) | 2015–2020 | [TG 2018](http://web.archive.org/web/2019/https://blog.telegeography.com/outlook-for-ip-transit-prices-in-2018), [TG Sep 2020](http://web.archive.org/web/2021/https://blog.telegeography.com/global-ip-transit-prices-decline-pandemic-covid19) |
| São Paulo, 10 GigE | $0.30; **1.6× Miami** (6× in 2018; 13× NY in 2015); flat pricing SP = Rio = Fortaleza | Q4 2023 | [TG Apr 2024](https://resources.telegeography.com/the-reality-of-latin-american-connectivity), TG 2018 |
| Sydney, 10 GigE | $3.50 (2020); 13× Los Angeles (2018); $18 (2015, via The Register) | 2015–2020 | TG 2020, TG 2018. **No public post-2020 Sydney number found.** |
| Johannesburg / Lagos / Nairobi, 10 GigE "pipe and port" (10G wave to London + London port) | $2.66 / $3.46 / $5.92 per Mbps (London port alone $0.26) → **≈10× / 13× / 23× London** | ~2020 | TG data in [Research ICT Solutions 2021](https://researchictsolutions.com/home/wp-content/uploads/2021/03/DRC-Bandwith-Tax-FINAL.pdf) |
| Africa since then | local IP transit now ~25% cheaper than pipe-and-port in the 3 cities (was ~25% dearer 5 years earlier); Accra/Lagos fastest erosion, East coast "more muted" (dearer transport + backhaul), inland dearest | 2023–2024 | [TG at AfPIF 2023](https://www.afpif.org/wp-content/uploads/2023/08/AfPIF23_Patrick_Christian_Ghana_TG.pdf), [AfPIF 2024](https://www.afpif.org/wp-content/uploads/2024/08/Network-Infrastructure-Trends-in-Africa.pdf) |
| South Africa after Equiano | 10 GigE transit −45% in one year | 2024 | SotN 2025 |

Current absolute African and Australian prices are behind TG's paywall; I found none public after 2020.

### 1.3 Yearly decline

| Scope | Decline per year | Years | Source |
|---|---|---|---|
| US transit, DrPeering informal series | $1,200 (1998) → $9 (2009) → $0.63/Mbps (2015); ~33%/yr in 2011–15 | 1998–2015 | [DrPeering (archived)](http://web.archive.org/web/2022/https://drpeering.net/white-papers/Internet-Transit-Pricing-Historical-And-Projected.php) |
| 10 GigE, TG sample | 16% (2019–22), 13% (2020–23), 13% (2021–24) | | SotN 2023/2024/2025 |
| 100 GigE, TG sample | 25% (2019–22), 16% (2020–23), 15% (2021–24), 17% (2023–26) | | same; exec summary 2026 |
| Global hubs (London, NY, SG), 100G | 11–13%; "bottoming out of reported low prices" | 2023–26 | [TG Sep 2026](https://resources.telegeography.com/ip-transit-price-erosion-significant-regional-differences-remain) |
| Emerging markets, 100G | 11% (São Paulo) to 35% (Mumbai); Seoul 4% | 2023–26 | same; TG Asia |
| Cogent installed base | $0.26 (Q1 2024) → $0.23 (Q3 2024) → $0.16 (Q3 2025) → $0.14 (Q4 2025) → $0.12 (Q1 2026) → **$0.11** (Q2 2026): ~30–35%/yr (partly mix: Sprint base rolling off) | 2024–26 | Cogent earnings call transcripts: [Q1 24](https://www.cogentco.com/files/docs/about_cogent/investor_relations/reports/1st_Qtr_2024_Transcript.pdf), [Q3 24](https://support.cogentco.com/files/docs/about_cogent/investor_relations/reports/3rd_Qtr_2024_Transcript.pdf), [Q3 25](https://www.cogentco.com/files/docs/about_cogent/investor_relations/reports/3rd_Qtr_2025_Transcript.pdf), [Q4 25](https://www.cogentco.com/files/docs/about_cogent/investor_relations/reports/4th_Qtr_2025_Transcript.pdf), [Q1 26](https://www.cogentco.com/files/docs/about_cogent/investor_relations/reports/1st_Qtr_2026_Transcript.pdf), [Q2 26](https://www.cogentco.com/files/docs/about_cogent/investor_relations/reports/2nd_Qtr_2026_Transcript.pdf) |
| Cogent new contracts | $0.11 (Q1 2024), $0.09 (Q3 2024), $0.10 (Q1 2025), $0.07 (Q3 2025), $0.06 (Q4 2025), $0.07 (Q1 2026), **$0.06** (Q2 2026): roughly flat since late 2025 | 2024–26 | same |
| IX port fees (contrast) | AMS-IX 100G €3,250 (2021) → €3,240 (2026), i.e. flat; France-IX 400G €500 → €400/mo port (2022 → 2026) | | AMS-IX, France-IX pages below |

---

## 2. Internet exchange port fees (public price lists)

All monthly unless marked. "Total" = port + bandwidth/peering service where the IX splits them.
Route servers: none of the exchanges below lists a separate route-server fee.

| IX | 10G | 100G | 400G | Setup / notes | Year | Source |
|---|---|---|---|---|---|---|
| AMS-IX Amsterdam | €650 | €3,240 | €6,615 | 12-month term; SLA +€250/€750/€1,525; **membership free**; volume tiers for many 100G ports (10 ports €27,500, extra €1,900 each) | 2026 | [ams-ix.net/ams/pricing](https://www.ams-ix.net/ams/pricing) |
| LINX LON1 London | £454 (port £70 + 10 Gbps peering £384) | £2,573 (£280 + £2,293) | £5,400 (£640 + £4,760) | +£100/mo membership, which includes the first 10G port and a 2 Gbps service; installation fees extra | 2025 | [LINX Services & Fees 2025 (PDF)](https://linx.net/wp-content/uploads/2024/10/Servicesandfees2025.pdf) |
| LINX LON2 | £219 | £1,402 | £4,320 | same structure | 2025 | same |
| Netnod Stockholm/Copenhagen | 7,500 SEK (≈$715) | 33,750 SEK (≈$3,200) | 75,000 SEK (≈$7,100) | port + peering service; no set-up fee on-net | 2025 (eff. 5 Sep 2025) | [netnod.se](https://www.netnod.se/ix/netnod-ix-pricing) |
| France-IX Paris "Peering Plus" | €800 (port €50 + bw €750) | €3,400 | €6,880 | one-time €500–3,000 port + €500 bandwidth | 2026 | [franceix.net 2026 prices](https://www.franceix.net/en/services/peering/2026-peering-prices) |
| France-IX "Essentiel" (cheaper, launched Jun 2026) | €410 | €1,800 | €4,200 | best effort, self-service | 2026 | same |
| DE-CIX Frankfurt | not public | not public | not public | community 2016 list: 10G €1,900, 100G €13,500/mo incl. amortised setup + membership | 2016 (old) | [peering.exposed sheet](https://docs.google.com/spreadsheets/d/18ztPX_ysWYqEhJlf2SKQQsTNRbkwoxPSfaC6ScEZAG8) says no public pricing; [2016 EU IXP cost table](https://www.augiero.it/download/Eu-IXP-cost.pdf) |
| MegaIX Frankfurt (challenger, promo) | – | €799 | €2,400 | promotion aimed at DE-CIX | 2025/26, **snippet** (page now redirects) | [go.megaport.com](https://go.megaport.com/frankfurt-internet-exchange-peering.html) |
| Average of major European IXs | €611 | €3,035 | – | 3.57 ct/Mbps at 85% fill (100G), 7.18 ct (10G) | 2021 | WIK 2022 table 2-7, reused in [BEREC BoR (24) 177](https://www.berec.europa.eu/system/files/2025-01/BoR%20%2824%29%20177_BEREC%20Report%20on%20the%20IP-IC%20ecosystem_0.pdf) |
| SIX Seattle (nonprofit) | **$1,500 one-time** | **$7,500 one-time** | **$15,000 one-time** | **no monthly fee**; optional MRC $180/$900/$1,800 for ≥10 months | 2026 page (fees since 2020/2022) | [seattleix.net/join](https://www.seattleix.net/join) |
| NAPAfrica (Johannesburg, Cape Town, Durban) | free | free | free (up to 400G) | **no port, membership or cross-connect fees** (Teraco-funded) | 2026 | [napafrica.net](https://www.napafrica.net/about-napafrica/) |
| IX.br (São Paulo etc., NIC.br) | ≈€111 | ≈€556 | ≈€2,226 | cost-recovery fee, not free; transport/colo extra | date unclear | community [peering.exposed](https://docs.google.com/spreadsheets/d/18ztPX_ysWYqEhJlf2SKQQsTNRbkwoxPSfaC6ScEZAG8); official table not found |
| SGIX Singapore | SGD 300 | SGD 1,500 | SGD 4,000 | excl. cross-connect | 2026 | [sgix.sg](https://www.sgix.sg/services/port-price/) |
| AMS-IX Singapore / Hong Kong | $390 / $500 | $2,255 / $3,500 | – | | 2026 | [ams-ix.net/sin](https://www.ams-ix.net/sin/pricing), [ams-ix.net/hk](https://www.ams-ix.net/hk/pricing) |
| HKIX (CUHK) | HKD 7,800 (≈$1,000) + HKD 17,940 one-time | HKD 31,200 (≈$4,000) + 35,880 | HKD 93,600 + 62,400 | volume and LAG discounts | 2026 (table v1.6) | [hkix.net charge table](https://www.hkix.net/hkix/Charge/ChargeTable.htm) |
| IX Australia (IAA, nonprofit) | AUD 350 | AUD 950 | AUD 2,800 | IAA membership required; 36-month −15% | 2026 | [ix.asn.au](https://www.ix.asn.au/) |
| JPNAP, JPIX, BBIX, Equinix IX | not public | | | | | peering.exposed |

Ratios across these lists: 100G ÷ 10G MRC ≈ **4–5.7×** (AMS-IX 5.0, LINX LON1 5.7, Netnod 4.5, France-IX 4.25, SGIX 5, HKIX 4, IX Australia 2.7);
400G ÷ 100G ≈ **2–3×** (AMS-IX 2.0, LINX 2.1, Netnod 2.2, France-IX 2.0, SGIX 2.7, IX Australia 2.9, HKIX 3.0).

Cost of peering besides the port: an ISOC survey of IXPs found port fees are on average **44%** of total
peering cost (median 30%; the rest is transport, colocation, cross-connects, equipment)
([ISOC, Dissecting the Cost of Peering, Oct 2026](https://www.internetsociety.org/wp-content/uploads/2026/10/Dissecting-Cost-Peering.pdf), data 2018–2024).

---

## 3. PNI / cross-connect costs

| Data | Number | Year | Source |
|---|---|---|---|
| Equinix list price, single cross-connect | ~$375/mo (≈$350 if you ask); tier-2 operators $250–300 | 2026 | [SpendAdvisor](https://www.spendadvisor.io/blog/colocation-cross-connect-fees) (buyer-advice blog, semi-anecdotal) |
| Equinix average revenue per interconnection (my calculation) | Q4 2025 interconnection revenue $433M per quarter ÷ 3 ÷ ~500,000 interconnections ≈ **$290/mo** (includes virtual connections and IX) | 2025 | [Equinix Q4 2025 results](https://investor.equinix.com/sec-filings/all-sec-filings/content/0001101239-26-000030/february112026pressrelease-.htm) |
| Equinix revenue split | interconnection $1,655M of $8,739M recurring (19%) in 2025; Americas $944M, EMEA $385M, APAC $326M | 2025 | same |
| Equinix GSA schedule | fiber cross-connect $282.12/mo, $400 install | ? | **snippet** via ColocationScout (page geo-blocked for me) |
| Ashburn (Equinix DC2/DC3) via reseller | $375/mo, $1,000 setup | ? | **snippet** via Voxility (page down when I tried) |
| Frankfurt Digital Realty FRA8 via reseller | $69.55/mo, $176.55 setup | ? | **snippet** via Voxility |
| Equinix FR2 Frankfurt | €150/mo | 2017 | **snippet**, Eurex price list |
| NY4 Secaucus estimate | $50–250/mo, $50–300 install | ? | **snippet**, Metro Colo Advisory |
| LINX private interconnect (Telehouse, intra-site) | £2,000 one-time + £500/yr per bundle of 8 fibre pairs; inter-site £1,000 + £2,400/yr | 2025 | LINX 2025 fees PDF |
| Anecdotal | "about $500/m for XC" (US, small customer) | 2026 | [LowEndTalk](https://lowendtalk.com/discussion/216773/ip-transit-pricing) |
| NAPAfrica | no cross-connect fee for peering | 2026 | NAPAfrica |

Key property: a cross-connect is priced **per fibre, not per speed**. A 400G PNI costs the same cross-connect
as a 10G one; what grows with speed is the router port and optic (capex).
Paid private peering (where it exists): "a few cents to a few tens of cents per Mbps" (ACM) or €0.25 to
several euros (Arcep) (2021, via WIK 2022). Paid peering was ~46% of incoming peering traffic of main French ISPs
in 2022 (BEREC 2024). Settlement-free is >99% of agreements by count (PCH, via BEREC).

---

## 4. Economics of reselling transit, and how much traffic avoids transit

### 4.1 Margins and buying direct vs via a reseller

No public source gives a "reseller margin". What is public:

- **Price spread by customer size** (the reseller's opportunity): wholesale 100G sells at ~$0.03–0.09/Mbps
  (TG 2026; Cogent new contracts $0.06, Q2 2026). Retail/regional 1G commits sell at $0.15–0.60
  (Eranium, Xenyth, IDACORE, 2026). So a reseller's per-Mbps price on 1G customers is **≈2.5–10×** its
  wholesale cost; on 100G customers only **≈1.2–1.8×** (Xenyth $0.075, IDACORE $0.111 vs $0.06).
- **Tier 1 gross margin**: Cogent's (non-GAAP) gross margin was 46.8% in Q4 2025 and 47% in Q2 2026
  (whole company incl. wavelengths; Q4 2025 and Q2 2026 transcripts above).
- **Premium vs volume at a Tier 1**: Deutsche Telekom reported a transit price level "of about 10 cents",
  an average of 20 cents, and said large content providers pay "even less than 5 cents"; DT positions transit
  as a premium product to keep revenue flat as prices fall (2021, [WIK 2022](https://www.editionmultimedia.fr/wp-content/uploads/2022/11/Wik-Consult-Report-Transit-and-Peering-markets-28-02-22.pdf)).
  Negotiated prices in France ranged from under €0.10 to several euros per Mbps (Arcep, same source).
  ACM: smaller players benefit less from price falls; "a 100 GE interface is only about 10 times as expensive
  as a 1 GE interface" (same source).
- **Local vs hauling to the hub** (the "buy from a regional vs a Tier 1 at the hub" question): in Johannesburg,
  Lagos and Nairobi, local transit became ~25% cheaper than buying a wave to London plus London transit
  (2023–24; it was ~25% dearer five years earlier) (TG at AfPIF). In Brazil, local transit is now cheaper than
  transport to the US plus Miami transit (TG 2024).

### 4.2 How much traffic avoids transit

| Data | Number | Year | Source |
|---|---|---|---|
| EU retail ISPs, share of inbound traffic via bilateral peering (all respondents) | 35% | 2023/24 | [BEREC BoR (24) 177](https://www.berec.europa.eu/system/files/2025-01/BoR%20%2824%29%20177_BEREC%20Report%20on%20the%20IP-IC%20ecosystem_0.pdf) |
| Largest third of EU ISPs (> 849 Gbps inbound) | bilateral peering 37%, **transit 32%**, on-net CDN 27% | 2023/24 | same |
| ISPs inside Tier 1 groups | internal transit 63%, on-net CDN 24%, bilateral peering 9%, IXP 2% | 2023/24 | same |
| ISPs hosting at least one on-net CDN | 65% (smallest third) to 92–94% (medium/largest) | 2023/24 | same |
| France, main ISPs' inbound traffic | peering 36% → 52%, transit 64% → **48%** (2012 → 2021); on-net CDNs ~20% of inbound (2022) | 2012–2022 | Arcep via BEREC |
| Share of a CDN's traffic to end users served from caches inside the ISP (Kentik sample) | Netflix 72%, Google 56%, Meta 54%, Akamai 18% | 2023 | [Kentik at AusNOG 2023](https://www.ausnog.net/sites/default/files/ausnog-2023/presentations/AusNOG2023-D2.5-Meuse-Kentik-Embedded_CDNs_in_2023.pdf) |
| South African ISPs at NAPAfrica | "up to 80% of user traffic" via the IX | 2021 | [ISOC blog](https://www.internetsociety.org/blog/2021/07/measuring-ixp-success-in-south-africa-against-the-80-20-goal/) |

Rule of thumb: a mature eyeball ISP buys transit for roughly **a third to a half** of its inbound traffic; the rest
arrives over PNIs/IX/caches. Small ISPs lean more on IXs and caches; very large ones on PNIs.

### 4.3 Peering vs transit break-even

DrPeering's definition: break-even (Mbps) = monthly cost of peering ÷ transit price per Mbps; e.g. $11,000 ÷
$3.50 = 3,143 Mbps (2010-era example) ([DrPeering, archived](http://web.archive.org/web/2022/https://drpeering.net/FAQ/What-is-the-peering-breakeven-point.php)).
With today's numbers (my arithmetic, IX MRC + ~$300 cross-connect, FX rough):

| 100G IX port | Monthly cost | Break-even at transit $0.09 / $0.05 / $0.03 per Mbps | as share of the 100G port |
|---|---|---|---|
| AMS-IX | ≈$3,860 | 43 / 77 / 129 Gbps | 0.4 / 0.8 / 1.3 |
| LINX LON1 | ≈$3,650 | 41 / 73 / 122 Gbps | 0.4 / 0.7 / 1.2 |
| LINX LON2 | ≈$2,120 | 24 / 42 / 71 Gbps | 0.2 / 0.4 / 0.7 |
| SGIX, vs Singapore transit $0.26 | ≈$1,450 | 5.6 Gbps | 0.06 |
| IX Australia, vs Sydney transit (unknown; assume $0.30–0.50) | ≈$930 | 2–3 Gbps | 0.02–0.03 |
| NAPAfrica | colo only | ≈0 | ≈0 |

So in Europe/US hubs a big commercial IX port only pays at ~40–130% fill against cheap transit (which is why
challenger IXs and "Essentiel" tiers exist), while in dear-transit regions peering pays almost at once.
ISOC: across 2018–24, average peering cost $0.054/Mbps vs TG transit average $18/Mbps (their transit
sample includes many thin markets and small ports, so the gap is overstated; they say so).

---

## 5. Price differences between sellers, and remote markets

- **Cheapest vs median vs premium at the same size and hub**: lowest 100G $0.03 vs US/EU 400G median $0.08
  (~2.5–3×) (TG 2026). Cogent new-contract average $0.06 (2026). DT 2021: level ~$0.10, average $0.20, large
  CAPs < $0.05 → premium carrier ≈ 2–4× the volume price. Arcep range < €0.10 to several euros (negotiated).
- **Why remote markets are dear**: the transit price sits on top of the subsea transport needed to reach a hub
  (TG: "international transport unit costs underlay IP transit pricing"); fewer sellers and IXs; regulation
  (Korea's sending-party-network-pays since 2016; India's licensing); and less local content. New cables
  collapse the multiple fast: São Paulo 13× NY (2015) → 1.6× Miami (2023); Mumbai 9.2× → 3.7× Singapore
  (2023 → 2026); Jo'burg −45% in a year after Equiano (2024). Korea is the counter-example: regulation kept
  Seoul flat (−4%/yr) while everyone else fell.
- **Multiples vs US/EU (my synthesis; ranges reflect uncertainty)**: Singapore/HK/Tokyo ~2.5–3×; Taipei ~4–5×;
  São Paulo ~1.6×; Jakarta ~7×; Seoul ~8–9×; Mumbai ~9–10× (falling fast); Manila ~10× (10G);
  Jo'burg ~10× in 2020, likely ~3–6× now (estimate); Lagos ~13× and Nairobi ~23× in 2020 (now lower;
  Nairobi still dearer than Lagos); Sydney 13× in 2018–2020, no newer public figure.

---

## 6. What this means for the game

Game numbers used below are from the brief and from the code (`src/game/10-catalog/10-economy.js` `PORT`,
`src/game/80-simulation/40-billing.js` `transitMo`, `src/game/80-simulation/80-geography-and-latency.js`
`regionMult`). Transit bill = max(p95, 20% of port) × price/Gbps × region + port fee; the per-Gbps price has
no volume discount, so all scale effects come from the fixed port fee and the 20% commit.

Two things in the code differ from the brief: IX ports (`PORT[].ix`: 10G 400, 100G 1500, 400G 4000) are
billed **monthly** in `ixMo()` (plus the first month at purchase), not as a set-up fee; and `regionMult` gives
Korea 4 (`KR_TRANSIT`), Australia 3, the Philippines 4.7, other Asia 2.5 × a competition factor (so Tokyo is
not 1 unless `txComp` makes it so), Africa 2 × competition, Oceania 1.8, South America 1.6.

### 6.1 Ratio by ratio

| Ratio | Real | Game now | Verdict |
|---|---|---|---|
| MRC of a full 100G port ÷ full 10G port | **6.7–7.1×** (TG 2021–24); 8–9× in thin markets | 3.9× (price 3) / 5.4× (price 9) | 10G is too dear relative to 100G: the 10G port fee (150) dwarfs 10 Gbps × 3 |
| MRC full 400G ÷ full 100G | 2.8× (2024) → 3.5× (2026) | 3.0× / 3.5× | **good** |
| Per-Gbps, 10G commit ÷ 100G commit | 1.5× (TG medians), 1.8× (IDACORE), 2.3× (lowest offers) | 2.6× / 1.85× | fine |
| Per-Gbps, 1G buyer ÷ 100G buyer | 2.7× (Xenyth) to 5.4× (IDACORE); 100M buyer 15× | **22×** / 13× (1 Gbps on a 10G port with 20% commit) | far too steep for small networks |
| Per-Gbps, 400G ÷ 100G | 0.80–0.88× | 0.75× / 0.87× | good |
| Cheapest Tier 1 ÷ premium Tier 1, same size/hub | ~2–4× (TG low vs median; DT 2021; Cogent vs median) | 3 vs 8–9 = 2.7–3× | **good** |
| Small national incumbents ÷ cheapest | real incumbents in protected markets are dear, but that is mostly the region effect | 10–22 = 3.3–7.3×, **on top of** the region multiplier | risk of double counting where both apply |
| Asia hubs (SG/HK) | 2.5–3× | 2.5 | **good** |
| Tokyo | ≈ Singapore (TG $0.28 vs $0.26, 2026; Epiture $0.25) | 2.5 × comp (brief says 1) | if Japan is 1 anywhere, it should be ~2.5 |
| Seoul | ~8–9× (3.2× SG in 2026; 4.8× NY in 2021) | 4 | too low by ~2× |
| Mumbai | ~9–10× now (3.7× SG); 25×+ in 2023 | 2.5 | too low by ~3–4× |
| Manila | ~10× (4.1× SG, 10G 2024) | 4.7 | low, but in the right direction |
| São Paulo | 1.6× Miami (2023) | 1.6 | **exact** |
| Sydney | 13× (2018–20); no newer data | 3 | probably low; uncertain |
| Johannesburg / Lagos / Nairobi | ~10× / 13× / 23× (2020); falling fast since; Nairobi > Lagos > Jo'burg | 2.2 / 2.4 / 2.4 | ordering should be Jo'burg < Lagos < Nairobi; absolute level uncertain |
| Transit port fee as share of a full 100G bill | cross-connect ~$300 vs $3,000–9,000 → **3–10%** | 400 of 700–1300 → **31–57%** | fixed fees much heavier than in reality |
| IX 100G MRC ÷ full 100G transit MRC | commercial EU IX 0.4–1.2× (vs median–cheapest); nonprofit IX 0.1–0.3×; SG 0.05× | 2.1× (price 3) / 1.15× (price 9) | IX too dear vs transit |
| IX break-even fill (100G port, Europe) | **0.4–1.3** of the port at commercial IXs; 0.2–0.7 at cheaper ones | 4.0 (vs price 3) / 1.3 (vs price 9) with the EU 0.8 factor | at the cheapest seller an IX port can never pay for itself on Gbps saved |
| IX break-even in dear regions | 0.02–0.06 of the port | Asia hub 2.0 / 0.67; Australia 1.3 / 0.44 | right direction (IX is relatively cheaper where transit is dear), too weak |
| 100G IX ÷ 10G IX MRC | 4–5.7× | 3.75× | ok, slightly flat |
| 400G IX ÷ 100G IX MRC | 2–3× | 2.67× | good |
| PNI cost vs speed | flat per fibre (~$100–375) | 200 / 350 / 600 / 1000 | should be nearly flat |
| PNI ÷ full 100G transit | 3–10% | 27–50% | too dear relative to transit |
| Downstream ISP buying transit from a reseller | 2.5–10× wholesale for ≤1G customers; 1.2–1.8× for 100G customers | flat 15 = 5× the cheapest Tier 1, 1.7× premium | fine for small customers, too high for big ones |
| Overage/burst over commit | 1.3–3.3× the commit price (IDACORE, Xenyth, Eranium) | same price as commit | optional realism |
| Yearly price decline | transit 13–17%/yr in hubs, 30–35% in fast-opening markets, ~4% Seoul; IX fees roughly flat | (not checked) | IX gets relatively dearer over time in reality |

### 6.2 Proposed changes (in order of confidence)

1. **Street price: use a size curve, not "port fee ÷ Gbps".** Spreading today's port fee over a small network's
   traffic gives a 1 Gbps network 22× the per-Gbps price of a 100G network; reality is about 3–5× (15× at 100 Mbps).
   Suggested: street price = cheapest seller's price × region × size factor, with size factor ≈ **≤1G: 4, 2–5G: 2.5,
   10G: 1.6, 100G: 1.0, 400G+: 0.85** (from the TG medians and the IDACORE/Xenyth lists). This also makes
   "sell under the street price" meaningful for both a 2 Gbps regional ISP and a 300 Gbps one.
2. **Make the downstream-ISP price size-dependent as well** (it is a flat 15 now): real resellers charge small
   customers 2.5–10× their wholesale cost but 100G customers only ~1.2–1.8×. The size curve in (1) does this.
3. **Lower the 10G transit port fee from 150 to ~80** (keep 100G at 400). That moves the full-100G ÷ full-10G
   MRC from 3.9–5.4× to 6.4–7.6×, matching TG's 6.7–7.1×. 400G/800G already fit.
4. **Fixed fees vs per-Gbps prices are out of scale by ~5–10×.** IX ports, PNIs and transit port fees are all
   priced, relative to per-Gbps transit, several times dearer than in reality, so peering cannot pay for itself
   on saved Gbps against the cheaper sellers. Two ways to fix it, both outside the wholesale mode's own scope:
   - cut IX MRCs to about half (10G 200, 100G 750, 400G 2,000) and make PNIs nearly flat (≈150 for any
     speed); that brings the European 100G break-even to ~2× the port at the cheapest seller and ~0.7× at a
     premium seller; or
   - raise all per-Gbps transit prices ~3× (Cogent pun 3 → 9, premium 9 → 25…), which keeps every
     relative spread above and fixes break-evens without touching port fees, but moves the whole economy.
   Either way, keep the regional asymmetry: free or near-free IXs (NAPAfrica pun, IX.br pun with `ixCheap`
   0.3, SIX-like one-time-fee IXs) where transit is dear.
5. **Regional multipliers**: the game compresses real multiples (Mumbai ~10× becomes 2.5). If compression
   is intended, at least keep the real **order**: US/EU 1 < São Paulo 1.6 < SG/HK/Tokyo 2.5 < Jo'burg ~3 <
   Taipei ~3.5 < Lagos ~4 < Jakarta ~5 ≈ Nairobi ~5 < Seoul ~6–8 ≈ Mumbai ~6–8 < Manila ~8. Concretely:
   **Korea 4 → 6** (Seoul is 3.2× Singapore), **Mumbai 2.5 → 6** (3.7× Singapore and falling 35%/yr),
   **Lagos 2.4 → 3.5, Nairobi 2.4 → 4.5, Jo'burg 2.2 → 2.5–3**, Tokyo = Singapore. Sydney 3 is probably low
   (last public figure 13× in 2020) but I found no recent number; I would leave it or go to 4.
6. **Incumbent price × region**: if a 10–22 incumbent also gets the region multiplier, a Manila incumbent
   becomes 22 × 4.7 ≈ 100 per Gbps, ~35× the cheapest Tier 1 in Europe. That is roughly the real Manila vs
   Europe gap (Manila ~4× Singapore for 10G in 2024; the game's own `PH_TRANSIT` comment cites TG 2026 Manila
   100G at $2.25 vs ~$0.09 in US/EU, which I did not verify), so it is defensible, but check it is intended.
7. Optional realism: bill p95 traffic above the commit at **1.5×** the commit price (real 1.3–3.3×).

### 6.3 Uncertainties

- TG publishes most city prices only in charts; the US/EU 100G median ($0.09) is my derivation from the
  400G median and the 400G/100G multiple. The Asia, São Paulo and multiples figures are stated in text.
- No public post-2020 figures for Sydney, Johannesburg, Lagos or Nairobi; their current multiples are estimates.
- DE-CIX, JPNAP, JPIX and Equinix IX do not publish prices; the DE-CIX figure is a 2016 community table.
- Cross-connect prices other than the 2026 SpendAdvisor post, LINX PDF and Equinix revenue calculation come from
  search snippets I could not open.
- IX fees are list prices; large members get volume discounts (AMS-IX 10×100G: €2,750 per port).
- Reseller margins are inferred from price spreads; no source states them.
