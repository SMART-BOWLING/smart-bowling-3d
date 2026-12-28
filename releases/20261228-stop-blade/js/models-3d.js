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
 // shank, only one prong S-formed, and parallel terminal contact land.
 // Source: OEM WCS-070006691 and WCS-090006668 front/rear photos, manual 6-5,
 // official catalogue 2.5 x 1 x .25 in overall envelope; CAD proportions estimated.
 const stopBladeData=[7704,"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//9lArICeiEPAABjArECfhAI8v95Ap8CEnkj9f94Ap8CJHUi9/93Ap4CNW8h+f92Ap4CRWce+v91Ap4CU1wb/P9zAp0CYFAX/f9yAp0Ca0IT//9wApwCdDMP//9uApsCeiIKAABsApsCfhEF8v9+AoYCEnwS9f9+AoYCJHkR9/99AoUCNXIQ+f98AoUCRWoP+v96AoUCU18O/P95AoUCYFIM/f93AoUCa0QK//91AoQCdDQH//9zAoQCeiMFAABxAoQCfhIDUv+l9mH8AACBUP/I9mH87wCCUv/I9mH8AACBUP+l9mH88ACCUv+C9mH8AACBUP+C9mH88ACCUv9f9mH8AACBUP9f9mH88QCCUv889mH8AACBUP889mH88QCCUv8Z9mH8AACBUP8Z9mH88QCCUv/29WH8AACBUP/29WH88gCCUv/T9WH8AACBUP/T9WH88gCCUv+w9WH8AACBUP+w9WH88wCCUv+N9WH8AACBUP+N9WH88wCCUv9q9WH8AACBUP9q9WH88wCCUv9H9WH8AACBUP9H9WH89ACCUv8k9WH8AACBUf8k9WH89ACCUv8B9WH8AACBUf8B9WH89QCCUv/e9GH8AACBUf/e9GH89QCBUv+79GH8AACBUf+79GH89QCBUv+Y9GH8AACBUf+Y9GH89gCBUv919GH8AACBUf919GH89gCBUv9S9GH8AACBUf9S9GH89wCBUv8v9GH8AACBUf8v9GH89wCBUv8M9GH8AACBUf8M9GH89wCBUv8s8WH8AACBUP+l9mH87wCCTv/I9mH83wCFTv+l9mH83wCFUP+C9mH87wCCTv+C9mH84ACFUP9f9mH87wCCTv9f9mH84ACFUP889mH87wCCTv889mH84QCFUP8Z9mH87wCCTv8Z9mH84QCFUP/29WH87wCCTv/29WH84QCFUP/T9WH87wCCTv/T9WH84gCFUP+w9WH87wCCTv+w9WH84gCFUP+N9WH87wCCTv+N9WH84gCFUP9q9WH87wCCTv9q9WH84wCEUP9H9WH87wCCTv9H9WH84wCEUP8k9WH87wCCTv8k9WH84wCEUP8B9WH87wCCTv8B9WH85ACEUP/e9GH87wCCTv/e9GH85ACEUP+79GH87wCCT/+79GH85ACEUP+Y9GH87wCCT/+Y9GH85QCEUP919GH87wCCT/919GH85QCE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8v9f9mH8EQCC9P889mH8HwCF8v889mH8EQCC9P8Z9mH8HwCF8v8Z9mH8EQCC9P/29WH8HwCF8v/29WH8EQCC9P/T9WH8HgCF8v/T9WH8EQCC9P+w9WH8HgCF8v+w9WH8EQCC9P+N9WH8HgCF8v+N9WH8EQCC9P9q9WH8HQCE8v9q9WH8EQCC9P9H9WH8HQCE8v9H9WH8EQCC9P8k9WH8HQCE8v8k9WH8EQCC9P8B9WH8HACE8v8B9WH8EQCC9P/e9GH8HACE8v/e9GH8EQCC8/+79GH8HACE8v+79GH8EQCC8/+Y9GH8GwCE8v+Y9GH8EQCC8/919GH8GwCE8v919GH8EQCC8/9S9GH8GgCE8v9S9GH8EQCC8/8v9GH8GgCE8v8v9GH8EQCC8/8M9GH8GgCE8v8M9GH8EQCC8v8s8WH8EgCC9v+l9mL8MACL9v/I9mL8MQCL9v+C9mL8MACK9P+C9mH8IQCF9v9f9mL8MACK9P9f9mH8IQCF9v889mL8LwCK9P889mH8IQCF9v8Z9mL8LwCK9P8Z9mH8IQCF9v/29WL8LwCK9P/29WH8IQCF9v/T9WL8LgCK9P/T9WH8IQCF9v+w9WL8LgCK9P+w9WH8IQCF9v+N9WL8LgCK9P+N9WH8IgCG9v9q9WL8LgCJ9P9q9WH8IgCG9v9H9WL8LQCJ9P9H9WH8IgCG9v8k9WL8LQCJ9P8k9WH8IgCG9v8B9WL8LQCJ9P8B9WH8IgCG9v/e9GL8LACJ9P/e9GH8IgCG9v+79GL8LACJ9P+79GH8IgCG9f+Y9GL8LACJ9P+Y9GH8IgCG9f919GL8KwCJ9P919GH8IgCG9f9S9GL8KwCJ9P9S9GH8IgCG9f8v9GL8KwCI9P8v9GH8IgCG9f8M9GL8KgCI9P8M9GH8IgCG9f8s8WL8JACG+P+l9mP8PwCS+P/I9mP8QACS9v+l9mL8MQCL+P+C9mP8PwCS9v+C9mL8MQCL+P9f9mP8PwCS9v9f9mL8MQCL+P889mP8PgCR9v889mL8MQCL+P8Z9mP8PgCR9v8Z9mL8MQCL+P/29WP8PgCR9v/29WL8MQCL+P/T9WP8PgCR9v/T9WL8MQCL+P+w9WP8PQCR9v+w9WL8MQCL+P+N9WP8PQCR9v+N9WL8MgCL+P9q9WP8PQCR9v9q9WL8MgCL+P9H9WP8PQCQ9v9H9WL8MgCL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/v+w9Wn8bwDD//+N9Wv8dQDO/v+N9Wn8bwDD//9q9Wv8dQDO/v9q9Wn8bwDD//9H9Wv8dQDO/v9H9Wn8cADD//8k9Wv8dQDO/v8k9Wn8cADE//8B9Wv8dQDO/v8B9Wn8cADE///e9Gv8dQDO/v/e9Gn8cADE//+79Gv8dQDO/v+79Gn8cADE//+Y9Gv8dQDO/v+Y9Gn8cADF//919Gv8dQDO/v919Gn8cADF//9S9Gv8dQDO/v9S9Gn8cQDF//8v9Gv8dQDN/v8v9Gr8cQDF//8M9Gv8dADN/v8M9Gr8cQDG//8s8Wr8dADL//+l9m38ewDf///G9m38ewDf//+l9mv8dQDQ//+C9m38ewDf//+C9mv8dgDQ//9f9m38ewDf//9f9mv8dgDQ//889m38ewDf//889mv8dgDR//8Z9m38ewDf//8Z9mv8dgDR///29W38ewDf///29Wv8dgDR///T9W38ewDf///T9Wv8dgDS//+w9W38ewDf//+w9Wv8dgDS//+N9W38ewDe//+N9Wv8dgDS//9q9W38egDe//9q9Wv8dwDS//9H9W38egDe//9H9Wv8dwDT//8k9W38egDe//8k9Wv8dwDT//8B9W38egDe//8B9Wv8dwDT///e9G38egDe///e9Gv8dwDU//+79G38egDe//+79Gv8dwDU//+Y9G38egDe//+Y9Gv8dwDU//919G38egDe//919Gv8dwDV//9S9G38egDe//9S9Gv8dwDV//8v9G38egDe//8v9Gz8eADV//8M9G38egDe//8M9Gz8eADW//8s8Wz8egDcAACl9m/8fgDvAADF9m/8fgDvAACC9m/8fgDv//+C9m38ewDgAABf9m/8fgDv//9f9m38ewDgAAA89m/8fgDv//889m38ewDhAAAZ9m/8fgDvAAAZ9m38ewDhAAD29W/8fgDvAAD29W38ewDhAADT9W/8fgDvAADT9W38ewDiAACw9W/8fgDvAACw9W38ewDiAACN9W/8fgDvAACN9W38ewDiAABq9W/8fgDvAABq9W38fADjAABH9W/8fgDvAABH9W38fADjAAAk9W/8fgDvAAAk9W38fADjAAAB9W/8fgDvAAAB9W38fADkAADe9G/8fgDvAADe9G38fADkAAC79G/8fgDvAAC79G38fADkAACY9G/8fgDvAACY9G38fADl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jAB19J8DAAB/mQBS9J8DAAB/ogAv9J8DAAB/qAAM9J8DAAB/AAABAAIAAAACAAMABAADAAUABAAAAAMABgAFAAcABgAEAAUACAAHAAkACAAGAAcACgAJAAsACgALAAwACgAIAAkADQAKAAwADgAMAA8ADgAPABAADgANAAwAEQAOABAAEgAQABMAEgATABQAEgARABAAFQASABQAFgAUABcAFgAVABQAAQAYABkAAQAZAAIAGgAbAAEAGgABAAAAHAAdABsAHAAbABoAHgAfAB0AHgAdABwAIAAhAB8AIAAfAB4AIgAjACEAIgAhACAAJAAlACMAJAAjACIAJgAnACUAJgAlACQAKAApACcAKAAnACYAKgApACgAKgArACkALAAtACsALAAuAC0ALAArACoALAAvAC4AMAAAAAQAMAAaAAAAMQAcABoAMQAaADAAMgAeABwAMgAcADEAMwAgAB4AMwAeADIANAAiACAANAAgADMANQAkACIANQAiADQANgAmACQANgAkADUANwAoACYANwAmADYAOAAqACgAOAAoADcAOQA6AC8AOQAqADgAOQAvACwAOQAsACoAOwAEAAYAOwAwAAQAPAAwADsAPAAxADAAPQAxADwAPQAyADEAPgAyAD0APgAzADIAPwA0ADMAPwAzAD4AQAA0AD8AQAA1ADQAQQA1AEAAQQA2ADUAQgA3ADYAQgA2AEEAQwA4ADcAQwA3AEIARABFADoARAA6ADkARAA5ADgARAA4AEMARgAGAAgARgA7AAYARwA8ADsARwA7AEYASAA9ADwASAA8AEcASQA+AD0ASQA9AEgASgA/AD4ASgA+AEkASwBAAD8ASwA/AEoATABBAEAATABAAEsATQBBAEwATQBCAEEATgBDAEIATgBCAE0ATwBQAEUATwBDAE4ATwBFAEQATwBEAEMAUQAIAAoAUQBGAAgAUgBGAFEAUgBHAEYAUwBIAEcAUwBHAFIAVABIAFMAVABJAEgAVQBJAFQAVQBKAEkAVgBKAFUAVgBLAEoAVwBLAFYAVwBMAEsAWABMAFcAWABNAEwAWQBOAE0AWQBNAFgAWgBPAE4AWgBOAFkAWgBbAFAAWgBQAE8AXAAKAA0AXABRAAoAXQBRAFwAXQBSAFEAXgBSAF0AXgBTAFIAXwBUAFMAXwBTAF4AYABVAFQAYABUAF8AYQBWAFUAYQBVAGAAYgBXAFYAYgBWAGEAYwBXAGIAYwBZAFgAYwBYAFcAZABZAGMAZQBbAFoAZQBmAFsAZQBZAGQAZQBaAFkAZwANAA4AZwBcAA0AZwBdAFwAaABdAGcAaQBeAF0AaQBdAGgAagBeAGkAagBfAF4AawBgAF8AawBfAGoAbABhAGAAbABgAGsAbQBiAGEAbQBhAGwAbgBjAGIAbgBiAG0AbwBkAGMAbwBjAG4AcABmAGUAcABxAGYAcABlAGQAcABkAG8AcgAOABEAcgBnAA4AcwBnAHIAcwBoAGcAdABoAHMAdABpAGgAdQBpAHQAdQBqAGkAdgBqAHUAdgBrAGoAdwBrAHYAdwBsAGsAeABsAHcAeABtAGwAeQBtAHgAeQBuAG0AegBuAHkAegBvAG4AewBvAHoAewB8AHEAewBxAHAAewBwAG8AfQARABIAfQByABEAfgByAH0AfgBzAHIAfwBzAH4AfwB0AHMAgAB0AH8AgAB2AHUAgAB1AHQAgQB2AIAAggB3AHYAggB2AIEAgwB4AHcAgwB3AIIAhAB5AHgAhAB4AIMAhQB6AHkAhQB5AIQAhgB6AIUAhgB7AHoAhgB8AHsAhgCHAHwAiAB+AH0AiAASABUAiAAVABYAiAAWAIkAiACJAIoAiAB9ABIAiwB+AIgAiwCIAIoAjACKAI0AjACLAIoAjAB/AH4AjAB+AIsAjgB/AIwAjgCMAI0AjgCNAI8AjgCPAJAAjgCAAH8AkQCBAIAAkQCOAJAAkQCAAI4AkgCBAJEAkgCQAJMAkgCTAJQAkgCCAIEAkgCRAJAAlQCDAIIAlQCCAJIAlQCSAJQAlgCVAJQAlgCUAJcAlgCXAJgAlgCEAIMAlgCDAJUAmQCFAIQAmQCWAJgAmQCEAJYAmgCYAJsAmgCbAJwAmgCdAIcAmgCcAJ0AmgCGAIUAmgCHAIYAmgCZAJgAmgCFAJkAngACAJ8AngADAAIAoACfAKEAoACeAJ8AogChAKMAogCgAKEApACjAKUApACiAKMApgClAKcApgCkAKUAqACnAKkAqACmAKcAqgCpAKsAqgCoAKkArACrAK0ArACqAKsArgCsAK0ArgCtAK8AsACvALEAsACxALIAsACuAK8AsACyALMAtAAFAAMAtAADAJ4AtQCeAKAAtQC0AJ4AtgCgAKIAtgC1AKAAtwCiAKQAtwC2AKIAuACkAKYAuAC3AKQAuQCmAKgAuQC4AKYAugCoAKoAugC5AKgAuwCqAKwAuwC6AKoAvACsAK4AvAC7AKwAvQCzAL4AvQC8AK4AvQCwALMAvQCuALAAvwAHAAUAvwAFALQAwAC/ALQAwAC0ALUAwQDAALUAwQC1ALYAwgDBALYAwgC2ALcAwwC3ALgAwwDCALcAxADDALgAxAC4ALkAxQDEALkAxQC5ALoAxgC6ALsAxgDFALoAxwC7ALwAxwDGALsAyAC+AMkAyAC9AL4AyAC8AL0AyADHALwAygAJAAcAygAHAL8AywC/AMAAywDKAL8AzADAAMEAzADLAMAAzQDMAMEAzQDBAMIAzgDCAMMAzgDNAMIAzwDDAMQAzwDOAMMA0ADEAMUA0ADPAMQA0QDFAMYA0QDQAMUA0gDGAMcA0gDRAMYA0wDJANQA0wDIAMkA0wDHAMgA0wDSAMcA1QALAAkA1QAJAMoA1gDKAMsA1gDVAMoA1wDLAMwA1wDWAMsA2ADXAMwA2ADMAM0A2QDYAM0A2QDNAM4A2gDZAM4A2gDOAM8A2wDaAM8A2wDPANAA3ADbANAA3ADQANEA3QDRANIA3QDcANEA3gDSANMA3gDdANIA3gDUAN8A3gDTANQA4AAMAAsA4AALANUA4QDgANUA4QDVANYA4gDhANYA4gDWANcA4wDXANgA4wDiANcA5ADYANkA5ADjANgA5QDZANoA5QDkANkA5gDaANsA5gDlANoA5wDmANsA5wDcAN0A5wDbANwA6ADnAN0A6QDeAN8A6QDfAOoA6QDoAN0A6QDdAN4A6wAPAAwA6wAMAOAA7ADgAOEA7ADrAOAA7QDhAOIA7QDsAOEA7gDtAOIA7gDiAOMA7wDjAOQA7wDuAOMA8ADvAOQA8ADkAOUA8QDlAOYA8QDwAOUA8gDmAOcA8gDxAOYA8wDnAOgA8wDyAOcA9ADpAOoA9ADqAPUA9ADoAOkA9ADzAOgA9gAQAA8A9gDrAOwA9gAPAOsA9wD2AOwA+AD3AOwA+ADsAO0A+QD4AO0A+QDtAO4A+gDuAO8A+gD5AO4A+wD6AO8A+wDvAPAA/AD7APAA/ADwAPEA/QD8APEA/QDxAPIA/gD9APIA/gDyAPMA/wD+APMA/wD1AAAB/wD0APUA/wDzAPQAAQETABAAAQEQAPYAAgEBAfYAAgH2APcAAwECAfcAAwH3APgABAH4APkABAEDAfgABQEEAfkABQH5APoABgEFAfoABgH6APsABwH7APwABwEGAfsACAEHAfwACAH8AP0ACQH9AP4ACQEIAf0ACgH+AP8ACgH/AAABCgEAAQsBCgEJAf4ADAETAAEBDAEUABMADAEXABQADAENARcADgEMAQEBDgEPAQ0BDgENAQwBDgEBAQIBEAECAQMBEAERAQ8BEAEPAQ4BEAEDAQQBEAEOAQIBEgERARABEgETAREBEgEEAQUBEgEQAQQBFAEVARMBFAETARIBFAESAQUBFgEXARUBFgEYARcBFgEVARQBFgEFAQYBFgEUAQUBGQEWAQYBGQEGAQcBGQEYARYBGgEbARgBGgEcARsBGgEHAQgBGgEZAQcBGgEYARkBHQEaAQgBHQEIAQkBHQEcARoBHgEfARwBHgEgAR8BHgELASEBHgEhASABHgEKAQsBHgEJAQoBHgEcAR0BHgEdAQkBIgEWABcAIwEWACIBJAElASYBJAEmAScBKAEnASkBKAEkAScBKgEpASsBKgEoASkBLAErAS0BLAEqASsBLgEtAS8BLgEsAS0BMAEvATEBMAEuAS8BMgExATMBMgEzATQBMgEwATEBNQEyATQBNgE0ATcBNgE1ATQBOAE3ATkBOAE2ATcBGAA5ARkAGAA4ATkBGwA6ARgAGwAYAAEAHQA7AToBHQA6ARsAHwA8ATsBHwA9ATwBHwA7AR0AIQA9AR8AIwA+AT0BIwA9ASEAJQA/AT4BJQBAAT8BJQA+ASMAJwBBAUABJwBAASUAKQBBAScAKwBCAUEBKwBBASkALQBDAUIBLQBEAUMBLQBCASsALgBEAS0AnwAZAEUBnwACABkAoQBFAUYBoQCfAEUBowBGAUcBowBHAUgBowChAEYBpQCjAEgBpwBIAUkBpwClAEgBqQBJAUoBqQBKAUsBqQCnAEkBqwBLAUwBqwCpAEsBrQCrAEwBrwBMAU0BrwCtAEwBsQBNAU4BsQBOAU8BsQCvAE0BsgCxAE8BRQBQAFsARQBbAGYAhwBmAHEAhwBxAHwALwBFAGYALwA6AEUAnQBmAIcALgAvAGYALgBmAJ0AnAAuAJ0AUAEuAFEBUgEuAJwAUgFRAS4AUwEuAFABVAFSAZwAVQEuAFMBVgFUAZwAVwEuAFUBWAFWAZwAWQEuAFcBWgFYAZwAWwFaAZwAXAFbAZwAXQFcAZwARAFeAV8BRAFgAV4BRAFhAWABRAFiAWEBRAFZAWIBRAEuAFkBYwFEAV8BZAFEAWMBZQFmAWcBaAFlAWcBaQFoAWcBaQFnAWoBawFpAWoBbAFrAWoBbQFuAW8BbQFwAW4BbQFxAXABbQFkAXEBbQFEAWQBbQFsAWoBbQFyAXMBbQFzAWwBbQFqAUQBdAFtAW8BdQFtAXQBdgFtAXUBdwFdAZwAdwF4AV0BdwF5AXgBdwF6AXkBdwF7AXoBdwF8AXsBdwF9AXwBdwF+AX0BfwGAAYEBfwGCAYABgwGCAX8BhAF/AYEBgwGFAYYBgwGEAYUBgwF/AYQBhgGFAYcBiAGJAYEBigGIAYsBigGJAYgBigGMAYkBjQGMAYoBjQGOAYwBjwGOAY0BjwGQAY4BkQGQAY8BiQGEAYEBjAGEAYkBjAGFAYQBjgGFAYwBjgGHAYUBjgGSAYcBkAGSAY4BkAGTAZIBkQGTAZABlAGCAZUBlAGAAYIBlQGCAYMBlgGKAYsBlwGKAZYBlwGNAYoBmAGNAZcBmAGPAY0BmQGPAZgBmQGRAY8BmQGaAZEBmwGaAZkBmwGcAZoBnQGcAZsBngF3AYABngGAAZQBnwGWAYsBoAGWAZ8BoAGXAZYBoQGXAaABoQGYAZcBogGYAaEBogGZAZgBowGZAaIBowGbAZkBpAGbAaMBpAGdAZsBpAGlAZ0BpgGlAaQBpgGnAaUBqAGnAaYBqQF3AZ4BqgGfAYsBqwGfAaoBqwGgAZ8BrAGgAasBrAGhAaABrQGhAawBrQGiAaEBrgGiAa0BrgGjAaIBrwGjAa4BrwGkAaMBsAGkAa8BsAGmAaQBsQGmAbABsQGoAaYBsQGyAagBswGyAbEBswG0AbIBtQG0AbMBtgF3AakBtwGqAYsBuAGqAbcBuAGrAaoBuQGrAbgBuQGsAasBugGsAbkBugGtAawBuwGtAboBuwGuAa0BvAGuAbsBvAGvAa4BvQGvAbwBvQGwAa8BvgGwAb0BvgGxAbABvwGxAb4BvwGzAbEBwAGzAb8BwAG1AbMBwAHBAbUBwgHBAcABwgHDAcEBxAHDAcIBxQF+AXcBxQHGAX4BxQHHAcYBxQHIAccBxQHJAcgBxQHKAckBxQHLAcoBxQF2AcsBxQG2AcwBxQHMAc0BxQHNAc4BxQFtAXYBxQF3AbYBzwHFAc4BzwHOAdABzwHRAdIBzwHQAdEB0gHRAdMB1AG3AYsB1QG3AdQB1QG4AbcB1gG4AdUB1gG5AbgB1wG5AdYB1wG6AbkB2AG6AdcB2AG7AboB2QG7AdgB2QG8AbsB2gG8AdkB2gG9AbwB2wG9AdoB2wG+Ab0B3AG+AdsB3AG/Ab4B3QG/AdwB3QHAAb8B3gHAAd0B3gHCAcAB3wHCAd4B3wHEAcIB3wHgAcQB4QHgAd8B4QHiAeAB4wHiAeEB4wHkAeIB5QHkAeMB5QHmAeQB5wHmAeUB5wHoAeYB6QHoAecB6QHqAegB6wHqAekB6wHsAeoB7QHsAesB7QHuAewB7wHuAe0B7wHwAe4B8QHwAe8B8gHSAfMB8gHPAdIB8wHSAdMB8gHzAfQB9AH1AfYB9AHTAfUB9AHzAdMB9gH1AfcB8gH0AfgB+AH2AfkB+AH0AfYB+QH6AfsB+QH3AfoB+QH2AfcB+wH8Af0B+wH6AfwB/QH8Af4B/wEAAgEC/wEBAgIC/wECAgMCBALxAQACBAL/AQUCBAIAAv8BBgIEAgcCCALxAQQCCAIEAgYCCQLxAQgC+AEKAvIBCwL5AQwCCwL4AfkBCwIKAvgBDAL7AQ0CDAL5AfsBDQL9AQ4CDQL7Af0BDgL9Af4BCwIMAg8CDwINAhACDwIMAg0CEAIOAhECEAINAg4CEQISAhMCEQL+ARICEQIOAv4BEwIUAhUCEwISAhQCFQIUAhYCCwIPAhcCFwIQAhgCFwIPAhACGAIRAhkCGAIQAhECGQITAhoCGQIRAhMCGgIVAhsCGgITAhUCGwIcAh0CGwIWAhwCGwIVAhYCHQIeAh8CHQIcAh4CHwIeAiACCwIXAiECIQIYAiICIQIXAhgCIgIZAiMCIgIYAhkCIwIaAiQCIwIZAhoCJAIbAiUCJAIaAhsCJQIdAiYCJQIbAh0CJgIfAicCJgIdAh8CJwIoAikCJwIgAigCJwIfAiACKQIqAisCKQIoAioCKwIqAiwCCwIhAi0CLQIiAi4CLQIhAiICLgIjAi8CLgIiAiMCLwIkAjACLwIjAiQCMAIlAjECMAIkAiUCMQImAjICMQIlAiYCMgInAjMCMgImAicCMwIpAjQCMwInAikCNAIrAjUCNAIpAisCNQI2AjcCNQIsAjYCNQIrAiwCNwI4AjkCNwI2AjgCOQI4AjoCOwLxAQkCPALxATsC4AE9AsQB4gE9AuAB4gE+Aj0C5AE+AuIB5AE/Aj4C5gE/AuQB5gFAAj8C6AFAAuYB6AFBAkAC6gFBAugB6gFCAkEC7AFCAuoB7AFDAkIC7gFDAuwB7gFEAkMC8AFEAu4B8AFFAkQCPALwAfEBPAJFAvABRgI8AjsCRwI7AkgCRwJIAkkCSgJLAkwCSgJMAkYCTQJHAk4CTwJGAjsCTwI7AkcCTwJKAkYCTwJHAk0CUAJRAlICUAJSAlMCVAJVAlYCVwJQAlUCVwJUAlgCVwJYAlkCVwJZAloCVwJRAlACVwJVAlQCWwJRAlcCXAJRAlsCXQJRAlwCXgJfAjoCYAJfAl4CYAJhAl8CYgJhAmACYgJjAmECZAJjAmICZAJlAmMCZgJlAmQCZgJnAmUCaAJnAmYCaAJpAmcCagJpAmgCagJrAmkCbAJrAmoCbAJtAmsCbgJtAmwCbgJvAm0CXQJuAlECXQJvAm4CLQJwAgsCLgJwAi0CLgJxAnACLwJxAi4CLwJyAnECMAJyAi8CMAJzAnICMQJzAjACMQJ0AnMCMgJ0AjECMgJ1AnQCMwJ1AjICMwJ2AnUCNAJ2AjMCNAJ3AnYCNQJ3AjQCNQJ4AncCNwJ4AjUCNwJ5AngCOQJ5AjcCOQJ6AnkCXwI5AjoCXwJ6AjkCXwJ7AnoCYQJ7Al8CYQJ8AnsCYwJ8AmECYwJ9AnwCZQJ9AmMCZQJ+An0CZwJ+AmUCZwJ/An4CaQJ/AmcCaQKAAn8CawKAAmkCawKBAoACbQKBAmsCbQKCAoECbwKCAm0CbwKDAoICXQKDAm8ChAJdAlwChQJcAoYChwKEAlwCiAJcAoUCiAKHAlwCiQKKAocCiwKIAowCjQKHAogCjQKIAosCjQKJAocCjgKJABYAjgKKAIkAjgIWACMBjwKKAI4CkAKNAIoAkAKPAI0AkAKKAI8CkQKPAJACkgKQAI8AkgKPAJECkwKTAJAAkwKUAJMAkwKQAJIClAKUAJMClQKXAJQAlQKUAJQClgKYAJcAlgKXAJUClwKbAJgAlwKYAJYCdwGcAJsAdwGbAJcCyQDfANQAyQDqAN8ACwH1AOoACwEAAfUAswDqAMkAswDJAL4AIQELAeoAsgDqALMAsgAhAeoAIAEhAbIAmAKZArIAmgIgAbIAmgKyAJkCmwKYArIAnAIgAZoCnQKbArIAngIgAZwCnwKdArIAoAIgAZ4CoQKfArIAogIgAaACowIgAaICpAIgAaMCpQIgAaQCTwGmAqcCTwGnAqgCTwGoAqkCTwGpAqoCTwGqAqECTwGhArIAqwKmAk8BrAKrAk8BrQKuAq8CsAKuAq0CsQKuArACsQKyAq4CswKyArECtAKyArMCtQK2ArcCtQK3ArgCtQK4ArkCtQK5AqwCtQKsAk8BtQKyArQCtQK6ArsCtQK0AroCtQJPAbICvAK2ArUCvQK8ArUCvgK9ArUCvwIgAaUCvwKlAsACvwLAAsECvwLBAsICvwLCAsMCvwLDAsQCvwLEAsUCvwLFAsYCxwLIAskCxwLKAsgCywLKAscCygLMAsgCywLMAsoCywLNAswCywLOAs0CzQLOAs8C0ALRAsgC0gLRAtAC0gLTAtEC0gLUAtMC1QLUAtIC1QLWAtQC1wLWAtUC1wLYAtYC2QLYAtcCzALQAsgCzQLQAswCzQLSAtAC2gLNAs8C2gLSAs0C2gLVAtIC2wLVAtoC2wLXAtUC2QLXAtsC3ALHAskC3ALdAscCxwLdAssC1ALeAtMC1gLeAtQC1gLfAt4C2ALfAtYC2ALgAt8C4QLYAtkC4QLgAtgC4QLiAuAC4wLiAuEC4wLkAuIC5QLkAuMC5gLJAr8C5gLcAskC3gLnAtMC3wLnAt4C3wLoAucC4ALoAt8C4ALpAugC4gLpAuAC4gLqAukC5ALqAuIC5ALrAuoC7ALkAuUC7ALrAuQC7ALtAusC7gLtAuwC7gLvAu0C8ALvAu4C8QLmAr8C5wLyAtMC6ALyAucC6ALzAvIC6QLzAugC6QL0AvMC6gL0AukC6gL1AvQC6wL1AuoC6wL2AvUC7QL2AusC7QL3AvYC7wL3Au0C7wL4AvcC+QLvAvAC+QL4Au8C+QL6AvgC+wL6AvkC+wL8AvoC/QL8AvsC/gLxAr8C8gL/AtMC8wL/AvIC8wIAA/8C9AIAA/MC9AIBAwAD9QIBA/QC9QICAwED9gICA/UC9gIDAwID9wIDA/YC9wIEAwMD+AIEA/cC+AIFAwQD+gIFA/gC+gIGAwUD/AIGA/oC/AIHAwYDCAP8Av0CCAMHA/wCCAMJAwcDCgMJAwgDCgMLAwkDDAMLAwoDDQO/AsYCDQPGAg4DDQMOAw8DDQMPAxADDQMQAxEDDQMRAxIDDQMSAxMDDQMTA74CDQMUA/4CDQMVAxQDDQMWAxUDDQO+ArUCDQP+Ar8CFwMWAw0DFwMYAxYDFwMZAxgDFwMaAxkDGQMaAxsD/wIcA9MCAAMcA/8CAAMdAxwDAQMdAwADAQMeAx0DAgMeAwEDAgMfAx4DAwMfAwIDAwMgAx8DBAMgAwMDBAMhAyADBQMhAwQDBQMiAyEDBgMiAwUDBgMjAyIDBwMjAwYDBwMkAyMDCQMkAwcDCQMlAyQDCwMlAwkDCwMmAyUDJwMLAwwDJwMmAwsDJwMoAyYDKQMoAycDKQMqAygDKwMqAykDKwMsAyoDLQMsAysDLQMuAywDLwMuAy0DLwMwAy4DMQMwAy8DMQMyAzADMwMyAzEDMwM0AzIDNQM0AzMDNQM2AzQDNwM2AzUDNwM4AzYDOQM4AzcDOgMaAxcDOgM7AxoDGgM7AxsDOgM8AzsDOwM9AxsDOwM+Az0DOwM8Az4DPQM+Az8DOgNAAzwDPANBAz4DPANAA0EDPgNCAz8DPgNDA0IDPgNBA0MDQgNEA0UDQgNDA0QDRQNEA0YDRwNIA0kDRwNKA0gDRwNLA0oDTANJAzkDTANNA0cDTANHA0kDTgNPA0wDUANMAzkDUANOA0wDUQNQAzkDUgNAAzoDUwNAA1IDUwNBA0ADUwNUA0EDQQNVA0MDQQNUA1UDQwNWA0QDQwNVA1YDRANWA0YDUwNXA1QDVANYA1UDVANXA1gDVQNZA1YDVQNYA1kDVgNaA0YDVgNbA1oDVgNZA1sDWgNcA10DWgNbA1wDXQNcA14DUwNfA1cDVwNgA1gDVwNfA2ADWANhA1kDWANgA2EDWQNiA1sDWQNhA2IDWwNjA1wDWwNiA2MDXANkA14DXANlA2QDXANjA2UDZANmA2cDZANlA2YDZwNmA2gDUwNpA18DXwNqA2ADXwNpA2oDYANrA2EDYANqA2sDYQNsA2IDYQNrA2wDYgNtA2MDYgNsA20DYwNuA2UDYwNtA24DZQNvA2YDZQNuA28DZgNwA2gDZgNxA3ADZgNvA3EDcANyA3MDcANxA3IDcwNyA3QDUwN1A2kDaQN2A2oDaQN1A3YDagN3A2sDagN2A3cDawN4A2wDawN3A3gDbAN5A20DbAN4A3kDbQN6A24DbQN5A3oDbgN7A28DbgN6A3sDbwN8A3EDbwN7A3wDcQN9A3IDcQN8A30DcgN+A3QDcgN/A34DcgN9A38DfgOAA4EDfgN/A4ADgQOAA4IDgwNRAzkDhAODAzkDhQMnAwwDhgMnA4UDhgMpAycDhwMpA4YDhwMrAykDiAMrA4cDiAMtAysDiQMtA4gDiQMvAy0DigMvA4kDigMxAy8DiwMxA4oDiwMzAzEDjAMzA4sDjAM1AzMDjQM1A4wDjQM3AzUDhAM3A40DhAM5AzcDjgODA4QDjwOQA4MDjwORA5ADkgOTA5QDkgOOA5MDlQOWA48DlwODA44DlwOPA4MDlwOOA5IDlwOVA48DmAOZA5oDmAObA5kDnAOdA54DnwOeA5gDnwOgA5wDnwOhA6ADnwOiA6EDnwOYA5oDnwOcA54DowOfA5oDpAOjA5oDpQOkA5oDpgOnA4IDqAOnA6YDqAOpA6cDqgOpA6gDqgOrA6kDrAOrA6oDrAOtA6sDrgOtA6wDrgOvA60DsAOvA64DsAOxA68DsgOxA7ADsgOzA7EDtAOzA7IDtAO1A7MDtgO1A7QDtgO3A7UDpQO3A7YDpQOaA7cDuAN1A1MDuQN1A7gDuQN2A3UDugN2A7kDugN3A3YDuwN3A7oDuwN4A3cDvAN4A7sDvAN5A3gDvQN5A7wDvQN6A3kDvgN6A70DvgN7A3oDvwN7A74DvwN8A3sDwAN8A78DwAN9A3wDwQN9A8ADwQN/A30DwgN/A8EDwgOAA38DwwOAA8IDwwOCA4ADwwOmA4IDxAOmA8MDxAOoA6YDxQOoA8QDxQOqA6gDxgOqA8UDxgOsA6oDxwOsA8YDxwOuA6wDyAOuA8cDyAOwA64DyQOwA8gDyQOyA7ADygOyA8kDygO0A7IDywO0A8oDywO2A7QDpQO2A8sDzAOkA6UDzQPOA6QDzwOkA8wD0APNA6QD0AOkA88D0QPPA9ID0wPUA9AD1QPQA88D1QPTA9AD1QPPA9ED1gMXAA0B1gMNAQ8B1gMiARcA1wPWAw8B2AMPAREB2AMRARMB2APXAw8B2QPYAxMB2gMTARUB2gPZAxMB2wMVARcB2wMXARgB2wPaAxUB3APbAxgB3QMYARsB3QPcAxgB3gMbARwB3gPdAxsB3wMcAR8B3wPeAxwBvwIfASABvwLfAx8B4APhA+ID4APiA+MD5APjA+UD5APgA+MD5gPlA+cD5gPkA+UDJgHoA+kDJQHoAyYB6gPrAyUB6gMlASQB7APtA+sD7APrA+oD7gPvA+0D7gPtA+wD8APxA+8D8APvA+4D8gPzA/ED8gPxA/AD9AP1A/MD9APzA/ID9gP3A/UD9gP1A/QD+AP5A/cD+AP3A/YD+gP5A/gD+gP7A/kD/AP9A/sD/ANtAf0D/AP7A/oD/ANyAW0B/gMkASgB/gPqAyQB/wPsA+oD/wPqA/4DAATuA+wDAATsA/8DAQTwA+4DAQTuAwAEAgTyA/ADAgTwAwEEAwT0A/IDAwTyAwIEBAT2A/QDBAT0AwMEBQT4A/YDBQT2AwQEBgT6A/gDBgT4AwUEBwRzAXIBBwT6AwYEBwRyAfwDBwT8A/oDCAQoASoBCAT+AygBCQT+AwgECQT/A/4DCgT/AwkECgQABP8DCwQABAoECwQBBAAEDAQCBAEEDAQBBAsEDQQCBAwEDQQDBAIEDgQDBA0EDgQEBAMEDwQFBAQEDwQEBA4EEAQGBAUEEAQFBA8EEQRsAXMBEQRzAQcEEQQHBAYEEQQGBBAEEgQqASwBEgQIBCoBEwQJBAgEEwQIBBIEFAQKBAkEFAQJBBMEFQQKBBQEFQQLBAoEFgQMBAsEFgQLBBUEFwQNBAwEFwQMBBYEGAQOBA0EGAQNBBcEGQQOBBgEGQQPBA4EGgQQBA8EGgQPBBkEGwRrAWwBGwRsAREEGwQRBBAEGwQQBBoEHAQsAS4BHAQSBCwBHQQTBBIEHQQSBBwEHgQUBBMEHgQTBB0EHwQUBB4EHwQVBBQEIAQVBB8EIAQWBBUEIQQWBCAEIQQXBBYEIgQXBCEEIgQYBBcEIwQYBCIEIwQZBBgEJAQaBBkEJAQZBCMEJQQbBBoEJQQaBCQEJQRpAWsBJQRrARsEJgQuATABJgQcBC4BJwQcBCYEJwQdBBwEKAQdBCcEKAQeBB0EKQQfBB4EKQQeBCgEKgQgBB8EKgQfBCkEKwQgBCoEKwQhBCAELAQiBCEELAQhBCsELAQjBCIELQQjBCwELgQkBCMELgQjBC0ELwQkBC4ELwRpASUELwRoAWkBLwQlBCQEMAQwATIBMAQmBDABMQQnBCYEMQQmBDAEMgQoBCcEMgQnBDEEMwQpBCgEMwQoBDIENAQqBCkENAQpBDMENQQrBCoENQQqBDQENgQsBCsENgQrBDUENwQtBCwENwQsBDYEOAQvBC4EOAQtBDcEOAQuBC0EOQRlAWgBOQQvBDgEOQRoAS8EOgQwBDIBOgQyATUBOgQxBDAEOwQxBDoEPAQyBDEEPAQzBDIEPAQxBDsEPQQzBDwEPgQ0BDMEPgQzBD0EPwQ0BD4EPwQ1BDQEPwQ2BDUEQAQ2BD8EQQQ2BEAEQQQ3BDYEQQQ4BDcEQgQ4BEEEQwQ4BEIEQwRmAWUBQwRnAWYBQwRlATkEQwQ5BDgERAQ1ATYBRAQ6BDUBRQQ6BEQERQQ7BDoERgQ8BDsERgQ7BEUERwQ8BEYERwQ9BDwESAQ9BEcESAQ+BD0ESQQ/BD4ESQQ+BEgESgRABD8ESgQ/BEkESwRBBEAESwRABEoETARCBEEETARBBEsETQRDBEIETQRnAUMETQRCBEwETgRFBEQETgQ2ATgBTgQ4ARgATgQYADoBTgREBDYBTwRFBE4ETwROBDoBTwQ6ATsBUARPBDsBUAQ7ATwBUARFBE8EUARGBEUEUQRQBDwBUQQ8AT0BUQRHBEYEUQRGBFAEUgRIBEcEUgQ9AT4BUgRRBD0BUgRHBFEEUwRSBD4BUwQ+AT8BUwQ/AUABUwRJBEgEUwRIBFIEVARJBFMEVARKBEkEVARTBEABVQRAAUEBVQRUBEABVQRLBEoEVQRKBFQEVgRLBFUEVgRBAUIBVgRMBEsEVgRVBEEBVwRCAUMBVwRDAUQBVwRqAWcBVwREAWoBVwRnAU0EVwRNBEwEVwRWBEIBVwRMBFYEWAQmAVkEWAQnASYBWgRZBFsEWgRYBFkEXARbBF0EXARaBFsEXgRdBF8EXgRcBF0EYARfBGEEYAReBF8EYgRhBGMEYgRgBGEEZARjBGUEZARiBGMEZgRlBGcEZgRkBGUEaARmBGcEaARnBGkEagRpBGsEagRrBLUCagRoBGkEagS1ArsCbAQpAScBbAQnAVgEbQRYBFoEbQRsBFgEbgRaBFwEbgRtBFoEbwRcBF4EbwRuBFwEcAReBGAEcARvBF4EcQRgBGIEcQRwBGAEcgRiBGQEcgRxBGIEcwRkBGYEcwRyBGQEdARmBGgEdARzBGYEdQS7AroCdQR0BGgEdQRqBLsCdQRoBGoEdgQrASkBdgQpAWwEdwR2BGwEdwRsBG0EeAR3BG0EeARtBG4EeQR4BG4EeQRuBG8EegRvBHAEegR5BG8EewR6BHAEewRwBHEEfAR7BHEEfARxBHIEfQRyBHMEfQR8BHIEfgRzBHQEfgR9BHMEfwS6ArQCfwR1BLoCfwR0BHUEfwR+BHQEgAQtASsBgAQrAXYEgQR2BHcEgQSABHYEggR3BHgEggSBBHcEgwSCBHgEgwR4BHkEhAR5BHoEhASDBHkEhQR6BHsEhQSEBHoEhgR7BHwEhgSFBHsEhwSGBHwEhwR8BH0EiAR9BH4EiASHBH0EiQS0ArMCiQR/BLQCiQR+BH8EiQSIBH4EigQvAS0BigQtAYAEiwSABIEEiwSKBIAEjASBBIIEjASLBIEEjQSMBIIEjQSCBIMEjgSNBIMEjgSDBIQEjwSOBIQEjwSEBIUEkASPBIUEkASFBIYEkQSQBIYEkQSGBIcEkgSHBIgEkgSRBIcEkwSIBIkEkwSSBIgEkwSzArECkwSJBLMClAQxAS8BlAQvAYoElQSUBIoElQSKBIsElgSVBIsElgSLBIwElwSMBI0ElwSWBIwEmASNBI4EmASXBI0EmQSYBI4EmQSOBI8EmgSPBJAEmgSZBI8EmgSQBJEEmwSaBJEEnASRBJIEnASbBJEEnQScBJIEnQSTBLECnQSxArACnQSSBJMEngQzATEBngQxAZQEnwSUBJUEnwSeBJQEoASVBJYEoASfBJUEoQSWBJcEoQSgBJYEogSXBJgEogShBJcEowSYBJkEowSiBJgEpASZBJoEpASjBJkEpQSaBJsEpQSkBJoEpgScBJ0EpgSlBJsEpgSbBJwEpwSwAq0CpwSmBJ0EpwSdBLACqAQzAZ4EqAQ0ATMBqASeBJ8EqQSoBJ8EqgSfBKAEqgSgBKEEqgSpBJ8EqwSqBKEErAShBKIErASrBKEErQSsBKIErQSiBKMErQSjBKQErgStBKQErwSuBKQErwSkBKUErwSlBKYEsASvBKYEsQSwBKYEsQStAq8CsQSvAq4CsQSnBK0CsQSmBKcEsgQ3ATQBsgQ0AagEswSyBKgEswSoBKkEtASpBKoEtASzBKkEtQS0BKoEtQSqBKsEtgS1BKsEtgSrBKwEtwSsBK0EtwS2BKwEuAStBK4EuAS3BK0EuQSuBK8EuQS4BK4EugSvBLAEugS5BK8EuwSwBLEEuwSxBK4CuwS6BLAEvASyBLMEvAQ5ATcBvAQZADkBvARFARkAvAQ3AbIEvQS8BLMEvQRFAbwEvQRGAUUBvgRGAb0EvgRHAUYBvgS9BLMEvgSzBLQEvwRHAb4EvwRIAUcBvwS0BLUEvwS+BLQEwAS1BLYEwARJAUgBwARIAb8EwAS/BLUEwQRJAcAEwQRKAUkBwQRLAUoBwQS2BLcEwQTABLYEwgTBBLcEwgS3BLgEwgRLAcEEwwRMAUsBwwRLAcIEwwS4BLkEwwTCBLgExATDBLkExARNAUwBxAS5BLoExARMAcMExQROAU0BxQRPAU4BxQSuArICxQSyAk8BxQS7BK4CxQS6BLsExQRNAcQExQTEBLoExgTHBMgExgTJBMcEygTJBMYEygTLBMkEzATLBMoEzATNBMsEzgTNBMwEzgTPBM0E0ATPBM4E0ATRBM8E0gTRBNAE0gTTBNEE1ATTBNIE1ATVBNME1gTVBNQE1gTXBNUE2ATXBNYE2ATZBNcE2gTZBNgE2gTbBNkE3ATbBNoE3ATdBNsE3gTdBNwE3gTfBN0E4ATfBN4E4AThBN8E4gThBOAE4gTjBOEE5ATjBOIE5ATlBOME5gTlBOQE5gTnBOUE6ATnBOYE6ATpBOcE6gTpBOgE6gTrBOkE7ATrBOoE7ATtBOsE7gTtBOwE7gTvBO0E8ATvBO4E8QTyBMcE8QTzBPIE9ATzBPEE9AT1BPME9gT1BPQE9gT3BPUE+AT3BPYE+AT5BPcE+gT5BPgE+gT7BPkE/AT7BPoE/AT9BPsE/gT9BPwE/gT/BP0EAAX/BP4EAAUBBf8EAgUBBQAFAgUDBQEFBAUDBQIFBAUFBQMFBgUFBQQFBgUHBQUFCAUHBQYFCAUJBQcFCgUJBQgFCgULBQkFDAULBQoFDAUNBQsFDgUNBQwFDgUPBQ0FEAUPBQ4FEAURBQ8FEgURBRAFEgUTBREFFAUTBRIFFAUVBRMFFgUVBRQFFgUXBRUFGAUXBRYFGAUZBRcFGgUZBRgFyQTxBMcEywTxBMkEywT0BPEEzQT0BMsEzQT2BPQEzwT2BM0EzwT4BPYE0QT4BM8E0QT6BPgE0wT6BNEE0wT8BPoE1QT8BNME1QT+BPwE1wT+BNUE1wQABf4E2QQABdcE2QQCBQAF2wQCBdkE2wQEBQIF3QQEBdsE3QQGBQQF3wQGBd0E3wQIBQYF4QQIBd8E4QQKBQgF4wQKBeEE4wQMBQoF5QQMBeME5QQOBQwF5wQOBeUE5wQQBQ4F6QQQBecE6QQSBRAF6wQSBekE6wQUBRIF7QQUBesE7QQWBRQF7wQWBe0E7wQYBRYFGgXvBPAEGgUYBe8E8wQbBfIE8wQcBRsFHQUcBfMEHQUeBRwFHwUeBR0FHwUgBR4FIQUgBR8FIQUiBSAFIwUiBSEFIwUkBSIFJQUkBSMFJQUmBSQFJwUmBSUFJwUoBSYFKQUoBScFKQUqBSgFKwUqBSkFKwUsBSoFLQUsBSsFLQUuBSwFLwUuBS0FLwUwBS4FMQUwBS8FMQUyBTAFMwUyBTEFMwU0BTIFNQU0BTMFNQU2BTQFNwU2BTUFNwU4BTYFOQU4BTcFOQU6BTgFOwU6BTkFOwU8BToFPQU8BTsFPQU+BTwFPwU+BT0FPwVABT4FQQVABT8FQQVCBUAFQwVCBUEF9QQdBfME9wQdBfUE9wQfBR0F+QQfBfcE+QQhBR8F+wQhBfkE+wQjBSEF/QQjBfsE/QQlBSMF/wQlBf0E/wQnBSUFAQUnBf8EAQUpBScFAwUpBQEFAwUrBSkFBQUrBQMFBQUtBSsFBwUtBQUFBwUvBS0FCQUvBQcFCQUxBS8FCwUxBQkFCwUzBTEFDQUzBQsFDQU1BTMFDwU1BQ0FDwU3BTUFEQU3BQ8FEQU5BTcFEwU5BREFEwU7BTkFFQU7BRMFFQU9BTsFFwU9BRUFFwU/BT0FGQU/BRcFGQVBBT8FQwUZBRoFQwVBBRkFRAVFBRsFRAVGBUUFRwVGBUQFRwVIBUYFSQVIBUcFSQVKBUgFSwVKBUkFSwVMBUoFTQVMBUsFTQVOBUwFTwVOBU0FTwVQBU4FUQVQBU8FUQVSBVAFUwVSBVEFUwVUBVIFVQVUBVMFVQVWBVQFVwVWBVUFVwVYBVYFWQVYBVcFWQVaBVgFWwVaBVkFWwVcBVoFXQVcBVsFXQVeBVwFXwVeBV0FXwVgBV4FYQVgBV8FYQViBWAFYwViBWEFYwVkBWIFZQVkBWMFZQVmBWQFZwVmBWUFZwVoBWYFaQVoBWcFaQVqBWgFawVqBWkFawVsBWoFbQVsBWsFHAVEBRsFHgVEBRwFHgVHBUQFIAVHBR4FIAVJBUcFIgVJBSAFIgVLBUkFJAVLBSIFJAVNBUsFJgVNBSQFJgVPBU0FKAVPBSYFKAVRBU8FKgVRBSgFKgVTBVEFLAVTBSoFLAVVBVMFLgVVBSwFLgVXBVUFMAVXBS4FMAVZBVcFMgVZBTAFMgVbBVkFNAVbBTIFNAVdBVsFNgVdBTQFNgVfBV0FOAVfBTYFOAVhBV8FOgVhBTgFOgVjBWEFPAVjBToFPAVlBWMFPgVlBTwFPgVnBWUFQAVnBT4FQAVpBWcFQgVpBUAFQgVrBWkFbQVCBUMFbQVrBUIFbgVvBUUFbgVwBW8FcQVwBW4FcQVyBXAFcwVyBXEFcwV0BXIFdQV0BXMFdQV2BXQFdwV2BXUFdwV4BXYFeQV4BXcFeQV6BXgFewV6BXkFewV8BXoFfQV8BXsFfQV+BXwFfwV+BX0FfwWABX4FgQWABX8FgQWCBYAFgwWCBYEFgwWEBYIFhQWEBYMFhQWGBYQFhwWGBYUFhwWIBYYFiQWIBYcFiQWKBYgFiwWKBYkFiwWMBYoFjQWMBYsFjQWOBYwFjwWOBY0FjwWQBY4FkQWQBY8FkQWSBZAFkwWSBZEFkwWUBZIFlQWUBZMFlQWWBZQFlwWWBZUFRgVuBUUFSAVuBUYFSAVxBW4FSgVxBUgFSgVzBXEFTAVzBUoFTAV1BXMFTgV1BUwFTgV3BXUFUAV3BU4FUAV5BXcFUgV5BVAFUgV7BXkFVAV7BVIFVAV9BXsFVgV9BVQFVgV/BX0FWAV/BVYFWAWBBX8FWgWBBVgFWgWDBYEFXAWDBVoFXAWFBYMFXgWFBVwFXgWHBYUFYAWHBV4FYAWJBYcFYgWJBWAFYgWLBYkFZAWLBWIFZAWNBYsFZgWNBWQFZgWPBY0FaAWPBWYFaAWRBY8FagWRBWgFagWTBZEFbAWTBWoFbAWVBZMFlwVsBW0FlwWVBWwFcAWYBW8FcAWZBZgFmgWZBXAFmgWbBZkFnAWbBZoFnAWdBZsFngWdBZwFngWfBZ0FoAWfBZ4FoAWhBZ8FogWhBaAFogWjBaEFpAWjBaIFpAWlBaMFpgWlBaQFpgWnBaUFqAWnBaYFqAWpBacFqgWpBagFqgWrBakFrAWrBaoFrAWtBasFrgWtBawFrgWvBa0FsAWvBa4FsAWxBa8FsgWxBbAFsgWzBbEFtAWzBbIFtAW1BbMFtgW1BbQFtgW3BbUFuAW3BbYFuAW5BbcFugW5BbgFugW7BbkFvAW7BboFvAW9BbsFvgW9BbwFvgW/Bb0FwAW/Bb4FcgWaBXAFdAWaBXIFdAWcBZoFdgWcBXQFdgWeBZwFeAWeBXYFeAWgBZ4FegWgBXgFegWiBaAFfAWiBXoFfAWkBaIFfgWkBXwFfgWmBaQFgAWmBX4FgAWoBaYFggWoBYAFggWqBagFhAWqBYIFhAWsBaoFhgWsBYQFhgWuBawFiAWuBYYFiAWwBa4FigWwBYgFigWyBbAFjAWyBYoFjAW0BbIFjgW0BYwFjgW2BbQFkAW2BY4FkAW4BbYFkgW4BZAFkgW6BbgFlAW6BZIFlAW8BboFlgW8BZQFlgW+BbwFwAWWBZcFwAW+BZYFmQXBBZgFmQXCBcEFwwXCBZkFwwXEBcIFxQXEBcMFxQXGBcQFxwXGBcUFxwXIBcYFyQXIBccFyQXKBcgFywXKBckFywXMBcoFzQXMBcsFzQXOBcwFzwXOBc0FzwXQBc4F0QXQBc8F0QXSBdAF0wXSBdEF0wXUBdIF1QXUBdMF1QXWBdQF1wXWBdUF1wXYBdYF2QXYBdcF2QXaBdgF2wXaBdkF2wXcBdoF3QXcBdsF3QXeBdwF3wXeBd0F3wXgBd4F4QXgBd8F4QXiBeAF4wXiBeEF4wXkBeIF5QXkBeMF5QXmBeQF5wXmBeUF5wXoBeYF6QXoBecFmwXDBZkFnQXDBZsFnQXFBcMFnwXFBZ0FnwXHBcUFoQXHBZ8FoQXJBccFowXJBaEFowXLBckFpQXLBaMFpQXNBcsFpwXNBaUFpwXPBc0FqQXPBacFqQXRBc8FqwXRBakFqwXTBdEFrQXTBasFrQXVBdMFrwXVBa0FrwXXBdUFsQXXBa8FsQXZBdcFswXZBbEFswXbBdkFtQXbBbMFtQXdBdsFtwXdBbUFtwXfBd0FuQXfBbcFuQXhBd8FuwXhBbkFuwXjBeEFvQXjBbsFvQXlBeMFvwXlBb0FvwXnBeUF6QW/BcAF6QXnBb8FwgXqBcEFwgXrBeoF7AXrBcIF7AXtBesF7gXtBewF7gXvBe0F8AXvBe4F8AXxBe8F8gXxBfAF8gXzBfEF9AXzBfIF9AX1BfMF9gX1BfQF9gX3BfUF+AX3BfYF+AX5BfcF+gX5BfgF+gX7BfkF/AX7BfoF/AX9BfsF/gX9BfwF/gX/Bf0FAAb/Bf4FAAYBBv8FAgYBBgAGAgYDBgEGBAYDBgIGBAYFBgMGBgYFBgQGBgYHBgUGCAYHBgYGCAYJBgcGCgYJBggGCgYLBgkGDAYLBgoGDAYNBgsGDgYNBgwGDgYPBg0GEAYPBg4GEAYRBg8GEgYRBhAGxAXsBcIFxgXsBcQFxgXuBewFyAXuBcYFyAXwBe4FygXwBcgFygXyBfAFzAXyBcoFzAX0BfIFzgX0BcwFzgX2BfQF0AX2Bc4F0AX4BfYF0gX4BdAF0gX6BfgF1AX6BdIF1AX8BfoF1gX8BdQF1gX+BfwF2AX+BdYF2AUABv4F2gUABtgF2gUCBgAG3AUCBtoF3AUEBgIG3gUEBtwF3gUGBgQG4AUGBt4F4AUIBgYG4gUIBuAF4gUKBggG5AUKBuIF5AUMBgoG5gUMBuQF5gUOBgwG6AUOBuYF6AUQBg4GEgboBekFEgYQBugFEwYUBuoFEwYVBhQGFgYVBhMGFgYXBhUGGAYXBhYGGAYZBhcGGgYZBhgGGgYbBhkGHAYbBhoGHAYdBhsGHgYdBhwGHgYfBh0GIAYfBh4GIAYhBh8GIgYhBiAGIgYjBiEGJAYjBiIGJAYlBiMGJgYlBiQGJgYnBiUGKAYnBiYGKAYpBicGKgYpBigGKgYrBikGLAYrBioGLAYtBisGLgYtBiwGLgYvBi0GMAYvBi4GMAYxBi8GMgYxBjAGMgYzBjEGNAYzBjIGNAY1BjMGNgY1BjQGNgY3BjUGOAY3BjYGOAY5BjcGOgY5BjgGOgY7BjkGPAY7BjoG6wUTBuoF7QUTBusF7QUWBhMG7wUWBu0F7wUYBhYG8QUYBu8F8QUaBhgG8wUaBvEF8wUcBhoG9QUcBvMF9QUeBhwG9wUeBvUF9wUgBh4G+QUgBvcF+QUiBiAG+wUiBvkF+wUkBiIG/QUkBvsF/QUmBiQG/wUmBv0F/wUoBiYGAQYoBv8FAQYqBigGAwYqBgEGAwYsBioGBQYsBgMGBQYuBiwGBwYuBgUGBwYwBi4GCQYwBgcGCQYyBjAGCwYyBgkGCwY0BjIGDQY0BgsGDQY2BjQGDwY2Bg0GDwY4BjYGEQY4Bg8GEQY6BjgGPAYRBhIGPAY6BhEGPQY+BhQGPQY/Bj4GQAY/Bj0GQAZBBj8GQgZBBkAGQgZDBkEGRAZDBkIGRAZFBkMGRgZFBkQGRgZHBkUGSAZHBkYGSAZJBkcGSgZJBkgGSgZLBkkGTAZLBkoGTAZNBksGTgZNBkwGTgZPBk0GUAZPBk4GUAZRBk8GUgZRBlAGUgZTBlEGVAZTBlIGVAZVBlMGVgZVBlQGVgZXBlUGWAZXBlYGWAZZBlcGWgZZBlgGWgZbBlkGXAZbBloGXAZdBlsGXgZdBlwGXgZfBl0GYAZfBl4GYAZhBl8GYgZhBmAGYgZjBmEGZAZjBmIGZAZlBmMGZgZlBmQGFQY9BhQGFwY9BhUGFwZABj0GGQZABhcGGQZCBkAGGwZCBhkGGwZEBkIGHQZEBhsGHQZGBkQGHwZGBh0GHwZIBkYGIQZIBh8GIQZKBkgGIwZKBiEGIwZMBkoGJQZMBiMGJQZOBkwGJwZOBiUGJwZQBk4GKQZQBicGKQZSBlAGKwZSBikGKwZUBlIGLQZUBisGLQZWBlQGLwZWBi0GLwZYBlYGMQZYBi8GMQZaBlgGMwZaBjEGMwZcBloGNQZcBjMGNQZeBlwGNwZeBjUGNwZgBl4GOQZgBjcGOQZiBmAGOwZiBjkGOwZkBmIGZgY7BjwGZgZkBjsGPwZnBj4GPwZoBmcGaQZoBj8GaQZqBmgGawZqBmkGawZsBmoGbQZsBmsGbQZuBmwGbwZuBm0GbwZwBm4GcQZwBm8GcQZyBnAGcwZyBnEGcwZ0BnIGdQZ0BnMGdQZ2BnQGdwZ2BnUGdwZ4BnYGeQZ4BncGeQZ6BngGewZ6BnkGewZ8BnoGfQZ8BnsGfQZ+BnwGfwZ+Bn0GfwaABn4GgQaABn8GgQaCBoAGgwaCBoEGgwaEBoIGhQaEBoMGhQaGBoQGhwaGBoUGhwaIBoYGiQaIBocGiQaKBogGiwaKBokGiwaMBooGjQaMBosGjQaOBowGjwaOBo0GQQZpBj8GQwZpBkEGQwZrBmkGRQZrBkMGRQZtBmsGRwZtBkUGRwZvBm0GSQZvBkcGSQZxBm8GSwZxBkkGSwZzBnEGTQZzBksGTQZ1BnMGTwZ1Bk0GTwZ3BnUGUQZ3Bk8GUQZ5BncGUwZ5BlEGUwZ7BnkGVQZ7BlMGVQZ9BnsGVwZ9BlUGVwZ/Bn0GWQZ/BlcGWQaBBn8GWwaBBlkGWwaDBoEGXQaDBlsGXQaFBoMGXwaFBl0GXwaHBoUGYQaHBl8GYQaJBocGYwaJBmEGYwaLBokGZQaLBmMGZQaNBosGjwZlBmYGjwaNBmUGkAaLAWcGkAbUAYsBkQbUAZAGkQbVAdQBkgbVAZEGkgbWAdUBkwbWAZIGkwbXAdYBlAbXAZMGlAbYAdcBlQbYAZQGlQbZAdgBlgbZAZUGlgbaAdkBlwbaAZYGlwbbAdoBmAbbAZcGmAbcAdsBmQbcAZgGmQbdAdwBmgbdAZkGmgbeAd0BmwbeAZoGmwbfAd4BnAbfAZsGnAbhAd8BnQbhAZwGnQbjAeEBngbjAZ0GngblAeMBnwblAZ4GnwbnAeUBoAbnAZ8GoAbpAecBoQbpAaAGoQbrAekBogbrAaEGogbtAesBowbtAaIGowbvAe0B8QHvAaMGaAaQBmcGagaQBmgGagaRBpAGbAaRBmoGbAaSBpEGbgaSBmwGbgaTBpIGcAaTBm4GcAaUBpMGcgaUBnAGcgaVBpQGdAaVBnIGdAaWBpUGdgaWBnQGdgaXBpYGeAaXBnYGeAaYBpcGegaYBngGegaZBpgGfAaZBnoGfAaaBpkGfgaaBnwGfgabBpoGgAabBn4GgAacBpsGggacBoAGggadBpwGhAadBoIGhAaeBp0GhgaeBoQGhgafBp4GiAafBoYGiAagBp8GigagBogGigahBqAGjAahBooGjAaiBqEGjgaiBowGjgajBqIG8QGOBo8G8QGjBo4GpAalBuEDpAbhA+ADpganBqUGpgalBqQGpgakBuADqAapBqcGqAanBqYGqAamBuADqgarBqkGqgaoBuADqgapBqgGrAatBqsGrAarBqoGrAaqBuADrgavBq0GrgatBqwGrgasBuADsAaxBq8GsAavBq4GsAauBuADsgazBrEGsgaxBrAGtAa1BrMGtAazBrIGtga1BrQGtwaXArUGtwZ3AZcCtwaAAXcBtwa1BrYGuAbgA+QDuQbgA7gGuQa4BuQDugbgA7kGuga5BuQDuwbgA7oGuwa6BuQDvAbgA7sGvAa7BuQDvQa8BuQDvQbgA7wGvgbgA70GvgawBuADvga9BuQDvwayBrAGvwawBr4Gvwa+BuQDwAayBr8GwAa0BrIGwAa/BuQDwQa0BsAGwQbABuQDwQa2BrQGwga2BsEGwgaBAYABwgaAAbcGwga3BrYGwwbkA+YDwwbmA8QGwwbEBsUGwwbFBsYGxgbFBscGyAbHBskGyQbHBsoGyAbkA8MGyAbGBscGyAbDBsYGywbKBswGzAbKBs0GywbJBsoGywbIBskGywbkA8gGzgbPBtAG0AbNBtEG0AbPBs0GzgbkA8sGzgbMBs8GzgbLBswGzwbMBs0G0gbTBtQG1AbRBtUG1AbTBtEG0gbQBtMG0gbOBtAG0wbQBtEG0gbkA84G1gbXBtgG2AbVBtkG2AbXBtUG1gbkA9IG1gbUBtcG1gbSBtQG1wbUBtUG2AbaBtYG2wbYBtkG2wbaBtgG2wbZBtwG2gbkA9YG2gbdBuQD2wbdBtoG3QbeBuQD3wbdBtsG3wbeBt0G3wbbBtwG4AbcBuEG3gbiBuQD4AbeBt8G4AbiBt4G4AbfBtwG4gbBBuQD4gbjBsEG4AbjBuIG5AbCBsEG5AaBAcIG5QbhBuYG5QbmBosB5AaIAYEB5QaIAeQG5QaLAYgB5QbgBuEG4wbkBsEG5QbjBuAG5QbkBuMG5wboBukG6gYaBfAE6gbwBOsG7AZDBRoF7AYaBeoG7QZtBUMF7QZDBewG7gaXBW0F7gZtBe0G7wbABZcF7waXBe4G8AbpBcAF8AbABe8G8QYSBukF8QbpBfAG8gY8BhIG8gYSBvEG8wY8BvIG8wZmBjwG9AaPBmYG9AbxAY8G9AZmBvMG9AYAAvEB9QbrBvYG9QbqBusG9wbsBuoG9wbqBvUG+AbtBuwG+AbsBvcG+QbuBu0G+QbtBvgG+gbvBu4G+gbuBvkG+wbwBu8G+wbvBvoG/AbxBvAG/AbwBvsG/QbxBvwG/QbyBvEG/gbzBvIG/gbyBv0G/wYBAgAC/wbzBv4G/wYAAvQG/wb0BvMGAAf2BgEHAAf1BvYGAgf1BgAHAgf3BvUGAwf3BgIHAwf4BvcGBAf4BgMHBAf5BvgGBQf6BvkGBQf5BgQHBgf6BgUHBgf7BvoGBwf8BvsGBwf7BgYHCAf9BvwGCAf8BgcHCQf+Bv0GCQf9BggHCgf+BgkHCgcCAgECCgf/Bv4GCgcBAv8GCwcBBwwHCwcABwEHDQcCBwAHDQcABwsHDgcDBwIHDgcCBw0HDwcEBwMHDwcDBw4HEAcFBwQHEAcEBw8HEQcGBwUHEQcFBxAHEgcHBwYHEgcGBxEHEwcIBwcHEwcHBxIHFAcJBwgHFAcIBxMHFQcDAgICFQcCAgoHFQcKBwkHFQcJBxQHFgcMBxcHFgcLBwwHGAcLBxYHGAcNBwsHGQcOBw0HGQcNBxgHGgcOBxkHGgcPBw4HGwcPBxoHGwcQBw8HHAcQBxsHHAcRBxAHHQcRBxwHHQcSBxEHHgcSBx0HHgcTBxIHHwcUBxMHHwcTBx4HIAcVBxQHIAcUBx8HIAf/AQMCIAcDAhUHIQcXByIHIQcWBxcHIwcWByEHIwcYBxYHJAcYByMHJAcZBxgHJQcaBxkHJQcZByQHJgcaByUHJgcbBxoHJwcbByYHJwccBxsHKAccBycHKAceBx0HKAcdBxwHKQceBygHKgcfBx4HKgceBykHKwf/ASAHKwcFAv8BKwcfByoHKwcgBx8HLAciBy0HLAcjByEHLAchByIHLgcjBywHLwckByMHLwcjBy4HMAcmByUHMAclByQHMAckBy8HMQcmBzAHMgcnByYHMgcmBzEHMwcoBycHMwcnBzIHNAcpBygHNAcoBzMHNQcpBzQHNQcqBykHNgcFAisHNgcEAgUCNgcrByoHNgcqBzUHNwctBzgHNwcsBy0HOQcsBzcHOQcuBywHOgcvBy4HOgcuBzkHOwcwBy8HOwcvBzoHPAcxBzAHPAcwBzsHPQcxBzwHPQcyBzEHPgczBzIHPgcyBz0HPwczBz4HPwc0BzMHPwc1BzQHQAc1Bz8HQAc2BzUHQQc2B0AHQQcHAgQCQQcEAjYHQgc4B0MHQgc5BzcHQgc3BzgHRAc5B0IHRQc5B0QHRQc6BzkHRgc7BzoHRgc8BzsHRgc6B0UHRwc8B0YHSAc9BzwHSAc8B0cHSQc+Bz0HSQc9B0gHSgc+B0kHSgc/Bz4HSwdABz8HSwc/B0oHTAcHAkEHTAcGAgcCTAcIAgYCTAdAB0sHTAdBB0AHTQfoBucGTQdDB+gGTQdCB0MHTQfnBk4HTQdEB0IHTwdEB00HTwdNB04HTwdFB0QHUAdOB1EHUAdRB1IHUAdPB04HUAdFB08HUwdGB0UHUwdFB1AHUwdQB1IHVAdSB1UHVAdGB1MHVAdTB1IHVAdHB0YHVgdVB1cHVgdHB1QHVgdIB0cHVgdJB0gHVgdUB1UHWAdWB1cHWAdXB1kHWAdJB1YHWgdZB1sHWgdKB0kHWgdLB0oHWgdYB1kHWgdJB1gHXAdbB10HXAdMB0sHXAdaB1sHXAdLB1oHXgddB18HXgdfBwkCXgcJAggCXgcIAkwHXgdcB10HXgdMB1wHYAfnBukGYAfpBmEHYgdOB+cGYgfnBmAHYwdRB04HYwdOB2IHZAdSB1EHZAdRB2MHZQdVB1IHZQdSB2QHZgdXB1UHZgdZB1cHZgdVB2UHZwdZB2YHaAdbB1kHaAdZB2cHaQddB1sHaQdfB10HaQdbB2gHagdfB2kHOwIJAl8HOwJfB2oHawdgB2EHawdhB2wHbQdiB2AHbQdgB2sHbgdjB2IHbgdiB20HbwdkB2MHbwdjB24HcAdlB2QHcAdkB28HcQdmB2UHcQdlB3AHcgdnB2YHcgdmB3EHcwdoB2cHcwdnB3IHdAdoB3MHdAdpB2gHdQdqB2kHdQc7AmoHdQdpB3QHdQdIAjsCdgdsB3cHdgdrB2wHeAdtB2sHeAdrB3YHeQduB20HeQdtB3gHegdvB24HegduB3kHewdwB28HewdvB3oHfAdxB3AHfAdwB3sHfQdyB3EHfQdxB3wHfgdyB30HfgdzB3IHfwd0B3MHfwdzB34HgAdJAkgCgAd0B38HgAdIAnUHgAd1B3QHgQd3B4IHgQd2B3cHgwd2B4EHgwd4B3YHhAd4B4MHhAd5B3gHhQd5B4QHhQd6B3kHhgd7B3oHhgd6B4UHhwd8B3sHhwd7B4YHiAd9B3wHiAd8B4cHiQd+B30HiQd9B4gHigd/B34Higd+B4kHiwd/B4oHiwdHAkkCiweAB38HiwdJAoAHjAeCB40HjAeBB4IHjgeDB4EHjgeBB4wHjweEB4MHjweDB44HkAeFB4QHkAeEB48HkQeFB5AHkQeGB4UHkgeHB4YHkgeGB5EHkweHB5IHkweIB4cHlAeJB4gHlAeIB5MHlQeKB4kHlQeJB5QHlgdOAkcClgdHAosHlgeLB4oHlgeKB5UHlweNB5gHlweMB40HmQeOB4wHmQeMB5cHmgeOB5kHmgePB44HmwePB5oHmweQB48HnAeQB5sHnAeRB5AHnQeRB5wHnQeSB5EHngeSB50HngeTB5IHnweTB54HnweUB5MHoAeVB5QHoAeUB58HoQeWB5UHoQeVB6AHoQdNAk4CoQdOApYHogeYB6MHogeXB5gHpAeXB6IHpAeZB5cHpQeaB5kHpQeZB6QHpgebB5oHpgeaB6UHpwecB5sHpwebB6YHqAedB5wHqAecB6cHqQeeB50HqQedB6gHqgefB54HqgeeB6kHqwegB58HqwefB6oHrAegB6sHrAdNAqEHrAdPAk0CrAehB6AHrQeiB6MHrQejB64HrwekB6IHrweiB60HsAelB6QHsAekB68HsQemB6UHsQelB7AHsgenB6YHsgemB7EHsweoB6cHswenB7IHtAepB6gHtAeoB7MHtQepB7QHtQeqB6kHtgesB6sHtgerB6oHtgeqB7UHtwdKAk8CtwdPAqwHtwesB7YHuAeuB7kHuAetB64HuAevB60HugevB7gHuwewB68HuwexB7AHuwevB7oHvAexB7sHvQeyB7EHvQezB7IHvQexB7wHvgezB70HvwezB74Hvwe0B7MHwAe0B78HwAe1B7QHwQe1B8AHwQe2B7UHwQe3B7YHwge3B8EHwgdLAkoCwgdKArcHwwe5B8QHwwe4B7kHxQe4B8MHxQe6B7gHxge7B7oHxge6B8UHxwe7B8YHxwe8B7sHyAe8B8cHyAe9B7wHyQe+B70HyQe9B8gHyge/B74Hyge+B8kHywfAB78Hywe/B8oHzAfBB8AHzAfAB8sHzQfCB8EHzQdLAsIHzQdMAksCzQfBB8wHzgfEB88HzgfPB9AHzgfQB9EHzgfDB8QH0gfDB84H0gfRB9MH0gfOB9EH0gfFB8MH1AfFB9IH1AfTB9UH1AfGB8UH1AfSB9MH1gfVB9cH1gfHB8YH1gfIB8cH1gfUB9UH1gfGB9QH2AfIB9YH2AfXB9kH2AfWB9cH2gfIB9gH2gfJB8gH2gfYB9kH2gfZB9sH2gfKB8kH3AfbB90H3AfaB9sH3AfKB9oH3gfdB98H3gfLB8oH3gfcB90H3gfKB9wH4AfeB98H4AffB+EH4AfMB8sH4AfLB94H4gfhB+MH4gfjBzwC4gdGAkwC4gc8AkYC4gfgB+EH4gdMAs0H4gfNB8wH4gfMB+AH5QfmB+cH5wfoB+kH5wfmB+gH6QfqB+sH6QfoB+oH6wfsB+0H6wfqB+wH7QfuB+8H7QfsB+4H7wfwB/EH7wfuB/AH8QfyB/MH8QfwB/IH8wf0B/UH8wfyB/QH9QfRB9AH9Qf0B9EH9wf4B/kH+Qf6B/sH+Qf4B/oH+wf8B/0H+wf6B/wH/Qf+B/8H/Qf8B/4H/wcACAEI/wf+BwAIAQgCCAMIAQgACAIIAwgECAUIAwgCCAQIBQgGCAcIBQgECAYIBwjTB9EHBwgGCNMH9gflB+QH9gf3B+UH5Qf5B+YH5Qf3B/kH5gf7B+gH5gf5B/sH6Af9B+oH6Af7B/0H6gf/B+wH6gf9B/8H7AcBCO4H7Af/BwEI7gcDCPAH7gcBCAMI8AcFCPIH8AcDCAUI8gcHCPQH8gcFCAcI9AcHCNEHCAj3B/YHCAgJCPcH9wcKCPgH9wcJCAoI+AcLCPoH+AcKCAsI+gcMCPwH+gcLCAwI/AcNCP4H/AcMCA0I/gcOCAAI/gcNCA4IAAgPCAIIAAgOCA8IAggQCAQIAggPCBAIBAgRCAYIBAgQCBEIBggRCNMHEggTCBQIFAgVCBYIFAgTCBUIFggXCBgIFggVCBcIGAgZCBoIGAgXCBkIGggbCBwIGggZCBsIHAgdCB4IHAgbCB0IHggfCCAIHggdCB8IIAghCCIIIAgfCCEIIggjCCQIIgghCCMIJAjVB9MHJAgjCNUHEggJCAgIEggUCAkICQgWCAoICQgUCBYICggYCAsICggWCBgICwgaCAwICwgYCBoIDAgcCA0IDAgaCBwIDQgeCA4IDQgcCB4IDgggCA8IDggeCCAIDwgiCBAIDwggCCIIEAgkCBEIEAgiCCQIEQgkCNMHJQgmCCcIJwgoCCkIJwgmCCgIKQgqCCsIKQgoCCoIKwgsCC0IKwgqCCwILQguCC8ILQgsCC4ILwgwCDEILwguCDAIMQgyCDMIMQgwCDIIMwg0CDUIMwgyCDQINQg2CDcINQg0CDYINwjXB9UHNwg2CNcHJQgTCBIIJQgnCBMIEwgpCBUIEwgnCCkIFQgrCBcIFQgpCCsIFwgtCBkIFwgrCC0IGQgvCBsIGQgtCC8IGwgxCB0IGwgvCDEIHQgzCB8IHQgxCDMIHwg1CCEIHwgzCDUIIQg3CCMIIQg1CDcIIwg3CNUHOQg6CDsIOwg8CD0IOwg6CDwIPQg+CD8IPQg8CD4IPwhACEEIPwg+CEAIQQhCCEMIQQhACEIIQwhECEUIQwhCCEQIRQhGCEcIRQhECEYIRwhICEkIRwhGCEgISQjZB9cHSQhICNkHOAgmCCUIOAg5CCYIJgg7CCgIJgg5CDsIKAg9CCoIKAg7CD0IKgg/CCwIKgg9CD8ILAhBCC4ILAg/CEEILghDCDAILghBCEMIMAhFCDIIMAhDCEUIMghHCDQIMghFCEcINAhJCDYINAhHCEkINghJCNcHSghLCEwITAhNCE4ITAhLCE0ITghPCFAITghNCE8IUAhRCFIIUAhPCFEIUghTCFQIUghRCFMIVAhVCFYIVAhTCFUIVghXCFgIVghVCFcIWAhZCFoIWAhXCFkIWghbCFwIWghZCFsIXAjbB9kHXAhbCNsHSgg5CDgISghMCDkIOQhOCDoIOQhMCE4IOghQCDwIOghOCFAIPAhSCD4IPAhQCFIIPghUCEAIPghSCFQIQAhWCEIIQAhUCFYIQghYCEQIQghWCFgIRAhaCEYIRAhYCFoIRghcCEgIRghaCFwISAhcCNkHXghfCGAIYAhhCGIIYAhfCGEIYghjCGQIYghhCGMIZAhlCGYIZAhjCGUIZghnCGgIZghlCGcIaAhpCGoIaAhnCGkIaghrCGwIaghpCGsIbAhtCG4IbAhrCG0IbgjdB9sHbghtCN0HXQhLCEoIXQheCEsISwhgCE0ISwheCGAITQhiCE8ITQhgCGIITwhkCFEITwhiCGQIUQhmCFMIUQhkCGYIUwhoCFUIUwhmCGgIVQhqCFcIVQhoCGoIVwhsCFkIVwhqCGwIWQhuCFsIWQhsCG4IWwhuCNsHbwhwCHEIcQhyCHMIcQhwCHIIcwh0CHUIcwhyCHQIdQh2CHcIdQh0CHYIdwh4CHkIdwh2CHgIeQh6CHsIeQh4CHoIewh8CH0Iewh6CHwIfQh+CH8IfQh8CH4IfwiACIEIfwh+CIAIgQjfB90HgQiACN8HbwheCF0IbwhxCF4IXghzCF8IXghxCHMIXwh1CGEIXwhzCHUIYQh3CGMIYQh1CHcIYwh5CGUIYwh3CHkIZQh7CGcIZQh5CHsIZwh9CGkIZwh7CH0IaQh/CGsIaQh9CH8IawiBCG0Iawh/CIEIbQiBCN0HgwiECIUIhQiGCIcIhQiECIYIhwiICIkIhwiGCIgIiQiKCIsIiQiICIoIiwiMCI0IiwiKCIwIjQiOCI8IjQiMCI4IjwiQCJEIjwiOCJAIkQiSCJMIkQiQCJIIkwjhB98HkwiSCOEHgghwCG8IggiDCHAIcAiFCHIIcAiDCIUIcgiHCHQIcgiFCIcIdAiJCHYIdAiHCIkIdgiLCHgIdgiJCIsIeAiNCHoIeAiLCI0IegiPCHwIegiNCI8IfAiRCH4IfAiPCJEIfgiTCIAIfgiRCJMIgAiTCN8HlQiWCJcIlwiYCJkIlwiWCJgImQiaCJsImQiYCJoImwicCJ0ImwiaCJwInQieCJ8InQicCJ4InwigCKEInwieCKAIoQiiCKMIoQigCKIIowikCKUIowiiCKQIpQjjB+EHpQikCOMHlAiDCIIIlAiVCIMIgwiXCIQIgwiVCJcIhAiZCIYIhAiXCJkIhgibCIgIhgiZCJsIiAidCIoIiAibCJ0IigifCIwIigidCJ8IjAihCI4IjAifCKEIjgijCJAIjgihCKMIkAilCJIIkAijCKUIkgilCOEHPQI+AqYIpgg/AqcIpgg+Aj8CpwhAAqgIpwg/AkACqAhBAqkIqAhAAkECqQhCAqoIqQhBAkICqghDAqsIqghCAkMCqwhEAqwIqwhDAkQCrAhFAq0IrAhEAkUCrQg8AuMHrQhFAjwCxAGVCJQIxAE9ApUIlQimCJYIlQg9AqYIlginCJgIlgimCKcImAioCJoImAinCKgImgipCJwImgioCKkInAiqCJ4InAipCKoIngirCKAIngiqCKsIoAisCKIIoAirCKwIogitCKQIogisCK0IpAitCOMHrgivCLAIsAixCLIIsAivCLEIsgj2B+QHsgixCPYHrgizCLQIrgiwCLMIswiyCLUIswiwCLIItQiyCOQHtgi3CLgIuAi5CLoIuAi3CLkIuggICPYHugi5CAgItgivCK4Itgi4CK8Irwi6CLEIrwi4CLoIsQi6CPYHuwi8CL0IvQi+CL8IvQi8CL4IvwgSCAgIvwi+CBIIuwi3CLYIuwi9CLcItwi/CLkItwi9CL8IuQi/CAgIwAjBCMIIwgjDCMQIwgjBCMMIxAglCBIIxAjDCCUIwAi8CLsIwAjCCLwIvAjECL4IvAjCCMQIvgjECBIIxQjGCMcIxwjICMkIxwjGCMgIyQg4CCUIyQjICDgIxQjBCMAIxQjHCMEIwQjJCMMIwQjHCMkIwwjJCCUIygjLCMwIzAjNCM4IzAjLCM0IzghKCDgIzgjNCEoIygjGCMUIygjMCMYIxgjOCMgIxgjMCM4IyAjOCDgIzwjQCNEI0QjSCNMI0QjQCNII0whdCEoI0wjSCF0IzwjLCMoIzwjRCMsIywjTCM0IywjRCNMIzQjTCEoI1AjVCNYI1gjXCNgI1gjVCNcI2AhvCF0I2AjXCG8I1AjQCM8I1AjWCNAI0AjYCNII0AjWCNgI0gjYCF0I2QjaCNsI2wjcCN0I2wjaCNwI3QiCCG8I3QjcCIII2QjVCNQI2QjbCNUI1QjdCNcI1QjbCN0I1wjdCG8I3gjfCOAI4AjhCOII4AjfCOEI4giUCIII4gjhCJQI3gjjCN8I3wjkCOEI3wjjCOQI4QjEAZQI4QjkCMQB3gjBAeMI3gi1AcEB4wjDAeQI4wjBAcMB5AjDAcQB3gjaCNkI3gjgCNoI2gjiCNwI2gjgCOII3AjiCIII5QjmCOcI5QjoCOYI5gjpCOoI5gjoCOkI6gjpCLQI5QjrCOgI6AjsCOkI6AjrCOwI6QiuCLQI6QjsCK4I7QjuCO8I7wjwCPEI7wjuCPAI8Qi2CK4I8QjwCLYI7QjrCOUI7QjvCOsI6wjxCOwI6wjvCPEI7AjxCK4I8gjzCPQI9Aj1CPYI9AjzCPUI9gi7CLYI9gj1CLsI8gjuCO0I8gj0CO4I7gj2CPAI7gj0CPYI8Aj2CLYI9wjzCPII9wj4CPMI8wj5CPUI8wj4CPkI9Qj5CLsI9wj6CPgI+Aj7CPkI+Aj6CPsI+QjACLsI+Qj7CMAI/Aj9CP4I/gj/CAAJ/gj9CP8IAAnFCMAIAAn/CMUI/Aj6CPcI/Aj+CPoI+ggACfsI+gj+CAAJ+wgACcAIAQn9CPwIAQkCCf0I/QgDCf8I/QgCCQMJ/wgDCcUIAQkECQIJAgkFCQMJAgkECQUJAwnKCMUIAwkFCcoIBgkECQEJBgkHCQQJBAkICQUJBAkHCQgJBQkICcoIBgkJCQcJBwkKCQgJBwkJCQoJCAnPCMoICAkKCc8ICwkJCQYJCwkMCQkJCQkNCQoJCQkMCQ0JCgkNCc8ICwkOCQwJDAkPCQ0JDAkOCQ8JDQnUCM8IDQkPCdQIEAkOCQsJEAkRCQ4JDgkSCQ8JDgkRCRIJDwkSCdQIEAkTCREJEQkUCRIJEQkTCRQJEgnZCNQIEgkUCdkIFQkTCRAJFQkWCRMJEwkXCRQJEwkWCRcJFAkXCdkIFQmyARgJFQmoAbIBGAm0ARkJGAmyAbQBGQm0AbUBFQkYCRoJGgkZCRsJGgkYCRkJGwm1Ad4IGwkZCbUBFQkaCRYJFgkbCRcJFgkaCRsJFwneCNkIFwkbCd4IHAkdCR4JHgkfCSAJHgkdCR8JIAnlCOcIIAkfCeUIHAkhCSIJHAkeCSEJIQkgCSMJIQkeCSAJIwkgCecIJAkdCRwJJAklCR0JHQkmCR8JHQklCSYJHwkmCeUIJAknCSUJJQkoCSYJJQknCSgJJgntCOUIJgkoCe0IKQknCSQJKQkqCScJJwkrCSgJJwkqCSsJKAkrCe0IKQksCSoJKgktCSsJKgksCS0JKwnyCO0IKwktCfIILgksCSkJLgkvCSwJLAkwCS0JLAkvCTAJLQkwCfIILgkxCS8JLwkyCTAJLwkxCTIJMAn3CPIIMAkyCfcIMwkxCS4JMwk0CTEJMQk1CTIJMQk0CTUJMgk1CfcIMwk2CTQJNAk3CTUJNAk2CTcJNQn8CPcINQk3CfwIOAk2CTMJOAk5CTYJNgk6CTcJNgk5CToJNwk6CfwIOAk7CTkJOQk8CToJOQk7CTwJOgkBCfwIOgk8CQEJPQk+CT8JPwlACUEJPwk+CUAJQQkGCQEJQQlACQYJPQk7CTgJPQk/CTsJOwlBCTwJOwk/CUEJPAlBCQEJQgk+CT0JQglDCT4JPglECUAJPglDCUQJQAlECQYJQglFCUMJQwlGCUQJQwlFCUYJRAkLCQYJRAlGCQsJRwlFCUIJRwlICUUJRQlJCUYJRQlICUkJRglJCQsJRwlKCUgJSAlLCUkJSAlKCUsJSQkQCQsJSQlLCRAJTAlKCUcJTAlNCUoJSglOCUsJSglNCU4JSwlOCRAJTAmlAU8JTAmdAaUBTwmnAVAJTwmlAacBUAmnAagBTAlPCVEJUQlQCVIJUQlPCVAJUgmoARUJUglQCagBTAlRCU0JTQlSCU4JTQlRCVIJTgkVCRAJTglSCRUJUwlUCVUJUwlWCVQJVAlXCVgJVAlWCVcJWAlXCSIJUwlZCVYJVglaCVcJVglZCVoJVwkcCSIJVwlaCRwJWwlcCV0JXQleCV8JXQlcCV4JXwkkCRwJXwleCSQJWwlZCVMJWwldCVkJWQlfCVoJWQldCV8JWglfCRwJYAlcCVsJYAlhCVwJXAliCV4JXAlhCWIJXgliCSQJYAljCWEJYQlkCWIJYQljCWQJYgkpCSQJYglkCSkJZQljCWAJZQlmCWMJYwlnCWQJYwlmCWcJZAlnCSkJZQloCWYJZglpCWcJZgloCWkJZwkuCSkJZwlpCS4JagloCWUJaglrCWgJaAlsCWkJaAlrCWwJaQlsCS4JagltCWsJawluCWwJawltCW4JbAkzCS4JbAluCTMJbwltCWoJbwlwCW0JbQlxCW4JbQlwCXEJbglxCTMJbwlyCXAJcAlzCXEJcAlyCXMJcQk4CTMJcQlzCTgJdAl1CXYJdgl3CXgJdgl1CXcJeAk9CTgJeAl3CT0JdAlyCW8JdAl2CXIJcgl4CXMJcgl2CXgJcwl4CTgJeQl6CXsJewl8CX0Jewl6CXwJfQlCCT0JfQl8CUIJeQl1CXQJeQl7CXUJdQl9CXcJdQl7CX0Jdwl9CT0Jfgl/CYAJgAmBCYIJgAl/CYEJgglHCUIJggmBCUcJfgl6CXkJfgmACXoJegmCCXwJegmACYIJfAmCCUIJgwl/CX4JgwmECX8JfwmFCYEJfwmECYUJgQmFCUcJgwmGCYQJhAmHCYUJhAmGCYcJhQlMCUcJhQmHCUwJgwmICYYJhgmJCYcJhgmICYkJhwmdAUwJhwmJCZ0BgwmaAYgJgwmRAZoBiAmcAYkJiAmaAZwBiQmcAZ0BigmLCYwJjAlbCVMJjAmLCVsJigmNCY4JigmPCY0JjQmPCVUJkAmRCZIJkwmRCZAJkwmUCZEJigmUCZMJigmOCZQJigmMCY8JjwlTCVUJjwmMCVMJlQmLCYoJlQmWCYsJiwmWCVsJlwmYCZkJmQlgCVsJmQmYCWAJlwmaCZgJmAllCWAJmAmaCWUJlwmWCZUJlwmZCZYJlgmZCVsJmwmaCZcJmwmcCZoJmgmcCWUJnQmeCZ8JnwlqCWUJnwmeCWoJnQmcCZsJnQmfCZwJnAmfCWUJoAmhCaIJoglvCWoJogmhCW8JoAmeCZ0JoAmiCZ4JngmiCWoJowmkCaUJpQl0CW8JpQmkCXQJowmhCaAJowmlCaEJoQmlCW8JpgmnCagJqAl5CXQJqAmnCXkJpgmkCaMJpgmoCaQJpAmoCXQJqQmnCaYJqQmqCacJpwmqCXkJqQmrCaoJqgl+CXkJqgmrCX4JrAmtCa4JrgmDCX4JrgmtCYMJrAmvCa0JrQmRAYMJrQmvCZEBkgGwCYcBrAmTAa8JrAmSAZMBrAmwCZIBrwmTAZEBrAmrCakJrAmuCasJqwmuCX4JsQmQCZIJsQmyCZAJkAmzCZMJkAmyCbMJkwmzCYoJtAmyCbEJtAm1CbIJsgm2CbMJsgm1CbYJswm2CYoJtAm3CbUJtQm4CbYJtQm3CbgJtgmVCYoJtgm4CZUJuQm6CbsJuwm8Cb0Juwm6CbwJvQmXCZUJvQm8CZcJuQm3CbQJuQm7CbcJtwm9CbgJtwm7Cb0JuAm9CZUJvgm6CbkJvgm/CboJugnACbwJugm/CcAJvAnACZcJvgnBCb8JvwnCCcAJvwnBCcIJwAmbCZcJwAnCCZsJwwnECcUJxQnGCccJxQnECcYJxwmdCZsJxwnGCZ0JwwnBCb4JwwnFCcEJwQnHCcIJwQnFCccJwgnHCZsJyAnJCcoJygnLCcwJygnJCcsJzAmgCZ0JzAnLCaAJyAnECcMJyAnKCcQJxAnMCcYJxAnKCcwJxgnMCZ0JzQnOCc8JzwnQCdEJzwnOCdAJ0QmjCaAJ0QnQCaMJzQnSCc4JzgnTCdAJzgnSCdMJ0AmmCaMJ0AnTCaYJzQnJCcgJzQnPCckJyQnRCcsJyQnPCdEJywnRCaAJ1AnSCc0J1AnVCdIJ0gnWCdMJ0gnVCdYJ0wnWCaYJ1wnYCdkJ2QnaCdsJ2QnYCdoJ2wmpCaYJ2wnaCakJ1wncCdgJ2AndCdoJ2AncCd0J2gmsCakJ2gndCawJ1wnVCdQJ1wnZCdUJ1QnbCdYJ1QnZCdsJ1gnbCaYJ3gmGAd8J3gmDAYYB3wmGAYcB3gnfCeAJ4AmwCeEJ4AmHAbAJ4AnfCYcB4QmwCawJ3gncCdcJ3gngCdwJ3AnhCd0J3AngCeEJ3QnhCawJ4gnjCeQJ4gnlCeMJ4wnlCZIJ4gnmCeUJ5QmxCZIJ5QnmCbEJ5wnoCekJ6Qm0CbEJ6QnoCbQJ5wnmCeIJ5wnpCeYJ5gnpCbEJ6gnoCecJ6gnrCegJ6AnrCbQJ6gnsCesJ6wm5CbQJ6wnsCbkJ7QnsCeoJ7QnuCewJ7AnuCbkJ7QnvCe4J7gm+CbkJ7gnvCb4J8AnvCe0J8AnxCe8J7wnxCb4J8AnyCfEJ8QnDCb4J8QnyCcMJ8wnyCfAJ8wn0CfIJ8gn0CcMJ8wn1CfQJ9AnICcMJ9An1CcgJ8wn2CfUJ9QnNCcgJ9Qn2Cc0J9wn2CfMJ9wn4CfYJ9gn4Cc0J+Qn4CfcJ+Qn6CfgJ+An6Cc0J+Qn7CfoJ+gnUCc0J+gn7CdQJ/An7CfkJ/An9CfsJ+wn9CdQJ/An+Cf0J/QnXCdQJ/Qn+CdcJ/wkACgEKAQreCdcJAQoACt4J/wn+CfwJ/wkBCv4J/gkBCtcJ/wmVAQIK/wmUAZUBAgqVAYMB/wkCCgAKAAqDAd4JAAoCCoMBAwrkCQQKAwriCeQJBQrnCeIJBQrqCecJBQriCQMKBgrqCQUKBwrtCeoJBwrqCQYKCArwCe0JCArzCfAJCArtCQcKCQr3CfMJCQrzCQgKCgr3CQkKCwr3CQoKCwr5CfcJDAr/CfwJDAr8CfkJDAr5CQsKDQr/CQwKDQqUAf8JDQqeAZQBDgoECg8KDgoDCgQKEAoFCgMKEAoGCgUKEAoDCg4KEQoGChAKEgoHCgYKEgoGChEKEwoICgcKEwoHChIKFAoJCggKFAoIChMKFQoKCgkKFQoLCgoKFQoJChQKFgoLChUKFwoMCgsKFwoLChYKGAoNCgwKGAqpAZ4BGAqeAQ0KGAoMChcKGQoPChoKGQoOCg8KGwoOChkKGwoQCg4KGwoRChAKHAoRChsKHQoSChEKHQoRChwKHgoSCh0KHgoTChIKHgoUChMKHwoUCh4KHwoVChQKIAoVCh8KIQoVCiAKIQoWChUKIgoWCiEKIgoXChYKIwoXCiIKIwq2AakBIwrMAbYBIwqpARgKIwoYChcKJAoaCiUKJAobChkKJAoZChoKJgobCiQKJwobCiYKJwocChsKKAodChwKKAocCicKKQoeCh0KKQodCigKKgofCh4KKgoeCikKKwogCh8KKwofCioKLAohCiAKLAogCisKLQohCiwKLQoiCiEKLgrMASMKLgojCiIKLgoiCi0KLwolCjAKLwokCiUKLwomCiQKMQomCi8KMgonCiYKMgomCjEKMwooCicKMwonCjIKNAopCigKNAoqCikKNAooCjMKNQorCioKNQoqCjQKNgorCjUKNwosCisKNworCjYKOAotCiwKOAouCi0KOAosCjcKOQrMAS4KOQrNAcwBOQouCjgKOgowCjsKOgovCjAKPAoxCi8KPAovCjoKPQoyCjEKPQoxCjwKPgozCjIKPgoyCj0KPwo0CjMKPwozCj4KQAo1CjQKQAo0Cj8KQQo1CkAKQQo2CjUKQQo3CjYKQgo3CkEKQwo3CkIKQwo4CjcKRAo4CkMKRArOAc0BRArNATkKRAo5CjgKRQo7CkYKRQpHCkgKRQpGCkcKSApHCkkKRQo6CjsKSgo8CjoKSgo6CkUKSwo8CkoKSwo9CjwKTAo9CksKTAo+Cj0KTQo+CkwKTQo/Cj4KTgo/Ck0KTgpACj8KTwpACk4KTwpBCkAKUApBCk8KUApCCkEKUQpDCkIKUQpCClAKUgpECkMKUgrOAUQKUgpDClEKUgrQAc4BUgrRAdABUgpTCtEB0QFTCtMBSApUCkUKVQpICkkKVQpUCkgKVgpKCkUKVgpXCkoKWApXClYKVApWCkUKWApUClUKWApWClQKWQpLCkoKWQpaCksKWwpaClkKVwpZCkoKWwpXClgKWwpZClcKXApMCksKXApdCkwKXgpdClwKWgpcCksKXgpaClsKXgpcCloKXwpNCkwKXwpgCk0KYQpgCl8KYApOCk0KYApiCk4KYQpiCmAKXQpfCkwKYQpdCl4KYQpfCl0KYgpjCk4KZApiCmEKZApjCmIKZQpPCk4KZQpmCk8KZwpmCmUKZgpQCk8KZgpoClAKZwpoCmYKYwplCk4KZwpjCmQKZwplCmMKaAppClAKagpoCmcKagppCmgKaQprClAKbAppCmoKbAprCmkKawpRClAKawptClEKbAptCmsKbQpSClEKbQpuClIKbApuCm0KbwpTClIKcApTCm8KcArTAVMKcAr1AdMBcApxCvUB9QFxCvcBbgpvClIKcApuCmwKcApvCm4KcgpzCkkKdApzCnIKdAp1CnMKdgp0CncKdgp1CnQKdgp4CnkKdgp3CngKeQp4CnoKcwpVCkkKcwp7ClUKdQp7CnMKdQp8CnsKdgp8CnUKfQpYClUKfQp+ClgKfwp+Cn0KfwqACn4KgQqACn8KfgpbClgKfgqCClsKgAqCCn4KgAqDCoIKgQqDCoAKewp9ClUKfAp9CnsKfAp/Cn0KgQp8CnYKgQp/CnwKggqEClsKgwqECoIKgwqFCoQKhgqDCoEKhgqFCoMKhwpeClsKhwqICl4KiQqICocKiQqKCogKiwqKCokKiAphCl4KiAqMCmEKigqMCogKigqNCowKiwqNCooKhAqHClsKhQqHCoQKhQqJCocKiwqFCoYKiwqJCoUKjAqOCmEKjQqOCowKjQqPCo4KkAqNCosKkAqPCo0KkQpkCmEKkQqSCmQKkwqSCpEKkwqUCpIKlQqUCpMKjgqRCmEKjwqRCo4KjwqTCpEKlQqPCpAKlQqTCo8KkgpnCmQKkgqWCmcKlAqWCpIKlAqXCpYKlQqXCpQKlgqYCmcKlwqYCpYKlwqZCpgKmgqXCpUKmgqZCpcKmwpqCmcKmwqcCmoKnQqcCpsKnQqeCpwKnwqeCp0KmAqbCmcKmQqbCpgKmQqdCpsKnwqZCpoKnwqdCpkKoApsCmoKoAqhCmwKogqhCqAKoQpwCmwKoQqkCnAKogqkCqEKogqlCqQKowqlCqIKnAqgCmoKngqgCpwKngqiCqAKowqeCp8KowqiCp4KpgpxCnAKpwpxCqYKpwr3AXEKpwqoCvcBqQqoCqcKpAqmCnAKpQqmCqQKpQqnCqYKqQqlCqMKqQqnCqUKeQqqCnYKqwp5CnoKqwqqCnkKqgqsCnYKrQqqCqsKrQqsCqoKrAqBCnYKrAquCoEKrQquCqwKrgqvCoEKsAquCq0KsAqvCq4KrwqGCoEKrwqxCoYKsAqxCq8KsgqLCoYKsgqzCosKtAqzCrIKsQqyCoYKtAqxCrAKtAqyCrEKswq1CosKtgqzCrQKtgq1CrMKtQqQCosKtQq3CpAKtgq3CrUKtwq4CpAKuQq3CrYKuQq4CrcKuAqVCpAKuAq6CpUKuQq6CrgKugq7CpUKvAq6CrkKvAq7CroKuwqaCpUKuwq9CpoKvAq9CrsKvQqfCpoKvQq+Cp8KvAq+Cr0Kvgq/Cp8KwAq+CrwKwAq/Cr4KvwrBCp8Kwgq/CsAKwgrBCr8KwQqjCp8KwQrDCqMKwgrDCsEKwwrECqMKxQrDCsIKxQrECsMKxgr6AfcBxwr6AcYKxwr8AfoBxQr8AccKxQr+AfwBxQoSAv4BxQrIChICEgLJChQCEgLICskKFALJChYCqArGCvcBygqoCqkKygrGCqgKygrHCsYKxQrHCsoKxAqpCqMKxArKCqkKxQrKCsQKywrMCnoKzQrMCssKzQrOCswKzwrNCtAKzwrOCs0KzAqrCnoKzArRCqsKzgrRCswKzgrSCtEKzwrSCs4K0wqtCqsK0wrUCq0K1QrUCtMK1QrWCtQK1wrWCtUK0QrTCqsK0grTCtEK0grVCtMK1wrSCs8K1wrVCtIK2AqwCq0K2ArZCrAK2grZCtgK2grbCtkK3ArbCtoK1ArYCq0K1grYCtQK1graCtgK3ArWCtcK3AraCtYK3Qq0CrAK3QreCrQK3wreCt0K3wrgCt4K4QrgCt8K2QrdCrAK2wrdCtkK2wrfCt0K4QrbCtwK4QrfCtsK4gq2CrQK4grjCrYK5ArjCuIK5ArlCuMK5grlCuQK3griCrQK4AriCt4K4ArkCuIK5grgCuEK5grkCuAK5wq5CrYK5wroCrkK6QroCucK6QrqCugK6wrqCukK4wrnCrYK5QrnCuMK5QrpCucK6wrlCuYK6wrpCuUK7Aq8CrkK7ArtCrwK7grtCuwK7grvCu0K8ArvCu4K7QrACrwK7QrxCsAK7wrxCu0K7wryCvEK8AryCu8K6ArsCrkK6grsCugK6gruCuwK8ArqCusK8AruCuoK8QrzCsAK8grzCvEK8gr0CvMK9QryCvAK9Qr0CvIK9grCCsAK9gr3CsIK+Ar3CvYK+Ar5CvcK+gr5CvgK8wr2CsAK9Ar2CvMK9Ar4CvYK+gr0CvUK+gr4CvQK+wrICsUK/ArICvsK/ArJCsgK/QrJCvwK/QoWAskK/grFCsIK/gr7CsUK/wr7Cv4K/wr8CvsK/Qr8Cv8K9wr+CsIK+Qr+CvcK+Qr/Cv4K/Qr5CvoK/Qr/CvkKAAsBC9AKAgsBCwALAgsDCwELBAsCCwULBAsDCwILAQvPCtAKAQsGC88KAwsGCwELAwsHCwYLBAsHCwMLCAvXCs8KCAsJC9cKCgsJCwgLCgsLCwkLDAsLCwoLBgsIC88KBwsICwYLBwsKCwgLDAsHCwQLDAsKCwcLDQvcCtcKDQsOC9wKDwsOCw0LDwsQCw4LEQsQCw8LCQsNC9cKCwsNCwkLCwsPCw0LEQsLCwwLEQsPCwsLEgvhCtwKEgsTC+EKFAsTCxILFAsVCxMLFgsVCxQLEwvmCuEKEwsXC+YKFQsXCxMLFQsYCxcLFgsYCxULDgsSC9wKEAsSCw4LEAsUCxILFgsQCxELFgsUCxALFwsZC+YKGAsZCxcLGAsaCxkLGwsYCxYLGwsaCxgLHAvrCuYKHAsdC+sKHgsdCxwLHgsfCx0LIAsfCx4LGQscC+YKGgscCxkLGgseCxwLIAsaCxsLIAseCxoLIQvwCusKIQsiC/AKIwsiCyELIwskCyILJQskCyMLHQshC+sKHwshCx0LHwsjCyELJQsfCyALJQsjCx8LJgv1CvAKJgsnC/UKKAsnCyYLKAspCycLKgspCygLJwv6CvUKJwsrC/oKKQsrCycLKQssCysLKgssCykLIgsmC/AKJAsmCyILJAsoCyYLKgskCyULKgsoCyQLKwstC/oKLAstCysLLAsuCy0LLwssCyoLLwsuCywLMAsWAv0KMAsxCxYCMgsxCzALMgszCzELNAszCzILLQs1C/oKLgs1Cy0LLgs2CzULNAsuCy8LNAs2Cy4LNQv9CvoKNQswC/0KNgswCzULNgsyCzALNAsyCzYLMQscAhYCMwscAjELMwseAhwCNAseAjMLNAsgAh4CNAsoAiACNAs3CygCKAI4CyoCKAI3CzgLKgI4CywCOQs6CwULOws6CzkLOws8CzoLPQs7Cz4LPQs8CzsLPQs/C0ALPQs+Cz8LQAtBC0ILQAs/C0ELQgtBC0MLPQtAC0QLRAtCC0ULRAtAC0ILRQtDC0YLRQtCC0MLOgsECwULOgtHCwQLPAtHCzoLPAtIC0cLPQtICzwLSQtKC0sLSwtMC00LSwtKC0wLTQtGC04LTQtMC0YLTwsMCwQLTwtQCwwLUQtQC08LUQtSC1ALSQtSC1ELSQtEC0oLSQs9C0QLSgtFC0wLSgtEC0ULTAtFC0YLRwtPCwQLSAtPC0cLSAtRC08LSQtICz0LSQtRC0gLUwtUC1ULVQtWC1cLVQtUC1YLVwtOC1gLVwtWC04LWQsRCwwLWQtaCxELWwtaC1kLWwtcC1oLUwtcC1sLUwtLC1QLUwtJC0sLVAtNC1YLVAtLC00LVgtNC04LUAtZCwwLUgtZC1ALUgtbC1kLUwtSC0kLUwtbC1ILXQteC18LXwtgC2ELXwteC2ALYQtYC2ILYQtgC1gLXQtfC2MLYwthC2QLYwtfC2ELZAtiC2ULZAthC2ILXQtVC14LXQtTC1ULXgtXC2ALXgtVC1cLYAtXC1gLZgsWCxELZgtnCxYLaAtnC2YLaAtpC2cLXQtpC2gLWgtmCxELXAtmC1oLXAtoC2YLXQtcC1MLXQtoC1wLagsbCxYLagtrCxsLbAtrC2oLbAttC2sLbgttC2wLZwtqCxYLaQtqC2cLaQtsC2oLbgtpC10LbgtsC2kLbgtjC28LbgtdC2MLbwtkC3ALbwtjC2QLcAtkC2ULcQtyC3MLcwt0C3ULcwtyC3QLdQtlC3YLdQt0C2ULdwsgCxsLdwt4CyALeQt4C3cLeQt6C3gLcQt6C3kLawt3CxsLbQt3C2sLbQt5C3cLcQttC24LcQt5C20LcQtvC3ILcQtuC28LcgtwC3QLcgtvC3ALdAtwC2ULewtzC3wLewtxC3MLfAt1C30LfAtzC3ULfQt1C3YLewt8C34Lfgt9C38Lfgt8C30Lfwt2C4ALfwt9C3YLewt+C4ELgQt/C4ILgQt+C38LgguAC4MLggt/C4ALhAslCyALhAuFCyULhguFC4QLhguHC4ULewuHC4YLhQsqCyULhQuICyoLhwuIC4ULhwuJC4gLewuJC4cLeAuECyALeguEC3gLeguGC4QLewt6C3ELewuGC3oLiAuKCyoLiQuKC4gLiQuLC4oLjAuJC3sLjAuLC4kLjAuBC40LjAt7C4ELjQuCC44LjQuBC4ILjguCC4MLiguPCyoLiwuPC4oLiwuQC48LkQuLC4wLkQuQC4sLkQuSC5MLkwuUC5ULkwuSC5QLlQuDC5YLlQuUC4MLjwsvCyoLjwuXCy8LkAuXC48LkAuYC5cLkQuYC5ALkQuNC5ILkQuMC40LkguOC5QLkguNC44LlAuOC4MLlwuZCy8LmAuZC5cLmAuaC5kLmwuYC5ELmwuaC5gLmwucC50LnQueC58LnQucC54LnwuWC6ALnwueC5YLmwudC6ELoQufC6ILoQudC58LogugCzoCogufC6ALmws2AiwCmwuhCzYCNgKiCzgCNgKhC6ILOAKiCzoCmwuTC5wLmwuRC5MLnAuVC54LnAuTC5ULnguVC5YLmQs0Cy8LmQujCzQLmgujC5kLmgukC6MLmwukC5oLows3CzQLpAs3C6MLpAs4CzcLmws4C6QLmwssAjgLJQGlC+gD6wOmC6UL6wOlCyUB7QOnC6YL7QOmC+sD7wOoC6cL7wOnC+0D8QOoC+8D8wOpC6gL8wOqC6kL8wOoC/ED9QOqC/MD9wOrC6oL9wOsC6sL9wOqC/UD+QOtC6wL+QOsC/cD+wOtC/kD/QOuC60L/QPFAa4L/QOtC/sDbQHFAf0DrwtGC0MLrwuwC0YLsQuwC68LsQuyC7ALswuyC7ELswu0C7ILtQu0C7MLtQu2C7QLtwu2C7ULtwu4C7YLuQu4C7cLuQu6C7gLuwu6C7kLuwu8C7oLvQu8C7sLvQu+C7wLvwu+C70LvwvAC74LwQvAC78LsAtOC0YLsAvCC04LwwvCC7ALwwvEC8ILxQvEC8MLxQvGC8QLxwvGC8ULxwvIC8YLyQvIC8cLyQvKC8gLywvKC8kLywvMC8oLzQvMC8sLzQvOC8wLzwvOC80LzwvQC84L0QvQC88L0QvSC9AL0wvSC9ELsgvDC7ALtAvDC7ILtAvFC8MLtgvFC7QLtgvHC8ULuAvHC7YLuAvJC8cLugvJC7gLugvLC8kLvAvLC7oLvAvNC8sLvgvNC7wLvgvPC80LwAvPC74LwAvRC88L0wvAC8EL0wvRC8AL1AtYC04L1AvVC1gLxAvVC9QLxAvWC9UL1wvWC8QL1wvYC9YL2QvYC9cL2QvaC9gL2wvaC9kL2wvcC9oL3QvcC9sL3QveC9wL3wveC90L3wvgC94L4QvgC98L4QviC+AL4wviC+EL4wvkC+IL5QvkC+MLwgvUC04LxAvUC8ILxgvXC8QLyAvXC8YLyAvZC9cLygvZC8gLygvbC9kLzAvbC8oLzAvdC9sLzgvdC8wLzgvfC90L0AvfC84L0AvhC98L0gvhC9AL0gvjC+EL5QvSC9ML5QvjC9IL1gvmC9UL2AvmC9YL2AvnC+YL2gvnC9gL2gvoC+cL3AvoC9oL3AvpC+gL3gvpC9wL3gvqC+kL4AvqC94L4AvrC+oL4gvrC+AL4gvsC+sL5AvsC+IL5AvtC+wL7gvkC+UL7gvtC+QL7wtiC1gL7wvwC2IL8QvwC+8L8QvyC/AL8wvyC/EL8wv0C/IL9Qv0C/ML9Qv2C/QL9wv2C/UL9wv4C/YL+Qv4C/cL+Qv6C/gL+wv6C/kL+wv8C/oL/Qv8C/sL/Qv+C/wL/wv+C/0L/wsADP4LAQwADP8L8AtlC2IL8AsCDGUL8gsCDPAL8gsDDAIM9AsDDPIL9AsEDAMM9gsEDPQL9gsFDAQM+AsFDPYL+AsGDAUM+gsGDPgL+gsHDAYM/AsHDPoL/AsIDAcM/gsIDPwL/gsJDAgMAAwJDP4LAAwKDAkMAQwKDAAM1QvvC1gL5gvvC9UL5gvxC+8L5wvxC+YL5wvzC/EL6AvzC+cL6Av1C/ML6Qv1C+gL6Qv3C/UL6gv3C+kL6gv5C/cL6wv5C+oL6wv7C/kL7Av7C+sL7Av9C/sL7Qv9C+wL7Qv/C/0LAQztC+4LAQz/C+0LCwx2C2ULCwwMDHYLDQwMDAsMDQwODAwMDwwODA0MDwwQDA4MEQwQDA8MEQwSDBAMEwwSDBEMEwwUDBIMFQwUDBMMFQwWDBQMFwwWDBUMFwwYDBYMGQwYDBcMGQwaDBgMGwwaDBkMGwwcDBoMHQwcDBsMAgwLDGULAwwLDAIMAwwNDAsMBAwNDAMMBAwPDA0MBQwPDAQMBQwRDA8MBgwRDAUMBgwTDBEMBwwTDAYMBwwVDBMMCAwVDAcMCAwXDBUMCQwXDAgMCQwZDBcMCgwZDAkMCgwbDBkMHQwKDAEMHQwbDAoMHgyAC3YLHgwfDIALIAwfDB4MIAwhDB8MIgwhDCAMIgwjDCEMJAwjDCIMJAwlDCMMJgwlDCQMJgwnDCUMKAwnDCYMKAwpDCcMKgwpDCgMKgwrDCkMLAwrDCoMLAwtDCsMLgwtDCwMLgwvDC0MMAwvDC4MDAweDHYLDgweDAwMDgwgDB4MEAwgDA4MEAwiDCAMEgwiDBAMEgwkDCIMFAwkDBIMFAwmDCQMFgwmDBQMFgwoDCYMGAwoDBYMGAwqDCgMGgwqDBgMGgwsDCoMHAwsDBoMHAwuDCwMMAwcDB0MMAwuDBwMMQyDC4ALMQwyDIMLMwwyDDEMMww0DDIMNQw0DDMMNQw2DDQMNww2DDUMNww4DDYMOQw4DDcMOQw6DDgMOww6DDkMOww8DDoMPQw8DDsMPQw+DDwMPww+DD0MPwxADD4MQQxADD8MQQxCDEAMQwxCDEEMHwwxDIALIQwxDB8MIQwzDDEMIwwzDCEMIww1DDMMJQw1DCMMJQw3DDUMJww3DCUMJww5DDcMKQw5DCcMKQw7DDkMKww7DCkMKww9DDsMLQw9DCsMLQw/DD0MLww/DC0MLwxBDD8MQwwvDDAMQwxBDC8MRAyWC4MLRAxFDJYLRgxFDEQMRgxHDEUMSAxHDEYMSAxJDEcMSgxJDEgMSgxLDEkMTAxLDEoMTAxNDEsMTgxNDEwMTgxPDE0MUAxPDE4MUAxRDE8MUgxRDFAMUgxTDFEMVAxTDFIMVAxVDFMMVgxVDFQMMgxEDIMLNAxEDDIMNAxGDEQMNgxGDDQMNgxIDEYMOAxIDDYMOAxKDEgMOgxKDDgMOgxMDEoMPAxMDDoMPAxODEwMPgxODDwMPgxQDE4MQAxQDD4MQAxSDFAMQgxSDEAMQgxUDFIMVgxCDEMMVgxUDEIMRwxXDEUMSQxXDEcMSQxYDFcMSwxYDEkMSwxZDFgMTQxZDEsMTQxaDFkMTwxaDE0MTwxbDFoMUQxbDE8MUQxcDFsMUwxcDFEMUwxdDFwMVQxdDFMMVQxeDF0MXwxVDFYMXwxeDFUMYAygC5YLYAxhDKALYgxhDGAMYgxjDGEMZAxjDGIMZAxlDGMMZgxlDGQMZgxnDGUMaAxnDGYMaAxpDGcMagxpDGgMagxrDGkMbAxrDGoMbAxtDGsMbgxtDGwMbgxvDG0McAxvDG4McAxxDG8McgxxDHAMRQxgDJYLVwxgDEUMVwxiDGAMWAxiDFcMWAxkDGIMWQxkDFgMWQxmDGQMWgxmDFkMWgxoDGYMWwxoDFoMWwxqDGgMXAxqDFsMXAxsDGoMXQxsDFwMXQxuDGwMXgxuDF0MXgxwDG4McgxeDF8McgxwDF4MYQw6AqALYQxeAjoCcwxeAmEMcwxgAl4CdAxgAnMMdAxiAmACdQxiAnQMdQxkAmICdgxkAnUMdgxmAmQCdwxmAnYMdwxoAmYCeAxoAncMeAxqAmgCeQxqAngMeQxsAmoCegxsAnkMegxuAmwCUQJuAnoMYwxzDGEMZQxzDGMMZQx0DHMMZwx0DGUMZwx1DHQMaQx1DGcMaQx2DHUMawx2DGkMawx3DHYMbQx3DGsMbQx4DHcMbwx4DG0Mbwx5DHgMcQx5DG8McQx6DHkMUQJxDHIMUQJ6DHEMewx8DH0Mfgx7DH0Mfwx+DH0MgAx/DH0MgQyADH0MggyBDH0MgwyEDIUMhQyGDIIMhQyEDIYMgwyHDIQMhAyIDIYMhAyHDIgMgwyJDIcMhwyKDIgMhwyJDIoMgwyFDH0MfQyFDIIMiwzPAYwMjQzPAYsMjgzPAY0MjwzPAY4MrgvPAY8MxQHPAa4LkAyRDIkMiQySDIoMiQyRDJIMkAyJDIMMkwyUDJEMkQwLApIMkQyUDAsCkwyRDJAMlQyUDJMMlQyTDPIBlgyVDPIBlgyUDJUMlgyXDJQMlAyXDAsCmAyWDPIBmAyXDJYMmQyYDPIBmQyXDJgMmQyaDJcMlwyaDAsCmwyZDPIBmwyaDJkMnAyaDJsMnAybDPIBnQycDPIBnQyaDJwMngydDPIBngyaDJ0MnwzyAQoCnwyeDPIBnwyaDJ4MnwwKApoMmgwKAgsCoAyDDKEMoAyhDKIMoAyiDKMMoAyQDIMMpAyjDKUMpAzyAZMMpAyTDJAMpAygDKMMpAyQDKAMpgylDKcMpgzyAaQMpgykDKUMqAynDKkMqAymDKcMqAzyAaYMqgypDIwMqgyMDM8BqgyoDKkMqgzyAagMqwyqDM8BqwzyAaoMrAyrDM8BrAzyAasMrQysDM8BrQzyAawMrgytDM8BrgzyAa0MrwyuDM8BrwzyAa4MsAyvDM8BsAzyAa8MsAzPAfIBsQzTC8ELsQzBC7IMswzlC9MLswzTC7EMtAzuC+ULtAzlC7MMtQwBDO4LtQzuC7QMtgwdDAEMtgwBDLUMtwwwDB0MtwwdDLYMuAxDDDAMuAwwDLcMuQxWDEMMuQxDDLgMugxWDLkMugxfDFYMuwxyDF8MuwxRAnIMuwxfDLoMuwxSAlECvAyyDL0MvAyxDLIMvgyzDLEMvgyxDLwMvwy0DLMMvwyzDL4MwAy1DLQMwAy0DL8MwQy2DLUMwQy1DMAMwgy3DLYMwgy2DMEMwwy4DLcMwwy3DMIMxAy4DMMMxAy5DLgMxQy6DLkMxQy5DMQMxgxTAlICxgy6DMUMxgxSArsMxgy7DLoMxwy9DMgMxwy8DL0MyQy8DMcMyQy+DLwMygy+DMkMygy/DL4Mywy/DMoMywzADL8MzAzBDMAMzAzADMsMzQzCDMEMzQzBDMwMzgzDDMIMzgzCDM0MzwzEDMMMzwzDDM4M0AzFDMQM0AzEDM8M0QzFDNAM0QxQAlMC0QzGDMUM0QxTAsYM0gzIDNMM0gzHDMgM1AzJDMcM1AzHDNIM1QzKDMkM1QzJDNQM1gzLDMoM1gzKDNUM1wzLDNYM1wzMDMsM2AzNDMwM2AzMDNcM2QzNDNgM2QzODM0M2gzPDM4M2gzODNkM2wzQDM8M2wzPDNoM3AxVAlAC3AxQAtEM3AzRDNAM3AzQDNsM3QzTDN4M3QzSDNMM3wzUDNIM3wzSDN0M4AzUDN8M4AzVDNQM4QzVDOAM4QzWDNUM4gzWDOEM4gzXDNYM4wzXDOIM4wzYDNcM5AzYDOMM5AzZDNgM5QzZDOQM5QzaDNkM5gzbDNoM5gzaDOUM5wzcDNsM5wzbDOYM5wxWAlUC5wxVAtwM6AzeDOkM6AzpDOoM6AzdDN4M6wzdDOgM6wzfDN0M7AzgDN8M7AzfDOsM7QzhDOAM7QzgDOwM7gzhDO0M7gziDOEM7wziDO4M7wzjDOIM7wzkDOMM8AzkDO8M8QzkDPAM8QzlDOQM8gzlDPEM8gzmDOUM8wxWAucM8wxUAlYC8wzmDPIM8wznDOYM9AzrDOgM9AzoDOoM9QzrDPQM9gzsDOsM9gzrDPUM9wztDOwM9wzuDO0M9wzsDPYM+AzuDPcM+QzvDO4M+QzuDPgM+QzwDO8M+gzwDPkM+wzxDPAM+wzwDPoM/AzyDPEM/AzzDPIM/AzxDPsM/QxUAvMM/QxYAlQC/QzzDPwM/gzqDP8M/gz0DOoMAA30DP4MAA31DPQMAQ32DPUMAQ31DAANAg33DPYMAg32DAENAw34DPcMAw33DAINBA34DAMNBA35DPgMBQ35DAQNBQ36DPkMBg36DAUNBg37DPoMBw37DAYNBw38DPsMCA38DAcNCA1ZAlgCCA1YAv0MCA39DPwMCQ3/DAoNCQ3+DP8MCw3+DAkNCw0ADf4MDA0ADQsNDA0BDQANDQ0BDQwNDQ0CDQENDg0CDQ0NDg0DDQINDw0EDQMNDw0FDQQNDw0DDQ4NEA0FDQ8NEQ0GDQUNEQ0FDRANEg0HDQYNEg0IDQcNEg0GDRENEw1ZAggNEw1aAlkCEw0IDRINFA0JDQoNFA0KDRUNFA0VDRYNFA0WDRcNGA0JDRQNGA0MDQsNGA0UDRcNGA0XDRkNGA0LDQkNGg0MDRgNGg0ZDRsNGg0bDRwNGg0YDRkNHQ0cDR4NHQ0NDQwNHQ0aDRwNHQ0MDRoNHw0NDR0NHw0ODQ0NHw0dDR4NIA0ODR8NIA0eDSENIA0PDQ4NIA0fDR4NIg0hDSMNIg0QDQ8NIg0gDSENIg0PDSANJA0jDSUNJA0lDSYNJA0RDRANJA0QDSINJA0SDRENJA0iDSMNJw0kDSYNJw0SDSQNKA0mDSkNKA0pDVsCKA1XAloCKA1bAlcCKA1aAhMNKA0TDRINKA0nDSYNKA0SDScNKg0rDSwNLA0tDS4NLA0rDS0NLg0vDTANLg0tDS8NMA0xDTINMA0vDTENMg0zDTQNMg0xDTMNNA01DTYNNA0zDTUNNg03DTgNNg01DTcNOA05DToNOA03DTkNOg07DTwNOg05DTsNPA09DT4NPA07DT0NPg0/DUANPg09DT8NQA1BDUINQA0/DUENQg1DDUQNQg1BDUMNRA1FDUYNRA1DDUUNRg1HDUgNRg1FDUcNSA1JDUoNSA1HDUkNSg1LDUwNSg1JDUsNTA1NDU4NTA1LDU0NTg1PDVANTg1NDU8NUA1RDVINUA1PDVENUg1TDVQNUg1RDVMNKg1VDVYNKg0sDVUNVQ0uDVcNVQ0sDS4NVw0wDVgNVw0uDTANWA0yDVkNWA0wDTINWQ00DVoNWQ0yDTQNWg02DVsNWg00DTYNWw04DVwNWw02DTgNXA06DV0NXA04DToNXQ08DV4NXQ06DTwNXg0+DV8NXg08DT4NXw1ADWANXw0+DUANYA1CDWENYA1ADUINYQ1EDWINYQ1CDUQNYg1GDWMNYg1EDUYNYw1IDWQNYw1GDUgNZA1KDWUNZA1IDUoNZQ1MDWYNZQ1KDUwNZg1ODWcNZg1MDU4NZw1QDWgNZw1ODVANaA1SDWkNaA1QDVINaQ1SDVQNaw1sDW0NbQ1uDW8NbQ1sDW4Nbw1wDXENbw1uDXANcQ1yDXMNcQ1wDXINcw10DXUNcw1yDXQNdQ12DXcNdQ10DXYNdw14DXkNdw12DXgNeQ16DXsNeQ14DXoNew18DX0New16DXwNfQ1+DX8NfQ18DX4Nfw2ADYENfw1+DYANgQ2CDYMNgQ2ADYINgw2EDYUNgw2CDYQNhQ2GDYcNhQ2EDYYNhw2IDYkNhw2GDYgNiQ2KDYsNiQ2IDYoNiw2MDY0Niw2KDYwNjQ2ODY8NjQ2MDY4Njw2QDZENjw2ODZANkQ2SDVMNkQ2QDZINag0rDSoNag1rDSsNKw1tDS0NKw1rDW0NLQ1vDS8NLQ1tDW8NLw1xDTENLw1vDXENMQ1zDTMNMQ1xDXMNMw11DTUNMw1zDXUNNQ13DTcNNQ11DXcNNw15DTkNNw13DXkNOQ17DTsNOQ15DXsNOw19DT0NOw17DX0NPQ1/DT8NPQ19DX8NPw2BDUENPw1/DYENQQ2DDUMNQQ2BDYMNQw2FDUUNQw2DDYUNRQ2HDUcNRQ2FDYcNRw2JDUkNRw2HDYkNSQ2LDUsNSQ2JDYsNSw2NDU0NSw2LDY0NTQ2PDU8NTQ2NDY8NTw2RDVENTw2PDZENUQ2RDVMNkw2UDZUNlQ2WDZcNlQ2UDZYNlw2YDZkNlw2WDZgNmQ2aDZsNmQ2YDZoNmw2cDZ0Nmw2aDZwNnQ2eDZ8NnQ2cDZ4Nnw2gDaENnw2eDaANoQ2iDaMNoQ2gDaINow2kDaUNow2iDaQNpQ2mDacNpQ2kDaYNpw2oDakNpw2mDagNqQ2qDasNqQ2oDaoNqw2sDa0Nqw2qDawNrQ2uDa8NrQ2sDa4Nrw2wDbENrw2uDbANsQ2yDbMNsQ2wDbINsw20DbUNsw2yDbQNtQ22DbcNtQ20DbYNtw24DbkNtw22DbgNuQ26DbsNuQ24DboNuw28DZINuw26DbwNkw1rDWoNkw2VDWsNaw2XDWwNaw2VDZcNbA2ZDW4NbA2XDZkNbg2bDXANbg2ZDZsNcA2dDXINcA2bDZ0Ncg2fDXQNcg2dDZ8NdA2hDXYNdA2fDaENdg2jDXgNdg2hDaMNeA2lDXoNeA2jDaUNeg2nDXwNeg2lDacNfA2pDX4NfA2nDakNfg2rDYANfg2pDasNgA2tDYINgA2rDa0Ngg2vDYQNgg2tDa8NhA2xDYYNhA2vDbENhg2zDYgNhg2xDbMNiA21DYoNiA2zDbUNig23DYwNig21DbcNjA25DY4NjA23DbkNjg27DZANjg25DbsNkA27DZINvQ2+Db8Nvw3ADcENvw2+DcANwQ3CDcMNwQ3ADcINww3EDcUNww3CDcQNxQ3GDccNxQ3EDcYNxw3IDckNxw3GDcgNyQ3KDcsNyQ3IDcoNyw3MDc0Nyw3KDcwNzQ3ODc8NzQ3MDc4Nzw3QDdENzw3ODdAN0Q3SDdMN0Q3QDdIN0w3UDdUN0w3SDdQN1Q3WDdcN1Q3UDdYN1w3YDdkN1w3WDdgN2Q3aDdsN2Q3YDdoN2w3cDd0N2w3aDdwN3Q3eDd8N3Q3cDd4N3w3gDeEN3w3eDeAN4Q3iDeMN4Q3gDeIN4w3kDeUN4w3iDeQN5Q3mDbwN5Q3kDeYNvQ2UDZMNvQ2/DZQNlA3BDZYNlA2/DcENlg3DDZgNlg3BDcMNmA3FDZoNmA3DDcUNmg3HDZwNmg3FDccNnA3JDZ4NnA3HDckNng3LDaANng3JDcsNoA3NDaINoA3LDc0Nog3PDaQNog3NDc8NpA3RDaYNpA3PDdENpg3TDagNpg3RDdMNqA3VDaoNqA3TDdUNqg3XDawNqg3VDdcNrA3ZDa4NrA3XDdkNrg3bDbANrg3ZDdsNsA3dDbINsA3bDd0Nsg3fDbQNsg3dDd8NtA3hDbYNtA3fDeENtg3jDbgNtg3hDeMNuA3lDboNuA3jDeUNug3lDbwN5w3oDekN6Q3qDesN6Q3oDeoN6w3sDe0N6w3qDewN7Q3uDe8N7Q3sDe4N7w3wDfEN7w3uDfAN8Q3yDfMN8Q3wDfIN8w30DfUN8w3yDfQN9Q32DfcN9Q30DfYN9w34DfkN9w32DfgN+Q36DfsN+Q34DfoN+w38Df0N+w36DfwN/Q3+Df8N/Q38Df4N/w0ADgEO/w3+DQAOAQ4CDgMOAQ4ADgIOAw4EDgUOAw4CDgQOBQ4GDgcOBQ4EDgYOBw4IDgkOBw4GDggOCQ4KDgsOCQ4IDgoOCw4MDg0OCw4KDgwODQ4ODg8ODQ4MDg4ODw4QDuYNDw4ODhAO5w2+Db0N5w3pDb4Nvg3rDcANvg3pDesNwA3tDcINwA3rDe0Nwg3vDcQNwg3tDe8NxA3xDcYNxA3vDfENxg3zDcgNxg3xDfMNyA31DcoNyA3zDfUNyg33DcwNyg31DfcNzA35Dc4NzA33DfkNzg37DdANzg35DfsN0A39DdIN0A37Df0N0g3/DdQN0g39Df8N1A0BDtYN1A3/DQEO1g0DDtgN1g0BDgMO2A0FDtoN2A0DDgUO2g0HDtwN2g0FDgcO3A0JDt4N3A0HDgkO3g0LDuAN3g0JDgsO4A0NDuIN4A0LDg0O4g0PDuQN4g0NDg8O5A0PDuYNEQ4SDhMOEw4SDhQOFA4VDhYOFg4XDhgOFg4VDhcOGA4ZDhoOGA4XDhkOGg4bDhwOGg4ZDhsOHA4dDh4OHA4bDh0OHg4fDiAOHg4dDh8OIA4hDiIOIA4fDiEOIg4jDiQOIg4hDiMOJA4lDiYOJA4jDiUOJg4nDigOJg4lDicOKA4pDioOKA4nDikOKg4rDiwOKg4pDisOLA4tDi4OLA4rDi0OLg4vDjAOLg4tDi8OMA4xDjIOMA4vDjEOMg4zDjQOMg4xDjMONA41DjYONA4zDjUONg43DjgONg41DjcOOA45DhAOOA43DjkOEQ7oDecNEQ4TDugN6A0UDuoN6A0TDhQO6g0WDuwN6g0UDhYO7A0YDu4N7A0WDhgO7g0aDvAN7g0YDhoO8A0cDvIN8A0aDhwO8g0eDvQN8g0cDh4O9A0gDvYN9A0eDiAO9g0iDvgN9g0gDiIO+A0kDvoN+A0iDiQO+g0mDvwN+g0kDiYO/A0oDv4N/A0mDigO/g0qDgAO/g0oDioOAA4sDgIOAA4qDiwOAg4uDgQOAg4sDi4OBA4wDgYOBA4uDjAOBg4yDggOBg4wDjIOCA40DgoOCA4yDjQOCg42DgwOCg40DjYODA44Dg4ODA42DjgODg44DhAOOg47DjwOPA49Dj4OPA47Dj0OPg4/DkAOPg49Dj8OQA5BDkIOQA4/DkEOQg5DDkQOQg5BDkMORA5FDkYORA5DDkUORg5HDkgORg5FDkcOSA5JDkoOSA5HDkkOSg5LDkwOSg5JDksOTA5NDk4OTA5LDk0OTg5PDlAOTg5NDk8OUA5RDlIOUA5PDlEOUg5TDlQOUg5RDlMOVA5VDlYOVA5TDlUOVg5XDlgOVg5VDlcOWA5ZDloOWA5XDlkOWg5bDlwOWg5ZDlsOXA5dDl4OXA5bDl0OXg5fDmAOXg5dDl8OYA5hDmIOYA5fDmEOYg5jDjkOYg5hDmMOOg4SDhEOOg48DhIOEg4+DhQOEg48Dj4OFA5ADhUOFA4+DkAOFQ5CDhcOFQ5ADkIOFw5EDhkOFw5CDkQOGQ5GDhsOGQ5EDkYOGw5IDh0OGw5GDkgOHQ5KDh8OHQ5IDkoOHw5MDiEOHw5KDkwOIQ5ODiMOIQ5MDk4OIw5QDiUOIw5ODlAOJQ5SDicOJQ5QDlIOJw5UDikOJw5SDlQOKQ5WDisOKQ5UDlYOKw5YDi0OKw5WDlgOLQ5aDi8OLQ5YDloOLw5cDjEOLw5aDlwOMQ5eDjMOMQ5cDl4OMw5gDjUOMw5eDmAONQ5iDjcONQ5gDmIONw5iDjkOZA5lDmYOZg5nDmgOZg5lDmcOaA5pDmoOaA5nDmkOag5rDmwOag5pDmsObA5tDm4ObA5rDm0Obg5vDnAObg5tDm8OcA5xDnIOcA5vDnEOcg5zDnQOcg5xDnMOdA51DnYOdA5zDnUOdg53DngOdg51DncOeA55DnoOeA53DnkOeg57DnwOeg55DnsOfA59Dn4OfA57Dn0Ofg5/DoAOfg59Dn8OgA6BDoIOgA5/DoEOgg6DDoQOgg6BDoMOhA6FDoYOhA6DDoUOhg6HDogOhg6FDocOiA6JDooOiA6HDokOig6LDowOig6JDosOjA6NDmMOjA6LDo0OZA47DjoOZA5mDjsOOw5oDj0OOw5mDmgOPQ5qDj8OPQ5oDmoOPw5sDkEOPw5qDmwOQQ5uDkMOQQ5sDm4OQw5wDkUOQw5uDnAORQ5yDkcORQ5wDnIORw50DkkORw5yDnQOSQ52DksOSQ50DnYOSw54Dk0OSw52DngOTQ56Dk8OTQ54DnoOTw58DlEOTw56DnwOUQ5+DlMOUQ58Dn4OUw6ADlUOUw5+DoAOVQ6CDlcOVQ6ADoIOVw6EDlkOVw6CDoQOWQ6GDlsOWQ6EDoYOWw6IDl0OWw6GDogOXQ6KDl8OXQ6IDooOXw6MDmEOXw6KDowOYQ6MDmMOjw6QDpEOkQ6SDpMOkQ6QDpIOkw6UDpUOkw6SDpQOlQ6WDpcOlQ6UDpYOlw6YDpkOlw6WDpgOmQ6aDpsOmQ6YDpoOmw6cDp0Omw6aDpwOnQ6eDp8OnQ6cDp4Onw6gDqEOnw6eDqAOoQ6iDqMOoQ6gDqIOow6kDqUOow6iDqQOpQ6mDqcOpQ6kDqYOpw6oDqkOpw6mDqgOqQ6qDqsOqQ6oDqoOqw6sDq0Oqw6qDqwOrQ6uDq8OrQ6sDq4Orw6wDrEOrw6uDrAOsQ6yDrMOsQ6wDrIOsw60DrUOsw6yDrQOtQ62Do0OtQ60DrYOjg5lDmQOjg6PDmUOZQ6RDmcOZQ6PDpEOZw6TDmkOZw6RDpMOaQ6VDmsOaQ6TDpUOaw6XDm0Oaw6VDpcObQ6ZDm8ObQ6XDpkObw6bDnEObw6ZDpsOcQ6dDnMOcQ6bDp0Ocw6fDnUOcw6dDp8OdQ6hDncOdQ6fDqEOdw6jDnkOdw6hDqMOeQ6lDnsOeQ6jDqUOew6nDn0Oew6lDqcOfQ6pDn8OfQ6nDqkOfw6rDoEOfw6pDqsOgQ6tDoMOgQ6rDq0Ogw6vDoUOgw6tDq8OhQ6xDocOhQ6vDrEOhw6zDokOhw6xDrMOiQ61DosOiQ6zDrUOiw61Do0Otw64DrkOuQ66DrsOuQ64DroOuw68Dr0Ouw66DrwOvQ6+Dr8OvQ68Dr4Ovw7ADsEOvw6+DsAOwQ7CDsMOwQ7ADsIOww7EDsUOww7CDsQOxQ7GDscOxQ7EDsYOxw7IDskOxw7GDsgOyQ7KDssOyQ7IDsoOyw7MDs0Oyw7KDswOzQ7ODs8OzQ7MDs4Ozw7QDtEOzw7ODtAO0Q7SDtMO0Q7QDtIO0w7UDtUO0w7SDtQO1Q7WDtcO1Q7UDtYO1w7YDtkO1w7WDtgO2Q7aDtsO2Q7YDtoO2w7cDt0O2w7aDtwO3Q7eDt8O3Q7cDt4O3w7gDrYO3w7eDuAOtw6PDo4Otw65Do8Ojw67DpAOjw65DrsOkA69DpIOkA67Dr0Okg6/DpQOkg69Dr8OlA7BDpYOlA6/DsEOlg7DDpgOlg7BDsMOmA7FDpoOmA7DDsUOmg7HDpwOmg7FDscOnA7JDp4OnA7HDskOng7LDqAOng7JDssOoA7NDqIOoA7LDs0Oog7PDqQOog7NDs8OpA7RDqYOpA7PDtEOpg7TDqgOpg7RDtMOqA7VDqoOqA7TDtUOqg7XDqwOqg7VDtcOrA7ZDq4OrA7XDtkOrg7bDrAOrg7ZDtsOsA7dDrIOsA7bDt0Osg7fDrQOsg7dDt8OtA7fDrYO4Q7iDuMO4w7kDuUO4w7iDuQO5Q7mDucO5Q7kDuYO5w7oDukO5w7mDugO6Q7qDusO6Q7oDuoO6w7sDu0O6w7qDuwO7Q7uDu8O7Q7sDu4O7w7wDvEO7w7uDvAO8Q7yDvMO8Q7wDvIO8w70DvUO8w7yDvQO9Q72DvcO9Q70DvYO9w74DvkO9w72DvgO+Q76DvsO+Q74DvoO+w78Dv0O+w76DvwO/Q7+Dv8O/Q78Dv4O/w4ADwEP/w7+DgAPAQ8CDwMPAQ8ADwIPAw8EDwUPAw8CDwQPBQ8GDwcPBQ8EDwYPBw8IDwkPBw8GDwgPCQ9dAuAOCQ8ID10C4Q64DrcO4Q7jDrgOuA7lDroOuA7jDuUOug7nDrwOug7lDucOvA7pDr4OvA7nDukOvg7rDsAOvg7pDusOwA7tDsIOwA7rDu0Owg7vDsQOwg7tDu8OxA7xDsYOxA7vDvEOxg7zDsgOxg7xDvMOyA71DsoOyA7zDvUOyg73DswOyg71DvcOzA75Ds4OzA73DvkOzg77DtAOzg75DvsO0A79DtIO0A77Dv0O0g7/DtQO0g79Dv8O1A4BD9YO1A7/DgEP1g4DD9gO1g4BDwMP2A4FD9oO2A4DDwUP2g4HD9wO2g4FDwcP3A4JD94O3A4HDwkP3g4JD+AOCwLiDuEOCwJwAuIO4g5xAuQO4g5wAnEC5A5yAuYO5A5xAnIC5g5zAugO5g5yAnMC6A50AuoO6A5zAnQC6g51AuwO6g50AnUC7A52Au4O7A51AnYC7g53AvAO7g52AncC8A54AvIO8A53AngC8g55AvQO8g54AnkC9A56AvYO9A55AnoC9g57AvgO9g56AnsC+A58AvoO+A57AnwC+g59AvwO+g58An0C/A5+Av4O/A59An4C/g5/AgAP/g5+An8CAA+AAgIPAA9/AoACAg+BAgQPAg+AAoECBA+CAgYPBA+BAoICBg+DAggPBg+CAoMCCA+DAl0CCg8XDRYNCg8WDQsPDA8ZDRcNDA8XDQoPDQ8bDRkNDQ8ZDQwPDg8cDRsNDg8bDQ0PDw8eDRwNDw8cDQ4PEA8hDR4NEA8jDSENEA8eDQ8PEQ8jDRAPEg8lDSMNEg8jDREPEw8mDSUNEw8pDSYNEw8lDRIPFA8pDRMPXAJbAikNXAIpDRQPFQ8KDwsPFQ8LDxYPFw8MDwoPFw8KDxUPGA8NDwwPGA8MDxcPGQ8ODw0PGQ8NDxgPGg8PDw4PGg8ODxkPGw8QDw8PGw8PDxoPHA8RDxAPHA8QDxsPHQ8SDxEPHQ8RDxwPHg8SDx0PHg8TDxIPHw8UDxMPHw9cAhQPHw8TDx4PHw+GAlwCIA8WDyEPIA8VDxYPIg8XDxUPIg8VDyAPIw8YDxcPIw8XDyIPJA8ZDxgPJA8YDyMPJQ8aDxkPJQ8ZDyQPJg8bDxoPJg8aDyUPJw8cDxsPJw8bDyYPKA8cDycPKA8dDxwPKQ8eDx0PKQ8dDygPKg+FAoYCKg8eDykPKg+GAh8PKg8fDx4PKw8hDywPKw8sDy0PKw8gDyEPLg8gDysPLg8iDyAPLw8iDy4PLw8jDyIPMA8jDy8PMA8kDyMPMQ8lDyQPMQ8kDzAPMg8mDyUPMg8lDzEPMw8nDyYPMw8mDzIPNA8oDycPNA8nDzMPNQ8pDygPNQ8oDzQPNg8pDzUPNg+IAoUCNg8qDykPNg+FAioPNw8rDy0POA8uDysPOA8rDzcPOQ8vDy4POQ8uDzgPOg8wDy8POg8vDzkPOw8wDzoPOw8xDzAPPA8yDzEPPA8xDzsPPQ8yDzwPPQ8zDzIPPg80DzMPPg8zDz0PPw81DzQPPw80Dz4PQA+MAogCQA+IAjYPQA82DzUPQA81Dz8PQQ8tD0IPQQ83Dy0PQw83D0EPQw84DzcPRA85DzgPRA84D0MPRQ85D0QPRQ86DzkPRg86D0UPRg87DzoPRw87D0YPRw88DzsPSA88D0cPSA89DzwPSQ89D0gPSQ8+Dz0PSg8/Dz4PSg8+D0kPSw9ADz8PSw8/D0oPSw+LAowCSw+MAkAPTA9CD00PTA9BD0IPTg9DD0EPTg9BD0wPTw9DD04PTw9ED0MPUA9GD0UPUA9ED08PUA9FD0QPUQ9GD1APUg9HD0YPUg9GD1EPUw9HD1IPUw9ID0cPVA9ID1MPVA9JD0gPVQ9KD0kPVQ9JD1QPVg+LAksPVg+NAosCVg9KD1UPVg9LD0oPVw9ND1gPVw9MD00PWQ9MD1cPWQ9OD0wPWg9PD04PWg9OD1kPWw9QD08PWw9PD1oPXA9RD1APXA9QD1sPXQ9RD1wPXQ9SD1EPXg9TD1IPXg9SD10PXw9UD1MPXw9TD14PYA9VD1QPYA9UD18PYQ+NAlYPYQ+JAo0CYQ9WD1UPYQ9VD2APYg9YD2MPYg9XD1gPZA9ZD1cPZA9XD2IPZQ9ZD2QPZQ9aD1kPZg9bD1oPZg9aD2UPZw9bD2YPZw9cD1sPaA9cD2cPaA9dD1wPaQ9dD2gPaQ9eD10Pag9eD2kPag9fD14Paw9fD2oPaw9gD18PbA9gD2sPbA+KAokCbA+HAooCbA+JAmEPbA9hD2APbQ9jD24PbQ9iD2MPbw9iD20Pbw9lD2QPbw9kD2IPcA9lD28PcQ9nD2YPcQ9mD2UPcQ9lD3APcg9nD3EPcw9oD2cPcw9pD2gPcw9nD3IPdA9pD3MPdQ9qD2kPdQ9rD2oPdQ9pD3QPdg9sD2sPdg9rD3UPdw+HAmwPdw9sD3YPeA9uD3kPeA95D1QNeA9UDVMNeA9tD24PeA9TDZINeA9vD20Peg9vD3gPeg94D5INeg+SDbwNew9wD28Pew96D7wNew9vD3oPew+8DeYNfA9xD3APfA9wD3sPfA97D+YNfQ98D+YNfQ/mDRAOfQ8QDjkOfQ9yD3EPfQ9xD3wPfg9zD3IPfg99DzkOfg9yD30Pfw85DmMOfw90D3MPfw9+DzkOfw9zD34PgA9jDo0OgA+NDrYOgA91D3QPgA90D38PgA92D3UPgA9/D2MOgQ+AD7YOgQ92D4APgg+HAncPgg+2DuAOgg/gDl0Cgg+EAocCgg9dAoQCgg93D3YPgg+BD7YOgg92D4EPgw+ED4UPgw+GD4QPhw+FD4gPhw+DD4UPiQ+ID4oPiQ+HD4gPiw+KD4wPiw+JD4oPjQ+MD44PjQ+LD4wPjw+OD5APjw+ND44PkQ+QD5IPkQ+PD5APkw+SD5QPkw+RD5IPlQ+UD5YPlQ+TD5QPlw+WD5gPlw+YD34Blw9+AcYBlw+VD5YPmQ+aD4YPmQ+GD4MPmw+ZD4MPmw+DD4cPnA+bD4cPnA+HD4kPnQ+cD4kPnQ+JD4sPng+dD4sPng+LD40Pnw+ND48Pnw+eD40PoA+PD5EPoA+fD48PoQ+gD5EPoQ+RD5MPog+hD5MPog+TD5UPow+VD5cPow+XD8YBow/GAccBow+iD5UPpA+lD5oPpA+aD5kPpg+ZD5sPpg+kD5kPpw+mD5sPpw+bD5wPqA+cD50PqA+nD5wPqQ+oD50PqQ+dD54Pqg+eD58Pqg+pD54Pqw+qD58Pqw+fD6APrA+rD6APrA+gD6EPrQ+sD6EPrQ+hD6IPrg+iD6MPrg+tD6IPrg+jD8cBrg/HAcgBrw+wD6UPrw+lD6QPsQ+kD6YPsQ+vD6QPsg+mD6cPsg+xD6YPsw+yD6cPsw+nD6gPtA+oD6kPtA+zD6gPtQ+pD6oPtQ+0D6kPtg+1D6oPtg+qD6sPtw+rD6wPtw+2D6sPuA+3D6wPuA+sD60PuQ+4D60PuQ+uD8gBuQ/IAckBuQ+tD64Pug+7D7APug+wD68PvA+vD7EPvA+6D68PvQ+xD7IPvQ+8D7EPvg+9D7IPvg+yD7MPvw++D7MPvw+zD7QPwA+/D7QPwA+0D7UPwQ+1D7YPwQ/AD7UPwg/BD7YPwg+2D7cPww+3D7gPww/CD7cPxA+4D7kPxA+5D8kBxA/DD7gPxA/JAcoBxQ+7D7oPxQ/GD7sPxw+6D7wPxw/FD7oPyA+8D70PyA/HD7wPyQ+9D74PyQ/ID70Pyg++D78Pyg/JD74Pyw+/D8APyw/KD78PzA/AD8EPzA/LD8APzQ/BD8IPzQ/MD8EPzQ/CD8MPzg/ND8MPzw/DD8QPzw/ED8oBzw/KAcsBzw/OD8MP0A/RD8YP0A/GD8UP0g/FD8cP0g/QD8UP0w/HD8gP0w/SD8cP1A/ID8kP1A/TD8gP1Q/JD8oP1Q/UD8kP1g/VD8oP1g/KD8sP1w/LD8wP1w/WD8sP2A/MD80P2A/XD8wP2Q/YD80P2Q/ND84P2g/ZD84P2g/LAXYB2g92AXUB2g/PD8sB2g/OD88P2w/cD9EP2w/RD9AP3Q/bD9AP3Q/QD9IP3g/dD9IP3g/SD9MP3w/eD9MP3w/TD9QP4A/fD9QP4A/UD9UP4Q/gD9UP4Q/VD9YP4g/WD9cP4g/hD9YP4w/XD9gP4w/iD9cP5A/jD9gP5A/YD9kP5Q/aD3UB5Q/ZD9oP5Q/kD9kP5g/nD9wP5g/cD9sP6A/bD90P6A/mD9sP6Q/dD94P6Q/oD90P6Q/eD98P6g/pD98P6w/qD98P6w/fD+AP7A/gD+EP7A/rD+AP7Q/hD+IP7Q/sD+EP7g/iD+MP7g/tD+IP7g/jD+QP7w/uD+QP8A/lD3UB8A/kD+UP8A/vD+QP8A91AXQB8A90AW8B8Q/yD+cP8Q/mD+gP8Q/nD+YP8w/xD+gP9A/oD+kP9A/zD+gP9Q/pD+oP9Q/0D+kP9g/qD+sP9g/1D+oP9w/rD+wP9w/2D+sP+A/sD+0P+A/3D+wP+Q/tD+4P+Q/4D+0P+g/uD+8P+g/vD/AP+g/5D+4P+w/wD28B+w/6D/AP/A/9D/IP/A/yD/EP/g/8D/EP/g/xD/MP/w/+D/MP/w/zD/QP/w/0D/UPABD/D/UPARAAEPUPARD1D/YPAhD2D/cPAhABEPYPAhD3D/gPAxACEPgPBBADEPgPBBD4D/kPBRAEEPkPBRD5D/oPBhD6D/sPBhAFEPoPBhBvAW4BBhD7D28BBxAIEP0PBxD9D/wPCRD8D/4PCRAHEPwPChD+D/8PChAJEP4PCxD/DwAQCxAKEP8PDBAAEAEQDBALEAAQDRABEAIQDRAMEAEQDhANEAIQDhACEAMQDxAOEAMQDxADEAQQEBAPEAQQEBAEEAUQERAGEG4BERAQEAUQERBuAXABERAFEAYQEhATEAgQEhAIEAcQFBAHEAkQFBASEAcQFRAJEAoQFRAUEAkQFhAKEAsQFhAVEAoQFxALEAwQFxAWEAsQGBANEA4QGBAMEA0QGBAXEAwQGRAYEA4QGhAOEA8QGhAZEA4QGxAPEBAQGxAaEA8QHBAQEBEQHBAbEBAQHBAREHABHBBwAXEBHBBxAWQBHRAeEBMQHRATEBIQHxASEBQQHxAdEBIQIBAUEBUQIBAfEBQQIRAVEBYQIRAgEBUQIhAWEBcQIhAhEBYQIxAXEBgQIxAiEBcQJBAjEBgQJBAYEBkQJRAkEBkQJRAZEBoQJhAlEBoQJhAaEBsQJxAmEBsQJxAbEBwQJxAcEGQBKBApEB4QKBAeEB0QKhAoEB0QKhAdEB8QKhAfECAQKxAqECAQLBAgECEQLBArECAQLRAsECEQLRAhECIQLhAiECMQLhAtECIQLxAjECQQLxAuECMQMBAkECUQMBAvECQQMRAlECYQMRAwECUQMhAnEGQBMhAxECYQMhBkAWMBMhAmECcQMxA0ECkQMxApECgQNRAoECoQNRAzECgQNhAqECsQNhA1ECoQNxA2ECsQNxArECwQOBA3ECwQOBAsEC0QORA4EC0QORAtEC4QORAuEC8QOhA5EC8QOxAvEDAQOxA6EC8QPBAwEDEQPBA7EDAQPRAxEDIQPRAyEGMBPRA8EDEQPRBjAV8BPRBfAV4BPhA0EDMQPhA/EDQQQBA+EDMQQBAzEDUQQRA1EDYQQRBAEDUQQhA2EDcQQhBBEDYQQxA3EDgQQxBCEDcQRBA4EDkQRBBDEDgQRRBEEDkQRRA5EDoQRhA6EDsQRhBFEDoQRxA7EDwQRxBGEDsQSBBHEDwQSBA8ED0QSBA9EF4BSBBeAWABSRBKED8QSRA/ED4QSxBJED4QSxA+EEAQTBBLEEAQTBBAEEEQTRBMEEEQTRBBEEIQThBNEEIQThBCEEMQTxBOEEMQTxBDEEQQUBBPEEQQUBBEEEUQURBFEEYQURBQEEUQUhBGEEcQUhBREEYQUxBHEEgQUxBIEGABUxBSEEcQUxBgAWEBVBBVEEoQVBBKEEkQVhBJEEsQVhBUEEkQVhBLEEwQVxBWEEwQWBBXEEwQWBBMEE0QWRBOEE8QWRBNEE4QWRBYEE0QWhBZEE8QWxBPEFAQWxBaEE8QXBBQEFEQXBBbEFAQXRBREFIQXRBcEFEQXhBSEFMQXhBTEGEBXhBdEFIQXxBgEFUQXxBVEFQQYRBUEFYQYRBfEFQQYhBWEFcQYhBhEFYQYxBXEFgQYxBiEFcQZBBYEFkQZBBjEFgQZRBZEFoQZRBkEFkQZhBaEFsQZhBlEFoQZxBbEFwQZxBmEFsQaBBcEF0QaBBnEFwQaRBeEGEBaRBdEF4QaRBhAWIBaRBoEF0QahBgEF8QahBrEGAQbBBfEGEQbBBqEF8QbRBsEGEQbRBhEGIQbhBiEGMQbhBjEGQQbhBtEGIQbxBuEGQQcBBkEGUQcBBvEGQQcRBwEGUQcRBlEGYQcRBmEGcQchBxEGcQcxByEGcQcxBnEGgQdBBzEGgQdBBiAVkBdBBZAVcBdBBpEGIBdBBoEGkQdRBrEGoQdRB2EGsQdxB1EGoQdxBqEGwQeBB3EGwQeBBsEG0QeRBtEG4QeRBuEG8QeRB4EG0QehB5EG8QexBvEHAQexB6EG8QfBBwEHEQfBBxEHIQfBB7EHAQfRB8EHIQfhByEHMQfhBzEHQQfhB9EHIQfxB0EFcBfxB+EHQQfxBXAVUBgBB2EHUQgBCBEHYQghB3EHgQghCAEHUQghB1EHcQgxCCEHgQhBB4EHkQhBCDEHgQhRCEEHkQhRB5EHoQhhB6EHsQhhCFEHoQhxB7EHwQhxCGEHsQhxB8EH0QiBCHEH0QiRB9EH4QiRCIEH0QihB+EH8QihB/EFUBihCJEH4QixCBEIAQixCMEIEQixCAEIIQjRCLEIIQjhCNEIIQjhCCEIMQjxCEEIUQjxCDEIQQjxCOEIMQkBCFEIYQkBCPEIUQkRCQEIYQkhCREIYQkhCHEIgQkhCGEIcQkxCSEIgQlBCIEIkQlBCTEIgQlBCJEIoQlRCUEIoQlRCKEFUBlRBVAVMBlRBTAVABlhCLEI0QlhCXEIwQlhCMEIsQmBCWEI0QmRCYEI0QmRCNEI4QmRCOEI8QmhCPEJAQmhCZEI8QmxCaEJAQnBCQEJEQnBCbEJAQnRCSEJMQnRCcEJEQnRCREJIQnhCdEJMQnxCTEJQQnxCUEJUQnxCeEJMQoBCfEJUQoBCVEFABoRCXEJYQoRCiEJcQoxCWEJgQoxChEJYQpBCYEJkQpBCjEJgQpRCZEJoQpRCkEJkQphCaEJsQphClEJoQpxCbEJwQpxCmEJsQqBCcEJ0QqBCnEJwQqRCdEJ4QqRCoEJ0QqhCeEJ8QqhCpEJ4QqxCfEKAQqxCgEFABqxCqEJ8QqxBQAVEBrBChEKMQrBCtEKIQrBCiEKEQrhCsEKMQrxCuEKMQrxCjEKQQsBClEKYQsBCkEKUQsBCvEKQQsRCwEKYQshCmEKcQshCxEKYQsxCnEKgQsxCoEKkQsxCyEKcQtBCzEKkQtRCpEKoQtRCqEKsQtRC0EKkQthCrEFEBthBRAVIBthBSAVQBthC1EKsQtxC4EK0QtxC5ELgQtxCtEKwQuhC3EKwQuhCuEK8QuhCsEK4QuxC6EK8QvBC7EK8QvBCvELAQvBCwELEQvRC8ELEQvhC9ELEQvhCxELIQvhCyELMQvxC+ELMQvxCzELQQwBC/ELQQwRC1ELYQwRC0ELUQwRDAELQQwhDBELYQwhC2EFQBwxDEELkQwxC5ELcQxRC3ELoQxRC6ELsQxRDDELcQxhDFELsQxxC7ELwQxxDGELsQyBC8EL0QyBDHELwQyRC9EL4QyRDIEL0QyhDJEL4QyhC+EL8QyxDKEL8QyxC/EMAQzBDAEMEQzBDLEMAQzRDBEMIQzRDCEFQBzRDMEMEQzRBUAVYBzhDEEMMQzhDPEMQQ0BDDEMUQ0BDFEMYQ0BDOEMMQ0RDQEMYQ0hDGEMcQ0hDHEMgQ0hDREMYQ0xDIEMkQ0xDSEMgQ1BDTEMkQ1RDJEMoQ1RDKEMsQ1RDUEMkQ1hDVEMsQ1hDLEMwQ1xDWEMwQ2BDXEMwQ2BDMEM0Q2BDNEFYB2BBWAVgB2RDPEM4Q2hDOENAQ2hDZEM4Q2xDQENEQ2xDaENAQ3BDRENIQ3BDSENMQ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chFwEToDchFxEXARdBF1EXMRdBFzEXIRdBFyEToDdhFXEXURdhEXA1cRdhF1EXQRdhF0EToDdxEXA3YRdxF2EToDeBEXA3cReBF3EToDeREXA3gReRF4EToDehEXA3kRehF5EToDexEXA3oRexF6EToDfBEXA3sRfBF7EToDfBE6AxcDfRF+EX8RfxGAEYERfxF+EYARgRGCEYMRgRGAEYIRgxGEEYURgxGCEYQRhRGGEYcRhRGEEYYRhxGIEYkRhxGGEYgRiRGKEYsRiRGIEYoRixGMEY0RixGKEYwRjRGOEY8RjRGMEY4RjxGQEZERjxGOEZARkRGSEZMRkRGQEZIRkxGUEZURkxGSEZQRlRGWEZcRlRGUEZYRlxGYEZkRlxGWEZgRmRGaEZsRmRGYEZoRmxGcEZ0RmxGaEZwRnRGeEZ8RnRGcEZ4RnxGgEaERnxGeEaARoRGiEaMRoRGgEaIRoxGkEaURoxGiEaQRpRGmEacRpRGkEaYRfRGoEX4RfRGpEagRfhGqEYARfhGoEaoRgBGrEYIRgBGqEasRghGsEYQRghGrEawRhBGtEYYRhBGsEa0RhhGuEYgRhhGtEa4RiBGvEYoRiBGuEa8RihGwEYwRihGvEbARjBGxEY4RjBGwEbERjhGyEZARjhGxEbIRkBGzEZIRkBGyEbMRkhG0EZQRkhGzEbQRlBG1EZYRlBG0EbURlhG2EZgRlhG1EbYRmBG3EZoRmBG2EbcRmhG4EZwRmhG3EbgRnBG5EZ4RnBG4EbkRnhG6EaARnhG5EboRoBG7EaIRoBG6EbsRohG8EaQRohG7EbwRpBG8EaYRvhG/EcARwBHBEcIRwBG/EcERwhHDEcQRwhHBEcMRxBHFEcYRxBHDEcURxhHHEcgRxhHFEccRyBHJEcoRyBHHEckRyhHLEcwRyhHJEcsRzBHNEc4RzBHLEc0RzhHPEdARzhHNEc8R0BHREdIR0BHPEdER0hHTEdQR0hHREdMR1BHVEdYR1BHTEdUR1hHXEdgR1hHVEdcR2BHZEdoR2BHXEdkR2hHbEdwR2hHZEdsR3BHdEd4R3BHbEd0R3hHfEeAR3hHdEd8R4BHhEeIR4BHfEeER4hHjEeQR4hHhEeMR5BGnEeUR5BHjEacRvRF/Eb4RvRF9EX8RvhGBEb8RvhF/EYERvxGDEcERvxGBEYMRwRGFEcMRwRGDEYURwxGHEcURwxGFEYcRxRGJEccRxRGHEYkRxxGLEckRxxGJEYsRyRGNEcsRyRGLEY0RyxGPEc0RyxGNEY8RzRGREc8RzRGPEZERzxGTEdERzxGREZMR0RGVEdMR0RGTEZUR0xGXEdUR0xGVEZcR1RGZEdcR1RGXEZkR1xGbEdkR1xGZEZsR2RGdEdsR2RGbEZ0R2xGfEd0R2xGdEZ8R3RGhEd8R3RGfEaER3xGjEeER3xGhEaMR4RGlEeMR4RGjEaUR4xGlEacR5hHnEegR6BHpEeoR6BHnEekR6hHrEewR6hHpEesR7BHtEe4R7BHrEe0R7hHvEfAR7hHtEe8R8BHxEfIR8BHvEfER8hHzEfQR8hHxEfMR9BH1EfYR9BHzEfUR9hH3EfgR9hH1EfcR+BH5EfoR+BH3EfkR+hH7EfwR+hH5EfsR/BH9Ef4R/BH7Ef0R/hH/EQAS/hH9Ef8RABIBEgISABL/EQESAhIDEgQSAhIBEgMSBBIFEgYSBBIDEgUSBhIHEggSBhIFEgcSCBIJEgoSCBIHEgkSChILEgwSChIJEgsSDBINEg4SDBILEg0SDhLlEQ8SDhINEuUR5hG+EecR5hG9Eb4R5xHAEekR5xG+EcAR6RHCEesR6RHAEcIR6xHEEe0R6xHCEcQR7RHGEe8R7RHEEcYR7xHIEfER7xHGEcgR8RHKEfMR8RHIEcoR8xHMEfUR8xHKEcwR9RHOEfcR9RHMEc4R9xHQEfkR9xHOEdAR+RHSEfsR+RHQEdIR+xHUEf0R+xHSEdQR/RHWEf8R/RHUEdYR/xHYEQES/xHWEdgRARLaEQMSARLYEdoRAxLcEQUSAxLaEdwRBRLeEQcSBRLcEd4RBxLgEQkSBxLeEeARCRLiEQsSCRLgEeIRCxLkEQ0SCxLiEeQRDRLkEeUREBIREhISEhITEhQSEhIREhMSFBIVEhYSFBITEhUSFhIXEhgSFhIVEhcSGBIZEhoSGBIXEhkSGhIbEhwSGhIZEhsSHBIdEh4SHBIbEh0SHhIfEiASHhIdEh8SIBIhEiISIBIfEiESIhIjEiQSIhIhEiMSJBIlEiYSJBIjEiUSJhInEigSJhIlEicSKBIpEioSKBInEikSKhIrEiwSKhIpEisSLBItEi4SLBIrEi0SLhIvEjASLhItEi8SMBIxEjISMBIvEjESMhIzEjQSMhIxEjMSNBI1EjYSNBIzEjUSNhI3EjgSNhI1EjcSOBIPEjkSOBI3Eg8SEBLoERESEBLmEegRERLqERMSERLoEeoRExLsERUSExLqEewRFRLuERcSFRLsEe4RFxLwERkSFxLuEfARGRLyERsSGRLwEfIRGxL0ER0SGxLyEfQRHRL2ER8SHRL0EfYRHxL4ESESHxL2EfgRIRL6ESMSIRL4EfoRIxL8ESUSIxL6EfwRJRL+EScSJRL8Ef4RJxIAEikSJxL+EQASKRICEisSKRIAEgISKxIEEi0SKxICEgQSLRIGEi8SLRIEEgYSLxIIEjESLxIGEggSMRIKEjMSMRIIEgoSMxIMEjUSMxIKEgwSNRIOEjcSNRIMEg4SNxIOEg8SOhI7EjwSPBI9Ej4SPBI7Ej0SPhI/EkASPhI9Ej8SQBJBEkISQBI/EkESQhJDEkQSQhJBEkMSRBJFEkYSRBJDEkUSRhJHEkgSRhJFEkcSSBJJEkoSSBJHEkkSShJLEkwSShJJEksSTBJNEk4STBJLEk0SThJPElASThJNEk8SUBJRElISUBJPElESUhJTElQSUhJRElMSVBJVElYSVBJTElUSVhJXElgSVhJVElcSWBJZEloSWBJXElkSWhJbElwSWhJZElsSXBJdEl4SXBJbEl0SXhJfEmASXhJdEl8SYBJhEmISYBJfEmESYhI5EmMSYhJhEjkSOhISEjsSOhIQEhISOxIUEj0SOxISEhQSPRIWEj8SPRIUEhYSPxIYEkESPxIWEhgSQRIaEkMSQRIYEhoSQxIcEkUSQxIaEhwSRRIeEkcSRRIcEh4SRxIgEkkSRxIeEiASSRIiEksSSRIgEiISSxIkEk0SSxIiEiQSTRImEk8STRIkEiYSTxIoElESTxImEigSURIqElMSURIoEioSUxIsElUSUxIqEiwSVRIuElcSVRIsEi4SVxIwElkSVxIuEjASWRIyElsSWRIwEjISWxI0El0SWxIyEjQSXRI2El8SXRI0EjYSXxI4EmESXxI2EjgSYRI4EjkSZBJlEmYSZhJlEmcSZxJoEmkSaRJqEmsSaRJoEmoSaxJsEm0SaxJqEmwSbRJuEm8SbRJsEm4SbxJwEnESbxJuEnAScRJyEnMScRJwEnIScxJ0EnUScxJyEnQSdRJ2EncSdRJ0EnYSdxJ4EnkSdxJ2EngSeRJ6EnsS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AxPbEt0SBRPfEgcTBRPdEt8SBxPfEuASChMLEwwTDBMNEw4TDBMLEw0TDhMPExATDhMNEw8TEBMRExITEBMPExETEhMTExQTEhMRExMTFBMVExYTFBMTExUTFhMXExgTFhMVExcTGBMZExoTGBMXExkTGhMbExwTGhMZExsTHBMdEx4THBMbEx0THhMfEyATHhMdEx8TIBMhEyITIBMfEyETIhMjEyQTIhMhEyMTJBMlEyYTJBMjEyUTJhMnEygTJhMlEycTKBMpEyoTKBMnEykTKhMrEywTKhMpEysTLBMtEy4TLBMrEy0TLhMvEzATLhMtEy8TMBMxEzITMBMvEzETMhMJEzMTMhMxEwkTChPiEgsTChPhEuISCxPkEg0TCxPiEuQSDRPmEg8TDRPkEuYSDxPoEhETDxPmEugSERPqEhMTERPoEuoSExPsEhUTExPqEuwSFRPuEhcTFRPsEu4SFxPwEhkTFxPuEvASGRPyEhsTGRPwEvISGxP0Eh0TGxPyEvQSHRP2Eh8THRP0EvYSHxP4EiETHxP2EvgSIRP6EiMTIRP4EvoSIxP8EiUTIxP6EvwSJRP+EicTJRP8Ev4SJxMAEykTJxP+EgATKRMCEysTKRMAEwITKxMEEy0TKxMCEwQTLRMGEy8TLRMEEwYTLxMIEzETLxMGEwgTMRMIEwkTNBM1EzYTNhM3EzgTNhM1EzcTOBM5EzoTOBM3EzkTOhM7EzwTOhM5EzsTPBM9Ez4TPBM7Ez0TPhM/E0ATPhM9Ez8TQBNBE0ITQBM/E0ETQhNDE0QTQhNBE0MTRBNFE0YTRBNDE0UTRhNHE0gTRhNFE0cTSBNJE0oTSBNHE0kTShNLE0wTShNJE0sTTBNNE04TTBNLE00TThNPE1ATThNNE08TUBNRE1ITUBNPE1ETUhNTE1QTUhNRE1MTVBNVE1YTVBNTE1UTVhNXE1gTVhNVE1cTWBNZE1oTWBNXE1kTWhNbE1wTWhNZE1sTXBMzE6UDXBNbEzMTNBMMEzUTNBMKEwwTNRMOEzcTNRMMEw4TNxMQEzkTNxMOExATORMSEzsTORMQExITOxMUEz0TOxMSExQTPRMWEz8TPRMUExYTPxMYE0ETPxMWExgTQRMaE0MTQRMYExoTQxMcE0UTQxMaExwTRRMeE0cTRRMcEx4TRxMgE0kTRxMeEyATSRMiE0sTSRMgEyITSxMkE00TSxMiEyQTTRMmE08TTRMkEyYTTxMoE1ETTxMmEygTURMqE1MTURMoEyoTUxMsE1UTUxMqEywTVRMuE1cTVRMsEy4TVxMwE1kTVxMuEzATWRMyE1sTWRMwEzITWxMyEzMTUwM2E7gDUwM0EzYTuAM4E7kDuAM2EzgTuQM6E7oDuQM4EzoTugM8E7sDugM6EzwTuwM+E7wDuwM8Ez4TvANAE70DvAM+E0ATvQNCE74DvQNAE0ITvgNEE78DvgNCE0QTvwNGE8ADvwNEE0YTwANIE8EDwANGE0gTwQNKE8IDwQNIE0oTwgNME8MDwgNKE0wTwwNOE8QDwwNME04TxANQE8UDxANOE1ATxQNSE8YDxQNQE1ITxgNUE8cDxgNSE1QTxwNWE8gDxwNUE1YTyANYE8kDyANWE1gTyQNaE8oDyQNYE1oTygNcE8sDygNaE1wTywNcE6UDJgHpA10TWQRdE14TWQQmAV0TWwReE18TWwRZBF4TXQRfE2ATXQRbBF8TXwRdBGATYQRgE2ETYQRhE2ITYQRfBGATYwRhBGITZQRiE2MTZQRjE2QTZQRjBGITZwRkE2UTZwRlBGQTaQRnBGUTawRlE1sRawRbEQ0DawRpBGUTtQJrBA0DZhNnE2gTZhNpE2cTahNoE2sTahNmE2gTbBNrE20TbBNqE2sTbhNtE28TbhNsE20TcBNvE3ETcBNuE28TchNxE3MTchNwE3ETdBNzE3UTdBNyE3MTdhN1E3cTdhN0E3UTeBN2E3cTeBN3E3kTehN5E3sTehN7E6QDehN4E3kTehOkA84DfBN9E2kTfBNpE2YTfhNmE2oTfhN8E2YTfxNqE2wTfxN+E2oTgBNsE24TgBN/E2wTgRNuE3ATgROAE24TghNwE3ITghOBE3ATgxNyE3QTgxOCE3IThBODE3QThBN0E3YThRN2E3gThROEE3YThhPOA80DhhOFE3gThhN6E84DhhN4E3oThxOIE30ThxOJE4gThxN9E3wTihOHE3wTihN8E34TixOKE34TixN+E38TjBOLE38TjBN/E4ATjROAE4ETjROME4ATjhOBE4ITjhONE4ETjxOCE4MTjxOOE4ITkBODE4QTkBOPE4MTkROEE4UTkROQE4QTkhORE4UTkhPNA9ADkhOFE4YTkhOGE80DkxOJE4cTlBOHE4oTlBOTE4cTlROKE4sTlROUE4oTlhOLE4wTlhOVE4sTlxOWE4wTlxOME40TmBONE44TmBOXE40TmROYE44TmROOE48TmhOPE5ATmhOZE48TmxOQE5ETmxOaE5ATnBPQA9QDnBOSE9ADnBORE5ITnBObE5ETnROeE4kTnROJE5MTnxOdE5MTnxOTE5QToBOUE5UToBOfE5QToROgE5UToROVE5YTohOhE5YTohOWE5cToxOiE5cToxOXE5gTpBOjE5gTpBOYE5kTpROkE5kTpROZE5oTphOaE5sTphOlE5oTpxObE5wTpxOmE5sTpxPUA9MDpxOcE9QDqBOpE54TqBOeE50TqhOdE58TqhOoE50TqxOqE58TqxOfE6ATrBOhE6ITrBOrE6ATrBOgE6ETrROsE6ITrhOiE6MTrhOtE6ITrxOuE6MTrxOjE6QTsBOvE6QTsBOkE6UTsROlE6YTsROwE6UTshOnE9MDshPTA9UDshOxE6YTshOmE6cTsxO0E6kTsxOpE6gTtROzE6gTtROoE6oTthOqE6sTthO1E6oTtxOrE6wTtxO2E6sTuBOsE60TuBO3E6wTuRO4E60TuROtE64TuhOuE68TuhO5E64TuxOvE7ATuxO6E68TvBOwE7ETvBO7E7ATvROyE9UDvRPVA9EDvROxE7ITvRO8E7ETvhO/E7QTvhO0E7MTwBOzE7UTwBO+E7MTwRPAE7UTwRO1E7YTwhO2E7cTwhPBE7YTwxPCE7cTwxO3E7gTxBPDE7gTxBO4E7kTxRPEE7kTxRO5E7oTxhPFE7oTxhO6E7sTxxPGE7sTxxO7E7wTyBPHE7wTyBPRA9IDyBPSA88DyBO9E9EDyBO8E70TyRPKE78TyRO/E74TyxPJE74TyxPAE8ETyxO+E8ATzBPLE8ETzRPCE8MTzRPBE8ITzRPME8ETzhPNE8MTzxPDE8QTzxPEE8UTzxPOE8MT0BPPE8UT0RPFE8YT0RPGE8cT0RPQE8UT0hPHE8gT0hPRE8cT0xPIE88D0xPSE8gT1BPVE8oT1BOmEdUT1BOnEaYR1BPKE8kT1BPlEacR1BPJE8sT1hPUE8sT1hPlEdQT1hMPEuUR1xPLE8wT1xMPEtYT1xPWE8sT1xM5Eg8S2BPME80T2BPXE8wT2BM5EtcT2RM5EtgT2RNjEjkS2ROMEmMS2RPNE84T2RPYE80T2hPOE88T2hOMEtkT2hPZE84T2xO2EowS2xPPE9AT2xOMEtoT2xPaE88T3BPgErYS3BMJE+AS3BPQE9ET3BPbE9AT3BPRE9IT3BO2EtsT3RMJE9wT3RPcE9IT3hPTE88D3hMzEwkT3hOlAzMT3hPPA8wD3hPMA6UD3hPSE9MT3hMJE90T3hPdE9ITaBPfE+ATaBNnE98TaxPgE+ETaxNoE+ATbRPhE+ITbRNrE+ETbxPiE+MTbxNtE+ITcRPjE+QTcRNvE+MTcxPkE+UTcxPlE+YTcxNxE+QTdRNzE+YTdxPmE+cTdxN1E+YTeRPnE+gTeRPoE+kTeRN3E+cTexN5E+kTpAPpE6MDpAN7E+kT6hPrE+wT6hPtE+sT7hPsE+8T7hPqE+wT8BPvE/ET8BPuE+8T8hPxE/MT8hPwE/ET9BPzE/UT9BPyE/MT9hP1E/cT9hP0E/UT+BP3E/kT+BP2E/cT+hP5E/sT+hP4E/kT/BP6E/sT/BP7E/0T/hP9E/8T/hP/E5oD/hP8E/0T/hOaA5kDABQBFO0TABTtE+oTAhTqE+4TAhQAFOoTAxTuE/ATAxQCFO4TBBTwE/ITBBQDFPATBRTyE/QTBRQEFPITBhT0E/YTBhQFFPQTBxT2E/gTBxQGFPYTCBQHFPgTCBT4E/oTCRT6E/wTCRQIFPoTChSZA5sDChQJFPwTChT+E5kDChT8E/4TCxQMFAEUCxQBFAAUDRQLFAAUDRQAFAIUDhQNFAIUDhQCFAMUDxQOFAMUDxQDFAQUEBQEFAUUEBQPFAQUERQFFAYUERQQFAUUEhQGFAcUEhQRFAYUExQHFAgUExQSFAcUFBQIFAkUFBQTFAgUFRQUFAkUFRSbA5gDFRQJFAoUFRQKFJsDFhQXFAwUFhQMFAsUGBQLFA0UGBQWFAsUGRQNFA4UGRQYFA0UGhQOFA8UGhQZFA4UGxQaFA8UGxQPFBAUHBQQFBEUHBQbFBAUHRQcFBEUHRQRFBIUHhQSFBMUHhQdFBIUHxQTFBQUHxQeFBMUIBSYA54DIBQVFJgDIBQUFBUUIBQfFBQUIRQiFBcUIRQXFBYUIxQWFBgUIxQhFBYUJBQjFBgUJBQYFBkUJRQkFBkUJRQZFBoUJhQlFBoUJhQaFBsUJxQmFBsUJxQbFBwUKBQnFBwUKBQcFB0UKRQoFB0UKRQdFB4UKhQeFB8UKhQpFB4UKxQfFCAUKxQqFB8UKxSeA50DKxQgFJ4DLBQtFCIULBQuFC0ULBQiFCEULxQsFCEULxQhFCMUMBQjFCQUMBQvFCMUMRQkFCUUMRQwFCQUMhQxFCUUMhQlFCYUMxQyFCYUMxQmFCcUMxQnFCgUNBQzFCgUNRQ0FCgUNRQoFCkUNhQ1FCkUNhQpFCoUNxQrFJ0DNxSdA5wDNxQ2FCoUNxQqFCsUOBQsFC8UOBQuFCwUORQ4FC8UOhQvFDAUOhQ5FC8UOxQwFDEUOxQxFDIUOxQ6FDAUPBQ7FDIUPRQyFDMUPRQ8FDIUPRQzFDQUPhQ9FDQUPxQ0FDUUPxQ+FDQUQBQ1FDYUQBQ2FDcUQBQ/FDUUQRQ3FJwDQRScA6ADQRRAFDcUQhRDFC4UQhQuFDgURBRCFDgURBQ4FDkURRQ5FDoURRREFDkURhQ6FDsURhRFFDoURxQ7FDwURxRGFDsUSBRHFDwUSBQ8FD0USRRIFD0USRQ9FD4UShRJFD4UShQ+FD8USxRKFD8USxQ/FEAUTBRLFEAUTBSgA6EDTBRBFKADTBRAFEEUTRROFEMUTRRDFEIUTxRNFEIUTxRCFEQUUBRPFEQUUBREFEUUURRQFEUUURRFFEYUUhRRFEYUUhRGFEcUUxRHFEgUUxRIFEkUUxRSFEcUVBRTFEkUVRRJFEoUVRRUFEkUVhRKFEsUVhRLFEwUVhRVFEoUVxRMFKEDVxShA6IDVxRWFEwUWBROFE0UWBRZFE4UWBTfE1kUWBTgE98TWhRYFE0UWhRPFFAUWhTgE1gUWhThE+ATWhRNFE8UWxRaFFAUWxTiE+ETWxTjE+ITWxThE1oUXBTkE+MTXBRQFFEUXBTjE1sUXBRbFFAUXRRcFFEUXRRRFFIUXRTkE1wUXhRdFFIUXhTlE+QTXhRSFFMUXhTkE10UXxTmE+UTXxRTFFQUXxTlE14UXxReFFMUYBTnE+YTYBToE+cTYBRUFFUUYBRfFFQUYBRVFFYUYBTmE18UYRToE2AUYRRgFFYUYhTpE+gTYhSjA+kTYhSiA58DYhSfA6MDYhRXFKIDYhRWFFcUYhToE2EUYhRhFFYUYxRkFGUUYxRmFGQUZxRmFGMUZxRoFGYUaRRoFGcUaRRqFGgUaxRqFGkUaxRsFGoUbRRsFGsUbRRuFGwUbxRuFG0UbxRwFG4UcRRwFG8UcRRyFHAUcxRyFHEUcxR0FHIUdRR0FHMUdRR2FHQU6xN2FHUUdxRlFHgUdxRjFGUUeRRjFHcUeRR6FGMUexR6FHkUexR8FHoUfRR8FHsUfRR+FHwUfxR+FH0UfxSAFH4UgRSAFH8UgRSCFIAUgxSCFIEUgxSEFIIUhRSEFIMUhRSGFIQUhxSGFIUUhxSIFIYU7BOIFIcUehRnFGMUfBRnFHoUfBRpFGcUfhRpFHwUfhRrFGkUgBRrFH4UgBRtFGsUghRtFIAUghRvFG0UhBRvFIIUhBRxFG8UhhRxFIQUhhRzFHEUiBRzFIYUiBR1FHMU7BN1FIgU7BPrE3UUiRR4FIoUiRSLFHgUjBSLFIkUjBR5FIsUjRR5FIwUjRSOFHkUjxSOFI0UjxSQFI4UkRSQFI8UkRSSFJAUkxSSFJEUkxSUFJIUlRSUFJMUlRSWFJQUlxSWFJUUlxSYFJYUmRSYFJcUmRSaFJgU7xOaFJkUixR3FHgUeRR3FIsUjhR7FHkUkBR7FI4UkBR9FHsUkhR9FJAUkhR/FH0UlBR/FJIUlBSBFH8UlhSBFJQUlhSDFIEUmBSDFJYUmBSFFIMUmhSFFJgUmhSHFIUU7xOHFJoU7xPsE4cUmxSMFIkUnBSMFJsUnBSNFIwUnRSNFJwUnRSPFI0UnhSPFJ0UnhSRFI8UnxSRFJ4UnxSTFJEUoBSTFJ8UoBSVFJMUoRSVFKAUoRSXFJUUohSXFKEUohSZFJcU8ROZFKIU8RPvE5kUoxSKFKQUoxSlFIoUphSlFKMUphSnFKUUqBSnFKYUqBSpFKcUqhSpFKgUqhSrFKkUrBSrFKoUrBStFKsUrhStFKwUrhSvFK0UsBSvFK4UsBSxFK8UshSxFLAUshSzFLEUtBSzFLIUtBS1FLMU8xO1FLQUthSkFLcUthSjFKQUuBSjFLYUuBSmFKMUuRSmFLgUuRSoFKYUuhSoFLkUuhSqFKgUuxSqFLoUuxSsFKoUvBSsFLsUvBSuFKwUvRSuFLwUvRSwFK4UvhSwFL0UvhSyFLAUvxSyFL4UvxS0FLIU8xO0FL8UpRSJFIoUpxSJFKUUpxSbFIkUqRSbFKcUqRScFJsUqxScFKkUqxSdFJwUrRSdFKsUrRSeFJ0UrxSeFK0UrxSfFJ4UsRSfFK8UsRSgFJ8UsxSgFLEUsxShFKAUtRShFLMUtRSiFKEU8xOiFLUU8xPxE6IUwBS3FMEUwBTCFLcUwxTCFMAUwxTEFMIUxRTEFMMUxRTGFMQUxxTGFMUUxxTIFMYUyRTIFMcUyRTKFMgUyxTKFMkUyxTMFMoUzRTMFMsUzRTOFMwUzxTOFM0UzxTQFM4U0RTQFM8U0RTSFNAU9RPSFNEUwhS2FLcUxBS2FMIUxBS4FLYUxhS4FMQUxhS5FLgUyBS5FMYUyBS6FLkUyhS6FMgUyhS7FLoUzBS7FMoUzBS8FLsUzhS8FMwUzhS9FLwU0BS9FM4U0BS+FL0U0hS+FNAU0hS/FL4U9RO/FNIU9RPzE78U0xTBFNQU0xTVFMEU1hTVFNMU1hTXFNUU2BTXFNYU2BTZFNcU2hTZFNgU2hTbFNkU3BTbFNoU3BTdFNsU3hTdFNwU3hTfFN0U4BTfFN4U4BThFN8U4hThFOAU4hTjFOEU5BTjFOIU5BTlFOMU9xPlFOQU1RTAFMEU1xTAFNUU1xTDFMAU2RTDFNcU2RTFFMMU2xTFFNkU2xTHFMUU3RTHFNsU3RTJFMcU3xTJFN0U3xTLFMkU4RTLFN8U4RTNFMsU4xTNFOEU4xTPFM0U5RTPFOMU5RTRFM8U9xPRFOUU9xP1E9EU5hTUFOcU5hToFNQU6RToFOYU6RTqFOgU6xTqFOkU6xTsFOoU7RTsFOsU7RTuFOwU7xTuFO0U7xTwFO4U8RTwFO8U8RTyFPAU8xTyFPEU8xT0FPIU9RT0FPMU9RT2FPQU9xT2FPUU9xT4FPYU+RP4FPcU6BTTFNQU6hTTFOgU6hTWFNMU7BTWFOoU7BTYFNYU7hTYFOwU7hTaFNgU8BTaFO4U8BTcFNoU8hTcFPAU8hTeFNwU9BTeFPIU9BTgFN4U9hTgFPQU9hTiFOAU+BTiFPYU+BTkFOIU+RPkFPgU+RP3E+QU+RTnFPoU+RT7FOcU/BT7FPkU/BT9FPsU/hT9FPwU/hT/FP0UABX/FP4UABUBFf8UAhUBFQAVAhUDFQEVBBUDFQIVBBUFFQMVBhUFFQQVBhUHFQUVCBUHFQYVCBUJFQcVChUJFQgVChULFQkV+xMLFQoV+xTmFOcU/RTmFPsU/RTpFOYU/xTpFP0U/xTrFOkUARXrFP8UARXtFOsUAxXtFAEVAxXvFO0UBRXvFAMVBRXxFO8UBxXxFAUVBxXzFPEUCRXzFAcVCRX1FPMUCxX1FAkVCxX3FPUU+xP3FAsV+xP5E/cUDBX8FPkUDRX8FAwVDRX+FPwUDhX+FA0VDhUAFf4UDxUAFQ4VDxUCFQAVEBUCFQ8VEBUEFQIVERUEFRAVERUGFQQVEhUGFREVEhUIFQYVExUIFRIVExUKFQgV/RMKFRMV/RP7EwoVFBX6FBUVFBUWFfoUFxUWFRQVFxUYFRYVGRUYFRcVGRUaFRgVGxUaFRkVGxUcFRoVHRUcFRsVHRUeFRwVHxUeFR0VHxUgFR4VIRUgFR8VIRUiFSAVIxUiFSEVIxUkFSIVJRUkFSMVJRUmFSQV/xMmFSUVFhX5FPoUGBX5FBYVGBUMFfkUGhUMFRgVGhUNFQwVHBUNFRoVHBUOFQ0VHhUOFRwVHhUPFQ4VIBUPFR4VIBUQFQ8VIhUQFSAVIhURFRAVJBURFSIVJBUSFREVJhUSFSQVJhUTFRIV/xMTFSYV/xP9ExMVpwMVFYIDpwMUFRUVqQMUFacDqQMnFRQVqwMnFakDqwMoFScVrQMoFasDrQMpFSgVrwMpFa0DrwMqFSkVsQMqFa8DsQMrFSoVswMrFbEDswMsFSsVtQMsFbMDtQMtFSwVtwMtFbUDtwMuFS0VmgMuFbcDJxUXFRQVKBUXFScVKBUZFRcVKRUZFSgVKRUbFRkVKhUbFSkVKhUdFRsVKxUdFSoVKxUfFR0VLBUfFSsVLBUhFR8VLRUhFSwVLRUjFSEVLhUjFS0VLhUlFSMVmgMlFS4VmgP/EyUVLxUwFTEVMRUyFTMVMRUwFTIVMxU0FTUVMxUyFTQVLxU2FTAVLxU3FTYVMBU4FTIVMBU2FTgVMhU4FTQVORU6FTsVOxU8FT0VOxU6FTwVPRU1FT4VPRU8FTUVORUxFToVORUvFTEVOhUzFTwVOhUxFTMVPBUzFTUVPxVAFUEVQRVCFUMVQRVAFUIVQxU+FUQVQxVCFT4VPxU7FUAVPxU5FTsVQBU9FUIVQBU7FT0VQhU9FT4VRRVGFUcVRxVIFUkVRxVGFUgVSRVEFUoVSRVIFUQVRRVBFUYVRRU/FUEVRhVDFUgVRhVBFUMVSBVDFUQVSxVMFU0VTRVOFU8VTRVMFU4VTxVKFVAVTxVOFUoVSxVHFUwVSxVFFUcVTBVJFU4VTBVHFUkVThVJFUoVURVSFVMVUxVUFVUVUxVSFVQVVRVQFVYVVRVUFVAVURVNFVIVURVLFU0VUhVPFVQVUhVNFU8VVBVPFVAVVxVYFVkVWRVaFVsVWRVYFVoVWxVWFVwVWxVaFVYVVxVTFVgVVxVRFVMVWBVVFVoVWBVTFVUVWhVVFVYVXRVeFV8VXxVgFWEVXxVeFWAVYRVcFWIVYRVgFVwVXRVZFV4VXRVXFVkVXhVbFWAVXhVZFVsVYBVbFVwVYxVkFWUVZRVmFWcVZRVkFWYVZxViFWgVZxVmFWIVYxVfFWQVYxVdFV8VZBVhFWYVZBVfFWEVZhVhFWIVaRVqFWsVaxVsFW0VaxVqFWwVbRVoFW4VbRVsFWgVaRVrFW8VbxVtFXAVbxVrFW0VcBVuFQwDcBVtFW4VaRUIA/0CaRVvFQgDCANwFQoDCANvFXAVCgNwFQwDaRVlFWoVaRVjFWUVahVnFWwVahVlFWcVbBVnFWgVcRVyFXMVcRV0FXIVcxV1FXYVcxVyFXUVdhV1FTcVcRVzFXcVdxV2FXgVdxVzFXYVeBU3FS8VeBV2FTcVeRV6FXsVexV8FX0VexV6FXwVfRUvFTkVfRV8FS8VeRV3FXoVeRVxFXcVehV4FXwVehV3FXgVfBV4FS8VfhV/FYAVgBWBFYIVgBV/FYEVghU5FT8VghWBFTkVfhV7FX8VfhV5FXsVfxV9FYEVfxV7FX0VgRV9FTkVgxWAFYQVgxV+FYAVhBWCFYUVhBWAFYIVhRWCFT8VgxWEFYYVhhWFFYcVhhWEFYUVhxU/FUUVhxWFFT8ViBWJFYoVihWLFYwVihWJFYsVjBVFFUsVjBWLFUUViBWGFYkViBWDFYYViRWHFYsViRWGFYcVixWHFUUVjRWKFY4VjRWIFYoVjhWMFY8VjhWKFYwVjxWMFUsVjRWOFZAVkBWPFZEVkBWOFY8VkRVLFVEVkRWPFUsVkhWQFZMVkhWNFZAVkxWRFZQVkxWQFZEVlBWRFVEVkhWTFZUVlRWUFZYVlRWTFZQVlhVRFVcVlhWUFVEVlxWVFZgVlxWSFZUVmBWWFZkVmBWVFZYVmRWWFVcVlxWYFZoVmhWZFZsVmhWYFZkVmxVXFV0VmxWZFVcVnBWaFZ0VnBWXFZoVnRWbFZ4VnRWaFZsVnhWbFV0VnBWdFZ8VnxWeFaAVnxWdFZ4VoBVdFWMVoBWeFV0VoRWfFaIVoRWcFZ8VohWgFaMVohWfFaAVoxWgFWMVoRX5AvACoRWkFfkC+QKlFfsC+QKkFaUV+wKlFf0CoRWmFaQVpBWnFaUVpBWmFacVpRVpFf0CpRWnFWkVoRWiFaYVphWjFacVphWiFaMVpxVjFWkVpxWjFWMVqBWpFaoVqhWrFawVqhWpFasVrBV0FXEVrBWrFXQVqBWtFakVqBWuFa0VqRWvFasVqRWtFa8VqxWvFXQVsBWqFbEVsBWoFaoVsRWsFbIVsRWqFawVshWsFXEVsBWxFbMVsxWyFbQVsxWxFbIVtBVxFXkVtBWyFXEVtRWzFbYVtRWwFbMVthW0FbcVthWzFbQVtxW0FXkVtRW2FbgVuBW3FbkVuBW2FbcVuRV5FX4VuRW3FXkVuhW4FbsVuhW1FbgVuxW5FbwVuxW4FbkVvBW5FX4VuhW7Fb0VvRW8Fb4VvRW7FbwVvhV+FYMVvhW8FX4VvxW9FcAVvxW6Fb0VwBW+FcEVwBW9Fb4VwRW+FYMVvxXAFcIVwhXBFcMVwhXAFcEVwxWDFYgVwxXBFYMVxBXCFcUVxBW/FcIVxRXDFcYVxRXCFcMVxhXDFYgVxBXFFccVxxXGFcgVxxXFFcYVyBWIFY0VyBXGFYgVyRXKFcsVyxXMFc0VyxXKFcwVzRWNFZIVzRXMFY0VyRXHFcoVyRXEFccVyhXIFcwVyhXHFcgVzBXIFY0VzhXLFc8VzhXJFcsVzxXNFdAVzxXLFc0V0BXNFZIVzhXPFdEV0RXQFdIV0RXPFdAV0hWSFZcV0hXQFZIV0xXRFdQV0xXOFdEV1BXSFdUV1BXRFdIV1RXSFZcV0xXUFdYV1hXVFdcV1hXUFdUV1xWXFZwV1xXVFZcV2BXWFdkV2BXTFdYV2RXXFdoV2RXWFdcV2hXXFZwV2BXsAuUC2BXbFewC7ALcFe4C7ALbFdwV7gLcFfAC2BXdFdsV2xXeFdwV2xXdFd4V3BWhFfAC3BXeFaEV2BXZFd0V3RXaFd4V3RXZFdoV3hWcFaEV3hXaFZwV3xXgFeEV3xXiFeAV4RXjFeQV4RXgFeMV5BXjFa4V3xXhFeUV5RXkFeYV5RXhFeQV5hWuFagV5hXkFa4V5xXoFekV6RXqFesV6RXoFeoV6xWoFbAV6xXqFagV5xXlFegV5xXfFeUV6BXmFeoV6BXlFeYV6hXmFagV7BXpFe0V7BXnFekV7RXrFe4V7RXpFesV7hXrFbAV7BXtFe8V7xXuFfAV7xXtFe4V8BWwFbUV8BXuFbAV8RXvFfIV8RXsFe8V8hXwFfMV8hXvFfAV8xXwFbUV8RXyFfQV9BXzFfUV9BXyFfMV9RW1FboV9RXzFbUV9hX0FfcV9hXxFfQV9xX1FfgV9xX0FfUV+BX1FboV9hX3FfkV+RX4FfoV+RX3FfgV+hW6Fb8V+hX4FboV+xX5FfwV+xX2FfkV/BX6Ff0V/BX5FfoV/RX6Fb8V+xX8Ff4V/hX9Ff8V/hX8Ff0V/xW/FcQV/xX9Fb8VABYBFgIWAhYDFgQWAhYBFgMWBBbEFckVBBYDFsQVABb+FQEWABb7Ff4VARb/FQMWARb+Ff8VAxb/FcQVBRYGFgcWBxYIFgkWBxYGFggWCRbJFc4VCRYIFskVBRYCFgYWBRYAFgIWBhYEFggWBhYCFgQWCBYEFskVChYLFgwWDBYNFg4WDBYLFg0WDhbOFdMVDhYNFs4VChYHFgsWChYFFgcWCxYJFg0WCxYHFgkWDRYJFs4VDxYQFhEWERYSFhMWERYQFhIWExbTFdgVExYSFtMVDxYRFhQWFBYTFhUWFBYRFhMWFRbYFeUCFRYTFtgVDxYMFhAWDxYKFgwWEBYOFhIWEBYMFg4WEhYOFtMVDxbhAtkCDxYUFuEC4QIVFuMC4QIUFhUW4wIVFuUCFhYXFhgWGBbfFecVGBYXFt8VFhYZFhoWFhYbFhkWGhYZFuIVFhYaFhcWFxbiFd8VFxYaFuIVHBYYFh0WHBYWFhgWHRYYFucVHhYfFiAWIBbnFewVIBYfFucVHhYgFiEWIRbsFfEVIRYgFuwVHhYdFh8WHhYcFh0WHxYdFucVIhYhFiMWIhYeFiEWIxYhFvEVJBYlFiYWJhbxFfYVJhYlFvEVJBYjFiUWJBYiFiMWJRYjFvEVJxYoFikWKRb2FfsVKRYoFvYVJxYmFigWJxYkFiYWKBYmFvYVKhYrFiwWLBb7FQAWLBYrFvsVKhYpFisWKhYnFikWKxYpFvsVLRYuFi8WLxYAFgUWLxYuFgAWLRYsFi4WLRYqFiwWLhYsFgAWMBYxFjIWMhYFFgoWMhYxFgUWMBYvFjEWMBYtFi8WMRYvFgUWMxY0FjUWNRYKFg8WNRY0FgoWMxY1FjYWNhYPFtkCNhY1Fg8WNxbaAs8CMxbaAjcWMxbbAtoCMxY2FtsC2wI2FtkCOBbOAssCORbOAjgWORbPAs4CORY3Fs8CMxY3FjkWMxYyFjQWMxYwFjIWNBYyFgoWOhY7FjwWPBY9Fj4WPBY7Fj0WPhYbFhYWPhY9FhsWOhY/FjsWOhZAFj8WOxZBFj0WOxY/FkEWPRZBFhsWQhZDFkQWOhZCFkAWOhZDFkIWRRZGFkcWRxZIFkkWRxZGFkgWSRYWFhwWSRZIFhYWRRY8FkYWRRY6FjwWRhY+FkgWRhY8Fj4WSBY+FhYWShZLFkwWTBZNFk4WTBZLFk0WThYcFh4WThZNFhwWShZHFksWShZFFkcWSxZJFk0WSxZHFkkWTRZJFhwWTxZMFlAWTxZKFkwWUBZOFlEWUBZMFk4WURZOFh4WTxZQFlIWUhZRFlMWUhZQFlEWUxYeFiIWUxZRFh4WVBZVFlYWVhZXFlgWVhZVFlcWWBYiFiQWWBZXFiIWVBZSFlUWVBZPFlIWVRZTFlcWVRZSFlMWVxZTFiIWWRZaFlsWWxZcFl0WWxZaFlwWXRYkFicWXRZcFiQWWRZWFloWWRZUFlYWWhZYFlwWWhZWFlgWXBZYFiQWXhZfFmAWYBZhFmIWYBZfFmEWYhYnFioWYhZhFicWXhZgFmMWYxZiFmQWYxZgFmIWZBYqFi0WZBZiFioWXhZbFl8WXhZZFlsWXxZdFmEWXxZbFl0WYRZdFicWZRZjFmYWZRZeFmMWZhZkFmcWZhZjFmQWZxZkFi0WaBZpFmoWahZrFmwWahZpFmsWbBYtFjAWbBZrFi0WaBZqFm0WbRZsFm4WbRZqFmwWbhYwFjMWbhZsFjAWaBZmFmkWaBZlFmYWaRZnFmsWaRZmFmcWaxZnFi0WbxY4FssCbxZwFjgWOBZwFjkWbxZtFnAWbxZoFm0WcBZuFjkWcBZtFm4WORZuFjMWcRZDFnIWcRZEFkMWchZDFjoWcxZyFnQWcxZxFnIWdBZyFjoWcxZ0FnUWdRY6FkUWdRZ0FjoWdhZ3FngWeBZFFkoWeBZ3FkUWdhZ1FncWdhZzFnUWdxZ1FkUWeRZ4FnoWeRZ2FngWehZ4FkoWeRZ6FnsWexZKFk8WexZ6FkoWfBZ7Fn0WfBZ5FnsWfRZ7Fk8WfBZ9Fn4WfhZPFlQWfhZ9Fk8WfxZ+FoAWfxZ8Fn4WgBZ+FlQWfxaAFoEWgRZUFlkWgRaAFlQWghaBFoMWghZ/FoEWgxaBFlkWghaDFoQWhBZZFl4WhBaDFlkWhRaEFoYWhRaCFoQWhhaEFl4WhRaGFocWhxZeFmUWhxaGFl4WiBaHFokWiBaFFocWiRaHFmUWiBaJFooWihZlFmgWihaJFmUWixaMFo0WjRZvFssCjRaMFm8WixaOFowWjBZoFm8WjBaOFmgWixaKFo4WixaIFooWjhaKFmgWixbdAtwCixaNFt0C3QKNFssCjxaQFkQWjxaRFpAWjxZEFnEWkhZxFnMWkhaPFnEWkxaSFnMWkxZzFnYWlBZ2FnkWlBaTFnYWlRZ5FnwWlRaUFnkWlhZ8Fn8WlhaVFnwWlxZ/FoIWlxaWFn8WmBaXFoIWmBaCFoUWmRaYFoUWmRaFFogWmhaIFosWmhaLFtwCmhbcAuYCmhaZFogWmhbmAvECmxaRFo8WnBaPFpIWnBabFo8WnRacFpIWnRaSFpMWnhaTFpQWnhadFpMWnxaVFpYWnxaUFpUWnxaeFpQWoBaWFpcWoBafFpYWoRagFpcWohaXFpgWohahFpcWoxaZFpoWoxaiFpgWoxaYFpkWpBajFpoWpBaaFvECpRamFpEWpRaRFpsWpxalFpsWpxabFpwWpxacFp0WqBanFp0WqRadFp4WqRaoFp0WqhaeFp8WqhafFqAWqhapFp4WqxaqFqAWqxagFqEWrBarFqEWrRasFqEWrRahFqIWrhatFqIWrhaiFqMWrhajFqQWrxauFqQWrxbxAv4Crxb+AhQDrxakFvECsBaxFqYWsBalFqcWsBamFqUWshawFqcWsxayFqcWsxanFqgWtBazFqgWtBaoFqkWtRaqFqsWtRapFqoWtRa0FqkWtha1FqsWtxarFqwWtxa2FqsWuBasFq0WuBa3FqwWuRatFq4WuRauFq8WuRa4Fq0Wuha5Fq8WuhavFhQDuxa8FrEWuxawFrIWuxaxFrAWvRa7FrIWvha9FrIWvhayFrMWvxa+FrMWvxazFrQWwBa0FrUWwBa1FrYWwBa/FrQWwRbAFrYWwha2FrcWwha3FrgWwhbBFrYWwxbCFrgWxBa4FrkWxBbDFrgWxRa5FroWxRa6FhQDxRYUAxUDxRYVAxYDxRbEFrkWxhbHFrwWxha8FrsWyBbGFrsWyBa7Fr0WyRa9Fr4WyRbIFr0Wyha+Fr8WyhbJFr4WyxbKFr8Wyxa/FsAWzBbAFsEWzBbLFsAWzRbBFsIWzRbMFsEWzhbCFsMWzhbNFsIWzxbDFsQWzxbOFsMW0BbPFsQW0BbFFhYD0BbEFsUW0RbSFscW0RbHFsYW0xbRFsYW0xbGFsgW1BbTFsgW1BbIFskW1RbUFskW1RbJFsoW1hbVFsoW1hbKFssW1xbWFssW1xbLFswW2BbMFs0W2BbXFswW2RbNFs4W2RbYFs0W2hbZFs4W2hbOFs8W2xbPFtAW2xbQFhYD2xbaFs8W2xYWAxgD2xYZA9wW2xYYAxkD3BYZAxsD3RbeFtIW3xbeFt0W3xbgFt4W4RbSFtEW4RbdFtIW3xbdFuEW4hbhFtEW4xbhFuIW4xbfFuEW5BbRFtMW5BbiFtEW4xbiFuQW5RbTFtQW5RbmFtMW5xbmFuUW5hbkFtMW5xbkFuYW5xbjFuQW6BbUFtUW6BbpFtQW6hbpFugW6xbVFtYW6xboFtUW6hboFusW6RblFtQW6hblFukW6hbnFuUW7BbrFtYW7RbrFuwW7RbqFusW7hbWFtcW7hbsFtYW7RbsFu4W7xbuFtcW8BbuFu8W8BbtFu4W8RbXFtgW8RbyFtcW8xbyFvEW9BbYFtkW9BbxFtgW8xbxFvQW8hbvFtcW8xbvFvIW8xbwFu8W9Rb0FtkW9hb0FvUW9hbzFvQW9xbZFtoW9xb4FtkW+Rb4FvcW+hbaFtsW+hb3FtoW+Rb3FvoW+Bb1FtkW+Rb1FvgW+Rb2FvUW3Bb7FtsW/BbcFhsD/Bb7FtwW+xb6FtsW/Bb6FvsW/Bb5FvoW/Rb+FuAW/xb+Fv0W/xYAF/4WARcAF/8WARcCFwAXARcDFwIXARcEFwMXAxcEFwUXBhfgFt8WBhf9FuAWBxf9FgYXBxf/Fv0WARf/FgcXCBffFuMWCBcJF98WChcJFwgXChcLFwkXDBcLFwoXCRcGF98WCxcGFwkXCxcHFwYXDBcHFwsXDBcBFwcXDRfjFucWDRcOF+MWDxcOFw0XDxcQFw4XERcQFw8XDhcIF+MWEBcIFw4XEBcKFwgXERcKFxAXERcMFwoXEhfnFuoWEhcTF+cWFBcTFxIXFBcVFxMXFhcVFxQXExcNF+cWFRcNFxMXFRcPFw0XFhcPFxUXFhcRFw8XFxfqFu0WFxcYF+oWGRcYFxcXGRcaFxgXGxcaFxkXGBcSF+oWGhcSFxgXGhcUFxIXGxcUFxoXGxcWFxQXHBftFvAWHBcdF+0WHhcdFxwXHhcfFx0XIBcfFx4XHRcXF+0WHxcXFx0XHxcZFxcXIBcZFx8XIBcbFxkXIRfzFvYWIRciF/MWIxciFyEXIxckFyIXJRckFyMXIhfwFvMWIhcmF/AWJBcmFyIXJBcnFyYXJRcnFyQXJhccF/AWJxccFyYXJxceFxwXJRceFycXJRcgFx4XKBchF/YWKRchFygXKRcjFyEXKhcjFykXKhclFyMXKxf2FvkWKxcsF/YWLRcsFysXLBcoF/YWLRcoFywXLRcpFygXLhcpFy0XLhcqFykXPQMvFxsDMBc9Az8DMBcvFz0DMBcxFy8XMhcxFzAXLxf8FhsDLxczF/wWMRczFy8XMRc0FzMXMhc0FzEXMxf5FvwWMxc1F/kWNBc1FzMXNBc2FzUXMhc2FzQXNRcrF/kWNhcrFzUXNhctFysXMhctFzYXMhcuFy0XNxcEFwEXOBcEFzcXOBcFFwQXORcBFwwXORc6FwEXOxc6FzkXPBcMFxEXPBc5FwwXOxc5FzwXOhc3FwEXOxc3FzoXOxc4FzcXPRc8FxEXPhc8Fz0XPhc7FzwXPxc9FxEXQBc9Fz8XQBc+Fz0XQRcRFxYXQRc/FxEXQBc/F0EXQhcWFxsXQhdBFxYXQBdBF0IXQxdCFxsXRBdCF0MXRBdAF0IXRRcbFyAXRRdDFxsXRBdDF0UXRhdFFyAXRxdFF0YXRxdEF0UXSBdGFyAXSRdGF0gXSRdHF0YXShcgFyUXShdIFyAXSRdIF0oXSxdKFyUXTBdKF0sXTBdJF0oXTRclFyoXTRdLFyUXTBdLF00XThcqFy4XThdNFyoXTBdNF04XTxdOFy4XUBdOF08XUBdMF04XURdPFy4XUhdPF1EXUhdQF08XRQNTF0IDUhdFA0YDUhdTF0UDUhdaA1QXUhdGA1oDVBddA1UXVBdaA10DVRddA14DQgMwFz8DUxcwF0IDUxcyFzAXUxdWFzIXUhdWF1MXVhcuFzIXVhdRFy4XUhdRF1YXVxdYFwUXWRdYF1cXWRdaF1gXWxdaF1kXWxdcF1oXXRcFFzgXXRdXFwUXXhdXF10XXhdZF1cXWxdZF14XXxc4FzsXXxdgFzgXYRdgF18XYRdiF2AXYxdiF2EXYBddFzgXYhddF2AXYhdeF10XYxdeF2IXYxdbF14XZBdfFzsXZRdfF2QXZRdhF18XZhdhF2UXZhdjF2EXZxc7Fz4XZxdkFzsXaBdkF2cXaBdlF2QXZhdlF2gXaRdnFz4XahdnF2kXahdoF2cXaxdoF2oXaxdmF2gXbBc+F0AXbBdpFz4XbRdpF2wXbRdqF2kXaxdqF20XbhdAF0QXbhdsF0AXbxdsF24XbxdtF2wXaxdtF28XcBdEF0cXcBdxF0QXchdxF3AXchdzF3EXdBdzF3IXcRduF0QXcxduF3EXcxdvF24XdBdvF3MXdBdrF28XdRdwF0cXdhdwF3UXdhdyF3AXdxdyF3YXdxd0F3IXeBd1F0cXeRd1F3gXeRd2F3UXehd2F3kXehd3F3YXexdHF0kXexd4F0cXfBd4F3sXfBd5F3gXehd5F3wXfRdJF0wXfRd+F0kXfxd+F30XfxeAF34XgReAF38XghdMF1AXghd9F0wXgxd9F4IXgxd/F30XgRd/F4MXfhd7F0kXgBd7F34XgBd8F3sXgRd8F4AXgRd6F3wXhBeCF1AXhReCF4QXhReDF4IXhheDF4UXhheBF4MXhxdQF1IXhxeIF1AXiReIF4cXiReKF4gXixeKF4kXVBeHF1IXVReHF1QXVReJF4cXixdVF14DixeJF1UXixdkA4wXixdeA2QDjBdnA40XjBdkA2cDjRdnA2gDiBeEF1AXiheEF4gXiheFF4QXixeFF4oXixeGF4UXjhePF1wXkBePF44XkBeRF48XkheRF5AXkheTF5EXlBdcF1sXlBeOF1wXlReOF5QXlReQF44XkheQF5UXlhdbF2MXlheXF1sXmBeXF5YXmBeZF5cXmheZF5gXlxeUF1sXmReUF5cXmReVF5QXmheVF5kXmheSF5UXmxdjF2YXmxecF2MXnRecF5sXnReeF5wXnxeeF50XnBeWF2MXnheWF5wXnheYF5YXnxeYF54XnxeaF5gXoBebF2YXoRebF6AXoRedF5sXohedF6EXohefF50XoxdmF2sXoxegF2YXpBegF6MXpBehF6AXohehF6QXpRdrF3QXpRemF2sXpxemF6UXpxeoF6YXqReoF6cXphejF2sXqBejF6YXqBekF6MXqRekF6gXqReiF6QXqhd0F3cXqherF3QXrBerF6oXrBetF6sXrhetF6wXqxelF3QXrRelF6sXrRenF6UXrhenF60XrhepF6cXrxd3F3oXrxewF3cXsRewF68XsReyF7AXsxeyF7EXtBd6F4EXtBevF3oXtRevF7QXtRexF68XsxexF7UXsBeqF3cXsheqF7AXshesF6oXsxesF7IXsxeuF6wXthe0F4EXtxe0F7YXtxe1F7QXuBe1F7cXuBezF7UXuReBF4YXuRe6F4EXuxe6F7kXuxe8F7oXvRe8F7sXuhe2F4EXvBe2F7oXvBe3F7YXvRe3F7wXvRe4F7cXvheGF4sXvhe/F4YXwBe/F74XwBfBF78XwhfBF8AXjBe+F4sXjRe+F4wXjRfAF74XwheNF2gDwhfAF40XwhdwA8MXwhdoA3ADwxdzA8QXwxdwA3MDxBdzA3QDvxe5F4YXwRe5F78XwRe7F7kXwhe7F8EXwhe9F7sXxRfGF5MXxxfGF8UXxxfIF8YXyRfIF8cXyRfKF8gXyxeTF5IXyxfFF5MXzBfFF8sXzBfHF8UXyRfHF8wXyRfNF8oXyRfOF80XzRfPF9AXzRfOF88X0BfPF2QUyRfRF84XzhfSF88XzhfRF9IXzxdlFGQUzxfSF2UU0xfUF9UX1RfWF9cX1RfUF9YX1xd4FGUU1xfWF3gU2BeSF5oX2BfZF5IX2hfZF9gX2hfbF9kX0xfbF9oX0xfRF8kX0xfVF9EX0RfXF9IX0RfVF9cX0hfXF2UU2RfLF5IX2xfLF9kX2xfMF8sX0xfMF9sX0xfJF8wX3BfdF94X3hffF+AX3hfdF98X4BeKFHgU4BffF4oU4ReaF58X4RfiF5oX4xfiF+EX4xfkF+IX3BfkF+MX4hfYF5oX5BfYF+IX5BfaF9gX3BfaF+QX3BfTF9oX3BfUF9MX3BfeF9QX1BfgF9YX1BfeF+AX1hfgF3gU5RfmF+cX5xfoF+kX5xfmF+gX6RekFIoU6RfoF6QU5RfqF+YX5hfrF+gX5hfqF+sX6Be3FKQU6BfrF7cU7BefF6IX7BftF58X7hftF+wX7hfvF+0X5RfvF+4X8BeiF6kX8BfsF6IX8RfsF/AX8RfuF+wX5RfuF/EX7RfhF58X7xfhF+0X7xfjF+EX5RfjF+8X5RfcF+MX5RfdF9wX5RfnF90X3RfpF98X3RfnF+kX3xfpF4oU8hfzF/QX9Bf1F/YX9BfzF/UX9hfBFLcU9hf1F8EU9xepF64X9xf4F6kX+Rf4F/cX+Rf6F/gX8hf6F/kX8hfqF+UX8hf0F+oX6hf2F+sX6hf0F/YX6xf2F7cU+BfwF6kX+hfwF/gX+hfxF/AX8hfxF/oX8hflF/EX+xfzF/IX+xf8F/MX8xf9F/UX8xf8F/0X9Rf9F8EU/hf3F64X/xf3F/4X/xf5F/cX+xf5F/8X+xfyF/kXABj8F/sXABgBGPwX/BcCGP0X/BcBGAIY/RcCGMEUABgDGAEYARgEGAIYARgDGAQYAhjUFMEUAhgEGNQUABgFGAMYAxgGGAQYAxgFGAYYBBjnFNQUBBgGGOcUBxiuF7MXBxgIGK4XCRgIGAcYCRgKGAgYABgKGAkYCBj+F64XChj+FwgYChj/F/4XABj/FwoYABj7F/8XCxizF7gXCxgMGLMXDRgMGAsYDRgOGAwYDxgOGA0YDxgFGAAYDxgQGAUYBRgRGAYYBRgQGBEYBhgRGOcUDBgHGLMXDhgHGAwYDhgJGAcYDxgJGA4YDxgAGAkYEhgLGLgXExgLGBIYExgNGAsYFBgNGBMYFBgPGA0YFBgQGA8YFBgVGBAYEBgWGBEYEBgVGBYYERgWGOcUFBgXGBUYFRgYGBYYFRgXGBgYFhj6FOcUFhgYGPoUGRi4F70XGRgSGLgXGhgSGBkYGhgTGBIYFBgTGBoYGxi9F8IXGxgZGL0XHBgZGBsYHBgaGBkYFBgaGBwYHRgXGBQYHRgeGBcYFxgfGBgYFxgeGB8YGBgfGPoUIBgbGMIXIRgbGCAYIRgcGBsYHRgcGCEYHRgUGBwYHRgiGB4YHhgjGB8YHhgiGCMYHxgVFfoUHxgjGBUVHRgkGCIYIhglGCMYIhgkGCUYIxiCAxUVIxglGIIDHRh+AyQYHRh0A34DJBiBAyUYJBh+A4EDJRiBA4IDwxcgGMIXxBcgGMMXxBchGCAYHRjEF3QDHRghGMQXJhjiAycYJhjjA+IDKBgnGCkYKBgmGCcYKBjjAyYYKhgpGCsYKhgoGCkYKhjjAygYLBgrGC0YLBjjAyoYLBgqGCsYLhgtGC8YLhgsGC0YLhjjAywYMBgvGDEYMBguGC8YMBjjAy4YMhgxGDMYMhjjAzAYMhgwGDEYNBgzGDUYNBgyGDMYNhg1GDcYNhg0GDUYOBg2GDcYORg3GN8DORjfA78CORi/AskCORg4GDcYOhjlA+MDOxg6GOMDOxjlAzoYPBg7GOMDPBjlAzsYPRg8GOMDPRjlAzwYPhg9GOMDPhjlAz0YPxjlAz4YPxg+GOMDQBg/GOMDQBjjAzIYQBjlAz8YQRgyGDQYQRhAGDIYQRjlA0AYQhhBGDQYQhg0GDYYQhjlA0EYQxhCGDYYQxjlA0IYQxg2GDgYRBhDGDgYRBjJAsgCRBg5GMkCRBg4GDkYRRjnA+UDRRhGGOcDRRhHGEYYRRhIGEcYRxhIGEkYShhLGEkYSRhLGEwYShhFGOUDShhIGEUYShhJGEgYTRhOGEwYTBhOGE8YTRhLGEoYTRhMGEsYTRhKGOUDUBhRGFIYUhhTGE8YUhhRGFMYUBhNGOUDUBhOGE0YUBhSGE4YThhSGE8YVBhVGFYYVhhXGFMYVhhVGFcYVBhRGFAYVBhWGFEYURhWGFMYVBhQGOUDWBhZGFoYWhhbGFcYWhhZGFsYWBhUGOUDWBhVGFQYWBhaGFUYVRhaGFcYXBhZGFgYXRhZGFwYXRhbGFkYXRheGFsYXxhYGOUDXxhcGFgYXRhcGF8YYBhfGOUDYRhfGGAYYRhdGF8YYRheGF0YYhhjGF4YZBhgGOUDYhhgGGQYYhhhGGAYYhheGGEYZRjlA0MYZRhkGOUDYhhkGGUYZhhDGEQYZhhEGMgCZxhoGGMYZxjTAmgY0QJmGMgCZxjRAtMCZxhmGNECZxhjGGIYZhhlGEMYZxhlGGYYZxhiGGUYaRhqGGsYaxhsGG0YaxhqGGwYbRhuGG8YbRhsGG4YbxhwGHEYbxhuGHAYcRhyGHMYcRhwGHIYcxh0GHUYcxhyGHQYdRh2GHcYdRh0GHYYdxh4GHkYdxh2GHgYeRh6GHsYeRh4GHoYfBh9GH4Yfhh/GIAYfhh9GH8YgBiBGIIYgBh/GIEYghiDGIQYghiBGIMYhBiFGIYYhBiDGIUYhhiHGIgYhhiFGIcYiBiJGIoYiBiHGIkYihiLGIwYihiJGIsYjBh7GI0YjBiLGHsYNRVpGHwYNRU0FWkYfBhrGH0YfBhpGGsYfRhtGH8YfRhrGG0YfxhvGIEYfxhtGG8YgRhxGIMYgRhvGHEYgxhzGIUYgxhxGHMYhRh1GIcYhRhzGHUYhxh3GIkYhxh1GHcYiRh5GIsYiRh3GHkYixh5GHsYPhV8GI4YPhU1FXwYjhh+GI8Yjhh8GH4YjxiAGJAYjxh+GIAYkBiCGJEYkBiAGIIYkRiEGJIYkRiCGIQYkhiGGJMYkhiEGIYYkxiIGJQYkxiGGIgYlBiKGJUYlBiIGIoYlRiMGJYYlRiKGIwYlhiMGI0YRBWXGJgYmBiZGJoYmBiXGJkYmhibGJwYmhiZGJsYnBidGJ4YnBibGJ0YnhifGKAYnhidGJ8YoBihGKIYoBifGKEYohijGKQYohihGKMYpBilGKYYpBijGKUYphinGKgYphilGKcYqBiNGKkYqBinGI0YRBWOGJcYRBU+FY4YlxiPGJkYlxiOGI8YmRiQGJsYmRiPGJAYmxiRGJ0YmxiQGJEYnRiSGJ8YnRiRGJIYnxiTGKEYnxiSGJMYoRiUGKMYoRiTGJQYoxiVGKUYoxiUGJUYpRiWGKcYpRiVGJYYpxiWGI0YShWqGKsYqxisGK0YqxiqGKwYrRiuGK8YrRisGK4YrxiwGLEYrxiuGLAYsRiyGLMYsRiwGLIYsxi0GLUYsxiyGLQYtRi2GLcYtRi0GLYYtxi4GLkYtxi2GLgYuRi6GLsYuRi4GLoYuxipGLwYuxi6GKkYShWYGKoYShVEFZgYqhiaGKwYqhiYGJoYrBicGK4YrBiaGJwYrhieGLAYrhicGJ4YsBigGLIYsBieGKAYshiiGLQYshigGKIYtBikGLYYtBiiGKQYthimGLgYthikGKYYuBioGLoYuBimGKgYuhioGKkYvRi+GL8YvxjAGMEYvxi+GMAYwRjCGMMYwRjAGMIYwxjEGMUYwxjCGMQYxRjGGMcYxRjEGMYYxxjIGMkYxxjGGMgYyRjKGMsYyRjIGMoYyxjMGM0YyxjKGMwYzRi8GM4YzRjMGLwYUBWrGL0YUBVKFasYvRitGL4YvRirGK0YvhivGMAYvhitGK8YwBixGMIYwBivGLEYwhizGMQYwhixGLMYxBi1GMYYxBizGLUYxhi3GMgYxhi1GLcYyBi5GMoYyBi3GLkYyhi7GMwYyhi5GLsYzBi7GLwYVhXPGNAY0BjRGNIY0BjPGNEY0hjTGNQY0hjRGNMY1BjVGNYY1BjTGNUY1hjXGNgY1hjVGNcY2BjZGNoY2BjXGNkY2hjbGNwY2hjZGNsY3BjdGN4Y3BjbGN0Y3hjfGOAY3hjdGN8Y4BjOGOEY4BjfGM4YVhW9GM8YVhVQFb0Yzxi/GNEYzxi9GL8Y0RjBGNMY0Ri/GMEY0xjDGNUY0xjBGMMY1RjFGNcY1RjDGMUY1xjHGNkY1xjFGMcY2RjJGNsY2RjHGMkY2xjLGN0Y2xjJGMsY3RjNGN8Y3RjLGM0Y3xjNGM4Y4hjjGOQY5BjlGOYY5BjjGOUY5hjnGOgY5hjlGOcY6BjpGOoY6BjnGOkY6hjrGOwY6hjpGOsY7BjtGO4Y7BjrGO0Y7hjvGPAY7hjtGO8Y8BjxGPIY8BjvGPEY8hjhGPMY8hjxGOEYXBXQGOIYXBVWFdAY4hjSGOMY4hjQGNIY4xjUGOUY4xjSGNQY5RjWGOcY5RjUGNYY5xjYGOkY5xjWGNgY6RjaGOsY6RjYGNoY6xjcGO0Y6xjaGNwY7RjeGO8Y7RjcGN4Y7xjgGPEY7xjeGOAY8RjgGOEYYhX0GPUY9Rj2GPcY9Rj0GPYY9xj4GPkY9xj2GPgY+Rj6GPsY+Rj4GPoY+xj8GP0Y+xj6GPwY/Rj+GP8Y/Rj8GP4Y/xgAGQEZ/xj+GAAZARkCGQMZARkAGQIZAxkEGQUZAxkCGQQZBRnzGAYZBRkEGfMYYhXiGPQYYhVcFeIY9BjkGPYY9BjiGOQY9hjmGPgY9hjkGOYY+BjoGPoY+BjmGOgY+hjqGPwY+hjoGOoY/BjsGP4Y/BjqGOwY/hjuGAAZ/hjsGO4YABnwGAIZABnuGPAYAhnyGAQZAhnwGPIYBBnyGPMYBxkIGQkZCRkKGQsZCRkIGQoZCxkMGQ0ZCxkKGQwZDRkOGQ8ZDRkMGQ4ZDxkQGREZDxkOGRAZERkSGRMZERkQGRIZExkUGRUZExkSGRQZFRkWGRcZFRkUGRYZFxkGGRgZFxkWGQYZaBX1GAcZaBViFfUYBxn3GAgZBxn1GPcYCBn5GAoZCBn3GPkYChn7GAwZChn5GPsYDBn9GA4ZDBn7GP0YDhn/GBAZDhn9GP8YEBkBGRIZEBn/GAEZEhkDGRQZEhkBGQMZFBkFGRYZFBkDGQUZFhkFGQYZGRkaGRsZGxkcGR0ZGxkaGRwZHRkeGR8ZHRkcGR4ZHxkgGSEZHxkeGSAZIRkiGSMZIRkgGSIZIxkkGSUZIxkiGSQZJRkmGScZJRkkGSYZJxkoGSkZJxkmGSgZKRkYGSoZKRkoGRgZbhUHGRkZbhVoFQcZGRkJGRoZGRkHGQkZGhkLGRwZGhkJGQsZHBkNGR4ZHBkLGQ0ZHhkPGSAZHhkNGQ8ZIBkRGSIZIBkPGREZIhkTGSQZIhkRGRMZJBkVGSYZJBkTGRUZJhkXGSgZJhkVGRcZKBkXGRgZhQMrGYYDhgMsGYcDhgMrGSwZhwMtGYgDhwMsGS0ZiAMuGYkDiAMtGS4ZiQMvGYoDiQMuGS8ZigMwGYsDigMvGTAZiwMxGYwDiwMwGTEZjAMyGY0DjAMxGTIZjQMqGYQDjQMyGSoZDAMZGYUDDANuFRkZhQMbGSsZhQMZGRsZKxkdGSwZKxkbGR0ZLBkfGS0ZLBkdGR8ZLRkhGS4ZLRkfGSEZLhkjGS8ZLhkhGSMZLxklGTAZLxkjGSUZMBknGTEZMBklGScZMRkpGTIZMRknGSkZMhkpGSoZMxk0GTUZMxk2GTQZNxk2GTMZNxk4GTYZORk4GTcZORk6GTgZOxk6GTkZOxk8GToZPRk8GTsZPRk+GTwZPxk+GT0ZPxlAGT4ZQRlAGT8ZQRlCGUAZQxlCGUEZQxlEGUIZRRlEGUMZRRlGGUQZRxlGGUUZRxlIGUYZSRlIGUcZSRlKGUgZSxlKGUkZSxlMGUoZTRlMGUsZTRlOGUwZTxlOGU0ZTxlQGU4ZURlQGU8ZURlSGVAZUxlSGVEZUxlUGVIZVRlUGVMZVRlWGVQZVxlWGVUZVxlYGVYZWRlYGVcZWRlaGVgZWxlaGVkZWxlcGVoZXRlcGVsZXhk1GV8ZXhlgGTUZYRlgGV4ZYRliGWAZYxliGWEZYxlkGWIZZRlkGWMZZRlmGWQZZxlmGWUZZxloGWYZaRloGWcZaRlqGWgZaxlqGWkZaxlsGWoZbRlsGWsZbRluGWwZbxluGW0ZbxlwGW4ZcRlwGW8ZcRlyGXAZcxlyGXEZcxl0GXIZdRl0GXMZdRl2GXQZdxl2GXUZdxl4GXYZeRl4GXcZeRl6GXgZexl6GXkZexl8GXoZfRl8GXsZfRl+GXwZfxl+GX0ZfxmAGX4ZgRmAGX8ZgRmCGYAZgxmCGYEZgxmEGYIZhRmEGYMZhRmGGYQZhxmGGYUZYBkzGTUZYhkzGWAZYhk3GTMZZBk3GWIZZBk5GTcZZhk5GWQZZhk7GTkZaBk7GWYZaBk9GTsZahk9GWgZahk/GT0ZbBk/GWoZbBlBGT8ZbhlBGWwZbhlDGUEZcBlDGW4ZcBlFGUMZchlFGXAZchlHGUUZdBlHGXIZdBlJGUcZdhlJGXQZdhlLGUkZeBlLGXYZeBlNGUsZehlNGXgZehlPGU0ZfBlPGXoZfBlRGU8ZfhlRGXwZfhlTGVEZgBlTGX4ZgBlVGVMZghlVGYAZghlXGVUZhBlXGYIZhBlZGVcZhhlZGYQZhhlbGVkZhxlbGYYZhxldGVsZiBlfGYkZiBleGV8ZihleGYgZihmLGV4ZjBmLGYoZjBmNGYsZjhmNGYwZjhmPGY0ZkBmPGY4ZkBmRGY8ZkhmRGZAZkhmTGZEZlBmTGZIZlBmVGZMZlhmVGZQZlhmXGZUZmBmXGZYZmBmZGZcZmhmZGZgZmhmbGZkZnBmbGZoZnBmdGZsZnhmdGZwZnhmfGZ0ZoBmfGZ4ZoBmhGZ8ZohmhGaAZohmjGaEZpBmjGaIZpBmlGaMZphmlGaQZphmnGaUZqBmnGaYZqBmpGacZqhmpGagZqhmrGakZrBmrGaoZrBmtGasZrhmtGawZrhmvGa0ZsBmvGa4ZixlhGV4ZjRlhGYsZjRljGWEZjxljGY0ZjxllGWMZkRllGY8ZkRlnGWUZkxlnGZEZkxlpGWcZlRlpGZMZlRlrGWkZlxlrGZUZlxltGWsZmRltGZcZmRlvGW0ZmxlvGZkZmxlxGW8ZnRlxGZsZnRlzGXEZnxlzGZ0Znxl1GXMZoRl1GZ8ZoRl3GXUZoxl3GaEZoxl5GXcZpRl5GaMZpRl7GXkZpxl7GaUZpxl9GXsZqRl9GacZqRl/GX0Zqxl/GakZqxmBGX8ZrRmBGasZrRmDGYEZrxmDGa0ZrxmFGYMZsBmFGa8ZsBmHGYUZsRmJGbIZsRmzGYkZtBmzGbEZtBm1GbMZthm1GbQZthm3GbUZuBm3GbYZuBm5GbcZuhm5GbgZuhm7GbkZvBm7GboZvBm9GbsZvhm9GbwZvhm/Gb0ZwBm/Gb4ZwBnBGb8ZwhnBGcAZwhnDGcEZxBnDGcIZxBnFGcMZxhnFGcQZxhnHGcUZyBnHGcYZyBnJGccZyhnJGcgZyhnLGckZzBnLGcoZzBnNGcsZzhnNGcwZzhnPGc0Z0BnPGc4Z0BnRGc8Z0hnRGdAZ0hnTGdEZ1BnTGdIZ1BnVGdMZ1hnVGdQZ1hnXGdUZ2BnXGdYZ2BnZGdcZ2hnZGdgZsxmIGYkZtRmIGbMZtRmKGYgZtxmKGbUZtxmMGYoZuRmMGbcZuRmOGYwZuxmOGbkZuxmQGY4ZvRmQGbsZvRmSGZAZvxmSGb0ZvxmUGZIZwRmUGb8ZwRmWGZQZwxmWGcEZwxmYGZYZxRmYGcMZxRmaGZgZxxmaGcUZxxmcGZoZyRmcGccZyRmeGZwZyxmeGckZyxmgGZ4ZzRmgGcsZzRmiGaAZzxmiGc0ZzxmkGaIZ0RmkGc8Z0RmmGaQZ0xmmGdEZ0xmoGaYZ1RmoGdMZ1RmqGagZ1xmqGdUZ1xmsGaoZ2RmsGdcZ2RmuGawZ2hmuGdkZ2hmwGa4Z2xmyGdwZ2xndGbIZ3hndGdsZ3hnfGd0Z4BnfGd4Z4BnhGd8Z4hnhGeAZ4hnjGeEZ5BnjGeIZ5BnlGeMZ5hnlGeQZ5hnnGeUZ6BnnGeYZ6BnpGecZ6hnpGegZ6hnrGekZ7BnrGeoZ7BntGesZ7hntGewZ7hnvGe0Z8BnvGe4Z8BnxGe8Z8hnxGfAZ8hnzGfEZ9BnzGfIZ9Bn1GfMZ9hn1GfQZ9hn3GfUZ+Bn3GfYZ+Bn5GfcZ+hn5GfgZ+hn7GfkZ/Bn7GfoZ/Bn9GfsZ/hn9GfwZ/hn/Gf0ZABr/Gf4ZABoBGv8ZAhoBGgAaAhoDGgEaBBoDGgIa3RmxGbIZ3xmxGd0Z3xm0GbEZ4Rm0Gd8Z4Rm2GbQZ4xm2GeEZ4xm4GbYZ5Rm4GeMZ5Rm6GbgZ5xm6GeUZ5xm8GboZ6Rm8GecZ6Rm+GbwZ6xm+GekZ6xnAGb4Z7RnAGesZ7RnCGcAZ7xnCGe0Z7xnEGcIZ8RnEGe8Z8RnGGcQZ8xnGGfEZ8xnIGcYZ9RnIGfMZ9RnKGcgZ9xnKGfUZ9xnMGcoZ+RnMGfcZ+RnOGcwZ+xnOGfkZ+xnQGc4Z/RnQGfsZ/RnSGdAZ/xnSGf0Z/xnUGdIZARrUGf8ZARrWGdQZAxrWGQEaAxrYGdYZBBrYGQMaBBraGdgZBRrcGQYaBRrbGdwZBxrbGQUaBxoIGtsZCRoIGgcaCRoKGggaCxoKGgkaCxoMGgoaDRoMGgsaDRoOGgwaDxoOGg0aDxoQGg4aERoQGg8aERoSGhAaExoSGhEaExoUGhIaFRoUGhMaFRoWGhQaFxoWGhUaFxoYGhYaGRoYGhcaGRoaGhgaGxoaGhkaGxocGhoaHRocGhsaHRoeGhwaHxoeGh0aHxogGh4aIRogGh8aIRoiGiAaIxoiGiEaIxokGiIaJRokGiMaJRomGiQaJxomGiUaJxooGiYaKRooGicaKRoqGigaKxoqGikaKxosGioaLRosGisaCBreGdsZChreGQgaChrgGd4ZDBrgGQoaDBriGeAZDhriGQwaDhrkGeIZEBrkGQ4aEBrmGeQZEhrmGRAaEhroGeYZFBroGRIaFBrqGegZFhrqGRQaFhrsGeoZGBrsGRYaGBruGewZGhruGRgaGhrwGe4ZHBrwGRoaHBryGfAZHhryGRwaHhr0GfIZIBr0GR4aIBr2GfQZIhr2GSAaIhr4GfYZJBr4GSIaJBr6GfgZJhr6GSQaJhr8GfoZKBr8GSYaKBr+GfwZKhr+GSgaKhoAGv4ZLBoAGioaLBoCGgAaLRoCGiwaLRoEGgIaLhoGGi8aLhoFGgYaMBoFGi4aMBoxGgUaMhoxGjAaMhozGjEaNBozGjIaNBo1GjMaNho1GjQaNho3GjUaOBo3GjYaOBo5GjcaOho5GjgaOho7GjkaPBo7GjoaPBo9GjsaPho9GjwaPho/Gj0aQBo/Gj4aQBpBGj8aQhpBGkAaQhpDGkEaRBpDGkIaRBpFGkMaRhpFGkQaRhpHGkUaSBpHGkYaSBpJGkcaShpJGkgaShpLGkkaTBpLGkoaTBpNGksaThpNGkwaThpPGk0aUBpPGk4aUBpRGk8aUhpRGlAaUhpTGlEaVBpTGlIaVBpVGlMaVhpVGlQaMRoHGgUaMxoHGjEaMxoJGgcaNRoJGjMaNRoLGgkaNxoLGjUaNxoNGgsaORoNGjcaORoPGg0aOxoPGjkaOxoRGg8aPRoRGjsaPRoTGhEaPxoTGj0aPxoVGhMaQRoVGj8aQRoXGhUaQxoXGkEaQxoZGhcaRRoZGkMaRRobGhkaRxobGkUaRxodGhsaSRodGkcaSRofGh0aSxofGkkaSxohGh8aTRohGksaTRojGiEaTxojGk0aTxolGiMaURolGk8aURonGiUaUxonGlEaUxopGicaVRopGlMaVRorGikaVhorGlUaVhotGisaVxovGlgaVxouGi8aWRouGlcaWRpaGi4aWxpaGlkaWxpcGloaXRpcGlsaXRpeGlwaXxpeGl0aXxpgGl4aYRpgGl8aYRpiGmAaYxpiGmEaYxpkGmIaZRpkGmMaZRpmGmQaZxpmGmUaZxpoGmYaaRpoGmcaaRpqGmgaaxpqGmkaaxpsGmoabRpsGmsabRpuGmwabxpuGm0abxpwGm4acRpwGm8acRpyGnAacxpyGnEacxp0GnIadRp0GnMadRp2GnQadxp2GnUadxp4GnYaeRp4GncaeRp6Gngaexp6Gnkaexp8GnoafRp8GnsafRp+Gnwafxp+Gn0aWhowGi4aXBowGloaXBoyGjAaXhoyGlwaXho0GjIaYBo0Gl4aYBo2GjQaYho2GmAaYho4GjYaZBo4GmIaZBo6GjgaZho6GmQaZho8GjoaaBo8GmYaaBo+Gjwaaho+GmgaahpAGj4abBpAGmoabBpCGkAabhpCGmwabhpEGkIacBpEGm4acBpGGkQachpGGnAachpIGkYadBpIGnIadBpKGkgadhpKGnQadhpMGkoaeBpMGnYaeBpOGkwaehpOGngaehpQGk4afBpQGnoafBpSGlAafhpSGnwafhpUGlIafxpUGn4afxpWGlQagBpYGoEagBqCGlgagxqCGoAagxqEGoIahRqEGoMahRqGGoQahxqGGoUahxqIGoYaiRqIGocaiRqKGogaixqKGokaixqMGooajRqMGosajRqOGowajxqOGo0ajxqQGo4akRqQGo8akRqSGpAakxqSGpEakxqUGpIalRqUGpMalRqWGpQalxqWGpUalxqYGpYamRqYGpcamRqaGpgamxqaGpkamxqcGpoanRqcGpsanRqeGpwanxqeGp0anxqgGp4aoRqgGp8aoRqiGqAaoxqiGqEaoxqkGqIapRqkGqMapRqmGqQapxqmGqUapxqoGqYaqRqoGqcaghpXGlgahBpXGoIahBpZGlcahhpZGoQahhpbGlkaiBpbGoYaiBpdGlsaihpdGogaihpfGl0ajBpfGooajBphGl8ajhphGowajhpjGmEakBpjGo4akBplGmMakhplGpAakhpnGmUalBpnGpIalBppGmcalhppGpQalhprGmkamBprGpYamBptGmsamhptGpgamhpvGm0anBpvGpoanBpxGm8anhpxGpwanhpzGnEaoBpzGp4aoBp1GnMaohp1GqAaohp3GnUapBp3GqIapBp5Gncaphp5GqQaphp7GnkaqBp7GqYaqBp9GnsaqRp9GqgaqRp/Gn0aqhqBGqsaqhqsGoEarRqsGqoarRquGqwarxquGq0arxqwGq4asRqwGq8asRqyGrAasxqyGrEasxq0GrIatRq0GrMatRq2GrQatxq2GrUatxq4GrYauRq4GrcauRq6Grgauxq6Grkauxq8GroavRq8GrsavRq+Grwavxq+Gr0avxrAGr4awRrAGr8awRrCGsAawxrCGsEawxrEGsIaxRrEGsMaxRrGGsQaxxrGGsUaxxrIGsYayRrIGscayRrKGsgayxrKGskayxrMGsoazRrMGssazRrOGswazxrOGs0azxrQGs4a0RrQGs8a0RrSGtAa0xrSGtEarBqAGoEarhqAGqwarhqDGoAasBqDGq4asBqFGoMashqFGrAashqHGoUatBqHGrIatBqJGocathqJGrQathqLGokauBqLGrYauBqNGosauhqNGrgauhqPGo0avBqPGroavBqRGo8avhqRGrwavhqTGpEawBqTGr4awBqVGpMawhqVGsAawhqXGpUaxBqXGsIaxBqZGpcaxhqZGsQaxhqbGpkayBqbGsYayBqdGpsayhqdGsgayhqfGp0azBqfGsoazBqhGp8azhqhGswazhqjGqEa0BqjGs4a0BqlGqMa0hqlGtAa0hqnGqUa0xqnGtIa0xqpGqca1BqrGtUa1BqqGqsa1hqqGtQa1hrXGqoa2BrXGtYa2BrZGtca2hrZGtga2hrbGtka3BrbGtoa3BrdGtsa3hrdGtwa3hrfGt0a4BrfGt4a4BrhGt8a4hrhGuAa4hrjGuEa5BrjGuIa5BrlGuMa5hrlGuQa5hrnGuUa6BrnGuYa6BrpGuca6hrpGuga6hrrGuka7BrrGuoa7BrtGusa7hrtGuwa7hrvGu0a8BrvGu4a8BrxGu8a8hrxGvAa8hrzGvEa9BrzGvIa9Br1GvMa9hr1GvQa9hr3GvUa+Br3GvYa+Br5Gvca+hr5Gvga+hr7Gvka/Br7Gvoa1xqtGqoa2RqtGtca2RqvGq0a2xqvGtka2xqxGq8a3RqxGtsa3RqzGrEa3xqzGt0a3xq1GrMa4Rq1Gt8a4Rq3GrUa4xq3GuEa4xq5Grca5Rq5GuMa5Rq7Grka5xq7GuUa5xq9Grsa6Rq9Guca6Rq/Gr0a6xq/Guka6xrBGr8a7RrBGusa7RrDGsEa7xrDGu0a7xrFGsMa8RrFGu8a8RrHGsUa8xrHGvEa8xrJGsca9RrJGvMa9RrLGska9xrLGvUa9xrNGssa+RrNGvca+RrPGs0a+xrPGvka+xrRGs8a/BrRGvsa/BrTGtEaHAPVGtMCHAP9GtUaHQP9GhwDHQP+Gv0aHgP+Gh0DHgP/Gv4aHwP/Gh4DHwMAG/8aIAMAGx8DIAMBGwAbIQMBGyADIQMCGwEbIgMCGyEDIgMDGwIbIwMDGyIDIwMEGwMbJAMEGyMDJAMFGwQbJQMFGyQDJQMGGwUbJgMGGyUDJgMHGwYbKAMHGyYDKAMIGwcbKgMIGygDKgMJGwgbLAMJGyoDLAMKGwkbLgMKGywDLgMLGwobMAMLGy4DMAMMGwsbMgMMGzADMgMNGwwbNAMNGzIDNAMOGw0bNgMOGzQDNgMPGw4bOAMPGzYDOAMQGw8bOQMQGzgD/RrUGtUa/hrUGv0a/hrWGtQa/xrWGv4a/xrYGtYaABvYGv8aABvaGtgaARvaGgAbARvcGtoaAhvcGgEbAhveGtwaAxveGgIbAxvgGt4aBBvgGgMbBBviGuAaBRviGgQbBRvkGuIaBhvkGgUbBhvmGuQaBxvmGgYbBxvoGuYaCBvoGgcbCBvqGugaCRvqGggbCRvsGuoaChvsGgkbChvuGuwaCxvuGgobCxvwGu4aDBvwGgsbDBvyGvAaDRvyGgwbDRv0GvIaDhv0Gg0bDhv2GvQaDxv2Gg4bDxv4GvYaEBv4Gg8bEBv6GvgaOQP6GhAbOQP8GvoaERsSGxMbERsUGxIbFRsTGxYbFRsRGxMbFxsWGxgbFxsVGxYbGRsYGxobGRsXGxgbGxsaGxwbGxsZGxobHRscGx4bHRsbGxwbHxseGyAbHxsdGx4bIRsgGyIbIRsfGyAbIxshGyIbIxsiGyQbJRskGyYbJRsmG4MDJRsjGyQbJRuDA5ADJxsoGxQbJxsUGxEbKRsRGxUbKRsnGxEbKhsVGxcbKhspGxUbKxsXGxkbKxsqGxcbLBsZGxsbLBsrGxkbLRsbGx0bLRssGxsbLhsdGx8bLhstGx0bLxsuGx8bLxsfGyEbMBshGyMbMBsvGyEbMRuQA5EDMRswGyMbMRslG5ADMRsjGyUbMhszGygbMhsoGycbNBsyGycbNBsnGykbNRs0GykbNRspGyobNhs1GyobNhsqGysbNxsrGywbNxs2GysbOBssGy0bOBs3GywbORstGy4bORs4Gy0bOhsuGy8bOhs5Gy4bOxsvGzAbOxs6Gy8bPBs7GzAbPBuRA48DPBswGzEbPBsxG5EDPRs+GzMbPRszGzIbPxsyGzQbPxs9GzIbQBs0GzUbQBs/GzQbQRs1GzYbQRtAGzUbQhtBGzYbQhs2GzcbQxs3GzgbQxtCGzcbRBtDGzgbRBs4GzkbRRs5GzobRRtEGzkbRhs6GzsbRhtFGzobRxuPA5YDRxs8G48DRxs7GzwbRxtGGzsbSBtJGz4bSBs+Gz0bShs9Gz8bShtIGz0bSxtKGz8bSxs/G0AbTBtLG0AbTBtAG0EbTRtMG0EbTRtBG0IbThtNG0IbThtCG0MbTxtOG0MbTxtDG0QbUBtPG0QbUBtEG0UbURtFG0YbURtQG0UbUhtGG0cbUhtRG0YbUhuWA5UDUhtHG5YDUxtUG0kbUxtJG0gbVRtTG0gbVRtIG0obVhtKG0sbVhtVG0obVxtLG0wbVxtWG0sbWBtMG00bWBtXG0wbWRtNG04bWRtYG00bWhtOG08bWhtZG04bWxtPG1AbWxtaG08bXBtQG1EbXBtbG1AbXRtcG1EbXRtSG5UDXRuVA5cDXRtRG1IbXhtUG1MbXhtfG1QbYBtTG1UbYBteG1MbYRtVG1YbYRtgG1UbYhtWG1cbYhthG1YbYxtXG1gbYxtiG1cbZBtYG1kbZBtjG1gbZRtZG1obZRtkG1kbZhtlG1obZhtaG1sbZxtcG10bZxtbG1wbZxtmG1sbaBuXA5IDaBtdG5cDaBtnG10baRtqG18baRtfG14baRteG2AbaxtpG2AbbBtgG2EbbBthG2IbbBtrG2AbbRtsG2IbbhtiG2MbbhtjG2QbbhttG2IbbxtuG2QbcBtvG2QbcBtkG2UbcRtwG2UbcRtlG2YbchtxG2YbchtmG2cbchtnG2gbcxtyG2gbcxuSA5QDcxtoG5IDdBt1G2obdBtqG2kbdht0G2kbdhtpG2sbdxtrG2wbdxt2G2sbeBt3G2wbeBtsG20beRt4G20beRttG24behtuG28beht5G24bextvG3Abext6G28bfBtwG3EbfBt7G3AbfRtxG3IbfRt8G3EbfhtyG3MbfhtzG5QDfhuUA5MDfht9G3IbfxuAG3Ubfxt6GIAbfxt7GHoYfxt1G3QbgRt/G3QbgRuNGHsYgRt7GH8bgRt0G3YbghuBG3YbghupGI0Yght2G3cbghuNGIEbgxu8GKkYgxt3G3gbgxt4G3kbgxupGIIbgxuCG3cbhBuDG3kbhBvOGLwYhBu8GIMbhRuEG3kbhRt5G3obhRvOGIQbhRvhGM4YhRt6G3sbhhvzGOEYhhvhGIUbhhuFG3sbhxsGGfMYhxt7G3wbhxvzGIYbhxuGG3sbiBsGGYcbiBsYGQYZiBt8G30biBuHG3wbiRsqGRgZiRuEAyoZiRuTA44DiRuOA4QDiRsYGYgbiRt+G5MDiRt9G34biRuIG30bihuLG4wbjRtdGYcZjRuOG10ZjxuHGbAZjxuNG4cZkBuwGdoZkBuPG7AZkRvaGQQakRuQG9oZkhsEGi0akhuRGwQakxstGlYakxuSGy0alBtWGn8alBuTG1YalRt/GqkalRuUG38alhuVG6kalhupGtMalxvTGvwalxv8GjkDlxuWG9Malxs5A0kDmBuZG44bmBuOG40bmhuNG48bmhuYG40bmxuPG5AbmxuaG48bnBuQG5EbnBubG5AbnRuRG5IbnRucG5EbnhuSG5MbnhudG5IbnxuTG5QbnxueG5MboBufG5QboBuUG5UboRuVG5YboRugG5UbohtJA0gDohuhG5YbohuXG0kDohuWG5cboxukG5kboxuZG5gbpRujG5gbpRuYG5obphulG5obphuaG5sbpxumG5sbpxubG5wbqBucG50bqBunG5wbqRudG54bqRuoG50bqhueG58bqhupG54bqxufG6AbqxuqG58brBugG6EbrBurG6AbrRusG6EbrRtIA0oDrRuhG6IbrRuiG0gDrhuvG6QbrhukG6MbsBujG6UbsBuuG6MbsRulG6YbsRuwG6UbshumG6cbshuxG6YbsxuyG6cbsxunG6gbtBuoG6kbtBuzG6gbtRu0G6kbtRupG6obthuqG6sbthu1G6obtxurG6wbtxu2G6sbuBtKA0sDuButG0oDuBusG60buBu3G6wbuRu6G68buRuvG64buxuuG7Abuxu5G64bvBu7G7AbvBuwG7EbvRu8G7EbvRuxG7Ibvhu9G7IbvhuyG7Mbvxu+G7MbvxuzG7QbwBu/G7QbwBu0G7UbwRvAG7UbwRu1G7Ybwhu2G7cbwhvBG7Ybwxu3G7gbwxvCG7cbwxtLA0cDwxtHA00Dwxu4G0sDxBvFG7obxBvGG8UbxBu6G7kbxxvEG7kbxxu5G7sbyBvHG7sbyBu7G7wbyRvIG7wbyRu8G70byhu9G74byhvJG70byxu+G78byxvKG74bzBu/G8AbzBvLG78bzRvMG8AbzRvAG8EbzhvBG8IbzhvNG8EbzxvDG00DzxvOG8IbzxvCG8Mb0BvEG8cb0BvGG8Qb0RvQG8cb0hvRG8cb0hvHG8gb0xvIG8kb0xvJG8ob0xvSG8gb1BvTG8ob1RvKG8sb1RvUG8ob1hvLG8wb1hvVG8sb1xvMG80b1xvWG8wb2BvNG84b2BvXG80b2RtNA0wD2RvPG00D2RvYG84b2RvOG88b2hvbG8Yb2hvGG9Ab3BvQG9Eb3BvaG9Ab3RvRG9Ib3RvcG9Eb3hvSG9Mb3hvdG9Ib3xvTG9Qb3xveG9Mb4BvfG9Qb4BvUG9Ub4RvgG9Ub4RvVG9Yb4hvhG9Yb4hvWG9cb4hvXG9gb4xviG9gb4xvYG9kb5BvjG9kb5BtMA08D5BvZG0wD5RvmG9sb5RvbG9ob5xvlG9ob5xvaG9wb6BvdG94b6BvnG9wb6BvcG90b6RveG98b6RvoG94b6hvpG98b6xvfG+Ab6xvqG98b7BvrG+Ab7BvgG+Eb7RvhG+Ib7RvsG+Eb7hviG+Mb7hvtG+Ib7xvkG08D7xtPA04D7xtOA1AD7xvuG+Mb7xvjG+Qb8BuKG4wb8BuMG+Yb8BvmG+Ub8BvxG4ob8hvwG+Ub8hvxG/Ab8hvlG+cb8hvnG+gb8xvyG+gb8xvxG/Ib8xv0G/Eb8xv1G/Qb9hv1G/Mb9hvoG+kb9hvzG+gb9xv1G/Yb9xv4G/Ub9xvpG+ob9xv2G+kb+Rv6G/gb+RvqG+sb+RvrG+wb+Rv4G/cb+Rv3G+ob+xv6G/kb+xv8G/ob+xv5G+wb/Rv+G/wb/RvsG+0b/RvtG+4b/Rv8G/sb/Rv7G+wb/xsAHP4b/xvuG+8b/xv+G/0b/xv9G+4bARwCHAAcARxRAwIcARxQA1EDARzvG1ADARwAHP8bARz/G+8bExuLG4obExsSG4sbFhuKG/EbFhsTG4obGBvxG/QbGBsWG/EbGhv0G/UbGhsYG/QbHBv1G/gbHBsaG/UbHhv4G/obHhv6G/wbHhscG/gbIBseG/wbIhv8G/4bIhsgG/wbJBv+GwAcJBsAHAIcJBsiG/4bJhskGwIcgwMCHFEDgwMmGwIcxgLFAgMcBBwFHAYcBBwGHAccCBwJHAUcCBwFHAQcChwLHAkcChwJHAgcDBwNHAscDBwLHAocDhwPHA0cDhwNHAwcEBwRHA8cEBwPHA4cEhwTHBEcEhwRHBAcFBwVHBMcFBwTHBIcFhwXHBUcFhwVHBQcGBwDHBccGBzGAgMcGBwOA8YCGBwXHBYcGRwHHBocGRwEHAccGxwIHAQcGxwEHBkcHBwIHBscHBwKHAgcHRwKHBwcHRwMHAocHhwMHB0cHhwOHAwcHxwQHA4cHxwOHB4cIBwSHBAcIBwQHB8cIRwSHCAcIRwUHBIcIhwUHCEcIhwWHBQcIxwYHBYcIxwOAxgcIxwPAw4DIxwWHCIcJBwaHCUcJBwZHBocJhwbHBkcJhwZHCQcJxwbHCYcJxwcHBscKBwdHBwcKBwcHCccKRwdHCgcKRweHB0cKhwfHB4cKhweHCkcKxwfHCocKxwgHB8cLBwgHCscLBwhHCAcLRwhHCwcLRwiHCEcLhwjHCIcLhwiHC0cLhwPAyMcLhwQAw8DLxwlHDAcLxwkHCUcMRwmHCQcMRwkHC8cMhwnHCYcMhwmHDEcMxwnHDIcMxwoHCccNBwpHCgcNBwoHDMcNRwpHDQcNRwqHCkcNhwrHCocNhwqHDUcNxwrHDYcNxwsHCscOBwtHCwcOBwsHDccORwtHDgcORwQAy4cORwRAxADORwuHC0cOhwwHDscOhwvHDAcPBwxHC8cPBwvHDocPRwxHDwcPRwyHDEcPhwyHD0cPhwzHDIcPxwzHD4cPxw0HDMcQBw0HD8cQBw1HDQcQRw1HEAcQRw2HDUcQhw2HEEcQhw3HDYcQxw4HDccQxw3HEIcRBw5HDgcRBwRAzkcRBw4HEMcRBwSAxEDRRw7HEYcRRw6HDscRxw8HDocRxw6HEUcSBw9HDwcSBw8HEccSRw+HD0cSRw9HEgcShw/HD4cShw+HEkcSxxAHD8cSxw/HEocTBxBHEAcTBxAHEscTRxCHEEcTRxBHEwcTRxDHEIcThxDHE0cTxxDHE4cTxxEHEMcTxwSA0QcTxwTAxIDUBxGHFEcUBxFHEYcUhxHHEUcUhxFHFAcUxxIHEccUxxHHFIcVBxJHEgcVBxIHFMcVRxKHEkcVRxJHFQcVhxKHFUcVhxLHEocVxxMHEscVxxLHFYcWBxNHEwcWBxMHFccWRxNHFgcWRxOHE0cWhxOHFkcWhy+AhMDWhxPHE4cWhwTA08cWxxRHFwcWxxSHFAcWxxQHFEcXRxSHFscXhxSHF0cXhxTHFIcXhxUHFMcXxxUHF4cYBxUHF8cYBxVHFQcYRxVHGAcYRxWHFUcYhxXHFYcYhxWHGEcYxxYHFccYxxXHGIcZBxYHGMcZBxZHFgcZRxaHFkcZRy+AlocZRxZHGQcZRy9Ar4CZRy8Ar0CZhxcHGccZhxbHFwcaBxbHGYcaBxdHFscaRxdHGgcaRxeHF0cahxeHGkcahxfHF4caxxgHF8caxxfHGocbBxhHGAcbBxgHGscbRxiHGEcbRxhHGwcbhxjHGIcbhxiHG0cbhxkHGMcbxxkHG4ccBxlHGQccBy8AmUccBxkHG8ccRxnHHIccRxoHGYccRxmHGcccxxoHHEcdBxpHGgcdBxoHHMcdRxqHGkcdRxpHHQcdhxrHGocdhxqHHUcdxxsHGscdxxrHHYceBxtHGwceBxsHHcceRxuHG0ceRxtHHgcehxvHG4cehxwHG8cehxuHHkcexy8AnAcexy2ArwCexxwHHocfBxyHH0cfBxxHHIcfhxzHHEcfhxxHHwcfxxzHH4cfxx0HHMcgBx0HH8cgBx1HHQcgRx1HIAcgRx2HHUcghx2HIEcghx3HHYcghx4HHccgxx4HIIchBx4HIMchBx5HHgchRx5HIQchRx6HHkchhx7HHochhx6HIUchhy3ArYChhy2Anschxx9HIgchxx8HH0ciRx+HHwciRx8HIccihx/HH4cihx+HIkcixyAHH8cixx/HIocjByBHIAcjByAHIscjRyCHIEcjRyBHIwcjhyDHIIcjhyCHI0cjxyEHIMcjxyDHI4ckByEHI8ckByFHIQckRy3AoYckRyFHJAckRy4ArcCkRyGHIUckhyIHJMckhyHHIgclByJHIcclByHHJIclRyJHJQclRyKHIkclhyLHIoclhyKHJUclxyMHIsclxyLHJYcmByNHIwcmByOHI0cmByMHJccmRyOHJgcmhyPHI4cmhyOHJkcmxyQHI8cmxyPHJocnByRHJAcnBy4ApEcnBy5ArgCnByQHJscnRyTHJ4cnRySHJMcnxyUHJIcnxyVHJQcnxySHJ0coByVHJ8coRyWHJUcoRyVHKAcohyXHJYcohyWHKEcoxyYHJccoxyXHKIcpByYHKMcpByZHJgcpRyZHKQcpRyaHJkcphyaHKUcphybHJocpxybHKYcpxysArkCpxyrAqwCpxy5ApwcpxycHJscqByeHKkcqBydHJ4cqhydHKgcqhyfHJ0cqxygHJ8cqxyfHKocrByhHKAcrBygHKscrRyhHKwcrRyiHKEcrhyjHKIcrhyiHK0crxyjHK4crxykHKMcsBykHK8csBylHKQcsRymHKUcsRylHLAcshyrAqccshynHKYcshymHLEcsxypHLQcsxyoHKkctRyrHKoctRyoHLMctRyqHKgcthyrHLUctxyrHLYctxysHKscuBysHLccuBytHKwcuRyuHK0cuRyvHK4cuRytHLgcuhyvHLkcuxywHK8cuxyvHLocvByxHLAcvBywHLscvRyrArIcvRyyHLEcvRyxHLwcvRymAqsCvhyzHLQcvhy0HL8cwByzHL4cwBy1HLMcwRy2HLUcwRy1HMAcwhy2HMEcwhy3HLYcwxy4HLccwxy3HMIcxBy5HLgcxBy4HMMcxRy6HLkcxRy5HMQcxhy7HLocxhy6HMUcxxy8HLscxxy7HMYcyBy8HMccyBy9HLwcyBymAr0cyBynAqYCyRy/HMocyRy+HL8cyxy+HMkcyxzAHL4czBzBHMAczBzAHMsczRzCHMEczRzBHMwczhzCHM0czhzDHMIczxzDHM4czxzEHMMc0BzEHM8c0BzFHMQc0RzGHMUc0RzFHNAc0hzHHMYc0hzGHNEc0xzIHMcc0xynAsgc0xzHHNIc0xyoAqcC0xypAqgC1BzKHNUc1BzJHMoc1hzMHMsc1hzJHNQc1hzLHMkc1xzMHNYc2BzMHNcc2BzNHMwc2RzOHM0c2RzPHM4c2RzNHNgc2hzPHNkc2xzQHM8c2xzPHNoc3BzRHNAc3BzQHNsc3RzSHNEc3RzRHNwc3hzTHNIc3hypAtMc3hzSHN0c3xzVHOAc3xzUHNUc4RzWHNQc4RzUHN8c4hzXHNYc4hzWHOEc4xzYHNcc4xzXHOIc5BzZHNgc5BzYHOMc5RzaHNkc5RzZHOQc5hzbHNoc5hzaHOUc5xzcHNsc5xzbHOYc6BzdHNwc6BzcHOcc6RypAt4c6RzeHN0c6RyqAqkC6RzdHOgc6hzfHOAc6hzgHOsc7BzhHN8c7BzfHOoc7RziHOEc7RzhHOwc7hziHO0c7hzjHOIc7hzkHOMc7xzkHO4c8BzlHOQc8BzkHO8c8RzlHPAc8RzmHOUc8RznHOYc8hznHPEc8xznHPIc8xzoHOcc9BzoHPMc9ByhAqoC9ByqAukc9BzpHOgc9RzqHOsc9RzrHPYc9Rz2HPcc+BzsHOoc+BzqHPUc+RztHOwc+RzsHPgc+hzuHO0c+hzvHO4c+hztHPkc+xzvHPoc/BzwHO8c/BzvHPsc/RzxHPAc/RzwHPwc/hzyHPEc/hzxHP0c/xzzHPIc/xz0HPMc/xzyHP4cAB2fAqECAB2dAp8CAB30HP8cAB2hAvQcAR31HPccAh31HAEdAh34HPUcAx35HPgcAx34HAIdBB36HPkcBB35HAMdBR36HAQdBR37HPocBh38HPscBh37HAUdBx39HPwcBx3+HP0cBx38HAYdCB3+HAcdCR3/HP4cCR3+HAgdCh2dAgAdCh0AHf8cCh3/HAkdCh2bAp0CCx0BHfccCx33HAwdDR0CHQEdDR0BHQsdDh0DHQIdDh0CHQ0dDx0FHQQdDx0EHQMdDx0DHQ4dEB0FHQ8dEB0GHQUdER0GHRAdEh0HHQYdEh0GHREdEx0IHQcdEx0HHRIdFB0IHRMdFB0JHQgdFB0KHQkdFR0KHRQdFR2bAgodFh0LHQwdFh0MHRcdFh0NHQsdGB0NHRYdGR0PHQ4dGR0NHRgdGR0OHQ0dGh0PHRkdGh0QHQ8dGx0QHRodHB0RHRAdHB0QHRsdHR0RHRwdHR0SHREdHR0THRIdHh0THR0dHx0UHRMdHx0VHRQdHx0THR4dIB0VHR8dIB2bAhUdIB2YApsCIR0WHRcdIR0XHSIdIx0YHRYdIx0WHSEdJB0ZHRgdJB0YHSMdJR0aHRkdJR0ZHSQdJh0bHRodJh0aHSUdJx0cHRsdJx0bHSYdKB0dHRwdKB0eHR0dKB0cHScdKR0eHSgdKh0fHR4dKh0eHSkdKx0gHR8dKx2YAiAdKx0fHSodKx2ZApgCKx2aApkCLB0iHS0dLB0tHS4dLB0hHSIdLx0jHSEdLx0hHSwdMB0kHSMdMB0jHS8dMR0lHSQdMR0mHSUdMR0kHTAdMh0mHTEdMx0nHSYdMx0mHTIdNB0oHScdNB0pHSgdNB0nHTMdNR0pHTQdNh0pHTUdNh0qHSkdNh0rHSodNx0rHTYdNx2aAisdOB0sHS4dOB0uHTkdOh0vHSwdOh0wHS8dOh0sHTgdOx0wHTodPB0xHTAdPB0yHTEdPB0wHTsdPR0yHTwdPh0yHT0dPh0zHTIdPh00HTMdPx00HT4dPx01HTQdQB01HT8dQR03HTYdQR01HUAdQR02HTUdQh03HUEdQh2aAjcdQh2cApoCQx05HUQdQx04HTkdRR04HUMdRR06HTgdRh06HUUdRh07HTodRx08HTsdRx07HUYdSB09HTwdSB08HUcdSR0+HT0dSR09HUgdSh0+HUkdSh0/HT4dSx1AHT8dSx0/HUodTB1BHUAdTB1AHUsdTR1CHUEdTR1BHUwdTR2cAkIdTR2eApwCTh1DHUQdTx1GHUUdTx1FHUMdTx1DHU4dUB1GHU8dUR1HHUYdUR1IHUcdUR1GHVAdUh1JHUgdUh1IHVEdUx1JHVIdVB1KHUkdVB1JHVMdVR1LHUodVR1MHUsdVR1KHVQdVh1MHVUdVx1NHUwdVx1MHVYdVx2eAk0dVx2gAp4CWB1EHVkdWB1OHUQdWh1QHU8dWh1OHVgdWh1PHU4dWx1QHVodXB1QHVsdXB1RHVAdXB1SHVEdXR1SHVwdXR1THVIdXh1THV0dXx1THV4dXx1UHVMdXx1VHVQdYB1VHV8dYB1WHVUdYR1WHWAdYh1WHWEdYh1XHVYdYh2iAqACYh2gAlcdYx1ZHWQdYx1aHVgdYx1YHVkdZR1aHWMdZh1bHVodZh1aHWUdZx1bHWYdZx1cHVsdaB1cHWcdaB1dHVwdaR1eHV0daR1dHWgdah1fHV4dah1gHV8dah1eHWkdax1gHWodbB1gHWsdbB1hHWAdbR1iHWEdbR2iAmIdbR1hHWwdbR2jAqICbh1kHW8dbh1lHWMdbh1jHWQdcB1lHW4dcR1mHWUdcR1nHWYdcR1lHXAdch1nHXEdcx1oHWcdcx1nHXIdcx1pHWgddB1pHXMddR1qHWkddR1pHXQddh1rHWoddh1qHXUddx1sHWsddx1rHXYddx1tHWwdeB2jAm0deB1tHXcdeB2kAqMCeR1vHXodeR1wHW4deR1uHW8dex1wHXkdfB1xHXAdfB1wHXsdfR1zHXIdfR1yHXEdfR1xHXwdfh10HXMdfh1zHX0dfx10HX4dgB11HXQdgB12HXUdgB10HX8dgR12HYAdgh13HXYdgh12HYEdgx13HYIdgx14HXcdgx2kAngdgx2lAqQChB16HYUdhB15HXodhh15HYQdhh17HXkdhx18HXsdhx17HYYdiB18HYcdiB19HXwdiB1+HX0diR1+HYgdih1/HX4dih1+HYkdix2AHX8dix1/HYodjB2AHYsdjB2BHYAdjR2CHYEdjR2BHYwdjh2DHYIdjh2lAoMdjh2CHY0djh3AAqUCjx2FHZAdjx2EHYUdkR2GHYQdkR2EHY8dkh2GHZEdkh2HHYYdkx2IHYcdkx2HHZIdlB2JHYgdlB2IHZMdlR2KHYkdlR2JHZQdlh2MHYsdlh2LHYodlh2KHZUdlx2MHZYdmB2NHYwdmB2MHZcdmR2OHY0dmR3AAo4dmR2NHZgdmR3BAsACmh2PHZAdmh2QHZsdnB2RHY8dnB2PHZodnR2SHZEdnR2RHZwdnh2THZIdnh2SHZ0dnx2UHZMdnx2VHZQdnx2THZ4doB2VHZ8doR2WHZUdoR2VHaAdoh2XHZYdoh2WHaEdox2XHaIdox2YHZcdpB2ZHZgdpB3BApkdpB2YHaMdpB3CAsECpR2aHZsdpR2bHaYdpR2cHZodpx2cHaUdqB2dHZwdqB2cHacdqR2dHagdqR2eHZ0dqR2fHZ4dqh2fHakdqh2gHZ8dqx2gHaodrB2gHasdrB2hHaAdrB2iHaEdrR2iHawdrh2iHa0drh2jHaIdrx3DAsICrx3EAsMCrx2kHaMdrx2jHa4drx3CAqQdsB2mHbEdsB2lHaYdsh2nHaUdsh2lHbAdsx2oHacdsx2nHbIdtB2pHagdtB2oHbMdtR2qHakdtR2pHbQdth2rHaodth2qHbUdtx2sHasdtx2rHbYduB2tHawduB2sHbcduR2uHa0duR2tHbgduh3FAsQCuh2uHbkduh2vHa4duh3EAq8dux2wHbEdux2xHbwdux28HQYcux0GHAUcvR2yHbAdvR2wHbsdvR2zHbIdvR0FHAkcvR0JHAscvR27HQUcvh2zHb0dvh29HQscvx20HbMdvx0LHA0cvx2zHb4dvx2+HQscwB22HbUdwB2/HQ0cwB21HbQdwB0NHA8cwB20Hb8dwR0PHBEcwR3AHQ8cwR22HcAdwh23HbYdwh0RHBMcwh22HcEdwh3BHREcwx23HcIdwx24Hbcdwx0THBUcwx3CHRMcxB25HbgdxB0VHBccxB24HcMdxB3DHRUcxR0DHMUCxR3FArodxR26HbkdxR0XHAMcxR25HcQdxR3EHRccxh3IBDQZxh3GBMgExx3GBMYdxx3KBMYEyB3KBMcdyB3MBMoEyR3MBMgdyR3OBMwEyh3OBMkdyh3QBM4Eyx3QBModyx3SBNAEzB3SBMsdzB3UBNIEzR3UBMwdzR3WBNQEzh3WBM0dzh3YBNYEzx3YBM4dzx3aBNgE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"];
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
 const Bs=runScrew(.75,.75),Bseat=[earNear-1.9,earY,earZ],bladeNutSeat=earFar;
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
 return {parts,interfaces:{P,frontP,frontA,rodR,rodLine:rodPoint(-296),rollers:rearRockerRollCenters,earP,bladePlaneX:[earNear-1.9,earNear+2.65],ballCenters:[f,r],bladeSuggestedPhase:52}};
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
