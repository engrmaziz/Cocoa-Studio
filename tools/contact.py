import sys,glob
from PIL import Image
files=sorted(f for f in glob.glob(sys.argv[1]+"/*.png") if "cutout" not in f)
w,h=Image.open(files[0]).size; cols=5; rows=(len(files)+cols-1)//cols
S=Image.new("RGB",(w*cols,h*rows))
for i,f in enumerate(files): S.paste(Image.open(f).convert("RGB"),((i%cols)*w,(i//cols)*h))
S.thumbnail((2000,2000)); S.save(sys.argv[2])
