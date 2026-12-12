#!/usr/bin/env node
/* A Wholesale game, timed day by day: 40 POPs with broadband, a backbone, transit, exchange ports under a Selective
   policy and PNIs, and about 30 named networks buying transit from it. It plays 400 days to settle (not timed), then
   two simulated years, and prints what a day costs (mean, median, p95, slowest) and the whole run, in ms. Seeded: one
   commit always plays the same game, and the script checks it (every run must end with the same fingerprint).
     node scripts/perf-wholesale.js                        time this checkout
     node scripts/perf-wholesale.js --base-ref REF         and that commit (one with Wholesale), a day each in turn
     [--runs 7] [--days 730] [--custs 30] [--md FILE] [--json FILE]
   Two pages in one process run about a tenth slower than one alone: compare the two columns of one run, never a
   number with another run's or another machine's.
   The player is the simplest one: it signs transit prospects while it has fewer customers than --custs and answers
   nothing else, through the game's own actions, so the script runs unchanged as the market grows. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { load } = require('../tests/harness');
const page = require('./lib/page');
const { mannWhitneyP } = require('./perf-stats');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const RUNS = +opt('--runs', 7), DAYS = +opt('--days', 730), CUSTS = +opt('--custs', 30), WARM = 400;
const REF = opt('--base-ref', null);
const BASE = REF && (() => { const f = path.join(os.tmpdir(), `tubes-base-${process.pid}.html`); fs.writeFileSync(f, page.assembleRef(REF)); return f; })();
const LOAD = os.loadavg()[0];   // the machine's, to tell a busy box from a slow game

// The network, built like the big-network fixture's (scripts/perf-fixture.js): the 40 biggest cities with broadband, a
// backbone, transit, exchange ports and PNIs. A calm world (the game's own "nothing ever breaks"), so a day is the
// market's and the routing's, not an outage's.
const BUILD = String.raw`(()=>{UI.pitched=true;beginGame('Wholesale','fra',{mode:'normal',preset:'oncall',rules:{mods:['wholesale'],chaos:'none'}});if(UI.pendGame)ACT.pitchSkip();closeModal();
  S.cash=1e13;S.lvl=LEVELS.length;S.won=true;for(const g of GOALS)S.done[g.id]=0;S.tut=null;UI.speed=0;
  const top=RG.findIndex(r=>r.lvl===LEVELS.length&&r.maxP===PORT.length-1);
  const cs=ALLC.filter(c=>!CITY[c].ixOnly&&!CITY[c].cn).sort((a,b)=>CITY[b].P-CITY[a].P||(a<b?-1:1)).slice(0,40);
  for(const c of cs){if(!S.pops[c])ACT.buildPop({city:c});const p=S.pops[c];if(!p)continue;p.rgen=top>=0?top:RG.length-1;p.routers=RMAX;if(!p.bb)ACT.launchBB({city:c});}
  const pops=Object.keys(S.pops),T=PORT.length-1;
  // Every POP to its three nearest neighbours and to one further down the list, on the biggest wave the cable carries.
  const L=(a,b)=>{for(let t=T;t>0;t--){if(a===b||pairLinks(a,b).length)return;UI.pending=null;UI.via=null;UI.lmode='wave';UI.route='diverse';try{openLinkModal(a,b);ACT.buildLink({tier:t});}catch(e){}closeModal();}};
  for(const a of pops)for(const b of pops.filter(b=>b!==a).sort((x,y)=>kmBetween(a,x)-kmBetween(a,y)||(x<y?-1:1)).slice(0,3))L(a,b);
  pops.forEach((a,i)=>L(a,pops[(i+7)%pops.length]));
  for(const l of S.links)l.ready=0;
  // Transit from two carriers in every city, a port with a route server on every exchange.
  for(const c of pops)for(const t of NETS.filter(n=>n.price&&sellsAt(n,c)&&(n.type==='t1'||n.type==='t2')).slice(0,2))ACT.buyTransit({city:c,net:t.id,tier:T});
  for(const c of pops)for(const x of ixIdsIn(c)){try{ACT.buyIx({city:x,tier:T,signed:true});}catch(e){}closeModal();if(S.ixp[x]!==undefined&&!S.rs[x])ACT.rs({city:x});}
  compute();
  // Selective with the highest bar: the small networks are turned away at the exchanges, so they can buy. The deepest rule.
  ACT.peerPol({p:'selective',bar:TX_BAR.length-1,ok:true});closeModal();ACT.txCut({i:TX_CUT.length-1});
  // PNIs with the content networks in the dozen biggest cities.
  for(const c of pops.slice(0,12))for(const n of NETS.filter(n=>n.type==='cdn'&&n.pops.includes(c)).slice(0,4)){ACT.pni({city:c,net:n.id,tier:T});closeModal();}
  compute();
})()`;
// One day: the player's turn (not timed), then the day. Returns the day's ms.
const DAY = (n) => String.raw`(()=>{for(const o of S.offers.slice())if(o.type==='tcust'&&txCusts().length<${n})ACT.accept({id:o.id});closeModal();
  const t=performance.now();dayTick();return performance.now()-t;})()`;
const SHAPE = "JSON.stringify({pops:Object.keys(S.pops).length,links:S.links.length,transit:S.transit.length,ix:Object.keys(S.ixp).length,sessions:R.sessions,pni:S.pni.length,served:Math.round(R.served),custs:txCusts().length})";
// What the game came to: the same on every run of one commit, or the runs did not play the same game.
const PRINT = "hstr(JSON.stringify([S.day,S.biz.map(b=>[b.net,b.city,b.bw,b.rate]),S.offers.length,Math.round(R.served),Math.round(R.revMo),Math.round(R.costMo)])).toString(36)";
const NETS_NOW = "txCusts().map(b=>b.net).join()";

function game(file, what) {
  const { ev, dom, errors } = load({ file, seed: 4242 });
  if (ev("typeof txOn!=='function'")) { console.error(`${what} has no Wholesale mode: pick a commit that has it.`); process.exit(1); }
  ev(BUILD);
  for (let d = 0; d < WARM; d++) ev(DAY(CUSTS));
  const g = { errors, ms: [], n: [], signed: 0, lost: 0 };
  let had = ev(NETS_NOW).split(',').filter(Boolean);
  g.day = () => {
    g.ms.push(ev(DAY(CUSTS)));
    const now = ev(NETS_NOW).split(',').filter(Boolean);
    g.signed += now.filter((x) => !had.includes(x)).length; g.lost += had.filter((x) => !now.includes(x)).length; g.n.push(now.length); had = now;
  };
  g.end = () => { ev('compute()'); g.shape = JSON.parse(ev(SHAPE)); g.print = ev(PRINT); dom.window.close(); };
  return g;
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const stats = (ms) => { const s = [...ms].sort((a, b) => a - b); return { mean: sum(ms) / ms.length, median: median(ms), p95: s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)], max: s[s.length - 1], total: sum(ms) }; };

const res = { head: [], base: [] };
for (let r = 0; r < RUNS; r++) {
  // Both versions play their own game side by side, a day each in turn, so a busy machine slows them equally.
  const gs = [['head', game(null, 'This checkout')]]; if (BASE) gs.push(['base', game(BASE, REF)]);
  for (let d = 0; d < DAYS; d++) for (const [, g] of d % 2 ? [...gs].reverse() : gs) g.day();
  for (const [k, g] of gs) { g.end(); res[k].push({ ...stats(g.ms), custs: { min: Math.min(...g.n), mean: sum(g.n) / g.n.length, max: Math.max(...g.n), signed: g.signed, lost: g.lost }, shape: g.shape, print: g.print, errors: g.errors }); }
}
if (BASE) fs.rmSync(BASE, { force: true });

const ROWS = [['mean', 'A day, mean'], ['median', 'A day, median'], ['p95', 'A day, 95th percentile'], ['max', 'A day, the slowest'], ['total', `All ${DAYS} days`]];
const ms = (x) => x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2);
const of = (k, row) => res[k].map((r) => r[row]);
const cell = (k, row) => { const a = of(k, row); return `${ms(median(a))} (${ms(Math.min(...a))}–${ms(Math.max(...a))})`; };
const same = (k) => new Set(res[k].map((r) => r.print)).size === 1;
const about = (k) => { const { shape: s, custs: c } = res[k][0]; return `${s.pops} POPs · ${s.links} links · ${s.transit} transit ports · ${s.ix} IX ports · ${s.sessions} sessions · ${s.pni} PNIs · ${s.served} Gbps served · ${c.min}–${c.max} transit customers (${c.mean.toFixed(1)} on average, ${c.signed} signed and ${c.lost} lost on the way)`; };
const prints = (k) => same(k) ? `the same game in every run (${res[k][0].print})` : `⚠️ not the same game in every run (${res[k].map((r) => r.print).join(', ')})`;
// The verdict of perf-bench.js: 15% or more, and the runs say it is real.
const verdict = (h, b, p) => p >= 0.01 || Math.abs(h / (b || 1e-9) - 1) < 0.15 ? '≈' : h > b ? (h >= b * 1.5 ? '🔴 slower' : '⚠️ slower') : '🟢 faster';
let md = `## A Wholesale game, ${DAYS} days\n\nMilliseconds in jsdom: the median of ${RUNS} runs (the lowest–the highest). Load average: ${LOAD.toFixed(1)} at the start, ${os.loadavg()[0].toFixed(1)} at the end.\n\n`;
md += BASE ? `| What | Base (${REF}) | This checkout | Change | p | |\n|---|--:|--:|--:|--:|---|\n` : '| What | Time |\n|---|--:|\n';
for (const [row, label] of ROWS) {
  if (!BASE) { md += `| ${label} | ${cell('head', row)} |\n`; continue; }
  const h = median(of('head', row)), b = median(of('base', row)), p = mannWhitneyP(of('head', row), of('base', row));
  md += `| ${label} | ${cell('base', row)} | ${cell('head', row)} | ${h >= b ? '+' : ''}${((h - b) / (b || 1e-9) * 100).toFixed(0)}% | ${p < 0.001 ? '<0.001' : p.toFixed(p < 0.1 ? 3 : 2)} | ${verdict(h, b, p)} |\n`;
}
md += `\nThis checkout: ${about('head')}; ${prints('head')}.\n`;
if (BASE) md += `\nThe base: ${about('base')}; ${prints('base')}.\n`;
const errs = [...new Set([...res.head, ...res.base].flatMap((r) => r.errors))];
if (errs.length) md += `\n⚠️ Page errors:\n\n${errs.slice(0, 5).map((e) => '- `' + String(e).slice(0, 200).replace(/`/g, "'") + '`').join('\n')}\n`;

console.log(md);
if (opt('--md', null)) fs.writeFileSync(opt('--md', null), md);
if (opt('--json', null)) fs.writeFileSync(opt('--json', null), JSON.stringify({ runs: RUNS, days: DAYS, custs: CUSTS, ref: REF, load: LOAD, head: res.head, base: BASE ? res.base : null }, null, 2));
if (errs.length || !same('head')) process.exit(1);
