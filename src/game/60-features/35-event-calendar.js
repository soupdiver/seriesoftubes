/* ---------- The event calendar (the Burst challenge option) ----------
   One generic list of dated events that make burstable customers burst (36-burst-deals.js). Placeholders until built
   (tasks group 2); the names and shapes below are the interface the burst code uses.
   An event: {id, n (a label or a pun name), k (kind: 'sport','shop','show','game' or 'news'), at (where: 'world', a
   region code as CITY[c].reg, a country code as CITY[c].cc, or a city id), from (first day), until (day after the
   last), f (strength, 0 to 1)}.
   calOn(): the calendar is on (the Burst option). calLive(d): the events on day d, planned and news.
   calNext(within): planned events starting within that many days, soonest first. calTouches(e,c): e touches city c.
   calStrength(b,d): the strongest event of b's kind (b.why) touching b.city on day d, 0 to 1, a game studio's own patch
   day included. calNewsFire(e): fireEvent() picked world event e. calDay(d): the day tick. calFix(s): saves. */
const calOn=()=>burstOn();
function calLive(d){return [];}
function calNext(within){return [];}
function calTouches(e,c){const C=CITY[c];return !!C&&(e.at==='world'||e.at===c||e.at===C.reg||e.at===C.cc);}
function calStrength(b,d){return 0;}
function calNewsFire(e){}
function calDay(d){}
function calFix(s){}
