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
 mapa:['#14b8a6','#3b82f6'],galerie:['#ec4899','#facc15'],onas:['#ef4444','#facc15'],partneri:['#facc15','#22c55e'],zprava:['#3b82f6','#f97316']};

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
const COUNTABLE='.tile b,.hero b,.goalbig,.lrv';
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
    const pk=pageKey();
    const status=$('#status');
    const ready=!status||status.hidden;
    const pageChanged=pk!==lastPage;
    if(pageChanged){lastPage=pk;setOrbs(pk)}
    if(pk==='statistiky'){const fs=$$('details.fold');if(fs.length>2){const O=['síň slávy','průběh','podíl','porovnání sezón','rekordy','přehled po ligách','mezičas','povrch','denní','proud','zdržení','hříchů'],rk=d=>{const t=d.querySelector('summary h2')?.textContent.toLowerCase()||'';const x=O.findIndex(o=>t.includes(o));return x<0?99:x},want=fs.map((d,k)=>[rk(d),k,d]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);if(want.some((d,k)=>d!==fs[k])){const par=fs[0].parentNode,anchor=document.createComment('');par.insertBefore(anchor,fs[0]);want.forEach(d=>par.insertBefore(d,anchor));anchor.remove()}}}
    if(pk==='statistiky')$$('details.fold>summary>h2').forEach(h=>{if(h.dataset.ic)return;h.dataset.ic='1';const t=h.textContent.trim().toLowerCase();const m=[['docházka','📋'],['tréninky','🏋️'],['porovnání sezón','🗓️'],['průběh','📈'],['podíl','🥧'],['vývoj časů','📈'],['ztráta','📉'],['rekordy','📍'],['síň slávy','🏛️'],['lig','🏆'],['mezičas','⏱️'],['povrch','🧱'],['denní','🌓'],['variant','🔀'],['proud','⚔️'],['karty','🃏'],['absent','🚫'],['hříchů','📕'],['zdržení','⚠️'],['náklady','💰'],['záloha','💾']].find(x=>t.includes(x[0]));if(m&&!/^\p{Extended_Pictographic}/u.test(h.textContent.trim()))h.insertAdjacentHTML('afterbegin','<span class="vz-ic" aria-hidden="true">'+m[1]+'</span> ')});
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
