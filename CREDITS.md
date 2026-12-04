# Credits & licences

## Music: "Slow Pour" (site background music and promo films)
- **Composition:** original, written for Cocoa Studio by Esha (piano with warm strings, cello and violin, D major, 66 bpm, about 62 s plus reverb tail). The score is generated as MIDI by `tools/compose_v3.py`; the MIDI file is `video/audio/slow-pour.mid`.
- **Rendering:** [FluidSynth](https://www.fluidsynth.org/) 2.4 (LGPL-2.1, used as a tool only; nothing of it is distributed with the site).
- **Instrument samples:** *FluidR3_GM* SoundFont © 2000–2002, 2008 Frank Wen, released under the **MIT licence** (Debian package `fluid-soundfont-gm`). Audio rendered from it may be used commercially.
- **Files:** `video/audio/cocoa-slow-pour.wav` (master), `web/public/music/cocoa-slow-pour.m4a` (site), muxed into `video/cocoa-studio-promo-v2-*.mp4`.
- No third-party recordings, loops or samples beyond the SoundFont were used.

## Images and footage
- All product images, the chocolate pour and the bar snap are original 3D renders made in Blender 4.2 (Cycles) from the scripts in `blender/scripts/`. No AI image or video generators and no stock footage.
- HDRI lighting: `studio_small_09` and `brown_photostudio_02` from [Poly Haven](https://polyhaven.com/) (CC0).

## Type
- Fraunces and Manrope, both SIL Open Font License 1.1 (self-hosted in `web/public/fonts/`).

## Code libraries
- three.js (MIT), GSAP (GreenSock standard "no charge" licence), Lenis (MIT), Vite (MIT).
