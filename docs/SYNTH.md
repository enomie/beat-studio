# The synth

Everything that makes a sound is this one synth. Read this before adding or changing a sound.

## The rule

**Every sound is a set of control values of the synth. Nothing else.**

- No special models, engines or classes for one instrument or effect ("piano", "lion", "fly-by", "808"). No code that asks for a preset id or name.
- A new sound is an entry in `js/audio/presets.js`, and only values.
- First use this document: the signal path, the recipes and the control list. Try to combine what is there, in the panel or on `synth2.html`.
- If something really cannot be done, say so to Johann and propose a **general** control: a new source, mode, modulation target or effect that every sound can use and that is named after what it does, not after the sound that needed it. Build it only after Johann agreed.
- A new control goes into `js/synth2/params.js` (the panel, saving and drawing curves follow from it), is computed in `js/synth2/`, and is added to this document in the same step.

Values out of range, unknown controls, broken notes and audio (not a number, far into the limiter) are reported in the console as `[check] …` (`js/check.js`, `js/report.js`).

## Stop marks

A stop mark in the piano roll damps every ringing note of that sound within 12 ms (`Synth.stop()`), for any sound and whatever its release or resonators would do. It is not a control: nothing to set in a preset. What is already in the effects (echo, reverb, `resonance`) rings out.

## Every control works on every sound

No control may be dead on any sound. Turning one whose part is off switches that part on (`js/synth2/wake.js`): an effect goes into a free slot, a filter that is off becomes a lowpass, a level of 0 comes up. A new control gets its line there.

## Signal path

```
3 oscillators + noise ──► (FM, ring, sync)
        │                  ├─► String (played by pluck, strike, bow, or these signals)
        │                  └─► Body   (hit by a mallet, optionally fed by the oscillators)
        ▼
  mixer + String + Body ──► Filter 1 ─► Filter 2 (or parallel) ─► Brightness by pitch ──► Envelope 1 ──► + Attack knock ──► Volume, Pan     (per note)
                                                                                      │
  all notes summed ──► effect slots 1 to 8 in your order ──► low end, soft limit, level, ducking  (per sound)
        ▲                              │
        └──── Feedback: speaker back into the string of the newest note
```

Code: `js/synth2/params.js` (controls), `dsp.js` (voice), `resonators.js` (string, body), `effects.js` (effects, feedback), `draw.js`, `drawpad.js` (drawn waves), `worklet.js` (audio thread).

## Modulation

12 slots "source → target × amount" (amount -1 to 1). Several slots may move the same target, they add up.

| Source | Range | What it is |
|---|---|---|
| `lfo1` … `lfo4` | -1 to 1 | Shapes including drawn; free rate or in tempo; fade in; restarts per note or runs through |
| `env1` … `env4` | 0 to 1 | Envelope 1 is always the volume too |
| `velocity` | 0 to 1 | How hard the note was played |
| `key` | -1 to 1 around middle C (±4 octaves) | Pitch of the note |
| `random` | -1 to 1 | New for every note |

Targets and how far amount 1 reaches. For pitch the amount is squared (0.1 = 0.48 semitones, 0.25 = 3, 0.5 = 12, 1 = 48), so small values are fine vibrato:

| Target | Amount 1 |
|---|---|
| `pitch` | 48 semitones |
| `osc1Pitch` | 48 semitones |
| `osc2Pitch` | 48 semitones |
| `osc3Pitch` | 48 semitones |
| `osc1Level` | 1 |
| `osc2Level` | 1 |
| `osc3Level` | 1 |
| `noiseLevel` | 1 |
| `osc1Width` | 0.45 |
| `osc2Width` | 0.45 |
| `osc3Width` | 0.45 |
| `fm2to1` | 1 |
| `fm3to2` | 1 |
| `ring` | 1 |
| `cutoff1` | 1 |
| `reso1` | 1 |
| `vowel1` | 1 |
| `cutoff2` | 1 |
| `reso2` | 1 |
| `vowel2` | 1 |
| `pan` | 1 |
| `volume` | 1 |
| `driveAmount` | 1 |
| `ampGain` | 1 |
| `chorusMix` | 1 |
| `flangerMix` | 1 |
| `delayMix` | 1 |
| `reverbMix` | 1 |
| `eqMidFreq` | 3 octaves |
| `fbAmount` | 1 |
| `stringLevel` | 1 |
| `stringHard` | 1 |
| `stringStiff` | 1 |
| `bodyLevel` | 1 |
| `bodySpread` | 0.5 |
| `lfo1Rate` | 4 octaves of rate |
| `lfo2Rate` | 4 octaves of rate |
| `lfo3Rate` | 4 octaves of rate |
| `lfo4Rate` | 4 octaves of rate |

## Recipes: how to get what

Each line lists the values that differ from the defaults (oscillator 1 is a saw at 0.8, filter 1 a lowpass at 0.7). Modulation is written `source → target amount`. Start there and tune by ear.

### Tone

| Wanted | Values |
|---|---|
| Fat, wide | `osc1Unison 5`, `osc1Detune 18`, `fx1 chorus` |
| Octave or fifth on top | `osc2Level 0.5`, `osc2Octave 1` or `osc2Semi 7` |
| Sub bass | `osc3Level 0.7`, `osc3Wave sine` (starts one octave down) |
| Own wave | `osc1Wave drawn`, draw in the panel |
| Moving pulse | `osc1Wave pulse`, `lfo1 → osc1Width 0.6` |
| Metallic, bell | `osc1Wave sine`, `osc2Wave sine`, `osc2Semi 7`, `osc2Octave 1`, `env2 → fm2to1 0.7`, `env2Decay 1.2` |
| Harsh digital | `fm3to2` and `fm2to1` together, or `ring` with `osc2Semi` off the octave |
| Cutting sync lead | `sync on`, `osc2Level 0.8`, `osc1Level 0`, `env2 → osc2Pitch 0.6` |
| Sung voices | `filter1Type vowel`, `throat1 simple`, `reso1 0`, `filter2Type lowpass`, `cutoff2 0.6`, `voiceMode legato`, `cutoff1` 0.4 (man) to 0.55 (woman), late vibrato (`lfo1 → pitch`, `lfo1Fade`), a little `noiseLevel` as breath |
| Vowels, talking | `filter1Type vowel`, `vowel1` or `env2 → vowel1 0.75`; `cutoff1` = size of the throat (low = big) |
| A hammer, pick or beater blow | `knockLevel 0.2`, `knockTone 120` (higher = harder, thinner), `knockLength 0.06`; works with every source |
| Duller bass, brighter treble (or the reverse) | `brightLow -8`, `brightMid 4`, `brightHigh 8`: overtones by pitch, for oscillators, string and body alike |
| Thunder, roar, rumble | `noiseColor brown`, `noiseLevel 1`, `osc1Level 0`, lowpass with `env2 → cutoff1` closing |
| Rain, waterfall, applause | `noiseColor pink`, `noiseLevel 1`, `osc1Level 0`; applause or heavy drops: add crackle in a second sound |
| Fire, rubble, vinyl, Geiger counter | `noiseColor crackle`, `crackleRate` 5 to 200, `noiseLevel 1`, `osc1Level 0`, a `filter1Type bandpass` for the material |
| Breath, wind, sea | `noiseLevel 1`, `osc1Level 0`, `filter1Type bandpass`, `lfo1 → cutoff1 0.3` with `lfo1Shape drift` |

### Movement

| Wanted | Values |
|---|---|
| Vibrato | `lfo1 → pitch 0.09`, `lfo1Fade 0.6` |
| Tremolo | `lfo1 → volume 0.3` |
| Wobble in tempo | `lfo1Sync 1/8`, `lfo1 → cutoff1 0.35`, `cutoff1 0.3`, `reso1 0.6` |
| Pluck or brass opening | `env2 → cutoff1 0.4`, `cutoff1 0.3` |
| Pitch falls into the note | `env2 → pitch 0.3`, `env2Attack 0.001`, `env2Decay 0.09` |
| Pitch rises over seconds | `env2 → pitch 0.5`, `env2Attack 2`, `env2Sustain 1` |
| Passing by (approach, pass, leave) | `env1Attack 2`, `env1Decay 2.4`, `env1Sustain 0`, `env2 → cutoff1 0.45` (`env2Attack 2.2`), `env3 → pitch -0.45` (`env3Attack 4`), `env3 → pan 1` |
| Never twice the same | `random → pitch 0.05`, `random → cutoff1 0.1` |
| Roar, gargle, rasp | `lfo1Shape random`, `lfo1Rate 27`, `lfo1 → volume 0.35`; `lfo2Shape drift`, `lfo2 → pitch 0.12` |
| LFO that speeds up | `env2 → lfo1Rate 0.5` |
| Own rhythm or step line | `lfo1Shape drawn`, `lfo1Sync 1/1`, `lfo1 → cutoff1` (or `pitch`, `volume`) |
| Change over a bar | click the title of a slider and draw the curve |

### Strings, mallets, keys

| Wanted | Values |
|---|---|
| Plucked string, guitar, banjo | `osc1Level 0`, `filter1Type off`, `stringLevel 1`, `env1Sustain 1`; short and bright (banjo): `stringDecay 1.2`, `stringBright 0.85`, `stringPos 0.08` |
| Struck string | `stringExcite strike`, `stringHard` |
| Bowed string | `stringExcite bow`, `env1Attack 0.12` (envelope 1 is the bow speed), `stringHard` = pressure |
| String driven by a wave or noise | `stringExcite input` (the oscillators drive it and are heard too) |
| Twelve-string, course | `stringCount 2`, `stringDetune 6` |
| Marimba, wood | `osc1Level 0`, `bodyLevel 1`, `bodyMaterial wood`, `bodyHard 0.35`, `noteEnd rings on`, `env1Sustain 1` |
| Vibraphone, glockenspiel | `bodyMaterial bar`, long `bodyDecay`, `lfo1 → volume 0.2` |
| Church bell | `bodyMaterial bell`, `bodyDecay 8` |
| A tone that lives and breathes (struck or plucked body) | `bodyLive 0.6`: every partial differs in loudness, length and tuning, the same way each time a key is struck |
| A big instrument, not a point | `bodyWidth 0.9`: the body's partials sit at different places in stereo; `pan` still moves the whole |
| A halo of other strings, as with the pedal down | `resonance` in an fx slot before the reverb: `resonanceMix 0.2`, `resonanceDecay 3`; works with every sound |
| Grand piano | the preset `grand`: `bodyMaterial string` with `bodyFelt`, `bodyPos`, `bodyChorus`, `bodyAfter`, `bodyBoard`, `bodyLive`, `bodyWidth`; `fx1 resonance`; hammer by `knockLevel 0.6`, `knockLength 0.1`; bass tamed by `brightLow -8`, middle opened by `brightMid 4`; fast first fall by `env1Decay 1`, `env1Sustain 0.7`; a little reverb |

### Drums

All drums: `fixedPitch yes`, `rootNote`, `noteEnd rings on`, `filter1Type off` unless named, `env1Attack 0.001`; noise and oscillator parts die by `env1Sustain 0` + `env1Decay`.

| Wanted | Values |
|---|---|
| Kick, 808 | `osc1Wave sine`, `env2 → pitch 0.75`, `env2Decay 0.07`; 808: longer `env1Decay`, `fx1 drive` |
| Tom, timpani | `bodyMaterial skin`, `env2 → pitch 0.3`; timpani: low `rootNote`, long `bodyDecay` |
| Snare | `bodyMaterial skin` + `noiseLevel 0.7`, `filter1Type highpass` |
| Clap | `noiseLevel 1`, `filter1Type bandpass`, `lfo1Shape saw`, `lfo1Rate 70`, `lfo1 → volume 0.2` |
| Hats, crash, ride | `bodyMaterial cymbal`, `bodyPartials 64`, `filter1Type highpass`, plus `noiseLevel`; length by `env1Decay` / `bodyDecay` |

### Guitar amp, distortion, feedback, space

| Wanted | Values |
|---|---|
| Clean electric guitar | string + `fx1 amp` with `ampGain 0.15`, `fx2 cabinet` |
| Rock, high gain | `ampGain 0.6` to `1`, `fx2 cabinet`; more: `fx1 drive` in front of the amp |
| Pedals | `fx1 drive` with `driveType` soft, tube, hard, fuzz, fold, octave, crush |
| Wah | `filter1Type bandpass`, `reso1 0.5`, `lfo1 → cutoff1 0.3` (per note, in front of the effects) |
| Feedback that takes off | string + amp + cabinet, `fbAmount 0.7`, `fbHarmonic 2` (which partial howls), `fbSwell 1.2` (how slowly) |
| Echo, hall | `fx` slots `delay`, `reverb`; order matters: reverb in front of drive sounds different from behind it |
| Louder, denser | `compressor`; `outLevel` = instrument volume after the effects |

### Playing

| Wanted | Values |
|---|---|
| Sung or bowed line in one breath | `voiceMode legato`, `glide 0.08`: a note that follows directly keeps the same voice, nothing starts again, only the pitch moves; after a rest it starts normally |
| 303 line, legato lead | `voiceMode mono`, `glide 0.06` |
| Softer is also duller | `velocity → cutoff1 0.3` (string: `velocity → stringHard`, body: `bodyFelt`) |
| High notes brighter | `keytrack1 1`, or `key → cutoff1` |
| Pumping with the kick | kick: `duckSource on`; others: `duck 0.5`, `duckRelease` |
| Less mechanical | `human 8` |
| Many sounds in one (layers) | several instruments playing the same notes |

## Matching a real instrument

This is how the grand was tuned, and it works for any instrument:

1. Get recordings of single notes across the range (ask Johann before downloading anything).
2. Render the same notes with `Synth` (`js/synth2/dsp.js`, runs in node).
3. Compare per note: level of the partials at the start and after 2 s, loudness after 0.3, 1, 2, 4 s, brightness over time, stretch of the partials, low noise of the attack.
4. Search only with the controls below. What they cannot reach is a missing **general** control: propose it, do not special-case the instrument.
5. The numbers only point the way, the ear decides.

Known gaps of the grand: stiffness, decay and hardness of the string cannot be set per register (bass too stiff, upper partials of the middle notes too weak), the fast first and slow second decay is only partly reached.

## What the synth cannot do yet

Not a reason for a special model, but for a general control, after asking Johann:

- Play recordings (samples).
- String stiffness, decay or hardness that differ by register (only brightness has that).
- Modulate envelope times, resonator decay/brightness/position, or effect settings other than the targets above.
- Drive the string with the oscillators without hearing them.
- Two effects of the same kind with different settings (both slots share the controls).
- Envelopes with more than four stages or drawn envelopes, envelope times in tempo.

## All controls

Envelope 1 starts with attack 0.005 and sustain 0.7, the others with attack 0.01 and sustain 0. LFO 1 to 4 start at 5, 1, 0.25 and 12 Hz. Oscillator 1 starts at level 0.8, 2 and 3 at 0 (oscillator 3 one octave down). Filter 2 starts off. Drawn waves are stored in `osc1Draw` … and `lfo1Draw` … (128 points, -100 to 100).

### Oscillator 1 to 3 (`osc1…`, `osc2…`, `osc3…`)

| Id | Label | Values | Default |
|---|---|---|---|
| `osc1Wave` | Wave | sine, triangle, saw, pulse, drawn | saw |
| `osc1Level` | Level | 0 to 1 | 0.8 |
| `osc1Octave` | Octave | -3 to 3 | 0 |
| `osc1Semi` | Semitone | -12 to 12 | 0 |
| `osc1Fine` | Fine | -50 to 50 ct | 0 |
| `osc1Width` | Width (bends every wave; 0.5 = unchanged) | 0.05 to 0.5 | 0.5 |
| `osc1Unison` | Voices | 1 to 7 | 1 |
| `osc1Detune` | Detune | 0 to 50 ct | 12 |

### Noise, FM, ring

| Id | Label | Values | Default |
|---|---|---|---|
| `noiseLevel` | Noise | 0 to 1 | 0 |
| `noiseColor` | Noise colour | white, pink (3 dB less per octave: balanced), brown (6 dB less: dark, heavy), crackle (single clicks at random moments) | white |
| `crackleRate` | Crackles per second | 2 to 2000 (only for crackle) | 80 |
| `fm2to1` | FM: osc 2 → 1 | 0 to 1 | 0 |
| `fm3to2` | FM: osc 3 → 2 | 0 to 1 | 0 |
| `ring` | Ring: osc 1 × 2 | 0 to 1 | 0 |
| `sync` | Osc 1 restarts osc 2 | off, on | off |

### String

| Id | Label | Values | Default |
|---|---|---|---|
| `stringLevel` | Level | 0 to 1 | 0 |
| `stringExcite` | Played by | pluck, strike, bow, input | pluck |
| `stringDecay` | Rings for | 0.1 to 20 s | 3 |
| `stringBright` | Brightness | 0 to 1 | 0.6 |
| `stringPos` | Position | 0.03 to 0.5 | 0.18 |
| `stringHard` | Hardness / bow pressure | 0 to 1 | 0.6 |
| `stringStiff` | Stiffness | 0 to 1 | 0 |
| `stringCount` | Strings | 1 to 3 | 1 |
| `stringDetune` | Detune | 0 to 15 ct | 2 |

### Body

| Id | Label | Values | Default |
|---|---|---|---|
| `bodyLevel` | Level | 0 to 1 | 0 |
| `bodyMaterial` | Material | wood, bar, skin, bell, cymbal, string | wood |
| `bodyPartials` | Partials | 1 to 64 | 16 |
| `bodyDecay` | Rings for | 0.05 to 12 s | 1 |
| `bodyDamp` | High damping | 0 to 1 | 0.3 |
| `bodyBright` | Brightness | 0 to 1 | 0.5 |
| `bodySpread` | Stretch | -0.5 to 0.5 | 0 |
| `bodyStiff` | Stiffness | 0 to 1 | 0 |
| `bodyPos` | Hit position (0 = all) | 0 to 0.5 | 0 |
| `bodyChorus` | Strings out of tune | 0 to 5 ct | 0 |
| `bodyAfter` | Long after ring | 0 to 0.7 | 0 |
| `bodyKeyDecay` | High notes die sooner | 0 to 1 | 0 |
| `bodyFelt` | Felt (touch → brightness) | 0 to 1 | 0 |
| `bodyBoard` | Soundboard | 0 to 1 | 0 |
| `bodyLive` | Liveliness (uneven partials) | 0 to 1 | 0 |
| `bodyWidth` | Width (partials in stereo) | 0 to 1 | 0 |
| `bodyHard` | Mallet hardness | 0 to 1 | 0.6 |
| `bodyNoise` | Mallet noise | 0 to 1 | 0.2 |
| `bodyFeed` | Oscillators feed it | 0 to 1 | 0 |

### Filter 1 and 2 (`…1`, `…2`)

| Id | Label | Values | Default |
|---|---|---|---|
| `filter1Type` | Type | off, lowpass, highpass, bandpass, notch, vowel | lowpass |
| `cutoff1` | Cutoff | 0 to 1 | 0.7 |
| `reso1` | Resonance | 0 to 1 | 0.1 |
| `vowel1` | Vowel A E I O U | 0 to 1 | 0 |
| `throat1` | Throat (vowel) | simple, bass, tenor, alto, soprano | simple |

`throat` = simple: three resonances. The others: five resonances of that sung voice, `cutoff` 0.5 is the natural size, and the lowest one never falls below the note. Known fault: with a saw on sung lines these can creak (judged by ear), `simple` does not.
| `keytrack1` | Follows pitch | 0 to 1 | 0 |
| `routing` | Filters | serial, parallel | serial |

### Attack knock

| Id | Label | Values | Default |
|---|---|---|---|
| `knockLevel` | Level | 0 to 1 | 0 |
| `knockTone` | Pitch | 30 to 2000 Hz | 120 |
| `knockLength` | Length | 0.005 to 0.2 s | 0.03 |

### Brightness by pitch

| Id | Label | Values | Default |
|---|---|---|---|
| `brightLow` | Low notes (C2) | -18 to 18 dB | 0 |
| `brightMid` | Middle (C4) | -18 to 18 dB | 0 |
| `brightHigh` | High notes (C6) | -18 to 18 dB | 0 |

### Output

| Id | Label | Values | Default |
|---|---|---|---|
| `volume` | Volume | 0 to 2 | 0.7 |
| `pan` | Pan | -1 to 1 | 0 |
| `velocitySense` | Velocity → volume | 0 to 1 | 0.7 |
| `outLevel` | Instrument volume (after effects); also the "Volume" slider next to the instrument name | 0 to 4 | 1 |
| `lowCut` | Low end after effects | -15 to 0 dB | 0 |

### Playing

| Id | Label | Values | Default |
|---|---|---|---|
| `voiceMode` | Voices | poly, mono, legato | poly |
| `glide` | Glide (mono, legato) | 0 to 1 s | 0 |
| `bendRange` | Bend range | 0 to 12 st | 2 |
| `fixedPitch` | Drum (own pitch) | no, yes | no |
| `rootNote` | Own pitch (MIDI) | 12 to 120 | 48 |
| `human` | Human timing | 0 to 30 ms | 0 |
| `duckSource` | Ducks others | off, on | off |
| `duck` | Gets ducked | 0 to 1 | 0 |
| `duckRelease` | Comes back within | 0.05 to 1 s | 0.25 |

### Effect order (top first)

| Id | Label | Values | Default |
|---|---|---|---|
| `fx1 … fx8` | Slot | off, drive, amp, cabinet, eq, compressor, chorus, phaser, flanger, delay, resonance, reverb | off |

### Feedback (speaker → string)

| Id | Label | Values | Default |
|---|---|---|---|
| `fbAmount` | Amount | 0 to 1 | 0 |
| `fbHarmonic` | Takes off on partial | 1 to 6 | 1 |
| `fbSwell` | Builds up in | 0.05 to 4 s | 0.6 |

### Drive

| Id | Label | Values | Default |
|---|---|---|---|
| `driveType` | Type | soft, tube, hard, fuzz, fold, octave, crush | soft |
| `driveAmount` | Amount | 0 to 1 | 0.4 |
| `driveTone` | Tone | 0 to 1 | 0.7 |
| `driveMix` | Mix | 0 to 1 | 1 |
| `driveLevel` | Level | 0 to 1.5 | 0.8 |

### Amp

| Id | Label | Values | Default |
|---|---|---|---|
| `ampGain` | Gain | 0 to 1 | 0.5 |
| `ampBass` | Bass | -15 to 15 dB | 0 |
| `ampMid` | Mid | -15 to 15 dB | 0 |
| `ampTreble` | Treble | -15 to 15 dB | 0 |
| `ampLevel` | Level | 0 to 1.5 | 0.8 |

### Cabinet

| Id | Label | Values | Default |
|---|---|---|---|
| `cabMix` | Amount | 0 to 1 | 1 |

### EQ

| Id | Label | Values | Default |
|---|---|---|---|
| `eqLow` | Low | -15 to 15 dB | 0 |
| `eqMid` | Mid | -15 to 15 dB | 0 |
| `eqMidFreq` | Mid at | 200 to 8000 Hz | 1000 |
| `eqMidQ` | Mid width (Q) | 0.3 to 8 | 0.9 |
| `eqHigh` | High | -15 to 15 dB | 0 |

### Compressor

| Id | Label | Values | Default |
|---|---|---|---|
| `compAmount` | Amount | 0 to 1 | 0.4 |
| `compAttack` | Attack | 0.001 to 0.1 s | 0.008 |
| `compRelease` | Release | 0.02 to 1 s | 0.15 |

### Chorus

| Id | Label | Values | Default |
|---|---|---|---|
| `chorusMix` | Mix | 0 to 1 | 0.5 |
| `chorusRate` | Speed | 0.05 to 8 Hz | 0.7 |
| `chorusDepth` | Depth | 0 to 2 | 1 |

### Phaser

| Id | Label | Values | Default |
|---|---|---|---|
| `phaserMix` | Mix | 0 to 1 | 0.6 |
| `phaserRate` | Speed | 0.02 to 8 Hz | 0.4 |
| `phaserFeedback` | Feedback | 0 to 0.9 | 0.3 |

### Flanger

| Id | Label | Values | Default |
|---|---|---|---|
| `flangerMix` | Mix | 0 to 1 | 0.6 |
| `flangerRate` | Speed | 0.02 to 8 Hz | 0.25 |
| `flangerFeedback` | Feedback | 0 to 0.9 | 0.6 |

### Delay

| Id | Label | Values | Default |
|---|---|---|---|
| `delayMix` | Mix | 0 to 1 | 0.35 |
| `delayTime` | Time | 1/4, 1/8., 1/8, 1/8T, 1/16 | 1/8. |
| `delayFeedback` | Feedback | 0 to 0.9 | 0.4 |
| `delayTone` | Brightness | 0 to 1 | 0.5 |
| `delayPingpong` | Left-right | off, on | off |

### Resonance (open strings)

| Id | Label | Values | Default |
|---|---|---|---|
| `resonanceMix` | Mix | 0 to 1 | 0.3 |
| `resonanceDecay` | Rings for | 0.3 to 10 s | 2.5 |

### Reverb

| Id | Label | Values | Default |
|---|---|---|---|
| `reverbMix` | Mix | 0 to 1 | 0.25 |
| `reverbSize` | Size | 0 to 1 | 0.6 |
| `reverbDamp` | Damping | 0 to 1 | 0.5 |

### LFO 1 to 4

| Id | Label | Values | Default |
|---|---|---|---|
| `lfo1Shape` | Shape | sine, triangle, saw, square, random, drift, drawn | sine |
| `lfo1Sync` | Tempo | free, 1/1, 1/2, 1/4, 1/8, 1/8T, 1/16 | free |
| `lfo1Rate` | Rate | 0.05 to 80 Hz | 5 |
| `lfo1Fade` | Fade in | 0 to 4 s | 0 |
| `lfo1Restart` | Restarts with each note | yes, no | yes |

### Envelope 1 to 4

| Id | Label | Values | Default |
|---|---|---|---|
| `env1Attack` | Attack | 0.001 to 4 s | 0.005 |
| `env1Decay` | Decay | 0.001 to 6 s | 0.3 |
| `env1Sustain` | Sustain | 0 to 1 | 0.7 |
| `env1Release` | Release | 0.001 to 6 s | 0.2 |
| `noteEnd` | Key released | damps, rings on | damps |
