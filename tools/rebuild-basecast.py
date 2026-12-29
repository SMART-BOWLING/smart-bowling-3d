import numpy as np,math,json,base64,struct,sys
from pathlib import Path
sys.path.insert(0,'/tmp/castdeps')
import manifold3d as M
D=Path('.')
S=18.542; near=63.;far=143.;py=103.;cam=np.array([100.,-60.]);arm=np.array([178.,-155.]);cn=80.6515;cf=121.;cm=(cn+cf)/2
T=1.375*S/2;G=1.461*S/2;gw=.056*S;go=4.2+.050*S/2;shaftR=.625*S/2
cupR=1.50*S/2+.055;pivotClear=1.25*S/2+.30;pivotL=S;ringZ=-145.4;rt=.078*S;rgw=.086*S;throat=2.125*S/2;gR=2.251*S/2
stackBottom=ringZ+rt/2+.03;stackTop=stackBottom+2*1.4+.08*S;pocket=stackTop+.03;llo=pocket+.03;lhi=llo+pivotL;uhi=-62.55;ulo=uhi-pivotL
a=np.deg2rad(19);c=np.cos(a);ss=np.sin(a);origin=np.array([102.,120.,-100.]);axial=np.array([c,0,ss]);normal=np.array([-ss,0,c]);lateral=np.array([0,-1,0]);R=np.column_stack([lateral,normal,axial])
def cs(poly):
 p=np.asarray(poly,float)
 if np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))<0:p=p[::-1]
 return M.CrossSection([p])
def roundpoly(P,r=2.,steps=9):
 P=np.asarray(P,float);out=[]
 if np.linalg.norm(P[0]-P[-1])<1e-7:P=P[:-1]
 for i,p in enumerate(P):
  A=P[i-1];B=P[(i+1)%len(P)];a=np.linalg.norm(A-p);b=np.linalg.norm(B-p)
  if min(a,b)<1e-9:continue
  t=min(r,a*.38,b*.38);L=p+(A-p)*t/a;Rr=p+(B-p)*t/b
  for k in range(steps+1):
   u=k/steps;out.append((1-u)**2*L+2*u*(1-u)*p+u*u*Rr)
 return np.array(out)
def extrude_xz(P,y0,y1):return cs(P).extrude(y1-y0).rotate((90,0,0)).translate((0,y1,0))
def extrude_yz(P,x0,x1):return cs(P).extrude(x1-x0).transform(np.array([[0,0,1,x0],[1,0,0,0],[0,1,0,0]],float))
def extrude_xy(P,z0,z1):return cs(P).extrude(z1-z0).translate((0,0,z0))
def cyl(axis,p,lo,hi,r0,r1=None,n=96):
 o=M.Manifold.cylinder(hi-lo,r0,r0 if r1 is None else r1,n)
 if axis=='y':return o.rotate((-90,0,0)).translate((p[0],lo,p[1]))
 if axis=='z':return o.translate((p[0],p[1],lo))
 if axis=='tube':return o.transform(np.c_[R,origin+axial*lo])
 if axis=='x':return o.rotate((0,90,0)).translate((lo,p[0],p[1]))
def rev(axis,p,profile):
 P=np.asarray(profile,float);z0=P[:,1].min();P[:,1]-=z0;m=cs(P).revolve(120)
 if axis=='y':return m.rotate((-90,0,0)).translate((p[0],z0,p[1]))
 if axis=='z':return m.translate((p[0],p[1],z0))
 if axis=='tube':return m.transform(np.c_[R,origin+axial*z0])
def boss(axis,p,lo,hi,r,bevel=.7):return rev(axis,p,[(0,lo),(r-bevel,lo),(r,lo+bevel),(r,hi-bevel),(r-bevel,hi),(0,hi)])
def union(objs):return M.Manifold.batch_boolean(objs,M.OpType.Add)
def smoothpath(path):
 p=np.array(path,float);out=[]
 for i in range(len(p)-1):
  a=p[max(0,i-1)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
  for t in np.linspace(0,1,8,endpoint=False):out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
 out.append(p[-1]);return out
def raised_rib(path,y,side,width=4.2):
 ribs=[];path=smoothpath(path)
 for j in range(len(path)-1):
  pts=[]
  for i in [j,j+1]:
   x,z,h=path[i];h=min(h,5.55);b=width/2
   for yy,rad in [(y+side*2.4,b),(y+side*max(2.45,h-.45),b-.22),(y+side*h,b-.72)]:
    for a in np.linspace(0,2*np.pi,16,endpoint=False):pts.append([x+rad*np.cos(a),yy,z+rad*np.sin(a)])
  ribs.append(M.Manifold.hull_points(np.array(pts)))
 return union(ribs)
parts=[];holes=[]
P=roundpoly([[-16.6,-48],[-17.0,-31],[-17.2,-17],[-20.1,-17],[-24.8,-9.2],[-42.7,16.0],[-53.9,29.5],[-55,37.1],[-50.0,39.8],[-45.0,40.1],[-30.8,40.3],[-25.5,40.8],[-21.7,37.8],[-18.7,30.4],[-11.6,23.1],[-4.0,20.5],[4.0,20.8],[12.0,24.5],[22.5,35.5],[32.0,47.2],[35.0,51.2],[40.0,51.8],[45.4,49.3],[47.0,44.2],[41.0,35.5],[31.0,17.5],[22.5,-2.0],[18.5,-17.5],[17.1,-31],[16.6,-48]],2.4)
for y in [near,far]:
 base=extrude_xz(P,y-2.65,y+2.65);pf=cs(P);inner=pf.offset(-2.8,M.JoinType.Round,2,32)
 full=pf.extrude(10.1).rotate((90,0,0)).translate((0,y+5.05,0))
 lower=full-M.Manifold.cube((200,30,100),False).translate((-100,y-15,-9))
 def blend_lower(V,y=y):
  V=np.array(V,copy=True);q=np.clip((V[:,2]+30)/21,0,1);q=q*q*(3-2*q);V[:,1]=y+(V[:,1]-y)*(1-(1-2.65/5.05)*q);return V
 base=union([base,lower.refine_to_length(3.).warp_batch(blend_lower)])
 rim=(pf-inner).extrude(10.1).rotate((90,0,0)).translate((0,y+5.05,0));rim=rim-M.Manifold.cube((200,30,100),False).translate((-100,y-15,-109))
 def blend_rim(V,y=y):
  V=np.array(V,copy=True);q=np.clip((V[:,2]+9)/13,0,1);q=q*q*(3-2*q);V[:,1]=y+(V[:,1]-y)*(2.65/5.05+(1-2.65/5.05)*q);return V
 rim=rim.refine_to_length(3.).warp_batch(blend_rim)
 knuckle=extrude_xz(roundpoly([[-1.6,14.6],[1.6,14.6],[1.6,20.8],[-1.6,20.8]],.65),y-5.05,y+5.05)
 parts.extend([base,rim,knuckle,boss('y',(0,0),y-7.8,y+7.8,16.2,.45)])
 for side in [-1,1]:
  parts.append(raised_rib([(-49,31,5.7),(-40,18,5.9),(-29,3,5.9),(-19,-11,5.7),(-15,-17,5.3),(-14.5,-29,4.95)],y,side,3.8))
  parts.append(raised_rib([(40,43,5.7),(34,30,5.8),(26,17,5.9),(19,5,5.8),(15,-11,5.5),(14,-29,4.95)],y,side,3.5))
  parts.append(raised_rib([(-46,37,5.55),(-35,37.8,5.6),(-27,37.5,5.6)],y,side,3.0))
  parts.append(raised_rib([(-21,32,5.7),(-16,25.2,5.8),(-7,21.6,5.8),(2,21.8,5.8),(10,24.6,5.7),(21,35.4,5.7),(32,47.1,5.7)],y,side,2.9))
 holes.append(cyl('y',(0,0),y-9,y+9,T,n=128))
 for side in [-1,1]:
  gy=y+side*go;holes.append(cyl('y',(0,0),gy-gw/2,gy+gw/2,G,n=128))
 for x,z in [(-49,34),(-25,35),(40,46)]:
  lo=135.5 if x==40 and y==far else y-5.6;hi=70.5 if x==40 and y==near else y+5.6
  parts.append(boss('y',(x,z),lo,hi,5.6,.48));holes.append(cyl('y',(x,z),lo-2,hi+2,3.3,n=72))
u0=near-5.05;u1=far+5.05
U=roundpoly([[u0,-35],[u0,-54],[u0+2,-64],[u0+7,-73],[u0+15,-78],[u0+25,-81],[u1-25,-81],[u1-15,-78],[u1-7,-73],[u1-2,-64],[u1,-54],[u1,-35],[far-5.05,-35],[far-5.05,-53],[far-7,-59],[far-12,-62],[far-20,-63],[near+20,-63],[near+12,-62],[near+7,-59],[near+5.05,-53],[near+5.05,-35]],4.)
parts.append(extrude_yz(U,-16.6,16.6))
for ctr in [cam,arm]:
 parts.append(boss('y',ctr,cn-6.35,cf+6.35,17,.85));holes.append(cyl('y',ctr,cn-8,cf+8,T,n=128))
 for gy in [cn-go,cf+go]:holes.append(cyl('y',ctr,gy-gw/2,gy+gw/2,G,n=128))
def beam(stations):
 result=[]
 for j in range(len(stations)-1):
  for region in [0,1,2]:
   pts=[]
   for i in [j,j+1]:
    x,z,y,d,w,web,fl=stations[i];P=np.array([x,z]);prev=np.array(stations[max(0,i-1)][:2]);nxt=np.array(stations[min(len(stations)-1,i+1)][:2]);A=(nxt-prev)/np.linalg.norm(nxt-prev);N=np.array([-A[1],A[0]])
    if region==0:dlo,dhi=-d/2,-d/2+fl;bw=w/2
    elif region==1:dlo,dhi=d/2-fl,d/2;bw=w/2
    else:dlo,dhi=-d/2+.45*fl,d/2-.45*fl;bw=web/2
    for dy,dn in roundpoly([[-bw,dlo],[bw,dlo],[bw,dhi],[-bw,dhi]],.65,5):
     for dl in [-.25,.25]:pts.append([P[0]+N[0]*dn+A[0]*dl,y+dy,P[1]+N[1]*dn+A[1]*dl])
   result.append(M.Manifold.hull_points(np.array(pts)))
 return union(result)
# USER CORRECTIONS: straight upper run with a short cast shoulder;
# lower long I web is slimmer across shaft direction.
parts.append(beam([(106.5,-67.9,cm,31.8,34,8.3,4.8),(117,-80,cm,32,33,8.3,4.8),(143,-112,cm,31,33,8.3,4.7),(163,-137,cm,30,33,8.3,4.7),(171.5,-147.1,cm,30.5,34,8.3,4.7)]))
parts.append(beam([(13,-12,63,20,12.,6.5,3.8),(20,-24,63,20,12.4,6.7,3.8),(31,-33,64,21,13.,7.,4.),(92,-56,85,21,13.,7.5,4.1)]))
parts.append(beam([(7,-86,py,26,46,8.5,4.6),(38,-81,py,25,44,9,4.6),(67,-72,cm,27,43,9,4.7),(100,-60,cm,27,46,10,4.8)]))
parts.append(rev('z',(-2,py),[(0,-137),(18.3,-137),(19.3,-136),(19.3,-80),(19.,-71),(18.6,-62.45),(0,-62.45)]))
parts.append(rev('z',(-2,py),[(0,-146.9),(22.5,-146.9),(23.2,-146.2),(23.2,-140.8),(22.9,-140.2),(21.3,-139.6),(21.1,-139.2),(21.1,-136.7),(20.5,-136.1),(19.3,-135.),(19.3,-134.5),(0,-134.5)]))
parts.append(cyl('z',(-2,py),-81,-67,19.3,18.4,96))
holes.extend([cyl('z',(-2,py),ulo-.05,-54.5,cupR,n=128),cyl('z',(-2,py),lhi-.05,ulo+.05,pivotClear,n=128),cyl('z',(-2,py),pocket-.01,lhi+.05,cupR,n=128),cyl('z',(-2,py),-148,pocket+.02,throat,n=160),cyl('z',(-2,py),ringZ-rgw/2,ringZ+rgw/2,gR,n=160)])
parts.append(boss('y',(-7,-128),py-48,py-15,9,.55));parts.append(extrude_yz(roundpoly([[py-34,-124],[py-28,-120],[py-17,-113.8],[py-12,-121],[py-15,-135],[py-29,-136]],2.4),-13,-1));holes.append(cyl('y',(-7,-128),py-49,py-15+.25,5.87,n=96))
parts.append(boss('tube',(0,0),0,66,15.7,.65))
parts.append(extrude_xz(roundpoly([[94,-75],[108,-73],[125,-80],[125,-96],[116,-106],[100,-101],[93,-88]],3.2),cf-16,cf+5))
# Open the previously blind opposite end. The previous solid is clear
# beyond s=-5; cut only along the actual tube axis, not other cast areas.
holes.append(cyl('tube',(0,0),-6,67,1.*S/2+.12,n=128))
# Small inner chamfer at both actual exposed ends.
holes.append(cyl('tube',(0,0),-.55,.6,S/2+.55,S/2+.12,n=128))
holes.append(cyl('tube',(0,0),65.45,66.35,S/2+.12,S/2+.55,n=128))
for h in [16,58]:
 C=origin+axial*h;rr=.375*S/2+.06+.10;holes.append(cyl('y',(C[0],C[2]),120-18,120+18,rr,n=96))
tab=roundpoly([[-12,py+8],[8,py+8],[9,py+24],[6,py+35],[3,py+39],[-6,py+39],[-11,py+31],[-13,py+21]],2.2)
parts.append(extrude_xy(tab,-103,-99.4));holes.append(cyl('z',(-2,py+33),-104,-98.5,3.55,n=72))
holes.append(cyl('y',(0,0),103-28.5-.08,103+28.5+.08,54.82,n=144))
body=union(parts)-union(holes);print('body',body.status(),body.volume(),body.num_tri(),len(body.decompose()),body.genus())
assert len(body.decompose())==1
tests={}
def check(k,o):
 hit=body^o;tests[k]=0 if hit.is_empty() else hit.volume()
for y in [near,far]:check('main bearing '+str(y),cyl('y',(0,0),y-4.2,y+4.2,12.65,n=128))
for label,ctr in [('cam',cam),('arm',arm)]:
 for y in [cn,cf]:check(label+' bearing '+str(y),cyl('y',ctr,y-4.2,y+4.2,12.65,n=128))
 check(label+' axle',cyl('y',ctr,cn-10,cf+10,shaftR,n=96))
check('main shaft',cyl('y',(0,0),near-20,far+20,shaftR,n=96));check('lower needle cup',cyl('z',(-2,py),llo,lhi,cupR-.055,n=128));check('upper closed needle cup',cyl('z',(-2,py),ulo,uhi,cupR-.055,n=128));check('pivot shaft',cyl('z',(-2,py),-148,ulo-.08,1.25*S/2,n=128));check('tube',cyl('tube',(0,0),2.5,2.5+19.5*S,S/2,n=128))
check('through channel',cyl('tube',(0,0),-5.1,66.9,S/2+.08,n=128))
for h in [16,58]:
 C=origin+axial*h;check('pin '+str(h),cyl('y',(C[0],C[2]),120-1.75*S/2,120+1.75*S/2,.375*S/2,n=96))
check('pulley',cyl('y',(0,0),103-28.5,103+28.5,54.76,n=144))
for y in [near,far]:
 for x,z in [(-49,34),(-25,35),(40,46)]:check(f'fork screw {x} {y}',cyl('y',(x,z),y-8,y+8,.25*S/2,n=72))
check('spring post',cyl('z',(-2,py+33),-106.5,-85.5,3.48,n=72))
print('intersections',tests);assert max(tests.values())<.01
body=body.mirror((1,0,0));mesh=body.calculate_normals(36).to_mesh();V=np.asarray(mesh.vert_properties,dtype=np.float32);F=np.asarray(mesh.tri_verts)
out=np.empty((len(F),3,9),np.float32);out[:,:,:6]=V[F,:6];out[:,:,6:]=[.67,.69,.70];C=out[:,:,:3].mean(1);N=out[:,:,3:6].mean(1);mat=np.zeros(len(out),np.uint8)
for x,z,ends in [(0,0,[near-7.8,near+7.8,far-7.8,far+7.8]),(-100,-60,[cn-6.35,cf+6.35]),(-178,-155,[cn-6.35,cf+6.35])]:
 Rr=np.hypot(C[:,0]-x,C[:,2]-z);dist=np.min(np.abs(C[:,1,None]-np.array(ends)[None,:]),axis=1);mat[(Rr<17.4)&(dist<.36)&(np.abs(N[:,1])>.7)]=1
C0=C.copy();C0[:,0]*=-1;Dq=C0-origin;line=Dq@axial;rad=np.linalg.norm(Dq-line[:,None]*axial,axis=1)
mat[(((line>65.45)&(line<66.15))|((line>-.55)&(line<.35)))&(rad<15.8)]=1;mat[(line>-.4)&(line<66)&(np.abs(rad-(S/2+.12))<.16)]=2
out[mat==1,:,6:]=[.76,.77,.78];out[mat==2,:,6:]=[.56,.58,.59];out.reshape(-1,9).astype('<f4').tofile('new.f32')
Q=np.empty((len(V),6),np.int16);Q[:,:3]=np.rint(V[:,:3]*100).astype(np.int16);Q[:,3:6]=np.rint(np.clip(V[:,3:6],-1,1)*32767).astype(np.int16)
assert len(V)<65536
pack=struct.pack('<II',len(V),len(F))+Q.astype('<i2').tobytes()+F.astype('<u2').tobytes()+mat.tobytes()
Path('new.b64').write_text(base64.b64encode(pack).decode());print('packed',len(pack),len(V),len(F),'b64',len(base64.b64encode(pack)))
