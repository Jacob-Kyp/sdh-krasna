// SDH Krásná – ruční měření mezičasů z videa (záložka AI Trenér).
// Video zůstává v prohlížeči, nic se nenahrává. Zvuková stopa pomáhá najít start (výstřel) a další momenty.
/* global data,esc,canWrite,asVisitor,db,today,render */
(()=>{
'use strict';
const EV=[['start','Start','výstřel nebo povel, první pohyb'],['kos','Koš v kádi','sací koš ve vodě'],['voda','Voda ve stroji','plní se B hadice u stroje'],['rozd','Voda na rozdělovači','B u rozdělovače je plná'],
 ['vyL','Výstřik L','voda z levé proudnice'],['vyP','Výstřik P','voda z pravé proudnice'],['terL','Terč L','levý terč sestřelen'],['terP','Terč P','pravý terč sestřelen']];
const NAME=Object.fromEntries(EV.map(([k,n])=>[k,n]));
const S={url:'',name:'',dur:0,fps:30,m:{},cur:'start',race:'',wave:null,waveMsg:'',armed:false,sound:true};
const f2=n=>n==null||!isFinite(n)?'—':n.toFixed(2).replace('.',',');
const rel=k=>S.m[k]!=null&&S.m.start!=null?S.m[k]-S.m.start:null;
let root=null,V=null,raf=0;
const q=s=>root.querySelector(s);
const admin=()=>!!canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);

// ---------- zvuková stopa: obálka hlasitosti a výrazné krátké zvuky (výstřel, písknutí, ráz) ----------
async function analyzeAudio(file){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('noaudio');
 const buf=await file.arrayBuffer(),ac=new AC();let ab;
 try{ab=await new Promise((ok,bad)=>{const p=ac.decodeAudioData(buf,ok,bad);if(p&&p.then)p.then(ok,bad)})}finally{try{ac.close()}catch{}}
 const sr=ab.sampleRate,ch=ab.getChannelData(0),win=Math.max(1,Math.round(sr*0.01)),n=Math.floor(ch.length/win),env=new Float32Array(n);
 for(let i=0;i<n;i++){let s=0;const o=i*win;for(let j=0;j<win;j++){const v=ch[o+j];s+=v*v}env[i]=Math.sqrt(s/win)}
 const dbv=Array.from(env,v=>20*Math.log10(v+1e-6)),med=dbv.slice().sort((a,b)=>a-b)[Math.floor(n/2)]||-60,cand=[];
 let acc=0;for(let i=0;i<Math.min(30,n);i++)acc+=dbv[i];
 for(let i=30;i<n-1;i++){const mean=acc/30;acc+=dbv[i]-dbv[i-30];const st=dbv[i]-mean;
  if(st>12&&dbv[i]>med+12&&dbv[i]>=dbv[i-1]&&dbv[i]>=dbv[i+1])cand.push({t:i*0.01,s:st})}
 cand.sort((a,b)=>b.s-a.s);const ons=[];for(const c of cand){if(ons.every(o=>Math.abs(o.t-c.t)>0.5))ons.push(c);if(ons.length>=6)break}
 const top=ons[0]||null;ons.sort((a,b)=>a.t-b.t);
 return {env,dur:n*0.01,ons,top};
}

// ---------- stavba ----------
function build(){
 root=document.createElement('section');root.className='card trn';
 root.innerHTML='<h2>⏱️ Ruční měření</h2><p class="small mut">Nahraj video útoku a označ jednotlivé momenty. Pusť si ho klidně zpomaleně a se zvukem: výstřel na startu a naskočení stroje jsou slyšet. Video zůstane jen v tvém prohlížeči.</p>'+
  '<div class="trn-stage"><video playsinline preload="auto" hidden></video><button type="button" class="trn-drop">📹 Vybrat video útoku</button></div>'+
  '<input type="file" accept="video/*" class="trn-file" hidden>'+
  '<div class="trn-clock"><b class="trn-now">—</b><span class="trn-rel">od startu —</span><span class="trn-name small mut"></span></div>'+
  '<input type="range" class="trn-seek" min="0" max="1" step="0.001" value="0" disabled aria-label="Posun ve videu">'+
  '<canvas class="trn-wave" hidden aria-label="Zvuková stopa, klepnutím posuneš video"></canvas><div class="trn-ons small"></div>'+
  '<div class="trn-ctrl"><button type="button" data-d="-1" aria-label="Zpět o sekundu">−1 s</button><button type="button" data-d="-0.1" aria-label="Zpět o desetinu">−0,1</button><button type="button" data-f="-1" aria-label="O snímek zpět">◂ snímek</button>'+
  '<button type="button" class="pri trn-play" aria-label="Přehrát nebo zastavit">▶</button><button type="button" data-f="1" aria-label="O snímek dál">snímek ▸</button><button type="button" data-d="0.1" aria-label="Dál o desetinu">+0,1</button><button type="button" data-d="1" aria-label="Dál o sekundu">+1 s</button></div>'+
  '<div class="row trn-opts"><label class="trn-inl">Rychlost <select class="trn-rate"><option value="0.25">0,25×</option><option value="0.5">0,5×</option><option value="1" selected>1×</option></select></label>'+
  '<button type="button" class="trn-snd" aria-pressed="true">🔊 Zvuk</button><button type="button" class="trn-other">Jiné video</button><span class="small mut trn-fps"></span></div>'+
  '<div class="row trn-set"><select class="trn-sel" aria-label="Který moment nastavit">'+EV.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select><button type="button" class="pri trn-here" disabled>Nastavit sem</button></div>'+
  '<div class="trn-marks"></div><h3>Mezičasy</h3><div class="trn-splits"></div><div class="trn-save"></div><p class="trn-msg small" role="status"></p>';
 V=q('video');
 const pick=()=>q('.trn-file').click();
 q('.trn-drop').onclick=pick;q('.trn-other').onclick=pick;
 q('.trn-file').onchange=e=>{const f=e.target.files[0];if(f)load(f);e.target.value=''};
 q('.trn-stage').addEventListener('dragover',e=>e.preventDefault());
 q('.trn-stage').addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer?.files?.[0];if(f)load(f)});
 q('.trn-ctrl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!S.dur)return;
  if(b.classList.contains('trn-play')){if(V.paused){V.muted=!S.sound;V.play().catch(()=>{})}else V.pause();return}
  V.pause();if(b.dataset.d)setT(V.currentTime+ +b.dataset.d);if(b.dataset.f)setT(V.currentTime+ +b.dataset.f/S.fps)});
 q('.trn-seek').oninput=e=>{V.pause();setT(+e.target.value)};
 q('.trn-rate').onchange=e=>{V.playbackRate=+e.target.value;try{V.preservesPitch=false}catch{}};
 q('.trn-snd').onclick=e=>{S.sound=!S.sound;V.muted=!S.sound;e.currentTarget.textContent=S.sound?'🔊 Zvuk':'🔇 Bez zvuku';e.currentTarget.setAttribute('aria-pressed',S.sound)};
 q('.trn-sel').onchange=e=>{S.cur=e.target.value;marks()};
 q('.trn-here').onclick=()=>{if(!S.dur)return;V.pause();S.m[S.cur]=+V.currentTime.toFixed(3);const i=EV.findIndex(x=>x[0]===S.cur);
  msg(NAME[S.cur]+': '+(S.cur==='start'?f2(S.m.start)+' s videa':rel(S.cur)==null?'nastaveno, chybí start':f2(rel(S.cur))+' s od startu'));
  if(i>=0&&i<EV.length-1&&S.m[EV[i+1][0]]==null){S.cur=EV[i+1][0];q('.trn-sel').value=S.cur}update()};
 q('.trn-marks').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const k=b.closest('[data-k]').dataset.k,a=b.dataset.a;S.cur=k;q('.trn-sel').value=k;
  if(a==='go'){V.pause();setT(S.m[k]);q('.trn-stage').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  if(a==='-'||a==='+'){S.m[k]=+(S.m[k]+(a==='+'?1:-1)/S.fps).toFixed(3);V.pause();setT(S.m[k])}
  if(a==='x')delete S.m[k];update()});
 q('.trn-ons').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;V.pause();setT(+b.dataset.t);if(b.dataset.start){S.cur='start';q('.trn-sel').value='start';marks()}});
 const wave=q('.trn-wave');
 const waveSeek=e=>{if(!S.dur)return;const r=wave.getBoundingClientRect();V.pause();setT((e.clientX-r.left)/r.width*S.dur)};
 wave.addEventListener('pointerdown',e=>{wave.setPointerCapture(e.pointerId);waveSeek(e)});
 wave.addEventListener('pointermove',e=>{if(e.buttons)waveSeek(e)});
 V.addEventListener('timeupdate',tick);V.addEventListener('seeked',tick);
 V.addEventListener('play',()=>{q('.trn-play').textContent='❚❚';loop()});V.addEventListener('pause',()=>{q('.trn-play').textContent='▶';tick()});
 V.addEventListener('loadedmetadata',()=>{S.dur=V.duration;q('.trn-seek').max=S.dur;q('.trn-seek').disabled=false;q('.trn-here').disabled=false;measureFps();update()});
 V.addEventListener('error',()=>{msg('Tohle video prohlížeč neumí přehrát. Zkus ho uložit jako MP4 (H.264).');V.hidden=true;q('.trn-drop').hidden=false});
 document.addEventListener('keydown',e=>{if(!root.isConnected||!S.dur||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();V.pause();setT(V.currentTime+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?0.1:1/S.fps))}});
 new ResizeObserver(drawWave).observe(wave);
}
function msg(t){const p=q('.trn-msg');if(p)p.textContent=t||''}
function load(f){
 if(!/^video\//.test(f.type)&&!/\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name)){msg('Tohle není video.');return}
 if(S.url)URL.revokeObjectURL(S.url);
 Object.assign(S,{url:URL.createObjectURL(f),name:f.name,dur:0,fps:30,m:{},cur:'start',wave:null,waveMsg:'',armed:false});
 V.src=S.url;V.hidden=false;q('.trn-drop').hidden=true;q('.trn-name').textContent=f.name;q('.trn-sel').value='start';msg('');
 q('.trn-ons').textContent='';
 if(f.size>150e6){q('.trn-ons').innerHTML='<button type="button" class="small trn-loadsnd">🔊 Načíst zvukovou stopu (velké video, chvíli to potrvá)</button>';q('.trn-loadsnd').onclick=()=>sound(f)}
 else sound(f);
 update();
}
async function sound(f){
 const o=q('.trn-ons');o.textContent='Čtu zvukovou stopu…';
 try{S.wave=await analyzeAudio(f);onsets()}catch{S.wave=null;o.textContent='Zvukovou stopu se nepodařilo přečíst, měřit jde i bez ní.'}
 drawWave();
}
function onsets(){
 const o=q('.trn-ons'),w=S.wave;if(!w)return;
 o.innerHTML=w.ons.length?'Výrazné zvuky (třeba výstřel na startu): '+w.ons.map(x=>'<button type="button" class="trn-chip'+(x===w.top?' top':'')+'" data-t="'+x.t.toFixed(2)+'"'+(x===w.top?' data-start="1"':'')+'>'+f2(x.t)+' s'+(x===w.top?' · nejvýraznější':'')+'</button>').join(''):'Ve zvuku není žádný výrazný krátký zvuk.';
}
function measureFps(){
 if(!('requestVideoFrameCallback' in HTMLVideoElement.prototype))return;
 const ts=[],was=V.muted;V.muted=true;
 const cb=(n,md)=>{ts.push(md.mediaTime);if(ts.length<12&&!V.paused)V.requestVideoFrameCallback(cb);else{V.pause();V.currentTime=0;V.muted=was;
  const d=ts.slice(1).map((t,i)=>t-ts[i]).filter(x=>x>0.004&&x<0.2).sort((a,b)=>a-b);if(d.length>3){S.fps=Math.round(1/d[Math.floor(d.length/2)]);q('.trn-fps').textContent=S.fps+' snímků/s'}}};
 V.requestVideoFrameCallback(cb);V.play().catch(()=>{V.muted=was});
}
const setT=t=>{if(S.dur)V.currentTime=Math.min(Math.max(0,t),S.dur-0.001)};
function loop(){cancelAnimationFrame(raf);const f=()=>{tick();if(!V.paused)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
function tick(){
 if(!root)return;q('.trn-now').textContent=S.dur?f2(V.currentTime)+' s':'—';q('.trn-seek').value=V.currentTime;
 const r=S.m.start!=null?V.currentTime-S.m.start:null;q('.trn-rel').textContent='od startu '+(r==null?'—':f2(r)+' s');drawWave();
}
function drawWave(){
 const c=q('.trn-wave');if(!S.wave||!S.dur){c.hidden=true;return}c.hidden=false;
 const W=c.clientWidth||300,H=72,dpr=Math.min(2,window.devicePixelRatio||1);
 if(c.width!==Math.round(W*dpr)||c.height!==H*dpr){c.width=Math.round(W*dpr);c.height=H*dpr}
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 const env=S.wave.env,n=env.length,d=S.dur;let mx=1e-6;for(let i=0;i<n;i++)if(env[i]>mx)mx=env[i];
 g.fillStyle='rgba(188,191,177,.5)';
 for(let x=0;x<W;x++){const a=Math.floor(x/W*d/0.01),b=Math.max(a+1,Math.floor((x+1)/W*d/0.01));let m=0;for(let i=a;i<b&&i<n;i++)if(env[i]>m)m=env[i];const h=Math.max(1,Math.sqrt(m/mx)*(H-16));g.fillRect(x,8+(H-16-h)/2,1,h)}
 g.fillStyle='#facc15';for(const o of S.wave.ons){const x=o.t/d*W;g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(x,7);g.fill()}
 g.font='600 10px system-ui,sans-serif';g.textBaseline='bottom';
 for(const [k] of EV){if(S.m[k]==null)continue;const x=S.m[k]/d*W;g.fillStyle='#38bdf8';g.fillRect(x-1,8,2,H-8);g.fillText(k==='start'?'S':k.slice(0,3),Math.min(W-20,x+3),H)}
 g.fillStyle='#ffffff';g.fillRect(V.currentTime/d*W-1,0,2,H);
}
function marks(){
 q('.trn-marks').innerHTML=EV.map(([k,n,h])=>{const v=k==='start'?S.m.start:rel(k),has=S.m[k]!=null;
  return '<div class="trn-mk'+(S.cur===k?' cur':'')+'" data-k="'+k+'"><div><b>'+n+'</b><small>'+(k==='start'&&has?'čas ve videu':h)+'</small></div><span class="trn-tv'+(v==null?' none':'')+'">'+(v==null?'—':f2(v)+' s')+'</span>'+
   '<div class="trn-bt"><button type="button" data-a="go" '+(has?'':'disabled')+' aria-label="Ukázat '+n+'">▶ Ukázat</button><button type="button" data-a="-" '+(has?'':'disabled')+' aria-label="'+n+' o snímek dřív">−1</button><button type="button" data-a="+" '+(has?'':'disabled')+' aria-label="'+n+' o snímek později">+1</button><button type="button" data-a="x" '+(has?'':'disabled')+' aria-label="Smazat '+n+'">✕</button></div></div>'}).join('');
}
function splits(){
 const vy=[rel('vyL'),rel('vyP')].filter(x=>x!=null),ter=[rel('terL'),rel('terP')].filter(x=>x!=null);
 const L=[['Koš v kádi',rel('kos')],['Voda ve stroji',rel('voda')],['Voda na rozdělovači',rel('rozd')],['Výstřik',vy.length?Math.min(...vy):null],
  ['Céčka',vy.length&&rel('rozd')!=null?Math.min(...vy)-rel('rozd'):null,'od rozdělovače k výstřiku'],['Terč L',rel('terL')],['Terč P',rel('terP')],['Čas útoku',ter.length===2?Math.max(...ter):null,ter.length===2?'rozdíl proudů '+f2(Math.abs(ter[0]-ter[1]))+' s':'']];
 q('.trn-splits').innerHTML=L.map(([n,v,i])=>'<div><span>'+n+'</span><b'+(v==null?' class="none"':'')+'>'+f2(v)+'</b>'+(i?'<i>'+i+'</i>':'')+'</div>').join('');
}
const raceList=()=>data.zavody.filter(r=>String(r.date||'')<=today).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,150);
const SAVE=[['kos','kos','koš'],['voda','voda','voda'],['rozd','rozd','rozdělovač'],['vystrik','vy','výstřik']];
function toSave(){const vy=[rel('vyL'),rel('vyP')].filter(x=>x!=null),v={kos:rel('kos'),voda:rel('voda'),rozd:rel('rozd'),vy:vy.length?Math.min(...vy):null},o={};
 for(const [f,k] of SAVE)if(v[k]!=null&&isFinite(v[k])&&v[k]>0&&v[k]<120)o[f]=String(+v[k].toFixed(2));return o}
function saveBox(){
 const box=q('.trn-save');
 if(!admin()){box.innerHTML='<p class="small mut">Uložit časy k závodu může správce po přihlášení.</p>';return}
 const rs=raceList(),r=rs.find(x=>x.id===S.race),cur=r?SAVE.map(([f,,n])=>n+' '+(String(r[f]??'').trim()?String(r[f]).replace('.',','):'—')).join(' · '):'';
 box.innerHTML='<label>Ke kterému závodu nebo tréninku<select class="trn-race"><option value="">Vyber závod</option>'+rs.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===S.race?' selected':'')+'>'+esc(String(x.date).split('-').reverse().join('.')+' · '+x.name+(x.league==='Trénink'?' (trénink)':'')+(x.cat==='dorost'?' · dorost':''))+'</option>').join('')+'</select></label>'+
  (r?'<p class="small mut">Na webu teď: '+esc(cur)+'</p>':'')+'<div class="row"><button type="button" class="pri trn-store"'+(r&&Object.keys(toSave()).length?'':' disabled')+'>'+(S.armed?'Opravdu uložit?':'Uložit časy k závodu')+'</button></div>';
 q('.trn-race').onchange=e=>{S.race=e.target.value;S.armed=false;saveBox()};
 q('.trn-store').onclick=store;
}
async function store(){
 const r=data.zavody.find(x=>x.id===S.race),o=toSave();if(!r||!Object.keys(o).length||!admin())return;
 if(!S.armed){S.armed=true;const over=SAVE.filter(([f])=>o[f]!=null&&String(r[f]??'').trim()&&String(r[f])!==o[f]).map(([,,n])=>n);
  msg('Uloží se: '+SAVE.filter(([f])=>o[f]!=null).map(([f,,n])=>n+' '+o[f].replace('.',',')+' s').join(', ')+'.'+(over.length?' Přepíše to už zapsané: '+over.join(', ')+'.':''));saveBox();return}
 S.armed=false;const b=q('.trn-store');b.disabled=true;b.textContent='Ukládám…';
 try{const n={...r,...o};delete n.id;await db.doc('zavody/'+r.id).set(n);msg('Uloženo k závodu '+r.name+'.')}
 catch{msg('Uložení se nepovedlo. Zkus to znovu.')}
 saveBox();
}
function update(){marks();splits();saveBox();tick()}
function mount(){
 const slot=document.getElementById('trn-slot');if(!slot)return;
 if(!root)build();slot.replaceWith(root);update();
}
window.Trener={mount};
})();
