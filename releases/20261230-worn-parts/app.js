
(()=>{'use strict';
const bundle=window.smb3dBundle,model3dCatalog=bundle.parts;
const $=id=>document.getElementById(id),node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let model3dActive=true,model3dStage='distributor',model3dSelection='assembly',model3dChecked=new Set(),model3dViewParts=[],model3dScroll=0,model3dViewerFrom='distributor',model3dDialog=null,model3dInstance=null,model3dPromise=null,model3dEpoch=0;
let model3dQuery='',model3dSearchOpen=false,model3dApplySearch=null,model3dLive=false,livePollTimer=0,livePollEpoch=0;
const normalizePartNumber=v=>String(v).replace(/[\s\u002d\u2010-\u2015\u2212]/g,'');
const canModel3d=()=>true,model3dParts=model3dCatalog.filter(p=>p.id!=='assembly'),model3dById=id=>model3dCatalog.find(p=>p.id===id),
 model3dCatalogStage=()=>model3dStage==='viewer'?model3dViewerFrom:model3dStage, model3dCatalogParts=()=>model3dCatalogStage()==='working'?model3dParts.filter(p=>model3dWorkingCodes.has(p.code)):model3dCatalogStage()==='saved'?model3dParts.filter(p=>savedFolders.get(activeFolder)?.has(p.code)):model3dParts,
 model3dVisible=()=>{const q=normalizePartNumber(model3dQuery);return model3dCatalogParts().filter(p=>!q||normalizePartNumber(p.code).includes(q))},
 model3dSelected=()=>model3dCatalogParts().filter(p=>model3dChecked.has(p.id)).map(p=>p.id);
const model3dAtlasCols=4,model3dAtlasRows=Math.ceil((Math.max(...model3dCatalog.map(p=>p.preview))+1)/4);
const model3dListScroll=stage=>stage==='distributor'?model3dScroll:stage==='working'?workingScroll:stage==='complete'?completeScroll:stage==='saved'?(savedScroll.get(activeFolder)||0):0;
const model3dSvg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const model3dCube=model3dSvg('<path d="m12 3 9 5v8l-9 5-9-5V8Zm0 10 9-5M12 13 3 8m9 5v8"/>');
const closeIcon=model3dSvg('<path d="m6 6 12 12M18 6 6 18"/>');
/* Working folder: storage on a dedicated Supabase project. Only the publishable
   key is in release config; password and tokens are never shipped with it. */
const workingConfig=(()=>{try{const c=bundle.working,u=new URL(c.url);return u.protocol==='https:'&&u.hostname.endsWith('.supabase.co')&&u.pathname==='/'&&typeof c.key==='string'&&c.key.length>20&&typeof c.ownerHash==='string'?{url:u.origin,key:c.key,ownerHash:c.ownerHash}:null}catch{return null}})();
let model3dWorkingCodes=new Set(),workingSession=null,workingLoaded=false,workingBusy=false,workingAuthDialog=null,workingScroll=0;
let savedFolders=new Map(),activeFolder='',savedScroll=new Map(),completeScroll=0;
const completeIds=()=>model3dParts.map(p=>p.id);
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
  const p=saved.pending,action=['open','openSaved','folders','add','remove','photos','live','fullAssembly'].includes(p?.action)?p.action:'folders';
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
  if(action==='fullAssembly'){await ensureWorkingSession();await openLiveFromLoaded(true);return}
  await reloadWorkingFolder();
  if(action==='open'){model3dNavigate('working')}
  else if(action==='live'){await openLiveFromLoaded()}
  else if(action==='openSaved'){
   if(!savedFolders.has(folder))throw Error('Папка не найдена.');
   activeFolder=folder;model3dNavigate('saved');
  }else if(action==='folders'){
   if(model3dStage==='distributor'){const scroll=$('workspace').scrollTop;delete $('content').dataset.model3dStage;renderModel3d();$('workspace').scrollTop=scroll}
  }else {for(const id of ids)model3dChecked.delete(id);if(model3dStage==='working'||model3dStage==='distributor'){const scroll=$('workspace').scrollTop;delete $('content').dataset.model3dStage;renderModel3d();$('workspace').scrollTop=scroll}else model3dApplySearch?.();workingNotify(action==='add'?'Добавлено в рабочую папку':'Удалено из рабочей папки')}
 }catch(e){if(e.status===401){workingSession=null;workingLoaded=false;clearOwnWorkingSession()}if(!e.cancelled)workingError(e.message)}
 finally{workingBusy=false;workingPendingAction=null;model3dApplySearch?.()}
}


/* Private real-part photo archive. Uses the same owner session as working folders. */
const photoIcon=model3dSvg('<rect x="3" y="3" width="18" height="17" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>');
const cameraIcon=model3dSvg('<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M8 6l2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>');
const trashIcon=model3dSvg('<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>');
const photoBucket='smb-3d-part-photos',photoTypes={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'};
let photoCode='',photoArchive=[],photoFiles=[],photoNote='',photoNoteExists=false,photoTicket=0,photoUrls=[],photoBusy=false,photoQueue=[];
const photoNormalize=s=>{const n=normalizePartNumber(s);return /^\d{9}$/.test(n)?n.replace(/(\d{3})(\d{3})(\d{3})/,'$1-$2-$3'):''};
const photoPart=code=>model3dParts.find(p=>p.code===code);
function photoClear(){photoTicket++;for(const u of photoUrls)URL.revokeObjectURL(u);photoUrls=[]}
async function photoFetch(path,{method='GET',body,type,headers={}}={}){
 await ensureWorkingSession();
 const result=await fetch(workingConfig.url+path,{method,cache:'no-store',credentials:'omit',headers:{apikey:workingConfig.key,Authorization:'Bearer '+workingSession.access_token,...(type?{'Content-Type':type}:{}),...headers},...(body!==undefined?{body}:{})});
 if(!result.ok){const status=result.status;if(status===401){workingSession=null;clearOwnWorkingSession()}throw Error(status===401?'Сеанс завершён. Войдите снова.':status===403?'Нет доступа.':status===413?'Файл слишком большой.':'Ошибка '+status+'. Попробуйте ещё раз.')}
 return result;
}
const photoPrefix=code=>workingSession.user.id+'/'+code;
const photoPath=name=>'/storage/v1/object/authenticated/'+photoBucket+'/'+name.split('/').map(encodeURIComponent).join('/');
async function photoLoadArchive(){const r=await photoFetch('/rest/v1/rpc/smb_3d_photo_archive',{method:'POST',type:'application/json',body:'{}'});photoArchive=await r.json()}
async function photoLoadFolder(code){
 const prefix=photoPrefix(code),rows=[];
 for(let offset=0;;offset+=100){const r=await photoFetch('/storage/v1/object/list/'+photoBucket,{method:'POST',type:'application/json',body:JSON.stringify({prefix,limit:100,offset,sortBy:{column:'created_at',order:'desc'}})}),a=await r.json();rows.push(...a.filter(f=>f.id));if(a.length<100)break}
 const r=await photoFetch('/rest/v1/smb_3d_photo_notes?select=note&code=eq.'+code),notes=await r.json();
 return {files:rows,note:notes[0]?.note||'',exists:!!notes.length};
}
async function photoOpen(code=''){
 if(photoBusy)return;const requested=photoNormalize(code)||'';
 if(photoCode!==requested){photoFiles=[];photoNote='';photoNoteExists=false}photoCode=requested;workingPendingAction={action:'photos',ids:[],folder:requested};photoBusy=true;model3dNavigate('photos');
 const ticket=photoTicket;
 try{await ensureWorkingSession();await photoLoadArchive();if(requested){const data=await photoLoadFolder(requested);if(ticket!==photoTicket)return;photoFiles=data.files;photoNote=data.note;photoNoteExists=data.exists}if(ticket===photoTicket){delete $('content').dataset.model3dStage;render()}}
 catch(e){if(ticket===photoTicket&&!e.cancelled){const box=$('content').querySelector('.photo-status');if(box)box.textContent=e.message} }
 finally{photoBusy=false;workingPendingAction=null;if(ticket===photoTicket){const status=$('content').querySelector('.photo-status');if(status?.textContent==='Загрузка…')status.textContent='';photoRenderControls()}}
}
function photoRenderControls(){for(const b of $('content').querySelectorAll('[data-photo-control]'))if(b.type!=='submit')b.disabled=photoBusy}
function photoButton(label,svg,fn,cls=''){const b=model3dIconButton(label,svg,fn);if(cls)b.classList.add(cls);b.dataset.photoControl='1';return b}
function photoTextButton(label,fn){const b=node('button','smb3d-primary',label);b.type='button';b.onclick=fn;b.dataset.photoControl='1';return b}
function photoError(status,e){status.textContent=e.message||'Не удалось выполнить действие.'}
async function photoBlob(file,code){const r=await photoFetch(photoPath(photoPrefix(code)+'/'+file.name));return r.blob()}
async function photoShow(file,code){
 const d=node('dialog','smb3d-part-dialog photo-view-dialog'),h=node('div','smb3d-card-head'),p=node('div','photo-full','Загрузка оригинала…'),title=node('strong','',code);title.style.flex='1';h.append(title,model3dIconButton('Закрыть',closeIcon,()=>d.close()));d.append(h,p);let url='';d.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url);d.remove()},{once:true});document.body.append(d);d.showModal();
 try{const blob=await photoBlob(file,code);if(!d.open)return;url=URL.createObjectURL(blob);const img=node('img');img.alt=code;img.src=url;const download=node('a','smb3d-primary','Скачать оригинал');download.href=url;download.download=code+'-'+file.name;img.onerror=()=>p.textContent='Предпросмотр этого формата не поддерживается. Скачайте оригинал.';p.replaceChildren(img);d.append(download)}
 catch(e){p.textContent=e.message}
}
async function photoUpload(code,status){
 if(photoBusy||!photoQueue.length)return;photoBusy=true;photoRenderControls();
 const pending=photoQueue.slice();let done=0,failed=[];
 for(const item of pending){status.textContent='Загрузка '+(done+1)+' из '+pending.length+'…';try{
   const f=item.file,kind=f.type.toLowerCase(),ext=photoTypes[kind]||({jpeg:'jpg',jpg:'jpg',png:'png',webp:'webp',heic:'heic',heif:'heif'}[f.name.split('.').pop().toLowerCase()]);
   if(!ext||!f.size||f.size>20*1024*1024)throw Error('Формат JPEG, PNG, WebP, HEIC/HEIF, до 20 МБ.');
   const mime=Object.keys(photoTypes).find(k=>photoTypes[k]===ext);
   item.path ||= photoPrefix(code)+'/'+crypto.randomUUID()+'.'+ext;
   try{await photoFetch('/storage/v1/object/'+photoBucket+'/'+item.path,{method:'POST',body:f,type:mime,headers:{'x-upsert':'false','cache-control':'no-store'}})}
   catch(e){const existing=await photoLoadFolder(code);if(!existing.files.some(x=>photoPrefix(code)+'/'+x.name===item.path))throw e}
   done++;
  }catch(e){failed.push(item);item.error=e.message;done++}
 }
 photoQueue=failed;photoBusy=false;await photoOpen(code);const note=$('content').querySelector('.photo-status');if(note)note.textContent=failed.length?'Не загружено: '+failed.length+'. '+failed[0].error+' Можно повторить.':'Фото сохранены.';
}
async function photoSaveNote(code,value,status){
 if(photoBusy)return;photoBusy=true;photoRenderControls();
 try{const r=await photoFetch('/rest/v1/smb_3d_photo_notes?code=eq.'+code,{method:'PATCH',type:'application/json',headers:{Prefer:'return=representation'},body:JSON.stringify({note:value})});const rows=await r.json();if(!rows.length)await photoFetch('/rest/v1/smb_3d_photo_notes',{method:'POST',type:'application/json',headers:{Prefer:'return=minimal'},body:JSON.stringify({code,note:value})});photoNote=value;photoNoteExists=true;status.textContent='Заметка сохранена.'}
 catch(e){photoError(status,e)}finally{photoBusy=false;photoRenderControls()}
}
async function photoDelete(code,file,status){
 if(photoBusy)return;
 const d=node('dialog','smb3d-part-dialog'),h=node('div','smb3d-card-head'),yes=node('button','smb3d-primary photo-danger','Удалить'),no=node('button','smb3d-select-all','Отмена');h.append(node('strong','','Удалить это фото?'));d.append(h,node('p','smb3d-working-note','Оригинал будет удалён из фотоархива.'),yes,no);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});no.onclick=()=>d.close();yes.onclick=async()=>{d.close();photoBusy=true;photoRenderControls();try{await photoFetch('/storage/v1/object/'+photoBucket,{method:'DELETE',type:'application/json',body:JSON.stringify({prefixes:[photoPrefix(code)+'/'+file.name]})});photoBusy=false;await photoOpen(code)}catch(e){photoError(status,e)}finally{photoBusy=false;photoRenderControls()}};d.showModal();
}
function renderPhotos(content){
 content.className='model3d-photos';const shell=node('div','photo-shell'),status=node('div','photo-status');status.setAttribute('role','status');content.replaceChildren(shell);
 const addEntry=code=>{photoQueue=[];photoOpen(code)};
 if(!photoCode){
  const form=node('form','photo-panel'),row=node('div','photo-row'),input=node('input','photo-input');input.type='search';input.inputMode='numeric';input.placeholder='Номер детали';input.setAttribute('aria-label','Номер детали');input.autocomplete='off';const go=photoTextButton('Открыть',()=>{const c=photoNormalize(input.value);if(c&&!photoBusy)addEntry(c)});go.disabled=true;go.type='submit';row.append(input,go);const suggestions=node('div','photo-suggestions');form.append(row,suggestions);shell.append(form);
  const match=()=>{const q=normalizePartNumber(input.value);go.disabled=photoBusy||!photoNormalize(input.value);suggestions.replaceChildren();if(!q)return;const matches=[...new Set([...photoArchive.map(x=>x.code),...model3dParts.map(p=>p.code)])].filter(c=>normalizePartNumber(c).includes(q)).slice(0,8);for(const code of matches){const b=node('button','photo-suggestion',code);b.type='button';const p=photoPart(code);if(p)b.prepend(model3dPreview(p));b.onclick=()=>addEntry(code);suggestions.append(b)}if(photoNormalize(input.value)&&!matches.includes(photoNormalize(input.value)))suggestions.append(node('div','photo-help','Можно создать папку для новой детали.'))};
  input.oninput=match;form.onsubmit=e=>{e.preventDefault();const code=photoNormalize(input.value);if(code&&!photoBusy)addEntry(code)};
  shell.append(node('div','photo-section-title','Архив · '+photoArchive.length));
  const grid=node('div','photo-grid');for(const a of photoArchive){const b=node('button','photo-archive-card');b.type='button';const left=node('span','photo-archive-preview'),part=photoPart(a.code);if(part)left.append(model3dPreview(part));else left.innerHTML=photoIcon;const info=node('span','photo-archive-info');info.append(node('strong','',a.code),node('small','','Фото · '+a.photo_count));b.append(left,info);b.onclick=()=>addEntry(a.code);grid.append(b)}shell.append(grid);if(!photoArchive.length)shell.append(node('div','photo-help','Пока нет фотографий. Введите номер детали.'));
 }else{
  const code=photoCode,part=photoPart(code),panel=node('div','photo-panel photo-part'),preview=node('span','photo-part-preview');if(part)preview.append(model3dPreview(part));else preview.innerHTML=photoIcon;const details=node('div','photo-archive-info');details.append(node('strong','',code),node('small','',part?'3D-модель в каталоге':'3D ещё нет'));panel.append(preview,details);
  // Existing read-only part library reference; never write to main-site data.
  if(!part){const check=photoTicket;photoFetch('/rest/v1/parts_library?select=image_url&part_number=eq.'+code+'&limit=1').then(r=>r.json()).then(rows=>{if(check!==photoTicket||!preview.isConnected||!rows[0]?.image_url)return;try{const u=new URL(rows[0].image_url);if(u.protocol!=='https:')return;const img=node('img');img.alt=code;img.referrerPolicy='no-referrer';img.onload=()=>{if(check===photoTicket&&preview.isConnected)preview.replaceChildren(img)};img.src=u.href}catch{}}).catch(()=>{})}
  const files=node('input');files.type='file';files.accept='image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';files.multiple=true;files.hidden=true;const camera=node('input');camera.type='file';camera.accept='image/*';camera.setAttribute('capture','environment');camera.hidden=true;
  const add=photoButton('Добавить фотографии',photoIcon,()=>files.click(),'photo-add'),take=photoButton('Сделать фото',cameraIcon,()=>camera.click(),'photo-add');panel.append(add,take,files,camera);shell.append(panel);
  const queue=node('div','photo-queue');shell.append(queue);
  const showQueue=()=>{queue.replaceChildren();if(!photoQueue.length)return;queue.append(node('div','photo-help','Выбрано: '+photoQueue.length));for(const item of photoQueue){const line=node('div','photo-queue-line',item.file.name+(item.error?' · '+item.error:''));const remove=photoButton('Убрать из очереди',closeIcon,()=>{photoQueue=photoQueue.filter(x=>x!==item);showQueue()});line.append(remove);queue.append(line)}queue.append(photoTextButton('Загрузить фото',()=>photoUpload(code,status)))};
  const choose=e=>{for(const f of e.target.files||[])photoQueue.push({file:f});e.target.value='';showQueue()};files.onchange=camera.onchange=choose;showQueue();
  const notes=node('div','photo-panel photo-note'),label=node('label','','Заметка / размеры'),area=node('textarea','photo-input');area.id='photoNote';label.htmlFor=area.id;area.maxLength=2000;area.rows=3;area.placeholder='Размеры, особенности детали';area.value=photoNote;notes.append(label,area,photoTextButton('Сохранить заметку',()=>photoSaveNote(code,area.value,status)));shell.append(notes);
  shell.append(node('div','photo-section-title','Фото · '+photoFiles.length));const grid=node('div','photo-grid photo-gallery'),ticket=photoTicket;for(const f of photoFiles){const card=node('article','photo-image-card'),button=node('button','photo-image-open');button.type='button';button.setAttribute('aria-label','Открыть оригинал');button.innerHTML=photoIcon;button.onclick=()=>photoShow(f,code);const del=photoButton('Удалить фото',trashIcon,()=>photoDelete(code,f,status),'photo-delete');card.append(button,del);grid.append(card);const load=async()=>{try{const blob=await photoBlob(f,code);if(ticket!==photoTicket||!button.isConnected)return;const url=URL.createObjectURL(blob);photoUrls.push(url);const img=node('img');img.alt=code;img.loading='lazy';img.src=url;img.onerror=()=>button.replaceChildren(node('span','photo-help','HEIC / оригинал'));button.replaceChildren(img)}catch{}};if('IntersectionObserver' in window){const ob=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){ob.disconnect();load()}},{rootMargin:'100px'});ob.observe(button);setTimeout(()=>{if(!button.isConnected)ob.disconnect()},10000)}else load()}
  shell.append(grid);if(!photoFiles.length)shell.append(node('div','photo-help','Добавьте фотографии реальной детали. Оригиналы сохраняются без уменьшения.'));
 }
 shell.append(status);if(photoBusy)status.textContent='Загрузка…';
}
function ensurePhotoHeader(){if($('photos3d'))return;const b=model3dIconButton('Фото деталей',photoIcon,()=>{photoQueue=[];photoOpen()});b.id='photos3d';$('close3d').parentElement.insertBefore(b,$('close3d'))}

function closeModel3dCard(){const d=model3dDialog;if(!d)return;model3dDialog=null;if(d.open)d.close();d.remove()}
// Keep just one full assembly GPU context for short visits back to the
// catalogue. Reopen without rebuilding or re-uploading 250 models.
let parkedFull=null;
function dropParkedFull(){if(!parkedFull)return;clearTimeout(parkedFull.timer);parkedFull.instance.destroy?.();parkedFull.root.remove();parkedFull=null}
function unloadModel3d(nextStage){stopLivePolling();if(model3dStage==='photos')photoClear();model3dApplySearch=null;model3dEpoch++;
 const root=$('content')?.querySelector('.smb3d-root'),canPark=['complete','distributor'].includes(nextStage)&&model3dStage==='viewer'&&model3dLive&&model3dViewerFrom==='complete'&&root?.smb3dSnapshot&&model3dInstance?.isUsable?.();
 if(canPark){dropParkedFull();model3dInstance.pauseLive();root.querySelector('.smb3d-motion-panel')?.remove();root.remove();
  const keep={root,instance:model3dInstance,owner:workingSession?.user?.id,timer:null};parkedFull=keep;keep.timer=setTimeout(()=>{if(parkedFull===keep)dropParkedFull()},180000);
 }else{model3dInstance?.destroy?.();root?.remove()}
 if(nextStage==='viewer'&&!(model3dLive&&model3dViewerFrom==='complete'))dropParkedFull();
 model3dInstance=null;closeModel3dCard();delete $('content').dataset.model3dStage
}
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
 ensureModel3dSearch();const b=$('search3d'),box=$('search3dField'),input=$('search3dInput'),clear=$('search3dClear'),show=model3dStage!=='viewer'&&model3dStage!=='photos',open=show&&model3dSearchOpen;
 b.hidden=!show;box.hidden=!open;$('crumbs').hidden=open;b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Закрыть поиск':'Поиск по номеру');b.title=open?'Закрыть поиск':'Поиск по номеру';b.innerHTML=open?closeIcon:searchIcon;
 input.value=model3dQuery;clear.hidden=!model3dQuery;
}
function render(){ensurePhotoHeader();$('photos3d').hidden=model3dStage!=='distributor';const bar=$('crumbs');bar.replaceChildren();const add=(label,fn)=>{if(bar.children.length)bar.append(node('span','sep','›'));const a=node(fn?'button':'span',fn?'':'current',label);if(fn)a.onclick=fn;bar.append(a)};
 add('3D-модели',model3dStage!=='distributor'?()=>model3dNavigate('distributor'):null);if(model3dCatalogStage()==='complete')add('Distributor',model3dStage==='viewer'?()=>model3dNavigate('complete'):null);if(model3dCatalogStage()==='working')add('Рабочая',model3dStage==='viewer'?()=>model3dNavigate('working'):null);if(model3dCatalogStage()==='saved')add(activeFolder,model3dStage==='viewer'?()=>model3dNavigate('saved'):null);if(model3dStage==='photos'){add('Фото деталей',photoCode?()=>{photoQueue=[];photoOpen()}:null);if(photoCode)add(photoCode)}if(model3dStage==='viewer')add(model3dLive?(model3dViewerFrom==='complete'?'Сборка':'Live'):model3dLabel());bar.scrollLeft=bar.scrollWidth;
 $('close3d').innerHTML=closeIcon;$('close3d').hidden=model3dStage!=='viewer';$('close3d').onclick=model3dBack;renderSearchHeader();renderModel3d();
}
function saveRoute(){if(model3dLive&&model3dStage==='viewer'){history.replaceState(null,'',location.pathname+location.search+'#live=1&folder='+(model3dViewerFrom==='complete'?'distributor':'working'));return}if(model3dStage==='photos'){history.replaceState(null,'',location.pathname+location.search+'#photos='+encodeURIComponent(photoCode));return}let h=model3dStage==='viewer'?(model3dSelection==='selection'?'selection='+model3dViewParts.join(','):'part='+model3dSelection):'';if(model3dCatalogStage()==='working')h+=(h?'&':'')+'folder=working';else if(model3dCatalogStage()==='complete')h+=(h?'&':'')+'folder=distributor';else if(model3dCatalogStage()==='saved')h+=(h?'&':'')+'folder='+encodeURIComponent(activeFolder);history.replaceState(null,'',location.pathname+location.search+(h?'#'+h:''))}
function model3dNavigate(stage){
 if(!model3dActive||!canModel3d())return;
 if(model3dStage==='distributor')model3dScroll=$('workspace').scrollTop;if(model3dStage==='working')workingScroll=$('workspace').scrollTop;if(model3dStage==='complete')completeScroll=$('workspace').scrollTop;if(model3dStage==='saved')savedScroll.set(activeFolder,$('workspace').scrollTop);
 if(stage!=='viewer'&&model3dStage!==stage&&stage!==model3dCatalogStage()){model3dChecked.clear();model3dQuery='';model3dSearchOpen=false}
 unloadModel3d(stage);if(stage!=='viewer')model3dLive=false;model3dStage=stage==='viewer'?'viewer':stage==='working'?'working':stage==='saved'?'saved':stage==='complete'?'complete':stage==='photos'?'photos':'distributor';render();$('workspace').scrollTop=model3dListScroll(stage);saveRoute();if(stage==='complete')warmFullFolder();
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
 model3dLive=false;
 if(!model3dActive||!canModel3d())return;
 const ids=[...new Set(selectedIds.filter(x=>x!=='assembly'&&model3dById(x)))];
 if(id==='selection'){if(!ids.length)return;if(ids.length===1)id=ids[0]}
 else if(!model3dById(id))return;
 model3dViewerFrom=model3dStage==='working'?'working':model3dStage==='saved'?'saved':model3dStage==='complete'?'complete':'distributor';model3dSelection=id;model3dViewParts=id==='selection'?ids:[];model3dNavigate('viewer');
}
function model3dLabel(){return model3dSelection==='selection'?'Выбрано '+model3dViewParts.length:model3dSelection==='assembly'?'Clutch Assembly':model3dById(model3dSelection)?.code||'3D'}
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

// Owner-only live session: camera and geometry DATA, never executable code.
// Poll the small control record; fetch individual mesh overrides only when
// their revision changes. Closing the viewer always stops polling.
function stopLivePolling(){livePollEpoch++;clearTimeout(livePollTimer);livePollTimer=0}
async function openLiveFromLoaded(full=false){
 if(full)warmFullFolder(true);
 const all=full?completeIds():model3dParts.filter(p=>model3dWorkingCodes.has(p.code)).map(p=>p.id);
 if(!all.length)throw Error('Добавьте хотя бы одну деталь в рабочую папку.');
 // The Working folder is authoritative for the set of visible parts.
 model3dViewerFrom=full?'complete':'working';model3dSelection='selection';model3dViewParts=all;model3dLive=true;model3dNavigate('viewer');
}
function createLiveBar(content,root){
 const full=model3dViewerFrom==='complete';
 const bar=node('div','smb3d-live-bar'),dot=node('span','smb3d-live-dot'),label=node('strong','',full?'3D':'LIVE'),status=node('span','smb3d-live-status','Подключение…'),note=node('span','smb3d-live-note',''),pause=node('button','smb3d-live-pause','Пауза'),menu=node('button','smb3d-live-pause','Движение'),motion=node('button','smb3d-live-pause','Лыжи ↓'),forward=node('button','smb3d-live-pause','← Вперёд'),back=node('button','smb3d-live-pause','Назад →'),home=node('button','smb3d-live-pause','Исходное');
 status.setAttribute('role','status');pause.type='button';pause.setAttribute('aria-pressed','false');pause.disabled=true;
 const left=node('div','smb3d-live-left'),controls=node('div','smb3d-live-controls'),panel=node('div','smb3d-motion-panel'),carriage=node('div','smb3d-motion-row'),ski=node('div','smb3d-motion-row'),position=node('span','smb3d-motion-position','Исходное'),travel=node('input','smb3d-motion-range'),skiStatus=node('span','smb3d-motion-position','Подняты'),breakdown=node('button','smb3d-live-pause','Без наложений'),breakdownRow=node('div','smb3d-motion-row');
 travel.type='range';travel.min='-80';travel.max='120';travel.step='1';travel.value='0';travel.disabled=true;travel.setAttribute('aria-label','Положение каретки');
 panel.setAttribute('aria-label','Управление механизмом');
 left.append(dot,label,status);for(const b of [menu,motion,forward,back,home]){b.type='button';b.disabled=true}menu.hidden=true;menu.setAttribute('aria-expanded','false');panel.hidden=true;
 motion.setAttribute('aria-label','Опустить лыжи');forward.setAttribute('aria-label','Каретка вперёд');back.setAttribute('aria-label','Каретка назад');home.setAttribute('aria-label','Вернуть каретку в исходное положение');
 const carButtons=node('div','smb3d-motion-buttons');carButtons.append(forward,home,back);carriage.append(node('span','smb3d-motion-label','Каретка'),position,travel,carButtons);ski.append(node('span','smb3d-motion-label','Лыжи / усы'),skiStatus,motion);panel.append(carriage,ski);if(full){breakdown.type='button';breakdown.disabled=true;breakdown.setAttribute('aria-label','Режим разборки');breakdownRow.append(node('span','smb3d-motion-label','Разборка'),breakdown);panel.append(breakdownRow)}
 menu.onclick=()=>{panel.hidden=!panel.hidden;menu.setAttribute('aria-expanded',String(!panel.hidden))};controls.append(menu,pause);bar.append(left,controls,note,panel);content.insertBefore(bar,root);return {bar,status,note,pause,dot,motion,menu,panel,carriage,ski,forward,back,home,position,travel,skiStatus,full,breakdown};
}
const validLiveKey=k=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(k);
async function decodeLiveMesh(row){
 const count=Number(row?.vertex_count),data=row?.data;
 if(!Number.isInteger(count)||count<3||count>500000||count%3||typeof data!=='string'||data.length>18000000)throw Error('Недопустимая геометрия');
 const expected=count*36,encoded=atob(data),bytes=new Uint8Array(encoded.length);for(let i=0;i<encoded.length;i++)bytes[i]=encoded.charCodeAt(i);let raw;
 if(row.encoding==='raw-f32')raw=bytes;
 else if(row.encoding==='gzip-f32'){
  if(typeof DecompressionStream!=='function')throw Error('Обновите браузер для просмотра новой геометрии.');
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),chunks=[];let n=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>expected)throw Error('Повреждённая геометрия');chunks.push(value)}}finally{reader.releaseLock()}
  raw=new Uint8Array(n);let off=0;for(const c of chunks){raw.set(c,off);off+=c.length}
 }else throw Error('Неизвестный формат геометрии');
 if(raw.byteLength!==expected)throw Error('Неверный размер геометрии');
 return new Float32Array(raw.buffer,raw.byteOffset,count*9);
}
// Revision-addressed geometry cache. The database stays authoritative:
// cached mesh bytes are used ONLY for the authenticated owner and exact
// server-confirmed mesh revision. No credentials or whole auth responses stored.
const meshMemory=new Map();let meshMemoryBytes=0,meshDBPromise=null,fullWarm=null;
const meshMemoryLimit=24*1024*1024;
function meshDB(){
 if(meshDBPromise)return meshDBPromise;
 meshDBPromise=new Promise(resolve=>{
  try{
   if(!window.indexedDB){resolve(null);return}
   const q=window.indexedDB.open('smb3d-geometry-cache-v1',1);
   q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('meshes'))q.result.createObjectStore('meshes',{keyPath:'key'})};
   q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();resolve(q.result)};
   q.onerror=q.onblocked=()=>resolve(null);setTimeout(()=>resolve(null),1500);
  }catch{resolve(null)}
 });
 return meshDBPromise;
}
const meshRecordKey=(owner,key)=>owner+'|'+key;
function validMeshRow(row,key,rev){return !!row&&row.mesh_key===key&&Number(row.revision)===Number(rev)&&Number.isInteger(Number(row.vertex_count))&&Number(row.vertex_count)>0&&Number(row.vertex_count)<=500000&&Number(row.vertex_count)%3===0&&['raw-f32','gzip-f32'].includes(row.encoding)&&typeof row.data==='string'&&row.data.length<=18000000}
function rememberMesh(owner,row){
 const key=meshRecordKey(owner,row.mesh_key),old=meshMemory.get(key);if(old)meshMemoryBytes-=old.data.length;
 meshMemory.delete(key);meshMemory.set(key,row);meshMemoryBytes+=row.data.length;
 while(meshMemoryBytes>meshMemoryLimit&&meshMemory.size>1){const first=meshMemory.keys().next().value;meshMemoryBytes-=meshMemory.get(first).data.length;meshMemory.delete(first)}
}
async function cachedMeshRows(owner,entries){
 const result=new Map(),missing=[];
 for(const [key,rev] of entries){const row=meshMemory.get(meshRecordKey(owner,key));if(validMeshRow(row,key,rev)){rememberMesh(owner,row);result.set(key,row)}else missing.push([key,rev])}
 if(!missing.length)return result;
 const db=await meshDB();if(!db)return result;
 await new Promise(resolve=>{try{const tx=db.transaction('meshes','readonly'),st=tx.objectStore('meshes');
  for(const [key,rev] of missing){const req=st.get(meshRecordKey(owner,key));req.onsuccess=()=>{const row=req.result?.row;if(validMeshRow(row,key,rev)){rememberMesh(owner,row);result.set(key,row)}}}
  tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();setTimeout(resolve,1500)
 }catch{resolve()}});
 return result;
}
function saveMeshRows(owner,rows){
 for(const row of rows)rememberMesh(owner,row);
 meshDB().then(db=>{if(!db)return;try{const tx=db.transaction('meshes','readwrite'),st=tx.objectStore('meshes');for(const row of rows)st.put({key:meshRecordKey(owner,row.mesh_key),row});tx.onerror=()=>{};tx.onabort=()=>{}}catch{}}).catch(()=>{});
}
function stateEntries(st){return Object.entries(st?.mesh_revisions||{}).filter(([key,v])=>validLiveKey(key)&&Number.isSafeInteger(Number(v))&&Number(v)>0).slice(0,48)}
async function getMeshRows(entries,notifyProgress=()=>{}){
 if(!entries.length)return new Map();
 const owner=workingSession?.user?.id;if(!owner)throw Error('Нет авторизованного владельца');
 const result=await cachedMeshRows(owner,entries),missing=entries.filter(([key])=>!result.has(key));
 notifyProgress(result.size,entries.length);
 // Four meshes per request, three concurrent requests: bounded bandwidth
 // and JSON memory, far fewer round-trips than 37 sequential calls.
 const batches=[];for(let i=0;i<missing.length;i+=4)batches.push(missing.slice(i,i+4));
 for(let j=0;j<batches.length;j+=3){await Promise.all(batches.slice(j,j+3).map(async batch=>{
  const keys=batch.map(([key])=>encodeURIComponent(key)).join(',');
  const rows=await workingRequest('/rest/v1/smb_3d_live_meshes?select=mesh_key,revision,encoding,vertex_count,data&mesh_key=in.('+keys+')');
  if(workingSession?.user?.id!==owner)throw Error('Сеанс изменился');
  const accepted=[];for(const [key,rev] of batch){const row=rows?.find(x=>x.mesh_key===key);if(!validMeshRow(row,key,rev))throw Error('Ожидаю актуальную геометрию');result.set(key,row);accepted.push(row)}
  saveMeshRows(owner,accepted);notifyProgress(result.size,entries.length);
 }))}
 return result;
}
async function decodedMeshChanges(entries,rows,notifyProgress=()=>{}){
 const changes=[];for(let i=0;i<entries.length;i+=4){const group=entries.slice(i,i+4);
  const data=await Promise.all(group.map(async([key,rev])=>{let row=rows.get(key);try{return [key,await decodeLiveMesh(row)]}catch(e){
   // A stale/damaged browser cache never blocks a clean retry from source.
   const owner=workingSession?.user?.id,ck=meshRecordKey(owner,key),old=meshMemory.get(ck);if(old){meshMemoryBytes-=old.data.length;meshMemory.delete(ck)}
   const fresh=(await workingRequest('/rest/v1/smb_3d_live_meshes?select=mesh_key,revision,encoding,vertex_count,data&mesh_key=eq.'+encodeURIComponent(key)+'&revision=eq.'+Number(rev)+'&limit=1'))?.[0];
   if(!validMeshRow(fresh,key,rev))throw e;const d=await decodeLiveMesh(fresh);saveMeshRows(owner,[fresh]);return [key,d];
  }}));changes.push(...data);notifyProgress(changes.length,entries.length);
 }
 return changes;
}
function warmFullFolder(authorized=false){
 if(!authorized&&navigator.connection?.saveData)return Promise.resolve(null);
 if(fullWarm&&Date.now()-fullWarm.started<12000)return fullWarm.promise;
 const warm={started:Date.now(),promise:null,row:null,rows:null};
 fullWarm=warm;
 warm.promise=(async()=>{
  if(!authorized&&!await restoreWorkingSession())return null;
  if(!workingSession?.user?.id)return null;
  const state=await workingRequest('/rest/v1/smb_3d_live_state?select=revision,state,updated_at&limit=1');
  const row=state?.[0];if(!row?.state)return null;warm.row=row;
  const parked=parkedFull?.owner===workingSession.user.id&&parkedFull.root?.smb3dSnapshot;
  const entries=stateEntries(row.state).filter(([key,rev])=>!parked||parked.loaded.get(key)!==Number(rev));
  warm.rows=await getMeshRows(entries);return warm;
 })().catch(()=>null);
 return warm.promise;
}
function startLivePolling(instance,root,ui,ticket){
 stopLivePolling();const epoch=livePollEpoch;let paused=false,last=0,busy=false,motionToken=0,carriageToken=0,tripPose=18.5,carriageX=0,motionAvailable=false,carriageAvailable=false,folderChecked=0,folderSignature='';const loaded=new Map(root.smb3dSnapshot?.loaded||[]);
 const alive=()=>epoch===livePollEpoch&&ticket===model3dEpoch&&model3dLive&&root.isConnected;
 const setStatus=(text,kind='')=>{if(!alive())return;ui.status.textContent=text;ui.bar.dataset.status=kind};
 if(!instance?.setLiveBatch||!instance?.setLiveState){setStatus('WebGL недоступен','error');return}
 const schedule=(ms=700)=>{if(alive()){clearTimeout(livePollTimer);livePollTimer=setTimeout(tick,ms)}};
 const applyPause=()=>{ui.pause.textContent=ui.full?(paused?'Обновить':'Загрузка…'):(paused?'Продолжить':'Пауза');ui.pause.disabled=ui.full&&!paused;ui.pause.setAttribute('aria-pressed',String(paused));root.classList.toggle('smb3d-live-following',!paused)};
 ui.pause.disabled=false;applyPause();
 const labelBreakdown=()=>{if(!ui.full)return;ui.breakdown.textContent=instance.getExplodeMode?.()===false?'По этапам':'Без наложений'};
 if(ui.full){ui.breakdown.onclick=()=>{if(!alive()||!instance.setExplodeMode)return;manual('режим разборки');instance.setExplodeMode(instance.getExplodeMode?.()===false);labelBreakdown()};labelBreakdown()}
 const labelMotion=()=>{ui.motion.textContent=tripPose>9?'Лыжи ↓':'Лыжи ↑';ui.motion.setAttribute('aria-label',tripPose>9?'Опустить лыжи':'Поднять лыжи');ui.skiStatus.textContent=tripPose>9?'Подняты':'Опущены'};
 const labelCarriage=()=>{ui.travel.disabled=!carriageAvailable;ui.travel.value=String(Math.round(carriageX));ui.forward.disabled=!carriageAvailable||carriageX<=-79.99;ui.back.disabled=!carriageAvailable||carriageX>=119.99;ui.home.disabled=!carriageAvailable||Math.abs(carriageX)<.01;ui.position.textContent=Math.abs(carriageX)<.01?'Исходное':(carriageX<0?'Вперёд ':'Назад ')+Math.round(Math.abs(carriageX)/(carriageX<0?80:120)*100)+'%'};
 const manual=(label)=>{if(!paused){paused=true;applyPause();instance.pauseLive()}setStatus('Пауза · '+label,'paused')};
 ui.pause.onclick=()=>{if(!alive())return;paused=!paused;motionToken++;carriageToken++;applyPause();if(paused){instance.pauseLive();ui.motion.disabled=!motionAvailable;labelCarriage();setStatus('Пауза · свой ракурс','paused')}else{last=0;ui.motion.disabled=true;ui.travel.disabled=ui.forward.disabled=ui.back.disabled=ui.home.disabled=true;setStatus('Синхронизация…');schedule(0)}};
 ui.motion.onclick=()=>{if(!alive()||!motionAvailable)return;manual('ход лыж');const from=tripPose,to=tripPose>9?0:18.5,token=++motionToken,start=performance.now();ui.motion.disabled=true;const step=now=>{if(!alive()||!paused||token!==motionToken)return;const t=Math.min(1,(now-start)/520),q=t*t*(3-2*t);tripPose=from+(to-from)*q;if(!instance.setTripArmsPose(tripPose)){ui.motion.disabled=false;return}if(t<1)requestAnimationFrame(step);else{labelMotion();ui.motion.disabled=false}};requestAnimationFrame(step)};
 const moveCarriage=to=>{if(!alive()||!carriageAvailable)return;manual('ход каретки');const from=carriageX,token=++carriageToken,start=performance.now(),duration=Math.max(220,Math.abs(to-from)*6);const step=now=>{if(!alive()||!paused||token!==carriageToken)return;const t=Math.min(1,(now-start)/duration),q=t*t*(3-2*t);carriageX=from+(to-from)*q;if(!instance.setCarriagePose(carriageX))return;labelCarriage();if(t<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
 ui.forward.onclick=()=>moveCarriage(-80);ui.back.onclick=()=>moveCarriage(120);ui.home.onclick=()=>moveCarriage(0);
 let rangeFrame=0;ui.travel.oninput=()=>{if(!alive()||!carriageAvailable)return;manual('ход каретки');carriageToken++;carriageX=Number(ui.travel.value);labelCarriage();if(!rangeFrame)rangeFrame=requestAnimationFrame(()=>{rangeFrame=0;if(alive()&&paused)instance.setCarriagePose(carriageX)})};
 async function tick(){
  if(!alive()||busy)return;
  if(paused||document.hidden){schedule(1700);return}busy=true;let next=700;
  try{
   let warm=null;const freshState=workingRequest('/rest/v1/smb_3d_live_state?select=revision,state,updated_at&limit=1');
   if(ui.full&&last===0&&fullWarm&&Date.now()-fullWarm.started<12000){
    setStatus(root.smb3dSnapshot?'Проверка обновлений…':'Загрузка геометрии…');
    const promise=fullWarm.promise;fullWarm=null;
    const pair=await Promise.all([freshState,promise]),candidate=pair[1];
    if(candidate?.row?.revision===pair[0]?.[0]?.revision)warm=candidate;
   }
   if(!alive()||paused)return;
   const rows=await freshState;
   if(!alive()||paused)return;
   const row=rows?.[0],revision=Number(row?.revision),st=row?.state;
   if(!Number.isSafeInteger(revision)||!st||typeof st!=='object'){setStatus('Ожидаю ведущего');next=1300;return}
   // Refresh folder membership independently of Live mesh revision.
   if(!ui.full&&Date.now()-folderChecked>6000){const work=await workingRequest('/rest/v1/smb_3d_working_parts?select=code&order=added_at.asc');if(!alive()||paused)return;model3dWorkingCodes=new Set(work.map(r=>r.code));folderChecked=Date.now()}
   const ids=ui.full?completeIds():model3dParts.filter(p=>model3dWorkingCodes.has(p.code)).map(p=>p.id),signature=ids.join(',');
   if(!ids.length){setStatus('Рабочая папка пуста');next=1300;return}
   if(revision!==last||signature!==folderSignature){
    const entries=stateEntries(st);
    const requested=new Set(entries.map(([k])=>k)),changes=[];
    for(const key of loaded.keys())if(!requested.has(key))changes.push([key,null]);
    const changed=entries.filter(([key,rev])=>loaded.get(key)!==Number(rev));
    const updateProgress=(n,total)=>setStatus('Геометрия '+n+' / '+total);
    const raw=warm?.rows&&changed.every(([key,rev])=>validMeshRow(warm.rows.get(key),key,rev))?warm.rows:await getMeshRows(changed,updateProgress);
    if(!alive()||paused)return;
    const decoded=await decodedMeshChanges(changed,raw,(n,total)=>setStatus('Подготовка '+n+' / '+total));
    if(!alive()||paused)return;changes.push(...decoded);
    if(!alive()||paused)return;
    if(!instance.setLiveBatch(changes,ui.full?{offsets:st.offsets||{},transforms:st.transforms||{},selection:ids,spin:0,view:'iso'}:{...st,selection:ids}))throw Error('Не удалось применить геометрию');
    folderSignature=signature;model3dViewParts=ids;
    loaded.clear();for(const [key,rev] of entries)loaded.set(key,Number(rev));if(ui.full)root.smb3dSnapshot={loaded:new Map(loaded),revision};
    motionAvailable=!!instance.setTripArmsPose&&requested.has('fc-bumper-0')&&requested.has('fc-bumper-1')&&requested.has('fc-trip-arm-0')&&requested.has('fc-trip-arm-1');tripPose=Number(st.transforms?.['fc-trip-arm-0']?.angle??18.5);
    carriageAvailable=!!instance.setCarriagePose&&ids.includes('movingcarriagetube')&&ids.includes('frontcarriagecasting')&&ids.includes('rearcast');carriageX=0;ui.carriage.hidden=!carriageAvailable;ui.ski.hidden=!motionAvailable;ui.menu.hidden=!(motionAvailable||carriageAvailable);ui.menu.disabled=!(motionAvailable||carriageAvailable);if(ui.menu.hidden){ui.panel.hidden=true;ui.menu.setAttribute('aria-expanded','false')}ui.motion.disabled=!motionAvailable;labelMotion();labelCarriage();
    last=revision;if(ui.full){ui.breakdown.disabled=!instance.setExplodeMode;labelBreakdown()}ui.note.textContent=!ui.full&&typeof st.note==='string'?st.note.slice(0,220):'';
   }
   if(ui.full){paused=true;applyPause();instance.pauseLive();setStatus('Свободный просмотр','online')}else setStatus('На связи · '+last,'online');
  }catch(e){if(!alive())return;setStatus(e?.status===401?'Сеанс завершён. Откройте Live заново.':'Связь прервалась. Повторяем…','error');next=e?.status===401?5000:1600}
  finally{busy=false;schedule(next)}
 }
 tick();
}

async function applyWorkingSnapshot(instance,root,ticket){
 const alive=()=>model3dActive&&model3dStage==='viewer'&&ticket===model3dEpoch&&root.isConnected&&!model3dLive;
 if(!instance?.setLiveBatch||!alive())return;
 const info=node('div','message smb3d-loading','Загрузка актуальной геометрии…');root.parentNode.insertBefore(info,root);root.style.visibility='hidden';
 try{
  const rows=await workingRequest('/rest/v1/smb_3d_live_state?select=revision,state,updated_at&limit=1'),st=rows?.[0]?.state;
  if(!st||!alive())return;
  const entries=stateEntries(st),raw=await getMeshRows(entries,(n,total)=>{if(alive())info.textContent='Геометрия '+n+' / '+total});
  if(!alive())return;
  const changes=await decodedMeshChanges(entries,raw,(n,total)=>{if(alive())info.textContent='Подготовка '+n+' / '+total});
  if(alive()&&!instance.setLiveBatch(changes,{offsets:st.offsets||{},transforms:st.transforms||{},spin:0}))throw Error('Не удалось применить геометрию');
 }catch(e){if(alive()){info.textContent='Актуальная геометрия не загрузилась. Откройте модель заново.';info.classList.add('smb3d-snapshot-error');return}}
 finally{if(alive()){root.style.visibility='';if(!info.classList.contains('smb3d-snapshot-error'))info.remove()}else info.remove()}
}
function renderModel3dCatalog(content){
 const shell=node('div','smb3d-catalog-shell');content.className='model3d-catalog';content.replaceChildren(shell);
 let visible=model3dVisible(),checkedHere=()=>visible.filter(p=>model3dChecked.has(p.id)).map(p=>p.id);
 const bar=node('div','smb3d-catalog-bar'),all=node('button','smb3d-select-all'),count=node('span','smb3d-selection-count'),go=node('button','smb3d-primary smb3d-selected-go');all.type=go.type='button';count.setAttribute('aria-live','polite');
 const grid=node('div','smb3d-parts-grid'),empty=node('div','smb3d-search-empty','Детали с таким номером не найдены'),checks=new Map(),inWorking=model3dStage==='working',inSaved=model3dStage==='saved',inComplete=model3dStage==='complete',inClutch=inSaved&&activeFolder==='090-006-266';
 const folderButton=model3dIconButton(inWorking?'Убрать выбранные из рабочей папки':'Добавить выбранные в рабочую папку',inWorking?folderMinusIcon:folderPlusIcon,()=>workingAction(inWorking?'remove':'add',model3dSelected()));
 folderButton.classList.add('smb3d-working-action');
 if(!inWorking&&!inSaved&&!inComplete){
  const folderCard=(name,detail,fn,working=false)=>{const folder=node('button','smb3d-folder smb3d-working-folder');folder.type='button';folder.setAttribute('aria-label','Открыть папку '+name);const icon=node('span','smb3d-folder-icon');icon.innerHTML=folderIcon;const label=node('span','smb3d-folder-label');label.append(node('strong','',name),node('small',working?'smb3d-working-count':'',detail));folder.append(icon,label);folder.onclick=fn;shell.append(folder)};
  folderCard('Distributor','Полная 3D-сборка · '+model3dParts.length+' позиций',()=>model3dNavigate('complete'));
  folderCard('Изношенные запчасти','1 деталь · примеры износа',()=>{location.href=new URL('worn-parts/',location.href).href});
  folderCard('Фото деталей','Архив реальных деталей',()=>{photoQueue=[];photoOpen()});const photoCard=shell.lastElementChild;photoCard.querySelector('.smb3d-folder-icon').innerHTML=photoIcon;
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
 go.onclick=()=>{const selected=model3dSelected();if(inClutch&&selected.length===model3dCatalogParts().length&&selected.includes('shaft'))model3dOpenViewer('assembly');else model3dOpenViewer('selection',selected)};
 if(inClutch){const full=node('button','smb3d-live-open smb3d-full-open');full.type='button';const icon=node('span','smb3d-full-icon');icon.innerHTML=model3dCube;full.append(icon,node('strong','','Clutch Assembly'),node('span','smb3d-live-open-detail','Разборка с валом'));full.onclick=()=>model3dOpenViewer('assembly');shell.append(full)}
 if(inComplete){const full=node('button','smb3d-live-open smb3d-full-open');full.type='button';const icon=node('span','smb3d-full-icon');icon.innerHTML=model3dCube;full.append(icon,node('strong','','Открыть полную сборку'),node('span','smb3d-live-open-detail','Все детали'));full.onclick=()=>workingAction('fullAssembly');shell.append(full)}if(inWorking){const live=node('button','smb3d-live-open');live.type='button';live.append(node('span','smb3d-live-dot'),node('strong','','Live'),node('span','smb3d-live-open-detail','Совместный просмотр модели'));live.onclick=()=>workingAction('live');shell.append(live)}bar.append(all,count);if(!inSaved)bar.append(folderButton);bar.append(go);shell.append(bar,grid,empty);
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
 if(model3dStage==='photos'){renderPhotos(content);return}if(model3dStage!=='viewer'){renderModel3dCatalog(content);return;}
 const ticket=++model3dEpoch;content.className='model3d-view';
 const full=model3dLive&&model3dViewerFrom==='complete';
 if(parkedFull&&(!full||parkedFull.owner!==workingSession?.user?.id||!parkedFull.instance.isUsable?.()))dropParkedFull();
 const reuse=full?parkedFull:null,root=reuse?.root||node('div','smb3d-root');
 if(reuse){clearTimeout(reuse.timer);parkedFull=null;model3dInstance=reuse.instance}
 else{const loading=node('div','message smb3d-loading','Загрузка 3D-модели…');loading.setAttribute('role','status');root.append(loading)}
 content.replaceChildren(root);
 const liveBar=model3dLive?createLiveBar(content,root):null;
 if(reuse&&liveBar){const viewport=root.querySelector('.smb3d-viewport');if(viewport)viewport.append(liveBar.panel);startLivePolling(model3dInstance,root,liveBar,ticket);model3dInstance.resume?.();return;}
 loadModel3d().then(mod=>{if(!model3dActive||model3dStage!=='viewer'||ticket!==model3dEpoch||!root.isConnected||!canModel3d())return;model3dInstance=mod.mount(root,{hideSelector:true,selection:model3dSelection,selectedParts:model3dViewParts,assemblyScope:model3dViewerFrom==='saved'?model3dCatalog.find(p=>p.code===activeFolder)?.id:model3dViewerFrom==='working'?workingAssemblyScope():undefined,live:model3dLive||model3dViewerFrom==='working',deferFirstRender:model3dLive,safeExplode:model3dLive&&model3dViewerFrom==='complete'});if(liveBar){const viewport=root.querySelector('.smb3d-viewport');if(viewport)viewport.append(liveBar.panel);startLivePolling(model3dInstance,root,liveBar,ticket);}else if(model3dViewerFrom==='working')applyWorkingSnapshot(model3dInstance,root,ticket)}).catch(e=>{if(model3dActive&&ticket===model3dEpoch&&root.isConnected)root.replaceChildren(node('div','message',e.message||'3D-модель недоступна'))});
}

 (async()=>{const callback=await finishWorkingGoogle();
 const params=new URLSearchParams(location.hash.slice(1));const p=params.get('part')||new URLSearchParams(location.search).get('part');const ids=(params.get('selection')||'').split(',').filter(id=>id!=='assembly'&&model3dById(id));const part=model3dById(p)||model3dCatalog.find(x=>x.code===p);
 const requestedFolder=params.get('folder');
 if(ids.length>1){model3dStage='viewer';model3dSelection='selection';model3dViewParts=ids;model3dChecked=new Set(ids)}else if(part){model3dStage='viewer';model3dSelection=part.id}
 if(model3dStage==='viewer'&&requestedFolder==='distributor')model3dViewerFrom='complete';
 render();
 if(callback?.error){workingError(callback.error);return}
 if(callback?.action==='photos'){await photoOpen(callback.folder);return}if(params.has('photos')){await photoOpen(params.get('photos'));return}if(callback?.action){await workingAction(callback.action,callback.ids,callback.folder);return}if(params.has('live')){await workingAction(requestedFolder==='distributor'?'fullAssembly':'live');return}
 if(model3dStage==='distributor'){
  // Download only, not execute: browsing the catalogue must remain responsive.
  const prefetchViewer=()=>{if(model3dPromise||window.smbManual3d||navigator.connection?.saveData)return;const l=node('link');l.rel='prefetch';l.as='script';l.href=bundle.viewer;document.head.append(l)};
  if(typeof requestIdleCallback==='function')requestIdleCallback(prefetchViewer,{timeout:1500});else setTimeout(prefetchViewer,800);
  if(requestedFolder==='distributor')model3dNavigate('complete');
  else if(requestedFolder==='working')workingAction('open');
  else if(isSavedName(requestedFolder))workingAction('openSaved',[],requestedFolder);
  else if(workingConfig)restoreWorkingSession().then(ok=>{if(ok&&!workingBusy&&model3dStage==='distributor')workingAction('folders')}).catch(()=>{});
 }else if(requestedFolder==='distributor'){model3dViewerFrom='complete';render()}else if(requestedFolder==='working')model3dViewerFrom='working';
 else if(isSavedName(requestedFolder)){activeFolder=requestedFolder;model3dViewerFrom='saved';render()}
 })().catch(e=>workingError(e.message||'Не удалось загрузить каталог.'));
})();
