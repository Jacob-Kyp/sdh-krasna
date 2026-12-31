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
const S={uc:null,lh:null,ne:'',nt:'',ank:null,hl:null,vys:null,pod:null,vrac:null,prav:null,souh:null,nep:null,pru:null,oml:null,busy:false,err:'',msg:'',vse:false};
// dnešní akce zmizí hodinu po začátku
const poHodine=r=>{if(r.date!==today||!cas(r))return false;const [h,m]=r.start.split(':').map(Number),n=new Date();return n.getHours()*60+n.getMinutes()>h*60+m+60};
const akce=()=>data.zavody.filter(r=>r.date>=today&&(training(r)||!ran(r))&&!poHodine(r)).sort(byDate);
const zaDni=d=>Math.round((Date.parse(d)-Date.parse(today))/864e5);
const kdy=d=>{const n=zaDni(d);return n===0?'dnes':n===1?'zítra':n<5?'za '+n+' dny':'za '+n+' dní'};
const denG=d=>['neděle','pondělí','úterý','středy','čtvrtka','pátku','soboty'][new Date(d+'T12:00:00').getDay()];
const den=d=>new Date(d+'T12:00:00').toLocaleDateString('cs-CZ',{weekday:'long'});
const cas=r=>/^\d{1,2}:\d{2}$/.test(r.start||'')?r.start:'';

// ----- načtení -----
async function stahni(){
 // i proběhlé akce bez zapsané sestavy, aby se docházka předvyplnila z odpovědí
 const ids=[...new Set([...akce(),...data.zavody.filter(r=>r.date<=today&&zaDni(r.date)>=-60&&!lineup(r).length)].map(r=>r.id))],q=[ids.length?sb.from('ucast').select('*').in('zavod',ids):Promise.resolve({data:[]}),sb.from('ankety').select('*').order('created_at',{ascending:false}),sb.from('ankety_hlasy').select('*'),ja()?sb.rpc('moje_vystroj'):Promise.resolve({data:[]}),sb.rpc('ucast_lhuty'),ja()?sb.from('vystroj_podpisy').select('*').eq('clen',ja()).order('created_at',{ascending:false}):Promise.resolve({data:[]}),ja()?sb.from('vystroj_vraceni').select('*').eq('clen',ja()).order('created_at',{ascending:false}):Promise.resolve({data:[]}),sb.from('pravidla').select('*').order('verze',{ascending:false}),sb.from('pravidla_souhlas').select('*'),sb.from('nepritomnosti').select('*').order('od'),sb.rpc('pruvodce_stav'),ja()?sb.from('ucast').select('*').eq('clen',ja()).eq('stav','ne'):Promise.resolve({data:[]})];
 const [u,a,h,v,l,p,w,pr,so,np,ps,om]=await Promise.all(q.map(x=>Promise.resolve(x).then(y=>y,()=>({error:1}))));
 const o={};if(!u.error&&Array.isArray(u.data))o.uc=u.data;if(!a.error&&Array.isArray(a.data))o.ank=a.data.sort((x,y)=>String(y.created_at).localeCompare(String(x.created_at)));if(!h.error&&Array.isArray(h.data))o.hl=h.data;if(!v.error&&Array.isArray(v.data))o.vys=v.data;
 if(!l.error&&Array.isArray(l.data))o.lh=Object.fromEntries(l.data.map(x=>[x.zavod,x]));if(!pr.error&&Array.isArray(pr.data))o.prav=pr.data.sort((x,y)=>y.verze-x.verze);if(!so.error&&Array.isArray(so.data))o.souh=so.data;if(!np.error&&Array.isArray(np.data))o.nep=np.data.sort((x,y)=>String(x.od).localeCompare(String(y.od)));
 if(!ps.error&&Array.isArray(ps.data))o.pru=ps.data;if(!om.error&&Array.isArray(om.data))o.oml=om.data;
 if(!w.error&&Array.isArray(w.data))o.vrac=w.data.sort((x,y)=>String(y.created_at).localeCompare(String(x.created_at)));if(!p.error&&Array.isArray(p.data))o.pod=p.data.sort((x,y)=>String(y.created_at).localeCompare(String(x.created_at)));
 o.err=u.error||a.error||h.error||v.error?'Něco se nepodařilo načíst. Zkontroluj připojení a otevři stránku znovu.':'';return o;
}
async function load(){
 if(S.busy||!sb||!session||!smi())return;S.busy=true;
 try{Object.assign(S,await stahni())}catch{S.err='Něco se nepodařilo načíst. Zkontroluj připojení a otevři stránku znovu.'}
 S.busy=false;S.nacteno=true;zapisPlochu();if(!rozepsano())render();else menu();
}
const chci=()=>{if(!S.nacteno&&!S.busy)queueMicrotask(load)};
async function obnov(){
 if(!S.nacteno||S.busy||!session||!smi())return {};const o=()=>JSON.stringify([S.uc,S.lh,S.ank,S.hl,S.vys,S.pod,S.vrac,S.prav,S.souh,S.nep,S.pru]),pred=o();
 try{Object.assign(S,await stahni())}catch{return {}}menu();return {zmena:o()!==pred};
}
function reset(){Object.assign(S,{uc:null,lh:null,ne:'',nt:'',ank:null,hl:null,vys:null,pod:null,vrac:null,prav:null,souh:null,nep:null,pru:null,oml:null,nacteno:false,err:'',msg:'',vse:false})}

// ----- číslo na ikoně aplikace (iPhone od iOS 16.4 s povoleným upozorněním, počítač; Android ukazuje jen tečku) -----
// Kolik čeho čeká si pamatuje i service worker, aby číslo naskočilo i s upozorněním, když je aplikace zavřená.
let ikN='';
// přihlášení uložené v telefonu, které web teprve ověřuje: číslo se do té doby nemaže
const ulozeny=()=>{try{return Object.keys(localStorage).some(k=>/^sb-.+-auth-token/.test(k))}catch{return false}};
const soucet=d=>Object.values(d).reduce((a,x)=>a+x,0);
function ikona(d){
 const k=JSON.stringify(d);if(k===ikN)return;ikN=k;const n=soucet(d);
 try{const p=n?navigator.setAppBadge&&navigator.setAppBadge(n):navigator.clearAppBadge&&navigator.clearAppBadge();if(p&&p.catch)p.catch(()=>{})}catch{}
 try{navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage({ikona:d})).catch(()=>{})}catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){ikN='';menu()}});

// ----- rámeček v menu -----
const dluh=()=>{const me=ja();return me&&Pokuty.state.loaded?Pokuty.state.pokuty.filter(p=>p.clen===me&&p.stav==='potvrzena').reduce((a,p)=>a+(+p.castka||0),0):0};
const bezOdpovedi=()=>{const me=ja();return me&&S.uc?akce().filter(r=>zaDni(r.date)<=14&&!stav(r,me)):[]};
const jde=a=>!a.zavrena&&(!a.konec||a.konec>=today);
const bezHlasu=()=>{const me=ja();return me&&S.ank&&S.hl?S.ank.filter(a=>jde(a)&&!S.hl.some(h=>h.anketa===a.id&&h.clen===me)):[]};
function menu(){
 const box=document.getElementById('mclen');if(!box)return;const on=!!session&&!!window.Pokuty&&Pokuty.state.loaded&&smi();if(box.hidden!==!on)box.hidden=!on;if(!on){$('#burger')?.classList.remove('tecka');if(!session&&!ulozeny())ikona({});return}chci();
 const me=ja(),q=h=>box.querySelector('a[href="#'+h+'"]'),uk=(h,v)=>{const a=q(h);if(a&&a.hidden!==!v)a.hidden=!v};
 uk('prehled',me);uk('vystroj',me);uk('poslat-fotku',me&&!canWrite);uk('vyzva',!!(window.Clenove&&Clenove.bezi()));
 const zn=(h,t,ti)=>{const a=q(h);if(!a)return;let e=a.querySelector('.mzn');if(!t){if(e)e.remove();return}if(!e){e=document.createElement('em');e.className='mzn';a.append(e)}if(e.textContent!==t)e.textContent=t;e.title=ti};
 const d=dluh(),u=bezOdpovedi().length,h=bezHlasu().length,p=kPodpisu().length,pq=nepotvrzena()?1:0;
 zn('pokuty',d?kc(d):'','Tvůj dluh');zn('ucast',u?String(u):'','Čeká na tvoji odpověď');zn('ankety',h?String(h):'','Ještě jsi nehlasoval');zn('vystroj',p?String(p):'','Čeká na tvůj podpis');zn('pravidla',pq?'nové':'','Přečti si je a potvrď');uk('pravidla',adm()||!!(S.prav&&S.prav.length));
 if(S.nacteno)ikona(me?ceka():{});
 const b=$('#burger');if(b){b.classList.toggle('tecka',u+h+p+pq>0);b.setAttribute('aria-label',u+h+p+pq?'Otevřít menu, něco čeká na tvoji odpověď':'Otevřít menu')}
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
// lhůta na omluvu bez pokuty (počítá ji databáze podle sazebníku); záložní sestava pokuty nemá
// datum bez roku, když je blízko, a tečka na konec věty jen tam, kde ještě není
const dm=d=>Math.abs(zaDni(d))<300?day(d).replace(/ \d{4}$/,''):day(d),tec=t=>t.endsWith('.')?t:t+'.';
const doKdy=(lh,mu)=>{const n=zaDni(lh);return n>7?['Omluvit se bez pokuty jde do '+denG(lh)+' '+dm(lh)]:n===0?['Omluvit se bez pokuty jde už jen dnes.',!mu]:n===1?['Omluvit se bez pokuty jde ještě do zítřka']:['Omluvit se bez pokuty jde ještě '+n+(n<5?' dny':' dní')+', do '+denG(lh)+' '+dm(lh)]};
const lhuta=r=>(S.lh&&S.lh[r.id]&&S.lh[r.id].lhuta)||'';
const poLhute=r=>!!lhuta(r)&&today>lhuta(r);
const cenaOml=r=>S.lh&&S.lh[r.id]&&S.lh[r.id].castka?kc(S.lh[r.id].castka):'';
const pokutuje=id=>!!id&&!!clen(id)&&!zalozni(clen(id));
const isoD=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
function mojeOml(r,me,mu){
 const lh=lhuta(r),po=poLhute(r),c=cenaOml(r),plati=lh&&pokutuje(me),x=radek(r,me)||{};
 if(S.ne===r.id)return '<form class="uc-p" data-ucf="'+esc(r.id)+'" novalidate><label class="small">Proč nepřijdeš?<input data-ucd maxlength="80" autocomplete="off" placeholder="např. práce" value="'+esc(S.nt)+'"></label><p class="mut small">Bez důvodu to nejde odeslat. Uvidí ho celý tým.</p>'+(plati&&po&&mu!=='ne'?'<p class="small pk-red"><b>Je to pozdní omluva.</b> Lhůta byla do '+tec(denG(lh)+' '+dm(lh)+(c?', pokuta je '+c:''))+'</p>':'')+'<div class="row"><button class="pri">'+(mu==='ne'?'Uložit důvod':'Odeslat omluvu')+'</button><button type="button" data-ucx>Zrušit</button></div><p class="small pk-red" data-ucerr role="alert"></p></form>';
 if(mu==='ne')return '<p class="small uc-p">Omluveno'+(x.omluveno_at?' '+dm(isoD(x.omluveno_at)):'')+': '+(x.pozn?'„'+esc(x.pozn)+'“':'bez důvodu')+'. <button type="button" class="fx-link" data-ucdu="'+esc(r.id)+'">Změnit důvod</button></p>'+(x.pozde&&plati?'<p class="small pk-red">Pozdní omluva, lhůta byla do '+tec(dm(x.lhuta||lh))+(c?' Pokuta '+c+'.':'')+'</p>':'');
 if(!plati)return '';if(po)return '<p class="small mut uc-p">Lhůta na omluvu byla do '+tec(dm(lh))+(c?' Pozdní omluva stojí '+c+'.':'')+'</p>';
 const [t,cer]=doKdy(lh,mu),nk=!mu&&Pokuty.state.katalog.find(k=>k.auto==='neodpoved');return '<p class="small uc-p '+(cer?'pk-red':'mut')+'">'+(cer?'<b>'+t+'</b>':tec(t))+(nk?' Když se neozveš vůbec, stojí to '+kc(nk.castka)+'.':'')+'</p>';
}
function ucKarta(r,det,kr){
 if(!S.uc)return '';
 const me=ja(),mu=me?stav(r,me):'',vs=data.tym.filter(m=>!zalozni(m)||stav(r,m.id)),l=k=>vs.filter(m=>stav(r,m.id)===k),A=l('ano'),N=l('ne'),B=l('');
 const pz=m=>{const x=radek(r,m.id);return x&&(x.pozn||x.pozde&&adm())?' <span class="mut">('+esc([x.pozn,x.pozde&&adm()&&'pozdě'].filter(Boolean).join(', '))+')</span>':''},jmena=x=>x.map(m=>esc(jm(m))+pz(m)).join(', ');
 return '<section class="card uc" data-ucbox="'+esc(r.id)+'"'+(det?' data-det="1"':'')+(kr?' data-kr="1"':'')+'>'+(det?'<h3>'+(training(r)?'Přijdeš?':'Pojedeš?')+'</h3>':'<div class="uc-h"><div><b class="uc-n">'+esc(r.name)+'</b>'+(training(r)&&String(r.name).trim().toLowerCase()===String(leagueLabel(r)).toLowerCase()?'':' <span class="badge" '+col(r)+'>'+esc(leagueLabel(r))+'</span>')+'<br><span class="mut small">'+den(r.date)+' '+dm(r.date)+(cas(r)?' · '+cas(r):'')+' · <b>'+kdy(r.date)+'</b></span></div><button class="small" data-open="'+esc(r.id)+'">Detail</button></div>')+
  (me?'<div class="uc-b" role="group" aria-label="Přijdeš?"><button data-uc="ano" data-ucr="'+esc(r.id)+'" class="ano" aria-pressed="'+(mu==='ano'&&S.ne!==r.id)+'">✅ Přijdu</button><button data-uc="ne" data-ucr="'+esc(r.id)+'" class="ne" aria-pressed="'+(mu==='ne'||S.ne===r.id)+'">❌ Nepřijdu</button></div>'+
   mojeOml(r,me,mu):'')+
  (kr?postInfo(r)+'<details class="kdo small"><summary>'+esc(kolik(A.length,N.length,B.length))+'</summary>':'')+
  '<div class="uc-l small"><p><b class="pk-ok-t">Přijde '+A.length+'</b>'+(A.length?': '+jmena(A):'')+'</p>'+(N.length?'<p><b class="pk-red">Nepřijde '+N.length+'</b>: '+jmena(N)+'</p>':'')+(B.length?'<p class="mut">Ještě nenapsali: '+B.map(m=>esc(jm(m))).join(', ')+'</p>':'')+'</div>'+
  (adm()?'<div class="row">'+(B.some(m=>m.id!==me)?'<button class="small" data-ucprip="'+esc(r.id)+'">📣 Připomenout '+B.filter(m=>m.id!==me).length+'</button>':'')+'<button class="small" data-ucza="'+esc(r.id)+'">Zapsat za někoho</button></div><p class="small" data-ucmsg="'+esc(r.id)+'" role="status"></p>':'')+(kr?'</details>':'')+'</section>';
}
function ucast(){
 const t='📅 Přijdu / nepřijdu',b=brana(t);if(b)return b;const l=akce(),blizko=l.filter((r,i)=>i<3||zaDni(r.date)<=45),uk=S.vse?l:blizko;
 return '<h1>'+t+'</h1><p class="mut">Ťukni, jestli přijdeš na trénink nebo závod. Když nepřijdeš, napiš důvod. Odpovědi a důvody vidí jen tým, u závodů je na webu vidět, kdo jede.</p>'+chyba()+(ja()||adm()?'<div class="row"><button data-nep>📅 Nebudu od – do</button></div>':'')+nepSeznam()+
  (!S.uc?(S.nacteno?'':'<p class="mut">Načítám…</p>'):l.length?'<div class="stack">'+uk.map(r=>ucKarta(r)).join('')+'</div>'+(l.length>uk.length?'<div class="row"><button data-ucvse>Ukázat další ('+(l.length-uk.length)+')</button></div>':''):'<section class="card"><p class="mut">V kalendáři zatím není žádný trénink ani závod.</p></section>');
}
// ===================== Nebudu od – do =====================
const nepAkce=(od,d)=>akce().filter(r=>r.date>=od&&r.date<=d);
const odDo=n=>n.od===n.do?day(n.od):day(n.od)+' – '+day(n.do);
const akci=n=>n+(n===1?' akce':n<5&&n>0?' akce':' akcí');
function nepSeznam(){
 const me=ja(),l=(S.nep||[]).filter(n=>n.do>=today&&(adm()||n.clen===me)&&clen(n.clen));if(!l.length)return '';
 return '<section class="card"><h2>'+(adm()?'Kdo kdy nebude':'Kdy nebudeš')+'</h2>'+l.map(n=>'<div class="pk-row"><div>'+(adm()?'<b>'+esc(jm(clen(n.clen)))+'</b> · ':'')+'<b>'+odDo(n)+'</b><br><span class="mut small">„'+esc(n.duvod)+'“ · '+(k=>k?'omluveno z '+(k===1?'1 akce':k+' akcí'):'zatím tam žádná akce není')((S.uc||[]).filter(x=>x.nepr===n.id&&x.stav==='ne').length)+'</span></div><button class="small" data-neprus="'+esc(n.id)+'">Zrušit</button></div>').join('')+'</section>';
}
function nepForm(){
 const me=ja();if(!me&&!adm())return;const max=new Date(Date.parse(today)+365*864e5).toISOString().slice(0,10);
 otevri('<h2>📅 Nebudu od – do</h2><p class="mut small">Dovolená, nemoc, zranění. Web tě omluví ze všech tréninků a závodů v té době, i z těch, které se do kalendáře přidají až potom.</p><form id="nepf" novalidate>'+(adm()?'<label>Kdo<select name="kdo">'+data.tym.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'cs')).map(m=>'<option value="'+esc(m.id)+'"'+(m.id===me?' selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select></label>':'')+'<div class="nepd"><label>Od<input type="date" name="od" value="'+today+'" min="'+today+'" max="'+max+'" required></label><label>Do<input type="date" name="do" min="'+today+'" max="'+max+'" required></label></div><label>Důvod<input name="duvod" maxlength="80" autocomplete="off" placeholder="např. dovolená"></label><div id="nepp" aria-live="polite"></div><p class="small pk-red" id="nepm" role="alert"></p><div class="row"><button class="pri">Omluvit</button><button type="button" data-close>Zrušit</button></div></form>');
 const f=$('#nepf'),m=$('#nepm'),kdo=()=>f.elements.kdo?f.elements.kdo.value:me;
 const nahled=()=>{
  const od=f.elements.od.value,d=f.elements.do.value,p=$('#nepp');f.elements.do.min=od||today;if(!od||!d||d<od){p.innerHTML='';return}
  const l=nepAkce(od,d),k=kdo(),za=k!==me,poz=r=>!za&&pokutuje(k)&&poLhute(r)&&stav(r,k)!=='ne';
  p.innerHTML=l.length?'<p class="small"><b>Týká se to '+(l.length===1?'1 akce':l.length+' akcí')+':</b></p><ul class="podl small">'+l.map(r=>'<li>'+esc(r.name)+' <span class="mut">'+day(r.date)+'</span>'+(stav(r,k)==='ne'?' <span class="mut">(už omluveno)</span>':stav(r,k)==='ano'?' <span class="mut">(měl/a jsi tam „přijdu“)</span>':'')+(poz(r)?' <span class="pk-red">pozdní omluva'+(cenaOml(r)?', '+cenaOml(r):'')+'</span>':'')+'</li>').join('')+'</ul>':'<p class="mut small">V té době zatím v kalendáři nic není. Když něco přibude, omluva se doplní sama.</p>';
  if(za)p.innerHTML+='<p class="mut small">Za člena se to zapíše jako včasná omluva.</p>';
 };
 f.addEventListener('input',()=>{m.textContent='';nahled()});nahled();
 f.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation();const b=f.querySelector('.pri'),od=f.elements.od.value,d=f.elements.do.value,t=f.elements.duvod.value.replace(/\s+/g,' ').trim();if(b.disabled)return;
  if(!od||!d){m.textContent='Vyplň, od kdy a do kdy nebudeš.';return}if(d<od){m.textContent='Konec je dřív než začátek.';return}if(kratky(t)){m.textContent='Napiš důvod, aspoň jedním slovem.';return}
  b.disabled=true;const {error}=await sb.rpc('nepritomnost_zadej',{p_od:od,p_do:d,p_duvod:t,p_clen:kdo()}).then(x=>x,er=>({error:er}));
  if(error){b.disabled=false;m.textContent=/MOC/.test(error.message||'')?'Máš zadaných moc období najednou. Nějaké nejdřív zruš.':'Neuložilo se to. Zkontroluj signál a zkus to znovu.';return}
  D().close();await znovu();
 };
}
async function nepZrus(id,b){
 const n=(S.nep||[]).find(x=>x.id===id);if(!n||!confirm('Zrušit '+odDo(n)+'? U akcí z té doby pak bude potřeba znovu odpovědět.'))return;b.disabled=true;
 const {error}=await sb.rpc('nepritomnost_zrus',{p_id:id}).then(x=>x,e=>({error:e}));if(error)S.msg='Zrušit se to nepovedlo. Zkus to znovu.';await znovu();S.msg='';
}
const detail=r=>!session||!window.Pokuty||!Pokuty.state.loaded||!smi()||r.date<today||!training(r)&&ran(r)?'':(chci(),ucKarta(r,true));
function dash(){
 if(!session||!ja())return '';chci();const l=bezOdpovedi(),pruv=pruvodce(true);if(!l.length)return pruv;
 return pruv+ucKarta(l[0]).replace('class="card uc"','class="card uc uc-d"')+(l.length>1?'<p class="small" style="margin:-4px 0 12px"><a href="#ucast">Čeká na tebe ještě '+(l.length-1)+' '+(l.length===2?'akce':l.length<6?'akce':'akcí')+' →</a></p>':'');
}
// překreslí jen karty jedné akce (na stránce i v otevřeném detailu závodu)
function ucZmena(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 document.querySelectorAll('[data-ucbox]').forEach(e=>{if(e.dataset.ucbox!==id)return;const h=ucKarta(r,!!e.dataset.det,!!e.dataset.kr);e.outerHTML=e.classList.contains('uc-d')?h.replace('class="card uc"','class="card uc uc-d"'):h});menu();
}
async function ucUloz(id,kdo,co,pozn='',pozde){
 const pred=(S.uc||[]).slice(),r=data.zavody.find(x=>x.id===id);if(!r||!kdo||!S.uc)return false;
 S.uc=pred.filter(x=>!(x.zavod===id&&x.clen===kdo));const stary=pred.find(x=>x.zavod===id&&x.clen===kdo),zust=co==='ne'&&stary&&stary.stav==='ne',novy={zavod:id,clen:kdo,stav:co,pozn,...(pozde===undefined?{}:{pozde})};
 // čas omluvy a pozdní omluvu určuje databáze; než odpoví, ukáže se odhad
 if(co)S.uc.push({created_at:new Date().toISOString(),omluveno_at:co==='ne'?(zust?stary.omluveno_at:new Date().toISOString()):null,lhuta:co==='ne'?(zust?stary.lhuta:lhuta(r)):null,pozde:co==='ne'&&(zust?!!stary.pozde:poLhute(r)),...novy});ucZmena(id);
 let error,d;try{({error,data:d}=co?await sb.from('ucast').upsert(novy,{onConflict:'zavod,clen'}).select():await sb.from('ucast').delete().eq('zavod',id).eq('clen',kdo))}catch(e){error=e}
 if(!error&&co&&Array.isArray(d)&&d[0]&&d[0].clen===kdo){S.uc=S.uc.map(x=>x.zavod===id&&x.clen===kdo?d[0]:x);ucZmena(id)}
 if(error){S.uc=pred;ucZmena(id);document.querySelectorAll('[data-ucbox]').forEach(e=>{if(e.dataset.ucbox===id)e.insertAdjacentHTML('beforeend','<p class="pk-msg" role="alert">Neuložilo se to. Zkontroluj signál a zkus to znovu.</p>')});return false}
 if(document.querySelector('.uc-d,.mp'))setTimeout(()=>{if(!rozepsano())render()},900);return true;
}
function ucZa(id,ne=''){
 const r=data.zavody.find(x=>x.id===id);if(!r||!adm())return;
 const f=m=>{const x=radek(r,m.id)||{},po=poLhute(r)&&pokutuje(m.id)&&m.id!==ja();return '<form class="uc-zf" data-uczn="'+esc(m.id)+'" novalidate><label class="small">Důvod<input data-ucd maxlength="80" autocomplete="off" placeholder="např. práce" value="'+esc(x.stav==='ne'?x.pozn:'')+'"></label>'+(po?'<label class="zas small"><input type="checkbox" name="vcas"'+(x.stav==='ne'&&!x.pozde?' checked':'')+'> Omluvil se včas, bez pokuty (lhůta byla do '+day(lhuta(r))+')</label>':'')+'<div class="row"><button class="pri small">Uložit</button></div><p class="small pk-red" data-ucerr role="alert"></p></form>'};
 otevri('<h2>Zapsat za někoho</h2><p class="mut small">'+esc(r.name)+', '+day(r.date)+'. Hodí se, když ti člen napíše jinam.</p><div data-uczaf="'+esc(id)+'">'+data.tym.map(m=>{const s=ne===m.id?'ne':stav(r,m.id);return '<div class="pk-row"><b>'+esc(m.name)+'</b><div class="row">'+[['ano','Přijde'],['ne','Nepřijde'],['','–']].map(([k,t])=>'<button class="small'+(s===k?' on':'')+'" data-uczak="'+k+'" data-uczam="'+esc(m.id)+'" aria-pressed="'+(s===k)+'"'+(k?'':' aria-label="Bez odpovědi"')+'>'+t+'</button>').join('')+'</div>'+(ne===m.id?f(m):'')+'</div>'}).join('')+'</div><div class="row"><button data-close>Zavřít</button></div>');
 if(ne)D().querySelector('[data-uczn] [data-ucd]').focus();
}
// formulář závodu a tréninku: „Kdo jede (docházka předem)“ se vyplní z odpovědí členů a změny správce se propíšou zpátky
const kdoJede=r=>data.tym.filter(m=>stav(r,m.id)==='ano').map(m=>m.id);
const nejede=(r,id)=>{const x=radek(r,id);return x&&x.stav==='ne'?(x.pozn||'nepřijde')+(x.pozde?', pozdě':''):''};
// kdo napsal „přijdu“: podle nich se po akci předvyplní docházka nebo sestava
const slibili=r=>S.uc||going(r).length?kdoJede(r):[];
async function predem(id,pred,po){
 if(!S.uc)return;const plus=po.filter(i=>!pred.includes(i)&&clen(i)),minus=pred.filter(i=>!po.includes(i));
 if(plus.length){const {error}=await sb.from('ucast').upsert(plus.map(c=>({zavod:id,clen:c,stav:'ano',pozn:''})),{onConflict:'zavod,clen'});if(error)throw error}
 for(const c of minus){const {error}=await sb.from('ucast').delete().eq('zavod',id).eq('clen',c);if(error)throw error}
 if(plus.length||minus.length){S.uc=S.uc.filter(x=>x.zavod!==id||!plus.includes(x.clen)&&!minus.includes(x.clen)).concat(plus.map(c=>({zavod:id,clen:c,stav:'ano',pozn:'',created_at:new Date().toISOString()})));menu()}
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

// ===================== Pravidla týmu =====================
// vydané znění se nemění; člen potvrzuje přesně to, co viděl. Lhůty a částky se berou ze sazebníku pokut.
const platna=()=>S.prav&&S.prav[0]||null;
const souhlas=(v,id)=>(S.souh||[]).find(s=>s.verze===v&&s.clen===id);
const nepotvrzena=()=>{const p=platna(),me=ja();return !!(p&&me&&S.souh&&!souhlas(p.verze,me))};
const dnyP=n=>+n===1?'den':+n>1&&+n<5?n+' dny':n+' dní';
function navrhP(text){
 const K=window.Pokuty?Pokuty.state.katalog:[],cfg=window.Pokuty?Pokuty.state.cfg:{},k=a=>K.find(x=>x.auto===a),ot=k('omluva_trenink'),oz=k('omluva_zavod'),nt=k('neomluva_trenink'),nz=k('neomluva_zavod'),ur=k('urok'),N=s=>s.replace(/\u00a0/g,' ');
 const body=['U každého tréninku a závodu napiš v části Přijdu / nepřijdu, jestli přijdeš. Když nemůžeš, napiš důvod.',
  ot&&'Z tréninku se omluv nejpozději '+dnyP(ot.predem)+' předem. Pozdní omluva stojí '+kc(ot.castka)+'.',
  oz&&'Ze závodu se omluv nejpozději '+dnyP(oz.predem)+' předem. Pozdní omluva stojí '+kc(oz.castka)+'.',
  (nt||nz)&&'Kdo nepřijde a neomluví se, nebo napíše „přijdu“ a nepřijde, platí '+[nt&&kc(nt.castka)+' za trénink',nz&&kc(nz.castka)+' za závod'].filter(Boolean).join(' a ')+'.',
  k('neodpoved')&&'Kdo přijde, ale předem se vůbec neozve, platí '+kc(k('neodpoved').castka)+'.',
  (ot||oz)&&'Když se trénink nebo závod přidá nebo přesune na poslední chvíli, je na omluvu čas ještě celý další den.',
  'Když budeš delší dobu pryč, zadej to jednou přes tlačítko Nebudu od – do. Omluví tě to ze všeho v té době.',
  ur&&'Kdo má nezaplacenou pokutu s datem od '+day(cfg.urokOd||'2027-01-01')+', tomu každou neděli přibude '+kc(ur.castka)+'.',
  cfg.sleva&&'Kdo zaplatí do '+(+cfg.sleva.dny===1?'jednoho dne':cfg.sleva.dny+' dnů')+' od potvrzení pokuty, má ji o '+cfg.sleva.proc+' % levnější. Na úrok to neplatí.',
  cfg.zolik&&'Každý má jednoho žolíka na rok. Smaže mu jednu pokutu do '+kc(cfg.zolik.max)+', ale ne úrok.',
  'Pokutu vždycky potvrzuje správce. Když s ní nesouhlasíš, napiš to přímo u ní v části Pokuty.',
  'Výstroj od sboru je jen půjčená. Převzetí podepiš v části Moje výstroj a na požádání ji vrať.'].filter(Boolean).map(N);
 return {body,sazebnik:K.map(x=>({n:x.nazev||'',p:x.popis||'',k:+x.castka||0})),text:text||''};
}
const stejneP=(a,b)=>JSON.stringify([a.body,a.sazebnik.map(x=>[x.n,x.p,x.k]).sort()])===JSON.stringify([b.body||[],(b.sazebnik||[]).map(x=>[x.n,x.p,x.k]).sort()]);
const pravHtml=o=>'<ol class="prl">'+(o.body||[]).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+(o.text?'<h3>Další pravidla</h3>'+String(o.text).split(/\n+/).filter(t=>t.trim()).map(t=>'<p>'+esc(t)+'</p>').join(''):'')+((o.sazebnik||[]).length?'<h3>Sazebník pokut</h3>'+tbl(['Pokuta','Částka'],o.sazebnik.map(x=>[esc(x.n)+(x.p?'<br><span class="mut small">'+esc(x.p)+'</span>':''),'<b>'+kc(x.k)+'</b>'])):'');
function pravidla(){
 const t='📜 Pravidla týmu',b=brana(t);if(b)return b;const me=ja(),p=platna();
 if(!S.prav)return '<h1>'+t+'</h1>'+chyba()+'<p class="mut">'+(S.nacteno?'Nepodařilo se načíst.':'Načítám…')+'</p>';
 if(!p)return '<h1>'+t+'</h1>'+chyba()+(adm()?'<section class="card podw"><h2>Ještě nejsou vydaná</h2><p>Takhle budou vypadat. Lhůty a částky se berou ze sazebníku. Dokud je nevydáš, členové je neuvidí.</p><div class="row"><button class="pri" data-pravvyd>Zkontrolovat a vydat</button></div></section><section class="card">'+pravHtml(navrhP(''))+'</section>':'<section class="card"><p class="mut">Správce pravidla zatím nevydal.</p></section>');
 const s=me&&souhlas(p.verze,me),L=lidi(),ano=L.filter(m=>souhlas(p.verze,m.id)),ne=L.filter(m=>!souhlas(p.verze,m.id)),jinak=adm()&&window.Pokuty&&Pokuty.state.loaded&&!stejneP(navrhP(''),p.obsah);
 return '<h1>'+t+'</h1><p class="mut">Platí od '+day(isoD(p.created_at))+'.</p>'+chyba()+
  (adm()?'<section class="card"><h2>Kdo potvrdil '+ano.length+' z '+L.length+'</h2>'+(ano.length?'<p class="small"><b class="pk-ok-t">Potvrdili:</b> '+ano.map(m=>esc(jm(m))+' <span class="mut">'+day(isoD(souhlas(p.verze,m.id).created_at))+'</span>').join(', ')+'</p>':'')+(ne.length?'<p class="small"><b class="pk-red">Ještě ne:</b> '+ne.map(m=>esc(jm(m))).join(', ')+'</p>':'<p class="small pk-ok-t">Hotovo, potvrdili všichni.</p>')+(jinak?'<p class="small pk-red"><b>Sazebník nebo lhůty se od vydání změnily.</b> Členové potvrdili starší znění, vydej nové.</p>':'')+
   '<div class="row">'+(ne.some(m=>m.id!==me)?'<button data-pravprip>📣 Připomenout '+ne.filter(m=>m.id!==me).length+'</button>':'')+'<button data-pravvyd'+(jinak?' class="pri"':'')+'>Upravit a vydat nové znění</button></div><p class="small" id="pravm" role="status"></p>'+(S.prav.length>1?'<details class="small"><summary>Starší znění ('+(S.prav.length-1)+')</summary>'+S.prav.slice(1).map(x=>'<div class="pk-row"><span>'+casT(x.created_at)+' · potvrdilo '+(S.souh||[]).filter(y=>y.verze===x.verze).length+'</span><button class="small" data-pravstar="'+x.verze+'">Zobrazit</button></div>').join('')+'</details>':'')+'</section>':'')+
  '<section class="card'+(me&&!s?' podw':'')+'">'+pravHtml(p.obsah)+(me?s?'<p class="pk-ok-t"><b>✅ Potvrdil/a jsi je '+casT(s.created_at)+'.</b></p>':'<div class="row"><button class="pri" data-pravano="'+p.verze+'">Přečetl/a jsem a souhlasím</button></div><p class="mut small">Uloží se tvoje jméno a čas. Zpátky to vzít nejde.</p>':'')+'</section>';
}
function pravForm(){
 const p=platna(),o=navrhP(p?p.obsah.text:''),jini=lidi().filter(m=>m.id!==ja());
 otevri('<h2>📜 '+(p?'Vydat nové znění':'Vydat pravidla')+'</h2><form id="prvf" novalidate><div class="prn">'+pravHtml({...o,text:''})+'</div><p class="mut small">Lhůty a částky se mění v Pokutách v Sazebníku.</p><label>Další pravidla (nepovinné, každé na nový řádek)<textarea name="text" rows="5" maxlength="4000" placeholder="např. Na závody nosíme jednotné tričko.">'+esc(o.text)+'</textarea></label>'+(jini.length?'<label class="zas"><input type="checkbox" name="push" checked> Poslat členům upozornění, ať si je přečtou</label>':'')+'<p class="mut small">'+(p?'Všichni budou muset potvrdit i nové znění. ':'')+'Vydané znění nejde změnit, jen nahradit novým.</p><p class="small pk-red" id="prvm" role="alert"></p><div class="row"><button class="pri">Vydat</button><button type="button" data-close>Zrušit</button></div></form>');
 const f=$('#prvf');f.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation();const b=f.querySelector('.pri'),m=$('#prvm');if(b.disabled)return;const text=f.elements.text.value.replace(/\r/g,'').trim(),push=f.elements.push&&f.elements.push.checked;
  if(p&&stejneP(o,p.obsah)&&text===(p.obsah.text||'')){m.textContent='Znění je stejné jako to vydané, není co vydávat.';return}
  b.disabled=true;const {error}=await sb.from('pravidla').insert({obsah:{...o,text}}).then(x=>x,er=>({error:er}));if(error){b.disabled=false;m.textContent='Vydání se nepovedlo. Zkus to znovu.';return}
  D().close();await znovu();if(push){const q=$('#pravm');if(q)q.textContent='Odesílám upozornění…';const r=await posli(jini.map(x=>x.id),'Pravidla týmu',(p?'Pravidla se změnila. ':'')+'Přečti si je a potvrď. Jsou tam lhůty na omluvy a pokuty.','/#pravidla');const w=$('#pravm');if(w)w.textContent=r}
 };
}
async function pravAno(v,b){
 b.disabled=true;const {error}=await sb.rpc('potvrd_pravidla',{p_verze:v}).then(x=>x,e=>({error:e}));
 if(error)S.msg=/ZMENA/.test(error.message||'')?'Správce mezitím vydal nové znění. Přečti si ho a potvrď.':'Neuložilo se to. Zkontroluj signál a zkus to znovu.';await znovu();S.msg='';
}
async function pravPrip(b){
 const p=platna(),l=lidi().filter(m=>m.id!==ja()&&!souhlas(p.verze,m.id)),m=$('#pravm');if(!l.length||!confirm('Poslat upozornění těm, kdo pravidla ještě nepotvrdili? ('+l.map(jm).join(', ')+')'))return;
 b.disabled=true;m.textContent='Odesílám…';const t=await posli(l.map(x=>x.id),'Pravidla týmu','Ještě jsi nepotvrdil pravidla týmu. Klepni, přečti si je a potvrď.','/#pravidla');b.disabled=false;const w=$('#pravm');if(w)w.textContent=t;
}

// ===================== Moje výstroj =====================
const kPodpisu=()=>ja()&&Array.isArray(S.vys)?S.vys.filter(g=>g.id&&!g.podepsano):[];
const kusu=n=>n+(n===1?' kus':n<5&&n>0?' kusy':' kusů');
const popisK=g=>[g.vel&&'vel. '+g.vel,g.inv&&'č. '+g.inv].filter(Boolean).join(' · ');
const popisV=g=>(g.typ||'Výstroj')+(popisK(g)?' '+popisK(g):'')+(g.pozn?' ('+g.pozn+')':'');
const vracKus=(l,g,p)=>(l||[]).filter(r=>r.clen===p.clen&&r.created_at>p.created_at&&r.polozky.some(x=>x.id===g.id)).at(-1);
const vracTxt=(r,g)=>{const x=r.polozky.find(y=>y.id===g.id);return 'vráceno '+day(r.datum)+', převzal/a '+r.prevzal+(x&&x.pozn?' ('+x.pozn+')':'')};
const casT=t=>{const d=new Date(t);return day(isoD(t))+' v '+d.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Prague'})};
const vysR=l=>l.map(g=>{const po=g.dalsi&&g.dalsi<=today;return '<div class="pk-row"><div><b>'+esc(g.typ||'Výstroj')+'</b>'+(popisK(g)?' · '+esc(popisK(g)):'')+'<br><span class="mut small">'+[g.od&&'máš od '+day(g.od),g.podepsano&&'podepsáno '+day(isoD(g.podepsano)),g.dalsi&&(po?'kontrola měla být '+day(g.dalsi):'kontrola '+day(g.dalsi)),g.stav==='oprava'&&'čeká na opravu'].filter(Boolean).join(' · ')+'</span></div></div>'}).join('');
function vystroj(){
 const t='🧰 Moje výstroj',b=brana(t);if(b)return b;if(!ja())return jenClen(t);
 const ne=kPodpisu(),ok=(S.vys||[]).filter(g=>!ne.includes(g)),pod=S.pod||[],vr=S.vrac||[];
 return '<h1>'+t+'</h1><p class="mut">Co máš půjčené od sboru.</p>'+chyba()+
  (ne.length?'<section class="card podw"><h2>✏️ Čeká na tvůj podpis</h2><p>Zkontroluj, jestli jsi tyhle věci opravdu dostal, a podepiš to prstem.</p>'+vysR(ne)+'<div class="row"><button class="pri" data-podepsat>Podepsat převzetí ('+kusu(ne.length)+')</button></div><p class="mut small">Když něco nesedí, nepodepisuj a napiš správci.</p></section>':'')+
  (ok.length||!ne.length?'<section class="card">'+(ne.length?'<h2>Už podepsané</h2>':'')+(!S.vys?(S.nacteno?'<p class="mut">Nepodařilo se načíst.</p>':'<p class="mut">Načítám…</p>'):ok.length?vysR(ok):'<p>Zatím nemáš nic zapsané.</p>')+'</section>':'')+
  (pod.length?'<section class="card"><h2>Moje podpisy</h2>'+pod.map(p=>'<div class="pk-row"><div><b>'+casT(p.created_at)+'</b><br><span class="mut small">'+esc(p.polozky.map(x=>x.typ||'Výstroj').join(', '))+'</span></div><button class="small" data-podpis="'+esc(p.id)+'">Zobrazit</button></div>').join('')+'</section>':'')+
  (vr.length?'<section class="card"><h2>Vrácené</h2>'+vr.map(v=>'<div class="pk-row"><div><b>'+day(v.datum)+'</b> · převzal/a '+esc(v.prevzal)+'<br><span class="mut small">'+esc(v.polozky.map(popisV).join(', '))+'</span></div></div>').join('')+'<p class="mut small">Potvrzení, že jsi věci vrátil. Nejde změnit ani smazat.</p></section>':'')+
  '<p class="mut small">Když tu něco nesedí nebo je potřeba opravit, napiš správci.</p>';
}
// ----- podpis prstem: ukládá se jako čára, ne jako fotka -----
const PW=600,PH=300,PROHL='Potvrzuji, že jsem od SDH Krásná převzal/a níže uvedené věci. Mám je jen půjčené, patří sboru a vrátím je, až o to sbor požádá.';
const zarT=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iPhone / iPad':/Android/.test(navigator.userAgent)?'Android':'Počítač';
function podpisForm(){
 const l=kPodpisu(),me=ja();if(!l.length||!me)return;let T=[],cur=null;
 otevri('<h2>✏️ Podepsat převzetí</h2><form id="podf" novalidate><p><b>'+esc(clen(me).name)+'</b></p><p>'+PROHL+'</p><ul class="podl">'+l.map(g=>'<li><b>'+esc(g.typ||'Výstroj')+'</b>'+(popisK(g)?' · '+esc(popisK(g)):'')+(g.od?' <span class="mut small">· vydáno '+day(g.od)+'</span>':'')+'</li>').join('')+'</ul><label class="zas"><input type="checkbox" name="ok"> Zkontroloval/a jsem to a všechno sedí.</label><p class="podh small">Podepiš se prstem do rámečku<button type="button" class="small" data-podx>Smazat</button></p><canvas class="podc" role="img" aria-label="Místo pro podpis"></canvas><p class="mut small">Podpis je napořád. Po odeslání ho nezměníš ani nesmažeš ty ani správce. Uloží se s tvým jménem, účtem a časem.</p><p class="small pk-red" id="podm" role="alert"></p><div class="row"><button class="pri">Odeslat podpis</button><button type="button" data-close>Zrušit</button></div></form>');
 const f=$('#podf'),c=f.querySelector('canvas'),x=c.getContext('2d'),m=$('#podm');
 const kresli=()=>{const w=c.clientWidth,k=Math.min(3,window.devicePixelRatio||1);if(!w)return;c.width=Math.round(w*k);c.height=Math.round(w*k*PH/PW);const q=c.width/PW;x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,PW,PH);x.strokeStyle='#c9cdd6';x.lineWidth=1.5;x.beginPath();x.moveTo(40,PH-62);x.lineTo(PW-40,PH-62);x.stroke();x.strokeStyle='#14286b';x.lineWidth=5;x.lineCap=x.lineJoin='round';for(const t of T){x.beginPath();t.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()}};
 const bod=e=>{const r=c.getBoundingClientRect();return [Math.max(0,Math.min(PW,Math.round((e.clientX-r.left)/r.width*PW))),Math.max(0,Math.min(PH,Math.round((e.clientY-r.top)/r.height*PH)))]};
 const pridej=e=>{for(const v of e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]){const p=bod(v),z=cur.at(-1);if(Math.hypot(p[0]-z[0],p[1]-z[1])<2)continue;cur.push(p);x.beginPath();x.moveTo(...z);x.lineTo(...p);x.stroke()}};
 c.addEventListener('pointerdown',e=>{if(cur||e.button>0)return;e.preventDefault();document.activeElement?.blur?.();try{c.setPointerCapture(e.pointerId)}catch{}cur=[bod(e)];cur.id=e.pointerId;T.push(cur);m.textContent=''});
 c.addEventListener('pointermove',e=>{if(cur&&cur.id===e.pointerId){e.preventDefault();pridej(e)}});
 const konec=e=>{if(cur&&cur.id===e.pointerId)cur=null};c.addEventListener('pointerup',konec);c.addEventListener('pointercancel',konec);
 c.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 f.querySelector('[data-podx]').onclick=()=>{T=[];cur=null;m.textContent='';kresli()};
 const zmena=()=>{if(c.isConnected&&D().open)kresli();else removeEventListener('resize',zmena)};addEventListener('resize',zmena);kresli();requestAnimationFrame(kresli);
 f.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation();const b=f.querySelector('.pri');if(b.disabled)return;
  if(!f.ok.checked){m.textContent='Nejdřív zaškrtni, že jsi seznam zkontroloval/a.';return}
  const tahy=T.filter(t=>t.length>1),delka=tahy.reduce((a,t)=>a+t.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-t[i][0],p[1]-t[i][1]),0),0),xs=tahy.flat().map(p=>p[0]);
  if(delka<250||Math.max(...xs)-Math.min(...xs)<70){m.textContent='Podepiš se do rámečku celým jménem, takhle je to moc krátké.';return}
  const d=tahy.map(t=>t.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join('')).join('');if(d.length>59000){m.textContent='Podpis je moc složitý. Smaž ho a podepiš se znovu.';return}
  b.disabled=true;m.textContent='';
  const {error}=await sb.rpc('podepis_vystroj',{p_polozky:l.map(g=>({id:g.id,typ:g.typ||'',vel:g.vel||'',inv:g.inv||'',od:g.od||''})),p_podpis:d,p_zarizeni:zarT()}).then(y=>y,er=>({error:er}));
  if(error){if(/ZMENA/.test(error.message||'')){D().close();S.msg='Správce mezitím výstroj změnil. Zkontroluj seznam a podepiš ho znovu.';await znovu();S.msg='';return}b.disabled=false;m.textContent='Podpis se neodeslal. Zkontroluj signál a zkus to znovu.';return}
  D().close();await znovu();
 };
}
// potvrzení k zobrazení a tisku; „teď“ = kde kus je dnes (zjistí se z evidence)
const podpisDoc=(p,ted)=>'<div class="podoc"><h2>Potvrzení o převzetí výstroje</h2><p>'+esc(p.prohlaseni)+'</p><table><tr><th>Co</th><th>Vydáno</th>'+(ted?'<th>Teď</th>':'')+'</tr>'+p.polozky.map(g=>'<tr><td><b>'+esc(g.typ||'Výstroj')+'</b>'+(popisK(g)?'<br><span class="mut small">'+esc(popisK(g))+'</span>':'')+'</td><td>'+(g.od?day(g.od):'–')+'</td>'+(ted?'<td>'+esc(ted(g,p))+'</td>':'')+'</tr>').join('')+'</table><div class="podp"><svg viewBox="0 0 '+PW+' '+PH+'" role="img" aria-label="Podpis: '+esc(p.jmeno)+'"><path d="'+(/^M[ML0-9 .]+$/.test(p.podpis)?p.podpis:'')+'" fill="none" stroke="#14286b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><b>'+esc(p.jmeno)+'</b></div><p class="mut small">Podepsáno '+casT(p.created_at)+' přes účet '+esc(p.email)+(p.zarizeni?' ('+esc(p.zarizeni)+')':'')+'. Číslo záznamu '+esc(p.id)+'. Záznam nejde změnit ani smazat.</p></div>';
function podpisDlg(p,ted){otevri(podpisDoc(p,ted)+'<div class="row"><button data-podtisk>🖨️ Tisk / PDF</button><button data-close>Zavřít</button></div>')}
const tedMoje=(g,p)=>{const r=vracKus(S.vrac,g,p);return r?vracTxt(r,g):tedMam(g)};
const tedMam=g=>(S.vys||[]).some(v=>v.id===g.id&&(v.od||'')===(g.od||''))?'máš u sebe':'vráceno';
function podpisTisk(){
 const o=document.querySelector('#dlg .podoc');if(!o)return;const n=document.createElement('div');n.id='podtisk';n.append(o.cloneNode(true));document.body.append(n);document.documentElement.classList.add('tisk-podpis');D().close();
 const pryc=()=>{n.remove();document.documentElement.classList.remove('tisk-podpis');removeEventListener('hashchange',pryc)};addEventListener('afterprint',()=>setTimeout(pryc,300),{once:true});addEventListener('hashchange',pryc);window.print();
}

// ===================== Průvodce pro členy =====================
// Tři kroky: web na ploše, zapnutá upozornění, potvrzená pravidla. Hotový krok zmizí a po posledním zmizí celá karta.
// Ikonu na ploše pozná web podle toho, že ho člen aspoň jednou otevřel odtamtud (tabulka pruvodce).
const mujStav=()=>{const me=ja();return me&&S.pru?S.pru.find(x=>x.clen===me)||null:null};
function kroky(){
 const p=mujStav(),o=[];if(p&&!p.plocha)o.push('plocha');if(p&&!p.upozorneni)o.push('push');if(nepotvrzena())o.push('pravidla');return o;
}
const druhZar=()=>/^iPhone/.test(zarT())?'iphone':zarT()==='Android'?'android':'pocitac';
let zapsano=false;
function zapisPlochu(){
 const p=mujStav();if(zapsano||!p||p.plocha||!window.Extra||!Extra.standalone())return;zapsano=true;p.plocha=true;
 sb.rpc('pruvodce_plocha',{p_zarizeni:druhZar()}).then(r=>{if(r&&r.error)zapsano=false},()=>{zapsano=false});
}
const NE='pru-ne',odlozeno=()=>{try{return Date.now()-(+localStorage.getItem(NE)||0)<7*864e5}catch{return false}};
function krokText(x){
 const z=druhZar(),app=!!(window.Extra&&Extra.standalone()),umi='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,zak=umi&&Notification.permission==='denied',pc=z==='pocitac';
 const H={
  plocha:()=>['📲 Dej si web na plochu',(pc?'Udělej to v telefonu. ':'')+'Otevře se pak jako aplikace'+(z==='android'?'.':' a na iPhonu bez toho nejdou zapnout upozornění.')+(pc?'':' Ikonu už máš? Otevři web jednou z ní a tenhle krok zmizí.'),'<button class="pri" data-xinst>Ukázat, jak na to</button>'],
  push:()=>pc?['🔔 Zapni si upozornění','Zapínají se v telefonu. Dozvíš se hned o závodech, trénincích i pokutách.','']:z==='iphone'&&!app?['🔔 Zapni si upozornění','Půjde to, až web otevřeš z ikony na ploše a přihlásíš se tam.','']:zak?['🔔 Povol upozornění','V telefonu je máš zakázaná. Povol je v nastavení '+(app?'telefonu u aplikace SDH Krásná':'prohlížeče u tohohle webu')+' a pak je tady zapni.','<button data-xpush="on">Zapnout</button>']:umi?['🔔 Zapni si upozornění','Dozvíš se hned o závodech, trénincích i pokutách. Telefon se zeptá, dej Povolit.','<button class="pri" data-xpush="on">Zapnout</button>']:['🔔 Zapni si upozornění','Tenhle prohlížeč je neumí. Otevři web v Chromu nebo z ikony na ploše.',''],
  pravidla:()=>['📜 Potvrď pravidla týmu','Jsou v nich lhůty na omluvy a pokuty.','<a class="btn pri" href="#pravidla">Přečíst</a>']
 };
 return H[x]();
}
function pruvodce(uvod){
 const k=kroky();if(!k.length||uvod&&odlozeno())return '';
 return '<section class="card podw pruv"><h2>🧭 Ještě si to dokonči</h2><p class="mut">'+(k.length===1?'Zbývá ti poslední krok.':'Zbývají ti '+k.length+' kroky.')+'</p><ol>'+k.map(x=>{const [n,t,b]=krokText(x);return '<li><b>'+n+'</b><p class="small">'+t+'</p>'+(b?'<div class="row">'+b+'</div>':'')+(x==='push'&&b?'<p class="small" data-xhmsg role="status"></p>':'')+'</li>'}).join('')+'</ol>'+(uvod?'<div class="row"><button class="small" data-pruvne>Teď ne</button></div>':'')+'</section>';
}
// po zapnutí nebo vypnutí upozornění se kroky přepočítají hned
async function pruvObnov(){
 if(!S.nacteno||!session||!smi())return;try{const {data:d,error}=await sb.rpc('pruvodce_stav');if(!error&&Array.isArray(d)){S.pru=d;if(!rozepsano())render()}}catch{}
}
// Admin panel → Tým: komu co chybí
function pruvTym(){
 chci();if(!S.pru)return {n:null,html:'<p class="mut">'+(S.nacteno?'Nepodařilo se načíst. Otevři stránku znovu.':'Načítám…')+'</p>'};
 const pr=platna(),PS=Pokuty.state,ano=(v,co)=>v?'<span class="pk-reg" role="img" aria-label="'+co+': ano">✓</span>':'<span class="pk-red" role="img" aria-label="'+co+': chybí">✗</span>',nic='<span class="mut">–</span>';
 const L=lidi().map(m=>{const p=S.pru.find(x=>x.clen===m.id),u=PS.ucty.filter(x=>x.clen===m.id).map(x=>String(x.email).toLowerCase()),reg=!!u.length&&(!PS.reg||u.some(e=>PS.reg.includes(e)));return {m,p,reg,so:pr?!!souhlas(pr.verze,m.id):true}});
 const hot=x=>x.reg&&x.p&&x.p.plocha&&x.p.upozorneni&&x.so,n=L.filter(hot).length;
 return {n:[n,L.length],html:'<p class="mut small">Každý člen má na Dashboardu kroky, které mu ještě chybí. Co udělá, to mu zmizí.</p>'+tbl(['Člen','Účet','Ikona','Zprávy',...(pr?['Pravidla']:[])],L.map(x=>[esc(jm(x.m)),ano(x.reg,'Zaregistrovaný účet'),...(x.reg?[ano(x.p&&x.p.plocha,'Web na ploše'),ano(x.p&&x.p.upozorneni,'Zapnutá upozornění')]:[nic,nic]),...(pr?[x.reg?ano(x.so,'Potvrzená pravidla'):nic]:[])]))+
  '<p class="mut small">Ikona je web přidaný na ploše. Zapíše se, až ho člen z ikony poprvé otevře. Zprávy jsou zapnutá upozornění.</p>'+(pr?'':'<p class="small">Pravidla týmu ještě nejsou vydaná, proto je průvodce zatím po nikom nechce. <a href="#pravidla">Vydat pravidla</a></p>')};
}

// ===================== Můj přehled =====================
let push='';
const nactiPush=()=>{if(push||!window.Extra||!Extra.pushState)return;push='…';Promise.race([Extra.pushState(),new Promise(k=>setTimeout(()=>k('nelze'),4000))]).then(s=>{push=s;if(pageRaw()==='prehled'&&!rozepsano())render()},()=>{push='nelze'})};
function dochazkaMoje(me){
 for(const y of [today.slice(0,4),String(+today.slice(0,4)-1)]){const t=data.zavody.filter(r=>training(r)&&r.date<=today&&r.date.startsWith(y)&&attendees(r).length),z=races().filter(r=>ran(r)&&r.date.startsWith(y));if(t.length||z.length)return {y,t:t.length,tj:t.filter(r=>attendees(r).includes(me)).length,z:z.length,zj:z.filter(r=>lineup(r).includes(me)).length}}
 return null;
}
// ===================== Můj přehled: moje čísla, co máš vyřídit, příští závod, omluvy =====================
const sl=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
const kolik=(a,n,b)=>!a&&!n?'Zatím nikdo nenapsal':(t=>t[0].toUpperCase()+t.slice(1))([a&&sl(a,'přijde','přijdou','přijde')+' '+a,n&&sl(n,'nepřijde','nepřijdou','nepřijde')+' '+n,b&&sl(b,'nenapsal','nenapsali','nenapsalo')+' '+b].filter(Boolean).join(', '));
// H: na čem poběžíš a kdo by tě nahradil
function postInfo(r){
 const me=ja(),m=me&&clen(me);if(!m||training(r))return '';const p=postV(r,m);if(!p)return '';
 if(zalozni(m)&&!lineup(r).includes(me))return '<p class="small mp-post">Jsi náhradník na post <b>'+esc(p)+'</b>.</p>';
 const umi=data.tym.filter(x=>x.id!==me&&(String(x.role).split(',')[0]===p||races().some(z=>ran(z)&&lineup(z).includes(x.id)&&z.posty&&z.posty[x.id]===p)));
 return '<p class="small mp-post">Tvůj post je <b>'+esc(p)+'</b>. '+(umi.length?'Když nepojedeš, může zaskočit '+umi.slice(0,3).map(x=>'<b>'+esc(jm(x))+'</b>').join(' nebo ')+'.':'Náhradu na něj teď nemáte.')+'</p>';
}
// A
// co na člena čeká, po druzích; stejný součet je v nadpisu, na ikoně aplikace i v service workeru
const ceka=()=>{const k=kroky();return {ucast:bezOdpovedi().length,pokuty:dluh()?1:0,vystroj:kPodpisu().length?1:0,pravidla:k.includes('pravidla')?1:0,ankety:bezHlasu().length,kroky:k.filter(x=>x!=='pravidla').length,...(window.Tymove?Tymove.pocet(ja()):{})}};
function vyrid(me,u){
 const d=dluh(),p=kPodpisu(),an=bezHlasu(),k=kroky(),o=[];
 const R=(n,t,b)=>o.push('<div class="mp-r"><div><b>'+n+'</b>'+(t?'<p class="small mut">'+t+'</p>':'')+'</div>'+(b?'<div class="row">'+b+'</div>':'')+'</div>');
 if(d){const l=Pokuty.state.pokuty.filter(x=>x.clen===me&&x.stav==='potvrzena');R('💰 Zaplatit '+kc(d),esc(l.slice(0,2).map(x=>x.nazev||'Pokuta').join(', '))+(l.length>2?' a další':'')+'. '+(Pokuty.slevaTxt?Pokuty.slevaTxt(l):'')+'Platbu předej pokladníkovi.','<a class="btn small" href="#pokuty">Detail</a>')}
 if(p.length)R('✍️ Podepsat výstroj',esc(p.map(popisV).join(', ')),'<button class="small pri" data-podepsat>Podepsat</button>');
 for(const x of k){const [n,t,b]=krokText(x);R(n,t,b.replace('class="pri"','class="small pri"').replace('class="btn pri"','class="btn small pri"')+(x==='push'&&b?'<p class="small" data-xhmsg role="status"></p>':''))}
 for(const a of an){const m=Array.isArray(a.moznosti)?a.moznosti:[];R('📊 '+esc(a.otazka),'Anketa'+(a.konec?', hlasuje se do '+tec(dm(a.konec)):'.')+' Hlasování není tajné.',m.length<=3?m.map((t,i)=>'<button class="small" data-ank="'+esc(a.id)+'" data-ankv="'+i+'">'+esc(t)+'</button>').join(''):'<a class="btn small" href="#ankety">Hlasovat</a>')}
 if(window.Tymove)for(const x of Tymove.vyrid(me))R(...x);
 const n=u.length+o.length;if(!n)return '<section class="card mp-ok"><p>✅ <b>Všechno máš vyřízené.</b></p></section>';
 return '<h2 class="mp-h">Co máš vyřídit <span class="mp-n">'+n+'</span></h2>'+(u.length?'<div class="stack">'+u.map(r=>ucKarta(r,false,true)).join('')+'</div>':'')+(o.length?'<section class="card mp-l">'+o.join('')+'</section>':'');
}
const rada=r=>result(r)==='–'?(+r.rank>0?r.rank+'. místo':''):result(r)+(+r.rank>0?', '+r.rank+'. místo':'');
// E a B
let odzP=null;
function posledniOdznak(m){
 const all=races().filter(ran).sort(byDate),kl=m.id+all.length+data.odznaky.length;if(odzP&&odzP.kl===kl)return odzP.v;let v=null;
 for(const x of memberBadges(m)){const b=x.b;if(!metric[b.metric])continue;const pool=x.y?all.filter(r=>r.date.startsWith(x.y)):all;let lo=1,hi=pool.length;
  while(lo<hi){const s=lo+hi>>1;if(metric[b.metric](playerStats(m,pool.slice(0,s)))>=badgeAt(b))hi=s;else lo=s+1}
  const r=pool[lo-1];if(r&&(!v||byDate(r,v.r)>0))v={b,r}}
 odzP={kl,v};return v;
}
let cisV=false;
function cisla(me,m,h){
 const o=[],T=(i,n,v,t,k)=>o.push('<'+(k[0]==='#'?'a href="'+k+'"':'button data-open="'+esc(k)+'"')+' class="tile hov"><i>'+i+'</i><span>'+n+'</span><b>'+v+'</b><div class="small mut">'+t+'</div></'+(k[0]==='#'?'a':'button')+'>');
 const v=window.Clenove&&Clenove.bezi()?Clenove.moje():null;
 if(h&&h.z)T('🏁','Závody '+h.y,h.zj+' z '+h.z,'závodů s tebou','#statistiky');
 if(h&&h.t)T('🏋️','Tréninky '+h.y,Math.round(h.tj/h.t*100)+' %','byl jsi na '+h.tj+' z '+h.t,'#denik');
 if(h){
  const z=races().filter(r=>ran(r)&&r.date.startsWith(h.y)&&lineup(r).includes(me)).sort(byDate),c=z.filter(counted).sort((a,b)=>time(a)-time(b))[0],p=z[z.length-1],e=z.filter(r=>errWhos(r).includes(me)).length,od=posledniOdznak(m);
  if(c)T('⏱️','Nejlepší čas',fmt(time(c)),esc(c.name)+', '+dm(c.date),c.id);
  if(p)T('📍','Poslední závod',rada(p).split(', ')[0]||'–',esc(p.name)+(+p.rank>0&&result(p)!=='–'?', '+p.rank+'. místo':''),p.id);
  if(z.length)T('🧯','Chyba na tvém postu',e+'×',e?'z '+z.length+' závodů':'ani jednou, paráda','#statistiky');
  if(od)T('🎖️','Poslední odznak',esc(od.b.name),esc(od.r.name)+', '+dm(od.r.date),'#clen-'+esc(me));
 }
 if(v&&v.i>=0)T('❄️','Zimní výzva',(v.i+1)+'. místo',v.cas,'#vyzva');
 if(S.vys&&S.vys.length)T('🧰','Výstroj',String(S.vys.length),sl(S.vys.length,'půjčený kus','půjčené kusy','půjčených kusů'),'#vystroj');
 if(!o.length)return '';
 return '<h2 class="mp-h">Moje čísla</h2><div class="tiles pr-t mp-t">'+(cisV?o:o.slice(0,4)).join('')+'</div><div class="row mp-ra">'+(o.length>4?'<button class="small" data-cisv aria-expanded="'+cisV+'">'+(cisV?'Ukázat méně':'Ukázat další ('+(o.length-4)+')')+'</button>':'')+'<a class="btn small" href="#clen-'+esc(me)+'">Moje karta</a></div>';
}
// G
let omlV=false;
function omluvy(me){
 const u=(S.uc||[]).filter(x=>x.clen===me&&x.stav==='ne'),l=[...u,...(S.oml||[]).filter(x=>!(S.uc||[]).some(y=>y.zavod===x.zavod&&y.clen===me))].map(x=>({x,r:data.zavody.find(r=>r.id===x.zavod)})).filter(y=>y.r&&!(y.x.nepr&&(S.nep||[]).some(n=>n.id===y.x.nepr&&n.do>=today))).sort((a,b)=>byDate(b.r,a.r)),
  n=(S.nep||[]).filter(x=>x.clen===me&&x.do>=today),po=l.filter(y=>y.x.pozde).length,uk=omlV?l:l.slice(0,3);
 const pok=y=>{const p=Pokuty.state.pokuty.find(p=>p.clen===me&&p.zavod===y.r.id&&/omluv/i.test(p.nazev||'')&&p.stav!=='zamitnuta');return p?', pokuta '+kc(p.castka)+(p.stav==='zaplacena'?' zaplacená':''):''};
 return '<section class="card"><h2>📅 Moje omluvy</h2>'+
  n.map(x=>'<div class="mp-r"><div><b>Nebudu '+(x.od===x.do?dm(x.od):dm(x.od)+' – '+dm(x.do))+'</b><p class="small mut">„'+esc(x.duvod)+'“</p></div><div class="row"><button class="small" data-neprus="'+esc(x.id)+'">Zrušit</button></div></div>').join('')+
  uk.map(y=>'<div class="mp-r"><div><b>'+esc(y.r.name)+' '+dm(y.r.date)+'</b><p class="small mut">'+(y.x.pozn?'„'+esc(y.x.pozn)+'“, ':'')+'omluveno '+dm(isoD(y.x.omluveno_at||y.x.created_at))+'</p></div><span class="small '+(y.x.pozde?'pk-red':'pk-ok-t')+'"><b>'+(y.x.pozde?'pozdě'+pok(y):'včas')+'</b></span></div>').join('')+
  (!l.length&&!n.length?'<p class="mut">Zatím tu žádnou omluvu nemáš.</p>':l.length>3?'<p class="small mut">Celkem '+l.length+' '+sl(l.length,'omluva','omluvy','omluv')+', pozdě '+po+'.</p>':'')+
  '<div class="row">'+(l.length>3?'<button class="small" data-omlv>'+(omlV?'Ukázat jen poslední':'Ukázat všechny')+'</button>':'')+'<button class="small" data-nep>📅 Nebudu od – do</button></div></section>';
}
function prehled(){
 const t='👤 Můj přehled',b=brana(t);if(b)return b;const me=ja();if(!me)return jenClen(t);nactiPush();
 const m=clen(me),h=dochazkaMoje(me),v=window.Clenove&&Clenove.bezi(),app=window.Extra&&Extra.standalone();
 if(!S.uc)return '<h1>'+t+'</h1>'+chyba()+'<p class="mut">'+(S.nacteno?'Nepodařilo se načíst.':'Načítám…')+'</p>';
 const u=bezOdpovedi(),z=akce().find(r=>!training(r));
 // když závod teprve čeká na odpověď, je nahoře v „Co máš vyřídit“ a sem se přesune, až člen odpoví
 return '<div class="mp"><h1>'+t+'</h1><p class="mut">Ahoj, '+esc(jm(m))+'!</p>'+chyba()+(window.Tymove?Tymove.karta(me):'')+cisla(me,m,h)+vyrid(me,u)+
  (z&&!u.includes(z)?'<h2 class="mp-h">Můj příští závod</h2>'+ucKarta(z,false,true):'')+
  '<div class="row mp-ra">'+(akce().length?'<a class="btn small" href="#ucast">Všechny akce</a>':'')+(v?'<button class="small" data-vyz-new>+ Zapsat trénink do výzvy</button>':'')+(canWrite?'':'<button class="small" data-fot-posli>📷 Poslat fotku do galerie</button>')+'</div>'+
  (push==='zapnuto'?'<p class="small mut mp-up">🔔 Upozornění máš zapnutá. <button class="fx-link" data-xnotif>Nastavit</button></p>':app&&push==='vypnuto'&&!kroky().includes('push')?'<p class="small mut mp-up">🔔 V tomhle telefonu upozornění zapnutá nemáš. <button class="fx-link" data-xnotif>Zapnout</button></p>':'')+
  (window.Tymove?Tymove.cil(me):'')+omluvy(me)+'</div>';
}
document.addEventListener('click',e=>{if(e.target.closest('[data-omlv]')){omlV=!omlV;render()}else if(e.target.closest('[data-cisv]')){cisV=!cisV;render()}});
const stranka=k=>({prehled,ucast,ankety,vystroj,pravidla,vyzva:()=>{const t='❄️ Zimní výzva',b=brana(t);return b||(window.Clenove?Clenove.stranka():'<h1>'+t+'</h1><p class="mut">Načítám…</p>')}})[k]();

// ----- ovládání -----
document.addEventListener('click',async e=>{
 const q=s=>e.target.closest(s);let b;
 if(b=q('#mclen a[href="#poslat-fotku"]')){e.preventDefault();return}
 if(b=q('[data-uc]')){const id=b.dataset.ucr,me=ja(),r=data.zavody.find(x=>x.id===id);if(!me||!r)return;const mam=(radek(r,me)||{}).stav;if(b.dataset.uc==='ne'){if(mam!=='ne'&&S.ne!==id)otevriOml(id,b);return}S.ne='';if(mam==='ano'){ucZmena(id);return}ucUloz(id,me,'ano');return}
 if(b=q('[data-ucdu]')){otevriOml(b.dataset.ucdu,b);return}
 if(b=q('[data-ucx]')){const id=S.ne;S.ne='';S.nt='';ucZmena(id);return}
 if(q('[data-podepsat]')){podpisForm();return}
 if(b=q('[data-podpis]')){const p=(S.pod||[]).find(x=>x.id===b.dataset.podpis);if(p)podpisDlg(p,tedMoje);return}
 if(q('[data-podtisk]')){podpisTisk();return}
 if(q('[data-nep]')){nepForm();return}
 if(b=q('[data-neprus]')){nepZrus(b.dataset.neprus,b);return}
 if(q('[data-pravvyd]')){if(adm())pravForm();return}
 if(b=q('[data-pravano]')){pravAno(+b.dataset.pravano,b);return}
 if(b=q('[data-pravprip]')){pravPrip(b);return}
 if(b=q('[data-pravstar]')){const p=(S.prav||[]).find(x=>x.verze===+b.dataset.pravstar);if(p)otevri('<h2>Znění z '+day(isoD(p.created_at))+'</h2>'+pravHtml(p.obsah)+'<div class="row"><button data-close>Zavřít</button></div>');return}
 if(q('[data-ucvse]')){S.vse=true;render();return}
 if(b=q('[data-ucprip]')){ucPrip(b.dataset.ucprip,b);return}
 if(b=q('[data-ucza]')){ucZa(b.dataset.ucza);return}
 if(b=q('[data-uczam]')){const id=b.closest('[data-uczaf]').dataset.uczaf;if(b.dataset.uczak==='ne'){ucZa(id,b.dataset.uczam);return}b.disabled=true;if(await ucUloz(id,b.dataset.uczam,b.dataset.uczak)&&D().open&&D().querySelector('[data-uczaf]'))ucZa(id);else b.disabled=false;return}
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
// omluva: bez důvodu se neodešle
function otevriOml(id,b){
 const r=data.zavody.find(x=>x.id===id),x=r&&radek(r,ja()),pred=S.ne,box=b.closest('[data-ucbox]'),det=!!(box&&box.dataset.det);if(!r)return;
 S.ne=id;S.nt=x&&x.stav==='ne'?x.pozn||'':'';if(pred&&pred!==id)ucZmena(pred);
 ucZmena(id);
 const i=[...document.querySelectorAll('[data-ucf]')].find(f=>f.dataset.ucf===id&&!!f.closest('[data-ucbox]').dataset.det===det);i&&i.querySelector('[data-ucd]').focus();
}
const duvod=f=>f.querySelector('[data-ucd]').value.replace(/\s+/g,' ').trim(),kratky=t=>t.replace(/[^\p{L}\p{N}]/gu,'').length<3;
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-ucf] [data-ucd]'))S.nt=e.target.value});
document.addEventListener('submit',async e=>{
 const f=e.target.closest('[data-ucf],[data-uczn]');if(!f)return;e.preventDefault();const t=duvod(f),er=f.querySelector('[data-ucerr]');
 if(kratky(t)){er.textContent='Napiš důvod, aspoň jedním slovem.';f.querySelector('[data-ucd]').focus();return}
 if(f.dataset.ucf){const id=f.dataset.ucf,me=ja();if(!me)return;S.ne='';S.nt='';if(!await ucUloz(id,me,'ne',t)&&!S.ne){S.ne=id;S.nt=t;ucZmena(id);document.querySelectorAll('[data-ucf]').forEach(x=>{if(x.dataset.ucf===id)x.querySelector('[data-ucerr]').textContent='Neodeslalo se to. Zkontroluj signál a zkus to znovu.'})}return}
 const id=f.closest('[data-uczaf]').dataset.uczaf,m=f.dataset.uczn,r=data.zavody.find(x=>x.id===id);f.querySelector('.pri').disabled=true;
 const po=!!f.elements.vcas;if(await ucUloz(id,m,'ne',t,m===ja()?undefined:po&&!f.elements.vcas.checked)){if(D().open&&D().querySelector('[data-uczaf]'))ucZa(id)}else{f.querySelector('.pri').disabled=false;er.textContent='Neuložilo se to. Zkus to znovu.'}
});
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')==='ankf'){e.preventDefault();ankUloz(e.target)}});
document.addEventListener('click',e=>{if(e.target.closest('[data-pruvne]')){try{localStorage.setItem(NE,String(Date.now()))}catch{}render()}});
window.Sekce={pruvTym,pruvObnov,pruvMa:()=>!!session&&!!ja()&&kroky().length>0,stranka,menu,dash,detail,obnov,reset,kdoJede,nejede,slibili,predem,podpisDlg,posli,popisV,vracKus,vracTxt};
})();
