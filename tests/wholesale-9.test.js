// Wholesale milestone 2 (openspec/changes/v2-transit-market-moves, tasks 9.x): charge for peering, your own exchange as
// the door, transit policy, Tier 1 held, and what only a Tier 1 can do.

// ─── state ─────────────────────────────────────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');
const { lit } = require('../scripts/lib/js-literal');

const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
const reload = (ev, s) => ev(`S=migrate(JSON.parse(${lit(JSON.stringify(s))}))`);
const start = (ev, mods = ['wholesale']) => ev(`beginGame('M2','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)}}});if(UI.pendGame)ACT.pitchSkip();closeModal();` +
  "S.cash=1e9;S.lvl=2;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.pops.fra.rgen=3;ACT.buyTransit({city:'fra',net:'cog',tier:3});compute()");
// A game a few months in: an exchange of its own (in a city without a public one) with members, a PNI, a transit port.
const build = ev => ev("S.day=120;S.myIx.nte={name:'Mine',members:['ets','sgt'],next:S.day+400,fab:0};" +
  "S.pni.push({id:'p1',city:'fra',net:'ctc',tier:1,site:'a'});compute()");
// Every field milestone 2 adds, as a save from milestone 1 lacks them.
const strip = s => {
  for (const k of ['pp', 'ixw', 'dl', 'tw', 't1', 'rg', 'ro', 'tb']) delete s.tx[k];
  for (const m of Object.values(s.myIx)) { delete m.j; delete m.dk; }
  for (const x of s.pni) { delete x.fee; delete x.q; }
  for (const t of s.transit) delete t.tp;
  for (const k of ['club', 't2']) delete s.peerHeld[k];
  return s;
};

test('a save from before milestone 2 loads with defaults that play as before: Keep transit, Ratio None, nothing waiting or held', () => {
  const play = (old) => {
    const { ev, dom, errors } = load();
    try {
      start(ev); build(ev);
      if (old) reload(ev, strip(J(ev, 'packSave(S)')));
      const tx = J(ev, 'S.tx'), mine = J(ev, 'S.myIx.nte');
      const days = [];
      for (let i = 0; i < 60; i++) { ev('dayTick()'); days.push(ev('JSON.stringify([S.cash,R.served,S.biz.length,S.offers.length,Object.keys(S.peers).length])')); }
      assert.deepEqual(errors, []);
      return { tx, mine, days, day: ev('S.day') - 60 };
    } finally { dom.window.close(); }
  };
  const a = play(true), b = play(false);
  assert.deepEqual(a.tx.pp, { r: 0, pni: 'share', pf: 0, mf: 1, ms: 'list', pdb: 0, tr: 'keep', rr: 0 }, 'every setting at milestone 1\'s behaviour');
  for (const k of ['ixw', 'tw']) assert.deepEqual(a.tx[k], {}, k);
  assert.deepEqual(a.tx.dl, []);
  assert.deepEqual(a.tx.t1, { r: 0, m: 0, l: 0 }, 'Tier 1 not held, nothing lost');
  assert.deepEqual([a.tx.rg, a.tx.ro, a.tx.tb], [0, 0, 0], 'no ratio step, no ask, no tender day');
  assert.deepEqual(a.mine.j, { ets: a.day, sgt: a.day }, 'its members joined the day it was first loaded');
  assert.equal(a.mine.dk, undefined);
  assert.deepEqual(a.days, b.days, 'sixty days play exactly as the game that was never saved');
});

test('a Wholesale save from before that has won holds Tier 1 at once; a classic one does not', () => {
  const { ev, errors } = load();
  start(ev);
  const s = strip(J(ev, 'packSave(S)'));
  reload(ev, { ...s, won: true });
  assert.deepEqual(J(ev, 'S.tx.t1'), { r: ev('T1_HOLD'), m: 0, l: 0 });
  reload(ev, { ...s, won: true, tx: { ...s.tx, t1: { r: 3, m: 2, l: 0 } } });
  assert.deepEqual(J(ev, 'S.tx.t1'), { r: 3, m: 2, l: 0 }, 'a save that has the hold keeps its count');
  reload(ev, { ...s, won: true, rules: { mods: [] } });
  assert.equal(ev('S.tx.t1.r'), 0);
  assert.deepEqual(errors, []);
});

test('a damaged save loads repaired: settings, cuts, declines, exchanges, PNIs, ports, holds, settlements and tenders', () => {
  const { ev, errors } = load();
  start(ev); build(ev);
  ev("BIZ_T.tender={l:'Tier 1 tender',opts:[10,40,100,200],rate:350,t1:true}");// 9.27 adds the kind
  ev("S.myIx['fra~me']={name:'Mine',members:['ets','sgt'],next:S.day,fab:0};S.ixp['fra~me']=2");
  const day = ev('S.day'), s = J(ev, 'packSave(S)'), addon = ev('DK_ADDONS[0][0]');
  const tender = { ...J(ev, "S.biz[0]||{id:'b0',type:'dia',city:'fra',bw:1,rate:600,reqs:[]}"), id: 'tq', type: 'tender', name: 'Ministry of Silly Packets', city: 'fra', bw: 10, rate: 350 };
  s.tx.pp = { r: 9, pni: 'gratis', pf: -1, mf: 7, ms: 'dk', pdb: day + 50, tr: 'yolo', rr: 7 };
  s.tx.ixw = { fra: { n: 3, d: day, p: 0.9 }, nowhere: { n: 1, d: day, p: 0.1 }, 'fra~9': { n: 1, d: day, p: 0.1 }, 'fra~me': { n: 1, d: day, p: 0.1 } };
  s.tx.dl = [{ net: 'sgt', k: 'peer', d: day - 2 }, { net: 'sgt', k: 'pni', d: day - 40 }, { net: 'nope', k: 'peer', d: day }, { net: 'ctc', k: 'love', d: day }];
  s.tx.tw = { fra: { w: day + 999, b: -4, f: 20 }, oos: { w: day + 5, b: day + 60, f: 1 }, atlantis: { w: day + 5 } };
  s.tx.t1 = { r: -5, m: 99, l: day + 10 };
  Object.assign(s.tx, { rg: day + 9, ro: -3, tb: day + 5000 });
  s.tx.m = { sgt: { md: -10, sx: -100, rs: 4000, rd: day + 3 }, ctc: { md: 0, sx: 2500.4, sd: day - 9, gu: day + 40, gw: 'rcv' }, lvl: { md: 0, rs: 900 }, vdp: { md: 0, rs: 900 }, ets: { md: 0, sx: 900 } };
  s.myIx['fra~me'].dk = { h: 5, add: [{ n: addon, mo: 99999, d: day }, { n: addon, mo: 500, d: day }, { n: 'Free Lunch', mo: 500, d: day }] };
  s.myIx['fra~me'].j = { ets: -3, sgt: day + 99, gone: 5 };
  s.myIx['oos~me'] = { name: 'Nope', members: [], next: day, fab: 0 }; s.ixp['oos~me'] = 1;
  s.pni[0].fee = -50; s.pni[0].q = 'soon';
  s.pni.push({ ...s.pni[0], id: 'p2', fee: 5000.6, q: day + 31 });
  s.transit[0].tp = 1; s.transit.push({ ...s.transit[0], id: 't2', tp: 1, pref: 'low' }, { ...s.transit[0], id: 't3', tp: 'x', pref: 'low' });
  s.peerHeld = { club: 1, t2: 1, junk: 1, 'sgt:ix': 1, 'sgt:moon': 1 };
  s.ppol = 'mine';
  s.pdesk = { ...s.pdesk, n: 4 }; s.pdeskRep = { w: 0, a: 1, d: 0, ix: [], n: -2, p: 'mine' };
  s.biz.push({ ...tender, id: 'tb' }); s.offers.push(tender);
  reload(ev, s);
  const tx = J(ev, 'S.tx');
  assert.deepEqual(tx.pp, { r: 2, pni: 'share', pf: 0, mf: 2, ms: 'dk', pdb: day, tr: 'keep', rr: 0 }, 'an unknown setting back to its default, levels clamped, a ratio out of range to None');
  assert.deepEqual(tx.ixw, { fra: { n: 3, d: day, p: ev('TX_WAR_MAX') } }, 'a cut only for a public exchange that is there, no deeper than the most');
  assert.deepEqual(tx.dl, [{ net: 'sgt', k: 'peer', d: day - 2 }], 'declines of the last 30 days, of known networks and kinds');
  assert.deepEqual(tx.tw, { fra: { w: day + 365, b: 0, f: 8 } }, 'a wait only where there is a POP, days and failures clamped');
  assert.deepEqual(tx.t1, { r: 0, m: ev('T1_GRACE') + 1, l: 0 }, 'negative days held to 0, a lost day in the future to none');
  assert.deepEqual([tx.rg, tx.ro, tx.tb], [day, 0, day + 365]);
  assert.deepEqual(tx.m.sgt, { md: -10, rs: 4000, rd: day }, 'a negative settlement dropped');
  assert.deepEqual(tx.m.ctc, { md: 0, sx: 2500, sd: day - 9, gu: day + 40, gw: 'rcv' }, "a settlement kept with its 'rcv' grudge");
  assert.equal(tx.m.lvl, undefined, 'a Tier 1 never pays you a settlement');
  assert.equal(tx.m.vdp, undefined, 'nor does a network that charges');
  assert.equal(tx.m.ets, undefined, 'and a small network never asks you for one');
  const mine = J(ev, "S.myIx['fra~me']");
  assert.deepEqual(mine.dk, { h: ev('TX_DKH_MAX'), add: [{ n: addon, mo: 1500, d: day }] }, 'a harmonisation over its cap, known add-ons once each');
  assert.deepEqual(mine.j, { ets: 0, sgt: day }, 'join days only for members, none in the future');
  assert.equal(ev("'fra~me' in S.ixp&&isIx('fra~me')"), true, 'your exchange next to a public one stays with its port');
  assert.equal(ev("'oos~me' in S.myIx||'oos~me' in S.ixp"), false, 'one where the city has no public exchange is dropped with its port');
  assert.deepEqual(J(ev, "S.pni.map(x=>[x.id,x.fee,x.q])"), [['p1', null, null], ['p2', 5001, day + 31]], 'a negative fee and a day that is no day dropped');
  assert.deepEqual(J(ev, "S.transit.map(t=>[t.id,t.tp])"), [[J(ev, 'S.transit[0].id'), null], ['t2', 1], ['t3', null]], "the policy's mark only on a backup port");
  assert.deepEqual(J(ev, 'S.peerHeld'), { club: 1, t2: 1, 'sgt:ix': 1 });
  assert.equal(ev('S.ppol'), 'mine');
  assert.deepEqual(J(ev, '[S.pdesk.n,S.pdeskRep.n,S.pdeskRep.p]'), [4, null, 'mine'], "the desk's count of declined asks, none below 0");
  assert.equal(ev("S.offers.some(o=>o.type==='tender')"), false, 'no tender offer while Tier 1 is not held');
  assert.equal(ev("S.biz.some(b=>b.type==='tender')"), true, 'a tender customer stays (the cure decides)');
  // Held, the offer stays; in a classic save neither does, and Only on my exchange is Selective.
  reload(ev, { ...s, tx: { ...s.tx, t1: { r: 30, m: 0, l: 0 } } });
  assert.equal(ev("S.offers.some(o=>o.type==='tender')"), true, 'a tender offer while Tier 1 is held');
  reload(ev, { ...s, rules: { mods: [] } });
  assert.equal(ev('S.ppol'), 'selective');
  assert.deepEqual(J(ev, '[S.pdesk.n,S.pdeskRep.p]'), [null, 'open']);
  assert.equal(ev("S.offers.some(o=>o.type==='tender')||S.biz.some(b=>b.type==='tender')"), false, 'no tender in a classic save');
  assert.equal(ev("'fra~me' in S.myIx||'fra~me' in S.ixp||isIx('fra~me')"), false, 'nor an exchange next to a public one');
  assert.equal(ev("S.pni.some(x=>'fee' in x||'q' in x)||S.transit.some(t=>'tp' in t)||Object.values(S.myIx).some(m=>m.j||m.dk)"), false);
  assert.equal(ev("bizKindOn('tender')"), false, 'the kind is only for Wholesale games');
  delete s.myIx['fra~me']; delete s.myIx['oos~me'];
  reload(ev, s);
  assert.equal(ev("bizKindOn('tender')"), true);
  assert.equal(ev("'fra~me' in S.ixp"), false, 'a port on an exchange of yours that did not load goes with it');
  assert.deepEqual(errors, []);
});

test("a classic game's seeded year is the same whether or not its save went through milestone 2's repairs", () => {
  const play = old => {
    const { ev, dom, errors } = load();
    try {
      // Events, failures and offers on: the year draws from the seeded random stream throughout.
      ev("beginGame('C','fra',{mode:'normal',preset:'oncall'});if(UI.pendGame)ACT.pitchSkip();closeModal();S.cash=5e6;ACT.buyTransit({city:'fra',net:'cog',tier:2});compute()");
      if (old) reload(ev, strip(J(ev, 'packSave(S)')));
      const fp = [];
      for (let i = 0; i < 365; i++) {
        ev('for(const o of S.offers.slice())ACT.accept({id:o.id});dayTick()');
        if (i % 7 === 0) fp.push(ev('JSON.stringify([S.day,Math.round(S.cash),S.biz.map(b=>b.name+b.bw),S.offers.map(o=>o.name),S.log[0].t])'));
      }
      assert.deepEqual(errors, []);
      return { fp, tx: J(ev, 'S.tx'), fresh: J(ev, 'txNew()') };
    } finally { dom.window.close(); }
  };
  const a = play(false), b = play(true);
  assert.deepEqual(a.fp, b.fp);
  assert.ok(new Set(a.fp.map(f => JSON.stringify(JSON.parse(f).slice(1)))).size > 10, 'and a year in which things happen');
  assert.deepEqual(a.tx, a.fresh, 'a classic year writes none of the market\'s state');
});
})();

// ─── 9.3, 9.7–9.10: the policy card, Only on my exchange and paid peering ──────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
// A Wholesale game in Frankfurt at customer level 4, with home users, transit from one seller and a port on DE-KICKS.
const WHOLE = "beginGame('PP','fra',{mode:'normal',preset:'oncall',rules:{mods:['wholesale']}});if(UI.pendGame)ACT.pitchSkip();closeModal();" +
  "S.cash=1e9;S.lvl=4;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.pops.fra.rgen=3;ACT.launchBB({city:'fra'});" +
  "ACT.buyTransit({city:'fra',net:'cog',tier:3});ACT.buyIx({city:'fra',tier:2,signed:true});compute();S.offers=[]";
const game = (t, o) => { const h = load(o); t.after(() => h.dom.window.close()); h.ev(WHOLE); return h; };
// One network's month with g Gbps between you (the routing would put the real number back).
const decide = (ev, id, g) => ev(`R.demTo['${id}']=${g};txDecide(NET['${id}'],S.day)`);
// A lit PNI in Frankfurt, ordered by hand.
const pni = (ev, id) => ev(`S.pni.push({id:'p_${id}',city:'fra',net:'${id}',tier:1,site:'a',ready:0})`);
const P = (ev, id) => J(ev, `S.pni.find(p=>p.net==='${id}')`);
// bgs: a Tier 2 that buys transit and asks for PNIs (selective, 0.5% of the traffic); pst: a small eyeball network
// that does too; lvl: a Tier 1; rtc: a big selective Tier 2 that buys from nobody.

test('Only on my exchange ends exactly the public sessions of the networks in its reach; members keep theirs on your exchange; leaving it brings them back', t => {
  const { ev, errors } = game(t);
  // Every DE-KICKS member peers with you, and two of them are members of your own exchange in Nantes too.
  ev("for(const id of ixMembers('fra'))S.peers[id+'@fra']=true;S.myIx.nte={name:'Mine',members:['bgs','pst'],next:1e9,fab:0};S.ixp.nte=0");
  const open = J(ev, "[...ixSessions('fra')]"), mine = J(ev, "[...ixSessions('nte')]");
  assert.ok(open.length > 10 && mine.length === 2);
  const net = id => J(ev, `(n=>({up:(n.up||[]).length,share:n.share,type:n.type}))(NET['${id}'])`);
  const bar = ev('TX_BAR[S.tx.bar=1]');
  const reach = [n => n.up > 0 && n.share < bar, n => n.type === 'eye' || n.type === 'cdn', () => true];
  ev("tierLabel=()=>'Tier 2';TXRK=null");// you outrank the eyeball and content networks
  for (let r = 0; r < 3; r++) {
    ev(`S.ppol='mine';S.tx.pp.r=${r}`);
    const now = J(ev, "[...ixSessions('fra')]");
    assert.deepEqual(open.filter(id => !now.includes(id)), open.filter(id => reach[r](net(id))), `reach ${r}: exactly the networks within it`);
    assert.ok(now.every(id => open.includes(id)));
    assert.deepEqual(J(ev, "[...ixSessions('nte')]"), mine, `reach ${r}: your members peer with you on your exchange`);
  }
  ev("S.ppol='open'");
  assert.deepEqual(J(ev, "[...ixSessions('fra')]"), open, 'back to Open: every session is back');
  assert.deepEqual(errors, []);
});

test("each PNI setting's terms when a network asks: free, shared, paid, and join my exchange with and without one to join", t => {
  const { ev, errors } = game(t);
  // bgs peers with you at DE-KICKS and its traffic outgrew the exchange: it asks for a PNI. You answer yes.
  const ask = (k, g = 800) => {
    ev(`S.pni=[];S.tx.ask=[];S.tx.m={};S.tx.dl=[];S.tx.pp.pni='${k}';S.peers['bgs@fra']=true;S.day++`);
    decide(ev, 'bgs', g);
    const a = J(ev, "S.tx.ask.find(a=>a.net==='bgs')||null");
    if (!a) return null;
    const q = J(ev, 'txAskPni(S.tx.ask[0])'), cash = ev('S.cash');
    ev(`ACT.txAsk({id:'${a.id}',yes:true});S.pni[0].ready=S.day;compute()`);
    const p = P(ev, 'bgs');
    return { paid: cash - ev('S.cash'), cost: q.cost, sh: p.sh, fee: p.fee, mo: ev('pniMo(S.pni[0],0)'), full: ev(`pniMo({net:'bgs',tier:${p.tier}},0)`), pf: ev('R.rev.pf') };
  };
  const free = ask('free');
  assert.deepEqual([free.paid, free.sh, free.fee, free.mo], [free.cost, undefined, undefined, free.full], 'free: you pay all of it');
  const sh = ask('share');
  assert.deepEqual([sh.paid, sh.sh, sh.mo], [sh.cost / 2, 0.5, sh.full / 2], 'cost shared: half each (you do not outrank it)');
  ev('S.tx.pp.pf=1');
  const paid = ask('paid');
  assert.deepEqual([paid.paid, paid.sh, paid.fee, paid.mo, paid.pf], [0, 1, ev('TX_PNIF[1]'), 0, ev('TX_PNIF[1]')], 'paid: it pays all of it and the fee, your revenue shows it');
  const ix = ask('ix');
  assert.deepEqual([ix.sh, ix.fee], [0.5, undefined], 'join my exchange without one it could join: cost shared');
  ev("S.myIx.nte={name:'Mine',members:[],next:1e9,fab:0};S.ixp.nte=0");
  assert.equal(ask('ix'), null, 'with one: no PNI');
  assert.deepEqual(J(ev, 'S.tx.dl.map(e=>[e.net,e.k])'), [['bgs', 'pni']], 'the policy declined it');
  assert.deepEqual(errors, []);
});

test('Tier 1s and networks that charge never pay; a small network does not pay a fee worth more than its traffic, and the transit bill does not fall', t => {
  const { ev, errors } = game(t);
  ev("S.tx.pp.pni='paid';S.tx.pp.pf=0");
  assert.equal(ev("txPpG(NET.lvl,txLedger(NET.lvl))"), null, 'a Tier 1 never weighs a paid PNI');
  assert.equal(ev("txPniT(NET.vdp)"), 'share', 'a network that charges for peering itself is never asked to pay');
  pni(ev, 'vdp'); ev("txPpMonth(NET.vdp,txLedger(NET.vdp),S.day)");
  assert.deepEqual([P(ev, 'vdp').fee, ev("'q' in S.pni[0]")], [undefined, false], 'and its PNI stays as it was');
  // pst asks to peer at DE-KICKS, wins nothing from a $2,000 PNI with 20 Gbps between you: it asks for none, and gives no notice.
  ev("S.ppol='selective';S.tx.bar=2;S.tx.pp.pdb=1");// listed: it goes straight to its choice
  decide(ev, 'pst', 20);
  assert.ok(ev("txPpG(NET.pst,txLedger(NET.pst)).g") < 0);
  assert.deepEqual([J(ev, "S.tx.ask.filter(a=>a.net==='pst').length"), ev("!!txNotice('pst')")], [0, false]);
  // With a PNI: it stops using it a month later, its traffic leaves over transit, and you still pay the port.
  ev("S.pni=[]"); pni(ev, 'pst'); ev('compute()');
  const before = J(ev, '[R.cost.transit,R.cost.pni]');
  decide(ev, 'pst', 20);
  const q = P(ev, 'pst').q;
  assert.equal(q, ev('S.day+TX_NOTICE'));
  ev(`S.day=${q};compute()`);
  assert.equal(ev("R.usePni.p_pst||0"), 0, 'unused');
  assert.ok(ev('R.cost.transit') >= before[0], 'the transit bill the same or higher');
  assert.equal(ev('R.cost.pni'), before[1], 'its port still billed');
  assert.deepEqual(errors, []);
});

test('re-pricing: a network that finds the fee worth it pays, a small one stops using its PNI, and a lower price takes the notice back', t => {
  const { ev, errors } = game(t);
  pni(ev, 'bgs'); pni(ev, 'pst');
  ev("ACT.txPol({k:'pni',v:'paid',ok:1})");
  assert.deepEqual([P(ev, 'bgs').fee, P(ev, 'pst').fee], [undefined, undefined], 'nothing changes before their next decision');
  decide(ev, 'bgs', 800); decide(ev, 'pst', 20);
  assert.deepEqual([P(ev, 'bgs').fee, P(ev, 'bgs').sh], [ev('TX_PNIF[0]'), 1], 'it pays the fee and all of the PNI');
  assert.equal(P(ev, 'pst').q, ev('S.day+TX_NOTICE'), 'a month to go');
  assert.ok(ev("pniListHtml('fra')").includes(ev("tr('paid_peering.stops_on',{net:esc(NET.pst.name),date:dateStr(S.pni[1].q)})")), 'its row says so');
  // A higher level: bgs is asked again at its next decision; back to cost shared, the fee ends at once and pst comes
  // back at its next decision, before its notice ran out.
  ev("ACT.txPol({k:'pf',v:2,ok:1})");
  assert.equal(P(ev, 'bgs').fee, ev('TX_PNIF[0]'));
  ev("ACT.txPol({k:'pni',v:'share',ok:1})");
  assert.equal(P(ev, 'bgs').fee, undefined, 'no fee once you no longer charge');
  ev('S.day+=TX_SLOT'); decide(ev, 'pst', 20);
  assert.equal('q' in P(ev, 'pst'), false, 'the notice is withdrawn');
  ev('S.day+=5;compute()');
  assert.ok(ev('txPniUse(S.pni[1])'), 'and it carries traffic');
  assert.deepEqual(errors, []);
});

test('a Tier 1 asked to pay gives notice and goes dark; a big network pushed off with nowhere to go gives notice; a small one never does', t => {
  const { ev, errors } = game(t);
  pni(ev, 'lvl');
  ev("S.tx.pp.pni='paid'");
  decide(ev, 'lvl', 40);
  const e = J(ev, 'S.tx.m.lvl');
  assert.deepEqual([e.gw, e.ga], ['fee', ev('S.day+TX_NOTICE')], 'notice over the fee');
  assert.equal(ev("txDark('lvl')"), false, 'it still peers while the notice runs');
  ev(`S.day=${e.ga};compute()`);
  assert.deepEqual([ev("txDark('lvl')"), ev('R.usePni.p_lvl||0'), ev('pniMo(S.pni[0],0)')], [true, 0, 0], 'dark, carrying nothing, unbilled');
  // Only on my exchange for everyone: rtc (big) has traffic enough to peer at DE-KICKS but not for a PNI, and you run
  // no exchange; pst (small) neither.
  ev("S.tx.pp.pni='share';S.ppol='mine';S.tx.pp.r=2;S.peers['rtc@fra']=true;S.peers['pst@fra']=true");
  decide(ev, 'rtc', 30); decide(ev, 'pst', 10);
  assert.equal(J(ev, 'S.tx.m.rtc').gw, 'push');
  assert.equal(ev("!!txNotice('pst')||!!txGrudge('pst')"), false, 'a small network goes around instead');
  // Narrowing the reach before the notice runs out: it peers there again and withdraws.
  ev("S.tx.pp.r=0;S.day+=TX_SLOT"); decide(ev, 'rtc', 30);
  assert.equal(ev("!!txNotice('rtc')"), false);
  assert.ok(ev("ixSessions('fra').has('rtc')"));
  assert.deepEqual(errors, []);
});

test('unlisted, the policy declines a refused request the same day; listed, the network asks for nothing refused and chooses at once; cancelling stops the fee', t => {
  const { ev, errors } = game(t);
  // Two small networks your price would win (your cheapest rule), refused under Selective at its highest bar.
  const [a, b] = J(ev, "(S.tx.cut=TX_CUT.length-1,ixMembers('fra').map(id=>NET[id]).filter(n=>txKind(n)&&n.share<TX_BAR[2]&&txLedger(n).g.tx>0.45&&!n.minPni).map(n=>n.id))");
  assert.ok(a && b);
  ev("S.ppol='selective';S.tx.bar=2;S.pdesk=pdeskNew(Math.floor(S.day/7))");
  decide(ev, a, 5000);
  assert.deepEqual(J(ev, `[S.tx.ask.length,S.offers.length,txMd('${a}'),S.tx.m['${a}'].na,S.pdesk.n,S.tx.dl]`),
    [0, 0, ev('TX_MOOD.auto'), ev('S.day+TX_NO_ASK'), 1, [{ net: a, k: 'peer', d: ev('S.day') }]], 'declined, a little sore, quiet, counted and listed');
  assert.ok(ev('pdeskLine({...S.pdesk,p:ppol()})').includes(ev("trn('peering_desk.n_own_asks_declined',1)")), "in the desk's weekly line");
  ev('S.day+=TX_SLOT'); decide(ev, a, 5000);
  assert.equal(ev(`S.offers.some(o=>o.net==='${a}')`), true, 'a month later it comes to buy');
  ev('ACT.txPdb({on:1})');
  decide(ev, b, 5000);
  assert.deepEqual(J(ev, `[S.offers.some(o=>o.net==='${b}'),txMd('${b}'),S.tx.dl.length]`), [true, 0, 1], 'listed: it comes to buy at once, nothing declined');
  assert.equal(ev('R.cost.pdb'), ev('TX_PDB'));
  ev('ACT.txPdb({on:0})');
  assert.deepEqual([ev('S.tx.pp.pdb'), ev('R.cost.pdb')], [0, 0], 'cancelled: no fee');
  assert.deepEqual(errors, []);
});

test('letting a network in overrides every setting until taken back', t => {
  const { ev, errors } = game(t);
  ev("S.peers['bgs@fra']=true;S.myIx.nte={name:'Mine',members:[],next:1e9,fab:0};S.ixp.nte=0");
  pni(ev, 'bgs');
  ev("S.ppol='mine';S.tx.pp.r=2;S.tx.pp.pni='paid';S.tx.pp.pf=2;compute()");
  decide(ev, 'bgs', 30);
  assert.ok(P(ev, 'bgs').q > ev('S.day') && !ev("ixSessions('fra').has('bgs')"), 'refused at DE-KICKS, its PNI on notice');
  ev("ACT.txLetIn({net:'bgs'})");
  assert.deepEqual([ev("ixSessions('fra').has('bgs')"), 'q' in P(ev, 'bgs'), ev('txLetCan(NET.bgs)')], [true, false, false], 'it peers, its PNI stays');
  ev("S.ppol='closed';S.day+=TX_SLOT"); decide(ev, 'bgs', 30);
  assert.deepEqual([ev("ixSessions('fra').has('bgs')"), 'q' in P(ev, 'bgs'), P(ev, 'bgs').fee], [true, false, undefined], 'under any setting');
  ev("ACT.txExcept({net:'bgs',clear:1})");
  assert.equal(ev("ixSessions('fra').has('bgs')"), false, 'taken back: the policy again');
  assert.deepEqual(errors, []);
});

test('the preview of turning to paid names the PNI income, who would stop or give notice and the transit cost of a Tier 1 going dark; changes that end nothing apply at once', t => {
  const { ev, errors } = game(t);
  pni(ev, 'bgs'); pni(ev, 'pst'); pni(ev, 'lvl');
  ev("compute();R.demTo.bgs=800;R.demTo.pst=20;R.demTo.lvl=40");
  ev("ACT.txPol({k:'pni',v:'paid'})");
  assert.equal(ev('S.tx.pp.pni'), 'share', 'nothing changes before you confirm');
  const m = ev("$('modalCard').innerHTML"), v = J(ev, "txPolPrev({k:'pni',v:'paid'})"), kv = Object.fromEntries(v.kv);
  const L = k => ev(`tr('paid_peering.${k}')`);
  assert.deepEqual([kv[L('pnis_repriced')], kv[L('would_pay')], kv[L('would_stop')]], [3, 1, 1]);
  assert.ok(kv[L('notice_from')].includes(ev('esc(NET.lvl.name)')) && L('dark_transit') in kv, 'the Tier 1 by name, and its transit cost dark');
  assert.ok(kv[L('pni_income')].endsWith(ev("tr('common.price_mo',{price:fmt$(TX_PNIF[0])})")), 'the income it expects');
  assert.ok(m.includes(ev('esc(NET.lvl.name)')) && m.includes('&quot;ok&quot;:1'), 'the window asks for a yes');
  ev('closeModal()');
  // Only on my exchange with an exchange of yours: the networks it sends there.
  ev("S.myIx.nte={name:'Mine',members:[],next:1e9,fab:0};S.ixp.nte=0;for(const id of ixMembers('fra'))S.peers[id+'@fra']=true");
  const w = Object.fromEntries(J(ev, "txPolPrev({p:'mine',bar:S.tx.bar})").kv);
  assert.ok(w[L('sent')] > 0, 'sent to your exchange');
  // Settings that end nothing: at once, no window.
  ev("ACT.txPol({k:'mf',v:2});ACT.txPol({k:'ms',v:'dk'});ACT.txPdb({on:1})");
  assert.deepEqual(J(ev, '[S.tx.pp.mf,S.tx.pp.ms,S.tx.pp.pdb>0,$("modal").hidden]'), [2, 'dk', true, true]);
  assert.deepEqual(errors, []);
});

test('the card, the PNI row, the network panel and Transit Authority show the settings, fees and declines on a phone; a classic card is unchanged', t => {
  const { ev, dom, errors } = game(t, { agent: true });
  dom.window.innerWidth = 360;
  ev("UI.fold={ppol:true};UI.left='nets';renderAll()");
  const card = ev('netsTab()');
  assert.equal((card.match(/data-act="ppFold"/g) || []).length, 4, 'four rows, each its own fold');
  assert.ok(!card.includes('data-act="txPol"'), 'folded');
  ev("ACT.ppFold({k:'pni'})");
  assert.ok(ev('netsTab()').includes('data-act="txPol"'), 'one row open');
  // A paying PNI and a declined network.
  pni(ev, 'bgs'); ev("S.tx.pp.pni='paid';S.pni[0].fee=TX_PNIF[0];S.pni[0].sh=1;S.tx.dl=[{net:'pst',k:'peer',d:S.day}];S.ppol='selective';S.tx.bar=2;compute()");
  const fee = ev("tr('paid_peering.pays_fee',{net:esc(NET.bgs.name),price:tr('common.price_mo',{price:fmt$(TX_PNIF[0])})})");
  assert.ok(ev("pniListHtml('fra')").includes(fee), 'the PNI row');
  ev("ACT.netFocus({id:'bgs'})");
  assert.ok(ev('netsTab()').includes(fee), "the network's panel");
  ev('ACT.taOpen({})');
  const ta = ev("$('modalCard').innerHTML");
  assert.ok(ta.includes(fee) && ta.includes('data-act="txLetIn"') && ta.includes(ev('esc(NET.pst.name)')), 'Transit Authority: fees and the declined list with Let in');
  ev('closeModal()');
  const st = J(ev, "TUBES.call('status',{})");
  assert.equal((st.result || st).monthly.revenueBy.pf, ev('TX_PNIF[0]'), 'the agent sees the fee as revenue');
  // A classic game: three choices, no rows, and no Only on my exchange.
  ev("beginGame('C','fra',{mode:'normal',preset:'oncall'});if(UI.pendGame)ACT.pitchSkip();closeModal();ACT.peerPol({p:'mine'})");
  const c = ev('ppolPick()');
  assert.deepEqual([(c.match(/data-act="peerPol"/g) || []).length, c.includes('pprow'), ev('S.ppol')], [3, false, 'open']);
  assert.deepEqual(errors, []);
});
})();
