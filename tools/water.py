"""Bake seamless surface slopes, refracted light and reef grain. Run from project root."""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
rng = np.random.default_rng(765)
n = 1024
def noise(s):
    a = gaussian_filter(rng.standard_normal((n,n)),s,mode='wrap')
    return a / a.std()
def save(name,*channels):
    Image.fromarray(np.uint8(np.clip(np.dstack(channels),0,1)*255)).save('public/'+name+'.webp',quality=96)
height = sum(noise(i)*i**1.1 for i in (3,6,12,24,42,80))
def slope(axis,field=height):
    return np.roll(field,1,axis)-np.roll(field,-1,axis)
grain = sum(noise(i) for i in (.45,1,2,4,8,16,32))
save("water",.5+slope(0)*.032,.5+slope(1)*.032,.5+grain*.07)
h = noise(12)*12+noise(26)*34+noise(50)*38+noise(6)*.9
y,x = np.mgrid[:n,:n]
x = (x+slope(1,h)*6)%n
y = (y+slope(0,h)*6)%n
c = np.zeros_like(x)
for i in (0,1):
    for j in (0,1):
        np.add.at(c, ((y.astype(int)+j)%n,(x.astype(int)+i)%n),abs(1-i-y%1)*abs(1-j-x%1))
caustic=gaussian_filter(c,1.3,mode='wrap')
save('light',caustic*.167, .5+noise(33)*.15, .5+noise(4)*.16)
