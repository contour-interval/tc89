// npm run fields -- [sides] [battles]
// Are the lines any good in a real battle? For each ridge a defender holds: how much of the time he can see anybody, how far off
// they are when he is set, how far off when he first fires, and how much shooting is done there. Hard
import {S, sides, args, battle, seed, eachSide, table, pct, alive} from './lib.mjs';
const a = args(), n = +a._[1] || 16, list = sides(a._[0] || 'us,de,uk,ca,se,bg,il,sn,ly,nk');

const res = await eachSide(import.meta.url, list, side => {
  const L = [0, 1, 2].map(() => ({secs: 0, sees: 0, times: 0, setAt: 0, first: 0, firsts: 0, mine: 0, theirs: 0}));
  for (let i = 0; i < n; i++) {
    let line = -1, fired = 0; const opened = new Set();
    battle({side, seed: seed(i), after: G => {
      const q = L[G.bp], E = alive(G).filter(e => !e.fl), d = e => Math.hypot(e.x - G.x, e.z - G.z), near = E.length ? Math.min(...E.map(d)) : NaN;
      q.theirs += G.events.filter(e => e.type === 'pfire').length;
      if (G.fired > fired) { fired = G.fired; q.mine++; if (!opened.has(G.bp) && near) { opened.add(G.bp); q.first += near; q.firsts++ } }
      if (G.move) return;
      if (line !== G.bp) { line = G.bp; q.times++; q.setAt += near || 0 }
      q.secs += .1;
      const eye = S.eyeAt(G, G.x, G.z, 2);
      if (E.some(e => d(e) < 2300 && S.los(G, eye, S.topOf(e)))) q.sees += .1;
    }});
  }
  return L;
});
const m = (t, k) => k ? Math.round(t / k) : '-';
table(['side', 'line', 'held', 'secs', 'sees them', 'they are at', 'first shot', 'your shots', 'platoon shots'], res.flatMap(([s, L]) => L.map((q, b) => [b ? '' : s, b + 1, `${q.times}/${n}`, Math.round(q.secs / n), q.secs ? pct(q.sees / q.secs) : '-', m(q.setAt, q.times), m(q.first, q.firsts), (q.mine / n).toFixed(1), (q.theirs / n).toFixed(1)])));
