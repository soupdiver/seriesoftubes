// Wholesale v2 (openspec/changes/v2-transit-market-moves): networks come to you. On its day of the month a network asks
// to peer, for a PNI, or becomes a transit prospect; the peering policy answers what it admits and the rest waits.

// ─── requests: who asks, and what the policy answers ───────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

// A Wholesale game in Frankfurt at customer level 2, buying from two Tier 1s, with a port on the city's exchange.
const WHOLE = "beginGame('W','fra',{mode:'normal',preset:'oncall',rules:{mods:['wholesale']}});if(UI.pendGame)ACT.pitchSkip();closeModal();" +
  "S.cash=1e9;S.lvl=2;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.pops.fra.rgen=3;" +
  "ACT.buyTransit({city:'fra',net:'cog',tier:3});ACT.buyTransit({city:'fra',net:'lvl',tier:3});ACT.buyIx({city:'fra',tier:2,signed:true});compute();S.offers=[]";
const game = t => { const h = load(); t.after(() => h.dom.window.close()); h.ev(WHOLE); return h; };
const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
// The exchange's members that buy transit from someone, smallest first; plenty of traffic with each of them (the
// routing would put the real numbers back, so tests feed again after an action); one network's day of the month.
const buyers = ev => J(ev, "ixMembers('fra').map(id=>NET[id]).filter(n=>n.up&&n.up.length).sort((a,b)=>a.share-b.share).map(n=>n.id)");
const feed = (ev, g = 5000) => ev(`for(const id of ixMembers('fra'))R.demTo[id]=${g}`);
const decide = (ev, id) => ev(`txDecide(NET['${id}'],S.day)`);
const asks = ev => J(ev, 'S.tx.ask.map(a=>[a.net,a.k,a.city])');

test('under Open a network that fits peers the same day and the desk counts it; too little traffic or a Tier 1 never asks', t => {
  const { ev, errors } = game(t);
  const [id, low] = J(ev, "ixMembers('fra').map(id=>NET[id]).filter(n=>n.up&&n.up.length&&n.pol==='selective'&&n.minIx>1).map(n=>n.id)");
  assert.ok(id && low, 'two selective networks that buy transit are on the exchange');
  feed(ev);
  ev(`R.demTo['${low}']=NET['${low}'].minIx/2;S.pdesk=pdeskNew(Math.floor(S.day/7))`);
  decide(ev, id); decide(ev, low);
  assert.equal(ev(`ixSessions('fra').has('${id}')`), true, 'a session at once');
  assert.deepEqual(J(ev, '[S.pdesk.a,S.pdesk.ix]'), [1, ['fra']], "in the peering desk's tally for the week");
  assert.equal(ev(`ixSessions('fra').has('${low}')`), false, 'under its own minimum it does not come');
  assert.deepEqual(asks(ev), [], 'and nobody waits for an answer');
  // The one Tier 1 that sits on exchanges would say yes to a session ordered by hand, and still never asks for one,
  // not even if it bought transit.
  const [t1, x] = J(ev, "(()=>{const n=NETS.find(n=>n.type==='t1'&&Array.isArray(n.ix)&&n.ix.length);return [n.id,n.ix[0]];})()");
  ev(`ACT.buildPop({city:'${x}'});S.ixp['${x}']=2;S.day++;R.demTo['${t1}']=5000`);
  assert.equal(ev(`peerOk('${t1}','ix','${x}').ok`), true);
  ev(`txDecide({...NET['${t1}'],up:['lvl']},S.day)`);
  assert.equal(ev(`!!S.peers['${t1}@${x}']`), false);
  assert.deepEqual(asks(ev), []);
  assert.deepEqual(errors, []);
});

test('under Selective a network under the bar asks you and one over it peers at once; only a few wait, the others ask later', t => {
  const { ev, errors } = game(t);
  const ids = buyers(ev), small = ids[0], big = ids.at(-1);
  ev(`S.ppol='selective';S.tx.bar=TX_BAR.findIndex(b=>NET['${small}'].share<b&&NET['${big}'].share>=b)`);
  assert.ok(ev('S.tx.bar') >= 0 && ids.length > ev('TX_ASK') + 1, 'a bar between the smallest and the biggest, and more networks than may wait');
  feed(ev);
  decide(ev, big); decide(ev, small);
  assert.equal(ev(`ixSessions('fra').has('${big}')`), true, 'over the bar: the policy says yes');
  assert.deepEqual(asks(ev), [[small, 'peer', 'fra']], 'under it: a request waits');
  assert.equal(ev(`ixSessions('fra').has('${small}')`), false);
  const a = J(ev, 'S.tx.ask[0]');
  assert.ok(a.g > 0 && a.exp === ev('S.day+TX_ASK_DAYS'), 'with the traffic between you and a month to answer');
  // Closed refuses them all: everyone would ask, a few do.
  ev("S.ppol='closed';S.day++"); feed(ev);
  for (const id of ids) decide(ev, id);
  const first = asks(ev).map(x => x[0]);
  assert.equal(first.length, ev('TX_ASK'));
  ev(`ACT.txAsk({id:S.tx.ask[0].id,yes:false});S.day++`); feed(ev);
  for (const id of ids) decide(ev, id);
  const then = asks(ev).map(x => x[0]);
  assert.equal(then.length, ev('TX_ASK'));
  assert.ok(then.some(id => !first.includes(id)), 'another one asks once there is room');
  assert.ok(!then.includes(first[0]), 'and not the one just declined');
  assert.deepEqual(errors, []);
});

test('a request left unanswered expires: the mood falls a little and the network keeps quiet for months, but may buy', t => {
  const { ev, errors } = game(t);
  // A network under the bar whose seller is dear enough that your price wins it, with room to spare for the mood it
  // loses when its request expires; only it has traffic with you, so nobody else asks on the days played here.
  const id = ev("ixMembers('fra').map(id=>NET[id]).find(n=>txKind(n)&&n.share<TX_BAR[2]&&txLedger(n).g.tx>thrIn(n.id)+0.05).id");
  const dem = () => ev(`R.demTo['${id}']=5000`);
  ev("S.ppol='selective';S.tx.bar=2"); dem();
  decide(ev, id);
  assert.deepEqual(asks(ev), [[id, 'peer', 'fra']]);
  assert.equal(ev(`S.offers.some(o=>o.net==='${id}')`), false, 'while it waits for peering it does not ask to buy');
  ev('S.day+=TX_ASK_DAYS-1;txDay(S.day)');
  assert.equal(asks(ev).length, 1, 'the last day: still open');
  ev('S.day++;txDay(S.day)');
  assert.deepEqual(asks(ev), [], "gone, in the day's market step");
  assert.equal(ev(`txMd('${id}')`), ev('TX_MOOD.exp'));
  assert.equal(ev(`S.tx.m['${id}'].na`), ev('S.day+TX_NO_ASK'));
  ev('S.offers=[];S.day++'); decide(ev, id);
  assert.deepEqual(asks(ev), [], 'it does not ask again');
  assert.equal(ev(`S.offers.some(o=>o.type==='tcust'&&o.net==='${id}')`), true, 'refused for free, it comes to buy');
  // Once the quiet months are over it asks again.
  ev(`S.offers=[];S.tx.no={};S.day+=TX_NO_ASK`); decide(ev, id);
  assert.deepEqual(asks(ev), [[id, 'peer', 'fra']]);
  assert.deepEqual(errors, []);
});
})();

// ─── transit prospects come from the ledger ────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const WHOLE = "beginGame('W','fra',{mode:'normal',preset:'oncall',rules:{mods:['wholesale']}});if(UI.pendGame)ACT.pitchSkip();closeModal();" +
  "S.cash=1e9;S.lvl=2;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.pops.fra.rgen=3;" +
  "ACT.buyTransit({city:'fra',net:'cog',tier:3});ACT.buyTransit({city:'fra',net:'lvl',tier:3});compute();S.offers=[]";
const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));

test('at the street price a network on a dear seller becomes a prospect and one on the cheapest does not', t => {
  const { ev, dom, errors } = load();
  t.after(() => dom.window.close());
  ev(WHOLE);
  assert.equal(ev('S.tx.cut'), 0);
  // Networks that could buy in Frankfurt and do not come for less than nothing: what each pays, and what it needs.
  const led = J(ev, "NETS.filter(n=>txKind(n)&&txCity(n)==='fra').map(n=>{const L=txLedger(n);return {id:n.id,up:L.up,pay:L.pay,st:L.st,g:L.g.tx,thr:thrIn(n.id)}}).filter(x=>x.thr>=0)");
  const dear = led.filter(x => x.pay > x.st && x.g > x.thr), cheap = led.find(x => x.pay <= x.st);
  assert.ok(dear.length && cheap, 'the city has both');
  const [a] = dear;
  ev(`txDecide(NET['${a.id}'],S.day);txDecide(NET['${cheap.id}'],S.day)`);
  const o = J(ev, "S.offers.filter(o=>o.type==='tcust')");
  assert.deepEqual(o.map(x => x.net), [a.id], 'only the one that saves by switching');
  assert.equal(o[0].rate, ev(`txC(txQuote('fra',${o[0].bw},'${a.id}'))`), 'quoted your price at its size');
  // Its card names the seller and what it pays there: its contract, as the ledger has it.
  const why = ev("txWhy(S.offers.find(o=>o.type==='tcust'))");
  assert.ok(why.includes(ev(`esc(NET['${a.up}'].name)`)) && why.includes(ev(`txFmt(txLedger(NET['${a.id}']).pay)`)), why);
  assert.deepEqual(errors, []);
});

test('a network that would move for less than nothing still never pays more to switch', t => {
  const { ev, dom, errors } = load({ agent: true });
  t.after(() => dom.window.close());
  ev(WHOLE);
  // Fond of you, on the cheapest seller, at the street price: your quote is what it pays, and it needs less than nothing.
  const id = ev("NETS.filter(n=>txKind(n)&&txCity(n)==='fra').find(n=>{S.tx.m[n.id]={md:100};const L=txLedger(n);return L.mine!=null&&L.mine>=L.pay&&thrIn(n.id)<-0.1}).id");
  ev(`txDecide(NET['${id}'],S.day)`);
  assert.ok(ev(`thrIn('${id}')`) < 0, 'still after its month');
  assert.equal(ev(`S.offers.some(o=>o.net==='${id}')`), false, 'no prospect at the same price');
  // Nor at a dearer one, which only a ledger made by hand has (your quote never passes the street price).
  assert.equal(ev(`(()=>{const n=NET['${id}'],L=txLedger(n);return txBuys(n,{...L,mine:L.pay*1.02,g:{...L.g,tx:-0.02}})})()`), false);
  const L = JSON.parse(ev(`JSON.stringify(TUBES.call('network',{network:'${id}'}))`)), m = (L.result || L).you.market.ledger;
  assert.ok(m.buysUnderPerGbps <= m.paysPerGbps, 'and its panel names no price above what it pays');
  assert.deepEqual(errors, []);
});

test('a city without room for a network\'s Gbps gets no prospect from it, and gets one once capacity is added', t => {
  const { ev, dom, errors } = load();
  t.after(() => dom.window.close());
  ev(WHOLE);
  // Two small transit ports instead of the big ones: the city is served in full, but with little room to spare.
  ev("S.transit=[];ACT.buyTransit({city:'fra',net:'cog',tier:1});ACT.buyTransit({city:'fra',net:'lvl',tier:1});compute()");
  assert.ok(ev("sfOf(R,'fra')") >= ev('TX_SF'), 'served in full');
  const id = ev("(()=>{const s=txSpare('fra');return NETS.find(n=>txKind(n)&&txCity(n)==='fra'&&txBwAt(n)>s&&txCan(n)&&txLedger(n).g.tx===null&&" +
    "(1-txQuote('fra',txBwAt(n),n.id)/txLedger(n).pay)>Math.max(0,thrIn(n.id))).id})()");
  assert.ok(id, 'a network there that your price would win needs more than the city has room for');
  assert.equal(ev(`txLedger(NET['${id}']).fit`), false);
  ev(`txDecide(NET['${id}'],S.day)`);
  assert.equal(ev(`S.offers.some(o=>o.net==='${id}')`), false, 'no prospect');
  assert.equal(ev(`txQual().some(x=>x.n.id==='${id}')`), false, 'nor is it counted as one');
  assert.ok(ev(`txCitySec('fra',S.pops.fra).includes(tr('city_panel.tx_room',{g:fmtG(txSpare('fra'))}))`), 'the city says how much room it has');
  // A bigger port: room for it, and on its next decision it comes.
  ev("ACT.buyTransit({city:'fra',net:'cog',tier:3});compute()");
  assert.equal(ev(`txLedger(NET['${id}']).fit`), true);
  ev(`txDecide(NET['${id}'],S.day)`);
  assert.equal(ev(`S.offers.filter(o=>o.type==='tcust'&&o.net==='${id}').length`), 1, 'a prospect once capacity is added');
  assert.deepEqual(errors, []);
});

test("the city's Transit tab counts as would-be switchers exactly the networks there whose ledger sends them to you", t => {
  const { ev, dom, errors } = load();
  t.after(() => dom.window.close());
  ev(WHOLE);
  const all = ev("txBuyers('fra').length"), k = ev("txQual().filter(x=>x.n.pops.includes('fra')).length");
  assert.ok(k > 0 && k < all, 'at the street price some would come and some would not');
  assert.ok(ev(`txCitySec('fra',S.pops.fra).includes(trn('city_panel.n_would_switch_at_your_price',${k}))`));
  assert.deepEqual(errors, []);
});
})();

// ─── answering ─────────────────────────────────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');
const { lit } = require('../scripts/lib/js-literal');

const WHOLE = "beginGame('W','fra',{mode:'normal',preset:'oncall',rules:{mods:['wholesale']}});if(UI.pendGame)ACT.pitchSkip();closeModal();" +
  "S.cash=1e9;S.lvl=2;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.pops.fra.rgen=3;" +
  "ACT.buyTransit({city:'fra',net:'cog',tier:3});ACT.buyTransit({city:'fra',net:'lvl',tier:3});ACT.buyIx({city:'fra',tier:2,signed:true});compute();S.offers=[]";
const game = (t, opts) => { const h = load(opts); t.after(() => h.dom.window.close()); h.ev(WHOLE); return h; };
const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
const feed = (ev, g = 5000) => ev(`for(const id of ixMembers('fra'))R.demTo[id]=${g}`);
const decide = (ev, id) => ev(`txDecide(NET['${id}'],S.day)`);
const askOf = (ev, id) => J(ev, `S.tx.ask.find(a=>a.net==='${id}')||null`);
// Two networks on the exchange under Selective's highest bar, each on a seller dear enough that your price (at your
// deepest cut) wins it.
const under = ev => J(ev, "(S.tx.cut=TX_CUT.length-1,ixMembers('fra').map(id=>NET[id]).filter(n=>txKind(n)&&n.share<TX_BAR[2]&&txLedger(n).g.tx>0.45).map(n=>n.id))");

test('accepting a network the policy refuses makes an exception that a reload keeps; declining one sends it to buy instead', t => {
  const { ev, errors } = game(t);
  const [yes, no] = under(ev);
  assert.ok(yes && no);
  ev("S.ppol='selective';S.tx.bar=2"); feed(ev);
  decide(ev, yes); decide(ev, no);
  assert.ok(askOf(ev, yes) && askOf(ev, no));
  ev(`ACT.txAsk({id:'${askOf(ev, yes).id}',yes:true})`);
  assert.equal(ev(`S.tx.ovr['${yes}'].k`), 'peer');
  assert.equal(ev(`ixSessions('fra').has('${yes}')`), true, 'it peers despite the policy');
  assert.equal(ev(`txMd('${yes}')`), ev('TX_MOOD.yes'));
  assert.equal(askOf(ev, yes), null);
  assert.equal(ev(`txQual().some(x=>x.n.id==='${yes}')`), false, 'and is no transit prospect while it does');
  assert.equal(ev(`ixSessions('fra').has('${no}')`), false, 'the exception is that one network only');
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(J(ev, 'packSave(S)')))}));compute()`);
  assert.equal(ev(`ixSessions('fra').has('${yes}')`), true, 'after a reload too');
  assert.ok(askOf(ev, no), 'and the other request still waits');
  ev(`ACT.txAsk({id:'${askOf(ev, no).id}',yes:false})`);
  assert.equal(ev(`txMd('${no}')`), ev('TX_MOOD.decl'));
  assert.equal(ev(`S.tx.m['${no}'].na`), ev('S.day+TX_NO_ASK'));
  assert.equal(ev(`ixSessions('fra').has('${no}')||!!S.tx.ovr['${no}']`), false);
  ev('S.day++'); feed(ev); decide(ev, no);
  assert.equal(askOf(ev, no), null, 'it does not ask again');
  assert.equal(ev(`S.offers.some(o=>o.type==='tcust'&&o.net==='${no}')`), true, 'your price wins it: a prospect');
  // While its offer waits it does not also come to peer, even once the policy would take it.
  ev("S.ppol='open';S.day+=TX_SLOT"); feed(ev); decide(ev, no);
  assert.equal(ev(`ixSessions('fra').has('${no}')`), false);
  assert.deepEqual(errors, []);
});

test('a peer whose traffic outgrows the exchange asks for a PNI; yes orders it as by hand, and without a free port the request stays and says why', t => {
  const { ev, errors } = game(t);
  const id = ev("ixMembers('fra').map(id=>NET[id]).find(n=>n.up&&n.up.length&&n.minPni>1&&n.pops.includes('fra')).id");
  const dem = g => ev(`R.demTo['${id}']=${g}`), min = ev(`NET['${id}'].minPni`);
  ev(`S.peers['${id}@fra']=true`);
  dem(min - 1); decide(ev, id);
  assert.equal(askOf(ev, id), null, 'under its PNI minimum the exchange will do');
  ev('S.day++'); dem(min * 3); decide(ev, id);
  const a = askOf(ev, id);
  assert.deepEqual([a.k, a.city, a.g], ['pni', 'fra', min * 3]);
  // The router is full.
  const n0 = ev('S.transit.length');
  ev("while(portsUsed('fra')+1<=portsMax('fra'))S.transit.push({...S.transit[0],id:uid()})");
  const cash = ev('S.cash');
  ev(`ACT.txAsk({id:'${a.id}',yes:true})`); dem(min * 3);
  assert.equal(ev('S.pni.length'), 0, 'nothing ordered');
  assert.equal(ev('S.cash'), cash);
  assert.ok(askOf(ev, id), 'the request still waits');
  const why = ev(`txAskPni(S.tx.ask[0]).why`);
  assert.ok(why && ev('dealsTab()').includes(why), 'and its card says why, as an order by hand would');
  // With room it is the order you would place yourself.
  ev(`S.transit.length=${n0}`); dem(min * 3);
  const q = J(ev, 'txAskPni(S.tx.ask[0])'), hand = J(ev, `pniQuote('fra','${id}',${q.tier})`);
  assert.deepEqual([q.cost, q.why], [hand.cost, '']);
  ev(`ACT.txAsk({id:'${a.id}',yes:true})`);
  const p = J(ev, 'S.pni');
  assert.deepEqual(p.map(x => [x.net, x.city, x.tier]), [[id, 'fra', q.tier]]);
  assert.equal(ev('S.cash'), cash - q.cost / 2, 'at half the usual price: it pays the other half');
  assert.ok(p[0].ready > ev('S.day'), 'and lead time');
  assert.equal(askOf(ev, id), null);
  assert.equal(ev(`txMd('${id}')`), ev('TX_MOOD.yes'));
  assert.deepEqual(errors, []);
});

// PNI cost sharing: the ranks are the game's own, so the test sets yours through tierLabel().
test('a PNI a network asks for is shared: half each, all of it when you outrank the network, a hand order stays full; a reload keeps the share and repairs a bad one', t => {
  const { ev, errors } = game(t);
  const [a, b] = J(ev, "ixMembers('fra').map(id=>NET[id]).filter(n=>n.up&&n.up.length&&n.minPni>1&&n.pops.includes('fra')&&n.type!=='t1').map(n=>n.id)");
  assert.ok(a && b, 'two networks that would ask for a PNI at Frankfurt');
  const ask = (id, rank) => {
    ev(`tierLabel=()=>'Tier ${rank}';S.peers['${id}@fra']=true;R.demTo['${id}']=NET['${id}'].minPni*3;S.day++`); decide(ev, id);
    const r = askOf(ev, id), q = J(ev, `txAskPni(S.tx.ask.find(a=>a.net==='${id}'))`), cash = ev('S.cash');
    assert.ok(r && q && !q.why, `${id} asks for a PNI that can be ordered`);
    ev(`ACT.txAsk({id:'${r.id}',yes:true})`);
    const p = J(ev, `S.pni.find(p=>p.net==='${id}')`);
    ev(`S.pni.find(p=>p.net==='${id}').ready=S.day`);
    return { paid: cash - ev('S.cash'), cost: q.cost, mo: ev(`pniMo(S.pni.find(p=>p.net==='${id}'),0)`), full: ev(`pniMo({net:'${id}',tier:${p.tier}},0)`), sh: p.sh };
  };
  // Your rank no better than its tier: half each.
  const h = ask(a, ev(`txNetRank(NET['${a}'])`));
  assert.deepEqual([h.paid, h.mo, h.sh], [h.cost / 2, h.full / 2, 0.5]);
  // You outrank it: it pays all of it.
  const rb = ev(`txNetRank(NET['${b}'])`);
  assert.ok(rb > 1);
  const o = ask(b, rb - 1);
  assert.deepEqual([o.paid, o.mo, o.sh], [0, 0, 1]);
  assert.equal(ev(`compute(),R.cost.pni`), h.mo, 'the bill counts only your part');
  // A PNI you order yourself costs what it always did, whatever your rank.
  const c = ev("NETS.find(n=>n.pops.includes('fra')&&!S.pni.some(p=>p.net===n.id)&&!txCust(n.id)&&pniMin(n.id)===0&&pniQuote('fra',n.id,0)&&!pniQuote('fra',n.id,0).why).id");
  const cash = ev('S.cash'), cost = J(ev, `pniQuote('fra','${c}',0)`).cost;
  ev(`ACT.pni({city:'fra',net:'${c}',tier:0})`);
  const hand = J(ev, `S.pni.find(p=>p.net==='${c}')`);
  ev(`S.pni.find(p=>p.net==='${c}').ready=S.day`);
  assert.deepEqual([cash - ev('S.cash'), hand.sh, ev(`pniMo(S.pni.find(p=>p.net==='${c}'),0)`)], [cost, undefined, ev(`pniMo({net:'${c}',tier:0},0)`)]);
  // Saved and loaded: the shares stay; a bad one is repaired (over 1 is all of it, nonsense is none).
  const save = J(ev, 'packSave(S)');
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(save))}));compute()`);
  assert.deepEqual(J(ev, `[S.pni.find(p=>p.net==='${a}').sh,S.pni.find(p=>p.net==='${b}').sh]`), [0.5, 1]);
  for (const p of save.pni) if (p.net === a) p.sh = 7; else if (p.net === b) p.sh = 'x';
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(save))}));compute()`);
  assert.deepEqual(J(ev, `[S.pni.find(p=>p.net==='${a}').sh,'sh' in S.pni.find(p=>p.net==='${b}')]`), [1, false]);
  assert.deepEqual(errors, []);
});

test('a request shows in the Deals tab, Transit Authority and the network\'s panel on a phone, and the agent can read and answer it; a classic game has none', t => {
  const { ev, dom, errors } = game(t, { agent: true });
  const [id] = under(ev), name = ev(`esc(NET['${id}'].name)`);
  ev("S.ppol='selective';S.tx.bar=2"); feed(ev); decide(ev, id);
  dom.window.innerWidth = 360;
  ev('renderAll()');
  const what = ev("tr('net_asks.wants_peer',{ix:esc(ixName('fra')),city:esc(CITY.fra.name)})"), has = h => h.includes(name) && h.includes(what) && h.includes('data-act="txAsk"');
  assert.ok(has(ev('dealsTab()')), 'the Deals tab: who, what and where, with the answers');
  assert.ok(ev('dealsBadge().c') >= 1, 'and its count');
  ev('ACT.taOpen({})');
  assert.ok(has(ev("$('modalCard').innerHTML")), 'Transit Authority');
  ev(`closeModal();ACT.netFocus({id:'${id}'})`);
  assert.ok(ev('netsTab()').includes(what) && ev('netsTab()').includes('data-act="txAsk"'), "the network's panel");
  assert.ok(JSON.stringify(JSON.parse(ev("JSON.stringify(TUBES.call('panel',{left:'deals'}))"))).includes(ev(`NET['${id}'].name`)), 'the agent reads it');
  const r = JSON.parse(ev(`JSON.stringify(TUBES.call('network',{network:'${id}'}))`)), req = (r.result || r).you.market.request;
  assert.deepEqual([req.id, req.kind], [ev('S.tx.ask[0].id'), 'peer'], "in the network's read too, with the id to answer");
  ev(`TUBES.call('act',{action:'txAsk',args:{id:'${req.id}',yes:true}})`);
  assert.equal(ev(`ixSessions('fra').has('${id}')`), true, 'and answers it');
  assert.equal(ev('dealsTab()').includes('data-act="txAsk"'), false);
  // A classic game: no requests, whatever a save claims.
  ev(`S.tx.ask=[{id:'x',net:'${id}',k:'peer',city:'fra',exp:S.day+9,g:1,r:0}];S.rules.mods=[];compute()`);
  assert.equal(ev('dealsTab()').includes('data-act="txAsk"') || ev('netsTab()').includes('data-act="txAsk"') || ev('dealsBadge().c') > 0, false);
  assert.deepEqual(errors, []);
});
})();
