# One Little Atlas narrator

Little Atlas distributes recordings of its educational text. The browser never generates voice audio. All controls use the shared instance in `src/atlas/Reading.tsx` and the controller in `src/globe/speech.ts`. Voice settings live alongside the measurement and label preferences in `little-atlas.v3`. The existing `speak` key means “Speak tapped features”. Labels Off disables automatic identification. Explicit reading and preview require the master narration toggle.

## Audit and inventory

Previously, a Web Audio path played 14 continent, ocean and pole names generated with OpenAI Sound. There was no checked-in production script or reproducible voice ID for those clips. Country, geology and science identifiers bypassed that list. Readings were assembled as one browser speech utterance per line. The available device voices, asynchronous voice loading, and a fallback on any MP3 failure produced inconsistent results. The old recordings, device voice selection and speech synthesis paths have been retired.

| Entry points | Source | Identifications | Readings |
| --- | --- | ---: | ---: |
| Globe taps and InfoCard | knowledge.ts, world | 14 | 14 |
| Countries taps and InfoCard | knowledge.ts, countries | 246 | 246 |
| Cutaway and LayerPanel | geology.ts | 4 | 4 |
| Tectonic plates and ExhibitPanel | science.ts, plates.json | 52 | 52 |
| Magnetic features and ExhibitPanel | science.ts | 6 | 6 |
| Solar system and ExhibitPanel | science.ts | 11 | 11 |
| Volcano anatomy, overview and eruption | science.ts | 8 | 10 |
| Hemisphere explanations | context.ts | — | 4 |
| Compass overview | topics.ts | — | 1 |
| Learn detail pages | topics.ts | — | 15 |
| Earth facts, chapters and challenge | homePlanet.ts | — | 14 |
| Interactive year | content/learn/narration.json | — | 1 |
| Discover detail and Arrival | destinations.ts, human.ts | — | 126 |
| Little Atlas welcome | catalog.mjs | — | 1 |
| Planetcraft welcome | catalog.mjs | — | 1 |
| Settings preview | catalog.mjs | — | 1 |

These 848 identifiers resolve to 923 MP3s. There are 76 additional unit variants. The continent and country named Australia share their identification file. Natural destinations share their detail reading with the arrival panel. Human geography uses the same source records for separate full and compact readings. Both McMurdo Station readings have temperature variants. A reading includes the title, introduction and all previously narrated sections or facts.

Our Planet Earth plays its opening, quick facts, twelve chapters and challenge in order on one audio element. Each section can also play independently. Only the facts and size chapter need unit variants. Earth in Motion has a separate interactive reading.

## Building and updating

Node 24 loads the [content records](../../docs/studio-readiness.md) through the same TypeScript adapters as the app. The browser manifest is a generated projection of `catalog.mjs`. IDs come from `src/narration/ids.ts`. A scalar value selects one content hash. A pair selects US customary first and metric second. Only the ID map ships in JavaScript. The complete build-time registry exposes the text by hash in `clips`, optional pronunciation hints in `hints`, and a shared voice configuration. The category is the ID prefix. File names are the first 20 hex characters of SHA-256 over the configuration, normalized spoken text and matching hints.

1. Edit the source records. For new feature types, add a stable ID and register the reading in the catalog. For a new indexed model feature, extend the matching stable key list in the same order. Use `voice.identify(id)` from an intentional tap or `<Listen id={...} />` for explicit reading.
2. Run `npm run narration:check` to list missing, truncated, obsolete or stale files. Run `npm test` for routing, variants, interruption and preference checks.
3. To synthesize changes only, install FFmpeg with libmp3lame, create a Python 3.12 virtual environment and run the following from the repository root. The two model files must be outside the shipped application. The generator verifies their SHA-256 checksums.

```sh
python -m pip install -r scripts/narration/requirements.txt
mkdir -p "$HOME/little-atlas-voice"
for file in kokoro-v1.0.int8.onnx voices-v1.0.bin
do
  curl -fL "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$file" -o "$HOME/little-atlas-voice/$file"
done
npm run narration:generate -- "$HOME/little-atlas-voice"
```

4. The generator trims, peak-normalizes, adds edge padding and encodes mono 24 kHz MP3s at 56 kbps. It atomically replaces each new clip, updates the manifest and runs the checker. Interrupted runs can resume. Review obsolete paths reported by the checker and remove only superseded recordings. The generator also replaces clips with missing or truncated MP3 headers. Run the check again and commit the manifest and audio with the content changes.
5. Listen to the new files, especially short names, local names and numbers, in both unit settings. Add destination-only exceptions to `destinationNames` and shared exceptions to `pronunciation` in the catalog when needed. A change only invalidates matching texts. Increment `config.revision` for an intentional global audio-processing change. No paid account, API key or network access is needed after tool and weight installation.

## Voice, usage and provenance

The fixed synthetic US English female narrator is [Heart, af_heart](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) from [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M), speed 0.96. The upstream model card lists Apache 2.0 and expressly permits commercial deployment. It lists no additional restrictions on distributing synthesized output. [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx) is MIT licensed. Only generated speech of the app's content ships. The model, synthesis software, voice weights and training recordings are not redistributed. The upstream card credits Koniwa (CC BY 3.0) and SIWIS (CC BY 4.0) among training sources. Existing geographic data credits still apply. Keep the in-app AI disclosure. Generated pronunciation and expressiveness require editorial listening review.

## Playback and offline operation

The controller owns one playback slot. A new selection cancels the previous fetch and invalidates pending decoding and callbacks. Web Audio handles short labels after gesture discrimination. Slow and fast slightly change short-clip playback rate, which can also affect pitch. Explicit readings use the browser’s native MP3 player with pitch preservation requested. The browser can still block audio. An unavailable identification leaves its label visible. A failed reading has a retry control. Leaving a route, hiding the page, muting or resetting cancels playback.

The 14 geographic identification clips and Little Atlas welcome install with the shell. The welcome uses paragraph breaks for pacing with the same voice and speed. [Automatic preparation](../../docs/architecture.md#offline-behavior) checks all remaining clips, including both unit variants, without playing them. Native media requests can read byte ranges from a verified whole file. A recording can still be unavailable during preparation or after browser eviction. No voice model or microphone access is required on the device.

### Editorial runs

Set the public repository Actions variable `STUDIO_BOT` to the installed Studio app's exact bot login (including `[bot]`). From Studio or **Actions → Prepare Little Atlas narration → Run workflow**, select **main**, the Studio PR number and its current 40-character head. Only a single editorial commit directly based on current main is eligible. If main moves, refresh and resubmit from retained drafts. Split changes exceeding 32 recordings, 32,000 characters or 16 files.

A read job stages allowed data from Git objects over trusted main, computes pending hashes and renders with checksum-verified weights. A separate job independently stages the proposal and checks the same-run batch, decoding each MP3 before rebuilding the registry. A non-force push adds a single commit. The bot push needs explicit validation. If dispatch fails after push, run **Validate Little Atlas** on the editorial branch with PR number, new head and current main SHA. For an earlier failure retry the failed job within one day or rerun generation against the unchanged editorial commit. Listen before marking ready.

Commit `scripts/narration/studio.json` alongside the manifest when running the generator locally. This management file is verified by narration:check at each revision and stays outside the app. Never use --write as a substitute for rendering changed scripts. Model caching saves downloads but hosted runner time, caches and one-day artifacts count toward GitHub usage.
