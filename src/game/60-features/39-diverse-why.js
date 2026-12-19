/* ---------- why "two paths that share no trench" fails ---------- */
/* A red ✗ alone does not say where to dig. Under it: what every path between the two cities runs through (a trench,
   a cable, a fabric), and the down links (a closed border, a cut, fiber still being built) that would pass it again.
   The same graph and search as diversePaths(), so the answer matches the ✗. Worked out only for a customer that
   fails, once per routing (a new R). */
let DIVWHY=null;
const DIVWHY_MAX=3;
const divRiskName=l=>l.kind==='vxc'?(FAB[l.prov]?FAB[l.prov].name:l.prov):l.cable&&CAB[l.cable]?CAB[l.cable].name:l.cname||`${CITY[l.a].name} – ${CITY[l.b].name}`;
// One risk of a link by name: a branch of a branched cable as cutWhere() says it ("the Bilbao branch of ..."), a trunk
// segment as the cable with the landings at its ends (a long trunk has many; a BU has no name), anything else the link.
function divUnitName(l,r){const g=segName(r);if(!g&&sysSeg(r))return cutWhere(r);if(!g||g.i===null||!CAB[g.cid])return divRiskName(l);
  if(!cabTrunk(g.cid).seg.has(g.i))return cutWhere(r);
  const ends=[g.a,g.b].filter(c=>CITY[c]).map(c=>CITY[c].name);return CAB[g.cid].name+(ends.length?` (${ends.join(' – ')})`:'');}
// Why a link is down, with the days left where there is an end in sight.
function divDownTxt(l){const n=d=>Math.max(1,d-S.day),w=borderShut(l),name=esc(divRiskName(l));
  if(w)return trn('diverse_why.link_border',n(w==='gulf'?S.ev.gulf:S.ev.runet),{link:name});
  if(l.cut>S.day)return trn('diverse_why.link_cut',n(l.cut),{link:name});
  if(l.kind==='vxc'&&S.ev.fab&&S.ev.fab[l.prov]>S.day)return trn('diverse_why.link_fabric',n(S.ev.fab[l.prov]),{link:name});
  if(l.ready>S.day)return trn('diverse_why.link_building',n(l.ready),{link:name});
  if(l.eqDown>S.day)return trn('diverse_why.link_equipment',n(l.eqDown),{link:name});
  return tr('diverse_why.link_dark',{link:name});}
function divWhyOf(a,b){const rem=remoteCities(),ok=c=>popUp(c)||rem.includes(c),adj=new Map(),down=[],dn=new Set();
  // Every link between live cities, in list order; a down one is skipped unless it is the one counted as back (x), so a
  // link that comes back sits where divGraph() would list it and the search breaks ties the same way.
  for(const l of S.links){if(!ok(l.a)||!ok(l.b))continue;if(linkDown(l)){down.push(l);dn.add(l);}
    for(const [u,v] of [[l.a,l.b],[l.b,l.a]]){let L=adj.get(u);if(!L)adj.set(u,L=[]);L.push([v,l]);}}
  // Breadth first in list order, as disjointOn() walks; x: one down link counted as up.
  const walk=(skip,x)=>{const prev=new Map([[a,null]]),q=[a];for(let h=0;h<q.length;h++){const u=q[h];if(u===b)break;
      for(const [v,l] of adj.get(u)||[])if(!prev.has(v)&&(l===x||!dn.has(l))&&!(skip&&srlgsOf(l).some(r=>skip.has(r)))){prev.set(v,l);q.push(v);}}
    if(!prev.has(b))return null;const p=[];for(let v=b;v!==a;){const l=prev.get(v);p.push(l);v=l.a===v?l.b:l.a;}return p;};
  const two=x=>disjointRoutes(a,b,S.links.filter(l=>ok(l.a)&&ok(l.b)&&(l===x||!dn.has(l))));
  const p1=walk(null),spof=[],seen=new Set();
  // Each risk of the first path that no path avoids; on a branched cable that is the shared segment, not the cable.
  if(p1)for(const l of p1)for(const r of srlgsOf(l)){if(seen.has(r))continue;seen.add(r);if(!walk(new Set([r]))){const t=esc(divUnitName(l,r));if(!spof.includes(t))spof.push(t);}}
  const back=[],said=new Set();for(const l of down){if(back.length>=DIVWHY_MAX)break;if(!two(l))continue;const t=divDownTxt(l);if(!said.has(t)){said.add(t);back.push(t);}}
  return {path:!!p1,spof,back};}
// The lines under the ✗ in a customer's or an offer's requirements.
function divWhy(o){if(!o||!o.city2||!CITY[o.city]||!CITY[o.city2])return '';
  if(!DIVWHY||DIVWHY.R!==R||DIVWHY.S!==S||DIVWHY.d!==S.day)DIVWHY={R,S,d:S.day,m:new Map()};
  const k=o.city+'|'+o.city2;let w=DIVWHY.m.get(k);if(!w)DIVWHY.m.set(k,w=divWhyOf(o.city,o.city2));
  const a=esc(CITY[o.city].name),b=esc(CITY[o.city2].name),out=[];
  if(!w.path)out.push(tr('diverse_why.no_path',{a,b}));
  else if(w.spof.length)out.push(tr('diverse_why.every_path_runs_through',{a,b,list:w.spof.slice(0,DIVWHY_MAX).join(', ')}));
  else out.push(tr('diverse_why.second_path_shares'));
  if(w.back.length)out.push(trn('diverse_why.passes_again_once_back',w.back.length,{list:w.back.join(', ')}));
  return out.map(x=>`<div class="meta" style="padding-left:1.2em">${x}</div>`).join('');}
/* ---------- single points of failure (§32) ----------
   The risks (a trench, a cable segment, a fabric: srlgsOf()) whose loss alone cuts POPs off from home over the live
   links, and the POPs each cuts off. Only a risk on the tree a search from home walks can cut anything off, so only
   those are tried. Kept while the live network keeps its shape (SPOF.k), so not every day. Nothing is drawn on the map. */
let SPOF=null,SPOFW=null;
function spofOf(){if(!S||!S.home||!popUp(S.home))return [];const rem=remoteCities(),ok=c=>popUp(c)||rem.includes(c),live=lpAll().filter(l=>!linkDown(l)&&ok(l.a)&&ok(l.b));
  const pops=Object.keys(S.pops).filter(popUp),k=S.home+'|'+pops.join(',')+'|'+live.map(l=>l.id).join(',');if(SPOF&&SPOF.S===S&&SPOF.k===k)return SPOF.v;
  const adj=new Map(),U=live.map(srlgsOf),put=(u,v,i)=>{const L=adj.get(u);if(L)L.push(v,i);else adj.set(u,[v,i]);};live.forEach((l,i)=>{put(l.a,l.b,i);put(l.b,l.a,i);});
  // Breadth first from home, leaving out the links of risk r; tree: the link each city was first reached by.
  const walk=(r,tree)=>{const seen=new Set([S.home]),q=[S.home];for(let h=0;h<q.length;h++){const L=adj.get(q[h]);if(!L)continue;
      for(let j=0;j<L.length;j+=2){const v=L[j],i=L[j+1];if(seen.has(v)||r!==null&&U[i].includes(r))continue;seen.add(v);if(tree)tree.push(i);q.push(v);}}return seen;};
  const tree=[],base=walk(null,tree),v=[],tried=new Set();
  for(const i of tree)for(const r of U[i]){if(tried.has(r))continue;tried.add(r);const got=walk(r),cut=pops.filter(c=>base.has(c)&&!got.has(c));if(!cut.length)continue;
    // A link of yours to open: one of the risk's own, not an express wave riding it.
    const l=live.find((x,j)=>x.kind!=='lp'&&U[j].includes(r))||live[i];v.push({r,l,pops:cut});}
  SPOF={S,k,v};return v;}
// What hangs on some POPs: business customers that touch any of them, their revenue a month, and broadband demand.
function spofHang(cs){const s=new Set(cs);let n=0,mo=0,g=0;for(const b of S.biz)if(bCities(b).some(c=>s.has(c))){n++;mo+=bizMo(b);}
  for(const c of cs)if(S.pops[c]&&S.pops[c].bb)g+=(R&&R.cityEye&&R.cityEye[c])||0;return {n,mo,g};}
const spofAny=h=>h.n>0||h.g>0;
const spofName=x=>divUnitName(x.l,x.r);
function spofWhat(h){const p=[];if(h.n)p.push(trn('spof.n_business_customers',h.n,{price:fmt$(h.mo)}));if(h.g)p.push(tr('spof.g_of_home_broadband',{g:fmtG(h.g)}));
  try{return new Intl.ListFormat(LANG,{type:'conjunction'}).format(p);}catch(e){return p.join(', ');}}
const spofCities=cs=>{const nm=cs.map(c=>CITY[c].name);try{return new Intl.ListFormat(LANG,{type:'conjunction'}).format(nm);}catch(e){return nm.join(', ');}};
// The city panel: one red line for each link that alone would cut this POP off (the nearest first), with its buttons.
function spofCity(c){const xs=spofOf().filter(x=>x.pops.includes(c)).reverse();if(!xs.length)return '';const h=spofHang([c]);if(!spofAny(h))return '';
  return xs.slice(0,2).map(x=>`<p class="why">${tr('spof.one_cut_on_link_cuts_city_off',{link:esc(spofName(x)),city:esc(CITY[c].name),what:spofWhat(h)})}</p><div class="btns">${S.links.includes(x.l)?btn(tr('spof.show_the_link'),'selLink',{id:x.l.id},'ghost sm'):''}${btn(tr('spof.add_a_second_link'),'findLink',{city:c},'pink sm')}</div>`).join('');}
// The link panel's redundancy section: the POPs this link alone connects.
function spofLink(l){const rs=new Set(srlgsOf(l)),cs=[...new Set(spofOf().filter(x=>rs.has(x.r)).flatMap(x=>x.pops))];if(!cs.length)return '';const h=spofHang(cs);
  return `<p class="why">${spofAny(h)?tr('spof.one_cut_here_cuts_off_what',{cities:esc(spofCities(cs)),what:spofWhat(h)}):tr('spof.one_cut_here_cuts_off',{cities:esc(spofCities(cs))})}</p>`;}
// The NOC's list and the game server's: each such link with the POPs and the money behind it, the most money first.
const spofList=()=>spofOf().map(x=>({...x,h:spofHang(x.pops)})).filter(x=>spofAny(x.h)).sort((a,b)=>b.h.mo-a.h.mo||b.h.g-a.h.g);
// One notice when a POP with business customers comes to hang on one link (a customer signs there, a link goes), not
// again until it is fixed. The first look at a game (a new one, a load) only takes note of what hangs already.
function spofDay(){if(Object.keys(S.pops).length<2){SPOFW={S,w:new Set()};return;}const biz=new Set();for(const b of S.biz)for(const c of bCities(b))biz.add(c);
  const w=new Map();for(const x of spofOf())for(const c of x.pops)if(biz.has(c))w.set(c,x);
  const was=SPOFW&&SPOFW.S===S?SPOFW.w:null;SPOFW={S,w:new Set(w.keys())};if(!was)return;
  for(const [c,x] of w)if(!was.has(c))ntc('inc',tr('spof.city_hangs_on_one_link',{city:esc(CITY[c].name),link:esc(spofName(x)),what:spofWhat(spofHang([c]))}),'',S.links.includes(x.l)?[{l:tr('common.open'),act:'selLink',args:{id:x.l.id}}]:[]);}
