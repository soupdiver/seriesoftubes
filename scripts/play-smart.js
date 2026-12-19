#!/usr/bin/env node
/* A careful scripted player for a Wholesale + Real optics game, through an MCP server over HTTP (scripts/mcp.js --http,
   headless or --browser). It plays the loaded game a week at a time, the way its owner builds:
   - capacity from rented spectrum (orderSpec, then optics) or an IRU of dark fiber (orderDf, then optics), never a new
     leased wave; a leased wave only goes a size up where nobody sells dark fiber or spectrum (most subsea routes);
   - every POP served: a city under 97% gets its bottleneck fixed, cheapest first: its routers (a second router, then
     the owner's model), a full link into it (more optics on the spectrum or fiber already there, else the cheaper of a
     spectrum lease and an IRU over a year), its transit (a LAG member, or a port where it has none);
   - the market: peering requests yes from 1 Gbps, PNI requests yes (a router where ports run out), transit prospects
     signed where the city has the room, haggles matched up to 15% off, met halfway up to 30%, let go beyond;
   - a leased wave into a city is replaced by spectrum or an IRU where one is sold, and handed back once that is lit;
   - once or twice a year a new city where it pays (a big city near a POP over land): spectrum or IRU, the POP, the
     owner's router, broadband, transit, every exchange with its route server;
   - a cash floor (--floor), below which it only answers the market.
   Every action is logged with its reason, every market event as it is seen, and a summary every --every weeks.
   Reach is planned from a copy of the game's Real optics table (REACH below); the game decides: every order is quoted
   (dryRun) or read off the game's own link window first, and optics go in only where the link panel offers them.
     node scripts/play-smart.js [URL=http://127.0.0.1:7781/mcp] [--weeks 52] [--every 13] [--floor 2000000]
       [--expand 8,30] (weeks to try a new city) [--log FILE] (also write the log there)
       [--debug FILE] (every line of the game's own log, as it came)
   A token: SOT_MCP_TOKEN=… (sent as Authorization: Bearer).
   Long games from the start, in this process (the jsdom harness, the same agent facade the server serves), with one
   record a game year (scripts/lib/sim-year.js) written to --json as it goes:
     node scripts/play-smart.js --new fra,7,broker,wholesale+optics,selective --years 15 [--json FILE] [--log FILE]
   (home, seed, charter global or broker, the game's mods joined by +, peering policy). From the start it also outfits
   home (broadband, transit, every exchange), hires the NOC intern, takes a bank loan when cash runs out, signs the
   classic offers it can pay for, grows every --grow weeks (default 2) up to --max-pops POPs (default 60), over the sea
   by a leased wave once no city is left on its own land, and keeps its cash floor at 1.5 months of costs.
   A Cable broker (charter broker) plays glass instead: it turns the capacity market on for every product, digs its own
   fiber where carriers want the most capacity for the money (the game's own route values), lights it with
   transponders and more where buyers ask, buys consortium seats and later its own subsea cables when it is rich, takes
   carriers' capacity deals it can deliver, and has broadband only at home and in the world's biggest cities; while its
   own cables land on fewer than five continents (Glass Baron), a cable to a new continent comes first.
   Both play for Tier 1 (--aim t1, the default; --aim t2 or t3 never chases it and keeps buying transit): once the Tier
   1 club lets them in, PNIs with every Tier 1 at every shared POP (and the intern's PNI orders), then peering or a PNI
   with every network only transit reaches (a POP where one is), then transit cancelled city by city: a city on a
   single link gets a second one first, its PNIs and links must have room for its transit traffic (augments first),
   and each cut is watched two weeks and put back where service fell. In Wholesale it keeps content under 17% of its
   traffic (restrictive Tier 1s depeer past 2:1), skipping content customers and content networks' transit. */
const fs = require('node:fs');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const URL_ = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--'))) || 'http://127.0.0.1:7781/mcp';
const NEW = opt('--new', null), YEARS = +opt('--years', 0), JSON_OUT = opt('--json', null);
const WEEKS = YEARS ? Math.ceil(YEARS * 365 / 7) + 1 : +opt('--weeks', 52), EVERY = +opt('--every', NEW ? 52 : 13), FLOOR = +opt('--floor', NEW ? 60000 : 2e6);
const GROW = +opt('--grow', NEW ? 2 : 0), MAXPOPS = +opt('--max-pops', 80);
const EXPAND = opt('--expand', '8,30').split(',').filter(Boolean).map(Number), LOG = opt('--log', null);
const DEBUG = opt('--debug', null); // a file for every line of the game's log, as it came
const SAVES = opt('--saves', null); // --new: a directory for a save at every year's end (DIR/yN.json), to look into later
const SERVED_OK = 0.97;

/* ---------- MCP over HTTP ---------- */
const H = { 'content-type': 'application/json', accept: 'application/json, text/event-stream',
  ...(process.env.SOT_MCP_TOKEN ? { authorization: 'Bearer ' + process.env.SOT_MCP_TOKEN } : {}) };
let sid = null, idn = 1;
async function rpc(method, params) {
  const r = await fetch(URL_, { method: 'POST', headers: { ...H, ...(sid ? { 'mcp-session-id': sid } : {}) }, body: JSON.stringify({ jsonrpc: '2.0', id: idn++, method, params }) });
  if (!sid) sid = r.headers.get('mcp-session-id');
  const t = await r.text(), line = t.split('\n').filter(l => l.startsWith('data:')).pop();
  return line ? JSON.parse(line.slice(5)) : (t ? JSON.parse(t) : null);
}
// A tool's JSON result; a tool error comes back as {error}, never thrown, so one refusal does not end the year.
let PAGE = null; // --new: the page in this process, {ev, js}
async function call(name, args = {}) {
  if (PAGE) {
    try { PAGE.w.__a = JSON.parse(JSON.stringify(args)); const t = PAGE.ev(`JSON.stringify(TUBES.call(${JSON.stringify(name)},__a))`); return t ? JSON.parse(t) : {}; }
    catch (e) { return { error: String(e.message || e).slice(0, 400) }; }
  }
  const m = await rpc('tools/call', { name, arguments: args });
  if (m.error) return { error: JSON.stringify(m.error) };
  const txt = (m.result.content || []).map(c => c.text).join('\n');
  if (m.result.isError) return { error: txt };
  try { return JSON.parse(txt); } catch { return { error: txt }; }
}
const st = path => call('state', { path });
const arr = x => (Array.isArray(x) ? x : []); // a path the build has not got (the base game's tx) reads as nothing
const res = path => call('results', { path });
const quote = async (action, args) => { const r = await call('act', { action, args, dryRun: true }); return r.quote || { blocked: [r.error || r.outcome] }; };

/* ---------- the log ---------- */
let week = 0, today = 0;
const out = LOG ? fs.createWriteStream(LOG) : null;
const say = s => { console.log(s); if (out) out.write(s + '\n'); };
// With --new and a log file, the moves go to the file only; the console gets the summaries.
const note = (s) => { const t = `W${String(week).padStart(2)} ${dateOf(today)}  ${s}`; if (NEW && out) out.write(t + '\n'); else say(t); };
let dateOf = d => 'day ' + d;
const k$ = x => (Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : Math.abs(x) >= 1000 ? Math.round(x / 1000) + 'k' : String(Math.round(x)));
const pct = x => Math.round(x * 100) + '%';

// What every action did, kept for the summary.
const TALLY = {};
const tally = k => { TALLY[k] = (TALLY[k] || 0) + 1; };
let SPENT = 0, ACTS = 0; // ACTS: actions applied since the last game year closed
// Run an action and say why. Applied: the money it took is counted; anything else is logged with the game's words.
async function act(action, args, why) {
  const r = await call('act', { action, args });
  const ok = r.outcome === 'applied';
  const said = (r.toasts || []).map(t => String(t).replace(/<[^>]+>/g, '')).join(' / ').slice(0, 200);
  if (ok) { SPENT += r.charged || 0; tally(action); ACTS++; if (NEW) TALLY_Y[action] = (TALLY_Y[action] || 0) + 1; }
  if (why !== null) note(`${ok ? 'DO ' : 'NO '} ${action} ${JSON.stringify(args)}${r.charged ? ` $${k$(r.charged)}` : ''}: ${why}${ok ? '' : ` -> ${r.outcome || ''} ${said || r.error || ''}`.slice(0, 260)}`);
  if (r.outcome === 'decision') await answerDecision(r, action);
  return { ok, r, said };
}
// A window that asks a question after a move of ours (an exchange's personalised quote, say): take the first offer
// that is not a way out, else close it.
async function answerDecision(r, action) {
  const d = r.decision || {}, o = (d.options || []).find(x => x.act && !/close|decline|cancel|no$/i.test(x.act));
  if (o) { const a = await call('act', { action: o.act, args: o.args || {} }); note(`     ${action} asked a question; answered ${o.act} -> ${a.outcome}`); }
  else await call('act', { action: 'closeModal', args: {} });
}

/* ---------- the game's tables and today's picture ---------- */
let OPT, DF_SYS, RG, PORT, NETN = {}, CITY = {};
// Real optics reach on land, km per mode (src/game/10-catalog/60-reach-and-subsea.js, REACH_RW). For planning only.
const REACH = { zr4: [[400, 800], [300, 1500], [200, 3000]], zr8: [[800, 600], [600, 1200], [400, 2000], [200, 3600]],
  tp16: [[1600, 1500], [1200, 3000], [800, 5500], [400, 12000]], tp32: [[3200, 600], [1600, 1500], [1200, 3000], [800, 5500], [400, 12000]] };
REACH.tp16k = REACH.tp16;
// The speed an optic runs at over a span on a line system: alien waves (another vendor's transponder on a closed
// system) reach 0.85 as far, subsea 1.5 times, each system its reachX.
function modeG(o, km, sys, sub) {
  const O = OPT[o], Y = DF_SYS[sys] || {}, al = !O.open && !Y.open && O.v !== Y.v;
  const x = (Y.reachX || 1) * (al ? 0.85 : 1);
  for (const [g, r] of REACH[o] || O.modes) if (km <= Math.round(Math.round(r * (sub ? 1.5 : 1)) * x)) return g;
  return 0;
}
const capG = s => { const m = /([\d.,]+)\s*([GT])/.exec(s || ''); return m ? parseFloat(m[1].replace(',', '.')) * (m[2] === 'T' ? 1000 : 1) : 0; };

let G = {}; // today: status, links, pops, transit, results, link use
async function look() {
  const [s, links, pops, transit, dem, srv, nl, nc, useT, hs] = await Promise.all([call('status'), st('links'), st('pops'), st('transit'),
    res('cityDem'), res('citySrv'), res('nodeLoad'), res('nodeCap'), res('useT'), call('hot_spots', { limit: 500 })]);
  const use = {};
  for (const l of hs.links || []) use[l.id] = { cap: capG(l.capacity), used: l.usedGbps, util: (l.util || 0) / 100, down: l.down };
  today = s.day; dateOf = () => s.date;
  G = { s, links, pops, transit, dem, srv, nl, nc, useT: useT || {}, use };
}
const served = c => (G.dem[c] > 0.5 ? (G.srv[c] || 0) / G.dem[c] : 1);
const rtrUse = c => (G.nl[c] || 0) / Math.max(1, G.nc[c] || 1);
const linksAt = c => G.links.filter(l => l.a === c || l.b === c);
const pairOf = (l, c) => (l.a === c ? l.b : l.a);
const tUse = t => (G.useT[t.id] || 0) / (PORT[t.tier].g * (t.n || 1) * ((t.n || 1) > 1 ? 0.95 : 1));
const cash = () => G.s.cash;
// The floor: --floor, and from the start never under 1.5 months of running costs.
const floor = () => (NEW ? Math.max(FLOOR, 1.5 * ((G.s.monthly || {}).cost || 0)) : FLOOR);
const canSpend = x => cash() - x >= floor();
const ixCity = x => String(x).split('~')[0];

/* ---------- routers ---------- */
// The owner's model: the NOC intern's router order when it names one, else the next class up.
let MODEL = null;
async function routerUp(c, why, cls = -1) {
  const p = await st('pops.' + c); if (!p || p.error) return false;
  const rt = p.routers || 1, g = p.rgen || 0;
  // cls: a port class the routers must reach (for optics); otherwise more forwarding.
  if (cls >= 0 && RG[g].cls >= cls) return false;
  // The owner's model, by a rolling swap: a swap with one router takes the POP down, so a second router comes first
  // (unless nothing runs there yet).
  if (MODEL != null && g !== MODEL && RG[MODEL].cap > RG[g].cap && RG[MODEL].cls >= cls) {
    if (rt === 1 && G.dem[c] > 0) { const q = await quote('addRouter', { city: c }); if (!q.blocked.length && canSpend(q.setup)) await act('addRouter', { city: c }, `${why}; a second router first, so the swap is rolling`); }
    const q = await quote('upRouter', { city: c, g: MODEL });
    if (!q.blocked.length && canSpend(q.setup)) { const a = await act('upRouter', { city: c, g: MODEL }, `${why}; to ${RG[MODEL].n}`); if (a.ok) return true; }
  }
  if (cls >= 0) {
    if (MODEL != null || !NEW) return false;
    // From the start, before the intern names a model: the next class up, one swap a day, until the optics fit.
    const q = await quote('upRouter', { city: c });
    return !q.blocked.length && canSpend(q.setup) && (await act('upRouter', { city: c }, `${why}; the next class up`)).ok;
  }
  const q = await quote('addRouter', { city: c });
  if (!q.blocked.length && canSpend(q.setup)) return (await act('addRouter', { city: c }, why)).ok;
  return false;
}

/* ---------- link capacity ---------- */
// The optics the game's link window offers on a link (its + buttons that are not greyed out).
async function offered(id) {
  const p = await call('panel', { link: id });
  const b = ((p.screen || p).buttons || []).filter(x => x.act === 'addCh' && x.args && x.args.id === id && !x.disabled).map(x => x.args.o);
  await call('act', { action: 'closePanel', args: {} });
  return b;
}
// Light more channels, up to need Gbps, of the optic that gives the most Gbps for the money among those the link panel
// offers. None offered at all: the routers at its ends may be too small for coherent optics (400G ports for 400ZR+).
// tp: transponders only where the panel offers any (a broker's managed waves ride them, never a router's pluggable).
async function light(l, need, why, tp = false) {
  let os = await offered(l.id);
  if (!os.length) { let up = false; for (const c of [l.a, l.b]) up = (await routerUp(c, `routers that take optics on ${l.a}-${l.b}`, tp ? 2 : 1)) || up; if (up) os = await offered(l.id); }
  os = os.map(o => ({ o, g: modeG(o, Math.ceil(l.km / ((l.regen | 0) + 1)), l.sys, l.sub) })).filter(x => x.g > 0);
  if (tp && !os.some(x => OPT[x.o].sys === 'roadm')) {
    // No transponder fits the routers yet: a class up at each end (one swap a day), and the fiber waits for them.
    let up = false; for (const c of [l.a, l.b]) up = (await routerUp(c, `routers that take transponders on ${l.a}-${l.b}`, 2)) || up;
    if (up) os = (await offered(l.id)).map(o => ({ o, g: modeG(o, Math.ceil(l.km / ((l.regen | 0) + 1)), l.sys, l.sub) })).filter(x => x.g > 0);
  }
  if (tp) os = os.filter(x => OPT[x.o].sys === 'roadm');
  if (!os.length) return 0;
  os.sort((a, b) => b.g / OPT[b.o].cost - a.g / OPT[a.o].cost || b.g - a.g);
  const { o, g } = os[0];
  const n = Math.max(1, Math.min(8, Math.ceil(need / g)));
  let got = 0;
  for (let i = 0; i < n; i++) {
    const q = await quote('addCh', { id: l.id, o });
    if (!canSpend(q.setup || 0)) break;
    let a = await act('addCh', { id: l.id, o }, `${why} (+${g}G ${OPT[o].n})`);
    if (!a.ok && /rout|ルーター|라우터|port/i.test(a.said)) { let up = false; for (const c of [l.a, l.b]) up = (await routerUp(c, `router ports for optics on ${l.a}-${l.b}`)) || up; if (up) a = await act('addCh', { id: l.id, o }, 'again, after the router'); }
    if (!a.ok) break;
    got += g;
    if (i + 1 < n && !(await offered(l.id)).includes(o)) break;
  }
  return got;
}
// What the link window says about a new route: km, whether dark fiber and spectrum are sold, and what optics fit in
// 16 blocks of spectrum ({o: count}). The window is the game's own, closed again afterwards.
async function routeInfo(a, b) {
  const r = await call('open_link', { from: a, to: b });
  const sc = r.screen || {};
  if (r.error || !sc.text) return null;
  const km = +((/([\d.,]+)\s*km/.exec(sc.text) || [])[1] || '0').replace(/[.,]/g, '');
  const btn = (act, f) => (sc.buttons || []).find(x => x.act === act && (!f || f(x.args || {})));
  let df = btn('dfMode', x => x.m === 'df'), info = { km, df: false, spec: false, fits: {} };
  if (df && !df.disabled) {
    const r2 = await call('click', { button: df.n }), s2 = r2.screen || {};
    info.df = !!(s2.buttons || []).find(x => x.act === 'orderDf' && !x.disabled) || !!(s2.buttons || []).find(x => x.act === 'dfSrc' && x.args.v === 'lease');
    const sp = (s2.buttons || []).find(x => x.act === 'dfSrc' && x.args.v === 'spec');
    if (sp) {
      const r3 = await call('click', { button: sp.n }), b16 = ((r3.screen || {}).buttons || []).find(x => x.act === 'rsPick' && x.args.n === 16);
      const r4 = b16 ? await call('click', { button: b16.n }) : r3, t = (r4.screen || {}).text || '';
      for (const o in OPT) { const m = new RegExp(OPT[o].n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?: 👽)?\\s+(\\d+) ×').exec(t); if (m) info.fits[o] = +m[1]; }
      const b4 = ((r4.screen || {}).buttons || []).find(x => x.act === 'rsPick' && x.args.n === 4); if (b4) await call('click', { button: b4.n });
      info.spec = true;
    }
  }
  await call('act', { action: 'closeModal', args: {} });
  return info;
}
// The plan for an IRU on a land route of km: the fixed mux and 400ZR+ where they run at full speed, else C+L and
// WaveMagic 1.6T (Sienna on Sienna: no alien penalty).
const iruPlan = km => (km <= 800 ? { sys: 'lite', o: 'zr4' } : { sys: 'cl', o: 'tp16' });
const PEND = {}; // pair or city -> day until which a fix is on its way
const NEWL = {}; // link id -> the Gbps it was ordered for, until its optics carry that
const pairKey = (a, b) => [a, b].sort().join('-');
// A new spectrum lease or IRU from a to b for need Gbps: the cheaper over a year (rent, setup and optics), lit at once.
const NOSALE = new Map(); // pair -> day until which neither dark fiber nor spectrum is sold there (asked again half a year on: a level opens them)
async function newGlass(a, b, need, why) {
  if (NOSALE.get(pairKey(a, b)) > today) return { none: true };
  const info = await routeInfo(a, b);
  if (!info) { note(`WAIT ${a}-${b}: the link window could not be read (a window of the player's in the way?)`); return { wait: true }; }
  if (!info.df && !info.spec) { NOSALE.set(pairKey(a, b), today + 180); return { none: true }; }
  const opts = [];
  if (info.df && info.km <= 3000) {
    const p = iruPlan(info.km), g = modeG(p.o, info.km, p.sys, false), n = Math.ceil(need * 1.3 / g);
    const q = await quote('orderDf', { a, b, source: 'lease', system: p.sys });
    if (g && !q.blocked.length) opts.push({ k: 'iru', ...p, g, n, setup: q.setup, mo: q.monthly, year: q.setup + 12 * q.monthly + n * OPT[p.o].cost });
  }
  if (info.spec) for (const o in info.fits) {
    const g = modeG(o, info.km, 'cl', false) || 0; // the host's system is unknown before the lease: priced, then checked
    if (!g) continue;
    const n = Math.min(info.fits[o], Math.ceil(need * 1.3 / g)), blocks = [1, 2, 3, 4, 8, 16].find(x => x * 75 >= n * OPT[o].ghz);
    if (!blocks) continue;
    const q = await quote('orderSpec', { a, b, blocks, term: 3 });
    if (!q.blocked.length) opts.push({ k: 'spec', o, g, n, blocks, setup: q.setup || 0, mo: q.monthly, year: (q.setup || 0) + 12 * q.monthly + n * OPT[o].cost });
  }
  if (!opts.length) return { none: true };
  opts.sort((x, y) => x.year / (x.n * x.g) - y.year / (y.n * y.g));
  const best = opts[0];
  if (!canSpend(best.setup + best.n * OPT[best.o].cost)) { note(`WAIT ${a}-${b}: ${best.k} costs more than the floor allows`); return { wait: true }; }
  const before = new Set(G.links.map(l => l.id));
  const how = `${why}; ${best.k === 'iru' ? `IRU ${info.km} km, ${DF_SYS[best.sys].n}` : `${best.blocks} blocks of spectrum for 3 years`} + ${best.n}× ${OPT[best.o].n} at ${best.g}G, $${k$(best.year)} a year (cheapest of ${opts.length})`;
  const a1 = best.k === 'iru' ? await act('orderDf', { a, b, source: 'lease', system: best.sys }, how) : await act('orderSpec', { a, b, blocks: best.blocks, term: 3 }, how);
  if (!a1.ok) return { failed: true };
  G.links = await st('links');
  const l = G.links.find(x => !before.has(x.id));
  if (!l) return { failed: true };
  PEND[pairKey(a, b)] = Math.max(l.ready || today, today + 1);
  NEWL[l.id] = best.n * best.g;
  await light(l, best.n * best.g, `optics on the new ${best.k === 'iru' ? 'IRU' : 'spectrum'} ${a}-${b}`);
  return { link: l };
}
// More capacity between a and b: optics on what is there, new glass, and only where neither exists a leased wave a size up.
async function moreLink(a, b, need, why) {
  if (PEND[pairKey(a, b)] > today) return false;
  for (const l of G.links.filter(l => pairKey(l.a, l.b) === pairKey(a, b) && (l.kind === 'spec' || (l.kind === 'df' && !l.sub)))) {
    const got = await light(l, need, why); if (got) { need -= got; if (need <= 0) return true; }
  }
  const r = await newGlass(a, b, need, why);
  if (r.link || r.wait) return true;
  if (r.none) {
    const w = G.links.filter(l => pairKey(l.a, l.b) === pairKey(a, b) && l.kind === 'wave').sort((x, y) => y.tier - x.tier)[0];
    if (w && w.tier < 6) {
      const q = await quote('upLink', { id: w.id, tier: w.tier + 1 });
      if (!q.blocked.length && canSpend((q.setup || 0) + (q.monthly || 0))) return (await act('upLink', { id: w.id, tier: w.tier + 1 }, `${why}; nobody sells dark fiber or spectrum ${a}-${b}, so the leased wave goes a size up`)).ok;
      if (q.blocked.length) note(`NO  upLink ${w.id}: ${q.blocked.join('; ').slice(0, 160)}`);
    }
  }
  return false;
}

/* ---------- transit ---------- */
const SELL = {}; // city -> its transit sellers, cheapest first
async function sellers(c) { if (!SELL[c]) { const x = await call('city', { city: c }); SELL[c] = (x.transit || []).map(t => t.id); } return SELL[c]; }
async function moreTransit(c, need, why) {
  const ts = G.transit.filter(t => t.city === c && !t.down);
  // A LAG member on the fullest port first (the intern grows ports too; this is for a city that is short today).
  const t = ts.sort((x, y) => tUse(y) - tUse(x))[0];
  if (t && (t.n || 1) < 8) { const q = await quote('lagT', { id: t.id, d: 1 }); if (!q.blocked.length && canSpend(q.setup)) return (await act('lagT', { id: t.id, d: 1 }, why)).ok; }
  const fit = PORT.findIndex(p => p.g >= need * 1.5);
  let tier = fit < 0 ? PORT.length - 1 : fit;
  for (const n of (await sellers(c)).filter(n => !ts.some(t => t.net === n)).slice(0, 3)) {
    const q = await quote('buyTransit', { city: c, net: n, tier });
    if (q.blocked.length || !canSpend(q.setup)) continue;
    const a = await act('buyTransit', { city: c, net: n, tier }, why);
    if (a.ok) return true;
    if (/rout|ルーター|라우터/i.test(a.said)) {
      await routerUp(c, `router for a transit port in ${c}`); if ((await act('buyTransit', { city: c, net: n, tier }, 'again, after the router')).ok) return true;
      // From the start the router may take no port that big yet: the next size down.
      while (NEW && tier > 1) { tier--; if ((await act('buyTransit', { city: c, net: n, tier }, `a ${PORT[tier].g}G port, what the router takes`)).ok) return true; }
    }
  }
  return false;
}

/* ---------- keeping every POP served ---------- */
const UNDER = {}; // city -> weeks under 97%
const GREW = {}; // week -> whether it grew that week
async function serve() {
  await look();
  const short = Object.keys(G.pops).filter(c => served(c) < SERVED_OK && !(G.pops[c].down > today)).sort((a, b) => (G.dem[b] - G.srv[b]) - (G.dem[a] - G.srv[a]));
  for (const c of short) UNDER[c] = (UNDER[c] || 0) + 1;
  for (const c of short) {
    if (PEND[c] > today) continue;
    const gap = G.dem[c] - (G.srv[c] || 0), why = `${c} served ${pct(served(c))} (${Math.round(G.srv[c] || 0)} of ${Math.round(G.dem[c])} Gbps)`;
    let did = false;
    // 1. Its routers.
    if (rtrUse(c) >= 0.9) did = await routerUp(c, `${why}, routers at ${pct(rtrUse(c))}`);
    // 2. A full link into it.
    if (!did) for (const l of linksAt(c).filter(l => G.use[l.id] && G.use[l.id].util >= 0.95 && !G.use[l.id].down && l.kind !== 'vxc')) {
      if (await moreLink(l.a, l.b, gap, `${why}, ${l.a}-${l.b} (${l.kind}) full`)) { did = true; break; }
    }
    // 3. Its own transit: more of it (a city with none gets a port).
    // A city whose transit cut is being watched waits for its check; one transit-free since, that nothing else fixes,
    // gets its transit back (and keeps it four months).
    if (!did && !cutCity(c)) {
      const free = AIM === 't1' && T1.cutting && !G.transit.some(t => t.city === c);
      // Transit-free and still at 90% or more: an augment on its full PNIs first (they land in about a month).
      if (free && served(c) >= 0.9) did = await pniRoom(c, gap, why);
      if (!did) { did = await moreTransit(c, gap, `${why}: ${free ? 'transit back, nothing else fixes it' : 'more transit here'}`); if (did && free) backOff(c); }
    }
    if (did) { PEND[c] = today + 6; await look(); }
  }
}
// New glass lit up to what it was ordered for (optics refused on the day, routers swapped since).
async function finish() {
  for (const id in NEWL) {
    const l = G.links.find(x => x.id === id), u = G.use[id];
    if (!l) { delete NEWL[id]; continue; }
    const cap = u ? u.cap : 0;
    if (cap >= NEWL[id] * 0.99) { delete NEWL[id]; continue; }
    if (!(await light(l, NEWL[id] - cap, `the new ${l.kind} ${l.a}-${l.b} lit to its plan (${Math.round(cap)} of ${NEWL[id]}G)`))) note(`WAIT the new ${l.kind} ${l.a}-${l.b}: no optic can go in yet`);
  }
}
// Rented spectrum the intern leaves alone: a full one gets more optics while it has room.
async function upkeep() {
  for (const l of G.links.filter(l => l.kind === 'spec' && l.ready <= today && G.use[l.id] && G.use[l.id].util >= 0.9 && !G.use[l.id].down))
    if (!(PEND[pairKey(l.a, l.b)] > today)) await light(l, Math.max(100, G.use[l.id].cap * 0.5), `spectrum ${l.a}-${l.b} at ${pct(G.use[l.id].util)}`);
}
// Leased waves into a city replaced by spectrum or an IRU where either is sold, and handed back once that carries.
const REPL = {}; // wave id -> the new link id
const REPLACE = []; // the leased waves to replace: into the newest POPs at the start, and every wave the player leases itself
async function replaceWaves(ids) {
  for (const id of ids) {
    const w = G.links.find(l => l.id === id); if (!w) continue;
    if (!REPL[id]) {
      const r = await newGlass(w.a, w.b, Math.max(400, (G.use[id] || {}).used || 0) * 2, `replace the leased wave ${w.a}-${w.b} (${(w.tier != null ? ['10G', '100G', '400G', '800G', '1.6T', '6.4T', '12.8T'][w.tier] : '')})`);
      if (r.link) REPL[id] = r.link.id;
      else if (r.none && !NEW) { REPL[id] = 'none'; note(`KEEP the leased wave ${w.a}-${w.b}: nobody sells dark fiber or spectrum on this route`); }
      continue;
    }
    const n = G.use[REPL[id]];
    if (n && n.cap >= ((G.use[id] || {}).cap || 0) && !n.down) await act('rmLink', { id }, `the new link ${w.a}-${w.b} carries ${Math.round(n.cap)}G: the leased wave goes back`);
  }
}

/* ---------- the market ---------- */
const nn = id => NETN[id] || id;
async function market() {
  // Requests: peering yes from 1 Gbps; a PNI yes while cash allows, a router where its ports run out.
  for (const a of arr(await st('tx.ask'))) {
    const c = ixCity(a.city), what = `${nn(a.net)} asks for ${a.k === 'pni' ? 'a PNI' : 'peering'} at ${a.city} (${Math.round(a.g)} Gbps, ratio ${(a.r / 100 || 0).toFixed(2)})`;
    if (a.k === 'peer') { await act('txAsk', { id: a.id, yes: a.g >= 1 }, `${what}: ${a.g >= 1 ? 'yes' : 'no, under 1 Gbps'}`); tally(a.g >= 1 ? 'peer yes' : 'peer no'); continue; }
    if (cash() < floor()) { note(`WAIT ${what}: cash under the floor`); continue; }
    let r = await act('txAsk', { id: a.id, yes: true }, `${what}: yes`);
    const still = async () => arr(await st('tx.ask')).some(x => x.id === a.id);
    if (await still()) {
      if (/rout|ルーター|라우터/i.test(r.said) && (await routerUp(c, `router ports for ${nn(a.net)}'s PNI in ${c}`, NEW ? RG[(G.pops[c] || {}).rgen || 0].cls + 1 : -1))) {
        // From the start a bigger router is a swap that lands tomorrow: the request waits for next week's answer.
        if (NEW) { note(`WAIT ${what}: routers a class up first`); continue; }
        r = await act('txAsk', { id: a.id, yes: true }, `${what}: yes, after the router`);
      }
      if (await still()) { await act('txAsk', { id: a.id, yes: false }, `${what}: cannot be ordered (${r.said.slice(0, 120)}), so no`); tally('pni no'); continue; }
    }
    tally('pni yes');
  }
  // Transit prospects: signed where the city is served and its routers have the room.
  await look();
  for (const o of arr(await st('offers')).filter(o => o.type === 'tcust')) {
    const c = o.city, room = rtrUse(c) * (G.nc[c] || 0) + o.bw <= 0.9 * (G.nc[c] || 0);
    const what = `transit prospect ${o.name} ${o.bw}G in ${c} at $${o.rate}/Gbps`;
    if (tooMuchContent(o, o.net)) { if (o.exp - today <= 7) await act('decline', { id: o.id }, `${what}: a content network, and content is ${contentMil() / 10}% of our traffic (the Tier 1s peer at 2:1)`); continue; }
    if (served(c) >= SERVED_OK && room) { const a = await act('accept', { id: o.id }, `${what}: ${c} served ${pct(served(c))}, routers have room`); if (a.ok) tally('signed'); continue; }
    if (served(c) >= SERVED_OK && !room && (await routerUp(c, `room for ${what}`))) { await look(); if ((await act('accept', { id: o.id }, `${what}: after the router`)).ok) { tally('signed'); continue; } }
    if (o.exp - today <= 7) await act('decline', { id: o.id }, `${what}: ${c} cannot carry it (served ${pct(served(c))}, routers ${pct(rtrUse(c))})`);
  }
  // Haggles (transit customers and classic ones alike): match up to 15% off, meet halfway up to 30%, else let go.
  for (const b of arr(await st('biz')).filter(b => b.hag)) {
    const off = 1 - b.hag.rate / b.rate, k = off <= 0.15 ? 'renewMatch' : off <= 0.30 ? 'renewMeet' : 'renewLet';
    await act(k, { id: b.id }, `${b.name} (${b.bw}G in ${b.city}) haggles ${pct(off)} off $${b.rate}`);
  }
}

/* ---------- growing ---------- */
const hav = (a, b) => { const t = Math.PI / 180, dl = (b.lat - a.lat) * t, dn = (b.lon - a.lon) * t, x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
// A city where a POP can be, and the nearest POP to it (on its own land, or anywhere).
const homeable = () => Object.values(CITY).filter(x => !G.pops[x.id] && !x.cn && !x.ixOnly && !x.off);
function nearest(x, land) { let from = null, km = Infinity; for (const p of Object.keys(G.pops)) if (!land || CITY[p].land === x.land) { const d = hav(CITY[p], x); if (d < km) { km = d; from = p; } } return { from, km }; }
// A city's broadband, its transit and its exchanges (each exchange once), as a new POP gets them. A broker has
// broadband only at home and in the world's biggest cities (BIGC), and transit and exchanges only there.
let HOME = null, BROKER = false, BIGC = new Set();
const IXDONE = new Set();
const wantsBB = c => !BROKER || c === HOME || BIGC.has(c);
async function outfit(c, ixTier = NEW ? 1 : 2) {
  // A city the Tier 1 chase wanted gets its exchanges whatever the charter; once transit is being cut, no new port.
  if (!G.pops[c] || !(wantsBB(c) || wantOf(c))) return;
  if (wantsBB(c)) {
    if (!G.pops[c].bb) { const q = await quote('launchBB', { city: c }); if (!q.blocked.length && canSpend(q.setup || 0)) await act('launchBB', { city: c }, `${CITY[c].name}: broadband`); }
    if (!G.transit.some(t => t.city === c) && !(AIM === 't1' && T1.cutting)) await moreTransit(c, NEW ? 100 : 400, `${CITY[c].name}: transit`);
  }
  if (IXDONE.has(c)) return;
  IXDONE.add(c);
  const x = await call('city', { city: c });
  for (const e of x.exchanges || []) {
    const b = await act('buyIx', { city: e.id, tier: ixTier, signed: true }, `${CITY[c].name}: a port at ${e.name}`);
    if (b.ok) { await act('rs', { city: e.id }, `${e.name}: the route server`); await act('peerAll', { city: e.id }, `${e.name}: everyone who says yes`); }
  }
  G.transit = await st('transit');
}
// A new city where it pays: the biggest city near a POP on the same land, by people per km of fiber to it.
let NGROW = 0;
async function expand() {
  if (Object.keys(G.pops).length >= MAXPOPS) return false;
  // From the start, every fourth city is the biggest in a region it is not in yet (the levels ask for regions).
  const regs = new Set(Object.keys(G.pops).map(c => CITY[c].reg));
  if (NEW && ++NGROW % 4 === 0 && Object.keys(G.pops).length >= 8) {
    const x = homeable().filter(x => !regs.has(x.reg)).map(x => ({ c: x.id, ...nearest(x, false) })).filter(x => x.from).sort((a, b) => CITY[b.c].P - CITY[a.c].P)[0];
    if (x) {
      const why = `new region: ${CITY[x.c].name} (${CITY[x.c].P} people-units) from ${x.from}`, qp = await quote('buildPop', { city: x.c });
      if (qp.blocked.length || !canSpend(qp.setup + floor() + 300000)) { note(`WAIT ${why}: ${qp.blocked.join('; ') || 'cash'}`); NGROW--; return false; }
      const r = await newGlass(x.from, x.c, 800, why);
      if (r.none) return byWave(x.c, x.from, why);
      if (!r.link) { NGROW--; return false; }
      await look(); await routerUp(x.c, `${CITY[x.c].name}: the owner's router`, MODEL != null ? RG[MODEL].cls : 1); await look(); await outfit(x.c); PEND[x.c] = today + 14;
      return true;
    }
  }
  const cand = homeable().map(x => ({ c: x.id, ...nearest(x, true) })).filter(x => x.from && x.km < 1200)
    .map(x => ({ ...x, score: CITY[x.c].P / (1 + x.km / 1000) })).sort((a, b) => b.score - a.score).slice(0, 4);
  const margin = NEW ? floor() + 50000 : 1.5e6;
  for (const { c, from, km } of cand) {
    const qp = await quote('buildPop', { city: c }); if (qp.blocked.length) continue;
    if (!canSpend(qp.setup + margin)) { note(`WAIT growing to ${c}: cash`); return false; }
    const why = `new city ${CITY[c].name} (${CITY[c].P} people-units, ${Math.round(km)} km from ${from})`;
    const r = await newGlass(from, c, 800, why);
    if (!r.link && NEW && r.none) return byWave(c, from, why);
    if (!r.link) continue;
    await look();
    if (!G.pops[c]) continue;
    await routerUp(c, `${CITY[c].name}: the owner's router before anything is plugged in`, MODEL != null ? RG[MODEL].cls : 1);
    await look();
    await outfit(c);
    PEND[c] = today + 14;
    return true;
  }
  // From the start only: nothing left on its own land, so the biggest city over the sea, by a leased wave.
  if (NEW && !cand.length) {
    const x = homeable().map(x => ({ c: x.id, ...nearest(x, false) })).filter(x => x.from).sort((a, b) => CITY[b.c].P - CITY[a.c].P)[0];
    if (x) return byWave(x.c, x.from, `new city over the sea ${CITY[x.c].name} (${CITY[x.c].P} people-units) from ${x.from}`);
  }
  note('no city to grow into today');
  return false;
}
// Where nobody sells glass (yet: dark fiber and spectrum open at level 2; most of the sea): the POP and a leased
// wave from the nearest POP, replaced by glass once some is sold.
// Whether a leased wave a-b is on sale (a router too small for it is fixed on the way; no cable on the route is not).
const waveOk = async (a, b, tier) => !(await quote('buildLink', { a, b, tier })).blocked.some(x => !/rout|ルーター|라우터/i.test(x));
async function byWave(c, from, why) {
  const qp = await quote('buildPop', { city: c }), tier = today < 365 ? 1 : 2;
  if (!(await waveOk(from, c, tier)) && !(await waveOk(from, c, 1))) { note(`WAIT ${why}: no leased wave ${from}-${c} on sale`); NOSALE.set('w' + pairKey(from, c), today + 180); return false; }
  if (qp.blocked.length || !canSpend(qp.setup + floor() + (tier > 1 ? 300000 : 60000))) { note(`WAIT growing to ${c} by a leased wave: ${qp.blocked.join('; ') || 'cash'}`); return false; }
  if (!(await act('buildPop', { city: c }, why)).ok) return false;
  const before = new Set(G.links.map(l => l.id));
  let w = await act('buildLink', { a: from, b: c, tier }, `${why}: a leased wave, nobody sells glass ${from}-${c}`);
  if (!w.ok) { for (const x of [from, c]) await routerUp(x, `router for the wave ${from}-${c}`); w = await act('buildLink', { a: from, b: c, tier }, 'again, after the routers'); }
  if (!w.ok && tier > 1) w = await act('buildLink', { a: from, b: c, tier: tier - 1 }, 'a size down, what the routers take');
  await look();
  REPLACE.push(...G.links.filter(l => l.kind === 'wave' && !before.has(l.id)).map(l => l.id));
  await routerUp(c, `${CITY[c].name}: the owner's router`, MODEL != null ? RG[MODEL].cls : 1);
  await look();
  await outfit(c);
  PEND[c] = today + 14;
  return true;
}

// A POP with no link at all (its wave refused on the day, say) lives on its own exits: once a month it gets one, by
// glass over land from the nearest POP, else a 100G leased wave.
async function islands() {
  for (const c of Object.keys(G.pops)) {
    if (Object.keys(G.pops).length < 2 || linksAt(c).length || PEND['isl' + c] > today) continue;
    PEND['isl' + c] = today + 28;
    const land = nearest(CITY[c], true), why = `${CITY[c].name} has no link to the rest of the network`;
    if (land.from && land.from !== c && land.km < 1500) { const r = await newGlass(land.from, c, 400, why); if (r.link || r.wait) continue; }
    const any = Object.keys(G.pops).filter(x => x !== c).map(x => ({ x, km: hav(CITY[x], CITY[c]) })).sort((a, b) => a.km - b.km)[0];
    if (!any) continue;
    if (!(await waveOk(any.x, c, 1))) { PEND['isl' + c] = today + 180; note(`WAIT ${why}: no leased wave ${any.x}-${c} on sale`); continue; }
    let w = await act('buildLink', { a: any.x, b: c, tier: 1 }, `${why}: a 100G leased wave from ${any.x}`);
    if (!w.ok && /rout|ルーター|라우터/i.test(w.said)) { for (const x of [any.x, c]) await routerUp(x, `router for the wave ${any.x}-${c}`); w = await act('buildLink', { a: any.x, b: c, tier: 1 }, 'again, after the routers'); }
    if (w.ok) { G.links = await st('links'); REPLACE.push(...G.links.filter(l => l.kind === 'wave' && pairKey(l.a, l.b) === pairKey(any.x, c)).map(l => l.id)); }
  }
}

/* ---------- from the start: the intern, loans, classic offers ---------- */
let OPS_AT = 0;
const OPS_CAPS = [10000, 50000, 250000, 1e6, 5e6], OPS_DEF = { transit: 50000, ports: 50000, routers: 250000, pni: 50000 };
async function staff() {
  const o = await st('ops');
  if (o && o.intern) {
    // Chasing Tier 1, once the club lets us in: PNIs too, wherever 25 Gbps would move onto one (the intern's own rule).
    const jobs = ['transit', 'ports', 'routers', 'repair', ...(AIM === 't1' && T1.club ? ['pni'] : [])];
    for (const k of jobs) if (!(o.on || {})[k]) await act('opsToggle', { k }, `the intern does ${k}`);
    // Budgets that grow with the network: a month's budget of at least 5% of a month's revenue.
    for (const k of jobs.filter(k => k !== 'repair')) {
      const cur = (o.cap || {})[k] || OPS_DEF[k], i = OPS_CAPS.findIndex(c => c >= Math.max(OPS_DEF[k], 0.05 * (G.s.monthly.revenue || 0)));
      if (i >= 0 && OPS_CAPS[i] > cur) await act('opsCap', { k, v: String(i) }, `the intern's ${k} budget to $${k$(OPS_CAPS[i])} a month`);
    }
    if (MODEL == null && o.p && o.p.routers && Number.isInteger(o.p.routers.model)) MODEL = o.p.routers.model;
    // Transit-free cities have nothing to spill onto while an augment is on its way: PNIs and ports keep twice today's traffic.
    if (AIM === 't1' && T1.cutting && ((o.p || {}).ports || {}).x !== 2) await act('opsParam', { k: 'ports', p: 'x', v: '2' }, 'the intern keeps twice the traffic on PNIs and exchange ports');
    return;
  }
  if (week < OPS_AT) return;
  OPS_AT = week + 4;
  const q = await quote('opsHire', { id: 'kevin' });
  if (q.blocked.length || !canSpend(4 * (q.setup || 0) + 100000)) return;
  if ((await act('opsHire', { id: 'kevin' }, 'the NOC intern: transit ports, routers and repairs')).ok) await call('act', { action: 'closeModal', args: {} });
}
// A plain bank loan (paid off month by month: no equity, balloon, crypto, revenue share or other odd model), the
// cheapest offered, when cash runs low, at most two at once. For glass (force) only while the month's profit still
// covers its payment.
async function loans(force = false) {
  if (!PAGE || (cash() >= 60000 && !force)) return false;
  const o = PAGE.js(`(S.loans||[]).length>=2?null:((S.loanOffers||[]).filter(o=>{const B=BANKS[o.bank];return !B.equity&&!B.model&&!B.crypto&&!o.share&&o.pay>0;}).sort((a,b)=>a.apr-b.apr)[0]||null)`);
  if (!o || (force && (G.s.monthly.profit || 0) - o.pay <= 0)) return false;
  const ok = (await act('takeLoan', { id: o.id }, `cash $${k$(cash())}: a bank loan of $${k$(o.amount)} at ${Math.round(o.apr * 1000) / 10}%, $${k$(o.pay)}/mo${force ? ' for glass that pays' : ''}`)).ok;
  await call('act', { action: 'closeModal', args: {} });
  if (ok) G.s = await call('status');
  return ok;
}
// Classic offers: every one it can pay for, once (a refusal stays a refusal). Capacity deals only for a broker.
const TRIED = new Set(), CAPDEAL = ['capw', 'capsub', 'capfib'];
// Wholesale: restrictive Tier 1s peer at up to 2:1, and what we send them grows with the content we carry (content
// customers, content networks we sell transit to): chasing Tier 1, the content share stays under 17% (2:1 is at 20%).
const CONTENT = ['host', 'stream', 'game', 'cgame', 'esport', 'metav', 'ingest', 'onramp', 'gpu', 'ai', 'hyper', 'mtrain', 'agi'];
const contentMil = () => (PAGE && AIM === 't1' ? PAGE.js(`typeof txMyMix==='function'&&txOn()?txMyMix().content:0`) : 0);
const tooMuchContent = (o, net) => (CONTENT.includes(o.type) || (net && (NETC[net] || {}).type === 'cdn')) && contentMil() >= 170;
async function offers() {
  for (const o of arr(await st('offers'))) {
    if (o.type === 'tcust' || TRIED.has(o.id)) continue;
    if (CAPDEAL.includes(o.type)) { if (BROKER) await capDeal(o); continue; }
    if (!canSpend(20000)) break;
    TRIED.add(o.id);
    if (tooMuchContent(o)) { note(`SKIP ${o.type} ${o.name}: content is ${contentMil() / 10}% of our traffic, and the Tier 1s peer at 2:1`); continue; }
    await act('accept', { id: o.id }, `${o.type} ${o.name}${o.city ? ' in ' + o.city : ''}${o.city2 ? '-' + o.city2 : ''}`);
  }
}

/* ---------- the Cable broker: glass where carriers want it ---------- */
// Page helpers (in this process only): routes worth digging and cables worth laying by the capacity market's own
// values (cmBuildVal: what buyers want there a month, at list), and the broker's fiber as the market sees it.
const BRK = String.raw`window.__brk={
 routes:(max,n)=>{const ps=Object.keys(S.pops),have=new Set(S.links.filter(l=>l.kind==='df').map(edgeKey)),out=[],seen=new Set();
   for(const a of ps)for(const C of CITIES){const b=C.id;if(b===a||C.off||C.ixOnly||C.cn||kmBetween(a,b)>max)continue;const k=a<b?a+'|'+b:b+'|'+a;
     if(seen.has(k)||have.has(k)||isSub(a,b)||!dfAllowed(a,b))continue;seen.add(k);const km=landKm(a,b);if(km>max*1.4)continue;
     const r=cmRoute(a,b),v=cmBuildVal(r,cmBuildG(r.km,false)),c=digCost(km)+DF_SYS.roadm.cost+ampCount(km)*ampUp(true)*sysHx('roadm')+(S.pops[b]?0:popCost(b));out.push({a,b,km,v:Math.round(v),c:Math.round(c),y:v*12/c});}
   return out.sort((x,y)=>y.y-x.y).slice(0,n);},
 sea:(n)=>{const cr=new Set();for(const l of S.links)if(l.kind==='df'&&l.own&&!l.seat&&l.sub)for(const c of [l.a,l.b])cr.add(CITY[c].reg);
   const have=new Set(S.links.filter(l=>l.kind==='df'&&l.own&&l.sub).map(edgeKey)),ps=Object.keys(S.pops).sort((x,y)=>CITY[y].P-CITY[x].P).slice(0,8),
     big=CITIES.filter(C=>!C.off&&!C.ixOnly&&!C.cn).sort((x,y)=>y.P-x.P).slice(0,40).map(C=>C.id),out=[],up={terminal:true,engineering:true};
   for(const a of ps)for(const b of big){const k=a<b?a+'|'+b:b+'|'+a;if(a===b||!isSub(a,b)||have.has(k)||ownCabWhy(a,b))continue;let q;try{q=seaQuote(a,b,'standard',up);}catch(e){continue;}
     if(!q||!q.cost)continue;const v=cmBuildVal(cmRoute(a,b),cmBuildG(q.km,true,up)),nc=new Set([CITY[a].reg,CITY[b].reg].filter(r=>!cr.has(r))).size,c=q.cost+(S.pops[b]?0:popCost(b));
     out.push({a,b,km:q.km,v:Math.round(v),c:Math.round(c),y:v*12/c,nc,s:v*12/c*(1+0.5*nc)});}
   return out.sort((x,y)=>y.s-x.s).slice(0,n);},
 glass:()=>{const rs=cmRoutes(),sold=cmSold(rs);return S.links.filter(l=>l.kind==='df'&&l.own&&l.ready<=S.day&&!(l.cut>S.day)).map(l=>({id:l.id,a:l.a,b:l.b,ch:(l.ch||[]).length,lit:Math.round(dfCap(l)),press:cmPress(l,rs,sold,true)}));},
 digging:()=>S.links.filter(l=>l.kind==='df'&&l.own&&l.ready>S.day).length,
 seat:()=>{const o=S.seatOff;if(!o||o.exp<=S.day)return null;return {name:o.name,a:o.a,b:o.b,cost:seatCost(o.km,1)+[o.a,o.b].filter(c=>!S.pops[c]).reduce((x,c)=>x+popCost(c),0)};},
};`;
const NEED = {}; // pair -> Gbps signed in capacity deals there
const LIT_AT = {}; // link id -> week it last got optics
// Dig own fiber from a POP to b on the ROADM line system (managed waves ride its transponders).
async function dig(a, b, why) {
  const q = await quote('orderDf', { a, b, source: 'build', system: 'roadm' });
  if (q.blocked.length) { note(`NO  dig ${a}-${b}: ${q.blocked.join('; ').slice(0, 160)}`); return null; }
  const before = new Set(G.links.map(l => l.id));
  const r = await act('orderDf', { a, b, source: 'build', system: 'roadm' }, `${why}; ${q.days} days, $${k$(q.setup)}`);
  if (!r.ok) return null;
  G.links = await st('links'); G.pops = await st('pops');
  return G.links.find(x => !before.has(x.id)) || null;
}
// Once or twice a month: the best land route to dig, if it pays back at list within about four years.
async function growGlass() {
  if (PAGE.js('__brk.digging()') >= 3) return false;
  for (const r of PAGE.js('__brk.routes(1500,5)')) {
    if (r.y < 0.25) { note(`no route worth digging (best ${r.a}-${r.b}: ${Math.round(r.y * 100)}% a year at list)`); return false; }
    // A route that pays its digging back at list within a year is worth a bank loan.
    if (!canSpend(r.c + 250000) && !(r.y >= 1 && (await loans(true)) && canSpend(r.c + 250000))) { note(`WAIT digging ${r.a}-${r.b}: cash`); return false; }
    const l = await dig(r.a, r.b, `glass ${r.a}-${r.b} (${r.km} km): carriers want $${k$(r.v)}/mo at list, ${Math.round(r.y * 100)}% a year on $${k$(r.c)}`);
    if (l) { await look(); await outfit(r.b); return true; }
  }
  return false;
}
// Own fiber lit: two transponders when it is handed over, more where buyers want waves it has no room for or a
// capacity deal needs them, at most every four weeks a fiber.
async function glassUp() {
  for (const g of PAGE.js('__brk.glass()')) {
    const need = (NEED[pairKey(g.a, g.b)] || 0) * 1.1, l = G.links.find(x => x.id === g.id);
    if (!l || LIT_AT[g.id] > week - 4 || !(g.ch === 0 || g.press || g.lit < need)) continue;
    if (!canSpend(200000)) return;
    if (await light(l, Math.max(g.ch === 0 ? 3200 : 1600, need - g.lit), `${g.a}-${g.b} lit ${g.lit}G: ${g.ch === 0 ? 'handed over' : g.press ? 'carriers want more waves than it has room for' : `deals need ${Math.round(need)}G`}`, true)) LIT_AT[g.id] = week;
  }
}
// A consortium seat (one pair) when one is offered and cash is ample; an own cable when rich, the route that pays
// best at list, a new continent counting half again.
async function seat() {
  const o = PAGE.js('__brk.seat()');
  if (o && canSpend(2 * o.cost)) await act('seatBuy', { n: 1 }, `a seat on ${o.name} (${o.a}-${o.b}), $${k$(o.cost)}`);
}
// Glass Baron (and the goals before it: a cable of its own, cables on four continents) wants landings on five
// continents: while short of them, a cable to a new continent comes first, whatever it pays at list.
async function cable() {
  const chase = PAGE.js('cableConts()') < 5;
  if (cash() < (chase ? 0 : 20e6)) return;
  const rs = PAGE.js(`__brk.sea(${chase ? 8 : 3})`);
  if (chase) rs.sort((x, y) => y.nc - x.nc || y.y - x.y);
  if (rs[0] && !canSpend(1.2 * rs[0].c)) note(`WAIT an own cable: the best, ${rs[0].a}-${rs[0].b} (${rs[0].km} km, $${k$(rs[0].v)}/mo at list), costs $${k$(rs[0].c)}`);
  for (const r of rs) {
    if (!canSpend(1.2 * r.c)) continue;
    let args = null, q = null;
    for (const up of [{}, { terminal: true }, { engineering: true }, { terminal: true, engineering: true }]) { q = await quote('orderCable', { a: r.a, b: r.b, ...up }); if (!q.blocked.length) { args = { a: r.a, b: r.b, ...up }; break; } }
    if (!args || !canSpend(1.2 * q.setup)) continue;
    if ((await act('orderCable', args, `own cable ${r.a}-${r.b} (${r.km} km${r.nc ? `, ${r.nc} new continent(s)${chase ? ' for Glass Baron' : ''}` : ''}): carriers want $${k$(r.v)}/mo at list, ${Math.round(r.y * 100)}% a year on $${k$(q.setup)}`)).ok) {
      await call('act', { action: 'closeModal', args: {} }); G.links = await st('links'); return true;
    }
  }
  return false;
}
// A carrier's capacity deal: pairs or waves on a land route it has or can dig in time, waves on its own cable.
async function capDeal(o) {
  TRIED.add(o.id);
  const k = pairKey(o.city, o.city2), sub = o.type === 'capsub', why = `${o.type} ${o.name} ${o.city}-${o.city2} (${o.type === 'capfib' ? `${o.slots} pairs` : `${o.bw}G`}, $${k$(o.type === 'capfib' ? o.rate : o.rate * o.bw)}/mo, ${o.win} days)`;
  const have = G.links.find(l => l.kind === 'df' && l.own && !!l.sub === sub && pairKey(l.a, l.b) === k);
  if (!have) {
    if (sub) { note(`SKIP ${why}: no cable of ours there`); return; }
    const from = G.pops[o.city] ? o.city : G.pops[o.city2] ? o.city2 : null, to = from === o.city ? o.city2 : o.city;
    if (!from) { note(`SKIP ${why}: no POP at either end`); return; }
    const q = await quote('orderDf', { a: from, b: to, source: 'build', system: 'roadm' });
    if (q.blocked.length || q.days > o.win - 45 || !canSpend(q.setup + 250000)) { note(`SKIP ${why}: ${q.blocked.join('; ').slice(0, 120) || (q.days > o.win - 45 ? `digging takes ${q.days} days` : 'cash')}`); return; }
    if (!(await dig(from, to, `${why}: dig it`))) return;
    await look();
  }
  if ((await act('accept', { id: o.id }, why)).ok && o.type !== 'capfib') NEED[k] = (NEED[k] || 0) + o.bw;
}

/* ---------- the game's goal: Tier 1 ---------- */
// --aim t1 (the default) plays for the classic goal list's win, as the goal says: "Peer with every Tier 1 over PNIs and
// cancel every transit port. Their customers come along for free, so you only chase the networks nobody sells transit
// to." t2 or t3: never chases it and keeps buying transit (a personality that stays where it is).
const AIM = opt('--aim', 't1');
const NETC = {}; // network id -> its catalog entry
let T1IDS = [];
const T1 = { cut: {}, back: {}, fails: {}, ordered: {}, reach: {}, want: {}, wantT: {}, said: {}, cutting: false };
const wantOf = c => (T1.want[c] || 0) + (T1.wantT[c] || 0);
const sayOnce = (k, s) => { if (T1.said[k] !== s) { T1.said[k] = s; note(s); } };
const pniUp = p => !(p.ready > today);
const tierOf = name => Math.max(0, PORT.findIndex(p => p.n === name));
// Does this city keep its transit while the chase runs? Cut cities wait for their check; the rest may grow.
const cutCity = c => !!T1.cut[c];
// A city whose transit came back waits two months before the next try, twice as long each time after (a year at most).
const backOff = c => { T1.fails[c] = (T1.fails[c] || 0) + 1; T1.back[c] = today + Math.min(365, 60 * 2 ** (T1.fails[c] - 1)); };
// More room on a city's PNIs, for need Gbps: an augment on each that is not being augmented, the busiest first (the
// Tier 1s' first): a LAG member, or from four members the next port size. The number ordered.
async function pniRoom(c, need, why, only = null) {
  const [pni, usePni] = await Promise.all([st('pni'), res('usePni')]), u = p => (usePni || {})[p.id] || 0;
  const ps = arr(pni).filter(p => p.city === c && pniUp(p) && !p.up && (!only || only(p))).sort((a, b) => T1IDS.includes(b.net) - T1IDS.includes(a.net) || u(b) - u(a));
  let n = 0;
  for (const p of ps) {
    if (need <= 0 || !canSpend(20000)) break;
    const k = p.n || 1, big = k >= 4 && PORT[p.tier + 1], w = `${why}: room on the PNI with ${nn(p.net)} in ${c}`;
    const go = () => (big ? act('pni', { city: c, net: p.net, tier: p.tier + 1 }, `${w} (${k}× ${PORT[p.tier + 1].n})`) : act('lagP', { id: p.id, d: 1 }, `${w} (+1× ${PORT[p.tier].n})`));
    let a = await go();
    if (!a.ok && /rout|port/i.test(a.said) && (await routerUp(c, `router ports for PNIs in ${c}`))) a = await go();
    if (!a.ok) continue;
    need -= big ? k * (PORT[p.tier + 1].g - PORT[p.tier].g) : PORT[p.tier].g; n++;
  }
  return n;
}
// A PNI with net somewhere it says yes (the first check that is ok, in the city that sends it the most), at its minimum
// size; with every shared POP (pniAll) where all is set. Returns the game's reasons when nowhere says yes.
async function pniWith(id, why, all = false) {
  const chk = await call('peering_check', { network: id, via: 'pni' });
  const ok = (chk.checks || []).filter(x => x.ok);
  if (!ok.length) return { why: (chk.checks || []).map(x => x.why).find(Boolean) || chk.note || chk.error || 'no POP of ours where it is' , none: !(chk.checks || []).length };
  const tier = tierOf(ok[0].minimumPort), fee = ok[0].feePerMonth || 0;
  if (!canSpend(5000 + 6 * fee)) return { why: 'cash' };
  if (all) {
    const q = await quote('pniAll', { net: id, tier });
    if (!q.setup) return { why: q.blocked[0] || 'nothing new to order' };
    const a = await act('pniAll', { net: id, tier }, `${why}: PNIs at every shared POP${fee ? `, its fee $${k$(fee)}/mo` : ''} (${q.blocked.length} refused)`);
    return a.ok ? { ok: true } : { why: a.said };
  }
  const city = ok.map(x => Object.keys(CITY).find(c => CITY[c].name === x.city)).filter(Boolean).sort((a, b) => (G.dem[b] || 0) - (G.dem[a] || 0))[0];
  let a = await act('pni', { city, net: id, tier }, `${why}: a ${ok[0].minimumPort} PNI in ${city}${fee ? `, its fee $${k$(fee)}/mo` : ''}`);
  if (!a.ok && /rout|port/i.test(a.said) && (await routerUp(city, `router ports for a PNI with ${nn(id)}`))) a = await act('pni', { city, net: id, tier }, 'again, after the router');
  return a.ok ? { ok: true } : { why: a.said };
}
async function tier1() {
  if (AIM !== 't1') return;
  const s = G.s;
  if (s.tier === 'Tier 1') { sayOnce('t1', `T1  Tier 1: transit-free, every Tier 1 over a PNI`); return; }
  sayOnce('why', `T1  not Tier 1 yet: ${s.whyNotTier1}`);
  const pni = arr(await st('pni'));
  // 1. The Tier 1 club: until it lets us in, the plan grows as it does (a broker lays cables to new continents).
  const club = await call('peering_check', { network: T1IDS[0], via: 'pni' });
  const clubNo = (club.checks || []).find(x => !x.ok && /big enough/i.test(x.why || ''));
  if (clubNo || !(club.checks || []).length) {
    sayOnce('club', `T1  the Tier 1 club: ${clubNo ? clubNo.why : club.note}`); T1.club = false;
    // A broker grows over land only: the continents the club asks for come by a POP and a leased wave, every two months.
    if (BROKER && clubNo && /continent/i.test(clubNo.why) && !/10\+ POPs/.test(clubNo.why) && canSpend(1e6) && !(PEND.region > today)) { PEND.region = today + 56; await newRegion('the Tier 1 club asks for POPs on 3 continents'); }
    return;
  }
  if (!T1.club) { T1.club = true; note('T1  the Tier 1 club lets us in: PNIs with every Tier 1, and the intern orders PNIs where they pay'); }
  // 2. A PNI with every Tier 1 at every shared POP, again once a quarter for new POPs: their cones are most of the
  // internet, and every city's traffic must find one near once its transit goes. A paid one (a fee a PNI) gets one.
  for (const id of T1IDS) {
    if (T1.ordered[id] > today) continue;
    const has = pni.some(p => p.net === id), r = await pniWith(id, `Tier 1 ${nn(id)}`, NETC[id].pol !== 'paid');
    T1.ordered[id] = today + (r.ok || has ? 91 : 28);
    if (!r.ok && !has) sayOnce('t1pni' + id, `T1  no PNI with ${nn(id)} yet: ${r.why}`);
    // Nowhere we both are: a POP in one of its cities (it counts as much as the whole internet).
    if (has) for (const c of NETC[id].pops) delete T1.wantT[c];
    if (!has && r.none) for (const c of NETC[id].pops) if (CITY[c] && !G.pops[c] && !CITY[c].cn && !CITY[c].ixOnly && !CITY[c].off) T1.wantT[c] = 1;
  }
  const t1Up = T1IDS.every(id => pni.some(p => p.net === id && pniUp(p)));
  // 3. Once their cones are in, the networks only transit reaches: peering at our exchanges, a PNI where they say yes,
  // else a POP where they are.
  if (t1Up && week % 4 === 0) {
    for (const x of Object.keys((await st('ixp')) || {})) await act('peerAll', { city: x }, null);
    const [reach, nt] = await Promise.all([res('reachable'), res('nt')]);
    const left = Object.values(NETC).filter(n => n.type !== 't1' && !n.fed && !(nt || {})[n.id] && !pni.some(p => p.net === n.id)).sort((a, b) => b.share - a.share);
    T1.want = {};
    for (const n of left.slice(0, 12)) {
      if (T1.reach[n.id] > today - 60) continue;
      const r = await pniWith(n.id, `${n.name} (${(n.share * 100).toFixed(1)}% of the internet) is reached ${reach[n.id] ? 'only over transit' : 'not at all'}`);
      T1.reach[n.id] = today;
      if (r.ok) continue;
      sayOnce('reach' + n.id, `T1  ${n.name} only over transit: ${r.why}`);
      if (r.none) for (const c of n.pops) if (CITY[c] && !G.pops[c] && !CITY[c].cn && !CITY[c].ixOnly && !CITY[c].off) T1.want[c] = (T1.want[c] || 0) + n.share;
    }
  }
  // 4. Transit cancelled city by city, once every Tier 1's PNI is up.
  await cutTransit(pni, t1Up);
}
async function secondLink(c, used) {
  const have = new Set(linksAt(c).map(l => pairOf(l, c))), why = `${c}: a second link before its transit goes (one link is one fiber cut from an island)`;
  const to = Object.keys(G.pops).filter(x => x !== c && !have.has(x)).map(x => ({ x, km: hav(CITY[x], CITY[c]), land: CITY[x].land === CITY[c].land })).sort((a, b) => a.km - b.km);
  for (const t of to.filter(t => t.land && t.km < 1500).slice(0, 2)) { const r = await newGlass(t.x, c, Math.max(400, used), why); if (r.link || r.wait) return true; }
  for (const t of to.slice(0, 2)) if (await waveOk(t.x, c, 2)) return (await act('buildLink', { a: t.x, b: c, tier: 2 }, `${why}: a 400G leased wave from ${t.x}`)).ok;
  sayOnce('ring' + c, `T1  ${c} keeps its transit: no second link on sale`);
  return false;
}
// The biggest city in a region we are not in yet, from the nearest POP by a leased wave (glass where some is sold).
// The six biggest such cities, each from its three nearest POPs, the first pair a wave is sold on.
async function newRegion(why) {
  const regs = new Set(Object.keys(G.pops).map(c => CITY[c].reg));
  for (const x of homeable().filter(x => !regs.has(x.reg)).sort((a, b) => b.P - a.P).slice(0, 6))
    for (const from of Object.keys(G.pops).sort((a, b) => hav(CITY[a], x) - hav(CITY[b], x)).slice(0, 3)) {
      if (NOSALE.get('w' + pairKey(from, x.id)) > today) continue;
      if (await waveOk(from, x.id, 1)) return byWave(x.id, from, `${why}: ${x.name} (${x.P} people-units) from ${from}`);
      NOSALE.set('w' + pairKey(from, x.id), today + 180);
    }
  return false;
}
// A POP where a network only transit reaches is (the city with the most such traffic by share): over land from the
// nearest POP, else by a leased wave; with its exchanges, whatever the charter.
async function growWant() {
  const c = [...new Set([...Object.keys(T1.want), ...Object.keys(T1.wantT)])].filter(x => !G.pops[x]).sort((a, b) => wantOf(b) - wantOf(a) || CITY[b].P - CITY[a].P)[0];
  if (!c) return false;
  const qp = await quote('buildPop', { city: c });
  if (qp.blocked.length || !canSpend(qp.setup + floor() + 300000)) { sayOnce('want', `WAIT a POP in ${c} for reach: ${qp.blocked.join('; ') || 'cash'}`); return false; }
  const why = T1.wantT[c] ? `Tier 1: ${CITY[c].name}, where a Tier 1 we have no PNI with is` : `Tier 1: ${CITY[c].name} for networks only transit reaches (${(T1.want[c] * 100).toFixed(1)}% of the internet)`;
  const land = nearest(CITY[c], true);
  if (land.from && land.km < 1500) {
    const r = await newGlass(land.from, c, 400, why);
    if (r.link) { await look(); await routerUp(c, `${CITY[c].name}: the owner's router`, MODEL != null ? RG[MODEL].cls : 1); await look(); await outfit(c); PEND[c] = today + 14; return true; }
    if (!r.none) return false;
  }
  const any = nearest(CITY[c], false);
  return any.from ? byWave(c, any.from, why) : false;
}
// A cut is watched for two weeks: the city or the whole network served worse, and the port goes back (and that city
// waits two months, longer after each failure). Hurt means the city, the network or a city up to two links away now
// under 97% that was not at the cut. A city is cut once its PNIs, exchange ports and links have room for its transit traffic (else
// augments on its Tier 1 PNIs first, and it waits for them); the least transit first, a big one alone, small ones up to
// four at once; the last only once every network is reached without transit.
async function cutTransit(pni, t1Up) {
  const all = () => G.s.traffic.servedGbps / Math.max(1, G.s.traffic.demandGbps);
  const low = () => Object.keys(G.pops).filter(x => G.dem[x] > 0.5 && served(x) < SERVED_OK && !(G.pops[x].down > today));
  for (const c of Object.keys(T1.cut)) {
    const k = T1.cut[c]; if (today - k.day < 7) continue;
    // Hurt: the city, the network, or a city near it (two links away at most: where its traffic went) that was fine
    // at the cut. Further away, a city under 97% has its own reasons (growth, a cut fiber).
    const worse = low().filter(x => x !== c && !k.low.includes(x) && k.near.includes(x));
    if ((served(c) < SERVED_OK && served(c) < k.city - 0.02) || all() < Math.min(SERVED_OK, k.all - 0.01) || worse.length) {
      delete T1.cut[c]; backOff(c);
      note(`T1  ${c} after its cut: served ${pct(served(c))} (was ${pct(k.city)}), the network ${pct(all())} (was ${pct(k.all)})${worse.length ? `, now under 97%: ${worse.slice(0, 6).join(' ')}` : ''}: transit goes back`);
      await moreTransit(c, Math.max(10, k.used * 1.3), `${c}: the transit cut hurt, a port back`);
    } else if (today - k.day >= 14) delete T1.cut[c];
  }
  if (!t1Up) return;
  if (!T1.cutting) { T1.cutting = true; note('T1  every Tier 1 PNI is up: transit is cancelled city by city now'); }
  if (all() < SERVED_OK) return;
  const by = {};
  for (const t of G.transit) (by[t.city] = by[t.city] || []).push(t);
  const cities = Object.keys(by).filter(c => !T1.cut[c] && !(T1.back[c] > today) && served(c) >= SERVED_OK && !(G.pops[c] || {}).down)
    .map(c => ({ c, used: by[c].reduce((a, t) => a + (G.useT[t.id] || 0), 0) })).sort((a, b) => a.used - b.used);
  const [reachNT, usePni, useIx, ixp, ixn] = await Promise.all([res('reachNT'), res('usePni'), res('useIx'), st('ixp'), st('ixn')]);
  // Room at a city: its PNIs and exchange ports, less what they carry today (an augment counts once it has landed).
  const room = c => pni.filter(p => p.city === c && pniUp(p)).reduce((a, p) => a + PORT[p.tier].g * (p.n || 1) * 0.95 - ((usePni || {})[p.id] || 0), 0)
    + Object.keys(ixp || {}).filter(x => ixCity(x) === c).reduce((a, x) => a + PORT[ixp[x]].g * (((ixn || {})[x]) || 1) * 0.95 - ((useIx || {})[x] || 0), 0);
  // A big city (over 300 Gbps of transit) is cut alone; small ones up to four at once.
  const big = 300, pend = () => Object.values(T1.cut);
  for (const { c, used } of cities) {
    if (pend().length >= 4 || pend().some(k => k.used > big) || (used > big && pend().length)) break;
    if (Object.keys(by).length === 1 && reachNT < 0.999) { sayOnce('last', `T1  ${c} keeps the last transit: ${(reachNT * 100).toFixed(2)}% reached without it`); break; }
    // Its links' spare capacity counts too: the backbone carries a city's traffic to PNIs elsewhere. A lone POP never.
    const ls = linksAt(c).filter(l => G.use[l.id] && !G.use[l.id].down && G.use[l.id].cap > 0);
    if (!ls.length) continue;
    // Without transit, a city on one link is cut off by the first fiber cut or maintenance window: a second link to
    // another POP first (glass over land from the nearest POP it has no link to, else a leased wave).
    if (new Set(linksAt(c).map(l => pairOf(l, c))).size < 2) { if (!(PEND['ring' + c] > today)) { PEND['ring' + c] = today + 91; await secondLink(c, used); } continue; }
    const r = room(c) + ls.reduce((a, l) => a + Math.max(0, 0.9 * G.use[l.id].cap - G.use[l.id].used), 0);
    if (r < 1.3 * used) {
      if (!(await pniRoom(c, 1.3 * used - r, `${c}: room for its ${Math.round(used)} Gbps of transit before the cut`, p => T1IDS.includes(p.net)))) sayOnce('room' + c, `T1  ${c} keeps its transit: ${Math.round(r)} Gbps of room on its PNIs, exchanges and links for ${Math.round(used)} Gbps`);
      continue;
    }
    const near = [...new Set(linksAt(c).flatMap(l => [pairOf(l, c), ...linksAt(pairOf(l, c)).map(m => pairOf(m, pairOf(l, c)))]))];
    T1.cut[c] = { day: today, city: served(c), all: all(), used, low: low(), near };
    for (const t of by[c]) await act('cancelTransit', { id: t.id }, `${c}: transit-free (${Math.round(G.useT[t.id] || 0)} Gbps over ${nn(t.net)} moves to peers and PNIs)`);
    delete by[c];
  }
  G.transit = await st('transit');
}

/* ---------- events, seen as the state changes ---------- */
let SEEN = null;
async function snapshot() {
  const [biz, tx, pni] = await Promise.all([st('biz'), st('tx'), st('pni')]);
  return { biz: arr(biz), tx: tx && !tx.error ? tx : {}, pni: arr(pni) };
}
const MK = {}; const mk = k => { MK[k] = (MK[k] || 0) + 1; };
const ev = (s, k) => { if (k) mk(k); note('EV  ' + s); };
const MKT_LOG = /asks|now peers|exception|cut its|cuts its|eases|ended its|notice|depeer|dispute|renew|cancelled|walked away|left|leaves|haggle|grudge|transit customer|price war|Peering desk|switch/i;
const dbg = DEBUG ? fs.createWriteStream(DEBUG) : null;
async function events(log) {
  if (dbg) for (const l of log || []) dbg.write(`W${week} ${l}\n`);
  const now = await snapshot(), was = SEEN; SEEN = now;
  for (const l of log || []) if (MKT_LOG.test(l) && !/^.{0,20}(Annie|Kevin|Fiona)/.test(l)) ev('log: ' + l.slice(0, 220));
  if (!was) return;
  // Transit customers signed and gone; every customer gone (classic ones too: the business revenue), every haggle.
  const tc = x => new Map(x.biz.filter(b => b.type === 'tcust').map(b => [b.id, b])), all = x => new Map(x.biz.map(b => [b.id, b]));
  const A = tc(was), B = tc(now), A2 = all(was), B2 = all(now);
  for (const [id, b] of B) if (!A.has(id)) ev(`signed: ${b.name} ${b.bw}G in ${b.city} at $${b.rate}/Gbps`, 'signed');
  for (const [id, b] of A2) if (!B2.has(id) && b.type !== 'event') ev(`gone: ${b.type === 'tcust' ? 'transit customer' : b.type} ${b.name} ${b.bw}G in ${b.city}${b.city2 ? '-' + b.city2 : ''} ($${k$(b.bw * b.rate)}/mo, mood ${Math.round(b.mood)})`, b.type === 'tcust' ? 'gone' : 'classic gone');
  for (const [id, b] of B2) { const o = A2.get(id); if (o && o.rate !== b.rate) ev(`repriced: ${b.name} (${b.type}) rate ${o.rate} -> ${b.rate}`, 'repriced'); if (o && !o.hag && b.hag) ev(`haggle: ${b.name} asks $${b.hag.rate} (from $${b.rate})`, 'haggle'); }
  const W0 = was.tx.war || {}, W1 = now.tx.war || {};
  for (const k of new Set([...Object.keys(W0), ...Object.keys(W1)])) {
    const p0 = (W0[k] || {}).p || 0, p1 = (W1[k] || {}).p || 0, [s, c] = k.split('|');
    if (p0 !== p1) ev(`price cut: ${nn(s)} in ${c} ${pct(p0)} -> ${pct(p1)}`, p1 > p0 ? 'cut deeper' : 'cut eased');
  }
  const M0 = was.tx.m || {}, M1 = now.tx.m || {};
  for (const id in M1) {
    const a = M0[id] || {}, b = M1[id];
    if (b.gu && b.gu !== a.gu) ev(`${b.ga > today ? 'notice' : 'grudge'}: ${nn(id)} (${b.gw}) until day ${b.gu}${b.ga > today ? `, takes effect day ${b.ga}` : ''}`, b.ga > today ? 'notice' : 'grudge');
  }
  const ask0 = new Set((was.tx.ask || []).map(a => a.id));
  for (const a of now.tx.ask || []) if (!ask0.has(a.id)) ev(`request: ${nn(a.net)} wants ${a.k} at ${a.city} (${Math.round(a.g)}G)`, 'request ' + a.k);
  const p0 = new Set(was.pni.map(p => p.id));
  for (const p of now.pni) if (!p0.has(p.id) && p.sh) ev(`shared PNI: ${nn(p.net)} in ${p.city}, it pays ${pct(p.sh)}`, 'shared PNI');
}

/* ---------- the summary ---------- */
async function summary() {
  await look();
  const s = G.s, m = s.monthly, biz = arr(await st('biz')), tc = biz.filter(b => b.type === 'tcust'), pni = arr(await st('pni'));
  const by = o => Object.entries(o || {}).filter(([, v]) => v).map(([k, v]) => `${k} ${k$(v)}`).join(', ');
  say(`\n== ${s.date} (week ${week}) cash $${k$(s.cash)} | revenue $${k$(m.revenue)}/mo, costs $${k$(m.cost)}/mo, profit $${k$(m.profit)}/mo | ${s.tier} | spent this run $${k$(SPENT)}`);
  say(`   revenue: ${by(m.revenueBy)}`);
  say(`   costs:   ${by(m.costBy)}`);
  say(`   transit customers ${tc.length}, ${tc.reduce((a, b) => a + b.bw, 0)} Gbps, $${k$(tc.reduce((a, b) => a + b.bw * b.rate, 0))}/mo | transit bill $${k$(m.costBy.transit || 0)}/mo | PNIs ${pni.length} (shared ${pni.filter(p => p.sh).length}) | sessions ${s.traffic.peeringSessions} | served ${Math.round(s.traffic.servedGbps)} of ${Math.round(s.traffic.demandGbps)} Gbps | POPs ${s.counts.pops}, links ${s.counts.links}`);
  const lo = Object.keys(G.pops).filter(c => G.dem[c] > 0.5 && served(c) < 0.995).map(c => `${c} ${pct(served(c))}`);
  say(`   POPs under 100%: ${lo.join(', ') || 'none'}`);
  say(`   weeks under 97% so far: ${Object.entries(UNDER).map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}`);
  say(`   market so far: ${Object.entries(MK).map(([k, v]) => `${k} ${v}`).join(', ') || 'nothing'}`);
  say(`   actions so far: ${Object.entries(TALLY).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  say('');
}

/* ---------- the year ---------- */
// --new: the game in this process, started as the title screen starts one, with the year watcher in the page.
let GAME = null, META = null;
const RECS = [], TALLY_Y = {};
function start() {
  const [home, seed, ch, mods, pol] = NEW.split(',');
  const { load } = require('../tests/harness');
  const { WATCH } = require('./lib/sim-year');
  GAME = load({ seed: +seed, agent: true });
  PAGE = { ev: GAME.ev, w: GAME.dom.window, js: x => JSON.parse(GAME.ev(`JSON.stringify(${x})`)) };
  const ms = (mods || '').split('+').filter(Boolean);
  GAME.ev(`UI.pitched=true;beginGame('Tubes Inc',${JSON.stringify(home)},{mode:'normal',preset:'oncall',rules:{mods:${JSON.stringify(ms)}}});if(UI.pendGame)ACT.pitchSkip();UI.started=true;UI.speed=0;closeModal();ACT.charter({k:${JSON.stringify(ch || 'global')}});closeModal();compute();`);
  GAME.ev(WATCH); GAME.ev(BRK);
  META = { home, seed: +seed, charter: ch || 'global', mods: ms, policy: pol || 'open', build: process.env.SIM_BUILD || null };
  return pol;
}
// A game year closed in the page: its record, with the actions taken and the time it took.
let T_YEAR = Date.now();
function years() {
  const { row } = require('./lib/sim-year');
  const n = PAGE.js('__pw.years.length');
  while (RECS.length < n) {
    const y = PAGE.js(`__pw.years[${RECS.length}]`), r = row(y, META);
    if (SAVES) fs.writeFileSync(`${SAVES}/y${y.day / 365 | 0}.json`, PAGE.ev(`JSON.stringify({app:'series-of-tubes',version:'0',S:packSave(fedPublic(S))})`));
    r.actions = ACTS; r.actionsBy = { ...TALLY_Y }; r.seconds = Math.round((Date.now() - T_YEAR) / 1000);
    ACTS = 0; for (const k of Object.keys(TALLY_Y)) TALLY_Y[k] = 0; T_YEAR = Date.now();
    RECS.push(r);
    console.error(`${META.charter} ${META.home} s${META.seed}: year ${r.year} in ${r.seconds}s, cash $${k$(r.cash)}, revenue $${k$(r.revenue.total)} (eyeballs ${k$(r.revenue.eyeballs)}, capacity ${k$(r.revenue.capacity)}, transit customers ${k$(r.revenue.transitCustomers)}), ${r.network.pops} POPs, L${r.network.level}, ${r.actions} actions`);
  }
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ meta: META, years: RECS, pageErrors: GAME.errors.slice(0, 5), watchError: PAGE.js('__pw.err||null') }, null, 1));
}
(async () => {
  let pol = null;
  if (NEW) pol = start();
  else {
    await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'play-smart', version: '1' } });
    await fetch(URL_, { method: 'POST', headers: { ...H, 'mcp-session-id': sid }, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) });
  }
  const tb = async n => call('catalog', { name: n });
  [OPT, DF_SYS, RG, PORT] = await Promise.all([tb('OPT'), tb('DF_SYS'), tb('RG'), tb('PORT')]);
  for (const n of (await tb('NETS'))) { NETN[n.id] = n.name; NETC[n.id] = n; }
  T1IDS = Object.values(NETC).filter(n => n.type === 't1').map(n => n.id);
  for (const c of (await tb('CITIES'))) CITY[c.id] = c;
  const ops = await st('ops');
  MODEL = ops && ops.p && ops.p.routers && Number.isInteger(ops.p.routers.model) ? ops.p.routers.model : null;
  await look();
  if (NEW) {
    HOME = Object.keys(G.pops)[0]; BROKER = META.charter === 'broker';
    BIGC = new Set(Object.values(CITY).filter(x => !x.cn && !x.ixOnly && !x.off).sort((a, b) => b.P - a.P).slice(0, 15).map(x => x.id));
    if (pol && pol !== 'open') await act('peerPol', { p: pol }, `peering policy ${pol}`);
    if (BROKER) { await act('mktPreset', { v: 'all' }, 'the capacity market sells every product'); await act('mktHold', { v: 10 }, 'keeps 10% back for our own traffic'); }
  }
  say(`play-smart on ${NEW ? 'this process, ' + JSON.stringify(META) : URL_}: ${G.s.name}, ${G.s.date}, cash $${k$(cash())}, profit $${k$(G.s.monthly.profit)}/mo, ${Object.keys(G.pops).length} POPs; router model ${MODEL != null ? RG[MODEL].n : 'next class up'}; floor $${k$(FLOOR)}`);
  // The leased waves into the newest POPs: the ones to replace.
  const newest = NEW ? [] : Object.keys(G.pops).filter(c => G.pops[c].day >= Math.max(...Object.values(G.pops).map(p => p.day || 0)) - 30);
  const toReplace = REPLACE;
  REPLACE.push(...G.links.filter(l => l.kind === 'wave' && (newest.includes(l.a) || newest.includes(l.b))).map(l => l.id));
  say(`   leased waves to replace: ${toReplace.map(id => { const l = G.links.find(x => x.id === id); return `${l.a}-${l.b}`; }).join(', ') || 'none'}`);
  for (const l of G.links.filter(l => l.kind === 'spec' && !(l.ch || []).length && l.ready <= today)) say(`   note: spectrum ${l.a}-${l.b} (${l.id}) is rented and dark`);
  await summary();
  SEEN = await snapshot();
  const END = YEARS ? YEARS * 365 : Infinity;
  let still = 0;
  for (week = 1; week <= WEEKS && today < END; week++) {
    await look();
    if (NEW) { await loans(); await staff(); await outfit(HOME); }
    await market();
    if (NEW) await offers();
    if (cash() > floor()) {
      await finish();
      if (NEW) await islands();
      await replaceWaves(toReplace);
      await serve();
      await upkeep();
      if (BROKER) { await glassUp(); await seat(); if (week % 13 === 0) await cable(); }
      const grow = GROW ? week % GROW === 0 : EXPAND.includes(week) || (EXPAND.includes(week - 1) && !GREW[week - 1]);
      if (grow) GREW[week] = (AIM === 't1' && week % (2 * (GROW || 1)) === 0 && await growWant()) || (BROKER ? await growGlass() : await expand());
    }
    // The goal, whatever the cash: cutting transit saves money, and every order checks the floor itself.
    await tier1();
    let left = Math.min(7, END - today), log = [];
    const d0 = today;
    while (left > 0) {
      let a = await call('advance', { days: left });
      // A running clock (the player's tab can have one): wait for the days instead.
      if (a.error && /wait/i.test(a.error)) a = await call('wait', { days: left, maxSeconds: 600 });
      // A window left open (a win, say) holds the days: said, closed, and on.
      if (a.error && /window is open/i.test(a.error)) { const sc = await call('screen', {}); note(`a window was open (${String((sc.screen || sc).title || (sc.screen || sc).text || '').replace(/\s+/g, ' ').slice(0, 100)}): closed`); await call('act', { action: 'closeModal', args: {} }); a = await call('advance', { days: left }); }
      if (a.error) { note('advance: ' + a.error.slice(0, 200)); break; }
      log = log.concat(a.log || []); left -= a.daysRun || left;
      if (a.stoppedBecause) { note(`time stopped: ${a.stoppedBecause}`); const sc = await call('screen', {}); if (sc.question || NEW) await call('act', { action: 'closeModal', args: {} }); if (/bankrupt/i.test(a.stoppedBecause)) { week = WEEKS + 1; break; } }
    }
    await look();
    await events(log);
    if (NEW) note(`cash $${k$(cash())}, $${k$(G.s.monthly.revenue)}/mo in, $${k$(G.s.monthly.cost)}/mo out`);
    if (NEW) {
      if (G.s.lost) { PAGE.ev('__pw.end()'); say(`bankrupt on day ${today}`); META.bankrupt = today; }
      years();
      if (G.s.lost) break;
      // Time that will not move is a stall: said, and the game ends there.
      still = today > d0 ? 0 : still + 1;
      if (still >= 3) { say(`stalled on day ${today}`); META.stalled = today; years(); break; }
    }
    if (week % EVERY === 0 || week === WEEKS) await summary();
  }
  if (NEW) { years(); GAME.dom.window.close(); }
  if (out) await new Promise(r => out.end(r));
  if (NEW) process.exit(0);
})().catch(e => { console.error('play-smart:', e.stack || e.message); process.exit(1); });
