// Burstable IP and the event calendar (the Burst challenge option, OpenSpec change v4-burstable-deals).

// ─── burst-option-and-offers ────────────────────────────────────────────────────────────────────────────────────────
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const start = (ev, mods) => ev(`beginGame('Burst','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)}}});if(UI.pendGame)ACT.pitchSkip();S.cash=1e9;S.lvl=3;S.nextFail=S.nextEvent=1e9`);

test('the Burst option: on only in the Normal game that starts with it, listed with the other challenges', () => {
  const { ev, errors } = load();
  assert.match(ev('modeOptionsHtml()'), /modeName-burst/);
  start(ev, ['burst']);
  assert.equal(ev('burstOn()&&calOn()'), true);
  ev('S=migrate(JSON.parse(JSON.stringify(S)))');
  assert.equal(ev('burstOn()'), true, 'kept through a save');
  start(ev, []);
  assert.equal(ev('burstOn()'), false);
  ev("ACT.start({});ACT.charter({k:'hyper'});S.rules.mods=['burst']");
  assert.equal(ev('burstOn()'), false, 'a Hyperscaler sells cloud only');
  assert.deepEqual(errors, []);
});

test('burstable offers: a commit, a bigger port in uneven steps, a dearer price over the commit, and a reason', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  const offers = ev("S.offers=[];for(let i=0;i<60;i++)spawnBurst();S.offers.map(o=>({bw:o.bw,port:o.port,rate:o.rate,brate:o.brate,why:o.why,base:o.base,pop:!!S.pops[o.city],t:bTerms(o)}))");
  assert.equal(offers.length, 60);
  for (const o of offers) {
    assert.ok(o.port > o.bw && o.brate > o.rate && o.pop, JSON.stringify(o));
    assert.ok(o.base >= 0.5 && o.base <= 0.9);
    assert.match(o.t, /burstable to/);
  }
  assert.ok(new Set(offers.map(o => o.why)).size >= 4, 'several kinds of buyer');
  assert.ok(new Set(offers.map(o => o.port / o.bw)).size >= 4, 'odd sizes');
  // Signed, the customer keeps everything the offer said.
  const b = ev("const o=S.offers[0];ACT.accept({id:o.id});const b=S.biz.find(x=>x.id===o.id);({port:b.port,brate:b.brate,why:b.why,base:b.base,ok:b.port===o.port})");
  assert.equal(b.ok, true);
  assert.ok(b.why && b.base > 0 && b.brate > 0);
  assert.deepEqual(errors, []);
});

test('no burstable offer without the option', () => {
  const { ev, errors } = load();
  start(ev, []);
  ev("ACT.buildPop({city:'ams'});ACT.buildPop({city:'par'});S.offers=[];for(let i=0;i<600;i++)spawnOffer()");
  assert.equal(ev("S.offers.filter(o=>o.type==='burst').length"), 0);
  start(ev, ['burst']);
  ev("ACT.buildPop({city:'ams'});ACT.buildPop({city:'par'});S.offers=[];for(let i=0;i<600;i++)spawnOffer()");
  assert.ok(ev("S.offers.filter(o=>o.type==='burst').length") > 0);
  assert.deepEqual(errors, []);
});

test('saves: a broken burstable customer is repaired, an old save without one loads', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  ev("spawnBurst();const o=S.offers[S.offers.length-1];ACT.accept({id:o.id});const b=S.biz.find(x=>x.id===o.id);" +
     "b.port=b.bw/2;b.why='weather';b.base='lots';b.hist=[1,'x',-3,2];b.drop=-1;S=migrate(JSON.parse(JSON.stringify(S)))");
  const b = JSON.parse(ev("const b=S.biz.find(x=>x.type==='burst');JSON.stringify({ok:b.port>b.bw,why:b.why,base:b.base,hist:b.hist,drop:b.drop})"));
  assert.deepEqual(b, { ok: true, why: 'news', base: 0.7, hist: [1, 2], drop: 0 });
  start(ev, []);
  assert.equal(ev("S=migrate(JSON.parse(JSON.stringify(S)));S.biz.some(b=>b.type==='burst')"), false);
  assert.deepEqual(errors, []);
});

})();

// ─── event-calendar ─────────────────────────────────────────────────────────────────────────────────────────────────
// (tasks group 2)

// ─── burst-traffic-and-billing ──────────────────────────────────────────────────────────────────────────────────────
// (tasks group 3)

// ─── burst-overbooking ──────────────────────────────────────────────────────────────────────────────────────────────
// (tasks group 4)
