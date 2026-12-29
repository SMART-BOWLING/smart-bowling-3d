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
anchor=np.array([9.5,52.5,21.11])
def local(q):return anchor+R.T@(np.asarray(q)-anchor)
# Photo proportions: the casting's long span and spacing of the three
# eyes were too short. Keep the big pivot and pad on their existing
# bracket; move the rod socket down the rod axis, not off-axis.
rod_extension=20.0
ear_shift=np.array([-9.0,3.0,-1.2])
p=anchor+np.array([-rod_extension,0,0])
bearing=local([35.22,33.7,24.5])
ear_center=local([27.725,37.5,19.95])+ear_shift; ear_near=ear_center[0]-6.85/2
ear_z=ear_center[2]; ear_y=ear_center[1]
pad_base=local([46.4,46.0,21.2]); pad_axis=R.T@np.array([0,0,1.])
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
 try:
  f=s.fillet(r,edges);return f if f.isValid() else s
 except Exception as e:print('fillet skipped',r,str(e)[:100]);return s
# Simple, planar, constant-thickness casting web with two straight runs
# joined by the actual offset dogleg and curled terminal.
z=24.0; t=5.0
# Polygon follows the two straight edges of the web. The bends are real
# circular fillets, not intersecting smoothed boxes.
outline=[(45.7,36.2),(45.7,41.0),(42.5,45.7),(23.1,45.7),(17.6,51.3),
         (-9.4,51.3),(-13.0,54.7),(-17.9,54.7),(-17.9,49.8),(-11.8,44.7),
         (14.9,44.7),(20.3,39.0),(39.1,39.0),(40.5,36.2)]
w=cq.Workplane('XY',origin=(0,0,z)).polyline(outline).close().extrude(t).val()
w=bevel(w,[e for e in w.Edges() if e.geomType()=='LINE' and abs((e.endPoint()-e.startPoint()).z)>4.9],2.0)
# Soft cast edge, while the entire top and bottom remain exactly planar.
w=bevel(w,[e for e in w.Edges() if abs(e.Center().z-z)<.01 or abs(e.Center().z-(z+t))<.01],.62)
# Broad casting has a genuine offset in height as well as in plan.
# Keep both runs planar/parallel; shear only the narrow central return.
def slab(x0,x1):
 return cq.Workplane('XY').box(x1-x0,100,100).translate(((x0+x1)/2,40,25)).val()
lo_x,hi_x=17.,25.
raise_z=10.3
k=raise_z/(hi_x-lo_x)
low=w.intersect(slab(-30,lo_x))
mid=w.intersect(slab(lo_x,hi_x)).transformGeometry(cq.Matrix([[1,0,0,0],[0,1,0,0],[k,0,1,-k*lo_x],[0,0,0,1]]))
high=w.intersect(slab(hi_x,60)).translate((0,0,raise_z))
w=fuse(fuse(low,mid),high)
w=bevel(w,[e for e in w.Edges() if min(abs(e.Center().x-lo_x),abs(e.Center().x-hi_x))<.03 and e.Length()>1],.8)
assert w.isValid()
large=cylinder(bearing,[1,0,0],7.55,10.38,.38)
small=cylinder(p,A,5.35,8.6,.38)
connect=(cq.Workplane('XY',origin=(0,0,29)).polyline([(38.0,36.5),(43.8,36.5),(44.6,41.2),(39.1,42.4)]).close().extrude(7.2).val())
connect=bevel(connect,[e for e in connect.Edges() if e.geomType()=='LINE' and abs((e.endPoint()-e.startPoint()).z)>6.9],.8)
s=fuse(w,connect);s=fuse(s,large);s=fuse(s,small)
# D-shaped central bolt eye, continuous broad root into web; analytic arc.
# The middle lug is a long integral tapered eye, not a stub cylinder.
plane=cq.Plane(origin=(ear_near,0,0),xDir=(0,1,0),normal=(1,0,0))
ear=(cq.Workplane(plane).moveTo(ear_y-5.05,ear_z)
 .threePointArc((ear_y,ear_z-5.05),(ear_y+5.05,ear_z))
 .lineTo(48.0,29.4).lineTo(45.9,31.3).lineTo(39.1,31.3)
 .lineTo(ear_y-4.3,ear_z+3.5).close().extrude(6.85).val())
# Preserve the mounting faces and round only the casting edge.
ear=bevel(ear,[e for e in ear.Edges() if abs(e.Center().x-ear_near)<.01 or abs(e.Center().x-ear_near-6.85)<.01],.30)
s=fuse(s,ear)
# Cast-in stop pad, broad planar connection to back of larger boss.
pad=cylinder(pad_base,pad_axis,3.8,4.75,.35)
bridge=(cq.Workplane('XY',origin=(0,0,28.0)).polyline([(39.5,38.0),(43.6,38.0),(46.2,41.8),(46.2,47.0),(39.5,46.5),(39.5,43.0)]).close().extrude(9.5).val())
bridge=bevel(bridge,[e for e in bridge.Edges() if e.geomType()=='LINE' and abs((e.endPoint()-e.startPoint()).z)>4],.8)
s=fuse(s,bridge);s=fuse(s,pad)
# Three exact bore channels, unchanged axes. Exposed end contains opposed slots.
bearingOD=.628*18.542/2
s=clean(s.cut(cylinder(bearing-np.array([3,0,0]),[1,0,0],bearingOD+.055,17),
 cylinder([ear_near-3,ear_y,ear_z],[1,0,0],2.58,13),
 cylinder(bearing+np.array([9.53,0,0]),[1,0,0],6.14,2.0)))
# The bearing lip locks into the shallow counterbore and does not protrude.
s=clean(s.cut(cylinder(p-2*A,A,2.53,5.03)))
# Counterbore is a cylinder clipped by two flats, plus matching radial slots.
key=cylinder(p+3*A,A,3.35,8)
pl=cq.Plane(origin=V(*(p+3*A)),xDir=V(*U),normal=V(*A))
# Note local y points opposite N; the two flats and slots are symmetric.
flat=(cq.Workplane(pl).rect(15,5.98).extrude(8).val())
key=key.intersect(flat)
slotpl=cq.Plane(origin=V(*(p+7.15*A)),xDir=V(*U),normal=V(*A))
slot=cq.Workplane(slotpl).rect(12.4,2.05).extrude(3.85).val()
s=clean(s.cut(key,slot))
stock=cq.Workplane('XY').box(30,20,40).translate((-20,67.25,25)).val()
s=clean(s.cut(stock))
# Dress the back edge of the pivot boss outside the bearing bore to
# remove the last contact with the stamped mounting flange.
clear=(cq.Workplane('XY').box(2.0,2.2,3.2).edges().fillet(.25).translate(tuple(local([34.3,40.0,21.0]))).val())
s=clean(s.cut(clear))
# The forked plate seats against the machined middle lug. Trim the
# protruding web shoulder on that same plane, not the plate or the bore.
blade_relief=cq.Workplane('XY').box(ear_near-10.5+0.075,7.4,6.8).translate(((ear_near+10.5+.075)/2,46,27.4)).val()
s=clean(s.cut(blade_relief))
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
