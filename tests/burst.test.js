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
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const start = (ev, mods) => ev(`beginGame('Burst','fra',{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(mods)}}});if(UI.pendGame)ACT.pitchSkip();S.cash=1e9;S.lvl=3;S.nextFail=S.nextEvent=1e9`);
// A signed burstable customer of one kind in one city.
const sign = (ev, why, city) => ev(`spawnBurst();const o=S.offers[S.offers.length-1];o.why='${why}';o.city='${city}';ACT.accept({id:o.id});S.biz.find(b=>b.id===o.id).id`);
// A world event as fireEvent() plays it, picked instead of drawn.
const fire = (ev, e) => ev(`(0,eval)('('+fireEvent.toString().replace('const e=pick(opts);',"const e='${e}';")+')')()`);

test('planned events follow the date: Christmas every year, four-yearly games once in four, the same in every game', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  ev("ACT.buildPop({city:'ams'})");
  const shop = sign(ev, 'shop', 'ams'), news = sign(ev, 'news', 'ams');
  for (const y of [2, 5]) {
    const r = ev(`const d=dayOf(${y},11,24),b=S.biz.find(x=>x.id==='${shop}'),n=S.biz.find(x=>x.id==='${news}');({live:calLive(d).some(e=>e.id==='xmas@${y}'),s:calStrength(b,d),n:calStrength(n,d),before:calStrength(b,d-4)})`);
    assert.deepEqual({ ...r }, { live: true, s: 1, n: 0, before: 0 }, `Y${y}`);
  }
  // Announced in the NOC log fourteen days ahead, with how many of your customers it makes burst.
  ev("S.day=dayOf(3,11,10);S.log=[];calDay(S.day)");
  assert.match(ev('S.log.map(e=>e.t).join("|")'), /Christmas in 14 days .*1 of your burstable customers/);
  const oly = ev("let n=0;for(let d=dayOf(1,0,1);d<dayOf(5,0,1);d++)n+=calLive(d).filter(e=>e.id.startsWith('oly@')&&e.from===d).length;n");
  assert.equal(oly, 1);
  const a = ev('S.day=dayOf(2,0,1);JSON.stringify(calNext(800))');
  const b = load({ seed: 987 });
  b.ev("window.__reseed(4242)");
  start(b.ev, ['burst']);
  assert.equal(b.ev('S.day=dayOf(2,0,1);JSON.stringify(calNext(800))'), a);
  assert.deepEqual(errors.concat(b.errors), []);
});

test('world events are breaking news where they happen; nothing is written without the option', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  ev('S.day=200');
  fire(ev, 'viral');
  fire(ev, 'redsea');
  const live = ev("calLive(S.day).filter(e=>S.calNews.includes(e)).map(e=>e.k+':'+e.at).sort()");
  assert.deepEqual([...live], ['news:AF', 'news:AS', 'news:EU', 'show:world']);
  const id = sign(ev, 'news', 'fra');
  assert.ok(ev(`calStrength(S.biz.find(b=>b.id==='${id}'),S.day)`) > 0);
  ev('S.day+=10;calDay(S.day)');
  assert.equal(ev('S.calNews.length'), 0, 'over, and gone');
  start(ev, []);
  ev('S.day=200');
  fire(ev, 'viral');
  fire(ev, 'redsea');
  assert.equal(ev("'calNews' in S"), false);
  assert.deepEqual(errors, []);
});

test('a game studio announces its patch day five days ahead, and only it bursts that day', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  ev("ACT.buildPop({city:'ams'})");
  const a = sign(ev, 'game', 'fra'), b = sign(ev, 'game', 'ams');
  const A = `S.biz.find(x=>x.id==='${a}')`, B = `S.biz.find(x=>x.id==='${b}')`;
  ev(`S.day=dayOf(2,2,1);calDay(S.day);${B}.patch=S.day+200`);
  const p = ev(`${A}.patch`), d0 = ev('S.day');
  assert.ok(p - d0 >= 20 && p - d0 <= 40);
  const told = ev(`S.log=[];const t=[];for(let d=S.day+1;d<=${p};d++){S.day=d;calDay(d);if(S.log.some(e=>e.d===d&&/Patch day in 5 days/.test(e.t)))t.push(d);}t`);
  assert.deepEqual([...told], [p - 5]);
  // On a patch day (one without a planned game event, to tell them apart) only that studio bursts.
  const q = ev(`let q=${p};while(calLive(q).concat(calLive(q+1)).some(e=>e.k==='game'))q++;q`);
  assert.equal(ev(`const a=${A},p=a.patch;a.patch=${q};const r=calStrength(a,${q})>0&&calStrength(${B},${q})===0&&calStrength(a,${q}+1)===0;a.patch=p;r`), true);
  ev(`S.day=${p}+1;calDay(S.day)`);
  assert.ok(ev(`${A}.patch`) >= p + 21, 'the next one is rolled');
  assert.deepEqual(errors, []);
});

test('the calendar in the Deals tab, with the option only; a save with broken news is repaired', () => {
  const { ev, errors } = load();
  const fold = () => ev("UI.dl={f:'all',n:5,open:{cal:true}};ACT.leftTab({t:'deals'});renderAll();!!document.querySelector('[data-act=dealsFold][data-args*=cal]')");
  start(ev, ['burst']);
  sign(ev, 'shop', 'fra');
  ev('S.day=dayOf(1,10,10)');
  assert.equal(fold(), true);
  assert.match(ev("document.querySelector('.cal-ev').textContent"), /Singles’ Day/);
  ev("document.querySelector('.cal-ev [data-act=calFocus]').click()");
  ev("S.calNews=[{id:'x',n:'calendar.news_viral',k:'show',at:'world',from:S.day,until:S.day+3,f:0.8},{n:'calendar.news_viral',k:'show',at:'Atlantis',from:1,until:9e9},{n:'<b>',k:'show',at:'world',from:1,until:9e9},{n:'calendar.news_drill',k:'news',at:'RU',from:S.day,until:S.day-1},'junk',null];S=migrate(JSON.parse(JSON.stringify(S)))");
  assert.equal(ev("S.calNews.map(e=>e.id).join()"), 'x');
  ev("S.calNews='lots';S=migrate(JSON.parse(JSON.stringify(S)))");
  assert.equal(ev('JSON.stringify(S.calNews)'), '[]');
  start(ev, []);
  assert.equal(fold(), false);
  assert.deepEqual(errors, []);
});
})();

// ─── burst-traffic-and-billing ──────────────────────────────────────────────────────────────────────────────────────
// (tasks group 3)

// ─── burst-overbooking ──────────────────────────────────────────────────────────────────────────────────────────────
// (tasks group 4)
