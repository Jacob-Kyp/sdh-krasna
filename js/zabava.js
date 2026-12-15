// SDH Krásná – Zábava (hry, vtipné statistiky a hasičské hovadiny).
// Načítá se až po hlavním skriptu v index.html a používá jeho funkce a data.
// Každá část jde vypnout v Dashboard → ⚙️ Správa → „Co uvidí návštěvníci“ → skupina Zábava.
/* global data,races,ran,counted,time,fmt,day,esc,lineup,errWhos,errPosts,playerStats,memberBadges,badgesOn,catOf,medal,
   sb,db,canWrite,see,today,render,$,opt,tbl,section,result,leagueLabel,going,training,byDate,isImg,POSTS,VIS,openDetail,
   downloads,armed,num,openTipRaces,tipsOk,seasonYear,sum */
(()=>{
'use strict';
const KEYS=[
 ['tab_zabava','🎉 Záložka Zábava'],
 ['f_hra','⏱️ Reakční hra'],['f_kviz','🧯 Hasičský kvíz'],['f_post','🧑‍🚒 Který post jsi ty?'],['f_pamet','🧠 Pamatuješ si?'],['f_kolo','🎰 Kolo štěstí'],['f_memy','📸 Generátor memů'],
 ['f_pivo','🍺 Pivní dluh'],['f_parky','🌭 Párkový index'],['f_hadice','📏 Hadicová statistika'],['f_voda','💧 Vodní účet'],['f_kohout','🐓 Kohout roku'],['f_hanba','🐌 Síň hanby'],
 ['f_vymluvy','🎲 Generátor výmluv u NP'],['f_koule','🔮 Křišťálová koule'],['f_spanek','💤 Spánkový index'],['f_fandim','🌡️ Hecometr (Fandím!)'],['f_konfety','🎉 Konfety a siréna'],
 ['f_karticky','🃏 Hasičské kartičky'],['f_oscary','🏆 Hasičské Oscary'],['f_vyzva','🥇 Vyzvi kamaráda'],['f_slovnik','📖 Hasičský slovníček'],['f_horoskop','📅 Hasičský horoskop'],
 ['f_stribni','💦 Stříkni!'],['f_zvuky','🔊 Zvukovka'],['f_maskot','🌲 Maskot Smrček'],['f_strojcasu','⌛ Stroj času'],['f_trailer','🎬 Trailer na sezónu'],['f_tajny','🕹️ Tajný kód']];
try{VIS[0][1].push(KEYS[0]);VIS.push(['Zábava',KEYS.slice(1)])}catch{}
const on=k=>see('f_'+k);

// ---------- pomocné ----------
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=hash(seed)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const pick=(arr,r)=>arr[Math.floor(r()*arr.length)];
const shuffle=(arr,r=Math.random)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nick=m=>m?(m.nick||String(m.name||'').split(' ')[0]||'?'):'?';
const member=id=>data.tym.find(m=>m.id===id);
const ranAll=()=>races().filter(ran);
const lastYear=()=>{const y=[...new Set(ranAll().map(r=>r.date.slice(0,4)))].sort();return y[y.length-1]||today.slice(0,4)};
const yearRaces=y=>ranAll().filter(r=>r.date.startsWith(y));
const nf=n=>Math.round(n).toLocaleString('cs-CZ');
const dlg=html=>{$('#dlg').innerHTML=html;if(!$('#dlg').open)$('#dlg').showModal()};
const store={get:k=>{try{return localStorage.getItem('fun_'+k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem('fun_'+k,v)}catch{}}};
const sanitizeName=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,20);
async function shareImage(canvas,filename,msgEl){
 const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png')),file=new File([blob],filename,{type:'image/png'});
 let canShare=false;try{canShare=!!navigator.canShare?.({files:[file]})}catch{}
 return {blob,file,canShare,
  share:async()=>{try{await navigator.share({files:[file]})}catch(e){if(e?.name!=='AbortError'&&msgEl)msgEl.textContent='Sdílení se nepovedlo, obrázek stáhni.'}},
  download:async()=>{try{await downloads.save({filename,data:blob})}catch{if(msgEl)msgEl.textContent='Stažení se nepovedlo.'}}};
}

// ---------- zvuky (bez souborů, skládá je prohlížeč) ----------
let ac=null;
const soundOn=()=>store.get('zvuk')!=='0';
const ctx=()=>{if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return null}}if(ac.state==='suspended')ac.resume();return ac};
function noise(c,len){const b=c.createBuffer(1,c.sampleRate*len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;return s}
const SND={
 shot(){const c=ctx();if(!c)return;const s=noise(c,.4),g=c.createGain(),f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1800;g.gain.setValueAtTime(.9,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.35);s.connect(f).connect(g).connect(c.destination);s.start()},
 siren(dur=2.4){const c=ctx();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='sawtooth';for(let i=0;i<dur/1.2;i++){o.frequency.setValueAtTime(650,t+i*1.2);o.frequency.linearRampToValueAtTime(1150,t+i*1.2+.6);o.frequency.linearRampToValueAtTime(650,t+i*1.2+1.2)}g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.1);g.gain.setValueAtTime(.07,t+dur-.2);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(c.destination);o.start();o.stop(t+dur)},
 engine(){const c=ctx();if(!c)return;const t=c.currentTime,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(30,t);o.frequency.exponentialRampToValueAtTime(95,t+1.4);o.frequency.setValueAtTime(95,t+2.2);l.frequency.value=18;lg.gain.value=.05;l.connect(lg).connect(g.gain);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.3);g.gain.setValueAtTime(.12,t+2.2);g.gain.exponentialRampToValueAtTime(.0001,t+2.8);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=600;o.connect(f).connect(g).connect(c.destination);o.start();l.start();o.stop(t+2.9);l.stop(t+2.9)},
 water(dur=1.6){const c=ctx();if(!c)return;const s=noise(c,dur),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;f.type='bandpass';f.frequency.value=1400;f.Q.value=.6;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.15);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(c.destination);s.start()},
 jedem(){try{const u=new SpeechSynthesisUtterance('Jedeeeem!');u.lang='cs-CZ';u.rate=.9;u.pitch=1.2;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}},
 ding(){const c=ctx();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(1320,t+.12);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(c.destination);o.start();o.stop(t+.5)}
};
const play=n=>{if(soundOn())try{SND[n]()}catch{}};

// ---------- konfety ----------
function confetti(n=160){
 const cv=document.createElement('canvas');cv.className='fun-confetti';cv.width=innerWidth;cv.height=innerHeight;document.body.append(cv);
 const g=cv.getContext('2d'),C=['#facc15','#2563eb','#ffffff','#ef4444','#22c55e'],P=Array.from({length:n},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.4,vx:(Math.random()-.5)*4,vy:2+Math.random()*4,r:Math.random()*6.28,vr:(Math.random()-.5)*.3,w:6+Math.random()*6,h:8+Math.random()*8,c:C[Math.floor(Math.random()*C.length)]}));
 const t0=performance.now();
 (function f(t){g.clearRect(0,0,cv.width,cv.height);for(const p of P){p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.r+=p.vr;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.restore()}
  if(t-t0<3500)requestAnimationFrame(f);else cv.remove()})(t0);
}

// ---------- výmluvy, horoskop, slovníček (texty) ----------
const EXCUSES=['Fouklo z Lysé hory přesně ve chvíli, kdy jsme stříkali.','Terče byly nakřivo, to je jasné.','Béčka byla mokrá už od výroby.','Startér vystřelil moc nahlas a strojník se lekl.','Mašina měla po obědě.','Voda v kádi byla moc mokrá.',
 'Koš chytil depresi.','Rozdělovač se rozhodl, že dnes nic nerozdělí.','Někdo nám v noci posunul základnu o centimetr.','Proudaři mířili na terče soupeřů, z hecu.','Měli jsme dres naruby, to se nepočítá.','Savice se zamotaly do sebe, bylo to romantické.',
 'Rozhodčí kýchl a vyrušil nás.','Na trati byla sluníčková zóna a oslnilo nás to.','Testovali jsme novou taktiku: nejdřív divákům, pak terčům.','Strojník zapomněl, kde má mašina plyn. Je nová. Ne, není.','Byla to zkouška pro fanoušky, jestli s námi vydrží i NP.','Tráva byla moc zelená.'];
const HORO={
 open:['Hvězdy se tento týden srovnaly do tvaru rozdělovače.','Mars vstupuje do znamení Savice.','Jupiter dnes stojí na základně.','Merkur couvá, tak si raději dvakrát zkontroluj spojky.','Venuše přeje sání.','Měsíc je v úplňku a terče tě volají.','Saturn tvrdí, že trénink se vyplatí.','Pluto je sice daleko, ale hecuje tě.'],
 msg:{'Koš':['Ponoř se do práce stejně hluboko jako koš do kádě.','Dnes nespěchej, i ten nejlepší koš potřebuje chvilku klidu.','Někdo ti dnes bude chtít zamotat lano, nedej se.'],
  'Savice':['Spojuj, co se spojit dá, a utahuj s citem.','Tento týden tě čeká těsné spojení, nejspíš se savicí.','Dej pozor, ať ti nic neuteče, hlavně ne vzduch.'],
  'Stroj':['Tento týden se vyhni mokré trávě a plynu na půl.','Tvoje mašina ti dnes porozumí lépe než lidé.','Zatoč plynem s rozvahou, štěstí přeje vytrvalým.'],
  'Béčka':['Rozbal to s vervou, svět čeká na tvoje hadice.','Dnes poběžíš rychleji než zprávy na Facebooku.','Neohlížej se, béčko tě dobře vede.'],
  'Rozdělovač':['Dnes rozděluj spravedlivě: vodu i párky.','Budeš středem pozornosti, doslova.','Rozhodnutí přijde samo, stačí otevřít ventil.'],
  'Levý proud':['Míř vysoko, ale terč máš pořád dole.','Levá strana života ti tento týden přeje.','Kdo zaváhá, nestříká. Ty nezaváháš.'],
  'Pravý proud':['Pravda je na tvé straně, a terč taky.','Tento týden trefíš všechno, i správnou odpověď v kvízu.','Neboj se soupeřit s levým proudem, jsi o kus napřed.']},
 lucky:['spojka B75','mokrá ponožka','párek s hořčicí','gumička do vlasů','helma s nálepkou','klíč na spojky','lahev ionťáku','pivní tácek','startovní výstřel','terč číslo 2']};
const SLOVNIK=[['Požární útok','Disciplína, kdy 7 lidí co nejrychleji natáhne vedení z kádě až k terčům a trefí je vodou. Měří se na setiny.'],
 ['Káď','Nádrž s vodou, ze které se při útoku sací. Fanoušci k ní nechodí, je to území koše.'],
 ['Savice','Tvrdé sací hadice mezi kádí a mašinou. Spojují se na čas a s citem.'],
 ['Koš','Sací koš na konci savic, který se noří do kádě. A taky člověk, který ho tam dává.'],
 ['Mašina / stroj','Přenosné čerpadlo, které nasaje vodu z kádě a pošle ji dál. Obsluhuje ji strojník.'],
 ['Základna','Vyvýšená plocha, na které je na startu připravené nářadí.'],
 ['Béčko','Širší hadice B vedoucí od mašiny k rozdělovači. Kdo ji rozbaluje, ten sprintuje.'],
 ['Rozdělovač','Kus armatury, který rozdělí vodu z béčka do dvou céček. A člověk, který ho otevře ve správnou chvíli.'],
 ['Céčko','Užší hadice C od rozdělovače k proudnicím.'],
 ['Proudnice','Koncovka hadice, ze které stříká voda. Proudaři s ní míří na terče.'],
 ['Levý a pravý proud','Dva lidé, kteří běží s proudnicemi a sestřelují terče. Čas útoku je ten pomalejší z nich.'],
 ['Terče','Cíl útoku: sklopné terče se trefou sklopí, nástřikové se naplní vodou.'],
 ['NP','Neplatný pokus. Smutná dvě písmena, která tu nemáme rádi.'],
 ['Osobák','Nejlepší čas týmu. Svatý grál každé sezóny.'],
 ['Výstřik','Okamžik, kdy z proudnic vyletí voda. Fanoušci v tu chvíli řvou nejvíc.']];

// ---------- 🎲 výmluvy u NP ----------
const excuseFor=r=>{const nps=ranAll().filter(x=>x.np),i=Math.max(0,nps.findIndex(x=>x.id===r.id)),list=shuffle(EXCUSES,rng('vymluvy'));return list[i%list.length]};
function excuseBlock(r){
 if(!on('vymluvy')||!r.np)return '';
 const first=excuseFor(r);
 return '<div class="fun-excuse"><button class="small" data-fun="excuse">🎲 Proč se to nepovedlo?</button><p class="fun-exc" aria-live="polite">„'+esc(first)+'“</p></div>';
}

// ---------- 🎉 konfety u vítězství a osobáku ----------
function isPB(r){
 if(!counted(r))return false;const c=catOf(r),t=time(r);
 return !ranAll().some(x=>x.id!==r.id&&counted(x)&&catOf(x)===c&&byDate(x,r)<0&&time(x)<=t);
}
function onDetail(r){
 if(!on('konfety')||!ran(r))return;
 if(+r.rank===1||isPB(r)){confetti();play('siren')}
}

// ---------- 🔮 koule, 💤 spánek, 🌡️ hecometr u dalšího závodu ----------
const fanCount={};let fanLoaded={};
async function loadFans(id){
 if(fanLoaded[id]||!sb)return;fanLoaded[id]=1;
 try{const {count}=await sb.from('fandeni').select('id',{count:'exact',head:true}).eq('zavod',id);fanCount[id]=count||0;render()}catch{}
}
function nextExtra(n){
 let out='';
 if(on('koule')){
  const valid=ranAll().filter(r=>counted(r)&&catOf(r)===catOf(n)).slice(-6).map(time);
  if(valid.length>=2){const r0=rng('koule'+n.id),avg=valid.reduce((a,b)=>a+b,0)/valid.length,best=Math.min(...valid),pred=Math.max(best-.3,avg-(avg-best)*.6+(r0()-.5)*1.2),rk=1+Math.floor(r0()*6);
   out+='<p class="fun-line">🔮 <b>Křišťálová koule</b> vidí <b>'+fmt(pred)+' s</b> a '+rk+'. místo. <span class="mut small">(napůl statistika, napůl kouzla)</span></p>'}
 }
 if(on('spanek')){
  const m=String(n.start||'').match(/(\d{1,2})[:.](\d{2})/),km=+n.km||(+n.kmTam||0);
  if(m){const start=+m[1]*60+ +m[2],drive=km?Math.round(km/60*60):30,wake=start-drive-60-45,hh=x=>{x=(x+1440)%1440;return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};
   out+='<p class="fun-line">💤 <b>Spánkový index:</b> budíček v <b>'+hh(wake)+'</b>'+(wake<360?' 😵':wake<480?' 🥱':' 😎')+' <span class="mut small">(start '+esc(n.start)+(km?', ≈ '+km+' km':'')+', hodina na rozcvičku a 45 minut na snídani)</span></p>'}
 }
 if(on('fandim')){
  const d=Math.round((Date.parse(n.date)-Date.parse(today))/864e5);
  if(d<=1&&d>=0){loadFans(n.id);const c=fanCount[n.id]||0,mine=store.get('fan_'+n.id),pct=Math.min(100,Math.round(c));
   out+='<div class="fun-fan"><div class="fun-therm" role="img" aria-label="Fandí '+c+' lidí"><i style="height:'+pct+'%"></i></div><div><b>🌡️ Hecometr</b><p class="small">Fandí nám <b>'+c+'</b> '+(c===1?'člověk':c>1&&c<5?'lidé':'lidí')+'. Tým to uvidí na startu!</p><button class="pri" data-fun="fan" data-id="'+esc(n.id)+'"'+(mine?' disabled':'')+'>'+(mine?'✅ Fandíš!':'📣 Fandím!')+'</button></div></div>'}
 }
 return out;
}
async function fan(id,b){
 if(!sb||store.get('fan_'+id))return;b.disabled=true;
 const {error}=await sb.from('fandeni').insert({zavod:id});
 if(error){b.disabled=false;b.textContent='Nepovedlo se, zkus znovu';return}
 store.set('fan_'+id,'1');fanCount[id]=(fanCount[id]||0)+1;play('ding');confetti(60);render();
}

// ---------- 🌲 maskot Smrček a ⌛ stroj času ----------
const QUIPS=['Já jsem Smrček. Rostu ze znaku obce a fandím od narození.','Víš, proč nosím helmu? Protože šišky padají.','Kdo nefandí, ten nestříká!','Až budu velký, budu strojník.','Psst… na webu je schovaný tajný kód.','Moje oblíbená disciplína? Jehličí na čas.','Hecuju, tedy jsem.','Dneska bych dal pod 16. A ty?'];
function mascotSVG(mood){
 const mouth=mood==='happy'?'M44 74 Q60 88 76 74':mood==='sad'?'M46 82 Q60 72 74 82':'M48 78 L72 78';
 return '<svg viewBox="0 0 120 140" class="fun-mascot-svg '+mood+'" role="img" aria-label="Maskot Smrček"><rect x="54" y="112" width="12" height="20" rx="3" fill="#7c4a1e"/>'+
 '<path d="M60 22 L100 80 L80 80 L106 116 L14 116 L40 80 L20 80 Z" fill="#1f7a3a" stroke="#0f4d22" stroke-width="3" stroke-linejoin="round"/>'+
 '<path d="M30 30 Q60 0 90 30 L94 36 L26 36 Z" fill="#facc15" stroke="#a37f00" stroke-width="3"/><rect x="22" y="34" width="76" height="7" rx="3" fill="#eab308" stroke="#a37f00" stroke-width="2"/><circle cx="60" cy="22" r="4" fill="#2563eb"/>'+
 '<circle cx="48" cy="60" r="7" fill="#fff"/><circle cx="72" cy="60" r="7" fill="#fff"/><circle cx="49" cy="61" r="3.4" fill="#111"/><circle cx="73" cy="61" r="3.4" fill="#111"/>'+
 (mood==='sad'?'<path d="M76 68 q3 6 0 9 q-3 -3 0 -9" fill="#60a5fa"/>':'')+'<path d="'+mouth+'" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
}
function mascot(){
 const last=ranAll().pop(),mood=!last?'normal':last.np?'sad':medal(last)?'happy':'normal';
 const say=!last?'Ahoj, já jsem Smrček!':mood==='happy'?'Bedna v '+last.name+'! Tancuju! 🕺':mood==='sad'?'NP v '+last.name+'… příště to dáme.':'Poslední závod '+last.name+': '+result(last)+'. Jde se dál!';
 return '<button class="card fun-mascot" data-fun="mascot" aria-label="Maskot Smrček, klikni pro hlášku">'+mascotSVG(mood)+'<span class="fun-bubble">'+esc(say)+'</span></button>';
}
function timeMachine(){
 const md=today.slice(5),y=+today.slice(0,4),hits=[];
 for(let back=1;back<=10;back++){const d=(y-back)+'-'+md;
  for(const r of ranAll().filter(r=>r.date===d))hits.push([back,'🚒 '+r.name+': '+(r.np?'NP':result(r)+' s')+(r.rank?', '+r.rank+'. místo':'')]);
  for(const n of data.aktuality.filter(n=>n.date===d))hits.push([back,'📰 '+n.title]);
  for(const g of data.galerie.filter(g=>g.date===d))hits.push([back,'🖼️ '+(g.title||'fotka v galerii')])}
 if(!hits.length)return '';
 return '<section class="card fun-tm"><h2>⌛ Stroj času</h2>'+hits.slice(0,4).map(([b,t])=>'<p><b>Přesně před '+(b===1?'rokem':b+' lety')+':</b> '+esc(t)+'</p>').join('')+'</section>';
}
function dash(){
 return (on('maskot')?mascot():'')+(on('strojcasu')?timeMachine():'');
}

// ---------- 🃏 kartičky ----------
function rarity(m){const l=data.tym.map(x=>[x.id,cardStatsRaw(x).ovr]).sort((a,b)=>b[1]-a[1]),i=l.findIndex(x=>x[0]===m.id);return i<2?'legend':i<5?'epic':'rare'}
const cardStats=m=>({...cardStatsRaw(m),rar:rarity(m)});
function cardStatsRaw(m){
 const all=ranAll(),ps=playerStats(m,all),mine=ps.mine,valid=mine.filter(counted).map(time),teamBest=Math.min(...all.filter(counted).map(time).concat([99]));
 const avg=valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null;
 const spd=avg==null?40:Math.max(40,Math.min(99,Math.round(99-(avg-teamBest)*6)));
 const rel=mine.length?Math.max(30,Math.round(mine.filter(r=>!r.np).length/mine.length*99)):40;
 const exp=Math.min(99,20+mine.length*3),bad=badgesOn(m)?memberBadges(m).length:0,hero=Math.min(99,30+bad*6+ps.medals*4);
 const ovr=Math.round((spd+rel+exp+hero)/4);
 return {spd,rel,exp,hero,ovr,rar:'rare',bad,starts:mine.length,medals:ps.medals};
}
const RAR={legend:['#facc15','#a16207','LEGENDÁRNÍ'],epic:['#a855f7','#5b21b6','EPICKÁ'],rare:['#3b82f6','#1e3a8a','VZÁCNÁ']};
function miniCard(m){
 const s=cardStats(m),[c1,c2,lbl]=RAR[s.rar];
 return '<button class="fun-mini" style="--c1:'+c1+';--c2:'+c2+'" data-fun="card" data-id="'+esc(m.id)+'"><span class="fun-ovr">'+s.ovr+'</span>'+(isImg(m.photo)?'<img src="'+esc(m.photo)+'" alt="" loading="lazy">':'<span class="fun-ph">🧑‍🚒</span>')+'<b>'+esc(nick(m))+'</b><span class="small">'+esc(m.role||'')+'</span><span class="fun-rar">'+lbl+'</span></button>';
}
async function cardCanvas(m){
 const s=cardStats(m),[c1,c2,lbl]=RAR[s.rar],W=720,H=1000,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
 const grd=g.createLinearGradient(0,0,W,H);grd.addColorStop(0,c1);grd.addColorStop(1,c2);g.fillStyle=grd;g.beginPath();g.roundRect(0,0,W,H,48);g.fill();
 g.fillStyle='#121311';g.beginPath();g.roundRect(28,28,W-56,H-56,34);g.fill();
 g.fillStyle=c1;g.font='800 120px system-ui,sans-serif';g.textAlign='left';g.fillText(String(s.ovr),64,170);g.font='700 30px system-ui,sans-serif';g.fillText(String(m.role||'Hasič').toUpperCase(),68,215);
 g.textAlign='right';g.font='800 28px system-ui,sans-serif';g.fillText(lbl,W-64,90);g.fillStyle='#fff';g.font='600 26px system-ui,sans-serif';g.fillText('SDH KRÁSNÁ',W-64,130);
 const load=src=>new Promise(ok=>{if(!src)return ok(null);const i=new Image();if(!String(src).startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
 const [ph,erb]=await Promise.all([load(isImg(m.photo)?m.photo:null),load('obrazky/erb.png')]);
 const px=W/2-190,py=240,ps=380;g.save();g.beginPath();g.roundRect(px,py,ps,ps,30);g.clip();g.fillStyle='#272a24';g.fillRect(px,py,ps,ps);
 if(ph){const k=Math.max(ps/ph.width,ps/ph.height);g.drawImage(ph,px+(ps-ph.width*k)/2,py+(ps-ph.height*k)/2,ph.width*k,ph.height*k)}else{g.font='200px system-ui';g.textAlign='center';g.fillText('🧑‍🚒',W/2,py+270)}
 g.restore();g.strokeStyle=c1;g.lineWidth=8;g.beginPath();g.roundRect(px,py,ps,ps,30);g.stroke();
 if(erb)g.drawImage(erb,W-150,py+ps-110,90,90*erb.height/erb.width);
 g.textAlign='center';g.fillStyle='#fff';g.font='800 64px system-ui,sans-serif';g.fillText(nick(m).toUpperCase(),W/2,700);
 g.fillStyle='#bcbfb1';g.font='500 28px system-ui,sans-serif';g.fillText(String(m.name||''),W/2,742);
 const st=[['RYCHLOST',s.spd],['SPOLEHLIVOST',s.rel],['ZKUŠENOST',s.exp],['HRDINSTVÍ',s.hero]];
 st.forEach(([l,v],i)=>{const x=80+(i%2)*300,y=800+Math.floor(i/2)*90;g.textAlign='left';g.fillStyle='#bcbfb1';g.font='700 24px system-ui,sans-serif';g.fillText(l,x,y);g.fillStyle='#272a24';g.beginPath();g.roundRect(x,y+14,250,20,10);g.fill();g.fillStyle=c1;g.beginPath();g.roundRect(x,y+14,250*v/99,20,10);g.fill();g.fillStyle='#fff';g.font='800 30px system-ui,sans-serif';g.textAlign='right';g.fillText(String(v),x+250,y)});
 g.textAlign='center';g.fillStyle='#bcbfb1';g.font='500 22px system-ui,sans-serif';g.fillText(s.starts+' startů · '+s.medals+'× bedna · '+s.bad+' odznaků',W/2,H-60);
 return cv;
}
async function openCard(id){
 const m=member(id);if(!m)return;dlg('<h2>🃏 Kartička</h2><p class="mut small">Připravuji…</p>');
 const cv=await cardCanvas(m);let url='';try{url=cv.toDataURL('image/jpeg',.85)}catch{}
 const msg=document.createElement('p');msg.className='mut small';
 const sh=await shareImage(cv,'karticka-'+(nick(m)||'hasic').toLowerCase().replace(/[^a-z0-9]+/gi,'-')+'.png',msg).catch(()=>null);
 dlg('<h2>🃏 '+esc(nick(m))+'</h2>'+(url?'<img src="'+url+'" alt="Kartička '+esc(m.name)+'" style="display:block;width:100%;max-width:300px;margin:8px auto;border-radius:16px">':'<p class="mut">Obrázek se nepodařilo vytvořit (fotka možná nejde načíst).</p>')+
  '<p class="small mut">Hodnoty počítá web ze statistik: rychlost z průměrného času, spolehlivost z platných pokusů, zkušenost ze startů, hrdinství z odznaků a beden.</p><div class="row">'+(sh?.canShare?'<button class="pri" data-x="share">📤 Sdílet</button>':'')+(sh&&downloads?'<button data-x="dl">⬇️ Stáhnout</button>':'')+'<button data-close>Zavřít</button></div>');
 $('#dlg').append(msg);
 if(sh){const a=$('#dlg [data-x=share]'),b=$('#dlg [data-x=dl]');if(a)a.onclick=sh.share;if(b)b.onclick=sh.download}
}
const memberExtra=m=>on('karticky')?'<button class="small" data-fun="card" data-id="'+esc(m.id)+'">🃏 Kartička</button>':'';

// ---------- 🥇 vyzvi kamaráda (tipovačka) ----------
function tipShare(r){
 if(!on('vyzva')||!r)return '';
 return '<button class="small" data-fun="challenge" data-id="'+esc(r.id)+'">📣 Vyzvi kamaráda</button>';
}
async function challenge(id,b){
 const r=data.zavody.find(x=>x.id===id),url=location.origin+location.pathname+'#tipovacka',text='Myslím, že Krásná na '+(r?r.name:'dalším závodě')+' dá pod 16! 🚒 Tipni si taky, jestli to trefíš líp než já:';
 if(navigator.share){try{await navigator.share({title:'Tipovačka SDH Krásná',text,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+' '+url);b.textContent='✓ Zkopírováno, pošli to dál'}catch{prompt('Zkopíruj a pošli:',text+' '+url)}
}

// ---------- ⏱️ reakční hra ----------
let game=null,board=null;
async function loadBoard(){
 if(!sb)return;try{const {data:rows,error}=await sb.from('hra').select('jmeno,ms').order('ms',{ascending:true}).limit(200);if(error)throw error;
  const best={};for(const x of rows){const k=x.jmeno.trim().toLowerCase();if(!best[k]||x.ms<best[k].ms)best[k]=x}board=Object.values(best).sort((a,b)=>a.ms-b.ms).slice(0,10)}catch{board=[]}
 if(location.hash==='#zabava')render();
}
function openGame(){
 game={state:'ready',t0:0,timer:null,tries:[]};
 dlg('<h2>⏱️ Jsi rychlejší než náš útok?</h2><p class="small">Až zazní výstřel a pole zezelená, co nejrychleji ťukni. Tři pokusy, počítá se průměr.</p><button class="fun-pad" data-fun="pad" aria-live="polite"><b>Ťukni pro start</b></button><div id="gres"></div><div class="row"><button data-close>Zavřít</button></div>');
}
function pad(b){
 const g=game;if(!g)return;
 if(g.state==='ready'||g.state==='done'){if(g.state==='done')g.tries=[];g.state='wait';b.className='fun-pad wait';b.innerHTML='<b>Připravit…</b><span>Čekej na výstřel</span>';
  g.timer=setTimeout(()=>{g.state='go';g.t0=performance.now();b.className='fun-pad go';b.innerHTML='<b>TEĎ!</b>';play('shot')},1200+Math.random()*2500);return}
 if(g.state==='wait'){clearTimeout(g.timer);g.state='ready';b.className='fun-pad early';b.innerHTML='<b>Ulítlo ti to! 🚫</b><span>To by byl ulitý start. Ťukni a zkus to znovu.</span>';return}
 if(g.state==='go'){const ms=Math.round(performance.now()-g.t0);g.tries.push(ms);
  if(g.tries.length<3){g.state='ready';b.className='fun-pad';b.innerHTML='<b>'+ms+' ms</b><span>Pokus '+g.tries.length+' / 3 · ťukni pro další</span>'}
  else{g.state='done';const avg=Math.round(g.tries.reduce((a,c)=>a+c,0)/3);b.className='fun-pad';b.innerHTML='<b>'+avg+' ms</b><span>průměr ze 3 pokusů · ťukni pro novou hru</span>';gameResult(avg)}}
}
function gameResult(avg){
 const verdict=avg<230?'Reakce jako strojník po třech kafích. Bereme tě do týmu! 🔥':avg<290?'Na startu bys neudělal ostudu. 💪':avg<360?'Dobrý fanoušek, ale strojník zatím ne. 😄':'Než zareaguješ, je útok dávno hotový. 🐌';
 const saved=store.get('hra_jmeno')||'';
 $('#gres').innerHTML='<p><b>'+verdict+'</b></p><p class="small mut">Náš útok trvá kolem 16 s, ty jsi zareagoval za '+(avg/1000).toFixed(2).replace('.',',')+' s.</p>'+
  '<form id="gform" class="row"><input name="jmeno" maxlength="20" required placeholder="Tvoje jméno do žebříčku" value="'+esc(saved)+'" aria-label="Jméno do žebříčku"><button class="pri">Zapsat do žebříčku</button></form><p id="gmsg" class="small" role="status"></p>';
 $('#gform').onsubmit=async e=>{e.preventDefault();const jmeno=sanitizeName(e.target.jmeno.value);if(jmeno.length<2)return $('#gmsg').textContent='Napiš aspoň 2 písmena.';
  store.set('hra_jmeno',jmeno);const btn=e.target.querySelector('button');btn.disabled=true;
  const {error}=sb?await sb.from('hra').insert({jmeno,ms:avg}):{error:1};
  $('#gmsg').textContent=error?'Zápis se nepovedl.':'Zapsáno! Najdeš se v žebříčku na stránce Zábava.';if(!error)loadBoard()};
}

// ---------- 🧯 kvíz ----------
function quizQuestions(){
 const y=lastYear(),yr=yearRaces(y),R=Math.random,qs=[],opts4=(correct,others)=>shuffle([correct,...shuffle(others.filter(o=>String(o)!==String(correct))).slice(0,3)]);
 const near=(n,arr)=>[...new Set(arr.map(x=>Math.max(0,Math.round(n+x))))];
 if(yr.length>=4){
  qs.push({q:'Kolik závodů jsme odběhli v sezóně '+y+'?',a:String(yr.length),o:opts4(String(yr.length),near(yr.length,[-6,-3,4,8,12]).map(String))});
  const np=yr.filter(r=>r.np).length;qs.push({q:'Kolik neplatných pokusů (NP) jsme měli v roce '+y+'?',a:String(np),o:opts4(String(np),near(np,[-4,-2,2,3,5]).map(String))});
  const pod=yr.filter(medal).length;qs.push({q:'Kolikrát jsme v roce '+y+' stáli na bedně?',a:pod+'×',o:opts4(pod+'×',near(pod,[-3,-2,2,4,7]).map(x=>x+'×'))});
  const val=yr.filter(counted);if(val.length>=4){const b=val.reduce((a,r)=>time(r)<time(a)?r:a);
   qs.push({q:'Jaký byl náš nejlepší čas v sezóně '+y+'?',a:fmt(time(b))+' s',o:opts4(fmt(time(b))+' s',[.38,.71,-.44,1.2].map(d=>fmt(time(b)+d)+' s'))});
   qs.push({q:'Kde jsme v roce '+y+' zaběhli nejlepší čas?',a:b.name,o:opts4(b.name,[...new Set(val.map(r=>r.name))])})}
  const win=yr.find(r=>+r.rank===1);if(win)qs.push({q:'Kde jsme v roce '+y+' vyhráli?',a:win.name,o:opts4(win.name,[...new Set(yr.filter(r=>+r.rank!==1).map(r=>r.name))])});
  const st=data.tym.map(m=>[m,yr.filter(r=>lineup(r).includes(m.id)).length]).sort((a,b)=>b[1]-a[1]);
  if(st.length>=4&&st[0][1]>st[1][1])qs.push({q:'Kdo měl v roce '+y+' nejvíc startů?',a:st[0][0].name,o:opts4(st[0][0].name,st.slice(1).map(x=>x[0].name))});
  const km=Math.round(sum(data.zavody.filter(r=>String(r.date).startsWith(y)&&r.date<=today),'km')/100)*100;
  if(km>0)qs.push({q:'Kolik zhruba kilometrů jsme v roce '+y+' najezdili na závody?',a:'≈ '+nf(km)+' km',o:opts4('≈ '+nf(km)+' km',[.5,.7,1.6,2.2].map(k=>'≈ '+nf(Math.round(km*k/100)*100)+' km'))});
 }
 const gen=[
  {q:'Kolik členů má družstvo při požárním útoku?',a:'7',o:['5','6','7','9']},
  {q:'Co je savice?',a:'Sací hadice, kterou mašina nasává vodu z kádě',o:['Sací hadice, kterou mašina nasává vodu z kádě','Hadice od rozdělovače k proudnici','Náhradník na lavičce','Druh terče']},
  {q:'K čemu je rozdělovač?',a:'Rozdělí vodu z béčka do dvou céček',o:['Rozdělí vodu z béčka do dvou céček','Měří čas útoku','Ohřívá vodu v kádi','Rozděluje párky po závodě']},
  {q:'Kdy se zastaví čas útoku?',a:'Když jsou zasažené oba terče',o:['Když jsou zasažené oba terče','Když strojník nastartuje','Když voda doteče k rozdělovači','Po jedné minutě']},
  {q:'Co znamená zkratka NP?',a:'Neplatný pokus',o:['Neplatný pokus','Nový proudař','Nejlepší práce','Nafta pryč']},
  {q:'Odkud mašina při útoku bere vodu?',a:'Z kádě',o:['Z kádě','Z hydrantu','Z cisterny auta','Z potoka u trati']},
  {q:'Kdo obsluhuje mašinu?',a:'Strojník',o:['Strojník','Košař','Rozdělovač','Levý proud']},
  {q:'Který čas proudů se počítá jako výsledek útoku?',a:'Ten pomalejší',o:['Ten pomalejší','Ten rychlejší','Průměr obou','Součet obou']}];
 const pickData=shuffle(qs,R).slice(0,6);
 return shuffle([...pickData,...shuffle(gen,R).slice(0,10-pickData.length)],R).map(q=>({...q,o:q.o.length<4?shuffle([...new Set([q.a,...q.o])]):q.o}));
}
let quiz=null;
function openQuiz(){quiz={qs:quizQuestions(),i:0,ok:0};quizStep()}
function quizStep(){
 const z=quiz,q=z.qs[z.i];
 if(!q){const s=z.ok,n=z.qs.length,t=s>=n?'🏆 Velitel sboru':s>=n-1?'🎖️ Velitel družstva':s>=n*.7?'🧯 Strojník':s>=n*.4?'🧑‍🚒 Hasič v záloze':'🐣 Hasič amatér';
  if(s>=n-1){confetti();play('siren')}
  return dlg('<h2>🧯 Hotovo!</h2><p style="font-size:2rem"><b>'+s+' / '+n+'</b></p><p>Tvoje hodnost: <b>'+t+'</b></p><div class="row"><button class="pri" data-fun="quiz">Hrát znovu</button><button data-close>Zavřít</button></div>')}
 dlg('<h2>🧯 Hasičský kvíz</h2><p class="mut small">Otázka '+(z.i+1)+' / '+z.qs.length+' · správně '+z.ok+'</p><h3>'+esc(q.q)+'</h3><div class="fun-opts">'+q.o.map((o,i)=>'<button data-fun="qa" data-i="'+i+'">'+esc(o)+'</button>').join('')+'</div><p id="qfb" role="status"></p><div class="row"><button data-close>Ukončit</button></div>');
}
function quizAnswer(i){
 const z=quiz,q=z.qs[z.i],ok=q.o[i]===q.a;if(z.lock)return;z.lock=1;if(ok)z.ok++;
 document.querySelectorAll('#dlg [data-fun=qa]').forEach((b,j)=>{b.disabled=true;if(q.o[j]===q.a)b.classList.add('good');else if(j===+i)b.classList.add('bad')});
 $('#qfb').textContent=ok?'✅ Správně!':'❌ Správně je: '+q.a;play(ok?'ding':'shot');
 setTimeout(()=>{z.lock=0;z.i++;quizStep()},ok?900:1700);
}

// ---------- 🧑‍🚒 který post jsi ty ----------
const PQ=[
 ['Ráno vstáváš…',[['Hned, budík nepotřebuju','Stroj'],['Až na třetí budík','Koš'],['Ještě před budíkem a jdu si zaběhat','Béčka'],['Kdy se mi chce, ale pak jsem nejrychlejší','Levý proud']]],
 ['Na grilovačce jsi ten, kdo…',[['Hlídá gril a přikládá','Stroj'],['Rozdává jídlo, aby měl každý stejně','Rozdělovač'],['Přinese, co chybí, a spojí lidi dohromady','Savice'],['Je středem pozornosti','Pravý proud']]],
 ['Tvoje superschopnost?',[['Mířit přesně','Levý proud'],['Klid v každé situaci','Koš'],['Síla a rychlé ruce','Savice'],['Sprint','Béčka']]],
 ['Ve škole/v práci jsi…',[['Ten, co všechno organizuje','Rozdělovač'],['Technik, co všechno opraví','Stroj'],['Ten, co se nikdy nevzdá','Pravý proud'],['Tichý pracant','Koš']]],
 ['Oblíbené heslo?',[['Pomalu, ale jistě','Koš'],['Kdo zaváhá, nestříká','Levý proud'],['Všechno má svůj řád','Rozdělovač'],['Plný plyn!','Béčka']]]];
const PDESC={'Koš':'Klidná síla. Bez tebe by nebyla voda, a všichni to vědí. Nervy máš z ledu, i když ti teče do rukávu.','Savice':'Spojuješ lidi i hadice. Silný, rychlý a spolehlivý. Když něco netěsní, ty to utáhneš.',
 'Stroj':'Technický mozek týmu. Mašinu znáš líp než vlastní boty a v klidu jí dáváš plyn ve správnou chvíli.','Béčka':'Sprinter s nekonečnou energií. Hadice se ti v rukou rozbalí, ani nevíš jak.',
 'Rozdělovač':'Organizátor a diplomat. Rozdělíš vodu, párky i úkoly a všichni jsou spokojení.','Levý proud':'Ostrostřelec s nervy ze železa. Kam se podíváš, tam se terč sklopí.','Pravý proud':'Hvězda finiše. Miluješ pozornost, a terče milují tebe.'};
let pq=null;
function openPost(){pq={i:0,s:{}};postStep()}
function postStep(){
 const q=PQ[pq.i];
 if(!q){const top=Object.entries(pq.s).sort((a,b)=>b[1]-a[1])[0][0];confetti(80);return dlg('<h2>🧑‍🚒 Jsi '+esc(top)+'!</h2><p>'+esc(PDESC[top])+'</p><div class="row"><button class="pri" data-fun="post">Znovu</button><button data-close>Zavřít</button></div>')}
 dlg('<h2>🧑‍🚒 Který post jsi ty?</h2><p class="mut small">Otázka '+(pq.i+1)+' / '+PQ.length+'</p><h3>'+esc(q[0])+'</h3><div class="fun-opts">'+q[1].map(([t,p])=>'<button data-fun="pa" data-p="'+esc(p)+'">'+esc(t)+'</button>').join('')+'</div><div class="row"><button data-close>Ukončit</button></div>');
}

// ---------- 🧠 pamatuješ si ----------
let mem=null;
function openMemory(){
 const pool=ranAll().filter(counted);if(pool.length<4)return dlg('<h2>🧠 Pamatuješ si?</h2><p>Na tuhle hru je potřeba aspoň 4 závody s platným časem.</p><div class="row"><button data-close>Zavřít</button></div>');
 mem={rounds:shuffle(pool).slice(0,5),i:0,ok:0};memStep();
}
function memStep(){
 const r=mem.rounds[mem.i];
 if(!r)return dlg('<h2>🧠 Výsledek</h2><p style="font-size:2rem"><b>'+mem.ok+' / '+mem.rounds.length+'</b></p><p>'+(mem.ok>=4?'Paměť jako kronikář sboru! 📚':mem.ok>=2?'Slušné, ale kronika by se zlobila. 😄':'Asi jsi u toho nebyl, co? 🙈')+'</p><div class="row"><button class="pri" data-fun="memory">Znovu</button><button data-close>Zavřít</button></div>');
 const others=shuffle([...new Set(ranAll().filter(x=>x.name!==r.name).map(x=>x.name))]).slice(0,3),o=shuffle([r.name,...others]);mem.o=o;mem.a=r.name;
 dlg('<h2>🧠 Pamatuješ si?</h2><p class="mut small">Kolo '+(mem.i+1)+' / '+mem.rounds.length+'</p><p>Ze kterého závodu je tenhle čas?</p><p style="font-size:2.4rem;text-align:center"><b>'+fmt(time(r))+' s</b></p><p class="small mut" style="text-align:center">'+(catOf(r)==='dorost'?'dorost · ':'')+esc(leagueLabel(r)||'')+'</p><div class="fun-opts">'+o.map((n,i)=>'<button data-fun="ma" data-i="'+i+'">'+esc(n)+'</button>').join('')+'</div><p id="mfb" role="status"></p>');
}
function memAnswer(i){
 if(mem.lock)return;mem.lock=1;const ok=mem.o[i]===mem.a,r=mem.rounds[mem.i];if(ok)mem.ok++;
 document.querySelectorAll('#dlg [data-fun=ma]').forEach((b,j)=>{b.disabled=true;if(mem.o[j]===mem.a)b.classList.add('good');else if(j===+i)b.classList.add('bad')});
 $('#mfb').textContent=(ok?'✅ Přesně tak! ':'❌ ')+r.name+', '+day(r.date)+(r.rank?', '+r.rank+'. místo':'');play(ok?'ding':'shot');
 setTimeout(()=>{mem.lock=0;mem.i++;memStep()},1600);
}

// ---------- 🎰 kolo štěstí ----------
const TASKS=['Kdo řídí na příští závod?','Kdo veze pivo?','Kdo myje savice?','Kdo platí párky?','Kdo uklízí základnu?','Kdo nese káď?'];
let wheel=null;
function openWheel(){
 const names=(store.get('kolo')||data.tym.map(nick).join('\n')).split('\n').map(s=>s.trim()).filter(Boolean);
 dlg('<h2>🎰 Kolo štěstí</h2><label>Co losujeme?<select id="wtask">'+opt(TASKS.map(t=>[t,t]),TASKS[0])+'</select></label><canvas id="wcv" width="600" height="600" style="width:100%;max-width:320px;display:block;margin:12px auto" role="img" aria-label="Kolo štěstí"></canvas><p id="wres" style="text-align:center;font-size:1.3rem" role="status"></p><div class="row"><button class="pri" data-fun="spin">🎰 Roztočit</button><button data-close>Zavřít</button></div><details><summary class="small">Upravit jména na kole</summary><textarea id="wnames" rows="6" style="width:100%">'+esc(names.join('\n'))+'</textarea><p class="small mut">Každé jméno na nový řádek.</p></details>');
 wheel={names,angle:0,spinning:false};drawWheel();
 $('#wnames').oninput=e=>{wheel.names=e.target.value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,24);store.set('kolo',wheel.names.join('\n'));drawWheel()};
}
function drawWheel(){
 const cv=$('#wcv');if(!cv)return;const g=cv.getContext('2d'),n=Math.max(1,wheel.names.length),C=['#facc15','#2563eb','#1f7a3a','#ef4444','#a855f7','#f97316'];g.clearRect(0,0,600,600);
 for(let i=0;i<n;i++){const a0=wheel.angle+i*2*Math.PI/n,a1=a0+2*Math.PI/n;g.beginPath();g.moveTo(300,300);g.arc(300,300,280,a0,a1);g.fillStyle=C[i%C.length];g.fill();g.strokeStyle='#121311';g.lineWidth=3;g.stroke();
  g.save();g.translate(300,300);g.rotate((a0+a1)/2);g.textAlign='right';g.fillStyle=C[i%C.length]==='#facc15'?'#121311':'#fff';g.font='700 '+(n>12?22:30)+'px system-ui,sans-serif';g.fillText(String(wheel.names[i]||'?').slice(0,14),262,10);g.restore()}
 g.beginPath();g.arc(300,300,36,0,6.3);g.fillStyle='#121311';g.fill();g.fillStyle='#ef4444';g.beginPath();g.moveTo(300,4);g.lineTo(282,44);g.lineTo(318,44);g.closePath();g.fill();
}
function spin(){
 if(!wheel||wheel.spinning||!wheel.names.length)return;wheel.spinning=true;$('#wres').textContent='';play('engine');
 const start=wheel.angle,total=8*Math.PI+Math.random()*2*Math.PI,t0=performance.now(),D=3200;
 (function f(t){const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);wheel.angle=start+total*e;drawWheel();
  if(k<1)return requestAnimationFrame(f);wheel.spinning=false;const n=wheel.names.length,a=((-Math.PI/2-wheel.angle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),i=Math.floor(a/(2*Math.PI/n));
  $('#wres').innerHTML=esc($('#wtask').value.replace('?',':'))+' <b>'+esc(wheel.names[i])+'</b> 🎉';play('ding')})(t0);
}

// ---------- 📸 memy ----------
let memeImg=null;
function openMeme(){
 const pics=data.galerie.filter(g=>isImg(g.photo)).slice(-12).reverse();
 dlg('<h2>📸 Generátor memů</h2><p class="small">Vyber fotku z galerie nebo nahraj vlastní a dopiš text.</p><div class="fun-pics">'+pics.map((g,i)=>'<button data-fun="mpic" data-src="'+esc(g.photo)+'" aria-label="Fotka '+(i+1)+'"><img src="'+esc(g.photo)+'" alt="" loading="lazy"></button>').join('')+'</div>'+
  '<label>Vlastní fotka<input type="file" accept="image/*" id="mfile"></label><label>Text nahoře<input id="mtop" maxlength="60" value="KDYŽ STROJNÍK ŘEKNE"></label><label>Text dole<input id="mbot" maxlength="60" value="„TO DÁME POD 16“"></label>'+
  '<canvas id="mcv" width="1080" height="1080" style="width:100%;max-width:360px;display:block;margin:12px auto;border-radius:8px;background:#272a24" role="img" aria-label="Náhled memu"></canvas><p id="mmsg" class="small mut" role="status"></p><div class="row">'+(downloads?'<button class="pri" data-fun="mdl">⬇️ Stáhnout</button>':'')+'<button data-fun="mshare">📤 Sdílet</button><button data-close>Zavřít</button></div>');
 memeImg=null;drawMeme();
 $('#mtop').oninput=$('#mbot').oninput=drawMeme;
 $('#mfile').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{memeImg=i;drawMeme()};i.src=URL.createObjectURL(f)};
 if(pics[0])memePic(pics[0].photo);
}
function memePic(src){const i=new Image();if(!String(src).startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>{memeImg=i;drawMeme()};i.onerror=()=>{$('#mmsg').textContent='Tuhle fotku se nepodařilo načíst, zkus jinou.'};i.src=src}
function drawMeme(){
 const cv=$('#mcv');if(!cv)return;const g=cv.getContext('2d'),W=1080;let H=1080;
 if(memeImg){H=Math.round(Math.min(1350,Math.max(720,W*memeImg.height/memeImg.width)));cv.height=H;const k=Math.max(W/memeImg.width,H/memeImg.height);g.drawImage(memeImg,(W-memeImg.width*k)/2,(H-memeImg.height*k)/2,memeImg.width*k,memeImg.height*k)}
 else{cv.height=H;g.fillStyle='#272a24';g.fillRect(0,0,W,H);g.fillStyle='#bcbfb1';g.font='600 40px system-ui';g.textAlign='center';g.fillText('Vyber fotku',W/2,H/2)}
 const txt=(t,y,base)=>{t=String(t||'').toUpperCase();if(!t)return;let fs=96;g.font='900 '+fs+'px Impact,"Arial Black",system-ui,sans-serif';while(g.measureText(t).width>W-60&&fs>40){fs-=4;g.font='900 '+fs+'px Impact,"Arial Black",system-ui,sans-serif'}
  g.textAlign='center';g.textBaseline=base;g.lineWidth=fs/7;g.strokeStyle='#000';g.lineJoin='round';g.strokeText(t,W/2,y);g.fillStyle='#fff';g.fillText(t,W/2,y)};
 txt($('#mtop')?.value,24,'top');txt($('#mbot')?.value,H-24,'bottom');g.textBaseline='alphabetic';
}
async function memeOut(kind){
 const cv=$('#mcv');try{const sh=await shareImage(cv,'mem-sdh-krasna.png',$('#mmsg'));if(kind==='share'&&sh.canShare)return sh.share();return sh.download()}catch{$('#mmsg').textContent='Tuhle fotku nejde uložit (je z jiného webu). Nahraj ji jako vlastní.'}
}

// ---------- vtipné statistiky ----------
function funStats(){
 const y=lastYear(),yr=yearRaces(y),parts=[];
 if(on('pivo')){
  const debt={};for(const r of yr)for(const id of errWhos(r))debt[id]=(debt[id]||0)+1;
  const rows=Object.entries(debt).map(([id,n])=>[member(id),n]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]);
  parts.push(section('🍺 Pivní dluh '+esc(y),'<p class="small mut">Pravidlo: každá zapsaná chyba = 1 pivo pro tým.</p>'+(rows.length?tbl(['','Kdo','Dluží'],rows.map(([m,n],i)=>[i===0?'👑':'',esc(m.name)+(i===0?' <span class="small mut">(dlužník roku)</span>':''),'🍺'.repeat(Math.min(n,8))+(n>8?' +'+(n-8):'')+' <b>'+n+'</b>'])):'<p>Nikdo nic nedluží. Buď jste bezchybní, nebo se chyby nezapisují. 🤔</p>'))) }
 const attacks=yr.length,people=yr.reduce((a,r)=>a+(lineup(r).length||7),0);
 const tiles=[];
 if(on('parky'))tiles.push(['🌭','Párkový index',nf(people*2)+' párků','2 párky na závodníka a závod. To je '+nf(people*2*.15)+' m párků v řadě.']);
 if(on('hadice'))tiles.push(['📏','Rozvinuté hadice','≈ '+(attacks*120/1000).toFixed(1).replace('.',',')+' km','počítáme 2 béčka a 4 céčka po 20 m na útok, tedy '+nf(attacks*120/105)+'× délka fotbalového hřiště']);
 if(on('voda'))tiles.push(['💧','Vodní účet','≈ '+nf(attacks*500)+' l','odhad 500 l na útok, to je '+nf(attacks*500/150)+' plných van']);
 if(on('kohout')){const c={};for(const r of yr)if(r.firstArrive)c[r.firstArrive]=(c[r.firstArrive]||0)+1;const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
  tiles.push(['🐓','Kohout roku',top&&member(top[0])?esc(nick(member(top[0]))):'zatím nikdo',top?top[1]+'× přijel na závod první':'zapisuj u závodu v „Další údaje“ → Kdo přijel první'])}
 if(tiles.length)parts.push('<section class="card"><h2>📊 Vtipné statistiky '+esc(y)+'</h2><div class="tiles">'+tiles.map(([i,l,v,n])=>'<div class="tile"><i>'+i+'</i><span>'+l+'</span><b>'+v+'</b><div class="small mut">'+n+'</div></div>').join('')+'</div></section>');
 if(on('hanba')){
  const val=yr.filter(counted),slow=val.length?val.reduce((a,r)=>time(r)>time(a)?r:a):null,nps=yr.filter(r=>r.np);
  parts.push(section('🐌 Síň hanby '+esc(y),(slow?'<p><b>Nejpomalejší útok:</b> '+esc(slow.name)+' · '+fmt(time(slow))+' s ('+day(slow.date)+'). Ale i tak jsme trefili! 💪</p>':'')+(nps.length?'<p><b>Neplatné pokusy ('+nps.length+'):</b></p><ul class="fun-list">'+nps.map(r=>'<li><a href="#zavod-'+esc(r.id)+'">'+esc(r.name)+'</a> · <i>„'+esc(excuseFor(r))+'“</i></li>').join('')+'</ul>':'<p>Žádné NP. Síň hanby je prázdná! 🎉</p>')))}
 return parts.join('');
}

// ---------- 🏆 Oscary ----------
let votes=null;
const oscCfg=()=>({open:false,rok:today.slice(0,4),kategorie:'Nejhezčí pád\nHláška roku\nNejlepší účes pod helmou\nNejvětší hecíř\nSmolař roku',...data.nastaveni.find(x=>x.id==='oscary')});
async function loadVotes(rok){if(!sb)return;try{const {data:rows,error}=await sb.from('hlasy').select('kategorie,volba').eq('rok',rok);if(error)throw error;votes=rows}catch{votes=[]}if(location.hash==='#zabava')render()}
function oscars(){
 const c=oscCfg(),cats=String(c.kategorie||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,10),open=String(c.open)==='true',rok=String(c.rok);
 if(votes===null)loadVotes(rok);
 const res=k=>{const cnt={};for(const v of votes||[])if(v.kategorie===k)cnt[v.volba]=(cnt[v.volba]||0)+1;return Object.entries(cnt).sort((a,b)=>b[1]-a[1])};
 const showRes=!open||canWrite;
 let h='<p class="small mut">'+(open?'Hlasování je otevřené! Hlasuj v každé kategorii jednou.':'Hlasování je teď zavřené.'+((votes||[]).length?' Tady jsou výsledky:':''))+'</p>';
 for(const k of cats){
  const my=store.get('osc_'+rok+'_'+k),r=res(k);
  h+='<div class="fun-osc"><h3>🏆 '+esc(k)+'</h3>'+(open&&!my?'<div class="fun-opts small">'+data.tym.map(m=>'<button data-fun="vote" data-k="'+esc(k)+'" data-v="'+esc(nick(m))+'">'+esc(nick(m))+'</button>').join('')+'</div>':open?'<p class="small">✅ Tvůj hlas: <b>'+esc(my)+'</b></p>':'')+
   (showRes&&r.length?'<p class="small">'+r.slice(0,3).map(([v,n],i)=>['🥇','🥈','🥉'][i]+' '+esc(v)+' ('+n+')').join(' · ')+(canWrite&&open?' <span class="mut">(výsledky vidí jen správci, dokud hlasování běží)</span>':'')+'</p>':'')+'</div>'}
 if(canWrite)h+='<details class="fun-admin"><summary class="small">⚙️ Nastavení Oscarů (jen správci)</summary><label>Rok<input id="oscrok" type="number" value="'+esc(rok)+'"></label><label>Kategorie (každá na nový řádek)<textarea id="osckat" rows="5" style="width:100%">'+esc(cats.join('\n'))+'</textarea></label><div class="row"><button class="pri" data-fun="oscsave" data-open="'+(open?'0':'1')+'">'+(open?'⏹️ Uložit a ukončit hlasování':'▶️ Uložit a spustit hlasování')+'</button></div></details>';
 return section('🏆 Hasičské Oscary '+esc(rok),h);
}
async function vote(k,v,b){
 const c=oscCfg(),rok=String(c.rok);if(store.get('osc_'+rok+'_'+k)||!sb)return;b.disabled=true;
 const {error}=await sb.from('hlasy').insert({rok,kategorie:k,volba:v});
 if(error){b.disabled=false;b.textContent='Nepovedlo se';return}
 store.set('osc_'+rok+'_'+k,v);(votes||(votes=[])).push({kategorie:k,volba:v});play('ding');render();
}
async function oscSave(openFlag){
 const rok=String($('#oscrok').value||today.slice(0,4)).slice(0,4),kat=$('#osckat').value.split('\n').map(s=>s.trim().slice(0,60)).filter(Boolean).join('\n');
 try{await db.doc('nastaveni/oscary').set({open:openFlag==='1'?'true':'false',rok,kategorie:kat});votes=null;render()}catch{alert('Uložení se nepovedlo.')}
}

// ---------- 📅 horoskop ----------
function horoscope(){
 const d=new Date(today+'T12:00:00'),onejan=new Date(d.getFullYear(),0,1),wk=Math.ceil(((d-onejan)/864e5+onejan.getDay()+1)/7),key=d.getFullYear()+'-'+wk;
 const op=shuffle(HORO.open,rng('ho'+key)),lu=shuffle(HORO.lucky,rng('hl'+key));
 return section('📅 Hasičský horoskop · '+wk+'. týden','<div class="fun-horo">'+POSTS.map((p,i)=>{const r=rng('h'+key+p);return '<div><b>'+esc(p)+'</b><p class="small">'+esc(op[i%op.length])+' '+esc(pick(HORO.msg[p]||HORO.msg['Koš'],r))+'</p><p class="small mut">Šťastný předmět: '+esc(lu[i%lu.length])+' · číslo '+(1+Math.floor(r()*20))+'</p></div>'}).join('')+'</div>');
}

// ---------- 💦 stříkni, 🔊 zvukovka, 🎬 trailer, 🕹️ tajný kód ----------
function squirt(){
 const o=document.createElement('div');o.className='fun-squirt';o.innerHTML='<div class="fun-jet"></div><div class="fun-target">🎯</div>'+Array.from({length:14},(_,i)=>'<i style="--d:'+i+'"></i>').join('');document.body.append(o);
 play('water');setTimeout(()=>o.classList.add('hit'),700);setTimeout(()=>o.remove(),2600);
}
function truck(){
 const o=document.createElement('div');o.className='fun-truck';o.innerHTML='<span class="fun-truck-car">🚒</span>';document.body.append(o);
 play('siren');setTimeout(()=>{squirt();confetti(100)},1400);setTimeout(()=>o.remove(),3800);
}
function trailer(){
 const y=lastYear(),yr=yearRaces(y),val=yr.filter(counted).map(time),best=val.length?Math.min(...val):null,next=+y+1;
 const o=document.createElement('div');o.className='fun-trailer';o.setAttribute('role','dialog');o.setAttribute('aria-label','Trailer na sezónu');
 const slides=['SDH KRÁSNÁ UVÁDÍ…','Sezóna '+y+': '+yr.length+' závodů'+(best?' · osobák '+fmt(best)+' s':'')+' · '+yr.filter(medal).length+'× bedna','Hadice jsou smotané.','Mašina je natankovaná.','Smrčky se probouzejí…','3','2','1','SEZÓNA '+next,'JEDEME! 🚒'];
 o.innerHTML='<button class="fun-tclose" aria-label="Zavřít trailer">✕</button><img src="obrazky/erb.png" alt="" class="fun-terb"><div class="fun-tline"></div>';document.body.append(o);
 let i=0;const step=()=>{if(!o.isConnected)return;const l=o.querySelector('.fun-tline');l.classList.remove('in');void l.offsetWidth;l.textContent=slides[i];l.classList.add('in');
  if(/^[321]$/.test(slides[i]))play('ding');if(slides[i].startsWith('SEZÓNA'))play('engine');if(slides[i].startsWith('JEDEME')){play('siren');confetti();o.classList.add('final')}
  i++;if(i<slides.length)setTimeout(step,/^[321]$/.test(slides[i-1])?900:1700);else setTimeout(()=>o.remove(),3500)};
 o.querySelector('.fun-tclose').onclick=()=>o.remove();step();
}
let keyBuf='',taps=[];
document.addEventListener('keydown',e=>{if(!on('tajny')||e.target.closest('input,textarea,select'))return;keyBuf=(keyBuf+String(e.key||'').toLowerCase()).slice(-6);if(keyBuf==='krasna'){keyBuf='';truck()}});
document.addEventListener('click',e=>{if(!on('tajny')||!e.target.closest('header b'))return;const t=Date.now();taps=taps.filter(x=>t-x<2500);taps.push(t);if(taps.length>=5){taps=[];truck()}});

// ---------- stránka Zábava ----------
function card(icon,title,text,btn,fn,extra=''){return '<section class="card fun-card"><h2>'+icon+' '+title+'</h2><p class="small">'+text+'</p><div class="row"><button class="pri" data-fun="'+fn+'">'+btn+'</button></div>'+extra+'</section>'}
function page(){
 if(on('hra')&&board===null)loadBoard();
 let h='<h1>Zábava</h1><p class="mut">Hry, kvízy a hasičské hovadiny. 🚒 '+(on('tajny')?'<span class="small">Psst… zkus na webu napsat <b>krasna</b>, nebo 5× ťukni na nápis SDH Krásná nahoře.</span>':'')+'</p>'+
 '<div class="row"><button data-fun="sound" aria-pressed="'+soundOn()+'">'+(soundOn()?'🔊 Zvuky zapnuté':'🔇 Zvuky vypnuté')+'</button></div><div class="fun-grid">';
 if(on('hra'))h+=card('⏱️','Jsi rychlejší než náš útok?','Reakční hra: po výstřelu co nejrychleji ťukni.','Hrát','game',board&&board.length?'<h3>Žebříček</h3><ol class="fun-board">'+board.map(x=>'<li><b>'+esc(x.jmeno)+'</b> '+x.ms+' ms</li>').join('')+'</ol>':'<p class="small mut">Žebříček je zatím prázdný. Buď první!</p>');
 if(on('kviz'))h+=card('🧯','Hasičský kvíz','10 otázek o požárním útoku a o našem týmu.','Spustit kvíz','quiz');
 if(on('post'))h+=card('🧑‍🚒','Který post jsi ty?','5 otázek a zjistíš, kam bys patřil v útoku.','Zjistit','post');
 if(on('pamet'))h+=card('🧠','Pamatuješ si?','Ukážeme čas, ty hádáš závod.','Hrát','memory');
 if(on('kolo'))h+=card('🎰','Kolo štěstí','Kdo řídí, kdo veze pivo, kdo myje savice?','Roztočit','wheel');
 if(on('memy'))h+=card('📸','Generátor memů','Fotka z galerie + text = mem do skupiny.','Vytvořit mem','meme');
 if(on('zvuky'))h+='<section class="card fun-card"><h2>🔊 Zvukovka</h2><div class="fun-snd"><button data-fun="snd" data-s="shot">🔫 Výstřel</button><button data-fun="snd" data-s="siren">🚨 Siréna</button><button data-fun="snd" data-s="engine">⚙️ Mašina</button><button data-fun="snd" data-s="water">💦 Voda</button><button data-fun="snd" data-s="jedem">📣 Jedeeem!</button></div></section>';
 if(on('stribni')||on('trailer'))h+='<section class="card fun-card"><h2>🎬 Show</h2><div class="row">'+(on('stribni')?'<button class="pri" data-fun="squirt">💦 Stříkni!</button>':'')+(on('trailer')?'<button data-fun="trailer">▶️ Trailer na sezónu</button>':'')+'</div></section>';
 h+='</div>';
 if(on('karticky')&&data.tym.length)h+=section('🃏 Hasičské kartičky','<p class="small mut">Klikni na kartičku a stáhni si ji do stories.</p><div class="fun-cards">'+data.tym.map(miniCard).join('')+'</div>');
 h+=funStats();
 if(on('oscary'))h+=oscars();
 if(on('horoskop'))h+=horoscope();
 if(on('slovnik'))h+=section('📖 Hasičský slovníček','<dl class="fun-dict">'+SLOVNIK.map(([t,d])=>'<dt>'+esc(t)+'</dt><dd>'+esc(d)+'</dd>').join('')+'</dl>');
 return h;
}

// ---------- ovládání ----------
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fun]');if(!b)return;const f=b.dataset.fun,d=b.dataset;
 ({excuse:()=>{const p=b.parentElement.querySelector('.fun-exc');p.textContent='„'+EXCUSES[Math.floor(Math.random()*EXCUSES.length)]+'“'},
  fan:()=>fan(d.id,b),mascot:()=>{const s=b.querySelector('.fun-bubble');s.textContent=QUIPS[Math.floor(Math.random()*QUIPS.length)];b.classList.remove('jump');void b.offsetWidth;b.classList.add('jump')},
  card:()=>openCard(d.id),challenge:()=>challenge(d.id,b),game:openGame,pad:()=>pad(b),quiz:openQuiz,qa:()=>quizAnswer(+d.i),post:openPost,
  pa:()=>{pq.s[d.p]=(pq.s[d.p]||0)+1;pq.i++;postStep()},memory:openMemory,ma:()=>memAnswer(+d.i),wheel:openWheel,spin,meme:openMeme,mpic:()=>memePic(d.src),
  mdl:()=>memeOut('dl'),mshare:()=>memeOut('share'),vote:()=>vote(d.k,d.v,b),oscsave:()=>oscSave(d.open),snd:()=>{const o=soundOn();store.set('zvuk','1');SND[d.s]();if(!o)store.set('zvuk','0')},
  squirt,trailer,sound:()=>{store.set('zvuk',soundOn()?'0':'1');render()}}[f]||(()=>{}))();
});
window.Fun={page,dash,nextExtra,excuseBlock,onDetail,memberExtra,tipShare,on};
})();
