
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
async function workingSetSession(s){if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('Не удалось войти в рабочую папку.');await workingVerifyOwner(s.user);workingSession={...s,expiresAt:Date.now()+1000*(Number(s.expires_in)||3600)}}
async function tryMainSession(){
 // Both applications share the same Pages origin and this exact Supabase project.
 // Borrow the existing access token only, never rotate its refresh token or write
 // anything into the main app's store, and verify the account before folder access.
 if(workingConfig?.url!=='https://gntmfiuqvjyfhgjrqxim.supabase.co')return false;
 let saved;try{saved=JSON.parse(localStorage.getItem('smb_personal_session_v1')||'null')}catch{return false}
 if(!saved?.access_token||Number(saved.expires_at)*1000<=Date.now()+30000)return false;
 try{const user=await workingRequest('/auth/v1/user',{authenticated:false,headers:{Authorization:'Bearer '+saved.access_token}});await workingVerifyOwner(user);workingSession={access_token:saved.access_token,user,expiresAt:Number(saved.expires_at)*1000,borrowed:true};return true}catch{return false}
}
async function workingLogin(){
 if(!workingConfig)throw Error('Рабочая папка ещё не подключена');
 if(workingAuthDialog)return workingAuthDialog.promise;
 let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});
 const d=node('dialog','smb3d-part-dialog smb3d-working-dialog');workingAuthDialog={d,promise};
 const head=node('div','smb3d-card-head');head.append(node('strong','','Рабочая папка'),model3dIconButton('Закрыть',closeIcon,()=>d.close()));
 const info=node('p','smb3d-working-note','Войдите под своим основным аккаунтом SMART BOWLING. Список деталей хранится на сервере, а не в браузере.');
 const f=node('form','smb3d-working-login'),email=node('input'),password=node('input'),err=node('p','smb3d-working-auth-error'),submit=node('button','smb3d-primary','Войти');
 email.type='email';email.required=true;email.placeholder='Email';email.autocomplete='username';email.setAttribute('aria-label','Email');password.type='password';password.required=true;password.placeholder='Пароль';password.autocomplete='current-password';password.setAttribute('aria-label','Пароль');submit.type='submit';err.setAttribute('role','alert');f.append(email,password,err,submit);
 const mainRetry=node('button','smb3d-select-all','Обновить вход'),mainInfo=node('p','smb3d-working-note','Если вы обычно входите через Google, войдите в SMART BOWLING в другой вкладке браузера и нажмите «Обновить вход».');mainRetry.type='button';mainRetry.onclick=async()=>{mainRetry.disabled=true;err.textContent='';try{if(!(await tryMainSession()))throw Error('Вход пока не найден. Проверьте, что SMART BOWLING открыт под вашим аккаунтом в этом же браузере.');success=true;resolve();d.close()}catch(e){err.textContent=e.message}finally{mainRetry.disabled=false}};
 d.append(head,info,f,mainInfo,mainRetry);document.body.append(d);
 let success=false;d.addEventListener('close',()=>{workingAuthDialog=null;password.value='';d.remove();if(!success){const e=Error('Вход отменён.');e.cancelled=true;reject(e)}},{once:true});
 f.onsubmit=async e=>{e.preventDefault();submit.disabled=true;err.textContent='';try{const s=await workingRequest('/auth/v1/token?grant_type=password',{method:'POST',body:{email:email.value.trim(),password:password.value},authenticated:false});await workingSetSession(s);success=true;password.value='';resolve();d.close()}catch(e){err.textContent=e.status===400||e.status===401?'Неверный email или пароль.':e.message}finally{submit.disabled=false}};d.showModal();return promise
}
async function ensureWorkingSession(){
 if(workingSession&&workingSession.expiresAt>Date.now()+30000)return;
 if(workingSession?.refresh_token&&!workingSession.borrowed){try{const s=await workingRequest('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:workingSession.refresh_token},authenticated:false});await workingSetSession(s);return}catch{workingSession=null;workingLoaded=false;model3dWorkingCodes=new Set();savedFolders=new Map()}}
 workingSession=null;if(await tryMainSession())return;await workingLogin();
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
 if(workingBusy)return;workingBusy=true;model3dApplySearch?.();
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
 }catch(e){if(e.status===401){workingSession=null;workingLoaded=false}if(!e.cancelled)workingError(e.message)}
 finally{workingBusy=false;model3dApplySearch?.()}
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

 const params=new URLSearchParams(location.hash.slice(1));const p=params.get('part')||new URLSearchParams(location.search).get('part');const ids=(params.get('selection')||'').split(',').filter(id=>id!=='assembly'&&model3dById(id));const part=model3dById(p)||model3dCatalog.find(x=>x.code===p);
 if(ids.length>1){model3dStage='viewer';model3dSelection='selection';model3dViewParts=ids;model3dChecked=new Set(ids)}else if(part){model3dStage='viewer';model3dSelection=part.id}render();
 const requestedFolder=params.get('folder');
 if(model3dStage==='distributor'){
  // Download only, not execute: browsing the catalogue must remain responsive.
  const prefetchViewer=()=>{if(model3dPromise||window.smbManual3d||navigator.connection?.saveData)return;const l=node('link');l.rel='prefetch';l.as='script';l.href=bundle.viewer;document.head.append(l)};
  if(typeof requestIdleCallback==='function')requestIdleCallback(prefetchViewer,{timeout:1500});else setTimeout(prefetchViewer,800);
  if(requestedFolder==='working')workingAction('open');
  else if(isSavedName(requestedFolder))workingAction('openSaved',[],requestedFolder);
  else if(workingConfig)tryMainSession().then(ok=>{if(ok&&!workingBusy&&model3dStage==='distributor')workingAction('folders')}).catch(()=>{});
 }else if(requestedFolder==='working')model3dViewerFrom='working';
 else if(isSavedName(requestedFolder)){activeFolder=requestedFolder;model3dViewerFrom='saved';render()}

})();
