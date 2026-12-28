const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto,createHash}=require('node:crypto');
const manifest=JSON.parse(fs.readFileSync('latest.json')),parts=JSON.parse(fs.readFileSync('catalog.json')),owner='85044db1-ea4e-422d-8a91-a8ae66849386';
const wait=()=>new Promise(r=>setTimeout(r,45));
const store=()=>{const m=new Map;return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const base='https://smart-bowling.github.io/smart-bowling-3d/';
async function boot(href,local=store(),session=store(),authUser=owner){
 let ids={},calls=[],assigned=null;
 class E{
  constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.events={};this.attributes={};this.className='';this.classList={add:x=>this.className+=' '+x,toggle(){}};this.value='';this.isConnected=true;this.scrollTop=0}
  set id(v){this._id=v;ids[v]=this}get id(){return this._id}
  append(...els){for(const e of els){e.parentElement=this;this.children.push(e)}}
  replaceChildren(...els){this.children=[];this.append(...els)}
  insertBefore(e,b){e.parentElement=this;this.children.splice(this.children.indexOf(b),0,e)}
  setAttribute(k,v){this.attributes[k]=v}addEventListener(k,f){this.events[k]=f}
  querySelector(sel){return walk(this,e=>e.className.split(' ').includes(sel.slice(1)))[0]}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this)}
  focus(){} blur(){} showModal(){this.open=true}close(){this.open=false;this.events.close?.()}
  click(){return this.onclick?.()}
 }
 function walk(n,f){return [...(f(n)?[n]:[]),...n.children.flatMap(c=>walk(c,f))]}
 const root=new E('body'),header=new E('header'),crumbs=new E('div'),close=new E('button'),workspace=new E('div'),content=new E('main');crumbs.id='crumbs';close.id='close3d';workspace.id='workspace';content.id='content';header.append(crumbs,close);workspace.append(content);root.append(header,workspace);
 const loc=new URL(href);loc.assign=u=>{assigned=u};const response=v=>({ok:true,status:200,text:async()=>JSON.stringify(v)});
 const sess={access_token:'test-access',refresh_token:'test-refresh',expires_in:3600,user:{id:authUser},provider_token:'NEVER_STORE'};
 const ctx={URL,URLSearchParams,TextEncoder,Uint8Array,crypto:webcrypto,console,btoa,navigator:{},document:{getElementById:id=>ids[id],createElement:tag=>new E(tag),body:root,head:new E('head')},location:loc,history:{replaceState(a,b,x){loc.href=new URL(x,loc.href).href}},localStorage:local,sessionStorage:session,fetch:async(u,opt)=>{calls.push({u,body:opt?.body});if(u.includes('/auth/v1/token?grant_type=pkce')){const body=JSON.parse(opt.body);assert.equal(body.auth_code,'TEST_CALLBACK');assert(/^[A-Za-z0-9_-]{43,128}$/.test(body.code_verifier));return response(sess)}
 if(u.includes('/auth/v1/token?grant_type=refresh_token'))return response(sess);
 if(u.endsWith('/auth/v1/user'))return response({id:authUser});
 if(u.includes('smb_3d_working_parts'))return response([{code:'088-005-115'}]);
 if(u.includes('smb_3d_saved_parts'))return response([{folder:'090-006-266',code:'088-000-192'}]);
 throw Error('unexpected URL '+u);},setTimeout:()=>0,window:{smb3dBundle:{...manifest,parts}}};
 vm.runInNewContext(fs.readFileSync('app.js','utf8'),ctx);await wait();await wait();
 return {loc,root,calls,local,session,assigned:()=>assigned,find:f=>walk(root,f),content,ids};
}
(async()=>{
 const local=store(),session=store(),first=await boot(base,local,session);
 const working=first.find(x=>x.attributes['aria-label']==='Открыть папку Рабочая')[0];assert(working);working.click();await wait();
 const button=first.find(x=>x.attributes['aria-label']==='Войти через Google')[0];assert(button);assert.equal(first.find(x=>x.tagName==='input'&&x.type==='password').length,0);
 await button.click();await wait();const u=new URL(first.assigned());assert.equal(u.hostname,'gntmfiuqvjyfhgjrqxim.supabase.co');assert.equal(u.searchParams.get('provider'),'google');assert.equal(u.searchParams.get('redirect_to'),base);assert.equal(u.searchParams.get('code_challenge_method'),'s256');
 const pending=JSON.parse(session.getItem('smb_3d_google_oauth_v1'));assert.equal(pending.pending.action,'open');assert.equal(u.searchParams.get('code_challenge'),createHash('sha256').update(pending.verifier).digest('base64url'));
 console.log('Google button / secure PKCE / direct return / pending folder verified');
 const cb=await boot(base+'?code=TEST_CALLBACK',local,session);await wait();assert.equal(cb.loc.hash,'#folder=working');assert(!cb.loc.search);assert.equal(cb.find(x=>x.className==='smb3d-part-number').length,1);assert.equal(session.getItem('smb_3d_google_oauth_v1'),null);const saved=local.getItem('smb_3d_session_v1');assert(saved&&!saved.includes('NEVER_STORE'));assert.equal(JSON.parse(saved).user.id,owner);console.log('Callback exchanges code, opens intended folder, preserves independent session');
 const reload=await boot(base,local,session);assert(reload.find(x=>x.attributes['aria-label']==='Открыть папку 090-006-266').length===1);assert(reload.calls.some(x=>x.u.endsWith('/auth/v1/user')));assert(!reload.calls.some(x=>x.u.includes('grant_type=pkce')));console.log('Reload restores session and both folder lists');
 const wrongSession=store();wrongSession.setItem('smb_3d_google_oauth_v1',JSON.stringify(pending));const badLocal=store(),bad=await boot(base+'?code=TEST_CALLBACK',badLocal,wrongSession,'00000000-0000-0000-0000-000000000001');assert(!badLocal.getItem('smb_3d_session_v1'));assert(!bad.calls.some(x=>x.u.includes('/rest/v1/')));assert(bad.find(x=>String(x.textContent).includes('Google-аккаунт владельца')).length);console.log('Non-owner denied, no data access');
 const expired=JSON.parse(saved);expired.expiresAt=Date.now()-10;local.setItem('smb_3d_session_v1',JSON.stringify(expired));const refreshed=await boot(base,local,session);assert(refreshed.calls.some(x=>x.u.includes('grant_type=refresh_token')));assert(refreshed.find(x=>x.attributes['aria-label']==='Открыть папку 090-006-266').length);console.log('Expired session refreshed without another login');
 const noVerifier=await boot(base+'?code=TEST_CALLBACK',store(),store());assert(!noVerifier.calls.some(x=>x.u.includes('grant_type=pkce')));assert(noVerifier.find(x=>String(x.textContent).includes('Сеанс входа завершился')).length);console.log('Missing verifier rejected');
})().catch(e=>{console.error(e);process.exit(1)})
