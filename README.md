# Cocoa Studio by Esha

Launch website, brand kit, and promo films for **Cocoa Studio by Esha**, a chocolate brand opening with 15 products. The live site is a responsive, scroll-driven experience: a studio-rendered chocolate pour and bar snap play as you scroll, followed by the full collection, a gift box, and a WhatsApp order flow.

This repository holds both the deployable static site (`site/`) and the source used to build it.

```
├─ site/                         deployable static website (GitHub Pages, Netlify, Vercel, or any host)
├─ web/                          website source (Vite + GSAP ScrollTrigger + Lenis + a light Three.js layer)
├─ brand/                        logos (SVG/PNG), brand kit (Markdown, PNG, PDF), product renders
├─ research/brief.md             research, positioning, audience, taglines
├─ video/                        v2 promo films (1920×1080 and 1080×1920) and the music track (m4a)
├─ screenshots/best-v2/          desktop, tablet, and mobile stills of the finished site
├─ blender/scripts/              Blender 4.2 scripts for the pour, snap, and product renders
└─ tools/                        small Python and Node scripts for assets, promo films, and screenshots
```

## 1. Run the site locally

The built site is plain static files. Any static server works. Opening `site/index.html` by double-click will **not** work, because browsers block ES modules on `file://`.

```bash
cd site
python3 -m http.server 8080      # then open http://localhost:8080
# or: npx serve .
```

## 2. Deploy (no build step needed)

Deploy the contents of `site/`.

- **Netlify Drop:** go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag the `site/` folder in. Done.
- **Netlify (this repo):** set the publish directory to `site`. No build command is required. To rebuild from source on each deploy, use build command `cd web && npm ci && SITE=1 npx vite build` and publish directory `site`.
- **Vercel:** root of the repo, framework "Other", no build command, output/publish directory `site`. Or: `cd site && vercel --prod`.
- **GitHub Pages:** GitHub Pages can publish from `/` or `/docs` on a branch, not from a `site/` folder directly. Easiest options: copy the contents of `site/` to a `docs/` folder (or a `gh-pages` branch) and enable Pages on that source, or add a GitHub Action that uploads `site/`. All asset paths are relative, so the site works at `username.github.io/Cocoa-Studio/` as well as on a custom domain.
- **Any host / cPanel:** upload the contents of `site/` to `public_html`.

After deploying, replace `https://example.com/` in the `<link rel="canonical">` tag of `site/index.html` (and of `web/index.html` before the next rebuild) with your real domain. Make `og-image.jpg` / `og:image` absolute URLs if you want link previews to work on every platform.

## 3. Edit content (prices, text, contact)

All product text lives in **`web/src/data.js`**:

- `price`, `unit`, `name`, `desc`, `notes` for each of the 15 products.
- `WHATSAPP_NUMBER` — international format without `+`, e.g. `'923001234567'`. Empty = the button opens WhatsApp's share sheet with the order text.
- `CONTACT_EMAIL`, `INSTAGRAM_URL` — until set, those buttons just scroll to the order section.
- **All prices currently shown are placeholders** and labelled "Placeholder" on each card. When prices are final, remove the `<span class="ph">Placeholder</span>` and the "Prices shown are placeholders" line in `web/src/main.js` / `web/index.html`.
- Footer address, allergen note, and story copy are in `web/index.html`.

Then rebuild (needs Node 18+):

```bash
cd web
npm install
SITE=1 npx vite build        # outputs to ../site
```

Live dev server: `cd web && npx vite` → http://127.0.0.1:5173

## 4. How v2 is made (photoreal pipeline)

Everything is rendered locally in **Blender 4.2 LTS (Cycles, CPU, OpenImageDenoise, AgX view)**. No image or video generators and no stock footage were used.

| Piece | Technique | Script |
|---|---|---|
| Chocolate pour (hero + video) | Mantaflow viscous liquid simulation (FLIP, viscosity solver, surface tension, resolution 100, mesh upres ×2, slow-motion time scale 0.5) pouring onto a real-scale 6×11 cm bar that acts as a collider. Rendered with a dark molten-chocolate shader (subsurface, clear coat), HDRI reflections, area-light key/rim, depth of field and motion blur. | `blender/scripts/pour.py` (bake), `pour_render.py` (cameras: wide / tall / macro) |
| Bar snap | One bar cut by a single noise-displaced fracture surface (boolean), so both halves share the same rough break face; slow-motion keyframed snap with ballistic crumbs; motion blur; floating in a dark void. | `blender/scripts/snap.py` |
| 15 product images + gift box | Product geometry exported to glTF, re-shaded in Blender with physically based food materials (tempered chocolate with subsurface + coat + micro-roughness, procedural baked-cookie crust with cracks, nuts, fruit), stone plinth with brass rim, studio lighting, auto-framing. | `blender/scripts/products.py` |
| Web assets | Frames → WebP sequences (`web/public/seq/{wide,wide-sm,tall}/{pour,snap}/NNN.webp`) + `manifest.json`, product WebPs (1000 px + 640 px). | `tools/process_v2.py` |
| Promo films | Frames composited in Python (PIL: grading, vignette, brand type in Fraunces/Manrope, logo reveal, product montage) and piped to ffmpeg (H.264 CRF 19, AAC). | `tools/promo_v2.py` |
| Music | Original ambient score synthesised in code (detuned pad, felt-piano plucks, brown-noise air, simple reverb). No samples and no third-party audio, so no licensing issues. Loudness-normalised to −18 LUFS in the video mix. The track in the repo is `video/audio/cocoa-ambient.m4a`. | `tools/music.py` |

HDRIs used at render time: `studio_small_09`, `brown_photostudio_02` from [Poly Haven](https://polyhaven.com/) (CC0). They are not stored in this repository; download them if you re-run the Blender scripts. Fluid-cache folders and raw render frames are also omitted (they are large and can be regenerated).

**Website v2:** the hero is a pinned, scroll-scrubbed image sequence on a `<canvas>` (Apple-style): scroll drives the pour, then the snap. A coarse pass of every 12th frame loads first so scrubbing works immediately, then the rest fills in. Phones / portrait tablets get a 9:16 encode (`tall`), small landscape screens `wide-sm` (854 px), desktops `wide` (1280 px). A light Three.js layer adds out-of-focus cocoa-dust motes that drift with scroll and pointer. Product cards use the photoreal renders with pointer tilt, glare and scroll parallax.

To re-render (Blender 4.2+, then a local Python environment — see below):

```bash
blender -b --python blender/scripts/pour.py -- --mode bake --res 100 --end 96
blender -b --python blender/scripts/pour_render.py -- --res 100 --cam wide --size 1280x720 --samples 32 --frames 1-96
blender -b --python blender/scripts/snap.py -- --cam wide --size 1280x720
blender -b --python blender/scripts/products.py -- --idx 01
python tools/process_v2.py
cd web && SITE=1 npx vite build
```

A resolution-100 pour bake takes about 50 minutes on 8 CPU cores.

## 5. Swap in real product photos

1. Put photos in `web/public/photos/` (recommended 1000×1075 px, dark background to match).
2. In `web/src/data.js` set `photo: 'photos/dark-bar.jpg'` for that product, or simply overwrite `web/public/products/<slug>.webp` and `<slug>-640.webp`.
3. Rebuild. The collection intro text says the current images are studio renders; edit it in `web/index.html` once real photos are in.

## 6. Other things to replace

- `web/public/og-image.jpg`: social card. `hero-poster.jpg` is generated from the first hero frame.
- Logos: `web/public/brand/*.svg` (masters in `brand/logo/`).

## 7. Promo videos

`video/cocoa-studio-promo-v2-1920x1080.mp4` and `video/cocoa-studio-promo-v2-1080x1920.mp4` (vertical for Reels/Stories/Status), 32.75 s at 24 fps: logo reveal → fluid-sim pour → slow-motion snap → all 15 products with names → end card, with the original music track (`video/audio/cocoa-ambient.m4a`).

```bash
python tools/music.py /tmp/cocoa-ambient.wav 36
# then convert or pass the wav to promo_v2; the repo already includes the AAC/M4A mix
python tools/promo_v2.py wide video/cocoa-studio-promo-v2-1920x1080.mp4 --audio video/audio/cocoa-ambient.m4a
python tools/promo_v2.py tall video/cocoa-studio-promo-v2-1080x1920.mp4 --audio video/audio/cocoa-ambient.m4a
```

Footage is rendered at 1280×720 (wide) and 540×960 (tall) and upscaled with Lanczos + light unsharp mask, so the vertical cut is softer than the landscape one.

Tool scripts expect a local Python environment with Pillow (and, for some logo/music helpers, NumPy, CairoSVG, FontTools, uharfbuzz). Example:

```bash
python3 -m venv tools/venv
tools/venv/bin/pip install pillow numpy cairosvg fonttools uharfbuzz
```

`tools/venv` is not committed. Font files used for the brand kit and promo titles are in `tools/fonts/`.

## 8. Performance and accessibility notes

- No WebGL is needed for the main experience: the footage is plain images on a 2D canvas. The Three.js motes layer is optional and skipped with `prefers-reduced-motion`, `?reduced` or `?nogl`.
- `prefers-reduced-motion` (or `?reduced`) turns off smooth scroll.
- Sound is generated in the browser (WebAudio), off by default, toggled in the nav.

## 9. Known limits

- Frame-rate was only verified in a software-rendered headless browser, so check on a real phone and laptop before launch.
- Product images are high-quality CGI renders, not photographs. Shapes come from simplified procedural models, so the more complex items (clusters, bark, pretzels, cookies) read as "premium render" rather than true photography. Replace them with real photos when available.
- The pour is a resolution-100 simulation (about 1.6 mm voxels): it folds and coils like thick ganache, but very thin ribbons and tiny drips are beyond this resolution. A higher-resolution bake (150+) would take many hours on CPU.
- The hero uses about 170 frames per encode (desktop ~2.7 MB, phones ~1.7 MB, loaded progressively). On very slow connections the coarse pass appears first.
- The vertical (tall) footage is 540×960, upscaled 2× for the 1080×1920 video and on high-DPI phones; a full-HD re-render would sharpen it (roughly 4× the render time).

## 10. Placeholders still to fill

- Prices (shown in PKR and labelled "Placeholder" on every card)
- WhatsApp number
- Email
- Instagram link
- Domain / canonical URL
- Studio address (footer currently says to be announced)
- Allergen details
- Esha's approval of the story, product descriptions, and craft claims (for example "small batch")
