// npm run gun -- [sides] [battles]
// Your own gun by range: of the rounds you fire at tanks and carriers, how many hit, how many put him out, and how many destroy him outright.
// And how long a player lives who does nothing at all. Hard. An autocannon counts each burst as one round
import {S, sides, args, battle, seed, eachSide, table, pct} from './lib.mjs';
const a = args(), n = +a._[1] || 16, list = sides(a._[0] || 'us,de,uk,su,bg,sz,vd');
const BAND = [[0, 800], [800, 1200], [1200, 1600], [1600, 2000], [2000, 9999]];
const MISS = /Gunner: miss/, BANK = /into the bank/, KILL = /[Tt]arget destroyed!/, OUT = /track hit|his gun is out|took his track|sights are gone/;
const res = await eachSide(import.meta.url, list, side => {
  const R = BAND.map(() => ({shots: 0, hits: 0, out: 0, kills: 0})), idle = [];
  for (let i = 0; i < n; i++) {
    let flying = [];
    battle({side, seed: seed(i), after: G => {
      const landed = flying.filter(s => s.done && s.e && s.e.type !== 'TEAM' && s.e.type !== 'HELO');
      flying = [...G.shells];
      if (landed.length !== 1) return; // two at once cannot be told apart
      const s = landed[0], q = R[BAND.findIndex(([lo, hi]) => s.R >= lo && s.R < hi)], said = G.events.filter(e => e.type === 'say').map(e => e.t).join('|');
      q.shots++;
      if (MISS.test(said) || BANK.test(said)) return;
      q.hits++;
      if (KILL.test(said)) { q.kills++; q.out++ } else if (OUT.test(said)) q.out++;
    }});
    const G = S.newGame(2, seed(i), side);
    G.hatch = 1;
    for (let q = 0; q < 3000 && !G.over; q++) { S.step(G, .1); G.events.length = 0 }
    idle.push(G.over ? G.time : 300);
  }
  return {R, idle: idle.sort((p, q) => p - q)[n >> 1]};
});
table(['side', ...BAND.map(([p, q]) => q > 9000 ? `past ${p} m` : `${p}-${q} m`), 'sits still, lives'], res.map(([s, r]) => [s, ...r.R.map(q => q.shots ? [q.hits, q.out, q.kills].map(v => pct(v / q.shots)).join(' ') + ` (${q.shots})` : '-'), r.idle >= 300 ? '5 min or more' : Math.round(r.idle) + ' s']));
console.log('\nIn each cell: hit, put out of the fight, destroyed outright, and the number of rounds.');
