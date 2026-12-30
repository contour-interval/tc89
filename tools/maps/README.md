# How the ground was made

`src/geo.js` is what the game uses. These scripts write to `tools/maps/work/` and never touch it.

    pip install numpy scipy pillow opencv-python
    python3 tools/maps/tiles.py                  # downloads thirty elevation tiles, several hundred MB
    python3 tools/maps/elevation.py              # about two minutes
    python3 tools/maps/real_battlefields.py
    node tools/maps/compare.mjs tools/maps/work/geo.js tools/maps/work/geo4.js

Give `compare.mjs` the results in the order of this table. Where two scripts cut the same map, the later one is what the game uses.

| Script | Maps | Result |
|---|---|---|
| `elevation.py` | the first version of most of them | `work/geo.js` |
| `zagros.py`, `sandwall.py` | Zagros galleries, the wall in Western Sahara (first place) | edits `work/geo.js` |
| `dajingmen.py` | Dajingmen, cut into the mountain | `work/yeh.json` |
| `real_battlefields.py` | Golan, Kassel, Zagros, Western Sahara, Chad and Korea, which moved to better or truer places | `work/geo4.js` |
| `afabet.py` | Afabet | `work/afg.json` |
| `singapore.py` | Johor | `work/sg.json` |
| `cuba.py` | Playitas | `work/cuba.json` |
| `north_and_hokkaido.py all` | Bardufoss, Hokkaido | `work/new3.json` |
| `berlin.py` | the Märkisches Viertel | `work/berlin_city.json` |

All of this was run again from the tiles for this release. **The heights come out identical to the game's on every piece of ground that has hills, the practice ranges included.** Berlin is flat; its streets come out the same and the building outlines nearly so, because the traced picture kept here is a compressed copy. Woods are identical except on the Golan, where they were changed later. The lines of firing points differ on the attacker's side at Sibbesse, the Ussuri, Kalix, Thrace, the Rhine, the Golan and Western Sahara, because they were moved afterwards by `npm run lines` or by hand.

## Finding places

- `place_scan.py`, `scan.py`, `wall_scan.py` try many places and angles and score them: how much a defender could see, whether he stands higher, and whether he can leave unseen.
- `cut.py` cuts and draws any piece of any tile.
- `ways.cjs` records where an attack really goes, for placing lines across it.
- `npm run lines -- us --line=2 --try=12` chooses firing points for a line. It is a maximal covering search: the three points that together see the most ground at useful ranges, each with a fold behind it to leave by. The best few are then tried in real battles.
- `npm run audit` and `npm run fields` tell you whether the result is any good.

`berlin_trace.py` read the buildings and roads off a picture of the map. It is kept as a record; the result is `berlin_classes.npz`. Building heights are estimates, and anything built after 1989 was left out. Berlin data © OpenStreetMap contributors, Open Database License. `berlin_classes.npz` and `berlin_map.webp` are under that licence too.
