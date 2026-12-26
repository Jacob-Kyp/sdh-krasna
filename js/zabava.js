// SDH Krásná – Zábava (hry, vtipné statistiky a hasičské hovadiny).
// Načítá se až po hlavním skriptu v index.html a používá jeho funkce a data.
// Každá část jde vypnout v Dashboard → ⚙️ Admin panel → „Co uvidí návštěvníci“ → skupina Zábava.
/* global data,races,ran,counted,time,fmt,day,esc,lineup,errWhos,errPosts,playerStats,memberBadges,badgesOn,catOf,medal,
   sb,db,canWrite,see,today,render,$,opt,tbl,section,result,leagueLabel,going,training,byDate,isImg,POSTS,VIS,openDetail,
   downloads,armed,num,openTipRaces,tipsOk,seasonYear,sum,asVisitor,shrink,training */
(()=>{
'use strict';
const KEYS=[
 ['tab_zabava','🎉 Záložka Zábava'],
 ['f_hra','⏱️ Reakční hra'],['f_kolo','🎰 Kolo štěstí'],['f_memy','📸 Generátor memů'],
 ['f_pivo','🍺 Pivní dluh'],['f_hadice','📏 Hadicová statistika'],['f_voda','💧 Vodní účet'],['f_kohout','🐓 Kohout roku'],['f_hanba','🐌 Síň hanby'],
 ['f_vymluvy','🎲 Generátor výmluv u NP'],['f_koule','🔮 Křišťálová koule'],['f_fandim','🌡️ Hecometr (Fandím!)'],['f_konfety','🎉 Konfety a siréna'],
 ['f_karticky','🃏 Tlačítko Kartička u člena (Náš tým)'],['f_oscary','🏆 Hasičské Oscary'],['f_vyzva','🥇 Vyzvi kamaráda'],['f_slovnik','📖 Hasičský slovníček'],['f_horoskop','📅 Hasičský horoskop'],
 ['f_stribni','💦 Stříkni!'],['f_zvuky','🔊 Zvukovka'],['f_maskot','🌲 Maskot Smrček'],['f_strojcasu','⌛ Stroj času'],['f_trailer','🎬 Trailer na sezónu'],['f_tajny','🕹️ Tajný kód'],
 ['f_bingo','🏁 Bingo závodního dne'],['f_sezona','🎅 Smrček podle sezóny'],['f_gratulace','🎂 Gratulace od Smrčka'],['f_terc','🎯 Sestřel terč'],['f_savice','🔗 Spoj savice'],['f_proudy','💦 Dva proudy'],['f_becka','🧵 Natáhni béčka'],['f_strojnik','🚒 Strojník'],['f_sestav','🧩 Sestav útok'],['f_rozdelovac','🔧 Rozdělovač'],['f_kos','🧺 Hoď koš do kádě'],['f_nabirani','🌊 Nabírání vody'],['f_utok','🏁 Celý útok'],
 ['f_komentator','📻 Komentátor závodů'],['f_znelka','🎵 Znělka týmu'],
 ['f_popisek','✍️ Popisek na Instagram'],['f_pf','🎆 Generátor PF'],['f_zed','🧱 Zeď hlášek']];
try{VIS[0][1].push(KEYS[0]);VIS.push(['Zábava',KEYS.slice(1)])}catch{}
const OFF=new Set(['maskot','fandim','bingo','sestav','kviz','post','pamet','vestirna','prezdivka','bitva','parky']);
const on=k=>!OFF.has(k)&&see('f_'+k);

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
// Zábava počítá jen s aktuální sestavou, náhradníci (záložní sestava) se nikde nepočítají.
const reserve=m=>zalozni(m);
const crew=()=>data.tym.filter(m=>!reserve(m));
const admin=()=>!!canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const reduced=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}};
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
 splat(){const c=ctx();if(!c)return;const s=noise(c,.4),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;f.type='lowpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(280,t+.32);g.gain.setValueAtTime(.85,t);g.gain.exponentialRampToValueAtTime(.001,t+.36);s.connect(f).connect(g).connect(c.destination);s.start()},
 jedem(){try{const u=new SpeechSynthesisUtterance(T('zvuky','jedem'));u.lang='cs-CZ';u.rate=.9;u.pitch=1.2;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}},
 ding(){const c=ctx();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(1320,t+.12);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(c.destination);o.start();o.stop(t+.5)}
};
const play=(n,...a)=>{if(soundOn())try{SND[n](...a)}catch{}};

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
 'Rozhodčí kýchl a vyrušil nás.','Na trati byla sluníčková zóna a oslnilo nás to.','Testovali jsme novou taktiku: nejdřív divákům, pak terčům.','Strojník zapomněl, kde má mašina plyn. Je nová. Ne, není.','Byla to zkouška pro fanoušky, jestli s námi vydrží i NP.','Tráva byla moc zelená.',
 'Káď byla o kousek dál než minule. Určitě.','Mašina si všimla kamery a začala se stydět.','Proudnice byla nastavená na kropení zahrádky.','Startér měl lepší den než my.','Spojka se rozhodla pro samostatnou kariéru.','Terče byly unavené z předchozích týmů.','Někdo na tribuně držel párek a koš se zasnil.','Měli jsme nové boty, ještě nevěděly, kam běžet.','Foukal protivítr, a to i když bylo bezvětří.','Voda dnes neměla náladu téct.','Strojník ještě neměl ranní kafe.','Chtěli jsme dát šanci ostatním.','Rozbalili jsme hadice tak rychle, že předběhly vodu.','Hvězdy na to tento týden neměly, viz horoskop.',
 'Mašina si spletla závod s odpočinkovou jízdou.','Čerpadlo mělo aktualizaci systému.','Hadice odmítla spolupracovat bez písemného souhlasu.','Savice měla špatný signál GPS.','Koš se zasekl v minulém závodě.','Mašina běžela, ale pouze psychicky.','Voda se rozhodla téct jiným směrem.','Spojky se dneska prostě neměly rády.','Čerpadlo přešlo do úsporného režimu.','Technika fungovala. Jen ne podle našich představ.','Levý proudař běžel podle vlastního časového pásma.','Pravý proudař si spletl terč s občerstvením.','Strojník čekal na potvrzení od vedení.','Béčkař si myslel, že závod je štafeta.','Rozdělovač si vzal neplánované volno.','Náš tým byl tak rychlý, že časomíra nestihla reagovat.','Někdo zapomněl zapnout závodní režim.','Trenér nám zakázal vyhrát, abychom zůstali pokorní.','Všichni jsme byli připraveni, jen závod ne.','Proudaři se domluvili, že dneska budou každý jinde.','Na startu se objevil neviditelný kořen.','Měsíc byl ve špatné fázi pro požární útok.','Naše voda měla dneska home office.','Rozhodčí nám ukradl štěstí pohledem.','Hadice si vzpomněla na bývalého rozdělovače.','Přijeli jsme závodit, ale zapomněli jsme proč.','Terče odmítly přijmout naši nabídku.','Někdo nám do vody přimíchal pondělí.','Výkon byl tak umělecký, že ho časomíra neuměla ohodnotit.','Byli jsme tak dobří, že nás pravidla nedokázala zařadit.'];
const HORO={
 open:['Hvězdy se tento týden srovnaly do tvaru rozdělovače.','Mars vstupuje do znamení Savice.','Jupiter dnes stojí na základně.','Merkur couvá, tak si raději dvakrát zkontroluj spojky.','Venuše přeje sání.','Měsíc je v úplňku a terče tě volají.','Saturn tvrdí, že trénink se vyplatí.','Pluto je sice daleko, ale hecuje tě.','Slunce vchází do znamení Terče.','Venuše a Mars se potkaly u kádě.','Souhvězdí Velkého rozdělovače dnes svítí jasně.','Nad Beskydy letí kometa Béčko.','Měsíc ubývá, ale tvoje forma roste.','Hvězdy jsou mokré, ale hlásí dobré zprávy.'],
 msg:{'Koš':['Ponoř se do práce stejně hluboko jako koš do kádě.','Dnes nespěchej, i ten nejlepší koš potřebuje chvilku klidu.','Někdo ti dnes bude chtít zamotat lano, nedej se.','Někdo tě dnes pochválí za čistý ponor. Užij si to.','Hlubiny tě volají, ale jen do hloubky kádě.'],
  'Savice':['Spojuj, co se spojit dá, a utahuj s citem.','Tento týden tě čeká těsné spojení, nejspíš se savicí.','Dej pozor, ať ti nic neuteče, hlavně ne vzduch.','Utahuj spojky, jako by šlo o život. Jde o setiny.','Tento týden něco pevně spojíš. Možná i přátelství.'],
  'Stroj':['Tento týden se vyhni mokré trávě a plynu na půl.','Tvoje mašina ti dnes porozumí lépe než lidé.','Zatoč plynem s rozvahou, štěstí přeje vytrvalým.','Mašina ti dnes zavrní jako kočka.','Štěstí přeje těm, kdo mají plnou nádrž.'],
  'Béčka':['Rozbal to s vervou, svět čeká na tvoje hadice.','Dnes poběžíš rychleji než zprávy na Facebooku.','Neohlížej se, béčko tě dobře vede.','Rozbaluj, jako by tě honil celý okres.','Hadice ti dnes poletí rovně jako šíp.'],
  'Rozdělovač':['Dnes rozděluj spravedlivě: vodu i párky.','Budeš středem pozornosti, doslova.','Rozhodnutí přijde samo, stačí otevřít ventil.','Otevři své srdce, ale ventil až ve správnou chvíli.','Dnes budeš uprostřed dění, i mezi kamarády.'],
  'Levý proud':['Míř vysoko, ale terč máš pořád dole.','Levá strana života ti tento týden přeje.','Kdo zaváhá, nestříká. Ty nezaváháš.','Hvězdy radí: miř na střed a dýchej.','Čeká tě přímý zásah, možná i v lásce.'],
  'Pravý proud':['Pravda je na tvé straně, a terč taky.','Tento týden trefíš všechno, i správnou odpověď v kvízu.','Neboj se soupeřit s levým proudem, jsi o kus napřed.','Tvoje proudnice ví, co dělá. Věř jí.','Pravá ruka je silná, ale i levá chce občas pochválit.']},
 lucky:['spojka B75','mokrá ponožka','párek s hořčicí','gumička do vlasů','helma s nálepkou','klíč na spojky','lahev ionťáku','pivní tácek','startovní výstřel','terč číslo 2','rukavice bez díry','proudnice po dědovi','kšiltovka naruby','tyčinka z benzínky','dres číslo 7','sušenka zapomenutá v kapse']};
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
 ['Výstřik','Okamžik, kdy z proudnic vyletí voda. Fanoušci v tu chvíli řvou nejvíc.'],
 ['Spojka','Kovový kroužek, který drží hadice pohromadě. Když povolí, povolí i nervy.'],
 ['Startér','Člověk s pistolí, na jehož výstřel čeká celý tým. Nejdelší dvě sekundy v životě.'],
 ['Bedna','Stupně vítězů. Místo, kde se fotí, slaví a kde nikdo nemá připravenou řeč.'],
 ['Hecovat','Fandit tak, aby to bylo slyšet až v kabině rozhodčích.'],
 ['Sušení hadic','Nedělní rituál po závodech. Plot u hasičárny pak vypadá jako výstava.'],
 ['Rozcvička','Deset minut poskakování, po kterém je každý přesvědčený, že dneska to padne.']];

// ---------- 🎲 výmluvy u NP ----------
const excuseFor=r=>{const nps=ranAll().filter(x=>x.np),i=Math.max(0,nps.findIndex(x=>x.id===r.id)),list=shuffle(T('hanba','vymluvy'),rng('vymluvy'));return list[i%list.length]};
function excuseBlock(r){
 const capb=on('popisek')&&ran(r)&&!training(r)?'<div class="row fun-capbtn"><button class="small" data-fun="igcap" data-id="'+esc(r.id)+'">✍️ Popisek na Instagram</button></div>':'';
 const kom=on('komentator')&&ran(r)&&!training(r)?'<div class="fun-komwrap"><button class="small" data-fun="komrace" data-id="'+esc(r.id)+'">📻 Komentář jako v rádiu</button><div data-komfor="'+esc(r.id)+'"></div></div>':'';
 if(!on('vymluvy')||!r.np)return capb+kom;
 const first=excuseFor(r);
 return capb+kom+'<div class="fun-excuse"><button class="small" data-fun="excuse">🎲 Proč se to nepovedlo?</button><p class="fun-exc" aria-live="polite">„'+esc(first)+'“</p></div>';
}

// ---------- 🎉 konfety za bednu (1.–3. místo) a osobák ----------
// Osobák = v době závodu nejlepší čas v kategorii; první závod v datech se za osobák nepočítá a tréninky taky ne.
function isPB(r){
 if(training(r)||!counted(r))return false;const c=catOf(r),t=time(r),prev=ranAll().filter(x=>x.id!==r.id&&counted(x)&&catOf(x)===c&&byDate(x,r)<0);
 return prev.length>0&&prev.every(x=>time(x)>t);
}
function onDetail(r){
 if(!on('konfety')||!ran(r)||training(r))return;
 if(medal(r)||isPB(r)){confetti();fanfare()}
}

// ---------- 🔮 koule, 💤 spánek, 🌡️ hecometr u dalšího závodu ----------
const fanCount={};let fanLoaded={};
async function loadFans(id){
 if(fanLoaded[id]||!sb)return;fanLoaded[id]=1;
 try{const {count}=await sb.from('fandeni').select('id',{count:'exact',head:true}).eq('zavod',id);fanCount[id]=count||0;render()}catch{}
}
function nextExtra(n){
 let out='';
 const inWeek=(Date.parse(n.date)-Date.parse(today))/864e5<=7;
 if(on('koule')&&inWeek){
  const valid=ranAll().filter(r=>counted(r)&&catOf(r)===catOf(n)).slice(-6).map(time);
  if(valid.length>=2){const r0=rng('koule'+n.id),avg=valid.reduce((a,b)=>a+b,0)/valid.length,best=Math.min(...valid),pred=Math.max(best-.3,avg-(avg-best)*.6+(r0()-.5)*1.2),rk=1+Math.floor(r0()*6);
   out+='<div class="card koule"><span class="ball" aria-hidden="true"></span><div><div class="lbl">Křišťálová koule</div><p class="fun-line" style="margin:2px 0 0">Vidí <b>'+fmt(pred)+' s</b> a <b>'+rk+'. místo</b>. <span class="mut small">(napůl statistika, napůl kouzla)</span></p></div></div>'}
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
const QUIPS=['Já jsem Smrček. Rostu ze znaku obce a fandím od narození.','Víš, proč nosím helmu? Protože šišky padají.','Kdo nefandí, ten nestříká!','Až budu velký, budu strojník.','Psst… na webu je schovaný tajný kód.','Moje oblíbená disciplína? Jehličí na čas.','Hecuju, tedy jsem.','Dneska bych dal pod 16. A ty?','Kdo dá osobák, tomu zamávám větvičkou.','Taky občas zalévám. Hadicí B75.','Na bedně jsem nejradši, je odtud lepší výhled.','Nejsem smrk, jsem Smrček. To je rozdíl jako mezi béčkem a céčkem.','Stojím tu celý rok a pořád rostu. Tak co ten trénink?','Až zaprší, nebudu brečet. Budu růst.','Ťukni znovu a prozradím ti tajemství… Ne, dělám si srandu.','Moje jehličí je zelené, ale srdce žluté jako dresy.',
 'Já nic, já jen hlídám, jestli máte dotažené spoje.','Víš, co je lepší než 15 sekund? Čtrnáct!','Když teče voda, jsem ve svém živlu.','Moje kořeny jsou v Krásné, ale ambice mám ligové.','Každá vteřina se počítá. I ta, kterou právě promarníš.','Větve mám pevné, ale nervy před startem občas ne.','Tady se neroste do výšky, tady se roste do výkonu!','Když se nedaří, nezoufej. I smrk někdy shodí šišku.','Mám přehled. Vidím totiž nad všechny hadice.','Víš, co mě nejvíc baví? Když na terčích blikne sestříkáno!','Já bych vám poradil, ale nechci vám do toho růst.','Dneska jsem měl běžet já. Ale nemám tretry.','Kdyby se body rozdávaly za fandění, jsme mistři!','Mám jehličí, ne nervy ze železa.','Na rozdělovač nekřič. On tě stejně neposlechne.','Závodní forma? Tu mám celoročně. Závodní výsledky už méně.','Když vidím NP, začínají mi opadávat jehličky.','Já jsem jediný člen týmu, který nikdy nemusí na trénink.','Neříkej mi maskot. Jsem čestný člen SDH!','V Krásné rostou nejen smrky, ale i závodníci.'];
function mascotSVG(mood,deco=''){
 const mouth=mood==='happy'?'M44 74 Q60 88 76 74':mood==='sad'?'M46 82 Q60 72 74 82':'M48 78 L72 78';
 return '<svg viewBox="0 0 120 140" class="fun-mascot-svg '+mood+'" role="img" aria-label="Maskot Smrček"><rect x="54" y="112" width="12" height="20" rx="3" fill="#7c4a1e"/>'+
 '<path d="M60 22 L100 80 L80 80 L106 116 L14 116 L40 80 L20 80 Z" fill="#1f7a3a" stroke="#0f4d22" stroke-width="3" stroke-linejoin="round"/>'+
 '<path d="M30 30 Q60 0 90 30 L94 36 L26 36 Z" fill="#facc15" stroke="#a37f00" stroke-width="3"/><rect x="22" y="34" width="76" height="7" rx="3" fill="#eab308" stroke="#a37f00" stroke-width="2"/><circle cx="60" cy="22" r="4" fill="#2563eb"/>'+
 '<circle cx="48" cy="60" r="7" fill="#fff"/><circle cx="72" cy="60" r="7" fill="#fff"/><circle cx="49" cy="61" r="3.4" fill="#111"/><circle cx="73" cy="61" r="3.4" fill="#111"/>'+
 (mood==='sad'?'<path d="M76 68 q3 6 0 9 q-3 -3 0 -9" fill="#60a5fa"/>':'')+'<path d="'+mouth+'" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+deco+'</svg>';
}
function mascot(){
 const last=ranAll().pop(),mood=!last?'normal':last.np?'sad':medal(last)?'happy':'normal';
 const say=!last?'Ahoj, já jsem Smrček!':mood==='happy'?'Bedna '+(typeof kdeZav==='function'?kdeZav(last):'na '+last.name)+'! Tancuju! 🕺':mood==='sad'?'NP '+(typeof kdeZav==='function'?kdeZav(last):'na '+last.name)+'… příště to dáme.':'Poslední závod '+last.name+': '+result(last)+'. Jde se dál!';
 const ss=on('sezona')?season():'',kids=on('gratulace')?birthdayKids():[];
 const said=kids.length?T('maskot','narozeniny').replace(/\{jmeno\}/gi,kids.map(nick).join(' a ')):ss&&seasonSay(ss)?seasonSay(ss):say;
 if(kids.length&&store.get('grat_'+today)!=='1'){store.set('grat_'+today,'1');setTimeout(()=>{confetti(120);play('znelka')},700)}
 return '<button class="card fun-mascot'+(ss?' s-'+ss:'')+'" data-fun="mascot" aria-label="Maskot Smrček, klikni pro hlášku">'+((ss==='vanoce'||ss==='zima')?snowHtml():'')+mascotSVG(kids.length?'happy':mood,seasonDeco(ss,kids.length>0))+'<span class="fun-bubble">'+esc(said)+'</span></button>';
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
 return (on('zed')?zedDay():'')+(on('strojcasu')?timeMachine():'');
}

// ---------- 🃏 kartičky ----------
function rarity(m){const o=m.card&&m.card.rar;if(o&&RAR[o])return o;const l=crew().map(x=>[x.id,cardStatsRaw(x).ovr]).sort((a,b)=>b[1]-a[1]),i=l.findIndex(x=>x[0]===m.id);return i<2?'legend':i<5?'epic':'rare'}
const cardStats=m=>({...cardStatsRaw(m),rar:rarity(m)});
// Správce může u kartičky přepsat hodnoty (m.card), prázdné = počítá web.
const cardNum=v=>{const n=parseInt(v,10);return Number.isFinite(n)?Math.max(1,Math.min(99,n)):null};
function cardStatsRaw(m){
 const a=cardAuto(m),c=m.card||{},o={...a};for(const k of ['spd','rel','exp','hero'])if(cardNum(c[k])!=null)o[k]=cardNum(c[k]);
 o.ovr=cardNum(c.ovr)??Math.round((o.spd+o.rel+o.exp+o.hero)/4);return o;
}
function cardAuto(m){
 const all=ranAll(),ps=playerStats(m,all),mine=ps.mine,valid=mine.filter(counted).map(time),teamBest=Math.min(...all.filter(counted).map(time).concat([99]));
 const avg=valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null;
 const spd=avg==null?40:Math.max(40,Math.min(99,Math.round(99-(avg-teamBest)*6)));
 const rel=mine.length?Math.max(30,Math.round(mine.filter(r=>!r.np).length/mine.length*99)):40;
 const exp=Math.min(99,20+mine.length*3),bad=badgesOn(m)?memberBadges(m).length:0,hero=Math.min(99,30+bad*6+ps.medals*4);
 const ovr=Math.round((spd+rel+exp+hero)/4);
 return {spd,rel,exp,hero,ovr,rar:'rare',bad,starts:mine.length,medals:ps.medals};
}
const RAR={legend:['#facc15','#a16207','LEGENDÁRNÍ'],epic:['#a855f7','#5b21b6','EPICKÁ'],rare:['#3b82f6','#1e3a8a','VZÁCNÁ']};
const rarName=k=>{const L=T('karticky','vzacnosti'),i=['legend','epic','rare'].indexOf(k);return String(L[i]||RAR[k][2]).toUpperCase()};
const cardRole=m=>String(m.card&&m.card.role||m.role||'');
const cardFoot=(m,s)=>String(m.card&&m.card.foot||T('karticky','pata')).replace(/\{starty\}/gi,s.starts).replace(/\{bedny\}/gi,s.medals).replace(/\{odznaky\}/gi,s.bad);
function miniCard(m){
 const s=cardStats(m),[c1,c2]=RAR[s.rar],lbl=rarName(s.rar);
 return '<button class="fun-mini" style="--c1:'+c1+';--c2:'+c2+'" data-fun="card" data-id="'+esc(m.id)+'"><span class="fun-ovr">'+s.ovr+'</span>'+(isImg(m.photo)?'<img '+foto(m.photo,'',[256])+' alt="">':'<span class="fun-ph">🧑‍🚒</span>')+'<b>'+esc(nick(m))+'</b><span class="small">'+esc(cardRole(m))+'</span><span class="fun-rar">'+lbl+'</span></button>';
}
async function cardCanvas(m){
 const s=cardStats(m),[c1,c2]=RAR[s.rar],lbl=rarName(s.rar),W=720,H=1000,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
 const grd=g.createLinearGradient(0,0,W,H);grd.addColorStop(0,c1);grd.addColorStop(1,c2);g.fillStyle=grd;g.beginPath();g.roundRect(0,0,W,H,48);g.fill();
 g.fillStyle='#121311';g.beginPath();g.roundRect(28,28,W-56,H-56,34);g.fill();
 g.fillStyle=c1;g.font='800 120px system-ui,sans-serif';g.textAlign='left';g.fillText(String(s.ovr),64,170);g.font='700 30px system-ui,sans-serif';g.fillText((cardRole(m)||'Hasič').toUpperCase(),68,215);
 g.textAlign='right';g.font='800 28px system-ui,sans-serif';g.fillText(lbl,W-64,90);g.fillStyle='#fff';g.font='600 26px system-ui,sans-serif';g.fillText('SDH KRÁSNÁ',W-64,130);
 const load=src=>new Promise(ok=>{if(!src)return ok(null);const i=new Image();if(!String(src).startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
 const [ph,erb]=await Promise.all([load(isImg(m.photo)?m.photo:null),load('obrazky/erb.png')]);
 const px=W/2-190,py=240,ps=380;g.save();g.beginPath();g.roundRect(px,py,ps,ps,30);g.clip();g.fillStyle='#272a24';g.fillRect(px,py,ps,ps);
 if(ph){const k=Math.max(ps/ph.width,ps/ph.height);g.drawImage(ph,px+(ps-ph.width*k)/2,py+(ps-ph.height*k)/2,ph.width*k,ph.height*k)}else{g.font='200px system-ui';g.textAlign='center';g.fillText('🧑‍🚒',W/2,py+270)}
 g.restore();g.strokeStyle=c1;g.lineWidth=8;g.beginPath();g.roundRect(px,py,ps,ps,30);g.stroke();
 if(erb)g.drawImage(erb,W-150,py+ps-110,90,90*erb.height/erb.width);
 g.textAlign='center';g.fillStyle='#fff';g.font='800 64px system-ui,sans-serif';g.fillText(nick(m).toUpperCase(),W/2,700);
 g.fillStyle='#bcbfb1';g.font='500 28px system-ui,sans-serif';g.fillText(String(m.name||''),W/2,742);
 const SL=T('karticky','staty'),st=[s.spd,s.rel,s.exp,s.hero].map((v,i)=>[String(SL[i]||['RYCHLOST','SPOLEHLIVOST','ZKUŠENOST','HRDINSTVÍ'][i]).toUpperCase(),v]);
 st.forEach(([l,v],i)=>{const x=80+(i%2)*300,y=800+Math.floor(i/2)*90;g.textAlign='left';g.fillStyle='#bcbfb1';g.font='700 24px system-ui,sans-serif';g.fillText(l,x,y);g.fillStyle='#272a24';g.beginPath();g.roundRect(x,y+14,250,20,10);g.fill();g.fillStyle=c1;g.beginPath();g.roundRect(x,y+14,250*v/99,20,10);g.fill();g.fillStyle='#fff';g.font='800 30px system-ui,sans-serif';g.textAlign='right';g.fillText(String(v),x+250,y)});
 g.textAlign='center';g.fillStyle='#bcbfb1';g.font='500 22px system-ui,sans-serif';g.fillText(cardFoot(m,s),W/2,H-60);
 return cv;
}
function openCardEdit(id){
 const m=member(id);if(!m||!admin())return;const a=cardAuto(m),c=m.card||{};armed=false;
 const SL=T('karticky','staty'),num=(k,l)=>'<label>'+esc(l)+'<input name="'+k+'" type="number" min="1" max="99" inputmode="numeric" placeholder="auto: '+a[k]+'" value="'+esc(c[k]??'')+'"></label>';
 dlg('<h2>✏️ Kartička: '+esc(nick(m))+'</h2><p class="small mut">Prázdné pole = web to spočítá sám ze statistik (šedé číslo). Hodnoty 1–99.</p><form id="cef"><div class="grid2">'+
  num('spd',SL[0]||'Rychlost')+num('rel',SL[1]||'Spolehlivost')+num('exp',SL[2]||'Zkušenost')+num('hero',SL[3]||'Hrdinství')+
  '<label>Celkové číslo<input name="ovr" type="number" min="1" max="99" inputmode="numeric" placeholder="průměr" value="'+esc(c.ovr??'')+'"></label>'+
  '<label>Vzácnost<select name="rar"><option value="">auto (podle celkového čísla)</option>'+['legend','epic','rare'].map(k=>'<option value="'+k+'"'+(c.rar===k?' selected':'')+'>'+esc(rarName(k).toLowerCase())+'</option>').join('')+'</select></label></div>'+
  '<label>Text pod číslem<input name="role" maxlength="30" placeholder="'+esc(m.role||'Hasič')+'" value="'+esc(c.role||'')+'"></label>'+
  '<label>Spodní řádek<input name="foot" maxlength="60" placeholder="'+esc(cardFoot({},a))+'" value="'+esc(c.foot||'')+'"></label>'+
  '<p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit a ukázat</button><button type="button" data-fun="card" data-id="'+esc(m.id)+'">← Zpět</button><button type="button" data-close>Zavřít</button></div></form>');
 $('#cef').onsubmit=async e=>{e.preventDefault();const f=e.target,btn=f.querySelector('.pri'),card={};
  for(const k of ['spd','rel','exp','hero','ovr']){const v=String(f[k].value).trim();if(v!==''){const n=cardNum(v);if(n==null){$('#err').textContent='Hodnoty musí být čísla 1–99.';return}card[k]=String(n)}}
  if(f.rar.value)card.rar=f.rar.value;const r=f.role.value.trim(),ft=f.foot.value.trim();if(r)card.role=r.slice(0,30);if(ft)card.foot=ft.slice(0,60);
  const rec={...m};delete rec.id;if(Object.keys(card).length)rec.card=card;else delete rec.card;
  btn.disabled=true;try{await db.doc('tym/'+m.id).set(rec);openCard(m.id)}catch{btn.disabled=false;$('#err').textContent='Uložení se nepovedlo. Zkus to znovu.'}};
}
async function openCard(id){
 const m=member(id);if(!m)return;dlg('<h2>🃏 Kartička</h2><p class="mut small">Připravuji…</p>');
 const cv=await cardCanvas(m);let url='';try{url=cv.toDataURL('image/jpeg',.85)}catch{}
 const msg=document.createElement('p');msg.className='mut small';
 const sh=await shareImage(cv,'karticka-'+(nick(m)||'hasic').toLowerCase().replace(/[^a-z0-9]+/gi,'-')+'.png',msg).catch(()=>null);
 dlg('<h2>🃏 '+esc(nick(m))+'</h2>'+(url?'<img src="'+url+'" alt="Kartička '+esc(m.name)+'" style="display:block;width:100%;max-width:300px;margin:8px auto;border-radius:16px">':'<p class="mut">Obrázek se nepodařilo vytvořit (fotka možná nejde načíst).</p>')+
  '<p class="small mut">'+esc(T('karticky','vysvetleni'))+'</p><div class="row">'+(admin()?'<button data-fun="cardedit" data-id="'+esc(m.id)+'">✏️ Upravit kartičku</button>':'')+(sh?.canShare?'<button class="pri" data-x="share">📤 Sdílet</button>':'')+(sh&&downloads?'<button data-x="dl">⬇️ Stáhnout</button>':'')+'<button data-close>Zavřít</button></div>');
 $('#dlg').append(msg);
 if(sh){const a=$('#dlg [data-x=share]'),b=$('#dlg [data-x=dl]');if(a)a.onclick=sh.share;if(b)b.onclick=sh.download}
}
const memberExtra=m=>see('f_karticky')&&!reserve(m)?'<button class="small" data-fun="card" data-id="'+esc(m.id)+'">🃏 Kartička</button>':'';

// ---------- 🥇 vyzvi kamaráda (tipovačka) ----------
function tipShare(r){
 if(!on('vyzva')||!r)return '';
 return '<button class="small" data-fun="challenge" data-id="'+esc(r.id)+'">📣 Vyzvi kamaráda</button>';
}
async function challenge(id,b){
 const r=data.zavody.find(x=>x.id===id),url=location.origin+location.pathname+'#tipovacka',kd=r?(typeof kdeZav==='function'?kdeZav(r):'na '+r.name):'na dalším závodě',text=T('vyzva','text').replace(/(^|[^\p{L}])(na|ve|v)\s+\{zavod\}/giu,(m,p)=>p+kd).replace(/\{kde\}/gi,kd).replace(/\{zavod\}/gi,r?r.name:'další závod');
 if(navigator.share){try{await navigator.share({title:'Tipovačka SDH Krásná',text,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+' '+url);b.textContent='✓ Zkopírováno, pošli to dál'}catch{prompt('Zkopíruj a pošli:',text+' '+url)}
}

// ---------- ⏱️ reakční hra ----------
let game=null,board=null;
async function loadBoard(){
 if(!sb)return;try{const {data:rows,error}=await sb.from('hra').select('jmeno,ms').order('ms',{ascending:true}).limit(200);if(error)throw error;
  const best={};for(const x of rows){const k=x.jmeno.trim().toLowerCase();if(!best[k]||x.ms<best[k].ms)best[k]=x}board=Object.values(best).sort((a,b)=>a.ms-b.ms).slice(0,5)}catch{board=[]}
 if(location.hash==='#zabava')render();
}
function openGame(){
 game={state:'ready',t0:0,timer:null,tries:[]};
 dlg('<h2>⏱️ '+esc(T('hra','nadpis'))+'</h2><p class="small">Až zazní výstřel a pole zezelená, co nejrychleji ťukni. Tři pokusy, počítá se průměr.</p><button class="fun-pad" data-fun="pad" aria-live="polite"><b>Ťukni pro start</b></button><div id="gres"></div><div class="row"><button data-close>Zavřít</button></div>');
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
 const V=T('hra','verdikty'),verdict=V[Math.min(V.length-1,avg<230?0:avg<290?1:avg<360?2:3)];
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
  const st=crew().map(m=>[m,yr.filter(r=>lineup(r).includes(m.id)).length]).sort((a,b)=>b[1]-a[1]);
  if(st.length>=4&&st[0][1]>st[1][1])qs.push({q:'Kdo měl v roce '+y+' nejvíc startů?',a:st[0][0].name,o:opts4(st[0][0].name,st.slice(1).map(x=>x[0].name))});
  const km=Math.round(sum(data.zavody.filter(r=>String(r.date).startsWith(y)&&r.date<=today),'km')/100)*100;
  if(km>0)qs.push({q:'Kolik zhruba kilometrů jsme v roce '+y+' najezdili na závody?',a:'≈ '+nf(km)+' km',o:opts4('≈ '+nf(km)+' km',[.5,.7,1.6,2.2].map(k=>'≈ '+nf(Math.round(km*k/100)*100)+' km'))});
 }
 const gen=T('kviz','otazky');
 const pickData=shuffle(qs,R).slice(0,6);
 return shuffle([...pickData,...shuffle(gen,R).slice(0,10-pickData.length)],R).map(q=>({...q,o:shuffle([...new Set([q.a,...q.o])],R)}));
}
const QUIZ_GEN=[
 {q:'Kolik členů má družstvo při požárním útoku?',a:'7',o:['5','6','7','9']},
 {q:'Co je savice?',a:'Sací hadice, kterou mašina nasává vodu z kádě',o:['Hadice od rozdělovače k proudnici','Náhradník na lavičce','Druh terče']},
 {q:'K čemu je rozdělovač?',a:'Rozdělí vodu z béčka do dvou céček',o:['Měří čas útoku','Ohřívá vodu v kádi','Rozděluje párky po závodě']},
 {q:'Kdy se zastaví čas útoku?',a:'Když jsou zasažené oba terče',o:['Když strojník nastartuje','Když voda doteče k rozdělovači','Po jedné minutě']},
 {q:'Co znamená zkratka NP?',a:'Neplatný pokus',o:['Nový proudař','Nejlepší práce','Nafta pryč']},
 {q:'Odkud mašina při útoku bere vodu?',a:'Z kádě',o:['Z hydrantu','Z cisterny auta','Z potoka u trati']},
 {q:'Kdo obsluhuje mašinu?',a:'Strojník',o:['Košař','Rozdělovač','Levý proud']},
 {q:'Který čas proudů se počítá jako výsledek útoku?',a:'Ten pomalejší',o:['Ten rychlejší','Průměr obou','Součet obou']},
 {q:'Jak se říká hadici, která vede od mašiny k rozdělovači?',a:'Béčko',o:['Céčko','Savice','Áčko']},
 {q:'Kolik terčů se při útoku sestřeluje?',a:'2',o:['1','3','4']},
 {q:'Čím proudaři míří na terče?',a:'Proudnicí',o:['Rozdělovačem','Savicí','Sacím košem']},
 {q:'Jak se říká ploše, na které je na startu připravené nářadí?',a:'Základna',o:['Paleta','Startovna','Plošina']},
 {q:'Co se noří do kádě s vodou?',a:'Sací koš',o:['Proudnice','Rozdělovač','Béčko']},
 {q:'Co znamená, když se řekne „dali jsme osobák“?',a:'Tým zaběhl svůj nejlepší čas',o:['Tým měl neplatný pokus','Tým vyhrál ligu','Tým má nového člena']}].map(q=>({...q,o:[q.a,...q.o.filter(o=>o!==q.a)].slice(0,4)}));
const RANKS=['🏆 Velitel sboru','🎖️ Velitel družstva','🧯 Strojník','🧑‍🚒 Hasič v záloze','🐣 Hasič amatér'];
let quiz=null;
function openQuiz(){quiz={qs:quizQuestions(),i:0,ok:0};quizStep()}
function quizStep(){
 const z=quiz,q=z.qs[z.i];
 if(!q){const s=z.ok,n=z.qs.length,RK=T('kviz','hodnosti'),t=RK[Math.min(RK.length-1,s>=n?0:s>=n-1?1:s>=n*.7?2:s>=n*.4?3:4)];
  if(s>=n-1){confetti();play('siren')}
  return dlg('<h2>🧯 Hotovo!</h2><p style="font-size:2rem"><b>'+s+' / '+n+'</b></p><p>Tvoje hodnost: <b>'+t+'</b></p><div class="row"><button class="pri" data-fun="quiz">Hrát znovu</button><button data-close>Zavřít</button></div>')}
 dlg('<h2>🧯 '+esc(T('kviz','nadpis'))+'</h2><p class="mut small">Otázka '+(z.i+1)+' / '+z.qs.length+' · správně '+z.ok+'</p><h3>'+esc(q.q)+'</h3><div class="fun-opts">'+q.o.map((o,i)=>'<button data-fun="qa" data-i="'+i+'">'+esc(o)+'</button>').join('')+'</div><p id="qfb" role="status"></p><div class="row"><button data-close>Ukončit</button></div>');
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
 ['Oblíbené heslo?',[['Pomalu, ale jistě','Koš'],['Kdo zaváhá, nestříká','Levý proud'],['Všechno má svůj řád','Rozdělovač'],['Plný plyn!','Béčka']]],
 ['Na závodech tě nejčastěji najdeš…',[['U mašiny, ladíš otáčky','Stroj'],['Na rozcvičce, pořád v pohybu','Béčka'],['U kádě, kde je klid','Koš'],['Tam, kde se zrovna něco děje','Pravý proud']]],
 ['Když se něco pokazí…',[['Zachovám chladnou hlavu','Koš'],['Rozdám úkoly a vyřešíme to','Rozdělovač'],['Zaberu a dotáhnu to','Savice'],['Zamířím přímo k řešení','Levý proud']]]];
const PDESC={'Koš':'Klidná síla. Bez tebe by nebyla voda, a všichni to vědí. Nervy máš z ledu, i když ti teče do rukávu.','Savice':'Spojuješ lidi i hadice. Silný, rychlý a spolehlivý. Když něco netěsní, ty to utáhneš.',
 'Stroj':'Technický mozek týmu. Mašinu znáš líp než vlastní boty a v klidu jí dáváš plyn ve správnou chvíli.','Béčka':'Sprinter s nekonečnou energií. Hadice se ti v rukou rozbalí, ani nevíš jak.',
 'Rozdělovač':'Organizátor a diplomat. Rozdělíš vodu, párky i úkoly a všichni jsou spokojení.','Levý proud':'Ostrostřelec s nervy ze železa. Kam se podíváš, tam se terč sklopí.','Pravý proud':'Hvězda finiše. Miluješ pozornost, a terče milují tebe.'};
let pq=null;
function openPost(){pq={i:0,s:{}};postStep()}
function postStep(){
 const Q=T('post','otazky'),q=Q[pq.i];
 if(!q){const top=(Object.entries(pq.s).sort((a,b)=>b[1]-a[1])[0]||['?'])[0],desc=Object.fromEntries(T('post','popisy'))[top]||'';confetti(80);return dlg('<h2>🧑‍🚒 Jsi '+esc(top)+'!</h2><p>'+esc(desc)+'</p><div class="row"><button class="pri" data-fun="post">Znovu</button><button data-close>Zavřít</button></div>')}
 dlg('<h2>🧑‍🚒 '+esc(T('post','nadpis'))+'</h2><p class="mut small">Otázka '+(pq.i+1)+' / '+Q.length+'</p><h3>'+esc(q[0])+'</h3><div class="fun-opts">'+q[1].map(([t,p])=>'<button data-fun="pa" data-p="'+esc(p)+'">'+esc(t)+'</button>').join('')+'</div><div class="row"><button data-close>Ukončit</button></div>');
}

// ---------- 🧠 pamatuješ si ----------
let mem=null;
function openMemory(){
 const pool=ranAll().filter(counted);if(pool.length<4)return dlg('<h2>🧠 Pamatuješ si?</h2><p>Na tuhle hru je potřeba aspoň 4 závody s platným časem.</p><div class="row"><button data-close>Zavřít</button></div>');
 mem={rounds:shuffle(pool).slice(0,5),i:0,ok:0};memStep();
}
function memStep(){
 const r=mem.rounds[mem.i];
 if(!r)return dlg('<h2>🧠 Výsledek</h2><p style="font-size:2rem"><b>'+mem.ok+' / '+mem.rounds.length+'</b></p><p>'+esc((V=>V[Math.min(V.length-1,mem.ok>=4?0:mem.ok>=2?1:2)])(T('pamet','verdikty')))+'</p><div class="row"><button class="pri" data-fun="memory">Znovu</button><button data-close>Zavřít</button></div>');
 const others=shuffle([...new Set(ranAll().filter(x=>x.name!==r.name).map(x=>x.name))]).slice(0,3),o=shuffle([r.name,...others]);mem.o=o;mem.a=r.name;
 dlg('<h2>🧠 '+esc(T('pamet','nadpis'))+'</h2><p class="mut small">Kolo '+(mem.i+1)+' / '+mem.rounds.length+'</p><p>Ze kterého závodu je tenhle čas?</p><p style="font-size:2.4rem;text-align:center"><b>'+fmt(time(r))+' s</b></p><p class="small mut" style="text-align:center">'+(catOf(r)==='dorost'?'dorost · ':'')+esc(leagueLabel(r)||'')+'</p><div class="fun-opts">'+o.map((n,i)=>'<button data-fun="ma" data-i="'+i+'">'+esc(n)+'</button>').join('')+'</div><p id="mfb" role="status"></p>');
}
function memAnswer(i){
 if(mem.lock)return;mem.lock=1;const ok=mem.o[i]===mem.a,r=mem.rounds[mem.i];if(ok)mem.ok++;
 document.querySelectorAll('#dlg [data-fun=ma]').forEach((b,j)=>{b.disabled=true;if(mem.o[j]===mem.a)b.classList.add('good');else if(j===+i)b.classList.add('bad')});
 $('#mfb').textContent=(ok?'✅ Přesně tak! ':'❌ ')+r.name+', '+day(r.date)+(r.rank?', '+r.rank+'. místo':'');play(ok?'ding':'shot');
 setTimeout(()=>{mem.lock=0;mem.i++;memStep()},1600);
}

// ---------- 🎰 kolo štěstí ----------
const TASKS=['Kdo řídí na příští závod?','Kdo veze pivo?','Kdo myje savice?','Kdo platí párky?','Kdo uklízí základnu?','Kdo nese káď?','Kdo suší hadice?','Kdo má řeč na bedně?','Kdo jde pro startovní číslo?','Kdo tankuje mašinu?','Kdo fotí na Instagram?','Kdo pere dresy?','Kdo vybírá hudbu v autě?','Kdo stojí frontu na párky?'];
let wheel=null;
function openWheel(){
 const def=T('kolo','jmena').length?T('kolo','jmena'):crew().map(nick),TK=T('kolo','ukoly');
 const names=(store.get('kolo')||def.join('\n')).split('\n').map(s=>s.trim()).filter(Boolean);
 dlg('<h2>🎰 '+esc(T('kolo','nadpis'))+'</h2><label>Co losujeme?<select id="wtask">'+opt(TK.map(t=>[t,t]).concat([['__jine','✏️ Jiné…']]),TK[0])+'</select></label><input id="wother" maxlength="80" placeholder="Napiš, co se losuje (třeba: Kdo vezme dort?)" hidden style="width:100%;margin-top:8px" aria-label="Vlastní otázka"><canvas id="wcv" width="600" height="600" style="width:100%;max-width:320px;display:block;margin:12px auto" role="img" aria-label="Kolo štěstí"></canvas><p id="wres" style="text-align:center;font-size:1.3rem" role="status"></p><div class="row"><button class="pri" data-fun="spin">🎰 Roztočit</button><button data-close>Zavřít</button></div><details><summary class="small">Upravit jména na kole</summary><textarea id="wnames" rows="6" style="width:100%">'+esc(names.join('\n'))+'</textarea><p class="small mut">Každé jméno na nový řádek.</p></details>');
 wheel={names,angle:0,spinning:false};drawWheel();
 $('#wtask').onchange=e=>{const o=$('#wother');o.hidden=e.target.value!=='__jine';if(!o.hidden)o.focus()};
 $('#wnames').oninput=e=>{wheel.names=e.target.value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,24);store.set('kolo',wheel.names.join('\n'));drawWheel()};
}
const taskText=()=>{const v=$('#wtask').value;if(v!=='__jine')return v;const o=($('#wother').value||'').trim()||'Vylosováno';return /[?:]$/.test(o)?o:o+':'};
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
  $('#wres').innerHTML=esc(taskText().replace('?',':'))+' <b>'+esc(wheel.names[i])+'</b> 🎉';play('ding')})(t0);
}

// ---------- 📸 memy ----------
let memeImg=null,memeSrc='',memeTxt=-1;
// Fotky pro memy: nahrané do úložiště foto/memy/ (velká verze) a foto/memy/mini/ (náhled), seznam je v nastaveni/memfoto.
const memIds=()=>{const d=data.nastaveni.find(x=>x.id==='memfoto');return Array.isArray(d?.fotky)?d.fotky.filter(x=>/^[a-z0-9]{6,30}$/.test(x)):[]};
const memUrl=(id,mini)=>{try{return sb.storage.from('foto').getPublicUrl('memy/'+(mini?'mini/':'')+id+'.jpg').data.publicUrl}catch{return ''}};
const memePool=()=>[...memIds().map(id=>({src:memUrl(id),th:memUrl(id,1)})),...data.galerie.filter(g=>isImg(g.photo)).map(g=>({src:g.photo,th:mini(g.photo,256)}))].filter(p=>p.src);
// posouvání a přibližování fotky (memy i PF): x,y v rozsahu -1..1, z = přiblížení
const mPos={x:0,y:0,z:1},pPos={x:0,y:0,z:1};
function coverDraw(g,img,W,H,s){
 const k=Math.max(W/img.width,H/img.height)*s.z,dw=img.width*k,dh=img.height*k;
 s.mx=Math.abs(dw-W)/2;s.my=Math.abs(dh-H)/2;
 s.x=Math.max(-1,Math.min(1,s.x));s.y=Math.max(-1,Math.min(1,s.y));
 g.drawImage(img,(W-dw)/2+s.x*s.mx,(H-dh)/2+s.y*s.my,dw,dh);
}
function photoMove(cv,s,redraw,zoomId,resetId){
 cv.style.touchAction='none';cv.style.cursor='grab';
 let last=null;
 cv.onpointerdown=e=>{last={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch{}cv.style.cursor='grabbing'};
 cv.onpointermove=e=>{if(!last)return;const r=cv.getBoundingClientRect(),f=cv.width/r.width,dx=(e.clientX-last.x)*f,dy=(e.clientY-last.y)*f;last={x:e.clientX,y:e.clientY};
  if(s.mx>0)s.x+=dx/s.mx;if(s.my>0)s.y+=dy/s.my;redraw()};
 cv.onpointerup=cv.onpointercancel=()=>{last=null;cv.style.cursor='grab'};
 const z=document.getElementById(zoomId);if(z)z.oninput=()=>{s.z=+z.value;redraw()};
 const b=document.getElementById(resetId);if(b)b.onclick=()=>{posReset(s,zoomId);redraw()};
}
function posReset(s,zoomId){s.x=0;s.y=0;s.z=1;const z=document.getElementById(zoomId);if(z)z.value=1}
const moveUi=(zid,rid)=>'<div class="row" style="align-items:center;gap:10px"><label style="flex:1 1 180px;margin:0">🔍 Přiblížení<input type="range" id="'+zid+'" min="0.5" max="3" step="0.05" value="1"></label><button type="button" class="small" id="'+rid+'">↺ Vycentrovat</button></div><p class="small mut" style="margin:4px 0 0">Fotku posuneš tažením prstem po náhledu.</p>';
const MEME_CATS=['Strojník','Savice','Koš','Proudaři','Trenér','Závody','Tým','Mimo závody'];
const MEME_ICON={'Strojník':'🚒','Savice':'🧵','Koš':'🧺','Proudaři':'💦','Trenér':'📣','Závody':'🏁','Tým':'👥','Mimo závody':'🍻'};
function memeCatGuess(t){
 t=t.toLowerCase();
 if(/\{(soutez|umisteni|cas)\}/.test(t)&&!/trenér|strojník|koš|proud|savic/.test(t))return 'Závody';
 if(/trenér/.test(t))return 'Trenér';if(/strojník|mašin|plyn/.test(t))return 'Strojník';if(/(^|[^a-zá-ž])koš/.test(t))return 'Koš';
 if(/proud|terč|trefi/.test(t))return 'Proudaři';if(/savic|hadic|spojk|béčk|rozdělova|káď|kádi|kádě/.test(t))return 'Savice';
 if(/zábav|párk|pivo|piju|autobus|máma|pondělí|neděli|sobot|vesnic|výčep|vánoc|v 5 ráno|snídan/.test(t))return 'Mimo závody';
 if(/závod|soutěž|rozhodčí|start|výstřel|bedn|liga|soupeř|osobák|sezón|np\b|tribun/.test(t))return 'Závody';
 return 'Tým';
}
// jeden řádek textu: „nahoře | dole“, volitelně na konci dolního textu #Kategorie
function memeItems(){
 return T('memy','texty').map(([a,b])=>{
  let bot=String(b||''),cat='';const m=bot.match(/\s*#\s*([^#]+)$/);
  if(m){cat=m[1].trim();bot=bot.slice(0,m.index)}
  return {top:String(a||''),bot,cat:cat||memeCatGuess(a+' '+bot)};
 });
}
// proměnné z poslední odběhnuté soutěže (jen soutěže s časem, ne tréninky)
function memeVars(){
 const r=ranAll().filter(x=>counted(x)&&!(typeof training==='function'&&training(x))).slice(-1)[0];
 const names=crew().map(nick),v={tym:'SDH Krásná',jmeno:names.length?pick(names,Math.random):'Strojník'};
 if(r){v.cas=fmt(time(r))+' s';v.soutez=r.name||'';if(+r.rank>0)v.umisteni=(+r.rank)+'. místo'}
 return v;
}
const memeFill=(s,v)=>String(s||'').replace(/\{(\w+)\}/g,(m,k)=>v[k.toLowerCase()]!=null?v[k.toLowerCase()]:m);
const memeOk=(it,v)=>![...(it.top+' '+it.bot).matchAll(/\{(\w+)\}/g)].some(m=>v[m[1].toLowerCase()]==null);
let memeCat='',memeLast='';
function memeCatsHtml(){
 const items=memeItems(),have=[...new Set([...MEME_CATS,...items.map(i=>i.cat)])].filter(c=>items.some(i=>i.cat===c));
 if(memeCat&&!have.includes(memeCat))memeCat='';
 return '<button type="button" class="small'+(memeCat?'':' on')+'" data-fun="mcat" data-c="">🎲 Všechny</button>'+have.map(c=>'<button type="button" class="small'+(memeCat===c?' on':'')+'" data-fun="mcat" data-c="'+esc(c)+'">'+(MEME_ICON[c]||'✨')+' '+esc(c)+'</button>').join('');
}
function openMeme(){
 const pool=memePool();
 dlg('<h2>📸 '+esc(T('memy','nadpis'))+'</h2><div class="row"><button class="pri" data-fun="mdice">🎲 Hodit kostkou</button><button class="small" data-fun="mtext">🎲 Jiný text</button><button class="small" data-fun="mphoto">🎲 Jiná fotka</button></div>'+
  '<div class="fun-mcats" role="group" aria-label="Typ memu">'+memeCatsHtml()+'</div>'+'<canvas id="mcv" width="1080" height="1920" style="width:100%;max-width:300px;display:block;margin:12px auto;border-radius:8px;background:#272a24" role="img" aria-label="Náhled memu"></canvas><p id="mmsg" class="small mut" role="status"></p>'+
  moveUi('mz','mzr')+'<label>Text nahoře<input id="mtop" maxlength="90"></label><label>Text dole<input id="mbot" maxlength="90"></label>'+
  '<details><summary class="small">🖼️ Vybrat fotku sám ('+pool.length+')</summary><div class="fun-pics fun-pscroll">'+pool.map((p,i)=>'<button data-fun="mpic" data-src="'+esc(p.src)+'" aria-label="Fotka '+(i+1)+'"><img src="'+esc(p.th)+'" alt="" loading="lazy"></button>').join('')+'</div><label>Vlastní fotka z mobilu<input type="file" accept="image/*" id="mfile"></label></details>'+
  '<div class="row">'+(downloads?'<button class="pri" data-fun="mdl">⬇️ Stáhnout</button>':'')+'<button data-fun="mshare">📤 Sdílet</button><button data-close>Zavřít</button></div>'+
  (admin()?'<p class="small"><button class="small" data-fun="edit" data-k="memy">⚙️ Texty a fotky memů</button></p>':''));
 memeImg=null;memeSrc='';
 $('#mtop').oninput=$('#mbot').oninput=drawMeme;posReset(mPos,'mz');photoMove($('#mcv'),mPos,drawMeme,'mz','mzr');
 $('#mfile').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{memeImg=i;memeSrc='';posReset(mPos,'mz');drawMeme()};i.src=URL.createObjectURL(f)};
 memeDice('both');
}
function memeDice(what){
 if(what!=='text'){
  const pool=memePool();
  if(pool.length){let p=pick(pool,Math.random);for(let k=0;k<6&&pool.length>1&&p.src===memeSrc;k++)p=pick(pool,Math.random);memePic(p.src)}
  else $('#mmsg').textContent='Zatím tu nejsou žádné fotky. Nahraj vlastní, nebo ať správce přidá fotky pro memy.';
 }
 if(what!=='photo'){
  const v=memeVars();let L=memeItems().filter(it=>(!memeCat||it.cat===memeCat)&&memeOk(it,v));
  if(!L.length)L=memeItems().filter(it=>memeOk(it,v));
  if(L.length){let i=Math.floor(Math.random()*L.length);if(L.length>1&&L[i].top+L[i].bot===memeLast)i=(i+1)%L.length;memeLast=L[i].top+L[i].bot;
   $('#mtop').value=memeFill(L[i].top,v);$('#mbot').value=memeFill(L[i].bot,v)}
 }
 drawMeme();
}
function memePic(src){memeSrc=src;$('#mmsg').textContent='Načítám fotku…';const i=new Image();if(!String(src).startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>{if(memeSrc!==src)return;memeImg=i;posReset(mPos,'mz');$('#mmsg').textContent='';drawMeme()};i.onerror=()=>{$('#mmsg').textContent='Tuhle fotku se nepodařilo načíst, hoď kostkou znovu.'};i.src=src}
function drawMeme(){
 const cv=$('#mcv');if(!cv)return;const g=cv.getContext('2d'),W=1080;let H=1080;
 H=1920;cv.height=H;if(memeImg){g.fillStyle='#272a24';g.fillRect(0,0,W,H);coverDraw(g,memeImg,W,H,mPos)}
 else{g.fillStyle='#272a24';g.fillRect(0,0,W,H);g.fillStyle='#bcbfb1';g.font='600 40px system-ui';g.textAlign='center';g.fillText('Vyber fotku',W/2,H/2)}
 const F=fs=>'900 '+fs+'px Impact,"Arial Black",system-ui,sans-serif',max=W-60;
 const wrap=(t,fs)=>{g.font=F(fs);const out=[];let cur='';for(const w of t.split(' ')){const x=cur?cur+' '+w:w;if(!cur||g.measureText(x).width<=max)cur=x;else{out.push(cur);cur=w}}if(cur)out.push(cur);return out};
 const txt=(t,top)=>{t=String(t||'').toUpperCase().replace(/\s+/g,' ').trim();if(!t)return;let fs=96,ls=wrap(t,fs);
  while(fs>40&&(ls.length>(fs>72?2:3)||ls.some(l=>g.measureText(l).width>max))){fs-=4;ls=wrap(t,fs)}
  const lh=fs*1.06;g.textAlign='center';g.textBaseline=top?'top':'bottom';g.lineWidth=fs/7;g.strokeStyle='#000';g.lineJoin='round';g.fillStyle='#fff';
  ls.forEach((l,i)=>{const y=top?220+i*lh:H-220-(ls.length-1-i)*lh;g.strokeText(l,W/2,y);g.fillText(l,W/2,y)})};
 txt($('#mtop')?.value,true);txt($('#mbot')?.value,false);g.textBaseline='alphabetic';
}
async function memeOut(kind){
 const cv=$('#mcv');try{const sh=await shareImage(cv,'mem-sdh-krasna.png',$('#mmsg'));if(kind==='share'&&sh.canShare)return sh.share();return sh.download()}catch{$('#mmsg').textContent='Tuhle fotku nejde uložit (je z jiného webu). Nahraj ji jako vlastní.'}
}
// správa fotek pro memy (jen správci, v editoru memů)
function memManager(){
 return '<hr><h3>🖼️ Fotky pro memy (<span id="mcount">'+memIds().length+'</span>)</h3><p class="small mut">Vyber fotky v mobilu. Web je zmenší a uloží do úložiště webu, tam kde je galerie. Kostka bere tyhle fotky a k nim fotky z Galerie. Víc fotek najednou jde, nech stránku otevřenou, dokud nahrávání neskončí.</p>'+
  '<label class="fun-upl"><input type="file" accept="image/*" multiple id="mup">📥 Nahrát fotky</label><p id="mupmsg" class="small" role="status"></p><div class="fun-mgrid" id="mgrid">'+memGrid()+'</div>';
}
function memGrid(){
 const ids=memIds().slice().reverse();
 return ids.length?ids.map(id=>'<div class="fun-mth"><img src="'+esc(memUrl(id,1))+'" alt="" loading="lazy"><button class="small" data-fun="mdel" data-id="'+id+'" aria-label="Smazat fotku">🗑️</button></div>').join(''):'<p class="small mut">Zatím žádné. Kostka teď bere jen fotky z Galerie.</p>';
}
const memRefresh=()=>{const g=$('#mgrid'),c=$('#mcount');if(g)g.innerHTML=memGrid();if(c)c.textContent=memIds().length};
async function memUpload(files){
 const msg=t=>{const m=$('#mupmsg');if(m)m.textContent=t},list=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
 if(!list.length||!sb)return;let ok=0,bad=0,pending=[];
 const up=async(path,dataUrl)=>{const blob=await (await fetch(dataUrl)).blob();const {error}=await sb.storage.from('foto').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000',upsert:false});if(error)throw error};
 const flush=async()=>{if(!pending.length)return;const add=pending;pending=[];await db.doc('nastaveni/memfoto').set({fotky:[...memIds(),...add].slice(-1500)});memRefresh()};
 for(const [i,f] of list.entries()){
  msg('Nahrávám '+(i+1)+' / '+list.length+'…'+(bad?' ('+bad+' se nepovedlo)':''));
  try{const big=await shrink(f,1280,.82),mini=await shrink(f,360,.72),id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
   await up('memy/'+id+'.jpg',big);await up('memy/mini/'+id+'.jpg',mini);pending.push(id);ok++;
   if(pending.length>=5)await flush()}catch{bad++}
 }
 try{await flush()}catch{msg('Fotky se nahrály, ale seznam se neuložil. Zkus to znovu.');return}
 msg('Hotovo: nahráno '+ok+(ok===1?' fotka':ok>1&&ok<5?' fotky':' fotek')+'.'+(bad?' '+bad+' se nepovedlo (fotka z iPhonu ve formátu HEIC jde nahrát jen z telefonu).':''));
 const inp=$('#mup');if(inp)inp.value='';
}
async function memDelete(id,b){
 if(armed!=='mem'+id){armed='mem'+id;b.textContent='Smazat?';b.classList.add('pri');return}
 armed=false;b.disabled=true;
 try{await db.doc('nastaveni/memfoto').set({fotky:memIds().filter(x=>x!==id)});try{await sb.storage.from('foto').remove(['memy/'+id+'.jpg','memy/mini/'+id+'.jpg'])}catch{}memRefresh()}
 catch{b.disabled=false;b.textContent='Nepovedlo se'}
}

// ---------- vtipné statistiky ----------
function funStats(){
 const y=lastYear(),yr=yearRaces(y),parts=[],ids=new Set(crew().map(m=>m.id)),cz=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
 if(on('pivo')){
  const k=T('pivo','piva'),debt={};for(const r of yr)for(const id of errWhos(r))if(ids.has(id))debt[id]=(debt[id]||0)+k;
  const rows=Object.entries(debt).map(([id,n])=>[member(id),n]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]);
  parts.push(section('🍺 '+esc(T('pivo','nadpis'))+' '+esc(y)+editBtn('pivo'),'<p class="small mut">Pravidlo: každá zapsaná chyba = '+nf(k)+' '+cz(k,'pivo','piva','piv')+' pro tým. Počítá se jen aktuální sestava.</p>'+(rows.length?tbl(['','Kdo','Dluží'],rows.slice(0,5).map(([m,n],i)=>[i===0?'👑':'',esc(m.name)+(i===0?' <span class="small mut">(dlužník roku)</span>':''),'🍺'.repeat(Math.min(Math.round(n),8))+(n>8?' +'+nf(n-8):'')+' <b>'+nf(n)+'</b>']))+(rows.length>5?'<p class="small mut">Top 5 z '+rows.length+' lidí.</p>':''):'<p>Nikdo nic nedluží. Buď jste bezchybní, nebo se chyby nezapisují. 🤔</p>')))}
 const attacks=yr.length,people=yr.reduce((a,r)=>{const l=lineup(r);return a+(l.length?l.filter(id=>ids.has(id)).length:7)},0);
 const P=T('statistiky','parky'),M=T('statistiky','hadice'),L=T('statistiky','voda'),tiles=[];
 if(on('parky'))tiles.push(['🌭','Párkový index',nf(people*P)+' '+cz(Math.round(people*P),'párek','párky','párků'),nf(P)+' '+cz(P,'párek','párky','párků')+' na závodníka a závod. To je '+nf(people*P*.15)+' m párků v řadě.']);
 if(on('hadice'))tiles.push(['📏','Rozvinuté hadice','≈ '+(attacks*M/1000).toFixed(1).replace('.',',')+' km','počítáme '+nf(M)+' m hadic na útok, tedy '+nf(attacks*M/105)+'× délka fotbalového hřiště']);
 if(on('voda'))tiles.push(['💧','Vodní účet','≈ '+nf(attacks*L)+' l','odhad '+nf(L)+' l na útok, to je '+nf(attacks*L/150)+' plných van']);
 if(on('kohout')){const c={};for(const r of yr)if(r.firstArrive&&ids.has(r.firstArrive))c[r.firstArrive]=(c[r.firstArrive]||0)+1;const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
  tiles.push(['🐓','Kohout roku',top&&member(top[0])?esc(nick(member(top[0]))):'zatím nikdo',top?top[1]+'× přijel na závod první':'zapisuj u závodu v „Další údaje“ → Kdo přijel první'])}
 if(tiles.length)parts.push('<section class="card"><h2>📊 '+esc(T('statistiky','nadpis'))+' '+esc(y)+editBtn('statistiky')+'</h2><div class="tiles">'+tiles.map(([i,l,v,n])=>'<div class="tile"><i>'+i+'</i><span>'+l+'</span><b>'+v+'</b><div class="small mut">'+n+'</div></div>').join('')+'</div><p class="small mut">Párky, hadice a voda jsou vtipné odhady, ne přesná čísla.</p></section>');
 if(on('hanba')){
  const val=yr.filter(counted),slow=val.length?val.reduce((a,r)=>time(r)>time(a)?r:a):null,nps=yr.filter(r=>r.np);
  parts.push(section('🐌 '+esc(T('hanba','nadpis'))+' '+esc(y)+editBtn('hanba'),(slow?'<p><b>Nejpomalejší útok:</b> '+esc(slow.name)+' · '+fmt(time(slow))+' s ('+day(slow.date)+'). Ale i tak jsme trefili! 💪</p>':'')+(nps.length?'<p><b>Neplatné pokusy ('+nps.length+'):</b></p><ul class="fun-list">'+nps.map(r=>'<li><a href="#zavod-'+esc(r.id)+'">'+esc(r.name)+'</a> · <i>„'+esc(excuseFor(r))+'“</i></li>').join('')+'</ul>':'<p>Žádné NP. Síň hanby je prázdná! 🎉</p>')))}
 return parts.map(h=>h.includes('<h2>🍺')?{k:'pivo',h:asFold(h,'pivo')}:h.includes('<h2>🐌')?{k:'hanba',h:asFold(h,'hanba')}:{k:'hadice',h});
}

// ---------- 🏆 Oscary ----------
let votes=null;
const oscCfg=()=>({open:false,rok:today.slice(0,4),kategorie:'Nejhezčí pád\nHláška roku\nNejlepší účes pod helmou\nNejvětší hecíř\nSmolař roku\nSpáč roku (v autě)\nNejlepší výmluva\nKrál párků\nFanoušek roku',...data.nastaveni.find(x=>x.id==='oscary')});
async function loadVotes(rok){if(!sb)return;try{const {data:rows,error}=await sb.from('hlasy').select('kategorie,volba').eq('rok',rok);if(error)throw error;votes=rows}catch{votes=[]}if(location.hash==='#zabava')render()}
function oscars(){
 const c=oscCfg(),cats=String(c.kategorie||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,10),open=String(c.open)==='true',rok=String(c.rok);
 if(votes===null)loadVotes(rok);
 const res=k=>{const cnt={};for(const v of votes||[])if(v.kategorie===k)cnt[v.volba]=(cnt[v.volba]||0)+1;return Object.entries(cnt).sort((a,b)=>b[1]-a[1])};
 const showRes=!open||canWrite;
 let h='<p class="small mut">'+(open?'Hlasování je otevřené! Hlasuj v každé kategorii jednou.':'Hlasování je teď zavřené.'+((votes||[]).length?' Tady jsou výsledky:':''))+'</p>';
 for(const k of cats){
  const my=store.get('osc_'+rok+'_'+k),r=res(k);
  h+='<div class="fun-osc"><h3>🏆 '+esc(k)+'</h3>'+(open&&!my?'<div class="fun-opts small">'+crew().map(m=>'<button data-fun="vote" data-k="'+esc(k)+'" data-v="'+esc(nick(m))+'">'+esc(nick(m))+'</button>').join('')+'</div>':open?'<p class="small">✅ Tvůj hlas: <b>'+esc(my)+'</b></p>':'')+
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
 const op=shuffle(T('horoskop','uvody'),rng('ho'+key)),lu=shuffle(T('horoskop','predmety'),rng('hl'+key)),V=T('horoskop','vety'),by={};
 for(const [p,v] of V)(by[p.toLowerCase()]||(by[p.toLowerCase()]=[])).push(v);const all=V.map(x=>x[1]);
 return section('📅 '+esc(T('horoskop','nadpis'))+' · '+wk+'. týden'+editBtn('horoskop'),'<div class="fun-horo">'+POSTS.map((p,i)=>{const r=rng('h'+key+p);return '<div><b>'+esc(p)+'</b><p class="small">'+esc(op[i%op.length])+' '+esc(pick(by[p.toLowerCase()]||all,r))+'</p><p class="small mut">Šťastný předmět: '+esc(lu[i%lu.length])+' · číslo '+(1+Math.floor(r()*20))+'</p></div>'}).join('')+'</div>');
}

// ---------- 💦 stříkni, 🔊 zvukovka, 🎬 trailer, 🕹️ tajný kód ----------
// 💦 Stříkni! udělá náhodně paprsek vody na terč, nebo čákanec přímo na obrazovku.
let lastFx='',fxRun=0;
function fxLayer(){
 const cv=document.createElement('canvas'),dpr=Math.min(2,window.devicePixelRatio||1),W=innerWidth,H=innerHeight;
 cv.className='fun-fx';cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.setAttribute('aria-hidden','true');const g=cv.getContext('2d');g.scale(dpr,dpr);document.body.append(cv);return {cv,g,W,H};
}
function fxEnd(els){fxRun=Math.max(0,fxRun-1);for(const e of els){e.style.transition='opacity .45s';e.style.opacity='0'}setTimeout(()=>els.forEach(e=>e.remove()),480)}
function squirt(kind){
 if(fxRun>1)return;
 if(!kind){kind=Math.random()<.5?'beam':'splash';if(kind===lastFx&&Math.random()<.5)kind=kind==='beam'?'splash':'beam'}
 lastFx=kind;fxRun++;try{kind==='beam'?beam():splash()}catch{fxRun=Math.max(0,fxRun-1)}
}
function beam(){
 const {cv,g,W,H}=fxLayer(),S=Math.max(.7,Math.min(1.6,Math.min(W,H)/700));
 const x0=W*.07+18,y0=H*.9,tr=Math.max(30,Math.min(W,H)*.075),x1=W*.8,y1=H*.27,gr=.42*Math.max(.8,H/800),T0=Math.max(22,Math.sqrt(2*(y0-y1)/gr)*.88);
 const vx=(x1-x0)/T0,vy=(y1-y0-.5*gr*T0*T0)/T0,ang=Math.atan2(vy,vx),ca=Math.cos(ang),sa=Math.sin(ang);
 const P=[],D=[],emit=reduced()?600:1800,t0=performance.now();let last=t0,hits=0,fallT=0,fall=0;
 play('water',2.4);
 const drawTarget=()=>{g.save();g.fillStyle='#57534e';g.fillRect(x1-4,y1+tr,8,H-y1-tr);g.fillStyle='#78716c';g.fillRect(x1-tr*1.1,y1+tr-3,tr*2.2,7);
  g.translate(x1,y1+tr);g.scale(1,Math.max(.05,Math.cos(fall*Math.PI/2)));g.translate(0,-tr);
  for(const [c,f] of [['#ffffff',1],['#dc2626',.78],['#ffffff',.56],['#dc2626',.34]]){g.beginPath();g.arc(0,0,tr*f,0,7);g.fillStyle=c;g.fill()}
  g.lineWidth=3;g.strokeStyle='#111';g.beginPath();g.arc(0,0,tr,0,7);g.stroke();g.restore()};
 const drawNozzle=()=>{g.save();g.lineCap='round';
  const bx=x0-ca*58*S,by=y0-sa*58*S;g.beginPath();g.moveTo(-40,H+40);g.quadraticCurveTo(bx-60*S,H+10,bx,by);g.lineWidth=20*S;g.strokeStyle='#8a8471';g.stroke();g.lineWidth=15*S;g.strokeStyle='#efe9d6';g.stroke();
  g.translate(x0,y0);g.rotate(ang);const gd=g.createLinearGradient(0,-12*S,0,12*S);gd.addColorStop(0,'#e5e7eb');gd.addColorStop(.5,'#9ca3af');gd.addColorStop(1,'#4b5563');
  g.fillStyle=gd;g.beginPath();g.moveTo(-50*S,-11*S);g.lineTo(0,-6*S);g.lineTo(0,6*S);g.lineTo(-50*S,11*S);g.closePath();g.fill();
  g.fillStyle='#d4a017';g.fillRect(-60*S,-13*S,12*S,26*S);g.restore()};
 (function f(t){
  const el=t-t0,dt=Math.min(3,(t-last)/16.7);last=t;g.clearRect(0,0,W,H);
  if(el<emit)for(let i=0;i<14*dt;i++)P.push({x:x0+ca*4,y:y0+sa*4,vx:vx*(1+(Math.random()-.5)*.07),vy:vy*(1+(Math.random()-.5)*.05)+(Math.random()-.5)*.5,r:(1.4+Math.random()*3.4)*S,a:.45+Math.random()*.45});
  for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gr*dt;
   if(fall<1&&Math.hypot(p.x-x1,p.y-y1)<tr*1.05){p.dead=1;hits++;if(Math.random()<.6)D.push({x:p.x,y:p.y,vx:-1-Math.random()*4.5,vy:-1-Math.random()*5,r:p.r*.8,a:.8})}
   if(p.y>H+30||p.x>W+30)p.dead=1}
  for(const p of D){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gr*dt;p.a-=.012*dt;if(p.y>H+30||p.a<=0)p.dead=1}
  for(const A of [P,D])for(let i=A.length-1;i>=0;i--)if(A[i].dead)A.splice(i,1);
  if(hits>55&&!fallT){fallT=t;play('ding')}if(fallT)fall=Math.min(1,(t-fallT)/380);
  drawTarget();
  if(el<emit+900){const s0=Math.max(0,(el-emit)/16.7),s1=Math.min(el/16.7,fall<1?T0:T0*2.4);
   if(s1>s0){g.beginPath();for(let s=s0;s<=s1;s+=1.5)g.lineTo(x0+vx*s,y0+vy*s+.5*gr*s*s);g.lineCap='round';g.lineWidth=10*S;g.strokeStyle='rgba(96,165,250,.45)';g.stroke();g.lineWidth=3.5*S;g.strokeStyle='rgba(239,246,255,.85)';g.stroke()}}
  for(const p of P.concat(D)){g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fillStyle='rgba(96,165,250,'+(p.a*.6)+')';g.fill();g.beginPath();g.arc(p.x,p.y,p.r*.45,0,7);g.fillStyle='rgba(239,246,255,'+p.a+')';g.fill()}
  drawNozzle();
  if((el>emit&&!P.length&&!D.length&&(!fallT||t-fallT>700))||el>7000)return fxEnd([cv]);
  requestAnimationFrame(f)})(t0);
}
function splash(){
 const {cv,g,W,H}=fxLayer(),S=Math.max(.6,Math.min(1.5,Math.min(W,H)/650)),drops=[],drips=[],n=2+Math.floor(Math.random()*3),t0=performance.now(),rm=reduced();
 play('splat');setTimeout(()=>play('water',.9),60);
 for(let j=0;j<n;j++){
  const cx=W*(.18+Math.random()*.64),cy=H*(.16+Math.random()*.5),R=(42+Math.random()*62)*S,ph=[Math.random()*6,Math.random()*6,Math.random()*6],dl=j*90;
  drops.push({x:cx,y:cy,r:R,blob:ph,dl});
  for(let k=0,m=7+Math.floor(Math.random()*8);k<m;k++){const a=Math.random()*6.283,d=R*(1.05+Math.random()*.95),r=Math.max(3*S,R*(.07+Math.random()*.2)*(1.7-d/R*.45));drops.push({x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,r,el:1.25+Math.random()*.7,ang:a,cx,cy,dl:dl+40+d/R*35})}
  for(let k=0,m=14+Math.floor(Math.random()*18);k<m;k++){const a=Math.random()*6.283,d=R*(1.3+Math.random()*1.7);drops.push({x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,r:(1+Math.random()*3.6)*S,cx,cy,dl:dl+60+d/R*30})}
  for(let k=0,m=1+Math.floor(Math.random()*2);k<m;k++)drips.push({x:cx+(Math.random()-.5)*R*.9,y0:cy+R*.55,y:cy+R*.55,w:(5+Math.random()*6)*S,v:0,acc:.025+Math.random()*.05,start:420+Math.random()*500+dl,stop:H*(.55+Math.random()*.5)});
 }
 for(const d of drops.filter(d=>!d.blob&&d.r>7*S&&Math.random()<.25))drips.push({x:d.x,y0:d.y+d.r*.5,y:d.y+d.r*.5,w:Math.max(3*S,d.r*.55),v:0,acc:.02+Math.random()*.04,start:600+Math.random()*700,stop:H*(.6+Math.random()*.45)});
 const blobPath=(d,k)=>{g.beginPath();const N=28;for(let i=0;i<=N;i++){const a=i/N*6.283,rr=d.r*k*(1+.16*Math.sin(3*a+d.blob[0])+.09*Math.sin(5*a+d.blob[1])+.05*Math.sin(9*a+d.blob[2]));const x=d.x+Math.cos(a)*rr,y=d.y+Math.sin(a)*rr;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};
 const water=(path,x,y,r)=>{path();g.fillStyle='rgba(170,210,250,.26)';g.fill();g.save();path();g.clip();
  const gd=g.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r*1.15);gd.addColorStop(0,'rgba(255,255,255,.6)');gd.addColorStop(.35,'rgba(255,255,255,.07)');gd.addColorStop(.8,'rgba(30,64,120,.12)');gd.addColorStop(1,'rgba(15,40,80,.4)');
  g.fillStyle=gd;g.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);g.restore();path();g.lineWidth=Math.max(1,r*.05);g.strokeStyle='rgba(20,50,95,.38)';g.stroke();
  if(r>2.5){g.beginPath();g.ellipse(x-r*.33,y-r*.36,r*.22,r*.12,-.6,0,7);g.fillStyle='rgba(255,255,255,.88)';g.fill()}};
 let glass=null;
 const makeGlass=()=>{try{const m=document.createElement('canvas');m.width=W;m.height=H;const mg=m.getContext('2d');mg.fillStyle='#000';
  for(const d of drops){mg.beginPath();if(d.blob){const N=28;for(let i=0;i<=N;i++){const a=i/N*6.283,rr=d.r*(1+.16*Math.sin(3*a+d.blob[0])+.09*Math.sin(5*a+d.blob[1])+.05*Math.sin(9*a+d.blob[2]));const x=d.x+Math.cos(a)*rr,y=d.y+Math.sin(a)*rr;i?mg.lineTo(x,y):mg.moveTo(x,y)}}else if(d.el)mg.ellipse(d.x,d.y,d.r*d.el,d.r,d.ang,0,7);else mg.arc(d.x,d.y,d.r,0,7);mg.fill()}
  const u='url('+m.toDataURL()+')';glass=document.createElement('div');glass.className='fun-glass';glass.style.webkitMaskImage=glass.style.maskImage=u;glass.setAttribute('aria-hidden','true');cv.before(glass)}catch{}};
 let last=t0,glassDone=false;const fadeAt=rm?1100:2700;
 (function f(t){
  const el=t-t0,dt=Math.min(3,(t-last)/16.7);last=t;g.clearRect(0,0,W,H);
  if(el<160){g.fillStyle='rgba(191,219,254,'+(.28*(1-el/160))+')';g.fillRect(0,0,W,H)}
  for(const dp of drips){if(el<dp.start||dp.y>=dp.stop)continue;dp.v=Math.min(4,dp.v+dp.acc*dt);if(Math.random()<.02)dp.v*=.3;dp.y=Math.min(dp.stop,dp.y+dp.v*dt)}
  for(const dp of drips){if(dp.y<=dp.y0+1)continue;const w=dp.w;water(()=>{g.beginPath();g.moveTo(dp.x-w*.3,dp.y0);g.lineTo(dp.x+w*.3,dp.y0);g.lineTo(dp.x+w*.5,dp.y);g.arc(dp.x,dp.y,w*.55,0,Math.PI);g.closePath()},dp.x,(dp.y0+dp.y)/2,Math.max(w,(dp.y-dp.y0)/3))}
  for(const d of drops){const k=Math.max(0,Math.min(1,(el-d.dl)/170));if(!k)continue;const e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);
   if(d.blob)water(()=>blobPath(d,Math.max(.05,e)),d.x,d.y,d.r);
   else{const px=d.cx+(d.x-d.cx)*Math.min(1,e),py=d.cy+(d.y-d.cy)*Math.min(1,e);
    if(d.el)water(()=>{g.beginPath();g.ellipse(px,py,d.r*d.el,d.r,d.ang,0,7)},px,py,d.r);else water(()=>{g.beginPath();g.arc(px,py,d.r,0,7)},px,py,d.r)}}
  if(!glassDone&&el>420){glassDone=true;makeGlass()}
  if(el>fadeAt)return fxEnd(glass?[cv,glass]:[cv]);
  requestAnimationFrame(f)})(t0);
}
function truck(){
 const o=document.createElement('div');o.className='fun-truck';o.innerHTML='<span class="fun-truck-car">🚒</span>';document.body.append(o);
 play('siren');setTimeout(()=>{squirt();confetti(100)},1400);setTimeout(()=>o.remove(),3800);
}
const TRAILER=['SDH KRÁSNÁ UVÁDÍ…','Sezóna {rok}: {zavody} závodů · osobák {osobak} s · {bedny}× bedna','Hadice jsou smotané.','Mašina je natankovaná.','Smrčky se probouzejí…','3','2','1','SEZÓNA {dalsi}','JEDEME! 🚒'];
function trailer(){
 const y=lastYear(),yr=yearRaces(y),val=yr.filter(counted).map(time),best=val.length?Math.min(...val):null;
 const fill=s=>String(s).replace(/\{rok\}/gi,y).replace(/\{zavody\}/gi,yr.length).replace(/\{osobak\}/gi,best?fmt(best):'–').replace(/\{bedny\}/gi,yr.filter(medal).length).replace(/\{dalsi\}/gi,+y+1);
 const slides=T('show','trailer').map(fill),o=document.createElement('div');o.className='fun-trailer';o.setAttribute('role','dialog');o.setAttribute('aria-label','Trailer na sezónu');
 o.innerHTML='<button class="fun-tclose" aria-label="Zavřít trailer">✕</button><img src="obrazky/erb.png" alt="" class="fun-terb"><div class="fun-tline"></div>';document.body.append(o);
 let i=0;const cd=s=>/^\d{1,2}$/.test(String(s).trim());
 const step=()=>{if(!o.isConnected)return;const l=o.querySelector('.fun-tline'),s=slides[i],lastOne=i===slides.length-1;l.classList.remove('in');void l.offsetWidth;l.textContent=s;l.classList.add('in');
  if(cd(s))play('ding');else if(i===slides.length-2)play('engine');if(lastOne){play('siren');confetti();o.classList.add('final')}
  i++;if(i<slides.length)setTimeout(step,cd(s)?900:1700);else setTimeout(()=>o.remove(),3500)};
 o.querySelector('.fun-tclose').onclick=()=>o.remove();step();
}
let keyBuf='',taps=[];
document.addEventListener('keydown',e=>{if(!on('tajny')||e.target.closest('input,textarea,select'))return;keyBuf=(keyBuf+String(e.key||'').toLowerCase()).slice(-6);if(keyBuf==='krasna'){keyBuf='';truck()}});
document.addEventListener('click',e=>{if(!on('tajny')||!e.target.closest('header b'))return;const t=Date.now();taps=taps.filter(x=>t-x<2500);taps.push(t);if(taps.length>=5){taps=[];truck()}});

// ========== další hovadiny ==========
// ---------- 🎵 znělka týmu ----------
SND.znelka=function(){const c=ctx();if(!c)return;const N={E4:329.63,G4:392,C5:523.25,D5:587.33,E5:659.25,G5:783.99,A5:880,C6:1046.5};
 const seq=[['G4',.13],['C5',.13],['E5',.13],['G5',.32],['E5',.13],['G5',.55],[null,.08],['A5',.13],['G5',.13],['E5',.13],['C6',.85]];let t=c.currentTime+.05;
 for(const [n,d] of seq){if(n){const o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain();o.type='square';o2.type='triangle';o.frequency.value=N[n];o2.frequency.value=N[n]/2;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.1,t+.02);g.gain.setValueAtTime(.1,t+d*.7);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);o2.connect(g);g.connect(c.destination);o.start(t);o2.start(t);o.stop(t+d+.03);o2.stop(t+d+.03)}t+=d}};
const fanfare=()=>play(on('znelka')?'znelka':'siren');

// ---------- 🎅 Smrček podle sezóny a 🎂 gratulace ----------
function season(){const md=today.slice(5);
 if(md>='12-31'||md<='01-01')return 'silvestr';if(md>='12-01'&&md<='12-26')return 'vanoce';if(md>='12-27'||md<='02-28')return 'zima';
 if(md>='06-01'&&md<='08-31')return 'leto';if(md>='10-25'&&md<='11-02')return 'dyne';return ''}
const birthdayKids=()=>crew().filter(m=>m.birth&&String(m.birth).slice(5,10)===today.slice(5));
function seasonDeco(s,party){
 let o='';
 if(party||s==='silvestr')o+='<path d="M44 36 L60 -2 L76 36 Z" fill="#a855f7" stroke="#581c87" stroke-width="2"/><circle cx="52" cy="26" r="2.5" fill="#facc15"/><circle cx="64" cy="16" r="2.5" fill="#22d3ee"/><circle cx="66" cy="30" r="2.5" fill="#f472b6"/><circle cx="60" cy="-2" r="5" fill="#facc15"/>';
 else if(s==='vanoce')o+='<path d="M28 34 Q50 -4 74 6 Q90 12 100 22 L92 34 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/><circle cx="101" cy="22" r="6" fill="#fff"/><rect x="24" y="29" width="72" height="10" rx="5" fill="#fff"/>';
 else if(s==='zima')o+='<path d="M30 36 Q60 2 90 36 Z" fill="#2563eb"/><path d="M34 30 H86 M38 23 H82" stroke="#facc15" stroke-width="3"/><circle cx="60" cy="6" r="6" fill="#facc15"/><rect x="34" y="88" width="52" height="9" rx="4" fill="#dc2626"/><rect x="70" y="92" width="9" height="20" rx="3" fill="#dc2626"/>';
 else if(s==='leto')o+='<rect x="37" y="53" width="21" height="13" rx="5" fill="#111"/><rect x="62" y="53" width="21" height="13" rx="5" fill="#111"/><path d="M58 58 H62" stroke="#111" stroke-width="3"/><path d="M41 56 l5 0" stroke="#fff" stroke-width="2" opacity=".6"/>';
 else if(s==='dyne')o+='<circle cx="100" cy="124" r="11" fill="#f97316" stroke="#9a3412" stroke-width="2"/><rect x="98" y="110" width="4" height="6" fill="#166534"/><path d="M95 122 l3 -3 l3 3 M101 122 l3 -3 l3 3 M95 128 q5 4 10 0" stroke="#111" stroke-width="1.6" fill="none"/>';
 return o;
}
const snowHtml=()=>'<span class="fun-snow" aria-hidden="true">'+Array.from({length:14},(_,i)=>'<i style="left:'+((i*37)%100)+'%;animation-delay:'+((i*0.53)%4).toFixed(2)+'s;animation-duration:'+(4+(i%5)).toFixed(1)+'s">❄</i>').join('')+'</span>';
function seasonSay(s){return {vanoce:T('maskot','vanoce'),zima:T('maskot','zima'),silvestr:T('maskot','silvestr'),leto:T('maskot','leto'),dyne:T('maskot','dyne')}[s]||''}

// ---------- 🏁 bingo závodního dne ----------
const BINGO=['Někdo zapomene helmu','Prší','Fronta na párky přes 10 minut','Strojník kouká do mašiny','Rozhodčí opakuje start','Někdo hledá klíč na spojky','Soupeř má NP','Moderátor zkomolí název sboru',
 'Někdo si sedne do mokré trávy','Někdo řekne „dneska to dáme“','Pes na trati','Spálený krk od sluníčka','Útočí ovád','Někdo spí v autě','Startovka se posune o hodinu','Někdo natáčí celý útok na mobil',
 'Zmatek u výsledkové tabule','Z repráku hraje pořád ta samá písnička','Někdo se ptá „kdy jedeme?“','Mokré boty','Někdo měří trať krokem','Diskuse o povrchu tratě','Někdo vzpomíná na loňský osobák',
 'Káď přetéká','Někdo nutně potřebuje na záchod před startem','Někdo pochválí naše dresy','Někdo ztratí rukavici','Zazní „Krásná, na základnu!“','Někdo si dá druhou snídani','Fandí nám celá tribuna'];
let bingo=null;
function bingoRace(){return races().filter(r=>!ran(r)&&r.date>=today).sort(byDate)[0]||ranAll().slice(-1)[0]||null}
function openBingo(fresh){
 const r=bingoRace(),key='bingo_'+(r?r.id:today);let seed=store.get(key+'_seed');
 if(!seed||fresh){seed=String(Math.random()).slice(2,10);store.set(key+'_seed',seed);store.set(key+'_x','[]');store.set(key+'_won','0')}
 const pool=T('bingo','pole').length>=16?T('bingo','pole'):[...T('bingo','pole'),...BINGO];
 let x=[];try{x=JSON.parse(store.get(key+'_x')||'[]')}catch{}
 bingo={key,cells:shuffle(pool,rng(seed)).slice(0,16),x:new Set(x),won:+(store.get(key+'_won')||0)};
 bingoDraw(r);
}
function bingoLines(){const L=[];for(let i=0;i<4;i++){L.push([0,1,2,3].map(j=>i*4+j));L.push([0,1,2,3].map(j=>j*4+i))}L.push([0,5,10,15],[3,6,9,12]);return L.filter(l=>l.every(i=>bingo.x.has(i))).length}
function bingoDraw(r){
 r=r||bingoRace();const n=bingoLines();
 dlg('<h2>🏁 '+esc(T('bingo','nadpis'))+'</h2><p class="small mut">'+(r?esc(r.name)+' · '+day(r.date):'Závodní den')+'. Ťukni na políčko, když se to stane. Celá řada, sloupec nebo úhlopříčka = BINGO!</p>'+
  '<div class="fun-bingo">'+bingo.cells.map((c,i)=>'<button data-fun="bcell" data-i="'+i+'" class="'+(bingo.x.has(i)?'on':'')+'" aria-pressed="'+bingo.x.has(i)+'">'+esc(c)+'</button>').join('')+'</div>'+
  '<p class="fun-bingo-msg" role="status">'+(n?'🎉 <b>BINGO'+(n>1?' ×'+n:'')+'!</b> Ukaž to ostatním.':'Odškrtnuto '+bingo.x.size+' z 16.')+'</p><div class="row"><button data-fun="bnew">🔄 Nová kartička</button><button data-close>Zavřít</button></div>');
}
function bingoCell(i){
 if(!bingo)return;bingo.x.has(i)?bingo.x.delete(i):bingo.x.add(i);store.set(bingo.key+'_x',JSON.stringify([...bingo.x]));
 const n=bingoLines();if(n>bingo.won){bingo.won=n;store.set(bingo.key+'_won',String(n));confetti();fanfare()}else if(n<bingo.won){bingo.won=n;store.set(bingo.key+'_won',String(n))}
 bingoDraw();
}

// ---------- ⚔️ kartičková bitva ----------
let duel=null;const dstat=()=>{const L=T('karticky','staty');return [['spd',L[0]||'Rychlost'],['rel',L[1]||'Spolehlivost'],['exp',L[2]||'Zkušenost'],['hero',L[3]||'Hrdinství'],['ovr','Celkem']]};
function openDuel(){const pool=crew();if(pool.length<2)return dlg('<h2>⚔️ Kartičková bitva</h2><p>Na bitvu jsou potřeba aspoň 2 členové aktuální sestavy.</p><div class="row"><button data-close>Zavřít</button></div>');duel={round:0,me:0,ai:0};duelRound()}
function duelCard(m,hide){const s=cardStats(m),[c1,c2]=RAR[s.rar];
 return '<div class="fun-dcard" style="--c1:'+c1+';--c2:'+c2+'">'+(hide?'<b class="fun-dq">?</b><span class="small">Smrčkova kartička</span>':'<b>'+esc(nick(m))+'</b><span class="small">'+esc(cardRole(m))+'</span><ul>'+dstat().map(([k,l])=>'<li><span>'+l+'</span><b>'+s[k]+'</b></li>').join('')+'</ul>')+'</div>'}
function duelRound(){
 const pool=crew(),a=pick(pool,Math.random);let b=pick(pool,Math.random);for(let k=0;k<8&&b.id===a.id;k++)b=pick(pool,Math.random);
 duel.a=a.id;duel.b=b.id;duel.round++;duel.done=false;
 dlg('<h2>⚔️ '+esc(T('bitva','nadpis'))+' · kolo '+duel.round+' / 5</h2><p class="small mut">Ty '+duel.me+' : '+duel.ai+' Smrček. Vyber vlastnost, ve které je tvoje kartička silná.</p><div class="fun-duel">'+duelCard(a)+'<span class="fun-vs">VS</span>'+duelCard(b,true)+'</div><div class="row fun-dpick">'+dstat().map(([k,l])=>'<button data-fun="dpick" data-s="'+k+'">'+l+'</button>').join('')+'</div><p id="dmsg" role="status"></p><div class="row"><button data-close>Zavřít</button></div>');
}
function duelPick(k){
 if(!duel||duel.done)return;duel.done=true;const a=member(duel.a),b=member(duel.b),x=cardStats(a)[k],y=cardStats(b)[k],l=dstat().find(s=>s[0]===k)[1];
 if(x>y)duel.me++;else if(y>x)duel.ai++;
 $('.fun-duel').innerHTML=duelCard(a)+'<span class="fun-vs">VS</span>'+duelCard(b);$('.fun-dpick').innerHTML='';
 const last=duel.round>=5,res=x>y?'Bod pro tebe! 💪':y>x?'Bod pro Smrčka. 🌲':'Remíza, nikdo nebodoval.';
 $('#dmsg').innerHTML='<b>'+esc(l)+': '+x+' vs '+y+'.</b> '+res+(last?'<br><b>Konec bitvy: '+duel.me+' : '+duel.ai+'. '+(duel.me>duel.ai?'Vyhrál jsi! 🏆':duel.me<duel.ai?'Smrček vyhrál. Odveta?':'Remíza!')+'</b>':'')+
  '<div class="row" style="margin-top:8px">'+(last?'<button class="pri" data-fun="duel">Nová bitva</button>':'<button class="pri" data-fun="dnext">Další kolo</button>')+'</div>';
 if(last&&duel.me>duel.ai){confetti();fanfare()}else play(x>y?'ding':'water',.4);
}

// ---------- 🎯 sestřel terč a 🔗 spoj savice (žebříčky v tabulce skore) ----------
const boards={};
async function loadSkore(hra){if(!sb){boards[hra]=[];return}try{const {data:rows,error}=await sb.from('skore').select('jmeno,ms').eq('hra',hra).order('ms',{ascending:true}).limit(200);if(error)throw error;
 const best={};for(const x of rows){const k=x.jmeno.trim().toLowerCase();if(!best[k]||x.ms<best[k].ms)best[k]=x}boards[hra]=Object.values(best).sort((a,b)=>a.ms-b.ms).slice(0,5)}catch{boards[hra]=[]}
 if(location.hash==='#zabava')render()}
const secs=ms=>(ms/1000).toFixed(2).replace('.',',')+' s';
const boardHtml=hra=>boards[hra]&&boards[hra].length?'<h3>Žebříček</h3><ol class="fun-board">'+boards[hra].map(x=>'<li><b>'+esc(x.jmeno)+'</b> '+secs(x.ms)+'</li>').join('')+'</ol>'+bEditBtn(hra):'<p class="small mut">Žebříček je zatím prázdný. Buď první!</p>'+bEditBtn(hra);
// ✏️ Správce: úpravy žebříčků (jména i časy). Reakční hra je v tabulce hra (ms), terč a savice v tabulce skore (ms, na webu v sekundách).
const BRD={hra:{t:'hra',nm:'Reakční hra',unit:'ms',min:100,max:3000},terc:{t:'skore',nm:'Sestřel terč',unit:'s',min:500,max:120000},savice:{t:'skore',nm:'Spoj savice',unit:'s',min:500,max:120000},proudy:{t:'skore',nm:'Dva proudy',unit:'s',min:500,max:120000},becka:{t:'skore',nm:'Natáhni béčka',unit:'s',min:500,max:120000},strojnik:{t:'skore',nm:'Strojník',unit:'s',min:500,max:120000},sestav:{t:'skore',nm:'Sestav útok',unit:'s',min:500,max:120000},rozdelovac:{t:'skore',nm:'Rozdělovač',unit:'s',min:500,max:120000},kos:{t:'skore',nm:'Hoď koš do kádě',unit:'s',min:500,max:120000},nabirani:{t:'skore',nm:'Nabírání vody',unit:'s',min:500,max:120000},utok:{t:'skore',nm:'Celý útok',unit:'s',min:500,max:120000}};
const bEditBtn=g=>admin()?'<p class="small"><button class="small" data-fun="bedit" data-g="'+g+'">✏️ Upravit žebříček</button></p>':'';
let bed=null;
const bShow=(g,ms)=>BRD[g].unit==='ms'?String(ms):(ms/1000).toFixed(2).replace('.',',');
const bParse=(g,v)=>{const n=parseFloat(String(v).replace(',','.').replace(/[^\d.]/g,''));if(!Number.isFinite(n))return null;return BRD[g].unit==='ms'?Math.round(n):Math.round(n*1000)};
async function bLoad(){
 const g=bed.g,c=BRD[g];bed.rows=null;bPaint();
 try{let q=sb.from(c.t).select('id,jmeno,ms,created_at');if(c.t==='skore')q=q.eq('hra',g);const {data:rows,error}=await q.order('ms',{ascending:true}).limit(500);if(error)throw error;bed.rows=rows||[]}catch{bed.rows=[];bed.msg='Žebříček se nenačetl.'}
 bPaint();
}
function bRefreshBoards(g){if(g==='hra'){board=null;loadBoard()}else{boards[g]=null;loadSkore(g)}}
function bPaint(){
 const box=$('#bedbox');if(!box||!bed)return;const g=bed.g,c=BRD[g],u=c.unit==='ms'?'ms':'s';
 box.innerHTML=(bed.msg?'<p class="small" role="status">'+esc(bed.msg)+'</p>':'')+(!bed.rows?'<p class="mut">Načítám…</p>':!bed.rows.length?'<p class="mut">Žebříček je prázdný.</p>':
  bed.rows.map(x=>'<div class="brd-row" data-bid="'+esc(x.id)+'"><input aria-label="Jméno" maxlength="20" value="'+esc(x.jmeno)+'" data-bn><input aria-label="Čas ('+u+')" inputmode="decimal" value="'+esc(bShow(g,x.ms))+'" data-bt><button class="small" data-fun="bsave" data-id="'+esc(x.id)+'" title="Uložit">💾</button><button class="small" data-fun="bdel" data-id="'+esc(x.id)+'" title="Smazat">🗑️</button>'+(x.created_at?'<span class="small mut">'+esc(new Date(x.created_at).toLocaleDateString('cs-CZ'))+'</span>':'')+'</div>').join(''))+
  (bed.rows&&bed.rows.length?'<div class="row" style="margin-top:12px"><button class="small" data-fun="bclear">🧹 Smazat celý žebříček</button></div>':'');
}
function openBoardEdit(g){
 if(!admin()||!BRD[g]||!sb)return;const c=BRD[g],u=c.unit==='ms'?'ms':'s';armed=false;bed={g,rows:null,msg:''};
 dlg('<h2>✏️ Žebříček: '+esc(c.nm)+'</h2><p class="small mut">Na webu se ukazuje nejlepší čas každého jména (první 5). Tady jsou všechny zapsané pokusy, můžeš opravit jméno i čas ('+u+'), smazat nebo přidat ručně.</p>'+
  '<form id="badd" class="brd-row"><input name="j" maxlength="20" placeholder="Jméno" aria-label="Jméno" required><input name="t" inputmode="decimal" placeholder="Čas ('+u+')" aria-label="Čas ('+u+')" required><button class="small pri">➕ Přidat</button><span></span></form>'+
  '<div id="bedbox"></div><div class="row" style="margin-top:12px"><button type="button" data-close>Zavřít</button></div>');
 $('#badd').onsubmit=async e=>{e.preventDefault();const f=e.target,j=sanitizeName(f.j.value),ms=bParse(g,f.t.value);
  if(j.length<2){bed.msg='Jméno musí mít aspoň 2 znaky.';return bPaint()}
  if(ms==null||ms<c.min||ms>c.max){bed.msg='Čas musí být mezi '+bShow(g,c.min)+' a '+bShow(g,c.max)+' '+u+'.';return bPaint()}
  const row=c.t==='skore'?{hra:g,jmeno:j,ms}:{jmeno:j,ms};
  try{const {error}=await sb.from(c.t).insert(row);if(error)throw error;f.reset();bed.msg='✓ Přidáno.';bRefreshBoards(g);bLoad()}catch{bed.msg='Přidání se nepovedlo.';bPaint()}};
 bLoad();
}
async function bSave(id,b){
 const g=bed.g,c=BRD[g],r=b.closest('.brd-row'),j=sanitizeName(r.querySelector('[data-bn]').value),ms=bParse(g,r.querySelector('[data-bt]').value),u=c.unit==='ms'?'ms':'s';
 if(j.length<2){bed.msg='Jméno musí mít aspoň 2 znaky.';return bPaint()}
 if(ms==null||ms<c.min||ms>c.max){bed.msg='Čas musí být mezi '+bShow(g,c.min)+' a '+bShow(g,c.max)+' '+u+'.';return bPaint()}
 b.disabled=true;
 try{const {data:rows,error}=await sb.from(c.t).update({jmeno:j,ms}).eq('id',id).select('id');if(error)throw error;if(!rows||!rows.length)throw 0;bed.msg='✓ Uloženo: '+j+' '+bShow(g,ms)+' '+u;bRefreshBoards(g);bLoad()}
 catch{b.disabled=false;bed.msg='Uložení se nepovedlo.';bPaint()}
}
async function bDel(id,b){
 if(armed!=='bdel'+id){armed='bdel'+id;b.textContent='Smazat?';b.classList.add('pri');return}
 armed=false;b.disabled=true;
 try{const {error}=await sb.from(BRD[bed.g].t).delete().eq('id',id);if(error)throw error;bed.msg='✓ Smazáno.';bRefreshBoards(bed.g);bLoad()}catch{b.disabled=false;bed.msg='Smazání se nepovedlo.';bPaint()}
}
async function bClear(b){
 if(armed!=='bclear'){armed='bclear';b.textContent='🧹 Opravdu smazat všech '+bed.rows.length+' záznamů?';b.classList.add('pri');return}
 armed=false;b.disabled=true;const ids=bed.rows.map(x=>x.id),t=BRD[bed.g].t;
 try{for(let i=0;i<ids.length;i+=100){const {error}=await sb.from(t).delete().in('id',ids.slice(i,i+100));if(error)throw error}bed.msg='✓ Žebříček je prázdný.';bRefreshBoards(bed.g);bLoad()}
 catch{bed.msg='Mazání se nepovedlo celé. Zkus to znovu.';bLoad()}
}
function skoreForm(hra,ms,el){
 if(utk&&utk.i<UTK.length&&hra===UTK[utk.i][0]){utkCas(ms,el);return}
 const saved=store.get('hra_jmeno')||'';
 el.innerHTML='<form class="row fun-sform"><input name="jmeno" maxlength="20" required placeholder="Tvoje jméno do žebříčku" value="'+esc(saved)+'" aria-label="Jméno do žebříčku"><button class="pri">Zapsat</button></form><p class="small fun-smsg" role="status"></p>';
 el.querySelector('form').onsubmit=async e=>{e.preventDefault();const jmeno=sanitizeName(e.target.jmeno.value),m=el.querySelector('.fun-smsg');if(jmeno.length<2)return m.textContent='Napiš aspoň 2 písmena.';
  store.set('hra_jmeno',jmeno);const btn=e.target.querySelector('button');btn.disabled=true;
  const {error}=sb?await sb.from('skore').insert({hra,jmeno,ms:Math.max(500,Math.min(120000,Math.round(ms)))}):{error:1};
  m.textContent=error?'Zápis se nepovedl.':'Zapsáno! Najdeš se v žebříčku na stránce Zábava.';if(!error)loadSkore(hra)};
}
let terc=null;
function openTerc(){
 dlg('<h2>🎯 '+esc(T('terc','nadpis'))+'</h2><p class="small">Drž prst (nebo myš) na hřišti, miř proudnicí a stříkej, dokud terč nespadne. Terč se hýbe!</p><canvas id="tcv" class="fun-tcv" width="360" height="440" aria-label="Hra Sestřel terč"></canvas><p id="tmsg" class="small" role="status">Začni stříkat, čas se spustí sám.</p><div id="tres"></div><div class="row"><button data-fun="terc">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#tcv'),g=cv.getContext('2d'),W=360,H=440;terc={x:W/2,press:false,t0:0,fill:0,drops:[],tx:W/2,dir:1,speed:1.6,done:false,fall:0};
 const pos=e=>{const r=cv.getBoundingClientRect();terc.x=Math.max(14,Math.min(W-14,(e.clientX-r.left)/r.width*W))};
 cv.onpointerdown=e=>{cv.setPointerCapture?.(e.pointerId);terc.press=true;pos(e);if(!terc.t0&&!terc.done){terc.t0=performance.now();play('water',1.2)}};
 cv.onpointermove=e=>{if(terc.press||e.pointerType==='mouse')pos(e)};
 cv.onpointerup=cv.onpointercancel=()=>{terc.press=false};
 let last=performance.now();
 (function f(t){
  if(!cv.isConnected||terc.stop)return;const dt=Math.min(3,(t-last)/16.7);last=t;const S=terc;
  g.fillStyle='#2f5d2a';g.fillRect(0,0,W,H);g.fillStyle='#3d7a36';for(let i=0;i<H;i+=40)g.fillRect(0,i,W,20);
  if(!S.done){S.tx+=S.dir*S.speed*dt;if(S.tx>W-40||S.tx<40)S.dir*=-1;if(S.t0)S.speed=1.6+Math.min(2.4,(t-S.t0)/6000)}
  if(S.press&&!S.done)for(let i=0;i<3;i++)S.drops.push({x:S.x+(Math.random()-.5)*4,y:H-60,vx:(Math.random()-.5)*.6,vy:-9-Math.random()*1.5});
  const TY=90,TR=28;
  for(const d of S.drops){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=.06*dt;if(!S.done&&Math.hypot(d.x-S.tx,d.y-TY)<TR){d.dead=1;S.fill=Math.min(100,S.fill+1.1)}if(d.y<-10||d.y>H)d.dead=1}
  S.drops=S.drops.filter(d=>!d.dead);
  if(S.fill>=100&&!S.done){S.done=true;S.press=false;S.end=performance.now();const ms=S.end-S.t0;$('#tmsg').innerHTML='🎯 <b>Sestřeleno za '+secs(ms)+'!</b>';play('ding');confetti(80);skoreForm('terc',ms,$('#tres'))}
  if(S.t0&&!S.done&&performance.now()-S.t0>60000){S.done=true;S.end=performance.now();$('#tmsg').textContent='Minuta uběhla a terč pořád stojí. Zkus to znovu!'}
  if(S.done)S.fall=Math.min(1,S.fall+.05*dt);
  g.save();g.translate(S.tx,TY+TR);g.scale(1,Math.max(.06,Math.cos(S.fall*Math.PI/2)));g.translate(0,-TR);
  for(const [c,k] of [['#fff',1],['#dc2626',.78],['#fff',.56],['#dc2626',.34]]){g.beginPath();g.arc(0,0,TR*k,0,7);g.fillStyle=c;g.fill()}g.restore();
  g.fillStyle='#57534e';g.fillRect(S.tx-3,TY+TR,6,30);
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(20,16,W-40,10);g.fillStyle='#60a5fa';g.fillRect(20,16,(W-40)*S.fill/100,10);
  for(const d of S.drops){g.beginPath();g.arc(d.x,d.y,3,0,7);g.fillStyle='rgba(147,197,253,.85)';g.fill()}
  g.fillStyle='#9ca3af';g.fillRect(S.x-6,H-62,12,40);g.fillStyle='#d4a017';g.fillRect(S.x-8,H-26,16,10);
  g.fillStyle='#fff';g.font='600 14px system-ui';g.textAlign='left';g.fillText(S.t0?secs((S.end||performance.now())-S.t0):'Drž a miř',12,H-10);
  requestAnimationFrame(f)})(last);
}
let sav=null;
function openSavice(){
 sav={n:8,next:1,t0:0,pen:0,cells:[],done:false};
 dlg('<h2>🔗 '+esc(T('savice','nadpis'))+'</h2><p class="small">Ťukej na spojky v pořadí 1 až 8 co nejrychleji. Špatná spojka = +1 s.</p><div class="fun-sav" id="savg"></div><p id="smsg2" class="small" role="status">Ťukni na Start.</p><div id="sres"></div><div class="row"><button class="pri" data-fun="sstart">▶️ Start</button><button data-close>Zavřít</button></div>');
 $('#savg').innerHTML=Array.from({length:12},(_,i)=>'<button disabled aria-label="Prázdné místo"></button>').join('');
}
function saviceStart(){
 const pos=shuffle([...Array(12).keys()],Math.random).slice(0,8);sav={n:8,next:1,t0:0,pen:0,done:false,pos};
 let c=3;$('#smsg2').textContent='Připravit… 3';const tick=setInterval(()=>{c--;if(!$('#savg')){clearInterval(tick);return}if(c>0){$('#smsg2').textContent='Připravit… '+c;play('ding')}else{clearInterval(tick);saviceShow()}},700);
}
function saviceShow(){
 const cells=Array(12).fill(0);sav.pos.forEach((p,i)=>cells[p]=i+1);sav.t0=performance.now();play('shot');
 $('#savg').innerHTML=cells.map((n,i)=>n?'<button data-fun="scell" data-i="'+n+'" aria-label="Spojka '+n+'">'+n+'</button>':'<button disabled aria-hidden="true" tabindex="-1"></button>').join('');
 $('#smsg2').textContent='Jedeš! Hledej spojku 1.';
}
function saviceTap(n,b){
 if(!sav||sav.done||!sav.t0)return;
 if(n===sav.next){b.classList.add('ok');b.disabled=true;b.textContent='🔗';sav.next++;play('ding');
  if(sav.next>sav.n){sav.done=true;const ms=performance.now()-sav.t0+sav.pen;$('#smsg2').innerHTML='🔗 <b>Spojeno za '+secs(ms)+'</b>'+(sav.pen?' (z toho '+sav.pen/1000+' s trestů)':'')+'!';confetti(80);skoreForm('savice',ms,$('#sres'))}
  else $('#smsg2').textContent='Teď spojka '+sav.next+'.'}
 else{sav.pen+=1000;b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad');play('water',.3);$('#smsg2').textContent='Vedle! +1 s. Hledej spojku '+sav.next+'.'}
}

// ---------- 📻 komentátor ----------
function commentary(r){
 const R=rng('kom'+r.id+Date.now()),P=a=>pick(a,R),cast=lineup(r).map(member).filter(m=>m&&!reserve(m)).map(nick),t=time(r),l=+r.left,p=+r.right;
 const out=[P(T('komentator','uvody')).replace(/\{misto\}/g,r.name).replace(/\{kde\}/g,typeof kdeZav==='function'?kdeZav(r):'na '+r.name).replace(/\{datum\}/g,day(r.date))];
 if(leagueLabel(r))out.push('Jedeme v rámci soutěže '+leagueLabel(r)+(r.start?', start je v '+r.start:'')+'.');
 out.push(P(['Na start jde SDH Krásná, žluté dresy září do dálky.','Krásná nastupuje na základnu a strojník si mne ruce.','Na základně stojí Krásná a tribuna šílí.','Přichází Krásná. Klid, soustředění, a trochu nervozity u kádě.']));
 if(cast.length)out.push('V sestavě vidíme: '+cast.join(', ')+'.');
 out.push(P(['Výstřel! Savice letí k mašině…','Startér vystřelil a Krásná vyráží jako namydlený blesk!','Výstřel a jde se na věc! Koš je v kádi, mašina řve.']));
 if(r.np){out.push(P(['Ale co to? Rozhodčí zvedá ruku… neplatný pokus.','Ach ne, voda nedorazila tam, kam měla. Je z toho NP.','Tohle bolí, dámy a pánové. NP.']));out.push('Podle zákulisních zdrojů: „'+excuseFor(r)+'“')}
 else if(t!=null){out.push('Voda je v béčku, rozdělovač otevírá…');
  if(l>0&&p>0)out.push((l<p?'Levý proud sestřeluje první za '+fmt(l)+', pravý dobíhá za '+fmt(p):p<l?'Pravý proud je rychlejší, '+fmt(p)+', levý ho dotahuje za '+fmt(l):'Oba proudy sestřelují naprosto současně, '+fmt(l))+'!');
  out.push('A čas? '+fmt(t)+' sekundy! '+(t<16?'To je raketa! 🚀':t<17?'Velmi solidní útok.':t<20?'Body se počítají, nálada je dobrá.':'Hlavně že voda tekla.'));
  if(isPB(r))out.push('A pozor, je to nový osobák! Tribuna se otřásá!');
  if(r.rank)out.push(medal(r)?'Výsledek: '+r.rank+'. místo a BEDNA! 🏆':'Výsledek: '+r.rank+'. místo.')}
 else out.push('Výsledek se teprve počítá, napětí by se dalo krájet.');
 out.push(P(T('komentator','zavery')));
 return out;
}
let komText='';
function komHtml(r){const lines=commentary(r);komText=lines.join(' ');return '<div class="fun-kom">📻 '+lines.map(x=>'<p>'+esc(x)+'</p>').join('')+'<button class="small" data-fun="komread">🔊 Přečíst nahlas</button></div>'}
function openKom(){
 const list=ranAll().filter(r=>!training(r)).slice().reverse().slice(0,30);
 if(!list.length)return dlg('<h2>📻 Komentátor</h2><p>Zatím není odběhnutý žádný závod.</p><div class="row"><button data-close>Zavřít</button></div>');
 dlg('<h2>📻 '+esc(T('komentator','nadpis'))+'</h2><label>Závod<select id="komr">'+opt(list.map(r=>[r.id,day(r.date)+' · '+r.name]),list[0].id)+'</select></label><div class="row"><button class="pri" data-fun="komgo">▶️ Komentovat</button><button data-close>Zavřít</button></div><div id="komout"></div>');
 komGo();
}
function komGo(id){const r=data.zavody.find(x=>x.id===(id||$('#komr')?.value));if(!r)return;const el=id?document.querySelector('[data-komfor="'+id+'"]'):$('#komout');if(el)el.innerHTML=komHtml(r)}
function komRead(){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(komText);u.lang='cs-CZ';u.rate=1.05;speechSynthesis.speak(u)}catch{}}

// ---------- 🎱 zeptej se Smrčka ----------
const ODPOVEDI=['Jasně jak sklopený terč.','Spojka praví ne.','Rozhodčí to schválil.','Na sto procent, jako voda v kádi.','Zeptej se po závodě.','Mlhavé jako výstřik v protisvětle.','Mašina říká ano.','Neplatný pokus. Zkus to znovu.',
 'Bez debat. Jedeeem!','Možná, až dáme pod 16.','Hvězdy i horoskop souhlasí.','Ne, a ani to nezkoušej.','Jen pokud koupíš párky celému týmu.','Odpověď je mokrá, ale kladná.','Strojník kroutí hlavou.','Ano, ale opatrně se spojkami.',
 'Tohle ví jen trenér.','Rozhodně ano. Osobák na obzoru!','Šišky tomu nepřejí.','Smrček kývá větvičkou na souhlas.'];
function openVest(){dlg('<h2>🎱 '+esc(T('vestirna','nadpis'))+'</h2><div class="fun-vest">'+mascotSVG('normal')+'</div><form id="vestf"><label>Tvoje otázka<input name="q" maxlength="120" placeholder="Dáme v sobotu bednu?" autocomplete="off"></label><div class="row"><button class="pri">🎱 Zeptat se</button><button type="button" data-close>Zavřít</button></div></form><p id="vesta" class="fun-vesta" role="status"></p>');
 $('#vestf').onsubmit=e=>{e.preventDefault();const q=e.target.q.value.trim(),a=$('#vesta'),m=$('.fun-vest');if(!q){a.textContent='Nejdřív se na něco zeptej.';return}
  a.textContent='Smrček přemýšlí…';m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');play('engine');
  setTimeout(()=>{const L=T('vestirna','odpovedi');a.innerHTML='„'+esc(L[Math.floor(Math.random()*L.length)])+'“';play('ding')},1100)};
}

// ---------- 🏷️ hasičská přezdívka ----------
const PREZ1=['Turbo','Kapitán','Generál','Doktor','Mistr','Profesor','Šéf','Baron','Agent','Major','Inspektor','Strýček','Kníže','Admirál','Velitel','Maestro','Rytíř','Princ','Komisař','Superhvězda'];
const PREZ2=['Savice','Béčko','Rozdělovač','Proudnice','Káď','Spojka','Terč','Mašina','Plyn','Ventil','Sací koš','Výstřik','Hydrant','Hadice','Pěna','Kapka','Tlak','Setina','Osobák','Základna'];
let prez=null;
function openPrez(){dlg('<h2>🏷️ '+esc(T('prezdivka','nadpis'))+'</h2><form id="prezf"><label>Tvoje jméno<input name="n" maxlength="40" placeholder="např. Jakub" autocomplete="given-name"></label><div class="row"><button class="pri">Vymyslet přezdívku</button><button type="button" data-close>Zavřít</button></div></form><div id="prezout"></div>');
 $('#prezf').onsubmit=e=>{e.preventDefault();const n=e.target.n.value.trim();if(!n)return;prez={n,k:0};prezShow()}}
function prezShow(){if(!prez)return;const r=rng('prez'+prez.n.toLowerCase()+'#'+prez.k),A=T('prezdivka','prvni'),B=T('prezdivka','druha'),x=pick(A,r)+' '+pick(B,r);prez.x=x;
 $('#prezout').innerHTML='<p class="fun-prez">'+esc(x)+'</p><p class="small mut">Tak ti budou říkat na závodech, '+esc(prez.n)+'.</p><div class="row"><button data-fun="prezalt">🔄 Jiná</button><button data-fun="prezcopy">📋 Kopírovat</button></div>';play('ding')}
async function prezCopy(b){try{await navigator.clipboard.writeText(prez.x+' (SDH Krásná)');b.textContent='✓ Zkopírováno'}catch{b.textContent=prez.x}}

// ---------- ✍️ popisek na Instagram (ve stylu příspěvků @sdh_krasna) ----------
const NUMK=['0️⃣','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣'];
const numEmoji=n=>n===10?'🔟':String(n).split('').map(c=>NUMK[+c]||c).join('');
const igT=v=>String(v==null?'':v).trim().replace(/[.,]/g,':');
const evKey=r=>r.date+'|'+String(r.name||'').trim().toLowerCase();
const LGS={'MSL':'MSL','BLHPS':'BL','VSP':'VSP','Netradiční liga':'Netradička','Pohárová soutěž':'Pohárovka'};
const RKE={1:'🥇',2:'🥈',3:'🥉',4:'🥔'};
const CATL={muzi:'Muži',dorost:'Dorost',zeny:'Ženy'};
const ddmm=d=>{const [y,m,dd]=String(d).split('-');return (+dd)+'.'+(+m)+'.'+y};
const numOf=v=>parseFloat(String(v==null?'':v).replace(',','.'));
// pořadí soutěže v sezóně: víc kategorií na stejné soutěži je jedna soutěž, tréninky se nepočítají
function seasonNo(r){const y=r.date.slice(0,4),ks=[];for(const x of races()){if(!x.date.startsWith(y))continue;const k=evKey(x);if(!ks.includes(k))ks.push(k)}return Math.max(1,ks.indexOf(evKey(r))+1)}
let cap=null;
// smolný pokus: platný útok, ale zapsaná chyba, nebo o víc než 2 s horší než medián sezóny v kategorii (bez netradičních soutěží)
function isSmula(r){
 if(r.np||!counted(r))return false;
 if(Array.isArray(r.error)?r.error.length:String(r.error||'').trim())return true;
 if(r.league==='Netradiční liga')return false;
 const c=catOf(r),ts=ranAll().filter(x=>counted(x)&&catOf(x)===c&&x.league!=='Netradiční liga'&&x.date.slice(0,4)===r.date.slice(0,4)).map(time).sort((a,b)=>a-b);
 return ts.length>=4&&time(r)>ts[Math.floor(ts.length/2)]+2;
}
const capKind=recs=>recs.some(medal)?'bedna':recs.some(isPB)?'osobak':recs.every(y=>y.np)?'np':recs.some(isSmula)?'smula':'obecne';
// náhodný výběr, který se neopakuje: posledních 60 použitých vět si web pamatuje v prohlížeči
const capRecent=()=>{try{const a=JSON.parse(store.get('caprecent')||'[]');return Array.isArray(a)?a:[]}catch{return[]}};
function capPick(pool,cur){const rec=capRecent(),fresh=pool.filter(l=>l!==cur&&!rec.includes(l)),from=fresh.length?fresh:pool.filter(l=>l!==cur);return from.length?from[Math.floor(Math.random()*from.length)]:(pool[0]||'')}
function capUse(...ls){const rec=capRecent().filter(x=>!ls.includes(x));for(const l of ls)if(l)rec.unshift(l);store.set('caprecent',JSON.stringify(rec.slice(0,60)))}
function capText(){
 const {r,recs}=cap,one=recs.length===1,x=recs[0],L=y=>igT(y.left),P=y=>igT(y.right);
 const head=numEmoji(cap.n)+' '+(recs.some(y=>y.daytime==='noční')?'Noční ':'')+(LGS[r.league]?LGS[r.league]+' ':'')+String(r.name).trim()+' - '+ddmm(r.date)+(one&&RKE[+x.rank]?' '+RKE[+x.rank]:'');
 let body;
 if(one){
  body=x.np&&!L(x)&&!P(x)?'NP':'L: '+(L(x)||'NP')+'\nP: '+(P(x)||'NP')+(x.np&&L(x)&&P(x)?'\nNP':'');
  if(+x.rank)body+='\n'+(+x.rank)+'. místo';
 }else body=recs.map(y=>{const a=numOf(y.left),b=numOf(y.right),ok=!y.np&&Number.isFinite(a)&&Number.isFinite(b);
  return (CATL[catOf(y)]||catOf(y))+' - '+(ok?igT(a>=b?y.left:y.right)+' ('+igT(a>=b?y.right:y.left)+')':'NP')+(+y.rank?' - '+(+y.rank)+'. místo'+(RKE[+y.rank]?' '+RKE[+y.rank]:''):'')}).join('\n');
 const tags=T('popisek','hashtagy');
 return head+'\n\n'+body+(cap.line?'\n\n'+cap.line:'')+(cap.sm&&cap.smLine?'\n\n'+cap.smLine:'')+(cap.h&&tags?'\n\n'+tags:'');
}
function openCap(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;armed=false;
 const recs=races().filter(x=>evKey(x)===evKey(r)&&ran(x));
 cap={id,r,recs:recs.length?recs:[r],n:seasonNo(r),h:true,sm:false};cap.kind=capKind(cap.recs);cap.line=capPick(T('popisek',cap.kind),'');cap.smLine=capPick(T('popisek','smrcek'),'');
 dlg('<h2>✍️ Popisek na Instagram</h2><p class="small mut">Web text složil z výsledku ve stylu vašich příspěvků. Před kopírováním ho můžeš upravit.</p>'+
  '<div class="fun-capopts"><label>Pořadí v sezóně<input id="capn" type="number" min="1" max="199" inputmode="numeric" value="'+cap.n+'"></label><label class="fun-chk"><input type="checkbox" id="caph" checked> Hashtagy</label><label class="fun-chk"><input type="checkbox" id="capsm"> 🌲 Hláška Smrčka</label></div>'+
  '<label>Text popisku<textarea id="capt" rows="11"></textarea></label><p id="capmsg" class="small" role="status"></p>'+
  '<div class="row"><button class="pri" data-fun="igcopy">📋 Kopírovat</button><button data-fun="igdice">🎲 Jiná věta</button><button data-fun="igback">← Zpět na závod</button><button data-close>Zavřít</button></div>'+
  (admin()?'<p class="small"><button class="small" data-fun="edit" data-k="popisek">⚙️ Věty a hashtagy</button></p>':''));
 $('#capt').value=capText();
 $('#capn').oninput=e=>{const v=parseInt(e.target.value,10);if(v>=1&&v<=199){cap.n=v;$('#capt').value=capText()}};
 $('#caph').onchange=e=>{cap.h=e.target.checked;$('#capt').value=capText()};
 $('#capsm').onchange=e=>{cap.sm=e.target.checked;$('#capt').value=capText()};
}
function capDice(){if(!cap||!$('#capt'))return;cap.line=capPick(T('popisek',cap.kind),cap.line);if(cap.sm)cap.smLine=capPick(T('popisek','smrcek'),cap.smLine);$('#capt').value=capText()}
async function capCopy(b){const t=$('#capt');if(!t)return;capUse(cap.line,cap.sm?cap.smLine:'');try{await navigator.clipboard.writeText(t.value);b.textContent='✓ Zkopírováno';$('#capmsg').textContent='Teď to vlož do popisku příspěvku na Instagramu.'}catch{t.focus();t.select();$('#capmsg').textContent='Text je označený, zkopíruj ho ručně.'}}

// ---------- 🎆 novoročenka PF ----------
const pfYear=()=>{const y=+today.slice(0,4),m=+today.slice(5,7);return m>=10?y+1:y};
let pfImg=null,pfSrc='',pfWish=-1;
function pfStats(){const y=String(pfYear()-1),rs=yearRaces(y),ev=new Set(rs.map(evKey)).size,bed=rs.filter(medal).length,best=rs.filter(counted).map(time);
 return ev?'Sezóna '+y+': '+ev+' '+(ev===1?'soutěž':ev<5?'soutěže':'soutěží')+(bed?' · '+bed+'× bedna':'')+(best.length?' · nejrychleji '+fmt(Math.min(...best))+' s':''):''}
function openPF(){
 const pool=memePool(),Y=pfYear();
 dlg('<h2>🎆 PF '+Y+'</h2><div class="row"><button class="pri" data-fun="pfdice">🎲 Hodit kostkou</button><button class="small" data-fun="pftext">🎲 Jiné přání</button><button class="small" data-fun="pfphoto">🎲 Jiná fotka</button></div>'+
  '<canvas id="pfcv" width="1080" height="1920" style="width:100%;max-width:300px;display:block;margin:12px auto;border-radius:8px;background:#1c1f1a" role="img" aria-label="Náhled novoročenky"></canvas><p id="pfmsg" class="small mut" role="status"></p>'+
  moveUi('pfz','pfzr')+'<label>Přání<input id="pfw" maxlength="120"></label><label class="fun-chk"><input type="checkbox" id="pfs" checked> Čísla ze sezóny '+(Y-1)+'</label>'+
  '<details><summary class="small">🖼️ Vybrat fotku sám ('+pool.length+')</summary><div class="fun-pics fun-pscroll">'+pool.map((p,i)=>'<button data-fun="pfpic" data-src="'+esc(p.src)+'" aria-label="Fotka '+(i+1)+'"><img src="'+esc(p.th)+'" alt="" loading="lazy"></button>').join('')+'</div><label>Vlastní fotka z mobilu<input type="file" accept="image/*" id="pffile"></label></details>'+
  '<div class="row">'+(downloads?'<button class="pri" data-fun="pfdl">⬇️ Stáhnout</button>':'')+'<button data-fun="pfshare">📤 Sdílet</button><button data-close>Zavřít</button></div>'+
  (admin()?'<p class="small"><button class="small" data-fun="edit" data-k="pf">⚙️ Texty přání</button></p>':''));
 pfImg=null;pfSrc='';
 $('#pfw').oninput=drawPF;posReset(pPos,'pfz');photoMove($('#pfcv'),pPos,drawPF,'pfz','pfzr');$('#pfs').onchange=drawPF;
 $('#pffile').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{pfImg=i;pfSrc='';posReset(pPos,'pfz');drawPF()};i.src=URL.createObjectURL(f)};
 pfDice('both');
}
function pfDice(what){
 if(!$('#pfcv'))return;
 if(what!=='text'){const pool=memePool();if(pool.length){let p=pick(pool,Math.random);for(let k=0;k<6&&pool.length>1&&p.src===pfSrc;k++)p=pick(pool,Math.random);pfPic(p.src)}else $('#pfmsg').textContent='Zatím tu nejsou žádné fotky. Nahraj vlastní z mobilu.'}
 if(what!=='photo'){const L=T('pf','prani');let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===pfWish)i=(i+1)%L.length;pfWish=i;$('#pfw').value=String(L[i]||'').replace(/\{rok\}/gi,pfYear())}
 drawPF();
}
function pfPic(src){pfSrc=src;$('#pfmsg').textContent='Načítám fotku…';const i=new Image();if(!String(src).startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>{if(pfSrc!==src)return;pfImg=i;posReset(pPos,'pfz');$('#pfmsg').textContent='';drawPF()};i.onerror=()=>{$('#pfmsg').textContent='Tuhle fotku se nepodařilo načíst, hoď kostkou znovu.'};i.src=src}
function drawPF(){
 const cv=$('#pfcv');if(!cv)return;const g=cv.getContext('2d'),W=1080,H=1920,Y=String(pfYear()),O=350;
 g.fillStyle='#1c1f1a';g.fillRect(0,0,W,H);
 if(pfImg)coverDraw(g,pfImg,W,H,pPos)
 let gr=g.createLinearGradient(0,0,0,640);gr.addColorStop(0,'rgba(0,0,0,.65)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,640);
 gr=g.createLinearGradient(0,H-1010,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.4,'rgba(0,0,0,.72)');gr.addColorStop(1,'rgba(0,0,0,.92)');g.fillStyle=gr;g.fillRect(0,H-1010,W,1010);
 // ohňostroj nahoře
 const r=rng('pf'+Y);g.save();g.lineCap='round';
 for(let s=0;s<4;s++){const cx=110+r()*860,cy=230+r()*220,R=45+r()*55;g.strokeStyle=['#ffd21f','#ffffff','#ff8a3d','#ffd21f'][s];g.lineWidth=6;
  for(let a=0;a<14;a++){const t=a/14*Math.PI*2+r()*.2;g.beginPath();g.moveTo(cx+Math.cos(t)*R*.3,cy+Math.sin(t)*R*.3);g.lineTo(cx+Math.cos(t)*R,cy+Math.sin(t)*R);g.stroke()}}
 g.restore();
 g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
 g.font='900 230px Impact,"Arial Black",system-ui,sans-serif';g.lineWidth=14;g.strokeStyle='rgba(0,0,0,.55)';g.fillStyle='#ffd21f';
 g.strokeText('PF '+Y,W/2,985+O);g.fillText('PF '+Y,W/2,985+O);
 const wish=String($('#pfw')?.value||'').replace(/\s+/g,' ').trim(),max=W-120;g.font='700 54px system-ui,sans-serif';g.fillStyle='#fff';
 const ls=[];let cur='';for(const w of wish.split(' ').filter(Boolean)){const x=cur?cur+' '+w:w;if(!cur||g.measureText(x).width<=max)cur=x;else{ls.push(cur);cur=w}}if(cur)ls.push(cur);
 ls.slice(0,3).forEach((l,i)=>g.fillText(l,W/2,1068+O+i*62));
 g.font='800 42px system-ui,sans-serif';g.fillStyle='#ffd21f';g.fillText('SDH KRÁSNÁ',W/2,1268+O);
 if($('#pfs')?.checked){const st=pfStats();if(st){g.font='600 30px system-ui,sans-serif';g.fillStyle='rgba(255,255,255,.85)';g.fillText(st,W/2,1316+O)}}
}
async function pfOut(kind){
 const cv=$('#pfcv');if(!cv)return;try{const sh=await shareImage(cv,'pf-'+pfYear()+'-sdh-krasna.png',$('#pfmsg'));if(kind==='share'&&sh.canShare)return sh.share();return sh.download()}catch{$('#pfmsg').textContent='Tuhle fotku nejde uložit (je z jiného webu). Nahraj vlastní.'}
}

// ---------- 🧱 zeď hlášek (tabulky hlasky a hlasky_srdce, schvaluje správce) ----------
let zed=null,zedHearts={},zedAdm=false,zedLoading=false;
async function loadZed(){
 if(zed!==null||!sb)return;zed=[];zedLoading=true;
 try{const [a,b]=await Promise.all([sb.from('hlasky').select('id,text,kdo,kdy,schvaleno,created_at').order('created_at',{ascending:false}).limit(500),sb.from('hlasky_srdce').select('hlaska').limit(10000)]);
  if(a.error)throw a.error;zed=a.data||[];zedHearts={};for(const h of (b&&b.data)||[])zedHearts[h.hlaska]=(zedHearts[h.hlaska]||0)+1}catch{zed=[]}
 zedLoading=false;render();
}
function ensureZed(){const a=admin();if(zed===null||a!==zedAdm){zedAdm=a;zed=null;loadZed()}}
const zedWho=q=>[q.kdo,q.kdy].filter(Boolean).join(', ');
function zedItem(q){
 const mine=!!store.get('srdce_'+q.id),n=zedHearts[q.id]||0;
 return '<figure class="fun-q"><blockquote>„'+esc(q.text)+'“</blockquote>'+(zedWho(q)?'<figcaption>— '+esc(zedWho(q))+'</figcaption>':'')+'<div class="fun-qact">'+
  (q.schvaleno?'<button class="small fun-heart" data-fun="zheart" data-id="'+esc(q.id)+'" aria-pressed="'+mine+'" aria-label="Srdíčko, zatím '+n+'">'+(mine?'❤️':'🤍')+' '+n+'</button>':'<button class="small pri" data-fun="zok" data-id="'+esc(q.id)+'">✅ Schválit</button>')+
  (admin()?'<button class="small" data-fun="zedit" data-id="'+esc(q.id)+'">✏️ Upravit</button><button class="small" data-fun="zdel" data-id="'+esc(q.id)+'">🗑️ Smazat</button>':'')+'</div></figure>';
}
function zedSection(){
 ensureZed();
 const all=zed||[],ok=all.filter(q=>q.schvaleno).sort((a,b)=>(zedHearts[b.id]||0)-(zedHearts[a.id]||0)||String(b.created_at).localeCompare(String(a.created_at))),wait=all.filter(q=>!q.schvaleno);
 return section('🧱 '+esc(T('zed','nadpis'))+editBtn('zed'),'<p class="small mut">'+esc(T('zed','popis'))+'</p><div class="row"><button class="pri" data-fun="zadd">'+esc(T('zed','tlacitko'))+'</button></div>'+
  (admin()&&wait.length?'<h3>Čeká na schválení ('+wait.length+')</h3><div class="fun-wall">'+wait.map(zedItem).join('')+'</div><h3>Na zdi</h3>':'')+
  (zedLoading?'<p class="small mut">Načítám hlášky…</p>':ok.length?'<div class="fun-wall">'+ok.map(zedItem).join('')+'</div>':'<p class="small mut">Zatím tu nic není. Přidej první hlášku!</p>'));
}
function zedDay(){
 ensureZed();const ok=(zed||[]).filter(q=>q.schvaleno).sort((a,b)=>String(a.id).localeCompare(String(b.id)));if(!ok.length)return '';
 const q=ok[Math.floor(rng('zed'+today)()*ok.length)];
 return '<section class="card fun-qday"><h2>🧱 Hláška dne</h2><blockquote>„'+esc(q.text)+'“</blockquote>'+(zedWho(q)?'<p class="small mut">— '+esc(zedWho(q))+'</p>':'')+(on('zed')?'<button class="small" data-fun="tozed">Celá zeď hlášek ↓</button>':'')+'</section>';
}
function openZedAdd(){
 const names=crew().map(m=>m.name).filter(Boolean),adm=admin();armed=false;
 dlg('<h2>🧱 '+esc(T('zed','tlacitko'))+'</h2><form id="zf"><label>Hláška<textarea name="t" rows="3" maxlength="300" required></textarea></label>'+
  '<label>Kdo to řekl<input name="k" maxlength="40" list="zkdo" placeholder="nepovinné"><datalist id="zkdo">'+names.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist></label>'+
  '<label>Kdy a kde<input name="w" maxlength="60" placeholder="např. Košatka 2026"></label>'+
  '<p class="small mut">'+(adm?'Jako správce ji přidáš rovnou na zeď.':'Hláška se na zdi objeví, až ji schválí správce.')+'</p>'+
  '<div class="row"><button class="pri">'+(adm?'Přidat na zeď':'Poslat ke schválení')+'</button><button type="button" data-close>Zavřít</button></div><p id="zmsg" role="status" class="small"></p></form>');
 $('#zf').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.pri'),cl=v=>String(v||'').replace(/\s+/g,' ').trim(),t=cl(f.t.value);
  if(t.length<3){$('#zmsg').textContent='Hláška je moc krátká.';return}
  if(!sb){$('#zmsg').textContent='Ukládání teď nejde, zkus to později.';return}
  b.disabled=true;$('#zmsg').textContent='Ukládám…';
  try{const {error}=await sb.from('hlasky').insert({text:t.slice(0,300),kdo:cl(f.k.value).slice(0,40),kdy:cl(f.w.value).slice(0,60),schvaleno:adm});if(error)throw error;
   f.reset();b.disabled=false;$('#zmsg').textContent=adm?'Hotovo, hláška je na zdi.':'Díky! Hláška čeká na schválení.';zed=null;render()}
  catch{b.disabled=false;$('#zmsg').textContent='Uložení se nepovedlo. Zkus to znovu.'}};
}
async function zedHeart(id,b){
 if(store.get('srdce_'+id)||!sb)return;store.set('srdce_'+id,'1');zedHearts[id]=(zedHearts[id]||0)+1;
 b.textContent='❤️ '+zedHearts[id];b.setAttribute('aria-pressed','true');play('ding');
 try{const {error}=await sb.from('hlasky_srdce').insert({hlaska:id});if(error)throw error}
 catch{zedHearts[id]=Math.max(0,zedHearts[id]-1);store.set('srdce_'+id,'');b.textContent='🤍 '+zedHearts[id];b.setAttribute('aria-pressed','false')}
}
async function zedApprove(id,b){if(!admin())return;b.disabled=true;try{const {error}=await sb.from('hlasky').update({schvaleno:true}).eq('id',id);if(error)throw error;zed=null;render()}catch{b.disabled=false;b.textContent='Nepovedlo se'}}
function openZedEdit(id){
 if(!admin())return;const q=(zed||[]).find(x=>String(x.id)===String(id));if(!q)return;const names=crew().map(m=>m.name).filter(Boolean);armed=false;
 dlg('<h2>✏️ Upravit hlášku</h2><form id="zef"><label>Hláška<textarea name="t" rows="3" maxlength="300" required>'+esc(q.text)+'</textarea></label>'+
  '<label>Kdo to řekl<input name="k" maxlength="40" list="zkdo2" value="'+esc(q.kdo||'')+'" placeholder="nepovinné"><datalist id="zkdo2">'+names.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist></label>'+
  '<label>Kdy a kde<input name="w" maxlength="60" value="'+esc(q.kdy||'')+'" placeholder="např. Košatka 2026"></label>'+
  '<label class="npl"><input type="checkbox" name="ok"'+(q.schvaleno?' checked':'')+'> Je na zdi (schválená)</label>'+
  '<div class="row"><button class="pri">Uložit</button><button type="button" data-close>Zavřít</button></div><p id="zmsg" role="status" class="small"></p></form>');
 $('#zef').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.pri'),cl=v=>String(v||'').replace(/\s+/g,' ').trim(),t=cl(f.t.value);
  if(t.length<3){$('#zmsg').textContent='Hláška je moc krátká.';return}
  b.disabled=true;$('#zmsg').textContent='Ukládám…';
  try{const {data:rows,error}=await sb.from('hlasky').update({text:t.slice(0,300),kdo:cl(f.k.value).slice(0,40),kdy:cl(f.w.value).slice(0,60),schvaleno:f.ok.checked}).eq('id',q.id).select('id');if(error)throw error;if(!rows||!rows.length)throw 0;
   zed=null;$('#dlg').close();render()}catch{b.disabled=false;$('#zmsg').textContent='Uložení se nepovedlo. Zkus to znovu.'}};
}
async function zedDelete(id,b){
 if(!admin())return;if(armed!=='zdel'+id){armed='zdel'+id;b.textContent='🗑️ Opravdu smazat?';return}
 armed=false;b.disabled=true;try{const {error}=await sb.from('hlasky').delete().eq('id',id);if(error)throw error;zed=null;render()}catch{b.disabled=false;b.textContent='Nepovedlo se'}
}

// ---------- ✏️ úpravy textů (správce může změnit všechno v Zábavě, uloženo v nastaveni/zabava) ----------
const HRA_V=['Reakce jako strojník po třech kafích. Bereme tě do týmu! 🔥','Na startu bys neudělal ostudu. 💪','Dobrý fanoušek, ale strojník zatím ne. 😄','Než zareaguješ, je útok dávno hotový. 🐌'];
const MEM_V=['Paměť jako kronikář sboru! 📚','Slušné, ale kronika by se zlobila. 😄','Asi jsi u toho nebyl, co? 🙈'];
const MEME_T=[['Když strojník řekne','„To dáme pod 16“'],['Když zazní výstřel','a savice ještě nejsou spojené'],['Já po závodě','když zjistím, že párky došly'],['Trenér: „Dneska jen lehce“','Taky trenér: „Ještě deset útoků“'],
 ['Nikdo:','Koš po závodě: „Já to měl v kádi dřív“'],['Rozhodčí: „NP“','My: „Ale vždyť to bylo krásný“'],['Plán: osobák','Realita: spojka'],['Sezóna začíná','Mašina: „Dneska ne“'],['5 dní tréninku','na 16 sekund slávy'],
 ['Když prší','a my stejně běžíme'],['{jmeno} na základně','vs. {jmeno} na zábavě'],['Když {jmeno} říká','„Dneska nepiju“'],['Takhle vypadá člověk,','který právě smotal béčka'],['Já: „Jen mrknu na výsledky“','O 3 hodiny později: analyzuju setiny'],
 ['Levý proud: trefil','Pravý proud: taky, ale sousedům'],['Všichni v 5 ráno: spí','Hasiči v 5 ráno: jedem na závod'],['Dres před útokem: čistý','Dres po útoku: zelený'],['Když spojka drží','Zázrak se stal'],['Těším se na závod','jak malej na Vánoce'],
 ['Když nám fandí celá vesnice','Tlak? Jaký tlak?'],['Máma: „Zase mokrý?“','Já: „Ale měli jsme bednu!“'],['Když hecuješ celý autobus','a pak usneš první'],['Když {jmeno} poprvé trefí terč','a už to nikdy nepřestane připomínat'],['Kdo jede s námi?','Jedeeem! 🚒'],
 ['Když mašina naskočí','na první zatažení'],['Rozhodčí: „Připravte se“','Moje srdce: 180 tepů'],['Já v pondělí: „Tento týden zdravě“','Já v sobotu na závodech: třetí párek'],['Když koš vytáhne savice z kádě','a půlka kádě jde s ním'],['Nikdo:','Strojník v 6 ráno: „Ještě jednou zkusím plyn“'],['Když béčko letí','a ty letíš za ním'],['Plán na neděli: odpočinek','Realita: sušení hadic na plotě'],['Když zazní „Na základnu!“','a ty ještě dojídáš párek'],['Oba proudaři po útoku:','„Já trefil první“'],['Když soupeř zaběhne 15,8','My: „Tak to dáme taky… příští rok“'],['Když rozdělovač otevře','přesně ve chvíli, kdy má'],['Fanoušci na tribuně','vs. fanoušci u výčepu'],['Když zjistíš, že dres','je pořád mokrý z minulého závodu'],['Hasičská zábava:','začíná ve 20:00, končí v pondělí'],['Když {jmeno} řekne','„Kluci, já to dneska cítím“'],['{jmeno} na tréninku','vs. {jmeno} na závodě'],['Když se mašina zadrhne','a celá tribuna ztichne'],['Těch 16 sekund, kdy jsme','nejlepší tým na světě'],['Trenér: „Ještě jeden“','Už pošesté'],['Moje pozice v útoku','Moje pozice po útoku: ležím'],['Když najdeš spojku,','kterou jsme hledali celou sezónu'],['Startér zvedá pistoli','Celý tým přestává dýchat'],['Když nás vyhlásí na bedně','a nikdo nemá připravenou řeč'],['Kalendář: volný víkend','Beskydská liga: ne'],['Mám rád dva druhy sobot:','závodní a ještě závodnější'],['Když {jmeno} přijede na závod první','a už rozdává rady'],['Když hecujeme tak nahlas,','že rozhodčí zapomene, co chtěl říct'],['Když ti někdo řekne „jen klid“','16 sekund před startem'],['Když voda konečně doteče','a terč už dávno spadl… u soupeřů'],['Krásná na startu','Soupeři: „Ty jo, to jsou oni“'],
 ['{soutez}: {umisteni}','Ale pivo bylo na prvním místě'],['Čas {cas} v soutěži {soutez}','Rozhodčí: „To se nepočítá, ale gratulujeme“'],['{tym} na startu','Soupeři: „To jsou oni…“'],['Strojník po soutěži {soutez}:','„Příště to dáme pod {cas}“'],['{umisteni} na {soutez}','Trenér: „Dobré, ale ještě deset útoků“'],['Koš po soutěži {soutez}:','„Savice jsem měl v kádi dřív“'],['Proudaři po soutěži {soutez}','„Terč? Trefili jsme i ten sousední“'],['Savice po soutěži {soutez}','Mokré až do pondělí'],['{tym} po závodě','vs. {tym} u výčepu'],['{jmeno} po {soutez}:','„Čas {cas}? To byla rozcvička“'],
 ['Když si řekneme, že dneska','konečně zaběhneme čistý útok #Závody'],
 ['Když soupeř udělá chybu','a my uděláme ještě větší #Závody'],
 ['Příprava na startu: 10 minut','Samotný útok: 16 sekund #Závody'],
 ['Když se všechno povede','a stejně jsme o setinu druzí #Závody'],
 ['Když běžíš svůj životní útok','a časomíra ukáže NP #Závody'],
 ['Když rozhodčí zvedne červený praporek','a ty víš, že je konec #Závody'],
 ['Když se po útoku otočíš','a vidíš, že béčko leží všude jinde #Závody'],
 ['Když slyšíš čas soupeře','a okamžitě přepočítáváš taktiku #Závody'],
 ['Když se konečně povede sestřik','a nikdo neví, jak se to stalo #Závody'],
 ['Když přijedeš na závody s ambicemi','a odjíždíš se zkušenostmi #Závody'],
 ['Když máš všechno perfektně připravené','kromě jedné maličkosti #Závody'],
 ['Když se celý tým shodne','že tohle byl určitě osobák #Závody'],
 ['Když se na výsledkové tabuli objeví naše jméno','a všichni hledají čas #Závody'],
 ['Když máš po útoku pocit,','že jsi běžel olympiádu #Závody'],
 ['Když se soupeř ptá na náš čas','a ty radši mlčíš #Závody'],
 ['Když strojník řekne „Mám to pod kontrolou“','a mašina má vlastní názor #Strojník'],
 ['Strojník před závodem','vs. strojník po prvním nepovedeném pokusu #Strojník'],
 ['Když mašina chytne na první','a strojník získá sebevědomí na celý týden #Strojník'],
 ['Když všichni čekají na vodu','a strojník čeká na zázrak #Strojník'],
 ['Když se mašina rozhodne','že dneska bude mít volno #Strojník'],
 ['Když někdo sáhne strojníkovi','na nastavení mašiny #Strojník'],
 ['Strojník: „Ještě trochu přidám“','Celý tým: „NE!“ #Strojník'],
 ['Když mašina běží krásně','ale nikdo neví proč #Strojník'],
 ['Když se po závodě ptají na čas','a strojník odpovídá na otázky o tlaku #Strojník'],
 ['Když strojník slyší cizí mašinu','a automaticky hodnotí její zvuk #Strojník'],
 ['Když se mašina po zimě poprvé nastartuje','a všichni čekají na nejlepší zprávu roku #Strojník'],
 ['Když někdo řekne, že PS12 je jednoduchá','Strojník: „Tak si to zkus“ #Strojník'],
 ['Když savice konečně sednou','a ty víš, že máš splněno'],
 ['Když hledáš koš','a on je celou dobu pod autem'],
 ['Když se savice rozhodnou','že dneska spolupracovat nebudou'],
 ['Když košák řekne „Mám!“','a ty vidíš úplně něco jiného'],
 ['Když spojíš savice','a zjistíš, že jsi zapomněl něco důležitého'],
 ['Když béčka leží přesně tam,','kde je nikdo nečekal'],
 ['Když někdo šlápne na tvoji hadici','a ty už víš, že bude veselo'],
 ['Když po závodě uklízíš základnu','a nacházíš cizí půlspojky'],
 ['Když se savice zamotají','ještě před odchodem na základnu'],
 ['Když všichni běží dopředu','a ty se pereš se savicemi'],
 ['Když konečně vytáhneš koš','a zjistíš, že závod ještě nekončí'],
 ['Když ti někdo řekne,','že savice jsou lehká pozice'],
 ['Když trenér řekne, že dneska končíme','a někdo navrhne ještě jeden pokus #Tým'],
 ['Když {jmeno} přijde na trénink','a první otázka je: „Co dneska běžíme?“ #Tým'],
 ['Když {jmeno} udělá chybu','ale vysvětluje, proč to vlastně nebyla jeho chyba #Tým'],
 ['Když se tým hádá o chybu','a každý má úplně jinou verzi #Tým'],
 ['Když {jmeno} řekne „Já za to nemůžu“','a všichni se otočí jeho směrem #Tým'],
 ['Když se domluvíme na srazu v 8:00','a první člověk přijede v 8:17 #Tým'],
 ['Když {jmeno} řekne, že dneska nepřijde','a pak ho vidíš na závodech #Tým'],
 ['Když někdo řekne „To bylo naposledy“','a za minutu běžíme znovu #Tým'],
 ['Když se po tréninku rozloučíme','a ještě hodinu stojíme na parkovišti #Tým'],
 ['Když {jmeno} začne vyprávět','svůj nejlepší útok z roku 2019 #Tým'],
 ['Když se tým rozhodne změnit sestavu','pět minut před závodem #Tým'],
 ['Když každý ví, jak to mělo být','ale nikdo neví, jak to udělat #Tým'],
 ['Když se zeptáš, kdo bere hadice','a všichni najednou telefonují #Tým'],
 ['Když {jmeno} přijde s novým nápadem','a trenér už tuší problém #Tým'],
 ['Když překonáme osobák','a hned chceme další půlsekundu dolů #Závody'],
 ['Když jsme první v kategorii','a stejně řešíme, co mohlo být rychlejší #Závody'],
 ['Když soupeř překoná rekord','a my už plánujeme odvetu #Závody'],
 ['Když zjistíš, že nás dělila jedna setina','od životního výsledku #Závody'],
 ['Když se podíváš na průběžné pořadí ligy','a začneš počítat body #Závody'],
 ['Když se řekne „dneska jedeme na pohodu“','a skončíme na bedně #Závody'],
 ['Když se nám podaří porazit favorita','a nikdo tomu nemůže uvěřit #Závody'],
 ['Když celý rok trénuješ','a rozhodne jediná chyba #Závody'],
 ['Když vidíš naše jméno na prvním místě','a kontroluješ, jestli čteš správný řádek #Závody'],
 ['Když se blíží konec sezóny','a každý bod najednou znamená všechno #Závody'],
 ['Když jedeš na závody','a vracíš se až po vyhlášení tomboly #Mimo závody'],
 ['Když máš v autě víc hasičského vybavení','než osobních věcí #Mimo závody'],
 ['Když se tě někdo zeptá na víkendové plány','a ty automaticky odpovíš podle kalendáře soutěží #Mimo závody'],
 ['Když v pondělí vyprávíš v práci','jak se vám povedl sobotní útok #Mimo závody'],
 ['Když se řekne hasičská zábava','a celý tým už ví, co bude následovat #Mimo závody'],
 ['Když jedeš domů ze závodů','a v kufru máš půlku kádě #Mimo závody'],
 ['Když rodiče zjistí,','že další víkend zase nejsi doma #Mimo závody'],
 ['Když máš volný víkend','ale stejně jedeš fandit ostatním #Mimo závody'],
 ['Když někdo řekne „Hasiči mají klidné víkendy“','a ty se začneš smát #Mimo závody'],
 ['Když v neděli ráno hledáš','kde jsi nechal druhou botu #Mimo závody'],
 ['Když se po sezóně těšíš na odpočinek','a už plánuješ zimní přípravu #Mimo závody'],
 ['Když přijedeš na závody','a zjistíš, že jsi zapomněl závodní dres #Závody'],
 ['Když soupeř hlásí NP','a ty si uvědomíš, že ještě běžíš #Závody'],
 ['Když se jdeš podívat na trať','a už potřetí slyšíš „poslední příprava“ #Závody'],
 ['Když máš první startovní číslo','a ještě ani nevíš, kde je záchod #Závody'],
 ['Když čekáš na svůj pokus','déle než trvá cesta na závody #Závody'],
 ['Když se pořadatel zeptá, jestli jste připravení','a půlka týmu ještě hledá vybavení #Závody'],
 ['Když zjistíš, že jste na startu','o dvě místa dřív, než jste měli být #Závody'],
 ['Když se ti zdá, že trať je rovná','dokud na ni nemusíš běžet #Závody'],
 ['Když celý tým sleduje časomíru','a ty radši sleduješ reakce ostatních #Závody'],
 ['Když se po závodě dozvíš,','že jste měli nejlepší čas dne, ale NP #Závody'],
 ['Když se jdeš podívat na konkurenci','a vrátíš se s novou motivací i komplexem #Závody'],
 ['Když pořadatel oznámí změnu pořadí','a celý harmonogram jde do háje #Závody'],
 ['Když někdo řekne, že hadice jsou všechny stejné','a ty víš, že to není pravda #Savice'],
 ['Když hledáš jednu půlspojku','a najdeš všechno kromě ní #Savice'],
 ['Když po závodě zjistíš,','že sis celou dobu nesl cizí vybavení #Savice'],
 ['Když se zeptáš, kdo kontroloval materiál','a nastane absolutní ticho #Savice'],
 ['Když máš všechno připravené','ale chybí ti klíčová součástka #Savice'],
 ['Když někdo položí hadice na zem','přesně do největšího bláta #Savice'],
 ['Když se po sezóně otevře sklad','a nikdo neví, co komu patří #Savice'],
 ['Když si myslíš, že máš všechno sbalené','a pak najdeš tři hadice na základně #Savice'],
 ['Když se někdo zeptá, proč máme tolik spojek','Protože nikdy nevíš! #Savice'],
 ['Když hadice po usušení konečně zmizí z plotu','a za dva dny tam visí další #Savice'],
 ['Když {jmeno} řekne, že má všechno sbalené','a zapomene nejdůležitější věc #Tým'],
 ['Když {jmeno} vysvětluje taktiku','a sám ji nikdy neběžel #Tým'],
 ['Když se zeptáš, kdo udělá rozcvičku','a všichni začnou kontrolovat telefon #Tým'],
 ['Když {jmeno} přijde s návrhem na změnu sestavy','a ostatní už tuší, že se bude hádat #Tým'],
 ['Když jeden člen týmu řekne „Mám hlad“','a dalších šest okamžitě souhlasí #Tým'],
 ['Když se všichni shodnou na jednom řešení','a za minutu má každý jiné #Tým'],
 ['Když {jmeno} začne počítat setiny','a zbytek týmu už chce jet domů #Tým'],
 ['Když se tým fotí po závodě','a vždycky někdo zavře oči #Tým'],
 ['Když se zeptáš {jmeno}, jaký byl útok','a dostaneš dvacetiminutovou analýzu #Tým'],
 ['Když někdo řekne „Já vás dneska potáhnu“','a pak běží nejpomaleji #Tým'],
 ['Když se řeší, kdo bude řídit','a všichni najednou mají důležitý důvod nepít kafe #Tým'],
 ['Když se tým konečně domluví','a trenér přijde s úplně jiným plánem #Tým'],
 ['Když zjistíš, že soupeř má o bod víc','a do konce ligy zbývají dvě soutěže #Závody'],
 ['Když si před závodem říkáš, že body nejsou důležité','a po závodě kontroluješ tabulku každých pět minut #Závody'],
 ['Když se počítají celkové výsledky','a ty už potřebuješ kalkulačku #Závody'],
 ['Když jeden závod rozhoduje o celé sezóně','Žádný tlak! #Závody'],
 ['Když se podíváš na konkurenci','a zjistíš, že nikdo nemá v plánu odpočívat #Závody'],
 ['Když se konečně dostaneš před soupeře','a on tě na další soutěži zase předběhne #Závody'],
 ['Když se blíží vyhlášení ligy','a všichni dělají, že jsou úplně v klidu #Závody'],
 ['Když získáš body, které jsi vůbec nečekal','a najednou počítáš cestu na bednu #Závody'],
 ['Když se řekne Krásná','a soupeři začnou kontrolovat výsledky z minulé sezóny #Tým'],
 ['Když jede Krásná na závody','a autobus má vlastní harmonogram #Tým'],
 ['Když Smrček vidí naši přípravu','a radši si nasadí helmu #Tým'],
 ['Když Krásná zaběhne osobák','Smrček: „Já jsem vám to říkal!“ #Tým'],
 ['Když se někdo zeptá, jestli letos pojedeme všechny soutěže','Kalendář: „Držte mi šišku.“ #Tým'],
 ['Když se v Krásné řekne trénink','a všichni vědí, že domů se brzo nejde #Tým'],
 ['Když Smrček kontroluje vybavení','a zjistí, že zase chybí spojka #Tým'],
 ['Když soupeři slyší, že přijela Krásná','a začnou se ptát na startovní pořadí #Tým'],
 ['Když se v Krásné podaří čistý útok','To chce minimálně společnou fotku! #Tým'],
 ['Když strojník slyší „Přidej!“','a už dávno jede na maximum #Strojník'],
 ['Strojník: „Mašina je zahřátá“','Mašina: „Já o tom nevím“ #Strojník'],
 ['Když se někdo zeptá na tlak','Strojník začne přednášku #Strojník'],
 ['Když strojník dostane novou mašinu','a první týden s ní i spí #Strojník'],
 ['Když se mašina chová jinak než včera','Začíná detektivní vyšetřování #Strojník'],
 ['Když strojník řekne „To je dobrý“','Nikdo tomu nevěří #Strojník'],
 ['Když se po útoku všichni otočí na strojníka','a čekají vysvětlení #Strojník'],
 ['Když někdo řekne „Zkus to bez plynu“','Strojník: „Tak určitě“ #Strojník'],
 ['Když strojník slyší cizí PS12','Okamžitě hodnotí její zvuk #Strojník'],
 ['Když se mašina podaří nastartovat','Strojník má Vánoce #Strojník'],
 ['Když si myslíš, že máš savice správně','a zjistíš, že jsi je otočil #Savice'],
 ['Když všichni čekají na start','a ty ještě kontroluješ spojky #Savice'],
 ['Když někdo řekne „Savice už jsou hotové“','A ty vidíš úplný opak #Savice'],
 ['Když se savice rozhodnou','že budou mít vlastní trasu #Savice'],
 ['Když konečně všechno spojíš','a trenér řekne „Ještě jednou“ #Savice'],
 ['Když po závodě smotáváš savice','a někdo ti do toho začne mluvit #Savice'],
 ['Když se snažíš být rychlý','ale savice mají jiné plány #Savice'],
 ['Když někdo zapomene zkontrolovat spojku','a ty už tušíš problém #Savice'],
 ['Když savice konečně sedí na první pokus','Zapište datum do kroniky #Savice'],
 ['Když se tě někdo zeptá, co děláš','„Zase zachraňuju savice“ #Savice'],
 ['Když košák řekne „Mám ho“','ale koš je pořád na zemi #Koš'],
 ['Když koš konečně dopadne do vody','a všichni slaví předčasně #Koš'],
 ['Když se po útoku podíváš na koš','a zjistíš, že má za sebou těžký život #Koš'],
 ['Když košák slyší „Rychleji!“','a zapomene, kam vlastně běží #Koš'],
 ['Když se koš rozhodne zůstat na břehu','Závod právě nabral nový směr #Koš'],
 ['Když košák dokončí svůj úkol','a zbytek týmu teprve začíná #Koš'],
 ['Když někdo odnese koš na špatnou stranu','a nikdo si toho nevšimne #Koš'],
 ['Když košák po závodě tvrdí','že všechno bylo podle plánu #Koš'],
 ['Když se košák podívá na káď','a už ví, že bude mokrý #Koš'],
 ['Když košák dostane pochvalu','a připomíná to celý zbytek sezóny #Koš'],
 ['Když proudař vidí terč','a zapomene na všechno kolem #Proudaři'],
 ['Levý proud: „Mám!“','Pravý proud: „Já taky, ale kde?“ #Proudaři'],
 ['Když proudař čeká na vodu','a přemýšlí o smyslu života #Proudaři'],
 ['Když se terč konečně sklopí','Proudař právě zažil vrchol sezóny #Proudaři'],
 ['Když jeden proudař sestříkne','a druhý ještě hledá terč #Proudaři'],
 ['Když proudař řekne „Bylo to čistý“','Videozáznam má jiný názor #Proudaři'],
 ['Když se proudnice rozhodne','že dneska nebude spolupracovat #Proudaři'],
 ['Když se po útoku oba proudaři hádají','kdo sestříkl první #Proudaři'],
 ['Když voda konečně dorazí','a proudař už má dávno hotovo #Proudaři'],
 ['Když proudař po závodě kontroluje čas','a hledá těch ztracených 0,2 sekundy #Proudaři'],
 ['Trenér: „Dneska žádný stres“','Trenér pět minut před startem: „HLAVNĚ TO NEPOKAZTE!“ #Trenér'],
 ['Když trenér sleduje útok','a už ví, co bude po něm #Trenér'],
 ['Když trenér řekne „Tohle si rozebereme“','Nikdo se už netěší #Trenér'],
 ['Trenér po osobáku','„Hezký, ale máme tam rezervy“ #Trenér'],
 ['Když trenér sleduje soupeře','a zapisuje si každou maličkost #Trenér'],
 ['Trenér: „Věřím vám“','Tým: „To je možná ten problém“ #Trenér'],
 ['Když trenér vysvětluje taktiku','a všichni přikyvují, ale nikdo neposlouchá #Trenér'],
 ['Když trenér řekne „Poslední pokus“','Tým ví, že jich bude ještě pět #Trenér'],
 ['Když trenér po závodě začne počítat setiny','a nikdo ho nedokáže zastavit #Trenér'],
 ['Když trenér řekne „Příště to bude lepší“','a ty víš, že příště je zítra #Trenér'],
 ['Když přijedeš na závody','a zjistíš, že konkurence nezahálela #Závody'],
 ['Když se podíváš na startovní listinu','a vidíš samé známé soupeře #Závody'],
 ['Když časomíra ukáže osobák','a ty kontroluješ, jestli je správně zapojená #Závody'],
 ['Když máš nejlepší čas sezóny','a skončíš čtvrtý #Závody'],
 ['Když se blíží vyhlášení','a ty už víš, že budeš nervózní #Závody'],
 ['Když soupeř zaběhne krásný čas','a ty mu musíš pogratulovat #Závody'],
 ['Když se jede poslední závod ligy','a najednou záleží na každé setině #Závody'],
 ['Když se na výsledcích objeví tvoje jméno','a ty okamžitě hledáš umístění #Závody'],
 ['Když se jede na cizí trať','a každý metr je překvapení #Závody'],
 ['Když celý tým čeká na vyhlášení','a pořadatel si dává načas #Závody'],
 ['Když se povede útok na první pokus','a nikdo tomu nechce věřit #Závody'],
 ['Když jedeš domů s pohárem','a už přemýšlíš o dalším závodě #Závody'],
 ['Když {jmeno} řekne „Já to mám“','A ostatní začnou být nervózní #Tým'],
 ['Když se zeptáš {jmeno} na jeho čas','a začne vyprávět o podmínkách na trati #Tým'],
 ['Když {jmeno} přijde pozdě','ale má připravenou výmluvu na celou sezónu #Tým'],
 ['Když se tým domluví na společné fotce','a každý se dívá jinam #Tým'],
 ['Když jeden člen řekne „Mám nápad“','Zbytek týmu: „Radši ne“ #Tým'],
 ['Když se po útoku hledá viník','a všichni ukazují na někoho jiného #Tým'],
 ['Když {jmeno} začne radit ostatním','ale vlastní pokus radši nekomentuje #Tým'],
 ['Když tým vyhraje','Všichni nejlepší kamarádi #Tým'],
 ['Když tým prohraje','Porada svolána okamžitě #Tým'],
 ['Když se někdo zeptá, kdo bere pohár','a všichni se začnou hlásit #Tým'],
 ['Když {jmeno} řekne „Já jsem připravený“','Zbytek týmu ještě hledá boty #Tým'],
 ['Když se po závodě řeší sestava','a každý má vlastního favorita #Tým'],
 ['Když se tě někdo zeptá na koníčky','„Požární sport a čekání na další závod“ #Mimo závody'],
 ['Když máš celý víkend volno','a nevíš, co s tolika volným časem #Mimo závody'],
 ['Když v práci řekneš, že jsi unavený','„Zase jste měli závody?“ #Mimo závody'],
 ['Když se v kalendáři objeví volná sobota','a ty už hledáš nějakou soutěž #Mimo závody'],
 ['Když si koupíš nové boty','a první otázka je, jestli se hodí na útok #Mimo závody'],
 ['Když se tě někdo zeptá, kam jedeš na dovolenou','„Záleží na termínech ligy“ #Mimo závody'],
 ['Když v pondělí ráno přijdeš do práce','a všichni chtějí slyšet výsledky #Mimo závody'],
 ['Když doma sušíš další várku hadic','a rodina už ani nepokládá otázky #Mimo závody'],
 ['Když máš na telefonu víc fotek ze závodů','než normálních fotek #Mimo závody'],
 ['Když skončí sezóna','a ty najednou nevíš, co dělat v sobotu #Mimo závody'],
 ['Když se řekne „Dáme jen jedno“','a všichni vědí, že to není pravda #Mimo závody'],
 ['Když se po hasičské zábavě probudíš','a musíš zjistit, co se vlastně stalo #Mimo závody']];
const DEF={
 uvod:{nadpis:'Zábava',popis:'Hry, kvízy a hasičské hovadiny. 🚒'},
 hra:{nadpis:'Jsi rychlejší než náš útok?',popis:'Reakční hra: po výstřelu co nejrychleji ťukni.',tlacitko:'Hrát',verdikty:HRA_V},
 kviz:{nadpis:'Hasičský kvíz',popis:'10 otázek o požárním útoku a o našem týmu.',tlacitko:'Spustit kvíz',otazky:QUIZ_GEN,hodnosti:RANKS},
 post:{nadpis:'Který post jsi ty?',popis:'Pár otázek a zjistíš, kam bys patřil v útoku.',tlacitko:'Zjistit',otazky:PQ,popisy:Object.entries(PDESC)},
 pamet:{nadpis:'Pamatuješ si?',popis:'Ukážeme čas, ty hádáš závod.',tlacitko:'Hrát',verdikty:MEM_V},
 kolo:{nadpis:'Kolo štěstí',popis:'Kdo řídí, kdo veze pivo, kdo myje savice?',tlacitko:'Roztočit',ukoly:TASKS,jmena:[]},
 memy:{nadpis:'Generátor memů',popis:'Hoď kostkou a máš náhodnou fotku s textem. Obojí si můžeš změnit.',tlacitko:'🎲 Vytvořit mem',texty:MEME_T},
 zvuky:{nadpis:'Zvukovka',jedem:'Jedeeeem!'},
 show:{nadpis:'Show',trailer:TRAILER},
 karticky:{nadpis:'Hasičské kartičky',popis:'Klikni na kartičku a stáhni si ji do stories.',staty:['Rychlost','Spolehlivost','Zkušenost','Hrdinství'],vzacnosti:['Legendární','Epická','Vzácná'],vysvetleni:'Hodnoty počítá web ze statistik: rychlost z průměrného času, spolehlivost z platných pokusů, zkušenost ze startů, hrdinství z odznaků a beden.',pata:'{starty} startů · {bedny}× bedna · {odznaky} odznaků'},
 pivo:{nadpis:'Pivní dluh',piva:1},
 statistiky:{nadpis:'Vtipné statistiky',parky:2,hadice:120,voda:500},
 hanba:{nadpis:'Síň hanby',vymluvy:EXCUSES},
 horoskop:{nadpis:'Hasičský horoskop',uvody:HORO.open,vety:Object.entries(HORO.msg).flatMap(([p,l])=>l.map(v=>[p,v])),predmety:HORO.lucky},
 slovnik:{nadpis:'Hasičský slovníček',pojmy:SLOVNIK},
 maskot:{hlasky:QUIPS,narozeniny:'Všechno nejlepší, {jmeno}! 🎂 Dneska fandím jen tobě.',vanoce:'Veselé Vánoce a hodně osobáků! 🎄',zima:'Brr, zimní příprava! Kdo dneska běhá? ❄️',silvestr:'Šťastný nový rok! Ať padají terče i rekordy! 🎆',leto:'Sezóna v plném proudu! 😎',dyne:'Bubu! Strašidelně rychlý útok! 🎃'},
 bingo:{nadpis:'Bingo závodního dne',popis:'Kartička s věcmi, které se na závodech stanou vždycky. Odškrtávej a vyhraj.',tlacitko:'Hrát bingo',pole:BINGO},
 bitva:{nadpis:'Kartičková bitva',popis:'Tvoje kartička proti Smrčkovi. Vyber vlastnost, vyšší číslo bere bod.',tlacitko:'Do bitvy'},
 terc:{nadpis:'Sestřel terč',popis:'Drž prst na displeji, miř a stříkej, dokud terč nespadne.',tlacitko:'Hrát'},
 savice:{nadpis:'Spoj savice',popis:'Ťukej na spojky od 1 do 8 co nejrychleji. Chyba = +1 s.',tlacitko:'Hrát'},
 proudy:{nadpis:'Dva proudy',popis:'Dvěma prsty stříkej na levý i pravý terč zároveň. Kdo sestřelí oba nejrychleji?',tlacitko:'Hrát',navod:'Levá polovina hřiště je levý proud, pravá pravý. Na mobilu stříkej dvěma prsty naráz, na počítači myší střídavě.',verdikty:['Proudaři jako z extraligy! 🏆','Oba terče dole, paráda. 👍','Chce to víc mířit. 🎯','Terče se smějou. Zkus to znovu! 😅']},
 becka:{nadpis:'Natáhni béčka',popis:'Ťukni ve chvíli, kdy je kotouč hadice u spojky. Čtyři béčka, co nejrychleji.',tlacitko:'Hrát',navod:'Hadice se rozvíjí sem a tam. Ťukni na Spoj! (nebo mezerník), když je kotouč v zeleném poli. Vedle = +0,8 s. Úplně uprostřed = ⭐.',verdikty:['Béčkař jako z učebnice! 🏆','Spojky drží, voda jede. 👍','Pár spojek ujelo. 🔗','Béčka jsou všude, jen ne spojená. 😅']},
 strojnik:{nadpis:'Strojník',popis:'Drž plyn, hlídej tlak v zeleném poli a naplň nádrž co nejdřív. Přetáhneš to a praskne hadice!',tlacitko:'Hrát',navod:'Drž tlačítko Plyn (nebo mezerník). Voda teče naplno, jen když je ručička v zeleném poli. V červeném hrozí prasklá hadice (+3 s).',verdikty:['Strojník jako z extraligy! 🏆','Mašina vrní spokojeně. 👍','Chce to ještě cit v noze. 🦶','Mašina se dusí, zkus to znovu. 😅']},
 sestav:{nadpis:'Sestav útok',popis:'Rozestav posty na správná místa na trati co nejrychleji. Špatně = +2 s.',tlacitko:'Hrát',navod:'Ťukni na post a pak na místo na trati (nebo ho tam přetáhni). Špatné místo = +2 s.',verdikty:['Velitel jako vyšitý! 🎖️','Útok stojí, můžeme na start. 👍','Chvíli jsme hledali, kdo kde běhá. 🤔','Tohle by na startu neprošlo. 😅']},
 kos:{nadpis:'Hoď koš do kádě',popis:'Káď jezdí sem a tam a ty musíš ve správnou chvíli pustit koš. Pět zásahů co nejrychleji.',tlacitko:'Hrát',navod:'Ťukni na Pusť koš! (nebo mezerník), když bude káď pod košem. Koš chvíli padá, tak miř trochu dopředu. Vedle = +1 s. S každým zásahem je káď menší a rychlejší.',verdikty:['Koš jako z učebnice! 🏆','Dobrá práce, savice můžou jet. 👍','Káď ti trochu utíkala. 😅','Příště radši podej lano. 🤦']},
 nabirani:{nadpis:'Nabírání vody',popis:'Nakláněj telefon a drž koš pod vlnou, ať nepřisaje vzduch. Kdo naplní nádrž nejrychleji?',tlacitko:'Hrát',navod:'Voda v kádi se houpe. Nakláněj telefon doleva a doprava (nebo koš táhni prstem, na počítači myší či šipkami) a drž ho tam, kde je hladina nejvýš. Když koš vykoukne, saje vzduch a voda utíká.',verdikty:['Mašina jede naplno! 🏆','Dobře nabráno. 👍','Mašina párkrát zakašlala. 😅','Víc vzduchu než vody. 💨']},
 utok:{nadpis:'Celý útok',popis:'Koš, savice, stroj, béčka, rozdělovač a proud. Všechno za sebou, jeden výsledný čas.',tlacitko:'Na start',navod:'Šest her za sebou a časy se sčítají. Mezi posty čas neběží, takže se klidně nadechni. Když dáš u některého postu Znovu, přičte se 5 s.',verdikty:['Tohle je na bednu! 🏆','Pěkný útok. 👍','Slušné, ale rezervy tu jsou. 😅','Hlavně že jsme doběhli. 🙈']},
 rozdelovac:{nadpis:'Rozdělovač',popis:'Středovou páčkou upusť vzduch z hadic. Moc brzo zůstane vzduch, moc pozdě uteče voda.',tlacitko:'Hrát',navod:'Až k rozdělovači dorazí vzduch, otevři středovou páčku: táhni ji prstem nahoru, nebo na ni ťukni. Jakmile dorazí voda, hned ji zavři. Jde to i tlačítkem nebo mezerníkem.',verdikty:['Přesně! Rozdělovač jako hodinky. 💯','Zavřel jsi moc brzo, v hadicích zůstal vzduch. 💨','Upustil jsi moc vody, proudy zpomalily. 💦','Neupustil jsi vůbec, vzduch šel do proudů. 😱','Vzduch i voda… to chce ještě trénink. 🤦']},
 komentator:{nadpis:'Komentátor',popis:'Vyber závod a nech si ho okomentovat jako v rádiu.',tlacitko:'Spustit komentář',
  uvody:['Dobrý den, vítám vás u rozhlasového přenosu z místa {misto}!','Hlásíme se živě z místa {misto}, kde je atmosféra hustá jako pěna z proudnice.','A je to tady, sportovní přátelé! {misto}, {datum}.','Sportu zdar a hasičům zvlášť! Vysíláme z místa {misto}.'],
  zavery:['Od kádě se loučí váš komentátor. Sportu zdar!','To je pro dnešek vše, předávám slovo párkům.','Konec přenosu, jdeme sušit hadice.','Přepínám zpět do studia. A do hospody.']},
 vestirna:{nadpis:'Zeptej se Smrčka',popis:'Polož otázku a Smrček odpoví. Vždycky pravdivě. Skoro.',tlacitko:'Zeptat se',odpovedi:ODPOVEDI},
 prezdivka:{nadpis:'Hasičská přezdívka',popis:'Napiš jméno a zjisti, jak ti budou říkat na závodech.',tlacitko:'Vymyslet',prvni:PREZ1,druha:PREZ2},
 popisek:{hashtagy:'#sdhkrasna #pozarnisport #pozarniutok #hasici',
  bedna:['Bedna je bedna! 💪','Na bedně je nejlepší výhled. 🏆','Kdo nefandil, ať lituje. 🥳','Takhle se to dělá! 🔥','Medaile do sbírky, párek do žaludku. 🌭','Bedna nám sluší! 🏆','Dneska jsme nenechali nikoho na pochybách. 😎','Dřina se vyplatila! 💪','Pohár má nového majitele! 🏆','Tohle se bude dobře vyprávět! 🔥','Když tým šlape, výsledky se dostaví. 🤝','Dneska jsme si pro to prostě došli. 🥇','Nejen účast, ale i úspěch! 🚀','Výsledek, který zahřeje u srdce. ❤️','Medailová radost, která neomrzí! 🥇','Stupně vítězů mají zase naši stopu! 👣','Dneska jsme byli ve správný čas na správném místě! ⏱️','Domů vezeme víc než jen vzpomínky! 🏆','Týmová práce přináší sladké ovoce! 🍎','Třikrát hurá, jednou bedna! 🎉'],
  osobak:['Osobák! Tohle se slaví. 🔥','Nový osobák, staré nohy. 💪','Rychleji to ještě nešlo. Zatím. 🚀','Časomíra se divila. ⏱️','Tabulky se budou přepisovat! 📈','Dneska jsme posunuli vlastní hranice! 🔥','Osobák padl, radost zůstává! 🏆','Tohle jsme si chtěli zaběhnout! 💪','Časomíra dneska nestíhala. ⏱️','Nový rekord, nová motivace! 🚀','Každá desetina se počítá! ⚡','Tohle má pořádné grády! 🔥','Starý rekord právě dostal padáka! 😂','Dneska jsme překvapili i sami sebe! 😎','Rychleji už to chtělo jen raketový pohon! 🚀','Čísla mluví za nás! 📊','Osobák je doma, oslava může začít! 🎉','Další hranice pokořena! 💪','Časomíra má co zapisovat! 📝','Trénink přináší výsledky! 🔥'],
  np:['Když se nedaří, tak se nedaří… 🫠','Příště to bude lepší. 💪','I smrk někdy shodí šišku. 🌲','Aspoň ty záběry jsou pěkné. 📸','Hlavu vzhůru, jede se dál. 🚒','Dneska nám štěstíčko nepřálo. 🍀','Voda tekla, body nikoliv. 💦','Dneska jsme si vybrali soutěžní smůlu. 🥲','Výsledek nevyšel, nálada musí zůstat! 💪','I mistr tesař se někdy utne. 🪚','Dneska bez bodů, ale s novou zkušeností. 📚','Hadice měly vlastní plány. 🐍','Dnešní pokus raději archivujeme. 📦','Smrček dneska raději mlčí. 🌲','Ani les neroste každý den rovně. 🌲','Dneska to nebyla naše disciplína. 😅','Někdy je potřeba začít znovu! 🔄','Tohle si raději necháme pro sebe. 🤫','Body zůstaly na trati, my jedeme dál! 🚒','Dneska nám to trochu proteklo mezi prsty. 💦','Ne každý den je posvícení! 🕯️','Důležité je zvednout hlavu a pokračovat! 💪','Dnešní pokus měl vlastní scénář. 🎬','Soutěžní smůla si dnes vybrala nás. 🥲','Příště jim to ukážeme! 🔥'],
  smula:['Dneska to nebylo úplně podle plánu. 😅','Víme, kde máme přidat! 💪','Čas není všechno, ale příště bude lepší! ⏱️','Dneska jsme si nechali rezervu na příště. 😂','Trénink dělá mistra. Tak znovu! 🔥','Papírově to vypadalo lépe. 📄','Dneska to prostě nesedlo. 🤷','Každý pokus nás posouvá dál! 🚀','Chybami se člověk učí. My dneska studovali hodně! 📚','Příště už bez překvapení! 😎','Výsledek nebyl podle představ, ale jedeme dál! 🚒','Někdy se prostě všechno nepotká. 🍀'],
  smrcek:['Smrček hlásí: dneska to pěkně rostlo! 🌲','Kořeny drží, tým taky! 💪','Já jsem v klidu, já mám kořeny. 🌲','Šišky létaly, body přibývaly! 🌰','Smrček fandil, vy jste makali! 📣','Lesní podmínky splněny! 🌲','Dneska jsem málem spadl ze stromu! 😂','Když hoří soutěžní atmosféra, jsem ve svém živlu! 🔥','Smrček má radost, šišky slaví! 🌰','I smrček někdy potřebuje zalít. 💦','Z lesa rovnou na bednu! 🏆','Smrček všechno viděl. A raději mlčí. 🤫','Dneska nám to rostlo jako z vody! 🌱','Šiška dolů, pohár nahoru! 🏆','Smrček doporučuje: příště ještě rychleji! 🚀','Lesní hlídka dneska nezklamala! 🌲','Smrček drží palce, i když nemá ruce! 😂','Když se daří hasičům, roste i smrček! 🌱','Dneska se v lese slaví! 🎉','Smrček už chystá místo na další pohár! 🏆'],
  obecne:['Jedeme dál! 🚒','Díky všem, co fandili! 💛','Příště zase o kus rychleji. ⏱️','Útok hotový, jde se na párek. 🌭','Sportu zdar a hasičům zvlášť! 💦','Hadice sbalené, úsměvy nasazené! 😁','Důležité je se zúčastnit… ale vyhrát je lepší! 🏆','Hasičský sport, naše druhá rodina! ❤️','Pot, voda a pořádná dávka adrenalinu! 💦','Soutěž skončila, vzpomínky zůstávají! 📸','Každá soutěž píše svůj příběh. 📖','Výsledky jsou výsledky, zážitky jsou zážitky! 🤝','Kdo neběžel, nepochopí! 🏃','Další víkend, další hasičská mise! 🚒','Jednou nahoře, jednou dole. Hlavně spolu! ❤️','Dneska jsme zase nechali kus sebe na základně! 🔥','Hasičský sport nás prostě baví! 🚒','Další kilometry, další zážitky! 🛣️','Parta, která drží při sobě! 🤝','Bez týmu by to nešlo! ❤️','Víkend podle našeho gusta! 😎','Voda, hadice a dobrá nálada! 💦','A zase o jednu soutěž zkušenější! 📚','Soutěžní den za námi, sezóna před námi! 🏁','Hasičský víkend se vydařil! 🚒','Děkujeme všem, kteří nám drželi palce! ❤️','Díky pořadatelům za povedenou soutěž! 🤝','Děkujeme fanouškům za podporu! 📣','Bez vás by to nebylo ono! ❤️','Díky všem týmům za skvělou konkurenci! 🚒','Další soutěž úspěšně za námi! 🏁','Děkujeme za skvělou atmosféru! 🎉','Vidíme se na další soutěži! 👋','Dneska končíme, příště pokračujeme! 🔥','Na viděnou na další základně! 🚒','Díky všem, kteří byli u toho! 📸','Společně za dalšími zážitky! 🤝','Jedeme dál, sezóna nekončí! 💪','Těšíme se na další hasičské dobrodružství! 🚒']},
 pf:{nadpis:'Novoročenka PF',popis:'Týmová novoročenka s fotkou a přáním. Stáhni ji a pošli dál.',tlacitko:'Vytvořit PF',
  prani:['Ať v roce {rok} padají terče i osobáky!','Hodně vody v kádi a žádné NP!','Ať spojky drží a mašina naskočí na první zatažení.','Do roku {rok} pevné spoje a rychlé nohy!','Ať je v roce {rok} víc beden než výmluv.','Šťastný nový rok a sezónu bez NP!','Ať vám voda teče a štěstí přeje.','Víc vody, míň šišek. Šťastný rok {rok}!']},
 zed:{nadpis:'Zeď hlášek',popis:'Slavné věty ze závodů, tréninků a výletů. Dej srdíčko té nejlepší, nebo přidej vlastní.',tlacitko:'➕ Přidat hlášku'},
 vyzva:{text:'Myslím, že Krásná {kde} dá pod 16! 🚒 Tipni si taky, jestli to trefíš líp než já:'}
};
const H3=['nadpis','Nadpis','text'],HD=['popis','Popis','text'],HB=['tlacitko','Text tlačítka','text'];
const ED={
 uvod:['Úvod stránky Zábava',[H3,['popis','Popis pod nadpisem','text']]],
 hra:['⏱️ Reakční hra',[H3,HD,HB,['verdikty','Hodnocení po hře','lines','4 řádky: od nejrychlejšího (pod 230 ms) po nejpomalejšího (nad 360 ms).']]],
 kviz:['🧯 Hasičský kvíz',[H3,HD,HB,['otazky','Obecné otázky','quiz','Každá otázka na jeden řádek: otázka | správná odpověď | špatná | špatná | špatná. Otázky o vašich výsledcích skládá web sám ze statistik.'],['hodnosti','Hodnosti podle skóre','lines','5 řádků: od nejlepšího skóre po nejhorší.']]],
 post:['🧑‍🚒 Který post jsi ty?',[H3,HD,HB,['otazky','Otázky','blocks','Otázka na první řádek, pod ní odpovědi ve tvaru: odpověď | post. Otázky odděl prázdným řádkem.'],['popisy','Popisy postů (výsledek)','pairs','post | popis, každý post na nový řádek.']]],
 pamet:['🧠 Pamatuješ si?',[H3,HD,HB,['verdikty','Hodnocení','lines','3 řádky: 4–5 správně, 2–3 správně, 0–1 správně.']]],
 kolo:['🎰 Kolo štěstí',[H3,HD,HB,['ukoly','Co se losuje','lines','Každá otázka na nový řádek.'],['jmena','Jména na kole','lines','Každé jméno na nový řádek. Když necháš prázdné, použije se aktuální sestava.']]],
 memy:['📸 Generátor memů',[H3,HD,HB,['texty','Texty memů','pairs','text nahoře | text dole, každý mem na nový řádek. Proměnné: {jmeno} náhodný člen sestavy, {tym} název týmu, {cas}, {soutez} a {umisteni} z poslední odběhnuté soutěže. Na konec dolního textu můžeš přidat #Kategorie (Strojník, Savice, Koš, Proudaři, Trenér, Závody, Tým, Mimo závody), jinak ji web odhadne podle textu.']]],
 zvuky:['🔊 Zvukovka',[H3,['jedem','Co zakřičí tlačítko 📣','text']]],
 show:['🎬 Show',[H3,['trailer','Titulky traileru','lines','Každý titulek na nový řádek. Web doplní {rok} sezónu, {zavody} počet závodů, {osobak} nejlepší čas, {bedny} počet beden a {dalsi} příští sezónu. Řádek jen s číslem je odpočet.']]],
 karticky:['🃏 Hasičské kartičky',[H3,HD,['staty','Názvy vlastností','lines','4 řádky: rychlost, spolehlivost, zkušenost, hrdinství. Hodnoty u jednotlivých členů upravíš na jejich kartičce (✏️ Upravit kartičku).'],['vzacnosti','Názvy vzácnosti','lines','3 řádky: nejlepší dva, další tři, ostatní.'],['vysvetleni','Text pod kartičkou','area'],['pata','Spodní řádek kartičky','text','Za {starty}, {bedny} a {odznaky} dosadí web čísla.']]],
 pivo:['🍺 Pivní dluh',[H3,['piva','Kolik piv za jednu chybu','num']]],
 statistiky:['📊 Vtipné statistiky',[H3,['parky','Párků na závodníka a závod','num'],['hadice','Metrů hadic na jeden útok','num'],['voda','Litrů vody na jeden útok','num']]],
 hanba:['🐌 Síň hanby a výmluvy u NP',[H3,['vymluvy','Výmluvy','lines','Každá výmluva na nový řádek. Ukazují se taky v detailu závodu s NP.']]],
 horoskop:['📅 Hasičský horoskop',[H3,['uvody','Úvodní věty (co dělají hvězdy)','lines'],['vety','Předpovědi pro posty','pairs','post | věta, každá na nový řádek. Post napiš stejně jako v týmu (Koš, Savice, Stroj, Béčka, Rozdělovač, Levý proud, Pravý proud).'],['predmety','Šťastné předměty','lines']]],
 slovnik:['📖 Hasičský slovníček',[H3,['pojmy','Pojmy','pairs','pojem | vysvětlení, každý na nový řádek.']]],
 maskot:['🌲 Maskot Smrček',[['hlasky','Hlášky po kliknutí na Smrčka','lines','Každá hláška na nový řádek.'],['narozeniny','Přání k narozeninám','text','Za {jmeno} dosadí web přezdívku oslavence.'],['vanoce','Bublina o Vánocích (1.–26. 12.)','text'],['silvestr','Bublina na Silvestra a Nový rok','text'],['zima','Bublina v zimě','text'],['leto','Bublina v létě','text'],['dyne','Bublina kolem Halloweenu','text']]],
 bingo:['🏁 Bingo závodního dne',[H3,HD,HB,['pole','Políčka bingo kartičky','lines','Každé políčko na nový řádek. Kartička jich má 16, web je vybírá náhodně. Napiš aspoň 16.']]],
 bitva:['⚔️ Kartičková bitva',[H3,HD,HB]],
 terc:['🎯 Sestřel terč',[H3,HD,HB]],
 savice:['🔗 Spoj savice',[H3,HD,HB]],
 proudy:['💦 Dva proudy',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 6 s, pod 9 s, pod 14 s, pomaleji.']]],
 becka:['🧵 Natáhni béčka',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 5 s, pod 7 s, pod 10 s, pomaleji.']]],
 strojnik:['🚒 Strojník',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 9 s, pod 12 s, pod 16 s, pomaleji.']]],
 sestav:['🧩 Sestav útok',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 8 s, pod 14 s, pod 25 s, pomaleji.']]],
 kos:['🧺 Hoď koš do kádě',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 7 s, pod 9,5 s, pod 14 s, pomaleji.']]],
 nabirani:['🌊 Nabírání vody',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','4 řádky: pod 10 s, pod 13,5 s, pod 20 s, pomaleji.']]],
 utok:['🏁 Celý útok',[H3,HD,HB,['navod','Návod před startem','area'],['verdikty','Hodnocení','lines','4 řádky: pod 40 s, pod 52 s, pod 70 s, pomaleji.']]],
 rozdelovac:['🔧 Rozdělovač',[H3,HD,HB,['navod','Návod ve hře','area'],['verdikty','Hodnocení','lines','5 řádků: přesně, moc brzo (zůstal vzduch), moc vody, vůbec neupustil, obojí špatně.']]],
 komentator:['📻 Komentátor',[H3,HD,HB,['uvody','Úvodní věty','lines','Za {misto} dosadí web místo závodu, za {kde} místo i s předložkou (např. „v Morávce“), za {datum} datum.'],['zavery','Závěrečné věty','lines']]],
 vestirna:['🎱 Zeptej se Smrčka',[H3,HD,HB,['odpovedi','Odpovědi','lines','Každá odpověď na nový řádek.']]],
 prezdivka:['🏷️ Hasičská přezdívka',[H3,HD,HB,['prvni','První část přezdívky','lines','Třeba Kapitán, Turbo, Baron…'],['druha','Druhá část přezdívky','lines','Třeba Savice, Béčko, Ventil…']]],
 popisek:['✍️ Popisek na Instagram',[['hashtagy','Hashtagy na konec','text','V okně popisku jdou vypnout zaškrtávátkem.'],['bedna','Věty po bedně (1.–3. místo)','lines','Každá věta na nový řádek.'],['osobak','Věty po osobáku','lines'],['np','Věty po NP','lines'],['smula','Věty po smolném pokusu','lines','Platný útok s chybou, nebo o víc než 2 s pomalejší než obvyklý čas sezóny.'],['obecne','Ostatní věty a poděkování','lines'],['smrcek','Speciální hlášky Smrčka','lines','Přidají se, když v okně popisku zaškrtneš Hláška Smrčka.']]],
 pf:['🎆 Generátor PF',[H3,HD,HB,['prani','Přání','lines','Každé přání na nový řádek. Za {rok} dosadí web nový rok.']]],
 zed:['🧱 Zeď hlášek',[H3,HD,HB]],
 vyzva:['📣 Vyzvi kamaráda (Tipovačka)',[['text','Text výzvy','area','Za {kde} dosadí web místo i s předložkou (např. „v Morávce“), za {zavod} jen název závodu.']]]
};
const cfgDoc=()=>{const d={...data.nastaveni.find(x=>x.id==='zabava')};delete d.id;return d};
function T(s,k){
 const d=DEF[s][k],c=cfgDoc()[s],v=c&&c[k];if(v==null)return d;
 if(typeof d==='number'){const n=Number(v);return Number.isFinite(n)&&n>=0?n:d}
 if(Array.isArray(d))return Array.isArray(v)&&(v.length||k==='jmena')?v:d;
 return String(v).trim()?String(v):d;
}
const editBtn=k=>admin()?' <button class="fun-edit" data-fun="edit" data-k="'+k+'" aria-label="Upravit texty: '+esc(ED[k][0])+'">✏️</button>':'';
const toText=(t,v)=>t==='lines'?v.join('\n'):t==='pairs'?v.map(p=>p[0]+' | '+p[1]).join('\n'):t==='quiz'?v.map(q=>[q.q,q.a,...q.o.filter(o=>o!==q.a)].join(' | ')).join('\n'):t==='blocks'?v.map(([q,a])=>q+'\n'+a.map(([x,p])=>x+' | '+p).join('\n')).join('\n\n'):String(v);
function parseField(t,raw,label){
 const L=x=>String(x).replace(/\s+/g,' ').trim().slice(0,300),err=m=>{throw new Error(label+': '+m)};
 const lines=String(raw).split('\n').map(L).filter(Boolean).slice(0,300);
 const split=l=>{const p=l.split('|').map(x=>x.trim());if(p.length<2||!p[0]||!p[1])err('na řádku „'+l.slice(0,50)+'“ chybí znak | nebo text na jedné straně.');return p};
 if(t==='text'||t==='area')return L(raw);
 if(t==='num'){const n=Number(String(raw).trim().replace(',','.'));if(String(raw).trim()===''||!Number.isFinite(n)||n<0||n>100000)err('napiš číslo od 0 do 100 000.');return n}
 if(t==='lines')return lines;
 if(t==='pairs')return lines.map(l=>{const p=split(l);return [p[0],p.slice(1).join(' | ')]});
 if(t==='quiz')return lines.map(l=>{const p=split(l).filter(Boolean);if(p.length<3)err('u otázky „'+p[0].slice(0,50)+'“ chybí aspoň jedna špatná odpověď.');return {q:p[0],a:p[1],o:[...new Set(p.slice(1))].slice(0,4)}});
 if(t==='blocks')return String(raw).split(/\n\s*\n/).map(b=>b.split('\n').map(L).filter(Boolean)).filter(b=>b.length).slice(0,20).map(b=>{if(b.length<3)err('otázka „'+b[0].slice(0,50)+'“ potřebuje aspoň 2 odpovědi.');return [b[0],b.slice(1,7).map(l=>{const p=split(l);return [p[0],p[1]]})]});
 return L(raw);
}
async function saveCfg(s,o){
 const c=cfgDoc();
 if(o){const diff={};for(const [k,v] of Object.entries(o))if(JSON.stringify(v)!==JSON.stringify(DEF[s][k]))diff[k]=v;if(Object.keys(diff).length)c[s]=diff;else delete c[s]}else delete c[s];
 await db.doc('nastaveni/zabava').set(c);
}
function openEdit(s){
 if(!admin()||!ED[s])return;const [name,fields]=ED[s];armed=false;
 dlg('<h2>✏️ '+esc(name)+'</h2><form id="fedit">'+fields.map(([k,l,t,h])=>{const v=toText(t,T(s,k));
   const wide=t!=='text'&&t!=='num'?' class="full"':'';
   return '<label'+wide+'>'+esc(l)+(t==='text'?'<input name="'+k+'" maxlength="300" value="'+esc(v)+'">':t==='num'?'<input name="'+k+'" inputmode="decimal" value="'+esc(String(v).replace('.',','))+'">':'<textarea name="'+k+'" rows="'+(t==='area'?3:Math.min(14,Math.max(4,v.split('\n').length+1)))+'" style="width:100%">'+esc(v)+'</textarea>')+'</label>'+(h?'<p class="small mut fun-hint full">'+esc(h)+'</p>':'')}).join('')+
  '<div class="row full"><button class="pri">Uložit</button>'+(cfgDoc()[s]?'<button type="button" data-fun="ereset" data-k="'+s+'">↩️ Vrátit původní</button>':'')+'<button type="button" data-close>Zavřít</button></div><p id="ferr" role="alert" class="small full"></p></form>'+(s==='memy'?memManager():''));
 $('#fedit').onsubmit=async e=>{e.preventDefault();const f=e.target,btn=f.querySelector('.pri'),o={};
  try{for(const [k,l,t] of fields)o[k]=parseField(t,f.elements[k].value,l)}catch(x){$('#ferr').textContent=x.message;return}
  btn.disabled=true;$('#ferr').textContent='';try{await saveCfg(s,o);$('#dlg').close()}catch{btn.disabled=false;$('#ferr').textContent='Uložení se nepovedlo. Zkus to znovu.'}};
 if(s==='memy'){const u=$('#mup');if(u)u.onchange=e=>memUpload(e.target.files)}
}
async function resetCfg(s,b){
 if(armed!=='reset'+s){armed='reset'+s;b.textContent='↩️ Opravdu vrátit původní texty?';return}
 armed=false;b.disabled=true;try{await saveCfg(s,null);openEdit(s)}catch{b.disabled=false;b.textContent='Nepovedlo se'}
}

// ---------- stránka Zábava ----------
const lbOpen=new Set();
const hid=k=>!isOn('f_'+k);
const fold=(title,key,body,id)=>{if(!see('f_'+key))return '';return '<details class="card fold"'+(id?' id="'+id+'"':'')+' data-sec="'+esc(title)+'"'+(secState().includes(title)?' open':'')+'><summary><h2>'+title+hidTag('f_'+key)+'</h2></summary>'+body+'</details>'};
const asFold=(html,key,id)=>{const m=/^<section class="card"[^>]*><h2>([\s\S]*?)<\/h2>([\s\S]*)<\/section>$/.exec(html||'');if(!m)return html;const ed=/<button class="fun-edit"[\s\S]*?<\/button>/.exec(m[1]);return fold(m[1].replace(/ ?<button class="fun-edit"[\s\S]*?<\/button>/,''),key,(ed?'<p class="small">'+ed[0].trim()+'</p>':'')+m[2],id)};
function card(k,icon,fn,extra=''){return '<section class="card fun-card fx-gc'+(lbOpen.has(k)?' fx-lbopen':'')+'" data-gk="'+k+'"><span class="fx-gi">'+icon+'</span><h2>'+esc(T(k,'nadpis'))+hidTag('f_'+k)+editBtn(k)+'</h2><p class="small">'+esc(T(k,'popis'))+'</p><div class="row"><button class="pri" data-fun="'+fn+'">'+esc(T(k,'tlacitko'))+' →</button>'+(extra?'<button type="button" class="fx-lbbtn" data-fxlb="'+k+'">🏆 Žebříček</button>':'')+'</div>'+(extra?'<div class="fx-lb">'+extra+'</div>':'')+'</section>'}
document.addEventListener('click',e=>{const t=e.target.closest('[data-fxlb]');if(t){const c=t.closest('.fx-gc'),o=!c.classList.contains('fx-lbopen');c.classList.toggle('fx-lbopen',o);o?lbOpen.add(c.dataset.gk):lbOpen.delete(c.dataset.gk);return}const b=e.target.closest('.fx-gc .row [data-fun]:not([data-fxlb])');if(!b)return;const c=b.closest('.fx-gc');lbOpen.add(c.dataset.gk);c.classList.add('fx-lbopen')},true);
function page(){
 if(on('hra')&&board===null)loadBoard();
 const G=[],add=(k,h)=>G.push({k,h});
 let h='<h1>'+esc(T('uvod','nadpis'))+editBtn('uvod')+'</h1><p class="mut">'+esc(T('uvod','popis'))+' '+(on('tajny')?'<span class="small">Psst… zkus na webu napsat <b>krasna</b>, nebo 5× ťukni na nápis SDH Krásná nahoře.</span>':'')+'</p>';
 if(on('hra'))add('hra',card('hra','⏱️','game',(board&&board.length?'<h3>Žebříček</h3><ol class="fun-board">'+board.map(x=>'<li><b>'+esc(x.jmeno)+'</b> '+x.ms+' ms</li>').join('')+'</ol>':'<p class="small mut">Žebříček je zatím prázdný. Buď první!</p>')+bEditBtn('hra')));
 if(on('kviz'))add('kviz',card('kviz','🧯','quiz'));
 if(on('post'))add('post',card('post','🧑‍🚒','post'));
 if(on('pamet'))add('pamet',card('pamet','🧠','memory'));
 if(on('kolo'))add('kolo',card('kolo','🎰','wheel'));
 if(on('memy'))add('memy',card('memy','📸','meme'));
 if(on('bingo'))add('bingo',card('bingo','🏁','bingo'));
 if(on('terc')){if(!('terc' in boards)){boards.terc=null;loadSkore('terc')}add('terc',card('terc','🎯','terc',boardHtml('terc')))}
 if(on('savice')){if(!('savice' in boards)){boards.savice=null;loadSkore('savice')}add('savice',card('savice','🔗','savice',boardHtml('savice')))}
 for(const [k,ic] of [['proudy','💦'],['becka','🧵'],['strojnik','🚒'],['sestav','🧩'],['rozdelovac','🔧'],['kos','🧺'],['nabirani','🌊'],['utok','🏁']])if(on(k)){if(!(k in boards)){boards[k]=null;loadSkore(k)}add(k,card(k,ic,k,boardHtml(k)))}
  if(on('komentator'))add('komentator',card('komentator','📻','kom'));
 if(on('vestirna'))add('vestirna',card('vestirna','🎱','vest'));
 if(on('prezdivka'))add('prezdivka',card('prezdivka','🏷️','prez'));
 if(on('pf'))add('pf',card('pf','🎆','pf'));
 if(on('zvuky'))add('zvuky','<section class="card fun-card"><h2>🔊 '+esc(T('zvuky','nadpis'))+hidTag('f_zvuky')+editBtn('zvuky')+'</h2><div class="fun-snd"><button data-fun="snd" data-s="shot">🔫 Výstřel</button><button data-fun="snd" data-s="siren">🚨 Siréna</button><button data-fun="snd" data-s="engine">⚙️ Mašina</button><button data-fun="snd" data-s="water">💦 Voda</button><button data-fun="snd" data-s="jedem">📣 '+esc(T('zvuky','jedem'))+'</button>'+(on('znelka')?'<button data-fun="snd" data-s="znelka">🎵 Znělka</button>':'')+'</div></section>');
 if(on('stribni')||on('trailer'))add(on('stribni')?'stribni':'trailer','<section class="card fun-card"><h2>🎬 '+esc(T('show','nadpis'))+hidTag('f_'+(on('stribni')?'stribni':'trailer'))+editBtn('show')+'</h2>'+(on('stribni')?'<p class="small">Stříkni! udělá pokaždé něco jiného: buď paprsek vody na terč, nebo čákanec přímo na displej.</p>':'')+'<div class="row">'+(on('stribni')?'<button class="pri" data-fun="squirt">💦 Stříkni!</button>':'')+(on('trailer')?'<button data-fun="trailer">▶️ Trailer na sezónu</button>'+(admin()?'<button data-fun="edit" data-k="show">✏️ Upravit trailer</button>':''):'')+'</div></section>');
 h+='<div class="fun-grid">'+G.sort((a,b)=>hid(a.k)-hid(b.k)).map(x=>x.h).join('')+'</div>';
 h+='<div class="row" style="margin-top:14px"><button data-fun="sound" aria-pressed="'+soundOn()+'">'+(soundOn()?'🔊 Zvuky zapnuté':'🔇 Zvuky vypnuté')+'</button></div>'+((on('zed')||on('strojcasu'))?'<div class="fun-top">'+dash()+'</div>':'');
 const S=[];
 S.push(...funStats());
 if(on('oscary'))S.push({k:'oscary',h:asFold(oscars(),'oscary')});
 if(on('horoskop'))S.push({k:'horoskop',h:asFold(horoscope(),'horoskop')});
 if(on('slovnik'))S.push({k:'slovnik',h:asFold(section('📖 '+esc(T('slovnik','nadpis'))+editBtn('slovnik'),'<dl class="fun-dict">'+T('slovnik','pojmy').map(([t,d])=>'<dt>'+esc(t)+'</dt><dd>'+esc(d)+'</dd>').join('')+'</dl>'),'slovnik')});
 if(on('zed'))S.push({k:'zed',h:asFold(zedSection(),'zed','fun-zed')});
 h+=S.sort((a,b)=>hid(a.k)-hid(b.k)).map(x=>x.h).join('');
 if(admin())h+=section('✏️ Texty mimo tuhle stránku','<p class="small mut">Tohle vidíš jen ty jako správce. Texty na stránce upravíš tužkou ✏️ u každého nadpisu.</p><div class="row"><button data-fun="edit" data-k="maskot">🌲 Hlášky a přání Smrčka</button><button data-fun="edit" data-k="hanba">🎲 Výmluvy u NP</button><button data-fun="edit" data-k="vyzva">📣 Text výzvy v Tipovačce</button><button data-fun="edit" data-k="popisek">✍️ Věty do popisků na IG</button></div>');
 return h;
}

// ========== 🚒 Strojník, 🧩 Sestav útok, 🔧 Rozdělovač (žebříčky v tabulce skore) ==========
SND.buzz=function(){const c=ctx();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='square';o.frequency.setValueAtTime(140,t);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.26)};
SND.hiss=function(dur=.6){const c=ctx();if(!c)return;const s=noise(c,dur),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;f.type='highpass';f.frequency.value=3200;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+dur)};
SND.pop=function(){const c=ctx();if(!c)return;const s=noise(c,.4),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+.41)};
const verdict=(k,ms,lim)=>{const V=T(k,'verdikty');let i=lim.findIndex(x=>ms<x);if(i<0)i=lim.length;return V[Math.min(i,V.length-1)]||''};
// Mezerník ovládá hru, dokud je otevřená (a nezmáčkne tlačítko, na kterém je zrovna fokus).
function spaceKey(isOn,down,up){const h=e=>{if(!isOn()){document.removeEventListener('keydown',h,true);document.removeEventListener('keyup',h,true);return}
 if(e.code!=='Space'||e.target.closest?.('input,textarea'))return;e.preventDefault();e.stopPropagation();if(e.type==='keydown'){if(!e.repeat)down(e)}else up(e)};
 document.addEventListener('keydown',h,true);document.addEventListener('keyup',h,true)}

// ---------- 🚒 Strojník: drž plyn, hlídej tlak, naplň nádrž ----------
let stroj=null;
function openStroj(){
 dlg('<h2>🚒 '+esc(T('strojnik','nadpis'))+'</h2><p class="small">'+esc(T('strojnik','navod'))+'</p><canvas id="scv" class="fun-tcv" width="360" height="380" aria-label="Hra Strojník: tlakoměr a nádrž"></canvas><div class="row fun-gasrow"><button class="pri fun-gas" id="sgas" aria-pressed="false">🔥 Plyn <span class="small">(drž)</span></button></div><p id="smsg3" class="small" role="status">Drž Plyn a hlídej ručičku v zeleném poli. Čas se spustí sám.</p><div id="stres"></div><div class="row"><button data-fun="strojnik">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#scv'),g=cv.getContext('2d'),W=360,H=380,btn=$('#sgas');
 const S=stroj={p:0,th:0,gas:false,t0:0,fill:0,bursts:0,load:.35,nextLoad:0,done:false,flash:0,pen:0,now:0};cv._s=S;
 const down=e=>{e?.preventDefault?.();if(S.done)return;S.gas=true;btn.setAttribute('aria-pressed','true');if(!S.t0){S.t0=performance.now();S.nextLoad=S.t0+1500;play('engine')}};
 const up=()=>{S.gas=false;btn.setAttribute('aria-pressed','false')};
 for(const el of [btn,cv]){el.onpointerdown=e=>{el.setPointerCapture?.(e.pointerId);down(e)};el.onpointerup=el.onpointercancel=up;el.oncontextmenu=e=>e.preventDefault()}
 spaceKey(()=>cv.isConnected&&stroj===S,down,up);
 const zone=p=>p>=92?'r':p>=60&&p<85?'g':p>=45?'y':'n';
 const ang=p=>Math.PI+Math.PI*Math.min(100,Math.max(0,p))/100;
 function draw(){
  const cx=W/2,cy=200,r=140;g.fillStyle='#16180f';g.fillRect(0,0,W,H);
  const arc=(a,b,col)=>{g.strokeStyle=col;g.lineWidth=26;g.beginPath();g.arc(cx,cy,r,ang(a),ang(b));g.stroke()};
  arc(0,45,'#3a3e35');arc(45,60,'#eab308');arc(60,85,'#22c55e');arc(85,92,'#eab308');arc(92,100,'#ef4444');
  g.strokeStyle='#f4f3ec';g.lineWidth=2;for(let i=0;i<=10;i++){const a=ang(i*10);g.beginPath();g.moveTo(cx+Math.cos(a)*(r-20),cy+Math.sin(a)*(r-20));g.lineTo(cx+Math.cos(a)*(r-8),cy+Math.sin(a)*(r-8));g.stroke()}
  const a=ang(S.p);g.strokeStyle=zone(S.p)==='r'?'#ef4444':'#facc15';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*(r-26),cy+Math.sin(a)*(r-26));g.stroke();
  g.fillStyle='#f4f3ec';g.beginPath();g.arc(cx,cy,12,0,Math.PI*2);g.fill();
  g.textAlign='center';g.font='800 34px system-ui,sans-serif';g.fillStyle='#f4f3ec';g.fillText((S.p/10).toFixed(1).replace('.',',')+' bar',cx,cy+50);
  g.font='600 16px system-ui,sans-serif';g.fillStyle='#bcbfb1';g.fillText(zone(S.p)==='g'?'💧 voda teče naplno':zone(S.p)==='y'?'voda teče pomalu':zone(S.p)==='r'?'⚠️ PŘETLAK!':'málo tlaku',cx,cy+76);
  const bx=30,by=310,bw=W-60,bh=34;g.fillStyle='#272a24';g.beginPath();g.roundRect(bx,by,bw,bh,10);g.fill();g.fillStyle='#38bdf8';g.beginPath();g.roundRect(bx,by,Math.max(0,bw*S.fill/100),bh,10);g.fill();
  g.fillStyle='#f4f3ec';g.font='700 16px system-ui,sans-serif';g.fillText('Nádrž '+Math.floor(S.fill)+' %',W/2,by+23);
  const el=S.t0?((S.done?S.end:S.now)-S.t0+S.pen):0;g.textAlign='left';g.font='700 18px system-ui,sans-serif';g.fillStyle='#facc15';g.fillText('⏱ '+(el/1000).toFixed(1).replace('.',',')+' s',14,30);
  g.textAlign='right';g.fillStyle='#bcbfb1';g.fillText('💥 '+S.bursts,W-14,30);
  if(S.flash>0){g.fillStyle='rgba(239,68,68,'+(S.flash*.5)+')';g.fillRect(0,0,W,H)}
 }
 let last=performance.now();
 (function f(t){
  if(!cv.isConnected||stroj!==S)return;const dt=Math.min(.05,(t-last)/1000);last=t;S.now=t;S.flash=Math.max(0,S.flash-dt*2);
  if(S.t0&&!S.done){
   S.th=Math.max(0,Math.min(1,S.th+(S.gas?1.8:-2.6)*dt));
   if(t>S.nextLoad){S.load=.2+Math.random()*.24;S.nextLoad=t+1100+Math.random()*1800}
   S.p=Math.max(0,S.p+(S.th*42-S.p*S.load)*dt);
   const z=zone(S.p);S.fill=Math.min(100,S.fill+(z==='g'?13:z==='y'?5:0)*dt);
   if(S.p>=100){S.bursts++;S.pen+=3000;S.p=0;S.th=0;S.gas=false;S.fill=Math.max(0,S.fill-10);S.flash=1;play('pop');$('#smsg3').textContent='💥 Prasklá hadice! +3 s a kus vody je pryč. Pusť plyn dřív!'}
   if(S.fill>=100||t-S.t0>60000){S.done=true;S.gas=false;S.end=t;const ms=Math.round(t-S.t0+S.pen);
    if(S.fill>=100){$('#smsg3').innerHTML='🚒 <b>Nádrž plná za '+secs(ms)+'</b>'+(S.bursts?' (prasklo '+S.bursts+'×)':'')+'. '+esc(verdict('strojnik',ms,[9000,12000,16000]));play('ding');if(ms<12000)confetti(60);skoreForm('strojnik',ms,$('#stres'))}
    else $('#smsg3').textContent='Minuta je pryč a nádrž pořád není plná. Zkus to znovu!'}
  }
  draw();requestAnimationFrame(f);
 })(performance.now());
}

// ---------- 🧩 Sestav útok: posty na správná místa na trati ----------
const SES=[['Koš',236,398],['Savice',206,346],['Stroj',236,296],['Béčka',196,224],['Rozdělovač',206,150],['Levý proud',96,96],['Pravý proud',204,96]];
let ses=null;
function sesSvg(){
 return '<svg id="sesv" class="ses-svg" viewBox="0 0 300 430" role="img" aria-label="Trať požárního útoku">'+
  '<path d="M150 380 V318" stroke="#5b5e55" stroke-width="12" stroke-linecap="round"/><path d="M150 280 V166" stroke="#38bdf8" stroke-width="7"/><path d="M150 156 L62 46 M150 156 L238 46" stroke="#38bdf8" stroke-width="4"/>'+
  '<rect x="96" y="380" width="108" height="40" rx="6" fill="#1e40af"/><text x="150" y="405" class="ses-lbl">káď</text>'+
  '<rect x="112" y="280" width="76" height="38" rx="7" fill="#b91c1c"/><text x="150" y="304" class="ses-lbl">mašina</text>'+
  '<circle cx="150" cy="158" r="12" fill="#facc15"/><text x="100" y="146" class="ses-lbl ses-lbl-d">rozdělovač</text>'+
  '<circle cx="56" cy="34" r="20" fill="#f4f3ec"/><circle cx="56" cy="34" r="12" fill="#ef4444"/><circle cx="244" cy="34" r="20" fill="#f4f3ec"/><circle cx="244" cy="34" r="12" fill="#ef4444"/>'+
  '<text x="150" y="38" class="ses-lbl ses-lbl-d">terče</text>'+
  SES.map(([p,x,y])=>'<g class="ses-slot" data-slot="'+esc(p)+'" tabindex="0" role="button" aria-label="Místo na trati"><circle cx="'+x+'" cy="'+y+'" r="21"/><text x="'+x+'" y="'+(y+6)+'">?</text></g>').join('')+'</svg>';
}
function openSestav(){
 const order=shuffle(SES.map(x=>x[0]));
 dlg('<h2>🧩 '+esc(T('sestav','nadpis'))+'</h2><p class="small">'+esc(T('sestav','navod'))+'</p>'+sesSvg()+'<div class="ses-toks" id="sest">'+order.map(p=>'<button class="ses-tok" data-p="'+esc(p)+'">'+esc(p)+'</button>').join('')+'</div><p id="sesmsg" class="small" role="status">Čas se spustí prvním ťuknutím.</p><div id="sesres"></div><div class="row"><button data-fun="sestav">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const S=ses={t0:0,pen:0,sel:null,left:SES.length,done:false,timer:null};
 const msg=t=>{const m=$('#sesmsg');if(m)m.textContent=t};
 const tick=()=>{if(!$('#sest')||ses!==S||S.done){clearInterval(S.timer);return}msg('⏱ '+((performance.now()-S.t0+S.pen)/1000).toFixed(1).replace('.',',')+' s'+(S.pen?' (z toho '+S.pen/1000+' s trestných)':''))};
 const start=()=>{if(!S.t0){S.t0=performance.now();S.timer=setInterval(tick,100)}};
 const select=tok=>{document.querySelectorAll('#sest .ses-tok').forEach(x=>x.setAttribute('aria-pressed',x===tok?'true':'false'));S.sel=tok};
 const place=(p,slot)=>{
  if(S.done||!slot||slot.classList.contains('ok'))return;start();
  if(slot.dataset.slot===p){slot.classList.add('ok');slot.querySelector('text').textContent=({'Rozdělovač':'Rozd.','Levý proud':'Levý','Pravý proud':'Pravý'})[p]||p;document.querySelector('#sest .ses-tok[data-p="'+CSS.escape(p)+'"]')?.remove();S.sel=null;S.left--;play('ding');
   if(!S.left){S.done=true;clearInterval(S.timer);const ms=Math.round(performance.now()-S.t0+S.pen);$('#sesmsg').innerHTML='🧩 <b>Útok sestavený za '+secs(ms)+'</b>'+(S.pen?' (trestné '+S.pen/1000+' s)':'')+'. '+esc(verdict('sestav',ms,[8000,14000,25000]));if(ms<14000)confetti(70);skoreForm('sestav',ms,$('#sesres'))}}
  else{S.pen+=2000;slot.classList.remove('bad');void slot.getBBox?.();slot.classList.add('bad');setTimeout(()=>slot.classList.remove('bad'),500);play('buzz');tick()}
 };
 document.querySelectorAll('#sesv .ses-slot').forEach(sl=>{sl.onclick=()=>{if(S.sel)place(S.sel.dataset.p,sl)};sl.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&S.sel){e.preventDefault();place(S.sel.dataset.p,sl)}}});
 document.querySelectorAll('#sest .ses-tok').forEach(tok=>{
  tok.onpointerdown=e=>{start();const sx=e.clientX,sy=e.clientY;let ghost=null;tok.setPointerCapture?.(e.pointerId);
   tok.onpointermove=ev=>{if(!ghost&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8){ghost=tok.cloneNode(true);ghost.className='ses-tok ses-ghost';$('#dlg').append(ghost);select(tok)}
    if(ghost){ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'}};
   tok.onpointerup=tok.onpointercancel=ev=>{tok.onpointermove=null;tok.onpointerup=null;if(ghost){ghost.remove();const el=document.elementFromPoint(ev.clientX,ev.clientY);place(tok.dataset.p,el?.closest?.('[data-slot]'))}else select(tok)}};
  tok.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();start();select(tok)}};
 });
}

// ---------- 🔧 Rozdělovač: středovou páčkou upusť vzduch, ale ne vodu ----------
let roz=null;
function openRozd(){
 const base=(window.SDH_CONFIG&&window.SDH_CONFIG.url||'')+'/storage/v1/object/public/foto/hry/',PX=165.7,PY=96.2,IMG='x="75" y="40" width="170" height="152.73"';
 dlg('<h2>🔧 '+esc(T('rozdelovac','nadpis'))+'</h2><p class="small">'+esc(T('rozdelovac','navod'))+'</p>'+
  '<svg id="rzs" class="roz-svg" viewBox="0 0 320 340" role="img" aria-label="Rozdělovač, hadice B a páčka na upouštění vzduchu">'+
  '<path d="M161 194 V332" stroke="#3a3e35" stroke-width="10" stroke-linecap="round"/><path id="rzair" d="M161 332 V332" stroke="#e5e7eb" stroke-width="10" stroke-dasharray="3 5"/><path id="rzwat" d="M161 332 V332" stroke="#38bdf8" stroke-width="10"/>'+
  '<path d="M90 50 L20 10 M228 46 L300 10" stroke="#3a3e35" stroke-width="6" stroke-linecap="round"/><path id="rzcl" d="M90 50 L90 50" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/><path id="rzcr" d="M228 46 L228 46" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>'+
  '<g id="rzfb" style="display:none"><rect x="112" y="58" width="100" height="130" rx="26" fill="#a3a698"/><circle cx="'+PX+'" cy="'+PY+'" r="16" fill="#6b6e63"/></g>'+
  '<image id="rzimg" href="'+base+'rozdelovac-telo.webp" '+IMG+' pointer-events="none"/>'+
  '<g id="rzlev" class="roz-lev" tabindex="0" role="button" aria-pressed="false" aria-label="Středová páčka: táhni nahoru nebo ťukni">'+
  '<image id="rzlimg" href="'+base+'rozdelovac-packa.webp" '+IMG+' pointer-events="none"/><rect id="rzfbl" style="display:none" x="'+PX+'" y="'+(PY-7)+'" width="78" height="12" rx="6" fill="#d4d4d4"/>'+
  '<rect x="146" y="76" width="108" height="42" rx="12" fill="transparent" pointer-events="all"/></g>'+
  '<g id="rzpuff" opacity="0" pointer-events="none"><circle cx="152" cy="28" r="8" fill="#f4f3ec"/><circle cx="142" cy="16" r="6" fill="#f4f3ec"/><circle cx="134" cy="6" r="4" fill="#f4f3ec"/></g>'+
  '<g id="rzspray" opacity="0" pointer-events="none"><path d="M160 42 Q135 14 110 20 M160 42 Q160 12 160 4 M160 42 Q185 14 210 20" stroke="#38bdf8" stroke-width="5" fill="none" stroke-linecap="round"/></g>'+
  '<text id="rzbub" x="236" y="250" class="ses-lbl" opacity="0">vzduch!</text></svg>'+
  '<div class="row"><button class="pri" id="rzgo">▶️ Start</button><button id="rzbtn" class="roz-btn" aria-pressed="false" disabled>🔧 Páčka</button></div>'+
  '<p id="rzmsg" class="small" role="status">Ťukni na Start. Strojník dá plyn a voda se rozběhne hadicí.</p><div id="rzres"></div><div class="row"><button data-fun="rozdelovac">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const svg=$('#rzs'),lev=$('#rzlev');
 // Když se fotka nenačte, ukáže se jednoduchý nákres.
 $('#rzimg').addEventListener('error',()=>{$('#rzfb').style.display='';$('#rzimg').style.display='none'});
 $('#rzlimg').addEventListener('error',()=>{$('#rzfbl').style.display='';$('#rzlimg').style.display='none'});
 const tw=3+Math.random()*1.6,ta=tw-(1.1+Math.random()*.7);
 const R=roz={t0:0,open:false,since:0,iv:[],done:false,ta,tw,end:0,hissed:false,ang:0};svg._r=R;
 const now=()=>(performance.now()-R.t0)/1000,OPEN=-70,TH=-35;
 const setAng=a=>{R.ang=a;lev.setAttribute('transform','rotate('+a.toFixed(1)+' '+PX+' '+PY+')')};
 let tween=0;const animTo=a=>{const a0=R.ang,t0=performance.now(),id=++tween;(function st(){if(id!==tween||!lev.isConnected)return;const k=Math.min(1,(performance.now()-t0)/(reduced()?1:130));setAng(a0+(a-a0)*k);if(k<1)requestAnimationFrame(st)})()};
 const label=()=>{lev.setAttribute('aria-pressed',String(R.open));const b=$('#rzbtn');if(b){b.setAttribute('aria-pressed',String(R.open));b.textContent=R.open?'🔧 Páčka: OTEVŘENO':'🔧 Páčka'}};
 const doOpen=()=>{if(R.open||!R.t0||R.done)return;const t=now();R.since=t;R.open=true;label();if(t>=R.ta&&t<R.tw)play('hiss',.5)};
 const doClose=()=>{if(!R.open||R.done)return;const t=now();R.iv.push([R.since,t]);R.open=false;label();if(t>=R.tw)finish(t)};
 const toggle=()=>{if(!R.t0||R.done)return;if(R.open){doClose();animTo(0)}else{doOpen();animTo(OPEN)}};
 // Páčkou jde i hýbat: táhni ji prstem nahoru (otevřít) a zpátky dolů (zavřít).
 const svgPt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
 const angOf=e=>{const p=svgPt(e);return Math.atan2(p.y-PY,p.x-PX)*180/Math.PI};
 let drag=null;
 lev.onpointerdown=e=>{e.preventDefault();try{lev.setPointerCapture(e.pointerId)}catch{}tween++;drag={a0:R.ang,s:angOf(e),moved:false}};
 lev.onpointermove=e=>{if(!drag)return;let d=angOf(e)-drag.s;if(d>180)d-=360;if(d<-180)d+=360;if(Math.abs(d)>4)drag.moved=true;if(!drag.moved)return;
  if(!R.t0||R.done){setAng(Math.max(-20,Math.min(0,drag.a0+d)));return}
  const a=Math.max(-85,Math.min(0,drag.a0+d));setAng(a);if(a<TH)doOpen();else doClose()};
 lev.onpointerup=lev.onpointercancel=()=>{if(!drag)return;const m=drag.moved;drag=null;if(!m){if(!R.t0){$('#rzmsg').textContent='Nejdřív ťukni na Start.';return}toggle();return}animTo(R.open?OPEN:0)};
 lev.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}};
 $('#rzgo').onclick=()=>{if(R.t0)return;R.t0=performance.now();$('#rzgo').disabled=true;$('#rzbtn').disabled=false;$('#rzmsg').textContent='Voda jede! Až přijde vzduch, otevři páčku. Až dorazí voda, zavři.';play('engine')};
 $('#rzbtn').onclick=toggle;
 spaceKey(()=>svg.isConnected&&roz===R,()=>{if(!R.t0)$('#rzgo').click();else toggle()},()=>{});
 const ov=(iv,a,b)=>iv.reduce((s,[x,y])=>s+Math.max(0,Math.min(y,b)-Math.max(x,a)),0);
 function finish(t){
  if(R.done)return;R.done=true;R.end=t;if(R.open){R.iv.push([R.since,t]);R.open=false;label();animTo(0)}$('#rzbtn').disabled=true;
  const air=Math.max(0,1-ov(R.iv,R.ta,R.tw)/(R.tw-R.ta)),wasted=ov(R.iv,R.tw,t+.001),never=!R.iv.length,res=6+air*2+wasted*1.2,ms=Math.round(res*1000),V=T('rozdelovac','verdikty');
  const v=never?V[3]:air>.15&&wasted>=.15?V[4]:air>.15?V[1]:wasted>=.15?V[2]:V[0];
  R.res=ms;R.cl=performance.now();
  $('#rzmsg').innerHTML='🔧 <b>Voda na proudech za '+secs(ms)+'</b> <span class="mut">(ideál 6,00 s)</span><br>'+esc(v||'')+'<br><span class="small mut">Vzduch v hadicích: '+Math.round(air*100)+' % · upuštěná voda: '+wasted.toFixed(2).replace('.',',')+' s</span>';
  if(!never&&air<=.15&&wasted<.15){play('ding');confetti(60)}else play(wasted>=.15?'splat':'buzz');
  skoreForm('rozdelovac',ms,$('#rzres'));
 }
 (function f(){
  if(!svg.isConnected||roz!==R)return;
  if(R.t0){const t=R.done?R.end:now(),y0=332,y1=194,L=y0-y1,af=Math.min(1,t/R.ta),wf=Math.min(1,t/R.tw);
   $('#rzair').setAttribute('d','M161 '+(y0-L*wf)+' V'+(y0-L*af));$('#rzwat').setAttribute('d','M161 '+y0+' V'+(y0-L*wf));
   const airAt=t>=R.ta&&t<R.tw,watAt=t>=R.tw;$('#rzbub').setAttribute('opacity',airAt&&!R.open?'1':'0');
   $('#rzpuff').setAttribute('opacity',R.open&&airAt?String(.5+.5*Math.sin(t*30)):'0');$('#rzspray').setAttribute('opacity',R.open&&watAt?String(.6+.4*Math.sin(t*25)):'0');
   if(airAt&&!R.hissed){R.hissed=true;if(R.open)play('hiss',.8)}
   if(watAt&&!R.open&&!R.done)finish(t);
   if(watAt&&R.open&&!R.done&&t-R.tw>3)finish(t);
   if(R.done){const k=Math.min(1,(performance.now()-R.cl)/900);$('#rzcl').setAttribute('d','M90 50 L'+(90-70*k)+' '+(50-40*k));$('#rzcr').setAttribute('d','M228 46 L'+(228+72*k)+' '+(46-36*k))}
  }
  requestAnimationFrame(f);
 })();
}


// ---------- 💦 Dva proudy: dvěma prsty sestřel levý i pravý terč ----------
let pro=null;
function openProudy(){
 dlg('<h2>💦 '+esc(T('proudy','nadpis'))+'</h2><p class="small">'+esc(T('proudy','navod'))+'</p><canvas id="pcv" class="fun-tcv" width="360" height="440" aria-label="Hra Dva proudy: levý a pravý terč"></canvas><p id="pmsg" class="small" role="status">Začni stříkat, čas se spustí sám.</p><div id="pres"></div><div class="row"><button data-fun="proudy">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#pcv'),g=cv.getContext('2d'),W=360,H=440,HW=W/2;
 const S=pro={t0:0,done:false,jets:[{x:HW/2,on:false,id:null},{x:HW+HW/2,on:false,id:null}],tg:[{x:HW/2,d:1,sp:1.3,fill:0,ok:0},{x:HW+HW/2,d:-1,sp:1.5,fill:0,ok:0}],drops:[],now:0};cv._p=S;
 const side=x=>x<HW?0:1;
 const pos=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}};
 const setX=(j,i,x)=>{j.x=i?Math.max(HW+14,Math.min(W-14,x)):Math.max(14,Math.min(HW-14,x))};
 cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}const p=pos(e),i=side(p.x),j=S.jets[i];j.on=true;j.id=e.pointerId;setX(j,i,p.x);if(!S.t0&&!S.done){S.t0=performance.now();play('water',1.4)}};
 cv.onpointermove=e=>{const p=pos(e);S.jets.forEach((j,i)=>{if(j.id===e.pointerId&&j.on){setX(j,i,p.x)}});if(e.pointerType==='mouse'&&!S.jets.some(j=>j.on)){const i=side(p.x);setX(S.jets[i],i,p.x)}};
 cv.onpointerup=cv.onpointercancel=e=>{S.jets.forEach(j=>{if(j.id===e.pointerId){j.on=false;j.id=null}})};
 cv.oncontextmenu=e=>e.preventDefault();
 const TY=92,TR=26;let last=performance.now();
 (function f(t){
  if(!cv.isConnected||pro!==S)return;const dt=Math.min(3,(t-last)/16.7);last=t;S.now=t;
  g.fillStyle='#2f5d2a';g.fillRect(0,0,W,H);g.fillStyle='#3d7a36';for(let i=0;i<H;i+=40)g.fillRect(0,i,W,20);
  g.strokeStyle='#ffffff55';g.setLineDash([8,8]);g.lineWidth=2;g.beginPath();g.moveTo(HW,0);g.lineTo(HW,H);g.stroke();g.setLineDash([]);
  if(!S.done)S.tg.forEach((T2,i)=>{if(T2.ok)return;const lo=i?HW+36:36,hi=i?W-36:HW-36;T2.x+=T2.d*T2.sp*dt;if(T2.x>hi||T2.x<lo){T2.d*=-1;T2.x=Math.max(lo,Math.min(hi,T2.x))}if(S.t0)T2.sp=(i?1.5:1.3)+Math.min(2,(t-S.t0)/7000)});
  if(!S.done)S.jets.forEach(j=>{if(j.on)for(let k=0;k<3;k++)S.drops.push({x:j.x+(Math.random()-.5)*4,y:H-64,vx:(Math.random()-.5)*.6,vy:-9-Math.random()*1.5})});
  for(const d of S.drops){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=.06*dt;for(const T2 of S.tg){if(!T2.ok&&!S.done&&Math.hypot(d.x-T2.x,d.y-TY)<TR){d.dead=1;T2.fill=Math.min(100,T2.fill+1.1);if(T2.fill>=100&&!T2.ok){T2.ok=t;play('ding')}}}if(d.y<-10||d.y>H)d.dead=1}
  S.drops=S.drops.filter(d=>!d.dead);
  g.fillStyle='#7dd3fc';for(const d of S.drops){g.fillRect(d.x-1.5,d.y-3,3,6)}
  S.tg.forEach((T2,i)=>{const y=T2.ok?TY+Math.min(40,(t-T2.ok)/8):TY;g.globalAlpha=T2.ok?Math.max(.35,1-(t-T2.ok)/600):1;
   g.fillStyle='#f4f3ec';g.beginPath();g.arc(T2.x,y,TR,0,Math.PI*2);g.fill();g.fillStyle='#ef4444';g.beginPath();g.arc(T2.x,y,TR*.55,0,Math.PI*2);g.fill();g.globalAlpha=1;
   const bx=i?HW+20:20;g.fillStyle='#0008';g.fillRect(bx,24,HW-40,10);g.fillStyle=T2.ok?'#4ade80':'#38bdf8';g.fillRect(bx,24,(HW-40)*T2.fill/100,10);
   if(T2.ok){g.fillStyle='#4ade80';g.font='800 22px system-ui,sans-serif';g.textAlign='center';g.fillText('✓ sestřelen',i?HW+HW/2:HW/2,60)}});
  S.jets.forEach((j,i)=>{g.fillStyle=j.on?'#facc15':'#d4d4d4';g.beginPath();g.roundRect(j.x-7,H-64,14,40,5);g.fill();g.fillStyle='#16180f';g.font='700 12px system-ui,sans-serif';g.textAlign='center';g.fillText(i?'P':'L',j.x,H-34)});
  const el=S.t0?((S.done?S.end:t)-S.t0):0;g.fillStyle='#facc15';g.font='700 18px system-ui,sans-serif';g.textAlign='center';g.fillText('⏱ '+(el/1000).toFixed(1).replace('.',',')+' s',HW,H-8);
  if(!S.done&&S.tg.every(x=>x.ok)){S.done=true;S.end=Math.max(...S.tg.map(x=>x.ok));const ms=Math.round(S.end-S.t0);$('#pmsg').innerHTML='💦 <b>Oba terče dole za '+secs(ms)+'!</b> '+esc(verdict('proudy',ms,[6000,9000,14000]));if(ms<9000)confetti(80);skoreForm('proudy',ms,$('#pres'))}
  if(S.t0&&!S.done&&t-S.t0>60000){S.done=true;S.end=t;$('#pmsg').textContent='Minuta je pryč a terče pořád stojí. Zkus to znovu!'}
  requestAnimationFrame(f);
 })(performance.now());
}

// ---------- 🧵 Natáhni béčka: ťukni, když je hadice u spojky ----------
let bec=null;
function openBecka(){
 const N=4;
 dlg('<h2>🧵 '+esc(T('becka','nadpis'))+'</h2><p class="small">'+esc(T('becka','navod'))+'</p><canvas id="bcv" class="fun-tcv" width="360" height="300" aria-label="Hra Natáhni béčka"></canvas><div class="row fun-gasrow"><button class="pri fun-gas" id="bspoj">🔗 Spoj!</button></div><p id="bmsg" class="small" role="status">Ťukni na Spoj! a hadice se začne rozvíjet.</p><div id="bres"></div><div class="row"><button data-fun="becka">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#bcv'),g=cv.getContext('2d'),W=360,H=300,btn=$('#bspoj');
 const S=bec={t0:0,i:0,seg0:0,dir:1,pos:0,dur:1.5,pen:0,done:false,stars:0,flash:null,laid:[],now:0,zone:[.8,.93]};cv._b=S;
 const newSeg=t=>{S.seg0=t;S.pos=0;S.dir=1;S.dur=Math.max(.75,1.5-S.i*.2)+Math.random()*.2;const c=.82+Math.random()*.08;S.zone=[c-.055,c+.055]};
 const hit=()=>{
  const t=performance.now();
  if(S.done)return;
  if(!S.t0){S.t0=t;newSeg(t);$('#bmsg').textContent='Hadice se rozvíjí… ťukni, až bude kotouč v zeleném poli u spojky.';play('water',.6);return}
  const [a,b]=S.zone,c=(a+b)/2;
  if(S.pos>=a&&S.pos<=b){const perfect=Math.abs(S.pos-c)<.018;if(perfect)S.stars++;S.laid.push(perfect);S.flash={ok:true,t,p:perfect};play('ding');S.i++;
   if(S.i>=N){S.done=true;S.end=t;const ms=Math.round(t-S.t0+S.pen);$('#bmsg').innerHTML='🧵 <b>Všechna béčka spojená za '+secs(ms)+'</b>'+(S.pen?' (trestné '+(S.pen/1000).toFixed(1).replace('.',',')+' s)':'')+(S.stars?' · ⭐ '+S.stars+'× přesně':'')+'. '+esc(verdict('becka',ms,[5000,7000,10000]));if(ms<7000)confetti(70);skoreForm('becka',ms,$('#bres'))}
   else{newSeg(t);$('#bmsg').textContent=(perfect?'⭐ Přesně! ':'✓ Spojeno. ')+'Béčko '+(S.i+1)+' z '+N+'.'}}
  else{S.pen+=800;S.flash={ok:false,t};play('buzz');$('#bmsg').textContent=(S.pos<a?'Brzo! ':'Pozdě! ')+'Spojka nedosedla, +0,8 s.'}
 };
 btn.onpointerdown=e=>{e.preventDefault();hit()};cv.onpointerdown=e=>{e.preventDefault();hit()};btn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hit()}};
 spaceKey(()=>cv.isConnected&&bec===S,()=>hit(),()=>{});
 const X0=24,X1=W-24,segW=(X1-X0)/N,Y=170;
 (function f(t){
  if(!cv.isConnected||bec!==S)return;S.now=t;
  if(S.t0&&!S.done){const u=(t-S.seg0)/1000/S.dur;const k=u%2;S.pos=k<1?k:2-k;S.dir=k<1?1:-1}
  g.fillStyle='#2f5d2a';g.fillRect(0,0,W,H);g.fillStyle='#3d7a36';for(let i=0;i<H;i+=36)g.fillRect(0,i,W,18);
  g.fillStyle='#b91c1c';g.beginPath();g.roundRect(4,Y-22,22,44,5);g.fill();g.fillStyle='#fff';g.font='700 10px system-ui,sans-serif';g.textAlign='center';g.fillText('M',15,Y+4);
  g.fillStyle='#facc15';g.beginPath();g.arc(X1+8,Y,10,0,Math.PI*2);g.fill();
  g.lineCap='round';
  for(let i=0;i<N;i++){const sx=X0+i*segW;g.strokeStyle='#0003';g.lineWidth=10;g.beginPath();g.moveTo(sx,Y);g.lineTo(sx+segW,Y);g.stroke()}
  for(let i=0;i<S.laid.length;i++){const sx=X0+i*segW;g.strokeStyle='#38bdf8';g.lineWidth=10;g.beginPath();g.moveTo(sx,Y);g.lineTo(sx+segW,Y);g.stroke();
   g.fillStyle='#d4d4d4';g.fillRect(sx+segW-5,Y-9,10,18);if(S.laid[i]){g.font='16px system-ui';g.textAlign='center';g.fillText('⭐',sx+segW,Y-16)}}
  if(!S.done){const i=S.i,sx=X0+i*segW,za=sx+segW*S.zone[0],zb=sx+segW*S.zone[1];
   g.fillStyle='#22c55e88';g.fillRect(za,Y-26,zb-za,52);g.fillStyle='#d4d4d4';g.fillRect(sx+segW-5,Y-9,10,18);
   const rx=sx+segW*(S.t0?S.pos:0);g.strokeStyle='#38bdf8';g.lineWidth=10;g.beginPath();g.moveTo(sx,Y);g.lineTo(rx,Y);g.stroke();
   const rr=16-10*(S.t0?S.pos:0);g.fillStyle='#1d4ed8';g.beginPath();g.arc(rx,Y,rr,0,Math.PI*2);g.fill();g.strokeStyle='#93c5fd';g.lineWidth=2;g.beginPath();g.arc(rx,Y,rr*.55,0,Math.PI*2);g.stroke()}
  g.textAlign='left';g.fillStyle='#f4f3ec';g.font='700 18px system-ui,sans-serif';g.fillText('Béčko '+Math.min(S.i+1,N)+' / '+N,14,34);
  const el=S.t0?((S.done?S.end:t)-S.t0+S.pen):0;g.textAlign='right';g.fillStyle='#facc15';g.fillText('⏱ '+(el/1000).toFixed(1).replace('.',',')+' s',W-14,34);
  if(S.flash&&t-S.flash.t<450){g.fillStyle=S.flash.ok?'rgba(74,222,128,.25)':'rgba(239,68,68,.3)';g.fillRect(0,0,W,H)}
  requestAnimationFrame(f);
 })(performance.now());
}

// ---------- 🧺 Hoď koš do kádě: pusť koš ve chvíli, kdy je pod ním káď ----------
let kosH=null;
function openKos(){
 const N=5;
 dlg('<h2>🧺 '+esc(T('kos','nadpis'))+'</h2><p class="small">'+esc(T('kos','navod'))+'</p><canvas id="kcv" class="fun-tcv" width="360" height="400" aria-label="Hra Hoď koš do kádě"></canvas><div class="row fun-gasrow"><button class="pri fun-gas" id="kpust">🧺 Pusť koš!</button></div><p id="kmsg" class="small" role="status">Ťukni a káď se rozjede. Čas se spustí sám.</p><div id="kres"></div><div class="row"><button data-fun="kos">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#kcv'),g=cv.getContext('2d'),W=360,H=400,btn=$('#kpust'),KY=74,VY=330;
 const S=kosH={t0:0,n:0,pen:0,done:false,kx:W/2,kad:{x:90,d:1,w:104,sp:120},pad:null,flash:null,cak:[],now:0,mimo:0,pred:0};cv._k=S;
 const pust=()=>{
  const t=performance.now();if(S.done)return;
  if(!S.t0){S.t0=t;play('engine');$('#kmsg').textContent='Počítej s tím, že koš chvíli padá!';return}
  if(!S.pad)S.pad={y:KY,v:0};
 };
 btn.onpointerdown=cv.onpointerdown=e=>{e.preventDefault();pust()};btn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();pust()}};
 spaceKey(()=>cv.isConnected&&kosH===S,pust,()=>{});
 const cakni=(x,barva)=>{for(let i=0;i<26;i++)S.cak.push({x:x+(Math.random()-.5)*30,y:VY,vx:(Math.random()-.5)*190,vy:-130-Math.random()*190,c:barva})};
 function dopad(t){
  const k=S.kad,ok=Math.abs(S.kx-k.x)<=k.w/2-13;S.pad=null;
  if(ok){S.n++;S.flash={ok:true,t};play('splat');play('ding');cakni(S.kx,'#7dd3fc');
   if(S.n>=N){S.done=true;S.end=t;const ms=Math.round(t-S.t0+S.pen);$('#kmsg').innerHTML='🧺 <b>Pět košů v kádi za '+secs(ms)+'</b>'+(S.mimo?' (vedle '+S.mimo+'×, +'+S.mimo+' s)':' a ani jeden vedle')+'. '+esc(verdict('kos',ms,[7000,9500,14000]));if(ms<9500)confetti(70);skoreForm('kos',ms,$('#kres'));return}
   k.w=Math.max(70,k.w-7);k.sp+=24;let nx;do{nx=70+Math.random()*(W-140)}while(Math.abs(nx-S.kx)<50);S.kx=nx;$('#kmsg').textContent='Je tam! Ještě '+(N-S.n)+'.'}
  else{S.pen+=1000;S.mimo++;S.flash={ok:false,t};play('buzz');cakni(S.kx,'#a3a698');$('#kmsg').textContent=(S.kx-k.x)*k.d>0?'Moc brzo, káď tam ještě nedojela. +1 s.':'Moc pozdě, káď už ujela. +1 s.'}
 }
 const kos=(x,y)=>{g.fillStyle='#d4a017';g.beginPath();g.roundRect(x-11,y-26,22,14,4);g.fill();g.fillStyle='#9ca3af';g.beginPath();g.roundRect(x-13,y-13,26,27,5);g.fill();g.strokeStyle='#4b5563';g.lineWidth=2;for(let i=-6;i<=6;i+=6){g.beginPath();g.moveTo(x+i,y-8);g.lineTo(x+i,y+10);g.stroke()}g.beginPath();g.moveTo(x-10,y+1);g.lineTo(x+10,y+1);g.stroke()};
 (function f(t){
  if(!cv.isConnected||kosH!==S)return;const dt=Math.min(.05,(t-(S.pred||t))/1000);S.pred=t;S.now=t;const k=S.kad;
  if(S.t0&&!S.done){k.x+=k.d*k.sp*dt;if(k.x>W-k.w/2-6){k.x=W-k.w/2-6;k.d=-1}if(k.x<k.w/2+6){k.x=k.w/2+6;k.d=1}}
  if(S.pad){S.pad.v+=1500*dt;S.pad.y+=S.pad.v*dt;if(S.pad.y>=VY-6)dopad(t)}
  g.fillStyle='#2f5d2a';g.fillRect(0,0,W,H);g.fillStyle='#3d7a36';for(let i=0;i<H;i+=40)g.fillRect(0,i,W,20);
  // savice, na které koš visí
  g.strokeStyle='#1f2937';g.lineWidth=16;g.lineCap='round';g.beginPath();g.moveTo(S.kx,-10);g.lineTo(S.kx,34);g.stroke();
  if(!S.done){const ky=S.pad?S.pad.y:KY;if(S.pad){g.strokeStyle='#e5e7ebaa';g.lineWidth=2;g.beginPath();g.moveTo(S.kx,38);g.lineTo(S.kx,ky-26);g.stroke()}else{g.setLineDash([4,8]);g.strokeStyle='#ffffff40';g.lineWidth=2;g.beginPath();g.moveTo(S.kx,KY+20);g.lineTo(S.kx,VY);g.stroke();g.setLineDash([])}kos(S.kx,ky)}
  // káď
  const x=k.x-k.w/2;g.fillStyle='#1e40af';g.beginPath();g.moveTo(x-5,VY-12);g.lineTo(x+k.w+5,VY-12);g.lineTo(x+k.w-5,VY+46);g.lineTo(x+5,VY+46);g.closePath();g.fill();g.fillStyle='#38bdf8';g.beginPath();g.ellipse(k.x,VY-12,k.w/2+5,8,0,0,Math.PI*2);g.fill();g.strokeStyle='#93c5fd';g.lineWidth=3;g.stroke();
  for(const c of S.cak){c.x+=c.vx*dt;c.y+=c.vy*dt;c.vy+=620*dt;g.fillStyle=c.c;g.beginPath();g.arc(c.x,c.y,3,0,7);g.fill()}S.cak=S.cak.filter(c=>c.y<H+10);
  g.font='700 18px system-ui,sans-serif';g.textAlign='left';g.fillStyle='#f4f3ec';g.fillText('V kádi '+S.n+' / '+N,14,30);
  const el=S.t0?((S.done?S.end:t)-S.t0+S.pen):0;g.textAlign='right';g.fillStyle='#facc15';g.fillText('⏱ '+(el/1000).toFixed(1).replace('.',',')+' s',W-14,30);
  if(S.flash&&t-S.flash.t<350){g.fillStyle=S.flash.ok?'rgba(74,222,128,.22)':'rgba(239,68,68,.3)';g.fillRect(0,0,W,H)}
  if(S.t0&&!S.done&&t-S.t0>60000){S.done=true;S.end=t;$('#kmsg').textContent='Minuta je pryč a káď pořád čeká. Zkus to znovu!'}
  requestAnimationFrame(f);
 })(performance.now());
}

// ---------- 🌊 Nabírání vody: drž koš pod hladinou, ať nepřisaje vzduch ----------
let nab=null;
function openNab(){
 dlg('<h2>🌊 '+esc(T('nabirani','nadpis'))+'</h2><p class="small">'+esc(T('nabirani','navod'))+'</p><canvas id="ncv" class="fun-tcv" width="360" height="360" tabindex="0" aria-label="Hra Nabírání vody: káď, savice s košem a nádrž"></canvas><p id="nmsg" class="small" role="status">Drž telefon rovně a ťukni na Start.</p><div id="nres"></div><div class="row"><button class="pri" id="ngo">▶️ Start</button><button data-fun="nabirani">🔄 Znovu</button><button data-close>Zavřít</button></div>');
 const cv=$('#ncv'),g=cv.getContext('2d'),W=360,H=360,KL=24,KP=W-24,DNO=338,VRCH=118,KOSY=246;
 const S=nab={t0:0,x:W/2,cil:W/2,fill:0,done:false,vzduch:0,ztrat:0,bub:[],now:0,pred:0,cid:false,tah:false,nul:null,kl:0,f1:Math.random()*6,f2:Math.random()*6};cv._n=S;
 const clamp=x=>Math.max(KL+22,Math.min(KP-22,x));
 // náklon telefonu: na začátku se vezme, jak ho člověk drží, a od toho se počítá
 const naklon=e=>{
  if(!cv.isConnected||nab!==S){removeEventListener('deviceorientation',naklon);return}
  if(e.gamma==null||S.tah||!S.t0)return;const u=(screen.orientation&&screen.orientation.angle)||window.orientation||0;let a=u===90?e.beta:u===-90||u===270?-e.beta:e.gamma;
  if(S.nul==null)S.nul=Math.max(-20,Math.min(20,a));S.cid=true;S.cil=clamp(W/2+(a-S.nul)/22*(W/2));
 };
 const start=async()=>{
  if(S.t0)return;$('#ngo').disabled=true;
  // iPhone (a novější Chrome) se nejdřív zeptá, jestli smí web číst náklon; když ne, hraje se prstem
  try{const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==='function')await Promise.race([D.requestPermission(),new Promise(ok=>setTimeout(ok,15000))])}catch{}
  addEventListener('deviceorientation',naklon);
  if(!cv.isConnected||nab!==S)return;S.t0=performance.now();play('engine');cv.focus({preventScroll:true});$('#nmsg').textContent='Sleduj vlnu a drž koš pod ní. Nakláněj telefon, nebo koš táhni prstem.';
  setTimeout(()=>{if(cv.isConnected&&nab===S&&!S.done&&!S.cid&&!S.tah)$('#nmsg').textContent='Náklon telefon nehlásí. Táhni koš prstem, na počítači myší nebo šipkami.'},1800);
 };
 $('#ngo').onclick=start;
 const px=e=>{const r=cv.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width*W)};
 cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}S.tah=true;S.cil=px(e)};
 cv.onpointermove=e=>{if(S.tah||e.pointerType==='mouse')S.cil=px(e)};
 cv.onpointerup=cv.onpointercancel=()=>{S.tah=false};
 cv.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();S.kl=e.key==='ArrowLeft'?-1:1}};cv.onkeyup=()=>{S.kl=0};
 // hladina: dvě vlny přes sebe, postupně se rozhoupou a vody v kádi ubývá
 const hlad=(x,t)=>{const s=S.t0?(t-S.t0)/1000:0,A=S.t0?28+Math.min(16,s*1.4):7,u=(x-KL)/(KP-KL);return (S.t0?233:212)+S.fill*.1-A*Math.sin(u*Math.PI*1.7+Math.sin(s*.9+S.f1)*2.6)-A*.45*Math.sin(u*Math.PI*3.1-s*2.1+S.f2)};
 (function f(t){
  if(!cv.isConnected||nab!==S)return;const dt=Math.min(.05,(t-(S.pred||t))/1000);S.pred=t;S.now=t;
  if(S.kl)S.cil=clamp(S.cil+S.kl*330*dt);
  S.x+=(S.cil-S.x)*Math.min(1,dt*9);
  const pod=hlad(S.x,t)<KOSY-10;
  if(S.t0&&!S.done){
   if(pod){S.vzduch=0;S.fill=Math.min(100,S.fill+12.5*dt)}
   else{if(!S.vzduch){S.ztrat++;play('hiss',.35)}S.vzduch+=dt;S.fill=Math.max(0,S.fill-(S.vzduch>.5?15:7)*dt);if(Math.random()<dt*40)S.bub.push({x:S.x+(Math.random()-.5)*20,y:KOSY-14,r:2+Math.random()*4})}
   if(S.fill>=100){S.done=true;S.end=t;const ms=Math.round(t-S.t0);$('#nmsg').innerHTML='🌊 <b>Nádrž plná za '+secs(ms)+'</b> · '+(S.ztrat?'vzduch přisál '+S.ztrat+'×':'bez jediné bubliny')+'. '+esc(verdict('nabirani',ms,[10000,13500,20000]));play('ding');if(ms<13500)confetti(70);skoreForm('nabirani',ms,$('#nres'))}
   else if(t-S.t0>60000){S.done=true;S.end=t;$('#nmsg').textContent='Minuta je pryč a nádrž pořád není plná. Zkus to znovu!'}
  }
  g.fillStyle='#16180f';g.fillRect(0,0,W,H);
  // nádrž nahoře
  g.fillStyle='#272a24';g.beginPath();g.roundRect(24,46,W-48,34,10);g.fill();g.fillStyle='#38bdf8';g.beginPath();g.roundRect(24,46,Math.max(0,(W-48)*S.fill/100),34,10);g.fill();g.fillStyle='#f4f3ec';g.font='700 16px system-ui,sans-serif';g.textAlign='center';g.fillText('Nádrž '+Math.floor(S.fill)+' %',W/2,69);
  // káď s vodou
  g.fillStyle='#0f1f3d';g.fillRect(KL,VRCH,KP-KL,DNO-VRCH);g.fillStyle='#1d6fb8';g.beginPath();g.moveTo(KL,DNO);for(let x=KL;x<=KP;x+=6)g.lineTo(x,hlad(x,t));g.lineTo(KP,DNO);g.closePath();g.fill();g.strokeStyle='#7dd3fc';g.lineWidth=3;g.beginPath();for(let x=KL;x<=KP;x+=6)x===KL?g.moveTo(x,hlad(x,t)):g.lineTo(x,hlad(x,t));g.stroke();
  // savice a koš
  g.strokeStyle='#374151';g.lineWidth=18;g.lineCap='round';g.beginPath();g.moveTo(W/2,96);g.quadraticCurveTo(S.x,130,S.x,KOSY-24);g.stroke();g.strokeStyle='#6b7280';g.lineWidth=2;g.stroke();
  g.fillStyle='#d4a017';g.beginPath();g.roundRect(S.x-15,KOSY-30,30,12,4);g.fill();g.fillStyle=S.t0&&!S.done&&!pod?'#ef4444':'#9ca3af';g.beginPath();g.roundRect(S.x-17,KOSY-19,34,36,6);g.fill();g.strokeStyle='#374151';g.lineWidth=2;for(let i=-9;i<=9;i+=6){g.beginPath();g.moveTo(S.x+i,KOSY-13);g.lineTo(S.x+i,KOSY+12);g.stroke()}
  for(const b of S.bub){b.y-=60*dt;g.fillStyle='#ffffffaa';g.beginPath();g.arc(b.x,b.y,b.r,0,7);g.fill()}S.bub=S.bub.filter(b=>b.y>hlad(b.x,t));
  g.strokeStyle='#1e40af';g.lineWidth=8;g.lineCap='butt';g.beginPath();g.moveTo(KL,VRCH);g.lineTo(KL,DNO);g.lineTo(KP,DNO);g.lineTo(KP,VRCH);g.stroke();
  if(S.t0&&!S.done){g.font='800 18px system-ui,sans-serif';g.textAlign='center';g.fillStyle=pod?'#4ade80':'#f87171';g.fillText(pod?'saje vodu':'PŘISÁVÁ VZDUCH!',W/2,106)}
  const el=S.t0?((S.done?S.end:t)-S.t0):0;g.font='700 18px system-ui,sans-serif';g.textAlign='left';g.fillStyle='#facc15';g.fillText('⏱ '+(el/1000).toFixed(1).replace('.',',')+' s',24,30);g.textAlign='right';g.fillStyle='#bcbfb1';g.fillText('💨 '+S.ztrat,W-24,30);
  requestAnimationFrame(f);
 })(performance.now());
}

// ---------- 🏁 Celý útok: všechny posty za sebou, jeden výsledný čas ----------
const UTK=[['kos','Koš',()=>openKos()],['savice','Savice',()=>openSavice()],['strojnik','Stroj',()=>openStroj()],['becka','Béčka',()=>openBecka()],['rozdelovac','Rozdělovač',()=>openRozd()],['terc','Proud',()=>openTerc()]],UTK_ZN=5000;
let utk=null;
const utkSoucet=()=>utk.casy.reduce((a,b)=>a+b,0)+utk.zn*UTK_ZN;
const utkNej=()=>{try{const x=JSON.parse(store.get('utok_nej')||'null');return x&&x.ms>0&&Array.isArray(x.casy)?x:null}catch{return null}};
const tymOsobak=()=>{const l=races().filter(counted).map(time);return l.length?Math.min(...l)*1000:null};
function openUtok(){
 utk=null;const n=utkNej(),o=tymOsobak();
 dlg('<h2>🏁 '+esc(T('utok','nadpis'))+'</h2><p class="small">'+esc(T('utok','navod'))+'</p><ol class="utk-l">'+UTK.map(([,n2],i)=>'<li><b>'+n2+'</b>'+(n?'<span class="mut">'+secs(n.casy[i]||0)+'</span>':'')+'</li>').join('')+'</ol>'+(n?'<p>Tvůj nejlepší útok: <b>'+secs(n.ms)+'</b></p>':'')+(o?'<p class="small mut">Váš osobák ze závodů je '+secs(o)+'. Na tolik to tady nikdo nedá, ale zkusit se to musí.</p>':'')+'<div class="row"><button class="pri" data-fun="utkgo">▶️ Na start!</button><button data-close>Zavřít</button></div>');
}
function utkStart(){utk={i:0,casy:[],zn:0,zije:true};utkHra()}
function utkHra(){UTK[utk.i][2]();utkHlava()}
// hlavička nad každou minihrou: kolikátý post a kolik je zatím naběhnuto
function utkHlava(){
 const d=$('#dlg');d.querySelector('.utk-h')?.remove();const p=document.createElement('p');p.className='utk-h';
 p.innerHTML='<b>Celý útok '+(utk.i+1)+' / '+UTK.length+'</b><span>zatím '+secs(utkSoucet())+'</span>';d.prepend(p);
}
// „Znovu“ uprostřed útoku stojí 5 s, jinak by se dal každý post opakovat, dokud nevyjde
function utkZnovu(){utk.zn++;utkHra()}
function utkCas(ms,el){
 utk.casy.push(Math.round(ms));const dal=UTK[utk.i+1];el.innerHTML='<p>'+UTK[utk.i][1]+': <b>'+secs(ms)+'</b> · celkem <b>'+secs(utkSoucet())+'</b></p><div class="row"><button class="pri" data-fun="utkdal">'+(dal?'Dál: '+dal[1]+' →':'🏁 Výsledek')+'</button></div>';
 const zn=[...$('#dlg').querySelectorAll('.row [data-fun="'+UTK[utk.i][0]+'"],#dlg [data-fun="sstart"]')];zn.forEach(b=>b.remove());el.querySelector('[data-fun=utkdal]').focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
}
function utkDal(){
 if(!utk)return;utk.i++;if(utk.i<UTK.length){utkHra();return}
 const u=utk,ms=utkSoucet(),n=utkNej(),lepsi=!n||ms<n.ms,o=tymOsobak();utk=null;if(lepsi)store.set('utok_nej',JSON.stringify({ms,casy:u.casy}));
 dlg('<h2>🏁 Celý útok za '+secs(ms)+'</h2><p>'+(n?lepsi?'<b>Nový osobní rekord!</b> O '+secs(n.ms-ms)+' lepší než minule.':'Na svůj rekord '+secs(n.ms)+' ti chybí <b>'+secs(ms-n.ms)+'</b>.':'<b>První útok je doma.</b> Teď ho zkus zlepšit.')+' '+esc(verdict('utok',ms,[40000,52000,70000]))+'</p><ol class="utk-l">'+UTK.map(([,n2],i)=>{const r=n?u.casy[i]-n.casy[i]:0;return '<li><b>'+n2+'</b><span>'+secs(u.casy[i])+(n&&r?' <span class="'+(r<0?'utk-ok':'utk-ne')+'">'+(r<0?'−':'+')+secs(Math.abs(r))+'</span>':'')+'</span></li>'}).join('')+(u.zn?'<li><b>Opakování '+u.zn+'×</b><span class="utk-ne">+'+u.zn*5+' s</span></li>':'')+'</ol>'+(o?'<p class="small mut">Do vašeho osobáku ze závodů ('+secs(o)+') chybí '+secs(Math.max(0,ms-o))+'.</p>':'')+'<div id="utkres"></div><div class="row"><button data-fun="utkgo">🔄 Ještě jednou</button><button data-close>Zavřít</button></div>');
 if(lepsi){confetti();fanfare()}else play('ding');skoreForm('utok',ms,$('#utkres'));
}
$('#dlg').addEventListener('close',()=>{utk=null});

// ---------- ovládání ----------
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fun]');if(!b)return;const f=b.dataset.fun,d=b.dataset;
 if(utk&&utk.i<UTK.length&&(f===UTK[utk.i][0]||f==='sstart'&&sav&&sav.t0&&!sav.done)){utkZnovu();return}
 ({excuse:()=>{const p=b.parentElement.querySelector('.fun-exc'),E=T('hanba','vymluvy');p.textContent='„'+E[Math.floor(Math.random()*E.length)]+'“'},
  fan:()=>fan(d.id,b),mascot:()=>{if(on('sezona')&&season()==='silvestr'){confetti(150);play('shot')}const s=b.querySelector('.fun-bubble'),Q=T('maskot','hlasky');s.textContent=Q[Math.floor(Math.random()*Q.length)];b.classList.remove('jump');void b.offsetWidth;b.classList.add('jump')},
  card:()=>openCard(d.id),cardedit:()=>openCardEdit(d.id),challenge:()=>challenge(d.id,b),game:openGame,pad:()=>pad(b),quiz:openQuiz,qa:()=>quizAnswer(+d.i),post:openPost,
  pa:()=>{pq.s[d.p]=(pq.s[d.p]||0)+1;pq.i++;postStep()},memory:openMemory,ma:()=>memAnswer(+d.i),wheel:openWheel,spin,meme:openMeme,mpic:()=>memePic(d.src),
  mdice:()=>memeDice('both'),mtext:()=>memeDice('text'),mcat:()=>{memeCat=d.c||'';document.querySelector('.fun-mcats').innerHTML=memeCatsHtml();memeDice('text')},mphoto:()=>memeDice('photo'),mdel:()=>memDelete(d.id,b),edit:()=>openEdit(d.k),ereset:()=>resetCfg(d.k,b),
  mdl:()=>memeOut('dl'),mshare:()=>memeOut('share'),vote:()=>vote(d.k,d.v,b),oscsave:()=>oscSave(d.open),snd:()=>{const o=soundOn();store.set('zvuk','1');SND[d.s]();if(!o)store.set('zvuk','0')},
  squirt:()=>squirt(),trailer,bingo:()=>openBingo(false),bcell:()=>bingoCell(+d.i),bnew:()=>openBingo(true),duel:openDuel,dpick:()=>duelPick(d.s),dnext:duelRound,
  terc:openTerc,savice:openSavice,proudy:openProudy,becka:openBecka,strojnik:openStroj,sestav:openSestav,rozdelovac:openRozd,kos:openKos,nabirani:openNab,utok:openUtok,utkgo:utkStart,utkdal:utkDal,sstart:saviceStart,scell:()=>saviceTap(+d.i,b),kom:openKom,komgo:()=>komGo(),komread:komRead,komrace:()=>komGo(d.id),vest:openVest,prez:openPrez,prezalt:()=>{if(prez){prez.k++;prezShow()}},prezcopy:()=>prezCopy(b),igcap:()=>openCap(d.id),igdice:capDice,igcopy:()=>capCopy(b),igback:()=>{if(cap)openDetail(cap.id)},pf:openPF,pfdice:()=>pfDice('both'),pfphoto:()=>pfDice('photo'),pftext:()=>pfDice('text'),pfpic:()=>pfPic(d.src),pfdl:()=>pfOut('dl'),pfshare:()=>pfOut('share'),zadd:openZedAdd,zheart:()=>zedHeart(d.id,b),zok:()=>zedApprove(d.id,b),zdel:()=>zedDelete(d.id,b),zedit:()=>openZedEdit(d.id),bedit:()=>openBoardEdit(d.g),bsave:()=>bSave(d.id,b),bdel:()=>bDel(d.id,b),bclear:()=>bClear(b),tozed:()=>document.getElementById('fun-zed')?.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'}),sound:()=>{store.set('zvuk',soundOn()?'0':'1');render()}}[f]||(()=>{}))();
});
window.Fun={page,dash,nextExtra,excuseBlock,onDetail,memberExtra,tipShare,on,squirt};
})();
