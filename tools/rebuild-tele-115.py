"""Rebuild 088-005-115 from the OEM photograph and manual figure, preserving
the previously modelled end-hole centres for the support and carriage.
Radii, thickness and internal hole coordinates are photo-based estimates."""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
a=s.index('// Carriage tele-arm: flat, formed, pierced triangular stamped link.')
b=s.index("dcAdd('camtelearm'",a)
s=s[:a]+'''// 088005115: the exact OEM image shows a thin, flat pierced link, rounded
// ends, a broad curved shoulder, a single triangular window and five holes.
// Orthorectified visual trace of WCS-088005115.jpg. End-hole mounting
// centres remain fixed; the two follower holes and spring post follow the
// source photograph. No invented ramp along the long tongue.
const dcTelePivot=[-178,-155],dcTeleTop=[-280,48.305],dcTeleY0=38.38,
 dcTeleY1=dcTeleY0+(3/32)*fastIn;
const dcTeleTrace=(()=>{
 const A=[29,343],B=[552,249],tilt=1.55,
  d=[B[0]-A[0],(B[1]-A[1])*tilt],len=Math.hypot(...d),du=d.map(n=>n/len),dv=[-du[1],du[0]],
  t=sub(dcTelePivot,dcTeleTop),L=Math.hypot(...t),u=t.map(n=>n/L),v=[-u[1],u[0]],k=L/len;
 return ([x,z])=>{const p=[x-A[0],(z-A[1])*tilt],along=dot(p,du),across=dot(p,dv);
  return dcTeleTop.map((n,j)=>n+k*(along*u[j]-across*v[j]))};
})();
const dcTeleFollowerA=dcTeleTrace([328,214]),dcTeleFollowerB=dcTeleTrace([346,321]),dcTelePost=dcTeleTrace([451,283]);
const dcTeleArm=[];
{
 // Continuous, swept-looking planar outline cut from one sheet, with the
 // source's long thin straight tail, broad radius near the window and
 // rounded circular end tabs.
 const P=roundContour([[18,335],[58,311],[195,228],[232,209],[260,199],[282,194],[307,195],[328,197],[542,228],[557,229],[569,233],[578,240],[581,250],[575,262],[566,270],[350,341],[337,343],[329,341],[322,333],[315,319],[308,298],[302,276],[300,257],[296,247],[288,240],[278,236],[267,236],[253,241],[237,249],[42,354],[31,359],[23,359],[16,354],[13,347]].map(dcTeleTrace),1.25);
 const cut=roundContour([[348,239],[355,236],[460,251],[466,255],[462,259],[368,291],[360,292],[355,287]].map(dcTeleTrace),1.35);
 const holes=[castCircle(...dcTelePivot,4.90,96),castCircle(...dcTeleTop,3.35,72),castCircle(...dcTelePost,2.65,72),castCircle(...dcTeleFollowerA,2.52,72),castCircle(...dcTeleFollowerB,2.52,72),cut];
 // The flat-head post screw has a true tapered seat on its entry face.
 const col=[.69,.70,.70],bev=.11,contours=[P,...holes],
  inside=contours.map((p,i)=>insetContour(p,i?-bev:bev)),
  lo=inside.slice(),hi=inside.slice(),postIndex=3,
  headR=.245*fastIn,shankR=fastIn/8,headH=2.85,t=dcTeleY1-dcTeleY0,
  opening=Math.max(2.65+bev,shankR+(headR-shankR)*t/headH+.055);
 lo[postIndex]=castCircle(...dcTelePost,opening,72);
 planarFace(dcTeleArm,lo,dcTeleY0,col,false);planarFace(dcTeleArm,hi,dcTeleY1,col,true);
 for(let i=0;i<contours.length;i++){
  const points=contours[i],sg=Math.sign(area(points))*(i?-1:1),
   layers=i===postIndex?[[lo[i],dcTeleY0],[points,dcTeleY1-bev],[hi[i],dcTeleY1]]:
    [[lo[i],dcTeleY0],[points,dcTeleY0+bev],[points,dcTeleY1-bev],[hi[i],dcTeleY1]];
  for(let k=0;k<layers.length-1;k++){
   const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let j=0;j<points.length;j++){
    const n=(j+1)%points.length,v=(p,t)=>[p[0],t,p[1]],a=v(A[j],y),b=v(A[n],y),c=v(D[n],Y),d=v(D[j],Y);
    const norm=unit(cross(sub(d,a),sub(b,a))).map(t=>t*sg);quad(dcTeleArm,a,b,c,d,col,norm);
   }
  }
 }
}
'''+s[b:]
# The spacer/locknut on the support shaft and the short screw/nut at the
# carriage end belong to the installed distributor, not the depicted BOM.
# Retain global physical occurrences, but remove from 088005117 subgroup.
for tag in ["'telearm-spacer-'+name","'telearm-locknut'","'tele-top-connection'","'tele-top-captive-nut'"]:
 old=tag+",['camteleasm']";assert s.count(old)==1,old;s=s.replace(old,tag+",[]")
# keep the two support spacers fitted to the sheet's real axial faces
assert "[['in',42.48],['out',30.592]]" in s
s=s.replace("[['in',42.48],['out',30.592]]","[['in',dcTeleY1],['out',30.592]]")
# Re-seat the separate upper carriage link fasteners on the flat upper eye.
# Those remain outside the seven-article subassembly.
s=s.replace("dcTeleTop[0],48,dcTeleTop[1]","dcTeleTop[0],dcTeleY0,dcTeleTop[1]").replace("dcSpecialPostNut(...dcTeleTop,54.0)","dcSpecialPostNut(...dcTeleTop,dcTeleY1)")
# The conical flat-head is slightly proud, with its shank clearing the
# back of the thin plate and entering the spring spacer.
s=s.replace("[dcTelePost[0],dcTeleY0,dcTelePost[1]]","[dcTelePost[0],dcTeleY0-(2.85-(dcTeleY1-dcTeleY0)),dcTelePost[1]]")
p.write_text(s)
