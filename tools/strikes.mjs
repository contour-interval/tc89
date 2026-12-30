// npm run strikes -- [sides] [battles]
// What do the big calls do: jets, helicopters, rockets? Hard
import {sides, args, battle, seed, eachSide, table, pct} from './lib.mjs';
const a = args(), n = +a._[1] || 20, list = sides(a._[0] || 'us,de,uk,su,bg,nk');
const res = await eachSide(import.meta.url, list, side => {
  const o = {jets: 0, kills: 0, nothing: 0, lifts: 0};
  for (let i = 0; i < n; i++) {
    let c = null, l = null;
    battle({side, seed: seed(i), after: G => {
      if (G.lift && G.lift !== l) o.lifts++;
      l = G.lift || null;
      if (G.cas && G.cas !== c) { c = G.cas; o.jets++ }
      if (c && !G.cas) { o.kills += c.k || 0; if (!c.k) o.nothing++; c = null }
    }});
  }
  return o;
});
table(['side', 'strikes a battle', 'helicopters a battle', 'kills each strike', 'strikes that killed nothing'], res.map(([s, o]) => [s, (o.jets / n).toFixed(1), (o.lifts / n).toFixed(1), o.jets ? (o.kills / o.jets).toFixed(2) : '-', o.jets ? pct(o.nothing / o.jets) : '-']));
