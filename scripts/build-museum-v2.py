"""Blender 4.3 procedural architectural source: connected immersive Museum of Us.
Run: blender -b --python scripts/build-museum-v2.py -- PROJECT_ROOT [--render]
"""
import bpy,math,json,pathlib,sys,random
from mathutils import Vector
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];R=pathlib.Path(args[0]) if args and not args[0].startswith('--') else pathlib.Path(__file__).resolve().parents[1];P=R/'public'
for d in [P/'models',P/'panoramas',R/'source-assets']:d.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;M={};G={};random.seed(28)
def V(p):return (p[0],-p[2],p[1])
def material(n,c,metal=0,rough=.5,emit=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m;G[n]=[[],[]]
for n,c,metal,rough in [('stone',(.68,.61,.46),.03,.6),('gold',(.48,.29,.09),.72,.28),('trim',(.7,.49,.19),.58,.25),('dark',(.014,.022,.03),.08,.7),('floor',(.025,.035,.042),.22,.21),('pearl',(.5,.48,.41),.08,.3),('burgundy',(.13,.018,.033),0,.88),('green',(.018,.075,.061),0,.72),('blue',(.018,.035,.08),0,.72),('rose',(.11,.042,.042),0,.75),('black',(.004,.006,.009),.05,.65),('garden',(.015,.045,.025),0,.9),('water',(.015,.04,.052),.7,.1),('screen',(.8,.72,.61),0,.6)]:material(n,c,metal,rough)
material('light',(1,.65,.28),0,.3,5)
def geo(n,vs,fs):
 v,f=G[n];i=len(v);v.extend(vs);f.extend(tuple(i+x for x in face) for face in fs)
def box(p,s,m='stone',yaw=0):
 vs=[]
 for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  x*=s[0]/2;y*=s[1]/2;z*=s[2]/2;vs.append((p[0]+x*cos(yaw)+z*sin(yaw),p[1]+y,p[2]-x*sin(yaw)+z*cos(yaw)))
 geo(m,vs,[(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(3,7,6,2)])
def cyl(p,r,h,m='stone',r2=None,N=32,flute=0):
 r2=r if r2 is None else r2;vs=[]
 for yy,rr in [(-h/2,r),(h/2,r2)]:
  for j in range(N):a=j*2*pi/N;rf=rr*(1-flute*(.5+.5*cos(a*24)));vs.append((p[0]+rf*cos(a),p[1]+yy,p[2]+rf*sin(a)))
 fs=[tuple(range(N)),tuple(reversed(range(N,N*2)))]+[(j,j+N,(j+1)%N+N,(j+1)%N) for j in range(N)];geo(m,vs,fs)
def tube(points,r,m='gold',N=8):
 vs=[];fs=[]
 for i,p in enumerate(points):
  p=Vector(p);d=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)]);d.normalize();u=d.cross(Vector((0,1,0)))
  if u.length<.01:u=d.cross(Vector((1,0,0)))
  u.normalize();v=d.cross(u).normalized()
  for j in range(N):q=p+r*(u*cos(j*2*pi/N)+v*sin(j*2*pi/N));vs.append(tuple(q))
 for i in range(len(points)-1):
  for j in range(N):a=i*N+j;b=i*N+(j+1)%N;fs.append((a,b,b+N,a+N))
 geo(m,vs,fs)
def ring(p,r,t=.035,m='gold',plane='xz'):
 pts=[]
 for j in range(49):a=j*2*pi/48;pts.append((p[0]+r*cos(a),p[1]+(r*sin(a) if plane=='xy' else 0),p[2]+(r*sin(a) if plane=='xz' else 0)))
 tube(pts,t,m)
def ball(p,r,m='trim',sy=1):
 vs=[];fs=[];N=16;K=8
 for i in range(K+1):a=pi*i/K
 for i in range(K+1):
  a=pi*i/K
  for j in range(N):b=j*2*pi/N;vs.append((p[0]+r*sin(a)*cos(b),p[1]+r*cos(a)*sy,p[2]+r*sin(a)*sin(b)))
 for i in range(K):
  for j in range(N):a=i*N+j;b=i*N+(j+1)%N;fs.append((a,b,b+N,a+N))
 geo(m,vs,fs)
def text(body,p,size=.4,m='trim',yaw=0):
 d=bpy.data.curves.new('inscription','FONT');d.body=body;d.align_x='CENTER';d.align_y='CENTER';d.size=size;d.extrude=.006;d.bevel_depth=.002;o=bpy.data.objects.new('Inscription_'+body,d);bpy.context.collection.objects.link(o);o.location=V(p);o.rotation_euler=(pi/2,0,yaw);o.data.materials.append(M[m]);return o
def area(p,power=800,size=4,target=None,color=(1,.72,.43)):
 d=bpy.data.lights.new('Museum soft light','AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new('Museum soft light',d);bpy.context.collection.objects.link(o);o.location=V(p);drc=Vector(V(target))-o.location if target else Vector((0,0,-1));o.rotation_euler=drc.to_track_quat('-Z','Y').to_euler()
def column(x,z,h=6.7,r=.24):
 cyl((x,(h+.1)/2,z),r,h-.7,'stone',r*.83,96,.06)
 for y,rr,hh in [(.12,r*1.6,.24),(.34,r*1.25,.13),(.48,r*1.1,.12),(h-.35,r*1.1,.14),(h-.15,r*1.4,.16)]:cyl((x,y,z),rr,hh)
 box((x,.12,z),(r*3.5,.24,r*3.5));box((x,h,z),(r*3.5,.18,r*3.5),'gold')
 for y in [.5,h-.4]:ring((x,y,z),r*1.1,.035)
 for side in [-1,1]:
  pts=[]
  for j in range(36):a=j/35*2.2*pi;rr=.15*(1-j/45);pts.append((x+side*.29+rr*cos(a),h-.23+rr*sin(a),z+.26))
  tube(pts,.024,'trim')
def portal(z,label=''):
 a=2.25
 for side in [-1,1]:box((side*(8+a)/2,3.5,z),(8-a,7,.4),'dark')
 vs=[];fs=[]
 for j in range(41):
  q=pi*j/40;x=a*cos(q);y=3.15+a*sin(q);vs.extend([(x,y,z-.2),(x,7,z-.2),(x,y,z+.2),(x,7,z+.2)])
 for j in range(40):k=4*j;fs.extend([(k,k+4,k+5,k+1),(k+2,k+3,k+7,k+6),(k,k+2,k+6,k+4)])
 geo('dark',vs,fs)
 for zz in [z-.24,z+.24]:
  for r in [2.27,2.4,2.58]:tube([(-r,.08,zz),(-r,3.15,zz)]+[(r*cos(pi-j*pi/48),3.15+r*sin(pi-j*pi/48),zz) for j in range(49)]+[(r,.08,zz)],.04 if r==2.4 else .023,'trim')
  for x in [-2.48,2.48]:box((x,1.6,zz),(.2,3.2,.17),'stone')
 if label:text(label,(0,6.35,z+.27),.36)
def chandelier(z):
 cyl((0,6.1,z),.03,1.4,'gold',N=12)
 for rr,y in [(1.25,5.5),(.86,5.2),(.46,4.9)]:
  ring((0,y,z),rr,.045,'trim')
  for j in range(16):a=j*2*pi/16;cyl((rr*cos(a),y-.15,z+rr*sin(a)),.025,.38,'light',N=6)
 ball((0,4.67,z),.12,'trim',1.5);area((0,5.1,z),500,2)
def room(z,wall,dep=16,dome=False):
 for ix in range(8):
  for iz in range(dep//2):box((-7+2*ix,-.07,z-dep/2+1+2*iz),(1.985,.14,1.985),'floor' if (ix+iz)%2==0 else 'pearl')
 for side in [-1,1]:
  box((side*8.15,3.5,z),(.35,7,dep),wall);box((side*7.94,.6,z),(.12,1.2,dep),'dark')
  for y in [.14,1.23,5.78,6.45,6.68]:box((side*7.8,y,z),(.18,.06 if y<5 else .14,dep),'gold')
  for dz in ([-6.6,6.6] if z==-82 and side==-1 else [-6,-2,2,6]):column(side*7.5,z+dz)
  for dz in [-6,6]:
   box((side*7.7,3.4,z+dz),(.15,.9,.23),'gold');cyl((side*7.5,3.7,z+dz),.05,.65,'light',N=8);area((side*7.1,3.7,z+dz),80,1,target=(0,2,z+dz))
 if dome:
  for side in [-1,1]:box((side*6.4,7.13,z),(3.6,.26,dep),'dark');box((0,7.13,z+side*6.4),(9.2,.26,3.6),'dark')
  vs=[];fs=[]
  for j in range(17):
   a=j*pi/32
   for k in range(64):b=k*2*pi/64;vs.append((4.65*cos(a)*cos(b),7+2.5*sin(a),z+4.65*cos(a)*sin(b)))
  for j in range(16):
   for k in range(64):a=j*64+k;b=j*64+(k+1)%64;fs.append((a,b,b+64,a+64))
  geo('dark',vs,fs)
  # Fill the square roof corners around the circular dome opening.
  cap=[];faces=[]
  for k in range(65):
   a=k*2*pi/64;c=cos(a);s=sin(a);outer=4.65/max(abs(c),abs(s));cap.extend([(4.65*c,7,z+4.65*s),(outer*c,7,z+outer*s)])
  for k in range(64):faces.append((2*k,2*k+1,2*k+3,2*k+2))
  geo('dark',cap,faces)
  for k in range(24):
   a=k*2*pi/24;tube([(4.6*cos(j*pi/40)*cos(a),7+2.5*sin(j*pi/40),z+4.6*cos(j*pi/40)*sin(a)) for j in range(21)],.06,'gold')
  for j in range(1,6):a=j*pi/12;ring((0,7+2.5*sin(a),z),4.6*cos(a),.04)
  area((0,8.7,z),700,3)
 else:box((0,7.13,z),(16.4,.26,dep),'dark')
 for x in ([-6,6] if dome else [-6,-3,0,3,6]):box((x,6.85,z),(.13,.27,dep),'stone')
 for dz in range(-dep//2+1,dep//2,3):
  if dome and abs(dz)<5:continue
  box((0,6.85,z+dz),(15.9,.27,.13),'stone')
  for x in [-4.5,-1.5,1.5,4.5]:box((x,7,z+dz+1.5),(2.55,.04,2.55),'gold');box((x,6.96,z+dz+1.5),(2.45,.05,2.45),'dark');cyl((x,6.89,z+dz+1.5),.12,.04,'trim',N=12)
 box((0,.02,z),(3.25,.025,dep-.15),'burgundy')
 for x in [-1.55,1.55]:box((x,.038,z),(.027,.01,dep-.2),'trim')
 for rr in [.78,1.02,1.12]:ring((0,.05,z),rr,.017)
 chandelier(z);area((0,6.5,z),1000,5);area((0,4.5,z+4),400,4,target=(0,2,z-4))
# Forecourt and architectural entrance
box((0,-.5,-48),(20,.6,128),'dark');box((0,-.8,22),(40,.25,32),'dark');box((0,-.13,10.5),(20,.2,5),'dark')
for j in range(5):box((0,-.55+j*.12,15-j*.8),(15-j*.4,.22,5-j*.6),'stone')
for side in [-1,1]:
 box((side*10.3,-.53,22),(3.7,.32,12),'gold');box((side*10.3,-.34,22),(3.45,.04,11.75),'water')
 for z in [14,20,26,31]:
  box((side*15,-.35,z),(2.5,.7,2.5),'dark');cyl((side*15,1,z),.1,2.4,'rose',N=12)
  for h,r in [(1.3,.85),(2.2,.7),(3,.5),(3.6,.28)]:cyl((side*15,h,z),r,1.5,'garden',.05,16)
  cyl((side*6.8,0,z),.1,1,'gold',N=12);cyl((side*6.8,.54,z),.12,.2,'light',N=12)
for x in [-9,-6,-3,3,6,9]:column(x,10.5,7.3,.36)
box((0,7.5,10.4),(21,.6,3.5),'stone')
for y in [7.2,7.7,7.95]:box((0,y,11.1),(21.5,.14,2.2),'gold')
geo('stone',[(-10.7,8,12),(10.7,8,12),(0,11,12),(-10.7,8,10),(10.7,8,10),(0,11,10)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
tube([(-10.8,8,12.08),(0,11.1,12.08),(10.8,8,12.08)],.09,'trim');text('THE MUSEUM OF US',(0,7.55,12.23),.43,'dark');text('EST. 2022  /  CHAPTER IV',(0,8.7,12.15),.3,'gold')
for side in [-1,1]:
 box((side*10,3.4,2),(4,6.8,13),'stone')
 for z in [-3,2,6]:box((side*12.03,3.6,z),(.1,4,2.3),'dark')
 area((side*8,1.2,15),1300,5,target=(side*5,6,8))
area((6,20,23),4000,12,target=(0,3,5),color=(.45,.6,1))
centers=[0,-16,-32,-48,-64,-82,-100];names=['hall','room0','room1','room2','room3','theater','future']
for i,z in enumerate(centers):room(z,['dark','burgundy','green','blue','rose','burgundy','dark'][i],20 if i==5 else 16,i==0)
for z,label in [(8,''),(-8,'I / THE BEGINNING'),(-24,'II / THE LITTLE THINGS'),(-40,'III / THROUGH EVERY SEASON'),(-56,'IV / STILL IT IS YOU'),(-72,'THE PRIVATE CINEMA'),(-92,'OUR NEXT CHAPTER')]:portal(z,label)
box((0,3.5,-108),(16.4,7,.4),'dark')
# Build individual moving objects from temporary material buffers, preserving parent pivots.
def moving(name,build,origin=(0,0,0)):
 old={k:[len(v[0]),len(v[1])] for k,v in G.items()};build();root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root);root.location=V(origin)
 for key,(nv,nf) in old.items():
  vs,fs=G[key];newv=vs[nv:];newf=[tuple(a-nv for a in f) for f in fs[nf:]]
  if newv:
   mesh=bpy.data.meshes.new(name+'_'+key);mesh.from_pydata([V((p[0]-origin[0],p[1]-origin[1],p[2]-origin[2])) for p in newv],[],newf);mesh.update();o=bpy.data.objects.new(name+'_'+key,mesh);bpy.context.collection.objects.link(o);o.parent=root;o.data.materials.append(M[key]);del vs[nv:];del fs[nf:]
 return root
for side,n in [(-1,'DoorLeftPivot'),(1,'DoorRightPivot')]:
 def door(side=side):
  box((side*1.1,1.62,8.12),(2.12,3.2,.16),'dark')
  for y in [.85,2.3]:box((side*1.1,y,8.23),(1.7,1.15,.05),'gold')
  box((side*.28,1.6,8.32),(.06,.65,.11),'trim')
 moving(n,door,(side*2.17,0,8.12))
photos=json.loads((R/'src/photos.json').read_text());by={g:[p for p in photos if p['group']==g] for g in set(p['group'] for p in photos)};photoobjects=[]
layout={'version':2,'model':'/models/museum-v2.glb','coordinateSystem':'Three.js Y-up, forward -Z','panoramaConvention':'center u=.5 is world -Z; increasing u rotates right','rooms':[],'panoramas':{}}
def frame(id,p,yaw,w=2.2,h=2.9,photo=None):
 def loc(x,y,d):return(p[0]+x*cos(yaw)+d*sin(yaw),p[1]+y,p[2]-x*sin(yaw)+d*cos(yaw))
 box(p,(w+.52,h+.52,.12),'black',yaw)
 for k,(pad,t,depth) in enumerate([(.28,.09,.05),(.2,.035,.1),(.14,.065,.13),(.065,.018,.15)]):
  for side in [-1,1]:box(loc(side*(w/2+pad),0,depth),(t,h+2*pad,.08),'gold' if k%2==0 else 'trim',yaw);box(loc(0,side*(h/2+pad),depth),(w+2*pad,t,.08),'gold' if k%2==0 else 'trim',yaw)
 for sx in [-1,1]:
  for sy in [-1,1]:ball(loc(sx*(w/2+.22),sy*(h/2+.22),.19),.075,'gold')
 box(loc(0,-h/2-.6,.12),(1.1,.27,.04),'gold',yaw)
 slot={'id':id,'position':loc(0,0,.19),'rotation':[0,yaw,0],'width':w,'height':h,'photoSrc':photo['src'] if photo else None,'photoId':photo['id'] if photo else None}
 if photo:
  a=photo['width']/photo['height'];ww=min(w,h*a);hh=ww/a;vs=[loc(-ww/2,-hh/2,.195),loc(ww/2,-hh/2,.195),loc(ww/2,hh/2,.195),loc(-ww/2,hh/2,.195)];mesh=bpy.data.meshes.new('Photo_'+id);mesh.from_pydata([V(v) for v in vs],[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new()
  for loop,q in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=q
  o=bpy.data.objects.new('Photo_'+id,mesh);bpy.context.collection.objects.link(o);m=bpy.data.materials.new('PhotoMaterial_'+id);m.use_nodes=True;n=m.node_tree.nodes;tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(P/photo['src'].lstrip('/')),check_existing=True);shader=n.get('Principled BSDF');shader.inputs['Roughness'].default_value=.72;shader.inputs['Emission Strength'].default_value=.2;m.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color']);m.node_tree.links.new(tex.outputs['Color'],shader.inputs['Emission Color']);o.data.materials.append(m);photoobjects.append(o);area(loc(0,h/2+.8,1),110,2,target=p)
 return slot
featured_by_room={'hall': ['special-078', 'special-084', 'special-083', 'special-087', 'special-080', 'special-089'], 'room0': ['year-000', 'year-003', 'year-005', 'year-008', 'year-010', 'year-013'], 'room1': ['year-014', 'year-018', 'year-022', 'year-027', 'year-031', 'year-035'], 'room2': ['year-036', 'year-039', 'year-043', 'year-046', 'year-050', 'year-053'], 'room3': ['year-054', 'year-059', 'year-063', 'year-068', 'year-072', 'year-077']}
photo_by_id={p['id']:p for p in photos}
special=['1st date','gf diploma','gf 21st bd','gf treat for me my bd','feb 12 2026 valantine day','my degree day']
for ri,z in enumerate(centers):
 id=names[ri];r={'id':id,'index':ri-1,'center':[0,1.7,z+2 if ri==0 else z],'frames':[],'bounds':{'minX':-7.2,'maxX':7.2,'minZ':z-(10 if ri==5 else 8)+.7,'maxZ':z+(10 if ri==5 else 8)-.7}}
 if ri<5:
  pool=[by[g][0] for g in special] if ri==0 else by[['2022-2023','2024','2025','2026'][ri-1]]
  for j in range(6):side=-1 if j<3 else 1;pp=photo_by_id[featured_by_room[id][j]];r['frames'].append(frame(id+'_art_'+str(j),(side*7.75,3,z+[-4,0,4][j%3]),-side*pi/2,photo=pp))
 if 0<ri<5:
  for side in [-1,1]:
   box((side*4,.62,z),(1.2,.25,3.3),'burgundy')
   for dz in [-1.2,1.2]:box((side*4,.27,z+dz),(.65,.54,.12),'gold')
 layout['rooms'].append(r);layout['panoramas'][id]='/panoramas/'+id+'.jpg'
box((-6.1,.2,-82),(3.4,.4,14),'black');layout['screen']=frame('CinemaScreen',(-7.65,3.75,-82),pi/2,9.6,4.8)
# Screen surface only in rendered panoramas, omitted from GLB for root's video plane.
mesh=bpy.data.meshes.new('Render screen');mesh.from_pydata([V(v) for v in [(-7.43,1.35,-86.8),(-7.43,1.35,-77.2),(-7.43,6.15,-77.2),(-7.43,6.15,-86.8)]],[],[(0,1,2,3)]);mesh.update();ob=bpy.data.objects.new('RenderOnlyScreen',mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(M['screen']);photoobjects.append(ob)
for side,name in [(-1,'CurtainLeft'),(1,'CurtainRight')]:
 def folds(side=side):
  for j in range(18):cyl((-7.3,3.65,-82+side*(.12+j*.28)),.19,5.8,'burgundy',N=12)
 moving(name,folds,(-7.3,0,-82+side*5.6))
layout['curtains']={'axis':'z','left':'CurtainLeft','right':'CurtainRight','openScale':0.06,'outerEdges':[-87.6,-76.4]}
for row,x in enumerate([-4.1,-2.2,2.2,4.1]):
 for z in [-87,-85,-79,-77]:
  y=.1*row;box((x,.65+y,z),(1.2,.24,1.2),'burgundy');box((x+.5,1.2+y,z),(.25,1.3,1.22),'burgundy')
  for side in [-1,1]:box((x,.98+y,z+side*.65),(1.05,.2,.18),'gold')
  cyl((x,.3+y,z),.25,.6,'black',N=12)
layout['finalFrame']=frame('FutureFrame',(0,3.7,-107.65),0,5,4.7)
cyl((0,.62,-103),.85,1.24,'floor',N=48)
for y in [.1,1.2]:ring((0,y,-103),.88,.04)
text('TO BE CONTINUED',(0,6.55,-107.4),.38)
for i in range(40):x=random.uniform(-5,5);z=-100+random.uniform(-5,5);y=random.uniform(5,6.7);ball((x,y,z),.025,'light');tube([(x,y,z),(x,7,z)],.004,'gold',4)
# Direct mesh construction yields one static mesh per material and fast predictable builds.
for key,(vs,fs) in G.items():
 if not vs:continue
 mesh=bpy.data.meshes.new('Architecture_'+key);mesh.from_pydata([V(v) for v in vs],[],fs);mesh.update();o=bpy.data.objects.new('Architecture_'+key,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(M[key])
 if key not in ['light','garden','water']:
  mod=o.modifiers.new('Soft crafted edges','BEVEL');mod.width=.015;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=.55
print('GEOMETRY_READY',len(S.objects),flush=True)
(P/'gallery-layout.json').write_text(json.dumps(layout,indent=2))
S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.025,.045,.09,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.35
S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.diffuse_bounces=3;S.cycles.glossy_bounces=3;S.render.threads_mode='FIXED';S.render.threads=6;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.8;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=90
bpy.ops.object.select_all(action='DESELECT');exclude={o.name for o in photoobjects}
for o in S.objects:
 if o.type in ['MESH','EMPTY','FONT'] and o.name not in exclude:o.select_set(True)
# Bevels remain in the editable/render source; interactive export uses detailed base geometry.
for o in S.objects:
 for mod in o.modifiers:mod.show_viewport=False
bpy.ops.export_scene.gltf(filepath=str(P/'models/museum-v2.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_lights=False,export_cameras=False,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6)
for o in S.objects:
 for mod in o.modifiers:mod.show_viewport=True
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(R/'source-assets/museum-of-us-v2.blend'));print('MODEL_READY',flush=True)
if '--render' in args:
 data=bpy.data.cameras.new('Visitor');cam=bpy.data.objects.new('Visitor',data);bpy.context.collection.objects.link(cam);S.camera=cam
 def pose(p,t):cam.location=V(p);cam.rotation_euler=(Vector(V(t))-cam.location).to_track_quat('-Z','Y').to_euler()
 data.type='PERSP';data.lens=28;pose((16,5.2,32),(0,4,7));S.render.resolution_x=1536;S.render.resolution_y=864;S.render.resolution_percentage=100;S.render.filepath=str(P/'panoramas/exterior.jpg');bpy.ops.render.render(write_still=True);print('RENDER_READY exterior',flush=True)
 bpy.data.objects['DoorLeftPivot'].rotation_euler.z=-1.4;bpy.data.objects['DoorRightPivot'].rotation_euler.z=1.4;bpy.data.objects['CurtainLeft'].scale.y=.06;bpy.data.objects['CurtainRight'].scale.y=.06
 data.type='PANO';data.panorama_type='EQUIRECTANGULAR';S.render.resolution_x=2048;S.render.resolution_y=1024
 for r in layout['rooms']:
  p=r['center'];pose(p,[p[0],p[1],p[2]-1]);S.render.filepath=str(P/'panoramas'/f"{r['id']}.jpg");bpy.ops.render.render(write_still=True);print('RENDER_READY',r['id'],flush=True)
