// Regenerate every catalogue thumbnail from the actual viewer draw calls.
// Usage from repo root: node tools/generate-3d-previews.cjs
// Requires Node.js, g++, and Python 3 with Pillow.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path'),os=require('os'),cp=require('child_process');
const rootDir=path.resolve(process.argv[2]||process.cwd()),source=fs.existsSync(path.join(rootDir,'js/models-3d.js'))?path.join(rootDir,'js/models-3d.js'):path.join(rootDir,'models-3d.js'),catalogPath=fs.existsSync(path.join(rootDir,'pages/manuals.html'))?path.join(rootDir,'pages/manuals.html'):path.join(rootDir,'manuals.html'),output=fs.existsSync(path.join(rootDir,'assets'))?path.join(rootDir,'assets/models3d-preview.webp'):path.join(rootDir,'models3d-preview.webp');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'smb3d-preview-'));
process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.events={};this.attributes={};this.style={};this.value='';this.isConnected=true;this.clientWidth=900;this.clientHeight=650;const active=new Set();this.classList={toggle:(c,on)=>on?active.add(c):active.delete(c),contains:c=>active.has(c)}}
 append(...xs){for(const x of xs){x.parent=this;this.children.push(x)}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
 replaceChildren(...xs){this.children=[];this.append(...xs)}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 emit(k,more={}){for(const f of this.events[k]??[])f({target:this,preventDefault(){},...more})}
 setPointerCapture(){}
 getContext(){return gl}
}
const meshData=new Map();let draws=[],offset=0,offset3=[0,0,0],partScale=[1,1,1],partCenter=[0,0,0],partAxis=[0,-1,0],partPivot=[0,0,0],scale=0,rotation=null,partAngle=0,nextBuffer=0,buffer=null;const gl={
 VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,COLOR_BUFFER_BIT:8,DEPTH_BUFFER_BIT:16,DEPTH_TEST:17,CULL_FACE:18,FLOAT:19,TRIANGLES:20,
 createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,useProgram(){},getAttribLocation:(_,k)=>k,getUniformLocation:(_,k)=>k,createBuffer:()=>++nextBuffer,bindBuffer:(_,b)=>{buffer=b},bufferData(_,a){meshData.set(buffer,a)},viewport(){},clearColor(){},clear(){draws=[]},enable(){},disable(){},uniformMatrix3fv:(_,__,r)=>rotation=Array.from(r),uniform1f:(k,v)=>{if(k==='scale')scale=v;if(k==='partAngle')partAngle=v},uniform3f:(k,x,y,z)=>{if(k==='offset'){offset=y;offset3=[x,y,z]}if(k==='partScale')partScale=[x,y,z];if(k==='partCenter')partCenter=[x,y,z];if(k==='partAxis')partAxis=[x,y,z];if(k==='partPivot')partPivot=[x,y,z]},enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays:(_,__,n)=>draws.push({buffer,offset,offset3:[...offset3],n,partAngle,partScale:[...partScale],partCenter:[...partCenter],partAxis:[...partAxis],partPivot:[...partPivot]}),deleteBuffer(){},deleteProgram(){},deleteShader(){}
};let raf=[],events={};
const ctx={document:{createElement:t=>new Element(t)},window:{devicePixelRatio:1,addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:f=>{raf.push(f);return raf.length},cancelAnimationFrame(){},console,Float32Array,Math};
const src=fs.readFileSync(source,'utf8').replace('const vertexShader=',"globalThis.geom={mainShaft,shaftRollPin,shaftRing,carriagePins,carriageTubeHoles,carriageMap,carriagePinR,carriageHoleR,shaftGrooveR,shaftRingInner,shaftRingT,shaftGrooveW,frontRollerBreaks,frontPieces,frontAxisOffset,carriageRootX,carriageRootY,carriageRootZ,carriageCos,carriageSin,modelOptions:()=>modelOptions};const vertexShader=").replace('let springCache=',"globalThis.partsMap=Object.fromEntries([...Object.entries(castPieceBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.m.b,k+i])),...Object.entries(frontPieceBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...Object.entries(tightBuffers).map(([k,p])=>[p.b,k]),...carriagePinBuffers.map((p,i)=>[p.b,'carriagepin'+i]),...Object.entries(upperBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...Object.entries(hardwareBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...[['shaftbody',shaftBuffer],['shaftrollpin',shaftPinBuffer],['shaftring',shaftRingBuffer],['pulley',pulleyBuffer],['tube',tubeBuffer],['spring',springBuffer],['tracking',frontTensionBuffer],['nut',nutBuffer],['thrust',thrustBuffer],['hitch',hitchBuffer],...pm.map((p,i)=>['plate'+i,p]),...gm.map((p,i)=>['clutch'+i,p])].map(([k,p])=>[p.b,k])]);let springCache=");vm.runInNewContext(src.replace('if(!e.m)e.m=mesh(e.geo);','if(!e.m){e.m=mesh(e.geo);globalThis.partsMap[e.m.b]=e.key;}'),ctx);
const flush=()=>{const f=raf;raf=[];for(const cb of f)cb()};
const find=(el,fn)=>fn(el)?el:el.children.map(c=>find(c,fn)).find(Boolean);

const root=new Element('main');
const mount=(selection,selectedParts=[])=>{const inst=ctx.window.smbManual3d.mount(root,{selection,selectedParts,hideSelector:true});flush();return inst};
const byId=k=>draws.find(d=>ctx.partsMap[d.buffer]===k);
const close=(a,b)=>Math.abs(a-b)<1e-5;
function set(v){let slider=find(root,e=>e.className==='smb3d-slider');slider.value=String(v);slider.emit('input');flush();return slider}
function offsets(base){return draws.map(d=>({id:ctx.partsMap[d.buffer],off:d.offset3.map((x,k)=>x-base[k]),angle:d.partAngle,s:d.partScale,center:d.partCenter,axis:d.partAxis,pivot:d.partPivot}))}

const ids=['drivearmcast','castspacer','castball','castringmed','rodlinkasm','camfollower','followernut','rodlinknut'];
const names=()=>draws.map(d=>ctx.partsMap[d.buffer]).sort();
const scopedMount=(selection,selectedParts=[],assemblyScope)=>{const m=ctx.window.smbManual3d.mount(root,{selection,selectedParts,assemblyScope,hideSelector:true});flush();return m};
const change=i=>{const slider=find(root,e=>e.className==='smb3d-slider');slider.value=String(i);slider.emit('input');flush();return draws.map(d=>({id:ctx.partsMap[d.buffer],offset:d.offset3,angle:d.partAngle,scale:d.partScale,center:d.partCenter,pivot:d.partPivot,axis:d.partAxis})).sort((a,b)=>String(a.id).localeCompare(String(b.id)))};
const parent=scopedMount('drivearmasm');const direct=names();assert.equal(direct.length,10);console.log('Direct',direct);const ref=[];for(let i=0;i<=100;i++)ref.push(change(i));parent.destroy();
const scoped=scopedMount('selection',ids,'drivearmasm');assert.deepEqual(names(),direct);for(let i=0;i<=100;i++)assert.deepEqual(change(i),ref[i]);scoped.destroy();console.log('Scoped 8 articles equal direct 10 physical parts, all 101 slider states');
const subset=scopedMount('selection',['castringmed','castball'],'drivearmasm');assert.deepEqual(names(),['drivearm-bearing-inner','drivearm-bearing-outer','drivearm-circlip-inner','drivearm-circlip-outer']);for(let i=0;i<=100;i++){assert.equal(change(i).length,4);}subset.destroy();console.log('Subset contains exactly its two bearings and two rings');
const unscoped=scopedMount('selection',ids);assert(draws.length>10);console.log('Global selection unchanged:',draws.length);unscoped.destroy();
const catalogue=scopedMount('selection',ctx.geom.modelOptions().filter(x=>!['assembly','triprod'].includes(x.id)).map(x=>x.id));assert.equal(draws.length,249);catalogue.destroy();
console.log('Complete catalog remains 249 physical instances');
