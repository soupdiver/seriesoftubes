/* ---------- Wholesale v2: every network keeps a ledger (openspec/changes/v2-transit-market-moves, design §1–§5) ----------
   Once a month, on a day of its own, each network that buys transit (and each big selective or restrictive one, which
   may depeer you) weighs its dealings with you. What it pays, what you would charge and what peering would save are
   worked out on demand (txLedger()); its personality and growth are hashes of the game's salt; only its mood, grudges
   and the like are stored, sparse, in S.tx.m. Requests (46), price cuts (47) and disputes (48) build on this file.
   Everything asks txOn() first and draws no Math.random. */
// Personalities (design §3): w the weights by type (cdn and Tier 1s use t2's), loy added to v1's loyalty, svc how much
// a month of good or bad service moves its mood, hag the chance it haggles when an alternative wins, gr grudge days,
// fade the share of its mood that fades each month, floor the service mood (b.mood) under which it leaves at renewal.
const TX_PERS=[
 {k:'hunt',l:N_('net_ledger.p_hunt'),h:N_('net_ledger.p_hunt_hint'),w:{eye:40,t2:25},loy:-0.05,svc:1,hag:1,gr:120,fade:0.2,floor:50},
 {k:'loyal',l:N_('net_ledger.p_loyal'),h:N_('net_ledger.p_loyal_hint'),w:{eye:25,t2:30},loy:0.10,svc:1,hag:0.25,gr:180,fade:0.1,floor:50},
 {k:'qual',l:N_('net_ledger.p_qual'),h:N_('net_ledger.p_qual_hint'),w:{eye:20,t2:35},loy:0.05,svc:3,hag:0.5,gr:180,fade:0.1,floor:65},
 {k:'touchy',l:N_('net_ledger.p_touchy'),h:N_('net_ledger.p_touchy_hint'),w:{eye:15,t2:10},loy:0,svc:1.5,hag:1,gr:365,fade:0.05,floor:50},
];
// How mood moves (design §4); service events are times the personality's svc.
const TX_MOOD={sign:15,svcUp:3,svcDn:-5,yes:10,decl:-15,exp:-5,match:10,meet:5,hike:-20,back:-20,dep:-40};
// Days of the month a network decides on; share from which a selective network is big enough to depeer you; dispute days.
const TX_SLOT=30,TX_BIG=0.01,TX_DISPUTE=180;

/* The game's salt: who you are when the market first opened. Fixed in S.tx.sl on the first market day, so renaming the
   network or moving home does not reshuffle every network (the ASN alone is not enough: players reuse theirs). */
const txSalt=()=>S.tx&&S.tx.sl||`${S.asn}|${S.home}|${S.name}`;
const txH=(id,tag)=>hstr(txSalt()+'|'+id+'|'+tag);
function txPers(id){const t=NET[id]?NET[id].type:'t2',w=p=>p.w[t]??p.w.t2;let r=txH(id,'pers')%TX_PERS.reduce((a,p)=>a+w(p),0);
  for(const p of TX_PERS)if((r-=w(p))<0)return p;return TX_PERS[0];}
// 5–25% a year: what it buys and asks for grows, never its share of the traffic (routing stays as it is).
const txGrow=id=>0.05+0.20*(txH(id,'grow')%1000)/1000;
const txBwAt=(n,d=S.day)=>txBw(n,Math.pow(1+txGrow(n.id),Math.max(0,d)/365));

// Mood: 0 when it has no entry. A grudge is in effect from ga (a notice runs until then) to gu.
const txMd=id=>{const e=S.tx&&S.tx.m&&S.tx.m[id];return e?e.md:0;};
const txGrudge=id=>{const e=txOn()&&S.tx.m[id];return e&&e.gu>S.day&&!(e.ga>S.day)?e:null;};
const txNotice=id=>{const e=txOn()&&S.tx.m[id];return e&&e.ga>S.day?e:null;};
// The gain it needs to come to you, and the gain an alternative needs to take it from you.
const thrIn=id=>txLoyal(id)+txPers(id).loy-txMd(id)/400;
const thrOut=id=>txLoyal(id)+txPers(id).loy+txMd(id)/400;
// Change one network's entry; one with nothing left in it (mood 0, every day past) is dropped.
function txMSet(id,f){const M=S.tx.m,e=M[id]||{md:0},d=S.day;f(e);
  if(!(e.gu>d)){delete e.gu;delete e.gw;delete e.ga;}if(!(e.na>d))delete e.na;
  if(e.md||e.gu||e.na)M[id]=e;else delete M[id];return e;}
// An event from TX_MOOD (times mul), clamped to ±100. Returns the new mood.
function txMood(id,ev,mul=1){if(!txOn()||!NET[id]||!own(TX_MOOD,ev))return txMd(id);
  return txMSet(id,e=>{e.md=clamp(Math.round(e.md+TX_MOOD[ev]*mul),-100,100);}).md;}
/* A grudge, why one of TX_GW. After your depeer or a hike ('dep', 'hike'; move the mood first) a touchy network always
   holds one, any other only when its mood is then under −50, for its personality's days. A dispute ('ratio', 'vol')
   runs TX_DISPUTE days for everyone, from ga (the end of its notice). A longer grudge already running stays. */
function txGrudgeStart(id,why,ga){if(!txOn()||!NET[id]||!TX_GW.includes(why))return false;const P=txPers(id),dis=why==='ratio'||why==='vol';
  if(!dis&&P.k!=='touchy'&&!(txMd(id)<-50))return false;const d=S.day,from=Math.max(d,Math.round(ga||d)),gu=from+(dis?TX_DISPUTE:P.gr);
  txMSet(id,e=>{if(e.gu>=gu)return;const on=e.gu>d&&!(e.ga>d);e.gu=gu;e.gw=why;if(from>d&&!on)e.ga=from;else delete e.ga;});return true;}
// Your depeer or a hike: the mood falls, and a grudge may start. Returns whether one did.
const txHurt=(id,ev)=>{txMood(id,ev);return txGrudgeStart(id,ev);};
// A notice withdrawn or a grudge over before its time.
const txGrudgeEnd=id=>{if(txOn()&&S.tx.m[id])txMSet(id,e=>{delete e.gu;delete e.gw;delete e.ga;});};
// A month: the mood fades towards 0 by its personality's share (at least 1); days that passed drop (txMSet).
function txFade(id){if(!S.tx.m[id])return;const f=txPers(id).fade;
  txMSet(id,e=>{if(!e.md)return;const s=Math.max(1,Math.round(Math.abs(e.md)*f));e.md=e.md>0?Math.max(0,e.md-s):Math.min(0,e.md+s);});}

// Whom a network buys from in a city: the first of its upstreams selling there, else the cheapest seller there.
const txUp=(n,c)=>(n.up||[]).find(u=>NET[u]&&sellsAt(NET[u],c))||(q=>q&&q[1]!==n.id?q[1]:null)(txPx().q[c]);
/* The ledger (design §1), worked out when asked and never stored:
   c its city (where you have a working POP, else its first); bw what it needs today; up its seller there; pay what it
   pays per Gbps a month (a quality-first network counts half its premium over the street price: it chose that seller);
   st the street price; mine your quote, or null where you cannot sell to it (who it is, your level, reach, service);
   peer what peering with you saves it a month; pni whether it peers with you at an exchange in c with traffic for a
   PNI; sf how well you serve c; g the gain of each option (share of its bill saved; null where there is none). */
function txLedger(n){const id=n.id,mc=txCity(n),c=mc||n.pops[0];if(!c||!R)return null;
  const bw=txBwAt(n),st=txStreet(c,bw,id),up=txUp(n,c);
  let pay=up?txSeller(up,c,bw):st;if(txPers(id).k==='qual'&&pay>st)pay=st+(pay-st)/2;
  const sf=sfOf(R,c),dem=R.demTo[id]||0,sv=Math.min(bw,dem),
    mine=mc&&txKind(n)&&lvl()>=BIZ_T.tcust.lv&&reachSolo()>0.99&&sf>=TX_SF?txQuote(c,bw,id):null,
    peer=txPeerFits(n,dem)?sv*pay:0,pni=n.minPni>0&&dem>=n.minPni&&Object.keys(S.ixp).some(x=>ixCity(x)===c&&ixSessions(x).has(id));
  return {c,bw,up,pay,st,mine,peer,pni,sf,g:{tx:mine!=null&&pay>0?1-mine/pay:null,peer:peer>0?sv/bw:null}};}
// Would it peer with you at all, by its own rules (no Wholesale filter)? Open always, selective over its exchange
// minimum. 48-peering-disputes.js refines this with its conditions (ratio).
const txPeerFits=(n,dem)=>n.pol==='open'||n.pol==='selective'&&dem>=(n.minIx||0);

/* ---------- the monthly driver (design §5) ----------
   Candidates are bucketed by their day of the month once per game (a new or loaded game is a new S) and salt. */
let TXL=null;
function txCands(){const k=txSalt();if(TXL&&TXL.s===S&&TXL.k===k)return TXL.b;const b=Array.from({length:TX_SLOT},()=>[]);
  for(const n of NETS)if(!n.fed&&(n.up&&n.up.length||n.pol==='restrictive'||n.pol==='selective'&&n.share>=TX_BIG))b[(TX_SLOT-txH(n.id,'slot')%TX_SLOT)%TX_SLOT].push(n);
  TXL={s:S,k,b};return b;}
// Who reaches you for free (txFree()), once a day and only on a day someone asks.
let TXF=null;
const txFreeD=()=>TXF&&TXF.s===S&&TXF.d===S.day?TXF.f:(TXF={s:S,d:S.day,f:txFree()}).f;
// From txDay(): the networks whose day it is ((d + slot) % TX_SLOT === 0).
function txLedgerDay(d){if(!txOn())return;if(!S.tx.sl)S.tx.sl=txSalt();
  for(const n of txCands()[d%TX_SLOT])if(!merged(n.id))txDecide(n,d);}
// One network's month, in the design's order. Steps 2, 3 and 5 belong to later files: each is one hook below.
function txDecide(n,d){const id=n.id;txFade(id);// 1: fade; grudges and quiet days that passed end
  const L=txLedger(n);if(!L)return;
  if(txNotice(id))txWithdraw(n,L,d);else if(!txGrudge(id))txDrift(n,L,d);// 2 and 3 (48-peering-disputes.js)
  const b=txCust(id);if(b){txSvcMonth(b);return;}// 4: a customer haggles and leaves at renewal, not here
  if(!txGrudge(id))txChoose(n,L,d);}// 5 (46-net-asks.js)
// Step 4: a month as your customer moves its mood by how you served it.
function txSvcMonth(b){const w=txPers(b.net).svc;if(b.mood>=90)txMood(b.net,'svcUp',w);else if(b.mood<60)txMood(b.net,'svcDn',w);}
// Hooks the later groups fill (each replaces the body, or deletes the stub and defines the name in its own file):
// step 2, a notice running: does it fit again? Withdraw (txGrudgeEnd) or let it run.
function txWithdraw(n,L,d){}
// Step 3, a big network that peers with you: is the ratio or the volume off? A notice is txGrudgeStart(id,why,ga).
function txDrift(n,L,d){}
// Step 5, no grudge, not your customer: the best option by gain (L.g) over thrIn(id): peering, a PNI or transit.
function txChoose(n,L,d){}
