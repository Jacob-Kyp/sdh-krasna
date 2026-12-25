// SDH Krásná – stopky na trénink (záložka AI Trenér). Měří v telefonu, pokusy zůstanou i po obnovení stránky,
// správce je jedním tlačítkem zapíše do Tréninkového deníku (pole utoky_list u tréninku).
/* global data,esc,canWrite,asVisitor,db,today,training,byDate,attacks */
(()=>{
'use strict';
const TYPY=['Plný útok','Koš','Náběr','Sestřik','Jiné'],SPL=['koš','voda ve stroji','rozdělovač','výstřik'],KEY='sdh-stopky';
const S={typ:'Plný útok',t0:0,run:false,sp:[],skip:0,last:0,list:[],kam:'',msg:'',saved:'',busy:false};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&Array.isArray(o.list)){S.list=o.list.slice(0,60);if(TYPY.includes(o.typ))S.typ=o.typ}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({typ:S.typ,list:S.list}))}catch{}};
const admin=()=>!!canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const f2=s=>{const m=Math.floor(s/60),r=s-m*60;return m?m+':'+r.toFixed(2).padStart(5,'0').replace('.',','):r.toFixed(2).replace('.',',')};
const now=()=>performance.now();
let root=null,raf=0,lock=null;
const q=s=>root.querySelector(s);
const next=()=>S.typ==='Plný útok'?SPL[S.sp.length+S.skip]:'mezičas '+(S.sp.length+1);

async function awake(on){try{if(on){lock=await navigator.wakeLock.request('screen')}else if(lock){await lock.release();lock=null}}catch{lock=null}}
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch{}};
// čas se přepisuje přímo v textovém uzlu, ať se kvůli každé setině nepřekresluje stránka
function clock(){const n=q('.stp-now').firstChild;n.data=f2(S.run?(now()-S.t0)/1000:S.last)}
function loop(){cancelAnimationFrame(raf);const f=()=>{if(!S.run)return;if(root.isConnected)clock();raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}

let tap=0;
function main(){                                       // velké tlačítko: start, potom mezičasy
 const t=now();if(t-tap<180)return;tap=t;
 if(!S.run){S.run=true;S.t0=t;S.sp=[];S.skip=0;S.msg='';S.saved='';awake(true);buzz(40);loop();draw();return}
 const n=next();if(!n){stop(true);return}
 S.sp.push([n,(t-S.t0)/1000]);buzz(25);draw();
}
function stop(hned){
 const t=now();if(!S.run||(!hned&&t-tap<180))return;tap=t;
 S.run=false;S.last=(t-S.t0)/1000;awake(false);buzz([40,60,40]);
 S.list.push({typ:S.typ,cas:+S.last.toFixed(2),sp:S.sp.map(([n,v])=>[n,+v.toFixed(2)]),chyba:'',np:false,kdy:Date.now()});keep();draw();clock();
}
function cancel(){S.run=false;S.last=0;S.sp=[];S.skip=0;awake(false);draw();clock()}

const trainings=()=>data.zavody.filter(r=>training(r)&&r.date<=today).sort(byDate).reverse().slice(0,25);
const splitTxt=a=>a.sp.map(([n,v])=>n+' '+f2(v)).join(' · ');
function saveBox(){
 if(!S.list.length)return '';
 if(!admin())return '<p class="small mut">Pokusy zůstanou uložené v tomhle telefonu. Do Tréninkového deníku je může zapsat správce po přihlášení.</p>';
 const ts=trainings(),dnes=ts.find(r=>r.date===today);if(!S.kam||(S.kam!=='novy'&&!ts.some(r=>r.id===S.kam)))S.kam=dnes?dnes.id:'novy';
 return '<label>Zapsat k tréninku<select class="stp-kam">'+'<option value="novy"'+(S.kam==='novy'?' selected':'')+'>Nový trénink dnes</option>'+ts.map(r=>'<option value="'+esc(r.id)+'"'+(S.kam===r.id?' selected':'')+'>'+esc(r.date.split('-').reverse().map(Number).join('. ')+' · '+r.name)+'</option>').join('')+'</select></label>'+
  '<div class="row"><button type="button" class="pri stp-save"'+(S.busy||S.run?' disabled':'')+'>📓 Zapsat do deníku ('+S.list.length+')</button></div>';
}
function draw(){
 if(!root)return;const n=next(),full=S.typ==='Plný útok';
 q('.stp-typ').innerHTML=TYPY.map(t=>'<button type="button" data-typ="'+t+'" aria-pressed="'+(t===S.typ)+'"'+(S.run?' disabled':'')+'>'+t+'</button>').join('');
 q('.stp-main').textContent=!S.run?'Start':n?'Mezičas: '+n:'Stop';
 q('.stp-main').classList.toggle('run',S.run);
 q('.stp-sub').innerHTML=S.run?(n?'<button type="button" class="stp-stop">⏹️ Stop</button>':'')+(full&&n?'<button type="button" class="stp-skip">Přeskočit</button>':'')+'<button type="button" class="stp-x">Zrušit</button>':'';
 q('.stp-sp').innerHTML=S.sp.map(([k,v],i)=>'<div><span>'+esc(k)+'</span><b>'+f2(v)+'</b><i>+'+f2(v-(i?S.sp[i-1][1]:0))+'</i></div>').join('');
 const ok=S.list.filter(a=>!a.np),best=ok.length?Math.min(...ok.filter(a=>a.typ===S.typ).map(a=>a.cas)):Infinity;
 q('.stp-list').innerHTML=S.list.length?'<h3>Pokusy ('+S.list.length+')</h3>'+S.list.map((a,i)=>'<div class="stp-a'+(a.np?' np':'')+'"><b>'+(i+1)+'.</b><div class="stp-t"><strong>'+(a.np?'NP':f2(a.cas)+' s')+'</strong>'+(!a.np&&a.typ===S.typ&&a.cas===best&&ok.length>1?' <span class="stp-best">nejlepší</span>':'')+'<small>'+esc(a.typ)+(a.sp.length?' · '+esc(splitTxt(a)):'')+'</small></div>'+
   '<input data-ch="'+i+'" maxlength="80" placeholder="chyba nebo poznámka" aria-label="Chyba nebo poznámka k pokusu '+(i+1)+'" value="'+esc(a.chyba)+'"><button type="button" data-np="'+i+'" aria-pressed="'+!!a.np+'" aria-label="Neplatný pokus">NP</button><button type="button" data-del="'+i+'" aria-label="Smazat pokus '+(i+1)+'">✕</button></div>').join(''):'';
 q('.stp-box').innerHTML=saveBox();
 q('.stp-msg').innerHTML=esc(S.msg)+(S.saved?' <a href="#denik">Otevřít deník</a>':'');
}
async function save(){
 if(!admin()||!S.list.length||S.busy||S.run)return;S.busy=true;S.msg='Ukládám…';S.saved='';draw();
 const add=S.list.map(a=>({typ:a.typ,cas:a.np?'':a.cas.toFixed(2),chyba:a.np&&!a.chyba?'neplatný pokus':a.chyba,pozn:splitTxt(a).slice(0,300)}));
 try{
  let id=S.kam,o;const r=data.zavody.find(x=>x.id===id);
  if(r){
   // útoky zapsané starším způsobem (jen časy) převedeme do seznamu, aby v deníku zůstaly vidět
   const old=Array.isArray(r.utoky_list)&&r.utoky_list.length?r.utoky_list:attacks(r).map(a=>({typ:'Plný útok',cas:String(a.t),chyba:'',pozn:''}));
   o={...r,utoky_list:[...old,...add]};delete o.id;
  }else{
   id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
   o={name:'Trénink',date:today,cat:'muzi',league:'Trénink',lineup:[],going:[],left:'',right:'',utoky_list:add};
  }
  const n=add.length;await db.doc('zavody/'+id).set(o);
  S.list=[];S.last=0;S.sp=[];keep();S.kam=id;S.msg='✓ Zapsáno do deníku ('+n+' '+(n===1?'pokus':n<5?'pokusy':'pokusů')+').';S.saved=id;
 }catch(e){S.msg=e&&e.expired?e.message:'Uložení se nepovedlo, pokusy tu zůstaly. Zkus to znovu.'}
 S.busy=false;draw();clock();
}
function build(){
 root=document.createElement('section');root.className='card stp';
 root.innerHTML='<h2>⏱️ Stopky</h2><p class="small mut">Stopni útok přímo na tréninku. První ťuknutí je start, další jsou mezičasy, Stop pokus uloží do seznamu.</p>'+
  '<div class="stp-typ" role="group" aria-label="Co se měří"></div><div class="stp-now" role="timer">0,00</div><button type="button" class="pri stp-main">Start</button><div class="row stp-sub"></div>'+
  '<div class="stp-sp"></div><div class="stp-list"></div><div class="stp-box"></div><p class="stp-msg small" role="status"></p>';
 // na dotek hned při položení prstu (kliknutí by čas zpozdilo), klávesnicí přes obyčejné kliknutí
 const now1=(sel,fn)=>{root.addEventListener('pointerdown',e=>{if(e.button===0&&e.target.closest(sel)){e.preventDefault();fn()}});root.addEventListener('click',e=>{if(e.detail===0&&e.target.closest(sel))fn()})};
 now1('.stp-main',main);now1('.stp-stop',()=>stop());
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.typ){S.typ=b.dataset.typ;keep();draw()}
  else if(b.classList.contains('stp-skip')){S.skip++;draw()}
  else if(b.classList.contains('stp-x'))cancel();
  else if(b.dataset.np!=null){const a=S.list[+b.dataset.np];if(a){a.np=!a.np;keep();draw()}}
  else if(b.dataset.del!=null){if(confirm('Smazat tenhle pokus?')){S.list.splice(+b.dataset.del,1);keep();draw()}}
  else if(b.classList.contains('stp-save'))save()});
 root.addEventListener('input',e=>{const i=e.target.dataset.ch;if(i!=null&&S.list[+i]){S.list[+i].chyba=e.target.value;keep()}});
 root.addEventListener('change',e=>{if(e.target.classList.contains('stp-kam'))S.kam=e.target.value});
 document.addEventListener('visibilitychange',()=>{if(S.run&&!document.hidden)awake(true)});
}
function mount(){const slot=document.getElementById('stp-slot');if(!slot)return;if(!root)build();slot.replaceWith(root);draw();clock();if(S.run)loop()}
window.Stopky={mount};
})();
