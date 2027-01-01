// did a change alter how the battle plays? Fights the same seeded battles with two builds and lists any that differ.
//   npm run build && mkdir -p out && cp dist/sim.cjs out/before.cjs    (before the change)
//   npm run same                                                      (after it)
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {S, ALL, seed} from './lib.mjs';

const old = new URL('../out/before.cjs', import.meta.url);
if (!existsSync(old)) { console.error('no out/before.cjs. Make it before the change: npm run build && mkdir -p out && cp dist/sim.cjs out/before.cjs'); process.exit(1) }
const B = createRequire(import.meta.url)('../out/before.cjs');

const fight = (sim, side, level, sd) => {
  const G = sim.newGame(level, sd, side), bot = sim.newBot(), at = o => [o.x, o.z, !!o.dead];
  let ticks = 0;
  for (; ticks < 12000 && !G.over; ticks++) { sim.step(G, .1); sim.botStep(G, .1, bot); G.events.length = 0 }
  return JSON.stringify([ticks, G.over, at(G), G.en.map(at), G.plt.map(at)]);
};

const differ = [];
for (const side of ALL) for (const level of [1, 2]) for (const i of [0, 1])
  if (fight(B, side, level, seed(i)) !== fight(S, side, level, seed(i))) differ.push(`${side} level ${level} battle ${i}`);
console.log(`${ALL.length * 4} battles, ${differ.length} differ`);
if (differ.length) { console.log(differ.join('\n')); process.exit(1) }
