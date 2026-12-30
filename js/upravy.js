// ---------- 🛠️ Úpravy pro správce: přepsat jakýkoli text na webu a měnit pořadí bloků ----------
// Texty: nastaveni/texty {map:{"původní text":"nový text"}}. Pořadí: nastaveni/poradi {map:{"stránka|kontejner":[klíče]}}.
(()=>{
const ORIG=new WeakMap();
const rec=id=>(typeof data!=='undefined'&&data.nastaveni||[]).find(x=>x.id===id)||{};
const tmap=()=>{const m=rec('texty').map;return m&&typeof m==='object'?m:{}};
const omap=()=>{const m=rec('poradi').map;return m&&typeof m==='object'?m:{}};
const isAdm=()=>{try{return !!canWrite&&!asVisitor}catch{return false}};
// text i s emoji, které na stránce nahradily ikony (js/ikony.js); part = pokračování textu za ikonou, patří k hlavnímu uzlu
const raw=n=>window.Ikony?Ikony.raw(n):n.data,put=(n,t)=>{if(window.Ikony)Ikony.set(n,t);else n.data=t},part=n=>!!window.Ikony&&Ikony.part(n);
const SKIP='script,style,textarea,input,select,canvas,svg,[data-noxl],.upr-ui,.fun-edit,.dlg-x';
// přepsat jde jen opravdový text (písmena, čísla, emoji), ne značky tlačítek jako křížek na zavření
const jeText=t=>/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(t);

// ===== Texty =====
function fixNode(n,map){
 const p=n.parentElement;if(!p||p.closest(SKIP)||part(n))return;
 const o=ORIG.has(n)?ORIG.get(n):raw(n),k=o.trim();if(!k)return;
 const v=jeText(k)&&Object.prototype.hasOwnProperty.call(map,k)?map[k]:null;
 if(v!=null&&v!==''){const nd=o.replace(k,()=>v);if(raw(n)!==nd){ORIG.set(n,o);put(n,nd)}}
 else if(ORIG.has(n)&&raw(n)!==o){put(n,o);ORIG.delete(n)}
}
function walk(root,map){
 if(!root)return;if(root.nodeType===3)return fixNode(root,map);if(root.nodeType!==1||root.closest?.(SKIP))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))fixNode(n,map);
}
let lastMap='{}';
const mo=new MutationObserver(ms=>{const map=tmap();if(!Object.keys(map).length&&lastMap==='{}')return;for(const m of ms)for(const n of m.addedNodes)walk(n,map)});
function textsChanged(){const map=tmap(),j=JSON.stringify(map);if(j!==lastMap){lastMap=j;walk(document.body,map)}}
const origOf=n=>ORIG.has(n)?ORIG.get(n):raw(n);

// ===== Pořadí =====
const pageKey=()=>{try{return page()}catch{return 'dashboard'}};
const TOP=':scope > :is(section,article,details,div.card,a.card,button.card,a.tipcta,div.hero,div.tiles,div.fun-grid,div.fun-top)';
const INNER=[['.stg','Sekce statistik'],['.fun-top','Smrček a hláška dne'],['.fun-grid','Hry'],['.grid2','Karty'],['.pgrid','Partneři'],['.tiles','Dlaždice']];
// Text pro klíč bloku: bez tlačítek a poznámek jen pro správce (✏️, „skryto“), ať je klíč stejný pro správce i návštěvníky.
const otext=el=>{if(!el)return '';let s='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())&&s.length<80){const p=n.parentElement,x=p&&p.closest('button,small,.fun-edit');if(x&&x!==el&&el.contains(x)||part(n))continue;s+=origOf(n)}return s.replace(/\s+/g,' ').trim()};
const DIST=['lastres','fun-mascot','fun-qday','goal','tipcta','hero','tiles','fun-grid','fun-top','ahero','trn','fun-tm'];
function keyOf(el,sibs){
 if(el.dataset.ok)return 'k:'+el.dataset.ok;if(el.id)return '#'+el.id;if(el.dataset.sec)return 's:'+el.dataset.sec;
 const c=[...el.classList].find(x=>DIST.includes(x));if(c&&sibs.filter(s=>s.classList.contains(c)).length===1)return 'c:'+c;
 const h=el.querySelector('h1,h2,h3,h4,summary,span,b');return 'h:'+(otext(h)||otext(el)).replace(/\d+/g,'#').slice(0,50);
}
const label=el=>{const h=el.querySelector('h1,h2,h3,h4,summary,b,span');let t=(h||el).textContent.replace(/✏️/g,'').replace(/\s+/g,' ').trim();
 if(!t)t=el.classList.contains('fun-grid')?'Mřížka s hrami':el.classList.contains('tiles')?'Dlaždice s čísly':el.classList.contains('fun-mascot')?'Maskot Smrček':'Blok';
 if(el.classList.contains('fun-grid'))t='🎮 Mřížka s hrami';if(el.classList.contains('fun-top'))t='🌲 Smrček a hláška dne';if(el.classList.contains('tiles')&&!h)t='🔢 Dlaždice s čísly';if(el.classList.contains('fun-mascot'))t='🌲 Maskot Smrček';
 return t.slice(0,70)};
// Najde všechny kontejnery na stránce, které jde přeskládat.
function containers(){
 const v=document.getElementById('view');if(!v)return [];const out=[],pg=pageKey();
 const top=[...v.querySelectorAll(TOP)];if(top.length>1)out.push({key:pg+'|top',name:'Bloky na stránce',el:v,items:top});
 for(const [sel,nm] of INNER)v.querySelectorAll(sel).forEach((c,i)=>{const items=[...c.children].filter(x=>x.nodeType===1);if(items.length<2)return;
  let h=c.previousElementSibling;while(h&&!/^H[1-4]$/.test(h.tagName)&&h.previousElementSibling&&!h.matches(TOP.replace(':scope > ','')))h=h.previousElementSibling;
  const hn=h&&/^H[1-4]$/.test(h.tagName)?h.textContent.replace(/✏️/g,'').trim():'';
  out.push({key:pg+'|'+sel.slice(1)+'#'+i,name:nm+(hn?': '+hn:''),el:c,items})});
 const menu=document.getElementById('menu');if(menu){const links=[...menu.querySelectorAll('a[href^="#"]')].filter(a=>a.parentElement===links0(menu));if(links.length>1)out.push({key:'menu2',name:'Záložky v menu (↳ = podkolonka)',el:links[0].parentElement,items:links,menu:true})}
 return out;
}
const links0=menu=>{const a=menu.querySelector('a[href^="#"]');return a?a.parentElement:null};
const mKey=(c,el,sibs)=>c.menu?'a:'+el.getAttribute('href'):keyOf(el,sibs);
function applyOne(c,saved){
 if(!saved||!saved.length)return;const items=c.items,keys=items.map(el=>mKey(c,el,items));
 let last=-1;const rank=keys.map((k,i)=>{const r=saved.indexOf(k);if(r>=0){last=r;return r}return last+.001*(i+1)});
 const sorted=items.map((el,i)=>[el,rank[i],i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0]);
 if(sorted.every((el,i)=>el===items[i]))return;
 const marks=items.map(el=>{const m=document.createComment('ord');el.before(m);return m});
 sorted.forEach((el,i)=>marks[i].replaceWith(el));c.items=sorted;
}
const MENU_DEF=['dashboard','aktuality','tipovacka','galerie','zabava','kalendar','statistiky','denik','trener','mapa','pokuty','onas','tym','partneri'].map(k=>'a:#'+k),MENU_SUB=['tipovacka','galerie','denik','trener','tym','partneri'];
const menuSub=o=>Array.isArray(o.menusub)?o.menusub:MENU_SUB;
function applyOrder(){const o=omap();for(const c of containers()){const s=o[c.key]||(c.key==='menu2'?MENU_DEF:null);if(s)applyOne(c,s)}
 const m=document.getElementById('menu');if(m){const sub=menuSub(o);m.querySelectorAll('a[href^="#"]').forEach(a=>a.classList.toggle('subm',sub.includes(a.getAttribute('href').slice(1))))}}

// ===== Ovládání pro správce =====
let mode=null,saveT=null,pendingOrder=null;
function ui(){
 let b=document.getElementById('upr-fab');
 if(!isAdm()){if(b)b.remove();document.getElementById('upr-bar')?.remove();document.body.classList.remove('upr-txt');mode=null;return}
 if(!b){b=document.createElement('div');b.id='upr-fab';b.className='upr-ui';
  b.innerHTML='<div class="upr-menu" hidden><button type="button" data-upr="txt">✏️ Upravit texty na stránce</button><button type="button" data-upr="ord">↕️ Pořadí na stránce</button></div><button type="button" class="upr-btn" data-upr="menu" aria-expanded="false" aria-label="Úpravy pro správce" title="Úpravy pro správce">🛠️</button>';
  document.body.append(b)}
}
function setMode(m){
 mode=m;document.body.classList.toggle('upr-txt',m==='txt');let bar=document.getElementById('upr-bar');
 if(m==='txt'){if(!bar){bar=document.createElement('div');bar.id='upr-bar';bar.className='upr-ui';document.body.append(bar)}
  bar.innerHTML='<span>✏️ Ťukni na text, který chceš změnit.</span><button type="button" class="pri" data-upr="done">Hotovo</button>'}
 else bar?.remove();
}
function textAt(e){
 let n=null;
 try{if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);n=r&&r.startContainer}else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(e.clientX,e.clientY);n=p&&p.offsetNode}}catch{}
 if(n&&window.Ikony)n=Ikony.main(n);
 if(n&&n.nodeType===3&&jeText(raw(n))&&e.target.contains(n)&&!n.parentElement.closest(SKIP))return n;
 const w=document.createTreeWalker(e.target,NodeFilter.SHOW_TEXT);let x;while((x=w.nextNode()))if(!part(x)&&jeText(raw(x))&&!x.parentElement.closest(SKIP))return x;return null;
}
function editText(node){
 const o=origOf(node).trim(),cur=raw(node).trim(),map=tmap(),has=Object.prototype.hasOwnProperty.call(map,o);
 const d=document.getElementById('dlg');
 d.innerHTML='<div data-noxl><h2>✏️ Upravit text</h2><p class="small mut">Změna platí všude na webu, kde je přesně stejný text. Čísla a jména, která web počítá sám, se mohou příště zase změnit.</p>'+
  '<p class="small" data-bezikon><b>Původní:</b> '+esc(o)+'</p><form id="uprf"><label>Nový text<textarea name="t" rows="3" maxlength="500">'+esc(cur)+'</textarea></label>'+
  '<p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit</button>'+(has?'<button type="button" data-upr="reset">↩ Vrátit původní</button>':'')+'<button type="button" data-close>Zrušit</button></div></form></div>';
 if(!d.open)d.showModal();
 const save=async v=>{const m=Object.fromEntries(Object.entries(tmap()).filter(([k])=>jeText(k)));if(v==null||v===o)delete m[o];else m[o]=v;try{await db.doc('nastaveni/texty').set({map:m});d.close()}catch{const er=document.getElementById('err');if(er)er.textContent='Uložení se nepovedlo. Zkus to znovu.'}};
 document.getElementById('uprf').onsubmit=e=>{e.preventDefault();const v=e.target.t.value.replace(/\s+/g,' ').trim();save(v||null)};
 d.querySelector('[data-upr=reset]')?.addEventListener('click',()=>save(null));
}
function orderDlg(){
 const d=document.getElementById('dlg'),cs=containers();armed=false;
 const html=cs.map((c,ci)=>'<section class="upr-grp"><h3>'+esc(c.name)+'</h3><ol class="upr-ord">'+c.items.map((el,i)=>'<li><span>'+esc(c.menu?el.textContent.trim():label(el))+'</span><span class="upr-arr"><button type="button" class="small" data-upr="up" data-c="'+ci+'" data-i="'+i+'" aria-label="Posunout nahoru"'+(i?'':' disabled')+'>⬆️</button><button type="button" class="small" data-upr="down" data-c="'+ci+'" data-i="'+i+'" aria-label="Posunout dolů"'+(i<c.items.length-1?'':' disabled')+'>⬇️</button>'+(c.menu&&i>0?'<button type="button" class="small" data-upr="sub" data-k="'+esc(el.getAttribute('href').slice(1))+'" aria-label="Podkolonka">'+(el.classList.contains('subm')?'⬅️':'↳')+'</button>':'')+'</span></li>').join('')+'</ol>'+
  '<button type="button" class="small" data-upr="reset-ord" data-c="'+ci+'">↩ Výchozí pořadí</button></section>').join('');
 d.innerHTML='<div data-noxl><h2>↕️ Pořadí na stránce</h2><p class="small mut">Posuň bloky šipkami. Ukládá se to hned a platí pro všechny návštěvníky. Skryté bloky zapneš v „Co uvidí návštěvníci“.</p>'+(html||'<p class="mut">Na téhle stránce není co přeskládat.</p>')+
  '<p id="uprmsg" class="small" role="status"></p><div class="row"><button type="button" data-close>Hotovo</button></div></div>';
 if(!d.open)d.showModal();d._upr=cs;
}
function moveItem(ci,i,dir){
 const d=document.getElementById('dlg'),cs=d._upr||containers(),c=cs[ci];if(!c)return;const j=i+dir;if(j<0||j>=c.items.length)return;
 const keys=c.items.map(el=>mKey(c,el,c.items));[keys[i],keys[j]]=[keys[j],keys[i]];
 const o={...omap(),...(pendingOrder||{})};o[c.key]=keys;pendingOrder=o;applyOne(c,keys);const sc=d.scrollTop;orderDlg();d.scrollTop=sc;
 const msg=document.getElementById('uprmsg');if(msg)msg.textContent='Ukládám…';
 clearTimeout(saveT);saveT=setTimeout(async()=>{const map=pendingOrder;pendingOrder=null;try{await db.doc('nastaveni/poradi').set({map});const m2=document.getElementById('uprmsg');if(m2)m2.textContent='✓ Uloženo.'}catch{const m2=document.getElementById('uprmsg');if(m2)m2.textContent='Uložení se nepovedlo. Zkus to znovu.'}},500);
}
function toggleSub(k){
 const d=document.getElementById('dlg'),o={...omap(),...(pendingOrder||{})},sub=[...menuSub(o)],i=sub.indexOf(k);if(i>=0)sub.splice(i,1);else sub.push(k);
 o.menusub=sub;pendingOrder=o;applyOrder();const sc=d.scrollTop;orderDlg();d.scrollTop=sc;
 const msg=document.getElementById('uprmsg');if(msg)msg.textContent='Ukládám…';
 clearTimeout(saveT);saveT=setTimeout(async()=>{const map=pendingOrder;pendingOrder=null;try{await db.doc('nastaveni/poradi').set({map});const m2=document.getElementById('uprmsg');if(m2)m2.textContent='✓ Uloženo.'}catch{const m2=document.getElementById('uprmsg');if(m2)m2.textContent='Uložení se nepovedlo.'}},500);
}
async function resetOrder(ci){
 const d=document.getElementById('dlg'),c=(d._upr||containers())[ci];if(!c)return;const o={...omap(),...(pendingOrder||{})};delete o[c.key];if(c.menu)delete o.menusub;pendingOrder=null;clearTimeout(saveT);
 try{await db.doc('nastaveni/poradi').set({map:o});render();orderDlg()}catch{const m=document.getElementById('uprmsg');if(m)m.textContent='Uložení se nepovedlo.'}
}
document.addEventListener('click',e=>{
 const u=e.target.closest('[data-upr]');
 if(u&&isAdm()){const a=u.dataset.upr;
  if(a==='menu'){const m=document.querySelector('#upr-fab .upr-menu');m.hidden=!m.hidden;u.setAttribute('aria-expanded',String(!m.hidden));return}
  if(a==='txt'){document.querySelector('#upr-fab .upr-menu').hidden=true;setMode('txt');return}
  if(a==='ord'){document.querySelector('#upr-fab .upr-menu').hidden=true;setMode(null);orderDlg();return}
  if(a==='done'){setMode(null);return}
  if(a==='up'||a==='down'){moveItem(+u.dataset.c,+u.dataset.i,a==='up'?-1:1);return}
  if(a==='sub'){toggleSub(u.dataset.k);return}
  if(a==='reset-ord'){resetOrder(+u.dataset.c);return}
  return}
 if(mode!=='txt'||!isAdm())return;
 if(e.target.closest('.upr-ui,[data-noxl]')||e.target.closest('input,textarea,select'))return;
 // otevřené okno s úpravou: křížek ho zavře, ťuknutí vedle nic nedělá, ať se rozepsaný text neztratí
 const okno=document.getElementById('dlg');if(okno&&okno.open&&okno.contains(e.target)&&okno.querySelector('#uprf')){if(!e.target.closest('.dlg-x')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}return}
 const n=textAt(e);e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 if(n)editText(n);
},true);
// Při úpravě textů nic jiného na webu nereaguje na klepnutí (odkazy, tlačítka, rozbalování).
for(const t of ['pointerdown','mousedown','touchstart'])document.addEventListener(t,e=>{if(mode==='txt'&&isAdm()&&!e.target.closest('.upr-ui,[data-noxl],input,textarea,select'))e.stopPropagation()},true);

function after(){applyOrder();textsChanged();ui();if(mode==='txt'&&!isAdm())setMode(null)}
mo.observe(document.documentElement,{childList:true,subtree:true});
window.Upravy={after,applyOrder};
})();
