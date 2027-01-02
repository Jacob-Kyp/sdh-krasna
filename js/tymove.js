// ---------- Pro tým: level a série, osobní cíl, hodnocení tréninku, výzva k fotkám, obrázky do stories, zkušební sestava a sázky o krásňáky. Načte se až po přihlášení. ----------
// Soukromí a pravidla hlídá databáze: cizí cíl, který člen neukázal, ani kdo jak hodnotil, z ní nikdo nedostane.
(()=>{
'use strict';
const D=()=>$('#dlg'),otevri=h=>{D().innerHTML=h;D().removeAttribute('data-den');if(!D().open)D().showModal();D().scrollTop=0};
const ja=()=>(!asVisitor&&session&&window.Pokuty&&Pokuty.state.me)||null;
const adm=()=>!!canWrite&&!asVisitor;
const uvnitr=()=>!!session&&!asVisitor;                       // přihlášený člen nebo správce
const clen=id=>data.tym.find(m=>m.id===id),jm=m=>m?m.nick||String(m.name).split(' ')[0]:'?';
const lidi=()=>data.tym.filter(m=>!zalozni(m));
const kus=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
const cz=(v,d=2)=>v==null||!isFinite(v)?'–':(+v).toFixed(d).replace('.',',');
const tis=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');
const dm=d=>day(d).replace(/ \d{4}$/,'');
const zaDni=d=>Math.round((Date.parse(d)-Date.parse(today))/864e5);
const posun=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
const S={n:false,b:false,ne:[],cile:[],hod:{},saz:null,sb:false,se:''};

// ----- načtení -----
async function stahni(){
 const [a,c,h]=await Promise.all([sb.from('ucast').select('zavod,clen,stav,pozde').eq('stav','ne').order('created_at',{ascending:false}).limit(1000),sb.from('osobni_cile').select('*'),sb.rpc('hodnoceni_treninku')].map(q=>Promise.resolve(q).then(x=>x,()=>({error:1})))),o={};
 if(!a.error&&Array.isArray(a.data))o.ne=a.data;if(!c.error&&Array.isArray(c.data))o.cile=c.data;if(!h.error&&Array.isArray(h.data))o.hod=Object.fromEntries(h.data.map(x=>[x.trenink,x]));return o;
}
async function load(){if(S.b||!sb||!session)return;S.b=true;try{Object.assign(S,await stahni())}catch{}S.b=false;S.n=true;if(!rozepsano())render()}
const chci=()=>{if(!S.n&&!S.b)queueMicrotask(load)};
async function znovu(){try{Object.assign(S,await stahni())}catch{}render()}
async function stahniSaz(){const {data:d,error}=await sb.rpc('sazky_stav').then(x=>x,()=>({error:1}));if(!error&&d&&Array.isArray(d.sazky)){S.saz=d;S.se=''}else S.se='Sázky se nepodařilo načíst. Zkontroluj připojení a otevři stránku znovu.'}
const chciSaz=()=>{if(!S.saz&&!S.sb&&!S.se)queueMicrotask(async()=>{S.sb=true;await stahniSaz();S.sb=false;if(pageRaw()==='sazky'&&!rozepsano())render()})};
async function obnov(){
 if(!S.n||S.b||!session)return {};const o=()=>JSON.stringify([S.ne,S.cile,S.hod,S.saz]),pred=o();
 try{Object.assign(S,await stahni());if(S.saz||S.se)await stahniSaz()}catch{return {}}return {zmena:o()!==pred};
}
function reset(){Object.assign(S,{n:false,b:false,ne:[],cile:[],hod:{},saz:null,sb:false,se:''})}
const nejede=id=>{chci();return S.ne.filter(x=>x.zavod===id).map(x=>x.clen)};

// ===================== Level a série =====================
const STUPNE=[[0,'Nováček'],[100,'Učeň'],[250,'Hasič'],[450,'Zkušený'],[700,'Mazák'],[1000,'Borec'],[1400,'Veterán'],[2000,'Legenda']];
const byl=(r,id)=>attendees(r).includes(id);
const treninky=()=>data.zavody.filter(r=>training(r)&&r.date<=today&&attendees(r).length).sort(byDate);
function body(m){
 const z=races().filter(r=>ran(r)&&lineup(r).includes(m.id)),t=treninky().filter(r=>byl(r,m.id)),v=(window.Clenove&&Clenove.zaznamy?Clenove.zaznamy():[]).filter(x=>x.clen===m.id);
 const r=[['Závody',z.length,20],['Tréninky',t.length,10],['Bedny',z.filter(medal).length,10],['Zimní výzva',v.length,5]];
 return {r,b:r.reduce((a,x)=>a+x[1]*x[2],0)};
}
function stupen(b){let i=0;while(i<STUPNE.length-1&&b>=STUPNE[i+1][0])i++;const d=STUPNE[i+1];return {n:i+1,t:STUPNE[i][1],od:STUPNE[i][0],dal:d?d[1]:'',za:d?d[0]-b:0,pct:d?Math.round((b-STUPNE[i][0])/(d[0]-STUPNE[i][0])*100):100}}
// včas omluvený trénink sérii nepřeruší, jen se nepočítá; pozdní omluva a absence ji shodí
const vcas=(r,id)=>S.ne.some(x=>x.zavod===r.id&&x.clen===id&&!x.pozde);
function serie(m){let c=0,b=0;for(const r of treninky()){if(byl(r,m.id)){c++;b=Math.max(b,c)}else if(!vcas(r,m.id))c=0}return {ted:c,best:b}}
const vRade=n=>n+' '+kus(n,'trénink','tréninky','tréninků')+' v řadě';
function karta(me){
 chci();const m=clen(me),x=body(m),s=stupen(x.b),q=serie(m);
 return '<section class="card np-lev"><div class="np-lh"><span class="np-ln" aria-hidden="true">'+s.n+'</span><div><span class="lbl">Level '+s.n+'</span><b>'+s.t+'</b><span class="small mut">'+tis(x.b)+' '+kus(x.b,'bod','body','bodů')+'</span></div>'+(S.n&&q.ted?'<div class="np-ser" title="Kolik tréninků v řadě jsi nevynechal"><b>🔥 '+q.ted+'</b><span class="small mut">v řadě</span></div>':'')+'</div>'+
  '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+s.pct+'" aria-label="Do dalšího levelu"><i style="width:'+Math.max(2,s.pct)+'%"></i></div>'+
  '<p class="small">'+(s.dal?'Do levelu <b>'+s.dal+'</b> ti chybí '+tis(s.za)+' '+kus(s.za,'bod','body','bodů')+'.':'Výš už to nejde. Klobouk dolů.')+'</p><div class="row"><button class="small" data-np="levely">Za co jsou body a kdo vede</button></div></section>';
}
function levely(){
 const me=ja(),m=clen(me),l=lidi().map(m=>({m,x:body(m),q:serie(m)})).sort((a,b)=>b.x.b-a.x.b);
 otevri('<h2>⭐ Levely</h2>'+(m?'<h3>Tvoje body</h3>'+tbl(['Za co','Kolikrát','Body'],body(m).r.map(([t,n,k])=>[t+' <span class="mut small">po '+k+'</span>',n+'×','<b>'+tis(n*k)+'</b>'])):'')+
  '<h3>Tým</h3><div class="np-zeb">'+l.map((o,i)=>{const s=stupen(o.x.b);return '<div class="np-zr'+(o.m.id===me?' ja':'')+'"><b>'+(i+1)+'.</b><span><b>'+esc(jm(o.m))+'</b> <span class="mut small">level '+s.n+', '+s.t+'</span></span><span class="small">'+(o.q.ted>1?'🔥 '+o.q.ted:'')+'</span><b>'+tis(o.x.b)+'</b></div>'}).join('')+'</div>'+
  '<h3>Všechny levely</h3><p class="small">'+STUPNE.map(([b,t],i)=>(i+1)+'. '+t+' <span class="mut">od '+tis(b)+'</span>').join(', ')+'.</p><p class="small mut">🔥 je počet tréninků v řadě. Včasná omluva sérii nepřeruší, pozdní omluva nebo absence ji vrátí na nulu.</p><div class="row"><button data-close>Zavřít</button></div>');
}

// ===================== Osobní cíl na sezónu =====================
const vRoce=(r,y)=>String(r.date).startsWith(String(y));
const CILE={
 dochazka:{t:'Docházka na tréninky',j:' %',min:40,max:100,def:80,v:(m,y)=>{const t=treninky().filter(r=>vRoce(r,y));return t.length?Math.round(t.filter(r=>byl(r,m.id)).length/t.length*100):0}},
 zavody:{t:'Odběhnuté závody',j:'',min:1,max:60,def:20,v:(m,y)=>races().filter(r=>ran(r)&&vRoce(r,y)&&lineup(r).includes(m.id)).length},
 serie:{t:'Tréninky v řadě',j:'',min:2,max:60,def:10,v:(m)=>serie(m).best},
 vyzva:{t:'Hodiny v zimní výzvě',j:' h',min:1,max:300,def:20,v:(m,y)=>Math.floor((window.Clenove&&Clenove.zaznamy?Clenove.zaznamy():[]).filter(x=>x.clen===m.id&&String(x.datum).startsWith(String(y))).reduce((a,x)=>a+(+x.minuty||0),0)/60)}
};
const cilRok=()=>{const y=+today.slice(0,4);return +today.slice(5,7)>=11?y+1:y};
const cilText=c=>c.typ==='vlastni'?c.text:CILE[c.typ].t+': '+c.cil+CILE[c.typ].j;
const cilStav=c=>{if(c.typ==='vlastni')return {ok:!!c.hotovo,pct:c.hotovo?100:0,t:c.hotovo?'splněno':'zatím ne'};const k=CILE[c.typ],v=k.v(clen(c.clen),c.rok);return {ok:v>=c.cil,pct:Math.min(100,Math.round(v/c.cil*100)),t:v+k.j+' z '+c.cil+k.j}};
function cil(me){
 if(!S.n)return '';
 const y=cilRok(),c=S.cile.find(x=>x.clen===me&&x.rok===y),pr=S.cile.find(x=>x.clen===me&&x.rok===y-1),R=c=>{const s=cilStav(c);return '<p><b>'+esc(cilText(c))+'</b></p>'+(c.typ==='vlastni'?'':'<div class="bar"><i style="width:'+Math.max(2,s.pct)+'%'+(s.ok?';background:var(--green)':'')+'"></i></div>')+'<p class="small mut">'+(s.ok?'✅ Splněno'+(c.typ==='vlastni'?'':', '+s.t):'Zatím '+s.t)+'</p>'};
 return '<section class="card" id="np-cil"><h2>🎯 Můj cíl na '+y+'</h2>'+(c?R(c)+'<div class="row">'+(c.typ==='vlastni'&&!c.hotovo?'<button class="small pri" data-np="cilhotovo">Splnil jsem ho</button>':'')+'<button class="small" data-np="cil">Změnit</button><button class="small" data-np="cile">Cíle týmu</button></div>':'<p class="mut">'+(Nahled.on?'Zatím žádný nemá, nebo si ho nechal jen pro sebe.':'Zatím žádný nemáš. Dej si jeden, web ti sám počítá, jak jsi daleko.')+'</p><div class="row"><button class="small pri" data-np="cil">Dát si cíl</button><button class="small" data-np="cile">Cíle týmu</button></div>')+
  (pr?'<div class="np-lon"><span class="small mut">Cíl na '+pr.rok+' jak dopadl</span>'+R(pr)+'</div>':'')+'</section>';
}
function cilForm(){
 const me=ja(),y=cilRok(),c=S.cile.find(x=>x.clen===me&&x.rok===y)||{typ:'dochazka',cil:80,tym:true};
 otevri('<h2>🎯 Můj cíl na '+y+'</h2><form id="npcil" class="xform"><label class="full">Co chceš dokázat<select name="typ">'+opt([...Object.entries(CILE).map(([k,v])=>[k,v.t]),['vlastni','Vlastní cíl']],c.typ)+'</select></label><label data-npc>Kolik<input type="number" name="cil" inputmode="numeric" value="'+esc(c.cil||80)+'"></label><label class="full" data-npt hidden>Napiš ho svými slovy<input name="text" maxlength="80" autocomplete="off" placeholder="např. Dát koš do kádě pod 5 s" value="'+esc(c.text||'')+'"></label><label class="full chk"><input type="checkbox" name="tym"'+(c.tym?' checked':'')+'> Ukázat ho i týmu</label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="npe" class="small full" role="alert"></p></form>');
 const f=$('#npcil'),p=prvni=>{const k=CILE[f.typ.value];f.querySelector('[data-npc]').hidden=!k;f.querySelector('[data-npt]').hidden=!!k;if(k){f.cil.min=k.min;f.cil.max=k.max;if(!prvni)f.cil.value=k.def}};p(true);f.typ.onchange=()=>p();
 f.onsubmit=e=>{e.preventDefault();e.stopPropagation();const k=CILE[f.typ.value],v=Math.round(+f.cil.value),t=f.text.value.trim();
  if(k&&!(v>=k.min&&v<=k.max)){$('#npe').textContent='Zadej číslo od '+k.min+' do '+k.max+'.';return}if(!k&&t.length<3){$('#npe').textContent='Napiš, co chceš dokázat.';return}
  cilUloz({clen:me,rok:y,typ:f.typ.value,cil:k?v:null,text:k?'':t,hotovo:false,tym:f.tym.checked},f)};
}
async function cilUloz(o,f){
 const b=f&&f.querySelector('.pri');if(b)b.disabled=true;const {error}=await sb.from('osobni_cile').upsert(o,{onConflict:'clen,rok'}).then(x=>x,e=>({error:e}));
 if(error){if(b){b.disabled=false;$('#npe').textContent='Neuložilo se to. Zkontroluj signál a zkus to znovu.'}return}if(f)D().close();await znovu();
}
function cileTymu(){
 const y=cilRok(),l=S.cile.filter(c=>c.rok===y&&c.tym&&clen(c.clen));
 otevri('<h2>🎯 Cíle týmu na '+y+'</h2>'+(l.length?l.map(c=>{const s=cilStav(c);return '<div class="pk-row"><div><b>'+esc(jm(clen(c.clen)))+'</b><br><span class="small">'+esc(cilText(c))+'</span></div><span class="small '+(s.ok?'pk-ok-t':'mut')+'">'+(s.ok?'✅ splněno':s.t)+'</span></div>'}).join(''):'<p class="mut">Zatím nikdo žádný neukázal.</p>')+'<div class="row"><button data-close>Zavřít</button></div>');
}

// ===================== Hodnocení tréninku (anonymně) =====================
const MIN_HLASU=3;
const kHod=me=>me&&S.n&&!Nahled.on?treninky().filter(r=>zaDni(r.date)>=-7&&zacala(r)&&byl(r,me)&&!(S.hod[r.id]||{}).ja):[];
const hvezdy=n=>'<span class="np-hv" role="img" aria-label="'+cz(n,1)+' z 5">'+[1,2,3,4,5].map(i=>'<i class="'+(n>=i-.25?'on':n>=i-.75?'pul':'')+'">★</i>').join('')+'</span>';
const hodn=id=>{chci();const h=S.hod[id];return h?{n:h.n,p:+h.prumer,t:h.texty||[]}:{n:0}};
function hodForm(id,z){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;let v=z;
 otevri('<h2>Jaký byl trénink?</h2><p class="mut small">'+esc(r.name)+' '+dm(r.date)+' Je to anonymní, u hodnocení se neukládá jméno.</p><form id="nph"><div class="np-hb" role="radiogroup" aria-label="Kolik hvězd"></div><label>Co příště zlepšit (nepovinné)<textarea name="p" rows="3" maxlength="200" placeholder="např. víc ostrých útoků, míň čekání"></textarea></label><div class="row"><button class="pri">Odeslat</button><button type="button" data-close>Zrušit</button></div><p id="npe" class="small pk-red" role="alert"></p></form>');
 const b=$('.np-hb'),k=()=>{b.innerHTML=[1,2,3,4,5].map(i=>'<button type="button" role="radio" aria-checked="'+(i===v)+'" class="'+(i<=v?'on':'')+'" data-z="'+i+'" aria-label="'+i+' z 5">★</button>').join('')};k();
 b.onclick=e=>{const x=e.target.closest('[data-z]');if(x){v=+x.dataset.z;k()}};
 $('#nph').onsubmit=async e=>{e.preventDefault();e.stopPropagation();const b=e.target.querySelector('.pri');if(b.disabled)return;b.disabled=true;const {error}=await sb.rpc('ohodnot_trenink',{p_trenink:id,p_hvezdy:v,p_text:e.target.p.value}).then(x=>x,x=>({error:x}));
  if(error&&!/UZ/.test(error.message||'')){b.disabled=false;$('#npe').textContent=/TERMIN/.test(error.message||'')?'Hodnotit jde jen týden po tréninku.':/NEBYL/.test(error.message||'')?'Hodnotit může jen ten, kdo na tréninku byl.':'Neodeslalo se to. Zkontroluj signál a zkus to znovu.';return}D().close();await znovu()};
}
const hodBlok=r=>{
 if(!uvnitr())return '';const h=hodn(r.id);if(!h.n)return '';
 if(h.n<MIN_HLASU)return '<h3>Co na to tým</h3><p class="mut small">'+kus(h.n,'Zatím hlasoval 1 člověk','Zatím hlasovali '+h.n+' lidi','Zatím hlasovalo '+h.n+' lidí')+'. Výsledek se ukáže od '+MIN_HLASU+' hlasů, aby zůstal anonymní.</p>';
 return '<h3>Co na to tým</h3><p class="np-hr">'+hvezdy(h.p)+' <b>'+cz(h.p,1)+'</b> <span class="mut small">z '+h.n+' hlasů</span></p>'+(h.t.length?'<ul class="np-po">'+h.t.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'');
};
const hodRadek=r=>{if(!uvnitr())return '';const h=hodn(r.id);return h.n>=MIN_HLASU?' · tým '+cz(h.p,1)+' z 5':''};

// ===================== Výzva k fotkám po závodě =====================
const poZavode=()=>races().filter(r=>ran(r)&&zaDni(r.date)<=0&&zaDni(r.date)>=-3).pop();
const FOTNE='sdh-fotne',nemam=()=>{try{return JSON.parse(localStorage.getItem(FOTNE))||[]}catch{return []}};
const poslal=(me,id)=>nemam().includes(id)||!window.Clenove||Clenove.cekaFotka(id,me)||data.galerie.some(g=>g.zavod===id&&g.autor===me);
const kFotkam=me=>{const r=me&&poZavode();return r&&lineup(r).includes(me)&&!poslal(me,r.id)?r:null};
const fotkyVyzva=()=>{const f=kFotkam(ja());return f?'<button type="button" class="tipcta np-fv" data-fot-posli data-fot-z="'+esc(f.id)+'"><span>📷 Pošli fotky ze závodu '+esc(f.name)+'</span><span>→</span></button>':''};
// položky do „Co máš vyřídit“ v Můj přehled
function vyrid(me){
 const o=[];for(const r of kHod(me))o.push(['🏋️ Jaký byl trénink '+dm(r.date)+'?','Anonymně, zabere to chvilku.','<div class="np-hm">'+[1,2,3,4,5].map(i=>'<button data-np="hod" data-id="'+esc(r.id)+'" data-z="'+i+'" aria-label="'+i+' z 5">★</button>').join('')+'</div>']);
 const f=kFotkam(me);if(f)o.push(['📷 Máš fotky ze závodu '+esc(f.name)+'?','Po schválení se ukážou u závodu i v galerii.','<button class="small pri" data-fot-posli data-fot-z="'+esc(f.id)+'">Poslat</button><button class="small" data-np="fotne" data-id="'+esc(f.id)+'">Nemám</button>']);
 return o;
}
const pocet=me=>({hodnoceni:kHod(me).length,fotky:kFotkam(me)?1:0});

// ===================== Statistika jako obrázek do stories =====================
const txt=el=>{const c=el.cloneNode(true);c.querySelectorAll('.mut,small,svg,button.small,title,[aria-hidden=true]').forEach(x=>{if(x!==c)x.remove()});c.querySelectorAll('br').forEach(x=>x.replaceWith('\n'));return c.textContent.split('\n').map(t=>t.replace(/\s+/g,' ').trim()).filter(Boolean)[0]||''};
const male=el=>{const s=el.querySelector('small,.small.mut');return s?s.textContent.replace(/\s+/g,' ').trim():''};
function vytahni(root){
 const o=[];(function jdi(el){
  for(const c of el.children){
   if(c.matches('button.small,select,input,.row,.legend,h2,h3,.np-st,.mut.small,.np-jen,script,style'))continue;
   if(c.matches('.tiles,.dngrid,.lrhead,.grid2')){const l=[...c.children].filter(x=>x.tagName!=='I').map(x=>({l:txt(x.querySelector('span,.mut')||x),v:txt(x.querySelector('b')||x),s:male(x)})).filter(x=>x.v&&x.l!==x.v);if(l.length&&!c.querySelector('.vs'))o.push({k:'dl',l:l.slice(0,6)});continue}
   if(c.matches('.fx-podium')){const l=['p1','p2','p3'].map(p=>c.querySelector('.'+p)).filter(Boolean).map(x=>({v:txt(x.querySelector('.fx-who span')||x),s:(x.querySelector('.fx-who small')||x).innerHTML.replace(/<br>/g,' ').replace(/<[^>]+>/g,'').trim()}));if(l.length)o.push({k:'st',l});continue}
   if(c.matches('.fx-bars')){o.push({k:'pr',l:[...c.children].map(x=>({l:txt(x.children[0]),w:parseFloat(x.querySelector('i')?.style.width)||0,c:x.querySelector('i')?.style.background||'',v:txt(x.lastElementChild)}))});continue}
   if(c.tagName==='svg'&&c.viewBox.baseVal.width>200){o.push({k:'gr',el:c});continue}
   if(c.matches('table')){let r=[...c.rows].map(t=>[...t.cells].map(txt));if(r.length>1&&r[0].length>2&&r.slice(1).every(x=>/^\d+\.$/.test(x[0])))r=r.map((x,i)=>[i?x[0]+' '+x[1]:x[1],...x.slice(2)]);if(r.length>1)o.push({k:'tb',h:r[0],l:r.slice(1)});continue}
   if(c.matches('.fx-what')){o.push({k:'tx',t:c.textContent.replace(/Co tu vidím\?|Co je Impact\?/,'').replace(/[^.!?]*([Tt]’ukni|[Ťť]ukni|[Kk]likni)[^.!?]*[.!?]/g,'').replace(/[^.!?]*filtru[^.!?]*[.!?]/g,'').replace(/\s+/g,' ').trim()});continue}
   jdi(c)}
 })(root);return o;
}
// graf z webu překreslený do obrázku vždycky v tmavých barvách
async function svgObr(el){
 const R=document.documentElement,th=R.dataset.theme;R.dataset.theme='dark';const k=el.cloneNode(true),A=[el,...el.querySelectorAll('*')],B=[k,...k.querySelectorAll('*')];
 A.forEach((a,i)=>{const s=getComputedStyle(a),b=B[i];b.removeAttribute('class');for(const p of ['fill','stroke','stroke-width','stroke-dasharray','font-size','text-anchor'])if(!(p==='stroke-dasharray'&&/^1px|^1$/.test(s.getPropertyValue(p))))b.style.setProperty(p,s.getPropertyValue(p));b.style.animation='none';b.removeAttribute('pathLength');b.style.fontFamily='system-ui,sans-serif';if(a.tagName==='text')b.style.fontSize=parseFloat(s.fontSize)*Math.max(1,el.viewBox.baseVal.width/380)+'px'});R.dataset.theme=th;
 const v=el.viewBox.baseVal;k.setAttribute('width',v.width*3);k.setAttribute('height',v.height*3);k.setAttribute('xmlns','http://www.w3.org/2000/svg');k.querySelectorAll('title').forEach(x=>x.remove());
 const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(k));await im.decode();return {im,p:v.height/v.width};
}
let erbO=null;const erb=()=>erbO||(erbO=new Promise(k=>{const i=new Image();i.onload=()=>k(i);i.onerror=()=>k(null);i.src='obrazky/erb.png'}));
async function kresliStory(nadpis,pod,bloky){
 const W=1080,H=1920,M=84,Y='#facc15',B='#f4f3ec',S='#a3a698',FF='"Barlow Condensed","Arial Narrow",system-ui,sans-serif',c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 try{await document.fonts.load('800 60px "Barlow Condensed"')}catch{}
 const t=(s,x,y,px,col,w=800,al='left',max=W-2*M)=>{g.font=w+' '+px+'px '+FF;g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y,max)},box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill()};
 const lam=(s,px,w,max)=>{g.font=w+' '+px+'px '+FF;const o=[];let r='';for(const x of s.split(' ')){if(r&&g.measureText(r+' '+x).width>max){o.push(r);r=x}else r=r?r+' '+x:x}if(r)o.push(r);return o};
 const l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'#24261f');l.addColorStop(1,'#0d0e0c');g.fillStyle=l;g.fillRect(0,0,W,H);
 const z=g.createRadialGradient(W*.9,H*.08,0,W*.9,H*.08,900);z.addColorStop(0,'#facc1540');z.addColorStop(1,'#facc1500');g.fillStyle=z;g.fillRect(0,0,W,H);
 const e=await erb();let lx=M;if(e){const h=120,w=e.width*h/e.height;g.drawImage(e,M,236,w,h);lx=M+w+28}
 t('SDH KRÁSNÁ',lx,300,74,Y);t('POŽÁRNÍ SPORT',lx,346,36,'#d9dde0',600);
 let y=500;for(const r of lam(nadpis,112,800,W-2*M).slice(0,2)){t(r,M,y,112,'#fff');y+=106}
 t(pod,M,y-34,44,'#d9dde0',600);y+=26;const dno=1700,V=[];
 // co se vejde; grafy a dlaždice mají přednost, tabulka se zkrátí
 for(const b of bloky){
  if(b.k==='gr'){try{const s=await svgObr(b.el),h=(W-2*M)*s.p;V.push([h+30,y=>g.drawImage(s.im,M,y,W-2*M,h)])}catch{}}
  else if(b.k==='dl'){const n=b.l.length;if(n<3&&bloky.every(x=>x===b||x.k==='tx')){V.push([n*300+8,y=>b.l.forEach((x,i)=>{const Yy=y+i*300;box(M,Yy,W-2*M,272,28,i?'rgba(255,255,255,.09)':'rgba(250,204,21,.14)');t(x.l.toUpperCase(),M+36,Yy+62,42,S,600);t(x.v,M+36,Yy+190,150,B);if(x.s)t(x.s,M+36,Yy+240,38,S,600)})]);continue}
   const sl=n===1?1:n===3?3:2,ra=Math.ceil(n/sl),w=(W-2*M-(sl-1)*22)/sl;V.push([ra*188+8,y=>b.l.forEach((x,i)=>{const X=M+(i%sl)*(w+22),Yy=y+Math.floor(i/sl)*188;box(X,Yy,w,166,22,'rgba(255,255,255,.09)');t(x.l.toUpperCase(),X+26,Yy+46,32,S,600,'left',w-52);t(x.v,X+26,Yy+(x.s?106:122),68,B,800,'left',w-52);if(x.s)t(x.s,X+26,Yy+146,30,S,600,'left',w-52)})])}
  else if(b.k==='st'){V.push([430,y=>[[1,0],[0,1],[2,2]].forEach(([k,p])=>{const x=b.l[k];if(!x)return;const w=(W-2*M-40)/3,X=M+p*(w+20),h=[250,190,150][k],T=y+400-h;box(X,T,w,h,[18,18,0,0],k?'rgba(255,255,255,.13)':Y);t(String(k+1),X+w/2,T+h/2+36,110,k?B:'#1a1400',800,'center');t(x.v,X+w/2,T-66,66,B,800,'center',w);t(x.s,X+w/2,T-22,30,S,600,'center',w)})])}
  else if(b.k==='pr'){const l=b.l.slice(0,10);V.push([l.length*92+8,y=>l.forEach((x,i)=>{const Yy=y+i*92;t(x.l,M,Yy+34,38,B,700,'left',620);t(x.v,W-M,Yy+34,40,B,800,'right',300);box(M,Yy+50,W-2*M,18,9,'rgba(255,255,255,.1)');const f=/^(#|rgb)/.test(x.c)?x.c:Y;box(M,Yy+50,Math.max(18,(W-2*M)*x.w/100),18,9,f)})])}
  else if(b.k==='tb'){const sl=b.h.length,n=Math.min(b.l.length,14);V.push([0,(y,mist)=>{const r=Math.min(n,Math.floor((mist-60)/76));if(r<Math.min(n,4))return 0;const w0=sl>1?(W-2*M)*(sl===2?.66:sl===3?.5:.4):W-2*M,w=(W-2*M-w0)/Math.max(1,sl-1);
    b.h.forEach((h,i)=>t(h.toUpperCase(),i?M+w0+i*w:M,y+34,32,S,600,i?'right':'left',i?w-12:w0-12));b.l.slice(0,r).forEach((q,j)=>{const Yy=y+58+j*76;g.fillStyle='rgba(255,255,255,.12)';g.fillRect(M,Yy,W-2*M,2);q.forEach((v,i)=>t(v||'–',i?M+w0+i*w:M,Yy+54,46,i?'#d9dde0':B,i?700:800,i?'right':'left',i?w-12:w0-12))});return 66+r*76},n]) }
  else if(b.k==='tx'&&b.t){V.push([0,(y,mist)=>{const r=lam(b.t,40,600,W-2*M).slice(0,Math.max(0,Math.min(5,Math.floor(mist/52))));r.forEach((s,i)=>t(s,M,y+40+i*52,40,'#d9dde0',600));return r.length*52+30},'tx'])}
 }
 // výška napevno daných částí; když je místo, posune se obsah trochu níž, ať není nalepený nahoře
 const pevna=V.reduce((a,v)=>a+(v[2]==='tx'?170:v[2]?66+Math.min(v[2],8)*76:v[0]+24),0),volno=dno-y-pevna;if(volno>0)y+=Math.min(volno/2.4,190);
 for(const [h,f,typ] of V){if(typ){if(dno-y<(typ==='tx'?52:150))continue;y+=(f(y,dno-y)||0)+24}else{if(y+h>dno+10)continue;f(y);y+=h+24}}
 t('@sdh_krasna',W/2,1782,44,S,700,'center');[[Y,1822,7],['#d9dde0',1829,10],[Y,1839,7]].forEach(([f,yy,h])=>{g.fillStyle=f;g.fillRect(0,yy,W,h)});return c;
}
const filtrTxt=()=>'Sezóna '+(F.y||'všechny roky')+', '+({muzi:'muži',dorost:'dorost','':'muži i dorost'})[F.c]+(F.l?', '+F.l:'');
let stF=null;
async function story(nadpis,bloky,pod){
 const c=await kresliStory(nadpis,pod,bloky),bl=await new Promise(k=>c.toBlob(k,'image/jpeg',.92));stF=new File([bl],'sdh-krasna-'+nadpis.normalize('NFD').replace(/[^\w ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.jpg',{type:'image/jpeg'});
 let sd=false;try{sd=!!navigator.canShare?.({files:[stF]})}catch{}
 otevri('<h2>📸 Do stories</h2><img class="np-si" src="'+c.toDataURL('image/jpeg',.9)+'" alt="Náhled obrázku: '+esc(nadpis)+'"><div class="row">'+(sd?'<button class="pri" data-npst="sdil">📤 Sdílet</button>':'')+'<button '+(sd?'':'class="pri" ')+'data-npst="stah">⬇️ Stáhnout</button><button data-close>Zavřít</button></div><p class="small mut" role="status" id="npstm">'+(sd?'Ve sdílení vyber Instagram a Příběh.':'Na telefonu jde obrázek uložit i podržením prstu.')+'</p>');
}
// co má zůstat v týmu, to tlačítko nemá
const JEN_NAS=['Kniha hříchů podle jmen','Největší absentéři','Docházka na tréninky','Karty závodníků a porovnání','Nejčastější zdržení podle postů'];
function pridejStory(v){
 if(!uvnitr()||page()!=='statistiky')return;
 v.querySelectorAll('details.fold[data-sec]').forEach(d=>{if(d.querySelector('[data-npstory]')||JEN_NAS.includes(d.dataset.sec)||!vytahni(d).length)return;const r=document.createElement('div');r.className='row np-st';r.innerHTML='<button type="button" class="small" data-npstory="sec">📸 Do stories</button>';(d.querySelector('.v-fi')||d).append(r)});
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-npstory]');
 if(b){const el=b.dataset.npstory==='sec'?b.closest('details'):D(),h=el.querySelector('h2'),n=(el.dataset.sec||(window.Ikony?Ikony.text(h):h.textContent)).replace(/[^\p{L}\p{N} .,–-]/gu,'').replace(/\s+/g,' ').trim(),bl=vytahni(el);b.disabled=true;try{await story(n,bl,filtrTxt())}catch(x){console.error(x)}b.disabled=false;return}
 const s=e.target.closest('[data-npst]');if(!s||!stF)return;
 if(s.dataset.npst==='sdil'){try{await navigator.share({files:[stF]})}catch(x){if(x?.name!=='AbortError')$('#npstm').textContent='Sdílení se nepovedlo, obrázek si stáhni.'}}
 else{await save(stF.name,stF);$('#npstm').textContent='Obrázek je stažený. Kdyby nebyl, podrž na něm prst a ulož ho.'}
});

// ----- stránky jen pro členy -----
const dvere=(t,f)=>{
 if(!session)return '<h1>'+t+'</h1><section class="card"><p>Tahle stránka je jen pro přihlášené členy týmu.</p><div class="row"><button class="pri" data-login>🔑 Přihlásit se</button></div></section>';
 if(!window.Pokuty||!Pokuty.state.loaded)return '<h1>'+t+'</h1><p class="mut">Načítám…</p>';
 return f();
};
// ===================== Zkušební sestava =====================
// Odhad je vážená regrese z útoků mužů se zapsanou sestavou: každý člověk má svůj vliv na čas a novější závody mají větší váhu.
const PENAL=.5;let ss=null,mdl=null;
const naPostu=(id,p)=>races().filter(r=>ran(r)&&catOf(r)==='muzi'&&lineup(r).includes(id)&&postV(r,clen(id))===p).length;
// útoky s velkým zdržením by odhad jen zkreslily, proto se vynechají časy o víc než 5 s horší, než je běžné
const ciste=l=>{const t=l.map(time).sort((a,b)=>a-b),m=t[Math.floor(t.length/2)];return l.filter(r=>time(r)<=m+5)};
function model(){
 const R=ciste(races().filter(r=>ran(r)&&counted(r)&&catOf(r)==='muzi'&&lineup(r).length)).slice(-40),kl=R.length+':'+(R.length?R[R.length-1].id:'');if(mdl&&mdl.kl===kl)return mdl;
 const ids=[...new Set(R.flatMap(lineup))].filter(clen),n=ids.length,w=R.map((_,i)=>Math.pow(.9,R.length-1-i)),W=w.reduce((a,x)=>a+x,0)||1,y=R.map(time),yb=y.reduce((a,v,i)=>a+v*w[i],0)/W;
 const X=R.map(r=>ids.map(i=>lineup(r).includes(i)?1:0)),xb=ids.map((_,j)=>X.reduce((a,r,i)=>a+r[j]*w[i],0)/W),A=ids.map((_,j)=>ids.map((_,k)=>X.reduce((a,r,i)=>a+w[i]*(r[j]-xb[j])*(r[k]-xb[k]),0)+(j===k?3:0))),b=ids.map((_,j)=>X.reduce((a,r,i)=>a+w[i]*(r[j]-xb[j])*(y[i]-yb),0));
 for(let i=0;i<n;i++){const p=A[i][i];for(let j=i+1;j<n;j++){const f=A[j][i]/p;for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}}
 const B=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=b[i];for(let k=i+1;k<n;k++)s-=A[i][k]*B[k];B[i]=s/A[i][i]}
 const od=l=>yb+ids.reduce((a,id,j)=>a+B[j]*((l.includes(id)?1:0)-xb[j]),0),sd=Math.sqrt(R.reduce((a,r,i)=>a+w[i]*(y[i]-od(lineup(r)))**2,0)/W);
 return mdl={kl,n:R.length,od,sd};
}
const bezna=()=>Object.fromEntries(POSTS.map(p=>[p,(data.tym.find(m=>m.role===p&&!zalozni(m))||{}).id||'']));
const odhadS=s=>{const M=model(),l=Object.values(s).filter(Boolean);return M.od(l)+Object.entries(s).filter(([p,id])=>id&&!naPostu(id,p)).length*PENAL};
function nejrychlejsi(){
 const K=POSTS.map(p=>data.tym.filter(m=>m.role===p||naPostu(m.id,p)>0).map(m=>m.id));let b=null;
 (function jdi(i,s,u){if(i===7){const o=odhadS(s);if(!b||o<b.o-1e-9)b={o,s:{...s}};return}for(const id of K[i])if(!u.has(id)){u.add(id);jdi(i+1,{...s,[POSTS[i]]:id},u);u.delete(id)}})(0,{},new Set());return b?b.s:bezna();
}
function sestavovac(){return dvere('🧩 Zkušební sestava',()=>{
 if(!ss)ss=bezna();const M=model();if(M.n<8)return '<h1>🧩 Zkušební sestava</h1><section class="card"><p class="mut">Odhad půjde spočítat, až bude zapsaných aspoň 8 útoků se sestavou.</p></section>';
 const plna=POSTS.every(p=>ss[p]),o=plna?odhadS(ss):null,z=odhadS(bezna()),d=plna?o-z:0,stej=POSTS.every(p=>ss[p]===bezna()[p]);
 return '<h1>🧩 Zkušební sestava</h1><p class="mut">Přeházej lidi na postech a web odhadne, kolik byste zaběhli.</p><section class="card np-ss"><div class="np-od"><span class="lbl">Odhad času</span><b>'+(plna?cz(o,1)+' s':'–')+'</b><span class="small">'+(!plna?'Nejdřív obsaď všechny posty.':stej?'Tohle je vaše běžná sestava.':Math.abs(d)<.05?'Stejně rychlé jako běžná sestava.':'O <b class="'+(d>0?'pk-red':'pk-ok-t')+'">'+cz(Math.abs(d),1)+' s '+(d>0?'pomalejší':'rychlejší')+'</b> než běžná sestava.')+'</span></div>'+
  POSTS.map(p=>{const id=ss[p],n=id?naPostu(id,p):0;return '<label class="np-sl"><span>'+p+'</span><select data-npss="'+p+'">'+opt([['','– vyber –'],...data.tym.slice().sort((a,b)=>zalozni(a)-zalozni(b)||String(a.name).localeCompare(String(b.name),'cs')).map(m=>[m.id,m.name])],id)+'</select><small class="'+(id&&!n?'np-poz':'mut')+'">'+(!id?'':n?'na tomhle postu '+n+'×':'na tomhle postu zatím nikdy, web přičítá půl sekundy')+'</small></label>'}).join('')+
  '<div class="row"><button class="small" data-npsb="bezna">Běžná sestava</button><button class="small" data-npsb="nej">Nejrychlejší podle webu</button></div></section>'+
  '<p class="mut small">Počítá se z '+M.n+' útoků mužů bez velkého zdržení, novější mají větší váhu. Skutečný čas se od odhadu obvykle liší o '+cz(M.sd,1)+' s, takže to ber jako vodítko. U lidí, kteří skoro vždycky běhají spolu, web nepozná, čí je to zásluha.</p>'})}
document.addEventListener('change',e=>{const s=e.target.closest('[data-npss]');if(!s)return;const p=s.dataset.npss,st=ss[p],jinde=POSTS.find(q=>q!==p&&s.value&&ss[q]===s.value);ss[p]=s.value;if(jinde)ss[jinde]=st;s.blur();render()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-npsb]');if(b){ss=b.dataset.npsb==='nej'?nejrychlejsi():bezna();render()}});

// ===================== Sázky o krásňáky =====================
// Kurzy, zůstatky i výsledky počítá databáze (sazky_stav, vsad, zrus_sazku), web je jen ukazuje.
const kr=n=>tis(n)+'\u00a0'+kus(Math.abs(Math.round(n)),'krásňák','krásňáky','krásňáků');
const TRHY={platny:['Bude útok platný?',[['ano','Platný'],['ne','NP']]],cas:['Jaký bude čas?',[['a','Pod 17 s'],['b','17 až 20 s'],['c','Přes 20 s nebo NP']]],bedna:['Budete na bedně?',[['ano','Ano'],['ne','Ne']]],osobak:['Padne osobák?',[['ano','Ano'],['ne','Ne']]],proud:['Který proud bude rychlejší?',[['l','Levý'],['p','Pravý']]]};
const zisk=s=>(s.stav==='vyhra'?Math.round(s.vklad*s.kurz):0)-s.vklad,konto=id=>S.saz.zaklad+S.saz.sazky.filter(s=>s.clen===id).reduce((a,s)=>a+zisk(s),0);
const volbaT=s=>(TRHY[s.trh][1].find(x=>x[0]===s.volba)||['',''])[1],kurzV=(t,v)=>+S.saz.kurzy[t+'|'+v];
function sazky(){return dvere('🎲 Sázky o krásňáky',()=>{
 const H='<h1>🎲 Sázky o krásňáky</h1><p class="mut">Krásňáky jsou jen na hraní. Nedají se koupit, vybrat ani vyměnit za pokuty.</p>',me=ja();
 if(!me)return H+'<section class="card"><p>Tvůj účet není propojený s členem týmu, proto tu nemůžeš sázet.</p></section>';
 if(!S.saz){chciSaz();return H+(S.se?'<p class="pk-msg" role="alert">'+esc(S.se)+'</p>':'<p class="mut">Načítám…</p>')}
 const A=S.saz.sazky,r=data.zavody.find(x=>x.id===S.saz.dalsi),moje=A.filter(s=>s.clen===me),na=r?moje.filter(s=>s.zavod===r.id):[],l=lidi().map(m=>({m,k:konto(m.id),n:A.filter(s=>s.clen===m.id).length})).sort((a,b)=>b.k-a.k),i=l.findIndex(x=>x.m.id===me);
 const pr=[...new Set(moje.filter(s=>s.stav!=='ceka').map(s=>s.zavod))].map(id=>data.zavody.find(x=>x.id===id)).filter(z=>z&&zaDni(z.date)>=-7).sort(byDate).pop(),hot=pr?moje.filter(s=>s.zavod===pr.id):[],z=hot.reduce((a,s)=>a+zisk(s),0);
 return H+'<section class="card np-kon"><div><span class="lbl">Máš</span><b>'+kr(konto(me))+'</b></div>'+(i>=0?'<div><span class="lbl">Pořadí</span><b>'+(i+1)+'. z '+l.length+'</b></div>':'')+'</section>'+
 (pr?'<section class="card"><h2>Jak dopadl závod '+esc(pr.name)+'</h2>'+hot.map(s=>{const v=zisk(s);return '<div class="pk-row"><div>'+TRHY[s.trh][0]+'<br><span class="small mut">'+volbaT(s)+', vklad '+s.vklad+', kurz '+cz(s.kurz)+'</span></div><b class="'+(v>0?'pk-ok-t':'pk-red')+'">'+(v>0?'+':'−')+tis(Math.abs(v))+'</b></div>'}).join('')+'<p><b>Celkem '+(z>=0?'+':'−')+kr(Math.abs(z))+'</b></p></section>':'')+
 (r?'<section class="card"><h2>'+esc(r.name)+' <span class="mut small">'+dm(r.date)+'</span></h2><p class="mut small">Sází se do začátku soutěže'+(/^\d/.test(r.start||'')?' v '+esc(r.start):'')+'. Kurzy počítá web z vašich posledních 25 závodů.</p>'+Object.entries(TRHY).map(([t,[n,V]])=>{const s=na.find(x=>x.trh===t);return '<div class="np-tr"><p><b>'+n+'</b></p>'+(s?'<div class="pk-row"><span>'+volbaT(s)+', vklad <b>'+tis(s.vklad)+'</b>, výhra '+tis(Math.round(s.vklad*s.kurz))+'</span><button class="small" data-npzr="'+esc(s.id)+'">Zrušit</button></div>':'<div class="np-ku" style="--n:'+V.length+'">'+V.map(([v,x])=>'<button type="button" data-nps="'+t+'|'+v+'"><span>'+x+'</span><b>'+cz(kurzV(t,v))+'</b></button>').join('')+'</div>')+'</div>'}).join('')+'<p class="small pk-red" id="nps-m" role="alert"></p></section>':'<section class="card"><p class="mut">V kalendáři není žádný závod, na který by šlo vsadit.</p></section>')+
 '<section class="card"><h2>🏆 Pořadí</h2><div class="np-zeb">'+l.map((x,i)=>'<div class="np-zr'+(x.m.id===me?' ja':'')+'"><b>'+(i+1)+'.</b><span><b>'+esc(jm(x.m))+'</b></span><span class="mut small">'+x.n+' '+kus(x.n,'sázka','sázky','sázek')+'</span><b>'+tis(x.k)+'</b></div>').join('')+'</div><p class="mut small">Každý začíná s '+tis(1000)+'. V pondělí dostane každý 50 navíc, ať nikdo nezůstane na nule.</p></section>'})}
const SCHYBA=m=>/ZAVRENO/.test(m)?'Na tenhle závod už se nesází.':/UZ/.test(m)?'Na tohle už jsi vsadil.':/MALO/.test(m)?'Tolik krásňáků nemáš.':'Neuložilo se to. Zkontroluj signál a zkus to znovu.';
function sazForm(t,v){
 const r=data.zavody.find(x=>x.id===S.saz.dalsi),k=konto(ja()),ku=kurzV(t,v),[n,V]=TRHY[t];if(!r)return;
 otevri('<h2>'+n+'</h2><p><b>'+V.find(x=>x[0]===v)[1]+'</b>, kurz '+cz(ku)+'</p><form id="npsf" novalidate><label>Kolik krásňáků vsadíš<input type="number" name="c" inputmode="numeric" min="10" max="'+k+'" step="1" value="'+Math.min(100,k)+'"></label><div class="row np-ch">'+[20,50,100,200].filter(x=>x<k).map(x=>'<button type="button" class="small" data-v="'+x+'">'+x+'</button>').join('')+'<button type="button" class="small" data-v="'+k+'">Všechno</button></div><p id="npv"></p><div class="row"><button class="pri">Vsadit</button><button type="button" data-close>Zrušit</button></div><p id="npe" class="small pk-red" role="alert"></p></form>');
 const f=$('#npsf'),p=()=>{const x=Math.round(+f.c.value)||0;$('#npv').innerHTML='Když to vyjde, dostaneš <b>'+kr(x*ku)+'</b>. Máš '+tis(k)+'.'};p();f.oninput=p;f.onclick=e=>{const b=e.target.closest('[data-v]');if(b){f.c.value=b.dataset.v;p()}};
 f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();const x=Math.round(+f.c.value),b=f.querySelector('.pri');if(b.disabled)return;if(!(x>=10&&x<=k)){$('#npe').textContent=k<10?'Na sázku už nemáš dost.':'Vsadit jde od 10 do '+tis(k)+'.';return}
  b.disabled=true;const {error}=await sb.rpc('vsad',{p_zavod:r.id,p_trh:t,p_volba:v,p_vklad:x}).then(x=>x,x=>({error:x}));if(error){b.disabled=false;$('#npe').textContent=SCHYBA(error.message||'');return}D().close();await stahniSaz();render()};
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-nps]'),z=e.target.closest('[data-npzr]');if(b){const [t,v]=b.dataset.nps.split('|');sazForm(t,v)}
 else if(z){z.disabled=true;const {error}=await sb.rpc('zrus_sazku',{p_id:z.dataset.npzr}).then(x=>x,x=>({error:x}));await stahniSaz();render();if(error)$('#nps-m')&&($('#nps-m').textContent=SCHYBA(error.message||''))}
});

// ===================== po vykreslení stránky =====================
function po(v){
 if(uvnitr()&&page()==='tym')document.querySelectorAll('article.card[id^="clen-"]').forEach(a=>{if(a.querySelector('.np-tl'))return;const m=clen(a.id.slice(5));if(!m||zalozni(m))return;const s=stupen(body(m).b),q=serie(m),p=document.createElement('p');p.className='np-tl small';p.innerHTML='<b>Level '+s.n+'</b> '+s.t+(q.ted>1?' · 🔥 '+vRade(q.ted):'');const r=a.querySelector('.fx-kv,.fx-kv3,table,.scroll');r?r.before(p):a.append(p)});
 pridejStory(v);
}
new MutationObserver(()=>{const d=D();if(d.open&&uvnitr())requestAnimationFrame(()=>{if(d.querySelector('.fx-ch,.fx-podium,.fx-bars')&&!d.querySelector('[data-detail],[data-npstory],form'))d.querySelector('.row:last-child')?.insertAdjacentHTML('afterbegin','<button type="button" data-npstory="dlg">📸 Do stories</button>')})}).observe(D(),{childList:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-np]');if(!b)return;const k=b.dataset.np,id=b.dataset.id;
 if(k==='levely')levely();else if(k==='cil')cilForm();else if(k==='cile')cileTymu();else if(k==='cilhotovo'){const c=S.cile.find(x=>x.clen===ja()&&x.rok===cilRok());if(c){b.disabled=true;const {created_at,...o}=c;cilUloz({...o,hotovo:true})}}
 else if(k==='hod')hodForm(id,+b.dataset.z);else if(k==='fotne'){try{localStorage.setItem(FOTNE,JSON.stringify([...nemam().slice(-20),id]))}catch{}render()}
});
window.Tymove={karta,cil,vyrid,pocet,hodBlok,hodRadek,fotkyVyzva,nejede,sestavovac,sazky,po,obnov,reset};
})();
