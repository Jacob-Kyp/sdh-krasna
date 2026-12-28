/* ============================================================================
   SDH Krásná – NOVÝ VZHLED (část 1): chování
   Nic v logice webu nemění. Jen pozoruje, co web vykreslil do #view, a přidá:
   záři v pozadí (jiná barva na každé stránce), postupné objevování karet,
   počítání čísel od nuly, plynulé rozbalování kolonek, posuvný přepínač
   Muži | Dorost | Obojí a vypínač „Zobrazit plánované“.
   VYPNUTÍ: smazat z index.html řádek s js/vzhled.js a css/vzhled.css,
   nebo na jednom zařízení otevřít web s ?vzhled=off (zpět ?vzhled=on).
   ========================================================================== */
(()=>{
'use strict';
// --- zapnuto / vypnuto ---
try{
  const q=new URLSearchParams(location.search).get('vzhled');
  if(q==='off')localStorage.setItem('sdh-vzhled','off');
  if(q==='on')localStorage.removeItem('sdh-vzhled');
}catch{}
let off=false;try{off=localStorage.getItem('sdh-vzhled')==='off'}catch{}
if(off)return;
document.documentElement.classList.add('vz');

const RM=matchMedia('(prefers-reduced-motion: reduce)');
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];

// Barvy záře na jednotlivých stránkách (žlutá zůstává u Dashboardu)
const ORB={dashboard:['#facc15','#f97316'],aktuality:['#f97316','#facc15'],tipovacka:['#facc15','#22d3ee'],zabava:['#a855f7','#facc15'],
 kalendar:['#f97316','#ef4444'],trener:['#3b82f6','#22d3ee'],statistiky:['#3b82f6','#facc15'],tym:['#22c55e','#facc15'],
 mapa:['#14b8a6','#3b82f6'],galerie:['#ec4899','#facc15'],onas:['#ef4444','#facc15'],partneri:['#facc15','#22c55e'],prehled:['#facc15','#22d3ee'],ucast:['#22c55e','#3b82f6'],vyzva:['#22d3ee','#3b82f6'],vystroj:['#f97316','#facc15'],ankety:['#a855f7','#3b82f6'],pravidla:['#3b82f6','#facc15'],pokuty:['#22c55e','#facc15'],zprava:['#3b82f6','#f97316']};

const ICONS=[['docházka','M9 3h6v3H9zM6 5h12v16H6zM9 12h6M9 16h4'],['tréninky','M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12'],['porovnání sezón','M5 5h14v15H5zM5 10h14M9 3v4M15 3v4'],['srovnání dvou','M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4'],['průběh','M3 3v18h18M7 15l4-4 3 3 5-6'],['podíl','M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z'],['vývoj časů','M3 3v18h18M7 15l4-4 3 3 5-6'],['ztráta','M3 7l6 6 4-4 8 8M21 11v6h-6'],['rekordy','M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],['síň slávy','M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3'],['lig','M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z'],['mezičas','M12 8v5l3 2M9 2h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'],['povrch','M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'],['souboj světla','M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z'],['variant','M4 12h16M4 6h10M4 18h7'],['proud','M5 5l14 14M19 5L5 19'],['karty','M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-2a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8'],['absent','M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8'],['hříchů','M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11'],['zdržení','M12 3l10 18H2zM12 10v5M12 18v.01'],['náklady','M12 3a8 3 0 1 0 0 6 8 3 0 0 0 0-6zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6'],['záloha','M5 4h11l3 3v13H5zM8 4v5h7M8 20v-6h8v6']];
const IC={
 rules:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12l1.500 1.500L13 11M9 17h6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.600-6.500 8-6.500s8 2.500 8 6.500"/>',calok:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15.500l2 2 4-4"/>',snow:'<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10"/><path d="m9 4 3 2.500L15 4M9 20l3-2.500 3 2.500"/>',
 shirt:'<path d="M20.400 3.500 16 2a4 4 0 0 1-8 0L3.600 3.500a2 2 0 0 0-1.300 2.200l.6 3.500a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.100a1 1 0 0 0 1-.8l.6-3.500a2 2 0 0 0-1.300-2.200z"/>',vote:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
 gear:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
 home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',news:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/>',
 game:'<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="12" r=".6"/><circle cx="18" cy="14" r=".6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 dumb:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.8 0 5 2 5 5"/>',
 map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',img:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',truck:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
 coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.100 2-2.500 2c-1.100 0-2-.4-2.500-1.200M12 6.500V8M12 16v1.500"/>',heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',chev:'<path d="m6 9 6 6 6-6"/>',pin:'<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>'};
const NAVIC={sprava:'gear',dashboard:'home',aktuality:'news',tipovacka:'target',zabava:'game',kalendar:'cal',denik:'dumb',statistiky:'chart',trener:'search',tym:'users',mapa:'map',galerie:'img',onas:'truck',partneri:'heart',pokuty:'coin',prehled:'user',ucast:'calok',vyzva:'snow',vystroj:'shirt',ankety:'vote',pravidla:'rules','poslat-fotku':'cam'};
function iconize(n){return '<svg width="'+n[1]+'" height="'+n[1]+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n[0]]+'</svg>'}
const MENU_ORDER=['sprava','dashboard','aktuality','tipovacka','galerie','zabava','kalendar','statistiky','denik','trener','mapa','onas','tym','partneri'],MENU_SUB=new Set(['tipovacka','galerie','denik','trener','tym','partneri']);
function menuOrder(){
  const nav=$('#menu');if(!nav)return;const key=a=>(a.getAttribute('href')||'').replace('#','');
  const links=$$('a[href^="#"]',nav).filter(a=>a.parentElement===nav);if(!links.length)return;
  links.forEach(a=>a.classList.toggle('subm',MENU_SUB.has(key(a))));
  const want=[...links].sort((a,b)=>{const x=MENU_ORDER.indexOf(key(a)),y=MENU_ORDER.indexOf(key(b));return (x<0?99:x)-(y<0?99:y)});
  if(want.every((a,i)=>a===links[i]))return;
  const anchor=$('a.insta',nav);want.forEach(a=>nav.insertBefore(a,anchor||null));
}
function menuIcons(){
  const nav=$('#menu');if(!nav||nav.dataset.vzi)return;nav.dataset.vzi='1';
  const br=$('.brand',nav);if(br&&!$('.vz-logo',nav))br.insertAdjacentHTML('beforebegin','<img class="vz-logo" src="obrazky/erb.png" alt="" width="52" height="52">');
  $$('a',nav).forEach(a=>{
    if(a.classList.contains('insta')){a.innerHTML=iconize(['ig',18])+' Náš Instagram';return}
    const k=(a.getAttribute('href')||'').replace('#','');const ic=NAVIC[k];if(!ic)return;
    const t=a.textContent.replace(/^[^\p{L}]+/u,'').trim();
    a.innerHTML=iconize([ic,18])+'<span>'+t+'</span>'+(k==='denik'?'<em class="vz-new">NOVÉ</em>':'')+(k==='sprava'?'<span id="spbadge" class="spbadge" hidden></span>':'');
  });
}
let view=null,obs=null,busy=false;
let lastPage=null,introduced=false,lastInput=-1e9;

// která stránka je zrovna vidět (web si ji označí v menu přes aria-current)
function pageKey(){
  const a=$('#menu a[aria-current]');
  if(a&&a.hash)return a.hash.slice(1);
  const h=location.hash.slice(1).split('-')[0];
  return h||'dashboard';
}
function setOrbs(pk){
  const o=ORB[pk]||ORB.dashboard,r=document.documentElement.style;
  r.setProperty('--o1',o[0]);r.setProperty('--o2',o[1]);
}

// ---------- počítání čísel od nuly ----------
// bere jen jednoduché hodnoty: 17,11 · 4× · 90 % · ≈ 1 234 km · 12 b (ne „3 / 5“ ani texty)
const NUM=/^(\s*[≈~]\s*)?(\d{1,3}(?:[\s\u00a0]\d{3})+|\d+)(?:,(\d+))?(\s*(?:%|×|km|b|s))?\s*$/;
function countUp(el){
  const final=el.dataset.vfinal??el.textContent;
  const m=NUM.exec(final);
  if(!m||el.childNodes.length!==1||el.firstChild.nodeType!==3)return;
  el.dataset.vfinal=final;
  const dec=m[3]?m[3].length:0,spaced=/[\s\u00a0]/.test(m[2]),pre=m[1]||'',suf=m[4]||'';
  const to=parseFloat(m[2].replace(/[\s\u00a0]/g,'')+(m[3]?'.'+m[3]:''));
  if(!isFinite(to)||RM.matches)return;
  const node=el.firstChild;
  const f=v=>pre+(dec?v.toFixed(dec).replace('.',','):spaced?Math.round(v).toLocaleString('cs-CZ'):String(Math.round(v)))+suf;
  const t0=performance.now(),dur=1100;
  node.nodeValue=f(0);
  const step=t=>{
    if(!node.isConnected)return;
    const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);
    node.nodeValue=k<1?f(to*e):final;
    if(k<1)requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const COUNTABLE='.tile b,.hero b,.goalbig,.lrv,.dn>b,.lrhead b';
function replay(root){
  $$('*',root).forEach(e=>{if(getComputedStyle(e).animationName!=='none'){e.style.animation='none';void e.offsetWidth;e.style.animation=''}});
}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.fold')&&d.open){replay(d);countAll(d)}},true);
function countAll(root){$$(COUNTABLE,root).forEach(countUp)}

// ---------- postupné objevování karet ----------
function stagger(root){
  if(RM.matches)return;
  let i=0;
  $$('.card,.hero,.tile,.race,.day,.tipcta,.news',root).forEach(el=>{
    if(el.closest('.v-fc,dialog'))return;
    if(el.parentElement&&el.parentElement.closest('.card,.tile'))return;   // vnořené nechat s rodičem
    el.classList.add('v-in');el.style.animationDelay=Math.min(i++,12)*55+'ms';
  });
}

// ---------- plynulé rozbalování (details.fold ve Statistikách) ----------
function wrapFold(d){
  if(d.classList.contains('v-fold'))return;
  const s=d.querySelector(':scope>summary');if(!s)return;
  const fb=document.createElement('div'),fc=document.createElement('div'),fi=document.createElement('div');
  fb.className='v-fb';fc.className='v-fc';fi.className='v-fi';
  while(s.nextSibling)fi.appendChild(s.nextSibling);
  fc.appendChild(fi);fb.appendChild(fc);d.appendChild(fb);d.classList.add('v-fold');
}
function openFold(d){
  clearTimeout(d._vt);
  if(d.open&&!d.classList.contains('v-closing'))return;
  d.classList.remove('v-closing');
  if(d.open)return;                                   // šlo se zavírat, jen se to obrátí
  const fb=d.querySelector(':scope>.v-fb');
  if(!fb||RM.matches){d.open=true;return}
  fb.classList.add('v-pre');
  d.open=true;
  void fb.offsetHeight;                                // prohlížeč musí vidět stav 0fr
  fb.classList.remove('v-pre');
  countAll(d);
}
function closeFold(d){
  clearTimeout(d._vt);
  if(!d.open||d.classList.contains('v-closing'))return;
  const fb=d.querySelector(':scope>.v-fb');
  if(!fb||RM.matches){d.open=false;return}
  d.classList.add('v-closing');
  const done=()=>{clearTimeout(d._vt);fb.removeEventListener('transitionend',te);if(d.classList.contains('v-closing')){d.classList.remove('v-closing');d.open=false}};
  const te=e=>{if(e.target===fb&&e.propertyName==='grid-template-rows')done()};
  fb.addEventListener('transitionend',te);
  d._vt=setTimeout(done,700);
}
document.addEventListener('click',e=>{
  if(document.body.classList.contains('upr-txt'))return;    // při úpravě textů nechat na 🛠️
  // „Rozbalit vše“ / „Sbalit vše“ – kolonky jdou po jedné
  const fb=e.target.closest('button[data-fold]');
  if(fb){
    const open=fb.dataset.fold==='1',all=$$('details.v-fold[data-sec]');
    if(!all.length)return;
    e.preventDefault();e.stopPropagation();
    all.forEach((d,i)=>setTimeout(()=>open?openFold(d):closeFold(d),RM.matches?0:i*70));
    return;
  }
  // klepnutí na hlavičku kolonky
  const s=e.target.closest('details.v-fold>summary');
  if(s&&!e.target.closest('a,button,input,select,textarea,label')){
    e.preventDefault();
    const d=s.parentElement;
    d.open&&!d.classList.contains('v-closing')?closeFold(d):openFold(d);
  }
},true);

// ---------- posuvný přepínač (z výběru kategorie) ----------
const segMem={};
function placePill(seg,now){
  const b=$('[aria-pressed=true]',seg),p=$('.v-pill',seg);if(!b||!p)return;
  if(now)p.classList.add('v-now');
  p.style.left=b.offsetLeft+'px';p.style.width=b.offsetWidth+'px';
  if(now){void p.offsetWidth;p.classList.remove('v-now')}
}
function buildSeg(sel){
  const key=sel.dataset.f,cur=sel.value;
  const seg=document.createElement('div');
  seg.className='v-seg';seg.setAttribute('role','group');seg.setAttribute('aria-label',sel.getAttribute('aria-label')||'Přepínač');
  seg.dataset.vseg=key;
  seg.innerHTML=[...sel.options].map(o=>'<button type="button" data-vv="'+o.value.replace(/"/g,'&quot;')+'" aria-pressed="'+(o.value===cur)+'">'+
    (o.value===''?'Obojí':o.textContent.replace(/</g,'&lt;'))+'</button>').join('')+'<i class="v-pill" aria-hidden="true"></i>';
  sel.classList.add('v-hid');sel.dataset.v='1';
  sel.parentNode.insertBefore(seg,sel);
  const mem=segMem[key];
  if(mem&&mem.pk===lastPage&&mem.v!==cur&&!RM.matches){
    const p=$('.v-pill',seg);                         // začít na staré poloze a sklouznout na novou
    p.classList.add('v-now');p.style.left=mem.l+'px';p.style.width=mem.w+'px';void p.offsetWidth;
    p.classList.remove('v-now');placePill(seg,false);
  }else placePill(seg,true);
  const b=$('[aria-pressed=true]',seg);
  segMem[key]={v:cur,l:b?b.offsetLeft:0,w:b?b.offsetWidth:0,pk:lastPage};
}
document.addEventListener('click',e=>{
  const b=e.target.closest('.v-seg button[data-vv]');if(!b)return;
  const seg=b.closest('.v-seg'),sel=seg.nextElementSibling;
  if(!sel||sel.tagName!=='SELECT'||sel.value===b.dataset.vv)return;
  sel.value=b.dataset.vv;
  sel.dispatchEvent(new Event('change',{bubbles:true}));   // web si přepne filtr jako při klepnutí na výběr
  if(seg.isConnected){                                      // web nic nepřekreslil: přepnout aspoň vzhled
    $$('button',seg).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    placePill(seg,false);
  }
});

// ---------- vypínač „Zobrazit plánované“ ----------
const swMem={};
function buildSwitch(b){
  const key=b.hasAttribute('data-planned')?'planned':'sw',on=b.classList.contains('on');
  b.dataset.v='1';b.classList.add('v-sw');b.setAttribute('role','switch');b.setAttribute('aria-checked',String(on));
  const trk=document.createElement('span');trk.className='v-trk';trk.setAttribute('aria-hidden','true');trk.innerHTML='<i></i>';
  b.insertBefore(trk,b.firstChild);
  const prev=swMem[key];
  if(prev!==undefined&&prev!==on&&!RM.matches){
    trk.classList.add('v-now');b.classList.toggle('v-on',prev);void trk.offsetWidth;trk.classList.remove('v-now');
    void trk.offsetWidth;b.classList.toggle('v-on',on);
  }else b.classList.toggle('v-on',on);
  swMem[key]=on;
}

// ---------- hlavní smyčka: co se právě vykreslilo ----------
function enhance(){
  if(!view)return;
  busy=true;
  try{
    const pk=pageKey();document.body.classList.toggle('vz-map',pk==='mapa');
    const status=$('#status');
    const ready=!status||status.hidden;
    const pageChanged=pk!==lastPage;
    if(pageChanged){lastPage=pk;setOrbs(pk)}
    menuIcons();
    $$('#view table:not([data-vzn])').forEach(t=>{t.dataset.vzn='1';const rows=[...t.rows];if(rows.length<2)return;const n=Math.max(...rows.map(r=>r.cells.length));for(let c=1;c<n;c++){const cells=rows.slice(1).map(r=>r.cells[c]).filter(Boolean);if(cells.length&&cells.every(x=>/^[\s\d,.:%×–\-+≈/skmb]*$/i.test(x.textContent))){rows.forEach(r=>r.cells[c]&&r.cells[c].classList.add('vz-num'))}}});
    if(pk==='dashboard'&&!$('.vz-dgrid')){const cd=[...view.children].find(e=>e.matches?.('button.race')&&/DALŠÍ ZÁVOD/i.test(e.textContent)),lr=$('.lastres',view);if(cd&&lr&&lr.parentNode===view){const g=document.createElement('div');g.className='vz-dgrid';view.insertBefore(g,cd);g.appendChild(cd);g.appendChild(lr)}}
    if(pk==='tym'&&window.Fx&&Fx.restyleTeam)Fx.restyleTeam();
    if(pk==='statistiky'){const fs=$$('details.fold');if(fs.length>2){const O=['síň slávy','průběh','podíl','porovnání sezón','srovnání dvou','rekordy','přehled po ligách','mezičas','povrch','denní','proud','zdržení','hříchů'],rk=d=>{const t=d.querySelector('summary h2')?.textContent.toLowerCase()||'';const x=O.findIndex(o=>t.includes(o));return x<0?99:x},want=fs.map((d,k)=>[rk(d),k,d]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);if(want.some((d,k)=>d!==fs[k])){const par=fs[0].parentNode,anchor=document.createComment('');par.insertBefore(anchor,fs[0]);want.forEach(d=>par.insertBefore(d,anchor));anchor.remove()}}}
    if(pk==='statistiky')$$('details.fold>summary>h2').forEach(h=>{if(h.dataset.ic)return;h.dataset.ic='1';h.firstChild&&h.firstChild.nodeType===3&&(h.firstChild.textContent=h.firstChild.textContent.replace(/^[^\p{L}\p{N}]+/u,''));const t=h.textContent.trim().toLowerCase(),m=ICONS.find(x=>t.includes(x[0]));if(m)h.insertAdjacentHTML('afterbegin','<svg class="vz-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+m[1]+'"/></svg>')});
    if(window.Ikony)Ikony.flush();
    const intro=ready&&(pageChanged||!introduced);
    const userDriven=performance.now()-lastInput<700;
    if(ready)introduced=true;

    $$('details.fold',view).forEach(wrapFold);
    $$('select[data-f="c"]:not([data-v])',view).forEach(buildSeg);
    $$('button[data-planned]:not([data-v])',view).forEach(buildSwitch);

    if(intro){stagger(view);countAll(view)}
    else if(userDriven){countAll(view);view.classList.remove('v-fade');void view.offsetWidth;if(!RM.matches)view.classList.add('v-fade')}
  }finally{
    if(obs)obs.takeRecords();                       // vlastní úpravy nespouštějí smyčku znovu
    busy=false;
  }
}

function init(){
  view=$('#view');if(!view)return;
  // záře v pozadí
  const o=document.createElement('div');o.className='v-orbs';o.setAttribute('aria-hidden','true');o.innerHTML='<i class="o1"></i><i class="o2"></i>';
  document.body.insertBefore(o,document.body.firstChild);
  // písmo z návrhu (Outfit i s normální tloušťkou 400); když se nenačte, zůstane původní
  const f=document.createElement('link');f.rel='stylesheet';
  f.href='https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Barlow+Condensed:wght@600;700;800&display=swap';
  document.head.appendChild(f);
  // „klepl uživatel“ – jen klepnutí a změna výběru (psaní do hledání čísla znovu nepočítá)
  for(const t of['pointerdown','change','click'])addEventListener(t,()=>{lastInput=performance.now()},true);
  obs=new MutationObserver(()=>{if(!busy)enhance()});
  obs.observe(view,{childList:true,subtree:true});
  addEventListener('resize',()=>$$('.v-seg',view).forEach(s=>placePill(s,true)));
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>$$('.v-seg',view).forEach(s=>placePill(s,true)));
  enhance();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
