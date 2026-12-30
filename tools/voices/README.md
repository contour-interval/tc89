# How the crew voices are made

Each crew's lines are cut into pieces ("Gunner!", "tank", "on the left", "nine hundred"), and each piece is recorded once by a speech model. The game joins them again as the battle needs them.

    battles -> lines.cjs -> words.cjs -> jobs/xx.json -> record_*.py -> pack.py -> voices/xx.mp3 + xx.json

## Adding or changing a line

1. Add an entry to `jobs/xx.json`. `k` is its key, `text` is what is said, `r` is who says it (c you, g gunner, l loader, d driver, r radio), and `u` is true if it is urgent. A key such as `d:cantin` is a piece from `words.cjs`; `t:...` is a whole English line.
2. `python3 tools/voices/record_first.py ru` for us, uk, ru and de, or `python3 tools/voices/record_others.py sv,ko` for the rest. Only clips that the game does not have are recorded. `--all` does every one again, which takes hours without a graphics card.
3. `python3 tools/voices/pack.py ru`. Old clips are copied, new ones are added.

To change a line that exists, take its keys out of `voices/xx.json` first.

With nothing new to record, `pack.py` rebuilds all sixteen languages byte for byte. A new line was recorded with each of the three engines to check these steps. A complete new recording will not be byte-identical, because the models use random numbers.

## What to download

    pip install piper-tts sherpa-onnx supertonic soundfile numpy       (1.9.2, 1.13.8, 1.3.1 were used)
    ffmpeg has to be on the path

Into `tools/voices/models/`, which git ignores:

| Model | For | Where |
|---|---|---|
| `kokoro-multi-lang-v1_0/` | American, British, Chinese | the tts-models release of github.com/k2-fsa/sherpa-onnx |
| `sherpa-onnx-whisper-small/` | listening to each clip and choosing the clearest take | the asr-models release of the same project |
| Piper voices, `NAME.onnx` with `NAME.onnx.json` | Russian `ru_RU-dmitri`, `ru_RU-denis`; German `de_DE-thorsten_emotional`; Norwegian `no_NO-nvcc`, `no_NO-talesyntese`; Swedish `sv_SE-nst`; Polish `pl_PL-darkman`, `pl_PL-mc_speech`; Bulgarian `bg_BG-dimitar`; French `fr_FR-gilles`; Spanish `es_ES-davefx`, `es_ES-carlfm`; Arabic `ar_JO-clartts`, all `-medium` | the Piper project's voice list |
| Supertonic 3 | Danish, Turkish, Korean, Japanese | downloads itself the first time |

**Licences.** Take the Piper voices that the project lists as trained only on recordings that allow commercial use, and read each model card. Older files with the same names were trained on top of voices that do not allow it. The voices used here come from public-domain recordings, except Arabic (ClArTTS) and one Russian voice (built on Hi-Fi TTS), which are CC BY 4.0. Kokoro is Apache 2.0 and Supertonic is OpenRAIL-M. The game's own credits name them all.

## The other files

- `lines.cjs` plays battles and collects what was said, in `work/lines.json`.
- `jobs_first.cjs` and `jobs_others.cjs` turn that into lists in `work/`, using `words.cjs` and `translations.txt`. The finished lists in `jobs/` also have lines that were added by hand, so copy across what you need and do not overwrite them.
- Radio voices are filtered to a narrow band and compressed. Both effects are ffmpeg filters in `record_first.py`.

The translations were not checked by native speakers.
