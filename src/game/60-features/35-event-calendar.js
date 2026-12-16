/* ---------- The event calendar (the Burst challenge option) ----------
   One generic list of dated events that make burstable customers burst (36-burst-deals.js).
   An event: {id, n (a label or a pun name), k (kind: 'sport','shop','show','game' or 'news'), at (where: 'world', a
   region code as CITY[c].reg, a country code as CITY[c].cc, or a city id), from (first day), until (day after the
   last), f (strength, 0 to 1)}.
   calOn(): the calendar is on (the Burst option). calLive(d): the events on day d, planned and news.
   calNext(within): planned events starting within that many days, soonest first. calTouches(e,c): e touches city c.
   calStrength(b,d): the strongest event of b's kind (b.why) touching b.city on day d, 0 to 1, a game studio's own patch
   day included. calNewsFire(e): fireEvent() picked world event e. calDay(d): the day tick. calFix(s): saves.
   Rule F11: planned events follow from the date alone (no state, the same in every game); news comes only from the
   world events the game fires, so it follows the chaos rule. */
const calOn=()=>burstOn();
/* Planned events, one per line: m month (0 January), d day, dur days, f strength, every/y0 only in years y0, y0+every…
   wk: the first such weekday on or after m/d (0 Monday … 6 Sunday; 1 January Y1 was a Monday, as in the real calendar).
   Holidays are labels (N_), translated where shown; pun names stay as they are, like customer names. Region codes
   that are also a country's (SA, AM, AS) mean the region: those countries get their cities instead. */
const EVCAL=[
 {id:'afcon',n:'Africa Cup of Notions',k:'sport',at:'AF',m:0,d:13,dur:28,f:0.5,every:2,y0:2},
 {id:'asiancup',n:'Asian Cup of Noodles',k:'sport',at:'AS',m:0,d:12,dur:28,f:0.4,every:4,y0:3},
 {id:'attack',n:'Attack on Latency: the final season',k:'show',at:'JP',m:2,d:1,dur:2,f:0.7},
 {id:'b2school',n:N_('calendar.back_to_school'),k:'shop',at:'AM',m:7,d:10,dur:10,f:0.3},
 {id:'bfri',n:N_('calendar.black_friday'),k:'shop',at:'world',m:10,d:23,wk:4,dur:1,f:1},
 {id:'bigfinal',n:'The Big Football Final',k:'sport',at:'world',m:4,d:27,wk:5,dur:1,f:1},
 {id:'breaking',n:'Breaking Bandwidth: the series finale',k:'show',at:'world',m:8,d:27,wk:6,dur:1,f:0.6},
 {id:'brc1',n:'Battle Royale with Cheese: new season',k:'game',at:'world',m:0,d:15,wk:3,dur:1,f:0.6},
 {id:'brc2',n:'Battle Royale with Cheese: new season',k:'game',at:'world',m:3,d:15,wk:3,dur:1,f:0.6},
 {id:'brc3',n:'Battle Royale with Cheese: new season',k:'game',at:'world',m:6,d:15,wk:3,dur:1,f:0.6},
 {id:'brc4',n:'Battle Royale with Cheese: new season',k:'game',at:'world',m:9,d:15,wk:3,dur:1,f:0.6},
 {id:'buenfin',n:N_('calendar.buen_fin'),k:'shop',at:'MX',m:10,d:14,wk:4,dur:4,f:0.6},
 {id:'carnival',n:N_('calendar.carnival_rio'),k:'show',at:'rio',m:1,d:13,dur:5,f:0.8},
 {id:'cmon',n:N_('calendar.cyber_monday'),k:'shop',at:'world',m:10,d:26,wk:0,dur:1,f:0.8},
 {id:'cod',n:'Call of Duty-Free: release day',k:'game',at:'world',m:10,d:1,wk:4,dur:3,f:0.9},
 {id:'copa',n:'Copa Ping América',k:'sport',at:'SA',m:5,d:20,dur:25,f:0.5,every:4,y0:4},
 {id:'crash',n:'Crash Landing on Your Router: the premiere',k:'show',at:'KR',m:1,d:1,dur:2,f:0.6},
 {id:'crown',n:'The Crowned Ethernet: new season',k:'show',at:'world',m:10,d:15,dur:2,f:0.5},
 {id:'dealdays',n:'Amazin’ Prime-Time Deal Days',k:'shop',at:'world',m:6,d:8,wk:1,dur:2,f:0.8},
 {id:'eofy',n:N_('calendar.eofy_sales'),k:'shop',at:'AU',m:5,d:20,dur:10,f:0.4},
 {id:'euro',n:'Euro Ping Championship',k:'sport',at:'EU',m:5,d:12,dur:30,f:0.4,every:4,y0:4},
 {id:'eurofinal',n:'Euro Ping Championship: the final',k:'sport',at:'EU',m:6,d:12,dur:1,f:0.9,every:4,y0:4},
 {id:'eurovis',n:'Eurodivision Song Contest',k:'show',at:'EU',m:4,d:10,wk:5,dur:1,f:0.8},
 {id:'farmsim',n:'Farm Sim: Electric Boogaloo: release day',k:'game',at:'DE',m:2,d:14,dur:2,f:0.5},
 {id:'fight',n:'Fight Night: Ping vs. Pong',k:'sport',at:'world',m:8,d:14,wk:5,dur:1,f:0.7},
 {id:'fpau',n:'Formula Ping Grand Prix of Australia',k:'sport',at:'AU',m:2,d:12,wk:4,dur:3,f:0.5},
 {id:'fpbr',n:'Formula Ping Grand Prix of Brazil',k:'sport',at:'BR',m:10,d:1,wk:4,dur:3,f:0.5},
 {id:'fpde',n:'Formula Ping Grand Prix of Germany',k:'sport',at:'DE',m:6,d:24,wk:4,dur:3,f:0.4},
 {id:'fpfin',n:'Formula Ping Grand Prix: the season finale',k:'sport',at:'world',m:11,d:1,wk:4,dur:3,f:0.4},
 {id:'fpgb',n:'Formula Ping Grand Prix of Britain',k:'sport',at:'GB',m:6,d:3,wk:4,dur:3,f:0.5},
 {id:'fpit',n:'Formula Ping Grand Prix of Italy',k:'sport',at:'IT',m:8,d:1,wk:4,dur:3,f:0.5},
 {id:'fpjp',n:'Formula Ping Grand Prix of Japan',k:'sport',at:'JP',m:3,d:4,wk:4,dur:3,f:0.5},
 {id:'fpmc',n:'Formula Ping Grand Prix of Monaco',k:'sport',at:'mco',m:4,d:20,wk:4,dur:3,f:0.8},
 {id:'fpsg',n:'Formula Ping Night Race',k:'sport',at:'sin',m:8,d:18,wk:4,dur:3,f:0.7},
 {id:'fpus',n:'Formula Ping Grand Prix of the Americas',k:'sport',at:'US',m:9,d:17,wk:4,dur:3,f:0.4},
 {id:'gamefeast',n:'Summer Game Feast',k:'game',at:'world',m:5,d:6,wk:4,dur:2,f:0.4},
 {id:'gor',n:'Game of Routers: the series finale',k:'show',at:'world',m:4,d:19,wk:6,dur:1,f:0.9},
 {id:'grammars',n:'The Grammars',k:'show',at:'US',m:1,d:1,wk:6,dur:1,f:0.4},
 {id:'grass',n:'The Grass Court Slam',k:'sport',at:'GB',m:5,d:29,wk:0,dur:14,f:0.4},
 {id:'gta',n:'Grand Theft Autocomplete: release day',k:'game',at:'world',m:9,d:20,wk:1,dur:3,f:1,every:5,y0:3},
 {id:'hoops',n:'The Hoop Finals',k:'sport',at:'US',m:5,d:3,dur:14,f:0.4},
 {id:'house',n:'House of the Dropped Packets: the premiere',k:'show',at:'world',m:7,d:18,wk:6,dur:1,f:0.7},
 {id:'ipl',n:'Indian Packet League: the final',k:'sport',at:'IN',m:4,d:26,wk:6,dur:1,f:1},
 {id:'kabhi',n:'Kabhi Ping Kabhi Pong: the premiere',k:'show',at:'IN',m:9,d:25,dur:3,f:0.6},
 {id:'lagos',n:'Lagos Love & Latency: the premiere',k:'show',at:'NG',m:11,d:20,dur:2,f:0.5},
 {id:'lolfin',n:'Lag of Legends World Finals',k:'game',at:'world',m:10,d:2,wk:5,dur:1,f:0.7},
 {id:'loot',n:'Loot Goblins Online: the expansion',k:'game',at:'world',m:5,d:1,wk:1,dur:2,f:0.6},
 {id:'monster',n:'Monster Haunter: release day',k:'game',at:'JP',m:1,d:27,dur:2,f:0.7},
 {id:'nippon',n:'The Nippon Serious',k:'sport',at:'JP',m:9,d:22,wk:5,dur:7,f:0.4},
 {id:'novela',n:'Amor y Latencia: the last episode',k:'show',at:'MX',m:6,d:20,dur:1,f:0.7},
 {id:'nye',n:N_('calendar.new_years_eve'),k:'show',at:'world',m:11,d:31,dur:1,f:0.8},
 {id:'oly',n:'Olympic Pings',k:'sport',at:'world',m:6,d:24,dur:16,f:0.6,every:4,y0:3},
 {id:'olyw',n:'Winter Olympic Pings',k:'sport',at:'world',m:1,d:6,dur:16,f:0.4,every:4,y0:1},
 {id:'oscars',n:'The Golden Pings',k:'show',at:'world',m:2,d:8,wk:6,dur:1,f:0.4},
 {id:'ps6',n:'PlayStatic 6: launch day',k:'game',at:'world',m:10,d:12,dur:2,f:1,every:7,y0:4},
 {id:'rumble',n:'The Rumble in the Fiber Jungle',k:'sport',at:'AF',m:9,d:30,dur:1,f:0.6},
 {id:'s618',n:N_('calendar.mid_year_618'),k:'shop',at:'CN',m:5,d:18,dur:1,f:0.8},
 {id:'s1111',n:N_('calendar.singles_day'),k:'shop',at:'AS',m:10,d:11,dur:1,f:1},
 {id:'scfin',n:'StarCrafty League Finals',k:'game',at:'KR',m:7,d:29,wk:5,dur:1,f:0.7},
 {id:'squid',n:'Squid Gamers: new season',k:'show',at:'world',m:11,d:26,dur:3,f:0.7},
 {id:'steamsum',n:'Steamy Summer Sale',k:'game',at:'world',m:5,d:25,wk:3,dur:14,f:0.3},
 {id:'steamwin',n:'Steamy Winter Sale',k:'game',at:'world',m:11,d:19,wk:3,dur:14,f:0.3},
 {id:'sumsales',n:N_('calendar.summer_sales'),k:'shop',at:'EU',m:5,d:24,wk:2,dur:7,f:0.4},
 {id:'superb',n:'The Superb Owl',k:'sport',at:'US',m:1,d:8,wk:6,dur:1,f:1},
 {id:'tour',n:'Tour de Frame Rate',k:'sport',at:'FR',m:6,d:1,wk:5,dur:21,f:0.3},
 {id:'valentine',n:N_('calendar.valentines_day'),k:'shop',at:'world',m:1,d:14,dur:1,f:0.4},
 {id:'wcfinal',n:'The World Cupcake: the final',k:'sport',at:'world',m:6,d:14,dur:1,f:1,every:4,y0:2},
 {id:'wicket',n:'The Wicket World Cup: the final',k:'sport',at:'world',m:10,d:19,dur:1,f:0.6,every:4,y0:4},
 {id:'wintsales',n:N_('calendar.winter_sales'),k:'shop',at:'EU',m:0,d:7,wk:2,dur:7,f:0.4},
 {id:'worldcup',n:'The World Cupcake',k:'sport',at:'world',m:5,d:14,dur:30,f:0.5,every:4,y0:2},
 {id:'xmas',n:N_('calendar.christmas'),k:'shop',at:'world',m:11,d:24,dur:3,f:1},
 {id:'yearserious',n:'The World Serious',k:'sport',at:'US',m:9,d:24,wk:1,dur:7,f:0.5},
];
const CAL_AHEAD=14,CAL_SHOW=60,CAL_ROWS=8;  // announced 14 days ahead; the Deals tab looks 60 days ahead, 8 rows at most
const CAL_PATCH=[20,40],CAL_PATCH_WARN=5,CAL_PATCH_F=0.9; // a game studio's patch days: 20 to 40 days apart, told 5 days ahead
// How long a patch keeps downloading, 1 to 7 days, in percent: mostly two days, now and then one (then it can fall out of
// the 95th percentile and earn nothing), rarely a week.
const CAL_PLEN=[20,35,20,10,7,5,3];
// Releases, sales, patches and news are mostly downloaded or read on day one: each later day keeps CAL_FADE of the one
// before. Tournaments and seasons stay flat; their finals are events of their own.
const CAL_FADE=0.6,CAL_FRONT=new Set(['game','shop','news']);
const calF=(e,d)=>CAL_FRONT.has(e.k)?e.f*CAL_FADE**Math.max(0,d-e.from):e.f;
const calPatchOn=(b,d)=>b.why==='game'&&b.patch<=d&&d<b.patch+(b.plen||1);
function calPlen(b){let r=calR(`${b.name}|${b.city}|${b.since}|${b.patch}|len`)*100;for(let i=0;i<CAL_PLEN.length;i++){r-=CAL_PLEN[i];if(r<0)return i+1;}return 1;}
// A call-order-free roll on a stable key (customer ids come from the clock), as the sales desk's slR().
const calR=q=>hstr(((S&&S.asn)||0)+'|cal|'+q)%100000/100000;
const calWk=(n,w)=>n+((w-n%7)+7)%7;
// The planned events of year y. Pure (F11): the same in every game, so each year is worked out once.
const CAL_Y=new Map();
function calYear(y){let l=CAL_Y.get(y);if(l)return l;l=[];
  if(y>0)for(const e of EVCAL){const y0=e.y0||1;if(e.every&&(y<y0||(y-y0)%e.every))continue;let n=dayOf(y,e.m,e.d);if(e.wk!=null)n=calWk(n,e.wk);
    l.push({id:e.id+'@'+y,n:e.n,k:e.k,at:e.at,from:n,until:n+e.dur,f:e.f});}
  l.sort((a,b)=>a.from-b.from);CAL_Y.set(y,l);return l;}
/* World events as breaking news (decision 8): kind, where, how long, how strong, and its name. at: a place, a list of
   places (one entry each), or 'inc' for where the incident of type t the event opens is (the event picks its place
   itself; no incident, no news). Events nobody reads as news (prices, grants, a supplier's bad update) are not here. */
const CAL_NEWS={
 baltic:{k:'news',at:['EU'],dur:3,f:0.6,n:N_('calendar.news_cable_cut')},
 depeer:{k:'news',at:'world',dur:1,f:0.3,n:N_('common.peering_spat')},
 geoshut:{k:'news',at:'inc',t:'shutdown',dur:2,f:0.8,n:N_('calendar.news_shutdown')},
 gfw:{k:'news',at:'CN',dur:2,f:0.5,n:N_('calendar.news_firewall')},
 golden:{k:'shop',at:'CN',dur:7,f:0.6,n:N_('calendar.news_golden_week')},
 gulf:{k:'news',at:['QA','AE','BH'],dur:3,f:0.8,n:N_('calendar.news_blockade')},
 hijack:{k:'news',at:'world',dur:1,f:0.4,n:N_('calendar.news_hijack')},
 hormuz:{k:'news',at:'inc',t:'redsea',dur:3,f:0.8,n:N_('calendar.news_cable_cut')},
 krexit:{k:'news',at:'KR',dur:1,f:0.4,n:N_('calendar.news_glitch')},
 redsea:{k:'news',at:['EU','AS','AF'],dur:3,f:0.7,n:N_('calendar.news_cable_cut')},
 runet:{k:'news',at:'RU',dur:2,f:0.8,n:N_('calendar.news_drill')},
 sanction:{k:'news',at:'world',dur:2,f:0.4,n:N_('calendar.news_sanctions')},
 shutdown:{k:'news',at:'inc',t:'shutdown',dur:1,f:0.7,n:N_('calendar.news_shutdown')},
 strait:{k:'news',at:'inc',t:'redsea',dur:3,f:0.8,n:N_('calendar.news_cable_cut')},
 tariff:{k:'news',at:'world',dur:2,f:0.3,n:N_('calendar.news_trade_war')},
 typhoon:{k:'news',at:'inc',t:'power',dur:2,f:0.7,n:N_('calendar.news_typhoon')},
 viral:{k:'show',at:'world',dur:8,f:0.8,n:N_('calendar.news_viral')},
};
const CAL_NEWS_N=new Set(Object.values(CAL_NEWS).map(x=>x.n));
// A country as an event's place: its code, or the city where the code is also a region's (SA, AM, AS).
const calCc=c=>own(REG,CITY[c].cc)?c:CITY[c].cc;
let CAL_CCS=null;
const calPlace=at=>typeof at==='string'&&(at==='world'||own(REG,at)||isCity(at)||(CAL_CCS||(CAL_CCS=new Set(Object.keys(CITY).map(c=>CITY[c].cc)))).has(at));
// The event's name as the player reads it (a label, or a pun name that tr() hands back as it is).
const calName=e=>tr(e.n);
function calWhere(at){if(at==='world')return tr('calendar.world');if(own(REG,at))return REG[at];if(isCity(at))return CITY[at].name;return ccName(at);}

// The events on day d, worked out once a day (the burst traffic asks for every customer): planned, then news.
let CAL_C=null,CAL_PEND=null;
function calLive(d){if(!S||!calOn())return [];calPend();const N=Array.isArray(S.calNews)?S.calNews:[];
  if(CAL_C&&CAL_C.S===S&&CAL_C.d===d&&CAL_C.N===N&&CAL_C.nl===N.length)return CAL_C.l;
  const y=cal(d).y,l=[];for(const yy of [y-1,y])for(const e of calYear(yy))if(e.from<=d&&d<e.until)l.push(e);
  for(const e of N)if(e.from<=d&&d<e.until)l.push(e);
  const by={};for(const e of l)(by[e.k]=by[e.k]||[]).push(e);
  CAL_C={S,d,N,nl:N.length,l,by};return l;}
function calNext(within){if(!S||!calOn())return [];const a=S.day,b=a+within,out=[];
  for(let y=Math.max(1,cal(a).y-1);y<=cal(b).y;y++)for(const e of calYear(y))if(e.from>=a&&e.from<=b)out.push(e);return out;}
// A region code that is also a country's (SA, AM, AS) means the region.
function calTouches(e,c){const C=CITY[c];return !!C&&(e.at==='world'||e.at===c||e.at===C.reg||(e.at===C.cc&&!own(REG,e.at)));}
function calStrength(b,d){if(!b||!calLive(d).length&&!calPatchOn(b,d))return 0;let s=0;const l=CAL_C&&CAL_C.S===S&&CAL_C.d===d?CAL_C.by[b.why]:null;
  if(l)for(const e of l){const f=calF(e,d);if(f>s&&calTouches(e,b.city))s=f;}
  if(calPatchOn(b,d)&&calOn())s=Math.max(s,CAL_PATCH_F*CAL_FADE**(d-b.patch));return s;}
// The player's burstable customers an event makes burst, and the POPs it touches.
const calMine=e=>S.biz.filter(b=>isBurst(b)&&b.why===e.k&&calTouches(e,b.city));
const calPops=e=>Object.keys(S.pops).filter(c=>calTouches(e,c));

/* Breaking news: fireEvent() has picked e and is about to play it. An entry starts today; one whose place the event
   picks itself waits for the incident it opens (CAL_PEND, read at the next look at the calendar). */
function calNewsFire(e){if(!S||!calOn())return;calPend();const m=CAL_NEWS[e];if(!m)return;
  if(m.at==='inc'){CAL_PEND={S,e,had:new Set(S.inc.map(i=>i.id)),d:S.day};return;}
  for(const at of [].concat(m.at))calNewsAdd(e,m,at,S.day);}
function calNewsAdd(e,m,at,d){const N=S.calNews=Array.isArray(S.calNews)?S.calNews:[];
  if(!N.some(x=>x.from===d&&x.n===m.n&&x.at===at))N.push({id:'n'+d+'-'+e+'-'+at,n:m.n,k:m.k,at,from:d,until:d+m.dur,f:m.f});}
function calPend(){const P=CAL_PEND;if(!P)return;CAL_PEND=null;if(P.S!==S)return;const m=CAL_NEWS[P.e];
  for(const i of S.inc){if(i.type!==m.t||P.had.has(i.id))continue;if(isCity(i.ref)){calNewsAdd(P.e,m,calCc(i.ref),P.d);continue;}
    // A cut at sea: the regions of the links it took down.
    for(const r of new Set(S.links.filter(l=>l.cut>P.d&&cutHits(l,i.ref)).flatMap(l=>[CITY[l.a].reg,CITY[l.b].reg])))calNewsAdd(P.e,m,r,P.d);}}

// The day tick: news that is over goes, game studios roll their patch days, and coming events are announced.
function calDay(d){calPend();
  if(Array.isArray(S.calNews))S.calNews=S.calNews.filter(e=>e.until>d);
  for(const b of S.biz){if(!isBurst(b)||b.why!=='game'||!CITY[b.city])continue;
    if(!(b.patch+(b.plen||1)>d)){b.patch=d+CAL_PATCH[0]+Math.floor(calR(`${b.name}|${b.city}|${b.since}|${d}`)*(CAL_PATCH[1]-CAL_PATCH[0]+1));b.plen=calPlen(b);}
    if(b.patch-d===CAL_PATCH_WARN)ntc('cust',tr('calendar.patch_soon',{name:esc(b.name),city:esc(CITY[b.city].name),day:dateStr(b.patch),n:CAL_PATCH_WARN}),'',[{l:tr('common.show_me'),act:'focusCity',args:{city:b.city}}]);}
  for(const e of calNext(CAL_AHEAD)){if(e.from-d!==CAL_AHEAD)continue;const n=calMine(e).length;if(!n)continue;
    logNote(trn('calendar.announce',n,{name:esc(calName(e)),day:dateStr(e.from),where:esc(calWhere(e.at)),d:CAL_AHEAD}),'',[{l:tr('common.show_me'),act:'dealsFold',args:{k:'cal',o:1}}]);}}
// Saves: breaking news that still runs, each entry whole; a game that never had any gets none.
function calFix(s){if(s.calNews===undefined)return;const day=num(s.day,0);
  s.calNews=(Array.isArray(s.calNews)?s.calNews:[]).filter(e=>e&&typeof e==='object'&&CAL_NEWS_N.has(e.n)&&own(BURST_WHY,e.k)&&calPlace(e.at)&&Number.isFinite(e.from)&&Number.isFinite(e.until)&&e.until>day&&e.until>e.from)
    .slice(-40).map(e=>({id:String(e.id||'').slice(0,60),n:e.n,k:e.k,at:e.at,from:Math.round(e.from),until:Math.round(e.until),f:clamp(num(e.f,0.5),0,1)}));}

/* ---- What the player sees: a fold in the Deals tab (43-deals-tab.js), next to the conferences ----
   What is on now (planned or breaking news), then the next 60 days with your studios' patch days, each with when,
   where and how many of your customers it makes burst; a tap frames its POPs (calFocus). */
function calRows(){const d=S.day,now=calLive(d).slice().sort((a,b)=>a.until-b.until);
  const pt=S.biz.filter(b=>isBurst(b)&&b.why==='game'&&b.patch+(b.plen||1)>d&&b.patch-d<=CAL_SHOW&&CITY[b.city]).map(b=>({id:'patch:'+b.id,n:tr('calendar.patch_day',{name:b.name}),k:'game',at:b.city,from:b.patch,until:b.patch+(b.plen||1),f:CAL_PATCH_F,b}));
  return {now:now.concat(pt.filter(e=>e.from<=d)),next:calNext(CAL_SHOW).filter(e=>e.from>d).concat(pt.filter(e=>e.from>d)).sort((a,b)=>a.from-b.from)};}
function calRow(e,live){const mine=e.b?[e.b]:calMine(e),n=mine.length,ps=e.b?[e.b.city]:calPops(e),W=BURST_WHY[e.k];
  const when=live?trn('calendar.on_now_n_days_left',e.until-S.day):`${dateStr(e.from)} · ${trn('calendar.in_n_days',e.from-S.day)}`;
  const len=!live&&e.until-e.from>1?' · '+trn('calendar.n_days',e.until-e.from):'';
  const news=(S.calNews||[]).includes(e)?` <span class="tag st">${tr('calendar.breaking')}</span>`:'';
  return `<div class="row cal-ev"><div class="grow"><div class="nm">${W?W.i:''} ${esc(calName(e))}${news}</div><div class="meta">${when}${len} · ${esc(calWhere(e.at))}</div><div class="meta">${n?`<b>${trn('calendar.n_of_yours_burst',n)}</b>`:tr('calendar.none_of_yours')}</div></div>${ps.length?btn(tr('common.show_me'),'calFocus',{id:e.id},'ghost sm'):''}</div>`;}
function calDeals(){if(!S||!calOn())return '';const {now,next}=calRows(),nx=next[0],hot=now.some(e=>e.b||calMine(e).length);
  const sum=now.length?`${tr('calendar.on_now')}: ${esc(calName(now[0]))}`:nx?`${esc(calName(nx))} · ${trn('calendar.in_n_days',nx.from-S.day)}`:'';
  return dlSec('cal',`📅 ${tr('calendar.title')}`,sum,hot?`<span class="tag st on">${tr('calendar.on_now')}</span>`:'',()=>{
    const rows=now.map(e=>calRow(e,true)).concat(next.slice(0,Math.max(0,CAL_ROWS-now.length)).map(e=>calRow(e,false)));
    return rows.length?rows.join(''):`<p class="empty">${tr('calendar.nothing_soon',{n:CAL_SHOW})}</p>`;});}
// The POPs an event touches, framed on the map, the first of yours with a customer it makes burst selected.
function calFocus(id){if(!S||!calOn()||typeof id!=='string')return;const {now,next}=calRows(),e=now.concat(next).find(x=>x.id===id);if(!e)return;
  const mine=new Set((e.b?[e.b]:calMine(e)).map(b=>b.city)),ps=(e.b?[e.b.city]:calPops(e)).sort((a,b)=>mine.has(b)-mine.has(a));if(!ps.length)return;
  if(ps.length===1){ACT.focusCity({city:ps[0]});return;}
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const c of ps){const C=CITY[c];x0=Math.min(x0,C.x);x1=Math.max(x1,C.x);y0=Math.min(y0,C.y);y1=Math.max(y1,C.y);}
  selectCity(ps[0]);const z=clamp(Math.min(CW*0.7/Math.max(1,x1-x0),CH*0.5/Math.max(1,y1-y0),2),ZMIN,ZMAX);
  cam.z=z;cam.x=(x0+x1)/2;cam.y=(y0+y1)/2;wrapCam();if(innerWidth<760)UI.leftOpen=false;renderLeft();}
