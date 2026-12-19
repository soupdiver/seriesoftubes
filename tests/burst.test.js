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
  assert.equal(ev(`const a=${A},p=a.patch,n=a.plen;a.patch=${q};a.plen=1;const r=calStrength(a,${q})>0&&calStrength(${B},${q})===0&&calStrength(a,${q}+1)===0;a.patch=p;a.plen=n;r`), true);
  const len = ev(`${A}.plen`);
  assert.ok(len >= 1 && len <= 7);
  ev(`S.day=${p}+${len};calDay(S.day)`);
  assert.ok(ev(`${A}.patch`) >= p + len + 20, 'the next one is rolled once it has run its days');
  assert.deepEqual(errors, []);
});

test('patches run 1 to 7 days, mostly two; releases, sales and patches peak on day one, tournaments stay flat', () => {
  const { ev, errors } = load();
  start(ev, ['burst']);
  const n = JSON.parse(ev("const n=[0,0,0,0,0,0,0,0];for(let i=0;i<4000;i++)n[calPlen({name:'Studio '+i,city:'fra',since:i%97,patch:400+i})]++;JSON.stringify(n)"));
  assert.equal(n[0], 0);
  assert.ok(n[2] > n[1] && n[2] > n[3] && n[1] > n[5] && n[7] > 0, `two days most often, a week now and then: ${n}`);
  assert.ok(n[1] > 600 && n[1] < 1000, `about one patch in five is a single day: ${n[1]}`);
  const a = sign(ev, 'game', 'fra'), A = `S.biz.find(x=>x.id==='${a}')`;
  // A three-day patch on a day without a planned game event: each day keeps 60% of the one before, then it is over.
  const q = ev(`let q=dayOf(2,2,1);while([0,1,2,3].some(i=>calLive(q+i).some(e=>e.k==='game')))q++;${A}.patch=q;${A}.plen=3;q`);
  const s = JSON.parse(ev(`JSON.stringify([0,1,2,3].map(i=>calStrength(${A},${q}+i)))`));
  assert.ok(s[0] > s[1] && s[1] > s[2] && s[2] > 0 && s[3] === 0, `${s}`);
  assert.ok(Math.abs(s[1] / s[0] - 0.6) < 1e-9);
  // A planned sale fades the same way; a tournament (no final that day) does not.
  const shape = (id, k) => JSON.parse(ev(`const e=calYear(2).find(x=>x.id==='${id}@2');JSON.stringify([calF(e,e.from),calF(e,e.from+3)])`));
  const [s0, s3] = shape('steamsum'), [t0, t3] = shape('hoops');
  assert.ok(s3 < s0 && t3 === t0, `sale ${s0}→${s3}, tournament ${t0}→${t3}`);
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

test('the NOC tab counts customer burst days and those carried in full, with the option only', () => {
  const { ev, errors } = load();
  start(ev, 2);
  ev('BD=[S.day+1]'); day(ev);
  ev('BD=[S.day+1]'); day(ev, 0.3);
  assert.deepEqual(JSON.parse(ev('JSON.stringify([S.stats.bursts,S.stats.burstOk])')), [4, 3], 'two customers on two days, one of them dropped once');
  ev("ACT.leftTab({t:'noc'});renderAll()");
  assert.match(ev('document.body.innerHTML'), /Customer burst days so far<\/span><b>4<\/b>/);
  ev("beginGame('Plain','fra',{mode:'normal',preset:'oncall',rules:{mods:[]}});if(UI.pendGame)ACT.pitchSkip();ACT.leftTab({t:'noc'});renderAll()");
  assert.doesNotMatch(ev('document.body.innerHTML'), /Customer burst days so far/);
  assert.equal(ev('S.stats.bursts===undefined&&S.stats.burstOk===undefined'), true);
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
(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

// Frankfurt with the Burst option and 400G of transit, money and level for the desk, nothing breaking, no offers but the ones a test puts in.
const start = (ev) => ev("beginGame('Burst','fra',{mode:'normal',preset:'oncall',rules:{mods:['burst']}});if(UI.pendGame)ACT.pitchSkip();S.cash=1e9;S.lvl=3;S.nextFail=S.nextEvent=1e9;S.offers=[];S.pops.fra.rgen=3;ACT.buyTransit({city:'fra',net:'lvl',tier:3});compute()");
// A burstable offer at Frankfurt: a 50G commit, and a port that sells x times the POP's room out tonight.
const offer = (ev, id, x) => ev(`S.offers.push({id:'${id}',city:'fra',city2:null,name:'${id}',type:'burst',bw:50,port:50+Math.round(obRoom('fra')*${x}),rate:40,brate:60,why:'sport',base:0.7,reqs:[],exp:S.day+40})`);
const hire = (ev, who) => ev(`if(slP()){ACT.salesFire();ACT.salesFire();}ACT.salesHire({id:'${who}'});closeModal();if(!S.slAuto.on)ACT.salesAuto();closeModal()`);
const desk = (ev) => ev('slAutoDay(S.day)');

test('overbooking at a POP: up when a burstable customer is signed, down the day after a transit port is added', () => {
  const { ev, errors } = load();
  start(ev);
  const room = ev("obRoom('fra')");
  assert.ok(room > 0, 'a POP with transit has room out');
  assert.equal(ev("obRatio('fra')"), 0, 'nothing sold');
  offer(ev, 'b1', 0.5);
  assert.ok(Math.abs(ev("obRatio('fra',S.offers[0])") - 0.5) < 0.01, 'what the offer would do');
  ev("ACT.accept({id:'b1'})");
  const r1 = ev("obRatio('fra')");
  assert.ok(Math.abs(r1 - 0.5) < 0.01, `signed: ${r1}`);
  // The city panel says it, for a POP with burstable customers.
  ev("UI.tab='cust'");
  assert.match(ev("cityPanel('fra')"), /Burst room sold \/ room out tonight<\/span><b>[^<]+ · 0\.5×/);
  ev("const n=NETS.find(n=>sellsAt(n,'fra')&&!S.transit.some(t=>t.net===n.id));ACT.buyTransit({city:'fra',net:n.id,tier:3});compute()");
  assert.equal(ev('S.transit.length'), 2);
  assert.equal(ev("obRoom('fra')"), room, 'worked out once a day');
  ev('S.day++;compute()');
  assert.ok(ev("obRoom('fra')") > room && ev("obRatio('fra')") < r1, 'more room the next day, less overbooked');
  assert.deepEqual(errors, []);
});

test('the desk\'s limit: the engineer leaves an offer the shark signs, and the shark leaves it at a 1× override', () => {
  const { ev, errors } = load();
  start(ev);
  hire(ev, 'eng');
  offer(ev, 'b1', 1.8);
  // The offer card says what it would do, and that it waits for the player.
  const card = ev("offersHere('fra')");
  assert.match(card, /Overbooking at Frankfurt: 0× now, 1\.8× if signed \(limit 1×\)/);
  assert.match(card, /leaves this one to you/);
  desk(ev);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.offers.map(o=>o.id))')), ['b1'], 'the engineer leaves it for the player');
  hire(ev, 'shark');
  ev('S.day++'); desk(ev);
  assert.equal(ev("S.biz.some(b=>b.id==='b1')"), true, 'the shark signs it');
  offer(ev, 'b2', 0.3);
  ev('ACT.salesOb()');
  assert.equal(ev('obLimit()'), 1);
  ev('S.day++'); desk(ev);
  assert.deepEqual(JSON.parse(ev('JSON.stringify(S.offers.map(o=>o.id))')), ['b2'], 'over your 1×, the shark leaves it too');
  // The player is never blocked: signed by hand, whatever the limit.
  ev("ACT.accept({id:'b2'})");
  assert.equal(ev("S.biz.some(b=>b.id==='b2')"), true);
  assert.deepEqual(errors, []);
});

test('the shark dresses a burstable offer up with a bigger port, never a bigger commit', () => {
  const { ev, errors } = load();
  start(ev);
  hire(ev, 'shark');
  ev("S.offers.push({id:'b1',city:'fra',city2:null,name:'b1',type:'burst',bw:100,port:150,rate:40,brate:60,why:'shop',base:0.7,reqs:[],exp:S.day+40},{id:'b2',city:'fra',city2:null,name:'b2',type:'burst',bw:100,port:800,rate:40,brate:60,why:'shop',base:0.7,reqs:[],exp:S.day+40});salesShape(0)");
  const o = JSON.parse(ev('JSON.stringify(S.offers.map(o=>[o.bw,o.port,o.rate,o.brate,o.by]))'));
  assert.deepEqual(o, [[100, 200, 50, 75, 'shark'], [100, 800, 50, 75, 'shark']], 'one port step up (none above 8×), both prices a quarter dearer');
  assert.deepEqual(errors, []);
});

test('the overbooking override: steps through every value and back, kept in a save, junk removed, only with the option', () => {
  const { ev, errors } = load();
  start(ev);
  hire(ev, 'shark');
  ev('salesModal()');
  assert.match(ev("document.getElementById('modalCard').innerHTML"), /data-act="salesOb"[^>]*>Overbooking: <b>[^<]+ decides \(2\.5×\)<\/b>/);
  const seen = JSON.parse(ev('JSON.stringify([0,1,2,3,4,5].map(()=>{ACT.salesOb();return [S.slAuto.ob??null,obLimit()];}))'));
  assert.deepEqual(seen, [[1, 1], [1.5, 1.5], [2, 2], [3, 3], [5, 5], [null, 2.5]]);
  ev('ACT.salesOb();ACT.salesOb();ACT.salesOb();ACT.salesOb();S=migrate(JSON.parse(JSON.stringify(S)))');
  assert.equal(ev('S.slAuto.ob'), 3, 'kept in a save');
  for (const junk of ['4', "'lots'", '-1', '0', 'null']) assert.equal(ev(`S.slAuto.ob=${junk};S=migrate(JSON.parse(JSON.stringify(S)));'ob' in S.slAuto`), false, junk);
  ev("S.rules.mods=[];ACT.salesOb();salesModal()");
  assert.equal(ev("'ob' in S.slAuto"), false, 'nothing to set without the option');
  assert.equal(ev("!!document.querySelector('#modalCard [data-act=\"salesOb\"]')"), false);
  assert.deepEqual(errors, []);
});

test('the MCP schema lists the override', () => {
  const a = load({ agent: true });
  assert.match(a.ev("TUBES.call('schema',{section:'commands'}).salesOb.doc"), /overbooking limit/);
});
})();
