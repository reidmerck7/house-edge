import bpy
import json
import math
import os
import random
import sys
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

# House Edge cabinet. World units correspond to a fixed 15.40 × 9.90 orthographic
# target at z=0; top-left image coordinates are provided in cabinet.json.
OUT = os.path.dirname(os.path.realpath(__file__))
PREVIEW = '--preview' in sys.argv
rng = random.Random(93)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 22 if PREVIEW else 80
scene.cycles.use_denoising = False
scene.cycles.adaptive_threshold = .02
scene.cycles.max_bounces = 7
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.render.resolution_x = 1680
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 63 if PREVIEW else 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '8'
scene.render.film_transparent = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 7
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -.29
scene.world.use_nodes = True
wbg = scene.world.node_tree.nodes.get('Background')
wbg.inputs['Color'].default_value = (.17,.108,.21,1)
wbg.inputs['Strength'].default_value = .32

def col(rc):
    s = rc
    if isinstance(s, str):
        s=s.strip('#')
        rgb=[int(s[i:i+2],16)/255 for i in range(0,6,2)]
        s=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)
    return (*s,1)

def surf(name, low, high, met=0, rough=.3, coat=.25, detail=0, scale=13):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; n=nt.nodes; L=nt.links; p=n.get('Principled BSDF')
    p.inputs['Metallic'].default_value=met
    p.inputs['Roughness'].default_value=rough
    p.inputs['Coat Weight'].default_value=coat
    p.inputs['Coat Roughness'].default_value=.26
    p.inputs['Base Color'].default_value=col(high)
    coords=n.new('ShaderNodeTexCoord')
    noise=n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=scale; noise.inputs['Detail'].default_value=4.2
    noise.inputs['Roughness'].default_value=.68
    L.new(coords.outputs['Object'],noise.inputs['Vector'])
    grad=n.new('ShaderNodeValToRGB')
    grad.color_ramp.elements[0].position=.16;grad.color_ramp.elements[0].color=col(low)
    grad.color_ramp.elements[1].position=.84;grad.color_ramp.elements[1].color=col(high)
    L.new(noise.outputs['Fac'],grad.inputs['Fac']); L.new(grad.outputs['Color'],p.inputs['Base Color'])
    rough_map=n.new('ShaderNodeMapRange')
    rough_map.inputs['To Min'].default_value=max(.13,rough-.095)
    rough_map.inputs['To Max'].default_value=min(1,rough+.11)
    L.new(noise.outputs['Fac'],rough_map.inputs['Value']); L.new(rough_map.outputs['Result'],p.inputs['Roughness'])
    if detail:
        grain=n.new('ShaderNodeTexNoise'); grain.inputs['Scale'].default_value=126;grain.inputs['Detail'].default_value=2
        stretch=n.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY'
        stretch.inputs[1].default_value=(1.9,.14,1.8) if met else (1,1,1)
        L.new(coords.outputs['Object'],stretch.inputs[0]);L.new(stretch.outputs['Vector'],grain.inputs['Vector'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=detail;bump.inputs['Distance'].default_value=.042
        L.new(grain.outputs['Fac'],bump.inputs['Height']);L.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m

def lightmat(name,color,power):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=col(color)
    p.inputs['Roughness'].default_value=.18
    p.inputs['Coat Weight'].default_value=.45
    p.inputs['Emission Color'].default_value=col(color)
    p.inputs['Emission Strength'].default_value=power
    return m

LAC=surf('Piano lacquer • aubergine', '090810','211030', .24,.33,.56,.08,3.0)
LAC_IN=surf('Raised lacquer panels • mulberry','130921','312044', .27,.32,.45,.07,6)
BLACK=surf('Obsidian enamel','060710','111222',.18,.37,.39,.05,9)
BRONZE=surf('Rubbed patina • dark bronze','231623','56354a',.82,.46,.24,.16,7)
BRASS=surf('Brushed brass • antique honey','3a293a','a67c6d',.78,.36,.23,.18,8)
POLISH=surf('Polished chamfer • pale brass','785044','dfb471',.72,.27,.31,.11,11)
GILT=surf('Hand-cut chased detail • old gold','65466c','c38db5',.64,.32,.22,.13,8)
PEARL=surf('Ivory enamel highlights','765370','f3d8c2',.53,.29,.32,.11,10)
SCREW=surf('Oiled fastener bronze','3b291d','927453',.72,.45,.12,.09)
WELL=surf('Smoked reel glass • lightless aubergine','07040a','140a1c',.29,.23,.44,.022,3)
WELL.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.19
WALL=surf('Deep cabinet • black cherry lacquer','0a0913','221530',.14,.36,.35,.06,5.1)
WOOD=surf('Black cherry veneer • oiled depth panels','101021','33214b',.04,.42,.36,.09,6)
wood=WOOD.node_tree; vec=next(n for n in wood.nodes if n.bl_idname=='ShaderNodeTexCoord'); woodgrain=next(n for n in wood.nodes if n.bl_idname=='ShaderNodeTexNoise'); cut=wood.nodes.new('ShaderNodeVectorMath'); cut.operation='MULTIPLY'; cut.inputs[1].default_value=(2,.12,3.8); wood.links.new(vec.outputs['Object'],cut.inputs[0]); wood.links.new(cut.outputs['Vector'],woodgrain.inputs['Vector'])
MAREL=surf('Title panel • matte smoked violet','040616','140b24',.18,.42,.32,.024,3)
BULB=lightmat('Warm ivory pilot • arcade crown','ffcf9a', 1.25)
BULB_DIM=lightmat('Peripheral magenta status point','e47cb2', .45)
PINK=lightmat('Rose neon • inner acrylic channel','ff4caa', 1.28)
CYAN=lightmat('Blue-green status glass','50e6ff', .9)
DARKCHROME=surf('Gunmetal blue • sharp machined edges','130f1f','6e6378',.72,.27,.19,.055,11)

def assign(o,m):
    o.data.materials.append(m); return o

def mesh(name,vs,fs,m):
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return assign(o,m)

def bevel(o, amount, segments=3):
    if amount:
        b=o.modifiers.new('CNC rounded brass tooling','BEVEL');b.width=amount;b.segments=segments;b.limit_method='ANGLE';b.harden_normals=True
        w=o.modifiers.new('Weighted flat normals','WEIGHTED_NORMAL');w.keep_sharp=True
    return o

def slab(name, pts, z0,z1, mat, edge=.05):
    N=len(pts); v=[(x,y,z) for z in (z0,z1) for x,y in pts]
    fs=[tuple(reversed(range(N))),tuple(range(N,N*2))]
    fs +=[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    return bevel(mesh(name,v,fs,mat),edge)

def roundbox(x0,y0,x1,y1,R=.13,res=8):
    R=min(R,(x1-x0)/2,(y1-y0)/2)
    corners=[(x1-R,y1-R,0),(x0+R,y1-R,90),(x0+R,y0+R,180),(x1-R,y0+R,270)]
    return [(x+R*math.cos(math.radians(a+i*90/res)),y+R*math.sin(math.radians(a+i*90/res))) for x,y,a in corners for i in range(res+1)]

def rslab(name, bounds, z0,z1, m, R=.1, edge=.04):
    return slab(name,roundbox(*bounds,R),z0,z1,m,edge)

def bezel(name,layers):
    # layers are (left,bottom,right,top,radius,z,material for following section)
    loops=[roundbox(*l[:4],l[4]) for l in layers]
    for j,(a,b) in enumerate(zip(loops,loops[1:])):
        N=len(a);v=[(x,y,layers[j][5]) for x,y in a]+[(x,y,layers[j+1][5]) for x,y in b]
        fs=[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
        mesh(name+' • '+str(j+1),v,fs,layers[j][6])

def curve(name, points, radius, mat, cyclic=False):
    cr=bpy.data.curves.new(name,'CURVE');cr.dimensions='3D';cr.resolution_u=1;cr.bevel_depth=radius;cr.bevel_resolution=2
    s=cr.splines.new('POLY');s.points.add(len(points)-1)
    for fp,pos in zip(s.points,points):fp.co=(*pos,1)
    s.use_cyclic_u=cyclic
    o=bpy.data.objects.new(name,cr);bpy.context.collection.objects.link(o);return assign(o,mat)

def path(name,p,z,rad,mat,cyclic=False):
    return curve(name,[(x,y,z) for x,y in p],rad,mat,cyclic)

def loop(name,b,z,rad,m,R=.13):
    return path(name,roundbox(*b,R),z,rad,m,True)

def cyl(name, x,y,z,R,D,mat, edge=.02, vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=R,depth=D,location=(x,y,z))
    o=bpy.context.object;o.name=name;assign(o,mat)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return bevel(o,edge)

def spher(name,x,y,z,R,material,squash=.64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=R,location=(x,y,z))
    o=bpy.context.object;o.name=name;assign(o,material);o.scale.z=squash
    for p in o.data.polygons:p.use_smooth=True
    return o

def diamond(cx,cy,w,h):
    return [(cx-w,cy),(cx,cy-h),(cx+w,cy),(cx,cy+h)]

right=[(6.76,-4.77),(6.87,-4.61),(6.87,3.00),(6.75,3.15),(6.75,3.73),(6.54,3.97),(6.36,3.97),
       (6.36,4.15),(6.15,4.36),(5.92,4.36),(5.92,4.50),(4.61,4.50),(4.20,4.64),(2.96,4.64),(2.65,4.75)]
outline=[(-6.76,-4.77)]+right+[(x*-1,y) for x,y in reversed(right[1:])]
def contour(sx,sy,dy=0):
    return [(x*sx,y*sy+dy) for x,y in outline]
slab('Cabinet monocoque • violet piano lacquer',outline,-.66,-.02,LAC,.16)
slab('Waterfall seam • brass perimeter',contour(.991,.989),-.03,.13,BRONZE,.064)
slab('Outer chrome fillet',contour(.979,.976),.11,.245,DARKCHROME,.027)
slab('Raised cabinet fascia',contour(.968,.96),.23,.405,LAC,.035)
path('Marquetry slim double line',contour(.957,.949),.424,.014,GILT,True)
path('Marquetry inner dark seam',contour(.951,.936),.427,.012,BLACK,True)

# Carcase with real depth. Only the right face is visible to the fixed camera,
# but both are modeled to make the source re-renderable.
rings=[
    (-5.85, [(-6.36,-4.61),(6.36,-4.61),(6.53,-4.41),(6.53,3.23),(6.28,3.48),(-6.28,3.48),(-6.53,3.23),(-6.53,-4.41)]),
    (-5.67, [(-6.51,-4.72),(6.51,-4.72),(6.67,-4.51),(6.67,3.40),(6.42,3.65),(-6.42,3.65),(-6.67,3.40),(-6.67,-4.51)]),
    (-1.07, [(-6.54,-4.72),(6.54,-4.72),(6.67,-4.50),(6.67,3.87),(6.42,4.12),(-6.42,4.12),(-6.67,3.87),(-6.67,-4.50)]),
    (-.37, [(-6.55,-4.72),(6.55,-4.72),(6.66,-4.49),(6.66,3.97),(6.42,4.25),(-6.42,4.25),(-6.66,3.97),(-6.66,-4.49)])
]
def depth_z(z): return z+.24*min(0,z+.70)
N=len(rings[0][1]); V=[(x,y,depth_z(z)) for z,points in rings for x,y in points]
F=[tuple(reversed(range(N))),tuple(range((len(rings)-1)*N,len(rings)*N))]
for i in range(len(rings)-1):
    for j in range(N):
        F.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
bevel(mesh('Deep cherry-lacquer carcase · 5.5 world units',V,F,WALL),.082)
for sign in (-1,1):
    # x-normal broad side veneer panel with planar, curved border and a stepped surround.
    def side_panel(label,p,x0,x1,m,amount=.026):
        if sign>0:p=list(reversed(p))
        v=[(x*sign,y,depth_z(z)) for x in (x0,x1) for z,y in p]; n=len(p)
        f=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]
        return bevel(mesh(label,v,f,m),amount)
    def side_line(label,p,x,w,m,cyclic=False):
        return curve(label,[(x*sign,y,depth_z(z)) for z,y in p],w,m,cyclic)
    plate=[(-5.43,-4.32),(-1.04,-4.32),(-.88,-4.06),(-.88,3.56),(-1.1,3.76),(-5.3,3.23),(-5.46,2.96)]
    border=[(-5.32,-4.18),(-1.16,-4.18),(-1.02,-3.95),(-1.02,3.42),(-1.20,3.57),(-5.19,3.08),(-5.33,2.83)]
    liner=[(-5.25,-4.07),(-1.25,-4.07),(-1.13,-3.85),(-1.13,3.30),(-1.31,3.44),(-5.12,2.98),(-5.24,2.75)]
    side_panel('Side panel bronze binding',plate,6.652,6.704,BRONZE,.031)
    side_panel('Side cabinet figured cherry veneer',border,6.696,6.739,WOOD,.031)
    side_line('Casing marquetry • perimeter',border,6.745,.018,GILT,True)
    side_line('Casing recessed detail',liner,6.744,.010,BLACK,True)
    for off,mat,siz in [(.0,BRONZE,.045),(.08,GILT,.021),(.16,BLACK,.018)]:
        side_line('Front joint rolled brass spline',[(-.72-off,-4.33),(-.72-off,3.74)],6.703,siz,mat)
        side_line('Rear joint rolled brass spline',[(-5.6+off,-4.33),(-5.6+off,3.05)],6.681,siz*.76,mat)
    # An angled raised belt rail and a recessed pull give the side its furniture scale.
    for i in range(3):
        path_y=-1.65+.15*i
        side_line('Side decorative wave rail',[(-5.21,path_y),(-4.4,path_y+.17),(-2.67,path_y+.17),(-1.97,path_y+.42),(-1.17,path_y+.42)],6.757,.024 if i==1 else .016,POLISH if i==1 else GILT)
    pull=[(-4.18,-.54),(-2.98,-.54),(-2.85,-.39),(-2.85,.09),(-3.01,.24),(-4.17,.24),(-4.31,.09),(-4.31,-.40)]
    side_panel('Flush brass furniture pull escutcheon',pull,6.742,6.788,BRONZE,.038)
    side_panel('Furniture pull dark recess',[(z, -.15+(y+.15)*.64) for z,y in pull],6.788,6.806,BLACK,.026)
    side_line('Hand-cast drawer pull',[(-4.12,-.12),(-4.01,-.12),(-3.9,-.16),(-3.27,-.16),(-3.12,-.12),(-2.99,-.12)],6.889,.047,POLISH)
    for z,y in [(-1.23,-3.82),(-1.23,3.20),(-5.11,-3.82),(-5.11,2.73)]:
        d=.06
        side_panel('Small slotted side fastener',[(z-d,y),(z,y-d),(z+d,y),(z,y+d)],6.744,6.781,SCREW,.016)
        side_line('Fastener slot',[(z-d*.58,y+.016),(z+d*.58,y-.016)],6.782,.005,BLACK)

# Plinth foot blocks sit on a transparent shadow-catcher, not the UI.
def block(name,center,dimensions,m,e=.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=center)
    o=bpy.context.object;o.name=name;o.dimensions=dimensions
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    assign(o,m)
    return bevel(o,e,4)
for x in (-5.74,5.74):
    for z in (-.49,-5.04):
        block('Separate cabinet plinth foot',(x,-4.87,depth_z(z)),(1.18,.28,.74),BLACK,.058)
        block('Rubbed brass foot molding',(x,-4.811,depth_z(z)),(1.22,.086,.76),BRONZE,.028)

rslab('Smoked glass floor of recessed reel well',(-5.276,-3.879,5.276,2.489),.39,.437,WELL,.055,.010)
bezel('Long inset bevel • reel collar',[
    (-5.744,-4.292,5.744,2.888,.29,.424,BLACK),
    (-5.700,-4.244,5.700,2.844,.268,.570,BRONZE),
    (-5.617,-4.175,5.617,2.781,.145,.937,DARKCHROME),
    (-5.555,-4.124,5.555,2.730,.106,1.031,POLISH),
    (-5.465,-4.037,5.465,2.643,.093,1.028,BLACK),
    (-5.400,-3.990,5.400,2.586,.103,.958,BRONZE),
    (-5.329,-3.923,5.329,2.514,.072,.658,BLACK),
    (-5.266,-3.866,5.266,2.466,.048,.445,GILT),
    (-5.25,-3.85,5.25,2.45,.037,.437,BRONZE)
])
loop('Flange thin purple chrome thread',(-5.443,-4.020,5.443,2.623),1.003,.013,GILT,.08)
loop('Recessed inner glass brass seal',(-5.265,-3.865,5.265,2.465),.456,.009,PEARL,.043)

# Shadow catcher preserves an asymmetrical grounded silhouette over the room.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,-5.012,-2),rotation=(-math.pi/2,0,0))
floor=bpy.context.object;floor.name='Transparent ground / contact shadow only';floor.is_shadow_catcher=True
assign(floor,BLACK)

# Header: no baked lettering. Keep the alignment box clear so HTML can composite crisp text.
rslab('Marquee cast backplate',(-5.62,2.90,5.62,4.276),.404,.57,BRONZE,.22,.049)
rslab('Marquee bright lip',(-5.56,2.946,5.56,4.228),.55,.625,POLISH,.178,.026)
rslab('Unlettered enamel sign',(-5.516,2.98,5.516,4.192),.605,.660,MAREL,.14,.020)
loop('Title gold-rule perimeter',(-5.40,3.014,5.40,4.158),.663,.012,GILT,.135)
for y,m,d in [(3.035,GILT,.013),(4.128,BRONZE,.015)]:
    path('Marquee ruling',[(-4.52,y),(4.52,y)],.666,d,m)
for sign in [-1,1]:
    # Layered flutes beside title and pinched chevrons centered on the flanks.
    for i in range(4):
        x=sign*(4.76+.115*i)
        path('Marquee cut chevron',[(x+sign*.25,3.91-i*.03),(x,3.61),(x+sign*.25,3.31+i*.03)],.670,.011,GILT if i%2==0 else BRONZE)
    p=diamond(5.28*sign,3.609,.087,.124)
    slab('Marquee enamel lozenge',p,.659,.724,POLISH,.013)
    slab('Marquee enamel lozenge inset',diamond(5.28*sign,3.609,.045,.076),.720,.732,BLACK,.006)

# Top crown with a low relief sunburst; baseline lettering remains on the glass sign.
path('Header tier shoulder ruling',[(-5.95,4.35),(-4.6,4.35),(-4.2,4.46),(-2.48,4.46)],.453,.018,GILT)
path('Header tier shoulder ruling',[(5.95,4.35),(4.6,4.35),(4.2,4.46),(2.48,4.46)],.453,.018,GILT)
for i in range(7):
    x=(i-3)*.225
    p=[(x*.58,4.31),(x*.72,4.38),(x,4.55-abs(x)*.102)]
    path('Crown radiating chase',p,.475,.018,POLISH if i%2==0 else BRASS)
slab('Crown lozenge',diamond(0,4.425,.130,.162),.458,.512,POLISH,.015)
slab('Crown inset',diamond(0,4.425,.070,.093),.51,.531,LAC_IN,.009)

# Vertical flanks. A solid ribbed, dressed-face casting with a separate rivet trim.
def reflect(pts,sign):
    return pts if sign==1 else [(-x,y) for x,y in reversed(pts)]
for sign in [-1,1]:
    pts=[(5.79,-4.19),(6.48,-4.35),(6.59,-4.19),(6.59,3.86),(6.44,3.97),(5.90,3.60),(5.79,3.41)]
    slab('Die-cast Deco side column',reflect(pts,sign),.422,.574,BRONZE,.051)
    slab('Burgundy side enamel',reflect([(5.843,-4.19),(6.404,-4.280),(6.522,-4.181),(6.522,3.73),(6.413,3.80),(5.95,3.53),(5.843,3.38)],sign),.562,.626,LAC_IN,.046)
    for i in range(5):
        x=sign*(5.91+i*.112)
        points=[(x+sign*.075,-4.08-i*.039),(x,-3.97-i*.036),(x,3.27+i*.094),(x+sign*.07,3.361+i*.091)]
        path('Rounded fluted brass casting',points,.643,.033 if i%2==0 else .025,BRASS if i%2==0 else GILT)
        path('Dark flank fluting incision',[(a+sign*.039,b) for a,b in points],.632,.010,BLACK)
    for y in [3.25,.45,-2.44]:
        x=sign*6.18
        slab('Deco inlaid wing clip',diamond(x,y,.215,.123),.647,.701,BRONZE,.021)
        path('Diamond chasing',diamond(x,y,.171,.083),.705,.012,POLISH,True)
        slab('Diamond lacquer inset',diamond(x,y,.056,.056),.696,.719,BLACK,.009)
    # Engraved outer shoulder flourishes with fine nested Deco fan lines.
    for i in range(4):
        pts=[(6.00+i*.07,4.06-i*.05),(6.36+i*.049,3.87-i*.078),(6.67,3.50-i*.09)]
        path('Corner fan • hand-cut',[(x*sign,y) for x,y in pts],.425,.012,GILT if i<2 else BRONZE)

# Sparse emissive accents, physically seated in hard-edged black channels.
accent_uv=[]
accent_lines=[]
def tube(label,points,z,mat,rad,hue):
    path(label+' dark seat',points,z-.017,rad*2.05,BLACK)
    path(label,points,z,rad,mat)
    accent_lines.append((points,z,rad,hue))
    for (x,y),(a,b) in zip(points,points[1:]):
        n=max(2,math.ceil(math.hypot(a-x,b-y)/.16))
        for i in range(n):
            t=i/n
            accent_uv.append((x+(a-x)*t,y+(b-y)*t,z,hue))
for sign in [-1,1]:
    side=lambda points:[(x*sign,y)for x,y in points]
    tube('Stepped rose inlay',side([(6.31,2.48),(6.42,2.38),(6.42,1.41),(6.27,1.26)]),.708,PINK,.026,'rose')
    tube('Stepped rose inlay',side([(6.27,-.72),(6.42,-.87),(6.42,-2.84),(6.31,-2.96)]),.708,PINK,.026,'rose')
    for i in range(3):
        x=4.56+i*.24
        tube('Ice blue three-pip status bank',side([(x,-4.468),(x+.14,-4.468)]),.668,CYAN,.021,'ice')
    tube('Marquee split rose rule',side([(4.31,3.06),(4.52,3.06),(4.68,3.22)]),.680,PINK,.026,'rose')

# Toe-kick: stepped apron with engine-turned inset wings and hidden-bolt channel.
rslab('Lower polished accent',(-6.59,-4.67,6.59,-4.29),.404,.568,BRONZE,.18,.068)
rslab('Lower apron black marriage',(-6.53,-4.623,6.53,-4.313),.550,.623,BLACK,.145,.033)
for y,n,m in [(-4.593,'kick plate brass reveal',POLISH),(-4.353,'kick plate top engraved line',GILT)]:
    path(n,[(-6.37,y),(6.37,y)],.635,.016,m)
for sign in [-1,1]:
    for i in range(3):
        pa=[(sign*(.49+i*.094),-4.509-i*.026),(sign*(2.27+i*.16),-4.509-i*.026),(sign*(2.68+i*.16),-4.45-i*.022),(sign*(5.49+i*.15),-4.45-i*.022)]
        path('Lower kick • geometric engraving',pa,.636,.012,POLISH if i==0 else BRONZE)
slab('Kick brass centre rosette',diamond(0,-4.478,.294,.125),.605,.676,BRASS,.019)
slab('Kick centre lozenge',diamond(0,-4.478,.18,.079),.661,.697,LAC_IN,.014)
slab('Kick centre ivory key',diamond(0,-4.478,.065,.035),.699,.714,PEARL,.009)

def screw(x,y,z,size=.062):
    cyl('Flush cut brass screw',x,y,z,size,.047,SCREW,.011,16)
    a=rng.random()*math.pi
    p=[(x+math.cos(a)*size*t,y+math.sin(a)*size*t) for t in [-.65,.65]]
    path('Incised fastener slot',p,z+.024,.008,BLACK)
for y in [2.667,-4.071]:
    for x in [-5.462,5.462]:
        screw(x,y,.705,.057)
for x in [-6.19,6.19,-3.54,3.54]:
    screw(x,-4.485,.642,.047)
for x in [-5.40,5.40]:
    for y in [3.112,4.075]:
        screw(x,y,.673,.037)

bulbs=[]
def bulb(x,y,R=.071,main=True):
    crown=.974 if main else .585
    cyl('Machined lamp cup',x,y,crown,R+(.047 if main else .037),.094,BRONZE,.021)
    cyl('Spun lamp collar',x,y,crown+.055,R+.020,.060,POLISH,.014)
    spher('Frosted tungsten jewel',x,y,crown+.091,R,BULB if main else BULB_DIM, .66)
    bulbs.append([x,y,crown+.091,R,main])
for j in range(19):
    x=(j-9)*.531
    bulb(x,2.838,R=.059 if j%2 else .068)
for sign in [-1,1]:
    for j in range(10):
        y=-3.64+j*.718
        bulb(sign*6.65,y,.044,False)
    for j in range(4):
        x=sign*(5.87+(j%2)*.095)
        bulb(x,2.81+j*.24,.05,False)
    for j in range(3):
        bulb(sign*(4.88+j*.214),4.332,.051,False)

def area(name,loc,target,energy,color,size,sy=None):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.color=color
    if sy:
        data.shape='RECTANGLE';data.size=size;data.size_y=sy
    else:
        data.shape='DISK';data.size=size
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    return o
area('Stage key • warm overhead étendue',(-3.8,5.7,8.75),(0,1,0),786,(.91,.83,1),6.8,3.6)
area('Cool broad nocturne bounce',(5.8,-2.7,7.0),(0,-.4,0),460,(.5,.43,1),4,8)
area('Left gold edge strip',(-8,0,4),(-5.2,0,0),424,(1,.67,.53),1.05,8)
area('Overhead practical reflector',(0,5.8,3.1),(0,2.9,0),246,(1,.63,.51),8,.75)
area('Under-cabinet mauve rim',(0,-7,4.2),(0,-4.0,0),210,(.32,.69,1),7,.80)
area('Large soft frontal card',(1.9,1.8,12),(0,0,0),216,(.94,.82,1),7.6)
area('Sidewall key • warm raking light',(12.5,4.5,-1.8),(6.67,-.4,-2.85),908,(.72,.65,1),2.0,7.2)
area('Rear rim • nocturne separation',(7.6,5.8,-7.4),(6.43,1.6,-4.2),144,(.71,.62,1),4,5)
target=Vector((.12,-.19,-.70))
yaw,pitch=math.radians(11),math.radians(3)
camdir=Vector((math.sin(yaw)*math.cos(pitch),math.sin(pitch),math.cos(yaw)*math.cos(pitch)))
bpy.ops.object.camera_add(location=target+64*camdir)
camera=bpy.context.object; camera.name='Dimensional locked camera / DO NOT MOVE'
right=Vector((math.cos(yaw),0,-math.sin(yaw)))
camera.rotation_euler=Matrix((right,camdir.cross(right),camdir)).transposed().to_euler()
camera.data.type='PERSP';camera.data.lens=158;camera.data.sensor_fit='HORIZONTAL';camera.data.sensor_width=36;camera.data.clip_end=300;scene.camera=camera
bpy.context.view_layer.update()
def uv(x,y,z):
    r=world_to_camera_view(scene,camera,Vector((x,y,z)))
    return [float(r.x),float(1-r.y)]
def quad(l,t,r,b,z):
    return [uv(*p,z) for p in [(l,t),(r,t),(r,b),(l,b)]]
def bulb_uv(x,y,z,R,main):
    u,v=uv(x,y,z)
    xp,vp=uv(x+R,y,z); uu,vv=uv(x,y+R,z)
    return [u,v,abs(xp-u),abs(vv-v),main]
manifest={
    'width':1680,'height':1120,'origin':'top-left; clockwise corners TL,TR,BR,BL',
    'openingQuad':quad(-5.25,2.45,5.25,-3.85,.437),
    'titleQuad':quad(-4.1,4,4.1,3.15,.666),
    'titleCenter':uv(0,3.575,.666),
    'lightingAnchors':{'sideBounce':uv(6.73,-3.2,depth_z(-3.42)),'apronBounce':uv(.58,-4.6,.61)},
    'bulbs':[bulb_uv(*b) for b in bulbs],
    'accentRails':[[*uv(x,y,z),hue] for x,y,z,hue in accent_uv],
    'accentLines':[{'uv':[uv(x,y,z) for x,y in pts],'hue':hue,'radius':rad}
                   for pts,z,rad,hue in accent_lines],
    'camera':{'yaw':11,'pitch':3,'lensMM':158,'target':[.12,-.19,-.70],'distance':64},
    'blending':{'base':'straight RGBA incl. contact shadow','practicals':'straight RGBA / normal-alpha composite','bounce':'straight RGBA / normal-alpha composite'},
}
with open(os.path.join(OUT,'cabinet.json'),'w') as f:json.dump(manifest,f,indent=2)
if '--manifest-only' in sys.argv: sys.exit(0)
scene.render.filepath=os.path.join(OUT,'preview.png' if PREVIEW else 'cabinet-base.png')
if not PREVIEW and '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'cabinet.blend'),compress=True)
bpy.ops.render.render(write_still=True)
