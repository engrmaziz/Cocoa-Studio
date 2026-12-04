# Cocoa Studio by Esha — Research Brief

*Prepared Dec 2026. Scope: web-reference review, positioning, audience, tone and taglines. No competitor figures or reviews are quoted; anything about Esha's business that is not yet known is marked TBC.*

## 1. What we looked at

### 3D / interactive web references (reviewed earlier in this project)
| Site | What it does well | What we borrowed |
|---|---|---|
| [igloo.inc](https://igloo.inc) (abeto + Bureaux) | Scroll drives the camera through one continuous 3D world; custom shaders; Awwwards Site of the Year 2024 | One pinned, scroll-scrubbed film as the hero; shader-based material (chocolate instead of ice) |
| [Messenger](https://messenger.abeto.co/) (abeto) | Playful, tactile, you move through it | Pointer interaction that physically affects the scene (stir the chocolate, tap for a drop) |
| [Lusion](https://lusion.co/) / [Oryzo](https://oryzo.ai/) | A single product treated as a flagship; physics-feel; long scroll reveal | Hero object (the bar) that breaks apart on scroll |
| [Immersive Garden](https://immersive-g.com/) | Moody, dark, refraction and layered scroll scenes | Dark cacao-noir stage with warm rim light |
| [Lando Norris](https://landonorris.com/) | Cinematic scroll with a real-time 3D hero object | Chaptered scroll copy over live 3D |
| [Bruno Simon](https://bruno-simon.com/) | Delight and play | Draggable, spinning product stages |
| [Hatom](https://www.hatom.com/) | Staged storytelling with sound | Optional ambient sound (off by default) |

**Shared stack:** Three.js (or R3F), GSAP ScrollTrigger, Lenis smooth scroll, custom GLSL shaders, models built in Blender/Houdini. We use Three.js + GSAP + Lenis + custom shaders, and build the product models procedurally in code so no 3D asset files are needed.

### Luxury / artisan chocolate web patterns (general observations)
These are patterns common to premium confectionery sites, not claims about specific brands:
- **Dark, warm stages** with gold or cream type; the chocolate is the only saturated object.
- **Serif display type** with an italic accent word, paired with a clean small-caps sans for labels.
- **Gift-first merchandising:** boxes, ribbons, occasions (Eid, weddings, birthdays, corporate) are as prominent as individual products.
- **Flavour notes as tags** (e.g. "caramel · fresh cream") rather than long paragraphs.
- **Texture photography** (snap, melt, drip, cross-section) is the main emotional driver.
- **Small-batch / hand-finished language** as the trust signal. For Cocoa Studio these claims must be confirmed by Esha before launch.
- Weak spots we avoid: heavy sliders, stock imagery, generic "premium" claims, popups.

### Local context (Pakistan)
- Gifting culture is strong: **Eid, Ramadan iftar tables, weddings/mehndi favours, birthdays, corporate gifting.**
- **Stuffed dates** and the **Dubai pistachio-kunafa bar** are directly relevant to local taste and current social trends, so both are given prominent placement.
- Ordering normally happens over **WhatsApp and Instagram DMs**, so the site's CTA is a WhatsApp order with the gift-box selection pre-filled (number TBC).
- Pricing is in PKR. All prices in the build are **placeholders**.

## 2. Positioning

**Cocoa Studio by Esha is a small-batch chocolate atelier for gifting and everyday indulgence: classics done carefully, trending flavours done our way, everything finished by hand.**

- **Category:** artisan / boutique chocolatier, gift-led.
- **Difference:** the "studio" idea. Chocolate treated like a craft practice, with composed, art-directed pieces rather than factory product.
- **Proof points (to be confirmed by Esha):** small batches, hand-finished details (painted bonbon shells, dipped fruit, gold leaf), made-to-order fresh items (strawberries).
- **Price position:** premium-accessible. Placeholder range PKR 1,250–3,400.

### Collection architecture (15 pieces)
- **Bars (4):** Classic Milk, Dark, Dubai (Pistachio & Kunafa), Hazelnut Crunch.
- **Confections (4):** Truffles, Fudge, Assorted Bonbons, Pralines.
- **Dipped & clustered (5):** Nut Clusters, Strawberries, Stuffed Dates, Pretzels, Bark.
- **Baked (2):** Fudgy Brownies, Stuffed Cookies.
- **Gift box:** a build-your-own selection from any of the above; the site's hero call to action.

## 3. Audience
1. **The gifter (primary):** women and men 25–45 buying for family, friends, hosts, weddings, Eid. Wants something that looks impressive when the lid lifts, and an easy order path (WhatsApp).
2. **The treat-yourself chocolate lover:** 20–40, follows food on Instagram/TikTok, drawn to the Dubai bar, stuffed cookies, brownies, strawberries.
3. **Corporate / event buyer:** needs boxes in volume, branded favours, a clear lead time.

*Research gap:* no first-party data yet. Validate with the first 50 orders (occasion, order channel, average box size).

## 4. Brand personality and tone
**Warm, confident, quietly luxurious.** Like a friend who happens to be a pastry artist.
- Short sentences. Sensory verbs (snap, melt, pour, temper).
- Italic accents on one emotional word per headline.
- No hype words ("world-class", "best ever"), no invented awards or reviews, no emoji walls.
- Urdu/English code-switching is possible in social captions; the site is English-first.

## 5. Tagline options
| # | Tagline | Notes |
|---|---|---|
| 1 | **Chocolate, composed by hand.** | *Primary.* Ties "Studio" to craft. Used as hero line. |
| 2 | Made to break beautifully. | Product / snap moment; used in the scroll story. |
| 3 | A studio, not a factory. | About / story line. |
| 4 | Open it slowly. | Gift-box line. |
| 5 | Small batches. Big occasions. | Gifting campaigns. |
| 6 | Sweet, composed. | Short social sign-off. |

## 6. Creative direction summary
- **Palette:** cacao noir, ganache, caramel, gilded gold, cream; pistachio and berry as sparing accents.
- **Type:** Fraunces (display, soft, italic accents) + Manrope (UI/body).
- **Motion:** slow and weighty (like molten chocolate), power-eased, no bounce except the gift-box counter.
- **3D:** real-time glossy chocolate (PBR with clearcoat), a liquid-displacement shader for the pool, a domain-warped marble shader for the story, procedural 3D renders of all 15 products on a gold-rimmed stand.
- **Accessibility/perf:** reduced-motion mode, WebGL fallback to still renders, adaptive pixel ratio, sound off by default.

## 7. Open questions for Esha
1. Real WhatsApp number, email, Instagram handle, domain, studio location or delivery cities.
2. Confirm "small batch / hand-finished / tempered" language.
3. Real prices, pack sizes and shelf-life; allergen statements per product; halal / ingredient sourcing statement if wanted.
4. Real product photos (the site swaps them in per product, see README).
5. Lead times for made-to-order items (strawberries, boxes).
