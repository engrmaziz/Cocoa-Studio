# Cocoa Studio by Esha — launch package

```
cocoa-studio-by-esha/
├─ site/                      ← the finished static website (deploy this folder)
├─ cocoa-studio-site.zip      ← zip of site/ v2 (drag-and-drop deploy); v1 kept as cocoa-studio-site-v1.zip
├─ web/                       ← website source (Vite + GSAP ScrollTrigger + Lenis + Three.js light layer)
├─ blender/                   ← v2 photoreal pipeline: Blender 4.2 scripts, HDRIs, baked pour cache, renders
├─ brand/                     ← logos, brand kit (md, PNG, PDF), product renders
├─ research/brief.md          ← research, positioning, audience, taglines
├─ video/                     ← promo videos v2 (1920×1080 and 1080×1920, with original music) + v1 in video/v1/
├─ screenshots/               ← v2 tested at 390×844, 768×1024, 1440×900 (v2-*/), picks in best-v2/
└─ tools/                     ← render / screenshot / asset scripts
```

## 1. Run the site locally
The built site is plain static files. Any static server works (opening `index.html` by double-click will **not** work, because browsers block ES modules on `file://`).

```bash
cd site
python3 -m http.server 8080      # then open http://localhost:8080
# or: npx serve .
```

## 2. Deploy (no build step needed)
Deploy the contents of `site/` (or upload `cocoa-studio-site.zip`).
- **Netlify Drop:** go to app.netlify.com/drop and drag the `site/` folder in. Done.
- **Vercel:** `npm i -g vercel && cd site && vercel --prod` (framework: "Other", no build command, output dir `.`).
- **GitHub Pages:** push the contents of `site/` to a repo (root of `main`, or `gh-pages` branch), then Settings → Pages. All asset paths are relative, so it works on `username.github.io/repo/` too.
- **Any host / cPanel:** upload the contents of `site/` to `public_html`.

After deploying, replace `https://example.com/` in the `<link rel="canonical">` tag of `index.html` with your real domain (and make `og-image.jpg` / `og:image` absolute URLs if you want link-previews to work on every platform).

## 3. Edit content (prices, text, contact)
All product text lives in **`web/src/data.js`**:
- `price`, `unit`, `name`, `desc`, `notes` for each of the 15 products.
- `WHATSAPP_NUMBER` — international format without `+`, e.g. `'923001234567'`. Empty = the button opens WhatsApp's share sheet with the order text.
- `CONTACT_EMAIL`, `INSTAGRAM_URL` — until set, those buttons just scroll to the order section.
- **All prices currently shown are placeholders** and labelled "Placeholder" on each card. When prices are final, remove the `<span class="ph">Placeholder</span>` and the "Prices shown are placeholders" line in `web/src/main.js` / `web/index.html`.
- Footer address, allergen note and story copy are in `web/index.html`.

Then rebuild (needs Node 18+):
```bash
cd web
npm install
SITE=1 npx vite build        # outputs to ../site
```
Live dev server: `cd web && npx vite` → http://127.0.0.1:5173

## 4. How v2 is made (photoreal pipeline)
Everything is rendered locally in **Blender 4.2 LTS (Cycles, CPU, OpenImageDenoise, AgX view)**. No AI image/video generators and no stock footage were used.

| Piece | Technique | Script |
|---|---|---|
| Chocolate pour (hero + video) | Mantaflow **viscous liquid** simulation (FLIP, viscosity solver, surface tension, resolution 100, mesh upres ×2, slow-motion time scale 0.5) pouring onto a real-scale 6×11 cm bar that acts as a collider. Rendered with a dark molten-chocolate shader (subsurface, clear coat), HDRI reflections, area-light key/rim, depth of field and motion blur. | `blender/scripts/pour.py` (bake), `pour_render.py` (cameras: wide / tall / macro) |
| Bar snap | One bar cut by a single noise-displaced fracture surface (boolean), so both halves share the same rough break face; slow-motion keyframed snap with ballistic crumbs; motion blur; floating in a dark void. | `blender/scripts/snap.py` |
| 15 product images + gift box | Product geometry from the v1 builders exported to glTF, re-shaded in Blender with physically based food materials (tempered chocolate with subsurface + coat + micro-roughness, procedural baked-cookie crust with cracks, nuts, fruit…), stone plinth with brass rim, studio lighting, auto-framing. | `blender/scripts/products.py` |
| Web assets | Frames → WebP sequences (`web/public/seq/{wide,wide-sm,tall}/{pour,snap}/NNN.webp`) + `manifest.json`, product WebPs (1000 px + 640 px). | `tools/process_v2.py` |
| Promo films | Frames composited in Python (PIL: grading, vignette, brand type in Fraunces/Manrope, logo reveal, product montage) and piped to ffmpeg (H.264 CRF 19, AAC). | `tools/promo_v2.py` |
| Music | Original ambient score synthesised in code (detuned pad, felt-piano plucks, brown-noise air, simple reverb). No samples, no third-party audio, so no licensing issues. Loudness-normalised to −18 LUFS in the video mix. | `tools/music.py` |

HDRIs: `studio_small_09`, `brown_photostudio_02` from Poly Haven (CC0).

**Website v2:** the hero is a pinned, scroll-scrubbed image sequence on a `<canvas>` (Apple-style): scroll drives the pour, then the snap. A coarse pass of every 12th frame loads first so scrubbing works immediately, then the rest fills in. Phones / portrait tablets get a 9:16 encode (`tall`), small landscape screens `wide-sm` (854 px), desktops `wide` (1280 px). A light Three.js layer adds out-of-focus cocoa-dust motes that drift with scroll and pointer. Product cards use the photoreal renders with pointer tilt, glare and scroll parallax. Gift box, WhatsApp order flow, data.js and brand are unchanged.

To re-render: `blender -b --python blender/scripts/pour.py -- --mode bake --res 100 --end 96` (~50 min on 8 CPU cores), then `pour_render.py -- --res 100 --cam wide --size 1280x720 --samples 32 --frames 1-96`, `snap.py -- --cam wide --size 1280x720`, `products.py -- --idx 01` …, then `tools/venv/bin/python tools/process_v2.py` and rebuild the site.

## 5. Swap in real product photos
1. Put photos in `web/public/photos/` (recommended 1000×1075 px, dark background to match).
2. In `web/src/data.js` set `photo: 'photos/dark-bar.jpg'` for that product, or simply overwrite `web/public/products/<slug>.webp` and `<slug>-640.webp`.
3. Rebuild. The collection intro text says the current images are studio renders; edit it in `web/index.html` once real photos are in.

## 6. Other things to replace
- `web/public/og-image.jpg`: social card. `hero-poster.jpg` is generated from the first hero frame.
- Logos: `web/public/brand/*.svg` (masters in `brand/logo/`).

## 7. Promo videos
`video/cocoa-studio-promo-v2-1920x1080.mp4` and `video/cocoa-studio-promo-v2-1080x1920.mp4` (vertical for Reels/Stories/Status), 32.75 s at 24 fps: logo reveal → fluid-sim pour → slow-motion snap → all 15 products with names → end card, with the original music track (`video/audio/cocoa-ambient.wav`).
```bash
tools/venv/bin/python tools/music.py video/audio/cocoa-ambient.wav 36
tools/venv/bin/python tools/promo_v2.py wide video/cocoa-studio-promo-v2-1920x1080.mp4 --audio video/audio/cocoa-ambient.wav
tools/venv/bin/python tools/promo_v2.py tall video/cocoa-studio-promo-v2-1080x1920.mp4 --audio video/audio/cocoa-ambient.wav
```
The v1 (illustrated, three.js) videos are kept in `video/v1/`. Footage is rendered at 1280×720 (wide) and 540×960 (tall) and upscaled with Lanczos + light unsharp mask, so the vertical cut is softer than the landscape one.

## 8. Performance and accessibility notes
- No WebGL is needed for the main experience: the footage is plain images on a 2D canvas. The Three.js motes layer is optional and skipped with `prefers-reduced-motion`, `?reduced` or `?nogl`.
- `prefers-reduced-motion` (or `?reduced`) turns off smooth scroll.
- Sound is generated in the browser (WebAudio), off by default, toggled in the nav.

## 9. Known limits
- Frame-rate was only verified in a software-rendered headless browser, so check on a real phone and laptop before launch.
- Product images are high-quality CGI renders, not photographs. Shapes come from simplified procedural models, so the more complex items (clusters, bark, pretzels, cookies) read as "premium render" rather than true photography. Replace them with real photos when available.
- The pour is a resolution-100 simulation (about 1.6 mm voxels): it folds and coils like thick ganache, but very thin ribbons and tiny drips are beyond this resolution. A higher-resolution bake (150+) would take many hours on CPU.
- The hero uses about 170 frames per encode (desktop ~2.7 MB, phones ~1.7 MB, loaded progressively). On very slow connections the coarse pass appears first.
- The macro pour camera was only partly rendered (12 frames, `blender/renders/pour_macro_r100_1280`); it is not used in the site or videos.
- The vertical (tall) footage is 540×960, upscaled 2× for the 1080×1920 video and on high-DPI phones; a full-HD re-render would sharpen it (roughly 4× the render time).
- Placeholders still to fill: prices (PKR, labelled), WhatsApp number, email, Instagram, domain/canonical URL, studio address, allergen info, and Esha's approval of the story/product copy.
