// what every study shares: the battle, the bot, and a way to use all the processor's cores
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {cpus} from 'node:os';

export const S = createRequire(import.meta.url)('../dist/sim.cjs');

const playable = n => S.SK[n] && S.NATIONS[n];
export const ALL = Object.keys(S.SK).filter(n => { try { S.newGame(1, 5, n); return playable(n) } catch { return false } });
export const sides = a => {
  if (!a || a === 'all') return ALL;
  if (a === 'attack') return ALL.filter(n => S.NATIONS[n].attack);
  if (a === 'defence') return ALL.filter(n => !S.NATIONS[n].attack);
  const l = a.split(','), bad = l.filter(n => !ALL.includes(n));
  if (bad.length) { console.error('no such side: ' + bad.join(', ') + '\nthere are: ' + ALL.join(' ')); process.exit(1) }
  return l;
};

// the same numbers give the same battle, so two rules can be compared on the same battles
export const seed = (i, set = 0) => i * 7919 + 611953 + set * 1000003;

// one battle, fought by the bot with a person's reaction times.
//   each(G, bot)  before every tenth of a second. Return true and the bot leaves this tick alone
//   after(G)      after it, with G.events still readable
export function battle({side, level = 2, seed: sd = 1, before, each, after, limit = 1500}) {
  const G = S.newGame(level, sd, side), bot = Object.assign(S.newBot(), {human: true});
  G.hatch = 1;
  before && before(G);
  for (let i = 0; i < limit * 10 && !G.over; i++) {
    S.step(G, .1);
    if (!(each && each(G, bot))) S.botStep(G, .1, bot);
    after && after(G);
    G.events.length = 0;
  }
  return G;
}
export const won = G => !!(G.over && G.over.win);
export const winRate = (o, n, set = 0) => { let w = 0; for (let i = 0; i < n; i++) w += won(battle({...o, seed: seed(i, set)})); return w / n };
export const pct = v => Math.round(v * 100) + '%';
// how far a rate from n battles can be off, nineteen times in twenty
export const plusMinus = (p, n) => 1.96 * Math.sqrt(Math.max(p * (1 - p), .25 / n) / n);
export const alive = G => G.en.filter(e => !e.dead && !e.fk);

// --name=value and --flag, and the rest in order
export const args = () => {
  const o = {_: []};
  for (const a of process.argv.slice(2)) { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); if (m) o[m[1]] = m[2] ?? true; else o._.push(a) }
  return o;
};

// Runs work(side) for every side, one process to a core, and hands back [side, result] in order.
// The study calls itself again with --only=side and reads the answer from the last line
export async function eachSide(url, list, work) {
  const only = args().only;
  if (only) { console.log('\n@@' + JSON.stringify(await work(only) ?? null)); process.exit(0) }
  const out = [], file = new URL(url).pathname, rest = process.argv.slice(2), todo = list.map((s, i) => [s, i]);
  const worker = async () => {
    for (let q; (q = todo.shift());) {
      const [s, i] = q;
      out[i] = [s, await new Promise((ok, no) => execFile(process.execPath, [file, ...rest, '--only=' + s], {maxBuffer: 1 << 28}, (e, so, se) => {
        const m = so.lastIndexOf('\n@@');
        if (m < 0) return no(new Error(s + ': ' + (se || e)));
        ok(JSON.parse(so.slice(m + 3)));
      }))];
      process.stderr.write('.');
    }
  };
  await Promise.all(Array.from({length: Math.min(list.length, Math.max(1, cpus().length))}, worker));
  process.stderr.write('\n');
  return out;
}

export function table(head, rows) {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length)));
  for (const r of [head, ...rows]) console.log(r.map((c, i) => i ? String(c).padStart(w[i]) : String(c).padEnd(w[i])).join('  '));
}
