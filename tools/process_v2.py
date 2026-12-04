# Turn Blender renders into web assets: product webps, gift/story stills, scroll sequences + manifest, poster.
import os, re, json, glob, sys
from PIL import Image
R = "/workspace/cocoa-studio-by-esha/blender/renders"; P = "/workspace/cocoa-studio-by-esha/web/public"
src = open("/workspace/cocoa-studio-by-esha/web/src/data.js").read()
slugs = re.findall(r"slug: '([^']+)'", src)
os.makedirs(f"{P}/products", exist_ok=True); os.makedirs(f"{P}/media", exist_ok=True)
for i, s in enumerate(slugs):
    f = f"{R}/products/{i+1:02d}.jpg"
    if not os.path.exists(f): print("missing", f); continue
    im = Image.open(f).convert("RGB").resize((1000, 1075), Image.LANCZOS)
    im.save(f"{P}/products/{s}.webp", quality=84, method=5)
    im.resize((640, 688), Image.LANCZOS).save(f"{P}/products/{s}-640.webp", quality=80, method=5)
g = f"{R}/products/gift.jpg"
if os.path.exists(g): Image.open(g).convert("RGB").save(f"{P}/media/gift.webp", quality=84, method=5)
# sequences: (variant, clip, source dir, width)
# tall pour: the simulation domain top (nozzle) is visible in the portrait camera, so crop it out (keep 9:16)
srcd = f"{R}/pour_tall_r100_540"; dst = f"{R}/pour_tall_r100_540c"; os.makedirs(dst, exist_ok=True)
for f in sorted(glob.glob(f"{srcd}/f*.jpg")):
    o = f"{dst}/{os.path.basename(f)}"
    if os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f): continue
    im = Image.open(f); ch = round(im.height * 0.78); cw = round(ch * 9 / 16); x0 = (im.width - cw) // 2
    im.crop((x0, im.height - ch, x0 + cw, im.height)).resize((540, 960), Image.LANCZOS).save(o, quality=93)
sys.path.insert(0, "/workspace/cocoa-studio-by-esha/tools"); from grade_pour import grade
for d in ("pour3_wide_1280", "pour3_tall_720"):   # post grade: soften the pool's bright reflection
    os.makedirs(f"{R}/{d}g", exist_ok=True)
    for f in sorted(glob.glob(f"{R}/{d}/f*.jpg")):
        o = f"{R}/{d}g/{os.path.basename(f)}"
        if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(f): grade(Image.open(f)).save(o, quality=94)
CL = {"pour": ["pour3_wide_1280g", "pour3_tall_720g"], "snap": ["snap_wide_1280", "snap_tall_540"]}  # v3: procedural ribbon pour
man = {}
for variant, idx, width in (("wide", 0, 1280), ("wide-sm", 0, 854), ("tall", 1, 720)):
    clips = []
    for clip in ("pour", "snap"):
        fs = sorted(glob.glob(f"{R}/{CL[clip][idx]}/f*.jpg"))
        if not fs: continue
        out = f"{P}/seq/{variant}/{clip}"; os.makedirs(out, exist_ok=True)
        for k, f in enumerate(fs, 1):
            o = f"{out}/{k:03d}.webp"
            if os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f): continue
            im = Image.open(f).convert("RGB")
            if im.width != width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(o, quality=72 if variant != "wide" else 78, method=4)
        clips.append({"name": clip, "count": len(fs)})
    if clips: man[variant] = {"ext": "webp", "clips": clips}
os.makedirs(f"{P}/seq", exist_ok=True); json.dump(man, open(f"{P}/seq/manifest.json", "w"), indent=1)
print(json.dumps(man))
# hero poster = first frame of first wide clip; story still = a macro pour frame if present
if "wide" in man:
    c = man["wide"]["clips"][0]["name"]; Image.open(f"{P}/seq/wide/{c}/001.webp").convert("RGB").save(f"{P}/hero-poster.jpg", quality=86)
st = sorted(glob.glob(f"{R}/pour3_wide_1280g/f*.jpg")) or sorted(glob.glob(f"{R}/snap_wide_1280/f*.jpg"))
if st: Image.open(st[min(len(st) - 1, 80)]).convert("RGB").save(f"{P}/media/story.webp", quality=82, method=5)
