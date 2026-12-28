"""Photo-based stamped 070-006-691 plate; dimensions not manufacturing CAD.
Generates packed analytical face mesh, in bolt-centred coordinates.
Run from the release root: python3 build-stop-blade.py js/models-3d.js
"""
import cadquery as cq
import numpy as np
import math, base64, struct, json, sys
from pathlib import Path
L=41.6; T=2.05; H=9.271; hole=5.8; SH=8.85
# The profile is broad and nearly rectangular at the bolt pad.
# The fork has a deep U mouth, broad equal lands with fully rounded tips.
# Reference: the system's XLi EDGE DISTRIBUTOR maintenance video at
# 05:53-06:01 (bolt-side outline) and 06:08-06:11 (both contact faces).
w=(cq.Workplane('XY').moveTo(-2.87842,-6.62483)
 .threePointArc((-2.73983,-8.13310),(-1.40561,-8.85)).lineTo(20.5,-8.85)
 .threePointArc((22.5,-9.0),(24.5,-H)).lineTo(L-1.8,-H)
 .threePointArc((L-.527,-H+.527),(L,-H+1.8)).lineTo(L,-5.65)
 .threePointArc((L-.527,-4.377),(L-1.8,-3.85)).lineTo(28.6,-3.85)
 .threePointArc((24.75,0),(28.6,3.85)).lineTo(L-1.8,3.85)
 .threePointArc((L-.527,4.377),(L,5.65)).lineTo(L,H-1.8)
 .threePointArc((L-.527,H-.527),(L-1.8,H)).lineTo(24.5,H)
 .threePointArc((22.5,9.0),(20.5,8.85)).lineTo(4.74927,8.85)
 .threePointArc((3.86617,8.58422),(3.27647,7.87517)).close()
 .moveTo(hole,0).circle(2.64).extrude(T))
solid=w.edges('not |Z').fillet(.23).val()
# One continuous joggled strip across the WHOLE width. Both contacts
# are in one terminal plane. The body rises toward the fork in the
# orthographic video; transition to almost horizontal ends reproduces
# that silhouette without a twist across the part.
theta=math.radians(23)
c=math.cos(theta);sn=math.sin(theta)
start=21.5; finish=29.5; rise=2.58
def shift(s,z):
    if s<=start:return (0.,0.)
    if s>=finish:return (rise,0.)
    u=(s-start)/(finish-start)
    return (rise*u*u*(3-2*u),rise*6*u*(1-u)/(finish-start))
def path(s):
    # integrate a smooth transition from the shank axis to the terminal
    # land direction (approximately horizontal in the video side view).
    if s<=start:return (c*(s-hole),sn*(s-hole),c,sn)
    a=min(s,finish)-start; u=a/(finish-start)
    I=(finish-start)*(u**3-.5*u**4)
    Y=c*(start-hole)+c*a+(1-c)*I
    Z=sn*(start-hole)+sn*(a-I)
    if s>=finish:return (Y+s-finish,Z,1.,0.)
    q=u*u*(3-2*u)
    return (Y,Z,c+(1-c)*q,sn*(1-q))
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
    yy,zz,dy,dz=path(s)
    # Orthographic silhouette and common joggle; mounting hole remains fixed.
    # Calibrate reach after the hole; preserve a truly circular mounting
    # bore and rigid flat mounting pad. A smooth ramp avoids an extra crease.
    d0=hole+4.6; ramp=3.0; dS=max(0.,s-d0)
    if dS<ramp:
        u=dS/ramp
        adjust=.18*ramp*(u**3-.5*u**4)
        slope=.18*u*u*(3-2*u)
    else:
        adjust=.18*(dS-ramp/2);slope=.18
    yy-=adjust;dy-=slope
    p=np.array([t-T+ds,-yy+z*sn,zz+z*c])
    J=np.array([[d,0,1],[-dy,sn,0],[dz,c,0]])
    q=np.linalg.solve(J.T,n);q/=np.linalg.norm(q)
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
        cuts=[lo-1]+[float(c) for c in np.concatenate((np.arange(hole+4.6,hole+7.601,.45),np.arange(start,finish+.001,.35))) if lo+1e-7<c<hi-1e-7]+[hi+1]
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
 // shank, both broad prongs formed together across one transverse joggle.
 // Source: actual XLi EDGE DISTRIBUTOR video 05:53–06:11, OEM photos and manual 6-5,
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
s=s.replace('bladePlaneX:[earNear-1.9,earNear+3.45]','bladePlaneX:[earNear-2.05,earNear+2.58]')
s=s.replace('Bseat=[earNear-1.9,earY,earZ]','Bseat=[earNear-2.05,earY,earZ]')
s=s.replace('bladePlaneX:[earNear-1.9,earNear+2.65]','bladePlaneX:[earNear-2.05,earNear+2.58]')
p.write_text(s)
