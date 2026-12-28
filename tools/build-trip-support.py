"""CAD boundary-representation reconstruction of the 090-006-665 casting.
OEM photographs and manual 6-5 give the visual profile. Interface dimensions
are inherited from the existing distributor model; exterior dimensions estimated.
"""
import cadquery as cq
import numpy as np
from pathlib import Path
import base64, math
V=cq.Vector
# CAD is built in the rod frame. All three machining axes are parallel.
# The large bearing near face and the bumper pad remain registered to
# the original distributor bracket when transformed to world coordinates.
A=np.array([-1.,0,0.])
c=1/math.sqrt(1+.18**2); sn=.18*c
R=np.array([[c,0,sn],[0,1,0],[-sn,0,c]])
U=np.array([0,-1.,0]); N=np.cross(U,A)
p=np.array([9.5,52.5,21.11])
def local(q):return p+R.T@(np.asarray(q)-p)
bearing=local([35.22,33.7,24.5])
ear_center=local([27.725,37.5,19.95]); ear_near=ear_center[0]-6.85/2
ear_z=ear_center[2]
pad_base=local([48.2,40.5,21.2]); pad_axis=R.T@np.array([0,0,1.])
def cylinder(base,axis,r,l,fillet=0):
 s=cq.Solid.makeCylinder(r,l,V(*base),V(*axis))
 if fillet:
  try:s=s.fillet(fillet,[e for e in s.Edges() if e.geomType()=='CIRCLE'])
  except Exception:pass
 return s
def clean(s):return s.clean()
def fuse(a,b):
 s=clean(a.fuse(b));assert len(s.Solids())==1,('disconnected',len(s.Solids())); return s
def bevel(s,edges,r):
 try:return s.fillet(r,edges)
 except Exception as e:print('fillet skipped',r,str(e)[:100]);return s
# Simple, planar, constant-thickness casting web with two straight runs
# joined by the actual offset dogleg and curled terminal.
z=24.0; t=5.0
# Polygon follows the two straight edges of the web. The bends are real
# circular fillets, not intersecting smoothed boxes.
outline=[(45.7,36.2),(45.7,41.0),(42.5,45.7),(32.1,45.7),(26.6,51.3),
         (10.6,51.3),(7.0,54.7),(2.1,54.7),(2.1,49.8),(8.2,44.7),
         (23.9,44.7),(29.3,39.0),(39.1,39.0),(40.5,36.2)]
w=cq.Workplane('XY',origin=(0,0,z)).polyline(outline).close().extrude(t).val()
w=bevel(w,[e for e in w.Edges() if e.geomType()=='LINE' and abs((e.endPoint()-e.startPoint()).z)>4.9],2.0)
# Soft cast edge, while the entire top and bottom remain exactly planar.
w=bevel(w,[e for e in w.Edges() if abs(e.Center().z-z)<.01 or abs(e.Center().z-(z+t))<.01],.62)
large=cylinder(bearing,[1,0,0],7.55,10.38,.38)
small=cylinder(p,A,5.35,8.6,.38)
s=fuse(w,large);s=fuse(s,small)
# D-shaped central bolt eye, continuous broad root into web; analytic arc.
plane=cq.Plane(origin=(ear_near,0,0),xDir=(0,1,0),normal=(1,0,0))
ear=(cq.Workplane(plane).moveTo(32.45,ear_z)
 .threePointArc((37.5,ear_z-5.05),(42.55,ear_z)).lineTo(46.8,26.9)
 .lineTo(43.4,28.6).lineTo(35.0,26.4).close().extrude(6.85).val())
# Preserve the mounting faces and round only the casting edge.
ear=bevel(ear,[e for e in ear.Edges() if abs(e.Center().x-ear_near)<.01 or abs(e.Center().x-ear_near-6.85)<.01],.30)
s=fuse(s,ear)
# Cast-in stop pad, broad planar connection to back of larger boss.
pad=cylinder(pad_base,pad_axis,2.9,4.75,.25)
bridge=(cq.Workplane('XY',origin=(0,0,25.1)).polyline([(42.4,37.6),(47.0,37.6),(49.6,40.5),(47.0,43.2),(42.4,42.2)]).close().extrude(4.5).val())
bridge=bevel(bridge,[e for e in bridge.Edges() if e.geomType()=='LINE' and abs((e.endPoint()-e.startPoint()).z)>4],.8)
s=fuse(s,bridge);s=fuse(s,pad)
# Three exact bore channels, unchanged axes. Exposed end contains opposed slots.
bearingOD=.628*18.542/2
s=clean(s.cut(cylinder(bearing-np.array([3,0,0]),[1,0,0],bearingOD+.055,17),
 cylinder([ear_near-3,37.5,ear_z],[1,0,0],2.58,13),
 cylinder(bearing+np.array([9.53,0,0]),[1,0,0],6.14,2.0)))
# The bearing lip locks into the shallow counterbore and does not protrude.
s=clean(s.cut(cylinder(p-2*A,A,2.53,5.03)))
# Counterbore is a cylinder clipped by two flats, plus matching radial slots.
key=cylinder(p+3*A,A,3.35,8)
pl=cq.Plane(origin=V(*(p+3*A)),xDir=V(*U),normal=V(*A))
# Note local y points opposite N; the two flats and slots are symmetric.
flat=(cq.Workplane(pl).rect(15,5.98).extrude(8).val())
key=key.intersect(flat)
slotpl=cq.Plane(origin=V(*(p+6.6*A)),xDir=V(*U),normal=V(*A))
slot=cq.Workplane(slotpl).rect(12.4,2.24).extrude(4.4).val()
s=clean(s.cut(key,slot))
assert s.isValid() and len(s.Solids())==1
print('valid CAD solid:',s.Volume(),'faces',len(s.Faces()))
# Tessellate analytic faces individually and calculate face normals on surfaces.
# This keeps flat planes truly flat and smooth cylinders truly round, without
# interpolation across machined edges.
verts=[]; normals=[]; triangles=[]; lookup={}
for face in s.Faces():
 points,tri=face.tessellate(.055,.25)
 index=[]
 for v in points:
  xyz=np.array(v.toTuple()); n=np.array(face.normalAt(v).toTuple());n/=np.linalg.norm(n)
  k=tuple(np.rint(xyz*100).astype(int))+tuple(np.rint(n*127).astype(int))
  if k not in lookup:
   lookup[k]=len(verts);verts.append(xyz);normals.append(n)
  index.append(lookup[k])
 for tri0 in tri:
  a,b,c=[index[i] for i in tri0]
  if a==b or b==c or a==c:continue
  if np.dot(np.cross(verts[b]-verts[a],verts[c]-verts[a]),normals[a]+normals[b]+normals[c])<0:b,c=c,b
  triangles.append((a,b,c))
verts=np.array(verts);normals=np.array(normals);triangles=np.array(triangles)
print('raw vertex count',len(verts));assert len(verts)<65535
q=np.empty((len(verts),9),dtype=np.uint8)
q[:,:6]=np.rint(verts*100).astype('<i2').view('u1').reshape(-1,6)
q[:,6:]=np.rint(normals*127).astype('i1').view('u1')
data=base64.b64encode(q.tobytes()+triangles.astype('<u2').tobytes()).decode()
Path('trip-cast-data.json').write_text(f'[{len(verts)},"{data}"]')
np.savez('trip-cast-mesh.npz',verts=verts,normals=normals,faces=triangles)
cq.exporters.export(s,'trip-support.step')
print('vertices',len(verts),'triangles',len(triangles),'base64',len(data))
