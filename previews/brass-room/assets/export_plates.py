"""Export straight-alpha fixed-camera plates after rendering author_depth.py."""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image, ImageDraw

root=Path(__file__).resolve().parent
manifest=json.loads((root/'cabinet.json').read_text())
W,H=manifest['width'],manifest['height']
base=Image.open(root/'cabinet-base.png').convert('RGBA')
assert base.size==(W,H), 'Render and manifest dimensions disagree'
cabinet=np.asarray(base,dtype=np.float32)[:,:,3]/255
surface=np.clip((cabinet-.63)/.37,0,1)
x=(np.arange(W,dtype=np.float32)+.5)[None,:]
y=(np.arange(H,dtype=np.float32)+.5)[:,None]
light=np.zeros((H,W),dtype=np.float32)
for i,(u,v,rx,ry,main) in enumerate(manifest['bulbs']):
    X=(x-u*W)/max(rx*W,1); Y=(y-v*H)/max(ry*H,1)
    d=X*X+Y*Y
    # Thin warm physical reflection around the real, fixed-center lamps.
    core=np.exp(-.5*d/.48)*(.73 if main else .47)
    veil=np.exp(-.5*d/3.7)*(.31 if main else .18)
    halo=np.exp(-.5*((X/6)**2+(Y/3.8)**2))*(.10 if main else .08)
    light=1-(1-light)*(1-np.clip((core+veil+halo)*(.87+.12*math.sin(i*3.71)),0,.985))
light*=surface

def rgba(a,p):
    aa=np.clip(a*255+.5,0,255).astype(np.uint8)
    p=np.clip(p,0,1)
    return Image.fromarray(np.stack((np.zeros_like(aa)+255,np.clip(126+109*p,0,255).astype(np.uint8),
            np.clip(44+152*p,0,255).astype(np.uint8),aa),axis=2),'RGBA')

# Retain a compact physical lamp pass, with tinted spill for sparse optical inserts.
pracs=rgba(light*.73,.4+light*.58)
for key,rgb in [('rose',(255,81,174)),('ice',(87,211,255))]:
    halo=np.zeros((H,W),dtype=np.float32)
    for u,v,kind in manifest.get('accentRails',[]):
        if kind!=key:continue
        dist=(x-u*W)**2+(y-v*H)**2
        halo=np.maximum(halo,.31*np.exp(-dist/195)+.15*np.exp(-dist/690))
    alpha=np.clip(halo*surface*255+.5,0,255).astype(np.uint8)
    layer=Image.new('RGBA',(W,H),(*rgb,0));layer.putalpha(Image.fromarray(alpha))
    pracs=Image.alpha_composite(pracs,layer)
    # Rasterize the precise acrylic core independently of the baked dark seat.
    # 3x coverage keeps the narrow strokes smooth without blurring them.
    for pixelWidth, coreColor, opacity in [(4,rgb,208),(2,(255,179,225) if key=='rose' else (178,249,255),236)]:
        mask=Image.new('L',(W*3,H*3));draw=ImageDraw.Draw(mask)
        for rail in manifest.get('accentLines',[]):
            if rail['hue']!=key:continue
            path=[(u*W*3,v*H*3) for u,v in rail['uv']]
            px=pixelWidth if key=='rose' else pixelWidth*.82
            draw.line(path,fill=opacity,width=round(px*3),joint='curve')
        mm=mask.resize((W,H),Image.Resampling.LANCZOS)
        mm=Image.fromarray((np.asarray(mm,dtype=np.float32)*surface).astype(np.uint8))
        overlay=Image.new('RGBA',(W,H),(*coreColor,0));overlay.putalpha(mm)
        pracs=Image.alpha_composite(pracs,overlay)
quad=np.array(manifest['openingQuad'])*[W,H]
ds=[]
for A,B in zip(quad,np.roll(quad,-1,axis=0)):
    dx,dy=B-A
    ds.append((dx*(y-A[1])-dy*(x-A[0]))/math.hypot(dx,dy))
distance=np.maximum.reduce(tuple(-d for d in ds))
outside=(distance>=.2)
# Golden falloff focused on left bevel as if a blast lights the deep well; center
# payoff still sits over untouched black glass/rendered game UI.
yMid=quad[:,1].mean()
xMid=quad[:,0].mean()
well=np.exp(-np.maximum(0,distance)/13.2)*(.115+.39*np.exp(-.5*((x-xMid)/184)**2))*(
     .45+.55*np.exp(-.5*((y-(yMid+90))/178)**2))
sideX,sideY=np.asarray(manifest['lightingAnchors']['sideBounce'])*[W,H]
side=.28*np.exp(-.5*(((x-sideX)/23)**2+((y-sideY)/125)**2))
toeX,toeY=np.asarray(manifest['lightingAnchors']['apronBounce'])*[W,H]
toe=.29*np.exp(-.5*(((x-toeX)/176)**2+((y-toeY)/31)**2))
strength=np.clip(well+side+toe,0,.67)*outside*surface
bounce=rgba(strength,.3+strength*.65)
spec=[
 ('cabinet-base.webp',base,88),
 ('cabinet-practicals.webp',pracs,83),
 ('cabinet-bounce.webp',bounce,80)
]
for name,im,q in spec:
    im.save(root/name,format='WEBP',quality=q,method=6,alpha_quality=87,exact=False)
def size():
    return sum((root/n).stat().st_size for n,_,_ in spec)
for q in (84,81,76,71,65):
    if size()<=430*1024:break
    base.save(root/spec[0][0],format='WEBP',quality=q,method=6,alpha_quality=85,exact=False)
for name,_,_ in spec:
    im=Image.open(root/name).convert('RGBA')
    print(name,im.size,(root/name).stat().st_size)
print('Total runtime bytes:',size())
