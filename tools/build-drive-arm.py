"""Visual reconstruction of 070-006-052 from OEM photos, diagram 6-3,
and XLi EDGE distributor video 00:50–01:00 / 10:27–10:33.
Builds joined casting, not disconnected slabs. Not production tolerances.
"""
from pathlib import Path
import cadquery as cq, numpy as np, math, struct, base64, json, sys
V=cq.Vector
P=np.array([7.,-128.]); F=np.array([-148.,-116.]); E=np.array([-4.,-73.])
Y0=-22.;Y1=17.7
def axes(Q):
 u=Q-P;L=np.linalg.norm(u);u/=L;v=np.array([-u[1],u[0]])
 return u,v,L
def pt(a,b,t,u,v):
 q=P+a*u+b*v
 return V(float(q[0]),float(q[1]),t)
u,v,L=axes(F)
# Cylindrical bored casting with machined edge breaks; bore and bearing
# seats remain exactly on the established shaft axis.
hub=(cq.Workplane('XY').center(*P).circle(16.9).extrude(Y1-Y0).translate((0,0,Y0)))
try:hub=hub.edges('%Circle').chamfer(.55)
except Exception:pass
hub=hub.val()
# A continuous tapering channel with cast filleted cross-section: broad
# at the hub mouth, narrow at the follower. Open/recessed web faces -Y.
def long_section(a,w,lo,hi,d):
 r=min(2.0,w*.19);k=min(.7,w*.09);half=w/2
 # same vertex count at each loft station; tapered open cast channel
 coords=[(-half+k,lo),(-half+r,lo),(-half+r+.55,lo+d),
         (half-r-.55,lo+d),(half-r,lo),(half-k,lo),
         (half,lo+k),(half,hi-k),(half-k,hi),
         (-half+k,hi),(-half,hi-k),(-half,lo+k)]
 return cq.Wire.makePolygon([pt(a,b,t,u,v) for b,t in coords],close=True)
sections=[(3,26,-20.6,-5.8,3.0),(14,25.0,-20.3,-6.0,3.1),
          (29,23.1,-18.2,-5.0,3.0),(65,18.0,-13.8,-3.1,2.6),
          (105,12.8,-8.8,-.5,1.8),(137,9.0,-4.5,2.2,.8),
          (L-1.5,8.5,-3.0,3.0,.26)]
long=cq.Solid.makeLoft([long_section(*s) for s in sections],True)
# Rounded follower eye is an integral boss with a straight clearance bore.
eye=cq.Workplane('XY').center(*F).circle(4.85).extrude(6).translate((0,0,-3))
try:eye=eye.edges('%Circle').fillet(.42)
except Exception:pass
eye=eye.val()
# Opposite end short crescent arm: actual profile from video close-up.
# Continuous web with raised outside/inside rim, not a straight link tab.
u2,v2,M=axes(E)
def q(a,b):return (float((P+a*u2+b*v2)[0]),float((P+a*u2+b*v2)[1]))
def wp_curve(points,depth,base):
 w=cq.Workplane('XY').moveTo(*q(*points[0]))
 for typ,ps in points[1:]:
  if typ=='s':w=w.spline([q(*p) for p in ps],includeCurrent=True)
  elif typ=='a':w=w.threePointArc(q(*ps[0]),q(*ps[1]))
  else:w=w.lineTo(*q(*ps[0]))
 return w.close().extrude(depth).translate((0,0,base)).val()
short_outline=[(-5,-10),('s',[(1,-18),(12,-24),(25,-21),(39,-12),(M-3,-6)]),
 ('a',[(M+6.4,0),(M-3,6)]),('s',[(M-14,5),(M-24,3),(22,5),(13,10),(4,14),(-5,13)])]
short=wp_curve(short_outline,10.0,7.7)
try:short=cq.Workplane(obj=short).edges("not |Z").fillet(.38).val()
except Exception:pass
# Pocket is offset from both curved rims and excludes the terminal boss.
pocket_outline=[(4,-11),('s',[(10,-18),(20,-19),(30,-15),(40,-8),(M-9,-3)]),
 ('a',[(M-7.7,0),(M-9,3.0)]),('s',[(M-19,1.9),(28,0),(20,3.5),(12,7.5),(5,8.5)])]
pocket=wp_curve(pocket_outline,5.7,7.35)
try:short=short.cut(pocket).clean()
except Exception:pass
# Integral rounded short eye. The rod link seats on its far face.
short_eye=cq.Workplane('XY').center(*E).circle(6.35).extrude(10).translate((0,0,7.7))
try:short_eye=short_eye.edges('%Circle').fillet(.55)
except Exception:pass
shape=hub.fuse(long,eye,short,short_eye.val()).clean()
print("solids",len(shape.Solids()),"volume",round(shape.Volume(),1),flush=True)
assert len(shape.Solids())==1,'casting must be connected'
# Actual two bearing seats, two snap-ring grooves and chamfered through bore.
bore=cq.Workplane('XY').center(*P).circle(12.76).extrude(42).translate((0,0,-23)).val()
for a,b in [(-21.0,-19.98),(15.6,16.7)]:
 bore=bore.fuse(cq.Workplane('XY').center(*P).circle(13.54).extrude(b-a).translate((0,0,a)).val())
# conical entrance chamfers
for base,r1,r2,h in [(Y0,12.94,12.76,.3),(Y1-.24,12.76,12.94,.24)]:
 bore=bore.fuse(cq.Solid.makeCone(r1,r2,h,V(float(P[0]),float(P[1]),base),V(0,0,1)))
shape=shape.cut(bore)
shape=shape.cut(cq.Workplane('XY').center(*F).circle(2.5).extrude(20).translate((0,0,-8)).val(),
                cq.Workplane('XY').center(*E).circle(3.3).extrude(20).translate((0,0,3)).val()).clean()
assert shape.isValid(),'CAD geometry invalid'
assert len(shape.Solids())==1
# Face-wise normals: rounded cast surfaces remain smooth, broad seats flat.
verts=[];idx=[];lookup={}
def emit(p,n):
 # CAD (x,z,y)->viewer(x,y,z); reflection is handled by winding.
 row=tuple(round(float(a)*100) for a in (p[0],p[2],p[1]))+tuple(round(float(a)*127) for a in (n[0],n[2],n[1]))
 if row not in lookup:lookup[row]=len(verts);verts.append(row)
 return lookup[row]
for f in shape.Faces():
 vs,tris=f.tessellate(.14,.24)
 ps=[np.array(p.toTuple()) for p in vs]
 ns=[np.array(f.normalAt(p).toTuple()) for p in vs]
 for t in tris:
  a,b,c=t
  cross=np.cross(ps[b]-ps[a],ps[c]-ps[a])
  if np.linalg.norm(cross)<1e-7:continue
  # Coordinate reflection swaps normals' winding.
  if np.dot(cross,ns[a]+ns[b]+ns[c])>0:b,c=c,b
  ids=[emit(ps[i],ns[i]) for i in (a,b,c)]
  if len(set(ids))==3:idx.extend(ids)
assert len(verts)<65536
data=b''.join(struct.pack('<hhhbbb',*r) for r in verts)+struct.pack('<'+'H'*len(idx),*idx)
print('mesh',len(verts),len(idx)//3,len(data),flush=True)
p=Path(sys.argv[1]);s=p.read_text()
a=s.index('// Outer lateral drive arm:');b=s.index("dcAdd('drivearmcast'",a)
block='''// Outer lateral drive arm 070006052: one cast body reconstructed from
// official part/assembly photos, diagram 6-3 and video 00:55, 10:27–10:33.
// Long recessed web near outer hub mouth, crescent short arm on the opposite
// end; 1.375-inch bearing seats unchanged. Eye centres follow the same cam
// track and the safety-link bracket. Source build: tools/build-drive-arm.py.
const dcDrivePivot=[7,-128],dcDriveFollower=[-148,-116],dcDriveLink=[-4,-73],dcDriveY0=-22,dcDriveY1=17.7;
const driveArmData='''+json.dumps([len(verts),base64.b64encode(data).decode()],separators=(',',':'))+''';
const dcDriveBody=(()=>{
 const [count,encoded]=driveArmData,alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
 let b=0,bits=0,n=0;
 for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
 const view=new DataView(bytes.buffer),verts=[];
 for(let k=0;k<count;k++){
  const j=k*9,pos=[view.getInt16(j,true)/100,view.getInt16(j+2,true)/100,view.getInt16(j+4,true)/100],
   normal=unit([view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127]);
  verts.push([...pos,...normal,...dcSteel]);
 }
 const B=[];for(let j=count*9;j<n;j+=2)B.push(...verts[view.getUint16(j,true)]);
 return B;
})();
'''
s=s[:a]+block+s[b:]
# Place existing matching follower and short-arm connection on their new seats.
# No new duplicate hardware and no changes to the cam or support geometry.
s=s.replace('const dcLinkA=[dcDriveLink[0],-2,dcDriveLink[1]]','const dcLinkA=[dcDriveLink[0],24.55,dcDriveLink[1]]')
s=s.replace('dcTube(dcRod,...dcDriveLink,-6,7.5,5.7,3.32,dcMach,.27);','dcTube(dcRod,...dcDriveLink,17.8,31.3,5.7,3.32,dcMach,.27);')
s=s.replace('const dcRodTab=roundContour([[-7,-109],[8,-105],[15,-92],[10,-88],[3,-91],[-2,-98]],1.4);','const dcRodTab=roundContour([[-7,-109],[8,-105],[15,-92],[10,-88],[3,-91],[-2,-98]].map(([x,z])=>[x-2,z+27]),1.4);')
s=s.replace('dcRoundPlate(dcRod,dcRodTab,[[7,-96,2.5]],5.0,7.3,dcSteel,.14);','dcRoundPlate(dcRod,dcRodTab,[[5,-69,2.5]],28.8,31.1,dcSteel,.14);')
p.write_text(s)
