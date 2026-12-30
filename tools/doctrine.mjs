// npm run doctrine -- [sides] [battles]
// Do they fight the way they are supposed to? Counts what each enemy style does, and measures how well a company keeps its line. Hard.
//   Soviet style (S): a line formed behind cover, all of them moving together; in defence nobody fires until you do
//   NATO style (N): half of a platoon moves while the other half watches; in defence a few shots and then another position
import {S, sides, args, battle, seed, won, eachSide, table, pct} from './lib.mjs';
const a = args(), n = +a._[1] || 16, list = sides(a._[0] || 'us,de,sn,td,tr,su,dd,bg,nk');
const mid = v => [...v].sort((p, q) => p - q)[v.length >> 1], mean = v => v.length ? v.reduce((t, q) => t + q, 0) / v.length : null;

const res = await eachSide(import.meta.url, list, side => {
  const o = {wins: 0, style: '', lines: 0, sacks: 0, shifts: 0, flanked: 0, off: [], wide: [], one: 0, both: 0};
  for (let i = 0; i < n; i++) {
    const measured = new Set(), moved = new Set(); let t = 0, round = false;
    const G = battle({side, seed: seed(i), after: G => {
      o.style = S.way(G) || '-';
      if (G.fw9) round = true;
      for (const e of G.events) if (e.type === 'say' && /waiting for\. All of them/.test(e.t)) o.sacks++;
      for (const e of G.en) if (e.mv2) moved.add(e.id + ':' + Math.round(e.mv2[2].x));
      // thirty seconds after the order to go: how far is the middle tank from its place, and how wide is the line?
      for (const K of G.lines || []) if (K.go && !K.end && G.time - K.go >= 30 && !measured.has(K)) {
        measured.add(K);
        const T = K.L.filter(e => !e.dead && !e.fk && !e.mk && e.type === 'T72');
        if (T.length > 2) { o.off.push(mid(T.map(e => Math.abs(e.z - (K.z - e.back))))); o.wide.push(Math.max(...T.map(e => e.x)) - Math.min(...T.map(e => e.x))) }
      }
      if (G.time - t < 4 || G.hold || G.push) return;
      t = G.time;
      for (const team of new Set(G.en.map(e => e.team).filter(Boolean))) {
        const M = G.en.filter(e => e.team === team && e.sec != null && !e.dead && !e.fk && !e.mk && !e.def && !(e.pause > 0) && !(e.jink > 0) && e.z < G.z - 700 && Math.hypot(e.x - G.x, e.z - G.z) < 2250);
        const go = new Set(M.filter(e => Math.hypot(e.vx, e.vz) > 1).map(e => e.sec));
        if (M.length > 2 && go.size) go.size > 1 ? o.both++ : o.one++;
      }
    }});
    o.wins += won(G); o.lines += (G.lines || []).filter(K => K.go).length; o.shifts += moved.size; o.flanked += round;
  }
  return o;
});
const per = v => (v / n).toFixed(1), r0 = v => v == null ? '-' : Math.round(v);
table(['side', 'enemy', 'wins', 'lines', 'middle tank off by, m', 'line width, m', 'came round', 'sacks sprung', 'one half moving', 'changed position'],
  res.map(([s, o]) => [s, o.style, pct(o.wins / n), per(o.lines), r0(mean(o.off)), r0(mean(o.wide)), pct(o.flanked / n), per(o.sacks), o.one + o.both ? pct(o.one / (o.one + o.both)) : '-', per(o.shifts)]));
console.log('\nLines, sacks and changes of position are per battle.');
