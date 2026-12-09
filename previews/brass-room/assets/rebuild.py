from pathlib import Path
p=Path('/tmp/he-depth-assets/author_depth.py')
s=p.read_text()
s=s.replace("from mathutils import Vector","from mathutils import Vector\nfrom bpy_extras.object_utils import world_to_camera_view")
s=s.replace("scene.cycles.samples = 24 if PREVIEW else 112","scene.cycles.samples = 22 if PREVIEW else 96")
s=s.replace("MAREL=surf","WALL=surf('Deep cabinet • black cherry lacquer','140e1a','4b3040',.14,.36,.35,.06,5.1)\nWOOD=surf('Black cherry veneer • oiled depth panels','1e121d','543347',.04,.42,.36,.09,6)\nwood=WOOD.node_tree; vec=next(n for n in wood.nodes if n.bl_idname=='ShaderNodeTexCoord'); woodgrain=next(n for n in wood.nodes if n.bl_idname=='ShaderNodeTexNoise'); cut=wood.nodes.new('ShaderNodeVectorMath'); cut.operation='MULTIPLY'; cut.inputs[1].default_value=(2,.12,3.8); wood.links.new(vec.outputs['Object'],cut.inputs[0]); wood.links.new(cut.outputs['Vector'],woodgrain.inputs['Vector'])\nMAREL=surf")
start=s.index("rslab('Recessed glass")
end=s.index("# Header:",start)
s=s[:start]+"""# Carcase with real depth. Only the right face is visible to the fixed camera,
# but both are modeled to make the source re-renderable.
rings=[
    (-5.85, [(-6.36,-4.61),(6.36,-4.61),(6.53,-4.41),(6.53,3.23),(6.28,3.48),(-6.28,3.48),(-6.53,3.23),(-6.53,-4.41)]),
    (-5.67, [(-6.51,-4.72),(6.51,-4.72),(6.67,-4.51),(6.67,3.40),(6.42,3.65),(-6.42,3.65),(-6.67,3.40),(-6.67,-4.51)]),
    (-1.07, [(-6.54,-4.72),(6.54,-4.72),(6.67,-4.50),(6.67,3.87),(6.42,4.12),(-6.42,4.12),(-6.67,3.87),(-6.67,-4.50)]),
    (-.37, [(-6.55,-4.72),(6.55,-4.72),(6.66,-4.49),(6.66,3.97),(6.42,4.25),(-6.42,4.25),(-6.66,3.97),(-6.66,-4.49)])
]
N=len(rings[0][1]); V=[(x,y,z) for z,points in rings for x,y in points]
F=[tuple(reversed(range(N))),tuple(range((len(rings)-1)*N,len(rings)*N))]
for i in range(len(rings)-1):
    for j in range(N):
        F.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
bevel(mesh('Deep cherry-lacquer carcase · 5.5 world units',V,F,WALL),.082)
for sign in (-1,1):
    # x-normal broad side veneer panel with planar, curved border and a stepped surround.
    def side_panel(label,p,x0,x1,m,amount=.026):
        if sign<0:p=list(reversed(p))
        v=[(x*sign,y,z) for x in (x0,x1) for z,y in p]; n=len(p)
        f=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]
        return bevel(mesh(label,v,f,m),amount)
    def side_line(label,p,x,w,m,cyclic=False):
        return curve(label,[(x*sign,y,z) for z,y in p],w,m,cyclic)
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
        block('Separate cabinet plinth foot',(x,-4.87,z),(1.18,.28,.74),BLACK,.058)
        block('Rubbed brass foot molding',(x,-4.811,z),(1.22,.086,.76),BRONZE,.028)

rslab('Smoked glass floor of recessed reel well',(-5.276,-3.879,5.276,2.489),.39,.437,WELL,.055,.013)
bezel('Long inset bevel • reel collar',[
    (-5.744,-4.292,5.744,2.888,.29,.424,BLACK),
    (-5.700,-4.244,5.700,2.844,.268,.570,BRONZE),
    (-5.617,-4.175,5.617,2.781,.227,.937,BRASS),
    (-5.555,-4.124,5.555,2.730,.174,1.031,POLISH),
    (-5.465,-4.037,5.465,2.643,.138,1.028,BLACK),
    (-5.400,-3.990,5.400,2.586,.103,.958,BRONZE),
    (-5.329,-3.923,5.329,2.514,.072,.658,BLACK),
    (-5.266,-3.866,5.266,2.466,.048,.445,GILT),
    (-5.25,-3.85,5.25,2.45,.037,.437,BRONZE)
])
loop('Flange thin gold thread',(-5.443,-4.020,5.443,2.623),1.003,.012,GILT,.133)
loop('Recessed inner glass brass seal',(-5.265,-3.865,5.265,2.465),.456,.009,PEARL,.043)

# Shadow catcher preserves an asymmetrical grounded silhouette over the room.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,-5.012,-2),rotation=(-math.pi/2,0,0))
floor=bpy.context.object;floor.name='Transparent ground / contact shadow only';floor.is_shadow_catcher=True
assign(floor,BLACK)

"""+s[end:]
# Keep the front jewels above the deeper reel/bezel rim.
s=s.replace("crown=.648 if main else .585","crown=.974 if main else .585")
s=s.replace("bulbs.append([x,y,R,main])","bulbs.append([x,y,crown+.091,R,main])")
s=s.replace("    bulb(x,2.802,R=", "    bulb(x,2.838,R=")
start=s.index("bpy.ops.object.camera_add")
end=s.index("with open(os.path.join(OUT,'cabinet.json')",start)
s=s[:start]+"""area('Sidewall key • warm raking light',(12.5,4.5,-1.8),(6.67,-.4,-2.85),520,(1,.72,.54),4.0,8.3)
area('Rear rim • nocturne separation',(7.6,5.8,-7.4),(6.43,1.6,-4.2),264,(.71,.62,1),4,5)
target=Vector((.38,-.32,-.70))
yaw,pitch=math.radians(14),math.radians(4)
camdir=Vector((math.sin(yaw)*math.cos(pitch),math.sin(pitch),math.cos(yaw)*math.cos(pitch)))
bpy.ops.object.camera_add(location=target+64*camdir)
camera=bpy.context.object; camera.name='Dimensional locked camera / DO NOT MOVE'
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='PERSP';camera.data.lens=132;camera.data.sensor_fit='HORIZONTAL';camera.data.sensor_width=36;camera.data.clip_end=300;scene.camera=camera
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
    'width':1400,'height':900,'origin':'top-left; clockwise corners TL,TR,BR,BL',
    'openingQuad':quad(-5.25,2.45,5.25,-3.85,.437),
    'titleQuad':quad(-4.1,4,4.1,3.15,.666),
    'titleCenter':uv(0,3.575,.666),
    'lightingAnchors':{'sideBounce':uv(6.73,-3.2,-3.42),'apronBounce':uv(.58,-4.6,.61)},
    'bulbs':[bulb_uv(*b) for b in bulbs],
    'camera':{'yaw':14,'pitch':4,'lensMM':132,'target':[.38,-.32,-.70],'distance':64},
    'blending':{'base':'straight RGBA incl. contact shadow','practicals':'straight RGBA / normal-alpha composite','bounce':'straight RGBA / normal-alpha composite'},
}
"""+s[end:]
s=s.replace("'preview.png' if PREVIEW else 'cabinet-base.png'","'preview.png' if PREVIEW else 'cabinet-base.png'")
s=s.replace("filepath=os.path.join(OUT,'cabinet.blend'))", "filepath=os.path.join(OUT,'cabinet.blend'),compress=True)")
p.write_text(s)
