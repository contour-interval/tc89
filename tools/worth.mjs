// npm run worth -- [sides] [battles]
// What is each kind of support, and each threat, worth? Take it away and fight the same battles again
import {sides, args, battle, seed, won, eachSide, table, pct} from './lib.mjs';
const a = args(), list = sides(a._[0] || 'us,su'), n = +a._[1] || 24;
const WITHOUT = {
  'everything': null,
  'no artillery': G => { G.fs.he = 0 },
  'no smoke': G => { G.fs.sm = 0; G.pop = 0 },
  'no big strike': G => { G.bigN = 0 },
  'no enemy infantry': G => { G.footT = 1e9; G.inf = [] },
  'no enemy aircraft': G => { G.jetT = 1e9; G.heliT = 1e9 },
};
const res = await eachSide(import.meta.url, list, side => Object.values(WITHOUT).map(before => {
  let w = 0, t = 0;
  for (let i = 0; i < n; i++) { const G = battle({side, seed: seed(i), before}); w += won(G); t += G.time }
  return [w / n, t / n];
}));
table(['', ...res.flatMap(([s]) => [s, 'secs'])], Object.keys(WITHOUT).map((k, i) => [k, ...res.flatMap(([, r]) => [pct(r[i][0]), Math.round(r[i][1])])]));
