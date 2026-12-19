/* The year's books and the market's moves, counted in the page for long scripted games (scripts/play-smart.js --new).
   WATCH is page code: it wraps dayTick() and the market's own functions to count (they run unchanged) and keeps one
   record per game year in window.__pw.years; a build without some of them (the base game) leaves those fields at zero.
   Revenue is the game's own (R.rev over each day), with business revenue split the way compute() books it: transit
   customers, capacity sold to carriers (alien waves, managed waves, dark pairs and capacity deals) and the classic rest;
   an IRU's price up front (paid in cash, not in R.rev) is counted apart. Kept apart from play-wholesale.js, whose
   tables stay as they were. */
const WATCH = String.raw`(()=>{if(window.__pw)return;const P=window.__pw={years:[],asks:new Map(),mine:new Set(),seen:new Set(),capSeen:new Set()};
  // Lexical helpers (const arrows) are not window properties: looked up by name, and missing in an older build.
  const has=f=>{try{return typeof eval(f)==='function';}catch(e){return false;}},TX=()=>has('txOn')&&txOn();
  const CAPK=['wwave','mwave','dfpair','pairs','capw','capsub','capfib'];
  const nY=()=>({prospects:0,signed:0,declined:0,classic:0,req:{peer:0,pni:0},ans:{peer:{yes:0,no:0,exp:0,moot:0},pni:{yes:0,no:0,exp:0,moot:0}},auto:0,
    hag:0,hagAns:{match:0,meet:0,let:0},gone:{},goneAll:{},cutEv:{new:0,deeper:0,eased:0,ended:0},cutMax:0,
    notices:0,withdrawn:0,disputes:0,grudges:{},renewed:0,hike:0,
    rev:{},cost:{},biz:{tx:0,cap:0,cls:0},t1days:0,capUp:0,capSales:0,capOffers:0,eg:{},egAll:0,loansIn:0,cash0:Math.round(S.cash),day0:S.day});
  P.y=nY();
  // Only function declarations can be wrapped (they are the page's globals).
  const W=(name,after,pre)=>{const f=window[name];if(typeof f!=='function')return;window[name]=function(...a){const p=pre?pre(...a):undefined;const r=f.apply(this,a);after(r,a,p);return r;};};
  W('txOffer',r=>{if(r)P.y.prospects++;});
  W('txDeskAdd',()=>{P.y.auto++;});
  W('txAskAdd',(r,[n,k])=>{if(!r)return;P.y.req[k]++;const a=S.tx.ask[S.tx.ask.length-1];P.asks.set(a.id,k);});
  W('txAskNo',(r,[a,ev])=>{if(ev==='exp'){P.y.ans[a.k].exp++;P.asks.delete(a.id);}});
  W('txHaggle',r=>{if(r)P.y.hag++;});
  W('clGone',(r,[b,why])=>{P.y.goneAll[why]=(P.y.goneAll[why]||0)+1;if(b.type!=='tcust')return;P.y.gone[why]=(P.y.gone[why]||0)+1;});
  W('clRenew',(r,[b,rate],was)=>{if(b.type!=='tcust')return;P.y.renewed++;if(typeof TX_HIKE!=='undefined'&&rate>was*(1+TX_HIKE))P.y.hike++;},b=>b.rate);
  W('txWarSay',(r,[s,c,p,was])=>{const e=P.y.cutEv;if(p>was)e[was>0?'deeper':'new']++;else e[p>0?'eased':'ended']++;P.y.cutMax=Math.max(P.y.cutMax,p);});
  W('txGrudgeStart',(r,[id,why])=>{if(!r)return;if(why==='ratio'||why==='vol')P.y.notices++;else P.y.grudges[why]=(P.y.grudges[why]||0)+1;});
  W('txWithdraw',(r,a,had)=>{if(had&&!txNotice(a[0].id))P.y.withdrawn++;},n=>has('txNotice')&&!!txNotice(n.id));
  W('txDisputeDay',(r,[d])=>{for(const id in S.tx.m){const e=S.tx.m[id];if((e.gw==='ratio'||e.gw==='vol')&&e.ga===d)P.y.disputes++;}});
  W('cmSell',(r,a)=>{P.y.capSales++;P.y.capUp+=a[4]||0;});
  // The player's answers, as the actions run (requests, prospects, haggles): what it answered is not moot.
  const A=(name,f)=>{const g=ACT[name];if(typeof g!=='function')return;ACT[name]=function(x){return f(g,x||{});};};
  A('txAsk',(g,x)=>{const a=((S.tx&&S.tx.ask)||[]).find(y=>y.id===x.id),r=g(x);if(a&&!S.tx.ask.some(y=>y.id===a.id)){P.mine.add(a.id);P.y.ans[a.k][x.yes?'yes':'no']++;}return r;});
  A('accept',(g,x)=>{const o=S.offers.find(y=>y.id===x.id),n=S.biz.length,r=g(x);if(o&&!S.offers.includes(o)&&S.biz.length>=n){if(o.type==='tcust')P.y.signed++;else P.y.classic++;}return r;});
  A('decline',(g,x)=>{const o=S.offers.find(y=>y.id===x.id),r=g(x);if(o&&o.type==='tcust'&&!S.offers.includes(o))P.y.declined++;return r;});
  for(const [k,v] of [['renewMatch','match'],['renewMeet','meet'],['renewLet','let']])A(k,(g,x)=>{const b=S.biz.find(y=>y.id===x.id),had=!!(b&&b.hag),r=g(x);if(had&&!(b.hag&&S.biz.includes(b)))P.y.hagAns[v]++;return r;});
  A('takeLoan',(g,x)=>{const c=S.cash,r=g(x);P.y.loansIn+=Math.max(0,S.cash-c);return r;});
  // Business revenue a month by group, as compute() books it (served share and all).
  const bizV=()=>{const o={tx:0,cap:0,cls:0};let ids=null;try{ids=linkIds();}catch(e){}
    for(const b of S.biz){const T=BIZ_T[b.type];if(!T||(has('capPend')&&capPend(b))||T.orbit)continue;let sf;
      try{sf=T.fiber?(fiberOk(b,ids)&&!cutOff(R,b)?1:0):T.l2?clamp((R.l2[b.id]||0)/b.bw,0,1):T.cloud?hsTenQ(R,b):sfOf(R,b.city)*((R.tgtF||{})[b.id]??1);}catch(e){sf=1;}
      const v=b.bw*b.rate*Math.min(1,sf/0.95);if(b.type==='tcust')o.tx+=v;else if(CAPK.includes(b.type))o.cap+=v;else o.cls+=v;}return o;};
  P.day=()=>{const ml=has('monLen')?monLen(S.day):30,y=P.y;for(const k in R.rev)y.rev[k]=(y.rev[k]||0)+(R.rev[k]||0)/ml;
    for(const k in R.cost)y.cost[k]=(y.cost[k]||0)+(R.cost[k]||0)/ml;for(const k in R.egT){y.eg[k]=(y.eg[k]||0)+(R.egT[k]||0);y.egAll+=R.egT[k]||0;}
    const v=bizV();for(const k in v)y.biz[k]+=v[k]/ml;
    for(const o of S.offers)if(CAPK.includes(o.type)&&!P.capSeen.has(o.id)){P.capSeen.add(o.id);y.capOffers++;}
    if(has('tierLabel')&&tierLabel()==='Tier 1'){y.t1days++;if(!P.t1first)P.t1first=S.day;}
    if(!TX())return;
    if(!has('txOffer'))for(const o of S.offers)if(o.type==='tcust'&&!P.seen.has(o.id)){P.seen.add(o.id);y.prospects++;}
    const open=new Set((S.tx.ask||[]).map(a=>a.id));for(const [id,k] of P.asks)if(!open.has(id)){if(!P.mine.has(id))y.ans[k].moot++;P.asks.delete(id);}};
  // The year's end: the state of things.
  P.end=()=>{const y=P.y,kinds={};for(const b of S.biz){const k=kinds[b.type]||(kinds[b.type]={n:0,g:0,mo:0});k.n++;k.g+=b.bw||0;k.mo+=has('bizMo')?bizMo(b):b.bw*b.rate;}
    const peers=new Set(S.pni.filter(p=>!has('pniOn')||pniOn(p)).map(p=>p.net)),ixs=Object.keys(S.ixp);let ixSes=0;
    for(const c of ixs)for(const id of ixSessions(c)){ixSes++;peers.add(id);}
    const df=S.links.filter(l=>l.kind==='df'),own=df.filter(l=>l.own&&!l.seat),rdy=l=>l.ready<=S.day;
    Object.assign(y,{day:S.day,cash:Math.round(S.cash),lvl:lvl(),tier:tierLabel(),pops:Object.keys(S.pops).length,bb:Object.values(S.pops).filter(p=>p.bb).length,
      kinds,ixs:ixs.length,ixSes,peers:peers.size,pniOn:S.pni.filter(p=>!has('pniOn')||pniOn(p)).length,pniSh:S.pni.filter(p=>p.sh).length,
      served:Math.round(R.served),demand:Math.round(R.demand),revMo:Math.round(R.revMo),costMo:Math.round(R.costMo),
      revNow:{...R.rev},costNow:{...R.cost},bizNow:bizV(),
      trG:Math.round(Object.values(R.useT||{}).reduce((a,b)=>a+b,0)),
      links:S.links.length,waves:S.links.filter(l=>l.kind==='wave').length,spec:S.links.filter(l=>l.kind==='spec').length,
      kmDug:Math.round(own.filter(l=>!l.sub&&rdy(l)).reduce((a,l)=>a+l.km,0)),kmDigging:Math.round(own.filter(l=>!rdy(l)).reduce((a,l)=>a+l.km,0)),
      kmIru:Math.round(df.filter(l=>!l.own).reduce((a,l)=>a+l.km,0)),cables:own.filter(l=>l.sub&&rdy(l)).length,cableKm:Math.round(own.filter(l=>l.sub&&rdy(l)).reduce((a,l)=>a+l.km,0)),
      seats:df.filter(l=>l.seat).length,litG:Math.round(df.reduce((a,l)=>a+(has('dfCap')?dfCap(l):0),0)),
      capSoldG:has('capSoldG')?Math.round(capSoldG()):0,capSalesMo:has('capSalesMo')?Math.round(capSalesMo()):0,conts:has('cableConts')?cableConts():0,baron:S.baronWon||0,
      loans:(S.loans||[]).length,lost:!!S.lost});
    // Tier 1: the game's reason it is not (as status says it), transit left, and each Tier 1 over what.
    if(has('t1Need')){const un=x=>String(x).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"');
      y.t1={why:isTier1()?null:un(t1Why()),won:!!S.won,first:P.t1first||null,ports:S.transit.reduce((a,t)=>a+(t.n||1),0),cities:new Set(S.transit.map(t=>t.city)).size,
        reach:Math.round((R.reach||0)*10000)/100,reachNT:Math.round((R.reachNT||0)*10000)/100,
        with:Object.fromEntries(t1Need().map(n=>{const ps=S.pni.filter(p=>p.net===n.id),on=ps.filter(pniOn).length,paid=n.pol==='paid'&&!(has('paidFree')&&paidFree(n));
          return [n.id,on?on+(on>1?' PNIs':' PNI')+(paid?', paid':''):ps.length?'ordered':'none'];}))};}
    if(TX()){const t=txPx(),cuts={};if(has('txCutIn'))for(const c in t.w)cuts[c]=Math.round(txCutIn(t,c,null)*100);
      const gr={};for(const id in S.tx.m){const e=S.tx.m[id];if(e.gu>S.day)gr[e.ga>S.day?'notice':e.gw]=(gr[e.ga>S.day?'notice':e.gw]||0)+1;}
      Object.assign(y,{custs:txCusts().length,custG:txCusts().reduce((a,b)=>a+b.bw,0),txRevMo:Math.round(txCusts().reduce((a,b)=>a+b.bw*b.rate,0)),cutsNow:cuts,grudgeNow:gr});}
    P.years.push(y);P.y=nY();};
  // A day: the books after it; a year's end every 365 days.
  const T0=dayTick;window.dayTick=function(){const r=T0.apply(this,arguments);try{P.day();if(S.day>0&&S.day%365===0)P.end();}catch(e){P.err=String(e&&e.stack||e).slice(0,300);}return r;};
})()`;

// Plain numbers for a year (the file per game, all.json): stable field names, money in dollars a year.
const NUM = (v) => Math.round(v || 0);
function row(y, meta) {
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0), eg = (k) => (y.egAll ? Math.round(1000 * (y.eg[k] || 0) / y.egAll) / 10 : 0);
  const rev = y.rev || {}, cost = y.cost || {}, revAll = sum(rev), costAll = sum(cost);
  return {
    ...meta, year: Math.round(y.day / 365), day: y.day, cash: y.cash, lost: y.lost,
    revenue: { total: NUM(revAll), eyeballs: NUM(rev.eyeballs), business: NUM(rev.business), transitCustomers: NUM(y.biz.tx), capacity: NUM(y.biz.cap),
      classicBusiness: NUM(y.biz.cls), ix: NUM(rev.ix), rest: NUM(revAll - (rev.eyeballs || 0) - (rev.business || 0) - (rev.ix || 0)), iruUpfront: NUM(y.capUp) },
    costs: { total: NUM(costAll), ...Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, NUM(v)])) },
    runningProfit: NUM(revAll - costAll), buildsAndOneOffs: NUM(y.cash - y.cash0 - (revAll - costAll) - y.loansIn - y.capUp), loansIn: NUM(y.loansIn),
    monthAtEnd: { revenue: y.revMo, cost: y.costMo, transitBill: NUM((y.costNow || {}).transit), transitCustomers: NUM((y.bizNow || {}).tx), capacity: NUM((y.bizNow || {}).cap) },
    customers: Object.fromEntries(Object.entries(y.kinds).map(([k, v]) => [k, { n: v.n, gbps: Math.round(v.g), mo: NUM(v.mo) }])),
    transitCustomers: { n: y.custs || 0, gbps: y.custG || 0, mo: y.txRevMo || 0 },
    capacity: { soldGbps: y.capSoldG, salesMo: y.capSalesMo, sales: y.capSales, offersSeen: y.capOffers, continents: y.conts, glassBaronDay: y.baron },
    market: { prospects: y.prospects, signed: y.signed, declined: y.declined, classicSigned: y.classic,
      requests: y.req, answers: y.ans, autoSessions: y.auto, haggles: y.hag, haggleAnswers: y.hagAns, renewals: y.renewed, hikes: y.hike,
      departures: y.gone, departuresAll: y.goneAll, cuts: y.cutEv, cutDeepest: Math.round(100 * y.cutMax), cutsRunning: y.cutsNow || {},
      notices: y.notices, withdrawn: y.withdrawn, disputes: y.disputes, grudges: y.grudges, grudgesRunning: y.grudgeNow || {} },
    peering: { exchanges: y.ixs, sessions: y.ixSes, peers: y.peers, pnis: y.pniOn, pnisShared: y.pniSh,
      share: { ix: eg('ix'), pni: eg('p'), transit: eg('t'), caches: eg('c'), l2: eg('l2') } },
    tier1: y.t1 ? { tier: y.tier, whyNot: y.t1.why, won: y.t1.won, firstDay: y.t1.first, daysThisYear: y.t1days, transitPorts: y.t1.ports, transitCities: y.t1.cities,
      reach: y.t1.reach, reachWithoutTransit: y.t1.reachNT, tier1s: y.t1.with } : null,
    network: { pops: y.pops, broadband: y.bb, level: y.lvl, tier: y.tier, servedGbps: y.served, demandGbps: y.demand, transitGbps: y.trG, links: y.links,
      leasedWaves: y.waves, spectrum: y.spec, kmDug: y.kmDug, kmDigging: y.kmDigging, kmIru: y.kmIru, cables: y.cables, cableKm: y.cableKm, seats: y.seats, litGbps: y.litG, loans: y.loans },
  };
}
module.exports = { WATCH, row };
