/* ---------- Overbooking burstable deals (the Burst challenge option) ----------
   At each POP: the burst room sold (port minus commit of every burstable customer there, added up) over the room the
   POP has left tonight to send traffic out. The sales desk signs burstable deals only within its limit; the player can
   set the limit instead (S.slAuto.ob).
   obSold(c): burst room sold at c, Gbps. obRoom(c): room out of c tonight, Gbps (worked out once a day).
   obRatio(c,o): c's overbooking, with offer o signed if given. obLimit(): the desk's limit now (salesperson or override).
   obFix(s): saves. */
// Each kind's nerve: the engineer sells only what fits, the shark and the CEO bet that not everyone bursts at once.
const OB_LIM={eng:1,shark:2.5,ceo:5};
// The override, as the sales window steps through it: 0 is "your salesperson decides" (no S.slAuto.ob in the save).
const OB_STEPS=[0,1,1.5,2,3,5];
function obSold(c){return S.biz.reduce((a,b)=>a+(isBurst(b)&&b.city===c?b.port-b.bw:0),0);}
/* Room out tonight: what is free, after the last routing's load, on everything that carries traffic out of the POP:
   its live backbone links (to a POP that is up), its transit ports, its exchange ports and its PNIs, each counted once.
   One pass over the network for every POP, once a day (and once per game), never per frame. */
let OB_C=null;
function obRooms(){if(OB_C&&OB_C.S===S&&OB_C.d===S.day)return OB_C.m;const m={},r=R||{},add=(c,cap,use)=>{if(popUp(c))m[c]=(m[c]||0)+Math.max(0,cap-(use||0));};
  for(const l of S.links){if(linkDown(l)||l.ready>S.day||!popUp(l.a)||!popUp(l.b))continue;const u=(r.load&&r.load[l.id])||0,cap=capOf(l);add(l.a,cap,u);add(l.b,cap,u);}
  for(const t of S.transit)if(!(t.down>S.day))add(t.city,lagCap(PORT[t.tier].g,t.n),r.useT&&r.useT[t.id]);
  for(const x of S.pni)if(pniOn(x))add(x.city,lagCap(pniG(x),x.n),r.usePni&&r.usePni[x.id]);
  for(const k in S.ixp){const c=ixCity(k);if(S.pops[c]&&!(S.ev.ixdown&&S.ev.ixdown[k]>S.day))add(c,ixCap(k),r.useIx&&r.useIx[k]);}
  OB_C={S,d:S.day,m};return m;}
function obRoom(c){return obRooms()[c]||0;}
// Nothing sold is no overbooking, whatever the room; something sold with no room at all is as bad as it gets.
function obRatio(c,o){const s=obSold(c)+(isBurst(o)&&o.city===c?o.port-o.bw:0),r=obRoom(c);return s<=0?0:r>0?s/r:Infinity;}
function obLimit(){const v=S&&S.slAuto&&S.slAuto.ob,p=slP();return v?v:p?OB_LIM[p]:1;}
// Would signing o take its POP over the desk's limit? Every automatic signing skips such an offer; the player decides.
const obOver=o=>isBurst(o)&&obRatio(o.city,o)>obLimit();
const obX=v=>v===Infinity?'∞':`${Math.round(v*10)/10}×`;
// The shark sells burst room: the port one step up (BURST_PORT), the commit as it was, the price over it a quarter dearer.
function obShark(o){const m=BURST_PORT.find(x=>Math.round(o.bw*x)>o.port);if(m)o.port=Math.round(o.bw*m);o.brate=Math.round(o.brate*1.25);}
// On a burstable offer, wherever it shows: the POP's overbooking now and with this deal, and the desk's limit.
function obOfferNote(o){if(!isBurst(o)||!S.pops[o.city])return '';const p=slP(),over=!!p&&obOver(o),v={city:esc(CITY[o.city].name),now:obX(obRatio(o.city)),then:obX(obRatio(o.city,o)),lim:obX(obLimit())};
  return `<div class="${over?'why':'meta'}">${p?tr('overbook.offer',v):tr('overbook.offer_no',v)}${over&&slAutoOn()&&S.slAuto.on?' '+tr('overbook.left',{name:esc(slCap())}):''}</div>`;}
// In the city panel, for a POP with burstable customers: room sold, room out tonight, and the two over each other.
function obPopLine(c){if(!S.biz.some(b=>isBurst(b)&&b.city===c))return '';
  return `<div class="kv"><span>${tr('overbook.pop')}</span><b>${fmtG(obSold(c))} / ${fmtG(obRoom(c))} · ${obX(obRatio(c))}</b></div>`;}
// The sales window's button: the player's limit, or whose call it is and what that is.
function obBtn(){const v=S.slAuto&&S.slAuto.ob;
  return btn(`${tr('overbook.limit')}: <b>${v?obX(v):tr('overbook.theirs',{name:esc(slCap()),x:obX(obLimit())})}</b>`,'salesOb',{},'ghost sm');}
// Saves: the override is one of the steps, or absent.
function obFix(s){if(s.slAuto&&s.slAuto.ob!==undefined&&!(OB_STEPS.includes(s.slAuto.ob)&&s.slAuto.ob>0))delete s.slAuto.ob;}
