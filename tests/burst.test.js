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
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

// A burstable customer at Frankfurt with transit to carry it: 10G commit (6G on an ordinary day), port 40G, $40/$60.
// The calendar bursts everyone at full strength on the days in BD.
const start = (ev, n = 1) => ev(`beginGame('Burst','fra',{mode:'normal',preset:'oncall',rules:{mods:['burst']}});if(UI.pendGame)ACT.pitchSkip();S.cash=1e9;S.lvl=3;S.nextFail=S.nextEvent=1e9;` +
  `ACT.buyTransit({city:'fra',net:'cog',tier:1});S.offers=[];window.BS=[];for(let i=0;i<${n};i++){spawnBurst();const o=S.offers[S.offers.length-1];o.city='fra';ACT.accept({id:o.id});` +
  `BS.push(Object.assign(S.biz.find(x=>x.id===o.id),{bw:10,port:40,base:0.6,rate:40,brate:60}));}` +
  `window.BD=[];calStrength=(b,d)=>BD.includes(d)?1:0;BURST_C.d=-1;compute()`);
// One day by hand: routed, the first customer carried at share, then the day tick's burst step. The bill is read the
// next morning, as compute() bills it.
const day = (ev, share = 1) => ev(`S.day++;compute();${share < 1 ? `R.tgtF[BS[0].id]=${share};` : ''}burstDay(S.day)`);
const month = (ev, bursts, share = 1) => { ev(`BD=[${bursts.map(d => `S.day+${d}`)}]`); for (let d = 1; d <= 30; d++) day(ev, bursts.includes(d) ? share : 1); ev('S.day++;compute()'); };

test('traffic: an ordinary day at or under the commit, the strongest event near the port and never over, worked out once a day', () => {
  const { ev, errors } = load();
  start(ev);
  assert.ok(ev('burstToday(BS[0])') <= 10, 'ordinary day');
  const big = ev('const a=[];for(let i=0;i<40;i++){S.day++;BD=[S.day];a.push(burstToday(BS[0]))}a');
  for (const g of big) assert.ok(g >= 0.8 * 40 && g <= 40, String(g));
  assert.ok(new Set(big).size > 10, 'each day its own wobble');
  // Several routings in a day read the same number, even if the calendar were asked again.
  const one = ev('S.day++;BD=[S.day];compute();const g=burstToday(BS[0]),m=BURST_C.m;calStrength=()=>0;compute();compute();[g,burstToday(BS[0]),BURST_C.m===m]');
  assert.ok(one[0] > 30 && one[1] === one[0] && one[2], String(one));
  assert.deepEqual(errors, []);
});

test('billing on the 95th percentile of what was carried: one burst day in thirty is free, three are billed, a dropped burst only for its half', () => {
  const { ev, errors } = load();
  start(ev);
  month(ev, [12]);
  assert.equal(ev('burstMo(BS[0])'), 400, 'one burst day: the commit only');
  assert.ok(ev('Math.max(...BS[0].hist)') > 30, 'the burst was carried');
  month(ev, [5, 12, 20]);
  const full = ev('const b=BS[0],cur=burstToday(b)*burstSf(b),h=b.hist.slice(-29).concat([cur]).sort((x,y)=>x-y);[burstMo(b),400+(h[28]-10)*60,b.hist.length]');
  assert.ok(full[0] > 400 + 20 * 60, String(full));
  assert.ok(Math.abs(full[0] - full[1]) < 1e-6 && full[2] === 30, String(full));
  // The same month carried at half on its burst days: what was dropped is not billed.
  const sent = ev('BS[0].hist.slice()');
  month(ev, [5, 12, 20], 0.5);
  const half = ev('[burstMo(BS[0]),BS[0].hist.slice()]');
  assert.ok(half[0] > 400 && half[0] < full[0] - 8 * 60, String(half[0]));
  assert.ok(Math.max(...half[1]) < 0.55 * Math.max(...sent));
  assert.deepEqual(errors, []);
});

test('a dropped burst: the mood falls, the player is told why, the renewal ask is lower than its twin, and the contract runs on', () => {
  const { ev, errors } = load();
  start(ev, 2);
  ev("toast=(...a)=>{(window.__t=window.__t||[]).push(a[0])};BD=[S.day+1]");
  day(ev, 0.3);
  const r = ev("const [b,t]=BS;[b.mood,t.mood,b.drop>0,!t.drop,clFair(b),clFair(t),(window.__t||[]).filter(x=>x.includes(b.name)).length]");
  assert.ok(r[0] < r[1] && r[2] && r[3], String(r));
  assert.ok(r[4] < r[5], 'asks for less at renewal');
  assert.equal(r[6], 1, 'one notice that says why');
  // Every day a dropped burst: unhappy, never gone over it.
  for (let i = 0; i < 20; i++) { ev('BD=[S.day+1]'); day(ev, 0); }
  assert.equal(ev('S.biz.includes(BS[0])&&BS[0].mood>=50&&clFair(BS[0])>=Math.round(0.7*BS[0].rate)'), true);
  assert.deepEqual(errors, []);
});
})();

// ─── burst-overbooking ──────────────────────────────────────────────────────────────────────────────────────────────
// (tasks group 4)
