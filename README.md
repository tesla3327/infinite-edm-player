# Continuum — in-browser infinite DnB

Serve this directory with any static HTTP server, then open index.html.
For example, from the repository root: `python3 -m http.server 8000 --directory web`.
No build step, packages, API keys, network assets, or backend are required.
Use a current browser with Web Audio and ES module Worker support.

Press Play to render and start. The first render may take a few seconds.
The engine renders another complete stereo track while the active deck plays.
Tracks are 32, 64 (default), or 128 bars at 174 BPM; arrangements include
intro, build, two drops, breakdown, and outro. Seed, length and vibe together
reproduce the arrangement. Seeded DSP is deterministic within an engine; floating-point rounding may vary across implementations.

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
dsp.js (44.1 kHz stereo synthesis / effects / mastering),
worker.js (transferable stem and master jobs), render.js (worker orchestration / playback buffer), engine.js (decks / scheduling / EQ),
library.js (seed persistence helpers), app.js (UI / visualizer).

Rendering uses four independent Workers for drums, bass, pads and lead, then
transfers their Float32Array buffers to a worker for sends and mastering.
Only the final PCM copy into an AudioBuffer happens on the UI thread. Workers
are terminated after each render, including error paths. If Worker is absent
or cannot be constructed, rendering falls back to the same DSP in process
(the fallback is synchronous and intended primarily for Node/test environments).
There are no OfflineAudioContext instances or per-note audio nodes.

The kit caches layered kick/snare/hat/crash one-shots with Jungle round-robin
chops; synths use PolyBLEP saw unison, resonant SVF filtering, saturation, warm
subs and pitch slides. Kick/snare envelopes duck bass and pads. Stereo damped
comb/allpass reverb and tempo-synced cross-feedback delay feed a linked glue
compressor, tanh saturation and a -1 dBFS ceiling. Master gain targets RMS 0.23;
this is an RMS target, not a measured BS.1770 integrated LUFS guarantee.

Run `bun test web/tests/*.test.js` from the repository root. Tests render all
four 64-bar archetypes, exercise real Worker transfers under Bun, compare the
in-process fallback, and verify filters, ducking, stereo tails and PCM levels.
Render time depends on hardware; the automated budget allows 10 seconds for CI.
