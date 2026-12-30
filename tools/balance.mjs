// npm run balance -- [sides] [rounds] [--hard=.66] [--easy=.93] [--battles=20] [--write]
// Finds the enemy crew skill that gives the win rate we want: fight, move the number, fight again on new battles.
// Hard aims at two wins in three for the bot. Easy only has to be won at least as often as --easy.
// Skill changes how fast and how well their crews see, aim and reload. It never changes armour or guns. Smaller is easier.
import {S, sides, args, winRate, eachSide, table, pct} from './lib.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
const a = args(), list = sides(a._[0]), rounds = +a._[1] || 4, HARD = +a.hard || .66, EASY = +a.easy || .93, n = +a.battles || 20;

const res = await eachSide(import.meta.url, list, side => {
  const at = (level, k, set) => { S.SK[side][level] = k; return winRate({side, level}, n, set) };
  let hard = S.SK[side][2], easy = S.SK[side][1];
  const was = {hard, easy}, H = [], E = [];
  for (let r = 0; r < rounds; r++) {
    const w = at(2, hard, r);
    H.push([hard, w]);
    hard *= Math.exp((w - HARD) * (r < 2 ? 1.7 : 1));
    if (!r || E.at(-1)[1] < EASY) { const v = at(1, easy, 50 + r); E.push([easy, v]); if (v < EASY) easy *= v < .8 ? .4 : .65 }
  }
  // twenty battles are noisy, so meet half way between the last guess and the round that came nearest
  const near = H.reduce((b, q) => Math.abs(q[1] - HARD) < Math.abs(b[1] - HARD) ? q : b);
  return {was, H, E, easy: +easy.toFixed(3), hard: +Math.sqrt(hard * near[0]).toFixed(3)};
});
const show = L => L.map(([k, w]) => `${+k.toFixed(2)}:${pct(w)}`).join(' ');
table(['side', 'Easy was', 'now', 'Hard was', 'now', 'Easy tried', 'Hard tried'], res.map(([s, r]) => [s, r.was.easy, r.easy, r.was.hard, r.hard, show(r.E), show(r.H)]));
if (a.write) {
  const f = new URL('../src/sim.js', import.meta.url), t = readFileSync(f, 'utf8'), i = t.indexOf('const SK={'), j = t.indexOf('};', i);
  if (i < 0) throw new Error('const SK={ is not in src/sim.js');
  const SK = structuredClone(S.SK);
  for (const [s, r] of res) { SK[s][1] = r.easy; SK[s][2] = r.hard }
  writeFileSync(f, t.slice(0, i) + 'const SK=' + JSON.stringify(SK).replaceAll('"', '').slice(0, -1) + t.slice(j));
  console.log('\nwritten to src/sim.js. Run npm test.');
} else console.log('\nnothing written. Add --write to put these into src/sim.js.');
