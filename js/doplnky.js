// SDH Krásná – doplňky: odhad, kdy poběžíme · srovnání dvou závodů · návštěvnost webu
/* global data,esc,canWrite,asVisitor,db,sb,today,training,ran,byDate,render,$,see,day,time,result,counted,gap,leagueLabel,lineup,errPosts,foldSec,tile,page,startOf,opt,night */
(()=>{
'use strict';
const admin=()=>!!canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const hm=t=>{const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
const num=v=>{const x=parseFloat(String(v??'').replace(',','.'));return isFinite(x)?x:null};
const cz=(v,n=2)=>v==null?'–':v.toFixed(n).replace('.',',');

/* ========== 1) Kdy poběžíme (pole odhad u závodu: cislo, tempo v minutách, start HH:MM, ted + tedCas = které číslo zrovna běželo) ========== */
function startMs(r){
 const o=r.odhad||{},m=/^(\d{1,2})[:.](\d{2})$/.exec(String(o.start||'').trim());
 if(m)return new Date(r.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00').getTime();
 return /\d{1,2}[:.]\d{2}/.test(String(r.start||''))?startOf(r).getTime():null;
}
function est(r){
 const o=r&&r.odhad;if(!o||ran(r)||training(r))return null;
 const c=+o.cislo,tm=num(o.tempo);if(!(c>0)||!(tm>0))return null;
 const st=startMs(r),ted=+o.ted||0,tc=+o.tedCas||0;let tempo=tm,real=false;
 if(ted>0&&tc){
  // od pátého týmu už věříme skutečnému tempu závodu víc než odhadu
  if(ted>=5&&st&&tc>st){const x=(tc-st)/6e4/(ted-1);if(x>=.5&&x<=20){tempo=x;real=true}}
  if(ted>=c)return {c,ted,tc,tempo,real,at:tc,now:ted===c,done:ted>c};
  return {c,ted,tc,tempo,real,at:tc+(c-ted)*tempo*6e4};
 }
 return st?{c,tempo,real,at:st+(c-1)*tempo*6e4}:null;
}
const round5=t=>Math.round(t/3e5)*3e5;
function when(e){
 if(e.now)return 'Právě běžíme!';if(e.done)return 'Máme odběhnuto, výsledek tu bude za chvíli';
 return e.at<Date.now()-6e4?'Poběžíme každou chvíli':'Poběžíme kolem '+hm(round5(e.at));
}
const info=e=>'startovní číslo '+e.c+(e.ted?' · v '+hm(e.tc)+' běželo číslo '+e.ted:'')+' · '+(e.real?'jde to':'počítáme')+' po '+cz(e.tempo,e.tempo%1?1:0)+' min na tým';
function odhad(r){
 if(!r||training(r)||ran(r)||!see('odhad'))return '';const e=est(r);
 if(!e)return admin()?'<div class="row odh-add"><button type="button" class="small" data-odh="'+esc(r.id)+'">🕐 Odhad, kdy poběžíme</button></div>':'';
 return '<div class="card odh"><div><b>'+esc(when(e))+'</b><span class="mut small">'+esc(info(e))+'. Je to jen odhad.</span></div>'+(admin()?'<button type="button" class="small" data-odh="'+esc(r.id)+'">✏️ Upravit</button>':'')+'</div>';
}
const live=r=>{if(!see('odhad'))return '';const e=est(r);return e?' <span class="mut">·</span> <b>'+esc(when(e))+'</b>':''};
function form(id){
 const r=data.zavody.find(x=>x.id===id);if(!r||!admin())return;const o=r.odhad||{},st=startMs(r),d=$('#dlg'),dnes=r.date===today;
 d.innerHTML='<h2>🕐 Kdy poběžíme</h2><p class="mut">'+esc(r.name)+' · '+day(r.date)+'</p><form id="odf" class="rf">'+
  '<label>Naše startovní číslo<input name="cislo" inputmode="numeric" autocomplete="off" required placeholder="např. 21" value="'+esc(o.cislo||'')+'"></label>'+
  '<label>Minut na jeden tým<input name="tempo" inputmode="decimal" autocomplete="off" required value="'+esc(String(o.tempo||'4').replace('.',','))+'"></label>'+
  '<label>Začátek soutěže<input name="start" type="time" required value="'+esc(st?hm(st).padStart(5,'0'):'')+'"></label>'+
  (dnes?'<label>Právě běží číslo (nepovinné)<input name="ted" inputmode="numeric" autocomplete="off" placeholder="např. 12" value=""></label><p class="mut small full">Když vyplníš číslo, které zrovna běží, odhad se přepočítá podle skutečného tempa.'+(o.ted?' Naposledy: číslo '+esc(o.ted)+' v '+hm(+o.tedCas)+'.':'')+'</p>':'<p class="mut small full">V den závodu sem půjde zapsat, které číslo zrovna běží, a odhad se zpřesní.</p>')+
  '<p class="full odh-v" aria-live="polite"></p><div class="row full"><button class="pri">Uložit</button>'+(r.odhad?'<button type="button" data-odhdel>Zrušit odhad</button>':'')+'<button type="button" data-close>Zavřít</button></div><p id="err" class="full" role="alert"></p></form>';
 if(!d.open)d.showModal();
 const f=$('#odf'),val=()=>{const n={cislo:Math.round(num(f.cislo.value)||0),tempo:num(f.tempo.value)||0,start:f.start.value},t=f.ted?Math.round(num(f.ted.value)||0):0;
  if(t>0){n.ted=t;n.tedCas=Date.now()}else if(o.ted&&dnes){n.ted=o.ted;n.tedCas=o.tedCas}return n};
 const show=()=>{const e=est({...r,odhad:val()});f.querySelector('.odh-v').innerHTML=e?'<b>'+esc(when(e))+'</b>':''};f.oninput=show;show();
 const put=async n=>{const z={...r};delete z.id;if(n)z.odhad=n;else delete z.odhad;const b=f.querySelector('.pri');b.disabled=true;
  try{await db.doc('zavody/'+r.id).set(z);d.close()}catch(er){b.disabled=false;$('#err').textContent=er&&er.expired?er.message:'Uložení se nepovedlo. Zkus to znovu.'}};
 f.onsubmit=e=>{e.preventDefault();const n=val();if(!(n.cislo>0&&n.cislo<1000))return $('#err').textContent='Napiš startovní číslo, třeba 21.';if(!(n.tempo>0&&n.tempo<=30))return $('#err').textContent='Minuty na tým piš jako číslo, třeba 4 nebo 3,5.';put(n)};
 const x=f.querySelector('[data-odhdel]');if(x)x.onclick=()=>put(null);
}

/* ========== 2) Srovnání dvou závodů (Detailní statistiky) ========== */
const C=['',''];
const pool=()=>data.zavody.filter(r=>ran(r)&&!training(r)).sort(byDate).reverse();
function pick(){
 const l=pool(),has=id=>l.some(r=>r.id===id);
 if(!has(C[0]))C[0]=l[0]?l[0].id:'';
 if(!has(C[1])||C[1]===C[0]){const a=l.find(r=>r.id===C[0]),k=(a&&(a.cat||'muzi'))||'muzi',o=l.filter(r=>r.id!==C[0]);C[1]=((o.find(r=>a&&r.name===a.name&&(r.cat||'muzi')===k)||o.find(r=>(r.cat||'muzi')===k)||o[0])||{}).id||''}
 return l;
}
const names=ids=>ids.map(i=>data.tym.find(m=>m.id===i)).filter(Boolean).sort(podlePostu()).map(m=>m.nick||m.name);
function table(){
 const A=data.zavody.find(r=>r.id===C[0]),B=data.zavody.find(r=>r.id===C[1]);if(!A||!B)return '<p class="mut">Ke srovnání jsou potřeba aspoň dva odběhnuté závody.</p>';
 const tA=A.np?null:time(A),tB=B.np?null:time(B),pos=v=>v!=null&&v>0?v:null,n=(r,k)=>pos(num(r[k]));
 const dif=r=>{const l=n(r,'left'),p=n(r,'right');return l!=null&&p!=null&&!r.np?Math.abs(l-p):null},g=r=>typeof gap==='function'?gap(r):null;
 const rows=[],cell=(txt,win)=>'<td class="'+(win?'cmp-w':'')+'">'+txt+'</td>';
 const low=(l,a,b,f,fa,fb)=>{if(a==null&&b==null&&fa==null&&fb==null)return;const w=a!=null&&b!=null&&Math.abs(a-b)>.0005?(a<b?0:1):-1;rows.push('<tr><th scope="row">'+l+'</th>'+cell(fa??(a==null?'–':f(a)),w===0)+cell(fb??(b==null?'–':f(b)),w===1)+'</tr>')};
 const txt=(l,a,b)=>{if(!a&&!b)return;rows.push('<tr><th scope="row">'+l+'</th>'+cell(a||'–')+cell(b||'–')+'</tr>')};
 const s=v=>cz(v)+' s';
 low('Výsledný čas',tA,tB,s,A.np?'NP':tA==null?esc(result(A)):null,B.np?'NP':tB==null?esc(result(B)):null);
 low('Levý proud',n(A,'left'),n(B,'left'),s);low('Pravý proud',n(A,'right'),n(B,'right'),s);low('Rozdíl proudů',dif(A),dif(B),s);
 low('Umístění',n(A,'rank'),n(B,'rank'),v=>v+'.');low('Ztráta na vítěze',g(A),g(B),v=>v<=0?'vítězství':'+'+s(v));
 const SP=[['kos','Koš v kádi'],['voda','Voda ze stroje'],['rozd','Voda na rozdělovači'],['vystrik','Výstřik']];SP.forEach(([k,l])=>low(l,n(A,k),n(B,k),s));
 txt('Liga',esc(leagueLabel(A)||''),esc(leagueLabel(B)||''));txt('Povrch tratě',esc(A.surface||''),esc(B.surface||''));txt('Povrch náběhu',esc(A.surfaceRun||''),esc(B.surfaceRun||''));
 txt('Varianta',esc(A.variant||''),esc(B.variant||''));const dn=r=>{const x=night(r);return x===true?'noční':x===false?'denní':''};txt('Den / noc',dn(A),dn(B));
 const wx=r=>window.Fx&&Fx.wxTxt?Fx.wxTxt(r):'';txt('Počasí',wx(A),wx(B));
 txt('Chyby',errPosts(A).map(esc).join(', '),errPosts(B).map(esc).join(', '));
 const la=lineup(A),lb=lineup(B);if(la.length&&lb.length){const oa=names(la.filter(i=>!lb.includes(i))),ob=names(lb.filter(i=>!la.includes(i)));if(oa.length||ob.length)txt('Jen tady běželi',oa.map(esc).join(', '),ob.map(esc).join(', '));else rows.push('<tr><th scope="row">Sestava</th><td colspan="2">v obou stejná</td></tr>')}
 // jedna věta navrch: kdo byl rychlejší a ve kterém úseku byl největší rozdíl
 let sum='';
 if(tA!=null&&tB!=null){
  const d=Math.abs(tA-tB),F=tA<tB?A:B;sum=d<.005?'Oba útoky byly stejně rychlé.':'Útok <b>'+esc(F.name)+' ('+day(F.date)+')</b> byl o <b>'+cz(d)+' s</b> rychlejší.';
  const seg=r=>[0,...SP.map(([k])=>n(r,k)),time(r)],a=seg(A),b=seg(B),L=['do koše v kádi','od koše k vodě ze stroje','od stroje k rozdělovači','od rozdělovače k výstřiku','od výstřiku k terčům'];
  if(a.every(v=>v!=null)&&b.every(v=>v!=null)){let m=0,mi=-1;for(let i=1;i<a.length;i++){const x=Math.abs((a[i]-a[i-1])-(b[i]-b[i-1]));if(x>m){m=x;mi=i}}if(mi>0&&m>=.05)sum+=' Největší rozdíl je v úseku '+L[mi-1]+' ('+cz(m)+' s).'}
 }else if(A.np||B.np)sum='Aspoň jeden z útoků byl neplatný, časy se proto neporovnávají.';
 return (sum?'<p class="cmp-s">'+sum+'</p>':'')+'<div class="scroll"><table class="cmp-t"><thead><tr><td></td>'+[A,B].map(r=>'<th scope="col"><button type="button" class="fx-link" data-open="'+esc(r.id)+'">'+esc(r.name)+'</button><small>'+day(r.date)+(r.cat==='dorost'?' · dorost':'')+'</small></th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div><p class="mut small">Lepší hodnota je zvýrazněná.</p>';
}
function wxLoad(){
 if(!(window.Fx&&Fx.loadWxFor))return;const l=C.map(id=>data.zavody.find(r=>r.id===id)).filter(Boolean),k=C.join();
 Promise.resolve(Fx.loadWxFor(l)).then(()=>{if(k===C.join())redraw()}).catch(()=>{});
}
function redraw(){const e=document.getElementById('cmp2');if(e){const h=table();if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}}}
function srovnani(){
 const l=pick();if(l.length<2)return '';
 const sel=i=>'<label>'+(i?'Druhý závod':'První závod')+'<select data-cmp2="'+i+'">'+l.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===C[i]?' selected':'')+'>'+esc(day(r.date)+' · '+r.name+(r.cat==='dorost'?' (dorost)':''))+'</option>').join('')+'</select></label>';
 return foldSec('Srovnání dvou závodů','<div class="cmp-sel">'+sel(0)+sel(1)+'</div><div id="cmp2">'+table()+'</div>');
}
document.addEventListener('change',e=>{const i=e.target.dataset&&e.target.dataset.cmp2;if(i==null)return;const o=+i?0:1,v=e.target.value;if(v===C[o]){C[o]=C[+i];const s=document.querySelector('[data-cmp2="'+o+'"]');if(s)s.value=C[o]}C[+i]=v;redraw();wxLoad()});
document.addEventListener('toggle',e=>{if(e.target.open&&e.target.dataset&&e.target.dataset.sec==='Srovnání dvou závodů')wxLoad()},true);

/* ========== 3) Návštěvnost: web počítá jen součty za den (stránka, typ zařízení). Žádné údaje o lidech, správci se nepočítají. ========== */
const PG={dashboard:'Dashboard',aktuality:'Aktuality',tipovacka:'Tipovačka',galerie:'Galerie',zabava:'Zábava',kalendar:'Kalendář',statistiky:'Detailní statistiky',denik:'Tréninkový deník',trener:'AI Trenér',mapa:'Mapa závodů',onas:'O nás',tym:'Náš tým',partneri:'Partneři',pokuty:'Pokuty',muzi:'Muži',sezona:'Přehled sezóny',rozpis:'Rozpis sezóny',zprava:'Výroční zpráva'};
const DV={iphone:'iPhone',android:'Android',pocitac:'Počítač',jine:'Jiné'};
const ua=navigator.userAgent,dev=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iphone':/Android/.test(ua)?'android':/Windows|Macintosh|Linux|CrOS/.test(ua)?'pocitac':'jine';
const skip=()=>(!window.__NAV_TEST__&&(navigator.webdriver||/^(localhost|127\.|\[::1\])/.test(location.hostname)))||/bot|crawl|spider|preview|lighthouse|headless/i.test(ua)&&!window.__NAV_TEST__;
let lastPg='',pt=0;
function ping(){
 clearTimeout(pt);pt=setTimeout(async()=>{             // počítá se, až když na stránce chvíli zůstane
  if(skip()||document.hidden||canWrite||typeof sb==='undefined'||!sb||!sb.rpc)return;
  const p=page();if(!PG[p]||p===lastPg)return;lastPg=p;
  let nova=false;try{const k='sdh-nav',d=localStorage.getItem(k);if(d!==today){localStorage.setItem(k,today);nova=true}}catch{}
  const app=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
  try{await sb.rpc('zapis_navstevu',{p_stranka:p,p_zarizeni:dev,p_appka:app,p_nova:nova})}catch{}
 },window.__NAV_TEST__?200:4000);
}
addEventListener('hashchange',ping);addEventListener('load',ping);document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping()});

const N={dni:30,d:null,err:'',busy:false};
async function loadNav(force){
 if(N.busy||(N.d&&!force))return;N.busy=true;
 try{const {data:x,error}=await sb.rpc('prehled_navstev',{p_dni:N.dni});if(error)throw error;N.d=x||{};N.err=''}catch(e){N.d={};N.err='Návštěvnost se nepodařilo načíst: '+(e&&e.message||e)}
 N.busy=false;const b=document.getElementById('navbox');if(b)b.innerHTML=navBody();
}
function navBody(){
 if(!N.d)return '<p class="mut">Načítám…</p>';if(N.err)return '<p role="alert">'+esc(N.err)+'</p>';
 const days=N.d.dny||[],by=Object.fromEntries(days.map(x=>[x.den,x])),list=[];
 for(let i=N.dni-1;i>=0;i--){const t=new Date(today+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-i);const k=t.toISOString().slice(0,10);list.push(by[k]?{...by[k],den:k}:{den:k,navstev:0,zobrazeni:0})}
 const sum=(a,k)=>a.reduce((s,x)=>s+(+x[k]||0),0),nv=sum(list,'navstev'),zb=sum(list,'zobrazeni'),dn=list[list.length-1],first=days.length?days[0].den:null;
 const btn='<div class="row nav-p">'+[7,30,90].map(n=>'<button type="button" class="small'+(N.dni===n?' on':'')+'" aria-pressed="'+(N.dni===n)+'" data-navdni="'+n+'">'+n+' dní</button>').join('')+'<button type="button" class="small" data-navref>🔄 Obnovit</button></div>';
 if(!zb)return btn+'<p class="mut">Zatím tu nic není. Počítá se od spuštění téhle funkce, první čísla uvidíš, až web otevře někdo jiný než správce.</p>';
 // průměr jen za dny, kdy už se počítalo
 const act=Math.max(1,first?list.filter(x=>x.den>=first).length:list.length),mx=Math.max(1,...list.map(x=>x.navstev)),app=N.d.appka||0;
 const bars=(o,nm)=>{const e=(o||[]).map(x=>[nm[x.k]||x.k,+x.n||0]).sort((a,b)=>b[1]-a[1]),t=e.reduce((s,x)=>s+x[1],0)||1,m=e[0]?e[0][1]:1;return '<div class="nav-b">'+e.map(([l,v])=>'<div><span>'+esc(l)+'</span><i><u style="width:'+Math.max(2,v/m*100).toFixed(1)+'%"></u></i><b>'+Math.round(v/t*100)+' %</b></div>').join('')+'</div>'};
 return btn+'<div class="tiles">'+tile('👥','Návštěv dnes',dn.navstev)+tile('📅','Průměr na den',String(Math.round(nv/act*10)/10).replace('.',','))+tile('👀','Zobrazení stránek',zb)+tile('📲','Z aplikace',Math.round(app/(nv||1)*100)+' %')+'</div>'+
  '<h3>Návštěvy po dnech</h3><div class="nav-g" role="img" aria-label="Návštěvy po dnech, nejvíc '+mx+' za den">'+list.map(x=>'<i title="'+day(x.den)+': '+x.navstev+'" style="height:'+(x.navstev?Math.max(4,x.navstev/mx*100):0).toFixed(1)+'%"></i>').join('')+'</div><div class="nav-x mut small"><span>'+day(list[0].den)+'</span><span>nejvíc '+mx+' za den</span><span>dnes</span></div>'+
  '<h3>Co lidi otevírají</h3>'+bars(N.d.stranky,PG)+'<h3>Z čeho se dívají</h3>'+bars(N.d.zarizeni,DV)+
  '<p class="mut small">Jedna návštěva = jedno zařízení za den. Správci se nepočítají. Ukládají se jen součty, nic o konkrétních lidech.</p>';
}
function navCard(){if(!admin())return '';loadNav();return foldSec('📈 Návštěvnost webu','<div id="navbox">'+navBody()+'</div>')}

document.addEventListener('click',e=>{
 if(document.body.classList.contains('upr-txt'))return;const q=s=>e.target.closest(s);let b;
 if(b=q('[data-odh]')){e.preventDefault();form(b.dataset.odh)}
 else if(b=q('[data-navdni]')){N.dni=+b.dataset.navdni;loadNav(true)}
 else if(q('[data-navref]'))loadNav(true);
});
window.Doplnky={odhad,live,est,when,srovnani,navCard};
})();
