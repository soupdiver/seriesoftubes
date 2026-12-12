// Wholesale (openspec/changes/v1-transit-customers): named networks buy transit from the player.

// ─── the option ────────────────────────────────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');
const { lit } = require('../scripts/lib/js-literal');

const start = (ev, mods = ['wholesale']) => ev(`beginGame('Wholesale','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)}}});if(UI.pendGame)ACT.pitchSkip()`);

test('a Wholesale game is on until it picks the Hyperscaler charter, which switches it off', () => {
  const { ev, errors } = load();
  start(ev);
  assert.equal(ev('txOn()'), true);
  ev("ACT.charter({k:'hyper'})");
  assert.equal(ev('hyper()'), true);
  assert.equal(ev("modeOn('wholesale')"), true, 'the option stays locked in the save');
  assert.equal(ev('txOn()'), false, 'a cloud sells no transit (M7)');
  assert.deepEqual(errors, []);
});

test('a classic game and an old save are not Wholesale games', () => {
  const { ev, errors } = load();
  ev("ACT.start({});if(UI.pendGame)ACT.pitchSkip()");
  assert.equal(ev('txOn()'), false);
  const old = JSON.parse(ev('JSON.stringify(S)')); delete old.tx; delete old.rules;
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(old))}))`);
  assert.equal(ev('txOn()'), false);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.rules.mods)')), []);
  assert.deepEqual(errors, []);
});

test('the wholesale state survives a save without it and one with values out of range', () => {
  const { ev, errors } = load();
  start(ev);
  const def = JSON.parse(ev('JSON.stringify(txNew())'));
  const s = JSON.parse(ev('JSON.stringify(packSave(S))')); delete s.tx;
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(s))}))`);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.tx)')), def);
  assert.equal(ev('txOn()'), true);
  s.tx = { cut: 9, bar: -4, no: { cog: 400.4, nope: 12, hrt: 'soon', ['__proto__']: 3 } };
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(s))}))`);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.tx)')), { cut: 3, bar: 0, no: { cog: 400 } });
  s.tx = 'junk';
  ev(`S=migrate(JSON.parse(${lit(JSON.stringify(s))}))`);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.tx)')), def);
  assert.deepEqual(errors, []);
});
})();

// ─── street price and the wholesale rule ───────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const start = (ev, mods = ['wholesale']) => ev(`beginGame('Wholesale','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)}}});if(UI.pendGame)ACT.pitchSkip()`);
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} vs ${b}`);

test('the street price starts at the downstream ISP rate in a European hub, scales by region and follows the market', () => {
  const { ev, errors } = load();
  start(ev);
  const rate = ev('BIZ_T.isp.rate');
  assert.equal(ev('regionMult("fra")'), 1);
  close(ev('street("fra")'), rate, 'Frankfurt on day 0');
  const dear = ev("CITIES.find(c=>!c.off&&regionMult(c.id)>1).id");
  close(ev(`street('${dear}')`), rate * ev(`regionMult('${dear}')`), 'a dearer region by its multiple');
  ev('S.day=6*365');
  const m = ev('mkt()');
  assert.ok(m < 1, 'the bandwidth market has fallen');
  close(ev('street("fra")'), rate * m, 'the price follows mkt()');
  close(ev('txPx().p.fra'), rate * m, 'the daily table holds the same price');
  ev('dayTick()');
  assert.equal(ev('TXPX.d'), ev('S.day'), 'the day refreshes the table before anything reads it');
  assert.deepEqual(errors, []);
});

test('a deeper wholesale rule lowers the quoted price, and only a Wholesale game can set one', () => {
  const { ev, errors } = load();
  start(ev);
  const p0 = ev("myPrice('fra')");
  close(p0, ev("street('fra')"), 'at the street price');
  ev('ACT.txCut({i:2})');
  assert.equal(ev('S.tx.cut'), 2);
  close(ev("myPrice('fra')"), p0 * 0.8, '20% under');
  for (const i of [4, -1, 1.5, '1']) { ev(`ACT.txCut({i:${JSON.stringify(i)}})`); assert.equal(ev('S.tx.cut'), 2, `refuses ${i}`); }
  ev("ACT.start({});if(UI.pendGame)ACT.pitchSkip();ACT.txCut({i:3})");
  assert.equal(ev('S.tx.cut'), 0, 'a classic game keeps the street price');
  assert.deepEqual(errors, []);
});

test('transit customers are found by network, only in a Wholesale game, and loyalty spans -5% to +25%', () => {
  const { ev, errors } = load();
  start(ev);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(txCusts())')), []);
  ev("S.biz.push({id:uid(),type:'tcust',net:'hrt',name:NET.hrt.name,city:'fra',bw:100,rate:15,mood:80,since:S.day,reqs:[]})");
  assert.equal(ev("txCust('hrt').net"), 'hrt', 'a new customer is seen at once');
  assert.equal(ev('txCusts().length'), 1);
  ev("S.biz=S.biz.filter(b=>b.net!=='hrt')");
  assert.equal(ev("txCust('hrt')"), undefined, 'and gone once it leaves');
  const L = JSON.parse(ev('JSON.stringify(NETS.map(n=>txLoyal(n.id)))'));
  assert.ok(L.every((v) => v >= -0.05 && v <= 0.25) && new Set(L).size > 10, 'a spread of loyalties in range');
  ev('ACT.txCut({i:3})');
  assert.ok(ev('NETS.every(n=>txWins(n.id))'), 'at 30% under, everyone would come');
  ev("ACT.start({});if(UI.pendGame)ACT.pitchSkip();S.biz.push({id:uid(),type:'tcust',net:'hrt',city:'fra',bw:100,rate:15})");
  assert.equal(ev("txCusts().length+(txCust('hrt')?1:0)"), 0, 'a classic game has none');
  assert.deepEqual(errors, []);
});
})();
