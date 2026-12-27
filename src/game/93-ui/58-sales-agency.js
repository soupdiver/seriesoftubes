// The sales agency's part of the sales desk's sheet (58-sales-panel.js): what it looks after and what that costs, the
// brief, and the last deals it found. How it works: 60-features/38-sales-agency.js.
function agHtml(){const A=S.ag,B=agBook();
  return `<section class="sl-auto"><h3>${tr('agency.looks_after',{p:pct(B.share)})}</h3>
    <p class="meta">${trn('agency.cost_now',B.n,{price:fmt$(B.cost),p:pct(AG_CUT),min:fmt$(AG_MIN)})}</p>
    <div class="ops-p"><button class="b sm ${A.own?'green':'ghost'}" data-act="salesOwn" data-args='{}' aria-pressed="${A.own}">${tr('agency.p_own')}: <b>${A.own?tr('common.on'):tr('common.off')}</b></button></div><p class="meta">${tr('agency.own_help')}</p></section>
    <section class="sl-auto"><h3>${tr('agency.brief')}</h3><div class="ops-p">${Object.keys(AG_BRIEFS).map(b=>segB(tr(AG_BRIEFS[b].n),'salesBrief',{b},A.br===b)).join('')}</div>
    <p class="meta">${tr(AG_BRIEFS[A.br].d)}</p>${A.br==='region'?`<div class="ops-p">${Object.keys(REG).map(r=>segB(REG[r],'salesReg',{r},agReg()===r)).join('')}</div>`:''}${agLastHtml()}</section>`;}
// Most of its deals are signed the day it finds them, so this is where you meet them.
function agLastHtml(){const L=S.ag.last,dry=S.day-Math.max(S.sales.hired||0,L.length?L[0].d:0);
  return `<h3 class="sub4">${tr('agency.last')}</h3>`+(dry>=AG_DRY?`<p class="why">${tr('agency.dry',{n:dry})} ${tr(AG_WHY[agOfN()>=AG_OPEN?'full':S.ag.why||'none'])}</p>`:L.length?'':`<p class="meta">${tr('agency.none_yet')}</p>`)
    +L.map(x=>`<div class="ops-rep"><b>${esc(x.n)}</b> · ${esc(BIZ_T[x.t].l)} · ${esc(CITY[x.a].name)}${x.b?' ⇄ '+esc(CITY[x.b].name):''} · ${fmtG(x.bw)} · ${tr('common.price_mo',{price:fmt$(x.mo)})} · ${dateStr(x.d)}${x.joke?`<br>💬 ${esc(agJokeTxt(x.joke,x.a))}`:''}</div>`).join('');}
// How much of every link stays free (the capacity market's own setting, shown here too), and asking for more.
const agHoldHtml=()=>`<div class="ops-p">${btn(`${tr('market.hold_s')}: <b>${S.cm.hold}%</b>`,'salesHold',{},'ghost sm')}</div><p class="meta">${tr('agency.hold_help')}</p>
    <div class="ops-p"><button class="b sm ${S.ag.ask?'green':'ghost'}" data-act="salesAsk" data-args='{}' aria-pressed="${S.ag.ask}">${tr('agency.p_ask')}: <b>${S.ag.ask?tr('common.on'):tr('common.off')}</b></button></div><p class="meta">${tr('agency.ask_help',{n:AG_WORTH})}</p>`;
// On its card: what letting it go means (asked), and what its customers still cost once it has gone.
function agCardHtml(here){const B=agBook(),v={price:fmt$(B.cut),date:dateStr(B.te)};
  if(!here)return B.n?`<div class="meta">${tr('agency.still_costs',v)}</div>`:'';
  return UI.confirm==='salesFire'?(B.n?`<div class="why">${tr('agency.fire_cost',v)}</div>`:'')+(agOfN()?`<div class="why">${tr('agency.fire_offers')}</div>`:''):'';}
