# TC89

You command one tank in a 1989 that went differently. Twenty fronts, two sides on each, in one HTML file that runs on a phone.

**Play it at <https://contour-interval.github.io/tc89/>.** To change tanks, maps, difficulty, stories or voices, read [MODDING.md](MODDING.md).

    npm install
    npm test                 # every side fights a battle to its end, with no drawing, and every story still has its links (196 tests, a few minutes)
    npm run test:browser     # opens the game in Chrome, portrait and landscape, starts all forty sides, checks the views and the taps, plays the first lesson, walks the ground, and presses buttons at random to look for a screen with no way out
    npm run test:lost        # takes the graphics memory away in mid battle, as a phone can, and checks that the picture comes back
                             # node test/lost.mjs --webkit does the same in Safari's engine (npx playwright install webkit)
    npm run serve            # play it at http://localhost:8089

`npm run build` writes `dist/index.html`. That one file is the game, apart from three.js, which it loads from cdnjs.

## Tilt to look

On a phone the first battle asks whether to turn the phone to look round or to drag, and the menu has a switch to change it. Dragging always works. The code is in one block in `src/ui.js`; search for `TILT`. Motion needs https, and an iPhone asks for permission each time.

## Where things are

| | |
|---|---|
| `MODDING.md` | how to change the game, for people who have not seen the code |
| `docs/BATTLE.md` | how the battle works, and what to search for in the code |
| `docs/MODELS.md` | how the vehicles are drawn and checked |
| `src/geo.js` | the ground: heights, woods, firing points, the Berlin streets |
| `src/sim.js` | the battle: rules, both sides' crews, the computer player. It never touches the screen |
| `src/link.js` | shows one battle in two windows or on two phones: what has changed since last time, and the line it goes through |
| `relay/` | the small Cloudflare Worker that passes messages between two phones, and serves a test page |
| `src/ui.js` | drawing, sound, controls, menus, stories |
| `src/index.template.html` | the page and its styles |
| `test/` | battle tests in Node, and seven browser tests |
| `tools/*.mjs` | tuning and studies, below |
| `tools/pictures/` | pictures of vehicles, line-ups, battles and menus, written to `out/`. Needs Python, `pip install playwright pillow` |
| `tools/maps/` | how the ground was made, with its own README |
| `tools/voices/` | how the crew voices were made, with its own README |

## Tuning and studies

Each of these builds the game and lets the computer fight. Sides are two-letter codes such as `us` or `bm`, joined by commas, or `all`. More battles give a steadier answer: twenty-four battles on one side can be 20 points out either way.

| Command | Question |
|---|---|
| `npm run balance -- fr,bm 4` | What enemy skill gives the win rate we want? Four rounds of fighting and adjusting. Hard aims at .66 for the bot and Easy at .93 or more; `--hard=` and `--easy=` change that. `--write` puts it into `src/sim.js` |
| `npm run ablation -- us,su 24` | What makes Hard hard? Takes one thing away at a time |
| `npm run worth -- us,su 24` | What are artillery, smoke, helicopters and infantry worth? |
| `npm run gun -- us,vd 16` | How often do you hit, stop and destroy, by range? |
| `npm run strikes -- us,bg 20` | What do jets and helicopters achieve? |
| `npm run flanking -- de,su 16` | Is it worth going round, with half the platoon or alone? |
| `npm run doctrine -- us,su 16` | Do the two enemy styles behave as they should? |
| `npm run same` | Did my change alter how any battle plays? Save the old build first; see `tools/same.mjs` |
| `npm run audit -- all` | What can each line of firing points see, on paper? |
| `npm run fields -- us,de 16` | And in battle? |
| `npm run lines -- us --line=2 --try=12` | Where should a line be? `--write` puts it into `src/geo.js` |

What each level changes: Hard has faster and better enemy crews, one more wave, a platoon that comes round your flank, enemies that share and remember sightings, shelling when you sit still, and no markers. Armour and guns are the same on both.

## Publishing on GitHub Pages

Push to `main`. In the repository's settings, under Pages, set the source to "GitHub Actions". The workflow runs the tests, and publishes only if they pass. While the repository is private it only runs the tests.

## Playing on two phones

It is off until **Two players** is switched on in the menu. **Invite a friend** then makes a link to send, through the author's relay on the published game or whatever a page names with `<meta name="relay" content="https://...">`. With no relay it opens a second window on the same computer. The first phone runs the battle and the relay only passes messages on. It stores nothing.

`relay/wrangler.jsonc` has the settings. Put a commit in `COMMIT` and the Worker also serves the game as it was in that commit, with the relay switched on, which is how co-op is tried on real phones without touching the published game. To check it all here, with two phone-sized browsers and Cloudflare's own engine:

    npm run build && npm i --no-save miniflare@4 && node test/relay.mjs

## Saved results

The game keeps each side's wins and battles in the browser's `localStorage`, on that device only. There are no cookies, no accounts and no server. Clearing the browser's data clears the record.

## Credits

Terrain: SRTM data courtesy of the U.S. Geological Survey, and EU-DEM layers produced using Copernicus data and information funded by the European Union, via Mapzen Terrain Tiles. Berlin streets and buildings: © OpenStreetMap contributors, available under the Open Database License. The coastlines on the menu globe match Natural Earth's 1:50m land outline, which is in the public domain. 3D: three.js, MIT licence.

Fiction, with invented people. Unofficial, and not endorsed by any army, unit or manufacturer.

## Licence

© 2026 Contour Interval. The code is under the [MIT licence](LICENSE), and the stories are under [CC BY 4.0](LICENSE-STORIES.md). Voices, map data and three.js keep their own terms, listed in [THIRD-PARTY.md](THIRD-PARTY.md).

## Voices

`voices/` holds one mp3 and one index per recorded crew. They are fetched when a battle starts, so serve the game over http and keep the folder beside index.html. The clips are computer generated; `tools/voices/` shows how.
