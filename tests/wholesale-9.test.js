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
  assert.equal(ev("S.offers.some(o=>o.type==='tender')"), false, 'no tender offer while Tier 1 is not held');
  assert.equal(ev("S.biz.some(b=>b.type==='tender')"), true, 'a tender customer stays (the cure decides)');
  // Held, the offer stays; in a classic save neither does, and Only on my exchange is Selective.
  reload(ev, { ...s, tx: { ...s.tx, t1: { r: 30, m: 0, l: 0 } } });
  assert.equal(ev("S.offers.some(o=>o.type==='tender')"), true, 'a tender offer while Tier 1 is held');
  reload(ev, { ...s, rules: { mods: [] } });
  assert.equal(ev('S.ppol'), 'selective');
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
