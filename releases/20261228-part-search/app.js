
(()=>{'use strict';
const bundle=window.smb3dBundle,model3dCatalog=bundle.parts;
const $=id=>document.getElementById(id),node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let model3dActive=true,model3dStage='distributor',model3dSelection='assembly',model3dChecked=new Set(),model3dViewParts=[],model3dScroll=0,model3dViewerFrom='distributor',model3dDialog=null,model3dInstance=null,model3dPromise=null,model3dEpoch=0;
let model3dQuery='',model3dSearchOpen=false,model3dApplySearch=null;
const normalizePartNumber=v=>String(v).replace(/[\s\u002d\u2010-\u2015\u2212]/g,'');
const canModel3d=()=>true,model3dParts=model3dCatalog.filter(p=>p.id!=='assembly'),model3dById=id=>model3dCatalog.find(p=>p.id===id),
 model3dVisible=()=>{const q=normalizePartNumber(model3dQuery);return model3dParts.filter(p=>!q||normalizePartNumber(p.code).includes(q))},
 model3dSelected=()=>model3dParts.filter(p=>model3dChecked.has(p.id)).map(p=>p.id);
const model3dAtlasCols=4,model3dAtlasRows=Math.ceil((Math.max(...model3dCatalog.map(p=>p.preview))+1)/4);
const model3dListScroll=stage=>stage==='distributor'?model3dScroll:0;
const model3dSvg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const model3dCube=model3dSvg('<path d="m12 3 9 5v8l-9 5-9-5V8Zm0 10 9-5M12 13 3 8m9 5v8"/>');
const closeIcon=model3dSvg('<path d="m6 6 12 12M18 6 6 18"/>');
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
 ensureModel3dSearch();const b=$('search3d'),box=$('search3dField'),input=$('search3dInput'),clear=$('search3dClear'),show=model3dStage==='distributor',open=show&&model3dSearchOpen;
 b.hidden=!show;box.hidden=!open;$('crumbs').hidden=open;b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Закрыть поиск':'Поиск по номеру');b.title=open?'Закрыть поиск':'Поиск по номеру';b.innerHTML=open?closeIcon:searchIcon;
 input.value=model3dQuery;clear.hidden=!model3dQuery;
}
function render(){const bar=$('crumbs');bar.replaceChildren();const add=(label,fn)=>{if(bar.children.length)bar.append(node('span','sep','›'));const a=node(fn?'button':'span',fn?'':'current',label);if(fn)a.onclick=fn;bar.append(a)};
 add('3D-модели',model3dStage==='viewer'?()=>model3dNavigate('distributor'):null);if(model3dStage==='viewer')add(model3dLabel());bar.scrollLeft=bar.scrollWidth;
 $('close3d').innerHTML=closeIcon;$('close3d').hidden=model3dStage!=='viewer';$('close3d').onclick=model3dBack;renderSearchHeader();renderModel3d();
}
function saveRoute(){let h=model3dStage==='viewer'?(model3dSelection==='selection'?'selection='+model3dViewParts.join(','):'part='+model3dSelection):'';history.replaceState(null,'',location.pathname+location.search+(h?'#'+h:''))}
function model3dNavigate(stage){
 if(!model3dActive||!canModel3d())return;
 if(model3dStage==='distributor')model3dScroll=$('workspace').scrollTop;
 
 unloadModel3d();model3dStage=stage==='viewer'?'viewer':'distributor';render();$('workspace').scrollTop=model3dListScroll(stage);saveRoute();
}
function model3dBack(){if(model3dStage==='viewer')model3dNavigate('distributor')}
function model3dOpenViewer(id,selectedIds=[]){
 if(!model3dActive||!canModel3d())return;
 const ids=[...new Set(selectedIds.filter(x=>x!=='assembly'&&model3dById(x)))];
 if(id==='selection'){if(!ids.length)return;if(ids.length===1)id=ids[0]}
 else if(!model3dById(id))return;
 model3dViewerFrom='distributor';model3dSelection=id;model3dViewParts=id==='selection'?ids:[];model3dNavigate('viewer');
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
 const grid=node('div','smb3d-parts-grid'),empty=node('div','smb3d-search-empty','Детали с таким номером не найдены'),checks=new Map();
 function refresh(){
  const n=checkedHere().length,total=model3dSelected().length,filtering=!!normalizePartNumber(model3dQuery);
  all.textContent=visible.length&&n===visible.length?'Снять все':'Выбрать все';all.disabled=!visible.length;
  count.textContent=filtering?'Найдено · '+visible.length:total?('Выбрано '+total+' из '+model3dParts.length):('Детали · '+model3dParts.length);
  go.innerHTML=model3dCube+'<span>3D'+(total?' ('+total+')':'')+'</span>';go.disabled=!total;
  for(const [id,{check,card}] of checks){check.checked=model3dChecked.has(id);card.classList.toggle('chosen',check.checked)}
 }
 function applySearch(){visible=model3dVisible();const matches=new Set(visible.map(p=>p.id));for(const [id,{card}] of checks)card.hidden=!matches.has(id);empty.hidden=visible.length>0;refresh()}
 model3dApplySearch=applySearch;
 all.onclick=()=>{if(checkedHere().length===visible.length)for(const p of visible)model3dChecked.delete(p.id);else for(const p of visible)model3dChecked.add(p.id);refresh()};
 go.onclick=()=>model3dOpenViewer('selection',model3dSelected());bar.append(all,count,go);shell.append(bar,grid,empty);
 for(const p of model3dParts){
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
 const ticket=++model3dEpoch;content.className='model3d-view';const root=node('div','smb3d-root');content.replaceChildren(root);
 loadModel3d().then(mod=>{if(!model3dActive||model3dStage!=='viewer'||ticket!==model3dEpoch||!root.isConnected||!canModel3d())return;model3dInstance=mod.mount(root,{hideSelector:true,selection:model3dSelection,selectedParts:model3dViewParts})}).catch(e=>{if(model3dActive&&ticket===model3dEpoch&&root.isConnected)root.replaceChildren(node('div','message',e.message||'3D-модель недоступна'))});
}

 const params=new URLSearchParams(location.hash.slice(1));const p=params.get('part')||new URLSearchParams(location.search).get('part');const ids=(params.get('selection')||'').split(',').filter(id=>id!=='assembly'&&model3dById(id));const part=model3dById(p)||model3dCatalog.find(x=>x.code===p);
 if(ids.length>1){model3dStage='viewer';model3dSelection='selection';model3dViewParts=ids;model3dChecked=new Set(ids)}else if(part){model3dStage='viewer';model3dSelection=part.id}render();
})();
