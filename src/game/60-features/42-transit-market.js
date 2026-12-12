/* ---------- Wholesale: named networks buy transit from you (openspec/changes/v1-transit-customers) ----------
   A Normal game's challenge option. Everything here asks txOn() first, so a classic game never takes these paths.
   A Hyperscaler sells cloud only (M7): picked after the start, it switches the option off. */
const txOn=()=>modeOn('wholesale')&&!hyper();
// The wholesale rule: how far under the street price you sell. The bar: the share of traffic under which Selective refuses.
const TX_CUT=[0,0.10,0.20,0.30],TX_BAR=[0.001,0.003,0.01];
// Gbps a network buys per unit of its traffic share (0.15% buys about 200 Gbps); prospects open at once; days a network
// will not ask again after you declined it or let its offer expire.
const TX_VOL=133e3,TX_OPEN=3,TX_NO_DECLINE=180,TX_NO_EXPIRE=90;
// A transit customer: one of the networks on the map (net: its id), an ordinary S.biz entry with city, bw and rate.
Object.assign(BIZ_T,{tcust:{l:tr('transit_market.transit_customer_a_network_on_the_map'),opts:[100,200,400,800],rate:15,lv:2,net:true}});
const txNew=()=>({cut:0,bar:0,no:{}});
function txFix(s){const o=s.tx&&typeof s.tx==='object'&&!Array.isArray(s.tx)?s.tx:{},n=txNew();
  n.cut=int(o.cut,0,TX_CUT.length-1,0);n.bar=int(o.bar,0,TX_BAR.length-1,0);
  if(o.no&&typeof o.no==='object'&&!Array.isArray(o.no))for(const k of Object.keys(o.no))if(isNet(k)&&Number.isFinite(o.no[k]))n.no[k]=Math.round(o.no[k]);
  s.tx=n;}
/* A save's transit customers and prospects (sanitize(), right after the customer lists, before anything points at them).
   Only a Wholesale game that is not a Hyperscaler has them (read from the raw save as sanitize() will settle it: a
   Hyperscaler sells cloud only and picks its charter before customers come). Each names a network on the map, not merged
   away nor another player's, in a known city at a real Gbps and price, and a network buys or asks once. */
function txBizFix(s){const r=s.rules,on=s.mode==='normal'&&!s.scn&&!!r&&typeof r==='object'&&Array.isArray(r.mods)&&r.mods.includes('wholesale')&&s.charter!=='hyper',
  gone=id=>!!(s.merged&&typeof s.merged==='object'&&isFinite(s.merged[id])),seen=new Set(),
  ok=b=>b.type!=='tcust'||on&&isNet(b.net)&&!NET[b.net].fed&&!gone(b.net)&&isCity(b.city)&&b.bw>0&&b.rate>0&&!seen.has(b.net)&&!!seen.add(b.net);
  s.biz=s.biz.filter(ok);s.offers=s.offers.filter(ok);}
/* Street price: what transit sells for in a city, $/Gbps a month. The downstream ISP's rate times what the player pays
   there for transit (region, thin market, hand-set markets) and the bandwidth market, so the price map mirrors the cost map. */
const street=c=>BIZ_T.isp.rate*regionMult(c)*mkt();
const myPrice=c=>street(c)*(1-TX_CUT[S.tx?S.tx.cut:0]);
/* Every city's street price, worked out once a day (txDay) for the map and the panels, which only read it.
   Built on first read after a load; p: price by city, lo/hi: the cheapest and the dearest. */
let TXPX=null;
function txPx(force){if(!force&&TXPX&&TXPX.s===S&&TXPX.d===S.day)return TXPX;const p={};let lo=Infinity,hi=0;
  for(const C of CITIES){const v=street(C.id);p[C.id]=v;if(!C.off){lo=Math.min(lo,v);hi=Math.max(hi,v);}}
  return TXPX={s:S,d:S.day,p,lo,hi};}
// Live transit customers, and the one of a network. compute() and ixSessions() ask often: kept by S.biz's identity and
// length (it only grows by push and shrinks by filter, which makes a new list).
let TXC=null;
function txcMap(){const B=S.biz;if(TXC&&TXC.b===B&&TXC.n===B.length)return TXC;const l=B.filter(b=>b.type==='tcust'),m=new Map(l.map(b=>[b.net,b]));return TXC={b:B,n:B.length,l,m};}
const txCusts=()=>txOn()?txcMap().l:[];
const txCust=id=>txOn()?txcMap().m.get(id):undefined;
// How much a network likes its upstream: -5% to +25% (a stable hash of this game and the network); it comes when you cut deeper.
const txLoyal=id=>(hstr(S.asn+'|'+id)%31-5)/100;
const txWins=id=>TX_CUT[S.tx.cut]>txLoyal(id);
// The day's market step, after the day's events (a hardware shock moves mkt()).
function txDay(d){txPx(true);txRound(d);}// and the weekly round of prospects (43-transit-prospects.js)
