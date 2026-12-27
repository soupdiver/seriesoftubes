/* ---------- Room for the agency's deals ----------
   The optics orders (95-standing-orders.js) light more where a fiber runs hot, and the agency signs nothing that would fill
   a route: a big deal on a half-full route would wait for both of them. So the agency asks (S.ag.ask): where a deal it tried
   lacks room, whoever runs those orders, the intern or the optical team, lights the missing optics or the next fiber pair the
   same night, within the orders and budgets you gave them, and the deal is tried again once there is room. Only when all of
   it costs less than AG_WORTH months of what the deal pays. New routes and bigger leases stay yours to decide. */
const AG_WORTH=3;
// The hops on a circuit's way that lack room for it today.
const agShort=o=>!BIZ_T[o.type].fiber&&agHops(o)?.filter(e=>agLeft(e)<o.bw)||[];
/* What a deal of bw needs between two cities: the Gbps missing (g), and the fiber there (l) that gets them for the least, in
   optics (cost) and a next pair (pair, once what is lit is full). null where nothing more can be lit. */
function agLight(e,bw,X,fu){const g=(e.load+bw)/(1-cmHold(e.k)/100)-agLeft(e,0)-e.load,out=[];
  for(const l of e.ls){const ch=l.ch||[];if(l.kind!=='df'||l.ready>S.day||l.eqDown>S.day||l.standby||l.cut>S.day||(!ch.length&&!opsP('optics','fresh')))continue;
    const q=opsOptic(l,fu,X),o=q?q.o:ch.at(-1);if(!o)continue;
    const n=Math.ceil(g/optG(o,l)),have=ch.filter(k=>k===o).length,more=n-(q?chTop(l,o)-have:0),P=Math.max(1,l.pairs|0);
    if(more>0&&!(opsPairOk(l)&&opsO().on.pair&&more<=chTop(l,o)/P))continue;
    if([l.a,l.b].some(c=>S.pops[c]&&portsUsed(c)+n*chPorts(o,c,undefined,l)>portsMax(c)+1e-9))continue;
    out.push({l,g,cost:opticCountCost(l,o,have+n),pair:more>0?pairCost(l):0});}
  return out.sort((x,y)=>x.cost+x.pair-y.cost-y.pair)[0]||null;}
// The work a deal without room needs in the night of day d: the hop to name (e), what it costs, the Gbps per fiber (ls), and
// why nobody does it (no: AG_NO, or 'ask' when you switched asking off). null when the deal has room.
const AG_NO={off:N_('agency.ask_off'),full:N_('agency.ask_full'),dear:N_('agency.ask_dear'),money:N_('agency.ask_money'),late:N_('agency.ask_late')};
function agPlan(o,d){const es=agShort(o);if(!es.length)return null;const P={e:es[0],cost:0,ls:new Map(),no:null},X=opsShift(),fu=fiberUse();let cost=0,pair=0;
  if(!S.ag.ask)P.no='ask';else if(!opsCtl('optics')||!opsO().on.optics)P.no='off';
  // Lit in that night, signed the next day.
  else if(o.exp<=d+1)P.no='late';
  else for(const e of es){const q=agLight(e,o.bw,X,fu);if(!q){P.e=e;P.no='full';break;}P.ls.set(q.l.id,q.g);cost+=q.cost;pair+=q.pair;}
  P.cost=cost+pair;if(!P.no&&P.cost>AG_WORTH*bizMo(o))P.no='dear';
  if(!P.no&&!(X.can('optics',cost,0,true)&&X.can('pair',pair,0,true)&&S.cash-P.cost>=S.ops.floor))P.no='money';
  return P;}
// For the optics orders: Gbps asked for, by fiber. Only for deals that were tried, so a deal that fits after all costs nothing.
function agAsks(){const M=new Map();if(!agOn()||!S.slAuto.on)return M;
  for(const o of S.offers)if(slTries().has(o.id)&&agMay(o)){const P=agPlan(o,S.day);if(P&&!P.no)for(const [id,g] of P.ls)M.set(id,Math.max(M.get(id)||0,g));}
  return M;}
// On the card of an offer it would sign if it could: what it waits for, or why it is left to you.
function agLeaves(o){if(!agOn()||!S.slAuto.on||!agMay(o)||slNo(o.type)||slYours(o.type)||slPay(o)<slMin()||!bCities(o).every(popUp)||!reqOk(o))return '';
  const P=agPlan(o,S.day+1),e=P&&P.e,v=P&&{a:CITY[e.a].name,b:CITY[e.b].name,p:cmHold(e.k)+'%',cost:fmt$(P.cost),n:AG_WORTH,order:tr('ops.o_optics')};
  const T=slTries().get(o.id),t=!P?T&&!T.short?tr('agency.leaves'):'':!P.no?tr('agency.asks',v):(agLeft(e,0)>=o.bw?tr('agency.leaves_hold',v):tr('agency.leaves_full',v))+(AG_NO[P.no]?' '+tr(AG_NO[P.no],v):'');
  return t&&`<div class="meta">${SALES.agency.i} ${t}</div>`;}
