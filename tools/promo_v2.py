# Promo film v2: composes the Blender/Cycles footage + product renders + brand type into frames (PIL) and pipes to ffmpeg.
# usage: promo_v2.py wide|tall out.mp4 [--preview N] (preview writes every Nth frame as jpg instead)
import sys, os, glob, re, math, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = "/workspace/cocoa-studio-by-esha"; R = f"{ROOT}/blender/renders"
MODE, OUT = sys.argv[1], sys.argv[2]
PREVIEW = int(sys.argv[sys.argv.index("--preview") + 1]) if "--preview" in sys.argv else 0
W, H = (1920, 1080) if MODE == "wide" else (1080, 1920)
FPS = 24; GOLD = (201, 164, 92); CREAM = (244, 235, 221); NOIR = (7, 4, 3)
def F(n, s, w=330):
    f = ImageFont.truetype(f"{ROOT}/tools/fonts/{n}.ttf", s)
    try:
        ax = f.get_variation_axes(); vals = []
        for a in ax:
            nm = a.get("name", b"")
            nm = nm.decode() if isinstance(nm, bytes) else str(nm)
            vals.append(w if "eight" in nm else (s if "ptical" in nm else a.get("default", a["minimum"])))
        f.set_variation_by_axes(vals)
    except Exception: pass
    return f
src = open(f"{ROOT}/web/src/data.js").read()
names = [n.replace("Chocolate ", "").strip() for n in re.findall(r"name: '([^']+)'", src)]
names = [re.sub(r" \(.+\)$", "", n) for n in names]
ease = lambda x: 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, x)))
def cover(im, scale=1.0, ox=0.0, oy=0.0):
    s = max(W / im.width, H / im.height) * scale
    im2 = im.resize((max(W, round(im.width * s)), max(H, round(im.height * s))), Image.LANCZOS)
    x = (im2.width - W) / 2 + ox * (im2.width - W) / 2; y = (im2.height - H) / 2 + oy * (im2.height - H) / 2
    return im2.crop((round(x), round(y), round(x) + W, round(y) + H))
def text(img, xy, s, font, fill, alpha=1.0, anchor="la", spacing=0):
    if alpha <= 0: return
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    d.text(xy, s, font=font, fill=fill + (int(255 * alpha),), anchor=anchor)
    img.alpha_composite(layer)
def vignette():
    v = Image.new("L", (W // 8, H // 8), 0); d = ImageDraw.Draw(v)
    d.ellipse((-W // 16, -H // 16, W // 8 + W // 16, H // 8 + H // 16), fill=255)
    v = v.filter(ImageFilter.GaussianBlur(min(W, H) // 30)).resize((W, H), Image.BILINEAR)
    black = Image.new("RGBA", (W, H), NOIR + (255,)); black.putalpha(v.point(lambda p: int((255 - p) * 0.55))); return black
VIG = vignette()
def grade(img):  # gentle bottom/top shade for type legibility
    g = Image.new("L", (1, H)); 
    for y in range(H): g.putpixel((0, y), int(255 * (max(0, (y / H - 0.55) / 0.45) ** 1.6 * 0.8 + max(0, (0.18 - y / H) / 0.18) * 0.4)))
    sh = Image.new("RGBA", (W, H), NOIR + (255,)); sh.putalpha(g.resize((W, H))); img.alpha_composite(sh); img.alpha_composite(VIG); return img
logo = Image.open(f"{ROOT}/brand/logo/png/cocoa-studio-lockup-dark.png").convert("RGBA")
mono = Image.open(f"{ROOT}/brand/logo/png/cocoa-studio-monogram-dark.png").convert("RGBA")
def paste_center(img, im, cy, width, alpha):
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if alpha < 1: a = im.split()[3].point(lambda p: int(p * alpha)); im.putalpha(a)
    img.alpha_composite(im, (round((W - im.width) / 2), round(cy - im.height / 2)))
seg = []  # list of (duration_frames, fn(i, n) -> RGBA)
def clip(dirname, caption, sub, speed=1.0, hold=0, zoom=1.0, oy=0.0, shift=0.0):
    fs = sorted(glob.glob(f"{R}/{dirname}/f*.jpg"))
    if not fs: print("skip", dirname); return
    n = int(len(fs) / speed) + hold
    cache = {}
    def fn(i, n=n):
        k = min(len(fs) - 1, int(i * speed)); im = cache.get(k) or Image.open(fs[k]).convert("RGB"); cache.clear(); cache[k] = im
        if shift:  # void background: slide the subject down onto a matching black canvas
            bg = Image.new("RGB", im.size, im.getpixel((4, 4))); bg.paste(im, (0, int(shift * im.height))); im = bg
        img = cover(im, zoom * (1.0 + 0.04 * i / n), 0, oy)
        if W / im.width > 1.3 or H / im.height > 1.3: img = img.filter(ImageFilter.UnsharpMask(radius=2.2, percent=55, threshold=2))
        img = img.convert("RGBA"); grade(img)
        a = ease(i / 12) * ease((n - i) / 10)
        big = F("fraunces", 74 if MODE == "wide" else 84); small = F("manrope", 22 if MODE == "wide" else 28)
        x, y = (110, H - 190) if MODE == "wide" else (80, H - 330)
        text(img, (x, y - 50), sub.upper(), small, GOLD, a)
        text(img, (x, y), caption, big, CREAM, a)
        return img
    seg.append((n, fn))
def logo_in(n=72):
    def fn(i):
        img = Image.new("RGBA", (W, H), NOIR + (255,))
        a = ease((i - 6) / 30); s = 1.06 - 0.06 * ease(i / n)
        paste_center(img, logo, H / 2, int((1100 if MODE == "wide" else 860) * s), a)
        lw = int((W * 0.3) * ease((i - 20) / 30)); d = ImageDraw.Draw(img)
        if lw > 2: d.line(((W - lw) / 2, H / 2 + 300, (W + lw) / 2, H / 2 + 300), fill=GOLD + (255,), width=2)
        if i > n - 10: img = Image.blend(img, Image.new("RGBA", (W, H), NOIR + (255,)), (i - (n - 10)) / 10)
        return img
    seg.append((n, fn))
def products(per=30):
    fs = [f"{R}/products/{k:02d}.jpg" for k in range(1, 16)]
    ims = {}
    def frame_for(k, t):
        if k not in ims: ims.clear(); ims[k] = Image.open(fs[k]).convert("RGB")
        img = cover(ims[k], 1.12 - 0.08 * t, 0, -0.15 if MODE == "wide" else 0).convert("RGBA"); grade(img)
        a = ease(t * 4) * ease((1 - t) * 4)
        big = F("fraunces", 64 if MODE == "wide" else 76)
        while big.getlength(names[k]) > W - 2 * 80 and big.size > 40: big = F("fraunces", big.size - 4)
        small = F("manrope", 20 if MODE == "wide" else 26)
        x, y = (110, H - 150) if MODE == "wide" else (80, H - 300)
        text(img, (x, y - 46), f"NO. {k+1:02d} / 15", small, GOLD, a)
        text(img, (x, y), names[k], big, CREAM, a)
        return img
    n = per * 15
    def fn(i):
        k = i // per; t = (i % per) / per
        img = frame_for(k, t)
        if i % per >= per - 6 and k < 14:  # quick dissolve into the next piece
            nxt = frame_for(k + 1, 0); img = Image.blend(img, nxt, ((i % per) - (per - 6)) / 6); ims.clear()
        return img
    seg.append((n, fn))
def endcard(n=96):
    def fn(i):
        img = Image.new("RGBA", (W, H), NOIR + (255,))
        a = ease(i / 24)
        paste_center(img, mono, H / 2 - (150 if MODE == "wide" else 230), 170, a)
        f1 = F("fraunces", 96 if MODE == "wide" else 104); f2 = F("fraunces-italic", 46); f3 = F("manrope", 22 if MODE == "wide" else 28)
        text(img, (W / 2, H / 2 + 20), "Cocoa Studio", f1, CREAM, a, "mm")
        text(img, (W / 2, H / 2 + 100), "by Esha", f2, GOLD, ease((i - 8) / 24), "mm")
        text(img, (W / 2, H / 2 + 200), "LAUNCHING SOON  ·  ORDER ON WHATSAPP", f3, CREAM, ease((i - 18) / 24) * 0.8, "mm")
        return img
    seg.append((n, fn))
logo_in()
clip("pour_wide_r100_1280" if MODE == "wide" else "pour_tall_r100_540c", "Poured slow.", "01 · The pour")
clip("snap_wide_1280" if MODE == "wide" else "snap_tall_540", "Made to break beautifully.", "02 · The snap", speed=1.0, zoom=1.0)
products()
endcard()
total = sum(n for n, _ in seg); print("frames", total, "secs", total / FPS, flush=True)
if PREVIEW:
    os.makedirs(OUT, exist_ok=True); g = 0
    for n, fn in seg:
        for i in range(n):
            if g % PREVIEW == 0: fn(i).convert("RGB").resize((W // 2, H // 2)).save(f"{OUT}/p{g:04d}.jpg", quality=80)
            g += 1
    sys.exit()
AUD = sys.argv[sys.argv.index("--audio") + 1] if "--audio" in sys.argv else None
cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
if AUD: cmd += ["-i", AUD, "-c:a", "aac", "-b:a", "160k", "-af", f"loudnorm=I=-18:TP=-2:LRA=7,afade=t=out:st={total / FPS - 2.5}:d=2.5", "-shortest"]
cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]
p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
for n, fn in seg:
    for i in range(n): p.stdin.write(fn(i).convert("RGB").tobytes())
p.stdin.close(); p.wait(); print("wrote", OUT)
