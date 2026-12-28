"""070006071 + 844050002. OEM photo, manual 6-3 and comparable
IKO CR10 dimensions; 1/4-28 Stover nut (nominal top-lock standard).
All three followers have one identical short stud; mount at the arm face.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def r(a,b,count=1):
 global s
 assert s.count(a)==count,(a[:100],s.count(a),count)
 s=s.replace(a,b)
# Optional locking distortion is zero for every other existing nut.
r('cornerRadius=acrossFlats*.018,metal=[.61,.63,.65],boreMetal=[.55,.57,.59]})','cornerRadius=acrossFlats*.018,metal=[.61,.63,.65],boreMetal=[.55,.57,.59],lockBore=0})')
r('return Math.max(profile,lead);','const lock=lockBore*Math.min(1,Math.max(0,(y-(top-height*.35))/(height*.35)))*(.5+.5*Math.cos(2*a));\n  return Math.max(profile,lead)-lock;')
a=s.index('// Cam follower with actual stepped stud');b=s.index('// Separate spring post spacer',a)
s=s[:a]+'''// 070006071, OEM photo: silver cylindrical needle cam follower with a
// separate outer race, thin dark seal, raised inner disc, shoulder, thread
// relief and short 1/4-28 stud. Reference size IKO CR10 (photo + 20 g mass):
// D=.625, outer race C=.40625, head incl. end disc B=.4375, stud .625 inch.
// Thread length is photo-derived (.40 inch); OEM only confirms 1/4-28.
const cfR=.625*fastIn/2,cfW=13/32*fastIn,cfSeat=7/16*fastIn,
 cfStudL=.625*fastIn,cfThreadL=.40*fastIn,cfSmooth=cfStudL-cfThreadL,
 cfMajor=.25*fastIn/2,cfPitch=fastIn/28,cfRoot=cfMajor-.61*cfPitch,
 cfNutH=.219*fastIn,cfNutAF=7/16*fastIn,cfDriveOrigin=25.7,cfDriveMount=cfDriveOrigin-cfSeat,cfDriveThickness=6;
function dcFollower(x,z,y,sgn=1){
 const B=[],metal=[.68,.70,.72],mach=[.72,.74,.75],seal=[.19,.20,.21],inner=[.63,.65,.67],
  e=.29,ri=5.04,discR=4.56,top=cfSeat+cfStudL,start=cfSeat+cfSmooth;
 // The outer roller remains cylindrical; only the machined rim is relieved.
 cylinder(B,cfR-e,cfR,0,e,metal);cylinder(B,cfR,cfR,e,cfW-e,metal);cylinder(B,cfR,cfR-e,cfW-e,cfW,metal);
 cylinder(B,ri,ri,0,cfW,mach,true);
 annulus(B,cfR-e,ri,0,mach,false);annulus(B,cfR-e,ri,cfW,mach,true);
 // End seals are thinner than the rolling shell and recessed on both faces.
 dcTube(B,0,0,.09,.29,ri-.02,discR,seal,.035);
 dcTube(B,0,0,cfW-.21,cfW-.035,ri-.02,discR,seal,.025);
 // Inner end disc seats on the arm; flat raised surface visible in OEM photo.
 annulus(B,discR,0,.22,inner,false);cylinder(B,discR,discR,.22,cfW-.16,inner);
 cylinder(B,discR,discR+.12,cfW-.16,cfW+.05,mach);
 cylinder(B,discR+.12,discR-.18,cfW+.05,cfSeat,mach);
 annulus(B,discR-.18,cfMajor,cfSeat,mach,true);
 // Smooth shaft shoulder, short relieved band and actual 28-TPI helix.
 cylinder(B,cfMajor,cfMajor,cfSeat,start-.60,mach);
 cylinder(B,cfMajor,cfRoot+.04,start-.60,start-.34,mach);
 cylinder(B,cfRoot+.04,cfRoot+.04,start-.34,start,mach);
 fastMaleThread(B,start,top,cfRoot,cfMajor,cfPitch,start,dcSteel);
 return dcY(B,x,y,z,sgn)
}
// 844050002 Stover (all-metal top lock, no nylon insert).
// 7/16 wrench, .219 nominal height (standard Grade C top-lock range
// .212–.226), chamfered base and a single distorted locking crown.
function dcStover28(x,z,y,sgn,plateT){
 const B=hexNutMesh({bottom:0,height:cfNutH,acrossFlats:cfNutAF,pitch:cfPitch,minorRadius:cfRoot+.075,majorRadius:cfMajor+.075,
  threadOrigin:cfSmooth-plateT,crownDepth:1.30,bottomDepth:.24,crownRadius:cfNutAF*.455,cornerRadius:.15,
  metal:[.65,.675,.70],boreMetal:[.54,.56,.59],lockBore:.055});
 return dcY(B,x,y,z,sgn)
}
// Same follower part in both inner cam positions and lateral drive eye.
// The shoulder, not the outer rotating ring, seats on the bracket face.
for(const [key,pt] of [['a',dcTeleFollowerA],['b',dcTeleFollowerB]]){
 dcAdd('camfollower','tele-follower-'+key,['camteleasm'],dcFollower(...pt,dcTeleY0-cfSeat,1),'tele-followers',[0,-100,key==='a'?35:-35]);
 dcAdd('followernut','tele-follower-nut-'+key,['camteleasm'],dcStover28(...pt,dcTeleY1,1,dcTeleY1-dcTeleY0),'tele-follower-nuts',[0,82,key==='a'?35:-35],
  {axis:[0,1,0],pivot:[pt[0],0,pt[1]],turn:Math.ceil(cfNutH/cfPitch)*TAU});
}
''' + s[b:]
r("dcAdd('camfollower','drivearm-follower',['drivearmasm'],dcFollower(...dcDriveFollower,25.5,-1,true),'drive-follower',[0,115,-30]);",
  "dcAdd('camfollower','drivearm-follower',['drivearmasm'],dcFollower(...dcDriveFollower,cfDriveOrigin,-1),'drive-follower',[0,115,-30]);")
r("dcAdd('followernut','drivearm-follower-nut',['drivearmasm'],dcNut(...dcDriveFollower,-3,.25,28,.4375,.24,-1),'drive-follower-nut',[0,-120,-30]);",
  "dcAdd('followernut','drivearm-follower-nut',['drivearmasm'],dcStover28(...dcDriveFollower,cfDriveMount-cfDriveThickness,-1,cfDriveThickness),'drive-follower-nut',[0,-120,-30],{axis:[0,-1,0],pivot:[dcDriveFollower[0],0,dcDriveFollower[1]],turn:Math.ceil(cfNutH/cfPitch)*TAU});")
# For standalone parts, make stud point up and show the nut's locking crown.
r("mode==='rodlinkasm'?[.61,-.65,.46]:mode==='tripbracket'","mode==='rodlinkasm'?[.61,-.65,.46]:mode==='camfollower'?[.60,.38,.70]:mode==='followernut'?[.46,.79,.40]:mode==='tripbracket'")
r("let r=unit(cross(mode==='rockerspringcollar'?[1,0,0]:[0,0,1],d)),u=unit(cross(d,r));","let r=unit(cross(mode==='camfollower'?[0,1,0]:mode==='rockerspringcollar'?[1,0,0]:[0,0,1],d)),u=unit(cross(d,r));")
r('wall(outer,rows,metal,false);','if(lockBore>0){\n  // The cone intersects each hex flat at a different height. Put vertices\n  // right on that analytic intersection; no stepped lighting/triangle seam.\n  const bounds=a=>{const h=roundedHex(a);return [bottom+bottomDepth*(h-bottomRadius)/(R-bottomRadius),top-crownDepth*(h-crownRadius)/(R-crownRadius)]};\n  function at(a,k){const h=roundedHex(a),[yb,yt]=bounds(a);return [pos(bottomRadius,a,bottom),pos(h,a,yb),pos(h,a,yt),pos(crownRadius,a,top)][k]}\n  function normal(a,k){const r=roundedHex(a),e=1e-5,dr=(roundedHex(a+e)-roundedHex(a-e))/(2*e);\n   if(k===1)return unit([Math.cos(a)+dr/r*Math.sin(a),0,Math.sin(a)-dr/r*Math.cos(a)]);\n   const slope=k===0?(R-bottomRadius)/bottomDepth:-(R-crownRadius)/crownDepth;\n   return unit([Math.cos(a),-slope,Math.sin(a)]);\n  }\n  for(let j=0;j<A.length-1;j++)for(let k=0;k<3;k++){\n   const a=A[j],b=A[j+1],na=normal(a,k),nb=normal(b,k);\n   quad(buf,at(a,k),at(b,k),at(b,k+1),at(a,k+1),metal,na,nb,nb,na);\n  }\n }else wall(outer,rows,metal,false);')
r('const angles=Array.from({length:73},(_,i)=>i*TAU/72);','const angularN=lockBore>0?144:72,angles=Array.from({length:angularN+1},(_,i)=>i*TAU/angularN);')
p.write_text(s)
