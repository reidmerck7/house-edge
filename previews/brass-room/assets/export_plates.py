"""Export aligned RGBA browser plates from the locked Blender camera.
Run after: blender -b -t 7 -P author_cabinet.py
All glows are surface washes on tangible frame geometry, not lighting on reel art.
"""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent
manifest = json.loads((root/'cabinet.json').read_text())
width,height=manifest['width'],manifest['height']
base = Image.open(root/'cabinet-base.png').convert('RGBA')
if base.size != (width,height):
    raise SystemExit('Blender output differs from the locked camera manifest.')
cabinet=np.asarray(base,dtype=np.float32)[:,:,3]/255
wx,wy=manifest['ortho']
X = (np.arange(width,dtype=np.float32)+.5)/width*wx-wx/2
Y = wy/2-(np.arange(height,dtype=np.float32)+.5)/height*wy
Y,X=Y[:,None],X[None,:]
zeros=np.zeros((height,width),dtype=np.float32)
light=zeros.copy()
for i,(x,y,r,main) in enumerate(manifest['bulbs']):
    sx=(X-x);sy=(Y-y)
    d=(sx*sx+sy*sy)/(r*r)
    # Bright glass core, tight hot veil and an outer reflected halo.
    core=np.exp(-.5*d/.52) * (.70 if main else .46)
    veil=np.exp(-.5*d/3.9) * (.31 if main else .19)
    halo=np.exp(-.5*((sx/(r*5.5))**2+(sy/(r*3.7))**2))*(.11 if main else .052)
    fluct=.86+.12*math.sin(i*3.71)
    light=1-(1-light)*(1-np.clip((core+veil+halo)*fluct,0,.98))
wash=.10*np.exp(-.5*((Y-2.775)/.169)**2)*np.exp(-.5*(X/4.5)**8)
light=1-(1-light)*(1-wash)
light*=cabinet

def plate(alpha, warmth):
    a=np.clip(alpha*255+.5,0,255).astype(np.uint8)
    weight=np.clip(warmth,0,1)
    r=np.zeros_like(a)+255
    g=np.clip(120+111*weight,0,255).astype(np.uint8)
    b=np.clip(35+149*weight,0,255).astype(np.uint8)
    # Transparent pixel RGB is irrelevant in straight-alpha blending.
    return Image.fromarray(np.stack((r,g,b,a),axis=2),'RGBA')

practical=plate(light,.39+light*.57)
# This plate paints only the physical material near the opening; UI reels and
# letterforms remain independent. Light from the payout slot bounces up/out.
left,right,top,bottom=-5.25,5.25,2.45,-3.85
dx=np.maximum(np.maximum(left-X,X-right),0)
dy=np.maximum(np.maximum(bottom-Y,Y-top),0)
d=np.sqrt(dx*dx+dy*dy)
outside=(dx>0)|(dy>0)
wash=np.exp(-1.85*d)*(.21+.36*np.exp(-.5*((X-.56)/2.13)**2))*(.37+.63*np.exp(-.5*((Y+3.85)/3.3)**2))
toe=.22*np.exp(-.5*((Y+4.15)/.31)**2)*np.exp(-.5*((X-.56)/2.73)**2)
flank=.14*np.exp(-.5*((np.abs(X)-5.5)/.19)**2)*np.exp(-.5*((Y+2.13)/1.76)**2)
bounce_strength=np.clip((wash+toe+flank)*outside,0,.70)*cabinet
bounce=plate(bounce_strength,.28+bounce_strength*.73)
spec=[
 ('cabinet-base.webp',base,87),
 ('cabinet-practicals.webp',practical,83),
 ('cabinet-bounce.webp',bounce,80),
]
for file,pixels,q in spec:
    pixels.save(root/file,format='WEBP',quality=q,method=6,alpha_quality=87,exact=False)
runtime_size=sum((root/spec[0]).stat().st_size for spec in spec)
if runtime_size>430*1024:
    for q in [84,80,77,73,70,65]:
        base.save(root/'cabinet-base.webp',format='WEBP',quality=q,method=6,alpha_quality=87,exact=False)
        runtime_size=sum((root/spec[0]).stat().st_size for spec in spec)
        if runtime_size<=430*1024:break
for file,_,_ in spec:
    a=Image.open(root/file).convert('RGBA')
    print(file,a.size,(root/file).stat().st_size)
print('Total runtime bytes:',runtime_size)
