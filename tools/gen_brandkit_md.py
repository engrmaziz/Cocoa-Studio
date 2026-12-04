import re
R="/workspace/cocoa-studio-by-esha"
d=open(R+"/web/src/data.js").read()
items=re.findall(r"\{ slug: '([^']+)', name: '([^']+)',(?: sub: '([^']+)',)? cat: '([^']+)'.*?desc:\s*'((?:[^'\\]|\\.)*)',\s*notes: \[([^\]]*)\], price: (\d+), unit: '([^']+)'",d,re.S)
assert len(items)==15,len(items)
rows=[]
for i,(slug,name,sub,cat,desc,notes,price,unit) in enumerate(items,1):
    n=", ".join(x.strip().strip("'") for x in notes.split("','")) if False else ", ".join(re.findall(r"'([^']+)'",notes))
    full=name+(f" ({sub})" if sub else "")
    rows.append(f"### {i:02d}. {full}\n*{cat.title()} · {unit} · PKR {int(price):,} (placeholder)*\n\n{desc.replace(chr(92)+chr(39),chr(39))}\n\n**Flavour notes:** {n}\n")
md=f"""# Cocoa Studio by Esha — Brand Kit

## 1. Brand essence
- **Name:** Cocoa Studio by Esha
- **One-line:** A small-batch chocolate atelier. Chocolate, composed by hand.
- **Personality:** warm, confident, quietly luxurious, crafted.
- **Primary tagline:** *Chocolate, composed by hand.*
- **Supporting lines:** Made to break beautifully · A studio, not a factory · Open it slowly · Small batches. Big occasions.

## 2. Logo
All files in `brand/logo/` (SVG masters, PNG exports in `brand/logo/png/`). Letterforms are converted to outlines, so they render the same everywhere.

| Asset | Light-background (dark ink) | Dark-background (cream ink) |
|---|---|---|
| Primary wordmark | `cocoa-studio-wordmark-light.svg` | `cocoa-studio-wordmark-dark.svg` |
| Monogram "CS" arch | `cocoa-studio-monogram-light.svg` | `cocoa-studio-monogram-dark.svg` |
| Horizontal lock-up | `cocoa-studio-lockup-light.svg` | `cocoa-studio-lockup-dark.svg` |
| Favicon / app icon | `favicon.svg` | `app-icon.svg` |

- **Wordmark:** "Cocoa" in Fraunces roman and "*Studio*" in Fraunces italic, with "BY ESHA" in tracked Manrope SemiBold in gold between two fine rules.
- **Monogram:** an arch (a nod to a chocolate-mould / shop-window shape) holding an italic C and S, with a single drop of melted chocolate beneath.
- **Clear space:** at least the height of the "C" of Cocoa on all sides. **Minimum size:** wordmark 120 px wide on screen; monogram 24 px.
- **Don't:** recolour outside the palette, stretch, add shadows, or place on busy photography without a dark overlay.

## 3. Colour palette
| Name | Hex | Use |
|---|---|---|
| Cacao Noir | `#120A06` | Primary background (site, video) |
| Noir Warm | `#1B110C` | Cards, logo ink on light |
| Ganache | `#3A2318` | Surfaces, panels |
| Cocoa | `#6B3F2A` | Milk chocolate, secondary surfaces |
| Caramel | `#B8794A` | Warm accents, glows |
| Gilded Gold | `#C9A45C` | Brand accent, rules, buttons, "BY ESHA" |
| Champagne Gold | `#E2C38A` | Italic accent words, highlights |
| Cream | `#F4EBDD` | Primary text on dark, light backgrounds |
| Pistachio | `#A3B57F` | Accent (sparing): Dubai bar, bark |
| Berry | `#A8344A` | Accent (sparing): strawberries, bonbons |

Gold on a light background uses the deeper `#A9823E` for contrast. Ratio guide: ~70% noir/ganache, 15% cream, 10% gold, 5% accents.

## 4. Typography (free Google Fonts)
- **Display:** [Fraunces](https://fonts.google.com/specimen/Fraunces), weight 300, SOFT 100, opsz 144; italic for the accent word. Tight tracking (-0.02em).
- **UI / body:** [Manrope](https://fonts.google.com/specimen/Manrope), 400–600. Labels are UPPERCASE with 0.16–0.34em tracking.
- The website bundles subsetted WOFF2 files, so no external font requests are made.

## 5. Voice and tone
- **Warm, sensory, brief.** Verbs of craft: temper, pour, snap, melt, fold, dip, finish.
- **One italic accent per headline**, on the emotional word ("made to *break beautifully*").
- **Confident, not boastful.** No superlatives, no invented awards, reviews or origin claims.
- **Gifting-first.** Speak about occasions and the moment of opening.

| We say | We don't say |
|---|---|
| "Poured in small batches, finished by hand." | "The world's best chocolate." |
| "Made for Eid and Ramadan tables." | "Guaranteed to impress everyone!!!" |
| "Best the same day." (fresh items) | Health or nutrition claims |

## 6. Motion and imagery principles
- Slow, weighty, power-eased motion; molten chocolate as the signature element.
- Dark stage, warm key light, gold rim light; the chocolate is the brightest saturated object.
- Product imagery: consistent 3/4 top-down angle on a gold-rimmed dark plinth. Renders are in `brand/product-renders/` (JPG + transparent cut-outs); replace with real photography when available.

## 7. Products: short descriptions and flavour notes
*Prices are placeholders to be confirmed. Descriptions are draft copy for Esha to approve.*

""" + "\n".join(rows)
open(R+"/brand/brand-kit.md","w").write(md)
print("ok")
