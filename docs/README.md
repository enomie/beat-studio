# Beat Studio: the crazy version

This is **my own version** (Johann): a tool you can do just about anything with, but my way. It grew out of "Beat Studio for Kids", but it is no longer aimed at children.

- **Almost everything should be possible**: sound, beats, notes, effects without artificial limits.
- **My way**: I decide how it is operated and how it sounds.

Start it with `python3 serve.py` and open `http://localhost:8894/`.

**Live:** <https://unzine.net/unseen/sound/beat-studio/v05/>

## The idea in four words

| Word | What it is |
|---|---|
| **Instrument** | One thing that makes noise: kick, hi-hat, bass, pad. Up to 32. All come from the same generator. |
| **Note** | When a sound plays, at which pitch, how long, how loud. |
| **Bar** | A building block: the notes of all sounds for a stretch of 4 to 512 16th steps. |
| **Song** | Bars arranged as clips on a timeline. |

The sounds exist once per song. The notes belong to the bars.

## Write a song, step by step

### 1. Start a song

Open **Songs …** at the top. **Lantern Nocturne 72** (concert grand; what a first visit and **Reset** start with), **Arena Rock 114**, **Five Floors 140** (16 measures through acid, trance, goa, dubstep and drum & bass), **Arena Rock 100 s** (the same song, arranged to end before 100 s, with a little Hammond organ), **Guitar Test 84** (four measures to tune the electric guitar), **Acid Test 132** (16 measures of acid techno with automation curves), **Two Voices 72** (four measures for a man's and a woman's voice) **Explosion Test 60** (four bars, four explosions from small to huge), **Car Test 60** (one bar of 16 s: key, starter, idle, gas, switched off; not a song), **Altiplano 140** (half-time dub with Andean colours) and **Empty** (one sound, one empty bar) each add a new song and overwrite nothing. The other example songs are in v2. Type the title in the field next to the app name and set **BPM** (30 to 300) and the **time signature** (4/4, 3/4, 5/4, 6/8, 7/8). It holds for the whole song. Bars and clips keep their number of measures; notes beyond a shorter measure are hidden, not deleted. Drum and melody patterns need 4/4, triplets are off in 7/8.

### 2. Make a beat

1. Name the bar ("Beat", "Intro") and choose its **Length**. In 4/4, 16 steps are one measure (3/4 and 6/8: 12, 5/4: 20, 7/8: 14).
2. Pick a rhythm under **Pattern …** (basic beats, dance, swing, electronic, hip-hop, world, pop, fills). Missing drum sounds are created for you.
3. Press **▶ Bar**.
4. Change it: click a sound's tab, then add, move or delete notes in the piano roll.

A rhythm replaces the notes of all drum sounds in that bar. **Undo** takes it back.

### 3. Add bass, chords, melody

1. Press **+** in the Notes panel for a new sound.
2. Choose a starting point under **Preset** (below, "Sound settings") and give it a name.
3. Set root note and scale above the piano roll. Notes of the scale are highlighted.
4. Get notes in one of these ways:
   - **Melody presets …**: 13 ready patterns (bass, chords, arpeggios, leads) in your root, scale and octave.
   - **Click** them into the piano roll.
   - **Play** them on the computer keyboard and record.

A melody pattern replaces that sound's notes in the bar. Patterns repeat in a longer bar and are cut off in a shorter one.

### 4. Make variations

**Copy** (duplicate icon next to the bar numbers) copies the selected bar with its notes, curves, length and name. Change the copy: a fill at the end, no kick, another bass line. **+** makes an empty bar.

A good start: *Intro* (few sounds), *Verse*, *Chorus* (everything), *Break* (no drums).

### 5. Arrange the song

In the **Song** panel, select a bar above, then click an empty spot on a lane: the bar is placed there.

- Lanes play **at the same time**. Beat on lane 1, a long melody bar on lane 2 below it.
- Click a clip to open its bar above.
- Drag a clip to move it, drag its edge to trim it, right-click to delete it.
- A clip is as long as its bar: bars of 4 or 8 steps sit side by side, on any beat. A click just behind a short clip attaches to it. Longer bars start on a measure.
- **+** adds a lane (up to 99). The timeline has 256 measures. **Zoom − / +** sits centered below the timeline.
- Press **▶ Song** on an empty song and all bars are filled in one after another.

### 6. Finish and keep it

- **▶ Song** (or the space bar) to listen.
- **Song WAV** renders the audio as you hear it (muted sounds and lanes are left out, same for **Bar WAV**), **Song MIDI** exports all notes.
- **✕ Stop** (next to the chords) places a stop mark: everything the instrument has ringing is damped there, like a hand on a string or cymbal. Echo and reverb ring out. Drag to move, right-click to delete. MIDI export cuts the notes there.
- **Instrument JSON** (Instrument panel) saves the selected instrument without notes, **Import Instrument** adds it to any song as a new one. Nothing is overwritten: a taken name gets a number ("Bass 2").
- Songs are saved in the browser automatically. **Song JSON** saves the song as a file, **Import Song JSON** loads it, **Back up all** writes all songs. Do this regularly: clearing website data deletes the songs.

## Reference

### Top bar

Song title, song menu, copy and delete song, waveform display, undo and redo, BPM, **▶ Bar** and **▶ Song**, each with **M** (mute).

### Bar panel

Name, length, pattern menu, bar numbers or names, **+**, duplicate, **Bar MIDI** and **Bar WAV**. Right-click a bar twice to delete it (its clips go too). Shortening a bar only hides the notes beyond the end. Full clips follow a new length, later clips on the lane move right.

### Notes panel

- Tabs: click to select, **M** mutes, right-click the name twice to delete. Each new sound gets the next of nine colors.
- **16ths / Triplets / 32nds**: the grid. **Eye**: show or hide the other sounds' notes of this bar (outlines in their color). **Zoom − / +** (below the scrollbar, centered): make the steps narrower or wider.
- The view jumps to the middle of the notes when you change sound or bar. The row of **middle C (C4)** is marked across the whole width.
- Piano roll: click = note (drag = length). Drag = move, right edge = length. Click a note = volume level (full, 2/3, 1/3, off). Right-click = delete. Long bars scroll sideways.
- **Volume freely**: Alt (Option) + drag a note up or down, 5 to 100 %.
- **Several notes**: Shift + drag a frame, Shift + click adds or removes one. Drag one of them to move all, its right edge changes all lengths.

| Key (with a selection) | Does |
|---|---|
| Arrows | move by one grid step or semitone, Shift + up/down by an octave |
| Cmd/Ctrl + C, X, V | copy, cut, paste at the mouse (also into another bar or sound) |
| Cmd/Ctrl + D | duplicate behind the selection, on the next beat |
| Cmd/Ctrl + A | select all notes of this sound |
| Delete | remove |
| Esc | drop the selection |

- **1 note, Major, Minor, …**: what one click places. Chords need a poly sound, drum sounds play one note at a time.

### Playing and recording

USB MIDI keyboards and pads connect by themselves, see [MIDI.md](MIDI.md).

The keyboard above the footer is always there: click or touch a key, **◀ ▶** (or Z and X) go lower and higher.

| Key | Does |
|---|---|
| A W S E D F T G Y H U J K O L P ; | play notes (A = lowest note) |
| Z / X | octave down / up |
| Arrow up / down | bend the pitch |
| Space | start or stop the song |

- **Record** (red dot): plays the bar in a loop, your keys land in it, snapped to the grid.
- **Arp live**: held keys run as an arpeggio (rate and 1 to 3 octaves, direction Up, Down, Up and down, Random). **Latch** keeps it running.
- **Arpeggio**: turns the chords already in the bar into single notes. **Revert** undoes it.
- **Bend**: the slider springs back. Click its title to draw a curve.

### Sound settings

The panel follows the signal from left to right. It looks like the test page `synth2.html`. A part that is switched off is dimmed and marked **off**: its values are not heard. Turning one of its controls switches it on.

| Column | What is in it |
|---|---|
| Sources | 3 oscillators (with voices), noise, FM, ring, sync. Draw into the field under **Wave** to make your own wave |
| Resonators | String (plucked, struck, bowed, or fed by the oscillators) and Body (partials of wood, metal, skin, bell, cymbal, string) |
| Filters | 2 filters (also as vowel filter), attack knock, brightness by pitch, Output, Playing (mono, glide, bend, drum pitch, ducking) |
| Effects | Free order in 8 slots: drive (7 types), amp, cabinet, EQ, compressor, chorus, phaser, flanger, delay, resonance, reverb. Feedback: speaker back into the string |
| LFOs | 4 LFOs, their shape can be drawn too |
| Modulation | "What moves what": up to 12 links from LFO, envelope, touch, key or chance to a control; 4 envelopes (1 = volume) |

Every sound is made by the synth, there are no special models: how to get what is in [SYNTH.md](SYNTH.md). **Preset** holds ready sounds (`js/audio/presets.js`). Click the title of a slider to draw its curve over the bar. `synth2.html` is a test page for the synth alone.

The **Volume** slider next to the instrument name is the volume of the whole instrument after its effects (the control `outLevel`, 0 to 400 %). Double click: 100 %. Auto mix sets it too. Click the word **Volume** to draw its curve over the bar.

## Older songs

Songs from v2 keep their notes and arrangement, but not their sounds: pick a preset for each sound again.

## Decisions

- **Language**: everything (UI, code comments, docs) is in English.
- **Platform**: web browser, no installation.
- **Audio**: Web Audio API (sounds generated or loaded in the browser, timing from the audio clock, not from `setTimeout`).
- **Input**: mouse, keyboard and USB MIDI ([MIDI.md](MIDI.md)).
- **Tech**: vanilla JS as ES modules, no build, no dependencies. Own `styles.css` instead of Tailwind.

## Structure

Terms are in [VOCABULARY.md](VOCABULARY.md).

```
index.html                 page
docs/                      documentation
styles.css                 styles
js/main.js                 wires audio, sequencer and interface
js/report.js, js/check.js   nothing fails silently: reports once, as "[check] …" in the console
js/model.js                state, templates, loading (also older songs)
js/patterns.js             drum rhythms and melodies
js/roles.js                which drum role a sound has
js/kits.js                 drumkits: which preset plays which role
js/playback.js             bar and song as sources for the sequencer
js/sequencer.js            scheduling on the audio clock
js/storage.js, file.js     localStorage, JSON files
js/midi.js                 MIDI export
js/midiin.js               USB MIDI input
js/synth2/                 the synth: controls, voice, resonators, effects, audio thread, test page
js/audio/presets.js        ready sounds
js/audio/warpresets.js     ready sounds of the category War Noises
js/audio/steppresets.js    footsteps: material × movement, category Footsteps
js/audio/spiderpresets.js  giant spiders: warrior, tank, harvestman, category Spiders
js/audio/battle.js         explosions and machine gun: layers and timing, for the song and for games
js/audio/automix.js        auto mix by role
js/audio/render.js, wav.js WAV export
js/audio/wavworker.js      worker: levels, trims and encodes the rendered song
js/ui/                     piano roll, sound tabs, controls, song editor, automation, collapsible panels
```

**Deployment**: the folder is copied unchanged into any directory on the Apache/PHP server, e.g. `https://server/beat/`. These rules apply so that "file not found" never appears:
- All paths are **relative** (`styles.css`, `js/main.js`, `./…` in imports), never with a leading `/`.
- All file names are **lowercase** (Linux distinguishes upper and lower case).
- No external dependencies (no CDN), everything is in the folder.
- ES modules do not run over `file://`, so always use `http(s)://`. The server must deliver `.js` as `text/javascript` (Apache default).
- No microphone/backend needed, PHP is not used (yet).

**Old version in the browser?**
- Locally always start with `python3 serve.py` (port 8894), not with `python3 -m http.server`.
- To get rid of the old cache once: `Cmd+Shift+Delete`, **only** "Cached images and files" (keep site data, otherwise the song is gone). Download it first to be safe.
- Test without cache: `http://127.0.0.1:8894/` (separate storage, the song from `localhost` is missing there).
- Apache: copy `.htaccess` (hidden) along, needs `mod_headers`.

## Drumkits

Bars panel: **Drumkit** swaps the drum sounds of the song (notes stay, missing ones are added), **Drum pattern** writes a rhythm into the selected bar. Kits: `js/kits.js`.
