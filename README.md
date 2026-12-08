# Continuum — in-browser infinite DnB

Serve this directory with any static HTTP server, then open index.html.
For example, from the repository root: `python3 -m http.server 8000 --directory web`.
No build step, packages, API keys, network assets, or backend are required.
Use a current browser with Web Audio / OfflineAudioContext support.

Press Play to render and start. The first render may take a few seconds.
The engine renders another complete stereo track while the active deck plays.
Tracks are 32, 64 (default), or 128 bars at 174 BPM; arrangements include
intro, build, two drops, breakdown, and outro. Seed, length and vibe together
reproduce the arrangement. Browser audio rendering may vary slightly across implementations.

Skip queues an eight-bar transition on the next 16-beat phrase boundary.
The incoming procedural deck cues four bars before its first drop, so its drop
lands on the bass handoff. Highs and mids use equal-power gain curves; bass hands off four bars later,
with a 6 ms de-click. Automatic transitions queue before the outro.
Pausing suspends the audio clock, including all scheduled deck automation.
Only two playing decks and one prepared buffer are retained.

The center filter sweeps LPF left / HPF right. Vibe and length changes apply to
future generation after the already prepared deck. Entering a seed replaces
the ready track. Saved seeds persist in localStorage when available; export
downloads newline-delimited JSON. No uploads occur.

Import local audio with the picker or drag/drop. Files are decoded using the
browser's codecs, including M4A where supported. Imported files must already be
174 BPM, start on a downbeat, and contain at least 16 bars; this app does not
detect tempo or time-stretch arbitrary recordings. They enter the queue after
the ready deck. Files remain in memory only.

Run tests from the repository root:
`node --test web/tests/*.test.js`
or from this directory:
`bun test` / `npm test`.

Modules: music.js (pure seeded composition / grid / gain math),
render.js (offline synthesis), engine.js (decks / scheduling / EQ),
library.js (seed persistence helpers), app.js (UI / visualizer).
