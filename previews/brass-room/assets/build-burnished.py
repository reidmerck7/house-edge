"""Render original Brass Room vector symbols as struck, patinated metal reliefs."""
from pathlib import Path
from io import BytesIO
import argparse, base64, json, subprocess
from xml.etree import ElementTree as ET
import numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss
from PIL import Image, ImageDraw

A=argparse.ArgumentParser()
A.add_argument('--source',type=Path,default=Path(__file__).with_name('source-vectors.json'))
A.add_argument('--out',type=Path,default=Path(__file__).parent)
A.add_argument('--size',type=int,default=192)
arg=A.parse_args()
OUT=arg.out; OUT.mkdir(parents=True,exist_ok=True)
N=arg.size*2
Y,X=np.mgrid[:N,:N]/N
SVGNS='http://www.w3.org/2000/svg'
ET.register_namespace('',SVGNS)

# IDs encode the actual metal families instead of tinting colored strokes from the old sprites.
MAT={
 'gold':(170,130,67), 'bronze':(130,89,52), 'red':(143,69,65),
 'berry':(148,89,97), 'green':(84,107,91), 'yellow':(174,129,64),
 'citrus':(191,149,83), 'blue':(119,144,154), 'teal':(85,126,123),
 'wine':(101,83,106), 'violet':(134,112,143), 'trim':(154,121,82),
 'lights':(174,145,114), 'dark':(64,43,38), 'plane':(142,114,73)
}
# Room reflections are kept warmer than metal diffuse; colored metal still catches pale highlights.
KEYS={
 'coin':('gold',.89), 'cherry':('red',1.0), 'lemon':('yellow',.90),
 'strawberry':('red',1.1), 'star':('gold',.86), 'moon':('blue',.96),
 'bomb':('wine',1.0), 'dynamite':('red',1.01), 'gear':('teal',.92),
 'wrench':('blue',.91), 'geode':('violet',1.02), 'piggy':('berry',1.05)
}

def neutral_class(value,kind):
    if not value.startswith('#'):return 'trim'
    s=value[1:]
    if len(s)==3:s=''.join(c+c for c in s)
    try:r,g,b=[int(s[i:i+2],16) for i in (0,2,4)]
    except ValueError:return 'trim'
    lum=.28*r+.6*g+.12*b
    if lum<102:return 'dark'
    if kind=='fill' and r>205 and g>175:return 'lights'
    return 'trim'

def raster(s):
    proc=subprocess.run(['inkscape','--pipe','--export-type=png','--export-filename=-',f'--export-width={N}'],
                        input=s.encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
    return np.asarray(Image.open(BytesIO(proc.stdout)).convert('RGBA'),dtype=np.float32)/255

def material_svg(svg,main):
    root=ET.fromstring(svg)
    for node in root.iter():
        local=node.tag.split('}')[-1]
        if local in ('path','circle','ellipse','polygon','line'):
            for attr in ('fill','stroke'):
                c=node.get(attr,'none')
                if c=='none':continue
                tag=c[5:-1] if c.startswith('url(#') else neutral_class(c,attr)
                base=np.array(MAT[tag],float)
                share=.30 if tag in ('trim','lights','dark','plane') else .89 if tag in ('gold','bronze') else .84
                rgb=np.round(share*base+(1-share)*np.array(MAT[main],float)).astype(int)
                node.set(attr,'#'+''.join(f'{n:02x}' for n in rgb))
    return ET.tostring(root,encoding='unicode')

def rendered(key,svg,seed):
    main, strength=KEYS[key]
    f=raster(svg)
    frag=raster(material_svg(svg,main))
    alpha=f[:,:,3]
    solid=alpha>.50
    if solid.sum()<100:raise ValueError(key+' mask is empty')
    primary=MAT[main]
    # A second pass composites real coating colors before raster filtering. Edges pick colors
    # from the surrounding enamel rather than blending arbitrary numeric material IDs.
    inst=np.where(solid[:,:,None],frag[:,:,:3]*255,primary).astype(np.float64)
    pat=np.random.default_rng(seed)
    dist=edt(solid)*96/N
    borderD=dist
    interior=np.clip((dist-.55)/22,0,1)
    # Outermost 2.2px form the steep bevel; remaining dome is lower curvature.
    wall=(1-np.exp(-np.maximum(dist-.18,0)/1.40))*.94
    dome=(1-np.exp(-dist/7.0))*.48 + (1-(X-.45)**2-(Y-.46)**2)*.23
    # The vector engraved outlines/veins provide detail from their luminance and height assignments.
    lum=(.22*f[:,:,0]+.64*f[:,:,1]+.14*f[:,:,2])*alpha
    detail=(lum-gauss(lum,2.6*N/96))
    m=(.24*frag[:,:,0]+.66*frag[:,:,1]+.10*frag[:,:,2])*alpha
    cavity=(m-gauss(m,1.7*N/96))
    insub=np.clip((dist-.65)/1.85,0,1)
    H=wall + np.where(solid,dome,0) + np.where(solid,(detail*.30+cavity*.66)*insub,0)
    # Carefully controlled manufacturing texture. Thin horizontal brush and broad oxidation strata.
    brush=gauss(pat.normal(0,1,(N,N)),(.36,8.0))
    gran=gauss(pat.normal(0,1,(N,N)),1.0)
    pits=gauss(pat.random((N,N))<.013,.75)
    coarse=gauss(pat.normal(0,1,(N,N)),(.02*N,.036*N))
    coarse=coarse/max(.001,coarse.std())
    H=gauss(H,.73)+np.where(solid,(brush*.043+gran*.026-pits*.043)*insub,0)
    D=96/N
    hy,hx=np.gradient(H,D,D)
    nx,ny,nz=-hx,-hy,np.ones_like(hx)
    norm=np.sqrt(nx*nx+ny*ny+nz*nz);nx/=norm;ny/=norm;nz/=norm
    def reflect(v):
        l=np.array(v);l/=np.linalg.norm(l)
        dot=np.maximum(0,nx*l[0]+ny*l[1]+nz*l[2])
        h=l+np.array([0,0,1.]);h/=np.linalg.norm(h)
        half=np.maximum(0,nx*h[0]+ny*h[1]+nz*h[2])
        return dot,half
    diffuse,hot=reflect([-.58,-.58,.56]); dim,low=reflect([.43,.46,.77]); fill,side=reflect([-.72,.24,.53])
    band=np.exp(-((Y+.58*X-(.54+seed%4*.07))/.163)**2)
    returnglow=np.exp(-((Y-.27*X-.53)/.25)**2)
    reflection=Y+.43*X+.24*nx+.17*ny
    sheetlight=np.exp(-((reflection-.57)/.145)**2)
    edgeglint=np.exp(-((reflection-.675)/.039)**2)
    # A broad warm reflection plus a sharp shoulder, falling into the dark brass cabinet.
    room=(.51 + .29*diffuse + .055*fill + .099*dim + .16*band + .10*sheetlight)
    oxide=np.clip(.08*(coarse-.24)+.13*np.maximum(.43-interior,0),-.04,.20)
    inst=inst*(room*(1-.57*oxide)+brush*.075+gran*.042)[:,:,None]
    scruff=np.clip((coarse+1.32)/2.70,.15,.95)
    spec=((hot**12)*.21+(hot**45)*.26+(low**22)*.11+(side**20)*.075)*(.78+.20*scruff)
    # Rolled emboss lip. Bright on upper-left, shadowed below-right.
    lip=np.exp(-((borderD-.88)/.54)**2)*np.maximum(0,(-nx-.7*ny)*.72+.06)
    edgeShade=.72+.28*np.minimum(dist/.70,1)
    inst*=edgeShade[:,:,None]
    spec*=.74+.53*sheetlight
    inst+=spec[:,:,None]*np.array([247,218,170])[None,None,:]
    inst+=((.076*sheetlight+.055*edgeglint+.022*returnglow)*nz+.27*lip)[:,:,None]*np.array([252,223,180])[None,None,:]
    inst=inst*strength
    # Photographic noise and patina, not a flat cream border.
    inst=np.clip(inst + (gran*6-pits*13)[:,:,None],0,255).astype(np.uint8)
    rgba=np.dstack([inst,np.rint(255*alpha).astype(np.uint8)])
    im=Image.fromarray(rgba,'RGBA').resize((arg.size,arg.size),Image.Resampling.LANCZOS)
    return im

src=json.loads(arg.source.read_text())
tiles={}
for i,k in enumerate(KEYS):
    art=rendered(k,src[k],20261+i*37)
    buf=BytesIO()
    art.save(buf,format='WEBP',quality=87,method=6,alpha_quality=100,exact=True)
    raw=buf.getvalue()
    (OUT/f'{k}.webp').write_bytes(raw)
    tiles[k]='data:image/webp;base64,'+base64.b64encode(raw).decode()
(OUT/'sprites.json').write_text(json.dumps(tiles,separators=(',',':'))+'\n')
(OUT/'manifest.json').write_text(json.dumps({'size':[arg.size,arg.size],'mime':'image/webp','images':{k:f'{k}.webp' for k in tiles}},indent=2)+'\n')

# Proof: same sheet in near-render size and actual 40px inspection size; preview background is not baked in.
sheet=Image.new('RGB',(894,454),'#100c10')
draw=ImageDraw.Draw(sheet)
for i,k in enumerate(KEYS):
    art=Image.open(OUT/f'{k}.webp').convert('RGBA')
    x,y=14+i%6*146, 12+i//6*222
    draw.rounded_rectangle((x+5,y+5,x+128,y+129),radius=8,fill='#2c222c',outline='#584838',width=1)
    for off in range(110):
        g=max(0,18-int(off*.07))
        draw.line((x+13,y+12+off,x+120,y+12+off),fill=(25+g,19+g,26+g))
    big=art.resize((118,118),Image.Resampling.LANCZOS)
    sheet.paste(big,(x+7,y+8),big)
    draw.rounded_rectangle((x+45,y+145,x+89,y+189),radius=4,fill='#302632',outline='#7b6348')
    little=art.resize((40,40),Image.Resampling.LANCZOS)
    sheet.paste(little,(x+47,y+147),little)
    draw.text((x+18,y+197),k,fill='#d9c8ac')
sheet.save(OUT/'preview.png')
print('Rendered '+str(len(tiles))+' × '+str(arg.size)+' px. WebP total: '+str(sum((OUT/f'{k}.webp').stat().st_size for k in tiles))+' bytes')
