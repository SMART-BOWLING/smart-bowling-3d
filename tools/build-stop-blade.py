"""Photo-based stamped 070-006-691 plate; dimensions not manufacturing CAD.
Generates packed analytical face mesh, in bolt-centred coordinates.
Run from the release root: python3 build-stop-blade.py js/models-3d.js
"""
import cadquery as cq
import numpy as np
import math, base64, struct, json, sys
from pathlib import Path
L=46.355; T=1.9; H=9.271; hole=6.4; SH=8.0
# Rear corners R1.8, gradual shoulders; U slot R4.7 with parallel walls.
# Coordinates are developed length, transverse width, sheet thickness.
w=(cq.Workplane('XY').moveTo(0,-6.2)
 .threePointArc((.527,-7.473),(1.8,-8)).lineTo(24,-8)
 .threePointArc((27,-8.35),(30,-H)).lineTo(44.355,-H)
 .threePointArc((45.769,-8.685),(L,-7.271)).lineTo(L,-6.7)
 .threePointArc((45.769,-5.286),(44.355,-4.7)).lineTo(34.0,-4.7)
 .threePointArc((29.3,0),(34.,4.7)).lineTo(44.355,4.7)
 .threePointArc((45.769,5.286),(L,6.7)).lineTo(L,7.271)
 .threePointArc((45.769,8.685),(44.355,H)).lineTo(30,H)
 .threePointArc((27,8.35),(24,8)).lineTo(1.8,8)
 .threePointArc((.527,7.473),(0,6.2)).close()
 .moveTo(hole,0).circle(2.64).extrude(T))
# Round stamped edges very slightly, not a melted/smoothed surface.
solid=w.edges('not |Z').fillet(.16).val()
# Raise only the upper fork. Two tangent transitions and a flat contact land.
# Starts before the furthest bend at the rounded U root.  Keep the common
# shank undeformed. Split only the bend region into narrow strips.
def shift(s,z):
    if z<=0 or s<=30: return (0.,0.)
    if s>=37.0: return (2.65,0.)
    u=(s-30)/7
    return (2.65*u*u*(3-2*u),2.65*6*u*(1-u)/7)
def clip(poly, x, le):
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        da=a[0][0]-x; db=b[0][0]-x
        ina=da<=1e-9 if le else da>=-1e-9; inb=db<=1e-9 if le else db>=-1e-9
        if ina: out.append(a)
        if ina != inb:
            t=da/(da-db);out.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
    return out
def prep(v,n):
    s,z,t=v; ds,d=shift(s,z)
    # Inverse transpose of the shear, then coordinate permutation.
    p=np.array([t-T+ds,hole-s,z]); q=np.array([n[2],-n[0]+d*n[2],n[1]])
    q/=np.linalg.norm(q)
    return p,q
verts=[]; idx=[]; lookup={}
def emit(p,n):
    row=tuple(round(float(a)*100) for a in p)+tuple(round(float(a)*127) for a in n)
    if row not in lookup:
        lookup[row]=len(verts);verts.append(row)
    return lookup[row]
for face in solid.Faces():
    points,tris=face.tessellate(.06,.31)
    vs=[np.array(p.toTuple()) for p in points]
    ns=[np.array(face.normalAt(p).toTuple()) for p in points]
    for tri in tris:
        poly=[(vs[i],ns[i]) for i in tri]
        lo=min(v[0][0] for v in poly);hi=max(v[0][0] for v in poly)
        cuts=[lo-1]+[float(c) for c in np.arange(30,37.001,.35) if lo+1e-7<c<hi-1e-7]+[hi+1]
        for a,b in zip(cuts,cuts[1:]):
            pp=clip(clip(poly,a,False),b,True)
            if len(pp)<3:continue
            vv=[prep(*v) for v in pp]
            for j in range(1,len(vv)-1):
                t=[vv[0],vv[j],vv[j+1]]
                cross=np.cross(t[1][0]-t[0][0],t[2][0]-t[0][0])
                if np.linalg.norm(cross)<1e-6:continue
                if np.dot(cross,sum(v[1] for v in t))<0:t[1],t[2]=t[2],t[1]
                ids=[emit(*v) for v in t]
                if len(set(ids))==3:idx+=ids
assert len(verts)<65536
data=b''.join(struct.pack('<hhhbbb',*v) for v in verts)+struct.pack('<'+'H'*len(idx),*idx)
enc=base64.b64encode(data).decode()
print('mesh',len(verts),len(idx)//3,'triangles',len(data),'bytes')
p=Path(sys.argv[1]);s=p.read_text(); a=s.index(' // 070006691 is a stamped flat fork:');b=s.index(" add('trip-arm-stop-blade'",a)
s=s[:a]+''' // 070006691: OEM stamped stop blade. True rounded U-slot, bolt-centred
 // shank, only one prong S-formed, and parallel terminal contact land.
 // Source: OEM WCS-070006691 and WCS-090006668 front/rear photos, manual 6-5,
 // official catalogue 2.5 x 1 x .25 in overall envelope; CAD proportions estimated.
 const stopBladeData='''+json.dumps([len(verts),enc],separators=(',',':'))+''';
 const bladeB=(()=>{
  const [count,encoded]=stopBladeData,alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
  let b=0,bits=0,n=0;
  for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
  const view=new DataView(bytes.buffer),verts=[];
  for(let k=0;k<count;k++){
   const j=k*9,pos=[earNear+view.getInt16(j,true)/100,earY+view.getInt16(j+2,true)/100,earZ+view.getInt16(j+4,true)/100],
    normal=unit([view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127]);
   verts.push([...pos,...normal,...blade]);
  }
  const B=[];for(let j=count*9;j<n;j+=2)B.push(...verts[view.getUint16(j,true)]);
  return B;
 })();
'''+s[b:]
s=s.replace('bladePlaneX:[earNear-1.9,earNear+3.45]','bladePlaneX:[earNear-1.9,earNear+2.65]')
p.write_text(s)
