// npm run ablation -- [sides] [battles]
// What makes Hard hard? Change one thing at a time, fight the same battles again, and see how much the win rate moves.
// The parts do not add up to the whole: what is left over is in numbers that change with the level inside the rules.
import {S, sides, args, winRate, eachSide, table, pct, plusMinus} from './lib.mjs';
const a = args(), list = sides(a._[0] || 'us,de,uk,su,dd,nk,bg'), n = +a._[1] || 24;

const CHANGES = {
  'Hard as it is': () => ({}),
  'their crews as on Easy': s => ({skill: S.SK[s][1]}),
  'one wave fewer': () => ({level: {waves: 2}}),
  'no flanking, sharing or remembering': () => ({level: {flank: false, share: 0, react: false, memory: false, hunt: false}}),
  'no guns shelling you': () => ({level: {arty: 0, hunt: false}}),
  'every enemy marked for you': () => ({level: {markers: true}}),
  'you without artillery and jets': () => ({before: G => { G.fs.he = 0; G.fs.sm = 0; G.bigN = 0 }}),
  'you without a platoon': () => ({before: G => { for (const w of G.plt) { w.dead = true; w.up = false } }}),
  'Easy': () => ({easy: true}),
};

const res = await eachSide(import.meta.url, list, side => Object.values(CHANGES).map(f => {
  const c = f(side), lv = c.easy ? 1 : 2, L = S.LEVELS[lv], keep = {...L}, k = S.SK[side][lv];
  Object.assign(L, c.level);
  if (c.skill != null) S.SK[side][lv] = c.skill;
  const w = winRate({side, level: lv, before: c.before}, n);
  Object.assign(L, keep);
  S.SK[side][lv] = k;
  return w;
}));
const mean = Object.keys(CHANGES).map((_, i) => res.reduce((t, [, r]) => t + r[i], 0) / res.length);
table(['', ...res.map(r => r[0]), 'mean', 'moves'], Object.keys(CHANGES).map((k, i) => [k, ...res.map(([, r]) => pct(r[i])), pct(mean[i]), i ? (mean[i] >= mean[0] ? '+' : '') + Math.round((mean[i] - mean[0]) * 100) : '']));
console.log(`\n${n} battles in each cell. The mean can be off by about ${Math.round(plusMinus(.65, n * res.length) * 100)} points, a single cell by ${Math.round(plusMinus(.65, n) * 100)}.`);
