/* ---------- Wholesale (60-features/42-transit-market.js): the wholesale rule ---------- */
Object.assign(ACT,{
 // i: an index into TX_CUT. Applies to new prospects and renewals; a running term keeps its signed price.
 txCut:({i})=>{if(!txOn()||!Number.isInteger(i)||i<0||i>=TX_CUT.length)return;S.tx.cut=i;after();taRefresh();},
});
/* ---------- Transit Authority, the market's window (94-dashboard/57-transit-authority.js) ---------- */
Object.assign(ACT,{
 taOpen:({t}={})=>{if(!S||!txOn()||pzOn())return;UI.confirm=null;if(TA_TABS.includes(t))UI.taTab=t;UI._taT=null;taModal();},
 taTab:({t})=>{if(!TA_TABS.includes(t))return;UI.taTab=t;sfx('click');taModal();},
 // From a row to its city on the map.
 taGo:({city})=>{if(!isCity(city))return;closeModal();$('dash').hidden=true;ACT.focusCity({city});},
});
/* ---------- Wholesale disputes (60-features/48-peering-disputes.js): your depeer and your exceptions ---------- */
Object.assign(ACT,{
 // Depeer one network: its preview first, then ok.
 txDepeer:({net,ok})=>{const n=NET[net];if(!txDepCan(n))return;if(!ok){openModal(txDepModal(n,txDepPreview(net)));return;}
   closeModal();txDepGo(n);after();taRefresh();},
 // clear: take an exception back (either kind); otherwise let in a network your policy turns away.
 txExcept:({net,clear})=>{const n=NET[net];if(!txOn()||!n)return;if(clear){if(!S.tx.ovr[net])return;txExceptOff(net);}
   else{if(!txLetCan(n))return;S.tx.ovr[net]={k:'peer',d:S.day};TXF=null;toast(tr('peering_disputes.let_in_done',{net:esc(n.name)}),'good');}
   after();taRefresh();},
});
/* ---------- Requests: a network asks to peer or for a PNI (60-features/46-net-asks.js) ---------- */
Object.assign(ACT,{
 // yes: the session (an exception where your policy refuses it) or the PNI, ordered as by hand; no: it sulks for a while.
 txAsk:({id,yes})=>{if(!txOn())return;const a=S.tx.ask.find(x=>x.id===id);if(!a)return;txAskAnswer(a,yes===true||yes===1);after();taRefresh();},
});
