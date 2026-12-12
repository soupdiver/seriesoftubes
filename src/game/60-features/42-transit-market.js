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
/* Street price (design §3): what a network would pay per Gbps a month to buy transit in a city on its own, from the
   cheapest seller there at the price you see, times its size. Not the bandwidth market (mkt()): your transit ignores it too. */
// Per Gbps a small buyer pays more than a big one (research-prices.md): 4× at 1G to 1× at 100G, 0.85× from 400G, on log(bw).
// TX_REF: a city's street price on the map and the panels is a 10G network's.
const TX_SZ=[[1,4],[5,2.5],[10,1.6],[100,1],[400,0.85]],TX_REF=10;
function txSize(bw){const a=TX_SZ;if(!(bw>a[0][0]))return a[0][1];let i=1;while(i<a.length&&bw>=a[i][0])i++;if(i===a.length)return a[i-1][1];
  const [x0,y0]=a[i-1],[x1,y1]=a[i];return y0+(y1-y0)*Math.log(bw/x0)/Math.log(x1/x0);}
// A network never buys from itself: where it is the cheapest seller, the next one sets its price.
const txStreet=(c,bw,self)=>{const q=txPx().q[c];return q?(q[1]===self?q[2]:q[0])*txSize(bw):0;};
const txQuote=(c,bw,self)=>txStreet(c,bw,self)*(1-TX_CUT[S.tx?S.tx.cut:0]);
const street=c=>txStreet(c,TX_REF,null);
// Prices are signed and shown to the cent: a big buyer's street price is a few dollars.
const txC=v=>Math.round(v*100)/100,txFmt=v=>'$'+txC(v).toFixed(2);
/* The cheapest two sellers of every city and its street price, worked out once a day (txDay) and on first read after a
   load; the panels and quotes only read it. q: [cheapest, its id, the next] per city; p: the street price; lo/hi: the
   cheapest and the dearest. Where nobody (else) sells, a network hauls from the cheapest carrier anywhere at the city's prices. */
let TXPX=null;
function txPx(force){if(!force&&TXPX&&TXPX.s===S&&TXPX.d===S.day)return TXPX;const q={},p={},pm=S.priceMul;let lo=Infinity,hi=0;
  const put=(n,c)=>{if(!sellsAt(n,c))return;const v=transitPerG(n,c,premOnlyAt(n,c))*pm,x=q[c]||(q[c]=[Infinity,null,Infinity]);
    if(v<x[0]){x[2]=x[0];x[0]=v;x[1]=n.id;}else if(v<x[2])x[2]=v;};
  const sell=NETS.filter(n=>n.price&&!n.fed),fr={},far=c=>{const g=CITY[c].reg;// transitPerG(n,c,false) is the region's price times the city's
    if(!(g in fr))fr[g]=sell.reduce((a,n)=>Math.min(a,n.price*((n.far&&n.far[g])||1)),Infinity);return fr[g]*regionMult(c)*pm;};
  for(const n of sell){for(const c of n.pops)put(n,c);if(n.premOnly)for(const c of n.premOnly)if(!n.pops.includes(c))put(n,c);}
  for(const C of CITIES){const x=q[C.id];if(!x){const f=far(C.id);q[C.id]=[f,null,f];}else if(x[2]===Infinity)x[2]=far(C.id);
    const v=p[C.id]=q[C.id][0]*txSize(TX_REF);if(!C.off){lo=Math.min(lo,v);hi=Math.max(hi,v);}}
  return TXPX={s:S,d:S.day,q,p,lo,hi};}
// Live transit customers, and the one of a network. compute() and ixSessions() ask often: kept by S.biz's identity and
// length (it only grows by push and shrinks by filter, which makes a new list).
let TXC=null;
function txcMap(){const B=S.biz;if(TXC&&TXC.b===B&&TXC.n===B.length)return TXC;const l=B.filter(b=>b.type==='tcust'),m=new Map(l.map(b=>[b.net,b]));return TXC={b:B,n:B.length,l,m};}
const txCusts=()=>txOn()?txcMap().l:[];
const txCust=id=>txOn()?txcMap().m.get(id):undefined;
// How much a network likes its upstream: -5% to +25% (a stable hash of this game and the network); it comes when you cut deeper.
const txLoyal=id=>(hstr(S.asn+'|'+id)%31-5)/100;
const txWins=id=>TX_CUT[S.tx.cut]>txLoyal(id);
// The day's market step, after the day's events: today's street prices, then the weekly round of prospects (43-transit-prospects.js).
function txDay(d){txPx(true);txRound(d);}
