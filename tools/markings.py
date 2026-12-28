"""Whale shark markings in cylindrical body coordinates."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(73)
w,h=3072,1536
img=Image.new('L',(w,h))
d=ImageDraw.Draw(img)
for i in range(40):
    x=i*w/40
    if i%3==0:
        for j in range(0,h,8):
            xx=x+np.sin(j*.028)*5
            d.line((xx,j,xx,j+8),int(rng.uniform(27,51)),rng.integers(3,9).item())
    for j in range(27):
        xx=x+rng.uniform(19,55)
        yy=(j+rng.uniform(-.25,.25))*h/27
        r=rng.uniform(7,16)
        for offset in (-h,0,h):
            y=yy+offset
            d.ellipse((xx-r,y-r,xx+r,y+r),int(rng.uniform(150,255)))
for i in range(1400):
    x=rng.uniform(0,w);y=rng.uniform(0,h);r=rng.uniform(1,5)
    d.ellipse((x-r,y-r,x+r,y+r),int(rng.uniform(66,150)))
img.filter(ImageFilter.GaussianBlur(2.3)).resize((2048,1024)).convert('RGB').save('public/markings.webp',quality=95)
