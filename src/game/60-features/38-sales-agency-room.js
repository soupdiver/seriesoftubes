/* ---------- Room for the agency's deals ----------
   The optics orders (95-standing-orders.js) light more where a fiber runs hot, and the agency signs nothing that would fill
   a route: a big deal on a half-full route would wait for both of them. So the agency asks (S.ag.ask). A trial that fails for
   lack of room goes on, on its copy of the game: it lights more on the route the deal fills up and routes again, until the
   deal fits (agMake()). What that took is the plan. Whoever runs those orders, the intern or the optical team, does it, within
   the orders and budgets you gave them, and the deal is tried again once the room is there. Only when all of it costs less
   than AG_WORTH months of what the deal pays, or than an event's fee. New routes, bigger leases and routers stay yours. */
const AG_WORTH=3,AG_ROUNDS=8,agWorth=o=>BIZ_T[o.type].event?slPay(o):AG_WORTH*bizMo(o);
const AG_ORDERS=['optics','pair','optup'],agSum=q=>q.optics+q.pair+q.optup;
// Line system y on pair p of a fiber's copy, or on all of it where a fiber has one (39-line-systems.js).
const agSys=(l,p,y)=>{if(optRw()&&!l.sub){l.sysP=sysYs(l).slice();l.sysP[p]=y;}if(!p)l.sys=y;};
// The next step up, as far as the upgrade order goes: the price, or 0 when there is none.
function agUp(l){const real=optRw()&&!l.sub,top=SYS_RANK[opsP('optup','sys')]??SYS_RANK.cl,p=real?sysYs(l).findIndex(y=>SYS_RANK[y]<top):0,to=real?p<0?null:sysYs(l)[p]==='lite'?'roadm':'cl':sysNext(l);
  if(!to||SYS_RANK[to]>top||(real?pairSysWhy(l,p,to):!techOk('sys',to,DF_SYS[to].lvl)))return 0;const c=real?pairSysCost(l,p,to):sysUpCost(l);agSys(l,p,to);return c;}
/* Fiber l with g more Gbps lit the way the orders do it: optics while they fit, then the next pair, then a bigger line system,
   and optics on that. As a copy (l), with the optics (add), the price for each order, and the nights it takes (n): a pair a
   night, a day in the dark for a line system, which is booked ahead when customers' waves ride the fiber. Or why that much
   cannot be lit (AG_NO): no fiber ('lease'), no router ports left ('ports'), or no more fits ('full'). */
function agLit(l0,g,X,fu){if(l0.kind!=='df')return 'lease';if(l0.standby)return 'full';
  const l={...l0,ch:[...(l0.ch||[])],eqDown:0,mnt:null},m=l0.mnt,q={l,add:[],optics:0,pair:0,optup:0,n:0};
  // One that is booked is paid for.
  if(m){agSys(l,m.p,m.y);q.n=m.day-S.day+1;}
  while(g>1e-6){const x=opsOptic(l,fu,X);let c;
    if(x){q.optics+=opticCountCost(l,x.o,x.n);l.ch.push(x.o);q.add.push(x.o);g-=optG(x.o,l);}
    else if(opsPairOk(l)&&dfFull(l,fu)){q.pair+=pairCost(l);q.n++;if(!l.sub)l.sysP=[...sysYs(l),pSys(l,pN(l)-1)];l.pairs=pN(l)+1;}
    else if((c=agUp(l))){q.n+=(q.optup?0:1)+(opsRides(l)?MNT_NOTICE+1:1);q.optup+=c;}
    else return 'full';}
  if([l.a,l.b].some(c=>S.pops[c]&&portsUsed(c)+q.add.reduce((a,o)=>a+chPorts(o,c,undefined,l),0)>portsMax(c)+1e-9))return 'ports';
  q.n=Math.max(1,q.n);return q;}
/* The plan for a deal b whose trial failed, on the trial's copy of the game: null when it did not fail for room. k: the route
   to name, held: it only lacks what you keep back there, no: why nobody can make room there (agLit()), need: what each
   route has to carry ([k, Gbps]), ls: what each fiber has to have lit for that ({id: Gbps}). fits: the trial's own question.
   It stops once the price is more than the deal is worth. */
function agMake(b,fits){const X=opsShift(),was=agWithout(b),had=e=>e.ls.reduce((a,l)=>a+(was[l.id]||0),0),P={k:'',held:false,no:null,need:[],ls:{}};let pay=agWorth(b);
  const name=(e,no)=>{P.k=e.k;P.held=agLeft(e,0)>1e-6;P.no=no;return P;};
  S.links=S.links.slice();S.spares={...S.spares};
  for(let i=0;i<AG_ROUNDS;i++){
    // No Gbps of it got through: the hops that lack room on the way it would take, if it can around full waves of others.
    const t=agTight(b,was)[0]||(bizWhy(b).length&&(agHops(b,e=>agFull(e)&&!e.ls.some(l=>l.kind==='df'))||agHops(b))||[]).map(e=>({e,own:had(e)})).find(x=>agCap(x.e)-x.own<b.bw);
    if(!t)return null;const {e}=t;if(!i)name(e,null);
    // Routing fills the way it likes best first, so that has to take all of a circuit.
    const need=b.city2||agLeft(e,0)<1e-6?Math.max(e.load,t.own+b.bw):e.load,g=need/(1-cmHold(e.k)/100)-agCap(e,0),fu=fiberUse();P.need.push([e.k,need]);
    const qs=e.ls.map(l=>agLit(l,g,X,fu)),q=qs.filter(x=>x.l).sort((x,y)=>agSum(x)-agSum(y))[0];
    if(!q)return name(e,['ports','full','lease'].find(x=>qs.includes(x)));
    S.links[S.links.findIndex(l=>l.id===q.l.id)]=q.l;for(const o of q.add)if(S.spares[o]>0)S.spares[o]--;
    P.ls[q.l.id]=dfCap(q.l);pay-=agSum(q);if(pay<0)return P;
    compute();if(fits(was))return P;}
  return null;}
// The plan of an offer the agency tried, and is the room there by now: what it asked for is lit, or somebody else made it.
const agPlan=o=>{const T=slTries().get(o.id);return T&&T.room||null;};
const agThere=P=>{const E=pinG().E;return !P.no&&S.links.every(l=>!own(P.ls,l.id)||dfCap(l)>=P.ls[l.id]-1e-6)||P.need.every(([k,g])=>E[k]&&agCap(E[k])>=g-1e-6);};
/* What is left to do of a plan, as things are now: by fiber (ls) the Gbps to light (g) and whether that takes a bigger line
   system (up), the price for each order, and why it will not be done in the nights from day d on (no): one of these, or
   'ask' when you switched asking off. off: the order nobody runs. */
const AG_NO={off:N_('agency.ask_off'),full:N_('agency.ask_full'),lease:N_('agency.ask_lease'),ports:N_('agency.ask_ports'),dark:N_('agency.ask_dark'),dear:N_('agency.ask_dear'),fee:N_('agency.ask_fee'),money:N_('agency.ask_money'),late:N_('agency.ask_late')};
function agBill(o,P,d){const X=opsShift(),fu=fiberUse(),B={ls:new Map(),optics:0,pair:0,optup:0,no:S.ag.ask?P.no:'ask',off:null};let n=1;
  for(const l of S.links){const g=own(P.ls,l.id)?P.ls[l.id]-dfCap({...l,eqDown:0}):0;if(g<=1e-6)continue;
    const q=agLit(l,g,X,fu);if(!q.l){B.no=B.no||q;continue;}B.ls.set(l.id,{g,up:q.optup>0});for(const k of AG_ORDERS)B[k]+=q[k];n=Math.max(n,q.n);
    // The order tried and found no night for it (opsDark()).
    if(q.optup&&OPTUP_NO.get(l.id)>S.day)B.no=B.no||'dark';}
  B.off=AG_ORDERS.find(k=>(B[k]||k==='optics')&&!(opsCtl(k)&&opsO().on[k]))||null;
  // Lit in that night, signed the next day.
  B.no=B.no||(B.off?'off':o.exp<=d+n?'late':agSum(B)>agWorth(o)?(BIZ_T[o.type].event?'fee':'dear'):AG_ORDERS.every(k=>X.can(k,B[k],0,true))&&S.cash-agSum(B)>=S.ops.floor?null:'money');
  return B;}
// The offers it would sign if they fit.
const agWants=o=>agOn()&&S.slAuto.on&&agMay(o)&&!slNo(o.type)&&!slYours(o.type)&&slPay(o)>=slMin()&&bCities(o).every(popUp)&&reqOk(o);
// For the optics orders, by fiber: the Gbps asked for (g), and whether they take a bigger line system (up).
function agAsks(){const M=new Map();if(!agOn())return M;
  for(const o of S.offers){const P=agPlan(o);if(!P||!agWants(o))continue;const B=agBill(o,P,S.day);if(!B.no)for(const [id,x] of B.ls){const y=M.get(id);M.set(id,y?{g:Math.max(x.g,y.g),up:x.up||y.up}:x);}}
  return M;}
// On the card of an offer it would sign: what it waits for, or why it is left to you.
function agLeaves(o){if(!agWants(o))return '';
  const P=agPlan(o),at=k=>k.split('|').map(c=>CITY[c].name).join(' ⇄ ');let t;
  if(!slTries().has(o.id)||P&&agThere(P))t=tr('agency.next');else if(!P)t=tr('agency.leaves');
  else{const B=agBill(o,P,S.day+1),v={where:at(P.k),p:cmHold(P.k)+'%',cost:fmt$(agSum(B)),n:AG_WORTH,order:tr(OPSK[B.off||'optics'].t)};
    t=B.no?(P.held?tr('agency.leaves_hold',v):tr('agency.leaves_full',v))+(AG_NO[B.no]?' '+tr(AG_NO[B.no],v):''):tr('agency.asks',{...v,where:[...new Set(P.need.map(x=>at(x[0])))].join(', ')});}
  return `<div class="meta">${SALES.agency.i} ${t}</div>`;}
