# Vocabulary

One word per thing. Applies to the UI, the README, comments and code.
If a term is listed here, no synonym is used for it.

## Music and time

| Term (UI) | Code | Meaning |
|---|---|---|
| **Measure** | – | One measure of time in the song's time signature. Only a unit of time, never the building block. |
| **Bar** | `bar` | Building block with the notes of all sounds. Its length is `bar.steps` (4 to 512 16ths). |
| **Step** | `step`, `STEP_COUNT` | 16th position in a measure (16 per measure in 4/4). |
| **32nd** | raster `fine` | Half a step = 1.5 ticks. Note start and length may be half ticks. |
| **Triplet** | `triplet`, `TRIPLET_COUNT` | Eighth-triplet position in a measure (12 per measure). |
| **Tick** | `tick`, `TICKS_PER_MEASURE` | Finest time unit: 48 per 4/4 measure, 12 per quarter. Step = 3 ticks, triplet = 4 ticks. |
| **Tempo** | `bpm` | Quarters per minute. |

## Sound sources

| Term (UI) | Code | Meaning |
|---|---|---|
| **Instrument** | `synth` (`model.synths`) | One sound of the generator, with its own piano roll. UI says Instrument, code says `synth`. |
| **Settings** | `params` | All control values of a sound. |
| **Battle sound** | `battleSound` | An explosion built of several sounds with their timing (`audio/battle.js`), for the song and for games. |
| **Preset** | `preset` | A ready-made sound (`SYNTH_PRESETS`). Not to be confused with a template. |
| **Template** | `template` (`TEMPLATES`) | Start state of a whole project. |
| **Pattern** | `pattern` (`BAR_PATTERNS`) | A ready-made drum rhythm for a bar. |
| **Melody** | `melody` (`MELODIES`) | A ready-made line or chords for one sound. |
| **Own pitch** | `fixedPitch`, `rootNote` | A drum sounds at its own note. |
| **Role** | `role` | The drum job of a sound (kick, snare, hat ...), used by patterns. |
| **String** | `stringLevel`, `resonators.js` | Resonator: a plucked, struck, bowed or fed string. |
| **Body** | `bodyLevel` | Resonator: ringing partials of a material. |
| **Attack knock** | `knockLevel` | A short low blow at the start of a note: hammer, pick, beater. |
| **Brightness by pitch** | `brightLow`, `brightMid`, `brightHigh` | More or less overtones for low, middle and high notes. |
| **Feedback** | `fbAmount` | The way from the speaker back into the string. |
| **Modulation** | `mod1Source`, `mod1Target`, `mod1Amount` | "What moves what": one link from a source to a control. |
| **Sidechain** | `duckSource`, `duck`, `duckRelease` | One sound (usually the kick) ducks others. |

## Events

| Term (UI) | Code | Meaning |
|---|---|---|
| **Note** | `note` | An event `{ pitch, start, length, level }`. `emitNote`, `onNote`. |
| **Level** | `level` | Loudness of a note: 1, 2/3, 1/3 (0 = off). Never `velocity`, `vel` or `volume` for it. |
| **Pitch** | `pitch` | MIDI number 0 to 127. |
| **Volume** | `volume` | Only the control of a sound (`volume`). |

Exceptions: the synth (`js/synth2/`) says `velocity` for the touch of a note, and the MIDI export (`midi.js`) says `vel`, because that is MIDI's term (velocity 0 to 127).

## Song

| Term (UI) | Code | Meaning |
|---|---|---|
| **Song** | `song` | All clips. |
| **Clip** | `clip` | A bar (or part of one) on a lane. Occupies the length of its bar. |
| **Lane** | `lane`, `LANES` | One of the 4 rows in the song editor. |
| **Source** | `source` | What the sequencer plays: `barSource` (one bar as a loop) or `songSource`. |

## Rules for new names

- **Lane** only means a song lane.
- Enter new words here first, then use them.
- Stored field names (`steps`, `level`, ...) do not change, otherwise old files no longer load.
