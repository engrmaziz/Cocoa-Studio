import re
R="/workspace/cocoa-studio-by-esha"
d=open(R+"/web/src/data.js").read()
slugs=re.findall(r"slug: '([^']+)'",d); names=re.findall(r"name: '([^']+)'",d)
pal=[("Cacao Noir","#120A06"),("Ganache","#3A2318"),("Cocoa","#6B3F2A"),("Caramel","#B8794A"),("Gilded Gold","#C9A45C"),("Champagne","#E2C38A"),("Cream","#F4EBDD"),("Pistachio","#A3B57F"),("Berry","#A8344A")]
sw="".join(f'<div class="sw"><i style="background:{h}"></i><b>{n}</b><span>{h}</span></div>' for n,h in pal)
prods="".join(f'<div class="p"><img src="../product-renders/{i+1:02d}-{s}.jpg"><span>{i+1:02d} · {n}</span></div>' for i,(s,n) in enumerate(zip(slugs,names)))
prods=prods.replace("</div>\n","</div>")
html=f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Fraunces;src:url(fraunces.woff2);font-weight:100 900}}
@font-face{{font-family:Fraunces;src:url(fraunces-italic.woff2);font-weight:100 900;font-style:italic}}
@font-face{{font-family:Manrope;src:url(manrope.woff2);font-weight:200 800}}
@page{{size:1600px 2263px;margin:0}}
*{{box-sizing:border-box;margin:0}}
body{{width:1600px;height:2263px;background:#120A06;color:#F4EBDD;font-family:Manrope;padding:80px 90px;display:flex;flex-direction:column;gap:46px;overflow:hidden}}
.k{{font:600 14px Manrope;letter-spacing:.34em;text-transform:uppercase;color:#C9A45C;margin-bottom:18px}}
.top{{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid rgba(201,164,92,.35);padding-bottom:30px}}
.top h1{{font:300 22px Manrope;letter-spacing:.34em;text-transform:uppercase;color:#C9A45C}}
.top small{{font:300 italic 26px Fraunces;color:#E2C38A}}
.logos{{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:20px;height:300px}}
.box{{border-radius:20px;display:flex;align-items:center;justify-content:center;padding:24px}}
.box img{{max-width:100%;max-height:100%}}
.dk{{background:#1B110C;outline:1px solid rgba(201,164,92,.25);outline-offset:-1px}}.lt{{background:#F4EBDD}}
.row2{{display:grid;grid-template-columns:1fr 1fr;gap:60px}}
.pal{{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}}
.sw i{{display:block;height:92px;border-radius:12px;outline:1px solid rgba(244,235,221,.15);outline-offset:-1px}}
.sw b{{display:block;font:400 20px Fraunces;margin-top:10px}}.sw span{{font:600 13px Manrope;letter-spacing:.14em;color:#d9cbb6}}
.type .a{{font:300 124px/1 Fraunces;font-variation-settings:'SOFT' 100,'opsz' 144;letter-spacing:-.03em}}
.type .a em{{color:#E2C38A}}
.type p{{color:#d9cbb6;font-size:16px;line-height:1.7;margin-top:14px}}
.type .b{{font:600 18px Manrope;letter-spacing:.3em;text-transform:uppercase;color:#C9A45C;margin-top:26px}}
.voice{{display:grid;grid-template-columns:1.2fr 1fr;gap:60px;align-items:start}}
.tag{{font:300 italic 54px/1.15 Fraunces;color:#F4EBDD}}
.voice ul{{list-style:none;padding:0;color:#d9cbb6;font-size:16px;line-height:1.9}}
.voice li::before{{content:'✦ ';color:#C9A45C}}
.prods{{display:grid;grid-template-columns:repeat(8,1fr);gap:14px 12px}}
.p img{{width:100%;aspect-ratio:1/1.075;object-fit:cover;border-radius:14px;display:block}}
.p span{{display:block;font:400 12.5px/1.3 Fraunces;margin-top:8px;color:#d9cbb6}}
.foot{{margin-top:auto;display:flex;justify-content:space-between;font-size:13px;color:rgba(244,235,221,.5);border-top:1px solid rgba(244,235,221,.1);padding-top:20px}}
</style></head><body>
<div class="top"><h1>Brand Kit · v1.0</h1><small>Chocolate, composed by hand.</small></div>
<div><div class="k">Logo</div><div class="logos">
<div class="box dk"><img src="cocoa-studio-wordmark-dark.svg"></div>
<div class="box lt"><img src="cocoa-studio-wordmark-light.svg"></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px"><div class="box dk"><img src="cocoa-studio-monogram-dark.svg"></div><div class="box lt"><img src="cocoa-studio-monogram-light.svg"></div></div>
</div></div>
<div class="row2">
<div><div class="k">Colour</div><div class="pal">{sw}</div></div>
<div class="type"><div class="k">Typography</div><div class="a">Aa <em>Aa</em></div>
<p><b>Fraunces</b> — display, light weight with a soft italic accent.<br><b>Manrope</b> — interface and body text. Both free on Google Fonts.</p><div class="b">Manrope · Labels in tracked caps</div></div>
</div>
<div class="voice"><div><div class="k">Voice</div><div class="tag">Warm, confident, quietly luxurious. Made to break <em style="color:#E2C38A">beautifully.</em></div></div>
<ul><li>Short sentences, sensory verbs: temper, pour, snap, melt</li><li>One italic accent word per headline</li><li>Gifting-first: Eid, weddings, birthdays</li><li>No superlatives, no invented claims</li></ul></div>
<div><div class="k">The launch collection · fifteen pieces</div><div class="prods">{prods}</div></div>
<div class="foot"><span>Cocoa Studio by Esha · Brand kit sheet</span><span>Prices and product copy are placeholders pending approval</span></div>
</body></html>'''
open(R+"/brand/sheet/brand-kit-sheet.html","w").write(html)
