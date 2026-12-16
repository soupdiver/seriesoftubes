/* ---------- Transit Authority: what peering earns you, and who your policy declined (60-features/49-paid-peering.js) ----------
   Blocks on the overview, each only when there is something in it: your PNIs that pay a fee or that their network
   stopped using, then the networks the policy declined in the last 30 days, each with Let in. */
function taPeering(){let h='';
  const ps=S.pni.filter(p=>NET[p.net]&&CITY[p.city]&&(p.fee||'q' in p)).sort((a,b)=>(b.fee||0)-(a.fee||0)||(a.net<b.net?-1:a.net>b.net?1:0));
  if(ps.length)h+=`<div class="panel2 ta-pf"><h3>💶 ${tr('paid_peering.ta_income')} <span class="meta">${tr('common.price_mo',{price:fmt$(txPfMo())})}</span></h3>`
    +ps.map(p=>{const n=NET[p.net];return `<div class="row ta-c"><div class="grow"><div class="nm">${esc(n.name)} <span class="meta">${esc(CITY[p.city].name)}</span></div>${txPniFeeL(n,p)}</div>${btn(tr('common.go_there'),'taGo',{city:p.city},'ghost sm')}</div>`;}).join('')+'</div>';
  const D=txDeclined();
  if(D.length)h+=`<div class="panel2 ta-dl"><h3>🚫 ${tr('paid_peering.ta_declined')} <span class="meta">${D.length}</span></h3><p class="meta" style="margin-top:0">${tr('paid_peering.ta_declined_d')}</p>`
    +D.map(e=>{const n=NET[e.net];return `<div class="row ta-c"><div class="grow"><div class="nm">${esc(n.name)}</div><div class="meta">${e.k==='pni'?tr('paid_peering.dl_pni'):tr('paid_peering.dl_peer')} · ${dateStr(e.d)}</div></div>${txLetCan(n)?btn(tr('peering_disputes.let_in'),'txLetIn',{net:n.id},'ghost sm'):''}</div>`;}).join('')+'</div>';
  return h;}
