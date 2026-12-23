# Beat Studio v3

Johann's own version ("the crazy version"), not for kids. Work here in this folder.

## Sounds are built with the synth, never around it

A sound is only control values of the synth (`js/audio/presets.js`). Never write a special model, engine or code path for one instrument or effect. **Read [SYNTH.md](docs/SYNTH.md) before any work on sounds or on `js/synth2/`**: it says how to get what. If something cannot be done with it, ask Johann first and add it as a general control for all sounds, documented in docs/SYNTH.md.

## Documents

- [README.md](docs/README.md): what it is, how to use it, structure, deployment rules.
- [SONGWRITING.md](docs/SONGWRITING.md): **read before writing a song or template.**
- [VOCABULARY.md](docs/VOCABULARY.md): terms.
- [MIDI.md](docs/MIDI.md): USB MIDI input.
- [ROADMAP.md](docs/ROADMAP.md): what is done and what is open. Update it after every feature.

Everything (UI, code comments, docs) is in English; Johann writes German. Vanilla JS, no build, no dependencies. Git: after every change, commit and push to `main` (https://github.com/enomie/beat-studio, public).

Backroom Billard (`../Billard`) plays its piano and drums with this synth, from a copy: after changing `js/synth2/`, presets, kits or `js/midiin.js`, run `npm run sync:synth` there.
