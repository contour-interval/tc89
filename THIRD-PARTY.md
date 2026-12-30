# What comes from other people

These parts are not covered by the MIT licence in `LICENSE` or by `LICENSE-STORIES.md`. Keep these credits if you publish a copy.

## Map data

| What | Where in this repository | Source and terms |
|---|---|---|
| Berlin streets and buildings | the `city` part of `ber` in `src/geo.js`, `tools/maps/berlin_classes.npz`, `tools/maps/berlin_map.webp` | © OpenStreetMap contributors, [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), changed to look like 1989. If you publish a changed version of this data, it has to stay under the same licence. See <https://www.openstreetmap.org/copyright> |
| Heights of all other fronts | `src/geo.js` | SRTM data courtesy of the U.S. Geological Survey, and EU-DEM layers produced using Copernicus data and information funded by the European Union, via Mapzen Terrain Tiles |
| Coastlines on the menu globe | `src/land.b64` | matches the 1:50m land outline from [Natural Earth](https://www.naturalearthdata.com/), public domain |

## Crew voices

The clips in `voices/` are computer generated. They are not recordings of real people playing the crew.

| Languages | Speech model | Terms |
|---|---|---|
| American, British, Chinese | Kokoro-82M | Apache 2.0 |
| Danish, Turkish, Korean, Japanese | Supertonic 3 | OpenRAIL-M, which restricts some uses |
| Russian, German, Norwegian, Swedish, Polish, Bulgarian, French, Spanish | Piper voices | made from public-domain recordings, except one Russian voice, which builds on Hi-Fi TTS (CC BY 4.0) |
| Arabic | Piper voice | ClArTTS, CC BY 4.0 |

The models themselves are not in this repository. `tools/voices/README.md` says where they come from.

## Code

three.js r128, © three.js authors, MIT licence. It is not in this repository. The game loads it from cdnjs, and the tests get it from npm.
