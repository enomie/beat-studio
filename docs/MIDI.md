# USB MIDI

Every connected MIDI device connects **by itself**, also one you plug in later. Nothing to choose. The connected devices are named above the footer.

## What it needs

- Chrome, Edge or Firefox. Safari has no Web MIDI.
- `http://localhost` or `https://`.
- The first time the browser asks for permission: allow it, it is remembered. Denied by mistake: the lock icon next to the address, allow MIDI again.
- Click once into the page after loading: the browser plays no sound before that.

## What plays what

| From the device | In Beat Studio |
|---|---|
| Notes | the selected sound, with touch (velocity) |
| Channel 10 (drum pads) | the drum sound of the song with that General MIDI role (36 kick, 38 snare, 42 hi-hat, …); without one, the selected sound |
| Sustain pedal (CC 64) | holds the notes |
| Pitch wheel | bends the selected sound, range as set in the sound |
| Record on | the notes land in the bar, with their velocity |

Arp live works with MIDI keys too. Knobs and faders do nothing yet.

## In Backroom Billard

The same input (`js/midiin.js`, copied there with the synth) plays the grand piano and the jazz drums, in multiplayer also together; see `_docs/instruments.md` in that project.

## Octave

− and + next to the device name (top bar) shift the keyboard by octaves (up to 4), also for keyboards with few keys. It is remembered. Drum pads on channel 10 are never shifted. Only the page in front plays, so that two open tabs do not sound at once.

## Code

`js/midiin.js` (devices and messages), the end of the playing section in `js/main.js`.

## Not tried yet

Checked with simulated messages only, not with a real device.
