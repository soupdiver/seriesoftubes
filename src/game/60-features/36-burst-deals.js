/* ---------- Burstable IP (the Burst challenge option) ----------
   How carriers really sell IP transit and business internet: a commit the customer always pays for (b.bw), a port that
   caps what it can send (b.port), and what goes over the commit billed on the 95th percentile at a dearer price
   (b.brate). Each buyer bursts for one reason (b.why, a key of BURST_WHY in 10-businesses.js) on the days the event
   calendar (35-event-calendar.js) gives it; on other days it sends b.base of its commit. Only in a Normal game started
   with the Burst option, never for a Hyperscaler (it sells cloud only, rule M7).
   On a customer: port, brate, why, base; hist (Gbps carried, the last 30 days, as transit's t.hist), drop (dropped
   bursts, fading), patch and plen (a game studio's next patch day, and how many days it runs). Overbooking at the desk: 36-burst-overbook.js. */
const BURST_BRATE=1.5;            // the price over the commit, against the commit's own
const BURST_PORT=[1.5,2,2,3,4,8]; // ports, in commits: 100G burstable to 150G, 200G, 300G, 400G or 800G
const burstOn=()=>modeOn('burst')&&!hyper();
const isBurst=b=>!!b&&b.type==='burst';
// An offer at one of your POPs: the commit grows with your level, the port is an uneven step above it.
function spawnBurst(){const mine=spMine(Object.keys(S.pops).filter(bizCity));if(!mine.length)return;const T=BIZ_T.burst;
  const why=pick(Object.keys(BURST_WHY)),W=BURST_WHY[why],list=W.names.filter(n=>!S.usedNames.includes(n)),name=list.length?pick(list):pick(W.names);useName(name);
  const bw=pick(T.opts.slice(0,Math.max(2,Math.min(T.opts.length,lvl()-1)))),port=Math.round(bw*pick(BURST_PORT)),rate=T.rate,base=Math.round((0.5+Math.random()*0.4)*100)/100;
  S.offers.push({id:uid(),city:pick(mine),city2:null,name,type:'burst',bw,port,rate,brate:Math.round(rate*BURST_BRATE),why,base,reqs:[],exp:S.day+40});}
// The fields an offer hands to the customer it becomes (offerCustomer(), 90-automation.js).
const burstFields=o=>isBurst(o)?{port:o.port,brate:o.brate,why:o.why,base:o.base}:{};
const burstWhy=b=>`${BURST_WHY[b.why].i} ${tr(BURST_WHY[b.why].l)}`;
// A signed customer (one with a history) also shows its 95th percentile and this month's bill.
function burstTerms(o){const t=tr('burst.terms',{commit:fmtG(o.bw),port:fmtG(o.port),price:fmt$(o.bw*o.rate),brate:fmt$(o.brate),why:burstWhy(o)});
  if(!o.hist)return t;const cur=burstToday(o)*burstSf(o);return t+' · '+tr('burst.billed',{p95:fmtG(burstP95(o,cur)),price:fmt$(burstBill(o,cur))});}
// Saves: a port above the commit, a known reason, a base share in range, a history of at most 30 finite days.
function fixBurst(b){if(!isBurst(b))return b;if(!own(BURST_WHY,b.why))b.why='news';b.bw=Math.max(1,b.bw);b.port=num(b.port,b.bw*2);if(!(b.port>b.bw))b.port=b.bw*2;
  b.brate=Math.max(0,num(b.brate,Math.round(b.rate*BURST_BRATE)));b.base=clamp(num(b.base,0.7),0.3,1);
  if(b.hist!==undefined)b.hist=(Array.isArray(b.hist)?b.hist:[]).map(v=>+v).filter(v=>Number.isFinite(v)&&v>=0).slice(-30);
  if(b.drop!==undefined)b.drop=Math.max(0,num(b.drop,0));if(b.patch!==undefined)b.patch=Math.max(0,Math.round(num(b.patch,0)));if(b.plen!==undefined)b.plen=clamp(Math.round(num(b.plen,1)),1,7);return b;}

/* ---- Traffic and billing (tasks group 3) ----
   burstToday(b): the Gbps b sends today, worked out once a day; compute() adds it to its city's demand.
   burstRev(b,sf): what b pays a month at served share sf, for compute()'s revenue. burstMo(b): its monthly bill as the
   customer list shows it. burstDay(d): the day tick, after routing: history, dropped bursts. */
const BURST_OK=0.9,BURST_MOOD=60,BURST_FLOOR=50,BURST_FADE=0.99,BURST_CUT=0.1,BURST_CUT_MAX=0.3;
// Today's traffic per customer, {g: Gbps sent, s: burst strength}, filled the first time a customer is asked for on a
// day: compute() runs on every routing change, so it only reads this. Keyed on the day, not on S, so the route worker,
// which gets a fresh copy of S for every routing, keeps it too. Not saved: the rolls give it back on load.
let BURST_C={a:null,d:-1,m:new Map()};
// A stable roll in [0,1): ids come from the clock, so the key is who the customer is and when it signed.
const burstR=(b,q)=>(hstr(((S&&S.asn)||0)+'|burst|'+b.name+'|'+b.city+'|'+(b.since||0)+'|'+q)%100000)/100000;
function burstOf(b){let C=BURST_C;if(C.d!==S.day||C.a!==S.asn)C=BURST_C={a:S.asn,d:S.day,m:new Map()};let v=C.m.get(b.id);
  if(!v){const lo=b.bw*(b.base||1),f=Math.min(1,calStrength(b,S.day)||0),s=f>0?f*(0.8+0.2*burstR(b,S.day)):0;
    C.m.set(b.id,v={g:s>0?Math.min(b.port,lo+(b.port-lo)*s):lo,s});}
  return v;}
function burstToday(b){return burstOf(b).g;}
// The share of what b sends that the network carries, as compute() counts it for revenue.
const burstSf=b=>R&&R.cityDem?sfBiz(R,b.city)*((R.tgtF&&R.tgtF[b.id])??1):1;
// Rule F12: the commit, plus the 95th percentile of what was carried above it at the burst price, as transit (p95()).
const burstP95=(b,cur)=>p95(b,cur);
const burstBill=(b,cur)=>b.bw*b.rate+Math.max(0,burstP95(b,cur)-b.bw)*b.brate;
function burstRev(b,sf){return b.bw*b.rate*Math.min(1,sf/0.95)+Math.max(0,burstP95(b,burstToday(b)*sf)-b.bw)*b.brate;}
function burstMo(b){return burstBill(b,burstToday(b)*burstSf(b));}
// Rule F13: dropped bursts make the renewal ask lower (clFair(), 75-customer-lifecycle.js), at most by BURST_CUT_MAX.
const burstAsk=b=>isBurst(b)&&b.drop>0?1-Math.min(BURST_CUT_MAX,BURST_CUT*b.drop):1;
/* The day: what was carried goes into b.hist (30 days, as t.hist); a burst carried under BURST_OK raises b.drop (it
   fades) and costs mood in proportion, less what the mood loop takes for the same day, and never below BURST_FLOOR, so
   a dropped burst alone never ends a contract. One notice a day for the worst. */
function burstDay(d){let w=null,n=0;
  for(const b of S.biz){if(!isBurst(b))continue;const {g,s}=burstOf(b),got=g*burstSf(b);
    (b.hist||(b.hist=[])).push(Math.round(got*100)/100);if(b.hist.length>30)b.hist.shift();
    if(b.drop){b.drop*=BURST_FADE;if(b.drop<0.01)delete b.drop;}
    // The NOC tab's tally: customer burst days, and those carried in full.
    if(s>0&&g>0){S.stats.bursts=(S.stats.bursts||0)+1;if(got>=BURST_OK*g)S.stats.burstOk=(S.stats.burstOk||0)+1;}
    if(!(s>0&&g>0&&got<BURST_OK*g))continue;
    const short=1-got/g,loop=d-(b.since||0)>=15?Math.max(0,0.95-bizSf(b))*45:0,hit=Math.max(0,BURST_MOOD*short-loop);
    b.drop=(b.drop||0)+short;b.mood=Math.max(Math.min(b.mood,BURST_FLOOR),b.mood-hit);n++;if(!w||short>w.short)w={b,short};}
  if(w)ntc('cust',tr('burst.dropped',{name:esc(w.b.name),city:CITY[w.b.city].name,p:pct(1-w.short)})+(n>1?'<br>'+trn('burst.dropped_more',n-1):''),'bad',[{l:tr('common.show_me'),act:'focusCity',args:{city:w.b.city}}]);}
