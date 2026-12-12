/* ---------- Transit prospects (Wholesale) ----------
   Once a week the market looks for named networks that would buy transit from you: they pay an upstream today, sit in
   a city where you have a working POP, reach you for nothing (no session of their own, no PNI), and your price beats
   their loyalty while your network reaches everything and serves that city in full. At most TX_OPEN wait in Deals at
   once; the queue is ordered by a hash of the save, the network and the week, never by the dice, so the classic offer
   stream draws exactly what it drew before. 42-transit-market.js holds the prices and the rule. */
const TX_STEP=[10,20,40,100,200,400,800,1600],TX_CAPS=[400,800,1600],TX_SF=0.95,TX_DAYS=40;
// The made-up kinds named networks replace in a Wholesale game, taken out of the offer bag (spawnOffer()) there only.
const TX_GONE=['isp','provedor'];
const txDrop=a=>{if(txOn())for(let i=a.length;i--;)if(TX_GONE.includes(a[i]))a.splice(i,1);};
// A kind this game can have: transit customers (flag net) only in a Wholesale game.
const bizKindOn=t=>!BIZ_T[t].net||txOn();
// The open offers the classic cap counts: transit prospects are a list of their own beside them.
const ofN=()=>S.offers.reduce((a,o)=>a+(o.type!=='tcust'),0);
// Behind a border that hands traffic over only at gateways.
const txWall=n=>!!(n.cn||n.kr)||[].concat(n.cc||[]).some(c=>c==='CN'||c==='KR'||c==='KP');
// Who reaches you for free: in a session on one of your exchanges, or with a PNI (ordered or lit, not dark). Being in a peer's
// cone does not count: that network still pays its upstream.
function txFree(){const s=new Set();for(const c in S.ixp)for(const id of ixSessions(c))s.add(id);for(const p of S.pni)if(!txDark(p.net))s.add(p.net);return s;}
// Could this network ever buy transit from you (who it is)? And today (not your price or your service): it reaches you
// for nothing, already buys or asks, cools down after a no, or holds a grudge (45-net-ledger.js).
const txKind=n=>!!(n.up&&n.up.length)&&(n.type==='eye'||n.type==='t2')&&n.pol!=='paid'&&!txWall(n)&&!merged(n.id);
const txCan=(n,free)=>txKind(n)&&!free.has(n.id)&&!txCust(n.id)&&!S.offers.some(o=>o.net===n.id)&&!(S.tx.no[n.id]>S.day)&&!txGrudge(n.id);
// Where it buys: the first of its own cities where you have a working POP.
const txCity=n=>n.pops.find(c=>popUp(c)&&bizCity(c))||null;
// How much: its share of the internet (times f, its growth: txBwAt()), on a port-like step, from 10 Gbps to what your
// customer level takes.
const txCap=()=>TX_CAPS[clamp(lvl()-BIZ_T.tcust.lv,0,TX_CAPS.length-1)];
function txBw(n,f=1){const v=n.share*TX_VOL*f,s=TX_STEP.reduce((a,x)=>Math.abs(Math.log(x/v))<Math.abs(Math.log(a/v))?x:a,TX_STEP[0]);
  return clamp(s,10,txCap());}
// Every network that would sign today, with its city: eligible, the price wins, the service holds.
function txQual(){if(!txOn()||!R||lvl()<BIZ_T.tcust.lv||!(reachSolo()>0.99))return [];const free=txFree(),out=[];
  for(const n of NETS){if(!txCan(n,free)||!txWins(n.id))continue;const city=txCity(n);if(city&&sfOf(R,city)>=TX_SF)out.push({n,city});}
  return out;}
// The weekly round (from txDay(), after the day's offers): prospects in hash order until TX_OPEN are open, each quoted its own
// price at its size. mk is set so mktPrice() never moves a price that follows the transit market. An unanswered one cools
// down from the day it expires.
function txRound(d){if(!txOn()||d%7)return;for(const k in S.tx.no)if(!(S.tx.no[k]>d))delete S.tx.no[k];
  let open=S.offers.length-ofN();if(open>=TX_OPEN)return;const w=Math.floor(d/7),h=x=>hstr(S.asn+'|'+x.n.id+'|'+w);
  for(const {n,city} of txQual().sort((a,b)=>h(a)-h(b))){if(open++>=TX_OPEN)break;const exp=d+TX_DAYS,bw=txBw(n);
    S.offers.push({id:uid(),city,city2:null,name:n.name,type:'tcust',net:n.id,bw,rate:txC(txQuote(city,bw,n.id)),mk:mkt(),reqs:[],exp});S.tx.no[n.id]=exp+TX_NO_EXPIRE;}}
// A declined prospect does not ask again for a while; a signed one needs no cool-down.
function txAnswer(o,yes){if(!o||o.type!=='tcust'||!o.net||!S.tx)return;if(yes){delete S.tx.no[o.net];txMood(o.net,'sign');txLoss(o.net,o.city);}else S.tx.no[o.net]=S.day+TX_NO_DECLINE;}
// Why it called, on its card: whom it buys from today, its own street price (at its size), and how far under it you are.
function txWhy(o){if(!o||o.type!=='tcust'||!NET[o.net])return '';const u=NET[ANC[o.net][0]],s=txStreet(o.city,o.bw,o.net),p=Math.round((1-o.rate/Math.max(1e-9,s))*100),v={up:esc(u?u.name:''),price:txFmt(s)};
  return `<div class="meta">🤝 ${p>0?tr('transit_prospects.why_cut_own',{...v,p}):tr('transit_prospects.why_street_own',v)}</div>`;}
