/* ---------- The sales desk signs deals for you ----------
   Deals belong to Sales, not to the NOC intern. With someone at the desk, the player can let them sign offers once a
   game day (S.slAuto.on), decline the ones that pay less than a minimum (slMin()) and decline what the network
   cannot serve (S.slAuto.cant, slCant). How they sign is who they are:
   - the engineer signs only what the network can serve: #185's trial (autoOffer, a full routing pass), at most
     SL_TRIALS a day, and an offer that did not fit waits SL_RETRY days. Giants (#493) and what pays more than the
     player's limit (S.slAuto.max) are not theirs to sign or decline (salesBig): those wait for the player;
   - the shark signs every offer whose POPs are up the moment it lands, promises and all: no trial, an unkept promise is
     the customer's problem. The commission is paid as on any shark deal, so only while the cash covers it;
   - the CEO signs like the engineer, and a decline is a handshake away (salesOverride: about one in three he signs anyway);
   - the agency signs like the engineer, at any size, and leaves the room you keep back (agRoom()). A deal it found itself
     comes first (agFindRun()). What it signs is its own customer; who called you waits for you when you said so (agMay()).
   Orbit offers need no routing pass: like the player's offer card, the desk passes on what the sky cannot deliver today
   (pieOfferFit: a crust over the city, a dish to land it, room on both for all of it). The shark only needs the landing.
   The player can take kinds of deal off the desk (S.slAuto.no, #497): some networks sell only transit, some only transport.
   Those offers wait for the player, neither signed nor declined, as the big ones do with the engineer at the desk.
   Nobody at the desk, nothing automatic: every deal is signed by hand. No random numbers are drawn here. */
const SL_MINS=[0,2000,5000,10000,25000,50000],SL_MAXS=[10000,25000,50000,100000,250000],SL_MAX0=100000,SL_TRIALS=1,SL_RETRY=7;
// The agency's minimum is its own (S.ag.min): it works for big companies and does not get out of bed for less.
const SL_AG_MINS=[100000,250000,500000,1000000];
const slAutoNew=()=>({on:false,min:0,max:SL_MAX0,cant:false,wk:null,rep:null});
// Is the desk signing or declining anything today?
const slAutoOn=()=>!!(S&&S.slAuto&&slP()&&(S.slAuto.on||S.slAuto.min||S.slAuto.cant||agOn()));
// What an offer pays, as the minimum and the engineer's limit compare it: an event's fee, else a month.
const slPay=o=>BIZ_T[o.type].event?(o.fee||0):bizMo(o);
const slMax=()=>(S.slAuto&&S.slAuto.max)||SL_MAX0;
const slMin=()=>agOn()?S.ag.min:(S.slAuto&&S.slAuto.min)||0;
// What nobody at the desk can sign today: a city without a POP, or a requirement not met, which does not stop the shark.
// Requirements only count once every POP is up: many cannot be met while one is still down. Orbit offers wait for the sky.
const slCant=(o,p)=>!BIZ_T[o.type].orbit&&(!bHas(o)||(p!=='shark'&&bCities(o).every(popUp)&&!reqOk(o)));
// What only the player signs: Tier 1 tenders, and with the agency at the desk a deal you still have to build for.
const slYours=t=>!!BIZ_T[t].t1||(!!BIZ_T[t].cap&&agOn());
// A week's tally: {w: week, p: who was at the desk, n: signed, rev: what they pay a month, x: declined, y: of those, signed
// anyway}, and with the agency {f: deals it found, r: haggles it settled}.
function slWkOk(x){if(!x||typeof x!=='object'||Array.isArray(x)||!own(SALES,x.p))return null;const n=v=>int(v,0,1e6,0),o={w:n(x.w),p:x.p,n:n(x.n),rev:int(x.rev,0,1e10,0),x:n(x.x),y:n(x.y)};for(const k of ['f','r'])if(n(x[k]))o[k]=n(x[k]);return o;}
const slWkAny=x=>!!x&&(x.n>0||x.x>0||x.f>0||x.r>0);
function slAutoFix(s){const a=s.slAuto&&typeof s.slAuto==='object'&&!Array.isArray(s.slAuto)?s.slAuto:{};
  s.slAuto={on:a.on===true,min:SL_MINS.includes(a.min)?a.min:0,max:SL_MAXS.includes(a.max)?a.max:SL_MAX0,cant:a.cant===true,wk:slWkOk(a.wk),rep:slWkOk(a.rep)};if(a.ren===true)s.slAuto.ren=true;
  const no=Array.isArray(a.no)?[...new Set(a.no.filter(t=>typeof t==='string'&&own(BIZ_T,t)))].sort():[];if(no.length)s.slAuto.no=no;}
// The kinds of deal the desk leaves to the player (#497). The sheet asks only "All or Custom?"; Custom fans the kinds out
// in a few categories (SL_CATS), each switched as a whole or kind by kind. A category is read off the kind's flags, so a
// kind added later finds its place. Only the kinds your level brings are listed, plus any you have been offered or sold:
// the special ones (fabric, capacity, fibre, mega, core, orbit, provedores) show once seen. A category switched off also
// holds the kinds still to come, unlisted.
const SL_CATS=['net','circ','game','event','cap','orbit'];
const slCat=t=>{const T=BIZ_T[t];return T.orbit?'orbit':T.fiber||T.cap?'cap':T.event?'event':T.gaming?'game':T.l2||T.sdwan?'circ':'net';};
const slNo=t=>!!(S.slAuto&&S.slAuto.no&&S.slAuto.no.includes(t));
function slKinds(){const L=lvl(),seen=new Set([...S.offers,...S.biz].map(x=>x.type));
  return Object.keys(BIZ_T).filter(t=>{const T=BIZ_T[t];return bizKindOn(t)&&!slYours(t)&&(seen.has(t)||((T.lv||1)<=L&&!T.nni&&!T.fiber&&!T.cap&&!T.core&&!T.mega&&!T.orbit&&!T.br&&!(txOn()&&TX_GONE.includes(t))));});}
// Custom is on while any kind is off, or once the player picked it (for this game, until they pick All).
const slCustom=()=>!!(S.slAuto&&S.slAuto.no)||UI.slCust===S;
// An old save whose intern ran the sales order: the same switch and minimum, now at the sales desk (they run once someone is there).
function slAutoFrom(s,on,p){if(!on||(s.slAuto&&typeof s.slAuto==='object'))return;s.slAuto=Object.assign(slAutoNew(),{on:p.acc!==false,min:SL_MINS.includes(p.min)?p.min:0});}
// "This week Dave signed 3 customers (+$41k/mo), declined 17 offers." The agency says how it read your brief, too.
function slWeekLine(x,last){const parts=[];if(x.f)parts.push(trn('agency.w_found',x.f));if(x.n)parts.push(trn('sales.w_signed',x.n,{rev:opsMo$(x.rev)}));if(x.x)parts.push(trn('sales.w_declined_n',x.x));if(x.y)parts.push(trn('sales.w_anyway',x.y));if(x.r)parts.push(trn('agency.w_renewed',x.r));
  const v={name:tr(SALES[x.p].s),list:parts.join(', ')},jokes=x.f?S.ag.last.filter(l=>l.joke&&Math.floor(l.d/7)===x.w).map(l=>' '+agJokeTxt(l.joke,l.a)):[];return (last?tr('sales.w_last',v):tr('sales.w_now',v))+jokes.join('');}
// The tally of the week of day d. A new week: last week's becomes the report, and the one notice of the week.
function slWk(d){const A=S.slAuto,p=slP(),w=Math.floor(d/7);
  if(!A.wk||A.wk.w!==w){if(slWkAny(A.wk)&&A.wk.w<w){A.rep=A.wk;logNote(`<b>${esc(tr('sales.desk'))}</b> ${esc(slWeekLine(A.rep,true))}`,A.rep.rev>0?'good':'',[],{a:'tab',v:'deals'});}A.wk={w,p,n:0,rev:0,x:0,y:0};}
  A.wk.p=p;return A.wk;}
// The offers that did not fit: {d: the day they were tried, room: what the agency needs lit to sign it (agMake()), or null}.
// Forgotten when the game is loaded again.
const slTries=()=>UI.slTried&&UI.slTried.s===S?UI.slTried.m:(UI.slTried={s:S,m:new Map()}).m;
// Like a day, the desk is a generator: a routing trial is a step the day answers (in play, the route worker does).
const slAutoDay=d=>dayGo(slAutoRun(d),(g,v)=>g.next(v));
function* slAutoRun(d){if(!slAutoOn())return;const A=S.slAuto,p=slP(),W=slWk(d),used=new Map();let tries=0,dirty=false;
  const tried=slTries();
  const won=o=>{if(S.offers.includes(o))return false;W.n++;W.rev+=Math.round(bizMo(o));dirty=true;return true;};
  // Signing: a customer the agency signs is its own (o.ag), one it could not sign stays yours. tested: what the trial said.
  const sign=(o,auto=false)=>{const was=o.ag;if(p==='agency')o.ag=true;ACT.accept({id:o.id,auto});if(!was&&S.offers.includes(o))delete o.ag;return won(o);};
  const tested=(o,b,room)=>opsQuiet(()=>{OFFER_TRIED={o,b};try{if(!sign(o,true))tried.set(o.id,{d,room:room||null});}finally{OFFER_TRIED=null;}});
  if(p==='agency'){const x=yield* agFindRun(d);if(x){tries++;if(x.b){W.f=(W.f||0)+1;if(A.on)tested(x.o,x.b);}}}
  for(const o of S.offers.slice()){
    // What this offer needs, muted: nothing, or a routing trial (b), which the day answers between the two quiet steps.
    let b;const todo=opsQuiet(()=>{if(!S.offers.includes(o))return;const T=BIZ_T[o.type];if(!T||slYours(o.type)||!(o.exp>d)||(p==='eng'&&salesBig(o))||slNo(o.type))return;
      // How the agency read your brief is not held to your minimum: it is one small deal.
      if(!o.joke&&(slPay(o)<slMin()||(A.cant&&slCant(o,p)))){const b0=S.biz.length;ACT.decline({id:o.id});W.x++;if(S.biz.length>b0){W.y++;W.rev+=Math.round(bizMo(o));dirty=true;}return;}
      if(!A.on||(p==='agency'&&!agMay(o)))return;
      if(T.orbit){const f=pieOfferFit(o,used),k=f.key;if((f.w&&!(p==='shark'&&f.w.k==='room'))||(p==='shark'&&S.cash<bizMo(o)))return;if(sign(o))used.set(k,(used.get(k)||0)+o.bw);return;}
      if(!bCities(o).every(popUp))return;
      if(p==='shark'){if(S.cash<bizMo(o)||(T.event&&!(o.start>d)))return;sign(o);return;}
      // Each trial is a full routing pass: at most SL_TRIALS a day, and an offer that did not fit waits a week, or until the
      // room it lacked is there.
      const t=tried.get(o.id);if(!reqOk(o)||tries>=SL_TRIALS||(t&&t.d>d-SL_RETRY&&!(t.room&&agThere(t.room))))return;tries++;b=offerTrialOf(o);return true;});
    if(!todo)continue;
    // o: the offer itself, for a trial the page has to run again on the game as it is by then (dayAgain()).
    // light: when it does not fit, the trial goes on to what would make room for it (room).
    const y=b&&{trial:b,hx:offerHealthy(b),o,light:p==='agency'},got=y?yield y:null;
    // Signed or declined by hand while the trial routed, or somebody else sits there now: it is not the desk's.
    if(S.offers.includes(o)&&slP()===p)tested(o,got,y&&y.room);}
  if(dirty)yield;}
