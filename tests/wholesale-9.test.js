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
  for (const m of Object.values(s.myIx)) { delete m.j; delete m.f; delete m.lv; delete m.dk; }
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
  s.myIx['fra~me'].lv = { lvl: day - 10, ets: day - 5, ctc: day - 400, gone: day, cog: day + 3 };
  s.myIx['fra~me'].f = ['ets'];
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
  assert.deepEqual(mine.lv, { lvl: day - 10 }, 'leaving days of the last year, only for known networks that are not members');
  assert.equal(mine.f, undefined, 'no flat fee once the price is off market at the list');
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
  assert.equal(ev("S.pni.some(x=>'fee' in x||'q' in x)||S.transit.some(t=>'tp' in t)||Object.values(S.myIx).some(m=>m.j||m.f||m.lv||m.dk)"), false);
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

// ─── your own exchange as a market (tasks 9.2, 9.4–9.6) ───────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');
const { lit } = require('../scripts/lib/js-literal');

const J = (ev, x) => JSON.parse(ev(`JSON.stringify(${x})`));
const reload = (ev, s) => ev(`S=migrate(JSON.parse(${lit(JSON.stringify(s))}));compute()`);
// A Wholesale game in Frankfurt with broadband, so networks have traffic with you; no events, failures or chaos.
const start = (ev, mods = ['wholesale']) => ev(`beginGame('IX','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)},chaos:'none'}});if(UI.pendGame)ACT.pitchSkip();closeModal();` +
  "S.cash=1e12;S.lvl=LEVELS.length;S.nextFail=S.nextEvent=1e9;for(const g of GOALS)S.done[g.id]=0;S.tut=null;S.pops.fra.rgen=3;ACT.buyTransit({city:'fra',net:'cog',tier:3});ACT.launchBB({city:'fra'});compute()");
// An exchange of yours in city c (a POP there first) with these members, joined on day j; returns its id.
const mine = (ev, c, ids, j = 0) => ev(`(()=>{if(!S.pops['${c}'])ACT.buildPop({city:'${c}'});ACT.foundIx({city:'${c}'});const x=myIxAt('${c}'),M=S.myIx[x];` +
  `M.members=${JSON.stringify(ids)};M.j=Object.fromEntries(M.members.map(id=>[id,${j}]));if(!M.members.length)delete M.j;myIxBust();compute();return x;})()`);
// Day ticks through network id's next day of the month (it decides on the tick whose day is its slot).
const toSlot = (ev, id) => ev(`{const k=(TX_SLOT-txH('${id}','slot')%TX_SLOT)%TX_SLOT;do dayTick();while(S.day%TX_SLOT!==k);}`);
const days = (ev, n) => ev(`for(let i=0;i<${n};i++)dayTick()`);
// The big content networks, which every exchange would like to have.
const BIG = ['nfx', 'ggl', 'fbk', 'akm', 'cfl', 'amz'];

test('founding next to Frankfurt\'s public exchange leaves it as it was, a classic game still refuses, and the save keeps both', () => {
  const { ev, errors } = load();
  start(ev);
  ev("ACT.buyIx({city:'fra',tier:1,signed:true});closeModal();ACT.rs({city:'fra'});compute()");
  const before = () => J(ev, "{m:ixMembers('fra'),port:S.ixp.fra,ses:[...ixSessions('fra')].sort(),use:Math.round(R.useIx.fra||0)}");
  const was = before();
  assert.ok(was.ses.length > 3, 'sessions on the public exchange to keep');
  assert.equal(ev("foundIxWhy('fra')"), '', 'a Wholesale game may open one next to the public exchange');
  ev("ACT.foundIx({city:'fra'});compute()");
  assert.deepEqual(J(ev, 'Object.keys(S.myIx)'), ['fra~me']);
  assert.equal(ev("myIxAt('fra')"), 'fra~me');
  assert.deepEqual(before(), was, 'the public exchange keeps its members, your port and your sessions there');
  assert.notEqual(ev("foundIxWhy('fra')"), '', 'one of yours per city');
  // A month of play (the join loop that crashed on a c~me key, the market, the intern's fabric order), the panels.
  ev("S.myIx['fra~me'].members=['ets','sgt'];S.myIx['fra~me'].j={ets:S.day,sgt:S.day};myIxBust();myIxCands('fra~me');compute()");
  days(ev, 31);
  ev("UI.tab='peer';selectCity('fra')");
  assert.ok(ev("peerTabHtml('fra').includes(esc(S.myIx['fra~me'].name))&&ixSection('fra').includes(esc(S.myIx['fra~me'].name))"), 'the city panel shows both exchanges');
  ev('taModal();closeModal();renderDash()');
  const sv = J(ev, 'packSave(S)'), keep = J(ev, "(({name,members,j})=>({name,members,j}))(S.myIx['fra~me'])");
  reload(ev, sv);
  assert.deepEqual(J(ev, "(({name,members,j})=>({name,members,j}))(S.myIx['fra~me'])"), keep);
  assert.deepEqual(J(ev, "{ixp:S.ixp,pub:ixMembers('fra')}"), { ixp: { fra: 1, 'fra~me': 2 }, pub: was.m }, 'saved and loaded, both exchanges and their members are as they were');
  assert.deepEqual(errors, []);
  // A classic game keeps today's rule.
  const c = load();
  start(c.ev, []);
  assert.notEqual(c.ev("foundIxWhy('fra')"), '');
  c.ev("ACT.foundIx({city:'fra'})");
  assert.deepEqual(J(c.ev, 'S.myIx'), {}, 'refused, naming the public exchange');
  assert.deepEqual(c.errors, []);
});

test('a busier exchange draws a network a quiet one does not, at the same price', () => {
  const { ev, errors } = load();
  start(ev);
  const busy = mine(ev, 'nte', BIG), quiet = mine(ev, 'bio', ['tail0']);
  ev(`ACT.myIxUp({city:'${busy}'});ACT.myIxUp({city:'${busy}'})`);// room for everyone it draws
  // A network both are open to that would pay the busy one's price and not the quiet one's.
  // The most eager of them: others joining first may grow what it would exchange there past its port size.
  const n = ev(`(NETS.filter(n=>txIxCan(n,'${busy}')&&txIxCan(n,'${quiet}')&&!S.myIx['${busy}'].members.includes(n.id)&&!txAskOf(n.id)&&!S.offers.some(o=>o.net===n.id)&&(L=>txIxIn(txIxGain(n,'${busy}',L),n.id)&&!txIxIn(txIxGain(n,'${quiet}',L),n.id))(txLedger(n))).map(n=>[n.id,txIxGain(n,'${busy}',txLedger(n)).g-thrIn(n.id)]).sort((a,b)=>b[1]-a[1])[0]||[])[0]`);
  assert.ok(n, 'such a network');
  const g = J(ev, `(L=>[txIxGain(NET['${n}'],'${busy}',L),txIxGain(NET['${n}'],'${quiet}',L)])(txLedger(NET['${n}']))`);
  assert.ok(g[0].V > g[1].V, 'the busier one is worth more to it');
  toSlot(ev, n);
  assert.ok(ev(`S.myIx['${busy}'].members.includes('${n}')`), 'it joins the busy one on its day');
  assert.ok(!ev(`S.myIx['${quiet}'].members.includes('${n}')`), 'and not the quiet one');
  assert.equal(ev(`S.myIx['${busy}'].j['${n}']`), ev('S.day'), 'its join day kept');
  ev('compute()');
  assert.equal(ev('R.rev.ix'), ev('myIxIncome()'));
  assert.ok(ev(`myIxBills('${busy}').v['${n}']`) > 0, 'and it pays its bill');
  assert.deepEqual(errors, []);
});

test('a network that meets every member on the public exchange, and you there, does not join', () => {
  const { ev, errors } = load();
  start(ev);
  // A city with one public exchange (not DE-KICKS), a port on it with its route server, and an open member there.
  const c = ev("CITIES.find(c=>c.reg==='EU'&&ixStatic(c.id).length===1&&!isDk(c.id)&&ixMembers(c.id).length>=10).id");
  ev(`ACT.buildPop({city:'${c}'});ACT.buyIx({city:'${c}',tier:1});ACT.rs({city:'${c}'});compute()`);
  const n = ev(`ixMembers('${c}').find(id=>NET[id].pol==='open'&&txIxCan(NET[id],'${c}~me')&&ixSesHas('${c}',id))`);
  assert.ok(n);
  const x = mine(ev, c, J(ev, `ixMembers('${c}').filter(id=>id!=='${n}'&&NET[id].type!=='t1').slice(0,8)`));
  assert.equal(x, `${c}~me`);
  assert.equal(ev(`txIxGain(NET['${n}'],'${x}',txLedger(NET['${n}'])).V`), 0, 'nothing there it does not already have');
  assert.ok(!J(ev, `ixWouldJoin('${x}',0)`).includes(n), 'not even at the cheapest level');
  toSlot(ev, n);
  assert.ok(!ev(`S.myIx['${x}'].members.includes('${n}')`));
  assert.deepEqual(errors, []);
});

test('premium raises the bill, and members it is not worth it to leave once their first months are over', () => {
  const { ev, errors } = load();
  start(ev);
  const x = mine(ev, 'nte', [...BIG, 'ets', 'sgt'], 0);
  ev(`for(const id of S.myIx['${x}'].members)S.myIx['${x}'].j[id]=S.day;myIxBust()`);
  const list = J(ev, `myIxBills('${x}').v`);
  ev('S.tx.pp.mf=2;compute()');
  const prem = J(ev, `myIxBills('${x}').v`);
  for (const id of Object.keys(list)) assert.ok(prem[id] > list[id], `${id} pays more at premium`);
  const dear = J(ev, `ixWouldLeave('${x}')`);
  assert.ok(dear.length > 0, 'some find it too dear');
  const pv = J(ev, 'ixPrevMembers(1,"list")');
  assert.equal(pv.lost, J(ev, `ixWouldLeave('${x}',1,'list')`).length, 'the preview counts the same members');
  assert.ok(pv.mo1 <= ev('myIxIncome()'), 'and the income of those that stay');
  days(ev, ev('TX_IXSTAY') - 1);
  assert.ok(ev(`${JSON.stringify(Object.keys(list))}.every(id=>S.myIx['${x}'].members.includes(id))`), 'nobody leaves in the first months');
  // Then each leaves on its day if, that day, it finds it too dear (who else is there moves what it is worth).
  const left = [];
  for (let i = 0; i < 31; i++) {
    const w = J(ev, `ixWouldLeave('${x}')`), was = J(ev, `S.myIx['${x}'].members`);
    days(ev, 1);
    for (const id of was.filter(id => !ev(`S.myIx['${x}'].members.includes('${id}')`))) { assert.ok(w.includes(id), `${id} found it too dear`); left.push(id); }
  }
  assert.ok(left.length > 0, 'then they leave');
  assert.ok(ev(`${JSON.stringify(left)}.every(id=>S.log.some(l=>l.t.includes(NET[id].name)))`), 'each with a line in the log');
  assert.deepEqual(errors, []);
});

test('the update starts no exodus: an older save\'s members pay the flat fee and stay until the price is first changed', () => {
  const { ev, errors } = load();
  start(ev);
  const x = mine(ev, 'nte', [...BIG, 'ets', 'sgt'], 0);
  const s = J(ev, 'packSave(S)'); for (const m of Object.values(s.myIx)) delete m.j;
  reload(ev, s);
  const ids = J(ev, `S.myIx['${x}'].members`);
  assert.deepEqual(J(ev, `S.myIx['${x}'].f`), ids, 'every member of the older save keeps the flat fee');
  assert.equal(ev('R.rev.ix'), ids.length * ev('MYIX_FEE'), 'and pays what it paid before');
  days(ev, 200);
  assert.deepEqual(J(ev, `S.myIx['${x}'].members.slice(0,${ids.length})`), ids, 'two hundred days on, every one is still a member');
  reload(ev, J(ev, 'packSave(S)'));
  assert.deepEqual(J(ev, `S.myIx['${x}'].f`), ids, 'saved and loaded, they keep it');
  ev('S.tx.pp.mf=0'); days(ev, 1);
  assert.equal(J(ev, `S.myIx['${x}'].f||null`), null, 'the first price change ends it');
  ev('S.tx.pp.mf=1;compute()');
  assert.notEqual(ev('R.rev.ix'), ev(`S.myIx['${x}'].members.length*MYIX_FEE`), 'for good: back at market they pay the going rate');
  assert.deepEqual(errors, []);
});

test('a full fabric takes nobody, and says so, until it is upgraded', () => {
  const { ev, errors } = load();
  start(ev);
  ev('TX_IXL[0]=0.01;S.tx.pp.mf=0');// almost free: everybody would come
  const fill = J(ev, `NETS.filter(n=>txIxCan(n,'nte')&&!${JSON.stringify(BIG)}.includes(n.id)).map(n=>n.id)`);
  const x = mine(ev, 'nte', [...BIG, ...fill.slice(0, ev('MYIX_FAB[0].max') - BIG.length)], ev('S.day'));
  assert.equal(ev(`myIxRoom('${x}')`), false);
  assert.deepEqual(J(ev, `ixWouldJoin('${x}')`), [], 'no room, nobody');
  assert.ok(ev(`ixBlock('${x}',false).includes(tr('own_ix_market.full'))`), 'the panel says why');
  days(ev, 30);
  assert.equal(ev(`S.myIx['${x}'].members.length`), ev('MYIX_FAB[0].max'));
  ev(`ACT.myIxUp({city:'${x}'})`);
  assert.ok(J(ev, `ixWouldJoin('${x}')`).length > 0, 'room again: they would come');
  days(ev, 30);
  assert.ok(ev(`S.myIx['${x}'].members.length`) > ev('MYIX_FAB[0].max'), 'and they do');
  assert.deepEqual(errors, []);
});

test('a classic game\'s exchange draws members as before: by chance, at the flat fee, nobody leaving', () => {
  const { ev, errors } = load();
  start(ev, []);
  ev("ACT.buildPop({city:'nte'});ACT.foundIx({city:'nte'});compute()");
  assert.deepEqual(J(ev, 'Object.keys(S.myIx)'), ['nte']);
  for (let i = 0; i < 40; i++) ev("S.myIx.nte.next=Math.min(S.myIx.nte.next,S.day+1);dayTick()");
  const n = ev('S.myIx.nte.members.length');
  assert.ok(n >= 10, 'members joined day after day');
  assert.equal(ev('R.rev.ix'), n * ev('MYIX_FEE'));
  assert.equal(J(ev, "S.myIx.nte.j||null"), null, 'no join days in a classic game');
  days(ev, 200);
  assert.ok(ev('S.myIx.nte.members.length') >= n, 'nobody left');
  assert.deepEqual(errors, []);
});

test('DE-KICKS style: every bill at least the list bill, the bigger member\'s quote higher, extras on their hashed days, and back to the list', () => {
  const { ev, errors } = load();
  start(ev);
  const x = mine(ev, 'nte', [...BIG, 'ets', 'tail0'], 0);
  const list = J(ev, `myIxBills('${x}').v`);
  ev('S.tx.pp.ms="dk";compute()');
  const dk = J(ev, `myIxBills('${x}').v`);
  for (const id of Object.keys(list)) assert.ok(dk[id] >= list[id], `${id} pays at least the list bill`);
  const q = id => ev(`txIxBill('${id}','${x}')/Math.round(TX_IXL[1]*txIxPort('nte',txIxG(NET['${id}'],'${x}'))[2])`);
  assert.ok(q('nfx') > q('tail0'), 'the bigger member is quoted more over the list');
  // The exchange's harmonisation day and its first add-on day, from the hashes alone.
  const hd = ev(`(()=>{const k=txH('${x}','dkh')%365;let d=S.day+1;while(d%365!==k)d++;return d;})()`);
  const ad = ev(`(()=>{let d=S.day+1;while(txH('${x}|'+d,'dka')%150)d++;return d;})()`);
  const end = Math.max(hd, ad);
  let h = null, a = null;
  ev(`S.myIx['${x}'].j=Object.fromEntries(S.myIx['${x}'].members.map(id=>[id,S.day]))`);// nobody leaves meanwhile
  while (ev('S.day') < end) {
    ev(`S.myIx['${x}'].j=Object.fromEntries(S.myIx['${x}'].members.map(id=>[id,S.day]));dayTick()`);
    const k = J(ev, `S.myIx['${x}'].dk`);
    if (h === null && k.h > 1) h = ev('S.day');
    if (a === null && k.add.length) a = ev('S.day');
  }
  assert.equal(h, hd, 'harmonised on its own day');
  assert.equal(a, ad, 'an add-on on its hashed day');
  assert.ok(J(ev, `S.myIx['${x}'].members.map(id=>txMd(id))`).every(m => m < 0), 'every member\'s mood lower');
  assert.ok(ev(`myIxBills('${x}').t`) > Object.values(dk).reduce((s, v) => s + v, 0) * 0.99, 'more money per member');
  ev('S.tx.pp.ms="list"');
  days(ev, 1);
  assert.equal(J(ev, `S.myIx['${x}'].dk||null`), null, 'back to the list: the extras are gone');
  assert.deepEqual(J(ev, `myIxBills('${x}').v`), J(ev, `Object.fromEntries(S.myIx['${x}'].members.map(id=>[id,Math.round(TX_IXL[1]*txIxPort('nte',txIxG(NET[id],'${x}'))[2])]))`));
  assert.deepEqual(errors, []);
});

test('DE-KICKS style costs moods: price hunters and touchy members leave before loyal ones', () => {
  const { ev, errors } = load();
  start(ev);
  // Pairs whose own loyalty does not decide it already: a hunter and a touchy network at most as loyal as a loyal one.
  const [hunt, touchy, loyal] = J(ev, `(()=>{const c=NETS.filter(n=>txIxCan(n,'nte')&&!n.tail),k=p=>c.filter(n=>txPers(n.id).k===p),l=k('loyal').sort((a,b)=>txLoyal(a.id)-txLoyal(b.id)).pop();
    return [k('hunt').find(n=>txLoyal(n.id)<=txLoyal(l.id)).id,k('touchy').find(n=>txLoyal(n.id)<=txLoyal(l.id)).id,l.id];})()`);
  const x = mine(ev, 'nte', [hunt, touchy, loyal], -999);
  ev(`S.tx.pp.ms='dk';S.myIx['${x}'].dk={h:1,add:DK_ADDONS.slice(0,3).map(a=>({n:a[0],mo:300,d:S.day}))};myIxBust()`);
  // The same worth for all three, falling a little every month: who goes first is down to loyalty and mood.
  ev(`window.__G=0;const g0=txIxGain;txIxGain=(n,x,L,f)=>{const o=g0(n,x,L,f);return o&&{...o,g:-__G};}`);
  const out = {};
  for (let m = 0; m < 40 && Object.keys(out).length < 3; m++) {
    ev('__G+=0.01');
    days(ev, 30);
    for (const id of [hunt, touchy, loyal]) if (!(id in out) && !ev(`S.myIx['${x}'].members.includes('${id}')`)) out[id] = m;
  }
  assert.ok(out[hunt] < out[loyal], `the price hunter first (${JSON.stringify(out)})`);
  assert.ok(out[touchy] < out[loyal], 'the touchy one before the loyal one');
  assert.ok(ev(`txMd('${loyal}')`) < 0, 'moods fell');
  assert.deepEqual(errors, []);
});

test('a public exchange losing members to yours cuts its port price a step, to 30% at most, and eases after a quiet year', () => {
  const { ev, errors } = load();
  start(ev);
  const c = ev("CITIES.find(c=>c.reg==='EU'&&ixStatic(c.id).length===1&&!isDk(c.id)&&ixMembers(c.id).filter(id=>NET[id].type!=='t1').length>=13).id");
  ev(`ACT.buildPop({city:'${c}'});ACT.buyIx({city:'${c}',tier:1});compute()`);
  const x = mine(ev, c, []);
  const nets = J(ev, `ixMembers('${c}').filter(id=>NET[id].type!=='t1').slice(0,13)`);
  const port = () => ev(`ixPortMo('${c}',1)`), rate = () => ev(`goRate('${c}',1)`), other = () => J(ev, `[goRate('${c==='lys'?'tls':'lys'}',1),ixPortMo('ams',1),goRate('nte',1)].join()`);
  const p0 = port(), r0 = rate(), o0 = other();
  const join = id => ev(`myIxJoin(NET['${id}'],'${x}',S.day)`);
  nets.slice(0, 2).forEach(join);
  assert.equal(port(), p0, 'two losses: no cut yet');
  join(nets[2]);
  assert.deepEqual(J(ev, `S.tx.ixw['${c}']`), { n: 3, d: ev('S.day'), p: 0.1 }, 'the third within a year: a 10% cut');
  assert.ok(port() < p0 && rate() < r0, 'your port there and the going rate fall');
  const bill = ev(`myIxBills('${x}').v['${nets[0]}']`);
  // Leaving and coming back within a year is no new loss.
  ev(`myIxLeave(NET['${nets[0]}'],'${x}',{V:0,bill:0,pb:1},S.day)`); join(nets[0]);
  assert.equal(ev(`S.tx.ixw['${c}'].n`), 3, 'a return is no loss');
  for (const id of nets.slice(3)) join(id);
  assert.equal(ev(`S.tx.ixw['${c}'].p`), ev('TX_WAR_MAX'), 'thirteen losses: the deepest cut, no deeper');
  assert.ok(ev(`myIxBills('${x}').v['${nets[0]}']`) < bill, 'members pay less');
  assert.equal(other(), o0, 'other cities untouched');
  assert.ok(ev(`ixSection('${c}').includes('📉')`), 'the public exchange\'s panel says so');
  ev("taModal()"); assert.ok(ev("$('modalCard').innerHTML.includes('📉')"), 'and so does Transit Authority'); ev('closeModal()');
  // A quiet year: one step back.
  ev(`for(const id of S.myIx['${x}'].members)S.myIx['${x}'].j[id]=1e6;`);// nobody leaves meanwhile
  days(ev, ev('TX_WAR_HOLD'));
  assert.equal(ev(`S.tx.ixw['${c}'].p`), 0.2, 'eased a step after a year without a loss');
  assert.deepEqual(errors, []);
});

test('a classic game ignores a Wholesale cut, and keeps its own price war', () => {
  const { ev, errors } = load();
  start(ev, []);
  ev("S.ixCut={ams:0.9};S.tx.ixw={ams:{n:9,d:S.day,p:0.3}}");
  assert.equal(ev("ixCutMul('ams')"), 0.9);
  start(ev);
  ev("S.ixCut={ams:0.9};S.tx.ixw={ams:{n:9,d:S.day,p:0.3}}");
  assert.equal(ev("ixCutMul('ams')"), 0.7, 'the deeper of the two, not their product');
  assert.deepEqual(errors, []);
});
})();
