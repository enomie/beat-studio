# Writing a song as a template

v3 has the templates `Arena Rock 114` (default, `js/songs/arena.js`), `Arena Rock 100 s` (`js/songs/arenashort.js`, the same sounds in 46 measures that end before 100 s, with a Hammond organ under palm mute and power chords), `Lantern Nocturne 72` (`js/songs/nocturne.js`), `Guitar Test 84` (`js/songs/guitartest.js`, four measures to tune the electric guitar), `Acid Test 132` (`js/songs/acid.js`, 16 measures with automation), `Two Voices 72` (`js/songs/opera.js`, four measures to tune the sung voices), `Explosion Test 60` (`js/songs/explosions.js`, four bars of explosions built from layers of sounds), `Car Test 60` (`js/songs/car.js`, one bar: a car started, revved and switched off), `Five Floors 140` (`js/songs/genres.js`, 16 measures: acid, trance, goa, dubstep, drum & bass with the genre presets), `Altiplano 140` (`js/songs/altiplano.js`, half-time dub with Andean colours, 64 measures) and `Empty`. A new one is an entry in `TEMPLATES` (`js/model.js`) with a `build…` function next to `buildEmpty`, and has to be shown in the menu (`showSongs` in `js/main.js`). Compose own music.

## Units

One measure in 4/4 = 48 ticks = 16 steps. A note is `{ pitch, start, length, level }` (MIDI pitch, ticks from the start of the bar, level above 0 up to 1); half ticks give 32nds. `start` and `length` are whole or half ticks, `length` at least 1; other values (0.75, 6.75) are silently dropped when a saved song is loaded, so round what you compute. No note may end after its bar, and two notes of one sound at the same pitch must not overlap. A clip is `{ id, bar, lane, start, length, offset }` with `start` in 16ths on a measure boundary; clips on a lane must not overlap. At most 32 sounds, names at most 16 characters.

## Sounds

`addPresetSynth(model, presetId, label)` with a preset of `js/audio/presets.js`; change controls in `synth.params` (recipes and all controls: [SYNTH.md](SYNTH.md)). Drums sound at `synth.params.rootNote`.

## What makes a track good here

- Contrast: start thin, add one sound per part, take the drums away once before the biggest part.
- Accents instead of walls: vary `level`, use `softDull`.
- One moving thing at a time: a filter curve, a vowel or a pan LFO, not all of them.
- Make room: EQ and sidechain before turning volumes up.
- A fill or a riser in the last bar before a change.

- **Easy on the ears**: high notes make Johann's ears ring. Keep melodies around C5 or below (MIDI 72). Do not dull the mix for that: drums, filters and highs stay bright and punchy (too much softening was rejected).

## Arrangement

Give bars names (Intro, Build, Drop, Break, Out). Use the lanes for parts that play together, for example drums on lane 1 and music on lane 2. Reuse a bar by adding several clips.

## Check it

Open the song and look at the console: everything out of range is reported as `[check] …` (notes, unknown controls, values and curves outside their range, audio far into the limiter or not a number; `js/check.js`). A new song adds its notes through `fitLength` where it may cut them at the end of the bar.

Render in the browser with `createPlayer(ctx, out, getBpm, { offline: true })`, call `flush()` before `startRendering()` (see `js/audio/render.js`), and look at the levels. Use `http://127.0.0.1:8892/`, not `localhost`, which has the real songs. Say clearly that the song was not listened to.
