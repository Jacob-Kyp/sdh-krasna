// ---------- Den závodu, Kam jsme dojeli, fotky u závodu a vysvětlivky pro návštěvníky ----------
(()=>{
'use strict';
const D=()=>$('#dlg'),otevri=h=>{D().innerHTML=h;D().removeAttribute('data-den');if(!D().open)D().showModal();D().scrollTop=0};
const ja=()=>(!asVisitor&&session&&window.Pokuty&&Pokuty.state.me)||null;
const adm=()=>!!canWrite&&!asVisitor;
const uvnitr=()=>!!session&&!asVisitor;                       // přihlášený člen nebo správce
const tis=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');

// ===================== Den závodu: Dashboard se ráno sám přepne =====================
let zbytek=false;
const dnesni=()=>data.zavody.filter(r=>r.date===today&&!training(r)&&!ran(r)).sort(byDate)[0];
const hhmm=m=>{m=((m%1440)+1440)%1440;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const minut=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
function plan(r){
 const st=minut(startKey(r)),s=r.sraz||{};if(st==null)return {st:null,sraz:minut(s.cas),misto:s.misto||'u hasičárny'};
 const cesta=Math.max(10,Math.round((+r.km>0?+r.km/2:20)/50*60/5)*5),prijezd=st-45,sraz=minut(s.cas)??Math.floor((prijezd-cesta-10)/5)*5;
 return {st,cesta,sraz,prijezd:sraz+10+cesta,misto:s.misto||'u hasičárny',odhad:!s.cas};
}
function denZavodu(){
 const r=dnesni();if(!r)return '';if(typeof loadWx==='function')loadWx(r);
 const od=(/\d{1,2}:\d{2}/.exec(window.Doplnky?Doplnky.live(r):'')||[])[0]||'';
 const me=ja(),p=plan(r),c=coordsOf(r),q=c?c.join(','):encodeURIComponent(r.name);
 const jede=id=>attendees(r).includes(id),ne=id=>!!window.Tymove&&Tymove.nejede(r.id).includes(id);
 const post=x=>data.tym.filter(m=>postV(r,m)===x&&jede(m.id)).sort((a,b)=>zalozni(a)-zalozni(b))[0];
 const radky=POSTS.map(x=>{const m=post(x);return '<div class="np-sr"><span>'+x+'</span><b'+(m||!uvnitr()?'':' class="pk-red"')+'>'+(m?esc(m.name):uvnitr()?'volno':'–')+'</b></div>'}).join('');
 const nahr=data.tym.filter(m=>jede(m.id)&&!POSTS.some(x=>post(x)===m)),nejede=uvnitr()?data.tym.filter(m=>!zalozni(m)&&ne(m.id)):[];
 const T=(t,n,x)=>'<li><b>'+t+'</b><span>'+n+(x?'<small class="mut">'+x+'</small>':'')+'</span></li>';
 return '<div class="np-den"><p class="lbl">Dnes závodíme</p><h1>'+esc(r.name)+'</h1><p class="mut">'+esc(leagueLabel(r)||'Pohárová soutěž')+(r.cat==='dorost'?', dorost':', muži')+'</p>'+
  (p.st!=null?cdRow(r).replace('class="cdrow"','class="cdrow np-cd"')+'<p class="small mut np-cdt">do startu soutěže</p>':'')+
  '<a class="btn pri np-nav" href="https://mapy.cz/zakladni?q='+q+'" target="_blank" rel="noopener">📍 Navigovat na závod</a>'+
  (me&&!lineup(r).length&&!jede(me)&&!ne(me)&&window.Sekce?Sekce.dash():'')+
  '<div class="np-dg"><section class="card"><h2>Kdy a kde</h2><ol class="np-cas">'+(p.sraz!=null?T(hhmm(p.sraz),'Sraz '+esc(p.misto),p.odhad?'spočítané z cesty, správce to může přepsat':''):'')+(p.prijezd!=null?T(hhmm(p.prijezd),'Jsme na místě','cesta asi '+p.cesta+' minut'):'')+(p.st!=null?T(hhmm(p.st),'Start soutěže'):'')+(od?T(od,'Poběžíme','jen odhad'):'')+'</ol>'+(typeof wxLine==='function'?wxLine(r):'')+(adm()?'<div class="row"><button class="small" data-np="sraz" data-id="'+esc(r.id)+'">✏️ Upravit sraz</button></div>':'')+'</section>'+
  '<section class="card"><h2>Sestava</h2>'+(attendees(r).length?radky:'<p class="mut">Zatím není potvrzená.</p>')+(nahr.length?'<p class="small"><span class="mut">Náhradníci:</span> '+nahr.map(m=>esc(m.name)).join(', ')+'</p>':'')+(nejede.length?'<p class="small"><span class="mut">Nejedou:</span> '+nejede.map(m=>esc(m.name)).join(', ')+'</p>':'')+'</section></div>'+
  (adm()&&window.Doplnky?Doplnky.odhad(r):'')+
  (adm()?'<div class="row"><button class="pri" data-result="'+esc(r.id)+'">📝 Zapsat výsledek</button></div>':'')+
  '<div class="np-zb"><button data-np="zbytek" aria-expanded="'+zbytek+'">'+(zbytek?'Schovat zbytek Dashboardu':'Ukázat zbytek Dashboardu')+'</button></div></div>';
}
function srazForm(id){
 const r=data.zavody.find(x=>x.id===id),p=plan(r);
 otevri('<h2>Sraz na závod</h2><p class="mut small">'+esc(r.name).replace(/\.$/,'')+'. Uvidí ho všichni členové na Dashboardu.</p><form id="nps" class="xform"><label>Čas<input type="time" name="cas" required value="'+(p.sraz!=null?hhmm(p.sraz).padStart(5,'0'):'')+'"></label><label>Kde<input name="misto" maxlength="40" value="'+esc(p.misto)+'"></label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="npe" class="small full pk-red" role="alert"></p></form>');
 $('#nps').onsubmit=async e=>{e.preventDefault();e.stopPropagation();const f=e.target,b=f.querySelector('.pri'),o={...data.zavody.find(x=>x.id===id),sraz:{cas:f.cas.value.replace(/^0/,''),misto:f.misto.value.trim()||'u hasičárny'}};delete o.id;b.disabled=true;
  try{await db.doc('zavody/'+id).set(o);D().close()}catch{b.disabled=false;$('#npe').textContent='Neuložilo se to. Zkus to znovu.'}};
}

// ===================== Kam jsme dojeli =====================
// města na trase a kolik je to k nim z Krásné po silnici (přibližně)
const MESTA=[["Krásná",718,242,0],["Vídeň",668,291,290],["Salcburk",587,305,590],["Mnichov",551,294,735],["Curych",477,320,1050],["Lyon",386,377,1480],["Barcelona",321,531,2120],["Madrid",178,565,2740],["Lisabon",45,624,3365]];
const najeto=()=>sum(data.zavody.filter(r=>r.date<=today),'km');
function kde(km){const C=MESTA,k=Math.min(km,C[C.length-1][3]);let i=0;while(i<C.length-2&&k>=C[i+1][3])i++;const a=C[i],b=C[i+1],t=Math.min(1,(k-a[3])/(b[3]-a[3]));return {i,a,b,t,x:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t,cil:km>=C[C.length-1][3],zb:b[3]-km}}
const DO={'Vídeň':'Vídně','Salcburk':'Salcburku','Mnichov':'Mnichova','Curych':'Curychu','Lyon':'Lyonu','Barcelona':'Barcelony','Madrid':'Madridu','Lisabon':'Lisabonu'};
const ZA={'Vídeň':'Vídní','Salcburk':'Salcburkem','Mnichov':'Mnichovem','Curych':'Curychem','Lyon':'Lyonem','Barcelona':'Barcelonou','Madrid':'Madridem'};
const kdeTxt=()=>{const p=kde(najeto());return p.cil?'jako do Lisabonu':p.i?'jako do '+DO[p.a[0]]:''};
// kresba; obrys Evropy se stáhne, až když je potřeba
function mapaE(){
 if(!window.EVROPA){need('js/evropa.js').then(()=>document.querySelectorAll('[data-ev]').forEach(e=>{e.innerHTML=mapaE()}),()=>{});return ''}
 const C=MESTA,km=najeto(),p=kde(km),uj='M'+C.slice(0,p.i+1).map(c=>c[1]+' '+c[2]).join('L')+'L'+p.x.toFixed(1)+' '+p.y.toFixed(1),cela='M'+C.map(c=>c[1]+' '+c[2]).join('L');
 const LB={'Krásná':[0,-18,'middle'],'Vídeň':[14,12,'start'],'Curych':[0,-18,'middle'],'Lyon':[-18,6,'end'],'Barcelona':[14,26,'start'],'Madrid':[0,36,'middle'],'Lisabon':[14,30,'start']};
 const pop=c=>{const [n,x,y]=c,l=LB[n];return '<circle cx="'+x+'" cy="'+y+'" r="7" class="'+(km>=c[3]?'byl':'')+'"/>'+(l?'<text x="'+(x+l[0])+'" y="'+(y+l[1])+'" text-anchor="'+l[2]+'">'+n+'</text>':'')};
 return '<svg viewBox="0 130 800 540" role="img" aria-label="Mapa Evropy s trasou z Krásné přes Vídeň, Mnichov, Curych, Lyon, Barcelonu a Madrid do Lisabonu. Ujeto '+tis(km)+' km."><path class="zem" d="'+EVROPA.d+'"/><path class="hra" d="'+EVROPA.h+'"/><path class="pl" d="'+cela+'"/><path class="uj" d="'+uj+'"/>'+C.map(pop).join('')+'<g class="my" transform="translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+')"><circle r="17"/><circle r="8"/></g></svg>';
}
function evropa(){
 const km=najeto();if(!km)return '';const p=kde(km);
 return '<section class="card np-ev"><h2>🌍 Kam jsme dojeli</h2><p>Na závody a zpátky jsme najeli <b>'+tis(km)+' km</b>. Kdybychom vyrazili z Krásné pořád na západ, '+(p.cil?'byli bychom až v Lisabonu.':(p.i?'byli bychom už za '+ZA[p.a[0]]:'byli bychom na cestě')+' a do '+DO[p.b[0]]+' zbývá '+tis(p.zb)+' km.')+'</p>'+
  '<div class="np-evm" data-ev>'+mapaE()+'</div>'+
  '<p class="mut small">Vzdálenosti po silnici jsou přibližné. Počítají se závody mužů i dorostu za všechny sezóny.</p></section>';
}

// ===================== Fotky ze závodu v jeho detailu =====================
const fotekU=id=>data.galerie.filter(g=>g.zavod===id&&isImg(g.photo));
const fotkyZavodu=r=>{
 if(!ran(r)||training(r))return '';const l=fotekU(r.id);if(!l.length&&!uvnitr())return '';
 return '<h3>Fotky ze závodu</h3>'+(l.length?'<div class="np-fo">'+l.map(g=>'<button type="button" data-foto="'+esc(g.id)+'" aria-label="Zvětšit fotku'+(g.title?': '+esc(g.title):'')+'"><img src="'+esc(g.photo)+'" alt="'+esc(g.title||'Fotka ze závodu')+'" loading="lazy"></button>').join('')+'</div>':'<p class="mut small">Zatím žádná.</p>')+(ja()?'<div class="row"><button class="small" data-fot-posli data-fot-z="'+esc(r.id)+'">📷 Přidat fotku</button></div>':'');
};


// ===================== Vysvětlivky (jen pro návštěvníky) =====================
const POJMY=[
 [['NP'],'NP','Neplatný pokus. Tým nedoběhl nebo porušil pravidla, takže nemá čas.'],
 [['2B'],'2B','Mezi strojem a rozdělovačem jsou dvě hadice B. Trať je kratší, časy bývají rychlejší.'],
 [['3B'],'3B','Mezi strojem a rozdělovačem jsou tři hadice B. Trať je delší než u 2B.'],
 [['osobák','osobáku','OSOBÁK'],'Osobák','Náš nejlepší čas.'],
 [['Fazóna'],'Fazóna','Kolikrát jsme byli z posledních pěti závodů na bedně, tedy do třetího místa.'],
 [['bedna','bedny','bedně','Bedny'],'Bedna','Stupně vítězů, tedy první až třetí místo.'],
 [['Levý proud','levý proud','LEVÝ PROUD'],'Levý a pravý proud','Dva lidé s proudnicemi, každý stříká na svůj terč. Do výsledku jde čas toho pomalejšího.'],
 [['Rozdělovač','rozdělovač','rozdělovači'],'Rozdělovač','Kus, který rozdělí vodu z jedné hadice do dvou. Říká se tak i tomu, kdo ho obsluhuje.'],
 [['Náběr'],'Náběr','Chvíle, kdy stroj nasaje vodu z kádě.'],
 [['BLHPS'],'BLHPS','Beskydská liga v požárním útoku.'],
 [['MSL'],'MSL','Moravskoslezská liga v požárním útoku.'],
 [['VSP'],'VSP','Východoslezský pohár.'],
 [['Impact'],'Impact','O kolik sekund jsme v průměru rychlejší, když dotyčný běží.'],
 [['Netradiční liga'],'Netradiční liga','Soutěže, kde se neběhá klasický útok. Časy se s ostatními neporovnávají.'],
 [['mezičasy','Mezičasy'],'Mezičasy','Časy uvnitř útoku: kdy byl koš v kádi, kdy šla voda ze stroje a kdy z proudnic.']];
const POJ=new Map(POJMY.flatMap((p,i)=>p[0].map(s=>[s,i])));
const POJ_RE=new RegExp('(?<![\\p{L}\\p{N}])('+[...POJ.keys()].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}])','u');
function vysvetlit(root){
 if(uvnitr()||!root)return;const bylo=new Set([...root.querySelectorAll('.vys')].map(x=>+x.dataset.vys));
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('button,a,summary,select,option,textarea,h1,script,style,svg,[role=button],.vys,.np-dl,[data-chart]')?2:1}),l=[];let n;while((n=w.nextNode()))l.push(n);
 for(const t of l){const m=POJ_RE.exec(t.data);if(!m)continue;const i=POJ.get(m[1]);if(bylo.has(i))continue;bylo.add(i);const zb=t.splitText(m.index);zb.splitText(m[1].length);const s=document.createElement('span');s.className='vys';s.tabIndex=0;s.setAttribute('role','button');s.dataset.vys=i;s.setAttribute('aria-label',m[1]+', co to znamená');zb.replaceWith(s);s.append(zb)}
}
function vysUkaz(i,el){
 let b=$('#vysb');if(!b){b=document.createElement('div');b.id='vysb';b.setAttribute('role','status')}const kam=el.closest('dialog')||document.body;kam.append(b);
 b.innerHTML='<b>'+esc(POJMY[i][1])+'</b> '+esc(POJMY[i][2]);b.hidden=false;const a=el.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight,o=kam===document.body?{left:0,top:0}:kam.getBoundingClientRect(),st=kam===document.body?0:kam.scrollTop;
 b.style.left=Math.max(12,Math.min(innerWidth-w-12,a.left+a.width/2-w/2))-o.left+'px';b.style.top=(a.top-h-10<70?a.bottom+10:a.top-h-10)-o.top+st+'px';
}
const vysSchov=()=>{const b=$('#vysb');if(b)b.hidden=true};
document.addEventListener('click',e=>{const v=e.target.closest&&e.target.closest('[data-vys]');if(v){e.preventDefault();e.stopPropagation();vysUkaz(+v.dataset.vys,v)}else vysSchov()},true);
document.addEventListener('keydown',e=>{const v=e.target.closest&&e.target.closest('[data-vys]');if(v&&(e.key==='Enter'||e.key===' ')){e.preventDefault();vysUkaz(+v.dataset.vys,v)}});
addEventListener('scroll',vysSchov,{passive:true});
const slovnik=()=>otevri('<h2>Co znamenají zkratky</h2><dl class="np-dl">'+POJMY.map(p=>'<dt>'+esc(p[1])+'</dt><dd>'+esc(p[2])+'</dd>').join('')+'</dl><div class="row"><button data-close>Zavřít</button></div>');
const odkazSlovnik=()=>uvnitr()?'':'<p class="small"><button class="fx-link" data-np="slovnik">Co znamená NP, 2B nebo BLHPS?</button></p>';

window.Napady={denZavodu,zbytek:()=>zbytek,dnesni,evropa,kdeTxt,odkazSlovnik,fotkyZavodu,uvnitr,
 po:()=>requestAnimationFrame(()=>{try{const v=$('#view');vysSchov();vysvetlit(v);if(window.Tymove)Tymove.po(v)}catch(e){console.error(e)}})};
new MutationObserver(()=>{if(D().open)requestAnimationFrame(()=>vysvetlit(D()))}).observe(D(),{childList:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-np]');if(!b)return;const k=b.dataset.np;
 if(k==='zbytek'){zbytek=!zbytek;render()}else if(k==='sraz'&&adm())srazForm(b.dataset.id);else if(k==='slovnik')slovnik();
});
})();
