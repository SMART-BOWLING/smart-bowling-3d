(function(){
'use strict';
/* 088-000-192, reconstructed visually from the exact part photo and drawing.
   Coordinates are proportional model units, not measured engineering dimensions. */
const PI=Math.PI,TAU=2*PI,H=33,R=50;
const METAL=[.69,.70,.71],EDGE=[.43,.45,.47],BLUE=[.065,.255,.61],FASTENER=[.69,.72,.74],DARK=[.19,.21,.24];
let plate=[],bracket=[],screws=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y,x=0,z=0)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=unit(cross(sub(b,a),sub(c,a)));for(const [p,q] of [[a,na||n],[b,nb||n],[c,nc||n]])buf.push(...p,...q,...col)}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),sg=inner?-1:1,s=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N,na=unit([Math.cos(a)*sg,s*sg,Math.sin(a)*sg]),nb=unit([Math.cos(b)*sg,s*sg,Math.sin(b)*sg]);quad(buf,pos(r0,a,y0,x,z),pos(r0,b,y0,x,z),pos(r1,b,y1,x,z),pos(r1,a,y1,x,z),col,na,nb,nb,na)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),n=[0,top?1:-1,0];
 for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;quad(buf,pos(ri,a,y,x,z),pos(ro,a,y,x,z),pos(ro,b,y,x,z),pos(ri,b,y,x,z),col,n)}
}
function solidBox(buf,x0,x1,y0,y1,z0,z1,col,angle=0,cx=0,cz=0){
 const P=(x,y,z)=>[cx+x*Math.cos(angle)-z*Math.sin(angle),y,cz+x*Math.sin(angle)+z*Math.cos(angle)];
 const vertices=[P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)];
 for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])quad(buf,...f.map(i=>vertices[i]),col);
}
/* Stamped steel disc: keyed centre and the shaped punch opening.
   The real opening has a sloping upper edge and two narrow rounded reliefs
   wrapping around the root of the formed tongue (not a simple rectangle). */
const outer=48.15,ax=-14.8,bx=13.15,ex=15.6,bz=38.4;
const topZ=x=>27.2-.137*(x-ax),relief=2.15;
const az=topZ(bx),topTip=topZ(ex),roundR=relief/2;
const corners=[[ax,topZ(ax)],[ex,topTip]];
for(let i=1;i<=12;i++){const a=-PI/2+PI*i/12;corners.push([ex+roundR*Math.cos(a),topTip+roundR+roundR*Math.sin(a)])}
corners.push([bx,topZ(bx)+relief],[bx,bz-relief],[ex,bz-relief]);
for(let i=1;i<=12;i++){const a=-PI/2+PI*i/12;corners.push([ex+roundR*Math.cos(a),bz-roundR+roundR*Math.sin(a)])}
corners.push([ax,bz]);
// Exact visual profile: round centre with two opposed key extensions.
// The shoulders are straight, while both outer ends follow a circular arc.
const centerRadius=8.30,keyRadius=10.45,keyHalfWidth=5.10;
// Key extensions are deliberately NOT 180 degrees apart. From the rear
// reference, relative to the rectangular opening and opposite rivet,
// one key is shifted toward its partner. Both mating profiles use this
// same asymmetric angular layout; the surrounding wear marks are omitted.
const keys=[95*PI/180,288*PI/180];
function keyedRadius(a,core,outer,half){
 let r=core;
 for(const c of keys){
  const d=Math.abs(Math.atan2(Math.sin(a-c),Math.cos(a-c)));
  if(d<PI/2)r=Math.max(r,Math.min(outer,half/Math.max(Math.sin(d),1e-9)));
 }
 return r;
}
const rho=a=>keyedRadius(a,centerRadius,keyRadius,keyHalfWidth);
const wrap=a=>(a%TAU+TAU)%TAU;
let angles=Array.from({length:257},(_,i)=>i*TAU/256);
for(const [x,z] of corners)angles.push(wrap(Math.atan2(z,x)));
for(const r of [centerRadius,keyRadius])for(const c of keys){const d=Math.asin(keyHalfWidth/r);angles.push(wrap(c-d),wrap(c+d))}
angles=angles.sort((a,b)=>a-b).filter((a,i,arr)=>!i||a-arr[i-1]>1e-7);
// Intersect each angular wedge with the actual concave punch contour.
// At an angular vertex the boundary is evaluated using the same edge on
// both ends of the wedge, so even the narrow relief slots remain open.
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
function edgeRadius(a,i){
 const d=[Math.cos(a),Math.sin(a)],p=corners[i],q=corners[(i+1)%corners.length],e=[q[0]-p[0],q[1]-p[1]];
 return cross2(p,e)/cross2(d,e);
}
function hitEdges(a){
 const d=[Math.cos(a),Math.sin(a)],hits=[];
 for(let i=0;i<corners.length;i++){
  const p=corners[i],q=corners[(i+1)%corners.length],e=[q[0]-p[0],q[1]-p[1]],den=cross2(d,e);
  if(Math.abs(den)<1e-9)continue;
  const r=cross2(p,e)/den,u=cross2(p,d)/den;
  if(r>0&&u>=0&&u<1)hits.push({i,r});
 }
 return hits.sort((a,b)=>a.r-b.r).map(h=>h.i);
}
function patch(a,b,ra,rb,sa,sb,y,top,col){quad(plate,pos(ra,a,y),pos(sa,a,y),pos(sb,b,y),pos(rb,b,y),col,[0,top?1:-1,0])}
for(let j=0;j<angles.length-1;j++){
 const a=angles[j],b=angles[j+1],hits=hitEdges((a+b)/2);
 for(const [y,top] of [[0,false],[2.1,true]]){
  let ra=rho(a),rb=rho(b);
  for(let i=0;i+1<hits.length;i+=2){
   const sa=edgeRadius(a,hits[i]),sb=edgeRadius(b,hits[i]);
   patch(a,b,ra,rb,sa,sb,y,top,METAL);
   ra=edgeRadius(a,hits[i+1]);rb=edgeRadius(b,hits[i+1]);
  }
  patch(a,b,ra,rb,outer,outer,y,top,METAL);
 }
 quad(plate,pos(rho(a),a,0),pos(rho(b),b,0),pos(rho(b),b,2.1),pos(rho(a),a,2.1),EDGE,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1))
}
for(let j=0;j<corners.length;j++){
 const [x,z]=corners[j],[x2,z2]=corners[(j+1)%corners.length];
 quad(plate,[x,0,z],[x2,0,z2],[x2,2.1,z2],[x,2.1,z],EDGE)
}
// Stamped outer rim: modest raised flange on the opposite face
// (blue retaining bracket facing down), with a rounded rolled edge.
const rimBottom=-1.75,rimInner=48.35;
cylinder(plate,49.25,49.84,rimBottom,-1.20,EDGE);
cylinder(plate,49.84,50,-1.20,.4,EDGE);
cylinder(plate,50,50,.4,1.30,EDGE);
// Front face slopes DOWN toward the outer edge, with no raised lip.
cylinder(plate,50,49.65,1.30,1.60,METAL);
cylinder(plate,49.65,outer,1.60,2.1,METAL);
cylinder(plate,rimInner,outer,rimBottom,0,METAL,true);
annulus(plate,49.25,rimInner,rimBottom,METAL,false);
// Tongue profile traced from the supplied side-view sketch: short low
// slope (62:26), long horizontal shelf (73), then the raised end
// leaning slightly left (6:36 slope). Sketch is scaled to the opening; the tip rises just above the blue casting.
const midY=1.425,t=1.35,rootX=bx-.05,sketchScale=.09,cornerR=.7;
const profile=[
 [bx+.9,midY],
 [rootX,midY],
 [rootX-62*sketchScale,midY+26*sketchScale],
 [rootX-135*sketchScale,midY+26*sketchScale],
 [rootX-135*sketchScale-(11.75-midY-26*sketchScale)/6,11.75]
];
const tipY=profile.at(-1)[1],fold=[];
const angle=(dx,dy)=>Math.atan2(dy,-dx);
const add=(x,y,a)=>fold.push({x,y,a});
add(...profile[0],0);
for(let j=1;j<profile.length-1;j++){
 const p=profile[j],a=profile[j-1],b=profile[j+1];
 const L=Math.hypot(p[0]-a[0],p[1]-a[1]),M=Math.hypot(b[0]-p[0],b[1]-p[1]);
 const u=[(p[0]-a[0])/L,(p[1]-a[1])/L],v=[(b[0]-p[0])/M,(b[1]-p[1])/M];
 const delta=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])));
 const trim=Math.min(.93*Math.tan(delta/2),L*.35,M*.35);
 const A=[p[0]-u[0]*trim,p[1]-u[1]*trim],B=[p[0]+v[0]*trim,p[1]+v[1]*trim];
 add(...A,angle(...u));
 for(let k=1;k<=18;k++){
  const w=k/18,q=1-w;
  const x=q*q*A[0]+2*q*w*p[0]+w*w*B[0],y=q*q*A[1]+2*q*w*p[1]+w*w*B[1];
  const dx=q*(p[0]-A[0])+w*(B[0]-p[0]),dy=q*(p[1]-A[1])+w*(B[1]-p[1]);
  add(x,y,angle(dx,dy));
 }
}
const q=fold.at(-1),p=profile.at(-1),a=angle(p[0]-q.x,p[1]-q.y);
for(let i=1;i<=16;i++)add(q.x+(p[0]-q.x)*i/16,q.y+(p[1]-q.y)*i/16,a);
const sheetPoint=(p,side,u)=>{
 const k=Math.max(0,p.y-(tipY-cornerR)),inset=cornerR-Math.sqrt(Math.max(0,cornerR**2-k**2));
 const slope=Math.max(0,Math.min(1,(rootX-p.x)/(141*sketchScale)));
 const zlo=topZ(p.x)+relief-.18+inset,zhi=bz-relief+.12-inset;
 // Free edge is subtly swept at the lower end as on the reference.
 const skew=1.5*u*slope;
 return [p.x+skew+side*(t/2)*Math.sin(p.a),p.y+side*(t/2)*Math.cos(p.a),zlo+(zhi-zlo)*u];
};
const sheetNormal=(p,side)=>[side*Math.sin(p.a),side*Math.cos(p.a),0];
for(let j=0;j<fold.length-1;j++){
 const a=fold[j],b=fold[j+1];
 for(const side of [1,-1]){
  const na=sheetNormal(a,side),nb=sheetNormal(b,side);
  quad(plate,sheetPoint(a,side,0),sheetPoint(b,side,0),sheetPoint(b,side,1),sheetPoint(a,side,1),side>0?METAL:EDGE,na,nb,nb,na);
 }
 for(const u of [0,1])quad(plate,sheetPoint(a,-1,u),sheetPoint(b,-1,u),sheetPoint(b,1,u),sheetPoint(a,1,u),METAL,[0,0,u===0?-1:1]);
}
const tip=fold[fold.length-1];quad(plate,sheetPoint(tip,-1,0),sheetPoint(tip,1,0),sheetPoint(tip,1,1),sheetPoint(tip,-1,1),METAL,[0,1,0]);
// Blue retainer traced from the supplied photograph, in the x/z plane.
// The integral lobes have flat shoulders and angled inside walls, with the
// square left heel and rounded, swept-back right heel of the actual casting.
const yL=2.2,yH=11.1,centers=[-PI/2,PI/6,5*PI/6];
function arc(r,a,b,N){return Array.from({length:N+1},(_,i)=>{const t=a+(b-a)*i/N;return [r*Math.cos(t),r*Math.sin(t)]})}
const blueTrace=[
 ...arc(25.1,2.10,TAU+1.00,130),
 [13.2,21.3],[11.4,20.1],[9.8,18.1],[8.0,15.0],[7.1,11.4],
 [8.6,9.0],[10.1,6.2],[11.3,2.25],[19.15,2.25],[19.85,1.5],
 ...arc(19.9,.075,-1.283,43),
 [5.65,-19.10],[5.55,-10.6],[4.9,-10.5],[3,-10.84],[0,-11.0],[-3,-10.84],[-4.9,-10.5],[-5.55,-10.6],[-5.65,-19.10],
 ...arc(19.9,-1.859,-PI-.075,43),
 [-19.15,2.25],[-10.1,2.25],[-10.2,4.0],[-9.0,6.3],[-6.85,8.7],
 [-7.5,11.6],[-9.5,16.8],[-9.2,18.25],[-7.9,18.55],[-4.1,18.55],
 [-4.1,22.0],[-11.7,22.0]
];
function dist2(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function roundContour(P,r=.53){
 P=P.filter((p,i)=>!i||dist2(p,P[i-1])>.045);
 const out=[];
 for(let i=0;i<P.length;i++){
  const p=P[i],a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],da=dist2(p,a),db=dist2(p,b);
  if(da<1e-8||db<1e-8)continue;
  const t=Math.min(r,da*.32,db*.32),A=p.map((x,j)=>x+(a[j]-x)*t/da),B=p.map((x,j)=>x+(b[j]-x)*t/db);
  for(let k=0;k<=3;k++){let u=k/3,v=1-u;out.push([v*v*A[0]+2*u*v*p[0]+u*u*B[0],v*v*A[1]+2*u*v*p[1]+u*u*B[1]])}
 }
 return out;
}
const blueOuter=roundContour(blueTrace);
function arcSlot(c,r,half,w){
 const A=c-half,B=c+half;
 const out=arc(r+w,A,B,28);
 const end=[r*Math.cos(B),r*Math.sin(B)];
 for(let i=1;i<=12;i++){const a=B+PI*i/12;out.push([end[0]+w*Math.cos(a),end[1]+w*Math.sin(a)])}
 out.push(...arc(r-w,B,A,28).slice(1));
 const beg=[r*Math.cos(A),r*Math.sin(A)];
 for(let i=1;i<12;i++){const a=A+PI+PI*i/12;out.push([beg[0]+w*Math.cos(a),beg[1]+w*Math.sin(a)])}
 return out;
}
const topSlot=roundContour([[-3.15,-23.25],[3.15,-23.25],[3.15,-21.55],[-3.15,-21.55]],.52);
const holes=[topSlot,arcSlot(.55,22.55,.19,.9),arcSlot(PI-.55,22.55,.19,.9)];
const area=p=>p.reduce((s,a,i)=>s+cross2(a,p[(i+1)%p.length]),0)/2;
function insetContour(P,d){
 const sign=Math.sign(area(P));
 return P.map((p,i)=>{
  const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];
  const l=dist2(p,a),r=dist2(p,b),n0=[-(p[1]-a[1])*sign/l,(p[0]-a[0])*sign/l],n1=[-(b[1]-p[1])*sign/r,(b[0]-p[0])*sign/r];
  const K=d/Math.max(.35,1+n0[0]*n1[0]+n0[1]*n1[1]);
  return [p[0]+(n0[0]+n1[0])*K,p[1]+(n0[1]+n1[1])*K];
 });
}
function planarFace(buf,contours,y,col,top){
 const edges=contours.flatMap(P=>P.map((p,i)=>[p,P[(i+1)%P.length]])).filter(([a,b])=>Math.abs(a[0]-b[0])>1e-9);
 const xs=contours.flatMap(P=>P.map(p=>p[0])).sort((a,b)=>a-b).filter((x,i,v)=>!i||x-v[i-1]>1e-7);
 const at=([a,b],x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 for(let i=0;i<xs.length-1;i++){
  const x=xs[i],X=xs[i+1],m=(x+X)/2;
  const H=edges.filter(([a,b])=>m>Math.min(a[0],b[0])&&m<Math.max(a[0],b[0])).sort((a,b)=>at(a,m)-at(b,m));
  for(let k=0;k+1<H.length;k+=2){
   const a=H[k],b=H[k+1];
   quad(buf,[x,y,at(a,x)],[X,y,at(a,X)],[X,y,at(b,X)],[x,y,at(b,x)],col,[0,top?1:-1,0]);
  }
 }
}
const outlines=[blueOuter,...holes];
const bevelTop=outlines.map((P,i)=>insetContour(P,i?-.13:.24));
const bevelBottom=outlines.map((P,i)=>insetContour(P,i?-.10:.22));
planarFace(bracket,bevelTop,yH,BLUE,true);
planarFace(bracket,bevelBottom,yL,BLUE,false);
for(let h=0;h<outlines.length;h++){
 const P=outlines[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[bevelBottom[h],yL],[P,yL+.3],[P,yH-.45],[bevelTop[h],yH]];
 for(let l=0;l<layers.length-1;l++){
  const [A,ya]=layers[l],[B,yb]=layers[l+1];
  for(let j=0;j<P.length;j++){
   const k=(j+1)%P.length,p=A[j],q=A[k],r=B[k],s=B[j],v=(p,y)=>[p[0],y,p[1]];
   const n=unit(cross(sub(v(s,yb),v(p,ya)),sub(v(q,ya),v(p,ya)))).map(v=>v*sign);
   quad(bracket,v(p,ya),v(q,ya),v(r,yb),v(s,yb),BLUE,n);
  }
 }
}
for(const h of holes)planarFace(plate,[h],2.115,[.055,.068,.09],true);
// Fasteners sit flush in the solid integral lugs.
for(const angle of centers){
 const rr=16.6,x=rr*Math.cos(angle),z=rr*Math.sin(angle);
 cylinder(screws,2.65,3.5,yH-.6,yH-.17,FASTENER,false,0,TAU,x,z);
 cylinder(screws,3.5,3.15,yH-.17,yH+.48,FASTENER,false,0,TAU,x,z);
 // Real six-flat recessed socket.
 for(let j=0;j<6;j++){
   const a=j*TAU/6,b=(j+1)*TAU/6;const ia=pos(1.25,a,yH+.48,x,z),ib=pos(1.25,b,yH+.48,x,z);
   const na=pos(3.15,a,yH+.48,x,z),nb=pos(3.15,b,yH+.48,x,z); 
   // subdivide the outer arc for the round cap, with a hexagonal inner edge.
   for(let k=0;k<12;k++){let u=k/12,v=(k+1)/12,A=a+(b-a)*u,B=a+(b-a)*v,lia=ia.map((q,i)=>q+(ib[i]-q)*u),lib=ia.map((q,i)=>q+(ib[i]-q)*v);quad(screws,lia,pos(3.15,A,yH+.48,x,z),pos(3.15,B,yH+.48,x,z),lib,FASTENER,[0,1,0])}
   quad(screws,ia,ib,pos(1.25,b,yH+.07,x,z),pos(1.25,a,yH+.07,x,z),DARK);
   tri(screws,[x,yH+.07,z],pos(1.25,a,yH+.07,x,z),pos(1.25,b,yH+.07,x,z),DARK,[0,1,0]);
 }
 // Hollow formed rivet tail on the back, matching the photograph.
 const rivetR=2.55,rivetHole=1.17;
 cylinder(plate,rivetR-.2,rivetR,-.68,-.1,EDGE,false,0,TAU,x,z);
 annulus(plate,rivetR-.2,rivetHole,-.68,FASTENER,false,0,TAU,x,z);
 cylinder(plate,rivetHole,rivetHole,-.68,-.04,DARK,true,0,TAU,x,z);
 annulus(plate,rivetHole,0,-.035,DARK,false,0,TAU,x,z)
}
// Assembly 070-006-686 in 088-000-192: preserve both source parts.
// The pinion's geared head is on the blue side; its keyed sleeve end seats
// in the punched disc, with the bronze bore visible from behind.
const sourcePinion=(()=>{
/* Approximate visual reconstruction. All dimensions in mm. */
const PI=Math.PI,TAU=2*PI,Z=16,H=44.45,HOLE_Y=30.6,HOLE_R=1.55;
const STEEL=[.57,.59,.61],BRONZE=[.54,.34,.17],STEEL_HOLE=[.31,.33,.35],BRONZE_HOLE=[.39,.23,.10];
const steel=[],bronze=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,colour,nA=null,nB=nA,nC=nA){
 let n=unit(cross(sub(b,a),sub(c,a)));
 for(const [p,q] of [[a,nA||n],[b,nB||n],[c,nC||n]])buf.push(...p,...q,...colour);
}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),sign=inner?-1:1;
 const slope=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){let a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;let n=unit([Math.cos(a)*sign,slope*sign,Math.sin(a)*sign]),nn=unit([Math.cos(b)*sign,slope*sign,Math.sin(b)*sign]);quad(buf,pos(r0,a,y0),pos(r0,b,y0),pos(r1,b,y1),pos(r1,a,y1),col,n,nn,nn,n)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),n=[0,top?1:-1,0];
 for(let j=0;j<N;j++){let a=a0+(a1-a0)*j/N,b=a0+(a1-a0)*(j+1)/N;quad(buf,pos(ri,a,y),pos(ro,a,y),pos(ro,b,y),pos(ri,b,y),col,n)}
}
/* Continuous round bore, with two real cross-drilled holes. */
function cylWithHoles(buf,r,y0,y1,col,inner=false){
 const delta=Math.asin(HOLE_R/r),ly=HOLE_Y-HOLE_R,hy=HOLE_Y+HOLE_R;
 cylinder(buf,r,r,y0,ly,col,inner);cylinder(buf,r,r,hy,y1,col,inner);
 cylinder(buf,r,r,ly,hy,col,inner,delta,PI-delta);cylinder(buf,r,r,ly,hy,col,inner,PI+delta,TAU-delta);
 for(const h of [0,PI]){
  const N=64;
  function points(t){
   const u=Math.cos(t),v=Math.sin(t),s=1/Math.max(Math.abs(u),Math.abs(v));
   const a=h+Math.asin(HOLE_R*u/r),b=h+Math.asin(HOLE_R*u*s/r);
   return {i:pos(r,a,HOLE_Y+HOLE_R*v),o:pos(r,b,HOLE_Y+HOLE_R*v*s),ni:rad(a,inner?-1:1),no:rad(b,inner?-1:1)}
  }
  for(let j=0;j<N;j++){let a=points(j*TAU/N),b=points((j+1)*TAU/N);quad(buf,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
 }
}
function holeWalls(buf,rOuter,rInner,col){
 for(const h of [0,PI]){
  function point(r,t){return pos(r,h+Math.asin(HOLE_R*Math.cos(t)/r),HOLE_Y+HOLE_R*Math.sin(t))}
  function norm(t){return unit([-Math.sin(h)*-Math.cos(t),-Math.sin(t),-Math.cos(h)*Math.cos(t)])}
  for(let j=0;j<64;j++){let a=j*TAU/64,b=(j+1)*TAU/64;quad(buf,point(rOuter,a),point(rInner,a),point(rInner,b),point(rOuter,b),col,norm(a),norm(a),norm(b),norm(b))}
 }
}
const R=13.8,BR=11.14,BORE=9.55;
const toothProfile=[[-.5,15.4],[-.34,15.4],[-.285,15.65],[-.245,16.3],[-.2,17.55],[-.16,19.05],[.16,19.05],[.2,17.55],[.245,16.3],[.285,15.65],[.34,15.4]];
const edge=[];
for(let k=0;k<Z;k++)for(const [f,r] of toothProfile)edge.push({a:(k+f)*TAU/Z,r,k});
// The timing tooth has a square machined step at the end facing the keyed nose.
// The other fifteen teeth retain the normal tooth profile.
function gearRing(y,inset,cut=0){return edge.map(e=>pos(e.r-inset-(e.k===0?cut*Math.max(0,(e.r-17.55)/(19.05-17.55)):0),e.a,y))}
const gearLayers=[gearRing(1.35,.35),gearRing(1.95,0),gearRing(13.9,0),gearRing(13.9,0,1.2),gearRing(15.35,0,1.2),gearRing(15.95,.35,1.2)];
for(let j=0;j<gearLayers.length-1;j++)for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=gearLayers[j][i],b=gearLayers[j][n],c=gearLayers[j+1][n],d=gearLayers[j+1][i];
 if(j===2){
  // Identical axial height on both rings makes the timing cut a flat
  // shoulder. Emit only the changed strip, perpendicular to the tooth axis.
  if(Math.hypot(...sub(a,d))+Math.hypot(...sub(b,c))>1e-9){
   if(Math.hypot(...sub(a,d))>1e-9)tri(steel,a,c,d,STEEL,[0,1,0]);
   if(Math.hypot(...sub(b,c))>1e-9)tri(steel,a,b,c,STEEL,[0,1,0]);
  }
 }else{
  let nn=unit(cross(sub(b,a),sub(d,a)));if(dot(nn,[a[0],0,a[2]])<0)nn=nn.map(x=>-x);quad(steel,a,b,c,d,STEEL,nn);
 }
}
for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=edge[i].a,b=n?edge[n].a:edge[0].a+TAU;
 quad(steel,pos(BR,a,1.35),gearLayers[0][i],gearLayers[0][n],pos(BR,b,1.35),STEEL,[0,-1,0]);
 quad(steel,pos(R,a,15.95),gearLayers.at(-1)[i],gearLayers.at(-1)[n],pos(R,b,15.95),STEEL,[0,1,0]);
}
cylWithHoles(steel,R,15.95,42.40,STEEL,false);holeWalls(steel,R,BR,STEEL_HOLE);
// The final keyed nose is formed separately in the assembly coordinate
// system, matching the central punched opening instead of a generic notch.
const notchBase=42.4;
annulus(steel,R,BR,notchBase,STEEL,true);
// Inner wall of steel housing (visible when the bushing is exploded).
cylWithHoles(steel,BR,1.35,notchBase,STEEL,true);
const flange=13.65,linerOuter=BR-.055;
annulus(bronze,flange-.2,BORE,0,BRONZE,false);
cylinder(bronze,flange-.2,flange,0,.25,BRONZE);
cylinder(bronze,flange,flange,.25,1.1,BRONZE);
cylinder(bronze,flange,flange-.22,1.1,1.35,BRONZE);
annulus(bronze,flange-.22,linerOuter,1.35,BRONZE,true);
cylWithHoles(bronze,linerOuter,1.35,42.16-.25,BRONZE);
cylinder(bronze,linerOuter,linerOuter-.25,42.16-.25,42.16,BRONZE);
annulus(bronze,linerOuter-.25,BORE+.14,42.16,BRONZE,true);
cylinder(bronze,BORE,BORE+.14,42.16-.25,42.16,BRONZE,true);
cylWithHoles(bronze,BORE,0,42.16-.25,BRONZE,true);
holeWalls(bronze,linerOuter,BORE,BRONZE_HOLE);
return {steel,bronze};
})();
let pinionSteel=[],pinionBronze=[];
const gearScale=.73,gearSeat=2.135,gearEnd=42.4;
function seatPinion(src,dst){
 for(let i=0;i<src.length;i+=9){
  dst.push(src[i]*gearScale,gearSeat+(gearEnd-src[i+1])*gearScale,src[i+2]*gearScale,
   src[i+3],-src[i+4],src[i+5],src[i+6],src[i+7],src[i+8]);
 }
}
seatPinion(sourcePinion.steel,pinionSteel);
seatPinion(sourcePinion.bronze,pinionBronze);
// A small shoulder on the sleeve remains on the blue side. The final
// keyed end matches the disc outline, with two opposing extensions.
const noseSteel=[.57,.59,.61],noseBronze=[.54,.34,.17];
// Only the two raised castellations extend from the sleeve end. The
// continuous cylindrical collar stops at the shoulder, leaving two open
// sectors between the teeth, as in the original pinion photograph.
const noseTop=gearSeat,noseBottom=noseTop-2.10-gearScale,noseBore=7.94,noseOuter=a=>keyedRadius(a,8.16,13.8*gearScale,4.97);
const keySpan=Math.asin(4.97/8.16);
for(const centre of keys){
 const a0=centre-keySpan,a1=centre+keySpan;
 const angles=Array.from({length:81},(_,i)=>a0+(a1-a0)*i/80);
 for(const sign of [-1,1])angles.push(centre+sign*Math.asin(4.97/(13.8*gearScale)));
 angles.sort((a,b)=>a-b);
 for(let j=0;j<angles.length-1;j++){
  const a=angles[j],b=angles[j+1],ra=noseOuter(a),rb=noseOuter(b);
  quad(pinionSteel,pos(ra,a,noseBottom),pos(rb,b,noseBottom),pos(rb,b,noseTop),pos(ra,a,noseTop),noseSteel,rad(a),rad(b),rad(b),rad(a));
  quad(pinionSteel,pos(noseBore,a,noseBottom),pos(ra,a,noseBottom),pos(rb,b,noseBottom),pos(noseBore,b,noseBottom),noseSteel,[0,-1,0]);
  quad(pinionSteel,pos(noseBore,a,noseTop),pos(noseBore,b,noseTop),pos(noseBore,b,noseBottom),pos(noseBore,a,noseBottom),noseSteel,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1));
 }
 for(const a of [a0,a1]){
  const n=[Math.sin(a),0,-Math.cos(a)].map(x=>a===a0?x:-x);
  quad(pinionSteel,pos(noseBore,a,noseBottom),pos(noseOuter(a),a,noseBottom),pos(noseOuter(a),a,noseTop),pos(noseBore,a,noseTop),noseSteel,n);
 }
}
// The original bronze sleeve ends recessed INSIDE the steel shoulder.
 // No bronze lip is added on the castellated end: only the steel teeth
 // protrude there. The flange at the toothed gear end remains unchanged.
/* 070-006-676 Distributor Drive Sleeve: plain dark steel hollow tube.
   Profile inferred from catalog photograph; dimensions are proportional.
   It seats coaxially through the 070-006-679 bore, not part of 070-006-686. */
let driveSleeve=[],sleeveMetal=[.26,.28,.30],sleeveEnd=[.38,.40,.42],sleeveInner=[.22,.24,.26];
const sleeveR=6.90,sleeveBore=5.79,sleeveLow=-.30,sleeveHigh=gearSeat+gearEnd*gearScale,sleeveBevel=.17;
cylinder(driveSleeve,sleeveR-sleeveBevel,sleeveR,sleeveLow,sleeveLow+sleeveBevel,sleeveMetal);
cylinder(driveSleeve,sleeveR,sleeveR,sleeveLow+sleeveBevel,sleeveHigh-sleeveBevel,sleeveMetal);
cylinder(driveSleeve,sleeveR,sleeveR-sleeveBevel,sleeveHigh-sleeveBevel,sleeveHigh,sleeveMetal);
cylinder(driveSleeve,sleeveBore,sleeveBore,sleeveLow+sleeveBevel,sleeveHigh-sleeveBevel,sleeveInner,true);
cylinder(driveSleeve,sleeveBore+sleeveBevel,sleeveBore,sleeveLow,sleeveLow+sleeveBevel,sleeveEnd,true);
cylinder(driveSleeve,sleeveBore,sleeveBore+sleeveBevel,sleeveHigh-sleeveBevel,sleeveHigh,sleeveEnd,true);
annulus(driveSleeve,sleeveR-sleeveBevel,sleeveBore+sleeveBevel,sleeveLow,sleeveEnd,false);
annulus(driveSleeve,sleeveR-sleeveBevel,sleeveBore+sleeveBevel,sleeveHigh,sleeveEnd,true);
/* 070-006-126 friction disc (catalog item 5 on XLi EDGE manual p. 6-3).
   A plain dark friction annulus, seated on the back of the clutch plate.
   Photo gives approximately 0.78 inner/outer diameter; thickness 4 mm measured by the owner. */
let frictionDisc=[],frictionR=47.9,frictionBore=37.5,frictionTop=-.02,frictionBottom=frictionTop-4*gearScale,frictionBevel=.13;
const frictionColour=[.275,.285,.29],frictionEdge=[.22,.23,.24];
cylinder(frictionDisc,frictionR-frictionBevel,frictionR,frictionBottom,frictionBottom+frictionBevel,frictionEdge);
cylinder(frictionDisc,frictionR,frictionR,frictionBottom+frictionBevel,frictionTop-frictionBevel,frictionEdge);
cylinder(frictionDisc,frictionR,frictionR-frictionBevel,frictionTop-frictionBevel,frictionTop,frictionEdge);
cylinder(frictionDisc,frictionBore+frictionBevel,frictionBore,frictionBottom,frictionBottom+frictionBevel,frictionEdge,true);
cylinder(frictionDisc,frictionBore,frictionBore,frictionBottom+frictionBevel,frictionTop-frictionBevel,frictionEdge,true);
cylinder(frictionDisc,frictionBore,frictionBore+frictionBevel,frictionTop-frictionBevel,frictionTop,frictionEdge,true);
annulus(frictionDisc,frictionR-frictionBevel,frictionBore+frictionBevel,frictionTop,frictionColour,true);
annulus(frictionDisc,frictionR-frictionBevel,frictionBore+frictionBevel,frictionBottom,frictionColour,false);
/* 070-006-121: original flat clutch washer, black oxide.
   Manufacturer lists 0.64 in ID x 1.06 in OD x 0.05 in thick.
   First washer (item 8) is on rear of clutch plate; second instance
   is on the OUT side of adjusting worm. */
let clutchWasher=[],washerR=1.06*25.4*gearScale/2,washerBore=.64*25.4*gearScale/2,washerTop=noseBottom-.02,washerBottom=washerTop-.05*25.4*gearScale,washerBevel=.07;
const washerMetal=[.23,.245,.26],washerEdge=[.29,.30,.31];
cylinder(clutchWasher,washerR-washerBevel,washerR,washerBottom,washerBottom+washerBevel,washerEdge);
cylinder(clutchWasher,washerR,washerR,washerBottom+washerBevel,washerTop-washerBevel,washerMetal);
cylinder(clutchWasher,washerR,washerR-washerBevel,washerTop-washerBevel,washerTop,washerEdge);
cylinder(clutchWasher,washerBore+washerBevel,washerBore,washerBottom,washerBottom+washerBevel,washerEdge,true);
cylinder(clutchWasher,washerBore,washerBore,washerBottom+washerBevel,washerTop-washerBevel,washerMetal,true);
cylinder(clutchWasher,washerBore,washerBore+washerBevel,washerTop-washerBevel,washerTop,washerEdge,true);
annulus(clutchWasher,washerR-washerBevel,washerBore+washerBevel,washerTop,washerMetal,true);
annulus(clutchWasher,washerR-washerBevel,washerBore+washerBevel,washerBottom,washerMetal,false);
/* 070-006-130: pressed steel drive plate; original photos show a keyhole
   and two rounded oblong holes. The raised center faces the adjusting worm
   (away from the friction disc); unmeasured depth is a visual estimate. */
let drivePlate=[],dpR=49.0,dpTop=frictionBottom-.02,dpThickness=1.45,dpDepth=6.6,dpFloor=26.0,dpRim=38.7;
const dpMetal=[.37,.39,.40],dpEdge=[.27,.29,.30];
// The slit is a real split in a shallow formed screw surface.
// Preserve the flat outer friction rim. Near the bore the sheet follows the
// worm's helical flange; one edge is lifted, and the rise tapers out at the slit tip.
const screwPitch=5.1,screwGap=.045,screwStart=-PI/2+screwGap,screwTravel=TAU-2*screwGap;
const dpBase=r=>{const u=Math.min(1,Math.max(0,(r-dpFloor)/(dpRim-dpFloor)));return dpTop-dpDepth*(1-u*u*(3-2*u))};
const dpPhase=a=>((a+PI/2)%TAU+TAU)%TAU;
const dpThreadRise=a=>screwPitch*Math.min(1,Math.max(0,(dpPhase(a)-screwGap)/screwTravel));
const dpFade=r=>{const t=Math.min(1,Math.max(0,(r-14.2)/(25.35-14.2)));return 1-t*t*(3-2*t)};
// Direction follows the owner's correction. Each radial section remains
// flat; the rise is angular only, and the other end reaches the hub end.
// Threaded position: the split lip rotates past the plate slit. The
// inner formed plate follows the helical contact on the main overlap;
// outer friction face is unchanged.
const wormAssemblyAngle=PI,dpMateDrop=screwPitch*wormAssemblyAngle/screwTravel;
const wormH=.75*25.4*gearScale,wormTop=washerBottom-.02,wormBottom=wormTop-wormH,wormFlangeT=2.36;
const dpBottom=dpTop-dpDepth-dpThickness;
const wormShift=wormBottom+.9+wormFlangeT-(dpBottom-.025);
const plateEntryY=wormShift-wormFlangeT-dpThickness-.05,plateFinalY=plateEntryY+dpMateDrop;
const dpY=(r,a)=>dpBase(r)+(dpThreadRise(a)+plateFinalY)*dpFade(r);
const dpP=(r,a,top)=>pos(r,a,dpY(r,a)-(top?0:dpThickness));
const dpN=(r,a,top)=>{
 const dr=.015,da=.0008,sg=top?1:-1,dyR=(dpY(r+dr,a)-dpY(r-dr,a))/(2*dr);
 const dyA=dpFade(r)===0?0:(dpY(r,a+da)-dpY(r,a-da))/(2*da*Math.max(r,.1));
 return unit([(-dyR*Math.cos(a)+dyA*Math.sin(a))*sg,sg,(-dyR*Math.sin(a)-dyA*Math.cos(a))*sg])
};
const dpKeyR=8.22,dpKeyHalf=1.72,dpKeyTip=25.4;
const dpKeyStart=-PI/2+Math.asin(dpKeyHalf/dpKeyR),dpKeyEnd=3*PI/2-Math.asin(dpKeyHalf/dpKeyR);
const dpKey=arc(dpKeyR,dpKeyStart,dpKeyEnd,100);
dpKey.push([-dpKeyHalf,-dpKeyTip+dpKeyHalf]);
for(let j=1;j<=20;j++){let a=PI+PI*j/20;dpKey.push([dpKeyHalf*Math.cos(a),-dpKeyTip+dpKeyHalf+dpKeyHalf*Math.sin(a)])}
const dpSlot=(x0,x1)=>roundContour([[x0,26.5],[x1,26.5],[x1,29.75],[x0,29.75]],1.5);
const dpHoles=[dpKey,dpSlot(-18.5,-3.25),dpSlot(3.25,18.5)];
// Conforming polar grid: both neighbors and every cutout wall share
// identical edge vertices. Split rays where a contour crosses a grid ring,
// eliminating the T-junction cracks visible beside the raised slit.
const dpEdges=dpHoles.flatMap(P=>P.map((p,i)=>{const e=[p,P[(i+1)%P.length]];e.sign=Math.sign(area(P));return e}));
const dpAngle=(x,z)=>(Math.atan2(z,x)+TAU)%TAU;
const dpGrid=[...Array.from({length:33},(_,i)=>i*dpR/32),14.2,25.35,dpFloor,dpRim];
for(const P of dpHoles)for(let i=0;i<P.length;i++){
 const p=P[i],a=dpAngle(...p),before=dpAngle(...P[(i+P.length-1)%P.length]),after=dpAngle(...P[(i+1)%P.length]);
 const d=x=>Math.atan2(Math.sin(x-a),Math.cos(x-a));
 if(d(before)*d(after)>0)dpGrid.push(Math.hypot(...p));
}
dpGrid.sort((a,b)=>a-b);
const dpRings=dpGrid.filter((r,i,v)=>!i||r-v[i-1]>1e-7);
const rayAngles=[...Array.from({length:257},(_,i)=>i*TAU/256),...dpHoles.flatMap(P=>P.map(p=>dpAngle(...p)))];
for(const [p,q] of dpEdges){
 const dx=q[0]-p[0],dz=q[1]-p[1],aa=dx*dx+dz*dz,bb=2*(p[0]*dx+p[1]*dz);
 if(aa<1e-12)continue;
 for(const r of dpRings){
  const cc=p[0]*p[0]+p[1]*p[1]-r*r,dis=bb*bb-4*aa*cc;
  if(dis<0)continue;
  for(const u of [(-bb-Math.sqrt(dis))/(2*aa),(-bb+Math.sqrt(dis))/(2*aa)])if(u>1e-8&&u<1-1e-8)rayAngles.push(dpAngle(p[0]+dx*u,p[1]+dz*u));
 }
}
const dpAngles=rayAngles.sort((a,b)=>a-b).filter((a,i,v)=>!i||a-v[i-1]>1e-9);
function dpHit(e,a){const [p,q]=e,d=[Math.cos(a),Math.sin(a)],v=[q[0]-p[0],q[1]-p[1]],den=cross2(d,v);if(Math.abs(den)<1e-11)return null;return {r:cross2(p,v)/den,u:cross2(p,d)/den}}
function dpRAt(e,a){if(!e)return dpR;const hit=dpHit(e,a);if(hit&&Number.isFinite(hit.r))return Math.max(0,Math.min(dpR,hit.r));const [p,q]=e;return Math.min(Math.hypot(...p),Math.hypot(...q))}
for(let j=0;j<dpAngles.length-1;j++){
 const a=dpAngles[j],b=dpAngles[j+1],m=(a+b)/2,H=dpEdges.map(e=>({e,h:dpHit(e,m)})).filter(o=>o.h&&o.h.r>1e-7&&o.h.u>=0&&o.h.u<1).sort((x,y)=>x.h.r-y.h.r);
 for(let k=0;k<H.length;k+=2){
  const e=H[k].e,f=H[k+1]?.e,A=dpRAt(e,a),B=dpRAt(e,b),C=dpRAt(f,a),D=dpRAt(f,b),lo=H[k].h.r,hi=H[k+1]?.h.r??dpR;
  const bands=[[A,B],...dpRings.filter(r=>r>lo+1e-8&&r<hi-1e-8).map(r=>[Math.min(C,Math.max(A,r)),Math.min(D,Math.max(B,r))]),[C,D]];
  for(let i=0;i<bands.length-1;i++){
   const [ra,rb]=bands[i],[sa,sb]=bands[i+1];
   for(const top of [true,false])quad(drivePlate,dpP(ra,a,top),dpP(sa,a,top),dpP(sb,b,top),dpP(rb,b,top),dpMetal,dpN(ra,a,top),dpN(sa,a,top),dpN(sb,b,top),dpN(rb,b,top));
  }
 }
 // Build each real through-cut wall from the very same ray vertices.
 for(const {e} of H){
  const ra=dpRAt(e,a),rb=dpRAt(e,b),[p,q]=e,v=[q[0]-p[0],q[1]-p[1]],n=unit([-v[1]*e.sign,0,v[0]*e.sign]);
  quad(drivePlate,dpP(ra,a,true),dpP(rb,b,true),dpP(rb,b,false),dpP(ra,a,false),dpEdge,n);
 }
 // The exterior wall uses the identical angular divisions as both faces.
 quad(drivePlate,dpP(dpR,a,true),dpP(dpR,b,true),dpP(dpR,b,false),dpP(dpR,a,false),dpEdge,rad(a),rad(b),rad(b),rad(a));
}
/* 070-006-125 adjusting worm, front and OUT side from manufacturer photos.
   Dimensions from AMF: 0.75 x 1.5 x 1.5 in. The split helical flange
   is the thread that mates with the radial slit of 070-006-130.
   Long hub toward the gold plate; short OUT hub toward the spring. */
let worm=[],wormR=1.5*25.4*gearScale/2;
const wormHub=8.08,wormBore=5.98,wormColour=[.185,.195,.205],wormEdge=[.15,.16,.17],wormFace=[.225,.235,.245];
const wormA0=screwStart,wormA1=wormA0+screwTravel,wormPitch=screwPitch;
const wormFlangeY=(a,r=wormR)=>wormBottom+.9+wormFlangeT+wormPitch*(a-wormA0)/(wormA1-wormA0);
// The Dynamic catalogue's side photo shows two long parallel flats
// and rounded ends, not a circular bore with four arbitrary notches.
const wormFlat=4.72,wormFlatAngle=0,wormRelief=.56;
const wormReliefAngle=Math.atan2(wormRelief,wormFlat);
const wormIsRelief=a=>Math.abs(Math.tan(a-wormFlatAngle))<wormRelief/wormFlat;
const wormHoleAt=a=>{
 const ph=a-wormFlatAngle,c=Math.abs(Math.cos(ph)),sn=Math.sin(ph),base=Math.min(wormBore,wormFlat/Math.max(c,1e-10));
 // The original training animation shows an axial rounded relief in
 // the middle of each flat. It is a small recess, not a third flat.
 if(wormIsRelief(a))return Math.min(wormBore,wormFlat*c+Math.sqrt(Math.max(0,wormRelief**2-wormFlat**2*sn**2)));
 return base;
};
function wormHoleNormal(a,mid){
 if(wormIsRelief(mid)){
  const side=Math.cos(mid-wormFlatAngle)>0?1:-1,r=wormHoleAt(a);
  return unit([side*wormFlat*Math.cos(wormFlatAngle)-r*Math.cos(a),0,side*wormFlat*Math.sin(wormFlatAngle)-r*Math.sin(a)]);
 }
 return Math.abs(Math.cos(mid-wormFlatAngle))>wormFlat/wormBore?rad(wormFlatAngle,Math.cos(mid-wormFlatAngle)>0?-1:1):rad(a,-1);
}
const whAngles=[...Array.from({length:257},(_,i)=>i*TAU/256)];
for(const a of [wormFlatAngle,wormFlatAngle+PI])for(const b of [-1,1]){whAngles.push((a+b*Math.acos(wormFlat/wormBore)+TAU)%TAU);whAngles.push((a+b*wormReliefAngle+TAU)%TAU);}
whAngles.sort((a,b)=>a-b);
const whA=whAngles.filter((a,i,v)=>!i||a-v[i-1]>1e-8);
// Continuous hollow molded hub with a double-D inner bore.
cylinder(worm,wormHub-.23,wormHub,wormBottom,wormBottom+.23,wormEdge);
cylinder(worm,wormHub,wormHub,wormBottom+.23,wormTop-.23,wormColour);
cylinder(worm,wormHub,wormHub-.23,wormTop-.23,wormTop,wormEdge);
for(let j=0;j<whA.length-1;j++){
 const a=whA[j],b=whA[j+1],ra=wormHoleAt(a),rb=wormHoleAt(b);
 const mid=(a+b)/2,na=wormHoleNormal(a,mid),nb=wormHoleNormal(b,mid);
 quad(worm,pos(ra,a,wormBottom),pos(rb,b,wormBottom),pos(rb,b,wormTop),pos(ra,a,wormTop),wormEdge,na,nb,nb,na);
 for(const y of [wormTop,wormBottom])quad(worm,pos(ra,a,y),pos(wormHub-.23,a,y),pos(wormHub-.23,b,y),pos(rb,b,y),wormFace,[0,y===wormTop?1:-1,0])
}
// A continuous C-shaped helicoid, not a solid circular flange.
// Slot center coincides with the open split in the drive plate.
const WN=192,wr=wormR-.20;
const wormSurface=(r,a,d)=>pos(r,a,wormFlangeY(a,r)+d);
const wormSurfNormal=(r,a,sg)=>{
 const dr=.012,da=.0005,slopeR=(wormFlangeY(a,r+dr)-wormFlangeY(a,r-dr))/(2*dr),slopeA=(wormFlangeY(a+da,r)-wormFlangeY(a-da,r))/(2*da*r);
 return unit([(-slopeR*Math.cos(a)+slopeA*Math.sin(a))*sg,sg,(-slopeR*Math.sin(a)-slopeA*Math.cos(a))*sg]);
};
for(let j=0;j<WN;j++){
 const a=wormA0+(wormA1-wormA0)*j/WN,b=wormA0+(wormA1-wormA0)*(j+1)/WN;
 for(const d of [0,-wormFlangeT]){const sg=d===0?1:-1;quad(worm,wormSurface(wormHub-.01,a,d),wormSurface(wr,a,d),wormSurface(wr,b,d),wormSurface(wormHub-.01,b,d),wormFace,wormSurfNormal(wormHub,a,sg),wormSurfNormal(wr,a,sg),wormSurfNormal(wr,b,sg),wormSurfNormal(wormHub,b,sg))}
 const layers=[[wr,0],[wormR,-.20],[wormR,-wormFlangeT+.20],[wr,-wormFlangeT]];
 for(let k=0;k<layers.length-1;k++){const [r,d]=layers[k],[s,e]=layers[k+1];quad(worm,wormSurface(r,a,d),wormSurface(r,b,d),wormSurface(s,b,e),wormSurface(s,a,e),wormColour,rad(a),rad(b),rad(b),rad(a))}
}
for(const a of [wormA0,wormA1]){
 const sg=a===wormA0?-1:1,n=[-Math.sin(a)*sg,0,Math.cos(a)*sg];
 quad(worm,wormSurface(wormHub,a,0),wormSurface(wr,a,0),wormSurface(wr,a,-wormFlangeT),wormSurface(wormHub,a,-wormFlangeT),wormEdge,n);
}
// Two shallow mold impressions visible on the tall-hub side.


// Marking on the outward (short hub) face, in the same area as the manual.
const markColor=[.085,.09,.095],markA=wormA0+.64,markR=11.2;
function markP(u,v){
 const r=markR+v,a=markA-u/r;return pos(r,a,wormFlangeY(a,r)-wormFlangeT-.025);
}
function markLine(u,v,x,y){
 const l=Math.hypot(x-u,y-v)||1,w=.095,du=-(y-v)*w/l,dv=(x-u)*w/l;
 quad(worm,markP(u+du,v+dv),markP(x+du,y+dv),markP(x-du,y-dv),markP(u-du,v-dv),markColor,[0,-1,0]);
}
const glyphs=[
 [[0,0,0,1.65],[0,1.65,1.0,1.65],[1.0,1.65,1.0,0],[1.0,0,0,0]],
 [[0,1.65,0,0],[0,0,1.0,0],[1.0,0,1.0,1.65]],
 [[0,1.65,1.0,1.65],[.5,1.65,.5,0]]
];
for(let j=0;j<3;j++)for(const [x,y,X,Y] of glyphs[j]){
 const u=-2.0+j*1.42;markLine(u+x,y-.7,u+X,Y-.7);
}

function clutchThreadPose(spread){
 const threadEnd=.29,t=Math.max(0,Math.min(1,spread/threadEnd));
 const angle=wormAssemblyAngle*(1-t);
 const relative=spread<=threadEnd?-dpMateDrop*t:-dpMateDrop-(27-dpMateDrop)*(spread-threadEnd)/(1-threadEnd);
 return {angle,relative};
}
const washer2Seat=wormBottom-.02-washerTop,assemblyBottom=washerBottom+washer2Seat;

/* 070-006-128: original distributor torsion spring assembly.
   QubicaAMF lists a 4 x 4 x .5 in envelope. The two photos show
   a cylindrical ~5-turn coil, straight chord hook, and square 12-point key.
   This is a visual reconstruction, not a calibrated spring simulation. */
const springOD=4*25.4*gearScale,springH=.5*25.4*gearScale,springWire=.64,springFreeR=springOD/2-springWire;
const springKeyHalf=11.8,springKeyT=1.15,springKeyOuter=10.15,springKeyInner=9.12;
const springSteel=[.57,.59,.61],springKeyMetal=[.26,.28,.29],springKeyEdge=[.20,.22,.23];
const springHookZ=28.05,springHookY=dpY(springHookZ,PI/2)-dpThickness-springWire-.04;
const springReleaseEnd=.18;
const springCl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function springMotion(spread){
 // First pull the centre key off the nut, then let it unwind by 3/4 turn.
 // The chord stays anchored until the spring has relaxed.
 const relaxed=springCl((spread-.035)/.095);
 const detach=springCl((spread-.13)/.05);
 // Lift the key completely past the OUT end of the shaft before it
 // unwinds or moves sideways. It cannot pass through the spindle tip.
 const liftDistance=Math.max(0,springHookY-(springH-2*springWire)-shaftTip+4.5);
 const lift=liftDistance*springCl(spread/.035)*(1-springCl((detach-.72)/.28));
 const nutQ=springCl((spread-springReleaseEnd)/.14);
 const core=springCl((spread-.32)/.68);
 const extract=springCl(detach/.72),clear=springCl((detach-.72)/.28);
 const slide=-38.8*extract*(1-clear);
 // No axial movement until the tip has exited BOTH slots.
 return {lift,relaxed,detach,core,extract,clear,slide,nutQ,offset:-24*clear-20*nutQ-180*core};
}
function springWireTube(buf,pts,r,col){
 const sides=12,rs=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],d=unit(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
  let u=unit(cross(d,Math.abs(d[1])<.96?[0,1,0]:[1,0,0])),v=unit(cross(d,u));
  const ring=[];
  for(let j=0;j<sides;j++){const a=j*TAU/sides,n=u.map((x,k)=>x*Math.cos(a)+v[k]*Math.sin(a));ring.push({p:p.map((x,k)=>x+r*n[k]),n})}
  rs.push(ring);
 }
 for(let i=0;i<rs.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,a=rs[i][j],b=rs[i][k],c=rs[i+1][k],d=rs[i+1][j];quad(buf,a.p,b.p,c.p,d.p,col,a.n,b.n,c.n,d.n)}
 for(const i of [0,rs.length-1])for(let j=0;j<sides;j++){const a=rs[i][j],b=rs[i][(j+1)%sides];tri(buf,pts[i],a.p,b.p,col)}
}
// The actual bent chord threads behind the bridge separating the two
// plate slots. Positive axial direction is toward the inner face.
const springBridgeY=Math.max(...[-4,-2,0,2,4].map(x=>dpY(Math.hypot(x,springHookZ),Math.atan2(springHookZ,x))))+springWire+.17;
function springHookYAt(x){
 const t=springCl((12-Math.abs(x))/(12-6));
 const eased=t*t*(3-2*t);
 return springHookY+(springBridgeY-springHookY)*eased;
}
// Keyframes of a rigid hook withdrawal through the two oblong holes.
// Translation and tilt are interpolated; the physical bent wire is unchanged.
const hookRigidPath=[[0,0,0],[-2,0,0],[-4,0,10],[-5,0,10],[-6,0,15],[-16,0,15],[-17,-.5,15],[-18,-.5,15],[-19,-1,15],[-20,-1,15],[-21,-1.5,15],[-22,-2,15],[-22,-2.6,15],[-22,-3.0,5]];
const hookRigidDist=hookRigidPath.slice(1).map((p,i)=>Math.hypot(p[0]-hookRigidPath[i][0],p[1]-hookRigidPath[i][1],(p[2]-hookRigidPath[i][2])*.20));
const hookRigidTotal=hookRigidDist.reduce((sum,d)=>sum+d,0);
function hookRigidMotion(detach){
 const extract=springCl(detach/.72),clear=springCl((detach-.72)/.28);
 let dist=extract*hookRigidTotal,idx=0;
 while(idx<hookRigidDist.length-1&&dist>hookRigidDist[idx]){dist-=hookRigidDist[idx];idx++}
 const t=springCl(dist/hookRigidDist[idx]),a=hookRigidPath[idx],b=hookRigidPath[idx+1];
 const hold=springCl((clear-.45)/.55);
 const v=a.map((x,k)=>(x+(b[k]-x)*t)*(1-hold));
 return {dx:v[0],dy:v[1],theta:v[2]*PI/180,clear};
}
function springGeometry(relaxed=1,lift=0,detach=1){
 // Stretch the helix axially rather than lengthening or deforming its hook.
 // The first coil has constant radius and the bent terminal is moved rigidly.
 const turns=5.75-.75*relaxed,R=springFreeR;
 const ax=-Math.sqrt(Math.max(0,R*R-springHookZ*springHookZ)),a0=Math.atan2(springHookZ,ax);
 const a1=a0+turns*TAU,hy=springHookY,travel=springH-2*springWire;
 const pose=hookRigidMotion(detach),co=Math.cos(pose.theta),si=Math.sin(pose.theta);
 const rigid=(x,y)=>[pose.dx+x*co-(y-hy)*si,hy+pose.dy+x*si+(y-hy)*co,springHookZ];
 const anchor=rigid(ax,hy),slide=anchor[0]-ax,liftBase=anchor[1]-hy,tip=rigid(18.3,springHookYAt(18.3))[0];
 const pts=[],out=[];
 const add=(p)=>{if(!pts.length||Math.hypot(...sub(p,pts.at(-1)))>1e-7)pts.push(p)};
 const hookTrace=[],nHook=106;
 for(let i=0;i<=nHook;i++){
  const x=18.3+(ax-18.3)*i/nHook;
  const q=rigid(x,springHookYAt(x));hookTrace.push(q);add(q);
 }
 const N=540;
 // The base follows the terminal, while the remaining turns elongate
 // smoothly along the shaft. The hook never becomes a hanging tail.
 for(let i=0;i<=N;i++){const t=i/N,a=a0+turns*TAU*t;add(pos(R,a,hy+liftBase-(travel+lift)*t,slide,0))}
 const clipY=hy+liftBase-travel-lift,ca=Math.cos(a1),sa=Math.sin(a1),h=springKeyHalf;
 const local=(x,z,y=clipY)=>[slide+x*ca-z*sa,y,x*sa+z*ca];
 // Tangential exit and two 90-degree bends through the rolled key edges.
 // Smooth the first elbow and bend around the key corner.
 const bez=(p0,p1,p2,p3,n=14)=>{for(let i=1;i<=n;i++){const t=i/n,u=1-t;add(local(u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]))}};
 const l=h+.55;
 bez([R,0],[R,7],[R-3,l],[R-8,l]);
 add(local(-h+1.6,l));
 bez([-h+1.6,l],[-h-.4,l],[-l,h+.45],[-l,h-1.7],9);
 add(local(-l,-h+.7));
 springWireTube(out,pts,springWire,springSteel);
 // The sprung centre key has a double-hex socket, not a solid square.
 const K=48,outer=[],inner=[];
 for(let i=0;i<K;i++){
  const a=i*TAU/K,ro=h/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
  const f=(i%4)/4,ri=i%4===0?springKeyOuter:i%4===2?springKeyInner:(springKeyOuter+springKeyInner)/2;
  outer.push([ro*Math.cos(a),ro*Math.sin(a)]);inner.push([ri*Math.cos(a),ri*Math.sin(a)]);
 }
 const top=clipY+springKeyT/2,bottom=clipY-springKeyT/2;
 for(let i=0;i<K;i++){
  const j=(i+1)%K,oa=outer[i],ob=outer[j],ia=inner[i],ib=inner[j];
  const L=(q,y)=>local(q[0],q[1],y);
  for(const y of [top,bottom])quad(out,L(ia,y),L(oa,y),L(ob,y),L(ib,y),springKeyMetal,[0,y===top?1:-1,0]);
  quad(out,L(oa,bottom),L(ob,bottom),L(ob,top),L(oa,top),springKeyEdge);
  quad(out,L(ia,top),L(ib,top),L(ib,bottom),L(ia,bottom),springKeyEdge);
 }
 // Rolled retaining channels along two adjacent sides of stamped key.
 springWireTube(out,[local(-h+.9,l),local(h-.9,l)],1.30,springKeyMetal);
 springWireTube(out,[local(-l,-h+.9),local(-l,h-.9)],1.30,springKeyMetal);
 return {vertices:out,clipY,hookY:hy,radius:R,turns,angle:a1,hookTrace,slide,tip};
}

/* Remaining XLi EDGE clutch parts. Dimensions taken from the product
   specifications where available, other profiles visually reconstructed.
   835-582-002 = 5/8-18 hex jam nut.
   088-005-119 = double-D thrust washer.
   070-006-841 = 070-006-077 shaft with pin and retaining ring (manual 6-12). */
let nut=[],thrustWasher=[],mainShaft=[];
const finishMetal=[.60,.63,.65],finishEdge=[.42,.45,.48],finishDark=[.28,.30,.32];
const shaftR=5.74,shaftFlat=4.62,shaftTip=-32,shaftEnd=155.3;
const nutPitch=25.4/18*gearScale,nutAF=15/16*25.4*gearScale,nutH=.34*25.4*gearScale;
const nutTop=assemblyBottom-.025,nutBottom=nutTop-nutH,nutR=nutAF/Math.sqrt(3);
const shaftThreadLow=shaftTip+6.6,shaftThreadHigh=nutTop+.28;
const shaftFlatTop=sleeveHigh+2.1;
const loadedR=springFreeR,loadedA=Math.atan2(springHookZ,-Math.sqrt(loadedR*loadedR-springHookZ*springHookZ));
const nutInitialAngle=loadedA+5.75*TAU+PI;
const nutTravel=nutTop-shaftThreadLow+.12;
function threadRadius(y,a){
 const q=((y/nutPitch+a/TAU)%1+1)%1;
 const tri=1-Math.abs(2*q-1);
 return 5.10+.64*Math.min(1,Math.max(0,(tri-.08)/.84));
}
function polyR(a,r,n){
 const step=TAU/n,d=((a+step/2)%step+step)%step-step/2;
 return r*Math.cos(step/2)/Math.cos(step/2-Math.abs(d));
}
function ringSurface(buf,lo,hi,fn,col,rows=1,N=144,inside=false){
 // Cap dense surface samples for mobile GPU memory; retain knurl patterns.
 if(N<=192)N=Math.min(N,72);if(rows>4)rows=Math.ceil(rows*.67);
 for(let i=0;i<rows;i++){
  const y0=lo+(hi-lo)*i/rows,y1=lo+(hi-lo)*(i+1)/rows;
  for(let j=0;j<N;j++){
   const a=j*TAU/N,b=(j+1)*TAU/N;
   const A=pos(fn(y0,a),a,y0),B=pos(fn(y0,b),b,y0),C=pos(fn(y1,b),b,y1),D=pos(fn(y1,a),a,y1);let n=unit(cross(sub(B,A),sub(D,A)));if((dot(n,rad((a+b)/2))<0)!==inside)n=n.map(v=>-v);quad(buf,A,B,C,D,col,n);
  }
 }
}
function radialFace(buf,y,inFn,outFn,col,N=192,top=true){
 for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;quad(buf,pos(inFn(a),a,y),pos(outFn(a),a,y),pos(outFn(b),b,y),pos(inFn(b),b,y),col,[0,top?1:-1,0])}
}
// Parametric machined hex nut: the crown is a circular chamfer over six
// flats, the vertical corners have a small true radius, and the through
// bore is one continuous helical surface (not a cylinder hiding a ridge).
// Dimensions are in the same model units as the corresponding bolt.
function hexNutMesh({bottom,height,acrossFlats,pitch,minorRadius,majorRadius,
 threadOrigin=bottom,hand=1,crownDepth=height*.23,bottomDepth=height*.07,
 crownRadius=acrossFlats*.45,bottomRadius=acrossFlats*.49,
 cornerRadius=acrossFlats*.018,metal=[.61,.63,.65],boreMetal=[.55,.57,.59]}){
 const buf=[],top=bottom+height,R=acrossFlats/Math.sqrt(3),step=TAU/6,
  center=R-cornerRadius/Math.sin(PI/3),
  limit=Math.atan2(cornerRadius*.5,center+cornerRadius*Math.cos(PI/6));
 function roundedHex(a){
  const d=Math.abs(((a+step/2)%step+step)%step-step/2);
  return d<limit?center*Math.cos(d)+Math.sqrt(Math.max(0,cornerRadius*cornerRadius-center*center*Math.sin(d)**2)):polyR(a,R,6);
 }
 const outer=(y,a)=>Math.min(roundedHex(a),
  crownRadius+(R-crownRadius)*Math.min(1,Math.max(0,(top-y)/crownDepth)),
  bottomRadius+(R-bottomRadius)*Math.min(1,Math.max(0,(y-bottom)/bottomDepth)));
 const bore=(y,a)=>{
  const q=(y-threadOrigin)/pitch-hand*a/TAU,d=Math.abs(q-Math.round(q)),
   profile=majorRadius-(majorRadius-minorRadius)*Math.min(1,Math.max(0,(d-.035)/.285)),
   lead=majorRadius+pitch*.12-Math.min(y-bottom,top-y)*1.9;
  return Math.max(profile,lead);
 };
 // Include exact rounded corner tangencies as well as regularly sampled
 // angles; outer chamfer, end rings and thread share every angular seam.
 const angles=Array.from({length:73},(_,i)=>i*TAU/72);
 for(let i=0;i<6;i++)for(const d of [-limit,0,limit]){
  const a=i*step+d;
  angles.push((a+TAU)%TAU);
 }
 angles.sort((a,b)=>a-b);
 const A=angles.filter((a,i)=>i===0||a-angles[i-1]>1e-8);
 function sample(fn,y,a,inside,normalY=y){
  const r=fn(y,a),e=1e-5,ar=(fn(normalY,a+e)-fn(normalY,a-e))/(2*e),
   yr=(fn(normalY+e,a)-fn(normalY-e,a))/(2*e),
   rr=fn(normalY,a),n=unit([Math.cos(a)+ar/rr*Math.sin(a),-yr,Math.sin(a)-ar/rr*Math.cos(a)]);
  return [pos(r,a,y),inside?n.map(v=>-v):n];
 }
 function wall(fn,rows,col,inside){
  for(let i=0;i<rows.length-1;i++){
   const lo=rows[i],hi=rows[i+1],mid=(lo+hi)/2;
   // One-sided normals at end faces keep the annulus crisp, and at
   // slope transitions maintain a clean machined chamfer.
   const l=lo+(mid-lo)*1e-4,h=hi+(mid-hi)*1e-4;
   for(let j=0;j<A.length-1;j++){
    const a=A[j],b=A[j+1],v0=sample(fn,lo,a,inside,l),v1=sample(fn,lo,b,inside,l),
     v2=sample(fn,hi,b,inside,h),v3=sample(fn,hi,a,inside,h);
    quad(buf,v0[0],v1[0],v2[0],v3[0],col,v0[1],v1[1],v2[1],v3[1]);
   }
  }
 }
 const rows=[bottom];
 for(let i=1;i<=6;i++)rows.push(bottom+bottomDepth*i/6);
 rows.push(top-crownDepth);
 for(let i=1;i<=12;i++)rows.push(top-crownDepth+crownDepth*i/12);
 wall(outer,rows,metal,false);
 const count=Math.ceil(height/pitch*14);
 wall(bore,Array.from({length:count+1},(_,i)=>bottom+height*i/count),boreMetal,true);
 for(const y of [bottom,top]){
  const n=[0,y===top?1:-1,0];
  for(let j=0;j<A.length-1;j++){const a=A[j],b=A[j+1];
   quad(buf,pos(bore(y,a),a,y),pos(outer(y,a),a,y),pos(outer(y,b),b,y),pos(bore(y,b),b,y),metal,n);
  }
 }
 return buf;
}
const hexOuter=a=>polyR(a,nutR,6);
const nutOuter=(y,a)=>Math.min(hexOuter(a),nutR-.92+Math.min(1,Math.min(y-nutBottom,nutTop-y)/.68)*.92);
ringSurface(nut,nutBottom,nutBottom+.68,nutOuter,finishMetal,4,144);
ringSurface(nut,nutBottom+.68,nutTop-.68,nutOuter,finishMetal,1,144);
ringSurface(nut,nutTop-.68,nutTop,nutOuter,finishMetal,4,144);
const nutBoreFn=(y,a)=>Math.max(threadRadius(y,a+nutInitialAngle)+.11,5.8-Math.min(y-nutBottom,nutTop-y)*1.25);
ringSurface(nut,nutBottom,nutTop,nutBoreFn,finishEdge,Math.ceil(nutH/nutPitch*22),144,true);
for(const y of [nutBottom,nutTop])radialFace(nut,y,a=>nutBoreFn(y,a),a=>nutOuter(y,a),finishMetal,144,y===nutTop);
// The photographed washer is a thin, flat double-D ring, not a round bore.
const thrustR=25.4*gearScale/2,thrustT=1.25,thrustLow=sleeveHigh+.025,thrustHigh=thrustLow+thrustT,thrustBore=5.86,thrustFlat=4.81;
const thrustColour=[.255,.27,.28],thrustEdge=[.20,.22,.23];
const thrustInner=a=>Math.min(thrustBore,thrustFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(thrustWasher,thrustLow,thrustHigh,(_,a)=>thrustInner(a),thrustEdge,1,192,true);
cylinder(thrustWasher,thrustR-.07,thrustR,thrustLow,thrustLow+.07,thrustEdge);
cylinder(thrustWasher,thrustR,thrustR,thrustLow+.07,thrustHigh-.07,thrustColour);
cylinder(thrustWasher,thrustR,thrustR-.07,thrustHigh-.07,thrustHigh,thrustEdge);
for(const y of [thrustLow,thrustHigh])radialFace(thrustWasher,y,thrustInner,()=>thrustR-.07,thrustColour,192,y===thrustHigh);
const shaftCol=[.52,.55,.57],shaftCut=[.41,.44,.46];
const flatShaft=a=>Math.min(shaftR,shaftFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(mainShaft,shaftThreadHigh,shaftFlatTop,(_,a)=>flatShaft(a),shaftCol,1,192);
radialFace(mainShaft,shaftFlatTop,flatShaft,()=>shaftR,shaftCut);
const shaftThreadRadius=(y,a)=>Math.min(threadRadius(y,a),shaftFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(mainShaft,shaftThreadLow,shaftThreadHigh,shaftThreadRadius,shaftCut,Math.ceil((shaftThreadHigh-shaftThreadLow)/nutPitch*22),144);
// Through-drilled round sections, including a real hole wall through the shaft.
function shaftHoleSection(y0,y1,hy,hr,r){
 const lo=hy-hr,hi=hy+hr,ang=Math.asin(hr/r);
 cylinder(mainShaft,r,r,y0,lo,shaftCol);cylinder(mainShaft,r,r,hi,y1,shaftCol);
 cylinder(mainShaft,r,r,lo,hi,shaftCol,false,ang,PI-ang);
 cylinder(mainShaft,r,r,lo,hi,shaftCol,false,PI+ang,TAU-ang);
 for(const a0 of [0,PI]){
  const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,hy+hr*v),o:pos(r,b,hy+hr*v*q),ni:rad(a),no:rad(b)}};
  for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(mainShaft,a.i,a.o,b.o,b.i,shaftCol,a.ni,a.no,b.no,b.ni)}
 }
 for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48;
  const H=(t,sign)=>{const z=hr*Math.cos(t);return [sign*Math.sqrt(r*r-z*z),hy+hr*Math.sin(t),z]};
  quad(mainShaft,H(a,1),H(b,1),H(b,-1),H(a,-1),finishDark);
 }
}
const tipR=5.22,tipAt=mainShaft.length;
shaftHoleSection(shaftTip+.35,shaftThreadLow,shaftTip+3.1,1.47,tipR);
cylinder(mainShaft,tipR-.26,tipR,shaftTip,shaftTip+.35,shaftCol);
annulus(mainShaft,tipR-.26,0,shaftTip,shaftCol,false);
radialFace(mainShaft,shaftThreadLow,()=>tipR,a=>shaftThreadRadius(shaftThreadLow,a),shaftCut,144);
radialFace(mainShaft,shaftThreadHigh,a=>flatShaft(a),a=>shaftThreadRadius(shaftThreadHigh,a),shaftCut,144);
// OEM 070-006-077 has two continuous flats through the threaded nose.
// The keyed washer passes over the tip without cutting through the thread.
for(let i=tipAt;i<mainShaft.length;i+=9)if(Math.abs(mainShaft[i])>shaftFlat){const sign=Math.sign(mainShaft[i]);mainShaft[i]=sign*shaftFlat;if(Math.abs(mainShaft[i+3])>.3&&Math.abs(mainShaft[i+4])<.8){mainShaft[i+3]=sign;mainShaft[i+4]=mainShaft[i+5]=0}}
const shaftBackShoulder=shaftEnd-9;
shaftHoleSection(shaftFlatTop,shaftFlatTop+90,96,1.85,shaftR);
shaftHoleSection(shaftFlatTop+90,shaftBackShoulder,130.5,1.58,shaftR);
// 070-006-077 shaft: the two rear fittings are individually catalogued.
// SH-62 (Waldes 5100-62): actual 5/8" shaft groove, with a .035" ring.
const rearR=shaftR,grooveY=shaftBackShoulder+1.1,shaftGrooveR=.588*25.4*gearScale/2,
 shaftGrooveW=.041*25.4*gearScale,shaftRingT=.035*25.4*gearScale,shaftRingY=grooveY+shaftGrooveW/2,
 shaftRingInner=shaftGrooveR+.025,shaftRingOuter=shaftRingInner+.080*25.4*gearScale;
let shaftRollPin=[],shaftRing=[],shaftPieceIds=['shaftbody','shaftrollpin','shaftring'];
const pinLen=.875*25.4*gearScale,pinNomR=.1875*25.4*gearScale/2,pinR=pinNomR-.04,pinY=shaftEnd-3.15;
cylinder(mainShaft,shaftR,rearR,shaftBackShoulder,grooveY,shaftCol);
cylinder(mainShaft,shaftGrooveR,shaftGrooveR,grooveY,grooveY+shaftGrooveW,shaftCut);
annulus(mainShaft,rearR,shaftGrooveR,grooveY,shaftCut,true);annulus(mainShaft,rearR,shaftGrooveR,grooveY+shaftGrooveW,shaftCut,false);
shaftHoleSection(grooveY+shaftGrooveW,shaftEnd-.35,pinY,pinR+.025,rearR);
cylinder(mainShaft,rearR,rearR-.25,shaftEnd-.35,shaftEnd,shaftCol);
annulus(mainShaft,rearR-.25,0,shaftEnd,shaftCol,true);
// Reusable slotted spring pin: end chamfers and both slit walls are
// actual geometry. Use the same profile family for both catalogue sizes.
function slottedPinMesh(length,r,wall,bevel,metal=[.22,.24,.26],edge=[.33,.35,.36]){
 const b=[],ri=r-wall,lo=-length/2,hi=length/2,
  a=.13+PI/2,A=TAU-.13+PI/2,prof=[[r-bevel,lo],[r,lo+bevel],[r,hi-bevel],[r-bevel,hi]];
 for(let j=0;j<prof.length-1;j++)cylinder(b,prof[j][0],prof[j+1][0],prof[j][1],prof[j+1][1],metal,false,a,A);
 cylinder(b,ri,ri,lo,hi,edge,true,a,A);
 annulus(b,r-bevel,ri,lo,edge,false,a,A);annulus(b,r-bevel,ri,hi,edge,true,a,A);
 for(const ang of [a,A])for(let j=0;j<prof.length-1;j++){
  const [r,y]=prof[j],[R,Y]=prof[j+1],sg=ang===a?1:-1;
  quad(b,pos(ri,ang,y),pos(r,ang,y),pos(R,ang,Y),pos(ri,ang,Y),edge,[sg*Math.sin(ang),0,-sg*Math.cos(ang)]);
 }
 return b;
}
// 913-437-140: 3/16 x 7/8, installed across the actual end hole.
{
 const b=slottedPinMesh(pinLen,pinR,.51,.22);
 for(let i=0;i<b.length;i+=9)shaftRollPin.push(b[i+1],pinY+b[i],b[i+2],b[i+4],b[i+3],b[i+5],b[i+6],b[i+7],b[i+8]);
}
/* 088-000-184: zinc hitch spring pin, 5/32 x 2-11/16 in.
   The straight leg goes through the cross-hole in the threaded-end tip;
   the bent leg rides outside the shaft, as in the manufacturer's photo. */
let hitchPin=[],hitchR=.148*25.4*gearScale/2,hitchY=shaftTip+3.1;
const hitchPath=[],hitchCol=[.64,.67,.69];
const hp=(x,z)=>[x,hitchY,z];
const pushH=(x,z)=>{hitchPath.push(hp(x,z))};
function hitchBezier(a,b,c,d,n=18){
 for(let i=1;i<=n;i++){const t=i/n,u=1-t;pushH(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1])}
}
pushH(-29,0);pushH(10.1,0);
// Large rounded pull-loop at the head.
hitchBezier([10.1,0],[16.2,0],[19.0,2.0],[19.0,5.9]);
hitchBezier([19.0,5.9],[19.0,9.6],[14.6,11.8],[9.0,11.8]);
hitchBezier([9,11.8],[5.1,11.8],[3.3,8.0],[-.1,7.0]);
hitchBezier([-.1,7.0],[-3.0,6.7],[-5.4,8.5],[-9.0,8.3]);
hitchBezier([-9.0,8.3],[-12.0,8.2],[-15.4,6.8],[-18.7,6.9]);
hitchBezier([-18.7,6.9],[-21.0,7.0],[-23.5,8.9],[-26.0,9.2]);
springWireTube(hitchPin,hitchPath,hitchR,hitchCol);
const hitchReleaseEnd=.07;
function fullClutchMotion(spread){
 const pull=springCl(spread/hitchReleaseEnd);
 const local=springCl((spread-hitchReleaseEnd)/(1-hitchReleaseEnd));
 const pose=springMotion(local);
 return {...pose,hitchPull:pull,hitchX:36.5*pull+51*springCl(local/.055),hitchYoffset:-18*springCl(local/.045)-465*pose.core,local};
}

// 070-007-138 Main Casting Assembly (XLi EDGE, drawing 6-11/6-12).
// Related OEM 070-006-136 photo and distributor video confirm the cast fork,
// reinforcement ribs, three parallel bearing axes, and vertical pivot.
// Proportions are visual, aligned to the existing 5/8-inch shaft model.
const castPieceIds=['basecast','castopen','castclosed','castthrust','castwasher','castspacer','castball','castringlarge','castringmed','castringsmall','castpin','castsleeve'],castPieces=Object.fromEntries(castPieceIds.map(id=>[id,[]]));
let mainCasting=[],castCol=[.67,.69,.70],castEdge=[.59,.61,.62],castMach=[.78,.79,.80],castSeal=[.20,.22,.23],castSteel=[.54,.57,.59];
// Orthographic video frame 2:00: main hub (72,162), cam (127,195),
// lower arm (170,247), pivot collar (73,236). Main bearing 1.375 in
// OD provides a local scale near .55 px/model unit. The front view at
// 2:32 and exposed shaft at 6:00/7:10 place both lower bearing housings
// toward the clutch side (not the opposite side).
const castNear=63,castFar=143,castCam=[100,-60],castArm=[178,-155],castCamNear=63,castCamFar=121;
function castCircle(x,z,r,N=48){return Array.from({length:N},(_,i)=>[x+r*Math.cos(i*TAU/N),z+r*Math.sin(i*TAU/N)])}
function castRoundSeam(P,r,z){
 P=P.filter((p,i)=>!i||dist2(p,P[i-1])>.045);
 if(dist2(P[0],P[P.length-1])<.045)P.pop();
 const out=[];
 for(let i=0;i<P.length;i++){
  const p=P[i],a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];
  if(Math.abs(p[1]-z)<1e-8){out.push(p);continue}
  const da=dist2(p,a),db=dist2(p,b),t=Math.min(r,da*.32,db*.32),A=p.map((x,j)=>x+(a[j]-x)*t/da),B=p.map((x,j)=>x+(b[j]-x)*t/db);
  for(let k=0;k<=4;k++){const u=k/4,v=1-u;out.push([v*v*A[0]+2*u*v*p[0]+u*u*B[0],v*v*A[1]+2*u*v*p[1]+u*u*B[1]])}
 }
 return out;
}
function castFace(contours,lo,hi,col=castCol,bevel=.65,seam=null){
 // Swept rounded plate with genuine through holes and subtly beveled edges.
 const isSeam=p=>seam!==null&&Math.abs(p[1]-seam)<1e-8;
 const B=contours.map((P,i)=>insetContour(P,i?-bevel:bevel).map((q,k)=>i===0&&isSeam(P[k])?P[k]:q));
 planarFace(mainCasting,B,lo,col,false);planarFace(mainCasting,B,hi,col,true);
 for(let h=0;h<contours.length;h++){
  const P=contours[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[B[h],lo],[P,lo+bevel],[P,hi-bevel],[B[h],hi]];
  for(let k=0;k<3;k++){const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<P.length;i++){const j=(i+1)%P.length,a=[...A[i]],b=[...A[j]],c=D[j],d=D[i],v=(p,t)=>[p[0],t,p[1]];
    if(h===0&&isSeam(P[i])&&isSeam(P[j]))continue;
    const n=unit(cross(sub(v(d,Y),v(a,y)),sub(v(b,y),v(a,y)))).map(t=>t*sign);
    quad(mainCasting,v(a,y),v(b,y),v(c,Y),v(d,Y),col,n);
   }
  }
 }
}
function castTube(cx,cz,lo,hi,ro,ri,col=castCol,axis='y',bevel=.45){
 // Local axis is y; rotate for the carriage tube and the vertical pivot.
 const map=(p)=>axis==='z'?[cx+p[0],cz+p[2],p[1]]:axis==='x'?[p[1],cx+p[0],cz+p[2]]:[cx+p[0],p[1],cz+p[2]];
 const norm=(p)=>axis==='z'?[p[0],p[2],p[1]]:axis==='x'?[p[1],p[0],p[2]]:p;
 const q=(a,b,c,d,m,na=null,nb=na,nc=na,nd=na)=>quad(mainCasting,map(a),map(b),map(c),map(d),m,na&&norm(na),nb&&norm(nb),nc&&norm(nc),nd&&norm(nd));
 const N=ro<1?16:ro<3?36:96;bevel=Math.min(bevel,(hi-lo)/3,(ro-ri)/3);
 const rings=[[ro-bevel,lo],[ro,lo+bevel],[ro,hi-bevel],[ro-bevel,hi]];
 for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N,na=rad(a),nb=rad(b);
  for(let k=0;k<3;k++){const [r,y]=rings[k],[R,Y]=rings[k+1],s=(r-R)/(Y-y||1);q(pos(r,a,y),pos(r,b,y),pos(R,b,Y),pos(R,a,Y),col,unit([na[0],s,na[2]]),unit([nb[0],s,nb[2]]),unit([nb[0],s,nb[2]]),unit([na[0],s,na[2]]))}
  if(ri>0)q(pos(ri,a,lo),pos(ri,b,lo),pos(ri,b,hi),pos(ri,a,hi),col,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1));
  for(const [y,sg] of [[lo,-1],[hi,1]])q(pos(ri,a,y),pos(ro-bevel,a,y),pos(ro-bevel,b,y),pos(ri,b,y),col,[0,sg,0]);
 }
}
// Keep actual mounting axis, independent mesh and removal path for every physical part.
function castPiece(id,dir,travel,stage,make){
 const at=mainCasting.length;make();const geo=mainCasting.splice(at);
 castPieces[id].push({geo,dir,travel,stage});
}
// Revolve a closed material cross-section. This creates a continuous
// cast/machined seat: a visible groove is an actual enlarged bore
// bounded by two axial shoulders, not an overlaid dark torus.
function castSeatProfile(cx,cz,P,axis='y',color=castCol,innerColor=castMach,innerFrom=Infinity){
 const N=112,map=(r,a,t)=>axis==='z'?[cx+r*Math.cos(a),cz+r*Math.sin(a),t]:[cx+r*Math.cos(a),t,cz+r*Math.sin(a)];
 const norm=(a,r,z)=>{const l=Math.hypot(r,z)||1;return axis==='z'?[r*Math.cos(a)/l,r*Math.sin(a)/l,z/l]:[r*Math.cos(a)/l,z/l,r*Math.sin(a)/l]};
 for(let j=0;j<P.length;j++){
  const A=P[j],B=P[(j+1)%P.length],dr=B[0]-A[0],dz=B[1]-A[1],c=j>=innerFrom?innerColor:color;
  if(Math.abs(dr)+Math.abs(dz)<1e-8)continue;
  for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;
   quad(mainCasting,map(A[0],a,A[1]),map(A[0],b,A[1]),map(B[0],b,B[1]),map(B[0],a,B[1]),c,norm(a,dz,-dr),norm(b,dz,-dr),norm(b,dz,-dr),norm(a,dz,-dr));
  }
 }
}
// Bore and groove dimensions retain installed HO-137 ring radius.
const castMedSeat={throat:12.75,groove:13.54,ringOuter:13.49,ringInner:11.91,width:1.10,ringT:1.00};
// OEM cross-reference 5008-212 (HOI-212): nominal 2.125" bore,
 // 2.251" groove, .086" groove width, .078" ring thickness.
const castLargeSeat={throat:2.125*25.4*gearScale/2,groove:2.251*25.4*gearScale/2,
 ringOuter:2.251*25.4*gearScale/2-.05,ringInner:17.10,width:.086*25.4*gearScale,ringT:.078*25.4*gearScale};
function castGroovedHousing(x,z,lo,hi,ro,bore,grooves,bevel=.60,axis='y'){
 const [r0,r1]=Array.isArray(bore)?bore:[bore,bore],inner=[[r0+.26,lo],[r0,lo+.26]];
 for(const {t,r,w} of grooves.slice().sort((a,b)=>a.t-b.t)){
  const a=t-w/2,b=t+w/2;
  inner.push([r0,a-.08],[r0+.08,a],[r,a],[r,b],[r0+.08,b],[r0,b+.08]);
 }
 inner.push([r1,hi-.26],[r1+.26,hi]);
 const P=[[ro-bevel,lo],[ro,lo+bevel],[ro,hi-bevel],[ro-bevel,hi],...inner.reverse()];
 castSeatProfile(x,z,P,axis,castCol,castMach,4);
}
function castBearing(x,z,y,thick=8.4,outer=12.65,inner=shaftR+.10,side=1){
 const a=y-thick/2,b=y+thick/2;
 castPiece('castball',[0,side,0],120,[.18,.50],()=>{
  castTube(x,z,a,b,outer,outer-1.4,castMach);
  castTube(x,z,a+.25,b-.25,inner+2.0,inner,castMach);
  castTube(x,z,a+.55,b-.55,outer-1.4,inner+2.0,castSeal,'y',.06);
 });
}
// Open-ended retaining ring: interrupted steel annulus with inward plier lugs
// and real pierced ends; no full ring masquerading as a circlip.
function castClip(x,z,y,ro,ri,id,axis,dir,travel,stage,out=null){
 // Actual standard parts: 5000-137 internal (HO), 5008-212 internal
 // inverted (HOI), 5100-37 external (SH). The OEM image of the last
 // two is explicitly generic; use the manufacturer's matching profiles.
 // Keep assembly seating radii. Rounded compact plier ears and small
 // as-mounted gap, not radial spikes with holes outside the contour.
 const small=id==='castringsmall'||id==='shaftring',medium=id==='castringmed',large=!small&&!medium,w=ro-ri,g=(large?.40:.18)*w,
  dark=[.17,.175,.18],P=[],outside=a=>small?ri+w*(.68+.32*(1-Math.cos(a))/2):ro,
  inside=a=>large?ro-w*(.95+.05*(1-Math.cos(a))/2):medium?ro-w*(.70+.30*(1-Math.cos(a))/2):ri;
 const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const a0=medium?Math.asin(g/ro):Math.asin(Math.min(.72,1.52*w/outside(0))),
  b0=medium?Math.asin(Math.min(.72,1.52*w/inside(0))):Math.asin(g/ri),
  O=polar(outside(a0),a0),I=polar(inside(b0),b0),
  Cx=small?ro+.12*w:medium?ri-.20*w:ro-.47*w,
  Cz=g+.68*w,hole=large?.10*25.4*gearScale/2:.30*w;
 function arc(from,to,radius){const arr=[];for(let j=0;j<=144;j++){const a=from+(to-from)*j/144;arr.push(polar(radius(a),a))}return arr}
 function bez(to,c1,c2,c3){const from=to[to.length-1];for(let j=1;j<=12;j++){const t=j/12,u=1-t;to.push([u*u*u*from[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*c3[0],u*u*u*from[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*c3[1]])}}
 // The facing ends are short, smooth punch profiles joined to the
 // tapered ring section. Keep the lug-hole centre in solid steel.
 const sign=medium?-1:1,A=medium?I:O,B=medium?O:I,upper=[A];
 bez(upper,[A[0]+sign*.28*w,A[1]],[Cx+sign*.45*w,large?Math.min(A[1]-.05*w,Cz+.70*w):Cz+.70*w],[Cx+sign*.52*w,large?Math.min(A[1]-.12*w,Cz+.40*w):Cz+.40*w]);
 bez(upper,[Cx+sign*.70*w,Cz+.12*w],[Cx+sign*.65*w,Cz-.33*w],[Cx+sign*.39*w,g+.10*w]);
 bez(upper,[Cx+sign*.25*w,g],[Cx-sign*.18*w,g],[Cx-sign*.36*w,g]);
 bez(upper,[B[0]+sign*.14*w,g],[B[0],g],B);
 // Upper path O -> I, mirrored lower path O -> I. Curves include
 // true small fillets; no generated outline self-intersects the bores.
 const U=medium?upper.slice().reverse():upper,L=U.map(([a,b])=>[a,-b]);
 P.push(...arc(a0,TAU-a0,outside),...L.slice(1),...arc(TAU-b0,b0,inside).slice(1),...U.slice().reverse().slice(1,-1));
 // HOI inverted tips may not project outside the installed bore groove.
 if(large)for(let i=0;i<P.length;i++){const r=Math.hypot(...P[i]);if(r>ro)P[i]=P[i].map(v=>v*ro/r)}
 const holes=[castCircle(Cx,Cz,hole,36),castCircle(Cx,-Cz,hole,36)];
 const make=()=>{
  const at=mainCasting.length,bevel=Math.min(.055,w*.045),half=id==='shaftring'?shaftRingT/2:small?.23:large?castLargeSeat.ringT/2:.5;
  castFace([P,...holes],y-half,y+half,dark,bevel);
  for(let i=at;i<mainCasting.length;i+=9){
   let p=mainCasting.slice(i,i+3),n=mainCasting.slice(i+3,i+6);
   if(axis==='z'){p=[x+p[0],z+p[2],p[1]];n=[n[0],n[2],n[1]]}
   else p=[x+p[0],p[1],z+p[2]];
   for(let k=0;k<3;k++){mainCasting[i+k]=p[k];mainCasting[i+3+k]=n[k]}
  }
 };
 if(out){const at=mainCasting.length;make();for(const v of mainCasting.splice(at))out.push(v)}
 else castPiece(id,dir,travel,stage,make);
}
// 919-005-600 external SH-62; same pierced, tapered profile family as
// the smaller retaining ring, but the 5/8" shaft groove and thickness.
castClip(0,0,shaftRingY,shaftRingOuter,shaftRingInner,'shaftring','y',[0,1,0],0,[0,1],shaftRing);
// Main-shaft, cam and arm axes were fitted against both isometric views
// on pages 6-11 and 6-12, at the same physical scale as the shaft bearings.
const forkJoin=-41;
const forkTop=[[-16.5,-41],[-16.5,-34],[-17,-19],[-17,-4],[-27,10],[-42,24],[-54,32],[-55,37],[-50,41],[-39,40],[-29,40],[-23,40],[-18,36],[-13,25],[-5,18],[5,17],[15,21],[32,41],[36,51],[46,53],[51,46],[45,39],[35,29],[22,10],[16,0],[15,-19],[16.5,-34],[16.5,-41],[-16.5,-41]];
const forkHoles=[castCircle(0,0,13.64),castCircle(-49,34,3.3,28),castCircle(-25,35,3.3,28),castCircle(40,46,3.3,28)];
for(const y of [castNear,castFar]){
 castFace([castRoundSeam(forkTop,2.5,forkJoin),...forkHoles],y-4.6,y+4.6,castCol,.9,forkJoin);
 castGroovedHousing(0,0,y-7.8,y+7.8,16.2,castMedSeat.throat,[-1,1].map(side=>({t:y+side*4.75,r:castMedSeat.groove,w:castMedSeat.width})),.45);
 castBearing(0,0,y,8.4,12.65,shaftR+.10,y===castNear?-1:1);
 for(const side of [-1,1])castClip(0,0,y+side*4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,side,0],side===(y===castNear?-1:1)?170:27,[0,.22]);
 for(const [x,z] of [[-49,34],[-25,35],[40,46]]){
  // The forward eye supports the inner flange of the rear belt
  // runner as well as the outer guide/funnel. Its inside machined
  // collar seats against that flange; the Keps nut goes beyond it.
  const trayEye=x===40;
  const lo=trayEye&&y===castFar?135.5:y-5.6,hi=trayEye&&y===castNear?70.5:y+5.6;
  castTube(x,z,lo,hi,5.6,3.3,castCol,'y',.48);
 }
 for(const side of [-1,1]){
  const ribs=[
   [[-13.8,-36],[-13.8,-13],[-9.5,-14],[-9.5,-34],[-8,-37],[-12,-39]],
   [[10,-36],[10,-14],[13,-9],[14,-36],[12,-39]],
   [[-17,7],[-23,12],[-45,32],[-46,28],[-25,7],[-18,1]],
   [[13,7],[18,12],[36,42],[39,39],[25,16],[18,4]],
   [[-40,38],[-32,38],[-28,36],[-30,41],[-39,42]]
  ];
  for(const r of ribs)castFace([roundContour(r,1.4)],y+side*4.45-(side<0?2.6:0),y+side*4.45+(side>0?2.6:0),castCol,.55);
 }
}
// A single rounded U-shaped casting joins the two forks. Its bottom is
// continuous, with no rectangular slab or artificial separate legs.
const uNear=castNear-4.6,uFar=castFar+4.6;
const uProfile=castRoundSeam([[uNear,forkJoin],[uNear,-54],[uNear+2,-64],[uNear+7,-72],[uNear+15,-76],[uNear+25,-78],[uFar-25,-78],[uFar-15,-76],[uFar-7,-72],[uFar-2,-64],[uFar,-54],[uFar,forkJoin],[castFar-4.6,forkJoin],[castFar-4.6,-53],[castFar-7,-59],[castFar-12,-62],[castFar-20,-63],[castNear+20,-63],[castNear+12,-62],[castNear+7,-59],[castNear+4.6,-53],[castNear+4.6,forkJoin]],4.0,forkJoin);
{
 const at=mainCasting.length;
 castFace([uProfile],-16.5,16.5,castCol,1.4,forkJoin);
 // Profile coordinates are (shaft axis, vertical); thickness is x.
 for(let i=at;i<mainCasting.length;i+=9){[mainCasting[i],mainCasting[i+1]]=[mainCasting[i+1],mainCasting[i]];[mainCasting[i+3],mainCasting[i+4]]=[mainCasting[i+4],mainCasting[i+3]]}
}
// I-section cast ribs: tapered flanges and a central structural web rather
// than solid extruded slabs. The section axis follows each diagonal.
function castBeam(A,B,ya,yb,da,db,wa,wb,webA=8,webB=8,flange=4.7,trimA=0,trimB=0){
 const dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
 // Stop in the outer bearing boss, not inside the machined through-bore.
 const ring=(p,y,d,w,t,end)=>{
  const h=(end?Math.min(d,30):d)/2,b=w/2,c=t/2,f=Math.min(flange,h*.4);
  return roundContour([[-b,-h],[b,-h],[b,-h+f],[c,-h+f],[c,h-f],[b,h-f],[b,h],[-b,h],[-b,h-f],[-c,h-f],[-c,-h+f],[-b,-h+f]],1.25).map(([v,u])=>{
   const inset=end*Math.sqrt(Math.max(1,15.9*15.9-u*u));
   return [p[0]+nx*u+dx/len*inset,y+v,p[1]+nz*u+dz/len*inset]
  })
 };
 const p=ring(A,ya,da,wa,webA,trimA?1:0),q=ring(B,yb,db,wb,webB,trimB?-1:0);
 const center=[(A[0]+B[0])/2,(ya+yb)/2,(A[1]+B[1])/2];
 for(let i=0;i<p.length;i++){const j=(i+1)%p.length,a=p[i],b=p[j],c=q[j],d=q[i],n=unit(cross(sub(b,a),sub(d,a)));quad(mainCasting,a,b,c,d,castCol,n)}
 // End caps are buried in the bearing bosses/other webs. Only the exposed
 // I-profile side surfaces should be visible.
}
// Horizontal spring-post tab uses the same casting plane.
function castHorizontal(contours,z0,z1,col=castCol){
 const at=mainCasting.length;castFace(contours,z0,z1,col,.8);
 for(let i=at;i<mainCasting.length;i+=9){[mainCasting[i+1],mainCasting[i+2]]=[mainCasting[i+2],mainCasting[i+1]];[mainCasting[i+4],mainCasting[i+5]]=[mainCasting[i+5],mainCasting[i+4]]}
}
const pivotY=(castNear+castFar)/2;
// The diagonal reinforcement starts on the CLUTCH-side fork (video 7:00).
// The lower web meets the central pivot below the U, then the cam boss.
castBeam([6,-73],castCam,pivotY,(castCamNear+castCamFar)/2,27,27,62,60,9,10,5,0,14.7);
// The upper rib stays flush to the clutch-side fork until it has
// passed the rim of the newly added drive pulley; only then widens
// toward the lower bearing. This leaves the pulley clearance seen
// in the front view at 2:32.
const upperRibK=[13+(castCam[0]-13)*.64,-10+(castCam[1]+10)*.64];
castBeam([13,-10],upperRibK,castNear,castNear+1,23,28,12,16,8,8,4.4);
castBeam(upperRibK,castCam,castNear+1,(castCamNear+castCamFar)/2,28,31,16,62,8,11,4.4,0,14.7);
// Cam bearing seats share the axis but sit closer together than the pulley
// forks, exactly as shown by the two spacer/bearing stacks in drawing 6-12.
function castBearingHousing(x,z,lo,hi){
 castGroovedHousing(x,z,lo-6.35,hi+6.35,17.0,castMedSeat.throat,[{t:lo-4.75,r:castMedSeat.groove,w:castMedSeat.width},{t:hi+4.75,r:castMedSeat.groove,w:castMedSeat.width}],.85);
 castBearing(x,z,lo,8.4,12.65,shaftR+.10,-1);castBearing(x,z,hi,8.4,12.65,shaftR+.10,1);
 castClip(x,z,lo-4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,-1,0],170,[0,.22]);
 castClip(x,z,hi+4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,1,0],170,[0,.22]);
 castPiece('castspacer',[0,-1,0],78,[.48,.85],()=>castTube(x,z,lo+4.2,hi-4.2,8.7,shaftR+.22,castSteel,'y',.28));
}
castBearingHousing(...castCam,castCamNear,castCamFar);
// The lower projecting arm is the long, slightly tapered I-beam with full
// cylindrical hubs at both ends (not a broad solid block).
castBeam(castCam,castArm,(castCamNear+castCamFar)/2,(castCamNear+castCamFar)/2,35,31,62,59,8.8,8.8,5.4,14.6,14.6);
castBearingHousing(...castArm,castCamNear,castCamFar);
// Shared mounting axis for the carriage support tube and cast receiver.
// The 2:00 orthographic frame places the tube at roughly 19 degrees
// above horizontal; its mounting holes are transverse to that axis.
const carriageAngle=19*PI/180,carriageCos=Math.cos(carriageAngle),carriageSin=Math.sin(carriageAngle),
 carriageRootX=castCam[0]+2,carriageRootY=castCamFar-1,carriageRootZ=castCam[1]-40,
 carriageReceiverLength=66,carriageStart=2.5,carriageLength=19.5*25.4*gearScale,
 carriageOD=25.4*gearScale,carriageR=carriageOD/2,carriageBore=carriageR-1.42,
 carriageHoleR=3/8*25.4*gearScale/2+.06,
 carriageRootHoles=[16,58];
function carriageMap(p){return [carriageRootX+p[1]*carriageCos-p[2]*carriageSin,carriageRootY-p[0],carriageRootZ+p[1]*carriageSin+p[2]*carriageCos]}
function carriageNormal(p){return [p[1]*carriageCos-p[2]*carriageSin,-p[0],p[1]*carriageSin+p[2]*carriageCos]}
// Make real round holes through both opposite walls, not painted circles.
function carriageDrilled(buf,ro,ri,lo,hi,holes,hr,col,edge,blind=false){
 const base=buf.length;
 for(const r of [ro,ri]){
  const inside=r===ri,sg=inside?-1:1,da=Math.asin(hr/r);let y=lo;
  for(const h of holes){
   cylinder(buf,r,r,y,h-hr,col,inside);
   cylinder(buf,r,r,h-hr,h+hr,col,inside,da,PI-da);
   cylinder(buf,r,r,h-hr,h+hr,col,inside,PI+da,TAU-da);
   for(const a0 of [0,PI]){
    const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,h+hr*v),o:pos(r,b,h+hr*v*q),ni:rad(a,sg),no:rad(b,sg)}};
    for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(buf,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
   }
   y=h+hr;
  }
  cylinder(buf,r,r,y,hi,col,inside);
 }
 for(const h of holes)for(const side of [-1,1])for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48,p=(r,t)=>{const z=hr*Math.cos(t);return [side*Math.sqrt(r*r-z*z),h+hr*Math.sin(t),z]};
  quad(buf,p(ro,a),p(ri,a),p(ri,b),p(ro,b),edge);
 }
 annulus(buf,ro,blind?0:ri,lo,edge,false);annulus(buf,ro,ri,hi,edge,true);
 if(blind)annulus(buf,ri,0,lo+.85,col,true);
 for(let i=base;i<buf.length;i+=9){const p=carriageMap(buf.slice(i,i+3)),n=carriageNormal(buf.slice(i+3,i+6));for(let k=0;k<3;k++){buf[i+k]=p[k];buf[i+3+k]=n[k]}}
}
// The rounded root physically joins the angled receiver to the arm;
// the receiver is drilled along the exact same two transverse axes
// as its matching inserted tube.
castFace([roundContour([[94,-75],[109,-74],[124,-81],[125,-95],[116,-106],[100,-101],[93,-88]],3)],castCamFar-16,castCamFar+5,castCol,1.2);
carriageDrilled(mainCasting,16.0,carriageR+.12,0,carriageReceiverLength,carriageRootHoles,carriageHoleR+.10,castCol,castMach,true);
// Central pivot: OEM 400-088-121-01 p49 lists the two identical
// 1.25 x 1.50 x 1.00 inch drawn cups and 1.25 x 1.92 x .08 thrust.
const pivotIn=25.4*gearScale,pivotCupOD=1.50*pivotIn/2,pivotCupID=1.25*pivotIn/2,pivotCupL=1.00*pivotIn,
 pivotCupSeat=pivotCupOD+.055,pivotShaftClear=pivotCupID+.30,
 pivotThrustRi=1.252*pivotIn/2,pivotThrustRo=1.917*pivotIn/2,pivotThrustT=.08*pivotIn,
 pivotWasherT=1.40,pivotRingZ=-145.4,
 pivotStackBottom=pivotRingZ+castLargeSeat.ringT/2+.03,
 pivotStackTop=pivotStackBottom+2*pivotWasherT+pivotThrustT,
 pivotPocketFloor=pivotStackTop+.03,
 pivotLowerLo=pivotPocketFloor+.03,pivotLowerHi=pivotLowerLo+pivotCupL,
 pivotUpperHi=-62.55,pivotUpperLo=pivotUpperHi-pivotCupL;
// Machine a genuine stepped pivot passage through the cast U-shaped web
// and the start of the diagonal rib. Earlier the web was a solid slab
// intersecting the closed cup. Clip triangles against the convex bore
// prism, retaining and triangulating all exterior pieces; do not delete
// whole intersected triangles. The integral sleeve below supplies its
// actual bore wall and counterbored seat surfaces.
function clipPivotPassage(buf,rad,z0,z1){
 const N=96,cx=-2,cy=pivotY,m=rad*Math.cos(PI/N),eps=1e-7,
  mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function split(P,f){
  const a=[],b=[];
  for(let i=0;i<P.length;i++){
   const A=P[i],B=P[(i+1)%P.length],u=f(A),v=f(B);
   if(u>=-eps)a.push(A);if(u<=eps)b.push(A);
   if((u>eps&&v<-eps)||(u<-eps&&v>eps)){const Q=mix(A,B,u/(u-v));a.push(Q);b.push(Q)}
  }
  return [a,b];
 }
 const out=[];
 const put=P=>{for(let k=1;k+1<P.length;k++){
  const a=P[0],b=P[k],c=P[k+1],dx=b.slice(0,3).map((x,j)=>x-a[j]),dy=c.slice(0,3).map((x,j)=>x-a[j]);
  if(Math.hypot(...cross(dx,dy))<1e-8)continue;
  for(const v of [a,b,c])out.push(...v.slice(0,3),...unit(v.slice(3,6)),...v.slice(6,9));
 }};
 for(let i=0;i<buf.length;i+=27){
  const P=[buf.slice(i,i+9),buf.slice(i+9,i+18),buf.slice(i+18,i+27)],
   x=P.map(p=>p[0]),y=P.map(p=>p[1]),z=P.map(p=>p[2]);
  if(Math.max(...x)<cx-rad||Math.min(...x)>cx+rad||Math.max(...y)<cy-rad||Math.min(...y)>cy+rad||Math.max(...z)<z0||Math.min(...z)>z1){out.push(...P.flat());continue}
  let p=P,o;
  [p,o]=split(p,v=>v[2]-z0);put(o);if(p.length<3)continue;
  [p,o]=split(p,v=>z1-v[2]);put(o);if(p.length<3)continue;
  for(let j=0;j<N&&p.length>=3;j++){
   const a=(j+.5)*TAU/N,cs=Math.cos(a),sn=Math.sin(a);
   [p,o]=split(p,v=>m-(v[0]-cx)*cs-(v[1]-cy)*sn);put(o);
  }
 }
 buf.length=0;for(const v of out)buf.push(v);
}
clipPivotPassage(mainCasting,pivotCupSeat,pivotUpperLo-.05,-54.5);
clipPivotPassage(mainCasting,pivotShaftClear,pivotLowerHi,pivotUpperLo-.05);
clipPivotPassage(mainCasting,pivotCupSeat,pivotPocketFloor,pivotLowerHi);
{
 const lo=-137,hi=pivotUpperHi+.10,bore=pivotCupSeat,k=pivotShaftClear;
 // Same exterior diameter/axis; extend the upper seat into the U.
 const P=[[18.3,lo],[19.3,lo+1.0],[19.3,-74],[19.3,hi-.72],[18.58,hi],
  [bore+.20,hi],[bore,hi-.20],[bore,pivotUpperLo-.04],
  [k,pivotUpperLo-.22],[k,pivotLowerHi+.20],[bore,pivotLowerHi+.03],
  [bore,lo+.16],[bore+.16,lo]];
 castSeatProfile(-2,pivotY,P,'z',castCol,castMach,5);
}
// The thrust cavity accepts the real 5008-212 retaining ring. Its
// machined counterbore and shoulder register the floating thrust stack
// on the 1.25" pivot shaft; the ring actually overlaps the lower washer.
{
 const {throat:r,groove:g,width:w}=castLargeSeat,c=pivotRingZ,a=c-w/2,b=c+w/2,
  inner=[[r+.23,-146.9],[r,-146.67],[r,a-.08],[r+.08,a],[g,a],[g,b],[r+.08,b],[r,b+.08],
   [r,pivotPocketFloor-.06],[r-.06,pivotPocketFloor],[pivotCupSeat,pivotPocketFloor],
   [pivotCupSeat,-134.75],[pivotCupSeat+.20,-134.5]],
  P=[[22.65,-146.9],[23.2,-146.35],[23.2,-135.10],[22.60,-134.5],...inner.reverse()];
 castSeatProfile(-2,pivotY,P,'z',castCol,castMach,4);
}
// Open and closed needle cups have thin steel shells and visible internal
// cylindrical rollers, rather than the earlier generic solid sleeves.
function castNeedleCup(id,lo,hi,closed,dir){
 castPiece(id,dir,closed?55:30,[.52,.88],()=>{
  // OEM 070006075/76 and Torrington B/M full-complement construction:
  // the bearing is a single thin drawn steel shell with inward formed
  // retaining lips, not a thick machined ring plus a fictitious cage.
  // Keep the installed diameter & axial envelope from the assembly.
  const R=pivotCupOD,track=R-.495,needleR=(track-pivotCupID-.018)/2,needlePitchR=track-needleR-.012,
   rmap=r=>r===0?0:r<8.15?r/8.15*(R-(9.26-8.15)*1.15):R-(9.26-r)*1.15,
   wall=[.49,.51,.53],polish=[.69,.71,.72],inner=[.30,.31,.32],rollers=[.66,.68,.70],
   lip=[[track,lo+.64],[8.81,lo+.52],[8.70,lo+.42],[8.56,lo+.36],[8.33,lo+.31],[8.17,lo+.25],[8.15,lo+.15],[8.25,lo+.07],[8.60,lo],[8.88,lo+.025],[9.04,lo+.09],[9.16,lo+.20],[9.23,lo+.34],[R,lo+.52]];
  let P=lip.slice();
  if(!closed){
   P=P.concat(lip.slice().reverse().map(([r,z])=>[r,hi-(z-lo)]));
  }else{
   // The floor and curved heel are integral with the drawn cup.
   // The inner bottom has a shallow concentric pressed relief, as
   // visible behind the needles in the original product photograph.
   P.push([R,hi-.74],[9.24,hi-.56],[9.16,hi-.36],[9.02,hi-.18],[8.80,hi-.07],
    [8.50,hi],[7.52,hi],[6.90,hi-.03],[6.60,hi-.13],[6.40,hi-.15],[0,hi-.15],
    [0,hi-.61],[6.40,hi-.61],[6.60,hi-.59],[6.90,hi-.49],[7.52,hi-.44],
    [8.39,hi-.47],[8.62,hi-.57],[8.76,hi-.72],[track,hi-.89]);
  }
  // Sweep the full formed cross-section with continuous surface normals.
  // The end lips and heel are metal geometry, not separate painted lines.
  // Convert the detailed pressed-lip section into the measured diameter.
  // Profile helpers above use the original normalized radial coordinates.
  P=P.map(([r,z])=>[rmap(r===R?9.26:r===track?8.83:r),z]);
  const N=144,norm=(k,a)=>{
   const A=P[(k+P.length-1)%P.length],B=P[(k+1)%P.length],r=B[0]-A[0],z=B[1]-A[1],
    L=Math.hypot(r,z)||1;
   return [z/L*Math.cos(a),z/L*Math.sin(a),-r/L];
  };
  const v=([r,z],a)=>[-2+r*Math.cos(a),pivotY+r*Math.sin(a),z];
  for(let j=0;j<P.length;j++){
   const k=(j+1)%P.length,A=P[j],B=P[k],z=(A[1]+B[1])/2,r=(A[0]+B[0])/2;
   const end=z<lo+.66||z>hi-.9,c=end?polish:r>9.15?wall:inner;
   for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;
    quad(mainCasting,v(A,a),v(A,b),v(B,b),v(B,a),c,norm(j,a),norm(j,b),norm(k,b),norm(k,a));
   }
  }
  // Full complement: 40 nearly tangent needles, with small running
  // clearance and flat crowned ends held behind the formed shell lips.
  // No fictitious broad washer or cage; OEM photos show no separate cage.
  const n=43,needleLo=lo+.77,needleHi=hi-(closed?.96:.77);
  for(let j=0;j<n;j++){
   const a=j*TAU/n,cx=-2+needlePitchR*Math.cos(a),cy=pivotY+needlePitchR*Math.sin(a);
   castTube(cx,cy,needleLo,needleHi,needleR,0,rollers,'z',.10);
  }
 });
}
castNeedleCup('castopen',pivotLowerLo,pivotLowerHi,false,[0,0,-1]);
castNeedleCup('castclosed',pivotUpperLo,pivotUpperHi,true,[0,0,1]);
// Hardened thrust washers match the measured raceway proportions in the
// OEM 073 photograph. Their thickness remains a visual estimate.
const pivotBearingLo=pivotStackBottom+pivotWasherT,pivotBearingHi=pivotBearingLo+pivotThrustT;
castPiece('castwasher',[0,0,-1],62,[.27,.55],()=>castTube(-2,pivotY,pivotBearingHi,pivotStackTop,pivotThrustRo+.10,pivotThrustRi,castSteel,'z',.09));
castPiece('castthrust',[0,0,-1],105,[.20,.48],()=>{
 const lo=pivotBearingLo,hi=pivotBearingHi,ri=pivotThrustRi,ro=pivotThrustRo,
  inner=ri+.72,outer=ro-.72,r=.5*pivotThrustT-.025,mid=(lo+hi)/2,n=37;
 for(const [R,I] of [[ro,outer],[inner,ri]])castTube(-2,pivotY,lo+.26,hi-.26,R,I,castSeal,'z',.08);
 // Radial needle rollers with a real stamped separator web between
 // neighbouring pockets, as plainly visible on OEM 070-006-074.
 for(let j=0;j<n;j++){
  const a=j*TAU/n,cs=Math.cos(a),sn=Math.sin(a),at=mainCasting.length;
  castTube(0,0,inner+.03,outer-.03,r,0,castMach,'y',.06);
  for(let i=at;i<mainCasting.length;i+=9){const [x,y,z,nx,ny,nz]=mainCasting.slice(i,i+6);
   const p=[-2+y*cs+x*sn,pivotY+y*sn-x*cs,mid+z],v=[ny*cs+nx*sn,ny*sn-nx*cs,nz];
   for(let k=0;k<3;k++){mainCasting[i+k]=p[k];mainCasting[i+3+k]=v[k]}
  }
  const b=a+PI/n,c=Math.cos(b),d=Math.sin(b),q=(r,t,z)=>[-2+r*c+t*d,pivotY+r*d-t*c,z],
   A=q(inner-.03,-.24,mid-.24),B=q(outer+.03,-.24,mid-.24),C=q(outer+.03,.24,mid-.24),D=q(inner-.03,.24,mid-.24),
   E=q(inner-.03,-.24,mid+.24),F=q(outer+.03,-.24,mid+.24),G=q(outer+.03,.24,mid+.24),H=q(inner-.03,.24,mid+.24);
  for(const face of [[A,B,C,D],[E,H,G,F],[A,E,F,B],[B,F,G,C],[C,G,H,D],[D,H,E,A]])quad(mainCasting,...face,castSeal);
 }
});
castPiece('castwasher',[0,0,-1],150,[.09,.38],()=>castTube(-2,pivotY,pivotStackBottom,pivotBearingLo,pivotThrustRo+.10,pivotThrustRi,castSteel,'z',.09));
castClip(-2,pivotY,pivotRingZ,castLargeSeat.ringOuter,castLargeSeat.ringInner,'castringlarge','z',[0,0,-1],190,[0,.19]);
// Lateral support boss at the lower pivot, facing the clutch side.
castTube(-7,-128,pivotY-48,pivotY-15,9.0,5.87,castCol,'y',.55);
// Spring post 070-006-082 with sleeve 000-026-081 and retaining rings.
// The owner's highlighted side view and figure 6-12 show a thin tab
// extending toward the far side of the shaft; its roller sits ON TOP.
const springPostX=-2,springPostY=pivotY+33,postBottom=-106.5,postTop=-85.5;
{
 const at=mainCasting.length;
 castHorizontal([roundContour([[-10,pivotY+11],[7,pivotY+11],[8,pivotY+23],[6,pivotY+35],[3,pivotY+39],[-6,pivotY+39],[-10,pivotY+32],[-11,pivotY+21]],2.2),castCircle(springPostX,springPostY,3.55,32)],-103,-99.4);
 const postTab=mainCasting.splice(at);
 clipPivotPassage(postTab,pivotShaftClear,-104,-98.5);
 for(const v of postTab)mainCasting.push(v);
}
castPiece('castpin',[0,0,-1],55,[.48,.82],()=>{
 const r=3.48,g=3.13,half=.30;
 const P=[[3.32,postBottom],[r,postBottom+.16]];
 for(const c of [-104.1,-86.4])P.push([r,c-half-.04],[r-.04,c-half],[g,c-half],[g,c+half],[r-.04,c+half],[r,c+half+.04]);
 P.push([r,postTop-.16],[3.32,postTop],[0,postTop],[0,postBottom]);
 castSeatProfile(springPostX,springPostY,P,'z',castSteel,castSteel);

 // Narrow grooves at both ends accept the two retaining rings.
});
castPiece('castsleeve',[0,0,1],35,[.22,.50],()=>{
 const black=[.24,.25,.26];
 castTube(springPostX,springPostY,-99.25,-87.5,5.25,3.56,black,'z',.4);
 castTube(springPostX,springPostY,-88.6,-86.9,5.8,3.56,black,'z',.18);
 castTube(springPostX,springPostY,-90,-88.6,5.5,3.56,black,'z',.12);
});
castClip(springPostX,springPostY,-86.4,4.45,3.15,'castringsmall','z',[0,0,1],64,[0,.18]);
castClip(springPostX,springPostY,-104.1,4.45,3.15,'castringsmall','z',[0,0,-1],64,[0,.18]);

// The video is decisive about handedness: with the clutch facing the viewer
// on the right, the long distributor arm projects LEFT and the pair of
// mounting ears is on the opposite side from its single ear. Orient the
// casting in the existing shaft coordinate system accordingly.
castPieces.basecast.push({geo:mainCasting,dir:[0,0,0],travel:0,stage:[0,1]});
for(const list of Object.values(castPieces))for(const {geo} of list)for(let i=0;i<geo.length;i+=9){geo[i]=-geo[i];geo[i+3]=-geo[i+3]}


// 070-006-061 Cam Support Shaft / 070-006-049 Arm Shaft.
// Both journals mount in the two 000-024-679 bearings and 070-006-064
// spacer. The shoulder clamps the far INNER ring, and the 5/16-18
// tapped blind hole takes the separate 809-857-080 screw and washer
// at the near end (figure 6-11). Pull toward +y once those are removed.
// Axes are already in the reflected world coordinate system.
let camShaft=[],armShaft=[],camArmShaftFace=castCamNear-3.95,
 camArmShaftShoulder=castCamFar+3.95,camArmShaftR=shaftR+.04,
 camArmShaftAxes={camshaft:[-castCam[0],castCam[1]],armshaft:[-castArm[0],castArm[1]]};
function buildCamArmShaft(buf,axis,isCam){
 const [X,Z]=axis,lo=camArmShaftFace,shoulder=camArmShaftShoulder,journal=camArmShaftR,
  collarStart=shoulder+.85,collarLength=isCam?20.5:7.9,collarEnd=collarStart+collarLength,
  maleR=.5*25.4*gearScale/2,malePitch=25.4*gearScale/13,neck=isCam?15.3:11.2,
  th0=collarEnd+neck,th1=th0+(isCam?12.8:10.8),major=maleR,minor=major-.64*malePitch,
  boreR=5/16*25.4*gearScale/2,borePitch=25.4*gearScale/18,boreMinor=boreR-.61*borePitch,boreOrigin=lo-25.4*gearScale/16,
  boreDepth=10.2,mouthR=boreR+.24,
  dark=[.235,.245,.25],bright=[.33,.345,.355],threadSteel=[.27,.28,.29],N=96;
 const p=(r,a,y)=>[X+r*Math.cos(a),y,Z+r*Math.sin(a)];
 const n=(a,dr,dy,sign=1)=>unit([Math.cos(a)*dy*sign,-dr*sign,Math.sin(a)*dy*sign]);
 function skin(r0,y0,r1,y1,col=dark){
  if(Math.abs(y1-y0)+Math.abs(r1-r0)<1e-8)return;
  for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;
   quad(buf,p(r0,a,y0),p(r0,b,y0),p(r1,b,y1),p(r1,a,y1),col,n(a,r1-r0,y1-y0),n(b,r1-r0,y1-y0),n(b,r1-r0,y1-y0),n(a,r1-r0,y1-y0));
  }
 }
 function ring(y,ro,ri,col,sign){
  for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;quad(buf,p(ri,a,y),p(ro,a,y),p(ro,b,y),p(ri,b,y),col,[0,sign,0])}
 }
 // Polished ground journal and shallow relief shoulder, not a shaft
 // paint strip or cylinder through the bearings' smaller tapped hole.
 skin(journal-.28,lo,journal,lo+.28,bright);skin(journal,lo+.28,journal,shoulder-.10,dark);
 skin(journal,shoulder-.10,journal-.12,shoulder,dark);
 ring(lo,journal-.28,mouthR,bright,-1);
 skin(journal-.12,shoulder,7.05,shoulder,bright);
 skin(7.05,shoulder,7.05,collarStart,bright);
 // Cam collar is an elongated round wrench body with two milled
 // flats. Arm collar is a short true six-sided hex, as in OEM photos.
 const C=isCam?9.05:8.75,fl=isCam?7.24:0,
  shape=(a,r)=>isCam?Math.min(r,fl*r/C/Math.max(Math.abs(Math.sin(a)),1e-8)):
   r*Math.cos(PI/6)/Math.cos(((a+PI/6)% (PI/3))-PI/6),
  contour=(a,y,r)=>p(shape(a,r),a,y);
 const levels=[[collarStart, C-.46],[collarStart+.58,C],[collarEnd-.52,C],[collarEnd,C-.40]];
 for(let k=0;k<levels.length-1;k++)for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N,[y,r]=levels[k],[Y,R]=levels[k+1],A=contour(a,y,r),B=contour(b,y,r),D=contour(b,Y,R),E=contour(a,Y,R);
  let v=unit(cross(sub(B,A),sub(E,A)));if(v[0]*Math.cos(a)+v[2]*Math.sin(a)<0)v=v.map(x=>-x);
  // Cylindrical portions of the broad D-flat body stay visibly smooth,
  // and actual wrench faces remain flat planes.
  if(isCam&&k===1){const normal=(P)=>Math.abs(Math.abs(P[2]-Z)-fl)<.04?[0,0,Math.sign(P[2]-Z)]:unit([P[0]-X,0,P[2]-Z]);quad(buf,A,B,D,E,dark,normal(A),normal(B),normal(D),normal(E))}
  else quad(buf,A,B,D,E,dark,v);
 }
 for(const [y,r,ri,sign] of [[collarStart,C-.46,7.05,-1],[collarEnd,C-.40,major,1]])for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N;
  quad(buf,p(Math.min(ri,shape(a,r)),a,y),contour(a,y,r),contour(b,y,r),p(Math.min(ri,shape(b,r)),b,y),bright,[0,sign,0]);
 }
 skin(major,collarEnd,major,th0-.22,dark);
 // Continuous geometric threads: external 1/2"-13 visual estimate
 // (the documented mating locknut is 1/2-13); internal 5/16"-18
 // is verified by 809-857-080 in the parts list.
 const frac=x=>x-Math.floor(x),
 triProfile=t=>Math.max(0,Math.min(1,1.13-Math.abs(t-.5)/.365)),
 outside=(a,y)=>{
  const u=(y-th0)/malePitch-a/TAU,t=frac(u),base=minor+(major-minor)*triProfile(t),
   head=Math.min(1,Math.max(0,(y-(th0-.22))/.75)),tail=Math.min(1,Math.max(0,(th1-y)/.65));
  return major+(base-major)*head-(1-tail)*.42;
 },
 inside=(a,y)=>{
  const q=(y-boreOrigin)/borePitch-a/TAU,d=Math.abs(q-Math.round(q)),
   r=boreR-(boreR-boreMinor)*Math.max(0,Math.min(1,(d-.045)/.255))+.075,
   k=Math.min(1,Math.max(0,(y-lo)/.42));return mouthR+(r-mouthR)*k;
 };
 function threaded(field,y0,y1,pitch,inward=false){
  const steps=Math.ceil((y1-y0)/pitch*11),nseg=72;
  for(let i=0;i<steps;i++){
   const y=y0+(y1-y0)*i/steps,Y=y0+(y1-y0)*(i+1)/steps;
   for(let j=0;j<nseg;j++){
    const a=j*TAU/nseg,b=(j+1)*TAU/nseg,A=p(field(a,y),a,y),B=p(field(b,y),b,y),D=p(field(b,Y),b,Y),E=p(field(a,Y),a,Y);
    let v=unit(cross(sub(B,A),sub(E,A))),sg=v[0]*Math.cos(a)+v[2]*Math.sin(a)>0;
    if(sg===inward)v=v.map(q=>-q);quad(buf,A,B,D,E,threadSteel,v);
   }
  }
 }
 threaded(outside,th0-.22,th1,malePitch);
 // Face is solid at external end, with the manufactured lead chamfer.
 // Use the last actual thread boundary so there is no tip gap.
 for(let j=0;j<72;j++){const a=j*TAU/72,b=(j+1)*TAU/72;tri(buf,p(0,a,th1),p(outside(a,th1),a,th1),p(outside(b,th1),b,th1),bright,[0,1,0]);}
 threaded(inside,lo,lo+boreDepth,borePitch,true);
 // A blind drill's conical end closes the screw hole only after the tap.
 for(let j=0;j<72;j++){const a=j*TAU/72,b=(j+1)*TAU/72,A=p(inside(a,lo+boreDepth),a,lo+boreDepth),B=p(inside(b,lo+boreDepth),b,lo+boreDepth),C=p(0,a,lo+boreDepth+1.55);tri(buf,A,C,B,[.17,.18,.19]);}
 return {axis,from:lo,shoulder,collarEnd,to:th1,boreDepth,journalR:journal,extract:[0,1,0]};
}
const camShaftInfo=buildCamArmShaft(camShaft,camArmShaftAxes.camshaft,true),armShaftInfo=buildCamArmShaft(armShaft,camArmShaftAxes.armshaft,false);

// 070-006-666: rear distributor belt-drive pulley. The exact AMF product
// photo and another face-on photo show four radial ribs, a recessed web,
// black molded body and a metal-lined hub. Video 2:32 confirms the width
// relative to the fork opening, including the crown at the belt surface.
let beltPulley=[],pulleyMid=(castNear+castFar)/2,pulleyR=54.7,pulleyWidth=57,
 pulleyLo=pulleyMid-pulleyWidth/2,pulleyHi=pulleyMid+pulleyWidth/2,
 pulleyInner=51.6,pulleyBore=shaftR+.11,pulleyHubRo=11.0,pulleyHubLo=castNear+8.05,pulleyHubHi=castFar-8.05,
 pulleyPlastic=[.145,.15,.158],pulleyInside=[.125,.13,.138],pulleyEdge=[.19,.195,.20],pulleyMetal=[.49,.51,.53];
// Crown is shallow and continuous, with a very fine molding line at center.
const pulleyProfile=[[pulleyLo,pulleyR-1.20],[pulleyLo+.55,pulleyR-.62],
 [pulleyMid-17,pulleyR-.26],[pulleyMid-.30,pulleyR],[pulleyMid,pulleyR+.06],
 [pulleyMid+.30,pulleyR],[pulleyMid+17,pulleyR-.26],[pulleyHi-.55,pulleyR-.62],[pulleyHi,pulleyR-1.20]];
for(let j=0;j<pulleyProfile.length-1;j++){const [y,r]=pulleyProfile[j],[Y,R]=pulleyProfile[j+1];cylinder(beltPulley,r,R,y,Y,pulleyPlastic)}
cylinder(beltPulley,pulleyInner,pulleyInner,pulleyLo,pulleyHi,pulleyInside,true);
for(const y of [pulleyLo,pulleyHi])annulus(beltPulley,pulleyR-1.2,pulleyInner,y,pulleyEdge,y===pulleyHi);
// Solid recessed center web leaves deep, ribbed recesses on either face.
const pulleyWebT=3.4,webLo=pulleyMid-pulleyWebT/2,webHi=pulleyMid+pulleyWebT/2;
annulus(beltPulley,pulleyInner,pulleyHubRo,webLo,pulleyInside,false);
annulus(beltPulley,pulleyInner,pulleyHubRo,webHi,pulleyInside,true);
// Hub with a real radial fixing hole aligned to the existing shaft cross-hole.
// The central web is offset axially from that hole; four ribs are clocked
// diagonally so the independent fixing screw can enter the bore.
function pulleyDrilledTube(ro,ri,lo,hi,col,h=96,hr=1.85){
 for(const r of [ro,ri]){
  const inner=r===ri,sg=inner?-1:1,da=Math.asin(hr/r);
  cylinder(beltPulley,r,r,lo,h-hr,col,inner);cylinder(beltPulley,r,r,h+hr,hi,col,inner);
  cylinder(beltPulley,r,r,h-hr,h+hr,col,inner,da,PI-da);cylinder(beltPulley,r,r,h-hr,h+hr,col,inner,PI+da,TAU-da);
  for(const a0 of [0,PI]){
   const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,h+hr*v),o:pos(r,b,h+hr*v*q),ni:rad(a,sg),no:rad(b,sg)}};
   for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(beltPulley,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
  }
 }
 for(const sign of [-1,1])for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48,p=(r,t)=>{const z=hr*Math.cos(t);return [sign*Math.sqrt(r*r-z*z),h+hr*Math.sin(t),z]};
  quad(beltPulley,p(ro,a),p(ri,a),p(ri,b),p(ro,b),col);
 }
 for(const y of [lo,hi])annulus(beltPulley,ro,ri,y,col,y===hi);
}
const pulleySleeveR=8.2;
pulleyDrilledTube(pulleyHubRo,pulleySleeveR,pulleyHubLo+2.8,pulleyHubHi-2.8,pulleyPlastic);
pulleyDrilledTube(pulleySleeveR,pulleyBore,pulleyHubLo,pulleyHubHi,pulleyMetal);
// Thin stepped ring on both ends of the integral hub.
for(const side of [-1,1]){
 const end=side<0?pulleyHubLo:pulleyHubHi,inside=end-side*2.8;
 const a=Math.min(end,inside),b=Math.max(end,inside);
 cylinder(beltPulley,side<0?pulleySleeveR:9.0,side<0?9.0:pulleySleeveR,a,b,pulleyMetal);
 annulus(beltPulley,9.0,pulleySleeveR,inside,pulleyMetal,side>0);
}
// Four rectangular molded radial reinforcing fins per recessed face.
// This is the four-spoke cross seen in the independent AMF Turkey photo,
// not a spoked wheel with through openings or a six-spoke substitute.
function pulleyRib(angle,side){
 const y0=side<0?webLo:webHi,yTop=side<0?pulleyLo+1.5:pulleyHi-1.5;
 const local=(r,t,y)=>[r*Math.cos(angle)-t*Math.sin(angle),y,r*Math.sin(angle)+t*Math.cos(angle)];
 const A=[local(pulleyHubRo-.2,-1.35,y0),local(pulleyInner+.12,-1.06,y0),local(pulleyInner+.12,1.06,y0),local(pulleyHubRo-.2,1.35,y0)];
 const B=[local(pulleyHubRo-.2,-1.0,yTop+side*-2.0),local(pulleyInner+.12,-.75,yTop),local(pulleyInner+.12,.75,yTop),local(pulleyHubRo-.2,1.0,yTop+side*-2.0)];
 for(let j=0;j<4;j++){let k=(j+1)%4;quad(beltPulley,A[j],A[k],B[k],B[j],pulleyPlastic)}
 quad(beltPulley,B[0],B[1],B[2],B[3],pulleyEdge,[0,side,0]);
}
for(let i=0;i<4;i++)for(const side of [-1,1])pulleyRib(PI/4+i*PI/2,side);

// Fig. 6-11 hardware. Dimensions in inches converted to gearScale;
// thread geometry has distinct crests, roots and flanks on one helical
// surface, and the cap socket is an actual recessed six-sided hole.
const fastIn=25.4*gearScale,fastSteel=[.60,.62,.64],fastMach=[.66,.68,.70],
 fastBlack=[.26,.28,.30],fastBlackCut=[.32,.34,.36];
function fastMap(b,p,n){
 for(let i=0;i<b.length;i+=9){const P=p(b.slice(i,i+3)),N=n(b.slice(i+3,i+6));for(let j=0;j<3;j++){b[i+j]=P[j];b[i+j+3]=N[j]}}
 return b;
}
function fastRoundWash(id,od,t,col=fastSteel){
 const B=[],ri=id*fastIn/2,ro=od*fastIn/2,H=t*fastIn,e=Math.min(.095,H*.1);
 cylinder(B,ro-e,ro,0,e,col);cylinder(B,ro,ro,e,H-e,col);cylinder(B,ro,ro-e,H-e,H,col);
 cylinder(B,ri+e,ri,0,e,col,true);cylinder(B,ri,ri,e,H-e,col,true);cylinder(B,ri,ri+e,H-e,H,col,true);
 annulus(B,ro-e,ri+e,0,fastMach,false);annulus(B,ro-e,ri+e,H,fastMach,true);
 return B;
}
function fastThreadRadius(y,a,pitch,origin,root,major){
 const q=(y-origin)/pitch-a/TAU,d=Math.abs(q-Math.round(q));
 return major-(major-root)*Math.min(1,Math.max(0,(d-.045)/.255));
}
// Helically aligned strip tessellation: each crease follows the thread,
// rather than diagonal approximations across horizontal ring grids.
function fastMaleThread(buf,lo,hi,root,major,pitch,origin,col){
 const N=48,tip=Math.min(.32,pitch*.42);
 const radius=(y,a)=>Math.min(fastThreadRadius(y,a,pitch,origin,root,major),root+(major-root)*Math.min(1,Math.max(0,(hi-y)/tip)),root+(major-root)*Math.min(1,Math.max(0,(y-lo)/(.6*pitch))));
 const qmin=Math.floor((lo-origin)/pitch)-2,qmax=Math.ceil((hi-origin)/pitch)+1;
 const levels=[];
 for(let i=qmin;i<=qmax;i++)for(const d of [-.5,-.30,-.045,.045,.30])levels.push(i+d);
 levels.push(qmax+.5);
 const vertex=(q,a)=>{const y=Math.max(lo,Math.min(hi,origin+pitch*(q+a/TAU)));return pos(radius(y,a),a,y)};
 for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N;
  for(let k=0;k<levels.length-1;k++){
   const A=vertex(levels[k],a),B=vertex(levels[k],b),C=vertex(levels[k+1],b),D=vertex(levels[k+1],a);
   if(Math.abs(A[1]-D[1])+Math.abs(B[1]-C[1])<1e-7)continue;
   let n=unit(cross(sub(B,A),sub(D,A)));if(dot(n,rad((a+b)/2))<0)n=n.map(v=>-v);
   quad(buf,A,B,C,D,col,n);
  }
 }
 annulus(buf,root,0,hi,col,true);
}
function fastSocketScrew(){
 const B=[],r=.190*fastIn/2,root=r-.61*(fastIn/24),pitch=fastIn/24,
  length=1.5*fastIn,threadLen=1.125*fastIn,origin=length-threadLen,
  headR=.3125*fastIn/2,headH=.190*fastIn,keyR=(5/32*fastIn)/Math.sqrt(3),socketDepth=.115*fastIn,e=.20;
 cylinder(B,r,r,0,origin-.25,fastBlack);cylinder(B,r,root,origin-.25,origin,fastBlackCut);
 fastMaleThread(B,origin,length,root,r,pitch,origin,fastBlackCut);
 cylinder(B,headR-e,headR,-headH,-headH+e,fastBlackCut);
 ringSurface(B,-headH+e,-e,(_,a)=>headR-.022*(1-Math.cos(72*a)),fastBlack,1,288);
 cylinder(B,headR,headR-e,-e,0,fastBlackCut);annulus(B,headR-e,r,0,fastBlackCut,true);
 const inner=a=>polyR(a,keyR,6),mouth=a=>polyR(a,keyR+.11,6);
 ringSurface(B,-headH,-headH+.16,(y,a)=>mouth(a)+(inner(a)-mouth(a))*(y+headH)/.16,fastBlackCut,1,144,true);
 ringSurface(B,-headH+.16,-headH+socketDepth,(_,a)=>inner(a),fastBlackCut,1,144,true);
 radialFace(B,-headH,mouth,()=>headR-e,fastBlackCut,144,false);
 radialFace(B,-headH+socketDepth,()=>0,inner,fastBlack,144,false);
 return {mesh:B,root,major:r,pitch,origin,length};
}
function fastFlexNut(root,major,pitch,origin){
 // 840039002BG OEM: broad hex base, a circular bevel into a six-slotted
 // flexible locking crown. THLH #10-24, .376 AF max, .188 total height.
 const B=[],R=.375*fastIn/Math.sqrt(3),H=.188*fastIn,foot=.091*fastIn,
  neck=.282*fastIn/2,topR=.262*fastIn/2,slot=.08,baseTop=foot+.42;
 const bore=(y,a)=>Math.max(fastThreadRadius(y,a,pitch,origin,root+.075,major+.075),major+.12-Math.min(y,H-y)*1.7);
 const outer=(y,a)=>Math.min(polyR(a,R,6),R-.22+Math.max(0,y)*2,
  R+(neck-R)*Math.max(0,Math.min(1,(y-foot)/.42)));
 ringSurface(B,0,.15,outer,fastSteel,3,144);
 ringSurface(B,.15,foot,outer,fastSteel,1,144);
 ringSurface(B,foot,baseTop,outer,fastMach,12,144);
 ringSurface(B,0,baseTop,bore,fastSteel,Math.ceil(baseTop/pitch*24),144,true);
 radialFace(B,0,a=>bore(0,a),a=>outer(0,a),fastMach,144,false);
 // The slots are genuinely open to the threaded bore, not painted marks.
 const collar=y=>neck+(topR-neck)*Math.max(0,Math.min(1,(y-baseTop)/(H-baseTop)));
 for(let k=0;k<6;k++){
  const mid=k*TAU/6,a=mid+slot/2,b=mid+TAU/6-slot/2;
  cylinder(B,collar(baseTop),collar(H-.24),baseTop,H-.24,fastSteel,false,a,b);
  cylinder(B,collar(H-.24),topR,H-.24,H,fastMach,false,a,b);
  const rows=Math.ceil((H-baseTop)/pitch*16),N=18;
  for(let i=0;i<rows;i++)for(let j=0;j<N;j++){
   const y=baseTop+(H-baseTop)*i/rows,Y=baseTop+(H-baseTop)*(i+1)/rows,u=a+(b-a)*j/N,v=a+(b-a)*(j+1)/N;
   const p=pos(bore(y,u),u,y),q=pos(bore(y,v),v,y),P=pos(bore(Y,u),u,Y),Q=pos(bore(Y,v),v,Y);
   let n=unit(cross(sub(q,p),sub(P,p)));if(dot(n,rad((u+v)/2))>0)n=n.map(x=>-x);quad(B,p,q,Q,P,fastMach,n);
  }
  for(const [u,sign] of [[a,-1],[b,1]])for(let i=0;i<rows;i++){
   const y=baseTop+(H-baseTop)*i/rows,Y=baseTop+(H-baseTop)*(i+1)/rows,n=[-sign*Math.sin(u),0,sign*Math.cos(u)];
   quad(B,pos(bore(y,u),u,y),pos(collar(y),u,y),pos(collar(Y),u,Y),pos(bore(Y,u),u,Y),fastMach,n);
  }
  for(let j=0;j<N;j++){
   const u=a+(b-a)*j/N,v=a+(b-a)*(j+1)/N;
   quad(B,pos(bore(H,u),u,H),pos(topR,u,H),pos(topR,v,H),pos(bore(H,v),v,H),fastMach,[0,1,0]);
  }
  // Floor of each locking slot, attached to the solid threaded base.
  const c=mid-slot/2,d=mid+slot/2;
  for(let j=0;j<8;j++){
   const u=c+(d-c)*j/8,v=c+(d-c)*(j+1)/8;
   quad(B,pos(bore(baseTop,u),u,baseTop),pos(neck,u,baseTop),pos(neck,v,baseTop),pos(bore(baseTop,v),v,baseTop),fastMach,[0,1,0]);
  }
 }
 return B;
}
function fastHexScrew(){
 const B=[],r=(5/16)*fastIn/2,pitch=fastIn/18,root=r-.61*pitch,L=.5*fastIn,
  R=.5*fastIn/Math.sqrt(3),h=.211*fastIn,edge=.25;
 fastMaleThread(B,0,L,root,r,pitch,0,fastBlack);
 const outer=(y,a)=>Math.min(polyR(a,R,6),R-.64+Math.min(1,(y+h)/(.55))* .64,R-.28+Math.min(1,-y/edge)*.28);
 ringSurface(B,-h,-h+.55,outer,fastBlackCut,14,144);
 ringSurface(B,-h+.55,-edge,outer,fastBlack,1,144);
 ringSurface(B,-edge,0,outer,fastBlack,5,144);
 radialFace(B,-h,()=>0,a=>outer(-h,a),fastBlackCut,144,false);
 radialFace(B,0,()=>root,a=>outer(0,a),fastBlackCut,144,true);
 return B;
}
// Pulley #9/10/11: cross-hole is x, y=96, z=0. Washers sit on each
// side of 22-unit hub; under-head length 1.5" spans both washers + nut.
const pulleyFixY=96,pulleyWashT=fastIn/16,pulleyHeadSeat=-pulleyHubRo-pulleyWashT,
 pulleyNutSeat=pulleyHubRo+pulleyWashT,pulleyFastAxis=p=>[pulleyHeadSeat+p[1],pulleyFixY+p[0],-p[2]],
 pulleyFastNormal=n=>[n[1],n[0],-n[2]];
const pulleyBoltData=fastSocketScrew();
let pulleyBolt=fastMap(pulleyBoltData.mesh,pulleyFastAxis,pulleyFastNormal);
let pulleyNut=fastMap(fastFlexNut(pulleyBoltData.root,pulleyBoltData.major,pulleyBoltData.pitch,
 pulleyHeadSeat+pulleyBoltData.origin-pulleyNutSeat),
 p=>[pulleyNutSeat+p[1],pulleyFixY+p[0],-p[2]],pulleyFastNormal);
const pulleyWashers=[-pulleyHubRo-pulleyWashT,pulleyHubRo].map(x=>fastMap(fastRoundWash(7/32,.5,1/16),
 p=>[x+p[1],pulleyFixY+p[0],-p[2]],pulleyFastNormal));
// #12/#13: two identical 5/16-18 × 1/2 hex cap screws and two flat
// 11/32 × 11/16 × 1/16 washers against the near inner bearing races.
const castFastFace=castCamNear-3.95,castFastSeat=castFastFace-fastIn/16;
const castShaftBolts=[castCam,castArm].map(([x,z])=>fastMap(fastHexScrew(),
 p=>[-x+p[0],castFastSeat+p[1],z+p[2]],n=>n));
const castShaftWashers=[castCam,castArm].map(([x,z])=>fastMap(fastRoundWash(11/32,11/16,1/16),
 p=>[-x+p[0],castFastSeat+p[1],z+p[2]],n=>n));

// Figure 6-9 / 6-10 detached hardware. All 1/4-20 bolts share a
// true helical thread profile and the same physical inch-to-model scale.
const runThreadMajor=fastIn/8,runThreadPitch=fastIn/20,
 runThreadRoot=runThreadMajor-.61*runThreadPitch;
function runScrew(length,threadLen,button=false){
 const B=[],L=length*fastIn,th=L-threadLen*fastIn,root=runThreadRoot,r=runThreadMajor;
 if(th>0){cylinder(B,r,r,0,Math.max(.01,th-.20),fastBlack);cylinder(B,r,root,Math.max(.01,th-.20),th,fastBlackCut)}
 fastMaleThread(B,th,L,root,r,runThreadPitch,th,fastBlackCut);
 if(button){
  // ASME low-profile round button head: .437 inch max diameter, .132
  // height, 5/32 internal hex. Rounded shoulder, real recessed socket.
  const R=.437*fastIn/2,H=.132*fastIn,KR=5/32*fastIn/Math.sqrt(3),key=a=>polyR(a,KR,6);
  const out=y=>{const f=Math.min(1,Math.max(0,(y+H)/H));return R*(.59+.41*Math.sin(f*PI/2))-.08*(f**14)};
  ringSurface(B,-H,0,(y)=>out(y),fastBlack,24,144);
  radialFace(B,-H,a=>key(a)+.11,()=>out(-H),fastBlackCut,144,false);
  ringSurface(B,-H,-H+.16,(y,a)=>key(a)+.11*(1-(y+H)/.16),fastBlackCut,1,144,true);
  ringSurface(B,-H+.16,-H+H*.67,(_,a)=>key(a),fastBlackCut,1,144,true);
  radialFace(B,-H+H*.67,()=>0,key,fastBlackCut,144,false);
  annulus(B,out(0),r,0,fastBlackCut,true);
 } else {
  // Standard 7/16-inch hex across flats, .163 inch head height.
  const R=(7/16)*fastIn/Math.sqrt(3),h=.163*fastIn,edge=.20,
   outer=(y,a)=>Math.min(polyR(a,R,6),R-.58+Math.min(1,(y+h)/.52)*.58,R-.22+Math.min(1,-y/edge)*.22);
  ringSurface(B,-h,-h+.52,outer,fastBlackCut,14,144);
  ringSurface(B,-h+.52,-edge,outer,fastBlack,1,144);
  ringSurface(B,-edge,0,outer,fastBlack,5,144);
  radialFace(B,-h,()=>0,a=>outer(-h,a),fastBlackCut,144,false);
  radialFace(B,0,()=>th>0?r:root,a=>outer(0,a),fastBlackCut,144,true);
 }
 return {geo:B,L,origin:th};
}
// 843149002BG zinc plated Keps: captive external tooth lock washer with
// alternating raised/twisted teeth; this washer is part of the nut mesh.
function runKeps(origin){
 const h=.203*fastIn,t=.040*fastIn,AF=7/16*fastIn,
  B=hexNutMesh({bottom:t,height:h-t,acrossFlats:AF,pitch:runThreadPitch,
    minorRadius:runThreadRoot+.075,majorRadius:runThreadMajor+.075,threadOrigin:origin,
    crownDepth:.38,bottomDepth:.19,crownRadius:AF*.48,bottomRadius:AF*.48,
    metal:[.65,.68,.72],boreMetal:[.55,.58,.61]});
 const ri=runThreadMajor+.13,base=AF*.51,ro=.29*fastIn,
  col=[.62,.65,.68],n=12;
 cylinder(B,base,base,.12,t,col);cylinder(B,ri,ri,.12,t,col,true);
 annulus(B,base,ri,.12,col,false);annulus(B,base,ri,t,col,true);
 for(let i=0;i<n;i++){
  const a=(i-.33)*TAU/n,b=(i+.33)*TAU/n;
  const P=[pos(base,a,.12),pos(ro,a+.04,0),pos(ro,b-.04,.24),pos(base,b,.12),
           pos(base,a,t),pos(ro,a+.04,t-.12),pos(ro,b-.04,t+.12),pos(base,b,t)];
  for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])quad(B,...f.map(k=>P[k]),col);
 }
 return B;
}
// 070006116: machined side relief on a round pin, not a notch in its end.
function clampStudMesh(col=fastSteel){
 const B=[],r=runThreadMajor,L=18.542,lo=-6.5,join=3.5,hi=lo+L,
  chord=y=>{const q=(y-(lo+4.8))/4.7;return r-1.12*Math.sqrt(Math.max(0,1-q*q))},
  outer=(y,a)=>Math.min(r,chord(y)/Math.max(.00001,Math.cos(a)));
 const profile=(y,a)=>Math.min(outer(y,a),r-.18+Math.max(0,y-lo)*1.8);
 ringSurface(B,lo,join,profile,col,60,96);
 radialFace(B,lo,()=>0,a=>profile(lo,a),fastMach,96,false);
 fastMaleThread(B,join,hi,runThreadRoot,r,runThreadPitch,join,col);
 annulus(B,runThreadRoot,0,hi,fastMach,true);
 return B;
}
function runStover(origin){
 return hexNutMesh({bottom:0,height:.219*fastIn,acrossFlats:7/16*fastIn,
  pitch:runThreadPitch,minorRadius:runThreadRoot+.075,majorRadius:runThreadMajor+.075,
  threadOrigin:origin,crownDepth:1.02,bottomDepth:.27,metal:[.61,.63,.65],boreMetal:[.55,.57,.59]});
}
function runAxis(b,x,y,z,dir=1){return fastMap(b,p=>[x+dir*p[0],y+dir*p[1],z+p[2]],n=>[dir*n[0],dir*n[1],n[2]])}
// 070006142 push-in rubber bumper: molded short cylindrical head,
// narrow waisted stem and rounded retaining shoulder. Rubber black.
// local y=0 is the seating underside and the barbed stem extends +y.
function runBumper(){
 const B=[],rub=[.18,.185,.19],r=2.36,cap=4.8,H=1.45;
 // OEM narrow retaining stem above the broad, thin molded head.
 const P=[[0,-H],[cap-.42,-H],[cap-.12,-H+.18],[cap,-H+.45],
   [cap,-.24],[cap-.24,0],[r+.20,0],[r,.55],[r,4.9],
   [r+.58,5.25],[r+.63,5.65],[r+.35,6.25],
   [r-.12,8.8],[r-.35,9.3],[r-.62,9.5],[0,9.5]];
 for(let j=0;j<P.length-1;j++){const [R,y]=P[j],[S,Y]=P[j+1];
  if(Math.abs(y-Y)<1e-8)annulus(B,Math.max(R,S),Math.min(R,S),y,rub,j>5);
  else cylinder(B,R,S,y,Y,rub)}
 return B;
}
// Thin sheet helper: exact hole contours and lightly rounded edges.
// Use the existing plate triangulator by capturing its output immediately;
// no vertices are retained in mainCasting.
function runPlate(P,holes,a,b,col=[.24,.245,.25]){
 const at=mainCasting.length;castFace([roundContour(P,1.5),...holes.map(h=>castCircle(...h,48))],a,b,col,.10);
 return mainCasting.splice(at);
}
function runCapsule(x1,z1,x2,z2,w){
 const a=Math.atan2(z2-z1,x2-x1),r=w/2,pts=[];
 for(let i=0;i<=18;i++){const t=a+PI/2+i*PI/18;pts.push([x1+r*Math.cos(t),z1+r*Math.sin(t)])}
 for(let i=0;i<=18;i++){const t=a-PI/2+i*PI/18;pts.push([x2+r*Math.cos(t),z2+r*Math.sin(t)])}
 return pts;
}
// 088001548 drawing shows a thin double-eye spacer, not a tube. The
// two real through holes share the actual rear mount bolt centers.
function runTripSpacer(x1,z1,x2,z2,lo,hi){
 return runPlate(runCapsule(x1,z1,x2,z2,10.8),[[x1,z1,3.0],[x2,z2,3.0]],lo,hi,[.55,.57,.59]);
}
// 070006084, Fig. 6-9 and the enlarged original product photograph.
// L-shaped stamped base: both mounting holes lie along one edge;
// only one half extends downward to form the two adjacent bent tabs.
// The LONG tab is perpendicular to the mounting-hole row, while the
// SHORT tab is parallel to that row and carries the push-in bumper.
// This is not a wide rectangular mounting plate with interchangeable ears.
const runBracketInner=150.1,runBracketOuter=151.6,runStopX=46.4,runStopY=165.5,runStopZ=19.5;
function tripMirror(B){return fastMap(B,p=>[p[0],206-p[1],p[2]],n=>[n[0],-n[1],n[2]])}
const tripArmSpacers=[tripMirror(runTripSpacer(49,34,25,35,148.6,runBracketInner))];
let tripStopBracket=(()=>{
 const col=[.22,.225,.23],B=runPlate([[18.4,35.1],[20.6,40.1],[25,41.2],[50,40.1],
 [54.2,38.6],[55.8,35.0],[55.8,19.9],[35.6,19.9],[35.6,27.9],[32.7,28.3],
 [22.8,28.3],[18.4,31.3]],[[49,34,3.0],[25,35,3.0]],runBracketInner,runBracketOuter,col);
 // The narrow, pronounced long return is bent from the inner edge
 // of the L. Its real round eye faces sideways, for the trip linkage.
 const long=runPlate([[152.0,19.9],[169.8,19.9],[174.5,20.3],[177.9,22.0],
 [178.3,25.2],[176.6,28.0],[173.1,29.0],[152.0,29.0]],
 [[172.3,24.5,2.65]],33.7,35.2,col);
 fastMap(long,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]);
 for(const v of long)B.push(v);
 // A much shorter return on the adjacent lower edge; the bumper
 // installs vertically through its hole, not through the long ear.
 const short=runPlate([[37.7,152.0],[55.8,152.0],[55.8,165.4],[53.8,169.6],
 [49.1,171.6],[44.0,171.6],[39.7,169.7],[37.7,165.5]],
 [[runStopX,runStopY,2.8]],18.0,runStopZ,col);
 fastMap(short,p=>[p[0],p[2],p[1]],n=>[n[0],n[2],n[1]]);
 for(const v of short)B.push(v);
 // Real bent sheet: two 90-degree radius returns with constant
 // 1.5-unit wall, not overlapping sharp blocks at the fold.
 const bendBand=(lo,hi,make)=>{
  const N=20,R=1.9,r=.4;
  const point=(radius,j,s)=>{const a=-PI/2-PI/2*j/N;return make(radius*Math.cos(a),radius*Math.sin(a),s)};
  for(let j=0;j<N;j++){
   const a=point(R,j,lo),b=point(R,j+1,lo),c=point(R,j+1,hi),d=point(R,j,hi);
   quad(B,a,b,c,d,col);
   const A=point(r,j,lo),E=point(r,j+1,lo),C=point(r,j+1,hi),D=point(r,j,hi);
   quad(B,A,D,C,E,col);quad(B,a,A,E,b,col);quad(B,d,c,C,D,col);
  }
 };
 bendBand(19.9,27.9,(a,b,z)=>[35.6+a,152+b,z]);
 bendBand(37.7,55.8,(a,b,x)=>[x,152+b,19.9+a]);
 return tripMirror(B);
})();
let tripBumper=tripMirror(fastMap(runBumper(),
 p=>[runStopX+p[0],runStopY+p[2],runStopZ-p[1]],n=>[n[0],n[2],-n[1]]));
// #4 and #5: button head Ø1/4 fastening both distributor funnels,
// along the front fork eye at x=-40, z=46. Head and washer outward.
const runWasherT=fastIn/16,runFunnelSeats=[{x:-40,z:46,out:54.4,inside:72,d:1},
 {x:-40,z:46,out:151.6,inside:134,d:-1}];
const funnelBolts=[],funnelWashers=[],funnelNuts=[];
for(const {x,z,out,inside,d} of runFunnelSeats){
 const seat=out-d*runWasherT,S=runScrew(1.25,1.25,true);
 funnelBolts.push(runAxis(S.geo,x,seat,z,d));
 funnelWashers.push(runAxis(fastRoundWash(9/32,5/8,1/16),x,seat,z,d));
 funnelNuts.push(runAxis(runKeps(S.origin-d*(inside-seat)),x,inside,z,d));
}
// #11, #9: two original bracket bolts through the rear mounting pair.
// Spacer is between bracket and its support, not a floating extra washer.
const tripBracketBolts=[],tripBumperNuts=[];
for(const [x,z] of [[49,34],[25,35]]){
 // Figure 6-9 shows the two hex screws inserted from INSIDE the fork;
 // their threaded ends and the Stover nuts are outside the bracket.
 // The flat washers #5 belong to the two button screws #4.
 const seat=136.2,outside=runBracketOuter,d=1,S=runScrew(1.25,.875);
 tripBracketBolts.push(tripMirror(runAxis(S.geo,x,seat,z,d)));
 tripBumperNuts.push(tripMirror(runAxis(runStover(S.origin-d*(outside-seat)),x,outside,z,d)));
}
// Figure 6-10 central cross-fastener: upper guide flanges are the outer
// planes; washers sit INSIDE the guides adjacent to the outer spacers.
const runCrossX=-315,runCrossZ=34+(49-runCrossX)*(12/89)+7.4,
 runCrossHead=151.6,runCrossNutFace=54.4,runCrossD=-1,runCrossScrew=runScrew(5.5,1.0);
const runnerBolts=[runAxis(runCrossScrew.geo,runCrossX,runCrossHead,runCrossZ,runCrossD)];
const runnerNuts=[runAxis(runStover(runCrossScrew.origin-runCrossD*(runCrossNutFace-runCrossHead)),
 runCrossX,runCrossNutFace,runCrossZ,runCrossD)];
const runnerWashers=[runAxis(fastRoundWash(.26,.875,1/16,[.61,.62,.60]),runCrossX,57.4,runCrossZ,1),
 runAxis(fastRoundWash(.26,.875,1/16,[.61,.62,.60]),runCrossX,148.6,runCrossZ,-1)];

// 070-006-120 Carriage Support Tube, black steel, open-ended, four
// transverse holes, unevenly spaced as on the exact manufacturer photo.
// 19.5-inch nominal length, .375-inch roll pins (figure 6-11).
let carriageTube=[],carriageEnd=carriageStart+carriageLength,
 carriageTubeHoles=[...carriageRootHoles,carriageEnd-30.0,carriageEnd-7.6],
 carriageMetal=[.205,.22,.234],carriageCut=[.39,.405,.42];
carriageDrilled(carriageTube,carriageR,carriageBore,carriageStart,carriageEnd,carriageTubeHoles,carriageHoleR,carriageMetal,carriageCut);
// 913-464-280, 3/8 x 1-3/4: four hollow spring pins, precisely
// registered to the two receiver holes and two carriage support holes.
const carriagePinLength=1.75*25.4*gearScale,carriagePinR=.375*25.4*gearScale/2,
 carriagePins=carriageTubeHoles.map(h=>{
  const b=slottedPinMesh(carriagePinLength,carriagePinR,1.02,.38,[.52,.54,.56],[.44,.46,.48]),out=[];
  for(let i=0;i<b.length;i+=9){
   const P=carriageMap([b[i+1],h+b[i],b[i+2]]),N=carriageNormal([b[i+4],b[i+3],b[i+5]]);
   out.push(-P[0],P[1],P[2],-N[0],N[1],N[2],b[i+6],b[i+7],b[i+8]);
  }
  return out;
 });

// Same handedness and shared axis as the assembled casting.
for(let i=0;i<carriageTube.length;i+=9){carriageTube[i]=-carriageTube[i];carriageTube[i+3]=-carriageTube[i+3]}

// 6-9 and 6-10: EDGE funnels and rear belt runner, actual handed
// support guide rails. OEM 511BX/512BX, 103/104, 042, 578, 139.
// World coordinates follow the reflected rear casting. Rails begin
// on the single forward Y ear, NOT above the rear two bracket bosses.
// The funnels locate INSIDE the guide rails (EDGE upgrade Fig.21).
let funnel10=[],funnel7=[],runnerGuideL=[],runnerGuideR=[],beltRunner=[],
 runnerOuterSpacers=[[],[]],runnerInnerSpacers=[[]],
 runnerGuideY7=150.85,runnerGuideY10=55.15,
 runnerCrossX=-315,runnerHeight=x=>34+(49-x)*(12/89),
 runnerCrossZ=runnerHeight(runnerCrossX)+7.4,
 runnerGuideStart=-33,runnerGuideEnd=-557,
 runnerCrossAxis=[0,1,0],runnerRearHole=[-40,46],
 runnerGeometryInfo={guide7:[150.1,151.6],guide10:[54.4,55.9],funnel7:[148.6,150.1],funnel10:[55.9,57.4],innerWasher7:[147.4,148.6],innerWasher10:[57.4,58.6],
  tray7:[134,135.5],tray10:[70.5,72],outerSpacer7:[135.5,147.4],outerSpacer10:[58.6,70.5],innerSpacer:[72,134],cross:[runnerCrossX,runnerCrossZ]};
// The three mounting ears in 6-9/6-10 line up with the upper
// bores of the fixed 070-006-688 carriage support, not free-floating.
const fixedFrontStations=[
 {s:carriageEnd-19,h:77,side:1,kind:'concentric',eye:true,U:carriageRootY-47.9},
 {s:carriageEnd+86,h:61,side:1,kind:'eccentric',eye:false,U:carriageRootY-47.9},
 {s:carriageEnd+33.5,h:69,side:-1,kind:'steel',eye:false,U:158.1-carriageRootY}
];
const runnerEarStations=fixedFrontStations.map(a=>{
 const S=a.s+Math.max(0,a.h-21)*4.5/31.2,p=carriageMap([a.side*a.U,S,a.h]);
 return {x:-p[0],y:a.side>0?54.4:151.6,z:p[2],isRight:a.side>0};
});
const runnerDark=[.205,.22,.235],funnelDark=[.285,.30,.315],runnerSteel=[.72,.73,.735],runnerCut=[.57,.58,.59];
function runnerWorldContour(p){return [p[0],runnerHeight(p[0])+p[1]]}
// Actual perforated sheet, including round fastener holes and independent
// downturned mounting ears. Thickness and pressed edges remain geometric.
function runnerSheetXZ(buf,P,holes,y0,y1,col,bev=.16){
 const contours=[P,...holes],B=contours.map((p,i)=>insetContour(p,i?-bev:bev));
 planarFace(buf,B,y0,col,false);planarFace(buf,B,y1,col,true);
 for(let h=0;h<contours.length;h++){
  const points=contours[h],sg=Math.sign(area(points))*(h?-1:1),layers=[[B[h],y0],[points,y0+bev],[points,y1-bev],[B[h],y1]];
  for(let k=0;k<3;k++){
   const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length,v=(p,t)=>[p[0],t,p[1]],a=v(A[i],y),b=v(A[j],y),c=v(D[j],Y),d=v(D[i],Y);
    const n=unit(cross(sub(d,a),sub(b,a))).map(t=>t*sg);quad(buf,a,b,c,d,col,n);
   }
  }
 }
}
// Sweep closed thin sheet cross-section along the incline.
// Cross-section coordinates are [worldY, height above runnerHeight].
function runnerSweep(buf,x0,x1,P,col){
 const v=(p,x)=>[x,p[0],runnerHeight(x)+p[1]];
 for(let i=0;i<P.length;i++){
  const j=(i+1)%P.length,p=v(P[i],x0),q=v(P[j],x0),r=v(P[j],x1),t=v(P[i],x1);
  quad(buf,p,q,r,t,col);
 }
 // Flat end caps of the actual thin profile (folded sheet section).
 const b=[];planarFace(b,[P],0,col,true);
 for(const x of [x0,x1])for(let i=0;i<b.length;i+=9){const [y,_,z]=b.slice(i,i+3);buf.push(x,y,runnerHeight(x)+z,x===x0?1:-1,0,0,...b.slice(i+6,i+9))}
}
function makeRunnerGuide(buf,isRight){
 // 104 RH (10 PS) serves BOTH cast arms; 103 LH (7 PS) the
 // single central arm. The lip is outward on each physical side.
 const y0=isRight?54.4:150.1,y1=y0+1.5,side=isRight?-1:1,
  t=runnerGuideStart,e=runnerGuideEnd,c=runnerCrossX,
  ears=runnerEarStations.filter(a=>a.isRight===isRight).sort((a,b)=>b.x-a.x),
  lower=[[t,-4.4],[-49,-4.4],[-92,-4.9],[-165,-7.0],[-245,-9.2],[c+9,-11],[c-10,-10.8],[c-73,3.2]];
 for(const {x,z} of ears){
  const h=z-runnerHeight(x),b=Math.min(-9.5,h-4.85);
  lower.push([x+15,3.2],[x+8,h-1.0],[x+4,b],[x-4,b],[Math.max(x-12,e),3.2]);
 }
 if(lower[lower.length-1][0]>e)lower.push([e,3.2]); const outline=[[t,15.0],[e,15.0],...lower.slice().reverse()];
 const P=roundContour(outline,1.25).map(runnerWorldContour),
  holes=[castCircle(...runnerRearHole,2.50,52),castCircle(runnerCrossX,runnerCrossZ,2.50,52),...ears.map(({x,z})=>castCircle(x,z,2.50,44))];
 runnerSheetXZ(buf,P,holes,y0,y1,runnerDark,.13);
 // One narrow rolled upper return follows the entire stamped guide.
 const outer=side>0?y1:y0,inner=side>0?y0:y1;
 const lip=[[inner,14.25],[inner+side*.12,15.1],[inner+side*.48,15.72],[inner+side*1.03,16.0],[outer+side*2.95,16.0],[outer+side*3.1,15.75],[outer+side*3.1,14.55],[outer+side*.20,14.55],[outer,14.30]];
 runnerSweep(buf,t,e,lip,runnerDark);
}
makeRunnerGuide(runnerGuideL,false);makeRunnerGuide(runnerGuideR,true);
// Rear belt runner is a longitudinal, shallow formed metal trough. The
// running floor is broad and low; thin folded side flanges are perforated
// underneath the belt and support the transverse spacer, not a solid slab.
{
 const t=-34,e=-549,c=runnerCrossX,
  // OEM 042 is a continuous longitudinal channel: both side returns
  // have the two plain pierced bores shown in drawing 6-10.
  // The end hole is NOT decorative: Fig. 6-9 shows it aligned
  // with the common rear support screw at (-40,46). Lower the flange
  // smoothly into the mounting boss, then continue its high lower
  // edge to clear the moving carriage.
  contour=roundContour([[t,14.5],[e,14.5],[e,4.2],[-63,4.2],[-50,-3.8],
   [-44,-4.5],[-38,-3.7],[t,-1.2]],.55).map(runnerWorldContour),
  holes=[castCircle(...runnerRearHole,2.55,48),castCircle(c,runnerCrossZ,2.55,48)];
 for(const y of [70.5,134])runnerSheetXZ(beltRunner,contour,holes,y,y+1.5,runnerSteel,.13);
 // Cross section observed in 042 photo: flanged shallow U with
 // smooth oblique faces rising from a flat central belt support.
 const trayProfile=[[72,14.5],[74.25,14.50],[82.0,12.9],[124.0,12.9],[131.75,14.5],[134,14.5],
  [134,13.00],[131.96,13.00],[124.20,11.40],[81.80,11.40],[74.04,13.00],[72,13.00]];
 runnerSweep(beltRunner,t,e,trayProfile,runnerSteel);
}
// All spacing pieces have real open 1/4" bores on the same transverse
// bolt line (not painted circles). Their physical count is 2+1.
function runnerSpacer(buf,y0,y1,ro){
 const ri=2.42,c=runnerCrossX,z=runnerCrossZ,w=.22,N=72;
 const P=[[ro-w,y0],[ro,y0+w],[ro,y1-w],[ro-w,y1],[ri+w*.4,y1],[ri,y1-w*.4],[ri,y0+w*.4],[ri+w*.4,y0]];
 const v=([r,y],a)=>[c+r*Math.cos(a),y,z+r*Math.sin(a)];
 for(let k=0;k<P.length;k++){const j=(k+1)%P.length,A=P[k],B=P[j],dr=B[0]-A[0],dy=B[1]-A[1],norm=a=>unit([dy*Math.cos(a),-dr,dy*Math.sin(a)]);
  for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;quad(buf,v(A,a),v(A,b),v(B,b),v(B,a),runnerDark,norm(a),norm(b),norm(b),norm(a))}
 }
}
runnerSpacer(runnerOuterSpacers[0],58.6,70.5,4.65);
runnerSpacer(runnerOuterSpacers[1],135.5,147.4,4.65);
runnerSpacer(runnerInnerSpacers[0],72,134,3.55);
// EDGE funnel (OEM 088001511BX and 512BX): broad tapered guide wing,
// narrow folded mounting flange. Broad end round screw hole, slim
// end open locating slot; the 7-pin side is mirrored and slightly lower.
// The wide panel slopes UP and OUT, feeding pins toward the central belt.
function makeEdgeFunnel(buf,is10){
 const side=is10?-1:1,y0=is10?55.9:148.6,y1=y0+1.5,y=(y0+y1)/2,
  t=-33.5,e=runnerCrossX-4.2,sl=runnerCrossX;
 // Actual open-ended rounded notch for the cross bolt: a notch in
 // the punched edge, no disconnected tube or fictitious hole.
 const P0=[[t,15.0],[e,15.0],[e,9.95]];
 for(let j=0;j<=18;j++){const a=PI/2-PI*j/18;P0.push([sl+2.55*Math.cos(a),7.4+2.55*Math.sin(a)])}
 P0.push([e,4.85],[e,-11.0],[sl+12,-11.0],[sl+18,-4.7],[t,-4.7]);
 const outline=roundContour(P0, .45).map(runnerWorldContour);
 runnerSheetXZ(buf,outline,[castCircle(...runnerRearHole,2.55,48)],y0,y1,funnelDark,.13);
 // Thin formed curved junction from vertical bolt flange into the
 // sloped panel, as opposed to simply intersecting two flat plates.
 const bend=[[-.75,14.5],[.75,14.5],[.77,15.3],[1.08,15.92],[1.76,16.28],[2.27,16.58],[1.01,17.42],[.22,16.58],[-.42,15.72],[-.70,15.10]];
 const B=bend.map(([u,z])=>[y+side*u,z]);
 runnerSweep(buf,t,e,B,funnelDark);
 const zBase=17.0,rootY=y+side*1.64,
  k=.66,wide=is10?62:54,narrow=is10?8.5:7,
  norm=unit([-.1348*k,side,-k]),face=(x,h,offset)=>[x,rootY+side*k*h+norm[1]*offset,runnerHeight(x)+zBase+h+norm[2]*offset],
  A=face(t,0,-.76),B0=face(e,0,-.76),C0=face(e+6,narrow,-.76),D0=face(t+2.8,wide,-.76),
  A1=face(t,0,.76),B1=face(e,0,.76),C1=face(e+6,narrow,.76),D1=face(t+2.8,wide,.76);
 quad(buf,A,B0,C0,D0,funnelDark,norm.map(x=>-x));quad(buf,A1,D1,C1,B1,funnelDark,norm);
 for(const [p,q,r,s] of [[A,A1,B1,B0],[B0,B1,C1,C0],[C0,C1,D1,D0],[D0,D1,A1,A]])quad(buf,p,q,r,s,runnerDark);
}
makeEdgeFunnel(funnel10,true);makeEdgeFunnel(funnel7,false);
const rearRunnerParts={runnerleft:[runnerGuideL],runnerright:[runnerGuideR],beltrunner:[beltRunner],runnerouter:runnerOuterSpacers,runnerinner:runnerInnerSpacers};

// 070-006-838 front support assembly. Geometry follows the two views of
// drawings 6-11/6-13, the 070-006-688 casting photo and the side view
// in the distributor training video. The central receiver and two pin
// bores share the previous tube's axis and transverse pin positions.
const frontSupport=[],frontLocal=[],frontBase=carriageEnd-43,frontTip=carriageEnd+99,
 frontCast=[.68,.70,.71],frontEdge=[.59,.61,.63],frontSteel=[.49,.52,.54],frontRace=[.78,.79,.80],frontSeal=[.21,.23,.25];
// Open sleeve of the cast bracket, with real holes matching the tube.
// carriageDrilled already maps the local coordinates into the main frame.
carriageDrilled(frontSupport,14.5,carriageR+.12,frontBase,frontTip,carriageTubeHoles.slice(2),carriageHoleR+.10,frontCast,frontRace);
function frontMapMesh(buf,fn,normal){for(let i=0;i<buf.length;i+=9){const p=fn(buf.slice(i,i+3)),n=normal(buf.slice(i+3,i+6));for(let j=0;j<3;j++){buf[i+j]=p[j];buf[i+3+j]=n[j]}}}
function frontPlate(contours,lo,hi,map,normal,col=frontCast,bev=.65,seam=null){
 const isSeam=p=>seam!==null&&Math.abs(p[1]-seam)<1e-8;
 const B=contours.map((p,i)=>insetContour(p,i?-bev:bev).map((q,k)=>i===0&&isSeam(p[k])?p[k]:q)),b=[];
 planarFace(b,B,lo,col,false);planarFace(b,B,hi,col,true);
 for(let h=0;h<contours.length;h++){
  const P=contours[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[B[h],lo],[P,lo+bev],[P,hi-bev],[B[h],hi]];
  for(let k=0;k<3;k++){const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<P.length;i++){const j=(i+1)%P.length,v=(p,t)=>[p[0],t,p[1]],a=v(A[i],y),c=v(A[j],y),d=v(D[j],Y),e=v(D[i],Y),n=unit(cross(sub(e,a),sub(c,a))).map(t=>t*sign);if(h===0&&isSeam(P[i])&&isSeam(P[j]))continue;quad(b,a,c,d,e,col,n)}
  }
 }
 frontMapMesh(b,map,normal);for(const v of b)frontLocal.push(v);
}
function frontCylinder(b,r,R,y,Y,col,inner=false){const sg=inner?-1:1,slope=(r-R)/(Y-y||1);for(let j=0;j<64;j++){const a=j*TAU/64,c=(j+1)*TAU/64,n=unit([Math.cos(a)*sg,slope*sg,Math.sin(a)*sg]),N=unit([Math.cos(c)*sg,slope*sg,Math.sin(c)*sg]);quad(b,pos(r,a,y),pos(r,c,y),pos(R,c,Y),pos(R,a,Y),col,n,N,N,n)}}
function frontAnnulus(b,ro,ri,y,col,top){for(let j=0;j<64;j++){const a=j*TAU/64,c=(j+1)*TAU/64;quad(b,pos(ri,a,y),pos(ro,a,y),pos(ro,c,y),pos(ri,c,y),col,[0,top?1:-1,0])}}
function frontRing(s,v,u0,u1,ro,ri,col=frontSteel,bevel=.35){
 const b=[];const w=Math.min(bevel,(u1-u0)/3,(ro-ri)/3);
 for(const [a,c,d,e] of [[ro-w,ro,u0,u0+w],[ro,ro,u0+w,u1-w],[ro,ro-w,u1-w,u1]])frontCylinder(b,a,c,d,e,col);
 if(ri)frontCylinder(b,ri,ri,u0,u1,col,true);
 frontAnnulus(b,ro-w,ri,u0,col,false);frontAnnulus(b,ro-w,ri,u1,col,true);
 frontMapMesh(b,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);frontLocal.push(...b)
}
// 070-006-688 is deliberately asymmetric: precisely TWO upright
// channels on one side and ONE on the opposite side (OEM photo,
// exploded drawing 6-13 and training video 3:20–4:05). The sliding
// carriage guide path is shallower than the inclined support tube.
const frontNylon=[.88,.86,.76],frontDark=[.20,.22,.23],frontAxisOffset=17;
function frontHex(s,v,u0,u1,r,col=frontSteel){
 const b=[];for(let j=0;j<6;j++){const a=j*TAU/6,c=(j+1)*TAU/6,p=pos(r,a,u0),q=pos(r,c,u0),P=pos(r,a,u1),Q=pos(r,c,u1);quad(b,p,q,Q,P,col);tri(b,[0,u0,0],q,p,col,[0,-1,0]);tri(b,[0,u1,0],P,Q,col,[0,1,0])}
 frontMapMesh(b,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);frontLocal.push(...b)
}
// Figure 2-11/2-12 and video 3:25 show four grooved guide rollers:
 // rear lower concentric, the other three eccentric, plus the single
 // steel threaded bearing on the opposite middle arm. The hex screws
 // enter from the OUTSIDE of the casting into the threaded hubs.
const frontGuideRollers=[];
 // Individual part meshes are captured at their actual mounting locations.
 // The numbered front support assembly remains available as one object.
 const frontPieces={frontcast:[],frontconcentric:[],fronteccentric:[],frontbearing:[],frontbolt:[],guidebolt:[],guidenut:[],frontcup:[],postsleeve:[],lowerTube:[],lowerSpacer:[],lowerBolt:[],lowerNut:[]};
 const frontPieceIds=['frontcast','frontconcentric','fronteccentric','frontbearing','frontbolt','guidebolt','guidenut','frontcup','postsleeve'];
 function takeFrontPiece(id,at){const b=frontLocal.splice(at);if(b.length)frontPieces[id].push(b)}

function frontScrew(s,v,side,face,depth=16.0,guide=false,extendedLand=false){
 const at=frontLocal.length,outer=face+side*(guide||extendedLand?8.0:6.5),r=2.31,root=1.93,
  pitch=25.4*gearScale/20,L=25.4*gearScale*(guide?.75:1),th0=guide?0:6.0,b=[];
 if(guide){
  const G=runScrew(.75,.75).geo;
  frontMapMesh(G,p=>[outer-side*p[1],s+p[0],v+p[2]],n=>[-side*n[1],n[0],n[2]]);
  frontPieces.guidebolt.push(G);return;
 }
 // 809-849-165 is the real 1/4-20 × 1 inch hex-head screw.
 // Keep the actual thread rather than a smooth cylinder when opened.
 if(th0>0)frontCylinder(b,r,r,0,th0,frontSteel);frontCylinder(b,root,root,th0,L-.35,frontSteel);
 frontCylinder(b,root,1.68,L-.35,L,frontSteel);frontAnnulus(b,1.68,0,L,frontSteel,true);
 const N=Math.ceil((L-th0-.35)/pitch*28);
 const P=(t,j)=>{const y=th0+(L-th0-.35)*t,a=(y-th0)*TAU/pitch,rad=j===1?root+(r-root)*Math.min(1,(L-y)/.55,(y-th0+.25)/.55):root;return pos(rad,a,y+(j-1)*pitch*.32)};
 for(let i=0;i<N;i++)for(let j=0;j<2;j++)quad(b,P(i/N,j),P((i+1)/N,j),P((i+1)/N,j+1),P(i/N,j+1),frontSteel);
 frontMapMesh(b,p=>[outer-side*p[1],s+p[0],v+p[2]],n=>[-side*n[1],n[0],n[2]]);
 for(const x of b)frontLocal.push(x);
 const end=outer+side*2.8;frontHex(s,v,Math.min(outer,end),Math.max(outer,end),4.1,[.48,.50,.51]);
 takeFrontPiece(guide?'guidebolt':'frontbolt',at);
}
// Split locations [outer running body, inner threaded hub] in each complete
// roller mesh. The bearings are sealed assemblies, not additional catalogue parts.
// The actual fixed hub is distinct from the rotating tyre/race.
const frontRollerBreaks={frontconcentric:[],fronteccentric:[],frontbearing:[]};
function frontRoller(s,v,side,u,kind,guide=false){
 const at=frontLocal.length,nylon=kind!=='steel',ecc=kind==='eccentric',rad=nylon?12.5:10.4,w=nylon?9.2:6.4,
  gap=1.55,lo=side>0?u-gap-w:u+gap,hi=side>0?u-gap:u+gap+w,m=(lo+hi)/2,
  b=[],blue=[.035,.32,.92],steel=[.64,.65,.66],race=[.73,.74,.75],rubber=[.09,.095,.10];
 // User's supplied BLUE polymer tires correspond to the white OEM
 // 070006117/118 alternatives; both have a broad running channel,
 // gently rounded lips, and exposed steel outer race around the seal.
 // Measure the eccentric bore against the OUTER circle, not against
 // the wrench flats. The bolt axis stays exactly on the casting hole.
 const rollerV=v,rollerS=s+(ecc?1.18:0),offset=rollerS-s;
 const raceR=nylon?7.9:7.15,hubR=nylon?4.80:4.66,
  col=nylon?blue:steel;
 const prof=nylon?Array.from({length:41},(_,j)=>{
  const t=j/40,edge=Math.min(t,1-t),lip=Math.min(1,edge/.057),
   rounded=.32*(1-Math.sqrt(Math.max(0,1-(1-lip)*(1-lip)))),
   groove=.96*Math.pow(Math.max(0,1-Math.pow((t-.5)/.46,2)),1.45);
  return [rad-rounded-groove,lo+w*t];
 }):[[rad-.36,lo],[rad-.12,lo+.12],[rad,lo+.40],[rad,hi-.40],[rad-.12,hi-.12],[rad-.36,hi]];
 // Continuously interpolated side normals keep the molded groove smooth.
 const NN=(j,a)=>{const A=prof[Math.max(0,j-1)],B=prof[Math.min(prof.length-1,j+1)],k=(A[0]-B[0])/(B[1]-A[1]);return unit([Math.cos(a),k,Math.sin(a)])};
 for(let j=0;j<prof.length-1;j++)for(let i=0;i<72;i++){
  const [r,y]=prof[j],[R,Y]=prof[j+1],a=i*TAU/72,d=(i+1)*TAU/72;
  quad(b,pos(r,a,y),pos(r,d,y),pos(R,d,Y),pos(R,a,Y),col,NN(j,a),NN(j,d),NN(j+1,d),NN(j+1,a));
 }
 for(const y of [lo,hi])frontAnnulus(b,prof[0][0],raceR,y,col,y===hi);
 // Open inner wall behind the machined ring; there is no solid occluding disc.
 frontCylinder(b,raceR,raceR,lo,hi,col,true);
 frontMapMesh(b,p=>[p[1],rollerS+p[0],rollerV+p[2]],n=>[n[1],n[0],n[2]]);for(const x of b)frontLocal.push(x);
 // Separate polished outer-race flange. Both front and rear seal faces are
 // recessed below the tyre and expose a narrow bright steel perimeter.
 frontRing(rollerS,rollerV,lo+.06,hi-.06,raceR,raceR-.48,race,.09);
 const sealOut=raceR-.48,sealIn=hubR+.10;
 for(const [a,h] of [[lo+.26,lo+.54],[hi-.54,hi-.26]])
  frontRing(rollerS,rollerV,a,h,sealOut,sealIn,rubber,.065);
 // The thin black inner lip follows the round inner race, not the bolt hole.
 frontRing(rollerS,rollerV,lo+.36,hi-.36,sealIn,hubR-.12,[.20,.21,.22],.075);
 const breakAt=frontLocal.length-at;
 // Internal threaded inner race, 1/4-20 UNC (same thread as 809-849-165).
 // A true open helical profile is sampled on the inside of the bore, not
 // painted rings or a solid screw head. The eccentric bore is centered on
 // the mounting bolt while the hardened outer hub is on the roller axis.
 const end=side>0?lo:hi,heel=side>0?hi:lo,
  near=Math.min(end-side*1.38,u),far=Math.max(end-side*1.38,u),pitch=25.4*gearScale/20,
  root=2.31,crest=1.94,mouth=2.50,N=64,hub=[];
 // For the double-D head, sample its clipped circle along rays from the
 // threaded hole. In the concentric model the same function stays circular.
 function boundary(a,r,flat){
  const cs=Math.cos(a),sn=Math.sin(a);
  let R=offset*cs+Math.sqrt(Math.max(0,r*r-offset*offset*sn*sn));
  if(flat>0&&Math.abs(sn)>1e-6)R=Math.min(R,flat/Math.abs(sn));
  return R;
 }
 const flat=nylon?3.73:0,headStart=end-side*1.38,
  H=Math.abs(far-near),ch=.22;
 const mpoint=(a,y,r,fl)=>pos(boundary(a,r,fl),a,y);
 const levels=Array.from(new Set([near,near+ch,far-ch,far,heel,u-side*.18,u-side*gap*.91,headStart+side*.10,end+side*.45].filter(q=>q>=near&&q<=far))).sort((a,b)=>a-b);
 // Only the exposed head has wrench flats. Below the seal the inner race
 // is circular, as required for the rotating outer race.
 const step=(y)=>({r:(Math.abs(y-u)<gap+.06?4.53:hubR)-((y===near||y===far)?ch:0),
  flat:nylon&&side*(y-end)<.43?flat-(y===headStart?.14:0):0});
 for(let k=0;k<levels.length-1;k++){
  const y=levels[k],Y=levels[k+1],A=step(y),B=step(Y);
  for(let j=0;j<N;j++){const a=j*TAU/N,d=(j+1)*TAU/N;
   const p=mpoint(a,y,A.r,A.flat),q=mpoint(d,y,A.r,A.flat),r=mpoint(d,Y,B.r,B.flat),t=mpoint(a,Y,B.r,B.flat);
   // Facet normals maintain the actual two planar wrench faces.
   let ns=unit(cross(sub(q,p),sub(t,p)));if(ns[0]*Math.cos(a)+ns[2]*Math.sin(a)<0)ns=ns.map(x=>-x);
   const smooth=(P,L)=>{const x=P[0]-offset,z=P[2];if(L.flat&&Math.abs(Math.abs(z)-L.flat)<.035)return [0,0,Math.sign(z)];return unit([x,0,z])};
   quad(hub,p,q,r,t,race,smooth(p,A),smooth(q,A),smooth(r,B),smooth(t,B));
  }
 }
 // At each end, genuine annular steel face with chamfered open hole.
 for(const [y,top] of [[near,false],[far,true]]){const A=step(y);for(let j=0;j<N;j++){
  const a=j*TAU/N,d=(j+1)*TAU/N;quad(hub,pos(mouth,a,y),mpoint(a,y,A.r,A.flat),mpoint(d,y,A.r,A.flat),pos(mouth,d,y),race,[0,top?1:-1,0]);
 }}
 const lead=.34,innerN=Math.ceil(H/pitch*7);
 function radius(a,y){
  const q=((y-near)/pitch-a/TAU)%1,t=q<0?q+1:q,
   r=crest+(root-crest)*(1-Math.min(1,Math.abs(t-.5)/.39)),
   dist=Math.min(y-near,far-y),k=Math.min(1,dist/lead);
  return mouth+(r-mouth)*k;
 }
 for(let i=0;i<innerN;i++){
  const y=near+H*i/innerN,Y=near+H*(i+1)/innerN;
  for(let j=0;j<N;j++){const a=j*TAU/N,d=(j+1)*TAU/N;
   const p=pos(radius(a,y),a,y),q=pos(radius(d,y),d,y),r=pos(radius(d,Y),d,Y),t=pos(radius(a,Y),a,Y);
   let n=unit(cross(sub(q,p),sub(t,p)));if(n[0]*Math.cos(a)+n[2]*Math.sin(a)>0)n=n.map(q=>-q);
   quad(hub,p,q,r,t,steel,n);
  }
 }
 frontMapMesh(hub,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);for(const x of hub)frontLocal.push(x);
 const id=kind==='concentric'?'frontconcentric':ecc?'fronteccentric':'frontbearing';
 frontRollerBreaks[id].push({breakAt,axis:[side,0,0],offset,boltS:s,boltV:v,u,kind});
 takeFrontPiece(id,at);
 frontScrew(s,v,side,u,6.5+gap+w-.8,guide,true);
 frontGuideRollers.push({s:rollerS,v:rollerV,u:m,kind,side,boltS:s,boltV:v});
}

const armStations=fixedFrontStations;
for(const {s,h,side,kind,eye,U} of armStations){
 // OEM 070-006-688 has an open, cast channel section: two
 // continuous perimeter flanges on BOTH faces, a recessed web
 // between them, and circular mounting lands around the drilled
 // bores. The flanges sweep into the sleeve instead of ending at a
 // square seam. Preserve the existing bearing axes and pin holes.
 const inner=U-6.5,join=21,baseW=7.7,rib=2.30,
  u0=side>0?inner:-U,u1=side>0?U:-inner,face=side*inner,mid=(u0+u1)/2,webT=2.35,webColor=[.635,.655,.665];
 const outerPath=[[9.6,-8.0],[20,-10],[29,-9],[U-9,-4],[U-3,3],[U,12],[U,join]],
  innerPath=[[9.6,5],[19,1],[27,-1],[U-12,4],[U-8,13],[inner,16],[inner,join]];
 const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const wingOutline=(l,r)=>castRoundSeam(outerPath.map((p,i)=>blend(p,innerPath[i],l)).concat(outerPath.map((p,i)=>blend(p,innerPath[i],r)).reverse()).map(p=>[side*p[0],p[1]]),2.3,join);
 const wing=wingOutline(0,1),webWing=wingOutline((1-webT/6.5)/2,(1+webT/6.5)/2);
 // Side ribs are full depth, web is recessed on both sides.
 frontPlate([webWing],s-baseW+rib-.45,s+baseW-rib+.45,p=>p,n=>n,webColor,.38,join);
 for(const sign of [-1,1]){
  const a=s+sign*(baseW-rib),b=s+sign*baseW;
  frontPlate([wing],Math.min(a,b),Math.max(a,b),p=>p,n=>n,frontCast,.52,join);
 }
 // Continuous rounded cap; the middle web stays recessed under
 // the rim. The inside rim follows the same contour, not a decal.
 // Video side view: upper axle is about 4.5 model units farther
 // toward the front than the lower axle. The initial straight plate
 // was perpendicular to the support tube, which the real casting isn't.
 const topR=7.0,lean=v=>Math.max(0,v-join)*(4.5/31.2);
 function upright(inset){
  const W=baseW-inset,R=topR-inset,f=8.55-inset,m=7.85-inset;
  const p=[[s-W,join],[s-f,join+7],[s-m,h-17],[s-R,h-4],[s-R,h]];
  for(let j=1;j<=28;j++){const a=PI-PI*j/28;p.push([s+R*Math.cos(a),h+R*Math.sin(a)])}
  p.push([s+R,h-4],[s+m,h-17],[s+f,join+7],[s+W,join]);return p.map(q=>[q[0]+lean(q[1]),q[1]]);
 }
 const outer=upright(0),recess=upright(rib);
 const rim=castRoundSeam(outer.concat(recess.slice().reverse()),.72,join);
 const web=castRoundSeam(upright(rib-.45),.6,join);
 const lower=h-31.2+(kind==='steel'?1.65:0),upperS=s+lean(h),lowerS=s+lean(lower),holes=[castCircle(upperS,h,2.55,48),castCircle(lowerS,lower,2.55,40)];
 const mapP=p=>[p[1],p[0],p[2]],mapN=n=>[n[1],n[0],n[2]];
 frontPlate([rim],u0,u1,mapP,mapN,frontCast,.36,join);
 frontPlate([web,...holes],mid-webT/2,mid+webT/2,mapP,mapN,webColor,.20,join);
 // Machined bearing seats are part of the casting. The shoulders
 // join the recessed web to the mounting planes; holes stay open.
 // The sheet mounting ear sits INSIDE the upper casting face.
 // Match both running grooves axially: the lower machined circular
 // mounting land projects inward by the 1.5 sheet thickness.
 const mountFace=face-side*1.5;
 frontRing(upperS,h,u0,u1,4.55,2.55,frontCast,.38);
 frontRing(lowerS,lower,Math.min(u0,mountFace),Math.max(u1,mountFace),4.55,2.55,frontCast,.38);
 frontRoller(lowerS,lower,side,mountFace,kind);
 if(kind!=='steel')frontRoller(upperS,h,side,mountFace,'eccentric',true);
 else {
  frontScrew(upperS,h,side,mountFace,8.2,true);
  const N=runStover(-8.0);
  frontMapMesh(N,p=>[mountFace-side*p[1],upperS+p[0],h+p[2]],n=>[-side*n[1],n[0],n[2]]);
  frontPieces.guidenut.push(N);
 }
 if(eye){
  // 701-710-098 sits in the small offset, cast-on ear seen on the
  // owner's marked OEM photograph. It is not a long cylinder
  // balanced on top of the arm: a triangular root blends into the
  // rounded channel and a compact through-hole boss forms the end.
  const centerU=side*(U+4.55),centerV=h+9.0,R=5.7,ri=4.18,eyeHalf=3.45,outline=[];
  for(let j=0;j<=36;j++){const a=-PI/2+.12+(PI+.25-(-PI/2+.12))*j/36;outline.push([centerU+side*R*Math.cos(a),centerV+R*Math.sin(a)])}
  outline.push([side*(U-3.5),h+3.3],[side*(U-4.9),h-.8],[side*(U-.6),h-.5],[side*(U+4.3),h+3.3]);
  const ear=roundContour(outline,.43);
  frontPlate([ear,castCircle(centerU,centerV,ri,64)],upperS-eyeHalf,upperS+eyeHalf,p=>p,n=>n,frontCast,.42);
  // Short flanged white-lined spyralign bearing inserted from one end.
  const cup=[],bore=.313*25.4*gearScale/2,L=upperS-eyeHalf,H=L+5.5;
  frontCylinder(cup,4.12,4.12,L,H,frontDark);
  frontCylinder(cup,bore,bore,L-.75,H,[.83,.83,.80],true);
  frontAnnulus(cup,4.12,bore,H,frontDark,true);
  frontCylinder(cup,4.8,4.8,L-.75,L,frontDark);
  frontAnnulus(cup,4.8,bore,L-.75,frontDark,false);
  frontAnnulus(cup,4.8,4.12,L,frontDark,true);
  for(let j=0;j<40;j++){const a=j*TAU/40,B=a+.28*TAU/40;quad(cup,pos(4.82,a,L-.65),pos(4.82,B,L-.65),pos(4.82,B,L-.1),pos(4.82,a,L-.1),frontEdge)}
  frontMapMesh(cup,p=>[centerU+p[0],p[1],centerV+p[2]],n=>n);frontPieces.frontcup.push(cup);
 }
}
// 070-006-160 Belt Tightener Assembly, exploded drawing 6-13.
// Each of the seven catalogue numbers owns its own geometry. Two links
// 070-006-109 are used, mirrored on the ends of the same axis.
// The OEM 070-006-011 uses 000-024-679 bearings (.625 x 1.375 in).
const pS=carriageEnd-43,pV=-24,tS=pS-24,tV=pV+Math.sqrt(14*14+57*57-24*24),uc=frontAxisOffset,
 tightRollHalf=3*25.4*gearScale/2,tightRollR=1.75*25.4*gearScale/2,
 tightTubeR=.625*25.4*gearScale/2,tightSpacerR=3.55,tightBoltR=.25*25.4*gearScale/2,
 tightTubeHalf=29.65,tightSpacerHalf=31.8,tightPitch=25.4*gearScale/20,
 tightBoltStart=uc-31.8,tightBoltEnd=tightBoltStart+3.75*25.4*gearScale;
const tightParts={tighttube:[],tightspacer:[],tightbolt:[],tightnut:[],tightroller:[],tightbracket:[],tightlink:[],tightlink2:[]};
const frontSaved=frontLocal.length;
function takeTight(id,fn){const at=frontLocal.length;fn();tightParts[id]=frontLocal.splice(at);}
// Tube assembly 070-006-105: dark steel outer tube, pressed bronze
// bushings at both ends, open through-bore for the separate spacer.
takeTight('tighttube',()=>{
 frontRing(tS,tV,uc-tightTubeHalf,uc+tightTubeHalf,tightTubeR,tightTubeR-1.15,[.17,.19,.21],.23);
 for(const side of [-1,1]){
  const a=uc+side*tightTubeHalf;
  frontRing(tS,tV,side<0?a:a-5,side<0?a+5:a,tightTubeR-1.15,tightSpacerR+.04,[.57,.37,.18],.16)
 }
});
// 070-006-108: straight open steel spacer, not a solid shaft.
takeTight('tightspacer',()=>frontRing(tS,tV,uc-tightSpacerHalf,uc+tightSpacerHalf,tightSpacerR,tightBoltR+.08,[.19,.21,.23],.16));
// 070-006-011: Nylon tread and two inset 5/8 x 1-3/8 bearings.
takeTight('tightroller',()=>{
 const y0=uc-tightRollHalf,y1=uc+tightRollHalf,or=1.375*25.4*gearScale/2,ir=tightTubeR+.05;
 frontRing(tS,tV,y0,y1,tightRollR,or,[.89,.87,.78],.95);
 for(const side of [-1,1]){
  const end=uc+side*tightRollHalf,a=side<0?end:end-6.1,b=side<0?end+6.1:end;
  frontRing(tS,tV,a,b,or,or-1.35,frontRace,.22);
  frontRing(tS,tV,a+.35,b-.35,or-1.35,ir+1.65,frontSeal,.12);
  frontRing(tS,tV,a-.1,b+.1,ir+1.65,ir,frontRace,.22)
 }
});
// 809-849-605: 1/4-20 x 3-3/4-inch hex-head screw. Real helical
// external thread on the tip, with a chamfered lead-in.
function tightAxial(buf,s=tS,v=tV){frontMapMesh(buf,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);for(const value of buf)frontLocal.push(value)}
const tbMetal=[.59,.61,.63],tbRoot=tightBoltR-.42;
takeTight('tightbolt',()=>{
 const b=[],th0=tightBoltEnd-17.5;
 frontCylinder(b,tightBoltR,tightBoltR,tightBoltStart,th0,tbMetal);
 frontCylinder(b,tbRoot,tbRoot,th0,tightBoltEnd-.5,tbMetal);frontCylinder(b,tbRoot,1.65,tightBoltEnd-.5,tightBoltEnd,tbMetal);
 frontAnnulus(b,1.65,0,tightBoltEnd,tbMetal,true);
 const N=Math.ceil((tightBoltEnd-th0-.35)/tightPitch*45);
 for(let i=0;i<N;i++){const t=i/N,T=(i+1)/N,ang0=t*(tightBoltEnd-th0-.35)/tightPitch*TAU,ang1=T*(tightBoltEnd-th0-.35)/tightPitch*TAU,
  y0=th0+t*(tightBoltEnd-th0-.35),y1=th0+T*(tightBoltEnd-th0-.35),
  p=(y,a,k)=>pos(k===1?tightBoltR:tbRoot,a,y+(k-1)*tightPitch*.32);
  for(let k=0;k<2;k++)quad(b,p(y0,ang0,k),p(y1,ang1,k),p(y1,ang1,k+1),p(y0,ang0,k+1),tbMetal)}
 tightAxial(b);frontHex(tS,tV,tightBoltStart-3.25,tightBoltStart,4.7,tbMetal)
});
// 844-049-002: all-metal prevailing torque nut, six flats with
// chamfered crown and continuous threaded passage (1/4-20).
const stoverSpec={ // 1/4-20; AF 7/16", nominal height .219" (standard .212–.226").
 height:.219*25.4*gearScale,acrossFlats:7/16*25.4*gearScale,
 pitch:tightPitch,minorRadius:tbRoot+.10,majorRadius:tightBoltR+.10,
 threadOrigin:tightBoltEnd-17.5,crownDepth:1.02,bottomDepth:.27,
 metal:[.61,.63,.65],boreMetal:[.55,.57,.59]};
const tnStart=uc+31.8;
takeTight('tightnut',()=>tightAxial(hexNutMesh({...stoverSpec,bottom:tnStart})));
// A stamped link is a folded sheet, not a flat extruded silhouette.
// The OEM drawing 070-006-160 shows the three changes of plane on
// each arm. Photo 070-006-109 also shows the raised circular eye
// and two distinct crease lines along the web. Retain both bore centers
// and reproduce the stepped transverse profile with small bend radii.
function foldProfile(knots,r=1.1){
 const out=[knots[0]];
 for(let i=1;i<knots.length-1;i++){
  const P=knots[i],A=knots[i-1],B=knots[i+1],d=Math.min(r,(P[0]-A[0])*.38,(B[0]-P[0])*.38),
   a=[P[0]-d,P[1]-(P[1]-A[1])*d/(P[0]-A[0])],
   b=[P[0]+d,P[1]+(B[1]-P[1])*d/(B[0]-P[0])];
  for(let j=0;j<=5;j++){const t=j/5,v=1-t;out.push([v*v*a[0]+2*t*v*P[0]+t*t*b[0],v*v*a[1]+2*t*v*P[1]+t*t*b[1]])}
 }
 out.push(knots[knots.length-1]);return out;
}
function foldAt(profile,w){
 let i=0;while(i<profile.length-2&&w>profile[i+1][0])i++;
 const [a,b]=[profile[i],profile[i+1]],d=(b[1]-a[1])/(b[0]-a[0]);
 return [a[1]+d*(w-a[0]),d];
}
function foldedTightPlate(contours,profile,A,N,origin,half,col=frontDark){
 const at=frontLocal.length;
 frontPlate(contours,-half,half,p=>p,n=>n,col,.16);
 const b=frontLocal.splice(at);
 for(let i=0;i<b.length;i+=9){
  const w=b[i],z=b[i+2],[u,d]=foldAt(profile,w),den=Math.hypot(1,d),th=b[i+1],W=w-th*d/den;
  const p=[u+th/den,origin[0]+A[0]*W+N[0]*z,origin[1]+A[1]*W+N[1]*z],
   nw=b[i+3],ny=b[i+4],nz=b[i+5],n=unit([ny,A[0]*(nw-d*ny)+N[0]*nz,A[1]*(nw-d*ny)+N[1]*nz]);
  b[i]=p[0];b[i+1]=p[1];b[i+2]=p[2];b[i+3]=n[0];b[i+4]=n[1];b[i+5]=n[2];
 }
 for(const x of b)frontLocal.push(x);
}
const tightLinkProfiles=[];
function tightLink(side){
 const ringU=uc+side*30.8,pivotU=ringU,
  D=[pS-tS,pV-tV],L=Math.hypot(...D),A=[D[0]/L,D[1]/L],N=[-A[1],A[0]],points=[];
 // Confirmed in the owner's close-up, the OEM image, Bowl-Easy and
 // Dynamic/Bowling Vision catalogue, plus the MWM 103 x 26 x 13 mm
 // reproduction. The circular eye is wider than the old model.
 // The side view explicitly follows the owner’s drawn five-section
 // outline: coplanar ends and one raised hill.
 const bigR=26*gearScale/2,tipR=3.95,tipHole=2.55;
 // Owner's corrected side profile: both mounting eyes share one
 // plane; a sharp rise, a short flat top, then a continuous smooth
 // descent to the same baseline. Never dip below it or rise again.
 const rise=7.65,topStart=11.65,topEnd=23.0,land=L-11.0;
 const knots=[[-bigR-1,ringU],[9.35,ringU],[topStart,ringU+side*rise],[topEnd,ringU+side*rise]];
 for(let k=1;k<9;k++){const t=k/9;knots.push([topEnd+(land-topEnd)*t,ringU+side*rise*Math.pow(1-t,1.20)])}
 knots.push([land,ringU],[L+tipR+1,ringU]);
 const profile=foldProfile(knots,.75);
 tightLinkProfiles.push({side,L,profile,ringU,pivotU,bigR,tipR,tipHole});
 const cuts=profile.map(p=>p[0]).filter(x=>x>9.0&&x<L-tipR);
 // The small eye is just the semicircular end of the flat strip,
 // as on the owner's close-up. Its two sides meet the shank
 // tangentially; there is no narrowed neck or circular bulge.
 const width=w=>{const t=Math.max(0,Math.min(1,(w-9)/(L-19)));return 4.10+(tipR-4.10)*t*t*(3-2*t)};
 // Large round eye, rounded neck, broad shank, smaller round tip.
 // The large eye retains its spacer fit and the small bore matches the
 // nominal 1/4-inch pivot, with normal visual clearance.
 const ang=Math.asin(4.10/bigR);
 for(let j=0;j<=64;j++){const a=ang+(TAU-2*ang)*j/64;points.push([bigR*Math.cos(a),bigR*Math.sin(a)])}
 points.push([9.0,-4.10],...cuts.map(x=>[x,-width(x)]),[L-tipR,-tipR]);
 for(let j=0;j<=40;j++){const a=-PI/2+PI*j/40;points.push([L+tipR*Math.cos(a),tipR*Math.sin(a)])}
 points.push([L-tipR,tipR],...cuts.slice().reverse().map(x=>[x,width(x)]),[9.0,4.10]);
 const contour=points.filter((p,i)=>!i||dist2(p,points[i-1])>.025);
 foldedTightPlate([contour,castCircle(0,0,tightSpacerR+.13,64),castCircle(L,0,tipHole,48)],profile,A,N,[tS,tV],.86);
 // Very shallow stamped shoulder, visible on some OEM batches.
 frontRing(tS,tV,ringU-.9,ringU+.9,6.35,tightSpacerR+.13,frontDark,.10);
}
takeTight('tightlink',()=>tightLink(-1));takeTight('tightlink2',()=>tightLink(1));
// 070-006-106: formed sheet-metal tracking bracket. The user's zinc
// finish photograph, the black OEM image, the Dynamic catalogue and the
// OEM assembly drawing all show a short 90-degree return, a distinct
// transverse joggle, and round coaxial eyes. Seven shallow U-notches.
// The bridge and cheeks are joined by actual cylindrical sheet bends.
takeTight('tightbracket',()=>{
 // The tube-end face is flush with the outer eye face. The roller
 // bearings remain just inside both eyes, and the inner spacer
 // continues through the links outside the bracket.
 const half=.75,eyeU=tightTubeHalf-half,edgeU=32.65,edgeV=tV-15.95,bendR=2.4,
  tip=tS+10.5,base=tS+20.25,join=edgeV+bendR,metal=[.69,.71,.73],ringR=8.55;
 for(const side of [-1,1]){
  const u=uc+side*eyeU,out=uc+side*edgeU;
  // Eye flat, rapid joggle, then a short planar cheek. The eye
  // position and hole are untouched, exactly on the idler's axis.
  const profile=foldProfile([[-9.1,u],[8.65,u],[9.75,out],[23.5,out]],.47);
  // The original is a curved, nearly constant-width return, not
  // a triangular gusset. A rounded elbow continues the vertical
  // cheek, followed by a short, steep stamped offset to the eye.
  const raw=[];
  const aa=.32,bb=TAU-1.10;
  for(let j=0;j<=80;j++){const a=aa+(bb-aa)*j/80;raw.push([ringR*Math.cos(a),ringR*Math.sin(a)])}
  raw.push([5.6,-7.7],[7.1,-8.0],[8.5,-8.75],[9.55,-9.85],[10.2,-11.2],[10.5,-12.35],[10.5,join-tV],[20.25,join-tV],
   [20.25,-11.5],[20.0,-9.2],[19.3,-7.2],[18.15,-5.4],[16.5,-3.82],[14.5,-2.4],[12.4,-.93],[10.45,.55],[9.15,1.65]);
  const outer=raw;
  const dense=[];
  for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length];dense.push(a);
   const xs=profile.map(p=>p[0]).filter(x=>x>Math.min(a[0],b[0])+.01&&x<Math.max(a[0],b[0])-.01).sort((x,y)=>a[0]<b[0]?x-y:y-x);
   for(const x of xs)dense.push([x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])]);
  }
  foldedTightPlate([dense,castCircle(0,0,tightTubeR+.13,64)],profile,[1,0],[0,1],[tS,tV],half,metal);
  // Continuous rounded 90-degree bend between cheek and bridge.
  // One quarter annulus of constant sheet thickness along the full lip.
  const N=22,centerU=uc+side*(edgeU-bendR),centerV=edgeV+bendR;
  const posB=(r,a,s)=>[centerU+side*r*Math.cos(a),s,centerV+r*Math.sin(a)],normal=(a,k)=>[side*Math.cos(a)*k,0,Math.sin(a)*k];
  for(let j=0;j<N;j++){
   const a=-PI/2*j/N,b=-PI/2*(j+1)/N;
   for(const sign of [-1,1]){
    const r=bendR+sign*half,na=normal(a,sign),nb=normal(b,sign);
    quad(frontLocal,posB(r,a,tip),posB(r,a,base),posB(r,b,base),posB(r,b,tip),metal,na,na,nb,nb);
   }
   for(const [s,sign] of [[tip,-1],[base,1]])quad(frontLocal,posB(bendR-half,a,s),posB(bendR+half,a,s),posB(bendR+half,b,s),posB(bendR-half,b,s),metal,[0,sign,0]);
  }
 }
 const lo=uc-(edgeU-bendR),hi=uc+(edgeU-bendR),r=1.22,notchDepth=1.35,P=[[lo,base],[hi,base],[hi,tip]];
 const step=(hi-lo-8)/7;
 for(let j=0;j<7;j++){
  const x=hi-4-step*(j+.5);P.push([x+r,tip],[x+r,tip+.32]);
  for(let k=0;k<=10;k++){const a=k*PI/10;P.push([x+r*Math.cos(a),tip+.32+notchDepth*Math.sin(a)])}
  P.push([x-r,tip+.32],[x-r,tip])
 }
 P.push([lo,tip]);
 frontPlate([P.filter((p,i)=>!i||dist2(p,P[i-1])>.025)],edgeV-half,edgeV+half,p=>[p[0],p[2],p[1]],n=>[n[0],n[2],n[1]],metal,.12);
});

// Rotate only the registered tracking bracket about its actual axle.
 // Video 9:45 and Figure 2-11 show the lip facing forward, near the
 // idler center height. The bore, joggle, and seven notches are preserved.
const trackingAngle=56*PI/180,trackingC=Math.cos(trackingAngle),trackingS=Math.sin(trackingAngle);
function trackingPose(p){const ds=p[1]-tS,dv=p[2]-tV;return [p[0],tS+ds*trackingC-dv*trackingS,tV+ds*trackingS+dv*trackingC]}
function trackingNormal(n){return [n[0],n[1]*trackingC-n[2]*trackingS,n[1]*trackingS+n[2]*trackingC]}
frontMapMesh(tightParts.tightbracket,trackingPose,trackingNormal);

// The OEM photograph shows a compact short eye and a long triangular
// gusset at the rear end. The lower hinge tube passes through this
// ONE short bore, not two tall plates or a wide transverse barrel.
const hingeLo=4.0,hingeHi=15.0,ringR=8.15;
frontRing(pS,pV,hingeLo,hingeHi,ringR,tightTubeR+.16,frontCast,.55);
{
 const pts=[];
 for(let j=0;j<=36;j++){const a=1.98+(TAU-.5-1.98)*j/36;pts.push([pS+ringR*Math.cos(a),pV+ringR*Math.sin(a)])}
 pts.push([pS+10.2,pV-4.1],[pS+25,-8.2],[pS+13,-6.2],[pS-4.5,-6.6]);
 const lug=roundContour(pts,.95),map=p=>[p[1],p[0],p[2]],normal=n=>[n[1],n[0],n[2]];
 frontPlate([lug,castCircle(pS,pV,tightTubeR+.16,64)],7.4,12.5,map,normal,frontCast,.45);
 // Cast diagonal ribs fade from the eye into the cylinder's side.
 for(const [lo,hi] of [[4.8,7.8],[12.2,15.0]]){
  const rib=roundContour([[pS+4,pV-6.6],[pS+25,-8.2],[pS+19,-7.8],[pS+5.6,pV-4.2]],.8);
  frontPlate([rib],lo,hi,map,normal,frontCast,.38);
 }
}
let lowerAt=frontLocal.length;
frontRing(pS,pV,uc-tightTubeHalf,uc+tightTubeHalf,tightTubeR,tightTubeR-1.15,[.26,.28,.30],.22);
for(const side of [-1,1]){
 const end=uc+side*tightTubeHalf;
 frontRing(pS,pV,side<0?end:end-5,side<0?end+5:end,tightTubeR-1.15,tightSpacerR+.04,[.57,.37,.18],.16);
}
takeFrontPiece('lowerTube',lowerAt);lowerAt=frontLocal.length;
frontRing(pS,pV,uc-29.78,uc+29.78,tightSpacerR,tightBoltR+.08,frontSteel,.14);takeFrontPiece('lowerSpacer',lowerAt);lowerAt=frontLocal.length;
// Same catalogue bolt 809-849-605 as the upper pivot; reuse its real thread.
{const b=tightParts.tightbolt.slice();for(let i=0;i<b.length;i+=9){b[i+1]+=pS-tS;b[i+2]+=pV-tV}for(const value of b)frontLocal.push(value)}
takeFrontPiece('lowerBolt',lowerAt);lowerAt=frontLocal.length;
// Spring post sleeve 070-006-111 on the lower link pivot, next
// to the external retaining hardware (the return spring is separate).
const sleeveProfile=[[4.6,uc+31.85],[4.6,uc+32.45],[3.95,uc+33.0],[3.95,uc+34.5],[4.6,uc+35.0],[4.6,uc+35.5]];
for(let k=0;k<sleeveProfile.length-1;k++){const [r,a]=sleeveProfile[k],[R,b]=sleeveProfile[k+1];frontRing(pS,pV,a,b,Math.min(r,R),tightBoltR+.08,frontDark,.10)}
takeFrontPiece('postsleeve',lowerAt);lowerAt=frontLocal.length;
tightAxial(hexNutMesh({...stoverSpec,bottom:uc+35.5}),pS,pV);takeFrontPiece('lowerNut',lowerAt);
// Translate independent meshes into the same world frame as the front
// casting, preserving their registered holes. The selected link alone
// uses only one instance; full assembly uses the mirrored pair.
for(const mesh of Object.values(tightParts)){
 frontMapMesh(mesh,carriageMap,carriageNormal);
 for(let i=0;i<mesh.length;i+=9){mesh[i]=-mesh[i];mesh[i+3]=-mesh[i+3]}
}
const tightIds=['tighttube','tightspacer','tightbolt','tightnut','tightroller','tightbracket','tightlink'];

// Pivot stud on the central sleeve, and the small lower lateral eye
// visible in the OEM picture. The retaining pins remain independent.
// Video close-up: the cast tension tab is BETWEEN the outer guide
// upright and the central steel roller, not at the central upright.
// Along the sleeve it is approximately 22 model units past the
// central roller towards the front end (carriageEnd + 58).
const postS=carriageEnd+58,postU=2.0;
{
 // The owner's close-up confirms the cast hook opens away from
 // the spring body. Turn it 180 degrees about its vertical axis.
 const tab=roundContour([[postS-4,13.5],[postS+4,13.5],[postS+4,18.25],[postS+2.6,23.6],[postS-.35,27.2],[postS-5.6,27.0],[postS-5.8,25.35],[postS-2.4,24.8],[postS-2.2,21.1],[postS-4.0,19.8],[postS-3.5,17.0]].map(p=>[2*postS-p[0],p[1]]),.5);
 frontPlate([tab],postU-1.45,postU+1.45,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]],frontCast,.32);
}
// 000-026-031. The OEM photograph shows a compact extension
// spring with about twenty close-wound turns and two open round
// end hooks in different planes. A single steel wire forms the
// hooks AND the coil; no kinked lines or stretched hook geometry.
const trackingSpringTurns=19.75,trackingSpringWire=.87,trackingSpringRadius=6.70;
const trackingSpringNotchU=uc-2*((2*(32.65-2.4)-8)/7);
const trackingSpringA=trackingPose([trackingSpringNotchU,tS+10.5+.25,tV-15.95]);
// The spring is seated IN the recess of the cast hook; its wire is
// below the overhanging lip, not balanced on top of the apex.
const trackingSpringB=[postU,postS+3.7,22.4];
const trackingSpringDist=Math.hypot(...sub(trackingSpringB,trackingSpringA));
const trackingSpringD=unit(sub(trackingSpringB,trackingSpringA)),trackingSpringE=unit(cross(trackingSpringD,[0,0,1])),trackingSpringN=unit(cross(trackingSpringE,trackingSpringD));
const trackingHookR=trackingSpringRadius,trackingHookLead=3.8;
const trackingFreeDist=2*(trackingHookR+trackingHookLead)+1.8+trackingSpringTurns*(2*trackingSpringWire+.025);
function trackingSpringGeometry(relax=0,castLift=0,hookRelax=relax,hookUnthread=0,castShift=0){
 const pts=[],out=[],col=[.43,.44,.45],r=trackingSpringRadius,hr=trackingHookR,lead=trackingHookLead,
  L=trackingSpringDist+(trackingFreeDist-trackingSpringDist)*relax,
  begin=hr+lead+1.8,end=L-hr-lead,phi=TAU*trackingSpringTurns;
 const P=(x,y,z)=>trackingSpringA.map((v,k)=>v+trackingSpringD[k]*x+trackingSpringE[k]*y+trackingSpringN[k]*z+(k===2?castLift*stepLift((x-begin)/(L-begin)):k===1?castShift*stepLift((x-end)/lead):0));
 const stepLift=t=>{t=springCl(t);return t*t*(3-2*t)};
 const add=(a,b,m)=>a.map((v,i)=>v+b[i]*m);
 // The installation manual, section 2.2, explicitly says to hook
 // the spring into one tracking notch. Tilt the first open C in
 // the notch's plane, NOT the spring axis plane. In the installed
 // state the hook crosses the sheet only ONCE, at the open cutout;
 // the visible tip curls BELOW the tracking lip, toward the spring.
 const baseAngle=Math.atan2(trackingSpringD[2],trackingSpringD[1]),
  hookAngle=(trackingAngle-25*PI/180)*(1-hookRelax)+baseAngle*hookRelax,
  H=[0,Math.cos(hookAngle),Math.sin(hookAngle)],K=[0,-Math.sin(hookAngle),Math.cos(hookAngle)],
  hook=(x,z)=>add(add(trackingSpringA,H,x),K,z);
 const hookEndAngle=PI*(1.025+.055*hookRelax),hookRotation=-1.82*hookUnthread;
 // Turn the open C about its own centre so the free tip can pass through
 // the notch rather than translating the wire through the solid plate.
 for(let k=0;k<=44;k++){const a=hookEndAngle*(1-k/44)+hookRotation;pts.push(hook(hr-hr*Math.sin(a),hr*Math.cos(a)))}
 // A short, rounded transition follows the first turn without
 // moving the notch contact or distorting the C-hook.
 // The anchored end does not pitch up with the released hook. Bend
 // the coil centreline progressively toward the lifted cast end.
 const C0=P(begin,0,0),C1=P(end,0,0),D=trackingSpringD,E=trackingSpringE,N=trackingSpringN;
 const coil=(t,a)=>{
  const x=begin+(end-begin)*t,c=P(x,0,0),
   d=unit(sub(P(Math.min(end,x+.12),0,0),P(Math.max(begin,x-.12),0,0))),e=unit(cross(d,[0,0,1])),n=unit(cross(e,d));
  return c.map((v,k)=>v+e[k]*r*Math.sin(a+PI)-n[k]*r*Math.cos(a+PI));
 };
 const A=pts[pts.length-1],B=add(add(A,H,2.2*Math.cos(hookRotation)),K,2.2*Math.sin(hookRotation)),F=coil(0,0),G=add(add(F,E,-1.9),D,-.4);
 for(let k=1;k<=16;k++){const t=k/16,v=1-t;pts.push(A.map((x,i)=>v*v*v*x+3*v*v*t*B[i]+3*v*t*t*G[i]+t*t*t*F[i]))}
 const steps=Math.ceil(trackingSpringTurns*36);
 for(let k=1;k<=steps;k++){const t=k/steps;pts.push(coil(t,phi*t))}
 // The opposite C-hook is turnable around the cast-on spring tab.
 // Its curved portion encloses the tab, rather than penetrating
 // the metal. The lead blends tangentially into the last turn.
 const J=pts[pts.length-1],Q=P(L-hr,r,0),R=add(J,N,1.4),T=add(Q,trackingSpringD,-1.4);
 for(let k=1;k<=16;k++){const t=k/16,v=1-t;pts.push(J.map((x,i)=>v*v*v*x+3*v*v*t*R[i]+3*v*t*t*T[i]+t*t*t*Q[i]))}
 for(let k=1;k<=44;k++){const a=PI*1.08*k/44;pts.push(P(L-hr+hr*Math.sin(a),hr*Math.cos(a),0))}
 springWireTube(out,pts,trackingSpringWire,col);
 frontMapMesh(out,carriageMap,carriageNormal);
 for(let i=0;i<out.length;i+=9){out[i]=-out[i];out[i+3]=-out[i+3]}
 return out;
}
// Removal of the real open hook: unhook the casting end, relax the
// body, turn the near C around its own circle through the open notch,
// then lift away. Each waypoint follows the new spring shape.
function trackingRemovalPose(Q){
 const ease=(x,a,b)=>{let t=springCl((x-a)/(b-a));return t*t*(3-2*t)};
 const release=ease(Q,.25,.42),restore=ease(Q,.92,1);
 return {relax:release,shift:8.2*ease(Q,0,.13)*(1-release),
  lift:13*ease(Q,.13,.25)*(1-restore),hook:restore,
  unthread:(11/12)*ease(Q,.49,.68)*(1-restore),
  off:[.75*ease(Q,.42,.46),0,.75*ease(Q,.46,.49)+109.5*ease(Q,.68,.92)]};
}
let frontTensionSpring=trackingSpringGeometry(0),frontTensionFree=trackingSpringGeometry(1);
frontMapMesh(frontLocal,carriageMap,carriageNormal);for(const v of frontLocal)frontSupport.push(v);
for(let i=0;i<frontSupport.length;i+=9){frontSupport[i]=-frontSupport[i];frontSupport[i+3]=-frontSupport[i+3]}
frontPieces.frontcast.push(frontSupport.slice());
for(const [id,list] of Object.entries(frontPieces)){if(id==='frontcast')continue;for(const b of list){
 frontMapMesh(b,carriageMap,carriageNormal);
 for(let i=0;i<b.length;i+=9){b[i]=-b[i];b[i+3]=-b[i+3]}
 for(const v of b)frontSupport.push(v);
}}

// The four transverse roll-pin bores must pass through adjacent
// reinforcement webs as well as the tube sleeve. Cut any overlapping
// cast web faces out of the existing cylindrical drilled opening.
// The original drilled tube's bore wall is preserved (slightly larger).
function finishPinBore(mesh,h){
 const C=carriageMap([0,h,0]),cx=-C[0],cz=C[2],r=carriageHoleR+.035,N=64,R=r*Math.cos(PI/N),out=[];
 const emit=poly=>{for(let i=1;i<poly.length-1;i++)for(const q of [poly[0],poly[i],poly[i+1]]){const n=unit(q.slice(3,6));out.push(q[0],q[1],q[2],...n,q[6],q[7],q[8])}};
 const half=(P,nx,nz,inside)=>{
  const D=v=>(v[0]-cx)*nx+(v[2]-cz)*nz-R,Q=[];
  for(let i=0;i<P.length;i++){
   const a=P[i],b=P[(i+1)%P.length],da=D(a),db=D(b),A=inside?da<=1e-7:da>=-1e-7,B=inside?db<=1e-7:db>=-1e-7;
   if(A)Q.push(a);
   if(A!==B&&Math.abs(da-db)>1e-10){const t=da/(da-db);Q.push(a.map((v,k)=>v+(b[k]-v)*t))}
  }return Q;
 };
 for(let i=0;i<mesh.length;i+=27){
  const a=mesh.slice(i,i+9),b=mesh.slice(i+9,i+18),c=mesh.slice(i+18,i+27),
   minx=Math.min(a[0],b[0],c[0]),maxx=Math.max(a[0],b[0],c[0]),minz=Math.min(a[2],b[2],c[2]),maxz=Math.max(a[2],b[2],c[2]);
  if(maxx<cx-r||minx>cx+r||maxz<cz-r||minz>cz+r){for(let k=i;k<i+27;k++)out.push(mesh[k]);continue}
  let inside=[a,b,c];
  for(let j=0;j<N&&inside.length>=3;j++){const ang=TAU*(j+.5)/N,nx=Math.cos(ang),nz=Math.sin(ang),o=half(inside,nx,nz,false);if(o.length>=3)emit(o);inside=half(inside,nx,nz,true)}
 }
 mesh.length=0;for(const v of out)mesh.push(v);
}
for(const h of carriageTubeHoles.slice(0,2))finishPinBore(mainCasting,h);
for(const h of carriageTubeHoles.slice(2))finishPinBore(frontPieces.frontcast[0],h);
// Additional OEM distributor subassemblies. Each physical item has a
// stable key and a catalogue id. Parent assemblies reference items by
// membership; selecting both a parent and its child never draws twice.
// Figure 6-2 index cam and carriage tele-arm mount on the clutch side (-Y).
// Preserve bearing journal and move the integral collars and threads as a unit.
for(const dcMesh of [camShaft,armShaft,...castShaftBolts,...castShaftWashers]){
 for(let j=0;j<dcMesh.length;j+=9){dcMesh[j+1]=184-dcMesh[j+1];dcMesh[j+4]=-dcMesh[j+4]}
 // Reflection flips triangle winding; keep orientation for renderers using culling.
 for(let j=0;j<dcMesh.length;j+=27)for(let k=0;k<9;k++){const t=dcMesh[j+9+k];dcMesh[j+9+k]=dcMesh[j+18+k];dcMesh[j+18+k]=t}
}
for(const dcInfo of [camShaftInfo,armShaftInfo]){
 dcInfo.from=184-dcInfo.from;dcInfo.shoulder=184-dcInfo.shoulder;dcInfo.collarEnd=184-dcInfo.collarEnd;dcInfo.to=184-dcInfo.to;dcInfo.extract=[0,-1,0];
}

// Match the trip stop blade and fork at the visual installed phase.
// Rotate the free clutch carrier/pinion together; keyed shaft, sleeve,
// spring, worm and locknut remain registered to their original key.
{
 const a=52*PI/180,c=Math.cos(a),sn=Math.sin(a);
 for(const B of [plate,bracket,screws,pinionSteel,pinionBronze])
  for(let i=0;i<B.length;i+=9){
   const x=B[i],z=B[i+2],nx=B[i+3],nz=B[i+5];
   B[i]=c*x+sn*z;B[i+2]=-sn*x+c*z;
   B[i+3]=c*nx+sn*nz;B[i+5]=-sn*nx+c*nz;
  }
}
// BEGIN EXTRA DISTRIBUTOR MODULES
const {externalDriveExtra,externalDriveCatalog}=(()=>{
// XLi EDGE 400-088-121 p6-14: external distributor-to-gearbox drive
// shaft assemblies (not the 070006077 internal distributor main shaft).
// OEM 090006102 RH/odd = 13.94"; 090006103 LH/even = 18.81". Each
// variant has identical fittings but its own shaft body. They are mutually
// exclusive machine options, so the full distributor shows one at a time.
const extDriveIn=25.4*gearScale,extDriveR=.5*extDriveIn/2,
 extDriveDowelR=.25*extDriveIn/2,extDriveSmallPinR=.125*extDriveIn/2,
 extDriveJointPinR=.1875*extDriveIn/2,extDriveBallY=.255*extDriveIn,
 extDriveRetainY=.49*extDriveIn,extDriveJointNear=9.0,
 extDriveJointLength=2.25*extDriveIn,extDriveMouthSeat=shaftTip+6.2,
 extDriveShaftMetal=[.19,.205,.22],extDriveCut=[.29,.31,.32],
 extDriveZinc=[.67,.69,.70],extDriveRubber=[.095,.10,.11];
// Rigid frame transformations, no dimensions change between options.
function extDriveMap(mesh,point,normal){
 const b=[];
 for(let i=0;i<mesh.length;i+=9){
  const p=point(mesh.slice(i,i+3)),n=normal(mesh.slice(i+3,i+6));
  b.push(...p,...n,...mesh.slice(i+6,i+9));
 }
 return b;
}
function extDriveAlongX(mesh,x,y,z,sg=1){
 // Right/left stock fittings have exactly mirrored positions, while
 // their axial normals still point along the physical dowel.
 return extDriveMap(mesh,p=>[x+sg*p[1],y-sg*p[0],z+p[2]],n=>[sg*n[1],-sg*n[0],n[2]]);
}
function extDriveAlongZ(mesh,x,y,z){
 return extDriveMap(mesh,p=>[x+p[0],y-p[2],z+p[1]],n=>[n[0],-n[2],n[1]]);
}
// Real round hole through a solid or hollow cylindrical part. The
// outer/inward cylinder surfaces stop at the cut, and the cross bore
// has a cylindrical wall bounded by the actual curved shaft surface.
function extDriveDrilled(out,lo,hi,y0,hr,ro,ri=0,angle=0,col=extDriveShaftMetal){
 const b=[],surfaces=ri>0?[ro,ri]:[ro],angleMap=p=>[p[0]*Math.cos(angle)-p[2]*Math.sin(angle),p[1],p[0]*Math.sin(angle)+p[2]*Math.cos(angle)];
 for(const r of surfaces){
  const inner=r===ri,sg=inner?-1:1,da=Math.asin(hr/r);
  cylinder(b,r,r,lo,y0-hr,col,inner);cylinder(b,r,r,y0+hr,hi,col,inner);
  cylinder(b,r,r,y0-hr,y0+hr,col,inner,da,PI-da);
  cylinder(b,r,r,y0-hr,y0+hr,col,inner,PI+da,TAU-da);
  for(const a0 of [0,PI]){
   const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),A=a0+Math.asin(hr*u*q/r);
    return {i:pos(r,a,y0+hr*v),o:pos(r,A,y0+hr*v*q),ni:rad(a,sg),no:rad(A,sg)}};
   for(let j=0;j<64;j++){const A=point(j*TAU/64),B=point((j+1)*TAU/64);
    quad(b,A.i,A.o,B.o,B.i,col,A.ni,A.no,B.no,B.ni)}
  }
 }
 const crossPoint=(r,a,sg)=>{const z=hr*Math.cos(a);return [sg*Math.sqrt(Math.max(0,r*r-z*z)),y0+hr*Math.sin(a),z]};
 for(let j=0;j<64;j++){
  const a=j*TAU/64,beta=(j+1)*TAU/64;
  const na=[0,-Math.sin(a),-Math.cos(a)],nb=[0,-Math.sin(beta),-Math.cos(beta)];
  if(ri>0)for(const sg of [-1,1])quad(b,crossPoint(ro,a,sg),crossPoint(ri,a,sg),crossPoint(ri,beta,sg),crossPoint(ro,beta,sg),extDriveCut,na,na,nb,nb);
  else quad(b,crossPoint(ro,a,-1),crossPoint(ro,a,1),crossPoint(ro,beta,1),crossPoint(ro,beta,-1),extDriveCut,na,na,nb,nb);
 }
 const rotated=angle?extDriveMap(b,angleMap,angleMap):b;
 for(const v of rotated)out.push(v);
}
// 090002017/18 plain black shaft, closed ends, mild chamfers and
// three drilled cross holes (dowel, retainer spring pin, joint pin).
function extDriveBody(length){
 const b=[],R=extDriveR,lo=.23,hi=length-.23,
  d=extDriveBallY,s=extDriveRetainY,j=length-4.8,m1=(d+extDriveDowelR+s-extDriveSmallPinR)/2,m2=(s+j)/2,
  holes=[[lo,m1,d,extDriveDowelR+.015,0],[m1,m2,s,extDriveSmallPinR+.015,PI/2],
   [m2,hi,j,extDriveJointPinR+.015,0]];
 cylinder(b,R-.18,R,0,lo,extDriveCut);annulus(b,R-.18,0,0,extDriveCut,false);
 for(const [a,A,y,r,ang] of holes)extDriveDrilled(b,a,A,y,r,R,0,ang);
 cylinder(b,R,R-.18,hi,length,extDriveCut);annulus(b,R-.18,0,length,extDriveCut,true);
 return b;
}
// 090002019 spherical steel roller with actual axial Ø1/4 bore and
// flattened running faces. OEM gives .75" diameter; the clipped
// .58" axial envelope is inferred from the 3" pin stack and photo
// (the OEM product envelope lists .50" thickness, rounded).
function extDriveBallMesh(){
 const b=[],R=.75*extDriveIn/2,h=.58*extDriveIn/2,ri=extDriveDowelR+.065,
  faceR=Math.sqrt(R*R-h*h),edge=.13,col=[.55,.56,.55],face=[.62,.63,.62];
 const rows=44,N=144;
 for(let j=0;j<rows;j++){
  const y=-h+2*h*j/rows,Y=-h+2*h*(j+1)/rows,r=Math.sqrt(R*R-y*y),S=Math.sqrt(R*R-Y*Y);
  for(let k=0;k<N;k++){
   const a=k*TAU/N,A=(k+1)*TAU/N,p=pos(r,a,y),q=pos(r,A,y),P=pos(S,a,Y),Q=pos(S,A,Y);
   quad(b,p,q,Q,P,col,unit(p),unit(q),unit(Q),unit(P));
  }
 }
 cylinder(b,ri+edge,ri,-h,-h+edge,face,true);cylinder(b,ri,ri,-h+edge,h-edge,col,true);
 cylinder(b,ri,ri+edge,h-edge,h,face,true);
 annulus(b,faceR,ri+edge,-h,face,false);annulus(b,faceR,ri+edge,h,face,true);
 return b;
}
// OEM 722501070 female plain spacer is .250 ID x .375 OD x .600 long.
// Washer p6-14 is printed 002-029-073; eShop counterpart 000029073BG
// is listed for the same assembly. Use one model/alias, not two SKUs.
function extDriveRing(id,od,len,metal=extDriveZinc){
 const b=[],r=id*extDriveIn/2,R=od*extDriveIn/2,H=len*extDriveIn,e=Math.min(.12,H*.18);
 cylinder(b,R-e,R,0,e,metal);cylinder(b,R,R,e,H-e,metal);cylinder(b,R,R-e,H-e,H,metal);
 cylinder(b,r+e,r,0,e,metal,true);cylinder(b,r,r,e,H-e,metal,true);cylinder(b,r,r+e,H-e,H,metal,true);
 annulus(b,R-e,r+e,0,metal,false);annulus(b,R-e,r+e,H,metal,true);return b;
}
function extDriveDowelMesh(){
 const b=[],R=extDriveDowelR,L=3*extDriveIn/2,e=.24,col=[.53,.55,.57],face=[.64,.65,.66];
 cylinder(b,R-e,R,-L,-L+e,face);cylinder(b,R,R,-L+e,L-e,col);cylinder(b,R,R-e,L-e,L,face);
 annulus(b,R-e,0,-L,face,false);annulus(b,R-e,0,L,face,true);return b;
}
// 090002034 black spring-steel retainer. OEM shows a raised centre
// clip with opposing circular snap cutouts and two long tapered wings.
// The wings bridge the spacers and finish behind the two roller ends.
function extDriveRetainer(){
 const b=[],col=[.23,.24,.25],edge=[.30,.31,.32],t=.68,cy=extDriveRetainY+3.2,
  ri=extDriveR+.04,lo=cy-1.95,hi=cy+1.95,
  outer=a=>Math.min(6.0/Math.max(.001,Math.abs(Math.cos(a))),5.55/Math.max(.001,Math.abs(Math.sin(a))),6.42);
 // Connected C-shaped formed spring-steel centre strap: one opening
 // faces down and wraps around the actual shaft, both wings join
 // the lateral shoulders. The cutout is open at the lower edge and is
 // circular on the shaft side, with the square formed outer face.
 const a=-PI/2+.40,A=3*PI/2-.40,N=144;
 for(let j=0;j<N;j++){
  const u=a+(A-a)*j/N,v=a+(A-a)*(j+1)/N,R0=outer(u),R1=outer(v);
  quad(b,pos(R0,u,lo),pos(R1,v,lo),pos(R1,v,hi),pos(R0,u,hi),col);
  quad(b,pos(ri,u,lo),pos(ri,v,lo),pos(ri,v,hi),pos(ri,u,hi),edge,rad(u,-1),rad(v,-1),rad(v,-1),rad(u,-1));
  quad(b,pos(ri,u,lo),pos(R0,u,lo),pos(R1,v,lo),pos(ri,v,lo),col,[0,-1,0]);
  quad(b,pos(ri,u,hi),pos(R0,u,hi),pos(R1,v,hi),pos(ri,v,hi),col,[0,1,0]);
 }
 for(const u of [a,A])quad(b,pos(ri,u,lo),pos(outer(u),u,lo),pos(outer(u),u,hi),pos(ri,u,hi),edge);
 // OEM wings are essentially flat tapered spring strips. They
 // run alongside the dowel/roller stack, not through the balls:
 // behind the roller centre by about one ball radius. At the very
 // outer end (beyond the last ball face), a small formed lip curls
 // toward the roller. The central strap sits immediately behind the
 // retainer spring pin, so the pin locates it without invented holes.
 const rows=[[5.1,cy,0.0,7.0],[7.1,cy+.1,0.0,7.5],[11.0,extDriveBallY+7.8,0.0,6.0],
  [16.5,extDriveBallY+8.0,0.0,4.7],[21.0,extDriveBallY+8.1,0.0,3.2],
  [25.6,extDriveBallY+8.0,0.0,2.2],[27.8,extDriveBallY+7.9,-.25,1.7],[28.25,extDriveBallY+7.15,-1.05,1.35]];
 const strips=[];
 for(let i=0;i<rows.length-1;i++){
  const a=rows[Math.max(0,i-1)],q=rows[i],r=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
  for(let j=0;j<7;j++){
   const f=j/7,f2=f*f,f3=f2*f;
   strips.push(q.map((v,k)=>.5*((2*v)+(-a[k]+r[k])*f+(2*a[k]-5*v+4*r[k]-d[k])*f2+(-a[k]+3*v-3*r[k]+d[k])*f3)));
  }
 }
 strips.push(rows.at(-1));
 for(const sg of [-1,1]){
  function p(i,side,up){const [x,y,z,w]=strips[i];return [sg*x,y+side*w/2,z+up*t/2]}
  for(let i=0;i<strips.length-1;i++){
   const j=i+1;
   quad(b,p(i,-1,1),p(j,-1,1),p(j,1,1),p(i,1,1),col);
   quad(b,p(i,-1,-1),p(j,-1,-1),p(j,1,-1),p(i,1,-1),col);
   for(const side of [-1,1])quad(b,p(i,side,-1),p(j,side,-1),p(j,side,1),p(i,side,1),edge);
  }
  const i=strips.length-1;quad(b,p(i,-1,-1),p(i,1,-1),p(i,1,1),p(i,-1,1),edge);
  quad(b,p(0,-1,-1),p(0,1,-1),p(0,1,1),p(0,-1,1),edge);
 }
 return b;
}
// 070007586 steel universal joint. Outer photo shows a drilled socket
// at one shaft end, three rubber bellows and two opposed open mouth
// slots at the distributor end. Keep the entire joint one catalog SKU.
function extDriveJoint(length){
 const b=[],socket=[],boot=[],fork=[],inside=[],jointLo=length-extDriveJointNear,
  mouth=jointLo+extDriveJointLength,bootLo=length+.25,bootHi=mouth-8.8,
  socketR=.82*extDriveIn/2,socketRi=extDriveR+.085,
  forkR=.83*extDriveIn/2,forkRi=5.30,metal=[.62,.64,.65],cut=[.70,.71,.72];
 // Socket receives the plain 1/2" shaft, and the 3/16x1 spring pin
 // traverses both socket walls and the exactly matching shaft hole.
 const pinY=length-4.8,lo=jointLo+.24,hi=length+3.25;
 cylinder(socket,socketR-.24,socketR,jointLo,lo,cut);
 cylinder(socket,socketRi+.12,socketRi,jointLo,lo,cut,true);
 annulus(socket,socketR-.24,socketRi+.12,jointLo,cut,false);
 extDriveDrilled(socket,lo,hi,pinY,extDriveJointPinR+.025,socketR,socketRi,0,metal);
 annulus(socket,socketR,socketRi,hi,metal,true);
 // Corrugated boot, 3 smooth lobes with thinner valleys and moulded
 // cuffs/clamps. Diameter peaks at 1.25" just as OEM product states.
 const maxR=1.25*extDriveIn/2,minR=8.35,bandR=8.25,
  innerStart=bootLo+.8,innerEnd=bootHi-.8,profile=[[7.9,bootLo],[8.25,bootLo+.22],[8.3,innerStart]];
 const run=innerEnd-innerStart;
 for(let i=1;i<=96;i++){const f=i/96,w=Math.sin(3*PI*f)**2,blend=Math.min(1,f*10,(1-f)*10);
  profile.push([minR+(maxR-minR)*w*blend,innerStart+run*f])}
 profile.push([8.3,bootHi-.22],[7.9,bootHi]);
 for(let j=0;j<profile.length-1;j++){const [r,y]=profile[j],[R,Y]=profile[j+1];cylinder(boot,r,R,y,Y,extDriveRubber)}
 cylinder(boot,7.48,7.48,bootLo,bootHi,[.075,.08,.09],true);
 annulus(boot,7.9,7.48,bootLo,extDriveRubber,false);annulus(boot,7.9,7.48,bootHi,extDriveRubber,true);
 for(const Y of [bootLo+.38,bootHi-1.05]){
  cylinder(boot,bandR,bandR,Y,Y+.72,[.12,.128,.135]);
  // Small external folded clasp, as visible on both OEM photos.
  const p=(r,a,y)=>pos(r,a,y),a=.38,A=.70;
  quad(boot,p(bandR-.02,a,Y-.1),p(bandR+1.05,a,Y-.1),p(bandR+1.05,A,Y+.8),p(bandR-.02,A,Y+.8),[.18,.185,.19]);
  quad(boot,p(bandR+1.05,a,Y-.1),p(bandR+1.05,a,Y+.8),p(bandR+1.05,A,Y+.8),p(bandR+1.05,A,Y-.1),[.16,.17,.18]);
 }
 // Slotted coupling nose slides over 070006077 tip. Two semicircular
 // mouth notches are genuine open cuts for the transverse hitch pin.
 const forkLo=bootHi-1.8,notchDepth=5.45,halfA=.50,end=a=>{
  const u=((a%PI)+PI)%PI,d=Math.min(u,PI-u);
  return mouth-(d<halfA?notchDepth*Math.sqrt(Math.max(0,1-(d/halfA)**2)):0)
 };
 const angles=Array.from({length:193},(_,i)=>i*TAU/192);
 for(const a of [halfA,PI-halfA,PI+halfA,TAU-halfA])angles.push(a);
 angles.sort((a,b)=>a-b);const A=angles.filter((a,i)=>i===0||a-angles[i-1]>1e-8);
 for(let i=0;i<A.length-1;i++){
  const a=A[i],c=A[i+1],y=end(a),Y=end(c),na=rad(a),nc=rad(c),e=.18;
  quad(fork,pos(forkR,a,forkLo),pos(forkR,c,forkLo),pos(forkR,c,Y-e),pos(forkR,a,y-e),metal,na,nc,nc,na);
  quad(fork,pos(forkR,a,y-e),pos(forkR,c,Y-e),pos(forkR-e,c,Y),pos(forkR-e,a,y),cut);
  quad(fork,pos(forkRi,a,forkLo),pos(forkRi,c,forkLo),pos(forkRi,c,Y-e),pos(forkRi,a,y-e),cut,rad(a,-1),rad(c,-1),rad(c,-1),rad(a,-1));
  quad(fork,pos(forkRi,a,y-e),pos(forkRi,c,Y-e),pos(forkRi+e,c,Y),pos(forkRi+e,a,y),cut);
  quad(fork,pos(forkRi+e,a,y),pos(forkR-e,a,y),pos(forkR-e,c,Y),pos(forkRi+e,c,Y),cut);
 }
 annulus(fork,forkR,forkRi,forkLo,metal,false);
 // Internals are not separate parts in p6-14. A conventional orthogonal
 // trunnion centre is represented only under the opaque bellows; it
 // supports a convincing assembly without inventing saleable articles.
 const center=(bootLo+bootHi)/2,tr=2.15,L=7.15;
 cylinder(inside,3.05,3.05,center-2.75,center+2.75,[.46,.48,.5]);
 for(const sg of [-1,1]){
  let a=[];cylinder(a,tr,tr,0,L,[.49,.51,.53]);annulus(a,tr,0,L,[.63,.65,.67]);
  for(const v of extDriveAlongX(a,0,center,0,sg))inside.push(v);
  a=[];cylinder(a,tr,tr,0,L,[.49,.51,.53]);annulus(a,tr,0,L,[.63,.65,.67]);
  for(const v of extDriveMap(a,p=>[p[0],center+p[2],sg*p[1]],n=>[n[0],n[2],sg*n[1]]))inside.push(v);
 }
 for(const a of [socket,boot,fork,inside])for(const v of a)b.push(v);
 return {geo:b,components:{socket,boot,fork,inside},mouth};
}
// Actual physical instance descriptors. Local shafts use +Y from the
// motor to distributor; the final map makes the socket mouth coincide
// with the existing main shaft nose and hitch-pin centre.
function extDriveVariant(kind,inches,bodyId){
 const L=inches*extDriveIn,J=extDriveJoint(L),offset=extDriveMouthSeat-J.mouth,
  world=p=>[p[0],p[1]+offset,p[2]],normal=p=>p,
  parts={},put=(id,b,dir,travel,stage)=>{
   (parts[id]??=[]).push({geo:extDriveMap(b,world,normal),dir,travel,stage});
  },spacerL=.6*extDriveIn,washT=.0625*extDriveIn,
  ballHalf=.58*extDriveIn/2;
 put(bodyId,extDriveBody(L),[0,-1,0],85,[.70,1]);
 // Cross pin and the two mirrored running balls, spacers and washers.
 put('drivedowel',extDriveAlongX(extDriveDowelMesh(),0,extDriveBallY,0),[1,0,0],75,[.66,.88]);
 const boreID=.257; // clearance on the 1/4" dowel, actual body .25".
 for(const sg of [-1,1]){
  const outer=extDriveR,washerStart=outer+spacerL,ballCenter=washerStart+washT+ballHalf;
  put('drivespacer',extDriveAlongX(extDriveRing(boreID,.375,.6),sg*outer,extDriveBallY,0,sg),[sg,0,0],46,[.50,.73]);
  put('drivewasher',extDriveAlongX(extDriveRing(boreID,.625,.0625),sg*washerStart,extDriveBallY,0,sg),[sg,0,0],50,[.34,.59]);
  put('driveball',extDriveAlongX(extDriveBallMesh(),sg*ballCenter,extDriveBallY,0,sg),[sg,0,0],57,[.21,.44]);
 }
 // OEM 913423120BG is 1/8 x 3/4", despite a printed 1/4" typo in
 // manual p6-14. The smaller roll pin retains the spring clip.
 put('drivepindowel',extDriveAlongZ(slottedPinMesh(.75*extDriveIn,extDriveSmallPinR-.025,.29,.12),0,extDriveRetainY,0),[0,0,1],25,[0,.15]);
 put('driveclip',extDriveRetainer(),[0,0,1],30,[.09,.26]);
 // Joint roll pin precedes withdrawal of the universal joint.
 put('drivepinjoint',extDriveAlongX(slottedPinMesh(extDriveIn,extDriveJointPinR-.035,.43,.18),0,L-4.8,0),[1,0,0],34,[0,.19]);
 put('driveujoint',J.geo,[0,1,0],52,[.18,.48]);
 return {kind,inches,shaftLength:L,bodyId,parts,mouthY:extDriveMouthSeat,ballAxisY:extDriveBallY+offset,
  shaftLo:offset,shaftHi:offset+L,components:Object.fromEntries(Object.entries(J.components).map(([k,v])=>[k,extDriveMap(v,world,normal)]))};
}
const externalDriveVariants={
 short:extDriveVariant('short',13.94,'driveshaftbodyshort'),
 long:extDriveVariant('long',18.81,'driveshaftbodylong')
};



// Optional adapter from external drive model descriptors to the shared
// physical registry. The onlyGroup release must be applied only while
// the parent/full assembly is visible, not on single-article previews.
const externalDriveStageById={
 drivepindowel:'external-drive-pins',drivepinjoint:'external-drive-pins',
 driveclip:'external-drive-clip',driveujoint:'external-drive-joint',
 driveball:'external-drive-balls',drivewasher:'external-drive-washers',
 drivespacer:'external-drive-spacers',drivedowel:'external-drive-dowel',
 driveshaftbodyshort:'external-drive-body',driveshaftbodylong:'external-drive-body'
};
const externalDriveExtra=Object.entries(externalDriveVariants).flatMap(([variant,{parts}])=>{
 const parent=variant==='short'?'driveshaftshort':'driveshaftlong';
 return Object.entries(parts).flatMap(([id,list])=>list.map(({geo,dir,travel},i)=>{
  const stage=externalDriveStageById[id],off=dir.map(x=>x*travel);
  return {key:'external-drive-'+variant+'-'+id+'-'+i,id,groups:[parent],variant,geo,stage,off,
   moves:[{stage:'external-drive-release',off:[0,-48,0],onlyGroup:true}]};
 }));
});
const externalDriveStageOrder=['external-drive-release','external-drive-pins','external-drive-clip',
 'external-drive-joint','external-drive-balls','external-drive-washers','external-drive-spacers',
 'external-drive-dowel','external-drive-body'];

const externalDriveCatalog=[
 {id:'driveshaftshort',code:'090-006-102',name:'Drive Shaft Assembly, Short (R.H.)'},
 {id:'driveshaftlong',code:'090-006-103',name:'Drive Shaft Assembly, Long (L.H.)'},
 {id:'driveshaftbodyshort',code:'090-002-018',name:'Drive Shaft, 13.94″'},
 {id:'driveshaftbodylong',code:'090-002-017',name:'Drive Shaft, 18.81″'},
 {id:'driveball',code:'090-002-019',name:'Distributor Drive Shaft Ball'},
 {id:'drivewasher',code:'000-029-073',name:'Washer (manual 002-029-073)'},
 {id:'drivespacer',code:'722-501-070',name:'Drive Shaft Spacer'},
 {id:'drivedowel',code:'908-048-480',name:'Dowel Pin, 1/4″ × 3″'},
 {id:'drivepindowel',code:'913-423-120',name:'Spring Pin, 1/8″ × 3/4″'},
 {id:'driveclip',code:'090-002-034',name:'Ball Bearing Retainer'},
 {id:'drivepinjoint',code:'913-437-160',name:'Spring Pin, 3/16″ × 1″'},
 {id:'driveujoint',code:'070-007-586',name:'Universal Joint'}
];




for(const v of externalDriveExtra)v.geo=new Float32Array(v.geo);
return {externalDriveExtra,externalDriveCatalog};
})();
const rearRockerBallCenter=[-273.5,36.6,49.3];
// Shared front ball center: RH ear lifted by 4.5 visual units.
const frontTripBallCenter=[-691,48.4,150.0];
// Seen from the pin side, with the straight chord at the right, -Z is UP.
const rearRockerRollCenters=[[-294.29,52.5,85.58],[-297.71,48.5,66.62]];
const {rearCarriageExtra,rearCarriageCatalog}=(()=>{
// Rear moving carriage, Fig. 6-8 (400-088-121). Actual bushing tube
// length 7-7/64", remaining unlabelled dimensions fit the illustrated
// assembly and the existing model coordinates (not machining dimensions).
const rearCarriageExtra=[],rearCarriageCatalog=[
 ['rearcarriage','070-006-833','Rear Carriage Assembly'],
 ['rearpartial','070-006-836','Rear Carriage Partial Assembly'],
 ['rearcast','070-006-672','Rear Carriage Casting'],
 ['clampstud','070-006-116','Clamp Stud'],
 ['reartubebushed','070-006-683','Tube Assembly (with Bushings)'],
 ['rockershaft','070-006-659','Rocker Shaft'],
 ['rockerweld','070-006-661','Rocker Weldment'],
 ['actuatorroller','070-001-857','Actuator Roller'],
 ['specialrockernut','070-006-835','Special Nut and Set Screw Assembly'],
 ['rockerlink','070-006-029','Connecting Link'],
 ['rockerballstud','090-004-110','Ball Stud #10-32 x .44'],
 ['rockerspringcollar','070-006-019','Spring Collar'],
 ['rockertorsionspring','070-006-035','Torsion Spring'],
 ['rockerexternalring','919-005-000','External Retaining Ring 5100-25'],
 ['rockerpushring','919-006-800','Push-on Retaining Ring'],
].map(([id,code,name])=>({id,code,name}));
const rcAl=[.59,.62,.64],rcSteel=[.54,.57,.60],rcBlack=[.19,.20,.21],rcBronze=[.61,.40,.17],rcNylon=[.85,.81,.67];
const rcX=-285,rcY=103.7,rcZ=68,rcTubeZ=72.4875-.18*(-285+414.3466),rcSlope=unit([1,0,-.18]),rcHalfTube=7.109375*18.542/2;
const rcG=(key,id,geo,stage,off,partial=false)=>rearCarriageExtra.push({key,id,geo,stage,off,groups:['rearcarriage','frontcarriage',...(partial?['rearpartial']:[])]});
function rcAx(B,C,A=[0,1,0]){
 const Y=unit(A),X=unit(cross(Y,Math.abs(Y[2])<.8?[0,0,1]:[0,1,0])),Z=cross(X,Y);
 return fastMap(B,p=>p.map((v,i)=>C[i]+p[0]*X[i]+p[1]*Y[i]+p[2]*Z[i]),n=>n.map((v,i)=>n[0]*X[i]+n[1]*Y[i]+n[2]*Z[i]));
}
function rcRing(B,C,A,lo,hi,ro,ri,col,e=.24){
 const D=[],h=Math.min(e,(hi-lo)/4,Math.max(.04,(ro-ri)/4));
 cylinder(D,ro-h,ro,lo,lo+h,col);cylinder(D,ro,ro,lo+h,hi-h,col);cylinder(D,ro,ro-h,hi-h,hi,col);
 if(ri>0){cylinder(D,ri+h,ri,lo,lo+h,col,true);cylinder(D,ri,ri,lo+h,hi-h,col,true);cylinder(D,ri,ri+h,hi-h,hi,col,true);}
 annulus(D,ro-h,ri>0?ri+h:0,lo,col,false);annulus(D,ro-h,ri>0?ri+h:0,hi,col,true);
 B.push(...rcAx(D,C,A));return B;
}
function rcDisc(x,z,r,n=56){return Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),z+r*Math.sin(TAU*i/n)])}
function rcPlate(P,H,lo,hi,col,r=.8){
 const D=[],at=mainCasting.length;
 castFace([roundContour(P,r),...H.map(h=>Array.isArray(h[0])?h:rcDisc(...h))],lo,hi,col,.12);
 for(const v of mainCasting.splice(at))D.push(v);
 return D;
}
function rcAppend(B,D){for(const v of D)B.push(v)}
function rcCapsule(x,z,X,Z,r,n=24){
 const a=Math.atan2(Z-z,X-x),P=[];
 for(let j=0;j<=n;j++){const t=a+Math.PI/2+Math.PI*j/n;P.push([x+r*Math.cos(t),z+r*Math.sin(t)])}
 for(let j=0;j<=n;j++){const t=a-Math.PI/2+Math.PI*j/n;P.push([X+r*Math.cos(t),Z+r*Math.sin(t)])}
 return P;
}
function rcWire(P,r,col,n=12){
 const B=[],R=[];
 for(let j=0;j<P.length;j++){
  const t=unit(sub(P[Math.min(P.length-1,j+1)],P[Math.max(j-1,0)])),U=unit(cross(t,Math.abs(t[1])<.9?[0,1,0]:[0,0,1])),V=cross(t,U);
  R.push(Array.from({length:n},(_,i)=>{const a=TAU*i/n,N=U.map((v,k)=>v*Math.cos(a)+V[k]*Math.sin(a));return [P[j].map((v,k)=>v+r*N[k]),N]}));
 }
 for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;quad(B,R[j][i][0],R[j][k][0],R[j+1][k][0],R[j+1][i][0],col,R[j][i][1],R[j][k][1],R[j+1][k][1],R[j+1][i][1])}
 return B;
}
// Subtract a finite convex cylindrical drill from existing triangle
// shell; retain interpolated vertex normals and all external facets.
function rcCut(B,C,A,r,lo,hi){
 const U=unit(A),V=unit(cross(U,Math.abs(U[2])<.8?[0,0,1]:[0,1,0])),W=cross(U,V),N=64,rp=r*Math.cos(Math.PI/N),out=[];
 const planes=Array.from({length:N},(_,j)=>{const a=(j+.5)*TAU/N;return [V.map((v,k)=>v*Math.cos(a)+W[k]*Math.sin(a)),rp]});planes.push([U,hi],[U.map(v=>-v),-lo]);
 const emit=P=>{for(let i=1;i<P.length-1;i++)for(const p of [P[0],P[i],P[i+1]]){const q=unit(p.slice(3,6));out.push(...p.slice(0,3),...q,...p.slice(6,9));}};
 const half=(P,F,inside)=>{const Q=[];for(let i=0;i<P.length;i++){
 const a=P[i],b=P[(i+1)%P.length],da=dot(sub(a.slice(0,3),C),F[0])-F[1],db=dot(sub(b.slice(0,3),C),F[0])-F[1],ia=inside?da<=1e-8:da>=-1e-8,ib=inside?db<=1e-8:db>=-1e-8;
 if(ia)Q.push(a);if(ia!==ib&&Math.abs(da-db)>1e-11){const t=da/(da-db);Q.push(a.map((v,k)=>v+t*(b[k]-v)))}}return Q};
 for(let i=0;i<B.length;i+=27){
 let P=[B.slice(i,i+9),B.slice(i+9,i+18),B.slice(i+18,i+27)];
 const xyz=P.map(p=>sub(p.slice(0,3),C)),vals=[V,W,U].map(n=>xyz.map(p=>dot(p,n)));
 if(vals[0].every(x=>x>r)||vals[0].every(x=>x< -r)||vals[1].every(x=>x>r)||vals[1].every(x=>x< -r)||vals[2].every(x=>x>hi)||vals[2].every(x=>x<lo)){for(let k=i;k<i+27;k++)out.push(B[k]);continue}
 for(const F of planes){if(P.length<3)break;const Q=half(P,F,false);if(Q.length>=3)emit(Q);P=half(P,F,true)}
 }
 B.length=0;rcAppend(B,out);
}
function rcSocketDrills(B,C,side=false){
 // cross-pin holes pass across the actual sloped socket bore.
 const U=rcSlope,V=[.18/Math.hypot(1,.18),0,1/Math.hypot(1,.18)],Y=[0,1,0],r=1.738;
 rcCut(B,C,V,r,-8,8);
 for(const sign of [-1,1]){
 const P=(a,ro)=>{const du=r*Math.cos(a),dy=r*Math.sin(a),dv=sign*Math.sqrt(ro*ro-dy*dy);
 return C.map((v,k)=>v+du*U[k]+dy*Y[k]+dv*V[k]);};
 for(let j=0;j<64;j++){const a=j*TAU/64,b=(j+1)*TAU/64,n=t=>U.map((v,k)=>-v*Math.cos(t)-Y[k]*Math.sin(t));quad(B,P(a,7),P(b,7),P(b,4.22),P(a,4.22),rcAl,n(a),n(b),n(b),n(a));}
 }
 if(!side)return;
 // Carriage cam arm attachment: transverse 1/4-inch bore in near socket
 // aligned to the drilled longitudinal moving tube and #17 screw.
 const S=[-280,C[1],48.305],rr=2.45;
 rcCut(B,S,Y,rr,-8,-.1);
 const P=(a,ro)=>{const x=S[0]+rr*Math.cos(a),z=S[2]+rr*Math.sin(a),q=dot(sub([x,C[1],z],C),V);return[x,C[1]-Math.sqrt(ro*ro-q*q),z]};
 for(let j=0;j<64;j++){const a=j*TAU/64,b=(j+1)*TAU/64,n=t=>[-Math.cos(t),0,-Math.sin(t)];quad(B,P(a,7),P(b,7),P(b,4.22),P(a,4.22),rcAl,n(a),n(b),n(b),n(a));}
}
// 070006672 cast crossbeam: hollow longitudinal sockets and transverse
// bronze-bushed tube seats; cast flanges leave both moving tube bores clear.
{
 const B=[];
 for(const y of [62.05,145.35]){
  rcRing(B,[rcX,y,rcTubeZ],rcSlope,-9.5,9.5,7.0,4.22,rcAl,.65);
  rcRing(B,[rcX,y,rcZ],[0,1,0],-5.7,5.7,8.3,5.83,rcAl,.65);
  for(const d of [-1,1]){
   const x1=rcX+d*3.4,x2=rcX+d*5.6;
   const P=[[x1,rcTubeZ+5.3],[x2,rcTubeZ+5.3],[x2,rcZ-5.9],[x1,rcZ-5.9]];
   rcAppend(B,rcPlate(P,[],y-3.1,y+3.1,rcAl,.32));
  }
 }
 // I-section cross-member, broad flanges merging into the cast sockets.
 const lo=69.0,hi=138.4;
 for(const z of [rcTubeZ-4.8,rcTubeZ+4.8])rcAppend(B,rcPlate([[rcX-8,z-1.25],[rcX+8,z-1.25],[rcX+8,z+1.25],[rcX-8,z+1.25]],[],lo,hi,rcAl,.5));
 rcAppend(B,rcPlate([[rcX-1.8,rcTubeZ-4.8],[rcX+1.8,rcTubeZ-4.8],[rcX+1.8,rcTubeZ+4.8],[rcX-1.8,rcTubeZ+4.8]],[],lo,hi,rcAl,.25));
 // Clamping stud seat and rubber bumper seating eye outside the far side.
 rcRing(B,[rcX+8,145.35,rcZ],[0,0,1],-4.4,5.8,4.25,2.42,rcAl,.32);
 rcAppend(B,rcPlate([[rcX+2,rcZ-4],[rcX+12,rcZ-4],[rcX+12,rcZ+4],[rcX+2,rcZ+4]],[],142.2,148.5,rcAl,.6));
 rcRing(B,[rcX+2,156.2,rcZ-9],[1,0,0],-3.0,5.0,5.1,3.25,rcAl,.5);
 rcAppend(B,rcPlate([[rcX-2,rcZ-12],[rcX+6,rcZ-12],[rcX+6,rcZ-5],[rcX-2,rcZ-5]],[],149,154,rcAl,.5));
 // Cast spring-stop lug at the inboard end of the torsion spring tang.
 rcAppend(B,rcPlate([[rcX-4.0,rcZ-8.2],[rcX-10.3,rcZ-8.2],[rcX-12.0,rcZ-6.0],[rcX-11.2,rcZ-3.3],[rcX-8.6,rcZ-3.3],[rcX-8.6,rcZ-5.7],[rcX-4.0,rcZ-5.7]],[],149.8,158.5,rcAl,.24));
 rcSocketDrills(B,[rcX,62.05,rcTubeZ],true);rcSocketDrills(B,[rcX,145.35,rcTubeZ]);
 rcCut(B,[rcX+8,145.35,rcZ],[0,0,1],2.40,-5,6.2);
 rcCut(B,[rcX+2,156.2,rcZ-9],[1,0,0],3.22,-3.1,5.1);
 rcG('rc-cast','rearcast',B,'moving-rear',[42,0,-25],true);
}
{
 const B=[],lo=-rcHalfTube,hi=rcHalfTube;
 rcRing(B,[rcX,rcY,rcZ],[0,1,0],lo,hi,5.79,4.68,rcSteel,.2);
 for(const y of [lo,hi-9.271])rcRing(B,[rcX,rcY,rcZ],[0,1,0],y,y+9.271,4.66,3.51,rcBronze,.13);
 rcG('rc-tube','reartubebushed',B,'moving-rear-tube',[0,110,0],true);
}
{
 const B=tightParts.tightroller.slice(),P=carriageMap([uc,tS,tV]);P[0]*=-1;
 fastMap(B,p=>[p[0]+rcX-P[0],p[1]+rcY-P[1],p[2]+rcZ-P[2]],n=>n);
 rcG('rc-pulley','tightroller',B,'moving-rear-pulley',[55,0,36],true);
}
// OEM 070006116 machined clamp stud: half-flat at the lower nose and
// threaded upper stem. Front casting uses the same article.
{
 const C=[rcX+8,145.35,rcZ],axis=[0,0,-1];
 const B=rcAx(fastMap(clampStudMesh(rcSteel),p=>[-p[0],p[1],-p[2]],n=>[-n[0],n[1],-n[2]]),C,axis);
 rcG('rc-clamp','clampstud',B,'moving-rear-hardware',[0,0,38],true);
 rcG('rc-keps','funnelkeps',rcAx(runKeps(0),[C[0],C[1],C[2]-5.8],axis),'moving-rear-hardware',[0,0,-51],true);
 rcG('rc-bumper','tripbumper',rcAx(runBumper(),[rcX+7,156.2,rcZ-9],[-1,0,0]),'moving-rear-hardware',[32,0,0],true);
}
// Rocker shaft extends through the bronze bushings; the material is
// separate from the black fork and the removable spring collar.
{
 const B=[],A=[0,1,0],C=[rcX,rcY,rcZ],lo=-76.5,hi=90;
 rcRing(B,C,A,lo+4.0,88.1,3.46,0,rcSteel,.12);
 // Short machined two-flat engagement at the rocker end and retainer land.
 const D=[],flat=a=>Math.min(3.46,2.7/Math.max(.0001,Math.abs(Math.cos(a))));
 ringSurface(D,lo,lo+4,(y,a)=>flat(a),rcSteel,1,96);
 radialFace(D,lo,()=>0,flat,rcSteel,96,false);
 rcAppend(B,rcAx(D,C,A));
 rcRing(B,C,A,88.1,88.9,3.20,0,rcSteel,.07);
 rcRing(B,C,A,88.9,hi,3.46,0,rcSteel,.17);
 rcG('rc-shaft','rockershaft',B,'moving-rear-shaft',[0,190,0]);
}
const rcRollCenters=rearRockerRollCenters,rcBall=rearRockerBallCenter;
{
 // 070006661: OEM photo and section 6-8 show a stamped D-shaped
 // plate, broad central clearance for the special nut, two separate
 // peripheral holes and two welded stepped roller journals. Keep both
 // roller axes fixed relative to the trip rod in the carriage.
 const plateLo=40.8,plateHi=43.25,cx=rcX+6.5,cz=rcZ+4.5,
       rx=27.3,rz=28.2,chord=rcX+17.6,
       a=Math.acos((chord-cx)/rx),P=[];
 for(let k=0;k<=96;k++){const t=a+(TAU-2*a)*k/96;P.push([cx+rx*Math.cos(t),cz+rz*Math.sin(t)]);}
 const B=rcPlate(P,[[rcX,rcZ,8.8],[rcX+11.5,rcZ-18.7,1.83],[rcX+12.0,rcZ+24.0,3.15]],plateLo,plateHi,rcBlack,.45);
 for(const [x,y,z] of rcRollCenters){
  const center=[x,plateHi,z],shoulderTop=y-3.75-plateHi,upper=z<rcZ+8;
  // OEM drawing detail: upper pin is shorter, with only a small
  // collar; lower pin projects farther and has a broad, long step.
  // Both have the same journal diameter and an actual circlip groove.
  if(upper){
   rcRing(B,center,[0,1,0],0,.55,2.92,0,rcBlack,.10);
   rcRing(B,center,[0,1,0],.55,shoulderTop,2.54,0,rcBlack,.07);
  }else{
   rcRing(B,center,[0,1,0],0,.80,3.58,0,rcBlack,.16);
   rcRing(B,center,[0,1,0],.80,shoulderTop,3.24,0,rcBlack,.12);
  }
  rcRing(B,center,[0,1,0],shoulderTop,y+3.75-plateHi,2.31,0,rcBlack,.10);
  rcRing(B,center,[0,1,0],y+3.75-plateHi,y+4.50-plateHi,2.08,0,rcBlack,.04);
  rcRing(B,center,[0,1,0],y+4.50-plateHi,y+5.05-plateHi,2.31,0,rcBlack,.10);
 }
 rcG('rc-rocker','rockerweld',B,'moving-rear-rocker',[0,-58,0]);
 for(const [i,C] of rcRollCenters.entries()){
  const B=[];
  const D=[];
 cylinder(D,4.55,5,-3.75,-3.30,rcNylon);cylinder(D,5,5,-3.30,3.30,rcNylon);cylinder(D,5,4.55,3.30,3.75,rcNylon);
 cylinder(D,3.1,3.1,-3.75,-2.7,rcNylon,true);cylinder(D,2.35,2.35,-2.7,2.7,rcNylon,true);cylinder(D,3.1,3.1,2.7,3.75,rcNylon,true);
 for(const sign of [-1,1]){annulus(D,4.55,3.1,sign*3.75,rcNylon,sign>0);annulus(D,3.1,2.35,sign*2.7,rcNylon,sign<0);}
 rcAppend(B,rcAx(D,C));
  rcG('rc-nylon'+i,'actuatorroller',B,'moving-rear-rollers',[0,20+i*10,0]);
  const R=2.95,ri=2.12,gap=.36,outline=[];
  for(let j=0;j<=100;j++){const a=gap+(TAU-2*gap)*j/100,Rr=R+1.1*Math.exp(-Math.pow(Math.min(a-gap,TAU-gap-a)/.18,2));outline.push([Rr*Math.cos(a),Rr*Math.sin(a)])}
  for(let j=100;j>=0;j--){const a=gap+(TAU-2*gap)*j/100;outline.push([ri*Math.cos(a),ri*Math.sin(a)])}
  const ring=rcPlate(outline,[[3.15*Math.cos(.49),3.15*Math.sin(.49),.27],[3.15*Math.cos(-.49),3.15*Math.sin(-.49),.27]],0,.75,rcBlack,.06);
  rcG('rc-clip'+i,'rockerexternalring',rcAx(ring,[C[0],C[1]+3.75,C[2]]),'moving-rear-hardware',[0,42+i*9,0]);
 }
}
// Rocker nut is drawn as a hexagonal collar with a reduced projecting
// journal; its set screw enters radially. No catalogue dimensions given.
{
 const B=[],R=5.75,hex=a=>polyR(a,R,6);
 ringSurface(B,33.0,36.8,(y,a)=>Math.min(hex(a),R-.44+Math.min(1,(y-33)/.45,(36.8-y)/.45)*.44),rcBlack,10,96);
 radialFace(B,33.0,()=>3.5,hex,rcSteel,96,false);radialFace(B,36.8,()=>3.5,hex,rcSteel,96,true);
 cylinder(B,3.50,3.50,33,36.8,rcSteel,true);
 rcRing(B,[0,0,0],[0,1,0],29.7,33,3.35,2.5,rcSteel,.15);
 // The special nut must seat inside the larger central aperture of
 // the rocker, not leave the plate floating on a narrow shaft.
 rcRing(B,[0,0,0],[0,1,0],36.8,40.8,9.45,3.5,rcSteel,.22);
 rcRing(B,[0,0,0],[0,1,0],40.8,43.25,8.63,3.5,rcSteel,.14);
 // Small transverse recessed set screw, integrated SKU.
 rcRing(B,[4.45,34.8,0],[1,0,0],0,1.2,1.55,0,rcSteel,.12);
 rcG('rc-specialnut','specialrockernut',rcAx(B,[rcX,0,rcZ]),'moving-rear-hardware',[0,-32,0]);
}
{
 // 070006029: original AMF & Bowl-Easy photographs and exploded
 // view 6-8 show a slender, symmetric connecting bar with two equal
 // full-size eyes, gently flared neck and rounded transitions.
 // The first eye fits the special nut journal; the ball stud actually
 // attaches to the separate small hole of the D-shaped rocker plate.
 const A=[rcX,rcZ],T=unit([20,17.5]),V=[-T[1],T[0]],L=42.0,
       C=[A[0]+L*T[0],A[1]+L*T[1]],
       Reye=5.35,bore=3.56,neck=1.68,t=.60,P=[];
 const add=(u,v)=>P.push([A[0]+u*T[0]+v*V[0],A[1]+u*T[1]+v*V[1]]);
 const x=Reye*Math.cos(t),z=Reye*Math.sin(t);
 const blend=(a,b,c,d)=>{for(let j=1;j<=12;j++){const q=j/12,k=1-q;add(k*k*k*a[0]+3*k*k*q*b[0]+3*k*q*q*c[0]+q*q*q*d[0],k*k*k*a[1]+3*k*k*q*b[1]+3*k*q*q*c[1]+q*q*q*d[1]);}};
 for(let j=0;j<=72;j++){const q=t+(TAU-2*t)*j/72;add(Reye*Math.cos(q),Reye*Math.sin(q));}
 blend([x,-z],[x+.7,-z+1.0],[6.6,-neck],[8.1,-neck]);
 add(L-8.1,-neck);
 blend([L-8.1,-neck],[L-6.6,-neck],[L-x-.7,-z+1.0],[L-x,-z]);
 for(let j=1;j<=72;j++){const q=PI+t+(TAU-2*t)*j/72;add(L+Reye*Math.cos(q),Reye*Math.sin(q));}
 blend([L-x,z],[L-x-.7,z-1.0],[L-6.6,neck],[L-8.1,neck]);
 add(8.1,neck);
 blend([8.1,neck],[6.6,neck],[x+.7,z-1.0],[x,z]);
 P.pop(); // closed by rcPlate
 const B=rcPlate(P,[[...A,bore],[...C,bore]],30.2,31.75,rcBlack,.20);
 rcG('rc-link','rockerlink',B,'moving-rear-link',[0,-46,0]);
 // 090004110 ball stud: machined spherical head, wrench shoulder,
 // #10-32 male threaded end enters the small rocker plate hole.
 const D=[],ballR=2.45,brass=[.60,.53,.34],edge=[.72,.65,.47],pitch=fastIn/32,tr=.190*fastIn/2,root=tr-.61*pitch;
 for(let j=0;j<36;j++){
  const a=-Math.PI/2+Math.PI*j/36,b=-Math.PI/2+Math.PI*(j+1)/36;
  if(b>Math.PI/2-.55)break;
  cylinder(D,ballR*Math.cos(a),ballR*Math.cos(b),ballR*Math.sin(a),ballR*Math.sin(b),brass);
 }
 cylinder(D,1.46,1.25,1.74,2.3,brass);cylinder(D,1.25,1.9,2.3,2.8,brass);
 const R=.3125*fastIn/Math.sqrt(3),outer=(y,a)=>Math.min(polyR(a,R,6),R-.30+Math.min(y-2.8,4.2-y)*1.9);
 ringSurface(D,2.8,4.2,outer,brass,10,96);
 annulus(D,R-.3,1.9,2.8,edge,false);annulus(D,R-.3,tr,4.2,edge,true);
 fastMaleThread(D,4.2,4.2+.44*fastIn,root,tr,pitch,4.2,brass);
 rcG('rc-ball','rockerballstud',rcAx(D,rcBall),'moving-rear-hardware',[0,-38,0]);
 const nut=fastFlexNut(root,tr,pitch,4.2-(43.25-rcBall[1]));
 rcG('rc-flexnut','flexnut1032',rcAx(nut,[rcBall[0],43.25,rcBall[2]]),'moving-rear-hardware',[0,36,0]);
}
{
 // 070006019 spring collar: user supplied original nylon sleeve
 // photograph shows exactly two diametrically opposed shallow, straight
 // slots on one end, smooth uninterrupted cylinder and continuous bore.
 const B=[],C=[rcX,0,rcZ],ro=6.1,ri=3.55,
       lo=167.1,base=180.8,hi=185.4,w=1.10,col=[.89,.87,.73],D=[];
 const ao=Math.asin(w/ro),ai=Math.asin(w/ri),N=96;
 // Full-length body up to the slot floors; no annular seam or fake cap.
 cylinder(D,ro-.28,ro,lo,lo+.28,col);
 cylinder(D,ro,ro,lo+.28,base,col);
 cylinder(D,ri+.20,ri,lo,lo+.20,col,true);
 cylinder(D,ri,ri,lo+.20,base,col,true);
 annulus(D,ro-.28,ri+.20,lo,col,false);
 // Two semicircular crown sectors. Different inner/outer arc angles
 // produce genuinely parallel slot walls instead of radial wedges.
 for(const h of [0,PI]){
  const oa=h+ao,ob=h+PI-ao,ia=h+ai,ib=h+PI-ai;
  cylinder(D,ro,ro,base,hi,col,false,oa,ob);
  cylinder(D,ri,ri,base,hi,col,true,ia,ib);
  for(let j=0;j<N;j++){
   const u=j/N,v=(j+1)/N;
   quad(D,pos(ri,ia+(ib-ia)*u,hi),pos(ro,oa+(ob-oa)*u,hi),
      pos(ro,oa+(ob-oa)*v,hi),pos(ri,ia+(ib-ia)*v,hi),col,[0,1,0]);
  }
 }
 // Two floors with cylindrical boundary arcs, and four parallel side
 // walls. A spring tang passes through the -X slot as illustrated.
 for(const h of [0,PI]){
  const xo=Math.cos(h)*Math.sqrt(ro*ro-w*w),xi=Math.cos(h)*Math.sqrt(ri*ri-w*w);
  for(const sign of [-1,1]){
   const z=sign*w,n=[0,0,-sign];
   quad(D,[xi,base,z],[xo,base,z],[xo,hi,z],[xi,hi,z],col,n);
  }
  for(let j=0;j<32;j++){
   const z0=-w+2*w*j/32,z1=-w+2*w*(j+1)/32,k=Math.cos(h);
   const X=(r,z)=>k*Math.sqrt(r*r-z*z);
   quad(D,[X(ri,z0),base,z0],[X(ro,z0),base,z0],[X(ro,z1),base,z1],[X(ri,z1),base,z1],col,[0,1,0]);
  }
 }
 rcAppend(B,rcAx(D,C));
 rcG('rc-collar','rockerspringcollar',B,'moving-rear-collar',[0,66,0]);
 const P=[],turns=10,startY=171.5,endY=190.0,cr=7.4;
 P.push([rcX-10.1,157.9,rcZ-4.8],[rcX-10.1,161.5,rcZ-5.4],[rcX-8.7,startY-1.9,rcZ-4.8],[rcX-cr,startY,rcZ]);
 for(let j=1;j<=turns*72;j++){
  const t=j/(turns*72),a=Math.PI+t*TAU*turns;P.push([rcX+cr*Math.cos(a),startY+(endY-startY)*t,rcZ+cr*Math.sin(a)]);
 }
 P.push([rcX-cr,endY+.65,rcZ],[rcX-4.6,endY+.8,rcZ],[rcX-4.6,185.3,rcZ],[rcX-3.9,184.9,rcZ]);
 rcG('rc-spring','rockertorsionspring',rcWire(P,.72,rcSteel),'moving-rear-spring',[11,77,5]);
 const outline=rcDisc(0,0,5.8,120),hole=Array.from({length:96},(_,k)=>{const a=k*TAU/96,r=(k%8===3||k%8===4)?3.2:4.3;return[r*Math.cos(a),r*Math.sin(a)]});
 rcG('rc-star','rockerpushring',rcAx(rcPlate(outline,[hole],0,.65,rcBlack,.05),[rcX,191.8,rcZ]),'moving-rear-hardware',[0,51,0]);
}
for(const p of rearCarriageExtra){p.moves=[{stage:'moving-carriage-slide',off:[-270,0,48.6],onlyGroup:true}];if(p.key==='rc-spring')p.waypoints=[[0,0,0],[-3,4,3],[11,77,5]];}



for(const v of rearCarriageExtra)v.geo=new Float32Array(v.geo);
return {rearCarriageExtra,rearCarriageCatalog};
})();
const {tripRodExtra,tripRodCatalog}=(()=>{
// 6-4 & 6-5, QubicaAMF XL i EDGE Distributor, manual 400-088-121.
// 6-5: 090006668 and all seven OEM parts. 6-4: pivot mounting and
// 070006845 cable. OEM photographs 090006663, 090006665, 090006668,
// 070006691, 701712097, 070006685; cable image 070011170 (supersession).
// Geometry estimated visually; interfaces are registered to the actual
// existing model, not claimed to be manufacturing/timing dimensions.
const tripRodCatalog=[
 {id:'triprod',code:'090-006-668',name:'Trip Rod Assembly'},
 {id:'tripstoprod',code:'090-006-663',name:'Trip Stop Rod Assembly'},
 {id:'tripcasting',code:'090-006-665',name:'Trip Support Casting'},
 {id:'tripblade',code:'070-006-691',name:'Trip Arm Stop Blade'},
 {id:'tripbronze',code:'701-712-097',name:'Bearing, Spyralign, Bronze, .375'},
 {id:'tripcable',code:'070-006-845',name:'Trip Cable Assembly'},
 {id:'trippivot',code:'070-006-685',name:'Pivot'}
];
const tripRodGeometry=(()=>{
 const parts=[],steel=[.25,.27,.29],steelFace=[.33,.35,.37],
   cast=[.66,.68,.69],mach=[.77,.78,.79],blade=[.205,.215,.226],
   bronze=[.62,.46,.25],black=[.215,.22,.225],wire=[.59,.61,.63],silver=[.69,.71,.73];
 const grp=['triprod'],maxGap=1/16*fastIn,rodR=.375*fastIn/2,
   P=[34.45,33.7,24.5],rodPoint=x=>[x,52.5,76.1-.18*(x+296)],
   A=unit([-1,0,.18]),frontP=[-407.9071688830827,62.45,96.28766393176409],
   frontA=A; // OEM terminal journal is parallel to the long rod.
 const V=(a,b,t)=>a.map((x,i)=>x+b[i]*t),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const norm=(a,b)=>unit(sub(b,a)),add=(key,id,groups,geo,stage,off)=>{
  if(!geo.length)throw Error('empty '+key);parts.push({key,id,groups,geo,stage,off});
 };
 // A local solid generated about its y axis is aligned to a real axle.
 // All screw/cup axes share actual bores with their adjoining meshes.
 function aligned(buf,o,d){
  d=unit(d);
  let u=unit(cross(Math.abs(d[2])>.9?[0,1,0]:[0,0,1],d)),v=unit(cross(u,d));
  const n=p=>[0,1,2].map(i=>u[i]*p[0]+d[i]*p[1]+v[i]*p[2]);
  return fastMap(buf,p=>n(p).map((q,i)=>q+o[i]),n);
 }
 function turning(profile,col,origin,axis,insideCol=col){
  const B=[];
  for(let j=1;j<profile.length;j++){
   const [r,a]=profile[j-1],[s,b]=profile[j],c=a>b?insideCol:col;
   if(Math.abs(b-a)<1e-8)annulus(B,Math.max(r,s),Math.min(r,s),a,c,s<r);
   else if(b>a)cylinder(B,r,s,a,b,c);
   else cylinder(B,s,r,b,a,c,true);
  }
  return aligned(B,origin,axis);
 }
 function ring(o,d,h,ro,ri,col,bev=.28,inner=col){
  return turning([[ri,0],[ro-bev,0],[ro,bev],[ro,h-bev],[ro-bev,h],[ri,h],[ri,0]],col,o,d,inner);
 }
 function closeSolid(o,d,h,ro,col,bev=.18){
  return turning([[0,0],[ro-bev,0],[ro,bev],[ro,h-bev],[ro-bev,h],[0,h]],col,o,d);
 }
 function append(B,C){for(let i=0;i<C.length;i++)B.push(C[i]);return B}
 // Swept round material; rounded quadratic fillets preserve the actual
 // dogleg/ends, unlike intersecting cylinders with blunt corners.
 function rounded(points,trim=3,N=14){
  const out=[points[0]];
  for(let i=1;i+1<points.length;i++){
   const p=points[i],a=points[i-1],b=points[i+1],u=norm(p,a),v=norm(p,b),
     r=Math.min(trim,.40*Math.hypot(...sub(p,a)),.40*Math.hypot(...sub(b,p))),q=V(p,u,r),s=V(p,v,r);
   out.push(q);
   for(let k=1;k<=N;k++){let t=k/N;out.push(mix(mix(q,p,t),mix(p,s,t),t))}
  }
  return out.concat([points.at(-1)]);
 }
 function swept(points,r,col,N=40){
  const B=[],frames=[];
  for(let i=0;i<points.length;i++){
   const d=norm(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]);
   const m=unit(cross(Math.abs(d[2])>.93?[0,1,0]:[0,0,1],d)),n=unit(cross(m,d));
   frames.push({d,m,n});
  }
  const pt=(i,a)=>{
   const {m,n}=frames[i],q=m.map((x,k)=>Math.cos(a)*x+Math.sin(a)*n[k]);
   return [V(points[i],q,r),q]
  };
  for(let i=0;i+1<points.length;i++)for(let j=0;j<N;j++){
   const a=j*TAU/N,b=(j+1)*TAU/N,[p,pn]=pt(i,a),[q,qn]=pt(i,b),[Q,Qn]=pt(i+1,b),[P,Pn]=pt(i+1,a);
   quad(B,p,q,Q,P,col,pn,qn,Qn,Pn)
  }
  for(let i of [0,points.length-1])for(let j=0;j<N;j++){
   const [p]=pt(i,j*TAU/N),[q]=pt(i,(j+1)*TAU/N),d=frames[i].d.map(t=>t*(i?1:-1));
   tri(B,points[i],p,q,col,d)
  }
  return B
 }
 // The 6-5 drawing and OEM photographs show a straight steel tube,
 // a keyed rear nose and a short two-bend crank at the opposite end.
 // Keep the established carriage/roller axes; the cast linkage and
 // swept terminal dimensions are visual, not measured OEM dimensions.
 const Xd=[1,0,0],xpivot=10.4,bearingOD=.628*fastIn/2,bearingID=.375*fastIn/2,
   tripAnchor=rodPoint(9.5),rodHubO=V(tripAnchor,A,20),rodHubL=8.6,rodBodyO=V(rodHubO,A,rodHubL),
   keySeat=V(rodHubO,A,3.0),keyLen=rodHubL-3.0,
   rodEnd=rodPoint(-385),rodL=Math.hypot(...sub(rodEnd,rodBodyO));
 const rod=[];
 // Cast, journal, and blade/bolt axes use the rod's actual direction.
 // The large bearing near face remains on the mounting bracket.
 const tripC=-A[0],tripS=A[2],tripFrameDir=q=>[tripC*q[0]+tripS*q[2],q[1],-tripS*q[0]+tripC*q[2]],
   tripFramePoint=q=>V(tripAnchor,tripFrameDir(sub(q,tripAnchor)),1),
   tripLocalPoint=q=>{const d=sub(q,tripAnchor);return V(tripAnchor,[tripC*d[0]-tripS*d[2],d[1],tripS*d[0]+tripC*d[2]],1)},
   bearingLocal=tripLocalPoint([35.22,P[1],P[2]]),earLocal=tripLocalPoint([27.725,37.5,19.95]).map((v,k)=>v+[-9,-4.5,-1.7][k]);
 // Tangent circular arcs of constant diameter replace the tight quadratic
 // bends. Each bend radius exceeds the round stock radius.
 function circularCorners(points,desired=5.0,N=28){
  const result=[points[0]];
  for(let i=1;i+1<points.length;i++){
   const p=points[i],u=norm(points[i-1],p),v=norm(p,points[i+1]),theta=Math.acos(Math.max(-1,Math.min(1,dot(u,v))));
   if(theta<.01){result.push(p);continue}
   const ratio=Math.tan(theta/2),trim=Math.min(desired*ratio,.45*Math.hypot(...sub(p,points[i-1])),.45*Math.hypot(...sub(points[i+1],p))),
     R=trim/ratio,w=unit(sub(v,u.map(x=>x*dot(u,v)))),q=V(p,u,-trim),c=V(q,w,R);
   for(let j=0;j<=N;j++){const a=theta*j/N;result.push(V(V(c,w,-R*Math.cos(a)),u,R*Math.sin(a)))}
  }
  result.push(points.at(-1));return result;
 }

 // The keyed end seats in the casting with two planar mating flats.
 // Both keyed sections use the same orientation and clearance.
 const keyed=(r,flat,a)=>Math.min(r,flat/Math.max(.0001,Math.abs(Math.sin(a))));
 const keyOuter=a=>keyed(3.28,2.92,a),keyInner=a=>keyed(3.35,2.99,a);
 const keyB=[];
 ringSurface(keyB,-keyLen,0,(_,a)=>keyOuter(a),steelFace,1,96);
 ringSurface(keyB,-keyLen,0,()=>2.37,steel,1,72,true);
 radialFace(keyB,-keyLen,()=>2.37,keyOuter,steelFace,96,false);
 radialFace(keyB,0,()=>2.37,keyOuter,steelFace,96,true);
 append(rod,aligned(keyB,rodBodyO,A));
 append(rod,turning([[2.37,0],[4.02,0],[4.12,.27],[4.12,1.67],[3.82,1.95],[rodR,1.95],[rodR,rodL-.38],[rodR-.18,rodL],[0,rodL],[0,18.8],[2.37,18.8],[2.37,0]],steel,rodBodyO,A,steelFace));
 // Visible pressed end sleeve. The journal is one continuous round
 // crank with two filleted corners, not a set of overlapping rods.
 append(rod,turning([[2.72,0],[3.53,0],[3.88,.36],[3.88,1.65],[3.57,2.0],[2.72,2.0],[2.72,0]],steelFace,V(rodEnd,A,-1.55),A));
 const elbow1=rodPoint(-397.0),elbow2=V(frontP,frontA,-dot(sub(frontP,elbow1),frontA)),
   journalEnd=V(frontP,frontA,6.7);
 append(rod,swept(circularCorners([V(rodEnd,A,-1.25),elbow1,elbow2,journalEnd],4.4,32),2.70,steel,64));
 // Two retaining-pin ends in the terminal sleeve, as in 6-5.
 for(const x of [-377.7,-382.0]){
   const c=rodPoint(x),q=V(c,[0,-1,0],rodR-.035);
   append(rod,closeSolid(q,[0,-1,0],.12,.46,black,.045));
 }
 add('trip-stop-rod','tripstoprod',grp,rod,'trip-rod-strip',[0,-76,28]);
 // The separate 6-4 pivot stays concentric with the 6-5 bearing.
 const pOrigin=[bearingLocal[0]-.02,bearingLocal[1],bearingLocal[2]];
 add('trip-link-pivot','trippivot',[],ring(pOrigin,Xd,xpivot,bearingID-.025,2.43,steel,.22,mach),'trip-pivot-strip',[60,0,0]);
 // 701712097: black cylindrical body, bronze bore, lip and serrated
 // retaining rim, with the nominal .375 ID and .628 OD.
 const pivotB=[],bushStart=bearingLocal,bushL=10.34;
 append(pivotB,ring(bushStart,Xd,bushL,bearingOD-.08,4.67,black,.18,black));
 append(pivotB,ring([bearingLocal[0]+.025,bearingLocal[1],bearingLocal[2]],Xd,bushL-.035,4.66,bearingID+.04,bronze,.12,bronze));
 const rim=turning([[4.68,0],[bearingOD,0],[bearingOD+.18,.13],[bearingOD+.18,.65],[bearingOD,.80],[4.68,.80],[4.68,0]],black,[bearingLocal[0]+9.53,bearingLocal[1],bearingLocal[2]],Xd);
 append(pivotB,rim);
 // Fine serrations are geometric, not a painted texture.
 for(let i=0;i<64;i++){
  const a=i*TAU/64,u=[0,Math.cos(a),Math.sin(a)],v=[0,-Math.sin(a),Math.cos(a)];
  const c=[bearingLocal[0]+9.93,bearingLocal[1]+(bearingOD+.12)*u[1],bearingLocal[2]+(bearingOD+.12)*u[2]],
    f=(dr,dt,dx)=>c.map((n,k)=>n+u[k]*dr+v[k]*dt+(k===0?dx:0));
  quad(pivotB,f(0,-.12,-.25),f(.13,0,-.25),f(.13,0,.25),f(0,-.12,.25),black);
  quad(pivotB,f(.13,0,-.25),f(0,.12,-.25),f(0,.12,.25),f(.13,0,.25),black);
 }
 add('trip-bearing','tripbronze',grp,pivotB,'trip-rod-strip',[63,0,0]);
 // 090006665: photo-corrected longer cast dogleg, increased eye spacing, curled terminal, rounded
 // middle ear and integral contact pad. Source: QubicaAMF WCS-090006665,
 // assembled WCS-090006668 (including reverse view), and manual 6-5.
 // Analytic CAD face mesh; planar normals remain flat, round bores retain
 // cylindrical normals. Generated offline by tools/build-trip-support.py.
 const earY=earLocal[1],earZ=earLocal[2],earP=[earY,earZ],earNear=earLocal[0]-6.85/2,earFar=earNear+6.85,earShift=earZ-19.95;
 const tripCastData=[9567,"OgZiEWAJAACBpAbyEGAJAACBpAbKE2AJAACBnAbLE2AJAACBlAbME2AJAACBjAbME2AJAACBpPzME2AJAACBh/zOE2AJAACBa/zSE2AJAACBUPzaE2AJAACBNvzkE2AJAACBHfzxE2AJAACBBfwBFGAJAACB8PsUFGAJAACB5vsdFGAJAACB5vvuEmAJAACBwPvAEmAJAACBxPvAEmAJAACBx/vBEmAJAACBy/vCEmAJAACBzvvDEmAJAACB0vvFEmAJAACB1fvHEmAJAACB2PvKEmAJAACB2vvNEmAJAACB3fvQEmAJAACB3/vTEmAJAACB4fvXEmAJAACB4/vbEmAJAACB5PvfEmAJAACB5fvjEmAJAACB5vvnEmAJAACB5vvqEmAJAACBOvrAEmAJAACBVPvUEWAJAACBYfvLEWAJAACBb/vDEWAJAACBfvu8EWAJAACBjfu4EWAJAACBnfu1EWAJAACBrfu0EWAJAACBfAW0EWAJAACBmgWyEWAJAACBuAWtEWAJAACB1QWkEWAJAACB8QWYEWAJAACBDAaJEWAJAACBJAZ3EWAJAACBDQY4EZ4JpKkAJwYcEZ4JpKkADQY4EZcJpKnxDgY5EY8JpqviEAY6EYgJqq7TEgY8EYEJrrPFFQY/EXsJtLi4GAZCEXUJu7+sHAZGEXAJw8ahIQZKEWsJzM6XJQZOEWcJ1deQKgZTEWQJ3+GJLwZYEWIJ6uuFNQZdEWAJ9fWCpAa/EGsJy86YpAbKEGcJ19mOpAbXEGMJ4+WHpAbkEGEJ8fKDpAbrEGAJ+PmBTQb4EIsJqK3YeQbYEHkJtrq0jgbKEHIJwMOlfAV2EZ4JAIEAfAV2EZcJAILxfAV4EY8JAIXifAV6EYgJAInTfAV9EYEJAJDFfAWBEXsJAJe4fAWGEXUJAKGsfAWLEXAJAKyhfAWREWsJALiXfAWXEWcJAMWQfAWeEWQJANOJfAWlEWIJAOKFfAWtEWAJAPGCkwV1EZ4J8YIAqgVxEZ4J44QAwAVqEZ4J1YkA1gVhEZ4Jx44A6gVVEZ4JupYA/AVHEZ4Jr58AkwV1EZcJ8YPxkwV2EY8J8obilAV5EYgJ8orTlAV8EYEJ85DFqgVxEZcJ44XxlAWAEXsJ9Ji4qgVyEY8J5IjilQWEEXUJ9aKsqwV1EYgJ5YzTlgWJEXAJ9qyhrAV4EYEJ5pPFlgWPEWsJ+LiXwAVqEZcJ1YnxrQV7EXsJ6Jq4lwWWEWcJ+cWQwQVsEY8J1ozirgWAEXUJ6qOsmAWcEWQJ+9OJwgVuEYgJ15DTrwWFEXAJ7a6hmQWjEWIJ/OKFwwVxEYEJ2pbFsAWLEWsJ77qX1gVhEZcJyI/xmQWrEWAJ/vGCxAV0EXsJ3J64sgWREWcJ8seQ1gViEY8JyZLixgV5EXUJ4KesswWYEWQJ9tSJ1wVkEYgJy5bTxwV+EXAJ47GhtQWfEWIJ+eKF2QVnEYEJzpvFyQWDEWsJ57yX6gVWEZcJu5fxtwWmEWAJ/PGC2gVrEXsJ0aO4zAWJEWcJ7MmQ6wVXEY8JvJni3QVvEXUJ1auszgWQEWQJ8daJ7AVZEYgJv53T3wV0EXAJ2rWh0AWWEWIJ9uOF7gVbEYEJwqLF4gV5EWsJ4L+X/QVIEZcJr5/x0wWdEWAJ+/KC8AVeEXsJx6m45AV/EWcJ5suQ/QVJEY8JsaHi8gViEXUJzLGs5wWFEWQJ7NiJ/wVLEYgJtKXT9QVnEXAJ0rqh6wWLEWIJ8uWFAQZNEYEJuKrF+AVsEWsJ2MSX7gWSEWAJ+fKCAwZQEXsJvbC4/AVxEWcJ4M+QBgZTEXUJw7esAAZ3EWQJ59qJCgZXEXAJyr+hAwZ9EWIJ7+eFDQZcEWsJ0smXCAaDEWAJ+POCEgZhEWcJ2tOQFgZmEWQJ492JGwZsEWIJ7emFHwZxEWAJ9vSCrft2EZ4JAIEArft2EZcJAILxrft4EY8JAIXirft6EYgJAInTrft9EYEJAJDFrfuBEXsJAJe4rfuGEXUJAKGsrfuLEXAJAKyhrfuREWsJALiXrfuXEWcJAMWQrfueEWQJANOJrfulEWIJAOKFrfutEWAJAPGCLPulEZ4Jr58ALfulEZcJr5/xLfumEY8JsaHiL/uoEYgJtKXTMfuqEYEJuKrFM/utEXsJvbC4NvuxEXUJw7esOvu1EXAJyr+hPfu5EWsJ0smXQvu+EWcJ2tOQRvvDEWQJ492JS/vJEWIJ7emFT/vOEWAJ9vSCP/uXEZ4JupYAU/uLEZ4Jx44AaPuCEZ4J1YkAf/t7EZ4J44QAlft3EZ4J8YIAP/uXEZcJu5fxQPuYEY8JvJniQfuaEYgJv53TU/uMEZcJyI/xQ/udEYEJwqLFVPuNEY8JyZLiRfugEXsJx6m4VfuPEYgJy5bTR/ukEXUJzLGsafuCEZcJ1YnxVvuSEYEJzpvFSvuoEXAJ0rqhafuEEY8J1oziWPuVEXsJ0aO4TvutEWsJ2MSXavuGEYgJ15DTWvuZEXUJ1ausUfuyEWcJ4M+Qf/t8EZcJ44Xxa/uJEYEJ2pbFXPueEXAJ2rWhVfu4EWQJ59qJf/t9EY8J5IjibPuMEXsJ3J64X/ujEWsJ4L+XWfu+EWIJ7+eFgPt/EYgJ5YzTbvuREXUJ4KesYvupEWcJ5suQlft4EZcJ8YPxXfvEEWAJ+POCgPuCEYEJ5pPFb/uWEXAJ47GhZfuvEWQJ7NiJlvt5EY8J8obigfuGEXsJ6Jq4cfubEWsJ57yXaPu1EWIJ8uWFlvt7EYgJ8orTgvuLEXUJ6qOsdPuhEWcJ7MmQa/u8EWAJ+fKClvt+EYEJ85DFg/uQEXAJ7a6hdvuoEWQJ8daJl/uCEXsJ9Ji4hfuVEWsJ77qXePuuEWIJ9uOFl/uHEXUJ9aKshvucEWcJ8seQe/u1EWAJ+/KCmPuMEXAJ9qyhiPuiEWQJ9tSJmfuSEWsJ+LiXifupEWIJ+eKFmfuYEWcJ+cWQi/uwEWAJ/PGCmvufEWQJ+9OJm/umEWIJ/OKFnPuuEWAJ/vGCovnuEp4Jr58Ar/nlEpMJsKDovvncEogJtKXTzvnVEn8JuqzA3vnPEnYJwrWu7/nKEm8Jy8GgAfrGEmkJ1s2TE/rDEmQJ4tyKJfrBEmEJ7+yEMPrAEmAJ9/aCwPuWFFYKAAV/e/vXFE8KABR9UPsAFUcKAB57JvsnFTwKACd5wPvYFE8KABR9wPsZFUAKACR6wPtXFSoKADN0wPuSFQwKAEFtwPvJFeYJAE5kwPv7FbsJAFpawPsnFokJAGROwPtNFlIJAG1BwPtrFhcJAHQzwPuCFtkIAHolwPuRFpgIAH0VwPuYFlYIAH8GwPuXFhQIAH/2wPuOFtIHAHzmwPt8FpIHAHjXwPtjFlUHAHLIwPtCFhsHAGq7wPsbFuYGAGGuwPvtFbYGAFajwPu5FYwGAEqZwPuBFWkGAD2QwPtFFU0GAC6KwPsGFTgGAB+FwPvEFCwGABCCwPuCFCgGAACBsPiCFCgGAACBsPiPFtgHAH3osPiAFp0HAHnasPhqFmQHAHTMsPhOFi0HAG2/sPgrFvoGAGWzsPgDFswGAFuosPjWFaIGAFGesPilFX4GAEWVsPhvFV8GADiOsPg3FUcGACuIsPj8FDYGAB2EsPi/FCwGAA+CG/mPFtgHAH3oG/mPFqYIAH0YG/mXFnIIAH4MG/mZFj8IAH8AG/mXFgwIAH70sPiPFqYIAH0YsPh1EqYIAIMYsPiFEuQIAIcnsPicEh8JAI01sPi7ElgJAJRDsPjfEowJAJ1PsPgKE7wJAKdasPg6E+YJALJksPhvEwoKAL9tsPioEygKAMx0sPjkEz4KANt5sPgiFE0KAOl9sPhiFFUKAPh/sPiiFFUKAAh/sPjiFE0KABd9sPggFT4KACV5sPhcFSgKADR0sPiVFQoKAEFtsPjKFeYJAE5ksPj6FbwJAFlasPglFowJAGNPsPhJFlgJAGxDsPhoFh8JAHM1sPh/FuQIAHknG/l1EqYIAIMYG/l1EtgHAIPoG/ltEgwIAIL0G/lrEj8IAIEAG/ltEnIIAIIMsPh1EtgHAIPosPhFFCwGAPGCsPgIFDYGAOOEsPjNE0cGANWIsPiVE18GAMiOsPhfE34GALuVsPguE6IGAK+esPgBE8wGAKWosPjZEvoGAJuzsPi2Ei0HAJO/sPiaEmQHAIzMsPiEEp0HAIfawPtDFCwGAPGCwPsEFDcGAOKFwPvHE0oGANSJwPuNE2MGAMaPwPtWE4QGALmXwPskE6sGAK2gwPv2EtcGAKKrwPvOEgkHAJm2wPutEj4HAJHDwPuREngHAIrRwPt9ErQHAIXfwPtwEvMHAILuwPtrEjIIAIH9wPttEnIIAIIMwPt3ErAIAIQbwPuIEu4IAIgpwPuhEikJAI43wPvAEmAJAJVFOvrAEmAJAJVFovnuEp4JAKBTr/nlEpMJAJ5RvvncEogJAJxOzvnVEn8JAJpM3vnPEnYJAJlK7/nKEm8JAJdIAfrGEmkJAJdHE/rDEmQJAJZGJfrBEmEJAJVFMPrAEmAJAJVFSvk4E+QJALJkc/kWE8cJAKldi/kBE7MJAKVYNvlKE/IJALZnJflgEwAKALtrGPl2Ew4KAMBuD/mLExoKAMVxCPmjEyUKAMtzA/m5Ey8KANB2AvnFEzQKANN3AvnREzgKANZ4AvkSFEoKAOV8AvlTFFQKAPV/AvmWFFYKAAV/yvleFScKADR0tfldFScKADR0oPlaFSkKADN0kflWFSoKADJ1gvlRFSwKADF1c/lKFS8KADB2ZflDFTIKAC52V/k6FTYKACx3SvkvFTkKACl4PfkkFT0KACZ5MfkXFUEKACN6JvkJFUUKACB7HPn5FEkKABx8FvnsFEsKABl8EPnfFE4KABZ9C/nRFFAKABN+B/nCFFIKAA9+BPmzFFQKAAx+A/mlFFUKAAh/nPpeFScKADR0FPs3FTcKACt4APtDFTIKAC527PpOFS4KADB11/pVFSsKADJ1wfpbFSgKADN0r/pdFScKADR05vtyFDAKfwAA5vuwFC4KfwAA5vvtFCQKfwAA5vspFRMKfwAA5vtiFfsJfwAA5vuXFdwJfwAA5vvIFbYJfwAA5vv0FYoJfwAA5vsbFloJfwAA5vs7FiUJfwAA5vtUFuwIfwAA5vtmFrEIfwAA5vtwFnQIfwAA5vtzFjYIfwAA5vtuFvgHfwAA5vthFrsHfwAA5vtNFoEHfwAA5vsyFkkHfwAA5vsQFhUHfwAA5vvoFeYGfwAA5vu6FbwGfwAA5vuHFZgGfwAA5vtRFXsGfwAA5vsXFWUGfwAA5vvbFFYGfwAA5vudFE8GfwAA5vtfFE8GfwAA5vsiFFcGfwAA5vvmE2cGfwAA5vusE34GfwAA5vt2E5wGfwAA5vtEE8EGfwAA5vsXE+wGfwAA5vvwEhsHfwAA5vvOElAHfwAA5vu0EogHfwAA5vuhEsMHfwAA5vuVEgAIfwAA5vuREj0IfwAA5vuVEnsIfwAA5vugErgIfwAA5vuzEvMIfwAA5vvNEisJfwAA5vvuEmAJfwAAxfuRFFUKEAR+yvuNFFUKIAJ7zvuIFFMKMAF20/uEFFEKPgBv1/uAFE4KTABm2/t9FEsKWf9b3vt6FEgKY/9Q4Pt4FEUKa/9F4vt2FEEKcf854/t0FD4Kdv8u5ftzFDoKev8j5ftzFDcKff8Y5vtyFDQKfgAN5vtyFDIKfwAHxPvAEmAJDJZEx/vBEmAJGJdDy/vCEmAJJJpCzvvDEmAJMJ1A0vvFEmAJO6I91fvHEmAJRqc62PvKEmAJT6022vvNEmAJWbQy3fvQEmAJYbwu3/vTEmAJaMQo4fvXEmAJb8wj4/vbEmAJdNUd5PvfEmAJeN8X5fvjEmAJfOgR5vvnEmAJfvIK5vvqEmAJf/kFx/uRFFUKGAR9y/uRFFQKJAN62vuAFEsKWQBbzvuRFFMKMAN23fuAFEkKYQBS0vuRFFEKOwNw3/uAFEYKaABJ1fuRFFAKRgNq4fuAFEMKbwA+2PuRFE0KTwNj4/uAFD8KdAA02vuRFEsKWQNb5PuAFDwKeAAp3fuRFEgKYQJS5fuAFDkKfAAd3/uRFEYKaAJJ5vuAFDUKfgAR4fuRFEIKbwI+x/uzFFMKGAt84/uRFD8KdAE0y/uzFFIKJAt55PuQFDwKeAEpzvuzFFEKMAt15fuQFDgKfAEd0vuzFE8KOwpw5vuQFDUKfgAR1fuzFE4KRgpq2PuzFEsKTwlj2vuyFEkKWQhb3fuyFEYKYQhS3/uyFEQKaAdIxPvYFE8KDBR94fuyFEAKbwY+x/vYFE4KGBR74/uxFD0KdAU0y/vYFE0KJBR45PuxFDoKeAQozvvXFEwKMBN05fuxFDcKfAMd0vvXFEsKOxJv5vuwFDMKfgIR1fvXFEkKRhFp2PvXFEcKTxBi2vvWFEQKWQ9axPv1FEkKDBt73fvWFEIKYQ1Rx/v1FEkKGBt63/vVFD8KaAxIy/v1FEgKJBp34fvVFDwKbwo+zvv1FEcKMBlz4/vUFDkKdAgz0vv0FEUKOxhu5PvUFDYKeAco5fvTFDIKfAUd1fv0FEMKRhdo5vvTFC8KfgMR2PvzFEEKTxVh2vvzFD8KWRRZ3fvyFDwKYRJQ3/vyFDoKaBBHxPsZFUAKDCR54fvxFDcKbw09x/sYFUAKGCN44/vwFDMKdAszy/sYFT8KJCJ15PvwFDAKeAkozvsYFT4KMCFx5fvvFC0KfAYc0vsXFTwKOyBs5vvuFCkKfgQR1fsXFToKRh5m2PsWFTgKTxxf2vsWFTYKWRpX3fsVFTQKYRdPxPs1FTcKDCp33/sUFTEKaBRGx/s1FTYKGCp14fsTFS4KbxI8y/s1FTYKJClz4/sSFSsKdA8yzvs0FTQKMCdv5PsRFSgKeAsn0vs0FTMKOyZq5fsQFSQKfAgc1fszFTEKRiRk5vsPFSEKfgUR2PszFS8KTyFd2vsyFS0KWR9W3fsxFSoKYRxN3/swFSgKaBhExPtXFSoKDDJ04fsvFSUKbxU7x/tXFSkKGDJy4/suFSIKdBExy/tWFSgKJDBw5PstFR8KeA4mzvtWFScKMC9s5fssFRsKfAob0vtVFSYKOy1n5vsqFRgKfgYQ1ftVFSQKRiph2PtUFSIKTydb2vtTFSAKWSRU3ftSFR0KYSFLxPtzFR0KDDlx3/tRFRsKaB1Dx/tyFRwKGDhv4ftPFRgKbxk5y/tyFRsKJDdt4/tOFRUKdBUvzvtxFRoKMDVp5PtNFRIKeBAl0vtxFRkKOzNk5ftLFQ8KfAwb1ftwFRcKRjBf5vtKFQwKfgcQ2PtvFRUKTy1Z2vtuFRMKWSlR3fttFREKYSVJ3/trFQ4KaCFBxPuSFQsKDEBt4ftqFQwKbxw4x/uSFQsKGD9r4/tpFQkKdBcuy/uRFQoKJD5p5PtnFQYKeBIkzvuRFQkKMDxl5ftmFQMKfA0a0vuQFQgKOzlh5vtkFf8JfggP1fuPFQYKRjZb2PuOFQQKTzJV2vuNFQIKWS5O3fuLFQAKYSpHxPusFfsJDEZp3/uKFf4JaCU/x/usFfsJGEVn4fuIFfsJbyA2y/urFfoJJERl4/uHFfgJdBotzvurFfkJMEJi5PuFFfUJeBUj0vuqFfgJOz9d5fuDFfIJfA8Z1fupFfYJRjtY5vuBFe8JfgkP2PuoFfQJTzdS2vumFfIJWTNM3fulFfAJYS5E3/ujFe4JaCk8xPvJFeYJDE1k4fuiFesJbyM0x/vJFeYJGExj4/ugFegJdB0ry/vIFeUJJEpg5PueFeYJeBcizvvHFeQJMEhd5fucFeMJfBAY0vvGFeMJO0VZ5vuaFeAJfgoO1fvFFeEJRkFU2PvEFeAJTz1O2vvDFd4JWThI3fvBFdwJYTJBxPvhFdIJDFNf3/u/FdkJaCw5x/vhFdIJGFJe4fu9FdcJbyYxy/vgFdEJJFBc4/u7FdUJdCApzvvfFdAJME1Z5Pu5FdIJeBkg0vveFc8JO0pV5fu3Fc8JfBIX1fvdFc4JRkZQ5vu1FcwJfgsO2PvcFcwJT0FL2vvaFcoJWTxF3fvYFcgJYTY+3/vXFcYJaDA3xPv7FboJDFla4fvVFcQJbykvx/v7FboJGFhY4/vSFcIJdCIny/v6FbkJJFZW5PvQFb8JeBsfzvv5FbkJMFNU5fvOFbwJfBMW0vv4FbcJO09Q5vvMFboJfgsN1fv3FbYJRktL2Pv1FbUJT0ZG2vvzFbMJWUBB3fvyFbEJYTo6xPsRFqQJDF5U3/vwFa8JaDM0x/sQFqMJGF1T4fvtFa0Jbywsy/sQFqMJJFtR4/vrFasJdCQlzvsPFqIJMFhP5PvpFagJeB0d0vsNFqEJO1RL5fvmFaYJfBQV1fsMFqAJRk9H5vvkFaMJfgwM2PsLFp4JT0pC2vsJFp0JWUQ93fsHFpsJYT033/sFFpkJaDYwxPsnFokJDGRO4fsCFpcJby8qx/snFogJGGJN4/sAFpUJdCciy/smFogJJGBL5Pv9FZIJeB4bzvslFocJMF1J5fv7FZAJfBYT0vskFoYJO1lF5vv4FY4Jfg0M1fsiFoUJRlRC2PshFoQJT0492vsfFoIJWUg43fsdFoEJYUEzxPs6Fm8JDGhI3/saFn8JaDktx/s5Fm8JGGdH4fsYFn0JbzEny/s5Fm4JJGRF4/sVFnsJdCkgzvs4Fm4JMGFD5PsTFnkJeCAZ0vs2Fm0JO1xA5fsQFncJfBcS1fs1FmwJRlc85vsNFnUJfg4L2PszFmsJT1I42vsxFmkJWUs03fsvFmgJYUQv3/stFmYJaDwpxPtNFlIJDGxB4fsqFmQJbzMkx/tMFlIJGGtA4/soFmIJdCsdy/tLFlEJJGg/5PslFmEJeCEXzvtKFlEJMGU95fsiFl8JfBgR0vtJFlAJO2A65vsfFl0Jfg4K1ftHFk8JRls32PtGFk4JT1Uz2vtEFk0JWU4v3ftBFksJYUcqxPtcFjYJDHA63/s/FkoJaD4lx/tcFjYJGG864fs8FkgJbzYgy/tbFjUJJGw44/s5FkcJdCwbzvtaFjUJMGg25Ps3FkUJeCMV0vtZFjQJO2Q05fs0FkMJfBkP1ftXFjMJRl4x5vsxFkEJfg8J2PtVFjIJT1gu2vtTFjEJWVEq3ftRFjAJYUkm3/tOFi8JaEAixPtrFhcJDHQz4ftLFi0Jbzcdx/trFhcJGHIy4/tJFiwJdC4Yy/tqFhcJJG8x5PtGFioJeCQTzvtpFhYJMGww5ftDFikJfBoN0vtnFhYJO2ct5vs/FicJfg8I1ftmFhUJRmEr2PtkFhQJT1so2vtiFhMJWVMl3ftfFhIJYUshxPt3FvkIDHcs3/tcFhEJaEIdx/t3FvkIGHUr4ftaFg8JbzkZy/t2FvkIJHIq4/tXFg4JdC8Vzvt1FvgIMG4p5PtUFg0JeCUQ0vtzFvgIO2kn5ftRFgsJfBsM1ftyFvcIRmQl5vtNFgoJfhAH2PtwFvYIT10i2vttFvUIWVUg3ftrFvUIYU0dxPuCFtkIDHkk3/toFvQIaEQZ4ftlFvIIbzsWx/uCFtkIGHck4/tiFvEIdDESy/uBFtkIJHUj5PtfFvAIeCYOzvuAFtgIMHEi5ftcFu8IfBsK0vt+FtgIO2wg5vtZFu4IfhAG1ft8FtcIRmYf2Pt6FtcIT18d2vt4FtYIWVca3ft2FtUIYU8YxPuLFrkIDHsd3/tzFtQIaEYVx/uKFrkIGHkc4ftwFtMIbzwSy/uJFrkIJHYc4/ttFtMIdDIPzvuIFrkIMHMb5PtqFtIIeCcM0vuHFrgIO20a5ftmFtEIfBwI1fuFFrgIRmcY5vtjFtAIfhEF2PuDFrcIT2AX2vuAFrcIWVkV3ft+FrYIYVATxPuRFpgIDH0V3/t7FrYIaEcRx/uRFpgIGHsV4ft4FrUIbz0Oy/uQFpgIJHgU4/t1FrQIdDIMzvuPFpgIMHQU5PtyFrMIeCgJ0vuNFpgIO28T5ftuFrMIfBwH5vtrFrIIfhEE1fuLFpcIRmkS2PuJFpcIT2IR2vuHFpcIWVoP3fuEFpYIYVEOxPuWFngIDH4N3/uBFpYIaEgMx/uVFncIGHwN4ft+FpUIbz4Ky/uUFncIJHkN4/t7FpUIdDMJzvuTFncIMHUM5Pt4FpQIeCgH0vuSFncIO3AM5ft1FpMIfB0F1fuQFncIRmoL5vtxFpMIfhED2PuOFncIT2MK2vuLFnYIWVsK3fuJFnYIYVIJxPuYFlYIDH4G3/uGFnYIaEgIx/uYFlYIGH0F4fuDFnYIbz4Hy/uXFlYIJHoF4/uAFnUIdDMFzvuWFlYIMHYF5Pt8FnUIeCgE0vuUFlYIO3AF5ft5FnQIfB0D1fuSFlYIRmoF5vt1FnQIfhEC2PuQFlYIT2ME2vuOFlYIWVsE3fuLFlYIYVIExPuZFjUIDH7+3/uIFlYIaEkDx/uYFjUIGH3+4fuFFlUIbz4Dy/uXFjUIJHr+4/uCFlUIdDQCzvuWFjUIMHb+5Pt/FlUIeCkC0vuVFjUIO3D+5ft7FlUIfB0B1fuTFjUIRmr+5vt4FlUIfhEB2PuRFjUIT2P+2vuOFjUIWVv+3fuMFjUIYVL+xPuXFhQIDH723/uJFjUIaEn/x/uXFhQIGHz24fuGFjUIbz7/y/uWFhQIJHn24/uCFjUIdDT/zvuVFhQIMHX35Pt/FjUIeCn/0vuTFhQIO3D35ft8FjUIfB3/1fuRFhQIRmr35vt4FjYIfhEA2PuPFhUIT2P42vuNFhUIWVv53fuKFhUIYVL5xPuTFvIHDH3u3/uHFhUIaEj6x/uTFvMHGHvu4fuEFhUIbz77y/uSFvMHJHjv4/uBFhYIdDT8zvuRFvMHMHXv5Pt9FhYIeCj95ft6FhYIfB3+0vuPFvMHO2/w5vt3FhcIfhH/1fuNFvMHRmnx2PuLFvQHT2Ly2vuJFvQHWVrz3fuGFvQHYVH0xPuOFtIHDHzm3/uDFvUHaEj2x/uNFtIHGHrn4fuAFvUHbz73y/uMFtMHJHfn4/t9FvYHdDP5zvuLFtMHMHPo5Pt6FvYHeCj60vuKFtMHO27p5ft2FvcHfB381fuIFtMHRmjq5vtzFvcHfhH+2PuGFtQHT2Hs2vuDFtQHWVnt3fuBFtUHYVHv3/t+FtYHaEfxxPuGFrEHDHre4ft7FtYHbz3zx/uFFrEHGHjf4/t4FtcHdDP1y/uEFrIHJHXg5Pt1FtcHeCj4zvuDFrIHMHLh5ftxFtgHfBz60vuCFrIHO2zi5vtuFtkHfhH81fuAFrMHRmbk2Pt+FrMHT2Dm2vt7FrQHWVjo3ft5FrUHYU/qxPt8FpIHDHjX3/t2FrUHaEbtx/t8FpIHGHbY4ftzFrYHbzzvy/t7FpMHJHPZ4/twFrcHdDLyzvt6FpMHMG/a5PttFrgHeCf10vt4FpQHO2rc5ftqFrkHfBz41ft2FpQHRmXe5vtmFroHfhH72Pt0FpUHT17g2vtyFpYHWVbj3ftwFpYHYU7l3/ttFpcHaEXpxPtwFnIHDHXQ4ftqFpgHbzvsx/twFnIHGHPQ4/tnFpkHdDHvy/tvFnMHJHDR5PtkFpsHeCbzzvtuFnMHMG3T5fthFpwHfBz30vtsFnQHO2jV5vtdFp0HfhD61ftqFnQHRmLX2PtoFnUHT1za2vtmFnYHWVTd3ftkFncHYUzgxPtjFlUHDHLJ3/thFngHaEPkx/tiFlUHGHDJ4fteFnkHbzroy/tiFlUHJG3L4/tbFnsHdDDszvthFlYHMGrM5PtYFnwHeCXw0vtfFlcHO2XP5ftVFn0HfBv11ftdFlgHRmDR5vtSFn8HfhD52PtcFlgHT1nV2vtZFlkHWVLY3ftXFlsHYUrc3/tUFlwHaEHgxPtTFjYHDG7B4ftSFl0Hbzjlx/tSFjYHGGzC4/tPFl8HdC/py/tRFjcHJGrE5PtMFmAHeCTuzvtQFjcHMGbG5ftJFmIHfBrz0vtPFjgHO2LI5vtGFmMHfhD41ftNFjkHRlzL2PtMFjoHT1bP2vtJFjsHWU/T3ftHFj0HYUfXxPtCFhsHDGq73/tFFj4HaD/cx/tCFhsHGGi84ftCFkAHbzbhy/tBFhwHJGa+4/s/FkEHdC3mzvtAFh0HMGPA5Ps8FkMHeCPs0vs/Fh0HO17D5fs5FkUHfBny1fs9Fh4HRlnG5vs2FkYHfg/32Ps7FiAHT1PK2vs5FiEHWUzO3fs3FiIHYUXT3/s1FiQHaD3YxPsuFv4GDGW04fsyFiYHbzTex/suFv8GGGS14/svFicHdCvky/stFv8GJGG35PstFikHeCLqzvssFgAHMF655fsqFisHfBjw0vsrFgEHO1q95vsnFi0Hfg/31fspFgIHRlXA2PsoFgMHT0/F2vsmFgUHWUnJ3fskFgYHYULPxPsbFuYGDGGu3/shFggHaDrUx/saFuYGGF+w4fsfFgoHbzLby/sZFucGJF2x4/scFgwHdCnhzvsZFugGMFq05PsaFg4HeCDo0vsXFukGO1a35fsXFhAHfBfv1fsWFuoGRlG75vsUFhIHfg722PsUFusGT0zA2vsSFu0GWUbF3fsQFu4GYT/L3/sOFvAGaDjRxPsDFswGDFuo4fsMFvIGbzDYx/sCFswGGFqp4/sJFvQGdCjfy/sCFs0GJFis5PsHFvYGeB/mzvsBFs0GMFWu5fsEFvkGfBbt0vsAFs8GO1Gy5vsCFvsGfg311fv/FdAGRky22Pv9FdEGT0e72vv7FdMGWULB3fv5FdUGYTvHxPvtFbYGDFaj3/v3FdcGaDTOx/vsFbYGGFWk4fv1FdkGby3Vy/vsFbcGJFOn4/vzFdsGdCXczvvrFbgGMFCp5PvwFd0GeB3k0vvqFbkGO0yt5fvuFeAGfBXs1fvpFboGRkiy5vvrFeIGfgz02PvnFbwGT0O32vvlFb4GWT693fvkFcAGYTjE3/viFcIGaDHLxPvSFZ8GDE+e4fvgFcQGbyrSx/vRFZ8GGE6f4/vdFcYGdCPay/vRFaAGJEyh5PvbFckGeBzizvvQFaEGMEqk5fvZFcsGfBTr0vvPFaIGO0eo5vvXFc4Gfgzz1fvOFaMGRkOt2PvNFaUGTz6z2vvLFacGWTm53fvJFakGYTTAxPu5FYwGDEqZ3/vIFasGaC7Hx/u5FYwGGEmb4fvGFa4GbyfPy/u4FY0GJEed4/vEFbAGdCDYzvu4FY4GMEWg5PvCFbMGeBng0vu3FY8GO0Gl5fu/FbUGfBLp1fu2FZEGRj6q5vu9FbgGfgvy2Pu0FZMGTzqv2vuzFZUGWTW23fuxFZcGYTC93/uwFZkGaCrFxPubFXgGDEKU4fuuFZwGbyTNx/ubFXkGGEKW4/usFZ4GdB7Wy/uaFXkGJECY5PuqFaEGeBjfzvuaFXoGMD6c5fuoFaQGfBHo0vuZFXwGOzug5vumFacGfgry1fuYFX0GRjim2PuXFX8GTzSs2vuWFYEGWTCz3fuUFYMGYSu6xPuBFWkGDDyR3/uTFYYGaCbCx/uBFWkGGDuS4fuRFYgGbyHLy/uAFWoGJDqV4/uPFYsGdBvUzvuAFWsGMDiY5PuOFY4GeBXd0vt/FWwGOzad5fuMFZEGfA/n1ft+FW4GRjOj5vuKFZQGfgnx2Pt9FXAGTy+p2vt8FXIGWSuw3ft7FXQGYSe43/t5FXcGaCPAxPtgFVkGDDWN4ft4FXoGbx7Jx/tgFVkGGDSP4/t2FXwGdBnTy/tgFVoGJDOR5Pt1FX8GeBPczvtfFVsGMDGV5ftzFYIGfA7m0vtfFVwGOy+a5vtxFYYGfgjx1fteFV4GRiyf2PtdFWAGTymm2vtcFWIGWSatxPtFFU0GDC6K3ftbFWUGYSK1x/tEFU0GGC2M3/taFWcGaB6+4ftYFWoGbxrHy/tEFU4GJCyPzvtEFU8GMCuS4/tXFW0GdBbR5PtWFXAGeBHb0vtDFVEGOymX5ftUFXMGfAzm1ftCFVIGRied5vtTFXYGfgfw2PtCFVQGTySk2vtBFVcGWSGr3ftAFVkGYR6z3/s/FVwGaBq8xPsiFUEGDCaH4fs+FV8GbxfGx/siFUEGGCWJ4/s9FWIGdBPQy/siFUIGJCSM5Ps7FWUGeA/azvshFUMGMCOQ5fs6FWgGfAvl0vshFUUGOyKV5vs5FWsGfgbw1fsgFUYGRiCb2PsgFUkGTx6h2vsfFUsGWRupxPsFFTkGDB+F3fseFU0GYRmyx/sFFTkGGB+H3/sdFVAGaBa7y/sFFToGJB6K4fscFVMGbxPEzvsFFTsGMB2O4/sbFVYGdA/P0vsEFT0GOxyT5PsaFVkGeAzZ1fsEFT4GRhqZ5fsZFV0GfAnk5vsYFWAGfgXv2PsDFUEGTxig2vsDFUMGWRao3fsCFUUGYRSw3/sCFUgGaBK6xPvhFDEGDBeE4fsBFUsGbw/Dx/vhFDEGGBaF4/sAFU4GdA3Oy/vhFDIGJBaI5Pv/FFEGeArZzvvhFDMGMBWM5fv+FFUGfAfk0vvhFDUGOxSR5vv9FFgGfgTv1fvgFDcGRhOX2PvgFDkGTxKe2vvgFDsGWRCmxPvEFCwGDBCD3fvfFD4GYQ+vx/vEFC0GGA+E3/vfFEEGaA25y/vEFC4GJA+H4fveFEQGbwvDzvvEFC8GMA+L4/vdFEcGdAnN0vvEFDAGOw6Q5PvdFEoGeAfY1fvDFDIGRg2X5fvcFE0GfAXj2PvDFDQGTwye5vvcFFEGfgPv2vvDFDcGWQum3fvDFDkGYQqu3/vCFDwGaAm4xPufFCkGDAeC4fvCFD8GbwjCx/ufFCoGGAeE4/vBFEIGdAbNy/ufFCoGJAeG5PvBFEYGeAXYzvufFCwGMAaK5fvBFEkGfATj0vufFC0GOwaQ5vvAFE0GfgLv1fufFC8GRgaW2PufFDEGTwWd2vufFDQGWQWlxPuCFCgGDACC3fueFDYGYQSux/uCFCkGGACD3/ueFDkGaAS3y/uCFCoGJACG4fueFDwGbwPCzvuCFCsGMACK4/ueFD8GdAPM0vuCFCwGOwCQ5PueFEMGeALX1fuCFC4GRgCW5fueFEYGfALj2PuCFDAGTwCd5vudFEoGfgHv2vuCFDMGWQCl3fuCFDUGYQCu3/uCFDgGaAC3xPtdFCkGDPeC4fuCFDsGbwDCx/tdFCoGGPeE4/uCFD8GdADMy/tdFCsGJPeH5PuCFEIGeADXzvtdFCwGMPiL5fuCFEUGfADj5vuCFEkGfgDv0vtdFC4GO/iQ1ftdFDAGRvmW2PtdFDIGT/mdxPtDFCwGDPGC2vtdFDQGWfqlx/tDFCwGGPGE3ftdFDcGYfquy/tDFC0GJPKH3/teFDoGaPu4zvtDFC8GMPKL4fteFD0Gb/zC0vtDFDAGO/OQ4/teFEAGdPzM1ftDFDIGRvOW5PteFEMGeP3Y5ftfFEcGfP7j2PtDFDQGT/Se5vtfFEoGfv/v2vtEFDYGWfWm3ftEFDkGYfau3/tEFDwGaPe44ftFFD8Gb/nCxPsaFDIGDOiE4/tFFEIGdPrNx/sbFDMGGOiG5PtGFEUGePvYy/sbFDQGJOiJ5ftGFEkGfP3jzvsbFDUGMOmM5vtGFEwGfv7v0vsbFDYGO+qS1fscFDgGRuuY2PscFDoGT+2fxPsEFDcGDOKF2vscFD0GWe6nx/sEFDgGGOOH3fsdFD8GYfCvy/sEFDkGJOOK3/seFEIGaPK5zvsFFDoGMOSO4fseFEUGb/TD0vsFFDsGO+WT4/sfFEgGdPbN1fsFFD0GRueZ5PsfFEwGePjY2PsGFD8GT+mg5fsgFE8GfPrj2vsGFEIGWeun5vshFFIGfv3v3fsHFEQGYe2w3/sIFEcGaO+54fsIFEoGb/HD4/sJFE0GdPTOxPvaE0MGDNiI5PsKFFAGePbZx/vaE0QGGNmK5fsLFFQGfPnky/vaE0UGJNqM5vsMFFcGfvzvzvvbE0YGMNuQ0vvbE0cGO92V1fvcE0kGRt+bxPvHE0oGDNSK2PvcE0sGT+Gix/vHE0oGGNSL2vvdE00GWeOqy/vIE0sGJNWO3fveE1AGYeayzvvIE0wGMNeS3/vfE1MGaOm70vvJE04GO9mX4fvgE1UGb+zF1fvJE1AGRtuc4/vhE1gGdPDP2PvKE1IGT92j5PviE1wGePPZ2vvLE1QGWeCr5fvjE18GfPfk3fvME1YGYeOz5vvkE2IGfvvw3/vNE1kGaOe84fvOE1wGb+rF4/vPE18GdO7Q5PvQE2IGePLaxPucE1wGDMqO5fvRE2UGfPblx/ucE10GGMqP5vvTE2gGfvrwy/udE10GJMySzvudE14GMM2W0vueE2AGO9CaxPuNE2QGDMaQ1fufE2IGRtKgx/uNE2QGGMeR2PugE2QGT9Wny/uOE2UGJMiU2vuhE2YGWdmuzvuOE2YGMMqX3fuiE2gGYd220vuPE2cGO8yc3/ujE2sGaOG+1fuQE2kGRs+i4fukE20Gb+XI2PuRE2sGT9Oo4/umE3AGdOrR2vuSE20GWdav5PunE3MGeO/b3fuTE28GYdq35fupE3YGfPPm3/uUE3IGaN+/5vuqE3oGfvnw4fuWE3UGb+PI4/uXE3cGdOjS5PuZE3oGeO3c5fuaE30GfPPmxPtiE30GDLyW5vucE4EGfvjxx/tiE30GGL2Xy/tiE34GJL6azvtjE38GMMGdxPtWE4QGDLmX0vtkE4AGO8Ohx/tXE4QGGLqZ1ftlE4IGRsemy/tXE4UGJLyb2PtmE4MGT8utzvtYE4YGML6e2vtnE4UGWc+z0vtZE4gGO8Gj3ftpE4gGYdS71ftaE4kGRsSo3/tqE4oGaNnD2PtbE4sGT8iu4ftsE40Gb97L2vtcE40GWc214/tuE48GdOTU3fteE48GYdK85PtwE5IGeOre3/tfE5EGaNfE5ftxE5UGfPDo4fthE5QGb93M5vtzE5gGfvfx4/tjE5cGdOPV5PtlE5kGeOne5ftnE5wGfPDo5vtpE58GfvbyxPssE6QGDK+fx/ssE6QGGLCgy/stE6UGJLKizvsuE6YGMLWl0vsvE6cGO7iq1fswE6kGRryu2PsxE6oGT8G02vszE6wGWca63fs0E64GYcvB3/s2E7AGaNLI4fs4E7MGb9jQ4/s6E7UGdN/Y5Ps8E7gGeObh5fs/E7oGfO3q5vtBE70GfvXzx/v8EtIGGKWry/v8EtMGJKetzvv9EtMGMKqw0vv+EtUGO66z1fsAE9YGRrK32PsBE9cGT7i82vsDE9kGWb3C3fsFE9sGYcTI3/sHE90GaMvO4fsJE98Gb9LV4/sME+EGdNrd5PsOE+MGeOLk5fsRE+YGfOvs5vsTE+gGfvP0xPvREgUHDJq2x/vREgUHGJu3y/vSEgYHJJ25zvvTEgcHMKG70vvUEggHO6W+1fvWEgkHRqrC2PvYEgoHT7DG2vvaEgsHWbbL3fvcEg0HYb3Q3/veEg8HaMXV4fvgEhAHb83b4/vjEhIHdNbi5PvmEhQHeN/o5fvpEhYHfOjv5vvrEhgHfvL2xPutEj0HDJHDx/uuEj4HGJPEy/uvEj4HJJXFzvuwEj8HMJnH0vuxEj8HO53K1fuzEkAHRqPN2Pu0EkEHT6nQ2vu3EkMHWbDU3fu5EkQHYbjY3/u7EkUHaMDd4fu+EkcHb8ni4/vBEkgHdNPn5PvEEkoHeNzs5fvHEksHfOfy5vvKEk0HfvH4xPuSEngHDIvRx/uSEngHGIzSy/uTEnkHJI/TzvuUEnkHMJPU0vuVEnoHO5jW1fuXEnoHRp3Y2PuZEnsHT6Tb2vubEnwHWave3fueEn0HYbTh3/ugEn4HaL3l4fujEn8Hb8bp4/umEoAHdNDt5PupEoIHeNrx5futEoMHfOX15vuwEoQHfvD6xPt9ErQHDIbfx/t+ErUHGIjgy/t/ErUHJIrgzvuAErUHMI7h0vuBErUHO5Pj1fuDErYHRpnk2PuFErcHT6Dm2vuIErcHWajo3fuKErgHYbHr3/uNErkHaLrt4fuQErkHb8Tw4/uTEroHdM7z5PuWErsHeNn15fuaErwHfOT45vudEr0Hfu/8xPtxEvMHDIPux/txEvMHGIXuy/tyEvMHJIjvzvtzEvMHMIvv0vt1EvMHO5Hw1ft3EvQHRpfx2Pt5EvQHT57y2vt7EvQHWabz3ft+EvUHYa/03/uBEvUHaLj24fuEEvUHb8L34/uHEvYHdM355PuKEvYHeNj65fuNEvcHfOP85vuREvcHfu/+xPtrEjIIDIL9x/tsEjIIGIP9y/ttEjIIJIb9zvtuEjIIMIr90vtwEjIIO5D91ftxEjIIRpb92PtzEjIIT53+2vt2EjIIWaX+3ft5EjIIYa7+3/t7EjIIaLf+4ft+EjMIb8L+4/uCEjMIdMz/5PuFEjMIeNf/5fuIEjMIfOP/5vuMEjMIfu8AxPtuEnIIDIIMx/tuEnIIGIQMy/tvEnEIJIcMzvtwEnEIMIsLxPtvEoAIDIMP0vtyEnEIO5ALx/twEoAIGIQP1ft0EnEIRpYKy/txEoAIJIcP2Pt2EnEIT50JzvtyEn8IMIsO2vt4EnEIWaUJ0vtzEn8IO5AO3ft7EnAIYa4I1ft1En8IRpcN3/t+EnAIaLgH2Pt3En8IT54M4fuBEnAIb8IG2vt6En8IWaYL4/uEEnAIdMwF3ft8En4IYa4K5PuHEm8IeNgE3/t/En4IaLgJ5fuLEm8IfOMD4fuCEn0Ib8II5vuOEm8Ifu8C4/uFEn0IdM0G5PuJEn0IeNgF5fuMEnwIfOMExPt3ErAIDIQb5vuQEnwIfu8Cx/t4ErAIGIYay/t5ErAIJIkazvt6ErAIMI0Z0vt7ErAIO5IYxPt7EsEIDIUf1ft9Eq8IRpgXx/t8EsEIGIce2Pt/Eq8IT58Vy/t9EsEIJIoe2vuCEq4IWacTzvt+EsEIMI4d3fuEEq4IYbAR0vt/EsAIO5Mb3/uHEq0IaLkP1fuBEsAIRpka4fuKEqwIb8MN2PuDEr8IT6AY4/uNEqwIdM0L2vuGEr8IWagW5PuQEqsIeNgJ3fuIEr4IYbAU5fuUEqoIfOQG3/uLEr0IaLoS5vuXEqoIfu8E4fuOEr0Ib8MP4/uRErwIdM4N5PuUErsIeNkKxPuJEu4IDIkp5fuYEroIfOQHx/uJEu4IGIop5vubErkIfu8Ey/uKEu0IJI0ozvuLEu0IMJEm0vuMEuwIO5Yl1fuOEuwIRpwjxPuQEgEJDIou2PuQEusIT6Igx/uQEgEJGIwt2vuTEuoIWaoey/uREgAJJI8s3fuVEukIYbIbzvuSEgAJMJIr3/uYEugIaLsY0vuTEv8IO5cp4fubEucIb8UU1fuVEv8IRp0n4/ueEuYIdM8R2PuXEv4IT6Qk5PuhEuUIeNoN2vuZEv0IWash5fukEuQIfOUJ3fucEvwIYbMe5vunEuMIfvAG3/ufEvsIaLwa4fuhEvoIb8YX4/ukEvkIdNATxPuhEigJDI435PunEvgIeNoPx/uhEigJGJA25furEvYIfOULy/uiEigJJJM15vuuEvUIfvAGzvujEicJMJYz0vulEicJO5sx1fumEiYJRqAu2PuoEiUJT6crxPusEj0JDJE82vuqEiQJWa4ox/usEj0JGJI73futEiMJYbYky/utEj0JJJU63/uvEiEJaL8gzvuuEjwJMJg44fuyEiAJb8gb0vuvEjsJO5014/u1Eh8JdNEX1fuxEjsJRqMz5Pu4Eh0JeNsS2PuzEjoJT6kv5fu7EhwJfOYN2vu1EjgJWbAr5vu+EhoJfvAI3fu3EjcJYbgn3/u6EjYJaMAj4fu8EjQJb8ke4/u/EjMJdNIZx/vAEmAJGJdD5PvCEjEJeNwTy/vBEl8JJJpC5fvFEjAJfOYOzvvCEl8JMJ1A5vvIEi4JfvEI0vvDEl4JO6E91fvFEl0JRqc52PvHElsJT6022vvJEloJWbMx3fvLElkJYbss3/vNElcJaMMn4fvQElYJb8si4/vTElQJdNQc5PvWElIJeN4W5fvYElAJfOgQ5vvbEk4JfvEJ5PveEl4JeN4X5fvgElwJfOgQ5vvjEloJfvIK5vsdFGAJfwAA5vtyFJ4JfwAA5vtyFJkJfwAA5vtxFJMJfwAA5vtvFI4JfwAA5vttFIkJfwAA5vtqFIQJfwAA5vtnFH8JfwAA5vtjFHsJfwAA5vtfFHcJfwAA5vtaFHMJfwAA5vtUFG8JfwAA5vtPFGwJfwAA5vtIFGkJfwAA5vtCFGYJfwAA5vs5FGQJfwAA5vsuFGEJfwAA5vsmFGAJfwAA5vuCFEIHfwAA5vtjFEQHfwAA5vtEFEoHfwAA5vsnFFMHfwAA5vsKFGAHfwAA5vvwE3EHfwAA5vvYE4QHfwAA5vvCE5oHfwAA5vuvE7MHfwAA5vugE84HfwAA5vuTE+sHfwAA5vuLEwkIfwAA5vuGEygIfwAA5vuFE0cIfwAA5vuIE2YIfwAA5vuPE4QIfwAA5vuZE6IIfwAA5vunE74IfwAA5vu4E9cIfwAA5vvME+8IfwAA5vvjEwQJfwAA5vv9ExYJfwAA5vsYFCUJfwAA5vs1FDAJfwAA5vtUFDgJfwAA5vtyFDwJfwAA5vuSFDwJfwAA5vuwFDgJfwAA5vvPFDAJfwAA5vvsFCUJfwAA5vsHFRYJfwAA5vshFQQJfwAA5vs4Fe8IfwAA5vtMFdcIfwAA5vtdFb0IfwAA5vtrFaIIfwAA5vt1FYQIfwAA5vt8FWYIfwAA5vt/FUcIfwAA5vt+FSgIfwAA5vt5FQkIfwAA5vtxFesHfwAA5vtkFc4HfwAA5vtVFbMHfwAA5vtCFZoHfwAA5vssFYQHfwAA5vsUFXEHfwAA5vv6FGAHfwAA5vvdFFMHfwAA5vvAFEoHfwAA5vuhFEQHfwAAGvxBFJ4JV1wA5vtyFJ4JV1wAGvxAFJcJV1zxGfw/FI8JVVriF/w+FIgJUlbTFfw7FIEJTVLFE/w5FHsJSEy4D/w1FHUJQUWsDPwxFHAJOj2hCPwtFGsJMjSXA/woFGcJKSuQ//skFGQJHyGJ+vseFGIJFRaF9fsZFGAJCwuC5vtyFJkJV1z15vtxFJMJVlvq5vtvFI4JVFnf5vttFIkJUlfU5vtqFIQJT1TK5vtmFH8JS1DA5vtiFHoJR0y35vteFHYJQ0eu5vtZFHIJPkGm5vtTFG4JODuf5vtNFGsJMjWY5vtHFGgJKy6S5vtBFGYJJSeN5vs3FGMJGx2H5vssFGEJEBGD5vslFGAJCAmCpPwKFJ4JAH8ApPwKFJcJAH7xpPwIFI8JAHvipPwGFIgJAHfTpPwDFIEJAHDFpPz/E3sJAGm4pPz6E3UJAF+spPz1E3AJAFShpPzvE2sJAEiXpPzpE2cJADuQpPziE2QJAC2JpPzbE2IJAB6FpPzTE2AJAA+CjvwLFJ4JDn4AefwPFJ4JG3wAZPwUFJ4JKHgAUPwcFJ4JNXMAPfwnFJ4JQW0AK/wzFJ4JTWUAjvwLFJcJDn3xjvwJFI8JDXvijfwHFIgJDXbTjfwEFIEJDHDFefwOFJcJG3vxjfwAFHsJC2i4ePwNFI8JGnjijPz8E3UJCl+sePwLFIgJGXTTjPz2E3AJCVShd/wIFIEJGG7FZPwUFJcJKHfxi/zxE2sJCEiXdvwEFHsJFma4Y/wTFI8JJ3XiivzqE2cJBjuQdfz/E3UJFF2sYvwRFIgJJnHTivzjE2QJBS2JdPz6E3AJElKhYvwOFIEJJGvFUPwcFJcJNXLxifzcE2IJAx6Fc/z1E2sJD0aXYPwKFHsJIWO4T/wbFI8JNHDiiPzVE2AJAg+CcfzuE2cJDTqQX/wGFHUJHlqsTvwZFIgJMmzTcPzoE2QJCiyJXfwBFHAJG1ChTfwWFIEJL2bFPPwmFJcJQWzxbvzhE2IJBx6FW/z7E2sJF0SXS/wSFHsJLF+4PPwlFI8JP2ribfzZE2AJAw+CWfz1E2cJEziQSfwOFHUJKFasO/wjFIgJPWbTV/zvE2QJDiuJR/wJFHAJI0yhOfwgFIEJOmDFKvwyFJcJTGTxVfzoE2IJCh2FRPwEFGsJHkKXN/wdFHsJNlq4KvwxFI8JSmLiUvzhE2AJBQ+CQvz+E2cJGTaQNfwZFHUJMVKsKPwvFIgJSF/TP/z4E2QJEymJMvwVFHAJK0ihJvwtFIEJRFrFPPzyE2IJDRyFL/wQFGsJJT6XJPwqFHsJP1O4OfzrE2AJBg6CLPwKFGcJHjOQIfwmFHUJOUysKPwEFGQJFyeJHvwiFHAJM0OhJPz+E2IJEBqFG/wdFGsJLDmXIfz4E2AJCA2CF/wYFGcJJC+QE/wTFGQJGySJDvwNFGIJEhiFCvwHFGAJCQyCjAYKFJ4JAH8AjAYKFJcJAH7xjAYIFI8JAHvijAYGFIgJAHfTjAYDFIEJAHDFjAb/E3sJAGm4jAb6E3UJAF+sjAb1E3AJAFShjAbvE2sJAEiXjAbpE2cJADuQjAbiE2QJAC2JjAbbE2IJAB6FjAbTE2AJAA+CpAYJFJ4JD34ApAYIFJcJD33ypAYHFJEJD3vkpAYFFIoJD3fXpAYDFIQJDnLKpAb/E34JDmy+pAb8E3gJDWSzpAb3E3MJDFuopAbyE28JC1GfpAbtE2oJCkaWpAbnE2cJCDqPpAbhE2QJBy6KpAbaE2IJBSGFpAbUE2EJAxODpAbPE2AJAgqBnAYJFJ4JCn8AlAYKFJ4JBX8AnAYJFJcJCn7ymAYJFJcJB37ynAYIFJEJCnzkmAYIFJEJB3zknAYGFIoJCnjXmAYGFIoJB3jXnAYEFIQJCXPKlwYEFIQJB3PKmwYAFH4JCWy+lwYBFH4JBmy+owb3E3MJC1uomwb9E3gJCGSzlwb9E3gJBmWzogbyE28JClGfmwb4E3MJB1uolwb4E3MJBVyoogbuE2sJCUiXmgbzE28JB1Gflgb0E28JBVKfoQboE2cJBzuQmgbvE2sJBkiXlgbvE2sJBEiXoAbhE2QJBi6KmQboE2cJBTuQowbaE2IJBSGFlgbpE2cJAzuQnwbbE2IJBCGFmQbiE2QJBC6KogbUE2EJAxODlQbiE2QJAy6KnwbUE2EJAhODmAbcE2IJAyGFlQbcE2IJAiGFmAbVE2EJAhODlQbVE2EJARSDMghZEkoKQACSxgbPEHQJQACS7wajE4wJQACS5AasE4YJQACS2Qa1E38JQACSzAa8E3gJQACSvwbCE3AJQACSsgbHE2gJQACSpAbKE2AJQACSpAbyEGAJQACSDQY4Ea0JpKkA8gXdDmYIAD2Q8gVQEboJAD2QnwjdDmYIAD2QnwjAEoIKAD2QJAjAEoIKAD2QJgi+EoEKAD2QMghZEkoKAD2QNgheEk0KAD2QOghkElAKAD2QPQhqElMKAD2QPwhwElcKAD2QQAh3EloKAD2QQQh+El4KAD2QQQiFEmIKAD2QQAiMEmYKAD2QPwiTEmkKAD2QPQiZEm0KAD2QOgigEnAKAD2QNgioEnUKAD2QMQixEnoKAD2QLAi4En0KAD2QxgbPEHQJAD2QpAa/EGsJAD2Qqga/EGwJAD2QsAbBEGwJAD2QtQbDEG0JAD2QuQbFEG4JAD2QvQbHEHAJAD2QwQbKEHEJAD2QwwbMEHMJAD2QJwYcEZ4JAD2QTQb4EIsJAD2QeQbYEHkJAD2QjgbKEHIJAD2QDQY4Ea0JAD2QAgZDEbMJAD2Q+gVJEbcJAD2QpAa/EGsJCcmOpAbKEGcJGtiLpAbXEGMJKeaLpAbkEGEJNfOOpAbrEGAJO/qQqga/EGwJFNKLsAbBEGwJHtuKtQbDEG0JJ+OKuQbFEG4JLeqLvQbHEHAJM/GNwQbKEHEJOfePwwbMEHMJPfyRfAV2ERYLAIEAAgZDEbMJq6EA+gVJEbcJsJ0A8gVQEboJtZkA8gVQERYLtZkAkQV1ERYL84IApgVyERYL5oQAugVsERYL2YcAzQVlERYLzIwA4AVbERYLwJIArft2ERYLAIEALPulERYLr58AP/uXERYLupYAU/uLERYLx44AaPuCERYL1YkAf/t7ERYL44QAlft3ERYL8YIASvk4E+QJr58Ac/kWE8cJr58Ai/kBE7MJr58ASvk4ExYLr58AGvxBFBYLV1wAJvsnFRYLV1wAJvsnFTwKV1wAwPuWFFYKV1wAe/vXFE8KV1wAUPsAFUcKV1wAxfuRFFUKV1wAyvuNFFUKV1wAzvuIFFMKV1wA0/uEFFEKV1wA1/uAFE4KV1wA2/t9FEsKV1wA3vt6FEgKV1wA4Pt4FEUKV1wA4vt2FEEKV1wA4/t0FD4KV1wA5ftzFDoKV1wA5ftzFDcKV1wA5vtyFDQKV1wA5vtyFDIKV1wA5vtyFDAKV1wAFPs3FTcKTGYAAPtDFTIKP24A7PpOFS4KMnUA1/pVFSsKJXkAwfpbFSgKF30Ar/pdFScKDH4AnPpeFScKAH8AnPpeFRYLAH8AFfs1FRYLTWUAA/tBFRYLQW0A8PpMFRYLNXMA3PpUFRYLKHgAx/pZFRYLG3wAsvpdFRYLDn4AyvleFScKAH8AyvleFRYLAH8AufldFScK9X8Ap/lbFSgK6n0AmflYFSkK4XsAjPlUFSsK2HkAf/lPFS0K0HYAc/lKFS8KyXIAZ/lEFTIKwW4AW/k8FTUKuWoAT/k0FTcKsmQARfkrFTsKq18AOvkhFT4KpVgAMPkWFUEKnlEAJ/kKFUQKmUoAH/n9FEgKk0IAGPnxFEoKjzoAEfnhFE0KijAACvnOFFEKhiQABfm6FFMKgxcAA/moFFUKggsAAvmWFFYKgQAAAvmWFBYLgQAAsvldFRYL8X4AmvlYFRYL4nsAg/lRFRYL03cAbflHFRYLxXAAWPk7FRYLuGkARfksFRYLrF8ANPkbFRYLoVQAJfkIFRYLl0gAGfnzFBYLkDsAD/ndFBYLiS0ACPnGFBYLhR4AA/muFBYLgg8AAvnREzgKgQAAAvkSFEoKgQAAAvlTFFQKgQAAAvnRExYLgQAANvlKE/IJoqoAJflgEwAKmLgAGPl2Ew4Kj8YAD/mLExoKidMACPmjEyUKheIAA/m5Ey8KgvEAAvnFEzQKgfgABPm5ExYLgvAACPmgExYLheEAEPmIExYLitIAGvlyExYLkcMAKPldExYLmbYAOPlJExYLo6kAivicEtgHgQAAivisEp0HgQAAivjEEmQHgQAAivjiEi8HgQAAivgHE/4GgQAAivgyE9EGgQAAivhhE6oGgQAAiviWE4oGgQAAivjNE3AGgQAAivgIFF0GgQAAivhFFFIGgQAAiviCFE4GgQAAivi/FFIGgQAAivj8FF0GgQAAivg3FXAGgQAAivhuFYoGgQAAivijFaoGgQAAivjSFdEGgQAAivj9Ff4GgQAAivgiFi8HgQAAivhAFmQHgQAAivhYFp0HgQAAivhoFtgHgQAArPiPFtgH8Xzop/iOFtgH4nnoo/iNFtgH1HXpn/iLFtgHxm/qm/iJFtgHuWjsl/iGFtgHrV/tlPiDFtgHo1Tvkfh/FtgHmUnxj/h7FtgHkT30jfh3FtgHizD2i/hzFtgHhiL5ivhuFtgHgxP8ivhrFtgHgQr+rPh1EtgH8YTop/h2EtgH4ofoo/h3EtgH1Ivpn/h5EtgHxpHqm/h7EtgHuZjsl/h+EtgHraHtlPiBEtgHo6zvkfiFEtgHmbfxj/iJEtgHkcP0jfiNEtgHi9D2i/iREtgHht75iviWEtgHg+38iviZEtgHgfb+rPiAFp0H8Xjap/h/Fp0H4nbbo/h+Fp4H1HLcn/h8Fp4Hxmzem/h6Fp8HuWXgl/h3FqAHrVzjlPh0FqEHo1LmkfhxFqIHmUfpj/htFqMHkTvtjfhqFqQHiy7xi/hlFqUHhiH2ivhhFqcHgxP6rPhqFmQH8XPMp/hpFmQH4nHNo/hoFmUH1G3Pn/hmFmUHxmfSrPhiFlQH8XHJm/hkFmYHuWDVp/hhFlQH4m/Kl/hiFmcHrVjYo/hgFlUH1GvMlPhfFmkHo0/dn/hfFlUHxmbOkfhcFmoHmUThm/hdFlYHuV/Sj/hYFmwHkTnnl/haFlgHrVfWjfhVFm0HiyzslPhXFlkHo03ai/hRFm8Hhh/ykfhUFlsHmUPfivhNFnEHgxL4j/hRFlwHkTjljfhNFl4HiyzrrPhNFi0H8Wy/i/hKFmAHhh/xp/hNFi4H4mrBivhGFmIHgxL3o/hMFi4H1GbDn/hKFi8HxmHGm/hIFjAHuVvKrPhBFhoH8Wq7l/hGFjIHrVPPp/hBFhsH4me8lPhDFjMHo0rUo/hAFhsH1GS/kfhAFjUHmUDan/g+FhwHxl/Cj/g9FjcHkTXgm/g8Fh4HuVjGjfg5FjkHiyrnl/g6Fh8HrVHLi/g2FjsHhh7ulPg3FiEHo0jRivgyFj4HgxH2kfg1FiMHmT7Xj/gxFiUHkTTerPgrFvoG8WSzjfguFicHiynlp/gqFvsG4mK1i/gqFikHhh3to/gpFvwG1F+4ivgnFiwHgxH1n/goFv0Gxlq7m/gmFv4GuVTAl/gkFgAHrU3FrPgaFuUG8WCulPgiFgIHo0TMp/gZFuYG4l6wkfgfFgQHmTvTo/gYFuYG1Fuzj/gcFgYHkTHan/gXFugGxla3jfgZFgkHiyfjm/gVFukGuVC8i/gVFgsHhhvrl/gTFusGrUrCivgSFg4HgxD0lPgRFu0Go0LIkfgOFu8GmTnQrPgDFswG8Vuoj/gLFvIGkS/Yp/gCFswG4lmqjfgIFvQGiyXho/gCFs0G1Fati/gFFvcGhhrqn/gAFs8GxlGxivgCFvoGgw/zm/j/FdAGuUy3l/j9FdIGrUW9lPj6FdQGoz7ErPjsFbUG8VWjkfj4FdcGmTbMp/jrFbYG4lSlj/j1FdkGkS3Vo/jrFbcG1FGojfjyFdwGiyPen/jpFbgGxk2ti/jvFd8Ghhnom/joFboGuUeyivjsFeIGgw7yl/jmFbwGrUG5lPjkFb4GozrBrPjWFaIG8VCfkfjiFcEGmTLJp/jVFaMG4k+hj/jfFcQGkSrSo/jVFaQG1EykjfjcFcYGiyHcn/jTFaUGxkipi/jZFcoGhhfnm/jSFacGuUOvivjWFc0Ggw3xl/jQFakGrT22lPjOFasGoze+kfjMFa4GmS/Gj/jKFbEGkSfQrPi5FYwG8UmZjfjHFbQGix/bp/i4FYwG4kibi/jFFbcGhhblo/i3FY0G1EWfivjCFbsGgw3xn/i2FY8GxkKkm/i1FZEGuT2ql/izFZMGrTixrPikFX4G8USWlPiyFZUGozK6p/ikFX8G4kOYkfiwFZgGmSvDo/ijFYAG1EGcj/itFZsGkSTOn/iiFYEGxj2hjfirFZ8GixzYm/ihFYMGuTmni/ipFaIGhhTkl/igFYUGrTSvivimFaYGgwzwlPieFYgGoy+4kficFYsGmSnBj/iaFY4GkSLMjfiYFZIGixrXrPiAFWkG8TyRi/iWFZUGhhPjp/iAFWkG4juTiviTFZkGgwvvo/h/FWoG1DmXn/h+FWwGxjacm/h9FW4GuTKjrPhvFWAG8TiPl/h8FXAGrS6rp/hvFWAG4jeRlPh7FXMGoym0o/huFWIG1DWVkfh5FXYGmSO+n/htFWMGxjKbj/h3FXkGkR3Jm/hsFWUGuS+hjfh1FX0GixfVl/hrFWgGrSupi/hzFYEGhhDilPhqFWoGoyazivhxFYUGgwnvkfhoFW4GmSG9j/hnFXEGkRvIjfhlFXQGixbUi/hjFXgGhg/hrPhEFU0G8S6KivhhFXwGgwnup/hEFU4G4i2No/hDFU8G1CuRn/hDFVAGximXrPg3FUgG8SuJm/hCFVMGuSaep/g2FUgG4iqMl/hBFVUGrSOmo/g2FUoG1CiQlPhAFVgGox+wn/g1FUsGxiaWkfg/FVsGmRu7m/g1FU0GuSSdj/g9FV8GkRfGl/g0FVAGrSGljfg8FWIGixLTlPgzFVMGox2vi/g6FWYGhg3gkfgxFVYGmRm6ivg5FWoGgwfuj/gwFVoGkRXGjfgvFV4GixDSi/gtFWIGhgzgivgsFWYGgwftrPgFFTkG8R+Gp/gFFTkG4h6Io/gFFTsG1B2Nn/gEFTwGxhySm/gEFT8GuRqal/gDFUEGrRiilPgCFUQGoxWskfgBFUgGmRK4j/gAFUsGkQ/Ejfj/FE8GiwzRi/j+FFMGhgjfivj9FFcGgwXtrPjEFCwG8RCDp/jEFC0G4g+Fo/jEFC4G1A+Kn/jEFDAGxg6Qm/jDFDIGuQ2Xl/jDFDUGrQyglPjDFDgGowurkfjCFDwGmQm2j/jCFD8GkQjCjfjBFEMGiwbQi/jBFEgGhgTeivjAFEwGgwLsrPiCFCgG8QCCp/iCFCkG4gCFo/iCFCoG1ACJn/iCFCwGxgCPm/iCFC4GuQCWl/iCFDEGrQCflPiCFDQGowCqkfiCFDgGmQC1j/iCFDsGkQDCjfiCFD8GiwDPi/iCFEQGhgDeiviCFEgGgwDsrPhFFCwG8fKDp/hFFC0G4vKFo/hFFC4G1PKKn/hFFDAGxvOQm/hFFDIGufSXl/hGFDUGrfWglPhGFDgGo/aqkfhGFDsGmfe2j/hHFD8GkfnCjfhHFEMGi/rQi/hIFEcGhvzeivhIFEsGg/7srPgIFDYG8eOFp/gIFDcG4uSIo/gJFDgG1OWMn/gJFDoGxuaSm/gKFDwGueiZl/gKFD8GreqilPgLFEIGo+yskfgMFEUGme+3j/gNFEkGkfLEjfgOFE0Gi/XRi/gPFFEGhvjeivgQFFUGg/vtrPjNE0gG8dWJp/jOE0gG4taMo/jOE0oG1NiQn/jPE0sGxtqWrPjAE00G8dKKm/jPE00Gudydp/jAE04G4tONl/jQE1AGrd+lo/jBE08G1NWRlPjRE1MGo+Ovn/jBE1AGxteXkfjTE1YGmee6m/jCE1MGudqej/jUE1oGkevGl/jDE1UGrd2mjfjVE14Gi/DSlPjEE1gGo+Gwi/jXE2IGhvTgkfjFE1sGmeW7ivjYE2YGg/ntj/jHE18GkenGjfjIE2IGi+7Ti/jKE2YGhvPgrPiVE2AG8ciPivjLE2oGg/nup/iVE2AG4smRo/iWE2IG1MuVn/iXE2MGxs6bm/iYE2UGudGhrPiEE2kG8cSRl/iZE2gGrdWpp/iEE2kG4sWTlPiaE2oGo9qzo/iFE2oG1MeXkficE24Gmd+9n/iGE2wGxsqcj/idE3EGkeXIm/iHE24Guc6jjfifE3QGi+rUl/iIE3AGrdKri/ihE3gGhvHhlPiJE3MGo9e0ivijE3wGg/fukfiLE3YGmd2+j/iNE3kGkePJjfiPE30Gi+nVrPhgE34G8byWi/iRE4EGhvDip/hgE38G4r2YiviTE4UGg/fvo/hhE4AG1L+cn/hiE4EGxsOhm/hjE4MGucenl/hkE4UGrcyvrPhLE4wG8beZlPhmE4gGo9G4p/hME4wG4ribkfhoE4sGmdfBo/hNE40G1Lufj/hqE44Gkd7Mn/hOE48Gxr6kjfhsE5IGi+bXm/hPE5EGucOqi/huE5UGhu3jl/hRE5MGrcixivhxE5kGg/XvlPhSE5UGo866kfhUE5gGmdXDj/hXE5sGkdzOrPguE6IG8bCfjfhZE58Gi+TYp/gvE6MG4rGhi/hbE6IGhuzko/gvE6QG1LSkivheE6YGg/Twn/gxE6UGxripm/gyE6cGub2vl/g0E6kGrcO2lPg2E6sGo8m+rPgYE7UG8aujkfg4E64GmdHGp/gZE7YG4qylj/g6E7EGkdnQo/gZE7cG1K+ojfg9E7QGi+Hbn/gbE7gGxrOti/g/E7cGhurlm/gcE7oGubmyivhCE7sGg/Pxl/geE7wGrb+5lPggE74Go8bBrPgBE8wG8aWokfgiE8EGmc7Jp/gCE8wG4qeqj/glE8QGkdbSo/gCE80G1KqtjfgoE8YGi9/cn/gEE88Gxq+xi/grE8oGhunnm/gFE9AGubS3ivguE80Gg/Pxl/gHE9IGrbu9lPgKE9QGo8LEkfgME9cGmcrMrPjqEuUG8aCuj/gPE9kGkdPVp/jrEuYG4qKwjfgSE9wGi93eo/jsEuYG1KWzi/gVE98Ghufon/jtEugGxqq3ivgYE+IGg/Lym/jvEukGubC8l/jxEusGrbbCrPjZEvoG8ZyzlPjzEu0Go77Ip/jaEvsG4p61kfj2Eu8GmcfQo/jbEvwG1KG4j/j5EvIGkdHYn/jcEv0Gxqa7jfj8EvQGi9vhm/jeEv4GuazAi/j/EvcGhubql/jgEgAHrbPFivgCE/oGg/HzlPjiEgIHo7zMkfjlEgQHmcXTj/joEgYHkc/arPjDEhoH8Za7jfjrEgkHi9njp/jDEhsH4pm8i/jvEgsHhuXro/jEEhsH1Jy/ivjyEg4Hg/D0n/jGEhwHxqHCm/jIEh4HuajGrPi3Ei0H8ZS/l/jKEh8Hra/Lp/i3Ei4H4pbBlPjNEiEHo7jRo/i4Ei4H1JrDkfjPEiMHmcLXn/i6Ei8Hxp/Gj/jTEiUHkczem/i8EjAHuaXKjfjWEicHi9fll/i+EjIHra3Pi/jaEikHhuPtlPjBEjMHo7bUivjdEiwHg+/1kfjEEjUHmcDaj/jHEjcHkcvgjfjLEjkHi9bnrPiiElQH8Y/Ji/jOEjsHhuLup/ijElQH4pHKivjSEj4Hg+/2o/ikElUH1JXMn/ilElUHxprOrPiaEmQH8Y3Mm/inElYHuaHSp/ibEmQH4o/Nl/iqElgHranWo/icEmUH1JPPlPitElkHo7Pan/ieEmUHxpnSkfiwElsHmb3fm/igEmYHuaDVj/izElwHkcjll/iiEmcHrajYjfi3El4Hi9TrlPilEmkHo7Hdi/i6EmAHhuHxkfioEmoHmbzhivi+EmIHg+73j/isEmwHkcfnjfivEm0Hi9Tsi/izEm8HhuHyrPiIEpEH8YnXivi3EnEHg+74p/iJEpEH4ovYo/iKEpIH1I/Zn/iMEpIHxpXbm/iOEpMHuZzel/iREpQHraXhlPiUEpUHo6/kkfiXEpYHmbnoj/ibEpcHkcXsjfieEpgHi9Lwi/iiEpoHht/1ivimEpsHg+36rPh3EtEH8YXmp/h4EtEH4ofno/h5EtEH1Ivnn/h7EtIHxpHpm/h9EtIHuZnql/h/EtMHraLslPiCEtMHo6zukfiGEtQHmbfxj/iKEtUHkcPzjfiNEtYHi9H2i/iSEtYHht75iviWEtcHg+38G/lDE9gHAAB/G/l1EtgHAAB/ivhDE9gHAAB/ivicEtgHAAB/sPh1EtgHAAB/rPh1EtgHAAB/p/h2EtgHAAB/o/h3EtgHAAB/n/h5EtgHAAB/m/h7EtgHAAB/l/h+EtgHAAB/lPiBEtgHAAB/kfiFEtgHAAB/j/iJEtgHAAB/jfiNEtgHAAB/i/iREtgHAAB/iviWEtgHAAB/iviZEtgHAAB/G/lDE9gHgQAAG/k5EwEIgQAAG/k0EyoIgQAAG/k0E1QIgQAAG/k5E30IgQAAG/lDE6YIgQAAG/l1EtgHgQAAG/ltEgwIgQAAG/lrEj8IgQAAG/ltEnIIgQAAG/l1EqYIgQAAG/l1EqYIAACBG/lDE6YIAACBsPh1EqYIAACBrPh1EqYIAACBp/h2EqYIAACBo/h3EqYIAACBn/h5EqYIAACBm/h7EqYIAACBl/h+EqYIAACBlPiBEqYIAACBkfiFEqYIAACBj/iJEqYIAACBjfiNEqYIAACBi/iREqYIAACBiviWEqYIAACBiviZEqYIAACBivicEqYIAACBivhDE6YIAACBrPh1EqYI8YQYp/h2EqYI4ocYo/h3EqYI1IsXn/h5EqYIxpEWm/h7EqYIuZgUl/h+EqYIraETlPiBEqYIo6wRkfiFEqYImbcPj/iJEqYIkcMMjfiNEqYIi9AKi/iREqYIht4HiviWEqYIg+0EiviZEqYIgfYCivicEqYIgQAArPiPFqYI8XwYp/iOFqYI4nkYo/iNFqYI1HUXn/iLFqYIxm8Wm/iJFqYIuWgUl/iGFqYIrV8TlPiDFqYIo1QRkfh/FqYImUkPj/h7FqYIkT0Mjfh3FqYIizAKi/hzFqYIhiIHivhuFqYIgxMEivhrFqYIgQoCivhoFqYIgQAAivisEuEIgQAAivjEEhoJgQAAivjiEk8JgQAAivgHE4AJgQAAivgyE60JgQAAivhhE9QJgQAAiviWE/QJgQAAivjNEw4KgQAAivgIFCEKgQAAivhFFCwKgQAAiviCFDAKgQAAivi/FCwKgQAAivj8FCEKgQAAivg3FQ4KgQAAivhuFfQJgQAAivijFdQJgQAAivjSFa0JgQAAivj9FYAJgQAAivgiFk8JgQAAivhAFhoJgQAAivhYFuEIgQAArPiFEuMI8Ygnp/iGEuMI4osmo/iHEuMI1I8ln/iJEuIIxpQjm/iLEuIIuZwgl/iOEuEIraQelPiREuAIo64akfiUEt8ImbkXj/iXEt4IkcUTjfibEtwIi9IPi/ifEtsIht8LivijEtoIg+0GrPicEh8J8Y01p/idEh8J4pA0o/ieEh4J1JQyn/igEh0Jxpkvm/iiEh0JuaAsl/ilEhsJragolPinEhoJo7IkkfiqEhkJmbwfj/iuEhcJkcgajfiyEhUJi9QUi/i1EhQJhuEOivi5EhIJg+4IrPi7ElgJ8ZVCp/i7ElcJ4pdBo/i9ElYJ1Js+n/i+ElUJxqA7rPjDEmQJ8ZZFm/jAElQJuaY3p/jDEmMJ4plEl/jCElMJra4zo/jEEmMJ1JxBlPjFElEJo7ctn/jGEmIJxqE+kfjIEk8JmcEnm/jIEmAJuag6j/jLEk0Jkcshl/jKEl8Jra81jfjPEksJi9cZlPjNEl0Jo7gvi/jSEkkJhuMSkfjPElsJmcIpivjWEkcJg+8Kj/jTElkJkcwijfjWElcJi9cbi/jaElUJhuMTrPjgEowJ8Z1PivjdElIJg+8Lp/jgEosJ4p9No/jhEosJ1KNKn/jjEooJxqdGrPjqEpkJ8aBSm/jkEogJua1Cp/jrEpgJ4qJQl/jmEoYJrbQ8o/jsEpgJ1KVNlPjpEoQJo702n/jtEpYJxqpJkfjsEoIJmcYum/jvEpUJubBEj/jvEoAJkc8nl/jxEpMJrbY+jfjyEn0Ji9oelPjzEpEJo744i/j1EnsJhuUVkfj2Eo8Jmccwivj4EngJg/AMj/j5EowJkdEojfj8EooJi9sfi/j/EocJhuYWrPgKE7wJ8adaivgCE4QJg/ENp/gLE7sJ4qlYo/gME7oJ1KxVn/gNE7kJxrFRm/gPE7cJubZLrPgYE8kJ8atdl/gRE7UJrbxFp/gZE8gJ4qxblPgTE7MJo8M9o/gZE8cJ1K9YkfgVE7EJmcw1n/gbE8YJxrNTj/gYE64JkdQsm/gcE8QJublOjfgbE6sJi94jl/geE8IJrb9Hi/geE6gJhugZlPggE8AJo8Y/ivghE6UJg/IOkfgiE70Jmc43j/glE7oJkdYujfgoE7gJi98krPg7E+YJ8bNki/grE7QJhukZp/g7E+UJ4rRiivguE7EJg/MPo/g8E+QJ1Lden/g9E+MJxrtZm/g+E+EJub9TrPhLE/IJ8bdnl/hAE98JrcVMp/hME/IJ4rhllPhCE9wJo8tEo/hNE/EJ1LthkfhEE9oJmdI7n/hOE+8Jxr5cj/hGE9cJkdoxm/hPE+0JucNWjfhJE9MJi+Iml/hRE+sJrchPi/hLE9AJhusblPhSE+kJo85GivhOE80Jg/QQkfhUE+YJmdU9j/hXE+MJkdwyjfhZE98Ji+QorPhvEwoK8b9si/hbE9wJhuwcp/hwEwkK4sFqivheE9gJg/QQo/hxEwgK1MNmn/hxEwcKxsZhm/hzEwUKucpbl/h0EwIKrc5TrPiEExUK8cRvlPh2EwAKo9RKp/iEExUK4sVtkfh3E/0JmdpAo/iFExQK1Mdpj/h5E/kJkeA1n/iGExIKxspkjfh7E/YJi+cqm/iHExAKuc5di/h+E/IJhu4el/iIEw4KrdJViviAE+8Jg/YRlPiJEwsKo9dMkfiLEwgKmd1Cj/iNEwUKkeM3rPioEycK8c1zjfiPEwEKi+krp/ipEycK4s5xi/iRE/0JhvAeo/ipEyUK1M9tiviTE/kJg/cRn/iqEyQKxtJnm/irEyIKudVgl/isEx8KrdlYrPjAEzEK8dJ2lPitExwKo91Pp/jAEzAK4tNzkfivExkKmeJEo/jBEy8K1NVvj/iwExYKkec5n/jBEy4KxtdpjfiyExIKi+wsm/jCEysKudpii/izEw4KhvIfl/jDEykKrd1aivi1EwoKg/gSlPjEEyYKo+FQkfjFEyMKmeVFj/jHEx8Kkek6rPjkEz4K8dt5jfjIExwKi+4tp/jkEz0K4tx2i/jKExgKhvMgo/jlEzwK1N1yivjLExQKg/kSn/jlEzoKxt9sm/jmEzgKueFll/jnEzUKreRcrPj/E0UK8eF6lPjoEzIKo+dSp/j/E0UK4uJ4kfjpEy8KmepHo/j/E0MK1ONzj/jqEywKke47n/gAFEIKxuRujfjrEygKi/Ium/gAFD8KueZmi/jsEyQKhvYhl/gBFD0KreheivjuEyAKg/oTlPgCFDoKo+tUkfgDFDYKme5IrPgiFE0K8el8j/gEFDMKkfE8p/gjFEwK4up5jfgFFC8Ki/Qvo/gjFEsK1Ot1i/gGFCsKhvghn/gjFEkKxuxvivgHFCcKg/sTm/gkFEcKue1ol/gkFEQKre9flPglFEEKo/FVrPhAFFIK8fB9kfglFD4KmfNJp/hAFFEK4vF7j/gmFDoKkfU9o/hAFFAK1PF2jfgnFDYKi/cwn/hAFE4KxvJwi/gnFDIKhvoim/hBFEwKufNpivgoFC4Kg/wUl/hBFEkKrfRglPhBFEYKo/VVkfhCFEIKmfdKrPhiFFUK8fh+j/hCFD8Kkfg+p/hiFFQK4vl7jfhDFDsKi/owo/hiFFMK1Pl3i/hDFDYKhvwin/hiFFEKxvlxivhEFDIKg/4Um/hiFE8Kufppl/hjFEwKrfpglPhjFEkKo/tWrPiCFFYK8QB+kfhjFEUKmfxKp/iCFFUK4gB7j/hjFEIKkfw+o/iCFFQK1AB3jfhjFD4Ki/0wn/iCFFIKxgBxi/hkFDkKhv4im/iCFFAKuQBqivhkFDUKg/8Ul/iCFE0KrQBhlPiCFEoKowBWrPiiFFUK8Qh+kfiCFEYKmQBLp/iiFFQK4gd7j/iCFEMKkQA+o/iiFFMK1Ad3jfiCFD8KiwAxn/iiFFEKxgdxi/iCFDoKhgAim/iiFE8KuQZpiviCFDYKgwAUl/ihFEwKrQZglPihFEkKowVWkfihFEUKmQRKrPjEFFIK8RB9j/ihFEIKkQQ+p/jEFFEK4g97jfihFD4KiwMwo/jEFFAK1A92i/igFDkKhgIin/jEFE4Kxg5wivigFDUKgwEUm/jDFEwKuQ1pl/jDFEkKrQxglPjDFEYKowtVrPjiFE0K8Rd8kfjCFEIKmQlKp/jhFEwK4hZ5j/jCFD8KkQg+o/jhFEsK1BV1jfjBFDsKiwYwn/jhFEkKxhRvi/jBFDYKhgQim/jgFEcKuRNoivjAFDIKgwIUl/jgFEQKrRFflPjfFEEKow9VkfjfFD4KmQ1JrPgFFUUK8R96j/jeFDoKkQs9p/gFFUUK4h54jfjdFDYKiwkwo/gFFUMK1B1zi/jdFDIKhgYin/gEFUIKxhxuivjcFC4KgwQUm/gEFT8KuRpml/gDFT0KrRherPggFT4K8SV5lPgCFToKoxVUp/ggFT0K4iR2kfgBFTYKmRJIo/gfFTwK1CNyj/gAFTMKkQ88n/gfFToKxiFsjfj/FC8Kiwwvm/geFTgKuR9li/j+FCsKhgghl/gdFTUKrRxcivj9FCcKgwUTlPgcFTIKoxlSkfgbFS8KmRZHj/gaFSwKkRI7rPhEFTEK8S52jfgZFSgKiw4up/hEFTAK4i1zi/gYFSQKhgoho/hDFS8K1CtvivgWFSAKgwYTn/hDFS4Kxilpm/hCFSsKuSZil/hBFSkKrSNarPhcFScK8TNzlPhAFSYKox9Qp/hbFScK4jJxkfg/FSMKmRtFo/hbFSUK1DFtj/g9FR8KkRc6n/haFSQKxi5njfg8FRwKixItm/hZFSIKuStgi/g6FRgKhg0gl/hYFR8KrSdYivg5FRQKgwcSlPhXFRwKoyNPkfhVFRkKmR5Ej/hUFRYKkRk5rPiAFRUK8TxvjfhSFRIKixQsp/iAFRUK4jtti/hRFQ4Khg4fo/h/FRQK1DlpivhPFQoKgwgSn/h+FRIKxjZkm/h9FRAKuTJdl/h8FQ4KrS5VrPiVFQoK8UFslPh7FQsKoylMp/iUFQkK4j9qkfh5FQgKmSNCo/iTFQgK1D1mj/h3FQUKkR03n/iTFQcKxjphjfh1FQEKixcrm/iRFQUKuTZbi/hzFf0JhhAel/iQFQIKrTJTivhxFfkJgwkRlPiOFQAKoyxKkfiNFf0JmSZAj/iLFfkJkSA1jfiJFfYJixkqrPi5FfIJ8Ulni/iGFfIJhhIep/i4FfIJ4khliviEFe8JgwoRo/i3FfEJ1EVhn/i2Fe8JxkJcm/i1Fe0JuT1WrPjJFeYJ8U1kl/izFesJrThPp/jJFeUJ4kxilPiyFekJozJGo/jIFeQJ1ElekfiwFeYJmSs9n/jHFeMJxkVZj/itFeMJkSQym/jGFeEJuUFTjfirFd8Jixwol/jEFd8JrTtMi/ipFdwJhhQclPjCFdwJozVEivimFdgJgwwQkfjAFdoJmS47j/i+FdcJkSYxjfi7FdMJix4mrPjsFckJ8VVdi/i5FdAJhhUbp/jrFcgJ4lRbivi2Fc0JgwwQo/jrFccJ1FFYn/jpFcYJxk1Tm/joFcQJuUdOrPj6FbwJ8Vlal/jmFcIJrUFHp/j5FbsJ4ldYlPjkFcAJozo/o/j4FboJ1FRVkfjiFb0JmTI3n/j3FbkJxk9Rj/jfFboJkSoum/j1FbcJuUpLjfjcFbgJiyEkl/jzFbUJrURFi/jZFbQJhhcZlPjxFbMJoz09ivjWFbEJgw0PkfjvFbEJmTQ1j/jsFa4JkSwsjfjpFasJiyIji/jmFagJhhgZrPgaFpkJ8WBSivjjFaUJgw4Op/gZFpgJ4l5Qo/gYFpgJ1FtNn/gXFpYJxlZJrPgkFowJ8WNPm/gVFpUJuVBEp/gkFosJ4mFNl/gTFpMJrUo+o/gjFosJ1F1KlPgRFpEJo0I4n/ghFooJxllGkfgOFo8JmTkwm/ggFogJuVNCj/gLFowJkS8ol/geFoYJrUw8jfgIFooJiyUflPgbFoQJo0M2i/gFFocJhhoWkfgYFoIJmTouivgCFoQJgw8Nj/gVFoAJkTEnjfgSFn0JiyYei/gPFnsJhhsVrPhBFmQJ8WpFivgMFngJgxAMp/hBFmMJ4mdEo/hAFmMJ1GRBn/g+FmIJxl8+rPhJFlgJ8WtCm/g8FmAJuVg6p/hJFlcJ4mlBl/g6Fl8JrVE1o/hHFlYJ1GU+lPg3Fl0Jo0gvn/hGFlUJxmA7kfg1FlsJmT4pm/hEFlQJuVo3j/gxFlkJkTQil/hCFlMJrVIzjfguFlcJiykblPg/FlEJo0kti/gqFlUJhh0Tkfg8Fk8JmT8nivgnFlIJgxELj/g5Fk0JkTUhjfg1FksJiykZi/gyFkkJhh0SivguFkcJgxEKrPhiFioJ8XE3p/hhFioJ4m82o/hgFikJ1Gs0n/hfFikJxmYym/hdFigJuV8ul/haFiYJrVcqlPhXFiUJo00mkfhUFiMJmUMhj/hRFiIJkTgbjfhNFiAJiywVi/hKFh4Jhh8PivhGFhwJgxIJp/h7Fu0I4nUoo/h6FuwI1HEnn/h4FuwIxmslm/h2FusIuWQil/hzFuoIrVsflPhwFukIo1EckfhtFugImUcYj/hpFucIkTsUjfhmFuYIiy4Qi/hiFuQIhiELivheFuMIgxMGrPiNFq0I8Xsap/iMFq0I4nkZo/iLFq0I1HUZn/iJFqwIxm8Xm/iHFqwIuWcWl/iFFqsIrV4UlPiCFqsIo1QSkfh+FqoImUkPj/h6FqkIkT0Njfh3FqgIiy8Ki/hyFqgIhiIHivhuFqcIgxMEG/nBFaYIAACBG/mPFqYIAACBivjBFaYIAACBivhoFqYIAACBsPiPFqYIAACBrPiPFqYIAACBp/iOFqYIAACBo/iNFqYIAACBn/iLFqYIAACBm/iJFqYIAACBl/iGFqYIAACBlPiDFqYIAACBkfh/FqYIAACBj/h7FqYIAACBjfh3FqYIAACBi/hzFqYIAACBivhuFqYIAACBivhrFqYIAACBG/mPFqYIgQAAG/mXFnIIgQAAG/mZFj8IgQAAG/mXFgwIgQAAG/mPFtgHgQAAG/nBFdgHgQAAG/nBFaYIgQAAG/nLFX0IgQAAG/nQFVQIgQAAG/nQFSoIgQAAG/nLFQEIgQAAG/mPFtgHAAB/G/nBFdgHAAB/sPiPFtgHAAB/rPiPFtgHAAB/p/iOFtgHAAB/o/iNFtgHAAB/n/iLFtgHAAB/m/iJFtgHAAB/l/iGFtgHAAB/lPiDFtgHAAB/kfh/FtgHAAB/j/h7FtgHAAB/jfh3FtgHAAB/i/hzFtgHAAB/ivhuFtgHAAB/ivhrFtgHAAB/ivhoFtgHAAB/ivjBFdgHAAB/5vuCFEIHAAB/5vtjFEQHABB+5vtEFEoHAB975vsnFFMHAC525vsKFGAHADxw5vvwE3EHAElo5vvYE4QHAFZe5vvCE5oHAGBT5vuvE7MHAGpG5vugE84HAHI55vuTE+sHAHgq5vuLEwkIAHwb5vuGEygIAH4M5vuFE0cIAH/85vuIE2YIAH3t5vuPE4QIAHrd5vuZE6IIAHXO5vunE74IAG7A5vu4E9cIAGWz5vvME+8IAFuo5vvjEwQJAFCd5vv9ExYJAEOU5vsYFCUJADWN5vs1FDAJACeH5vtUFDgJABeD5vtyFDwJAAiB5vuSFDwJAPiB5vuwFDgJAOmD5vvPFDAJANmH5vvsFCUJAMuN5vsHFRYJAL2U5vshFQQJALCd5vs4Fe8IAKWo5vtMFdcIAJuz5vtdFb0IAJLB5vtrFaIIAIvO5vt1FYQIAIbd5vt8FWYIAIPt5vt/FUcIAIH85vt+FSgIAIIM5vt5FQkIAIQb5vtxFesHAIgq5vtkFc4HAI455vtVFbMHAJZG5vtCFZoHAKBT5vssFYQHAKpe5vsUFXEHALdo5vv6FGAHAMRw5vvdFFMHANJ25vvAFEoHAOF75vuhFEQHAPB+uvqCFEIHAAB/uvpjFEQHABB+uvpEFEoHAB97uvonFFMHAC52uvoKFGAHADxwuvrwE3EHAElouvrYE4QHAFZeuvrCE5oHAGBTuvqvE7MHAGpGuvqgE84HAHI5uvqTE+sHAHgquvqLEwkIAHwbuvqGEygIAH4MuvqFE0cIAH/8uvqIE2YIAH3tuvqPE4QIAHrduvqZE6IIAHXOuvqnE74IAG7Auvq4E9cIAGWzuvrME+8IAFuouvrjEwQJAFCduvr9ExYJAEOUuvoYFCUJADWNuvo1FDAJACeHuvpUFDgJABeDuvpyFDwJAAiBuvqSFDwJAPiBuvqwFDgJAOmDuvrPFDAJANmHuvrsFCUJAMuNuvoHFRYJAL2UuvohFQQJALCduvo4Fe8IAKWouvpMFdcIAJuzuvpdFb0IAJLBuvprFaIIAIvOuvp1FYQIAIbduvp8FWYIAIPtuvp/FUcIAIH8uvp+FSgIAIIMuvp5FQkIAIQbuvpxFesHAIgquvpkFc4HAI45uvpVFbMHAJZGuvpCFZoHAKBTuvosFYQHAKpeuvoUFXEHALdouvr6FGAHAMRwuvrdFFMHANJ2uvrAFEoHAOF7uvqhFEQHAPB+pPwKFBYLAH8AjvwLFBYLDn4AefwPFBYLG3wAZPwUFBYLKHgAUPwcFBYLNXMAPfwnFBYLQW0AK/wzFBYLTWUAjAYKFBYLAH8AGwfOE+QJW1kAGgfOE9wJXlTxGQfNE9QJYE7kGAfLE8sJYUjYFQfJE8IJYEHMEgfFE7kJXznCDgfBE7AJXTK5CQe9E6gJWiqwBAe4E6AJViKp/wazE5oJUhqi+QatE5QJTRKc9AaoE48JRwmXCgfdE9oJUGIA+AbqE88JRWsA5Ab1E8QJOHIAzwb+E7gJK3gAugYFFKsJHXwApAYIFJYJGHzxpAYHFI8JIHfipAYEFIgJJ3HUpAYBFIEJLmjIpAb9E3oJM1+9pAb4E3QJOFSzpAbzE28JPEmrpAbtE2sJPz2kpAbmE2cJQTGepAbfE2QJQiWapAbYE2IJQhiWpAbRE2AJQgyUEgfUE88JXFPkCQfcE8oJWFfk+wbiE7gJVVPT6gbwE7gJR2Xj7AbsE7IJTVzW3Qb3E7AJQGrj4gbyE6wJSGDW3AblE5MJTUO12Ab2E6YJQ2PVxwb8E5oJPGbR3AbNE4UJTCGg1QbRE4EJSiKfzQbVE30JSSOexgbYE3gJSCSe7QbbE5wJUz21yAbtE4YJR0eypAYJFBYLD34AnAYJFBYLCn8AlAYKFBYLBX8AJgi+EoEKW1kANgheEk0KRgiWOghkElAKSw+bPQhqElMKTxafPwhwElcKUx2kQAh3EloKViOqQQh+El4KWSmvQQiFEmIKWy61QAiMEmYKXTS7PwiTEmkKXznBPQiZEm0KYD7IOgigEnAKYEPPNgioEnUKYUnaMQixEnoKYE/mLAi4En0KXlTzOQh7ElUKVSGoOgh3ElQKVB6lOghzElMKUhujOQh/ElYKViOqOghvElIKUBihOAiEElgKWCetNwiKEloKWiuxngdEEx4KYUvelQcvE/sJWiuxmQc/EwwKYD3HmwdAExEKYEHMnAdCExUKYUTSmAc9EwgKXznClAc0E/0JWy61lgc7EwMKXja9lAc5E/8JXTK5NwigEmoKYD7I5Af3EjwKYEHN5gfyEjoKYD7I4gf7Ej8KYUXSnQdDExoKYUjYQgdsE8AJUBihDginEjwKVSGocwdcE+0JXTS7cgdbE+sJXTK5QgdvE8EJUhqicQdaE+kJXDC3NQelE9EJYD3HMwejE80JXznCMQehE8gJXja9LwefE8QJXTK5JAiqElcKXja9IwivEloKXznCIQi0ElwKYD3HIAi4El4KYEDLKge7E9wJYE3hEAeiE6QJUhqi8gU2C8QJgQAA8gXrCmYIgQAA8gXvCikIgQAA8gX6Cu0HgQAA8gUMC7MHgQAA8gUlC3sHgQAA8gVEC0cHgQAA8gVqCxcHgQAA8gWVC+wGgQAA8gXFC8YGgQAA8gX5C6cGgQAA8gUxDI4GgQAA8gVrDHsGgQAA8gWnDHAGgQAA8gXkDG0GgQAA8gUhDXAGgQAA8gVdDXsGgQAA8gWXDY4GgQAA8gXPDacGgQAA8gUDDsYGgQAA8gUzDuwGgQAA8gVeDhcHgQAA8gWEDkcHgQAA8gWjDnsHgQAA8gW8DrMHgQAA8gXODu0HgQAA8gXZDikIgQAA8gXdDmYIgQAA8gVQEboJgQAA8gVQERYLgQAA8gVQERwLgQAA8gVRESELgQAA8gVSEScLgQAA8gVVESwLgQAA8gVXETELgQAA8gVbETYLgQAA8gVGDzYLgQAA8gXkDGgJgQAA8gXEDGYJgQAA8gWlDGAJgQAA8gWHDFYJgQAA8gVqDEkJgQAA8gVPDDgJgQAA8gU2DCQJgQAA8gUgDA4JgQAA8gUNDPQIgQAA8gX9C9kIgQAA8gXxC7sIgQAA8gXoC50IgQAA8gXjC34IgQAA8gXiC14IgQAA8gXlCz4IgQAA8gXsCx8IgQAA8gX2CwEIgQAA8gUFDOUHgQAA8gUWDMoHgQAA8gUrDLIHgQAA8gVCDJ0HgQAA8gVcDIoHgQAA8gV4DHsHgQAA8gWWDHAHgQAA8gW1DGgHgQAA8gXUDGQHgQAA8gX0DGQHgQAA8gUTDWgHgQAA8gUyDXAHgQAA8gVQDXsHgQAA8gVsDYoHgQAA8gWGDZ0HgQAA8gWdDbIHgQAA8gWyDcoHgQAA8gXDDeUHgQAA8gXSDQEIgQAA8gXcDR8IgQAA8gXjDT4IgQAA8gXmDV4IgQAA8gXlDX4IgQAA8gXgDZ0IgQAA8gXXDbsIgQAA8gXLDdkIgQAA8gW7DfQIgQAA8gWoDQ4JgQAA8gWSDSQJgQAA8gV5DTgJgQAA8gVeDUkJgQAA8gVBDVYJgQAA8gUjDWAJgQAA8gUEDWYJgQAAywgWEuIKW1kAnwhDEsgKW1kAywgWEloMW1kAGwfOE1wLW1kAJAjAEoIKW1kAnwhDEu0KW1kAJAjAEoIKAFNgnwhDEu0KAFNgnwjAEoIKAFNgnwg2C8QJfwAAnwjrCmYIfwAAnwjvCikIfwAAnwj6Cu0HfwAAnwgMC7MHfwAAnwglC3sHfwAAnwhEC0cHfwAAnwhqCxcHfwAAnwiVC+wGfwAAnwjFC8YGfwAAnwj5C6cGfwAAnwgxDI4GfwAAnwhrDHsGfwAAnwinDHAGfwAAnwjkDG0GfwAAnwghDXAGfwAAnwhdDXsGfwAAnwiXDY4GfwAAnwjPDacGfwAAnwgDDsYGfwAAnwgzDuwGfwAAnwheDhcHfwAAnwiEDkcHfwAAnwijDnsHfwAAnwi8DrMHfwAAnwjODu0HfwAAnwjZDikIfwAAnwjdDmYIfwAAnwjAEoIKfwAAnwhDEu0KfwAAnwhDEsgKfwAAnwjrEYoKfwAAnwj5EYsKfwAAnwgIEo0KfwAAnwgVEpEKfwAAnwggEpYKfwAAnwgpEpwKfwAAnwgwEqEKfwAAnwg2EqcKfwAAnwg4EqoKfwAAnwg7Eq4KfwAAnwg+ErMKfwAAnwhAErcKfwAAnwhCErwKfwAAnwhDEsEKfwAAnwhDEsQKfwAAnwh6D4oKfwAAnwhyD4oKfwAAnwhtD4sKfwAAnwhpD4wKfwAAnwhkD44KfwAAnwhgD48KfwAAnwhcD5IKfwAAnwhYD5QKfwAAnwhUD5cKfwAAnwhQD5oKfwAAnwhND50KfwAAnwhKD6EKfwAAnwhHD6QKfwAAnwhFD6gKfwAAnwhCD6wKfwAAnwhAD7EKfwAAnwg/D7UKfwAAnwg+D7kKfwAAnwg9D74KfwAAnwg8D8IKfwAAnwg8D8UKfwAAnwg8D8gKfwAAnwg8DzILfwAAnwjkDGgJfwAAnwjEDGYJfwAAnwilDGAJfwAAnwiHDFYJfwAAnwhqDEkJfwAAnwhPDDgJfwAAnwg2DCQJfwAAnwggDA4JfwAAnwgNDPQIfwAAnwj9C9kIfwAAnwjxC7sIfwAAnwjoC50IfwAAnwjjC34IfwAAnwjiC14IfwAAnwjlCz4IfwAAnwjsCx8IfwAAnwj2CwEIfwAAnwgFDOUHfwAAnwgWDMoHfwAAnwgrDLIHfwAAnwhCDJ0HfwAAnwhcDIoHfwAAnwh4DHsHfwAAnwiWDHAHfwAAnwi1DGgHfwAAnwjUDGQHfwAAnwj0DGQHfwAAnwgTDWgHfwAAnwgyDXAHfwAAnwhQDXsHfwAAnwhsDYoHfwAAnwiGDZ0HfwAAnwidDbIHfwAAnwiyDcoHfwAAnwjDDeUHfwAAnwjSDQEIfwAAnwjcDR8IfwAAnwjjDT4IfwAAnwjmDV4IfwAAnwjlDX4IfwAAnwjgDZ0IfwAAnwjXDbsIfwAAnwjLDdkIfwAAnwi7DfQIfwAAnwioDQ4JfwAAnwiSDSQJfwAAnwh5DTgJfwAAnwheDUkJfwAAnwhBDVYJfwAAnwgjDWAJfwAAnwgEDWYJfwAA8gXrCmYIAIEAnwjrCmYIAIEAnwjvCikIAILxnwj6Cu0HAIXinwgMC7MHAInTnwglC3sHAJDFnwhEC0cHAJe4nwhqCxcHAKGsnwiVC+wGAKyhnwjFC8YGALiXnwj5C6cGAMWQnwgxDI4GANOJnwhrDHsGAOKFnwinDHAGAPGCnwjkDG0GAACBnwghDXAGAA+CnwhdDXsGAB6FnwiXDY4GAC2JnwjPDacGADuQnwgDDsYGAEiXnwgzDuwGAFShnwheDhcHAF+snwiEDkcHAGm4nwijDnsHAHDFnwi8DrMHAHfTnwjODu0HAHvinwjZDikIAH7xnwjdDmYIAH8A8gXdDmYIAH8A8gXvCikIAILx8gX6Cu0HAIXi8gUMC7MHAInT8gUlC3sHAJDF8gVEC0cHAJe48gVqCxcHAKGs8gWVC+wGAKyh8gXFC8YGALiX8gX5C6cGAMWQ8gUxDI4GANOJ8gVrDHsGAOKF8gWnDHAGAPGC8gXkDG0GAACB8gUhDXAGAA+C8gVdDXsGAB6F8gWXDY4GAC2J8gXPDacGADuQ8gUDDsYGAEiX8gUzDuwGAFSh8gVeDhcHAF+s8gWEDkcHAGm48gWjDnsHAHDF8gW8DrMHAHfT8gXODu0HAHvi8gXZDikIAH7xfAV2ER0LAIIPfAV4ESULAIUefAV6ESwLAIktfAV9ETMLAJA7fAWBETkLAJdIfAWGET8LAKFUfAWLEUQLAKxffAWREUkLALhpfAWXEU0LAMVwfAWeEVALANN3fAWlEVILAOJ7fAWtEVQLAPF+fAW0EVQLAAB/8gVQERwLtpoM8gVRESELt5sX8gVSEScLuZ0i8gVVESwLu58t8gVXETELv6I48gVbETYLw6ZC/gVSETYLvKtCCQZIETYLt7BCFAY+ETYLsbVCFwZAETwLt7tOGgZEEUELvsFYHgZHEUYLxsliIgZLEUoLztFrJgZPEU4L19lyKwZUEVAL4eN4MAZZEVIL6+x8NQZdEVQL9fZ+OgZiEVQLAAB/mgWyEVQLAAB/uAWtEVQLAAB/1QWkEVQLAAB/8QWYEVQLAAB/DAaJEVQLAAB/JAZ3EVQLAAB/kQV1ERwL84IMkQV2ESEL84QXkQV3EScL84YikQV5ESwL9IotkgV7ETEL9I44pgVyERwL5oQMkgV+ETYL9ZRCpgVzESEL5oYXpgV0EScL54gikgWCETwL9ZxOpgV2ESwL54wtkwWGEUEL9qVYpwV4ETEL6JA4ugVsERwL2YgMkwWMEUYL+LBipwV6ETYL6ZZCugVtESEL2YkXlAWREUoL+bxruwVuEScL2owiqAV+ETwL655OlAWWEU0L+sVwuwVwESwL248tqQWDEUEL7adYlQWdEVAL+9N3vAVyETEL3ZM4zgVlERwLzI0MqgWIEUYL77FivQV1ETYL3plClgWkEVIL/eJ7zgVmESELzY4XrAWNEUoL8r1rzgVnEScLzpAivgV4ETwL4aBOlwWrEVQL/vF+rQWSEU0L9MZwzwVoESwL0JQtvwV9EUEL5KlYrgWZEVAL99R30AVqETEL0Zg44AVbERwLwZMMwQWCEUYL57Ri0QVtETYL1J1CrwWgEVIL+uJ74QVcESELwZQXwwWHEUoL679r4QVdEScLw5Yi0wVwETwL16RO6gVVERwLu5YMsQWnEVQL/fF+xAWMEU0L7shw4gVfESwLxZkt6gVWESELvJgX1QV1EUEL261YxgWSEVAL8tV34wVhETELx5046wVXEScLvZoi1wV5EUYL37di5QVjETYLyqJCyAWZEVIL9+N77AVZESwLv50t2QV/EUoL5MFr5wVmETwLzqlO7QVaETELwaA4ywWgEVQL+/F+2wWDEU0L6Mpw7wVdETYLxKVC6QVqEUEL0rFY3gWJEVAL7td38QVgETwLyaxO7AVvEUYL2Lpi4QWQEVIL9OR78wVkEUELzrRY7gV0EUoL3sVr5AWWEVQL+vJ+8QV4EU0L4s1w9gVoEUYL1L1iAAZVETwLwrFO+QVtEUoL2sdr9AV+EVAL6dl3/AVxEU0L4M9wAwZYEUELx7lY+AWEEVIL8eZ7AAZ3EVAL59p3BgZdEUYLzsFiDAZLETwLvLZO+wWKEVQL+PN+CgZhEUoL1cprAwZ9EVIL7+d7DwZOEUELwr1YDQZlEU0L29JwCAaDEVQL+PN+EgZSEUYLysViEQZqEVAL5N13FgZXEUoL0s1rFQZwEVIL7eh7GQZaEU0L2NRwGgZ1EVQL9vR+HgZfEVAL4t93IwZkEVIL6+p7KAZqEVQL9vV+rft2ER0LAIIPrft4ESULAIUerft6ESwLAIktrft9ETMLAJA7rfuBETkLAJdIrfuGET8LAKFUrfuLEUQLAKxfrfuREUkLALhprfuXEU0LAMVwrfueEVALANN3rfulEVILAOJ7rfutEVQLAPF+rfu0EVQLAAB/LfulER0Lr58PLfumESULsaEeL/uoESwLtKUtMfuqETMLuKo7M/utETkLvbBINvuxET8Lw7dUOvu1EUQLyr9fPfu5EUkL0slpQvu+EU0L2tNwRvvDEVAL4913S/vJEVIL7el7T/vOEVQL9vR+VPvUEVQLAAB/YfvLEVQLAAB/b/vDEVQLAAB/fvu8EVQLAAB/jfu4EVQLAAB/nfu1EVQLAAB/P/uXER0Lu5cPQPuYESULvJkeQfuaESwLv50tU/uMER0LyI8PQ/udETMLwqI7VPuNESULyZIeRfugETkLx6lIVfuPESwLy5YtR/ukET8LzLFUafuCER0L1YkPVvuSETMLzps7SvuoEUQL0rpfafuEESUL1oweWPuVETkL0aNITvutEUkL2MRpavuGESwL15AtWvuZET8L1atUUfuyEU0L4M9wf/t8ER0L44UPa/uJETML2pY7XPueEUQL2rVfVfu4EVAL59p3f/t9ESUL5IgebPuMETkL3J5IX/ujEUkL4L9pWfu+EVIL7+d7gPt/ESwL5YwtbvuRET8L4KdUYvupEU0L5stwlft4ER0L8YMPXfvEEVQL+PN+gPuCETML5pM7b/uWEUQL47FfZfuvEVAL7Nh3lvt5ESUL8oYegfuGETkL6JpIcfubEUkL57xpaPu1EVIL8uV7lvt7ESwL8ootgvuLET8L6qNUdPuhEU0L7Mlwa/u8EVQL+fJ+lvt+ETML85A7g/uQEUQL7a5fdvuoEVAL8dZ3l/uCETkL9JhIhfuVEUkL77ppePuuEVIL9uN7l/uHET8L9aJUhvucEU0L8sdwe/u1EVQL+/J+mPuMEUQL9qxfiPuiEVAL9tR3mfuSEUkL+LhpifupEVIL+eJ7mfuYEU0L+cVwi/uwEVQL/PF+mvufEVAL+9N3m/umEVIL/OJ7nPuuEVQL/vF+Svk4Ex0Lr58PS/k5EyULsaEeTPk7EywLtKUtTvk9EzMLuKo7UflAEzkLvbBIVPlEEz8Lw7dUV/lIE0QLyr9fW/lNE0kL0slpX/lSE00L2tNwY/lXE1AL4913aPlcE1IL7el7bfliE1QL9vR+cfloE1QLAAB/GvxAFB0LV1wPGfw/FCULVVoeF/w+FCwLUlYtFfw7FDMLTVI7E/w5FDkLSExID/w1FD8LQUVUDPwxFEQLOj1fCPwtFEkLMjRpA/woFE0LKStw//skFFALHyF3+vseFFILFRZ79fsZFFQLCwt+8PsUFFQLAAB/+/r6FFQLAAB/JfsnFR0LV1wPJfsmFSULVVoeI/skFSwLUlYtIfsiFTMLTVI7HvsfFTkLSExIG/scFT8LQUVUF/sYFUQLOj1fE/sUFUkLMjRpD/sPFU0LKStwCvsKFVALHyF3BfsFFVILFRZ7APsAFVQLCwt+nPpeFR0LAH4PnPpcFSULAHsenPpaFSwLAHctnPpXFTMLAHA7nPpTFTkLAGlInPpOFT8LAF9UnPpJFUQLAFRfnPpDFUkLAEhpnPo9FU0LADtwnPo2FVALAC13nPovFVILAB57nPonFVQLAA9+nPogFVQLAAB/8PoEFVQLAAB/5PoMFVQLAAB/1voTFVQLAAB/yPoZFVQLAAB/uvodFVQLAAB/q/ofFVQLAAB/Ffs1FR0LTGQPFPs0FSULSmIeE/syFSwLSF8tA/tBFR0LQWwPEfswFTMLRFo7AvtAFSULP2oeD/stFTkLP1NIAfs+FSwLPWYtDPspFT8LOUxU8PpLFR0LNXIPAPs7FTMLOmA7CfslFUQLM0Nf8PpKFSULNHAe/vo4FTkLNlpIBfsgFUkLLDlp7/pIFSwLMmwt+/o0FT8LMVJU3PpTFR0LKHcPAfsbFU0LJC9w7fpFFTMLL2Y7+fowFUQLK0hf3PpSFSULJ3Ue/foVFVALGyR37PpCFTkLLF9I9vorFUkLJT5p2/pQFSwLJnEt+foQFVILEhh76vo9FT8LKFZUx/pZFR0LG3sP8volFU0LHjNw2vpNFTMLJGs79PoKFVQLCQx+6Po5FUQLI0xfx/pYFSULGnge7/ofFVALFyd32fpJFTkLIWNI5fozFUkLHkJpx/pVFSwLGXQt6/oZFVILEBp71/pFFT8LHlpUsvpcFR0LDn0P4votFU0LGTZwxvpSFTMLGG475/oTFVQLCA1+1vpAFUQLG1BfsvpbFSULDXse4PonFVALEyl3xfpPFTkLFmZI1Po6FUkLF0RpsvpZFSwLDXYt3fohFVILDRx7xPpKFT8LFF1U0vo0FU0LEzhwsfpWFTMLDHA72foaFVQLBg5+w/pFFUQLElJfz/ouFVALDit3sfpSFTkLC2hIwvo/FUkLD0ZpzfonFVILCh17sPpNFT8LCl9UwPo5FU0LDTpwy/ogFVQLBQ9+sPpIFUQLCVRfv/oyFVALCix3r/pCFUkLCEhpvforFVILBx57rvo8FU0LBjtwvPokFVQLAw9+rvo1FVALBS13rfouFVILAx57rPonFVQLAg9+yvkgFVQLAAB/yvleFR0LAH4PyvlcFSULAHseyvlaFSwLAHctyvlXFTMLAHA7yvlTFTkLAGlIyvlOFT8LAF9UyvlJFUQLAFRfyvlDFUkLAEhpyvk9FU0LADtwyvk2FVALAC13yvkvFVILAB57yvknFVQLAA9+AvmWFB0LggAPBPmWFCULhQAeBvmWFCwLiQAtCfmWFDMLkAA7DfmWFDkLlwBIEvmWFD8LoQBUF/mWFEQLrABfHfmWFEkLuABpI/mWFE0LxQBwKvmWFFAL0wB3MfmWFFIL4gB7OfmWFFQL8QB+QPmWFFQLAAB/ufkfFVQLAAB/qfkcFVQLAAB/mfkXFVQLAAB/ivkQFVQLAAB/fPkIFVQLAAB/bvn9FFQLAAB/Y/nyFFQLAAB/WPnkFFQLAAB/UPnWFFQLAAB/SfnHFFQLAAB/RPm3FFQLAAB/QfmnFFQLAAB/svlcFR0L8X0PsvlbFSUL8XoesvlZFSwL8nYtmvlYFR0L4noPs/lVFTML8nA7m/lWFSUL4nges/lSFTkL82hIm/lUFSwL5HMttPlNFT8L9V5Ug/lRFR0L03YPnPlRFTML5W07tPlIFUQL9lRfhPlPFSUL1HMenflOFTkL52VItflCFUkL90hphflNFSwL1m8tnvlJFT8L6VxUtvk8FU0L+TtwbflHFR0LxXAPhvlKFTML2Gk7n/lEFUQL7FJft/k1FVAL+y13bvlFFSULx20eh/lHFTkL22JIofk+FUkL70ZpuPkuFVIL/B57b/lEFSwLyWktiflCFT8L3llUovk4FU0L8jlwuPkmFVQL/g9+Wfk6FR0LuGgPcPlBFTMLzGQ7ivk9FUQL4k9fpPkxFVAL9Sx3Wfk5FSULumUecvk9FTkLz11Ijfk4FUkL5kNppfkqFVIL+R57W/k3FSwLvWItdPk5FT8L1FRUj/kyFU0L6zdwp/kjFVQL/A9+RvkrFR0LrF4PXPk1FTMLwF07d/k1FUQL2UtfkfksFVAL8Cp3R/kqFSULrlweX/kyFTkLxVZIevkvFUkL3kBplPklFVIL9Rx7SPkpFSwLsVktYfkuFT8Lyk5UfPkqFU0L5TRwlvkeFVQL+w5+NfkaFR0LolQPSvkmFTMLtVQ7ZPkpFUQL0EVfgPkkFVAL6yh3NvkZFSULpFIeTfkjFTkLu05IaPklFUkL1ztpg/kdFVIL8ht7N/kYFSwLp08tUPkgFT8LwUdUa/kfFU0L3jFwhvkXFVQL+Q5+JvkHFR0LmEgPOvkWFTMLrEs7U/kcFUQLyD9fb/kaFVAL5iV3J/kHFSULm0YePfkTFTkLskVIV/kYFUkL0DZpc/kUFVIL7xl7KfkFFSwLnkMtQPkQFT8LuT9UW/kTFU0L2Sxwd/kOFVQL9w1+GfnzFB0LkDsPK/kEFTMLo0A7RPkNFUQLwThfYPkOFVAL4iJ3G/nyFCULkzkeLvkBFTkLqjtISPkJFUkLyjBpZfkIFVIL7Bd7HPnxFCwLlzctMvn/FD8LsjZUTfkFFU0L1CdwavkDFVQL9gt+D/ndFB0Lii0PH/nwFDMLnDQ7N/n8FEQLuzBfUvkAFVAL3h53EfncFCULjSweI/nuFDkLozFIO/n4FEkLxSlpWPn7FFIL6RR7E/nbFCwLkSotJ/nsFD8LrCxUQfn1FE0LzyJwXfn2FFQL9Qp+CPnGFB0Lhh4PFvnaFDMLlyg7K/npFEQLtSdfRvnxFFAL2xp3CvnFFCULiB4eGfnZFDkLniVIMfnmFEkLwCJpTPntFFIL5xF7DPnFFCwLjRwtHvnXFD8LpyJUNvnkFE0LzBtwUvnpFFQL8wl+BPmuFB0Lgw8PD/nEFDMLkxs7I/nWFEQLsR5fPPngFFAL2BV3BfmuFCULhg8eEvnDFDkLmxlIKPnTFEkLvRppQ/ndFFIL5Q57B/muFCwLig4tF/nCFD8LpBdULvnRFE0LyRVwSfnaFFQL8gd+C/mtFDMLkA47HPnBFEQLrhRfNPnPFFAL1hB3DvmtFDkLmA1IIvm/FEkLuhFpO/nMFFIL5At7E/msFD8LogtUKPm+FE0Lxw5wQvnKFFQL8gV+GPmsFEQLrApfL/m8FFAL1At3HvmrFEkLuAlpNvm7FFIL4gd7JPmqFE0LxQdwPfm5FFQL8QR+K/mpFFAL0wV3MvmoFFIL4gR7OvmoFFQL8QJ+QPnRE1QLAAB/AvnREx0LggAPBPnREyULhQAeBvnREywLiQAtCfnREzMLkAA7DfnREzkLlwBIEvnREz8LoQBUF/nRE0QLrABfHfnRE0kLuABpI/nRE00LxQBwKvnRE1AL0wB3MfnRE1IL4gB7OfnRE1QL8QB+QfnAE1QLAAB/RPmvE1QLAAB/SvmfE1QLAAB/UfmPE1QLAAB/WvmBE1QLAAB/ZflzE1QLAAB/BPm5Ex0Lg/APBfm5EyULhvEeCPm5EywLivEtCfmgEx0LhuEPC/m5EzMLkPI7CvmgEyULieIeDvm6EzkLmPNIDPmhEywLjeMtE/m7Ez8LovRUEPmIEx0Li9IPD/miEzMLk+Q7GPm7E0QLrPZfEvmJEyULjdMeE/mjEzkLm+ZIHvm8E0kLuPdpFPmKEywLkdUtF/mkEz8LpOhUJPm9E00LxflwG/lyEx0LkcQPFvmLEzMLl9c7HPmlE0QLrutfK/m+E1AL0/p3HPlzEyULlMUeGvmMEzkLn9pIIvmnE0kLuu5pMvm+E1IL4vx7Hvl0EywLmMctHvmOEz8LqN1UKPmoE00Lx/FwOvm/E1QL8f5+KPldEx0LmrYPIfl1EzMLnco7I/mQE0QLsuFfL/mqE1AL1PV3KfleEyULnLgeJPl3EzkLpM5IKfmSE0kLveZpNvmsE1IL4/h7K/lfEywLoLstKPl5Ez8LrdJUL/mUE00LyepwPfmuE1QL8fx+OPlKEx0LpKoPLvlhEzMLpb47Lfl8E0QLtthfNfmXE1AL1vB3OflKEyULpqweMfljEzkLq8NIMvl+E0kLwd1pPPmaE1IL5PV7O/lMEywLqa8tNPlmEz8Ls8hUOPmCE00LzORwQ/mcE1QL8vp+PflOEzMLrrM7OflpE0QLvM9fPvmFE1AL2Op3QPlREzkLs7lIPflsE0kLxdZpRPmIE1IL5fF7Q/lUEz8Lur9UQ/lwE00L0N1wSvmME1QL8/l+R/lXE0QLwsdfSPl0E1AL2+Z3S/lbE0kLy89pTvl4E1IL5+57UPlgE00L1dhwVPl8E1QL9Pd+VflkE1AL3+F3WvlpE1IL6ut7YPluE1QL9fZ+ivjBFdgHgQAAivhDE9gHgQAAivjrExQHgQAAivjKEycHgQAAivisEz4HgQAAiviQE1cHgQAAivh3E3QHgQAAivhiE5QHgQAAivhRE7UHgQAAivgZFRQHgQAAivizFbUHgQAAiviiFZQHgQAAiviNFXQHgQAAivh0FVcHgQAAivhYFT4HgQAAivg6FScHgQAAivjrExQHADlxivjKEycHAEZqivisEz4HAFFiiviQE1cHAFxYivh3E3QHAGVNivhiE5QHAG1BivhRE7UHAHQ0ivhDE9gHAHknuvrrExQHADlxuvrIEykHAEdquvqnE0IHAFNguvqKE14HAF5VuvpwE34HAGhJuvpaE6EHAHA8uvpJE8cHAHcuuvo9E+4HAHsfuvo2ExYIAH4QuvozEz8IAH8Auvo2E2gIAH7wuvo9E5AIAHvhuvpJE7cIAHfSuvpaE90IAHDEuvpwEwAJAGi3uvqKEyAJAF6ruvqnEzwJAFOguvrIE1UJAEeWuvrrE2oJADmPivjrE2oJADmPivhDE6YIAHnZivhRE8kIAHTMivhiE+oIAG2/ivh3EwoJAGWziviQEycJAFyoivisE0AJAFGeivjKE1cJAEaWG/lDE6YIAHnZG/lDE9gHAHknG/k5EwEIAH0YG/k0EyoIAH8IG/k0E1QIAH/4G/k5E30IAH3oivhDE6YIgQAAivjBFaYIgQAAivgZFWoJgQAAivg6FVcJgQAAivhYFUAJgQAAivh0FScJgQAAiviNFQoJgQAAiviiFeoIgQAAivizFckIgQAAivjrE2oJgQAAivhRE8kIgQAAivhiE+oIgQAAivh3EwoJgQAAiviQEycJgQAAivisE0AJgQAAivjKE1cJgQAAuvoZFWoJAMePuvo8FVUJALmWuvpdFTwJAK2guvp6FSAJAKKruvqUFQAJAJi3uvqqFd0IAJDEuvq7FbcIAInSuvrHFZAIAIXhuvrOFWgIAILwuvrRFT8IAIEAuvrOFRYIAIIQuvrHFe4HAIUfuvq7FccHAIkuuvqqFaEHAJA8uvqUFX4HAJhJuvp6FV4HAKJVuvpdFUIHAK1guvo8FSkHALlquvoZFRQHAMdxivgZFRQHAMdxivjBFdgHAIcnivizFbUHAIw0iviiFZQHAJNBiviNFXQHAJtNivh0FVcHAKRYivhYFT4HAK9iivg6FScHALpqG/nBFdgHAIcnG/nBFaYIAIfZG/nLFX0IAIPoG/nQFVQIAIH4G/nQFSoIAIEIG/nLFQEIAIMYivjBFaYIAIfZivgZFWoJAMePivg6FVcJALqWivhYFUAJAK+eivh0FScJAKSoiviNFQoJAJuziviiFeoIAJO/ivizFckIAIzMuvoZFRQHgQAAuvrrExQHgQAAuvrIEykHgQAAuvqnE0IHgQAAuvqKE14HgQAAuvpwE34HgQAAuvpaE6EHgQAAuvpJE8cHgQAAuvo9E+4HgQAAuvo2ExYIgQAAuvozEz8IgQAAuvo2E2gIgQAAuvo9E5AIgQAAuvpJE7cIgQAAuvpaE90IgQAAuvpwEwAJgQAAuvqKEyAJgQAAuvqnEzwJgQAAuvrIE1UJgQAAuvrrE2oJgQAAuvoZFWoJgQAAuvo8FVUJgQAAuvpdFTwJgQAAuvp6FSAJgQAAuvqUFQAJgQAAuvqqFd0IgQAAuvq7FbcIgQAAuvrHFZAIgQAAuvrOFWgIgQAAuvrRFT8IgQAAuvrOFRYIgQAAuvrHFe4HgQAAuvq7FccHgQAAuvqqFaEHgQAAuvqUFX4HgQAAuvp6FV4HgQAAuvpdFUIHgQAAuvo8FSkHgQAAuvqCFEIHgQAAuvpjFEQHgQAAuvpEFEoHgQAAuvonFFMHgQAAuvoKFGAHgQAAuvrwE3EHgQAAuvrYE4QHgQAAuvrCE5oHgQAAuvqvE7MHgQAAuvqgE84HgQAAuvqTE+sHgQAAuvqLEwkIgQAAuvqGEygIgQAAuvqFE0cIgQAAuvqIE2YIgQAAuvqPE4QIgQAAuvqZE6IIgQAAuvqnE74IgQAAuvq4E9cIgQAAuvrME+8IgQAAuvrjEwQJgQAAuvr9ExYJgQAAuvoYFCUJgQAAuvo1FDAJgQAAuvpUFDgJgQAAuvpyFDwJgQAAuvqSFDwJgQAAuvqwFDgJgQAAuvrPFDAJgQAAuvrsFCUJgQAAuvoHFRYJgQAAuvohFQQJgQAAuvo4Fe8IgQAAuvpMFdcIgQAAuvpdFb0IgQAAuvprFaIIgQAAuvp1FYQIgQAAuvp8FWYIgQAAuvp/FUcIgQAAuvp+FSgIgQAAuvp5FQkIgQAAuvpxFesHgQAAuvpkFc4HgQAAuvpVFbMHgQAAuvpCFZoHgQAAuvosFYQHgQAAuvoUFXEHgQAAuvr6FGAHgQAAuvrdFFMHgQAAuvrAFEoHgQAAuvqhFEQHgQAApPwKFB0LAH4PpPwIFCULAHsepPwGFCwLAHctpPwDFDMLAHA7pPz/EzkLAGlIpPz6Ez8LAF9UpPz1E0QLAFRfpPzvE0kLAEhppPzpE00LADtwpPziE1ALAC13pPzbE1ILAB57pPzTE1QLAA9+pPzME1QLAAB/h/zOE1QLAAB/a/zSE1QLAAB/UPzaE1QLAAB/NvzkE1QLAAB/HfzxE1QLAAB/BfwBFFQLAAB/jvwLFB0LDn0PjvwJFCULDXsejfwHFCwLDXYtjfwEFDMLDHA7efwOFB0LG3sPjfwAFDkLC2hIePwNFCULGngejPz8Ez8LCl9UePwLFCwLGXQtjPz2E0QLCVRfd/wIFDMLGG47ZPwUFB0LKHcPi/zxE0kLCEhpdvwEFDkLFmZIY/wTFCULJ3UeivzqE00LBjtwdfz/Ez8LFF1UYvwRFCwLJnEtivzjE1ALBS13dPz6E0QLElJfYvwOFDMLJGs7UPwcFB0LNXIPifzcE1ILAx57c/z1E0kLD0ZpYPwKFDkLIWNIT/wbFCULNHAeiPzVE1QLAg9+cfzuE00LDTpwX/wGFD8LHlpUTvwZFCwLMmwtcPzoE1ALCix3XfwBFEQLG1BfTfwWFDMLL2Y7PPwmFB0LQWwPbvzhE1ILBx57W/z7E0kLF0RpS/wSFDkLLF9IPPwlFCULP2oebfzZE1QLAw9+Wfz1E00LEzhwSfwOFD8LKFZUO/wjFCwLPWYtV/zvE1ALDit3R/wJFEQLI0xfOfwgFDMLOmA7KvwyFB0LTGQPVfzoE1ILCh17RPwEFEkLHkJpN/wdFDkLNlpIKvwxFCULSmIeUvzhE1QLBQ9+Qvz+E00LGTZwNfwZFD8LMVJUKPwvFCwLSF8tP/z4E1ALEyl3MvwVFEQLK0hfJvwtFDMLRFo7PPzyE1ILDRx7L/wQFEkLJT5pJPwqFDkLP1NIOfzrE1QLBg5+LPwKFE0LHjNwIfwmFD8LOUxUKPwEFFALFyd3HvwiFEQLM0NfJPz+E1ILEBp7G/wdFEkLLDlpIfz4E1QLCA1+F/wYFE0LJC9wE/wTFFALGyR3DvwNFFILEhh7CvwHFFQLCQx+jAYKFB0LAH4PjAYIFCULAHsejAYGFCwLAHctjAYDFDMLAHA7jAb/EzkLAGlIjAb6Ez8LAF9UjAb1E0QLAFRfjAbvE0kLAEhpjAbpE00LADtwjAbiE1ALAC13jAbbE1ILAB57jAbTE1QLAA9+jAbME1QLAAB/CgfdE1ILUGIA+AbqE0cLRWsA5Ab1EzwLOHIAzwb+EzALK3gAugYFFCMLHXwApAYIFB0LD30OpAYHFCMLD3scpAYFFCoLD3cppAYDFDALDnI2pAb/EzYLDmxCpAb8EzwLDWRNpAb3E0ELDFtYpAbyE0ULC1FhpAbtE0oLCkZqpAbnE00LCDpxpAbhE1ALBy52pAbaE1ILBSF7pAbUE1MLAxN9pAbPE1QLAgp/pAbKE1QLAAB/nAbLE1QLAAB/lAbME1QLAAB/nAYJFB0LCn4OmAYJFB0LB34OnAYIFCMLCnwcmAYIFCMLB3wcnAYGFCoLCngpmAYGFCoLB3gpnAYEFDALCXM2lwYEFDALB3M2mwYAFDYLCWxClwYBFDYLBmxCowb3E0ELC1tYmwb9EzwLCGRNlwb9EzwLBmVNogbyE0ULClFhmwb4E0ELB1tYlwb4E0ELBVxYogbuE0kLCUhpmgbzE0ULB1Fhlgb0E0ULBVJhoQboE00LBztwmgbvE0kLBkhplgbvE0kLBEhpoAbhE1ALBi52mQboE00LBTtwowbaE1ILBSF7lgbpE00LAztwnwbbE1ILBCF7mQbiE1ALBC52ogbUE1MLAxN9lQbiE1ALAy52nwbUE1MLAhN9mAbcE1ILAyF7lQbcE1ILAiF7mAbVE1MLAhN9lQbVE1MLARR98gU2C8QJAIQbnwg2C8QJAIQbnwjrCmYIAIQb8gXrCmYIAIQb8gVGDzYLANV48gU2C8QJANV4BghGDzYLANV4RAg8DzILANV4Lwg9DzMLANV4GghBDzQLANV4nwg8DzILANV4nwg2C8QJANV48gVbETYLAAB/8gVGDzYLAAB//gVSETYLAAB/CQZIETYLAAB/FAY+ETYLAAB/pAalEDYLAAB/uwaEEDYLAAB/ygZxEDYLAAB/2gZfEDYLAAB/swd6DzYLAAB/BghGDzYLAAB/8AdPDzYLAAB/2wdaDzYLAAB/zQdkDzYLAAB/vwduDzYLAAB/nwjkDGgJAACBnwjEDGYJABCCnwilDGAJAB+FnwiHDFYJAC6KnwhqDEkJADyQnwhPDDgJAEmYnwg2DCQJAFainwggDA4JAGCtnwgNDPQIAGq6nwj9C9kIAHLHnwjxC7sIAHjWnwjoC50IAHzlnwjjC34IAH70nwjiC14IAH8EnwjlCz4IAH0TnwjsCx8IAHojnwj2CwEIAHUynwgFDOUHAG5AnwgWDMoHAGVNnwgrDLIHAFtYnwhCDJ0HAFBjnwhcDIoHAENsnwh4DHsHADVznwiWDHAHACd5nwi1DGgHABd9nwjUDGQHAAh/nwj0DGQHAPh/nwgTDWgHAOl9nwgyDXAHANl5nwhQDXsHAMtznwhsDYoHAL1snwiGDZ0HALBjnwidDbIHAKVYnwiyDcoHAJtNnwjDDeUHAJI/nwjSDQEIAIsynwjcDR8IAIYjnwjjDT4IAIMTnwjmDV4IAIEEnwjlDX4IAIL0nwjgDZ0IAITlnwjXDbsIAIjWnwjLDdkIAI7Hnwi7DfQIAJa6nwioDQ4JAKCtnwiSDSQJAKqinwh5DTgJALeYnwheDUkJAMSQnwhBDVYJANKKnwgjDWAJAOGFnwgEDWYJAPCC8gXkDGgJAACB8gXEDGYJABCC8gWlDGAJAB+F8gWHDFYJAC6K8gVqDEkJADyQ8gVPDDgJAEmY8gU2DCQJAFai8gUgDA4JAGCt8gUNDPQIAGq68gX9C9kIAHLH8gXxC7sIAHjW8gXoC50IAHzl8gXjC34IAH708gXiC14IAH8E8gXlCz4IAH0T8gXsCx8IAHoj8gX2CwEIAHUy8gUFDOUHAG5A8gUWDMoHAGVN8gUrDLIHAFtY8gVCDJ0HAFBj8gVcDIoHAENs8gV4DHsHADVz8gWWDHAHACd58gW1DGgHABd98gXUDGQHAAh/8gX0DGQHAPh/8gUTDWgHAOl98gUyDXAHANl58gVQDXsHAMtz8gVsDYoHAL1s8gWGDZ0HALBj8gWdDbIHAKVY8gWyDcoHAJtN8gXDDeUHAJI/8gXSDQEIAIsy8gXcDR8IAIYj8gXjDT4IAIMT8gXmDV4IAIEE8gXlDX4IAIL08gXgDZ0IAITl8gXXDbsIAIjW8gXLDdkIAI7H8gW7DfQIAJa68gWoDQ4JAKCt8gWSDSQJAKqi8gV5DTgJALeY8gVeDUkJAMSQ8gVBDVYJANKK8gUjDWAJAOGF8gUEDWYJAPCCywgWEtoKXlTxyggVEtIKYE7kyAgTEskKYUjYxggQEsAKYEHMwggNErcKXznCvggJEq4KXTK5uggFEqYKWiqwtQgAEp4KViKprwj6EZgKUhqiqgj1EZIKTRKcpAjwEY0KRwmXnwjqEYoKQACSnwjrEYoKQACSnwj5EYsKSQyZnwgIEo0KUBignwgVEpEKViKonwggEpYKWiqxnwgpEpwKXDG4nwgwEqEKXjjAnwg2EqcKYD7Inwg4EqoKYEHNnwg7Eq4KYUXUnwg+ErMKYUnbnwhAErcKYE3inwhCErwKX1HqnwhDEsEKXlTznwhDEsQKXFf5ywgWEmAMVl0OyggVEmYMUF8dyQgUEmsMSF8ryAgTEm8MQF84xggREnMMN11DxQgPEnYMLVlOwwgOEnkMI1VYwQgLEnwMF09hvggJEn4MDEhouwgGEoAMAUBuuQgEEoEM9zhxtggBEoIM7TB0sgj+EYMM5Ch1rwj6EYMM3CF1rAj3EYMM1Rl1qQj0EYIMzxJ0pgjxEYEMyQxyogjuEYAMxAZwnwjqEX4MwABu7wajE4ALwABuGwfOE2ILVl0OGgfNE2gLUF8dGQfME20LSF8rFwfLE3ELQF84FgfJE3ULN11DFAfIE3gLLVlOEgfGE3sLI1VYEAfEE34LF09hDgfBE4ALDEhoCwe/E4ILAUBuCAe8E4ML9zhxBQe5E4QL7TB0Age2E4UL5Ch1/wazE4UL3CF1/AawE4UL1Rl1+AasE4QLzxJ09QapE4MLyQxy8gamE4ILxAZwWgnaETYLAH8AWgnaEa4MAH8AQAncESYLEX4AJgnhERcLIXsADQnqEQgLMXUA9Qj2EfoKQG4A3wgEEu0KTmQA1QgNEucKVV8AQAncEZ4MEX4AJgnhEY8MIXsADQnqEYAMMXUA9Qj2EXIMQG4A3wgEEmUMTmQA1QgNEl8MVV8Anwg8D8gKAIEAxAk8D3QLAIEAnwg8DzILAIEARAg8DzILAIEARAg8DwoMAIEAxAk8D+wMAIEAXQ08D+wMAIEAXQ08D1IMAIEAMQw8D1IMAIEAMQw8D3QLAIEAnwh6D4oKQACSnwhyD4oKQPOTnwhtD4sKP+qUnwhpD4wKPuGWnwhkD44KPdmYnwhgD48KPNGanwhcD5IKOsmdnwhYD5QKOMGhnwhUD5cKNbmlnwhQD5oKM7KqnwhND50KMKuvnwhKD6EKLKS1nwhHD6QKKJ27nwhFD6gKJJfCnwhCD6wKIJLKnwhAD7EKG43Snwg/D7UKFonanwg+D7kKEYbjnwg9D74KDIPsnwg8D8IKB4L0nwg8D8UKA4H6xAl6DzYLQACSxAk8D20LCYLxxAk+D2YLEYbjxAlAD18LGIrXxAlCD1kLH5HLxAlFD1MLJpnAxAlJD04LK6K2xAlOD0gLMKyuxAlTD0QLNbemxAlZD0ALOMOgxAleDzwLO86bxAllDzoLPdqYxAlrDzgLP+WVxAlxDzcLQPCTxAl2DzYLQPiTxAmcETYLQACSWgmcEfgKQACSOAmeEeQKQACSFgmlEdAKQACS9QiwEbwKQACS1QjAEaoKQACSuAjUEZkKQACSqwjfEZEKQACSpAbyEFQLAAB/pAalEDYLsbVCpAbjEFML8PF9pAbUEFAL4eN4pAbHEEwL1NZwpAa9EEgLycxmpAazEEILwMNbpAasED0LuLxPpAaoEDkLtLhIuvoZFRQHAAB/uvrrExQHAAB/ivgZFRQHAAB/ivjrExQHAAB/uvrrE2oJAACBuvoZFWoJAACBivjrE2oJAACBivgZFWoJAACBpAYIFB0LBn4PpAYHFCUL/XsfpAYFFCwL9HYtpAYBFDML7G86pAb+EzkL5GZGpAb5Ez8L3FtRpAb0E0QL1k9apAbuE0kL0ENhpAbnE00LzDZmpAbgE1ALyClqpAbZE1ILxBttpAbSE1MLwg5upAbOE1QLwQdupAbKE1QLwABu5AasE3oLwABu2Qa1E3MLwABuzAa8E2wLwABuvwbCE2QLwABusgbHE1wLwABuEgfVE2QLSGQfEQfUE2YLRWQlCQfbE2ILP2gk6gbwE04LK3Mh3Qb3E0YLInYh4gbyE1ILGnIy7AbsE1cLIXAz7ga4E34L0Bdz2Ab2E0wLFHMy6gbIE3gL2yty1QbRE2wL0idw3AbNE3EL1Cdx3AblE2ML8lRe1wbIE3ALzBlxrwYFFCsLBXseugYCFDULB3klrwYEFC4LAHolzQbVE2gL0ShvzQbNE2oLyhpwxgbYE2MLzyluxAbRE2ULyRpv+wbnE1YLOW4c+wbhE2MLJmk79AbXE3EL/lBi7AblE2QLC2JQ5QbqE14LCmZL4AbsE1sLB2dLzAb+EzsLGHkcxwb7E0YLAnE62wbvE1gLBGdKyAbsE1gL5lJetQb5E0UL6WNMtQb3E0gL5V1SAAfbE2sLIWNIrAbtE04L00Riswd6DzYLpKkAswd6D7ULpKkABghGDzYL2IcA8AdPDzYLyo0A2wdaDzYLvZQAzQdkDzYLtJoAvwduDzYLrKEALwg9DzML8oIAGghBDzQL5YQAxAdqD78Lr54A2AdcD8sLu5UA7gdQD9gLyY0ABAhGD+UL2IgAHAhAD/ML54QAMAg9D/8L84IA2gZfEDYLpKkApAalEDYLn8I2uwaEEDYLnrYiygZxEDYLoK8SpAbyEFQLwABupAbjEFMLt/RnpAbUEFALr+lfpAbHEEwLqt9YpAa9EEgLptdQpAazEEILo9BIpAasED0Lock/pAaoEDkLoMY74AelDw4MwABuswd7D70LoK4PtAd8D8ULn7Mctgd9D84LnroouQeAD9cLn8E0vAeDD+ALoMg+wAeHD+kLo89HxQeLD/ELptdPygeQD/kLqt9XzweVD/8Lrude1QebDwUMs+9k2gegDwoMufdprQajEEILocpAswaYEEILoMY7sgaeEEULocpASQfvD4oLnrciJAcfEIMLn8Q4SgfwD44LnrooSwfxD5MLnr0uTAfyD5cLn8E0TgcFEKoLpdRMTgf0D5wLn8Q5UAf1D6ALoMg+Ugf3D6ULoctDVAf5D6kLo89H4gaHEHELq+BY4gaAEG8LqNtTmQfOD+ALrude0wZ1EFMLn8M42QZqEFILn78xbgfcD7cLos1FbwfdD7kLo89HcAfeD7sLo9FJnweeD8sLn8Q5oQegD9ALoMg+owehD9QLoctDpQejD9kLo89HpweKD78LnrUfWgnaES4LCX7xWgnYEScLEXrjWgnWESELGHbXWgnUERsLH2/LWgnRERULJmfAWgnNEQ8LK162WgnIEQoLMFSuWgnDEQULNUmmWgm9EQELOD2gWgm4Ef4KOzKbWgmxEfsKPSaYWgmrEfoKPxuVWgmlEfgKQBCTWgmgEfgKQAiTTQnYER4LG3jfTQnXERoLHnXZPwnZERMLJnPaSgmwEfIKPyOYSgmtEfEKQB6WGAnhEfgKPWfVOgmyEegKQSOZCwnmEfAKQ2PVBgnZEdgKSka0/gjrEekKSV/WDAnAEc4KRyWd/QjFEcYKSSSe3QgCEtkKV1Xd7wjMEb0KSiKf0wgMEtcKW1Tk0wgLEtMKXFDdxAjjEaMKTRmePgnKEfkKOlCwKAnMEesKQUqwEwnUEeAKRkmz+AjfEdAKTkO15AjoEcMKUjy00wj2EbsKVzm4NAnUEf8KNmHCLQndEQsLLXLfKwnXEfsKOWHFWgnaEbUM934PWgnYEbwM73odWgnWEcIM6HYpWgnUEcgM4W81WgnREc4M2mdAWgnNEdQM1V5KWgnIEdkM0FRSWgnDEd4My0laWgm9EeIMyD1gWgm4EeUMxTJlWgmxEegMwyZoWgmrEeoMwRtrWgmlEesMwBBtWgmgEewMwAhtWgmcEewMwABuOAmeEdgMwABuFgmlEcQMwABu9QiwEbAMwABu1QjAEZ4MwABuuAjUEY0MwABuqwjfEYUMwABuTQnZEbMM+HwbTQnYEbYM9HoiTQnXEbkM8HgoTQnWEb0M7XUuRwnJEc4M1lVVSgm0Ed4MxSppPgnKEckM2VVWSgmwEd8MxCRqSgmtEeAMwx5rMgm+EcwMzjhmLwnMEcAM3lZXGAnhEZ4MC3UxIQnPEbgM41ZZLQnXEbEM824/CwnmEZYME3My/gjrEY8MG3EyDAnAEboMziltGAnSEbMM5lZaBgnZEagM7VVc/QjFEbEM0Chu7wjMEagM0ihw9AjhEZ4M9VRf6wjmEZkM+FNg3wjuEZEM/lFi4Qj5EYUMH2VG1AgMEm0MR2Qf0wgLEm8MRGUl0wgLEnEMQWUq0ggKEnMMPmQw3AjgEZoM4TRv0ggKEnUMOmQ10wj2EYsMA09kzAj8EYYMBk1lugjwEYoM2iJ0uQjuEYoM1x50twjsEYkM0xp0tgjqEYkM0Bd0NwnbEagMA3sfKgneEaAMC3ogHAnZEawM9mlHGAnaEakM+GhICQngEaAMAGhJAgnjEZwMBGdK+gjnEZcMCGZL9gjpEZUMC2ZM7Aj5EXwMNG8h4QgAEnYMPGsi0wgBEoAMH15Q0AgEEn4MIVxRxAj2EYkM7jdxOgnUEbkM7G0+xAl6DyoNwABuxAmcESoNwABu7AeaDxUMwABu+QeQDx0MwABuCAiIDyUMwABuGAiBDy8MwABuKAh9DzgMwABuNgh7D0AMwABuRAh6D0gMwABuxAnaEXQLAH8AIhDaEXQLAH8A/g/aET0MAH8AMBDaEV4MAH8AGhDaEVYMAH8AERDaEVIMAH8ACxDaEU4MAH8ABhDaEUsMAH8AAxDaEUgMAH8AARDaEUYMAH8AABDaEUQMAH8A/w/aEUMMAH8A/g/aEUEMAH8A/g/aEUAMAH8A/g/aET8MAH8A/g/aET4MAH8AMBDaEewMAH8AxAnaEewMAH8AxAk8D20LAILxxAk+D2YLAITjxAlAD18LAIjWxAlCD1kLAI3JxAlFD1MLAJS9xAlJD04LAJyxxAlOD0gLAKanxAlTD0QLALCdxAlZD0ALALyVxAleDzwLAMiOxAllDzoLANSJxAlrDzgLAOGFxAlxDzcLAO6CxAl2DzYLAPeBxAl6DzYLAACBXQ16DzYLAACBXQ11DzYLAPaBXQ13DzYLAPmBXQ14DzYLAP2BMQx1DzYLAPaBMQw8D2wLAILwMQw+D2ULAIXhMQxAD10LAIrSMQxDD1YLAJDEMQxID1ALAJm2MQxMD0oLAKOqMQxSD0ULAK6fMQxYD0ALALuWMQxfDzwLAMiOMQxmDzkLANeIMQxtDzcLAOaEMQw8D3QLfwAAMQw8D2wLfwAAMQw+D2ULfwAAMQxAD10LfwAAMQxDD1YLfwAAMQxID1ALfwAAMQxMD0oLfwAAMQxSD0ULfwAAMQxYD0ALfwAAMQxfDzwLfwAAMQxmDzkLfwAAMQxtDzcLfwAAMQx1DzYLfwAAMQx0D38LfwAAMQxqD8gLfwAAMQxXDw4MfwAAMQw8D1IMfwAAFhEqDaANAACBFhHiDJwNABCCFhGbDI4NAB+FFhFWDHgNAC6KFhEUDFoNADyQFhHWCzQNAEmYFhGeCwcNAFaiFhFsC9MMAGCtFhFAC5kMAGq6FhEcC1oMAHLHFhEACxgMAHjWFhHsCtILAHzlFhHhCosLAH70FhHfCkILAH8EFhHlCvoKAH0TFhH1CrMKAHojFhENC28KAHUyFhEtCy4KAG5AFhFVC/IJAGVNFhGEC7sJAFtYFhG6C4oJAFBjFhH1C2EJAENsFhE0DD4JADVzFhF4DCQJACd5FhG+DBMJABd9FhEGDQoJAAh/FhFODQoJAPh/FhGWDRMJAOl9FhHcDSQJANl5FhEgDj4JAMtzFhFfDmEJAL1sFhGaDooJALBjFhHQDrsJAKVYFhH/DvIJAJtNFhEnDy4KAJI/FhFHD28KAIsyFhFfD7MKAIYjFhFvD/oKAIMTFhF1D0ILAIEEFhFzD4sLAIL0FhFoD9ILAITlFhFUDxgMAIjWFhE4D1oMAI7HFhEUD5kMAJa6FhHoDtMMAKCtFhG2DgcNAKqiFhF+DjQNALeYFhFADloNAMSQFhH+DXgNANKKFhG5DY4NAOGFFhFyDZwNAPCCXQ0qDaANAACBXQ3iDJwNABCCXQ2bDI4NAB+FXQ1XDHkNAC6KXQ0VDFsNADyQXQ3YCzUNAEmYXQ2fCwgNAFWiXQ1tC9QMAGCtXQ1BC5sMAGq5XQ0dC10MAHHHXQ0BCxsMAHjVXQ3tCtULAHzkXQ3hCo4LAH7zXQ3eCkYLAH8DXQ3lCv4KAH4TXQ3zCrgKAHoiXQ0LC3QKAHUwXQ0qCzMKAG8+XQ1SC/cJAGZMXQ2AC78JAFxXXQ21C44JAFFiXQ3vC2QJAERrXQ0uDEEJADZzXQ1xDCYJACh5XQ23DBQJABl9XQ3+DAoJAAp/XQ1GDQkJAPp/XQ2ODREJAOp9XQ3UDSIJANt6XQ0XDjsJAM10XQ1XDlwJAL9tXQ2TDoQJALJkXQ3JDrQJAKZaXQ35DuoJAJxOXQ0iDyUKAJNBXQ1DD2UKAIw0XQ1cD6kKAIclXQ1tD+8KAIMWXQ11DzYLAIEGMQx1DzYLAIEGMQx0D38LAIH3MQxqD8gLAIPnMQxXDw4MAIjYMQw8D1IMAI3JXQ08D1IMAI3JXQ0YD5IMAJW7XQ3tDs0MAJ+vXQ26DgMNAKqjXQ2CDjENALaZXQ1EDlgNAMORXQ0BDncNANKKXQ27DY4NAOGFXQ1zDZsNAPCCXQ1TDxwNgQAAXQ1ODxgNgQAAXQ1JDxMNgQAAXQ1FDw0NgQAAXQ1CDwcNgQAAXQ0/DwANgQAAXQ0+D/oMgQAAXQ08D/MMgQAAXQ08D+wMgQAAXQ0XD10NgQAAXQ3TDpYNgQAAXQ2JDsYNgQAAXQ05DuwNgQAAXQ3lDQgOgQAAXQ2PDRoOgQAAXQ03DSEOgQAAXQ3eDB0OgQAAXQ2HDA8OgQAAXQ0zDPUNgQAAXQ3iC9INgQAAXQ2WC6QNgQAAXQ1QC24NgQAAXQ0RCzANgQAAXQ3bCuoMgQAAXQ2tCp4MgQAAXQ2KCk0MgQAAXQ1wCvkLgQAAXQ1hCqILgQAAXQ1dCkkLgQAAXQ1kCvEKgQAAXQ11CpsKgQAAXQ2SCkcKgQAAXQ24CvcJgQAAXQ3oCq0JgQAAXQ0gC2kJgQAAXQ1gCywJgQAAXQ2oC/gIgQAAXQ31C80IgQAAXQ1HDKwIgQAAXQ2dDJUIgQAAXQ30DIkIgQAAXQ1NDYgIgQAAXQ2kDZIIgQAAXQ36DaYIgQAAXQ1NDsUIgQAAXQ2cDu4IgQAAXQ3kDiAJgQAAXQ0mD1sJgQAAXQ1hD50JgQAAXQ2TD+YJgQAAXQ27DzUKgQAAXQ3ZD4gKgQAAXQ3tD94KgQAAXQ32DzYLgQAAXQ16DzYLgQAAXQ11DzYLgQAAXQ13DzYLgQAAXQ14DzYLgQAAXQ0qDaANgQAAXQ3iDJwNgQAAXQ2bDI4NgQAAXQ1XDHkNgQAAXQ0VDFsNgQAAXQ3YCzUNgQAAXQ2fCwgNgQAAXQ1tC9QMgQAAXQ1BC5sMgQAAXQ0dC10MgQAAXQ0BCxsMgQAAXQ3tCtULgQAAXQ3hCo4LgQAAXQ3eCkYLgQAAXQ3lCv4KgQAAXQ3zCrgKgQAAXQ0LC3QKgQAAXQ0qCzMKgQAAXQ1SC/cJgQAAXQ2AC78JgQAAXQ21C44JgQAAXQ3vC2QJgQAAXQ0uDEEJgQAAXQ1xDCYJgQAAXQ23DBQJgQAAXQ3+DAoJgQAAXQ1GDQkJgQAAXQ2ODREJgQAAXQ3UDSIJgQAAXQ0XDjsJgQAAXQ1XDlwJgQAAXQ2TDoQJgQAAXQ3JDrQJgQAAXQ35DuoJgQAAXQ0iDyUKgQAAXQ1DD2UKgQAAXQ1cD6kKgQAAXQ1tD+8KgQAAXQ08D1IMgQAAXQ0YD5IMgQAAXQ3tDs0MgQAAXQ26DgMNgQAAXQ2CDjENgQAAXQ1EDlgNgQAAXQ0BDncNgQAAXQ27DY4NgQAAXQ1zDZsNgQAAxAl6DyoNAAB/xAlzDyoNAPF+xAlsDygNAON8xAllDyYNANZ4xAlfDyQNAMlzxAlZDyENAL1sxAlUDx0NALFkxAlODxgNAKdaxAlKDxMNAJ1QxAlGDw0NAJVExAlCDwgNAI44xAlADwENAIksxAk+D/sMAIUfxAk9D/UMAIISxAk8D/AMAIEJyg56DyoNAAB/yg55DyoNAP5/yg55DyoNAP9/yg56DyoNAP9/gw15DyoNAP5/gA15DyoNAP5/fA14DyoNAP1/eQ13DyoNAPt/dg12DyoNAPh/cw10DyoNAPV+cA1zDyoNAPF+bQ1xDykNAO1+aw1uDykNAOh9aA1sDygNAON8Zg1pDygNAN56ZA1nDycNANh5Yg1kDyYNANN3YQ1hDyUNAM10YA1fDyQNAMhyXw1cDyINAMJvXg1ZDyENAL1sXQ1WDx8NALdoXQ1VDx4NALRmXQ1TDxwNALFjXQ1ODxgNAKZaXQ1JDxMNAJ1PXQ1FDw0NAJRDXQ1CDwcNAI43XQ0/DwANAIgqXQ0+D/oMAIQcXQ08D/MMAIIORAg8DxIM94IPRAg+DxkM74YdRAhADx8M6IopRAhCDyUM4ZE1RAhFDysM2plARAhJDzEM1aJKRAhODzYM0KxSRAhTDzsMy7daRAhZDz8MyMNgRAheD0IMxc5lRAhlD0UMw9poRAhrD0cMweVrRAhxD0gMwPBtRAh2D0gMwPhtxAlzDyoNwPNtxAlsDygNweZrxAllDyYNwttpxAlfDyQNxdBlxAlZDyENx8RhxAlUDx0Ny7lbxAlODxgNz65TxAlKDxMN1KNLxAlGDw0N2ppBxAlCDwgN4JI3xAlADwEN54srxAk+D/sM7oYfxAk9D/UM9YMSxAk8D/AM+4EJxAnaEW0LCX7xxAnYEWYLEXrjxAnXEV8LGHbXxAnUEVkLH2/LxAnREVMLJWfAxAnNEU4LK162xAnIEUkLMFSuxAnDEUQLNUmmxAm+EUALOD6gxAm4ET0LOzKbxAmyEToLPSeYxAmrETgLPxuVxAmlETcLQBCTxAmhETYLQAiTWgnXESELGHbXWgnRERULJWfAWgnDEQYLNUmmWgm+EQILOD6gWgmyEfwKPSeYWgmhEfgKQAiTgw0cEDYLAACBfw0cEDYLAACBeg0bEDYLAACBdg0aEDYLAACBcg0YEDYLAACBbg0WEDYLAACBaw0TEDYLAACBZw0QEDYLAACBZQ0NEDYLAACBYg0JEDYLAACBYA0FEDYLAACBXw0BEDYLAACBXg38DzYLAACBXQ35DzYLAACBXQ32DzYLAACBCw8cEDYLAACBow+cETYLAACBhg+FETYLAACBbA9sETYLAACBVA9RETYLAACBPw8zETYLAACBLQ8TETYLAACBHg/yEDYLAACBEg/QEDYLAACBCg+tEDYLAACBBQ+JEDYLAACBAw9kEDYLAACBBQ9AEDYLAACBxAmcETYLAACBvQdzD8oLo64cxgdsD88LqKkcxgdsD9MLp60j1wdkD+YLrK8x6AdXD+sLtaIq3QdyD/0LrMlN/AddDwwMtrpM8wdSD/ILu54q/gdND/gLwJsrCAhHD/YLy5AdCghJD/8Lxpgr+Qd2DxgMtd5hHQhGDw4MzZcyAQhyDx0Mt91iMAg/Dw8M4YkhHwhNDxsMxalHCwhuDyIMuNxiFAhrDygMuttjNQhqDz0Mv+Np5AeGDwwMsuVh6weADxEMtONhKghaDy8MwcRcxAmjESoNwA1txAmqESgNwRlrxAmxEScNwiVpxAm3ESQNxDBlxAm9ESENxzxhxAnCER0Ny0dbxAnHERgNz1JUxAnMERMN1FxLxAnQEQ4N2WZCxAnTEQgN4G43xAnWEQIN53UrxAnYEfsM7nofxAnZEfUM9X0TxAnaEfEM+38JWgnXEcIM6HYpWgnREc4M22dAWgm+EeIMyD5gWgmyEegMwydoWgmhEesMwAhtaxG1DioNAAB/axFIDyoNAAB/kRG1DioNAAB/lhHDDioNAAB/mRHQDioNAAB/mxHeDioNAAB/nBHsDioNAAB/nBHGDyoNAAB/mxHXDyoNAAB/mBHnDyoNAAB/kxH3DyoNAAB/jREGECoNAAB/hBEUECoNAAB/ohBgESoNAAB/mBBtESoNAAB/jBB5ESoNAAB/fxCDESoNAAB/cRCMESoNAAB/YRCTESoNAAB/URCYESoNAAB/QRCbESoNAAB/MBCcESoNAAB/xAmcESoNAAB/0g56DyoNAAB/2Q56DyoNAAB/4A55DyoNAAB/RRF5DyoNAAB/SRF5DyoNAAB/TRF4DyoNAAB/UBF3DyoNAAB/VBF1DyoNAAB/VxFzDyoNAAB/WhFxDyoNAAB/XRFuDyoNAAB/YBFrDyoNAAB/YhFoDyoNAAB/ZRFkDyoNAAB/ZhFgDyoNAAB/aBFcDyoNAAB/aRFYDyoNAAB/ahFTDyoNAAB/axFPDyoNAAB/axFLDyoNAAB/MBDaEfMMAH4PMBDYEfsMAHseMBDWEQINAHctMBDTEQkNAHA7MBDPEQ8NAGlIMBDKERUNAF9UMBDFERoNAFRfMBC/ER8NAEhpMBC5ESMNADtwMBCyESYNAC13MBCrESgNAB57MBCjESoNAA9+xAmjESoNAA9+xAmqESgNAB18xAmxESYNACp4xAm3ESQNADdzxAm9ESENAENsxAnCER0NAE9kxAnIERgNAFlaxAnMERMNAGNQxAnQEQ0NAGtExAnUEQgNAHI4xAnWEQENAHcsxAnYEfsMAHsfxAnZEfUMAH4SxAnaEfAMAH8J1hCDEbIMaUcA1hCDEewMaUcA0RCJEbIMZksAzBCPEbIMY08AxxCVEbIMYFMAxxCVEYUMYFMAvBChEYMMWVsAsBCsEYEMUWIAoxC2EX4MSWgARhDZEWQMDn4AWxDVEWsMG3wAbxDQEXEMKHkAgRDJEXYMNHQAkxDAEXsMP24AxxCWEewMYFQAthCnEewMVV8AohC2EewMSWgAjhDDEewMO3AAeBDNEewMLXcAYBDUEewMH3sASBDZEewMD34AJRGjEXIMRmkN/xC6EWsMOXEK1xDMEWQMLHcIrRDZEV0MHnsFgRDhEVUMD34DVRDkEU0MAX8AKRDiEUUM8n79/g/aET0M5Hz7MBDaEV4M6V9RGhDaEVYM5GhDERDaEVIM4m06CxDaEU4M4XExBhDaEUsM4HUnAxDaEUgM4HcgARDaEUYM4HgZABDaEUQM4XoT/w/aEUMM4XoO/g/aEUEM4XsJ/g/aEUAM4nsG/g/aET8M4nsC/g/aET4M43z+RhDZEWQM7ldbWxDVEWsM8EtlbxDQEXEM8jxvgRDJEXYM8Sp3kxDAEXsM7hZ8oxC2EX4M6gB93BChEYkM6gB9yhCpEYUM6gB9thCwEYIM6gB9JBGjEXMMRWkRIxGjEXQMRGkUIhGkEXUMQ2kZIBGlEXcMQGkgHBGmEXkMPGcqGBGoEXwMN2U1EhGpEX8MMGFCDBGqEYEMKVtOBhGqEYMMIlVYARGrEYUMG05h+xCqEYYMFEZo9hCqEYgMDDxv8BCoEYkMBTJ16xCnEYkM/id55hClEYkM9xt84RCjEYkM8Q993xCiEYkM7Qd9FhGsEXMMP2wYFRGsEXYMPGojFBGrEXkMOGgvEhGpEX4MMmI/CRGzEXEMOm4YCBGzEXQMOG0jBxGyEXcMNGovBhGxEXwMLmQ//hC6EW8MN3AX/RC5EXIMNG8iBBGvEYAMJ11O/BC4EXUMMGwuAhGtEYMMIVZY+xC3EXoMKmY+8hDAEW0MM3IW8RC/EXAMMHEh+RC1EX4MI15N8BC+EXMMLG4t9xCzEYEMHldX9hCxEYMMGE9g7xC9EXcMJ2g99BCuEYUMEkZo7RC7EXwMIGBN8hCrEYcMDD1v6xC5EX4MG1lX3BDJEWkMK3YV6hC2EYEMFVFg2xDJEWwMKXQg6BC0EYMMEEho2hDIEW8MJXEs5xCxEYUMCj5v2RDHEXMMIGs85RCuEYcMAzN04xCrEYgM/Sd51xDEEXgMGmNM4RCoEYkM9xt81hDCEXoMFVtW4BCkEYkM8A991BDAEX0MEFNfxhDREWgMInYf0xC9EX8MC0pnxRDQEWsMH3Qr0RC6EYEMBkBuxBDOEXAMGm070BC3EYMMADR0whDMEXQMFGVLzhC0EYQM+yl4wRDKEXcMEF1VzRCxEYUM9Rx7sRDXEWEMHXoSwBDHEXkMC1VesRDXEWQMG3kdyxCtEYUM8A99vxDFEXwMB0tmsBDWEWcMGHYqvRDCEX4MAkFtrxDUEWwME286vBC/EX8M/TZzrRDSEXAMDmdJuxC7EYAM+Cl4rBDQEXMMCl9UuRC4EYEM8x17qxDOEXYMBlZduBC0EYIM7w99nRDbEWQMEncpnRDcEWEMFHocqhDLEXgMAk1lmxDZEWgMDXE5qRDIEXoM/kJsqBDFEXwM+jZzmhDXEW0MCWhJphDBEX0M9ip3ihDgEVoMEH0QmRDUEXAMBWBTiRDfEV0MDnsbpRC+EX4M8h17mBDSEXIMAldciRDeEWAMC3gnpBC6EX4M7hB9lxDPEXUM/k5klhDMEXcM+0NshxDdEWUMB3I4lRDJEXgM9zdyhhDaEWkMA2lIlBDGEXoM9Ct3hhDYEWwMAGFSkxDCEXsM8B56hRDWEW8M/VhbdBDhEV0MBXkmdRDiEVkMB3wahBDTEXEM+k5kgxDQEXMM90RrcxDfEWEMAXM3ghDNEXUM9DhychDdEWYM/WpGgRDJEXYM8St3cRDaEWgM+2JRYBDkEVIMAn4OXxDjEVUMAH0ZcBDYEWsM+FlaXxDiEVkM/nklcBDVEW0M9k9jbxDSEW8M80RrXhDgEV0M+nM1XRDeEWIM92pFXBDcEWUM9WJQXBDZEWcM81lZWxDXEWoM8U9iSRDiEVUM93okSRDjEVEM+X0XSBDhEVkM9HM0RxDeEV4M8WpERxDcEWEM72JPMxDiEUoM834LRhDaEWMM7llZMhDiEU0M8XwWMhDhEVEM73kiMRDfEVUM7XMzMRDdEVoM62pDMBDbEV0M6mJOHBDfEUkM6nsVHBDgEUYM7H0JGxDeEU0M6HghGxDdEVEM5nIyDBDdEUMM5nwJGhDaEVYM5GlCDBDdEUYM5XoUCxDcEUoM43cg7xGBELoLfQgW4hGVEPkLfA8W1RGqEDEMexYWxxG+EGMMeh0WuxHSEI0MeCMW9BF4EKELfQUW+BFvEI4LfQIW+RFpEIULfQEW+hFkEH8Lff8W+xFgEHsLff0W+xFdEHgLffwW/BFaEHYLffsW/BFYEHULffsW/BFWEHQLffoW/BFTEHQLffkW/BFREHMLffgW/BFQEHMLffgW/BFOEHMLffcW+xFNEHQLffcW+xFLEHQLffYW+xFKEHQLffYW+xFIEHULffUW+xFHEHYLffUW+hFFEHcLfPQW+hFDEHgLfPQW+RFAEHoLfPMW+BE+EH0LfPIW+BE7EIALfPEW9hE4EIQLfPAW9RE1EIkLfO8W8xEwEJILfO0W8BEsEJwLe+wW7hEoEKYLe+sW0hH/Dw0MeN0W2REJEPYLeeAW4BETEN0LeuQW5xEeEMILe+cW2hHLD3QLcswU2hHKD3ELcssU2hHID24LccsU2RHGD2sLccoU2BHCD2YLcMkU1xG+D2ELcMcU1RG5D1wLb8UU0hGyD1YLbsMUzxGpD1ALbMATyhGhD0sLar0TxhGYD0YLabsTwRGQD0ILZ7gSyRGID/QKZbUSxhGNDxcLZrcSxBGPDy0LZ7cS4hGwD/kKbcIU9hHaD/wKdNEVBBIGEP8Ked8WDRI0EAELfO8WERJiEAELff4WDxKREAELfA4WBxK/EP8Keh0W+hHsEP0KdSwV5xEWEfoKbzoU0BE+EfUKZ0gTtBFjEfAKXlQRkxGEEesKU18PbxGhEeQKR2kNSBG5Ed0KOnEKHhHMEdUKLHcI8hDaEc4KHXwFxRDiEcUKDn4ClxDkEb0K/38AaRDhEbUK7379PBDXEa0K4Hv6EBDJEaUK0nb45w+1EZ0KxG/1wA+cEZYKt2fznA9+EZAKq13xfQ9dEYoKoFLvYQ83EYUKl0XtSw8PEYEKkDjsOQ/jEH4KiinrLQ+2EHwKhhrqJg+IEHsKgwvqJQ9aEHsKg/vqKg8rEHsKhezqNA/+D30KiNzqCw8cEDYLhufqFw8XEPgKhuXqJQ8NELoKh+Lqow+cETYLt2fzhg+FETYLrV/xbA9sETYLpVfwVA9RETYLnU7uPw8zETYLlkTtLQ8TETYLkDnsHg/yEDYLjC7rEg/QEDYLiCPqCg+tEDYLhRfqBQ+JEDYLgwvqAw9kEDYLg//qBQ9AEDYLhPPqIhDaEXQL5Hz7IhDaEXIL43z7IhDaEXEL43z7IhDaEW8L43z7IhDaEW4L43z7IRDZEWwL43v7IRDZEWoL43v7IBDZEWkL4nv7HxDZEWcL4nv7HRDYEWUL4Xv6GxDXEWIL4Hv6GBDWEV8L33r6ExDVEVwL3Xr6DBDTEVcL23n5ABDOEVAL1nj58g/JEUkL0nb45A/CEUMLzXT31w+8ET8LyHH2yQ+0ETsLw2/1vA+sETgLv2z0sA+kETcLu2r0PhGQEXcMTmMOOxGTEXEMTWQOORGVEW4MTGUONxGWEWwMTGUONhGXEWsMS2UONRGYEWoMS2YNNBGZEWoMSmYNMxGaEWkMSmYNMhGbEWkMSmcNMRGcEWkMSWcNMBGcEWkMSWcNLxGdEWkMSWcNLhGeEWkMSGcNLRGeEWoMSGgNLBGfEWoMSGgNKxGfEWsMSGgNKhGgEWwMR2gNKRGhEW0MR2gNKBGhEW4MR2kNJhGiEXAMRmkNqxH9EIoMczIVlxEnEYcMbEATfRFNEYIMZE0SYBFxEX0MWlgQIhDaEXILAH/9IhDaEXELAH/5IhDaEW8LAH/2IhDaEW4LAH7zIRDZEWwLAH7wIRDZEWoLAH3tIBDZEWkLAH3pHxDZEWcLAHzlHRDYEWULAHvhGxDXEWILAHrbGBDWEV8LAHjVExDVEVwLAHXODBDTEVcLAHDEABDOEVALAGe28g/JEUkLAFyo5A/CEUMLAE+c1w+8ET8LAEGTyQ+0ETsLADKLvA+sETgLACKGsA+kETcLABGCxAnaEW0LAH7xxAnYEWYLAHzjxAnWEV8LAHjWxAnUEVkLAHPJxAnREVMLAGy9xAnNEU4LAGSxxAnIEUgLAFqnxAnDEUQLAFCdxAm9EUALAESVxAm4ETwLADiOxAmxEToLACyJxAmrETgLAB+FxAmlETcLABKCxAmgETYLAAmBFhEqDboNfwAAFhHfDLYNfwAAFhGUDKgNfwAAFhFMDJENfwAAFhEIDHENfwAAFhHHC0kNfwAAFhGMCxoNfwAAFhFYC+QMfwAAFhEqC6cMfwAAFhEEC2YMfwAAFhHnCiAMfwAAFhHSCtgLfwAAFhHHCo0LfwAAFhHECkELfwAAFhHLCvYKfwAAFhHbCqwKfwAAFhH1CmUKfwAAFhEWCyEKfwAAFhFAC+IJfwAAFhFxC6kJfwAAFhGpC3YJfwAAFhHnC0oJfwAAFhEpDCYJfwAAFhFwDAsJfwAAFhG5DPkIfwAAFhEEDe8IfwAAFhFQDe8IfwAAFhGbDfkIfwAAFhHkDQsJfwAAFhErDiYJfwAAFhFtDkoJfwAAFhGrDnYJfwAAFhHjDqkJfwAAFhEUD+IJfwAAFhE+DyEKfwAAFhFfD2UKfwAAFhF5D6wKfwAAFhGJD/YKfwAAFhGQD0ELfwAAFhGND40LfwAAFhGCD9gLfwAAFhFtDyAMfwAAFhFQD2YMfwAAFhEqD6cMfwAAFhH8DuQMfwAAFhHIDhoNfwAAFhGNDkkNfwAAFhFMDnENfwAAFhEIDpENfwAAFhHADagNfwAAFhF1DbYNfwAAFhEqDaANfwAAFhHiDJwNfwAAFhGbDI4NfwAAFhFWDHgNfwAAFhEUDFoNfwAAFhHWCzQNfwAAFhGeCwcNfwAAFhFsC9MMfwAAFhFAC5kMfwAAFhEcC1oMfwAAFhEACxgMfwAAFhHsCtILfwAAFhHhCosLfwAAFhHfCkILfwAAFhHlCvoKfwAAFhH1CrMKfwAAFhENC28KfwAAFhEtCy4KfwAAFhFVC/IJfwAAFhGEC7sJfwAAFhG6C4oJfwAAFhH1C2EJfwAAFhE0DD4JfwAAFhF4DCQJfwAAFhG+DBMJfwAAFhEGDQoJfwAAFhFODQoJfwAAFhGWDRMJfwAAFhHcDSQJfwAAFhEgDj4JfwAAFhFfDmEJfwAAFhGaDooJfwAAFhHQDrsJfwAAFhH/DvIJfwAAFhEnDy4KfwAAFhFHD28KfwAAFhFfD7MKfwAAFhFvD/oKfwAAFhF1D0ILfwAAFhFzD4sLfwAAFhFoD9ILfwAAFhFUDxgMfwAAFhE4D1oMfwAAFhEUD5kMfwAAFhHoDtMMfwAAFhG2DgcNfwAAFhF+DjQNfwAAFhFADloNfwAAFhH+DXgNfwAAFhG5DY4NfwAAFhFyDZwNfwAAgw15DyoNAGNPgA15DyoN9WNPfA14DyoN6WJOeQ13DyoN3mBMdg12DyoN011Kcw10DyoNyVlIcA1zDyoNv1VEbQ1xDykNtlBBaw1uDykNrUs9aA1sDygNpkU4Zg1pDygNnj8zZA1nDycNmDguYg1kDyYNkjEoYQ1hDyUNjSoiYA1fDyQNiSIcXw1cDyINhhsWXg1ZDyENgxMPXQ1WDx8NggsJXQ1VDx4NgQUEgw07D28NAFlbgw30Dq0NAE1lgw2mDuENAEBugw1TDgoOADJ1gw37DSoOACN6gw2gDT4OABR9gw1DDUcOAAR/gw3lDEQOAPR+gw2JDDYOAOV8gw0vDBwOANZ4gw3ZC/gNAMdygw2IC8kNALpqgw0+C5ENAK1ggw37ClANAKJVgw3ACgcNAJhJgw2QCrcMAJA8gw1pCmIMAIktgw1NCgkMAIUegw08Cq0LAIIPgw03ClALAIH/gw09CvIKAILwgw1PCpcKAIXggw1sCj4KAIrRgw2UCukJAJHDgw3GCpoJAJm2gw0BC1IJAKOqgw1FCxIJAK6fgw2QC9oIALuVgw3hC60IAMmOgw04DIkIANeIgw2SDHEIAOaEgw3vDGQIAPaBgw1MDWIIAAaBgw2pDWwIABWDgw0EDoEIACWGgw1bDqIIADOMgw2uDs0IAEGTgw37DgIJAE6cgw1BD0AJAFqmgw1/D4YJAGSygw2zD9MJAG2/gw3eDyYKAHTNgw3+D34KAHrcgw0TENkKAH3rgw0cEDYLAH/7fw0cEDYL8X77eg0bEDYL4nv7dg0aEDYL1Hf7cg0YEDYLxnH7bg0WEDYLuWr8aw0TEDYLrmD8Zw0QEDYLo1b8ZQ0NEDYLmUv9Yg0JEDYLkT79YA0FEDYLizH+Xw0BEDYLhiL/Xg38DzYLgxT/XQ35DzYLgQoAgA06D28N9VlafA06D28N6VdZeQ06D24N3lZXdg05D24N01NVcw04D20NyVBScA03D2wNv0xOaw00D2kNrkRFZw0yD2cNozw+ZQ0wD2QNmTQ1Yg0tD2INki0tYA0qD18NiyIjXw0nD1wNhhgZXg0kD1kNgw4OgA30DqwN9U1lfA30DqwN6UxjeQ3zDqsN3kphdg3yDqsN00hfcw3yDqoNyUVbcA3xDqgNv0JXaw3uDqUNrjtNZw3tDqMNozRFZQ3qDqANmS07Yg3oDp0NkiczYA3mDpoNix0nXw3jDpcNhhUbXg3gDpMNgwwQgA2mDuAN9UBtfA2mDuAN6T9seQ2mDt8N3j5qdg2lDt4N0zxncw2kDt0NyTpjcA2kDtwNvzdeaw2iDtkNrjFTZw2gDtYNoytKZQ2eDtMNmSZAYg2dDtANkiA3YA2aDswNixgqXw2YDskNhhEeXg2WDsUNgwoRgA1TDgoO9TJ0fA1TDgoO6TFzeQ1SDgkO3jBxdg1SDggO0y9tcw1RDgcOyS1pcA1RDgYOvytkaw1PDgIOriZZZw1ODv8NoyJPZQ1NDvwNmR1FYg1LDvkNkhk7YA1KDvUNixMtXw1IDvENhg4gXg1GDu0NgwgSgA37DSoO9SN6fA37DSkO6SN4eQ36DSgO3iJ2dg36DScO0yFycw36DSYOySBucA35DSUOvx5paw34DSEOrhtdZw33DR4OoxhTZQ32DRsOmRVIYg32DRgOkhI9YA30DRMOiw0vXw3zDQ8OhgohXg3yDQsOgwUTgA2gDT4O9RR9fA2gDT0O6RN7eQ2fDT0O3hN5dg2fDTwO0xN1cw2fDToOyRJxcA2fDTkOvxFsaw2eDTUOrg9fZw2eDTIOow1VZQ2dDS8OmQxKYg2dDSsOkgo/YA2cDScOiwgwXw2bDSMOhgUiXg2bDR4OgwMUgA1DDUcO9QR+fA1DDUYO6QR9eQ1DDUUO3gR6dg1DDUQO0wR3cw1DDUMOyQRycA1CDUIOvwRtaw1CDT4OrgNhZw1CDTsOowNWZQ1CDTcOmQJLYg1CDTQOkgJAYA1CDS8OiwIxXw1CDSsOhgEiXg1CDScOgwEUgA3lDEQO9fR+fA3lDEQO6fV8eQ3lDEMO3vV6dg3lDEIO0/V2cw3mDEAOyfZycA3mDD8Ov/Ztaw3mDDsOrvdgZw3mDDgOo/hWZQ3nDDUOmflKYg3nDDEOkvo/YA3nDC0Oi/wwXw3oDCkOhv0iXg3oDCQOg/4UgA2JDDYO9eV8fA2JDDUO6eV6eQ2JDDUO3uZ4dg2JDDQO0+d0cw2KDDIOyehwcA2KDDEOv+lraw2LDC0OruteZw2MDCoOo+5UZQ2MDCcOmfBJYg2NDCMOkvI+YA2ODB8Oi/YvXw2PDBsOhvkiXg2QDBcOg/wTgA0vDBwO9dZ3fA0vDBwO6dZ2eQ0wDBsO3tdzdg0wDBoO09hwcw0wDBkOydpscA0xDBcOv9xnaw0yDBQOruBbZw0zDBEOo+NRZQ00DA4OmedGYg01DAoOkus8YA03DAYOi/AuXw04DAIOhvUhXg06DP4Ng/kTgA3ZC/gN9chxfA3ZC/cN6chweQ3aC/cN3sludg3aC/YN08tqcw3bC/UNyc1mcA3bC/MNv89iaw3dC/ANrtVWZw3eC+0No9pNZQ3gC+oNmd9DYg3hC+cNkuQ5YA3kC+MNi+orXw3lC98NhvEfXg3nC9sNg/cSgA2IC8kN9bppfA2JC8kN6btoeQ2JC8gN3rxmdg2KC8cN075jcw2KC8YNycFfcA2LC8UNv8Rbaw2NC8INrstQZw2PC78No9BIZQ2RC7wNmdc+Yg2TC7kNkt01YA2VC7YNi+UoXw2YC7INhu0dXg2aC64Ng/URgA0+C5EN9a5gfA0+C5AN6a9feQ0/C5AN3rBddg0/C48N07Jacw1AC44NybVXcA1BC40Nv7lTaw1EC4oNrsFJZw1GC4cNo8hBZQ1IC4UNmc85Yg1KC4INktYwYA1NC38Ni+AlXw1QC3wNhuoaXg1TC3gNg/MPgA37Ck8N9aJVfA37Ck8N6aNUeQ38Ck8N3qVSdg39Ck4N06hQcw3+Ck0NyatNcA3/CkwNv69Jaw0CC0kNrrhBZw0EC0cNo8A6ZQ0GC0UNmckyYg0JC0MNktErYA0MC0ANi9whXw0PCz0NhuYXXg0TCzoNg/ENgA3BCgcN9ZlJfA3BCgYN6ZpIeQ3CCgYN3pxGdg3CCgUN059Ecw3DCgQNyaJCcA3FCgQNv6c/aw3ICgENrrE4Zw3KCgANo7kyZQ3NCv4MmcMrYg3QCvwMkswlYA3UCvkMi9gcXw3XCvcMhuQUXg3bCvQMg/ALgA2QCrcM9ZA7fA2QCrcM6ZI7eQ2RCrYM3pQ5dg2SCrYM05c4cw2TCrUMyZs2cA2UCrUMv6Azaw2YCrMMrqstZw2aCrEMo7QpZQ2dCrAMmb4jYg2gCq4MksgeYA2kCqwMi9UXXw2oCqoMhuIQXg2sCqgMg+4JgA1pCmIM9YotfA1pCmIM6YsteQ1qCmEM3o4sdg1rCmEM05Eqcw1sCmEMyZUpcA1uCmAMv5onaw1xCl8MrqYiZw10Cl4Mo68fZQ13ClwMmbobYg17ClsMksUXYA1/CloMi9MRXw2DClgMhuAMXg2HClcMg+0HgA1NCgkM9YUefA1OCgkM6YceeQ1OCggM3okddg1PCggM040ccw1RCggMyZEbcA1SCggMv5Yaaw1WCgcMrqIXZw1ZCgYMo6wVZQ1cCgUMmbgSYg1fCgQMksIPYA1kCgMMi9EMXw1oCgIMht8IXg1sCgEMg+0FgA08Cq0L9YIPfA09Cq0L6YQPeQ0+Cq0L3oYOdg0/Cq0L04oOcw1ACqwLyY4NcA1BCqwLv5QNaw1FCqwLrqALZw1ICqsLo6oKZQ1MCqsLmbYJYg1PCqsLksEHYA1UCqoLi9AGXw1YCqoLht4EXg1cCqkLg+wCgA03ClAL9YL/fA04ClAL6YP/eQ04ClAL3ob/dg05ClAL04n/cw07ClALyY7/cA08ClALv5P/aw1AClALrp//Zw1DClALo6r/ZQ1HClALmbUAYg1KClALksAAYA1OClALi88AXw1TClALht4AXg1XClALg+wAgA0+CvIK9YPwfA0+CvMK6YTweQ0/CvMK3ofwdg1ACvMK04rxcw1BCvMKyY7xcA1DCvMKv5Tyaw1GCvQKrqDzZw1JCvQKo6v1ZQ1NCvQKmbb2Yg1QCvUKksH4YA1VCvUKi9D6Xw1ZCvYKht78Xg1dCvcKg+z9gA1PCpcK9YbgfA1QCpcK6YfheQ1RCpcK3orhdg1SCpcK043icw1TCpgKyZHjcA1UCpgKv5blaw1YCpkKrqPoZw1bCpoKo63qZQ1eCpsKmbjtYg1iCpsKksLwYA1mCp0Ki9H0Xw1qCp4Kht/3Xg1uCp8Kg+37gA1sCj4K9YrRfA1tCj4K6YzSeQ1tCj4K3o7Tdg1uCj8K05HUcw1wCj8KyZbWcA1xCkAKv5rYaw11CkEKrqbcZw14CkIKo7DgZQ17CkQKmbvkYg1+CkUKksXpYA2CCkcKi9PuXw2GCkgKhuDzXg2KCkoKg+75gA2UCukJ9ZHDfA2UCuoJ6ZLEeQ2VCuoJ3pXFdg2WCusJ05jHcw2XCusJyZzJcA2ZCuwJv6DLaw2cCu4JrqvSZw2fCu8Jo7TXZQ2iCvEJmb/cYg2lCvIJksjhYA2pCvUJi9XpXw2sCvcJhuLvXg2wCvkJg+/2gA3GCpoJ9Zm2fA3GCpsJ6Zu3eQ3HCpsJ3p24dg3ICpwJ06C6cw3JCp0JyaO9cA3KCp4Jv6fAaw3NCqAJrrLHZw3QCqIJo7rOZQ3TCqQJmcPUYg3VCqUJkszbYA3ZCqgJi9nkXw3cCqsJhuTsXg3gCq0Jg/D0gA0BC1IJ9aOqfA0CC1MJ6aWreQ0CC1MJ3qatdg0DC1QJ06mvcw0EC1UJyayycA0FC1YJv7C2aw0IC1gJrrm+Zw0KC1oJo8HFZQ0NC10JmcnNYg0PC18JktHVYA0SC2IJi9zfXw0VC2UJhufpXg0ZC2gJg/HygA1FCxIJ9a+ffA1FCxIJ6bCgeQ1GCxMJ3rGidg1GCxQJ07Slcw1HCxUJybaocA1ICxYJv7qsaw1LCxkJrsK2Zw1NCxsJo8m+ZQ1PCx4JmdDHYg1RCyAJktfPYA1UCyQJi+HbXw1XCycJhurmXg1ZCyoJg/PxgA2QC9oI9buWfA2QC9sI6byXeQ2RC9sI3r6Zdg2RC9wI07+ccw2SC90IycKgcA2TC98Iv8Wkaw2VC+IIrsyvZw2XC+UIo9G4ZQ2YC+cImdfBYg2aC+oIkt3LYA2dC+4Ii+bXXw2fC/IIhu3jXg2hC/UIg/XvgA3hC60I9cmOfA3iC60I6cqQeQ3iC64I3suSdg3iC68I08yVcw3jC7AIyc6ZcA3kC7EIv9Ceaw3lC7UIrtapZw3nC7gIo9qyZQ3oC7sImeC9Yg3qC74IkuTHYA3sC8IIi+vUXw3tC8UIhvHhXg3vC8kIg/fugA04DIkI9deIfA04DIoI6diKeQ04DIoI3tmMdg05DIsI09qPcw05DI0IyduUcA06DI4Iv92Zaw07DJIIruGlZw08DJUIo+SuZQ09DJgImei5Yg0+DJsIkuzEYA0/DJ8Ii/DSXw1BDKMIhvXfXg1CDKgIg/rtXQ1DDKsIgf76gA2SDHEI9eeEfA2SDHEI6eeGeQ2SDHII3ueIdg2SDHMI0+iMcw2TDHQIyemQcA2TDHYIv+qVaw2UDHoIru2hZw2UDH0Io++sZQ2VDIAImfG3Yg2WDIMIkvPCYA2XDIgIi/bQXw2YDIwIhvneXg2YDJAIg/ztXQ2ZDJQIgf/5gA3vDGQI9faCfA3vDGQI6faDeQ3vDGUI3vaGdg3vDGYI0/eJcw3vDGcIyfeOcA3vDGkIv/eTaw3vDG0IrvigZw3vDHAIo/mqZQ3wDHMImfq2Yg3wDHcIkvvAYA3wDHsIi/zQXw3xDH8Ihv3eXg3xDIQIg/7sXQ3xDIcIgf/5gA1MDWII9QaCfA1MDWMI6QaDeQ1MDWMI3gWGdg1MDWQI0wWJcw1MDWYIyQWOcA1MDWcIvwWTaw1LDWsIrgSgZw1LDW4IowSqZQ1LDXIImQO1Yg1LDXUIkgPAYA1LDXkIiwLPXw1LDX4IhgLeXg1KDYIIgwHsXQ1KDYYIgQD5gA2pDWwI9RWDfA2pDW0I6RWFeQ2pDW0I3hWHdg2oDW4I0xSLcw2oDXAIyROPcA2oDXEIvxKUaw2nDXUIrhChZw2nDXgIow6rZQ2mDXsImQ22Yg2mDX8IkgvBYA2lDYMIiwjQXw2kDYcIhgbeXg2jDYwIgwPsXQ2jDY8IgQH5gA0EDoII9SSHfA0EDoII6SSIeQ0DDoMI3iOLdg0DDoQI0yKOcw0DDoUIySGScA0CDoYIvyCXaw0BDooIrhykZw0ADo0IoxmtZQ3/DZAImRa5Yg3+DZMIkhLDYA39DZgIiw7RXw38DZwIhgrfXg36DaAIgwbtXQ35DaQIgQL5gA1bDqII9TOMfA1bDqII6TOOeQ1bDqMI3jGQdg1aDqQI0zCTcw1aDqUIyS6XcA1ZDqcIvyycaw1YDqoIrieoZw1WDq0IoyOxZQ1VDrAImR68Yg1UDrMIkhrGYA1SDrcIixTUXw1QDrsIhg7gXg1ODr8IgwjuXQ1NDsMIgQP6gA2uDs0I9UGUfA2uDs0I6UCVeQ2uDs4I3j+Xdg2tDs8I0z2acw2sDtAIyTuecA2sDtEIvziiaw2qDtUIrjKtZw2oDtcIoyy2ZQ2mDtoImSbAYg2lDt0IkiHJYA2iDuEIixnWXw2gDuUIhhLiXg2eDugIgwrvXQ2cDuwIgQT6gA37DgIJ9U6cfA37DgIJ6U2eeQ36DgMJ3kugdg36DgQJ00micw35DgUJyUemcA34DgYJv0Oqaw32DgkJrjy0Zw30DgsJozW8ZQ3yDg4JmS7FYg3wDhEJkifOYA3tDhQJix7aXw3qDhcJhhXlXg3oDhsJgwzwXQ3lDh4JgQT7gA1BD0AJ9VqnfA1BD0AJ6VmoeQ1AD0EJ3leqdg0/D0EJ01Sscw0+D0IJyVGvcA09D0MJv02zaw07D0YJrkS8Zw04D0gJoz3DZQ02D0sJmTXLYg00D00Jki3TYA0xD1AJiyLeXw0uD1MJhhjoXg0qD1YJgw7yXQ0oD1kJgQX7gA1/D4YJ9WSzfA1+D4YJ6WOzeQ1+D4cJ3mG1dg19D4cJ0163cw18D4gJyVq6cA17D4kJv1a9aw14D4sJrkzFZw11D40Jo0TLZQ1yD48JmTvSYg1wD5EJkjLZYA1sD5QJiybiXw1pD5cJhhvrXg1lD5kJgxD0XQ1iD5wJgQX8gA2zD9MJ9W2/fA2zD9MJ6WvAeQ2yD9QJ3mnCdg2xD9QJ02bDcw2wD9UJyWLGcA2vD9YJv17Iaw2rD9gJrlPPZw2pD9kJo0rUZQ2mD9sJmUDaYg2jD90JkjffYA2fD98JiyrnXw2bD+EJhh7uXg2YD+MJgxH2XQ2UD+UJgQb9gA3eDyYK9XTNfA3dDyYK6XLOeQ3cDyYK3nDPdg3bDycK023Qcw3aDycKyWnScA3ZDygKv2TUaw3VDykKrljZZw3TDysKo0/dZQ3PDywKmUTiYg3MDy0KkjrmYA3IDy8Kiy3tXw3EDzEKhiDyXg3ADzMKgxL4XQ29DzQKgQb9gA3+D30K9XncfA39D30K6XjceQ38D34K3nXddg37D34K03Lecw36D34KyW7fcA35D38Kv2nhaw31D4AKrl3kZw3yD4EKo1PnZQ3vD4IKmUjrYg3sD4MKkj3uYA3nD4QKiy/yXw3jD4UKhiH2Xg3fD4YKgxP6XQ3bD4cKgQf+gA0TENgK9X3rfA0SENgK6XvreQ0RENgK3nnsdg0QENgK03Xscw0PENgKyXHtcA0NENkKv2zuaw0KENkKrl/wZw0HENoKo1XyZQ0DENoKmUr0Yg0AENsKkj/1YA38D9wKizD4Xw33D9wKhiL6Xg3zD90KgxT9XQ3vD94KgQf/RRF5DyoNAGNPRRE7D28NAFlbRRH1DqwNAE1lRRGoDt8NAEBuRRFWDgkOADJ1RRH+DSkOACR6RRGkDT0OABV9RRFIDUcOAAV/RRHrDEUOAPV/RRGPDDcOAOZ8RRE2DB8OANd4RRHgC/wNAMlyRRGQC84NALtrRRFFC5cNAK5hRRECC1cNAKNXRRHHChANAJlLRRGVCsEMAJE9RRFtCm4MAIovRRFQChYMAIUhRRE+CrsLAIIRRRE3Cl4LAIECRRE8CgILAILyRRFLCqcKAITjRRFmCk4KAInURRGMCvkJAI/GRRG7CqoJAJe4RRH0CmAJAKGsRRE2Cx8JAKyhRRF/C+YIALiXRRHOC7YIAMWPRREjDJEIANSJRRF8DHYIAOOERRHXDGYIAPKCRREzDWEIAAKBRRGQDWgIABGCRRHrDXoIACCFRRFDDpcIAC+KRRGWDr8IAD2RRRHlDvEIAEqZRREsDywJAFejRRFsD28JAGGuRRGjD7kJAGu7RRHRDwoKAHLIRRH0D2AKAHjXRRENELkKAHzm4A55DyoNAGNPyg55DyoNAGNPCw8cEDYLAH/7Fw8XEPgKAH7wJQ8NELoKAHzmNA/+D30KAHrcNQ/9D3kKAHrbNw/7D3UKAHnaOg/6D3IKAHnaPA/5D24KAHnZPw/4D2sKAHnZQw/3D2kKAHnYRw/2D2YKAHnYSw/2D2QKAHjYTw/1D2MKAHjXUw/1D2IKAHjXVw/1D2EKAHjXWw/1D2EKAHjXXg/1D2EKAHjXYQ/1D2IKAHjXyxAIEKMKAHviURACEI0KAHre2Q/8D3cKAHnb0g56DyoNAP9/axG1DioNfwAAaxF8DlUNfwAAaxE+DnkNfwAAaxH8DZUNfwAAaxG4DaoNfwAAaxFxDbYNfwAAaxEqDboNfwAAaxFIDyoNfwAAaxEJD2oNfwAAaxHDDqENfwAAaxF3Ds8NfwAAaxElDvQNfwAAaxHQDQ4OfwAAaxF4DR0OfwAAaxEeDSEOfwAAaxHFDBoOfwAAaxFuDAgOfwAAaxEZDOsNfwAAaxHJC8QNfwAAaxF+C5QNfwAAaxE6C1oNfwAAaxH9ChgNfwAAaxHKCtAMfwAAaxGfCoEMfwAAaxF/Ci4MfwAAaxFpCtcLfwAAaxFeCn4LfwAAaxFfCiULfwAAaxFqCswKfwAAaxGACnYKfwAAaxGhCiMKfwAAaxHMCtUJfwAAaxEBC4wJfwAAaxE+C0sJfwAAaxGCCxIJfwAAaxHNC+IIfwAAaxEeDLsIfwAAaxFzDJ8IfwAAaxHKDI4IfwAAaxEkDYcIfwAAaxF9DYwIfwAAaxHVDZwIfwAAaxEqDrcIfwAAaxF7DtwIfwAAaxHHDgoJfwAAaxEND0IJfwAAaxFLD4IJfwAAaxGBD8oJfwAAaxGtDxcKfwAAaxHQD2oKfwAAaxHnD8AKfwAAaxF+D8AKfwAAaxHeDLYNfwAAaxGTDKcNfwAAaxFLDJANfwAAaxEGDHANfwAAaxHFC0gNfwAAaxGKCxgNfwAAaxFVC+EMfwAAaxEoC6QMfwAAaxECC2EMfwAAaxHlChsMfwAAaxHRCtILfwAAaxHGCoYLfwAAaxHFCjoLfwAAaxHNCu4KfwAAaxHeCqQKfwAAaxH4Cl0KfwAAaxEbCxkKfwAAaxFGC9oJfwAAaxF5C6EJfwAAaxGyC28JfwAAaxHxC0QJfwAAaxE1DCEJfwAAaxF8DAcJfwAAaxHGDPYIfwAAaxESDe8IfwAAaxFeDfEIfwAAaxGqDfwIfwAAaxHzDRAJfwAAaxE5Di0JfwAAaxF7DlMJfwAAaxG4DoEJfwAAaxHvDrYJfwAAaxEfD/EJfwAAaxFHDzIKfwAAaxFnD3cKfwAASRF5DyoNDGNPTRF4DyoNGWFOUBF3DyoNJV9MVBF1DyoNMFxJVxFzDyoNO1hGWhFxDyoNRlNDXRFuDyoNUE0+YBFrDyoNWUY5YhFoDyoNYT80ZRFkDyoNaDguZhFgDyoNbzAoaBFcDyoNdCchaRFYDyoNeB8aahFTDyoNfBYTaxFPDyoNfg0LaxFLDyoNfwcGShENELoKD3vmThEMELsKHnnnUhELELsKLHXoVxEJELwKOm/pWhEHEL0KR2frXhEEEL0KUl/sYREBEL4KXVTvZBH+D78KZ0nxZhH6D78Kbz3zaBH2D78KdTD2ahHyD8AKeiL5axHuD8AKfRP8axHqD8AKfwr+SRFtDzgNDGFRTRFtDzgNGWBQUBFsDzcNJV1OVBFrDzcNMFpLVxFqDzYNO1ZIWhFoDzQNRlFEXRFnDzMNUEw/YBFlDzINWUY6YhFjDzANYT81ZRFhDy4NaDcuZhFeDywNbzAoSRE7D28NDFlaTRE7D24NGVdZUBE6D24NJVVXVBE5D20NMFJUVxE4D2wNO09QWhE3D2oNRkpMXRE1D2kNUEVHYBEzD2cNWUBBYhEyD2UNYTk6SREiD4YNDFReZREwD2MNaDM0ZhEtD2ENbywsTREiD4UNGVNdaBErD18NdCQlUBEhD4UNJVFaaREpD1wNeBwdVBEhD4QNME9XahEnD1oNfBQVVxEgD4MNO0tUaxEkD1cNfgwMWhEeD4ENRkdPXREdD4ANUEJKYBEbD34NWT1EYhEZD3wNYTc9ZREYD3oNaDA2ZhEWD3gNbyouaBETD3UNdCImaRERD3MNeBseahEPD3ANfBMWaxEND24NfgwNSRH1DqwNDE1kTRH1DqsNGUxjUBH0DqoNJUphVBHzDqkNMEddVxHyDqgNO0RZWhHxDqcNRkBUXRHwDqUNUDxOYBHvDqMNWTdIYhHtDqENYTJBZRHrDp8NaCw5SRHZDsANDEhoZhHpDpwNbyYxTRHYDsANGUdmaBHnDpoNdB8pUBHYDr8NJUVkaRHlDpcNeBkgVBHXDr4NMENgahHjDpQNfBIXVxHWDr0NO0BcaxHhDpINfgoOWhHVDrsNRj1XXRHUDrkNUDhRYBHTDrcNWTRLYhHRDrUNYS9DZRHPDrMNaCk7ZhHODrANbyMzaBHMDq4NdB0qaRHKDqsNeBchahHIDqgNfBAYaxHGDqUNfgoOSRGoDt8NDEBtTRGoDt8NGT9rUBGnDt4NJT5pVBGnDt0NMDtlVxGmDtwNOzlhWhGlDtoNRjZbXRGkDtgNUDJVYBGjDtYNWS5OYhGhDtQNYSlHZRGgDtENaCU+SRGIDvENDDtwZhGeDs8Nbx82TRGIDvANGTpuaBGdDswNdBosUBGIDvANJThsaRGbDskNeBQjVBGHDu8NMDdoahGZDsYNfA8ZVxGGDu0NOzRjaxGYDsMNfgkPWhGFDuwNRjFeXRGEDuoNUC5YYBGDDucNWSpQYhGCDuUNYSZJZRGBDuMNaCJAZhF/DuANbx03aBF+Dt0NdBguaRF8DtoNeBMkahF7DtcNfA0aaxF5DtQNfggPSRFVDgkODDJ0TRFVDgkOGTFyUBFVDggOJTBwVBFUDgcOMC9sVxFUDgUOOy1nWhFTDgQORiphXRFSDgIOUCdbYBFRDv8NWSRTYhFQDv0NYSBLZRFPDvoNaB1CZhFODvcNbxk5SREyDhcODCx2aBFNDvUNdBQvTREyDhcOGSx1aRFLDvINeBAlUBEyDhYOJStyahFKDu4NfAsbVBExDhUOMCluaxFJDusNfgcQVxExDhMOOydpWhEwDhIORiVjXREvDhAOUCNdYBEvDg0OWSBVYhEuDgsOYR1NZREtDggOaBlEZhEsDgUObxY6aBErDgIOdBIwaREpDv8NeA4mahEoDvwNfAobaxEnDvkNfgYQSRH+DSkODCR5TRH+DSgOGSN4UBH+DScOJSJ1VBH+DSYOMCFxVxH9DSUOOyBsWhH9DSMORh5mXRH8DSEOUBxfYBH7DR4OWRpXYhH7DRwOYRdPZRH6DRkOaBRFZhH5DRYObxE8SRHYDTMODB17aBH4DRMOdA4xTRHYDTIOGR15aRH3DRAOeAsnUBHYDTEOJRx2ahH2DQ0OfAgcVBHYDTAOMBtyaxH1DQkOfgURVxHXDS8OOxptWhHXDS0ORhlnXRHXDSsOUBdgYBHWDSgOWRVYYhHVDSYOYRNQZRHVDSMOaBFGZhHUDSAObw48aBHTDR0OdAwyaRHSDRoOeAknahHSDRYOfAccaxHRDRMOfgQRSRGkDT0ODBR9TRGkDT0OGRR7UBGkDTwOJRR4VBGkDTsOMBN0VxGjDTkOOxJvWhGjDTcORhFpXRGjDTUOUBBiYBGiDTMOWQ9aYhGiDTAOYQ1RZRGhDS0OaAxHZhGhDSoObwo9SRF8DUMODA5+aBGgDScOdAgzTRF8DUIOGQ18aRGgDSQOeAcoUBF8DUEOJQ15ahGfDSAOfAUdVBF7DUAOMA11axGfDR0OfgMRVxF7DT4OOwxwWhF7DT0ORgtpXRF7DToOUAtiYBF7DTgOWQpaYhF6DTUOYQlRZRF6DTMOaAhIZhF6DTAObwc+aBF5DSwOdAYzaRF5DSkOeAQoahF5DSYOfAMdaxF4DSIOfgIRSRFIDUcODAV+TRFIDUYOGQV8UBFIDUUOJQV6VBFIDUQOMAV1VxFIDUIOOwRwWhFIDUAORgRqXRFHDT4OUARjYBFHDTwOWQRbYhFHDTkOYQNSZRFHDTYOaANIZhFHDTMObwI+aBFHDTAOdAIzSREeDUcODP5+aRFHDS0OeAIoTREeDUYOGf59ahFHDSkOfAEdUBEeDUYOJf56axFHDSYOfgERVBEeDUQOMP51VxEeDUMOO/5wWhEeDUEORv5qXREeDT8OUP5jYBEeDTwOWf9bYhEeDToOYf9SZREeDTcOaP9IZhEeDTQOb/8+aBEeDTEOdP8zaREeDS0OeP8oahEeDSoOfAAdSRHrDEQODPV+axEeDSYOfgARTRHrDEQOGfZ8UBHrDEMOJfZ5VBHrDEIOMPZ1VxHsDEAOO/dwWhHsDD4ORvdqXRHsDDwOUPhjYBHsDDoOWfhaYhHsDDcOYflSZRHtDDQOaPpIZhHtDDEOb/s+aBHtDC4OdPwzSRHADEAODO59aRHtDCsOeP0oTRHADD8OGe97ahHuDCcOfP4dUBHADD4OJe94axHuDCQOfv8RVBHADD0OMPB0VxHBDDsOO/BvWhHBDDoORvFpXRHBDDcOUPJiYBHCDDUOWfNaYhHCDDIOYfVRZRHCDDAOaPZIZhHDDC0Ob/c+aBHDDCkOdPkzaRHEDCYOePooahHEDCMOfPwdSRGPDDcODOZ8axHFDB8Ofv4RTRGQDDcOGeZ6UBGQDDYOJed3VBGQDDUOMOhzVxGQDDMOO+luWhGRDDEORupoXRGRDC8OUOxhYBGSDC0OWe1ZYhGSDCoOYe9QZRGTDCcOaPFHZhGTDCQOb/M9aBGUDCEOdPUySRFkDC0ODN96aRGVDB4OePgnahGVDBsOfPocTRFkDCwOGd94axGWDBcOfvwRUBFkDCsOJeB1VBFlDCoOMOFxVxFlDCkOO+NsWhFmDCcORuRmXRFmDCUOUOZfYBFnDCIOWehYYhFnDCAOYetPZRFoDB0OaO1GZhFpDBoOb/A8aBFqDBcOdPMyaRFrDBQOePUnSRE2DB8ODNd4ahFsDBEOfPgcTRE2DB4OGdh2axFtDA0OfvsRUBE3DB0OJdlzVBE3DBwOMNpvVxE3DBsOO9xqWhE4DBkORt5kXRE5DBcOUOBeYBE6DBUOWeNWYhE6DBIOYeZOZRE7DA8OaOlEZhE8DAwOb+w7aBE9DAkOdO8xaRE+DAYOePMmSRELDA4ODNB1ahFADAMOfPcbTRELDA4OGdFzaxFBDAAOfvoQUBELDA0OJdJwVBEMDAwOMNNtVxENDAoOO9VoWhENDAkORthiXREODAcOUNpbYBEPDAUOWd1UYhEQDAIOYeFMZRERDP8NaORDZhESDP0Nb+g5aBETDPoNdOwwaREVDPcNePElSRHgC/sNDMlyahEWDPMNfPUbTRHhC/sNGcpwaxEXDPANfvkQUBHhC/oNJcttVBHiC/kNMM1qVxHiC/gNO89lWhHjC/YNRtJfXRHkC/QNUNVZYBHlC/INWdhSYhHmC+8NYdxKZRHoC+0NaOBBZhHpC+oNb+U4aBHqC+cNdOouaRHsC+QNeO4kSRG2C+UNDMJuahHtC+ENfPMaTRG3C+UNGcNsaxHvC94NfvgQUBG3C+QNJcRqVBG4C+MNMMZmVxG4C+INO8liWhG5C+ANRsxcXRG6C94NUM9WYBG8C9wNWdNPYhG9C9oNYdhHZRG+C9cNaNw/ZhHAC9UNb+E2aBHBC9INdOctaRHDC88NeOwjSRGQC84NDLtqahHFC8wNfPIZTRGQC80NGbxpaxHGC8kNfvgPUBGRC80NJb5mVBGRC8wNMMBjVxGSC8oNO8NeWhGTC8kNRsZZXRGUC8cNUMpTYBGWC8UNWc9MYhGXC8MNYdNFZRGZC8ANaNk9ZhGaC74Nb940aBGcC7sNdOQraRGeC7gNeOoiahGgC7UNfPAYSRFoC7INDLVlaxGhC7INfvcOTRFoC7INGbZkUBFoC7ENJbdiVBFpC7ANMLpeVxFqC68NO71aWhFrC60NRsFVXRFsC6sNUMVPYBFuC6kNWcpJYhFwC6cNYc9CZRFxC6UNaNU6ZhFzC6MNb9syaBF1C6ANdOEpSRFFC5cNDK9haRF3C50NeOggTRFGC5YNGbBfahF5C5sNfO8XUBFGC5YNJbJdaxF7C5gNfvYOVBFHC5UNMLVaVxFIC5QNO7hWWhFJC5INRrxRXRFKC5ANUMFMYBFMC48NWcZGYhFOC40NYcs/ZRFQC4oNaNI3ZhFSC4gNb9gwaBFUC4YNdN8naRFWC4MNeOYfahFYC4ANfO0WSREgC3UNDKlbaxFaC34NfvUNTREgC3UNGapaUBEhC3QNJaxYVBEiC3MNMK9VVxEjC3INO7JRWhEkC3ENRrdNXRElC28NULxHYBEnC24NWcFCYhEpC2wNYcc7ZRErC2oNaM40ZhEtC2cNb9UtaBEvC2UNdNwlSRECC1cNDKRWaREyC2MNeOQdTRECC1cNGaVVahE0C2ANfOwVUBEDC1YNJadTaxE2C14NfvQMVBEEC1UNMKpQVxEFC1QNO65NWhEGC1MNRrJIXREIC1ENULhDYBEKC1ANWb4+YhEMC04NYcQ4ZREOC0wNaMsxZhEQC0oNb9MqaBESC0gNdNojaREVC0UNeOMcahEXC0MNfOsUSRHgCjANDJ5QaxEaC0ENfvMMTRHgCjANGZ9PUBHhCi8NJaJNVBHiCi4NMKVKVxHjCi0NO6lHWhHlCiwNRq5DXRHmCisNULM+YBHoCikNWbo5YhHqCigNYcA0ZRHtCiYNaMguZhHvCiQNb9AnSRHHChANDJpKaBHxCiINdNggaRH0CiANeOEZTRHHCg8NGZtJahH3Ch4NfOoSUBHICg8NJZ5HaxH5ChwNfvMLVBHJCg4NMKFFVxHKCg0NO6VCWhHMCgwNRqo+XRHOCgsNULA6YBHQCgkNWbc1YhHSCggNYb4wZRHUCgYNaMUqZhHXCgQNb84kaBHZCgINdNYeaRHcCgANeN8YahHfCv4MfOkRaxHhCvwMfvIKSRGpCuQMDJVDTRGqCuMMGZZCUBGrCuMMJZlAVBGsCuIMMJw+VxGtCuEMO6E7WhGvCuAMRqY4XRGwCt8MUKw0YBGyCt4MWbMwYhG1Ct0MYborZRG3CtsMaMMmZhG6CtkMb8shSRGVCsEMDJE9aBG8CtgMdNQbTRGWCsEMGZM8aRG/CtYMeN4VUBGXCsEMJZY7ahHCCtQMfOcPVBGYCsAMMJk5axHFCtIMfvEJVxGZCr8MO542WhGbCr4MRqMzXRGdCr0MUKkwYBGfCrwMWbEsYhGhCrsMYbgoZRGjCroMaMEjZhGmCrgMb8oeaBGpCrcMdNMZaRGsCrUMeN0UahGvCrMMfOcOaxGyCrIMfvEISRF9CpEMDI01TRF9CpEMGY80UBF+CpAMJZIzVBF/CpAMMJUxVxGBCo8MO5ovWhGCCo4MRqAsXRGECo0MUKYpYBGGCowMWa4mYhGJCosMYbYiZRGLCooMaL4eZhGOCokMb8gaSRFuCm4MDIsvaBGRCocMdNEWTRFuCm0MGYwuaRGUCoYMeNsRUBFvCm0MJY8tahGXCoUMfOYMVBFwCm0MMJMsaxGaCoMMfvAHVxFyCmwMO5gqWhFzCmsMRp4oXRF1CmsMUKQlYBF3CmoMWawiYhF6CmkMYbQfZRF9CmgMaL0bZhF/CmYMb8YXaBGCCmUMdNATaRGFCmQMeNsPahGJCmMMfOULaxGMCmEMfvAGSRFbCjkMDIgmTRFbCjkMGYkmUBFcCjkMJYwlVBFdCjgMMJAkVxFfCjgMO5UiWhFhCjcMRpsgXRFjCjcMUKIeYBFlCjYMWaocYhFnCjUMYbIZZRFqCjQMaLsWSRFQChYMDIYgZhFtCjMMb8UTTRFRChYMGYggaBFwCjIMdM8QUBFSChUMJYofaRFzCjEMeNoMVBFTChUMMI4eahF3CjAMfOQJVxFUChUMO5MdaxF6Ci8MfvAFWhFWChQMRpkbXRFYChQMUKAZYBFbChMMWagXYhFdChIMYbEVZRFgChIMaLoTZhFjChEMb8QQaBFmChAMdM4NaRFpCg8MeNkKahFtCg4MfOQHaxFwCg0Mfu8ESRFECt4LDIQXTRFECt4LGYUXUBFFCt4LJYgWVBFGCt0LMIwVVxFICt0LO5IUWhFKCt0LRpgTXRFMCtwLUJ8SYBFOCtwLWacRYhFRCtwLYa8PZRFUCtsLaLkNSRE+CrsLDIMRZhFXCtoLb8MLTRE/CrsLGYURaBFaCtoLdM0JUBFACrsLJYgRaRFdCtkLeNgHVBFBCrsLMIwQahFhCtkLfOQFVxFCCroLO5EPaxFkCtgLfu8DWhFECroLRpcOXRFGCroLUJ4NYBFJCrkLWaYMYhFLCrkLYa8LZRFOCrkLaLgKZhFRCrgLb8IIaBFUCrgLdM0HaRFYCrcLeNgFahFbCrcLfOMEaxFfCrYLfu8CSRE4CoELDIIHTRE5CoELGYQHUBE6CoELJYcHVBE7CoALMIsHVxE9CoALO5AHWhE/CoALRpYGXRFBCoALUJ0GYBFDCoALWaUFYhFGCoALYa4FZRFJCoALaLgESRE3Cl4LDIICZhFMCn8Lb8IETRE4Cl4LGYMCaBFPCn8LdM0DUBE5Cl4LJYYCaRFSCn8LeNgCVBE6Cl4LMIsCahFWCn8LfOMCVxE7Cl4LO5ACaxFZCn8Lfu8BWhE9Cl4LRpYBXRE/Cl4LUJ0BYBFCCl4LWaUBYhFFCl4LYa4BZRFHCl4LaLgBZhFKCl4Lb8IBaBFOCl4LdM0BaRFRCl4LeNgBahFUCl4LfOMAaxFYCl4Lfu8ASRE5CiMLDIL4TRE5CiMLGYT4UBE6CiMLJYf4VBE7CiMLMIv4VxE9CiMLO5D5WhE/CiMLRpb5XRFBCiMLUJ35YBFDCiMLWaX6YhFGCiMLYa77SRE8CgILDILyZRFJCiQLaLj7TRE8CgILGYTyZhFMCiQLb8L8UBE9CgILJYfzaBFPCiQLdM39VBE+CgILMIvzaRFTCiQLeNj9VxFACgILO5D0ahFWCiQLfOP+WhFCCgMLRpf0axFZCiULfu//XRFECgMLUJ71YBFGCgMLWab2YhFJCgMLYa/3ZRFMCgQLaLj4ZhFPCgQLb8L5aBFSCgQLdM36aRFVCgULeNj8ahFZCgULfOP9axFcCgULfu/+SRFFCsUKDIToTRFFCsUKGYboUBFGCsYKJYnpVBFHCsYKMI3qVxFJCsYKO5LrWhFLCsYKRpjsXRFNCscKUJ/tYBFPCscKWafvYhFSCsgKYbDwSRFLCqcKDIXjZRFVCsgKaLnyTRFMCqcKGYfjZhFYCskKb8P0UBFNCqcKJYrkaBFbCsoKdM32VBFOCqcKMI7laRFeCsoKeNj4VxFQCqgKO5PmahFhCssKfOT7WhFRCqgKRpnoaxFlCssKfu/9XRFTCqkKUKDpYBFWCqkKWajrYhFYCqoKYbDtZRFbCqoKaLrvZhFeCqsKb8TyaBFhCqwKdM70aRFkCq0KeNn3ahFoCq0KfOT5axFrCq4Kfu/8SRFcCmoKDIjZTRFdCmoKGYrZUBFeCmsKJYzaVBFfCmsKMJDcVxFgCmwKO5XdWhFiCmwKRpvfXRFkCm0KUKLhYBFnCm4KWarkSRFmCk4KDInUYhFpCm4KYbLnZRFsCm8KaLvqTRFnCk4KGYvVZhFvCnAKb8XtUBFoCk4KJY7WaBFyCnEKdM/wVBFpCk8KMJLXaRF1CnIKeNrzVxFqCk8KO5fZahF4CnMKfOX3WhFsClAKRp3baxF7CnQKfvD7XRFuClEKUKPeYBFwClIKWavgYhFzClMKYbPkZRF1ClQKaLznZhF4ClUKb8bqaBF7ClYKdNDuaRF+ClcKeNryahGCClgKfOX2axGFClkKfvD6SRF/ChMKDI7KTRGAChMKGY/LUBGAChMKJZLMVBGBChQKMJbOVxGDChUKO5rQWhGFChUKRqDTXRGGChYKUKfWYBGJChcKWa7ZSRGMCvkJDJDGYhGLChkKYbbdTRGMCvkJGZHHZRGOChoKaL/hUBGNCvoJJZTIZhGQChsKb8jmVBGOCvoJMJjKaBGTChwKdNHqVxGPCvsJO5zMaRGWCh4KeNzvWhGRCvwJRqLPahGZCh8KfOb0XRGTCv0JUKjTaxGdCiEKfvD5YBGVCv4JWa/WYhGYCv8JYbfaZRGaCgEKaMDfZhGdCgIKb8njaBGgCgMKdNLoaRGjCgUKeNztahGmCgcKfObzaxGpCggKfvH4SRGsCsAJDJW8TRGtCsEJGZe9UBGuCsEJJZm/VBGvCsIJMJ3BVxGwCsMJO6HEWhGxCsQJRqbHXRGzCsUJUKzLYBG1CsYJWbPPSRG7CqoJDJi5YhG4CsgJYbvUTRG8CqoJGZm6ZRG6CskJaMPZUBG8CqoJJZy7ZhG9CssJb8vfVBG9CqsJMJ++aBG/CswJdNXkVxG/CqwJO6PBaRHCCs4JeN7qWhHACq0JRqnEahHFCtAJfOjxXRHCCq4JUK7IaxHICtIJfvH3YBHECrAJWbXNYhHGCrEJYbzSZRHJCrMJaMTXZhHLCrUJb83daBHOCrYJdNbjaRHRCrgJeN/pahHTCroJfOjwaxHWCrwJfvL2SRHjCnQJDJ6wTRHkCnUJGaCxUBHlCnUJJaKzVBHmCnYJMKW1VxHnCncJO6m5WhHoCngJRq69XRHqCnoJULTBSRH0CmEJDKGsYBHsCnsJWbrGTRH1CmEJGaOuYhHuCn0JYcHMUBH1CmIJJaWvZRHwCn8JaMjSVBH2CmIJMKiyZhHyCoEJb9DYVxH3CmMJO6y2aBH1CoMJdNjfWhH5CmUJRrG6aRH3CoUJeOHmahH6CocJfOruXRH6CmYJULa/axH9CokJfvP1YBH8CmgJWbzEYhH+CmkJYcPKZREAC2sJaMrQZhEDC20Jb9HXaBEFC28JdNneaREIC3IJeOLlahEKC3QJfOrtaxENC3YJfvP1SREkCzAJDKmkTREkCzAJGaqlUBElCzEJJayoVBElCzIJMK+rVxEnCzMJO7OuWhEoCzQJRrezXREpCzYJULy4SRE2Cx8JDKyhYBErCzcJWcK+TRE2Cx8JGa2jYhEtCzkJYcjEUBE3CyAJJa+lZREvCzsJaM7LVBE4CyEJMLKoZhExCz4Jb9XTVxE5CyIJO7asaBEzC0AJdN3bWhE6CyQJRrqxaRE1C0IJeOTjXRE7CyUJUL62ahE4C0UJfOzrYBE9CycJWcS8axE6C0cJfvTzYhE/CykJYcrDZRFACysJaNDKZhFCCy0Jb9fRaBFFCzAJdN7ZaRFHCzIJeOXiahFJCzUJfO3qaxFLCzcJfvXzSRFsC/MIDLWaTRFsC/QIGbabUBFtC/UIJbieVBFtC/YIMLuhVxFuC/cIO76lWhFwC/gIRsGqXRFxC/oIUMawSRF/C+YIDLiYYBFyC/wIWcq3TRF/C+YIGbmZYhF0C/4IYdC+UBGAC+cIJbucZRF1CwAJaNXGVBGAC+gIML2fZhF3CwMJb9vOVxGBC+kIO8CjaBF5CwUJdOLWWhGCC+sIRsSpaRF7CwgJeOjfXRGDC+0IUMivahF9CwsJfO/pYBGFC+8IWc21axF/Cw4JfvbyYhGGC/EIYdK8ZRGIC/MIaNfEZhGKC/YIb93NaBGLC/gIdOPWaRGNC/sIeOnfahGPC/4IfPDoaxGRCwEJfvbySRG7C8EIDMOSTRG7C8EIGcOTUBG8C8IIJcWWVBG8C8MIMMeZVxG9C8QIO8meWhG+C8YIRsyjSRHOC7YIDMaQXRG/C8gIUNCqTRHOC7cIGceRYBHAC8oIWdSxUBHPC7gIJciUYhHCC8wIYdi4VBHPC7kIMMqYZRHDC88IaN3BVxHQC7oIO8ycZhHEC9EIb+LKWhHRC7wIRs+iaBHGC9QIdOfTXRHSC74IUNKoaRHIC9cIeOzdYBHTC8AIWdavahHJC9oIfPLnYhHUC8IIYdq3axHLC90IfvjxZRHWC8UIaN/AZhHXC8cIb+PJaBHZC8oIdOjSaRHaC80IeO3cahHcC9AIfPPmaxHdC9MIfvjxSREQDJgIDNGLTREQDJkIGdGMUBEQDJkIJdOPVBERDJsIMNSTVxESDJwIO9aYWhESDJ4IRtieSREjDJEIDNSKXRETDKAIUNukTREjDJEIGdWLYBEUDKIIWd6sUBEjDJIIJdaOYhEVDKQIYeG0VBEkDJMIMNeSZREWDKcIaOW9VxEkDJUIO9mXZhEXDKoIb+nGWhElDJYIRtudaBEYDK0IdO3QXREmDJkIUN6jaREaDLAIePHbYBEnDJsIWeCrahEbDLMIfPXlYhEoDJ0IYeOzaxEcDLYIfvrwZREpDKAIaOe8ZhEqDKMIb+rGaBErDKYIdO7QaREsDKkIePLaahEtDKwIfPblaxEuDK8IfvrwSRFpDHsIDOCGTRFpDHsIGeCIUBFqDHwIJeGKVBFqDH0IMOKOVxFqDH8IO+OTWhFrDIAIRuWZSRF8DHYIDOOFXRFrDIIIUOegTRF8DHYIGeOHYBFsDIUIWemoUBF8DHcIJeSKYhFtDIcIYeuxVBF8DHgIMOWOZRFtDIoIaO66VxF9DHoIO+aTZhFuDI0Ib/DEWhF9DHwIRueZaBFvDJAIdPPOXRF9DH4IUOmgaRFwDJMIePbZYBF+DIAIWeuoahFxDJcIfPnkYhF/DIMIYe2waxFyDJoIfvzvZRF/DIYIaO+6ZhGADIkIb/LEaBGBDIwIdPTOaRGCDI8IePfZahGCDJIIfPnkaxGDDJYIfvzvSRHFDGgIDO+DTRHFDGkIGe+FUBHGDGoIJfCHVBHGDGsIMPCMVxHGDGwIO/GRSRHXDGYIDPKCWhHGDG4IRvKXTRHXDGcIGfKEXRHHDHAIUPOeUBHXDGcIJfOHYBHHDHMIWfSmVBHXDGkIMPOLYhHHDHUIYfWvVxHXDGoIO/SQZRHIDHgIaPa4WhHYDGwIRvSXZhHIDHsIb/jCXRHYDG4IUPWeaBHIDH4IdPnNYBHYDHEIWfamaRHJDIIIePvYYhHYDHMIYfevahHJDIUIfPzjZRHZDHYIaPi4axHKDIkIfv7vZhHZDHkIb/nCaBHZDHwIdPrNaRHaDIAIePzYahHaDIMIfP3jaxHaDIcIfv7vSREjDWEIDP+CTREjDWIIGf+DUBEjDWMIJf+GVBEjDWQIMP+LVxEjDWYIO/+QWhEjDWgIRv+WXREjDWoIUP+dYBEjDWwIWf+lYhEjDW8IYf+uZREjDXIIaP+4ZhEjDXUIb//CaBEjDXgIdADNaREjDXsIeADYahEjDX8IfADjaxEjDYIIfgDvVBGBDWkIMA6LVxGBDWsIOw2QWhGADW0IRgyXXRGADW8IUAueYBGADXEIWQqmYhGADXQIYQmvZRF/DXcIaAi4ZhF/DXoIbwfCaBF/DX0IdAbNaRF+DYAIeAXYahF+DYMIfAPjaxF9DYcIfgLvUBHdDXkIJR2KVBHdDXoIMByOVxHdDXsIOxuTWhHcDX0IRhmZXRHcDX8IUBigYBHbDYEIWRaoYhHaDYQIYROwZRHaDYcIaBG6ZhHZDYoIbw/EaBHYDY0IdAzOaRHYDZAIeArZahHXDZMIfAfkaxHWDZcIfgTvUBE3DpUIJSuOVBE2DpYIMCqSVxE2DpcIOyiXWhE1DpkIRiadXRE0DpsIUCOkYBE0Dp0IWSCrYhEzDqAIYR2zZREyDqIIaBq8ZhExDqUIbxbGaBEvDqgIdBLQaREuDqsIeA7aahEtDq4IfArlaxEsDrIIfgbwUBGMDrsIJTmVVBGMDrwIMDeYVxGLDr4IOzWdWhGKDsAIRjKiXRGJDsEIUC6pYBGIDsQIWSuwYhGHDsYIYSe4ZRGFDsgIaCLAZhGEDssIbx3JaBGCDs4IdBjTaRGBDtEIeBPcahF/DtQIfA7maxF+DtcIfgjxUBHcDu0IJUadVBHcDu4IMESgVxHbDu8IO0GkWhHaDvAIRj2pXRHYDvIIUDmvYBHXDvQIWTS2YhHVDvYIYS+9ZRHUDvkIaCrFZhHSDvsIbyTNaBHQDv4IdB7WaRHODgAJeBffahHMDgMJfBHoaxHKDgYJfgryTREmDycJGVSkUBElDycJJVKmVBElDygJME+pVxEkDykJO0ytWhEiDysJRkeyXREhDywJUEO3YBEfDy4JWT29YhEdDzAJYTfDZREbDzIJaDHLZhEZDzUJbyrSaBEXDzcJdCPaaREVDzkJeBviahETDzwJfBPraxEQDz4JfgzzTRFnD2oJGV+vUBFnD2sJJVyxVBFmD2wJMFm0VxFlD20JO1W3WhFjD24JRlG7XRFiD28JUEvAYBFgD3EJWUXFYhFeD3MJYT7LZRFcD3QJaDfRZhFZD3YJby/YaBFXD3gJdCffaRFUD3sJeB/mahFSD30JfBbtaxFPD38Jfg31SRGgD7UJDGq6TRGgD7UJGWi7UBGfD7YJJWa9VBGeD7YJMGK/VxGdD7cJO17CWhGbD7gJRlnGXRGZD7oJUFPKYBGXD7sJWUzOYhGVD7wJYUTTZRGTD74JaDzYZhGQD8AJbzTeaBGOD8EJdCvkaRGLD8MJeCLqahGID8UJfBjwaxGFD8cJfg73SRHPDwcKDHHITRHPDwcKGXDJUBHODwcKJW3KVBHNDwgKMGnMVxHLDwgKO2XOWhHKDwkKRl/RXRHIDwoKUFnUYBHGDwsKWVHYYhHDDwwKYUncZRHBDw4KaEHgZhG+Dw8KbzjlaBG7DxEKdC7paRG4DxIKeCTuahG1DxQKfBrzaxGyDxUKfg/4SRHzD10KDHfXTRHzD14KGXbXUBHyD14KJXPYVBHxD14KMG/aVxHvD18KO2rbWhHuD18KRmTdXRHsD2AKUF3gYBHpD2EKWVbiYhHnD2IKYU3lZRHkD2MKaEToZhHhD2QKbzvsaBHeD2UKdDHvaRHbD2YKeCbzahHYD2cKfBv3axHUD2gKfhD61RCCEfMMaEcP1BCCEfsMZkUe0hCAEQINYkMt0BB/EQkNXT87zBB8EQ8NVjtIyRB6ERUNTzVUxBB3ERoNRi9fvxBzER8NPClpuhBwESMNMSFwtBBsESYNJRl3rxBoESgNGRF7qBBkESoNDQl+xhCVEfMMX1MPxRCVEfsMXVEexBCTEQINWU4ttRCnEfMMVF4PwRCREQkNVUo7tBCmEfsMUlwevhCPEQ8NT0VIsxCkEQINT1ktuxCMERUNSD9UohC2EfMMSGcPsRCiEQkNS1Q7txCIERoNPzdfoRC1EfsMRmUerhCfEQ8NRk5IsxCEER8NNjBpoBCzEQINRGEtqxCbERUNP0dUrhCAESMNLCdwjhDCEfMMO28PnhCwEQkNQFw7qBCXERoNOD9fqRB7ESYNIh53jRDBEfsMOm0enBCtEQ8NPFZIpBCTER8NMDZpoxB3ESgNFxR7jBC/EQINOGktmhCpERUNNk5UnxCOESMNJyxwnhByESoNDAp+dxDMEfMMLXYPihC9EQkNNWM7lxClERoNMEVfmxCJESYNHiJ3dxDLEfsMLHMeiRC5EQ8NMVxIkxCgER8NKTtplhCEESgNFBd7dhDJEQINKm8thhC1ERUNLFRUkBCbESMNIjBwkRB+ESoNCgt+YBDUEfMMHnoPdRDGEQkNKGk7hBCwERoNJ0pfjBCVESYNGiV3YBDSEfsMHngedBDDEQ8NJWJIgRCrER8NIkBpiBCPESgNERl7XxDQEQINHXMtchC+ERUNIllUfhClESMNHDRwgxCJESoNCQ1+SBDYEfMMD30PXxDNEQkNG207cBC5ERoNHk9fexCfESYNFSh3SBDXEfsMD3oeXhDJEQ8NGWVIbhC0ER8NGkNpeBCZESgNDht7SBDVEQINDnYtXRDFERUNF1xUbBCuESMNFTdwdBCTESoNBw5+SBDREQkNDnA7WxDAERoNFFJfaRCnESYNECp3RxDOEQ8NDWhIWhC6ER8NEUZpZxChESgNCxx7RxDJERUNDF5UWBC0ESMNDjlwZBCaESoNBQ5+RhDEERoNClRfVxCtESYNCyx3RRC+ER8NCUhpVRCmESgNBx17RBC4ESMNBztwUxCfESoNBA9+RBCxESYNBS13QxCqESgNBB57QhCiESoNAg9+txE3EOwMaUcAtxE3EPMMaEcPthE2EPsMZkUetBE1EAINYkMtsREzEAkNXT87rhExEA8NVjtIqhEuEBUNTzVUphErEBoNRi9foREoEB8NPClpnBEkECMNMSFwlhEgECYNJRl3kBEcECgNGRF7ihEYECoNDQl+2hHGD+wMfwAA2hHGD/MMfgAP2BHGD/sMewAe1hHGDwINdwAt0xHGDwkNcAA7zxHGDw8NaQBIyhHGDxUNXwBUxRHGDxoNVABfvxHGDx8NSABpuRHGDyMNOwBwshHGDyYNLQB3qxHGDygNHgB7oxHGDyoNDwB+2RHeD+wMfg8A1BH2D+wMex4AzRENEOwMdy0AxBEiEOwMcToA2BHeD/MMfQ8P1xHeD/sMeg8e1RHeDwINdg4t1BH2D/MMeh4P0hHdDwkNcA070xH1D/sMeB0ezhHdDw8NaAxI0BH1DwINcxwtyRHcDxUNXgtUzREMEPMMdiwPzRH0DwkNbRs7xBHcDxoNVApfzBEMEPsMcyseyhHzDw8NZhlIvhHbDx8NSAlpyhELEAINbyotxRHyDxUNXBdUuBHaDyMNOwdwwxEiEPMMcDoPxxEKEAkNaSc7wBHxDxoNUhRfsRHZDyYNLQV3whEiEPsMbTkewxEJEA8NYiVIuhHvDx8NRhFpqhHZDygNHgR7wBEhEAINaTctvxEHEBUNWSFUtBHuDyMNOQ5wohHYDyoNDwJ+vREfEAkNZDQ7uhEFEBoNTx5frRHsDyYNLAt3uhEdEA8NXTBItBEDEB8NRBlpphHrDygNHgd7thEbEBUNVCxUrhEBECMNNxVwnxHpDyoNDwR+sREZEBoNSydfqBH/DyYNKhB3rBEWEB8NQCFpoRH8DygNHAt7phETECMNNBtwmhH5DyoNDgV+oBEQECYNKBV3mhENECgNGw57kxEJECoNDgd+2hH1DuwMfwAA2RHsDvYMfQAU2BHsDv0MegAj1RHsDgQNdQAx0hHsDgoNbwA+zhHsDhENZgBLyRHsDhYNXQBWxBHsDhsNUgBhvhHsDiANRgBquBHsDiMNOQBxsRHsDiYNLAB3qhHsDigNHgB8oxHsDioNDwB+2BHmDvwMevwi1RHgDgMNdvku0hHaDgkNcPY6zhHUDg4NafNGyhHPDhMNYfFQxRHKDhgNWe9avxHGDhwNT+9iuRHCDh8NRe9psxG+DiMNOu9wrBG7DiUNL/F1pRG5DicNI/R5nhG3DikNF/d9mBG2DioNDft+lBG2DioNBv1/1hHmDgMNdvwuzxHZDg4NavVGxhHQDhgNWfJauhHHDh8NRfFp0xHmDgkNcf06yxHZDhMNYvZQrhHADiUNL/N1oBG7DikNGPh9wRHQDhwNUPNitRHIDiMNO/Nw0BHmDg4Nav1GxxHaDhgNWvdaqBHBDicNJPZ5vBHRDh8NRvVpsBHJDiUNMPV1lxG9DioNBv5/zBHmDhMNY/1QwxHaDhwNUPhiohHDDikNGPl9txHSDiMNO/dwqhHKDicNJPh5yBHmDhgNWv1avhHaDh8NRvlpshHTDiUNMPh1mhHFDioNB/5/pRHMDikNGPt9uBHbDiMNPPpwwxHnDhwNUf5irBHUDicNJfp5sxHcDiUNMft1vhHnDh8NR/5pnBHNDioNB/9/phHVDikNGfx9rRHcDicNJfx5uRHnDiMNPP5wtBHnDiUNMf51pxHdDikNGf19rhHnDicNJf95nxHeDioNB/9/qBHnDikNGf99nxHoDioNBwB/axEqDboNAACBaxHeDLYNABCCaxGTDKcNAB+FaxFLDJANAC6KaxEGDHANADyQaxHFC0gNAEqZaxGKCxgNAFajaxFVC+EMAGGuaxEoC6QMAGq7axECC2EMAHLIaxHlChsMAHjXaxHRCtILAHzmaxHGCoYLAH/2axHFCjoLAH8FaxHNCu4KAH0VaxHeCqQKAHokaxH4Cl0KAHQzaxEbCxkKAG1BaxFGC9oJAGROaxF5C6EJAFpaaxGyC28JAE5kaxHxC0QJAEFtaxE1DCEJADN0axF8DAcJACR6axHGDPYIABV9axESDe8IAAV/axFeDfEIAPV/axGqDfwIAOZ8axHzDRAJANZ4axE5Di0JAMhyaxF7DlMJALpqaxG4DoEJAK5haxHvDrYJAKJWaxEfD/EJAJhJaxFHDzIKAJA8axFnD3cKAIouaxF+D8AKAIUfFhEqDboNAACBFhHfDLYNABCCFhGUDKgNAB+FFhFMDJENAC6KFhEIDHENADyQFhHHC0kNAEmYFhGMCxoNAFaiFhFYC+QMAGCtFhEqC6cMAGq6FhEEC2YMAHLHFhHnCiAMAHjWFhHSCtgLAHzlFhHHCo0LAH70FhHECkELAH8EFhHLCvYKAH0TFhHbCqwKAHojFhH1CmUKAHUyFhEWCyEKAG5AFhFAC+IJAGVNFhFxC6kJAFtYFhGpC3YJAFBjFhHnC0oJAENsFhEpDCYJADVzFhFwDAsJACd5FhG5DPkIABd9FhEEDe8IAAh/FhFQDe8IAPh/FhGbDfkIAOl9FhHkDQsJANl5FhErDiYJAMtzFhFtDkoJAL1sFhGrDnYJALBjFhHjDqkJAKVYFhEUD+IJAJtNFhE+DyEKAJI/FhFfD2UKAIsyFhF5D6wKAIYjFhGJD/YKAIMTFhGQD0ELAIEEFhGND40LAIL0FhGCD9gLAITlFhFtDyAMAIjWFhFQD2YMAI7HFhEqD6cMAJa6FhH8DuQMAKCtFhHIDhoNAKqiFhGNDkkNALeYFhFMDnENAMSQFhEIDpENANKKFhHADagNAOGFFhF1DbYNAPCCaxG1DioNAK6faxF8DlUNALqWaxE+DnkNAMePaxH8DZUNANSJaxG4DaoNAOOEaxFxDbYNAPGCkRG1DioNAK6f2RHsDvYMAKOq1xHlDv0MAKSo1BHeDgUNAKan0BHXDgsNAKelzBHRDhENAKmkxhHLDhcNAKqjvxHGDhwNAKuiuBHBDiANAKyhsRG9DiMNAK2gqRG6DiYNAK2gohG4DigNAK6fmxG2DikNAK6flhG2DioNAK6f2hH1DuwMAKGs2hGPD3QLAIH52hGID7kLAIPr2hF5D/wLAIbd2hFiDz0MAIrQ2hFED3sMAJHD2hEgD7YMAJi32hGQD20LAIH72BGQD2ULAIH81hGQD18LAIH+0xGQD1gLAIH/0BGQD1ILAIEAzBGQD0wLAIECxxGQD0cLAIEDxBGQD0ULAIEDwRGQD0ILAIEEyRGID/QKAIMUxhGNDxcLAIINxBGPDy0LAIEIyRGID/EKAIMVyRGHD+4KAIMVyBGHD+oKAIMWxxGGD+cKAIMXxhGGD+QKAIMXxBGFD+EKAIMYwhGED94KAIMYvxGED9sKAIMZvRGDD9gKAIQauhGDD9YKAIQathGCD9MKAIQbsRGCD9AKAIQbqxGBD80KAIQcphGAD8sKAIQcoRGAD8oKAIQdnBGAD8kKAIQdkBF/D8YKAIQdhBF/D8QKAIUetxE3ELIMaUcA2xCgEYkM6gB92xCgEYgM6gB92hCgEYgM6gB9xxCVEYUM6gB9vBChEYMM6gB9sBCsEYEM6gB92hCgEYgMwG4AxxCVEYUMwG4A2hCgEbIMwG4AxxCVEbIMwG4A0hH/D7IMAAB/yxETELIMAAB/whElELIMAAB/txE3ELIMAAB/7hEoELIMAAB/8xEwELIMAAB/9xE5ELIMAAB/+RFCELIMAAB/+xFLELIMAAB//BFUELIMAAB/+xFeELIMAAB/+hFnELIMAAB/9xFwELIMAAB/9BF5ELIMAAB/7xGBELIMAAB/RRGGEbIMAAB/QBGOEbIMAAB/OhGUEbIMAAB/MhGbEbIMAAB/KxGgEbIMAAB/IhGkEbIMAAB/GRGnEbIMAAB/EBGpEbIMAAB/BxGqEbIMAAB//hCqEbIMAAB/9BCpEbIMAAB/6xCnEbIMAAB/4hCkEbIMAAB/2hCgEbIMAAB/xxCVEbIMAAB/1hCDEbIMAAB/0RCJEbIMAAB/zBCPEbIMAAB/RRGGEYIMa0UARRGGEbIMa0UAPhGQEXcMX1UAPxGPEXkMYFMAQBGNEXsMYlAAQhGLEX4MZU0AOxGTEXEMWlkAORGVEW4MV10ANxGWEWwMVF8ANhGXEWsMU2AANRGYEWoMUWIANBGZEWoMT2MAMxGaEWkMTWUAMhGbEWkMS2YAMRGcEWkMSmcAMBGcEWkMSGgALxGdEWkMR2oALhGeEWkMRWsALRGeEWoMRGsALBGfEWoMQmwAKxGfEWsMQW0AKhGgEWwMP24AKRGhEW0MPm8AKBGhEW4MO3AAJhGiEXAMOXEAJRGjEXIMN3MAJBGjEXMMNnMAIxGjEXQMNHQAIhGkEXUMMnUAIBGlEXcML3YAHBGmEXkMKXgAFxGoEXwMIXsAERGpEX8MF30ACxGqEYEMDn4ABRGqEYMMBX8AABGqEYUM/H8A+hCqEYcM834A9BCpEYgM6n0A7xCoEYkM4XsA6hCnEYkM2XkA5BClEYkM0XYA4BCjEYkMynMA3BChEYkMw3AA3BChEYkMw28A2xCgEYkMwm8A2xCgEYgMwW4AQBGOEbIMYlEAOhGUEbIMWFwAMhGbEbIMTGYAKxGgEbIMQG4AIhGkEbIMM3QAGRGnEbIMJXoAEBGpEbIMFn0ABxGqEbIMB38A/hCqEbIM+X8A9BCpEbIM6n0A6xCnEbIM23oA4hCkEbIMzXQA7xGBELoLa0UA4hGVEPkLa0UA1RGqEDEMa0UAxxG+EGMMa0UAuxHSEI0Ma0UA7xGBELIMa0UAuhHSEI8Ma0UAuRHUEJAMa0UAuBHVEJIMa0UAtxHWEJMMa0UAthHYEJQMa0UAtRHbEJYMa0UAsxHeEJgMa0UArxHjEJoMa0UArBHpEJwMa0UAphHyEJ4Ma0UAnhH9EJ8Ma0UAlBENEaAMa0UAghEoEZ8Ma0UAbxFHEZsMa0UAXBFjEZQMa0UAURF1EY0Ma0UATBF8EYkMa0UASBGBEYYMa0UAuhHSEI8MdyQbuRHTEJAMdiQguRHVEJEMdCQluBHWEJMMciQqtxHXEJQMcCUvtRHaEJUMbSU1sxHdEJcMaiU8sRHhEJkMZSZErRHmEJsMXiZMqBHuEJ0MViZVoRH4EJ8MTSdemBEHEaAMQSdmiBEfEZ8MNSlscBFFEZsMLzFrWxFlEZMMNkFeUxFyEY8MPEpUThF5EYsMQFFKSRGAEYcMRFc/RxGDEYUMRlk5RRGGEYIMSFwyPxGPEXkMTmIUQBGNEXsMTWEcQhGLEX4MS2AktRHiEJAMcygjtBHhEJMMbygvshHhEJcMaSc8sBHwEI8Mci0irhHwEJIMbS0vrRHwEJYMaCs7qhHvEJoMXSlMoRELEZQMZDQ7nxEKEZgMWjFLnBEJEZwMUC1XmREIEZ4MRilhlxElEYoMaT8hlhElEY4MZT4tlBElEZEMYDw6kREkEZYMVjhLjxEiEZkMTTRXjBEhEZwMQzBhfRFMEYYMYUwffBFMEYkMXUssexFLEY0MWEg5eBFKEZEMTkRJdhFJEZUMRj9WcxFHEZgMPTpfYxFqEYUMVVUqYhFpEYgMUFI3YBFoEY0MR01IXRFmEZEMP0dUWRF1EYMMUVgqWhF2EYAMVVodVxF1EYcMTFY3VRFzEYsMRFBHTRGCEX0MUV4cTBGCEYEMTVwpShGBEYQMSFo2nBGAD8kKFgCDtxGhD80KFgCDzRHGD9EKFgCD3hHtD9UKFgCD6xEVENcKFgCD8hFAENgKFgCD9RFqENkKFgCD8hGVENgKFgCD6hG/ENcKFgCD3RHoENQKFgCDyxEOEdEKFgCDtBEyEc0KFgCDmRFTEcgKFgCDexFxEcMKFgCDWRGKEbwKFgCDNBGfEbYKFgCDDRGvEa8KFgCD5BC6EagKFgCDuxDAEaAKFgCDkRDBEZgKFgCDZxC8EZEKFgCDPhCyEYoKFgCDFhCjEYIKFgCD8Q+PEXwKFgCDzg92EXYKFgCDrw9aEXAKFgCDlA86EWsKFgCDfA8WEWcKFgCDaQ/wEGMKFgCDWw/IEGEKFgCDUg+eEF8KFgCDTg9zEF4KFgCDTw9IEF8KFgCDVg8eEGAKFgCDYQ/1D2IKFgCDyRGID/EKZ7UHyRGHD+4KZ7b7yBGHD+oKZ7fvxxGGD+cKZrnkxhGGD+QKZLvZxBGFD+EKYb7PwhGED94KXcLEvxGED9sKWcW7vRGDD9gKVMqyuhGDD9YKT86qthGCD9MKR9WgsRGCD9AKPd2WqxGBD80KM+aPphGAD8sKKfCJoRGAD8oKIPiFNQ/9D3kKjNzbNw/7D3UKkd3NOg/6D3IKmN2/PA/5D24Kod+zPw/4D2sKquGoQw/3D2kKteOeRw/2D2YKweaVSw/2D2QKzumOTw/1D2MK2+2IUw/1D2IK6PGEVw/1D2EK9vWCWw/1D2EKBPqBXg/1D2EKDf2CzRGND/IKaLcHzRGND+8Kabj7zRGOD+sKaLrwsBGDD88KOeGTzRGOD+gKaLzlwBGHD9kKVcqyzRGPD+UKZr7ZrRGFD80KL+qMvRGJD9UKTNOkzBGQD+IKY8HPqhGID8wKJfOHyxGRD+AKYMXFuxGLD9MKQ9ubuBGOD9AKOuOTyRGTD9oKV82ztRGQD84KMOuMxhGWD9cKTtalsxGSD80KJvSHxBGYD9QKRd2bwRGaD9IKO+ST4xGwD/YKb8MIvhGcD9AKMeyM4xGwD/IKcMP84xGwD+8Kb8XxuxGeD88KJvWH4hGxD+wKbsbm4hGyD+kKbMnb4RGyD+YKacvQ4BGzD+MKZc7G3RG1D94KXNWz2xG3D9oKUtym2BG5D9gKSOKc1RG6D9UKPumU0hG8D9QKM/CN9hHaD/kKdtEJzxG+D9IKJ/eI9hHaD/YKdtH+9hHaD/MKdtLy9hHbD/AKdNTn9RHbD+0KctXc9BHcD+oKb9fR8xHcD+cKa9rH8RHeD+IKYN+07hHfD94KVuSm6xHhD9sKTOmc6BHiD9kKQe6U5BHkD9cKNfONBRIGEPwKet8K4RHlD9UKKPmIBRIGEPkKe+D/BRIHEPUKeuHzBBIHEPIKeeHoBBIHEO8KduPcAxIHEOwKc+TSAhIIEOkKb+bI/xEJEOQKZOm1+xEKEOAKWO2n+RELEN4KTvCd9REMENsKQvSU8hENENkKNveNDhI0EP0Kfe8L7hEOENgKKfuIDhI0EPoKfu//DhI0EPcKfe/zDRI0EPQKfPDoDRI0EPEKefDdDBI1EO4KdvHSCxI1EOsKcfLIBxI1EOYKZvS1BBI2EOIKWvanARI2EN8KT/id/hE3EN0KQ/mV+hE3ENsKN/uOERJiEP4Kf/4L9xE4ENkKKf2IEhJiEPsKf/7/ERJiEPgKfv70ERJiEPUKff7pEBJiEPEKev7dDxJiEO4Kd/7SDhJjEOwKcv7ICxJjEOYKZ/+1CBJjEOMKW/+nBRJjEOAKUP+dARJjEN0KRP+V/hFjENsKNwCODxKREP4Kfg4L+hFjENoKKgCIDxKREPoKfg3/DxKREPcKfg30DxKREPQKfA3oDhKREPEKeQzdDRKQEO4KdgzSDBKQEOsKcQvICRKQEOYKZgm1BRKPEOIKWginAxKPEN8KUAed/xGPEN0KRAWV/BGOENsKNwSOCBK/EPwKex0K+BGOENoKKQKICBK/EPkKfB3/CBK/EPYKexzzBxK+EPMKehvoBhK+EPAKdxrdBRK+EO0KdBnSBBK9EOoKbxfIARK9EOUKZBS1/hG8EOEKWRGn+xG7EN4KTg6d+BG6ENwKQwuU9BG5ENoKNgiN+hHsEPoKdywK8RG4ENgKKQSI+hHrEPcKdyv++hHrEPMKdyry+hHrEPAKdinn+RHqEO0Kcyjc+BHqEOoKcCbR9xHpEOgKbCPH9BHoEOIKYR608RHnEN8KVhqm7xHlENwKTBWd6xHkENoKQRGU6BHjENgKNQyN6BEWEfcKcToI5RHhENYKKAeI6BEWEfMKcTn96BEWEfAKcTjx6BEVEe0KcDbm5xEVEeoKbjTb5hEUEecKazLQ5RETEeQKZy/G4hEREd8KXSi04BEQEdsKUyKm3REOEdkKSRyc2hEMEdYKPxaU1xELEdQKMxCN0BE+EfIKaUcH1BEJEdMKJwmI0BE+Ee8Kakb70BE+EewKaUXw0BE9EekKaEPl0BE8EeYKZ0DazxE8EeMKZD3PzhE7EeAKYDrFzBE4EdsKWDKzyRE2EdcKTiqlxhE0EdUKRSKbxBEyEdIKPBuTwREwEdEKMRONtBFjEe0KX1QFvhEuEc8KJguHtBFjEeoKYFP6tBFiEecKYFHutBFiEeQKYE7jtBFhEeEKXkvYsxFgEd4KXEjOshFfEdsKWUTEsBFcEdYKUTqxrhFaEdIKSTGkrBFXEdAKQSibqRFVEc4KOCCTpxFSEcwKLxaMlBGEEecKVV8DpBFQEcoKJQ2HlBGEEeQKVl34lBGDEeEKVlvslBGDEd4KVlnilBGCEdsKVFXWkxGAEdgKU1HMkhF/EdUKUE3CkRF8EdAKSkKwjxF5Ec0KQjejjRF3EcoKPC6aixF0EcgKNCSSiBFxEcYKLBmMcBGhEeEKSWgBhhFuEcUKIw+HcBGhEd4KSmf2cBGgEdsKSmXqcBGfEdgKSmLfcBGeEdUKSl7UbxGdEdIKSFnKbxGbEc8KRlTAbRGYEcoKQUivbBGVEccKOz2iahGSEcQKNjKZaRGPEcIKMCeRZxGMEcAKKRyLSBG5EdoKPHD/ZRGJEb8KIRCGSRG5EdcKPW/zSRG4EdMKPmzoSRG3EdEKPmndSRG2Ec4KPmXSSRG1EcsKPWDISBGzEcgKPFu+RxGwEcMKOE6tRhGsEcAKNEGgRRGpEb0KLzaXRBGmEbsKKyqQQhGiEboKJR6KHhHMEdIKLnb8QBGfEbkKHxGGHxHLEc8KL3XxHxHLEcwKMHPmHxHKEckKMW/bHxHJEcYKMWvQHxHHEcMKMWbGHxHGEcEKMWC8HxHCEbwKLlKrHhG+EbgKLEWfHRG7EbYKKTmWHBG4EbQKJS2PGxG0EbMKISCK8hDZEcoKH3v6GhGwEbIKHRKG8xDZEccKIXnu8xDYEcQKInfj8xDXEcEKI3PY9BDWEb4KJG/O5hDcEcgKG3z59BDVEbsKJGrE5hDcEcUKHHru9BDTEbkKJWS65hDbEcIKHnji5xDaEb8KH3TY9BDPEbQKJFWp5xDZEbwKIHDN5xDYEbkKIWrD9BDLEbEKI0id5xDWEbcKIWS68xDIEa8KIjuV5xDSEbIKIVap8xDEEa0KIC+O8hDBEasKHSGJ5xDOEa8KIUidxRDiEcIKEH738RC9EaoKGxOF5xDLEawKIDyVxhDhEb8KEnzs5hDHEasKHi+OxhDgEbwKE3ngxxDfEbkKFXbW5hDDEakKHCGJxxDeEbYKFnHLuBDjEcAKC3725RC/EagKGhOFxxDdEbMKGGzBuBDiEb0KDX3ryBDbEbEKGWa4uRDiEboKD3rguRDhEbcKEXbVyBDXEawKGleouRDfEbQKEnLKuhDeEbEKFGzByBDTEakKGkmcuhDcEa4KFWa3yBDQEacKGj2UyBDMEaUKGjCNuxDYEaoKF1inyBDIEaQKGSKIuxDUEacKGEmblxDkEboKAX70xxDEEaMKGBOFuxDREaQKGD2TmBDjEbcKA33pmBDjEbQKBXreuxDNEaMKGDCNmRDiEbEKB3fTuxDJEaEKGCKImRDgEa4KCXLJiRDjEbcK/H7zuxDFEaEKGBSFmhDfEasKCm2/ihDjEbQK/n3omhDdEakKDGa2ihDiEbEKAHrdixDhEa4KAnfTmxDZEaQKD1imjBDgEasKBHLIjBDeEakKBmy+nBDVEaEKEkqajRDdEaYKCGa1nBDSEZ8KEz2SnRDOEZ0KFDCMjhDZEaIKDFilnRDKEZwKFSKHjhDVEZ8KD0qZahDgEbIK8X3xnRDGEZsKFhSEjxDREZ0KET2SahDgEa8K9HzmaxDfEawK9nnbjxDOEZsKEzCMaxDeEakK+HbRkBDKEZoKFCKHbBDdEaYK+3HGWxDeEa8K7X3xkBDGEZkKFRSEbRDcEaMK/Wy9XBDeEawK73vlbRDaEaEKAGW0XBDdEakK8XjaXRDcEaYK9HXQbxDWEZwKBVekXhDbEaMK93DFXxDZEaEK+Wu8cBDSEZkKCUmYXxDYEZ4K/GWzcRDPEZcKDD2RchDLEZUKDy+LYRDUEZoKAVejchDHEZQKESKHYhDQEZcKBkiYPBDXEaoK4nrvcxDDEZQKFBOEPRDXEaYK5XnkYxDMEZUKCTyRPhDWEaMK6HbZZBDJEZMKDS+LPxDVEaEK6nPOZRDFEZIKECGHQBDUEZ4K7W7ELhDTEacK3nnuZhDBEZEKExOEQBDTEZsK8Gm6LxDTEaQK4HfjQRDREZkK9GOxMBDSEaEK43XYMBDREZ4K5nHNQxDNEZQK+lWiMRDQEZsK6W3DRRDJEZEKAEeXMhDOEZkK7Gi6MxDNEZYK8GKxRhDGEY8KBDuQRxDCEY4KCS6KNRDJEZIK91ShSBC/EY0KDSGGNxDFEY8K/UaWERDJEaIK1HXsSRC7EYwKEROEEhDIEZ8K13ThOBDCEY0KAjqPEhDIEZwK2XHWORC+EYsKBy6KExDHEZkK3W7MOxC7EYoKDCCGFBDGEZYK4GrBAxDDEZ8Kz3PrFRDEEZMK5GW4PBC3EYoKERODAxDCEZwK0nLgFhDDEZEK6F+vBBDCEZkK1XDVBRDBEZYK2GzLGRC/EY0K8FKgBhC/EZMK3GjBGxC7EYoK90SVBxC+EZEK4GO3CBC9EY4K5F2vHBC4EYgK/TmOHhC1EYYKAyyJCxC5EYoK7VCfIBCxEYUKCSCF5w+1EZoKxm/qDRC1EYcK9UOVIRCtEYUKDxKD6A+0EZcKyW3eDxCyEYUK+ziO6Q+0EZQKzGvUERCvEYQKAiyJ6g+zEZEK0GjJEhCrEYMKCB+F6w+yEY8K1GS/2g+tEZgKwWzp7A+xEYwK2F+2FBCoEYIKDhKD2g+sEZUKxGve7g+vEYoK3Vqt2w+sEZIKyGjT8A+sEYYK502e3A+rEY8Ky2XJ3g+qEYwK0GG+8w+oEYMK70CU3w+pEYoK1F219Q+lEYEK9zaN4A+nEYcK2Vit9w+iEX8K/iqI4w+kEYMK40ue+Q+eEX4KBh6FwQ+cEZMKuWbn5g+gEYAK7T+T+w+bEX4KDRGDwQ+cEZAKvGXc6A+dEX4K9TSNwg+bEY0KwGPR6g+aEX0K/CmIxA+aEYoKxGDHxQ+ZEYgKyFy97A+XEXwKBB2Exg+YEYUKzVi0tA+SEZEKtWPn7g+UEXwKDBGDyA+WEYMK0lOrtA+REY4KuGLbtQ+REYsKu2DRyw+TEX8K3kedtg+QEYgKv13HuA+PEYUKxFm8zg+QEXwK6DySuQ+OEYMKyVWz0A+NEXoK8DKMuw+NEYAKz1Cr0g+KEXkK+SeHvg+JEXwK20Wc1Q+HEXgKAhyEnQ9+EY0KrV3lwQ+GEXoK5TqS1w+EEXgKCxCCng9+EYoKsFvaww+EEXgK7jCMnw99EYcKtFrPxg+BEXcK+CaHoA99EYQKuFfFog98EYEKvlS7yQ9+EXYKARuEow97EX8Kw1CykQ9yEYsKqVnlyw97EXUKCg+CpQ95EX0KyUuqkg9yEYgKrVjZkw9yEYUKsFbPqA93EXkK1UCblA9xEYIKtVPFlg9wEX8KulC7qw90EXYK4TaRlw9vEX0Kv0yxrg9xEXQK6y2LmQ9uEXoKxUipsQ9uEXMK9SOGnA9rEXYK0z6btA9sEXIK/xmDfg9dEYcKo1Hjtg9pEXIKCQ6CoA9oEXQK3zSRfg9cEYQKplDYow9mEXIK6SuLgA9cEYEKqk/NgQ9bEX4Kr0zDpQ9jEXEK8yKGgg9aEXwKtEm5qA9gEXAK/hiDhA9ZEXkKukawcw9PEYUKn03jqw9eEXAKCA6Chg9YEXcKwEKodA9PEYIKo0zYdQ9OEX8Kp0rNiQ9WEXMKzjmadg9NEXwKq0jDeA9NEXoKsUW5jQ9TEXAK2y+QeQ9MEXcKt0KwkA9REW8K5ieKew9LEXUKvT6okw9PEW0K8R+Gfw9IEXEKzDWZlg9MEW0K/BaDYg83EYIKmkXimQ9KEWwKBw2Cgw9GEW4K2S2QYw83EX8KnUTXhg9EEW0K5CWKZA82EXwKoUPMZg82EXoKpkHCiQ9CEWwK7x2FZw81EXcKrD64jA8/EWsK+xWDaQ80EXQKsjuvWQ8oEYEKl0Dhjw89EWsKBwyCaw8zEXIKuTinWg8nEX4Kmj/WWw8nEXsKnj7Lbw8xEW4KyDCZXA8nEXgKozzBXg8mEXUKqTq4cw8vEWwK1iiPYA8lEXMKrzevdg8tEWoK4SGJYg8kEXAKtjSmeQ8rEWkK7RqFfQ8pEWgK+hODZg8iEW0KxiyYTA8OEX4KkjfggA8nEWgKBguCag8gEWoK1CWPTQ8OEXsKljfVTg8OEXgKmjbLbQ8fEWgK4B+JTw8OEXYKnzTBcA8dEWcK7BiFUQ8NEXMKpTK3dA8bEWcK+RGCUw8MEXAKrDCuRA/+EH0KkDLgdw8ZEWYKBgqCVQ8MEW4Ksy2mRQ/9EHoKkzHVRg/9EHcKmDDKWQ8KEWoKwieYSA/9EHQKnS/AXQ8IEWgK0SCOSQ/8EHEKoy22Sw/8EG8KqSuuYA8HEWYK3huJTQ/7EG0KsSilZA8FEWUK6xWFaA8DEWQK+A+CUQ/5EGkKwSOXOg/jEHsKjCnfaw8CEWQKBQmBVg/4EGYK0B2OOw/jEHgKkCnUPA/jEHUKlCjKWQ/2EGUK3BiIPg/jEHIKmifAXQ/1EGQK6hOEPw/iEHAKoCW2YA/0EGMK9w2CQQ/iEG0KpyOtNA/REHoKiiPfQw/hEGsKriGlZA/yEGMKBQiBNQ/REHcKjiPUNw/REHQKkyLJSA/gEGcKvh2XOA/REHEKmCG/TA/fEGUKzhiOOg/QEG8KniC2PA/QEGwKpR6tUA/eEGMK2xSIPg/PEGoKrBylUw/cEGIK6BCEVw/bEGEK9guCQg/OEGYKvRiXLg+2EHkKiBrfWw/aEGEKBAaBLw+2EHYKjBrTRw/NEGQKzRSOMA+2EHMKkBnJSg/MEGIK2hGIMg+2EHAKlhm/Tg/LEGEK6A2EMw+2EG0KnBi1Ug/KEGAK9gmCNQ+1EGsKoxasKg+jEHgKhxTeNw+1EGkKqxWkVg/JEGAKBAWBKw+jEHUKixPTPA+0EGUKvBKXLQ+jEHIKjxPJLg+jEHAKlRO/QA+zEGMKyw+NMA+jEG0KmxK1RA+zEGEK2Q2IMg+iEGoKohGsNA+iEGgKqhCkSA+yEGAK5wqETA+xEF8K9QeCOQ+iEGQKuw6WJw+IEHgKhgveUA+wEF8KAwSBKA+IEHUKigvTPQ+hEGIKywuNKQ+IEHIKjgrIQQ+gEGAK2AqIKw+IEG8KlAq/RQ+gEF8K5geELQ+IEGwKmgq1Lw+IEGoKoQmsSQ+fEF8K9QWCMQ+IEGgKqQmkJg90EHcKhgTeTQ+fEF8KAwOBJw90EHQKiQTTNQ+HEGQKugeWKA90EHEKjgTIKg90EG8KkwS/Og+HEGEKygaNKw90EGwKmgS1Pg+HEGAK2AWILQ90EGoKoQSsMA90EGcKqQOkQg+GEF8K5gSERg+GEF4K9AOCNA90EGQKugOWJg9aEHcKhvveSg+GEF4KAwKBJw9aEHQKifvTOQ90EGEKygKNKA9aEHEKjvvIPQ90EGAK2AKIKg9aEG8Kk/y/QA90EF8K5gKELA9aEGwKmvy1Lg9aEGoKofysRA90EF4K9AGCMA9aEGcKqfykJw9FEHgKhvTeSA9zEF4KAwGBKA9FEHUKivXTNA9aEGQKuv2WKg9FEHIKjvXIKw9FEG8KlPW/OQ9aEGEKyv2NLQ9GEGwKmva1PQ9aEGAK2P6ILw9GEGoKofasQQ9aEF8K5v6EMQ9GEGgKqfekRQ9bEF4K9P+CNg9GEGQKuviWKw8rEHgKh+zeSQ9bEF4KA/+BLA8rEHUKi+zTOg9HEGEKyvmNLQ8rEHIKj+zJPg9HEGAK2PqILg8sEHAKle2/MA8sEG0Km+61Qg9HEF8K5vyEMg8sEGoKou+sRg9IEF4K9P2CNA8sEGgKqvCkLg8XEHkKiOXfSg9IEF4KA/6BLw8XEHYKjOXUOQ8tEGQKu/KWMQ8XEHMKkebJMg8XEHAKlue/PQ8uEGIKy/SNNA8XEG4KnOi1QQ8uEGAK2PaINg8YEGsKo+msRQ8vEF8K5viEOA8YEGkKq+qkSQ8vEF8K9fuCNQ/+D3oKi93fPQ8ZEGUKvO2XTQ8wEF8KA/2BNg/+D3cKjt3UQQ8aEGMKzPCNNw/+D3QKk97JOA/+D3EKmN+/RQ8bEGEK2fOIOg//D28KnuC2SA8bEGAK5/aEPA//D2wKpeKtTA8cEF8K9fmCPg8AEGoKreOlUA8dEF8KA/yBQw8BEGYKveeXRw8CEGQKzeuOSw8DEGIK2u+ITg8EEGEK6POEUg8FEGAK9veCVg8GEGAKBPuBTg/3D2MK2+2IUg/4D2IK6PGEVg/5D2EK9vWCWg/7D2EKBPqB2hGPD3QLfwAA2hHGD3QLfwAA2hGQD20LfgDy2BGQD2YLfADk1xGQD2ALeADW1BGQD1kLcwDK0RGQD1QLbAC+zRGQD04LZQCzyRGQD0kLXACpxRGQD0ULVAChwRGQD0ILSwCa2RHGD2sLfgDt2BHCD2ULewDi1xG9D2ALeADX1RG4D1sLdADN0hGwD1ULbgDAzRGmD04LZQCzyBGdD0kLWwCnxRGWD0ULUwCg2hHGD3ELfwD62hHGD24LfgD02hHID3QLfwEA2hHKD3QLfwIA2hHLD3QLfwMA2hHKD3ELfwL62hHID24LfgHz2hHID3ELfwH62hHID24LfgH00hH/Dw0MeiQA0hH/D7IMeiQAyxETELIMdTAAwhElELIMcDwA7hEoEKYLabgA7hEoELIMabgA0hH/Dw0MabgA2REJEPYLabgA4BETEN0LabgA5xEeEMILabgA0hH/D7IMabgA9BF4EKELcjcA+BFvEI4LeCkA+RFpEIULeyAA+hFkEH8LfRgA+xFgEHsLfhIA+xFdEHgLfgwA/BFaEHYLfwgA/BFYEHULfwUA/BFWEHQLfwEA/BFTEHQLf/0A/BFREHMLf/oA/BFQEHMLf/cA/BFOEHMLf/UA+xFNEHQLfvMA+xFLEHQLfvAA+xFKEHQLfu4A+xFIEHULfewA+xFHEHYLfekA+hFFEHcLfOYA+hFDEHgLfOMA+RFAEHoLe98A+BE+EH0LetsA+BE7EIALeNcA9hE4EIQLdtIA9RE1EIkLdM0A8xEwEJILccUA8BEsEJwLbb4A8xEwELIMccUA9xE5ELIMd9MA+RFCELIMe+EA+xFLELIMfvAA/BFUELIMf/4A+xFeELIMfg0A+hFnELIMfBwA9xFwELIMeCoA9BF5ELIMcjgAkBF/D8YKFgCDhBF/D8QKFgCDaxF+D8AKFgCDRRENELkKFgCDyxAIEKMKFgCDURACEI0KFgCD2Q/8D3cKFgCDShENELoKFgCDThEMELsKFgCDUhELELsKFgCDVxEJELwKFgCDWhEHEL0KFgCDXhEEEL0KFgCDYREBEL4KFgCDZBH+D78KFgCDZhH6D78KFgCDaBH2D78KFgCDahHyD8AKFgCDaxHuD8AKFgCDaxHqD8AKFgCDaxHnD8AKFgCD2hGID7kLfwAA2hF5D/wLfwAA2hFiDz0MfwAA2hFED3sMfwAA2hEgD7YMfwAAEAAiACEAEAAjACIAEAAkACMAEAAlACQAEAAmACUAEAAnACYAEAAoACcAEQAoABAAEgAoABEAEwAoABIAFAAoABMAFQAoABQAFgAoABUAFwAoABYAGAAoABcAGQAoABgAGgAoABkAGwAoABoADQAPAA4ADAAPAA0ACwAPAAwACgAPAAsACQAPAAoACAAPAAkABwAPAAgABgAPAAcABgAbABwABgAcAB0ABgAdAB4ABgAeAB8ABgAfACAABgAgAA8ABgAoABsAKQAoAAYABQApAAYABQAqACkABQArACoABQAsACsABQAtACwAAwAFAAQAAgABAAAAAgAtAAUAAgAFAAMAAgAuAC0AAgAvAC4AAgAAAC8AMgAxADAAQwAyADMAQwAzADQAQwAxADIANQBDADQARAA1ADYARAA2ADcARABDADUARQA3ADgARQBEADcAPgA4ADkAPgBFADgAPwA5ADoAPwA6ADsAPwA+ADkAQAA7ADwAQAA/ADsAQQA8AD0AQQBAADwAQgA9AAAAQgBBAD0AAQBCAAAAWQBGAEcAWQBTAEYAWgBHAEgAWgBZAEcAWwBIAEkAWwBaAEgAXABJAEoAXABbAEkAXQBUAFMAXQBTAFkAXgBKAEsAXgBcAEoAXwBdAFkAXwBZAFoAYABLAEwAYABeAEsAYQBfAFoAYQBaAFsAYgBMAE0AYgBgAEwAYwBbAFwAYwBhAFsAZABNAE4AZABiAE0AZQBVAFQAZQBUAF0AZgBjAFwAZgBcAF4AZwBOAE8AZwBkAE4AaABlAF0AaABdAF8AaQBeAGAAaQBmAF4AagBPAFAAagBnAE8AawBfAGEAawBoAF8AbABpAGAAbABgAGIAbQBQAFEAbQBqAFAAbgBrAGEAbgBhAGMAbwBiAGQAbwBsAGIAcABWAFUAcABVAGUAcQBRAFIAcQBSACkAcQApACoAcQBtAFEAcgBuAGMAcgBjAGYAcwBvAGQAcwBkAGcAdABwAGUAdABlAGgAdQByAGYAdQBmAGkAdgBnAGoAdgBzAGcAdwBoAGsAdwB0AGgAeABpAGwAeAB1AGkAeQBqAG0AeQB2AGoAegBrAG4AegB3AGsAewBsAG8AewB4AGwAfABXAFYAfABWAHAAfQAqACsAfQBtAHEAfQBxACoAfQB5AG0AfgBuAHIAfgB6AG4AfwBvAHMAfwB7AG8AgABwAHQAgAB0AHcAgAB8AHAAgQB+AHIAgQByAHUAggBzAHYAggB/AHMAgwCAAHcAhAB1AHgAhACBAHUAhQB2AHkAhQCCAHYAhgB3AHoAhgCDAHcAhgB6AH4AhwCEAHgAhwB4AHsAiABYAFcAiAAwAFgAiAAyADAAiABXAHwAiQCFAHkAiQArACwAiQB9ACsAiQB5AH0AigCGAH4AiwCHAHsAiwB7AH8AjACIAHwAjAAzADIAjAB8AIAAjAAyAIgAjQB+AIEAjQCKAH4AjgCLAH8AjgB/AIIAjwCAAIMAjwA0ADMAjwCMAIAAjwAzAIwAkACBAIQAkACNAIEAkQCOAIIAkQCCAIUAkgCDAIYAkgCPAIMAkgA1ADQAkgA0AI8AkwCQAIQAkwCEAIcAlACFAIkAlACJACwAlAAsAC0AlACRAIUAlQCGAIoAlQA1AJIAlQA2ADUAlQCSAIYAlgCHAIsAlgCTAIcAlwCKAI0AlwA3ADYAlwA2AJUAlwCVAIoAmACLAI4AmACWAIsAmQA4ADcAmQA3AJcAmQCNAJAAmQCXAI0AmgCOAJEAmgCYAI4AmwA5ADgAmwA6ADkAmwCQAJMAmwA4AJkAmwCZAJAAnAAtAC4AnACUAC0AnACRAJQAnACaAJEAnQCTAJYAnQA6AJsAnQCbAJMAngA7ADoAngA6AJ0AngCdAJYAngCWAJgAnwA8ADsAnwCYAJoAnwA7AJ4AnwCeAJgAoAA9ADwAoAAAAD0AoAAuAC8AoAAvAAAAoACcAC4AoACaAJwAoAA8AJ8AoACfAJoARgChAKIARwBGAKIASACiAKMASACjAKQASABHAKIASQBIAKQASgCkAKUASgBJAKQASwClAKYASwCmAKcASwBKAKUATABLAKcATQCnAKgATQCoAKkATQBMAKcATgBNAKkATwCpAKoATwBOAKkAUACqAKsAUABPAKoAUQCrAKwAUQBQAKsAUgCsAK0AUgCtACgAUgBRAKwAKQBSACgAKACtACcAwACuAK8AwAC7AK4AwQCvALAAwQDAAK8AwgCwALEAwgDBALAAwwC8ALsAwwC7AMAAxACxALIAxADCALEAxQDDAMAAxQDAAMEAxgCyALMAxgDEALIAxwDFAMEAxwDBAMIAyACzALQAyADGALMAyQC8AMMAyQC9ALwAygDCAMQAygDHAMIAywC0ALUAywDIALQAzADJAMMAzADDAMUAzQDEAMYAzQDKAMQAzgC1ALYAzgDLALUAzwDMAMUAzwDFAMcA0ADNAMYA0ADGAMgA0QC2ALcA0QDOALYA0gC+AL0A0gC9AMkA0wDHAMoA0wDPAMcA1ADQAMgA1ADIAMsA1QC3ALgA1QDRALcA1gDSAMkA1gDJAMwA1wDKAM0A1wDTAMoA2ADUAMsA2ADLAM4A2QC4ALkA2QDVALgA2gDWAMwA2gDMAM8A2wDXAM0A2wDNANAA3ADYAM4A3ADOANEA3QC/AL4A3QChAL8A3QCiAKEA3QC+ANIA3gC5ALoA3gC6ACIA3gAiACMA3gDZALkA3wDaAM8A3wDPANMA4ADbANAA4ADQANQA4QDcANEA4QDRANUA4gCjAKIA4gCkAKMA4gDSANYA4gDdANIA4gCiAN0A4wDTANcA4wDfANMA5ADUANgA5ADgANQA5QDVANkA5QDhANUA5gDWANoA5gCkAOIA5gDiANYA5wDXANsA5wDjANcA6ADYANwA6ADkANgA6QAjACQA6QDlANkA6QDeACMA6QDZAN4A6gClAKQA6gDaAN8A6gCkAOYA6gDmANoA6wDnANsA6wDbAOAA7ADcAOEA7ADoANwA7QCmAKUA7QClAOoA7QDfAOMA7QDqAN8A7gDrAOAA7gDgAOQA7wDsAOEA7wDhAOUA8ACnAKYA8ACmAO0A8ADtAOMA8ADjAOcA8QDuAOQA8QDkAOgA8gDvAOUA8gAkACUA8gDpACQA8gDlAOkA8wCnAPAA8wDwAOcA8wCoAKcA8wDnAOsA9ADxAOgA9ADoAOwA9QCoAPMA9QCpAKgA9QDzAOsA9QCqAKkA9QDrAO4A9gDsAO8A9gD0AOwA9wDxAPQA9wD1AO4A9wDuAPEA9wCqAPUA+ADvAPIA+ADyACUA+AD2AO8A+AAlACYA+QCrAKoA+QCqAPcA+QD0APYA+QD3APQA+gCsAKsA+gCtAKwA+gD5APYA+gCrAPkA+wAnAK0A+wCtAPoA+wAmACcA+wD2APgA+wD4ACYA+wD6APYArwCuAPwArwD8AP0AsAD9AP4AsACvAP0AsQCwAP4AsgD+AP8AsgCxAP4AswD/AAABswCyAP8AtAAAAQEBtACzAAABtQC0AAEBtgABAQIBtgC1AAEBtwACAQMBtwC2AAIBuAC3AAMBuQADAQQBuQC4AAMBugAEAQUBugC5AAQBIgAFASEAIgC6AAUBUwEjASIBUwEiAV4BVAFTAV4BVAFeAV8BVQFUAV8BVQFfAWABVgFVAWABVgFgAWEBVwFWAWEBVwFhAWIBWAFXAWIBWAFiAWMBWQFYAWMBWQFjAWQBWgFZAWQBWgFkAWUBWwFlAWYBWwFaAWUBXAFbAWYBXAFmAWcBXQFcAWcBXQFnAWgBTgFoAWkBTgFdAWgBUgFdAU4BTwFpAWoBTwFOAWkBUAFqAWsBUAFPAWoBUQFQAWsBTQFrAWwBTQFsAW0BTQFRAWsBNwFNAW0BNwE2AU0BOAFtAW4BOAE3AW0BcAFuAW8BcAE4AW4BegE4AXABOQF2AXUBOQF3AXYBOQF4AXcBOQF5AXgBOQF6AXkBOQE4AXoBOgFyAXEBOgFzAXIBOgF0AXMBOgF1AXQBOgE5AXUBOwF9AXwBOwFxAX0BOwE6AXEBPAF8AXsBPAF7AX4BPAE7AXwBfwE8AX4BPQF/AYABPQE8AX8BgQE9AYABPgGBAYIBPgE9AYEBgwE+AYIBhAE+AYMBPwGEAYUBPwE+AYQBhgE/AYUBQAE/AYYBhwFAAYYBBwEGAQoBQQFAAYcBiAFBAYcBCAEHAQoBCwEIAQoBQgFBAYgBQgGIAZsBmgFCAZsBmQFCAZoBCQEIAQsBnQEJAQsBDAGdAQsBQwFCAZkBQwGXAZYBQwGYAZcBQwGZAZgBngGdAQwBlQFDAZYBnwGeAQwBoAGfAQwBoQGgAQwBDQGhAQwBDQGiAaEBDQGcAaIBRAFDAZUBRAGRAZABRAGSAZEBRAGTAZIBRAGUAZMBRAGVAZQBRQGLAYoBRQGMAYsBRQGNAYwBRQGOAY0BRQGPAY4BRQGQAY8BRQFEAZABRgENAQ4BRgGKAYkBRgGJAZwBRgGcAQ0BRgFFAYoBRwFGAQ4BSAEOAQ8BSAFHAQ4BSQEPARABSQFIAQ8BSgEQAREBSgFJARABSwFKAREBSwERARIBTAFLARIBTAESARMBMQFMARMBMQETARQBNQFMATEBMgEUARUBMgExARQBMwEVARYBMwEyARUBNAEzARYBNAEWARcBMAEXARgBMAE0ARcBJQEwARgBJQEkATABJgEYARkBJgElARgBJwEZARoBJwEmARkBKAEaARsBKAEnARoBKQEbARwBKQEoARsBKgEcAR0BKgEpARwBKwEdAR4BKwEqAR0BLAEeAR8BLAErAR4BLQEfASABLQEsAR8BLgEgASEBLgEtASABLwEhASIBLwEuASEBIwEvASIB7QEGAc8B7QHPAdAB7gEGAe0B7gHtAdAB7wHTAdQB8AHQAdEB8AHuAdAB8QHvAdQB8QHUAdUB8gHwAdEB8wHVAdYB8wHxAdUB9AHyAdEB9AHRAdIB9QHzAdYB9gHTAe8B9gHSAdMB9gH0AdIB9wHWAdcB9wH1AdYB+AH2Ae8B+QHXAdgB+QH3AdcB+gH4Ae8B+gHvAfEB+wH5AdgB+wHYAdkB+wHZAdoB/AH6AfEB/AHxAfMB/QH7AdoB/QHaAdsB/QHbAdwB/QHcAaMB/gHzAfUB/gH8AfMB/wEKAQYBAAL+AfUBAAL1AfcBAQL/AQYBAQIGAe4BAgIAAvcBAgL3AfkBAwIBAu4BAwLuAfABBAICAvkBBAL5AfsBBQIDAvABBQLwAfIBBgKjAaQBBgL9AaMBBgIEAvsBBgL7Af0BBwIFAvIBBwLyAfQBCAL0AfYBCAIHAvQBCQL2AfgBCQIIAvYBCgL4AfoBCgIJAvgBCwIKAvoBCwL6AfwBDAIKAf8BDQL8Af4BDQILAvwBDgIMAv8BDwINAv4BDwL+AQACEAIOAv8BEAL/AQECEQIAAgICEQIPAgACEgIQAgECEgIBAgMCEwICAgQCEwIRAgICFAISAgMCFAIDAgUCFQIGAqQBFQITAgQCFQIEAgYCFgIFAgcCFgIUAgUCFwIWAgcCFwIHAggCGAIIAgkCGAIXAggCGQILAQoBGQIKAQwCGgIYAgkCGgIJAgoCGwIMAg4CGwIZAgwCHAIKAgsCHAIaAgoCHQIOAhACHQIbAg4CHgILAg0CHgIcAgsCHwIQAhICHwIdAhACIAIeAg0CIAINAg8CIQISAhQCIQIfAhICIgIPAhECIgIgAg8CIwIRAhMCIwIiAhECJAIUAhYCJAIhAhQCJQITAhUCJQKkAaUBJQIVAqQBJQIjAhMCJgIkAhYCJgIWAhcCJwIXAhgCJwImAhcCKAInAhgCKAIYAhoCKQIaAhwCKQIoAhoCKgILARkCKwIcAh4CKwIpAhwCLAIqAhkCLAIZAhsCLQIrAh4CLQIeAiACLQIgAiICLgIsAhsCLgIbAh0CLwItAiICMAIuAh0CMAIdAh8CMQIvAiICMQIiAiMCMgIwAh8CMgIfAiECMwIjAiUCMwIxAiMCMwIlAqUBNAIyAiECNAIhAiQCNQImAicCNQI0AiQCNQIkAiYCNgI1AicCNwInAigCNwI2AicCOAIMAQsBOAILASoCOQIoAikCOQI3AigCOgIqAiwCOgI4AioCOwIpAisCOwI5AikCPAIsAi4CPAI6AiwCPQI7AisCPQIrAi0CPgIuAjACPgI8Ai4CPwItAi8CPwI9Ai0CQAIwAjICQAI+AjACQQIvAjECQQIxAjMCQQI/Ai8CQgIyAjQCQgJAAjICQwKlAaYBQwIzAqUBQwJBAjMCRAJCAjQCRAI0AjUCRQJEAjUCRQI1AjYCRgI2AjcCRgJFAjYCRwI3AjkCRwJGAjcCRwI5AjsCSAIMATgCSQJHAjsCSgI4AjoCSgJIAjgCSwJJAjsCSwI7Aj0CTAJKAjoCTAI6AjwCTQJLAj0CTQI9Aj8CTgJMAjwCTgI8Aj4CTgI+AkACTwJNAj8CTwI/AkECTwJBAkMCUAJOAkACUQJPAkMCUQJDAqYBUgJQAkACUgJAAkICUwJSAkICUwJCAkQCUwJEAkUCVAJTAkUCVQJUAkUCVQJFAkYCVgINAQwBVgIMAUgCVwJVAkYCVwJGAkcCWAJIAkoCWAJWAkgCWQJHAkkCWQJXAkcCWgJYAkoCWgJKAkwCWwJZAkkCWwJJAksCXAJMAk4CXAJaAkwCXQJLAk0CXQJbAksCXgJcAk4CXgJOAlACXwJNAk8CXwJdAk0CYAJQAlICYAJeAlACYQKmAacBYQJRAqYBYQJPAlECYQJfAk8CYgJSAlMCYgJgAlICYwJTAlQCYwJiAlMCZAJUAlUCZAJjAlQCZQJVAlcCZQJXAlkCZQJkAlUCZgINAVYCZwJlAlkCaAJmAlYCaAJWAlgCaQJnAlkCaQJZAlsCagJYAloCagJaAlwCagJoAlgCawJpAlsCawJbAl0CbAJqAlwCbQJrAl0CbQJdAl8CbgJsAlwCbgJcAl4CbgJeAmACbwJtAl8CbwJhAqcBbwJfAmECcAJuAmACcQJwAmACcQJgAmICcgJxAmICcgJiAmMCcgJjAmQCcwJyAmQCdAIOAQ0BdAINAWYCdQJzAmQCdQJkAmUCdgJ0AmYCdgJmAmgCdwJ1AmUCdwJlAmcCeAJ2AmgCeAJoAmoCeQJ3AmcCeQJnAmkCegJqAmwCegJ4AmoCegJsAm4CewJrAm0CewJ5AmkCewJpAmsCfAJ6Am4CfQJ7Am0CfgJuAnACfgJwAnECfgJ8Am4CfwJvAqcBfwKnAagBfwJtAm8CfwJ9Am0CgAJxAnICgAJ+AnECgQKAAnICggJyAnMCggKBAnICgwJzAnUCgwJ1AncCgwKCAnMChAIOAXQChAJ0AnYChQKDAncChgKEAnYChwJ3AnkChwKFAncCiAJ2AngCiAKGAnYCiQJ5AnsCiQKHAnkCigJ4AnoCigKIAngCiwKJAnsCiwJ7An0CjAJ6AnwCjAKKAnoCjQKLAn0CjQJ/AqgBjQJ9An8CjgJ8An4CjgKMAnwCjwKOAn4CjwJ+AoACkAKPAoACkAKAAoECkQKQAoECkQKBAoICkgIPAQ4BkgIOAYQCkwKCAoMCkwKRAoIClAKSAoQClAKEAoYClQKTAoMClQKDAoUClQKFAocClgKUAoYClgKGAogClwKVAocClwKHAokCmAKKAowCmAKWAogCmAKIAooCmQKXAokCmgKYAowCmwKJAosCmwKZAokCmwKLAo0CnAKMAo4CnAKaAowCnQKoAakBnQKNAqgBnQKbAo0CngKOAo8CngKcAo4CnwKPApACnwKeAo8CoAKQApECoAKfApACoQKgApECoQKRApMCogIPAZICowKTApUCowKhApMCpAKSApQCpAKiApICpQKVApcCpQKjApUCpgKUApYCpgKkApQCpwKXApkCpwKlApcCqAKWApgCqAKmApYCqAKYApoCqQKnApkCqQKZApsCqgKoApoCqwKdAqkBqwKbAp0CqwKpApsCrAKaApwCrAKcAp4CrAKqApoCrQKsAp4CrgKtAp4CrgKeAp8CrwKuAp8CrwKfAqACrwKgAqECsAIPAaICsAIQAQ8BsAKiAqQCsQKvAqECsgKwAqQCswKxAqECswKhAqMCtAKyAqQCtAKkAqYCtAKmAqgCtQKzAqMCtQKjAqUCtQKlAqcCtgK0AqgCtwK1AqcCuAK2AqgCuAKoAqoCuAKqAqwCuQK3AqcCuQKnAqkCugK4AqwCuwKpAaoBuwK5AqkCuwKrAqkBuwKpAqsCvAK6AqwCvAKsAq0CvQKtAq4CvQKuAq8CvQK8Aq0CvgK9Aq8CvwKvArECvwKxArMCvwK+Aq8CwAIQAbACwQKzArUCwQK/ArMCwgLAArACwgKwArICwwLBArUCxAKyArQCxALCArICxQK1ArcCxQLDArUCxgK0ArYCxgLEArQCxwLFArcCxwK3ArkCyALGArYCyAK2ArgCyQK7AqoByQK5ArsCyQLHArkCygK4AroCygLIArgCywK6ArwCywLKAroCzAK8Ar0CzALLArwCzQK9Ar4CzQLMAr0CzgIQAcACzgIRARABzwK+Ar8CzwLNAr4C0ALAAsIC0ALCAsQC0ALOAsAC0QK/AsEC0QLPAr8C0gLQAsQC0gLEAsYC0wLBAsMC0wLRAsEC1ALSAsYC1QLTAsMC1QLDAsUC1gLUAsYC1gLGAsgC1gLIAsoC1wLVAsUC1wLFAscC2ALWAsoC2ALKAssC2QKqAasB2QLXAscC2QLJAqoB2QLHAskC2gLYAssC2wLLAswC2wLMAs0C2wLaAssC3ALbAs0C3QLNAs8C3QLcAs0C3gIRAc4C3wLdAs8C3wLPAtEC3wLRAtMC4ALeAs4C4ALOAtAC4QLfAtMC4gLQAtIC4gLgAtAC4wLTAtUC4wLhAtMC5ALSAtQC5ALiAtIC5QLVAtcC5QLXAtkC5QLjAtUC5gLUAtYC5gLWAtgC5gLkAtQC5wLlAtkC5wLZAqsB6ALmAtgC6QLYAtoC6QLoAtgC6gLaAtsC6gLbAtwC6gLpAtoC6wLqAtwC7AIRAd4C7AISAREB7QLcAt0C7QLrAtwC7gLeAuAC7gLsAt4C7wLtAt0C7wLdAt8C8ALgAuIC8ALuAuAC8QLfAuEC8QLvAt8C8gLiAuQC8gLwAuIC8wLhAuMC8wLxAuEC9ALkAuYC9ALyAuQC9QLzAuMC9QLjAuUC9gLmAugC9gL0AuYC9wKrAawB9wL1AuUC9wLnAqsB9wLlAucC+ALoAukC+AL2AugC+QL4AukC+QLpAuoC+gL5AuoC+gLqAusC+wL6AusC+wLtAu8C+wLrAu0C/AISAewC/ALsAu4C/QL7Au8C/QLvAvEC/gL8Au4C/wL9AvECAAP+Au4CAAPuAvACAQPxAvMCAQP/AvECAgMAA/ACAgPwAvICAwPzAvUCAwMBA/MCBAPyAvQCBAMCA/ICBQP3AqwBBQP1AvcCBQMDA/UCBgP0AvYCBgMEA/QCBwP2AvgCBwMGA/YCCAP4AvkCCAMHA/gCCAP5AvoCCQMIA/oCCgP8Av4CCgMSAfwCCgMTARIBCwP7Av0CCwP6AvsCCwMJA/oCDAMKA/4CDAP+AgADDQMLA/0CDgMMAwADDwP9Av8CDwMNA/0CEAMAAwIDEAMOAwADEQP/AgEDEQMBAwMDEQMPA/8CEgMCAwQDEgMQAwIDEwMRAwMDEwMDAwUDFAMEAwYDFAMGAwcDFAMSAwQDFQMTAwUDFQOsAa0BFQMFA6wBFgMUAwcDFwMWAwcDFwMHAwgDGAMIAwkDGAMJAwsDGAMXAwgDGQMTAQoDGQMKAwwDGgMYAwsDGwMaAwsDGwMLAw0DHAMZAwwDHQMbAw0DHQMNAw8DHgMcAwwDHgMMAw4DHwMPAxEDHwMdAw8DHwMRAxMDIAMeAw4DIAMQAxIDIAMOAxADIQMfAxMDIgMgAxIDIwMTAxUDIwMVA60BIwMhAxMDJAMiAxIDJAMSAxQDJQMUAxYDJQMkAxQDJgMWAxcDJgMlAxYDJwMmAxcDJwMXAxgDKAMUARMBKAMTARkDKQMYAxoDKQMnAxgDKgMZAxwDKgMoAxkDKwMaAxsDKwMpAxoDLAMqAxwDLAMcAx4DLQMbAx0DLQMrAxsDLgMeAyADLgMsAx4DLwMdAx8DLwMtAx0DMAMgAyIDMAMuAyADMQMfAyEDMQMvAx8DMgMiAyQDMgMwAyIDMwOtAa4BMwMjA60BMwMhAyMDMwMxAyEDNAMkAyUDNAMyAyQDNQMmAycDNQMlAyYDNQM0AyUDNgM1AycDNgMnAykDNwMUASgDOAM2AykDOQMoAyoDOQM3AygDOgM4AykDOgMpAysDOwMsAy4DOwMqAywDOwM5AyoDPAM6AysDPAMrAy0DPQM7Ay4DPgM8Ay0DPgMtAy8DPwM9Ay4DPwMuAzADQAM+Ay8DQAMvAzEDQQMxAzMDQQNAAzEDQQMzA64BQgM/AzADQgMwAzIDQwNCAzIDQwMyAzQDRAM0AzUDRANDAzQDRQM1AzYDRQM2AzgDRQNEAzUDRgMVARQBRgMUATcDRwM4AzoDRwNFAzgDSAM3AzkDSANGAzcDSQNHAzoDSgM5AzsDSgM7Az0DSgNIAzkDSwM8Az4DSwM6AzwDSwNJAzoDTANKAz0DTQNLAz4DTQM+A0ADTgM9Az8DTgNMAz0DTwNNA0ADUAM/A0IDUANOAz8DUQOuAa8BUQNBA64BUQNAA0EDUQNPA0ADUgNCA0MDUgNQA0IDUwNDA0QDUwNSA0MDVANEA0UDVANTA0QDVQMVAUYDVgNFA0cDVgNUA0UDVwNGA0gDVwNVA0YDWANHA0kDWANWA0cDWQNXA0gDWQNIA0oDWgNYA0kDWgNJA0sDWwNZA0oDWwNKA0wDXANaA0sDXANLA00DXANNA08DXQNbA0wDXQNMA04DXgNcA08DXwNdA04DXwNOA1ADYANeA08DYANRA68BYANPA1EDYQNfA1ADYQNQA1IDYQNSA1MDYgNhA1MDYwNUA1YDYwNiA1MDYwNTA1QDZAMWARUBZAMVAVUDZQNjA1YDZgNVA1cDZgNkA1UDZwNlA1YDZwNWA1gDaANXA1kDaANmA1cDaQNYA1oDaQNnA1gDagNZA1sDagNbA10DagNoA1kDawNaA1wDawNpA1oDbANqA10DbQNcA14DbQNrA1wDbgNsA10DbgNdA18DbwNgA68BbwNeA2ADbwOvAbABbwNtA14DcANfA2EDcANuA18DcQNwA2EDcQNhA2IDcgNiA2MDcgNxA2IDcwMWAWQDdANjA2UDdANyA2MDdQNkA2YDdQNzA2QDdgNlA2cDdgN0A2UDdgNnA2kDdwN1A2YDdwNmA2gDdwNoA2oDeAN2A2kDeQN3A2oDegN4A2kDegNpA2sDewN5A2oDewNqA2wDfAN6A2sDfANrA20DfANtA28DfQN7A2wDfQNsA24DfgN8A28DfgNvA7ABfwN9A24DfwNuA3ADgAN/A3ADgANwA3EDgQOAA3EDgQNxA3IDggMWAXMDggNzA3UDggMXARYBgwOBA3IDgwNyA3QDhAOCA3UDhQODA3QDhQN0A3YDhgOEA3UDhgN1A3cDhwN2A3gDhwOFA3YDiAN3A3kDiAOGA3cDiQOHA3gDiQN4A3oDigOJA3oDigN6A3wDiwN5A3sDiwOIA3kDjAOwAbEBjAN8A34DjAN+A7ABjAOKA3wDjQN7A30DjQN9A38DjQOLA3sDjgONA38DjwN/A4ADjwOOA38DkAOAA4EDkAOPA4ADkQMXAYIDkQOCA4QDkgOBA4MDkgOQA4EDkwORA4QDlAODA4UDlAOSA4MDlQOTA4QDlQOEA4YDlgOFA4cDlgOUA4UDlwOGA4gDlwOVA4YDmAOHA4kDmAOWA4cDmQOIA4sDmQOXA4gDmgOYA4kDmgOJA4oDmgOKA4wDmwOZA4sDmwOLA40DnAOaA4wDnAOMA7EBnQObA40DnQONA44DngOdA44DngOOA48DnwOeA48DnwOPA5ADnwOQA5IDoAOfA5IDoQMXAZEDoQORA5MDoQMYARcBogOgA5IDogOSA5QDogOUA5YDowOhA5MDpAOiA5YDpQOjA5MDpQOTA5UDpgOkA5YDpgOWA5gDpwOXA5kDpwOlA5UDpwOVA5cDqAOmA5gDqAOYA5oDqQOnA5kDqgOcA7EBqgOxAbIBqgOoA5oDqgOaA5wDqwOZA5sDqwOpA5kDrAObA50DrAOrA5sDrQOeA58DrQOdA54DrQOsA50DrgOtA58DrwOhA6MDrwMYAaEDsAOfA6ADsAOgA6IDsAOuA58DsQOvA6MDsgOwA6IDswOxA6MDswOjA6UDtAOiA6QDtAOyA6IDtQOlA6cDtQOzA6UDtgO0A6QDtgOkA6YDtwOnA6kDtwO1A6cDuAOmA6gDuAOoA6oDuAO2A6YDuQOpA6sDuQO3A6kDugOqA7IBugO4A6oDuwOrA6wDuwO5A6sDvAOsA60DvAO7A6wDvQO8A60DvQOtA64DvQOuA7ADvgO9A7ADvwMYAa8DvwMZARgBwAOwA7IDwAO+A7ADwQOvA7EDwQO/A68DwgPAA7IDwgOyA7QDwwPBA7EDwwOxA7MDxAPCA7QDxAO0A7YDxQPDA7MDxQOzA7UDxgPEA7YDxgO2A7gDxwPFA7UDxwO1A7cDyAO4A7oDyAOyAbMByAPGA7gDyAO6A7IByQO3A7kDyQPHA7cDygPJA7kDygO5A7sDywO7A7wDywPKA7sDzAPLA7wDzAO8A70DzQMZAb8DzgPMA70DzgO9A74DzwO/A8EDzwPNA78D0APAA8ID0APOA74D0AO+A8AD0QPPA8ED0QPDA8UD0QPBA8MD0gPQA8ID0wPFA8cD0wPRA8UD1APCA8QD1APSA8ID1QPTA8cD1gPEA8YD1gPUA8QD1wPHA8kD1wPJA8oD1wPVA8cD2APGA8gD2APIA7MB2APWA8YD2QPXA8oD2gPKA8sD2gPLA8wD2gPZA8oD2wPaA8wD3APMA84D3APbA8wD3QMZAc0D3QMaARkB3gPOA9AD3gPQA9ID3gPcA84D3wPNA88D3wPdA80D4APeA9ID4APSA9QD4QPPA9ED4QPfA88D4gPgA9QD4wPRA9MD4wPhA9ED5APiA9QD5APUA9YD5APWA9gD5QPjA9MD5QPTA9UD5gPkA9gD5gPYA7MB5gOzAbQB5wPlA9UD5wPXA9kD5wPVA9cD6APnA9kD6QPoA9kD6QPZA9oD6gPaA9sD6gPpA9oD6wMaAd0D6wPdA98D7APbA9wD7APqA9sD7QPrA98D7gPcA94D7gPsA9wD7wPfA+ED7wPtA98D8APuA94D8APeA+AD8QPjA+UD8QPvA+ED8QPhA+MD8gPgA+ID8gPwA+AD8wPxA+UD9APiA+QD9APkA+YD9APyA+ID9QPzA+UD9QPlA+cD9gPmA7QB9gP0A+YD9wPnA+gD9wP1A+cD+APoA+kD+AP3A+gD+QPpA+oD+QPqA+wD+QP4A+kD+gP5A+wD+wPrA+0D+wMaAesD+wMbARoB/AP6A+wD/APsA+4D/APuA/AD/QP7A+0D/gP8A/AD/wP9A+0D/wPtA+8DAATwA/IDAATyA/QDAAT+A/ADAQT/A+8DAQTvA/EDAgQABPQDAwTxA/MDAwQBBPEDBAQCBPQDBAS0AbUBBAT2A7QBBAT0A/YDBQTzA/UDBQQDBPMDBgQFBPUDBgT3A/gDBgT1A/cDBwQGBPgDCAQHBPgDCAT4A/kDCAT5A/oDCQQbAfsDCgQIBPoDCgT6A/wDCwQJBPsDCwT7A/0DDAQKBPwDDQQLBP0DDQT9A/8DDgT8A/4DDgT+AwAEDgQMBPwDDwT/AwEEDwQNBP8DEAQOBAAEEQQBBAMEEQQPBAEEEgQABAIEEgQCBAQEEgQQBAAEEwQDBAUEEwQRBAMEFAQEBLUBFAQSBAQEFQQFBAYEFQQGBAcEFQQTBAUEFgQVBAcEFgQHBAgEFwQWBAgEGAQIBAoEGAQXBAgEGQQbAQkEGQQcARsBGgQKBAwEGgQYBAoEGwQJBAsEGwQZBAkEHAQMBA4EHAQOBBAEHAQaBAwEHQQbBAsEHQQLBA0EHgQcBBAEHwQNBA8EHwQdBA0EIAQSBBQEIAQQBBIEIAQeBBAEIQQPBBEEIQQfBA8EIgS1AbYBIgQUBLUBIgQgBBQEIwQRBBMEIwQhBBEEJAQjBBMEJAQTBBUEJQQkBBUEJQQVBBYEJgQlBBYEJgQWBBcEJwQcARkEKAQmBBcEKAQXBBgEKQQnBBkEKQQZBBsEKQQbBB0EKgQoBBgEKgQYBBoEKgQaBBwEKwQpBB0EKwQdBB8ELAQqBBwELQQrBB8ELgQcBB4ELgQsBBwELwQtBB8ELwQfBCEEMAQeBCAEMAQuBB4EMQQvBCEEMQQhBCMEMgQgBCIEMgQwBCAEMgQiBLYBMwQjBCQEMwQkBCUEMwQxBCMENAQzBCUENQQlBCYENQQ0BCUENgQmBCgENgQ1BCYENwQcAScENwQdARwBOAQqBCwEOAQoBCoEOAQ2BCgEOQQ3BCcEOQQnBCkEOgQsBC4EOgQ4BCwEOwQpBCsEOwQ5BCkEPAQ6BC4EPQQrBC0EPQQ7BCsEPgQuBDAEPgQwBDIEPgQ8BC4EPwQtBC8EPwQ9BC0EQAS2AbcBQAQyBLYBQAQ+BDIEQQQ/BC8EQQQvBDEEQgRBBDEEQgQxBDMEQwQzBDQEQwRCBDMERARDBDQERAQ0BDUERQQdATcERgREBDUERgQ1BDYERwRFBDcERwQ3BDkERwQ5BDsESARGBDYESAQ2BDgESQRHBDsESgRIBDgESgQ4BDoESgQ6BDwESwRJBDsESwQ7BD0ETARKBDwETQQ9BD8ETQRLBD0ETQQ/BEEETgRMBDwETgQ8BD4ETwRNBEEEUAQ+BEAEUAROBD4EUARABLcBUQRBBEIEUQRPBEEEUgRCBEMEUgRRBEIEUwRDBEQEUwREBEYEUwRSBEMEVARGBEgEVARTBEYEVQQdAUUEVQRFBEcEVQQeAR0BVgRIBEoEVgRUBEgEVwRVBEcEWARWBEoEWQRXBEcEWQRHBEkEWgRYBEoEWgRKBEwEWgRMBE4EWwRJBEsEWwRZBEkEXAROBFAEXARaBE4EXQRNBE8EXQRLBE0EXQRbBEsEXgS3AbgBXgRQBLcBXgRcBFAEXwRdBE8EYARPBFEEYARfBE8EYQRSBFMEYQRgBFEEYQRRBFIEYgRhBFMEYwQeAVUEZARTBFQEZARiBFMEZQRVBFcEZQRjBFUEZgRUBFYEZgRkBFQEZwRlBFcEZwRXBFkEaARmBFYEaARWBFgEaQRnBFkEaQRZBFsEagRoBFgEagRYBFoEawRpBFsEawRbBF0EbARqBFoEbARaBFwEbARcBF4EbQRrBF0EbQRdBF8EbgRsBF4EbgReBLgBbwRtBF8EbwRfBGAEcARvBGAEcARgBGEEcQRwBGEEcQRhBGIEcgRiBGQEcgRxBGIEcwQeAWMEcwQfAR4BdARkBGYEdARyBGQEdQRjBGUEdQRzBGMEdQRlBGcEdgRmBGgEdgR0BGYEdwR1BGcEeAR2BGgEeARoBGoEeQRnBGkEeQR3BGcEegRsBG4EegRqBGwEegR4BGoEewR5BGkEewRpBGsEfAS4AbkBfARuBLgBfAR6BG4EfQRtBG8EfQRrBG0EfQR7BGsEfgR9BG8EfwRvBHAEfwRwBHEEfwR+BG8EgAQfAXMEgQRxBHIEgQR/BHEEggRzBHUEggSABHMEgwSBBHIEhARyBHQEhASDBHIEhAR0BHYEhQR1BHcEhQSCBHUEhgR3BHkEhgR5BHsEhgSFBHcEhwSEBHYEiASHBHYEiAR2BHgEiAR4BHoEiQSGBHsEigSIBHoEiwSJBHsEiwR7BH0EjASKBHoEjAR8BLkBjAR6BHwEjQSLBH0EjQR9BH4EjgSNBH4EjgR+BH8EjgR/BIEEjwSOBIEEkASPBIEEkASBBIMEkQQgAR8BkQQfAYAEkgSQBIMEkgSDBIQEkwSRBIAEkwSABIIElASSBIQElASEBIcElQSCBIUElQSFBIYElQSTBIIElgSHBIgElgSUBIcElwSVBIYEmASIBIoEmASKBIwEmASWBIgEmQSGBIkEmQSXBIYEmgSYBIwEmgS5AboBmgSMBLkBmwSJBIsEmwSZBIkEnASLBI0EnASbBIsEnQSNBI4EnQScBI0EngQgAZEEnwSOBI8EnwSdBI4EoASRBJMEoASeBJEEoQSfBI8EoQSPBJAEogSTBJUEogSgBJMEogSVBJcEowShBJAEowSQBJIEpASiBJcEpQSSBJQEpQSjBJIEpgSZBJsEpgSXBJkEpgSkBJcEpwSUBJYEpwSWBJgEpwSlBJQEqASmBJsEqQSnBJgEqgSYBJoEqgSaBLoBqgSpBJgEqwSbBJwEqwScBJ0EqwSoBJsErASrBJ0ErQSfBKEErQSdBJ8ErQSsBJ0ErgStBKEErwQgAZ4ErwQhASABsASuBKEEsAShBKMEsQSvBJ4EsQSeBKAEsgSjBKUEsgSwBKMEsgSlBKcEswSxBKAEswSgBKIEtASyBKcEtQSzBKIEtQSiBKQEtgSpBKoEtgS0BKcEtgSnBKkEtwSkBKYEtwSmBKgEtwS1BKQEuASqBLoBuAS6AbsBuAS2BKoEuQS3BKgEugSoBKsEugS5BKgEuwSrBKwEuwS6BKsEvASvBLEEvAQhAa8EvQSsBK0EvQS7BKwEvgS8BLEEvwS9BK0EvwStBK4EwASxBLMEwAS+BLEEwQSwBLIEwQSuBLAEwQS/BK4EwgSzBLUEwgTABLMEwwTBBLIExAS1BLcExAS3BLkExATCBLUExQSyBLQExQTDBLIExgTEBLkExwS0BLYExwTFBLQEyAS5BLoEyATGBLkEyQS4BLsByQS2BLgEyQTHBLYEygS6BLsEygS7BL0EygTIBLoEywTKBL0EzATLBL0EzAS9BL8EzQQhAbwEzQQiASEBzgTMBL8EzgS/BMEEzgTBBMMEzwTNBLwEzwS8BL4E0ATOBMME0QTPBL4E0QS+BMAE0QTABMIE0gTQBMME0gTDBMUE0wTRBMIE1ATFBMcE1ATHBMkE1ATSBMUE1QTTBMIE1QTCBMQE1gTJBLsB1gS7AbwB1gTUBMkE1wTGBMgE1wTVBMQE1wTEBMYE2ATXBMgE2QTIBMoE2QTYBMgE2gQiAc0E2wTZBMoE2wTKBMsE3ATNBM8E3ATaBM0E3QTLBMwE3QTbBMsE3gTcBM8E3gTPBNEE3wTMBM4E3wTOBNAE3wTdBMwE4ATRBNME4ATeBNEE4QTfBNAE4gTTBNUE4gTgBNME4wTQBNIE4wTSBNQE4wThBNAE5ATVBNcE5ATiBNUE5QTjBNQE5QTUBNYE5gTXBNgE5gTYBNkE5gTkBNcE5wTWBLwB5wTlBNYE6ATmBNkE6QTZBNsE6QToBNkE6gTbBN0E6gTpBNsE6wQiAdoE6wReASIB6wTaBNwE7ATqBN0E7ATdBN8E7QTcBN4E7QTrBNwE7gTsBN8E7gTfBOEE7wTtBN4E8ATuBOEE8AThBOME8QTvBN4E8QTeBOAE8gTwBOME8gTjBOUE8wS8Ab0B8wTyBOUE8wTnBLwB8wTlBOcE9ATgBOIE9ATxBOAE9QT0BOIE9QTiBOQE9gT1BOQE9gTmBOgE9gTkBOYE9wReAesE+AT2BOgE+QT3BOsE+QTrBO0E+gToBOkE+gT4BOgE+gTpBOoE+wTtBO8E+wT5BO0E/AT6BOoE/QTvBPEE/QT7BO8E/QTxBPQE/gTqBOwE/gT8BOoE/wT9BPQEAAXsBO4EAAX+BOwEAQX0BPUEAQX/BPQEAgXuBPAEAgUABe4EAwXwBPIEAwUCBfAEBAX1BPYEBAUBBfUEBQXyBPMEBQXzBL0BBQUDBfIEBgX2BPgEBgUEBfYEBwX4BPoEBwX6BPwEBwUGBfgECAUHBfwECQX8BP4ECQUIBfwECgX3BPkECgVeAfcECgVfAV4BCwX+BAAFCwUJBf4EDAUKBfkEDQUABQIFDQULBQAFDgX5BPsEDgUMBfkEDwUNBQIFDwUCBQMFEAUOBfsEEAX7BP0EEQW9Ab4BEQUFBb0BEQUDBQUFEQUPBQMFEgUQBf0EEgX9BP8EEwUSBf8EEwX/BAEFFAUTBQEFFAUBBQQFFQVfAQoFFgUUBQQFFgUEBQYFFwUKBQwFFwUMBQ4FFwUVBQoFGAUWBQYFGAUGBQcFGAUHBQgFGQUXBQ4FGgUYBQgFGgUIBQkFGwUQBRIFGwUZBQ4FGwUOBRAFHAUaBQkFHQUbBRIFHgUJBQsFHgULBQ0FHgUcBQkFHwUdBRIFHwUSBRMFIAUNBQ8FIAUeBQ0FIQUTBRQFIQUUBRYFIQUfBRMFIgUgBQ8FIwUhBRYFJAUiBQ8FJAUPBREFJAURBb4BJQUWBRgFJQUjBRYFJgUYBRoFJgUlBRgFJwUmBRoFJwUaBRwFKAUcBR4FKAUnBRwFKQVfARUFKQVgAV8BKgUoBR4FKgUeBSAFKwUVBRcFKwUpBRUFLAUqBSAFLAUgBSIFLAUiBSQFLQUXBRkFLQUrBRcFLgUsBSQFLgW+Ab8BLgUkBb4BLwUbBR0FLwUZBRsFLwUtBRkFMAUvBR0FMQUwBR0FMQUdBR8FMQUfBSEFMgVgASkFMwUxBSEFNAUpBSsFNAUyBSkFNQUzBSEFNQUhBSMFNgU0BSsFNgUrBS0FNwU1BSMFNwUjBSUFNwUlBSYFOAUtBS8FOAU2BS0FOQU3BSYFOgUvBTAFOgU4BS8FOwU5BSYFOwUmBScFPAUwBTEFPAU6BTAFPQU7BScFPQUnBSgFPgUxBTMFPgUzBTUFPgU8BTEFPwUqBSwFPwU9BSgFPwUoBSoFQAU+BTUFQQU/BSwFQgU1BTcFQgVABTUFQwUsBS4FQwUuBb8BQwVBBSwFRAU3BTkFRAVCBTcFRAU5BTsFRQVEBTsFRgU7BT0FRgVFBTsFRwU9BT8FRwVGBT0FSAVgATIFSAUyBTQFSAVhAWABSQU/BUEFSQVHBT8FSgU0BTYFSgVIBTQFSwW/AcABSwVDBb8BSwVBBUMFSwVJBUEFTAVKBTYFTQU2BTgFTQVMBTYFTgVNBTgFTgU4BToFTwVhAUgFUAU6BTwFUAVOBToFUQVPBUgFUQVIBUoFUgVQBTwFUgU8BT4FUgU+BUAFUwVKBUwFUwVRBUoFVAVSBUAFVQVTBUwFVQVMBU0FVgVUBUAFVgVABUIFVwVVBU0FVwVNBU4FWAVCBUQFWAVWBUIFWQVXBU4FWQVOBVAFWgVYBUQFWgVEBUUFWwVQBVIFWwVZBVAFXAVaBUUFXAVFBUYFXAVGBUcFXQVbBVIFXQVSBVQFXgVcBUcFXwVUBVYFXwVdBVQFYAVeBUcFYAVHBUkFYQVWBVgFYQVYBVoFYQVfBVYFYgVgBUkFYgVLBcABYgVJBUsFYwVhBVoFZAVaBVwFZAVjBVoFZQVcBV4FZQVkBVwFZgVeBWAFZgVlBV4FZwVhAU8FZwViAWEBaAXAAcEBaAViBcABaAVgBWIFaAVmBWAFaQVRBVMFaQVnBU8FaQVPBVEFagVpBVMFawVTBVUFawVqBVMFbAVnBWkFbAViAWcFbQVrBVUFbQVVBVcFbgVsBWkFbwVXBVkFbwVtBVcFcAVpBWoFcAVuBWkFcQVbBV0FcQVZBVsFcQVvBVkFcgVqBWsFcgVwBWoFcwVxBV0FdAVtBW8FdAVrBW0FdAVyBWsFdQVzBV0FdQVdBV8FdQVfBWEFdgV0BW8FdwV1BWEFdwVhBWMFeAVvBXEFeAV2BW8FeQV3BWMFegVxBXMFegV4BXEFewV5BWMFewVjBWQFfAV1BXcFfAVzBXUFfAV6BXMFfQV7BWQFfQVkBWUFfQVlBWYFfgV8BXcFfwV9BWYFgAV3BXkFgAV+BXcFgQV/BWYFgQVoBcEBgQVmBWgFggV5BXsFggWABXkFgwV7BX0FgwWCBXsFhAV9BX8FhAWDBX0FhQXBAcIBhQWBBcEBhQV/BYEFhQWEBX8FhgVjAWIBhgViAWwFhwVuBXAFhwVjAYYFhwWGBWwFhwVsBW4FiAWHBXAFiAVjAYcFiQVwBXIFiQVyBXQFiQWIBXAFiQVjAYgFigVjAYkFigWJBXQFiwV0BXYFiwWKBXQFiwVjAYoFjAV2BXgFjAV4BXoFjAWLBXYFjQWMBXoFjgV6BXwFjgWNBXoFjwV8BX4FjwWOBXwFkAV+BYAFkAWPBX4FkQWABYIFkQWQBYAFkgWCBYMFkgWDBYQFkgWRBYIFkwWSBYQFlAWTBYQFlAWFBcIBlAWEBYUFlQVkAWMBlgVkAZUFlgWVBWMBlwVkAZYFlwWWBWMBmAVkAZcFmAWXBWMBmQVkAZgFmQVjAYsFmQWYBWMBmgWZBYsFmgWLBYwFmwWMBY0FmwWaBYwFnAWbBY0FnAWNBY4FnAWOBY8FnQWcBY8FnQWPBZAFngWdBZAFnwWeBZAFnwWQBZEFoAWfBZEFoAWRBZIFoQWgBZIFoQWSBZMFoQWTBZQFogWUBcIBogXCAcMBogWhBZQFowVlAWQBpAVlAaMFpAWjBWQBpQVlAaQFpQWkBWQBpgVlAaUFpgWlBWQBpwWmBWQBqAWnBWQBqAVkAZkFqQWZBZoFqQWoBZkFqgWaBZsFqgWpBZoFqwWbBZwFqwWqBZsFrAWcBZ0FrAWrBZwFrQWdBZ4FrQWsBZ0FrgWeBZ8FrgWtBZ4FrwWfBaAFrwWuBZ8FsAWgBaEFsAWhBaIFsAWvBaAFsQXDAcQBsQWiBcMBsQWwBaIFsgVmAWUBswVmAbIFswWyBWUBtAWzBWUBtQVlAaYFtQW0BWUBtgW1BaYFtgWmBacFtwW2BacFtwWnBagFuAW3BagFuAWoBakFuAWpBaoFuQW4BaoFugW5BaoFugWqBasFuwW6BasFuwWsBa0FuwWrBawFvAW7Ba0FvQW8Ba0FvQWtBa4FvgW9Ba4FvgWuBa8FvgWvBbAFvwW+BbAFwAXEAcUBwAW/BbAFwAWxBcQBwAWwBbEFwQVnAWYBwgXBBWYBwgVmAbMFwwXCBbMFwwWzBbQFxAXDBbQFxAW0BbUFxQXEBbUFxQW1BbYFxgW2BbcFxgXFBbYFxwW3BbgFxwW4BbkFxwXGBbcFyAXHBbkFyQW5BboFyQW6BbsFyQXIBbkFygXJBbsFywW7BbwFywXKBbsFzAW8Bb0FzAXLBbwFzQW9Bb4FzQW+Bb8FzQXMBb0FzgXNBb8FzwXFAcYBzwXABcUBzwW/BcAFzwXGAc4FzwXOBb8F0AVnAcEF0AXBBcIF0AVoAWcB0AVpAWgB0QXQBcIF0gXCBcMF0gXRBcIF0wXDBcQF0wXEBcUF0wXSBcMF1AXTBcUF1QXFBcYF1QXUBcUF1gXGBccF1gXVBcYF1wXWBccF1wXHBcgF2AXIBckF2AXXBcgF2QXYBckF2QXJBcoF2gXZBcoF2gXKBcsF2gXLBcwF2wXaBcwF3AXHAdsF3AXMBc0F3AXNBc4F3AXbBcwF3QXHAdwF3QXcBc4F3QXOBcYB3gXHAd0F3gXdBcYB3gXGAccB3wVpAdAF4AXfBdAF4AXQBdEF4QXgBdEF4QXRBdIF4QXSBdMF4gXhBdMF4wXUBdUF4wXiBdMF4wXTBdQF5AXjBdUF5QXVBdYF5QXkBdUF5gXWBdcF5gXXBdgF5gXlBdYF5wXmBdgF6AXYBdkF6AXZBdoF6AXnBdgF6QXoBdoF6gXaBdsF6gXbBccB6gXpBdoF6gXIAekF6wXqBccB6wXIAeoF7AXIAesF7AXrBccB7QXHAcgB7QXIAewF7QXsBccB7gVpAd8F7gVqAWkB7gVrAWoB7wXfBeAF7wXuBd8F8AXvBeAF8AXgBeEF8QXhBeIF8QXwBeEF8gXiBeMF8gXxBeIF8wXjBeQF8wXyBeMF9AXkBeUF9AXzBeQF9QXlBeYF9QX0BeUF9gXmBecF9gX1BeYF9wXnBegF9wX2BecF+AXpBcgB+AXoBekF+AX3BegF+AXJAfcF+QXJAfgF+QX4BcgB+gXJAfkF+gX5BcgB+wXJAfoF+wX6BcgB/AXJAfsF/AX7BcgB/AXIAckB/QXuBe8F/QVrAe4F/gX9Be8F/wX+Be8F/wXwBfEF/wXvBfAFAAb/BfEFAAbxBfIFAQZrAf0FAQZsAWsBAgYABvIFAgbyBfMFAwb9Bf4FAwYBBv0FBAYCBvMFBQb+Bf8FBQYDBv4FBgYEBvMFBgbzBfQFBwb/BQAGBwYFBv8FBwYABgIGCAb1BfYFCAYGBvQFCAb0BfUFCQYCBgQGCQYHBgIGCgYIBvYFCwYEBgYGCwYJBgQGDAb2BfcFDAYKBvYFDAb3BckBDQYLBgYGDgYMBskBDwYNBgYGDwYIBgoGDwYGBggGEAYOBskBEQYPBgoGEgYQBskBEwYKBgwGEwYRBgoGFAYSBskBFQYTBgwGFQYMBg4GFgbJAcoBFgYUBskBFwYOBhAGFwYVBg4GGAYQBhIGGAYXBhAGGQYSBhQGGQYYBhIGGgZsAQEGGwYZBhQGGwYWBsoBGwYUBhYGHAYBBgMGHAYaBgEGHQYcBgMGHQYDBgUGHgYFBgcGHgYdBgUGHwYeBgcGHwYHBgkGIAZsARoGIAYaBhwGIAZtAWwBIQYJBgsGIQYfBgkGIgYgBhwGIwYhBgsGIwYLBg0GJAYcBh0GJAYiBhwGJAYdBh4GJQYNBg8GJQYjBg0GJgYkBh4GJwYlBg8GJwYPBhEGKAYfBiEGKAYeBh8GKAYmBh4GKQYnBhEGKQYRBhMGKgYoBiEGKwYpBhMGKwYTBhUGLAYhBiMGLAYqBiEGLQYrBhUGLQYVBhcGLgYsBiMGLgYlBicGLgYjBiUGLwYXBhgGLwYtBhcGMAYuBicGMQYYBhkGMQYvBhgGMgYnBikGMgYwBicGMwYZBhsGMwYbBsoBMwbKAcsBMwYxBhkGNAYpBisGNAYyBikGNQYrBi0GNQYtBi8GNQY0BisGNgY1Bi8GNwZtASAGOAYvBjEGOAYxBjMGOAY2Bi8GOQYgBiIGOQY3BiAGOgYzBssBOgY4BjMGOwY5BiIGOwYiBiQGPAY7BiQGPAYkBiYGPQYmBigGPQY8BiYGPgYoBioGPgY9BigGPwY3BjkGPwZtATcGPwZuAW0BQAYqBiwGQAY+BioGQQY/BjkGQgZABiwGQgYsBi4GQwZBBjkGQwY5BjsGRAZCBi4GRAYuBjAGRQZDBjsGRQY7BjwGRQY8Bj0GRgYwBjIGRgZEBjAGRwZFBj0GSAZGBjIGSAYyBjQGSQY9Bj4GSQZHBj0GSgZIBjQGSgY0BjUGSwY+BkAGSwZJBj4GTAZKBjUGTAY1BjYGTQZABkIGTQZLBkAGTQZCBkQGTgZMBjYGTgY2BjgGTwZNBkQGUAY6BssBUAY4BjoGUAZOBjgGUAbLAcwBUQZPBkQGUQZEBkYGUgZGBkgGUgZRBkYGUwZIBkoGUwZKBkwGUwZSBkgGVAZuAT8GVQZTBkwGVgZUBj8GVgY/BkEGVwZMBk4GVwZOBlAGVwZVBkwGWAZWBkEGWAZBBkMGWQZQBswBWQZXBlAGWgZYBkMGWgZDBkUGWwZFBkcGWwZaBkUGWwZHBkkGXAZbBkkGXQZJBksGXQZcBkkGXgZvAW4BXgZuAVQGXwZLBk0GXwZdBksGYAZUBlYGYAZeBlQGYQZfBk0GYQZNBk8GYgZgBlYGYgZYBloGYgZWBlgGYwZPBlEGYwZhBk8GZAZiBloGZQZjBlEGZQZRBlIGZgZkBloGZgZaBlsGZgZbBlwGZwZlBlIGZwZSBlMGaAZmBlwGaAZcBl0GaQZnBlMGaQZTBlUGagZoBl0GawZpBlUGawZVBlcGawZXBlkGbAZfBmEGbAZqBl0GbAZdBl8GbQbMAc0BbQZrBlkGbQZZBswBbgZsBmEGbwZhBmMGbwZjBmUGbwZuBmEGcAZvBmUG3QFvAV4GcQZlBmcGcQZwBmUGcgbeAd0BcgZeBmAGcgbdAV4GcwZpBmsGcwZnBmkGcwZxBmcGdAbfAd4BdAZyBmAGdAbeAXIGdAZgBmIGdQZzBmsGdgbgAd8BdgZiBmQGdgbfAXQGdgZ0BmIGdwZtBs0BdwZrBm0GdwZ1BmsGeAbhAeABeAZkBmYGeAZ2BmQGeAbgAXYGeQbiAeEBeQZmBmgGeQZoBmoGeQbhAXgGeQZ4BmYGegbjAeIBegbiAXkGegZ5BmoGewbkAeMBewZqBmwGewbjAXoGewZ6BmoGfAblAeQBfAZsBm4GfAZ7BmwGfAbkAXsGfQblAXwGfQbmAeUBfQZuBm8GfQZ8Bm4GfgbmAX0GfgbnAeYBfgZvBnAGfgZ9Bm8GfwbnAX4GfwZ+BnAGfwZwBnEGfwZxBnMGgAZ/BnMGgAbnAX8GgQaABnMGgQZzBnUGggaBBnUGggZ3Bs0BggbNAc4BggZ1BncGgwboAecBgwbnAYAGgwbpAegBhAaABoEGhAaDBoAGhAbqAekBhAbpAYMGhQaEBoEGhQaCBs4BhQbrAeoBhQbsAesBhQaBBoIGhQbOAewBhQbqAYQGuAaqAakBtwapAagBtwa4BqkBuQarAaoBuQaqAbgGtgaoAacBtga3BqgBugasAasBugarAbkGtQanAaYBtQa2BqcBhwakAaMBhwalAaQBhwamAaUBuwatAawBuwasAboGtAa1BqYBtAamAYcGvAauAa0BvAatAbsGswaHBogGswaIBokGswaJBooGswa0BocGvQavAa4BvQauAbwGsgaKBosGsgaLBowGsgaMBo0GsgaNBo4GsgazBooGvgawAa8BvgavAb0GsQaOBo8GsQaPBpAGsQaQBpEGsQaRBpIGsQayBo4GvwaxAbABvwawAb4GsAaxBpIGsAaSBpMGsAaTBpQGsAaUBpUGwAayAbEBwAaxAb8GrwaVBpYGrwaWBpcGrwaXBoYGrwawBpUGwQayAcAGwQazAbIBrgavBoYGwga0AbMBwgazAcEGrQauBoYGwwa1AbQBwwa0AcIGrAatBoYGxAa1AcMGtgG1AcQGxQa2AcQGtwHFBsYGtwG2AcUGzgGsBoYGzgGpBqoGzgGqBqsGzgGrBqwGuAHGBscGuAG3AcYGzQGpBs4BzQGoBqkGuQHHBsgGuQG4AccGzAGoBs0BzAGnBqgGugHIBskGugG5AcgGywGmBqcGywGnBswBuwHJBsoGuwG6AckGygGlBqYGygGmBssBvAHKBpgGvAG7AcoGyQGlBsoByQGkBqUGvQG8AZgGvQGYBpkGyAGkBskByAGjBqQGvgG9AZkGvgGZBpoGxwGjBsgBxwGiBqMGvwGaBpsGvwG+AZoGxgGiBscBxgGhBqIGwAG/AZsGwAGbBpwGxQGhBsYBxQGgBqEGwQHAAZwGwQGcBp0GxAGgBsUBxAGfBqAGwgHBAZ0GwgGdBp4GwwGfBsQBwwHCAZ4GwwGeBp8G2QbMBssG2QbLBs0G2gbNBs4G2gbZBs0G2wbaBs4G3AbOBs8G3AbbBs4G3QbPBtAG3QbcBs8G3gbQBtEG3gbdBtAG3wbeBtEG4AbRBtIG4AbfBtEG4QbSBtMG4QbgBtIG4gbhBtMG4wbTBtQG4wbiBtMG5AbUBtUG5AbjBtQG5QbVBtYG5QbkBtUG5gbWBtcG5gblBtYG5wbXBtgG5wbmBtcG6AbnBtgGDQDoBtgGDgDoBg0A/AbpBuoG/Ab2BukG/QbqBusG/Qb8BuoG/gbrBuwG/gb9BusG/wbsBu0G/wb+BuwGAAf3BvYGAAf2BvwGAQftBu4GAQf/Bu0GAgcAB/wGAgf8Bv0GAwfuBu8GAwcBB+4GBAcCB/0GBAf9Bv4GBQfvBvAGBQcDB+8GBgcEB/4GBgf+Bv8GBwf4BvcGBwf3BgAHCAfwBvEGCAcFB/AGCQf/BgEHCQcGB/8GCgcHBwAHCgcABwIHCwcIB/EGCwfxBvIGDAcBBwMHDAcJBwEHDQcCBwQHDQcKBwIHDgfyBvMGDgcLB/IGDwcMBwMHDwcDBwUHEAcEBwYHEAcNBwQHEQf5BvgGEQf4BgcHEgfzBvQGEgcOB/MGEwcPBwUHEwcFBwgHFAcQBwYHFAcGBwkHFQcRBwcHFQcHBwoHFgf0BvUGFgf1BgYAFgcSB/QGFgcGAAcAFwcTBwgHFwcIBwsHGAcUBwkHGAcJBwwHGQcKBw0HGQcVBwoHGgcLBw4HGgcXBwsHGwcMBw8HGwcYBwwHHAcNBxAHHAcZBw0HHQf5BhEHHQf6BvkGHgcOBxIHHgcaBw4HHwcPBxMHHwcbBw8HIAccBxAHIAcQBxQHIQcRBxUHIQcdBxEHIgcHAAgAIgceBxIHIgcSBxYHIgcWBwcAIwcfBxMHIwcTBxcHJAcUBxgHJAcgBxQHJQcVBxkHJQchBxUHJgcXBxoHJgcjBxcHJwcYBxsHJwckBxgHKAclBxkHKAcZBxwHKQf6Bh0HKQf7BvoGKQfLBvsGKQfNBssGKgcaBx4HKgcmBxoHKwcnBxsHKwcbBx8HLAcoBxwHLAccByAHLQfOBs0GLQfNBikHLQcdByEHLQcpBx0HLgcqBx4HLgcIAAkALgcJAAoALgciBwgALgceByIHLwcrBx8HLwcfByMHMAcsByAHMAcgByQHMQfOBi0HMQfPBs4GMQctByEHMQclBygHMQchByUHMgcjByYHMgcvByMHMwcwByQHMwckBycHNAfQBs8GNAcxBygHNAfPBjEHNQcqBy4HNQcmByoHNQcyByYHNgczBycHNgcnBysHNwfRBtAGNwc0BygHNwfQBjQHNwcoBywHOAcuBwoAOAc1By4HOQcrBy8HOQc2BysHOgcsBzAHOgfRBjcHOgfSBtEGOgc3BywHOwc5By8HOwcvBzIHPAfSBjoHPAfTBtIGPAcwBzMHPAc6BzAHPQcyBzUHPQc7BzIHPgfUBtMGPgczBzYHPgc8BzMHPgfTBjwHPwc4BwoAPwcKAAsAPwc9BzUHPwc1BzgHQAfVBtQGQAc2BzkHQAc+BzYHQAfUBj4HQQdABzkHQQfWBtUGQQc5BzsHQQfVBkAHQQc7Bz0HQgfXBtYGQgfWBkEHQgdBBz0HQwfXBkIHQwfYBtcGQwcNANgGQwcLAAwAQwcMAA0AQwc/BwsAQwc9Bz8HQwdCBz0H6gZEB0UH6gbpBkQH6wZFB0YH6wZGB0cH6wbqBkUH7AbrBkcH7QZHB0gH7QbsBkcH7gZIB0kH7gZJB0oH7gbtBkgH7wbuBkoH8AZKB0sH8AbvBkoH8QZLB0wH8QbwBksH8gZMB00H8gbxBkwH8wZNB04H8wbyBk0H9AZOB08H9AbzBk4H9QZPB1AH9Qb0Bk8HBgBQBwUABgD1BlAHRQdEB2EHAwBfBwIABQBQBwQAYgdRB1IHYgdgB1EHYwdhB2AHYwdFB2EHYwdgB2IHZAdSB1MHZAdiB1IHZQdGB0UHZQdiB2QHZQdFB2MHZQdjB2IHZgdTB1QHZgdkB1MHZwdHB0YHZwdkB2YHZwdGB2UHZwdlB2QHaAdUB1UHaAdmB1QHaQdIB0cHaQdnB2YHaQdHB2cHaQdmB2gHagdVB1YHagdoB1UHawdJB0gHawdoB2oHawdpB2gHawdIB2kHbAdXB1gHbQdWB1cHbQdqB1YHbgdKB0kHbgdrB2oHbgdqB20HbgdJB2sHbwdYB1kHbwdsB1gHcAdXB2wHcAdtB1cHcQdKB24HcQduB20HcQdLB0oHcQdtB3AHcgdZB1oHcgdvB1kHcwdsB28HcwdwB2wHdAdLB3EHdAdxB3AHdAdwB3MHdAdMB0sHdQdaB1sHdQdyB1oHdgdzB28HdgdvB3IHdwd0B3MHdwdzB3YHdwdMB3QHeAdbB1wHeAd1B1sHeQd2B3IHeQdyB3UHegdcB10Hewd3B3YHewdMB3cHewdNB0wHewd2B3kHfAdcB3oHfAd4B1wHfQd5B3UHfQd1B3gHfgddB14HfgdeB18Hfgd6B10HfwdOB00HfwdNB3sHfwd7B3kHfwd5B30HgAd8B3oHgAd6B34HgAdfBwMAgAd+B18HgQd4B3wHgQd9B3gHggdOB38HggdPB04Hggd/B30Hggd9B4EHgwcDAAQAgwd8B4AHgweBB3wHgweABwMAhAdQB08HhAdPB4IHhAeDBwQAhAeCB4EHhAeBB4MHhAcEAFAHhweJB4gHhweKB4kHhweLB4oHhweMB4sHhweNB4wHhweOB40HhQeGB44HhQeOB4cHMQCPBzAArAetB5IHpQeSB60HqwesB5IHqgerB5IHqQeSB5AHqQeqB5IHqAepB5AHpweoB5AHpgenB5AHsQemB5AHlgeSB6UHsAexB5AHkweWB5cHkweXB5gHkweYB5kHkweSB5YHmgeTB5kHmweTB5oHnAeTB5sHnQeTB5wHngeTB50HnweTB54HoAeTB58HoQeTB6AHrwewB5AHogeTB6EHoweTB6IHpAeTB6MHlQeTB6QHlAeTB5UHrgevB5AHkQeuB5AHkQeyB64HkQezB7IHkQe0B7MHuge1B7YHuwe6B7YHvAe7B7YHvQe2B7cHvQe8B7YHvge9B7cHvwe+B7cHwAe/B7cHhge3B7gHhge4B7kHhge5B44HhgfAB7cHxgfBB0YAxgdGAFMAxwdTAFQAxwfGB1MAyAdUAFUAyAfHB1QAyQdVAFYAyQfIB1UAWADEB1cAwwfEB1gAwgfDB1gAygdWAFcAygfJB1YAygdXAMQHMADCB1gAjwfCBzAAxQfKB8QHRgDLB6EARgDBB8sHzQfMB64AzQeuALsAzge7ALwAzgfNB7sAzwe8AL0AzwfOB7wA0Ae9AL4A0AfPB70A0Qe+AL8A0QfQB74Aywe/AKEAywfRB78A0wfVB9IH1AfVB9MH/ADVB9QHzAfVB/wArgDMB/wA4wfiB9YH4QfWB+IH5AfjB9YH5QfkB9YH4AfWB+EH5gflB9YH3wfWB+AH5wfmB9YH6AfnB9YH3gfWB98H3QfWB94H3AfWB90H2QfWB9wH1wfWB9kHywbpB+gHywbqB+kHywboB9YH2gfXB9kHzAbqB8sG2wfXB9oH2AfXB9sH8wfXB9gH8wfYB+sH9AfrB+wH9AfzB+sH9QfsB+0H9Qf0B+wH9gftB+4H9gf1B+0H9wfuB+8H9wf2B+4H+AfvB/AH+Af3B+8H8gfwB/EH8gf4B/AH+QfyB/EH+Qf6B/IH+gf5B/sHEAj7B/wHEAj6B/sHEQj8B/0HEQj9B/4HEQgQCPwHEgj+B/8HEgj/BwAIEggRCP4HEwgACAEIEwgSCAAIFAgBCAIIFAgCCAMIFAgTCAEIFQgDCAQIFQgECAUIFQgUCAMIFggFCAYIFggVCAUIFwgGCAcIFwgHCAgIFwgWCAYIGAgICAkIGAgJCAoIGAgXCAgIGQgKCAsIGQgYCAoIGggLCAwIGggZCAsIGwgMCA0IGwgaCAwIDwgbCA0IDwgNCA4IHggPCA4IHggfCA8IHQgfCB4IHAgfCB0IHwgcCCYIJwglCCQIJwgmCCUIJwgfCCYIKAgkCCMIKAgnCCQIKQgjCCIIKQgoCCMIKggiCCEIKggpCCIIKwghCCAIKwgqCCEILAgrCCAI1QcgCNIH1QcsCCAIJQFECCQBXghECCUBXghFCEQIXwhGCEUIXwhFCF4IYAhHCEYIYAhGCF8IYQhICEcIYQhHCGAIYghICGEIYghJCEgIYwhKCEkIYwhJCGIIZAhKCGMIZAhLCEoIZAhMCEsIZQhMCGQIZQhNCEwIZghNCGUIZghOCE0IZghlCEIIZwhPCE4IZwhmCEIIZwhOCGYIaAhQCE8IaAhPCGcIaAhnCEIIaQhoCEIIaQhCCEMIaQhQCGgIaQhDCFAIagglASYBagheCCUBawheCGoIawhfCF4IbAhfCGsIbAhgCF8IbQhhCGAIbQhgCGwIbggmAScBbghqCCYBbwhiCGEIbwhhCG0IcAhrCGoIcAhqCG4IcQhjCGIIcQhiCG8IcghsCGsIcghtCGwIcghrCHAIcwhjCHEIcwhkCGMIdAhtCHIIdQhkCHMIdQhlCGQIdQhCCGUIdghtCHQIdghvCG0IdwhCCHUIeAhzCHEIeAhxCG8IeAhvCHYIeQhCCHcIeghzCHgIewhCCHkIfAh1CHMIfAhzCHoIfAh3CHUIfQhBCEIIfQhCCHsIfgh3CHwIfwh5CHcIfwh3CH4IgAhuCCcBgQh7CHkIgQh5CH8IgghuCIAIgghwCG4Igwh7CIEIgwhBCH0Igwh9CHsIhAhwCIIIhAhyCHAIhQh0CHIIhQhyCIQIhgh2CHQIhgh0CIUIhwgnASgBhwiACCcBiAh2CIYIiAh4CHYIiQiCCIAIiQiECIIIiQiACIcIigh6CHgIigh4CIgIiwiECIkIjAh8CHoIjAh6CIoIjQiFCIQIjQiECIsIjgh+CHwIjgh8CIwIjwiGCIUIjwiFCI0IkAh+CI4IkAh/CH4IkQiGCI8IkQiICIYIkgiBCH8Ikgh/CJAIkwiKCIgIkwiICJEIlAhACEEIlAhBCIMIlAiDCIEIlAiBCJIIlQiMCIoIlQiOCIwIlQiKCJMIlgiOCJUIlwiHCCgBlwiJCIcImAiOCJYImAiQCI4ImQiJCJcImgiSCJAImgiQCJgImwiJCJkImwiLCIkInAiUCJIInAiSCJoInAhACJQInQiLCJsInQiNCIsIngiNCJ0IngiPCI0InwiPCJ4InwiRCI8IoAgoASkBoAiXCCgBoQiTCJEIoQiRCJ8IogiZCJcIogiXCKAIowiTCKEIowiVCJMIpAibCJkIpAiZCKIIpQiWCJUIpQiVCKMIpgibCKQIpgidCJsIpwiYCJYIpwiWCKUIqAieCJ0IqAidCKYIqQiaCJgIqQiYCKcIqgieCKgIqgifCJ4Iqwg/CEAIqwicCJoIqwhACJwIqwiaCKkIrAifCKoIrAihCJ8IrQijCKEIrQihCKwIrgigCCkBrwilCKMIrwinCKUIrwijCK0IsAiiCKAIsAigCK4IsQinCK8IsgikCKIIsgiiCLAIswipCKcIswinCLEItAimCKQItAikCLIItAioCKYItQg/CKsItQirCKkItQipCLMItgioCLQItwiqCKgItwioCLYIuAisCKoIuAiqCLcIuQgpASoBuQiuCCkBugisCLgIugitCKwIuwiuCLkIuwiwCK4IvAitCLoIvAivCK0IvQiwCLsIvQiyCLAIvgivCLwIvgixCK8IvgizCLEIvwi0CLIIvwiyCL0IwAi1CLMIwAizCL4IwQi0CL8IwQi2CLQIwgg+CD8Iwgi1CMAIwgg/CLUIwwi3CLYIwwi2CMEIxAi4CLcIxAi3CMMIxQi5CCoBxgi6CLgIxgi4CMQIxwi7CLkIxwi9CLsIxwi5CMUIyAi8CLoIyAi6CMYIyQi9CMcIygi+CLwIygi8CMgIywi/CL0Iywi9CMkIywjBCL8IzAjACL4IzAi+CMoIzQjBCMsIzgg+CMIIzgjCCMAIzgjACMwIzwjDCMEIzwjBCM0I0AjGCMQI0AjECMMI0AjDCM8I0QjGCNAI0gjICMYI0gjGCNEI0wjFCCoB0wgqASsB1AjKCMgI1AjMCMoI1AjICNII1QjHCMUI1QjJCMcI1QjFCNMI1gjMCNQI1wjJCNUI2AjMCNYI2Ag9CD4I2Ag+CM4I2AjOCMwI2QjLCMkI2QjJCNcI2gjNCMsI2gjLCNkI2wjNCNoI2wjPCM0I3AjTCCsB3QjPCNsI3QjQCM8I3gjTCNwI3gjVCNMI3wjQCN0I3wjRCNAI4AjXCNUI4AjVCN4I4AjZCNcI4QjRCN8I4QjSCNEI4gjZCOAI4wjSCOEI4wjUCNII5AjaCNkI5AjZCOII5QjWCNQI5QjUCOMI5gjbCNoI5gjaCOQI5wjYCNYI5wg9CNgI5wjWCOUI6AjdCNsI6AjbCOYI6QjdCOgI6QjfCN0I6gjhCN8I6gjfCOkI6wjlCOMI6wjhCOoI6wjjCOEI7AjcCCsB7AgrASwB7QjlCOsI7gjeCNwI7gjcCOwI7wg8CD0I7wg9COcI7wjnCOUI7wjlCO0I8AjgCN4I8AjeCO4I8QjiCOAI8QjgCPAI8gjkCOII8gjiCPEI8wjsCCwB9AjmCOQI9AjkCPII9QjsCPMI9QjuCOwI9gjoCOYI9gjmCPQI9wjuCPUI9wjwCO4I9wjxCPAI+AjpCOgI+AjqCOkI+AjoCPYI+QjxCPcI+gjqCPgI+wjxCPkI+wjyCPEI/AjqCPoI/AjrCOoI/QjyCPsI/Qj0CPII/gjrCPwI/gjtCOsI/wj0CP0I/wj4CPYI/wj2CPQIAAntCP4IAAk8CO8IAAnvCO0IAQn4CP8IAgn4CAEJAgn6CPgIAwn8CPoIAwn6CAIJBAn8CAMJBAn+CPwIBQnzCCwBBQksAS0BBgk7CDwIBgk8CAAJBgkACf4IBgn+CAQJBwnzCAUJBwn1CPMICAn1CAcJCAn3CPUICQn5CPcICQn3CAgJCgkHCQUJCgkFCS0BCwn7CPkICwn5CAkJDAkHCQoJDQn9CPsIDQn7CAsJDgkJCQgJDgkICQcJDgkHCQwJDwn9CA0JDwn/CP0IEAkJCQ4JEQkBCf8IEQn/CA8JEgkLCQkJEgkNCQsJEgkJCRAJEwkCCQEJEwkBCREJFAkNCRIJFQkDCQIJFQkCCRMJFgkPCQ0JFgkNCRQJFwkECQMJFwkDCRUJGAkPCRYJGAkRCQ8JGAkTCREJGQkECRcJGQk7CAYJGQkGCQQJGgkTCRgJGwkTCRoJGwkVCRMJGwkXCRUJHAkXCRsJHQk7CBkJHQkXCRwJHQk6CDsIHQkZCRcJHgkKCS0BHgktAS4BHwkeCS4BHwkMCQoJHwkKCR4JIAkQCQ4JIAkfCS4BIAkMCR8JIAkOCQwJIQkgCS4BIQkQCSAJIgkhCS4BIgkSCRAJIgkUCRIJIgkQCSEJIwkUCSIJJAkUCSMJJAkWCRQJJQkWCSQJJQkYCRYJJgkaCRgJJgkYCSUJJwkaCSYJJwkcCRsJJwkbCRoJKAkcCScJKQkdCRwJKQk6CB0JKQkcCSgJKgkuAS8BKwkuASoJKwkqCS8BLAkuASsJLAkrCS8BLQkuASwJLQksCS8BLgkiCS4BLgkuAS0JLwkjCSIJLwkkCSMJLwkiCS4JMAkkCS8JMQklCSQJMQkkCTAJMgkmCSUJMgklCTEJMwknCSYJMwkmCTIJNAkoCScJNAkpCSgJNAknCTMJNQk4CDkINQk5CDoINQk6CCkJNQkpCTQJNgkvASMBNwkvATYJOAkvATcJOQktCS8BOQkvATgJOgktCTkJOgkuCS0JOgkvCS4JOwkvCToJPAkwCS8JPAkvCTsJPQkxCTAJPQkyCTEJPQkwCTwJPgkyCT0JPwkzCTIJPwkyCT4JQAkzCT8JQAk0CTMJQAk1CTQJQQk1CUAJQQk4CDUJQgkjAVMBQgk2CSMBQwk2CUIJQwk3CTYJRAk3CUMJRAk4CTcJRQk4CUQJRQk5CTgJRgk7CToJRgk5CUUJRgk6CTkJRwk8CTsJRwk7CUYJSAk8CUcJSQk9CTwJSQk+CT0JSQk8CUgJSgk+CUkJSwk/CT4JSwk+CUoJTAlACT8JTAk/CUsJTAlLCTcITQk3CDgITQlMCTcITQk4CEEJTQlBCUAJTQlACUwJTglDCUIJTglTAVQBTglCCVMBTwlDCU4JUAlECUMJUAlDCU8JUQlGCUUJUQlECVAJUQlFCUQJUglGCVEJUwlGCVIJUwlHCUYJVAlICUcJVAlHCVMJVQlJCUgJVQlICVQJVglVCTYIVglKCUkJVglJCVUJVwlLCUoJVwk3CEsJVwlWCTYIVwlKCVYJWAlXCTYIWAk3CFcJWQk2CDcIWQlYCTYIWQk3CFgJWglUAVUBWglOCVQBWwlPCU4JWwlOCVoJWwlQCU8JXAlQCVsJXQlRCVAJXQlSCVEJXQlQCVwJXglVAVYBXglbCVoJXglaCVUBXwlSCV0JYAlbCV4JYQlTCVIJYQlUCVMJYQlSCV8JYgldCVwJYglbCWAJYglcCVsJYwlUCWEJYwlVCVQJZAldCWIJZQk2CFUJZQlVCWMJZglfCV0JZgldCWQJZwk2CGUJaAlfCWYJaAlhCV8JaQk2CGcJagljCWEJaglhCWgJawk2CGkJbAllCWMJbAljCWoJbQk1CDYIbQk2CGsJbglnCWUJbgllCWwJbwlpCWcJbwlnCW4JcAlrCWkJcAlpCW8JcQleCVYBcgk1CG0JcgltCWsJcglrCXAJcwleCXEJcwlgCV4JdAliCWAJdAlgCXMJdQlkCWIJdQliCXQJdglmCWQJdglkCXUJdwlWAVcBdwlxCVYBeAlqCWgJeAloCWYJeAlmCXYJeQl0CXMJeQlzCXEJeQlxCXcJeglqCXgJewl0CXkJfAlqCXoJfAlsCWoJfQl1CXQJfQl0CXsJfgluCWwJfglsCXwJfwl2CXUJfwl1CX0JgAlvCW4JgAlwCW8JgAluCX4JgQl2CX8JgQl4CXYJgglwCYAJgwl4CYEJgwl6CXgJhAk0CDUIhAlwCYIJhAk1CHIJhAlyCXAJhQl6CYMJhQl8CXoJhgl+CXwJhgmACX4Jhgl8CYUJhwmACYYJiAl3CVcBiAl5CXcJiQmCCYAJiQmACYcJigl5CYgJiwk0CIQJiwmECYIJiwmCCYkJjAl5CYoJjAl7CXkJjQl7CYwJjQl9CXsJjgmBCX8Jjgl9CY0Jjgl/CX0JjwmBCY4JkAlXAVgBkAmICVcBkQmDCYEJkQmBCY8JkgmKCYgJkgmMCYoJkgmICZAJkwmFCYMJkwmDCZEJlAmMCZIJlQmFCZMJlQmGCYUJlgmNCYwJlgmMCZQJlwmHCYYJlwmJCYcJlwmGCZUJmAmOCY0JmAmNCZYJmQmJCZcJmgmPCY4JmgmOCZgJmwkzCDQImwk0CIsJmwmLCYkJmwmJCZkJnAmRCY8JnAmPCZoJnQmTCZEJnQmRCZwJnQmVCZMJngmVCZ0JnwmQCVgBoAmXCZUJoAmVCZ4JoQmSCZAJoQmUCZIJoQmQCZ8JogmXCaAJogmZCZcJowmUCaEJpAmZCaIJpAkzCJsJpAmbCZkJpQmWCZQJpQmUCaMJpgmWCaUJpgmYCZYJpwmaCZgJpwmYCaYJpwmcCZoJqAmcCacJqQlYAVkBqQmfCVgBqgmcCagJqgmdCZwJqwmfCakJqwmhCZ8JrAmdCaoJrAmeCZ0JrQmhCasJrQmjCaEJrgmeCawJrgmgCZ4JrwmlCaMJrwmjCa0JsAmiCaAJsAmkCaIJsAmgCa4JsQmlCa8JsQmmCaUJsgkyCDMIsgkzCKQJsgmkCbAJswmnCaYJswmoCacJswmmCbEJtAmoCbMJtQmpCVkBtgmoCbQJtgmqCagJtwmrCakJtwmpCbUJuAmqCbYJuAmsCaoJuQmrCbcJuQmtCasJugmuCawJugmwCa4JugmsCbgJuwmvCa0JuwmxCa8JuwmtCbkJvAmwCboJvQmxCbsJvgkyCLIJvgmyCbAJvgmwCbwJvwmxCb0JvwmzCbEJwAm2CbQJwAm0CbMJwAmzCb8JwQm2CcAJwgm1CVkBwglZAVoBwwm4CbYJwwm2CcEJxAm3CbUJxAm1CcIJxQm4CcMJxQm6CbgJxgm5CbcJxgm3CcQJxwm6CcUJxwm8CboJyAm5CcYJyAm7CbkJyQkxCDIIyQm8CccJyQkyCL4JyQm+CbwJygm7CcgJygm9CbsJywm9CcoJywnACb8Jywm/Cb0JzAnCCVoBzQnACcsJzgnCCcwJzgnECcIJzwnACc0JzwnBCcAJ0AnGCcQJ0AnECc4J0QnBCc8J0QnDCcEJ0QnFCcMJ0gnICcYJ0gnGCdAJ0wnFCdEJ1AnKCcgJ1AnICdIJ1QnHCcUJ1QnFCdMJ1gnLCcoJ1gnKCdQJ1wkxCMkJ1wnJCccJ1wnHCdUJ2AnNCcsJ2AnLCdYJ2QnPCc0J2QnNCdgJ2gnRCc8J2gnPCdkJ2wlaAVsB2wnMCVoB3AnTCdEJ3AnRCdoJ3QnOCcwJ3QnMCdsJ3gnXCdUJ3gnTCdwJ3gnVCdMJ3wnQCc4J3wnOCd0J4AkwCDEI4AkxCNcJ4AnXCd4J4QnSCdAJ4QnQCd8J4gnSCeEJ4gnUCdIJ4wndCdsJ4wnbCVsB5AnWCdQJ5AnUCeIJ5QndCeMJ5gnZCdgJ5gnYCdYJ5gnWCeQJ5wndCeUJ5wnhCd8J5wnfCd0J6AnZCeYJ6AnaCdkJ6QnhCecJ6gnaCegJ6gncCdoJ6wnhCekJ6wniCeEJ6wnkCeIJ7AncCeoJ7QnkCesJ7gncCewJ7gneCdwJ7gngCd4J7wnkCe0J7wnmCeQJ8AngCe4J8AkwCOAJ8QnmCe8J8QnoCeYJ8gnoCfEJ8gnqCegJ8gnsCeoJ8wnsCfIJ9AlbAVwB9AnjCVsB9QnuCewJ9QnwCe4J9QnsCfMJ9gnjCfQJ9gnlCeMJ9wkvCDAI9wkwCPAJ9wnwCfUJ+AnlCfYJ+AnnCeUJ+QnpCecJ+QnnCfgJ+QnrCekJ+gn0CVwB+wnrCfkJ/An2CfQJ/An0CfoJ/QntCesJ/QnrCfsJ/gn4CfYJ/gn5CfgJ/gn2CfwJ/wntCf0J/wnvCe0J/wnxCe8JAAr5Cf4JAQrxCf8JAgr7CfkJAgr9CfsJAgr5CQAKAwryCfEJAwrxCQEKBAr9CQIKBQryCQMKBQrzCfIJBgr/Cf0JBgr9CQQKBwr1CfMJBwrzCQUKCAoBCv8JCAoDCgEKCAr/CQYKCQr1CQcKCQovCPcJCQr3CfUJCgoDCggKCgoFCgMKCwoFCgoKDAoHCgUKDAoFCgsKDQpcAV0BDQr8CfoJDQr6CVwBDgovCAkKDgouCC8IDgoJCgcKDgoHCgwKDwr8CQ0KDwoNCl0BEAoPCl0BEAr8CQ8KEAr+CfwJEQoQCl0BEQr+CRAKEQoACv4JEgoRCl0BEgoAChEKEgoCCgAKEwoSCl0BEwoCChIKEwoECgIKFAoGCgQKFAoICgYKFAoEChMKFQoIChQKFgoKCggKFgoIChUKFwoLCgoKFwoKChYKGAoMCgsKGAoOCgwKGAoLChcKGQouCA4KGQoOChgKGgpdAVIBGgpSAVEIGgpRCFIIGwpdARoKGwpSCFMIGwoaClIIHAobClMIHApTCFQIHApdARsKHQpdARwKHQocClQIHQpUCFUIHgodClUIHgpVCFYIHgpdAR0KHwoTCl0BHwoeClYIHwpWCFcIHwpdAR4KIAoUChMKIAofClcIIApXCFgIIAoTCh8KIQoVChQKIQoWChUKIQpYCFkIIQoUCiAKIQogClgIIgoXChYKIgohClkIIgpZCFoIIgoWCiEKIwoXCiIKIwpaCFsIIwoiCloIJAojClsIJAoYChcKJAoXCiMKJApbCFwIJQotCC4IJQouCBkKJQoZChgKJQpcCF0IJQpdCC0IJQoYCiQKJQokClwIKQomCigKKgosCisKKgotCiwKKgouCi0KKgovCi4KKgowCi8KKgoxCjAKKgoyCjEKKgozCjIKKgo0CjMKKgo1CjQKKgo2CjUKKgo3CjYKKgopCjcKJwomCikKJwopCioKQgo9CjwKQQo8CjsKQQpCCjwKQAo7CjoKQApBCjsKPwo6CjkKPwpACjoKPgo5CjgKPgo/CjkKRQpGCkcKRQpHCkgKRQpICkkKRQpJCkoKRQpKCksKRQpLCkwKRQpMCk0KRQpNCk4KRQpOCk8KRQpPClAKRQpQClEKRQpRClIKUwpFClIKQwpFClMKRApTClQKRApDClMKNwFVCjYBhgpVCjcBhgpWClUKhwpXClYKhwpWCoYKiApYClcKiApXCocKiQpZClgKiQpYCogKigpaClkKigpZCokKiwpbCloKiwpcClsKiwpaCooKjApdClwKjApcCosKjQpeCl0KjQpdCowKjgpfCl4KjgpeCo0KjgqNCnEKjwpfCo4KjwpgCl8KjwqOCnEKkAphCmAKkAqPCnEKkApgCo8KkQphCpAKkQpiCmEKkQpxCmIKkQqQCnEKkgo3ATgBkgqGCjcBkwqGCpIKkwqHCoYKlAqHCpMKlAqICocKlQqICpQKlQqJCogKlgqJCpUKlgqKCokKlwqLCooKlwqKCpYKmAqLCpcKmAqMCosKmQqMCpgKmQqNCowKmQpxCo0KmgpxCpkKmgqZCnIKmwqaCnIKmwpxCpoKnAqbCnIKnApxCpsKnQpxCpwKnQpyCnEKnQqcCnIKngqSCjgBngo4ATkBnwqTCpIKnwqSCp4KoAqTCp8KoAqUCpMKoQqUCqAKoQqVCpQKogqeCjkBogo5AToBowqVCqEKowqWCpUKpAqfCp4KpAqgCp8KpAqeCqIKpQqXCpYKpQqWCqMKpgqgCqQKpwqYCpcKpwqXCqUKqAqhCqAKqAqgCqYKqQqYCqcKqQqZCpgKqQpyCpkKqgqhCqgKqgqjCqEKqwpyCqkKrAqnCqUKrAqlCqMKrAqjCqoKrQpyCqsKrgqnCqwKrwpyCq0KsAqpCqcKsAqnCq4KsAqrCqkKsQpzCnIKsQpyCq8KsgqrCrAKswqtCqsKswqrCrIKtAqvCq0KtAqtCrMKtQqiCjoBtgpzCrEKtgqxCq8KtgqvCrQKtwqiCrUKtwqkCqIKuAqmCqQKuAqkCrcKuQqoCqYKuQqmCrgKugo6ATsBugq3CrUKugq1CjoBuwqqCqgKuwqoCrkKvAq4CrcKvAq3CroKvQqsCqoKvQqqCrsKvgq4CrwKvwqsCr0KvwquCqwKwAq4Cr4KwAq7CrkKwAq5CrgKwQqwCq4KwQquCr8Kwgq7CsAKwwqwCsEKwwqyCrAKxAq7CsIKxAq9CrsKxQqzCrIKxQqyCsMKxgq/Cr0Kxgq9CsQKxwqzCsUKxwq0CrMKxwq2CrQKyAq/CsYKyArBCr8KyQq2CscKyQp0CnMKyQpzCrYKygrDCsEKygrBCsgKywrFCsMKywrDCsoKzArHCsUKzArFCssKzQq6CjsBzgrJCscKzgp0CskKzgrHCswKzwq8CroKzwq6Cs0Kzwq+CrwK0Aq+Cs8K0QrACr4K0Qq+CtAK0grECsIK0grACtEK0grCCsAK0wrNCjsB0wrPCs0K0wo7ATwB1ArECtIK1QrPCtMK1grGCsQK1grECtQK1wrQCs8K1wrPCtUK2ArICsYK2ArGCtYK2QrRCtAK2QrQCtcK2grKCsgK2grICtgK2wrSCtEK2wrRCtkK3ArLCsoK3ArKCtoK3QrUCtIK3QrSCtsK3grMCssK3grOCswK3grLCtwK3wrUCt0K3wrWCtQK4ArOCt4K4Ap1CnQK4Ap0Cs4K4QrWCt8K4QrYCtYK4grcCtoK4grYCuEK4graCtgK4wreCtwK4wrcCuIK5ArTCjwB5QreCuMK5grTCuQK5grVCtMK5wrgCt4K5wp1CuAK5wreCuUK6ArVCuYK6ArXCtUK6QrXCugK6QrZCtcK6grZCukK6grbCtkK6wo8AT0B6wrkCjwB7ArdCtsK7ArbCuoK7QrmCuQK7QrkCusK7grdCuwK7grfCt0K7wroCuYK7wrmCu0K8ArhCt8K8ArfCu4K8QroCu8K8QrpCugK8grhCvAK8griCuEK8wrsCuoK8wrqCukK8wrpCvEK9ArjCuIK9ArlCuMK9AriCvIK9QruCuwK9QrsCvMK9grlCvQK9wruCvUK+Ap1CucK+ArnCuUK+Ap2CnUK+ArlCvYK+QrwCu4K+QryCvAK+QruCvcK+gr0CvIK+gryCvkK+wr0CvoK/ArrCj0B/ArtCusK/Qr2CvQK/Qr0CvsK/grvCu0K/grtCvwK/wp2CvgK/wr4CvYK/wr2Cv0KAAvxCu8KAAvvCv4KAQvxCgALAgvzCvEKAgv1CvMKAgvxCgELAwv1CgILBAs9AT4BBAv8Cj0BBQv1CgMLBQv3CvUKBgv8CgQLBgv+CvwKBwv5CvcKBwv6CvkKBwv3CgULCAv+CgYLCAsAC/4KCQv6CgcLCgsACwgLCgsBCwALCwv6CgkLCwv7CvoKCwv9CvsKDAsCCwELDAsBCwoLDQv9CgsLDgsFCwMLDgsDCwILDgsCCwwLDwv/Cv0KDwv9Cg0LDwt3CnYKDwt2Cv8KEAsFCw4LEQsFCxALEQsHCwULEgsJCwcLEgsHCxELEwsECz4BFAsLCwkLFAsJCxILFQsGCwQLFQsECxMLFgsLCxQLFgsNCwsLFwsICwYLFwsGCxULGAsPCw0LGAt3Cg8LGAsNCxYLGQsKCwgLGQsICxcLGgsMCwoLGgsKCxkLGwsMCxoLGwsOCwwLHAs+AT8BHAsTCz4BHQsRCxALHQsQCw4LHQsOCxsLHgsVCxMLHgsTCxwLHwsRCx0LIAsVCx4LIAsZCxcLIAsXCxULIQsSCxELIQsUCxILIQsRCx8LIgsZCyALIgsaCxkLIwsUCyELJAsaCyILJQsUCyMLJQsWCxQLJQsYCxYLJgsaCyQLJgsbCxoLJwsYCyULJwt4CncKJwt3ChgLKAsbCyYLKAsdCxsLKQsdCygLKQsfCx0LKgshCx8LKgsfCykLKwscCz8BLAslCyMLLAsjCyELLAshCyoLLQscCysLLQseCxwLLgslCywLLwseCy0LLwsgCx4LMAslCy4LMAsnCyULMAt4CicLMQsiCyALMQsgCy8LMgsiCzELMgskCyILMwsmCyQLMwsoCyYLMwskCzILNAsrCz8BNAs/AUABNQsoCzMLNgstCysLNgsrCzQLNwspCygLNwsoCzULOAsxCy8LOAsvCy0LOAstCzYLOQsqCykLOQspCzcLOQssCyoLOgsxCzgLOwssCzkLPAsyCzELPAsxCzoLPQssCzsLPQsuCywLPgs1CzMLPgszCzILPgsyCzwLPwswCy4LPwt4CjALPwt5CngKPwsuCz0LQAs1Cz4LQQs3CzULQQs1C0ALQgs0C0ABQgs2CzQLQws5CzcLQws3C0ELRAs2C0ILRQs7CzkLRQs5C0MLRgs4CzYLRgs2C0QLRws7C0ULRws9CzsLSAs4C0YLSAs6CzgLSAs8CzoLSQs9C0cLSQt5Cj8LSQs/Cz0LSgs8C0gLSws8C0oLSws+CzwLTAtBC0ALTAs+C0sLTAtACz4LTQtAAUEBTQtCC0ABTgtBC0wLTwtGC0QLTwtCC00LTwtEC0ILUAtBC04LUAtDC0ELUQtGC08LUgtHC0ULUgtDC1ALUgtFC0MLUwtGC1ELUwtIC0YLVAtHC1ILVQtKC0gLVQtLC0oLVQtIC1MLVgtJC0cLVgt5CkkLVgtHC1QLVgt6CnkKVwtLC1ULWAtLC1cLWAtMC0sLWQtMC1gLWQtOC0wLWgtNC0EBWgtPC00LWwtOC1kLWwtQC04LXAtPC1oLXQtSC1ALXQtQC1sLXgtTC1ELXgtRC08LXgtPC1wLXwtUC1ILXwtWC1QLXwtSC10LYAtTC14LYQt6ClYLYQtWC18LYgtVC1MLYgtTC2ALYwtXC1ULYwtVC2ILZAtYC1cLZAtXC2MLZQtBAUIBZQtaC0EBZQtcC1oLZgtZC1gLZgtYC2QLZwtcC2ULZwteC1wLaAtZC2YLaAtdC1sLaAtbC1kLaQteC2cLagtdC2gLawteC2kLawtgC14LbAtdC2oLbAtfC10LbQtgC2sLbQtiC2ALbgtfC2wLbgt7CnoKbgt6CmELbgthC18LbwtjC2ILbwtiC20LcAtkC2MLcAtmC2QLcAtjC28LcQtlC0IBcgtmC3ALcwtnC2ULcwtlC3ELdAtoC2YLdAtmC3ILdQtpC2cLdQtnC3MLdgtqC2gLdgtoC3QLdwtrC2kLdwttC2sLdwtpC3ULeAtsC2oLeAtqC3YLeQtvC20LeQttC3cLegtuC2wLegt7Cm4LegtsC3gLewtvC3kLfAtwC28LfAtvC3sLfQtyC3ALfQt0C3ILfQtwC3wLfgtxC0IBfgtCAUMBfgtzC3ELfwt0C30LgAtzC34LgQt2C3QLgQt0C38Lggt3C3ULggt1C3MLggtzC4ALgwt4C3YLgwt2C4ELhAt3C4ILhQt7CnoLhQt8CnsKhQt6C3gLhQt4C4MLhgt5C3cLhgt7C3kLhgt3C4QLhwt7C4YLiAt7C4cLiAt8C3sLiAt9C3wLiQuAC34LiQt+C0MBigt9C4gLiwuAC4kLjAt9C4oLjAt/C30LjQuAC4sLjQuCC4ALjgt/C4wLjguBC38LjwuGC4QLjwuCC40LjwuEC4ILkAuFC4MLkAuBC44LkAuDC4ELkQuGC48Lkgt8CoULkguFC5ALkwuHC4YLkwuGC5ELlAuIC4cLlAuHC5MLlQuKC4gLlQuIC5QLlguJC0MBlgtDAUQBlwuMC4oLlwuKC5ULmAuJC5YLmAuLC4kLmQuQC44LmQuMC5cLmQuOC4wLmguNC4sLmguLC5gLmwuQC5kLnAuPC40LnAuNC5oLnQuQC5sLnQuSC5ALnQt9CnwKnQt8CpILnguPC5wLnguRC48LnwuTC5ELnwuRC54LoAuWC0QBoQuUC5MLoQuTC58LoguYC5YLoguWC6ALowuVC5QLowuXC5ULowuUC6ELpAuYC6ILpAuaC5gLpQuXC6MLpguaC6QLpgucC5oLpwuZC5cLpwuXC6ULpwubC5kLqAufC54LqAueC5wLqAucC6YLqQubC6cLqguhC58LqgufC6gLqwubC6kLqwudC5sLqwt9Cp0LrAuhC6oLrQuhC6wLrQujC6ELrgujC60LrgulC6MLrwtEAUUBrwugC0QBsAulC64LsAunC6ULsQugC68LsQuiC6ALsQukC6ILsgunC7ALsgupC6cLswukC7ELtAurC6kLtAt9CqsLtAupC7ILtAt+Cn0KtQukC7MLtQumC6QLtgumC7ULtguoC6YLtwuqC6gLtwuoC7YLuAuxC68LuAuvC0UBuQusC6oLuQuqC7cLuguxC7gLuwutC6wLuwusC7kLvAu1C7MLvAuzC7ELvAuxC7oLvQuuC60LvQutC7sLvgu1C7wLvwuwC64LvwuyC7ALvwuuC70LwAu2C7ULwAu1C74LwQuyC78Lwgu3C7YLwgu2C8ALwwuyC8ELwwu0C7ILwwt+CrQLxAu5C7cLxAu3C8ILxQu7C7kLxQu5C8QLxgu9C7sLxgu/C70Lxgu7C8ULxwu4C0UBxwtFAUYByAu/C8YLyQu6C7gLyQu4C8cLygu/C8gLygvBC78Lywu8C7oLywu6C8kLzAvBC8oLzAt/Cn4KzAvDC8ELzAt+CsMLzQvAC74LzQu8C8sLzQu+C7wLzgvAC80LzwvAC84LzwvCC8ALzwvEC8IL0AvJC8cL0AvHC0YB0QvEC88L0QvFC8QL0gvLC8kL0gvJC9AL0wvFC9EL1AvLC9IL1QvFC9ML1QvGC8UL1gvNC8sL1gvLC9QL1wvIC8YL1wvGC9UL2AvOC80L2AvNC9YL2QvIC9cL2QvKC8gL2gvRC88L2gvOC9gL2gvPC84L2wvMC8oL2wt/CswL2wvKC9kL3AvRC9oL3QvTC9EL3QvVC9ML3QvRC9wL3gvVC90L3wvXC9UL3wvZC9cL3wvVC94L4AvQC0YB4AtGAUcB4QvZC98L4gvSC9AL4gvUC9IL4gvQC+AL4wvZC+EL4wt/CtsL4wvbC9kL4wuACn8K5AvUC+IL5QvUC+QL5QvWC9QL5gvYC9YL5gvaC9gL5gvWC+UL5wvgC0cB6AvaC+YL6QvgC+cL6QviC+AL6gvcC9oL6gvaC+gL6wvkC+IL6wviC+kL7AvdC9wL7AvcC+oL7QvkC+sL7QvlC+QL7gvdC+wL7gveC90L7wvlC+0L7wvmC+UL8AveC+4L8AvfC94L8QvmC+8L8QvoC+YL8gvfC/AL8gvhC98L8wvqC+gL8wvoC/EL9AvhC/IL9AvjC+EL9AuACuML9QvuC+wL9QvqC/ML9QvsC+oL9gvuC/UL9wvyC/AL9wvuC/YL9wvwC+4L+AtHAUgB+AvnC0cB+QvyC/cL+gvrC+kL+gvpC+cL+gvnC/gL+wv0C/IL+wuACvQL+wvyC/kL+wuBCoAK/AvrC/oL/QvvC+0L/QvtC+sL/QvrC/wL/gvvC/0L/wv4C0gB/wv6C/gLAAzxC+8LAAzvC/4LAAzzC/ELAQz6C/8LAgzzCwAMAwz8C/oLAwz6CwEMBAz1C/MLBAz2C/ULBAzzCwIMBQz9C/wLBQz8CwMMBgz3C/YLBgz2CwQMBwz+C/0LBwz9CwUMCAz3CwYMCQwADP4LCQz+CwcMCgz3CwgMCgz5C/cLCwwADAkMCwwCDAAMDAz7C/kLDAyBCvsLDAz5CwoMDQwEDAIMDQwCDAsMDgwGDAQMDgwEDA0MDwwGDA4MDwwIDAYMEAwMDAoMEAwIDA8MEAwKDAgMEQxIAUkBEQz/C0gBEgyBCgwMEgwMDBAMEgyCCoEKEwwBDP8LEwwDDAEMEwz/CxEMFAwDDBMMFQwDDBQMFQwFDAMMFgwRDEkBFwwFDBUMFwwHDAUMGAwTDBEMGAwRDBYMGQwHDBcMGQwJDAcMGQwLDAkMGgwUDBMMGgwTDBgMGwwLDBkMHAwVDBQMHAwUDBoMHQwNDAsMHQwLDBsMHgwXDBUMHgwZDBcMHgwVDBwMHwwNDB0MHwwODA0MIAwZDB4MIQwPDA4MIQwODB8MIgwbDBkMIgwZDCAMIwwQDA8MIwwPDCEMJAwdDBsMJAwbDCIMJQwSDBAMJQyCChIMJQwQDCMMJgwhDB8MJgwfDB0MJgwdDCQMJwwhDCYMKAwjDCEMKAwlDCMMKAwhDCcMKQxJAUoBKQwWDEkBKgyDCoIKKgyCCiUMKgwlDCgMKwwYDBYMKwwWDCkMLAwcDBoMLAwaDBgMLAwYDCsMLQweDBwMLQwcDCwMLgwpDEoBLwweDC0MMAwpDC4MMAwrDCkMMQweDC8MMQwgDB4MMgwsDCsMMgwtDCwMMgwrDDAMMwwiDCAMMwwgDDEMNAwtDDIMNQwkDCIMNQwiDDMMNQwmDCQMNgwvDC0MNgwtDDQMNwwmDDUMNwwnDCYMOAwxDC8MOAwzDDEMOAwvDDYMOQwnDDcMOgwzDDgMOwwnDDkMOwwoDCcMOwwqDCgMPAw1DDMMPAwzDDoMPQwqDDsMPQyDCioMPgw3DDUMPgw1DDwMPww5DDcMPww3DD4MQAw7DDkMQAw5DD8MQQw9DDsMQQyDCj0MQQw7DEAMQQyECoMKQgwuDEoBQgxKAUsBQwwwDC4MQwwuDEIMQwxCDEsBRAwwDEMMRAxDDEsBRAwyDDAMRQwyDEQMRQw0DDIMRQxEDEsBRgw4DDYMRgw0DEUMRgw2DDQMRgxFDEsBRww4DEYMRwxGDEsBSAw6DDgMSAw8DDoMSAw4DEcMSQw8DEgMSgw+DDwMSgw8DEkMSww/DD4MSww+DEoMTAxADD8MTAxBDEAMTAw/DEsMTQyECkEMTQxBDEwMTgxLAUwBTwxODEwBTwxLAU4MUAxLAU8MUAxPDEwBUQxQDEwBUQxLAVAMUgxHDEsBUgxLAVEMUwxHDFIMUwxIDEcMVAxIDFMMVAxJDEgMVQxKDEkMVQxJDFQMVgxKDFUMVgxLDEoMVwxLDFYMVwxMDEsMWAxMDFcMWAyFCoQKWAxwCoUKWAyECk0MWAxNDEwMWQxMATUBWQw1AWMKWQxjCmQKWgxkCmUKWgxZDGQKWgxMAVkMWwxaDGUKWwxMAVoMWwxlCmYKXAxMAVsMXAxmCmcKXAxbDGYKXQxRDEwBXQxSDFEMXQxMAVwMXQxnCmgKXQxcDGcKXgxSDF0MXgxdDGgKXgxoCmkKXwxTDFIMXwxUDFMMXwxeDGkKXwxSDF4MXwxpCmoKYAxVDFQMYAxUDF8MYAxqCmsKYAxfDGoKYQxVDGAMYQxrCmwKYQxgDGsKYgxWDFUMYgxhDGwKYgxsCm0KYgxVDGEMYwxXDFYMYwxYDFcMYwxtCm4KYwxWDGIMYwxiDG0KZAxYDGMMZAxwClgMZAxuCm8KZAxvCnAKZAxjDG4KaAxlDGcMaQxrDGoMaQxsDGsMaQxtDGwMaQxuDG0MaQxvDG4MaQxwDG8MaQxxDHAMaQxyDHEMaQxzDHIMaQx0DHMMaQx1DHQMaQx2DHUMaQxoDHYMZgxlDGgMZgxoDGkMfgx3DHgMfgx9DHcMfwx4DHkMfwx+DHgMgAx5DHoMgAx/DHkMgQx6DHsMgQyADHoMfAyBDHsMhAyFDIYMhAyGDIcMhAyHDIgMhAyIDIkMhAyJDIoMhAyKDIsMhAyLDIwMhAyMDI0MhAyNDI4MhAyODI8MhAyPDJAMhAyQDJEMkgyEDJEMggyEDJIMgwySDJMMgwyCDJIMyAyVDJQMyAyUDMcMyQyWDJUMyQyVDMgMygyXDJYMygyWDMkMywyYDJcMywyZDJgMywyXDMoMzAyZDMsMzQyaDJkMzQybDJoMzQyZDMwMzgybDM0MzwycDJsMzwybDM4M0AydDJwM0AycDM8M0QyeDJ0M0QyfDJ4M0QydDNAM0gyfDNEM0wygDJ8M0wyhDKAM0wyfDNIM1AyhDNMM1QyiDKEM1QyhDNQM1gyjDKIM1gykDKMM1gyiDNUM1wykDNYM2AylDKQM2AykDNcM2QymDKUM2QylDNgM2gynDKYM2gyoDKcM2gymDNkM2wyoDNoM3AypDKgM3AyoDNsM3QyqDKkM3QyrDKoM3QypDNwM3gyrDN0M3wyrDN4M3wysDKsM4AysDN8M4AytDKwM4QytDOAM4QyuDK0M4gyuDOEM4gyvDK4M4wyvDOIM4wywDK8M5AywDOMM5AyxDLAM5AyyDLEM5QyyDOQM5gyyDOUM5gyzDLIM5wy0DLMM5wyzDOYM6Ay1DLQM6Ay0DOcM6Qy2DLUM6Qy1DOgM6gy3DLYM6gy2DOkM6wy4DLcM6wy3DOoM7Ay4DOsM7Ay5DLgM7Qy6DLkM7Qy5DOwM7gy7DLoM7gy6DO0M7wy8DLsM7wy7DO4M8Ay9DLwM8Ay8DO8M8Qy+DL0M8Qy9DPAM8gy/DL4M8gy+DPEM8wzADL8M8wy/DPIM9AzBDMAM9AzADPMM9QzCDMEM9QzBDPQM9gzDDMIM9gzCDPUM9wzEDMMM9wzDDPYM+AzEDPcM+AzFDMQM+QzFDPgM+QzGDMUMxwzGDPkMxwyUDMYM+wz6DOkG+wzpBvYG+wz2BvcG/Az7DPcG/Qz3BvgG/Qz8DPcG/gz4BvkG/gz9DPgG/wz5BvoG/wz+DPkGAA36BvsGAA3/DPoG1gf7BssG1gcADfsG6QYBDUQH6Qb6DAENDg0CDQMNiAcLDQwNiAcMDQ0NiAcNDYcHEw1RBxINFA0TDRINHg0dDYwHjQceDYwHHw0DDQQNHw0EDQUNHw0FDQYNHw0ODQMNIA0PDQ4NIA0fDQYNIA0ODR8NIQ0PDSANIQ0GDQcNIQ0gDQYNIg0PDSENIg0QDQ8NIw0iDSENJA0RDRANJA0QDSINJQ0iDSMNJQ0kDSINJQ0jDSYNJw0kDSUNJw0lDSYNKA0kDScNKA0SDRENKA0VDRQNKA0WDRUNKA0XDRYNKA0YDRcNKA0RDSQNKA0UDRINKQ0KDQsNKQ2IB4kHKQ2JB4oHKQ0LDYgHKg0pDYoHKg0mDSkNKw2KB4sHKw0qDYoHKw0mDSoNLA2MBx0NLA0cDRsNLA0dDRwNLA2LB4wHLA0rDYsHLQ0KDSkNLQ0HDQgNLQ0IDQkNLQ0JDQoNLQ0pDSYNLQ0jDSENLQ0hDQcNLQ0mDSMNLg0ZDRgNLg0aDRkNLg0bDRoNLg0rDSwNLg0oDScNLg0nDSYNLg0mDSsNLg0sDRsNLg0YDSgNMA0vDVEHMA1RB2AHMQ1gB2EHMQ0wDWAHAQ1hB0QHAQ0xDWEHQQ04DTcNQQ03DUINQw03DTYNQw1CDTcNRA04DUENRQ0zDYUHRQ00DTMNRQ01DTQNRQ02DTUNRQ2FB0MNRQ1DDTYNRg05DTgNRg04DUQNRw06DTkNRw07DToNRw05DUYNSA0CDTINSQ1KDUsNSQ1LDUwNSQ1NDUoNTg1PDU0NTg1NDUkNUA1PDU4NUQ08DTsNUQ09DTwNUQ0+DT0NUQ07DUcNUg1TDUkNUg0yDVMNVA0yDVINVA1SDUkNVA1MDVUNVA1IDTINVA1VDUgNVA1JDUwNVg2FB4cHVg1JDYUHVw1JDVMNVw1BDUINVw1DDYUHVw1HDUYNVw1EDUENVw1CDUMNVw2FB0kNVw1GDUQNWA1PDVANWA1VDUwNWA1LDUoNWA1MDUsNWA1IDVUNWA1KDU0NWA1NDU8NWQ1YDVANWQ1aDVgNWw1ODUkNWw1JDVYNWw1ZDVANWw1aDVkNWw1WDVoNWw1QDU4NXA1YDVoNXQ1cDVoNXg0IDQcNXg0HDV0NXg1dDVoNXw0IDV4NXw1eDVoNYA1HDVcNYA1RDUcNYA0+DVENYQ0+DWANYQ1gDVcNYg0/DT4NYg0+DWENYg1hDVcNYw1ADT8NYw0yDUANYw0/DWINYw1iDVcNYw1XDVMNYw1TDTINZA0DDQINZA0EDQMNZA0FDQQNZA0GDQUNZA0HDQYNZA1dDQcNZA1cDV0NZA0CDUgNZA1IDVgNZA1YDVwNZQ1WDYcHZQ0JDQgNZQ0KDQkNZQ0LDQoNZQ0MDQsNZQ0NDQwNZQ2HBw0NZQ0IDV8NZQ1fDVoNZQ1aDVYNqw17DXoNqg2rDXoNqg16DXkNrA17DasNrA18DXsNqQ15DXgNqQ2qDXkNrQ19DXwNrQ18DawNqA14DXcNqA2pDXgNrg1+DX0Nrg19Da0Npw13DXYNpw2oDXcNrw1/DX4Nrw1+Da4Npg12DXUNpg2nDXYNsA1/Da8NsA2ADX8NpQ11DXQNpQ2mDXUNsQ2ADbANsQ2BDYANpA10DXMNpA2lDXQNsg2BDbENow1zDXINow2kDXMNsw2BDbINog1yDXENog2jDXINtA2BDbMNoQ1xDXANoQ2iDXENtQ2BDbQNoA1wDW8NoA2hDXANtg2BDbUNnw1vDW4Nnw2gDW8Nng2fDW4NbQ2eDW4NnQ2eDW0Nig2CDYENig2DDYINig2EDYMNig2FDYQNig2GDYUNig2HDYYNig2IDYcNig2JDYgNig2BDbYNig22DbcNig23DbgNig24DbkNig25DboNbA2cDZ0NbA2dDW0Nuw2KDboNvA2KDbsNaw2cDWwNaw2bDZwNvQ2KDbwNiw2KDb0NjA2KDYsNag2bDWsNag2aDZsNaQ2aDWoNaQ2ZDZoNaA2YDZkNaA2ZDWkNZw2VDZYNZw2WDZcNZw2XDZgNZw2YDWgNZg2KDYwNZg2MDY0NZg2NDY4NZg2ODY8NZg2PDZANZg2QDZENZg2RDZINZg2SDZMNZg2TDZQNZg2UDZUNZg2VDWcNww3ADb4Nvw3DDb4Nwg3ADcMNwQ3ADcINAg3CDTINAg3BDcINxQ3GDcQN7A3jDe0N7g3tDeMN6w3jDewN7w3uDeMN8A3vDeMN6g3jDesN8Q3wDeMN8g3xDeMN6Q3jDeoN8w3yDeMN9A3zDeMN5Q30DeMN6A3jDekN5w3jDegN5A3lDeMNLA7bDdwNKw7aDdsNKw7bDSwOLQ7cDd0NLQ4sDtwNKg7ZDdoNKg7aDSsOLg7dDd4NLg4tDt0NKQ7YDdkNKQ7ZDSoOLw7eDd8NLw4uDt4NKA7XDdgNKA7YDSkOMA7fDeANMA4vDt8NJw7WDdcNJw7XDSgOMQ7gDeENMQ4wDuANJg7WDScOJg7VDdYNMg4xDuENMg7hDeINJQ7UDdUNJQ7VDSYOMw4yDuINJA7TDdQNJA7UDSUONA4zDuINIw7SDdMNIw7TDSQONQ40DuINIg7RDdINIg7SDSMONg41DuIN9Q3iDeYN9g3iDfUN9w3iDfYN+A3iDfcN+Q3iDfgNIQ7QDdENIQ7RDSIO+g3iDfkN+w3iDfoNNw42DuIN/A03DuIN/A3iDfsN/Q03DvwNIA7PDdANIA7QDSEOOA79Df4NOA7+Df8NOA7/DQAOOA43Dv0NHw7PDSAOOQ4ADgEOOQ4BDgIOOQ44DgAOzg3PDR8OHg7ODR8OOg4CDgMOOg4DDgQOOg4EDgUOOg45DgIOOw4FDgYOOw4GDgcOOw46DgUOzQ3ODR4OzQ0eDh0OPA4HDggOPA4IDgkOPA4JDgoOPA47DgcOPQ48DgoOPQ4KDgsOzA3NDR0OzA0dDhwOPg49DgsODA4+DgsODQ4MDgsOyw3MDRwOyw0cDhsOyg3LDRsOyg0bDhoOyQ3KDRoOyQ0aDhkOyA3JDRkOyA0XDhYOyA0YDhcOyA0ZDhgOxw0NDgsOxw3IDRYOxw0ODg0Oxw0PDg4Oxw0QDg8Oxw0RDhAOxw0SDhEOxw0TDhIOxw0UDhMOxw0VDhQOxw0WDhUO4g3jDecN4g3nDeYNXA5ADj8OXA5BDkAOXQ5CDkEOXQ5DDkIOXQ5BDlwOXg5DDl0OXw5EDkMOXw5DDl4OYA5FDkQOYA5GDkUOYA5EDl8OYQ5GDmAOYg5HDkYOYg5GDmEOYw5IDkcOYw5HDmIOZA5JDkgOZA5KDkkOZA5IDmMOZQ5KDmQOZg5KDmUOZg5LDkoOZw5LDmYOZw5MDksOZw5NDkwOaA5NDmcOaA5ODk0OaQ5ODmgOag5PDk4Oag5ODmkOaw5PDmoOaw5QDk8ObA5RDlAObA5QDmsObQ5SDlEObQ5RDmwObg5TDlIObg5SDm0Obw5UDlMObw5VDlQObw5TDm4OcA5VDm8OcQ5WDlUOcQ5XDlYOcQ5VDnAOcg5YDlcOcg5XDnEOcw5YDnIOdA5ZDlgOdA5YDnMOWw5aDlkOWw5ZDnQOmg51DsEHmg7BB8YHmw52DnUOmw51DpoOnA53DnYOnA52DpsOnQ53DpwOng54DncOng53Dp0Onw7GB8cHnw6aDsYHoA55DngOoA54Dp4OoQ6aDp8OoQ6bDpoOog6bDqEOog6cDpsOow56DnkOow55DqAOpA6cDqIOpA6dDpwOpQ57DnoOpQ56DqMOpg6eDp0Opg6dDqQOpw7HB8gHpw6fDscHqA57DqUOqA58DnsOqQ6gDp4OqQ6eDqYOqg6hDp8Oqg6fDqcOqw59DnwOqw58DqgOrA6hDqoOrA6iDqEOrQ6gDqkOrQ6jDqAOrg59DqsOrw6iDqwOrw6kDqIOsA6jDq0OsA6lDqMOsQ5+Dn0OsQ59Dq4Osg6mDqQOsg6kDq8Osw7IB8kHsw6nDsgHtA6oDqUOtA6lDrAOtQ6pDqYOtQ6mDrIOtg5/Dn4Otg5+DrEOtw6nDrMOtw6qDqcOuA6oDrQOuA6rDqgOuQ6sDqoOuQ6qDrcOug6pDrUOug6tDqkOuw6ADn8Ouw6BDoAOuw6UDoEOuw5/DrYOvA6rDrgOvA6uDqsOvQ6sDrkOvQ6vDqwOvg6wDq0Ovg6tDroOvw6uDrwOvw6xDq4OwA6yDq8OwA6vDr0OwQ7JB8oHwQ6zDskHwg60DrAOwg6wDr4Oww61DrIOww6yDsAOxA62DrEOxA6xDr8OxQ6zDsEOxQ63DrMOxg68DrgOxg64DrQOxg60DsIOxw63DsUOxw65DrcOyA66DrUOyA61DsMOyQ7KB8UHyQ7FB4IOyQ6CDoMOyQ7BDsoHyg6VDpQOyg6UDrsOyg62DsQOyg67DrYOyw68DsYOzA65DscOzA69DrkOzQ6DDoQOzQ7JDoMOzQ7BDskOzQ7FDsEOzg66DsgOzg6+DroOzw6/DrwOzw68DssO0A69DswO0A7ADr0O0Q7HDsUO0Q6EDoUO0Q7NDoQO0Q7FDs0O0g7CDr4O0g6+Ds4O0w7DDsAO0w7ADtAO1A7EDr8O1A6/Ds8O1Q7HDtEO1Q7RDoUO1Q6FDoYO1Q7QDswO1Q7MDscO1g7CDtIO1g7GDsIO1w7DDtMO1w7IDsMO2A6GDocO2A7VDoYO2A7QDtUO2Q7KDsQO2Q6WDpUO2Q7EDtQO2Q7UDpYO2Q6VDsoO2g7GDtYO2g7LDsYO2w7TDtAO2w7XDtMO2w7QDtgO2w7YDocO3A7ODsgO3A7IDtcO3Q7PDssO3Q7LDtoO3g7bDocO3g7XDtsO3w7ODtwO3w7SDs4O4A7PDt0O4A6WDtQO4A7UDs8O4Q7cDtcO4Q7XDt4O4g7WDtIO4g7SDt8O4w6XDpYO4w7gDpcO4w6WDuAO5A7aDtYO5A7WDuIO5Q7iDt8O5Q7fDtwO5Q7cDuEO5g6HDogO5g7eDocO5w7iDuUO6A7dDtoO6A7aDuQO6Q7iDucO6Q7kDuIO6g7eDuYO6g7hDt4O6w7dDugO6w7gDt0O6w6XDuAO7A7oDuQO7A7kDukO7Q7hDuoO7Q7lDuEO7g6IDokO7g6JDooO7g6KDosO7g7mDogO7w6XDusO7w6YDpcO8A7nDuUO8A7lDu0O8Q7oDuwO8Q7rDugO8g7uDosO8g7qDuYO8g7mDu4O8g6LDowO8w7pDucO8w7nDvAO9A7vDusO9A6YDu8O9A7rDvEO9Q7wDu0O9Q6MDo0O9Q7qDvIO9Q7yDowO9Q7tDuoO9g7sDukO9g7pDvMO9g7xDuwO9w6NDo4O9w7wDvUO9w71Do0O+A70DvEO+A7xDvYO+Q6ODo8O+Q73Do4O+Q7wDvcO+Q7zDvAO+g6ZDpgO+g6YDvQO+g70DvgO+w6PDpAO+w75Do8O+w72DvMO+w7zDvkO/A6QDpEO/A76DvgO/A77DpAO/A74DvYO/A72DvsO/Q78DpEO/Q76DvwO/Q6RDpIO/Q6SDpMO/Q6TDpkO/Q6ZDvoOwQf+DssHdQ7+DsEHdg7/Dv4Odg4AD/8Odg7+DnUOdw4AD3YOeA4BDwAPeA4AD3cOeQ4CDwEPeQ4DDwIPeQ4BD3gOeg4DD3kOew4EDwMPew4FDwQPew4DD3oOfA4FD3sOfQ4GDwUPfQ4FD3wOfg4HDwYPfg4GD30Ofw4IDwcPfw4HD34OgA4JDwgPgA4KDwkPgA4ID38OgQ4KD4AOCg8cDwkPHQ8LD8wHHQ/MB80HHg8MDwsPHg8LDx0PHw8NDwwPHw8MDx4PIA/NB84HIA8dD80HIQ8ODw0PIQ8NDx8PIg8dDyAPIg8eDx0PIw8PDw4PIw8ODyEPJA8eDyIPJA8fDx4PJQ8QDw8PJQ8PDyMPJg8gD84HJg/OB88HJw8hDx8PJw8fDyQPKA8RDxAPKA8QDyUPKQ8gDyYPKQ8iDyAPKg8jDyEPKg8hDycPKw8SDxEPKw8RDygPLA8iDykPLA8kDyIPLQ8jDyoPLQ8lDyMPLg8TDxIPLg8SDysPLw/PB9AHLw8mD88HMA8nDyQPMA8kDywPMQ8lDy0PMQ8oDyUPMg8UDxMPMg8TDy4PMw8mDy8PMw8pDyYPNA8qDycPNA8nDzAPNQ8oDzEPNQ8rDygPNg8VDxQPNg8UDzIPNw8pDzMPNw8sDykPOA8qDzQPOA8tDyoPOQ8rDzUPOQ8uDysPOg/QB9EHOg/RB8sHOg/LB/4OOg8vD9AHOw8WDxUPOw8XDxYPOw8YDxcPOw8VDzYPPA8sDzcPPA8wDywPPQ8tDzgPPQ8xDy0PPg8uDzkPPg8yDy4PPw/+Dv8OPw//DgAPPw8zDy8PPw8vDzoPPw86D/4OQA80DzAPQA8wDzwPQQ81DzEPQQ8xDz0PQg82DzIPQg8yDz4PQw83DzMPQw8/DwAPQw8zDz8PRA84DzQPRA80D0APRQ85DzUPRQ81D0EPRg8ZDxgPRg82D0IPRg8YDzsPRg87DzYPRw8ADwEPRw88DzcPRw9DDwAPRw83D0MPSA84D0QPSA89DzgPSQ8+DzkPSQ85D0UPSg8BDwIPSg9HDwEPSg9ADzwPSg88D0cPSw89D0gPSw9BDz0PTA8+D0kPTA9CDz4PTQ8CDwMPTQ9KDwIPTQ9AD0oPTQ9ED0APTg9BD0sPTg9FD0EPTw9CD0wPTw8aDxkPTw8ZD0YPTw9GD0IPUA9NDwMPUA9ED00PUA8DDwQPUA9ID0QPUQ9FD04PUQ9JD0UPUg9QDwQPUg8EDwUPUg9ID1APUg8FDwYPUg9LD0gPUw9MD0kPUw9JD1EPVA9RD04PVA9LD1IPVA9OD0sPVA9SDwYPVQ9PD0wPVQ8aD08PVQ9MD1MPVQ8bDxoPVg8GDwcPVg9UDwYPVg9TD1EPVg9RD1QPVw8HDwgPVw8IDwkPVw9TD1YPVw9WDwcPWA8JDxwPWA9XDwkPWA8cDxsPWA9VD1MPWA8bD1UPWA9TD1cPCw9ZD9UHCw/VB8wHDA9aD1kPDA9ZDwsPDQ9bD1oPDQ9cD1sPDQ9aDwwPDg9cDw0PDw9dD1wPDw9cDw4PEA9eD10PEA9dDw8PEQ9fD14PEQ9eDxAPEg9gD18PEg9fDxEPEw9hD2APEw9gDxIPFA9iD2EPFA9hDxMPFQ9jD2IPFQ9iDxQPFg9kD2MPFg9lD2QPFg9jDxUPFw9lDxYP1wdmD9YHdA9nD2YPdA9mD9cHdQ9oD2cPdQ9nD3QPdg9pD2gPdg9oD3UPdw9qD2kPdw9pD3YPeA9rD2oPeA9qD3cPeQ9sD2sPeQ9rD3gPeg9sD3kPew9tD2wPew9uD20Pew9sD3oPfA9uD3sPfQ9vD24PfQ9wD28PfQ9uD3wPfg9wD30Pfw9xD3APfw9yD3EPfw9wD34Pcw9yD38Pkw90D9cHkw/XB/MHlA91D3QPlA90D5MPlQ92D3UPlQ91D5QPlg/zB/QHlg+TD/MHlw93D3YPlw92D5UPmA+TD5YPmA+UD5MPmQ94D3cPmQ93D5cPmg+UD5gPmg+VD5QPmw95D3gPmw94D5kPnA/0B/UHnA+WD/QHnQ+VD5oPnQ+XD5UPng95D5sPng96D3kPnw+WD5wPnw+YD5YPoA+ZD5cPoA+XD50PoQ97D3oPoQ96D54Pog+aD5gPog+YD58Pow+ZD6APow+bD5kPpA/1B/YHpA+cD/UHpQ98D3sPpQ97D6EPpg+dD5oPpg+aD6IPpw+bD6MPpw+eD5sPqA+cD6QPqA+fD5wPqQ99D3wPqQ98D6UPqg+gD50Pqg+dD6YPqw+hD54Pqw+eD6cPrA+iD58PrA+fD6gPrQ9+D30PrQ99D6kPrg+jD6APrg+gD6oPrw+kD/YHrw/2B/cHsA+hD6sPsA+lD6EPsQ+mD6IPsQ+iD6wPsg9/D34Psg9zD38Psg+ND3MPsg9+D60Psw+jD64Psw+nD6MPtA+oD6QPtA+kD68PtQ+pD6UPtQ+lD7APtg+mD7EPtg+qD6YPtw+rD6cPtw+nD7MPuA+sD6gPuA+oD7QPuQ+tD6kPuQ+pD7UPug+qD7YPug+uD6oPuw/3B/gHuw/4B/IHuw/yB4APuw+vD/cHvA+wD6sPvA+rD7cPvQ+xD6wPvQ+sD7gPvg+tD7kPvg+OD40Pvg+yD60Pvg+ND7IPvw+zD64Pvw+uD7oPwA+AD4EPwA+0D68PwA+7D4APwA+vD7sPwQ+wD7wPwQ+1D7APwg+2D7EPwg+xD70Pww+zD78Pww+3D7MPxA+0D8APxA+BD4IPxA+4D7QPxA/AD4EPxQ+1D8EPxQ+5D7UPxg+6D7YPxg+2D8IPxw+3D8MPxw+8D7cPyA+9D7gPyA/ED4IPyA+CD4MPyA+4D8QPyQ+5D8UPyQ+PD44PyQ++D7kPyQ+OD74Pyg+/D7oPyg+6D8YPyw+8D8cPyw/FD8EPyw/BD7wPzA+9D8gPzA/ID4MPzA+DD4QPzA/CD70PzQ+/D8oPzQ/DD78Pzg/FD8sPzw+ED4UPzw/GD8IPzw/CD8wPzw/MD4QP0A/DD80P0A/HD8MP0Q/JD8UP0Q+QD48P0Q+PD8kP0Q/FD84P0g+FD4YP0g/KD8YP0g/PD4UP0g/GD88P0w/HD9AP0w/LD8cP1A/ND8oP1A+GD4cP1A+HD4gP1A/SD4YP1A/KD9IP1Q/OD8sP1Q/LD9MP1g/QD80P1g/UD4gP1g/ND9QP1w+RD5AP1w/RD84P1w/OD9UP1w+QD9EP2A/QD9YP2A+ID4kP2A/TD9AP2A/WD4gP2Q+JD4oP2Q/YD4kP2Q/VD9MP2Q/TD9gP2g+KD4sP2g+LD4wP2g+SD5EP2g+MD5IP2g+RD9cP2g/ZD4oP2g/XD9UP2g/VD9kP3A+AD/IH3A/yB/oH3Q+BD4AP3Q+AD9wP3g+CD4EP3g+BD90P3w+DD4IP3w+ED4MP3w+CD94P4A+ED98P4Q+FD4QP4Q+ED+AP4g+GD4UP4g+FD+EP4w+HD4YP4w+ID4cP4w+GD+IP5A+JD4gP5A+ID+MP5Q+JD+QP5g+KD4kP5g+JD+UP5w+LD4oP5w+KD+YP2w+MD4sP2w+LD+cP9A8AEPMPARDcD/oHARD6BxAIAhDdD9wPAhDcDwEQAxDeD90PAxDdDwIQBBAQCBEIBBABEBAIBRDfD94PBRDeDwMQBhACEAEQBhABEAQQBxDfDwUQBxDgD98PCBADEAIQCBACEAYQCRDhD+APCRDgDwcQChARCBIIChAEEBEICxADEAgQCxAFEAMQDBDiD+EPDBDhDwkQDRAEEAoQDRAGEAQQDhAHEAUQDhAFEAsQDxDjD+IPDxDiDwwQEBAIEAYQEBAGEA0QERAJEAcQERAHEA4QEhDkD+MPEhDjDw8QExASCBMIExAKEBIIFBAIEBAQFBALEAgQFRAJEBEQFRAMEAkQFhDlD+QPFhDkDxIQFxAKEBMQFxANEAoQGBALEBQQGBAOEAsQGRAPEAwQGRAMEBUQGhDmD+UPGhDlDxYQGxAQEA0QGxANEBcQHBAOEBgQHBAREA4QHRAPEBkQHRASEA8QHhDnD+YPHhDbD+cPHhD1D9sPHhDmDxoQHxATCBQIHxATEBMIIBAQEBsQIBAUEBAQIRAVEBEQIRAREBwQIhAWEBIQIhASEB0QIxAXEBMQIxATEB8QJBAYEBQQJBAUECAQJRAZEBUQJRAVECEQJhAWECIQJhAaEBYQJxAXECMQJxAbEBcQKBAcEBgQKBAYECQQKRAZECUQKRAdEBkQKhAaECYQKhD2D/UPKhD1Dx4QKhAeEBoQKxAUCBUIKxAfEBQILBAbECcQLBAgEBsQLRAhEBwQLRAcECgQLhAdECkQLhAiEB0QLxAjEB8QLxAfECsQMBAgECwQMBAkECAQMRAhEC0QMRAlECEQMhAmECIQMhAiEC4QMxAnECMQMxAjEC8QNBAoECQQNBAkEDAQNRAlEDEQNRApECUQNhAmEDIQNhD3D/YPNhD2DyoQNhAqECYQNxAVCBYINxArEBUIOBAsECcQOBAnEDMQORAtECgQORAoEDQQOhApEDUQOhAuECkQOxArEDcQOxAvECsQPBAwECwQPBAsEDgQPRAtEDkQPRAxEC0QPhAyEC4QPhAuEDoQPxAzEC8QPxAvEDsQQBAwEDwQQBA0EDAQQRA6EDUQQRA1EDEQQRAxED0QQhD3DzYQQhD4D/cPQhA2EDIQQhAyED4QQxAWCBcIQxA3EBYIRBAzED8QRBA4EDMQRRA5EDQQRRA0EEAQRhA6EEEQRxA7EDcQRxA3EEMQSBA4EEQQSBA8EDgQSRA9EDkQSRA5EEUQShA6EEYQShA+EDoQSxA7EEcQSxA/EDsQTBA8EEgQTBBAEDwQTRA9EEkQTRBBED0QThA+EEoQThD5D/gPThBCED4QThD4D0IQTxAXCBgITxBDEBcIUBA/EEsQUBBEED8QURBAEEwQURBFEEAQUhBKEEYQUhBBEE0QUhBGEEEQUxBHEEMQUxBDEE8QVBBIEEQQVBBEEFAQVRBFEFEQVRBJEEUQVhBKEFIQVxBLEEcQVxBHEFMQWBBMEEgQWBBIEFQQWRBNEEkQWRBJEFUQWhBOEEoQWhD5D04QWhBKEFYQWhD6D/kPWxAYCBkIWxBPEBgIXBBLEFcQXBBQEEsQXRBMEFgQXRBREEwQXhBSEE0QXhBNEFkQXxBTEE8QXxBPEFsQYBBQEFwQYBBUEFAQYRBREF0QYRBVEFEQYhBWEFIQYhBSEF4QYxBXEFMQYxBTEF8QZBBYEFQQZBBUEGAQZRBVEGEQZRBZEFUQZhD7D/oPZhBaEFYQZhD6D1oQZhBWEGIQZxAZCBoIZxBbEBkIaBBXEGMQaBBcEFcQaRBdEFgQaRBYEGQQahBZEGUQahBeEFkQaxBbEGcQaxBfEFsQbBBcEGgQbBBgEFwQbRBdEGkQbRBhEF0QbRBlEGEQbhBeEGoQbhBiEF4QbxBfEGsQbxBjEF8QcBBgEGwQcBBkEGAQcRBlEG0QchBmEGIQchD8D/sPchD7D2YQchBiEG4QcxAaCBsIcxAbCA8IcxAPCOgPcxDoD+kPcxBnEBoIcxBrEGcQdBBjEG8QdBBoEGMQdRBpEGQQdRBkEHAQdhBuEGoQdhBlEHEQdhBqEGUQdxBzEOkPdxBrEHMQdxBvEGsQeBBoEHQQeBBsEGgQeRBpEHUQeRBtEGkQehBuEHYQexDpD+oPexB3EOkPexBvEHcQfBBsEHgQfBBwEGwQfRBxEG0QfRBtEHkQfhByEG4QfhD9D/wPfhBuEHoQfhD8D3IQfxDqD+sPfxB4EHQQfxBvEHsQfxB7EOoPfxB0EG8QgBB1EHAQgBBwEHwQgRBxEH0QgRB2EHEQghDrD+wPghDsD+0PghB4EH8QghB/EOsPgxB5EHUQgxB1EIAQhBB6EHYQhBB2EIEQhRB8EHgQhRB4EIIQhRCCEO0PhRCAEHwQhhB9EHkQhhB5EIMQhxD9D34QhxD+D/0PhxB6EIQQhxB+EHoQiBDtD+4PiBCDEIAQiBCFEO0PiBCAEIUQiRCBEH0QiRB9EIYQihCDEIgQihDuD+8PihCIEO4PixCBEIkQixCEEIEQjBCDEIoQjBDvD/APjBCGEIMQjBCKEO8PjBCJEIYQjRCHEIQQjRCEEIsQjRD/D/4PjRD+D4cQjhCJEIwQjhDwD/EPjhCMEPAPjxCJEI4QjxDxD/IPjxCOEPEPjxCLEIkQjxCNEIsQkBCNEI8QkBD/D40QkBCPEPIPkBDyD/MPkBAAEP8PkBDzDwAQkhDoDw8IkhAPCB8IkxDpD+gPkxDoD5IQlBDqD+kPlBDpD5MQlRDrD+oPlRDsD+sPlRDqD5QQlhDsD5UQlxDtD+wPlxDsD5YQmBDuD+0PmBDtD5cQmRDvD+4PmRDuD5gQmhDwD+8PmhDxD/APmhDvD5kQmxDxD5oQnBDyD/EPnBDxD5sQnRDzD/IPnRDyD5wQkRD0D/MPkRDzD50QpBCSEB8IpBAfCCcIpRCTEJIQpRCSEKQQphCUEJMQphCTEKUQpxAnCCgIpxCkECcIqBCVEJQQqBCUEKYQqRCkEKcQqRClEKQQqhCWEJUQqhCVEKgQqxClEKkQqxCmEKUQrBCXEJYQrBCWEKoQrRCnECgIrRAoCCkIrhCmEKsQrhCoEKYQrxCXEKwQrxCYEJcQsBCpEKcQsBCnEK0QsRCoEK4QsRCqEKgQshCZEJgQshCYEK8QsxCrEKkQsxCpELAQtBCqELEQtBCsEKoQtRCaEJkQtRCZELIQthApCCoIthCtECkItxCuEKsQtxCrELMQuBCsELQQuBCvEKwQuRCbEJoQuRCaELUQuhCwEK0QuhCtELYQuxCuELcQuxCxEK4QvBCyEK8QvBCvELgQvRCcEJsQvRCbELkQvhCwELoQvhCzELAQvxC0ELEQvxCxELsQwBC1ELIQwBCyELwQwRCdEJwQwRCREJ0QwRCeEJEQwRCcEL0QwhAqCCsIwhC2ECoIwxC3ELMQwxCzEL4QxBC4ELQQxBC0EL8QxRC1EMAQxRC5ELUQxhC6ELYQxhC2EMIQxxC7ELcQxxC3EMMQyBC8ELgQyBC4EMQQyRC5EMUQyRC9ELkQyhC+ELoQyhC6EMYQyxC/ELsQyxC7EMcQyxDEEL8QzBDAELwQzBC8EMgQzRCfEJ4QzRCeEMEQzRDBEL0QzRC9EMkQzhArCCwIzhAsCNUHzhDVB1kPzhDCECsIzxDDEL4QzxC+EMoQ0BDEEMsQ0RDAEMwQ0RDFEMAQ0hDGEMIQ0hBZD1oP0hDCEM4Q0hDOEFkP0xDDEM8Q0xDHEMMQ1BDEENAQ1BDIEMQQ1RDFENEQ1RDJEMUQ1hDSEFoP1hBaD1sP1hDGENIQ1hDKEMYQ1xDHENMQ1xDLEMcQ2BDIENQQ2BDMEMgQ2RDJENUQ2RCgEJ8Q2RCfEM0Q2RDNEMkQ2hDKENYQ2hDWEFsP2hBbD1wP2hDPEMoQ2xDLENcQ2xDQEMsQ3BDMENgQ3BDREMwQ3RBcD10P3RDaEFwP3RDTEM8Q3RDPENoQ3hDQENsQ3hDUENAQ3xDVENEQ3xDRENwQ4BBdD14P4BDdEF0P4BDTEN0Q4BDXENMQ4RDUEN4Q4RDYENQQ4hDZENUQ4hChEKAQ4hDVEN8Q4hCgENkQ4xBeD18P4xDbENcQ4xDgEF4P4xDXEOAQ5BDYEOEQ5BDcENgQ5RDjEF8P5RBfD2AP5RDeENsQ5RDbEOMQ5hDcEOQQ5hDfENwQ5xDhEN4Q5xBgD2EP5xDlEGAP5xDeEOUQ6BChEOIQ6BCiEKEQ6BDiEN8Q6BDfEOYQ6RDnEGEP6RBhD2IP6RDkEOEQ6RDhEOcQ6hDkEOkQ6hBiD2MP6hBjD2QP6hDpEGIP6hDmEOQQ6hDoEOYQ6xDqEGQP6xBkD2UP6xCjEKIQ6xBlD6MQ6xCiEOgQ6xDoEOoQ7BBDCEII9hBCCEEI9hDsEEII9xBBCEAI9xD2EEEI+BD3EEAIPwj4EEAI+RD4ED8IPgj5ED8I+hD5ED4IPQj7EPoQPQj6ED4IPAj1EPsQPAj7ED0IOwj1EDwIOgj1EDsIOQj1EDoIOAjuEPUQOAj1EDkINwjuEDgINgjuEDcILggtCO0QLgjtEPQQNQjuEDYILwguCPQQLwj0EPMQNAjuEDUINAjvEO4QMAgvCPMQMAjzEPIQMwjwEO8QMwjvEDQIMQgwCPIQMQjyEPEQMgjwEDMIMggxCPEQMgjxEPAQ/RAEEfwQ/RAFEQQR/hAGEQUR/hAFEf0Q/xAHEQYR/xAGEf4QABEIEQcRABEHEf8QAREJEQgRAREIEQARAhEKEQkRAhEJEQERIBELEQoRIBEKEQIRAxEgEQIRIREMEQsRIRELESARIhENEQwRIhEMESERIxEOEQ0RIxENESIRJBEPEQ4RJBEOESMRHxEQEQ8RHxEPESQRGRERERARGREfERgRGREQER8RGhESERERGhERERkRGxESERoRGxETERIRHBETERsRHBEUERMRHREUERwRHREVERQRHhEVER0RHhEWERURFxEWER4RKhGBCoIKKRGACoEKKRGBCioRKxGCCoMKKxEqEYIKKBF/CoAKKBGACikRLBGDCoQKLBErEYMKJxF7CnwKJxF8Cn0KJxF9Cn4KJxF+Cn8KJxF/CigRLRGECoUKLREsEYQKJhGFCnAKJhEtEYUKLhF3CngKLhF4CnkKLhF5CnoKLhF6CnsKLhF7CicRNBF2CncKNBF3Ci4RMxF2CjQRdQp2CjMRMhF1CjMRdAp1CjIRMRF0CjIRcwoxETARcwp0CjERcgpzCjARcgowES8RcQpyCi8RcQovESURYgpxCiURWBE2ETURWBE1EVcRWRE3ETYRWRE2EVgRWhE4ETcRWhE3EVkRWxE5ETgRWxE4EVoRXBE6ETkRXBE5EVsRXRE7EToRXRE6EVwRURE8ETsRURE7EV0RVhFREV0RUhE9ETwRUhE8EVERUxE+ET0RUxE9EVIRVBE/ET4RVBE+EVMRVRFAET8RVRE/EVQRUBFBEUARUBFAEVURShFCEUERShFQEUkRShFBEVARSxFDEUIRSxFCEUoRTBFDEUsRTBFEEUMRTRFEEUwRTRFFEUQRThFFEU0RThFGEUURTxFGEU4RTxFHEUYRSBFHEU8RpBF0EXURoxF0EaQRoxFzEXQRpRGkEXURpRF1EXYRohFzEaMRohFyEXMRphGlEXYRphF2EXcRoRFyEaIRpxGmEXcRpxF3EXgRoBFyEaERqBGnEXgRqBF4EXkRnxFyEaARqRF5EXoRqRGoEXkRnhFyEZ8RqhF6EXsRqhGpEXoRqxF7EXwRqxGqEXsRrBGrEXwRrBF8EX0RrRF9EX4RrRGsEX0RcRFyEZ4RcRGcEZsRcRGdEZwRcRGeEZ0RmhFxEZsRrhF+EX8RrhGtEX4RmRFwEXERmRFxEZoRrxGuEX8RrxF/EYARmBFwEZkRbxFwEZgRsBGvEYARgRGwEYARlxFvEZgRsRGwEYERbhFvEZcRghGxEYERlhFuEZcRshGxEYIRbRFuEZYRgxGyEYIRlRFtEZYRsxGyEYMRbBGVEZQRbBFtEZURXhG0EbMRXhGzEYMRtRG0EV4RaxFsEZQRaxGUEZMRthG1EV4RahFrEZMRahGTEZIRhBG2EV4RaRFqEZIRaRGSEZERaBFpEZERaBGREZARZxFoEZARZxGQEY8RZhGPEY4RZhFnEY8RZRGOEY0RZRFmEY4RXxGEEV4RXxGFEYQRXxGGEYURXxGHEYYRXxGIEYcRZBGNEYwRZBFlEY0RYBGIEV8RYBGJEYgRYxGMEYsRYxFkEYwRYRGJEWARYRGKEYkRYhGLEYoRYhGKEWERYhFjEYsRyhG3EfoMyhH6DPsMyxG4EbcRyxG3EcoRzBG5EbgRzBG4EcsRzRG6EbkRzRG5EcwRzhH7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FN8UrRTgFKwUrRThFOAUrhThFK0UrhTiFOEUrxTjFOIUrxTiFK4UsBTkFOMUsBTjFK8UsRTlFOQUsRTkFLAUshTmFOUUshTlFLEUsxTnFOYUsxTmFLIUtBToFOcUtBTnFLMUtRTpFOgUtRToFLQUthTqFOkUthTpFLUUtxTrFOoUtxTqFLYUuBTrFLcUuBTsFOsUuRTsFLgUuRTtFOwUuhTtFLkUuhTuFO0UuxTuFLoUuxTvFO4UvBTvFLsUvBTwFO8UvRTwFLwUvRTxFPAUvhTxFL0UvhTyFPEUvxTyFL4UvxTzFPIUwBTzFL8UwBT0FPMUwRT0FMAUwRT1FPQUwhT1FMEUwhT2FPUUwxT2FMIUwxT3FPYUxBT3FMMUxBT4FPcUxRT4FMQUxRT5FPgU/BT7FPoUxhT5FMUUxhT6FPkUxxT6FMYUyBT8FPoUyBT6FMcUyBT9FPwUyRT9FMgUyRT+FP0UABX/FP4UyhT+FMkUyhQAFf4UyxQAFcoUyxQBFQAVzBQBFcsUzBQCFQEVzRQCFcwUzRQDFQIVzhQDFc0UzhQEFQMVzxQFFQQVzxQEFc4U0BQGFQUV0BQFFc8U0RQHFQYV0RQGFdAU0hQIFQcV0hQHFdEU0xTUFAgV0xQIFdIUoRTUFNMUYxU4FTcVZBU4FWMVZBU5FTgVYhVjFTcVYhU3FTYVZRU5FWQVZRU6FTkVYRViFTYVYRU2FTUVZhU6FWUVZhU7FToVYBVhFTUVYBU1FTQVZxU7FWYVZxU8FTsVXxVgFTQVXxU0FTMVaBU8FWcVaBU9FTwVXhUzFTIVXhVfFTMVPxU9FWgVPxU+FT0VQhU/FWgVQRVCFWgVQBVBFWgVXRUyFTEVXRVeFTIVXBVdFTEVWxUxFTAVWxVcFTEVWhUwFS8VWhVbFTAVWRUvFS4VWRVaFS8VWBUuFS0VWBVZFS4VERVpFWoVVxUtFSwVVxVYFS0VaxUPFRAVaxUQFREVaxURFWoVVhVXFSwVEhUJFQoVEhUKFQsVEhULFQwVEhUMFQ0VEhUNFQ4VbBUPFWsVbBUOFQ8VbBUSFQ4VKxVWFSwVVRVWFSsVExUSFWwVExVsFW0VKhVVFSsVVBVVFSoVFBUTFW0VFBVtFW4VKRVUFSoVUxVUFSkVFRVuFW8VFRUUFW4VKBVTFSkVUhVTFSgVFhVvFXAVFhUVFW8VJxVSFSgVJxVRFVIVFxVwFXEVFxUWFXAVJhVRFScVJhVQFVEVGBVxFUMVGBUXFXEVJRVQFSYVJRVPFVAVGRVDFUQVGRUYFUMVJBVOFU8VJBVPFSUVGhUZFUQVGhVEFUUVIxVNFU4VIxVOFSQVGxVFFUYVGxUaFUUVIhVMFU0VIhVNFSMVHBVGFUcVHBUbFUYVIRVMFSIVIRVLFUwVHRUcFUcVHRVHFUgVIBVLFSEVIBVKFUsVHhVIFUkVHhUdFUgVHxVKFSAVHxUeFUkVHxVJFUoVLhOAFS0TnxV/FYAVnxWAFS4TnhV+FX8VnhV/FZ8VnRV9FX4VnRV+FZ4VnBV8FX0VnBV9FZ0VmxV7FXwVmxV8FZwVmhV6FXsVmhV7FZsVmRV5FXoVmRV6FZoVmBV4FXkVmBV5FZkVlxV4FZgVlhV3FXgVlhV4FZcVlRV3FZYVlBV2FXcVlBV3FZUVkxV2FZQVkhV2FZMVkhV1FXYVkRV1FZIVkBV1FZEVjxV0FXUVjxV1FZAVjhV0FY8VjRVzFXQVjRV0FY4VjBVzFY0VixVzFYwVihVzFYsViRVyFXMViRVzFYoViBVyFYkVhxVyFYgVhhVyFYcVhRVyFYYVgxWFFYIVhBWFFYMVgRVyFYUVgRWFFYQVuxUsEy0TuxWgFSwTuhWhFaAVuhWgFbsVuRWiFaEVuRWhFboVuBWjFaIVuBWiFbkVtxWkFaMVtxWjFbgVthWlFaQVthWkFbcVtRWmFaUVtRWlFbYVtBWnFaYVtBWmFbUVsxWoFacVsxWnFbQVshWpFagVshWoFbMVsRWqFakVsRWpFbIVsBWrFaoVsBWqFbEVrxWsFasVrxWrFbAVrhWtFawVrhWsFa8VVhReFK0VVhStFa4V5hMaE18U5hNfFLwV5hO8Fb0V5xPmE70VyhW9Fb4VyhXnE70V6RO+Fb8V6RPKFb4VyxW/FcAVyxXpE78V6xPAFcEV6xPLFcAV7BPBFcIV7BPrE8EVzBXCFcMVzBXsE8IVzRXDFcQVzRXMFcMV7xPEFcUV7xPNFcQVzhXFFcYVzhXvE8UV8RPGFccV8RPOFcYV8hPHFcgV8hPxE8cVzxXIFckVzxXyE8gVVxPJFVYTVxPPFckV3hWAFH8U3RXeFX8U3BXdFX8U2xV/FOwV2xXcFX8U2hXbFewV2RXaFewV2BXZFewV1xXYFewV1hXXFewV1RXWFewV1BXVFewV0xXUFewV0hXTFewV6xXfFdAV6hXrFdAV6RXqFdAV6BXpFdAV5xXoFdAV5hXnFdAV5RXmFdAV5BXQFdEV5BXRFdIV5BXlFdAV4xXSFewV4xXkFdIV4hXjFewV4BXhFewV4RXiFewVrhPBE6YTWBTLE8oTWBTAE8sToBWzEywTrRVdFKwVXhRdFK0V7RXCE8ET7RXDE8IT7RXEE8MT7RXBE64T7hWuE68T7hXtFa4T7xXFE8QT7xXtFe4V7xXEE+0V8BXuFa8T8BXvFe4V8RWvE7AT8RXwFa8T8hXxFfMV8hXGE8UT8hXHE8YT8hXwFfEV8hXFE+8V8hXvFfAV9BXzFfEV9BXxFbAT9RWwE7ET9RXzFfQV9RX0FbAT9hWxE7IT9hX1FbET9xX1FfYV9xXzFfUV+BVaFFkU+BXyFfMV+RX3FfYV+RX2FbIT+hVaFPgV+hX4FfMV+xWyE7MT+xWgFaEV+xWhFaIV+xWiFaMV+xWjFaQV+xX5FbIT+xWzE6AV/BX5FfsV/BWkFaUV/BXzFfcV/BX3FfkV/BX7FaQV/RVbFFoU/RVaFPoV/RX6FfMV/hXzFfwV/hX9FfMV/hVcFFsU/hVbFP0V/xWsFV0U/xWpFaoV/xWqFasV/xVcFP4V/xWrFawV/xVdFFwUABbIE8cTABbJE8gTABbKE8kTABZZFFgUABZYFMoTABbHE/IVARbyFfgVARZZFAAWARYAFvIVARb4FVkUAhapFf8VAhalFaYVAhamFacVAhanFagVAhaoFakVAhb/Ff4VAhb+FfwVAhb8FaUVGxMQFnAUDhQPFhAWDhQQFhsTDxQOFg8WDxQPFg4UERYNFg4WERYOFg8UERQMFg0WERQNFhEWEhYLFgwWEhYMFhEUExQKFgsWExQLFhIWFBQJFgoWFBQKFhMUFRQIFgkWFRQJFhQUExYHFggWExYIFhUUFxQGFgcWFxQHFhMWFBYFFgYWFBYGFhcUGRQEFgUWGRQFFhQWGhQDFgQWGhQEFhkUFRZXFAMWFRYDFhoUHBRXFBUWgRUsFnIVGRYWFhgWGhYWFhkWGxYWFhoWHBYWFhsWFxYWFhwWQBYXFhwWPxZAFhwWHRYwFjEWHRYxFjIWHRYyFjMWHRYzFjQWHRY0FjUWHRY1FjYWHRY2FjcWHRY3FjgWHRY4FjkWHRY5FjoWHRY6FjsWHRY7FjwWHRY8Fj0WHRY9Fj4WHRY+Fj8WHRY/FhwWHhYwFh0WHxYwFh4WIBYwFh8WIRYwFiAWIhYwFiEWKxaBFS0WKxYtFi4WKxYuFi8WKxYsFoEVKBYpFioWIxYwFiIWIxYrFi8WIxYvFjAWJhYnFigWJhYoFioWJBYrFiMWJRYmFioWJRYqFisWJRYrFiQWWhZvFHAUWhZBFm8UWRZCFkEWWRZBFloWWBZCFlkWVxZDFkIWVxZCFlgWVhZEFkMWVhZDFlcWVRZFFkQWVRZEFlYWVBZGFkUWVBZFFlUWUxZHFkYWUxZGFlQWUhZIFkcWUhZHFlMWURZJFkgWURZIFlIWUBZKFkkWUBZJFlEWTxZLFkoWTxZKFlAWThZMFksWThZLFk8WTRYrFkwWTRZMFk4WLBYrFk0WXBZbFl0WXBZdFl4WXxZgFmEWaRZeFl8WaRZcFl4WahZhFmIWahZfFmEWahZpFl8WaxZiFmMWaxZjFmgWaxZqFmIWbBZoFmcWbBZrFmgWbRZnFmYWbRZsFmcWbhZmFmUWbhZtFmYWbxZlFmQWbxZuFmUWbxRkFmIUbxRvFmQWnxZwFnEWnxaOFnAWnxaPFo4WnxaQFo8WnxaRFpAWnxaSFpEWoBaSFp8WoBaTFpIWoRaTFqAWohaTFqEWohaUFpMWohaVFpQWoxafFnEWpBagFp8WpBafFqMWpRahFqAWpRagFqQWphaiFqEWphahFqUWphaVFqIWpxajFnEWqBajFqcWqBakFqMWqRaWFpUWqRaVFqYWqhalFqQWqhakFqgWqxaXFpYWqxaYFpcWqxaWFqkWrBamFqUWrBalFqoWrRZxFnIWrRanFnEWrhaoFqcWrhanFq0WrxamFqwWrxapFqYWsBaoFq4WsBaqFqgWsRaYFqsWsRarFqkWsRapFq8WshaYFrEWsxaqFrAWsxasFqoWtBaZFpgWtBaYFrIWtRasFrMWtRavFqwWthaaFpkWthabFpoWthaZFrQWtxaxFq8WtxavFrUWuBatFnIWuRayFrEWuRaxFrcWuhauFq0Wuha4FnIWuhatFrgWuxa0FrIWuxayFrkWvBawFq4WvBauFroWvBa6FnIWvRabFrYWvRa0FrsWvRa2FrQWvhazFrAWvhawFrwWvxabFr0WwBacFpsWwBabFr8WwRazFr4WwRa1FrMWwhadFpwWwhacFsAWwxa3FrUWwxa1FsEWxBaeFp0WxBaLFp4WxBadFsIWxBbCFosWxRa5FrcWxRa3FsMWxhZyFnMWxxa5FsUWxxa7FrkWyBZyFsYWyBa8FnIWyRa7FscWyRa9FrsWyha+FrwWyha8FsgWyxa9FskWyxa/Fr0WzBa+FsoWzBbBFr4WzRa/FssWzRbAFr8WzhbBFswWzhbDFsEWzxbAFs0WzxaLFsIWzxbCFsAW0BbGFnMW0RbFFsMW0RbDFs4W0hbQFnMW0hbGFtAW0xaMFosW0xaLFs8W1BbFFtEW1BbHFsUW1RbGFtIW1RbIFsYW1RbSFnMW1hbJFscW1hbHFtQW1xbKFsgW1xbIFtUW2BbLFskW2BbJFtYW2RbKFtcW2RbMFsoW2hbNFssW2hbLFtgW2xbOFswW2xbRFs4W2xbMFtkW3BbPFs0W3BbNFtoW3RbRFtsW3haMFtMW3haNFowW3hbPFtwW3hbTFs8W3xbVFnMW3xZzFuAW4RbUFtEW4RbRFt0W4hbVFt8W4hbXFtUW4xbWFtQW4xbUFuEW5BbYFtYW5BbWFuMW5RbZFtcW5RbXFuIW5hbaFtgW5hbcFtoW5hbYFuQW5xZzFnQW5xbgFnMW6BbbFtkW6BbZFuUW6RbgFucW6RbnFnQW6hbcFuYW6xbbFugW6xbdFtsW7BbgFukW7BbpFnQW7BbfFuAW7BbiFt8W7RbcFuoW7RbqFokW7RaJFooW7RaKFo0W7RaNFt4W7RbeFtwW7hbdFusW7hbhFt0W7xbhFu4W7xbjFuEW8BbiFuwW8RbjFu8W8RbmFuQW8RbkFuMW8hbiFvAW8hblFuIW8hboFuUW8xbmFvEW9BboFvIW9RaJFuoW9RaIFokW9RbzFogW9RbmFvMW9RbqFuYW9hboFvQW9hbrFugW9xZ0FvgW9xbsFnQW+RbrFvYW+RbuFusW+hbvFu4W+hbuFvkW+xbwFuwW+xbsFvcW/BbxFu8W/Bb6FocW/BbvFvoW/RbyFvAW/RbwFvsW/haHFogW/hb8FocW/haIFvMW/hbzFvEW/hbxFvwW/xb0FvIW/xbyFv0WABd0FnUWABf4FnQWARf4FgAXARf3FvgWARcAF3UWAhf2FvQWAhf0Fv8WAxf3FgEXAxf7FvcWAxcBF3UWBBf5FvYWBBf2FgIXBReGFocWBReHFvoWBRf5FgQXBRf6FvkWBRcEF4YWBhf7FgMXBxf9FvsWBxf7FgYXCBf9FgcXCBf/Fv0WCRf/FggXCRcCF/8WChcCFwkXCheFFoYWChcJF4UWCheGFgQXChcEFwIXCxd1FgwXCxcDF3UWDRcDFwsXDRcGFwMXDhcHFwYXDhcGFw0XDxcIFwcXDxcHFw4XEBd1FnYWEBcMF3UWERcJFwgXERd4FoUWERcPF3gWEReFFgkXERcIFw8XEhcMFxAXEhcQF3YWExcLFwwXExcMFxIXExcSF3YWFBcNFwsXFBcLFxMXFRcNFxQXFRcOFw0XFRcPFw4XFhd5FngWFhd4Fg8XFhcVF3kWFhcPFxUXFxd2FhgXGRd2FhcXGRcTF3YWGhcUFxMXGhcVFxQXGhcZF3oWGhcTFxkXGxd2FncWGxd+Fn0WGxd/Fn4WGxeAFn8WGxeBFoAWGxeCFoEWGxeDFoIWGxeEFoMWGxd3FoQWGxcYF3YWHBd6FnkWHBcVFxoXHBd5FhUXHBcaF3oWHRd9FnwWHRcZFxcXHRcbF30WHRcXFxgXHRcYFxsXHhd7FnoWHhd8FnsWHhcdF3wWHhd6FhkXHhcZFx0XThdSF1EXThdPF1IXUxdRF1AXUxdOF1EXTRdOF1MXTBdNF1MXSxdMF1MXShdLF1MXSRdKF1MXSBdJF1MXVBdIF1MXRxdIF1QXRhdHF1QXRRdGF1QXRBdFF1QXQBdUF1UXQBdEF1QXQRdAF1UXQhdBF1UXQxdCF1UXPxdDF1UXPhc/F1UXPhdVF1YXPRc+F1YXPBc9F1YXOxc8F1YXOhc7F1YXORc6F1YXOBc5F1YXNxc4F1YXNhc3F1YXNRc2F1YXNBc1F1YXMxc0F1YXMhczF1YXMRcyF1YXMRdWF1cXMBcxF1cXLxcwF1cXLhcvF1cXLRcuF1cXLBctF1cXKxcsF1cXKhcrF1cXKRcqF1cXKBcpF1cXJxcoF1cXJhcnF1cXJRcmF1cXWBclF1cXJBclF1gXHxckF1gXIBdYF1kXIBcfF1gXIRcgF1kXIhdZF1oXIhchF1kXIxciF1oXrBdaF1sXrBcjF1oXrRdbF1wXrResF1sXrhdcF10XrhetF1wXrxddF14XrxeuF10XmBevF14XmReYF14XmheZF14XmxdeF18XmxeaF14XnBebF18XnRecF18XnhedF18XnxeeF18XoBefF18XoRegF18XohehF18XoxeiF18XpBejF18XpRekF18XphelF18XpxemF18XqBenF18XqReoF18XqhepF18XqxeqF18XcBarF18XcBZfF2AXcRZwFmAXcRZgF2EXchZxFmEXcxZyFmEXcxZhF2IXdBZzFmIXdBZiF2MXdRZ0FmMXdRZjF2QXhheFF2UXhBdlF4UXhxeGF2UXhxdlF2YXgxdlF4QXiBeHF2YXiReIF2YXiheJF2YXixeKF2YXdhZ1FmQXdhZlF4MXdhZkF2UXjBeLF2YXjReMF2YXjheNF2YXjxeOF2YXkBePF2YXkRdmF2cXkReQF2YXdxZ2FoMXkheRF2cXkxdnF2gXkxeSF2cXlBeTF2gXlReUF2gXlhdoF2kXlheVF2gXlxeWF2kXdxeXF2kXeBd3F2kXeBdpF2oXeRd4F2oXeRdqF2sXehd5F2sXehdrF2wXexd6F2wXexdsF20XfBd7F20XfRd8F20XfRdtF24Xfhd9F24XfhduF28Xfxd+F28XfxdvF3AXgBd/F3AXgReAF3AXgRdwF3EXgheBF3EXghdxF3IXcxd2F3IXdReCF3IXdRdyF3YXdBeCF3UXXxRgFLAXXxSwF7EXxBexF7IXxBeyF7MXxBezF7QXxBe0F7UXxBe1F7YXxBdfFLEXxRe2F7cXxRe3F7gXxRe4F7kXxRfEF7YXxhe5F7oXxhe6F7sXxhfFF7kXxxe7F7wXxxfGF7sXyBe8F70XyBfHF7wXyRe9F74XyRfIF70Xyhe+F78XyhfJF74XyxfKF78XzBe/F8AXzBfLF78XzRfAF8EXzRfMF8AXzhfNF8EXzhfBF8IXzxfOF8IXzxfCF8MX0BfPF8MX0RfQF8MX0RfDF+AV7BXRF+AVJRjyF/MXJBjyFyUYJBjxF/IXJhglGPMXIxjxFyQYIxjvF/AXIxjwF/EXJxgmGPMXJxjzF/QXIhjvFyMYKBgnGPQXKBj0F/UXIRjvFyIYIRjuF+8XKRgoGPUXKRj1F/YX7RfuFyEY9xcpGPYXIBjtFyEYKhgpGPcX+BcqGPcXHxjtFyAYHxjsF+0XKxgqGPgXHhjrF+wXHhjsFx8YLBgrGPgXLBj4F/kXHRjqF+sXHRjrFx4YLRj5F/oXLRgsGPkXHBjpF+oXHBjqFx0YLhj6F/sXLhgtGPoXGxjoF+kXGxjpFxwYLxj7F/wXLxguGPsX5xfoFxsYGhjnFxsYMBj8F/0XMBgvGPwXGRjmF+cXGRjnFxoYMRj9F/4XMRgwGP0X5RcZGBgY5RfmFxkY/xcxGP4X/xcyGDEY5BflFxgY5BcYGBcYMxgyGP8XABgzGP8XFhjkFxcY4xfkFxYYARgzGAAYARg0GDMYFRjjFxYY4hfjFxUYNRg0GAEYAhg1GAEY4RfiFxUY4RcVGBQYAxg1GAIYAxg2GDUYNxg2GAMY4BfhFxQY4BcUGBMYBBg3GAMY3xfgFxMY3xcTGBIY0hcFGDcY0hc3GAQY3hffFxIY3hcSGBEY0xcGGAUY0xcFGNIX3RcRGBAY3RfeFxEY1BcGGNMX1BcHGAYY3BcQGA8Y3BfdFxAY1RcIGAcY1RcHGNQX2xcOGA0Y2xcPGA4Y2xfcFw8Y1hcJGAgY1hcIGNUX2hfbFw0Y1xcKGAkY1xcJGNYX2RcMGAsY2RcNGAwY2RfaFw0Y2BcLGAoY2BfZFwsY2BcKGNcXSxg4GDkYSxg5GDoYSxg6GDsYeBh3GHYYeRh4GHYYhRhLGDsYhRg7GDwYhRg8GD0Yhhg9GD4Yhhg+GD8YhhiFGD0Yhxg/GEAYhxiGGD8YiBiHGEAYiBhAGEEYiRiIGEEYiRhBGEIYihiJGEIYihhCGEMYixhDGEQYixiKGEMYjBgSFYsYjBiLGEQYjBhEGEUYjRiMGEUYjRhFGEYYjRgSFYwYjhgSFY0YjhiNGEYYjhhGGEcYjxgSFY4YjxiOGEcYjxhHGEgYkBiPGEgYkBhIGEkYkBgSFY8YkRgJFRIVkRgSFZAYkRhJGEoYkRhKGAkVkRiQGEkYkhhMGEsYkhhLGIUYkxiFGIYYkxiSGIUYlBiTGIYYlBiGGIcYlRiHGIgYlRiUGIcYlhiVGIgYlhiIGIkYlxiWGIkYlxiJGIoYmBiLGBIVmBiKGIsYmBiXGIoYmRiYGBIVmRgTFZgYmhgTFZkYmhiZGBIVmxiaGBIVmxgTFZoYnBgTFZsYnBibGBIVnRicGBIVnRgTFZwYnhgSFRMVnhgTFZ0YnhidGBIVnxhMGJIYnxhNGEwYoBifGJIYoBiSGJMYoRiTGJQYoRigGJMYohiUGJUYohihGJQYoxiiGJUYoxiVGJYYpBiWGJcYpBijGJYYpRiXGJgYpRiYGBMVpRikGJcYphgUFaUYphilGBMVpxgUFaYYpximGBMVqBgUFacYqBinGBMVqRgUFagYqRioGBMVqhgUFakYqhipGBMVqxgTFRQVqxiqGBMVqxgUFaoYrBhOGE0YrBhNGJ8YrBifGKAYrRisGKAYrhigGKEYrhitGKAYrxihGKIYrxiuGKEYsBivGKIYsBiiGKMYsRijGKQYsRiwGKMYshilGBQVshikGKUYshixGKQYsxgVFbIYsxiyGBQVtBgVFbMYtBizGBQVtRgVFbQYtRi0GBQVthgVFbUYthi1GBQVtxgVFbYYtxi2GBQVuBgUFRUVuBgVFbcYuBi3GBQVuRhOGKwYuRhPGE4YuhisGK0YuhitGK4Yuhi5GKwYuxi6GK4YvBi7GK4YvBiuGK8YvRi8GK8YvRivGLAYvhi9GLAYvhiwGLEYvxi+GLEYvxiyGBUVvxixGLIYwBi/GBUVwRgWFcAYwRjAGBUVwhgWFcEYwhjBGBUVwxgWFcIYwxjCGBUVxBgWFcMYxBjDGBUVxRgVFRYVxRgWFcQYxRjEGBUVxhhQGE8YxhhPGLkYxxjGGLkYxxi5GLoYyBi7GLwYyBjHGLoYyBi6GLsYyRjIGLwYyhi8GL0YyhjJGLwYyhi9GL4YyxjKGL4YzBi+GL8YzBjLGL4YzRjMGL8YzRjAGBYVzRi/GMAYzhgXFc0YzhjNGBYVzxgXFc4YzxjOGBYV0BgXFc8Y0BjPGBYV0RgXFdAY0RjQGBYV0hgWFRcV0hgXFdEY0hjRGBYV0xjGGMcY0xhRGFAY0xhQGMYY1BjTGMcY1RjHGMgY1RjUGMcY1hjVGMgY1hjIGMkY1xjWGMkY1xjJGMoY2BjXGMoY2BjKGMsY2RjYGMsY2RjLGMwY2hjMGM0Y2hjNGBcV2hjZGMwY2xgYFdoY2xjaGBcV3BgYFdsY3BjbGBcV3RgYFdwY3RjcGBcV3hgYFd0Y3hjdGBcV3xgXFRgV3xgYFd4Y3xjeGBcV4BhSGFEY4BhRGNMY4RjTGNQY4RjgGNMY4hjhGNQY4hjUGNUY4xjVGNYY4xjiGNUY5BjjGNYY5BjWGNcY5RjkGNcY5RjXGNgY5hjlGNgY5hjYGNkY5xjmGNkY5xjaGBgV5xjZGNoY6BjnGBgV6BgZFecY6RgZFegY6RjoGBgV6hgZFekY6hjpGBgV6xgZFeoY6xjqGBgV7BgYFRkV7BgZFesY7BjrGBgV7RhTGFIY7RhUGFMY7RhSGOAY7RjgGOEY7hjtGOEY7xjhGOIY7xjuGOEY8BjiGOMY8BjjGOQY8BjvGOIY8RjwGOQY8hjkGOUY8hjlGOYY8hjxGOQY8xjyGOYY8xjmGOcY9BjzGOcY9BjnGBkV9Rj0GBkV9RgaFfQY9hgaFfUY9hj1GBkV9xgaFfYY9xj2GBkV+BgaFfcY+Bj3GBkV+RgZFRoV+RgaFfgY+Rj4GBkV+hhUGO0Y+xjtGO4Y+xj6GO0Y+xjuGO8Y/Bj7GO8Y/Rj8GO8Y/RjvGPAY/hjwGPEY/hj9GPAY/xjxGPIY/xj+GPEYABnyGPMYABn/GPIYARkAGfMYARnzGPQYARn0GBoVAhkbFQEZAhkBGRoVAxkbFQIZAxkCGRoVBBkbFQMZBBkDGRoVBRkbFQQZBRkEGRoVBhkaFRsVBhkbFQUZBhkFGRoVBxlUGPoYBxlVGFQYBxlWGFUYCBkHGfoYCBn6GPsYCRkIGfsYCRn7GPwYChkJGfwYChn8GP0YCxn9GP4YCxkKGf0YDBn+GP8YDBkLGf4YDRkAGQEZDRn/GAAZDRkMGf8YDhkBGRsVDhkNGQEZDxkcFQ4ZDxkOGRsVEBkcFQ8ZEBkPGRsVERkcFRAZERkQGRsVEhkcFREZEhkRGRsVExkbFRwVExkcFRIZExkSGRsVFBlWGAcZFRkIGQkZFRkUGQcZFRkHGQgZFhkVGQkZFxkJGQoZFxkKGQsZFxkWGQkZGBkXGQsZGRkLGQwZGRkYGQsZGhkZGQwZGhkMGQ0ZGhkNGQ4ZGxkOGRwVGxkaGQ4ZHBkdFRsZHBkbGRwVHRkdFRwZHRkcGRwVHhkdFR0ZHhkdGRwVHxkdFR4ZHxkeGRwVIBkfGRwVIBkcFR0VIBkdFR8ZIRlWGBQZIRlXGFYYIhkhGRQZIhkUGRUZIxkiGRUZIxkVGRYZJBkjGRYZJBkWGRcZJBkXGRgZJRkkGRgZJhklGRgZJhkYGRkZJxkmGRkZJxkZGRoZKBknGRoZKBkbGR0VKBkaGRsZKRkeFSgZKRkoGR0VKhkeFSkZKhkpGR0VKxkeFSoZKxkqGR0VLBkeFSsZLBkrGR0VLRkdFR4VLRkeFSwZLRksGR0VLhkhGSIZLhlXGCEZLhlYGFcYLxkuGSIZLxkiGSMZMBkvGSMZMRkjGSQZMRkwGSMZMhkxGSQZMhkkGSUZMxklGSYZMxkmGScZMxkyGSUZNBkzGScZNRkoGR4VNRknGSgZNRk0GScZNhkfFTUZNhk1GR4VNxkfFTYZNxk2GR4VOBkfFTcZOBk3GR4VORkfFTgZORk4GR4VOhkeFR8VOhkfFTkZOhk5GR4VOxlYGC4ZOxlZGFgYPBkuGS8ZPBk7GS4ZPRkvGTAZPRk8GS8ZPhk9GTAZPhkwGTEZPxk+GTEZPxkxGTIZQBkyGTMZQBk/GTIZQRkzGTQZQRlAGTMZQhlBGTQZQhk1GR8VQhk0GTUZQxlCGR8VQxkgFUIZRBlDGR8VRBkgFUMZRRlEGR8VRRkgFUQZRhlFGR8VRhkgFUUZRxlGGR8VRxkfFSAVRxkgFUYZSBlaGFkYSBk7GTwZSBlZGDsZSRlIGTwZShlJGTwZShk8GT0ZSxlKGT0ZSxk9GT4ZSxk+GT8ZTBlLGT8ZTRlAGUEZTRlMGT8ZTRk/GUAZThlNGUEZTxlOGUEZTxlBGUIZTxlCGSAVUBlPGSAVURkhFVAZURlQGSAVUhkhFVEZUhlRGSAVUxkhFVIZUxlSGSAVVBkgFSEVVBkhFVMZVBlTGSAVVRlIGUkZVRlbGFoYVRlaGEgZVhlVGUkZVhlJGUoZVxlWGUoZWBlKGUsZWBlXGUoZWRlLGUwZWRlYGUsZWhlMGU0ZWhlZGUwZWxlNGU4ZWxlaGU0ZXBlOGU8ZXBlPGVAZXBlbGU4ZXRlQGSEVXRlcGVAZXhkiFV0ZXhldGSEVXxkiFV4ZXxleGSEVYBkiFV8ZYBlfGSEVYRkhFSIVYRkiFWAZYRlgGSEVYhlbGFUZYhlcGFsYYxlVGVYZYxliGVUZZBlWGVcZZBljGVYZZRlXGVgZZRlYGVkZZRlkGVcZZhllGVkZZxlmGVkZZxlZGVoZaBlnGVoZaBlaGVsZaRloGVsZaRlbGVwZahlpGVwZahldGSIVahlcGV0ZaxkjFWoZaxlqGSIVbBkjFWsZbBlrGSIVbRkjFWwZbRlsGSIVbhkiFSMVbhkjFW0ZbhltGSIVbxlcGGIZbxldGFwYcBliGWMZcBlvGWIZcRlkGWUZcRljGWQZcRlwGWMZchlxGWUZcxllGWYZcxlyGWUZdBlmGWcZdBlzGWYZdRlnGWgZdRloGWkZdRl0GWcZdhl1GWkZdxlpGWoZdxlqGSMVdxl2GWkZeBl3GSMVeBkkFXcZeRkkFXgZeRl4GSMVehkkFXkZehl5GSMVexkjFSQVexkkFXoZexl6GSMVfBldGG8ZfBlvGXAZfBleGF0YfRl8GXAZfhlxGXIZfhl9GXAZfhlwGXEZfxl+GXIZgBlyGXMZgBl/GXIZgRlzGXQZgRl0GXUZgRmAGXMZghl1GXYZghmBGXUZgxmCGXYZhBl2GXcZhBmDGXYZhBl3GSQVhRklFYQZhRmEGSQVhhklFYUZhhmFGSQVhxklFYYZhxmGGSQViBklFYcZiBmHGSQViBkkFSUViRleGHwZiRlfGF4Yihl8GX0ZihmJGXwZixmKGX0Zixl9GX4ZjBmLGX4ZjBl+GX8ZjRmMGX8ZjRl/GYAZjhmNGYAZjhmAGYEZjxmOGYEZjxmBGYIZjxmCGYMZkBmPGYMZkRmDGYQZkRmQGYMZkRmEGSUVkhkmFZEZkhmRGSUVkxkmFZIZkxmSGSUVlBkmFZMZlBmTGSUVlRklFSYVlRkmFZQZlRmUGSUVlhlfGIkZlhmJGYoZlhlgGF8YlxmWGYoZmBmLGYwZmBmXGYoZmBmKGYsZmRmYGYwZmhmMGY0ZmhmZGYwZmxmNGY4ZmxmOGY8ZmxmaGY0ZnBmbGY8ZnRmcGY8ZnRmPGZAZnhmRGSYVnhmQGZEZnhmdGZAZnxmeGSYVnxknFZ4ZoBknFZ8ZoBmfGSYVoRknFaAZoRmgGSYVohkmFScVohknFaEZohmhGSYVoxlgGJYZoxlhGGAYpBmWGZcZpBmjGZYZpRmXGZgZpRmkGZcZphmYGZkZphmlGZgZpxmmGZkZpxmZGZoZqBmnGZoZqBmaGZsZqRmoGZsZqRmbGZwZqhmpGZwZqhmcGZ0ZqxmqGZ0ZqxmeGScVqxmdGZ4ZrBkoFasZrBmrGScVrRkoFawZrRmsGScVrhkoFa0ZrhmtGScVrxknFSgVrxkoFa4ZrxmuGScVsBmjGaQZsBliGGEYsBlhGKMZsRmwGaQZsRmkGaUZshmxGaUZsxmyGaUZsxmlGaYZtBmmGacZtBmzGaYZtRm0GacZtRmnGagZthmoGakZthmpGaoZthm1GagZtxm2GaoZuBmrGSgVuBmqGasZuBm3GaoZuRm4GSgVuhkpFbkZuhm5GSgVuxkpFboZuxm6GSgVvBkoFSkVvBkpFbsZvBm7GSgVvRliGLAZvRmwGbEZvRljGGIYvRlkGGMYvhm9GbEZvxmxGbIZvxm+GbEZwBmyGbMZwBm/GbIZwRmzGbQZwRnAGbMZwhm1GbYZwhm0GbUZwhnBGbQZwxm2GbcZwxnCGbYZxBnDGbcZxRm3GbgZxRnEGbcZxhm5GSkVxhm4GbkZxhnFGbgZxxkqFcYZxxnGGSkVyBkqFccZyBnHGSkVyRkqFcgZyRnIGSkVyRkpFSoVyhm9Gb4ZyhlkGL0ZyhllGGQYyxm+Gb8ZyxnKGb4ZzBnLGb8ZzBm/GcAZzRnMGcAZzhnNGcAZzhnAGcEZzxnOGcEZzxnBGcIZ0BnPGcIZ0BnCGcMZ0RnQGcMZ0RnDGcQZ0RnEGcUZ0hnRGcUZ0xnSGcUZ0xnGGSoV0xnFGcYZ1BkrFdMZ1BnTGSoV1RkrFdQZ1RnUGSoV1hkqFSsV1hkrFdUZ1hnVGSoV1xllGMoZ2BnXGcoZ2BnKGcsZ2RnLGcwZ2RnYGcsZ2hnMGc0Z2hnNGc4Z2hnZGcwZ2xnaGc4Z3BnOGc8Z3BnbGc4Z3RnPGdAZ3RncGc8Z3hnRGdIZ3hndGdAZ3hnQGdEZ3xneGdIZ4BnTGSsV4BnSGdMZ4BnfGdIZ4RksFeAZ4RngGSsV4hksFeEZ4hnhGSsV4xkrFSwV4xksFeIZ4xniGSsV5BllGNcZ5BlmGGUY5RnXGdgZ5RnYGdkZ5RnkGdcZ5hnlGdkZ5xnmGdkZ5xnaGdsZ5xnZGdoZ6BnnGdsZ6BnbGdwZ6RnoGdwZ6hncGd0Z6hnpGdwZ6xnqGd0Z6xneGd8Z6xndGd4Z7BnrGd8Z7RnsGd8Z7RngGSwV7RnfGeAZ7hktFe0Z7hntGSwV7xktFe4Z7xnuGSwV8BktFe8Z8BnvGSwV8BksFS0V8RlmGOQZ8RnkGeUZ8RlnGGYY8RloGGcY8hnxGeUZ8xnlGeYZ8xnyGeUZ9BnzGeYZ9BnmGecZ9Rn0GecZ9RnnGegZ9hnoGekZ9hn1GegZ9xn2GekZ9xnpGeoZ+BnqGesZ+Bn3GeoZ+RnrGewZ+Rn4GesZ+hnsGe0Z+hntGS0V+hn5GewZ+xkuFfoZ+xn6GS0V/BkuFfsZ/Bn7GS0V/RktFS4V/RkuFfwZ/Rn8GS0V/hnxGfIZ/hloGPEZ/xn+GfIZ/xnyGfMZABr/GfMZARrzGfQZARoAGvMZAhr0GfUZAhoBGvQZAxr1GfYZAxr2GfcZAxoCGvUZBBoDGvcZBRr3GfgZBRoEGvcZBhr4GfkZBhoFGvgZBxr5GfoZBxr6GS4VBxoGGvkZCBoHGi4VCRovFQgaCRoIGi4VChovFQkaChoJGi4VCxouFS8VCxovFQoaCxoKGi4VDBpoGP4ZDBppGGgYDBpqGGkYDRr+Gf8ZDRr/GQAaDRoMGv4ZDhoNGgAaDxoAGgEaDxoOGgAaEBoCGgMaEBoBGgIaEBoPGgEaERoQGgMaEhoRGgMaEhoDGgQaExoEGgUaExoSGgQaExoFGgYaFBoTGgYaFRoUGgYaFRoGGgcaFhoVGgcaFhoIGi8VFhoHGggaFxowFRYaFxoWGi8VGBowFRcaGBoXGi8VGRovFTAVGRowFRgaGRoYGi8VGhpqGAwaGxoNGg4aGxoaGgwaGxoMGg0aHBobGg4aHRocGg4aHRoOGg8aHRoPGhAaHhodGhAaHxoQGhEaHxoeGhAaIBoRGhIaIBofGhEaIRoTGhQaIRogGhIaIRoSGhMaIhohGhQaIxoUGhUaIxoVGhYaIxoiGhQaJBojGhYaJBoWGjAVJRoxFSQaJRokGjAVJhoxFSUaJholGjAVJxowFTEVJxoxFSYaJxomGjAVKBpqGBoaKBprGGoYKBpsGGsYKRoaGhsaKRooGhoaKhobGhwaKhopGhsaKxocGh0aKxodGh4aKxoqGhwaLBorGh4aLRosGh4aLRoeGh8aLhofGiAaLhotGh8aLxogGiEaLxouGiAaMBohGiIaMBovGiEaMRowGiIaMRojGiQaMRoiGiMaMhoxGiQaMhokGjEVMxoyFTIaMxoyGjEVNBoyFTMaNBozGjEVNRoyFTQaNRo0GjEVNRoxFTIVNhpsGCgaNxo2GigaNxooGikaNxopGioaOBo3GioaORo4GioaORoqGisaOhorGiwaOhosGi0aOho5GisaOxotGi4aOxo6Gi0aPBo7Gi4aPRovGjAaPRouGi8aPRo8Gi4aPho9GjAaPxowGjEaPxo+GjAaQBoxGjIaQBoyGjIVQBo/GjEaQRpAGjIVQRozFUAaQhpBGjIVQhozFUEaQxoyFTMVQxozFUIaQxpCGjIVRBpsGDYaRBptGGwYRRpEGjYaRRo2GjcaRhpFGjcaRho3GjgaRxpGGjgaRxo4GjkaSBo5GjoaSBpHGjkaSRo6GjsaSRpIGjoaSho7GjwaShpJGjsaSxo8Gj0aSxpKGjwaTBo9Gj4aTBpLGj0aTRo+Gj8aTRpMGj4aTRo/GkAaThpAGjMVThpNGkAaTxpOGjMVUBo0FU8aUBpPGjMVURo0FVAaURpQGjMVURozFTQVUhptGEQaUhpuGG0YUxpEGkUaUxpSGkQaVBpTGkUaVBpFGkYaVRpGGkcaVRpUGkYaVhpVGkcaVhpHGkgaVxpIGkkaVxpWGkgaWBpXGkkaWBpJGkoaWRpYGkoaWRpKGksaWhpZGksaWhpLGkwaWxpaGkwaWxpMGk0aXBpNGk4aXBpbGk0aXRpPGjQVXRpOGk8aXRpcGk4aXhpdGjQVXho1FV0aXxo0FTUVXxo1FV4aXxpeGjQVYBpvGG4YYBpuGFIaYRpTGlQaYRpgGlIaYRpSGlMaYhphGlQaYxpUGlUaYxpiGlQaYxpVGlYaZBpjGlYaZRpWGlcaZRpkGlYaZhpXGlgaZhplGlcaZxpYGlkaZxpmGlgaZxpZGloaaBpnGloaaRpbGlwaaRpoGloaaRpaGlsaahppGlwaahpcGl0aaxpdGjUVaxpqGl0abBprGjUVbBo2FWsabRo1FTYVbRo2FWwabRpsGjUVbhpwGG8YbhpvGGAabhpgGmEabxpuGmEacBphGmIacBpvGmEacRpjGmQacRpiGmMacRpwGmIachpxGmQacxpyGmQacxpkGmUadBpzGmUadBplGmYadBpmGmcadRp0Gmcadhp1GmcadhpnGmgadxp2GmgadxpoGmkaeBp3GmkaeBppGmoaeRp4GmoaeRprGjYVeRpqGmsaeho3FXkaehp5GjYVexo3FXoaexp6GjYVexo2FTcVfBpxGHAYfBpwGG4afBpuGm8afRp8Gm8afhp9Gm8afhpvGnAafxp+GnAafxpwGnEagBp/GnEagBpxGnIagRpyGnMagRpzGnQagRqAGnIaghqBGnQagxp0GnUagxp1GnYagxqCGnQahBqDGnYahRp2GncahRp3GngahRqEGnYahhp4GnkahhqFGngahxp5GjcVhxqGGnkaiBqHGjcViRo3FTgViRo4FYgaiRqIGjcVihpyGHEYihpxGHwaixqKGnwaixp9Gn4aixp8Gn0ajBqLGn4ajRp/GoAajRp+Gn8ajRqMGn4ajhqNGoAajxqBGoIajxqAGoEajxqOGoAakBqCGoMakBqPGoIakRqQGoMakhqDGoQakhqRGoMakxqEGoUakxqSGoQalBqTGoUalBqFGoYalRqUGoYalRqGGocalhqVGocalhqIGjgVlhqHGogalxqWGjgVlxo4FTkVmBpzGHIYmBqKGosamBpyGIoamRqYGosamhqLGowamhqMGo0amhqZGosamxqaGo0anBqbGo0anBqNGo4anRqcGo4anRqOGo8anhqdGo8anhqPGpAanxqQGpEanxqRGpIanxqeGpAaoBqfGpIaoRqSGpMaoRqgGpIaohqTGpQaohqUGpUaohqhGpMaoxqiGpUapBqVGpYapBqjGpUapRqWGpcapRqXGjkVpRo5FToVpRqkGpYaphp0GHMYphpzGJgapxp0GKYapxqZGpoapxqmGpgapxqYGpkaqBqnGpoaqRqaGpsaqRqoGpoaqhqbGpwaqhqpGpsaqxqcGp0aqxqqGpwaqxqdGp4arBqrGp4arRqeGp8arRqsGp4arhqfGqAarhqtGp8arxqgGqEarxquGqAarxqhGqIasBqvGqIasRqiGqMasRqwGqIashqjGqQashqxGqMasxo6FTsVsxo7FTwVsxqyGqQasxqlGjoVsxqkGqUatBp1GHQYtRq0GnQYtRp0GKcatRp1GLQathq1Gqcathp1GLUathqnGqgatxq2GqgatxqoGqkauBqpGqoauBq3GqkauRq4GqoauRqqGqsauhq5GqsauhqrGqwauxq6GqwauxqsGq0avBq7Gq0avBqtGq4avBquGq8avRq8Gq8avhq9Gq8avhqvGrAavxq+GrAavxqwGrEavxqxGrIawBq/GrIawRqyGrMawRo8FT0VwRqzGjwVwRrAGrIawhp2GHUYwxrCGnUYwxp2GMIaxBp6GHkYxBp5GHYYxBp2GMMaxBrDGnUYxBp1GLYaxRq2GrcaxRq3GrgaxRp7GHoYxRrEGrYaxRp6GMQaxhrFGrgaxhp7GMUaxxp8GHsYxxrGGrgaxxp9GHwYxxq4Grkaxxq5Groaxxp7GMYayBp+GH0YyBrHGroayBp9GMcayRp/GH4YyRq7GrwayRp+GMgayRrIGroayRq6GrsayhqAGH8YyhrJGrwayhp/GMkayxqBGIAYyxq8Gr0ayxqAGMoayxrKGrwazBqCGIEYzBq9Gr4azBq+Gr8azBrLGr0azBqBGMsazRqDGIIYzRrMGr8azRqCGMwazhqEGIMYzhq/GsAazhrAGsEazhrNGr8azhqDGM0azxo+FYQYzxrBGj0Vzxo9FT4VzxqEGM4azxrOGsEaSxj9Gv4aSxj+GjgY0Rr9GksY0RrQGv0a0hrRGksY0hpLGEwY0xrSGkwY0xpMGE0Y1BrTGk0Y1BpNGE4Y1RrUGk4Y1RpOGE8Y1hrVGk8Y1hpPGFAY1xrWGlAY1xpQGFEY2BpRGFIY2BrXGlEY2RpSGFMY2RrYGlIY2hpTGFQY2hrZGlMY2xpUGFUY2xraGlQY3BpVGFYY3BrbGlUY3RpWGFcY3RrcGlYY3hpXGFgY3hrdGlcY3xpYGFkY3xreGlgY4BpZGFoY4BrfGlkY4RpaGFsY4RrgGloY4hpbGFwY4hrhGlsY4xpcGF0Y4xriGlwY5BpdGF4Y5BrjGl0Y5RrkGl4Y5RpeGF8Y5hrlGl8Y5hpfGGAY5xrmGmAY5xpgGGEY6BrnGmEY6BphGGIY6RroGmIY6RpiGGMY6hrpGmMY6hpjGGQY6xrqGmQY6xpkGGUY7BrrGmUY7BplGGYY7RrsGmYY7RpmGGcY7hrtGmcY7hpnGGgY7xruGmgY7xpoGGkY8BrvGmkY8BppGGoY8RrwGmoY8RpqGGsY8hrxGmsY8hprGGwY8xryGmwY8xpsGG0Y9BrzGm0Y9BptGG4Y9Rr0Gm4Y9RpuGG8Y9hr1Gm8Y9hpvGHAY9xr2GnAY9xpwGHEY+Br3GnEY+BpxGHIY+Rr4GnIY+RpyGHMYCxsMG3QYDRt0GAwbChsLG3QYDht0GA0bCRt0GHUYCRsKG3QY+hp0GA4b+hoOGw8b+hpzGHQY+hr5GnMYEBv6Gg8bCBsJG3UYBxsIG3UYBhsHG3UYBRsGG3UYBBsFG3UYAxsEG3UYAhsDG3UYARsCG3UYARt1GHYY+xoTGxIb+xoQGxMb+xr6GhAbERv7GhIbABsBG3YYABt2GHcY/Br7GhEb/xoAG3cYFBuDFYIVFBuEFYMVFBuBFYQVFBuCFS8WFBstFoEVFBsuFi0WFBsvFi4WaBtCG0MbZxtBG0IbZxtCG2gbaRtoG0MbaRtDG0QbZhtBG2cbZhtAG0EbahtpG0QbahtEG0UbZRtAG2YbZRs/G0AbaxtqG0UbaxtFG0YbZBs/G2UbZBs+Gz8bSBtrG0YbSBtGG0cbYxs+G2QbYxs9Gz4bYhs9G2MbYhs8Gz0bYRs8G2IbYRs7GzwbYBs7G2EbYBs6GzsbXxs6G2AbORs6G18bXhs5G18bOBs5G14bXRs4G14bNxs4G10bXBs3G10bNhs3G1wbWxs2G1wbFRscGx0bNRs2G1sbWhs1G1sbHhsWGxUbHhsVGx0bNBs1G1obNBtaG1kbHxsXGxYbHxsWGx4bMxtZG1gbMxs0G1kbIBsYGxcbIBsXGx8bMhtYG1cbMhszG1gbIRsZGxgbIRsYGyAbGhsZGyEbMRtXG1YbMRsyG1cbIhsaGyEbIhsbGxobMBtWG1UbMBsxG1YbIxtJGxsbIxsbGyIbLxswG1UbLxtVG1QbJBtJGyMbJBtKG0kbLhsvG1QbLhtUG1MbJRtKGyQbJRtLG0obLRsuG1MbLRtTG1IbJhtLGyUbJhtMG0sbLBstG1IbLBtSG1EbJxtMGyYbJxtNG0wbKxssG1EbKxtRG1AbKBtNGycbKBtOG00bKhsrG1AbKhtQG08bKRtPG04bKRtOGygbKRsqG08bfBv7GvwafRv7GnwbiRtsG9AaiRttG2wbiRvQGtEaihtuG20bihttG4kbixtuG4obixtvG24bjBtwG28bjBtvG4sbjRtwG4wbjRtxG3AbjhtyG3EbjhtxG40bjxtyG44bjxtzG3IbkBt0G3MbkBtzG48bkRt0G5AbkRuQG3obkRt1G3QbkRt6G3kbkhuRG3kbkht1G5Ebkht2G3Ubkht5G3gbkxt2G5IbkxuSG3gbkxt3G3Ybkxt4G3cblBuJG9EalRuKG4kblRuJG5QblhuLG4oblhuKG5UblxuLG5YblxuMG4sbmBuMG5cbmBuNG4wbmRuOG40bmRuNG5gbmhuOG5kbmhuPG44bmxt6G5AbmxuQG48bmxuPG5obnBt6G5sbnBt7G3obnRuUG9EanRvRGtIanht7G5wbnhscG3sbnxscG54boBuVG5QboBuUG50boRscG58bohuWG5UbohuVG6AboxscG6EbpBuXG5YbpBuWG6IbpRscG6MbphuYG5cbphuXG6QbpxsdGxwbpxscG6UbqBuYG6YbqBuZG5gbqRuZG6gbqRuaG5kbqhuaG6kbqhubG5obqxucG5sbqxubG6obrBueG5wbrBucG6sbrRufG54brRueG6wbrhuhG58brhufG60brxuhG64brxujG6EbsBujG68bsBulG6MbsRsdG6cbsRulG7AbsRunG6UbshudG9IasxudG7IbsxugG50btBuiG6AbtBugG7MbtRuiG7QbtRukG6IbthukG7UbthumG6QbtxuoG6YbtxumG7YbuBupG6gbuBuoG7cbuRuqG6kbuRupG7gbuhurG6obuhuqG7kbuxurG7obuxusG6sbvBvSGtMavBuyG9IavRutG6wbvRusG7sbvhuzG7IbvhuyG7wbvxuuG60bvxutG70bwBu0G7MbwBuzG74bwRuvG64bwRuuG78bwhu2G7Ubwhu1G7Qbwhu0G8AbwxuwG68bwxuvG8EbxBu2G8IbxRseGx0bxRuwG8MbxRsdG7EbxRuxG7Abxhu3G7Ybxhu2G8Qbxxu3G8Ybxxu4G7cbyBu5G7gbyBu4G8cbyRu5G8gbyRu6G7kbyhu6G8kbyhu7G7obyxu7G8obyxu9G7sbzBu9G8sbzBu/G70bzRvBG78bzRu/G8wbzRvDG8EbzhvDG80bzxvFG8MbzxvDG84bzxseG8Ub0Bu8G9Ma0Ru+G7wb0Ru8G9Ab0RvAG74b0hvAG9Eb0xvCG8Ab0xvAG9Ib1BvCG9Mb1BvEG8Ib1RvGG8Qb1RvEG9Qb1hvHG8Yb1hvGG9Ub1xvHG9Yb1xvIG8cb2BvJG8gb2BvIG9cb2RvLG8ob2RvJG9gb2RvKG8kb2hvQG9Ma2hvTGtQa2xvLG9kb3BvRG9Ab3BvQG9ob3RvLG9sb3RvMG8sb3hvSG9Eb3hvRG9wb3xvNG8wb3xvMG90b4BvTG9Ib4BvSG94b4RvOG80b4RvNG98b4hvUG9Mb4hvTG+Ab4xsfGx4b4xvPG84b4xvOG+Eb4xseG88b5BvVG9Qb5BvUG+Ib5RvWG9Ub5RvVG+Qb5hvWG+Ub5hvXG9Yb5xvXG+Yb5xvYG9cb6BvYG+cb6BvZG9gb6RvZG+gb6RvbG9kb6hvdG9sb6hvbG+kb6xvdG+ob6xvfG90b7BvfG+sb7BvhG98b7RvjG+Eb7RvhG+wb7RsfG+Mb7hvaG9Qa7xvcG9ob7xvaG+4b8BvcG+8b8BveG9wb8RveG/Ab8RvgG94b8hvgG/Eb8hviG+Ab8xvkG+Ib8xviG/Ib9BvkG/Mb9BvlG+Qb9RvlG/Qb9RvmG+Ub9hvmG/Ub9hvnG+Yb9xvoG+cb9xvnG/Yb+BvpG+gb+BvqG+kb+BvoG/cb+RvuG9Qa+RvUGtUa+hvqG/gb+xvwG+8b+xvuG/kb+xvvG+4b/BvqG/ob/BvrG+ob/RvwG/sb/hvsG+sb/hvrG/wb/xvwG/0b/xvxG/AbABwgGx8bABwfG+0bABztG+wbABzsG/4bARzxG/8bARzyG/EbARzzG/IbAhzzGwEcAxz0G/MbAxzzGwIcBBz1G/QbBBz2G/UbBBz0GwMcBRz2GwQcBhz3G/YbBhz4G/cbBhz2GwUcBxz4GwYcCBz6G/gbCBz4GwccCRz8G/obCRz6GwgcChz8GwkcChz+G/wbCxz+GwocCxwgGwAcCxwAHP4bDBz5G9UaDRz7G/kbDRz5GwwcDhz9G/sbDhz7Gw0cDxz9Gw4cDxz/G/0bEBz/Gw8cEBwBHP8bERwBHBAcERwCHAEcEhwCHBEcEhwDHAIcExwDHBIcExwEHAMcFBwFHAQcFBwEHBMcFRwFHBQcFRwGHAUcFhwHHAYcFhwGHBUcFxzVGtYaFxwMHNUaGBwIHAccGBwHHBYcGBwJHAgcGRwMHBccGRwNHAwcGhwJHBgcGxwNHBkcGxwOHA0cHBwKHAkcHBwJHBocHRwOHBscHRwPHA4cHhwhGyAbHhwgGwscHhwLHAocHhwKHBwcHxwQHA8cHxwPHB0cIBwRHBAcIBwSHBEcIBwQHB8cIRwTHBIcIRwSHCAcIhwTHCEcIxwUHBMcIxwTHCIcJBwUHCMcJBwVHBQcJRwWHBUcJRwVHCQcJhwYHBYcJhwWHCUcJxwaHBgcJxwcHBocJxwYHCYcKBwcHCccKRwhGx4cKRweHBwcKRwcHCgcKhwZHBccKhwXHNYaKxwZHCocLBwZHCscLBwbHBkcLRwbHCwcLRwdHBscLhwdHC0cLhwfHB0cLxwfHC4cLxwgHB8cMBwgHC8cMBwhHCAcMBwiHCEcMRwiHDAcMhwiHDEcMhwjHCIcMxwjHDIcMxwkHCMcMxwlHCQcNBwlHDMcNRwrHCocNRzWGtcaNRwqHNYaNhwmHCUcNhwnHCYcNhwlHDQcNxwrHDUcOBwnHDYcORwrHDccORwsHCscOhwnHDgcOhwoHCccOxwtHCwcOxwsHDkcPBwpHCgcPBwiGyEbPBwhGykcPBwoHDocPRwuHC0cPRwtHDscPhwwHC8cPhwuHD0cPhwvHC4cPxwwHD4cQBwxHDAcQBwwHD8cQRwyHDEcQRwxHEAcQhwzHDIcQhwyHEEcQxw0HDMcQxwzHEIcRBw0HEMcRBw2HDQcRRw4HDYcRRw6HDgcRRw2HEQcRhw6HEUcRxwiGzwcRxw8HDocRxw6HEYcSBw1HNcaSRw5HDccSRw3HDUcSRw1HEgcShw5HEkcSxw5HEocSxw7HDkcSxw9HDscTBw9HEscTRw9HEwcTRw+HD0cThw/HD4cThw+HE0cTxw/HE4cTxxAHD8cUBxAHE8cUBxBHEAcUBxCHEEcURxCHFAcUhxDHEIcUhxCHFEcUxxDHFIcUxxEHEMcUxxFHEQcVBzXGtgaVBxIHNcaVRxFHFMcVhxIHFQcVhxJHEgcVxxFHFUcVxxGHEUcVxxHHEYcWBxKHEkcWBxJHFYcWRwjGyIbWRxHHFccWRwiG0ccWhxLHEocWhxKHFgcWxxLHFocWxxMHEscXBxNHEwcXBxMHFscXRxOHE0cXRxNHFwcXhxOHF0cXhxPHE4cXhxQHE8cXxxQHF4cYBxRHFAcYBxQHF8cYRxSHFEcYRxRHGAcYhxTHFIcYhxSHGEcYxxTHGIcYxxVHFMcZBxVHGMcZBxXHFUcZRxUHNgaZhwjG1kcZhxZHFccZhxXHGQcZxxWHFQcZxxUHGUcaBxYHFYcaBxWHGccaRxaHFgcaRxYHGgcahxbHFocahxaHGkcaxxcHFscaxxbHGocbBxdHFwcbBxcHGscbRxdHGwcbRxeHF0cbRxfHF4cbhxfHG0cbxxgHF8cbxxfHG4ccBxgHG8ccBxhHGAccRxhHHAccRxiHGEcchxlHNgachzYGtkacxxiHHEccxxjHGIcdBxlHHIcdBxnHGUcdBxoHGccdRxjHHMcdRxkHGMcdhxoHHQcdxwkGyMbdxxkHHUcdxwjG2YcdxxmHGQceBxqHGkceBxoHHYceBxpHGgceRxqHHgcehxrHGocehxqHHkcexxsHGscexxrHHocfBxtHGwcfBxsHHscfRxtHHwcfRxvHG4cfRxuHG0cfhxvHH0cfxxwHG8cfxxvHH4cgBxxHHAcgBxzHHEcgBxwHH8cgRxzHIAcghx1HHMcghx3HHUcghxzHIEcgxxyHNkahBwkG3cchBx3HIIchRx0HHIchRxyHIMchhx0HIUchhx2HHQchxx4HHYchxx2HIYciBx4HIcciBx5HHgciRx6HHkciRx7HHociRx5HIgcihx7HIkcixx8HHscixx9HHwcixx7HIocjBx9HIscjRx+HH0cjRx9HIwcjhx+HI0cjhx/HH4cjxyAHH8cjxx/HI4ckByFHIMckByDHNkakBzZGtoakRyAHI8ckRyBHIAckhyBHJEckhyCHIEckxyFHJAclBwlGyQblByCHJIclBwkG4QclByEHIIclRyFHJMclRyGHIUclRyHHIYclhyHHJUclxyIHIcclxyHHJYcmByIHJccmByJHIgcmRyJHJgcmRyKHIkcmhyLHIocmhyKHJkcmxyLHJocmxyMHIscnByNHIwcnByMHJscnRyOHI0cnRyNHJwcnhyOHJ0cnhyPHI4cnxyRHI8cnxyPHJ4coByQHNoaoRySHJEcoRyUHJIcoRyRHJ8cohyQHKAcohyTHJAcoxwlG5QcoxyUHKEcpByVHJMcpByTHKIcpRyWHJUcpRyVHKQcphyXHJYcphyYHJccphyWHKUcpxyYHKYcqByZHJgcqByYHKccqRyaHJkcqRyZHKgcqhybHJocqhyaHKkcqxycHJscqxybHKocrBydHJwcrBycHKscrRyeHJ0crRydHKwcrhyfHJ4crhyeHK0crxygHNoarxyiHKAcrxzaGtsasByfHK4csByhHJ8csRyiHK8csRykHKIcshyhHLAcshwmGyUbshwlG6McshyjHKEcsxykHLEctBylHKQctBykHLMctRymHKUctRylHLQcthymHLUcthynHKYcthyoHKcctxyoHLYcuByoHLccuBypHKgcuRypHLgcuRyqHKkcuRyrHKocuhyrHLkcuxyrHLocuxysHKscvBytHKwcvBysHLscvRyuHK0cvRytHLwcvhyvHNsavxyyHLAcvxyuHL0cvxywHK4cwByxHK8cwByvHL4cwRwmG7IcwRyyHL8cwhyzHLEcwhyxHMAcwxy0HLMcwxyzHMIcxBy0HMMcxBy1HLQcxRy3HLYcxRy1HMQcxRy2HLUcxhy3HMUcxxy4HLccxxy3HMYcyBy5HLgcyBy4HMccyRy6HLkcyRy5HMgcyhy7HLocyhy6HMkcyxy8HLscyxy7HMoczBy9HLwczBy8HMsczRy+HNsazRzbGtwazhy/HL0czhy9HMwczxzAHL4czxy+HM0czxzCHMAc0BwnGyYb0BwmG8Ec0BzBHL8c0By/HM4c0RzCHM8c0RzDHMIc0hzDHNEc0xzEHMMc0xzDHNIc1BzEHNMc1BzFHMQc1BzGHMUc1RzGHNQc1RzHHMYc1hzHHNUc1xzHHNYc1xzIHMcc2BzIHNcc2BzJHMgc2RzJHNgc2RzLHMoc2RzKHMkc2hzLHNkc2xzLHNoc2xzMHMsc3BzPHM0c3BzNHNwa3RzQHM4c3RzMHNsc3RzOHMwc3hzPHNwc3xzQHN0c3xwnG9Ac4BzRHM8c4BzPHN4c4RzRHOAc4RzSHNEc4hzTHNIc4hzSHOEc4xzUHNMc4xzTHOIc5BzVHNQc5BzWHNUc5BzUHOMc5RzWHOQc5hzXHNYc5hzWHOUc5xzYHNcc5xzXHOYc6BzZHNgc6BzYHOcc6RzaHNkc6RzZHOgc6hzbHNoc6hzaHOkc6xzdHNsc6xzbHOoc7BzcHNwa7BzeHNwc7BzcGt0a7RwoGycb7RwnG98c7RzfHN0c7RzdHOsc7hzeHOwc7xzeHO4c7xzgHN4c7xzhHOAc8BzhHO8c8RziHOEc8RzhHPAc8hzjHOIc8hziHPEc8xzkHOMc8xzjHPIc9BzkHPMc9BzlHOQc9RzlHPQc9RzmHOUc9hzmHPUc9hznHOYc9xznHPYc9xzoHOcc+BzoHPcc+BzpHOgc+BzqHOkc+RzsHN0a+hzqHPgc+hzrHOoc+xzsHPkc+xzvHO4c+xzuHOwc/BzrHPoc/RzvHPsc/hzrHPwc/hztHOsc/hwoG+0c/xzxHPAc/xzvHP0c/xzwHO8cAB3xHP8cAR3yHPEcAR3xHAAdAh3zHPIcAh3yHAEdAx30HPMcAx31HPQcAx3zHAIdBB31HAMdBR32HPUcBR31HAQdBh33HPYcBh32HAUdBh34HPccBx34HAYdCB36HPgcCB38HPocCB34HAcdCR38HAgdCh35HN0aCh3dGt4aCh37HPkcCx0pGygbCx0oG/4cCx3+HPwcCx38HAkdDB37HAodDR39HPscDR37HAwdDh39HA0dDh3/HP0cDx3/HA4dDx0AHf8cEB0BHQAdEB0AHQ8dER0DHQIdER0BHRAdER0CHQEdEh0EHQMdEh0DHREdEx0EHRIdFB0FHQQdFB0EHRMdFB0GHQUdFR0GHRQdFh0GHRUdFh0HHQYdFh0IHQcdFx0KHd4aGB0IHRYdGR0KHRcdGR0NHQwdGR0MHQodGh0IHRgdGh0JHQgdGx0NHRkdHB0JHRodHB0pGwsdHB0LHQkdHR0NHRsdHR0OHQ0dHR0PHQ4dHh0PHR0dHx0PHR4dHx0QHQ8dIB0SHREdIB0QHR8dIB0RHRAdIR0SHSAdIR0THRIdIh0THSEdIx0UHRMdIx0THSIdJB0VHRQdJB0UHSMdJR0YHRYdJR0VHSQdJR0WHRUdJh0YHSUdJx0aHRgdJx0YHSYdKB3eGt8aKB0XHd4aKR0pGxwdKR0qGykbKR0cHRodKR0aHScdKh0XHSgdKh0ZHRcdKx0bHRkdKx0ZHSodLB0dHRsdLB0bHSsdLR0dHSwdLR0eHR0dLR0fHR4dLh0fHS0dLx0gHR8dLx0fHS4dMB0hHSAdMB0gHS8dMR0iHSEdMR0hHTAdMh0jHSIdMh0iHTEdMx0kHSMdMx0jHTIdNB0oHd8aNR0lHSQdNR0mHSUdNR0kHTMdNh0mHTUdNx0rHSodNx0qHSgdNx0oHTQdOB0mHTYdOB0nHSYdOR0rHTcdOh0nHTgdOh0qGykdOh0pHScdOx0rHTkdOx0sHSsdOx0tHSwdPB0tHTsdPR0tHTwdPR0uHS0dPh0uHT0dPh0vHS4dPx0vHT4dPx0wHS8dQB0xHTAdQB0wHT8dQB0yHTEdQR0yHUAdQR0zHTIdQh0zHUEdQx01HTMdQx0zHUIdRB04HTYdRB02HTUdRB01HUMdRR04HUQdRh06HTgdRh04HUUdRh0rGyobRh0qGzodRx00Hd8aRx3fGuAaSB00HUcdSB03HTQdSR05HTcdSR03HUgdSh07HTkdSh05HUkdSx07HUodSx08HTsdTB09HTwdTB08HUsdTR09HUwdTR0+HT0dTh0/HT4dTh0+HU0dTx1AHT8dTx0/HU4dUB1BHUAdUB1CHUEdUB1AHU8dUR1CHVAdUh1HHeAaUx1DHUIdUx1CHVEdVB1IHUcdVB1JHUgdVB1HHVIdVR1EHUMdVR1DHVMdVh1JHVQdVx1FHUQdVx1EHVUdWB1KHUkdWB1JHVYdWR1FHVcdWR1GHUUdWR0rG0YdWh1KHVgdWh1LHUodWx1LHVodWx1MHUsdXB1MHVsdXB1NHUwdXB1OHU0dXR1PHU4dXR1OHVwdXh1PHV0dXx1PHV4dXx1QHU8dYB1QHV8dYB1RHVAdYB1THVEdYR1THWAdYR1VHVMdYh1VHWEdYh1XHVUdYx1ZHVcdYx1XHWIdZB0rG1kdZB0sGysbZB1ZHWMdZR3gGuEaZR1SHeAaZh1UHVIdZh1SHWUdZx1UHWYdZx1WHVQdaB1WHWcdaB1YHVYdaR1aHVgdaR1YHWgdah1aHWkdah1bHVodax1cHVsdax1bHWodbB1dHVwdbB1cHWsdbR1eHV0dbR1dHWwdbh1fHV4dbh1eHW0dbx1gHV8dbx1hHWAdbx1fHW4dcB1mHWUdcB1lHeEacR1hHW8dch1mHXAdcx1iHWEdcx1hHXEddB1mHXIddB1nHWYddR1jHWIddR1iHXMddh1nHXQddh1oHWcddh1pHWgddx0sG2Qddx1kHWMddx1jHXUdeB1pHXYdeR1qHWkdeR1pHXgdeh1rHWodeh1qHXkdex1rHXodex1sHWsdfB1sHXsdfB1tHWwdfR1tHXwdfR1uHW0dfh1uHX0dfh1vHW4dfx1vHX4dfx1xHW8dgB1xHX8dgB1zHXEdgR1zHYAdgR11HXMdgh13HXUdgh0tGywbgh11HYEdgh0sG3cdgx3hGuIagx1wHeEahB1yHXAdhB1wHYMdhR1yHYQdhR10HXIdhh10HYUdhh12HXQdhx14HXYdhx12HYYdiB14HYcdiB15HXgdiB16HXkdiR16HYgdih17HXodih18HXsdih16HYkdix18HYodjB19HXwdjB18HYsdjR2DHeIajh1+HX0djh19HYwdjx2FHYQdjx2EHYMdjx2DHY0dkB2AHX8dkB1/HX4dkB1+HY4dkR2FHY8dkh2AHZAdkx2GHYUdkx2FHZEdlB2AHZIdlB2BHYAdlR2GHZMdlR2HHYYdlh2BHZQdlh0tG4Idlh2CHYEdlx2IHYcdlx2JHYgdlx2HHZUdmB2JHZcdmR2KHYkdmR2LHYodmR2JHZgdmh2LHZkdmx2MHYsdmx2LHZodnB2OHYwdnB2QHY4dnB2MHZsdnR2QHZwdnR2SHZAdnh2SHZ0dnx2SHZ4dnx2UHZIdoB0uGy0boB2UHZ8doB2WHZQdoB0tG5YdoR2NHeIaoR3iGuMaoh2PHY0doh2NHaEdox2RHY8dox2PHaIdpB2RHaMdpB2THZEdpR2THaQdpR2VHZMdph2VHaUdph2XHZUdpx2XHaYdpx2YHZcdqB2ZHZgdqB2YHacdqR2ZHagdqR2aHZkdqh2bHZodqh2aHakdqx2hHeMarB2cHZsdrB2bHaodrR2iHaEdrR2hHasdrh2eHZ0drh2cHawdrh2dHZwdrx2iHa0drx2jHaIdsB2eHa4dsR2kHaMdsR2jHa8dsh2fHZ4dsh2eHbAdsx2lHaQdsx2kHbEdtB2gHZ8dtB0uG6AdtB2fHbIdtR2mHaUdtR2lHbMdth2nHaYdth2oHacdth2mHbUdtx2oHbYduB2pHagduB2qHakduB2oHbcduR2qHbgduh2sHaoduh2qHbkdux2uHawdux2sHbodvB2wHa4dvB2yHbAdvB2uHbsdvR2yHbwdvh2yHb0dvh0vGy4bvh0uG7Qdvh20HbIdvx2rHeMavx3jGuQawB2tHasdwB2vHa0dwB2rHb8dwR2vHcAdwh2xHa8dwh2zHbEdwh2vHcEdwx2zHcIdxB21HbMdxB2zHcMdxR21HcQdxR22HbUdxR23HbYdxh23HcUdxx23HcYdxx25Hbgdxx24HbcdyB25HccdyR2/HeQayh26Hbkdyh25Hcgdyx3BHcAdyx2/Hckdyx3AHb8dzB27HbodzB26HcodzR3BHcsdzh28Hbsdzh27Hcwdzx3CHcEdzx3DHcIdzx3BHc0d0B29Hbwd0B28Hc4d0R3DHc8d0h2+Hb0d0h0vG74d0h29HdAd0x3EHcMd0x3FHcQd0x3DHdEd1B3FHdMd1R3FHdQd1R3GHcUd1h3HHcYd1h3IHccd1h3GHdUd1x3IHdYd2B3KHcgd2B3IHdcd2R3MHcod2R3OHcwd2R3KHdgd2h3OHdkd2x3QHc4d2x3OHdod3B0wGy8b3B0vG9Id3B3SHdAd3B3QHdsd3R3JHeQa3R3kGuUa3h3LHckd3h3JHd0d3x3NHcsd3x3LHd4d4B3NHd8d4B3PHc0d4R3RHc8d4R3PHeAd4h3RHeEd4h3THdEd4x3THeId4x3UHdMd5B3UHeMd5B3VHdQd5R3VHeQd5R3WHdUd5h3dHeUa5x3WHeUd5x3XHdYd6B3dHeYd6B3eHd0d6R3XHecd6R3YHdcd6R3ZHdgd6h3fHd4d6h3eHegd6x3ZHekd6x3aHdkd7B3gHd8d7B3fHeod7R3aHesd7h3iHeEd7h3hHeAd7h3gHewd7x3aHe0d7x3bHdod8B3iHe4d8R3cHdsd8R3bHe8d8R0wG9wd8h3jHeId8h3iHfAd8x3kHeMd8x3jHfId9B3lHeQd9B3kHfMd9B3nHeUd9R3nHfQd9h3pHecd9h3nHfUd9x3rHekd9x3pHfYd+B3tHesd+B3rHfcd+R3vHe0d+R3tHfgd+h0xGzAb+h3xHe8d+h0wG/Ed+h3vHfkd+x3mHeUa+x3lGuYa/B3oHeYd/B3mHfsd/R3qHegd/R3oHfwd/h3sHeod/h3qHf0d/x3uHewd/x3sHf4dAB7wHe4dAB7uHf8dAR7yHfAdAR7wHQAeAh7yHQEeAh7zHfIdAx7zHQIeAx70HfMdBB77HeYaBR71HfQdBR70HQMeBh78HfsdBh77HQQeBx71HQUeBx72HfUdBx73HfYdCB78HQYeCB79HfwdCR73HQceCh79HQgeCh7+Hf0dCx73HQkeCx74HfcdCx75HfgdDB7/Hf4dDB4AHv8dDB7+HQoeDR75HQseDh4BHgAeDh4AHgweDx75HQ0eDx4xG/odDx76HfkdEB4BHg4eER4CHgEeER4BHhAeEh4DHgIeEh4CHhEeEx4FHgMeEx4DHhIeFB4HHgUeFB4FHhMeFB4JHgceFR4LHgkeFR4JHhQeFh4LHhUeFx4NHgseFx4LHhYeGB4yGzEbGB4xGw8eGB4PHg0eGB4NHhceGR4EHuYaGR7mGucaGh4EHhkeGh4GHgQeGx4IHgYeGx4GHhoeHB4KHggeHB4IHhseHR4MHgoeHR4KHhweHh4OHgweHh4MHh0eHx4RHhAeHx4QHg4eHx4OHh4eIB4RHh8eIR4ZHucaIR4aHhkeIh4SHhEeIh4RHiAeIx4SHiIeIx4THhIeJB4aHiEeJR4UHhMeJR4THiMeJh4aHiQeJh4bHhoeJx4UHiUeJx4VHhQeKB4bHiYeKB4cHhseKB4dHhweKR4VHiceKR4WHhUeKh4dHigeKx4WHikeKx4XHhYeLB4dHioeLB4fHh4eLB4eHh0eLR4XHiseLR4yGxgeLR4YHhceLh4fHiweLx4gHh8eLx4fHi4eMB4gHi8eMB4iHiAeMR4jHiIeMR4iHjAeMh4jHjEeMh4nHiUeMh4lHiMeMx4nHjIeNB4pHiceNB4nHjMeNR4pHjQeNR4rHikeNh4zGzIbNh4yGy0eNh4tHiseNh4rHjUeNx7nGugaNx4hHucaOB4hHjceOB4kHiEeOR4mHiQeOR4kHjgeOh4oHiYeOh4qHigeOh4mHjkeOx4qHjoePB4sHioePB4qHjsePR4uHiwePR4sHjwePh4vHi4ePh4wHi8ePh4uHj0ePx43HugaQB4wHj4eQR44HjceQR43Hj8eQh4xHjAeQh4wHkAeQx45HjgeQx44HkEeRB4yHjEeRB4xHkIeRR45HkMeRR46HjkeRh4yHkQeRh4zHjIeRx46HkUeRx47HjoeSB4zHkYeSB40HjMeSR47HkceSR48HjseSh40HkgeSh41HjQeSx48HkkeSx49HjweTB41HkoeTB4zGzYeTB42HjUeTR49HkseTR4+Hj0eTh4+Hk0eTh5AHj4eTx5AHk4eTx5CHkAeUB5EHkIeUB5CHk8eUR5EHlAeUR5GHkQeUh5GHlEeUh5IHkYeUx5KHkgeUx5IHlIeVB40GzMbVB4zG0weVB5MHkoeVB5KHlMeVR4/HugaVR7oGukaVh4/HlUeVh5DHkEeVh5BHj8eVx5DHlYeWB5DHlceWB5FHkMeWR5JHkceWR5FHlgeWR5HHkUeWh5JHlkeWx5LHkkeWx5JHloeXB5LHlseXB5NHkseXR5VHukaXh5OHk0eXh5PHk4eXh5NHlweXx5XHlYeXx5WHlUeXx5VHl0eYB5PHl4eYR5XHl8eYh5RHlAeYh5QHk8eYh5PHmAeYx5YHlceYx5XHmEeZB5SHlEeZB5RHmIeZR5ZHlgeZR5YHmMeZh5SHmQeZh5THlIeZx5ZHmUeZx5aHlkeZx5bHloeaB5THmYeaR5bHmceah5THmgeah40G1Qeah5UHlMeax5bHmkeax5cHlseax5eHlwebB5eHmsebR5eHmwebR5gHl4ebh5gHm0ebh5iHmAebx5mHmQebx5iHm4ebx5kHmIecB5oHmYecB5mHm8ecR5oHnAech5qHmgech40G2oech41GzQbch5oHnEecx5dHukacx7pGuoadB5dHnMedB5fHl0edR5fHnQedR5hHl8edh5hHnUedh5jHmEedh5lHmMedx5lHnYeeB5lHnceeB5nHmUeeR5pHmceeR5nHngeeh5zHuoaex5rHmkeex5pHnkefB50HnMefB51HnQefB5zHnoefR5sHmsefR5rHnsefh52HnUefh51Hnwefx5tHmwefx5sHn0egB52Hn4egR5uHm0egR5tHn8egh52HoAegh53HnYegx5vHm4egx5uHoEehB54HncehB53HoIehR5wHm8ehR5vHoMehh5wHoUehh5xHnAehx55Hngehx57Hnkehx54HoQeiB5xHoYeiB41G3IeiB5yHnEeiR59HnseiR57Hoceih59Hokeix59Hooeix5/Hn0ejB5/HosejB6BHn8ejR6BHowejR6DHoEejh6DHo0ejh6FHoMejx6GHoUejx6FHo4ekB6IHoYekB6GHo8ekB41G4gekB42GzUbkR56HuoakR58HnoekR7qGusakh58HpEekx58HpIekx5+HnwelB5+HpMelB6AHn4elR6AHpQelR6CHoAelR6EHoIelh6EHpUelx6HHoQelx6EHpYemB6RHusamR6KHokemR6HHpcemR6JHocemh6RHpgemh6SHpEemx6KHpkenB6THpIenB6SHpoenR6LHooenR6MHosenR6KHpsenh6UHpMenh6THpwenx6MHp0eoB6VHpQeoB6WHpUeoB6UHp4eoR6NHoweoR6MHp8eoh6WHqAeox6OHo0eox6NHqEepB6XHpYepB6ZHpcepB6WHqIepR6PHo4epR6OHqMeph6ZHqQepx6QHo8epx42G5Aepx6PHqUeqB6bHpkeqB6ZHqYeqR6bHqgeqR6dHpseqh6fHp0eqh6dHqkeqx6fHqoeqx6hHp8eqx6jHqEerB6jHqserR6jHqwerR6lHqMerh42G6cerh6lHq0erh43GzYbrh6nHqUerx6YHusarx7rGuwasB6cHpoesB6aHpgesB6YHq8esR6cHrAesh6cHrEesh6eHpwesx6gHp4esx6eHrIetB6gHrMetB6iHqAetR6iHrQetR6kHqIeth6vHuwatx6kHrUetx6mHqQeuB6wHq8euB6vHrYeuR6oHqYeuR6mHrceuR6pHqgeuh6xHrAeuh6wHrgeuh6yHrEeux6pHrkevB6yHroevR6qHqkevR6rHqoevR6pHrsevh60HrMevh6zHrIevh6yHrwevx6rHr0ewB60Hr4ewR6sHqsewR6rHr8ewR6tHqwewh61HrQewh63HrUewh60HsAewx6tHsEexB65HrcexB63HsIexR6uHq0exR43G64exR6tHsMexh65HsQexx65HsYexx67HrkeyB69HrseyB67HsceyR7BHr8eyR6/Hr0eyR69Hsgeyh7BHskeyx7BHsoeyx7DHsEezB7DHssezB44GzcbzB43G8UezB7FHsMezR62HuwazR64HrYezR7sGu0azh66Hrgezh64Hs0ezx66Hs4e0B68Hroe0B66Hs8e0R7AHr4e0R6+Hrwe0R68HtAe0h7AHtEe0x7NHu0a1B7AHtIe1B7CHsAe1R7OHs0e1R7NHtMe1h7CHtQe1h7EHsIe1x7QHs8e1x7OHtUe1x7PHs4e2B7GHsQe2B7EHtYe2R7QHtce2h7GHtge2h7HHsYe2x7RHtAe2x7QHtke3B7IHsce3B7HHtoe3R7SHtEe3R7RHtse3h7JHsge3h7IHtwe3x7SHt0e3x7UHtIe4B7JHt4e4B7KHske4B7LHsoe4R7WHtQe4R7UHt8e4h7LHuAe4x7YHtYe4x7WHuEe5B7MHsse5B44G8we5B7LHuIe5R7aHtge5R7cHtoe5R7YHuMe5h7cHuUe5x7eHtwe5x7cHuYe6B7gHt4e6B7eHuce6R7iHuAe6R7gHuge6h45Gzgb6h44G+Qe6h7kHuIe6h7iHuke6x7THu0a6x7tGu4a7B7VHtMe7B7THuse7R7VHuwe7R7XHtUe7R7ZHtce7h7ZHu0e7x7bHtke7x7ZHu4e8B7bHu8e8B7dHtse8R7sHuse8R7rHu4a8h7dHvAe8h7fHt0e8x7sHvEe9B7hHt8e9B7fHvIe9R7sHvMe9R7tHuwe9h7jHuEe9h7hHvQe9x7uHu0e9x7vHu4e9x7tHvUe+B7jHvYe+B7lHuMe+R7vHvce+h7lHvge+h7mHuUe+x7wHu8e+x7vHvke/B7mHvoe/B7nHuYe/R7yHvAe/R7wHvse/R70HvIe/h7nHvwe/h7oHuce/x70Hv0eAB/pHugeAB/qHukeAB/oHv4eAR/2HvQeAR/0Hv8eAh/qHgAfAh85G+oeAx/4HvYeAx/2HgEfAx/6HvgeBB/6HgMfBR/8HvoeBR/+HvweBR/6HgQfBh8AH/4eBh/+HgUfBx8AHwYfCB86GzkbCB8CHwAfCB85GwIfCB8AHwcfCR/xHu4aCR/uGu8aCh/zHvEeCh/xHgkfCx/1HvMeCx/zHgofDB/3HvUeDB/1HgsfDR/3HgwfDR/5HvceDh/5Hg0fDh/7HvkeDx8JH+8aEB/7Hg4fEB/9HvseER8LHwofER8JHw8fER8KHwkfEh//Hv0eEh/9HhAfEx8LHxEfFB8BH/8eFB//HhIfFR8LHxMfFR8MHwsfFh8DHwEfFh8BHxQfFx8NHwwfFx8MHxUfGB8DHxYfGB8EHwMfGR8NHxcfGR8OHw0fGh8EHxgfGh8FHwQfGx8QHw4fGx8OHxkfHB8FHxofHB8GHwUfHR8SHxAfHR8QHxsfHh8GHxwfHh8HHwYfHx8UHxIfHx8SHx0fIB8HHx4fIB86GwgfIB8IHwcfIR8WHxQfIR8UHx8fIh8YHxYfIh8WHyEfIx8aHxgfIx8cHxofIx8YHyIfJB8cHyMfJR8eHxwfJR8cHyQfJh87GzobJh86GyAfJh8gHx4fJh8eHyUfJx8PH+8aJx/vGvAaKB8RHw8fKB8PHycfKB8THxEfKR8THygfKh8VHxMfKh8THykfKx8XHxUfKx8ZHxcfKx8VHyofLB8oHycfLB8nH/AaLR8ZHysfLh8oHywfLx8bHxkfLx8ZHy0fMB8pHygfMB8oHy4fMB8qHykfMR8dHxsfMR8fHx0fMR8bHy8fMh8qHzAfMx8fHzEfNB8qHzIfNB8rHyofNR8fHzMfNR8hHx8fNR8iHyEfNh8tHysfNh8rHzQfNx8iHzUfOB8vHy0fOB8xHy8fOB8tHzYfOR8iHzcfOR8jHyIfOh8zHzEfOh8xHzgfOx8jHzkfOx8kHyMfPB8zHzofPR8kHzsfPR8lHyQfPh81HzMfPh8zHzwfPx8lHz0fPx87GyYfPx8mHyUfQB83HzUfQB81Hz4fQR85HzcfQR83H0AfQh87HzkfQh85H0EfQh89HzsfQx8/Hz0fQx89H0IfRB88GzsbRB87Gz8fRB8/H0MfRR/wGvEaRR8sH/AaRh8uHywfRh8sH0UfRh9FH/EaRx9GH/EaRx8wHy4fRx8uH0YfSB9HH/EaSB8wH0cfSB8yHzAfSR80HzIfSR8yH0gfSR9IH/EaSh82HzQfSh9JH/EaSh80H0kfSx84HzYfSx82H0ofSx9KH/EaTB86HzgfTB88HzofTB84H0sfTB9LH/EaTR88H0wfTR9MH/EaTh8+HzwfTh9AHz4fTh88H00fTx9BH0AfTx9AH04fUB9BH08fUR9BH1AfUR9CH0EfUh9CH1EfUh9DH0IfUx9DH1IfUx89GzwbUx88G0QfUx9EH0MfVB/xGvIaVR/xGlQfVR9UH/IaVh9VH/IaVh/xGlUfVx/xGlYfVx9WH/IaWB/xGlcfWB9XH/IaWR/xGlgfWR9YH/IaWR9NH/EaWR9OH00fWh9OH1kfWx9OH1ofWx9PH04fXB9QH08fXB9PH1sfXB9RH1AfXR9RH1wfXh9SH1EfXh9TH1IfXh9RH10fXx89G1MfXx9TH14fYB/yGvMaYR9gH/MaYR/yGmAfYh9hH/MaYh/yGmEfYx9iH/MaYx/yGmIfZB9jH/MaZB/yGmMfZR9kH/MaZR/yGmQfZh9lH/MaZh/yGmUfZh9ZH/IaZx9bH1ofZx9aH1kfZx9ZH2YfaB9cH1sfaB9bH2cfaR9cH2gfah9dH1wfah9cH2kfax9eH10fax9dH2ofbB8+Gz0bbB89G18fbB9fH14fbB9eH2sfbR/zGvQabh/zGm0fbh9tH/Qabx/zGm4fbx9uH/QacB9vH/QacB/zGm8fcR/zGnAfcR9wH/Qach9xH/Qach/zGnEfcx9mH/Macx/zGnIfdB9nH2YfdB9oH2cfdB9mH3MfdR9oH3QfdR9pH2gfdh9pH3Ufdx9pH3Yfdx9qH2kfeB9qH3cfeB9rH2ofeR9rH3gfeR8/Gz4beR8+G2wfeR9sH2sfeh/0GvUaex96H/Uaex/0GnoffB97H/UafB/0GnsffR98H/UafR/0Gnwffh/0Gn0ffh99H/Uafx9yH/Qafx9zH3Iffx9+H/Uafx/0Gn4fgB9zH38fgR90H3MfgR9zH4Afgh91H3Qfgh90H4Efgx92H3Ufgx93H3Yfgx91H4IfhB93H4MfhR93H4QfhR94H3cfhh94H4Ufhh95H3gfhh8/G3kfhh9AGz8bhh9BG0Abhx/1GvYaiB/1GocfiB+HH/YaiR+IH/YaiR/1Gogfih/1Gokfih+JH/Yaix/1Goofix+KH/YajB9/H/UajB+AH38fjB/1GosfjR+AH4wfjh+BH4Afjh+AH40fjh+CH4Efjx+CH44fkB+DH4IfkB+CH48fkB+EH4MfkR+EH5Afkh+GH4Ufkh+FH4Qfkh+EH5Efkx9BG4Yfkx+GH5IflB/2GvcalR/2GpQflR+UH/calh/2GpUflh+VH/calx+WH/calx/2GpYfmB/2GpcfmB+XH/camR/2GpgfmR+YH/camR+LH/Yamh+LH5kfmh+MH4sfmx+MH5ofmx+NH4wfnB+OH40fnB+NH5sfnR+OH5wfnR+PH44fnh+PH50fnh+QH48fnx+QH54fnx+RH5AfoB+SH5EfoB+RH58foR9BG5MfoR+TH5IfoR9CG0EboR9DG0IboR+SH6Afoh/3Gvgaox+iH/gaox/3GqIfpB/3GqMfpB+jH/gapR/3GqQfpR+kH/gaph/3GqUfph+lH/gapx/3GqYfpx+ZH/caqB+aH5kfqB+ZH6cfqR+bH5ofqR+aH6gfqh+cH5sfqh+bH6kfqx+dH5wfqx+cH6ofrB+eH50frB+dH6sfrR+fH54frR+eH6wfrh+gH58frh+fH60frx9DG6Efrx+hH6Afrx+gH64fsB/4GvkasR/4GrAfsR+wH/kash/4GrEfsh+xH/kasx+yH/kasx/4GrIftB/4GrMftB+zH/katR+0H/katR+nH6YftR+mH/gatR/4GrQfth+nH7Uftx+nH7Yftx+oH6cfuB+oH7cfuB+pH6gfuB+qH6kfuR+qH7gfuh+qH7kfuh+rH6ofux+sH6sfux+rH7ofvB+sH7sfvB+tH6wfvR+tH7wfvR+uH60fvR+vH64fvh+vH70fvh9EG0Mbvh9DG68fvx/5GvoawB/5Gr8fwB+/H/oawR/5GsAfwR/AH/oawh/BH/oawh/5GsEfwx/CH/oawx/5GsIfxB/5GsMfxB+1H/kaxR+2H7UfxR+1H8Qfxh+3H7Yfxh+2H8Ufxx+4H7cfxx+3H8YfyB+5H7gfyB+6H7kfyB+4H8cfyR+6H8gfyh+7H7ofyh+8H7sfyh+6H8kfyx+8H8ofzB+9H7wfzB+8H8sfzR++H70fzR9EG74fzR9FG0QbzR+9H8wfzh/6Gvsazx/OH/sazx/6Gs4f0B/PH/sa0B/6Gs8f0R99G34b0R/7Gn0b0R/QH/sa0R/6GtAf0h9+G38b0h/DH/oa0h/6GtEf0h/RH34b0x9/G4Ab0x/DH9If0x/EH8Mf0x/SH38b1B+AG4Eb1B/TH4Ab1B/FH8Qf1B/EH9Mf1R+BG4Ib1R/GH8Uf1R/HH8Yf1R/UH4Eb1R/FH9Qf1h+CG4Mb1h+DG4Qb1h/VH4Ib1h/HH9Uf1x/HH9Yf1x+EG4Ub1x/IH8cf1x/WH4Qb2B+FG4Yb2B/JH8gf2B/XH4Ub2B/IH9cf2R/JH9gf2R/YH4Yb2R+GG4cb2R/KH8kf2h/KH9kf2h+HG4gb2h+IG0cb2h/LH8of2h/ZH4cb2x/LH9of2x/aH0cb2x/MH8sf3B/MH9sf3B9GG0Ub3B9HG0Yb3B/bH0cb3B9FG80f3B/NH8wf6R/dH1wW6R9cFmkW6h/eH90f6h/dH+kf6x/fH94f6x/eH+of7B9pFmoW7B/pH2kW7R/gH98f7R/fH+sf7h/pH+wf7h/qH+kf7x/hH+Af7x/gH+0f8B/qH+4f8B/rH+of8R/iH+Ef8R/hH+8f8h9qFmsW8h/sH2oW8x/rH/Af8x/tH+sf9B/jH+If9B/iH/Ef9R/sH/If9R/uH+wf9h/tH/Mf9h/vH+0f9x/kH+Mf9x/jH/Qf+B/uH/Uf+B/wH+4f+R/vH/Yf+R/xH+8f+h/lH+Qf+h/kH/cf+x9rFmwW+x/yH2sW/B/wH/gf/B/zH/Af/R/xH/kf/R/0H/Ef/h/mH+Uf/h/lH/of/x/yH/sf/x/1H/IfACDzH/wfACD2H/MfASD0H/0fASD3H/QfAiDnH+YfAiDmH/4fAyD1H/8fAyD4H/UfBCD2HwAgBCD5H/YfBSD3HwEgBSD6H/cfBiDoH+cfBiAjFugfBiAkFiMWBiDnHwIgByBsFm0WByD7H2wWCCD8H/gfCCD4HwMgCSD9H/kfCSD5HwQgCiD+H/ofCiD6HwUgCyD/H/sfCyD7HwcgDCAAIPwfDCD8HwggDSABIP0fDSD9HwkgDiACIP4fDiD+HwogDyADIP8fDyD/HwsgECAEIAAgECAAIAwgESABIA0gESAFIAEgEiAlFiQWEiAkFgYgEiAGIAIgEiACIA4gEyBtFm4WEyAHIG0WEyALIAcgFCAIIAMgFCADIA8gFSAEIBAgFSAJIAQgFiAFIBEgFiAKIAUgFyALIBMgGCAIIBQgGCAMIAggGCAQIAwgGSAJIBUgGSANIAkgGiAKIBYgGiAOIAogGyALIBcgGyAPIAsgHCAQIBggHSANIBkgHSARIA0gHiASIA4gHiAmFiUWHiAOIBogHiAlFhIgHyATIG4WHyBuFm8WHyBvFm8UHyBvFEEWICAYIBQgICAPIBsgICAUIA8gISAVIBAgISAQIBwgIiARIB0gIiAWIBEgIyAXIBMgIyBBFkIWIyAfIEEWIyATIB8gJCAYICAgJSAZIBUgJSAVICEgJiAWICIgJiAaIBYgJyAbIBcgJyBCFkMWJyAjIEIWJyAXICMgKCAcIBggKCAYICQgKSAZICUgKSAdIBkgKiAnFiYWKiAmFh4gKiAaICYgKiAeIBogKyBDFkQWKyAgIBsgKyAnIEMWKyAbICcgLCAcICggLCAhIBwgLSAdICkgLSAiIB0gLiBEFkUWLiArIEQWLiAkICAgLiAgICsgLyAhICwgLyAlICEgMCAmICIgMCAiIC0gMSBFFkYWMSAoICQgMSAuIEUWMSAkIC4gMiApICUgMiAlIC8gMyAoFicWMyAqICYgMyAnFiogMyAmIDAgNCBGFkcWNCAsICggNCAxIEYWNCAoIDEgNCAvICwgNSApIDIgNSAtICkgNiAvIDQgNiBHFkgWNiA0IEcWNyAtIDUgNyAwIC0gOCAyIC8gOCA1IDIgOCA2IEgWOCBIFkkWOCAvIDYgOSAzIDAgOSApFigWOSAoFjMgOSAwIDcgOiA4IEkWOiBJFkoWOiA1IDggOyA1IDogOyA3IDUgOyA6IEoWOyBKFksWPCA5IDcgPCApFjkgPCA3IDsgPCA7IEsWPCBLFkwWPCBMFisWPCAqFikWPCArFioW3R8+ID0g3R89IFwW3h8/ID4g3h8+IN0f3x9AID8g3x8/IN4f4B9BIEAg4B9AIN8f4R9CIEEg4R9DIEIg4R9BIOAf4h9DIOEf4x9EIEMg4x9FIEQg4x9DIOIf5B9GIEUg5B9FIOMf5R9GIOQf5h9HIEYg5h9IIEcg5h9GIOUf5x9JIEgg5x9IIOYf6B9JIOcfIxYiFkkgIxZJIOgfWyBLIEogWyBKIFcgXCBMIEsgXCBLIFsgXSBNIEwgXSBMIFwgXiBXIFggXiBbIFcgXyBOIE0gXyBNIF0gYCBbIF4gYCBcIFsgYSBPIE4gYSBOIF8gYiBdIFwgYiBcIGAgYyBQIE8gYyBPIGEgZCBYIFkgZCBeIFggZSBdIGIgZSBfIF0gZiBRIFAgZiBQIGMgZyBgIF4gZyBeIGQgaCBfIGUgaCBhIF8gaSBSIFEgaSBRIGYgaiBgIGcgaiBiIGAgayBjIGEgayBhIGggbCBSIGkgbCBTIFIgbSBZIFogbSBaID0gbSA9ID4gbSBkIFkgbiBiIGogbiBlIGIgbyBmIGMgbyBjIGsgcCBUIFMgcCBTIGwgcSA+ID8gcSBkIG0gcSBnIGQgcSBtID4gciBlIG4gciBoIGUgcyBmIG8gcyBpIGYgdCBVIFQgdCBUIHAgdSA/IEAgdSBnIHEgdSBxID8gdSBqIGcgdiBrIGggdiBoIHIgdyBpIHMgdyBsIGkgeCBWIFUgeCAdFlYgeCAeFh0WeCBVIHQgeSBAIEEgeSBqIHUgeSB1IEAgeSBuIGogeiBvIGsgeiBrIHYgeyBsIHcgeyBwIGwgfCBBIEIgfCByIG4gfCB5IEEgfCBuIHkgfSBvIHogfSBzIG8gfiB0IHAgfiBwIHsgfyBCIEMgfyB8IEIgfyByIHwgfyB2IHIggCBzIH0ggCB3IHMggSAfFh4WgSAeFngggSB4IHQggSB0IH4ggiBDIEQggiB6IHYggiB/IEMggiB2IH8ggyB7IHcggyB3IIAghCBEIEUghCCCIEQghCB6IIIghCB9IHoghSB+IHsghSB7IIMghiBFIEYghiCAIH0ghiCEIEUghiB9IIQghyAgFh8WhyAfFoEghyCBIH4ghyB+IIUgiCBGIEcgiCCGIEYgiCCAIIYgiCCDIIAgiSCIIEcgiSCDIIggiSBHIEggiSCFIIMgiiCHIIUgiiCJIEggiiBIIEkgiiBJICIWiiAhFiAWiiAiFiEWiiAgFocgiiCFIIkgSyCMIIsgSyCLIEogTCCNIIwgTCCMIEsgTSCOII0gTSCNIEwgTiCPII4gTiCOIE0gTyCQII8gTyCPIE4gUCCRIJAgUCCQIE8gUSCSIJEgUSCRIFAgUiCTIJIgUiCSIFEgUyCUIJMgUyCTIFIgVCCVIJQgVCCUIFMgVSCWIJUgVSCVIFQgViCXIJYgViCWIFUgHRYcFpcgHRaXIFYgjSCYIIwgpiCZIJggpiCNII4gpiCYII0gpyCbIJogqCCdIJwgqSCfIJ4gqiCaIJkgqiCOII8gqiCmII4gqiCZIKYgqyCcIJsgqyCbIKcgrCChIKAgrSCjIKIgriCeIJ0griCdIKggryCgIJ8gryCfIKkgsCCPIJAgsCCaIKogsCCqII8gsCCnIJogsSCoIJwgsSCcIKsgsiCiIKEgsiChIKwgsyCeIK4gsyCpIJ4gtCCsIKAgtCCgIK8gtSAZFhgWtSCkIKMgtSClIKQgtSAYFqUgtSCjIK0gtiCQIJEgtiCwIJAgtiCrIKcgtiCnILAgtyCoILEgtyCuIKggtyCzIK4guCCiILIguCCtIKIguSCvIKkguSCpILMguiCsILQguiCyIKwguyCrILYguyCRIJIguyCxIKsguyC2IJEgvCCzILcgvSC0IK8gvSCvILkgviAaFhkWviC1IK0gviCtILggviAZFrUgvyCyILogvyC4ILIgwCCzILwgwCC5ILMgwSC3ILEgwSCxILsgwSC7IJIgwSCSIJMgwiC6ILQgwiC0IL0gwyC5IMAgwyC9ILkgxCC8ILcgxCDBIJMgxCC3IMEgxSC+ILggxSC4IL8gxSAaFr4gxiDFIL8gxiAaFsUgxiC6IMIgxiC/ILogxyDCIL0gxyC9IMMgyCCTIJQgyCDAILwgyCDDIMAgyCDEIJMgyCC8IMQgySCUIJUgySDIIJQgySDDIMggyiDGIMIgyiDCIMcgyyDHIMMgyyDDIMkgyyCVIJYgyyDJIJUgzCAbFhoWzCAaFsYgzCDGIMogzSCWIJcgzSDHIMsgzSDKIMcgzSDLIJYgziAcFhsWziCXIBwWziAbFswgziDNIJcgziDMIMogziDKIM0g9SD0IM8g0CD1IM8g9iD1INAg0SD2INAg9yD2INEg0iD3INEg+CD3INIg0yD4INIg+SD4INMg1CD5INMg+iD5INQg1SD6INQg+yD6INUg1iD7INUg/CD7INYg1yD8INYg/SD8INcg2CD9INcg/iD9INgg2SD+INgg/yD+INkg2iD/INkgACH/INog2yAAIdogASEAIdsg3CABIdsgAiEBIdwg3SACIdwgAyECId0g3iADId0gBCEDId4g3yAEId4g3yAFIQQh4CAFId8g4CAGIQUh4SAGIeAg4SAHIQYh4iAHIeEg4iAIIQch4yAIIeIg4yAJIQgh5CAJIeMg5CAKIQkh5SAKIeQg5SALIQoh5iALIeUg5iAMIQsh5yAMIeYg5yANIQwh6CANIecg6CAOIQ0h6SAOIegg6SAPIQ4h6iAPIekg6iAQIQ8h6yAQIeog6yARIRAh7CASIREh7CARIesg7SATIRIh7SASIewg7iAUIRMh7iATIe0g7yAVIRQh7yAUIe4g8CAWIRUh8CAVIe8g8SAXIRYh8SAWIfAg8iAYIRch8iAXIfEg8yAZIRgh8yAYIfIgXyEZIfMgWyFdIVwhWiFdIVshSyFdIVohSyFPIU4hSyFQIU8hSyFRIVAhSyFSIVEhSyFTIVIhSyFUIVMhSyFVIVQhSyFWIVUhSyFXIVYhSyFYIVchSyFZIVghSyFaIVkhSyFeIV0hTCEZIV8hTCFeIUshTCFfIV4hTSEZIUwhTSEaIRkhSiEaIU0hSiEbIRohSCFKIUkhRyFKIUghRiFKIUchRSFKIUYhRCFKIUUhQyFKIUQhQiFKIUMhPCEbIUohPCFKIUIhPSEbITwhPSEcIRshPiEcIT0hPiEdIRwhPyEdIT4hPyEeIR0hQCEeIT8hQCEfIR4hQSEgIR8hQSEfIUAhOyEgIUEhJyEhISAhJyEiISEhLiEgITshLyEgIS4hMCEnISAhMCEgIS8hMSEnITAhOSE6IS0hMiEnITEhMiEtISchOCE5IS0hMyEtITIhNyE4IS0hNCEtITMhNiE3IS0hNSEtITQhNSE2IS0hKCEjISIhKCEiISchKSEkISMhKSEjISghKiEkISkhKiElISQhKyElISohJiElISshLCEmISsh9CAmISwhzyD0ICwhXBY9IGAhWxZcFmAhjRZmIWUhjRaKFmYhjBZlIWQhjBaNFmUhYyGMFmQhYiGMFmMhYSGMFmIhixaMFmEhZyFqIWkhaCFqIWchbyFsIWshbyFtIWwhcCFuIW0hcCFtIW8hcSFuIXAhciFuIXEhcyFuIXIhdCFuIXMhdSFuIXQhdiFuIXUhdyFuIXYheCFuIXcheSFuIXghhyGKIYkhhyGLIYohhyGIIYshhiGHIYkhhSGGIYkhhCGFIYkhgyGEIYkhgiGDIYkhgSGCIYkhgCGBIYkhfyGAIYkhfiF/IYkheiGJIW4heiFuIXkhfSF+IYkheyGJIXohfCF9IYkhfCGJIXshjSGMIZEhuiGQIY8huiGRIZAhuiGNIZEhuyGPIY4huyGOIZIhuyGSIZMhuyGTIZQhuyG6IY8hvCG7IZQhvCGUIZUhvCGVIZYhvCGWIZchvCGXIZghvCGYIZkhvCGZIZohvCGaIZshvCGbIZwhvCGcIZ0hvSGdIZ4hvSGeIZ8hvSGfIaAhvSGgIaEhvSGhIaIhvSGiIaMhvSGjIaQhvSGkIaUhvSGlIaYhvSG8IZ0hviGmIachviGnIaghviGoIakhviGpIaohviG9IaYhvyGqIashvyGrIawhvyG+IaohwCGsIa0hwCG/IawhwSGtIa4hwSGuIa8hwSHAIa0hwiGvIbAhwiHBIa8hwyGwIbEhwyGxIbIhwyHCIbAhxCGyIbMhxCGzIbQhxCHDIbIhxSG0IbUhxSHEIbQhaSG1IbYhaSG2IbchaSG3IbghaSG4IbkhaSG5IWchaSHFIbUhziHLIc0hzCHNIcshzyHLIc4hyiHMIcsh0CHLIc8h0SHLIdAh0iHLIdEh0yHLIdIh1CHLIdMhySHKIcsh1SHLIdQh1iHLIdUhyCHJIcsh1yHLIdYhxyHIIcshxiHHIcshjSHXIdghjSHYIdkhjSHZIdohjSHLIdch2yGNIdoh3CGNIdsh3SGNIdwhjCGNId0h9SHeISMX9SHfId4h9SHgId8h9SHhIeAh9SHiIeEh9SHjIeIh9SEjF6wX9iHkIeMh9iHjIfUh9yHlIeQh9yHmIeUh9yHkIfYh9yH2IeYh+CH1IawX+SHmIfYh+SH2IfUh+SH1Ifgh+SH4IawX+iHmIfkh+iH5IawX+iGsF+gh+yHnIeYh+yHoIech+yH6Iegh+yHmIfoh/CGsF60X/CHoIawX/SHoIfwh/iHoIf0h/yHpIegh/yHoIf4hACL8Ia0XASIAIq0XASL8IQAiAiL8IQEiAyL9IfwhAyL8IQIiBCL9IQMiBCL+If0hBSL+IQQiBSLqIekhBSLrIeohBSL/If4hBSLpIf8hBiKtF64XByIBIq0XByKtFwYiByIGIq4XCCICIgEiCCIBIgciCSICIggiCSIDIgIiCiIEIgMiCiIDIgkiCyLrIQUiCyIEIgoiCyLsIeshCyIFIgQiDCIHIq4XDCKuF68XDSIHIgwiDSIIIgciDSIJIggiDiIJIg0iDyLtIewhDyIKIgkiDyILIgoiDyLsIQsiDyIOIu0hDyIJIg4iECIMIq8XECKvFxEiEiINIgwiEiIMIhAiEiIQIu4hEyLuIe0hEyLtIQ4iEyIOIg0iEyISIu4hEyINIhIiFCKvF5gXFCKYF/IhFCLyIfMhFCLzIfQhFCIRIq8XFCL0IfEhFCIQIhEiFSLxIfAhFSIQIhQiFSLuIRAiFSIUIvEhFiLvIe4hFiLwIe8hFiLuIRUiFiIVIvAhViJQFzoiViJTF1AXVyI6IjsiVyJWIjoiWCI7IjwiWCJXIjsiWSJEIkUiWSJFIkYiWiJYIjwiWiI8Ij0iWyJAIkEiWyJBIkIiXCJaIj0iXCI9Ij4iXSJZIkYiXiJbIkIiXiJCIkMiXyJcIj4iYCIXIhgiYCJGIkciYCJHIkgiYCJIIhciYCJdIkYiYSI+Ij8iYSI/IkAiYSJfIj4iYiJeIkMiYiJDIkQiYyJEIlkiYyJiIkQiZCJAIlsiZCJhIkAiZSJZIl0iZSJjIlkiZiJbIl4iZiJkIlsiZyJlIl0iZyJgIhgiZyJdImAiaCJmIl4iaCJeImIiaSJiImMiaSJoImIiaiJTF1YiayJpImMiayJjImUibCJWIlcibCJqIlYibSJXIlgibSJsIlcibiJrImUibiJnIhgibiJlImcibyJYIloibyJtIlgicCJvIloicCJaIlwicSJcIl8icSJwIlwiciJxIl8iciJfImEicyJyImEicyJhImQidCJzImQidCJkImYidSJ0ImYidSJmImgidiJoImkidiJ1ImgidyJpImsidyIZInYidyJ2ImkieCJTF2oieCJUF1MXeSIYIhkieSIZIncieSJuIhgieSJrIm4ieSJ3ImsieiJqImwieiJ4ImoieyJsIm0ieyJ6ImwifCJ7Im0ifCJtIm8ifSJ8Im8ifSJvInAifiJ9InAifiJwInEifyJxInIifyJ+InEigCJ/InIigCJyInMigSKAInMigSJzInQigiKBInQigiJ0InUigyIaIoIigyKCInUigyJ2IhkigyJ1InYihCIaIoMihCKDIhkihSJVF1QXhSJUF3gihiIZIhoihiIaIoQihiKEIhkihyKFIngihyJ4InoiiCKHInoiiCJ6InsiiSKIInsiiSJ7InwiiiKJInwiiiJ8In0iiyJ9In4iiyKKIn0ijCKLIn4ijCJ+In8ijSKMIn8ijSJ/IoAijiKAIoEijiKNIoAijyKBIoIijyKCIhoijyKOIoEikCIbIo8ikCKPIhoikSIbIpAikSKQIhoikiJVF4UikiJWF1UXkyIaIhsikyIbIpEikyKRIhoilCKFIocilCKSIoUilSKUIocilSKHIogiliKIIokiliKVIogilyKJIooilyKWIokimCKKIosimCKXIooimSKYIosimSKLIowimiKMIo0imiKZIowimyKNIo4imyKaIo0inCKPIhsinCKOIo8inCKbIo4inSKcIhsinSIcIpwiniIcIp0iniKdIhsinyJXF1YXnyJWF5IinyKSIpQioCIbIhwioCIcIp4ioCKeIhsioSKfIpQioiKhIpQioiKUIpUioyKVIpYioyKiIpUipCKjIpYipCKWIpcipSKkIpcipSKXIpgipiKlIpgipiKYIpkipyKmIpkipyKZIpoiqCKnIpoiqCKaIpsiqSKbIpwiqSKoIpsiqSKcIhwiqiIdIqkiqiKpIhwiqyIdIqoiqyKqIhwirCKfIqEirCJYF1cXrCJXF58irSIcIh0irSIdIqsirSKrIhwiriKsIqEiryKuIqEiryKhIqIisCKiIqMisCKvIqIisSKjIqQisSKwIqMisiKkIqUisiKxIqQisyKyIqUisyKlIqYitCKmIqcitCKzIqYitSKnIqgitSK0IqcitiKpIh0itiKoIqkitiK1IqgityIeIrYityK2Ih0iuCIeIrciuCK3Ih0iuSJYF6wiuSJZF1gXuSJaF1kXuiIdIh4iuiIeIrgiuiK4Ih0iuyKsIq4iuyK5IqwivCKuIq8ivCK7Iq4ivSKvIrAivSK8Iq8ivSKwIrEiviK9IrEivyKxIrIivyK+IrEiwCKyIrMiwCK/IrIiwSLAIrMiwSKzIrQiwiLBIrQiwiK0IrUiwyLCIrUiwyK2Ih4iwyK1IrYixCIfIsMixCLDIh4ixSIfIsQixSLEIh4ixiJaF7kixyIeIh8ixyIfIsUixyLFIh4iyCK5IrsiyCLGIrkiySLIIrsiySK7IrwiyiLJIrwiyiK8Ir0iyyK9Ir4iyyLKIr0izCK+Ir8izCLLIr4izSK/IsAizSLMIr8iziLNIsAiziLAIsEizyLOIsEizyLBIsIi0CLDIh8i0CLCIsMi0CLPIsIi0SLQIh8i0SIgItAi0iLRIh8i0iIgItEi0yJbF1oX0yJcF1sX0yJaF8Yi1CIfIiAi1CIgItIi1CLSIh8i1SLGIsgi1SLTIsYi1iLIIski1iLVIsgi1yLJIsoi1yLKIssi1yLWIski2CLXIssi2SLLIswi2SLMIs0i2SLYIssi2iLZIs0i2yLaIs0i2yLNIs4i3CLOIs8i3CLPItAi3CLbIs4i3SLQIiAi3SLcItAi3iIhIt0i3iLdIiAi3yIhIt4i3yLeIiAi4CJcF9Mi4SIgIiEi4SIhIt8i4SLfIiAi4iLTItUi4iLgItMi4yLiItUi4yLWItci4yLVItYi5CLjItci5CLXItgi5SLkItgi5SLYItki5iLlItki5yLmItki5yLaItsi5yLZItoi6CLnItsi6SLoItsi6SLbItwi6iLpItwi6iLdIiEi6iLcIt0i6yIiIuoi6yLqIiEi7CIiIusi7CLrIiEi7SJdF1wX7SJcF+Ai7iIhIiIi7iIiIuwi7iLsIiEi7yLtIuAi7yLgIuIi8CLvIuIi8CLiIuMi8SLwIuMi8SLjIuQi8iLkIuUi8iLxIuQi8yLyIuUi8yLlIuYi9CLmIuci9CLzIuYi9SL0Iuci9SLnIugi9iLoIuki9iL1Iugi9yLqIiIi9yLpIuoi9yL2Iuki+CIjIvci+CL3IiIi+SIjIvgi+SL4IiIi+iJeF10X+iJfF14X+iJdF+0i+yIiIiMi+yIjIvki+yL5IiIi/CLtIu8i/CLvIvAi/CL6Iu0i/SL8IvAi/iLwIvEi/iLxIvIi/iL9IvAi/yLyIvMi/yL+IvIiACP/IvMiASPzIvQiASMAI/MiAiP1IvYiAiP0IvUiAiMBI/QiAyMCI/YiBCP3IiMiBCP2IvciBCMDI/YiBSMkIgQjBSMEIyMiBiMkIgUjBiMFIyMiByNfF/oiCCMjIiQiCCMkIgYjCCMGIyMiCSP6IvwiCSMHI/oiCiP8Iv0iCiMJI/wiCyMKI/0iCyP9Iv4iDCMLI/4iDCP+Iv8iDSMMI/8iDSP/IgAjDSMAIwEjDiMNIwEjDyMOIwEjDyMBIwIjECMPIwIjECMCIwMjESMDIwQjESMEIyQiESMQIwMjESMlIhAjEiMRIyQiEiMlIhEjEyMlIhIjEyMSIyQiFCNgF18XFCNfFwcjFSMkIiUiFSMlIhMjFSMTIyQiFiMUIwcjFiMJIwojFiMHIwkjFyMWIwojGCMKIwsjGCMXIwojGSMLIwwjGSMMIw0jGSMYIwsjGiMZIw0jGiMNIw4jGyMaIw4jGyMOIw8jHCMbIw8jHSMQIyUiHSMPIxAjHSMcIw8jHiMdIyUiHiMmIh0jHyMmIh4jHyMeIyUiICMmIh8jICMfIyUiISNgFxQjISNhF2AXIiMlIiYiIiMmIiAjIiMgIyUiIyMhIxQjIyMUIxYjJCMWIxcjJCMXIxgjJCMjIxYjJSMkIxgjJiMlIxgjJiMYIxkjJyMmIxkjJyMZIxojKCMnIxojKCMaIxsjKSMoIxsjKSMbIxwjKiMpIxwjKiMcIx0jKiMdIyYiKyMnIiojKyMqIyYiLCMnIisjLCMrIyYiLSMnIiwjLSMsIyYiLiNiF2EXLiNhFyEjLyMmIiciLyMnIi0jLyMtIyYiMCMhIyMjMCMuIyEjMCMjIyQjMSMwIyQjMiMxIyQjMiMkIyUjMyMyIyUjMyMmIycjMyMlIyYjNCNjF2IXNCNiFy4jNSMzIycjNiMuIzAjNiM0Iy4jNyMnIygjNyM1IycjOCMxIzIjOCMwIzEjOCM2IzAjOSM4IzIjOiMoIykjOiM3IygjOyMyIzMjOyM5IzIjPCM1IzcjPCMzIzUjPCM7IzMjPSMpIyojPSMqIyciPSM6IykjPiM8IzcjPyM9IyciQCM3IzojQCM6Iz0jQCM+IzcjQSM/IyciQiNBIyciQyNAIz0jRCNjFzQjRSMnIigiRSNCIyciRiM9Iz8jRiNDIz0jRyM0IzYjRyNEIzQjSCM/I0EjSCNGIz8jSSM2IzgjSSM4IzkjSSNHIzYjSiNJIzkjSyNII0EjSyNBI0IjTCNKIzkjTCM5IzsjTCM7IzwjTSNEI0cjTSNkF2MXTSNjF0QjTiNFIygiTiNCI0UjTiNLI0IjTyNMIzwjTyM8Iz4jUCNHI0kjUCNNI0cjUSNPIz4jUiNQI0kjUyNJI0ojUyNKI0wjUyNSI0kjVCNRIz4jVCNAI0MjVCM+I0AjVSNTI0wjViNMI08jViNVI0wjVyNUI0MjWCNWI08jWCNPI1EjWSNXI0MjWSNDI0YjWiNGI0gjWiNZI0YjWyNYI1EjWyNRI1QjXCNII0sjXCNaI0gjXSNbI1QjXSNUI1cjXSNXI1kjXiNkF00jXyNOIygiXyMoIikiXyNLI04jXyNcI0sjYCNZI1ojYCNdI1kjYSNNI1AjYSNeI00jYiNQI1IjYiNhI1AjYyNgI1ojZCNiI1IjZCNSI1MjZSNaI1wjZSNjI1ojZiNTI1UjZiNkI1MjZyNlF2QXZyNkF14jaCNlI1wjaCNfIykiaCNcI18jaSNVI1YjaSNmI1UjaiNnI14jaiNeI2EjaiNhI2IjayNpI1YjayNYI1sjayNWI1gjbCNqI2IjbSNiI2QjbSNsI2IjbSNkI2YjbiNrI1sjbyNtI2YjcCNvI2YjcCNmI2kjcSNuI1sjcSNbI10jciNpI2sjciNwI2kjcyNxI10jcyNdI2AjdCNzI2AjdCNgI2MjdSNrI24jdSNyI2sjdiN0I2MjdiNjI2UjdyN1I24jdyNuI3EjeCNlF2cjeSNlI2gjeSN2I2UjeSMpIioieSNoIykieiN3I3EjeiNxI3MjeyNnI2ojeyN4I2cjfCNsI20jfCNqI2wjfCN7I2ojfSNzI3QjfSN6I3MjfiNtI28jfiN8I20jfyN0I3YjfyN9I3QjgCN+I28jgSN4I3sjgSNlF3gjgSNmF2UXgiN2I3kjgiN5IyoigiN/I3YjgyOAI28jgyNvI3AjhCOBI3sjhSNwI3IjhSODI3AjhiOEI3sjhiN7I3wjhyOGI3wjhyN8I34jiCNyI3UjiCOFI3IjiSN+I4AjiSOHI34jiiOAI4MjiiOJI4AjiyOII3UjiyN1I3cjjCOKI4MjjCODI4UjjSN3I3ojjSOLI3cjjSN6I30jjiONI30jjiN9I38jjyOMI4UjjyOFI4gjkCOOI38jkSOPI4gjkSOLI40jkSOII4sjkiNmF4EjkyMqIisikyOQI38jkyOCIyoikyN/I4IjlCOBI4QjlCOSI4EjlSORI40jliOUI4QjliOEI4YjlyONI44jlyOVI40jmCOWI4YjmCOGI4cjmSOOI5AjmSOXI44jmiOHI4kjmiOYI4cjmiOJI4ojmyNmF5IjmyOSI5QjmyNnF2YXnCOQI5MjnCOTIysinCOZI5AjnSOaI4ojniObI5QjnyOKI4wjnyOdI4ojnyOMI48joCOUI5YjoCOeI5QjoSOgI5YjoSOWI5gjoiOfI48joyOYI5ojoyOaI50joyOhI5gjpCOPI5EjpCOiI48jpSOjI50jpiOdI58jpiOfI6IjpiOlI50jpyORI5UjpyOkI5EjqCOVI5cjqCOnI5UjqSOmI6IjqiOXI5kjqiOoI5cjqyOkI6cjqyOiI6QjqyOpI6IjrCObI54jrCNnF5sjrSOqI5kjrSMrIiwirSOcIysirSOZI5wjriOsI54jryOrI6cjryOnI6gjsCOuI54jsCOeI6AjsSOoI6ojsSOvI6gjsiOgI6EjsiOwI6AjsiOhI6MjsyOxI6ojtCOyI6MjtSNnF6wjtSNoF2cXtSOsI64jtiO0I6MjtiOjI6UjtyOtIywityOzI6ojtyOqI60juCO1I64juCOuI7AjuSO2I6UjuSOlI6YjuiO4I7AjuyO6I7AjuyOwI7IjvCO5I6YjvCOmI6kjvSOyI7QjvSO7I7IjviOpI6sjviO8I6kjvyO0I7YjvyO9I7QjwCO/I7YjwCO2I7kjwCO5I7wjwSOrI68jwSO+I6sjwiPBI68jwiOvI7EjwyPAI7wjxCOxI7MjxCPCI7EjxSNoF7UjxiPDI7wjxiO8I74jxyMsIi0ixyOzI7cjxyO3IywixyPEI7MjyCO1I7gjyCO4I7ojyCPFI7UjySO+I8EjySPBI8IjySPGI74jyiPII7ojyyPJI8IjzCO6I7sjzCO7I70jzCPKI7ojzSPLI8IjzSPCI8QjziPMI70jziO9I78jzyNpF2gXzyNoF8Uj0CPOI78j0SPNI8Qj0SPHIy0i0SPEI8cj0iPPI8Uj0iPFI8gj0yPQI78j0yO/I8Aj1CPSI8gj1CPKI8wj1CPII8oj1SPTI8Aj1SPAI8Mj1iPUI8wj1yPWI8wj1yPMI84j2CPVI8Mj2CPDI8Yj2CPGI8kj2SPOI9Aj2SPXI84j2iPYI8kj2iPJI8sj2yPQI9Mj2yPZI9Aj3CPaI8sj3CPLI80j3SPTI9Uj3SPbI9Mj3iPcI80j3yPPI9Ij3yNpF88j4CPVI9gj4CPdI9Uj4SPNI9Ej4SPeI80j4SPRIy0i4SMtIi4i4iPfI9Ij4yPYI9oj4yPgI9gj5CPSI9Qj5CPiI9Ij5SPaI9wj5SPjI9oj5iPUI9Yj5iPkI9Qj5yPWI9cj5yPmI9Yj6CPcI94j6CPlI9wj6CPeI+Ej6SPXI9kj6SPnI9cj6iPfI+Ij6iNpF98j6iNqF2kX6yPhIy4i6yPoI+Ej7CPZI9sj7CPbI90j7CPpI9kj7SPqI+Ij7SPiI+Qj7iPtI+Qj7yPsI90j8CPkI+Yj8CPmI+cj8CPuI+Qj8SPwI+cj8SPnI+kj8iPdI+Aj8iPvI90j8yPxI+kj9CPyI+Aj9CPgI+Mj9SPzI+kj9SPsI+8j9SPpI+wj9iP0I+Mj9iPjI+Uj9yP1I+8j+CP2I+Uj+CPlI+gj+SNqF+oj+SPqI+0j+iP3I+8j+iPvI/Ij+yMuIi8i+yP4I+gj+yPrIy4i+yPoI+sj/CP5I+0j/SPyI/Qj/SP6I/Ij/iPtI+4j/iP8I+0j/yP0I/Yj/yP9I/Qj/yP2I/gjACT+I+4jACTuI/AjASTwI/EjASQAJPAjAiT/I/gjAyQBJPEjAyTxI/MjBCRqF/kjBCRrF2oXBST7Iy8iBST4I/sjBSQCJPgjBiTzI/UjBiQDJPMjByT5I/wjByQEJPkjCCQHJPwjCCT8I/4jCST1I/cjCSQGJPUjCiT+IwAkCiQAJAEkCiQIJP4jCyQKJAEkDCT3I/ojDCQJJPcjDSQBJAMkDSQLJAEkDiT9I/8jDiT6I/0jDiQMJPojDyQDJAYkDyQNJAMkECQOJP8jESQGJAkkESQPJAYkEiT/IwIkEiQQJP8jEyRrFwQkEyQEJAckFCQSJAIkFCQvIjAiFCQFJC8iFCQCJAUkFSQRJAkkFSQJJAwkFiQTJAckFyQVJAwkFyQMJA4kGCQWJAckGCQHJAgkGCQIJAokGSQYJAokGiQQJBIkGiQXJA4kGiQOJBAkGyQZJAokGyQKJAskHCQaJBIkHSQbJAskHSQLJA0kHiRrFxMkHiRsF2sXHyQSJBQkHyQUJDAiHyQcJBIkICQNJA8kICQdJA0kICQPJBEkISQWJBgkISQTJBYkISQeJBMkIiQhJBgkIyQgJBEkJCQiJBgkJCQYJBkkJSQZJBskJSQbJB0kJSQkJBkkJiQRJBUkJiQjJBEkJyQlJB0kKCQVJBckKCQmJBUkKSQnJB0kKSQdJCAkKiQXJBokKiQaJBwkKiQoJBckKyQpJCAkKyQgJCMkLCQcJB8kLCQqJBwkLSRsFx4kLSQeJCEkLiQwIjEiLiQfJDAiLiQsJB8kLyQjJCYkLyQrJCMkMCQtJCEkMSQmJCgkMSQvJCYkMiQhJCIkMiQiJCQkMiQwJCEkMyQyJCQkNCQoJCokNCQxJCgkNSQkJCUkNSQzJCQkNiQ0JCokNiQqJCwkNiQsJC4kNyQ1JCUkNyQlJCckOCRsFy0kOCRtF2wXOSQ2JC4kOSQuJDEiOiQ3JCckOiQnJCkkOyQ4JC0kOyQtJDAkPCQwJDIkPCQ7JDAkPSQ6JCkkPSQpJCskPSQrJC8kPiQyJDMkPiQ8JDIkPyQ+JDMkPyQzJDUkQCQvJDEkQCQ9JC8kQSQ/JDUkQSQ1JDckQiQxJDQkQiRAJDEkQyQ3JDokQyRBJDckRCQ0JDYkRCRCJDQkRSQ2JDkkRSREJDYkRiRDJDokRiQ6JD0kRyRtFzgkSCQ5JDEiSCQxIjIiSCRFJDkkSSQ9JEAkSSRGJD0kSiQ4JDskSiRHJDgkSiQ7JDwkSyRKJDwkTCRAJEIkTCRJJEAkTSQ8JD4kTSRLJDwkTiRCJEQkTiREJEUkTiRMJEIkTyQ+JD8kTyRNJD4kUCRFJEgkUCROJEUkUSQ/JEEkUSRPJD8kUiRtF0ckUiRuF20XUyRIJDIiUyRQJEgkVCRDJEYkVCRBJEMkVCRRJEEkVSRHJEokVSRSJEckVSRKJEskViRLJE0kViRVJEskVyRUJEYkWCRWJE0kWSRXJEYkWSRGJEkkWSRJJEwkWiRYJE0kWiRNJE8kWyRaJE8kWyRPJFEkXCRZJEwkXCRMJE4kXSRbJFEkXSRRJFQkXiRcJE4kXyReJE4kXyROJFAkYCRdJFQkYCRUJFckYSRuF1IkYiRTJDIiYiRQJFMkYiQyIjMiYiRfJFAkYyRXJFkkYyRgJFckZCRhJFIkZCRSJFUkZSRkJFUkZSRVJFYkZiRZJFwkZiRjJFkkZyRlJFYkZyRWJFgkaCRcJF4kaCReJF8kaCRmJFwkaSRaJFskaSRnJFgkaSRYJFokaiRoJF8kayRpJFskbCRuF2EkbCRvF24XbSRbJF0kbSRrJFskbiRiJDMibiRfJGIkbiRqJF8kbyRhJGQkbyRsJGEkcCRvJGQkcCRkJGUkcSRdJGAkcSRgJGMkcSRtJF0kciRwJGUkciRlJGckcyRjJGYkcyRxJGMkdCRnJGkkdCRyJGckdSRpJGskdSR0JGkkdiRzJGYkdyRrJG0kdyR1JGskeCRmJGgkeCR2JGYkeSRoJGokeSRqJG4keSR4JGgkeiR3JG0keiRtJHEkeyRvF2wkfCR5JG4kfCQzIjQifCRuJDMifSR7JGwkfSRsJG8kfiR6JHEkfiRxJHMkfyR9JG8kfyRvJHAkfyRwJHIkgCRzJHYkgCR+JHMkgSR/JHIkgiR2JHgkgiSAJHYkgyRyJHQkgySBJHIkhCR4JHkkhCSCJHgkhSR0JHUkhSR1JHckhSSDJHQkhiRvF3skhiRwF28XhySFJHckiCR5JHwkiCR8JDQiiCSEJHkkiSR7JH0kiSR9JH8kiSSGJHskiiR3JHokiiSHJHckiyR/JIEkiySJJH8kjCSLJIEkjSSKJHokjSR6JH4kjiSBJIMkjiSMJIEkjyR+JIAkjySAJIIkjySNJH4kkCSDJIUkkCSOJIMkkSSFJIckkSSQJIUkkiSCJIQkkiSPJIIkkySEJIgkkySSJIQklCSHJIoklCSRJIcklSRwF4YkliQ0IjUiliSIJDQiliSTJIgklySGJIkklySVJIYkmCSKJI0kmCSUJIokmCSNJI8kmSSJJIskmSSXJIkkmiSYJI8kmiSPJJIkmySZJIskmySLJIwknCSaJJIknSSMJI4knSSOJJAknSSbJIwkniSdJJAknyScJJIknySSJJMkoCSeJJAkoCSQJJEkoSRwF5UkoSRxF3AXoiSTJJYkoiSfJJMkoiSWJDUioySVJJckoyShJJUkpCSgJJEkpCSRJJQkpSSXJJkkpSSZJJskpSSjJJckpiSlJJskpySkJJQkpySUJJgkqCSbJJ0kqCSmJJskqSSnJJgkqSSYJJokqiSoJJ0kqiSdJJ4kqySgJKQkqySqJJ4kqySeJKAkrCSpJJokrCSaJJwkrSScJJ8krSSsJJwkriSrJKQkryRxF6EksCStJJ8ksCQ1IjYisCSfJKIksCSiJDUisSShJKMksSSvJKEksiSkJKcksiSuJKQksySjJKUksySxJKMktCSyJKcktCSnJKkktCSpJKwktSSlJKYktSSzJKUktiS0JKwktySmJKgktyS1JKYkuCS3JKgkuCSoJKokuSSsJK0kuSS2JKwkuiSqJKskuiS4JKokuyRxF68kuyRyF3EXuySvJLEkvCStJLAkvCS5JK0kvCSwJDYivSS7JLEkviS6JKskviSrJK4kviSuJLIkvyS9JLEkvySxJLMkvySzJLUkwCS/JLUkwSS+JLIkwSSyJLQkwiS1JLckwiTAJLUkwiS3JLgkwyTBJLQkxCTCJLgkxSTDJLQkxSS0JLYkxiS4JLokxiTEJLgkxyS2JLkkxyTFJLYkyCS+JMEkyCTGJLokyCS6JL4kySRyF7skyiS5JLwkyiQ2IjciyiTHJLkkyiS8JDYiyyS7JL0kyyTJJLskzCTIJMEkzSS/JMAkzSTLJL0kzSS9JL8kziTMJMEkziTBJMMkzyTNJMAk0CTPJMAk0CTAJMIk0STOJMMk0STDJMUk0STFJMck0iTEJMYk0iTQJMIk0iTCJMQk0yTRJMck1CTSJMYk1SRyF8kk1SRzF3IX1iTKJDci1iTHJMok1iTTJMck1yTVJMkk1yTLJM0k1yTJJMsk2CTGJMgk2CTUJMYk2STXJM0k2iTNJM8k2iTZJM0k2yTIJMwk2yTYJMgk3CTQJNIk3CTPJNAk3CTaJM8k3STOJNEk3STMJM4k3STbJMwk3iTSJNQk3iTcJNIk3yTdJNEk4CTeJNQk4STRJNMk4STTJNYk4STfJNEk4iRzF9Uk4iRJInMX4yTgJNQk4yTUJNgk5CThJNYk5CQ3Ijgi5CTWJDci5STiJNUk5SRJIuIk5STVJNck5SRKIkki5iTjJNgk5iTYJNsk5iTbJN0k5yTZJNok5yTlJNck5yRKIuUk5yTXJNkk5yRLIkoi6CRLIuck6CTnJNok6STmJN0k6iTaJNwk6iToJNok6iRLIugk6iRMIksi6yTdJN8k6yTpJN0k7CTqJNwk7CRMIuok7CRNIkwi7CTcJN4k7STfJOEk7STrJN8k7iTeJOAk7iRNIuwk7iTsJN4k7iROIk0i7yThJOQk7yTkJDgi7yTtJOEk8CTgJOMk8CTjJOYk8CROIu4k8CTuJOAk8CRPIk4i8STwJOYk8SRPIvAk8SRQIk8i8iTxJOYk8iTpJOsk8iTmJOkk8yTyJOsk9CTrJO0k9CTzJOsk9SQ4Ijki9STtJO8k9ST0JO0k9STvJDgi9iTxJPIk9iRQIvEk9iRRIlAi9yT2JPIk9yTyJPMk9yRRIvYk9yRSIlEi+CT0JPUk+CT3JPMk+CTzJPQk+CRSIvck+CRTIlIi+ST1JDki+ST4JPUk+SRTIvgk+SRUIlMi+SRVIlQi+SQ5IlUiDSX7JPokDSX6JPwkDiUNJfwkBSX8JP0kBSUOJfwkBiUFJf0kByX9JP4kByUGJf0kCCX+JP8kCCUHJf4kCSX/JAAlCSUIJf8kCiUAJQElCiUJJQAlCyUBJQIlCyUKJQElAyULJQIlDCULJQMlBCUMJQMlEiURJRAlFCX7JA0lFCUPJfskEiUQJQ8lEiUUJRMlEiUPJRQlFSUNJQ4lFSUOJQUlFSUFJRMlFSUTJRQlFSUUJQ0lSiD7JA8lSiAPJRAlSiAQJRElVyBKIBElFiVXIBElWCBXIBYlFyVYIBYlWSAXJRglWSBYIBclWiAYJRklWiBZIBglPSAZJWAhPSBaIBklHCUbJSAlHSUbJRwlHiUbJR0lGyUfJRolGyUeJR8lGyUaJTslPCU6JTklPCU7JTolPCUbJTslPSU4JTclPSU5JTglPSU8JTklPiUzJTIlPiU0JTMlPiU1JTQlPiU2JTUlPiU3JTYlPiU9JTclPyUtJSwlPyUuJS0lPyUvJS4lPyUwJS8lPyUxJTAlPyUyJTElPyU+JTIlQCUpJSglQCUqJSklQCUrJSolQCUsJSslQCU/JSwlQSUlJSQlQSUmJSUlQSUnJSYlQSUoJSclQSVAJSglQiUjJSIlQiUkJSMlQiVBJSQlQyUiJSElQyVCJSIlRCUhJcYhRCVDJSElyyFEJcYhSyU3IjYiSyU4IjciSyU5IjgiNSJLJTYiNCJLJTUiMyJKJUslMyJLJTQiMiJKJTMiMSJKJTIiMCJKJTEiLyJKJTAiWSVGJUclGCIXIkUlGCJFJUYlGCJGJVklLiJKJS8iGSJZJVglGSIYIlklLSJKJS4iGiIZIlglGiJWJVUlGiJXJVYlGiJYJVclLCJKJS0iLCJJJUolGyJTJVIlGyJUJVMlGyJVJVQlGyIaIlUlKyJJJSwiHCIbIlIlHCJRJVAlHCJSJVElKiJJJSsiHSIcIlAlHSJQJU8lKSJJJSoiHiJOJU0lHiJPJU4lHiIdIk8lKCJJJSkiHyIeIk0lHyJNJUwlJyJJJSgiICIfIkwlICJMJUglJiJJJSciISIgIkglJSJJJSYiIiIhIkglJCJJJSUiIyJIJUklIyJJJSQiIyIiIkglSiBeJV0lSiCLIF4lXCVKIF0lWyVKIFwl+yRaJfok+yRbJVol+yRKIFsl"];
 const castB=(()=>{
  const [count,encoded]=tripCastData,alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
  let b=0,bits=0,n=0;
  for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
  const view=new DataView(bytes.buffer),verts=[];
  for(let k=0;k<count;k++){
   const j=k*9,pos=[view.getInt16(j,true)/100,view.getInt16(j+2,true)/100,view.getInt16(j+4,true)/100],
    normal=unit([view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127]);
   verts.push([...pos,...normal,...cast]);
  }
  const B=[];for(let j=count*9;j<n;j+=2)B.push(...verts[view.getUint16(j,true)]);
  return B;
 })();
 add('trip-support-casting','tripcasting',grp,castB,'trip-rod-strip',[86,-25,0]);
 // 070006691: OEM stamped stop blade. True rounded U-slot, bolt-centred
 // shank, both broad prongs formed together across one transverse joggle.
 // Source: actual XLi EDGE DISTRIBUTOR video 05:53–06:11, OEM photos and manual 6-5,
 // official catalogue 2.5 x 1 x .25 in overall envelope; CAD proportions estimated.
 const stopBladeData=[8383,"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7/8+/N79JMmT7v8+/N79HMiS7/8c/O/9JMeU7v8c/O/9HceS7//4+RH/JMeU8f///If9LdKT8f/W/Jj9LdGT8f+u/Kr9LNCT8f+H/Lv9LM6U8f9i/M39K8yV8f8+/N79K8qV8f8c/PD9KsiW8/8A/Yf9NdOW8//W/Jn9NdKW8/+u/Kr9NdGW8/+H/Lz9Nc+X8/9i/M39Nc2Y8/8//N/9NcyZ8/8d/PH9Ncqa8//5+RL/Ncqa9f8A/Yj9Rdae9P8A/Yj9PNSZ9f/X/Jr9Rdae9P/X/Jn9PdSZ9f+v/Kz9RdWe9P+u/Kv9PdOa9f+I/L39RdOf9P+H/L39PdGb9f9j/M/9RdGg9P9i/M79Ps+c9f8//OD9RdCh9P8//OD9Ps6d9f8d/PL9Rc6h9P8d/PH9Ps2e9f/5+RP/RM6h9/8B/Yn9Tdij+P8iADb8U9qo9//X/Jv9TNij9/+v/K39TNej9/+I/L79TNWj9/9j/ND9S9Ok9/9A/OH9S9Gl9v8e/PP9StCl+P8B/Yr9U9qo+P/Y/Jz9U9qo+P+v/K39U9mo+P+J/L/9U9ip+P9j/NH9U9aq+P9A/OL9U9Sq+P8e/PT9U9Or+P/6+RX/U9Or+v8C/Yz9YOCz+f8B/Yv9Wd2t+v/Z/J79YN+0+f/Y/J39Wtyt+v+w/LD9YN60+f+w/K/9Wtyu+v+J/MH9YN21+f+J/MD9Wtqv+v9k/NP9YNy1+f9k/NL9Wtmw+v9B/OT9YNq2+f9B/OP9W9ix+v8f/Pb9YNm2+f8f/PX9W9ey+v/7+Rf/YNm2+/8C/Y79ZuK6+//Z/J/9ZuK6+/+x/LH9ZuG6+/+K/ML9ZeC6+/9l/NT9Zd67+/9B/OX9Zd27+/8f/Pf9ZNy7/P8D/Y/9a+XB/P/a/KD9a+XB/P+x/LL9a+TB/P+K/MT9a+PC/P9l/NX9a+LC/P9C/Of9a+HD/P8g/Pj9a+DD/P/8+Rn/a+DD/v8E/ZH9dOvP/f8D/ZD9b+jH/v/b/KP9dOvQ/f/a/KL9b+jI/v+y/LX9dOvQ/f+y/LP9cOfJ/v+M/Mb9dOrQ/f+L/MX9cOfJ/v9m/Nj9c+nQ/f9m/Nf9cObK/v9D/On9c+jR/f9D/Oj9cOXL/v8h/Pv9c+fR/f8h/Pr9cOTL/v/9+Rz/c+fR//8F/ZT9evLf/v8F/ZP9d+7X///c/Kb9evLf/v/b/KT9d+7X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Rf+s+TH/49CORP/4+RH/3M2RRP+s+TL/3tGPRf+S+T3/39CPQv+s+TL/0tKTQP/5+RL/y9CXQf+s+TP/ztOUQ/+S+T3/z9CVP/+s+TP/w9WZPv/5+RP/u9OfPv+t+TT/v9abQP+T+T//wNKcPP+t+TX/tdmiO//6+RX/rdipPP+t+TX/sdqkPf+T+UD/s9SmOv+u+Tf/qN2sOf/7+Rf/oN20Of+u+Tf/pN6vO/+U+UL/ptewOP+v+Tn/nOK3N//8+Rn/lePCN/+v+Tn/muO7Of+V+UT/m9u8Nv+w+Tv/k+fENf/9+Rz/jOrQNv+w+Tz/kOnIN/+W+Uf/kt/JNf+x+T7/i+3SNP/++R//hvHfNf+x+T7/ie/WNv+W+Un/i+TYNP+y+UD/hvLfNf+X+Uv/h+jkM/+z+UL/g/frM/8A+iL/gvjvM/+z+UP/gvnvNf+Y+U//g+70M/+z+UT/gvv0Nf+Z+VD/gvD6T/91+Ub/+9KKVf9a+VD/99SJXf8++Vr/89aJZP8q+WH/79eJYf8q+WH/39KOTv91+Uf/99KKU/9a+VH/7tKLWv8++Vr/5dKNQ/+R+T7/z9CVTf91+Uf/8tGLR/92+Uj/z86WUf9a+VH/5dCNTf9a+VL/z82WWP8/+Vv/2M+SVv8/+Vv/z82WXv8q+WL/z86WRv92+Uj/y86YTP9b+VP/x82bVP8/+Vz/w8ueW/8q+WP/wMugQP+S+T//wNGcRP92+Un/wM6eS/9b+VP/wMyfU/8/+V3/wMugXv8k+WX/v8qhaf8I+W3/uMmodf/s+HT/sceug//P+Hv/q8a1Wf8r+WX/s8mrW/8k+Wf/ssisW/8k+Wf/ssitZ/8I+W7/r8ewZ/8I+W//rMa1dP/s+HX/rMa0c//s+Hb/psW9g//P+Hv/qca4gf/Q+H3/ocTFiv+/+ID/n8PKQP+S+T//wNKdPf+S+UH/s9SmQ/92+Ur/vc+gQv93+Uv/s8+oSf9b+VT/ucykSP9b+VX/s8ypUf9A+V7/tsqoUf9A+V7/s8qrV/8s+Wf/p8i4Wf8l+Wn/p8e6Wf8l+Wn/pse6Zf8J+XD/pMW+Zf8J+XH/ocXDcv/t+Hf/osTDcf/t+Hj/ncPMgf/Q+H3/oMPHf//R+H//msLViP/A+IP/mMLaPf+S+UH/stSmO/+T+UP/ptewQf93+Uv/r9CrP/94+U3/ptGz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z/9g+JT/39GPzP9g+JT/0cuX3/9E+Jn/39WN3f9F+Jr/0c6V8P8p+J7/39qM7f8p+J//0dOT//8N+KP/396K/f8N+KP/0diRDgDx96b/3+OJDADx96f/0t2PHADV96n/3+eIGgDV96n/0uKNKAC496r/3+yHJgC596v/0+iMMgCc96z/4PGGMACc96z/1O2KOwB/963/4PWGOQCA963/1fKJQQBj963/4PmFPwBj967/1feJRQBG963/4P2FQwBG967/1vyIRgAn9K3/3wCFkP+9+Hv/wr2ol/+y+H//wr2oqP+X+If/wr+mu/98+I7/z8eauP98+I//wsGlzP9g+JT/z8qYyf9h+Jb/wsSj3f9F+Jr/z86W2v9F+Jv/wsig7f8p+J//z9KU6/8q+KD/wsye/f8N+KP/z9aT+v8O+KX/wtGcCwDx96f/z9uRCQDy96j/wtaZGQDV96n/z+GPFwDV96r/w9yXJQC596v/z+aOIwC596z/w+KVLwCc963/z+yMLQCd967/xOiTOACA963/0PGLNgCA967/xe6RPgBj967/0PeLPABk96//xvWQQgBG967/0fyKQABH96//x/uPQgAn9K7/zwCLjv+++Hz/trq1lf+z+ID/trq0p/+X+If/wr+npf+Y+In/truzuP98+I//wcGltv99+JD/tr2yyf9h+Jb/wcSkx/9h+Jf/tcCw2v9F+Jz/wMei2P9G+J3/tcOu6v8q+KH/wMug6P8q+KL/tcer+v8O+KX/wNCe+P8O+Kb/tcupCQDy96j/wNWbBwDy96n/tNCmFgDW96v/v9qZFADW96z/tNajIgC5963/wOCXIAC6967/td2gLQCd967/wOeVKwCd96//teOdNQCA96//wO2UMwCB97D/tuubOwBk96//wfSSOgBk97D/t/KZPwBH96//wvqRPQBH97D/uPqXQAAo9LD/vwCTlP+z+ID/trq1jP+/+H7/q7jCkv+0+IL/q7jCpf+Y+In/tbu0o/+Z+Iv/q7nCtv99+JD/tb2ztP99+JL/q7rAx/9h+Jf/tL+xxf9i+Jn/q7y/1/9G+J3/tMKw1f9H+J//qr+96P8q+KL/s8at5v8r+KT/qcK69/8O+Kb/ssqr9f8P+Kj/qce4BgDy96r/ss+pBADz96v/qMy0FADW96z/stWmEgDX967/qNKxIAC6967/sdujHgC797D/qNiuKgCe97D/seKhKACe97H/qN+rMwCB97D/suqeMQCC97L/qOenOQBk97H/s/GcNwBl97L/qfClPQBI97H/tPmbOwBI97L/q/miPQAo9LL/sQCdiv+/+ID/o7jRkP+0+IT/o7jRof+a+I3/o7jQs/9++JL/qrrBsv9++JT/ornQxP9i+Jn/qrzAwv9j+Jv/orvO1f9H+J//qb+/0/9I+KH/ob3N5f8r+KT/qMK95P8s+Kb/oMDK9f8P+Kj/p8a68/8Q+Kr/n8TIBADz96z/psu3AgD0963/n8jFEQDX967/pdG1EADY97D/ns7BHQC797D/pdeyHAC797L/ndW9KACe97H/pd+uJgCf97P/ndy6MACC97L/peerLwCC97T/neW2NwBl97P/pe+pNQBm97T/ne6yOgBJ97P/pvimOQBJ97T/n/ivOwAp9LT/pACpkP+1+IT/o7jRiP/A+IP/nLnfj/+1+Ib/nLnfof+a+I3/orjRn/+b+I//nLnfsf9++JT/ornRsP9/+Jf/nLnfwv9j+Jv/obvQwf9k+J3/m7re0/9I+KH/oL3O0v9J+KP/m7zd4/8s+Kb/n8DN4v8t+Kj/mr/b8/8Q+Kr/nsPK8v8R+Kz/mMLYAgD0967/ncjIAAD197D/l8bVDwDY97D/nM3FDgDZ97L/lszSHAC897L/m9TBGgC897T/lNLOJgCf97T/mty+JQCg97X/k9rKLgCD97T/meS6LQCD97b/k+PGNQBm97X/mu23MwBn97f/k+zCOABJ97X/m/e0NwBK97f/lPe+OQAq9Lb/mAC3j/+1+Ib/nLngh//B+IX/l7vujf+3+In/l7vun/+b+I//nLngnv+c+JH/l7rusP9/+Jf/nLngr/+A+Jn/l7ruwf9k+J7/m7rfv/9l+KD/l7vu0f9J+KP/mrze0P9K+Kb/lrzt4v8t+Kj/mb/d4f8u+Kv/lb/r8f8R+K3/mMLb8P8S+K//lMLpAAD197D/lsbZ///297L/ksbmDgDZ97P/lMvWDQDa97X/kMvjGgC997X/k9LSGQC997f/j9HgJACg97b/kdnPIwCh97j/jdjcLQCE97f/keLLLACF97n/jOHXMwBn97f/kOzHMgBo97n/i+vTNwBK97f/kfbDNgBL97n/jPbONwAs9Ln/jgDIhv/C+Ij/k778jP+4+Iv/lL79nv+c+JH/l7rvnf+d+JT/lL39rv+A+Jn/l7rvrv+C+Jz/lLz9v/9l+KD/l7vvvv9m+KL/lL390P9K+Kb/lr3uz/9L+Kj/lL784P8u+Kv/lb/t4P8v+K3/k8D78P8S+K//k8Ls7/8T+LH/kcL5///297P/kcbq/v/397X/j8b3DADa97X/j8vnDADb97f/jcv1GQC+97f/jdHkGAC/97n/i9HxIwCh97n/jNjhIgCi97v/idjuKwCF97n/iuHdKwCG97v/h+DpMgBo97r/ievYMQBp97z/hurlNQBM97r/ifbUNQBM97z/hvbgNgAt9Lz/hwDZjP+4+Iz/lL79hv/D+Iv/ksIKjP+5+I7/ksELnf+d+JT/lL3+nP+e+Jf/k8ALrf+C+Jz/lL3+rf+D+J7/k8AMvv9m+KP/lL3+vv9n+KX/k8AMz/9L+Kn/k77+z/9M+Kv/k8AL4P8v+K7/ksD93/8w+LD/ksIK7/8T+LL/kcP87/8U+LT/kMQJ/v/397X/j8b6/f/497j/j8cIDADb97j/jcv4CwDc97r/jMwFGAC/97r/i9H2FwDA97z/itEDIgCj97v/iNjyIgCj973/iNj/KwCG97z/huDvKgCH977/heD8MQBp973/herrMABq97//g+r3NQBN973/hPXmNABO97//gvXyNQAu9L7/gwDsnP+e+Jf/k8AMrf+D+J//k8ANvv9n+KX/k8ANz/9M+Kv/k8EN3/8w+LD/ksIN7/8V+LX/kMUM/f/597j/j8gLCwDc97v/jcwJFwDA973/itEHIgCk977/iNgEKgCH97//heABMABr97//g+r9NABO98D/gvX4SQDK884A85E9SQC586sA8owxTAC586sAAIsyTADK884AAJE9RgDL884A5pM8RgC686sA5Y4wQgDM884A2JY6QgC786sA15EvQADN884Ayps4QAC886sAyZctPQDO880AvKI0PQC+86sAup4qOwDQ880ArqsvOwDA86sAraglOQDS880AobYpOQDC86sAn7QgNwDU88wAlcUhNwDE86sAk8MaNgDX88wAitYXNgDH86sAitYSNQDZ88wAg+oMNQDJ86sAg+oJSQDf8/AA85hHTADf8/AAAJdIRgDg8/AA5plGQgDh8/AA2ZxEQADi8+8AzKFBPQDj8+8Avqc9OwDl8+4AsK84OQDm8+0AorkwNwDo8+0AlccnNgDq8+wAi9gcNQDt8+sAhOsOSQD48xEB859RTAD48xEBAJ5RRgD48xAB56BQQgD58xAB2qNNQAD68w8BzKdKPQD78w8Bv6xGOwD98w4BsbQ/OQD+8w0Bo743NwAA9AwBlsotNgAC9AoBi9ogNQAD9AkBhOwQSQAU9C8B86ZZTAAU9C8BAKZaRgAU9C8B56hYQgAV9C4B2qpWQAAV9C0Bza5SPQAW9C0Bv7NNOwAX9CsBsbpGOQAZ9CoBo8M9NwAa9CkBls4xNgAc9CcBi90jNQAd9CUBhO4SSQAy9EsB869hTAAy9EsBAK9hRgAy9EsB57BfQgAz9EoB2rJdQAAz9EkBzLZZPQA09EgBvrpTOwA19EYBsMBMOQA29EUBo8lCNwA39EMBltM1NgA49EEBi+AmNQA59D8BhPAUSQBT9GQB87hoTABS9GQBALhpRgBT9GMB5rpmQgBT9GIB2btkQABT9GEBy75fPQBU9GABvcNZOwBU9F4BsMhROQBV9FwBotBGNwBW9FoBldk5NgBW9FgBi+QoNQBX9FYBhPIVSQB09HgB88NvTAB09HkBAMNvRgB09HgB5cRtQgB09HcB2MZpQAB19HYByshlPQB19HQBvMxeOwB19HIBrtFVOQB19HABoNhJNwB29G4BlOA7NgB29GwBiukpNQB29GkBg/QVSQCW9IkB8s90TACW9IkBAM91RgCW9IkB5NByQgCW9IgB1tFuQACW9IYByNRpPQCW9IUButdiOwCW9IMBrNtYOQCW9IABn+BLNwCW9H4Bk+c8NgCW9HsBie4qNQCW9HkBg/cWSQC59JUB8d15TAC59JUBAN16RgC59JUB4953QgC49JQB1N9yQAC49JIBxeFsPQC49JEBt+NkOwC49I4BqeZZOQC39IwBnepMNwC39IoBke88NgC29IcBifQqNQC29IQBg/oVSQDa9J0B8O19TADa9J0BAO1+RgDa9JwB4e56QgDa9JsB0u51QADZ9JoBw+9uPQDZ9JgBtPFlOwDY9JYBp/NZOQDX9JMBmvVLNwDW9JEBkPc7NgDW9I4BiPopNQDV9IsBg/0VSQAJ9K//7uuETAAI9K//AOqDRgAJ9LD/3euIQgAJ9LH/zOyOQAAK9LL/vO6WPQAL9LT/rvChOwAM9Lb/ofKtOQAO9Lj/lvS8NwAP9Lv/jffLNgAR9L7/hvrcNQAS9MH/gv3uSQDt87b/7dOLTADt87b/ANOJRgDu87f/29WPQgDu87j/ydeVQADv87n/udqdPQDx87v/q96oOwDy873/nuO0OQD088D/lOjCNwD188L/jO7QNgD388X/hvTgNQD588j/gvrwSQDV88P/7LuXTADV88L/ALqWRgDW88P/2r6bQgDX88T/yMKhQADY88X/uMepPQDZ88f/qc2yOwDb88n/ndS+OQDd88v/k9zKNwDf887/i+XXNgDh89D/he7kNQDj89P/gvfySQDB89P/7KapTADB89P/AKSoRgDC89T/2amsQgDD89X/x66xQADE89b/t7W4PQDG89f/qb7AOwDH89n/nMfJOQDJ89v/k9LTNwDM893/i93eNgDO8+D/hejpNQDQ8+L/gvT1SQCx8+j/7ZW/TACx8+j/AJO+RgCy8+n/2pjBQgCz8+n/yJ7FQAC08+r/uKbKPQC28+z/qrDQOwC48+3/nbzXOQC68+//k8jeNwC88/H/i9XmNgC/8/P/huPvNQDC8/b/gvL3SQCm8wEA7YnXTACm8wEAAIjWRgCn8wEA243YQgCo8wIAypPaQACp8wMAupzdPQCr8wQArKbhOwCt8wUAn7PlOQCv8wcAlMDqNwCy8wkAjM/vNgC08woAht/1NQC38wwAgu/6SQCf8xwA74TuTACf8xwAAILtRgCg8x0A3YfuQgCh8x0AzY3vQACi8x4AvZXwPQCk8x8Ar6DyOwCm8yAAoqz0OQCp8yIAlrr2NwCr8yMAjcr4NgCu8yUAh9v7NQCx8yYAgu39SQCd8zsA8IICTACd8zsAAIECRgCe8zsA4IUCQgCf8zwA0IsCQACg8zwAwJICPQCi8z0AspwCOwCk8z4ApKgCOQCn8z8AmbYBNwCp80AAj8cBNgCs80EAh9kBNQCv80IAg+wASQCg81wA8YQUTACg81wAAIMURgCh81wA4YYUQgCi81wA0osTQACj81wAw5ISPQCl810AtZsQOwCn814Ap6YPOQCq814Am7QMNwCs818AkMQKNgCv82AAiNcHNQCy82EAg+sDSQCo834A8ockTACo834AAIYkTAC186AAAIsySQC186AA8owxRgCp834A44kjRgC186AA5Y4wQgCq834A1Y4iQgC286AA15EvQACr834AxpQgQAC386AAyZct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AAAAHAAdABsAHAAbABoAHgAfAB0AHgAdABwAIAAhAB8AIAAfAB4AIgAjACEAIgAhACAAJAAlACMAJAAjACIAJgAnACUAJgAlACQAKAAAAAQAKAAaAAAAKQAqACcAKQAnACYAKwAcABoAKwAaACgALAAtACoALAAqACkALgAeABwALgAcACsALwAtACwALwAwAC0ALwAxADAALwAyADEAMwAgAB4AMwAeAC4ANAAiACAANAAgADMANQAiADQANQAkACIANgAmACQANgAkADUANwAEAAYANwAoAAQAOAAmADYAOAApACYAOQAoADcAOQArACgAOgApADgAOgAsACkAOwArADkAOwAuACsAPAA9ADIAPAAsADoAPAAvACwAPAAyAC8APgAuADsAPgAzAC4APwAzAD4APwA0ADMAQAA1ADQAQAA0AD8AQQA1AEAAQQA2ADUAQgAGAAgAQgA3AAYAQwA4ADYAQwA2AEEARAA3AEIARAA5ADcARQA4AEMARQA6ADgARgA7ADkARgA5AEQARwA9ADwARwBIAD0ARwA8ADoARwA6AEUASQA+ADsASQA7AEYASgA/AD4ASgA+AEkASwBAAD8ASwA/AEoATABBAEAATABAAEsATQAIAAsATQBCAAgATgBDAEEATgBBAEwATwBEAEIATwBCAE0AUABFAEMAUABDAE4AUQBGAEQAUQBEAE8AUgBIAEcAUgBTAEgAUgBHAEUAUgBFAFAAVABGAFEAVABJAEYAVQBJAFQAVQBKAEkAVgBKAFUAVgBLAEoAVwBLAFYAVwBMAEsAWAALAAwAWABNAAsAWQBOAEwAWQBMAFcAWgBPAE0AWgBNAFgAWwBQAE4AWwBOAFkAXABPAFoAXABRAE8AXQBSAFAAXQBQAFsAXQBeAFMAXQBTAFIAXwBVAFQAXwBRAFwAXwBUAFEAYABVAF8AYQBWAFUAYQBVAGAAYgBXAFYAYgBWAGEAYwAMAA4AYwBYAAwAZABXAGIAZABZAFcAZQBYAGMAZQBaAFgAZgBbAFkAZgBZAGQAZwBcAFoAZwBaAGUAaABdAFsAaABpAF4AaABqAGkAaABeAF0AaABbAGYAawBfAFwAawBcAGcAbABfAGsAbABgAF8AbQBhAGAAbQBiAGEAbQBgAGwAbgBiAG0AbwAOABAAbwBjAA4AbwBlAGMAcABkAGIAcABiAG4AcQBlAG8AcQBnAGUAcgBmAGQAcgBkAHAAcwBnAHEAdABmAHIAdABqAGgAdABoAGYAdQBrAGcAdQBnAHMAdgBsAGsAdgBrAHUAdwBtAGwAdwBsAHYAeABtAHcAeABuAG0AeQAQABIAeQBvABAAegBuAHgAegBwAG4AewBvAHkAewBxAG8AfABwAHoAfAByAHAAfQBxAHsAfQBzAHEAfgB0AHIAfgByAHwAfgB/AGoAfgBqAHQAgABzAH0AgAB1AHMAgAB2AHUAgQB3AHYAgQB2AIAAggB3AIEAgwB4AHcAgwB3AIIAhAB5ABIAhAB7AHkAhAASABQAhAAUABYAhAAWAIUAhgB6AHgAhgB4AIMAhwCEAIUAhwCFAIgAhwB9AHsAhwB7AIQAiQB8AHoAiQB6AIYAigCAAH0AigCHAIgAigCIAIsAigB9AIcAjAB8AIkAjAB/AH4AjACNAH8AjAB+AHwAjgCLAI8AjgCPAJAAjgCAAIoAjgCKAIsAkQCAAI4AkQCBAIAAkQCOAJAAkgCDAIIAkgCQAJMAkgCCAIEAkgCRAJAAkgCBAJEAlACTAJUAlACVAJYAlACGAIMAlACSAJMAlACDAJIAlwCGAJQAlwCUAJYAmACXAJYAmACWAJkAmACJAIYAmACGAJcAmgCYAJkAmgCZAJsAmgCbAJwAmgCdAI0AmgCcAJ0AmgCMAIkAmgCNAIwAmgCJAJgAngACAJ8AngADAAIAoACfAKEAoACeAJ8AogChAKMAogCgAKEApACjAKUApACiAKMApgClAKcApgCkAKUAqACnAKkAqACmAKcAqgCpAKsAqgCoAKkArAAFAAMArAADAJ4ArQCrAK4ArQCqAKsArwCeAKAArwCsAJ4AsACuALEAsACtAK4AsgCgAKIAsgCvAKAAswCwALEAswCxALQAswC0ALUAswC1ALYAtwCiAKQAtwCyAKIAuACkAKYAuAC3AKQAuQC4AKYAuQCmAKgAugCoAKoAugC5AKgAuwAHAAUAuwAFAKwAvAC6AKoAvACqAK0AvQC7AKwAvQCsAK8AvgC8AK0AvgCtALAAvwC9AK8AvwCvALIAwAC2AMEAwAC+ALAAwACwALMAwACzALYAwgC/ALIAwgCyALcAwwDCALcAwwC3ALgAxAC4ALkAxADDALgAxQDEALkAxQC5ALoAxgAJAAcAxgAHALsAxwC6ALwAxwDFALoAyADGALsAyAC7AL0AyQDHALwAyQC8AL4AygC9AL8AygDIAL0AywDAAMEAywDBAMwAywC+AMAAywDJAL4AzQC/AMIAzQDKAL8AzgDCAMMAzgDNAMIAzwDDAMQAzwDOAMMA0ADEAMUA0ADPAMQA0QAKAAkA0QAJAMYA0gDFAMcA0gDQAMUA0wDGAMgA0wDRAMYA1ADHAMkA1ADSAMcA1QDIAMoA1QDTAMgA1gDLAMwA1gDMANcA1gDJAMsA1gDUAMkA2ADVAMoA2ADKAM0A2QDYAM0A2QDNAM4A2gDZAM4A2gDOAM8A2wDaAM8A2wDPANAA3AANAAoA3AAKANEA3QDQANIA3QDbANAA3gDRANMA3gDcANEA3wDSANQA3wDdANIA4ADeANMA4ADTANUA4QDUANYA4QDfANQA4QDXAOIA4QDWANcA4wDYANkA4wDgANUA4wDVANgA5ADjANkA5QDZANoA5QDkANkA5gDaANsA5gDlANoA5wAPAA0A5wANANwA6ADmANsA6ADbAN0A6QDnANwA6QDcAN4A6gDdAN8A6gDoAN0A6wDeAOAA6wDpAN4A7ADfAOEA7ADiAO0A7ADtAO4A7ADhAOIA7ADqAN8A7wDgAOMA7wDrAOAA8ADvAOMA8ADjAOQA8QDkAOUA8QDlAOYA8QDwAOQA8gDxAOYA8wARAA8A8wAPAOcA8wDnAOkA9ADmAOgA9ADyAOYA9QDzAOkA9QDpAOsA9gDoAOoA9gD0AOgA9wD1AOsA+AD2AOoA+ADsAO4A+ADqAOwA+QDrAO8A+QD3AOsA+gDvAPAA+gD5AO8A+wDwAPEA+wD6APAA/AD7APEA/ADxAPIA/QATABEA/QARAPMA/gD8APIA/gDyAPQA/wD9APMA/wDzAPUAAAH+APQAAAH0APYAAQH/APUAAQH1APcAAgH2APgAAgEAAfYAAgHuAAMBAgH4AO4ABAEBAfcABAH3APkABAH5APoABQH6APsABQEEAfoABgEFAfsABwH7APwABwEGAfsACAETAP0ACAH9AP8ACAEVABMACAEXABUACAEJARcACgH8AP4ACgEHAfwACwEJAQgBCwEMAQkBCwH/AAEBCwEIAf8ADQH+AAABDQEKAf4ADgEBAQQBDgEMAQsBDgEPAQwBDgELAQEBEAENAQABEAECAQMBEAEDAREBEAEAAQIBEgETAQ8BEgEUARMBEgEOAQQBEgEPAQ4BFQESAQQBFQEEAQUBFQEUARIBFgEGAQcBFgEXARQBFgEFAQYBFgEUARUBFgEVAQUBGAEZARcBGAEaARkBGAEHAQoBGAEXARYBGAEWAQcBGwEYAQoBGwEaARgBHAEaARsBHAEdARoBHAEKAQ0BHAEbAQoBHgEdARwBHgEfAR0BHgEgAR8BHgERASEBHgEhASABHgENARABHgEQAREBHgEcAQ0BIgEWABcAIgEjARYAJAEjASIBJAElASMBJgElASQBJgEnASUBKAEnASYBKAEpAScBKgEpASgBKgErASkBLAErASoBLAEtASsBLgEtASwBLgEvAS0BMAEvAS4BIwExARYAJQExASMBJQEyATEBJwEyASUBJwEzATIBKQEzAScBKQE0ATMBKwE0ASkBKwE1ATQBLQE1ASsBLQE2ATUBLwE2AS0BLwE3ATYBOAEvATABOAE3AS8BOQE6ATsBOQE7ATwBPQE8AT4BPQE5ATwBPwE+AUABPwE9AT4BQQFAAUIBQQE/AUABQwFCAUQBQwFBAUIBRQFEAUYBRQFDAUQBRwFGAUgBRwFIAUkBRwFFAUYBSgFHAUkBSwFJAUwBSwFKAUkBTQFMAU4BTQFLAUwBGABOARkAGABNAU4BAQBPARgAGwBPAQEAHQBQAU8BHQBPARsAHwBRAVABHwBQAR0AIQBSAVEBIQBRAR8AIwBTAVIBIwBSASEAVAFVAVMBVAFTASMAJwBWAVUBJwBVAVQBKgBXAVYBKgBWAScALQBYAVcBLQBZAVgBLQBXASoAMABaAVkBMABZAS0AMQBaATAAAgAZAFsBnwACAFsBoQBbAVwBoQCfAFsBowBcAV0BowChAFwBpQBdAV4BpQCjAF0BpwBeAV8BpwClAF4BYAFfAWEBYAGnAF8BqwBhAWIBqwBgAWEBrgBiAWMBrgCrAGIBsQBjAWQBsQBkAWUBsQCuAGMBtABlAWYBtACxAGUBtQC0AGYBUwBeAGkASABTAGkASABpAGoAjQBIAGoAjQA9AEgAjQBqAH8AMQCdAJwAMQA9AI0AMQAyAD0AMQCNAJ0AZwExAGgBaQFoATEAagExAGcBawExAJwAawFpATEAbAExAGoBbQFrAZwAbgExAGwBbwFtAZwAcAExAG4BcQFvAZwAcgExAHABcwFxAZwAdAFzAZwAdQF0AZwAWgF2AXcBWgF4AXYBWgF5AXgBWgF6AXkBWgF7AXoBWgF8AXsBWgFyAXwBWgExAHIBfQF+AX8BgAF9AX8BgAGBAX0BggGAAX8BgwGEAYIBhQGGAYcBhQGIAYYBhQGJAYgBhQGKAYkBhQGLAYoBhQF3AYsBhQGCAX8BhQGDAYIBhQGMAYMBhQF/AY0BhQGNAVoBhQFaAXcBjgF1AZwAjgGPAXUBkAGPAY4BkAGRAY8BkgGRAZABkgGTAZEBlAGTAZIBlAGVAZMBlgGVAZQBlgGXAZUBmAGXAZYBmAGZAZcBmgGZAZgBmgGbAZkBnAGbAZoBjwGdAXUBjwGeAZ0BkQGeAY8BkQGfAZ4BkwGfAZEBkwGgAZ8BlQGgAZMBlQGhAaABlwGhAZUBlwGiAaEBmQGiAZcBmQGjAaIBmwGjAZkBmwGkAaMBnAGkAZsBngGlAZ0BngGmAaUBnwGmAZ4BnwGnAaYBoAGnAZ8BoAGoAacBoQGoAaABoQGpAagBogGpAaEBogGqAakBowGqAaIBowGrAaoBpAGrAaMBpAGsAasBnAGsAaQBpgGtAaUBpgGuAa0BpwGuAaYBpwGvAa4BqAGvAacBqAGwAa8BqQGwAagBqQGxAbABqgGxAakBqgGyAbEBqwGyAaoBqwGzAbIBrAGzAasBrAG0AbMBnAG0AawBrgG1Aa0BrgG2AbUBrwG2Aa4BrwG3AbYBsAG3Aa8BsAG4AbcBsQG4AbABsQG5AbgBsgG5AbEBsgG6AbkBswG6AbIBswG7AboBtAG7AbMBtAG8AbsBnAG8AbQBtgG9AbUBtgG+Ab0BtwG+AbYBtwG/Ab4BuAG/AbcBuAHAAb8BuQHAAbgBuQHBAcABugHBAbkBugHCAcEBuwHCAboBuwHDAcIBvAHDAbsBvAHEAcMBnAHEAbwBvgHFAb0BvgHGAcUBvwHGAb4BvwHHAcYBwAHHAb8BwAHIAccBwQHIAcABwQHJAcgBwgHJAcEBwgHKAckBwwHKAcIBwwHLAcoBxAHLAcMBxAHMAcsBnAHMAcQBzQHOAc8B0AHOAc0B0AHRAc4B0gHRAdAB0gHTAdEB1AHSAdUB1AHTAdIB1AHWAdMB1wHWAdQB1wHYAdYB2QHYAdcB2QHaAdgB2wHaAdkB2wHcAdoB3QHcAdsB3QHeAdwB3wHeAd0B3wHgAd4B4QHgAd8B4QHiAeAB4wHiAeEB5AHUAdUB5QHUAeQB5QHXAdQB5gHXAeUB5gHZAdcB5wHZAeYB5wHbAdkB6AHbAecB6AHdAdsB6QHdAegB6QHfAd0B6gHfAekB6gHhAd8B4wHrAewB4wHqAesB4wHhAeoB7AHrAe0B7gHvAdUB8AHvAe4B8AHxAe8B8gHxAfAB8gHzAfEB9AHzAfIB9AH1AfMB9gH0AfcB9gH1AfQB9gH4AfUB+QH4AfYB+QH6AfgB+wH6AfkB+wH8AfoB/QH8AfsB/QH+AfwB/wH+Af0B/wEAAv4BAQIAAv8B7wHkAdUB8QHkAe8B8QHlAeQB8wHlAfEB8wHmAeUB9QHmAfMB9QHnAeYB+AHnAfUB+AHoAecB+gHoAfgB+gHpAegB/AHpAfoB/AHqAekB/gHqAfwB/gHrAeoBAALrAf4BAALtAesBAAICAu0BAQICAgACAwIEApwBzwEEAgMCzwEFAgQCBgIFAs8BBgIHAgUCCAIHAgYCCAIJAgcCCgIJAggCCgILAgkCDAILAgoCDAINAgsCDgINAgwCDgIPAg0CEAIPAg4CEAIRAg8CEgIRAhACEgITAhECFAITAhICFAIVAhMCFgIVAhQCFgIXAhUCGAIXAhYCzgEGAs8B0QEGAs4B0QEIAgYC0wEIAtEB0wEKAggC1gEKAtMB1gEMAgoC2AEMAtYB2AEOAgwC2gEOAtgB2gEQAg4C3AEQAtoB3AESAhAC3gESAtwB3gEUAhIC4AEUAt4B4AEWAhQCGALiARkCGALgAeIBGAIWAuABGQLiAeMBGgL2AfcBGwL2ARoCGwL5AfYBHAL5ARsCHAL7AfkBHQL7ARwCHQL9AfsBHgL9AR0CHgL/Af0BHwL/AR4CHwIBAv8BHwIgAgECIQIgAh8CIQIiAiACIwIiAiECBAIkApwBBQIkAgQCBQIlAiQCBwIlAgUCBwImAiUCCQImAgcCCQInAiYCCwInAgkCCwIoAicCDQIoAgsCDQIpAigCDwIpAg0CDwIqAikCEQIqAg8CEQIrAioCEwIrAhECEwIsAisCFQIsAhMCFQItAiwCLgIXAi8CLgIVAhcCLgItAhUCLwIXAhgCMAIaAvcBMQIaAjACMQIbAhoCMgIbAjECMgIcAhsCMwIcAjICMwIdAhwCNAIdAjMCNAIeAh0CNQIeAjQCNQIfAh4CNgIfAjUCNgIhAh8CNwIhAjYCNwIjAiECNwI4AiMCOQI4AjcCJAI6ApwBJQI6AiQCJQI7AjoCJgI7AiUCJgI8AjsCJwI8AiYCJwI9AjwCKAI9AicCKAI+Aj0CKQI+AigCKQI/Aj4CKgI/AikCKgJAAj8CKwJAAioCKwJBAkACLAJBAisCLAJCAkECQwItAkQCQwIsAi0CQwJCAiwCRAItAi4CRQIwAvcBRgIwAkUCRgIxAjACRwIxAkYCRwIyAjECSAIyAkcCSAIzAjICSQIzAkgCSQI0AjMCSgI0AkkCSgI1AjQCSwI1AkoCSwI2AjUCTAI2AksCTAI3AjYCTQI3AkwCTQI5AjcCTQJOAjkCTwJOAk0CTwJQAk4CUQJQAk8CUgJTAsUBUgJUAlMCVQJUAlICVQJWAlQCVwJWAlUCVwJYAlYCWQJYAlcCWQJaAlgCWwJaAlkCWwJcAloCXQJcAlsCXQJeAlwCXwJeAl0CXwJgAl4CYQJgAl8CYQJiAmACYwJiAmECYwJkAmICZQJkAmMCZQJmAmQCZwJmAmUCZwJoAmYCaQJoAmcCaQJqAmgCawJqAmkCawJsAmoCbQJsAmsCbQJuAmwCbwJuAm0CbwJwAm4CcQJwAm8CxgFSAsUBxwFSAsYBxwFVAlICyAFVAscByAFXAlUCyQFXAsgByQFZAlcCygFZAskBygFbAlkCywFbAsoBywFdAlsCzAFdAssBzAFfAl0CcwLMAZwBcwJfAswBcwJhAl8CdAJhAnMCdAJjAmECdQJjAnQCdQJlAmMCdgJlAnUCdgJnAmUCdwJnAnYCdwJpAmcCeAJpAncCeAJrAmkCeQJrAngCeQJtAmsCegJtAnkCegJvAm0CewJvAnoCewJxAm8CcgJxAnsCOgJzApwBOwJzAjoCOwJ0AnMCPAJ0AjsCPAJ1AnQCPQJ1AjwCPQJ2AnUCPgJ2Aj0CPgJ3AnYCPwJ3Aj4CPwJ4AncCQAJ4Aj8CQAJ5AngCQQJ5AkACQQJ6AnkCQgJ6AkECQgJ7AnoCcgJCAkMCcgJ7AkICfAJFAvcBfQJFAnwCfQJGAkUCfgJGAn0CfgJHAkYCfwJHAn4CfwJIAkcCgAJIAn8CgAJJAkgCgQJJAoACgQJKAkkCggJKAoECggJLAkoCgwJLAoICgwJMAksChAJMAoMChAJNAkwChQJNAoQChQJPAk0ChgJPAoUChgJRAk8ChgKHAlECiAKHAoYCiAKJAocCigKJAogCiwKMAlMCiwKNAowCjgKNAosCjgKPAo0CkAKPAo4CkAKRAo8CkgKRApACkgKTApEClAKTApIClAKVApMClgKVApQClgKXApUCmAKXApYCmAKZApcCmgKZApgCmgKbApkCnAKbApoCnAKdApsCngKdApwCngKfAp0CoAKfAp4CoAKhAp8CogKhAqACogKjAqECpAKjAqICpAKlAqMCpgKlAqQCpgKnAqUCqAKnAqYCqAKpAqcCqgKpAqgCqgKrAqkCrAKrAqoCVAKLAlMCVgKLAlQCVgKOAosCWAKOAlYCWAKQAo4CWgKQAlgCWgKSApACXAKSAloCXAKUApICXgKUAlwCXgKWApQCYAKWAl4CYAKYApYCYgKYAmACYgKaApgCZAKaAmICZAKcApoCZgKcAmQCZgKeApwCaAKeAmYCaAKgAp4CagKgAmgCagKiAqACbAKiAmoCbAKkAqICbgKkAmwCbgKmAqQCcAKmAm4CcAKoAqYCcQKoAnACcQKqAqgCrAJxAnICrAKqAnECrQKuAowCrQKvAq4CsAKvAq0CsAKxAq8CsgKxArACsgKzArECtAKzArICtAK1ArMCtgK1ArQCtgK3ArUCuAK3ArYCuAK5ArcCugK5ArgCugK7ArkCvAK7AroCrwK9Aq4CrwK+Ar0CsQK+Aq8CsQK/Ar4CswK/ArECswLAAr8CtQLAArMCtQLBAsACtwLBArUCtwLCAsECuQLCArcCuQLDAsICuwLDArkCuwLEAsMCvALEArsCjQKtAowCjwKtAo0CjwKwAq0CkQKwAo8CkQKyArACkwKyApECkwK0ArIClQK0ApMClQK2ArQClwK2ApUClwK4ArYCmQK4ApcCmQK6ArgCvAKbAsUCvAKZApsCvAK6ApkCxQKdAsYCxQKbAp0CxgKfAscCxgKdAp8CxwKhAsgCxwKfAqECyAKjAskCyAKhAqMCyQKlAsoCyQKjAqUCygKnAssCygKlAqcCywKpAswCywKnAqkCzAKrAs0CzAKpAqsCzQKrAqwCvgLOAr0CvgLPAs4CvwLPAr4CvwLQAs8CwALQAr8CwALRAtACwQLRAsACwQLSAtECwgLSAsECwgLTAtICwwLTAsICwwLUAtMCxALUAsMCxALVAtQCvALVAsQCzwLWAs4CzwLXAtYC0ALXAs8C0ALYAtcC0QLYAtAC0QLZAtgC0gLZAtEC0gLaAtkC0wLaAtIC0wLbAtoC1ALbAtMC1ALcAtsC1QLcAtQC1QLdAtwCvALdAtUC1wLeAtYC1wLfAt4C2ALfAtcC2ALgAt8C2QLgAtgC2QLhAuAC2gLhAtkC2gLiAuEC2wLiAtoC2wLjAuIC3ALjAtsC3ALkAuMC3QLkAtwC3QLlAuQCvALlAt0C3wKHAd4C3wLmAocB4ALmAt8C4ALnAuYC4QLnAuAC4QLoAucC4gLoAuEC4gLpAugC4wLpAuIC4wLqAukC5ALqAuMC5ALrAuoC5QLrAuQC5QLsAusCvALsAuUCvALFAu0C7QLGAu4C7QLFAsYC7gLHAu8C7gLGAscC7wLIAvAC7wLHAsgC8ALJAvEC8ALIAskC8QLKAvIC8QLJAsoC8gLLAvMC8gLKAssC8wLMAvQC8wLLAswC9ALNAvUC9ALMAs0C9QKsAvYC9QLNAqwCvALtAvcC9wLuAvgC9wLtAu4C+ALvAvkC+ALuAu8C+QLwAvoC+QLvAvAC+gLxAvsC+gLwAvEC+wLyAvwC+wLxAvIC/ALzAv0C/ALyAvMC/QL0Av4C/QLzAvQC/gL1Av8C/gL0AvUC/wIAAwED/wL2AgAD/wL1AvYCAQMAAwIDvAL3AgMDAwP4AgQDAwP3AvgCBAP5AgUDBAP4AvkCBQP6AgYDBQP5AvoCBgP7AgcDBgP6AvsCBwP8AggDBwP7AvwCCAP9AgkDCAP8Av0CCQP+AgoDCQP9Av4CCgP/AgsDCgP+Av8CCwMBAwwDCwP/AgEDDAMNAw4DDAMCAw0DDAMBAwIDDgMNAw8D5gKFAYcB5gIQA4UB5wIQA+YC5wIRAxAD6AIRA+cC6AISAxED6QISA+gC6QITAxID6gITA+kC6gIUAxMD6wIUA+oC6wIVAxQD7AIVA+sC7AIWAxUDvAIWA+wCFwN8AvcBGAN8AhcDGAN9AnwCGQN9AhgDGQN+An0CGgN+AhkDGgN/An4CGwN/AhoDGwOAAn8CHAOAAhsDHAOBAoACHQOBAhwDHQOCAoECHgOCAh0DHgODAoICHwODAh4DHwOEAoMCIAOEAh8DIAOFAoQCIQOFAiADIQOGAoUCIgOGAiEDIgOIAoYCIwOIAiIDIwOKAogCIwMkA4oCJQMkAyMDJQMmAyQDJwMmAyUDAwMoA7wCBAMoAwMDBAMpAygDKQMFAyoDKQMEAwUDKgMGAysDKgMFAwYDKwMHAywDKwMGAwcDLAMIAy0DLAMHAwgDLQMJAy4DLQMIAwkDLgMKAy8DLgMJAwoDLwMLAzADLwMKAwsDMAMMAzEDMAMLAwwDMQMOAzIDMQMMAw4DMgMOAw8DKQMqAzMDMwMrAzQDMwMqAysDNAMsAzUDNAMrAywDNQMtAzYDNQMsAy0DNgMuAzcDNgMtAy4DNwMvAzgDNwMuAy8DOAMwAzkDOAMvAzADOQMxAzoDOQMwAzEDOgMyAzsDOgMxAzIDOwM8Az0DOwMPAzwDOwMyAw8DPQM8Az4DPwMnA0ADPwNAA0EDQgMnAz8DMwNDAykDNANDAzMDNANEA0MDNQNEAzQDNQNFA0QDRgM2A0cDRgM1AzYDRgNFAzUDRwM3A0gDRwM2AzcDSAM4A0kDSAM3AzgDSQM5A0oDSQM4AzkDSgM6A0sDSgM5AzoDSwM7A0wDSwM6AzsDTAM9A00DTAM7Az0DTQM9Az4DRgNHA04DTgNIA08DTgNHA0gDTwNJA1ADTwNIA0kDUANKA1EDUANJA0oDUQNLA1IDUQNKA0sDUgNMA1MDUgNLA0wDUwNNA1QDUwNMA00DVANVA1YDVAM+A1UDVANNAz4DVgNVA1cDRgNOA1gDWANPA1kDWANOA08DWQNQA1oDWQNPA1ADWgNRA1sDWgNQA1EDWwNSA1wDWwNRA1IDXANTA10DXANSA1MDXQNUA14DXQNTA1QDXgNWA18DXgNUA1YDXwNgA2EDXwNXA2ADXwNWA1cDYQNgA2IDYwNCA2QDYwNkA2UDZgMnA0IDZgNCA2MDWANnA0YDWQNnA1gDWQNoA2cDWgNoA1kDWgNpA2gDWwNpA1oDWwNqA2kDawNcA2wDawNbA1wDawNqA1sDbANdA20DbANcA10DbQNeA24DbQNdA14DbgNfA28DbgNeA18DbwNhA3ADbwNfA2EDcANhA2IDawNsA3EDcQNtA3IDcQNsA20DcgNuA3MDcgNtA24DcwNvA3QDcwNuA28DdANwA3UDdANvA3ADdQN2A3cDdQNiA3YDdQNwA2IDdwN4A3kDdwN2A3gDeQN4A3oDawNxA3sDewNyA3wDewNxA3IDfANzA30DfANyA3MDfQN0A34DfQNzA3QDfgN1A38DfgN0A3UDfwN3A4ADfwN1A3cDgAN5A4EDgAN3A3kDgQOCA4MDgQN6A4IDgQN5A3oDgwOCA4QDawN7A4UDhQN8A4YDhQN7A3wDhgN9A4cDhgN8A30DhwN+A4gDhwN9A34DiAN/A4kDiAN+A38DiQOAA4oDiQN/A4ADigOBA4sDigOAA4EDiwODA4wDiwOBA4MDjAONA44DjAOEA40DjAODA4QDjgOPA5ADjgONA48DkAOPA5EDawOFA5IDkgOGA5MDkgOFA4YDkwOHA5QDkwOGA4cDlAOIA5UDlAOHA4gDlQOJA5YDlQOIA4kDlgOKA5cDlgOJA4oDlwOLA5gDlwOKA4sDmAOMA5kDmAOLA4wDmQOOA5oDmQOMA44DmgOQA5sDmgOOA5ADmwOcA50DmwORA5wDmwOQA5EDnQOeA58DnQOcA54DnwOeA6ADoQMnA2YDogMnA6EDowMnA6IDpAMnA6MDJAOlA4oCJgOlAyQDJgOmA6UDpAMmAycDpAOmAyYDpwOkA6MDqAOkA6cDqQOnA6oDqQOqA6sDqQOoA6cDrAOtA64DrAOuA6gDrAOoA6kDrwOsA7ADrwOxA60DrwOtA6wDsgOzA7QDsgO0A7UDsgO1A7YDtwOzA7IDuAOzA7cDuQOzA7gDugOzA7kDuwO6A7wDuwOzA7oDvQOzA7sDvgOzA70DkgO/A2sDkwO/A5IDkwPAA78DlAPAA5MDlAPBA8ADlQPBA5QDlQPCA8EDlgPCA5UDlgPDA8IDlwPDA5YDlwPEA8MDmAPEA5cDmAPFA8QDmQPFA5gDmQPGA8UDmgPGA5kDmgPHA8YDmwPHA5oDmwPIA8cDnQPIA5sDnQPJA8gDnwPJA50DnwPKA8kDywOfA6ADywPKA58DywPMA8oDzQPMA8sDzQPOA8wDvgPOA80DzwPLA6AD0APLA88D0APNA8sDvgPQA7MDvgPNA9AD0QO+A70D0gO+A9ED0wPRA9QD1QPTA9YD1wPTA9UD1wPSA9ED1wPRA9MD1wPVA9gD1wPZA9oD1wPaA9sD1wPbA9ID3AOFABYA3APdA4UA3gPdA9wD3gPfA90D4APfA94D4APhA98D4gPhA+AD4gPjA+ED5APjA+ID5APlA+MD5gPlA+QD5gPnA+UD6APnA+YD6APpA+cD6gPpA+gDMQHcAxYAMgHcAzEBMgHeA9wDMwHeAzIBMwHgA94DNAHgAzMBNAHiA+ADNQHiAzQBNQHkA+IDNgHkAzUBNgHmA+QDNwHmAzYBNwHoA+YD6gM3ATgB6gPoAzcB6wOIAIUA6wPsA4gA7QPsA+sD7QPuA+wD7wPuA+0D7wPwA+4D8QPwA+8D8QPyA/AD8wPyA/ED8wP0A/ID9QP0A/MD9QP2A/QD9wP2A/UD9wP4A/YD+QP4A/cD7AOLAIgA7AP6A4sA7gP6A+wD7gP7A/oD8AP7A+4D8AP8A/sD8gP8A/AD8gP9A/wD9AP9A/ID9AP+A/0D9gP+A/QD9gP/A/4D+AP/A/YD+AMABP8D+QMABPgD3QPrA4UA3wPrA90D3wPtA+sD4QPtA98D4QPvA+0D4wPvA+ED4wPxA+8D5QPxA+MD5QPzA/ED5wPzA+UD5wP1A/MD6QP1A+cD6QP3A/UD+QPpA+oD+QP3A+kD+gMBBIsA+wMBBPoD+wMCBAEE/AMCBPsD/AMDBAIE/QMDBPwD/QMEBAME/gMEBP0D/gMFBAQE/wMFBP4D/wMGBAUEAAQGBP8DAAQHBAYECAQABPkDCAQHBAAECQSPAIsACQQKBI8ACwQKBAkECwQMBAoEDQQMBAsEDQQOBAwEDwQOBA0EDwQQBA4EEQQQBA8EEQQSBBAEEwQSBBEEEwQUBBIEFQQUBBMEFQQWBBQEFwQWBBUECgQYBI8ACgQZBBgEDAQZBAoEDAQaBBkEDgQaBAwEDgQbBBoEEAQbBA4EEAQcBBsEEgQcBBAEEgQdBBwEFAQdBBIEFAQeBB0EFgQeBBQEFgQfBB4EFwQfBBYEAQQJBIsAAgQJBAEEAgQLBAkEAwQLBAIEAwQNBAsEBAQNBAMEBAQPBA0EBQQPBAQEBQQRBA8EBgQRBAUEBgQTBBEEBwQTBAYEBwQVBBMEFwQHBAgEFwQVBAcEGQQgBBgEGgQgBBkEGgQhBCAEGwQhBBoEGwQiBCEEHAQiBBsEHAQjBCIEHQQjBBwEHQQkBCMEHgQkBB0EHgQlBCQEHwQlBB4EHwQmBCUEJwQfBBcEJwQmBB8EKASTABgEKAQpBJMAKgQpBCgEKgQrBCkELAQrBCoELAQtBCsELgQtBCwELgQvBC0EMAQvBC4EMAQxBC8EMgQxBDAEMgQzBDEENAQzBDIENAQ1BDMENgQ1BDQEKQSVAJMAKQQ3BJUAKwQ3BCkEKwQ4BDcELQQ4BCsELQQ5BDgELwQ5BC0ELwQ6BDkEMQQ6BC8EMQQ7BDoEMwQ7BDEEMwQ8BDsENQQ8BDMENQQ9BDwENgQ9BDUEIAQoBBgEIQQoBCAEIQQqBCgEIgQqBCEEIgQsBCoEIwQsBCIEIwQuBCwEJAQuBCMEJAQwBC4EJQQwBCQEJQQyBDAEJgQyBCUEJgQ0BDIENgQmBCcENgQ0BCYENwQ+BJUAOAQ+BDcEOAQ/BD4EOQQ/BDgEOQRABD8EOgRABDkEOgRBBEAEOwRBBDoEOwRCBEEEPARCBDsEPARDBEIEPQRDBDwEPQREBEMERQQ9BDYERQREBD0ERgSWAJUARgRHBJYASARHBEYESARJBEcESgRJBEgESgRLBEkETARLBEoETARNBEsETgRNBEwETgRPBE0EUARPBE4EUARRBE8EUgRRBFAEUgRTBFEEVARTBFIEPgRGBJUAPwRGBD4EPwRIBEYEQARIBD8EQARKBEgEQQRKBEAEQQRMBEoEQgRMBEEEQgROBEwEQwROBEIEQwRQBE4ERARQBEMERARSBFAEVAREBEUEVARSBEQEVQSZAJYAVQRWBJkAVwRWBFUEVwRYBFYEWQRYBFcEWQRaBFgEWwRaBFkEWwRcBFoEXQRcBFsEXQReBFwEXwReBF0EXwRgBF4EYQRgBF8EYQRiBGAEYwRiBGEERwRVBJYASQRVBEcESQRXBFUESwRXBEkESwRZBFcETQRZBEsETQRbBFkETwRbBE0ETwRdBFsEUQRdBE8EUQRfBF0EUwRfBFEEUwRhBF8EYwRTBFQEYwRhBFMEZASbAJkAZARlBJsAZgRlBGQEZgRnBGUEaARnBGYEaARpBGcEagRpBGgEagRrBGkEbARrBGoEbARtBGsEbgRtBGwEbgRvBG0EcARvBG4EcARxBG8EcgRxBHAEVgRkBJkAWARkBFYEWARmBGQEWgRmBFgEWgRoBGYEXARoBFoEXARqBGgEXgRqBFwEXgRsBGoEYARsBF4EYARuBGwEYgRuBGAEYgRwBG4EcgRiBGMEcgRwBGIEcwScAJsAcwSOAZwAdASOAXMEdASQAY4BdQSQAXQEdQSSAZABdgSSAXUEdgSUAZIBdwSUAXYEdwSWAZQBeASWAXcEeASYAZYBeQSYAXgEeQSaAZgBnAGaAXkEZQRzBJsAZwRzBGUEZwR0BHMEaQR0BGcEaQR1BHQEawR1BGkEawR2BHUEbQR2BGsEbQR3BHYEbwR3BG0EbwR4BHcEcQR4BG8EcQR5BHgEnAFxBHIEnAF5BHEE1wDtAOIAzADtANcAzADuAO0AEQHuAMwAEQHMAMEAEQEDAe4AtQAgASEBtQARAcEAtQDBALYAtQAhAREBegR7BLUAfAS1AHsEfQR6BLUAfgQgAbUAfgS1AHwEfwR9BLUAgAQgAX4EgQR/BLUAggQgAYAEgwSBBLUAhAQgAYIEhQSDBLUAhgQgAYQEhwQgAYYEiAQgAYcEZgGJBIoEZgGKBIsEZgGLBIwEZgGMBI0EZgGNBI4EZgGOBI8EZgGPBIUEZgGFBLUAkASRBJIEkwSRBJAEkwSQBJQElQSRBJMElgSVBJcEmASZBJoEmASaBJsEmASbBJwEmAScBJ0EmASdBJ4EmASeBIkEmASRBJUEmASVBJYEmASWBJ8EmASgBJEEmARmAaAEmASJBGYBoQQgAYgEoQSiBCABowSiBKEEowSkBKIEpQSkBKMEpQSmBKQEpwSmBKUEpwSoBKYEqQSoBKcEqQSqBKgEqwSqBKkEqwSsBKoErQSsBKsErQSuBKwErwSuBK0EsASIBLEEsAShBIgEsgShBLAEsgSjBKEEswSjBLIEswSlBKMEtASlBLMEtASnBKUEtQSnBLQEtQSpBKcEtgSpBLUEtgSrBKkEtwSrBLYEtwStBKsErwStBLcEuASxBLkEuASwBLEEugSwBLgEugSyBLAEuwSyBLoEuwSzBLIEvASzBLsEvAS0BLMEvQS0BLwEvQS1BLQEvgS1BL0EvgS2BLUEvwS2BL4EvwS3BLYErwS3BL8EwAS5BMEEwAS4BLkEwgS4BMAEwgS6BLgEwwS6BMIEwwS7BLoExAS7BMMExAS8BLsExQS8BMQExQS9BLwExgS9BMUExgS+BL0ExwS+BMYExwS/BL4ErwS/BMcEyATBBMkEyATABMEEygTABMgEygTCBMAEywTCBMoEywTDBMIEzATDBMsEzATEBMMEzQTEBMwEzQTFBMQEzgTFBM0EzgTGBMUEzwTGBM4EzwTHBMYErwTHBM8E0ATJBNEE0ATIBMkE0gTIBNAE0gTKBMgE0wTKBNIE0wTLBMoE1ATLBNME1ATMBMsE1QTMBNQE1QTNBMwE1gTNBNUE1gTOBM0E1wTOBNYE1wTPBM4ErwTPBNcE2ATRBNkE2ATQBNEE2gTQBNgE2gTSBNAE2wTSBNoE2wTTBNIE3ATTBNsE3ATUBNME3QTUBNwE3QTVBNQE3gTVBN0E3gTWBNUE3wTWBN4E3wTXBNYErwTXBN8E4AThBOIE4wThBOAE4wTkBOEE5QTkBOME5QTmBOQE5wTmBOUE5wToBOYE5wTpBOgE6gTpBOcE6gTrBOkE7ATrBOoE7ATtBOsE7gTtBOwE7gTvBO0E8ATvBO4E8ATxBO8E8gTxBPAE8gTzBPEE9ATzBPIE9AT1BPME9gT1BPQE6QT3BOgE6wT3BOkE6wT4BPcE7QT4BOsE7QT5BPgE7wT5BO0E7wT6BPkE8QT6BO8E8QT7BPoE8wT7BPEE8wT8BPsE9QT8BPME9QT9BPwE9gT9BPUE9gT+BP0E9gT/BP4E/gT/BAAFAQUCBegEAwUCBQEFAwUEBQIFBQUEBQMFBQUGBQQFBwUGBQUFBwUIBQYFCQUIBQcFCQUKBQgFCQULBQoFDAULBQkFDAUNBQsFDgUNBQwFDgUPBQ0FEAUPBQ4FEAURBQ8FEgURBRAFEgUTBREFFAUTBRIF9wQBBegE+AQBBfcE+AQDBQEF+QQDBfgE+QQFBQMF+gQFBfkE+gQHBQUF+wQHBfoE+wQJBQcF/AQJBfsE/AQMBQkF/QQMBfwE/QQOBQwF/gQOBf0E/gQQBQ4FFQX+BAAFFQUQBf4EFQUSBRAFFAUSBRUFFgUXBa8EGAUXBRYFGAXiBBcFGQXiBBgFGQUaBeIEGwUaBRkFGwUcBRoFHQUcBRsFHQUeBRwFHwUeBR0FHwUgBR4FIQUgBR8FIQUiBSAFIwUiBSEFIwUkBSIFJQUkBSMFJQUmBSQFJwUmBSUFJwUoBSYFKQUoBScFKQUqBSgFKwUqBSkFGgXgBOIEHAXgBBoFHAXjBOAEHgXjBBwFHgXlBOMEIAXlBB4FIAXnBOUEIgXnBCAFIgXqBOcEJAXqBCIFJAXsBOoEJgXsBCQFJgXuBOwEKAXuBCYFKAXwBO4EKgXwBCgFKgXyBPAEKwXyBCoFKwX0BPIEKwUsBfQE9AQsBfYECwUtBQoFDQUtBQsFDQUuBS0FDwUuBQ0FDwUvBS4FEQUvBQ8FEQUwBS8FEwUwBREFEwUxBTAFMgUTBRQFMgUxBRMFMgUzBTEFNAUzBTIFNAU1BTMFNgU1BTQFNwUWBa8EOAUWBTcFOAUYBRYFOQUYBTgFOQUZBRgFOgUZBTkFOgUbBRkFOwUbBToFOwUdBRsFPAUdBTsFPAUfBR0FPQUfBTwFPQUhBR8FPgUhBT0FPgUjBSEFPwUjBT4FPwUlBSMFQAUlBT8FQAUnBSUFQQUnBUAFQQUpBScFQQVCBSkFKQVCBSsFLQVDBQoFLgVDBS0FLgVEBUMFLwVEBS4FLwVFBUQFMAVFBS8FMAVGBUUFMQVGBTAFMQVHBUYFMwVHBTEFMwVIBUcFNQVIBTMFNQVJBUgFSgU1BTYFSgVJBTUFSgVLBUkFTAVLBUoFTQU3Ba8ETgU3BU0FTgU4BTcFTwU4BU4FTwU5BTgFUAU5BU8FUAU6BTkFUQU6BVAFUQU7BToFUgU7BVEFUgU8BTsFUwU8BVIFUwU9BTwFVAU9BVMFVAU+BT0FVQU+BVQFVQU/BT4FVgU/BVUFVgVABT8FVgVXBUAFQAVXBUEFQwVYBQoFRAVYBUMFRAVZBVgFRQVZBUQFRQVaBVkFRgVaBUUFRgVbBVoFRwVbBUYFRwVcBVsFSAVcBUcFSAVdBVwFSQVdBUgFSQVeBV0FSwVeBUkFSwVfBV4FYAVLBUwFYAVfBUsFYAVhBV8FYgVhBWAFYgVjBWEFZAVjBWIFZQXZBGYFZQVnBdkEaAVnBWUFaAVpBWcFagVpBWgFagVrBWkFbAVrBWoFbAVtBWsFbgVtBWwFbgVvBW0FcAVvBW4FcAVxBW8FcgVxBXAFcgVzBXEFdAVzBXIFdAV1BXMFdgV1BXQFdgV3BXUFeAV3BXYFeAV5BXcFegV5BXgFegV7BXkFfAV7BXoFfAV9BXsFfgV9BXwFfgV/BX0FgAV/BX4FgAWBBX8FggWBBYAFggWDBYEFhAWDBYIFZwXYBNkEaQXYBGcFaQXaBNgEawXaBGkFawXbBNoEbQXbBGsFbQXcBNsEbwXcBG0FbwXdBNwEcQXdBG8FcQXeBN0EcwXeBHEFcwXfBN4EdQXfBHMFdQWvBN8EdQWGBa8EdwWGBXUFdwWHBYYFeQWHBXcFeQWIBYcFewWIBXkFewWJBYgFfQWJBXsFfQWKBYkFfwWKBX0FfwWLBYoFgQWLBX8FgQWMBYsFgwWMBYEFgwWNBYwFhAWNBYMFhAWOBY0FhQWOBYQFhgVNBa8EhwVNBYYFhwVOBU0FiAVOBYcFiAVPBU4FiQVPBYgFiQVQBU8FigVQBYkFigVRBVAFiwVRBYoFiwVSBVEFjAVSBYsFjAVTBVIFjQVTBYwFjQVUBVMFjgVUBY0FjgVVBVQFhQVVBY4FhQVWBVUFWAWPBQoFWQWPBVgFWQWQBY8FWgWQBVkFWgWRBZAFWwWRBVoFWwWSBZEFXAWSBVsFXAWTBZIFXQWTBVwFXQWUBZMFXgWUBV0FXgWVBZQFXwWVBV4FXwWWBZUFYQWWBV8FYQWXBZYFYwWXBWEFYwWYBZcFmQVjBWQFmQWYBWMFmQWaBZgFmwWaBZkFmwWcBZoFnQWcBZsFngVmBZ8FngWgBWYFoQWgBZ4FoQWiBaAFowWiBaEFowWkBaIFpQWkBaMFpQWmBaQFpwWmBaUFpwWoBaYFqQWoBacFqQWqBagFqwWqBakFqwWsBaoFrQWsBasFrQWuBawFrwWuBa0FrwWwBa4FsQWwBa8FsQWyBbAFswWyBbEFswW0BbIFtQW0BbMFtQW2BbQFtwW2BbUFtwW4BbYFuQW4BbcFuQW6BbgFuwW6BbkFuwW8BboFvQW8BbsFvQW+BbwFvwW+Bb0FoAVlBWYFogVlBaAFogVoBWUFpAVoBaIFpAVqBWgFpgVqBaQFpgVsBWoFqAVsBaYFqAVuBWwFqgVuBagFqgVwBW4FrAVwBaoFrAVyBXAFrgVyBawFrgV0BXIFsAV0Ba4FsAV2BXQFsgV2BbAFsgV4BXYFtAV4BbIFtAV6BXgFtgV6BbQFtgV8BXoFuAV8BbYFuAV+BXwFugV+BbgFugWABX4FvAWABboFvAWCBYAFvgWCBbwFvgWEBYIFvwWEBb4FvwWFBYQFwAWfBcEFwAXCBZ8FwwXCBcAFwwXEBcIFxQXEBcMFxQXGBcQFxwXGBcUFxwXIBcYFyQXIBccFyQXKBcgFywXKBckFywXMBcoFzQXMBcsFzQXOBcwFzwXOBc0F0AXBBdEF0AXABcEF0gXABdAF0gXDBcAF0wXDBdIF0wXFBcMF1AXFBdMF1AXHBcUF1QXHBdQF1QXJBccF1gXJBdUF1gXLBckF1wXLBdYF1wXNBcsFzwXNBdcFwgWeBZ8FxAWeBcIFxAWhBZ4FxgWhBcQFxgWjBaEFyAWjBcYFyAWlBaMFygWlBcgFygWnBaUFzAWnBcoFzAWpBacFzgWpBcwFzgWrBakFzwWrBc4FzwWtBasFzwXYBa0FrQXZBa8FrQXYBdkFrwXaBbEFrwXZBdoFsQXbBbMFsQXaBdsFswXcBbUFswXbBdwFtQXdBbcFtQXcBd0FtwXeBbkFtwXdBd4FuQXfBbsFuQXeBd8FuwXgBb0FuwXfBeAFvQXgBb8F4QXRBeIF4QXQBdEF4wXQBeEF4wXSBdAF5AXSBeMF5AXTBdIF5QXTBeQF5QXUBdMF5gXUBeUF5gXVBdQF5wXVBeYF5wXWBdUF6AXWBecF6AXXBdYFzwXXBegF6QXiBeoF6QXhBeIF6wXhBekF6wXjBeEF7AXjBesF7AXkBeMF7QXkBewF7QXlBeQF7gXlBe0F7gXmBeUF7wXmBe4F7wXnBeYF8AXnBe8F8AXoBecFzwXoBfAF8QXqBfIF8QXpBeoF8wXpBfEF8wXrBekF9AXrBfMF9AXsBesF9QXsBfQF9QXtBewF9gXtBfUF9gXuBe0F9wXuBfYF9wXvBe4F+AXvBfcF+AXwBe8FzwXwBfgF+QXyBZkE+QXxBfIF+gXxBfkF+gXzBfEF+wXzBfoF+wX0BfMF/AX0BfsF/AX1BfQF/QX1BfwF/QX2BfUF/gX2Bf0F/gX3BfYF/wX3Bf4F/wX4BfcFzwX4Bf8FzwUABtgF2AUBBtkF2AUABgEG2QUCBtoF2QUBBgIG2gUDBtsF2gUCBgMG2wUEBtwF2wUDBgQG3AUFBt0F3AUEBgUG3QUGBt4F3QUFBgYG3gUHBt8F3gUGBgcG3wUIBuAF3wUHBggG4AUJBr8F4AUIBgkGzwUKBgAGAAYLBgEGAAYKBgsGAQYMBgIGAQYLBgwGAgYNBgMGAgYMBg0GAwYOBgQGAwYNBg4GBAYPBgUGBAYOBg8GBQYQBgYGBQYPBhAGBgYRBgcGBgYQBhEGBwYSBggGBwYRBhIGCAYTBgkGCAYUBhMGCAYSBhQGEwYUBhUGzwUWBgoGCgYXBgsGCgYWBhcGCwYYBgwGCwYXBhgGDAYZBg0GDAYYBhkGDQYaBg4GDQYZBhoGDgYbBg8GDgYaBhsGDwYcBhAGDwYbBhwGEAYdBhEGEAYcBh0GEQYeBhIGEQYdBh4GEgYfBhQGEgYeBh8GFAYgBhUGFAYhBiAGFAYfBiEGIAYhBiIGIwaZBJgEIwb5BZkEJAb5BSMGJAb6BfkFJQb6BSQGJQb7BfoFJgb7BSUGJgb8BfsFJwb8BSYGJwb9BfwFKAb9BScGKAb+Bf0FKQb+BSgGKQb/Bf4FzwX/BSkGjwUqBgoFkAUqBo8FkAUrBioGkQUrBpAFkQUsBisGkgUsBpEFkgUtBiwGkwUtBpIFkwUuBi0GlAUuBpMFlAUvBi4GlQUvBpQFlQUwBi8GlgUwBpUFlgUxBjAGlwUxBpYFlwUyBjEGmAUyBpcFmAUzBjIGmgUzBpgFmgU0BjMGnAU0BpoFnAU1BjQGNgacBZ0FNgY1BpwFNgY3BjUGOAY3BjYGOAY5BjcGOgY5BjgGOwYWBs8FPAYWBjsGPAYXBhYGPAYYBhcGPAY9BhgGGAY+BhkGGAY9Bj4GGQY/BhoGGQY+Bj8GGgZABhsGGgY/BkAGGwZBBhwGGwZABkEGHAZCBh0GHAZBBkIGHQZDBh4GHQZCBkMGHgZEBh8GHgZDBkQGHwZFBiEGHwZEBkUGIQZFBiIGPAZGBj0GPQZHBj4GPQZGBkcGPgZIBj8GPgZHBkgGPwZJBkAGPwZIBkkGQAZKBkEGQAZJBkoGQQZLBkIGQQZKBksGQgZMBkMGQgZLBkwGQwZNBkQGQwZMBk0GRAZOBkUGRAZNBk4GRQZPBiIGRQZQBk8GRQZOBlAGTwZQBlEGUgZTBjoGUgZUBlMGVQZSBjoGVgZGBjwGVwZGBlYGVwZHBkYGWAZHBlcGWAZIBkcGWQZIBlgGWQZJBkgGWQZaBkkGSQZbBkoGSQZaBlsGSgZcBksGSgZbBlwGSwZdBkwGSwZcBl0GTAZeBk0GTAZdBl4GTQZfBk4GTQZeBl8GTgZgBlAGTgZfBmAGUAZgBlEGWQZhBloGWgZiBlsGWgZhBmIGWwZjBlwGWwZiBmMGXAZkBl0GXAZjBmQGXQZlBl4GXQZkBmUGXgZmBl8GXgZlBmYGXwZnBmAGXwZmBmcGYAZoBlEGYAZpBmgGYAZnBmkGaAZpBmoGWQZrBmEGYQZsBmIGYQZrBmwGYgZtBmMGYgZsBm0GYwZuBmQGYwZtBm4GZAZvBmUGZAZuBm8GZQZwBmYGZQZvBnAGZgZxBmcGZgZwBnEGZwZyBmkGZwZxBnIGaQZzBmoGaQZ0BnMGaQZyBnQGcwZ0BnUGdgZ3BlUGdgZ4BncGeQZVBjoGeQZ2BlUGegZrBlkGewZrBnoGewZsBmsGfAZsBnsGfAZtBmwGfQZtBnwGfQZuBm0GfgZuBn0GfgZvBm4GfgZ/Bm8GbwaABnAGbwZ/BoAGcAaBBnEGcAaABoEGcQaCBnIGcQaBBoIGcgaDBnQGcgaCBoMGdAaDBnUGfgaEBn8GfwaFBoAGfwaEBoUGgAaGBoEGgAaFBoYGgQaHBoIGgQaGBocGggaIBoMGggaHBogGgwaJBnUGgwaKBokGgwaIBooGiQaLBowGiQaKBosGjAaLBo0GfgaOBoQGhAaPBoUGhAaOBo8GhQaQBoYGhQaPBpAGhgaRBocGhgaQBpEGhwaSBogGhwaRBpIGiAaTBooGiAaSBpMGigaUBosGigaTBpQGiwaVBo0GiwaWBpUGiwaUBpYGlQaWBpcGfgaYBo4GjgaZBo8GjgaYBpkGjwaaBpAGjwaZBpoGkAabBpEGkAaaBpsGkQacBpIGkQabBpwGkgadBpMGkgacBp0GkwaeBpQGkwadBp4GlAafBpYGlAaeBp8GlgagBpcGlgahBqAGlgafBqEGoAaiBqMGoAahBqIGowaiBqQGfgalBpgGmAamBpkGmAalBqYGmQanBpoGmQamBqcGmgaoBpsGmganBqgGmwapBpwGmwaoBqkGnAaqBp0GnAapBqoGnQarBp4GnQaqBqsGngasBp8GngarBqwGnwatBqEGnwasBq0GoQauBqIGoQatBq4GogavBqQGogawBq8GogauBrAGrwaxBrIGrwawBrEGsgaxBrMGtAZ5BjoGtQa0BjoGtga1BjoGtwa2BjoGuAY2Bp0FuQY2BrgGuQY4BjYGtwY4BrkGtwY6BjgGuga2BrcGuwa6BrcGvAa9BroGvAa+Br0GvAa6BrsGvwbABsEGvwa7BsAGvwa8BrsGwgbDBr8GwgbBBsQGwga/BsEGxQbGBscGxQbIBsYGxQbJBsgGygbFBscGywbKBscGzAbLBscGzQbMBscGzgbPBs0GzgbNBscG0AbOBscG0QbQBscG0galBn4G0walBtIG0wamBqUG1AamBtMG1AanBqYG1QanBtQG1QaoBqcG1gaoBtUG1gapBqgG1wapBtYG1waqBqkG2AaqBtcG2AarBqoG2QarBtgG2QasBqsG2gasBtkG2gatBqwG2watBtoG2wauBq0G3AauBtsG3AawBq4G3QawBtwG3QaxBrAG3gaxBt0G3gazBrEG3gbfBrMG4AbfBt4G4AbhBt8G0QbhBuAG3wbiBrMG4QbiBt8G4QbjBuIG0QbjBuEG0QbHBuMG5AbQBtEG5QbkBtEG5gbnBuQG6AbpBuYG6gboBuYG6gbkBuUG6gbmBuQG6gbrBugG6gbsBu0G6gbuBuwG6gblBu4G7wYXAAkB7wbwBhcA8QbwBu8G8QbyBvAG8wbyBvEG8wb0BvIG9Qb0BvMG9Qb2BvQG9wb2BvUG9wb4BvYG+Qb4BvcG+Qb6BvgG+wb6BvkG+wb8BvoG/Qb8BvsG8AYiARcA8gYiAfAG8gYkASIB9AYkAfIG9AYmASQB9gYmAfQG9gYoASYB+AYoAfYG+AYqASgB+gYqAfgG+gYsASoB/AYsAfoG/AYuASwB/QYuAfwG/QYwAS4B/gYJAQwB/gb/BgkBAAf/Bv4GAAcBB/8GAgcBBwAHAgcDBwEHBAcDBwIHBAcFBwMHBgcFBwQHBgcHBwUHCAcHBwYHCAcJBwcHCgcJBwgHCgcLBwkHDAcLBwoHDQcMAQ8BDQf+BgwBDgf+Bg0HDgcAB/4GDwcABw4HDwcCBwAHEAcCBw8HEAcEBwIHEQcEBxAHEQcGBwQHEgcGBxEHEgcIBwYHEwcIBxIHEwcKBwgHDAcKBxMH/wbvBgkBAQfvBv8GAQfxBu8GAwfxBgEHAwfzBvEGBQfzBgMHBQf1BvMGBwf1BgUHBwf3BvUGCQf3BgcHCQf5BvcGCwf5BgkHCwf7BvkGDAf7BgsHDAf9BvsGFAcNBw8BFQcNBxQHFQcOBw0HFgcOBxUHFgcPBw4HFwcPBxYHFwcQBw8HGAcQBxcHGAcRBxAHGQcRBxgHGQcSBxEHGgcSBxkHGgcTBxIHGwcTBxoHGwcMBxMHHAcPARMBHAcdBw8BHgcdBxwHHgcfBx0HIAcfBx4HIAchBx8HIgchByAHIgcjByEHJAcjByIHJAclByMHJgclByQHJgcnByUHKAcnByYHKAcpBycHKgcpBygHKwcTASwHKwccBxMBLQccBysHLQceBxwHLgceBy0HLgcgBx4HLwcgBy4HLwciByAHMAciBy8HMAckByIHMQckBzAHMQcmByQHMgcmBzEHMgcoByYHKgcoBzIHHQcUBw8BHwcUBx0HHwcVBxQHIQcVBx8HIQcWBxUHIwcWByEHIwcXBxYHJQcXByMHJQcYBxcHJwcYByUHJwcZBxgHKQcZBycHKQcaBxkHKgcaBykHKgcbBxoHMwcrBywHNAcrBzMHNActBysHNQctBzQHNQcuBy0HNgcuBzUHNgcvBy4HNwcvBzYHNwcwBy8HOAcwBzcHOAcxBzAHOQcxBzgHOQcyBzEHOgcyBzkHOgcqBzIHOwcsBxcBOwc8BywHPQc8BzsHPQc+BzwHPwc+Bz0HPwdABz4HQQdABz8HQQdCB0AHQwdCB0EHQwdEB0IHRQdEB0MHRQdGB0QHRwdGB0UHRwdIB0YHSQdIB0cHSgcXARkBSgc7BxcBSwc7B0oHSwc9BzsHTAc9B0sHTAc/Bz0HTQc/B0wHTQdBBz8HTgdBB00HTgdDB0EHTwdDB04HTwdFB0MHUAdFB08HUAdHB0UHSQdHB1AHPAczBywHPgczBzwHPgc0BzMHQAc0Bz4HQAc1BzQHQgc1B0AHQgc2BzUHRAc2B0IHRAc3BzYHRgc3B0QHRgc4BzcHSAc4B0YHSAc5BzgHSQc5B0gHSQc6BzkHUQdKBxkBUgdKB1EHUgdLB0oHUwdLB1IHUwdMB0sHVAdMB1MHVAdNB0wHVQdNB1QHVQdOB00HVgdOB1UHVgdPB04HVwdPB1YHVwdQB08HWAdQB1cHWAdJB1AHWQcZARoBWQdaBxkBWwdaB1kHWwdcB1oHXQdcB1sHXQdeB1wHXwdeB10HXwdgB14HYQdgB18HYQdiB2AHYwdiB2EHYwdkB2IHZQdkB2MHZQdmB2QHZwdmB2UHWgdRBxkBXAdRB1oHXAdSB1EHXgdSB1wHXgdTB1IHYAdTB14HYAdUB1MHYgdUB2AHYgdVB1QHZAdVB2IHZAdWB1UHZgdWB2QHZgdXB1YHZwdXB2YHZwdYB1cHaAcaAR0BaAdpBxoBagdpB2gHagdrB2kHbAdrB2oHbAdtB2sHbgdtB2wHbgdvB20HcAdvB24HcAdxB28HcgdxB3AHcgdzB3EHdAdzB3IHdAd1B3MHdgd1B3QHaQdZBxoBawdZB2kHawdbB1kHbQdbB2sHbQddB1sHbwddB20HbwdfB10HcQdfB28HcQdhB18HcwdhB3EHcwdjB2EHdQdjB3MHdQdlB2MHdgdlB3UHdgdnB2UHdwcdAR8Bdwd4Bx0BeQd4B3cHeQd6B3gHewd6B3kHewd8B3oHfQd8B3sHfQd+B3wHfwd+B30HfweAB34HgQeAB38HgQeCB4AHgweCB4EHgweEB4IHhQeEB4MHeAdoBx0BegdoB3gHegdqB2gHfAdqB3oHfAdsB2oHfgdsB3wHfgduB2wHgAduB34HgAdwB24HggdwB4AHggdyB3AHhAdyB4IHhAd0B3IHhQd0B4QHhQd2B3QHogQfASABogSGBx8BpASGB6IEpASHB4YHpgSHB6QEpgSIB4cHqASIB6YEqASJB4gHqgSJB6gEqgSKB4kHrASKB6oErASLB4oHrgSLB6wErgSMB4sHrwSMB64Ehgd3Bx8Bhwd3B4YHhwd5B3cHiAd5B4cHiAd7B3kHiQd7B4gHiQd9B3sHigd9B4kHigd/B30Hiwd/B4oHiweBB38HjAeBB4sHjAeDB4EHrwSDB4wHrwSFB4MHjQeOB48HjQeQB44HkQeQB40HkgeNB48HkQeSB5MHkQeNB5IHlAeVB5MHlgeVB5QHlgeXB5UHmAeXB5YHmAeZB5cHmgeZB5gHmgebB5kHnAeaB50HnAebB5oHlQeRB5MHlQeeB5EHlweeB5UHlwefB54HmQefB5cHmQegB58HmwegB5kHmwehB6AHnAehB5sHogejB50HpAejB6IHpAelB6MHpgelB6QHpgenB6UHqAenB6YHqAepB6cHqgeoB6sHqgepB6gHowecB50HowesB5wHpQesB6MHpQetB6wHpwetB6UHpweuB60HqQeuB6cHqQevB64HqgevB6kHOwGwB7EHsQeyB7MHsQewB7IHswe0B7UHsweyB7QHtQe2B7cHtQe0B7YHtwe4B7kHtwe2B7gHuQe6B7sHuQe4B7oHuwe8B70Huwe6B7wHvQe+B78HvQe8B74HOgGwBzsBOgHAB7AHsAfBB7IHsAfAB8EHsgfCB7QHsgfBB8IHtAfDB7YHtAfCB8MHtgfEB7gHtgfDB8QHuAfFB7oHuAfEB8UHugfGB7wHugfFB8YHvAfGB74HTwFNARgAxwfIBzoBxwc6ATkByQfKB8gHyQfIB8cHywfMB8oHywfKB8kHzQfOB8wHzQfMB8sHzwfQB84HzwfOB80H0QfSB9AH0QfQB88H0wfUB9IH0wfSB9EH1Qc5AT0B1QfHBzkB1gfXB9QH1gfUB9MH2AfJB8cH2AfHB9UH2QfaB9cH2QfXB9YH2wfLB8kH2wfJB9gH3AfaB9kH3AfdB9oH3AeFAd0H3AeMAYUB3gfNB8sH3gfLB9sH3wfPB80H3wfNB94H4AfPB98H4AfRB88H4QfTB9EH4QfRB+AH4gc9AT8B4gfVBz0B4wfTB+EH4wfWB9MH5AfVB+IH5AfYB9UH5QfWB+MH5QfZB9YH5gfYB+QH5gfbB9gH5weDAYwB5wfZB+UH5wfcB9kH5weMAdwH6AfbB+YH6AfeB9sH6QfeB+gH6QffB94H6gfgB98H6gffB+kH6wfgB+oH6wfhB+AH7Ac/AUEB7AfiBz8B7QfjB+EH7QfhB+sH7gfiB+wH7gfkB+IH7wflB+MH7wfjB+0H8AfmB+QH8AfkB+4H8QeDAecH8QeEAYMB8QfnB+UH8QflB+8H8gfoB+YH8gfmB/AH8wfpB+gH8wfoB/IH9AfqB+kH9AfpB/MH9QfrB+oH9QfqB/QH9gdBAUMB9gfsB0EB9wftB+sH9wfrB/UH+AfuB+wH+AfsB/YH+QftB/cH+QfvB+0H+gfwB+4H+gfuB/gH+wfvB/kH+weEAfEH+weCAYQB+wfxB+8H/AfyB/AH/AfwB/oH/QfyB/wH/QfzB/IH/Qf0B/MH/gf0B/0H/wf0B/4H/wf1B/QHAAhDAUUBAAj2B0MBAQj1B/8HAQj3B/UHAgj4B/YHAgj2BwAIAwj5B/cHAwj3BwEIBAj4BwIIBAj6B/gHBQj7B/kHBQiCAfsHBQj5BwMIBQiAAYIBBgj8B/oHBgj6BwQIBwj9B/wHBwj8BwYICAj9BwcICAj+B/0HCAj/B/4HCQj/BwgICghFAUcBCggCCAAICggACEUBCwgBCP8HCwj/BwkIDAgCCAoIDQgDCAEIDQgBCAsIDggECAIIDggCCAwIDwiBAYABDwgFCAMIDwiAAQUIDwgDCA0IEAgGCAQIEAgECA4IEQgHCAYIEQgGCBAIEggICAcIEggJCAgIEggHCBEIEwgJCBIIFAhHAUoBFAgKCEcBFQgLCAkIFQgJCBMIFggKCBQIFggMCAoIFwgNCAsIFwgLCBUIGAgMCBYIGAgOCAwIGQh9AYEBGQiBAQ8IGQgNCBcIGQgPCA0IGggQCA4IGggOCBgIGwgRCBAIGwgQCBoIHAgSCBEIHAgRCBsIHQgSCBwIHQgTCBIIHghKAUsBHggUCEoBHwgTCB0IHwgVCBMIIAgWCBQIIAgUCB4IIQgVCB8IIQgXCBUIIggYCBYIIggWCCAIIwgZCBcIIwgXCCEIIwh+AX0BIwh9ARkIJAgaCBgIJAgYCCIIJQgbCBoIJQgaCCQIJggcCBsIJggbCCUIJwgdCBwIJwgcCCYIKAhNAU8BKAgeCEsBKAhLAU0BKQgdCCcIKQgfCB0IKggeCCgIKghPAVABKghQAVEBKggiCCAIKggoCE8BKgggCB4IKwghCB8IKwgfCCkILAgkCCIILAgiCCoILAgqCFEBLQh+ASMILQghCCsILQh/AX4BLQgjCCEILggkCCwILghRAVIBLghSAS8ILggsCFEBMAguCC8IMAglCCQIMAgkCC4IMQgvCFUBMQgmCCUIMQglCDAIMQgwCC8IMghVAVYBMggnCCYIMggmCDEIMggxCFUBMwgnCDIIMwhWAVcBMwgpCCcIMwgyCFYBNAgzCFcBNAhXAVgBNAgrCCkINAgpCDMINQhYAVkBNQhZAVoBNQiNAX8BNQhaAY0BNQg0CFgBNQgtCCsINQh/AS0INQgrCDQINgg7ATcINgg8ATsBOAg3CDkIOAg2CDcIOgg5CDsIOgg4CDkIPAg7CD0IPAg6CDsIPgg9CD8IPgg8CD0IQAg/CEEIQAg+CD8IQghBCEMIQghACEEIRAg+ATwBRAg8ATYIRQhDCEYIRQhCCEMIRwg2CDgIRwhECDYISAhGCEkISAhFCEYISgg4CDoISghHCDgISwhJCEwISwhMCJgESwiYBJ8ESwhICEkITQg6CDwITQhKCDoITghNCDwITgg8CD4ITwhOCD4ITwg+CEAIUAhACEIIUAhPCEAIUQhAAT4BUQg+AUQIUghQCEIIUghCCEUIUwhRCEQIUwhECEcIVAhSCEUIVAhFCEgIVQhHCEoIVQhTCEcIVghICEsIVghUCEgIVgifBJYEVghLCJ8EVwhVCEoIVwhKCE0IWAhXCE0IWAhNCE4IWQhOCE8IWQhYCE4IWghPCFAIWghZCE8IWwhCAUABWwhAAVEIXAhQCFIIXAhaCFAIXQhRCFMIXQhbCFEIXghSCFQIXghcCFIIXwhTCFUIXwhdCFMIYAiWBJcEYAheCFQIYAhWCJYEYAhUCFYIYQhVCFcIYQhfCFUIYghhCFcIYghXCFgIYwhYCFkIYwhiCFgIZAhZCFoIZAhjCFkIZQhEAUIBZQhCAVsIZghaCFwIZghkCFoIZwhlCFsIZwhbCF0IaAhmCFwIaAhcCF4IaQhdCF8IaQhnCF0IaghoCF4IagiXBJUEaghgCJcEagheCGAIawhpCF8IawhfCGEIbAhrCGEIbAhhCGIIbQhiCGMIbQhsCGIIbghtCGMIbghjCGQIbwhGAUQBbwhEAWUIcAhuCGQIcAhkCGYIcQhvCGUIcQhlCGcIcghmCGgIcghwCGYIcwhxCGcIcwhnCGkIdAhoCGoIdAhyCGgIdAiVBJMEdAiTBJQEdAhqCJUEdQhzCGkIdQhpCGsIdghrCGwIdgh1CGsIdwh2CGwIdwhsCG0IdwhtCG4IeAh3CG4IeQhIAUYBeQhvCHEIeQhGAW8IeghuCHAIegh4CG4Iewh5CHEIfAhwCHIIfAh6CHAIfQh7CHEIfQhxCHMIfghyCHQIfgh0CJQEfgh8CHIIfwhzCHUIfwh9CHMIgAh1CHYIgAh/CHUIgQiACHYIgQh2CHcIggh3CHgIggiBCHcIgwhJAUgBgwh5CHsIgwhIAXkIhAh4CHoIhAiCCHgIhQiDCHsIhQh7CH0IhgiECHoIhgh6CHwIhwiFCH0IiAiUBJAEiAh+CJQEiAh8CH4IiAiGCHwIiQiHCH0IiQh9CH8Iigh/CIAIigiJCH8IiwiACIEIiwiKCIAIjAiLCIEIjAiBCIIIjQhMAUkBjQhJAYMIjgiMCIIIjgiCCIQIjwiNCIMIjwiDCIUIkAiOCIQIkAiECIYIkQiPCIUIkQiFCIcIkgiGCIgIkgiQCIYIkgiQBJIEkgiICJAEkwiRCIcIkwiHCIkIlAiTCIkIlAiJCIoIlQiKCIsIlQiUCIoIlgiLCIwIlgiVCIsIlwhMAY0IlwhOAUwBlwgZAE4BlwhbARkAmAiWCIwImAiMCI4ImQiNCI8ImQhbAZcImQiPCJEImQhcAVsBmQiXCI0ImgiOCJAImgiYCI4ImwiZCJEImwhdAVwBmwiRCJMImwhcAZkInAiSCJIEnAiSBJEEnAiaCJAInAiQCJIInQheAV0BnQhdAZsInQieCF4BnQibCJMInwieCJ0InwidCJMInwiTCJQInwiUCJUIoAhhAZ4IoAieCJ8IoAifCJUIoQigCJUIoQhiAWEBoQhjAWIBoQiVCJYIoQhhAaAIoghjAaEIogiWCJgIogihCJYIowhkAWMBowiYCJoIowiiCJgIowhjAaIIpAicCJEEpAijCJoIpAhlAWQBpAhmAWUBpAiRBKAEpAigBGYBpAiaCJwIpAhkAaMIpQimCKcIpwioCKkIpwimCKgIqQiqCKsIqQioCKoIqwisCK0IqwiqCKwIrQiuCK8IrQisCK4IsAixCLIIsAizCLEIsQizCCkDtAizCLAItAi1CLMIswi1CCkDvAK1CLQIvAIoA7UItQgoAykDtgi3CLgIuAi5CLoIuAi3CLkIugi7CLwIugi5CLsIvAi9CL4IvAi7CL0Ivgi/CK4Ivgi9CL8ItgimCKUItgi4CKYIpgi6CKgIpgi4CLoIqAi8CKoIqAi6CLwIqgi+CKwIqgi8CL4IrAi+CK4IwAjBCMIIwgjDCMQIwgjBCMMIxAjFCMYIxAjDCMUIxgjHCMgIxgjFCMcIyAjJCL8IyAjHCMkIwAi3CLYIwAjCCLcItwjECLkItwjCCMQIuQjGCLsIuQjECMYIuwjICL0IuwjGCMgIvQjICL8IygjLCMwIzAjNCM4IzAjLCM0IzgjPCNAIzgjNCM8I0AjRCNII0AjPCNEI0gjTCMkI0gjRCNMIygjUCMsIywjVCM0IywjUCNUIzQjWCM8IzQjVCNYIzwjXCNEIzwjWCNcI0QjYCNMI0QjXCNgIygjBCMAIygjMCMEIwQjOCMMIwQjMCM4IwwjQCMUIwwjOCNAIxQjSCMcIxQjQCNIIxwjSCMkI2QjaCNsI2wjcCN0I2wjaCNwI3QjeCN8I3QjcCN4I3wjgCOEI3wjeCOAI4QjiCNgI4QjgCOII2QjUCMoI2QjbCNQI1AjdCNUI1AjbCN0I1QjfCNYI1QjdCN8I1gjhCNcI1gjfCOEI1wjhCNgI4wjkCOUI5QjmCOcI5QjkCOYI5wjoCOkI5wjmCOgI6QjqCOsI6QjoCOoI6wjsCOII6wjqCOwI4wjaCNkI4wjlCNoI2gjnCNwI2gjlCOcI3AjpCN4I3AjnCOkI3gjrCOAI3gjpCOsI4AjrCOII7QjuCO8I7wjwCPEI7wjuCPAI8QjyCPMI8QjwCPII8wj0CPUI8wjyCPQI9Qj2COwI9Qj0CPYI7QjkCOMI7QjvCOQI5AjxCOYI5AjvCPEI5gjzCOgI5gjxCPMI6Aj1COoI6AjzCPUI6gj1COwI9wj4CPkI+Qj6CPsI+Qj4CPoI+wj8CP0I+wj6CPwI/Qj+CP8I/Qj8CP4I/wgACfYI/wj+CAAJ9wjuCO0I9wj5CO4I7gj7CPAI7gj5CPsI8Aj9CPII8Aj7CP0I8gj/CPQI8gj9CP8I9Aj/CPYIAgkDCQQJBAkFCQYJBAkDCQUJBgkHCQgJBgkFCQcJCAkJCQAJCAkHCQkJAQn4CPcIAQkCCfgI+AgECfoI+AgCCQQJ+ggGCfwI+ggECQYJ/AgICf4I/AgGCQgJ/ggICQAJCgkLCQwJDAkNCQ4JDAkLCQ0JDgkPCRAJDgkNCQ8JEAkRCRIJEAkPCREJEgkTCQkJEgkRCRMJCgkCCQEJCgkMCQIJAgkOCQMJAgkMCQ4JAwkQCQUJAwkOCRAJBQkSCQcJBQkQCRIJBwkSCQkJCgkBCUYDFAkVCRYJFgkXCRgJFgkVCRcJGAkZCRoJGAkXCRkJGgkbCRwJGgkZCRsJHAlrAxMJHAkbCWsDFAkLCQoJFAkWCQsJCwkYCQ0JCwkWCRgJDQkaCQ8JDQkYCRoJDwkcCREJDwkaCRwJEQkcCRMJFAkKCUYDHQlnAx4JHQlGA2cDHgloAx8JHglnA2gDHwlpAyAJHwloA2kDIAlqAyEJIAlpA2oDIQlqA2sDHQkUCUYDHQkVCRQJHQkeCRUJFQkfCRcJFQkeCR8JFwkgCRkJFwkfCSAJGQkhCRsJGQkgCSEJGwkhCWsDIgkjCSQJIgklCSMJIwkmCScJIwklCSYJJwkoCSkJJwkmCSgJKQkqCSsJKQkoCSoJKwkqCaUILAktCS4JIgktCSwJIgkkCS0JLwkuCTAJLwksCS4JIgksCS8JJQkxCSYJJgkyCSgJJgkxCTIJKAkzCSoJKAkyCTMJKgm2CKUIKgkzCbYINAkwCTUJNAk2CTAJNwk2CTQJNgkvCTAJNwkvCTYJNwkiCS8JNwklCSIJJQk4CTEJJQk3CTgJMQk5CTIJMQk4CTkJMgk6CTMJMgk5CToJMwk6CbYINwk7CTgJOAk8CTkJOAk7CTwJOQk9CToJOQk8CT0JOgnACLYIOgk9CcAIPgk1CT8JPglACTUJQQlACT4JQAk0CTUJQQk0CUAJQQk3CTQJQQlCCUMJQwlECUUJQwlCCUQJRQlGCUcJRQlECUYJRwlICUkJRwlGCUgJSQnKCMAISQlICcoIQQlDCTcJNwlFCTsJNwlDCUUJOwlHCTwJOwlFCUcJPAlJCT0JPAlHCUkJPQlJCcAISgk/CUsJSglMCT8JTQlMCUoJTglPCVAJUAlRCVIJUAlPCVEJUglTCVQJUglRCVMJVAnZCMoIVAlTCdkITAk+CT8JTQk+CUwJTQlBCT4JTQlCCUEJTQlOCUIJQglQCUQJQglOCVAJRAlSCUYJRAlQCVIJRglUCUgJRglSCVQJSAlUCcoIVQlLCVYJVQlXCUsJWAlXCVUJVwlKCUsJWAlKCVcJWAlNCUoJWQlaCVsJWwlcCV0JWwlaCVwJXQleCV8JXQlcCV4JXwnjCNkIXwleCeMIWAlOCU0JWAlZCU4JTglbCU8JTglZCVsJTwldCVEJTwlbCV0JUQlfCVMJUQldCV8JUwlfCdkIYAlWCWEJYAliCVYJYwliCWAJZAllCWYJZglnCWgJZgllCWcJaAlpCWoJaAlnCWkJagntCOMIaglpCe0IYwlZCVgJYwlkCVkJWQlmCVoJWQlkCWYJWgloCVwJWglmCWgJXAlqCV4JXAloCWoJXglqCeMIYglVCVYJYwlVCWIJYwlYCVUJawlhCWwJawltCWEJbgltCWsJbwlwCXEJcQlyCXMJcQlwCXIJcwl0CXUJcwlyCXQJdQn3CO0IdQl0CfcIbglkCWMJbglvCWQJZAlxCWUJZAlvCXEJZQlzCWcJZQlxCXMJZwl1CWkJZwlzCXUJaQl1Ce0IbQlgCWEJbglgCW0JbgljCWAJdglvCW4Jdgl3CW8Jbwl4CXAJbwl3CXgJcAl5CXIJcAl4CXkJcgl6CXQJcgl5CXoJdAl6CfcIewlsCbIIewl8CWwJdgl8CXsJdwl9CXgJeAl+CXkJeAl9CX4JeQl/CXoJeQl+CX8JegkBCfcIegl/CQEJfAlrCWwJdglrCXwJdgluCWsJdwmACX0JfQmBCX4JfQmACYEJfgmCCX8JfgmBCYIJfwlGAwEJfwmCCUYDgwl7CbIIhAl7CYMJhAl2CXsJhAmFCXYJhgmFCYQJhQl3CXYJhgl3CYUJhgmACXcJhgmHCYAJgAmICYEJgAmHCYgJgQmJCYIJgQmICYkJggmJCUYDsQiDCbIIKQODCbEIKQOECYMJhgmECSkDigmHCYYJigmLCYcJhwmMCYgJhwmLCYwJiAmNCYkJiAmMCY0JiQmNCUYDigmGCSkDjgmLCYoJjgmPCYsJiwmQCYwJiwmPCZAJjAmRCY0JjAmQCZEJjQmRCUYDjgmKCSkDjglDA48JjgkpA0MDjwlEA5AJjwlDA0QDkAlFA5EJkAlEA0UDkQlFA0YDkgmTCZQJkgmVCZMJkwmWCZcJkwmVCZYJlwmYCZkJlwmWCZgJmQmaCZsJmQmYCZoJmwmcCZ0JmwmaCZwJnQmeCZ8JnQmcCZ4JnwmgCaEJnwmeCaAJoQmiCaMJoQmgCaIJowmkCaUJowmiCaQJpQmmCacJpQmkCaYJpwmoCakJpwmmCagJqQmqCasJqQmoCaoJqwmsCa0JqwmqCawJrQmuCa8JrQmsCa4JrwmuCbAJlQmxCZYJlgmyCZgJlgmxCbIJmAmzCZoJmAmyCbMJmgm0CZwJmgmzCbQJnAm1CZ4JnAm0CbUJngm2CaAJngm1CbYJoAm3CaIJoAm2CbcJogm4CaQJogm3CbgJpAm5CaYJpAm4CbkJpgm6CagJpgm5CboJqAm7CaoJqAm6CbsJqgm8CawJqgm7CbwJrAm9Ca4JrAm8Cb0Jrgm+CbAJrgm9Cb4JvwnACcEJwQnACcIJwgnDCcQJxAnFCcYJxAnDCcUJxgnHCcgJxgnFCccJyAnJCcoJyAnHCckJygnLCcwJygnJCcsJzAnNCc4JzAnLCc0JzgnPCdAJzgnNCc8J0AnRCdIJ0AnPCdEJ0gnTCdQJ0gnRCdMJ1AnVCdYJ1AnTCdUJ1gnXCdgJ1gnVCdcJ2AnZCdoJ2AnXCdkJ2gnbCb4J2gnZCdsJvwmVCZIJvwnBCZUJlQnCCbEJlQnBCcIJsQnECbIJsQnCCcQJsgnGCbMJsgnECcYJswnICbQJswnGCcgJtAnKCbUJtAnICcoJtQnMCbYJtQnKCcwJtgnOCbcJtgnMCc4JtwnQCbgJtwnOCdAJuAnSCbkJuAnQCdIJuQnUCboJuQnSCdQJugnWCbsJugnUCdYJuwnYCbwJuwnWCdgJvAnaCb0JvAnYCdoJvQnaCb4J3AndCd4J3gnfCeAJ3gndCd8J4AnhCeIJ4AnfCeEJ4gnjCeQJ4gnhCeMJ5AnlCeYJ5AnjCeUJ5gnnCegJ5gnlCecJ6AnpCeoJ6AnnCekJ6gnrCewJ6gnpCesJ7AntCe4J7AnrCe0J7gnvCfAJ7gntCe8J8AnxCfIJ8AnvCfEJ8gnzCfQJ8gnxCfMJ9An1CfYJ9AnzCfUJ9gn3CfgJ9gn1CfcJ+An5CdsJ+An3CfkJ3AnACb8J3AneCcAJwAngCcIJwAneCeAJwgniCcMJwgngCeIJwwnkCcUJwwniCeQJxQnmCccJxQnkCeYJxwnoCckJxwnmCegJyQnqCcsJyQnoCeoJywnsCc0JywnqCewJzQnuCc8JzQnsCe4JzwnwCdEJzwnuCfAJ0QnyCdMJ0QnwCfIJ0wn0CdUJ0wnyCfQJ1Qn2CdcJ1Qn0CfYJ1wn4CdkJ1wn2CfgJ2Qn4CdsJ/An9Cf4J/gn/CQAK/gn9Cf8JAAoBCgIKAAr/CQEKAgoDCgQKAgoBCgMKBAoFCgYKBAoDCgUKBgoHCggKBgoFCgcKCAoJCgoKCAoHCgkKCgoLCgwKCgoJCgsKDAoNCg4KDAoLCg0KDgoPChAKDgoNCg8KEAoRChIKEAoPChEKEgoTChQKEgoRChMKFAoVCvkJFAoTChUK+gndCdwJ+gn7Cd0J3Qn8Cd8J3Qn7CfwJ3wn+CeEJ3wn8Cf4J4QkACuMJ4Qn+CQAK4wkCCuUJ4wkACgIK5QkECucJ5QkCCgQK5wkGCukJ5wkECgYK6QkICusJ6QkGCggK6wkKCu0J6wkICgoK7QkMCu8J7QkKCgwK7wkOCvEJ7wkMCg4K8QkQCvMJ8QkOChAK8wkSCvUJ8wkQChIK9QkUCvcJ9QkSChQK9wkUCvkJFwoYChkKGQoaChsKGQoYChoKGwocCh0KGwoaChwKHQoeCh8KHQocCh4KHwogCiEKHwoeCiAKIQoiCiMKIQogCiIKIwokCiUKIwoiCiQKJQomCicKJQokCiYKJwooCikKJwomCigKKQoqCisKKQooCioKKwosCi0KKwoqCiwKLQouCi8KLQosCi4KLwowCjEKLwouCjAKMQoyChUKMQowCjIKFgr7CfoJFgoXCvsJ+wkZCvwJ+wkXChkK/AkbCv0J/AkZChsK/QkdCv8J/QkbCh0K/wkfCgEK/wkdCh8KAQohCgMKAQofCiEKAwojCgUKAwohCiMKBQolCgcKBQojCiUKBwonCgkKBwolCicKCQopCgsKCQonCikKCworCg0KCwopCisKDQotCg8KDQorCi0KDwovChEKDwotCi8KEQoxChMKEQovCjEKEwoxChUKNAo1CjYKNgo3CjgKNgo1CjcKOAo5CjoKOAo3CjkKOgo7CjwKOgo5CjsKPAo9Cj4KPAo7Cj0KPgo/CkAKPgo9Cj8KQApBCkIKQAo/CkEKQgpDCkQKQgpBCkMKRApFCkYKRApDCkUKRgpHCkgKRgpFCkcKSApJCkoKSApHCkkKSgpLCkwKSgpJCksKTApNCk4KTApLCk0KTgpPCjIKTgpNCk8KMwoXChYKMwo0ChcKFwo2ChgKFwo0CjYKGAo4ChoKGAo2CjgKGgo6ChwKGgo4CjoKHAo8Ch4KHAo6CjwKHgo+CiAKHgo8Cj4KIApACiIKIAo+CkAKIgpCCiQKIgpACkIKJApECiYKJApCCkQKJgpGCigKJgpECkYKKApICioKKApGCkgKKgpKCiwKKgpICkoKLApMCi4KLApKCkwKLgpOCjAKLgpMCk4KMApOCjIKUApRClIKUgpRClMKUwpUClUKVQpWClcKVQpUClYKVwpYClkKVwpWClgKWQpaClsKWQpYCloKWwpcCl0KWwpaClwKXQpeCl8KXQpcCl4KXwpgCmEKXwpeCmAKYQpiCmMKYQpgCmIKYwpkCmUKYwpiCmQKZQpmCmcKZQpkCmYKZwpoCmkKZwpmCmgKaQpqCmsKaQpoCmoKawpsCk8KawpqCmwKUAo0CjMKUApSCjQKNApTCjUKNApSClMKNQpVCjcKNQpTClUKNwpXCjkKNwpVClcKOQpZCjsKOQpXClkKOwpbCj0KOwpZClsKPQpdCj8KPQpbCl0KPwpfCkEKPwpdCl8KQQphCkMKQQpfCmEKQwpjCkUKQwphCmMKRQplCkcKRQpjCmUKRwpnCkkKRwplCmcKSQppCksKSQpnCmkKSwprCk0KSwppCmsKTQprCk8KbgpvCnAKcApxCnIKcApvCnEKcgpzCnQKcgpxCnMKdAp1CnYKdApzCnUKdgp3CngKdgp1CncKeAp5CnoKeAp3CnkKegp7CnwKegp5CnsKfAp9Cn4KfAp7Cn0Kfgp/CoAKfgp9Cn8KgAqBCoIKgAp/CoEKggqDCoQKggqBCoMKhAqFCoYKhAqDCoUKhgqHCogKhgqFCocKiAqJCmwKiAqHCokKbQpRClAKbQpuClEKUQpwClMKUQpuCnAKUwpyClQKUwpwCnIKVAp0ClYKVApyCnQKVgp2ClgKVgp0CnYKWAp4CloKWAp2CngKWgp6ClwKWgp4CnoKXAp8Cl4KXAp6CnwKXgp+CmAKXgp8Cn4KYAqACmIKYAp+CoAKYgqCCmQKYgqACoIKZAqECmYKZAqCCoQKZgqGCmgKZgqECoYKaAqICmoKaAqGCogKagqICmwKigqLCowKjAqNCo4KjAqLCo0KjgqPCpAKjgqNCo8KkAqRCpIKkAqPCpEKkgqTCpQKkgqRCpMKlAqVCpYKlAqTCpUKlgqXCpgKlgqVCpcKmAqZCpoKmAqXCpkKmgqbCpwKmgqZCpsKnAqdCp4KnAqbCp0KngqfCqAKngqdCp8KoAqhCqIKoAqfCqEKogqjCqQKogqhCqMKpAqlCqYKpAqjCqUKpgqnCokKpgqlCqcKigpuCm0KigqMCm4KbgqOCm8KbgqMCo4KbwqQCnEKbwqOCpAKcQqSCnMKcQqQCpIKcwqUCnUKcwqSCpQKdQqWCncKdQqUCpYKdwqYCnkKdwqWCpgKeQqaCnsKeQqYCpoKewqcCn0KewqaCpwKfQqeCn8KfQqcCp4KfwqgCoEKfwqeCqAKgQqiCoMKgQqgCqIKgwqkCoUKgwqiCqQKhQqmCocKhQqkCqYKhwqmCokKqQqqCqsKqwqsCq0KqwqqCqwKrQquCq8KrQqsCq4KrwqwCrEKrwquCrAKsQqyCrMKsQqwCrIKswq0CrUKswqyCrQKtQq2CrcKtQq0CrYKtwq4CrkKtwq2CrgKuQq6CrsKuQq4CroKuwq8Cr0Kuwq6CrwKvQq+Cr8KvQq8Cr4KvwrACsEKvwq+CsAKwQrCCsMKwQrACsIKwwrECqcKwwrCCsQKqAqLCooKqAqpCosKiwqrCo0KiwqpCqsKjQqtCo8KjQqrCq0KjwqvCpEKjwqtCq8KkQqxCpMKkQqvCrEKkwqzCpUKkwqxCrMKlQq1CpcKlQqzCrUKlwq3CpkKlwq1CrcKmQq5CpsKmQq3CrkKmwq7Cp0Kmwq5CrsKnQq9Cp8KnQq7Cr0Knwq/CqEKnwq9Cr8KoQrBCqMKoQq/CsEKowrDCqUKowrBCsMKpQrDCqcKxgrHCsgKyArJCsoKyArHCskKygrLCswKygrJCssKzArNCs4KzArLCs0KzgrPCtAKzgrNCs8K0ArRCtIK0ArPCtEK0grTCtQK0grRCtMK1ArVCtYK1ArTCtUK1grXCtgK1grVCtcK2ArZCtoK2ArXCtkK2grbCtwK2grZCtsK3ArdCt4K3ArbCt0K3grfCuAK3grdCt8K4Aq+A8QK4ArfCr4DxQqpCqgKxQrGCqkKqQrICqoKqQrGCsgKqgrKCqwKqgrICsoKrArMCq4KrArKCswKrgrOCrAKrgrMCs4KsArQCrIKsArOCtAKsgrSCrQKsgrQCtIKtArUCrYKtArSCtQKtgrWCrgKtgrUCtYKuArYCroKuArWCtgKugraCrwKugrYCtoKvArcCr4KvAraCtwKvgreCsAKvgrcCt4KwArgCsIKwAreCuAKwgrgCsQKawPGCsUKawO/A8YKxgrAA8cKxgq/A8ADxwrBA8kKxwrAA8EDyQrCA8sKyQrBA8IDywrDA80KywrCA8MDzQrEA88KzQrDA8QDzwrFA9EKzwrEA8UD0QrGA9MK0QrFA8YD0wrHA9UK0wrGA8cD1QrIA9cK1QrHA8gD1wrJA9kK1wrIA8kD2QrKA9sK2QrJA8oD2wrMA90K2wrKA8wD3QrOA98K3QrMA84D3wrOA74DOgHhCsAHwAfiCsEHwAfhCuIKwQfjCsIHwQfiCuMKwgfkCsMHwgfjCuQKwwflCsQHwwfkCuUKxAfmCsUHxAflCuYKxQfnCsYHxQfmCucKxgfoCr4HxgfnCugKyAfpCuoK6grrCuwK6grpCusK7ArtCu4K7ArrCu0K7grvCvAK7grtCu8K8ArxCvIK8ArvCvEK8grzCvQK8grxCvMK9Ar1CvYK9ArzCvUK9gr3CugK9gr1CvcKyAfhCjoByAfqCuEK4QrsCuIK4QrqCuwK4gruCuMK4grsCu4K4wrwCuQK4wruCvAK5AryCuUK5ArwCvIK5Qr0CuYK5QryCvQK5gr2CucK5gr0CvYK5wr2CugKygf4CvkK+Qr6CvsK+Qr4CvoK+wr8Cv0K+wr6CvwK/Qr+Cv8K/Qr8Cv4K/woACwEL/wr+CgALAQsCCwMLAQsACwILAwsECwULAwsCCwQLBQsGC/cKBQsECwYLygfpCsgHygf5CukK6Qr7CusK6Qr5CvsK6wr9Cu0K6wr7Cv0K7Qr/Cu8K7Qr9Cv8K7woBC/EK7wr/CgEL8QoDC/MK8QoBCwML8woFC/UK8woDCwUL9QoFC/cKzAf4CsoHzAcHC/gK+AoIC/oK+AoHCwgL+goJC/wK+goICwkL/AoKC/4K/AoJCwoL/goLCwAL/goKCwsLAAsMCwILAAsLCwwLAgsNCwQLAgsMCw0LBAsNCwYLzgcOCw8LDwsQCxELDwsOCxALEQsSCxMLEQsQCxILEwsUCxULEwsSCxQLFQsWCxcLFQsUCxYLFwsYCxkLFwsWCxgLGQsaCxsLGQsYCxoLGwscCwYLGwsaCxwLzgcdCw4LDgseCxALDgsdCx4LEAsfCxILEAseCx8LEgsgCxQLEgsfCyALFAshCxYLFAsgCyELFgsiCxgLFgshCyILGAsjCxoLGAsiCyMLGgskCxwLGgsjCyQLzgcHC8wHzgcPCwcLBwsRCwgLBwsPCxELCAsTCwkLCAsRCxMLCQsVCwoLCQsTCxULCgsXCwsLCgsVCxcLCwsZCwwLCwsXCxkLDAsbCw0LDAsZCxsLDQsbCwYL0AclCyYLJgsnCygLJgslCycLKAspCyoLKAsnCykLKgsrCywLKgspCysLLAstCy4LLAsrCy0LLgsvCzALLgstCy8LMAsxCzILMAsvCzELMgszCyQLMgsxCzML0AcdC84H0AcmCx0LHQsoCx4LHQsmCygLHgsqCx8LHgsoCyoLHwssCyALHwsqCywLIAsuCyELIAssCy4LIQswCyILIQsuCzALIgsyCyMLIgswCzILIwsyCyQLNAslC9AHNAs1CyULJQs2CycLJQs1CzYLJws3CykLJws2CzcLKQs4CysLKQs3CzgLKws5Cy0LKws4CzkLLQs6Cy8LLQs5CzoLLws7CzELLws6CzsLMQs7CzML1Ac8Cz0LPQs+Cz8LPQs8Cz4LPwtAC0ELPws+C0ALQQtCC0MLQQtAC0ILQwtEC0ULQwtCC0QLRQtGC0cLRQtEC0YLRwtIC0kLRwtGC0gLSQtKCzMLSQtIC0oL1AdLCzwLPAtMCz4LPAtLC0wLPgtNC0ALPgtMC00LQAtOC0ILQAtNC04LQgtPC0QLQgtOC08LRAtQC0YLRAtPC1ALRgtRC0gLRgtQC1ELSAtSC0oLSAtRC1IL1Ac1CzQL1Ac9CzULNQs/CzYLNQs9Cz8LNgtBCzcLNgs/C0ELNwtDCzgLNwtBC0MLOAtFCzkLOAtDC0ULOQtHCzoLOQtFC0cLOgtJCzsLOgtHC0kLOwtJCzML1wdTC1QLVAtVC1YLVAtTC1ULVgtXC1gLVgtVC1cLWAtZC1oLWAtXC1kLWgtbC1wLWgtZC1sLXAtdC14LXAtbC10LXgtfC2ALXgtdC18LYAthC1ILYAtfC2EL1wdLC9QH1wdUC0sLSwtWC0wLSwtUC1YLTAtYC00LTAtWC1gLTQtaC04LTQtYC1oLTgtcC08LTgtaC1wLTwteC1ALTwtcC14LUAtgC1ELUAteC2ALUQtgC1IL2gdTC9cH2gdiC1MLUwtjC1ULUwtiC2MLVQtkC1cLVQtjC2QLVwtlC1kLVwtkC2ULWQtmC1sLWQtlC2YLWwtnC10LWwtmC2cLXQtoC18LXQtnC2gLXwtoC2EL3QdpC2oLagtrC2wLagtpC2sLbAttC24LbAtrC20LbgtvC3ALbgttC28LcAtxC3ILcAtvC3ELcgtzC3QLcgtxC3MLdAt1C3YLdAtzC3ULdgu0CGELdgt1C7QI3Qd3C2kLaQt4C2sLaQt3C3gLawt5C20Lawt4C3kLbQt6C28LbQt5C3oLbwt7C3ELbwt6C3sLcQt8C3MLcQt7C3wLcwt9C3ULcwt8C30LdQu8ArQIdQt9C7wC3QdiC9oH3QdqC2ILYgtsC2MLYgtqC2wLYwtuC2QLYwtsC24LZAtwC2ULZAtuC3ALZQtyC2YLZQtwC3ILZgt0C2cLZgtyC3QLZwt2C2gLZwt0C3YLaAt2C2ELhQF3C90HhQEQA3cLdwsRA3gLdwsQAxEDeAsSA3kLeAsRAxIDeQsTA3oLeQsSAxMDegsUA3sLegsTAxQDewsVA3wLewsUAxUDfAsWA30LfAsVAxYDfQsWA7wCfgt/C4ALfguAC4ELgguDC38Lggt/C34LhAuFC4MLhAuDC4ILhguHC4ULhguFC4QLiAuJC4cLiAuHC4YLiguLC4kLiguJC4gLjAuNC4sLjAuLC4oLjguPC40LjguNC4wLkAuPC44LkAuRC48LkguTC5ELkgvRA5MLkguRC5ALkgvUA9EDlAuBC5ULlAt+C4ELlguCC34Llgt+C5QLlwuEC4ILlwuCC5YLmAuGC4QLmAuEC5cLmQuIC4YLmQuGC5gLmguKC4gLmguIC5kLmwuMC4oLmwuKC5oLnAuMC5sLnAuOC4wLnQuQC44LnQuOC5wLngvTA9QDnguQC50LngvUA5ILnguSC5ALnwuVC6ALnwuUC5ULoQuUC58LoQuWC5QLoguWC6ELoguXC5YLowuXC6ILowuYC5cLpAuZC5gLpAuYC6MLpQuZC6QLpQuaC5kLpgubC5oLpguaC6ULpwucC5sLpwubC6YLqAudC5wLqAucC6cLqQudC6gLqQvWA9MDqQueC50LqQvTA54LqgugC6sLqgufC6ALrAuhC58LrAufC6oLrQuiC6ELrQuhC6wLrguiC60LrgujC6ILrwujC64LrwukC6MLsAulC6QLsAukC68LsQulC7ALsQumC6ULsgunC6YLsgumC7ELswuoC6cLswunC7ILtAvVA9YDtAvWA6kLtAupC6gLtAuoC7MLtQurC7YLtQuqC6sLtwusC6oLtwuqC7ULuAutC6wLuAusC7cLuQutC7gLuQuuC60LuguvC64LuguuC7kLuwuvC7oLuwuwC68LvAuwC7sLvAuxC7ALvAuyC7ELvQuyC7wLvguzC7ILvguyC70Lvwu0C7MLvwuzC74LvwvYA9UDvwvVA7QLwAu2C8ELwAu1C7YLwgu3C7ULwgu1C8ALwwu4C7cLwwu3C8ILxAu5C7gLxAu4C8MLxQu6C7kLxQu5C8QLxgu6C8ULxgu7C7oLxwu8C7sLxwu7C8YLyAu8C8cLyAu9C7wLyQu+C70LyQu9C8gLygvYA78LygvXA9gDygu+C8kLygu/C74LywvBC8wLywvCC8ALywvAC8ELzQvCC8sLzgvCC80LzgvDC8ILzwvEC8MLzwvDC84L0AvFC8QL0AvGC8UL0AvEC88L0QvHC8YL0QvGC9AL0gvHC9EL0wvIC8cL0wvHC9IL1AvJC8gL1AvIC9ML1QvXA8oL1QvZA9cD1QvKC8kL1QvJC9QL1gvMC9cL1gvLC8wL2AvLC9YL2AvNC8sL2QvOC80L2QvNC9gL2gvPC84L2gvOC9kL2wvQC88L2wvPC9oL3AvQC9sL3AvRC9AL3QvRC9wL3QvSC9EL3gvSC90L3gvTC9IL3wvTC94L3wvUC9ML4AvUC98L4AvaA9kD4AvZA9UL4AvVC9QL4QvXC+IL4QviC+ML4QvWC9cL4QvYC9YL5AvYC+EL5QvaC9kL5QvYC+QL5QvZC9gL5gvaC+UL5wvcC9sL5wvbC9oL5wvaC+YL6AvcC+cL6QvdC9wL6QvcC+gL6gveC90L6gvdC+kL6wvfC94L6wvgC98L6wveC+oL7AvaA+AL7AvbA9oD7AvgC+sL7QvjC7AJ7QuwCb4J7QvhC+ML7gvtC74J7gvhC+0L7gu+CdsJ7gvbCfkJ7gvkC+EL7wvkC+4L7wvuC/kJ7wvlC+QL8Av5CRUK8AvvC/kJ8AvlC+8L8AvmC+UL8QsVCjIK8QvnC+YL8QvoC+cL8QvwCxUK8QvmC/AL8gvoC/EL8gsyCk8K8gtPCmwK8gvxCzIK8wvpC+gL8wtsCokK8wvoC/IL8wvyC2wK9AvzC4kK9AvqC+kL9AvpC/ML9QvqC/QL9QuJCqcK9QunCsQK9QvrC+oL9QvsC+sL9Qv0C4kK9gv1C8QK9gvECr4D9gvSA9sD9gu+A9ID9gvbA+wL9gvsC/ULfwv3C/gLfwv4C4ALgwv5C/cLgwv3C38LhQv6C/kLhQv5C4MLhwv7C/oLhwv6C4ULiQv8C/sLiQv7C4cLiwv9C/wLiwv8C4kLjQv+C/0LjQv9C4sLjwv/C/4Ljwv+C40LkQsADP8LkQv/C48LkwsBDAAMkwsADJEL0QO9AwEM0QMBDJMLAgwDDAQMAgwEDAUMBgwHDAMMBgwDDAIMCAwJDAcMCAwHDAYMCgwLDAkMCgwJDAgMDAwNDAsMDAwLDAoMDgwPDA0MDgwNDAwMEAwRDA8MEAwPDA4MEgwTDBEMEgwRDBAMFAwTDBIMFAwVDBMMFgwXDBUMFgyzAxcMFgwVDBQMFgy0A7MDGAwFDBkMGAwCDAUMGgwGDAIMGgwCDBgMGwwIDAYMGwwGDBoMHAwKDAgMHAwIDBsMHQwMDAoMHQwKDBwMHgwODAwMHgwMDB0MHwwQDA4MHwwODB4MIAwQDB8MIAwSDBAMIQwUDBIMIQwSDCAMIgy1A7QDIgwUDCEMIgy0AxYMIgwWDBQMIwwZDCQMIwwYDBkMJQwYDCMMJQwaDBgMJgwaDCUMJgwbDBoMJwwbDCYMJwwcDBsMKAwdDBwMKAwcDCcMKQweDB0MKQwdDCgMKgwfDB4MKgweDCkMKwwgDB8MKwwfDCoMLAwhDCAMLAwgDCsMLQwhDCwMLQy2A7UDLQwiDCEMLQy1AyIMLgwkDC8MLgwjDCQMMAwlDCMMMAwjDC4MMQwmDCUMMQwlDDAMMgwmDDEMMgwnDCYMMwwoDCcMMwwpDCgMMwwnDDIMNAwpDDMMNQwqDCkMNQwpDDQMNgwrDCoMNgwqDDUMNwwsDCsMNwwrDDYMOAyyA7YDOAy2Ay0MOAwtDCwMOAwsDDcMOQwvDDoMOQwuDC8MOwwwDC4MOwwuDDkMPAwxDDAMPAwwDDsMPQwxDDwMPQwyDDEMPgwyDD0MPgwzDDIMPwwzDD4MPww0DDMMQAw0DD8MQAw1DDQMQQw1DEAMQQw2DDUMQgw3DDYMQgw2DEEMQww4DDcMQww3DEIMQwy3A7IDQwyyAzgMRAw6DEUMRAw5DDoMRgw5DEQMRgw8DDsMRgw7DDkMRww8DEYMSAw9DDwMSAw8DEcMSQw+DD0MSQw9DEgMSgw/DD4MSgxADD8MSgw+DEkMSwxADEoMTAxADEsMTAxBDEAMTQxCDEEMTQxBDEwMTgy3A0MMTgy4A7cDTgxCDE0MTgxDDEIMTwxFDFAMTwxEDEUMUQxEDE8MUQxGDEQMUgxHDEYMUgxGDFEMUwxIDEcMUwxHDFIMVAxJDEgMVAxIDFMMVQxKDEkMVQxJDFQMVgxLDEoMVgxKDFUMVwxMDEsMVwxLDFYMWAxNDEwMWAxMDFcMWQy4A04MWQy5A7gDWQy6A7kDWQxNDFgMWQxODE0MWgxQDFsMWgxRDE8MWgxPDFAMXAxRDFoMXAxSDFEMXQxSDFwMXgxSDF0MXgxTDFIMXwxUDFMMXwxTDF4MYAxUDF8MYAxVDFQMYQxVDGAMYQxWDFUMYgxWDGEMYgxXDFYMYwxXDGIMYwxYDFcMYwxZDFgMZAxZDGMMZAy6A1kMZQxbDGYMZQxaDFsMZwxaDGUMZwxcDFoMaAxcDGcMaAxdDFwMaAxeDF0MaQxeDGgMagxeDGkMagxfDF4MawxgDF8MawxfDGoMbAxhDGAMbAxgDGsMbQxiDGEMbQxhDGwMbgxjDGIMbgxiDG0MbwxkDGMMbwy6A2QMbwy8A7oDbwy7A7wDbwxjDG4McAxlDGYMcAxmDHEMcAxxDPgLcAz4C/cLcAxnDGUMcgxnDHAMcgxwDPcLcgz3C/kLcgz5C/oLcwxnDHIMcwxoDGcMcwxyDPoLdAz6C/sLdAz7C/wLdAxpDGgMdAxoDHMMdAxzDPoLdQxrDGoMdQxpDHQMdQx0DPwLdQxqDGkMdgz8C/0Ldgz9C/4Ldgx1DPwLdgxrDHUMdwxrDHYMdwz+C/8LdwxsDGsMdwx2DP4LeAxtDGwMeAx3DP8LeAxsDHcMeQz/CwAMeQwADAEMeQxuDG0MeQxtDHgMeQxvDG4MeQx4DP8LegwBDL0Degy9A7sDegy7A28Megx5DAEMegxvDHkMewx8DH0Mewx+DHwMfwx+DHsMfwyADH4MAwyADH8MfgyBDHwMfgyCDIEMgAyCDH4MgAyDDIIMAwyDDIAMhAx/DHsMAwyEDAQMAwx/DIQMhQyGDIEMhQyHDIYMiAyHDIUMiAyJDIcMBwyJDIgMggyFDIEMgwyFDIIMgwyIDIUMBwyDDAMMBwyIDIMMigyLDIYMigyMDIsMjQyMDIoMjQyODIwMCQyODI0MhwyKDIYMiQyKDIcMiQyNDIoMCQyJDAcMCQyNDIkMjwyQDIsMjwyRDJAMkgyRDI8MkgyTDJEMCwyTDJIMjAyPDIsMjgyPDIwMjgySDI8MCwyODAkMCwySDI4MlAyVDJAMlAyWDJUMlwyWDJQMlwyYDJYMDQyYDJcMkQyUDJAMkwyUDJEMkwyXDJQMDQyTDAsMDQyXDJMMmQyaDJUMmQybDJoMnAybDJkMnAydDJsMDwydDJwMlgyZDJUMmAyZDJYMmAycDJkMDwyYDA0MDwycDJgMngyfDJoMngygDJ8MoQygDJ4MoQyiDKAMEQyiDKEMmwyeDJoMnQyeDJsMnQyhDJ4MEQydDA8MEQyhDJ0MoAyjDJ8MogyjDKAMogykDKMMEwyiDBEMEwykDKIMowylDJ8MowymDKUMpwymDKMMpwyoDKYMFQyoDKcMpgypDKUMpgyqDKkMqAyqDKYMqAyrDKoMFQyrDKgMpAynDKMMFQykDBMMFQynDKQMqgysDKkMqwysDKoMqwytDKwMFwyrDBUMFwytDKsMrAygA6kMrAzPA6ADrgzPA6wMrgzQA88DswPQA64MrQyuDKwMswOtDBcMswOuDK0MrwycA5EDsAycA68MsAyeA5wDoAOwDKkMoAOeA7AMsQyyDLMMswy0DLUMswyyDLQMtQy2DLcMtQy0DLYMsQy4DLkMsQyzDLgMuAy1DLoMuAyzDLUMugy1DLcMuwy8DL0MvQy+DL8MvQy8DL4MvwzADLYMvwy+DMAMuwyyDLEMuwy9DLIMsgy/DLQMsgy9DL8MtAy/DLYMwQzCDMMMwwzEDMUMwwzCDMQMxQzGDMAMxQzEDMYMwQy8DLsMwQzDDLwMvAzFDL4MvAzDDMUMvgzFDMAMxwzIDMkMyQzKDMsMyQzIDMoMywzMDMYMywzKDMwMxwzCDMEMxwzJDMIMwgzLDMQMwgzJDMsMxAzLDMYMzQzODM8MzwzQDNEMzwzODNAM0QzSDMwM0QzQDNIMzQzIDMcMzQzPDMgMyAzRDMoMyAzPDNEMygzRDMwM0wzUDNUM1QzWDNcM1QzUDNYM1wzYDNIM1wzWDNgM0wzODM0M0wzVDM4MzgzXDNAMzgzVDNcM0AzXDNIM2QzaDNsM2wzcDN0M2wzaDNwM3QzeDNgM3QzcDN4M2QzUDNMM2QzbDNQM1AzdDNYM1AzbDN0M1gzdDNgM3wzgDOEM4QziDOMM4QzgDOIM4wzkDN4M4wziDOQM3wzaDNkM3wzhDNoM2gzjDNwM2gzhDOMM3AzjDN4M5QzmDOcM5wzoDOkM5wzmDOgM6QzqDOQM6QzoDOoM5QzgDN8M5QznDOAM4AzpDOIM4AznDOkM4gzpDOQM6wzsDO0M7QzuDO8M7QzsDO4M7wzwDOoM7wzuDPAM6wzxDOwM7AzyDO4M7AzxDPIM7gyKAvAM7gzyDIoC6wyHAvEM6wxRAocC8QyJAvIM8QyHAokC8gyJAooC6wzmDOUM6wztDOYM5gzvDOgM5gztDO8M6AzvDOoM8wz0DPUM8wz2DPQM9Az2DLkM8wz3DPYM9gyxDLkM9gz3DLEM+Az5DPoM+gy7DLEM+gz5DLsM+Az3DPMM+Az6DPcM9wz6DLEM+wz8DP0M/QzBDLsM/Qz8DMEM+wz5DPgM+wz9DPkM+Qz9DLsM/gz8DPsM/gz/DPwM/Az/DMEM/gwADf8M/wzHDMEM/wwADccMAQ0CDQMNAw3NDMcMAw0CDc0MBA0ADf4MBA0DDQANBA0BDQMNAA0DDccMBQ0GDQENAQ0HDQINAQ0GDQcNAg0HDc0MBQ0IDQYNBg0JDQcNBg0IDQkNBw3TDM0MBw0JDdMMCg0IDQUNCg0LDQgNCA0MDQkNCA0LDQwNCQ0MDdMMCw0NDQwNDA3ZDNMMDA0NDdkMDg0LDQoNDg0PDQsNCw0QDQ0NCw0PDRANDQ0QDdkMDg0RDQ8NDw0SDRANDw0RDRINEA3fDNkMEA0SDd8MEw0RDQ4NEw0UDRENEQ0VDRINEQ0UDRUNEg0VDd8MEw0WDRQNFA0XDRUNFA0WDRcNFQ3lDN8MFQ0XDeUMGA0WDRMNGA0ZDRYNFg0aDRcNFg0ZDRoNFw0aDeUMGA1OAhsNGA05Ak4CGw1QAhwNGw1OAlACHA1QAlECGA0bDR0NHQ0cDR4NHQ0bDRwNHg1RAusMHg0cDVECGA0dDRkNGQ0eDRoNGQ0dDR4NGg3rDOUMGg0eDesMHw0gDSENIQ0iDSMNIQ0gDSINIw3zDPUMIw0iDfMMHw0kDSUNHw0hDSQNJA0hDSMNJg0gDR8NJg0nDSANIA0oDSINIA0nDSgNIg0oDfMMJg0pDScNJw0qDSgNJw0pDSoNKA34DPMMKA0qDfgMKw0pDSYNKw0sDSkNKQ0tDSoNKQ0sDS0NKg0tDfgMKw0uDSwNLA0vDS0NLA0uDS8NLQ37DPgMLQ0vDfsMMA0uDSsNMA0xDS4NLg0xDS8NMA0yDTENMQ0zDS8NMQ0yDTMNLw3+DPsMLw0zDf4MNA0yDTANNA01DTINMg01DTMNNA02DTUNNQ0EDTMNNQ0BDQQNNQ02DQENMw0EDf4MNw02DTQNNw04DTYNNg04DQENNw05DTgNOA0FDQENOA05DQUNOg07DTwNPA0KDQUNPA07DQoNOg05DTcNOg08DTkNOQ08DQUNPQ07DToNPQ0+DTsNOw0+DQoNPQ0/DT4NPg0ODQoNPg0/DQ4NQA1BDUINQg0TDQ4NQg1BDRMNQA0/DT0NQA1CDT8NPw1CDQ4NQw1BDUANQw1EDUENQQ1EDRMNQw04AkUNQw0jAjgCRQ04AjkCQw1FDUYNRg05AhgNRg1FDTkCQw1GDUQNRA0YDRMNRA1GDRgNRw1IDUkNRw1KDUgNSA1KDSUNRw1LDUoNSg0fDSUNSg1LDR8NTA1LDUcNTA1NDUsNSw1NDR8NTA1ODU0NTQ0mDR8NTQ1ODSYNTw1ODUwNTw1QDU4NTg1QDSYNTw1RDVANUA0rDSYNUA1RDSsNUg1RDU8NUg1TDVENUQ1TDSsNUg1UDVMNUw0wDSsNUw1UDTANVQ1UDVINVQ1WDVQNVA1WDTANVQ1XDVYNVg00DTANVg1XDTQNWA1ZDVUNVQ1aDVcNVQ1ZDVoNVw1aDTQNWA1bDVkNWQ1cDVoNWQ1bDVwNWg03DTQNWg1cDTcNXQ1eDV8NXw1gDWENXw1eDWANYQ06DTcNYQ1gDToNXQ1bDVgNXQ1fDVsNWw1hDVwNWw1fDWENXA1hDTcNYg1jDWQNZA1lDWYNZA1jDWUNZg09DToNZg1lDT0NYg1eDV0NYg1kDV4NXg1mDWANXg1kDWYNYA1mDToNZw1oDWkNaQ1qDWsNaQ1oDWoNaw1ADT0Naw1qDUANZw1jDWINZw1pDWMNYw1rDWUNYw1pDWsNZQ1rDT0NbA1tDW4Nbg1vDXANbg1tDW8NcA1DDUANcA1vDUMNbA1xDW0NbQ1yDW8NbQ1xDXINbw0jAkMNbw1yDSMCbA1oDWcNbA1uDWgNaA1wDWoNaA1uDXANag1wDUANbA0gAnENbA0BAiACcQ0iAnINcQ0gAiICcg0iAiMCcw10DXUNcw12DXQNdA13DXgNdA12DXcNeA13DUkNcw15DXYNdg16DXcNdg15DXoNdw1HDUkNdw16DUcNew18DX0NfQ1+DX8NfQ18DX4Nfw1MDUcNfw1+DUwNew15DXMNew19DXkNeQ1/DXoNeQ19DX8Neg1/DUcNgA2BDYINgg2DDX4Ngg2BDYMNfg1PDUwNfg2DDU8NgA18DXsNgA2CDXwNfA2CDX4NhA2FDYYNhg2HDYgNhg2FDYcNiA1SDU8NiA2HDVINhA2BDYANhA2GDYENgQ2IDYMNgQ2GDYgNgw2IDU8NiQ2FDYQNiQ2KDYUNhQ2KDYcNiQ2LDYoNig1VDYcNig2LDVUNhw1VDVINjA2NDY4Njg1YDVUNjg2NDVgNjA2LDYkNjA2ODYsNiw2ODVUNjw2QDZENkQ1dDVgNkQ2QDV0Njw2NDYwNjw2RDY0NjQ2RDVgNkg2TDZQNlA1iDV0NlA2TDWINkg2QDY8Nkg2UDZANkA2UDV0NlQ2WDZcNlw1nDWINlw2WDWcNlQ2TDZINlQ2XDZMNkw2XDWINmA2ZDZoNmg1sDWcNmg2ZDWwNmA2bDZkNmQ0BAmwNmQ2bDQECmA0CApsNmA3tAQICmw0CAgECmA2WDZUNmA2aDZYNlg2aDWcNnA2dDZ4Nng1zDXUNng2dDXMNnA2fDaANnA2eDZ8Nnw2eDXUNoQ2iDaMNnA2iDaENnA2gDaINpA2lDaYNpg17DXMNpg2lDXsNpA2dDZwNpA2mDZ0NnQ2mDXMNpw2oDakNqQ2ADXsNqQ2oDYANpw2lDaQNpw2pDaUNpQ2pDXsNqg2oDacNqg2rDagNqA2rDYANqg2sDasNqw2EDYANqw2sDYQNrQ2uDa8Nrw2JDYQNrw2uDYkNrQ2sDaoNrQ2vDawNrA2vDYQNsA2xDbINsg2MDYkNsg2xDYwNsA2uDa0NsA2yDa4Nrg2yDYkNsw20DbUNtQ2PDYwNtQ20DY8Nsw2xDbANsw21DbENsQ21DYwNtg23DbgNuA2SDY8NuA23DZINtg20DbMNtg24DbQNtA24DY8NuQ26DbsNuw2VDZINuw26DZUNuQ23DbYNuQ27DbcNtw27DZINvA3sAb0NvA3jAewBvQ3sAe0BvA29Db4Nvg3tAZgNvg29De0BvA2+Db8Nvw2YDZUNvw2+DZgNvA26DbkNvA2/DboNug2/DZUNwA2hDaMNwA3BDaENoQ3BDZwNwg3DDcQNxA2kDZwNxA3DDaQNwg3BDcANwg3EDcENwQ3EDZwNxQ3DDcINxQ3GDcMNww3GDaQNxQ3HDcgNyA2qDacNyA3HDaoNxQ3IDcYNxg2nDaQNxg3IDacNyQ3HDcUNyQ3KDccNxw3KDaoNyw3KDckNyw3MDcoNyg3MDaoNyw3NDcwNzA2tDaoNzA3NDa0Nyw3ODc0NzQ2wDa0NzQ3ODbANzw3ODcsNzw3QDc4Nzg3QDbAN0Q3QDc8N0Q3SDdAN0A3SDbAN0Q3TDdIN0g2zDbAN0g3TDbMN0Q3UDdMN0w22DbMN0w3UDbYN1Q3UDdEN1Q3WDdQN1A3WDbYN1w3YDdkN2Q28DbkN2Q3YDbwN1w3WDdUN1w3aDdYN1g3aDbYN1w3ZDdoN2g25DbYN2g3ZDbkN2w3YDdcN2w3cDdgN2A3cDbwN2w0ZAt0N2w0YAhkC3Q0ZAuMB2w3dDdwN3A3jAbwN3A3dDeMB3g2jDd8N4A3hDeIN3g3hDeAN3g3fDeEN3g3ADaMN4w3CDcAN4w3ADd4N5A3lDeYN5g3FDcIN5g3lDcUN5A3mDecN5w3CDeMN5w3mDcIN6A3pDeoN6g3JDcUN6g3pDckN6A3lDeQN6A3qDeUN5Q3qDcUN6w3sDe0N7Q3LDckN7Q3sDcsN6w3pDegN6w3tDekN6Q3tDckN7g3vDfAN8A3PDcsN8A3vDc8N7g3sDesN7g3wDewN7A3wDcsN8Q3vDe4N8Q3yDe8N7w3yDc8N8Q3zDfIN8g3RDc8N8g3zDdEN9A3zDfEN9A31DfMN8w31DdEN9A32DfUN9Q3VDdEN9Q32DdUN9w32DfQN9w34DfYN9g34DdUN9w35DfgN+A3XDdUN+A35DdcN+g35DfcN+g37DfkN+Q37DdcN+g38Df0N/Q0YAtsN/Q38DRgC+g0vAvwN+g0uAi8C/A0vAhgC+g39DfsN+w3bDdcN+w39DdsN/g3gDeIN/g3/DeAN4A3/Dd4NAA4BDgIOAg7jDd4NAg4BDuMNAA7/Df4NAA4CDv8N/w0CDt4NAA7nDQEOAA7kDecNAQ7nDeMNAw7kDQAOBA7oDeQNBA7rDegNBA7kDQMOBQ7rDQQOBg7uDesNBg7rDQUOBw7xDe4NBw7uDQYOCA70DfENCA7xDQcOCQ73DfQNCQ70DQgORAIKDkMCCw5EAi4CCw4KDkQCCw76DfcNCw4uAvoNCw73DQkODA7+DeINDA7iDQ0ODg4ADv4NDg4DDgAODg7+DQwODw4DDg4OEA4EDgMOEA4FDgQOEA4DDg8OEQ4FDhAOEg4FDhEOEg4GDgUOEw4GDhIOEw4HDgYOEw4IDgcOFA4VDhYOFg4IDhMOFg4VDggOFw4VDhQOFw4YDhUOFQ4YDggOFw4ZDhgOGA4JDggOGA4ZDgkOGg4ZDhcOGg4bDhkOGQ4bDgkOGg5yAkMCGg4KDhwOGg5DAgoOHA4KDgsOGg4cDhsOGw4LDgkOGw4cDgsOHQ4NDh4OHQ4MDg0OHQ4ODgwOHw4ODh0OIA4ODh8OIA4PDg4OIQ4QDg8OIQ4PDiAOIg4QDiEOIg4RDhAOIw4RDiIOIw4SDhEOJA4TDhIOJA4SDiMOJQ4WDiYOJQ4UDhYOJg4WDhMOJQ4mDicOJw4TDiQOJw4mDhMOKA4XDhQOKA4UDiUOKQ4aDhcOKQ5yAhoOKQ4XDigOKQ6sAnICKg4eDisOKg4dDh4OLA4fDh0OLA4dDioOLQ4gDh8OLQ4fDiwOLg4hDiAOLg4gDi0OLw4iDiEOLw4hDi4OMA4jDiIOMA4iDi8OMQ4kDiMOMQ4jDjAOJw4yDiUOMw4nDiQOMw4yDicOMw4kDjEONA4oDiUONA41DigONg41DjQOMg40DiUONg4yDjMONg40DjIONw4pDigONw44DikOOQ44DjcOOA6sAikOOA46DqwCOQ46DjgOOg72AqwCOg47DvYCOQ47DjoONQ43DigOOQ41DjYOOQ43DjUOPA49DisOPg48Dj8OPg49DjwOPQ4qDisOPQ5ADioOPg5ADj0OQA5BDioOQg5ADj4OQg5BDkAOQQ4sDioOQQ5DDiwOQg5DDkEORA4tDiwORA5DDkUORA4sDkMORQ5DDkIORg4uDi0ORg4tDkQORw4vDi4ORw4uDkYOSA4wDi8OSA4xDjAOSA4vDkcOSQ4xDkgOSg4zDjEOSg4xDkkOSw4zDkoOSw42DjMOTA42DksOTQ4AA/YCTA4AA00OTA4CAwADTA4NAwIDTA5ODg0DDQNODg8DOw5NDvYCTA47DjkOTA5NDjsOTA45DjYOTw4/DlAOTw4+Dj8OTw5CDj4OUQ5CDk8OUg5CDlEORQ5TDkQOUg5FDkIOUg5TDkUOUw5UDkQOVQ5TDlIOVQ5UDlMOVA5GDkQOVA5WDkYOVQ5WDlQOVg5HDkYOVg5XDkcOVQ5XDlYOVw5YDkcOWQ5XDlUOWQ5YDlcOWA5aDkcOWw5YDlkOWw5aDlgOWg5IDkcOWg5cDkgOWw5cDloOXQ5JDkgOXQ5eDkkOXw5eDl0OXg5KDkkOXg5gDkoOXw5gDl4OXA5dDkgOXw5cDlsOXw5dDlwOYA5hDkoOYg5gDl8OYg5hDmAOYw5LDkoOYw5kDksOZQ5kDmMOYQ5jDkoOZQ5hDmIOZQ5jDmEOZg5MDksOZg5nDkwOaA5nDmYOZA5mDksOaA5kDmUOaA5mDmQOZw5ODkwOaA5ODmcOaA4PA04OaQ5qDlAOaw5pDmwOaw5qDmkOag5PDlAOag5tDk8Oaw5tDmoObg5RDk8Obg5vDlEOcA5vDm4ObQ5uDk8OcA5tDmsOcA5uDm0OcQ5SDlEOcQ5yDlIOcw5yDnEObw5xDlEOcw5vDnAOcw5xDm8OdA5VDlIOdA51DlUOdg51DnQOcg50DlIOdg5yDnMOdg50DnIOdw5ZDlUOdw54DlkOeQ54DncOdQ53DlUOeQ51DnYOeQ53DnUOeg5bDlkOeg57DlsOfA57DnoOeA56DlkOfA54DnkOfA56DngOfQ5fDlsOfQ5+Dl8Ofw5+Dn0Oew59DlsOfw57DnwOfw59DnsOgA5iDl8OgA6BDmIOgg6BDoAOfg6ADl8Ogg5+Dn8Ogg6ADn4Ogw5lDmIOgw6EDmUOhQ6EDoMOgQ6DDmIOhQ6BDoIOhQ6DDoEOhg5oDmUOhg6HDmgOiA6HDoYOhw4PA2gOhw6JDg8DiA6JDocOiQ48Aw8DiA48A4kOiA4+AzwDhA6GDmUOiA6EDoUOiA6GDoQOig6LDmwOjA6KDo0OjA6LDooOiw5rDmwOiw6ODmsOjA6ODosOjg6PDmsOkA6ODowOkA6PDo4Ojw5wDmsOjw6RDnAOkA6RDo8Okg5zDnAOkg6TDnMOlA6TDpIOkQ6SDnAOlA6RDpAOlA6SDpEOlQ52DnMOlQ6WDnYOlw6WDpUOkw6VDnMOlw6TDpQOlw6VDpMOmA55DnYOmA6ZDnkOmg6ZDpgOlg6YDnYOmg6WDpcOmg6YDpYOmw58DnkOmw6cDnwOnQ6cDpsOmQ6bDnkOnQ6ZDpoOnQ6bDpkOng5/DnwOng6fDn8OoA6fDp4OnA6eDnwOoA6cDp0OoA6eDpwOoQ6CDn8OoQ6iDoIOow6iDqEOog6FDoIOog6kDoUOow6kDqIOnw6hDn8Oow6fDqAOow6hDp8OpA6lDoUOpg6kDqMOpg6lDqQOpw5VAz4DqA5VA6cOqA5XA1UDqA5gA1cDqA6pDmADYAOpDmIDqg4+A4gOqg6nDj4DqA6nDqoOqw6IDoUOqw6qDogOqA6qDqsOpQ6rDoUOqA6lDqYOqA6rDqUOrA6tDo0Org6tDqwOrg6vDq0OsA6uDrEOsA6vDq4OrQ6MDo0OrQ6yDowOrw6yDq0Orw6zDrIOsA6zDq8OtA6QDowOtA61DpAOtg61DrQOtg63DrUOuA63DrYOsg60DowOsw60DrIOsw62DrQOuA6zDrAOuA62DrMOtQ65DpAOtw65DrUOtw66DrkOuw63DrgOuw66DrcOuQ6UDpAOuQ68DpQOug68DrkOvA69DpQOug69DrwOug6+Dr0Ovw66DrsOvw6+DroOwA6aDpcOwA7BDpoOwg7BDsAOvQ6XDpQOvQ7ADpcOvg7ADr0Ovg7CDsAOvw7CDr4OwQ7DDpoOxA7CDsUOxA7BDsIOxA7DDsEOxQ7CDr8Oww6dDpoOww7GDp0OxA7GDsMOxg7HDp0OyA7GDsQOyA7HDsYOxw7JDp0Oyg7HDsgOyg7JDscOyQ6gDp0OyQ7LDqAOyg7LDskOyw7MDqAOzQ7LDsoOzQ7MDssOzA6jDqAOzA7ODqMOzQ7ODswOzg7PDqMO0A7ODs0O0A7PDs4Ozw6mDqMOzw7RDqYO0A7RDs8O0Q7SDqYO0w7RDtAO0w7SDtEO1A6pDqgO0w6pDtQO0w5iA6kO0g6oDqYO0g7UDqgO0w7UDtIO1Q7WDrEO1w7VDtgO1w7WDtUO1w7ZDtoO1w7YDtkO2g7bDtwO2g7ZDtsO3A7bDt0O3g64DrAO3g7fDrgO1w7fDt4O1g6wDrEO1g7eDrAO1w7eDtYO3w7gDrgO4Q7fDtcO4Q7gDt8O4A7iDrgO4w7gDuEO4w7iDuAO4g67DrgO4g7kDrsO4w7kDuIO5Q6/DrsO5Q7mDr8O5w7mDuUO5A7lDrsO5w7kDuMO5w7lDuQO6A7FDr8O6A7EDsUO6A7pDsQO6g7pDugO5g7oDr8O6g7mDucO6g7oDuYOxA7rDsgO7A7rDsQO7A7tDusO7g7tDuwO6Q7sDsQO7g7pDuoO7g7sDukO6w7KDsgO6w7vDsoO8A7vDusO8A7xDu8O8g7xDvAO7Q7wDusO8g7tDu4O8g7wDu0O7w7zDsoO8Q7zDu8O8Q70DvMO9Q7xDvIO9Q70DvEO8w7NDsoO8w72Ds0O9A72DvMO9A73DvYO9Q73DvQO+A7QDs0O+A75DtAO+g75DvgO+g77DvkO/A77DvoO9g74Ds0O9w74DvYO9w76DvgO/A73DvUO/A76DvcO/Q7TDtAO/Q7+DtMO/w7+Dv0O/w4AD/4OAQ8AD/8O/g5iA9MO/g4CD2IDAA8CD/4OAA8DDwIPAQ8DDwAP+Q79DtAO+w79DvkO+w7/Dv0OAQ/7DvwOAQ//DvsOAg92A2IDAw92AwIPAw94A3YDAQ94AwMPAQ96A3gD2g4ED9cO3A4ED9oO3A4FDwQPBg/cDt0OBg8FD9wOBw/hDtcOBw8ID+EOCQ8IDwcPCQ8KDwgPCw8KDwkPBA8HD9cOBQ8HDwQPBQ8JDwcPCw8FDwYPCw8JDwUPDA/jDuEODA8ND+MODg8NDwwPCA8MD+EOCg8MDwgPCg8ODwwPDw8KDwsPDw8ODwoPEA/nDuMOEA8RD+cOEg8RDxAPDQ8QD+MODg8QDw0PDg8SDxAPEw8ODw8PEw8SDw4PFA/qDucOFA8VD+oOFg8VDxQPEQ8UD+cOFg8SDxcPFg8RDxIPFg8UDxEPFw8SDxMPGA/uDuoOGA8ZD+4OGg8ZDxgPFQ8YD+oOGg8VDxYPGg8YDxUPGw/yDu4OGw8cD/IOHQ8cDxsPGQ8bD+4OHQ8ZDxoPHQ8bDxkPHA8eD/IOHw8cDx0PHw8eDxwPHg/1DvIOHg8gD/UOHw8gDx4PIA8hD/UOIg8gDx8PIg8hDyAPIQ/8DvUOIQ8jD/wOIg8jDyEPIw8kD/wOJQ8jDyIPJQ8kDyMPJA8BD/wOJA8mDwEPJQ8mDyQPJg96AwEPJg8nD3oDJQ8nDyYPJw+CA3oDJQ+CAycPJQ+EA4IDKA8pD90OKg8oDysPKg8pDygPKg8sDy0PKg8rDywPLQ8uDy8PLQ8sDy4PLw8uD30MKg8tDzAPMA8vDzEPMA8tDy8PMQ99DHwMMQ8vD30MKQ8GD90OKQ8yDwYPKg8yDykPMw80DzUPNQ82DzcPNQ80DzYPNw98DIEMNw82D3wMMw81DzgPOA83DzkPOA81DzcPOQ+BDIYMOQ83D4EMOg8LDwYPOg87DwsPMw87DzoPMw8wDzQPMw8qDzAPNA8xDzYPNA8wDzEPNg8xD3wMMg86DwYPMw8yDyoPMw86DzIPPA8PDwsPPA89Dw8PPg89DzwPPg8/D0APQA9BD0IPQA8/D0EPQg+GDIsMQg9BD4YMOw88DwsPPg87DzMPPg88DzsPPg84Dz8PPg8zDzgPPw85D0EPPw84DzkPQQ85D4YMQw9ED0UPRQ9GD0cPRQ9ED0YPRw+LDJAMRw9GD4sMSA8TDw8PSA9JDxMPQw9JD0gPFw9KDxYPSQ8XDxMPSQ9KDxcPSQ9LD0oPQw9LD0kPQw9AD0QPQw8+D0APRA9CD0YPRA9AD0IPRg9CD4sMPQ9IDw8PQw89Dz4PQw9IDz0PSw9MD0oPTQ9LD0MPTQ9MD0sPSg8aDxYPSg9ODxoPTA9OD0oPTA9PD04PTQ9PD0wPTQ9FD1APTQ9DD0UPUA9HD1EPUA9FD0cPUQ9HD5AMTg9SDxoPTw9SD04PTw9TD1IPVA9PD00PVA9TD08PVA9VD1YPVg9XD1gPVg9VD1cPWA+QDJUMWA9XD5AMVA9QD1UPVA9ND1APVQ9RD1cPVQ9QD1EPVw9RD5AMUg9ZDxoPUw9ZD1IPUw9aD1kPWw9TD1QPWw9aD1MPWw9cD10PXQ9eD18PXQ9cD14PXw+VDJoMXw9eD5UMWw9dD2APYA9fD2EPYA9dD18PYQ+aDJ8MYQ9fD5oMWQ8dDxoPWQ9iDx0PWg9iD1kPWg9jD2IPWw9jD1oPWw9WD1wPWw9UD1YPXA9YD14PXA9WD1gPXg9YD5UMYg9kDx0PYw9kD2IPYw9lD2QPZg9jD1sPZg9lD2MPZg9nD2gPaA9pD2oPaA9nD2kPag+fDKUMag9pD58MZA8fDx0PZA9rDx8PZQ9rD2QPZQ9sD2sPZg9sD2UPaw8iDx8Paw9tDyIPbA9tD2sPbA9uD20PZg9uD2wPZg9gD2cPZg9bD2APZw9hD2kPZw9gD2EPaQ9hD58Mbw9oD3APbw9mD2gPcA9qD3EPcA9oD2oPcQ9qD6UMbQ9yDyIPbg9yD20Pbg9zD3IPbw9uD2YPbw9zD24PdA91D3YPdg93D3gPdg91D3cPeA+lDKkMeA93D6UMeQ+NA4QDeg+NA3kPeg+PA40DdA+PA3oPdA+RA48Dew8lDyIPew98DyUPfQ98D3sPfQ9+D3wPdA9+D30PdA9wD3UPdA9vD3APdQ9xD3cPdQ9wD3EPdw9xD6UMfA+EAyUPfA95D4QDfg95D3wPfg96D3kPdA96D34Pcg97DyIPcw97D3IPcw99D3sPdA9zD28PdA99D3MPdA+vDJEDdA92D68Mrwx4D7AMrwx2D3gPsAx4D6kMrAd/D5wHrQd/D6wHrQeAD38PrgeAD60HrgeBD4APrweBD64HrweCD4EPgw+vB6oHgw+CD68Hfw+ED5wHgA+ED38PgA+FD4QPgQ+FD4APgQ+GD4UPgg+GD4EPgg+HD4YPiA+CD4MPiA+HD4IPhA+JD5wHhQ+JD4QPhQ+KD4kPhg+KD4UPhg+LD4oPhw+LD4YPhw+MD4sPjQ+HD4gPjQ+MD4cPiQ+OD5wHig+OD4kPig+PD44Piw+PD4oPiw+QD48PjA+QD4sPjA+RD5APkg+MD40Pkg+RD4wPjg+TD5wHjw+TD44Pjw+UD5MPkA+UD48PkA+VD5QPkQ+VD5APkQ+WD5UPlw+RD5IPlw+WD5EPlA+YD5MPlQ+YD5QPlQ+ZD5gPlg+ZD5UPlg+aD5kPmw+WD5cPmw+aD5YPnA+dD44HnA+eD50Pnw+eD5wPkAecD44Hnw+QB5EHnw+cD5AHoA+hD50PoA+iD6EPow+iD6APng+gD50Pow+eD58Pow+gD54Pow+fD5EHpA+lD6EPpA+mD6UPpw+mD6QPog+kD6EPpw+iD6MPpw+kD6IPpw+jD5EHqA+pD6UPqA+qD6kPqw+qD6gPpg+oD6UPqw+mD6cPqw+oD6YPrA+tD6kPrA+uD60Prw+uD6wPqg+sD6kPrw+qD6sPrw+sD6oPsA+xD60PsA+yD7EPsw+yD7APrg+wD60Psw+uD68Psw+wD64PtA+1D7EPtA+2D7UPtw+2D7QPsg+0D7EPtw+yD7MPtw+0D7IPuA+5D7UPuA+6D7kPuw+6D7gPtg+4D7UPuw+2D7cPuw+4D7YPvA+9D7kPvA++D70Pvw++D7wPug+8D7kPvw+6D7sPvw+8D7oPvg/AD70PwQ++D78PwQ/AD74Pwg/DD70Pwg/ED8MPxQ/ED8IPxA+cAcMPxA/GD5wBxQ/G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EE0Q8gFOEPQB8gFNEE4Q9AFOEPcBRhDFD8EPTxDFD0YQTxBVEMUPUBBVEE8QUBBWEFUQURBWEFAQURBXEFYQShBXEFEQVRDHD8UPVRDPAccPVRBSEM8BVhBSEFUQVhBTEFIQVxBTEFYQVxBUEFMQShBUEFcQtgxYEFkQWRBaEFsQWRBYEFoQWxBcEF0QWxBaEFwQtgxeELcMtgxZEF4QXhBbEF8QXhBZEFsQXxBbEF0QwAxgEGEQYRBiEGMQYRBgEGIQYxBkEFwQYxBiEGQQYBBlEGIQYhBmEGQQYhBlEGYQwAxYELYMwAxhEFgQWBBjEFoQWBBhEGMQWhBjEFwQxgxgEMAMxgxnEGAQYBBoEGUQYBBnEGgQZRBoEGYQzAxpEGoQahBrEGwQahBpEGsQbBBtEGYQbBBrEG0QaRBuEGsQaxBvEG0QaxBuEG8QzAxnEMYMzAxqEGcQZxBsEGgQZxBqEGwQaBBsEGYQ0gxpEMwM0gxwEGkQaRBxEG4QaRBwEHEQbhBxEG8Q2AxyEHMQcxB0EHUQcxByEHQQdRB2EG8QdRB0EHYQ2AxwENIM2AxzEHAQcBB1EHEQcBBzEHUQcRB1EG8Q3gx3EHgQeBB5EHoQeBB3EHkQehB7EHYQehB5EHsQ3gxyENgM3gx4EHIQchB6EHQQchB4EHoQdBB6EHYQfBB9EH4QfhB/EHsQfhB9EH8QfRCAEH8Q5Ax3EN4M5Ax8EHcQdxB+EHkQdxB8EH4QeRB+EHsQ6gx8EOQM6gyBEHwQfBCCEH0QfBCBEIIQfRCCEIAQ8AyDEIQQhBCFEIYQhBCDEIUQhhCHEIAQhhCFEIcQgxCIEIUQhRCkA4cQhRCIEKQD8AyBEOoM8AyEEIEQgRCGEIIQgRCEEIYQghCGEIAQigKDEPAMigKlA4MQgxCmA4gQgxClA6YDiBCmA6QDiRCKEIsQiRCMEIoQjRCMEIkQjRCOEIwQjxCOEI0QjxCQEI4QkRCQEI8QkRCSEJAQkxCSEJEQkxCUEJIQlRCUEJMQlRCWEJQQlxCWEJUQlxCYEJYQmRCYEJcQmRCaEJgQmxCaEJkQmxCcEJoQnRCcEJsQnRCeEJwQnxCeEJ0QnxCgEJ4QoRCgEJ8QoRCiEKAQoxCiEKEQoxCkEKIQpRCkEKMQpRCmEKQQpxCmEKUQqBCpEIoQqBCqEKkQqxCqEKgQqxCsEKoQrRCsEKsQrRCuEKwQrxCuEK0QrxCwEK4QsRCwEK8QsRCyELAQsxCyELEQsxC0ELIQtRC0ELMQtRC2ELQQtxC2ELUQtxC4ELYQuRC4ELcQuRC6ELgQuxC6ELkQuxC8ELoQvRC8ELsQvRC+ELwQvxC+EL0QvxDAEL4QwRDAEL8QwRDCEMAQwxDCEMEQwxDEEMIQxRDEEMMQjBCoEIoQjhCoEIwQjhCrEKgQkBCrEI4QkBCtEKsQkhCtEJAQkhCvEK0QlBCvEJIQlBCxEK8QlhCxEJQQlhCzELEQmBCzEJYQmBC1ELMQmhC1EJgQmhC3ELUQnBC3EJoQnBC5ELcQnhC5EJwQnhC7ELkQoBC7EJ4QoBC9ELsQohC9EKAQohC/EL0QpBC/EKIQpBDBEL8QphDBEKQQphDDEMEQxRCmEKcQxRDDEKYQqhDGEKkQqhDHEMYQyBDHEKoQyBDJEMcQyhDJEMgQyhDLEMkQzBDLEMoQzBDNEMsQzhDNEMwQzhDPEM0Q0BDPEM4Q0BDREM8Q0hDRENAQ0hDTENEQ1BDTENIQ1BDVENMQ1hDVENQQ1hDXENUQ2BDXENYQ2BDZENcQ2hDZENgQ2hDbENkQ3BDbENoQ3BDdENsQ3hDdENwQ3hDfEN0Q4BDfEN4Q4BDhEN8Q4hDhEOAQrBDIEKoQrhDIEKwQrhDKEMgQsBDKEK4QsBDMEMoQshDMELAQshDOEMwQtBDOELIQtBDQEM4QthDQELQQthDSENAQuBDSELYQuBDUENIQuhDUELgQuhDWENQQvBDWELoQvBDYENYQvhDYELwQvhDaENgQwBDaEL4QwBDcENoQwhDcEMAQwhDeENwQxBDeEMIQxBDgEN4Q4hDEEMUQ4hDgEMQQxxDjEMYQxxDkEOMQyRDkEMcQyRDlEOQQ5hDlEMkQ5hDnEOUQ6BDnEOYQ6BDpEOcQ6hDpEOgQ6hDrEOkQ7BDrEOoQ7BDtEOsQ7hDtEOwQ7hDvEO0Q8BDvEO4Q8BDxEO8Q8hDxEPAQ8hDzEPEQ9BDzEPIQ9BD1EPMQ9hD1EPQQ9hD3EPUQ+BD3EPYQ+BD5EPcQ+hD5EPgQ+hD7EPkQ/BD7EPoQ/BD9EPsQ/hD9EPwQyxDmEMkQzRDmEMsQzRDoEOYQzxDoEM0QzxDqEOgQ0RDqEM8Q0RDsEOoQ0xDsENEQ0xDuEOwQ1RDuENMQ1RDwEO4Q1xDwENUQ1xDyEPAQ2RDyENcQ2RD0EPIQ2xD0ENkQ2xD2EPQQ3RD2ENsQ3RD4EPYQ3xD4EN0Q3xD6EPgQ4RD6EN8Q4RD8EPoQ/hDhEOIQ/hD8EOEQ5BD/EOMQ5BAAEf8QAREAEeQQARECEQARAxECEQERAxEEEQIRBREEEQMRBREGEQQRBxEGEQURBxEIEQYRCREIEQcRCREKEQgRCxEKEQkRCxEMEQoRDREMEQsRDREOEQwRDxEOEQ0RDxEQEQ4REREQEQ8RERESERARExESERERExEUERIRFREUERMRFREWERQRFxEWERURFxEYERYRGREYERcRGREaERgRGxEaERkR5RABEeQQ5xABEeUQ5xADEQER6RADEecQ6RAFEQMR6xAFEekQ6xAHEQUR7RAHEesQ7RAJEQcR7xAJEe0Q7xALEQkR8RALEe8Q8RANEQsR8xANEfEQ8xAPEQ0R9RAPEfMQ9RAREQ8R9xAREfUQ9xATERER+RATEfcQ+RAVERMR+xAVEfkQ+xAXERUR/RAXEfsQ/RAZERcRGxH9EP4QGxEZEf0QHBEdEf8QHBEeER0RHxEeERwRHxEgER4RIREgER8RIREiESARIxEiESERIxEkESIRJREkESMRJREmESQRJxEmESURJxEoESYRKREoEScRKREqESgRKxEqESkRKxEsESoRLREsESsRLREuESwRLxEuES0RLxEwES4RMREwES8RMREyETARMxEyETERMxE0ETIRNRE0ETMRNRE2ETQRNxE2ETURNxE4ETYRORE4ETcRABEcEf8QAhEcEQARAhEfERwRBBEfEQIRBBEhER8RBhEhEQQRBhEjESERCBEjEQYRCBElESMRChElEQgRChEnESURDBEnEQoRDBEpEScRDhEpEQwRDhErESkREBErEQ4REBEtESsREhEtERAREhEvES0RFBEvERIRFBExES8RFhExERQRFhEzETERGBEzERYRGBE1ETMRGhE1ERgRGhE3ETUROREaERsRORE3ERoRHhE6ER0RHhE7EToRIBE7ER4RIBE8ETsRPRE8ESARPRE+ETwRPxE+ET0RPxFAET4RQRFAET8RQRFCEUARQxFCEUERQxFEEUIRRRFEEUMRRRFGEUQRRxFGEUURRxFIEUYRSRFIEUcRSRFKEUgRSxFKEUkRSxFMEUoRTRFMEUsRTRFOEUwRTxFOEU0RTxFQEU4RURFQEU8RURFSEVARUxFSEVERUxFUEVIRVRFUEVMRIhE9ESARJBE9ESIRJBE/ET0RJhE/ESQRJhFBET8RKBFBESYRKBFDEUERKhFDESgRKhFFEUMRLBFFESoRLBFHEUURLhFHESwRLhFJEUcRMBFJES4RMBFLEUkRMhFLETARMhFNEUsRNBFNETIRNBFPEU0RNhFPETQRNhFREU8ROBFRETYROBFTEVERVRE4ETkRVRFTETgRVhFXEToRVhFYEVcRWRFYEVYRWRFaEVgRWxFaEVkRWxFcEVoRXRFcEVsRXRFeEVwRXxFeEV0RXxFgEV4RYRFgEV8RYRFiEWARYxFiEWERYxFkEWIRZRFkEWMRZRFmEWQRZxFmEWURZxFoEWYRaRFoEWcRaRFqEWgRaxFqEWkRaxFsEWoRbRFsEWsRbRFuEWwRbxFuEW0RbxFwEW4RcRFwEW8RcRFyEXARcxFyEXEROxFWEToRPBFWETsRPBFZEVYRPhFZETwRPhFbEVkRQBFbET4RQBFdEVsRQhFdEUARQhFfEV0RRBFfEUIRRBFhEV8RRhFhEUQRRhFjEWERSBFjEUYRSBFlEWMRShFlEUgRShFnEWURTBFnEUoRTBFpEWcRThFpEUwRThFrEWkRUBFrEU4RUBFtEWsRUhFtEVARUhFvEW0RVBFvEVIRVBFxEW8RcxFUEVURcxFxEVQRdBF1EVcRdBF2EXURdxF2EXQRdxF4EXYReRF4EXcReRF6EXgRexF6EXkRexF8EXoRfRF8EXsRfRF+EXwRfxF+EX0RfxGAEX4RgRGAEX8RgRGCEYARgxGCEYERgxGEEYIRhRGEEYMRhRGGEYQRhxGGEYURhxGIEYYRiRGIEYcRiRGKEYgRixGKEYkRixGMEYoRjRGMEYsRjRGOEYwRjxGOEY0RjxGQEY4RkRGQEY8RWBF0EVcRWhF0EVgRWhF3EXQRXBF3EVoRXBF5EXcRXhF5EVwRXhF7EXkRYBF7EV4RYBF9EXsRYhF9EWARYhF/EX0RZBF/EWIRZBGBEX8RZhGBEWQRZhGDEYERaBGDEWYRaBGFEYMRahGFEWgRahGHEYURbBGHEWoRbBGJEYcRbhGJEWwRbhGLEYkRcBGLEW4RcBGNEYsRchGNEXARchGPEY0RkRFyEXMRkRGPEXIRdhGSEXURdhGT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EvIS/xLyEvMS/xL+EvISABPzEvQSABP/EvMSARP0EvUSARMAE/QSAhP1EvYSAhMBE/USAxP2EvcSAxMCE/YSBBMDE/cSBBP3EvgSBBO9As4CBBP4Er0CBRP7EvkSBhMFE/kSBhP5EvwSBxP8Ev0SBxMGE/wSCBMHE/0SCBP9Ev4SCRMIE/4SCRP+Ev8SChMJE/8SChMAEwETChP/EgATCxMKEwETDBMCEwMTDBMLEwETDBMBEwITDRMMEwMTDhMDEwQTDhMEE84CDhMNEwMTDhPOAtYCDxP7EgUTDxMQE/sSERMFEwYTERMPEwUTEhMGEwcTEhMREwYTExMHEwgTExMSEwcTFBMIEwkTFBMTEwgTFRMJEwoTFRMUEwkTFhMKEwsTFhMVEwoTFxMLEwwTFxMWEwsTGBMMEw0TGBMXEwwTGRMNEw4TGRMOE9YCGRPWAt4CGRPeAocBGRMYEw0TGhMbExATGhMQEw8THBMPExETHBMRExITHBMaEw8THRMcExITHhMSExMTHhMdExITHxMTExQTHxMUExUTHxMeExMTIBMfExUTIRMVExYTIRMWExcTIRMgExUTIhMhExcTIhMXExgTIxMiExgTJBMjExgTJBMZE4cBJBMYExkTJRMmExsTJRMbExoTJxMlExoTJxMaExwTKBMnExwTKBMcEx0TKRMoEx0TKRMdEx4TKhMpEx4TKhMeEx8TKxMqEx8TKxMfEyATLBMgEyETLBMrEyATLRMsEyETLRMhEyITLhMiEyMTLhMtEyITLxMuEyMTLxMjEyQTLxMkE4cBLxOHAYYBMBMxEyYTMBMyEzETMBMmEyUTMxMlEycTMxMwEyUTNBMnEygTNBMzEycTNRM0EygTNRMoEykTNhMpEyoTNhM1EykTNxM2EyoTNxMqEysTOBMrEywTOBM3EysTORMsEy0TORM4EywTOhMtEy4TOhM5Ey0TOxMuEy8TOxMvE4YBOxM6Ey4TOxOGAYgBPBMyEzATPRM8EzATPRMwEzMTPhMzEzQTPhM0EzUTPhM9EzMTPxM+EzUTQBM1EzYTQBM2EzcTQBM/EzUTQRNAEzcTQhM3EzgTQhM4EzkTQhNBEzcTQxNCEzkTRBNDEzkTRBM5EzoTRBM6EzsTRRM7E4gBRROIAYkBRRNEEzsTRhNHEzITRhMyEzwTSBNGEzwTSBM8Ez0TSRNIEz0TSRM9Ez4TShNJEz4TShM+Ez8TSxNKEz8TSxM/E0ATSxNAE0ETTBNLE0ETTRNME0ETTRNBE0ITThNNE0ITThNCE0MTTxNOE0MTTxNDE0QTUBNEE0UTUBOJAYoBUBNPE0QTUBNFE4kBURNSE0cTURNHE0YTUxNGE0gTUxNRE0YTVBNIE0kTVBNTE0gTVRNJE0oTVRNUE0kTVhNKE0sTVhNVE0oTVxNLE0wTVxNWE0sTWBNME00TWBNXE0wTWRNNE04TWRNYE00TWhNOE08TWhNZE04TWxNQE4oBWxNaE08TWxOKAYsBWxNPE1ATXBNdE1ITXBNSE1ETXhNcE1ETXhNRE1MTXxNTE1QTXxNeE1MTYBNUE1UTYBNfE1QTYBNVE1YTYRNgE1YTYhNWE1cTYhNXE1gTYhNhE1YTYxNiE1gTZBNjE1gTZBNYE1kTZRNZE1oTZRNkE1kTZhNaE1sTZhNbE4sBZhOLAXcBZhNlE1oTZxNoE10TZxNdE1wTaRNeE18TaRNnE1wTaRNcE14TahNpE18TaxNgE2ETaxNfE2ATaxNqE18TbBNrE2ETbRNsE2ETbRNhE2ITbRNiE2MTbhNjE2QTbhNtE2MTbxNuE2QTcBNvE2QTcBNkE2UTcBNlE2YTcRNwE2YTcRN3AXYBcRNmE3cBchNzE2gTchNoE2cTchNnE2kTdBNyE2kTdRN0E2kTdRNpE2oTdhNqE2sTdhN1E2oTdxN2E2sTdxNrE2wTeBNsE20TeBN3E2wTeBNtE24TeRN4E24TehNuE28TehN5E24TexNvE3ATexN6E28TfBNwE3ETfBNxE3YBfBN7E3ATfBN2AXgBfRN+E3MTfRNzE3ITfxNyE3QTfxN9E3ITgBN0E3UTgBN/E3QTgRN1E3YTgROAE3UTghN2E3cTghOBE3YTgxN3E3gTgxOCE3cThBN4E3kThBN5E3oThBODE3gThROEE3oThRN6E3sThhOFE3sThxOGE3sThxN7E3wThxN8E3gBhxN4AXkBiBOJE34TiBN+E30TihN9E38TihOIE30TixN/E4ATixOKE38TjBOAE4ETjBOLE4ATjROBE4ITjROME4ETjhOCE4MTjhONE4ITjxODE4QTjxOOE4MTkBOEE4UTkBOPE4QTkROFE4YTkROQE4UTkhORE4YTkhOGE4cTkhOHE3kBkhN5AXoBkxOIE4oTkxOUE4kTkxOJE4gTlROKE4sTlROTE4oTlhOVE4sTlxOWE4sTlxOLE4wTlxOME40TmBOXE40TmROYE40TmRONE44TmROOE48TmhOZE48TmxOQE5ETmxOPE5ATmxOaE48TnBObE5ETnBORE5ITnROSE3oBnROcE5ITnRN6AXsBnhOfE5QTnhOUE5MTnhOTE5UToBOeE5UToROgE5UToROVE5YToROWE5cTohOXE5gTohOhE5cToxOiE5gTpBOYE5kTpBOZE5oTpBOjE5gTpROaE5sTpROkE5oTphOlE5sTpxOmE5sTpxObE5wTpxOcE50TqBOdE3sBqBOnE50TqBN7AXwBqROqE58TqROfE54TqxOpE54TqxOeE6ATrBOgE6ETrBOrE6ATrROhE6ITrROsE6ETrhOiE6MTrhOtE6ITrxOjE6QTrxOkE6UTrxOuE6MTsBOvE6UTsROlE6YTsROwE6UTshOmE6cTshOxE6YTsxOnE6gTsxOoE3wBsxN8AXIBsxOyE6cTtBOqE6kTtBO1E6oTthOpE6sTthO0E6kTtxO2E6sTtxOrE6wTuBO3E6wTuBOsE60TuROtE64TuRO4E60TuhO5E64TuhOuE68TuxOvE7ATuxO6E68TvBO7E7ATvBOwE7ETvRO8E7ETvROxE7ITvhO9E7ITvhNyAXABvhOzE3IBvhOyE7MTvxPAE7UTvxPBE8ATvxO1E7QTwhO0E7YTwhO/E7QTwxO2E7cTwxPCE7YTxBO3E7gTxBO4E7kTxBPDE7cTxRPEE7kTxRO5E7oTxhPFE7oTxxO6E7sTxxPGE7oTyBPHE7sTyBO7E7wTyRO8E70TyRPIE7wTyhO9E74TyhO+E3AByhPJE70TyhNwAW4ByxPBE78TzBO/E8ITzBPLE78TzBPCE8MTzRPME8MTzhPDE8QTzhPNE8MTzxPEE8UTzxPOE8QT0BPFE8YT0BPPE8UT0RPGE8cT0RPQE8YT0hPHE8gT0hPRE8cT0xPIE8kT0xPSE8gT1BPJE8oT1BPKE24B1BPTE8kT1BNuAWwB1RPBE8sT1RPWE8ET1xPVE8sT1xPLE8wT2BPME80T2BPXE8wT2RPNE84T2RPYE80T2hPZE84T2hPOE88T2xPPE9AT2xPaE88T3BPQE9ET3BPbE9AT3RPcE9ET3RPRE9IT3RPSE9MT3hPdE9MT3xPeE9MT3xPTE9QT3xPUE2wB3xNsAWoB4BPVE9cT4BPhE9YT4BPWE9UT4hPgE9cT4xPiE9cT4xPXE9gT5BPjE9gT5BPZE9oT5BPYE9kT5RPkE9oT5RPaE9sT5hPbE9wT5hPlE9sT5xPmE9wT6BPcE90T6BPnE9wT6RPdE94T6RPoE90T6hPeE98T6hPfE2oB6hPpE94T6hNqAWcB6hNnAWgB6xPhE+AT6xPsE+ET7RPgE+IT7RPrE+AT7hPtE+IT7hPiE+MT7xPjE+QT7xPuE+MT8BPkE+UT8BPvE+QT8RPlE+YT8RPwE+UT8hPmE+cT8hPxE+YT8xPnE+gT8xPyE+cT9BPoE+kT9BPzE+gT9RPpE+oT9RPqE2gB9RP0E+kT9RNoAWkB9hP3E+wT9hP4E/cT9hPsE+sT+RPrE+0T+RP2E+sT+hPtE+4T+hP5E+0T+xPuE+8T+xP6E+4T/BPvE/AT/BP7E+8T/BPwE/ET/RP8E/ET/hPxE/IT/hP9E/ET/xPyE/MT/xP+E/ITABTzE/QTABT/E/MTART0E/UTART1E2kBARQAFPQTAhT4E/YTAxT2E/kTAxT5E/oTAxQCFPYTBBQDFPoTBRQEFPoTBRT6E/sTBRT7E/wTBhQFFPwTBhT8E/0TBxQGFP0TCBQHFP0TCBT9E/4TCRT/EwAUCRQIFP4TCRT+E/8TChQJFAAUCxQAFAEUCxQKFAAUCxQBFGkBCxRpAWsBDBQNFPgTDBT4EwIUDhQDFAQUDhQMFAIUDhQCFAMUDxQOFAQUEBQEFAUUEBQPFAQUEBQFFAYUERQQFAYUEhQHFAgUEhQRFAYUEhQGFAcUExQIFAkUExQSFAgUFBQTFAkUFBQJFAoUFRQUFAoUFhQLFGsBFhQVFAoUFhQKFAsUFhRrAW0BFxQYFA0UFxQZFBgUFxQNFAwUGhQMFA4UGhQXFAwUGxQOFA8UGxQaFA4UHBQbFA8UHBQPFBAUHRQQFBEUHRQcFBAUHhQRFBIUHhQdFBEUHxQSFBMUHxQeFBIUIBQTFBQUIBQfFBMUIRQUFBUUIRQgFBQUIhQVFBYUIhQWFG0BIhQhFBUUIhRtAW8BIxQZFBcUJBQaFBsUJBQjFBcUJBQXFBoUJRQkFBsUJhQbFBwUJhQlFBsUJxQmFBwUJxQcFB0UJxQdFB4UKBQnFB4UKRQeFB8UKRQoFB4UKhQpFB8UKhQfFCAUKxQqFCAUKxQgFCEULBQrFCEULBQhFCIULBRvAXEBLBQiFG8BLRQuFBkULRQvFC4ULRQZFCMUMBQtFCMUMBQjFCQUMRQwFCQUMRQkFCUUMhQxFCUUMhQlFCYUMhQmFCcUMxQyFCcUNBQnFCgUNBQzFCcUNRQoFCkUNRQ0FCgUNhQpFCoUNhQqFCsUNhQ1FCkUNxQ2FCsUOBQrFCwUOBQsFHEBOBQ3FCsUOBRxAXMBORQvFC0UOhQtFDAUOhQ5FC0UOxQwFDEUOxQ6FDAUPBQxFDIUPBQ7FDEUPRQzFDQUPRQyFDMUPRQ8FDIUPhQ9FDQUPxQ+FDQUPxQ0FDUUPxQ1FDYUQBQ/FDYUQRQ2FDcUQRRAFDYUQhQ3FDgUQhQ4FHMBQhRBFDcUQhRzAXQBQxREFC8UQxQvFDkURRQ5FDoURRRDFDkURhQ6FDsURhRFFDoURxQ7FDwURxRGFDsUSBQ8FD0USBRHFDwUSRQ9FD4USRRIFD0UShQ+FD8UShRJFD4USxRKFD8USxQ/FEAUTBRAFEEUTBRLFEAUTRRMFEEUTRRBFEIUTRRCFHQBTRR0AXUBTRR1AZ0BThRPFEQUThREFEMUUBROFEMUUBRDFEUUURRQFEUUURRFFEYUUhRRFEYUUhRGFEcUUxRSFEcUUxRHFEgUVBRIFEkUVBRTFEgUVRRJFEoUVRRUFEkUVhRVFEoUVhRKFEsUVxRLFEwUVxRWFEsUWBRMFE0UWBRXFEwUWBRNFJ0BWBSdAaUBWRRaFE8UWRRbFFoUWRRPFE4UXBRZFE4UXBROFFAUXRRQFFEUXRRcFFAUXhRRFFIUXhRdFFEUXxRSFFMUXxReFFIUYBRTFFQUYBRfFFMUYRRUFFUUYRRgFFQUYhRVFFYUYhRhFFUUYxRWFFcUYxRiFFYUZBRXFFgUZBRYFKUBZBRjFFcUZRRZFFwUZRRbFFkUZhRlFFwUZxRcFF0UZxRdFF4UZxRmFFwUaBReFF8UaBRnFF4UaRRoFF8UahRfFGAUahRpFF8UaxRhFGIUaxRgFGEUaxRqFGAUbBRiFGMUbBRrFGIUbRRsFGMUbRRjFGQUbhRkFKUBbhSlAa0BbhRtFGQUbxRbFGUUbxRwFFsUcRRlFGYUcRRvFGUUchRxFGYUchRmFGcUcxRyFGcUcxRnFGgUdBRzFGgUdBRoFGkUdRR0FGkUdRRpFGoUdhR1FGoUdhRqFGsUdxR2FGsUdxRrFGwUeBR3FGwUeBRsFG0UeRStAbUBeRRtFG4UeRR4FG0UeRRuFK0BehR7FHAUehTOEnsUehRwFG8UfBR6FG8UfBRvFHEUfRR8FHEUfRRxFHIUfhRyFHMUfhR9FHIUfxR+FHMUfxRzFHQUgBR0FHUUgBR/FHQUgRSAFHUUgRR1FHYUghR2FHcUghSBFHYUgxR3FHgUgxSCFHcUhBS1Ab0BhBR5FLUBhBR4FHkUhBSDFHgUhRTOEnoUhRTMEs4ShhTMEoUUhhR6FHwUhhSFFHoUhhTSEswShhTUEtIShxR9FH4UhxR8FH0UhxSGFHwUhxTUEoYUiBSHFH4UiBR+FH8UiBTWEtQSiBTYEtYSiBTUEocUiRSIFH8UiRTaEtgSiRTYEogUihR/FIAUihSJFH8UihTaEokUixTaEooUixTcEtoSixSKFIAUixSAFIEUjBSBFIIUjBSCFIMUjBTeEtwSjBTgEt4SjBSLFIEUjBTcEosUjRTgEowUjRSMFIMUjhS9AcUBjhTFAVMCjhTgEo0UjhSEFL0BjhTiEuASjhSDFIQUjhRTAuISjhSNFIMUjxSQFJEUkRSSFJMUkRSQFJIUkxSUFJUUkxSSFJQUlRSWFJcUlRSUFJYUlxSYFJkUlxSWFJgUmhSbFJwUmhSdFJsUnBSbFDwGnhScFJ8UnhSaFJwUnxScFDwGzwWfFDsGzwWeFJ8UOwafFDwGoBShFKIUohSjFKQUohShFKMUpBSlFKYUpBSjFKUUphSnFKgUphSlFKcUqBSZFKkUqBSnFJkUoBSRFKEUoBSPFJEUoRSTFKMUoRSRFJMUoxSVFKUUoxSTFJUUpRSXFKcUpRSVFJcUpxSXFJkUqhSrFKwUrBStFK4UrBSrFK0UrhSvFLAUrhStFK8UsBSxFLIUsBSvFLEUshSpFLMUshSxFKkUqhSiFKsUqhSgFKIUqxSkFK0UqxSiFKQUrRSmFK8UrRSkFKYUrxSoFLEUrxSmFKgUsRSoFKkUtBS1FLYUthS3FLgUthS1FLcUuBS5FLoUuBS3FLkUuhS7FLwUuhS5FLsUvBSzFL0UvBS7FLMUtBS2FL4UvhS4FL8UvhS2FLgUvxS6FMAUvxS4FLoUwBS8FMEUwBS6FLwUwRS9FMIUwRS8FL0UtBSsFLUUtBSqFKwUtRSuFLcUtRSsFK4UtxSwFLkUtxSuFLAUuRSyFLsUuRSwFLIUuxSyFLMUwxTEFMUUxRTGFMcUxRTEFMYUxxTIFMkUxxTGFMgUyRTKFMsUyRTIFMoUyxTCFMwUyxTKFMIUwxS+FMQUwxS0FL4UxBS/FMYUxBS+FL8UxhTAFMgUxhS/FMAUyBTBFMoUyBTAFMEUyhTBFMIUzRTOFM8UzxTQFNEUzxTOFNAU0RTSFNMU0RTQFNIU0xTUFNUU0xTSFNQU1RTMFNYU1RTUFMwUzRTFFM4UzRTDFMUUzhTHFNAUzhTFFMcU0BTJFNIU0BTHFMkU0hTLFNQU0hTJFMsU1BTLFMwU1xTYFNkU2RTaFNsU2RTYFNoU2xTcFN0U2xTaFNwU3RTeFN8U3RTcFN4U3xTWFOAU3xTeFNYU1xTPFNgU1xTNFM8U2BTRFNoU2BTPFNEU2hTTFNwU2hTRFNMU3BTVFN4U3BTTFNUU3hTVFNYU4RTiFOMU4xTkFOUU4xTiFOQU5RTmFOcU5RTkFOYU5xToFOkU5xTmFOgU6RTgFOoU6RToFOAU4RTZFOIU4RTXFNkU4hTbFOQU4hTZFNsU5BTdFOYU5BTbFN0U5hTfFOgU5hTdFN8U6BTfFOAU6xTsFO0U7RTuFO8U7RTsFO4U7xTwFPEU7xTuFPAU8RTyFPMU8RTwFPIU8xTqFPQU8xTyFOoU6xTjFOwU6xThFOMU7BTlFO4U7BTjFOUU7hTnFPAU7hTlFOcU8BTpFPIU8BTnFOkU8hTpFOoU9hT3FPgU+BT5FPoU+BT3FPkU+hT7FPwU+hT5FPsU/BT0FP0U/BT7FPQU9RTtFPYU9RTrFO0U9hTvFPcU9hTtFO8U9xTxFPkU9xTvFPEU+RTzFPsU+RTxFPMU+xTzFPQU9RRZBusU/hT/FAAVABUBFQIVABX/FAEVAhUDFQQVAhUBFQMVBBUFFQYVBBUDFQUVBhX9FH4GBhUFFf0U/hT2FP8U/hT1FPYU/xT4FAEV/xT2FPgUARX6FAMVARX4FPoUAxX8FAUVAxX6FPwUBRX8FP0U/hRZBvUUBxV6BlkGBxUIFXoGegYJFXsGegYIFQkVewYKFXwGewYJFQoVfAYLFX0GfAYKFQsVfQYLFX4GBxVZBv4UBxUAFQgVBxX+FAAVCBUCFQkVCBUAFQIVCRUEFQoVCRUCFQQVChUGFQsVChUEFQYVCxUGFX4GDBUNFQ4VDBUPFQ0VDhUQFREVDhUNFRAVERUSFRMVERUQFRIVExUUFRUVExUSFRQVFRUUFY8UFhUXFRgVDBUWFQ8VDBUXFRYVFxUZFRgVFxUaFRkVDBUaFRcVDBUOFRsVGxURFRwVGxUOFREVHBUTFR0VHBURFRMVHRUVFR4VHRUTFRUVHhWPFKAUHhUVFY8UHxUgFRkVHxUhFSAVIhUhFR8VGhUfFRkVIhUaFQwVIhUfFRoVIhUbFSMVIhUMFRsVIxUcFSQVIxUbFRwVJBUdFSUVJBUcFR0VJRUeFSYVJRUdFR4VJhUeFaAUIhUkFScVIhUjFSQVJxUlFSgVJxUkFSUVKBUmFSkVKBUlFSYVKRWgFKoUKRUmFaAUKhUrFSAVKhUsFSsVLRUsFSoVIRUqFSAVLRUhFSIVLRUqFSEVLhUvFTAVMBUxFTIVMBUvFTEVMhUzFTQVMhUxFTMVNBWqFLQUNBUzFaoULRUiFS4VLhUnFS8VLhUiFScVLxUoFTEVLxUnFSgVMRUpFTMVMRUoFSkVMxUpFaoUNRU2FSsVNRU3FTYVOBU3FTUVOBU6FTsVOBU5FToVOxU8FT0VOxU6FTwVPRU+FT8VPRU8FT4VPxW0FMMUPxU+FbQULBU1FSsVOBUsFS0VOBU1FSwVOBUuFTkVOBUtFS4VORUwFToVORUuFTAVOhUyFTwVOhUwFTIVPBU0FT4VPBUyFTQVPhU0FbQUQBVBFTYVQBVCFUEVQxVCFUAVNxVAFTYVQxU3FTgVQxVAFTcVRBVFFUYVRhVHFUgVRhVFFUcVSBVJFUoVSBVHFUkVShXDFM0UShVJFcMUQxU4FUQVRBU7FUUVRBU4FTsVRRU9FUcVRRU7FT0VRxU/FUkVRxU9FT8VSRU/FcMUSxVMFUEVSxVNFUwVThVNFUsVTxVQFVEVURVSFVMVURVQFVIVUxVUFVUVUxVSFVQVVRXNFNcUVRVUFc0UThVEFU8VThVDFUQVTxVGFVAVTxVEFUYVUBVIFVIVUBVGFUgVUhVKFVQVUhVIFUoVVBVKFc0UQhVLFUEVThVCFUMVThVLFUIVVhVXFUwVVhVYFVcVWRVYFVYVWhVbFVwVXBVdFV4VXBVbFV0VXhVfFWAVXhVdFV8VYBXXFOEUYBVfFdcUWRVPFVoVWRVOFU8VWhVRFVsVWhVPFVEVWxVTFV0VWxVRFVMVXRVVFV8VXRVTFVUVXxVVFdcUTRVWFUwVWRVNFU4VWRVWFU0VYRVaFWIVYRVZFVoVYhVcFWMVYhVaFVwVYxVeFWQVYxVcFV4VZBVgFWUVZBVeFWAVZRVgFeEUZhWdFFcVZhVnFZ0UYRVnFWYVYhVjFWgVaBVkFWkVaBVjFWQVaRVlFWoVaRVkFWUVahXhFOsUahVlFeEUWBVmFVcVYRVYFVkVYRVmFVgVaxVoFWwVaxViFWgVbBVpFW0VbBVoFWkVbRVqFW4VbRVpFWoVbhXrFFkGbhVqFesUZxVvFZ0UcBVnFWEVcBVvFWcVcBVxFW8VaxVwFWEVcRVsFXIVcRVrFWwVcRVwFWsVchVtFXMVchVsFW0VcxVuFXQVcxVtFW4VdBVuFVkGbxWbFJ0UcRWbFG8VcRU8BpsUdRVyFXYVdRVxFXIVdhVzFXcVdhVyFXMVdxV0FXgVdxVzFXQVeBV0FVkGdRU8BnEVeRV2FXoVeRV1FXYVehV3FXsVehV2FXcVexV4FXwVexV3FXgVfBV4FVkGeRU8BnUVeRVWBjwGeRV6FVYGVgZ7FVcGVgZ6FXsVVwZ8FVgGVwZ7FXwVWAZ8FVkGfRV+FX8VfRWAFX4VfxWBFYIVfxV+FYEVghWDFYQVghWBFYMVhBWFFYYVhBWDFYUVhhWHFYgVhhWFFYcViBWJFYoViBWHFYkVihWLFYwVihWJFYsVjBWNFY4VjBWLFY0VjhWPFZAVjhWNFY8VkBWRFZIVkBWPFZEVkhWTFZQVkhWRFZMVlBWVFZYVlBWTFZUVlhWXFZgVlhWVFZcVmBWZFZoVmBWXFZkVmhWZFZsVfxWCFZwVnBWEFZ0VnBWCFYQVnRWGFZ4VnRWEFYYVnhWIFZ8VnhWGFYgVnxWKFaAVnxWIFYoVoBWMFaEVoBWKFYwVoRWOFaIVoRWMFY4VohWQFaMVohWOFZAVoxWSFaQVoxWQFZIVpBWUFaUVpBWSFZQVpRWWFaYVpRWUFZYVphWYFacVphWWFZgVpxWaFagVpxWYFZoVqBWbFakVqBWaFZsVqhWrFawVrBWtFa4VrBWrFa0VrhWvFbAVrhWtFa8VsBWxFbIVsBWvFbEVshWzFbQVshWxFbMVtBW1FbYVtBWzFbUVthW3FbgVthW1FbcVuBW5FboVuBW3FbkVuhW7FbwVuhW5FbsVvBW9Fb4VvBW7Fb0VvhW/FcAVvhW9Fb8VwBXBFcIVwBW/FcEVwhXDFcQVwhXBFcMVxBXFFcYVxBXDFcUVxhWpFccVxhXFFakVqhV/FasVqhV9FX8VqxWcFa0VqxV/FZwVrRWdFa8VrRWcFZ0VrxWeFbEVrxWdFZ4VsRWfFbMVsRWeFZ8VsxWgFbUVsxWfFaAVtRWhFbcVtRWgFaEVtxWiFbkVtxWhFaIVuRWjFbsVuRWiFaMVuxWkFb0VuxWjFaQVvRWlFb8VvRWkFaUVvxWmFcEVvxWlFaYVwRWnFcMVwRWmFacVwxWoFcUVwxWnFagVxRWoFakVyRXKFcsVyxXMFc0VyxXKFcwVzRXOFc8VzRXMFc4VzxXQFdEVzxXOFdAV0RXSFdMV0RXQFdIV0xXUFdUV0xXSFdQV1RXWFdcV1RXUFdYV1xXYFdkV1xXWFdgV2RXaFdsV2RXYFdoV2xXcFd0V2xXaFdwV3RXeFd8V3RXcFd4V3xXgFeEV3xXeFeAV4RXiFeMV4RXgFeIV4xXHFeQV4xXiFccVyBWsFckVyBWqFawVyRWuFcoVyRWsFa4VyhWwFcwVyhWuFbAVzBWyFc4VzBWwFbIVzhW0FdAVzhWyFbQV0BW2FdIV0BW0FbYV0hW4FdQV0hW2FbgV1BW6FdYV1BW4FboV1hW8FdgV1hW6FbwV2BW+FdoV2BW8Fb4V2hXAFdwV2hW+FcAV3BXCFd4V3BXAFcIV3hXEFeAV3hXCFcQV4BXGFeIV4BXEFcYV4hXGFccV5hXnFegV6BXpFeoV6BXnFekV6hXrFewV6hXpFesV7BXtFe4V7BXrFe0V7hXvFfAV7hXtFe8V8BXxFfIV8BXvFfEV8hXzFfQV8hXxFfMV9BX1FfYV9BXzFfUV9hX3FfgV9hX1FfcV+BX5FfoV+BX3FfkV+hX7FfwV+hX5FfsV/BX9Ff4V/BX7Ff0V/hX/FQAW/hX9Ff8VABbkFQEWABb/FeQV5RXJFeYV5RXIFckV5hXLFecV5hXJFcsV5xXNFekV5xXLFc0V6RXPFesV6RXNFc8V6xXRFe0V6xXPFdEV7RXTFe8V7RXRFdMV7xXVFfEV7xXTFdUV8RXXFfMV8RXVFdcV8xXZFfUV8xXXFdkV9RXbFfcV9RXZFdsV9xXdFfkV9xXbFd0V+RXfFfsV+RXdFd8V+xXhFf0V+xXfFeEV/RXjFf8V/RXhFeMV/xXjFeQVAhYDFgQWBBYFFgYWBBYDFgUWBhYHFggWBhYFFgcWCBYJFgoWCBYHFgkWChYLFgwWChYJFgsWDBYNFg4WDBYLFg0WDhYPFhAWDhYNFg8WEBYRFhIWEBYPFhEWEhYTFhQWEhYRFhMWFBYVFhYWFBYTFhUWFhYXFhgWFhYVFhcWGBYZFhoWGBYXFhkWGhYbFhwWGhYZFhsWHBYdFh4WHBYbFh0WHhYBFh8WHhYdFgEWAhbmFQMWAhblFeYVAxboFQUWAxbmFegVBRbqFQcWBRboFeoVBxbsFQkWBxbqFewVCRbuFQsWCRbsFe4VCxbwFQ0WCxbuFfAVDRbyFQ8WDRbwFfIVDxb0FREWDxbyFfQVERb2FRMWERb0FfYVExb4FRUWExb2FfgVFRb6FRcWFRb4FfoVFxb8FRkWFxb6FfwVGRb+FRsWGRb8Ff4VGxYAFh0WGxb+FQAWHRYAFgEWIBYhFiIWIhYhFiMWIxYkFiUWJRYmFicWJRYkFiYWJxYoFikWJxYmFigWKRYqFisWKRYoFioWKxYsFi0WKxYqFiwWLRYuFi8WLRYsFi4WLxYwFjEWLxYuFjAWMRYyFjMWMRYwFjIWMxY0FjUWMxYyFjQWNRY2FjcWNRY0FjYWNxY4FjkWNxY2FjgWORY6FjsWORY4FjoWOxYfFjwWOxY6Fh8WIBYEFiEWIBYCFgQWIRYGFiMWIRYEFgYWIxYIFiQWIxYGFggWJBYKFiYWJBYIFgoWJhYMFigWJhYKFgwWKBYOFioWKBYMFg4WKhYQFiwWKhYOFhAWLBYSFi4WLBYQFhIWLhYUFjAWLhYSFhQWMBYWFjIWMBYUFhYWMhYYFjQWMhYWFhgWNBYaFjYWNBYYFhoWNhYcFjgWNhYaFhwWOBYeFjoWOBYcFh4WOhYeFh8WPhY/FkAWQBZBFkIWQBY/FkEWQhZDFkQWQhZBFkMWRBZFFkYWRBZDFkUWRhZHFkgWRhZFFkcWSBZJFkoWSBZHFkkWShZLFkwWShZJFksWTBZNFk4WTBZLFk0WThZPFlAWThZNFk8WUBZRFlIWUBZPFlEWUhZTFlQWUhZRFlMWVBZVFlYWVBZTFlUWVhZXFlgWVhZVFlcWWBY8FlkWWBZXFjwWPRYiFj4WPRYgFiIWPhYjFj8WPhYiFiMWPxYlFkEWPxYjFiUWQRYnFkMWQRYlFicWQxYpFkUWQxYnFikWRRYrFkcWRRYpFisWRxYtFkkWRxYrFi0WSRYvFksWSRYtFi8WSxYxFk0WSxYvFjEWTRYzFk8WTRYxFjMWTxY1FlEWTxYzFjUWURY3FlMWURY1FjcWUxY5FlUWUxY3FjkWVRY7FlcWVRY5FjsWVxY7FjwWWhZbFlwWXBZdFl4WXBZbFl0WXhZfFmAWXhZdFl8WYBZhFmIWYBZfFmEWYhZjFmQWYhZhFmMWZBZlFmYWZBZjFmUWZhZnFmgWZhZlFmcWaBZpFmoWaBZnFmkWahZrFmwWahZpFmsWbBZtFm4WbBZrFm0WbhZvFnAWbhZtFm8WcBZxFnIWcBZvFnEWchZzFnQWchZxFnMWdBZ1FnYWdBZzFnUWdhZZFncWdhZ1FlkWWhY+FlsWWhY9Fj4WWxZAFl0WWxY+FkAWXRZCFl8WXRZAFkIWXxZEFmEWXxZCFkQWYRZGFmMWYRZEFkYWYxZIFmUWYxZGFkgWZRZKFmcWZRZIFkoWZxZMFmkWZxZKFkwWaRZOFmsWaRZMFk4WaxZQFm0WaxZOFlAWbRZSFm8WbRZQFlIWbxZUFnEWbxZSFlQWcRZWFnMWcRZUFlYWcxZYFnUWcxZWFlgWdRZYFlkWeBZ5FnoWehZ7FnwWehZ5FnsWfBZ9Fn4WfBZ7Fn0WfhZ/FoAWfhZ9Fn8WgBaBFoIWgBZ/FoEWghaDFoQWghaBFoMWhBaFFoYWhBaDFoUWhhaHFogWhhaFFocWiBaJFooWiBaHFokWihaLFowWihaJFosWjBaNFo4WjBaLFo0WjhaPFpAWjhaNFo8WkBaRFpIWkBaPFpEWkhaTFpQWkhaRFpMWlBZ3FpUWlBaTFncWeBZcFnkWeBZaFlwWeRZeFnsWeRZcFl4WexZgFn0WexZeFmAWfRZiFn8WfRZgFmIWfxZkFoEWfxZiFmQWgRZmFoMWgRZkFmYWgxZoFoUWgxZmFmgWhRZqFocWhRZoFmoWhxZsFokWhxZqFmwWiRZuFosWiRZsFm4WixZwFo0WixZuFnAWjRZyFo8WjRZwFnIWjxZ0FpEWjxZyFnQWkRZ2FpMWkRZ0FnYWkxZ2FncWlxaYFpkWmRaaFpsWmRaYFpoWmxacFp0WmxaaFpwWnRaeFp8WnRacFp4WnxagFqEWnxaeFqAWoRaiFqMWoRagFqIWoxakFqUWoxaiFqQWpRamFqcWpRakFqYWpxaoFqkWpxamFqgWqRaqFqsWqRaoFqoWqxasFq0WqxaqFqwWrRauFq8WrRasFq4WrxawFrEWrxauFrAWsRaVFrIWsRawFpUWlhZ6FpcWlhZ4FnoWlxZ8FpgWlxZ6FnwWmBZ+FpoWmBZ8Fn4WmhaAFpwWmhZ+FoAWnBaCFp4WnBaAFoIWnhaEFqAWnhaCFoQWoBaGFqIWoBaEFoYWohaIFqQWohaGFogWpBaKFqYWpBaIFooWphaMFqgWphaKFowWqBaOFqoWqBaMFo4WqhaQFqwWqhaOFpAWrBaSFq4WrBaQFpIWrhaUFrAWrhaSFpQWsBaUFpUWtBa1FrYWtha3FrgWtha1FrcWuBa5FroWuBa3FrkWuha7FrwWuha5FrsWvBa9Fr4WvBa7Fr0Wvha/FsAWvha9Fr8WwBbBFsIWwBa/FsEWwhbDFsQWwhbBFsMWxBbFFsYWxBbDFsUWxhbHFsgWxhbFFscWyBbJFsoWyBbHFskWyhbLFswWyhbJFssWzBbNFs4WzBbLFs0WzhayFtEGzhbNFrIWsxaXFrQWsxaWFpcWtBaZFrUWtBaXFpkWtRabFrcWtRaZFpsWtxadFrkWtxabFp0WuRafFrsWuRadFp8WuxahFr0WuxafFqEWvRajFr8WvRahFqMWvxalFsEWvxajFqUWwRanFsMWwRalFqcWwxapFsUWwxanFqkWxRarFscWxRapFqsWxxatFskWxxarFq0WyRavFssWyRatFq8WyxaxFs0WyxavFrEWzRaxFrIWfga0FtIGfgazFrQW0ga2FtMG0ga0FrYW0wa4FtQG0wa2FrgW1Aa6FtUG1Aa4FroW1Qa8FtYG1Qa6FrwW1ga+FtcG1ga8Fr4W1wbAFtgG1wa+FsAW2AbCFtkG2AbAFsIW2QbEFtoG2QbCFsQW2gbGFtsG2gbEFsYW2wbIFtwG2wbGFsgW3AbKFt0G3AbIFsoW3QbMFt4G3QbKFswW3gbOFuAG3gbMFs4W4AbOFtEGOwGxB88WzxazB9AWzxaxB7MH0Ba1B9EW0BazB7UH0Ra3B9IW0Ra1B7cH0ha5B9MW0ha3B7kH0xa7B9QW0xa5B7sH1Ba9B9UW1Ba7B70H1Ra/B9YW1Ra9B78HNwjXFtgW2BbZFtoW2BbXFtkW2hbbFtwW2hbZFtsW3BbdFt4W3BbbFt0W3hbfFuAW3hbdFt8W4BbhFuIW4BbfFuEW4hbjFuQW4hbhFuMW5BbWFuUW5BbjFtYWNwjPFtcWNwg7Ac8W1xbQFtkW1xbPFtAW2RbRFtsW2RbQFtEW2xbSFt0W2xbRFtIW3RbTFt8W3RbSFtMW3xbUFuEW3xbTFtQW4RbVFuMW4RbUFtUW4xbVFtYWOQjmFucW5xboFukW5xbmFugW6RbqFusW6RboFuoW6xbsFu0W6xbqFuwW7RbuFu8W7RbsFu4W7xbwFvEW7xbuFvAW8RbyFvMW8RbwFvIW8xblFvQW8xbyFuUWOQjYFuYWOQg3CNgW5hbaFugW5hbYFtoW6BbcFuoW6BbaFtwW6hbeFuwW6hbcFt4W7BbgFu4W7BbeFuAW7hbiFvAW7hbgFuIW8BbkFvIW8BbiFuQW8hbkFuUWOwjnFvUWOwg5COcW9RbpFvYW9RbnFukW9hbrFvcW9hbpFusW9xbtFvgW9xbrFu0W+BbvFvkW+BbtFu8W+RbxFvoW+RbvFvEW+hbzFvsW+hbxFvMW+xbzFvQWPQj8Fv0W/Rb+Fv8W/Rb8Fv4W/xYAFwEX/xb+FgAXARcCFwMXARcAFwIXAxcEFwUXAxcCFwQXBRcGFwcXBRcEFwYXBxcIFwkXBxcGFwgXCRf0FgoXCRcIF/QWPQj9FgsXCxf/FgwXCxf9Fv8WDBcBFw0XDBf/FgEXDRcDFw4XDRcBFwMXDhcFFw8XDhcDFwUXDxcHFxAXDxcFFwcXEBcJFxEXEBcHFwkXERcKFxIXERcJFwoXPQj1FvwWPQg7CPUW/Bb2Fv4W/Bb1FvYW/hb3FgAX/hb2FvcWABf4FgIXABf3FvgWAhf5FgQXAhf4FvkWBBf6FgYXBBf5FvoWBhf7FggXBhf6FvsWCBf7FvQWPwgTFxQXFBcVFxYXFBcTFxUXFhcXFxgXFhcVFxcXGBcZFxoXGBcXFxkXGhcbFxwXGhcZFxsXHBcdFx4XHBcbFx0XHhcfFyAXHhcdFx8XIBcSFyEXIBcfFxIXPwgLFxMXPwg9CAsXExcMFxUXExcLFwwXFRcNFxcXFRcMFw0XFxcOFxkXFxcNFw4XGRcPFxsXGRcOFw8XGxcQFx0XGxcPFxAXHRcRFx8XHRcQFxEXHxcRFxIXIhcUFyMXIhc/CBQXIxcWFyQXIxcUFxYXJBcYFyUXJBcWFxgXJRcaFyYXJRcYFxoXJhccFycXJhcaFxwXJxceFygXJxccFx4XKBcgFykXKBceFyAXKRcgFyEXQwgqFysXKxcsFy0XKxcqFywXLRcuFy8XLRcsFy4XLxcwFzEXLxcuFzAXMRcyFzMXMRcwFzIXMxc0FzUXMxcyFzQXNRc2FzcXNRc0FzYXNxchFzgXNxc2FyEXQwgrFzkXORctFzoXORcrFy0XOhcvFzsXOhctFy8XOxcxFzwXOxcvFzEXPBczFz0XPBcxFzMXPRc1Fz4XPRczFzUXPhc3Fz8XPhc1FzcXPxc4F0AXPxc3FzgXQwgjFyoXQwgiFyMXKhckFywXKhcjFyQXLBclFy4XLBckFyUXLhcmFzAXLhclFyYXMBcnFzIXMBcmFycXMhcoFzQXMhcnFygXNBcpFzYXNBcoFykXNhcpFyEXRghBF0IXQhdDF0QXQhdBF0MXRBdFF0YXRBdDF0UXRhdHF0gXRhdFF0cXSBdJF0oXSBdHF0kXShdLF0wXShdJF0sXTBdNF04XTBdLF00XThdAF08XThdNF0AXRgg5F0EXRghDCDkXQRc6F0MXQRc5FzoXQxc7F0UXQxc6FzsXRRc8F0cXRRc7FzwXRxc9F0kXRxc8Fz0XSRc+F0sXSRc9Fz4XSxc/F00XSxc+Fz8XTRc/F0AXSQhCF1AXSQhGCEIXUBdEF1EXUBdCF0QXURdGF1IXURdEF0YXUhdIF1MXUhdGF0gXUxdKF1QXUxdIF0oXVBdMF1UXVBdKF0wXVRdOF1YXVRdMF04XVhdOF08XTAhXF1gXWBdZF1oXWBdXF1kXWhdbF1wXWhdZF1sXXBddF14XXBdbF10XXhdfF2AXXhddF18XYBdhF2IXYBdfF2EXYhdjF2QXYhdhF2MXZBdPF54UZBdjF08XTAhYF2UXZRdaF2YXZRdYF1oXZhdcF2cXZhdaF1wXZxdeF2gXZxdcF14XaBdgF2kXaBdeF2AXaRdiF2oXaRdgF2IXahdkF2sXahdiF2QXaxeeFM8FaxdkF54UTAhQF1cXTAhJCFAXVxdRF1kXVxdQF1EXWRdSF1sXWRdRF1IXWxdTF10XWxdSF1MXXRdUF18XXRdTF1QXXxdVF2EXXxdUF1UXYRdWF2MXYRdVF1YXYxdWF08XmARlFyMGmARMCGUXIwZmFyQGIwZlF2YXJAZnFyUGJAZmF2cXJQZoFyYGJQZnF2gXJgZpFycGJgZoF2kXJwZqFygGJwZpF2oXKAZrFykGKAZqF2sXKQZrF88FbBdtF24XbBdvF20XcBduF3EXcBdsF24XchdxF3MXchdwF3EXdBdzF3UXdBdyF3MXdhd1F3cXdhd0F3UXeBd3F3kXeBd2F3cXehd5F3sXehd4F3kXfBd7F30XfBd6F3sXfhd8F30Xfhd9F38XgBd/F4EXgBeBF+QGgBd+F38XgBfkBucGgheDF28XghdvF2wXhBdsF3AXhBeCF2wXhRdwF3IXhReEF3AXhhdyF3QXhheFF3IXhxd0F3YXhxeGF3QXiBd2F3gXiBeHF3YXiRd4F3oXiReIF3gXiheJF3oXihd6F3wXixd8F34XixeKF3wXjBfnBuYGjBeLF34XjBeAF+cGjBd+F4AXjReOF4MXjReDF4IXjxeNF4IXjxeCF4QXkBePF4QXkBeEF4UXkReQF4UXkReFF4YXkheGF4cXkheRF4YXkxeSF4cXkxeHF4gXlBeIF4kXlBeTF4gXlReJF4oXlReUF4kXlheKF4sXlheVF4oXlxeWF4sXlxfmBukGlxeLF4wXlxeMF+YGmBeZF44XmBeOF40XmheNF48XmheYF40XmxePF5AXmxeaF48XnBebF5AXnBeQF5EXnRecF5EXnReRF5IXnheSF5MXnhedF5IXnxeeF5MXnxeTF5QXoBeUF5UXoBefF5QXoReVF5YXoRegF5UXohfpBugGoheXF+kGoheWF5cXohehF5YXoxekF5kXoxeZF5gXpReYF5oXpRejF5gXpheaF5sXphelF5oXpxemF5sXpxebF5wXqBecF50XqBenF5wXqReoF50XqRedF54XqhepF54XqheeF58XqhefF6AXqxeqF6AXrBegF6EXrBerF6AXrRehF6IXrResF6EXrRfoBusGrReiF+gGrhevF6QXrhekF6MXsBejF6UXsBeuF6MXsRelF6YXsRewF6UXshemF6cXshexF6YXsxenF6gXsxeyF6cXtBezF6gXtBeoF6kXtRepF6oXtRe0F6kXthe1F6oXtheqF6sXtxerF6wXtxe2F6sXuBetF+sGuBfrBuoGuBe3F6wXuBesF60XuRe6F68XuReuF7AXuRevF64Xuxe5F7AXvBe7F7AXvBewF7EXvRexF7IXvRe8F7EXvheyF7MXvhezF7QXvhe9F7IXvxe0F7UXvxe+F7QXwBe/F7UXwRe1F7YXwRfAF7UXwhe2F7cXwhfBF7YXwxe4F+oGwxfqBu0Gwxe3F7gXwxfCF7cXxBfFF7oXxBe6F7kXxhfEF7kXxhe5F7sXxxe7F7wXxxfGF7sXyBe8F70XyBfHF7wXyRe9F74XyRfIF70XyhfJF74Xyhe+F78XyxfKF78Xyxe/F8AXzBfLF8AXzBfAF8EXzRfMF8EXzRfBF8IXzhfNF8IXzhftBuwGzhfDF+0GzhfCF8MXzxfQF8UXzxfRF9AXzxfFF8QXzxfEF8YX0hfPF8YX0xfHF8gX0xfSF8YX0xfGF8cX1BfTF8gX1RfJF8oX1RfIF8kX1RfUF8gX1hfVF8oX1xfKF8sX1xfWF8oX2BfLF8wX2BfXF8sX2RfMF80X2RfNF84X2RfYF8wX2hfOF+wG2hfsBu4G2hfZF84X2xebFdEX2xepFZsV2xfRF88X3BepFdsX3BfbF88X3BfHFakV3BfkFccV3BfPF9IX3RfcF9IX3RfkFdwX3RfSF9MX3hcBFuQV3hfkFd0X3hfdF9MX3hfTF9QX3xcfFgEW3xfUF9UX3xfVF9YX3xcBFt4X3xfeF9QX4BffF9YX4Bc8Fh8W4BdZFjwW4BcfFt8X4RfWF9cX4Rd3FlkW4RfgF9YX4RdZFuAX4hd3FuEX4hfXF9gX4hfhF9cX4xfiF9gX4xeVFncW4xeyFpUW4xfYF9kX4xfZF9oX4xd3FuIX5BeyFuMX5BfRBrIW5BfuBuUG5BflBtEG5BfaF+4G5BfjF9oXbhflF+YXbhdtF+UXcRfmF+cXcRduF+YXcxfnF+gXcxdxF+cXdRfoF+kXdRdzF+gXdxfpF+oXdxd1F+kXeRfqF+sXeRd3F+oXexfrF+wXexd5F+sXfRfsF+0XfRd7F+wXfxftF+4Xfxd9F+0XgRfuF+8XgRd/F+4X5AbvF9AG5AaBF+8X8BfxF/IX8BfzF/EX9BfyF/UX9BfwF/IX9hf1F/cX9hf0F/UX+Bf3F/kX+Bf2F/cX+hf5F/sX+hf4F/kX/Bf7F/0X/Bf6F/sX/hf9F/8X/hf8F/0XABj/FwEYABj+F/8XAhgAGAEYAhgBGAMYBBgDGAUYBBgFGMcGBBgCGAMYBBjHBsYGBhgHGPMXBhjzF/AXCBjwF/QXCBgGGPAXCRj0F/YXCRgIGPQXChj2F/gXChgJGPYXCxj4F/oXCxgKGPgXDBj6F/wXDBgLGPoXDRj8F/4XDRgMGPwXDhgNGP4XDhj+FwAYDxgAGAIYDxgOGAAYEBjGBsgGEBgPGAIYEBgEGMYGEBgCGAQYERgSGAcYERgHGAYYExgRGAYYExgGGAgYFBgTGAgYFBgIGAkYFRgUGAkYFRgJGAoYFhgKGAsYFhgVGAoYFxgLGAwYFxgWGAsYGBgMGA0YGBgXGAwYGRgNGA4YGRgYGA0YGhgOGA8YGhgZGA4YGxgaGA8YGxjIBskGGxgPGBAYGxgQGMgGHBgdGBIYHBgSGBEYHhgRGBMYHhgcGBEYHxgTGBQYHxgeGBMYIBgfGBQYIBgUGBUYIRgVGBYYIRgWGBcYIRggGBUYIhghGBcYIxgXGBgYIxgiGBcYJBgYGBkYJBgjGBgYJRgZGBoYJRgkGBkYJhjJBsUGJhgbGMkGJhgaGBsYJhglGBoYJxgoGB0YJxgdGBwYKRgcGB4YKRgnGBwYKhgeGB8YKhgpGB4YKxgqGB8YKxgfGCAYLBgrGCAYLBggGCEYLRgsGCEYLRghGCIYLhgtGCIYLhgiGCMYLxguGCMYLxgjGCQYMBgkGCUYMBgvGCQYMRglGCYYMRgwGCUYMRjFBsoGMRgmGMUGMhgzGCgYMhgoGCcYNBgyGCcYNBgpGCoYNBgnGCkYNRg0GCoYNhgqGCsYNhg1GCoYNxgrGCwYNxg2GCsYOBgsGC0YOBgtGC4YOBg3GCwYORg4GC4YOhg5GC4YOhguGC8YOxgvGDAYOxg6GC8YPBgxGMoGPBjKBssGPBg7GDAYPBgwGDEYPRg+GDMYPRgzGDIYPxg9GDIYPxgyGDQYQBg0GDUYQBg/GDQYQRg1GDYYQRhAGDUYQhg2GDcYQhhBGDYYQxg3GDgYQxhCGDcYRBg4GDkYRBhDGDgYRRg5GDoYRRhEGDkYRhg6GDsYRhhFGDoYRxg8GMsGRxjLBswGRxjMBs0GRxhGGDsYRxg7GDwYSBhJGD4YSBg9GD8YSBg+GD0YShhIGD8YShg/GEAYSxhKGEAYTBhLGEAYTBhAGEEYTRhBGEIYTRhMGEEYThhNGEIYThhCGEMYTxhOGEMYTxhDGEQYUBhPGEQYUBhEGEUYURhQGEUYURhFGEYYURhGGEcYUhhRGEcYUhhHGM0GUxhUGEkYUxhJGEgYVRhTGEgYVRhIGEoYVhhVGEoYVhhKGEsYVhhLGEwYVxhWGEwYWBhXGEwYWBhMGE0YWRhNGE4YWRhYGE0YWhhOGE8YWhhZGE4YWxhPGFAYWxhaGE8YXBhQGFEYXBhbGFAYXRhRGFIYXRhSGM0GXRjNBs8GXRjPBs4GXRhcGFEYXhhUGFMYXhhfGFQYXhjlF18YXhjmF+UXXhhTGFUYYBheGFUYYBjmF14YYBjnF+YXYBjoF+cXYRhgGFUYYRhVGFYYYRjoF2AYYhjpF+gXYhjqF+kXYhhWGFcYYhhhGFYYYhjoF2EYYxhYGFkYYxhiGFcYYxjqF2IYYxhXGFgYZBjrF+oXZBjsF+sXZBjqF2MYZBhjGFkYZRhkGFkYZRjtF+wXZRhZGFoYZRjsF2QYZhhaGFsYZhjtF2UYZhhlGFoYZxjuF+0XZxjvF+4XZxhbGFwYZxhmGFsYZxhcGF0YZxjtF2YYaBjQBu8XaBjOBtAGaBhdGM4GaBjvF2cYaBhnGF0YaRhqGGsYaRhsGGoYbRhsGGkYbRhuGGwY8hduGG0YbxhrGHAYbxhpGGsYcRhpGG8YcRhtGGkY8hdtGHEYbhhyGGwY8hdyGG4Y8hfxF3IYcxhwGHQYcxh1GHAYdhh1GHMYdhh3GHUY9Rd3GHYYdRhvGHAYdxhvGHUYdxhxGG8Y9RdxGHcY9RfyF3EYeBh0GHkYeBhzGHQYehhzGHgYehh7GHMY9xd7GHoYexh2GHMY9xd2GHsY9xf1F3YYfBh5GH0YfBh+GHkYfxh+GHwYfxiAGH4Y+ReAGH8Yfhh4GHkYgBh4GH4YgBh6GHgY+Rd6GIAY+Rf3F3oYgRh9GIIYgRiDGH0YhBiDGIEYhBiFGIMY+xeFGIQYgxh8GH0YhRh8GIMYhRh/GHwY+xd/GIUY+xf5F38YhhiCGIcYhhiIGIIYiRiIGIYYiRiKGIgY/ReKGIkYiBiBGIIYihiBGIgYihiEGIEY/ReEGIoY/Rf7F4QYixiHGIwYixiNGIcYjhiNGIsYjhiPGI0Y/xePGI4YjRiGGIcYjxiGGI0YjxiJGIYY/xeJGI8Y/xf9F4kYkBiOGIsYARiOGJAYARj/F44YkRiMGJIYkRiLGIwYkxiLGJEYkxiUGIsYAxiUGJMYlRiSGJYYlRiRGJIYlxiRGJUYlxiTGJEYAxiTGJcYlBiQGIsYAxiQGJQYAxgBGJAYmBiVGJYYmRiVGJgYmRiXGJUYBRiXGJkYBRgDGJcY4gaWGLMG4gaYGJYY4waYGOIG4waaGJgYxwaaGOMGmhiZGJgYxwaZGJoYxwYFGJkYrwabGKQGsgabGK8GsgacGJsYswacGLIGswaWGJwYnRieGJ8YnxigGKEYnxieGKAYoRiiGKMYoRigGKIYnRikGJ4YnRilGKQYnhimGKAYnhikGKYYoBimGKIYpxioGKkYqRiqGKsYqRioGKoYqxijGKwYqxiqGKMYpxifGKgYpxidGJ8YqBihGKoYqBifGKEYqhihGKMYrRiuGK8YrxiwGLEYrxiuGLAYsRisGLIYsRiwGKwYrRipGK4YrRinGKkYrhirGLAYrhipGKsYsBirGKwYsxi0GLUYtRi2GLcYtRi0GLYYtxiyGLgYtxi2GLIYsxivGLQYsxitGK8YtBixGLYYtBivGLEYthixGLIYuRi6GLsYuxi8GL0Yuxi6GLwYvRi4GL4YvRi8GLgYuRi1GLoYuRizGLUYuhi3GLwYuhi1GLcYvBi3GLgYvxjAGMEYwRjCGMMYwRjAGMIYwxi+GMQYwxjCGL4Yvxi7GMAYvxi5GLsYwBi9GMIYwBi7GL0Ywhi9GL4YxRjGGMcYxxjIGMkYxxjGGMgYyRjEGMoYyRjIGMQYxRjBGMYYxRi/GMEYxhjDGMgYxhjBGMMYyBjDGMQYyxjMGM0YzRjOGM8YzRjMGM4YzxjKGNAYzxjOGMoYyxjHGMwYyxjFGMcYzBjJGM4YzBjHGMkYzhjJGMoY0RjSGNMY0xjUGNUY0xjSGNQY1RjQGNYY1RjUGNAY0RjNGNIY0RjLGM0Y0hjPGNQY0hjNGM8Y1BjPGNAY1xjYGNkY2RjaGNsY2RjYGNoY2xjWGNwY2xjaGNYY1xjZGN0Y3RjbGN4Y3RjZGNsY3hjcGJ0F3hjbGNwY1xiZBWQF1xjdGJkFmQXeGJsFmQXdGN4YmwXeGJ0F1xjTGNgY1xjRGNMY2BjVGNoY2BjTGNUY2hjVGNYY3xjgGOEY3xjiGOAY4RjgGKUY3xjhGOMY4xilGJ0Y4xjhGKUY5BjlGOYY5hidGKcY5hjlGJ0Y5BjjGOUY5BjfGOMY5RjjGJ0Y5xjoGOkY6RinGK0Y6RjoGKcY5xjmGOgY5xjkGOYY6BjmGKcY6hjpGOsY6hjnGOkY6xjpGK0Y6hjrGOwY7BitGLMY7BjrGK0Y7RjuGO8Y7xizGLkY7xjuGLMY7RjsGO4Y7RjqGOwY7RjwGOoY7hjsGLMY8RjtGPIY8hjvGPMY8hjtGO8Y8xjvGLkY8hjzGPQY9Bi5GL8Y9BjzGLkY9RjyGPYY9RjxGPIY9hj0GPcY9hjyGPQY9xj0GL8Y9hj3GPgY+Bi/GMUY+Bj3GL8Y+Rj2GPoY+Rj1GPYY+hj4GPsY+hj2GPgY+xj4GMUY+Rj6GPwY/Bj7GP0Y/Bj6GPsY/RjFGMsY/Rj7GMUY/hj8GP8Y/hj5GPwY/xj9GAAZ/xj8GP0YABn9GMsY/hj/GAEZARkAGQIZARn/GAAZAhnLGNEYAhkAGcsYAxkBGQQZAxn+GAEZBBkCGQUZBBkBGQIZBRkCGdEYAxlgBUwFAxkGGWAFYAUHGWIFYAUGGQcZYgUHGWQFAxkIGQYZBhkJGQcZBhkIGQkZBxnXGGQFBxkJGdcYAxkEGQgZCBkFGQkZCBkEGQUZCRnRGNcYCRkFGdEYChkLGQwZDBkNGQ4ZDBkLGQ0ZDhniGN8YDhkNGeIYChkPGQsZChkQGQ8ZCxkPGQ0ZERkMGRIZERkKGQwZEhkOGRMZEhkMGQ4ZExkOGd8YERkSGRQZFBkTGRUZFBkSGRMZFRnfGOQYFRkTGd8YFhkUGRcZFhkRGRQZFxkVGRgZFxkUGRUZGBkVGeQYFhkXGRkZGRkYGRoZGRkXGRgZGhnkGOcYGhkYGeQYGxkZGRwZGxkWGRkZHBkaGR0ZHBkZGRoZHRkaGecYGxkcGR4ZHhkdGR8ZHhkcGR0ZHxnnGOoYHxkdGecYIBkeGSEZIBkbGR4ZIRkeGR8ZIBkhGSIZIhnwGO0YIhkfGfAYIhkhGR8Z8BgfGeoYIxkiGSQZIxkgGSIZJBkiGe0YIxkkGSUZJRntGPEYJRkkGe0YJhknGSgZKBnxGPUYKBknGfEYJhklGScZJhkjGSUZJxklGfEYKRkoGSoZKRkmGSgZKhkoGfUYKRkqGSsZKxn1GPkYKxkqGfUYLBktGS4ZLhn5GP4YLhktGfkYLBkrGS0ZLBkpGSsZLRkrGfkYLxkuGTAZLxksGS4ZMBkuGf4YLxlKBTYFLxkxGUoFSgUxGUwFLxkyGTEZMRkDGUwFMRkyGQMZLxkwGTIZMhn+GAMZMhkwGf4YMxk0GTUZMxk2GTQZNRk0GRAZMxk1GTcZNxkQGQoZNxk1GRAZOBk3GTkZOBkzGTcZORk3GQoZOBk5GToZOhkKGREZOhk5GQoZOxk6GTwZOxk4GToZPBk6GREZOxk8GT0ZPRkRGRYZPRk8GREZPhk9GT8ZPhk7GT0ZPxk9GRYZPhk/GUAZQBkWGRsZQBk/GRYZQRlAGUIZQRk+GUAZQRlDGT4ZQhlAGRsZQRlCGUQZRBkbGSAZRBlCGRsZRRlBGUYZRhlEGUcZRhlBGUQZRxlEGSAZRRlGGUgZSBlHGUkZSBlGGUcZSRkgGSMZSRlHGSAZShlLGUwZTBlNGU4ZTBlLGU0ZThkjGSYZThlNGSMZShlIGUsZShlFGUgZSxlJGU0ZSxlIGUkZTRlJGSMZTxlQGVEZURlSGVMZURlQGVIZUxkmGSkZUxlSGSYZTxlMGVAZTxlKGUwZUBlOGVIZUBlMGU4ZUhlOGSYZVBlVGVYZVhlXGVgZVhlVGVcZWBkpGSwZWBlXGSkZVBlRGVUZVBlPGVEZVRlTGVcZVRlRGVMZVxlTGSkZWRlaGVsZWxlcGV0ZWxlaGVwZXRksGS8ZXRlcGSwZWRlbGV4ZXhldGV8ZXhlbGV0ZXxkvGTYFXxldGS8ZWRlWGVoZWRlUGVYZWhlYGVwZWhlWGVgZXBlYGSwZWRkyBRQFWRleGTIFMgVfGTQFMgVeGV8ZNAVfGTYFYBlhGWIZYBljGWEZYhlkGWUZYhlhGWQZZRlkGTYZYBliGWYZZhllGWcZZhliGWUZZxk2GTMZZxllGTYZaBlpGWoZahlrGWwZahlpGWsZbBkzGTgZbBlrGTMZaBlmGWkZaBlgGWYZaRlnGWsZaRlmGWcZaxlnGTMZbRluGW8ZbxlwGXEZbxluGXAZcRk4GTsZcRlwGTgZbRlqGW4ZbRloGWoZbhlsGXAZbhlqGWwZcBlsGTgZchlzGXQZdBl1GXYZdBlzGXUZdhk7GT4Zdhl1GTsZchlvGXMZchltGW8ZcxlxGXUZcxlvGXEZdRlxGTsZdxl0GXgZdxlyGXQZeBl2GXkZeBl0GXYZeRl2GT4Zdxl4GXoZehlDGUEZehl5GUMZehl4GXkZQxl5GT4Zexl8GX0ZfRlBGUUZfRl8GUEZexl6GXwZexl3GXoZfBl6GUEZfhl/GYAZgBlFGUoZgBl/GUUZfhl9GX8Zfhl7GX0Zfxl9GUUZgRmCGYMZgxlKGU8ZgxmCGUoZgRmAGYIZgRl+GYAZghmAGUoZhBmFGYYZhhlPGVQZhhmFGU8ZhBmDGYUZhBmBGYMZhRmDGU8ZhxmIGYkZiRlUGVkZiRmIGVQZhxmJGYoZihlZGRQFihmJGVkZhxkVBQAFhxmKGRUFFQWKGRQFhxmGGYgZhxmEGYYZiBmGGVQZixmMGY0ZjRljGWAZjRmMGWMZixmOGYwZixmPGY4ZjBmOGWMZkBmRGZIZixmQGY8ZixmRGZAZkxmUGZUZlRlgGWgZlRmUGWAZkxmNGZQZkxmLGY0ZlBmNGWAZlhmXGZgZmBloGW0ZmBmXGWgZlhmVGZcZlhmTGZUZlxmVGWgZmRmYGZoZmRmWGZgZmhmYGW0ZmRmaGZsZmxltGXIZmxmaGW0ZnBmdGZ4ZnhlyGXcZnhmdGXIZnBmbGZ0ZnBmZGZsZnRmbGXIZnxmgGaEZoRl3GXsZoRmgGXcZnxmeGaAZnxmcGZ4ZoBmeGXcZohmjGaQZpBl7GX4ZpBmjGXsZohmhGaMZohmfGaEZoxmhGXsZpRmmGacZpxl+GYEZpxmmGX4ZpRmkGaYZpRmiGaQZphmkGX4ZqBmpGaoZqhmBGYQZqhmpGYEZqBmnGakZqBmlGacZqRmnGYEZqxn/BPYEqxmsGf8E/wSsGQAFqxmtGawZrBmHGQAFrBmtGYcZqxmuGa0ZrRmEGYcZrRmuGYQZqxmqGa4ZqxmoGaoZrhmqGYQZrxmRGbAZrxmSGZEZsBmRGYsZsRmyGbMZsxmLGZMZsxmyGYsZsRmwGbIZsRmvGbAZshmwGYsZtBmzGbUZtBmxGbMZtRmzGZMZtBm2GbcZtxmWGZkZtxm2GZYZtBm1GbYZthmTGZYZthm1GZMZuBm3GbkZuBm0GbcZuRm3GZkZuhm5GbsZuhm4GbkZuxm5GZkZuhm7GbwZvBmZGZwZvBm7GZkZuhm8Gb0ZvRmcGZ8ZvRm8GZwZvhm9Gb8Zvhm6Gb0Zvxm9GZ8ZwBm/GcEZwBm+Gb8ZwRm/GZ8ZwBnBGcIZwhmfGaIZwhnBGZ8ZwBnCGcMZwxmiGaUZwxnCGaIZxBnDGcUZxBnAGcMZxRnDGaUZxhnHGcgZyBmoGasZyBnHGagZxhnFGckZxhnEGcUZyRnFGaUZxhnJGccZxxmlGagZxxnJGaUZyhnIGcsZyhnGGcgZyxnIGasZyhksBSsFyhnMGSwFLAXMGfYEyhnLGcwZzBmrGfYEzBnLGasZzRnOGZIZzxnQGdEZzRnPGc4ZzRnQGc8ZzRmSGa8Z0hmvGbEZ0hnNGa8Z1BmxGbQZ0xnVGdQZ1BnSGbEZ1BnVGdIZ1hnXGdgZ2Bm0GbgZ2BnXGbQZ1hnUGdcZ1hnTGdQZ1xnUGbQZ2RnaGdsZ2xm4GboZ2xnaGbgZ2RnYGdoZ2RnWGdgZ2hnYGbgZ3BndGd4Z3hm6Gb4Z3hndGboZ3BnbGd0Z3BnZGdsZ3RnbGboZ3xneGeAZ3xncGd4Z4BneGb4Z3xngGeEZ4Rm+GcAZ4RngGb4Z4hnhGeMZ4hnfGeEZ4xnhGcAZ4hnjGeQZ5BnAGcQZ5BnjGcAZ5RnkGeYZ5RniGeQZ5hnkGcQZ5RnmGecZ5xnEGcYZ5xnmGcQZ6BnnGekZ6BnlGecZ6RnnGcYZ6BnqGesZ6xnKGSsF6xnqGcoZ6BlCBUEF6BnrGUIFQgXrGSsF6BnpGeoZ6hnGGcoZ6hnpGcYZ7BnQGe0Z7BnRGdAZ7RnQGc0Z7hnvGfAZ8BnNGdIZ8BnvGc0Z7hntGe8Z7hnsGe0Z7xntGc0Z7hnVGdMZ7hnwGdUZ1RnwGdIZ8RnuGdMZ8hnTGdYZ8hnWGdkZ8hnxGdMZ8xnyGdkZ9BnZGdwZ9BnzGdkZ9RncGd8Z9Rn0GdwZ9hnfGeIZ9hn1Gd8Z9xniGeUZ9xn2GeIZ+BlXBVYF+RlXBfgZ+RlBBVcF+RnlGegZ+RnoGUEF+Rn3GeUZ+hnRGewZ+hn7GdEZ/BnsGe4Z/BnuGfEZ/Bn6GewZ/Rn8GfEZ/hnxGfIZ/hnyGfMZ/hn9GfEZ/xn+GfMZABr/GfMZABrzGfQZARoAGvQZARr0GfUZARr1GfYZAhoDGgQaBBoBGvYZBBoDGgEaBRoEGgYaBRoCGgQaBhoEGvYZBRoGGgcaBxr2GfcZBxoGGvYZCBoHGgkaCBoFGgcaCRoHGvcZCBpWBYUFCBr4GVYFCBoKGvgZ+BkKGvkZCBoJGgoaChr3GfkZChoJGvcZCxoMGvsZCxr7GfoZCxr6GfwZDRoLGvwZDhoNGvwZDhr8Gf0ZDxr9Gf4ZDxoOGv0ZEBoPGv4ZEBr+Gf8ZERoQGv8ZERr/GQAaEhoAGgEaEhoRGgAaExoDGgIaExoUGgMaAxoUGgEaExoVGhQaFBoSGgEaFBoVGhIaFhoCGgUaFhoTGgIaFxoFGggaFxoIGoUFFxoWGgUaFxqFBb8FGBoZGgwaGBoMGgsaGhoLGg0aGhoYGgsaGxoNGg4aGxoaGg0aHBoOGg8aHBobGg4aHRoPGhAaHRocGg8aHhoQGhEaHhodGhAaHxoRGhIaHxoeGhEaIBoVGhMaIRoVGiAaIRoSGhUaIRofGhIaIhoTGhYaIhojGhMaJBojGiIaIxogGhMaJBogGiMaJBohGiAaJRoWGhcaJRomGhYaJxomGiUaKBoXGr8FKBolGhcaJxolGigaKRq/BQkGKRooGr8FJxooGikaJhoiGhYaJxoiGiYaJxokGiIaKhorGhkaLBorGioaLBotGisaLhoZGhgaLhoqGhkaLBoqGi4aLxouGhgaMBouGi8aMBosGi4aMRoYGhoaMRovGhgaMBovGjEaMhoaGhsaMhoxGhoaMhozGjEaMRozGjAaNBobGhwaNBoyGhsaNRocGh0aNRo0GhwaNhodGh4aNhoeGh8aNho1Gh0aNxo2Gh8aOBofGiEaOBo3Gh8aORo4GiEaORohGiQaOho5GiQaEwY7GgkGOhoTBhUGOho7GhMGOhogBjwaOhoVBiAGPBogBiIGOxopGgkGOhopGjsaOhonGikaOhokGicaPRo+Gi0aPRotGiwaPRosGjAaPxo9GjAaQBo/GjAaQRozGjIaQBozGkEaQBowGjMaQhpBGjIaQxpBGkIaQxpAGkEaRBoyGjQaRBpCGjIaQxpCGkQaRRo0GjUaRRpEGjQaQxpEGkUaRhpFGjUaRxpFGkYaRxpDGkUaSBpGGjUaSRpGGkgaSRpHGkYaSho1GjYaShpIGjUaSRpIGkoaSxo2GjcaSxpMGjYaTRpMGksaTho3GjgaThpLGjcaTRpLGk4aTBpKGjYaTRpKGkwaTRpJGkoaTxpOGjgaUBpOGk8aUBpNGk4aURo4GjkaURpSGjgaUxpSGlEaUhpPGjgaUxpPGlIaUxpQGk8aVBo5GjoaVBpVGjkaVhpVGlQaVRpRGjkaVhpRGlUaVhpTGlEaPBpUGjoaVho8GiIGVhpUGjwaVxpYGj4aWRpYGlcaWRpaGlgaWxo+Gj0aWxpXGj4aWRpXGlsaXBo9Gj8aXBpdGj0aXhpdGlwaXRpbGj0aXhpbGl0aXhpZGlsaXxo/GkAaXxpgGj8aYRpgGl8aYBpcGj8aYRpcGmAaYRpeGlwaYhpAGkMaYhpjGkAaZBpjGmIaYxpfGkAaZBpfGmMaZBphGl8aZRpDGkcaZRpmGkMaZxpmGmUaZhpiGkMaZxpiGmYaZxpkGmIaaBpHGkkaaBppGkcaahppGmgaaRplGkcaahplGmkaahpnGmUaaxpJGk0aaxpsGkkabRpsGmsabBpoGkkabRpoGmwabRpqGmgabhpNGlAabhpvGk0acBpvGm4abxprGk0acBprGm8acBptGmsacRpQGlMacRpyGlAacxpyGnEachpuGlAacxpuGnIacxpwGm4adBpTGlYadBp1GlMadhp1GnQadxpWGiIGdxp0GlYadhp0GncaTwZ3GiIGdhpPBlEGdhp3Gk8GdRpxGlMadhpxGnUadhpzGnEaeBp5Gloaehp5Gngaehp7GnkafBpaGlkafBp4Gloaehp4GnwafRp8Glkafhp8Gn0afhp6GnwafxpZGl4afxp9Glkafhp9Gn8agBpeGmEagBqBGl4aghqBGoAagRp/Gl4aghp/GoEaghp+Gn8agxphGmQagxqEGmEahRqEGoMahBqAGmEahRqAGoQahRqCGoAahhpkGmcahhqHGmQaiBqHGoYahxqDGmQaiBqDGocaiBqFGoMaiRpnGmoaiRqKGmcaixqKGokaihqGGmcaixqGGooaixqIGoYajBpqGm0ajBqNGmoajhqNGowajRqJGmoajhqJGo0ajhqLGokajxptGnAajxqQGm0akRqQGo8akhpwGnMakhqPGnAakRqPGpIakBqMGm0akRqMGpAakRqOGowakxqSGnMalBqSGpMalBqRGpIaaAaVGlEGlhpoBmoGlhqVGmgGlhpzBpcalhpqBnMGlxpzBnUGlRp2GlEGlRqYGnYalhqYGpUamBpzGnYamBqZGnMalhqZGpgamRqTGnMalhqTGpkalhqUGpMamhqbGnsanBqbGpoanBqdGpsanhqdGpwanhqfGp0aoBp7GnoaoBqaGnsaoRqaGqAaoRqcGpoanhqcGqEaohp6Gn4aohqjGnoapBqjGqIapBqlGqMaphqlGqQaoxqgGnoapRqgGqMapRqhGqAaphqhGqUaphqeGqEapxqiGn4aqBqiGqcaqBqkGqIaqRqkGqgaqRqmGqQaqhp+GoIaqhqnGn4aqxqnGqoaqxqoGqcaqRqoGqsarBqqGoIarRqqGqwarRqrGqoarhqrGq0arhqpGqsarxqFGogarxqwGoUasRqwGq8asRqtGrAarhqtGrEasBqCGoUasBqsGoIarRqsGrAashqvGogasxqvGrIasxqxGq8asxq0GrEasRq0Gq4atRqIGosatRqyGogasxqyGrUathq1Gosatxq1GrYatxqzGrUauBq2GosauRq2GrgauRq3GrYauhqLGo4auhq4GosauRq4Groauxq6Go4avBq6GrsavBq5GroavRqOGpEavRq7Go4avBq7Gr0avhq9GpEavxq9Gr4avxq8Gr0awBqRGpQawBq+GpEavxq+GsAawRrAGpQawhrAGsEawhq/GsAalxrDGpYawhqXGnUGwhrDGpcawxqUGpYawxrBGpQawhrBGsMaxBrFGp8axhrFGsQaxhrHGsUaxhrIGscaxhrJGsgayBrKGssayBrJGsoayxrKGswazRqeGqYazRrOGp4axhrOGs0azhqfGp4azhrEGp8axhrEGs4azxrNGqYa0BrNGs8a0BrGGs0a0RrPGqYa0hrPGtEa0hrQGs8a0xqmGqka0xrRGqYa0hrRGtMa1BqpGq4a1BrVGqka1hrVGtQa1RrTGqka1hrTGtUa1hrSGtMa1xq0GrMa1xquGrQa1xrYGq4a2RrYGtca2BrUGq4a2RrUGtga2RrWGtQa2hqzGrca2xqzGtoa2xrcGrMa3RrcGtsa3BrXGrMa3RrXGtwa3RrZGtca3hq3Grka3hraGrca3xraGt4a3xrgGtoa4RrgGt8a4BrbGtoa4RrbGuAa4RrdGtsa4hreGrka4xreGuIa4xrfGt4a5BrfGuMa5BrhGt8a5Rq5Grwa5RriGrka5hriGuUa5hrjGuIa5BrjGuYa5xq8Gr8a5xroGrwa6RroGuca6RrqGuga6xrqGuka6BrlGrwa6hrlGuga6hrmGuUa6xrmGuoa6xrkGuYa7Bq/GsIa7BrtGr8a7hrtGuwa7hrvGu0a8BrvGu4a8RrCGnUG8RrsGsIa8hrsGvEa8hruGuwa8BruGvIa7RrnGr8a7xrnGu0a7xrpGuca8BrpGu8a8BrrGukaiQbxGnUGjAbxGokGjAbyGvEa8BqMBo0G8BryGowG8xrJGsYa9BrJGvMa9BrKGska9RrKGvQa9RrMGsoa9hrGGtAa9hr3GsYa+Br3GvYa9xrzGsYa+BrzGvca+Br0GvMa+Rr0Gvga+Rr1GvQa+hrQGtIa+hr7GtAa/Br7Gvoa/Br9Gvsa/hr9Gvwa+xr2GtAa/Rr2Gvsa/Rr4GvYa/hr4Gv0a/hr5Gvga/xrSGtYa/xoAG9IaARsAG/8aABv6GtIaARv6GgAbARv8GvoaAhv8GgEbAhv+GvwaAxvWGtkaAxsEG9YaBRsEGwMbBBv/GtYaBRv/GgQbBRsBG/8aBRsGGwEbARsGGwIbBxvZGt0aBxsIG9kaCRsIGwcbCBsDG9kaCRsDGwgbCRsFGwMbChvdGuEaChsLG90aDBsLGwobCxsHG90aDBsHGwsbDBsJGwcbDRsKG+EaDhsKGw0bDhsMGwobDxvhGuQaDxsNG+EaDhsNGw8bEBsPG+QaERsPGxAbERsOGw8bEhvkGusaEhsQG+QaERsQGxIbExsSG+saFBsSGxMbFBsRGxIbFRvrGvAaFRsTG+saFBsTGxUbFhvwGo0GFhsVG/AaFBsVGxYblQYWG40GFBuVBpcGFBsWG5UGFxsYG8waGRsYGxcbGRsaGxgbGRsbGxobGRscGxsbGxsdGx4bGxscGx0bHhsdG2oYGRsfGxwbHBsgGx0bHBsfGyAbHRtrGGoYHRsgG2sYIRvMGvUaIRsXG8waGRsXGyEbIhsjGyQbJBslGyYbJBsjGyUbJhtwGGsYJhslG3AYIhsnGyMbIxsoGyUbIxsnGygbJRt0GHAYJRsoG3QYKRv1GvkaKRsqG/UaIhsqGykbIhsfGxkbIhskGx8bHxsmGyAbHxskGyYbIBsmG2sYKhshG/UaIhshGyobIhsZGyEbKxv5Gv4aKxssG/kaLRssGysbLRsuGy8bLxswGzEbLxsuGzAbMRt5GHQYMRswG3kYLBspG/kaLRspGywbLRsiGykbLRsnGyIbLRsvGycbJxsxGygbJxsvGzEbKBsxG3QYMhszGzQbNBs1GzYbNBszGzUbNht9GHkYNhs1G30YNxv+GgIbNxs4G/4aMhs4GzcbORsGGwUbOhsGGzkbOhsCGwYbOhs3GwIbMhs3GzobMhsuGy0bMhs0Gy4bLhs2GzAbLhs0GzYbMBs2G3kYOBsrG/4aMhsrGzgbMhstGysbOxs6GzkbPBs6GzsbPBsyGzobPRsFGwkbPRs5GwUbPhs5Gz0bPhs7GzkbPBs7Gz4bPBszGzIbPBs/GzMbMxtAGzUbMxs/G0AbNRtAG30YQRs9GwkbQhs9G0EbQhs+Gz0bQxs+G0IbQxs8Gz4bQxtEG0UbRRtGG0cbRRtEG0YbRxuCGH0YRxtGG4IYQxs/GzwbQxtFGz8bPxtHG0AbPxtFG0cbQBtHG30YSBtBGwkbSRtBG0gbSRtCG0EbShtCG0kbShtDG0IbShtLG0wbTBtNG04bTBtLG00bThuHGIIYThtNG4cYShtPG0sbSxtQG00bSxtPG1AbTRuMGIcYTRtQG4wYURsJGwwbURtIGwkbUhtIG1EbUhtJG0gbShtJG1IbShtEG0MbShtMG0QbRBtOG0YbRBtMG04bRhtOG4IYUxtRGwwbVBtRG1MbVBtSG1EbVRtSG1QbVRtKG1IbVRtWG1cbVxtYG1kbVxtWG1gbWRuSGIwYWRtYG5IYWhsMGw4bWhtTGwwbWxtTG1obWxtUG1MbVRtUG1sbXBsOGxEbXBtaGw4bXRtaG1wbXRtbG1obVRtbG10bVRtPG0obVRtXG08bTxtZG1AbTxtXG1kbUBtZG4wYXhtWG1UbXhtfG1YbVhtgG1gbVhtfG2AbWBtgG5IYYRtcGxEbYhtcG2EbYhtdG1wbXhtdG2IbXhtVG10bYxtkG2UbZRtmG2cbZRtkG2YbZxuWGJIYZxtmG5YYoAZoG5cGowZoG6AGowZpG2gbYxujBqQGYxtpG6MGahsRGxQbahtrGxEbbBtrG2obbBttG2sbYxttG2wbYxtfG14bYxtlG18bXxtnG2AbXxtlG2cbYBtnG5IYaBsUG5cGaBtqGxQbaRtqG2gbaRtsG2obYxtsG2kbaxthGxEbbRthG2sbbRtiG2EbYxtiG20bYxteG2IbYxubGGQbYxukBpsYZBucGGYbZBubGJwYZhucGJYYbhuiB50HbxuiB24bbxukB6IHcBukB28bcBumB6QHcRumB3AbcRuoB6YHchuoB3EbchurB6gHcxtuG50HdBtuG3MbdBtvG24bdRtvG3QbdRtwG28bdhtwG3UbdhtxG3AbdxtxG3YbdxtyG3EbeBtzG50HeRtzG3gbeRt0G3Mbeht0G3kbeht1G3Qbext1G3obext2G3UbfBt2G3sbfBt3G3YbfRt4G50Hfht4G30bfht5G3gbfxt5G34bfxt6G3kbgBt6G38bgBt7G3obgRt7G4AbgRt8G3sbght9G50Hgxt9G4Ibgxt+G30bhBt+G4MbhBt/G34bhRt/G4QbhRuAG38bhhuAG4UbhhuBG4AbhxuCG50HiBuCG4cbiBuDG4IbiRuDG4gbiRuEG4MbihuEG4kbihuFG4QbixuFG4obixuGG4UbjBuPB40bjBuOG48HjxuOG4wbjhuSB48HjxuSB44bjxuTB5IHkBuNG5EbkBuSG40bkxuSG5AbkhuMG40bkxuMG5IbkxuPG4wbkxuTB48blBuRG5UblBuWG5EblxuWG5QblhuQG5EblxuQG5YblxuTG5AblxuTB5MbmBuVG5kbmBuaG5UbmxuaG5gbmhuUG5UbmxuUG5obmxuXG5QbnBuZG50bnBueG5kbnxueG5wbnhuYG5kbnxuYG54bnxubG5gboBudG6EboBuiG50boxuiG6AbohucG50boxucG6IboxufG5wbpBuhG6UbpBumG6EbpxumG6QbphugG6EbpxugG6YbpxujG6AbqBulG6kbqBuqG6UbqxuqG6gbqhukG6UbqxukG6obqxunG6QbrBupG60brBuuG6kbrxuuG6wbrhuoG6kbrxuoG64brxurG6gbsBusG60bsRusG7AbsRuvG6wbshutG7Mbshu0G60btRu0G7IbthuzG68EthuyG7MbtRuyG7YbFwW2G68EtRviBLcbtRsXBeIEtRu2GxcFtBuwG60btRuwG7QbtRuxG7AbuBuWB5QHuRuWB7gbuRuYB5YHuhuYB7kbuhuaB5gHuxuaB7obuxudB5oHvBudB7sbvRu4G5QHvhu4G70bvhu5G7gbvxu5G74bvxu6G7kbvBu6G78bvBu7G7obwBuTB5cbwBvBG5MHwhvBG8AbwhvDG8EbxBvDG8IbxBvFG8MbxhvFG8QbxhvHG8UbyBvHG8YbwRuUB5MHwxuUB8Ebwxu9G5QHxRu9G8MbxRu+G70bxxu+G8Ubxxu/G74byBu/G8cbyBu8G78byBudB7wbyRvCG8AbyhvCG8kbyhvEG8IbyxvEG8obyxvGG8QbzBvGG8sbzBvIG8YbzRuXG5sbzRvAG5cbzhvAG80bzhvJG8AbzxvJG84bzxvKG8kb0BvKG88b0BvLG8obzBvLG9AbzBuHG50HzBvRG4cbhxvSG4gbhxvRG9IbiBvTG4kbiBvSG9MbiRvUG4obiRvTG9QbihvUG4sbzBudB8gb1RvWG9cb1xvYG9kb1xvWG9gb2RvaG9sb2RvYG9ob2xvcG90b2xvaG9wb3RveG4sb3RvcG94b3xubG58b3xvNG5sb4BvNG98b4BvhG80b4hvhG+Ab4hvjG+Eb5BvjG+Ib5BvlG+Mb1RvlG+Qb1RvRG8wb1RvXG9Eb0RvZG9Ib0RvXG9kb0hvbG9Mb0hvZG9sb0xvdG9Qb0xvbG90b1BvdG4sb4RvOG80b4xvOG+Eb4xvPG84b5RvPG+Mb5RvQG88b1RvQG+Ub1RvMG9Ab5hvnG+gb6BvpG+ob6BvnG+kb6hvrG+wb6hvpG+sb7BvtG+4b7BvrG+0b7hvvG94b7hvtG+8b8BufG6Mb8BvfG58b8RvfG/Ab8RvyG98b8xvyG/Eb8xv0G/Ib9Rv0G/Mb9Rv2G/Qb5hv2G/Ub5hvWG9Ub5hvoG9Yb1hvqG9gb1hvoG+ob2BvsG9ob2BvqG+wb2hvuG9wb2hvsG+4b3BvuG94b8hvgG98b9BvgG/Ib9BviG+Ab9hviG/Qb9hvkG+Ib5hvkG/Yb5hvVG+Qb9xvxG/Ab+BvxG/cb+BvzG/Eb+RvzG/gb+Rv1G/Mb+hv1G/kb+hvmG/Ub+hv7G/wb/Bv9G/4b/Bv7G/0b/hv/GwAc/hv9G/8bABwBHAIcABz/GwEcAhwDHO8bAhwBHAMcBByjG6cbBBzwG6MbBRzwGwQcBRz3G/AbBhz3GwUcBhz4G/cbBxz4GwYcBxz5G/gb+hv5Gwcc+hvnG+Yb+hv8G+cb5xv+G+kb5xv8G/4b6RsAHOsb6Rv+GwAc6xsCHO0b6xsAHAIc7RsCHO8bCBwEHKcbCRwEHAgcCRwFHAQcChwFHAkcChwGHAUcCxwGHAocCxwHHAYcDBwHHAscDBz6GwccDBwNHA4cDhwPHBAcDhwNHA8cEBwRHBIcEBwPHBEcEhwTHBQcEhwRHBMcFBwVHAMcFBwTHBUcFhynG6sbFhwIHKcbFxwIHBYcFxwJHAgcGBwJHBccGBwKHAkcGRwKHBgcGRwLHAocDBwLHBkcDBz7G/obDBwOHPsb+xsQHP0b+xsOHBAc/RsSHP8b/RsQHBIc/xsUHAEc/xsSHBQcARwUHAMcGhwNHAwcGhwbHA0cDRwcHA8cDRwbHBwcDxwdHBEcDxwcHB0cERweHBMcERwdHB4cExweHBUcHxwXHBYcIBwXHB8cIBwYHBccIRwYHCAcIRwZHBgcGhwZHCEcGhwMHBkcGxwiHBwcHBwjHB0cHBwiHCMcHRwkHB4cHRwjHCQcHhwlHBUcHhwkHCUcJhyrG68bJhwWHKsbJxwWHCYcJxwfHBYcKBwfHCccKBwgHB8cKRwgHCgcKRwhHCAcGhwhHCkcKhwnHCYcKxwnHCocKxwoHCccLBwoHCscLBwpHCgcLRwpHCwcLRwaHCkcLRwuHC8cLxwwHDEcLxwuHDAcMRwyHDMcMRwwHDIcMxw0HDUcMxwyHDQcNRwKBSUcNRw0HAoFLRwbHBocLRwvHBscGxwxHCIcGxwvHDEcIhwzHCMcIhwxHDMcIxw1HCQcIxwzHDUcJBw1HCUcNhyvG7EbNhwmHK8bNxwmHDYcNxwqHCYcOBwqHDccOBwrHCocORwrHDgcORwsHCscLRwsHDkcOhwuHC0cOhw7HC4cLhw8HDAcLhw7HDwcMBw9HDIcMBw8HD0cMhw+HDQcMhw9HD4cNBw+HAoFPxw3HDYcQBw3HD8cQBw4HDccQRw4HEAcQRw5HDgcOhw5HEEcOhwtHDkc4QRCHOIE5ARCHOEE5ARDHEIc5gRDHOQE5gREHEMcOhzmBOgEOhxEHOYEOhwCBTscOhzoBAIFOxwEBTwcOxwCBQQFPBwGBT0cPBwEBQYFPRwIBT4cPRwGBQgFPhwIBQoFRRyxG7UbRRw2HLEbRhw2HEUcRhw/HDYcRxw/HEYcRxxAHD8cSBxAHEccSBxBHEAcOhxBHEgctxtFHLUbQhy3G+IEQhxFHLcbQhxGHEUcQxxGHEIcQxxHHEYcRBxHHEMcRBxIHEccOhxIHEQcoxhJHEocShxLHEwcShxJHEscTBxNHE4cTBxLHE0coxhPHEkcoxiiGE8cSRxQHEscSRxPHFAcSxxQHE0crBhRHFIcUhxTHFQcUhxRHFMcVBxOHFUcVBxTHE4cUhxUHFYcVhxVHFccVhxUHFUcrBhKHFEcrBijGEocURxMHFMcURxKHEwcUxxMHE4cshhSHFgcshisGFIcWBxWHFkcWBxSHFYcWRxWHFccuBhaHFscWxxcHF0cWxxaHFwcXRxXHF4cXRxcHFccWxxdHF8cXxxeHGAcXxxdHF4cuBhYHFocuBiyGFgcWhxZHFwcWhxYHFkcXBxZHFccvhhbHGEcvhi4GFscYRxfHGIcYRxbHF8cYhxfHGAcxBhjHGQcZBxlHGYcZBxjHGUcZhxgHGccZhxlHGAcxBhhHGMcxBi+GGEcYxxiHGUcYxxhHGIcZRxiHGAcyhhoHGkcaRxqHGscaRxoHGocaxxnHGwcaxxqHGccyhhkHGgcyhjEGGQcaBxmHGocaBxkHGYcahxmHGcc0BhtHG4cbhxvHHAcbhxtHG8ccBxsHHEccBxvHGwcbhxwHHIcchxxHHMcchxwHHEc0BhpHG0c0BjKGGkcbRxrHG8cbRxpHGscbxxrHGwc1hhuHHQc1hjQGG4cdBxyHHUcdBxuHHIcdRxyHHMc3Bh2HHccdxx4HHkcdxx2HHgceRxzHHoceRx4HHMcdxx5HHscexx6HLcGexx5HHoc3Bh0HHYc3BjWGHQcdhx1HHgcdhx0HHUceBx1HHMcnQV3HLgGnQXcGHccuAZ7HLkGuAZ3HHscuQZ7HLcGfBx9HH4cfBx/HH0cgBx/HHwcgByBHH8cghyBHIAcghyDHIEchByDHIIchByFHIMchhyFHIQchhyHHIUciByHHIYciByJHIccihyJHIgcihyLHIkcjByLHIocjByNHIscjhyNHIwcjhyPHI0ckByPHI4ckByRHI8ckhyRHJAckhyTHJEclByTHJIclByVHJMclhyVHJQclhyXHJUcmByXHJYcmByZHJccmhyZHJgcmxx+HJwcmxydHH4cnhydHJscnhyAHJ0cnxyAHJ4cnxygHIAcoRygHJ8coRyiHKAcoxyiHKEcoxykHKIcpRykHKMcpRymHKQcpxymHKUcpxyoHKYcqRyoHKccqRyqHKgcqxyqHKkcqxysHKocrRysHKscrRyuHKwcrxyuHK0crxywHK4csRywHK8csRyyHLAcsxyyHLEcsxy0HLIctRy0HLMctRy2HLQctxy2HLUcnRx8HH4cgBx8HJ0coByCHIAcohyCHKAcohyEHIIcpByEHKIcpByGHIQcphyGHKQcphyIHIYcqByIHKYcqByKHIgcqhyKHKgcqhyMHIocrByMHKocrByOHIwcrhyOHKwcrhyQHI4csByQHK4csBySHJAcshySHLAcshyUHJIctByUHLIctByWHJQcthyWHLQcthyYHJYctxyYHLYctxyaHJgcuBycHLkcuBybHJwcuhybHLgcuhy7HJscvBy7HLocvBy9HLscvhy9HLwcvhy/HL0cwBy/HL4cwBzBHL8cwhzBHMAcwhzDHMEcxBzDHMIcxBzFHMMcxhzFHMQcxhzHHMUcyBzHHMYcyBzJHMccyhzJHMgcyhzLHMkczBzLHMoczBzNHMsczhzNHMwczhzPHM0c0BzPHM4c0BzRHM8c0hzRHNAc0hzTHNEc1BzTHNIcuxyeHJscvRyeHLscvRyfHJ4cvxyfHL0cvxyhHJ8cwRyhHL8cwRyjHKEcwxyjHMEcwxylHKMcxRylHMMcxRynHKUcxxynHMUcxxypHKccyRypHMccyRyrHKkcyxyrHMkcyxytHKsczRytHMsczRyvHK0czxyvHM0czxyxHK8c0RyxHM8c0RyzHLEc0xyzHNEc0xy1HLMc1By1HNMc1By3HLUc1Ry5HNYc1Ry4HLkc1xy4HNUc1xy6HLgc2By6HNcc2BzZHLoc2hzZHNgc2hzbHNkc3BzbHNoc3BzdHNsc3hzdHNwc3hzfHN0c4BzfHN4c4BzhHN8c4hzhHOAc4hzjHOEc5BzjHOIc5BzlHOMc5hzlHOQc5hznHOUc6BznHOYc6BzpHOcc6hzpHOgc6hzrHOkc7BzrHOoc7BztHOsc7hztHOwc7hzvHO0c8BzvHO4c2Ry8HLoc2xy8HNkc2xy+HLwc3Ry+HNsc3RzAHL4c3xzAHN0c3xzCHMAc4RzCHN8c4RzEHMIc4xzEHOEc4xzGHMQc5RzGHOMc5RzIHMYc5xzIHOUc5xzKHMgc6RzKHOcc6RzMHMoc6xzMHOkc6xzOHMwc7RzOHOsc7RzQHM4c7xzQHO0c7xzSHNAc8BzSHO8c8BzUHNIc8RzWHPIc8RzzHNYc9BzzHPEc9Bz1HPMc9hz1HPQc9hz3HPUc+Bz3HPYc+Bz5HPcc+hz5HPgc+hz7HPkc/Bz7HPoc/Bz9HPsc/hz9HPwc/hz/HP0cAB3/HP4cAB0BHf8cAh0BHQAdAh0DHQEdBB0DHQIdBB0FHQMdBh0FHQQdBh0HHQUdCB0HHQYdCB0JHQcdCh0JHQgdCh0LHQkdDB0LHQodDB0NHQsdDh0NHQwd8xzVHNYc9RzVHPMc9RzXHNUc9xzXHPUc9xzYHNcc+RzYHPcc+RzaHNgc+xzaHPkc+xzcHNoc/RzcHPsc/RzeHNwc/xzeHP0c/xzgHN4cAR3gHP8cAR3iHOAcAx3iHAEdAx3kHOIcBR3kHAMdBR3mHOQcBx3mHAUdBx3oHOYcCR3oHAcdCR3qHOgcCx3qHAkdCx3sHOocDR3sHAsdDR3uHOwcDh3uHA0dDh3wHO4cDx3yHBAdDx0RHfIcEh0RHQ8dEh0THREdFB0THRIdFB0VHRMdFh0VHRQdFh0XHRUdGB0XHRYdGB0ZHRcdGh0ZHRgdGh0bHRkdHB0bHRodHB0dHRsdHh0dHRwdHh0fHR0dIB0fHR4dIB0hHR8dIh0hHSAdIh0jHSEdJB0jHSIdJB0lHSMdJh0lHSQdJh0nHSUdKB0nHSYdKB0pHScdKh0pHSgdKh0rHSkdLB0rHSodER3xHPIcEx3xHBEdEx30HPEcFR30HBMdFR32HPQcFx32HBUdFx34HPYcGR34HBcdGR36HPgcGx36HBkdGx38HPocHR38HBsdHR3+HPwcHx3+HB0dHx0AHf4cIR0AHR8dIR0CHQAdIx0CHSEdIx0EHQIdJR0EHSMdJR0GHQQdJx0GHSUdJx0IHQYdKR0IHScdKR0KHQgdKx0KHSkdKx0MHQodLB0MHSsdLB0OHQwdLR0QHS4dLR0PHRAdLx0PHS0dLx0wHQ8dMR0wHS8dMR0yHTAdMx0yHTEdMx00HTIdNR00HTMdNR02HTQdNx02HTUdNx04HTYdOR04HTcdOR06HTgdOx06HTkdOx08HTodPR08HTsdPR0+HTwdPx0+HT0dPx1AHT4dQR1AHT8dQR1CHUAdQx1CHUEdQx1EHUIdRR1EHUMdRR1GHUQdRx1GHUUdRx1IHUYdSR1IHUcdMB0SHQ8dMh0SHTAdMh0UHRIdNB0UHTIdNB0WHRQdNh0WHTQdNh0YHRYdOB0YHTYdOB0aHRgdOh0aHTgdOh0cHRodPB0cHTodPB0eHRwdPh0eHTwdPh0gHR4dQB0gHT4dQB0iHSAdQh0iHUAdQh0kHSIdRB0kHUIdRB0mHSQdRh0mHUQdRh0oHSYdSB0oHUYdSB0qHSgdSR0qHUgdSR0sHSodSh0uHUsdSh1MHS4dTR1MHUodTR0vHUwdTh0vHU0dTh1PHS8dUB1PHU4dUB1RHU8dUh1RHVAdUh1THVEdVB1THVIdVB1VHVMdVh1VHVQdVh1XHVUdWB1XHVYdWB1ZHVcdWh1ZHVgdWh1bHVkdXB1bHVodXB1dHVsdXh1dHVwdXh1fHV0dYB1fHV4dYB1hHV8dYh1hHWAdYh1jHWEdZB1jHWIdZB1lHWMdZh1lHWQdTB0tHS4dLx0tHUwdTx0xHS8dUR0xHU8dUR0zHTEdUx0zHVEdUx01HTMdVR01HVMdVR03HTUdVx03HVUdVx05HTcdWR05HVcdWR07HTkdWx07HVkdWx09HTsdXR09HVsdXR0/HT0dXx0/HV0dXx1BHT8dYR1BHV8dYR1DHUEdYx1DHWEdYx1FHUMdZR1FHWMdZR1HHUUdZh1HHWUdZh1JHUcdZx1LHWgdZx1KHUsdaR1KHWcdaR1NHUodah1NHWkdah1rHU0dbB1rHWodbB1tHWsdbh1tHWwdbh1vHW0dcB1vHW4dcB1xHW8dch1xHXAdch1zHXEddB1zHXIddB11HXMddh11HXQddh13HXUdeB13HXYdeB15HXcdeh15HXgdeh17HXkdfB17HXodfB19HXsdfh19HXwdfh1/HX0dgB1/HX4dgB2BHX8dgh2BHYAdax1OHU0dbR1OHWsdbR1QHU4dbx1QHW0dbx1SHVAdcR1SHW8dcR1UHVIdcx1UHXEdcx1WHVQddR1WHXMddR1YHVYddx1YHXUddx1aHVgdeR1aHXcdeR1cHVodex1cHXkdex1eHVwdfR1eHXsdfR1gHV4dfx1gHX0dfx1iHWAdgR1iHX8dgR1kHWIdgh1kHYEdgh1mHWQdgx1oHYQdgx2FHWgdhh2FHYMdhh2HHYUdiB2HHYYdiB1qHYcdiR1qHYgdiR2KHWodix2KHYkdix2MHYodjR2MHYsdjR2OHYwdjx2OHY0djx2QHY4dkR2QHY8dkR2SHZAdkx2SHZEdkx2UHZIdlR2UHZMdlR2WHZQdlx2WHZUdlx2YHZYdmR2YHZcdmR2aHZgdmx2aHZkdmx2cHZodnR2cHZsdnR2eHZwdnx2eHZ0dhR1nHWgdhx1nHYUdhx1pHWcdah1pHYcdih1sHWodjB1sHYodjB1uHWwdjh1uHYwdjh1wHW4dkB1wHY4dkB1yHXAdkh1yHZAdkh10HXIdlB10HZIdlB12HXQdlh12HZQdlh14HXYdmB14HZYdmB16HXgdmh16HZgdmh18HXodnB18HZodnB1+HXwdnh1+HZwdnh2AHX4dnx2AHZ4dnx2CHYAdoB2EHaEdoB2iHYQdox2iHaAdox2kHaIdpR2kHaMdpR2mHaQdpx2mHaUdpx2oHaYdqR2oHacdqR2qHagdqx2qHakdqx2sHaodrR2sHasdrR2uHawdrx2uHa0drx2wHa4dsR2wHa8dsR2yHbAdsx2yHbEdsx20HbIdtR20HbMdtR22HbQdtx22HbUdtx24HbYduR24HbcduR26Hbgdux26Hbkdux28HbodvR28Hbsdoh2DHYQdpB2DHaIdpB2GHYMdph2GHaQdph2IHYYdqB2IHaYdqB2JHYgdqh2JHagdqh2LHYkdrB2LHaodrB2NHYsdrh2NHawdrh2PHY0dsB2PHa4dsB2RHY8dsh2RHbAdsh2THZEdtB2THbIdtB2VHZMdth2VHbQdth2XHZUduB2XHbYduB2ZHZcduh2ZHbgduh2bHZkdvB2bHbodvB2dHZsdvR2dHbwdvR2fHZ0dKgahHQoFKgagHaEdKwagHSoGKwa+HaAdLAa+HSsGLAa/Hb4dLQa/HSwGLQbAHb8dLgbAHS0GLgbBHcAdLwbBHS4GLwbCHcEdMAbCHS8GMAbDHcIdMQbDHTAGMQbEHcMdMgbEHTEGMgbFHcQdMwbFHTIGMwbGHcUdNAbGHTMGNAbHHcYdNQbHHTQGNQbIHccdNwbIHTUGNwbJHcgdOQbJHTcGOQbKHckdOgbKHTkGvh2jHaAdvx2jHb4dvx2lHaMdwB2lHb8dwB2nHaUdwR2nHcAdwR2pHacdwh2pHcEdwh2rHakdwx2rHcIdwx2tHasdxB2tHcMdxB2vHa0dxR2vHcQdxR2xHa8dxh2xHcUdxh2zHbEdxx2zHcYdxx21HbMdyB21HccdyB23HbUdyR23HcgdyR25Hbcdyh25Hckdyh27HbkdOga7HcodOga9HbsdtwZ6HLsGyx3MHc0dyx3OHcwdzx3NHdAdzx3LHc0d0R3QHdId0R3PHdAd0x3SHdQd0x3RHdId1R3UHdYd1R3THdQd1x3WHdgd1x3VHdYd2R3YHdod2R3XHdgd2x3aHdwd2x3ZHdod3R3bHdwd3R3cHd4d3x3eHeAd3x3gHboG3x3dHd4d3x26Br0G4R3iHc4d4R3OHcsd4x3LHc8d4x3hHcsd5B3PHdEd5B3jHc8d5R3RHdMd5R3kHdEd5h3THdUd5h3lHdMd5x3VHdcd5x3mHdUd6B3XHdkd6B3nHdcd6R3oHdkd6R3ZHdsd6h3bHd0d6h3pHdsd6x29Br4G6x3qHd0d6x3fHb0G6x3dHd8d7B3tHeId7B3iHeEd7h3sHeEd7h3hHeMd7x3uHeMd7x3jHeQd8B3vHeQd8B3kHeUd8R3lHeYd8R3wHeUd8h3mHecd8h3xHeYd8x3nHegd8x3yHecd9B3oHekd9B3zHegd9R3pHeod9R30Hekd9h31Heod9h2+BrwG9h3qHesd9h3rHb4G9x34He0d9x3tHewd+R3sHe4d+R33Hewd+h3uHe8d+h35He4d+x36He8d+x3vHfAd/B3wHfEd/B37HfAd/R3xHfId/R38HfEd/h3yHfMd/h39HfId/x3zHfQd/x3+HfMdAB70HfUdAB7/HfQdAR68Br8GAR72HbwGAR71HfYdAR4AHvUdAh4DHvgdAh74HfcdBB73HfkdBB4CHvcdBR4EHvkdBR75HfodBh4FHvodBh76HfsdBx4GHvsdBx77HfwdCB4HHvwdCB78Hf0dCR4IHv0dCR79Hf4dCh4JHv4dCh7+Hf8dCx7/HQAeCx4KHv8dDB4AHgEeDB4LHgAeDB6/BsMGDB4BHr8GDR4OHgMeDR4DHgIeDx4EHgUeDx4NHgIeDx4CHgQeEB4PHgUeER4FHgYeER4QHgUeEh4GHgceEh4HHggeEh4RHgYeEx4SHggeFB4THggeFB4JHgoeFB4IHgkeFR4UHgoeFh4KHgseFh4VHgoeFx4WHgseFx4MHsMGFx7DBsIGFx7CBsQGFx4LHgweGB4ZHg4eGB4OHg0eGh4NHg8eGh4YHg0eGx4PHhAeGx4aHg8eHB4QHhEeHB4RHhIeHB4bHhAeHR4cHhIeHh4THhQeHh4SHhMeHh4dHhIeHx4eHhQeIB4UHhUeIB4fHhQeIR4VHhYeIR4gHhUeIh4WHhceIh4XHsQGIh4hHhYeIx4kHhkeIx4YHhoeIx4ZHhgeJR4jHhoeJh4aHhseJh4lHhoeJx4bHhweJx4mHhseKB4cHh0eKB4nHhweKR4dHh4eKR4oHh0eKh4eHh8eKh4pHh4eKx4fHiAeKx4qHh8eLB4rHiAeLB4gHiEeLR4sHiEeLR7EBsEGLR4iHsQGLR4hHiIeLh4vHiQeLh4kHiMeMB4uHiMeMB4jHiUeMR4mHiceMR4wHiUeMR4lHiYeMh4xHiceMx4nHigeMx4yHiceNB4oHikeNB4zHigeNR4pHioeNR40HikeNh4qHiseNh41HioeNx4sHi0eNx42HiseNx4rHiweOB4tHsEGOB7BBsAGOB43Hi0eOR46Hi8eOR5NHDoeOR5OHE0cOR4vHi4eOx45Hi4eOx5OHDkeOx5VHE4cOx4uHjAePB5VHDsePB4xHjIePB5XHFUcPB4wHjEePB47HjAePR5eHFccPR5XHDwePR48HjIePh49HjIePh5gHF4cPh4yHjMePh4zHjQePh5eHD0ePx5gHD4ePx5nHGAcPx5sHGccPx4+HjQeQB40HjUeQB4/HjQeQB5sHD8eQR5xHGwcQR41HjYeQR5sHEAeQR5AHjUeQh5zHHEcQh56HHMcQh42HjceQh5BHjYeQh43HjgeQh5xHEEeQx67BnocQx7ABrsGQx44HsAGQx56HEIeQx5CHjgeRB6aHLccRB5FHpocRh63HNQcRh5EHrccRx7UHPAcRx5GHtQcSB7wHA4dSB5HHvAcSR4OHSwdSR5IHg4dSh4sHUkdSh5JHiwdSx5JHWYdSx5KHkkdTB5mHYIdTB5LHmYdTR5MHoIdTR6CHZ8dTh6fHb0dTh69HToGTh5NHp8dTh46BlMGTx5QHkUeTx5FHkQeUR5EHkYeUR5PHkQeUh5GHkceUh5RHkYeUx5HHkgeUx5SHkceVB5IHkkeVB5THkgeVR5JHkoeVR5UHkkeVh5KHkseVh5VHkoeVx5WHkseVx5LHkweWB5MHk0eWB5XHkweWR5TBlQGWR5YHk0eWR5OHlMGWR5NHk4eWh5bHlAeWh5QHk8eXB5aHk8eXB5PHlEeXR5cHlEeXR5RHlIeXh5dHlIeXh5SHlMeXx5THlQeXx5eHlMeYB5UHlUeYB5fHlQeYR5VHlYeYR5gHlUeYh5WHlceYh5hHlYeYx5XHlgeYx5iHlceZB5jHlgeZB5UBlIGZB5YHlkeZB5ZHlQGZR5mHlseZR5bHloeZx5aHlweZx5lHloeaB5cHl0eaB5nHlweaR5dHl4eaR5oHl0eah5eHl8eah5fHmAeah5pHl4eax5qHmAebB5gHmEebB5rHmAebR5hHmIebR5sHmEebh5iHmMebh5tHmIebx5SBlUGbx5kHlIGbx5jHmQebx5uHmMecB5xHmYecB5mHmUech5lHmcech5wHmUecx5yHmcecx5nHmgedB5zHmgedB5oHmkedR50HmkedR5pHmoedh51Hmoedh5qHmsedx52Hmsedx5rHmweeB53HmweeB5sHm0eeR5tHm4eeR54Hm0eeh5uHm8eeh55Hm4eeh5VBncGeh5vHlUGex58HnEeex5xHnAefR5wHnIefR5yHnMefR57HnAefh59HnMefx5zHnQefx5+HnMegB50HnUegB5/HnQegR51HnYegR6AHnUegh52Hncegh6BHnYegx53Hngegx6CHncehB54HnkehB6DHngehB55HnoehR56HncGhR53BngGhR6EHnoehh6HHnwehh58HnseiB57Hn0eiB6GHnseiR59Hn4eiR6IHn0eih5+Hn8eih6JHn4eix5/HoAeix6KHn8ejB6AHoEejB6LHoAejR6BHoIejR6MHoEejh6CHoMejh6NHoIejx6DHoQejx6OHoMekB54BnYGkB6PHoQekB6FHngGkB6EHoUekR6SHocekR6HHoYekx6GHogekx6RHoYelB6IHokelB6THogelR6JHooelR6UHokelh6VHooelh6KHoselx6LHowelx6WHosemB6MHo0emB6XHowemR6YHo0emR6NHo4emR6OHo8emh6ZHo8emh6PHpAemx6aHpAemx52BnkGmx55BrQGmx6QHnYGnB6dHpIenB6SHpEenh6cHpEenh6RHpMenx6eHpMenx6THpQeoB6UHpUeoB6fHpQeoR6VHpYeoR6gHpUeoh6WHpceoh6hHpYeox6XHpgeox6iHpcepB6YHpkepB6jHpgepR6ZHpoepR6kHpkeph6bHrQGph6aHpseph6lHpoepx6dHpwepx6oHp0epx6pHqgepx6qHqkeqx6nHpweqx6qHqceqx6sHqoeqx6cHp4erR6rHp4erR6uHqwerR6sHqserR6eHp8erx6uHq0erx6tHp8erx6fHqAerx6wHq4erx6xHrAesh6xHq8esh6vHqAesh6gHqEesh6hHqIesx60HrEesx61HrQesx6xHrIesx6yHqIeth61HrMeth63HrUeth6iHqMeth6zHqIeuB62HqMeuB63HrYeuB6jHqQeuB6kHqUeuR63HrgeuR66HrceuR67HroeuR64HqUevB62BrsevB6mHrQGvB60BrUGvB61BrYGvB6lHqYevB67HrkevB65HqUezR2pHqoezR3MHake0B2qHqwe0B3NHaoe0h2sHq4e0h3QHawe1B2uHrAe1B3SHa4e1h2wHrEe1h3UHbAe2B2xHrQe2B3WHbEe2h20HrUe2h3YHbQe3B21Hrce3B3aHbUe3h23Hroe3h3cHbce4B26Hrse4B3eHboeuga7HrYGugbgHbsevR6+Hr8ewB69Hr8ewB6/HsEewh7DHr0ewh69HsAexB7FHsMexB7DHsIexh7HHsUexh7FHsQeyB7JHsceyB7HHsYeyh7LHskeyh7JHsgezB7NHssezB7LHsoezh7PHs0ezh7NHswe0B7RHs8e0B7PHs4e0h7THtEe0h5mBdMe0h6fBWYF0h7RHtAe1B7BHtUe1B7AHsEe1h7AHtQe1h7CHsAe1x7CHtYe1x7EHsIe2B7EHtce2B7GHsQe2R7GHtge2R7IHsYe2h7KHsge2h7IHtke2x7MHsoe2x7KHtoe3B7MHtse3B7OHswe3R7QHs4e3R7OHtwe3h7SHtAe3h6fBdIe3h7BBZ8F3h7QHt0e3x7VHuAe3x7UHtUe4R7WHtQe4R7UHt8e4h7XHtYe4h7WHuEe4x7YHtce4x7XHuIe5B7ZHtge5B7YHuMe5R7ZHuQe5R7aHtke5h7bHtoe5h7aHuUe5x7cHtse5x7bHuYe6B7cHuce6B7dHtwe6R7eHt0e6R7dHuge6R7BBd4e6R7RBcEF6h7gHuse6h7rHuwe6h7fHuAe7R7fHuoe7R7hHt8e7h7iHuEe7h7hHu0e7x7iHu4e7x7jHuIe8B7kHuMe8B7jHu8e8R7lHuQe8R7kHvAe8h7mHuUe8h7lHvEe8x7nHuYe8x7mHvIe9B7oHuce9B7nHvMe9R7oHvQe9R7pHuge9R7iBdEF9R7RBeke9h7qHuwe9x7qHvYe9x7tHuoe+B7tHvce+B7uHu0e+R7uHvge+R7vHu4e+h7vHvke+h7wHu8e+x7wHvoe+x7yHvEe+x7xHvAe/B7yHvse/R70HvMe/R7zHvIe/R7yHvwe/h70Hv0e/x71HvQe/x7iBfUe/x70Hv4e/x7qBeIFAB/sHgEfAB/2HuweAh/2HgAfAh/3HvYeAx/5HvgeAx/4HvceAx/3HgIfBB/5HgMfBR/6HvkeBR/5HgQfBh/7HvoeBh/6HgUfBx/8HvseBx/7HgYfCB/9HvweCB/8HgcfCR/+Hv0eCR/9HggfCh//Hv4eCh/qBf8eCh/yBeoFCh+ZBPIFCh/+HgkfCx8BHwwfCx8AHwEfDR8CHwAfDR8DHwIfDR8AHwsfDh8DHw0fDx8EHwMfDx8DHw4fEB8FHwQfEB8GHwUfEB8EHw8fER8GHxAfEh8IHwcfEh8HHwYfEh8GHxEfEx8JHwgfEx8IHxIfFB8JHxMfFR8JHxQfFR+ZBAofFR8KHwkfFh8MHxcfFh8LHwwfGB8LHxYfGB8NHwsfGR8OHw0fGR8NHxgfGh8OHxkfGh8PHw4fGx8PHxofGx8QHw8fHB8QHxsfHB8RHxAfHR8SHxEfHR8RHxwfHh8THxIfHh8SHx0fHx8UHxMfHx8THx4fIB8VHxQfIB+ZBBUfIB8UHx8fIB+aBJkEIR8XHyIfIR8iHyMfIR8WHxcfJB8YHxYfJB8WHyEfJR8ZHxgfJR8YHyQfJR8aHxkfJh8aHyUfJx8aHyYfJx8bHxofKB8cHxsfKB8bHycfKB8dHxwfKR8dHygfKh8eHx0fKh8dHykfKx8fHx4fKx8eHyofLB8gHx8fLB+aBCAfLB8fHysfLB+bBJoELR8hHyMfLh8kHyEfLh8hHy0fLx8lHyQfLx8kHy4fLx8mHyUfMB8mHy8fMR8nHyYfMR8oHycfMR8mHzAfMh8pHygfMh8oHzEfMx8pHzIfNB8qHykfNB8pHzMfNR8rHyofNR8sHysfNR8qHzQfNh+bBCwfNh+cBJsENh8sHzUfNx8jHzgfNx8tHyMfOR8uHy0fOR8tHzcfOh8uHzkfOh8vHy4fOx8wHy8fOx8vHzofPB8wHzsfPB8xHzAfPB8yHzEfPR8yHzwfPh8yHz0fPh8zHzIfPx8zHz4fPx80HzMfQB80Hz8fQB81HzQfQR82HzUfQR81H0AfQR+dBJwEQR+cBDYfQh84H0MfQh83HzgfRB85HzcfRB83H0IfRR86HzkfRR85H0QfRh87HzofRh86H0UfRx88HzsfRx87H0YfSB89HzwfSB88H0cfSR8+Hz0fSR89H0gfSh8+H0kfSh8/Hz4fSx8/H0ofSx9AHz8fTB+dBEEfTB9AH0sfTB+eBJ0ETB9BH0AfTR9DH04fTR9CH0MfTx9EH0IfTx9CH00fUB9FH0QfUB9EH08fUR9GH0UfUR9HH0YfUR9FH1AfUh9HH1EfUx9IH0cfUx9JH0gfUx9HH1IfVB9JH1MfVR9KH0kfVR9JH1QfVh9LH0ofVh9KH1UfVx9MH0sfVx+eBEwfVx+JBJ4EVx9LH1YfWB9OH1kfWB9NH04fWh9PH00fWh9QH08fWh9NH1gfWx9QH1ofXB9SH1EfXB9RH1AfXB9QH1sfXR9SH1wfXh9TH1IfXh9SH10fXx9TH14fXx9UH1MfXx9VH1QfYB9VH18fYR9VH2AfYR9WH1UfYR9XH1YfYh9XH2EfYh+KBIkEYh+JBFcfYx9ZH2QfYx9YH1kfZR9aH1gfZR9YH2MfZh9cH1sfZh9aH2UfZh9bH1ofZx9cH2YfaB9cH2cfaB9dH1wfaR9eH10faR9dH2gfah9eH2kfah9fH14fax9gH18fax9fH2ofbB9hH2AfbB9gH2sfbR9iH2EfbR+KBGIfbR9hH2wfbR+LBIoEbh9lH2Mfbh9kH28fbh9jH2QfcB9lH24fcR9mH2UfcR9lH3Afch9nH2Yfch9mH3Efcx9oH2cfcx9nH3IfdB9pH2gfdB9oH3MfdR9qH2kfdR9rH2ofdR9pH3Qfdh9rH3Ufdh9sH2sfdx9sH3YfeB9sH3cfeB9tH2wfeB+LBG0feB+MBIsEeR9vH3ofeR9uH28fex9wH24fex9uH3kffB9xH3AffB9wH3sffR9yH3EffR9xH3wffh9zH3Iffh9yH30ffx90H3Mffx91H3Qffx9zH34fgB91H38fgR91H4AfgR92H3Ufgh92H4Efgh93H3Yfgx93H4Ifgx94H3cfgx+MBHgfgx+NBIwEhB96H4UfhB95H3ofhB97H3kfhh97H4Qfhh98H3sfhx98H4YfiB98H4cfiB99H3wfiB9+H30fiR9+H4gfih9+H4kfih9/H34fih+AH38fix+AH4ofjB+BH4AfjB+AH4sfjB+CH4EfjR+DH4IfjR+CH4wfjh+NBIMfjh+DH40fjh+OBI0Ejx+GH4Qfjx+FH5Afjx+EH4UfkR+GH48fkh+GH5Efkh+HH4Yfkh+IH4cfkx+IH5Ifkx+JH4gflB+JH5MflR+KH4kflR+JH5QflR+LH4oflh+MH4sflh+LH5Uflx+MH5YfmB+MH5cfmB+NH4wfmB+OH40fmR+OBI4fmR+OH5gfmR+PBI4Emh+QH5sfmh+PH5AfnB+RH48fnB+PH5ofnR+RH5wfnR+SH5EfnR+TH5Ifnh+TH50fnx+UH5Mfnx+TH54foB+VH5QfoB+WH5UfoB+UH58foR+WH6Afoh+XH5Yfoh+WH6Efox+YH5cfox+XH6IfpB+ZH5gfpB+PBJkfpB+FBI8EpB+YH6MfpR+aH5sfpR+bH6YfpR+mH6cfqB+cH5ofqB+aH6UfqR+cH6gfqR+dH5wfqh+dH6kfqh+eH50fqx+fH54fqx+eH6ofrB+fH6sfrB+gH58frR+hH6AfrR+gH6wfrh+hH60frh+iH6Efrx+iH64frx+jH6IfsB+jH68fsB+DBIUEsB+FBKQfsB+kH6MfsR+lH6cfsh+lH7Efsh+oH6Ufsx+pH6gfsx+oH7IftB+qH6kftB+rH6oftB+pH7MftR+sH6sftR+rH7Qfth+sH7Uftx+sH7Yftx+tH6wfuB+tH7cfuB+uH60fuR+vH64fuR+uH7gfuh+wH68fuh+DBLAfuh+vH7kfuh+BBIMEux+xH6cfux+nH7wfvR+zH7IfvR+xH7sfvR+yH7Efvh+zH70fvx+0H7Mfvx+zH74fwB+1H7QfwB+0H78fwR+2H7UfwR+1H8Afwh+3H7Yfwh+2H8Efwx+4H7cfwx+3H8IfxB+5H7gfxB+4H8MfxR+6H7kfxR+BBLofxR+5H8QfxR9/BIEExh+7H7wfxh+8H8cfyB+9H7sfyB+7H8YfyR++H70fyR+9H8gfyh+/H74fyh++H8kfyx+/H8ofyx/AH78fzB/BH8AfzB/AH8sfzR/CH8EfzR/BH8wfzh/DH8Ifzh/CH80fzh/EH8Mfzx/EH84f0B/EH88f0B/FH8Qf0B9/BMUf0B99BH8E0R/IH8Yf0R/HH9If0R/GH8cf0x/IH9Ef1B/IH9Mf1B/JH8gf1R/LH8of1R/JH9Qf1R/KH8kf1h/MH8sf1h/LH9Uf1x/NH8wf1x/MH9Yf2B/NH9cf2R/OH80f2R/NH9gf2h/PH84f2h/OH9kf2x/QH88f2x99BNAf2x/PH9of2x96BH0E3B/RH9If3B/SH90f3h/TH9Ef3h/RH9wf3x/UH9Mf3x/TH94f4B/VH9Qf4B/UH98f4R/WH9Uf4R/VH+Af4h/XH9Yf4h/WH+Ef4x/YH9cf4x/XH+If5B/ZH9gf5B/YH+Mf5R/aH9kf5R/ZH+Qf5h/bH9of5h96BNsf5h/aH+Uf5h97BHoE5x/dH+gf5x/oH+kf5x/cH90f6h/eH9wf6h/cH+cf6x/fH94f6x/eH+of7B/gH98f7B/fH+sf7R/gH+wf7R/hH+Af7R/iH+Ef7h/iH+0f7x/iH+4f7x/jH+If8B/kH+Mf8B/jH+8f8R/lH+Qf8R/kH/Af8h/mH+Uf8h97BOYf8h98BHsE8h/lH/Ef8x/nH+kf9B/qH+cf9B/rH+of9B/nH/Mf9R/rH/Qf9h/rH/Uf9h/sH+sf9h/tH+wf9x/tH/Yf9x/uH+0f+B/uH/cf+R/uH/gf+R/vH+4f+h/xH/Af+h/vH/kf+h/wH+8f+x/xH/of/B/yH/Ef/B/xH/sf/B98BPIf/B9+BHwE/R/pH/4f/R/zH+kf/x/1H/Qf/x/zH/0f/x/0H/MfACD2H/UfACD1H/8fASD3H/YfASD2HwAgAiD3HwEgAyD4H/cfAyD5H/gfAyD3HwIgBCD6H/kfBCD5HwMgBSD7H/ofBSD6HwQgBiD7HwUgByB+BPwfByD7HwYgByD8H/sfByCABH4ECCD+HwkgCCD9H/4fCiD/H/0fCiD9HwggCyAAIP8fCyD/HwogDCABIAAgDCAAIAsgDSACIAEgDSABIAwgDiADIAIgDiACIA0gDyAEIAMgDyADIA4gECAFIAQgECAEIA8gESAGIAUgESAFIBAgEiAHIAYgEiCABAcgEiAGIBEgEiCCBIAEEyAJIBQgEyAUIBUgEyAIIAkgFiAIIBMgFiAKIAggFiALIAogFyALIBYgGCAMIAsgGCALIBcgGSAMIBggGSANIAwgGSAOIA0gGiAOIBkgGyAPIA4gGyAOIBogHCAPIBsgHCAQIA8gHSARIBAgHSAQIBwgHiARIB0gHiASIBEgHiCEBIIEHiCCBBIgHyATIBUgICATIB8gICAWIBMgISAWICAgISAXIBYgIiAYIBcgIiAZIBggIiAXICEgIyAZICIgJCAaIBkgJCAZICMgJSAbIBogJSAaICQgJiAcIBsgJiAdIBwgJiAbICUgJyAdICYgKCAdICcgKCAeIB0gKCCEBB4gKCCGBIQEKSAVICogKSAfIBUgKyAgIB8gKyAfICkgLCAhICAgLCAgICsgLSAiICEgLSAhICwgLiAjICIgLiAkICMgLiAiIC0gLyAkIC4gMCAlICQgMCAmICUgMCAkIC8gMSAmIDAgMiAnICYgMiAmIDEgMyAoICcgMyCGBCggMyAnIDIgMyCHBIYENCAqIDUgNCA1IDYgNCApICogNyArICkgNyApIDQgOCAsICsgOCArIDcgOSAtICwgOSAsIDggOiAuIC0gOiAtIDkgOyAvIC4gOyAuIDogPCAwIC8gPCAvIDsgPSAxIDAgPSAwIDwgPiAxID0gPiAyIDEgPyAyID4gPyAzIDIgPyCHBDMgPyCIBIcEQCA2IEEgQCA0IDYgQiA3IDQgQiA0IEAgQyA4IDcgQyA3IEIgRCA4IEMgRCA5IDggRSA5IEQgRSA6IDkgRiA7IDogRiA6IEUgRyA7IEYgRyA8IDsgSCA8IEcgSCA9IDwgSSA+ID0gSSA9IEggSiA/ID4gSiCIBD8gSiA+IEkgSiCxBIgESiC5BLEESyBCIEAgSyBAIEEgTCBCIEsgTSBCIEwgTSBDIEIgTiBEIEMgTiBDIE0gTyBFIEQgTyBEIE4gUCBGIEUgUCBFIE8gUSBHIEYgUSBGIFAgUiBIIEcgUiBHIFEgUyBJIEggUyBIIFIgVCBKIEkgVCC5BEogVCBJIFMgVSBMIEsgVSBLIEEgVSBBIFYgVyBMIFUgWCBMIFcgWCBNIEwgWCBOIE0gWSBPIE4gWSBOIFggWiBPIFkgWyBQIE8gWyBPIFogXCBRIFAgXCBSIFEgXCBQIFsgXSBTIFIgXSBSIFwgXiBTIF0gXiBUIFMgXyDJBMEEXyC5BFQgXyDBBLkEXyBUIF4gYCBWIGEgYCBVIFYgYiBXIFUgYiBVIGAgYyBXIGIgYyBYIFcgZCBYIGMgZCBZIFggZSBaIFkgZSBZIGQgZiBaIGUgZiBbIFogZyBbIGYgZyBcIFsgaCBcIGcgaCBdIFwgaSBdIGggaSBeIF0gaiBfIF4gaiBeIGkgaiDJBF8gayBhIGwgayBsIL4eayBgIGEgbSBgIGsgbSBiIGAgbiBiIG0gbiBjIGIgbyBjIG4gbyBkIGMgcCBlIGQgcCBkIG8gcSBmIGUgcSBlIHAgciBnIGYgciBmIHEgcyBnIHIgcyBoIGcgdCBpIGggdCBoIHMgdSDRBMkEdSBqIGkgdSBpIHQgdSDJBGogdiBrIL4ediC+Hr0edyBtIGsgdyBrIHYgdyC9HsMedyDDHsUedyB2IL0eeCB3IMUeeCBuIG0geCBvIG4geCBtIHcgeSBwIG8geSDFHsceeSDHHskeeSB4IMUeeSBvIHggeiB5IMkeeiDJHsseeiBwIHkgeyBxIHAgeyBwIHogeyB6IMsefCB7IMsefCByIHEgfCDLHs0efCBxIHsgfSBzIHIgfSB0IHMgfSDNHs8efSDPHtEefSByIHwgfSB8IM0efiB9INEefiB0IH0gfyDZBNEEfyBmBdkEfyDRBHUgfyDRHtMefyB1IHQgfyDTHmYFfyB+INEefyB0IH4ggCCLEH0cgCCJEIsQgSCJEIAggSCNEIkQgiCNEIEggiCPEI0QgyCPEIIggyCREI8QhCCREIMghCCTEJEQhSCTEIQghSCVEJMQhiCVEIUghiCXEJUQhyCXEIYghyCZEJcQiCCZEIcgiCCbEJkQiSCbEIggiSCdEJsQiiCdEIkgiiCfEJ0QiyCfEIogiyChEJ8QjCChEIsgjCCjEKEQjSCjEIwgjSClEKMQpxClEI0gfxyAIH0cgRyAIH8cgRyBIIAggxyBIIEcgxyCIIEghRyCIIMchRyDIIIghxyDIIUchxyEIIMgiRyEIIcciRyFIIQgixyFIIkcixyGIIUgjRyGIIscjRyHIIYgjxyHII0cjxyIIIcgkRyIII8ckRyJIIggkxyJIJEckxyKIIkglRyKIJMclRyLIIoglxyLIJUclxyMIIsgmRyMIJccmRyNIIwgpxCZHJocpxCNIJkcpQinCI4gjiCpCI8gjiCnCKkIjyCrCJAgjyCpCKsIkCCtCJEgkCCrCK0IkSCvCJgUkSCtCK8IpQiQFI8UpQiOIJAUkBSPIJIUkBSOII8gkhSQIJQUkhSPIJAglBSRIJYUlBSQIJEglhSRIJgUJAkNFQ8VJAmSIA0VDRWTIBAVDRWSIJMgEBWUIBIVEBWTIJQgEhWVIBQVEhWUIJUgFBWVII8UJAkjCZIgkiAnCZMgkiAjCScJkyApCZQgkyAnCSkJlCArCZUglCApCSsJlSClCI8UlSArCaUILgkWFRgVLgmWIBYVFhWWIA8VLgktCZYgliAkCQ8VliAtCSQJlAmTCZcglyCXCZgglyCTCZcJmCCZCZkgmCCXCZkJmSCbCZogmSCZCZsJmiCdCZsgmiCbCZ0JmyCfCZwgmyCdCZ8JnCChCZ0gnCCfCaEJnSCjCZ4gnSChCaMJniClCZ8gniCjCaUJnyCnCaAgnyClCacJoCCpCaEgoCCnCakJoSCrCaIgoSCpCasJoiCtCaMgoiCrCa0JoyCvCaQgoyCtCa8JpCCwCZsVpCCvCbAJlAl+FYAVlAmXIH4VfhWYIIEVfhWXIJgggRWZIIMVgRWYIJkggxWaIIUVgxWZIJoghRWbIIcVhRWaIJsghxWcIIkVhxWbIJwgiRWdIIsViRWcIJ0gixWeII0VixWdIJ4gjRWfII8VjRWeIJ8gjxWgIJEVjxWfIKAgkRWhIJMVkRWgIKEgkxWiIJUVkxWhIKIglRWjIJcVlRWiIKMglxWkIJkVlxWjIKQgmRWkIJsVgQuAC20XgQttF28XlQtvF4MXlQuBC28XoAuDF44XoAuVC4MXqwuOF5kXqwuZF6QXqwugC44XtgurC6QXwQukF68XwQuvF7oXwQu2C6QXzAvBC7oX1wu6F8UX1wvMC7oX4gvFF9AX4gvXC8UX4wvQF9EX4wvRF5sV4wviC9AXsAnjC5sVgAv4C+UXgAvlF20XBQwEDPEXBQzxF/MXGQzzFwcYGQwFDPMXJAwHGBIYJAwZDAcYLwwSGB0YLwwdGCgYLwwkDBIYOgwvDCgYRQwoGDMYRQwzGD4YRQw6DCgYUAxFDD4YWww+GEkYWwxQDD4YZgxJGFQYZgxbDEkYcQxUGF8YcQxfGOUXcQxmDFQY+AtxDOUXpSB9DGoYpSB7DH0MpiB7DKUgpiCEDHsMBAyEDKYgbBilIGoYchilIGwYchimIKUgBAxyGPEXBAymIHIYuQy4DKcgpyC6DKggpyC4DLoMqCC3DKIYqCC6DLcMuQykGKUYuQynIKQYpBioIKYYpBinIKggphioIKIY9QzgGOIY9QypIOAY4BipIKUY9Qz0DKkgqSC5DKUYqSD0DLkMJQ0PGRAZJQ2qIA8ZDxmrIA0ZDxmqIKsgDRmrIOIYrCA0GTYZJQ00GawgJQ0QGTQZJQ0kDaogqiAjDasgqiAkDSMNqyD1DOIYqyAjDfUMSQ2sIDYZSQ1IDawgrCBIDSUNdQ1hGWMZdQ2tIGEZYRmuIGQZYRmtIK4gZBmuIDYZryCOGY8ZdQ2OGa8gdQ1jGY4ZdQ10Da0grSB4Da4grSB0DXgNriBJDTYZriB4DUkNoA2vII8ZoA2fDa8gryCfDXUNow2QGZIZow2wIJAZkBmwII8Zow2SGc4Zow2iDbAgsCCgDY8ZsCCiDaAN3w2jDc4Z4g3PGdEZ4g2xIM8ZzxmxIM4Z4g3hDbEgsSDfDc4ZsSDhDd8NDQ7RGfsZDQ7iDdEZHg77GQwaHg4MGhkaHg4NDvsZKw4rGrIgKw4ZGisasiArGi0aKw4eDhkasiA8DisOPw6yIC0aPw48DrIgUA4/Di0aUA4tGj4aUA5YGrMgUA4+GlgasyBYGloasyBpDlAObA6zIFoabA5pDrMgbA55GrQgbA5aGnkatCB5GnsatCCKDmwOjQ60IHsajQ6KDrQgtSCNDnsatSCsDo0OtiCsDrUgtiCuDqwOsQ6uDrYgmxq1IHsanRq1IJsanRq2ILUgsQ6dGp8asQ62IJ0atyCxDp8atyDVDrEO2A7VDrcgxRq3IJ8a2A7FGsca2A63IMUayBq4IMcayxq4IMgayxq5ILgg3Q7LGswa3Q65IMsauCDYDscauCDZDtgOuSDZDrgguSDbDtkO3Q7bDrkgGBu6IMwaKw8YGxobKw+6IBgbuiDdDswauiAoD90OKw8oD7oguyArDxobuyAsDysPvCAsD7sgvCAuDywPfQwuD7wgGxu7IBobHhu7IBsbHhu8ILsgfQweG2oYfQy8IB4btwxeEL0gvSBfEL4gvSBeEF8QviBdEE0cviBfEF0QtwxPHKIYtwy9IE8cTxy+IFAcTxy9IL4gUBy+IE0c3RHcEcwd3RHMHc4d8RHOHeId8RHdEc4d/BHiHe0d/BHxEeIdBxLtHfgdBxL4HQMeBxL8Ee0dEhIHEgMeHRIDHg4eHRIOHhkeHRISEgMeKBIdEhkeMxIZHiQeMxIoEhkePhIkHi8ePhIzEiQeSRIvHjoeSRI6Hk0cSRI+Ei8eXRBJEk0cVBKnEJocVBKaHEUeXxJFHlAeXxJUEkUeahJQHlseahJfElAedRJbHmYedRJmHnEedRJqElsegBJ1EnEeixJxHnweixJ8HoceixKAEnEelhKLEoceoRKHHpIeoRKWEocerBKSHp0erBKhEpIetxKdHqgetxKoHqketxKsEp0euBK3Eqke3BG4Eqke3BGpHswd0BK/Hs0S0BLBHr8e5BLVHsEe5BLBHtAS7xLVHuQS7xLgHtUe+hLgHu8S+hLrHuAe+hLsHuse+xLsHvoSEBMBH+weEBMMHwEfEBPsHvsSGxMMHxATJhMXHwwfJhMMHxsTMRMiHxcfMRMjHyIfMRMXHyYTMhMjHzETRxM4HyMfRxNDHzgfRxMjHzITUhNDH0cTXRNOH0MfXRNZH04fXRNDH1ITaBNZH10TcxNkH1kfcxNZH2gTfhNvH2QffhNkH3MTiRN6H28fiROFH3ofiRNvH34TlBOFH4kTnxOQH4UfnxObH5AfnxOFH5QTqhOmH5sfqhObH58TtROmH6oTwBOnH6YfwBOmH7UTwRO8H6cfwROnH8AT1hPHH7wf1hO8H8ET4RPSH8cf4RPdH9If4RPHH9YT7BPdH+ET9xPoH90f9xPdH+wT+BPpH+gf+BPoH/cTDRTpH/gTDRT+H+kfDRQJIP4fGBQJIA0UGRQJIBgUGRQUIAkgLhQUIBkULhQVIBQgLhQqIBUgLxQqIC4URBQqIC8URBQ1ICogTxQ1IEQUTxQ2IDUgWhQ2IE8UWhRBIDYgWxRBIFoUWxRWIEEgcBRWIFsUcBRhIFYgexRsIGEgexRhIHAUzhK+HmwgzhJsIHsUzRK/Hr4ezRK+Hs4S"];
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
 add('trip-arm-stop-blade','tripblade',grp,bladeB,'trip-rod-strip',[-52,-48,12]);
 // 3/4" blade bolt passes through blade, cast lug and locknut.
 // Keep the lug's nut face as OEM 35.1: the root extension is only
 // above that face (the head and nut have visible seating surfaces).
 const Bs=runScrew(.75,.75),Bseat=[earNear-2.05,earY,earZ],bladeNutSeat=earFar;
 add('trip-blade-hex','guidebolt',grp,aligned(Bs.geo,Bseat,Xd),'trip-rod-fasteners',[-43,0,0]);
 add('trip-blade-nut','tightnut',grp,aligned(runStover(Bs.origin-(bladeNutSeat-Bseat[0])),[bladeNutSeat,earY,earZ],Xd),'trip-rod-fasteners',[44,0,0]);
 // The 1" screw inserts from the opposite face of the keyed socket
 // and threads into the tube's rear nose; not transverse to the rod.
 const Rs=runScrew(1,1);
 add('trip-rod-hex','frontbolt',grp,aligned(Rs.geo,rodHubO,A),'trip-rod-fasteners',[48,0,-8.6]);
 // Fig 6-4 pivot bolt, washer and Stover nut (mounting assembly
 // hardware, not counted in 090006668 child list). Clamp stack:
 // bracket 1.5 + pivot sleeve 10.4 + washer 1.159 + nut 4.06 <18.542.
 const mountS=runScrew(1,1),mountSeat=[bearingLocal[0]-1.52,bearingLocal[1],bearingLocal[2]],washSeat=[bearingLocal[0]+10.38,bearingLocal[1],bearingLocal[2]],nutSeat=[bearingLocal[0]+10.38+maxGap,bearingLocal[1],bearingLocal[2]];
 add('trip-pivot-hex','frontbolt',[],aligned(mountS.geo,mountSeat,Xd),'trip-pivot-fasteners',[-48,0,0]);
 add('trip-pivot-washer','runnerwasher',[],aligned(fastRoundWash(.26,.875,1/16),washSeat,Xd),'trip-pivot-fasteners',[34,0,0]);
 add('trip-pivot-nut','tightnut',[],aligned(runStover(mountS.origin-(nutSeat[0]-mountSeat[0])),nutSeat,Xd),'trip-pivot-fasteners',[58,0,0]);
 // Cable is a separate assembly from Trip Stop Rod. Source 070011170
 // photo shows slender bare wire and two crimped adjustable ends, not
 // a thick black Bowden sheath. The two sockets register to the ball
 // studs of the front trip arm and rear D-shaped rocker arm respectively.
 const f=frontTripBallCenter.slice(),r=rearRockerBallCenter.slice(),cable=[],toR=norm(f,r),toF=toR.map(x=>-x);
 // Each socket has an actual blind cup on the ball stud, with opening
 // toward +Y. Terminal shaft projects along the local cable direction.
 function connector(ball,dir,ballR){
  const out=[],Y=[0,1,0],bodyO=V(ball,Y,-ballR-1.15),rr=ballR+.9,ri=ballR+.10,
    hh=ballR+2.32,lip=ballR-.10;
  append(out,turning([[0,0],[rr-.3,0],[rr,.3],[rr,hh-.23],[rr-.25,hh],
   [lip,hh],[ri,hh-.55],[ri,.92],[0,.92]],silver,bodyO,Y,silver));
  const foot=V(ball,Y,-2.6);
  append(out,closeSolid(V(foot,dir,-2.8),dir,11.9,2.65,silver,.27));
  append(out,ring(V(foot,dir,8.7),dir,2.3,2.29,1.36,steelFace,.16));
  // True thread crest on adjustment stud, with a six-sided jam nut
  // around minor core; follows actual terminal axis.
  const th=[];
  const pitch=.80,rad=1.86,root=1.53;
  ringSurface(th,9.1,19.65,(y,a)=>fastThreadRadius(y,a,pitch,9.1,root,rad),silver,128,64);
  append(out,aligned(th,foot,dir));
  const jam=hexNutMesh({bottom:13.25,height:1.8,acrossFlats:5.25,pitch,
   minorRadius:root+.055,majorRadius:rad+.055,threadOrigin:9.1,crownDepth:.22,bottomDepth:.18,
   metal:silver,boreMetal:steelFace});
  append(out,aligned(jam,foot,dir));
  append(out,turning([[0,0],[2.1,0],[2.1,6.8],[1.35,8.55],[.53,9.45],[0,9.45]],silver,V(foot,dir,19.0),dir));
  return {B:out,exit:V(foot,dir,28.45)}
 }
 const F=connector(f,toR,2.45),R=connector(r,toF,2.45);
 append(cable,F.B);append(cable,R.B);
 // Under tension this is almost straight, but keep slight slack
 // curvature outside the carriage rail and over the rear rocker.
 const line=[];
 for(let i=0;i<=100;i++){
  const t=i/100,p=mix(F.exit,R.exit,t),s=Math.sin(PI*t);p[1]-=2.2*s;p[2]-=1.5*s;line.push(p);
 }
 append(cable,swept(line,.53,wire,18));
 add('trip-cable','tripcable',[],cable,'trip-cable-unhook',[0,-100,35]);
 // The registry uses two ordered stages, both preceding moving
 // carriage withdrawal. Hold the pieces in place until their fasteners
 // are released. Pivot and blade screws withdraw along their actual
 // axes, the rod's terminal journal first exits its 19-degree bore,
 // then the rod and casting lift clear of both nylon rollers.
 const W={
  'trip-cable':[[0,[0,0,0]],[.17,[0,-10,0]],[1,[0,-100,35]]],
  'trip-pivot-nut':[[0,[0,0,0],0],[.18,[5.2,0,0],-3*TAU],[.45,[58,0,0],-3*TAU],[1,[58,0,0],-3*TAU]],
  'trip-pivot-washer':[[0,[0,0,0]],[.18,[0,0,0]],[.36,[34,0,0]],[1,[34,0,0]]],
  'trip-pivot-hex':[[0,[0,0,0]],[.36,[0,0,0]],[.64,[-48,0,0]],[1,[-48,0,0]]],
  'trip-link-pivot':[[0,[0,0,0]],[.64,[0,0,0]],[1,[60,0,0]]],
  'trip-blade-nut':[[0,[0,0,0],0],[.13,[4.2,0,0],-2.5*TAU],[.23,[36,0,0],-2.5*TAU],[1,[36,0,0],-2.5*TAU]],
  'trip-blade-hex':[[0,[0,0,0]],[.13,[0,0,0]],[.27,[-35,0,0]],[1,[-35,0,0]]],
  'trip-rod-hex':[[0,[0,0,0]],[.10,[0,0,0]],[.30,[38,0,-6.84]],[1,[38,0,-6.84]]],
  'trip-arm-stop-blade':[[0,[0,0,0]],[.27,[0,0,0]],[.36,[-12,0,0]],[.50,[-45,-42,12]],[1,[-45,-42,12]]],
  'trip-stop-rod':[[0,[0,0,0]],[.30,[0,0,0]],[.49,[-21,0,3.78]],[.66,[-21,-55,3.78]],[1,[-21,-76,28]]],
  'trip-support-casting':[[0,[0,0,0]],[.72,[0,0,0]],[1,[40,-25,-5]]],
  'trip-bearing':[[0,[0,0,0]],[.50,[0,0,0]],[.65,[32,0,0]],[.80,[32,45,0]],[1,[65,45,0]]]

 };
 for(const item of parts){
  item.waypoints=W[item.key];
  item.stage=(item.key.startsWith('trip-pivot-')||item.key==='trip-link-pivot'||item.key==='trip-cable')?'trip-release':'trip-rod';
  item.off=item.waypoints.at(-1)[1];
  if(item.groups.includes('triprod'))item.moves=[{stage:'trip-withdraw',onlyGroup:true,waypoints:[[0,[0,0,0]],[.42,[14,0,-2.52]],[1,[14,-38,-2.52]]]}];
  if(['frontbolt','guidebolt','tightnut','runnerwasher'].includes(item.id))item.standalone=false;
  if(item.key==='trip-pivot-nut'){item.axis=Xd;item.pivot=nutSeat}
  if(item.key==='trip-blade-nut'){item.axis=Xd;item.pivot=[bladeNutSeat,earY,earZ]}
  if(!['trip-stop-rod','trip-rod-hex','trip-cable'].includes(item.key)){
   item.geo=fastMap(item.geo,tripFramePoint,tripFrameDir);
   item.waypoints=item.waypoints.map(([q,o,a])=>[q,tripFrameDir(o),a]);
   item.off=item.waypoints.at(-1)[1];
   if(item.axis)item.axis=tripFrameDir(item.axis);
   if(item.pivot)item.pivot=tripFramePoint(item.pivot);
  }
 }
 return {parts,interfaces:{P,frontP,frontA,rodR,rodLine:rodPoint(-296),rollers:rearRockerRollCenters,earP,bladePlaneX:[earNear-2.05,earNear+2.58],ballCenters:[f,r],bladeSuggestedPhase:52}};
})();
const tripRodExtra=tripRodGeometry.parts;



for(const v of tripRodExtra)v.geo=new Float32Array(v.geo);
return {tripRodExtra,tripRodCatalog};
})();
const {driveCamRegistry,driveCamCatalog}=(()=>{
// OEM QubicaAMF 400-088-121 figures 6-2/6-3; geometry at current 0.73 scale.
// Non-hardware cast profiles and cam tracks are visual proportional estimates.
const driveCamCatalog=[
 ['indexcam','088-005-114','Distributor Index Cam'],
 ['drivearmbolt','070-006-048','Special Bolt'],
 ['drivearmasm','070-006-839','Distributor Drive Arm Assembly'],
 ['raceclamp','070-006-065','Race Clamp'],
 ['camwasher','948-975-172','Flat Washer .53 × 1.06 × .10'],
 ['camlocknut','844-073-002','Nut, 1/2-13 Stover Lock'],
 ['camspacer','722-501-088','Spacer .51 × .75 × .42'],
 ['camteleasm','088-005-117','Carriage Drive Cam Arm Assembly'],
 ['linearspring','070-006-034','Linear Spring'],
 ['drivebelt','088-000-185','Distributor Belt, Laced'],
 ['beltlace18','088-000-186','UX-1 Belt Lacing – 18 Hooks'],
 ['beltlace19','088-000-187','UX-1 Belt Lacing – 19 Hooks'],
 ['beltlacepin','088-000-176','Distributor Belt Pin'],
 ['postnut','000-022-173','Special Nut, Roller Drive Assembly'],
 ['camflatshort','808-849-100','Screw, 1/4-20 × 5/8 Hex Socket Flat Head'],
 ['drivearmcast','070-006-052','Drive Arm'],
 ['camfollower','070-006-071','Cam Follower'],
 ['followernut','844-050-002','Nut, 1/4-28 Stover Lock'],
 ['rodlinkasm','090-005-262','Rod Link Assembly'],
 ['rodlinknut','070-006-069','Nut, Special'],
 ['camtelearm','088-005-115','Distributor Cam Tele-Arm'],
 ['camflatlong','808-849-160','Screw, 1/4-20 × 1 Hex Socket Flat Head'],
 ['camspringpost','088-005-118','Spacer, Cam Spring Post']
].map(([id,code,name])=>({id,code,name}));
const driveCamRegistry=[];
const dcSteel=[.64,.66,.68],dcMach=[.74,.75,.76],dcDark=[.20,.21,.225],dcNylon=[.12,.13,.14],dcNylonEdge=[.17,.18,.19],dcRubber=[.10,.105,.11];
function dcAdd(id,key,groups,geo,stage,off,more={}){driveCamRegistry.push({key,id,groups,geo,stage,off,...more});return geo}
function dcTranslate(B,x,y,z){return fastMap(B,p=>[p[0]+x,p[1]+y,p[2]+z],n=>n)}
function dcY(B,x,y,z,sign=1){return fastMap(B,p=>[p[0]+x,y+sign*p[1],z+sign*p[2]],n=>[n[0],sign*n[1],sign*n[2]])}
function dcTube(B,x,z,lo,hi,ro,ri,col=dcSteel,e=.18){
 e=Math.max(.01,Math.min(e,(hi-lo)/4,(ro-ri)/3));
 cylinder(B,ro-e,ro,lo,lo+e,col,false,0,TAU,x,z);
 cylinder(B,ro,ro,lo+e,hi-e,col,false,0,TAU,x,z);
 cylinder(B,ro,ro-e,hi-e,hi,col,false,0,TAU,x,z);
 if(ri>0){const bore=col===dcNylon||col===dcNylonEdge?col:dcMach;cylinder(B,ri+e,ri,lo,lo+e,bore,true,0,TAU,x,z);cylinder(B,ri,ri,lo+e,hi-e,bore,true,0,TAU,x,z);cylinder(B,ri,ri+e,hi-e,hi,bore,true,0,TAU,x,z)}
 annulus(B,ro-e,ri?ri+e:0,lo,col,false,0,TAU,x,z);annulus(B,ro-e,ri?ri+e:0,hi,col,true,0,TAU,x,z)
}
function dcRoundPlate(B,P,holes,lo,hi,col=dcSteel,bev=.14){
 runnerSheetXZ(B,P,holes.map(([x,z,r])=>castCircle(x,z,r,48)),lo,hi,col,bev)
}
function dcSmooth(P,closed=true,n=10){
 const R=[],L=P.length;
 for(let j=0;j<(closed?L:L-1);j++){
 const a=P[closed?(j+L-1)%L:Math.max(0,j-1)],b=P[j],c=P[(j+1)%L],d=P[closed?(j+2)%L:Math.min(L-1,j+2)];
 for(let i=0;i<n;i++){const t=i/n,t2=t*t,t3=t*t*t;R.push(b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t2+(-a[k]+3*v-3*c[k]+d[k])*t3)))}
 }
 if(!closed)R.push(P[L-1]);return R
}
// Solid raised track with a machined/polished contact surface and molded fillets.
function dcTrack(B,P,y,sign,w,h,closed=true){
 P=dcSmooth(P,closed,9);const L=P.length,section=[[-w*.61,0],[-w*.52,h*.17],[-w*.50,h*.83],[-w*.38,h],[w*.38,h],[w*.50,h*.83],[w*.52,h*.17],[w*.61,0]];
 const N=P.map((p,i)=>{const a=P[closed?(i+L-1)%L:Math.max(i-1,0)],b=P[closed?(i+1)%L:Math.min(i+1,L-1)],v=unit([b[0]-a[0],0,b[1]-a[1]]);return[-v[2],v[0]]});
 const V=(i,j)=>[P[i][0]+section[j][0]*N[i][0],y+sign*section[j][1],P[i][1]+section[j][0]*N[i][1]];
 for(let i=0;i<(closed?L:L-1);i++)for(let j=0;j<section.length;j++)quad(B,V(i,j),V((i+1)%L,j),V((i+1)%L,(j+1)%section.length),V(i,(j+1)%section.length),j===3?dcNylonEdge:dcNylon);
 if(!closed)for(let i=1;i<section.length-1;i++){tri(B,V(0,0),V(0,i),V(0,i+1),dcNylon);tri(B,V(L-1,0),V(L-1,i+1),V(L-1,i),dcNylon)}
}
const dcGearX=-100,dcGearZ=-60,dcPitchR=104.2,dcToothCount=134;
const dcIndexCam=[];
{
 const nr=dcToothCount*10,rootR=102.3,tipR=106.3;
 const tooth=a=>{const t=((a/TAU*dcToothCount+.5)%1+1)%1-.5,d=Math.abs(t);return rootR+(tipR-rootR)*(d<=.19?1:d>=.43?0:1-(d-.19)/.24)};
 const A=(r,a,y)=>pos(r,a,y,dcGearX,dcGearZ);
 for(let i=0;i<nr;i++){
 const a=i*TAU/nr,b=(i+1)*TAU/nr;
 const layers=[[21.4,-.45],[22,0],[31.6,0],[32.15,-.45]];
 for(let k=0;k<3;k++){const [y,o]=layers[k],[Y,O]=layers[k+1];quad(dcIndexCam,A(tooth(a)+o,a,y),A(tooth(b)+o,b,y),A(tooth(b)+O,b,Y),A(tooth(a)+O,a,Y),dcNylonEdge)}
 for(const [y,s] of [[21.4,-1],[32.15,1]])quad(dcIndexCam,A(96,a,y),A(tooth(a)-.45,a,y),A(tooth(b)-.45,b,y),A(96,b,y),dcNylon,[0,s,0]);
 }
 dcTube(dcIndexCam,dcGearX,dcGearZ,21.4,32.15,96.2,93.5,dcNylon,.2);
 dcTube(dcIndexCam,dcGearX,dcGearZ,26.0,28.35,94.1,4.72,dcNylon,.17);
 dcTube(dcIndexCam,dcGearX,dcGearZ,22.6,37.55,9.0,4.72,dcNylonEdge,.35);
 for(const sign of [-1,1])for(let i=0;i<8;i++){
 const a=i*TAU/8,lo=sign<0?26:28.35,hi=sign<0?22.2:31.55;
 const V=(r,t,y)=>[dcGearX+r*Math.cos(a)-t*Math.sin(a),y,dcGearZ+r*Math.sin(a)+t*Math.cos(a)];
 const P=[V(8,-1.6,lo),V(94,-1.8,lo),V(94,1.8,lo),V(8,1.6,lo)],Q=[V(8,-1.0,hi),V(94,-.9,hi),V(94,.9,hi),V(8,1,hi)];
 for(let j=0;j<4;j++)quad(dcIndexCam,P[j],P[(j+1)%4],Q[(j+1)%4],Q[j],dcNylon);quad(dcIndexCam,...Q,dcNylonEdge,[0,sign,0]);
 }
 // Trace outer lateral cam profile from the enlarged isometric OEM figure.
 const raw=[[337,193],[372,211],[405,259],[441,296],[444,340],[452,395],[426,455],[407,478],[399,510],[415,560],[414,610],[397,650],[360,709],[328,749],[296,750],[272,690],[250,633],[223,577],[216,520],[208,457],[213,394],[238,345],[263,302],[294,256],[313,222]];
 const outerTrack=raw.map(([x,y])=>{const z=(493-y)/397;return[dcGearX+((x-365)-z*36)/190*104,dcGearZ+z*104]});
 dcTrack(dcIndexCam,outerTrack,26,-1,4.6,7.9);
 // Inside telescoping cam paths from the exact 088005114 molded rear-face photo.
 const pp=P=>P.map(([x,z])=>[dcGearX+x,dcGearZ+z]);
 dcTrack(dcIndexCam,pp([[-74,-68],[-73,-45],[-58,-14],[-55,8],[-33,35],[-37,45],[-49,66],[-47,72],[-16,87],[12,90],[24,83],[29,61],[41,45],[43,18],[50,-3]]),28.35,1,4.5,8,false);
 dcTrack(dcIndexCam,pp([[-39,-13],[-34,-41],[-26,-72],[-21,-90],[-5,-98]]),28.35,1,4.5,8,false);
 // Molded timing bump at base of one tooth valley.
 const markA=TAU/dcToothCount*.5;
 solidBox(dcIndexCam,101.7,104.05,21.45,22.8,-.45,.45,dcNylonEdge,markA,dcGearX,dcGearZ);
}
dcAdd('indexcam','indexcam-main',[],dcIndexCam,'cam-gear',[0,-185,0]);
// Cam center 1/2"-13 nut and washer are separate; thread and bore dimensions.
// Chamfered hex exterior and true helical interior at a mobile-friendly resolution.
function dcNutMesh(H,AF,P,m,M){
 const B=[],R=AF/Math.sqrt(3),N=72,c=.20*H;
 const out=(y,a)=>Math.min(polyR(a,R,6),AF*.46+(R-AF*.46)*Math.min(1,y/(.08*H)),AF*.44+(R-AF*.44)*Math.min(1,(H-y)/c));
 const inn=(y,a)=>{const q=(y/P-a/TAU),d=Math.abs(q-Math.round(q));return Math.max(M-(M-m)*Math.min(1,Math.max(0,(d-.035)/.285)),M+P*.08-Math.min(y,H-y)*1.7)};
 ringSurface(B,0,.08*H,out,dcSteel,3,N);ringSurface(B,.08*H,H-c,out,dcSteel,1,N);ringSurface(B,H-c,H,out,dcSteel,8,N);
 ringSurface(B,0,H,inn,dcMach,Math.ceil(H/P*14),N,true);
 radialFace(B,0,a=>inn(0,a),a=>out(0,a),dcSteel,N,false);radialFace(B,H,a=>inn(H,a),a=>out(H,a),dcSteel,N,true);
 return B
}
function dcNut(x,z,y,majorIn,pitchTPI,af,height,sign=-1){
 const M=majorIn*fastIn/2,P=fastIn/pitchTPI;
 return dcY(dcNutMesh(height*fastIn,af*fastIn,P,M-.61*P,M),x,y,z,sign);
}
dcAdd('camwasher','indexcam-washer',[],dcY(fastRoundWash(.53,1.06,.10),dcGearX,22.6,dcGearZ,-1),'cam-washer',[0,-210,0]);
dcAdd('camlocknut','indexcam-locknut',[],dcNut(dcGearX,dcGearZ,20.746,.5,13,.75,.44,-1),'cam-nut',[0,-245,0]);
// Carriage tele-arm: flat, formed, pierced triangular stamped link. Lower
// hole fits the existing arm support shaft; upper eye connects to carriage.
const dcTelePivot=[-178,-155],dcTeleY0=38.38,dcTeleY1=42.48,dcTelePost=[-194,-91],
 dcTeleFollowerA=[-146,-49],dcTeleFollowerB=[-142,-111],dcTeleTop=[-280,48.305];
const dcTeleArm=[];
{
 const P=roundContour([[-189,-164],[-187,-128],[-207,-65],[-285,46],[-286,51],[-281,56],[-275,54],[-192,-50],[-183,-57],[-153,-40],[-143,-43],[-137,-52],[-141,-85],[-134,-107],[-138,-117],[-153,-132],[-168,-160],[-177,-166]],2.5);
 const holes=[castCircle(...dcTelePivot,4.90,64),castCircle(...dcTeleTop,3.35,48),castCircle(...dcTelePost,2.65,48),castCircle(...dcTeleFollowerA,2.52,48),castCircle(...dcTeleFollowerB,2.52,48),roundContour([[-188,-90],[-152,-66],[-174,-139]],2.6)];
 runnerSheetXZ(dcTeleArm,P,holes,dcTeleY0,dcTeleY1,dcSteel,.24);
 // The long upper tongue offsets to the actual rear moving tube's side face.
 const shift=x=>9.62*Math.min(1,Math.max(0,(-x-215)/60));
 fastMap(dcTeleArm,p=>[p[0],p[1]+shift(p[0]),p[2]],n=>unit([n[0]+.1603*n[1],n[1],n[2]]));
}
dcAdd('camtelearm','telearm-steel',['camteleasm'],dcTeleArm,'tele-arm',[0,-123,-22]);
for(const [name,y] of [['in',42.48],['out',30.592]]){const B=[];dcTube(B,...dcTelePivot,y,y+7.788,6.955,4.728,dcMach,.16);dcAdd('camspacer','telearm-spacer-'+name,['camteleasm'],B,name==='in'?'tele-spacer-inner':'tele-spacer-outer',[0,name==='in'?-108:-150,0])}
dcAdd('camlocknut','telearm-locknut',['camteleasm'],dcNut(...dcTelePivot,30.592,.5,13,.75,.39,-1),'tele-retainer-nut',[0,-185,0]);
// Cam follower with actual stepped stud, central inner race and roller shell.
function dcFollower(x,z,y,sgn=1,longStud=false){
 const B=[],r=fastIn*.25/2,P=fastIn/28;
 dcTube(B,0,0,0,7.5,6.05,3.10,dcMach,.27);
 dcTube(B,0,0,.45,7.1,4.9,2.85,dcDark,.10);
 dcTube(B,0,0,-.25,7.72,3.42,0,dcSteel,.16);
 const studStart=longStud?25.1:11.4,studEnd=longStud?34.0:19.0;
 dcTube(B,0,0,7.72,studStart,r,0,dcMach,.10);
 fastMaleThread(B,studStart,studEnd,r-.60*P,r,P,studStart,dcSteel);annulus(B,r-.60*P,0,studEnd,dcSteel,true);
 return dcY(B,x,y,z,sgn)
}
// Rollers point from inner cam tracks toward the plate; nuts on far side.
for(const [key,pt] of [['a',dcTeleFollowerA],['b',dcTeleFollowerB]]){
 dcAdd('camfollower','tele-follower-'+key,['camteleasm'],dcFollower(...pt,30.4,1),'tele-followers',[0,-100,key==='a'?35:-35]);
 dcAdd('followernut','tele-follower-nut-'+key,['camteleasm'],dcNut(...pt,dcTeleY1,.25,28,.4375,.24,1),'tele-follower-nuts',[0,82,key==='a'?35:-35])
}
// Separate spring post spacer, grooved sleeve, and special threaded nut.
const dcPostSpacer=[];dcTube(dcPostSpacer,...dcTelePost,dcTeleY1,dcTeleY1+4.8,5.0,2.50,dcMach,.14);
dcAdd('camspringpost','tele-spring-spacer',['camteleasm'],dcPostSpacer,'tele-post',[0,86,0]);
function dcPostSleeve(x,z,y){
 const B=[];dcTube(B,x,z,y,y+.68,4.6,2.50,dcDark,.07);dcTube(B,x,z,y+.68,y+2.75,3.95,2.50,dcDark,.07);dcTube(B,x,z,y+2.75,y+3.65,4.6,2.50,dcDark,.07);return B
}
dcAdd('postsleeve','tele-spring-post-sleeve',['camteleasm'],dcPostSleeve(...dcTelePost,dcTeleY1+4.8),'tele-post',[0,115,0]);
function dcSpecialPostNut(x,z,y,sgn=1){
 const B=dcNutMesh(3.6,8.1,fastIn/20,1.78,2.32);
 dcTube(B,0,0,3.6,6.2,3.32,2.34,dcSteel,.12);return dcY(B,x,y,z,sgn)
}
dcAdd('postnut','tele-spring-post-nut',['camteleasm'],dcSpecialPostNut(...dcTelePost,dcTeleY1+8.45),'tele-post-nut',[0,140,0]);
function dcFlatScrew(length){
 const B=[],r=fastIn/8,p=fastIn/20,L=fastIn*length,headR=.245*fastIn,H=2.85,hs=a=>polyR(a,fastIn*.15625/Math.sqrt(3),6);
 // Countersunk 82° head, real hex recess and helical shank.
 ringSurface(B,0,H,(y)=>headR+(r-headR)*y/H,dcDark,1,144);
 radialFace(B,0,hs,()=>headR,dcDark,144,false);
 ringSurface(B,0,1.5,(_,a)=>hs(a),dcMach,1,144,true);
 radialFace(B,1.5,()=>0,hs,dcDark,144,false);
 fastMaleThread(B,H,L,r-.61*p,r,p,H,dcSteel);annulus(B,r-.61*p,0,L,dcSteel,true);return B
}
dcAdd('camflatlong','tele-post-screw',['camteleasm'],dcY(dcFlatScrew(1),...([dcTelePost[0],dcTeleY0,dcTelePost[1]]),1),'tele-post',[0,-92,0]);
// Top-end connection to the moving carriage (manual item 16/17): the flat
// screw and special captive nut are repeated catalog hardware, not duplicate SKUs.
dcAdd('camflatshort','tele-top-connection',['camteleasm'],dcY(dcFlatScrew(.625),dcTeleTop[0],48,dcTeleTop[1],1),'tele-link',[0,-85,22]);
dcAdd('postnut','tele-top-captive-nut',['camteleasm'],dcSpecialPostNut(...dcTeleTop,54.0),'tele-link-nut',[30,0,0]);
// Outer lateral drive arm: pivot below/right of indexing gear per Fig. 2-1.
const dcDrivePivot=[7,-128],dcDriveFollower=[-103,-134],dcDriveLink=[-2,-100],dcDriveY0=-22,dcDriveY1=17.7;
const dcDriveBody=[];
{
 const [x,z]=dcDrivePivot;
 // Genuine continuous grooved bore; no geometry overlapping the clip grooves.
 const inner=[[12.94,dcDriveY0],[12.76,dcDriveY0+.3],[12.76,-21.0],[13.54,-21.0],[13.54,-19.98],[12.76,-19.98],[12.76,15.6],[13.54,15.6],[13.54,16.7],[12.76,16.7],[12.76,dcDriveY1-.24],[12.94,dcDriveY1]];
 const outside=[[16.35,dcDriveY0],[16.9,dcDriveY0+.55],[16.9,dcDriveY1-.55],[16.35,dcDriveY1]];
 for(let i=0;i<outside.length-1;i++){const [r,y]=outside[i],[R,Y]=outside[i+1];cylinder(dcDriveBody,r,R,y,Y,dcSteel,false,0,TAU,x,z)}
 for(let i=0;i<inner.length-1;i++){const [r,y]=inner[i],[R,Y]=inner[i+1];if(y===Y)annulus(dcDriveBody,Math.max(r,R),Math.min(r,R),y,dcMach,R<r,0,TAU,x,z);else cylinder(dcDriveBody,r,R,y,Y,dcMach,true,0,TAU,x,z)}
 annulus(dcDriveBody,16.35,12.94,dcDriveY0,dcSteel,false,0,TAU,x,z);annulus(dcDriveBody,16.35,12.94,dcDriveY1,dcSteel,true,0,TAU,x,z);
 const mainP=roundContour([[20,-141],[1,-145],[-34,-140],[-100,-138],[-109,-137],[-111,-130],[-105,-126],[-42,-128],[-9,-115],[8,-111],[21,-117]],3);
 dcRoundPlate(dcDriveBody,mainP,[[...dcDrivePivot,12.76],[...dcDriveFollower,2.5]],-3,8,dcSteel,.32);
 // Raised tapered cast rib (visually continuous from pivot to the follower).
 const rib=roundContour([[-2,-140],[-94,-136],[-12,-131],[7,-137]],1.5);
 dcRoundPlate(dcDriveBody,rib,[],-8,-3,dcSteel,.28);
 const hook=roundContour([[18,-135],[20,-118],[16,-108],[5,-98],[-3,-96],[-7,-102],[-4,-109],[8,-111],[8,-120],[-2,-131]],2.5);
 dcRoundPlate(dcDriveBody,hook,[[...dcDriveLink,3.30]],-4,8,dcSteel,.25);
}
dcAdd('drivearmcast','drivearm-casting',['drivearmasm'],dcDriveBody,'drive-arm',[0,-210,0]);
function dcBearing(x,z,y){
 const B=[];dcTube(B,x,z,y-4.2,y+4.2,12.65,11.25,dcMach,.21);
 dcTube(B,x,z,y-3.95,y+3.95,7.84,5.84,dcMach,.18);
 dcTube(B,x,z,y-3.65,y+3.65,11.25,7.84,dcDark,.10);return B
}
for(const [key,y] of [['outer',-15.7],['inner',11.4]]){
 dcAdd('castball','drivearm-bearing-'+key,['drivearmasm'],dcBearing(...dcDrivePivot,y),'drive-bearings',[0,key==='outer'?-132:135,0]);
 const src=castPieces.castringmed[0].geo,copy=src.slice();
 const bounds=axis=>{let lo=Infinity,hi=-Infinity;for(let i=axis;i<copy.length;i+=9){lo=Math.min(lo,copy[i]);hi=Math.max(hi,copy[i])}return(lo+hi)/2};
 dcTranslate(copy,dcDrivePivot[0]-bounds(0), (key==='outer'?-20.45:16.15)-bounds(1),dcDrivePivot[1]-bounds(2));
 dcAdd('castringmed','drivearm-circlip-'+key,['drivearmasm'],copy,'drive-circlips',[0,key==='outer'?-155:155,0]);
}
const dcDriveSpacer=[];dcTube(dcDriveSpacer,...dcDrivePivot,-11.5,7.2,8.7,5.84,dcMach,.28);
dcAdd('castspacer','drivearm-inner-spacer',['drivearmasm'],dcDriveSpacer,'drive-bearings',[0,-150,0]);
dcAdd('camfollower','drivearm-follower',['drivearmasm'],dcFollower(...dcDriveFollower,25.5,-1,true),'drive-follower',[0,115,-30]);
dcAdd('followernut','drivearm-follower-nut',['drivearmasm'],dcNut(...dcDriveFollower,-3,.25,28,.4375,.24,-1),'drive-follower-nut',[0,-120,-30]);
// 5/8-11 x 5.00 special bolt, hardened HEX head.
function dcSpecialBolt(){
 const B=[],r=fastIn*.625/2,P=fastIn/11,L=fastIn*5,headR=.9375*fastIn/Math.sqrt(3),headH=.39*fastIn;
 ringSurface(B,-headH,0,(_,a)=>polyR(a,headR,6),dcDark,1,192);
 radialFace(B,-headH,()=>0,a=>polyR(a,headR*.94,6),dcDark,192,false);
 radialFace(B,0,()=>r,a=>polyR(a,headR,6),dcDark,192,true);
 cylinder(B,r,r,0,L-18.5,dcSteel);fastMaleThread(B,L-18.5,L,r-.61*P,r,P,L-18.5,dcDark);annulus(B,r-.61*P,0,L,dcDark,true);
 return dcY(B,dcDrivePivot[0],-24,dcDrivePivot[1],1)
}
dcAdd('drivearmbolt','drivearm-special-bolt',[],dcSpecialBolt(),'drive-retainers',[0,-260,0]);
const dcClamp=[];dcTube(dcClamp,...dcDrivePivot,17.7,30.4,9.3,5.84,dcMach,.32);
dcAdd('raceclamp','drivearm-race-clamp',[],dcClamp,'drive-clamp',[0,-175,0]);
// Safety link rod with eye, bent steel link tab and threaded special sleeve.
function dcRodAxis(B,A,C,ref=[0,0,1]){const v=unit(sub(C,A)),u=unit(cross(v,ref)),w=cross(u,v);return fastMap(B,p=>A.map((a,i)=>a+u[i]*p[0]+v[i]*p[1]+w[i]*p[2]),n=>u.map((a,i)=>a*n[0]+v[i]*n[1]+w[i]*n[2]))}
const dcLinkA=[dcDriveLink[0],-2,dcDriveLink[1]],dcLinkC=[36,50,-87],dcLinkLen=Math.hypot(...sub(dcLinkC,dcLinkA));
const dcRod=[];dcTube(dcRod,0,0,8,dcLinkLen,2.65,0,dcDark,.17);
fastMaleThread(dcRod,dcLinkLen-17,dcLinkLen,2.05,2.65,1.15,dcLinkLen-17,dcSteel);annulus(dcRod,2.05,0,dcLinkLen,dcSteel,true);
dcRodAxis(dcRod,dcLinkA,dcLinkC);
dcTube(dcRod,...dcDriveLink,-6,7.5,5.7,3.32,dcMach,.27);
const dcRodTab=roundContour([[-7,-109],[8,-105],[15,-92],[10,-88],[3,-91],[-2,-98]],1.4);
dcRoundPlate(dcRod,dcRodTab,[[7,-96,2.5]],5.0,7.3,dcSteel,.14);
dcAdd('rodlinkasm','drivearm-rod-link',['drivearmasm'],dcRod,'drive-link',[0,-122,50]);
const dcRodNut=dcNutMesh(4.0,10,1.15,2.05,2.65);
dcTube(dcRodNut,0,0,4.0,13.3,4.8,2.65,dcDark,.18);
dcRodAxis(dcRodNut,dcLinkA.map((a,i)=>a+(dcLinkC[i]-a)*.70),dcLinkC);
dcAdd('rodlinknut','drivearm-link-special-nut',['drivearmasm'],dcRodNut,'drive-link-nut',[30,50,20]);
// Linear return spring. Hooks loop around the actual tele-arm spring sleeve and
// the fixed frame eye; wire is fully 3-D rather than a cylindrical proxy.
const dcLinearSpring=[],dcSpringA=[-413.39,69.32,-18.16],dcSpringB=[dcTelePost[0],dcTeleY1+6.51,dcTelePost[1]],
 dcSpringLen=Math.hypot(...sub(dcSpringB,dcSpringA)),dcSprWire=1.04,dcSprR=5.9;
{
 const P=[],n=54,a=12,b=dcSpringLen-12,hookR=5.12;
 // Closed end loop around the fixed eye, with overhang and open hook tip.
 for(let j=0;j<=36;j++){const t=PI*.5+5.20*(1-j/36);P.push([hookR*Math.cos(t),hookR*Math.sin(t),0])}
 P.push([dcSprR,a,0]);
 for(let j=0;j<=n*20;j++){const t=j/(n*20),ang=t*n*TAU;P.push([dcSprR*Math.cos(ang),a+(b-a)*t,dcSprR*Math.sin(ang)])}
 for(let j=0;j<=36;j++){const t=-PI*.5+5.20*j/36;P.push([hookR*Math.cos(t),dcSpringLen+hookR*Math.sin(t),0])}
 springWireTube(dcLinearSpring,P,dcSprWire,dcSteel);dcRodAxis(dcLinearSpring,dcSpringA,dcSpringB,[0,1,0])
}
dcAdd('linearspring','linear-return-spring',[],dcLinearSpring,'linear-spring',[0,-100,-82]);
// Continuous closed conveyor belt, genuine tangent contacts with all four
// pulleys, including the moving carriage's reversing idler. The two lacing
// rows and transverse locking pin are individual, removable physical parts.
const dcBeltPulleys=[
 {x:0,z:0,r:54.7,s:1},
 {x:-685,z:129.2,r:16.22425,s:1},
 {x:-285,z:68,r:16.22425,s:-1},
 {x:-373.26,z:24.67,r:16.22425,s:1}
];
const dcBeltY=103.7,dcBeltHalfY=26.4,dcBeltT=2.05;
function dcBeltTangent(A,B){
 const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),vx=dx/L,vz=dz/L,
  d=(A.s*(A.r+dcBeltT*.5)-B.s*(B.r+dcBeltT*.5))/L,h=Math.sqrt(Math.max(0,1-d*d)),
  // Both circles are offset to the right of the forward tangent for CCW wrap.
  nx=d*vx+h*vz,nz=d*vz-h*vx;
 return {a:[A.x+A.s*(A.r+dcBeltT*.5)*nx,A.z+A.s*(A.r+dcBeltT*.5)*nz],b:[B.x+B.s*(B.r+dcBeltT*.5)*nx,B.z+B.s*(B.r+dcBeltT*.5)*nz]}
}
// Main->front upper tangent must travel left and stay above both pulley axes.
const dcBeltTangents=dcBeltPulleys.map((p,i)=>dcBeltTangent(p,dcBeltPulleys[(i+1)%dcBeltPulleys.length]));
const dcBeltPath=[];
for(let i=0;i<dcBeltTangents.length;i++){
 const T=dcBeltTangents[i],J=(i+1)%4,Q=dcBeltPulleys[J],Next=dcBeltTangents[J],P=dcBeltPulleys[i];
 // Straight top belt is split exactly at the seam (not duplicated overlap).
 const len=Math.hypot(T.b[0]-T.a[0],T.b[1]-T.a[1]),n=Math.ceil(len/4);
 for(let j=0;j<n;j++)dcBeltPath.push({p:T.a.map((a,k)=>a+(T.b[k]-a)*j/n),line:i,u:j/n});
 const a=Math.atan2(T.b[1]-Q.z,T.b[0]-Q.x),b=Math.atan2(Next.a[1]-Q.z,Next.a[0]-Q.x),
  sweep=Q.s>0?((b-a+TAU)%TAU):-((a-b+TAU)%TAU),r=Q.r+dcBeltT*.5,m=Math.ceil(Math.abs(sweep)*r/1.5);
 for(let j=0;j<m;j++){const th=a+sweep*j/m;dcBeltPath.push({p:[Q.x+r*Math.cos(th),Q.z+r*Math.sin(th)],line:-1,u:0})}
}
const dcBeltSeamU=.265,dcBeltSeam=dcBeltTangents[0].a.map((a,k)=>a+(dcBeltTangents[0].b[k]-a)*dcBeltSeamU);
const dcBeltDir=unit([dcBeltTangents[0].b[0]-dcBeltTangents[0].a[0],0,dcBeltTangents[0].b[1]-dcBeltTangents[0].a[1]]),
 dcBeltNorm=[dcBeltDir[2],0,-dcBeltDir[0]];
const dcBeltSeamP=[dcBeltSeam[0],dcBeltY,dcBeltSeam[1]];
function dcBeltV(p,normal,dy,dn){return[p[0]+normal[0]*dn,dcBeltY+dy,p[1]+normal[1]*dn]}
const dcBeltMesh=[];
{
 const path=dcBeltPath.filter(q=>!(q.line===0&&Math.abs(q.u-dcBeltSeamU)<.010));
 const idx=path.findIndex(q=>q.line===0&&q.u>dcBeltSeamU);
 // Explicit two ends at the gap (~1.9 mm model), then go around the loop.
 const gap=1.1,from={p:[dcBeltSeam[0]+dcBeltDir[0]*gap,dcBeltSeam[1]+dcBeltDir[2]*gap]},to={p:[dcBeltSeam[0]-dcBeltDir[0]*gap,dcBeltSeam[1]-dcBeltDir[2]*gap]};
 const P=[from,...path.slice(idx),...path.slice(0,idx),to].map(q=>q.p),N=P.map((p,i)=>{
  const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],v=unit([b[0]-a[0],0,b[1]-a[1]]);
  return[v[2],-v[0]]
 });
 const section=[[-dcBeltHalfY+.20,dcBeltT*.5],[-dcBeltHalfY,dcBeltT*.5-.18],[-dcBeltHalfY,-dcBeltT*.5+.18],[-dcBeltHalfY+.20,-dcBeltT*.5],[dcBeltHalfY-.20,-dcBeltT*.5],[dcBeltHalfY,-dcBeltT*.5+.18],[dcBeltHalfY,dcBeltT*.5-.18],[dcBeltHalfY-.20,dcBeltT*.5]];
 const V=(i,j)=>dcBeltV(P[i],N[i],...section[j]);
 for(let i=0;i<P.length-1;i++)for(let j=0;j<section.length;j++){
  const k=(j+1)%section.length;quad(dcBeltMesh,V(i,j),V(i+1,j),V(i+1,k),V(i,k),j===3?[.145,.15,.155]:dcRubber)
 }
 for(let j=1;j<section.length-1;j++){tri(dcBeltMesh,V(0,0),V(0,j),V(0,j+1),[.22,.22,.20]);tri(dcBeltMesh,V(P.length-1,0),V(P.length-1,j+1),V(P.length-1,j),[.22,.22,.20])}
}
dcAdd('drivebelt','conveyor-belt-loop',[],dcBeltMesh,'belt-remove',[0,0,180]);
function dcSeamV(d,dy,n){return dcBeltSeamP.map((a,i)=>a+dcBeltDir[i]*d+(i===1?dy:0)+dcBeltNorm[i]*n)}
for(const [id,count,side] of [['beltlace18',18,-1],['beltlace19',19,1]]){
 const B=[],pitch=(2*dcBeltHalfY-2.7)/18;
 for(let j=0;j<count;j++){
 const y=(j-(count-1)/2)*pitch,pts=[];
 // Clipper wire hooks: prongs driven into both belt faces and the loop
 // bends around the common hinge pin in the open seam.
 pts.push(dcSeamV(side*4.9,y-.18,-.35),dcSeamV(side*3.9,y-.16,-1.13),dcSeamV(side*1.8,y-.06,-1.13));
 for(let k=0;k<=28;k++){const a=-PI*.5+PI*k/28;pts.push(dcSeamV(side*(-.25+.88*Math.cos(a)),y,.88*Math.sin(a)))}
 pts.push(dcSeamV(side*1.8,y+.06,1.13),dcSeamV(side*3.9,y+.16,1.13),dcSeamV(side*4.9,y+.18,.35));
 springWireTube(B,pts,.26,dcMach);
 }
 dcAdd(id,id+'-row',['drivebelt'],B,'belt-lacing',[side*38,0,100]);
}
const dcLacePin=[];
{
 const [x,,z]=dcBeltSeamP;dcTube(dcLacePin,x,z,dcBeltY-dcBeltHalfY-1.2,dcBeltY+dcBeltHalfY+1.2,.47,0,dcMach,.08)
}
dcAdd('beltlacepin','belt-lacing-transverse-pin',['drivebelt'],dcLacePin,'belt-pin',[0,94,0]);



for(const v of driveCamRegistry)v.geo=new Float32Array(v.geo);
return {driveCamRegistry,driveCamCatalog};
})();
const {frontCarriageExtra,frontCarriageCatalog}=(()=>{
// OEM 400-088-121 rev Jan 2012, figs 6-6 and 6-7: moving carriage.
// Transverse orientation and tube axis agree with corrected fixed 070006688.
// Unpublished dimensional estimates are matched to the extant assembly,
// while standardized hardware preserves the stated fractional-inch size.
const frontCarriageExtra=[];
const fcSlide=[-270,0,48.6],fcYY=[62.05,145.35],fcY=103.7,
 fcX=-685,fcZ=129.2,fcTubeR=4.15,fcIncl=.18,fcCos=1/Math.hypot(1,fcIncl),
 fcT=[-fcCos,0,fcIncl*fcCos],fcV=[fcIncl*fcCos,0,fcCos],
 fcTubeZ=x=>72.4875-.18*(x+414.3466),
 fcCast=[.68,.70,.71],fcMach=[.75,.76,.77],fcDark=[.23,.25,.27],
 fcBlack=[.18,.20,.22],fcWireCol=[.62,.65,.67],fcBronze=[.57,.37,.18],
 fcGroup=['frontcarriage'],fcNested=['frontcarriage','frontcasting'];
function fcAdd(key,id,geo,stage,off,groups=fcNested,moves=[]){
 frontCarriageExtra.push({key,id,geo,groups:groups.slice(),stage,off,
  moves:[{stage:'moving-carriage-slide',off:fcSlide.slice(),onlyGroup:true},...moves]});
}
function fcTransform(b,o,U,V=fcV,W=null){ // local Y -> U, local X -> V, local Z -> W
 if(!W)W=cross(V,U);
 return fastMap(b,p=>o.map((x,i)=>x+V[i]*p[0]+U[i]*p[1]+W[i]*p[2]),
  n=>o.map((_,i)=>V[i]*n[0]+U[i]*n[1]+W[i]*n[2]));
}
function fcRing(ro,ri,L,col=fcDark,edge=fcMach,bev=.22){
 const b=[],e=Math.min(bev,(ro-ri)/3,L/3);
 cylinder(b,ro-e,ro,-L/2,-L/2+e,col);
 cylinder(b,ro,ro,-L/2+e,L/2-e,col);
 cylinder(b,ro,ro-e,L/2-e,L/2,col);
 if(ri){cylinder(b,ri+e,ri,-L/2,-L/2+e,edge,true);
  cylinder(b,ri,ri,-L/2+e,L/2-e,edge,true);
  cylinder(b,ri,ri+e,L/2-e,L/2,edge,true)}
 annulus(b,ro-e,ri?ri+e:0,-L/2,edge,false);
 annulus(b,ro-e,ri?ri+e:0,L/2,edge,true);
 return b;
}
function fcRingY(x,y,z,ro,ri,L,col=fcDark,edge=fcMach,e=.22){
 return fcTransform(fcRing(ro,ri,L,col,edge,e),[x,y,z],[0,1,0],[1,0,0],[0,0,1]);
}
function fcRingZ(x,y,z,ro,ri,L,col=fcDark,edge=fcMach,e=.22){
 return fcTransform(fcRing(ro,ri,L,col,edge,e),[x,y,z],[0,0,1],[1,0,0],[0,-1,0]);
}
function fcPlate(P,H,lo,hi,col=fcCast,bev=.35){
 const at=frontLocal.length;frontPlate([P,...H],lo,hi,p=>p,n=>n,col,bev);
 return frontLocal.splice(at);
}
function fcShape(P,H,lo,hi,col=fcCast,bev=.35){
 return fcPlate(roundContour(P,1.1),H.map(h=>castCircle(...h,64)),lo,hi,col,bev);
}
// A fully bounded transverse cross-drill in the steel tubes and cast collars.
function fcDrilled(ro,ri,L,holes,hr,col,edge=fcMach){
 const b=[];
 for(const r of [ro,ri]){
  const inside=r===ri,sg=inside?-1:1;let y=-L/2;
  for(const hole of holes){
   const h=typeof hole==="number"?hole:hole.h,R=typeof hole==="number"?hr:hole.r,A=typeof hole==="number"?0:hole.a,da=Math.asin(R/r);
   cylinder(b,r,r,y,h-R,col,inside);
   cylinder(b,r,r,h-R,h+R,col,inside,A+da,A+PI-da);
   cylinder(b,r,r,h-R,h+R,col,inside,A+PI+da,A+TAU-da);
   for(const a0 of [A,A+PI]){
    const pt=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(R*u/r),A=a0+Math.asin(R*u*q/r);
     return {p:pos(r,a,h+R*v),P:pos(r,A,h+R*v*q),n:rad(a,sg),N:rad(A,sg)}};
    for(let j=0;j<64;j++){const a=pt(j*TAU/64),c=pt((j+1)*TAU/64);quad(b,a.p,a.P,c.P,c.p,col,a.n,a.N,c.N,c.n)}
   }
   y=h+R;
  }
  cylinder(b,r,r,y,L/2,col,inside);
 }
 for(const hole of holes)for(const s of [-1,1])for(let j=0;j<64;j++){
  const h=typeof hole==="number"?hole:hole.h,R=typeof hole==="number"?hr:hole.r,A=typeof hole==="number"?0:hole.a;
  const a=j*TAU/64,c=(j+1)*TAU/64,p=(r,t)=>{const x=s*Math.sqrt(r*r-(R*Math.cos(t))**2),z=R*Math.cos(t);return [x*Math.cos(A)-z*Math.sin(A),h+R*Math.sin(t),x*Math.sin(A)+z*Math.cos(A)]};
  quad(b,p(ro,a),p(ri,a),p(ri,c),p(ro,c),edge);
 }
 annulus(b,ro,ri,-L/2,edge,false);annulus(b,ro,ri,L/2,edge,true);
 return b;
}
const fcPinR=.1875*fastIn/2-.035,fcPinL=.875*fastIn,
 fcTubeMid=(-685-276)/2,fcTubeL=409/fcCos;
const fcTubePt=(x,y)=>[x,y,fcTubeZ(x)];
for(let i=0;i<2;i++){
 const y=fcYY[i],b=fcDrilled(fcTubeR,fcTubeR-.88,fcTubeL,[...(i===0?[{h:(fcTubeMid+280)/fcCos,r:2.45,a:PI/2}]:[]),...[-285,-675].map(x=>(fcTubeMid-x)/fcCos)],fcPinR+.065,fcDark,fcMach);
 fcAdd('fc-tube-'+i,'movingcarriagetube',fcTransform(b,fcTubePt(fcTubeMid,y),fcT,fcV,[0,1,0]),'moving-tubes',[-70,i?42:-42,12.6],fcGroup);
 for(const [j,x] of [[0,-675],[1,-285]]){
  const pin=fcTransform(slottedPinMesh(fcPinL,fcPinR,.51,.22),fcTubePt(x,y),fcV,fcT,[0,1,0]);
  fcAdd('fc-tube-pin-'+i+'-'+j,'shaftrollpin',pin,'moving-tube-pins',fcV.map(v=>v*(j===0?35:31)),fcGroup);
 }
}
// 070006055 cast bridge: OEM photo and fig 6-7 show asymmetric
// reinforced end cheeks, two thin outward ears and two integral
// mounting eyes along a narrow raised web. Keep all existing bore axes.
{
 const b=[],z=fcTubeZ(-675);
 const flat=(P,H,z,Z,bev=.38)=>fcTransform(fcShape(P,H,z,Z,fcCast,bev),[0,0,0],[0,0,1],[1,0,0],[0,1,0]);
 for(let i=0;i<2;i++){
  const y=fcYY[i],d=i?1:-1;
  b.push(...fcTransform(fcDrilled(6.65,fcTubeR+.08,18/fcCos,[0],fcPinR+.095,fcCast,fcMach),[-675,y,z],fcT,fcV,[0,1,0]));
  b.push(...fcRingY(fcX,y,fcZ,8.8,5.92,10.2,fcCast,fcMach,.60));
  // Tapered outer cheek joins the two separate tubular seats without blocking either bore.
  b.push(...fcShape([[-682,z+5],[-676,z+6.5],[-667,z+4],[-663,z+11],[-665,z+14],[-675,z+15],[-684,z+9]],[],
    Math.min(y+d*5.05,y+d*8.4),Math.max(y+d*5.05,y+d*8.4),fcCast,.65));
  const Y=y-d*8.3,ey=-675;
  // Integrated horizontal bumper eye. The drilled open bore continues
  // through the entire flat ear, with a light rounded lip.
  const earP=[[-681,y-d*3.2],[-679,Y-d*4.0],[-675,Y-d*5.0],[-670,Y-d*3.5],[-669,Y+d*3],[-668,y-d*2.2]];
  b.push(...flat(earP,[[ey,Y,2.44]],z+6.5,z+10.35,.34));
  b.push(...fcRingZ(ey,Y,z+10.85,3.9,2.44,1.0,fcCast,fcMach,.24));
  // The side with the clamp has a real raised drilled collar; opposite
  // end has a lighter web ear, as in the casting photographs.
  const cx=fcX+4.8, cy=y, cz=fcZ-2.9;
  if(i){
   b.push(...fcRingZ(cx,cy,cz,4.45,runThreadMajor+.12,6.5,fcCast,fcMach,.42));
   b.push(...flat([[cx+3.1,cy-3.4],[-665,cy-4],[-664,cy+4],[cx+3.1,cy+3.4]],[],cz-2.8,cz+2.8,.40));
  } else {
   b.push(...flat([[-673,y-9.2],[-667,y-9.6],[-663,y-6],[-662,y-1],[-667,y+2],[-671,y-2]],
     [[-667,y-4.5,2.35]],z+8.3,z+12.15,.45));
  }
 }
 // Channel-shaped cast crossbar, two integral upper mounting bosses;
 // its end blocks blend into the curved cheeks.
 const lo=fcYY[0]-2.5,hi=fcYY[1]+2.5;
 const Q=[[-671,lo+3],[-668,lo],[-662,lo+1],[-661,lo+6],[-663,hi-5],[-666,hi],[-670,hi-2]];
 const H=[[-666,95,1.88],[-666,112,1.88]];
 b.push(...flat(Q,H,130.15,133,.35));
 b.push(...flat([[-668.5,lo+3],[-664.3,lo+3],[-664.3,hi-3],[-668.5,hi-3]],H,119.5,130.2,.18));
 b.push(...flat([[-671,lo+3],[-662,lo+3],[-662,hi-3],[-671,hi-3]],H,117.5,119.7,.38));
 for(const y of [95,112])b.push(...fcRingZ(-666,y,133.65,3.45,1.88,1.7,fcCast,fcMach,.26));
 fcAdd('fc-casting','frontcarriagecasting',b,'moving-front-cast',[-38,0,6.84]);
}
// 070-006-021 black steel hollow sleeve; bronze inserts and the
// rotating separate 070-006-014 pivot shaft are concentric in it.
const fcSleeveLo=57,fcSleeveHi=150.4,fcShaftR=3.52;
{
 const m=(fcSleeveLo+fcSleeveHi)/2,L=fcSleeveHi-fcSleeveLo,ro=tightTubeR,ri=4.64;
 const b=fcRingY(fcX,m,fcZ,ro,ri,L,fcBlack,fcMach,.24);
 for(const y of [fcSleeveLo+2.65,fcSleeveHi-2.65])b.push(...fcRingY(fcX,y,fcZ,ri,fcShaftR+.07,5.3,fcBronze,fcBronze,.17));
 fcAdd('fc-transverse-sleeve','frontcarriagesleeve',b,'moving-front-sleeve',[0,155,0]);
}
const fcKeyHalf=.09375*fastIn/2,fcKeyRad=.50*fastIn/2,
 fcKeySeat=Math.sqrt(fcShaftR**2-fcKeyHalf**2),fcKeyOuter=fcKeySeat+.042*fastIn,
 fcKeyCentre=fcKeyOuter+fcKeyRad-.194*fastIn,fcKeyLength=.531*fastIn,
 fcKeyCY=[52.55,154.85];
function fcKeyHole(x,z,R){
 const a=Math.asin(fcKeyHalf/R),P=[[x+Math.sqrt(R*R-fcKeyHalf*fcKeyHalf),z+fcKeyHalf]];
 for(let j=1;j<=64;j++){const t=a+(TAU-2*a)*j/64;P.push([x+R*Math.cos(t),z+R*Math.sin(t)])}
 P.push([x+fcKeyOuter+.09,z-fcKeyHalf],[x+fcKeyOuter+.09,z+fcKeyHalf]);
 return P;
}
{
 // 907-000-100 is the OEM #403 high-profile Woodruff (half-moon)
 // key, .09375 x .50 inch. Seat cut follows its circular cutter.
 const b=[],lo=47.5,hi=159.9,R=fcShaftR,h=fcKeyHalf,
 floor=y=>{let v=R;for(const c of fcKeyCY){const d=y-c;if(Math.abs(d)<fcKeyRad)v=Math.min(v,fcKeyCentre-Math.sqrt(fcKeyRad*fcKeyRad-d*d))}return v};
 const x0=Math.sqrt(R*R-h*h),a=Math.asin(h/R);
 // Open cylinder except for the small angular strip over each keyway.
 cylinder(b,R,R,lo+.25,hi-.25,fcDark,false,a,TAU-a);
 for(let k=0;k<200;k++){
  const u=lo+.25+(hi-lo-.5)*k/200,v=lo+.25+(hi-lo-.5)*(k+1)/200,
   X=Math.min(x0,floor(u)),Y=Math.min(x0,floor(v));
  // Curved cavity floor and two vertical sidewalls of the milled seat.
  if(X<x0-.005||Y<x0-.005){
   quad(b,[X,u,-h],[X,u,h],[Y,v,h],[Y,v,-h],fcMach,[1,0,0]);
   quad(b,[X,u,h],[x0,u,h],[x0,v,h],[Y,v,h],fcMach,[0,0,-1]);
   quad(b,[x0,u,-h],[X,u,-h],[Y,v,-h],[x0,v,-h],fcMach,[0,0,1]);
  }else cylinder(b,R,R,u,v,fcDark,false,-a,a);
 }
 cylinder(b,R-.25,R,lo,lo+.25,fcDark);
 cylinder(b,R,R-.25,hi-.25,hi,fcDark);
 annulus(b,R-.25,0,lo,fcMach,false);annulus(b,R-.25,0,hi,fcMach,true);
 fcAdd('fc-pivot-shaft','frontpivotshaft',fcTransform(b,[fcX,0,fcZ],[0,1,0],[1,0,0],[0,0,1]),'moving-front-pivot',[0,-152,0]);
 for(let i=0;i<2;i++){
  const y=fcKeyCY[i],lim=Math.acos((fcKeyCentre-fcKeySeat)/fcKeyRad),P=[];
  for(let j=0;j<=48;j++){const t=-lim+2*lim*j/48;P.push([fcX+fcKeyCentre-fcKeyRad*Math.cos(t),y+fcKeyRad*Math.sin(t)])}
  // Hi-Pro: two anti-rock feet outside the curved cutter seat.
  P.push([fcX+fcKeySeat,y+fcKeyLength/2],[fcX+fcKeyOuter,y+fcKeyLength/2-.15],
    [fcX+fcKeyOuter,y-fcKeyLength/2+.15],[fcX+fcKeySeat,y-fcKeyLength/2]);
  const k=fcPlate(P,[],-fcKeyHalf,fcKeyHalf,fcDark,.065);
  fcAdd('fc-pivot-key-'+i,'frontpivotkey',fcTransform(k,[0,0,fcZ],[0,0,1],[1,0,0],[0,1,0]),'moving-front-keys',[17,0,0]);
 }
}
// Same 070-006-011 pulley mesh already validated in tightener. Reuse
// actual vertices (rather than approximating a second SKU).
{
 const p=carriageMap([uc,tS,tV]);p[0]*=-1;
 const b=fastMap(tightParts.tightroller.slice(),q=>[q[0]-p[0]+fcX,q[1]-p[1]+fcY,q[2]-p[2]+fcZ],n=>n);
 fcAdd('fc-front-pulley','tightroller',b,'moving-front-pulley',[-42,0,-36]);
}
// 070006016/015 OEM service photo, 400-088-121 fig 6-7, and
// 400-088-012B field-replacement parts. Silver ribbed castings with
// four METAL track bearings on the distal portion. Bearing 000026251,
// #10-32 truss screw 813540082 and external tooth washer 957100002
// are separately selectable, actual service components (not nylon).
const fcArmY=[53,154.4];
// Independently digitized from the OEM RH measured face / angled views
// and the LH casting photo, maintaining the common far contact position.
// RH roller bank is closer to the free end; LH has a longer roller bank.
const fcArmRolls=[
 [89,109,129,149].map(u=>[fcX-u,fcZ+.17*u+5.7]),
 [74,99,124,149].map(u=>[fcX-u,fcZ+.17*u+5.7])
];
const fcTripR=.875*fastIn/2,fcTripThread=.190*fastIn/2,fcTripPitch=fastIn/32,
 fcTripRoot=fcTripThread-.61*fcTripPitch;
function fcTripBearing(){
 const B=[],silver=[.70,.72,.74],mach=[.79,.81,.82],shadow=[.23,.24,.25],
  R=fcTripR,rim=6.35,inner=5.10;
 // Crowned, rounded steel outer race, no painted nylon tire.
 const profile=[[-2.50,R-1.25],[-2.26,R-.65],[-1.60,R-.23],[-.75,R],[.75,R],[1.60,R-.23],[2.26,R-.65],[2.50,R-1.25]];
 for(let k=0;k<profile.length-1;k++)cylinder(B,profile[k][1],profile[k+1][1],profile[k][0],profile[k+1][0],silver);
 cylinder(B,rim,rim,-2.50,2.50,mach,true);
 annulus(B,R-1.25,rim,-2.50,mach,false);annulus(B,R-1.25,rim,2.50,mach,true);
 // dark separation ring between the stationary threaded center and rotating outer race.
 cylinder(B,rim-.025,rim-.025,-2.05,2.05,shadow,true);
 annulus(B,rim-.025,inner,-1.60,shadow,false);annulus(B,rim-.025,inner,1.45,shadow,true);
 // Open polished bearing race: individual exposed steel balls in the
 // annular gap, as on the actual factory rollers and service bearing.
 const raceR=(rim+inner)/2,ballR=.58,ballY=1.89;
 for(let i=0;i<14;i++){
  const a=TAU*(i+.5)/14,c=[raceR*Math.cos(a),ballY,raceR*Math.sin(a)];
  const pt=(t,h)=>[c[0]+ballR*Math.cos(t)*Math.cos(h),c[1]+ballR*Math.sin(h),c[2]+ballR*Math.sin(t)*Math.cos(h)];
  for(let k=0;k<8;k++)for(let j=0;j<12;j++){
   const h=-PI/2+PI*k/8,H=-PI/2+PI*(k+1)/8,t=TAU*j/12,T=TAU*(j+1)/12,
    A=pt(t,h),C=pt(T,h),D=pt(T,H),E=pt(t,H);
   quad(B,A,C,D,E,[.78,.80,.82],unit(sub(A,c)),unit(sub(C,c)),unit(sub(D,c)),unit(sub(E,c)));
  }
 }
 // Raised concentric hub at the rear, as visible on reverse-side product photo.
 cylinder(B,3.15,3.40,-3.90,-3.62,mach);cylinder(B,3.40,3.40,-3.62,-2.60,mach);
 cylinder(B,3.40,inner,-2.60,-2.20,mach);cylinder(B,inner,inner,-2.20,1.65,mach);
 annulus(B,3.15,fcTripThread+.12,-3.90,mach,false);
 ringSurface(B,-3.90,1.65,(y,a)=>Math.max(fcTripThread+.055-Math.min(y+3.90,1.65-y)*1.4,
   fastThreadRadius(y,a,fcTripPitch,-3.90,fcTripRoot+.07,fcTripThread+.07)),silver,120,72,true);
 // Front inner plate contains a genuine diametral driver slot interrupted
 // by its threaded bore. The two side walls and two slot floors are solid.
 const w=.47,ri=fcTripThread+.07,ao=Math.asin(w/inner),ai=Math.asin(w/ri),
  lo=1.65,hi=2.36;
 for(const h of [0,PI]){
  const oa=h+ao,ob=h+PI-ao,ia=h+ai,ib=h+PI-ai;
  cylinder(B,inner,inner,lo,hi,mach,false,oa,ob);
  cylinder(B,ri,ri,lo,hi,mach,true,ia,ib);
  for(let j=0;j<72;j++){const u=j/72,v=(j+1)/72;quad(B,pos(ri,ia+(ib-ia)*u,hi),pos(inner,oa+(ob-oa)*u,hi),pos(inner,oa+(ob-oa)*v,hi),pos(ri,ia+(ib-ia)*v,hi),mach,[0,1,0]);}
  const k=Math.cos(h),X=(r,z)=>k*Math.sqrt(r*r-z*z);
  for(const sign of [-1,1]){const z=sign*w;quad(B,[X(ri,z),lo,z],[X(inner,z),lo,z],[X(inner,z),hi,z],[X(ri,z),hi,z],mach,[0,0,-sign]);}
  for(let j=0;j<24;j++){const z=-w+2*w*j/24,Z=-w+2*w*(j+1)/24;quad(B,[X(ri,z),lo,z],[X(inner,z),lo,z],[X(inner,Z),lo,Z],[X(ri,Z),lo,Z],mach,[0,1,0]);}
 }
 return B;
}
function fcTripScrew(){
 const B=[],steel=[.68,.71,.74],mach=[.77,.80,.83],r=fcTripThread,
  L=.5*fastIn,head=3.65,w=.47,l=1.72;
 const recess=a=>Math.max(Math.min(l/Math.max(.00001,Math.abs(Math.cos(a))),w/Math.max(.00001,Math.abs(Math.sin(a)))),Math.min(w/Math.max(.00001,Math.abs(Math.cos(a))),l/Math.max(.00001,Math.abs(Math.sin(a)))));
 cylinder(B,2.35,3.04,-1.68,-1.42,mach);cylinder(B,3.04,head,-1.42,-.55,mach);cylinder(B,head,head-.19,-.55,0,steel);
 radialFace(B,-1.68,recess,()=>2.35,mach,144,false);
 ringSurface(B,-1.68,-.76,(y,a)=>recess(a)*(1-.35*(y+1.68)/.92),steel,8,72,true);
 radialFace(B,-.76,()=>0,a=>.65*recess(a),steel,144,false);
 annulus(B,head-.19,r,0,mach,true);
 fastMaleThread(B,0,L,fcTripRoot,r,fcTripPitch,0,steel);
 annulus(B,fcTripRoot,0,L,steel,true);return B;
}
function fcTripLockwasher(){
 const P=[],R=3.12,rr=2.48,N=10;
 // Ten external radial teeth; one continuous #10 through bore.
 for(let k=0;k<N;k++)for(const [t,r] of [[-.37,rr],[-.22,R],[.22,R],[.37,rr]]){const a=TAU*(k+t)/N;P.push([r*Math.cos(a),r*Math.sin(a)]);}
 return fcPlate(P,[castCircle(0,0,fcTripThread+.10,72)],0,.48,[.65,.68,.71],.055);
}
const fcTripWheel=fcTripBearing(),fcTripBolt=fcTripScrew(),fcTripWasher=fcTripLockwasher();
// Root is a true two-axis bored casting; the pivot-key recess and
// perpendicular clamp bore actually remove material rather than being
// painted circles. The RH triangular eye and LH short flat tail have
// independent outlines. The rest of each arm is a tapered rounded spine.
function fcArmRootBuild(i,Y){
 const B=[],rh=i===0;
 const P=roundContour(rh?
  [[-10,-4.8],[-11,-1],[-10,4.4],[-7.8,7],[-1.8,7.0],[1.0,11.2],[2.9,17.8],[5.0,20.0],[9.4,18.9],[12.0,14.9],[17.0,10.1],[20,6.0],[24,5.1],[24,.0],[18,-2.7],[13,-4.1],[2,-7.4],[-6.9,-6.8]]:
  [[-22,-1.8],[-21.2,1.7],[-17.5,3.0],[-11,4.2],[-6.2,6.6],[-1.2,7.0],[8,5.7],[17,5.1],[23,5.3],[24,1.8],[20,-1.9],[13,-4.1],[5,-6.0],[-3,-6.9],[-11,-4.2],[-20,-3.1]],1.0);
 const smoothMin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
 const edges=P.map((b,j)=>{const a=P[(j+P.length-1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1];return [a[0],a[1],b[1],dx,dz,1/(dx*dx+dz*dz||1)]});
 const poly=(u,z)=>{let inside=false,d=1e9;for(const e of edges){
  const [x,y,Y,dx,dz,inv]=e,X=u-x,Z=z-y,t=Math.max(0,Math.min(1,(X*dx+Z*dz)*inv)),A=X-dx*t,C=Z-dz*t;
  d=Math.min(d,A*A+C*C);
  if((y>z)!==(Y>z)&&u<dx*(z-y)/dz+x)inside=!inside;
 }return (inside?-1:1)*Math.sqrt(d)};
 const roundIntersect=(a,b,r)=>Math.min(Math.max(a+r,b+r),0)+Math.hypot(Math.max(a+r,0),Math.max(b+r,0))-r;
 const sdf=([u,y,z])=>{
  // Thin sloped eye at the 10-pin cable attachment: align its faces to
  // the already-installed ball stud shoulder and retaining nut.
  const q=rh?Math.max(0,Math.min(1,(z-6.6)/8.5)):0,tail=rh?0:Math.max(0,Math.min(1,(-u-8)/13)),
   h=2.3-1.28*q-.8*tail,mid=1.52*q;
  let S=roundIntersect(poly(u,z),Math.abs(y-mid)-h,.28);
  S=smoothMin(S,roundIntersect(Math.hypot(u,z)-6.65,Math.abs(y)-3.75,.34),.7);
  // Clamp bore opening runs vertically through the offset boss.
  S=smoothMin(S,roundIntersect(Math.hypot(u+4.8,y)-3.72,Math.abs(z+1.5)-5.58,.4),.65);
  const bore=Math.hypot(u,z)-(fcShaftR+.10),
   key=Math.max(-u-fcKeyOuter-.09,u,Math.abs(z)-fcKeyHalf-.04),
   clamp=Math.hypot(u+4.8,y)-(runThreadMajor+.10);
  S=Math.max(S,-Math.min(bore,key),-clamp);
  if(rh)S=Math.max(S,1.85-Math.hypot(u-6,z-16.3));
  return S;
 };
 // A small local isosurface avoids mutually intersecting solid collars.
 const lo=[rh?-12.5:-23.5,-5,-9],hi=[32.5,5.4,rh?21.5:9.5],step=.52,N=lo.map((q,k)=>Math.ceil((hi[k]-q)/step)),
  axis=lo.map((l,k)=>Array.from({length:N[k]+1},(_,j)=>l+j*(hi[k]-l)/N[k])),
  index=(a,b,c)=>(a*(N[1]+1)+b)*(N[2]+1)+c, field=new Float32Array((N[0]+1)*(N[1]+1)*(N[2]+1)),
  at=(a,b,c)=>[axis[0][a],axis[1][b],axis[2][c]],toWorld=q=>[fcX-q[0],Y+q[1],fcZ+q[2]],
  grad=p=>unit([0,1,2].map(k=>{let a=p.slice(),b=p.slice();a[k]+=.035;b[k]-=.035;return sdf(a)-sdf(b)})),
  normal=n=>[-n[0],n[1],n[2]];
 for(let a=0;a<=N[0];a++)for(let b=0;b<=N[1];b++)for(let c=0;c<=N[2];c++)field[index(a,b,c)]=sdf(at(a,b,c));
 const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  tets=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
 function emit(A,C,D){
  let a=toWorld(A),c=toWorld(C),d=toWorld(D),n=normal(grad(A)),m=normal(grad(C)),k=normal(grad(D));
  if(dot(cross(sub(c,a),sub(d,a)),n)<0)tri(B,a,d,c,fcCast,n,k,m);else tri(B,a,c,d,fcCast,n,m,k);
 }
 for(let a=0;a<N[0];a++)for(let b=0;b<N[1];b++)for(let c=0;c<N[2];c++){
  const v=corners.map(q=>field[index(a+q[0],b+q[1],c+q[2])]);if(v.every(x=>x>=0)||v.every(x=>x<0))continue;
  const pp=corners.map(q=>at(a+q[0],b+q[1],c+q[2]));
  const lerp=(i,j)=>{const t=v[i]/(v[i]-v[j]);return pp[i].map((x,k)=>x+t*(pp[j][k]-x))};
  for(const T of tets){const I=T.filter(j=>v[j]<0),O=T.filter(j=>v[j]>=0);if(!I.length||!O.length)continue;
   if(I.length===1)emit(...O.map(j=>lerp(I[0],j)));
   else if(O.length===1)emit(...I.map(j=>lerp(j,O[0])));
   else {const A=lerp(I[0],O[0]),C=lerp(I[0],O[1]),D=lerp(I[1],O[1]),E=lerp(I[1],O[0]);emit(A,C,D);emit(A,D,E)}
  }
 }
 return B;
}
// Offline simplification of fcArmRootBuild (0.01-unit coordinates,
// signed-byte normals, indexed triangle lists). Avoid running the
// local isosurface solver on a mobile device every time the viewer loads.
const fcArmRootData=[[2344,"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NAA2ADMAMwA2ADcANQA4ACkANgA6ADcANQAmADsANAA5ADYANQA7ADwANQA8AD0AOAA1AD0AOAA9AD4AOAA+ABsAGwA+AD8AGwA/AB0AHQA/AEAAHQBAAB4AJAAjAEEAJABBAEIAJABCACUAJQBCAEMAJQBDABkAGQBDAEQAGQBEADkAOQBEAEUAOQBFAEYANgA5AEYANgBGADoAHgBAAB8AHwBAACAAIABAACIAIgBBACMARABDAEIARwBPAEgARwBIAEkAJgBIAE8AJgAnAEgASAAnAEoASABKAEkAJwAqAEoAKgAsAEoABwAtACwABwALAC0ACwANAC0AMQAyAEsAMgAzAEwAMgBMAEsAMwA3AEwATABNAEsATABOAE0ATAA3AE4ARwBQAFEARwBRAE8AJgBPAFEANwBSAE4ANwA6AFIAOwAmAFEAUABTAFEAUQBTAFQAOwBUADwAOwBRAFQAPABUAFUAPABVAD0ARgBFAIcARgCHAFYARgBWADoAOgBWAFcAUgA6AFcAPQBVAD4APgBVAD8APwBVAEAAIgBAAEEAQgCHAEQARACHAEUAWABaAFkAWABbAFoARwBaAFsARwBJAFoAWgBJAFwAWgBcAFkASQBKAFwAMQBLAC0ASwBvAC0ASwBNAG8ATQBOAF0ATQBdAG8ATgBjAF0AXQBjAF4AXQBeAG8AWABfAFsARwBbAGAAWwBfAGAAYABiAGEAYQBQAGAAUABHAGAATgBSAGQATgBkAGMAYQBlAFAAZQBmAGcAUwBQAGcAUABlAGcAVwBWAGgAVwBoAGkAVwBpAFIAUgBpAGQAUwBnAFQAVABnAFUAhwCIAFYAVgCIAGgAagBsAGsAWABsAGoAWABZAGwAbABZAG0AbABtAGsAWQBcAG0ASgAsAFwAXABuAG0ALAAtAG8ALABvAFwAXABvAG4AbwBeAHAAXgBjAHYAXgB2AHEAXgBxAHAAdgB3AHEAcgBzAGoAXwBqAHMAXwBYAGoAdAB1AHkAcgB1AHQAcgB0AHMAeAB6AHkAdAB5AHoAdAB6AHsAdAB7AHMAYABfAHMAYwBkAIQAYwCEAHYAdgCEAHcAeAB8AH0AegB4AH0AewB6AH0AewB9AGIAewBiAHMAYgBgAHMAfAB+AH8AfQB8AH8AfQB/AIAAfQCAAGIAfwB+AIEAfwCBAIAAgACCAGIAYQBiAIIAgACBAIMAgACDAIIAZQBhAIIAZQCFAGYAZQCCAIUAggCDAIUAZgCGAGcAaQCJAGQAZACJAIQAhgBmAIUAZwCHAFUAZwCGAIcAhwCGAIgAVQCHAEAAQACHAEEAQQCHAEIAiACJAGgAaQBoAIkAjgCPAKsAagCPAJAAagBrAI8AigCPAGsAigCrAI8AiwBrAG0AiwCKAGsAiwBtAG4AjACLAG4AjQCMAG4AbgBvAJEAjQBuAJEAbwBwAJIAbwCSAJEAcABxAJMAcQB3AJQAcQCUAJUAcQCVAJMAlACaAJUAlAB3AJoAjgCWAJcAlwB1AJAAjwCXAJAAjwCOAJcAcgCQAHUAcgBqAJAAlgCYAJcAlgCZAJgAmAB5AJcAdQCXAHkAeAB5AJkAmACZAHkAfAB4AJsAeACZAJsAdwCcAJoAfACbAH4AhACfAHcAdwCfAJwAnQCeAH4AmwCdAH4AfgCeAIEAnQCgAJ4AngChAIEAgQChAIMAngCiAKEAngCgAKIAoQCiAKMAgwCjAKQAgwChAKMAgwCkAIUAhACJAKUAhAClAJ8AnwClAJwAhQCkAKYApACjAKYAhQCmAIYAhgCmAIgAiACmAKcAiACnAKgAiACoAIkAqQCrAKoAqQCsAKsAqwDTAKoAigDTAKsAigCLANMA0wCLAK0ArQCuANcArQCLAK4AiwCMAK4ArgDZANcArgDaANkArgCvANoArgCwAK8ArgCMALAAsACMALEAjACNALEAsQCNALIAqQCzAKwAswCOAKwAjgCrAKwAjQCRALIAkQCSALIAcACTAJIAkwCVALQAkwC0AJIAlQC1ALQAlQCaALUAlgCOALYAjgCzALYAtQC4ALcAmgC4ALUAmQCWALkAlgC2ALkAmgC6ALgAuAC6ALsAmwCZALwAmQC5ALwAnAC9AJoAmgC9ALoAugC9AL4AugC+ALsAnQCbAL8AmwC8AL8AnADAAL0AoACdAMEAnQC/AMEAnADCAMAAoADBAMMAoADDAKIAxAClAMUAnAClAMQAnADEAMIAwQDGAMMAwwDGAMcAogDDAMcAogDHAMgAogDIAKMAowDIAKYAyADJAKYAyQDKAKYAygDLAKYApgDLAKcAywDMAKcAzADNAKcAzQDOAKcAzgDPAKcApwDQAKgApwDPANAAiQDFAKUA0gDTANQA1ADVANIA1ADWABgB1gDUAK0A1gCtANcA1gAZARgB1gDYABkB1gDXANgA2AAdARkB2ADXANkA2ADaAB0B2ADZANoA2gAfAR0B2gDbAB8B2gDcANsA3ACvAN0A3QCvAN4A3gCvAN8A0QDhAKoA4QCpAKoA0gCqANMA0gDRAKoA1ADTAK0A2gCvANwArwCwAN8A3wCwAOIAsACxAOMAsADjAOIA4ADiAOMA4ADfAOIA4ADjAOQA4wCxAOQAsQCyAOQAswCpAOUAqQDhAOUAsgCSAOYAsgDmAOQAkgC0AOcAkgDnAOYAtADoAOcAtAC1AOgAtgCzAOkAswDlAOkAtwDqALUAtQDqAOgAuQDtAOwAuQC2AO0AtgDpAO0A7QDpAO4A7QDuAOwA7gDvAOwA7gDwAO8A7gDxAPAA7gDpAPEA8ADyAO8A8ADxAPMA8ADzAPIA8wDxAOsAuADzALcAtwDzAOoA6gDrAPMAuQDsAPQA7ADvAPQA7wD1APQA7wDyAPUAuwD1APIAuwDyALgAuADyAPMAvAD0APYAvAC5APQA9AD1APYA9QD3APYAvgD3APUAvgD1ALsAvAD2APgA9gD5APgA9gD3APkA9wD6APkAvQD6APcAvQD3AL4AvwC8APsAvAD4APsA+AD8APsA+QD9APwA+QD8APgA+QD6AP0A+gD/AP0A/QD/AP4AwAD/AL0AvQD/APoAwQC/AAABvwD7AAEBvwABAQAB/AABAfsA/AD9AAEBwgACAcAAwAACAf8A/wACAf4AwQAAAQMBBAHFAAUBxADFAAQBxAAEAcIAwgAEAQIBwQAGAcYAwQADAQYBzQAHAc4AzwAIAQkBzgAIAc8AzgAHAQgBzwAJAdAAqADFAIkAxgAKAccAxwAKAcgAyAAKAQsByQDIAAsByQALAQwByQAMAcoAygAMAQ0BygANAQ4BygAOAcsAywAOAQ8BywAPARABywAQAcwAzAAQAREBzAARARIBzQDMABIBzQASAQcBFQEXARYBFQEYARcBFwEYARkBFwEaARYBFwEbARoBFwEZARsBGwEcARoBGwEZARwBHAEZAR0BHAEeARoBHAEdAR8BHAEfAdsAHAEgAR4BHAEhASABHAHbACEBIQHbAN0AJAElAVQBJAHRACUB0QDSACUBJQFVAVQB0gDVACUBJQHVAFcBJQFXAVUB1QAUAVcBEwEUAdUA1AAYAdUAFQHVABgBFQETAdUA2wDcAN0AIgHdAN4AIgEhAd0A3gDfACMBIgHeACMB3wAmASMB3wDgACYBJgEnASMBJgFkAScBJgHgAGQB4QDRACgB0QAkASgB5AApAeAA4AApAWQB5QDhACoB4QAoASoB5AAtASkB5ADmAC0B5gAuAS0B5gDnAC4B5wDoAC4B6QDlAC8B5QAqAS8BLwEwAekALwExATABKwExAS8BKwEvASoBLAExASsBMQHrADABLAEyATEBMQEyAesALQEyASwBLgEyAS0B6gDrADIB6gAyAegA6AAyAS4BMAHrAOkA8QDpAOsAAAEBATMBAQE0ATMBAQH9ADQB/QA1ATQB/QD+ADUB/gA2ATUB/gA3ATYB/gACATcBAAEzAQMBNAE4ATMBNQE4ATQBNQE5ATgBNQE6ATkBNQE7AToBNQE8ATsBNgE8ATUBNgE9AT4BNgE+ATwBPQEFAT4BBAEFAT0BBAE9AQIBAgE9ATcBNwE9ATYBBgEDAT8BCQEIAUABCQFBAdAA0ABCAagA0ABBAUIBqABCAcUAxQBCAXQBBQHFAHQBBQF0AT4BBgFDAcYABgE/AUMBQwFEAcYAxgBEAQoBCgFEAUUBCgFFAQsBCwFFAUYBCwFGAUcBEQFIAUkBEQFJARIBEgFJAUoBEgFKAQcBSgFAAQgBSgEIAQcBRQFEAUsBRQFLAUwBCwFNAQwBCwFHAU0BDAFNAU4BDAFOAQ0BDQFOAU8BDgENAU8BDgFPAVABDgFQAQ8BDwFQAVEBDwFRARABSAERARABUgFUAVMBUwFUAVUBUwFVAVYBVgFVAVcBVgFXAVgBWAFXAVkBWQFXARQBWQEUAVoBEwFaARQBWgFbAVkBEwEVAVoBFQFcAVoBWgFcAV0BWgFdAVsBFQEWAVwBXAEWAV0BFgEaAV0BGgEeAV0BHgFeAV0BHgEgAV4BIQFfASABIAFfAV4BIQEiAV8BXwFgAV4BIgEjAV8BXwEjAWEBXwFhAWABYQEjAWIBJAFUAWMBUgFjAVQBIwEnAWQBIwFkAWIBKAEkAWUBJAFjAWUBKQFmAWQBKAFnASoBKAFoAWcBKAFlAWgBKgFnASsBKwFnAWkBZwFoAWkBaQFqASsBagFpAWsBKwFqASwBLAFqAWwBagFrAWwBbAFrAW0BbAFtASwBLAFtAS0BLQFtASkBKQFmAW0BZgFrAW0BAwEzAW4BbgEzAW8BMwE4AW8BbwFwAW4BbwFxAXABbwE4AXEBOAE5AXEBOQE6AXEBcQFyAXABcQFzAXIBcQE6AXMBOgE7AXMBOwFzATwBcwF0AXIBcwF1AXQBcwE8AXUBdQE+AXQBdQE8AT4BPwEDAXYBAwFuAXYBCQF3AXgBCQFAAXcBCQF5AUEBCQF4AXkBQQF5AUIBPwF6AUMBPwF2AXoBQAGrAXcBSgGrAUABegF7AUMBQwF7AaUBQwF8AUQBQwGlAXwBRAF8AX0BRAF9AUsBSwF9AX4BSwF+AUwBRQFMAX8BRQF/AYABRQGAAUYBgAF/AYEBgAGBAUYBRgGBAUcBgQGCAUcBRwGCAU0BTQGCAYMBTQGDAYQBTQGEAU4BTgGEAYUBTgGFAU8BUAGGAVEBUQGGAYcBUQGHAYgBUQGIARABEAGIAYkBEAGJAUgBiQGKAUgBSAGKAUkBigGLAUkBSgFJAYsBSgGLAasBTwGFAYYBUAFPAYYBUgGMAY0BjAFSAY4BUgFTAY4BjgFTAY8BUwFWAY8BWAFZAVYBVgFZAZABWQGRAZABWQFbAZEBXQFeAVsBWwFeAZEBXgGSAZEBXgFgAZIBYAFhAZIBYQFiAZMBYQGTAZIBYgGUAZMBYwFSAZUBUgGNAZUBYgFkAZYBYgGWAZQBZQFjAZcBYwGVAZcBZgGZAWQBZgGYAZkBZAGZAZYBZQGXAWgBaQFoAWsBaAGYAWsBaAGXAZgBZgGYAWsBbgFwAZoBcAGbAZoBcAGcAZsBcAFyAZwBdgFuAZ0BbgGeAZ0BbgGaAZ4BmgGfAZ4BmgGbAaABmgGgAZ8BmwGhAaIBmwGiAaABeAGiAaEBeAF3AaIBeAGjAaEBeAF5AaMBmwGjAaEBmwGcAaMBnAF5AaMBnAF5AUIBnAFCAXIBcgF0AUIBdwGrAaQBdwGkAaIBpQGmAXwBpgGnAXwBfAGnAX0BfgGoAUwBTAGoAakBTAGpAX8BfwGpAYEBiQGsAYoBigGsAaoBigGqAYsBqgGrAYsBgQGpAYIBgwGCAYQBhAGCAYUBhQGCAYYBhgGCAYgBggGpAYgBhgGIAYcBiAGpAawBiAGsAYkBjAGtAY0BrQGMAa4BjAGOAa4BjgGvAa4BjgGPAa8BjwGwAa8BVgGQAY8BjwGQAbEBjwGxAbABkAGRAbEBkQGyAbEBkQGzAbIBkQG0AbMBkQGSAbQBkgG1AbQBkgGTAbYBkgG2AbUBkwG3AbYBkwGUAbcBtwG4AbYBlgG5AZQBlAG6AbcBlAG5AboBlwGVAbsBuwG8Ab0BvAG+Ab8BvAG/Ab0BvwG+AcABlgGZAcEBlgHBAbkBuQHBAcIBmQHDAcEBmQGYAcMBuQHCAboBvQGXAbsBvQGYAZcBvwGYAb0BwQGYAb8BwwGYAcEBnQHEAXYBnQGeAcQBxAGeAcUBngHGAcUBngHHAcYBngHIAccBngGfAcgBnwHJAcgBnwHKAckBnwHLAcoBnwGgAcsBoAHMAcsBoAHNAcwBoAGiAc4BoAHOAc0BzQHPAc4BzQHPAdABzQHQAcwBzwHRAdABzwHOAdEBegF2AdIBdgHEAdIBpAHTAaIBzgHTAdEBzgGiAdMBegHUAXsBegHSAdQBewHUAdUBewHVAaUBpQHVAdYBpQHWAaYB1gHXAaYB1wGnAaYBpwHYAX0B2AHZAX0BfQHZAX4BfgHZAdoBfgHaAagBqgHcAdsBqgHbAasBqwHbAaQBpAHbAdMBqAHaAakBqQHdAawBqQHaAd0BqgGsAdwBrAHdAdwBrQHeAY0B3gGtAd8BrQGuAd8B3wGuAeABrgGvAeABrwGwAeIBrwHiAeEBsAGxAeIBsQGyAeMBsQHjAeIBsgGzAeQBsgHkAeMBswHlAeQBswHmAeUBswG0AeYBtAHnAeYBtAHoAecBtAG1AegBtQHpAegBtQG2AekBtgG4AeoBuAHrAeoBuAG3AewBuAHsAesBlQGNAe0BjQHeAe0B5gHuAeUB5gHvAe4BtwG6AfABtwHwAewBlQHxAbsBlQHtAfEBvgHzAfIB5QH0AfIB8gH0Ab4BvgH0AcAB7gH0AeUB7gH1AfQB7gH2AfUB9AH1AcAB7gHvAfYBwAHBAb8BwgH3AboBugH3AfAB8AH3AfgB9wHCAfgB8QH5AbsBuwH5AbwBvAH5AfoBvAH6Ab4BvgH6AfMBwAH1AcEBwQH1AfsBwQH7AcIB+AH7AcIBxAHFATMCxQHGATMCxgE2AjMCxgHHATYCxwE5AjYCxwHIAToCxwE6AjkCyAH8AToCyAHJAfwByQH9AfwByQE+Av0ByQHKAT8CyQE/Aj4CygFBAj8CygH/AUECygHLAf8BzAHQAf4BzAH+AcsBywH+Af8B/gEAAv8B/gHQAQAC0AHRAQEC0AEBAgACAAIBAgICAAICAgMCAAIDAv8B/AEFAgQC/QEFAvwB0QHTAQYC0QEGAgEC1AEHAtUB1QEHAtYB1gEIAtcB1wEJAqcBpwEJAtgB2AEJAgoCBAINAgsCDQIOAgsCBQINAgQCBQIPAg0CBQIQAg8CDQIPAg4CEQLcAVsC2wHcARECEQISAtsB2wESAtMB0wESAhMC0wETAgYC2AEKAtkB2QEKAtoB2gEMAhQC2gEKAgwCCwIUAgwCCwIOAhQC2gEUAg4C2gEOAt0BDgJaAt0BDgIPAloC3QFbAtwB3QFaAlsCFQLeARYC3gHfARYCFgLfARcC3wHgARcCFwLgARgC4AGvARgCrwHhARgC4gHjARkC4gEZAuEB4wEaAhkC4wHkARoC5AHlARsC5wEcAuYB5wHoAR0C5wEdAhwC6AEeAh0C6AHpAR4CtgHqAR8CtgEfAukB6wEgAuoB6gEgAiEC6gEhAh8CIAIiAiECIALrASIC6wHsASIC3gEVAu0B5QEjAhsC5gEcAiQC5gEkAu8B7AHwASUC7AElAiIC8QHtASYC8gHzASMC8gEjAuUB7wEkAicC7wEnAigC9gEoAvUB9gHvASgC8AH4ASkC8AEpAiUCJQIpAioCKQL4ASoC8QErAvkB8QEmAisC+QErAvoB+gErAiwC+gEsAi0C8wH6AS0C8wEtAiMC9QEoAi4CKAInAi4C9QEvAvsB9QEuAi8C+wEwAvgB+wEvAjAC+AEqAjACMQIyAjMCMQI1AjQCMQIzAjUCNQIzAjYCNQI3AjQCNQI4AjcCNQI2AjkCNQI5AjoCNQI6AjsCPAI9Aj4CPAI+Aj8CPAI/AkECPAJBAv8BPAJCAkACPAL/AUICQgL/AUMCQgJDAkQCQgJEAkYCQgJGAkUCRQJGAkcCxAEzAkgCMgJIAjMCOgJJAjsCOgL8AUkCPgI9AkoC/wEDAkMCQwIDAksCAwICAksCQwJEAksCRAJMAksCRgJMAkQC0gHEAU0CxAFIAk0CBAJJAvwBPgJKAk4CPgJOAgUC/QE+AgUCAQIGAk8CAQJPAgICAgJPAksC0gFQAtQB0gFNAlAC1AFQAgcCBwJRAtYBBwJQAlECUQJSAggCUQIIAtYBCAJSAlMCCAJTAtcBUwJUAtcB1wFUAgkCVQJWAlQCVgJXAgwCCwIMAlcCCwJXAgQCBAJXAkkCEAJYAg8CEAIFAlgCBQJOAlgCWQJaAlgCEQJbAlwCXAJdAhECEQJdAhICEgJdAhMCXQJeAhMCBgITAk8CEwJeAk8CVAIKAgkCVgIMAgoCVgIKAlQCWgIPAlgCFQIWAl8CFgJgAl8CFgIXAmACYAIXAmECFwIYAmEC4QFiAhgC4QEZAmICGQJjAmICGQJkAmMCGQIaAmQCZAIaAmUCGgLkAWUC5AEbAmUCHAIdAmYCHQJoAmYCHQJnAmgCHQIeAmkCHQJpAmcCaQIeAmoCHgJrAmoCHgLpAWwCHgJsAmsC6QEfAmwCIgJtAiECbQIiAm4C7QEVAm8CFQJwAm8CFQJfAnACcQJ2AmQCZQJxAmQCZQIbAnECcQIbAnICIwJyAhsCHAJ5AiQCHAJmAnkCZgJoAnkCIgIlAnMCIgJzAm4CJgLtAXQC7QFvAnQCdQJ3AnYCcQJ1AnYCcQJyAnUCdQJyAngCIwJ4AnICJAJ5AicCeQJoAnoCKgJ8AiUCKgJ7AnwCJQJ8AnMCJgJ+AisCJgJ9An4CJgJ0An0CKwJ+An8CKwJ/AiwCLAJ/AoACgQJ2AoACLAKAAoECLAKBAi0CdwJ1AoECdwKBAnYCdQJ4AoECgQJ4Ai0CLQJ4AiMCeQKCAicCJwKDAi4CJwKCAoMCeQJ6AoICLgKDAi8CLwKDAoQCLwKEAjACMAKFAioCMAKEAoUCKgKFAnsCewKFAoYChQKEAocChQKHAoYCewKIAnwCewKGAogChgKIAokChgKHAokCfwJ+AooChAKLAocChAKDAosCMQKNAjICMQKMAo0CMQKOAowCjAKOAgUDjgKPAgUDjgIxAo8CjwIHAwUDjwKQAgcDMQKRAo8CjwKRApACkQKSApACMQI0ApECkQKTApICkQKUApMCkQKVApQCkQI0ApUCNAI3ApUClQKWApQClQKXApYClQI3ApcCNwI4ApcClwI4ApgCOAKZApgCOAI1ApkCNQI7ApkCPAKbAj0CPAKaApsCPAJAApoCmgKbApwCmgKcAp0CmgJAAp0CnQKeApwCnQINA54CQAKfAp0CnQKfAg0DQAJCAp8CnwKgAg0DnwIPA6ACnwKhAg8DnwJCAqECQgJFAqECoQIQAw8DoQKiAhADoQKjAqICoQJFAqMCRQJHAqMCSAIyAqQCMgKNAqQCpQKmApcCpQKnAqYCpQKoAqcCmAKlAqgCmAKoApkCmAKXAqUCqAKpAqcCOwKpAqgCOwJJAqkCOwKZAqgCSgI9AqoCPQKrAqoCPQKbAqsCTAKsAkYCRgKjAkcCRgKsAqMCTQKuAq0CTQJIAq4CSAKkAq4CrgKvAq0CpwK6AqYCpwKpArACSQKwAqkCSgKxAk4CSgKqArECqgKyArECqgKrArICSwJPArMCSwKzAkwCTQKtAlACUAKvAlECrQKvAlACUQKvArQCUQK0AlICtAKvArUCtAK1ArYCtAK2AlICUgK2AlMCtgK3AlMCUwK3AlQCVAK3AlUCtwK4AlUCuAK5AlUCuQK6ArsCuQK7AlUCVQK7AlYCpwK7AroCpwKwArsCuwKwAlYCVgKwAlcCVwKwAkkCTgKxAlgCsQJZAlgCsQK8AlkCsQKyArwCWQK9Ar4CWQK8Ar0CvgK/AlkCWQK/AloCvwLAAloCWgLAAlsCwAJcAlsCXALBAl0CXQLBAl4CXgLBAk8CTwLBAsICTwLCArMCwwLEAl8CYALDAl8CwwJhAsUCwwJgAmECYQIYAsUCGAJiAsYCGALGAsUCYgLHAsYCYgLIAscCYgLJAsgCYgJjAskCYwJkAskCZwJpAmgCaQLKAmgCaQJqAsoCagJrAsoCawLLAsoCawLMAssCawJsAswCbAIfAswCHwIhAs0CIQJtAs0CbQLOAs0CbQJuAs4CzgJuAs8CbwJwAtAC0AJwAtECcAJfAtECXwLSAtECXwLEAtICyALJAtMCyALTAtQC0wLJAtUCyQJkAtUCaALKAnoCcwLWAm4CbgLWAs8CdAJvAtcCbwLQAtcC0wLYAtQC0wLVAtgC1QJkAoACygLaAtkCygLZAnoC1gJzAtsCcwJ8AtsC3ALdAt4CfQJ0AtwCdALXAtwC1wLdAtwC3wLhAuAC3wLiAuEC2ALfAuAC2ALVAt8C3wLVAuMC3wLjAuIC1QKAAuMCdgKAAmQCegLZAoIC2QLaAuQCfAKIAuUCfALlAtsC5QLmAtsC5QKIAuYCiAKJAuYCfQLpAn4CfQLnAukCfQLcAucC3ALeAugC3ALoAucCfgLpAuoCfgLqAooCigLsAusCigLqAuwCigLrAu0CigLtAn8C4QLrAu0C4QLtAuIC4QLrAuwC4QLsAuAC4gLjAu0C7QLjAn8CfwLjAoACggLuAoMCgwLuAu8CgwLvAosC2QLvAu4C2QLkAu8C2QLuAoIC7wLwAosCiwLwAocChwLwAvEChwLxAvIChwLyAokCiQLyAuYC5wLoAukC6gLpAvMC6gLzAvQC6gL0AvUC6gL1AuwC8QLwAvYC8QL2AvIC+AL5AvcC+AL3AvoC+AL7AvkC/QIAA/8CAgMDAwQDAgMEAwUD9wIDAwID9wICAwYDAgMFAwYDBgMFAwcDBgMHA5AC9wIGA/oCBgOQAvoC+gKQApIC+gKSApMC+gKTAggDCAOTApQC+AL6AggD+AIJA/wC+AIIAwkDCAOUAgkDCgMLAwwDCgMMA54CCgOeAg0D/QL+AgsD/QILAwoDCgMNA6AC/QIKAw4DCgOgAg4DDgOgAg8DDgMPAxADAAP9Ag4DDgMQAxEDAAMOAxIDDgMRAxIDAAMSAwEDEwMUA40CjAITA40CjAIFAxMDBAMTAwUDlAIWAxUDlAIWA5YClAIVAwkDlgIWAxcDlgIXA5cCnAIYA5sCnAKeAhgDngIYAwwDEAOiAhkDogIaAxkDEAMaAxEDEAMZAxoDEQMbAxwDEQMaAxsDGgOjAhsDGgOiAqMCEQMcAxIDpAKNAh0DjQIUAx0DFgMeAx8DFgMfAxUDFgMXAx4DFwOXAroClwKmAroCqwKbArICmwIYA7ICrAIgAyEDrAJMAiADrAIbA6MCrAIhAxsDpAIiA64CpAIdAyIDrgIiA68CIgMjA68CIgMdAyMDHgMkAyUDHgMlAx8DHgMXAyQDJAMXAyYDFwO6AiYDGAMnA7ICswIoA0wCTAIoAyADrwIpA7UCrwIjAykDtQIpAyoDtQIqA7YCtgIrA7cCtwIrA7gCKwMsA7gCLAMtA7gCJAMtAyUDJAMmAy0DLQMmA7gCuAImA7kCuQImA7oCvAKyAr0CvQKyAi4DvQIuA74CJwMuA7ICJwMvAy4DLgMvA74CvgIvA78CLwMwA78CvwIwA8ACwAIxA1wCXAIxA8ECMQPCAsECswLCAigDMgMzA8QCwwIyA8QCwwI0AzIDNAPDAsUCxQLGAjUDNQPGAjYDxgI3AzYDxgI4AzcDxgLHAjgDxwI5AzgDxwLIAjkDywI6A8oCywLMAjoDzAI7AzoDzAI8AzsDzAIfAjwDHwLNAj0DzgI+A80CzQI+Az0DPgPPAj8DPgPOAs8C0ALRAkADQAPSAjMDQAPRAtICxAIzA9ICOANBA0IDOANCAzcDOAM5A0ED1AI5A8gCzwLWAkMDzwJDAz8D1wLQAkQD0AJAA0QDQgNBA0UDQQM5A0UD2AI5A9QCygJPA9oCygI6A08D2wJGA9YC1gJGA0MD3QJHA94C1wJEA90C4AI5A9gC2wLmAkgDRgPbAkgD3gJHA0kD3gJJA0oD6ALeAkoDSwNNA0wDRQPgAksDSwPgAk4DSwNOA00D7AJOA+ACOQPgAkUD5AJPA+8C5ALaAk8D5gLyAkgD6AJQA+kC6AJKA1AD6QJQA/MC8wJQA1ED8wJTA1ID8wJRA1MD8wJSA1QD8wJUA/QCTANUA1IDTANNA1QDTANSA1MDTANTA0sDTQNOA1QDVANOA/QC9AL1Ak4D9QLsAk4D7wJVA/AC7wJPA1UDVQNWA/AC8AJWA/YC9gJWA1cD9gJXA1gD9gJYA/IC8gJYA2ED8gJhA0gDSgNJA1kDSgNZA1ADUANZA1EDUQNZA1oDUQNaA1sDUQNbA1MDVgNVA1wDVgNcA10DVgNdA14DVgNeA1cDVwNeA18DWANfA2ADWANXA18DWANgA2EDWQNJA2IDWQNiA2MDWQNjA2QDWQNkA1oDWgNkA1sDZQNcA2YDXQNcA2UDXQNlA2cDXgNdA2cDXgNnA18DYANxA2EDYwNiA2gDYwNoA2kDYwNpA2oDYwNqA2QDZANqA2sDZANrA2wDZANsA1sDZQNmA20DZQNtA24DZQNuA/8CZQP/Am8DZwNlA28DZwNvA3ADXwNxA2ADXwNwA3EDXwNnA3ADaANiA3ID9wJoA3ID9wJpA2gD9wL5AmkD+QJqA2kD+QL7AmoD+wJrA2oDawN0A3MDawP7AnQD+wJ0A3UD+wJ1A/gCawNzA2wD+AJ1A/wC/gL9AnYDbgNtA3cD/QJ3A3YD/QJuA3cD/QL/Am4DAANvA/8CbwMAA3gDAAMBA3gDeAMBA3kDcAN5A3EDcAN4A3kDcANvA3gDcgN6AwQDAwNyAwQDAwP3AnIDdAN8A3sDdAN8A3UDdAN7A3MDdQP8AgkDdQMJA3wDCwN9AwwDCwP+An0D/gJ9A3YDdgN3A30DAQN+A3kDAQMSA34DEwN6A38DEwN/AxQDBAN6AxMDfAOBA4ADfAOAA3sDfAMJA4EDDAN9AxgDHAMbA4IDHAOCAxIDEgOCA34DHQMUA4MDFAN/A4MDgAOBA4UDgQMJA4UDHwMJAxUDGAOGAycDGAN9A4YDIQO2AxsDggMbA7YDgwOHAx0DHQOHAyMDgwOEA4cDhwOEA4gDhwOIAyMDJQMJAx8DIAMoA4kDIAOJAyEDIwOKAykDIwOIA4oDigOLAykDKQOLAyoDKgOLA7YCiwMrA7YCjAONAysDKwONAywDjQOOAywDhQMlA44DjgMlAywDLAMlAy0DCQMlA4UDJwOPAy8DJwOGA48DhgOQA48DjwOQAy8DLwOQAzADMAOQA8ACwAKRAzEDMQOSA8ICwgKSAygDkgOTAygDKAOTA4kDlAMzA5UDMgOVAzMDMgM0A5UDlQM0A5YDNAPFApYDxQI1A5cDNQOYA5cDNQOZA5gDNQM2A5oDNQOaA5kDmgM3A58DmgM2AzcDOwObAzoDOwM8A5wDOwOcA5sDnAM8A50DPAMfAp0DHwI9A50DPgM/Az0DlAOeAzMDngNAAzMDQgOfAzcDoANEA6EDRANAA6EDQAOeA6EDQwNGA6IDogNGA6MD3QKkA8wD3QLMA0cDRAOgA90CoAOkA90CRQOfA0IDOgObA1UDOgNVA08DRgNIA6UDRgOlA6MDpQNIA6YDnwNTA6oDSwNTA58DSwOfA0UDSAOoA6YDUwOnA6oDWwOnA1MDSQNHA6kDSQOpA2IDpwOrA6oDWwOrA6cDVQOsA2YDXANVA2YDVQObA6wDSAOtA6gDYQOtA0gDYQNxA60DYgOpA64DqwOvA6oDbAOvA6sDbAOrA1sDYgOuA3IDcwOvA2wDbQNmA3cDcQN5A60DcgOuA9YDcgPWA3oDewOvA3MDZgOsA7ADdwOwA30DdwNmA7ADeQN+A60DegOxA38DegPWA7EDgAOvA3sDggOyA34DfwOxA4MDgwOxA7MDgwOzA4QDrwO0A7sDgAO0A68DIQO1A7YDggO2A7IDhAO3A7gDhAOzA7cDhAO4A4gDhQO0A4ADfQOwA4YDIQOJA7UDiAO5A4oDiAO4A7kDuQO6A4oDigO6A4sDiwO6AysDugOMAysDjAO7A7QDjAO0A40DjQO0A44DjgO0A4UDhgO8A5ADhgOwA7wDsAOsA7wDvAO9A5ADkAO9A8ACvQORA8ACMQORA5IDkQOTA5IDlAO+A78DvgOUA8ADlAOVA8ADlQOWA8ADxQKXA5YDmAPBA5cDmAPCA8EDmAOZA8IDmQOaA8IDmgOfA8IDmwOcA8MDnAOdA8MDPQPFA8QDPQM/A8UDngOUA8YDlAO/A8YDxwPQA8gDxwPCA9ADwQPCA8cDwQPHA8gDwgOfA9ADQwPyAz8DPwPyA8UDoAPJA8oDoAOhA8kDoQOeA8kDngPGA8kDQwOiA/ID8gOiA8sDogOjA8sDoAPKA6QDowOlA8sDpQOmA84DpQPOA80DzAPPA0cDzgOmA9QDpgOoA9QDRwPPA6kD0QPQA7sDyAPQA9ED0AOfA7sDmwPDA9IDqAOtA9QDqQPPA9MDqgO7A58DrAObA9IDqgOvA7sDrQPVA9QDqQPTA9YDqQPWA64DsQPWA9cDfgOyA9gDfgPYA60DrQPYA9kDrQPZA9UDsQPXA9oDsQPaA7MDtgMCBNsDtQMCBLYDtgPcA7IDtgPbA9wDsgMDBNgDsgPcAwMEtwOzA90DswPaA90DiQPeA7UDtQPeAwIEtwPfA7gDtwPdA98DuAPfA+ADuAPgA7kDugPhA4wD4QPiA4wDjAPiA7sD0QO7A+IDrAPjA7wDrAPSA+MD0gPkA+MD4wO8A+QDvAPkA70DvQPkA+UD0gPlA+QD5QMJBL0DCQSRA70DkQPmA5MDkwPmA4kDiQPmA94D5wO+A8ADlgOXA+gDlwPpA+gDlwPqA+kDlwPrA+oDlwPBA+sDnQPsA+0DnQPtA8MDnQM9A+4DnQPuA+wDPQPEA+4DxAPFA+8D7wPFAw8ExgO/A/ADyAPxA+sDyAPrA8ED6wPxA+oDxQPyAw8EyQMQBBEEyQMRBMoDxgPwA8kD8AMQBMkD8gPLA/MD9AMTBMwDpAP0A8wDpAPKA/QD9APKAxEEywOlA/UDpQPNA/UDzAMTBM8DzgP2A80DzgP3A/YDzgPUA/cD9wPUA/sDwwPtA/gD0QPxA8gDzwMTBPkDzwP5A9MD0QP6A/ED1APVA/sD1QP8A/sDwwP4A9ID0wP5A9YD1wP9A/4D1wPWA/0D1gP5A/0D2QPYA/8D2QP/A9UD1QP/AwAE1QMABPwD1wP+AwEE1wMBBNoD2AMDBP8D2gMBBN0DAgTeAyEE3QMEBN8D3wMFBOAD4AMFBAYE4AMGBLkDuQMGBLoDBgQHBLoDugMHBOEDBwT6A+ED4QP6A+ID4gP6A9ED0gMIBOUD0gP4AwgECAQJBOUD5gMhBN4DvgMLBL8DvgMKBAsEvgPnAwoECgTnAwwE5wPAAwwEwAOWAwwElgPoAy0E6APpAy0ExAPvAw0E7wMOBA0EDgTvAw8E8AMLBBAE8AO/AwsEDwTyA0sE8wPLAxIE8gPzA0sEywP1AxIEFATNA/YD9gP3AxUE9wP7AxYE9wMWBBUEFgT7AxgE6gP6AyAE8QP6A+oD7QPsAxcE7QMXBPgD+wMZBBgE+wP8AxkE/AMABBoE/AMaBBsE/AMbBBkE/gNABAEE2wNBBBwE2wMCBEEE2wMcBNwD/wMdBAAEAAQeBBoEAAQdBB4EGgQeBBsE3QMfBAQE3QMBBB8EAQRABB8EAgQhBEEEBAQiBN8DIgQjBN8D3wMjBAUEBQQjBAYEBgQkBAcEJAQgBPoDJAT6AwcE+AMlBAgE+AMXBCUEJQQmBAgECAQmBAkECQQmBCcEJwSRAwkEkQMoBOYD5gMoBCEEKAQpBCEECgQrBAsECgQqBCsECgQMBCoEDASWAywElgMtBCwELQTpAy4E6QM5BC4E6QPqAzkE7AMvBDAE7APuAy8E7gPEAzEExAMNBDEEDgQPBEkECwQyBBAECwQrBDIEDwRLBEkEEAQyBDQEEAQ0BBEE8wMSBDMESwTzAzME9ANOBBME9AMRBDQEEgT1AzUE9QNQBDUE9QPNA1AEzQMUBFAEFQQWBDYE7AMwBBcEGAQ3BBYEFgQ3BDYENwQYBDgE+QNOBDoEEwROBPkD6gNDBDkE6gMgBEMEGAQZBDsEGAQ7BDgEFwQwBDwE/QM9BP4D/QP5Az0E+QM6BD0EGwQ+BBkEGQQ+BD8EGQQ/BDsE/gM9BEAEHARcBNwD3ANcBAMEGwQeBEIEGwRCBD4EPgRCBD8EQQQhBGcEBgREBCQERARDBCAERAQgBCQEFwQ8BCUEJwRFBJEDRQQoBJEDKARmBCkEKQRmBGcEIQQpBGcEKgQMBGkEDAQsBGkELgQ5BEYELwRHBDAEMQQNBEgEDQQOBEgESAQOBEkEMgQrBEoETARPBDQEMgRMBDQEMgRKBEwE9ANNBE4E9AM0BE8E9ANPBE0ENgQ3BFEENwQ4BFIENwRSBFEEOQRDBEYEUgQ4BFMEMARHBIcEQwRUBEYEMASHBDwEOAQ7BFMEUwQ7BFUEPQRWBFcEPQQ6BFYEOwQ/BFgEOwRYBFkEVQQ7BFkEPQRXBFoEPQRaBEAEHARbBIkEHARBBFsEHASJBFwEQgRdBD8EPwReBFgEPwRdBF4EWQRYBF4EHwRfBAQEQARaBB8EWgRfBB8EPASHBJAEQQRnBFsEBARgBCIEBARfBGAEYARhBCIEIgRhBCMEIwRhBGIEIwRiBAYEYgRjBAYEYwRkBAYEBgRkBEQEZARDBEQEPARlBCUEPASQBGUEZQQnBCUEJQQnBCYERQRmBCgEKgRoBCsEaAQqBGkELAQtBGoELQQuBGoELgRrBGoELgRGBGsEbAQvBG0EbARHBC8ELwTuA20EMQRuBO4DMQRvBG4EMQRIBG8ESARJBG8EKwRoBEoEbwRJBHAEcARJBEsETARzBE8EcAQzBHEEMwQSBHEESwQzBHAETQRyBE4ETQRPBHMEEgQ1BHEEUQRSBHUEbASHBEcEUwR2BFIEUgR2BHcEUgR3BHgEUgR4BHUEdwR5BHgETgRyBHoETgR6BDoEdwR2BHsEdwR7BHkEVAR8BEYERgR8BGsEdASHBGwEdgR/BH0EewR2BH0EUwRVBH8EUwR/BHYEfAR+BGsEVgSABFcEOgR6BFYEfASBBH4EVQRZBIIEVQSCBIMEVQSDBH8EfwSDBIQEgwSCBIQEfwSEBIUEfQR/BIUEVwSABFoEfASGBIEEiASJBFsEiQSKBFwEXASKBAMEXgSLBFkEWQSMBIIEWQSLBIwEggSNBIQEggSMBI0EhQSEBI0EXwRaBI4EfASPBIYEdASQBIcEiARbBJEEkQRbBGcEXwSSBGAEXwSOBJIEYASSBJMEYASTBGEEYQSTBGIEYwSUBGQEZASUBEMEQwSUBFQEVASUBHwEdASVBJAEkASVBJYEkASWBGUElwRFBCcERQSYBGYEZgSYBGcEkQRnBJgEaARpBJkELARqBJoEawSbBGoEagSbBJwEagScBJoEmwSdBJwEmwRrBJ0EngSfBOUEbASgBJ4EngSgBJ8EoARsBG0EbQTuA6AEbgRvBKEESgRoBKIEaASZBKIEcASjBG8EbwSjBKEEpASoBHMETASkBHMETARKBKQESgSiBKQEcASlBKMEcARxBKUETQSmBKcETQSnBHIETQRzBKgETQSoBKYEcQQ1BKUENQRQBBQEngTlBKkEeAR5BKoEegSnBKsEcgSnBHoEewSsBHkEeQSsBK0EeQStBK4EeQSuBKoErQSvBK4EawSwBJ0EbASeBHQEngSpBHQErQSsBLEErQSxBK8EewR9BLIEewSyBKwEawR+BLAEsgSzBKwEsQSsBLMEsQSzBLQEVgS1BIAEVgR6BLUEegSrBLUEtgSBBLAEfgSBBLYEfgS2BLAEfQSFBLcEfQS3BLgEfQS4BLIEuAS3BLIEsgS3BLMEgAS1BLkEgAS5BFoEugSGBLAEgQSGBLoEgQS6BLAEuwS8BIkEuwSJBIgEiQS8BIoEjAS9BI0EjQS9BIUEhQS+BLcEhQS9BL4EtwS+BL8EswS/BMAEswS3BL8EWgS5BI4EwQSPBLAEhgSPBMEEhgTBBLAEdASpBP8EkQTCBIgEiATCBLsEkwSSBGIEjgRiBJIEAgVjBGIEYwTDBJQElATDBHwEfATDBMQEjwR8BMQEjwTEBLAEdATFBJUEdATGBMUEdAT/BMYExQTHBMgExQTGBMcExQTIBJUElQSWBMgElgTIBMcElgTHBGUEZQTHBCcExwSXBCcElwTJBEUEyQTKBEUERQTKBJgEmATKBJEEkQTKBMIEywTMBJkEaQTLBJkEaQQsBMsEywQsBM0ELASaBM0EmgScBM4EnATPBM4EnATQBM8EnASdBNEEnATRBNAE0ATkBM8E0ATRBOQE0gTTBNQE0gTVBNME0gSfBNUE0gTlBJ8EnwSgBNUEoATuA9YE7gPXBNYE7gNuBNcE1wShBNgE1wRuBKEEmQTMBKIEowTZBKEEoQTZBNgEpASiBNoEogTMBNoEowSlBNsEowTbBNkEpgTcBKcEpgSoBN0EpATdBKgE0gTUBN4EpQQ1BN8EpQTfBNsENQTgBN8ENQQUBOAE4AQUBPYD0gThBOUE0gTeBOEEpwTcBKsEqwTcBOIEnQTjBNEE0QTjBOQErgSvBOYEsATjBJ0E4wT9BOQE4QTzBOUE5QTzBKkErwSxBOcErwTnBOgErwToBOYE5wSxBOkE5wTqBOgE5wTrBOoE5wTpBOsE6wTpBOwEsQS0BO0EsQTtBOkE6QTuBOwEtQSrBO8EqwTiBO8EswTwBLQEtATwBO0E6QTtBO4EtQTxBLkEtQTvBPEE8QTyBLkE9AT2BPUEuwT2BPQEuwT0BLwE9AT3BLwEvAT4BIoEvAT3BPgEigT4BAMEvwT5BMAEvwS+BPkEswTABPoEswT6BPAEwAT5BPoE8AT6BH8F8AR/Be0E7QR/BfsE7gTtBPsEuQTyBPwEuQT8BI4E4QTeBP4E4QT/BPME8wT/BKkE9gQABfUE9gTCBAAFwgT2BLsEjgQBBWIEjgT8BAEFAQUCBWIEAgWGBWMEhgUDBWMEYwQDBcMEAwUEBcMEwwQEBcQExAQEBbAEsAQEBQUFsAQFBeME4wQFBf0E4QQGBf8E4QT+BAYF/wQGBQcF/wQHBcYEBwUIBcYExgQIBccECAWXBMcElwQJBckECQUABcoECQXKBMkEwgTKBAAFywQKBcwEywTNBAoFCgXNBAsFzQSaBEsFmgTOBAwFmgQMBUsFzwQNBc4EzgQNBQwFDQUOBQwFDQUPBQ4FDQXPBA8FzwTkBBAFzwQQBQ8FDwURBQ4FDwUQBREFEgUTBVcFEgUUBRUFEgUVBRMFFAXTBBUFFAUSBRYFFAUWBdME0wQWBdQE0wTVBBUF1QQXBRUF1QSgBBcFoATWBBgFoAQYBRcF1gQZBRgF1gQaBRkF1gTXBBoF1wTYBBoFzAQKBRsFFgUSBdQEGgXYBBwFHAXYBNkEpATaBB0FzAQbBdoEHAUfBSAFHAUgBR4F2wQgBR8F2wQfBdkE2QQfBRwFpgQhBdwEpgTdBCEFIQXdBGUFpAQdBd0E3QQdBWUF2wTfBCAFEgUzBdQE3gTUBDMF5AQiBRAFEAUiBREF5AT9BCIFIgUjBREFEgVXBSQF6gTrBCUF6wTsBCUFJQXsBCYF7AQnBSYFJgUnBSgFKAUnBSkFKAUpBSoFEgUrBTMFEgUkBSsF7ATuBCcF7gQsBScFJwUsBS8FJwUvBSkFKQUtBSoFKQUvBS0F7wTiBC4F7gQvBSwFLwUwBS0F7wQxBfEELgUxBe8E8QQxBTIF8QQyBfIENAV8BfQENAX0BPUE9AQ1BfcE9AR8BTUF9wQ1BfgE+QQ2BfoE+QRHBjYF+gQ2BX8FfwU3BfsE+wQ3Be4E7gQ4BS8F7gQ3BTgFLwU4BTkFLwU5BTAF8gQ6BfwE8gQyBToFKwUkBTsFMwUrBf4E3gQzBf4ENAX1BDwFPAX1BAAF/AQ9BQEF/AQ6BT0FPQU6BT4FPQU+BQEFAQU+BQIFPgWGBQIFhgU/BQMFAwU/BQQFBAU/BUAFBAVABQUFQAVBBUIFQAU/BUEFQAVCBQUFBQVCBf0E/QRCBUEF/QRBBSIFIgVBBUMFIgVDBSMFKwU7BUQFKwVEBUUF/gRFBQYF/gQrBUUFRQVGBQYFBgVGBQcFBwVGBQgFRgWQBQgFkAVHBQgFCAVHBZcElwRIBUkFlwRJBQkFPAVJBUgFPAUABUkFSQUABQkFCgULBUoFCwXNBEsFCwVLBUwFDgVNBQwFDAVNBU4FDgURBU8FDgVPBU0FTQVQBU4FTQVRBVAFTQVPBVEFUQVSBVAFXQVUBVMFVAVWBVUFVgVXBVgFVgVYBVUFEwVYBVcFEwUVBVgFWAUVBVUFFwUYBVoFGAVbBVoFGAUZBVsFWwUZBVwFGQUaBVwFCgVKBRsFVgVeBVcFVgVUBV4FXwWfBVwFHAVfBRoFGgVfBVwF2gRgBR0F2gQbBWAFGwVhBWAFHAUeBWIFHAViBV8FXwViBZ8FHgVjBWIFHgUgBWMFIQVkBdwEIQVlBWQFZQUdBWYFYAVmBR0FUQVnBVIFIAVoBWMFYwVoBWIFIAXfBGgF3ARkBWkFTwVqBVEFUQVqBWcF4gTcBGkFEQWEBU8FawVsBV0FXQVsBW0FVAVdBW0FVAVtBV4FXgV6BVcFIwWEBREFXgVtBXoFVwV6BSQF5gToBG8F5gRvBW4F6ATqBHAF6ARwBW8FcAXqBHEF6gQlBXEFJQUmBXEFcQUmBXIFJgUoBXIFKAUqBXIFcgUqBXMFTwWEBWoFcwUqBXQFKgUtBXUFKgV1BXQF4gR2BS4F4gRpBXYFdgVpBXcFdgV3BS4FLQUwBXUFLgV3BTEFMQV4BTIFMQV5BXgFMQV3BXkFNAV7BXwFewV9BXwFfAV+BTUFfAV9BX4FNQV+BfgEAwSYCP8DfwWABTcFNwW6BYEFNwWBBTgFOAWBBTkFMAU5BYIFOQWBBYIFdQUwBYIFMgV4BYMFMgWDBToFbQU7BXoFegU7BSQFPAXDBbYFNAU8BXsFewU8BbYFOgWFBT4FOgWDBYUFhQWGBT4FPwWHBUEFhwWIBYkFhwWJBUEFQQWJBUMFQwWJBSMFIwWJBYgFIwWIBYQFhAWIBYoFhAWKBWoFagWKBYsFagWLBWcFbQVsBYwFbQWMBY0FbQWNBTsFOwWNBY4FOwWOBUQFjgWPBUQFRAWPBUUFjwVGBUUFRwWRBZcEkQXDBUgFkQVIBZcEPAVIBcMFCwVMBUoFTAWSBUoFTAVLBZMFTAWTBZIFSwWUBZMFSwWVBZQFSwUMBZUFUAWWBU4FUAVSBZYFlgVSBZcFlgWXBZgFlgWYBZkFXQWZBZgFXQVTBZkFUwVUBVUFUwVVBZkFFQUXBVkFFwWaBVkFFwVaBZoFWgWbBZoFWgWcBZsFWgVbBZwFWwVcBZwFSgWdBRsFngWcBZ8FnAWeBZsFnAVcBZ8FYAVhBaAFGwWdBWEFngWfBaEFnwWiBaMFnwWjBaEFYgWiBZ8FZQWkBWQFZQVmBaUFZQWlBaQFYAWgBWYFZgWgBaUFYgWmBaIFogWmBaMFYgVoBaYFUgXABZcFlwXABacFlwWnBZgFawVdBZgFrgTmBKgFUgVnBcAFawWYBacF5gRuBagFbwVwBakFqQVwBaoFcAVxBaoFqgVxBasFqwVxBawFcQVyBawFrAVyBa0FrQVyBa4FcgVzBa4FrgVzBa8FaQVkBbAFcwV0Ba8FdAWxBa8FaQWyBXcFaQWwBbIFdAV1BbEFdwWzBXkFdwWyBbMFeQWzBbQFeQW0BXgFtQUCBrcFtQW3BbYFewW2BbcFewW3BX0FtwW4BX0FtwUCBrgFfQW4BX4FfgXhB/gEvgRGBvkE+QRGBkcGfwU2BYAFgAW5BboFgAW6BTcFugW5BbsFugW8BYEFugW7BbwFgQW9BYIFggW9BXUFdQW9Bb4FdQW+BbEFeAW/BYMFeAW0Bb8FpwXABcEFbAWnBcEFbAVrBacFwgW2BcMFtQW2BcIFvwXEBYMFgwXEBYUFhQXEBYYFxAXFBYYFxQUQBoYFhgUQBj8FEAaOBj8FjgbGBT8FPwXGBYcFhwXGBYgFxgXHBYgFiAXHBYoFigXHBcgFyAXJBcoFyAXHBckFyAXKBYoFigXKBYsFiwXKBWcFZwXKBckFZwXJBcAFwAXJBcEFwQXJBcsFbAXBBcsFbAXMBYwFbAXLBcwFzAXOBc0FzAXLBc4FzAXNBYwFjAXNBY0FjQXNBc4FjQXOBY4FjgXOBY8FzgXPBY8FjwXPBUYFRgXPBZAFkAXQBUcF0AXRBdIF0AXSBUcFRwXSBZEFkQXSBcMFwgXDBdIFwgXSBdEFkgXTBUoFkgWTBdMFkwXUBdMFkwWUBdQFDAVOBdUFTgWWBdUFlgWZBdYFlgXWBdUFmQVVBdYFVQUVBdcFFQVZBdcFWQXYBdcFWQXZBdgFWQXaBdkFWQWaBdoFmgWbBdoFSgXbBZ0FSgXTBdsF2gXcBd0F2gXeBdwFngXeBZsFmwXeBdoFYQXfBaAFYQWdBd8FnQXgBd8FnQXbBeAF3QXcBeEF3AXiBeMF3AXjBeEFngWhBeIFngXiBd4F3gXiBdwFpAWlBeQFpQWgBeUFpQXlBeQFoAXfBeUF4gWhBeMFowXjBaEFowWmBeMFbgVvBeYFbgXmBagFbwXnBeYFbwXoBecFbwWpBegFqQXpBegFqQXqBekFqQWqBeoFqgXxBeoFqgWrBfEFqwXrBfEFqwWsBesFrAWtBesFrQWuBewFrgWvBewF7AWvBe0F7gXvBecF6AXuBecF6AXpBe4F7gXpBfAF7gXwBe8F6QXqBfAF6wXyBfEF7wXwBfQF8AW5BfQF8AXqBbkF6gW7BbkF6gXxBfgF8QX1BfgF8gX1BfEF8gX2BfUFsgWwBfcF7wX0BfMF6gX4BbsFsQX5Ba8FrwX5Be0FsgX6BbMFsgX3BfoFswX7BbQFswX8BfsFswX6BfwF+wX8Bf0F+wX9BbQF/gX/BQAG/gUABgEGtQUBBgAGtQUABgIGAAYDBgIGAAb/BQMGAgYEBrgFAgYDBgQGfgW4BeEHiwQICIwERwYFBjYFNgUFBgYGNgUHBoAF8wUHBjYF8wU2BQYGgAUHBrkF9AW5BQcG9AUHBvMFuwUIBrwFuwX4BQgGvAUIBoEF9QUIBvgF9QUJBggGCAYJBoEFgQUJBr0FvQUJBgoGvQUKBr4FvgUKBrEFsQUKBgsGsQULBvkFtAUMBr8FtAX9BQwG/gUBBg0GDQYBBsIFwgUBBrUFvwUOBsQFvwUMBg4GDAYPBg4GDgYPBsQFxAUPBsUFDwYQBsUFzwURBpAFEQYSBhMGEQYTBpAFkAUTBtAFDQYTBhIGDQbRBRMGEwbRBdAFwgXRBQ0G1AUUBtMF1AWUBRQGlAUVBhQGlAWVBRUGlQUMBRYGDAUXBhYGDAXVBRcGVQUYBtYFVQUZBhgGVQXXBRoGVQUaBhkG1wUbBhoG1wUcBhsG1wXYBRwGHAbYBR0G2AUeBh0G2AXZBR4G2QXaBR4G0wUfBtsF0wUUBh8GHQYhBiAGHQYeBiEGHgYiBiEG3QUiBtoF2gUiBh4G4AUjBt8F4AXbBSMG2wUkBiMG2wUfBiQGIQYlBiAGIQYmBicGIQYnBiUG3QXhBSYG3QUmBiIGIgYmBiEG4QUoBiYG4QXjBSgGpAUpBmQFpAXkBSkGKQbkBSoG5AXlBSsG5AUrBioG3wUjBuUF4wUsBigGKAYnBiYGKAYsBicG4wWmBSwGpgVoBR8HpgUfBywGZAUpBi0GrgSoBS4GZAUtBrAFqAUvBi4GqAXmBS8G5gUwBi8G5gXnBTAGrQUxBusFrQUyBjEGrQXsBTIGMgbsBTMG7AXtBTMGMwbtBTQGLwYwBjUG5wXvBTAG6wU2BvIF6wUxBjYG7QU3BjQG7QX5BTcG7wXzBTAG9gU2BjgG9gXyBTYG+QU9BjcG9wWwBTkGsAUtBjkGOQY6BvcFNQYGBjsG8wUGBjAGMAYGBjUG9gU8BvUF9gU4BjwG9wU6BvoF+gU+BvwF+gU6Bj4G/QX8BT8G/AVABj8G/AU+BkAGPwZABkEGPwZBBv0FQgZDBkQG/gVEBv8FRAZFBv8FRAZDBkUG/wVFBgMGuAUEBuEHjAR8B70EOwYFBkcGOwYGBgUG9QVIBgkG9QU8BkgGCQZIBgoGSAZJBgoGPAZJBkgGCgZJBgsGCwZKBvkF+QVKBoYG+QWGBj0G/QVLBgwG/QVBBksGQgZNBkwGDQZMBk0GDQZNBv4F/gVNBkQGRAZNBkIGDAZOBg8GDAZLBk4GSwZPBk4GTgZPBg8GDwZPBhAGTwZQBhAGEAZQBo4GxgWOBscFjgbGBscFxwXGBskFxgZRBskFyQVRBssFUQZSBssFywVSBs4FUgZTBs4FzgVTBs8FUwZUBs8FVAZVBs8FzwVVBhEGTAYSBlUGVQYSBhEGDQYSBkwGFQZWBhQGFQaVBVYGlQVXBlYGlQUWBlcGVwYWBlgGFgYXBlgG1QXWBVkGGQYaBloGGgZbBloGGgYbBlsGWwZdBlwGWwYbBl0GGwZeBl0GGwYcBl4GHAYdBl4GFAZfBh8GFAZWBl8GYAZhBlwGXQZiBmAGXQZeBmIGXQZgBlwGIAZiBl4GIAZeBh0GJAZjBiMGJAYfBmMGHwZkBmMGHwZfBmQGYAZiBmUGYAZlBmEGYgZmBmUGIAZnBmYGIAYlBmcGIAZmBmIGJQZoBmcGJQYnBmgGKgZpBikGKgYrBmkG5QUjBmoG5QVqBisGIwZjBmoGZgZnBmUGJwZrBmgGaAZrBmcGJwYsBmsGrgQuBm0GLgZuBm0GLgYvBm4GbwZwBjEGMgZvBjEGbwYyBnEGMgYzBnEGcQYzBnIGcgYzBnMGMwY0BnMGbgZ0BncGLwZ0Bm4GLwY1BnQGMQZwBnUGMQZ1BjgGMQY4BjYGNAY3BnYGNAZ2BnMGNQY7BnQGNwZ5BnYGNwY9BnkGLQZ4BjkGOQZ4BjoGOAZ1BjwGOgZ4Bj4GPgZ6BkAGQQZABnsGQAZ8BnsGQAZ6BnwGewZ8Bn0GewZ9BkEGfgZ/BoAGfgaABoEGfgaBBoIGfgaCBoMGQgaDBoIGQgaCBkMGggaEBkMGggaBBoQGQwaEBkUGRQaEBgMGAwaEBgQGvgSWB0YGRgaWB3cGRwZGBjsGOwZGBnQGdAZGBncGPAaFBkkGPAZ1BoUGSQZKBgsGSQaFBkoGPQaGBnkGQQaHBksGQQZ9BocGiAaRBn8GfgaIBn8GfgaDBogGiAaDBokGTAaJBoMGTAaDBkIGSwaKBk8GSwaHBooGhwaLBooGigaLBk8GTwaLBlAGhwaMBosGiwaMBo0GiwaNBlAGjQaOBlAGUgaPBlMGjwaQBlMGkAaRBpIGkAaSBlMGUwaSBlQGVAaSBokGiAaJBpIGiAaSBpEGVAaJBlUGVQaJBkwGVwaTBlYGVwaUBpMGVwZYBpQGWAaVBpQGWAYXBpUGlQYXBpYGFwbVBZYG1gWXBlkG1gUYBpcGGAaYBpcGGAYZBpgGmAaaBpkGmAYZBpoGGQZaBpoGWgZcBpoGWgZbBlwGXwaTBpsGXwZWBpMGkwacBpsGlAacBpMGnQaeBpkGmgadBpkGmgafBp0GnwZcBmEGXAafBpoGZAZfBqAGXwabBqAGmwahBqAGnAahBpsGnQaiBp4GnQajBqIGnwZhBqMGnwajBp0GYQakBqMGYQZlBqQGaQbmBikGaQYrBqUGKwamBqUGKwZqBqYGZAanBmMGYwanBmoGoAanBmQGpAZlBqgGpAaoBqMGZQZnBqkGZQapBqgGZwZrBqkGLAYfB2sGNgRRBDkIdQR4BP0HKQbmBqoGKQaqBi0GrgRtBqsGbQaxBqsGbQZuBrEGbwatBnAGbwasBq0GbwZxBqwGcgZzBq4GcAatBnUGdgawBnMGcwawBq4GrQavBnUGeQawBnYGeAYtBrIGLQaqBrIGdwbABrEGbgZ3BrEGdQavBvMGeQa0BrMGeQazBrAGeAbyBj4GeAayBvIGPgbyBnoGega1BnwGfAa2Bn0GfAa3BrYGfAa1BrcGfQa2BrgGtga3BrkGtga5BroGtga6BrgGuwYHB7wGvAYHB70GvAa9BoAGvAaABn8GgAa+BoEGgAa9Br4GgQa+BoQGBAaEBuEHQgS/Bl0EvQQ6B74ElgfABncGdQbBBoUGdQbzBsEGwQbCBoUGhQbCBkoGSga0BoYGSgbCBrQGeQaGBrQGfQaMBocGuAbDBn0GfQbDBowGugbDBrgGxAbJBgUHuwbEBgUHxAZ/BpEGvAZ/BsQGvAbEBrsGjQaMBsUGwwbFBowGjQbFBo4GwwYNB8UGxQYNB44GUQbHBlIGxwbIBlIGyAbJBsoGyAbKBlIGUgbKBo8GxAbKBskGxAbLBsoGygbLBo8GjwbLBpAGkAbLBpEGxAaRBssGlQbMBpQGlQbNBswGlQaWBs0GlgbVBc0G1QXOBs0G1QXPBs4GzwbVBdAG1QVZBtAG0AZZBtEGWQbSBtEGWQaXBtIGlwbTBtIGlwaZBtMGlwaYBpkGlAbUBpwGlAbMBtQGzAbVBtQGzAbNBtUGzQbWBtUGzgbWBs0GzgbXBtYGzgbPBtcG2AbZBtAG0QbYBtAG0QbaBtgG0gbaBtEG0gbbBtoG0wbbBtIG2waZBp4G0waZBtsGoQbcBqAGoQbdBtwGoQacBt0GnAbUBt0G1AbeBt0G1AbVBt4G1QbfBt4G1QbWBt8G2gbgBtgG2gbhBuAG2wbhBtoG2wbiBuEG2waeBuIGngbjBuIG4gbjBuQGngbkBuMGngaiBuQGogblBuQGogajBuUGaQalBuYGpQbnBuYGpQamBucGaganBugGpwagBugGoAbcBugG3QboBtwG5AbpBuIGowbpBuUG5QbpBuQGowaoBqkGowapBukGrgSrBuoGqwbrBuoGqwaxBusGrAbsBq0GcQZyBu0G7QauBu8G7QZyBq4GsQbuBusGrQbsBiwHrQYsB68GrgawBu8GsAbwBu8GsAazBvAGsgaqBvEG8QbyBrIGsQbABu4G8wb0BvUGrwYsB/QGrwb0BvMGegbyBrUGtQbyBrcGtwb2BrkGuga5BvcGuQb4BvcGuQb2BvgGugb3BvkG9wb4BvoG9wb6BvsG9wb7BvkG+wb6BvwG+wb8Bv0G/wY2BwAHAAcBBwIHAgcBBwQHAgcFBwMHAgcEBwYHAgcGBwcHAgcHBwUHuwYFBwcHBwcGBwgHBwcIB70GvQYIB74GXQQJB14ElgcKB8AG8wb1BsEGwQYLB8IGwgYLBwwHwgbwBrQGwgYMB/AGswa0BvAGugYNB8MGugb5Bg0H+wYOB/kG+QYOBw0H/QYOB/sG/QYPBw4H/gYPB/0G/gYQBw8HEQcQBzMH/wYRBzMH/wYSBxEHAAcSB/8GAAcDBxIHAgcDBwAHAwfJBhIHAwcFB8kGjgYNBxMHjgYTB8YGDgcTBw0HDgcUBxMHEwcUB8YGDwcUBw4HDwcQBxQHxgYUB1EGFAcQBxUHFAcVB1EGEQcVBxAHEQcWBxUHFQcWB1EGEgcWBxEHUQYWB8cGxwYWBxcHEgcXBxYHxwYXB8gGyAYXB8kGEgfJBhcHzwbZBtcGzwbQBtkG3gbfBhgH3wbWBhgH1gYZBxgH1gbXBhkH1wbZBhkH2QYaBxkH2QbYBhoH2AbgBhoH4AbhBhoH5gbnBj8HpgZqBkEHagboBkEH6AYbB0EH6AbdBhsH3gYbB90G3gYYBxwH3gYcBxsHGQccBxgHGgccBxkHGgcdBxwHGgfhBh0H4QbiBh4H4QYeBx0H4gbpBh4H6QapBh4HqQYfBx4HqQZrBh8HqgSuBCAHrgQhByAHIQeuBOoGqgbmBiIH5gY/ByIH6gbrBigH6gYoByMHrAYlB+wGJQesBiYHrAZxBiYHJgdxBicHcQbtBicHJwftBu8GJAcsB+wGJQckB+wG7wZWBycH7gYoB+sG7gYqBygHKQcsByQHKQckBysH7wbwBlYHqgYiB/EGIgctB/EG8QYtB/IGKQcuBywHLAcuB/QGLgf1BvQG8AZgB1YH8gYtB7cGtwYvB/YG9gYvB/gG+AYwB/oG+AYvBzAH+gYwB/wG/Qb8BjEH/AYyBzEH/AYwBzIH/QYxB/4G/gYxBzMHMQc0BzMHMQcyBzQHNAcyBzUH/wYzBzQH/wY0BzYHNAc3BzYHNAc1BzcHNgcBBwAHNgc4BwEHNgc3BzgHAQc5BwQHAQc4BzkHBAc5BwYHBgc5BwgHCAc5B+EHCAfhB74GvgbhB4QGwAYKB+4G7gYKByoHCge6ByoHKQc7By4H9QY7B8EG9QYuBzsHwQY8BwsHPAc9BwsHCwdgBwwHCwc9B2AHDAdgB/AG/gYzBxAH5wY+Bz8H5wamBkAH5wZABz4HpgZBB0AHGwccB0IHHAcdB0IHHQceB0IH3wTgBEMHIgc/B0QHqgQgB40HIQfqBkUH6gYjB0UHIwcoB0YHIwdGB0cHRgdIB0cHKAdJB0YHRgdKB0gHRgdJB0oHSwdMB00HSwdOB0wHSwdPB04HJAdOB08HTgckB1AHJAclB1AHUAclByYHJgcnB1EHSQdYB0oHSwdNB1IHSwdaB1MHJAdTB1oHJAdPB1MHTwdLB1MHVAdWB1UHVAcnB1YHUQcnB1QHKAcqB1cHKAdXB0kHSQdXB1gHSwdZB1oHSwdSB1kHKwckB1oHWwdWB2AHVQdWB1sHLQciB1wHIgdEB1wHVwddB1gHWQdSB14HWgdZB18HKwdfBykHKwdaB18HLQdcB7cGMgd7BzUHNQd7BzcHNwd7BzgHOAd7BzkHOQd7B+EHugdhByoHKgdiB1cHKgdhB2IHVwdiB10HWQdeB2MHKQdkBzsHKQdfB2QHXwdjB2QHXwdZB2MHOwdkB2UHOwdlB8EGwQZlBzwHPAdmBz0HWwdgBz0HWwc9B2YHPgdAB2cHQAdBB2cH4AT2A2gHbAYVBDYESAdqB0cHagdIB2sHSAdKB2sHawdKB2wHawdsB20HbQdNB24HTAduB00HTAdOB24HbgdOB28HTgdQB28HbwdQB3AHUAcmB3AHcAcmB3EHJgdRB3EHSgdzB2wHbQdsB00HcgdVB3EHVAdVB3IHVAdyB1EHUQdyB3EHSgdYB3MHbAdSB00HbAdzB1IHXAdEB3QHWAddB3UHWAd1B3YHWAd2B3MHcwd2B3cHcwd3B3gHcwd4B1IHXgd4B3cHXgdSB3gHWwd5B1UHtwZcB5MHtwaTB3oHtwZ6By8HLwd7BzAHMAd7BzIH+ASYCAMEHQTiBx4EXQS/BgkHXgQJB4sECAh8B4wEfAd9B70EvQR9BzoHOgd+B74EYQfOB38HYQd/B2IHfwfOB4AHYgd/B10HXQd/B4AHXQeAB3UHdQeBB3YHdQeAB4EHdgeBB3cHdweBB4IHXgeCB2MHXgd3B4IHYweCB2QHZAeDB2UHZQeDBzwHgweEB2YHgwdmBzwHWwdmB3kHeQdmB4QHPgeFBz8HPgdnB4UHhQdnB4YHZwdBB4YHQQcbB4cHGweIB4cHGwdCB4gHHgcfB0IH9gMVBGgHPweFB4kHigdRBHUEaQd4BIsHiwd4BIwHeASqBIwHqgSNB4wHRAc/B4kHawdtB44HbQduB44HjgduB28HbwdwB48HjwdxB5AHjwdwB3EHcQdVB5AHeQeRB1UHVQeRB5AHRAeSB3QHRAeJB5IHkgeJB5MHkgeTB3QHdAeTB1wHLwd6B3sH/wOZCB0EHgSUB0IEQgSUB78GfgeVB74EvgSVB5YHugeXB2EHYQeXB84HzgeYB4AHmAeBB4AHZAeZB4MHgweZB6YHgwemB4QHeQeEB6YHeQemB5EHhQeGB5sHhgdBB5oHQQeHB5oHhQecB4kHhQebB5wHjgdvB50HnQefB54HnQdvB58HbwegB58HbwePB6AHjweQB6AHoQeiB54HoQejB6IHoQegB6MHnwegB6EHnwehB54HoAeQB6MHogemB6UHogejB6YHoweQB6YHiQekB5MHiQecB6QHpgeQB5EHkwekB3oHlgeVBwoHmAenB4EHgQenB4IHpweoB4IHggeoB2QHqAeZB2QHmQeoB6kHqQeqB5kHpQemB5kHpQeZB6oHhgerB5sHhgeaB6sHqweaB6wHmgeHB6wHOQhRBK0HUQSKB60HIwdHB64HIweuB0UHagdrB68HrwdrB7AHaweOB7AHsAeOB7EHsQezB7IHsQeOB7MHjgedB7MHnQeeB7MHswe1B7QHswe0B7IHsweeB7UHtQeeB6IHtge1B7cHtQe2B7QHtQeiB7cHogelB7cHpAecB7gHtge3B6UHpAe4B3oHewd6B+EHlQe5BwoHCge5B7oHqAenB7sHqAe7B7wHqAe8B6kHtgepB7wHtge8B7sHtgeqB6kHpQeqB7YHqwe9B5sHqwesB70HvQesB74HrAeHB74H/Qd4BL8HeARpB78HnAebB8AHmwe9B8AHRwdqB64HrwewB8EHwQewB8IHwgfEB8MHwgewB8QHsAfFB8QHsAexB8UHsQeyB8UHxgfHB8MHxgfJB8cHxgfFB8kHxAfFB8YHxAfGB8MHtAfJB8UHtAfFB7IHyQfIB8cHtgfJB7QHuAecB8oHnAfAB8oHygfLB7gHyAfMB8cHtgfIB8kHuAfNB3oHuAfLB80HmAiZCP8DHgTjB5QHuQcJCLoHugcJCJcHpweYB88HpwfMB9AHpwfPB8wHpwfQB9EHpwfRB7sHyAfRB9AHyAfQB8wHuwfRB7YHtgfRB8gHvgfSB9MHvQe+B9MHvgeHB9IHvQfTB9QHrgdqB9UH1QdqB9YHagevB9YH1gevB9cH1wevB9gHrwfBB9gHwQfZB9gHwQfaB9kHwQfCB9oHwgfDB9oHvQfUB8AH2AfcB9sH2AfZB9wH3AfZB8cH2QfaB8cHwwfHB9oH3AfdB9sH3AfHB94H3AfeB90HxwfMB94HwAffB8oHygffB8sHwAfUB98H3QfeB+cH3gfMB+cHywfgB80HywffB+AHzQf0B3oHzQfgB/QHegf0BwcIegcHCOEH+ASsCJgImQjiBx0E4gfjBx4Elwf1B84HzgfkB5gHzgf1B+QHmAfkB+UHmAflB+YHmAfmB88HzwfmB+cH3QfnB+YH3QfmB+UHzwfnB8wH0gf5B9MH0geHB+gHhwfpB+gH1Af5B+oH0wf5B9QH1QfWB+sH6wftB+wH6wfWB+0H1gfuB+0H1gfXB+4H1wfYB+4H7wfwB+wH7wfxB/AH7QfxB+8H7QfuB/EH7QfvB+wH2wfxB+4H2wfuB9gH3wfUB/IH1AfqB/IH8AfxB/MH8AfzB/cH3QfzB9sH2wfzB/EH3wf0B+AH3wfyB/QH5Af3B/YH5Af1B/cH5Af2B/gH5Af4B+UH8wf4B/YH8wf2B/cH5Qf4B90H3Qf4B/MH0gfoB/kH6Af6B/kH6AfpB/oH6QeHB4gHQgcfB4gHaAXfBPsH3wRDB/sHQwfgBPwH/AfgBGgHigd1BP0HRQeuB/4Hrgf/B/4HrgfVB/8H1QcACP8H1QfsBwAI1QfrB+wH/wcACAEIAQgACAIIAAjsBwIIAQgECAMIAggECAEI8Af3B+wH8gfqBwUI6gcGCAUIBQgGCAcIAwgECAoIBAj3BwoIBAgCCPcH7Af3BwII8gcFCPQHBQgHCPQHCQcICIsE9QeXBwoIAwgKCJcHAwiXBwkI9QcKCPcH+Qf6BwsI6gf5BwsIIQdFBwwIRQcNCAwIRQf+Bw0I/gf/Bw0IAQgNCP8H6gcLCA8IDggNCAMIAQgDCA0I6gcPCAYIDwgQCAYIBggQCAcIDggDCBEIBwgQCDQIBwg0COEHlQcSCLkHCQi5BxMIEQgTCLkHEQi5BxIICQgTCAMIAwgTCBEI+gcUCBUI+gcVCAsI+gfpBxYI+gcWCBQI6QcXCBYI6QeIBxcICwgVCBgIIAchBxkIGQgbCBoIGQghBxsIIQcMCBsICwgYCA8IDAgeCBwIDAgcCBsIGwgcCB4IGwgeCBoIDAgNCB4IDggdCA0IDQgdCB4IDggRCB0IEAgPCB8IDwgYCB8IEAgfCDQIfgchCJUHlQchCCAIlQciCBIIHQgiCJUHHQiVByAIEggiCBEIEQgiCB0IFAgWCC0IFggXCC0IFwiIB0MIaAX7Bx8HaAcVBCMIFQRsBiMIjQcgByQIjQckCIwHIAclCCQIIAcmCCUIIAcZCCYIGQgaCCYIJggoCCcIJggnCCUIJggaCCgIHggoCBoIKAgpCCcIHggdCCkIHggpCCgIHwgYCCoIHQggCCkIKgg0CB8IOgcsCH4HfgcsCCsIKQghCH4HKQh+BysIKQggCCEIFAgtCBUIiweMBy4IjAcvCC4IjAckCC8IJAglCC8IGAgVCDAILwgnCDEIJQgnCC8IMQgnCDIIJwgpCDIIGAgzCCoIGAgwCDMIMwgwCDQIMwg0CCoINQgyCCsIKQgrCDII4QesCPgEfQc2CDoHOgc2CDcINQgsCDoHNQg6BzcINQgrCCwILQg4CDsIFQgtCDsILQgXCDgIbAY2BDkIaQeLBzoIFQg7CDAILgg8CIsHiwc8CDoILggvCDwIMAg7CD4IPQg8CC8IMQgyCC8ILwgyCD0IMAg/CDQIMAg+CD8IPQgyCDcINQg3CDIINAg/CFUINAhVCOEH4QdVCH8IfAdACH0HfQdACEEIfQc9CDYIfQdBCD0IPQg3CDYIOAhNCDsIOAgXCEIIFwhDCEII/Qe/B0QIvwdFCEQIvwdGCEUIvwdpB0YIaQc6CEYIRghHCEgIRghICEUIRgg6CEcIRwg6CDwIRwg8CEgIOwhNCD4ISAg8CEkISQg8CEoIPQhKCDwIPwg+CEsISQhKCEEIPQhBCEoIPwhLCFUICAhMCHwHSQhACHwHSQh8B0wISQhBCEAIOAhCCE0IQghOCE0IQghDCE4Iigf9B08I/QdQCE8I/QdECFAIRAhFCFAIUAhFCFEIUQhFCFIIUghFCFMISQhTCEUISQhFCEgISwg+CFQIVAhVCEsIUghTCEwISQhMCFMICQdWCAgIUghMCAgIUggICFYITghYCFcITQhOCFcITghDCFgIrQeKB1kIWQiKB1oITwhbCIoHigdbCFoITwhQCFsIUQhbCFAIPghNCFwITQhXCFwIUQhSCFsIXQhbCF4IUgheCFsIPghcCFQIXAhfCFQIVAhfCFUIXQheCFYIUghWCF4IvwZgCAkHCQddCFYICQdgCF0IWAhrCFcIWAhDCGEIQwhiCGEIQwiIB2IIOQitB2MIrQdkCGMIrQdZCGQIWQhaCGQIZAhaCGUIZQhaCFsIVwhrCFwIXAhrCGYIZQhbCGgIaAhbCGcIXQhnCFsIXwhcCGkIXAhmCGkIaAhnCGAIXQhgCGcIXwhpCH8IXwh/CFUIlAdqCL8GaAhgCL8GaAi/BmoIWAhhCGwIYQhiCGwIiAeDCGIIbAY5CG0IOQhuCG0IOQhjCG4IYwhkCG4IZQhvCGQIZAhvCG4IcAhvCHEIZQhxCG8IZQhoCHEIaQhmCHIIcwhqCJQHcAhxCHMIcwhxCGoIaAhqCHEIaQhyCH8I4wd0CJQHlAd0CHMIWAh1CGsIWAhsCHUIdQhsCHYIbAhiCHYIIwhsBncIdwh5CHgIdwhsBnkIbAZtCHkIeQh8CHgIeQh6CHwIbQh6CHkIbQhuCHoIbghvCHoIawh1CHsIZghrCHsIegh9CHwIbwhwCH0Ibwh9CHoIfQiKCHwIcghmCH4IZgh7CH4Ifgh7CH8Ifgh/CHIIgAiBCIoIgAjjB4EIgAh0COMHfQiACIoIgAh9CHQIcwh0CH0Icwh9CHAI4geBCOMHdQh2CIQIdghiCIIIYgiDCIIIaAeFCPwHaAcjCIYIaAeGCIUIhggjCIcIIwh4CIcIIwh3CHgIhwiJCIYIhwh8CIkIhwh4CHwIdQiECIgIfAiKCIkIdQiICHsIigiLCIkIewiMCH8IewiICIwIjQiLCI4IjQiOCOIHjgiBCOIHjgiKCIEIigiOCIsIfwiMCI8IfwiPCOgIjQjiB5kIdgiQCIQIdgiCCJAIkAiCCJEIggiDCJEIQwf8B5II/AeFCJMI/AeTCJIIhQiGCJMIhAiQCIgIlAiTCIsIlAiLCJUIkwiGCIsIiQiLCIYIjAiICJYIlwiYCJsIlwiZCJgIlQiaCJcIlwiaCJkIjQiZCJoIjQiaCIsIiwiaCJUIlgiPCIwIrAibCJgIkAiRCKUIkQicCKUIkQiDCJwIgwjKCLAIgwiIB8oIiAcfB54IHwf7B58IHwefCJ4InwihCKAInwj7B6EI+weiCKEI+wdDB6IIQweSCKIIowiiCKQIoQiiCKMIoQijCKQIoQikCKAIogiSCKQIkwikCJIIkwiUCKQIkAilCKYIkAimCIgIqAikCKcIlAinCKQIlQinCJQIiAipCJYIiAimCKkIpgiPCKkIqQiPCJYIqgisCKsIqgibCKwIqAinCKoIqginCJsIlwibCKcIlwinCJUIjwjGCOgIfwjoCK0Ifwi9COEHfwitCL0I4QerCKwInAiuCKUInAiDCK8IgwiwCK8InQiIB7EIiAeyCLEIiAezCLIIiAeeCLMIswi2CLIIswi0CLYIswieCLQIngigCLQIngifCKAItAigCLkIpgiuCLUIpQiuCKYIpAi5CKAIqAi5CKQItAi4CLYItAi5CLcItAi3CLgIjwimCLoIpgi1CLoIuwi9CLwIuwjhB70Iuwi4CLcIuwi3COEHtwirCOEHtwi5CKsIqgirCLkIqgi5CKgIjwi6CMYIrQi8CL0InAivCK4Irwi+CK4IrwiwCL4IiAedCMoInQi/CMsInQixCMAInQjACL8IsQjCCMAIsQjBCMIIsQi2CMEIsQiyCLYIwQi2CLgIwQi4CMMIwQjDCMQIwQjECMIIugi1CMUItQjGCMUIxQjGCLoIxwjECMMIxwjDCLwIuwi8CMMIuwjDCLgIxgjSCOgIxwi8CK0IvgjICK4IvgiwCMkIvgjJCMgIsAjKCMkIygidCMsIywi/CMwIvwjNCMwIvwjACM0IwAjCCM0IzQjCCM4IzgjCCMQIzwjRCM4IzgjECM8IrgjQCLUIrgjICNAItQjSCMYItQjQCNII0witCNQIxwitCNMIzwjECNMI0wjECMcIyAjJCNUIyQjKCNUIygjLCNYIywjMCNcIywjXCNYIzAjRCNcIzAjNCNEIzgjRCM0I0AjICNgIzwjZCNEI0gjQCNoI2gjQCNsI2gjbCNII3AjUCN0I0wjUCNwI0wjcCM8IzwjcCNkI0gjbCOgIrQjdCNQIrQjoCN0IyAjVCOUI1QjKCN4IygjfCN4IygjWCOEIygjhCOAI1gjiCOEI1gjXCOII4gjXCOMI1wjkCOMI1wjRCOQIyAjlCNgI0Qj5COQI0QjZCPkI2AjmCNAI0AjmCNsI5wj5CNwI5wjcCN0I2QjcCPkI2wjmCO4I2wjuCOgI6AjnCN0I1QjpCOUI1QjeCOkI6QjeCOoI3gjfCOoIygjyCN8I4AjhCPMI4QjiCOsI4gjjCOsI6wjjCOQI5QjsCNgI5gjYCO0I2AjsCO0I7QjuCOYI7wjoCPAI5wjoCO8I7wj5COcI6AjuCPoI6Aj6CCUJ6AglCfAI6Qj3COUI6QjqCPcI6gjfCPEI3wjyCPEI8wjhCPQI4Qj1CPQI4QjkCPUI4QjrCOQI9QjkCPYI5Qj3COwI+Aj2CPkI5Aj5CPYI7Aj6CO0I7Qj6CO4I+wjwCPwI7wjwCPsI7wj7CPkI+Aj5CPsI/Qj+CPcI6gj9CPcI6gjxCP0I8Qj/CP0I8QjyCP8IygjgCPII8wgACeAI8wj0CAEJ8wgBCQAJ9AgCCQEJ9Aj1CAIJ9ggDCfUI9QgDCQIJ9wj+CAQJ9wgECewI+AgDCfYI+AgFCQMJ+gjsCAYJ7AgECQYJBgkHCfoI+wj8CBkJ+Aj7CAUJ+ggHCRYJ+ggWCSUJJQkYCfAI8AgZCfwI8AgYCRkJ/QgRCf4I/QgICREJ/Qj/CAgJ/wjyCAkJ/wgJCQgJCQkKCQgJCQnyCAoJ8ggLCQoJ8ggMCQsJCwkMCQoJDAkNCQoJ8gjgCAwJ4AgACQwJDAkACQ4JDAkOCQ0JAAkPCQ4JAAkBCQ8JAQkCCQ8JDwkCCRAJ/ggRCRIJEAkCCRMJBQkUCQMJAwkUCQIJAgkUCRMJ/ggSCQQJBAkVCQYJBgkVCQcJBAkSCRUJFQkWCQcJFwkYCScJFwkZCRgJEwkUCRcJFwkUCRkJ+wgZCRQJ+wgUCQUJJQknCRgJCAkdCREJCAkeCR0JCAkKCR4JCgkaCR4JCgkNCRoJDQkiCRoJDQkbCSIJDQkOCRsJDgkPCRsJIgkcCRoJDwkQCRsJEQkdCR8JHQkeCSAJHgkaCSAJEAkjCRsJEgkRCR8JHQkgCR8JIAkaCSEJGgkcCSEJEwkjCRAJIgkbCSMJIgkjCRwJEgkfCRUJFQkfCRYJHwkgCRYJIAkkCRYJIQkkCSAJJAklCRYJJAkmCSUJHAkmCSQJHAkkCSEJJgknCSUJJgkjCScJIwkmCRwJFwknCSMJFwkjCRMJ"],[2346,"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HgAdADIAHgAyAB8AHwAyADMAGwAfADMAGwAzADQAGwA0AC8ALwA0ACsAIAA2ADUAIAAhADYAIQAiADYANgAiADcAIgAjADcANwAjADgAIwAkADkAIwA5ADgAJQAgADoAIAA1ADoANQBPADoAJwA5ACQAJwA7ADkAOQA7ADwAOgBPACgAKAAlADoAKwA7ACcAOwA+ADwAKABPAD0AKwA+ADsAPwA9AEAAJgAoAD8AKAA9AD8AJgBBADAAJgA/AEEAPwBAAEEAMABBAEIAMABCADEAMQBCAB0AHQBCADIAQgBDADMAQgAzADIANAAzAEQAMwBDAEQANABEACsAKwBEAEUAKwBFAD4ARABDAEUARgBPAEcARwBPAEgANQBIAE8ANQA2AEgASAA2AEkANgA3AEkANwA4AEkASQA4AEoAOAA5AEoARgBLAE8AOQBNAEwAOQA8AE0ASgA5AEwASwBOAE8APABQAE0APAA+AFAATgA9AE8ATgBAAD0ATgBRAEAAQABRAFIAQABTAEEAQABSAFMAQQBTAEIAUwBDAEIARQBDAF8APgBFAFAAUABFAF8ARgBUAFUARgBHAFYARgBWAFQARwBIAFYASABJAFYAVgBJAFcAVwBJAFgASQBKAFgASwBGAFkARgBVAFkATABNAEoASgBNAFgAWQBaAE4ASwBZAE4ATQBQAFsATQBbAFgATgBcAFEATgBaAFwAXABdAFIAXABSAFEAUgBdAFMAXQBeAFMAUwBeAEMAXgBfAEMAUABfAFsAVABgAFUAVABWAGEAVgBiAGEAVgBXAGIAYgBXAGMAVwBYAGMAYwBYAGQAVQBgAFkAWABlAGQAWQBgAGwAWQBsAFoAWABbAGUAWwBmAGUAWgBsAFwAXABnAF0AZwBoAF0AXQBoAF4AXgBoAF8AXwBoAFsAWwBoAG8AWwBvAGYAVABxAGkAVABpAGAAVABhAGoAVABqAHEAYQBrAGoAYQBiAGsAYgBjAGsAawBjAGQAYABpAHUAYAB1AGwAbABtAFwAXABtAGcAbQBuAGcAZwBuAGgAaABuAG8AcABpAHEAagBrAHIAawBzAHIAawBkAHQAawB0AHMAZABlAHQAcAB1AGkAZQBmAHQAcAB2AHUAdgBsAHUAbAB3AG0AbACDAHcAbAB2AIMAbQB3AG4AdwB4AG4AeAB5AG4AbgB5AG8AbwB5AGYAegBxAIkAegBwAHEAcQBqAHsAcQB7AIkAagByAHsAcgB9AHwAcgBzAH0AcwB+AH0AfQB+AHwAfgB0AIAAfgBzAHQAcAB6AH8AdABmAIAAdgBwAH8AZgCBAIAAdgB/AIIAdgCCAIMAgwCEAHcAdwCEAHgAhACFAHgAeACFAHkAeQCFAGYAhQCGAGYAZgCGAIEAiAB6AIkAewByAIoAcgB8AIoAfAB+AIsAfACLAIoAfgCAAIsAfwB6AIwAegCHAIwAfwCMAIIAggCNAIMAgwCNAIQAhACNAI4AhACOAIUAhQCOAIYAegCPAIcAegCIAI8AiACJAJAAiQB7AJAAewCKAJAAigCRAJAAigCLAJEAiwCSAJEAiwCAAJIAgQCSAIAAjACTAIIAggCTAI0AhgCOAJUAjQCTAJQAjQCUAJUAjQCVAI4AjwCsAIcAjwCIAJYAiACQAJYAkACXAJYAkACRAJcAkQCYAJcAkQCSAJgAkgCZAJgAjACHAJoAhwCsAJoAgQCZAJIAkwCMAJsAjACaAJsAhgCVAJwAhgCcAIEAgQCcAJkAkwCbAJ0AkwCdAJQAlACeAJUAlACdAJ4AnACVAJ4AjwCfAKwAjwCWAKAAjwCgAJ8AlgCXAKEAlgChAKAAlwCiAKEAlwCYAKIAogCYAKMAogCjAKEArACkAJoAmACZAKUAmwCaAKYAmgCkAKYAnACeAKcAnACnAJkAmQCnAKUAmwCoAJ0AnQCpAJ4AnQCoAKkAngCpAKcAqgCfAKAAqwCgAKEAqwCqAKAAoQCjALQAqwChALQAowC3ALQAowCYALcAmACtALcAmAClAK0ApgCuAJsApQDEAK0ApQCnAMQAmwCvAKgAmwCuAK8AqACvALAAqACwAKkAqQCxAKcAqQCwALEApwCxAMQAsgCqALMAqgCrALMAqwC0ALMAswC0ALUAnwC9ALYAnwC2AKwAqgCyAJ8AsgC9AJ8AtAC3ALUArAC2ALgArAC4AKQArQC5ALcAugC7AK4ApgC6AK4ApgCkALoApAC4ALoArgC7AK8AvACyAL4AsgCzAL4AvgC1AL8AvgCzALUAwAC2AL0AsgC8AL0AtQC3AMEAtQDBAL8AwAC4ALYAwADCALgAwgDDALoAwwC7ALoAuADCALoArQDEALkAuwDFAK8AuwDDAMUArwDGALAArwDFAMYAsADHALEAsADGAMcAxACxAMcAyAC9AMkAvADJAL0AyQC8AMoAvAC+AMoAygC+AMsAvgC/AMsAwADIAMwAyADAAL0AwQDOAM0AwQC3AM4AwQDNAL8AvwDNAMsAwgDAAMwAuQDPALcAtwDPAM4AwgDMANAAwwDCANAAuQDEAM8AwwDQANEAwwDSAMUAwwDRANIAxQDSAMYAxgDSANMAxgDTAMcAxADHAM8AzwDHANMAyADVANQA1QDIANYAyADJANYAyQDKANYA1gDKANcA1wDKANgAygDLANgAyADUAMwAzQDOAMsAywDOANgA2ADOANkAzgDgANkAzgDPAOAA0ADMANoA0ADbANEA0ADaANsA0QDbAOIA0QDcANIA0QDiANwA0gDcANMA0wDcAN0AzwDTAOAA0wDdAOAA1wDYAN4A3gDYAOkAzADUAN8A1ADmAN8A2ADrAOkA2ADZAOsA2QDhAOsA2QDgAOEAzADfANoA4gDjANwA3ADjAN0A3QDkAOAA4ADkAOEA1ADlAOYA1ADVAOcA1ADnAOUA1QDWAOcA1gDXAOcA5wDXAOgA1wDeAOgA6ADeAOkA3wDmAOoA3wDqAOwA2gDfAOwA2gDsANsA2wDtAOIA4gDtAOMA4wDtAO4A4wDuAN0A3QDuAOQA5ADuAPoA4QDkAPoA7wDwAOYA5QDvAOYA5QDnAO8A5wDoAPEA8QDoAPIA6ADpAPIA5gDwAOoA6QDrAPMA6QDzAPIA8gDzAPQA7ADwAPUA6gDwAOwA4QD2AOsA6wD2APMA7AD1APcA7AD4ANsA7AD3APgA+ADtANsA7QD5AO4A+QD6AO4A4QD6APYA+wADAfAA7wD7APAA7wDnAPwA7wD8APsA/ADnAP0A5wDxAP0A/QDxAP4A8QDyAP8A8QD/AP4A9AD/APIA9ADzAP8A8AADAQAB8AAAAfUA8wD2AAEB8wABAf8A9QAAAQIB9QACAfcA9wACAfgA7QD4APkA9gD6AAEBBQEDAQYB+wAGAQMB+wD8AAYB/AD9AAcB/AAHAQYBBwEIAQYB/QD+AAcBBwEJAQgBBwH/AAkBBwH+AP8ABAEKAQMB/wALAQkBCgECAQMBAwECAQAB/wABAQsBCgEMAQIBAgEMAQ0BAgEOAfgAAgENAQ4B+AAOAfkADgEPAfkA+QAPAfoA+gAPAQEBAQEPARABAQEQAQsBEQESAQQBAwERAQQBAwEFARMBAwETAREBEwEFARQBBQEGARQBBgEIARQBFAEIARUBFAEVARMBCAEWARUBCAEJARcBCAEXARYBCQEZARcBBAESARgBBAEYAQoBCQELARkBCgEaAQwBCgEYARoBGgEbAQwBDAEbAQ0BDQEbARwBDQEcAQ4BHAEdAQ4BDgEdAQ8BHQEQAQ8BCwEQARkBHgEfASABHgEgARIBEQEeARIBEQETAR4BHgETASEBHgEhAR8BEwEVASEBFQEiASEBFgEjARUBFQEjASQBFQEkASIBIwElASQBIwEXASUBIwEWARcBEgEgASYBEgEmAScBEgEnARgBFwEZASUBJwEoARgBGAEoASkBGQEqASUBGAEpAUsBGAErARoBGAFLASsBKwEsARoBGgEsARsBGwEsARwBLAEtARwBHAEtAR0BHQEtARABEAEtARkBLQEuARkBGQEuASoBLwEgATABLwEwATEBMAEfATEBMAEgAR8BHwEhATIBHwEyATEBIQEzATIBIQEiATMBIgE0ATMBIgEkATQBJAE1ATQBJAElATgBJAE4ATUBNQE4ATYBNwFZAWMBNwEmASABLwE3ASABLwFZATcBOQE6AWMBOgEnASYBNwE6ASYBNwFjAToBJQFAATgBOwE8AT0BOwE+ATwBPgE/ATwBOQE/AT4BOQE+AToBQQE9AUIBOwE9AUEBOwFBAUMBPgE7AUMBPgFDAUQBPgFEAUUBKAEnAUUBJwE6AUUBOgE+AUUBQQFCAUYBQwFGAUcBQwFBAUYBQwFHAUgBRAFDAUgBRAFIAUUBSAFsAUkBSQEpASgBRQFJASgBRQFIAUkBJQEqAUABSgFsAXABSgFLASkBSQFKASkBSQFsAUoBSgFMAUsBSgFwAUwBSwFMAU0BSwFNASsBKwFNASwBLAFNAS0BTQFOAU8BTQFPAS0BTwEuAS0BKgEuAVABKgFQAUABVgFYAVcBVgFZAVgBLwFYAVkBLwExAVgBUQFYATEBUQFXAVgBUQExATIBUgFRATIBUgEyATMBMwE0AVoBMwFaAVIBNAFbAVoBNQE2AVwBNQFcATQBNAFcAV0BNAFdAVsBXAFeAV0BXAE4AV4BXAE2ATgBXwFgAVQBXwFhAWABUwFUAWABUwFgAWIBVQFTAWIBYgFjAVkBVgFiAVkBVgFVAWIBOAFAAV4BXwFmAWQBXwFkAWEBZAFlAWEBYQFlATwBYQE8AWABYAE8AWIBYgE8AT8BOQFiAT8BOQFjAWIBZgE9AWUBZAFmAWUBPAFlAT0BZwFCAT0BZgFnAT0BZwFoAUIBQgFoAUYBZwFpAWgBaAFpAWoBaAFqAUYBRgFqAUcBRwFqAWsBRwFrAWwBRwFsAUgBZwFtAWkBaQFtAW4BagFpAW4BagFuAW8BagFvAWsBawFwAWwBbgFtAZcBbwFuAZcBawFxAXABawFvAXEBcAFxAXIBcAFyAUwBTwF4AS4BLgF4AVABcgFzAUwBcgFxAXMBTAFzAU0BTQFzAXQBTQF0AU4BTgF0AXUBTgF1AXYBTgF3AU8BTgF2AXcBTwF3AXgBfAFXAX0BUQF9AVcBfQF/AX4BfQFRAX8BUQFSAX8BfwGAAa0BfwGBAYABfwFSAYEBgQFSAYIBggFSAYMBgwFSAYQBeQGFAYYBhQFUAYYBUwGGAVQBegF5AYYBUwFVAYYBVQGHAYYBewGGAYcBewF6AYYBVQFWAYcBVgFXAYcBfAGHAVcBfAF7AYcBUgFaAYQBWgFbAYgBWgGIAYQBWwFdAYkBWwGJAYgBXQGKAYkBXQGLAYoBXQFeAZABXQGQAYsBiwGQAYwBiwGMAYoBXwFUAY0BhQGNAVQBQAGQAV4BZgFfAY4BXwGNAY4BkAGSAY8BZwFmAZEBZgGOAZEBkAFAAZIBZwGRAZMBQAGUAZIBbQFnAZMBbQGVAZYBbQGTAZUBbQGWAZcBlwGYAW8BbwGYAXEBmQF4AZoBUAF4AZkBUAGZAUABQAGZAZQBlwGWAZsBlwGbAZgBmAGbAZwBmAGcAXEBcQGcAZ0BcQGdAXMBcwGdAXQBnQGeAXQBngGfAXQBdAGfAaABoAF1AXQBdQGgAaEBdQGhAaIBdQGiAXYBogGjAXYBowGkAXYBdgGlAXcBdgGkAaUBdwGmAXgBdwGlAaYBeAGmAZoBrAGrAa0BrAGuAQACrAGtAa8BrAGvAa4BrwGxAbABsQGzAbIBeQG2AbcBpwG3AbYBpwG2AbgBtgF5AbgBeQF6AbgBqAG4AXoBqAGnAbgBqAF6AXsBfAF9AXsBqAF7AX0BqAF9AX4BqAF+AakBqgF+AX8BqgGpAX4BqwGqAX8BfwGtAasBrwGtAYABsQGvAYABsQGAAYEBswGxAYEBgQGCAbMBtAGzAYIBtAGCAbkBggGDAbkBgwG6AbkBtQG5AboBtQG0AbkBtQG6AbsBugGDAbsBgwGEAbsBhQF5AbwBeQG3AbwBhAGIAbsBiAGJAb0BigGMAb4BigG+AYkBiQG+Ab8BiQG/Ab0BvgHAAb8BvgGQAcABvgGMAZABjQGFAcEBhQG8AcEBwgHDAcQBwgHFAcMBkAHFAcIBkAGPAcUBkAHCAcQBkAHEAcABjgHHAcYBjgGNAccBjQHIAccBjQHBAcgBxwHJAcgBxwHJAcoBxwHKAcYByQHLAcoByQHMAcsByQHIAcwBywHMAc0BywHNAc4BzgHQAc8BzgHNAdAB0AHRAcUB0AHNAdEB0AHSAcUB0AHPAdIBjwHSAcUBxQHRAcMBxgHKAdMBygHUAdMBygHLAdQBzgHUAcsBzgHVAdQB1QHPAdYBzgHPAdUBzwHWAdIBjwGSAdIBkQHGAdcBkQGOAcYBxgHTAdcB0wHUAdgB1AHZAdgB1AHVAdkB1QHaAdkB1QHWAdoB1gHbAdoBkgHbAdIB0gHWAdsBkQHXAdwB1wHTAdwB0wHdAdwB0wHYAd0B2AHZAd0B2QHfAd0B3QHfAd4B3wHgAd4B3wHaAeAB2QHaAd8B2gHbAeABkgHgAdsBkwGRAeEBkQHcAeEB3AHiAeEB3AHdAeIB3QHjAeIB3gHjAd0B3gHgAeMB4AHkAeMB4AHlAeQBkgHlAeABkgGUAeUBkwHhAeYB5QHnAeQB5QGUAecBlQGTAegBkwHmAegBmQGaAekBlAHpAeoBmQHpAZQBlAHqAecBlQHsAZYBlQHrAewBlQHoAesBlgHsAe0BlgHtAZsBmwHtAZwBnQHuAZ4BoAGfAaEBogH5AaMBpAHwAe8BpAHvAaUB7wHxAaUBpQHxAaYBpgHpAZoB7QHsAfIB7QHyAZwBnAHyAZ0BnQHyAe4B7gHzAZ4BngHzAfQBngH0AZ8BnwH0AfUBnwH1AfYBnwH2AaEBoQH2AfcBoQH3AfgBoQH4AaIBogH4AUQCogFEAvkB+QH6AaMBowH7AaQBowH6AfsBpAH7AfAB/QH/Af4B/wEBAv4B/wECAgEC/wEAAgICAgIAAq4BAgIDAgECAgKuAQQCAgIEAgMCBAIFAgMCBAIGAgUCCQILAgoCCQKnAQsCpwGoAQsCCwIMAgoCqAENAgsCCwINAgwCqAGpAQ0CDQIOAgwCDQIPAg4CDQKpAVUCDQJVAg8CqQEQAlUC/AFVAhACqQGqARACqgERAhAC/QEQAhEC/QH8ARACqgGrAREC/wH9ARECqwGsARECrAEAAhEC/wERAgACrgGvAbABrgGwAQQCBAKwARICsAGxARICBgIEAhICsQGyARICBwISArIBBwIGAhICsgGzAQgCBwKyAQgCswG0AQgCtAETAggCtAEUAhMCtAG1ARQCFAIVAhMCFAIWAhUCFAK1ARYCtwGnARcCpwEJAhcCuwEYArUBtQEYAhYCvAG3ARkCtwEXAhkCuwEbAhgCuwEaAhsCuwGIARwCuwEcAhoCGgIcAh0CGgIdAhsCiAG9ARwCHAIeAh0CHAIfAh4CHAK9AR8CvQG/AR8CHwIgAh4CHwK/ASACvwHAASECvwEhAiACwQEjAiICwQG8ASMCvAFpAiMCvAEZAmkCIwIkAiICIwIlAiQCIwImAiUCIwJpAiYCJQInAiQCJQImAigCJQIpAicCJQIoAikCKQIqAicCKQIoAioCxAEnAioCxAHDAScCxAEqAsABwAEqAiECKgIoAiECwQEiAsgByAEiAswBJAInAiICzAEiAicCzAEnAs0BzQEnAtEB0QEnAsMB4gHjAeEB5gEsAisC5gHhASwCLAItAisCLAIuAi0C4QHjASwCLAIvAi4C4wEvAiwCLwIwAi4CLwIxAjACLwIyAjECLwIzAjICLwLjATMC4wE0AjMC5AE0AuMB5AHnATQC6AHmATUC5gErAjYC5gE2AjUCLQIuAisCMgI3AjECMgI4AjcCMgI5AjgCMgI6AjkCMwI6AjICMwLqATsCMwI7AjoC6gHpATsC5wHqATQCNALqATMC6wHoATwC6AE1AjwC7wHwAT0C7wE9AvEB8QE+AqYBpgE+AukB6QE+AjsC6wE/AuwB6wE8Aj8CPwJAAuwB7AFAAvIB8gFAAkEC8gFBAu4B7gFBAkIC7gFCAkMC7gFDAvMB+QFEAkUC+QFFAkYC+QFGAvoB+gFGAkcC+gFHAvsB8AFHAkgC+wFHAvAB8AFIAj0CQQJAAkkC8wFDAkoC8wFKAvQB9AFKAksC9AFLAvUB9QFLAkwC9QFMAvYB9gFMAk0C9gFNAvcB9wFNAvgB+AFNAk4C+AFOAkQCTwIKAlACUAIKAgwCUAIMAg4CUAIOAlECUQIOAlICUgIOAlMCUwIOAg8CUwJUAqACUwIPAlQCVAIPAlUCVAJWAqACVAJXAlYCVAJVAlcC/AFXAlUCVwJYAlYC/AH9AVcC/QFZAlcCVwJZAloCVwJaAlgC/QH+AVkCWQL+AVoC/gEBAloCAQJbAloCAQIDAlsCAwIFAlsCBgJcAgUCBQJcAlsCBgIHAlwCXAJdAlsCXAIHAl0CBwIIAl0CXQJeAlsCXQJfAl4CXQIIAl8CYAJfAmECYQJfAmICCQIKAmQCCQJkAmMCTwJjAmQCTwJkAgoCCAITAl8CEwIVAmUCXwJlAmICXwITAmUCYgJlAmYCZQIVAmYCFQIWAmYCFwIJAmcCCQJjAmcCGAJoAhYCFgJoAmYCGQJqAmkCGQIXAmoCFwJrAmoCFwJnAmsCagJsAmsCagJsAmkCbAJtAmkCbAJuAm0CbAJvAm4CbAJrAm8CbgJvAnMCbgJwAm0CbgJzAnECbgJxAnACcQJyAnACcQJzAnICcgJ0AnUCcgJzAnQCcgJ1AnACdQJ2AnACGAJ2AnUCGAIbAnYCGAJoAnUCaAJ0AnUCGwJ3AnYCGwIdAncCHQJ4AncCHQIeAngCHgIhAngCHgIgAiECJgJpAigCbQIoAmkCbQJwAigCcAJ2AigCdgJ3AigCeAIoAncCeAIhAigCNQI2AnkCNgJ6AnkCNgIrAnoCKwIuAnoCegJ7AnkCLgIwAnwCLgJ8AnoCegJ8AnsCMAIxAnwCMQI3AnwCNwI4An0CNwJ9AnwCfAJ9AnsCfQJ+AnsCfQJ/An4CfQI4An8COAI5An8CfwKAAn4COQJ/AjoCfwKBAoACfwI6AoECgQI6AoACOgKAAjsCPAI1AoICNQJ5AoICgwKEAoUCPQKDAvEBgwKGAvEBgwKFAoYC8QGGAj4CPgKwAjsCgAI7ArACPAKHAj8CPAKCAocCSAKIAoQCSAJHAogCPQJIAoMCgwJIAoQChwKJAj8CQAI/AooCPwKJAooCQAKLAkkCQAKKAosCSQKLAowCSQKNAkECQQKNAo4CQQKOAkICjgKPAkICQgKPAkMCjwKQAkMCQwKQAkoCkAKRAkoCkQKQApICkQKSAkoCSgKSAksCkgKQApMCkgKTAksCSwKTAkwCkwKQApQCkwKUApUCkwKVAkwCTAKVAk0ClQKUApYClQKWAk0CTQKWAk4ClgKUAk4CTgKUAkQClAKXAkQCRAKXAkUClwKYAkUCRQKYAkYCRgKYApkCRgKZAkcCRwKZAogCTwKaApsCmgJPApwCTwJQApwCnAJQAp0CUAJRAp0CUQKeAp0CUQJSAp4CUgKfAp4CnwJSAqACUgJTAqACoAKhAp8CoAJWAqECVgJYAqECWgJbAlgCWAKiAqECWAJbAqICWwJeAqICXwJgAl4CXgJgAqICYQKjAmACYAKjAqICowJiAqQCowJhAmICYwJPAqUCTwKbAqUCYgJmAqYCYgKmAqQCZwJjAqcCYwKlAqcCaAKoAmYCZgKoAqYCqAJoAqkCZwKqAmsCZwKnAqoCawKqAm8CbwKqAqsCbwKrAnMCdAJzAmgCaAKrAnMCaAKpAqsCeQJ7AqwCewKtAqwCewKuAq0CewKvAq4CewJ+Aq8CfgKwAoACeQKsAoICrgKxAq0CrgKyArMCrgKzArEChQKzArIChQKEArMChQKyArQChQK0AoYCrwK0ArICrwKyAq4CrwKGArQCrwKGAj4CrwI+An4CfgKwAj4ChwKCArUChAKIArYChAK2ArMChwK3AokChwK1ArcCiQK3AuUCiQK4AooCiQLlArgCuAK5AosCuAKLAooCjAKNAkkCjQK6Ao4CjgK6ArsCjgK7Ao8ClwK8ApgCmAK8ApkCjwK7ApACkAK7ApQClAK7ArwClAK8ApcCmgK9ApsCvQKcAr4CvQKaApwCvgKcAp0CnQLxAr4CnQK/AvECnQKeAsACnQLAAr8CngKfAsECngLBAsACnwKhAsECoQLCAsECoQLDAsICoQLEAsMCoQKiAsUCoQLFAsQCogLGAsUCogKjAscCogLHAsYCowLIAscCowKkAsgCyALJAscCyALKAskCyAKkAsoCpQKbAssCpgLMAqQCpALNAsoCpALMAs0CpwKlAs4CpQLLAs4CzgLPAtACzwLRAtAC0QLSAtAC0gLTAtQCpgLUAtMCpgKoAtQCpgLTAswCzALTAtUCqALWAtQCqAKpAtYCzALVAs0CpwLOAqoC0AKqAs4C0gKrAqoC0gKqAtAC1AKrAtICqQLWAqsC1gKrAtQCggKsAtcC1wKsAtgCrALZAtgCrAKtAtkCrQLaAtkCrQLbAtoCrQLcAtsCrQLdAtwCrQKxAt0CsQLeAt0CsQLfAt4CsQKzAuACsQLgAt8C3wLhAuAC3wLhAuIC3wLiAt4C4QLjAuIC4QLjAuACggLXArUC4ALkAuMC4AKzAuQCswK2AuQC5QLmArgC5gK5ArgCuQLnAosC5wLoAosCiwLoAowCjALoAukCjALpAo0CmQLsAuoCmQLqAogCiALqArYCtgLqAusCtgLrAuQCjQLpAroCuwK6ArwCugLpArwCvALpAuwCmQK8AuwCvQLtApsC7QK+Au4C7QK9Ar4CvgLvAu4C7wK+AvACvgLxAvAC8QK/AvICvwLAAvMCvwLzAvICwALBAvMCwQLCAvQCwQL0AvMCwgLDAvUCwgL1AvQCwwL2AvUCwwL3AvYC9wL4AvYC9wL5AvgC9wL6AvkC9wLDAvoCwwLEAvoC+gL7AvkC+gL8AvsC+gLEAvwCxALFAv0CxAL9AvwCxQLGAv4CxQL+Av0CxgLHAv8CxgL/Av4CxwLJAgADxwIAA/8CyQIBAwADyQLKAgIDyQICAwEDmwLtAssCygLNAgMDygIDAwIDywIFA84CywIEAwUDzgLRAs8CzgIFA9EC0QLTAtIC1QIGA80CzQIGAwMDAwMGAwcDBgMHA9UCBQMEA9EC0QIEAwgD0QIIA9MC0wIIAwkD0wIJAwoD0wIKA9UCBwPVAgoD1wLYAgsD2AJUAwsD2ALZAlQD2QLaAgwD2QIMA1QD2gINAwwD2gIOAw0DDgMNAw8D2gLbAg4DDgMPAxADDgMQAxEDDgPbAhEDEQMQAxIDEQMSA1oDEQNaA9sC2wLcAhMD2wITA1oD3ALdAhMD3QIUAxMD3gLiAhUD3gIVA90C3QIVAxQDFQMWAxQDFQMXAxYDFQPiAhcD4gLjAhgD4gIYAxcDFwMYAxkDFwMZAxoDFwMaAxYDGQMbAxoDGQMYAxsDtQLXAhwD4wLkAh0D4wIdAxgDtQIeA7cCtQIcAx4DtwIfA+UCtwIeAx8D5QIgA+YC5QIfAyADIAMhA+YCIQMiA+YC5gIiA7kCIgMjA7kCuQIjA+cC5wIjAyQD5wIkA+gCJQPsAigD6gLsAiUDJQMmA+sCJQPrAuoC5ALrAiYD5AImAx0D6AIkA+kC6QIkA30D6QJ9AycD6QInA+wC7AInAygDKQPtAioD7QLuAioDKgPuAisD7gLvAisD7wLwAiwD7wIsAysD8ALxAiwD8QLyAi0D8QItAywD8gLzAi0D8wL0Ai0D9AIuAy0D9AIvAy4D9AL1AjAD9AIwAy8D9QIxAzAD9QIyAzED9QL2AjID9gL4AjID+AL5AjID+QI0AzMD+QL7AjQD/AI1AzYD+wI2AzQD+wL8AjYD/AL9AjcD/AI3AzUD/QI4AzcD/QL+AjgD/gI5AzgD/gL/AjkD/wIAAzoD/wI6AzkDAQM7AwADAAM7AzwDAAM8AzoDOwM9AzwDOwMBAz0DAQMCAz4DAQM+Az0DywLtAj8D7QIpAz8DQAMyAwgDMQMyA0ADMgP5AgkD+QIzA0ED+QJBAwkDMwNCA0EDMwM0A0IDNAM2A0MDNANDA0IDAgMDA0QDAgNEAz4DBAPLAkUDywI/A0UDQANHA0YDQANHAwgDMgMJAwgDQQNCA0gDQgNDA0kDQgNJA0gDAwMHA0oDAwNKA0QDRANKA0sDSgMHA0sDBANFA0wDBANMA00DBANNA0cDBANHAwgDRwNNA04DRwNOA0YDQQNIAwkDSANJA08DCQNIAwoDSANPAwoDCgNPA1ADCgNQAwcDBwNLA1ADUQNTA1IDUQNUA1MDUwNVA1IDUwNUA1YDUwNWA1cDWANZA1oDWANaAxMDWANcA1sDWAMTA10DWANdA1wDXANdA14DXANeA18DXANfA2EDXANhA2ADYANhA2MDYANjA2ID1wILA2QDUQNkAwsDVANRAwsDVgNUAwwDVgNlA2YDVgMMA2UDDANnA2UDDAMNA2cDDQMPA2cDVgNmA1cDDwNoA2cDDwMQA2gDEANpA2gDEANqA2kDEAMSA2oDWgNrA2wDEgNsA2oDEgNaA2wDWgNZA2sDXQMTAxQDFAMWA10DFgMaA20DFgNtA10DXgNdA20DXgNtA24DbQMaA24DGgMbA28DGgNvA24DbgNvA3ADXwNuA3ADXwNeA24DXwNwA28DYQNxA18DYwNhA3EDHAPXAnID1wJkA3IDZQNnA34DaANpA3MDaANzA38DaQN0A3MDaQNqA3QDagNsA3UDagN1A3QDGAMdA3YDGAN2AxsDGwN2A28DHAN3Ax4DHANyA3cDHgN3Ax8DHwN4AyADHwN3A3gDeAN5AyEDeAMhAyADIQN5A3oDIQN6AyIDegN7AyIDIgN7AyMDfAN9A+UDfAN+A30DZQN+A3wDZwN/A34DZwNoA38DcwN0A4ADdAOBA4ADdAN1A4EDggODAygDJQMoA4MDgwOEAyUDJQOEAyYDhAOFA4YDhAOGAyYDJgOGAx0DHQOGA3YDhgOFA3YDIwN7AyQDJAN7A30DfQN7A+UDfQN+AycDJwN+A38DcwMnA38DcwOAAycDgAOBAycDJwOCAygDJwOBA4IDKQMqA4cDKgOIA4cDKgMrA4gDiAMrA4kDKwMsA4kDiQMsA4oDLAMtA4oDLQMuA4oDLgOLA4oDLgOMA4sDLgONA4wDLgMvA44DLgOOA40DjQOOA48DjgOQA48DjgMvA5ADLwMwA5ADMAORA5ADMAMxA5EDNQOSAzYDNQM3A5IDkwOUA5UDNwOVA5IDNwOTA5UDNwM4A5YDNwOWA5MDkwOWA5cDkwOXA5QDlgOYA5cDlgM4A5gDOAOZA5gDOAM5A5oDOAOaA5kDOQM6A5oDPQObAzwDmwM+A5wDmwM9Az4DKQOdAz8DKQOHA50DkAOeA58DkAOgA54DQAOgAzEDMQOgA5EDkQOgA5ADNgOhA0MDNgOSA6EDkgOVA6EDPgNEA6IDPgOiA5wDRQM/A6MDpAOmA6UDngOkA58DngOgA6QDpAOgA6cDpAOnA6YDQAOnA6ADQANGA6cDQwOoA0kDQwOhA6gDSwOqA0QDSwOpA6oDRAOqA6IDqgOpA6sDRQOsA0wDRQOjA6wDTAOsA00DTQOsAxEETQMRBK0DTQOtA64DrwOuA7ADTQOuA68DTQOvA04DpQOmA68DpQOvA7ADpQOwA6QDpgOxA68DrwOxA04DTgOxA0YDRgOxA6cDpwOxA6YDSQOyA08DSQOoA7IDqAOzA7IDsgOzA08DqAOhA7MDTwOzAxMETwMTBFADUAMTBLQDUAO0A0sDSwO0A6kDqQO1A7QDqQO1A6sDUQO3A7YDtgO3A7gDtwO5A7gDtwNRA7kDUQNSA7kDuQO6A7gDuQNSA7oDugO7A7gDugO8A7sDugO9A7wDugO+A70DugNSA74DUgNVA74DvgO/A70DvgPAA78DvgPBA8ADvgNVA8EDVQPCA8EDVQNTA8IDUwNXA8IDwwPEA8UDWAPFA1kDWAPDA8UDWANbA8MDwwPGA8QDwwPHA8YDwwNbA8cDxwPIA8YDxwMtBMgDxwPJAy0ExwNbA8kDyQPKAy0EWwNcA8kDyQMwBMoDyQPLAzAEyQPMA8sDyQNcA8wDXANgA8wDzAPNA8sDzAPOA80DzAPPA84DzANgA88DYANiA88DzwNjA2IDZANRA9ADUQO2A9AD0QPTA9IDwQPRA9MDwQPTA8IDwQPRA9IDwQPSA8ADwgNmA9MD0wNmA9QD0wPUA9IDZgNlA9QDVwPCA2YDawPVA2wDawNZA9UDWQPFA9YDWQPWA9UDXwNvA9cDXwPXA9gDXwPYA3ED2APZA3EDcQPPA2MDcQPZA88DcgNkA9oDZAPQA9oD0gPUA9sDbAPcA3UDbAPVA9wD1QPdA9wD1QPWA90DbwN2A94D1wNvA94DcgPaA3cDdwPfA3gDdwPgA98D2gPgA3cDeAPfA3kDeQPfA+ED3wPgA+ED4QPiA3kDeQPiA3oD4gPjA3oDegPjA3sD4wPkA3sD5APlA3sD5APmA+UD5gPnA+UD2wPoA+cD5wPoA+UDfAPlA+gDfAPoA2UDZQPoA9QD1APoA9sDgQN1A+kDdQPcA+kD3APqA+kD6QPqA4ED6gPrA4ED3APdA+oD6gPsA+0D6gPtA+sD7QOCA+sD7QPuA4ID7gPvA4ID7wODA4IDgwPwA4QDhAPwA4UDhQPwA3YDdgPwA/EDdgPxA94DgQPrA4ID8gPzA4cDiAPyA4cD8gOJA/QD8gOIA4kDiQOKA/UDiQP1A/QDigOLA/UDiwP2A/UDiwP3A/YDiwP4A/cDiwOMA/gDjAP5A/gDjAONA/kDjQOPA/kDjwOQA/kDlAP6A5UDlAOXA/oDlwP7A/oDlwOYA/sDmAOZA/sDmQP8A/sDmQP9A/wDmQOaA/4DmQP+A/0DmgM6A/4DOgM8A/8DOgP/A/4DPAObA/8DmwMABP8DmwOcAwAEAAScAwEEAQScAwIEPwOdAwMEAwSdAwQEnQOHAwQEhwMFBAQEhwPzAwUE+AP5AwYEBgT5AwcE+QMLBAcEnwMLBPkDnwP5A5ADlQMMBKEDlQP6AwwE+gP7AwwEnAMIBAIEnAOiAwgEowM/AwkEPwMDBAkEBgQHBAoEpAMLBJ8D+wMNBAwEogOqAw4EqgOrAw4EogMOBAgErAOjAw8EowMJBA8EEAStAxEECgQSBBAEEAQSBK0DEgSuA60DEgQLBK4DBwQLBBIEBwQSBAoEsAOuAwsEsAMLBKQDswMMBKEDDAQNBLMDDQQTBLMDqwO1AxQEqwMUBA4EFAQVBA4EFAS1AxUErAMPBBYErAMWBBcErAMXBBEEEQQXBBgEEQQYBBAEEwQZBBoEEwQZBBsEEwQNBBoEEwQbBLQDtAMbBBwEtAMcBLUDtQMdBB4EtQMcBB0EtQMeBBUEFwQWBB8EIAQhBLgDIAQiBKUEIAS4AyIEIgS4AyMEIgQkBKUEIgQlBCQEIgQjBCUEJQQmBCQEJQQnBCYEJQQoBCcEKQQqBCsEKQQrBCwEKQQsBC0EKQQuBCoEKQSsBC4EKQQvBKwEKQQtBC8ELwQtBMoDLwTKAzAELwQxBKwELwQwBDIELwQyBDMELwQ0BDEELwQ1BDQELwQzBDUEtgM2BDcEtgO4AzgEtgM4BDYEIQQ4BLgDIQQ2BDgEIwS4A7sDIwS7AzkEuwO8AzoEuwM6BDkEIwQ6BCUEIwQ5BDoEJQQ6BDsEOgS8AzsEvAO9AzsEJQQ7BCgEvQM8BDsEvQM9BDwEvQM9BL8DvwM9BMADxAM+BMUDxAPGAz4ExgM/BD4ExgPIAz8ELAQrBD8EyAMsBD8EyAMtBEAEyANABCwELARABC0EywPNA0EEMARBBDIEMATLA0EEMgRBBEIEQQTNA0IEzQPOA0IEzgNCBEMEMgRDBDMEMgRCBEMEMwREBEUEMwRDBEQEQwREBM8DQwTPA84DMwRFBDUE0AO2A0YEtgM3BEYEOwQ8BEcERwQ8BEgEPAQ9BEgEPQRSBEgE0gNSBD0E0gM9BMADxQPdA9YDxQM+BN0DPgRJBN0DPwRJBD4E2ANKBNkD2APXA0oE2QNLBM8DzwNLBEQE0ANMBNoD0ANNBEwE0ANGBE0ETARNBE4ETAROBNoD2gNOBE8ETgRQBE8ERwRIBFEE2wNSBNIDSQRTBN0D1wNUBEoE1wPeA1QE2gNPBOAD4ANVBOEDTwRVBOADTwRQBFUEVQRWBOED4QNWBOID4gNWBFcEVwRYBOID4gNYBOMDWARZBOMD4wNZBOQDWQRaBOQDUQRbBFoEWgRbBOQD5ANbBOYD5gNbBFIESARSBFsESARbBFEE5gNSBOcD5wNSBNsD3QNcBOoD6gNcBOwD7ANcBF0E7ANdBO0DUwRdBFwEUwRcBN0DUwReBF0EXQReBO0D7QNeBO4DXgRfBO4DXwRgBO4D7gNgBO8D7wNgBIMDYARhBIMDgwNhBPADYQRiBPAD8ANiBPED8QNiBN4D3gNiBFQEYwRkBGUE8gNlBPMD8gNjBGUE8gNmBGMEYwRmBGcEZgT0A2cEZgTyA/QD9AP1A2cE9QP2A2gEaAT2A2kE9gNqBGkE9gP3A2oE9wNrBGoE9wP4A2sE/ANsBPsD/AP9A2wE/QNtBGwE/QP+A24E/QNuBG0E/wNvBP4DAAQBBG8EAARvBP8DbwQCBHAEbwQBBAIEAwQEBHEEcQQFBHIEcQQEBAUE8wNlBAUEZQRkBHIEZQRyBAUEagRrBHMEBgRrBPgD+wNsBA0EAgQIBHQEAgR0BHAECQQDBHUEAwR2BHUEAwRxBHYECgRrBAYEDgR3BAgECAR3BHQEDwQJBHgECQR1BHgEcwRrBH0EfQRrBHkEEAR5BGsEEARrBAoEDQRsBHoEDgQVBHsEDgR7BHcEFgQPBHwEDwR4BHwEfQR5BH8EfQR/BH4EGAR/BHkEGAR5BBAEGgSABBkEGgR6BIAEGgQNBHoEHgQdBIEEHgSBBBUEFQSBBHsEFgSCBIMEFgR8BIIEFgSDBB8EHwSDBIQEHwSGBIUEHwSEBIYEHwSFBBcEfgSFBIYEfgSGBH0EfgR/BIUEhQR/BBcEFwQYBH8EGQSHBBsEGQSHBIAEgASIBIcEgAR6BIgEhwSJBBsEhwSIBIkEGwSJBIoEGwSKBBwEHASKBIsEHASLBB0EHQSLBIEEggSNBIMEggSMBI0EgwSNBI4EjQSMBI4EgwSOBIQEhASOBI8EhASPBIYEkASIBJEEkASRBJIEiQSIBJAEiQSQBIoEigSQBJMEkASSBJQEkASUBJMEigSTBJUEkwSUBJUEigSVBIsEjASWBJcEjgSMBJcEjgSXBJgEjgSYBI8EmQSRBJoEkgSRBJkEkgSZBJsElASSBJsElASbBJwElAScBJUElgSdBJ4ElgSeBJ8ElwSWBJ8ElwSfBJgEoASaBKEEmQSaBKAEmwSZBKAEmwSgBKIEmwSiBKMEmwSjBJwEpASlBKYEnQSkBKYEnQSmBKcEpgSlBKcEngSdBKcEpwSlBCQEpwQkBKgEngSnBKgEnwSeBKgEqAQkBCYEqAQmBJ8EnwQmBKkEnwSpBJgEqgShBKsEqgSrBC4EqgQuBKwEqgSsBK0EoASqBK0EoAShBKoErQSsBDEErQQxBKIEoAStBKIEogQxBDQEogQ0BK4EogSuBKMEIASvBCEEIASlBK8EpASvBKUEJgSwBCcEJgSwBKkEJwSwBLEEJwSxBCgEKgQrBLIEKgQuBLIELgSrBLIENAQ1BLMENASzBK4ENgS0BDcENgQhBLQEIQSvBLQEsASxBLUEtQSxBLYEOwS2BLEEOwSxBCgEKwSyBD8ERQREBLcERQS3BDUENQS3BLMERgS5BLgERgQ3BLkENwS6BLkENwS0BLoEuQS6BLsEuQS7BLgERwS2BDsEPwSyBEkE2QNKBLwE2QO8BEsESwS8BL0ERARLBL0ERAS9BLcERgS4BE0EuAS+BE0ETQS+BE4ETgS+BFAEuAS/BL4EuAS7BL8EvgS/BMAEvgTABFAEtQS2BMEEwQS2BMIEUQTCBLYEUQS2BEcESQTDBFMESQSyBMMESgRUBMQESgTEBLwEUATFBFUEUATABMUExQRXBMYExQTGBFUEVQTGBFYEVgTGBFcEWATHBFkExwTIBFkEwQTCBMgEyATCBFkEWQTCBFoEWgTCBFEEUwTJBF4EUwTDBMkEwwTKBMkEyQTKBF4EXgTKBF8EygTLBF8EXwTLBGAEywRhBGAEYQTMBGIEzATNBFQEzARUBGIEVATNBMQEzgTPBAQFzgQEBWQEYwTOBGQEYwRnBM4EzgRnBM8EZwT1A9AE9QNoBNEE9QPRBNAEaATSBNEEaARpBNMEaATTBNIE0wTVBNQE0wRpBNUEaQRqBNUE1gTXBGwEbQTWBGwEbQRuBNgEbQTYBNYE2ARuBNkEbgT+A9kE/gNvBNoEbwTbBNoEbwRwBNsE3ARkBAQF3ARxBGQEcQRyBGQE1QTdBNQEcwTdBNUEcwTVBGoEdATeBHAEcATeBNsEdQR2BN8E4AThBN8EdgTgBN8EdgRxBOAEcQTcBOAE3AThBOAEbATXBHoE3gR0BOIEdAR3BOIEeAR1BOMEdQTfBOMEcwTkBN0EewTiBHcEfAR4BOUEeATjBOUEfQTkBHMEgQSLBHsEewSLBOIEggR8BOYEfATlBOYEhgTnBOQEhgTkBH0EegTXBIgEjASCBOYE5wToBOQE5wTpBOgEjwTpBOcEjwTnBIYEiATXBJEEiwSVBOIElgSMBOYE6QTtBOgE6QTqBO0EmATqBOkEmATpBI8EkQTrBJoEkQTXBOsElQTzBOIElQScBPMEnQSWBOwElgTmBOwE6gTuBO0EmATuBOoEmgTrBKEEnASjBPMEpASdBOwE7gTvBO0EqQTvBO4EqQTuBJgEowSuBPMErwSkBPAEpATsBPAEsATvBKkEoQTrBMMEqwTDBLIEqwShBMMErgSzBPMEtASvBPEErwTwBPEEtQTvBLAEtwTyBLMEswTyBPMEtATxBLoE8QT0BLoEugT0BLsEvAT1BL0EtwS9BPIEuwT2BL8EuwT0BPYE9gTABL8EwQT3BLUEtQT3BO8E7wT3BPgExAT5BLwEvAT5BPUEwAT6BMUEwAT2BPoE+gT7BMUExQT7BFcEVwT7BFgEWAT7BMcE+wT8BMcE/AT4BPcE/AT3BMcExwT3BMgEyAT3BMEEwwT9BMoEwwT+BP0EwwTrBP4E/QT/BAAF/QT+BP8E/QQABcoEygQABcsEAAVhBMsEYQQBBcwEAQXNBMwExATNBPkEAgUDBQQFAgXPBDAFAgUEBc8EzwRnBAUFzwQFBTAFZwTQBAUF0QQGBdAE0QQHBQYF0QTSBAcF0gTTBAcF0wTUBAcF1gQIBdcE1gTYBAgF2QQJBQgF2ATZBAgF/gPaBNkE2gTbBAoFCgXbBAsF3AQEBQwFAwUMBQQFBwUOBQ0FBwXUBA4F2wQ8BQsF2wTeBDwFDwUQBd8E4QQPBd8E4QTcBA8F3AQMBQ8F3gQRBRIF3gTiBBEF3gQSBTwF4wTfBBMF3wQQBRMF4gQUBREF5QTjBBUF4wQTBRUF3QTkBNQE5gTlBBYF5QQVBRYF5gQWBRcF5AToBNQE4gREBRQF7ATmBBcF6ATtBNQE6wTXBAgF7AQXBRgF4gTzBEQF7AQYBRkFDgXUBBwFHAXUBPgE7QT4BNQE7QTvBPgE6wQIBRoFCAUjBRoF8ATsBBsF7AQZBRsF8AQdBfEE8AQbBR0F8gQeBfME8wQeBUQF8QQfBfQE8QQdBR8FvQQgBSEFvQT1BCAF8gS9BB4FHgW9BCEF9AQiBfYE9AQfBSIF9QQkBSAF9QT5BCQFIgUlBfYE9gQlBSYF9gQnBfoE9gQmBScFJwX7BPoE+wQoBfwEKAUpBfwEHAX4BCkFKQX4BPwE6wQqBf4E6wQaBSoFGgUrBSoFKgX+BCsF/gQrBf8E/wQrBSwF/wQsBQAFGgUsBSsFGgUjBSwFLAVPBQAFTwUBBQAFAAUBBWEEAQUtBc0EzQQtBfkELQUkBfkEAgUuBQMFAgUvBS4FLwUCBTAF0AQGBTEFBgUyBTEFBgUHBTIFCQUzBTQFCQU0BQgFCQXZBDUFCQU1BTMF2QTaBDUF2gQKBTYFCgU3BTYFNwULBTgFNwUKBQsFDAUDBTkFDQU7BToFDQUOBTsFDQU6BQcFBwU6BTIFMgU6BTsFCwU8BTgFPQVYBRAFDwU9BRAFDwUMBT0FDAU5BT0FEgURBT4FEgU+BTwFEAVYBT8FEAU/BRMFEQUUBUAFEQVABT4FEwU/BUEFFQUTBUEFFQVBBRYFFwUWBUIFFgVBBUIFHAU7BQ4FCAU0BUMFFwVCBUUFCAVDBSMFFAVEBUAFFwVFBRgFGAVFBRkFGQVFBUYFGQVGBRsFHAVHBTsFGwVGBWAFGwVgBR0FSAVEBR4FHQVgBUkFHwUdBUkFIQUgBWMFHgUhBUgFIgUfBUoFHwVJBUoFIAVlBWMFIAUkBWUFIgVLBSUFIgVKBUsFSwVMBSUFJQVMBSYFJgVMBScFJwVNBfsE+wRNBSgFTQVHBSgFKAVHBSkFKQVHBRwFIwVOBSwFIwVDBU4FTgVPBSwFAQVQBS0FLQVQBSQFUAVuBSQFJAVuBWUFLgVRBQMFMAUFBVIFBQXQBFIF0AQxBVMFMQUyBVQFMwU1BVUFVQU1BXMFNQXaBFYFNQVWBXMF2gR0BVYF2gQ2BXQFNgU3BXQFNwU4BXYFOQUDBVcFAwVRBVcFOwVUBTIFOAU8BXgFOAV4BXYFPQVXBVgFPQU5BVcFPgVZBTwFPAVZBXgFWAVaBT8FMwVVBVsFPgVABVwFPgVcBVkFPwVaBUEFQQVdBUIFOwVeBVQFNAUzBUMFMwVbBUMFQAVEBVwFQgVdBUUFRwVeBTsFRAV/BVwFRQVdBV8FRQVfBUYFYQV/BUgFSAV/BUQFYAViBUkFSAUhBWEFSgVJBWQFSQViBWQFSgVmBUsFSgVkBWYFZgVnBUsFSwVnBUwFTAVnBWgFTAVoBScFJwVpBU0FaQVeBU0FTQVeBUcFQwVqBU4FQwVbBWoFagVrBU4FTgVrBU8FTwVrBWwFbAUBBU8FAQVtBVAFbQVuBVAFLgVvBVEFLgUvBW8FLwWkBW8FLwUwBaQFMAVSBaQFUgXQBHAF0ARTBXAFUwUxBXEFUwVxBXAFMQV7BXEFMQVUBXsFVQVzBXIFdAU3BXUFNwV2BXUFVwVRBXcFVwV3BVgFWQV5BXgFWAWQBVoFWAV3BZAFVAVeBXsFWwVVBXIFWQVcBXoFWQV6BXkFegVcBX8FQQVaBV0FXQVaBV8FegV/BXwFWwVyBX0FXgV+BXsFRgVfBZgFRgWYBWAFYQWABX8FfAV/BYAFYAWYBWIFgQVjBYIFIQVjBYEFIQWBBWEFYQWBBYAFZAViBYMFYwWbBYIFYwVlBZsFZAWDBWYFaAWEBScFhAWFBScFJwWFBWkFhQV+BV4FhQVeBWkFWwWGBWoFWwV9BYYFhgWHBWoFagWHBWsFawWHBWwFbAWIBQEFiAVtBQEFbQWiBW4FZQVuBaIFZQWiBZsFbwWjBVEFbwWJBaMFiQVvBaQFcQV7BYoFcgWLBYwFcgVzBYsFVgV0BY0FdAV1BY0FdQV2BY4FdwVRBY8FUQWjBY8FdgWsBY4FdgV4BawFdwWPBZAFeQWRBXgFeAWRBawFegWTBZIFegWSBXkFeQWSBZEFWgWQBV8FcgWMBX0FfAWTBXoFXwWQBZUFfQWMBZYFewV+BYoFigV+BZQFfAWXBZMFXwWVBZgFfAWABZcFmAWZBWIFgQWCBbQFYgWZBYMFfQWWBZoFggWbBbQFgwWcBWYFnAWdBWYFZgWdBWcFZwWdBZ4FZwWeBWgFngWEBWgFhAV+BYUFfQWaBYYFhgWfBYcFhwWfBWwFiAWgBW0FbQWgBaEFoQWiBW0FowWJBaQFcAVxBaUFcQWmBaUFcQWKBaYFiwWnBdMFiwXTBagFiwWoBYwFiwVzBacFcwVWBakFVgWqBakFVgWNBaoFjQV1BaoFqgWOBcwFqgV1BY4FjwWjBasFqAXTBYwFjgWsBcwFkQWtBawFkAWPBa4FjwWrBa4FkgWTBa0FkgWtBZEFjAXTBa8FlAWmBYoFkAWuBZUFlAWwBaYFjAWvBZYFmAWVBbEFgAWyBZcFmQWYBbMFmAWxBbMFgQW0BbIFgAWBBbIFgwWZBbUFmQWzBbUFlgWvBZoFtAWbBbwFgwW2BZwFgwW1BbYFtgW3BZwFnAW3BZ0FnQW3BZ4FngW4BYQFuAW5BYQFhAW5BX4FfgW5BZQFlAW5BbAFmgW6BYYFmgWvBboFugW7BYYFhgW7BZ8FuwWIBZ8FnwWIBWwFoAW8BaEFoQW8BaIFmwWiBbwFowW+Bb0FowWkBb4FpAVSBb4FcAXpBVIFcAWlBb8FcAW/BekFpQXABb8FpQWmBcAFpgXBBcAFwAXBBcIFwAXCBb8FwQXDBcIFwQWmBcMFxAXFBcYFxAXTBccFxAXHBcgFxAXIBcUFxwWnBcgFxwXTBacFpwVzBcgFcwXJBcgFcwWpBckFqQXKBckFqQXLBcoFqQXMBcsFqQWqBcwFqwWjBc0FowW9Bc0FywXMBc4FzgXMBawFqwXNBc8FzgWsBfkFrAWtBfkFrgWrBdAFqwXPBdAFrQXRBfkFrQWTBdEFxAXSBdMFxAXGBdIFlQWuBdQFrgXQBdQF0gXGBdUF0gWvBdMFlwXWBZMFkwXWBdEFpgWwBdcFpgXXBcMFlQXUBbEF1gWyBdgFsgXWBZcFswWxBdkF2gXYBbIF2gWyBbQFtQWzBdsFswXZBdsF0gXVBdwF2gW0Bd0F3QW0BbwFtQXbBbYF2wXeBbYFtgXeBbcFtwXeBZ4F2wWeBd4FCwa4BZ4FuAXfBbkFuQXfBbAFsAXfBeAFsAXgBdcF0gXhBa8F0gXcBeEFrwXhBeIFrwXiBboFugXiBbsF4gXjBbsFuwXjBYgF4wXkBYgF5AXlBYgFiAXlBaAFoAXlBbwF3QW8BeUF5gXnBb0FvgXmBb0FvgVSBeYF5gVSBegFUgXpBegF6QW/BeoFvwXCBeoFwgXrBeoFwgXsBesFwgXDBe0FwgXtBewF7AXtBe4F7AXuBesF7gX8BesF7gXtBfwF8AUhBu8F8AXFBSEG8AXxBcUFxQXxBcYFxQXIBSEGyAXJBSIGyQXyBSIGyQXKBfMFyQXzBfIFygX0BfMFygX1BfQFygXLBfUFvQXnBfYFvQX2Bc0F8QXwBcYFzgX3BcsFywX3BfUF9QX3BfgF9QX4BfQFzQX2Bc8FzgX5BfcF9wX5BfgF0AXPBfoF+QXRBf4FwwX7Be0F7QX7BfwF7wX9BfAF8AX9BcYF+wUHBvwF7wX/Bf0F0QUABv4F0QXWBQAG1AXQBQEG0AX6BQEG1wX7BcMF/QXVBcYFsQXUBQIG1AUBBgIG1gUFBgAG1gXYBQUGAgYDBrEFsQUDBtkFBAYFBtgFBAbYBdoF2QUDBgYG2QUGBtsF/QXcBdUF3QUJBggG3QUIBtoF2gUIBgQG2wUKBp4F2wUGBgoGCgYLBp4FCwYMBrgFuAUMBt8FDAYNBt8F3wUNBuAF4AUNBtcF1wUNBg4G1wUOBvsF/wUPBv0F/QUPBhAG3AURBuEF3AUQBhEG3AX9BRAGEQYSBuEF4QUSBuIFEgZJBuIF4gVJBuMF4wUTBuQFEwYJBhQGEwYUBuQF5AUUBuUF5QUUBt0F3QUUBgkG5gUVBucF5gXoBRUGFQboBRYG6AXpBRYG6wUXBuoF6gUXBhgGFwYZBhgGFwYaBhkGFwbrBRoG6wX8BRsG6wUbBhoGGgYwBhkGGgYbBjAGHAYfBh4GHAYgBh8G7wUfBiAG7wUhBh8GHwYhBh4GIgbyBSMG8gUkBiMG8gXzBSQGJAb0BWEGJAbzBfQF5wUlBvYF5wUVBiUG7wUgBiYGIAYcBiYG9AVkBmEG9AX4BWQG9gUnBs8FJQYnBvYF+QUoBvgF+AUoBmQGzwUpBioGzwUqBvoFzwUnBikG+QX+BSgG/AUrBhsGGwYrBjAGHAYsBiYG/AUHBisGHAYdBi0GHAYtBiwGLAYuBiYG7wUmBi4G+gUqBi8G+gUvBgEGKwY4BjAG/wXvBS4G/gUABnMGAQYxBjIGAQYyBgIGAQYvBjEGMwZzBgAGMwYABgUGAgY0BgMGAgYyBjQGNQZ3BjYGBAY1BgUGMwYFBjUGMwY1BjYGAwY3BgYGAwY0BjcGLAYtBjkGCAZLBncGCAYJBksGBAYIBjUGNQYIBncGBgY6BgoGBgY7BjoGBgY3BjsGOgY7BjwGOgY8BgoGCgY8BgsGPAYMBgsGDAY9Bg0GDQY9Bj4GDQY+Bg4GPgY/BkAGPgY9Bj8GPgZABg4GDgZABvsF+wVABgcGBwZABkEGBwZBBisGQAY/BkEGKwZBBkIGKwZCBjgGLAY5BkMGLAZDBkQG/wVFBg8G/wVGBkUG/wUuBkYGLgZEBkYGLgYsBkQGRQZIBkcGRQZGBkgGRQZHBg8GDwYQBkcGEAZHBkgGEAZIBhEGSAYSBhEG4wVKBhMGSgZLBgkGSgYJBhMGFQYWBkwGFgbpBU0G6gVOBukF6gUYBk4GGQZPBhgGGAZPBlAGGAZQBk4GGQYwBnAGGQZwBk8GTwZwBlEGTwZRBlAGUQZSBlAGUQZTBlIGUQZwBlMGUwZUBlIGVQZXBlYGVwZuBlgGVwZYBlkGVwZZBlYGWAZuBloGHQZYBloGHQYcBh4GHQYeBlgGWAYeBlkGHgYhBlsGHgZbBlkGIQbIBVwGIQZcBlsGyAUiBlwGIgZdBlwGIgYjBl4GIgZeBl0GIwZfBl4GIwZgBl8GIwZhBmAGIwYkBmEGFQZMBiUGHQZaBm4GYgZhBmQGYAZhBmIGYAZiBmMGYAZjBl8GJQZlBicGYgZkBmYGYgZmBmMGZAZnBmYGZAYoBmcGKQZoBioGZwZpBmYGZwb+BWkGKAb+BWcGUwZqBlQGVQaYBmsGaQb+BWwGUwZwBm0GUwZtBmoGHQZuBi0GVwYtBm4GKgZoBm8GKgZvBi8GVwZxBi0GVwZVBnEGbAb+BXMGMAY4BnoGMAZ6BnAGcAZ6Bm0GawaYBnIGVQZrBnEGMQZ0BjIGLwZvBjEGNAYyBnUGMgZ0BnUGdgZ4BjYGdgY2BncGMwY2BngGNAZ1BnkGNAZ5BjcGawZyBnsGOQYtBnEGfAZ3BksGdgZ3BnwGOwZ9BjwGNwZ9BjsGNwZ5Bn0GfQZ+BjwGfga2BjwGPAa2BgwGtgZ/BgwGDAZ/Bj0GPQZ/Bj8GPwZ/BoAGPwaABkEGgAaBBoIGgAZ/BoEGgAaCBkEGQQaCBkIGQgaCBjgGOAaCBoEGOAaBBnoGegaBBoMGbQaDBoQGbQZ6BoMGbQaEBoUGbQaFBmoGawZ7BoYGawaGBocGcQaHBogGcQZrBocGcQaIBokGOQaKBkMGOQaJBooGOQZxBokGigaMBosGigaJBowGigaLBkMGQwaLBkQGRAaLBowGRAaMBkYGRgaMBkgGjAaNBkgGSAaNBhIGEgaNBkkGSQaOBuMFjgaPBpAGjgaQBuMF4wWQBkoGSgaQBksGfAZLBpAGfAaQBo8GFgaRBkwGFgZNBpEGTQaSBpEGTQbpBZMGTQaTBpIGUgaUBlAGUgZUBpQGlAZUBpUGlAaVBpYGlAaWBpcGlwaWBpgGVQaXBpgGVQaZBpcGVQZWBpkGVgZZBpkGXAZdBpoGXQabBpoGXQZeBpsGXgZfBpsGTAacBiUGTAaRBpwGmwaeBp0GYwaeBl8GXwaeBpsGJwZlBp8GJQacBmUGnQahBqIGnQaiBqAGoQZmBqIGYwZmBqEGYwahBp4GngahBp0GKQajBmgGKQYnBqMGJwafBqMGogZmBqQGZgZpBqQGbAalBmkGlgZyBpgGVAawBrEGVAaxBpUGlQaxBpYGlgamBnIGpQZsBqcGagawBlQGsQamBpYGcwanBmwGMQaoBnQGMQZvBqgGqQZ4Bq4GMwZ4BqkGMwapBnMGcwapBqcGdAaoBqoGdAaqBnUGqwbhBqwGqwasBq0GdgatBqwGdgasBngGrAauBngGrAbhBq4GdQavBnkGdQaqBq8GpgayBnIGcgayBnsGqwatBrMGswatBnwGfAatBnYGeQa0Bn0GeQavBrQGrwa1BrQGtAa1Bn0GfQa1Bn4GtQa2Bn4Gfwa3BoEGtwa4BoEGgQa4BoMGgwa4BrkGgwa5BoQGuQa6BrsGuQa4BroGuQa7BoQGhAaFBrsGhQa7BmoGaga7BroGaga6BrAGsAa6BrEGsQa6BqYGpga6BrwGpga8BrIGsga8Br0Gewa+BoYGewa9Br4GewayBr0GvgbABr8Gvga9BsAGvga/BoYGhgaHBr8Ghwa/BsAGhwbABogGwAbBBogGiAbBBokGiQbBBowGwQbCBowGjAbCBo0GjQbDBkkGwwbEBsUGwwbFBkkGSQbFBo4GswbFBsQGswaPBsUGxQaPBo4GfAaPBrMGkgbGBpEGkgaTBsYGxgaTBscGkwbpBcgGkwbIBscG6QVOBsgGTgZQBskGUAaUBsoGUAbKBskGlAaXBvIGlwaZBssGlwbLBvIGmQZZBssGWQZbBswGXAbNBlsGXAb2Bs0GXAaaBvYG9gaaBpsGkQbOBpwGkQbGBs4GzwbQBvYGnQbPBpsGmwbPBvYGZQbRBp8GZQacBtEGnAbSBtEGzgbSBpwGnQagBtMGnQbTBs8GzwbTBtAGoAbUBtMGoAaiBtQGowbVBmgGnwbWBqMGnwbRBtYGogbXBtQGogakBtcG1AbXBtMGpAbYBtcGpAZpBtgGpQbYBmkGaAbVBm8GpQanBtgGbwbVBtkGqAZvBtoGbwbZBtoGqQauBuMGqAbbBqoGqAbcBtsG2gbcBqgG2wbcBt0G2wbdBqoG3gbfBg0H3gbgBt8GqwbgBt4GqwbeBuEG3gbiBuEG3gYNB+IG4QbjBq4G4QbiBuMGqgbkBq8GqgbdBuQG4AblBt8GswblBuAGswbgBqsGrwbmBrUGrwbkBuYG5gbkBucG5gbnBrUGtQbnBrYG5wboBrYG6AbpBrYGtgbpBn8G6Qa3Bn8GuAbqBroG6gbrBroGugbrBrwGvAbrBr0G6wbABr0GwQbsBsIGwgbtBo0G7QbuBo0GjQbuBsMGwwbuBu8G7gblBu8G7wblBsQG7wbEBsMGswbEBuUGxgbHBvAGxwbIBvAGyAbxBvAGyAZOBvEGygaUBvIGywZZBswGzAZbBvMGWwb0BvMGWwb1BvQGWwbNBvUG9QbNBvYGxgb3Bs4GxgbwBvcG+Ab5BvUG+Ab2BtAG9gb4BvUG0gb6BtEG0gbOBvoGzgb7BvoG9wb7Bs4G+AbQBvwG+Ab8BvkG0Ab9BvwG0AbTBv0Gowb+BtUG/gbWBv8G/gajBtYG1gbRBgAH1gYAB/8G0Qb6BgAH0wYBB/0G/QYBB/wG0wYxBwEH0wbXBgIH0wYCBzEH1wYEBwIH1wbYBgQH2QbVBv4G2Qb+BgMH2AanBgQHpwYFBwQH2QYGB9oG2QYDBwYHBgcHB9oGqQY3BwUHqQbjBjcHpwapBgUH2gYHB9wG3AYIB90G3AYJBwgH3AYHBwkHCAcJBwoHCAcKB90GCwcMBz8HCwffBgwHCwcNB98GCwcOBw0HDQcPB+IGDQcOBw8H4gY3B+MG4gYPBzcH3QYQB+QG3QYKBxAHDAcRBz8HDAflBhEHDAffBuUG5AYSB+cG5AYQBxIHEAcTBxIHEgcTB+cG5wYTB+gGEwcUB+gGFAfpBugG6QbqBrcGtwbqBrgG6wYVB8AGFQfsBsAGwAbsBsEG7AYWB8IGFgcXB8IGwgYXB+0G7QYXBxgHFwcRBxgHGAcRBxkHGAcZB+0G7QYZB+4G7gYZB+UGEQflBhkH8QYaB/AG8QYbBxoH8QZOBhsHTgYcBxsHTgbJBhwHywbMBh0HzAYeBx0HzAYfBx4HzAbzBh8HHwcgBx4HHwchByAHHwfzBiEH8wYiByEH8wb0BiIH9Ab1BiIH8AYjB/cG8AYaByMHIQclByQHIQciByUHIgcmByUHJgf1BvkGIgf1BiYH+wYnB/oG+wb3BicH9wYoBycH9wYjBykH9wYpBygHJQcqByQHJQcrBywHJQcsByoHJgf5BisHJgcrByUH+QYtBysH+Qb8Bi0H/gb/BjIH/wYABy4HAAf6Bi8HAAcvBy4H+gYnBy8H/AYwBy0HLQcsBysHLQcwBywH/AYBBzAH/gYyBzMHBQc0BwQH/gYzBwMHAwc1BwYHBgc1BwcHAwczBzUHNgc0BwUHNgcFBzcHBwc4BwkHCQc5BwoHCQc6BzkHCQc4BzoHOQc6BzsHOQc7BwoHPAc9Bz4HPgdABz8HPgdBB0AHPgc9B0EHCwc/B0AHCwdABw4HQAdCBw4HQAdBB0IHDgduBw8HDgdCB24HNgc3Bw8HNgcPB24HCgdDBxAHCgc7B0MHPAdFB0QHRQcRB0QHRQc/BxEHPgc/B0UHPgdFBzwHEAdGBxMHEAdDB0YHQwdHB0YHRgdHBxMHEwdHBxQHRwfpBhQH6QaEB+oGhAfrBuoGFQdIB+wGSAdJB+wGSQdKB+wG7AZKBxYHFgdKB0sHRAdLB0oHFgdLBxcHFwdLBxEHRAcRB0sHGwdMBxoHGwdNB0wHGwccB00HTgdPB00HHAdOB00HHAfJBk4HTgdQB08HTgfJBlAHyQbKBlAHywZRB/IGywZSB1EHywYdB1MHywZTB1IHUwcdB1QHHQceB1QHHgdVB1QHHgdWB1UHHgcgB1YHIAchB1YHGgdXByMHGgdMB1cHTAdYB1cHTQdYB0wHVAdVB1kHWQdVB1oHVQdWB1oHJAdaB1YHJAdWByEHKQdbBygHKQcjB1sHIwdXB1sHVwdcB1sHWAdcB1cHWgddB1kHWgdeB10HXgdfB10HJAdfB14HJAcqB18HJAdeB1oHKgdgB18HKgcsB2AH/wZhB6YH/wamBzIH/wYuB2IH/wZiB2EHLgcvB2IHLwcnB2MHLwdjB2IHJwcoB2MHKAdbB2MHXwdkB10HLAdlB2AHYAdkB18HYAdlB2QHLAcwB2UHMAcBB2YHMAdmB2UHAQdnB2YHAQcxB2cHMQcCB2gHMQdoB2cHaAcEB2kHaAcCBwQHBAc0B2kHMwemB2oHMgemBzMHNAdrB2kHNQczB2wHMwdqB2wHNgduB20HbQdrBzQHbQc0BzYHNQdsBwcHBwfnBzgHBwdsB+cHOAdvBzoHOAfnB28HOgdwBzsHOgdxB3AHOgdvB3EHOwdwB3IHcAdxB3MHcAdzB3QHcAd0B3IHdQd2B3cHdwd2B3gHdwd4B3kHdwd5B3oHPAd6B3kHPAd5Bz0HeQd7Bz0HeQd4B3sHPQd8B0EHPQd7B3wHQQd8B0IHQgd8B24HOwd9B0MHcgd+BzsHOwd+B30HdAd+B3IHdQeAB38Hdwd6B4AHdweAB3UHRAeAB3oHRAd6BzwHQwd9B0cHfQeBB0cHRweBB+kGfgeBB30HfgeCB4EHgQeCB+kGggeDB+kGgweEB+kGhAeFB+sG6waFBxUHhQeGBxUHhgeHBxUHhweIBxUHFQeIB0gHSAeIB4kHfweJB4gHSAeJB0kHSQeJB4oHgAeKB4kHgAeJB38HSQeKB0oHSgeKB0QHRAeKB4AHTweLB00HTweMB4sHTwdQB4wHUAfKBowHygaNB4wHjQePB44HjQfKBo8HygbyBo8HjweQB44HjwfyBpAHkAfyBpEH8gaSB5EH8gZRB5IHUQeTB5IHUQdSB5MHUgdTB5MHUwdUB5MHTQeUB1gHTQeLB5QHiweVB5QHiweMB5UHjAeWB5UHjAeXB5YHjAeNB5cHmAeZB5AHkQeYB5AHkQeaB5gHkgeaB5EHkgebB5oHkgeTB5sHWQebB5MHWQeTB1QHWwdcB5wHXAdYB5wHWAedB5wHWAeUB50HlAeeB50HlAeVB54HlQefB54HlgefB5UHlgeXB58HmAegB5kHmgegB5gHmgehB6AHmgeiB6EHmweiB5oHmwejB6IHogejB6QHWQekB6MHWQejB5sHWQelB6QHWQddB6UHYQdiB6cHYgeoB6cHYgdjB6gHWwepB2MHWwecB6oHWweqB6kHnQeqB5wHpAerB6IHpQddB6wHpQerB6QHpQesB6sHXQdkB6wHZAdlB6wHZQfiB6wHZQdmB+IHZgdnB60HZwdoB60HaAdpB60HrQdpB64HrgdpB2sHagemB68HbAdqB7AHagevB7AHsQduB7IHbQduB7EHbQexB64HrgdrB20HbAewB+cH5wezB28HbwezB3EHcQezB3MHdAdzB7QHcwe1B7QHcwezB7UHdAe0B7YHtAe1B7cHtAe3B7gHtAe4B7YHuAe3B7kHuAe5B7oHvQe+B78Hvwe+B8AHvwfAB8EHvwfBB8gHdQfIB8EHdQfBB3YHwQfCB3YHwQfAB8IHdgfDB3gHdgfCB8MHeAfDB3sHewfDB3wHfAeyB24HfAfDB7IHdAfEB34HdAe2B8QHtgfFB8QHuAfFB7YHugfFB7gHugfGB8UHxwf0B7wHuwfHB7wHvQfHB7sHvQfIB8cHxwfIB8kHvwfIB70HfwfJB8gHfwfIB3UHfgfEB4IHggfEB4MHgwfEB8oHxAfFB8oHgwfKB4QHxQfLB8oHygfLB4QHxQfGB8sHywfGB8wHywfMB4QHzAfGB/IHhAfMB4UHzAfyB/MHzAfzB/QHzAf0B80HzAfNB4UHxwfNB/QHhQfNB4YHxwfOB80HzQfOB4YHhgfOB4cHhwfOB8kHyQfOB8cHhwfJB4gHiAfJB38HjQeOB88HjgfQB88HjgeQB9AHjQfRB5cHjQfPB9EHzwfQB9EH0AeZB9EH0AeQB5kHngefB9IHnwfTB9IHnweXB9MHlwfUB9MHlwfVB9QHlwfRB9UH1QfWB9QH1QfXB9YH0QfXB9UH0QeZB9cH1wfYB9YHmQfYB9cHmQegB9gHoAfZB9gHoAehB9kHoQeiB9kHYQfaB6YHYQenB9oHpwfbB9oHpweoB9sHqAdjB6kHqQeqB9wHqgedB9wHnQeeB9wHngfSB90HngfdB9wH0wfdB9IH1AfdB9MH1AfeB90H1gfeB9QH1gffB94H2AffB9YH2AfZB+AH2AfgB98HogfgB9kHogerB+EHogfhB+AHqwesB+EHrAfiB+EH4gdmB+MHZgfkB+MHZgetB+QHrQflB+QHpgfaB68HrQeuB+UHsAevB+YH5gfnB7AHsQeyB+gHswf/B7UHtQf/B7cHtwf/B7kHuge5B+kHuQfqB+kHuQf/B+oHugfpB+sH6QfsB+sH6QftB+wH6QfqB+0H7AfuB+sH7Ae8B+4H7AfvB7wH7AfwB+8H7AftB/AHuwe8B+8HuwfvB70HvQfvB74H7wfxB74H7wfwB/EHvgfxB8AHwAfxB8IHwgfxB8MHwwfoB7IHxge6B+sH6wfyB8YH6wfzB/IH6wfuB/MH7gf0B/MH7ge8B/QH2wf2B/UH2gfbB/UH2weoB/YHqQfcB6gH3AfdB/cH3QfeB/cH3gffB/cH3wfgB/cH4AfhB/cH4QfiBwYI4gcHCAYI4gfjBwcI4wfkB/gH5Qf5B+QH5Af5B/gH5Qf6B/kHrwfaB/UHrgf6B+UHrwf1B/sHrwf7B+YH+wf8B+YH5gf8B+cH/QfoB/4HsQfoB/0HsQf9B64Hrgf9B/oH5wf/B7MH5wf8B/8H6gf/BwAI6gcACO0H7QcACPAH8AcACPEHwwf+B+gH9gcBCAII9gcCCPUH9geoBwMI9gcDCAEIqAfcBwMI9wfhBwUI4QcGCAUIBwjjBwgI4wf4BwgI+Qf6B/gH9QcCCAkI9QcJCPsH/Af7BwoI+wcJCAoICwj+BwwI/Qf+BwsI/QcLCPoHAAg5CPEH8Qc5CMMHwwc5CP4HAQgWCAIIAQgDCA0IAwgOCA0IAwjcBw4IBggHCBkIBwgICA8IBwgPCBkICAgQCA8ICAj4BxAI+Af6BxAI+gcRCBAIAggWCBIIAggSCAkICggJCBMICQgSCBMICwgUCBUICwgMCBQI+gcLCBEIEQgLCBUICggTCPwH/AcbCP8H/AcTCBsI/wc5CAAIOQgUCP4H/gcUCAwIAQgNCBYIFggNCBcIDQgYCBcIDQgOCBgI3Af3Bw4I9wcECA4IEwgSCBoIGggbCBMIFQgUCBwIOQgcCBQIFggXCCAIFwgYCCAIBQgGCB0IBggeCB0IBggZCB4IGQgPCB8IGQgfCB4IDwghCB8IDwgQCCEIFgggCCIIEAgqCCEIEggWCCIIEAgRCCoIEggiCBoIIggjCBoIGggjCBsIFQgkCCoIFQgcCCQIEQgVCCoIGwg5CP8HGwgjCDkIGAglCCwIGAgsCCAIGAgOCCYIGAgmCCUIHQgeCC8IHggfCCcIHggnCC8IHwgoCCcIHwghCCgIIAgsCCkIIAgpCCIIIQgqCCgIIggrCCMIIggpCCsIOQg7CBwIJAgcCDsIJQgmCC0IJggECC0IJggOCAQIBQgdCC4IHQgvCC4IKQgsCDAIKAgqCDEIKwgpCDIIKQgwCDIIJAgxCCoIKwg5CCMIKwgyCDkIJQgzCCwIJQgtCDMIMwgtCDQILQgECDQIBAj3BwUILggvCDUILwgnCDYILwg2CDUINggoCDcINggnCCgILAgzCDAIKAgxCDcIMggwCDgIOAg5CDIIJAg7CDoIOggxCCQIMwg0CDwIPAg0CD0INAgECD0IBAgFCE4INgg3CD4INwg/CD4IMwg8CEAINwgxCD8IMAgzCEAIMAhBCDgIMAhACEEIQQhACEIIQQhCCDgIOgg7CEoIOgg/CDEIOQg4CEIIOQhCCFsIOwg5CEoIPQhDCEYIPAg9CEYIPQgECEQIPQhECEMIBAhOCEQILgg1CEUINQg2CEUIRQg2CD4IPghLCEUIPgg/CEsIPAhGCEAIQAhGCEcIQAhICEIIQAhHCEgIOghKCEkIOghJCD8ISQhLCD8IQwhMCEYIQwhECE0IRAhOCE0IBQguCE8ILghFCFAIUAhFCEsIRghMCFIIRghSCEcIUAhTCFEIUAhLCFMISAhHCFQIRwhSCFQISQhKCF0IUwhLCEkISAhbCEIISAhUCFsIOQhdCEoIQwhVCEwIQwhNCFUITQhWCFUITQhOCFYILghXCE8ILghQCFcIUQhYCFAIUAhYCFcIUwhZCFEIUQhZCFgIVAhSCFoIWghbCFQISQhdCFwISQhcCFMIUwhcCFkIVQhiCEwIVgheCGIIVQhWCGIIVghOCF4ITghfCGgITggFCF8IWAhgCFcIWQhgCFgIWQhhCGAIUghMCGIIUghiCGMIUghkCFoIUghjCGQIYwhlCGQIZAhlCFoIWghlCFsIXAhdCG4IWQhcCGEIWwhlCH0IWwhvCDkIOQhuCF0IOQhvCG4IXghmCHAIXghwCGIIXghOCGcIXghnCGYITghoCGcITwhXCGkIYAhpCFcIYghwCGoIYghqCGMIYQhpCGAIYQhrCGkIZQhjCGwIYwhqCGwIXAhuCG0IXAhtCGEIYQhtCGsIZQhsCH0IfQhvCFsIZghnCHEIZwhoCHEIXwgFCHIIBQhPCHMIBQhzCHIITwhpCHMIbAhqCHQIbQhuCHUIdAh9CGwIbwh1CG4IZgh2CHAIZghxCHYIdghxCHcIcQhoCHcIaAhfCHgIcwhpCHkIaQh6CHkIaghwCHsIcAh2CHsIawh6CGkIagh8CHQIagh7CHwIfAh7CH0IfAh9CHQIbQh1CH4IbQh+CGsIawh+CHoIdwh/CIMIdgh3CIMIdwhoCIAIdwiACH8IaAh4CIAIXwhyCIEIcgiHCIEIcghzCIIIcgiCCIcIcwh5CIIIdgiDCIQIdgiECHsIewiFCH0IewiECIUIfQiFCJIIfQiSCG8IbwiZCHUIfgh1CJkIfwiACIYIgAh4CIYIhQiECIgIfgiZCIkIegh+CIkIhQiICJIIkgiYCG8IfwiKCIMIfwiGCIoIigiGCIsIhgh4CIsIXwiBCIwIgQihCIwIgQiHCKEIhwiCCI0IhwiNCKEIggiOCI0Iggh5CI4IgwiKCI8IegiQCI4IegiOCHkIgwiPCIQIiAiECJEIhAiPCJEIkQiPCJIIkQiSCIgIegiJCJAIiwiTCJUIigiLCJUIiwh4CJQIiwiUCJMIeAibCJQIeAhfCJsIigiVCI8IkAiXCI4IjwiVCJYIjwiYCJIIjwiWCJgIiQiZCK0IkAiJCJcIkwiUCJoIlAibCJoIjQiOCJwIjgiXCJwIlwidCJwImAiWCJ4IiQitCJ0IlwiJCJ0IbwitCJkIkwifCJUIkwiaCJ8InwiaCKAImgibCKAImwhfCKcIlQifCKIInQijCJwIlgiVCKIIngiWCKQIlgiiCKQIpAilCJ4IngilCJgInwigCKkIoAibCKYImwinCKYIXwiMCKgIjAihCKgInwipCKIIogipCKoIogirCKQIpAirCKUIogiqCKsInQitCKwInQisCKMIpQiuCJgIpQirCK4ImAiuCG8IrwiwCKkIoAivCKkIoAimCK8IrwimCLEIpginCLEIoQiNCLIIoQiyCKgIjQizCLIIjQicCLMIqQiwCKoInAijCLMIqgiwCLQIqwiqCLUIqgi0CLUIqwi1CK4IrQjICKwIrwi7CLAIrwixCLsIsQi2CLsIsQinCLcIsQi3CLYIpwi4CLcIXwioCLkIsgizCLoIsAi7CLwItAiwCLwIowi9CLMIswi9CLoItQi0CL4ItAi8CL4IvAi/CL4Ivgi/CLUIowisCL0ItQi/CK4IbwjICK0ItgjACLsItgi3CMAIwAi3CMEItwi4CMEIqAiyCMIIqAjCCLkIsgjDCMIIsgi6CMMIuwjECLwIuwjACMQIugi9CMMIvwi8CMUIvAjGCMUIvAjECMYIxQjGCK4IxQiuCL8IxwisCMgIrAjHCL0IwAjJCMoIwAjBCMkIwQi4CMsIwQjLCMkIywjMCMkIywi4CMwIuAinCM0IuAjNCMwIpwjOCM0IpwhfCM4IXwi5CM8IwgjDCNAIwAjKCNEIvQjSCMMIwwjSCNAIwAjRCMQIxAjTCMYIxgjTCK4I0wjUCK4IxAjRCNMI1AjTCNUI1AjVCK4IxwjICN4IvQjHCNIIrgjdCG8IyQjXCMoIyQjWCNcIyQjMCNYIzAjNCNgIzAjYCNYI2AjZCNYI2AjNCNkIzQjOCNkIuQjCCNoIuQjaCM8IwgjQCNoIygjXCNEI0QjXCNsI0QjcCNMI0wjcCNUI0QjbCNwI3AjdCNUIxwjeCNII1QjdCK4IbwjrCMgI3gjICOsI1gjgCNcI1gjfCOAI1gjZCN8I2QjOCN8I3wjOCOEI3wjhCOAIzgjiCOEIzgjjCOIIzghfCOMIzwjkCF8I2gjQCOUI1wjgCOcI0AjmCOUI1wjnCNsI0AjSCOYI2wjoCNwI3AjoCN0I2wjnCOgI6AjpCN0I6gjeCOsI3gjqCNII0gjqCOYI3QgjCW8I3QjpCCMJ4QjsCOAI4gjjCOEI4QjjCO0I4QjtCOwI4wjuCO0I4whfCO8I4wjvCO4I5AjPCPAIzwjxCPAIzwjyCPEIzwjaCPII8gjaCPMI8gjzCPEI2gj2CPMI2gj0CPYI2gjlCPQI9Aj1CPYI5Qj1CPQI4AjsCOcI5gj1COUI5wjsCPcI9Qj4CPYI5wj5COgI6Aj5COkI5wj3CPkI6gj6CPgI6gjrCPoI5gjqCPUI9QjqCPgIIwkmCW8Ibwj6COsIbwgNCfoI7Qj7COwI7gjvCO0I7QjvCPwI7Qj8CPsI7wj9CPwI7whfCP0IXwj+CP0IXwjkCP8IXwj/CP4I5AjwCAAJ5AgACf8I8AgBCQAJ8AgCCQEJ8AjxCAIJAgkDCQEJAgkECQMJAgnxCAQJ8QjzCAQJ8wj2CAQJBAkFCQgJBAkICQMJBAn2CAUJBQn2CAYJ7Aj7CAcJBQkJCQgJBQkGCQkJ9gj4CAYJ7AgHCfcI9wgKCfkI9wgHCQoJCwlvCAwJCwkNCW8ICwkZCQ4JCwkOCQ0JDgn6CA0JDgkGCfoICQkGCQ4JCQkOCRkJBgn4CPoI+QgKCekICgkeCekI6QghCSMJ6QgeCSEJJgkMCW8I+wj8CBcJ/AgPCRcJ/Aj9CA8JDwkRCRAJDwn9CBEJEQkSCRAJEQn9CBIJ/Qj+CBIJEgn+CBMJ/gj/CBMJ/wgUCRMJ/wgACRQJAAkDCRQJAAkBCQMJFQkWCRIJEwkVCRIJEwkUCRUJ+wgXCQcJFAkYCRUJFAkDCRkJBwkXCRoJFwkPCRoJFQkbCSQJFQkkCRYJFQkYCRsJCAkZCQMJCAkJCRkJGgkPCRwJFAkZCRgJBwkaCQoJGgkdCQoJCgkdCR4JHQkfCR4JHQkcCR8JGgkcCR0JHwkcCSAJHwkgCR4JIAkhCR4JIAkpCSIJIAkiCSEJIgkjCSEJIgkpCSQJIgkkCSUJIgklCSMJJQkmCSMJGwklCSQJGwknCSUJJQknCSYJJwkMCSYJGAknCRsJCwkMCScJCwknCRkJGAkZCScJDwkQCSgJEAkSCSgJDwkoCRwJHAkoCSkJKAkSCSQJJAkSCRYJKAkkCSkJHAkpCSAJ"]];
function fcArmRoot(i,Y){
 const [count,encoded]=fcArmRootData[i],alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
 let b=0,bits=0,n=0;
 for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
 const view=new DataView(bytes.buffer),vertices=[];
 for(let k=0;k<count;k++){
  const j=k*9,z0=view.getInt16(j+4,true)/100;
  // The RH eye is taller in Fig 6-7. Smoothly stretch only the wing
  // under the eye: translate its complete circular bore by 4.5 units.
  // The root/key/clamp seats, LH arm and roller shelf are untouched.
  const t=i===0?Math.max(0,Math.min(1,(z0-6)/8)):0,
   dz=i===0?4.5*t*t*(3-2*t):0,scale=1+(i===0?4.5*6*t*(1-t)/8:0),
   normal=unit([view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127/scale]);
  vertices.push([fcX+view.getInt16(j,true)/100,Y+view.getInt16(j+2,true)/100,fcZ+z0+dz,...normal,...fcCast]);
 }
 const B=[];for(let j=count*9;j<n;j+=2)B.push(...vertices[view.getUint16(j,true)]);
 return B;
}
function fcArmSpine(i,Y){
 const B=[],rh=i===0,stations=rh?
 // 015: nearly straight, more compact bearing platform, thicker root wing
 [[8,-1.25,3.45,1.58],[12,-1.45,3.95,2.18],[16,-1.7,4.5,2.61],[30,-2.3,4.7,3.2],[48,-2.4,4.8,3.25],[66,-2.5,4.9,3.2],[80,-2.6,4.9,3.05],[96,-2.7,4.8,2.9],[113,-2.9,4.25,2.65],[132,-2.9,3.5,2.50],[146,-2.0,2.9,2.20],[154,-.1,1.8,1.65],[156,.4,.4,.5]]:
 // 016: long smoothly bowed spine, flatter tail, taper along the longer shelf
 [[8,-1.25,3.55,1.7],[12,-1.27,4.22,2.22],[16,-1.3,4.9,2.75],[30,-1.5,5.20,3.6],[47,-1.3,5.45,3.75],[62,-1.4,5.5,3.70],[77,-1.8,5.25,3.55],[93,-2.4,4.95,3.4],[111,-3.0,4.6,3.25],[129,-3.1,3.75,2.8],[145,-2.5,3.0,2.3],[155,-.5,1.65,1.55],[158,.1,.38,.40]];
 const N=32,K=2/2.65,pt=(q,t)=>{const [u,w,h,y]=q,c=Math.cos(t),s=Math.sin(t);return [fcX-u,Y+y*Math.sign(c)*Math.abs(c)**K,fcZ+.17*u+w+h*Math.sign(s)*Math.abs(s)**K]};
 const grid=stations.map(q=>Array.from({length:N},(_,j)=>pt(q,TAU*j/N)));
 const normals=stations.map(q=>Array.from({length:N},(_,j)=>{const a=TAU*j/N,c=Math.cos(a),s=Math.sin(a),power=2/K-1,nz=Math.sign(s)*Math.abs(s)**power/q[2];return unit([.17*nz,Math.sign(c)*Math.abs(c)**power/q[3],nz])}));
 for(let k=0;k<grid.length-1;k++)for(let j=0;j<N;j++){
  const t=(j+1)%N,A=grid[k][j],C=grid[k][t],D=grid[k+1][t],E=grid[k+1][j];
  quad(B,A,E,D,C,fcCast,normals[k][j],normals[k+1][j],normals[k+1][t],normals[k][t]);
 }
 for(const [which,sg] of [[0,-1],[grid.length-1,1]]){const q=stations[which],center=[fcX-q[0],Y,fcZ+.17*q[0]+q[1]];for(let j=0;j<N;j++)tri(B,center,grid[which][j],grid[which][(j+1)%N],fcCast,[-sg,0,0])}
 return B;
}
for(let i=0;i<2;i++){
 const y=fcArmY[i],s=i?-1:1,arm=i?'fronttripleft':'fronttripright',G=[...fcNested,arm],rh=i===0,
  toWorld=([u,w])=>[fcX-u,fcZ+.17*u+w],move=[0,i?65:-65,5],whole={stage:'moving-front-arms',off:move,onlyGroup:true},
  rolls=fcArmRolls[i];
 // Two separate distal shelves, their positions match their individual
 // four bearing axes. The last roller is kept on the common contact line.
 const shelf=rh?
 [[76,-3.7],[79,3.3],[84,7.8],[89,9.65],[101,9.0],[122,8.9],[142,8.7],[150,8.4],[156,5.8],[158,1.8],[155,-3.1],[149,-5.1],[132,-6.5],[113,-7.0],[94,-6.8],[84,-5.7]]:
 [[60,-2.3],[64,4.0],[70,8.3],[74,9.7],[91,9.1],[115,8.7],[139,8.8],[149,8.5],[156,6.0],[159,2.9],[157,-2.6],[149,-5.5],[133,-6.9],[113,-7.4],[91,-6.7],[76,-5.4],[64,-4.8]];
 const H=rolls.map(([x,z])=>castCircle(x,z,fcTripThread+.13,64));
 const b=fcArmRoot(i,y);
 b.push(...fcArmSpine(i,y));
 b.push(...fcPlate(roundContour(shelf.map(toWorld),1.1),H,y-2.30,y+2.30,fcCast,.6));
 fcAdd('fc-trip-arm-'+i,arm,b,'moving-front-arms',move,G,[whole]);
 const mount=(geo,x,Y,z)=>fcTransform(geo.slice(),[x,Y,z],[0,s,0],[1,0,0],[0,0,s]);
 for(let j=0;j<rolls.length;j++){
  const [x,z]=rolls[j];
  // Bearing seats against the machined flat shelf and removes
  // individually, after its own screw and lockwasher.
  fcAdd('fc-trip-bearing-'+i+'-'+j,'triparmbearing',mount(fcTripWheel,x,y+s*6.20,z),'moving-front-roller-bearings',[0,s*(13+j*2),0],G,[whole]);
  fcAdd('fc-trip-screw-'+i+'-'+j,'triparmscrew',mount(fcTripBolt,x,y-s*2.78,z),'moving-front-roller-screws',[0,-s*(19+j*2),0],G,[whole]);
  fcAdd('fc-trip-washer-'+i+'-'+j,'triparmlockwasher',mount(fcTripWasher,x,y-s*2.78,z),'moving-front-roller-washers',[0,-s*(10+j*1.5),0],G,[whole]);
 }
}
// Same OEM clamp stud as on the rear casting. The relief faces the
// transverse pivot shaft; the threaded end points toward the Keps nut.
// One clamp stud on the RH/LH arms and one on the cast support lug
// as visible in OEM drawing; the two arm keys still drive the shaft.
for(const [j,y] of [[0,53],[1,154.4],[2,145.35]]){
 const x=fcX+4.8,z=fcZ-2.9;
 const b=fcTransform(clampStudMesh(fcDark),[x,y,z],[0,0,-1],[-1,0,0],[0,-1,0]);
 fcAdd('fc-clamp-'+j,'clampstud',b,'moving-front-clamps',[0,0,33]);
 const nut=fcTransform(runKeps(-4.8+6.5),[x,y,z-6.5],[0,0,-1],[1,0,0],[0,1,0]);
 fcAdd('fc-clamp-nut-'+j,'funnelkeps',nut,'moving-front-clamp-nuts',[0,0,-28]);
}
// Two original molded rubber stops under the bridge's front ears.
for(const [i,y] of fcYY.entries()){
 const side=i?1:-1,x=-675,Y=y-side*8.3;
 fcAdd('fc-bumper-'+i,'tripbumper',fcTransform(runBumper(),[x,Y,fcTubeZ(-675)+6.5],[0,0,1],[1,0,0],[0,-1,0]),'moving-front-bumpers',[0,0,-25]);
}
// Brass / yellow zinc-plated ball stud, #10-32 x .56. Brass ball
// profile and helical screw match the actual OEM 090004111 photo.
{
 const b=[],r=.190*fastIn/2,pitch=fastIn/32,root=r-.61*pitch,brass=[.68,.53,.26],edge=[.75,.62,.35],
  ballR=2.45,y0=frontTripBallCenter[1];
 for(let i=0;i<48;i++){
  const a=-PI/2+i*PI/48,c=-PI/2+(i+1)*PI/48;
  if(c>PI/2-.55)break;
  cylinder(b,ballR*Math.cos(a),ballR*Math.cos(c),ballR*Math.sin(a),ballR*Math.sin(c),brass);
 }
 const neckStart=ballR*Math.sin(PI/2-9*PI/48);
 const neckR=ballR*Math.cos(PI/2-9*PI/48);
 cylinder(b,neckR,1.08,neckStart,2.45,brass);
 cylinder(b,1.08,1.12,2.45,2.88,brass);
 cylinder(b,1.12,1.9,2.88,3.35,brass);
 const hexR=.3125*fastIn/Math.sqrt(3);
 ringSurface(b,3.35,5.1,(y,a)=>Math.min(polyR(a,hexR,6),hexR-.30+Math.min(y-3.35,5.1-y)*1.9),brass,10,96);
 annulus(b,hexR-.30,1.9,3.35,edge,false);annulus(b,hexR-.30,r,5.1,edge,true);
 fastMaleThread(b,5.1,5.1+.56*fastIn,root,r,pitch,5.1,brass);
 const [x,,z]=frontTripBallCenter;
 fcAdd('fc-ball-stud','ballstudfront',fcTransform(b,[x,y0,z],[0,1,0],[1,0,0],[0,0,1]),'moving-front-ball-stud',[0,-30,0]);
 const nut=fcTransform(fastFlexNut(root,r,pitch,5.1-(55.7-y0)),[x,55.7,z],[0,1,0],[1,0,0],[0,0,1]);
 fcAdd('fc-ball-stud-nut','flexnut1032',nut,'moving-front-ball-nut',[0,25,0]);
}
// Pin guides, 070-006-013: stainless steel wire with an upturned rear
// hook and an elongated front eye (not a fabricated rectangular rail).
function fcCurve(P,steps=10){
 const out=[P[0]];
 for(let i=0;i<P.length-1;i++){
  const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];
  for(let j=1;j<=steps;j++){
   const t=j/steps,t2=t*t,t3=t2*t;
   out.push(b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t2+(-a[k]+3*v-3*c[k]+d[k])*t3)));
  }
 }
 return out;
}
for(let i=0;i<2;i++){
 const s=i?1:-1,y=fcY+s*38.0,ey=i?131.4:76,cx=-666,ez=136.35,
  z0=55.178-.131955*(-430)+9.5;
 const path=fcCurve([[-430,y,z0-12],[-433,y,z0-2],[-438,y,z0+1.0],[-451,y,z0]],9);
 path.push([-634,y,ez+4]);
 path.push(...fcCurve([[-634,y,ez+4],[-652,y,ez+3],[-662,ey+s*4,ez]],8).slice(1));
 // elongated horizontal eye over the screw; the two wire legs do not
 // merge, and its inner opening clears the actual #10 fastener.
 const r=3.32;
 for(let j=0;j<=24;j++){
  const a=(i?PI/2:-PI/2)+(i?-1:1)*j*PI/24;
  path.push([cx-r*Math.cos(a),ey+r*Math.sin(a),ez]);
 }
 path.push([-655,ey-s*r,ez]);
 const b=[];springWireTube(b,path,1.36,fcWireCol);
 fcAdd('fc-pin-guide-'+i,'movingpinguide',b,'moving-guides',[0,s*47,30],fcGroup);
}
// Moving belt runner, a continuous shallow narrow channel and two
// welded clamp tabs wrapping the sliding longitudinal rods.
const fcRunnerLo=-668,fcRunnerHi=-301,fcRunnerClamp=-571;
{
 const b=[],y=fcY,a=17.5,z=x=>55.178-.131955*x-2.6;
 // Actual sheet thickness and bent rolled edges, each strip a continuous
 // extruded section of sheet steel. The mating tread surface lies at z(x).
 const C=[[-a,-2],[-a,0],[-a+2.2,0],[-a+2.2,-.55],[a-2.2,-.55],[a-2.2,0],[a,0],[a,-2]];
 for(let i=0;i<C.length-1;i++){
  const [u,w]=C[i],[U,W]=C[i+1],p=(x,Y,Z)=>[x,y+Y,z(x)+Z];
  quad(b,p(fcRunnerLo,u,w),p(fcRunnerHi,u,w),p(fcRunnerHi,U,W),p(fcRunnerLo,U,W),fcCast);
 }
 // underside of the formed channel and two truncated end returns
 quad(b,[fcRunnerLo,y-a,z(fcRunnerLo)-2],[fcRunnerLo,y+a,z(fcRunnerLo)-2],[fcRunnerHi,y+a,z(fcRunnerHi)-2],[fcRunnerHi,y-a,z(fcRunnerHi)-2],fcMach);
 for(const x of [fcRunnerLo,fcRunnerHi])for(let i=0;i<C.length-1;i++){
  const [u,w]=C[i],[U,W]=C[i+1];if(u===U)continue;
  quad(b,[x,y+u,z(x)+w],[x,y+U,z(x)+W],[x,y+U,z(x)-2],[x,y+u,z(x)-2],fcMach);
 }
 b.push(...fcTransform(fcShape([[-4.7,fcY-20],[-4.7,fcY+20],[4.7,fcY+20],[4.7,fcY-20]],[],z(fcRunnerClamp)-3.7,z(fcRunnerClamp)-2,fcDark,.22),[fcRunnerClamp,0,0],[0,0,1],[1,0,0],[0,1,0]));
 for(let i=0;i<2;i++){
  const Y=fcYY[i],s=i?1:-1,x=fcRunnerClamp,Z=fcTubeZ(x),
   tip=fcY+s*(a-1),C0=fcTubePt(x,Y);
  b.push(...fcTransform(fcDrilled(6.4,fcTubeR+.10,10,[0],runThreadMajor+.06,fcDark,fcMach),C0,fcT,fcV,[0,1,0]));
  const boss=C0.map((v,k)=>v+fcV[k]*8.65);
  b.push(...fcTransform(fcRing(3.9,runThreadMajor+.07,4.9,fcDark,fcMach,.25),boss,fcV,fcT,[0,1,0]));
  // Narrow diagonal steel strap from collar to underside of tray.
  const P=[[Y-s*4.4,Z+1],[Y+s*2,Z+3],[tip+s*2,z(x)-2],[tip-s*4,z(x)-2],[tip-s*5,z(x)-4]];
  b.push(...fcTransform(fcShape(P.map(([Y,Z])=>[Y,Z]),[],-2.2,2.2,fcCast,.22),[x,0,0],[1,0,0],[0,1,0],[0,0,1]));
 }
 fcAdd('fc-moving-runner','movingrunnersupport',b,'moving-runner',[0,0,47],fcGroup);
}
// Square-head rounded-point 806-249-060, 1/4-20 x 3/8 inch.
function fcSetScrew(){
 const b=[],L=.375*fastIn,r=runThreadMajor,R=.25*fastIn/Math.sqrt(2),H=.145*fastIn;
 fastMaleThread(b,.20,L-.85,runThreadRoot,r,runThreadPitch,.20,fastBlackCut);
 cylinder(b,runThreadRoot,runThreadRoot*.90,L-.85,L-.45,fcDark);
 cylinder(b,runThreadRoot*.90,.47,L-.45,L-.08,fcMach);cylinder(b,.47,0,L-.08,L,fcMach);
 ringSurface(b,-H,0,(y,a)=>Math.min(polyR(a,R,4),R-.23+Math.min(y+H,-y)*1.8),fcDark,10,96);
 radialFace(b,-H,()=>0,a=>polyR(a,R-.23,4),fcMach,96,false);
 radialFace(b,0,()=>r,a=>polyR(a,R-.23,4),fcMach,96,true);
 return b;
}
for(const [i,y] of fcYY.entries()){
 const p=fcTubePt(fcRunnerClamp,y).map((x,k)=>x+fcV[k]*(fcTubeR+.375*fastIn+.05));
 fcAdd('fc-runner-set-'+i,'movingrunnerset',fcTransform(fcSetScrew(),p,fcV.map(v=>-v),fcT,[0,-1,0]),'moving-runner-screws',fcV.map(v=>v*25),fcGroup);
}
// 070-006-137 bent sheet belt guard. OEM: elongated oval opening and
// a separate bent mounting flange with two through holes.
{
 const x=-668.0,z=116.0,B=[];
 const oval=runCapsule(76.5,z,130.9,z,16),inner=runCapsule(77.0,z,130.4,z,9.6).reverse();
 B.push(...fcTransform(fcPlate(oval,[inner],-1.0,1.0,[.63,.65,.66],.18),[x,0,0],[1,0,0],[0,1,0],[0,0,1]));
 const P=[[-668.0,72.7],[-665.2,72.7],[-662.4,76],[-662.4,131.4],[-665.2,134.7],[-668.0,134.7]];
 B.push(...fcTransform(fcShape(P,[[-666,76,1.88],[-666,131.4,1.88]],-1.0,1.0,[.63,.65,.66],.18),[0,0,124.0],[0,0,1],[1,0,0],[0,1,0]));
 fcAdd('fc-belt-guard','movingbeltguard',B,'moving-front-guard',[-38,0,-15],fcGroup);
}
function fcGuardSocket(){
 const L=fastIn,r=.190*fastIn/2,p=fastIn/24,root=r-.61*p,origin=0,B=[],
  headR=.3125*fastIn/2,headH=.190*fastIn,keyR=(5/32*fastIn)/Math.sqrt(3),key=a=>polyR(a,keyR,6);
 fastMaleThread(B,origin,L,root,r,p,origin,fastBlackCut);
 cylinder(B,headR-.22,headR,-headH,-headH+.22,fastBlackCut);
 cylinder(B,headR,headR,-headH+.22,-.14,fastBlack);
 cylinder(B,headR,headR-.14,-.14,0,fastBlackCut);
 radialFace(B,-headH,a=>key(a)+.10,()=>headR-.22,fastBlackCut,96,false);
 ringSurface(B,-headH,-headH+.13,(y,a)=>key(a)+.1*(1-(y+headH)/.13),fastBlackCut,1,96,true);
 ringSurface(B,-headH+.13,-headH+2.15,(_,a)=>key(a),fastBlackCut,1,96,true);
 radialFace(B,-headH+2.15,()=>0,key,fastBlack,96,false);
 annulus(B,headR-.14,r,0,fastBlackCut,true);
 return {B,r,p,root};
}
for(let i=0;i<2;i++){
 const y=i?131.4:76,x=-666,top=137.75,nutSeat=123.0,k=fcGuardSocket();
 fcAdd('fc-guard-screw-'+i,'movingguardscrew',fcTransform(k.B,[x,y,top],[0,0,-1],[1,0,0],[0,1,0]),'moving-front-guard-screws',[0,0,26],fcGroup);
 fcAdd('fc-guard-nut-'+i,'pulleynut',fcTransform(fastFlexNut(k.root,k.r,k.p,nutSeat-top),[x,y,nutSeat],[0,0,-1],[1,0,0],[0,1,0]),'moving-front-guard-nuts',[0,0,-23],fcGroup);
}
const frontCarriageCatalog=[
 {id:'frontcarriage',code:'070-006-837',name:'Front Carriage Assembly'},
 {id:'frontcasting',code:'070-006-832',name:'Front Casting Assembly, Carriage'},
 {id:'frontcarriagecasting',code:'070-006-055',name:'Carriage Casting, Front'},
 {id:'frontcarriagesleeve',code:'070-006-021',name:'Tube Assembly, Carriage Front'},
 {id:'frontpivotshaft',code:'070-006-014',name:'Trip Arm Pivot Shaft'},
 {id:'frontpivotkey',code:'907-000-100',name:'Key, High Profile'},
 {id:'clampstud',code:'070-006-116',name:'Clamp Stud'},
 {id:'fronttripleft',code:'070-006-016',name:'Trip Arm Assembly, Left'},
 {id:'fronttripright',code:'070-006-015',name:'Trip Arm Assembly, Right'},
 {id:'ballstudfront',code:'090-004-111',name:'Ball Stud #10-32 x .56'},
 {id:'flexnut1032',code:'840-040-002',name:'Nut #10-32, Flexloc'},
 {id:'movingcarriagetube',code:'070-006-004',name:'Tube, Carriage Assembly'},
 {id:'movingpinguide',code:'070-006-013',name:'Pin Guide'},
 {id:'movingrunnersupport',code:'070-006-009',name:'Belt Runner Support Assembly'},
 {id:'movingrunnerset',code:'806-249-060',name:'Set Screw, Square Head Round Point 1/4-20 x 3/8'},
 {id:'movingbeltguard',code:'070-006-137',name:'Belt Guard'},
 {id:'movingguardscrew',code:'810-239-160',name:'Screw, Hex Socket Head #10-24 x 1'},
 {id:'triparmbearing',code:'000-026-251',name:'Roller Bearing, Threaded (field replacement)'},
 {id:'triparmscrew',code:'813-540-082',name:'Screw, Truss Head #10-32 x 1/2'},
 {id:'triparmlockwasher',code:'957-100-002',name:'Lockwasher, External Tooth #10'}
];


for(const v of frontCarriageExtra)v.geo=new Float32Array(v.geo);
return {frontCarriageExtra,frontCarriageCatalog};
})();
const distributorRawCatalogue=[...externalDriveCatalog,...rearCarriageCatalog,...tripRodCatalog,...driveCamCatalog,...frontCarriageCatalog];
const distributorRawSpecs=[...externalDriveExtra,...rearCarriageExtra,...tripRodExtra,...driveCamRegistry,...frontCarriageExtra];
// Canonicalize by exact article: a repeated fastener, bearing or other
// article appears ONCE in the catalogue, but every real physical instance
// keeps its own unique key and its own assembly/removal transform.
const distributorCoreArticles=[{"id": "assembly", "code": "090-006-266"}, {"id": "plate", "code": "088-000-192"}, {"id": "pinion", "code": "070-006-686"}, {"id": "bushing", "code": "070-006-679"}, {"id": "sleeve", "code": "070-006-676"}, {"id": "friction", "code": "070-006-126"}, {"id": "washer", "code": "070-006-121"}, {"id": "driveplate", "code": "070-006-130"}, {"id": "worm", "code": "070-006-125"}, {"id": "spring", "code": "070-006-128"}, {"id": "nut", "code": "835-582-002"}, {"id": "thrust", "code": "088-005-119"}, {"id": "shaft", "code": "070-006-841"}, {"id": "shaftbody", "code": "070-006-077"}, {"id": "shaftrollpin", "code": "913-437-140"}, {"id": "shaftring", "code": "919-005-600"}, {"id": "hitch", "code": "088-000-184"}, {"id": "casting", "code": "070-007-138"}, {"id": "basecast", "code": "070-006-053"}, {"id": "castopen", "code": "070-006-076"}, {"id": "castclosed", "code": "070-006-075"}, {"id": "castthrust", "code": "070-006-074"}, {"id": "castwasher", "code": "070-006-073"}, {"id": "castspacer", "code": "070-006-064"}, {"id": "castball", "code": "000-024-679"}, {"id": "castringlarge", "code": "919-004-200"}, {"id": "castringmed", "code": "919-000-600"}, {"id": "castringsmall", "code": "919-005-300"}, {"id": "castpin", "code": "070-006-082"}, {"id": "castsleeve", "code": "000-026-081"}, {"id": "pulley", "code": "070-006-666"}, {"id": "pulleybolt", "code": "810-239-240"}, {"id": "pulleynut", "code": "840-039-002"}, {"id": "pulleywasher", "code": "948-745-082"}, {"id": "camshaft", "code": "070-006-061"}, {"id": "armshaft", "code": "070-006-049"}, {"id": "castshaftbolt", "code": "809-857-080"}, {"id": "castshaftwasher", "code": "948-761-112"}, {"id": "tube", "code": "070-006-120"}, {"id": "carriagepin", "code": "913-464-280"}, {"id": "frontsupport", "code": "070-006-838"}, {"id": "trackspring", "code": "000-026-031"}, {"id": "frontcast", "code": "070-006-688"}, {"id": "frontconcentric", "code": "070-006-117"}, {"id": "fronteccentric", "code": "070-006-118"}, {"id": "frontbearing", "code": "701-849-124"}, {"id": "frontbolt", "code": "809-849-165"}, {"id": "guidebolt", "code": "809-849-125"}, {"id": "frontcup", "code": "701-710-098"}, {"id": "postsleeve", "code": "070-006-111"}, {"id": "tightener", "code": "070-006-160"}, {"id": "tighttube", "code": "070-006-105"}, {"id": "tightspacer", "code": "070-006-108"}, {"id": "tightbolt", "code": "809-849-605"}, {"id": "tightnut", "code": "844-049-002"}, {"id": "tightroller", "code": "070-006-011"}, {"id": "tightbracket", "code": "070-006-106"}, {"id": "tightlink", "code": "070-006-109"}, {"id": "funnel10", "code": "088-001-511"}, {"id": "funnel7", "code": "088-001-512"}, {"id": "rearrunner", "code": "070-006-846"}, {"id": "funnelbolt", "code": "808-549-200"}, {"id": "funnelwasher", "code": "948-753-102"}, {"id": "funnelkeps", "code": "843-149-002"}, {"id": "tripbracket", "code": "070-006-084"}, {"id": "tripbumper", "code": "070-006-142"}, {"id": "tripspacer", "code": "088-001-548"}, {"id": "tripbolt", "code": "809-849-205"}, {"id": "runnerleft", "code": "070-006-103"}, {"id": "runnerright", "code": "070-006-104"}, {"id": "beltrunner", "code": "070-006-042"}, {"id": "runnerouter", "code": "088-001-578"}, {"id": "runnerinner", "code": "070-006-139"}, {"id": "runnerbolt", "code": "809-849-885"}, {"id": "runnerwasher", "code": "000-026-865"}];
const distributorCatalogueByCode=new Map(distributorCoreArticles.map(p=>[p.code,p.id]));
const distributorAliasById=new Map(distributorCoreArticles.map(p=>[p.id,p.id]));
const distributorCodeById=new Map(distributorCoreArticles.map(p=>[p.id,p.code]));
const distributorExtraCatalogue=[];
for(const p of distributorRawCatalogue){
 const byId=distributorCodeById.get(p.id);
 if(byId&&byId!==p.code)throw Error('Conflicting distributor id '+p.id);
 const known=distributorCatalogueByCode.get(p.code);
 if(known){distributorAliasById.set(p.id,known);continue}
 distributorCatalogueByCode.set(p.code,p.id);distributorAliasById.set(p.id,p.id);distributorCodeById.set(p.id,p.code);
 distributorExtraCatalogue.push(p);
}
const distributorExtraKeys=new Set();
const distributorExtraSpecs=distributorRawSpecs.map(s=>{
 if(distributorExtraKeys.has(s.key))throw Error('Repeated physical part '+s.key);
 distributorExtraKeys.add(s.key);
 if(!s.geo||!s.geo.length||s.geo.length%27)throw Error('Invalid triangulated part '+s.key);
 const id=distributorAliasById.get(s.id)||s.id;
 if(!distributorCodeById.has(id))throw Error('Missing catalogue id '+id+' ('+s.key+')');
 return {...s,id,groups:[...new Set((s.groups||[]).map(g=>distributorAliasById.get(g)||g))]};
});

// Keep geometry in compact typed buffers. Individual views upload only what they draw.
plate=new Float32Array(plate);
bracket=new Float32Array(bracket);
screws=new Float32Array(screws);
pinionSteel=new Float32Array(pinionSteel);
pinionBronze=new Float32Array(pinionBronze);
driveSleeve=new Float32Array(driveSleeve);
frictionDisc=new Float32Array(frictionDisc);
clutchWasher=new Float32Array(clutchWasher);
drivePlate=new Float32Array(drivePlate);
worm=new Float32Array(worm);
nut=new Float32Array(nut);
thrustWasher=new Float32Array(thrustWasher);
mainShaft=new Float32Array(mainShaft);
shaftRollPin=new Float32Array(shaftRollPin);
shaftRing=new Float32Array(shaftRing);
hitchPin=new Float32Array(hitchPin);
mainCasting=new Float32Array(mainCasting);
camShaft=new Float32Array(camShaft);
armShaft=new Float32Array(armShaft);
beltPulley=new Float32Array(beltPulley);
pulleyBolt=new Float32Array(pulleyBolt);
pulleyNut=new Float32Array(pulleyNut);
tripStopBracket=new Float32Array(tripStopBracket);
tripBumper=new Float32Array(tripBumper);
carriageTube=new Float32Array(carriageTube);
funnel10=new Float32Array(funnel10);
funnel7=new Float32Array(funnel7);
runnerGuideL=new Float32Array(runnerGuideL);
runnerGuideR=new Float32Array(runnerGuideR);
beltRunner=new Float32Array(beltRunner);
frontTensionSpring=new Float32Array(frontTensionSpring);
frontTensionFree=new Float32Array(frontTensionFree);
for(const [id,list] of Object.entries(castPieces))for(const piece of list)piece.geo=id==='basecast'?mainCasting:new Float32Array(piece.geo);
for(const list of Object.values(frontPieces))for(let i=0;i<list.length;i++)list[i]=new Float32Array(list[i]);
for(const [id,geo] of Object.entries(tightParts))tightParts[id]=new Float32Array(geo);
for(const list of [pulleyWashers,castShaftBolts,castShaftWashers,carriagePins,runnerOuterSpacers,runnerInnerSpacers,funnelBolts,funnelWashers,funnelNuts,tripArmSpacers,tripBracketBolts,tripBumperNuts,runnerBolts,runnerNuts,runnerWashers])for(let i=0;i<list.length;i++)list[i]=new Float32Array(list[i]);
// END EXTRA DISTRIBUTOR MODULES
const distributorExtraById=new Set(distributorExtraSpecs.map(p=>p.id));
const distributorExtraParents=new Set(distributorExtraSpecs.flatMap(p=>p.groups||[]));
const distributorExtraModes=new Set([...distributorExtraById,...distributorExtraParents]);
// Each group has a conservative independent removal phase. Modules
// provide ordered waypoints for items that require a two-axis exit.
const distributorExtraStageOrder=["external-drive-release", "external-drive-pins", "external-drive-clip", "external-drive-joint", "external-drive-balls", "external-drive-washers", "external-drive-spacers", "external-drive-dowel", "external-drive-body", "belt-pin", "belt-lacing", "belt-remove", "linear-spring", "tele-link", "tele-link-nut", "trip-release", "trip-withdraw", "trip-rod", "moving-carriage-slide", "moving-front-guard-nuts", "moving-front-guard-screws", "moving-front-guard", "moving-guides", "moving-runner-screws", "moving-runner", "moving-front-ball-nut", "moving-front-ball-stud", "moving-front-clamp-nuts", "moving-front-clamps", "moving-front-bumpers", "moving-front-arms", "moving-front-roller-screws", "moving-front-roller-washers", "moving-front-roller-bearings", "moving-front-keys", "moving-front-pivot", "moving-front-sleeve", "moving-front-pulley", "moving-rear-hardware", "moving-rear-link", "moving-rear-rollers", "moving-rear-rocker", "moving-rear-spring", "moving-rear-collar", "moving-rear-shaft", "moving-rear-tube", "moving-rear-pulley", "moving-tube-pins", "moving-front-cast", "moving-tubes", "moving-rear", "drive-link-nut", "drive-link", "drive-retainers", "drive-follower-nut", "drive-follower", "drive-circlips", "drive-bearings", "drive-arm", "drive-clamp", "cam-nut", "cam-washer", "cam-gear", "tele-post-nut", "tele-post", "tele-follower-nuts", "tele-followers", "tele-retainer-nut", "tele-spacer-outer", "tele-arm", "tele-spacer-inner", "extra-hardware", "extra-strip"];
const distributorExtraStageWeights={"external-drive-release": 1.2, "external-drive-pins": 0.65, "external-drive-clip": 0.65, "external-drive-joint": 0.65, "external-drive-balls": 0.65, "external-drive-washers": 0.65, "external-drive-spacers": 0.65, "external-drive-dowel": 0.65, "external-drive-body": 0.65, "belt-pin": 0.65, "belt-lacing": 0.65, "belt-remove": 1.2, "linear-spring": 0.65, "tele-link": 0.65, "trip-cable-unhook": 0.65, "trip-pivot-fasteners": 0.65, "trip-withdraw": 1.2, "trip-unit-release": 1.2, "trip-pivot-strip": 0.65, "trip-rod-fasteners": 0.65, "trip-rod-strip": 1.2, "moving-carriage-slide": 1.2, "moving-front-guard-nuts": 0.65, "moving-front-guard-screws": 0.65, "moving-front-guard": 0.65, "moving-guides": 1.2, "moving-runner-screws": 0.65, "moving-runner": 1.2, "moving-front-ball-nut": 0.65, "moving-front-ball-stud": 0.65, "moving-front-clamp-nuts": 0.65, "moving-front-clamps": 0.65, "moving-front-bumpers": 0.65, "moving-front-arms": 0.65, "moving-front-roller-screws": 0.65, "moving-front-roller-washers": 0.65, "moving-front-roller-bearings": 0.8, "moving-front-keys": 0.65, "moving-front-pivot": 0.65, "moving-front-sleeve": 0.65, "moving-front-pulley": 0.65, "moving-rear-hardware": 0.65, "moving-rear-link": 0.65, "moving-rear-rollers": 0.65, "moving-rear-rocker": 0.65, "moving-rear-spring": 0.65, "moving-rear-collar": 0.65, "moving-rear-shaft": 0.65, "moving-rear-tube": 0.65, "moving-rear-pulley": 0.65, "moving-tube-pins": 0.65, "moving-front-cast": 1.2, "moving-tubes": 1.2, "moving-rear": 1.2, "drive-link": 0.65, "drive-retainers": 0.65, "drive-follower": 0.65, "drive-circlips": 0.65, "drive-bearings": 0.65, "drive-arm": 1.2, "cam-retainers": 0.65, "cam-gear": 1.2, "tele-post": 0.65, "tele-followers": 0.65, "tele-retainers": 0.65, "tele-arm": 1.2, "extra-hardware": 0.65, "extra-strip": 0.65};
const distributorPostClutchStage=k=>/^(drive-|cam-|tele-)/.test(k)&&k!=='tele-link'&&k!=='tele-link-nut';
function distributorMoves(s){const m=s.moves||[];return m.some(p=>p.stage===(s.stage||'extra-strip'))?m:[...m,s]}
function distributorExtraMotion(s,q){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 if(!q)return {off:[0,0,0],angle:0};
 const nodes=s.waypoints?(typeof s.waypoints[0]?.[1]==='number'?s.waypoints.map((off,i)=>[i/Math.max(1,s.waypoints.length-1),off]):s.waypoints):[[0,[0,0,0],0],[1,s.off||[0,0,0],s.turn||0]];
 const list=nodes[0][0]===0?nodes:[[0,[0,0,0],0],...nodes];
 let i=1;while(i<list.length&&q>list[i][0])i++;
 if(i===list.length){const n=list[list.length-1];return {off:n[1],angle:n[2]||0}}
 const a=list[i-1],b=list[i],t=smooth((q-a[0])/Math.max(.0001,b[0]-a[0]));
 return {off:a[1].map((x,k)=>x+(b[1][k]-x)*t),angle:(a[2]||0)+((b[2]||0)-(a[2]||0))*t};
}
const vertexShader=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat3 rot;uniform vec3 offset,partScale,partCenter,partAxis,partPivot;uniform float aspect,scale,partAngle;varying vec3 normal,color;vec3 turn(vec3 v){float cs=cos(partAngle),sn=sin(partAngle);return v*cs+cross(partAxis,v)*sn+partAxis*dot(partAxis,v)*(1.-cs);}void main(){vec3 pv=partCenter+(p-partCenter)*partScale;vec3 pp=partPivot+turn(pv-partPivot);vec3 nn=turn(n);vec3 v=rot*(pp+offset);normal=rot*nn;color=c;gl_Position=vec4(v.x*scale/aspect,v.y*scale,-v.z/1350.,1.);}`;
const fragmentShader=`precision mediump float;varying vec3 normal,color;void main(){vec3 n=normalize(normal);vec3 l=normalize(vec3(-.55,.8,.8));vec3 l2=normalize(vec3(.7,.18,.7));vec3 l3=normalize(vec3(.1,.9,-.65));float d=max(dot(n,l),0.);float f=max(dot(n,l2),0.);float r=max(dot(n,l3),0.);vec3 h=normalize(l+vec3(0.,0.,1.));vec3 h2=normalize(l2+vec3(0.,0.,1.));float spec=.33*pow(max(dot(n,h),0.),28.)+.16*pow(max(dot(n,h2),0.),12.);float fres=pow(1.-max(n.z,0.),3.);vec3 outc=color*(.43+.52*d+.19*f+.14*r)+vec3(spec+.055*fres);gl_FragColor=vec4(clamp(outc,0.,1.),1.);}`;
function rotation(yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);return [c,b*s,-a*s,0,a,b,s,-b*c,a*c]}

// Column-major rotations: all three camera axes are free, not coupled
// to the model's vertical shaft.
function matMul(A,B){
 const C=new Array(9).fill(0);
 for(let col=0;col<3;col++)for(let row=0;row<3;row++)for(let k=0;k<3;k++)C[col*3+row]+=A[k*3+row]*B[col*3+k];
 return C;
}
function axisRot(axis,angle){
 const [x,y,z]=unit(axis),c=Math.cos(angle),s=Math.sin(angle),t=1-c;
 return [t*x*x+c,t*x*y+s*z,t*x*z-s*y,t*x*y-s*z,t*y*y+c,t*y*z+s*x,t*x*z+s*y,t*y*z-s*x,t*z*z+c];
}
function ortho(M){
 const x=unit(M.slice(0,3)),z=unit(cross(x,M.slice(3,6))),y=unit(cross(z,x));return [...x,...y,...z];
}
function viewToWorld(M,v){return [dot(M.slice(0,3),v),dot(M.slice(3,6),v),dot(M.slice(6,9),v)]}
function arcballPoint(px,py,rect){
 const radius=Math.max(24,Math.min(rect.width,rect.height)*.44);
 const x=(px-rect.left-rect.width/2)/radius,y=-(py-rect.top-rect.height/2)/radius,r=x*x+y*y;
 if(r<=1)return [x,y,Math.sqrt(Math.max(0,1-r))];
 const d=Math.sqrt(r);return [x/d,y/d,0];
}
function arcballDelta(a,b){
 const n=cross(a,b),m=Math.hypot(...n);
 return m<1e-8?null:axisRot(n,Math.atan2(m,clamp(dot(a,b),-1,1)));
}

const upperIds=['funnel10','funnel7','rearrunner','funnelbolt','funnelwasher','funnelkeps','tripbracket','tripbumper','tripspacer','tripbolt','runnerleft','runnerright','beltrunner','runnerouter','runnerinner','runnerbolt','runnerwasher'];
const runnerIds=['runnerleft','runnerright','beltrunner','runnerouter','runnerinner','runnerbolt','runnerwasher','runnernut'];
const supportHardwareIds=['pulleybolt','pulleynut','pulleywasher','camshaft','armshaft','castshaftbolt','castshaftwasher'];
const modelOptions=[
 {id:'assembly',label:'Clutch'},
 {id:'plate',label:'088-000-192'},
 {id:'pinion',label:'070-006-686'},
 {id:'bushing',label:'070-006-679'},
 {id:'sleeve',label:'070-006-676'},
 {id:'friction',label:'070-006-126'},
 {id:'washer',label:'070-006-121'},
 {id:'driveplate',label:'070-006-130'},
 {id:'worm',label:'070-006-125'},
 {id:'spring',label:'070-006-128'},
 {id:'nut',label:'835-582-002'},
 {id:'thrust',label:'088-005-119'},
 {id:'shaft',label:'070-006-841'}, {id:'shaftbody',label:'070-006-077'}, {id:'shaftrollpin',label:'913-437-140'}, {id:'shaftring',label:'919-005-600'},
 {id:'hitch',label:'088-000-184'},
 {id:'casting',label:'070-007-138'},
 {id:'basecast',label:'070-006-053'},{id:'castopen',label:'070-006-076'},{id:'castclosed',label:'070-006-075'},{id:'castthrust',label:'070-006-074'},{id:'castwasher',label:'070-006-073'},{id:'castspacer',label:'070-006-064'},{id:'castball',label:'000-024-679'},{id:'castringlarge',label:'919-004-200'},{id:'castringmed',label:'919-000-600'},{id:'castringsmall',label:'919-005-300'},{id:'castpin',label:'070-006-082'},{id:'castsleeve',label:'000-026-081'},
 {id:'pulley',label:'070-006-666'}, {id:'pulleybolt',label:'810-239-240'}, {id:'pulleynut',label:'840-039-002'}, {id:'pulleywasher',label:'948-745-082'}, {id:'camshaft',label:'070-006-061'}, {id:'armshaft',label:'070-006-049'}, {id:'castshaftbolt',label:'809-857-080'}, {id:'castshaftwasher',label:'948-761-112'},
 {id:'tube',label:'070-006-120'}, {id:'carriagepin',label:'913-464-280'},
 {id:'frontsupport',label:'070-006-838'}, {id:'trackspring',label:'000-026-031'},
 {id:'frontcast',label:'070-006-688'},{id:'frontconcentric',label:'070-006-117'},{id:'fronteccentric',label:'070-006-118'},
 {id:'frontbearing',label:'701-849-124'},{id:'frontbolt',label:'809-849-165'},{id:'guidebolt',label:'809-849-125'},{id:'frontcup',label:'701-710-098'},{id:'postsleeve',label:'070-006-111'},
 {id:'tightener',label:'070-006-160'}, {id:'tighttube',label:'070-006-105'}, {id:'tightspacer',label:'070-006-108'}, {id:'tightbolt',label:'809-849-605'}, {id:'tightnut',label:'844-049-002'}, {id:'tightroller',label:'070-006-011'}, {id:'tightbracket',label:'070-006-106'}, {id:'tightlink',label:'070-006-109'},
 {id:'funnel10',label:'088-001-511'},
 {id:'funnel7',label:'088-001-512'},
 {id:'rearrunner',label:'070-006-846'},
 {id:'funnelbolt',label:'808-549-200'},
 {id:'funnelwasher',label:'948-753-102'},
 {id:'funnelkeps',label:'843-149-002'},
 {id:'tripbracket',label:'070-006-084'},
 {id:'tripbumper',label:'070-006-142'},
 {id:'tripspacer',label:'088-001-548'},
 {id:'tripbolt',label:'809-849-205'},
 {id:'runnerleft',label:'070-006-103'},
 {id:'runnerright',label:'070-006-104'},
 {id:'beltrunner',label:'070-006-042'},
 {id:'runnerouter',label:'088-001-578'},
 {id:'runnerinner',label:'070-006-139'},
 {id:'runnerbolt',label:'809-849-885'},
 {id:'runnerwasher',label:'000-026-865'}
];
const distributorCoreIds=new Set(modelOptions.map(p=>p.id));
for(const p of distributorExtraCatalogue)if(!distributorCoreIds.has(p.id)&&!modelOptions.some(q=>q.id===p.id))modelOptions.push({id:p.id,label:p.code});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const icon=(body)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
const faceIcon=(face)=>{
 const planes={top:'M12 3 21 8l-9 5-9-5Z',bottom:'M3 8l9 5 9-5v8l-9 5-9-5Z',left:'M3 8l9 5v8l-9-5Z',right:'M12 13l9-5v8l-9 5Z',front:'M3 8l9 5v8l-9-5Z',back:'M12 13l9-5v8l-9 5Z'};
 const base='<path d="m12 3 9 5v8l-9 5-9-5V8Zm0 10 9-5M12 13 3 8m9 5v8"/>';
 if(face==='iso')return icon(base);
 if(face==='top')return icon('<path d="'+planes.top+'" fill="currentColor" fill-opacity=".24"/>'+base);
 if(face==='bottom')return icon('<path d="m3 16 9 5 9-5-9-5Z" fill="currentColor" fill-opacity=".24"/>'+base);
 if(face==='front'||face==='back')return icon('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8v8H8Z" fill="currentColor" fill-opacity="'+(face==='front'?'.25':'.10')+'"/><path d="'+(face==='front'?'M12 9v6m-3-3h6':'M9 9l6 6m0-6-6 6')+'"/>');
 return icon('<path d="'+planes[face]+'" fill="currentColor" fill-opacity=".24"/>'+base);
};
function mount(root,options={}){
 const create=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
 const selectedSet=new Set((Array.isArray(options.selectedParts)?options.selectedParts:[]).filter(id=>id!=='assembly'&&modelOptions.some(x=>x.id===id)));
 const validMode=m=>m==='selection'&&selectedSet.size?'selection':modelOptions.some(x=>x.id===m)?m:'assembly';
 let mode=validMode(options.selection),spread=0,zoom=1,activeView='iso',disposed=false,panMode=false;
 const tightPerspective=()=>mode==='tightener'||tightIds.includes(mode)||mode==='selection'&&[...selectedSet].every(id=>id==='tightener'||tightIds.includes(id));
 const castingPerspective=()=>{const link=mode==='tightlink',d=unit(mode==='frontcarriagecasting'?[-.75,-.65,1.05]:mode==='frontpivotshaft'?[.95,-.32,.45]:mode==='frontpivotkey'?[.65,-.45,.9]:mode==='clampstud'?[-.95,-.45,.45]:mode==='flexnut1032'?[.55,.95,.6]:mode==='ballstudfront'?[.60,-.22,.65]:mode==='fronttripleft'?[.15,-.97,.38]:mode==='fronttripright'?[-.15,.97,.38]:mode==='triparmbearing'?[.55,.92,.64]:mode==='rockerspringcollar'?[.45,.96,.65]:mode==='rockerweld'?[.65,.92,.22]:mode==='shaftrollpin'?[.7,.45,.9]:mode==='shaftring'?[.4,-.85,.5]:mode==='carriagepin'?[.45,-.55,.9]:link?[.17,.985,.85]:mode==='tightbracket'?[-.882,.472,1.35]:mode==='frontsupport'?[-.83,.56,.8]:mode==='funnel7'?[-.60,.56,1.0]:['rearrunner','runnerleft','runnerright','beltrunner','funnel10'].includes(mode)?[-.60,-.56,1.0]:mode==='tripcasting'?[-1.13,.7,-.61]:mode==='tripbracket'?[-.38,-.86,.75]:mode==='castclosed'?[-.68,-.48,-1.10]:mode==='castopen'?[-.68,-.48,1.10]:['castthrust','castwasher','castringlarge','castringsmall'].includes(mode)?[-.70,-.68,1.0]:[-.70,-.68,tightPerspective()?.50:.23]);let r=unit(cross(mode==='rockerspringcollar'?[1,0,0]:[0,0,1],d)),u=unit(cross(d,r));if(mode==='tripcasting'){const D=[-53.9,18.8,1.7],a=Math.atan2(dot(D,u),dot(D,r))+16*PI/180,R=r,U=u;r=R.map((x,i)=>x*Math.cos(a)+U[i]*Math.sin(a));u=U.map((x,i)=>x*Math.cos(a)-R[i]*Math.sin(a))}if(mode==='rockerweld'||mode==='fronttripleft'){r=r.map(x=>-x);u=u.map(x=>-x)}if(link){const old=r;r=u.map(x=>-x);u=old}if(mode==='tightbracket'){const a=12*PI/180,R=r.map(x=>-x),U=u.map(x=>-x);r=R.map((x,i)=>x*Math.cos(a)+U[i]*Math.sin(a));u=U.map((x,i)=>x*Math.cos(a)-R[i]*Math.sin(a))}if(mode==='tightbracket'){
 const turn=q=>[q[0]*trackingC+q[2]*trackingS,q[1],-q[0]*trackingS+q[2]*trackingC];
 const R=turn(r),U=turn(u),D=turn(d);return [R[0],U[0],D[0],R[1],U[1],D[1],R[2],U[2],D[2]]
 }return [r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]]};
 const usesCasting=()=>distributorExtraModes.has(mode)&&!distributorCoreIds.has(mode)||upperIds.includes(mode)||supportHardwareIds.includes(mode)||mode==='shaftrollpin'||mode==='shaftring'||mode==='casting'||castPieceIds.includes(mode)||mode==='tube'||mode==='carriagepin'||mode==='frontsupport'||frontPieceIds.includes(mode)||mode==='trackspring'||mode==='tightener'||tightIds.includes(mode)||mode==='selection'&&([...distributorExtraModes].some(id=>selectedSet.has(id))||upperIds.some(id=>selectedSet.has(id))||supportHardwareIds.some(id=>selectedSet.has(id))||selectedSet.has('casting')||castPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('tube')||selectedSet.has('carriagepin')||selectedSet.has('frontsupport')||frontPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('trackspring')||selectedSet.has('tightener')||tightIds.some(id=>selectedSet.has(id)));
 let orientation=usesCasting()?castingPerspective():matMul(axisRot([0,0,1],(mode==='assembly'||mode==='selection'||mode==='shaft'||mode==='shaftbody')?PI/2:0),rotation(-.35,.83));
 let focus=null,renderFocus=[0,0,0],cameraBaseScale=.016;
 const shell=create('div','smb3d-shell'),select=create('select','smb3d-select');
 select.setAttribute('aria-label','Выбрать 3D-модель');
 for(const item of modelOptions){const o=create('option','',item.label);o.value=item.id;select.append(o)}
 select.value=mode;if(!options.hideSelector){if(options.headerHost)options.headerHost.replaceChildren(select);else shell.append(select)}
 const area=create('div','smb3d-area'),viewport=create('div','smb3d-viewport'),cv=create('canvas','smb3d-canvas');cv.setAttribute('aria-label','Интерактивная визуальная 3D-модель; размеры ориентировочные. Вращение одним пальцем. Два пальца: перемещение, масштаб и поворот. ПК: правая кнопка — перемещение, колесо — масштаб.');cv.setAttribute('tabindex','0');
 const hint=create('div','smb3d-hint','');hint.hidden=true;
 viewport.append(cv,hint);
 const rail=create('div','smb3d-rail'),sliderBox=create('div','smb3d-slider-box');
 const sliderGlyph=create('div','smb3d-slider-glyph');sliderGlyph.innerHTML=icon('<path d="m5 7 7-4 7 4-7 4Zm0 5 7 4 7-4M5 17l7 4 7-4"/>');sliderGlyph.title='Разборка';
 const percent=create('output','smb3d-percent','0%'),sliderTrack=create('div','smb3d-slider-track'),slider=create('input','smb3d-slider');slider.type='range';slider.min='0';slider.max='100';slider.step='.2';slider.value='0';slider.setAttribute('aria-label','Разобрать сборку');slider.setAttribute('aria-orientation','vertical');slider.title='Разобрать сборку / собрать';sliderTrack.append(slider);sliderBox.append(sliderGlyph,percent,sliderTrack);
 const buttons=create('div','smb3d-buttons');const presets={iso:[-.35,.83],top:[0,PI/2],bottom:[PI,-PI/2],front:[0,0],back:[PI,0],left:[-PI/2,0],right:[PI/2,0]};const labels={iso:'Общий вид',top:'Вид сверху',bottom:'Вид снизу',front:'Вид спереди',back:'Вид сзади',left:'Вид слева',right:'Вид справа'};
 const viewButtons={};
 function button(label,svg,fn){
  const b=create('button','smb-header-action eq-tone-zoom smb3d-button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=svg;b.addEventListener('click',fn);buttons.append(b);return b;
 }
 const horizontal=()=>mode==='assembly'||mode==='selection'||mode==='shaft'||mode==='shaftbody'||mode==='casting';
 function preset(k){if(usesCasting()){
  if(k==='iso')return castingPerspective();
  const eye={front:[0,-1,0],back:[0,1,0],left:[-1,0,0],right:[1,0,0],top:[0,0,1],bottom:[0,0,-1]}[k];
  const r=unit(cross(k==='top'||k==='bottom'?[0,1,0]:[0,0,1],eye)),u=unit(cross(eye,r));return [r[0],u[0],eye[0],r[1],u[1],eye[1],r[2],u[2],eye[2]]
 }const [y,p]=presets[k];return matMul(axisRot([0,0,1],horizontal()?PI/2:0),rotation(y,p))}
 function refreshButtons(){for(const [k,b] of Object.entries(viewButtons))b.setAttribute('aria-pressed',String(activeView===k))}
 function chooseView(k){orientation=preset(k);activeView=k;refreshButtons();render()}
 function changedView(){activeView='';refreshButtons()}
 function rect(){const q=cv.getBoundingClientRect?.();return q&&q.width>0&&q.height>0?q:{left:0,top:0,width:Math.max(1,cv.clientWidth),height:Math.max(1,cv.clientHeight)}}
 function exactFocus(){if(!focus)focus=[...renderFocus];return focus}
 function addViewDelta(v){
  const p=exactFocus(),d=viewToWorld(orientation,v);
  focus=p.map((x,i)=>x+d[i]);
 }
 function panBy(dx,dy){
  const r=rect(),scale=Math.max(1e-7,cameraBaseScale*zoom);
  addViewDelta([-2*dx/(r.height*scale),2*dy/(r.height*scale),0]);
 }
 function zoomTo(next,x,y){
  const r=rect(),old=zoom;next=clamp(next,.4,12);if(next===old)return;
  x=Number.isFinite(x)?x:r.left+r.width/2;y=Number.isFinite(y)?y:r.top+r.height/2;
  const nx=2*(x-r.left-r.width/2)/r.height,ny=-2*(y-r.top-r.height/2)/r.height;
  const delta=(1/old-1/next)/Math.max(1e-7,cameraBaseScale);
  addViewDelta([nx*delta,ny*delta,0]);zoom=next;
 }
 function rollBy(a){orientation=ortho(matMul(axisRot([0,0,1],a),orientation));changedView()}
 function setPanMode(v){
  panMode=v;panButton.setAttribute('aria-pressed',String(v));panButton.title=v?'Режим перемещения: включён':'Перемещение модели';cv.style.cursor=v?'move':'grab';
 }
 viewButtons.iso=button(labels.iso,faceIcon('iso'),()=>chooseView('iso'));
 const panButton=button('Перемещение модели',icon('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),()=>setPanMode(!panMode));panButton.setAttribute('aria-pressed','false');
 button('Повернуть на 90°',icon('<path d="M5 8a8 8 0 1 1-1 9M5 3v5h5"/><path d="m12 7 5 5-5 5-5-5Z"/>'),()=>{rollBy(PI/2);render()});
 button('Увеличить',icon('<path d="M12 5v14M5 12h14"/>'),()=>{zoomTo(zoom*1.25);render()});
 button('Уменьшить',icon('<path d="M5 12h14"/>'),()=>{zoomTo(zoom/1.25);render()});
 button('Сбросить вид',icon('<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>'),()=>{orientation=preset('iso');zoom=1;focus=null;activeView='iso';setPanMode(false);refreshButtons();render()});
 for(const k of ['top','bottom','front','back','left','right'])viewButtons[k]=button(labels[k],faceIcon(k),()=>chooseView(k));
 rail.append(buttons,sliderBox);area.append(viewport,rail);shell.append(area);
 root.replaceChildren(shell);
 function updateMode(){slider.disabled=mode!=='assembly'&&mode!=='selection'&&mode!=='pinion'&&mode!=='tightener'&&mode!=='frontsupport'&&mode!=='casting'&&mode!=='shaft'&&mode!=='rearrunner'&&!distributorExtraParents.has(mode);sliderBox.classList.toggle('is-disabled',slider.disabled);percent.textContent=slider.disabled?'—':Math.round(spread*100)+'%';slider.setAttribute('aria-valuetext',Math.round(spread*100)+'%')}
 select.addEventListener('change',()=>{mode=validMode(select.value);spread=0;slider.value='0';zoom=1;focus=null;orientation=preset('iso');activeView='iso';setPanMode(false);refreshButtons();updateMode();options.onSelection?.(mode);render()});
 slider.addEventListener('input',()=>{spread=clamp(Number(slider.value)/100,0,1);percent.textContent=Math.round(spread*100)+'%';slider.setAttribute('aria-valuetext',percent.textContent);render()});
 updateMode();refreshButtons();
 const gl=cv.getContext('webgl',{antialias:true,alpha:false});
 if(!gl){hint.hidden=false;hint.textContent='WebGL недоступен в этом браузере.';return {destroy(){select.remove();root.replaceChildren()},selection:()=>mode}}
 function shader(kind,source){const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const vs=shader(gl.VERTEX_SHADER,vertexShader),fs=shader(gl.FRAGMENT_SHADER,fragmentShader),program=gl.createProgram();
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const p=gl.getAttribLocation(program,'p'),n=gl.getAttribLocation(program,'n'),c=gl.getAttribLocation(program,'c'),loc=k=>gl.getUniformLocation(program,k);
 function meshBounds(data){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<data.length;i+=9)for(let k=0;k<3;k++){const v=data[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
  return data.length?{lo,hi}:{lo:[0,0,0],hi:[0,0,0]};
 }
 const mesh=data=>({b:gl.createBuffer(),count:data.length/9,bounds:meshBounds(data),source:data,loaded:false});
 const pm=[mesh(plate),mesh(bracket),mesh(screws)],gm=[mesh(pinionSteel),mesh(pinionBronze),mesh(driveSleeve),mesh(frictionDisc),mesh(clutchWasher),mesh(drivePlate),mesh(worm)],uniforms={rot:loc('rot'),aspect:loc('aspect'),scale:loc('scale'),offset:loc('offset'),partAngle:loc('partAngle'),partScale:loc('partScale'),partCenter:loc('partCenter'),partAxis:loc('partAxis'),partPivot:loc('partPivot')};
 const springBuffer=mesh([]),nutBuffer=mesh(nut),thrustBuffer=mesh(thrustWasher),shaftBuffer=mesh(mainShaft),shaftPinBuffer=mesh(shaftRollPin),shaftRingBuffer=mesh(shaftRing),hitchBuffer=mesh(hitchPin),castingBuffer=mesh(mainCasting),pulleyBuffer=mesh(beltPulley),tubeBuffer=mesh(carriageTube),carriagePinBuffers=carriagePins.map(mesh),frontTensionBuffer=mesh(frontTensionSpring),tightBuffers=Object.fromEntries(Object.entries(tightParts).map(([id,data])=>[id,mesh(data)]));const frontPieceBuffers=Object.fromEntries(Object.entries(frontPieces).map(([id,list])=>[id,list.map(mesh)]));const hardwareBuffers={pulleybolt:[mesh(pulleyBolt)],pulleynut:[mesh(pulleyNut)],pulleywasher:pulleyWashers.map(mesh),camshaft:[mesh(camShaft)],armshaft:[mesh(armShaft)],castshaftbolt:castShaftBolts.map(mesh),castshaftwasher:castShaftWashers.map(mesh)};const distributorExtraBuffers=distributorExtraSpecs.map(s=>({...s,m:null}));const upperBuffers={
  funnel10:[mesh(funnel10)],funnel7:[mesh(funnel7)],runnerleft:[mesh(runnerGuideL)],runnerright:[mesh(runnerGuideR)],beltrunner:[mesh(beltRunner)],
  runnerouter:runnerOuterSpacers.map(mesh),runnerinner:runnerInnerSpacers.map(mesh),
  funnelbolt:funnelBolts.map(mesh),funnelwasher:funnelWashers.map(mesh),funnelkeps:funnelNuts.map(mesh),
  tripbracket:[mesh(tripStopBracket)],tripbumper:[mesh(tripBumper)],tripspacer:tripArmSpacers.map(mesh),tripbolt:tripBracketBolts.map(mesh),tripnut:tripBumperNuts.map(mesh),
  runnerbolt:runnerBolts.map(mesh),runnerwasher:runnerWashers.map(mesh),runnernut:runnerNuts.map(mesh)
 };const castPieceBuffers=Object.fromEntries(Object.entries(castPieces).map(([id,list])=>[id,list.map(p=>({...p,m:id==='basecast'?castingBuffer:mesh(p.geo)}))]));let springCache='',springInfo,trackingCache=-1;
 function updateTrackingSpring(q,lift=0,hook=q,unthread=0,shift=0){
  q=springCl(q);hook=springCl(hook);const key=[q,lift,hook,unthread,shift].map(v=>v.toFixed(3)).join(':');if(key===trackingCache)return;trackingCache=key;
  const values=new Float32Array(q===0&&lift===0&&hook===0&&unthread===0&&shift===0?frontTensionSpring:q===1&&lift===0&&hook===1&&unthread===0&&shift===0?frontTensionFree:trackingSpringGeometry(q,lift,hook,unthread,shift));
  gl.bindBuffer(gl.ARRAY_BUFFER,frontTensionBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW||gl.STATIC_DRAW);frontTensionBuffer.loaded=true;frontTensionBuffer.count=values.length/9;frontTensionBuffer.bounds=meshBounds(values);
 }
 function updateSpring(relaxed,lift,detach){
  const key=relaxed.toFixed(3)+':'+lift.toFixed(3)+':'+detach.toFixed(3);if(key===springCache)return;
  springInfo=springGeometry(relaxed,lift,detach);springCache=key;
  gl.bindBuffer(gl.ARRAY_BUFFER,springBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(springInfo.vertices),gl.DYNAMIC_DRAW||gl.STATIC_DRAW);springBuffer.loaded=true;springBuffer.count=springInfo.vertices.length/9;springBuffer.bounds=meshBounds(springInfo.vertices);
 }
 function groupMotion(v){
  const stages=[];if(selectedSet.has('hitch'))stages.push([0,.07]);
  if(selectedSet.has('spring'))stages.push([.07,.07+.93*.18]);
  if(selectedSet.has('nut'))stages.push([.07+.93*.18,.07+.93*.32]);
  stages.push([.07+.93*.32,1]);
  let distance=v*stages.reduce((sum,[a,b])=>sum+b-a,0);
  for(const [a,b] of stages){const len=b-a;if(distance<=len+1e-9)return fullClutchMotion(Math.min(b,a+distance));distance-=len}
  return fullClutchMotion(1);
 }
 // Build only phases which have visible components. Each phase starts after
 // its prerequisite has reached full clearance. Scrubbing backwards reverses
 // the exact same trajectory (no stateful physics or random offsets).
 function sequence(q, phases){
  const active=phases.filter(p=>p[1]>0),total=active.reduce((a,p)=>a+p[1],0);
  let cursor=0;const result={};
  for(const [name,duration] of active){
   const t=springCl((q*total-cursor)/duration);result[name]=t*t*(3-2*t);cursor+=duration;
  }
  return name=>result[name]||0;
 }
 const step=(q,a,b)=>{const t=springCl((q-a)/(b-a));return t*t*(3-2*t)};
 function castingRemoval(id,listIndex,part,q){
  const {dir,travel,stage}=part;
  // The closed upper needle bearing leaves only AFTER the drive pulley
  // has been withdrawn. The lower bearing waits for the whole thrust stack.
  let t=0,dx=0,dy=0,dz=0;
  if(id==='basecast')return [0,0,0];
  if(id==='castringlarge')t=step(q,.025,.16);
  else if(id==='castwasher')t=listIndex===1?step(q,.16,.30):step(q,.39,.53);
  else if(id==='castthrust')t=step(q,.30,.39);
  else if(id==='castopen'){t=step(q,.53,.68);return [0,0,-30*t]}
  else if(id==='castclosed'){t=step(q,.53,.71);return [0,0,55*t]}
  else if(id==='castringmed'){
   // Inside fork clips move into the now empty pulley bay; external
   // clips on all three shafts travel further out than their bearings.
   t=step(q,.04,.20);
   if(listIndex===1||listIndex===2)return [82*step(q,.20,.37),dir[1]*travel*t,0];
  }else if(id==='castball')t=step(q,.20,.48);
  else if(id==='castspacer')t=step(q,.48,.73);
  else if(id==='castringsmall'){
   if(listIndex===0){
    // Lift just past the end of the post, then out through the side.
    return [0,48*step(q,.10,.25),2.0*step(q,.035,.10)];
   }
   // The lower clip goes away from the bottom of the post and outboard.
   return [0,45*step(q,.10,.25),-4*step(q,.035,.10)];
  }else if(id==='castpin'){
   // Remove the shaft vertically BELOW the tab, not through the fork;
   // its pin must be entirely clear before the sleeve can move sideways.
   return [0,65*step(q,.46,.58),-26*step(q,.25,.46)];
  }else if(id==='castsleeve'){
   return [0,75*step(q,.58,.83),.45*step(q,.53,.58)];
  }else t=step(q,stage[0],stage[1]);
  return [dir[0]*travel*t,dir[1]*travel*t,dir[2]*travel*t];
 }
 function castingRingPose(id,j,m,q){
  let k=1,center=[0,0,0],axis='z';
  if(id==='castringmed'){
   k=1-.063*step(q,0,.04)*(1-step(q,.13,.20));axis='y';
   center=j<4?[0,0,0]:j<6?[-castCam[0],0,castCam[1]]:[-castArm[0],0,castArm[1]];
  }else if(id==='castringsmall'){
   k=1+.16*step(q,0,.035)*(1-step(q,.10,.22));center=[-springPostX,springPostY,0];
  }else if(id==='castringlarge'){
   k=1-(1-(castLargeSeat.throat-.10)/castLargeSeat.ringOuter)*step(q,0,.025)*(1-step(q,.085,.16));center=[2,pivotY,0];
  }
  return {scale:axis==='y'?[k,1,k]:[k,k,1],center};
 }
 let frame=0;
 function render(){
  if(disposed||!root.isConnected||frame)return;
  frame=requestAnimationFrame(()=>{frame=0;if(disposed||!root.isConnected)return;const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(cv.clientWidth*dpr)),h=Math.max(1,Math.round(cv.clientHeight*dpr));if(w<2||h<2)return;
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   // Matte background; draw the parts in a single shared coordinate system.
   gl.viewport(0,0,w,h);gl.clearColor(.953,.959,.966,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.uniformMatrix3fv(uniforms.rot,false,new Float32Array(orientation));
   const isGroup=mode==='selection',isAssembly=mode==='assembly'||isGroup,show=id=>!isGroup||selectedSet.has(id),pinionOnly=mode==='pinion',bushingOnly=mode==='bushing',sleeveOnly=mode==='sleeve',frictionOnly=mode==='friction',washerOnly=mode==='washer',drivePlateOnly=mode==='driveplate',wormOnly=mode==='worm',plateOnly=mode==='plate',springOnly=mode==='spring',nutOnly=mode==='nut',thrustOnly=mode==='thrust',shaftOnly=mode==='shaft',hitchOnly=mode==='hitch',castingOnly=mode==='casting',hasCasting=isGroup&&show('casting'),castPieceOnly=castPieceIds.includes(mode),hasBaseCast=isGroup&&show('basecast'),pulleyOnly=mode==='pulley',hasPulley=isGroup&&show('pulley'),tubeOnly=mode==='tube',hasTube=isGroup&&show('tube'),frontOnly=mode==='frontsupport',hasFront=isGroup&&show('frontsupport'),frontPieceOnly=frontPieceIds.includes(mode),hasFrontCast=isGroup&&show('frontcast'),trackingOnly=mode==='trackspring',hasTracking=isGroup&&show('trackspring'),tightOnly=mode==='tightener',tightPartOnly=tightIds.includes(mode),hasTight=isGroup&&show('tightener'),hasTightParts=isGroup&&tightIds.some(id=>show(id));
   const castAll=castingOnly||hasCasting,frontAll=frontOnly||hasFront,
    upperOnly=upperIds.includes(mode),runnerOnly=mode==='rearrunner',runnerAll=runnerOnly||isGroup&&show('rearrunner'),
    upperSelected=isGroup&&upperIds.some(id=>show(id)),runnerSelected=runnerAll||isGroup&&runnerIds.some(id=>id!=='runnernut'&&show(id)),
    funnelSelected=isGroup&&['funnel10','funnel7','funnelbolt','funnelwasher','funnelkeps','tripbracket','tripbumper','tripspacer','tripbolt'].some(id=>show(id)),

    castSelected=castAll||hasBaseCast||isGroup&&castPieceIds.some(id=>show(id)),
    frontSelected=frontAll||hasFrontCast||isGroup&&frontPieceIds.some(id=>show(id)),
    fullTight=frontAll||tightOnly||hasTight,anyTight=fullTight||hasTightParts,
    clutchSelected=isGroup&&['plate','pinion','bushing','sleeve','friction','washer','driveplate','worm','spring','nut','thrust','hitch'].some(id=>show(id)),
    shaftAll=shaftOnly||isGroup&&show('shaft')||mode==='assembly',shaftPartOnly=shaftPieceIds.includes(mode),shaftSelected=isGroup&&(show('shaft')||show('shaftbody')),shaftFittings=isGroup&&(show('shaft')||show('shaftrollpin')||show('shaftring')),carriagePinOnly=mode==='carriagepin',carriagePinsSelected=isGroup&&show('carriagepin'),hardwareOnly=supportHardwareIds.includes(mode),pulleyHardware=isGroup&&['pulleybolt','pulleynut','pulleywasher'].some(id=>show(id)),castHardware=isGroup&&['castshaftbolt','castshaftwasher'].some(id=>show(id)),castShafts=isGroup&&(show('camshaft')||show('armshaft')),structural=isGroup&&(castSelected||hasPulley||hasTube||frontSelected||anyTight||hasTracking||carriagePinsSelected||pulleyHardware||castHardware||castShafts||upperSelected),
    guideRelease=isGroup&&runnerSelected&&(frontAll||hasFrontCast||show('guidebolt')||show('tightnut')),
    extraMode=distributorExtraModes.has(mode),extraParent=distributorExtraParents.has(mode),
    extraGroupSelected=isGroup&&[...distributorExtraModes].some(id=>show(id)),
    // The two motor shafts are alternatives, not two overlapping shafts.
    // A full distributor uses the odd/short shaft by default. A long-only
    // selection or long assembly card uses the even/long shaft.
    fullDistributor=isGroup&&(show('basecast')||show('casting')||show('tube')),
    longExplicit=mode==='driveshaftlong'||mode==='driveshaftbodylong'||isGroup&&(show('driveshaftlong')||show('driveshaftbodylong')),
    shortExplicit=mode==='driveshaftshort'||mode==='driveshaftbodyshort'||isGroup&&(show('driveshaftshort')||show('driveshaftbodyshort')),
    variantBoth=!fullDistributor&&isGroup&&longExplicit&&shortExplicit,
    selectedVariant=fullDistributor&&shortExplicit?'short':longExplicit?'long':'short',
    extraSeenIds=new Set(),
    extraVisible=distributorExtraBuffers.filter(s=>{
     if(s.variant&&!variantBoth&&s.variant!==selectedVariant)return false;
     const inGroup=isGroup&&(show(s.id)||(s.groups||[]).some(g=>show(g))),
      inParent=extraParent&&(s.id===mode||(s.groups||[]).includes(mode)),
      // Existing standalone SKU views keep their established original
      // representative geometry; only new standalone articles use extras.
      inSingle=!isGroup&&!extraParent&&!distributorCoreIds.has(s.id)&&mode===s.id&&s.standalone!==false;
     if(inGroup||inParent)return true;
     if(!inSingle||extraSeenIds.has(s.id))return false;
     extraSeenIds.add(s.id);return true;
    }),
    externalDriveActive=isGroup&&extraVisible.some(e=>e.variant),externalHitch=externalDriveActive&&selectedVariant==='short'&&show('hitch'),
    extraStageNames=[...new Set(extraVisible.flatMap(s=>distributorMoves(s).filter(m=>!m.onlyGroup||isGroup).map(m=>m.stage||'extra-strip')))],
    extraOrderedStages=[...distributorExtraStageOrder.filter(k=>extraStageNames.includes(k)),...extraStageNames.filter(k=>!distributorExtraStageOrder.includes(k))],
    extraPhases=extraOrderedStages.map(k=>[k,(extraParent||isGroup)?(distributorExtraStageWeights[k]||.8):0]),
    extraPrePhases=extraPhases.filter(([k])=>!distributorPostClutchStage(k)),extraPostPhases=extraPhases.filter(([k])=>distributorPostClutchStage(k)),
    staged=structural||shaftFittings||extraGroupSelected||extraParent,phases=sequence(spread,[['external-hitch',externalHitch?.65:0],...extraPrePhases,['upper-fasteners',funnelSelected?1.55:0],['guide-release',guideRelease?1.05:0],['upper-lift',upperSelected?1.6:0],['runner-strip',isGroup&&runnerSelected?1.7:0],['clutch',clutchSelected?2.5:0],...extraPostPhases,['pulley-fasteners',pulleyHardware?1.65:0],['shaft-fittings',shaftFittings?1.05:0],['shaft',shaftSelected&&structural?1.1:0],['wheel',hasPulley?1:0],['tube-pins',carriagePinsSelected?.85:0],
     ['front-release',frontSelected||anyTight||hasTracking?1.55:0],['front-slide',hasTube&&frontSelected?.85:0],
     ['tube',hasTube?.7:0],['cast-fasteners',castHardware?1:0],['cast-shafts',castShafts?1.1:0],['cast',castSelected?2.2:0],['front-strip',frontSelected||anyTight?2.5:0]]);
   const clutchQ=staged?phases('clutch'):spread,
    springPose=isGroup?groupMotion(clutchQ):fullClutchMotion(isAssembly?spread:1),coreSpread=isAssembly?springPose.core:spread;
   const qCast=castingOnly?spread:structural?phases('cast'):spread,
    qFront=frontOnly||tightOnly?spread:structural?phases('front-strip'):spread,
    qRelease=frontOnly?step(spread,0,.20):structural?phases('front-release'):spread;
   if(isAssembly||springOnly)updateSpring(isAssembly?springPose.relaxed:1,isAssembly?springPose.lift:0,isAssembly?springPose.detach:1);
   // After the spring is released, separate the other components simultaneously along their common axis.
   // At full coreSpread their free visual gaps are approximately the same.
   const discGap=isAssembly?36*coreSpread:0;
   const linerGap=(isAssembly||pinionOnly)?54*coreSpread:0;
   const sleeveGap=isAssembly?56*coreSpread:0;
   const washerGap=isAssembly?27*coreSpread:0,frictionGap=isAssembly?54*coreSpread:0,wormGap=isAssembly?81*coreSpread:0,washer2Gap=isAssembly?135*coreSpread:0;
   const thread=clutchThreadPose(isAssembly?coreSpread:0);
   const pull=isAssembly&&(!isGroup||shaftSelected||structural)?-(structural?390:234)*coreSpread:0;
   const discOffset=pull-discGap/2,steelOffset=pull+discGap/2,bronzeOffset=steelOffset+linerGap,sleeveOffset=bronzeOffset+sleeveGap,frictionOffset=discOffset-frictionGap,washerOffset=discOffset-washerGap,wormOffset=discOffset-wormGap,drivePlateOffset=isAssembly?wormOffset+thread.relative:0,washer2Offset=discOffset-washer2Gap+washer2Seat;
   const springOffset=isAssembly?pull+springPose.offset:0;
   const thrustOffset=isAssembly?pull+155*coreSpread:0;
   const nutOffset=isAssembly?pull-nutTravel*springPose.nutQ-162*coreSpread:0;
   const nutAngle=isAssembly?nutInitialAngle+TAU*nutTravel/nutPitch*springPose.nutQ:0;
   const springBottom=isAssembly?springInfo.clipY-springKeyT+springOffset:0;
   const hitchOffset=isAssembly?Math.min(springPose.hitchYoffset,(springBottom-19-hitchY)*springCl(springPose.local/.035)):0;
   const hitchBottom=isAssembly?hitchY+hitchOffset-hitchR:0;
   const center=hitchOnly?hitchY:shaftOnly?(shaftTip+shaftEnd)/2:nutOnly?(nutTop+nutBottom)/2:thrustOnly?(thrustHigh+thrustLow)/2:springOnly?(springInfo.clipY+springInfo.hookY)/2:plateOnly?5:isAssembly?(Math.max(shaftEnd,thrustHigh+thrustOffset,sleeveHigh+sleeveOffset)+Math.min(shaftTip,springBottom,nutBottom+nutOffset,hitchBottom,assemblyBottom+discOffset-washer2Gap))/2:wormOnly?(wormTop+wormBottom)/2:drivePlateOnly?(dpBottom+dpTop)/2:frictionOnly?(frictionBottom+frictionTop)/2:washerOnly?(washerBottom+washerTop)/2:sleeveOnly?(sleeveLow+sleeveHigh)/2:16.5+linerGap/2;
   const base=hitchOnly?.032:shaftOnly?.0068:(nutOnly||thrustOnly)?.077:springOnly?.023:washerOnly?.079:wormOnly?.052:(pinionOnly||bushingOnly||sleeveOnly)?.037:.016;
   const fit=isAssembly?Math.min(1,100/(100+Math.max(Math.abs(springInfo.slide)*1.1,Math.max(0,springPose.hitchX-50)*.85)),100/(Math.max(shaftEnd,thrustHigh+thrustOffset,sleeveHigh+sleeveOffset)-Math.min(shaftTip,springBottom,nutBottom+nutOffset,hitchBottom,assemblyBottom+discOffset-washer2Gap)+12*coreSpread)):pinionOnly?35/(35+linerGap):1;
   const items=[];
   const queue=(m,dy,angle=0,dx=0,dz=0,pose=null)=>items.push({m,dy,angle,dx,dz,pose});
   for(const e of extraVisible){
    if(!e.m)e.m=mesh(e.geo);
    const o=[0,0,0];let angle=0;
    for(const stepSpec of distributorMoves(e)){
     if(stepSpec.onlyGroup&&!isGroup)continue;
     const q=(isGroup||extraParent)?phases(stepSpec.stage||'extra-strip'):0,m=distributorExtraMotion(stepSpec,q);
     for(let k=0;k<3;k++)o[k]+=m.off[k];angle+=m.angle;
    }
    const park=variantBoth&&e.variant==='long'?160:0;
    queue(e.m,o[1],angle,o[0]+park,o[2],e.axis||e.pivot?{axis:e.axis||[0,-1,0],pivot:e.pivot||[0,0,0]}:null);
   }
   // Figure 6-9 / 6-10. The upper metalwork MUST clear the belt wheel
   // before it can lift out of the fork. Free the stop and the small
   // mounting fasteners, move funnels outboard, then raise the complete
   // runner. Its long transverse bolt is removed only in open space.
   const fastQ=funnelSelected?phases('upper-fasteners'):0,upperQ=upperSelected?phases('upper-lift'):0,
    runnerQ=runnerOnly?spread:runnerSelected?phases('runner-strip'):0;
   const uBump=step(fastQ,0,.12),uNutTurn=step(fastQ,.04,.17),uNutOut=step(fastQ,.17,.28),
    uNutPark=step(fastQ,.28,.38),uBoltTurn=step(fastQ,.38,.56),uBoltOut=step(fastQ,.56,.73),
    uBoltPark=step(fastQ,.73,.80),uWashOut=step(fastQ,.80,.93),uWashPark=step(fastQ,.93,1),
    qSide=step(upperQ,0,.40),qSheet=step(upperQ,.38,.81),qRunnerLift=step(upperQ,.55,1);
   const runnerLift=runnerOnly?0:200*qRunnerLift,thread14=25.4*gearScale/20;
   const qRunnerNut=step(runnerQ,0,.14),qRunnerNutOut=step(runnerQ,.14,.24),qRunnerNutPark=step(runnerQ,.24,.34),
    qRunnerBolt=step(runnerQ,.34,.54),qRunnerBoltPark=step(runnerQ,.54,.64),qGuide=step(runnerQ,.64,.78),
    qRunnerWasher=step(runnerQ,.78,.87),qRunnerSpacer=step(runnerQ,.87,.96),qRunnerInner=step(runnerQ,.94,1);
   const nutExtra=()=>isGroup&&show('tightnut');
   for(const [id,list] of Object.entries(upperBuffers)){
    const isRunner=runnerIds.includes(id),visible=mode===id||isGroup&&show(id)||isRunner&&runnerAll||
     (id==='tripnut'&&isGroup&&(show('tripbracket')||show('tripbolt')||show('tripbumper')||funnelSelected&&nutExtra()))||(id==='runnernut'&&isGroup&&(show('rearrunner')||show('runnerbolt')||runnerSelected&&nutExtra()));
    if(!visible)continue;
    const count=upperOnly&&!runnerOnly?1:isGroup&&(upperSelected||runnerAll)?list.length:runnerAll?list.length:1;
    for(let j=0;j<count;j++){
     const m=list[j],B=m.bounds,C=B.lo.map((n,k)=>(n+B.hi[k])/2),side=C[1]>103?1:-1,
      pivot=[C[0],0,C[2]],axis=[0,-1,0];
     let dx=0,dy=0,dz=isRunner?runnerLift:0,angle=0;
     if(id==='tripbumper')dz=44*uBump;
     else if(id==='funnelkeps'||id==='tripnut'){
      // Button-screw Keps nuts face in; bracket Stover nuts face out.
      const dir=id==='tripnut'?side:-side;
      dy=dir*(5.8*uNutTurn+17*uNutOut);angle=dir*TAU*5.8/thread14*uNutTurn;dz=100*uNutPark;dx=250*uNutPark;
     }else if(id==='tripbolt'){
      // The bracket slides off the freed screws. With the main wheel
      // present, pull the inward-facing screws only once clear of it.
      const w=hasPulley?phases('wheel'):fastQ,
       turn=hasPulley?step(w,.78,.84):uBoltTurn,out=hasPulley?step(w,.84,.95):uBoltOut,
       park=hasPulley?step(w,.95,1):uBoltPark;
      dy=-side*(12*turn+45*out);angle=-side*TAU*12/thread14*turn;dz=32*park;
     }else if(id==='funnelbolt'){
      dy=side*(12*uBoltTurn+45*uBoltOut);angle=side*TAU*12/thread14*uBoltTurn;dz=32*uBoltPark;
     }else if(id==='funnelwasher'){
      dy=side*34*uWashOut;dz=23*uWashPark;
     }else if(id==='tripbracket'){
      dy=side*85*qSide;dz=160*qSheet;
     }else if(id==='tripspacer'){
      dy=side*63*qSide;dz=135*qSheet;
     }else if(id==='funnel10'||id==='funnel7'){
      dy=side*105*qSide;dz=205*qSheet;
     }else if(id==='runnernut'){
      dy=-6*qRunnerNut-48*qRunnerNutOut;angle=-TAU*6/thread14*qRunnerNut;dz-=60*qRunnerNutPark;
     }else if(id==='runnerbolt'){
      dy=116*qRunnerBolt;dz+=70*qRunnerBoltPark;
     }else if(id==='runnerleft'||id==='runnerright'){
      dy=side*72*qGuide;
     }else if(id==='runnerwasher'){
      dy=side*50*qRunnerWasher;dz+=18*qRunnerWasher;
     }else if(id==='runnerouter'){
      dy=side*35*qRunnerSpacer;dz-=24*qRunnerSpacer;
     }else if(id==='runnerinner'){
      dz-=80*qRunnerInner;
     }
     queue(m,dy,angle,dx,dz,{axis,pivot});
    }
   }
   if((isAssembly||plateOnly)&&show('plate'))for(const m of pm)queue(m,discOffset);
   if((isAssembly||pinionOnly)&&show('pinion'))queue(gm[0],steelOffset);
   if((isAssembly||pinionOnly||bushingOnly)&&show('bushing'))queue(gm[1],bronzeOffset);
   if((isAssembly||sleeveOnly)&&show('sleeve'))queue(gm[2],sleeveOffset);
   if((isAssembly||frictionOnly)&&show('friction'))queue(gm[3],frictionOffset);
   if((isAssembly||washerOnly)&&show('washer'))queue(gm[4],washerOffset);
   if((isAssembly||drivePlateOnly)&&show('driveplate'))queue(gm[5],drivePlateOffset,isAssembly?thread.angle:0);
   if((isAssembly||wormOnly)&&show('worm'))queue(gm[6],wormOffset);
   if(isAssembly&&show('washer'))queue(gm[4],washer2Offset);
   if((isAssembly||springOnly)&&show('spring'))queue(springBuffer,springOffset,isAssembly?PI:0);
   if((isAssembly||nutOnly)&&show('nut'))queue(nutBuffer,nutOffset,nutAngle);
   if((isAssembly||thrustOnly)&&show('thrust'))queue(thrustBuffer,thrustOffset);
   // Shaft exits its bearing bores axially, THEN parks away from the
   // bearing-removal corridor. The wheel remains in the fork until the
   // entire shaft (including its inner end) has cleared the outer fork.
   const shaftQ=structural?phases('shaft'):0,
    shaftTravel=shaftSelected&&structural?195*step(shaftQ,0,.78):0,
    shaftPark=shaftSelected&&structural?120*step(shaftQ,.78,1):0,
    wheelQ=hasPulley?phases('wheel'):0,
    wheelLift=hasPulley?140*step(wheelQ,0,.72):0,
    wheelPark=hasPulley?98*step(wheelQ,.72,1):0;
   const shaftFittingQ=shaftOnly?spread:shaftFittings?phases('shaft-fittings'):0;
   // The transverse spring pin exits FIRST. Only then can the expanded
   // circlip leave the groove and clear the end. Park both off-axis so
   // the next phase's axial shaft withdrawal cannot pass through them.
   const pinOut=step(shaftFittingQ,0,.38),ringExpand=step(shaftFittingQ,.38,.46),
    ringPull=step(shaftFittingQ,.46,.70),ringPark=step(shaftFittingQ,.70,1),
    ringK=1+.075*ringExpand*(1-step(shaftFittingQ,.61,.70));
   if(shaftAll||mode==='shaftbody'||isGroup&&show('shaftbody'))queue(shaftBuffer,shaftTravel,0,shaftPark);
   if(shaftAll||mode==='shaftrollpin'||isGroup&&show('shaftrollpin'))queue(shaftPinBuffer,0,0,-51*pinOut,0);
   if(shaftAll||mode==='shaftring'||isGroup&&show('shaftring'))queue(shaftRingBuffer,37*ringPull,0,-85*ringPark,0,{scale:[ringK,1,ringK],center:[0,shaftRingY,0]});
   // The cross bolt actually locks pulley to shaft. Remove its thin
   // flexloc nut along the thread, then far washer, then bolt, then near
   // washer. No shaft or wheel movement can start before this phase ends.
   const qPulley=pulleyHardware?phases('pulley-fasteners'):0,qCastFast=castHardware?phases('cast-fasteners'):0,qCastShaft=castShafts?phases('cast-shafts'):0;
   // A bolt/nut removed radially cannot pass through the large pulley rim.
   // Withdraw just past the hub, slide out through the OPEN near face,
   // and only then park sideways outside the rim.
   const pNutTurn=step(qPulley,0,.14),pNutExit=step(qPulley,.14,.24),pNutPark=step(qPulley,.24,.30),
    pWashUnseat=step(qPulley,.30,.36),pWashExit=step(qPulley,.36,.43),pWashPark=step(qPulley,.43,.47),
    pBoltOut=step(qPulley,.47,.64),pBoltExit=step(qPulley,.64,.78),pBoltPark=step(qPulley,.78,.84),
    pNearWashOut=step(qPulley,.84,.89),pNearWashExit=step(qPulley,.89,.96),pNearWashPark=step(qPulley,.96,1);
   const nutPitch10=25.4*gearScale/24,nutTravel10=6.2;
   if((isGroup&&show('pulleynut'))||mode==='pulleynut'){
    queue(hardwareBuffers.pulleynut[0],-60*pNutExit,-TAU*nutTravel10/nutPitch10*pNutTurn,nutTravel10*pNutTurn+55*pNutPark,0,{axis:[1,0,0],pivot:[0,pulleyFixY,0]});
   }
   if((isGroup&&show('pulleybolt'))||mode==='pulleybolt')queue(hardwareBuffers.pulleybolt[0],-53*pBoltExit,0,-33*pBoltOut-38*pBoltPark,0);
   if((isGroup&&show('pulleywasher'))||mode==='pulleywasher'){
    queue(hardwareBuffers.pulleywasher[0],-37*pNearWashExit,0,-8*pNearWashOut-34*pNearWashPark,0);
    if(isGroup&&(hasPulley||shaftSelected||pulleyHardware))queue(hardwareBuffers.pulleywasher[1],-37*pWashExit,0,8*pWashUnseat+35*pWashPark,0);
   }
   // Cam and arm shafts: both retaining screws are backed out on their
   // real 5/16-18 threads, then washers separated; only then pull each
   // shaft out toward -Y and park it off the bearing removal axes.
   const castTurn=step(qCastFast,0,.34),castBoltOut=step(qCastFast,.34,.53),castBoltPark=step(qCastFast,.53,.68),
    castWashOut=step(qCastFast,.68,.87),castWashPark=step(qCastFast,.87,1),castShaftPull=step(qCastShaft,0,.72),castShaftPark=step(qCastShaft,.72,1),
    castThreadPitch=25.4*gearScale/18,castThreadTravel=10;
   if((isGroup&&show('castshaftbolt'))||mode==='castshaftbolt'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++){
     const C=j?castArm:castCam;
     queue(hardwareBuffers.castshaftbolt[j],castThreadTravel*castTurn+65*castBoltOut,TAU*castThreadTravel/castThreadPitch*castTurn,55*castBoltPark,0,{axis:[0,-1,0],pivot:[-C[0],0,C[1]]});
    }
   }
   if((isGroup&&show('castshaftwasher'))||mode==='castshaftwasher'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++)queue(hardwareBuffers.castshaftwasher[j],42*castWashOut,0,-43*castWashPark,0);
   }
   for(const id of ['camshaft','armshaft'])if((isGroup&&show(id))||mode===id)queue(hardwareBuffers[id][0],-100*castShaftPull,0,85*castShaftPark);
   // Bearing seats never travel with the bearing itself. Both an assembly
   // card and a multiselection have exactly the same local removal paths.
   for(const id of castPieceIds){
    if(!castAll&&mode!==id&&!(isGroup&&show(id)))continue;
    const list=castPieceBuffers[id],count=castAll||hasBaseCast?list.length:1;
    for(let j=0;j<count;j++){
     const part=list[j],q=castAll||hasBaseCast||isGroup?qCast:0;
     const [dx,dy,dz]=castingRemoval(id,j,part,q);
     queue(part.m,dy,0,dx,dz,castingRingPose(id,j,part.m,q));
    }
   }
   if(pulleyOnly||hasPulley)queue(pulleyBuffer,0,0,wheelPark,wheelLift);
   // Withdraw all selected transverse spring pins along their drilled
   // axis BEFORE either the carriage or the tube can move longitudinally.
   // In a single article view display one pin; show all four in the full assembly.
   if(carriagePinOnly||carriagePinsSelected){
    const idx=carriagePinOnly?[0]:hasTube||castSelected&&frontSelected?[0,1,2,3]:castSelected?[0,1]:frontSelected?[2,3]:[0],
      q=carriagePinsSelected?phases('tube-pins'):0;
    for(const j of idx)queue(carriagePinBuffers[j],(69+3*(j%2))*step(q,0,1));
   }
   // Remove the carriage from the tube before withdrawing the tube from
   // its root socket. Both travel along the actual inclined tube axis.
   const tubeTravel=hasTube?110*phases('tube'):0,
    frontTravel=frontSelected&&hasTube?105*phases('front-slide')+tubeTravel:0;
   if(tubeOnly||hasTube)queue(tubeBuffer,0,0,-carriageCos*tubeTravel,carriageSin*tubeTravel);
   const frontAx=frontTravel,fx=-carriageCos*frontAx,fz=carriageSin*frontAx;
   const rollerQ=frontOnly?step(spread,.20,1):qFront;
   const frontBoltQ=step(rollerQ,0,.18),rollerOut=step(rollerQ,.18,.37),cupOut=step(rollerQ,.18,.38);
   const lowerNutQ=step(rollerQ,0,.13),lowerBoltQ=step(rollerQ,.13,.33),
    lowerSleeveQ=step(rollerQ,.33,.44),lowerTubeQ=step(rollerQ,.65,.83);
   function frontQueue(m,id,j,animate){
    let dy=0,dx=fx,dz=fz,angle=0;
    const centerX=(m.bounds.lo[0]+m.bounds.hi[0])/2,centerZ=(m.bounds.lo[2]+m.bounds.hi[2])/2;
    const centerY=(m.bounds.lo[1]+m.bounds.hi[1])/2,side=centerY<carriageRootY?-1:1;
    if(animate){
     // The three guide-ear screws must be withdrawn BEFORE the
     // rear runner is lifted. The solitary 7-side locknut comes off first.
     if(guideRelease&&(id==='guidebolt'||id==='guidenut')){
      const q=phases('guide-release'),pitch=25.4*gearScale/20;
      dx=0;dz=0;
      if(id==='guidenut'){
       const turn=step(q,0,.16),out=step(q,.16,.32);
       dy=-side*(5.8*turn+23*out);angle=-side*TAU*5.8/pitch*turn;
       dz=-70*step(q,.32,.42);
      }else{
       const turn=step(q,.42,.64),out=step(q,.64,.90);
       dy=side*(12*turn+55*out);angle=side*TAU*12/pitch*turn;
      }
     }else if(id==='guidenut'){
      const turn=step(rollerQ,0,.12),out=step(rollerQ,.12,.24);
      dy=-side*(5.8*turn+30*out);angle=-side*TAU*5.8/(25.4*gearScale/20)*turn;dz-=40*step(rollerQ,.24,.32);
     }else if(id==='frontbolt'||id==='guidebolt'){
      const q=id==='guidebolt'?step(rollerQ,.24,.42):frontBoltQ,turn=step(q,0,.6);angle=side*TAU*10*turn;
      dy=side*(10*(25.4*gearScale/20)*turn+48*step(q,.6,1));
     }else if(['frontconcentric','fronteccentric','frontbearing'].includes(id))dy=-side*(38+6*j)*rollerOut;
     else if(id==='frontcup')dy=side*42*cupOut;
     else if(id==='lowerNut'){const turn=step(lowerNutQ,0,.6),travel=6*tightPitch*turn;angle=-TAU*6*turn;dy=-travel-95*step(lowerNutQ,.6,1);dz-=40*step(lowerNutQ,.82,1)}
     else if(id==='lowerBolt'){dy=110*step(lowerBoltQ,0,.78);dz-=75*step(lowerBoltQ,.78,1)}
     else if(id==='postsleeve'){dy=-44*step(lowerSleeveQ,0,.60);dz-=30*step(lowerSleeveQ,.60,1)}
     else if(id==='lowerSpacer')dy=-86*step(lowerTubeQ,0,.48);
     else if(id==='lowerTube')dy=92*step(lowerTubeQ,.48,1);
    }
    // Rotation axis is the screw's own bore, never the world origin.
    dx+=centerX-(centerX*Math.cos(angle)-centerZ*Math.sin(angle));
    dz+=centerZ-(centerX*Math.sin(angle)+centerZ*Math.cos(angle));
    queue(m,dy,angle,dx,dz);
   }
   for(const id of [...frontPieceIds,'lowerTube','lowerSpacer','lowerBolt','lowerNut']){
    const target={guidenut:'tightnut',lowerTube:'tighttube',lowerSpacer:'tightspacer',lowerBolt:'tightbolt',lowerNut:'tightnut'}[id]||id;
    const lower=id.startsWith('lower');
    if(!frontAll&&mode!==id&&!(isGroup&&show(target)&&(!lower||hasFrontCast)))continue;
    const list=frontPieceBuffers[id],count=frontAll||hasFrontCast?list.length:Math.min(1,list.length);
    for(let j=0;j<count;j++)frontQueue(list[j],id,j,frontAll||isGroup);
   }
   if(frontAll||trackingOnly||hasTracking){
    // Manual specifies freeing the casting end before the tracking
    // notch. The C-shaped free tip rotates out underneath the lip.
    const assembled=frontAll||frontSelected||anyTight,Q=assembled?qRelease:1,
     r=trackingRemovalPose(Q);
    updateTrackingSpring(assembled?r.relax:1,assembled?r.lift:0,assembled?r.hook:1,assembled?r.unthread:0,assembled?r.shift:0);
    queue(frontTensionBuffer,assembled?r.off[1]:0,0,fx+(assembled?r.off[0]:0),fz+(assembled?r.off[2]:0));
   }
   // Tightener disassembly: remove BOTH pin assemblies before either
   // link can leave. Park bolts off the link axes after axial extraction.
   const tightAll=frontAll||tightOnly||hasTight;
   const t=tightOnly?spread:frontOnly?step(spread,.20,1):qFront;
   const nutTurn=step(t,0,.10),nutRelease=step(t,.10,.16),
    boltPull=step(t,.16,.31),boltPark=step(t,.31,.37),
    linkPull=step(t,.44,.60),spacerPull=step(t,.60,.73),tubePull=step(t,.73,.86),free=step(t,.86,1);
   const offs={tightnut:-5*nutTurn-105*nutRelease,tightbolt:118*boltPull,tighttube:85*tubePull,tightspacer:-85*spacerPull,tightroller:0,tightbracket:0,tightlink:130*linkPull,tightlink2:-130*linkPull};
   for(const id of [...tightIds,'tightlink2']){
    const target=id==='tightlink2'?'tightlink':id;
    if(!(tightAll||(isGroup&&show(target))||mode===id))continue;
    if(id==='tightlink2'&&tightPartOnly)continue;
    const pairMove=['tightroller','tightbracket'].includes(id)?step(free,0,.55):0,
     lift=id==='tightbracket'?52*step(free,.55,1):0,
     park=id==='tightbolt'?75*boltPark:id==='tightnut'?-45*step(t,.16,.30):0;
    const spin=id==='tightnut'?-TAU*5/tightPitch*nutTurn:0;
    const pivot=carriageMap([uc,tS,tV]),cx=-pivot[0],cz=pivot[2];
    const dx=cx-(cx*Math.cos(spin)-cz*Math.sin(spin)),dz=cz-(cx*Math.sin(spin)+cz*Math.cos(spin));
    queue(tightBuffers[id],offs[id],spin,fx+90*pairMove+(-carriageCos*.98+carriageSin*.2)*lift+dx,fz+60*pairMove+(carriageSin*.98+carriageCos*.2)*lift+dz+park);
   }
   if((isAssembly||hitchOnly)&&show('hitch')&&!(externalDriveActive&&selectedVariant==='long')){if(externalHitch)queue(hitchBuffer,0,0,87*phases('external-hitch'));else queue(hitchBuffer,hitchOffset,0,isAssembly?springPose.hitchX:0);}
   let groupCenter=null,groupScale=0;
   if((isGroup||extraMode||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&items.length){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const {m,dy,angle,dx,dz,pose} of items){
     const B=m.bounds,a=Math.cos(angle),b=Math.sin(angle),axis=pose?.axis||[0,-1,0],pivot=pose?.pivot||[0,0,0],sc=pose?.scale||[1,1,1],ct=pose?.center||[0,0,0];
     for(const x of [B.lo[0],B.hi[0]])for(const z of [B.lo[2],B.hi[2]])for(const y of [B.lo[1],B.hi[1]]){
      const r=[x,y,z].map((n,k)=>ct[k]+(n-ct[k])*sc[k]-pivot[k]),cr=cross(axis,r),d=dot(axis,r),v=r.map((n,k)=>pivot[k]+n*a+cr[k]*b+axis[k]*d*(1-a)+[dx,dy,dz][k]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j])}
     }
    }
    groupCenter=lo.map((v,i)=>(v+hi[i])/2);const span=Math.max(12,...hi.map((v,i)=>v-lo[i]));groupScale=1.58/span;
   }
   cameraBaseScale=((isGroup||extraMode||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&groupScale?groupScale:base*fit)*Math.min(1,w/h);renderFocus=focus||groupCenter||[0,center,0];
   gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.scale,cameraBaseScale*zoom);
   for(const {m,dy,angle,dx,dz,pose} of items){
    gl.uniform3f(uniforms.partScale,...(pose?.scale||[1,1,1]));gl.uniform3f(uniforms.partCenter,...(pose?.center||[0,0,0]));gl.uniform3f(uniforms.partAxis,...(pose?.axis||[0,-1,0]));gl.uniform3f(uniforms.partPivot,...(pose?.pivot||[0,0,0]));
    gl.uniform1f(uniforms.partAngle,angle);gl.uniform3f(uniforms.offset,dx-renderFocus[0],dy-renderFocus[1],dz-renderFocus[2]);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);if(!m.loaded){gl.bufferData(gl.ARRAY_BUFFER,m.source instanceof Float32Array?m.source:new Float32Array(m.source),gl.STATIC_DRAW);m.loaded=true;}for(const [a,i] of [[p,0],[n,12],[c,24]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i)}gl.drawArrays(gl.TRIANGLES,0,m.count);
   }
  });
 }
 const points=new Map();
 const gesture=()=>{
  const [a,b]=points.values();if(!a||!b)return null;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(-(b.y-a.y),b.x-a.x)};
 };
 let previousGesture=null,lastTap=null;
 cv.addEventListener('pointerdown',e=>{
  if(points.size>=2)return;cv.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,button:e.button,type:e.pointerType,time:Date.now(),multi:points.size>0});
  if(points.size===2){for(const p of points.values())p.multi=true;previousGesture=gesture();lastTap=null}
 });
 cv.addEventListener('pointermove',e=>{
  const p=points.get(e.pointerId);if(!p)return;const old={x:p.x,y:p.y};p.x=e.clientX;p.y=e.clientY;
  if(points.size===1){
   const dx=p.x-old.x,dy=p.y-old.y;
   if(panMode||p.button===1||p.button===2||e.shiftKey)panBy(dx,dy);
   else{const r=rect(),d=arcballDelta(arcballPoint(old.x,old.y,r),arcballPoint(p.x,p.y,r));if(d){orientation=ortho(matMul(d,orientation));changedView()}}
  }else if(points.size===2){
   const g=gesture(),oldG=previousGesture;
   if(oldG&&g){panBy(g.x-oldG.x,g.y-oldG.y);if(g.d>10&&oldG.d>10){let a=g.angle-oldG.angle;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>.001)rollBy(a);zoomTo(zoom*g.d/oldG.d,g.x,g.y)}}
   previousGesture=g;
  }
  render();
 });
 function focusAt(x,y){
  const r=rect();panBy(r.left+r.width/2-x,r.top+r.height/2-y);render();
 }
 function end(e){
  const p=points.get(e.pointerId);points.delete(e.pointerId);previousGesture=points.size===2?gesture():null;
  if(e.type==='pointerup'&&p?.type==='touch'&&!p.multi&&Math.hypot(p.x-p.sx,p.y-p.sy)<7&&Date.now()-p.time<270){
   if(lastTap&&Date.now()-lastTap.time<320&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<26){focusAt(p.x,p.y);lastTap=null}
   else lastTap={x:p.x,y:p.y,time:Date.now()};
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,end);
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('dblclick',e=>{e.preventDefault();focusAt(e.clientX,e.clientY)});
 cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);render()},{passive:false});
 cv.addEventListener('keydown',e=>{
  const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','q','e','Q','E'].includes(k))return;e.preventDefault();
  if(k==='+'||k==='=')zoomTo(zoom*1.15);else if(k==='-')zoomTo(zoom/1.15);else if(k.toLowerCase()==='q'||k.toLowerCase()==='e')rollBy(k.toLowerCase()==='q'?.13:-.13);
  else if(e.shiftKey||panMode)panBy(k==='ArrowLeft'?-32:k==='ArrowRight'?32:0,k==='ArrowUp'?-32:k==='ArrowDown'?32:0);
  else{const axis=k==='ArrowLeft'||k==='ArrowRight'?[0,1,0]:[1,0,0],a=(k==='ArrowLeft'||k==='ArrowDown')?-.12:.12;orientation=ortho(matMul(axisRot(axis,a),orientation));changedView()}
  render();
 });
 const observer='ResizeObserver'in window?new ResizeObserver(render):null;observer?.observe(cv);window.addEventListener('resize',render);render();
 return {selection:()=>mode,destroy(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',render);for(const m of [...pm,...gm,springBuffer,nutBuffer,thrustBuffer,shaftBuffer,shaftPinBuffer,shaftRingBuffer,hitchBuffer,castingBuffer,pulleyBuffer,tubeBuffer,...carriagePinBuffers,frontTensionBuffer,...Object.values(hardwareBuffers).flat(),...Object.values(upperBuffers).flat(),...Object.values(tightBuffers),...Object.values(frontPieceBuffers).flat(),...Object.entries(castPieceBuffers).filter(([id])=>id!=='basecast').flatMap(([,list])=>list.map(p=>p.m))])gl.deleteBuffer(m.b);for(const e of distributorExtraBuffers)if(e.m)gl.deleteBuffer(e.m.b);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);select.remove();root.replaceChildren()}};
}
window.smbManual3d={mount};
})();
