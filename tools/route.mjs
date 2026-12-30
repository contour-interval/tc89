// The quietest way from here to there. Every 40 m square costs its width, and up to sixteen times that if the other side can see it.
// This is an ordinary shortest path (Dijkstra). The enemy's flanking platoon does the same thing inside src/sim.js, on 64 m squares
import {S} from './lib.mjs';
export const D = 40;

// how many of these watchers can see a tank in each square
export function seenFrom(watchers) {
  const {x0, x1, z0, z1} = S.BOUNDS, nx = Math.floor((x1 - x0) / D) + 1, nz = Math.floor((z1 - z0) / D) + 1, see = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * D, z = z0 + j * D, q = {x, y: S.H(x, z) + 2.4, z};
    for (const w of watchers) if (S.los(null, w, q, true)) see[j * nx + i]++;
  }
  return {x0, z0, nx, nz, see, at: k => ({x: x0 + (k % nx) * D, z: z0 + Math.floor(k / nx) * D})};
}

export function costs(F, sx, sz) {
  const {x0, z0, nx, nz, see} = F, n = nx * nz, cost = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), open = new Float64Array(n), done = new Uint8Array(n);
  const cell = (v, o, m) => Math.max(0, Math.min(m - 1, Math.round((v - o) / D))), start = cell(sz, z0, nz) * nx + cell(sx, x0, nx), heap = [[0, start]];
  const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] };
  const push = q => { heap.push(q); for (let i = heap.length - 1; i;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; swap(p, i); i = p } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; swap(c, i); i = c } }
    return top;
  };
  cost[start] = 0;
  while (heap.length) {
    const [, k] = pop();
    if (done[k]) continue;
    done[k] = 1;
    const i = k % nx, j = Math.floor(k / nx);
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) {
      if (!u && !v || i + u < 0 || j + v < 0 || i + u >= nx || j + v >= nz) continue;
      const q = (j + v) * nx + i + u;
      if (done[q] || S.steepAt(x0 + (i + u) * D, z0 + (j + v) * D) > .42) continue;
      const d = Math.hypot(u, v) * D, c = cost[k] + d * (1 + 5 * Math.min(3, see[q]));
      if (c < cost[q]) { cost[q] = c; from[q] = k; open[q] = open[k] + (see[q] ? d : 0); push([c, q]) }
    }
  }
  return {cost, from, open};
}

// the cheapest square that `good` gives a number (added to the way there), and the road to it as waypoints 160 m apart
export function quietWay(watchers, sx, sz, good) {
  const F = seenFrom(watchers), P = costs(F, sx, sz);
  let best = -1, least = Infinity;
  for (let k = 0; k < F.see.length; k++) {
    if (P.cost[k] === Infinity) continue;
    const {x, z} = F.at(k), g = good(x, z, F.see[k]);
    if (g != null && P.cost[k] + g < least) { least = P.cost[k] + g; best = k }
  }
  if (best < 0) return null;
  const all = [];
  for (let k = best; k >= 0; k = P.from[k]) all.unshift(F.at(k));
  const length = all.slice(1).reduce((t, q, i) => t + Math.hypot(q.x - all[i].x, q.z - all[i].z), 0);
  return {way: [...all.filter((_, i) => i && i % 4 === 0), all.at(-1)], length, open: P.open[best]};
}
