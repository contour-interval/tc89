// npm run flanking -- [sides] [battles]
// Is it worth going round? The same battles fought three ways.
//   attackers:  together   the bot's ordinary way
//               two sides  half the platoon stays and shoots, half goes round with you through dead ground
//               alone      the whole platoon stays and you go round by yourself
//   defenders:  together   on the ridge
//               alone      you drive out to a place beside their way, shoot for a while, and come back to the second line
// The route uses only what a map would tell you, which slopes the ridge can see. It does not know where their tanks are
import {S, sides, args, battle, seed, won, eachSide, table, pct, plusMinus} from './lib.mjs';
import {quietWay} from './route.mjs';
const a = args(), n = +a._[1] || 20;
// not where there is no way round: from ships, by parachute, through hedges, streets or one pass
const list = sides(a._[0] || 'dd,su,sb,sv,tr,sy,rok,us,de,uk,il,nk,ly');

const drive = (G, w) => { G.free = true; S.moveTo(G, w.x, w.z, true); G.free = false };

function round(G) {
  const b = G.obj, cx = S.CX[b], cz = S.zAt(b, cx), eyes = S.FPX[b].flatMap(x => [-60, 60].map(d => ({x: x + d, y: S.H(x + d, S.zAt(b, x + d)) + 2.2, z: S.zAt(b, x + d)})));
  return quietWay(eyes, G.x, G.z, (x, z, seen) => {
    const dx = Math.abs(x - cx), dz = z - cz, r = Math.hypot(dx, dz);
    return r < 350 || r > 1000 || dx < Math.max(300, Math.abs(dz) * .9) || !seen || S.forest(x, z) ? null : Math.max(0, seen - 2) * 150;
  });
}
function attack(split) {
  let obj = -1, p, i, t0;
  return (G, bot) => {
    if (!G.atk || G.counter || G.clear || G.aboard || G.time < 3) return false;
    if (obj !== G.obj) { obj = G.obj; p = round(G); i = 0; t0 = G.time; if (p) { G.wayLen ??= p.length; if (split) S.part(G, p.way.at(-1)) } }
    if (!p) return false;
    if (!split && G.pltAt) G.pltAt = {x: G.x, z: G.z}; // they do not follow
    if (i < p.way.length && G.mob && G.time - t0 > 12) { if (!G.move) drive(G, p.way[i++]); return true }
    if (G.time - t0 < 260) bot.idle = 0;
    return false;
  };
}
function sally() {
  let p, i = 0, there = 0, back = false;
  return (G, bot) => {
    if (G.time < 4 || !G.mob || back) return false;
    if (p === undefined) {
      const lane = [-300, 0, 300].flatMap(o => [900, 1500].map(r => { const x = S.CX[0] + o, z = S.POS[0] - r; return {x, y: S.H(x, z) + 2.4, z} }));
      p = quietWay(lane, G.x, G.z, (x, z, seen) => { const dx = Math.abs(x - S.CX[0]), dz = S.POS[0] - z; return dx < 550 || dx > 1150 || dz < 350 || dz > 1000 || !seen || S.forest(x, z) ? null : Math.abs(seen - 2) * 120 });
      if (p) G.wayLen = p.length;
    }
    if (!p) { back = true; return false }
    if (i < p.way.length) { if (!G.move) { const w = p.way[i++]; drive(G, w); G.solo = {x: w.x, z: w.z} } return true }
    if (!there) { if (!G.move) there = G.time; return false }
    bot.still = 0;
    if (G.time - there > 150 || S.alive(G).some(e => Math.hypot(e.x - G.x, e.z - G.z) < 330)) { back = true; G.solo = null; const x = S.FPX[1][1]; drive(G, {x, z: S.zAt(1, x)}) }
    return false;
  };
}

const res = await eachSide(import.meta.url, list, side => {
  const ways = S.NATIONS[side].attack ? {together: null, 'two sides': () => attack(true), alone: () => attack(false)} : {together: null, alone: sally};
  return Object.entries(ways).map(([name, make]) => {
    let w = 0, mine = 0, theirs = 0, len = 0, m = 0;
    for (let i = 0; i < n; i++) { const G = battle({side, seed: seed(i), each: make && make()}); w += won(G); mine += G.kills; theirs += G.mates; if (G.wayLen) { len += G.wayLen; m++ } }
    return [name, w / n, mine / n, theirs / n, m ? Math.round(len / m) : 0];
  });
});
table(['side', 'how', 'wins', 'your kills', 'platoon', 'way round, m'], res.flatMap(([s, r]) => r.map((q, i) => [i ? '' : s, q[0], pct(q[1]), q[2].toFixed(1), q[3].toFixed(1), q[4] || ''])));
console.log(`\n${n} battles each: a rate can be off by about ${Math.round(plusMinus(.6, n) * 100)} points.`);
