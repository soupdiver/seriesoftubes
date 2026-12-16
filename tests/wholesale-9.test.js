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
  ev("S.myIx['fra~me']={name:'Mine',members:['ets','sgt'],next:S.day,fab:0};S.ixp['fra~me']=2");
  const day = ev('S.day'), s = J(ev, 'packSave(S)'), addon = ev('DK_ADDONS[0][0]');
  const tender = { ...J(ev, "S.biz[0]||{id:'b0',type:'dia',city:'fra',bw:1,rate:600,reqs:[]}"), id: 'tq', type: 'tender', name: 'Ministry of Silly Packets', city: 'fra', bw: 10, rate: 350 };
  s.tx.pp = { r: 9, pni: 'gratis', pf: -1, mf: 7, ms: 'dk', pdb: day + 50, tr: 'yolo', rr: 7 };
  s.tx.ixw = { fra: { n: 3, d: day, p: 0.9 }, nowhere: { n: 1, d: day, p: 0.1 }, 'fra~9': { n: 1, d: day, p: 0.1 }, 'fra~me': { n: 1, d: day, p: 0.1 } };
  s.tx.dl = [{ net: 'sgt', k: 'peer', d: day - 2 }, { net: 'sgt', k: 'pni', d: day - 40 }, { net: 'nope', k: 'peer', d: day }, { net: 'ctc', k: 'love', d: day }];
  s.tx.tw = { fra: { w: day + 999, b: -4, f: 20, u: 40, g: -3 }, oos: { w: day + 5, b: day + 60, f: 1 }, atlantis: { w: day + 5 } };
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
  assert.deepEqual(tx.tw, { fra: { w: day + 365, b: 0, f: 8, u: 9 } }, 'a wait only where there is a POP, days, failures and days under the bar clamped, no negative peak');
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

// ─── the transit policy, Tier 1 held, Tier 1 tenders (9.17, 9.18, 9.27) ─────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');
const { lit } = require('../scripts/lib/js-literal');

const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
const df = (id, a, b, tr = id) => `S.links.push({id:'${id}',a:'${a}',b:'${b}',kind:'df',own:true,sys:'roadm',ch:Array(8).fill('zr4'),km:kmBetween('${a}','${b}'),sub:false,cable:null,mo:0,trench:'${tr}',cut:0,day:0,ready:0});`;
/* A Wholesale network: Frankfurt (home, 300 Gbps of users), Amsterdam, Paris and London on links in trenches of their
   own, Madrid on two links in one trench, Brussels on one link; at Frankfurt a PNI (port tier pt) with every Tier 1 and
   with every network their cones miss, and a 100G transit port in every city. The market's own moves (asks, disputes)
   are held still, so a test sees only what it sets up: the day's market step runs only the tenders. */
const net = (ev, pt = 2, mods = "['wholesale']") => {
  ev(`beginGame('T1','fra',{mode:'normal',preset:'oncall',rules:{mods:${mods}}});if(UI.pendGame)ACT.pitchSkip();closeModal();` +
    "S.cash=1e9;S.lvl=6;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;delete S.done.t1;ACT.launchBB({city:'fra'});S.pops.fra.bb.d=300;" +
    "for(const c of ['ams','par','lon','mad','bru'])ACT.buildPop({city:c});for(const c in S.pops){S.pops[c].rgen=3;S.pops[c].routers=4;}");
  ev(df('l1', 'fra', 'ams') + df('l2', 'fra', 'par') + df('l3', 'ams', 'par') + df('l4', 'par', 'lon') + df('l5', 'ams', 'lon') + df('l6', 'mad', 'par', 'tx') + df('l7', 'mad', 'lon', 'tx') + df('l8', 'bru', 'ams'));
  ev(`for(const n of t1Need())S.pni.push({id:'p'+n.id,net:n.id,city:'fra',tier:${pt},site:'a'});compute();` +
    `for(const n of NETS)if(!R.reachable[n.id]&&!n.fed)S.pni.push({id:'i'+n.id,net:n.id,city:'fra',tier:${pt},site:'a'});` +
    "for(const c in S.pops)ACT.buyTransit({city:c,net:'cog',tier:1});txDay=d=>t1bDay(d);S.log=[];compute()");
};
const hire = ev => ev("ACT.opsHire({id:'kevin'});closeModal();S.ops.floor=0;for(const k in S.ops.on)S.ops.on[k]=false;S.ops.on.transit=true");
// Each city's transit: n normal, b backup set by the policy, h backup set by hand, - none.
const ports = ev => J(ev, "Object.fromEntries(Object.keys(S.pops).map(c=>{const ts=S.transit.filter(t=>t.city===c);return [c,!ts.length?'-':ts.every(t=>t.pref==='low')?(ts.some(t=>t.tp)?'b':'h'):'n'];}))");
const days = (ev, n) => ev(`for(let i=0;i<${n};i++)dayTick()`);

test('Go transit-free steps at most two cities a week, each through backup first, never a city on one link or one trench', () => {
  const { ev, errors } = load();
  net(ev); hire(ev);
  ev("S.tx.pp.tr='free'");
  const seen = { fra: 'n', ams: 'n', par: 'n', lon: 'n', mad: 'n', bru: 'n' }, order = {};
  for (let w = 0; w < 6; w++) {
    days(ev, 7);
    const p = ports(ev), moved = Object.keys(p).filter(c => p[c] !== seen[c]);
    assert.ok(moved.length <= 2, `week ${w + 1}: ${moved.join(', ')}`);
    for (const c of moved) (order[c] = order[c] || []).push(p[c]);
    Object.assign(seen, p);
  }
  for (const c of ['ams', 'fra', 'lon', 'par']) assert.deepEqual(order[c], ['b', '-'], `${c}: backup, then cancelled`);
  assert.equal(seen.mad, 'n', 'two links in one trench: Madrid keeps its transit');
  assert.equal(seen.bru, 'n', 'one link: Brussels keeps its transit');
  assert.match(ev("tpCityLine('bru')"), /second link/);
  assert.ok(ev('S.ops.log.some(e=>e.r.some(x=>x[0]==="tpb"))&&S.ops.log.some(e=>e.r.some(x=>x[0]==="tpc"))'), 'each step a line in the shift log');
  assert.ok(ev('R.served/R.demand') > 0.97);
  assert.deepEqual(errors, []);
});

test('the watch puts a step back and waits, twice as long the second time; a city under 90% gets transit back within budget', () => {
  const { ev, errors } = load();
  net(ev); hire(ev);
  ev("S.tx.pp.tr='free';window.__sf={};const sf0=sfOf;sfOf=(r,c)=>__sf[c]??sf0(r,c)");
  const at = (d, sf = {}) => ev(`S.day=${d};__sf=${JSON.stringify(sf)};window.__X=opsShift();tpDay(__X)`);
  at(7);
  assert.equal(ports(ev).ams, 'b', 'Amsterdam steps to backup');
  at(8, { par: 0.95 });
  assert.equal(ports(ev).ams, 'b', 'one day under 97% next door is an incident, not the step');
  at(9, { par: 0.95 });
  assert.equal(ports(ev).ams, 'n', 'two days in a row put it back');
  assert.deepEqual(J(ev, 'S.tx.tw.ams'), { w: 0, b: 9 + 60, f: 1, u: 0 }, 'and it waits 60 days');
  ev('S.tx.tw.ams.b=0');at(14);at(15, { par: 0.9 });at(16, { par: 0.9 });
  assert.equal(J(ev, 'S.tx.tw.ams.b') - 16, 120, 'the second failure waits twice as long');
  // London lost its transit under Go transit-free; it falls under 90% for three days.
  ev("S.transit=S.transit.filter(t=>t.city!=='lon');S.tx.tw.lon={w:0,b:0,f:0,g:80}");
  ev('S.ops.floor=S.cash+1');at(30, { lon: 0.8 });at(31, { lon: 0.8 });at(32, { lon: 0.8 });
  assert.equal(ports(ev).lon, '-', 'the cash floor stops the buy-back');
  assert.match(ev("opsLine({d:32,i:'kevin',r:[...__X.r].map(([k,x])=>[k,x.n,x.w])})"), /London/, 'and the shift log names the city');
  ev('S.ops.floor=0');at(33, { lon: 0.8 });
  assert.equal(ports(ev).lon, 'n', 'over the floor it buys transit back');
  assert.equal(J(ev, "S.transit.find(t=>t.city==='lon').tier"), 1, 'sized to the peak it carried (80 Gbps: 100G)');
  assert.equal(J(ev, 'S.tx.tw.lon.f'), 1);
  // A held Tier 1 rides out a cut next door while its grace lasts.
  ev("S.transit=S.transit.filter(t=>t.city!=='lon');S.tx.tw.lon={w:0,b:0,f:0,g:80};S.tx.t1={r:30,m:3,l:0};S.inc.push({id:'cut1',type:'cut',ref:'l4',until:200})");
  for (let d = 40; d < 46; d++) at(d, { lon: 0.8 });
  assert.equal(ports(ev).lon, '-', 'no transit while the cut is repaired');
  assert.deepEqual(errors, []);
});

test('nothing moves without an intern; Keep restores what the policy moved and leaves a port set to backup by hand', () => {
  const { ev, errors } = load();
  net(ev);
  ev("S.tx.pp.tr='free'");days(ev, 15);
  assert.deepEqual(Object.values(ports(ev)), Array(6).fill('n'), 'no intern, no step');
  hire(ev);
  ev(`ACT.setPref({kind:'t',id:S.transit.find(t=>t.city==='fra').id,v:'low'});S.tx.pp.tr='backup';S.day=20`);days(ev, 2);
  assert.deepEqual(ports(ev), { fra: 'h', ams: 'b', par: 'n', lon: 'b', mad: 'n', bru: 'n' }, 'Amsterdam and London step; Frankfurt was backup already');
  assert.match(ev("tpPrev('keep')"), /2 transit ports/);
  ev("tpSet('keep')");
  assert.deepEqual(ports(ev), { fra: 'h', ams: 'n', par: 'n', lon: 'n', mad: 'n', bru: 'n' });
  assert.deepEqual(errors, []);
});

test('Tier 1 is held for a month at 97%: the reckless click does not win, the careful plan wins on the thirtieth day', () => {
  const reckless = load();
  net(reckless.ev, 0);
  reckless.ev('S.transit=[];compute()');
  days(reckless.ev, 31);
  assert.equal(reckless.ev('!!S.won||isTier1()'), false, 'every transit port cancelled at once, the PNIs too small');
  assert.ok(reckless.ev('t1Sf()') < 0.8);
  assert.match(reckless.ev('t1Why()'), /your network serves \d+(\.\d)?%; Tier 1 asks 97%/);
  const { ev, errors } = load();
  net(ev);
  ev("for(const t of S.transit)t.pref='low';compute()");
  assert.ok(ev('txTShare()') <= 0.02, 'backup ports carry next to nothing');
  days(ev, 18);
  assert.match(ev('t1Why()'), /held 18 of 30 days: Tier 1 in 12 days/);
  days(ev, 11);
  assert.equal(ev('!!S.won||isTier1()'), false, 'not on day 29');
  days(ev, 1);
  assert.equal(ev('S.won===true&&isTier1()&&tierLabel()'), 'Tier 1', 'on day 30');
  assert.deepEqual(errors, []);
  assert.deepEqual(reckless.errors, []);
});

test('brief lapses are forgiven: grace while held, a pause on the way, and the label (not the win) goes after 14 days', () => {
  const { ev, errors } = load();
  net(ev);
  const dark = on => ev(on ? "S.tx.ovr.lvl={k:'cut',d:S.day}" : 'delete S.tx.ovr.lvl');
  days(ev, 20);dark(true);days(ev, 2);dark(false);
  assert.deepEqual(J(ev, 'S.tx.t1'), { r: 20, m: 2, l: 0 }, 'two days missed pause the count');
  days(ev, 9);
  assert.equal(ev('isTier1()'), false);
  days(ev, 1);
  assert.equal(ev('isTier1()&&S.won'), true, 'ten more days and it is held');
  dark(true);days(ev, 5);
  assert.equal(ev('isTier1()'), true, 'five days without a Tier 1 PNI keep the label');
  assert.match(ev('t1Why()'), /9 days of grace left/);
  dark(false);days(ev, 1);
  assert.equal(ev('S.tx.t1.m'), 0);
  dark(true);days(ev, 14);
  assert.equal(ev('isTier1()'), true, 'fourteen days of grace');
  days(ev, 1);
  assert.equal(ev('isTier1()'), false, 'the fifteenth day ends it');
  assert.equal(ev('S.won'), true, 'and the win stays');
  assert.match(ev('t1Why()'), /no PNI with Level Tree/);
  assert.deepEqual(errors, []);
});

test("why not Tier 1 names the cities, the share and the traffic left; a classic game keeps its rule", () => {
  const { ev, errors } = load();
  net(ev);
  // The biggest network the Tier 1s' cones miss: without its PNI, Frankfurt's transit carries its traffic.
  ev("const x=S.pni.filter(p=>p.id[0]==='i').sort((a,b)=>NSH[b.net]-NSH[a.net])[0];S.pni=S.pni.filter(p=>p!==x);compute()");
  const why = ev('t1Why()');
  assert.match(why, /only transit reaches/);
  assert.match(why, /1 city still sends [\d.]+% of your traffic \([\d.]+ (G|T)bps\) over transit: Frankfurt/);
  assert.match(ev('t1Card()'), /Traffic over transit/);
  const c = load();
  net(c.ev, 2, '[]');
  c.ev('S.transit=[];compute()');
  assert.equal(c.ev('isTier1()'), true, 'a classic game is Tier 1 the day its last transit port goes');
  assert.deepEqual(c.errors, []);
  assert.deepEqual(errors, []);
});

test('a held Tier 1 gets a tender within a month, with the requirement met; nothing before it is held, nothing in a classic game', () => {
  const { ev, errors } = load();
  net(ev);
  ev("for(const t of S.transit)t.pref='low'");
  days(ev, 29);
  assert.equal(ev('S.offers.some(t1bIs)||!!S.tx.tb'), false, 'held 29 days: no tender yet');
  days(ev, 31);
  const o = J(ev, 'S.offers.find(t1bIs)||S.biz.find(t1bIs)||null');
  assert.ok(o, 'a tender within 30 days of Tier 1');
  assert.equal(o.reqs[0], 'tier1');
  assert.ok(['gen', 'routers', 'scrubbed'].includes(o.reqs[1]));
  assert.ok(o.bw >= 10 && o.bw <= 200 && ev(`txFits('${o.city}',${o.bw})`), 'a size the city has room for');
  assert.match(ev('reqList(S.offers.find(t1bIs))'), /✓<\/b> Only signs with a Tier 1 carrier/);
  const c = load();
  net(c.ev, 2, '[]');
  c.ev('S.transit=[];compute()');
  days(c.ev, 120);
  assert.equal(c.ev('isTier1()&&![...S.offers,...S.biz].some(x=>x.type==="tender")'), true, 'a classic Tier 1 never gets one');
  assert.deepEqual(c.errors, []);
  assert.deepEqual(errors, []);
});

test('tenders follow the seed, stop at six signed in seven years, and never come from the offer bag or the desk', () => {
  const run = () => {
    const { ev, errors } = load();
    net(ev);
    ev('S.tx.t1={r:30,m:0,l:0};window.__got=[];window.__max=0');
    ev(`for(let d=S.day+1,end=S.day+7*365;d<end;d++){S.day=d;t1bDay(d);const o=S.offers.find(t1bIs);
      if(o){__got.push([d,o.name,o.city,o.bw,o.reqs.join()]);S.offers=S.offers.filter(x=>x!==o);S.biz.push(offerCustomer(o));}__max=Math.max(__max,S.biz.filter(t1bIs).length);}`);
    const r = { got: J(ev, '__got'), max: ev('__max') };
    ev("S.offers=[];for(let i=0;i<3000;i++)spawnOffer()");
    r.bag = ev("S.offers.some(o=>o.type==='tender'||(o.reqs||[]).includes('tier1'))");
    r.desk = J(ev, "slKinds().includes('tender')");
    assert.deepEqual(errors, []);
    return r;
  };
  const a = run(), b = run();
  assert.deepEqual(a.got, b.got, 'the same tenders on the same days');
  assert.equal(a.max, 6, 'six signed');
  assert.equal(a.got.length, 6, 'and no seventh offered');
  for (let i = 1; i < a.got.length; i++) assert.ok(a.got[i][0] - a.got[i - 1][0] >= 45, 'one every 45 to 90 days');
  assert.equal(a.bag, false, 'never in the offer bag');
  assert.equal(a.desk, false, 'never a sales desk kind');
});

test('losing Tier 1 withdraws the open tender and tells the customers once; they pay through the cure and stay or leave', () => {
  const setup = () => {
    const g = load();
    net(g.ev);
    g.ev("for(const t of S.transit)t.pref='low';S.tx.t1={r:30,m:0,l:0};compute()");
    g.ev("S.day=10;for(let i=0;i<3;i++){S.tx.tb=S.day;t1bDay(S.day);const o=S.offers.find(t1bIs);S.offers=S.offers.filter(x=>x!==o);S.biz.push(offerCustomer(o));}");
    g.ev("S.biz.push({id:'dia1',name:'Plain DIA',type:'dia',city:'fra',bw:1,rate:600,reqs:[],mood:100,since:S.day});S.tx.tb=S.day;t1bDay(S.day);S.log=[]");
    assert.equal(g.ev('S.offers.filter(t1bIs).length+S.biz.filter(t1bIs).length'), 4, 'three signed and one open');
    g.ev("S.tx.ovr.lvl={k:'cut',d:S.day}");
    days(g.ev, 15);
    return g;
  };
  const { ev, errors } = setup();
  const lost = ev('S.day');
  assert.equal(ev('isTier1()||S.offers.some(t1bIs)'), false, 'the label went and the open tender with it');
  assert.equal(ev('S.tx.t1.l'), lost);
  assert.equal(ev("S.log.filter(e=>/re-tender/.test(e.t)).length"), 1, 'one notice');
  assert.match(ev("S.log.find(e=>/re-tender/.test(e.t)).t"), new RegExp(ev(`dateStr(${lost}+T1B_CURE)`)));
  assert.match(ev('reqList(S.biz.find(t1bIs))'), /var\(--warn\)/, 'their requirement turns amber with the date');
  ev('delete S.tx.ovr.lvl');days(ev, 30);
  assert.equal(ev('isTier1()&&S.tx.t1.l'), 0, 'Tier 1 again within the cure');
  assert.equal(ev('S.biz.filter(t1bIs).length'), 3, 'and they stay');
  const g = setup();
  g.ev(`while(S.day<${lost}+T1B_CURE-1)dayTick()`);
  assert.equal(g.ev('S.biz.filter(t1bIs).length'), 3, 'they pay through the cure');
  assert.ok(g.ev('S.biz.filter(t1bIs).every(b=>REQS.tier1.ok(b))'), 'the requirement met all along: no mood lost over it');
  days(g.ev, 1);
  assert.equal(g.ev('S.biz.filter(t1bIs).length'), 0, 'past the cure they leave');
  assert.equal(g.ev("S.biz.some(b=>b.id==='dia1')"), true, 'other customers stay');
  assert.equal(g.ev("S.log.filter(e=>/re-tendered/.test(e.t)).length"), 3, 'each with a log line');
  assert.deepEqual(g.errors, []);
  assert.deepEqual(errors, []);
});
})();
