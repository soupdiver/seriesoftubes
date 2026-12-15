/* ---------- Burstable IP (the Burst challenge option) ----------
   How carriers really sell IP transit and business internet: a commit the customer always pays for (b.bw), a port that
   caps what it can send (b.port), and what goes over the commit billed on the 95th percentile at a dearer price
   (b.brate). Each buyer bursts for one reason (b.why, a key of BURST_WHY in 10-businesses.js) on the days the event
   calendar (35-event-calendar.js) gives it; on other days it sends b.base of its commit. Only in a Normal game started
   with the Burst option, never for a Hyperscaler (it sells cloud only, rule M7).
   On a customer: port, brate, why, base; hist (Gbps carried, the last 30 days, as transit's t.hist), drop (dropped
   bursts, fading), patch (a game studio's next patch day). Overbooking at the desk: 36-burst-overbook.js. */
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
function burstTerms(o){return tr('burst.terms',{commit:fmtG(o.bw),port:fmtG(o.port),price:fmt$(o.bw*o.rate),brate:fmt$(o.brate),why:burstWhy(o)});}
// Saves: a port above the commit, a known reason, a base share in range, a history of at most 30 finite days.
function fixBurst(b){if(!isBurst(b))return b;if(!own(BURST_WHY,b.why))b.why='news';b.bw=Math.max(1,b.bw);b.port=num(b.port,b.bw*2);if(!(b.port>b.bw))b.port=b.bw*2;
  b.brate=Math.max(0,num(b.brate,Math.round(b.rate*BURST_BRATE)));b.base=clamp(num(b.base,0.7),0.3,1);
  if(b.hist!==undefined)b.hist=(Array.isArray(b.hist)?b.hist:[]).map(v=>+v).filter(v=>Number.isFinite(v)&&v>=0).slice(-30);
  if(b.drop!==undefined)b.drop=Math.max(0,num(b.drop,0));if(b.patch!==undefined)b.patch=Math.max(0,Math.round(num(b.patch,0)));return b;}

/* ---- Traffic and billing (tasks group 3) ----
   burstToday(b): the Gbps b sends today, worked out once a day; compute() adds it to its city's demand.
   burstRev(b,sf): what b pays a month at served share sf, for compute()'s revenue. burstMo(b): its monthly bill as the
   customer list shows it. burstDay(d): the day tick, after routing: history, dropped bursts. Placeholders until built. */
function burstToday(b){return b.bw*(b.base||1);}
function burstRev(b,sf){return b.bw*b.rate*Math.min(1,sf/0.95);}
function burstMo(b){return b.bw*b.rate;}
function burstDay(d){}
