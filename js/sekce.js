// ---------- Jen pro členy: rámeček v menu, Můj přehled, Přijdu / nepřijdu, Moje výstroj a Ankety. Načte se až po přihlášení. ----------
// Soukromí hlídá databáze (RLS): nepřihlášený ani cizí účet z těchhle tabulek nic nedostane.
(()=>{
const nah=()=>typeof asVisitor!=='undefined'&&asVisitor;
const adm=()=>!!canWrite&&!nah();
const ja=()=>(!nah()&&session&&window.Pokuty&&Pokuty.state.me)||null;
const smi=()=>!!(ja()||adm());
const clen=id=>data.tym.find(m=>m.id===id),jm=m=>m?m.nick||m.name:'?';
const lidi=()=>data.tym.filter(m=>!zalozni(m));
const kc=n=>String(Math.round(+n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+'\u00a0Kč';
const D=()=>$('#dlg'),otevri=h=>{D().innerHTML=h;if(!D().open)D().showModal()};
const S={uc:null,ank:null,hl:null,vys:null,busy:false,err:'',msg:'',vse:false};
// dnešní akce zmizí hodinu po začátku
const poHodine=r=>{if(r.date!==today||!cas(r))return false;const [h,m]=r.start.split(':').map(Number),n=new Date();return n.getHours()*60+n.getMinutes()>h*60+m+60};
const akce=()=>data.zavody.filter(r=>r.date>=today&&(training(r)||!ran(r))&&!poHodine(r)).sort(byDate);
const zaDni=d=>Math.round((Date.parse(d)-Date.parse(today))/864e5);
const kdy=d=>{const n=zaDni(d);return n===0?'dnes':n===1?'zítra':n<5?'za '+n+' dny':'za '+n+' dní'};
const den=d=>new Date(d+'T12:00:00').toLocaleDateString('cs-CZ',{weekday:'long'});
const cas=r=>/^\d{1,2}:\d{2}$/.test(r.start||'')?r.start:'';

// ----- načtení -----
async function stahni(){
 const ids=akce().map(r=>r.id),q=[ids.length?sb.from('ucast').select('*').in('zavod',ids):Promise.resolve({data:[]}),sb.from('ankety').select('*').order('created_at',{ascending:false}),sb.from('ankety_hlasy').select('*'),ja()?sb.rpc('moje_vystroj'):Promise.resolve({data:[]})];
 const [u,a,h,v]=await Promise.all(q.map(x=>Promise.resolve(x).then(y=>y,()=>({error:1}))));
 const o={};if(!u.error&&Array.isArray(u.data))o.uc=u.data;if(!a.error&&Array.isArray(a.data))o.ank=a.data.sort((x,y)=>String(y.created_at).localeCompare(String(x.created_at)));if(!h.error&&Array.isArray(h.data))o.hl=h.data;if(!v.error&&Array.isArray(v.data))o.vys=v.data;
 o.err=u.error||a.error||h.error||v.error?'Něco se nepodařilo načíst. Zkontroluj připojení a otevři stránku znovu.':'';return o;
}
async function load(){
 if(S.busy||!sb||!session||!smi())return;S.busy=true;
 try{Object.assign(S,await stahni())}catch{S.err='Něco se nepodařilo načíst. Zkontroluj připojení a otevři stránku znovu.'}
 S.busy=false;S.nacteno=true;if(!rozepsano())render();else menu();
}
const chci=()=>{if(!S.nacteno&&!S.busy)queueMicrotask(load)};
async function obnov(){
 if(!S.nacteno||S.busy||!session||!smi())return {};const o=()=>JSON.stringify([S.uc,S.ank,S.hl,S.vys]),pred=o();
 try{Object.assign(S,await stahni())}catch{return {}}menu();return {zmena:o()!==pred};
}
function reset(){Object.assign(S,{uc:null,ank:null,hl:null,vys:null,nacteno:false,err:'',msg:'',vse:false})}

// ----- rámeček v menu -----
const dluh=()=>{const me=ja();return me&&Pokuty.state.loaded?Pokuty.state.pokuty.filter(p=>p.clen===me&&p.stav==='potvrzena').reduce((a,p)=>a+(+p.castka||0),0):0};
const bezOdpovedi=()=>{const me=ja();return me&&S.uc?akce().filter(r=>zaDni(r.date)<=14&&!stav(r,me)):[]};
const jde=a=>!a.zavrena&&(!a.konec||a.konec>=today);
const bezHlasu=()=>{const me=ja();return me&&S.ank&&S.hl?S.ank.filter(a=>jde(a)&&!S.hl.some(h=>h.anketa===a.id&&h.clen===me)):[]};
function menu(){
 const box=document.getElementById('mclen');if(!box)return;const on=!!session&&!!window.Pokuty&&Pokuty.state.loaded&&smi();if(box.hidden!==!on)box.hidden=!on;if(!on){$('#burger')?.classList.remove('tecka');return}chci();
 const me=ja(),q=h=>box.querySelector('a[href="#'+h+'"]'),uk=(h,v)=>{const a=q(h);if(a&&a.hidden!==!v)a.hidden=!v};
 uk('prehled',me);uk('vystroj',me);uk('poslat-fotku',me&&!canWrite);uk('vyzva',!!(window.Clenove&&Clenove.bezi()));
 const zn=(h,t,ti)=>{const a=q(h);if(!a)return;let e=a.querySelector('.mzn');if(!t){if(e)e.remove();return}if(!e){e=document.createElement('em');e.className='mzn';a.append(e)}if(e.textContent!==t)e.textContent=t;e.title=ti};
 const d=dluh(),u=bezOdpovedi().length,h=bezHlasu().length;
 zn('pokuty',d?kc(d):'','Tvůj dluh');zn('ucast',u?String(u):'','Čeká na tvoji odpověď');zn('ankety',h?String(h):'','Ještě jsi nehlasoval');
 const b=$('#burger');if(b){b.classList.toggle('tecka',u+h>0);b.setAttribute('aria-label',u+h?'Otevřít menu, něco čeká na tvoji odpověď':'Otevřít menu')}
}

// ----- kdo se dostane dovnitř -----
function brana(t){
 if(!session)return '<h1>'+t+'</h1><section class="card"><p>Tahle stránka je jen pro přihlášené členy týmu.</p><div class="row"><button class="pri" data-login>🔑 Přihlásit se</button></div></section>';
 if(!window.Pokuty||!Pokuty.state.loaded)return '<h1>'+t+'</h1><p class="mut">Načítám…</p>';
 if(!smi())return '<h1>'+t+'</h1><section class="card"><p>Tvůj účet <b>'+esc(session.user.email||'')+'</b> zatím není propojený s členem týmu.</p><p class="mut">Napiš správci, ať tě propojí s tvým jménem.</p></section>';
 chci();return '';
}
const chyba=()=>(S.err||S.msg?'<p class="pk-msg" role="alert">'+esc(S.msg||S.err)+'</p>':'');
const jenClen=t=>'<h1>'+t+'</h1><section class="card"><p>Tvůj účet správce není propojený s žádným členem týmu, proto tu nic není.</p><p class="mut small">Propojíš ho v Admin panelu v části Tým, oddíl Účty členů.</p></section>';

// ===================== Přijdu / nepřijdu =====================
const radek=(r,id)=>(S.uc||[]).find(x=>x.zavod===r.id&&x.clen===id);
const stav=(r,id)=>{const x=radek(r,id);return x?x.stav:going(r).includes(id)?'ano':''};
function ucKarta(r,det){
 if(!S.uc)return '';
 const me=ja(),mu=me?stav(r,me):'',vs=data.tym.filter(m=>!zalozni(m)||stav(r,m.id)),l=k=>vs.filter(m=>stav(r,m.id)===k),A=l('ano'),N=l('ne'),B=l('');
 const pz=m=>{const x=radek(r,m.id);return x&&x.pozn?' <span class="mut">('+esc(x.pozn)+')</span>':''},jmena=x=>x.map(m=>esc(jm(m))+pz(m)).join(', ');
 return '<section class="card uc" data-ucbox="'+esc(r.id)+'"'+(det?' data-det="1"':'')+'>'+(det?'<h3>'+(training(r)?'Přijdeš?':'Pojedeš?')+'</h3>':'<div class="uc-h"><div><b class="uc-n">'+esc(r.name)+'</b> <span class="badge" '+col(r)+'>'+esc(leagueLabel(r))+'</span><br><span class="mut small">'+den(r.date)+' '+day(r.date)+(cas(r)?' · '+cas(r):'')+' · <b>'+kdy(r.date)+'</b></span></div><button class="small" data-open="'+esc(r.id)+'">Detail</button></div>')+
  (me?'<div class="uc-b" role="group" aria-label="Přijdeš?"><button data-uc="ano" data-ucr="'+esc(r.id)+'" class="ano" aria-pressed="'+(mu==='ano')+'">✅ Přijdu</button><button data-uc="ne" data-ucr="'+esc(r.id)+'" class="ne" aria-pressed="'+(mu==='ne')+'">❌ Nepřijdu</button></div>'+
   (mu==='ne'?'<label class="uc-p small">Důvod (nepovinný)<input data-ucpozn="'+esc(r.id)+'" maxlength="80" autocomplete="off" placeholder="např. práce" value="'+esc((radek(r,me)||{}).pozn||'')+'"></label>':''):'')+
  '<div class="uc-l small"><p><b class="pk-ok-t">Přijde '+A.length+'</b>'+(A.length?': '+jmena(A):'')+'</p>'+(N.length?'<p><b class="pk-red">Nepřijde '+N.length+'</b>: '+jmena(N)+'</p>':'')+(B.length?'<p class="mut">Ještě nenapsali: '+B.map(m=>esc(jm(m))).join(', ')+'</p>':'')+'</div>'+
  (adm()?'<div class="row">'+(B.some(m=>m.id!==me)?'<button class="small" data-ucprip="'+esc(r.id)+'">📣 Připomenout '+B.filter(m=>m.id!==me).length+'</button>':'')+'<button class="small" data-ucza="'+esc(r.id)+'">Zapsat za někoho</button></div><p class="small" data-ucmsg="'+esc(r.id)+'" role="status"></p>':'')+'</section>';
}
function ucast(){
 const t='📅 Přijdu / nepřijdu',b=brana(t);if(b)return b;const l=akce(),blizko=l.filter((r,i)=>i<3||zaDni(r.date)<=45),uk=S.vse?l:blizko;
 return '<h1>'+t+'</h1><p class="mut">Ťukni, jestli přijdeš na trénink nebo závod. Vidí to jen tým a do dne akce to můžeš změnit.</p>'+chyba()+
  (!S.uc?(S.nacteno?'':'<p class="mut">Načítám…</p>'):l.length?'<div class="stack">'+uk.map(r=>ucKarta(r)).join('')+'</div>'+(l.length>uk.length?'<div class="row"><button data-ucvse>Ukázat další ('+(l.length-uk.length)+')</button></div>':''):'<section class="card"><p class="mut">V kalendáři zatím není žádný trénink ani závod.</p></section>');
}
const detail=r=>!session||!window.Pokuty||!Pokuty.state.loaded||!smi()||r.date<today||!training(r)&&ran(r)?'':(chci(),ucKarta(r,true));
function dash(){
 if(!session||!ja())return '';chci();const l=bezOdpovedi();if(!l.length)return '';
 return ucKarta(l[0]).replace('class="card uc"','class="card uc uc-d"')+(l.length>1?'<p class="small" style="margin:-4px 0 12px"><a href="#ucast">Čeká na tebe ještě '+(l.length-1)+' '+(l.length===2?'akce':l.length<6?'akce':'akcí')+' →</a></p>':'');
}
// překreslí jen karty jedné akce (na stránce i v otevřeném detailu závodu)
function ucZmena(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 document.querySelectorAll('[data-ucbox]').forEach(e=>{if(e.dataset.ucbox===id&&(e.dataset.det||!e.classList.contains('uc-d')))e.outerHTML=ucKarta(r,!!e.dataset.det)});menu();
}
async function ucUloz(id,kdo,co,pozn=''){
 const pred=(S.uc||[]).slice(),r=data.zavody.find(x=>x.id===id);if(!r||!kdo||!S.uc)return false;
 S.uc=pred.filter(x=>!(x.zavod===id&&x.clen===kdo));if(co)S.uc.push({zavod:id,clen:kdo,stav:co,pozn});ucZmena(id);
 let error;try{({error}=co?await sb.from('ucast').upsert({zavod:id,clen:kdo,stav:co,pozn},{onConflict:'zavod,clen'}):await sb.from('ucast').delete().eq('zavod',id).eq('clen',kdo))}catch(e){error=e}
 if(error){S.uc=pred;ucZmena(id);document.querySelectorAll('[data-ucbox]').forEach(e=>{if(e.dataset.ucbox===id)e.insertAdjacentHTML('beforeend','<p class="pk-msg" role="alert">Neuložilo se to. Zkontroluj signál a zkus to znovu.</p>')});return false}
 if(document.querySelector('.uc-d'))setTimeout(()=>{if(!rozepsano())render()},700);return true;
}
function ucZa(id){
 const r=data.zavody.find(x=>x.id===id);if(!r||!adm())return;
 otevri('<h2>Zapsat za někoho</h2><p class="mut small">'+esc(r.name)+', '+day(r.date)+'. Hodí se, když ti člen napíše jinam.</p><div data-uczaf="'+esc(id)+'">'+data.tym.map(m=>{const s=stav(r,m.id);return '<div class="pk-row"><b>'+esc(m.name)+'</b><div class="row">'+[['ano','Přijde'],['ne','Nepřijde'],['','–']].map(([k,t])=>'<button class="small'+(s===k?' on':'')+'" data-uczak="'+k+'" data-uczam="'+esc(m.id)+'" aria-pressed="'+(s===k)+'"'+(k?'':' aria-label="Bez odpovědi"')+'>'+t+'</button>').join('')+'</div></div>'}).join('')+'</div><div class="row"><button data-close>Zavřít</button></div>');
}
// upozornění vybraným členům: vrátí větu, komu přišlo a kdo ho nemá zapnuté
async function posli(ids,nadpis,text,url){
 const ok=[],no=[],bad=[];for(const id of ids){try{(await Extra.pushTo(id,nadpis,text,url))?ok.push(jm(clen(id))):no.push(jm(clen(id)))}catch{bad.push(jm(clen(id)))}}
 return (ok.length?'✓ Odesláno: '+ok.join(', ')+'. ':'')+(no.length?'Nemají zapnutá upozornění: '+no.join(', ')+'. ':'')+(bad.length?'Nepovedlo se: '+bad.join(', ')+'.':'');
}
async function ucPrip(id,b){
 const r=data.zavody.find(x=>x.id===id),l=lidi().filter(m=>!stav(r,m.id)&&m.id!==ja()).map(m=>m.id),m=[...document.querySelectorAll('[data-ucmsg]')].find(x=>x.dataset.ucmsg===id);
 if(!l.length){if(m)m.textContent='Všichni ostatní už odpověděli.';return}
 if(!confirm('Poslat upozornění těm, kdo ještě nenapsali? ('+l.map(i=>jm(clen(i))).join(', ')+')'))return;b.disabled=true;if(m)m.textContent='Odesílám…';
 const t=await posli(l,training(r)?'Přijdeš na trénink?':'Pojedeš na závod?',r.name+', '+den(r.date)+' '+day(r.date)+(cas(r)?' v '+cas(r):'')+'. Klepni a napiš, jestli přijdeš.','/#ucast');b.disabled=false;if(m)m.textContent=t;
}

// ===================== Ankety =====================
function ankKarta(a){
 const me=ja(),mo=Array.isArray(a.moznosti)?a.moznosti:[],h=(S.hl||[]).filter(x=>x.anketa===a.id&&clen(x.clen)),muj=me&&h.find(x=>x.clen===me),bezi=jde(a),vid=!!(muj||!bezi||adm()),max=Math.max(1,...mo.map((_,i)=>h.filter(x=>x.volba===i).length)),cel=h.length;
 return '<section class="card ank" data-ankbox="'+esc(a.id)+'"><h2>'+esc(a.otazka)+'</h2><div class="ank-l">'+mo.map((t,i)=>{const l=h.filter(x=>x.volba===i),v=muj&&muj.volba===i,in_='<span class="ank-t">'+(v?'✅ ':'')+esc(t)+'</span>'+(vid?'<b>'+l.length+'</b><i style="width:'+(cel?Math.round(l.length/max*100):0)+'%"></i>':'');
   return (bezi&&me?'<button class="ank-o" data-ank="'+esc(a.id)+'" data-ankv="'+i+'" aria-pressed="'+!!v+'">'+in_+'</button>':'<div class="ank-o'+(v?' ja':'')+'">'+in_+'</div>')+(vid&&l.length?'<p class="mut small ank-k">'+l.map(x=>esc(jm(clen(x.clen)))).join(', ')+'</p>':'')}).join('')+'</div>'+
  '<p class="mut small">'+(bezi?(a.konec?'Do '+day(a.konec)+'. ':'')+(vid?'Hlasovalo '+cel+' z '+lidi().length+'. '+(me?'Hlas můžeš do konce změnit.':''):'Výsledky uvidíš, až budeš hlasovat.')+' Hlasování není tajné.':'Anketa skončila. Hlasovalo '+cel+' z '+lidi().length+'.')+'</p>'+
  (adm()?'<div class="row">'+(bezi?'<button class="small" data-ankpush="'+esc(a.id)+'">📣 Dát vědět, kdo nehlasoval</button><button class="small" data-ankzav="1" data-anki="'+esc(a.id)+'">Ukončit</button>':'<button class="small" data-ankzav="" data-anki="'+esc(a.id)+'">Znovu otevřít</button>')+'<button class="small" data-ankdel="'+esc(a.id)+'">Smazat</button></div><p class="small" data-ankmsg="'+esc(a.id)+'" role="status"></p>':'')+'</section>';
}
function ankety(){
 const t='📊 Ankety',b=brana(t);if(b)return b;const l=S.ank||[],bezi=l.filter(jde),stare=l.filter(a=>!jde(a));
 return '<h1>'+t+'</h1><p class="mut">Hlasování jen pro tým. Každý má jeden hlas.</p>'+chyba()+(adm()?'<div class="row"><button class="pri" data-anknew>+ Nová anketa</button></div>':'')+
  (!S.ank?(S.nacteno?'':'<p class="mut">Načítám…</p>'):(bezi.length?bezi.map(ankKarta).join(''):'<section class="card"><p class="mut">Teď se o ničem nehlasuje.</p></section>')+(stare.length?'<details class="card"><summary><b>Skončené ankety ('+stare.length+')</b></summary>'+stare.map(ankKarta).join('')+'</details>':''));
}
function ankForm(){
 const pole=i=>'<label class="full">'+(i+1)+'. možnost<input name="m" maxlength="60" autocomplete="off"'+(i<2?' required':'')+'></label>';
 otevri('<h2>📊 Nová anketa</h2><form id="ankf" class="xform"><label class="full">Na co se ptáš<input name="otazka" minlength="3" maxlength="160" required autocomplete="off" placeholder="např. Kam pojedeme na výlet?"></label><div class="full ank-p" style="display:grid;gap:8px">'+[0,1,2].map(pole).join('')+'</div><div class="row full"><button type="button" class="small" data-ankpole>+ Další možnost</button></div><label>Hlasuje se do (nepovinné)<input type="date" name="konec" min="'+today+'"></label><div class="row full"><button class="pri">Založit anketu</button><button type="button" data-close>Zrušit</button></div><p class="small full" id="ankm" role="alert"></p></form>');
}
async function ankUloz(f){
 const m=$('#ankm'),b=f.querySelector('.pri'),mo=[...f.querySelectorAll('[name=m]')].map(i=>i.value.trim()).filter(Boolean),ot=f.otazka.value.trim();
 if(ot.length<3){m.textContent='Napiš otázku.';return}if(mo.length<2){m.textContent='Napiš aspoň dvě možnosti.';return}if(new Set(mo.map(x=>x.toLowerCase())).size<mo.length){m.textContent='Dvě možnosti jsou stejné.';return}
 b.disabled=true;const {error}=await sb.from('ankety').insert({otazka:ot,moznosti:mo,konec:f.konec.value||null}).then(x=>x,e=>({error:e}));
 if(error){b.disabled=false;m.textContent='Uložení se nepovedlo. Zkus to za chvíli.';return}D().close();await znovu();
}
async function znovu(){try{Object.assign(S,await stahni())}catch{}render()}
async function hlasuj(id,v){
 const me=ja(),pred=(S.hl||[]).slice();if(!me||!S.hl)return;S.msg='';S.hl=pred.filter(x=>!(x.anketa===id&&x.clen===me)).concat({anketa:id,clen:me,volba:v});render();
 const {error}=await sb.from('ankety_hlasy').upsert({anketa:id,clen:me,volba:v},{onConflict:'anketa,clen'}).then(x=>x,e=>({error:e}));if(error){S.hl=pred;S.msg='Hlas se neuložil. Anketa možná mezitím skončila, nebo vypadl signál.';render()}
}

// ===================== Moje výstroj =====================
const vysR=()=>S.vys.map(g=>{const po=g.dalsi&&g.dalsi<=today;return '<div class="pk-row"><div><b>'+esc(g.typ||'Výstroj')+'</b>'+(g.vel?' · vel. '+esc(g.vel):'')+(g.inv?' · č. '+esc(g.inv):'')+'<br><span class="mut small">'+[g.od&&'máš od '+day(g.od),g.dalsi&&(po?'kontrola měla být '+day(g.dalsi):'kontrola '+day(g.dalsi)),g.stav==='oprava'&&'čeká na opravu'].filter(Boolean).join(' · ')+'</span></div></div>'}).join('');
function vystroj(){
 const t='🧰 Moje výstroj',b=brana(t);if(b)return b;if(!ja())return jenClen(t);
 return '<h1>'+t+'</h1><p class="mut">Co máš půjčené od sboru.</p>'+chyba()+'<section class="card">'+(!S.vys?(S.nacteno?'<p class="mut">Nepodařilo se načíst.</p>':'<p class="mut">Načítám…</p>'):S.vys.length?vysR():'<p>Zatím nemáš nic zapsané.</p>')+'</section><p class="mut small">Když tu něco nesedí nebo je potřeba opravit, napiš správci.</p>';
}

// ===================== Můj přehled =====================
let push='';
const nactiPush=()=>{if(push||!window.Extra||!Extra.pushState)return;push='…';Promise.race([Extra.pushState(),new Promise(k=>setTimeout(()=>k('nelze'),4000))]).then(s=>{push=s;if(pageRaw()==='prehled'&&!rozepsano())render()},()=>{push='nelze'})};
function dochazkaMoje(me){
 for(const y of [today.slice(0,4),String(+today.slice(0,4)-1)]){const t=data.zavody.filter(r=>training(r)&&r.date<=today&&r.date.startsWith(y)&&attendees(r).length),z=races().filter(r=>ran(r)&&r.date.startsWith(y));if(t.length||z.length)return {y,t:t.length,tj:t.filter(r=>attendees(r).includes(me)).length,z:z.length,zj:z.filter(r=>lineup(r).includes(me)).length}}
 return null;
}
function prehled(){
 const t='👤 Můj přehled',b=brana(t);if(b)return b;const me=ja();if(!me)return jenClen(t);nactiPush();
 const m=clen(me),d=dluh(),h=dochazkaMoje(me),l=akce().slice(0,3),v=window.Clenove&&Clenove.bezi()?Clenove.moje():null,an=bezHlasu(),app=window.Extra&&Extra.standalone();
 const dl=(i,n,val,extra,kam)=>'<a class="tile hov" href="#'+kam+'"><i>'+i+'</i><span>'+n+'</span><b>'+val+'</b>'+(extra?'<div class="small mut">'+extra+'</div>':'')+'</a>';
 return '<h1>'+t+'</h1><p class="mut">Ahoj, '+esc(jm(m))+'! Tady je všechno, co se týká tebe.</p>'+chyba()+
  '<div class="tiles pr-t">'+dl('💰','Dluh',kc(d),d?'zaplať správci':'nic nedlužíš','pokuty')+
   (h?dl('🏋️','Tréninky '+h.y,h.t?Math.round(h.tj/h.t*100)+' %':'–',h.t?'byl jsi na '+h.tj+' z '+h.t:'docházka není zapsaná','denik')+dl('🏁','Závody '+h.y,h.zj+' / '+h.z,'závodů s tebou','statistiky'):'')+
   (v?dl('❄️','Zimní výzva',v.i>=0?(v.i+1)+'. místo':'–',v.i>=0?v.cas:'zatím nic zapsaného','vyzva'):'')+
   (S.vys?dl('🧰','Výstroj',String(S.vys.length),S.vys.length?'půjčených kusů':'nic zapsaného','vystroj'):'')+
   (S.ank?dl('📊','Ankety',String(an.length),an.length?'čeká na tvůj hlas':'nic nečeká','ankety'):'')+'</div>'+
  '<h2 style="margin-top:20px">Co tě čeká</h2>'+(!S.uc?'<p class="mut">'+(S.nacteno?'Nepodařilo se načíst.':'Načítám…')+'</p>':l.length?'<div class="stack">'+l.map(r=>ucKarta(r)).join('')+'</div><div class="row"><a class="btn" href="#ucast">Všechny akce</a></div>':'<section class="card"><p class="mut">V kalendáři zatím nic není.</p></section>')+
  '<section class="card"><h2>🔔 Upozornění v telefonu</h2>'+(push==='zapnuto'?'<p>✅ Máš je zapnutá. Dozvíš se hned o závodech, výsledcích i pokutách.</p>':push==='…'||!push?'<p class="mut">Zjišťuji…</p>':app?'<p>Nemáš je zapnutá. Když je zapneš, dozvíš se hned o závodech, výsledcích i pokutách.</p><div class="row"><button class="pri" data-xnotif>🔔 Zapnout upozornění</button></div>':'<p>Fungují, když máš web přidaný na ploše telefonu a otevřeš ho odtamtud.</p><div class="row"><button data-xinst>📲 Jak na to</button></div>')+'</section>'+
  '<section class="card"><h2>⚡ Rychlé akce</h2><div class="row">'+(v?'<button class="pri" data-vyz-new>+ Zapsat trénink do výzvy</button>':'')+(canWrite?'':'<button data-fot-posli>📷 Poslat fotku do galerie</button>')+'<a class="btn" href="#clen-'+esc(me)+'">Moje karta</a></div></section>';
}
const stranka=k=>({prehled,ucast,ankety,vystroj,vyzva:()=>{const t='❄️ Zimní výzva',b=brana(t);return b||(window.Clenove?Clenove.stranka():'<h1>'+t+'</h1><p class="mut">Načítám…</p>')}})[k]();

// ----- ovládání -----
document.addEventListener('click',async e=>{
 const q=s=>e.target.closest(s);let b;
 if(b=q('#mclen a[href="#poslat-fotku"]')){e.preventDefault();return}
 if(b=q('[data-uc]')){const id=b.dataset.ucr,me=ja(),r=data.zavody.find(x=>x.id===id);if(!me||!r||(radek(r,me)||{}).stav===b.dataset.uc)return;ucUloz(id,me,b.dataset.uc);return}
 if(q('[data-ucvse]')){S.vse=true;render();return}
 if(b=q('[data-ucprip]')){ucPrip(b.dataset.ucprip,b);return}
 if(b=q('[data-ucza]')){ucZa(b.dataset.ucza);return}
 if(b=q('[data-uczam]')){const id=b.closest('[data-uczaf]').dataset.uczaf;b.disabled=true;if(await ucUloz(id,b.dataset.uczam,b.dataset.uczak)&&D().open&&D().querySelector('[data-uczaf]'))ucZa(id);else b.disabled=false;return}
 if(q('[data-anknew]')){ankForm();return}
 if(q('[data-ankpole]')){const p=document.querySelector('.ank-p'),n=p.children.length;if(n<8)p.insertAdjacentHTML('beforeend','<label class="full">'+(n+1)+'. možnost<input name="m" maxlength="60" autocomplete="off"></label>');if(n>=7)q('[data-ankpole]').hidden=true;p.lastElementChild.querySelector('input').focus();return}
 if(b=q('[data-ank]')){hlasuj(b.dataset.ank,+b.dataset.ankv);return}
 if(b=q('[data-anki]')){b.disabled=true;S.msg='';const o=b.dataset.ankzav?{zavrena:true}:{zavrena:false,konec:null},{error}=await sb.from('ankety').update(o).eq('id',b.dataset.anki);if(error)S.msg='Uložení se nepovedlo. Zkus to znovu.';await znovu();return}
 if(b=q('[data-ankdel]')){if(!confirm('Smazat anketu i s hlasy?'))return;b.disabled=true;S.msg='';const {error}=await sb.from('ankety').delete().eq('id',b.dataset.ankdel);if(error)S.msg='Smazání se nepovedlo. Zkus to znovu.';await znovu();return}
 if(b=q('[data-ankpush]')){
  const id=b.dataset.ankpush,a=S.ank.find(x=>x.id===id),l=lidi().filter(m=>m.id!==ja()&&!S.hl.some(h=>h.anketa===id&&h.clen===m.id)).map(m=>m.id),m=[...document.querySelectorAll('[data-ankmsg]')].find(x=>x.dataset.ankmsg===id);
  if(!l.length){m.textContent='Všichni ostatní už hlasovali.';return}if(!confirm('Poslat upozornění těm, kdo ještě nehlasovali? ('+l.map(i=>jm(clen(i))).join(', ')+')'))return;
  b.disabled=true;m.textContent='Odesílám…';const t=await posli(l,'Nová anketa',a.otazka+' Klepni a hlasuj.','/#ankety');b.disabled=false;m.textContent=t;
 }
});
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-ucpozn]');if(i&&ja())ucUloz(i.dataset.ucpozn,ja(),'ne',i.value.trim().slice(0,80))});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('[data-ucpozn]'))e.target.blur()});
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')==='ankf'){e.preventDefault();ankUloz(e.target)}});
window.Sekce={stranka,menu,dash,detail,obnov,reset};
})();
