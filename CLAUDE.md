# Beat Studio v3

Johann's own version ("the crazy version"), not for kids. Work here in this folder.

## Sounds are built with the synth, never around it

A sound is only control values of the synth (`js/audio/presets.js`). Never write a special model, engine or code path for one instrument or effect. **Read [SYNTH.md](SYNTH.md) before any work on sounds or on `js/synth2/`**: it says how to get what. If something cannot be done with it, ask Johann first and add it as a general control for all sounds, documented in SYNTH.md.

## Documents

- [README.md](README.md): what it is, how to use it, structure, deployment rules.
- [SONGWRITING.md](SONGWRITING.md): **read before writing a song or template.**
- [VOCABULARY.md](VOCABULARY.md): terms.
- [ROADMAP.md](ROADMAP.md): what is done and what is open. Update it after every feature.

Everything (UI, code comments, docs) is in English; Johann writes German. Vanilla JS, no build, no dependencies. Git: after every change, commit and push to `main` (https://github.com/enomie/beat-studio, public).
