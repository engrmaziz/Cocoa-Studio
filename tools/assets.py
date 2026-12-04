import json, os, cairosvg
from PIL import Image, ImageFilter
R="/workspace/cocoa-studio-by-esha"; PUB=R+"/web/public"
slugs=[l.split("slug: '")[1].split("'")[0] for l in open(R+"/web/src/data.js") if "slug: '" in l]
os.makedirs(R+"/brand/product-renders",exist_ok=True)
for i,s in enumerate(slugs):
    n=f"{i+1:02d}"
    Image.open(f"/tmp/prodfinal/{n}.png").convert("RGB").save(f"{PUB}/products/{s}.webp",quality=86,method=6)
    Image.open(f"/tmp/prodfinal/{n}.png").convert("RGB").save(f"{R}/brand/product-renders/{n}-{s}.jpg",quality=90)
    Image.open(f"/tmp/prodfinal/{n}-cutout.png").save(f"{R}/brand/product-renders/{n}-{s}-cutout.png",optimize=True)
Image.open("/tmp/hero-poster.jpg").save(PUB+"/hero-poster.jpg",quality=84,optimize=True,progressive=True)
Image.open("/tmp/gift-poster.jpg").save(PUB+"/gift-poster.jpg",quality=84,optimize=True,progressive=True)
# OG image: hero render darkened left + wordmark
og=Image.open("/tmp/og-base.jpg").convert("RGBA")
shade=Image.new("RGBA",og.size,(18,10,6,0)); px=shade.load()
for x in range(og.width):
    a=int(max(0,min(1,1.15-x/og.width*1.6))*200)
    for y in range(og.height): px[x,y]=(18,10,6,a)
og=Image.alpha_composite(og,shade)
cairosvg.svg2png(url=R+"/brand/logo/cocoa-studio-wordmark-dark.svg",write_to="/tmp/wm.png",output_width=760)
wm=Image.open("/tmp/wm.png"); og.alpha_composite(wm,(-40,int(og.height/2-wm.height/2)))
og.convert("RGB").save(PUB+"/og-image.jpg",quality=88)
# favicons
cairosvg.svg2png(url=R+"/brand/logo/favicon.svg",write_to=PUB+"/favicon-32.png",output_width=32,output_height=32)
for size,name in [(180,"apple-touch-icon.png"),(192,"icon-192.png"),(512,"icon-512.png")]:
    cairosvg.svg2png(url=R+"/brand/logo/app-icon.svg",write_to=PUB+"/"+name,output_width=size,output_height=size)
import shutil; shutil.copy(R+"/brand/logo/favicon.svg",PUB+"/favicon.svg")
json.dump({"name":"Cocoa Studio by Esha","short_name":"Cocoa Studio","start_url":"./","display":"standalone","background_color":"#120a06","theme_color":"#120a06",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]},open(PUB+"/site.webmanifest","w"),indent=2)
open(PUB+"/robots.txt","w").write("User-agent: *\nAllow: /\n")
print("ok", len(slugs))
