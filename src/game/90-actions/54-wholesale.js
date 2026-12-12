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
