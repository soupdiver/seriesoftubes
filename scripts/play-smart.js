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
   A token: SOT_MCP_TOKEN=… (sent as Authorization: Bearer). */
const fs = require('node:fs');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const URL_ = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--'))) || 'http://127.0.0.1:7781/mcp';
const WEEKS = +opt('--weeks', 52), EVERY = +opt('--every', 13), FLOOR = +opt('--floor', 2e6);
const EXPAND = opt('--expand', '8,30').split(',').filter(Boolean).map(Number), LOG = opt('--log', null);
const DEBUG = opt('--debug', null); // a file for every line of the game's log, as it came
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
async function call(name, args = {}) {
  const m = await rpc('tools/call', { name, arguments: args });
  if (m.error) return { error: JSON.stringify(m.error) };
  const txt = (m.result.content || []).map(c => c.text).join('\n');
  if (m.result.isError) return { error: txt };
  try { return JSON.parse(txt); } catch { return { error: txt }; }
}
const st = path => call('state', { path });
const res = path => call('results', { path });
const quote = async (action, args) => { const r = await call('act', { action, args, dryRun: true }); return r.quote || { blocked: [r.error || r.outcome] }; };

/* ---------- the log ---------- */
let week = 0, today = 0;
const out = LOG ? fs.createWriteStream(LOG) : null;
const say = s => { console.log(s); if (out) out.write(s + '\n'); };
const note = (s) => say(`W${String(week).padStart(2)} ${dateOf(today)}  ${s}`);
let dateOf = d => 'day ' + d;
const k$ = x => (Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : Math.abs(x) >= 1000 ? Math.round(x / 1000) + 'k' : String(Math.round(x)));
const pct = x => Math.round(x * 100) + '%';

// What every action did, kept for the summary.
const TALLY = {};
const tally = k => { TALLY[k] = (TALLY[k] || 0) + 1; };
let SPENT = 0;
// Run an action and say why. Applied: the money it took is counted; anything else is logged with the game's words.
async function act(action, args, why) {
  const r = await call('act', { action, args });
  const ok = r.outcome === 'applied';
  const said = (r.toasts || []).map(t => String(t).replace(/<[^>]+>/g, '')).join(' / ').slice(0, 200);
  if (ok) { SPENT += r.charged || 0; tally(action); }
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
const canSpend = x => cash() - x >= FLOOR;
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
  if (cls >= 0) return false;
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
async function light(l, need, why) {
  let os = await offered(l.id);
  if (!os.length) { let up = false; for (const c of [l.a, l.b]) up = (await routerUp(c, `routers that take optics on ${l.a}-${l.b}`, 1)) || up; if (up) os = await offered(l.id); }
  os = os.map(o => ({ o, g: modeG(o, Math.ceil(l.km / ((l.regen | 0) + 1)), l.sys, l.sub) })).filter(x => x.g > 0);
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
const NOSALE = new Set(); // pairs where neither dark fiber nor spectrum is sold
async function newGlass(a, b, need, why) {
  if (NOSALE.has(pairKey(a, b))) return { none: true };
  const info = await routeInfo(a, b);
  if (!info) { note(`WAIT ${a}-${b}: the link window could not be read (a window of the player's in the way?)`); return { wait: true }; }
  if (!info.df && !info.spec) { NOSALE.add(pairKey(a, b)); return { none: true }; }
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
  const fit = PORT.findIndex(p => p.g >= need * 1.5), tier = fit < 0 ? PORT.length - 1 : fit;
  for (const n of (await sellers(c)).filter(n => !ts.some(t => t.net === n)).slice(0, 3)) {
    const q = await quote('buyTransit', { city: c, net: n, tier });
    if (q.blocked.length || !canSpend(q.setup)) continue;
    const a = await act('buyTransit', { city: c, net: n, tier }, why);
    if (a.ok) return true;
    if (/rout|ルーター|라우터/i.test(a.said)) { await routerUp(c, `router for a transit port in ${c}`); if ((await act('buyTransit', { city: c, net: n, tier }, 'again, after the router')).ok) return true; }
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
    if (!did) did = await moreTransit(c, gap, `${why}: more transit here`);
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
async function replaceWaves(ids) {
  for (const id of ids) {
    const w = G.links.find(l => l.id === id); if (!w) continue;
    if (!REPL[id]) {
      const r = await newGlass(w.a, w.b, Math.max(400, (G.use[id] || {}).used || 0) * 2, `replace the leased wave ${w.a}-${w.b} (${(w.tier != null ? ['10G', '100G', '400G', '800G', '1.6T', '6.4T', '12.8T'][w.tier] : '')})`);
      if (r.link) REPL[id] = r.link.id;
      else if (r.none) { REPL[id] = 'none'; note(`KEEP the leased wave ${w.a}-${w.b}: nobody sells dark fiber or spectrum on this route`); }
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
  for (const a of (await st('tx.ask')) || []) {
    const c = ixCity(a.city), what = `${nn(a.net)} asks for ${a.k === 'pni' ? 'a PNI' : 'peering'} at ${a.city} (${Math.round(a.g)} Gbps, ratio ${(a.r / 100 || 0).toFixed(2)})`;
    if (a.k === 'peer') { await act('txAsk', { id: a.id, yes: a.g >= 1 }, `${what}: ${a.g >= 1 ? 'yes' : 'no, under 1 Gbps'}`); tally(a.g >= 1 ? 'peer yes' : 'peer no'); continue; }
    if (cash() < FLOOR) { note(`WAIT ${what}: cash under the floor`); continue; }
    let r = await act('txAsk', { id: a.id, yes: true }, `${what}: yes`);
    const still = async () => ((await st('tx.ask')) || []).some(x => x.id === a.id);
    if (await still()) {
      if (/rout|ルーター|라우터/i.test(r.said) && (await routerUp(c, `router ports for ${nn(a.net)}'s PNI in ${c}`))) r = await act('txAsk', { id: a.id, yes: true }, `${what}: yes, after the router`);
      if (await still()) { await act('txAsk', { id: a.id, yes: false }, `${what}: cannot be ordered (${r.said.slice(0, 120)}), so no`); tally('pni no'); continue; }
    }
    tally('pni yes');
  }
  // Transit prospects: signed where the city is served and its routers have the room.
  await look();
  for (const o of ((await st('offers')) || []).filter(o => o.type === 'tcust')) {
    const c = o.city, room = rtrUse(c) * (G.nc[c] || 0) + o.bw <= 0.9 * (G.nc[c] || 0);
    const what = `transit prospect ${o.name} ${o.bw}G in ${c} at $${o.rate}/Gbps`;
    if (served(c) >= SERVED_OK && room) { const a = await act('accept', { id: o.id }, `${what}: ${c} served ${pct(served(c))}, routers have room`); if (a.ok) tally('signed'); continue; }
    if (served(c) >= SERVED_OK && !room && (await routerUp(c, `room for ${what}`))) { await look(); if ((await act('accept', { id: o.id }, `${what}: after the router`)).ok) { tally('signed'); continue; } }
    if (o.exp - today <= 7) await act('decline', { id: o.id }, `${what}: ${c} cannot carry it (served ${pct(served(c))}, routers ${pct(rtrUse(c))})`);
  }
  // Haggles (transit customers and classic ones alike): match up to 15% off, meet halfway up to 30%, else let go.
  for (const b of ((await st('biz')) || []).filter(b => b.hag)) {
    const off = 1 - b.hag.rate / b.rate, k = off <= 0.15 ? 'renewMatch' : off <= 0.30 ? 'renewMeet' : 'renewLet';
    await act(k, { id: b.id }, `${b.name} (${b.bw}G in ${b.city}) haggles ${pct(off)} off $${b.rate}`);
  }
}

/* ---------- growing ---------- */
// A new city where it pays: the biggest city near a POP on the same land, by people per km of fiber to it.
async function expand() {
  const pops = Object.keys(G.pops), hav = (a, b) => { const t = Math.PI / 180, dl = (b.lat - a.lat) * t, dn = (b.lon - a.lon) * t, x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const cand = Object.values(CITY).filter(x => !G.pops[x.id] && !x.cn && !x.ixOnly && !x.off).map(x => {
    let from = null, km = Infinity; for (const p of pops) if (CITY[p].land === x.land) { const d = hav(CITY[p], x); if (d < km) { km = d; from = p; } }
    return { c: x.id, from, km, score: x.P / (1 + km / 1000) };
  }).filter(x => x.from && x.km < 1200).sort((a, b) => b.score - a.score).slice(0, 4);
  for (const { c, from, km } of cand) {
    const qp = await quote('buildPop', { city: c }); if (qp.blocked.length) continue;
    if (!canSpend(qp.setup + 1.5e6)) { note(`WAIT growing to ${c}: cash`); return false; }
    const why = `new city ${CITY[c].name} (${CITY[c].P} people-units, ${Math.round(km)} km from ${from})`;
    const r = await newGlass(from, c, 800, why);
    if (!r.link) continue;
    await look();
    if (!G.pops[c]) continue;
    await routerUp(c, `${CITY[c].name}: the owner's router before anything is plugged in`, MODEL != null ? RG[MODEL].cls : 1);
    await act('launchBB', { city: c }, `${CITY[c].name}: broadband`);
    await moreTransit(c, 400, `${CITY[c].name}: transit`);
    const x = await call('city', { city: c });
    for (const e of x.exchanges || []) {
      const b = await act('buyIx', { city: e.id, tier: 2, signed: true }, `${CITY[c].name}: a port at ${e.name}`);
      if (b.ok) { await act('rs', { city: e.id }, `${e.name}: the route server`); await act('peerAll', { city: e.id }, `${e.name}: everyone who says yes`); }
    }
    PEND[c] = today + 14;
    return true;
  }
  note('no city to grow into today');
  return false;
}

/* ---------- events, seen as the state changes ---------- */
let SEEN = null;
async function snapshot() {
  const [biz, tx, pni] = await Promise.all([st('biz'), st('tx'), st('pni')]);
  return { biz: biz || [], tx: tx || {}, pni: pni || [] };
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
  const s = G.s, m = s.monthly, biz = (await st('biz')) || [], tc = biz.filter(b => b.type === 'tcust'), pni = (await st('pni')) || [];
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
(async () => {
  await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'play-smart', version: '1' } });
  await fetch(URL_, { method: 'POST', headers: { ...H, 'mcp-session-id': sid }, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) });
  const tb = async n => call('catalog', { name: n });
  [OPT, DF_SYS, RG, PORT] = await Promise.all([tb('OPT'), tb('DF_SYS'), tb('RG'), tb('PORT')]);
  for (const n of (await tb('NETS'))) NETN[n.id] = n.name;
  for (const c of (await tb('CITIES'))) CITY[c.id] = c;
  const ops = await st('ops');
  MODEL = ops && ops.p && ops.p.routers && Number.isInteger(ops.p.routers.model) ? ops.p.routers.model : null;
  await look();
  say(`play-smart on ${URL_}: ${G.s.name}, ${G.s.date}, cash $${k$(cash())}, profit $${k$(G.s.monthly.profit)}/mo, ${Object.keys(G.pops).length} POPs; router model ${MODEL != null ? RG[MODEL].n : 'next class up'}; floor $${k$(FLOOR)}`);
  // The leased waves into the newest POPs: the ones to replace.
  const newest = Object.keys(G.pops).filter(c => G.pops[c].day >= Math.max(...Object.values(G.pops).map(p => p.day || 0)) - 30);
  const toReplace = G.links.filter(l => l.kind === 'wave' && (newest.includes(l.a) || newest.includes(l.b))).map(l => l.id);
  say(`   leased waves to replace: ${toReplace.map(id => { const l = G.links.find(x => x.id === id); return `${l.a}-${l.b}`; }).join(', ') || 'none'}`);
  for (const l of G.links.filter(l => l.kind === 'spec' && !(l.ch || []).length && l.ready <= today)) say(`   note: spectrum ${l.a}-${l.b} (${l.id}) is rented and dark`);
  await summary();
  SEEN = await snapshot();
  for (week = 1; week <= WEEKS; week++) {
    await look();
    await market();
    if (cash() > FLOOR) {
      await finish();
      await replaceWaves(toReplace);
      await serve();
      await upkeep();
      if (EXPAND.includes(week) || (EXPAND.includes(week - 1) && !GREW[week - 1])) GREW[week] = await expand();
    }
    let left = 7, log = [];
    while (left > 0) {
      let a = await call('advance', { days: left });
      // A running clock (the player's tab can have one): wait for the days instead.
      if (a.error && /wait/i.test(a.error)) a = await call('wait', { days: left, maxSeconds: 600 });
      if (a.error) { note('advance: ' + a.error.slice(0, 200)); break; }
      log = log.concat(a.log || []); left -= a.daysRun || left;
      if (a.stoppedBecause) { note(`time stopped: ${a.stoppedBecause}`); const sc = await call('screen', {}); if (sc.question) await call('act', { action: 'closeModal', args: {} }); if (/bankrupt/i.test(a.stoppedBecause)) { week = WEEKS + 1; break; } }
    }
    await look();
    await events(log);
    if (week % EVERY === 0 || week === WEEKS) await summary();
  }
  if (out) out.end();
})().catch(e => { console.error('play-smart:', e.stack || e.message); process.exit(1); });
