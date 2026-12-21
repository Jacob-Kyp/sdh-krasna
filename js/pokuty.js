// ---------- 💰 Pokuty: sazebník, pokuty, pokladna, účty členů ----------
// Správce (tabulka admins) vidí a zapisuje vše. Člen se svým účtem vidí jen své potvrzené a zaplacené pokuty.
// Soukromí hlídá databáze (RLS), web jen zobrazuje to, co databáze pošle.
(()=>{
const P={ucty:[],katalog:[],pokuty:[],pokladna:[],cfg:{},me:null,loaded:false,loading:false,tab:'prehled',f:'vse',dl:false,msg:'',err:''};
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
 ['Pozdní příchod','do 10 min 50 Kč, nad 10 min 100 Kč',50,'za_jednotku','min',''],
 ['Úrok z úroků','',10,'jednorazova','',''],
 ['Blbost','prodloužení výsledného času útoku vlastní chybou nebo blbostí',50,'jednorazova','','chyba'],
 ['Červený praporek','',250,'jednorazova','',''],
 ['Prostřik za každou jednu sekundu','',50,'za_jednotku','s',''],
 ['Dřívější odchod','Předem nenahlášený dřívější odchod z tréninku (4 h předem)',50,'jednorazova','',''],
 ['Pozdní omluvení tréninku','min. 2 dny předem',50,'jednorazova','',''],
 ['Týdenní úrok','Za každý započatý týden dluhu',20,'jednorazova','','']
];

// ----- načítání a zápis -----
async function sel(t){const {data:rows,error}=await client().from(t).select('id,data');if(error)throw error;return rows||[]}
async function loadAll(){
 const [k,p,b]=await Promise.all([sel('pokuty_katalog'),sel('pokuty'),isA()?sel('pokladna'):Promise.resolve([])]);
 const cfg=k.find(r=>r.id==='_nastaveni');P.cfg=cfg?cfg.data:{};
 P.katalog=k.filter(r=>r.id!=='_nastaveni').map(r=>({...r.data,id:r.id})).sort((a,b)=>(a.poradi??1e9)-(b.poradi??1e9));
 P.pokuty=p.map(r=>({...r.data,id:r.id}));P.pokladna=b.map(r=>({...r.data,id:r.id}));
}
function reset(){Object.assign(P,{ucty:[],katalog:[],pokuty:[],pokladna:[],cfg:{},me:null,loaded:false,err:'',msg:''})}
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
async function put(t,id,o){const {error}=await client().from(t).upsert({id,data:o});if(error)throw error}
async function del(t,id){const {error}=await client().from(t).delete().eq('id',id);if(error)throw error}
async function run(fn,keep){
 try{await fn();await loadAll();P.msg=''}catch(e){P.msg='Uložení se nepovedlo: '+(e.message||e)}
 render();if(keep)keep();
}

// ----- výpočty -----
const dluh=id=>sumOf(P.pokuty.filter(p=>p.clen===id&&p.stav==='potvrzena'));
const zapl=id=>sumOf(P.pokuty.filter(p=>p.clen===id&&p.stav==='zaplacena'));
const bal=()=>P.pokladna.reduce((a,x)=>a+(x.typ==='vydaj'?-1:1)*(+x.castka||0),0);
const label=p=>esc(p.nazev||'Pokuta')+(p.mnozstvi>1&&p.jednotka?' <span class="mut small">('+p.mnozstvi+' '+esc(p.jednotka)+')</span>':'');
function suggestions(){
 const od=P.cfg.od;if(!od)return [];
 const kChyba=P.katalog.filter(k=>k.auto==='chyba'),kAbs=P.katalog.filter(k=>k.auto==='absence');
 const done=new Set(P.pokuty.map(p=>p.zdroj).filter(Boolean)),out=[];
 for(const r of races()){
  if(String(r.date)<od||String(r.date)>today)continue;
  for(const k of kChyba)for(const m of errWhos(r)){const z='chyba:'+k.id+':'+r.id+':'+m;if(done.has(z))continue;
   out.push({z,k,clen:m,r,note:(r.errNotes&&r.errNotes[m])||'',why:'Chyba v závodě'})}
  if(kAbs.length&&lineup(r).length)for(const m of data.tym){if(skipAbs(m)||lineup(r).includes(m.id))continue;
   for(const k of kAbs){const z='absence:'+k.id+':'+r.id+':'+m.id;if(!done.has(z))out.push({z,k,clen:m.id,r,note:'',why:'Chyběl na závodě'})}}
 }
 return out.sort((a,b)=>String(b.r.date).localeCompare(String(a.r.date)));
}
const mkFine=(o)=>({clen:o.clen,katalogId:o.katalogId||'',nazev:o.nazev,castka:+o.castka,mnozstvi:+o.mnozstvi||1,jednotka:o.jednotka||'',datum:o.datum||today,zavod:o.zavod||'',poznamka:o.poznamka||'',stav:o.stav||'potvrzena',zdroj:o.zdroj||'rucne',vytvoril:(sess()?.user?.email)||''});

// ----- stránka -----
function msgHtml(){return (P.msg?'<p class="pk-msg" role="alert">'+esc(P.msg)+'</p>':'')+(P.err?'<p class="pk-msg" role="alert">'+esc(P.err)+'</p>':'')}
function page(){
 const h='<h1>💰 Pokuty</h1>';
 if(!sess())return h+'<section class="card"><p>Pokuty jsou jen pro přihlášené členy týmu.</p><div class="row"><button class="pri" data-login>🔑 Přihlásit se</button></div><p class="mut small">Nemáš účet? V přihlášení klepni na Registrace. Pak tě správce propojí s tvým jménem v týmu.</p></section>';
 if(P.loading&&!P.loaded)return h+'<p class="mut">Načítám…</p>';
 if(!P.loaded){queueMicrotask(init);return h+'<p class="mut">Načítám…</p>'}
 if(!isA()&&!P.me)return h+msgHtml()+'<section class="card"><p>Tvůj účet <b>'+esc(sess().user.email||'')+'</b> zatím není propojený s členem týmu.</p><p class="mut">Napiš správci, ať tě v Pokutách propojí s tvým jménem. Potom tu uvidíš své pokuty a dluh.</p></section>';
 return h+msgHtml()+(isA()?adminPage():memberPage());
}
function listRows(list,withAct){
 return tbl(['Za co','Částka','Stav'],list.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[label(p)+'<br><span class="mut small">'+day(p.datum)+(p.poznamka?' · '+esc(p.poznamka):'')+'</span>','<b>'+kc(p.castka)+'</b>',p.stav==='zaplacena'?'<span class="badge pk-ok">Zaplaceno</span>':'<span class="badge pk-due">Dluh</span>']));
}
function memberPage(){
 const mine=P.pokuty.filter(p=>p.clen===P.me&&(p.stav==='potvrzena'||p.stav==='zaplacena')),d=sumOf(mine.filter(p=>p.stav==='potvrzena')),z=sumOf(mine.filter(p=>p.stav==='zaplacena'));
 return '<p class="mut">'+esc(nm(P.me))+'</p><div class="tiles"><div class="tile"><i>⏳</i><span>MÁŠ DLUH</span><b>'+kc(d)+'</b></div><div class="tile"><i>✅</i><span>UŽ ZAPLACENO</span><b>'+kc(z)+'</b></div><div class="tile"><i>🧾</i><span>POKUT CELKEM</span><b>'+mine.length+'</b></div></div>'+
  '<section class="card"><h2>Moje pokuty</h2>'+(mine.length?listRows(mine):'<p class="mut">Zatím žádná pokuta. 👏</p>')+'<p class="mut small">Platbu předej správci. Až ji zaznamená, pokuta se přepne na Zaplaceno.</p></section>'+
  (P.katalog.length?'<section class="card"><h2>Sazebník</h2>'+tbl(['Pokuta','Částka'],P.katalog.map(k=>[esc(k.nazev)+(k.popis?'<br><span class="mut small">'+esc(k.popis)+'</span>':''),'<b>'+kc(k.castka)+'</b>'+(k.typ==='za_jednotku'?' <span class="mut small">/ '+esc(k.jednotka||'ks')+'</span>':'')]))+'</section>':'');
}
const TABS=[['prehled','👥 Hráči'],['navrhy','💡 Návrhy'],['pokuty','🧾 Pokuty'],['pokladna','🏦 Pokladna'],['katalog','📋 Sazebník'],['ucty','🔑 Účty']];
function adminPage(){
 const ns=suggestions().length;
 const bar='<div class="row pk-tabs">'+TABS.map(([k,t])=>'<button data-pk-tab="'+k+'" class="'+(P.tab===k?'on':'')+'">'+t+(k==='navrhy'&&ns?' <b class="pk-n">'+ns+'</b>':'')+'</button>').join('')+'<button class="pri" data-pk-new>+ Nová pokuta</button></div>';
 return bar+({prehled:tabPrehled,navrhy:tabNavrhy,pokuty:tabPokuty,pokladna:tabPokladna,katalog:tabKatalog,ucty:tabUcty}[P.tab]||tabPrehled)();
}
function tabPrehled(){
 const rows=(data.tym||[]).map(m=>({m,d:dluh(m.id),z:zapl(m.id)})).filter(x=>x.d||x.z||!P.dl).filter(x=>!P.dl||x.d).sort((a,b)=>b.d-a.d||b.z-a.z||String(a.m.name).localeCompare(b.m.name,'cs'));
 const D=sumOf(P.pokuty.filter(p=>p.stav==='potvrzena')),Z=sumOf(P.pokuty.filter(p=>p.stav==='zaplacena'));
 const top=[...(data.tym||[])].map(m=>({m,d:dluh(m.id)})).sort((a,b)=>b.d-a.d)[0],pay=[...(data.tym||[])].map(m=>({m,z:zapl(m.id)})).sort((a,b)=>b.z-a.z)[0];
 return '<div class="tiles"><div class="tile"><i>⏳</i><span>DLUH CELKEM</span><b>'+kc(D)+'</b></div><div class="tile"><i>✅</i><span>ZAPLACENO</span><b>'+kc(Z)+'</b></div><div class="tile"><i>🏦</i><span>V POKLADNĚ</span><b>'+kc(bal())+'</b></div>'+
  (top&&top.d?'<div class="tile"><i>🚩</i><span>NEJVĚTŠÍ DLUH</span><b>'+esc(top.m.name)+'</b><small>'+kc(top.d)+'</small></div>':'')+(pay&&pay.z?'<div class="tile"><i>🤑</i><span>SPONZOR</span><b>'+esc(pay.m.name)+'</b><small>'+kc(pay.z)+'</small></div>':'')+'</div>'+
  '<div class="row"><button data-pk-dl class="'+(P.dl?'on':'')+'">S dluhem</button></div>'+
  '<section class="card">'+tbl(['Hráč','Dluh','Zaplaceno'],rows.map(x=>['<button type="button" class="fx-link" data-pk-clen="'+esc(x.m.id)+'" title="Detail pokut"><b>'+esc(x.m.name)+'</b> <span aria-hidden="true">›</span></button>',x.d?'<b class="pk-red">'+kc(x.d)+'</b>':'<span class="pk-ok-t">vyrovnáno ✓</span>',kc(x.z)]))+'</section>';
}
function tabNavrhy(){
 const od=P.cfg.od,s=suggestions();
 let h='<section class="card"><h2>💡 Návrhy pokut</h2><p class="mut">Web nabídne pokutu, když u závodu zapíšeš chybu (nebo absenci), a ty ji potvrdíš nebo zamítneš. Návrhy se počítají od data:</p>'+
  '<form id="pkod" class="row"><input type="date" name="od" value="'+esc(od||today)+'" required><button class="pri">'+(od?'Změnit':'Zapnout návrhy')+'</button></form>'+
  (od?'':'<p class="mut small">Dokud datum nenastavíš, nic se nenavrhuje. Starší závody tak nezaplaví seznam.</p>')+'</section>';
 if(!P.katalog.some(k=>k.auto))h+='<section class="card"><p>V sazebníku není žádná pokuta napojená na chybu ze závodu. Napoj ji v záložce Sazebník (políčko „Navrhovat automaticky“).</p></section>';
 if(od){h+='<section class="card">'+(s.length?'<div class="row"><button class="pri" data-pk-ok-all>✅ Potvrdit všechny ('+s.length+')</button></div>':'<p class="mut">Žádné čekající návrhy. 👌</p>')+
  s.map((x,i)=>'<div class="pk-row"><div><b>'+esc(nm(x.clen))+'</b> · '+esc(x.k.nazev)+' <b>'+kc(x.k.castka)+'</b><br><span class="mut small">'+esc(x.why)+': '+esc(x.r.name)+', '+day(x.r.date)+(x.note?' · „'+esc(x.note)+'“':'')+'</span></div><div class="row"><button class="pri" data-pk-ok="'+i+'">Potvrdit</button><button data-pk-no="'+i+'">Zamítnout</button></div></div>').join('')+'</section>'}
 return h;
}
function tabPokuty(){
 const l=P.pokuty.filter(p=>(p.stav==='potvrzena'||p.stav==='zaplacena')&&(P.f==='vse'||(P.f==='dluh'?p.stav==='potvrzena':p.stav==='zaplacena')));
 return '<div class="row">'+[['vse','Vše'],['dluh','Nezaplacené'],['zapl','Zaplacené']].map(([k,t])=>'<button data-pk-f="'+k+'" class="'+(P.f===k?'on':'')+'">'+t+'</button>').join('')+'</div>'+
  '<section class="card">'+tbl(['Datum','Hráč','Za co','Částka','Stav',''],l.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[day(p.datum),esc(nm(p.clen)),label(p)+(p.poznamka?'<br><span class="mut small">'+esc(p.poznamka)+'</span>':''),'<b>'+kc(p.castka)+'</b>',p.stav==='zaplacena'?'<span class="badge pk-ok">Zaplaceno</span>':'<span class="badge pk-due">Dluh</span>',fineBtns(p)]))+'</section>';
}
const fineBtns=p=>'<div class="pk-act">'+(p.stav==='zaplacena'?'<button data-pk-unpay="'+esc(p.id)+'" title="Vrátit platbu">↩</button>':'<button class="pri" data-pk-pay="'+esc(p.id)+'">Zaplaceno</button>')+'<button data-pk-delf="'+esc(p.id)+'" title="Smazat" aria-label="Smazat">🗑️</button></div>';
function tabPokladna(){
 const l=[...P.pokladna].sort((a,b)=>String(b.datum).localeCompare(String(a.datum)));
 const pr=sumOf(l.filter(x=>x.typ!=='vydaj')),vy=sumOf(l.filter(x=>x.typ==='vydaj'));
 return '<div class="tiles"><div class="tile"><i>🏦</i><span>ZŮSTATEK</span><b>'+kc(bal())+'</b></div><div class="tile"><i>⬆️</i><span>PŘÍJMY</span><b>'+kc(pr)+'</b></div><div class="tile"><i>⬇️</i><span>VÝDAJE</span><b>'+kc(vy)+'</b></div></div>'+
  '<div class="row"><button class="pri" data-pk-bnew="prijem">+ Příjem</button><button data-pk-bnew="vydaj">+ Výdaj</button></div>'+
  '<section class="card">'+tbl(['Datum','Popis','Částka',''],l.map(x=>[day(x.datum),esc(x.popis||''),'<b class="'+(x.typ==='vydaj'?'pk-red':'pk-ok-t')+'">'+(x.typ==='vydaj'?'−':'+')+kc(x.castka)+'</b>',x.pokuta?'<span class="mut small">z pokuty</span>':'<button data-pk-delb="'+esc(x.id)+'" title="Smazat" aria-label="Smazat">🗑️</button>']))+'</section>';
}
function tabKatalog(){
 const l=P.katalog;
 return '<div class="row"><button class="pri" data-pk-knew>+ Nová pokuta v sazebníku</button>'+(l.length?'':'<button data-pk-seed>Naplnit výchozím sazebníkem</button>')+'</div>'+
  '<section class="card">'+(l.length?l.map((k,i)=>'<div class="pk-row"><div><b>'+esc(k.nazev)+'</b> <b class="pk-ok-t">'+kc(k.castka)+'</b>'+(k.typ==='za_jednotku'?' <span class="mut small">/ '+esc(k.jednotka||'ks')+'</span>':'')+(k.auto?' <span class="badge">'+(k.auto==='chyba'?'navrhuje se z chyby v závodě':'navrhuje se z absence')+'</span>':'')+(k.popis?'<br><span class="mut small">'+esc(k.popis)+'</span>':'')+'</div><div class="pk-act"><button data-pk-kup="'+i+'" aria-label="Nahoru" '+(i?'':'disabled')+'>▲</button><button data-pk-kdn="'+i+'" aria-label="Dolů" '+(i<l.length-1?'':'disabled')+'>▼</button><button data-pk-kedit="'+esc(k.id)+'">Upravit</button><button data-pk-kdel="'+esc(k.id)+'" aria-label="Smazat">🗑️</button></div></div>').join(''):'<p class="mut">Sazebník je prázdný.</p>')+'</section>';
}
function tabUcty(){
 const free=(data.tym||[]);
 return '<section class="card"><h2>🔑 Účty členů</h2><p class="mut">Člen se nejdřív sám zaregistruje (Přihlásit → Registrace) e-mailem a heslem. Tady pak jeho e-mail propojíš s jeho jménem v týmu. Heslo nikdy nevidíš.</p>'+
  '<form id="pku"><label>E-mail člena<input type="email" name="email" required autocomplete="off"></label><label>Člen týmu<select name="clen" required><option value="">– vyber –</option>'+free.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('')+'</select></label><div class="row full"><button class="pri">Propojit</button></div></form></section>'+
  '<section class="card">'+tbl(['E-mail','Člen',''],P.ucty.map(u=>[esc(u.email),esc(nm(u.clen)),'<button data-pk-udel="'+esc(u.email)+'" aria-label="Odpojit">🗑️</button>']))+'</section>';
}

// ----- dialogy -----
const dlg=(h,c='')=>{$('#dlg').innerHTML=h;$('#dlg').dataset.pkc=c;if(!$('#dlg').open)$('#dlg').showModal()};
function fineForm(pre={}){
 const mem=(data.tym||[]),rs=races().filter(r=>String(r.date)<=today).slice(-30).reverse();
 dlg('<h2>Nová pokuta</h2><form id="pkf"><fieldset class="full pk-who"><legend>Komu</legend>'+mem.map(m=>'<label><input type="checkbox" name="clen" value="'+esc(m.id)+'"'+(pre.clen===m.id?' checked':'')+'> '+esc(m.name)+'</label>').join('')+'</fieldset>'+
  '<label>Pokuta ze sazebníku<select name="kat"><option value="">Vlastní</option>'+P.katalog.map(k=>'<option value="'+esc(k.id)+'">'+esc(k.nazev)+' ('+kc(k.castka)+(k.typ==='za_jednotku'?' / '+esc(k.jednotka||'ks'):'')+')</option>').join('')+'</select></label>'+
  '<label>Název<input name="nazev" required maxlength="80"></label><label data-mn hidden>Množství<input type="number" name="mn" min="1" step="1" value="1"></label><label>Částka (Kč)<input type="number" name="castka" min="0" step="1" required></label>'+
  '<label>Datum<input type="date" name="datum" value="'+today+'" required></label><label>K závodu<select name="zavod"><option value="">–</option>'+rs.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+' · '+day(r.date)+'</option>').join('')+'</select></label><label class="full">Poznámka<input name="poznamka" maxlength="200"></label>'+
  '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="pkerr" class="full" role="alert"></p></form>');
}
function katForm(k={}){
 dlg('<h2>'+(k.id?'Upravit pokutu':'Nová pokuta v sazebníku')+'</h2><form id="pkk"><input type="hidden" name="id" value="'+esc(k.id||'')+'"><label>Název<input name="nazev" required maxlength="80" value="'+esc(k.nazev||'')+'"></label><label>Částka (Kč)<input type="number" name="castka" min="0" step="1" required value="'+esc(k.castka??'')+'"></label>'+
  '<label>Typ<select name="typ"><option value="jednorazova"'+(k.typ!=='za_jednotku'?' selected':'')+'>Jednorázová</option><option value="za_jednotku"'+(k.typ==='za_jednotku'?' selected':'')+'>Za jednotku (minuta, sekunda…)</option></select></label><label>Jednotka<input name="jednotka" maxlength="10" placeholder="min" value="'+esc(k.jednotka||'')+'"></label>'+
  '<label class="full">Popis<input name="popis" maxlength="200" value="'+esc(k.popis||'')+'"></label><label class="full">Navrhovat automaticky<select name="auto"><option value="">Ne, jen ručně</option><option value="chyba"'+(k.auto==='chyba'?' selected':'')+'>Z chyby zapsané u závodu</option><option value="absence"'+(k.auto==='absence'?' selected':'')+'>Z absence na závodě</option></select></label>'+
  '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>');
}
function bForm(typ){
 dlg('<h2>'+(typ==='vydaj'?'Nový výdaj':'Nový příjem')+'</h2><form id="pkb"><input type="hidden" name="typ" value="'+typ+'"><label>Částka (Kč)<input type="number" name="castka" min="1" step="1" required></label><label>Datum<input type="date" name="datum" value="'+today+'" required></label><label class="full">Popis<input name="popis" required maxlength="120"></label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>');
}
function detail(id){
 const l=P.pokuty.filter(p=>p.clen===id&&(p.stav==='potvrzena'||p.stav==='zaplacena')),d=dluh(id);
 dlg('<h2>'+esc(nm(id))+'</h2><p>Dluh: <b class="'+(d?'pk-red':'pk-ok-t')+'">'+kc(d)+'</b> · zaplaceno: <b>'+kc(zapl(id))+'</b></p>'+
  (d?'<div class="row"><button class="pri" data-pk-payall="'+esc(id)+'">Zaplatit vše ('+kc(d)+')</button></div>':'')+
  (l.length?tbl(['Datum','Za co','Částka',''],l.sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).map(p=>[day(p.datum),label(p),'<b>'+kc(p.castka)+'</b>'+(p.stav==='zaplacena'?' ✓':''),fineBtns(p)])):'<p class="mut">Žádné pokuty.</p>')+
  '<div class="row"><button data-pk-new2="'+esc(id)+'">+ Nová pokuta</button><button data-close>Zavřít</button></div>',id);
}

// ----- akce -----
const finePay=(p,d)=>put('pokuty',p.id,{...stripId(p),stav:'zaplacena',zaplaceno:d}).then(()=>put('pokladna','p-'+p.id,{typ:'prijem',castka:+p.castka,datum:d,popis:'Pokuta – '+nm(p.clen)+' ('+(p.nazev||'')+')',pokuta:p.id}));
const stripId=p=>{const {id,...r}=p;return r};
const reopen=id=>()=>{if(id&&$('#dlg').open)detail(id)};
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-pk-tab],[data-pk-new],[data-pk-new2],[data-pk-dl],[data-pk-f],[data-pk-clen],[data-pk-pay],[data-pk-unpay],[data-pk-delf],[data-pk-payall],[data-pk-ok],[data-pk-no],[data-pk-ok-all],[data-pk-bnew],[data-pk-delb],[data-pk-knew],[data-pk-seed],[data-pk-kup],[data-pk-kdn],[data-pk-kedit],[data-pk-kdel],[data-pk-udel]');
 if(!t||!isA())return;const d=t.dataset,inDlg=!!t.closest('dialog'),cl=inDlg?($('#dlg').dataset.pkc||''):'';
 const finById=id=>P.pokuty.find(p=>p.id===id);
 if(d.pkTab){P.tab=d.pkTab;render();return}
 if('pkNew' in d){fineForm();return}
 if(d.pkNew2!==undefined){fineForm({clen:d.pkNew2});return}
 if('pkDl' in d){P.dl=!P.dl;render();return}
 if(d.pkF){P.f=d.pkF;render();return}
 if(d.pkClen){detail(d.pkClen);return}
 if(d.pkPay){const p=finById(d.pkPay);if(p)run(()=>finePay(p,today),reopen(cl));return}
 if(d.pkUnpay){const p=finById(d.pkUnpay);if(p)run(()=>put('pokuty',p.id,{...stripId(p),stav:'potvrzena',zaplaceno:''}).then(()=>del('pokladna','p-'+p.id)),reopen(cl));return}
 if(d.pkDelf){const p=finById(d.pkDelf);if(p&&confirm('Smazat pokutu „'+(p.nazev||'')+'“ pro '+nm(p.clen)+'?'))run(async()=>{if(p.stav==='zaplacena')await del('pokladna','p-'+p.id);await del('pokuty',p.id)},reopen(cl));return}
 if(d.pkPayall){const l=P.pokuty.filter(p=>p.clen===d.pkPayall&&p.stav==='potvrzena');run(async()=>{for(const p of l)await finePay(p,today)},reopen(d.pkPayall));return}
 if(d.pkOk!==undefined){const x=suggestions()[+d.pkOk];if(x)run(()=>put('pokuty',rid(),mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,poznamka:x.note,zdroj:x.z})));return}
 if(d.pkNo!==undefined){const x=suggestions()[+d.pkNo];if(x)run(()=>put('pokuty',rid(),{...mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,zdroj:x.z}),stav:'zamitnuta'}));return}
 if('pkOkAll' in d){const s=suggestions();run(async()=>{for(const x of s)await put('pokuty',rid(),mkFine({clen:x.clen,katalogId:x.k.id,nazev:x.k.nazev,castka:x.k.castka,datum:x.r.date,zavod:x.r.id,poznamka:x.note,zdroj:x.z}))});return}
 if(d.pkBnew){bForm(d.pkBnew);return}
 if(d.pkDelb){if(confirm('Smazat záznam z pokladny?'))run(()=>del('pokladna',d.pkDelb));return}
 if('pkKnew' in d){katForm();return}
 if('pkSeed' in d){run(async()=>{let i=0;for(const [nazev,popis,castka,typ,jednotka,auto] of DEFAULTS)await put('pokuty_katalog',rid(),{nazev,popis,castka,typ,jednotka,auto,poradi:i++})});return}
 if(d.pkKup!==undefined||d.pkKdn!==undefined){const i=+(d.pkKup??d.pkKdn),j=d.pkKup!==undefined?i-1:i+1,l=P.katalog;if(!l[i]||!l[j])return;
  run(async()=>{const order=[...l];[order[i],order[j]]=[order[j],order[i]];for(let n=0;n<order.length;n++){const {id,...r}=order[n];await put('pokuty_katalog',id,{...r,poradi:n})}});return}
 if(d.pkKedit){const k=P.katalog.find(x=>x.id===d.pkKedit);if(k)katForm(k);return}
 if(d.pkKdel){const k=P.katalog.find(x=>x.id===d.pkKdel);if(k&&confirm('Smazat „'+k.nazev+'“ ze sazebníku? Už zapsané pokuty zůstanou.'))run(()=>del('pokuty_katalog',k.id));return}
 if(d.pkUdel){if(confirm('Odpojit tento účet od člena? Člen přestane vidět své pokuty.'))run(async()=>{const {error}=await client().from('pokuty_ucty').delete().eq('email',d.pkUdel);if(error)throw error;P.ucty=P.ucty.filter(u=>u.email!==d.pkUdel)});return}
});
document.addEventListener('change',e=>{
 const f=e.target.closest('#pkf');if(!f)return;
 if(e.target.name==='kat'||e.target.name==='mn'){
  const k=P.katalog.find(x=>x.id===f.kat.value),mn=Math.max(1,+f.mn.value||1);
  f.querySelector('[data-mn]').hidden=!(k&&k.typ==='za_jednotku');
  if(k){if(e.target.name==='kat')f.nazev.value=k.nazev;f.castka.value=k.typ==='za_jednotku'?k.castka*mn:k.castka}
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.id||!/^pk/.test(f.id)||!isA())return;
 e.preventDefault();const v=Object.fromEntries(new FormData(f));
 const close=()=>{if($('#dlg').open)$('#dlg').close()};
 if(f.id==='pkf'){
  const ids=[...f.querySelectorAll('[name=clen]:checked')].map(x=>x.value);if(!ids.length){$('#pkerr').textContent='Vyber aspoň jednoho člena.';return}
  const k=P.katalog.find(x=>x.id===v.kat);close();
  run(async()=>{for(const clen of ids)await put('pokuty',rid(),mkFine({clen,katalogId:k?k.id:'',nazev:v.nazev.trim(),castka:v.castka,mnozstvi:k&&k.typ==='za_jednotku'?v.mn:1,jednotka:k&&k.typ==='za_jednotku'?k.jednotka:'',datum:v.datum,zavod:v.zavod,poznamka:v.poznamka.trim()}))});
 }else if(f.id==='pkk'){
  const id=v.id||rid(),old=P.katalog.find(x=>x.id===id)||{};close();
  run(()=>put('pokuty_katalog',id,{nazev:v.nazev.trim(),popis:v.popis.trim(),castka:+v.castka,typ:v.typ,jednotka:v.typ==='za_jednotku'?(v.jednotka.trim()||'ks'):'',auto:v.auto,poradi:old.poradi??P.katalog.length}));
 }else if(f.id==='pkb'){
  close();run(()=>put('pokladna',rid(),{typ:v.typ,castka:+v.castka,datum:v.datum,popis:v.popis.trim()}));
 }else if(f.id==='pku'){
  const email=v.email.trim().toLowerCase();
  run(async()=>{const {error}=await client().from('pokuty_ucty').upsert({email,clen:v.clen});if(error)throw error;const {data:u}=await client().from('pokuty_ucty').select('email,clen');P.ucty=u||[]});
 }else if(f.id==='pkod'){
  run(()=>put('pokuty_katalog','_nastaveni',{...P.cfg,od:v.od}));
 }
});
window.Pokuty={page,init,access,reset,isMember:()=>!!P.me,state:P};
if(location.hash==='#pokuty'){try{render()}catch{}}
})();
