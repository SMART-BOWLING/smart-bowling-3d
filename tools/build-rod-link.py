"""090-005-262 visual reconstruction: OEM WCS-090005262 front/reverse,
component photos 070006067, 070006068, 090005267; manual 6-3.
A joined forged rod-end housing with a bored axial stem and real spherical
seat. Remaining hardware is procedural in the viewer at the same scale.
"""
import cadquery as cq, numpy as np, struct,base64,json,sys,math
from pathlib import Path
V=cq.Vector
# Local axes: rod along +Y, transverse eye bore along X.
eye=cq.Solid.makeCylinder(9.25,8.6,V(-4.3,0,0),V(1,0,0))
try:eye=cq.Workplane(obj=eye).edges('%Circle').fillet(.75).val()
except Exception:pass
def ellipse(rx,rz,y):
 # Forged tapered neck sits flush with the eye faces, not a round pipe
 # protruding over the spherical race. Circular at the hex base.
 return cq.Wire.assembleEdges([cq.Edge.makeEllipse(rx,rz,V(0,y,0),V(0,1,0),V(1,0,0))])
stem=cq.Solid.makeLoft([ellipse(rx,rz,y) for y,rx,rz in [(3,4.1,6.1),(7,4.18,6.1),(12,4.65,5.3),(20,5.15,5.15),(28.9,5.55,5.55),(30.5,5.7,5.7)]],True)
hexR=6.30
hexWire=cq.Wire.makePolygon([V(hexR*math.cos(i*math.pi/3),29.9,hexR*math.sin(i*math.pi/3)) for i in range(6)],close=True)
collar=cq.Solid.extrudeLinear(hexWire,[],V(0,3.3,0))
try:collar=cq.Workplane(obj=collar).edges('not |Y').chamfer(.30).val()
except Exception:pass
body=eye.fuse(stem,collar).clean()
body=body.cut(cq.Solid.makeCylinder(6.85,14,V(-7,0,0),V(1,0,0)))
# blind female rod bore terminates before eye; no solid metal over rod threads.
body=body.cut(cq.Solid.makeCylinder(3.55,23.8,V(0,10.1,0),V(0,1,0))).clean()
assert body.isValid() and len(body.Solids())==1
verts=[];idx=[];lookup={}
def emit(p,n):
 row=tuple(round(float(a)*100) for a in p)+tuple(round(float(a)*127) for a in n)
 if row not in lookup:lookup[row]=len(verts);verts.append(row)
 return lookup[row]
for f in body.Faces():
 vs,tris=f.tessellate(.055,.22);ps=[np.array(p.toTuple()) for p in vs];ns=[np.array(f.normalAt(p).toTuple()) for p in vs]
 for a,b,c in tris:
  cross=np.cross(ps[b]-ps[a],ps[c]-ps[a])
  if np.linalg.norm(cross)<1e-7:continue
  if np.dot(cross,ns[a]+ns[b]+ns[c])<0:b,c=c,b
  ids=[emit(ps[i],ns[i]) for i in (a,b,c)]
  if len(set(ids))==3:idx+=ids
assert len(verts)<65536
data=b''.join(struct.pack('<hhhbbb',*r) for r in verts)+struct.pack('<'+'H'*len(idx),*idx)
print('solid housing',len(verts),len(idx)//3,len(data))
p=Path(sys.argv[1]);s=p.read_text();a=s.index('// Safety link rod with eye');b=s.index('// Linear return spring.',a)
# retain shared dcRodAxis utility for the belt-tension spring.
old=s[a:b];helper=old[old.index('function dcRodAxis'):old.index('const dcLinkA')]
block='''// 090005262 — rod link assembly with spring support, as pictured by OEM.
// 070006067: 3/8-24 black 4.5-inch rod, 070006068: flat two-hole support,
// 090005267: forged female ball-stud rod end, 831566002: jam nut.
// The adjacent safety tube is a separate part, not part of 090005262.
'''+helper+'''
const dcLinkA=[dcDriveLink[0],dcDriveY1+7.3,dcDriveLink[1]],dcLinkC=[110,51,-87],
 dcLinkLen=4.5*fastIn,linkMajor=.375*fastIn/2,linkPitch=fastIn/24,linkRoot=linkMajor-.61*linkPitch,
 linkStart=10.5,linkTip=linkStart+dcLinkLen,linkThreadEnd=linkStart+1.75*fastIn,
 linkCol=[.20,.215,.23],linkWhite=[.70,.72,.73],linkPolished=[.83,.84,.85],linkPlate=[.16,.17,.18];
const rodEndData='''+json.dumps([len(verts),base64.b64encode(data).decode()],separators=(',',':'))+''';
const dcRod=(()=>{
 const [count,encoded]=rodEndData,alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
 let b=0,bits=0,n=0;
 for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
 const view=new DataView(bytes.buffer),verts=[];
 for(let k=0;k<count;k++){const j=k*9,pos=[view.getInt16(j,true)/100,view.getInt16(j+2,true)/100,view.getInt16(j+4,true)/100],normal=unit([view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127]);verts.push([...pos,...normal,...linkWhite]);}
 const B=[];for(let j=count*9;j<n;j+=2)B.push(...verts[view.getUint16(j,true)]);
 // The sleeve liner has a spherical inner surface, not a plain hole.
 const seat=[],ro=6.82,half=4.08,ballR=5.76;
 cylinder(seat,ro-.12,ro,-half,-half+.12,dcMach);
 cylinder(seat,ro,ro,-half+.12,half-.12,dcMach);
 cylinder(seat,ro,ro-.12,half-.12,half,dcMach);
 const ri=t=>Math.sqrt(ballR*ballR-t*t);
 for(let i=0;i<32;i++){const a=-half+2*half*i/32,b=-half+2*half*(i+1)/32;cylinder(seat,ri(a),ri(b),a,b,dcMach,true);}
 annulus(seat,ro-.12,ri(-half),-half,linkPolished,false);
 annulus(seat,ro-.12,ri(half),half,linkPolished,true);
 fastMap(seat,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]);for(const v of seat)B.push(v);
 // Black safety rod; real 3/8-24 thread exposed between jam nut and stem.
 fastMaleThread(B,linkStart,linkThreadEnd,linkRoot,linkMajor,linkPitch,linkStart,linkCol);
 annulus(B,linkRoot,0,linkStart,linkCol,false);
 cylinder(B,linkMajor,linkMajor,linkThreadEnd,linkTip-4.2,linkCol);
 const flat=a=>Math.min(linkMajor,(linkMajor-.48)/Math.max(1e-8,Math.abs(Math.cos(a))));
 ringSurface(B,linkTip-4.2,linkTip-3.6,(y,a)=>linkMajor+(flat(a)-linkMajor)*(y-linkTip+4.2)/.6,linkCol,2,96);
 ringSurface(B,linkTip-3.6,linkTip-.25,(_,a)=>flat(a),linkCol,1,96);
 ringSurface(B,linkTip-.25,linkTip,(y,a)=>flat(a)-.18*(y-linkTip+.25)/.25,linkCol,1,96);
 radialFace(B,linkTip,()=>0,a=>flat(a)-.18,linkCol,96,true);
 // Flat stamped dark support: two holes in the plane perpendicular to the rod.
 // Lower hole is captured between jaw shoulder and jam nut; upper projects.
 const tabP=roundContour([[-6.4,0],[-6.3,8.2],[-6.0,14.8],[-4.5,18.9],[0,20.6],[4.5,18.9],[6.0,14.8],[6.3,8.2],[6.4,0],[4.5,-4.8],[0,-6.5],[-4.5,-4.8]],1.8);
 dcRoundPlate(B,tabP,[[0,0,3.68],[0,14.6,3.18]],33.2,35.4,linkPlate,.17);
 // Ordinary silver 3/8-24 jam nut on the black rod, not the mounting nut.
 const jam=dcNutMesh(5.5,fastIn*9/16,linkPitch,linkRoot,linkMajor);
 dcTranslate(jam,0,35.4,0);for(const v of jam)B.push(v);
 // Rod-end housing swivels about its spherical stud; rod follows the
 // safety tube's direction, the mounting stud stays coaxial with arm bore.
 dcRodAxis(B,dcLinkA,dcLinkC);
 // Integral chrome sphere and perpendicular 5/16-size stud (visual estimate).
 const ball=[],r=5.70,cap=5.48;
 for(let i=0;i<48;i++){const a=-5.05+(cap+5.05)*i/48,b=-5.05+(cap+5.05)*(i+1)/48;
  cylinder(ball,Math.sqrt(r*r-a*a),Math.sqrt(r*r-b*b),a,b,linkPolished);}
 annulus(ball,Math.sqrt(r*r-cap*cap),.65,cap,linkPolished,true);
 cylinder(ball,.65,.65,cap-.16,cap,dcMach,true);annulus(ball,.65,0,cap-.16,dcMach,true);
 // Seating collar, short integral wrench hex and transverse threaded pin.
 const stud=[],major=5/16*fastIn/2,pitch=fastIn/24,root=major-.61*pitch,hex=7.7/Math.sqrt(3);
 cylinder(stud,3.18,3.55,4.95,5.35,dcMach);cylinder(stud,3.55,3.55,5.35,5.9,dcMach);
 ringSurface(stud,5.9,6.1,(y,a)=>polyR(a,hex,6)-.17,linkWhite,1,96);
 ringSurface(stud,6.1,7.1,(_,a)=>polyR(a,hex,6),linkWhite,1,96);
 ringSurface(stud,7.1,7.3,(y,a)=>polyR(a,hex,6)-.13*(y-7.1)/.2,linkWhite,1,96);
 radialFace(stud,7.3,()=>major,a=>polyR(a,hex,6)-.13,dcMach,96,true);
 cylinder(stud,major,major,7.3,8.25,linkWhite);
 fastMaleThread(stud,8.25,20.55,root,major,pitch,8.25,dcMach);
 dcY(ball,...[dcLinkA[0],dcLinkA[1],dcLinkA[2]],1);
 dcY(stud,...[dcLinkA[0],dcLinkA[1],dcLinkA[2]],-1);
 for(const v of ball)B.push(v);for(const v of stud)B.push(v);
 return B;
})();
dcAdd('rodlinkasm','drivearm-rod-link',['drivearmasm'],dcRod,'drive-link',[35,90,45],{waypoints:[[0,[0,0,0]],[.42,[0,24,0]],[1,[35,90,45]]]});
// Separate 070006069 flanged special nut enters the back of the cast eye.
// Its bore is aligned with the transverse stud, not the long rod.
const dcRodNut=(()=>{
 const B=[],major=5/16*fastIn/2,pitch=fastIn/24,root=major-.61*pitch,H=2.5,L=.5*fastIn,ro=3.23,hex=(.4375*fastIn)/Math.sqrt(3);
 const inn=(y,a)=>{const q=y/pitch-a/TAU,d=Math.abs(q-Math.round(q));return major-(major-root)*Math.min(1,Math.max(0,(d-.035)/.285))};
 ringSurface(B,0,.25,(y,a)=>polyR(a,hex,6)-.18+.18*y/.25,dcDark,2,96);
 ringSurface(B,.25,H,(_,a)=>polyR(a,hex,6),dcDark,1,96);
 radialFace(B,0,a=>inn(0,a),a=>polyR(a,hex,6)-.18,dcSteel,96,false);
 radialFace(B,H,()=>ro,a=>polyR(a,hex,6),dcDark,96,true);
 cylinder(B,ro,ro,H,L-.15,dcDark);cylinder(B,ro,ro-.12,L-.15,L,dcDark);
 ringSurface(B,0,L,inn,dcMach,Math.ceil(L/pitch*14),96,true);
 radialFace(B,L,a=>inn(L,a),()=>ro-.12,dcDark,96,true);
 return dcY(B,dcDriveLink[0],dcDriveY1-10-H,dcDriveLink[1],1);
})();
dcAdd('rodlinknut','drivearm-link-special-nut',['drivearmasm'],dcRodNut,'drive-link-nut',[0,-95,0],{axis:[0,-1,0],pivot:[dcDriveLink[0],0,dcDriveLink[1]],turn:4*TAU});
'''
s=s[:a]+block+s[b:]
# Standalone view: look towards the spherical eye, while seeing the rod,
# transverse thread and two-holed spring support.
s=s.replace("mode==='tripcasting'?[-1.13,.7,-.61]:mode==='tripbracket'","mode==='tripcasting'?[-1.13,.7,-.61]:mode==='rodlinkasm'?[.61,-.65,.46]:mode==='tripbracket'")
p.write_text(s)
