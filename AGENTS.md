# For coding agents

TC89 is a one-tank battle game for phones, built into a single HTML file. `README.md` has the commands and a map of the folders. Read only the part you need:

| Changing | Read |
|---|---|
| rules, balance, the computer players | `docs/BATTLE.md`, `src/sim.js` |
| a tank, difficulty, a map, a story, a voice | `MODDING.md` |
| how a vehicle looks | `docs/MODELS.md` |
| controls, menus, drawing, sound | `src/ui.js` |

## Rules that are easy to break

- `geo.js` → `sim.js` → `ui.js` are joined into one script, so a top-level name can be used in only one of them. The build stops if it is used twice.
- `sim.js` never touches the screen, and the same seed and orders give the same battle. Use its seeded random numbers, not `Math.random`.
- Edit `src/`, never `dist/`.
- The lines are long and `geo.js` holds megabytes of packed data. Search for a name (`grep -no 'name.\{0,80\}' src/sim.js`) instead of reading whole files.

## Checking a change

- Refactor or cleanup: copy `dist/sim.cjs` to `out/before.cjs` first, then `npm run same`. Nothing may differ.
- Anything else: `npm test`, then `npm run test:browser`. A push to `main` runs both and publishes only if they pass.
- Balance: `npm run balance -- <side>,<side> 4`.

## Using parts of it elsewhere

Code is MIT and stories are CC BY 4.0. Voices, map data and three.js keep their own terms; check `THIRD-PARTY.md` before copying an asset into another project.
