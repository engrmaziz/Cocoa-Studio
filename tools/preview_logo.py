import cairosvg, glob, os
from PIL import Image
OUT="/workspace/cocoa-studio-by-esha/brand/logo"
os.makedirs(OUT+"/png",exist_ok=True)
for f in glob.glob(OUT+"/*.svg"):
    n=os.path.basename(f)[:-4]
    w = 2400 if ("wordmark" in n or "lockup" in n) else 1024
    cairosvg.svg2png(url=f, write_to=f"{OUT}/png/{n}.png", output_width=w)
# contact sheet
tiles=[]
for n,bg in [("cocoa-studio-wordmark-light","#F4EBDD"),("cocoa-studio-wordmark-dark","#1B110C"),("cocoa-studio-lockup-light","#F4EBDD"),("cocoa-studio-lockup-dark","#1B110C"),("cocoa-studio-monogram-light","#F4EBDD"),("cocoa-studio-monogram-dark","#1B110C")]:
    im=Image.open(f"{OUT}/png/{n}.png").convert("RGBA"); im.thumbnail((900,400))
    t=Image.new("RGBA",(920,420),bg); t.alpha_composite(im,((920-im.width)//2,(420-im.height)//2)); tiles.append(t)
S=Image.new("RGBA",(1840,1260))
for i,t in enumerate(tiles): S.paste(t,((i%2)*920,(i//2)*420))
S.convert("RGB").save("/tmp/logo_sheet.png")
