// ---------- 💰 Pokuty: sazebník, pokuty, pokladna, účty členů ----------
// Správce (tabulka admins) vidí a zapisuje vše. Člen se svým účtem vidí jen své potvrzené a zaplacené pokuty.
// Soukromí hlídá databáze (RLS), web jen zobrazuje to, co databáze pošle.
(()=>{
const P={nam:[],stav:null,ucty:[],katalog:[],pokuty:[],pokladna:[],cfg:{},me:null,loaded:false,loading:false,tab:'prehled',rp:{m:'month',o:0},f:'vse',dl:false,msg:'',err:''};
const client=()=>{try{return typeof sb!=='undefined'?sb:null}catch{return null}};
const sess=()=>{try{return typeof session!=='undefined'?session:null}catch{return null}};
const isA=()=>{try{return !!(canWrite&&sess())}catch{return false}};
const kc=n=>String(Math.round(+n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+'\u00a0Kč';
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const sumOf=l=>l.reduce((a,p)=>a+(+p.castka||0),0);
const memb=id=>(data.tym||[]).find(m=>m.id===id);
const nm=id=>memb(id)?memb(id).name:'(smazaný člen)';
const access=()=>!!(sess()&&(isA()||P.me));
const DEFAULTS=[
 ['Pozdní příchod do 10 min','',50,'jednorazova','',''],
 ['Pozdní příchod nad 10 min','',100,'jednorazova','',''],
 ['Úrok z úroků','',10,'jednorazova','',''],
 ['Blbost','prodloužení výsledného času útoku vlastní chybou nebo blbostí',50,'jednorazova','','chyba'],
 ['Červený praporek','',250,'jednorazova','',''],
 ['Prostřik za každou jednu sekundu','',50,'jednorazova','','prostrik'],
 ['Dřívější odchod','Předem nenahlášený dřívější odchod z tréninku (4 h předem)',50,'jednorazova','',''],
 ['Pozdní omluvení tréninku','min. 2 dny předem',50,'jednorazova','','omluva_trenink',2],
 ['Pozdní omluvení ze soutěže','min. 4 dny předem',100,'jednorazova','','omluva_zavod',4],
 ['Neomluvená absence na tréninku','Nepřišel a neomluvil se',50,'jednorazova','','neomluva_trenink'],
 ['Neomluvená absence na soutěži','Nepřijel a neomluvil se',100,'jednorazova','','neomluva_zavod'],
 ['Týdenní úrok','Za každý započatý týden dluhu',20,'jednorazova','','']
];

// ----- načítání a zápis -----
async function sel(t){const {data:rows,error}=await client().from(t).select('id,data');if(error)throw error;return rows||[]}
async function loadAll(){
 const [k,p,b]=await Promise.all([sel('pokuty_katalog'),sel('pokuty'),isA()?sel('pokladna'):Promise.resolve([])]);
 const cfg=k.find(r=>r.id==='_nastaveni');P.cfg=cfg?cfg.data:{};
 P.katalog=k.filter(r=>r.id!=='_nastaveni').map(r=>({...r.data,id:r.id})).sort((a,b)=>(a.poradi??1e9)-(b.poradi??1e9));
 P.pokuty=p.map(r=>({...r.data,id:r.id}));P.pokladna=b.map(r=>({...r.data,id:r.id}));
 await loadNam();
 if(isA()){await loadReg();await loadOml()}
}
// nesouhlasy s pokutou a zůstatek pokladny pro členy (jen když ho správce u cíle povolil); když chybí, web jede dál bez nich
async function loadNam(){
 try{const {data:n,error}=await client().from('pokuty_namitky').select('*');if(!error&&Array.isArray(n))P.nam=n}catch{}
 if(!isA()&&P.cfg.cil&&P.cfg.cil.clenum)try{const {data:s,error}=await client().rpc('pokladna_stav');if(!error&&s!=null&&isFinite(s))P.stav=+s}catch{}
}
// kdo z propojených e-mailů se už zaregistroval (smí se ptát jen správce); když se to nepovede zjistit, nic se neukáže
async function loadReg(){
 try{const {data:d,error}=await client().rpc('ucty_registrovane');if(!error&&Array.isArray(d))P.reg=d.map(x=>String(x).toLowerCase()).sort()}catch{}
}
// pozdní omluvy z „Přijdu / nepřijdu“ (jestli přišly pozdě, určuje databáze podle lhůty v sazebníku)
async function loadOml(){
 try{const {data:o,error}=await client().from('ucast').select('*').eq('pozde',true);if(!error&&Array.isArray(o))P.oml=o.filter(x=>x.stav==='ne').sort((a,b)=>(a.zavod+a.clen).localeCompare(b.zavod+b.clen))}catch{}
 // kdo nepřišel a neomluvil se (počítá databáze ze zapsané docházky a odpovědí)
 try{const {data:o,error}=await client().rpc('neomluvene');if(!error&&Array.isArray(o))P.neo=o}catch{}
 // kdo přišel, ale předem se vůbec neozval
 try{const {data:o,error}=await client().rpc('neodpovedeli');if(!error&&Array.isArray(o))P.nod=o}catch{}
}
// za jednu akci jen jedna pokuta: buď pozdní omluva, nebo neomluvená absence
const uzAbs=(zav,cl)=>P.pokuty.some(p=>['potvrzena','zaplacena','zolik'].includes(p.stav)&&/^(ne)?omluva:/.test(p.zdroj||'')&&p.zdroj.split(':')[2]===zav&&p.zdroj.split(':')[3]===cl);
const jeReg=u=>!!P.reg&&P.reg.includes(String(u.email).toLowerCase());
function reset(){Object.assign(P,{nam:[],oml:[],neo:[],nod:[],stav:null,reg:null,ucty:[],katalog:[],pokuty:[],pokladna:[],cfg:{},me:null,loaded:false,err:'',msg:''})}
async function init(){
 const c=client(),s=sess();if(!c||!s){reset();return}
 P.loading=true;P.err='';
 try{
  const {data:u,error}=await c.from('pokuty_ucty').select('email,clen');if(error)throw error;
  P.ucty=u||[];const em=String(s.user.email||'').toLowerCase();
  P.me=((P.ucty).find(x=>String(x.email).toLowerCase()===em)||{}).clen||null;
  if(isA()||P.me)await loadAll();
 }catch(e){P.err='Pokuty se nepodařilo načíst: '+(e.message||e)}
 P.loading=false;P.loaded=true;render();
}
async function put(t,id,o){const prev=t==='pokuty'?P.pokuty.find(x=>x.id===id):null;const {error}=await client().from(t).upsert({id,data:o});if(error)throw error;if(t==='pokuty'&&o&&o.stav==='potvrzena'&&(!prev||(prev.stav!=='potvrzena'&&prev.stav!=='zaplacena'))&&window.Extra&&Extra.fineAdded)try{Extra.fineAdded({...o,id})}catch{}
 // dluh se přepnul na zaplaceno: dát vědět tomu, čí pokuta to je (vrácená platba zprávu zruší, pokud ještě neodešla)
 if(t==='pokuty'&&prev&&o&&prev.stav!==o.stav&&window.Extra&&Extra.finePaid)try{if(prev.stav==='potvrzena'&&o.stav==='zaplacena')Extra.finePaid({...o,id});else if(prev.stav==='zaplacena')Extra.finePaid({...o,id},true)}catch{}
}
async function del(t,id){const {error}=await client().from(t).delete().eq('id',id);if(error)throw error}
async function run(fn,keep){
 try{await fn();await loadAll();P.msg=''}catch(e){P.msg='Uložení se nepovedlo: '+(e.message||e)}
 render();if(keep)keep();
}

// ----- výpočty -----
const dluh=id=>sumOf(P.pokuty.filter(p=>p.clen===id&&p.stav==='potvrzena'));
const zapl=id=>sumOf(P.pokuty.filter(p=>p.clen===id&&p.stav==='zaplacena'));
const bal=()=>P.pokladna.reduce((a,x)=>a+(x.typ==='vydaj'?-1:1)*(+x.castka||0),0);
const label=p=>esc(p.nazev||'Pokuta');
const isSub=m=>!!m&&zalozni(m);
const hraci=(keep)=>(data.tym||[]).filter(m=>!isSub(m)||(keep&&keep(m)));
// úrok se počítá jen z pokut s datem od tohoto dne (starší dluhy ho nemají), datum jde změnit v záložce Návrhy
const UROK_OD='2027-01-01';
const urokOd=()=>P.cfg.urokOd||UROK_OD;
// prostřik: chyba „prostřik“ zapsaná u závodu, platí se za každou celou sekundu rozdílu mezi proudy
const bezH=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const poznChyby=(r,m)=>String((r.errNotes&&r.errNotes[m])||'');
const jeProstrik=(r,m)=>bezH(poznChyby(r,m)).includes('prostrik');
const jenProstrik=(r,m)=>jeProstrik(r,m)&&!bezH(poznChyby(r,m)).replace(/prostrik[a-z]*/g,'').replace(/[^a-z]/g,'');
function prostrik(r,m){
 const l=num(r.left),p=num(r.right);if(!l||!p||!jeProstrik(r,m))return null;
 // zapsaný u obou proudařů: platí jen ten na pomalejší straně
 const c=memb(m),role=c?postV(r,c):'',rychlejsi=l<p?'Levý proud':'Pravý proud';
 if(role===rychlejsi&&errWhos(r).filter(x=>jeProstrik(r,x)).length>1)return {s:0,d:0};
 const d=Math.abs(l-p);return {d,s:Math.floor(d+1e-6)};
}
function suggestions(){
 const od=P.cfg.od;if(!od)return [];
 const kChyba=P.katalog.filter(k=>k.auto==='chyba'),kPro=P.katalog.filter(k=>k.auto==='prostrik'),kAbs=P.katalog.filter(k=>k.auto==='absence');
 const done=new Set(P.pokuty.map(p=>p.zdroj).filter(Boolean)),out=[];
 for(const r of races()){
  if(String(r.date)<od||String(r.date)>today)continue;
  for(const k of kChyba)for(const m of errWhos(r)){if(isSub(memb(m))||(kPro.length&&jenProstrik(r,m)&&prostrik(r,m)))continue;const z='chyba:'+k.id+':'+r.id+':'+m;if(done.has(z))continue;
   out.push({z,k,clen:m,r,note:(r.errNotes&&r.errNotes[m])||'',why:'Chyba v závodě'})}
  for(const k of kPro)for(const m of errWhos(r)){if(isSub(memb(m)))continue;const x=prostrik(r,m),z='prostrik:'+k.id+':'+r.id+':'+m;if(!x||!x.s||done.has(z))continue;
   const vyp='rozdíl proudů '+x.d.toFixed(2).replace('.',',')+' s = '+x.s+' × '+kc(k.castka);
   out.push({z,k:{...k,castka:x.s*k.castka},clen:m,r,note:vyp,why:'Prostřik',line:'Prostřik: '+r.name+', '+day(r.date)+' · '+vyp})}
  if(kAbs.length&&lineup(r).length)for(const m of data.tym){if(isSub(m)||skipAbs(m)||lineup(r).includes(m.id))continue;
   for(const k of kAbs){const z='absence:'+k.id+':'+r.id+':'+m.id;if(!done.has(z))out.push({z,k,clen:m.id,r,note:'',why:'Chyběl na závodě'})}}
 }
 for(const u of P.oml||[]){
  const r=(data.zavody||[]).find(x=>x.id===u.zavod),m=memb(u.clen);if(!r||!m||isSub(m)||String(r.date)<od||uzAbs(u.zavod,u.clen))continue;
  const dn=u.omluveno_at?new Date(u.omluveno_at).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'}):today,t=r.name+', '+day(r.date)+' · omluva '+day(dn)+(u.lhuta?', lhůta byla do '+day(u.lhuta):'');
  for(const k of P.katalog.filter(k=>k.auto===(training(r)?'omluva_trenink':'omluva_zavod'))){const z='omluva:'+k.id+':'+r.id+':'+m.id;if(!done.has(z))out.push({z,k,clen:m.id,r:{id:r.id,name:r.name,date:dn},note:t,why:'Pozdní omluva',line:'Pozdní omluva: '+t+(u.pozn?' · „'+u.pozn+'“':'')})}
 }
 for(const u of P.neo||[]){
  const r=(data.zavody||[]).find(x=>x.id===u.zavod),m=memb(u.clen);if(!r||!m||uzAbs(u.zavod,u.clen))continue;const t=r.name+', '+day(r.date)+' · '+(u.rekl==='ano'?'napsal „přijdu“, ale '+(training(r)?'na tréninku nebyl':'v sestavě není'):'neozval se a '+(training(r)?'na tréninku nebyl':'v sestavě není'));
  for(const k of P.katalog.filter(k=>k.auto===(training(r)?'neomluva_trenink':'neomluva_zavod'))){const z='neomluva:'+k.id+':'+r.id+':'+m.id;if(!done.has(z))out.push({z,k,clen:m.id,r,note:t,why:'Neomluvená absence',line:t})}
 }
 // přišel, ale předem se vůbec neozval
 for(const u of P.nod||[]){
  const r=(data.zavody||[]).find(x=>x.id===u.zavod);if(!r||!memb(u.clen))continue;const t=r.name+', '+day(r.date)+' · přišel, ale předem se neozval';
  for(const k of P.katalog.filter(k=>k.auto==='neodpoved')){const z='neodpoved:'+k.id+':'+r.id+':'+u.clen;if(!done.has(z))out.push({z,k,clen:u.clen,r,note:t,why:'Neodpověděl',line:t})}
 }
 const kUrok=P.katalog.filter(k=>k.auto==='urok');
 if(kUrok.length){
  const uid=new Set(kUrok.map(k=>k.id)),isU=p=>uid.has(p.katalogId)||String(p.zdroj||'').startsWith('urok:');
  const uo=urokOd(),d=new Date((uo>od?uo:od)+'T12:00:00');d.setDate(d.getDate()+((7-d.getDay())%7));
  for(;;d.setDate(d.getDate()+7)){
   const S=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(S>today)break;
   for(const m of hraci()){
    const base=P.pokuty.filter(p=>p.clen===m.id&&(p.stav==='potvrzena'||p.stav==='zaplacena')&&String(p.datum)>=uo&&String(p.datum)<S&&!isU(p)&&(p.stav==='potvrzena'||String(p.zaplaceno||'')>S));
    if(!base.length)continue;
    for(const k of kUrok){const z='urok:'+k.id+':'+S+':'+m.id;if(!done.has(z))out.push({z,k,clen:m.id,r:{id:'',name:'',date:S},note:'dluh '+kc(sumOf(base)),why:'Týdenní úrok',line:'Týdenní úrok k neděli '+day(S)+' · dluh '+kc(sumOf(base))})}
   }
  }
 }
 return out.sort((a,b)=>String(b.r.date).localeCompare(String(a.r.date)));
}
const mkFine=(o)=>({potvrzeno:today,clen:o.clen,katalogId:o.katalogId||'',nazev:o.nazev,castka:+o.castka,datum:o.datum||today,zavod:o.zavod||'',poznamka:o.poznamka||'',stav:o.stav||'potvrzena',zdroj:o.zdroj||'rucne',vytvoril:(sess()?.user?.email)||''});

// ----- sleva za rychlé zaplacení a žolík -----
const jeUrok=p=>String(p.zdroj||'').startsWith('urok:')||(P.katalog.find(k=>k.id===p.katalogId)||{}).auto==='urok';
const slevaDo=p=>{const s=P.cfg.sleva;if(!s||!(+s.proc>0)||p.stav!=='potvrzena'||!p.potvrzeno||jeUrok(p))return '';const d=new Date(Date.parse(p.potvrzeno)+s.dny*864e5).toISOString().slice(0,10);return d>=today?d:''};
const cenaTed=p=>slevaDo(p)?Math.round(p.castka*(1-P.cfg.sleva.proc/100)):+p.castka||0;
const zaDen=d=>{const n=Math.round((Date.parse(d)-Date.parse(today))/864e5);return n===0?'ještě dnes':n===1?'do zítřka':'do '+day(d).replace(/ \d{4}$/,'')};
const slevaTxt=l=>{const s=l.filter(slevaDo);if(!s.length)return '';const d=s.map(slevaDo).sort()[0];return 'Když to stihneš '+zaDen(d)+', zaplatíš jen <b>'+kc(l.reduce((a,p)=>a+cenaTed(p),0))+'</b>. '};
const slevaPush=l=>{const s=l.filter(slevaDo);if(!s.length)return '';const d=s.map(slevaDo).sort()[0];return '. Do '+day(d).replace(/ \d{4}$/,'')+' zaplatíš jen '+l.reduce((a,p)=>a+cenaTed(p),0)+' Kč.'};
const zolik=(c,y=today.slice(0,4))=>P.pokuty.find(p=>p.clen===c&&p.stav==='zolik'&&String(p.zolikDne).startsWith(y));
const naZolik=p=>P.cfg.zolik&&p.stav==='potvrzena'&&!jeUrok(p)&&+p.castka<=P.cfg.zolik.max&&!zolik(p.clen);
const slevaR=p=>{const d=slevaDo(p);return d?'<br><span class="small pk-ok-t">'+zaDen(d)[0].toUpperCase()+zaDen(d).slice(1)+' jen '+kc(cenaTed(p))+'</span>':''},zolBtn=p=>'<button class="small" data-pk-zol="'+esc(p.id)+'">🃏 Použít žolíka</button>';
function zolikKarta(){
 if(!P.cfg.zolik)return '';const z=zolik(P.me),y=today.slice(0,4),l=P.pokuty.filter(p=>p.clen===P.me&&naZolik(p));
 return '<section class="card np-zol'+(z?' pryc':'')+'"><h2>🃏 Žolík '+y+'</h2>'+(z?'<p>Už jsi ho použil '+day(z.zolikDne).replace(/ \d{4}$/,'')+' na „'+esc(z.nazev)+'“. Nový dostaneš 1. ledna.</p>':'<p>Ještě ho máš. Jednou za rok ti smaže pokutu do '+kc(P.cfg.zolik.max)+'.</p>'+(l.length?'':'<p class="mut small">Teď nemáš nic, na co by šel použít.</p>'))+'</section>';
}
function zolikForm(id){
 const p=P.pokuty.find(x=>x.id===id);if(!p||!naZolik(p)||p.clen!==P.me)return;
 dlg('<h2>🃏 Použít žolíka?</h2><p>Smaže ti „'+label(p)+'“ za <b>'+kc(p.castka)+'</b>. Nový dostaneš 1. ledna.</p><div class="row"><button class="pri" data-pk-zolano="'+esc(id)+'">Použít</button><button data-close>Zrušit</button></div><p id="pkerr" class="small" role="alert"></p>');
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-pk-zol]'),b=e.target.closest('[data-pk-zolano]');if(a)zolikForm(a.dataset.pkZol);else if(b){const p=P.pokuty.find(x=>x.id===b.dataset.pkZolano);if(!p||!naZolik(p)||p.clen!==P.me)return;b.disabled=true;client().rpc('pouzij_zolika',{p_pokuta:p.id}).then(x=>x,x=>({error:x})).then(async({error:er})=>{if(er){b.disabled=false;$('#pkerr').textContent=/UZ/.test(er.message||'')?'Letošního žolíka už jsi použil.':/NEJDE/.test(er.message||'')?'Na tuhle pokutu žolík nejde.':'Nepovedlo se to. Zkontroluj signál a zkus to znovu.';return}$('#dlg').close();try{await loadAll()}catch{}render()})}});
// ----- pokuta po tréninku: komu z těch, co přišli -----
const poTr=()=>data.zavody.filter(r=>training(r)&&r.date<=today&&attendees(r).length).sort(byDate).slice(-6).reverse();
function trForm(id){
 const T=poTr(),r=T.find(x=>x.id===id)||T[0];if(!r)return;const K=P.katalog.filter(k=>!k.auto&&/zapomenut|neukliz|příchod|odchod|telefon/i.test(k.nazev)),l=hraci().filter(m=>attendees(r).includes(m.id));
 dlg('<h2>🏋️ Pokuta po tréninku</h2><form id="pktr"><label class="full">Trénink<select name="tr">'+T.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===r.id?' selected':'')+'>'+day(x.date)+', přišlo '+attendees(x).length+'</option>').join('')+'</select></label><fieldset class="full pk-who"><legend>Za co</legend>'+K.map((k,i)=>'<label><input type="radio" name="kat" value="'+esc(k.id)+'"'+(i?'':' checked')+'> '+esc(k.nazev)+' <span class="mut small">'+kc(k.castka)+'</span></label>').join('')+'</fieldset><fieldset class="full pk-who"><legend>Komu (kdo na tréninku byl)</legend>'+l.map(m=>'<label><input type="checkbox" name="clen" value="'+esc(m.id)+'"> '+esc(m.name)+'</label>').join('')+'</fieldset><div class="row full"><button type="button" class="small" data-pk-trvse>Zaškrtnout všechny</button></div><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="pkerr" class="full" role="alert"></p></form>');
}
document.addEventListener('click',e=>{if(!isA())return;if(e.target.closest('[data-pk-tr]'))trForm();const v=e.target.closest('[data-pk-trvse]');if(v){const c=[...document.querySelectorAll('#pktr [name=clen]')],a=c.every(x=>x.checked);c.forEach(x=>x.checked=!a);v.textContent=a?'Zaškrtnout všechny':'Zrušit výběr'}});
document.addEventListener('change',e=>{if(e.target.name==='tr'&&e.target.closest('#pktr'))trForm(e.target.value)});

// ----- nesouhlas s pokutou -----
const namOf=id=>P.nam.find(n=>n.pokuta===id);
function namStav(p){
 if(isA())return p.stav==='potvrzena'?slevaR(p)+(naZolik(p)&&p.clen===P.me?'<div class="row np-pk">'+zolBtn(p)+'</div>':''):'';const n=namOf(p.id);
 if(n)return '<br><span class="small pk-nam">'+(n.stav==='ceka'?'Tvůj nesouhlas čeká na správce.':n.stav==='zamitnuto'?'Nesouhlas zamítnut'+(n.odpoved?': „'+esc(n.odpoved)+'“':'.'):'Nesouhlas uznán.')+'</span>';
 return p.stav==='potvrzena'?slevaR(p)+'<div class="row np-pk">'+(naZolik(p)&&p.clen===P.me?zolBtn(p):'')+'<button class="small" data-pk-nes="'+esc(p.id)+'">Nesouhlasím</button></div>':'';
}
const cekajiNam=()=>P.nam.filter(n=>n.stav==='ceka'&&P.pokuty.some(p=>p.id===n.pokuta));
function namKarta(){
 const l=cekajiNam();if(!l.length)return '';
 return '<section class="card" id="pk-nam"><h2>💬 Nesouhlas s pokutou <b class="pk-n">'+l.length+'</b></h2>'+l.map(n=>{const p=P.pokuty.find(x=>x.id===n.pokuta);return '<div class="pk-row"><div><b>'+esc(nm(n.clen))+'</b> · '+label(p)+' <b>'+kc(p.castka)+'</b> <span class="mut small">'+day(p.datum)+'</span><br>„'+esc(n.text)+'“</div><div class="row"><button class="pri" data-pk-nam="'+esc(n.id)+'">Vyřídit</button></div></div>'}).join('')+'</section>';
}
function nesForm(id){
 const p=P.pokuty.find(x=>x.id===id);if(!p)return;
 dlg('<h2>Nesouhlas s pokutou</h2><p>'+label(p)+' · <b>'+kc(p.castka)+'</b> <span class="mut small">'+day(p.datum)+'</span></p><form id="pknes"><input type="hidden" name="pid" value="'+esc(id)+'"><label class="full">Proč nesouhlasíš?<textarea name="text" rows="4" minlength="3" maxlength="500" required></textarea></label><p class="mut small full">Pošle se to správcům. K jedné pokutě to jde napsat jen jednou, tak to napiš pořádně.</p><div class="row full"><button class="pri">Odeslat</button><button type="button" data-close>Zrušit</button></div><p id="pkerr" class="full" role="alert"></p></form>');
}
function namForm(id){
 const n=P.nam.find(x=>x.id===id),p=n&&P.pokuty.find(x=>x.id===n.pokuta);if(!p)return;
 dlg('<h2>Nesouhlas s pokutou</h2><p><b>'+esc(nm(n.clen))+'</b> · '+label(p)+' · <b>'+kc(p.castka)+'</b> <span class="mut small">'+day(p.datum)+'</span></p><p>„'+esc(n.text)+'“</p><form id="pknam"><input type="hidden" name="nid" value="'+esc(id)+'"><label class="full">Odpověď (nepovinná, člen ji uvidí)<textarea name="odpoved" rows="2" maxlength="300"></textarea></label><div class="row full"><button class="pri" name="co" value="uznano">Uznat a smazat pokutu</button><button name="co" value="zamitnuto">Zamítnout, pokuta platí</button><button type="button" data-close>Zrušit</button></div></form>');
}
async function namVyrid(id,co,odp){
 const n=P.nam.find(x=>x.id===id),p=n&&P.pokuty.find(x=>x.id===n.pokuta);if(!p)return;
 const {error}=await client().from('pokuty_namitky').update({stav:co,odpoved:odp||null,vyrizeno_at:new Date().toISOString()}).eq('id',id);if(error)throw error;
 if(co==='uznano'){
  if(p.stav==='zaplacena')await del('pokladna','p-'+p.id);
  // pokuta z návrhu se jen zamítne, jinak by ji web hned navrhl znovu
  if(p.zdroj&&p.zdroj!=='rucne'){const {error:e}=await client().from('pokuty').upsert({id:p.id,data:{...stripId(p),stav:'zamitnuta'}});if(e)throw e}else await del('pokuty',p.id);
 }
 if(window.Extra&&Extra.pushTo)Extra.pushTo(n.clen,co==='uznano'?'Nesouhlas uznán':'Nesouhlas zamítnut',((p.nazev||'Pokuta')+' – '+kc(p.castka)+(co==='uznano'?' už neplatí.':' pořád platí.')+(odp?' '+odp:'')).slice(0,160),'/#pokuty').catch(()=>{});
}
// ----- na co šetříme -----
function cilKarta(stav,spravce){
 const c=P.cfg.cil;if(!c||!(+c.castka>0))return spravce?'<div class="row"><button data-pk-cil>🎯 Nastavit, na co šetříme</button></div>':'';
 const pr=Math.max(0,Math.min(100,Math.floor(stav/c.castka*100))),zb=c.castka-stav;
 return '<section class="card pk-cil"><h2>🎯 Na co šetříme</h2><p><b>'+esc(c.nazev)+'</b> <span class="mut">za '+kc(c.castka)+'</span></p><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pr+'" aria-label="Našetřeno '+pr+' %"><i style="width:'+pr+'%"></i></div><p>'+(zb>0?'Máme <b>'+kc(stav)+'</b> ('+pr+' %), chybí <b>'+kc(zb)+'</b>.':'<b>Máme našetřeno!</b> V pokladně je '+kc(stav)+'.')+'</p>'+
  (spravce?'<p class="mut small">'+(c.clenum?'Vidí to i členové, včetně toho, kolik je v pokladně.':'Vidí to jen správci.')+'</p><div class="row"><button data-pk-cil>Upravit</button><button data-pk-cilx>Zrušit cíl</button></div>':'')+'</section>';
}
function cilForm(){
 const c=P.cfg.cil||{};
 dlg('<h2>Na co šetříme</h2><form id="pkcil" class="xform"><label>Co chceme<input name="nazev" required maxlength="60" placeholder="např. nové proudnice" value="'+esc(c.nazev||'')+'"></label><label>Kolik to stojí (Kč)<input type="number" name="castka" min="1" step="1" required value="'+esc(c.castka||'')+'"></label><label class="full chk"><input type="checkbox" name="clenum"'+(c.clenum?' checked':'')+'> Ukázat i členům (uvidí, kolik je v pokladně)</label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>');
}

// ----- stránka -----
function msgHtml(){return (P.msg?'<p class="pk-msg" role="alert">'+esc(P.msg)+'</p>':'')+(P.err?'<p class="pk-msg" role="alert">'+esc(P.err)+'</p>':'')}
function page(){
 const h='<h1>💰 Pokuty</h1>';
 if(!sess())return h+'<section class="card"><p>Pokuty jsou jen pro přihlášené členy týmu.</p><div class="row"><button class="pri" data-login>🔑 Přihlásit se</button></div><p class="mut small">Nemáš účet? Nejdřív napiš správci svůj e-mail, ať ho přidá. Potom se v přihlášení klepni na Registrace.</p></section>';
 if(P.loading&&!P.loaded)return h+'<p class="mut">Načítám…</p>';
 if(!P.loaded){queueMicrotask(init);return h+'<p class="mut">Načítám…</p>'}
 if(!isA()&&!P.me)return h+msgHtml()+'<section class="card"><p>Tvůj účet <b>'+esc(sess().user.email||'')+'</b> zatím není propojený s členem týmu.</p><p class="mut">Napiš správci, ať tě v Admin panelu propojí s tvým jménem. Potom tu uvidíš své pokuty a dluh.</p></section>';
 return h+msgHtml()+(isA()?namKarta()+adminPage():memberPage());
}
function listRows(list,withAct){
 return tbl(['Za co','Částka','Stav'],list.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[label(p)+'<br><span class="mut small">'+day(p.datum)+(p.poznamka?' · '+esc(p.poznamka):'')+'</span>'+namStav(p),'<b>'+kc(p.castka)+'</b>',p.stav==='zolik'?'<span class="badge pk-ok">Žolík</span>':p.stav==='zaplacena'?'<span class="badge pk-ok">Zaplaceno</span>':'<span class="badge pk-due">Dluh</span>']));
}
function mojeSpravce(){
 if(!P.me)return '';const l=P.pokuty.filter(p=>p.clen===P.me&&['potvrzena','zaplacena','zolik'].includes(p.stav));if(!l.length)return '';
 return zolikKarta()+'<section class="card"><h2>Moje pokuty</h2>'+listRows(l)+'</section>';
}
function memberPage(){
 const mine=P.pokuty.filter(p=>p.clen===P.me&&(p.stav==='potvrzena'||p.stav==='zaplacena')),d=sumOf(mine.filter(p=>p.stav==='potvrzena')),z=sumOf(mine.filter(p=>p.stav==='zaplacena'));
 return '<p class="mut">'+esc(nm(P.me))+'</p><div class="tiles"><div class="tile"><i>⏳</i><span>MÁŠ DLUH</span><b>'+kc(d)+'</b>'+(sl=>sl?'<small class="pk-ok-t">'+sl.replace(/<\/?b>/g,'').replace(/^Když to stihneš (.*?), zaplatíš jen (.*)\. $/,'$1 jen $2')+'</small>':'')(slevaTxt(mine.filter(p=>p.stav==='potvrzena')))+'</div><div class="tile"><i>✅</i><span>UŽ ZAPLACENO</span><b>'+kc(z)+'</b></div><div class="tile"><i>🧾</i><span>POKUT CELKEM</span><b>'+mine.length+'</b></div></div>'+
  (P.cfg.cil&&P.cfg.cil.clenum&&P.stav!=null?cilKarta(P.stav,false):'')+
  zolikKarta()+'<section class="card"><h2>Moje pokuty</h2>'+(mine.length||zolik(P.me)?listRows(mine.concat(P.pokuty.filter(p=>p.clen===P.me&&p.stav==='zolik'))):'<p class="mut">Zatím žádná pokuta. 👏</p>')+'<p class="mut small">Platbu předej pokladníkovi. Až ji zaznamená, pokuta se přepne na Zaplaceno.</p></section>'+
  (P.katalog.length?'<section class="card saz"><h2>Sazebník</h2>'+tbl(['Pokuta','Částka'],P.katalog.map(k=>[esc(k.nazev)+(k.popis?'<br><span class="mut small">'+esc(k.popis)+'</span>':''),'<b>'+kc(k.castka)+'</b>']))+'</section>':'');
}
const TABS=[['prehled','👥 Členové'],['navrhy','💡 Návrhy'],['pokuty','🧾 Pokuty'],['report','📊 Report'],['pokladna','🏦 Pokladna'],['katalog','📋 Sazebník']];
function adminPage(){
 const ns=suggestions().length;
 const bar='<div class="row pk-tabs">'+TABS.map(([k,t])=>'<button data-pk-tab="'+k+'" class="'+(P.tab===k?'on':'')+'">'+t+(k==='navrhy'&&ns?' <b class="pk-n">'+ns+'</b>':'')+'</button>').join('')+'<button class="pri" data-pk-new>+ Nová pokuta</button>'+(poTr().length?'<button data-pk-tr>🏋️ Po tréninku</button>':'')+'</div>';
 return bar+({prehled:tabPrehled,navrhy:tabNavrhy,pokuty:tabPokuty,report:tabReport,pokladna:tabPokladna,katalog:tabKatalog}[P.tab]||tabPrehled)()+(P.tab==='prehled'?mojeSpravce():'');
}
function tabPrehled(){
 const rows=hraci(m=>dluh(m.id)||zapl(m.id)).map(m=>({m,d:dluh(m.id),z:zapl(m.id)})).filter(x=>x.d||x.z||!P.dl).filter(x=>!P.dl||x.d).sort((a,b)=>b.d-a.d||b.z-a.z||String(a.m.name).localeCompare(b.m.name,'cs'));
 const D=sumOf(P.pokuty.filter(p=>p.stav==='potvrzena')),Z=sumOf(P.pokuty.filter(p=>p.stav==='zaplacena'));
 const top=[...(data.tym||[])].map(m=>({m,d:dluh(m.id)})).sort((a,b)=>b.d-a.d)[0],pay=[...(data.tym||[])].map(m=>({m,z:zapl(m.id)})).sort((a,b)=>b.z-a.z)[0];
 return '<div class="tiles"><div class="tile"><i>⏳</i><span>DLUH CELKEM</span><b>'+kc(D)+'</b></div><div class="tile"><i>✅</i><span>ZAPLACENO</span><b>'+kc(Z)+'</b></div><div class="tile"><i>🏦</i><span>V POKLADNĚ</span><b>'+kc(bal())+'</b></div>'+
  (top&&top.d?'<div class="tile"><i>🚩</i><span>NEJVĚTŠÍ DLUH</span><b>'+esc(top.m.name)+'</b><small>'+kc(top.d)+'</small></div>':'')+(pay&&pay.z?'<div class="tile"><i>🤑</i><span>SPONZOR</span><b>'+esc(pay.m.name)+'</b><small>'+kc(pay.z)+'</small></div>':'')+'</div>'+
  '<div class="row"><button data-pk-dl class="'+(P.dl?'on':'')+'">S dluhem</button><button data-pk-remind="*">📣 Připomenout dluhy</button></div>'+
  '<section class="card">'+tbl(['Člen','Dluh','Zaplaceno'],rows.map(x=>['<button type="button" class="fx-link" data-pk-clen="'+esc(x.m.id)+'" title="Detail pokut"><b>'+esc(x.m.name)+'</b> <span aria-hidden="true">›</span></button>',x.d?'<b class="pk-red">'+kc(x.d)+'</b>':'<span class="pk-ok-t">vyrovnáno ✓</span>',kc(x.z)]))+'</section>';
}
const dnu=n=>+n===1?'1 den':+n<5&&+n>0?n+' dny':n+' dní';
function tabNavrhy(){
 const od=P.cfg.od,s=suggestions(),ku=P.katalog.find(k=>k.auto==='urok');
 let h='<section class="card"><h2>💡 Návrhy pokut</h2><p class="mut">Web nabídne pokutu, když u závodu zapíšeš chybu (nebo absenci), když se někdo pozdě omluví nebo nepřijde bez omluvy a každou neděli jako úrok z dluhu. Ty ji potvrdíš nebo zamítneš.</p>'+
  '<form id="pkod"><label>Návrhy od data<input type="date" name="od" value="'+esc(od||today)+'" required></label>'+(ku?'<label>Úrok z pokut od data<input type="date" name="urokOd" value="'+esc(urokOd())+'" required></label>':'')+'<div class="row full"><button class="pri">'+(od?'Změnit':'Zapnout návrhy')+'</button></div></form>'+
  (ku?'<p class="mut small">Úrok '+kc(ku.castka)+' se navrhne každou neděli tomu, kdo má nezaplacenou pokutu s datem od '+day(urokOd())+'. Ze starších dluhů se nepočítá.</p>':'')+
  (P.katalog.some(k=>k.auto==='prostrik')?'<p class="mut small">Prostřik se navrhne, když u závodu zapíšeš proudaři chybu s poznámkou „prostřik“. Platí se za každou celou sekundu rozdílu mezi proudy.</p>':'')+
  P.katalog.filter(k=>/^omluva_/.test(k.auto)&&+k.predem>=0).map(k=>'<p class="mut small">'+(k.auto==='omluva_zavod'?'Ze soutěže':'Z tréninku')+' se jde bez pokuty omluvit nejpozději '+dnu(k.predem)+' předem, potom se navrhne '+kc(k.castka)+'. Když akci přidáš nebo přesuneš na poslední chvíli, je na omluvu čas ještě celý další den.</p>').join('')+
  (P.cfg.neomluvaOd&&P.katalog.some(k=>/^neomluva_/.test(k.auto))?'<p class="mut small">Neomluvená absence se navrhne, až zapíšeš docházku nebo sestavu: kdo v ní není a neozval se, nebo napsal „přijdu“. Počítá se od '+day(P.cfg.neomluvaOd)+' a jen u akcí, které byly v kalendáři aspoň den předem. Kdo přijel, ale neběžel, toho zamítni.</p>':'')+
  (P.cfg.neodpovedOd&&P.katalog.some(k=>k.auto==='neodpoved')?'<p class="mut small">Kdo přišel, ale předem neťukl ani „přijdu“, ani „nepřijdu“, tomu se to navrhne po zapsání docházky nebo sestavy. Počítá se od '+day(P.cfg.neodpovedOd)+' a jen u lidí, kteří mají na webu účet.</p>':'')+
  (od?'':'<p class="mut small">Dokud datum nenastavíš, nic se nenavrhuje. Starší závody tak nezaplaví seznam.</p>')+'</section>';
 h+='<section class="card"><h2>Sleva a žolík</h2><form id="pksz"><label>Sleva za rychlé zaplacení (%)<input type="number" name="proc" min="0" max="90" value="'+esc((P.cfg.sleva||{}).proc||0)+'"></label><label>Do kolika dnů<input type="number" name="dny" min="1" max="30" value="'+esc((P.cfg.sleva||{}).dny||3)+'"></label><label>Žolík smaže pokutu do (Kč)<input type="number" name="max" min="0" max="1000" value="'+esc((P.cfg.zolik||{}).max||0)+'"></label><div class="row full"><button class="pri">Uložit</button></div></form><p class="mut small">Dny se počítají od chvíle, kdy pokutu potvrdíš. Na úroky sleva ani žolík neplatí. Nula vypne.</p></section>';
 if(!P.katalog.some(k=>k.auto))h+='<section class="card"><p>V sazebníku není žádná pokuta napojená na chybu ze závodu ani na týdenní úrok. Napoj ji v záložce Sazebník (políčko „Navrhovat automaticky“).</p></section>';
 if(od){h+='<section class="card">'+(s.length?'<div class="row"><button class="pri" data-pk-ok-all>✅ Potvrdit všechny ('+s.length+')</button></div>':'<p class="mut">Žádné čekající návrhy. 👌</p>')+
  s.map((x,i)=>'<div class="pk-row"><div><b>'+esc(nm(x.clen))+'</b> · '+esc(x.k.nazev)+' <b>'+kc(x.k.castka)+'</b><br><span class="mut small">'+(x.line?esc(x.line):esc(x.why)+': '+esc(x.r.name)+', '+day(x.r.date)+(x.note?' · „'+esc(x.note)+'“':''))+'</span></div><div class="row"><button class="pri" data-pk-ok="'+i+'">Potvrdit</button><button data-pk-no="'+i+'">Zamítnout</button></div></div>').join('')+'</section>'}
 return h;
}
function tabPokuty(){
 const l=P.pokuty.filter(p=>(p.stav==='potvrzena'||p.stav==='zaplacena'||p.stav==='zolik'&&P.f==='vse')&&(P.f==='vse'||(P.f==='dluh'?p.stav==='potvrzena':p.stav==='zaplacena')));
 return '<div class="row">'+[['vse','Vše'],['dluh','Nezaplacené'],['zapl','Zaplacené']].map(([k,t])=>'<button data-pk-f="'+k+'" class="'+(P.f===k?'on':'')+'">'+t+'</button>').join('')+'</div>'+
  '<section class="card">'+tbl(['Datum','Člen','Za co','Částka','Stav',''],l.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[day(p.datum),esc(nm(p.clen)),label(p)+(p.poznamka?'<br><span class="mut small">'+esc(p.poznamka)+'</span>':'')+(window.Logy&&Logy.stamp?'<br>'+Logy.stamp('pokuty',p.id):''),'<b>'+kc(p.castka)+'</b>',p.stav==='zolik'?'<span class="badge pk-ok">Žolík</span>':p.stav==='zaplacena'?'<span class="badge pk-ok">Zaplaceno</span>':'<span class="badge pk-due">Dluh</span>',fineBtns(p)]))+'</section>';
}
const fineBtns=p=>'<div class="pk-act">'+(p.stav==='zaplacena'||p.stav==='zolik'?'<button data-pk-unpay="'+esc(p.id)+'" title="'+(p.stav==='zolik'?'Vrátit žolíka, pokuta zase platí':'Vrátit platbu')+'" aria-label="'+(p.stav==='zolik'?'Vrátit žolíka':'Vrátit platbu')+'">↩</button>':'<button class="pri" data-pk-pay="'+esc(p.id)+'">Zaplaceno'+(slevaDo(p)?' '+kc(cenaTed(p)):'')+'</button>')+'<button data-pk-delf="'+esc(p.id)+'" title="Smazat" aria-label="Smazat">🗑️</button></div>';

// ----- report -----
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const MN=['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
function rpRange(){
 const {m,o}=P.rp,t=new Date(today+'T12:00:00');
 if(m==='week'){const d=new Date(t);d.setDate(d.getDate()-((d.getDay()+6)%7)+o*7);const e=new Date(d);e.setDate(e.getDate()+6);return{a:iso(d),b:iso(e),title:'Týden '+day(iso(d))+' – '+day(iso(e))}}
 if(m==='month'){const d=new Date(t.getFullYear(),t.getMonth()+o,1),e=new Date(d.getFullYear(),d.getMonth()+1,0);return{a:iso(d),b:iso(e),title:MN[d.getMonth()]+' '+d.getFullYear()}}
 if(m==='year'){const y=t.getFullYear()+o;return{a:y+'-01-01',b:y+'-12-31',title:'Rok '+y}}
 return{a:'0000-00-00',b:'9999-99-99',title:'Za celou dobu'};
}
function rpData(){
 const R=rpRange(),l=P.pokuty.filter(p=>(p.stav==='potvrzena'||p.stav==='zaplacena')&&String(p.datum)>=R.a&&String(p.datum)<=R.b);
 const m=P.rp.m,B=[];
 if(m==='week'){for(let i=0;i<7;i++){const d=new Date(R.a+'T12:00:00');d.setDate(d.getDate()+i);const k=iso(d);B.push({l:['Po','Út','St','Čt','Pá','So','Ne'][i]+' '+d.getDate()+'.'+(d.getMonth()+1)+'.',v:sumOf(l.filter(p=>p.datum===k))})}}
 else if(m==='month'){const e=+R.b.slice(8);for(let a=1,w=1;a<=e;a+=7,w++){const z=Math.min(e,a+6),A=R.a.slice(0,8)+pad(a),Z=R.a.slice(0,8)+pad(z);B.push({l:a+'.–'+z+'.',v:sumOf(l.filter(p=>p.datum>=A&&p.datum<=Z))})}}
 else if(m==='year'){for(let i=0;i<12;i++){const k=R.a.slice(0,5)+pad(i+1);B.push({l:MN[i].slice(0,3),v:sumOf(l.filter(p=>String(p.datum).slice(0,7)===k))})}}
 else{const ys=[...new Set(l.map(p=>String(p.datum).slice(0,4)))].sort();for(const y of ys)B.push({l:y,v:sumOf(l.filter(p=>String(p.datum).slice(0,4)===y))})}
 const who=(data.tym||[]).map(x=>{const f=l.filter(p=>p.clen===x.id);return{n:x.name,c:f.length,s:sumOf(f),z:sumOf(f.filter(p=>p.stav==='zaplacena'))}}).filter(x=>x.c).sort((a,b)=>b.s-a.s);
 const wh={};for(const p of l){const k=p.nazev||'Pokuta';(wh[k]=wh[k]||{n:k,c:0,s:0});wh[k].c++;wh[k].s+=+p.castka||0}
 return{R,l,B,who,why:Object.values(wh).sort((a,b)=>b.s-a.s)};
}
function rpTable(D){
 return tbl(['Člen','Pokut','Celkem','Zaplaceno'],D.who.map(x=>[esc(x.n),x.c,'<b>'+kc(x.s)+'</b>',kc(x.z)]).concat([['<b>Celkem</b>','<b>'+D.l.length+'</b>','<b>'+kc(sumOf(D.l))+'</b>','<b>'+kc(sumOf(D.l.filter(p=>p.stav==='zaplacena')))+'</b>']]));
}
function tabReport(){
 const D=rpData(),m=P.rp.m,mx=Math.max(1,...D.B.map(b=>b.v)),tot=sumOf(D.l);
 const nav=m==='all'?'':'<button data-pk-rpo="-1" aria-label="Předchozí">◀</button><button data-pk-rpo="0">Dnes</button><button data-pk-rpo="1" aria-label="Další">▶</button>';
 return '<div class="row">'+[['week','Týden'],['month','Měsíc'],['year','Rok'],['all','Vše']].map(([k,t])=>'<button data-pk-rpm="'+k+'" class="'+(m===k?'on':'')+'">'+t+'</button>').join('')+nav+'</div>'+
 '<section class="card"><h2>📊 '+esc(D.R.title)+'</h2>'+
 '<div class="tiles"><div class="tile"><i>💸</i><span>POKUT</span><b>'+kc(tot)+'</b><small>'+D.l.length+' ks</small></div><div class="tile"><i>✅</i><span>ZAPLACENO</span><b>'+kc(sumOf(D.l.filter(p=>p.stav==='zaplacena')))+'</b></div><div class="tile"><i>⏳</i><span>NEZAPLACENO</span><b>'+kc(sumOf(D.l.filter(p=>p.stav==='potvrzena')))+'</b></div></div>'+
 (D.l.length?'<h3>Vývoj</h3><div class="fx-bars">'+D.B.map(b=>'<div class="fx-br"><span>'+esc(b.l)+'</span><span class="fx-tr"><i style="width:'+(b.v?Math.max(2,b.v/mx*100):0)+'%;background:#38bdf8"></i></span><b>'+kc(b.v)+'</b></div>').join('')+'</div>'+
 '<h3>Podle členů</h3>'+rpTable(D)+'<h3>Za co</h3>'+tbl(['Pokuta','Počet','Celkem'],D.why.map(x=>[esc(x.n),x.c,'<b>'+kc(x.s)+'</b>']))+
 '<div class="row"><button class="pri" data-pk-rpprint>🖨️ Tisk / PDF</button><button data-pk-rpcsv>⬇️ CSV (Excel)</button></div>':'<p class="mut">V tomto období žádné pokuty.</p>')+'</section>';
}
function rpPrint(){
 const D=rpData(),w=window.open('','_blank');if(!w){alert('Prohlížeč zablokoval nové okno. Povol vyskakovací okna.');return}
 const mx=Math.max(1,...D.B.map(b=>b.v));
 w.document.write('<!doctype html><meta charset="utf-8"><title>Pokuty – '+esc(D.R.title)+'</title><style>body{font:14px system-ui,sans-serif;margin:24px;color:#111}table{border-collapse:collapse;width:100%;margin:8px 0 18px}td,th{border:1px solid #bbb;padding:5px 8px;text-align:left}th{background:#eee}.b{display:grid;grid-template-columns:110px 1fr 90px;gap:8px;align-items:center;margin:3px 0}.b i{display:block;height:14px;background:#2563eb}</style><h1>SDH Krásná – pokuty</h1><h2>'+esc(D.R.title)+'</h2><p>Celkem '+kc(sumOf(D.l))+' ('+D.l.length+' ks)</p>'+
 D.B.map(b=>'<div class="b"><span>'+esc(b.l)+'</span><span><i style="width:'+(b.v/mx*100)+'%"></i></span><b>'+kc(b.v)+'</b></div>').join('')+
 '<h3>Podle členů</h3><table><tr><th>Člen</th><th>Pokut</th><th>Celkem</th><th>Zaplaceno</th></tr>'+D.who.map(x=>'<tr><td>'+esc(x.n)+'</td><td>'+x.c+'</td><td>'+kc(x.s)+'</td><td>'+kc(x.z)+'</td></tr>').join('')+'</table>'+
 '<h3>Všechny pokuty</h3><table><tr><th>Datum</th><th>Člen</th><th>Za co</th><th>Částka</th><th>Stav</th></tr>'+[...D.l].sort((a,b)=>String(a.datum).localeCompare(String(b.datum))).map(p=>'<tr><td>'+day(p.datum)+'</td><td>'+esc(nm(p.clen))+'</td><td>'+esc(p.nazev||'')+'</td><td>'+kc(p.castka)+'</td><td>'+(p.stav==='zaplacena'?'zaplaceno':'dluh')+'</td></tr>').join('')+'</table>');
 w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch{}},300);
}
function rpCsv(){
 const D=rpData(),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const rows=[['Datum','Člen','Za co','Částka','Stav','Poznámka']].concat([...D.l].sort((a,b)=>String(a.datum).localeCompare(String(b.datum))).map(p=>[p.datum,nm(p.clen),p.nazev||'',p.castka,p.stav==='zaplacena'?'zaplaceno':'dluh',p.poznamka||'']));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='pokuty-'+(P.rp.m==='all'?'vse':P.rp.m+'-'+D.R.a)+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function tabPokladna(){
 const l=[...P.pokladna].sort((a,b)=>String(b.datum).localeCompare(String(a.datum)));
 const pr=sumOf(l.filter(x=>x.typ!=='vydaj')),vy=sumOf(l.filter(x=>x.typ==='vydaj'));
 return '<div class="tiles"><div class="tile"><i>🏦</i><span>ZŮSTATEK</span><b>'+kc(bal())+'</b></div><div class="tile"><i>⬆️</i><span>PŘÍJMY</span><b>'+kc(pr)+'</b></div><div class="tile"><i>⬇️</i><span>VÝDAJE</span><b>'+kc(vy)+'</b></div></div>'+cilKarta(bal(),true)+
  '<div class="row"><button class="pri" data-pk-bnew="prijem">+ Příjem</button><button data-pk-bnew="vydaj">+ Výdaj</button></div>'+
  '<section class="card">'+tbl(['Datum','Popis','Částka',''],l.map(x=>[day(x.datum),esc(x.popis||''),'<b class="'+(x.typ==='vydaj'?'pk-red':'pk-ok-t')+'">'+(x.typ==='vydaj'?'−':'+')+kc(x.castka)+'</b>',x.pokuta?'<span class="mut small">z pokuty</span>':'<button data-pk-delb="'+esc(x.id)+'" title="Smazat" aria-label="Smazat">🗑️</button>']))+'</section>';
}
function tabKatalog(){
 const l=P.katalog;
 return '<div class="row"><button class="pri" data-pk-knew>+ Nová pokuta v sazebníku</button>'+(l.length?'':'<button data-pk-seed>Naplnit výchozím sazebníkem</button>')+'</div>'+
  '<section class="card">'+(l.length?l.map((k,i)=>'<div class="pk-row"><div><b>'+esc(k.nazev)+'</b> <b class="pk-ok-t">'+kc(k.castka)+'</b>'+(k.auto?' <span class="badge">'+(k.auto==='chyba'?'navrhuje se z chyby v závodě':k.auto==='prostrik'?'navrhuje se z rozdílu proudů':k.auto==='neodpoved'?'navrhuje se, když někdo přijde bez odpovědi':k.auto==='urok'?'navrhuje se každou neděli z dluhu':/^omluva_/.test(k.auto)?'navrhuje se z pozdní omluvy '+(k.auto==='omluva_zavod'?'soutěže':'tréninku')+', lhůta '+dnu(k.predem)+' předem':/^neomluva_/.test(k.auto)?'navrhuje se, když někdo nepřijde na '+(k.auto==='neomluva_zavod'?'soutěž':'trénink')+' bez omluvy':'navrhuje se z absence')+'</span>':'')+(k.popis?'<br><span class="mut small">'+esc(k.popis)+'</span>':'')+'</div><div class="pk-act"><button data-pk-kup="'+i+'" aria-label="Nahoru" '+(i?'':'disabled')+'>▲</button><button data-pk-kdn="'+i+'" aria-label="Dolů" '+(i<l.length-1?'':'disabled')+'>▼</button><button data-pk-kedit="'+esc(k.id)+'">Upravit</button><button data-pk-kdel="'+esc(k.id)+'" aria-label="Smazat">🗑️</button></div></div>').join(''):'<p class="mut">Sazebník je prázdný.</p>')+'</section>';
}
// účty členů a registrace: ukazují se v Admin panelu v části Tým (js/sprava.js)
function uctyHtml(){
 if(!isA())return '';if(!P.loaded)return '<p class="mut">Načítám…</p>';const free=hraci();
 return msgHtml()+'<p class="mut">Nejdřív tady přidej e-mail člena a vyber jeho jméno. Teprve potom se může sám zaregistrovat (Přihlásit → Registrace) stejným e-mailem a svým heslem. Heslo nikdy nevidíš.</p>'+
  '<form id="pku"><label>E-mail člena<input type="email" name="email" required autocomplete="off"></label><label>Člen týmu<select name="clen" required><option value="">– vyber –</option>'+free.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('')+'</select></label><div class="row full"><button class="pri">Propojit</button></div></form>'+
  (P.reg&&P.ucty.length?'<p class="small"><span class="pk-reg" aria-hidden="true">✓</span> už se zaregistroval ('+P.ucty.filter(jeReg).length+' z '+P.ucty.length+')</p>':'')+tbl(['E-mail','Člen',''],P.ucty.map(u=>['<span class="pk-mail">'+esc(u.email)+'</span>',(jeReg(u)?'<span class="pk-reg" role="img" aria-label="Zaregistrovaný" title="Zaregistrovaný">✓</span> ':'')+esc(nm(u.clen)),'<button data-pk-udel="'+esc(u.email)+'" aria-label="Odpojit">🗑️</button>']));
}

// ----- dialogy -----
const dlg=(h,c='')=>{$('#dlg').innerHTML=h;$('#dlg').dataset.pkc=c;if(!$('#dlg').open)$('#dlg').showModal()};
function fineForm(pre={}){
 const mem=hraci(),rs=races().filter(r=>String(r.date)<=today).slice(-30).reverse();
 dlg('<h2>Nová pokuta</h2><form id="pkf"><fieldset class="full pk-who"><legend>Komu</legend>'+mem.map(m=>'<label><input type="checkbox" name="clen" value="'+esc(m.id)+'"'+(pre.clen===m.id?' checked':'')+'> '+esc(m.name)+'</label>').join('')+'</fieldset>'+
  '<label>Pokuta ze sazebníku<select name="kat"><option value="">Vlastní</option>'+P.katalog.map(k=>'<option value="'+esc(k.id)+'">'+esc(k.nazev)+' ('+kc(k.castka)+')</option>').join('')+'</select></label>'+
  '<label>Název<input name="nazev" required maxlength="80"></label><label>Částka (Kč)<input type="number" name="castka" min="0" step="1" required></label>'+
  '<label>Datum<input type="date" name="datum" value="'+today+'" required></label><label>K závodu<select name="zavod"><option value="">–</option>'+rs.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+' · '+day(r.date)+'</option>').join('')+'</select></label><label class="full">Poznámka<input name="poznamka" maxlength="200"></label>'+
  '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="pkerr" class="full" role="alert"></p></form>');
}
function katForm(k={}){
 dlg('<h2>'+(k.id?'Upravit pokutu':'Nová pokuta v sazebníku')+'</h2><form id="pkk"><input type="hidden" name="kid" value="'+esc(k.id||'')+'"><label>Název<input name="nazev" required maxlength="80" value="'+esc(k.nazev||'')+'"></label><label>Částka (Kč)<input type="number" name="castka" min="0" step="1" required value="'+esc(k.castka??'')+'"></label>'+
  '<label class="full">Popis (nepovinné)<input name="popis" maxlength="200" value="'+esc(k.popis||'')+'"></label>'+
  '<label class="full">Navrhovat automaticky<select name="auto"><option value="">Ne, jen ručně</option><option value="chyba"'+(k.auto==='chyba'?' selected':'')+'>Z chyby zapsané u závodu</option><option value="prostrik"'+(k.auto==='prostrik'?' selected':'')+'>Prostřik: částka × celé sekundy rozdílu proudů</option><option value="absence"'+(k.auto==='absence'?' selected':'')+'>Z absence na závodě</option><option value="urok"'+(k.auto==='urok'?' selected':'')+'>Týdenní úrok z dluhu (každou neděli)</option><option value="omluva_trenink"'+(k.auto==='omluva_trenink'?' selected':'')+'>Pozdní omluva z tréninku</option><option value="omluva_zavod"'+(k.auto==='omluva_zavod'?' selected':'')+'>Pozdní omluva ze soutěže</option><option value="neomluva_trenink"'+(k.auto==='neomluva_trenink'?' selected':'')+'>Neomluvená absence na tréninku</option><option value="neomluva_zavod"'+(k.auto==='neomluva_zavod'?' selected':'')+'>Neomluvená absence na soutěži</option><option value="neodpoved"'+(k.auto==='neodpoved'?' selected':'')+'>Přišel, ale předem se neozval</option></select></label>'+
  '<label class="full" data-pkpredem'+(/^omluva_/.test(k.auto||'')?'':' hidden')+'>Kolik dní předem se musí omluvit<input type="number" name="predem" min="0" max="30" step="1" value="'+esc(k.predem??2)+'"></label>'+
  '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>');
}
function bForm(typ){
 dlg('<h2>'+(typ==='vydaj'?'Nový výdaj':'Nový příjem')+'</h2><form id="pkb"><input type="hidden" name="typ" value="'+typ+'"><label>Částka (Kč)<input type="number" name="castka" min="1" step="1" required></label><label>Datum<input type="date" name="datum" value="'+today+'" required></label><label class="full">Popis<input name="popis" required maxlength="120"></label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>');
}

function remind(id){
 const one=id!=='*';
 const ms=(one?[memb(id)]:hraci()).filter(Boolean).map(m=>({m,l:P.pokuty.filter(p=>p.clen===m.id&&p.stav==='potvrzena').sort((a,b)=>String(a.datum).localeCompare(String(b.datum)))})).filter(x=>x.l.length);
 let t;
 if(!ms.length)t=one?'Člen nemá žádný dluh. 👏':'Nikdo nemá dluh. 👏';
 else if(one){const x=ms[0];t='💰 '+x.m.name+', máš nezaplacené pokuty za '+kc(sumOf(x.l))+':\n'+x.l.map(p=>'• '+(p.nazev||'Pokuta')+' ('+day(p.datum)+') – '+kc(p.castka)).join('\n')+'\nPlatbu předej pokladníkovi. 🙏'}
 else t='💰 Dluhy v týmu ('+day(today)+'):\n'+ms.sort((a,b)=>sumOf(b.l)-sumOf(a.l)).map(x=>'• '+x.m.name+' – '+kc(sumOf(x.l))).join('\n')+'\nCelkem '+kc(ms.reduce((a,x)=>a+sumOf(x.l),0))+'. Platbu předejte pokladníkovi. 🙏';
 const push=ms.length&&window.Extra&&Extra.pushTo?'<h3 style="margin:16px 0 6px;font-size:1rem">Poslat upozornění do telefonu</h3><p class="mut small" style="margin:0 0 6px">Zprávu dostane jen ten, koho zaškrtneš. Přijde jen členům se zapnutými upozorněními.</p><fieldset class="full pk-who" id="pkrwho"><legend>Komu</legend>'+ms.map(x=>'<label><input type="checkbox" name="rcl" value="'+esc(x.m.id)+'" checked> '+esc(x.m.name)+' <span class="mut small">'+kc(sumOf(x.l))+'</span></label>').join('')+'</fieldset><label class="full">Text zprávy <span class="mut small">({jmeno}, {castka} a {pocet} se doplní u každého zvlášť)</span><textarea id="pkrpt" rows="3" style="width:100%">{jmeno}, máš nezaplacené pokuty za {castka} ({pocet}). Platbu předej pokladníkovi.</textarea></label><div class="row"><button class="pri" data-pk-rsend>📣 Poslat upozornění vybraným</button></div><p id="pkrmsg" class="small" role="status"></p>':'';
 dlg('<h2>📣 Připomenutí dluhu</h2><p class="mut small">Zkopíruj text a pošli ho do skupiny nebo členovi.</p><textarea id="pkrt" rows="'+Math.min(14,t.split('\n').length+1)+'" style="width:100%">'+esc(t)+'</textarea><div class="row"><button class="pri" data-pk-rcopy>📋 Zkopírovat</button>'+(navigator.share?'<button data-pk-rshare>📤 Sdílet</button>':'')+'<button data-close>Zavřít</button></div>'+push,one?id:'');
}

function detail(id){
 const l=P.pokuty.filter(p=>p.clen===id&&(p.stav==='potvrzena'||p.stav==='zaplacena')),d=dluh(id);
 dlg('<h2>'+esc(nm(id))+'</h2><p>Dluh: <b class="'+(d?'pk-red':'pk-ok-t')+'">'+kc(d)+'</b> · zaplaceno: <b>'+kc(zapl(id))+'</b></p>'+
  (d?'<div class="row"><button class="pri" data-pk-payall="'+esc(id)+'">Zaplatit vše ('+kc(l.filter(p=>p.stav==='potvrzena').reduce((a,p)=>a+cenaTed(p),0))+')</button><button data-pk-remind="'+esc(id)+'">📣 Připomenout</button></div>':'')+
  (l.length?tbl(['Datum','Za co','Částka',''],l.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[day(p.datum),label(p),'<b>'+kc(p.castka)+'</b>'+(p.stav==='zaplacena'?' ✓':''),fineBtns(p)])):'<p class="mut">Žádné pokuty.</p>')+
  '<div class="row"><button data-pk-new2="'+esc(id)+'">+ Nová pokuta</button><button data-close>Zavřít</button></div>',id);
}

// ----- akce -----
const finePay=(p,d)=>{const c=cenaTed(p);if(c!==+p.castka)p={...p,castka:c,puvodne:+p.castka,poznamka:[p.poznamka,'sleva za rychlé zaplacení, původně '+kc(p.castka)].filter(Boolean).join(', ')};return finePay0(p,d)};
const finePay0=(p,d)=>put('pokuty',p.id,{...stripId(p),stav:'zaplacena',zaplaceno:d}).then(()=>put('pokladna','p-'+p.id,{typ:'prijem',castka:+p.castka,datum:d,popis:'Pokuta – '+nm(p.clen)+' ('+(p.nazev||'')+')',pokuta:p.id}));
const stripId=p=>{const {id,...r}=p;return r};
const reopen=id=>()=>{if(id&&$('#dlg').open)detail(id)};
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-pk-tab],[data-pk-remind],[data-pk-rcopy],[data-pk-rshare],[data-pk-rsend],[data-pk-rpm],[data-pk-rpo],[data-pk-rpprint],[data-pk-rpcsv],[data-pk-new],[data-pk-new2],[data-pk-dl],[data-pk-f],[data-pk-clen],[data-pk-pay],[data-pk-unpay],[data-pk-delf],[data-pk-payall],[data-pk-ok],[data-pk-no],[data-pk-ok-all],[data-pk-bnew],[data-pk-delb],[data-pk-knew],[data-pk-seed],[data-pk-kup],[data-pk-kdn],[data-pk-kedit],[data-pk-kdel],[data-pk-udel],[data-pk-nes],[data-pk-nam],[data-pk-cil],[data-pk-cilx]');
 if(t&&t.dataset.pkNes){nesForm(t.dataset.pkNes);return}
 if(!t||!isA())return;const d=t.dataset,inDlg=!!t.closest('dialog'),cl=inDlg?($('#dlg').dataset.pkc||''):'';
 const finById=id=>P.pokuty.find(p=>p.id===id);
 if(d.pkTab){P.tab=d.pkTab;render();return}
 if('pkNew' in d){fineForm();return}
 if(d.pkNam){namForm(d.pkNam);return}
 if('pkCil' in d){cilForm();return}
 if('pkCilx' in d){if(confirm('Zrušit cíl, na který šetříte? Peníze v pokladně zůstanou.')){const {cil,...c}=P.cfg;run(()=>put('pokuty_katalog','_nastaveni',c))}return}
 if(d.pkNew2!==undefined){fineForm({clen:d.pkNew2});return}
 if(d.pkRemind){remind(d.pkRemind);return}
 if('pkRsend' in d){
  const ids=[...document.querySelectorAll('#pkrwho input[name=rcl]:checked')].map(i=>i.value),tpl=($('#pkrpt').value||'').trim(),msg=$('#pkrmsg');
  if(!ids.length){msg.textContent='Zaškrtni aspoň jednoho člena.';return}
  if(!tpl){msg.textContent='Napiš text zprávy.';return}
  if(!confirm('Poslat upozornění '+ids.length+' '+(ids.length===1?'členovi':'členům')+'?'))return;
  t.disabled=true;msg.textContent='Odesílám…';const ok=[],no=[],bad=[];
  for(const id of ids){
   const m=memb(id),l=P.pokuty.filter(p=>p.clen===id&&p.stav==='potvrzena');if(!m||!l.length)continue;
   const body=tpl.replace(/\{jmeno\}/g,m.name).replace(/\{castka\}/g,kc(sumOf(l))).replace(/\{pocet\}/g,l.length+(l.length===1?' pokuta':l.length<5?' pokuty':' pokut'));
   try{(await Extra.pushTo(id,'Nezaplacené pokuty',body,'/#pokuty'))?ok.push(m.name):no.push(m.name)}catch{bad.push(m.name)}
  }
  t.disabled=false;
  msg.textContent=(ok.length?'✓ Odesláno: '+ok.join(', ')+'. ':'')+(no.length?'Nemají zapnutá upozornění: '+no.join(', ')+'. ':'')+(bad.length?'Nepovedlo se: '+bad.join(', ')+'.':'');return}
 if('pkRcopy' in d){const ta=$('#pkrt');try{await navigator.clipboard.writeText(ta.value);t.textContent='✓ Zkopírováno'}catch{ta.select();document.execCommand('copy');t.textContent='✓ Zkopírováno'}return}
 if('pkRshare' in d){try{await navigator.share({text:$('#pkrt').value})}catch{}return}
 if(d.pkRpm){P.rp={m:d.pkRpm,o:0};render();return}
 if(d.pkRpo!==undefined){P.rp.o=d.pkRpo==='0'?0:P.rp.o+(+d.pkRpo);render();return}
 if('pkRpprint' in d){rpPrint();return}
 if('pkRpcsv' in d){rpCsv();return}
 if('pkDl' in d){P.dl=!P.dl;render();return}
 if(d.pkF){P.f=d.pkF;render();return}
 if(d.pkClen){detail(d.pkClen);return}
 if(d.pkPay){const p=finById(d.pkPay);if(p)run(()=>finePay(p,today),reopen(cl));return}
 if(d.pkUnpay){const p=finById(d.pkUnpay);if(p){const {puvodne,zolikDne,...o}=stripId(p);if(puvodne){o.castka=puvodne;o.poznamka=String(o.poznamka||'').replace(/(, )?sleva za rychlé zaplacení, původně .*$/,'')}run(()=>put('pokuty',p.id,{...o,stav:'potvrzena',zaplaceno:''}).then(()=>del('pokladna','p-'+p.id)),reopen(cl))}return}
 if(d.pkDelf){const p=finById(d.pkDelf);if(p&&confirm('Smazat pokutu „'+(p.nazev||'')+'“ pro '+nm(p.clen)+'?'))run(async()=>{if(p.stav==='zaplacena')await del('pokladna','p-'+p.id);await del('pokuty',p.id)},reopen(cl));return}
 if(d.pkPayall){const l=P.pokuty.filter(p=>p.clen===d.pkPayall&&p.stav==='potvrzena');run(async()=>{for(const p of l)await finePay(p,today)},reopen(d.pkPayall));return}
 if(d.pkOk!==undefined){const x=suggestions()[+d.pkOk];if(x)run(()=>put('pokuty',rid(),mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,poznamka:x.note,zdroj:x.z})));return}
 if(d.pkNo!==undefined){const x=suggestions()[+d.pkNo];if(x)run(()=>put('pokuty',rid(),{...mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,zdroj:x.z}),stav:'zamitnuta'}));return}
 if('pkOkAll' in d){const s=suggestions();run(async()=>{for(const x of s)await put('pokuty',rid(),mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,poznamka:x.note,zdroj:x.z}))});return}
 if(d.pkBnew){bForm(d.pkBnew);return}
 if(d.pkDelb){if(confirm('Smazat záznam z pokladny?'))run(()=>del('pokladna',d.pkDelb));return}
 if('pkKnew' in d){katForm();return}
 if('pkSeed' in d){run(async()=>{let i=0;for(const [nazev,popis,castka,typ,jednotka,auto,predem] of DEFAULTS)await put('pokuty_katalog',rid(),{nazev,popis,castka,typ,jednotka,auto,...(predem?{predem}:{}),poradi:i++})});return}
 if(d.pkKup!==undefined||d.pkKdn!==undefined){const i=+(d.pkKup??d.pkKdn),j=d.pkKup!==undefined?i-1:i+1,l=P.katalog;if(!l[i]||!l[j])return;
  run(async()=>{const order=[...l];[order[i],order[j]]=[order[j],order[i]];for(let n=0;n<order.length;n++){const {id,...r}=order[n];await put('pokuty_katalog',id,{...r,poradi:n})}});return}
 if(d.pkKedit){const k=P.katalog.find(x=>x.id===d.pkKedit);if(k)katForm(k);return}
 if(d.pkKdel){const k=P.katalog.find(x=>x.id===d.pkKdel);if(k&&confirm('Smazat „'+k.nazev+'“ ze sazebníku? Už zapsané pokuty zůstanou.'))run(()=>del('pokuty_katalog',k.id));return}
 if(d.pkUdel){if(confirm('Odpojit tento účet od člena? Člen přestane vidět své pokuty.'))run(async()=>{const {error}=await client().from('pokuty_ucty').delete().eq('email',d.pkUdel);if(error)throw error;P.ucty=P.ucty.filter(u=>u.email!==d.pkUdel)});return}
});
document.addEventListener('change',e=>{
 if(e.target.name==='auto'&&e.target.closest('#pkk')){const p=document.querySelector('#pkk [data-pkpredem]');p.hidden=!/^omluva_/.test(e.target.value);return}
 const f=e.target.closest('#pkf');if(!f)return;
 if(e.target.name==='kat'){const k=P.katalog.find(x=>x.id===f.kat.value);if(k){f.nazev.value=k.nazev;f.castka.value=k.castka}}
});
document.addEventListener('submit',async e=>{
 const f=e.target,fid=f.getAttribute('id')||''; // ne f.id: políčko name="id" by ho přebilo
 if(!/^pk/.test(fid)||!isA()&&fid!=='pknes')return;
 e.preventDefault();const v=Object.fromEntries(new FormData(f));
 const close=()=>{if($('#dlg').open)$('#dlg').close()};
 if(fid==='pknes'){
  const t=v.text.trim(),b=f.querySelector('.pri');if(t.length<3){$('#pkerr').textContent='Napiš aspoň pár slov.';return}
  b.disabled=true;const {error}=await client().from('pokuty_namitky').insert({pokuta:v.pid,clen:P.me,text:t});
  if(error){b.disabled=false;$('#pkerr').textContent=/duplicate/i.test(error.message||'')?'K téhle pokutě už jsi nesouhlas poslal.':'Odeslání se nepovedlo. Zkus to za chvíli.';return}
  close();await loadNam();render();return;
 }
 if(fid==='pknam'){const co=e.submitter&&e.submitter.value==='zamitnuto'?'zamitnuto':'uznano';close();run(()=>namVyrid(v.nid,co,(v.odpoved||'').trim()));return}
 if(fid==='pksz'){run(()=>put('pokuty_katalog','_nastaveni',{...P.cfg,sleva:+v.proc>0?{proc:+v.proc,dny:Math.max(1,+v.dny||3)}:null,zolik:+v.max>0?{max:+v.max}:null}));return}
 if(fid==='pktr'){const ids=[...f.querySelectorAll('[name=clen]:checked')].map(x=>x.value),k=P.katalog.find(x=>x.id===v.kat),r=data.zavody.find(x=>x.id===v.tr);if(!ids.length||!k){$('#pkerr').textContent='Zaškrtni aspoň jednoho člověka.';return}close();run(async()=>{for(const clen of ids)await put('pokuty',rid(),mkFine({clen,katalogId:k.id,nazev:k.nazev,castka:k.castka,datum:r.date,zavod:r.id,poznamka:'trénink '+day(r.date)}))});return}
 if(fid==='pkcil'){close();run(()=>put('pokuty_katalog','_nastaveni',{...P.cfg,cil:{nazev:v.nazev.trim(),castka:+v.castka,clenum:!!v.clenum}}));return}
 if(fid==='pkf'){
  const ids=[...f.querySelectorAll('[name=clen]:checked')].map(x=>x.value);if(!ids.length){$('#pkerr').textContent='Vyber aspoň jednoho člena.';return}
  const k=P.katalog.find(x=>x.id===v.kat);close();
  run(async()=>{for(const clen of ids)await put('pokuty',rid(),mkFine({clen,katalogId:k?k.id:'',nazev:v.nazev.trim(),castka:v.castka,datum:v.datum,zavod:v.zavod,poznamka:v.poznamka.trim()}))});
 }else if(fid==='pkk'){
  const id=v.kid||rid(),old=P.katalog.find(x=>x.id===id)||{};close();
  run(()=>put('pokuty_katalog',id,{nazev:v.nazev.trim(),popis:v.popis.trim(),castka:+v.castka,typ:'jednorazova',jednotka:'',auto:v.auto,...(/^omluva_/.test(v.auto)?{predem:Math.max(0,Math.min(30,Math.round(+v.predem||0)))}:{}),poradi:old.poradi??Math.max(-1,...P.katalog.map(x=>+x.poradi||0))+1}));
 }else if(fid==='pkb'){
  close();run(()=>put('pokladna',rid(),{typ:v.typ,castka:+v.castka,datum:v.datum,popis:v.popis.trim()}));
 }else if(fid==='pku'){
  const email=v.email.trim().toLowerCase();
  run(async()=>{const {error}=await client().from('pokuty_ucty').upsert({email,clen:v.clen});if(error)throw error;const {data:u}=await client().from('pokuty_ucty').select('email,clen');P.ucty=u||[]});
 }else if(fid==='pkod'){
  run(()=>put('pokuty_katalog','_nastaveni',{...P.cfg,od:v.od,...(v.urokOd?{urokOd:v.urokOd}:{})}));
 }
});
// průběžné hlídání (js/zive.js): pokuty, pokladna a účty
async function obnov(){
 if(!P.loaded||P.loading||P.err||!sess()||!(isA()||P.me))return {};
 const otisk=()=>JSON.stringify([P.nam,P.oml,P.neo,P.stav,P.reg,P.ucty,P.katalog,P.pokuty,P.pokladna,P.cfg]),pred=otisk();
 const {data:u,error}=await client().from('pokuty_ucty').select('email,clen');if(!error&&u&&JSON.stringify(u)!==JSON.stringify(P.ucty))P.ucty=u;
 await loadAll();return {zmena:otisk()!==pred};
}
window.Pokuty={slevaTxt,slevaPush,uctyHtml,ucty:()=>[P.reg?P.ucty.filter(jeReg).length:null,P.ucty.length],obnov,page,init,access,reset,isMember:()=>!!P.me,state:P};
if(location.hash==='#pokuty'){try{render()}catch{}}
})();
