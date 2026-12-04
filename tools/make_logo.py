import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import os
G="/usr/share/fonts/truetype/sand-box/google/"
FR=G+"Fraunces/Fraunces-VariableFont_SOFT,WONK,opsz,wght.ttf"
FRI=G+"Fraunces/Fraunces-Italic-VariableFont_SOFT,WONK,opsz,wght.ttf"
MR=G+"Manrope/Manrope-VariableFont_wght.ttf"
OUT="/workspace/cocoa-studio-by-esha/brand/logo"

def text_path(fontfile, text, size, x, y, var, tracking=0.0, features=None):
    """returns (svg path d, advance width, bounds) ; baseline at y"""
    blob=hb.Blob.from_file_path(fontfile); face=hb.Face(blob); font=hb.Font(face)
    font.set_variations(var); upem=face.upem; s=size/upem
    buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(font,buf,features or {"kern":True,"liga":True})
    pen=SVGPathPen(None); bp=BoundsPen(None)
    cx=0
    for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
        t=(s,0,0,-s,x+cx+pos.x_offset*s,y-pos.y_offset*s)
        font.draw_glyph_with_pen(info.codepoint,TransformPen(pen,t))
        font.draw_glyph_with_pen(info.codepoint,TransformPen(bp,t))
        cx+=pos.x_advance*s+tracking*size
    cx-=tracking*size
    return pen.getCommands(), cx, bp.bounds

def measure(fontfile,text,size,var,tracking=0.0):
    return text_path(fontfile,text,size,0,0,var,tracking)[1]

DISP={"wght":360,"opsz":144,"SOFT":100,"WONK":0}
DISPI={"wght":340,"opsz":144,"SOFT":100,"WONK":1}
SANS={"wght":600}

def wordmark(ink, gold, bg=None):
    W,H=1200,420
    size=150
    w1=measure(FR,"Cocoa ",size,DISP); w2=measure(FRI,"Studio",size,DISPI)
    x0=(W-(w1+w2))/2; base=215
    d1,_,_=text_path(FR,"Cocoa ",size,x0,base,DISP)
    d2,_,_=text_path(FRI,"Studio",size,x0+w1,base,DISPI)
    bsize=30; tr=0.42
    wb=measure(MR,"BY ESHA",bsize,SANS,tr)
    bx=(W-wb)/2; by=318
    d3,_,_=text_path(MR,"BY ESHA",bsize,bx,by,SANS,tr)
    gap=28; rl=150; ry=by-11
    parts=[]
    if bg: parts.append(f'<rect width="{W}" height="{H}" fill="{bg}"/>')
    parts.append(f'<path d="{d1}" fill="{ink}"/>')
    parts.append(f'<path d="{d2}" fill="{ink}"/>')
    parts.append(f'<path d="{d3}" fill="{gold}"/>')
    parts.append(f'<rect x="{bx-gap-rl:.1f}" y="{ry:.1f}" width="{rl}" height="2" fill="{gold}"/>')
    parts.append(f'<rect x="{bx+wb+gap:.1f}" y="{ry:.1f}" width="{rl}" height="2" fill="{gold}"/>')
    # tiny diamonds at rule ends
    for cx in (bx-gap-rl-8, bx+wb+gap+rl+8):
        parts.append(f'<path d="M{cx:.1f} {ry-5:.1f} L{cx+6:.1f} {ry+1:.1f} L{cx:.1f} {ry+7:.1f} L{cx-6:.1f} {ry+1:.1f}Z" fill="{gold}"/>')
    return W,H,parts

def arch(x,y,w,h):
    r=w/2
    return f"M{x} {y+h} L{x} {y+r} A{r} {r} 0 0 1 {x+w} {y+r} L{x+w} {y+h} Z"

def monogram(fill, ink, gold, bg=None, outline=False):
    W,H=512,512
    aw,ah=320,420; ax=(W-aw)/2; ay=(H-ah)/2
    parts=[]
    if bg: parts.append(f'<rect width="{W}" height="{H}" fill="{bg}"/>')
    if outline:
        parts.append(f'<path d="{arch(ax,ay,aw,ah)}" fill="none" stroke="{gold}" stroke-width="6"/>')
    else:
        parts.append(f'<path d="{arch(ax,ay,aw,ah)}" fill="{fill}"/>')
    i=18
    parts.append(f'<path d="{arch(ax+i,ay+i,aw-2*i,ah-2*i)}" fill="none" stroke="{gold}" stroke-width="2.5"/>')
    size=215
    wC=measure(FRI,"C",size,DISPI); wS=measure(FRI,"S",size,DISPI)
    ov=0.30*size*0.5
    tot=wC+wS-ov
    x0=(W-tot)/2-4; base=ay+ah*0.67
    dC,_,_=text_path(FRI,"C",size,x0,base,DISPI)
    dS,_,_=text_path(FRI,"S",size,x0+wC-ov,base+22,DISPI)
    parts.append(f'<path d="{dC}" fill="{ink}"/>')
    parts.append(f'<path d="{dS}" fill="{gold}"/>')
    # drip / drop under letters
    cx=W/2; dy=ay+ah-62
    parts.append(f'<path d="M{cx} {dy-22} C{cx+4} {dy-10} {cx+11} {dy-3} {cx+11} {dy+5} A11 11 0 0 1 {cx-11} {dy+5} C{cx-11} {dy-3} {cx-4} {dy-10} {cx} {dy-22}Z" fill="{gold}"/>')
    return W,H,parts

def lockup(ink,gold,fill,bg=None):
    # horizontal: monogram + wordmark
    W,H=1360,380
    parts=[]
    if bg: parts.append(f'<rect width="{W}" height="{H}" fill="{bg}"/>')
    mw,mh,mp=monogram(fill,"#F4EBDD" if fill!="none" else ink,gold,outline=(fill=="none"))
    sc=0.78
    parts.append(f'<g transform="translate(-20 -10) scale({sc})">'+"".join(mp)+'</g>')
    ww,wh,wp=wordmark(ink,gold)
    parts.append(f'<g transform="translate(240 -32)">'+"".join(wp)+'</g>')
    return W,H,parts

def save(name,W,H,parts,title):
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{title}"><title>{title}</title>'+"".join(parts)+'</svg>'
    open(f"{OUT}/{name}.svg","w").write(svg)

NOIR="#1B110C"; CREAM="#F4EBDD"; GOLD="#C9A45C"; GOLD_D="#A9823E"
save("cocoa-studio-wordmark-light",*wordmark(NOIR,GOLD_D),"Cocoa Studio by Esha")
save("cocoa-studio-wordmark-dark",*wordmark(CREAM,GOLD),"Cocoa Studio by Esha")
save("cocoa-studio-monogram-light",*monogram(NOIR,CREAM,GOLD),"Cocoa Studio monogram")
save("cocoa-studio-monogram-dark",*monogram("none",CREAM,GOLD,outline=True),"Cocoa Studio monogram")
save("cocoa-studio-lockup-light",*lockup(NOIR,GOLD_D,NOIR),"Cocoa Studio by Esha")
save("cocoa-studio-lockup-dark",*lockup(CREAM,GOLD,"none"),"Cocoa Studio by Esha")
# favicon / app icon: solid tile
save("favicon",*monogram(NOIR,CREAM,GOLD,bg=None),"Cocoa Studio")
save("app-icon",*monogram("#2A1A12",CREAM,GOLD,bg=NOIR),"Cocoa Studio")
print("ok")
