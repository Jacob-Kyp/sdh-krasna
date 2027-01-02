// ---------- Admin panel: rozdělený do částí, grafika výsledku na Instagram, docházka za rok a výstroj (jen správci) ----------
(()=>{
const TABS=[['prehled','🏠','Přehled',''],['zavody','🏁','Závody','Grafika výsledku na Instagram, tabulka ligy, chybějící údaje, rozpis a přehled sezóny'],['tym','👥','Tým','Účty členů a registrace, průvodce členů, docházka na tréninky za rok, výstroj členů'],['zpravy','💬','Zprávy','Nábor, zpětná vazba, upozornění do telefonu, souhrn týdne'],['web','🌐','Web','Co uvidí návštěvníci, úpravy textů, banery, návštěvnost'],['tisk','🖨️','Tisk','QR kód, plakát pozvánky, diplom'],['data','💾','Data a logy','Záloha a záznam všech změn']];
let tab='prehled';try{const t=localStorage.getItem('sdh-spr');if(TABS.some(x=>x[0]===t))tab=t}catch{}
const setTab=t=>{tab=t;try{localStorage.setItem('sdh-spr',t)}catch{}};
const inner=h=>String(h).replace(/^<section class="card"[^>]*>(<h2>[\s\S]*?<\/h2>)?/,'').replace(/<\/section>$/,'');
const fold=(k,t,b)=>'<details class="card fold" data-sec="'+esc(k)+'"'+(secState().includes(k)?' open':'')+'><summary><h2>'+t+'</h2></summary>'+b+'</details>';
const card=(t,b)=>'<section class="card"><h2>'+t+'</h2>'+b+'</section>';
const nove=()=>[window.Sezona?Sezona.openCount():0,window.Vazba?Vazba.openCount():0].map(n=>+n||0);
const pocet=(n,a,b,c)=>n+' '+(n===1?a:n>1&&n<5?b:c);
const cnt=n=>n?' <small class="mut">('+n+' nových)</small>':'';

function page(){
 if(!canWrite)return '';
 const head='<h1>⚙️ Admin panel</h1><p class="mut">Tohle vidí jen správci. Návštěvníci tu nic nemají.</p>';
 if(asVisitor)return head+'<section class="card" style="border:2px dashed var(--accent)"><p>👀 Právě si prohlížíš web jako návštěvník. Náhled vypneš v části „Co uvidí návštěvníci“ níž.</p></section>'+visCard();
 loadGear();
 const nw=nove().reduce((a,b)=>a+b,0);
 return head+'<div class="sprt" role="group" aria-label="Části admin panelu">'+TABS.map(([k,i,t])=>'<button data-sprt="'+k+'" aria-pressed="'+(tab===k)+'">'+i+' <span>'+t+'</span>'+(k==='zpravy'&&nw?' <em>'+nw+'</em>':'')+'</button>').join('')+'</div>'+
  '<div class="sprb">'+BODY[tab]()+'</div>';
}
const X=()=>window.Extra||{};
const uctyCard=()=>{if(!window.Pokuty||!Pokuty.uctyHtml)return '';const [r,n]=Pokuty.ucty();return fold('Účty členů','🔑 Účty členů a registrace'+(n?' <small class="mut">('+(r==null?n:r+' z '+n)+')</small>':''),Pokuty.uctyHtml())};
const pruvCard=()=>{if(!window.Sekce||!Sekce.pruvTym||!window.Pokuty||!Pokuty.state.loaded)return '';const o=Sekce.pruvTym();return fold('Průvodce členů','🧭 Průvodce členů'+(o.n?' <small class="mut">('+o.n[0]+' z '+o.n[1]+' má hotovo)</small>':''),o.html)};
const BODY={
 prehled:()=>{
  const c=ceka();
  return card('📌 Co čeká na vyřízení',c.length?'<ul class="sprc">'+c.map(([t,b])=>'<li><span>'+t+'</span>'+b+'</li>').join('')+'</ul>':'<p>Všechno je vyřízené. 👍</p>')+
   card('⚡ Rychlé akce','<div class="row"><button class="pri" data-quick>⚡ Rychlý zápis</button><button data-new="zavody">+ Přidat akci</button>'+(posledni()?'<button data-gr="">📸 Grafika výsledku</button>':'')+'<button data-xsendopen>📣 Poslat upozornění</button><button data-xweek>🗓️ Souhrn týdne</button><button data-nahl="vyber">👁️ Zobrazit jako člen</button></div>')+
   (X().weeklyCard?X().weeklyCard():'')+backupCard()+migrateCard()+
   card('🧭 Kde co najdeš','<div class="sprk">'+TABS.slice(1).map(([k,i,t,p])=>'<button data-sprt="'+k+'" data-nahoru><b>'+i+' '+t+'</b><span class="mut small">'+p+'</span></button>').join('')+'</div>')},
 zavody:()=>grafikaCard()+ligCard()+chybiCard()+
  card('🗒️ Rozpis sezóny','<p class="mut small">Všechny závody roku v jedné tabulce: název, datum a čas, liga, náš čas, umístění a kdo chyběl. Doplňuje se sama z kalendáře, jde vytisknout i stáhnout do Excelu.</p><a class="btn" href="#rozpis">Otevřít rozpis sezóny</a>')+
  card('📊 Přehled sezóny','<p class="mut small">Výsledky, bedny a časy za celý rok na jedné stránce. Odkaz můžeš poslat komukoli, i bez přihlášení.</p><a class="btn" href="#sezona">Otevřít přehled sezóny</a>'),
 tym:()=>uctyCard()+pruvCard()+dochazkaCard()+gearCard(),
 zpravy:()=>{const [n,v]=nove();return (window.Sezona?fold('Nábor','✋ Nábor – formulář a zájemci'+cnt(n),inner(Sezona.form())+'<h3 style="margin:14px 0 6px;font-size:1rem">Zájemci o nábor</h3>'+inner(Sezona.list())):'')+
  (window.Vazba?fold('Zpětná vazba','💬 Zpětná vazba – formulář a odpovědi'+cnt(v),inner(Vazba.list())):'')+(X().tools?X().tools('zpravy'):'')+(X().devicesCard?X().devicesCard():'')},
 web:()=>visCard()+card('🛠️ Úpravy textů a pořadí','<p class="mut small">Přepiš jakýkoli text na webu nebo změň pořadí bloků. Otevři stránku, kterou chceš upravit, a klepni na tlačítko 🛠️ vpravo dole.</p>')+(X().tools?X().tools('banery'):'')+(window.Doplnky?Doplnky.navCard():''),
 tisk:()=>X().tools?X().tools('tisk'):'',
 data:()=>(downloads?card('💾 Záloha dat','<p class="mut small">Stáhne do jednoho souboru závody, tým, odznaky, náklady, aktuality, galerii, tipy, pokuty, pokladnu, účty členů, výstroj, hlášky, žebříčky her, zájemce o nábor a zpětnou vazbu. Fotky jsou v záloze jen jako odkazy.</p><p class="mut small">Jsou v ní i kontakty zájemců a pokuty, proto ji neposílej dál.</p><div class="row"><button data-backup>💾 Stáhnout zálohu</button></div><p data-backupmsg role="status"></p>'):'')+zalKarta()+(window.Logy?Logy.card():'')
};
// automatické zálohy: databáze si je dělá sama každé pondělí v noci, web stahuje jen jejich seznam
const Z={rows:null,busy:false,err:''};
async function loadZal(){if(Z.busy||Z.rows||!canWrite||!sb)return;Z.busy=true;try{const {data:d,error}=await sb.from('zalohy').select('id,created_at,velikost').order('created_at',{ascending:false});if(error)throw error;Z.rows=(d||[]).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));Z.err=''}catch{Z.rows=[];Z.err='Seznam se nepodařilo načíst.'}Z.busy=false;render()}
function zalKarta(){
 if(!Z.rows)queueMicrotask(loadZal);
 return card('🗄️ Automatické zálohy','<p class="mut small">Databáze se zálohuje sama každé pondělí v noci a drží se posledních 8 záloh. Web to nijak nezdržuje. Když někdo něco omylem smaže, dá se to odtud vrátit.</p>'+
  (!Z.rows?'<p class="mut">Načítám…</p>':Z.rows.length?Z.rows.map(z=>'<div class="pk-row"><div><b>'+new Date(z.created_at).toLocaleDateString('cs-CZ',{weekday:'short',day:'numeric',month:'numeric',year:'numeric'})+'</b> <span class="mut small">'+Math.max(1,Math.round(z.velikost/1024))+' kB</span></div><div class="row"><button class="small" data-zal-co="'+z.id+'">Vrátit smazané</button><button class="small" data-zal-dl="'+z.id+'">Stáhnout</button></div></div>').join(''):'<p class="mut">'+(Z.err||'První záloha se udělá v pondělí v noci.')+'</p>')+'<p class="small" id="zalm" role="status"></p>');
}
const zalStahni=async id=>{const {data:d,error}=await sb.from('zalohy').select('data,created_at').eq('id',+id);if(error||!d||!d[0])throw error||new Error('nic');return d[0]};
const ZT=[['zavody','Závody a tréninky',x=>x.name+' '+day(x.date)],['tym','Tým',x=>x.name],['odznaky','Odznaky',x=>x.name||x.title],['galerie','Galerie',x=>(x.title||'Bez popisku')+' '+day(x.date)],['aktuality','Aktuality',x=>x.title],['partneri','Partneři',x=>x.name],['pokuty','Pokuty',x=>(x.nazev||'Pokuta')+' '+x.castka+' Kč, '+((data.tym.find(m=>m.id===x.clen)||{}).name||'?')],['pokladna','Pokladna',x=>x.popis+' '+x.castka+' Kč'],['pokuty_katalog','Sazebník',x=>x.nazev],['vystroj','Výstroj',x=>x.typ||x.nazev||x.id]];
let zalCh=[];
async function zalRozdil(id){
 const m=$('#zalm');m.textContent='Porovnávám zálohu s webem…';
 try{
  const z=await zalStahni(id),ted=await Promise.all(ZT.map(([t])=>sb.from(t).select('id').then(r=>{if(r.error)throw r.error;return new Set((r.data||[]).map(x=>x.id))})));zalCh=[];
  ZT.forEach(([t,,n],i)=>{const l=z.data[t]||(z.data.databaze||{})[t]||[];for(const r of l){if(ted[i].has(r.id)||r.id==='_nastaveni')continue;const o=r.data&&typeof r.data==='object'?r.data:(({id:_,...x})=>x)(r);let j='';try{j=n(o)}catch{}zalCh.push({t,id:r.id,data:o,j:j||r.id})}});
  m.textContent='';const d=$('#dlg');
  d.innerHTML='<h2>Vrátit smazané</h2><p class="mut small">Záloha z '+new Date(z.created_at).toLocaleDateString('cs-CZ')+'. Tady je, co v ní je a na webu už není. Zaškrtni, co chceš vrátit. Nic, co na webu je, se nezmění.</p>'+
   (zalCh.length?'<form id="zalf">'+ZT.map(([t,nz])=>{const l=zalCh.map((x,i)=>[x,i]).filter(([x])=>x.t===t);return l.length?'<fieldset class="full pk-who zal-w"><legend>'+nz+'</legend>'+l.map(([x,i])=>'<label><input type="checkbox" name="i" value="'+i+'"> '+esc(x.j)+'</label>').join('')+'</fieldset>':''}).join('')+'<div class="row full"><button class="pri">Vrátit vybrané</button><button type="button" data-close>Zrušit</button></div><p class="small full" id="zalfm" role="alert"></p></form>':'<p>Nic nechybí, na webu je všechno z téhle zálohy.</p><div class="row"><button data-close>Zavřít</button></div>');d.showModal();
 }catch{m.textContent='Zálohu se nepodařilo načíst. Zkus to za chvíli.'}
}
async function zalVrat(f){
 const l=[...f.querySelectorAll('[name=i]:checked')].map(i=>zalCh[+i.value]),m=$('#zalfm');if(!l.length){m.textContent='Zaškrtni aspoň jednu věc.';return}
 f.querySelector('.pri').disabled=true;let ok=0;for(const x of l){m.textContent='Vracím '+(ok+1)+' z '+l.length+'…';const {error}=await sb.from(x.t).upsert({id:x.id,data:x.data});if(error){m.textContent='Vráceno '+ok+' z '+l.length+', dál to nešlo. Zkus to znovu.';f.querySelector('.pri').disabled=false;return}ok++}
 $('#dlg').close();try{await refreshAll();if(window.Pokuty)await Pokuty.init()}catch{}render();const z=$('#zalm');if(z)z.textContent='Hotovo, vráceno: '+ok+'.';
}
document.addEventListener('click',async e=>{
 let b;if(b=e.target.closest('[data-zal-co]')){zalRozdil(b.dataset.zalCo);return}
 if(b=e.target.closest('[data-zal-dl]')){const m=$('#zalm');m.textContent='Připravuji…';try{const z=await zalStahni(b.dataset.zalDl);const ok=await save('sdh-krasna-zaloha-'+String(z.created_at).slice(0,10)+'.json',JSON.stringify(z.data,null,1));m.textContent=ok?'Záloha uložena.':'Stažení se nepovedlo.'}catch{m.textContent='Stažení se nepovedlo.'}}
});
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')==='zalf'){e.preventDefault();zalVrat(e.target)}});
// ---------- Tabulka ligy: vložení oficiálního pořadí po závodě ----------
const LG={zavod:'',radky:[],nas:-1,spatne:[],del:false};
const ligZav=()=>races().filter(r=>jeLiga(r)&&r.date<=today).sort(byDate).reverse();
const ligKat=r=>r.cat||'muzi',ligR=r=>ligRec(r.league,r.date.slice(0,4),ligKat(r)),ligKolo=r=>{const x=ligR(r);return x&&x.kola.find(k=>k.zavod===r.id)};
function ligCard(){
 const l=data.nastaveni.filter(x=>/^liga-/.test(x.id)&&Array.isArray(x.kola)&&x.kola.length).map(x=>ligRec(x.liga,x.rok,x.cat)).filter(Boolean).sort((a,b)=>String(b.rok).localeCompare(String(a.rok))||String(a.liga).localeCompare(String(b.liga),'cs'));
 return card('🏆 Tabulka ligy','<p class="mut small">Po závodě ligy sem vlož oficiální pořadí. Web z něj udělá tabulku, pozná vaše místo a spočítá náskoky.</p>'+
  l.map(x=>{const k=x.kola[x.kola.length-1],n=ligNas(x),ch=ligZav().filter(r=>r.league===x.liga&&r.date.slice(0,4)===String(x.rok)&&ligKat(r)===x.cat&&!x.kola.some(q=>q.zavod===r.id)&&r.date>x.kola[0].datum).reverse();
   return '<div class="pk-row"><div><b>'+esc(x.liga)+' '+esc(x.rok)+(x.cat==='dorost'?', dorost':'')+'</b><br><span class="mut small">'+(n?n.p+'. místo ':'')+'po závodě '+esc(k.nazev)+' '+day(k.datum)+(ch.length?'<br>Chybí po: '+ch.slice(0,3).map(r=>esc(r.name)+' '+day(r.date)).join(', ')+(ch.length>3?' a další':''):'')+'</span></div><div class="row"><button class="small" data-lig="'+esc((ch.length?ch[0]:{id:k.zavod}).id)+'">'+(ch.length?'Doplnit':'Upravit')+'</button></div></div>'}).join('')+
  (ligZav().length?'<div class="row"><button class="pri" data-lig="">+ Vložit pořadí</button></div>':'<p class="mut">Zatím nebyl žádný závod ligy.</p>'));
}
// Čte „1. Nošovice 120“, řádky z Excelu i z webu ligy. Když je čísel víc, celkem je to poslední.
function ligCti(txt){
 const radky=[],spatne=[],cis=v=>/^-?\d+(?:[.,]\d+)?$/.test(v)?+v.replace(',','.'):null;
 for(const puv of String(txt).split(/\r?\n/)){
  const l=puv.replace(/\u00a0/g,' ').replace(/\|/g,'\t').trim();if(!l)continue;
  let p=null,t='',b=null;const bu=l.split(/\t+|;| {2,}/).map(x=>x.trim()).filter(Boolean);
  const kon=x=>x.replace(/\s*(?:b\.?|bod[ůyu]?|pts?\.?)$/i,'').trim();
  if(bu.length>=3||bu.length===2&&/\t|;/.test(l)){
   if(/^\d+\.?(?:\s*[-–]\s*\d+\.?)?$/.test(bu[0])&&bu.slice(1).some(x=>/\p{L}/u.test(x)))p=parseInt(bu.shift());
   const i=bu.findIndex(x=>/\p{L}/u.test(x));if(i>=0){t=bu[i];const c=bu.slice(i+1).map(x=>cis(kon(x))).filter(x=>x!=null);if(c.length)b=c[c.length-1]}
   const m=/^(\d+)[.)]\s*(.+)$/.exec(t);if(p==null&&m){p=+m[1];t=m[2]}
  }else{
   let z=kon(l);const m=/^(\d+)(?:\s*[.)]|(?=\s))(?:\s*[-–]\s*\d+[.)]?)?\s*(.+)$/.exec(z);if(m){p=+m[1];z=m[2]}
   const c=[];let q;while((q=/^(.*\S)\s+(-?\d+(?:[.,]\d+)?)$/.exec(z))&&(!c.length||c.length>1||+q[2].replace(',','.')>3||/\d$/.test(q[1]))){c.push(cis(q[2]));z=q[1]}
   if(c.length)b=c[0];t=z.replace(/\s*[-–:,]$/,'').trim();
  }
  if(!/\p{L}/u.test(t)||p==null&&b==null){if(/\d/.test(l))spatne.push(puv.trim());continue}
  radky.push({p:p||null,t:t.slice(0,60),b,puv:puv.trim()});if(radky.length>=200)break;
 }
 // nadpis typu „BLHPS 2027“ mezi očíslovanými řádky není tým
 if(radky.filter(r=>r.p).length>radky.length/2)for(const r of radky.filter(r=>!r.p)){spatne.push(r.puv);radky.splice(radky.indexOf(r),1)}
 radky.forEach((r,i)=>{delete r.puv;if(!r.p)r.p=i&&r.b!=null&&radky[i-1].b===r.b?radky[i-1].p:i+1});
 return {radky:radky.sort((a,b)=>a.p-b.p),spatne};
}
function ligHledej(r){
 const jm=[...data.nastaveni.filter(x=>/^liga-/.test(x.id)&&Array.isArray(x.kola)).flatMap(x=>x.kola.map(k=>[k.datum,ligBez(k.radky[k.nas]?.t)]))].sort((a,b)=>a[0]<b[0]?1:-1).map(x=>x[1]).filter(Boolean);
 for(const j of [...new Set(jm),'sdh krasna muzi','krasna muzi','sdh krasna','krasna','sdh krasna a','krasna a']){const i=LG.radky.findIndex(x=>ligBez(x.t)===j);if(i>=0)return i}
 return -1;
}
function ligNahled(drz){
 const f=$('#ligf');if(!f)return;const stary=drz&&LG.radky[LG.nas]?ligBez(LG.radky[LG.nas].t):'',o=ligCti(f.txt.value);LG.radky=o.radky;LG.spatne=o.spatne;
 LG.nas=stary?LG.radky.findIndex(x=>ligBez(x.t)===stary):-1;if(LG.nas<0)LG.nas=ligHledej();ligKresli();
}
function ligKresli(){
 const n=LG.radky[LG.nas],e=$('#lign');if(!e)return;
 e.innerHTML=!LG.radky.length?(LG.spatne.length?'':'<p class="mut small">Tady se ukáže, jak web text přečetl.</p>'):'<p class="small">'+(n?'Vy jste <b>'+n.p+'. '+esc(n.t)+'</b>'+(n.b!=null?', '+bodu(n.b):'')+'. Jestli to nesedí, ťukni na správný řádek.':'<b class="pk-red">Ťukni na řádek, který jste vy.</b>')+'</p><div class="lig-n">'+LG.radky.map((r,i)=>'<button type="button" data-lign="'+i+'" aria-pressed="'+(i===LG.nas)+'"><span>'+r.p+'.</span><span>'+esc(r.t)+'</span><b>'+(r.b!=null?ptsF(r.b):'–')+'</b></button>').join('')+'</div>';
 if(LG.spatne.length)e.innerHTML+='<p class="small pk-red">Tyhle řádky web nepřečetl: '+LG.spatne.slice(0,4).map(x=>'„'+esc(x.slice(0,50))+'“').join(', ')+(LG.spatne.length>4?' a další':'')+'</p>';
}
const ligText=k=>k?k.radky.map(r=>r.p+'.\t'+r.t+(r.b!=null?'\t'+ptsF(r.b):'')).join('\n'):'';
function ligDlg(id){
 const l=ligZav(),d=$('#dlg');if(!l.length)return;const r=l.find(x=>x.id===id)||l.find(x=>!ligKolo(x))||l[0];LG.zavod=r.id;LG.del=false;
 d.innerHTML='<h2 tabindex="-1" autofocus>🏆 Pořadí ligy</h2><p class="mut small">Každý tým na řádek: pořadí, název, body celkem. Jde to zkopírovat i z Excelu nebo z webu ligy.</p><form id="ligf" autocomplete="off" novalidate><label class="full">Po závodě<select name="zavod">'+opt(l.map(x=>[x.id,x.name+' '+day(x.date)+' ('+x.league+(ligKat(x)==='dorost'?', dorost':'')+')'+(ligKolo(x)?' ✓':'')]),r.id)+'</select></label>'+
  '<label class="full">Oficiální pořadí po tomhle závodě<textarea name="txt" rows="7" maxlength="20000" spellcheck="false" placeholder="1. Nošovice 120&#10;2. Vyšní Lhoty 112&#10;3. Krásná 104"></textarea></label>'+
  '<div class="full" id="lign"></div><div class="row full chy-d"><button class="pri">Uložit</button><button type="button" data-ligdel hidden>Smazat</button><button type="button" data-close>Zavřít</button></div><p class="full" id="ligm" role="alert"></p></form>';
 if(!d.open)d.showModal();d.scrollTop=0;ligNacti();
}
function ligNacti(){
 const f=$('#ligf'),r=races().find(x=>x.id===LG.zavod),k=r&&ligKolo(r);if(!f||!r)return;
 if(k||f.dataset.ulozene)f.txt.value=ligText(k);f.dataset.ulozene=k?'1':'';const b=f.querySelector('[data-ligdel]');b.hidden=!k;b.textContent='Smazat';LG.del=false;$('#ligm').textContent='';
 LG.nas=-1;ligNahled();if(k&&LG.radky[k.nas]){LG.nas=k.nas;ligKresli()}
}
async function ligUloz(smaz){
 const f=$('#ligf'),m=$('#ligm'),r=races().find(x=>x.id===LG.zavod),b=f.querySelector('.pri');if(!r||b.disabled)return;
 if(!smaz){if(LG.radky.length<2){m.textContent='Vlož aspoň dva týmy.';return}if(!LG.radky[LG.nas]){m.textContent='Ještě ťukni na řádek, který jste vy.';return}}
 const y=r.date.slice(0,4),c=ligKat(r),id=ligId(r.league,y,c),st=data.nastaveni.find(x=>x.id===id),kola=(st&&Array.isArray(st.kola)?st.kola:[]).filter(k=>k.zavod!==r.id),n=smaz?null:LG.radky[LG.nas];
 if(n)kola.push({zavod:r.id,datum:r.date,nazev:r.name,nas:LG.nas,radky:LG.radky});
 b.disabled=true;m.textContent='Ukládám…';
 try{
  if(kola.length)await db.doc('nastaveni/'+id).set({liga:r.league,rok:y,cat:c,kola:kola.sort((a,q)=>a.datum<q.datum?-1:1)});else await db.doc('nastaveni/'+id).delete();
  // umístění v lize se propíše i k závodu (grafika výsledku, detail)
  const lr=n?String(n.p):'';if(String(r.leagueRank||'')!==lr){const {id:_,...z}={...r,leagueRank:lr};await db.doc('zavody/'+r.id).set(z)}
 }catch{b.disabled=false;m.textContent='Uložení se nepovedlo. Zkus to znovu.';return}
 $('#dlg').close();render();if(window.Extra&&Extra.flash)Extra.flash(n?'✅ Tabulka je uložená. Jste '+n.p+'.':'Pořadí je smazané.');
}
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')==='ligf'){e.preventDefault();ligUloz()}});
document.addEventListener('input',e=>{if(e.target.name==='txt'&&e.target.form&&e.target.form.getAttribute('id')==='ligf'){$('#ligm').textContent='';ligNahled(true)}});
document.addEventListener('change',e=>{if(e.target.name==='zavod'&&e.target.form&&e.target.form.getAttribute('id')==='ligf'){LG.zavod=e.target.value;ligNacti()}});
// ---------- Chybějící údaje u závodů: co nikdo nezapsal a hromadné doplnění ----------
const bezny=r=>!r.special&&!['Netradiční liga','Jiné'].includes(r.league),prazdne=v=>String(v??'').trim()==='';
// body se hlídají jen v lize a roce, kde už je nějaký závod má, takže liga, do které tým není přihlášený, se nepřipomíná
const boduje=r=>races().some(x=>x.league===r.league&&(x.cat||'muzi')===(r.cat||'muzi')&&x.date.slice(0,4)===r.date.slice(0,4)&&(!prazdne(x.points)||+x.leagueRank>0));
const CHYBI=[
 ['body','🎯','Body v lize','Body za závod a pořadí v lize po něm. Udělá se z nich Tabulka ligy.',r=>bezny(r)&&r.league&&r.league!=='Pohárová soutěž'&&prazdne(r.points)&&boduje(r)&&!ligRec(r.league,r.date.slice(0,4),r.cat),[['points','Body','decimal'],['leagueRank','V lize','numeric']]],
 ['vitez','🥇','Vítěz a jeho čas','Spočítá se z toho ztráta na vítěze.',r=>bezny(r)&&(counted(r)||r.np)&&winT(r)==null,[['winner','Vítěz (tým)','text'],['winTime','Jeho čas','decimal']]],
 ['mezi','⏱️','Mezičasy','Sekundy od startu. Vyplň jen to, co víte, třeba z videa.',r=>bezny(r)&&counted(r)&&!Object.keys(INTER).some(k=>+r[k]>0),Object.entries(INTER).map(([k,n])=>[k,n,'decimal'])],
 ['misto','🏅','Umístění','',r=>!r.np&&!(+r.rank>0),[['rank','Místo','numeric']]],
 ['sest','👥','Sestava','',r=>!lineup(r).length,null]];
const chybiU=k=>{const c=CHYBI.find(x=>x[0]===k);return races().filter(r=>ran(r)&&r.date<=today&&c[4](r)).sort(byDate).reverse()};
function chybiCard(){
 const l=CHYBI.map(c=>[c,chybiU(c[0]).length]).filter(x=>x[1]);
 return card('🧩 Chybějící údaje',l.length?'<p class="mut small">Kolika závodům co chybí. Ťukni a doplň je naráz.</p><div class="row">'+l.map(([c,n])=>'<button data-chybi="'+c[0]+'">'+c[1]+' '+c[2]+' <span class="mut">('+n+')</span></button>').join('')+'</div>':'<p>U závodů nic nechybí. 👍</p>');
}
function chybiDlg(k){
 const c=CHYBI.find(x=>x[0]===k),l=chybiU(k),d=$('#dlg');if(!c)return;
 const info=r=>[day(r.date),leagueLabel(r),r.cat==='dorost'&&'dorost',result(r)!=='–'&&k!=='misto'&&'náš čas '+result(r),+r.rank>0&&r.rank+'. místo'].filter(Boolean).join(', ');
 d.innerHTML='<h2 tabindex="-1" autofocus>'+c[1]+' '+c[2]+'</h2>'+(c[3]?'<p class="mut small">'+c[3]+'</p>':'')+'<form id="chyf" data-k="'+k+'" autocomplete="off" novalidate>'+
  l.map(r=>'<div class="chy" data-id="'+esc(r.id)+'"><div class="chy-n"><b>'+esc(r.name)+'</b><span class="mut small">'+esc(info(r))+'</span></div>'+(c[5]?'<div class="chy-p">'+c[5].map(([n,t,m])=>'<label class="small">'+t+'<input name="'+n+'" data-typ="'+m+'"'+(m==='text'?' maxlength="60"':' inputmode="'+m+'"')+' value="'+esc(prazdne(r[n])?'':String(r[n]).replace('.',m==='text'?'.':','))+'"></label>').join('')+'</div>':'<button type="button" class="small" data-edit="'+esc(r.id)+'">Doplnit</button>')+'</div>').join('')+
  '<div class="row chy-d">'+(c[5]?'<button class="pri">Uložit</button>':'')+'<button type="button" data-close>Zavřít</button></div><p id="chym" role="alert"></p></form>';
 if(!d.open)d.showModal();d.scrollTop=0;
}
async function chybiUloz(f){
 const m=$('#chym'),b=f.querySelector('.pri');if(!b||b.disabled)return;const zm=[];
 for(const row of f.querySelectorAll('.chy')){const o={};
  for(const i of row.querySelectorAll('input')){i.removeAttribute('aria-invalid');if(i.value===i.defaultValue)continue;let v=i.value.trim();
   if(i.dataset.typ!=='text'&&v!==''){v=v.replace(',','.');if(!(+v>=0)||i.dataset.typ==='numeric'&&!/^\d+$/.test(v)){i.setAttribute('aria-invalid','true');i.focus();m.textContent='Tady patří jen číslo, třeba '+(i.dataset.typ==='numeric'?'5':'16,85')+'.';return}v=String(+v)}
   o[i.name]=v}
  if(Object.keys(o).length)zm.push([row.dataset.id,o])}
 if(!zm.length){m.textContent='Zatím jsi nic nevyplnil.';return}
 b.disabled=true;let ok=0;
 for(const [id,o] of zm){m.textContent='Ukládám '+(ok+1)+' z '+zm.length+'…';const r=data.zavody.find(x=>x.id===id);if(!r)continue;const {id:_,...z}={...r,...o};
  try{await db.doc('zavody/'+id).set(z);ok++}catch{m.textContent='Uloženo '+ok+' z '+zm.length+', dál to nešlo. Zkus to znovu.';b.disabled=false;return}}
 $('#dlg').close();render();if(window.Extra&&Extra.flash)Extra.flash('✅ Doplněno u '+ok+' '+(ok===1?'závodu':'závodů')+'.');
}
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')==='chyf'){e.preventDefault();chybiUloz(e.target)}});
// co je potřeba dodělat
function ceka(){
 const o=[],go=(k,sec,t='Otevřít')=>'<button class="small" data-sprt="'+k+'" data-otevrit="'+esc(sec||'')+'">'+t+'</button>',[n,v]=nove(),y=today.slice(0,4);
 if(n)o.push(['Noví zájemci o nábor: <b>'+n+'</b>',go('zpravy','Nábor')]);
 if(v)o.push(['Nová zpětná vazba: <b>'+v+'</b>',go('zpravy','Zpětná vazba')]);
 const bez=races().filter(r=>r.date<=today&&r.date>=y&&!ran(r)).reverse();
 bez.slice(0,4).forEach(r=>o.push(['Chybí výsledek: <b>'+esc(r.name)+'</b> '+day(r.date),'<button class="small" data-result="'+esc(r.id)+'">Zapsat</button>']));
 if(bez.length>4)o.push(['a další závody bez výsledku: <b>'+(bez.length-4)+'</b>','<a class="btn small" href="#rozpis-'+y+'">Otevřít rozpis</a>']);
 const bu=races().filter(r=>r.date>=y&&ran(r)&&!r.np&&!(+r.rank>0)&&r.league!=='Netradiční liga').length;
 if(bu)o.push(['Závody bez umístění: <b>'+bu+'</b>','<a class="btn small" href="#rozpis-'+y+'">Otevřít rozpis</a>']);
 const tr=pastTrainings(y).filter(r=>!attendees(r).length).length;if(tr)o.push(['Tréninky bez docházky: <b>'+tr+'</b>',go('tym')]);
 const bx=X().bezUpozorneni?X().bezUpozorneni():null;if(bx&&bx.length)o.push(['Nemají zapnutá upozornění: <b>'+bx.map(m=>esc(m.name)).join(', ')+'</b>',go('zpravy','📱 Zařízení s upozorněními')]);
 const k=G.rows?G.rows.filter(g=>stavK(g)==='po').length:0;if(k)o.push(['Výstroj po termínu kontroly: <b>'+k+'</b>',go('tym')]);
 return o;
}

// ===================== Roční docházka na tréninky =====================
let dY='';
const MES=['led','úno','bře','dub','kvě','čvn','čvc','srp','zář','říj','lis','pro'];
const rokyT=()=>[...new Set(data.zavody.filter(r=>training(r)&&r.date<=today).map(r=>String(r.date).slice(0,4)))].sort();
function dochazka(y){
 const vse=pastTrainings(y),t=vse.filter(r=>attendees(r).length),bez=vse.filter(r=>!attendees(r).length),mes=[...new Set(t.map(r=>+r.date.slice(5,7)))].sort((a,b)=>a-b);
 const lidi=data.tym.filter(m=>!skipAbs(m)).sort((a,b)=>String(a.name).localeCompare(String(b.name),'cs')).map(m=>{const by=l=>l.filter(r=>attendees(r).includes(m.id)).length;return {m,n:by(t),mes:mes.map(k=>{const l=t.filter(r=>+r.date.slice(5,7)===k);return [by(l),l.length]})}});
 const pm=mes.map((k,i)=>{const l=lidi.reduce((s,x)=>s+x.mes[i][0],0),of=lidi.reduce((s,x)=>s+x.mes[i][1],0);return {k,n:t.filter(r=>+r.date.slice(5,7)===k).length,pct:of?Math.round(l/of*100):0}});
 return {vse,t,bez,mes,lidi,pm,prum:t.length?t.reduce((s,r)=>s+dosli(r).length,0)/t.length:0,pct:t.length&&lidi.length?Math.round(lidi.reduce((s,x)=>s+x.n,0)/(t.length*lidi.length)*100):0};
}
// kdo napsal „přijdu“ a nepřišel, nebo se vůbec neozval (tréninky i závody, počítá databáze)
function slibCard(y){
 const P=window.Pokuty&&Pokuty.state,l=(P&&P.neo||[]).map(u=>({...u,r:data.zavody.find(x=>x.id===u.zavod)})).filter(u=>u.r&&(!y||String(u.r.date).startsWith(y)));if(!l.length)return '';
 const kde=(m,k)=>{const x=l.filter(u=>u.clen===m.id&&(u.rekl==='ano')===k).sort((a,b)=>byDate(a.r,b.r));return x.length?'<b>'+x.length+'×</b><br><span class="mut small">'+x.map(u=>'<button class="fx-link" data-open="'+esc(u.zavod)+'">'+esc(u.r.name)+' '+esc(day(u.r.date))+'</button>').join(', ')+'</span>':'–'};
 return '<h3>Nepřišli bez omluvy</h3>'+tbl(['Jméno','Napsal „přijdu“ a nepřišel','Neozval se a nepřišel'],data.tym.filter(m=>l.some(u=>u.clen===m.id)).sort((a,b)=>l.filter(u=>u.clen===b.id).length-l.filter(u=>u.clen===a.id).length||String(a.name).localeCompare(String(b.name),'cs')).map(m=>[esc(m.name),kde(m,true),kde(m,false)]))+'<p class="mut small">Tréninky i závody'+(P.cfg.neomluvaOd?' od '+day(P.cfg.neomluvaOd):'')+'. Návrhy pokut za to najdeš v Pokutách.</p>';
}
function dochazkaCard(){
 const ys=rokyT();if(!ys.length)return card('📋 Docházka na tréninky','<p class="mut">Zatím neproběhl žádný trénink. Přidej ho v Kalendáři (liga „Trénink“) a po tréninku zaškrtni, kdo přišel.</p>'+slibCard(''));
 if(!ys.includes(dY))dY=ys.at(-1);
 const D=dochazka(dY),pct=(n,of)=>of?Math.round(n/of*100):0;
 return card('📋 Docházka na tréninky '+esc(dY),
  (ys.length>1?'<div class="row"><label class="npl">Rok <select data-doch>'+opt(ys.slice().reverse().map(y=>[y,y]),dY)+'</select></label></div>':'')+
  '<div class="tiles">'+tile('🏋️','Tréninků',D.vse.length)+tile('📊','Průměrná účast',D.t.length?D.pct+' %':'–')+tile('👥','Průměrně přijde',D.t.length?D.prum.toFixed(1).replace('.',',')+' / '+D.lidi.length:'–')+'</div>'+
  (D.bez.length?'<p class="mut small">Docházka chybí u: '+D.bez.map(r=>'<button class="fx-link" data-open="'+esc(r.id)+'">'+esc(day(r.date))+'</button>').join(', ')+'. Do procent se tyhle tréninky nepočítají.</p>':'')+
  (D.t.length?'<h3>Po měsících</h3>'+'<div class="dochM">'+D.pm.map(p=>'<div><span>'+MONTHS[p.k-1]+'</span>'+attBar(p.pct)+'<span class="mut small">'+pocet(p.n,'trénink','tréninky','tréninků')+'</span></div>').join('')+'</div>'+
   '<h3>Jednotliví členové</h3><div class="scroll"><table class="dochT"><tr><th>Jméno</th><th>Byl</th><th>Účast</th>'+D.mes.map(k=>'<th>'+MES[k-1]+'</th>').join('')+'</tr>'+
   D.lidi.map(x=>'<tr><td>'+esc(x.m.name)+'</td><td>'+x.n+' / '+D.t.length+'</td><td>'+attBar(pct(x.n,D.t.length))+'</td>'+x.mes.map(([a,b])=>'<td>'+a+'/'+b+'</td>').join('')+'</tr>').join('')+'</table></div><p class="mut small">Řazeno podle abecedy. Počítá se jen aktuální sestava.</p>':'<p class="mut">U tréninků zatím není zapsaná docházka. Otevři trénink v Kalendáři, dej Upravit a zaškrtni, kdo přišel.</p>')+slibCard(dY)+
  (D.t.length&&downloads?'<div class="row"><button data-dochxls>📊 Stáhnout do Excelu</button></div><p class="small" id="dochmsg" role="status"></p>':''));
}
async function dochazkaXls(){
 const D=dochazka(dY),n=D.t.length;
 const b=Rozpis.xlsx([{jmeno:'Docházka '+dY,nadpis:'SDH Krásná – docházka na tréninky '+dY,sirky:[26,10,12,10,...D.mes.map(()=>8)],hlava:['Jméno','Byl','Tréninků','Účast',...D.mes.map(k=>MONTHS[k-1])],radky:D.lidi.map(x=>[x.m.name,x.n,n,{v:n?x.n/n:0,s:6},...x.mes.map(([a])=>a)])},
  {jmeno:'Tréninky',nadpis:'Tréninky '+dY,sirky:[12,34,10,70,30],hlava:['Datum','Trénink','Přišlo','Kdo byl z aktuální sestavy','Kdo byl navíc'],radky:D.vse.map(r=>[{v:r.date,s:3},r.name||'Trénink',dosli(r).length,dosli(r).map(m=>m.name).join(', '),data.tym.filter(m=>skipAbs(m)&&attendees(r).includes(m.id)).map(m=>m.name).join(', ')])}]);
 const ok=await save('sdh-krasna-dochazka-'+dY+'.xlsx',b),m=$('#dochmsg');if(m)m.textContent=ok?'Uloženo do souboru sdh-krasna-dochazka-'+dY+'.xlsx.':'Stažení se nepovedlo.';
}

// ===================== Evidence výstroje =====================
const TYPY=['Dres s krátkým rukávem','Dres s dlouhým rukávem','Dresové legíny','Mikina','Kraťasy','Tričko'],CO=['Kontrola','Oprava','Výměna','Čištění'];
const G={rows:null,pod:[],vrac:[],err:'',busy:false,f:'clen',q:''};
// podpisy převzetí: databáze je dovolí jen přidat, změnit ani smazat nejdou
async function papiry(){
 const nacti=async(t,ted)=>{try{const {data:p,error}=await sb.from(t).select('*').order('created_at',{ascending:false});return error||!Array.isArray(p)?ted:p.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))}catch{return ted}};
 const [p,v]=await Promise.all([nacti('vystroj_podpisy',G.pod),nacti('vystroj_vraceni',G.vrac)]),zm=p.length!==G.pod.length||v.length!==G.vrac.length;G.pod=p;G.vrac=v;return zm;
}
const stejny=(g,x)=>x.id===g.id&&['typ','vel','inv','od'].every(k=>(x[k]||'')===(g[k]||''));
// první vrácení kusu po daném podpisu; podpis platí, jen dokud ho člen nevrátil
const vracP=(x,p)=>G.vrac.filter(r=>r.clen===p.clen&&r.created_at>p.created_at&&r.polozky.some(y=>y.id===x.id)).at(-1);
const podpisK=g=>G.pod.find(p=>p.clen===g.clen&&p.polozky.some(x=>stejny(g,x))&&!vracP(g,p));
const nepodep=()=>(G.rows||[]).filter(g=>g.clen&&g.stav!=='vyrazeno'&&data.tym.some(m=>m.id===g.clen)&&!podpisK(g));
const dnePod=p=>day(new Date(p.created_at).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'}));
const kdeTed=(x,p)=>{const v=vracP(x,p);if(v&&window.Sekce)return Sekce.vracTxt(v,x);const g=(G.rows||[]).find(r=>r.id===x.id);if(!g)return 'smazáno z evidence';if(g.clen===p.clen&&(g.od||'')===(x.od||''))return g.stav==='vyrazeno'?'vyřazeno':'má u sebe';const h=(g.historie||[]).filter(h=>h.clen===p.clen&&(h.od||'')===(x.od||'')).at(-1);return h?'vráceno '+(h.do?day(h.do):''):g.clen===p.clen?'má u sebe (jiné datum)':'nemá u sebe'};
async function loadGear(force){
 if(G.busy||(G.rows&&!force)||(G.err&&!force)||typeof sb==='undefined'||!sb)return;G.busy=true;
 const {data:d,error}=await sb.from('vystroj').select('*').then(x=>x,e=>({error:e}));
 if(!error)await papiry();
 G.busy=false;G.err=error?'Výstroj se nepodařilo načíst.':'';if(!error)G.rows=(d||[]).map(x=>({...x.data,id:x.id}));
 if(page_()&&!$('#dlg').open)render();
}
async function obnov(){
 if(!canWrite||!G.rows||G.busy)return {};const {data:d,error}=await sb.from('vystroj').select('*');if(error||!d)return {};
 const pz=await papiry();
 const n=d.map(x=>({...x.data,id:x.id})),o=l=>JSON.stringify(l.slice().sort((a,b)=>a.id<b.id?-1:1).map(x=>Object.keys(x).sort().map(k=>[k,x[k]])));if(o(n)===o(G.rows))return {zmena:pz};G.rows=n;return {zmena:true};
}
// otevře admin panel rovnou na dané části a rozbalí v ní oddíl
function otevri(t,sec){
 setTab(t);const jdi=()=>{if(sec&&!secState().includes(sec))secState().push(sec);render();const e=[...document.querySelectorAll('#view details[data-sec]')].find(x=>x.dataset.sec===sec);if(e)e.scrollIntoView({block:'start'})};
 if(location.hash==='#sprava')jdi();else{location.hash='sprava';setTimeout(jdi,80)}
}
const page_=()=>pageRaw()==='sprava';
const clenJ=id=>data.tym.find(m=>m.id===id)?.name||'';
const stavK=g=>!g.dalsi||g.stav==='vyrazeno'?'':g.dalsi<=today?'po':(Date.parse(g.dalsi)-Date.parse(today))/864e5<=30?'brzy':'';
const popisG=g=>[g.vel&&'vel. '+g.vel,g.inv&&'č. '+g.inv].filter(Boolean).join(' · ');
const typI=t=>{const i=TYPY.indexOf(t);return i<0?99:i},radG=(a,b)=>typI(a.typ)-typI(b.typ)||String(a.typ).localeCompare(String(b.typ),'cs')||String(a.inv||'').localeCompare(String(b.inv||''),'cs',{numeric:true});
function gearRow(g,jm){
 const s=stavK(g);
 return '<button class="gr'+(s?' '+s:'')+'" data-gear="'+esc(g.id)+'"><b>'+esc(g.typ||'Výstroj')+'</b><span>'+esc([jm&&(clenJ(g.clen)||'sklad'),popisG(g)].filter(Boolean).join(' · ')||'bez velikosti a čísla')+'</span>'+(g.stav==='vyrazeno'?'<em>vyřazeno</em>':s?'<em>'+(s==='po'?'kontrola po termínu':'kontrola do '+day(g.dalsi))+'</em>':'')+(g.clen&&g.stav!=='vyrazeno'?(p=>p?'<em class="pk-ok-t">podepsáno '+dnePod(p)+'</em>':'<em class="grn">čeká na podpis</em>')(podpisK(g)):'')+'</button>';
}
function gearCard(){
 const add='<div class="row"><button class="pri" data-gearset>+ Vydat výstroj členovi</button><button data-gearnew>+ Jeden kus</button></div>';
 if(!G.rows)return card('🧰 Výstroj členů',G.err?'<p>'+G.err+'</p><button data-gearref>Zkusit znovu</button>':'<p class="mut">Načítám…</p>');
 const akt=G.rows.filter(g=>g.stav!=='vyrazeno'),q=G.q.trim().toLowerCase(),hit=g=>!q||[g.typ,g.vel,g.inv,clenJ(g.clen),g.pozn].join(' ').toLowerCase().includes(q);
 const seg='<div class="row">'+[['clen','Podle členů'],['typ','Podle druhu'],['kontrola','Kontroly'],['podpisy','Podpisy'],['sklad','Sklad a vyřazené']].map(([k,t])=>'<button data-gearf="'+k+'" class="'+(G.f===k?'on':'')+'">'+t+'</button>').join('')+'</div>';
 let b='';const grp=(t,l,jm,pr)=>'<div class="gg"><h4>'+t+'</h4>'+(l.length?'<div class="grl">'+l.sort(radG).map(g=>gearRow(g,jm)).join('')+'</div>':'<p class="mut small">'+(pr||'Nic nemá zapsané.')+'</p>')+'</div>';
 const vid=G.rows.filter(hit);
 if(G.f==='clen'){const l=data.tym.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'cs')).map(m=>[m,vid.filter(g=>g.clen===m.id)]).filter(([m,x])=>x.length||!q||m.name.toLowerCase().includes(q));
  b=l.map(([m,x])=>grp(esc(m.name)+chybiS(m.id)+' <button class="small" data-gearset="'+esc(m.id)+'" aria-label="Vydat výstroj: '+esc(m.name)+'">+ Vydat</button>'+(x.some(g=>g.stav!=='vyrazeno')?' <button class="small" data-gearzpet="'+esc(m.id)+'" aria-label="Převzít zpět: '+esc(m.name)+'">Převzít zpět</button>':''),x)).join('')||'<p class="mut">Nic neodpovídá hledání.</p>'}
 else if(G.f==='typ'){const ts=[...new Set(vid.filter(g=>g.stav!=='vyrazeno').map(g=>g.typ))].sort((a,b)=>typI(a)-typI(b));b=ts.map(t=>grp(esc(t),vid.filter(g=>g.typ===t&&g.stav!=='vyrazeno'),true)).join('')||'<p class="mut">Zatím tu nic není.</p>'}
 else if(G.f==='kontrola'){const l=vid.filter(g=>g.dalsi&&g.stav!=='vyrazeno').sort((a,b)=>a.dalsi.localeCompare(b.dalsi));b=l.length?'<div class="grl">'+l.map(g=>'<button class="gr '+stavK(g)+'" data-gear="'+esc(g.id)+'"><b>'+day(g.dalsi)+'</b><span>'+esc([g.typ,clenJ(g.clen)||'sklad',popisG(g)].filter(Boolean).join(' · '))+'</span></button>').join('')+'</div>':'<p class="mut">U žádného kusu není zapsaný termín příští kontroly.</p>'}
 else if(G.f==='podpisy'){const l=G.pod.filter(p=>!q||[p.jmeno,...p.polozky.flatMap(x=>[x.typ,x.vel,x.inv])].join(' ').toLowerCase().includes(q));b=l.length?'<div class="grl">'+l.map(p=>'<button class="gr" data-gearpod="'+esc(p.id)+'"><b>'+esc(p.jmeno)+'</b><span>'+dnePod(p)+' · '+esc(p.polozky.map(x=>x.typ||'Výstroj').join(', '))+'</span></button>').join('')+'</div>':'<p class="mut">Zatím nikdo nic nepodepsal. Členové podepisují na svém telefonu v části Moje výstroj.</p>';const v=G.vrac.filter(r=>!q||[r.jmeno,r.prevzal,...r.polozky.flatMap(x=>[x.typ,x.vel,x.inv,x.pozn])].join(' ').toLowerCase().includes(q));if(v.length)b+='<div class="gg"><h4>Vrácené</h4>'+v.map(r=>'<div class="pk-row"><div><b>'+esc(r.jmeno)+'</b> · '+day(r.datum)+' · převzal/a '+esc(r.prevzal)+'<br><span class="mut small">'+esc(r.polozky.map(x=>window.Sekce?Sekce.popisV(x):x.typ).join(', '))+'</span></div></div>').join('')+'</div>'}
 else b=grp('Na skladě',vid.filter(g=>!g.clen&&g.stav!=='vyrazeno'),false,'Všechno je rozdané.')+grp('Vyřazené',vid.filter(g=>g.stav==='vyrazeno'),true,'Nic vyřazeného.');
 return card('🧰 Výstroj členů','<p class="mut small">Kdo má co půjčené, velikosti, inventární čísla, kontroly a výměny. Klepnutím na kus ho upravíš.</p>'+add+
  (G.rows.length?'<div class="tiles">'+tile('📦','Kusů celkem',akt.length)+tile('👥','Rozdané',akt.filter(g=>g.clen).length)+tile('🔧','Ke kontrole',akt.filter(g=>stavK(g)).length)+tile('✏️','Nepodepsané',nepodep().length)+'</div>'+pripP()+seg+'<input type="search" data-gearq placeholder="Hledat jméno, číslo, velikost" aria-label="Hledat ve výstroji" value="'+esc(G.q)+'" style="width:100%;margin:4px 0 8px">'+'<div id="gearb">'+b+'</div>'+(downloads?'<div class="row"><button data-gearxls>📊 Stáhnout do Excelu</button></div><p class="small" id="gearmsg" role="status"></p>':''):'<p>Zatím tu nic není zapsané. Začni tlačítkem „Vydat výstroj členovi“, najednou mu zapíšeš všechno od dresu po tričko.</p>'));
}
// připomenutí podpisu: komu ještě něco chybí podepsat
const komuP=()=>data.tym.filter(m=>nepodep().some(g=>g.clen===m.id));
const pripP=()=>{const n=komuP().length;return n?'<div class="row"><button data-gearprip>📣 Připomenout podpis ('+n+')</button></div><p class="small" id="gearpm" role="status"></p>':''};
async function gearPrip(b){
 const l=komuP(),m=$('#gearpm');if(!l.length||!window.Sekce||!confirm('Poslat upozornění těm, kdo ještě nepodepsali výstroj? ('+l.map(x=>x.name).join(', ')+')'))return;
 b.disabled=true;m.textContent='Odesílám…';const t=await Sekce.posli(l.map(x=>x.id),'Podepiš půjčenou výstroj','Máš od sboru půjčené věci, které čekají na tvůj podpis. Klepni, zkontroluj je a podepiš.','/#vystroj');b.disabled=false;m.textContent=t;
}
// zpráva členovi po vydání nebo vrácení; když ji nedostane, správce to hned ví
const ucetMa=id=>!window.Pokuty||!Pokuty.state.loaded||Pokuty.state.ucty.some(u=>u.clen===id);
const vyjm=l=>l.length<=3?l.map(g=>g.typ||'výstroj').join(', '):l.slice(0,2).map(g=>g.typ||'výstroj').join(', ')+' a další '+(l.length-2)+(l.length-2<5?' věci':' věcí');
async function zprava(clen,nadpis,text,co){
 const j=clenJ(clen)||'Člen',rekni=t=>window.Extra&&Extra.flash&&Extra.flash(t);
 if(!ucetMa(clen)){rekni('ℹ️ '+j+' nemá účet na webu, '+co.bez);return}
 try{(await Extra.pushTo(clen,nadpis,text.slice(0,160),'/#vystroj'))?rekni('📣 Zpráva odeslaná: '+j):rekni('ℹ️ '+j+' nemá zapnutá upozornění. '+co.vyp)}catch{rekni('Zpráva se nepodařila odeslat. '+co.vyp)}
}
const vydano=(clen,l)=>zprava(clen,'Půjčená výstroj k podpisu','Máš od sboru: '+vyjm(l)+'. Klepni, zkontroluj to a podepiš.',{bez:'takže výstroj nemůže podepsat.',vyp:'Dej vědět jinak, ať to podepíše v Moje výstroj.'});
// převzetí zpět: databáze zapíše vrácení (nejde změnit) a kusy přesune na sklad; vrací text chyby
async function vratit(clen,l,datum){
 const {error}=await sb.rpc('prevezmi_vystroj',{p_clen:clen,p_polozky:l.map(g=>({id:g.id,typ:g.typ||'',vel:g.vel||'',inv:g.inv||'',od:g.od||'',pozn:g.vpozn||''})),p_datum:datum||today}).then(x=>x,e=>({error:e}));
 const {data:d,error:e2}=await sb.from('vystroj').select('*').then(x=>x,e=>({error:e}));if(!e2&&d)G.rows=d.map(x=>({...x.data,id:x.id}));await papiry();
 if(error)return /ZMENA/.test(error.message||'')?'Výstroj se mezitím změnila. Zavři okno a zkus to znovu.':'Uložení se nepovedlo. Zkus to znovu.';
 const ja=window.Pokuty&&Pokuty.state.me?clenJ(Pokuty.state.me):'';zprava(clen,'Výstroj vrácená',(ja||'Správce')+' převzal zpět: '+vyjm(l)+'. Potvrzení máš v Moje výstroj.',{bez:'potvrzení o vrácení uvidíš v Podpisech.',vyp:'Potvrzení uvidí v Moje výstroj.'});return '';
}
const ptejV=(clen,l)=>confirm('Převzal jsi zpět od: '+clenJ(clen)+'?\n\n'+l.map(g=>'• '+(window.Sekce?Sekce.popisV({...g,pozn:g.vpozn||''}):g.typ)).join('\n')+'\n\nPo uložení to nejde změnit ani smazat.');
function prevzit(id){
 const l=G.rows.filter(g=>g.clen===id&&g.stav!=='vyrazeno').sort(radG),d=$('#dlg');if(!l.length)return;
 d.innerHTML='<h2>Převzít zpět</h2><p><b>'+esc(clenJ(id))+'</b> <span class="mut">vrací:</span></p><form id="gzf" autocomplete="off">'+l.map((g,i)=>'<div class="gzr"><label class="zas"><input type="checkbox" name="k'+i+'"> <span><b>'+esc(g.typ||'Výstroj')+'</b>'+(popisG(g)?' <span class="mut small">'+esc(popisG(g))+'</span>':'')+(podpisK(g)?'':' <span class="small pk-red">nepodepsané</span>')+'</span></label><label class="small" data-gzp="'+i+'" hidden>Stav (nepovinné)<input name="p'+i+'" maxlength="120" placeholder="např. roztržený rukáv"></label></div>').join('')+
  (l.length>1?'<div class="row"><button type="button" class="small" data-gzall>Vrací všechno</button></div>':'')+'<label class="gzd">Vráceno dne<input type="date" name="datum" value="'+today+'" max="'+today+'" required></label><p class="mut small">Člen to uvidí u svého podpisu a přijde mu zpráva. Po uložení to nejde změnit ani smazat.</p><p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Převzít</button><button type="button" data-close>Zrušit</button></div></form>';
 const f=$('#gzf'),st=()=>l.forEach((g,i)=>f.querySelector('[data-gzp="'+i+'"]').hidden=!f.elements['k'+i].checked);
 f.addEventListener('change',()=>{$('#err').textContent='';st()});f.querySelector('[data-gzall]')?.addEventListener('click',()=>{l.forEach((g,i)=>f.elements['k'+i].checked=true);st()});
 f.onsubmit=async e=>{
  e.preventDefault();const b=f.querySelector('.pri');if(b.disabled)return;const v=l.map((g,i)=>({...g,vpozn:f.elements['p'+i].value.trim(),ano:f.elements['k'+i].checked})).filter(g=>g.ano);
  if(!v.length)return $('#err').textContent='Zaškrtni aspoň jeden kus.';if(!ptejV(id,v))return;
  b.disabled=true;$('#err').textContent='';const er=await vratit(id,v,f.elements.datum.value);if(er){b.disabled=false;$('#err').textContent=er;return}d.close();render();
 };
 if(!d.open)d.showModal();
}
const chybiS=id=>{const m=TYPY.filter(t=>!G.rows.some(g=>g.clen===id&&g.typ===t&&g.stav!=='vyrazeno'));return m.length&&m.length<TYPY.length?' <span class="mut small">chybí: '+esc(m.join(', ').toLowerCase())+'</span>':''};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const jmG=o=>[o.typ,o.inv&&'č. '+o.inv].filter(Boolean).join(' ')+' – '+(o.stav==='vyrazeno'?'vyřazeno':clenJ(o.clen)||'sklad');
async function saveGear(id,o){
 o.name=jmG(o);const {id:_,...d}=o,{error}=await sb.from('vystroj').upsert({id,data:d});if(error)throw error;
 const i=(G.rows||(G.rows=[])).findIndex(g=>g.id===id);i<0?G.rows.push({...d,id}):G.rows[i]={...d,id};
}
// výběr člena klepnutím na jméno (funguje stejně na telefonu i počítači)
const clenVyb=(v,pr)=>'<div class="gcl" role="group" aria-label="Vybrat člena"><input type="hidden" name="clen" value="'+esc(v||'')+'">'+[...(pr?[['',pr]]:[]),...data.tym.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'cs')).map(m=>[m.id,m.name])].map(([k,t])=>'<button type="button" class="rzch" data-gcl="'+esc(k)+'" aria-pressed="'+(k===(v||''))+'">'+esc(t)+'</button>').join('')+'</div>';
function gearDlg(id){
 const g=id?G.rows.find(x=>x.id===id):{typ:TYPY[0],od:today};if(!g)return;const d=$('#dlg'),kon=(g.kontroly||[]).map(k=>({...k})),jiny=g.typ&&!TYPY.includes(g.typ);
 const klist=()=>kon.length?'<ul class="gkl">'+kon.map((k,i)=>[k,i]).sort((a,b)=>String(b[0].d).localeCompare(String(a[0].d))).map(([k,i])=>'<li><span><b>'+esc(day(k.d))+'</b> '+esc(k.co)+(k.p?' – '+esc(k.p):'')+'</span><button type="button" class="small" data-gkdel="'+i+'" aria-label="Smazat záznam">✕</button></li>').join('')+'</ul>':'<p class="mut small">Zatím žádný záznam.</p>';
 d.innerHTML='<h2>'+(id?'✏️ Upravit výstroj':'+ Nový kus výstroje')+'</h2><form id="gef" autocomplete="off"><div class="rzg"><label style="grid-column:1/-1">Co to je<select name="typ">'+opt([...TYPY,...(jiny?[g.typ]:[])].map(t=>[t,t]),g.typ)+'</select></label><label>Velikost<input name="vel" maxlength="20" value="'+esc(g.vel||'')+'"></label><label>Inventární číslo<input name="inv" maxlength="40" value="'+esc(g.inv||'')+'"></label></div>'+
  '<h3>Kdo ji má</h3>'+clenVyb(g.clen,'Nikdo (sklad)')+'<div class="rzg"><label>Přiděleno dne<input type="date" name="od" value="'+esc(g.od||'')+'"></label><label>Vráceno dne<input type="date" name="do" value=""></label></div><p class="mut small">Když vyplníš „Vráceno dne“, kus se vrátí na sklad a člen zůstane v historii.</p>'+
  '<h3>Kontroly a výměny</h3><div id="gkl">'+klist()+'</div><div class="rzg"><label>Datum<input type="date" id="gkd" value="'+today+'"></label><label>Co se dělalo<select id="gkc">'+opt(CO.map(c=>[c,c]),'Kontrola')+'</select></label><label>Poznámka<input id="gkp" maxlength="120"></label></div><div class="row"><button type="button" class="small" data-gkadd>+ Přidat záznam</button></div>'+
  '<div class="rzg"><label>Příští kontrola<input type="date" name="dalsi" value="'+esc(g.dalsi||'')+'"></label><label>Stav<select name="stav">'+opt([['','V pořádku'],['oprava','K opravě'],['vyrazeno','Vyřazeno']],g.stav||'')+'</select></label></div><label>Poznámka<input name="pozn" maxlength="200" value="'+esc(g.pozn||'')+'" style="width:100%"></label>'+
  (id&&g.clen&&podpisK(g)?'<p class="small">Převzetí je podepsané '+dnePod(podpisK(g))+'. Když změníš druh, velikost, číslo nebo datum přidělení, bude ho člen muset podepsat znovu.</p>':'')+
  ((g.historie||[]).length?'<h3>Kdo ji měl dřív</h3><ul class="gkl">'+g.historie.slice().reverse().map(h=>'<li><span>'+esc(clenJ(h.clen)||h.jmeno||'?')+' <span class="mut small">'+(h.od?day(h.od):'?')+' – '+(h.do?day(h.do):'?')+'</span></span></li>').join('')+'</ul>':'')+
  '<p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button>'+(id?'<button type="button" class="danger" data-geardel style="margin-left:auto">Smazat</button>':'')+'</div></form>';
 const f=$('#gef');
 const pridejK=()=>{const p=$('#gkp').value.trim(),dd=$('#gkd').value||today;kon.push({d:dd,co:$('#gkc').value,p});$('#gkp').value='';$('#gkl').innerHTML=klist()};
 f.addEventListener('click',async e=>{
  const x=e.target.closest('[data-gkdel]');if(x){kon.splice(+x.dataset.gkdel,1);$('#gkl').innerHTML=klist();return}
  if(e.target.closest('[data-gkadd]')){pridejK();return}
  const del=e.target.closest('[data-geardel]');if(del){if(del.dataset.jo!=='1'){del.dataset.jo='1';del.textContent='Opravdu smazat?';return}
   const {error}=await sb.from('vystroj').delete().eq('id',id);if(error){$('#err').textContent='Smazání se nepovedlo.';return}G.rows=G.rows.filter(r=>r.id!==id);d.close();render()}
 });
 f.onsubmit=async e=>{
  e.preventDefault();const btn=f.querySelector('.pri');if($('#gkp').value.trim())pridejK();
  const typ=f.typ.value,o={...g,typ,vel:f.vel.value.trim(),inv:f.inv.value.trim(),dalsi:f.dalsi.value,stav:f.stav.value,pozn:f.pozn.value.trim(),kontroly:kon,historie:(g.historie||[]).slice()};
  const novy=f.clen.value,vr=f.do.value;
  if(o.inv&&G.rows.some(x=>x.id!==id&&x.typ===typ&&String(x.inv||'').toLowerCase()===o.inv.toLowerCase()&&x.stav!=='vyrazeno')&&btn.dataset.jo!=='1'){btn.dataset.jo='1';$('#err').textContent='Stejné inventární číslo už má jiný kus ('+typ.toLowerCase()+'). Uložíš to přesto? Klepni na Uložit znovu.';return}
  // podepsaný kus: vrácení se zapíše i jako potvrzení pro člena
  const pryc=g.clen&&(novy!==g.clen||vr),pap=pryc&&id&&podpisK(g);
  if(pap){if(!ptejV(g.clen,[g]))return;btn.disabled=true;const er=await vratit(g.clen,[g],vr);if(er){btn.disabled=false;$('#err').textContent=er;return}o.historie=(G.rows.find(x=>x.id===id)||{}).historie||o.historie}
  else if(pryc)o.historie.push({clen:g.clen,jmeno:clenJ(g.clen),od:g.od||'',do:vr||today});
  if(vr&&(novy===g.clen||!novy)){o.clen='';o.od='';o.vraceno=vr}else{o.clen=novy;o.od=novy?(novy!==g.clen&&f.od.value===(g.od||'')&&id?today:f.od.value):'';if(!novy&&g.clen)o.vraceno=today}
  btn.disabled=true;const kid=id||nid(),mel=id&&!!podpisK(g);try{await saveGear(kid,o);d.close();render();if(o.clen&&o.stav!=='vyrazeno'&&!podpisK({...o,id:kid})&&(o.clen!==g.clen||mel))vydano(o.clen,[o])}catch{btn.disabled=false;$('#err').textContent='Uložení se nepovedlo. Zkus to znovu.'}
 };
 if(!d.open)d.showModal();
}
function gearSet(komu){
 const d=$('#dlg');
 d.innerHTML='<h2>+ Vydat výstroj členovi</h2><form id="gsf" autocomplete="off"><h3>Komu</h3>'+clenVyb(komu)+'<div class="rzg"><label>Přiděleno dne<input type="date" name="od" value="'+today+'"></label><label>Příští kontrola (nepovinné)<input type="date" name="dalsi"></label></div>'+
  TYPY.map((t,i)=>'<fieldset class="gsr"><legend><label class="npl"><input type="checkbox" name="z'+i+'" checked> '+t+'</label></legend><div class="rzg"><label>Velikost<input name="v'+i+'" maxlength="20"></label><label>Inventární číslo<input name="n'+i+'" maxlength="40"></label></div></fieldset>').join('')+
  '<p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>';
 $('#gsf').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.pri'),l=TYPY.map((t,i)=>[t,i]).filter(([,i])=>f['z'+i].checked);
  if(!f.clen.value){f.querySelector('.gcl').scrollIntoView({block:'center'});return $('#err').textContent='Nahoře klepni na jméno, komu výstroj vydáváš.'}if(!l.length)return $('#err').textContent='Zaškrtni aspoň jeden kus.';
  b.disabled=true;let ok=0;const komuV=f.clen.value,dane=l.map(([t])=>({typ:t}));try{for(const [t,i] of l){await saveGear(nid(),{typ:t,vel:f['v'+i].value.trim(),inv:f['n'+i].value.trim(),clen:f.clen.value,od:f.od.value,dalsi:f.dalsi.value,stav:'',pozn:'',kontroly:[],historie:[]});f['z'+i].checked=false;ok++}d.close();render();vydano(komuV,dane)}
  catch{b.disabled=false;$('#err').textContent=(ok?'Uložily se jen některé kusy ('+ok+'), zaškrtnuté ještě chybí.':'Uložení se nepovedlo.')+' Zkus to znovu.'}};
 if(!d.open)d.showModal();
}
async function gearXls(){
 const l=G.rows.slice().sort((a,b)=>String(clenJ(a.clen)||'~').localeCompare(String(clenJ(b.clen)||'~'),'cs')||radG(a,b)),dt=v=>v?{v,s:3}:'';
 const b=Rozpis.xlsx([{jmeno:'Výstroj',nadpis:'SDH Krásná – výstroj členů',sirky:[24,18,10,16,13,13,14,13,13,34],hlava:['Člen','Výstroj','Velikost','Inventární číslo','Přiděleno','Vráceno','Příští kontrola','Stav','Podepsáno','Poznámka'],radky:l.map(g=>[clenJ(g.clen)||'sklad',g.typ,g.vel||'',g.inv||'',dt(g.od),dt(g.clen?'':g.vraceno),dt(g.dalsi),g.stav==='vyrazeno'?'vyřazeno':g.stav==='oprava'?'k opravě':'v pořádku',!g.clen?'':podpisK(g)?dt(new Date(podpisK(g).created_at).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'})):'ne',g.pozn||''])},
  {jmeno:'Kontroly a výměny',nadpis:'Kontroly a výměny',sirky:[13,14,18,16,24,40],hlava:['Datum','Co','Výstroj','Inventární číslo','Člen','Poznámka'],radky:l.flatMap(g=>(g.kontroly||[]).map(k=>[g,k])).sort((a,b)=>String(b[1].d).localeCompare(String(a[1].d))).map(([g,k])=>[dt(k.d),k.co,g.typ,g.inv||'',clenJ(g.clen)||'sklad',k.p||''])}]);
 const ok=await save('sdh-krasna-vystroj.xlsx',b),m=$('#gearmsg');if(m)m.textContent=ok?'Uloženo do souboru sdh-krasna-vystroj.xlsx.':'Stažení se nepovedlo.';
}

// ===================== Grafika výsledku na Instagram Story =====================
const hotove=()=>races().filter(ran).reverse(),posledni=()=>hotove()[0];
function grafikaCard(){
 const l=hotove(),p=l[0];if(!p)return card('📸 Grafika výsledku na Instagram','<p class="mut">Až zapíšeš první výsledek, vytvoříš tu z něj jedním klepnutím obrázek do Instagram Story.</p>');
 return card('📸 Grafika výsledku na Instagram','<p class="mut small">Obrázek do Story: závod, datum, čas, umístění, oba proudy, sestava, logo a fotka na pozadí.</p><button class="pri" data-gr="">📸 Vytvořit z posledního závodu ('+esc(p.name)+' '+day(p.date)+')</button><label class="npl" style="margin-top:10px">Jiný závod <select data-grsel aria-label="Vybrat jiný závod"><option value="">Vyber…</option>'+l.slice(1).map(r=>'<option value="'+esc(r.id)+'">'+esc(day(r.date)+' '+r.name)+'</option>').join('')+'</select></label>');
}
let S=null;
const nacti=(u,cors)=>new Promise((ok,bad)=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>bad(new Error('foto'));i.src=u});
async function fotoImg(u){
 if(!u)return null;if(!STORE_RE.test(u))return nacti(u);
 const m=mini(u,1080);if(m!==u)try{return await nacti(m)}catch{}
 return nacti(u+'?g=1',true);
}
function openGr(id){
 const r=id?data.zavody.find(x=>x.id===id):posledni();if(!r)return;
 const gal=data.galerie.filter(g=>isImg(g.photo)).sort((a,b)=>(b.date===r.date)-(a.date===r.date)||String(b.date).localeCompare(String(a.date))).slice(0,12),t=gal.find(g=>g.date===r.date);
 S={r,src:t?t.photo:'obrazky/onas.jpg',pos:50,sest:true,img:null,blob:null,gal,k:0};
 const d=$('#dlg'),b=(src,h,l)=>'<button type="button" class="grf" data-grf="'+esc(src)+'" aria-label="'+esc(l)+'" title="'+esc(l)+'">'+h+'</button>',im=(u,l)=>'<img src="'+esc(u)+'" alt="" loading="lazy">'+(l?'<span>'+l+'</span>':'');
 d.innerHTML='<h2>📸 Grafika na Instagram</h2><p class="mut small">'+esc(r.name)+' · '+day(r.date)+'</p><canvas id="grc" width="1080" height="1920" role="img" aria-label="Náhled grafiky"></canvas>'+
  '<div class="row" style="justify-content:center"><button class="pri" data-grshare hidden disabled>📤 Sdílet na Instagram</button><button data-grdl disabled>⬇️ Stáhnout</button><button data-close>Zavřít</button></div><p class="small" id="grmsg" role="status" style="text-align:center">Připravuji…</p>'+
  '<h3>Fotka na pozadí</h3><div class="grfs"><label class="grf up" title="Vlastní fotka z telefonu"><input type="file" accept="image/*" id="grup"><span>+ Vlastní fotka</span></label>'+b('obrazky/onas.jpg',im('obrazky/onas.jpg'),'Týmová fotka')+gal.map(g=>b(g.photo,im(mini(g.photo,96)),g.title||'Fotka z galerie')).join('')+b('','<span>Bez fotky</span>','Bez fotky')+'</div><p class="mut small">Vlastní fotka se nikam neukládá, použije se jen do obrázku.</p>'+
  '<label id="grposl">Posunout fotku do stran<input type="range" id="grpos" min="0" max="100" value="50" style="width:100%"></label>'+
  (lineup(r).length?'<label class="npl"><input type="checkbox" id="grsest" checked> Ukázat sestavu</label>':'<p class="mut small">U závodu není zapsaná sestava. Doplníš ji v Rozpisu sezóny nebo v úpravě závodu.</p>');
 $('#grup').onchange=e=>{const f=e.target.files[0];if(!f)return;if(S.url)URL.revokeObjectURL(S.url);S.url=URL.createObjectURL(f);S.src=S.url;S.pos=50;$('#grpos').value=50;kresli(true)};
 $('#grpos').oninput=e=>{S.pos=+e.target.value;kresli()};
 const cs=$('#grsest');if(cs)cs.onchange=()=>{S.sest=cs.checked;kresli()};
 if(!d.open)d.showModal();kresli(true);
}
let kT=0;
async function kresli(nova){
 const s=S,k=++s.k,msg=t=>{const m=$('#grmsg');if(m)m.textContent=t};
 document.querySelectorAll('[data-grf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.grf===s.src));const up=$('.grf.up');if(up)up.classList.toggle('on',s.src===s.url&&!!s.url);
 ['[data-grshare]','[data-grdl]'].forEach(q=>{const b=$('#dlg '+q);if(b)b.disabled=true});
 if(nova){msg('Připravuji…');
  await erbReady;try{await Promise.all([600,700,800].map(w=>document.fonts.load(w+' 60px "Barlow Condensed"','Příšerně žluťoučký 0123')))}catch{}
  let bad=false;try{s.img=await fotoImg(s.src)}catch{s.img=null;bad=true}
  if(k!==s.k||s!==S)return;s.bad=bad}
 const c=$('#grc');if(!c)return;grafika(c.getContext('2d'),s);
 const pl=$('#grposl');if(pl)pl.hidden=!s.img;
 clearTimeout(kT);kT=setTimeout(()=>c.toBlob(b=>{
  if(s!==S||k!==s.k)return;if(!b)return msg('Obrázek se nepodařilo vytvořit.');
  s.file=new File([b],'sdh-krasna-'+s.r.date+'.jpg',{type:'image/jpeg'});let sh=false;try{sh=!!navigator.canShare?.({files:[s.file]})}catch{}
  const a=$('#dlg [data-grshare]'),dl=$('#dlg [data-grdl]');if(!a||!dl)return;a.hidden=!sh;a.disabled=dl.disabled=false;dl.classList.toggle('pri',!sh);
  msg(s.bad?'Fotku se nepodařilo načíst, obrázek je bez ní.':sh?'Hotovo. Ve sdílení vyber Instagram → Příběh.':'Hotovo. Obrázek stáhni a nahraj do Instagram příběhu.')},'image/jpeg',.92),nova?0:250);
}
function grafika(g,s){
 const W=1080,H=1920,Y='#facc15',B='#f4f3ec',FF='"Barlow Condensed","Arial Narrow",system-ui,sans-serif',r=s.r,M=84;
 const txt=(t,x,y,px,col,w=800,al='left',max=W-2*M)=>{g.font=w+' '+px+'px '+FF;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y,max);return Math.min(max,g.measureText(t).width)};
 const box=(x,y,w,h,rad,f)=>{g.fillStyle=f;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad):g.rect(x,y,w,h);g.fill()};
 const lin=(y0,y1,st)=>{const l=g.createLinearGradient(0,y0,0,y1);st.forEach(([o,c])=>l.addColorStop(o,c));return l};
 g.fillStyle=lin(0,H,[[0,'#24261f'],[1,'#0d0e0c']]);g.fillRect(0,0,W,H);
 if(s.img){const iw=s.img.naturalWidth||s.img.width,ih=s.img.naturalHeight||s.img.height,vys=ih/iw>=1.15?H:1240,k=Math.max(W/iw,vys/ih),w=iw*k,h=ih*k;
  g.save();g.beginPath();g.rect(0,0,W,vys);g.clip();g.drawImage(s.img,-(w-W)*s.pos/100,-(h-vys)*.35,w,h);g.restore();
  if(vys<H){g.fillStyle=lin(vys-420,vys,[[0,'rgba(13,14,12,0)'],[1,'rgba(13,14,12,1)']]);g.fillRect(0,vys-420,W,421)}
  g.fillStyle=lin(0,560,[[0,'rgba(13,14,12,.82)'],[1,'rgba(13,14,12,0)']]);g.fillRect(0,0,W,560);
  g.fillStyle=lin(560,1240,[[0,'rgba(13,14,12,0)'],[1,'rgba(13,14,12,.9)']]);g.fillRect(0,560,W,680);g.fillStyle='rgba(13,14,12,.9)';g.fillRect(0,1240,W,H-1240)}
 else{const gl=g.createRadialGradient(W*.85,H*.12,0,W*.85,H*.12,1000);gl.addColorStop(0,'#facc1550');gl.addColorStop(1,'#facc1500');g.fillStyle=gl;g.fillRect(0,0,W,H)}
 // logo
 let lx=M;if(erbImg){const h=150,w=erbImg.width*h/erbImg.height;g.drawImage(erbImg,M,250,w,h);lx=M+w+34}
 txt('SDH KRÁSNÁ',lx,332,92,Y);txt('POŽÁRNÍ SPORT',lx,386,42,'#d9dde0',600);
 // skládá se odspodu, aby nahoře zůstalo místo na fotku
 const lid=s.sest?sestava(r):[];
 const rows=Math.ceil(lid.length/2),proudy=+r.left>0||+r.right>0,rank=+r.rank>0?+r.rank:0;
 let y=1690;
 txt('@sdh_krasna',W/2,1775,44,'#a3a698',700,'center');[[Y,1815,7],['#d9dde0',1822,10],[Y,1832,7]].forEach(([c,yy,h])=>{g.fillStyle=c;g.fillRect(0,yy,W,h)});
 if(rows){const rh=58,top=y-rows*rh-54;const sw=txt('SESTAVA',M,top+22,40,Y,800)+22;g.fillStyle='rgba(250,204,21,.5)';g.fillRect(M+sw,top+8,W-2*M-sw,3);
  lid.forEach((m,i)=>{const cx=M+(i%2)*((W-2*M)/2+10),cy=top+82+Math.floor(i/2)*rh;txt(POSTS.includes(postV(r,m))?postV(r,m):'Náhradník',cx,cy,32,'#a3a698',600,'left',150);txt(m.name,cx+158,cy,42,B,700,'left',285)});y=top-44}
 const info=[!r.np&&pts(r)>0&&'body: '+String(r.points).replace('.',','),+r.leagueRank>0&&'v lize '+r.leagueRank+'.',gap(r)!=null&&gap(r)>0&&'na vítěze +'+fmt(gap(r))+' s'].filter(Boolean).join('   ·   ');
 if(info){txt(info,W/2,y-8,40,'#d9dde0',700,'center');y-=62}
 if(proudy){const h=104,w=(W-2*M-24)/2;y-=h;const sl=+r.left>=+r.right;[['LEVÝ PROUD',r.left,sl],['PRAVÝ PROUD',r.right,!sl]].forEach(([l,v,on],i)=>{const x=M+i*(w+24);box(x,y,w,h,18,'rgba(255,255,255,.12)');if(on&&!r.np){g.fillStyle=Y;g.fillRect(x,y+20,7,h-40)}txt(l,x+30,y+65,36,'#d9dde0',600,'left',w-60-172);txt(sec(v),x+w-30,y+74,62,B,800,'right',160)});y-=24}
 {const h=256;y-=h;box(M,y,W-2*M,h,28,Y);const t=r.np?'NP':r.text?String(r.text):time(r)!=null?sec(+r.left>=+r.right?r.left:r.right):'–',D='#1a1400',half=rank?(W-2*M)*.6:W-2*M,cx=M+half/2;
  txt(r.np?'NEPLATNÝ POKUS':'NÁŠ ČAS',cx,y+58,42,D,700,'center',half-40);txt(t,cx,y+224,204,D,800,'center',half-50);
  if(rank){g.fillStyle='rgba(26,20,0,.25)';g.fillRect(M+half,y+36,3,h-72);const rx=M+half+(W-2*M-half)/2;txt('UMÍSTĚNÍ',rx,y+58,42,D,700,'center');const mc={1:'#8a6200',2:'#5b6470',3:'#8a4a14'}[rank];if(mc){g.fillStyle=mc;g.beginPath();g.arc(rx,y+152,82,0,7);g.fill();txt(rank+'.',rx+4,y+196,130,'#fff',800,'center')}else txt(rank+'.',rx,y+218,190,D,800,'center',(W-2*M-half)-40)}y-=36}
 // název a datum
 const jm=String(r.name).toUpperCase();txt([day(r.date),leagueLabel(r)||'',(r.cat||'muzi')==='dorost'?'dorost':''].filter(Boolean).join(' · '),M,y,48,'#d9dde0',600);y-=66;
 g.font='800 124px '+FF;let l=[jm];if(g.measureText(jm).width>W-2*M){const w=jm.split(' ');let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),m=Math.max(g.measureText(a).width,g.measureText(b).width);if(!best||m<best[0])best=[m,[a,b]]}if(best)l=best[1]}
 g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=18;l.reverse().forEach(t=>{txt(t,M,y,124,'#fff');y-=112});g.restore();
}

// ===================== klepnutí =====================
document.addEventListener('click',async e=>{
 if(!canWrite)return;const q=s=>e.target.closest(s);let b;
 if(b=q('[data-sprt]')){setTab(b.dataset.sprt);const o=b.dataset.otevrit;if(o&&!secState().includes(o))secState().push(o);render();if('nahoru' in b.dataset||o!=null)scrollTo({top:0,behavior:'smooth'});return}
 if(b=q('[data-chybi]'))return chybiDlg(b.dataset.chybi);
 if(b=q('[data-lig]'))return ligDlg(b.dataset.lig);
 if(b=q('[data-lign]')){LG.nas=+b.dataset.lign;$('#ligm').textContent='';ligKresli();return}
 if(b=q('[data-ligdel]')){if(!LG.del){LG.del=true;b.textContent='Opravdu smazat?';return}return ligUloz(true)}
 if(b=q('[data-gr]'))return openGr(b.dataset.gr);
 if(b=q('[data-grf]')){S.src=b.dataset.grf;S.pos=50;$('#grpos').value=50;return kresli(true)}
 if(q('[data-grshare]')){try{await navigator.share({files:[S.file]})}catch(er){if(er?.name!=='AbortError')$('#grmsg').textContent='Sdílení se nepovedlo, obrázek si stáhni.'}return}
 if(q('[data-grdl]')){const ok=await save(S.file.name,S.file);$('#grmsg').textContent=ok?'Obrázek je stažený.':'Stažení se nepovedlo.';return}
 if(q('[data-dochxls]'))return dochazkaXls();
 if(b=q('[data-gear]'))return gearDlg(b.dataset.gear);
 if(q('[data-gearnew]'))return gearDlg('');if(b=q('[data-gearset]'))return gearSet(b.dataset.gearset);
 if(b=q('[data-gcl]')){const g=b.closest('.gcl');g.querySelector('input').value=b.dataset.gcl;g.querySelectorAll('[data-gcl]').forEach(x=>x.setAttribute('aria-pressed',x===b));const er=$('#err');if(er)er.textContent='';return}if(q('[data-gearxls]'))return gearXls();
 if(q('[data-gearref]')){G.err='';loadGear(true);return}
 if(b=q('[data-gearzpet]')){prevzit(b.dataset.gearzpet);return}
 if(b=q('[data-gearprip]')){gearPrip(b);return}
 if(b=q('[data-gearpod]')){const p=G.pod.find(x=>x.id===b.dataset.gearpod);if(p&&window.Sekce)Sekce.podpisDlg(p,kdeTed);return}
 if(b=q('[data-gearf]')){G.f=b.dataset.gearf;render()}
});
document.addEventListener('change',e=>{const t=e.target;if(t.matches('[data-doch]')){dY=t.value;render()}if(t.matches('[data-grsel]')&&t.value){openGr(t.value);t.value=''}});
let qT=0;document.addEventListener('input',e=>{if(e.target.matches('[data-gearq]')){G.q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{const n=document.createElement('div');n.innerHTML=gearCard();const a=n.querySelector('#gearb'),c=$('#gearb');if(a&&c)c.innerHTML=a.innerHTML},150)}});
window.Admin={page,openGr,obnov,otevri,reset:()=>{G.rows=null}};
})();
