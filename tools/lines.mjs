// npm run lines -- <sides> [--line=2] [--try=12] [--write]
// Where should a defender's ridges be? This is maximal covering: choose three firing points for each line that together see the most
// of the ground from 450 to 1850 m in front, weighted for the ranges that matter, with a fold behind to leave by.
//   --line=N    only this line (1, 2 or 3)
//   --try=N     fight N Hard battles on the best few candidates and choose by what they could see in practice, not on paper
//   --write     put the result into src/geo.js. Without it nothing changes
import {S, sides, args, battle, seed, won, eachSide, pct, alive} from './lib.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
const a = args();
if (!a._[0]) { console.error('which side? For example: npm run lines -- us --line=2 --try=12'); process.exit(1) }
const list = sides(a._[0]), RANGE = [450, 650, 850, 1050, 1250, 1450, 1650, 1850], WEIGHT = [.6, 1, 1.2, 1.2, 1.2, 1.1, .9, .7], ONE = +a.line || 0, TRY = a.try === true ? 12 : +a.try || 0;
const mean = v => v.reduce((t, q) => t + q, 0) / v.length;

function search(side) {
  S.newGame(1, 5, side);
  const old = S.GEO.ridges.map(l => l.map(p => [...p])), cx0 = S.CX[0], z0 = old.map(l => mean(l.map(p => p[1]))), x0 = old.map(l => mean(l.map(p => p[0])));
  // they converge on whoever is shooting at them, so the ground that matters leans towards the firing point
  const rate = (x, z) => {
    if (S.forest(x, z) || S.forest(x, z - 22) || S.forest(x, z + 14) || S.steepAt(x, z) > .24) return null;
    const cx = cx0 + .75 * (x - cx0), y = S.H(x, z), eye = {x, y: y + 2.6, z}, tank = (dx, r) => ({x: cx + dx, y: S.H(cx + dx, z - r) + 2.3, z: z - r});
    let see = 0, all = 0;
    RANGE.forEach((r, i) => { for (let dx = -450; dx <= 450; dx += 90) { all += WEIGHT[i]; if (S.los(null, eye, tank(dx, r), true)) see += WEIGHT[i] } });
    let hid = 0, h = 0, hull = 0, u = 0;
    for (const back of [90, 170]) for (const r of [900, 1400]) for (const dx of [-250, 0, 250]) { h++; if (!S.los(null, tank(dx, r), {x, y: S.H(x, z + back) + 2.2, z: z + back}, true)) hid++ }
    for (const r of [700, 1100, 1500]) for (const dx of [-250, 0, 250]) { u++; if (!S.los(null, tank(dx, r), {x, y: y + 1, z}, true)) hull++ }
    return {x: Math.round(x), z: Math.round(z), see: see / all, score: see / all + .22 * hid / h + .08 * hull / u};
  };
  const worth = (L, lx) => mean(L.map(q => q.score)) + .25 * Math.min(...L.map(q => q.see)) - Math.abs(L[1].x - lx) / 2600;
  const now = old.map(l => l.map(([x, z]) => rate(x, z) || {x, z, see: 0, score: 0})), out = [], best = old.map(l => l.map(p => [...p]));
  for (const b of [0, 1, 2]) {
    if (ONE && b !== ONE - 1) continue;
    const pz = b ? mean(best[b - 1].map(p => p[1])) : 0, lx = b ? best[b - 1][1][0] : cx0, lo = b ? Math.max(pz + 980, z0[b] - 420) : z0[0] - 170, hi = b ? Math.min(pz + 1420, z0[b] + 420, b === 2 ? 2120 : Infinity) : z0[0] + 230, cells = [];
    for (let z = lo; z <= hi; z += 30) for (let x = Math.max(-700, x0[b] - 900); x <= Math.min(2700, x0[b] + 900); x += 40) { const q = rate(x, z); if (q && q.see > .2) cells.push(q) }
    const top = cells.sort((p, q) => q.score - p.score).slice(0, 420), beside = (p, q) => { const d = q.x - p.x; return d >= 150 && d <= 330 && Math.abs(q.z - p.z) <= 110 }, T = [];
    for (const m of top.slice(0, 260)) { let B = null, w = -1; const R = top.filter(q => beside(m, q)); for (const l of top) if (beside(l, m)) for (const r of R) { const v = worth([l, m, r], lx); if (v > w) { w = v; B = [l, m, r] } } if (B) T.push([w, B]) }
    T.sort((p, q) => q[0] - p[0]);
    const pick = []; // the best, and then the best that are somewhere else
    for (const t of T) if (pick.length < (TRY ? 5 : 1) && pick.every(p => Math.hypot(p[1][1].x - t[1][1].x, p[1][1].z - t[1][1].z) > 220)) pick.push(t);
    const row = {line: b + 1, now: now[b].map(q => q.see), nowWorth: worth(now[b], lx), pick: pick.map(([w, B]) => ({worth: w, see: B.map(q => q.see), at: B.map(q => [q.x, q.z])}))};
    if (TRY) { row.nowTried = fight(side, best, b); for (const p of row.pick) p.tried = fight(side, best.map((l, i) => i === b ? p.at : l), b); row.pick.sort((p, q) => q.tried.value - p.tried.value) }
    const p = row.pick[0], better = p && (TRY ? p.tried.value > row.nowTried.value + .05 : p.worth > row.nowWorth + .07);
    if (better) { best[b] = p.at; row.take = true }
    out.push(row);
  }
  return {war: S.NATIONS[side].war, rows: out, ridges: best};
}
// what the line is worth when somebody is really coming: time in view, with a win counting a little
function fight(side, ridges, b) {
  const id = S.NATIONS[side].war, keep = S.GEO.ridges;
  const put = r => { S.newGame(1, 5, side); S.GEO.ridges = r; S.setGeo(Object.keys(OTHER).find(k => k !== id)); S.setGeo(id) };
  put(ridges);
  let see = 0, secs = 0, w = 0;
  for (let i = 0; i < TRY; i++) w += won(battle({side, seed: seed(i), after: G => {
    if (G.bp !== b || G.move) return;
    secs += .1;
    const eye = S.eyeAt(G, G.x, G.z, 2);
    if (alive(G).some(e => !e.fl && Math.hypot(e.x - G.x, e.z - G.z) < 2300 && S.los(G, eye, S.topOf(e)))) see += .1;
  }}));
  put(keep);
  const s = secs ? see / secs : 0;
  return {see: s, wins: w / TRY, value: s + .3 * w / TRY};
}
const OTHER = {fulda: 1, kas: 1};

const res = await eachSide(import.meta.url, list, search), of3 = v => v.map(q => Math.round(q * 100)).join('/');
for (const [s, r] of res) for (const q of r.rows) {
  const tried = t => t ? `, in battle ${pct(t.see)}, wins ${pct(t.wins)}` : '';
  console.log(`${s} line ${q.line}  now sees ${of3(q.now)}%${tried(q.nowTried)}`);
  if (!q.pick.length) console.log('   nothing on this map comes close to a better one');
  for (const p of q.pick) console.log(`   ${q.take && p === q.pick[0] ? 'better' : '      '}  ${of3(p.see)}%${tried(p.tried)}   ${JSON.stringify(p.at)}`);
}
const changed = res.filter(([, r]) => r.rows.some(q => q.take));
if (a.write && changed.length) {
  // lines found this way are kept together near the end of geo.js and laid over the ones from the map scripts
  const f = new URL('../src/geo.js', import.meta.url), t = readFileSync(f, 'utf8'), m = t.match(/for\(const\[k,v\]of Object\.entries\((\{.*?\})\)\)GEOS\[k\]\.ridges=v;/);
  if (!m) throw new Error('the table of moved lines is not in src/geo.js');
  const T = JSON.parse(m[1]);
  for (const [, r] of changed) T[r.war] = r.ridges;
  writeFileSync(f, t.replace(m[1], () => JSON.stringify(T)));
  console.log('\nwritten to src/geo.js. Run npm test, then npm run balance on the same sides.');
} else console.log(changed.length ? '\nnothing written. Add --write to use the ones marked better.' : '\nnothing better found.');
