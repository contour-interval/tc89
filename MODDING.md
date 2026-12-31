# Modding TC89

The code is dense, with long lines and short names. You do not have to read it all: most changes are a number in a table. Search for the names given here.

## Start

You need [Node](https://nodejs.org) 20 or later.

    npm install
    npm run serve      # builds the game, then play it at http://localhost:8089

After each change, stop it and run it again. Before you share a mod:

    npm test           # a few minutes, all forty sides
    npm run test:browser    # needs Chrome for Playwright once: npx playwright install chromium

Edit the files in `src/`, never `dist/`, which each build overwrites. `src/geo.js`, `src/sim.js` and `src/ui.js` become one script, so the same top-level name cannot be used in two of them. The build stops and tells you if that happens.

To publish your own copy, fork the repository and follow "Publishing on GitHub Pages" in the README.

## Side codes

Each front has two sides, and each side has a short code.

| Front | Sides | Front | Sides |
|---|---|---|---|
| Fulda | `us` `su` | Golan | `il` `sy` |
| Kassel | `de` `dd` | Zagros | `sn` `sz` |
| Berlin | `fr` `bm` | Chad | `ly` `td` |
| Sibbesse | `uk` `sb` | Cuba | `mc` `fa` |
| Rhine | `ca` `sr` | Singapore | `sg` `my` |
| Angeln | `dk` `pl` | Afabet | `er` `et` |
| Kalix | `se` `sv` | Dajingmen | `bj` `mg` |
| Bardufoss | `no` `vd` | Ussuri | `cn` `so` |
| Thrace | `bg` `tr` | Hokkaido | `jp` `sj` |
| Zemmur | `ma` `ws` | Korea | `rok` `nk` |

## Change a tank

All of this is in `src/sim.js`.

**How it drives and loads: `NATIONS`.** Search for ` us:{std` to see the M1A1.

| Field | Meaning |
|---|---|
| `load`, `slow`, `ready` | seconds to load from the ready rack, seconds once that is empty, and how many rounds the rack holds |
| `rounds` | how many of each kind of round you carry |
| `V` | speed of each round, in metres a second |
| `fwd`, `dash`, `rev`, `revDash` | speed forward and back, normal and in a hurry, in metres a second |
| `slew` | how fast the turret turns |
| `track` | how long the gunner needs on a still target and on a moving one |
| `plt` | the rest of your platoon: name, metres to your left (minus) or right, and an optional vehicle |

Some entries are changed further down by `Object.assign(NATIONS...`. If an edit does nothing, look for a later line for the same side.

`turretPen`, `hullPen` and `pk` are left over from an older version. Changing them made no difference in test battles. Use the tables below.

**How well it shoots: `SHOOT`.** The chance of a first-round hit at 1500 m, standing still and then moving. `us:[.94,.8]`.

**What it goes through, and what goes through it: `GUN` and `ARM`.** `GUN` holds two rounds for each side, a letter for the type and millimetres of steel. `ARM` holds turret front and hull front against darts, the same two against shaped charges, turret side, hull side, and how often a hit that goes through ends the fight. The comments above the tables explain the letters.

These numbers count in both directions. A better `ARM.su` protects you when you play the T-80, and protects the T-80s you meet when you play the M1A1. A few sides use another entry when they are the enemy; `AS` lists them.

**What it looks like.** Vehicles are drawn by code in `src/ui.js`. `docs/MODELS.md` explains how. Each army's colours are in `PAINTS`.

## Change the difficulty

In `src/sim.js`:

- `LEVELS` holds the range, Easy and Hard. For a defence, `n` and `waves` set how many enemies come and how often. `markers` shows symbols over enemies. `flank`, `memory`, `share`, `hunt` and `react` switch enemy habits on or off.
- In an attack, the number of defenders comes from `defs` and `cnt` in `NATIONS`, one number for each level.
- `SK` sets how good the enemy crews are for each side, as `[range, Easy, Hard]`. Smaller is easier. It changes how fast they see, aim and reload, never their armour or guns.

After changing a tank or a level, let the computer find the enemy skill that makes the game fair again:

    npm run balance -- us,su 4            # shows what it would change
    npm run balance -- us,su 4 --write    # puts it into src/sim.js

## Change a map

Maps are in `src/geo.js`. Distances are in metres, x runs left to right, and the enemy is toward minus z. A battlefield covers x from -1200 to 3200 and z from -4200 to 2400.

**Move the firing points.** Each map has three lines of three points. For most maps they are in the last long table that starts `for(const[k,v]of Object.entries({"fulda"`, which replaces the `ridges` written higher up. A map that is not in that table uses its own `ridges`. You can also have good points found for you:

    npm run lines -- us --line=2 --try=12            # only shows the answer
    npm run lines -- us --line=2 --try=12 --write
    npm run audit -- us                              # what each point can see

**Rename or move a place name.** Change `places` in the map's entry.

**Use new ground.** `tools/maps/README.md` explains how to cut a battlefield out of real elevation data. The heights in `src/geo.js` are packed, so they are made by those scripts and not by hand.

The second side of a front usually has a map with `flip`, which is the same ground turned round. It has its own `ridges` and `places`. New heights or woods go into the map that it names.

## Change the stories

In `src/ui.js`, `NATO_TEXT` holds each side's story, briefing and radio call, and `END` holds two endings for each side, won and lost. Both are plain text with a little HTML. Keep the quotation marks and backslashes as they are.

`WIKI`, just below `NATO_TEXT`, lists which words of a story link to which Wikipedia article. Write the words exactly as they stand in the story, and the article by its title. If the words alone could mean more than one place, add some of the words around them and put square brackets round the part to link, as in `"from [Stalingrad]"`. After a story changes, `npm test` says which links no longer fit.

## Change the voices

A changed line shows up on screen straight away, but the crew can only say what has been recorded. A line with no recording is silent, or is spoken only in part. `tools/voices/README.md` explains how to record new lines with free speech models.

To use the phone's or computer's own voice instead of the recordings for one side, take that side out of `PACK` in `src/ui.js`.

## Licences

The code is under MIT, so you can do almost anything with it if you keep the notice. The stories are under CC BY 4.0, so credit Contour Interval if you use them. Voices and map data have their own terms in [THIRD-PARTY.md](THIRD-PARTY.md). The Berlin map data has to stay under the Open Database License.
