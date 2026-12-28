"""Visual reconstruction from OEM casting and assembled photographs (manual 6-5).
All mating axes are inherited from the distributor model; unmeasured exterior proportions are estimates.
"""
import base64, numpy as np, vtk
from vtk.util.numpy_support import numpy_to_vtk,vtk_to_numpy
from pathlib import Path
h=.22
lo=np.array([-7.,23.,10.]); hi=np.array([55.,62.,36.])
dims=np.ceil((hi-lo)/h).astype(int)+1
X,Y,Z=np.ogrid[lo[0]:lo[0]+dims[0]*h:h,lo[1]:lo[1]+dims[1]*h:h,lo[2]:lo[2]+dims[2]*h:h]
X=X[:dims[0]].astype('f'); Y=Y[:,:dims[1]].astype('f'); Z=Z[:,:,:dims[2]].astype('f')
def dot(c,a): return (X-c[0])*a[0]+(Y-c[1])*a[1]+(Z-c[2])*a[2]
def norm(v): return v/np.linalg.norm(v)
def boxdist(*q):
    return np.sqrt(sum(np.maximum(x,0)**2 for x in q))+np.minimum(np.maximum.reduce(np.broadcast_arrays(*q)),0)
def box(c,half,axes=np.eye(3),r=.6):
    return boxdist(*[abs(dot(c,a))-b+r for a,b in zip(axes,half)])-r
def cyl(c,a,L,R,r=.35):
    a=norm(a); t=dot(c,a)
    d=np.sqrt(np.maximum((X-c[0])**2+(Y-c[1])**2+(Z-c[2])**2-t*t,0))
    return boxdist(d-R+r,abs(t-L/2)-L/2+r)-r
def union(a,b,k=.75):
    if k==0:return np.minimum(a,b)
    w=np.maximum(k-abs(a-b),0)/k
    return np.minimum(a,b)-w*w*k*.25
def web(a,b,w=6.0,t=4.9):
    a,b=np.array(a),np.array(b); d=norm(b-a); side=norm(np.cross([0,0,1],d)); up=np.cross(d,side)
    return box((a+b)/2,[np.linalg.norm(b-a)/2+1.0,w/2,t/2],[d,side,up],.87)
A=norm(np.array([-1.,0,.18])); U=np.array([0,-1.,0]); V=np.cross(U,A)
p=np.array([9.5,52.5,21.11]); rodL=8.6
# The large bearing cylinder turns into the broad bent web.
F=cyl([35.22,33.7,24.5],[1,0,0],10.38,7.55,.46)
small=cyl(p,A,rodL,5.35,.45)
F=union(F,small,.45)
# The two long straight sections are offset by a central cast dogleg.
# Rounded returns are continuous and attach around the barrel, not to its open face.
path=[[43.0,37.8,25.5],[42.0,40.9,27.0],[38.0,42.3,27.1],[31.2,42.3,27.1],
      [28.0,44.5,27.0],[25.0,48.0,26.5],[12.2,48.0,26.5],[8.2,49.0,26.6],[5.0,51.7,25.8],[4.2,52.5,24.5]]
for a,b in zip(path,path[1:]): F=union(F,web(a,b,6.6,4.9),.95)
# Central rounded D ear blends into inside of dogleg, with unchanged bolt faces.
ear=np.array([24.3,37.5,19.95])
F=union(F,cyl(ear,[1,0,0],6.85,5.05,.45),.95)
c=np.array([27.725,37.5,19.95]); b=np.array([27.725,44.2,26.6]); d=norm(b-c); u=np.array([1.,0,0]); v=np.cross(u,d)
F=union(F,box((c+b)/2,[6.85/2,np.linalg.norm(b-c)/2+1.45,4.4],[u,d,v],.66),.95)
# Integral cast pad at the original bumper contact plane.
F=union(F,cyl([48.2,40.5,21.2],[0,0,1],4.75,2.9,.30),.85)
F=union(F,web([43.0,40.0,24.1],[47.7,40.5,24.2],5.9,4.4),.9)
# Machined channels: bore dimensions and bolt/pivot axes retained.
bearingOD=.628*18.542/2
F=np.maximum(F,-cyl([32,33.7,24.5],[1,0,0],18,bearingOD+.055,.0))
F=np.maximum(F,-cyl([21,37.5,19.95],[1,0,0],13,2.58,.0))
T=dot(p,A); u=dot(p,U); v=dot(p,V); radius=np.sqrt(u*u+v*v)
# Counterbore with two flats toward rod, two opposite radial end slots.
hole=np.minimum(np.maximum(radius-2.53,np.maximum(-2-T,T-3.03)),
                np.maximum.reduce(np.broadcast_arrays(radius-3.35,abs(v)-2.99,3.0-T,T-11)))
slot=np.maximum.reduce(np.broadcast_arrays(abs(v)-1.12,abs(u)-6.2,6.6-T,T-11))
F=np.maximum(F,-np.minimum(hole,slot))
F=np.asarray(F,dtype=np.float32)
im=vtk.vtkImageData();im.SetDimensions(*F.shape);im.SetOrigin(*lo);im.SetSpacing(h,h,h)
im.GetPointData().SetScalars(numpy_to_vtk(F.ravel(order='F'),deep=True))
iso=vtk.vtkFlyingEdges3D();iso.SetInputData(im);iso.SetValue(0,0);iso.ComputeNormalsOff();iso.Update()
mesh=iso.GetOutput(); conn=vtk.vtkPolyDataConnectivityFilter();conn.SetInputData(mesh);conn.SetExtractionModeToAllRegions();conn.Update()
print('connected regions',conn.GetNumberOfExtractedRegions(),'raw triangles',mesh.GetNumberOfCells())
assert conn.GetNumberOfExtractedRegions()==1
# Reduce mesh size while preserving its single watertight topology.
dec=vtk.vtkQuadricDecimation();dec.SetInputData(mesh);dec.SetTargetReduction(max(0,1-6500/mesh.GetNumberOfCells()));dec.VolumePreservationOn();dec.Update()
out=dec.GetOutput()
edges=vtk.vtkFeatureEdges();edges.SetInputData(out);edges.BoundaryEdgesOn();edges.NonManifoldEdgesOn();edges.FeatureEdgesOff();edges.ManifoldEdgesOff();edges.Update()
print('boundary/nonmanifold',edges.GetOutput().GetNumberOfCells());assert edges.GetOutput().GetNumberOfCells()==0
n=vtk.vtkPolyDataNormals();n.SetInputData(out);n.ConsistencyOn();n.AutoOrientNormalsOn();n.SplittingOff();n.Update(); out=n.GetOutput()
verts=vtk_to_numpy(out.GetPoints().GetData()); normals=vtk_to_numpy(out.GetPointData().GetNormals())
faces=vtk_to_numpy(out.GetPolys().GetConnectivityArray()).reshape(-1,3)
assert len(verts)<65535
packed=np.empty((len(verts),9),dtype=np.uint8)
packed[:,:6]=np.rint(verts*100).astype('<i2').view('u1').reshape(-1,6)
packed[:,6:]=np.rint(normals*127).astype('i1').view('u1')
data=base64.b64encode(packed.tobytes()+faces.astype('<u2').tobytes()).decode()
Path('trip-cast-data.json').write_text(f'[{len(verts)},"{data}"]')
np.savez('trip-cast-mesh.npz',verts=verts,normals=normals,faces=faces)
print('vertices',len(verts),'triangles',len(faces),'base64',len(data))
