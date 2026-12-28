/* ---------- The sales agency: "Commission: Impossible" ----------
   From customer level AG_LV on, a company can leave sales to an agency instead of one of the three (38-sales-desk.js). It
   signs deals of any size after the desk's usual trial (39-sales-auto.js), settles haggles halfway without a word
   (39-sales-renewals.js), and finds deals of its own under the brief you give it (S.ag.br).
   Whoever did the work owns the customer. The agency's are marked b.ag: it found them (their offer has o.ag), signed them
   or answered their haggle. They cost AG_CUT of what they really pay, at least AG_MIN a month while it is at the desk
   (agFee(), computeMoney()). A renewal it had no part in ends that once it is gone (clRenew()).
   Every roll is a hash of the day (slR), as everywhere at the desk: a game without the agency keeps its random stream. */
const AG_LV=10,AG_CUT=0.1,AG_MIN=1e6;
/* Its own deals. AG_ODDS: the chance of a day that it looks for one; at most AG_OPEN wait. AG_MAX: the most Gbps, but for
   a big one every AG_BIG days. The same two cities, or a kind in a city, come up once in AG_YEAR days. AG_DRAWS: how many
   it thinks of on such a day. AG_JOKE: how often it takes the brief at its word, each way once in AG_JOKE_YR days. */
const AG_ODDS=0.1,AG_OPEN=3,AG_MAX=400,AG_BIG=90,AG_YEAR=365,AG_DRAWS=100,AG_JOKE=0.1,AG_JOKE_YR=730,AG_LAST=3,AG_DRY=60,AG_TRACE=0.01,AG_PART=0.05;
/* S.ag: br the brief, reg its region (null: home's), own: does it look after your customers too, ask: does it ask for
   room (38-sales-agency-room.js), min: what a deal must pay a month (slMin()), big: no big deal before this day, no: the places it leaves alone and jokes: the ones it told, each
   until a day, last: its last finds, why: what kept it from finding one the last time it looked (AG_WHY). */
const agNew=()=>({br:'empty',reg:null,own:true,ask:true,min:SL_AG_MINS[0],big:0,no:{},jokes:{},last:[],why:null});
const agOn=()=>slP()==='agency';
const agOpen=()=>rule('clock')&&!hyper()&&S.mode!=='puzzle';
// Whose offers and haggles it takes care of: its own customers' always, yours when you say so.
const agMay=x=>!!x.ag||S.ag.own;
const agFee=paid=>Math.max(agOn()?AG_MIN:0,paid*AG_CUT);
// Its offers still waiting. They are left out wherever waiting offers decide whether somebody else may call.
const agOfN=()=>S.offers.reduce((a,o)=>a+!!o.ag,0);
const agReg=()=>S.ag.reg||CITY[S.home].reg;

/* What you keep back for your own traffic in the capacity market (cmHold()) the agency keeps free between every two cities.
   Their links count together, as traffic fills them one after another; standby links are spare, not room. */
const agCap=(e,hold=cmHold(e.k))=>e.ls.reduce((a,l)=>a+(l.standby?0:capOf(l)),0)*(1-hold/100);
const agLeft=(e,hold)=>agCap(e,hold)-e.load;
/* The last question of a trial that went well (offerTrial(), on its copy of the game, b in it): a deal may not add traffic
   where less than that is left. agTight(): the routes where it does, those it would rather take first, each with the Gbps
   there without it. One over the line before is not the deal's business, nor is a trace of it, AG_PART of the deal: Auto-TE
   tops up a small wave with a big circuit and sends the rest around, and an internet customer's traffic goes a little
   everywhere (there AG_TRACE of the links does not count either). When the deal does not get through whole, the full ones
   count instead, down to a trace if there is nothing else. was: the loads without b (agWithout()), when they are known. */
const agWithout=b=>{const all=S.biz,r=R;S.biz=all.filter(x=>x!==b);compute();const was=R.load;S.biz=all;R=r;return was;};
function agTight(b,was){const short=bizWhy(b).length>0,over=Object.values(pathEdges().E).filter(e=>short?agLeft(e,0)<1e-3:agLeft(e)<-1e-6);if(!over.length)return [];
  was=was||agWithout(b);const first=((R.l2route||{})[b.id+'>'+b.city+'>'+b.city2]||[])[0],out=[];
  for(const e of over){const on=R.efg[e.k]&&R.efg[e.k].get('l2:'+b.id)||0,own=e.ls.reduce((a,l)=>a+(was[l.id]||0),0),g=on||e.load-own;
    if(g>1e-3)out.push({e,own,late:first&&first.keys.includes(e.k)?0:1,big:g>Math.max(on?0:e.cap*AG_TRACE,b.bw*AG_PART)});}
  out.sort((x,y)=>x.late-y.late||agLeft(x.e)-agLeft(y.e));const big=out.filter(x=>x.big);return big.length||!short?big:out;}
const agRoom=(b,was)=>!agOn()||!agTight(b,was).length;

// The everyday kinds it sells, circuits and internet customers.
const AG_KINDS=['ai','bulk','dia','edu','game','gpu','host','isp','l2vpn','onramp','sov','stream'];
const agPops=()=>Object.keys(S.pops).filter(c=>popUp(c)&&bizCity(c));
const agPick=(a,q)=>a[Math.floor(slR('ag|'+q+'|'+S.day)*a.length)];
const agKey=(t,a,b)=>b?hopKey(a,b):a+'|'+t;
// The path a circuit would take today; around the links that are no way through for it (no).
const agHops=(o,no=()=>false)=>{if(!o.city2)return null;const G=pinG(),p=pathWalk(G,o.city,o.city2,e=>no(e)?Infinity:BIZ_T[o.type].lat?e.lat+0.05:e.w);return p&&pathHops(G,p);};
// Auto-TE for circuits goes around a full link.
const agFull=e=>!!(S.te&&S.te.on&&S.te.l2)&&coreTE()&&agLeft(e,0)<=1e-3;
// Is there room for it on that path? Only a first look, so that the day's one trial does not go to a deal with no way through.
const agWay=o=>!!agHops(o,agFull)?.every(e=>agLeft(e)>=o.bw);
/* A deal of kind t in a city, or between two, at the price any caller pays (offerRate()): null when the desk may not sign
   it, it came up within the year, your network does not meet what it asks, or no size up to max pays your minimum. The
   biggest size that does, or one drawn with q. */
function agDeal(t,a,b,{q,max=AG_MAX,min=slMin()}={}){const T=BIZ_T[t];
  if(a===b||(T.lv||1)>lvl()||slNo(t)||(txOn()&&TX_GONE.includes(t))||S.ag.no[agKey(t,a,b)]>S.day)return null;
  const reqs=T.div?['diverse']:T.lat?['lat']:[],rate=Math.round(Math.round(offerRate(t,a,b)*(1+reqs.reduce((x,k)=>x+REQS[k].bonus,0)))*mkt());
  const fit=(CITY[a].au&&!T.l2?T.opts.slice(0,2):T.opts).filter(g=>g<=max),pay=fit.filter(g=>g*rate>=min);
  if(!pay.length){if(fit.length)S.ag.why='min';return null;}
  const o={id:uid(),city:a,city2:b||null,type:t,bw:q?agPick(pay,q):pay[pay.length-1],rate,mk:mkt(),reqs,latMax:T.lat?latMaxOf(a,b):null,exp:S.day+40,ag:true};
  if(isleOffer(o)||offerCut(o)||!reqOk(o))return null;if(b&&!agWay(o)){S.ag.why='fit';return null;}return o;}

// Where there is room to sell between two of your POPs, the emptiest first: much room, and a big share of the links.
function agRooms(){const P=new Set(agPops());
  return Object.values(pinG().E).filter(e=>P.has(e.a)&&P.has(e.b)).map(e=>({e,room:agLeft(e)})).filter(x=>x.room>0).sort((x,y)=>y.room**2/y.e.cap-x.room**2/x.e.cap);}
// Pairs of trading cities your network joins fast enough for traders.
const agFast=()=>latPairs(FIN.filter(c=>agPops().includes(c))).filter(([a,b,ms])=>latOk(ms,latMaxOf(a,b)));
// A circuit takes at most half of the room, at the size and then the price that brings most.
function* agEmpty(){const ks=AG_KINDS.filter(t=>BIZ_T[t].l2);
  for(const {e,room} of agRooms())yield ks.map(t=>agDeal(t,e.a,e.b,{max:Math.min(AG_MAX,room/2)})).filter(Boolean).sort((x,y)=>y.bw-x.bw||y.rate-x.rate)[0];}
function* agGiants(){if(S.day<S.ag.big){S.ag.why='big';return;}const P=agPops().filter(c=>MEGA.some(m=>m.c===c));
  if(P.length>1)for(let i=0;i<AG_DRAWS;i++)yield agDeal('aiwan',agPick(P,'a'+i),agPick(P,'b'+i),{q:'g'+i,max:Infinity});}
function* agTraders(){const L=agFast(),big=S.day>=S.ag.big&&slR('agbig|'+S.day)<0.5;
  if(L.length)for(let i=0;i<AG_DRAWS;i++){const [a,b]=agPick(L,'p'+i);yield big?agDeal('lowlat',a,b,{max:BIZ_T.lowlat.opts[0]}):agDeal('hft',a,b,{q:'g'+i});}}
function* agDraw(ks,at){const P=agPops();
  if(at.length)for(let i=0;i<AG_DRAWS;i++){const t=agPick(ks,'t'+i);yield agDeal(t,agPick(at,'a'+i),BIZ_T[t].l2?agPick(P,'b'+i):null,{q:'g'+i});}}
const agRegion=()=>agDraw(AG_KINDS,agPops().filter(c=>CITY[c].reg===agReg()));
const agLong=o=>({...o,term:Math.max(...CL_TERMS[clKind(o.type)])});
function* agStay(){for(const o of agDraw(AG_KINDS.filter(t=>clKind(t)==='whole'),agPops()))yield o&&agLong(o);}
// The briefs: what a deal has to be, each a generator of deals, the best first (nothing where one does not fit).
const AG_BRIEFS={
  empty:{n:N_('agency.br_empty'),d:N_('agency.bd_empty'),find:agEmpty},
  giant:{n:N_('agency.br_giant'),d:N_('agency.bd_giant'),find:agGiants},
  lat:{n:N_('agency.br_lat'),d:N_('agency.bd_lat'),find:agTraders},
  region:{n:N_('agency.br_region'),d:N_('agency.bd_region'),find:agRegion},
  stay:{n:N_('agency.br_stay'),d:N_('agency.bd_stay'),find:agStay},
};
/* Now and then it takes the brief at its word: a real customer of the smallest size, t, in the first place of at() that
   works, exempt from your minimum (one Gbps never pays it). */
const AG_JOKES={
  disk:{br:'empty',t:'bulk',n:'Blank Disk Backups',at:()=>agRooms().map(x=>[x.e.a,x.e.b]),l:N_('agency.joke_disk')},
  escape:{br:'stay',t:'dia',n:'No Way Out Escape Rooms',at:()=>agPops().map(c=>[c]),l:N_('agency.joke_escape')},
  euro:{br:'region',reg:'EU',t:'dia',at:()=>agPops().filter(c=>['fdf','run'].includes(c)).map(c=>[c]),l:N_('agency.joke_euro')},
  istanbul:{br:'region',reg:'AS',t:'dia',at:()=>agPops().filter(c=>c==='ist').map(c=>[c]),l:N_('agency.joke_istanbul')},
  ocean:{br:'region',reg:'OC',t:'dia',at:()=>agPops().filter(c=>CITY[c].reg!=='OC'&&(CITY[c].beach||pieCoast(c))).map(c=>[c]),l:N_('agency.joke_ocean')},
  sticker:{br:'lat',t:'hft',n:'Sticker Swap Exchange',at:agFast,l:N_('agency.joke_sticker')},
  tall:{br:'giant',t:'dia',n:'Big & Tall Menswear',at:()=>agPops().map(c=>[c]),l:N_('agency.joke_tall')},
};
// What kept it from finding a deal, the last time it looked.
const AG_WHY={
  big:N_('agency.why_big'),
  fit:N_('agency.why_fit'),
  full:N_('agency.why_full'),
  min:N_('agency.why_min'),
  none:N_('agency.why_none'),
};
const agJokeTxt=(id,c)=>tr(AG_JOKES[id].l,{city:CITY[c].name});
function agJoke(){if(slR('agjoke|'+S.day)>=AG_JOKE)return null;
  for(const id in AG_JOKES){const J=AG_JOKES[id];if(J.br!==S.ag.br||(J.reg&&J.reg!==agReg())||S.ag.jokes[id]>S.day)continue;
    for(const [a,b] of J.at()){const o=agDeal(J.t,a,b,{max:BIZ_T[J.t].opts[0],min:0});if(o)return {...(J.br==='stay'?agLong(o):o),name:J.n,joke:id};}}
  return null;}

// The deal it comes up with today, not on the table yet: null on most days. Its place then rests for a year.
function agFind(d){const A=S.ag;if(slR('agfind|'+d)>=AG_ODDS||agOfN()>=AG_OPEN)return null;
  for(const M of [A.no,A.jokes])for(const k in M)if(!(M[k]>d))delete M[k];
  A.why='none';let o=agJoke();if(!o)for(o of AG_BRIEFS[A.br].find())if(o)break;if(!o)return null;
  A.no[agKey(o.type,o.city,o.city2)]=d+AG_YEAR;
  if(!o.name){const L=BIZ_T[o.type].names||BIZ_N,free=L.filter(n=>!S.usedNames.includes(n));o.name=agPick(free.length?free:L,'name');}
  return o;}
/* Its step of the desk's day (slAutoRun()): the find goes through the day's trial first, and only one that passes is ever
   an offer. Returns {o, b: the customer the trial signed off, or null}, or null when there was nothing to test. */
function* agFindRun(d){const o=agFind(d),c=offerTrialOf(o);if(!c)return null;const A=S.ag,b=yield {trial:c,hx:offerHealthy(c),o,found:true};
  if(!b||!agOn()){A.why='fit';return {o,b:null};}
  A.why=null;useName(o.name);S.offers.push(o);if(o.bw>AG_MAX)A.big=d+AG_BIG;if(o.joke)A.jokes[o.joke]=d+AG_JOKE_YR;
  A.last=[{d,n:o.name,t:o.type,a:o.city,b:o.city2,bw:o.bw,mo:Math.round(bizMo(o)),...(o.joke?{joke:o.joke}:{})},...A.last].slice(0,AG_LAST);
  return {o,b};}

// Its customers: how many, their share of what all customers pay, what it costs a month, the part of that for them (cut),
// and the day the last contract ends.
function agBook(){let n=0,mo=0,all=0,te=0;for(const b of S.biz){const v=capPend(b)?0:bizMo(b);all+=v;if(b.ag){n++;mo+=v;te=Math.max(te,b.te||b.start+b.dur||0);}}
  return {n,te,share:all>0?mo/all:0,cost:R.cost.agency||0,cut:mo*AG_CUT};}
// The line on its offers and customers (bRisk()), and how it read the brief.
const agNote=x=>(x.ag?`<div class="meta">${SALES.agency.i} ${S.offers.includes(x)?tr('agency.found_it',{p:pct(AG_CUT)}):tr('agency.its_customer',{p:pct(AG_CUT)})}${x.term?' '+tr('agency.long_term',{n:x.term/12}):''}</div>`:'')
  +(x.joke?`<div class="meta">💬 ${esc(agJokeTxt(x.joke,x.city))}</div>`:'');
// Saves: its settings and memory, and the marks on customers and offers.
function agFix(s){const a=s.ag&&typeof s.ag==='object'&&!Array.isArray(s.ag)?s.ag:{},day=num(s.day,0);
  const until=(m,far,ok)=>Object.fromEntries(Object.entries(m&&typeof m==='object'&&!Array.isArray(m)?m:{}).filter(([k,v])=>ok(k)&&Number.isInteger(v)&&v>day&&v<=day+far).slice(-AG_YEAR));
  s.ag={br:own(AG_BRIEFS,a.br)?a.br:'empty',reg:own(REG,a.reg)?a.reg:null,own:a.own!==false,ask:a.ask!==false,min:SL_AG_MINS.includes(a.min)?a.min:SL_AG_MINS[0],big:int(a.big,0,day+AG_BIG,0),
    no:until(a.no,AG_YEAR,k=>/^[a-z0-9]+\|[a-z0-9]+$/.test(k)),jokes:until(a.jokes,AG_JOKE_YR,k=>own(AG_JOKES,k)),
    last:(Array.isArray(a.last)?a.last:[]).filter(x=>x&&own(BIZ_T,x.t)&&isCity(x.a)&&(!x.b||isCity(x.b))).slice(0,AG_LAST)
      .map(x=>({d:int(x.d,0,day,0),n:String(x.n).slice(0,80),t:x.t,a:x.a,b:x.b||null,bw:num(x.bw,1),mo:num(x.mo,0),...(own(AG_JOKES,x.joke)?{joke:x.joke}:{})})),
    why:own(AG_WHY,a.why)?a.why:null};
  for(const x of [...s.biz,...s.offers]){if(x.ag!==true)delete x.ag;if(!own(AG_JOKES,x.joke))delete x.joke;if(!(clKind(x.type)&&CL_TERMS[clKind(x.type)].includes(x.term)))delete x.term;}}
