
(()=>{'use strict';
const bundle=window.smb3dBundle,model3dCatalog=bundle.parts;
const $=id=>document.getElementById(id),node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let model3dActive=true,model3dStage='distributor',model3dSelection='assembly',model3dChecked=new Set(),model3dViewParts=[],model3dScroll=0,model3dViewerFrom='distributor',model3dDialog=null,model3dInstance=null,model3dPromise=null,model3dEpoch=0;
let model3dQuery='',model3dSearchOpen=false,model3dApplySearch=null;
const normalizePartNumber=v=>String(v).replace(/[\s\u002d\u2010-\u2015\u2212]/g,'');
const canModel3d=()=>true,model3dParts=model3dCatalog.filter(p=>p.id!=='assembly'),model3dById=id=>model3dCatalog.find(p=>p.id===id),
 model3dCatalogStage=()=>model3dStage==='viewer'?model3dViewerFrom:model3dStage, model3dCatalogParts=()=>model3dCatalogStage()==='working'?model3dParts.filter(p=>model3dWorkingCodes.has(p.code)):model3dCatalogStage()==='saved'?model3dParts.filter(p=>savedFolders.get(activeFolder)?.has(p.code)):model3dParts,
 model3dVisible=()=>{const q=normalizePartNumber(model3dQuery);return model3dCatalogParts().filter(p=>!q||normalizePartNumber(p.code).includes(q))},
 model3dSelected=()=>model3dCatalogParts().filter(p=>model3dChecked.has(p.id)).map(p=>p.id);
const model3dAtlasCols=4,model3dAtlasRows=Math.ceil((Math.max(...model3dCatalog.map(p=>p.preview))+1)/4);
const model3dListScroll=stage=>stage==='distributor'?model3dScroll:stage==='working'?workingScroll:stage==='saved'?(savedScroll.get(activeFolder)||0):0;
const model3dSvg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const model3dCube=model3dSvg('<path d="m12 3 9 5v8l-9 5-9-5V8Zm0 10 9-5M12 13 3 8m9 5v8"/>');
const closeIcon=model3dSvg('<path d="m6 6 12 12M18 6 6 18"/>');
/* Working folder: storage on a dedicated Supabase project. Only the publishable
   key is in release config; password and tokens are never shipped with it. */
const workingConfig=(()=>{try{const c=bundle.working,u=new URL(c.url);return u.protocol==='https:'&&u.hostname.endsWith('.supabase.co')&&u.pathname==='/'&&typeof c.key==='string'&&c.key.length>20&&typeof c.ownerHash==='string'?{url:u.origin,key:c.key,ownerHash:c.ownerHash}:null}catch{return null}})();
let model3dWorkingCodes=new Set(),workingSession=null,workingLoaded=false,workingBusy=false,workingAuthDialog=null,workingScroll=0;
let savedFolders=new Map(),activeFolder='',savedScroll=new Map();
const isSavedName=name=>/^\d{3}-\d{3}-\d{3}$/.test(name||'');
const folderIcon=model3dSvg('<path d="M3.5 6.5h6l2 2h9v11h-17z"/><path d="M3.5 11h17"/>');
const folderPlusIcon=model3dSvg('<path d="M3 6h6l2 2h10v11H3z"/><path d="M12 11v5m-2.5-2.5h5"/>');
const folderMinusIcon=model3dSvg('<path d="M3 6h6l2 2h10v11H3z"/><path d="M9.5 13.5h5"/>');
function workingError(message){const d=node('dialog','smb3d-part-dialog smb3d-working-dialog'),h=node('div','smb3d-card-head'),t=node('strong','','Рабочая папка');h.append(t,model3dIconButton('Закрыть',closeIcon,()=>d.close()));const p=node('div','smb3d-working-note',message),ok=node('button','smb3d-primary','Понятно');ok.type='button';ok.onclick=()=>d.close();d.append(h,p,ok);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal()}
function workingNotify(message){const n=node('div','smb3d-working-toast',message);n.setAttribute('role','status');document.body.append(n);setTimeout(()=>n.remove(),2400)}
async function workingRequest(path,{method='GET',headers={},body,authenticated=true}={}){
 if(!workingConfig)throw Error('Рабочая папка ещё не подключена');
 if(authenticated)await ensureWorkingSession();
 const res=await fetch(workingConfig.url+path,{method,credentials:'omit',cache:'no-store',headers:{apikey:workingConfig.key,...(authenticated?{Authorization:'Bearer '+workingSession.access_token}:{}),...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
 if(!res.ok){const e=Error(res.status===401?'Сеанс завершён. Войдите снова.':res.status===403?'Нет доступа к рабочей папке.':'Не удалось сохранить или загрузить папку. Попробуйте ещё раз.');e.status=res.status;throw e}
 if(res.status===204)return null;const txt=await res.text();return txt?JSON.parse(txt):null;
}
async function workingVerifyOwner(user){if(!user?.id)throw Error('Не удалось проверить аккаунт.');const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.id)),hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==workingConfig.ownerHash)throw Error('Рабочая папка доступна только владельцу.')}
// Separate 3D session. Do not alter SMART BOWLING's own auth storage.
const workingSessionKey='smb_3d_session_v1',workingOAuthKey='smb_3d_google_oauth_v1';
let workingPendingAction=null,workingSessionCheck=null;
function clearOwnWorkingSession(){try{localStorage.removeItem(workingSessionKey)}catch{}}
async function workingSetSession(s){
 if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('Не удалось войти через Google.');
 await workingVerifyOwner(s.user);
 workingSession={access_token:s.access_token,refresh_token:s.refresh_token,user:{id:s.user.id},expiresAt:Date.now()+1000*(Number(s.expires_in)||3600)};
 // Only Supabase tokens, never access/refresh tokens for Google's APIs.
 try{localStorage.setItem(workingSessionKey,JSON.stringify(workingSession))}catch{}
}
async function refreshOwnWorkingSession(saved){
 const token=await workingRequest('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:saved.refresh_token},authenticated:false});
 await workingSetSession(token);
}
async function tryOwnWorkingSession(){
 if(workingSession?.expiresAt>Date.now()+30000)return true;
 let saved=workingSession&&!workingSession.borrowed?workingSession:null;
 if(!saved){try{saved=JSON.parse(localStorage.getItem(workingSessionKey)||'null')}catch{}}
 if(!saved?.refresh_token||!saved?.access_token)return false;
 try{
  if(saved.expiresAt>Date.now()+30000){
   const user=await workingRequest('/auth/v1/user',{authenticated:false,headers:{Authorization:'Bearer '+saved.access_token}});
   await workingVerifyOwner(user);workingSession={access_token:saved.access_token,refresh_token:saved.refresh_token,expiresAt:saved.expiresAt,user:{id:user.id}};
  }else await refreshOwnWorkingSession(saved);
  return true;
 }catch(e){workingSession=null;clearOwnWorkingSession();return false}
}
async function tryMainSession(){
 // Both applications share the same Pages origin and this exact Supabase project.
 // Borrow the existing access token only, never rotate its refresh token or write
 // anything into the main app's store, and verify the account before folder access.
 if(workingConfig?.url!=='https://gntmfiuqvjyfhgjrqxim.supabase.co')return false;
 let saved;try{saved=JSON.parse(localStorage.getItem('smb_personal_session_v1')||'null')}catch{return false}
 if(!saved?.access_token||Number(saved.expires_at)*1000<=Date.now()+30000)return false;
 try{const user=await workingRequest('/auth/v1/user',{authenticated:false,headers:{Authorization:'Bearer '+saved.access_token}});await workingVerifyOwner(user);workingSession={access_token:saved.access_token,user,expiresAt:Number(saved.expires_at)*1000,borrowed:true};return true}catch{return false}
}
function base64url(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function startWorkingGoogle(){
 // PKCE: verifier never leaves this browser until the one-time code exchange.
 const verifier=base64url(crypto.getRandomValues(new Uint8Array(32))),
  challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))),
  redirect=new URL('./',location.href).href,
  pending=workingPendingAction||{action:'folders',ids:[],folder:''};
 if(new URL(redirect).origin!==location.origin)throw Error('Неверный адрес возврата.');
 const flow=JSON.stringify({verifier,pending,startedAt:Date.now()});let persisted=false;
 try{sessionStorage.setItem(workingOAuthKey,flow);persisted=true}catch{}
 // Same-origin fallback for Safari when the OAuth return opens a new tab.
 // The short-lived verifier is deleted immediately on callback.
 try{localStorage.setItem(workingOAuthKey,flow);persisted=true}catch{}
 if(!persisted)throw Error('Safari не разрешил сохранить сеанс входа. Откройте 3D-сайт в обычной вкладке.');
 const url=new URL(workingConfig.url+'/auth/v1/authorize');
 url.search=new URLSearchParams({provider:'google',redirect_to:redirect,code_challenge:challenge,code_challenge_method:'s256',prompt:'select_account'}).toString();
 location.assign(url.href);
}
async function finishWorkingGoogle(){
 const url=new URL(location.href),q=url.searchParams,fragment=new URLSearchParams(url.hash.slice(1)),
  code=q.get('code'),failure=q.has('error')||fragment.has('error');
 if(!code&&!failure)return null;
 let saved;try{saved=JSON.parse(sessionStorage.getItem(workingOAuthKey)||'null');sessionStorage.removeItem(workingOAuthKey)}catch{}
 try{if(!saved)saved=JSON.parse(localStorage.getItem(workingOAuthKey)||'null');localStorage.removeItem(workingOAuthKey)}catch{}
 // Remove returned auth credentials from visible/history URL immediately.
 for(const k of ['code','error','error_code','error_description','state'])q.delete(k);
 if(failure&&fragment.has('error'))url.hash='';
 history.replaceState(null,'',url.pathname+url.search+url.hash);
 if(failure)return {error:'Вход через Google отменён или не завершён. Попробуйте ещё раз.'};
 if(!saved||typeof saved.verifier!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(saved.verifier)||Date.now()-saved.startedAt>10*60*1000)
  return {error:'Сеанс входа завершился. Войдите через Google ещё раз.'};
 try{
  const token=await workingRequest('/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:saved.verifier},authenticated:false});
  await workingSetSession(token);
  const p=saved.pending,action=['open','openSaved','folders','add','remove'].includes(p?.action)?p.action:'folders';
  return {action,ids:Array.isArray(p?.ids)?p.ids.filter(id=>model3dById(id)):[],folder:isSavedName(p?.folder)?p.folder:''};
 }catch(e){workingSession=null;clearOwnWorkingSession();return {error:e.message==='Рабочая папка доступна только владельцу.'?'Выберите Google-аккаунт владельца SMART BOWLING.':'Не удалось завершить вход через Google. Попробуйте ещё раз.'}}
}
async function workingLogin(){
 if(!workingConfig)throw Error('Рабочая папка ещё не подключена');
 if(workingAuthDialog)return workingAuthDialog.promise;
 let reject;const promise=new Promise((_,b)=>{reject=b});
 const d=node('dialog','smb3d-part-dialog smb3d-working-dialog');workingAuthDialog={d,promise};
 const head=node('div','smb3d-card-head');head.append(node('strong','','Вход в 3D-модели'),model3dIconButton('Закрыть',closeIcon,()=>d.close()));
 const info=node('p','smb3d-working-note','Войдите через Google под своим аккаунтом SMART BOWLING.');
 const button=node('button','smb3d-google-button'),err=node('p','smb3d-working-auth-error');
 button.type='button';button.setAttribute('aria-label','Войти через Google');err.setAttribute('role','alert');
 button.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true" width="20" height="20"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2l6.7 5.2c3.9-3.6 6-8.8 6-15z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.6-4.9l-6.7-5.2c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4l-6.9 5.3A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.6 27.5a12 12 0 0 1 0-7L5.7 15a20 20 0 0 0 0 18z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3l5.9-5.8A19 19 0 0 0 24 4 20 20 0 0 0 5.7 15l6.9 5.5C14.2 15.6 18.7 12 24 12z"/></svg><span>Войти через Google</span>';
 button.onclick=async()=>{button.disabled=true;err.textContent='';try{await startWorkingGoogle()}catch(e){err.textContent=e.message;button.disabled=false}};
 d.append(head,info,button,err);document.body.append(d);
 d.addEventListener('close',()=>{workingAuthDialog=null;d.remove();const e=Error('Вход отменён.');e.cancelled=true;reject(e)},{once:true});
 d.showModal();return promise
}
async function restoreWorkingSession(){
 if(workingSession?.expiresAt>Date.now()+30000)return true;
 if(!workingSessionCheck)workingSessionCheck=(async()=>{if(await tryOwnWorkingSession())return true;workingSession=null;return tryMainSession()})().finally(()=>workingSessionCheck=null);
 return workingSessionCheck;
}
async function ensureWorkingSession(){
 if(await restoreWorkingSession())return;
 await workingLogin();
}
async function reloadWorkingFolder(){
 await ensureWorkingSession();
 const [rows,saved]=await Promise.all([
  workingRequest('/rest/v1/smb_3d_working_parts?select=code&order=added_at.asc'),
  workingRequest('/rest/v1/smb_3d_saved_parts?select=folder,code&order=folder.asc,added_at.asc')
 ]);
 model3dWorkingCodes=new Set(rows.map(r=>r.code));savedFolders=new Map();
 for(const r of saved)if(isSavedName(r.folder)){if(!savedFolders.has(r.folder))savedFolders.set(r.folder,new Set());savedFolders.get(r.folder).add(r.code)}
 workingLoaded=true;
}
async function workingAction(action,ids=[],folder=''){
 if(workingBusy)return;workingBusy=true;workingPendingAction={action,ids:[...ids],folder};model3dApplySearch?.();
 try{
  const codes=[...new Set(ids.map(id=>model3dById(id)?.code).filter(c=>/^\d{3}-\d{3}-\d{3}$/.test(c||'')))];
  if(action==='add'&&codes.length){await workingRequest('/rest/v1/smb_3d_working_parts?on_conflict=user_id,code',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,missing=default,return=minimal'},body:codes.map(code=>({code}))})}
  if(action==='remove'&&codes.length){await workingRequest('/rest/v1/smb_3d_working_parts?code=in.('+codes.join(',')+')',{method:'DELETE',headers:{Prefer:'return=minimal'}})}
  await reloadWorkingFolder();
  if(action==='open'){model3dNavigate('working')}
  else if(action==='openSaved'){
   if(!savedFolders.has(folder))throw Error('Папка не найдена.');
   activeFolder=folder;model3dNavigate('saved');
  }else if(action==='folders'){
   if(model3dStage==='distributor'){const scroll=$('workspace').scrollTop;delete $('content').dataset.model3dStage;renderModel3d();$('workspace').scrollTop=scroll}
  }else {for(const id of ids)model3dChecked.delete(id);if(model3dStage==='working'||model3dStage==='distributor'){const scroll=$('workspace').scrollTop;delete $('content').dataset.model3dStage;renderModel3d();$('workspace').scrollTop=scroll}else model3dApplySearch?.();workingNotify(action==='add'?'Добавлено в рабочую папку':'Удалено из рабочей папки')}
 }catch(e){if(e.status===401){workingSession=null;workingLoaded=false;clearOwnWorkingSession()}if(!e.cancelled)workingError(e.message)}
 finally{workingBusy=false;workingPendingAction=null;model3dApplySearch?.()}
}

function closeModel3dCard(){const d=model3dDialog;if(!d)return;model3dDialog=null;if(d.open)d.close();d.remove()}
function unloadModel3d(){model3dApplySearch=null;model3dEpoch++;model3dInstance?.destroy?.();model3dInstance=null;$('content')?.querySelector('.smb3d-root')?.remove();closeModel3dCard();delete $('content').dataset.model3dStage}
function loadModel3d(){
 if(window.smbManual3d)return Promise.resolve(window.smbManual3d);
 if(!model3dPromise)model3dPromise=new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=bundle.viewer;tag.onload=()=>window.smbManual3d?resolve(window.smbManual3d):reject(Error('Модуль недоступен'));tag.onerror=()=>{tag.remove();reject(Error('Не удалось открыть 3D-модели'))};document.head.append(tag)}).catch(e=>{model3dPromise=null;throw e});
 return model3dPromise;
}
const searchIcon=model3dSvg('<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>');
function ensureModel3dSearch(){
 if($('search3d'))return;
 const close=$('close3d'),header=close.parentElement,b=node('button','smb-header-action'),box=node('div','smb3d-search-field'),input=node('input','smb3d-search-input'),clear=node('button','smb3d-search-clear');
 b.id='search3d';b.type='button';b.title='Поиск по номеру';b.setAttribute('aria-label','Поиск по номеру');b.setAttribute('aria-controls','search3dField');b.innerHTML=searchIcon;
 box.id='search3dField';box.hidden=true;box.innerHTML=searchIcon;
 input.id='search3dInput';input.type='search';input.inputMode='numeric';input.enterKeyHint='search';input.autocomplete='off';input.spellcheck=false;input.placeholder='Номер детали';input.setAttribute('aria-label','Номер детали');
 clear.id='search3dClear';clear.type='button';clear.innerHTML=closeIcon;clear.setAttribute('aria-label','Очистить поиск');clear.title='Очистить поиск';
 box.append(input,clear);header.insertBefore(box,close);header.insertBefore(b,close);
 const change=()=>{model3dQuery=input.value;model3dScroll=0;$('workspace').scrollTop=0;model3dApplySearch?.();clear.hidden=!input.value};
 input.addEventListener('input',change);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const result=model3dVisible();if(normalizePartNumber(input.value)&&result.length===1){input.blur();model3dOpenCard(result[0])}}else if(e.key==='Escape'){e.preventDefault();b.click()}});
 clear.onclick=()=>{input.value='';change();input.focus()};
 b.onclick=()=>{model3dSearchOpen=!model3dSearchOpen;if(!model3dSearchOpen){input.value='';change();input.blur()}renderSearchHeader();if(model3dSearchOpen)input.focus()};
}
function renderSearchHeader(){
 ensureModel3dSearch();const b=$('search3d'),box=$('search3dField'),input=$('search3dInput'),clear=$('search3dClear'),show=model3dStage!=='viewer',open=show&&model3dSearchOpen;
 b.hidden=!show;box.hidden=!open;$('crumbs').hidden=open;b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Закрыть поиск':'Поиск по номеру');b.title=open?'Закрыть поиск':'Поиск по номеру';b.innerHTML=open?closeIcon:searchIcon;
 input.value=model3dQuery;clear.hidden=!model3dQuery;
}
function render(){const bar=$('crumbs');bar.replaceChildren();const add=(label,fn)=>{if(bar.children.length)bar.append(node('span','sep','›'));const a=node(fn?'button':'span',fn?'':'current',label);if(fn)a.onclick=fn;bar.append(a)};
 add('3D-модели',model3dStage!=='distributor'?()=>model3dNavigate('distributor'):null);if(model3dCatalogStage()==='working')add('Рабочая',model3dStage==='viewer'?()=>model3dNavigate('working'):null);if(model3dCatalogStage()==='saved')add(activeFolder,model3dStage==='viewer'?()=>model3dNavigate('saved'):null);if(model3dStage==='viewer')add(model3dLabel());bar.scrollLeft=bar.scrollWidth;
 $('close3d').innerHTML=closeIcon;$('close3d').hidden=model3dStage!=='viewer';$('close3d').onclick=model3dBack;renderSearchHeader();renderModel3d();
}
function saveRoute(){let h=model3dStage==='viewer'?(model3dSelection==='selection'?'selection='+model3dViewParts.join(','):'part='+model3dSelection):'';if(model3dCatalogStage()==='working')h+=(h?'&':'')+'folder=working';else if(model3dCatalogStage()==='saved')h+=(h?'&':'')+'folder='+encodeURIComponent(activeFolder);history.replaceState(null,'',location.pathname+location.search+(h?'#'+h:''))}
function model3dNavigate(stage){
 if(!model3dActive||!canModel3d())return;
 if(model3dStage==='distributor')model3dScroll=$('workspace').scrollTop;if(model3dStage==='working')workingScroll=$('workspace').scrollTop;if(model3dStage==='saved')savedScroll.set(activeFolder,$('workspace').scrollTop);
 if(stage!=='viewer'&&model3dStage!==stage&&stage!==model3dCatalogStage()){model3dChecked.clear();model3dQuery='';model3dSearchOpen=false}
 unloadModel3d();model3dStage=stage==='viewer'?'viewer':stage==='working'?'working':stage==='saved'?'saved':'distributor';render();$('workspace').scrollTop=model3dListScroll(stage);saveRoute();
}
function model3dBack(){if(model3dStage==='viewer'){if(model3dViewerFrom==='saved'&&!workingLoaded)workingAction('openSaved',[],activeFolder);else if(model3dViewerFrom==='working'&&!workingLoaded)workingAction('open');else model3dNavigate(model3dViewerFrom)}}
function workingAssemblyScope(){
 // This active working set corresponds exactly to the 088-005-117 BOM.
 // Only matching full sets are scoped; other arbitrary selections remain global.
 const tele=['camtelearm','camfollower','followernut','camflatlong','camspringpost','postsleeve','postnut'];
 const workIds=workingLoaded?model3dParts.filter(p=>model3dWorkingCodes.has(p.code)).map(p=>p.id):model3dViewParts;
 return workIds.length===tele.length&&tele.every(id=>workIds.includes(id))?'camteleasm':undefined;
}
function model3dOpenViewer(id,selectedIds=[]){
 if(!model3dActive||!canModel3d())return;
 const ids=[...new Set(selectedIds.filter(x=>x!=='assembly'&&model3dById(x)))];
 if(id==='selection'){if(!ids.length)return;if(ids.length===1)id=ids[0]}
 else if(!model3dById(id))return;
 model3dViewerFrom=model3dStage==='working'?'working':model3dStage==='saved'?'saved':'distributor';model3dSelection=id;model3dViewParts=id==='selection'?ids:[];model3dNavigate('viewer');
}
function model3dLabel(){return model3dSelection==='selection'?'Выбрано '+model3dViewParts.length:model3dSelection==='assembly'?'Clutch':model3dById(model3dSelection)?.code||'3D'}
function model3dPreview(p){
 const v=node('span','smb3d-preview'),col=p.preview%model3dAtlasCols,row=Math.floor(p.preview/model3dAtlasCols);
 v.style.backgroundImage='url('+bundle.atlas+')';
 v.style.backgroundSize=(model3dAtlasCols*100)+'% '+(model3dAtlasRows*100)+'%';
 v.style.backgroundPosition=(col*100/Math.max(1,model3dAtlasCols-1))+'% '+(row*100/Math.max(1,model3dAtlasRows-1))+'%';
 v.dataset.partId=p.id;v.dataset.previewIndex=String(p.preview);v.setAttribute('aria-hidden','true');return v;
}
function model3dIconButton(label,svg,fn){
 const b=node('button','smb-header-action eq-tone-settings smb3d-catalog-icon');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=svg;b.onclick=fn;return b;
}
function model3dOpenCard(p){
 closeModel3dCard();const d=node('dialog','smb3d-part-dialog');model3dDialog=d;d.setAttribute('aria-label',p.code+' · '+p.name);
 const head=node('div','smb3d-card-head'),info=node('div','smb3d-card-title');info.append(node('strong','',p.id==='assembly'?'Clutch':p.code),node('span','',p.id==='assembly'?p.code:p.name));
 head.append(info,model3dIconButton('Закрыть',model3dSvg('<path d="m6 6 12 12M18 6 6 18"/>'),closeModel3dCard));
 const photo=node('div','smb3d-card-picture'),preview=model3dPreview(p);photo.append(preview);
 const foot=node('div','smb3d-card-foot'),open=node('button','smb3d-primary');open.type='button';open.innerHTML=model3dCube+'<span>Открыть 3D</span>';open.onclick=()=>model3dOpenViewer(p.id);foot.append(open);d.append(head,photo,foot);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closeModel3dCard()});d.addEventListener('close',()=>{if(model3dDialog===d){model3dDialog=null;d.remove()}});
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModel3dCard()}});
 d.showModal();
 // Use the account's existing photo library, then an original catalog
 // reference on demand. The local model preview always remains a fallback.
 if(p.id!=='assembly'){
  const live=()=>model3dDialog===d&&d.isConnected;
  const display=(url,onFail)=>{if(!live()||!url)return onFail?.();const img=node('img');img.alt=p.code;img.decoding='async';img.referrerPolicy='strict-origin-when-cross-origin';img.onload=()=>{if(live())photo.replaceChildren(img)};img.onerror=()=>{if(live())onFail?.()};img.src=url};
  const official=()=>{if(!live()||p.id==='shaft')return;const code=p.code.replace(/-/g,'');const base='https://eshop.qubicaamf.com/wcsstore/QUBCatalogAssetStore/catalog/thumbnails/WCS-';display(base+code+'.jpg',()=>{if(p.id==='washer'||p.id==='tightbolt'||p.id==='tightnut'||p.id.startsWith('castring')||p.id==='frontbolt'||p.id==='shaftrollpin'||p.id==='shaftring'||p.id==='carriagepin'||['pulleybolt','pulleynut','pulleywasher','castshaftbolt','castshaftwasher','funnelbolt','funnelwasher','funnelkeps','tripbolt','runnerbolt','runnerwasher'].includes(p.id))display(base+code+'BG.jpg');else if(p.id==='casting')display(base+'070006136.jpg')})};
  official();
 }
}
function renderModel3dCatalog(content){
 const shell=node('div','smb3d-catalog-shell');content.className='model3d-catalog';content.replaceChildren(shell);
 let visible=model3dVisible(),checkedHere=()=>visible.filter(p=>model3dChecked.has(p.id)).map(p=>p.id);
 const bar=node('div','smb3d-catalog-bar'),all=node('button','smb3d-select-all'),count=node('span','smb3d-selection-count'),go=node('button','smb3d-primary smb3d-selected-go');all.type=go.type='button';count.setAttribute('aria-live','polite');
 const grid=node('div','smb3d-parts-grid'),empty=node('div','smb3d-search-empty','Детали с таким номером не найдены'),checks=new Map(),inWorking=model3dStage==='working',inSaved=model3dStage==='saved';
 const folderButton=model3dIconButton(inWorking?'Убрать выбранные из рабочей папки':'Добавить выбранные в рабочую папку',inWorking?folderMinusIcon:folderPlusIcon,()=>workingAction(inWorking?'remove':'add',model3dSelected()));
 folderButton.classList.add('smb3d-working-action');
 if(!inWorking&&!inSaved){
  const folderCard=(name,detail,fn,working=false)=>{const folder=node('button','smb3d-folder smb3d-working-folder');folder.type='button';folder.setAttribute('aria-label','Открыть папку '+name);const icon=node('span','smb3d-folder-icon');icon.innerHTML=folderIcon;const label=node('span','smb3d-folder-label');label.append(node('strong','',name),node('small',working?'smb3d-working-count':'',detail));folder.append(icon,label);folder.onclick=fn;shell.append(folder)};
  folderCard('Рабочая',workingLoaded?'Детали · '+model3dWorkingCodes.size:'Рабочие детали',()=>workingAction('open'),true);
  if(workingLoaded){for(const [name,codes] of savedFolders)folderCard(name,'Детали · '+codes.size,()=>workingAction('openSaved',[],name))}
  else folderCard('Сохранённые папки','Открыть список',()=>workingAction('folders'));
 }
 
 function refresh(){
  const n=checkedHere().length,total=model3dSelected().length,filtering=!!normalizePartNumber(model3dQuery);
  all.textContent=visible.length&&n===visible.length?'Снять все':'Выбрать все';all.disabled=!visible.length;
  count.textContent=filtering?'Найдено · '+visible.length:total?('Выбрано '+total+' из '+model3dCatalogParts().length):('Детали · '+model3dCatalogParts().length);
  go.innerHTML=model3dCube+'<span>3D'+(total?' ('+total+')':'')+'</span>';go.disabled=!total;folderButton.disabled=!total||workingBusy;const sub=shell.querySelector('.smb3d-working-count');if(sub&&workingLoaded)sub.textContent='Детали · '+model3dWorkingCodes.size;
  for(const [id,{check,card}] of checks){check.checked=model3dChecked.has(id);card.classList.toggle('chosen',check.checked)}
 }
 function applySearch(){visible=model3dVisible();const matches=new Set(visible.map(p=>p.id));for(const [id,{card}] of checks)card.hidden=!matches.has(id);empty.hidden=visible.length>0;empty.textContent=inWorking&&!model3dCatalogParts().length?'Рабочая папка пуста. Выберите детали в каталоге и добавьте сюда.':'Детали с таким номером не найдены';refresh()}
 model3dApplySearch=applySearch;
 all.onclick=()=>{if(checkedHere().length===visible.length)for(const p of visible)model3dChecked.delete(p.id);else for(const p of visible)model3dChecked.add(p.id);refresh()};
 go.onclick=()=>model3dOpenViewer('selection',model3dSelected());bar.append(all,count);if(!inSaved)bar.append(folderButton);bar.append(go);shell.append(bar,grid,empty);
 for(const p of model3dCatalogParts()){
  const card=node('article','smb3d-catalog-card'),open=node('button','smb3d-catalog-open'),check=node('input','smb3d-card-check');open.type='button';open.title=p.code;open.setAttribute('aria-label','Карточка '+p.code);open.append(model3dPreview(p),node('span','smb3d-part-number',p.code));open.onclick=()=>model3dOpenCard(p);
  check.type='checkbox';check.setAttribute('aria-label','Выбрать '+p.code);check.onchange=()=>{if(check.checked)model3dChecked.add(p.id);else model3dChecked.delete(p.id);refresh()};
  card.append(open,check);grid.append(card);checks.set(p.id,{check,card});
 }
 applySearch();
}
function renderModel3d(){
 const content=$('content');
 if(!canModel3d()){return}
 if(content.dataset.model3dStage===model3dStage&&(model3dStage!=='viewer'||content.querySelector('.smb3d-root')))return;
 content.dataset.model3dStage=model3dStage;
 if(model3dStage!=='viewer'){renderModel3dCatalog(content);return;}
 const ticket=++model3dEpoch;content.className='model3d-view';const root=node('div','smb3d-root'),loading=node('div','message smb3d-loading','Загрузка 3D-модели…');loading.setAttribute('role','status');root.append(loading);content.replaceChildren(root);
 loadModel3d().then(mod=>{if(!model3dActive||model3dStage!=='viewer'||ticket!==model3dEpoch||!root.isConnected||!canModel3d())return;model3dInstance=mod.mount(root,{hideSelector:true,selection:model3dSelection,selectedParts:model3dViewParts,assemblyScope:model3dViewerFrom==='saved'?model3dCatalog.find(p=>p.code===activeFolder)?.id:model3dViewerFrom==='working'?workingAssemblyScope():undefined})}).catch(e=>{if(model3dActive&&ticket===model3dEpoch&&root.isConnected)root.replaceChildren(node('div','message',e.message||'3D-модель недоступна'))});
}

 (async()=>{const callback=await finishWorkingGoogle();
 const params=new URLSearchParams(location.hash.slice(1));const p=params.get('part')||new URLSearchParams(location.search).get('part');const ids=(params.get('selection')||'').split(',').filter(id=>id!=='assembly'&&model3dById(id));const part=model3dById(p)||model3dCatalog.find(x=>x.code===p);
 if(ids.length>1){model3dStage='viewer';model3dSelection='selection';model3dViewParts=ids;model3dChecked=new Set(ids)}else if(part){model3dStage='viewer';model3dSelection=part.id}render();
 const requestedFolder=params.get('folder');
 if(callback?.error){workingError(callback.error);return}
 if(callback?.action){await workingAction(callback.action,callback.ids,callback.folder);return}
 if(model3dStage==='distributor'){
  // Download only, not execute: browsing the catalogue must remain responsive.
  const prefetchViewer=()=>{if(model3dPromise||window.smbManual3d||navigator.connection?.saveData)return;const l=node('link');l.rel='prefetch';l.as='script';l.href=bundle.viewer;document.head.append(l)};
  if(typeof requestIdleCallback==='function')requestIdleCallback(prefetchViewer,{timeout:1500});else setTimeout(prefetchViewer,800);
  if(requestedFolder==='working')workingAction('open');
  else if(isSavedName(requestedFolder))workingAction('openSaved',[],requestedFolder);
  else if(workingConfig)restoreWorkingSession().then(ok=>{if(ok&&!workingBusy&&model3dStage==='distributor')workingAction('folders')}).catch(()=>{});
 }else if(requestedFolder==='working')model3dViewerFrom='working';
 else if(isSavedName(requestedFolder)){activeFolder=requestedFolder;model3dViewerFrom='saved';render()}
 })().catch(e=>workingError(e.message||'Не удалось загрузить каталог.'));
})();
