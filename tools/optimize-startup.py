"""Geometry-preserving startup optimizations: avoid redundant normal and
temporary triangle allocation, and calculate mesh bounds on demand."""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
sub("function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=unit(cross(sub(b,a),sub(c,a)));for(const [p,q] of [[a,na||n],[b,nb||n],[c,nc||n]])buf.push(...p,...q,...col)}",
"function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=na&&nb&&nc?null:unit(cross(sub(b,a),sub(c,a)));na=na||n;nb=nb||n;nc=nc||n;buf.push(a[0],a[1],a[2],na[0],na[1],na[2],col[0],col[1],col[2],b[0],b[1],b[2],nb[0],nb[1],nb[2],col[0],col[1],col[2],c[0],c[1],c[2],nc[0],nc[1],nc[2],col[0],col[1],col[2])}")
sub("""  const P=[buf.slice(i,i+9),buf.slice(i+9,i+18),buf.slice(i+18,i+27)],
   x=P.map(p=>p[0]),y=P.map(p=>p[1]),z=P.map(p=>p[2]);
  if(Math.max(...x)<cx-rad||Math.min(...x)>cx+rad||Math.max(...y)<cy-rad||Math.min(...y)>cy+rad||Math.max(...z)<z0||Math.min(...z)>z1){out.push(...P.flat());continue}""","""  const ax=buf[i],bx=buf[i+9],cxv=buf[i+18],ay=buf[i+1],by=buf[i+10],cyv=buf[i+19],az=buf[i+2],bz=buf[i+11],cz=buf[i+20];
  if(Math.max(ax,bx,cxv)<cx-rad||Math.min(ax,bx,cxv)>cx+rad||Math.max(ay,by,cyv)<cy-rad||Math.min(ay,by,cyv)>cy+rad||Math.max(az,bz,cz)<z0||Math.min(az,bz,cz)>z1){for(let k=i;k<i+27;k++)out.push(buf[k]);continue}
  const P=[buf.slice(i,i+9),buf.slice(i+9,i+18),buf.slice(i+18,i+27)];""")
sub("""  const a=mesh.slice(i,i+9),b=mesh.slice(i+9,i+18),c=mesh.slice(i+18,i+27),
   minx=Math.min(a[0],b[0],c[0]),maxx=Math.max(a[0],b[0],c[0]),minz=Math.min(a[2],b[2],c[2]),maxz=Math.max(a[2],b[2],c[2]);
  if(maxx<cx-r||minx>cx+r||maxz<cz-r||minz>cz+r){for(let k=i;k<i+27;k++)out.push(mesh[k]);continue}""","""  const minx=Math.min(mesh[i],mesh[i+9],mesh[i+18]),maxx=Math.max(mesh[i],mesh[i+9],mesh[i+18]),minz=Math.min(mesh[i+2],mesh[i+11],mesh[i+20]),maxz=Math.max(mesh[i+2],mesh[i+11],mesh[i+20]);
  if(maxx<cx-r||minx>cx+r||maxz<cz-r||minz>cz+r){for(let k=i;k<i+27;k++)out.push(mesh[k]);continue}
  const a=mesh.slice(i,i+9),b=mesh.slice(i+9,i+18),c=mesh.slice(i+18,i+27);""")
sub("const mesh=data=>({b:gl.createBuffer(),count:data.length/9,bounds:meshBounds(data),source:data,loaded:false});",
"const mesh=data=>{let bounds;return {b:gl.createBuffer(),count:data.length/9,get bounds(){return bounds||(bounds=meshBounds(data))},set bounds(v){bounds=v},source:data,loaded:false}};")
p.write_text(s)
