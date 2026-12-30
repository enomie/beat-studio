# Roadmap

What the sound generator and the piano roll still cannot do. Keep this list current: tick off what is built, add what is missing.

**v3:** all example songs and kit demos are removed, only Empty is left (they live on in v2).

## Synth

Rules, recipes and controls: [SYNTH.md](SYNTH.md).

**Arena Rock 114** rebuilt from v2 (`js/songs/arena.js`), checked by measurement only.

**Arena Rock 100 s** (`js/songs/arenashort.js`): shorter arrangement that ends before 100 s, Hammond organ from a drawn wave under palm mute and power chords; checked by measurement only.

Default song: **Lantern Nocturne 72** with the synth grand (`js/songs/nocturne.js`).

Everything comes from the synth, no special models. Code: `js/synth2/`, ready sounds: `js/audio/presets.js`, test page: `synth2.html`.

- [x] 3 oscillators, noise, FM, sync, ring, 2 filters (with vowel), 4 envelopes, 4 LFOs, 12 modulation slots
- [x] Resonators: string (plucked, struck, bowed, fed) and body with modes (wood, metal, skin, bell, cymbal, string)
- [x] Effects in free order and a tuned feedback loop
- [x] In the app, old synth removed
- [x] Instrument as a JSON file: save and import (always added as new, a taken name gets a number)
- [x] Attack knock and brightness by pitch (general, for every sound); used by the grand
- [x] Drawn waves: every oscillator and LFO, drawn right in the panel
- [x] Liveliness and stereo width of the body partials (`bodyLive`, `bodyWidth`); used by the grand, judged better by ear
- [x] Sympathetic resonance (effect `resonance`); used by the grand, judged good by ear
- [x] Grand piano retuned against recordings (hammer, two-stage decay, more overtones) after testers heard a Wurlitzer-like synth; judged good by ear
- [x] Double bass: presets **Kontrabass (pizzicato)** and **Kontrabass (arco)** (synth values only)
- [ ] Kontrabass: listen and tune by ear

- [x] v4: every control works on every sound (`js/synth2/wake.js`); body partials, stiffness, width and keytrack no longer only work in special cases
- [x] v4: every control measured one by one on every preset; `routing`, `noteEnd` and attack knock moved to where they belong
- [ ] Listen: switching parts on by turning a control, and wooden bodies with many partials
- [x] v4: all drums of the nine v2 drumkits as presets (synth values only, `js/audio/drumfits.js`, matched against the v2 drums), `js/kits.js`, Drumkit and Drum pattern dropdowns in the Bars panel
- [x] Genre presets for Acid, Trance, Goa/Psy, Dubstep, Drum & Bass (`js/audio/genrepresets.js`, with their kicks, snares, hats), levelled by measurement
- [x] Instrument volume slider next to the instrument name (`outLevel`)
- [x] Parts that are switched off are dimmed and marked "off" in the sound settings
- [ ] Genre presets: listen and tune by ear
- [ ] **Five Floors 140** (`js/songs/genres.js`): listen (checked by measurement only)
- [ ] Listen to all kits; weakest matches by measurement: rim 909, ride bell, triangle, snare 808, the lo-fi drums, brushes
- [x] Jazz kit reworked (2026-12-23): ride with a stick ping, longer brush sweep, audible pedal hi-hat, open hi-hat added, toms less electronic, softer hits duller. Checked by measurement only, listen to it

## Piano roll and song

- [x] Horizontal zoom (piano roll), zoom buttons centered below both grids
- [x] Time signatures 3/4, 5/4, 6/8, 7/8 (one per song)
- [x] Select several notes: move, copy, paste, duplicate, transpose
- [x] 32nd grid
- [x] Free volume level (Alt + drag)
- [x] Notes of other sounds outlined in their color, eye button to hide them
- [x] View centers on the notes, middle C marked
- [x] Click a clip to open its bar
- [x] Bars of 4 and 8 steps sit side by side in the song (a clip is as long as its bar)
- [x] Stop mark (✕ Stop): damps everything an instrument has ringing, also in WAV and MIDI; not part of note selection and copy
- [ ] Stop mark: check by ear, also with a long `resonance` sound (grand)
- [x] Playhead in the piano roll and curves during Song playback, while the selected bar plays
- [x] Clicking a slider's title scrolls the automation curve into view (it used to open off screen)

## Ideas noted, not started (2026-12-23)

- [x] **USB MIDI input** ([MIDI.md](MIDI.md)). Open: try with real devices; several sounds at once (per device or channel); knobs and faders
- [x] MIDI octave − / + in the top bar (and at the instrument in Backroom Billard); only the page in front plays. Open: try with a real keyboard
- [x] **Engine in Backroom Billard**: piano and jazz drums play with this synth (copied with `npm run sync:synth` there). In multiplayer a pianist and a drummer play together live. Open: try it in two browsers and with real MIDI devices

## To check by ear or by hand

- [ ] Preset category **Footsteps** (`js/audio/steppresets.js`, after Ragdoll Fun): listen material by material; mud is the roughest (checked by measurement only)
- [ ] Preset category **War Noises** (`js/audio/warpresets.js`): listen group by group (checked by measurement only)
- [ ] Preset category **Spiders** (`js/audio/spiderpresets.js`, for Swarmfront): listen kind by kind (checked by measurement only)
- [x] Explosions and machine gun moved to `js/audio/battle.js`, so games can use them; the song is unchanged
- [ ] `[check]` reports: watch the console while using the app
- [ ] **Legato** (`voiceMode legato`, general): check by ear with Two Voices 72
- [ ] Vowel filter **Throat** (bass, tenor, alto, soprano; general control): creaks on sung lines, not used by any sound, find the cause
- [ ] **Two Voices 72** (`js/songs/opera.js`): do the vowel-filter voices sound sung? (checked by measurement only)
- [x] **Explosion Test 60** (`js/songs/explosions.js`): explosions listened to, the current version was chosen; fighters and lasers listened to and accepted, machine guns judged good enough. New, still to be judged (checked by measurement only): size sets the decay times, rubble and shards, deep hit (Sub). Fighter rattle listened to and accepted; playback stutter fixed (synth computes less, same sound). New deep hit (Sub) listened to and accepted
- [x] **Flak** (lane 5 of Explosion Test 60, four barrels, about 500 m to the right): listened to and accepted
- [ ] **Car Test 60** (`js/songs/car.js`): a car from key to engine off in one bar of 16 s; revs are a drawn LFO. Checked by measurement only, still to be listened to
- [ ] **Noise colour** (pink, brown, crackle with its rate): listen on single sounds
- [ ] **Altiplano 140** (`js/songs/altiplano.js`): half-time dub with Andean colours; listen (checked by measurement only)
- [ ] **Acid Test 132** (`js/songs/acid.js`): listen (checked by measurement only)
- [ ] **Guitar Test 84** (`js/songs/guitartest.js`): tune the fuzz lead and the rhythm guitar (checked by measurement only)
- [ ] Listen to the drum presets and the other sounds in the app (checked by measurement only)
- [ ] Judge Auto mix by ear and adjust the role targets
- [ ] WAV and MIDI export with sidechain, mono and 32nds
- [ ] Selection and Alt + drag with a real mouse
