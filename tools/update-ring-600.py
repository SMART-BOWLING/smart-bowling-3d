"""919-000-600 / 5000-137 (HO-137) in installed state.
Dimensions from American Ring and Rotor Clip standards. Analytic tapered
ring with mirrored tool lugs, genuine holes, and matching internal grooves.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def r(a,b,count=1):
 global s
 assert s.count(a)==count,(a[:90],s.count(a),count)
 s=s.replace(a,b)
r('const castMedSeat={throat:12.75,groove:13.54,ringOuter:13.49,ringInner:11.91,width:1.10,ringT:1.00};',
'''// 919000600 / 5000-137 = HO-137 internal, nominal installed state.
// Rotor Clip: bore 1.375, groove D 1.461/W .056, T .050,
// clearance L2 1.070, gap G .297, Smax .130/Smin .063, hole .0845 inch.
const medIn=25.4*gearScale,medT=.050*medIn,medW=.056*medIn;
const castMedSeat={throat:1.375*medIn/2,groove:1.461*medIn/2,ringOuter:1.461*medIn/2-.012,
 ringInner:1.070*medIn/2,width:medW,ringT:medT,ringOffset:4.2+medT/2,grooveOffset:4.2+medW/2};''')
r('// Open-ended retaining ring: interrupted steel annulus with inward plier lugs',
'''// 5000-137 HO-style taper: an eccentric circular inner profile, open
// nominal gap, rounded inward-facing lugs and full through-holes. The
// deepest inward point is the catalogued clearance diameter in the groove.
function castMedRing(x,z,y,dir,travel,stage,out=null){
 const ro=castMedSeat.ringOuter,clear=castMedSeat.ringInner,halfGap=.297*medIn/2,
  t=castMedSeat.ringT,Smax=.130*medIn,Smin=.063*medIn,delta=(Smax-Smin)/2,ir=ro-Smax+delta,
  lugR=.0777*medIn,Cz=halfGap+lugR,Cx=Math.sqrt((clear+lugR)**2-Cz*Cz),hole=.0845*medIn/2;
 const theta=Math.asin((halfGap+.30)/ro),phi=32*PI/180,
  O=[ro*Math.cos(theta),ro*Math.sin(theta)],I=[delta+ir*Math.cos(phi),ir*Math.sin(phi)],U=[O];
 const cubic=(arr,b,c,d)=>{
  const a=arr.at(-1);for(let i=1;i<=16;i++){const q=i/16,u=1-q;arr.push([u**3*a[0]+3*u*u*q*b[0]+3*u*q*q*c[0]+q**3*d[0],u**3*a[1]+3*u*u*q*b[1]+3*u*q*q*c[1]+q**3*d[1]])}
 };
 cubic(U,[O[0]+.02,O[1]-.15],[O[0]-.14,halfGap],[O[0]-.32,halfGap]);
 U.push([Cx,halfGap]);
 for(let j=1;j<=64;j++){const a=-PI/2-PI*j/64;U.push([Cx+lugR*Math.cos(a),Cz+lugR*Math.sin(a)])}
 cubic(U,[Cx+.55,Cz+lugR],[I[0]+.55,I[1]-.88],I);
 const P=[];
 for(let j=0;j<=240;j++){const a=theta+(TAU-2*theta)*j/240;P.push([ro*Math.cos(a),ro*Math.sin(a)])}
 P.push(...U.slice(1).map(([a,b])=>[a,-b]));
 for(let j=1;j<=220;j++){const a=TAU-phi-(TAU-2*phi)*j/220;P.push([delta+ir*Math.cos(a),ir*Math.sin(a)])}
 P.push(...U.slice(1,-1).reverse());
 const holes=[castCircle(Cx,Cz,hole,72),castCircle(Cx,-Cz,hole,72)];
 const make=()=>{
  const at=mainCasting.length;
  castFace([P,...holes],y-t/2,y+t/2,[.18,.19,.20],.028);
  for(let i=at;i<mainCasting.length;i+=9){mainCasting[i]+=x;mainCasting[i+2]+=z}
 };
 if(out){const at=mainCasting.length;make();for(const v of mainCasting.splice(at))out.push(v)}
 else castPiece('castringmed',dir,travel,stage,make);
}
// Open-ended retaining ring: interrupted steel annulus with inward plier lugs''')
r("function castClip(x,z,y,ro,ri,id,axis,dir,travel,stage,out=null){","function castClip(x,z,y,ro,ri,id,axis,dir,travel,stage,out=null){\n if(id==='castringmed')return castMedRing(x,z,y,dir,travel,stage,out);")
r('({t:y+side*4.75,r:castMedSeat.groove,w:castMedSeat.width})','({t:y+side*castMedSeat.grooveOffset,r:castMedSeat.groove,w:castMedSeat.width})')
r('castClip(0,0,y+side*4.75,castMedSeat.ringOuter','castClip(0,0,y+side*castMedSeat.ringOffset,castMedSeat.ringOuter')
r('{t:lo-4.75,r:castMedSeat.groove,w:castMedSeat.width},{t:hi+4.75,r:castMedSeat.groove,w:castMedSeat.width}','{t:lo-castMedSeat.grooveOffset,r:castMedSeat.groove,w:castMedSeat.width},{t:hi+castMedSeat.grooveOffset,r:castMedSeat.groove,w:castMedSeat.width}')
r('castClip(x,z,lo-4.75,castMedSeat.ringOuter','castClip(x,z,lo-castMedSeat.ringOffset,castMedSeat.ringOuter')
r('castClip(x,z,hi+4.75,castMedSeat.ringOuter','castClip(x,z,hi+castMedSeat.ringOffset,castMedSeat.ringOuter')
r("(key==='outer'?-20.45:16.15+spacer064DriveShift)-bounds(1)","(key==='outer'?-15.7-castMedSeat.ringOffset:11.4+spacer064DriveShift+castMedSeat.ringOffset)-bounds(1)")
r("dcAdd('castringmed','drivearm-circlip-'+key,['drivearmasm'],copy,'drive-circlips',[0,key==='outer'?-155:155,0]);",
"""const clipDir=key==='outer'?-1:1;
 dcAdd('castringmed','drivearm-circlip-'+key,['drivearmasm'],copy,'drive-circlips',[0,155*clipDir,0],{waypoints:[[0,[0,0,0]],[.16,[0,0,0]],[.42,[0,14*clipDir,0]],[1,[0,155*clipDir,0]]]});""")
# In a selection, display all 10 installed physical instances; single article view remains one.
r("const list=castPieceBuffers[id],count=castAll||hasBaseCast||isGroup&&id==='castspacer'&&show(id)?list.length:1;","const list=castPieceBuffers[id],count=castAll||hasBaseCast||isGroup&&['castspacer','castringmed'].includes(id)&&show(id)?list.length:1;")
# A clear nearly face-on thumbnail and initial view: the two actual holes can be seen.
r("mode==='shaftring'?[.4,-.85,.5]:mode==='carriagepin'","mode==='shaftring'?[.4,-.85,.5]:mode==='castringmed'?[.22,-.97,.17]:mode==='carriagepin'")
r("if(link){const old=r;r=u.map(x=>-x);u=old}","if(link||mode==='castringmed'){const old=r;r=u.map(x=>-x);u=old}")
# Snap rings compress within the housing before extraction, then relax.
r("k=1-.063*step(q,0,.04)*(1-step(q,.13,.20));axis='y';","k=1-(1-(castMedSeat.throat-.07)/castMedSeat.ringOuter)*step(q,0,.04)*(1-step(q,.13,.20));axis='y';")
r("queue(e.m,o[1],angle,o[0]+park,o[2],e.axis||e.pivot?{axis:e.axis||[0,-1,0],pivot:e.pivot||[0,0,0]}:null);",
"""let extraPose=e.axis||e.pivot?{axis:e.axis||[0,-1,0],pivot:e.pivot||[0,0,0]}:null;
    if(e.key.startsWith('drivearm-circlip-')){
     const q=(isGroup||extraParent)?phases('drive-circlips'):0,
      k=1-(1-(castMedSeat.throat-.07)/castMedSeat.ringOuter)*step(q,0,.16)*(1-step(q,.42,.62));
     extraPose={...(extraPose||{}),scale:[k,1,k],center:[dcDrivePivot[0],0,dcDrivePivot[1]]};
    }
    queue(e.m,o[1],angle,o[0]+park,o[2],extraPose);""")
# dcDrivePivot is scoped to registry IIFE; attach center metadata to each e.
r("{waypoints:[[0,[0,0,0]],[.16,[0,0,0]],[.42,[0,14*clipDir,0]],[1,[0,155*clipDir,0]]]});","{clipCenter:[dcDrivePivot[0],0,dcDrivePivot[1]],waypoints:[[0,[0,0,0]],[.16,[0,0,0]],[.42,[0,14*clipDir,0]],[1,[0,155*clipDir,0]]]});")
r("center:[dcDrivePivot[0],0,dcDrivePivot[1]]","center:e.clipCenter||[7,0,-128]")
p.write_text(s)
