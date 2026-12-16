/* ---------- The peering desk ----------
   Every exchange port brings peering requests. Nobody answers them by hand any more: your peering policy does.
   Open accepts everyone, Selective accepts the networks worth peering with and quietly declines the rest, Closed
   declines them all. Once a week the NOC log gets one folded line about it. */
const PPOL=['open','selective','closed'],ppol=()=>(S&&PPOL.includes(S.ppol))?S.ppol:'open';
const PPOL_N={open:N_('peering_desk.open_to_all'),selective:N_('common.selective'),closed:N_('common.closed')};
const PPOL_D={open:N_('peering_desk.open_desc'),selective:N_('peering_desk.selective_desc'),closed:N_('peering_desk.closed_desc')};
// How often someone asks, against Open: a selective or closed network gets fewer requests.
const PDESK_ASK={open:1,selective:0.7,closed:0.5},PDESK_IX=12,PDESK_SN=8,PDESK_SN_IX=4;
const pdeskNew=w=>({w,a:0,d:0,ix:[]});
// Who is worth it: a real small network on the exchange, or a newcomer whose PeeringDB is up to date.
const pdeskWant=(p,net,fresh)=>p==='open'||(p==='selective'&&(!!net||fresh));
function peeringDeskDay(d){const w=Math.floor(d/7);let D=S.pdesk;
  // A new week: last week's tally becomes one line in the NOC log.
  if(!D||D.w!==w){if(D&&D.w<w&&(D.a||D.d||D.sn&&D.sn.length)){S.pdeskRep={...D,p:ppol()};logNote(esc(pdeskLine(S.pdeskRep)),'',[],{a:'tab',v:'nets'});}D=S.pdesk=pdeskNew(w);}
  const ixs=Object.keys(S.ixp),p=ppol();
  if(!ixs.length||Math.random()>=Math.min(0.9,0.15*ixs.length)*PDESK_ASK[p])return;
  const c=pick(ixs),real=ixMembers(c).filter(id=>{const n=NET[id];return !S.peers[id+'@'+c]&&!merged(id)&&n.type!=='t1'&&n.type!=='cdn'&&n.pol!=='paid'&&n.share<=0.006;});
  const net=real.length&&Math.random()<0.4?pick(real):null,fresh=Math.random()>=0.6;
  // A network you already reach (route server, your own exchange) needs no session of its own (#265).
  if(net&&ixSessions(c).has(net))return;
  // Wholesale: a network the policy refuses (a customer, or one under the bar that buys transit) is declined.
  if(!pdeskWant(p,net,fresh)||net&&txRefuses(net)){D.d++;return;}
  if(net)S.peers[net+'@'+c]=true;D.a++;if(!D.ix.includes(c)&&D.ix.length<PDESK_IX)D.ix.push(c);}
/* A big network's snub (snub(), 50-peering-policy.js) ends its sessions at an exchange: the first of a week pops up, and
   every one of the week is folded into the desk's line, each network once with its exchanges and the day it
   reconsiders (sn: at most PDESK_SN networks, PDESK_SN_IX exchanges each; absent while there is none). Says whether
   this was the week's first. */
function pdeskSnub(net,ix,until){const D=S.pdesk;if(!D)return true;const L=D.sn||(D.sn=[]),first=!L.length;let e=L.find(x=>x.net===net);
  if(!e){if(L.length>=PDESK_SN)return first;L.push(e={net,ix:[],until});}if(!e.ix.includes(ix)&&e.ix.length<PDESK_SN_IX)e.ix.push(ix);e.until=Math.max(e.until,until);return first;}
const pdeskList=nm=>{try{return new Intl.ListFormat(LANG,{type:'conjunction'}).format(nm);}catch(e){return nm.join(', ');}};
// "Peering desk: 7 new sessions at DE-KICKS and LINX, 3 declined (Selective). De-peered you: Goggle at LINX (back to talking on …)."
function pdeskLine(x){const pol=tr(PPOL_N[x.p]||PPOL_N.open),sn=x.sn&&x.sn.length?' '+tr('peering_desk.depeered_you_list',{list:x.sn.map(e=>tr('peering_desk.net_at_ix_until',{net:NET[e.net].name,ix:pdeskList(e.ix.map(ixName)),date:dateStr(e.until)})).join('; ')}):'';
  if(!x.a&&!x.d)return sn.trim();if(!x.a)return trn('peering_desk.n_requests_declined',x.d,{pol})+sn;
  const nm=x.ix.slice(0,x.ix.length>4?3:4).map(ixName);if(x.ix.length>4)nm.push(trn('peering_desk.n_more_exchanges',x.ix.length-3));
  const ix=pdeskList(nm);
  return (x.d?trn('peering_desk.n_new_sessions_at_ix_declined',x.a,{ix,d:x.d,pol}):trn('peering_desk.n_new_sessions_at_ix',x.a,{ix,pol}))+sn;}
// The policy picker, in the Networks tab: one line that says the policy (and last week's news); Change unfolds the
// three choices and what the chosen one does.
// In a Wholesale game Selective has a bar (its row only there) and the choices say who they leave free to buy transit.
function pdeskCard(){const p=ppol(),r=S.pdeskRep,open=leftFolded('ppol'),tx=txOn();
  return `<div class="row ppolr"><div class="grow"><div class="nm">🤝 ${tr('common.peering_policy')}: ${tr(PPOL_N[p])}${tx&&p==='selective'?` · ${txBarL(S.tx.bar)}`:''}</div>${r&&r.w>=Math.floor(S.day/7)-1&&(r.a||r.d||r.sn&&r.sn.length)?`<div class="meta">${esc(pdeskLine(r))}</div>`:''}</div>${foldB(tr('connections.change'),'leftFold',{k:'ppol'},open,'ghost sm',tr('common.change_name',{name:tr('common.peering_policy')}))}</div>${open?ppolPick():''}`;}
// The three choices, the bar and what the chosen one does; also in Transit Authority (ta: its buttons come back to it).
function ppolPick(ta){const p=ppol(),tx=txOn(),a=x=>ta?{...x,ta:1}:x;
  return `<div class="ppolx"><div class="seg">${PPOL.map(x=>btn(tr(PPOL_N[x]),'peerPol',a({p:x}),p===x?'sm':'ghost sm')).join('')}</div>
  ${tx&&p==='selective'?`<div class="meta">${tr('peering_desk.refuse_networks_under')}</div><div class="seg">${TX_BAR.map((_,i)=>btn(txBarL(i),'peerPol',a({p,bar:i}),S.tx.bar===i?'sm':'ghost sm')).join('')}</div>`:''}
  <p class="meta">${tx?tr(PPOL_TX_D[p]):tr(PPOL_D[p])}</p></div>`;}
/* ---------- Wholesale: what a policy change does ---------- */
const PPOL_TX_D={open:N_('peering_desk.open_desc_tx'),selective:N_('peering_desk.selective_desc_tx'),closed:N_('peering_desk.closed_desc_tx')};
const txBarL=i=>new Intl.NumberFormat(LANG,{style:'percent',maximumFractionDigits:1}).format(TX_BAR[i]);
/* What a policy and bar would do, worked out by asking ixSessions() under them and putting the old ones back (txPrev). */
function txPolPreview(p,bar){const p0=S.ppol,b0=S.tx.bar;return txPrev(()=>{S.ppol=p;S.tx.bar=bar;},()=>{S.ppol=p0;S.tx.bar=b0;});}
/* What any change does to who reaches you for free: set() makes it, undo() puts it back. end and back: sessions it ends
   and brings back; lost: networks left without any free path (no session, no PNI that is not dark, in no peer's cone);
   g: the Gbps towards them; buy: networks whose last session with you it ends and that could then buy transit from you
   (txCan, and their ledger sends them to you: txBuys()); mo: g at the average transit price paid now (null without
   transit). */
function txPrev(set,undo){
  const ses=()=>{const s=new Map();for(const c in S.ixp)s.set(c,ixSessions(c));return {s,p:S.pni.filter(q=>!txDark(q.net))};},
    free=m=>{const f=new Set(),add=id=>{for(const x of CONE[id]||[id])f.add(x);};for(const s of m.s.values())for(const id of s)add(id);for(const q of m.p)if(pniOn(q))add(q.net);return f;};
  const a=ses();let b;try{set();b=ses();}finally{undo();}
  let end=0,back=0;for(const [c,s] of a.s){const t=b.s.get(c);for(const id of s)if(!t.has(id))end++;for(const id of t)if(!s.has(id))back++;}
  const f1=free(b),lost=[...free(a)].filter(id=>!f1.has(id)&&NET[id]),buy=txPolBuyers(a,b);
  let g=0,tc=0;for(const t of S.transit){g+=R.useT[t.id]||0;tc+=transitPerG(NET[t.net],t.city,premOn(t))*S.priceMul;}
  const per=!S.transit.length?null:g>=1?R.cost.transit/g:tc/S.transit.length,dem=lost.reduce((x,id)=>x+(R.demTo[id]||0),0);
  return {end,back,lost:lost.length,buy,g:dem,mo:per===null?null:Math.round(dem*per)};}
// A window before a change that ends sessions: what ends, who may buy instead, and about what it adds to the transit bill.
function txPolModal(p,bar,v,ta){const pol=tr(PPOL_N[p])+(p==='selective'?` · ${txBarL(bar)}`:'');
  return `<div class="eyebrow">${tr('common.peering_policy')}</div><h2 style="font-size:26px">${tr('peering_desk.switch_to_pol',{pol})}</h2>
  <div class="kv"><span>${tr('peering_desk.sessions_that_end')}</span><b>${v.end}</b></div>${v.back?`<div class="kv"><span>${tr('peering_desk.sessions_that_come_back')}</span><b>${v.back}</b></div>`:''}
  <div class="kv"><span>${tr('peering_desk.possible_transit_buyers')}</span><b>${v.buy}</b></div>${v.mo!==null?`<div class="kv"><span>${tr('peering_desk.extra_transit_estimate')}</span><b>+${tr('common.price_mo',{price:fmt$(v.mo)})}</b></div>`:''}
  <p class="note">${tr('peering_desk.refused_networks_note')}</p>
  <div class="btns">${btn(tr('peering_desk.switch'),'peerPol',ta?{p,bar,ok:1,ta:1}:{p,bar,ok:1},'pink')}${btn(tr('common.cancel'),ta?'taOpen':'closeModal',{},'ghost')}</div>`;}
// Who may buy instead: the sessions a change ends, of networks it leaves with no session or PNI (txFree() under the new
// policy) that could buy from you and whose ledger sends them to you at your price (txBuys(), as prospects come).
function txPolBuyers(a,b){const f0=new Set(),f1=new Set();for(const s of a.s.values())for(const id of s)f0.add(id);for(const s of b.s.values())for(const id of s)f1.add(id);
  for(const q of a.p)f0.add(q.net);for(const q of b.p)f1.add(q.net);let n=0;
  for(const id of f0){const x=NET[id];if(!f1.has(id)&&x&&txCan(x,f1)&&txBuys(x,txLedger(x)))n++;}return n;}
