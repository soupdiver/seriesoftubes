#!/usr/bin/env node
/* A Wholesale game played for years by a reasonable player, once for each peering policy, and what the transit market
   did each year (openspec/changes/v2-transit-market-moves, task 7.3). Seeded, and the same plan in every run, so the
   runs differ only by the policy.
     node scripts/play-wholesale.js [--years 5] [--seed 7] [--home fra] [--pol open,selective] [--md FILE] [--json FILE]
       [--tweak JS] (page code run after the start, to try a change) [--debug] (says which windows it closed)
       [--classic] (the same plan in a game without Wholesale; also runs on builds without it, where the market's rows
       stay empty, to compare a build with the base game)
   About a minute a game-year on the build box, most of it the late years.
   The player moves only through the game's agent facade (TUBES.call, src/agent/: the MCP server's act and advance), a
   week at a time: it grows a network city by city from the start's money (a POP with broadband, a wave to the nearest
   POP, the cheapest transit, every exchange with its route server), keeps it up (hot waves, ports and routers a size up,
   the NOC intern once hired), takes the classic customers it can, and answers the market:
   - transit prospects: signs them, unless one wants more than a quarter of what the network serves today, and buys a
     transit port that size where it signed (a city not served in full gets one too, every week);
   - peering requests: yes with 1 Gbps or more between you, else no; PNI requests: yes when it can pay, else no;
   - haggles: matches a discount up to 15%, meets one up to 30% halfway, lets the rest go.
   What the year saw is counted in the page by wrapping the market's own functions (counting only, they run unchanged):
   prospects, requests by kind and answer, sessions the policy took by itself, haggles and their answers, departures by
   reason, price cuts by city, notices, withdrawals and disputes, grudges, and transit revenue against the transit bill.
   And the year's books as the day's cash sees them (R.rev and R.cost over the month's days, transit customers apart
   from classic ones; builds and one-offs are the rest of the cash's change, net of loans taken), the customers by kind,
   and the peering at the year's end: exchanges, sessions, peers, PNIs (shared ones), what went out over each kind of
   exit in the year, and the Tier rank. */
const fs = require('node:fs');
const { load } = require('../tests/harness');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const YEARS = +opt('--years', 5), SEED = +opt('--seed', 7), HOME = opt('--home', 'fra');
const POLS = opt('--pol', 'open,selective').split(',');
// --tweak JS: page code run right after the start, to try a change without editing the game. Constants are const and
// cannot be reassigned: redefine the function that reads one instead (functions are the page's globals), e.g.
// --tweak "txLoss=eval('('+txLoss.toString().replace('TX_WAR_N','3')+')')".
const TWEAK = opt('--tweak', ''), DEBUG = args.includes('--debug'), CLASSIC = args.includes('--classic');

// In the page: the counters, kept per year in __pw.years, and the market's functions wrapped to count.
const WATCH = String.raw`(()=>{const P=window.__pw={years:[],asks:new Map(),mine:new Set(),letting:false,gone:new Set(),had:new Set(),seen:new Set()};
  const nY=()=>({prospects:0,signed:0,declined:0,req:{peer:0,pni:0},ans:{peer:{yes:0,no:0,exp:0,moot:0},pni:{yes:0,no:0,exp:0,moot:0}},auto:0,
    hag:0,hagAns:{match:0,meet:0,let:0},gone:{},cutEv:{new:0,deeper:0,eased:0,ended:0},cutMax:0,
    notices:0,withdrawn:0,disputes:0,grudges:{},txRev:0,txBill:0,classic:0,renewed:0,cancel:0,hike:0,
    rev:{},cost:{},bizTx:0,eg:{},egAll:0,loansIn:0,cash0:Math.round(S.cash)});
  P.y=nY();P.next=()=>{P.years.push(P.y);P.y=nY();};
  // A build without the market (the base game, v1) lacks some: those are not counted.
  const W=(name,after,pre)=>{const f=window[name];if(typeof f!=='function')return;window[name]=function(...a){const p=pre?pre(...a):undefined;const r=f.apply(this,a);after(r,a,p);return r;};};
  W('txOffer',r=>{if(r)P.y.prospects++;});
  W('txDeskAdd',()=>{P.y.auto++;});
  W('txAskAdd',(r,[n,k])=>{if(!r)return;P.y.req[k]++;const a=S.tx.ask[S.tx.ask.length-1];P.asks.set(a.id,k);});
  W('txAskNo',(r,[a,ev])=>{if(ev==='exp'){P.y.ans[a.k].exp++;P.asks.delete(a.id);}});
  W('txHaggle',r=>{if(r)P.y.hag++;});
  W('clGone',(r,[b,why])=>{if(b.type!=='tcust')return;P.gone.add(b.id);if(!P.letting)P.y.gone[why]=(P.y.gone[why]||0)+1;});
  W('clRenew',(r,[b,rate],was)=>{if(b.type!=='tcust')return;P.y.renewed++;if(typeof TX_HIKE!=='undefined'&&rate>was*(1+TX_HIKE))P.y.hike++;},b=>b.rate);
  W('txWarSay',(r,[s,c,p,was])=>{const e=P.y.cutEv;if(p>was)e[was>0?'deeper':'new']++;else e[p>0?'eased':'ended']++;P.y.cutMax=Math.max(P.y.cutMax,p);});
  W('txGrudgeStart',(r,[id,why,ga])=>{if(!r)return;if(why==='ratio'||why==='vol')P.y.notices++;else P.y.grudges[why]=(P.y.grudges[why]||0)+1;});
  W('txWithdraw',(r,a,had)=>{if(had&&!txNotice(a[0].id))P.y.withdrawn++;},n=>!!txNotice(n.id));
  W('txDisputeDay',(r,[d])=>{for(const id in S.tx.m){const e=S.tx.m[id];if((e.gw==='ratio'||e.gw==='vol')&&e.ga===d)P.y.disputes++;}});
  // Who would switch at your price (the city panel's count), at home and over every POP city, and by how much the
  // saving beats what each needs (gain − thrIn, the median, at home).
  const sw=c=>{if(!has('txLedger'))return {b:0,w:0,mid:null};const b=txBuyers(c),m=b.map(n=>{const L=txLedger(n);return L&&L.g.tx!=null?L.g.tx-thrIn(n.id):null;}).filter(x=>x!==null).sort((a,b)=>a-b);
    return {b:b.length,w:b.reduce((a,n)=>a+txBuys(n,txLedger(n)),0),mid:m.length?Math.round(m[m.length>>1]*100):null};};
  // A day: requests that went away unanswered and not expired were moot; the day's transit revenue and transit bill.
  const TX=()=>typeof txOn==='function'&&txOn(),has=f=>typeof window[f]==='function';
  // The day's books: what dayTick() adds to the cash, by line; transit customers' share of business revenue.
  const books=()=>{const ml=has('monLen')?monLen(S.day):30,y=P.y;for(const k in R.rev)y.rev[k]=(y.rev[k]||0)+(R.rev[k]||0)/ml;
    for(const k in R.cost)y.cost[k]=(y.cost[k]||0)+(R.cost[k]||0)/ml;
    for(const k in R.egT){y.eg[k]=(y.eg[k]||0)+(R.egT[k]||0);y.egAll+=R.egT[k]||0;}};
  P.day=()=>{books();if(!TX())return;
    // A build without txOffer() (v1): prospects are the transit offers first seen that day.
    if(!has('txOffer'))for(const o of S.offers)if(o.type==='tcust'&&!P.seen.has(o.id)){P.seen.add(o.id);P.y.prospects++;}
    const open=new Set((S.tx.ask||[]).map(a=>a.id));for(const [id,k] of P.asks)if(!open.has(id)){if(!P.mine.has(id))P.y.ans[k].moot++;P.asks.delete(id);}
    // A customer gone without leaving at a renewal (clGone) cancelled mid-term over service (day-tick's mood at 0).
    const now=new Set(txCusts().map(b=>b.id));for(const id of P.had)if(!now.has(id)&&!P.gone.has(id))P.y.cancel++;P.had=now;P.gone.clear();
    // The day you can first sell transit: who at home would switch then.
    if(!P.first&&has('txBuyers')&&lvl()>=BIZ_T.tcust.lv&&reachSolo()>0.99&&sfOf(R,S.home)>=TX_SF)P.first={day:S.day,...sw(S.home)};
    let v=0;for(const b of txCusts())v+=b.bw*b.rate*Math.min(1,sfOf(R,b.city)/0.95);P.y.txRev+=v/30;P.y.txBill+=((R.cost&&R.cost.transit)||0)/30;
    P.y.bizTx+=v/(has('monLen')?monLen(S.day):30);};
  // The year's end: the state of things.
  P.end=()=>{const kinds={};for(const b of S.biz){const k=kinds[b.type]||(kinds[b.type]={n:0,g:0,mo:0});k.n++;k.g+=b.bw||0;k.mo+=bizMo(b);}
    const peers=new Set(S.pni.filter(p=>pniOn(p)).map(p=>p.net)),ixs=Object.keys(S.ixp);let ixSes=0;
    for(const c of ixs)for(const id of ixSessions(c)){ixSes++;peers.add(id);}
    Object.assign(P.y,{kinds,ixs:ixs.length,ixSes,peers:peers.size,pniOn:S.pni.filter(p=>pniOn(p)).length,pniSh:S.pni.filter(p=>p.sh).length,
      tier:tierLabel(),t1:isTier1(),t2:isTier2(),egNow:{...R.egT},revNow:{...R.rev},costNow:{...R.cost},
      day:S.day,cash:Math.round(S.cash),pops:Object.keys(S.pops).length,lvl:S.lvl,served:Math.round(R.served),demand:Math.round(R.demand),sessions:R.sessions,pni:S.pni.length,
      revMo:Math.round(R.revMo),costMo:Math.round(R.costMo),txBillMo:Math.round((R.cost&&R.cost.transit)||0),
      trG:Math.round(Object.values(R.useT||{}).reduce((a,b)=>a+b,0)),viaT:Math.round(100*Object.values(R.useT||{}).reduce((a,b)=>a+b,0)/Math.max(1,R.served))});
    if(!TX()){P.next();return;}
    const t=txPx(),cuts={};if(has('txCutIn'))for(const c in t.w)cuts[c]=Math.round(txCutIn(t,c,null)*100);
    const gr={};for(const id in S.tx.m){const e=S.tx.m[id];if(e.gu>S.day)gr[e.ga>S.day?'notice':e.gw]=(gr[e.ga>S.day?'notice':e.gw]||0)+1;}
    const moods=Object.values(S.tx.m||{}).map(e=>e.md);
    const all=Object.keys(S.pops).map(sw);P.y.swHome=sw(S.home);P.y.swAll={b:all.reduce((a,x)=>a+x.b,0),w:all.reduce((a,x)=>a+x.w,0)};
    Object.assign(P.y,{custs:txCusts().length,custG:txCusts().reduce((a,b)=>a+b.bw,0),
      exc:Object.values(S.tx.ovr||{}).filter(o=>o.k==='peer').length,cutsNow:cuts,grudgeNow:gr,
      moodLo:moods.filter(m=>m<=-50).length,moodHi:moods.filter(m=>m>=50).length,
      txRevMo:Math.round(txCusts().reduce((a,b)=>a+b.bw*b.rate,0)),
      // Your content share (per mille, as disputes see it) and the closest a big peer came to giving notice: what you
      // send it over what it allows (snd / maxRatio / TX_DRIFT), the highest.
      mix:has('txMyMix')?txMyMix().content:null,drift:!has('txBigSel')?null:Math.round(100*Math.max(0,...[...txFree()].map(id=>NET[id]).filter(n=>n&&txBigSel(n)).map(n=>{const p=txPair(n);return p.out>=1000?p.snd/txCond(n,txPniLit(n.id)).maxRatio/TX_DRIFT:0;})))/100,
      // What customers pay against your own price for transit in their city (the cheapest seller there at list price, a Gbps).
      mgn:Math.round(100*txCusts().reduce((a,b)=>a+b.bw*b.rate,0)/Math.max(1,txCusts().reduce((a,b)=>a+b.bw*(txPx().q[b.city]||[1])[0],0)))/100,
      viaT:Math.round(100*Object.values(R.useT||{}).reduce((a,b)=>a+b,0)/Math.max(1,R.served))});P.next();};
})()`;

function game(pol) {
  const g = load({ seed: SEED, agent: true });
  const { ev } = g;
  const call = (tool, a = {}) => { g.dom.window.__a = JSON.parse(JSON.stringify(a)); return JSON.parse(ev(`JSON.stringify(TUBES.call(${JSON.stringify(tool)},__a))`) || 'null'); };
  const act = (action, a = {}) => { try { return call('act', { action, args: a }); } catch (e) { return { outcome: 'error', why: String(e.message || e).slice(0, 200) }; } };
  const js = (x) => JSON.parse(ev(`JSON.stringify(${x})`));
  // The start: a Normal game with the Wholesale option, as the title screen starts one (new_game has no options).
  ev(`UI.pitched=true;beginGame('Tubes Inc',${JSON.stringify(HOME)},{mode:'normal',preset:'oncall',rules:{mods:${CLASSIC ? '[]' : "['wholesale']"}}});if(UI.pendGame)ACT.pitchSkip();UI.started=true;UI.speed=0;closeModal();compute();`);
  if (TWEAK) ev(TWEAK);
  ev(WATCH);
  if (pol !== 'open') act('peerPol', { p: pol });
  const reserve = () => Math.max(60000, 1.5 * js('R.costMo||0'));
  const can = (x) => js('S.cash') >= x + reserve();
  // The cities to grow into: the biggest that can be home to a POP, nearest to the network first.
  const BIG = js(`ALLC.filter(c=>!CITY[c].ixOnly&&!CITY[c].cn&&!CITY[c].off).sort((a,b)=>CITY[b].P-CITY[a].P||(a<b?-1:1)).slice(0,45)`);
  const next = () => js(`(()=>{const p=Object.keys(S.pops),d=c=>Math.min(...p.map(x=>kmBetween(x,c)));
    return ${JSON.stringify(BIG)}.filter(c=>!S.pops[c]).map(c=>[c,d(c)]).sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1))[0]||null;})()`);
  const near = (c, k) => js(`Object.keys(S.pops).filter(x=>x!==${JSON.stringify(c)}).sort((a,b)=>kmBetween(a,${JSON.stringify(c)})-kmBetween(b,${JSON.stringify(c)})||(a<b?-1:1)).slice(0,${k})`);
  const ixUp = (c) => { for (const x of js(`ixIdsIn(${JSON.stringify(c)}).filter(x=>ixName(x)&&S.ixp[x]===undefined)`)) { act('buyIx', { city: x, tier: 1, signed: true }); if (js(`S.ixp[${JSON.stringify(x)}]!==undefined`)) { act('rs', { city: x }); act('peerAll', { city: x }); } } };
  // Transit for need Gbps more at c: a port that size from the cheapest seller not there yet (routers first).
  const capUp = (c, need) => { const t = js(`Math.min(PORT.length-1,Math.max(1,PORT.findIndex(p=>p.g>=${need})<0?PORT.length-1:PORT.findIndex(p=>p.g>=${need})))`);
    if (!can(js(`PORT[${t}].setup`) + 20000)) return;
    for (let k = 0; k < 3 && !js(`portOk(${JSON.stringify(c)},${t})`); k++) act('upRouter', { city: c });
    trUp(c, t); };
  const trUp = (c, tier = 1) => { const n = js(`(NETS.filter(n=>n.price&&!n.fed&&sellsAt(n,${JSON.stringify(c)})&&!S.transit.some(t=>t.city===${JSON.stringify(c)}&&t.net===n.id)).sort((a,b)=>a.price*netMult(a,${JSON.stringify(c)})-b.price*netMult(b,${JSON.stringify(c)})||(a.id<b.id?-1:1))[0]||{}).id||null`); if (n) act('buyTransit', { city: c, net: n, tier }); };
  const wave = (a, b, tier = 1) => { for (const c of [a, b]) for (let k = 0; k < 3 && !js(`waveOk(${JSON.stringify(a)},${JSON.stringify(b)},${tier})`); k++) act('upRouter', { city: c }); return act('buildLink', { a, b, tier }); };
  // A new city: about what it costs, then the POP, broadband, a wave to the nearest POP (two once there are five),
  // the cheapest transit and every exchange.
  const grow = () => {
    const n = next(); if (!n) return false;
    const [c] = n, est = js(`popCost(${JSON.stringify(c)})+bbCost(${JSON.stringify(c)})`) + 60000;
    if (!can(est)) return false;
    act('buildPop', { city: c }); if (!js(`!!S.pops[${JSON.stringify(c)}]`)) { BIG.splice(BIG.indexOf(c), 1); return false; }
    act('launchBB', { city: c });
    for (const b of near(c, js('Object.keys(S.pops).length') > 5 ? 2 : 1)) wave(b, c, 1);
    trUp(c, 1); ixUp(c);
    return true;
  };
  // Upkeep: what is over three quarters full goes a size up (the NOC intern does ports and routers once hired).
  const upkeep = () => {
    if (!js('opsHired()') && js('opsCanHire()') && can(50000)) { act('opsHire', { id: 'kevin' }); act('closeModal'); for (const k of ['transit', 'routers', 'repair']) if (js(`opsHired()&&!S.ops.on.${k}`)) act('opsToggle', { k }); }
    // A city not served in full gets more transit.
    for (const c of js(`Object.keys(S.pops).filter(c=>popUp(c)&&sfOf(R,c)<0.97)`)) capUp(c, js(`Math.max(100,...S.transit.filter(t=>t.city===${JSON.stringify(c)}).map(t=>PORT[t.tier].g*2))`));
    for (const l of js(`S.links.filter(l=>l.kind==='wave'&&l.tier<LT.length-1&&!linkDown(l)&&(R.load[l.id]||0)>=LT[l.tier].g*0.75).map(l=>[l.id,l.a,l.b,l.tier])`)) {
      const [id, a, b, t] = l; if (!can(js(`Math.round(waveMo(kmBetween(${JSON.stringify(a)},${JSON.stringify(b)}),isSub(${JSON.stringify(a)},${JSON.stringify(b)}),${t + 1}))`) * 2)) continue;
      for (const c of [a, b]) for (let k = 0; k < 3 && !js(`waveOk(${JSON.stringify(a)},${JSON.stringify(b)},${t + 1})`); k++) act('upRouter', { city: c });
      act('upLink', { id, tier: t + 1 });
    }
    if (!js('opsHired()&&S.ops.on.transit')) for (const [id] of js(`S.transit.filter(t=>((R.useT&&R.useT[t.id])||0)>=lagCap(PORT[t.tier].g,t.n)*0.75).map(t=>[t.id])`)) if (can(30000)) act('lagT', { id, d: 1 });
    for (const x of js(`Object.keys(S.ixp).filter(x=>!(S.myIx&&S.myIx[x])&&((R.useIx&&R.useIx[x])||0)>=lagCap(PORT[S.ixp[x]].g,(S.ixn||{})[x])*0.75)`)) if (can(30000)) act('lagIx', { city: x, d: 1 });
    if (!js('opsHired()&&S.ops.on.routers')) for (const [c, r] of js(`Object.keys(S.pops).filter(c=>(R.nodeLoad[c]||0)/(R.nodeCap[c]||nodeCap(c)||1)>0.8).map(c=>[c,S.pops[c].routers||1])`)) if (can(80000)) act(r < 2 ? 'addRouter' : 'upRouter', { city: c });
  };
  // The market: prospects, classic offers, requests and haggles.
  const answer = () => {
    const served = js('R.served||0');
    for (const o of js(`S.offers.map(o=>({id:o.id,t:o.type,bw:o.bw,city:o.city}))`)) {
      if (o.t === 'tcust') { const yes = o.bw <= served * 0.25, n = js('txCusts().length'); act(yes ? 'accept' : 'decline', { id: o.id }); if (!yes) ev('__pw.y.declined++'); else if (js('txCusts().length') > n) { ev('__pw.y.signed++'); capUp(o.city, o.bw); } }
      else if (can(20000)) { const n = js('S.biz.length'); act('accept', { id: o.id }); if (js('S.biz.length') > n) ev('__pw.y.classic++'); }
    }
    for (const a of js(`((S.tx&&S.tx.ask)||[]).map(a=>({id:a.id,k:a.k,g:a.g,net:a.net,city:a.city}))`)) {
      let yes = a.k === 'peer' ? a.g >= 1 : js(`(()=>{const q=txAskPni(S.tx.ask.find(x=>x.id===${JSON.stringify(a.id)}));return !!q&&!q.why&&S.cash>=q.cost+${reserve()};})()`);
      ev(`__pw.mine.add(${JSON.stringify(a.id)})`);
      act('txAsk', { id: a.id, yes });
      // A PNI it could not order stays open: then the answer is no.
      if (yes && js(`S.tx.ask.some(x=>x.id===${JSON.stringify(a.id)})`)) { act('txAsk', { id: a.id, yes: false }); yes = false; }
      ev(`__pw.y.ans.${a.k}.${yes ? 'yes' : 'no'}++`);
    }
    for (const b of js(`S.biz.filter(b=>b.type==='tcust'&&b.hag).map(b=>({id:b.id,r:b.rate,h:b.hag.rate}))`)) {
      const off = 1 - b.h / b.r, how = off <= 0.15 ? 'match' : off <= 0.30 ? 'meet' : 'let';
      if (how === 'let') ev('__pw.letting=true');
      act(how === 'match' ? 'renewMatch' : how === 'meet' ? 'renewMeet' : 'renewLet', { id: b.id });
      ev('__pw.letting=false');
      ev(`__pw.y.hagAns.${how}++`);
    }
  };
  const loans = () => { if (js('S.cash') >= 60000 || js('(S.loans||[]).length') >= 2) return; const o = js(`(S.loanOffers||[]).filter(o=>!BANKS[o.bank].equity).map(o=>o.id)[0]||null`); if (o) { const c0 = js('S.cash'); act('takeLoan', { id: o }); act('closeModal'); ev(`__pw.y.loansIn+=${js('S.cash') - c0}`); } };
  const days = YEARS * 365;
  for (let d = 1; d <= days; d++) {
    if (d % 7 === 1) { loans(); answer(); upkeep(); for (let k = 0; k < 2 && grow(); k++); }
    // A window an action left open (a level, a choice it asks for) is closed before time runs.
    if (js('apiModalOpen()')) { if (DEBUG) console.error(d, js(`apiText($('modal')).slice(0,160)`)); act('closeModal'); }
    const r = call('advance', { days: 1 });
    if (r && r.stoppedBecause === 'a window opened') act('closeModal');
    ev('__pw.day()');
    if (js('!!S.lost')) { console.error(`${pol}: bankrupt on day ${d}`); break; }
    if (d % 365 === 0) { ev('__pw.end()'); process.stderr.write(`${pol}: year ${d / 365} ${JSON.stringify(js('__pw.years[__pw.years.length-1]')).slice(0, 300)}\n`); }
  }
  const out = { pol, first: js('__pw.first||null'), years: js('__pw.years'), errors: g.errors.slice(0, 5) };
  g.dom.window.close();
  return out;
}

// The tables: one per run, a column per year.
const ROWS = [
  ['Transit prospects (offers opened)', (y) => y.prospects],
  ['… signed / declined by the player', (y) => `${y.signed} / ${y.declined}`],
  ['Peering requests (yes / no / expired / moot)', (y) => `${y.req.peer} (${y.ans.peer.yes} / ${y.ans.peer.no} / ${y.ans.peer.exp} / ${y.ans.peer.moot})`],
  ['PNI requests (yes / no / expired / moot)', (y) => `${y.req.pni} (${y.ans.pni.yes} / ${y.ans.pni.no} / ${y.ans.pni.exp} / ${y.ans.pni.moot})`],
  ['Sessions the policy took by itself', (y) => y.auto],
  ['Haggles (matched / met / let go / unanswered)', (y) => `${y.hag} (${y.hagAns.match} / ${y.hagAns.meet} / ${y.hagAns.let} / ${Math.max(0, y.hag - y.hagAns.match - y.hagAns.meet - y.hagAns.let)})`],
  ['Renewals (hikes over TX_HIKE)', (y) => `${y.renewed} (${y.hike})`],
  ['Departures at renewal by reason', (y) => Object.entries(y.gone).map(([k, v]) => `${k} ${v}`).join(', ') || '0'],
  ['Cancelled mid-term over service', (y) => y.cancel],
  ['Price cuts (new / deeper / eased / ended), deepest', (y) => `${y.cutEv.new} / ${y.cutEv.deeper} / ${y.cutEv.eased} / ${y.cutEv.ended}, ${Math.round(y.cutMax * 100)}%`],
  ['Cuts running at year end (city %)', (y) => Object.entries(y.cutsNow).map(([c, p]) => `${c} ${p}`).join(', ') || 'none'],
  ['Notices / withdrawn / disputes started', (y) => `${y.notices} / ${y.withdrawn} / ${y.disputes}`],
  ['Your content share; closest big peer to a notice (1 = notice)', (y) => `${y.mix}‰; ${y.drift}`],
  ['Grudges started (why)', (y) => Object.entries(y.grudges).map(([k, v]) => `${k} ${v}`).join(', ') || '0'],
  ['Grudges and notices running at year end', (y) => Object.entries(y.grudgeNow).map(([k, v]) => `${k} ${v}`).join(', ') || '0'],
  ['Exceptions (let in) at year end', (y) => y.exc],
  ['Transit customers at year end (Gbps)', (y) => `${y.custs} (${y.custG})`],
  ['Transit revenue in the year', (y) => `$${Math.round(y.txRev / 1000)}k`],
  ['Transit bill in the year', (y) => `$${Math.round(y.txBill / 1000)}k`],
  ['Transit revenue / bill a month at year end', (y) => `$${Math.round(y.txRevMo / 1000)}k / $${Math.round(y.txBillMo / 1000)}k`],
  ['Customers pay / your own list price there; traffic over transit', (y) => `${y.mgn}×; ${y.viaT}%`],
  ['… a Gbps sold / a Gbps over your transit', (y) => `$${(y.txRevMo / Math.max(1, y.custG)).toFixed(2)} / $${(y.txBillMo / Math.max(1, y.trG)).toFixed(2)} (${y.trG} Gbps)`],
  ['Revenue / costs a month at year end', (y) => `$${Math.round(y.revMo / 1000)}k / $${Math.round(y.costMo / 1000)}k`],
  ['Cash at year end', (y) => `$${Math.round(y.cash / 1000)}k`],
  ['Network: POPs, level, Gbps served, sessions, PNIs', (y) => `${y.pops}, L${y.lvl}, ${y.served}, ${y.sessions}, ${y.pni}`],
  ['Classic customers signed', (y) => y.classic],
  ['Would switch at your price: home city (median margin) / all POP cities', (y) => `${y.swHome.w} of ${y.swHome.b} (${y.swHome.mid}%) / ${y.swAll.w} of ${y.swAll.b}`],
];
// The books and the peering, in every build: what the year's cash saw by line, and the state at its end.
const k$ = (v) => `$${Math.round((v || 0) / 1000)}k`, sh = (y, k) => `${Math.round(100 * (y.eg[k] || 0) / Math.max(1, y.egAll))}%`;
const LINKS = ['links', 'optical', 'nni'], OWN = ['transit', 'ix', 'pni', 'pops', 'loans', ...LINKS];
const BOOKS = [
  ['Revenue: eyeballs / classic business / transit customers / the rest', (y) => [y.rev.eyeballs, (y.rev.business || 0) - y.bizTx, y.bizTx,
    Object.entries(y.rev).filter(([k]) => !['eyeballs', 'business'].includes(k)).reduce((a, [, v]) => a + v, 0)].map(k$).join(' / ')],
  ['Costs: transit / exchanges / PNIs / links and fibre / POPs', (y) => [y.cost.transit, y.cost.ix, y.cost.pni, LINKS.reduce((a, k) => a + (y.cost[k] || 0), 0), y.cost.pops].map(k$).join(' / ')],
  ['Costs: loans / the rest', (y) => [y.cost.loans, Object.entries(y.cost).filter(([k]) => !OWN.includes(k)).reduce((a, [, v]) => a + v, 0)].map(k$).join(' / ')],
  ['Running profit / builds and one-offs / loans taken', (y) => { const op = Object.values(y.rev).reduce((a, b) => a + b, 0) - Object.values(y.cost).reduce((a, b) => a + b, 0);
    return [op, y.cash - y.cash0 - op - y.loansIn, y.loansIn].map(k$).join(' / '); }],
  ['Customers by kind (Gbps)', (y) => Object.entries(y.kinds).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} (${Math.round(v.g)})`).join(', ') || '0'],
  ['Exchanges, sessions there; peers; PNIs up (shared)', (y) => `${y.ixs}, ${y.ixSes}; ${y.peers}; ${y.pniOn} (${y.pniSh})`],
  ['Traffic in the year over exchanges / PNIs / transit / caches', (y) => ['ix', 'p', 't', 'c'].map((k) => sh(y, k)).join(' / ')],
  ['Tier rank (Tier 1 test / Tier 2 test)', (y) => `${y.tier} (${y.t1 ? 'yes' : 'no'} / ${y.t2 ? 'yes' : 'no'})`],
  ['Gbps served of demand', (y) => `${y.served} of ${y.demand}`],
];
const cell = (f, y) => { try { const v = f(y); return v === undefined || /undefined|NaN/.test(String(v)) ? '–' : v; } catch (e) { return '–'; } };
const runs = POLS.map((p) => game(p));
let md = `Seed ${SEED}, home ${HOME}, ${YEARS} years${CLASSIC ? ', classic (no Wholesale)' : ''}${TWEAK ? `, tweak \`${TWEAK}\`` : ''}.\n`;
for (const r of runs) {
  md += `\n### ${r.pol[0].toUpperCase() + r.pol.slice(1)}\n\n${r.first ? `The first day it could sell transit at home (day ${r.first.day}), ${r.first.w} of ${r.first.b} networks there would have switched at its price (median margin ${r.first.mid}%).\n\n` : ''}| | ${r.years.map((_, i) => `Year ${i + 1}`).join(' | ')} |\n|---|${r.years.map(() => '--:').join('|')}|\n`;
  for (const [l, f] of [...ROWS, ...BOOKS]) md += `| ${l} | ${r.years.map((y) => cell(f, y)).join(' | ')} |\n`;
  if (r.errors.length) md += `\nPage errors: ${r.errors.map((e) => '`' + String(e).slice(0, 160) + '`').join(', ')}\n`;
}
console.log(md);
if (opt('--md', null)) fs.writeFileSync(opt('--md', null), md);
if (opt('--json', null)) fs.writeFileSync(opt('--json', null), JSON.stringify({ seed: SEED, home: HOME, years: YEARS, classic: CLASSIC, tweak: TWEAK, runs }, null, 1));
