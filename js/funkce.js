// SDH Krásná – nové funkce (část 2): klikací dlaždice s grafy.
// Samostatný soubor. Nic v databázi nemění, jen čte data, která web už načetl.
// Vypnutí: smazat řádek s js/funkce.js a css/funkce.css v index.html.
/* global data,esc,fmt,day,today,F,filt,races,ran,counted,time,raceList,MONTHS,sum,mean,lineup,catOf,playerStats,skipAbs,render */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const cz=(v,d=2)=>v==null||!isFinite(v)?'–':v.toFixed(d).replace('.',',');
const short=r=>{const [,m,d]=String(r.date).split('-');return (+d)+'. '+(+m)+'.'};
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- čára s body ----------
function lineChart(rows,series,o={}){
 const labels=rows.map(short),all=series.flatMap(s=>s.v).filter(v=>v!=null);
 if(all.length<2)return '<p class="mut">Graf se ukáže od dvou zapsaných hodnot.</p>';
 const W=640,H=o.h||250,L=46,T=14,B=34,Rr=14,pw=W-L-Rr,ph=H-T-B,n=labels.length;
 let lo=Math.min(...all),hi=Math.max(...all);const pad=(hi-lo)*.12||.5;lo-=pad;hi+=pad;
 const x=i=>L+(n<2?pw/2:i*pw/(n-1)),y=v=>T+(v-lo)/(hi-lo)*ph;   // nahoře je rychlejší (nižší čas)
 let s='<svg class="fx-ch" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'Graf')+'">';
 for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="rgba(255,255,255,.08)"/><text x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+cz(v,1)+'</text>'}
 const every=Math.max(1,Math.ceil(n/8));
 labels.forEach((l,i)=>{if(i%every===0||i===n-1)s+='<text x="'+x(i)+'" y="'+(H-10)+'" text-anchor="middle">'+esc(l)+'</text>'});
 if(o.avg!=null)s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(o.avg)+'" y2="'+y(o.avg)+'" stroke="#facc15" stroke-dasharray="5 6" opacity=".7"/><text x="'+(W-Rr)+'" y="'+(y(o.avg)-6)+'" text-anchor="end" style="fill:#facc15">průměr '+cz(o.avg)+' s</text>';
 series.forEach((se,si)=>{
  const pts=se.v.map((v,i)=>v==null?null:[x(i),y(v),i,v]).filter(Boolean);if(!pts.length)return;
  let d='';
  if(se.step)pts.forEach((p,k)=>{d+=(k?'H'+p[0]+'V'+p[1]:'M'+p[0]+' '+p[1])});else d='M'+pts.map(p=>p[0]+' '+p[1]).join(' L');
  if(se.area&&!se.step)s+='<path d="'+d+' L'+pts[pts.length-1][0]+' '+(T+ph)+' L'+pts[0][0]+' '+(T+ph)+'Z" fill="'+se.c+'" opacity=".08"/>';
  if(se.w!==0)s+='<path class="fx-draw" pathLength="1" d="'+d+'" fill="none" stroke="'+se.c+'" stroke-width="'+(se.w??2.5)+'" stroke-linejoin="round" stroke-linecap="round" style="animation-delay:'+(si*.25)+'s"/>';
  if(se.dots!==false)pts.forEach((p,k)=>{const hl=se.hl&&se.hl(p[2]);s+='<circle class="fx-dot" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(hl||se.w===0?6:4)+'" fill="'+(hl?'#facc15':se.c)+'" stroke="#141511" stroke-width="2" style="animation-delay:'+(.3+k*.05)+'s"><title>'+esc(day(rows[p[2]].date)+' · '+rows[p[2]].name+': '+cz(p[3])+' s')+'</title></circle>'});
 });
 return s+'</svg><p class="tiny mut" style="text-align:right;margin:2px 0 0">výš = rychleji</p>';
}
const bars=items=>{const mx=Math.max(1,...items.map(i=>i.v));return '<div class="fx-bars">'+items.map((it,k)=>'<div class="fx-br"><span>'+it.l+'</span><span class="fx-tr"><i style="width:'+Math.max(2,it.v/mx*100)+'%;background:'+(it.c||'#38bdf8')+';animation-delay:'+(k*.06)+'s"></i></span><b>'+it.t+'</b></div>').join('')+'</div>'};
const what=t=>'<div class="fx-what"><b>Co tu vidím?</b> '+t+'</div>';

// ---------- okno ----------
function open(html){
 const d=$('#dlg');if(!d)return;
 d.innerHTML=html+'<div class="row"><button type="button" data-fxclose>Zavřít</button></div>';
 if(!d.open)d.showModal();d.scrollTop=0;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-fxclose]'))$('#dlg')?.close()});

// ---------- grafy z dlaždic na dashboardu ----------
function chart(k){
 const all=filt(races()),done=all.filter(ran),ok=done.filter(counted),t=ok.map(time),best=t.length?Math.min(...t):null;
 const medalR=done.filter(r=>+r.rank>=1&&+r.rank<=3);let h='';
 if(k==='pb'){
  let b=Infinity;const pbv=ok.map(r=>{b=Math.min(b,time(r));return b});
  const imp=pbv.filter((v,i)=>i&&v<pbv[i-1]).length,pbR=ok.find(r=>time(r)===best);
  h='<h2>🏆 Vývoj osobáku</h2><p class="mut">Šedě jsou všechny platné útoky, žlutě nejlepší čas do daného dne. Žluté body jsou dny, kdy padl nový osobák.</p>'+
   lineChart(ok,[{v:t,c:'#64748b',w:1.6},{v:pbv,c:'#facc15',step:true,w:3,dots:false},{v:pbv.map((v,i)=>i===0||v<pbv[i-1]?v:null),c:'#facc15',w:0}],{label:'Vývoj osobáku'})+
   what(ok.length?'Osobák se zlepšil '+imp+'×. Nejlepší čas '+cz(best)+' s padl '+esc(pbR.name)+' ('+day(pbR.date)+').':'Zatím nemáme žádný platný čas.');
 }else if(k==='avg'){
  h='<h2>⏱️ Časy závod po závodu</h2>'+lineChart(ok,[{v:t,c:'#38bdf8',area:true,hl:i=>t[i]===best}],{avg:mean(t),label:'Časy'})+
   what('Každý bod je jeden platný útok. Žlutá přerušovaná čára je průměr '+cz(mean(t))+' s, žlutý bod je osobák.');
 }else if(k==='pod'||k==='faz'){
  const L=k==='pod'?medalR:done.slice(-5);
  h='<h2>'+(k==='pod'?'🏅 Všechny bedny':'🔥 Posledních 5 závodů')+'</h2><div id="fx-list">'+(L.length?raceList(L.slice().reverse()):'<p class="mut">Zatím nic.</p>')+'</div>';
 }else if(k==='ok'){
  const m={};done.forEach(r=>{const x=m[r.date.slice(0,7)]||(m[r.date.slice(0,7)]={ok:0,np:0});r.np?x.np++:x.ok++});
  const rows=Object.entries(m).sort();
  h='<h2>📊 Platné a neplatné útoky po měsících</h2>'+(rows.length?bars(rows.map(([mm,x])=>({l:MONTHS[+mm.slice(5)-1]+(F.y?'':' '+mm.slice(2,4)),v:x.ok+x.np,t:x.ok+' ✓ · '+x.np+' NP',
    c:x.np>x.ok?'#f87171':x.np?'linear-gradient(90deg,#4ade80 '+Math.round(x.ok/(x.ok+x.np)*100)+'%,#f87171 0)':'#4ade80'})))+what('Délka pruhu je počet závodů v měsíci. Zelená část jsou platné útoky, červená neplatné (NP).'):'<p class="mut">Zatím nic.</p>');
 }else if(k==='km'){
  const rows=data.zavody.filter(r=>r.date<=today&&(!F.y||r.date.startsWith(F.y))),m={};
  rows.forEach(r=>{const mm=r.date.slice(0,7);m[mm]=(m[mm]||0)+(+r.km||0)});
  const list=Object.entries(m).sort().filter(([,v])=>v>0);
  h='<h2>🗺️ Kilometry po měsících</h2>'+(list.length?bars(list.map(([mm,v])=>({l:MONTHS[+mm.slice(5)-1]+(F.y?'':' '+mm.slice(2,4)),v,t:Math.round(v).toLocaleString('cs-CZ')+' km',c:'#14b8a6'})))+what('Kilometry jsou odhad od naší hasičárny a jsou započítané muži i dorost.')+'<p><a href="#mapa">🗺️ Otevřít mapu závodů</a></p>':'<p class="mut">Zatím nic.</p>');
 }else return;
 open(h);
}

// ---------- klik na dlaždice (data-chart je přidané v dashboard() v index.html) ----------
function go(e){
 const t=e.target.closest('[data-chart]');if(!t)return;
 if(document.body.classList.contains('upr-txt'))return;     // v režimu úprav textů se nic neotevírá
 e.preventDefault();chart(t.dataset.chart);
}
document.addEventListener('click',go);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-chart]')){go(e)}});

// ---------- stupně vítězů ----------
// items: [{n,s,href|open}] – n a s jsou už bezpečné HTML (volající je escapuje)
function podium(items){
 if(!items.length)return '';
 const o=[items[1],items[0],items[2]],cls=['p2','p1','p3'],pl=[2,1,3];
 return '<div class="fx-podium">'+o.map((it,i)=>{
  if(!it)return '<div></div>';
  const inner='<div class="fx-who"><span>'+it.n+'</span><small>'+it.s+'</small></div><div class="fx-blk">'+pl[i]+'</div>';
  return it.href?'<a class="fx-pd '+cls[i]+'" href="'+it.href+'">'+inner+'</a>':it.open?'<button type="button" class="fx-pd '+cls[i]+'" data-open="'+it.open+'">'+inner+'</button>':'<div class="fx-pd '+cls[i]+'">'+inner+'</div>';
 }).join('')+'</div>';
}

// ---------- Impact: o kolik je průměr mužů lepší, když hráč běží ----------
function impactOf(m,list){
 const rows=list.filter(r=>counted(r)&&catOf(r)==='muzi'&&lineup(r).length);
 const w=rows.filter(r=>lineup(r).includes(m.id)).map(time),wo=rows.filter(r=>!lineup(r).includes(m.id)).map(time);
 if(w.length<3||wo.length<3)return null;
 return {imp:mean(wo)-mean(w),w:mean(w),wo:mean(wo),wn:w.length,won:wo.length};
}
function impactHtml(x){
 const i=impactOf(x.m,x.list);
 if(!i)return '<span class="mut" title="Potřebujeme aspoň 3 závody s ním a 3 bez něj">–</span>';
 const up=i.imp>0.005,dn=i.imp<-0.005;
 return '<b class="'+(up?'fx-up':dn?'fx-down':'')+'" title="S ním '+cz(i.w)+' s ('+i.wn+' útoků), bez něj '+cz(i.wo)+' s ('+i.won+' útoků)">'+(up?'+':dn?'−':'')+cz(Math.abs(i.imp))+' s</b>';
}

// ---------- vršek stránky Tým: nejvíc startů + Impact, přepínač Sezóna / Kariéra ----------
const TM={mode:'season'};
function teamTop(){
 const all=races().filter(ran),year=today.slice(0,4),list=TM.mode==='season'?all.filter(r=>r.date.startsWith(year)):all;
 const rows=data.tym.map(m=>({m,s:playerStats(m,list),x:{m,list}})).filter(o=>o.s.starts>0).sort((a,b)=>b.s.starts-a.s.starts||String(a.m.name).localeCompare(String(b.m.name),'cs'));
 const nm=m=>esc(m.nick||String(m.name).split(' ')[0]);
 let h='<section class="card fx-top"><div class="row between"><h2 style="margin:0">🏅 Nejvíc startů</h2><div class="fx-seg" role="group" aria-label="Období">'+
  [['season',year],['career','Celá kariéra']].map(([k,t])=>'<button type="button" data-fxtm="'+k+'" aria-pressed="'+(TM.mode===k)+'">'+(k==='season'?'Sezóna ':'')+t+'</button>').join('')+'</div></div>';
 if(!rows.length)return h+'<p class="mut">V tomhle období zatím nejsou zapsané sestavy.</p></section>';
 h+=podium(rows.slice(0,3).map(o=>({n:nm(o.m),s:o.s.starts+' startů'+(o.s.att!=null?' · '+o.s.att+' %':''),href:'#clen-'+encodeURIComponent(o.m.id)})));
 const imp=rows.map(o=>({o,i:impactOf(o.m,list)})).filter(z=>z.i).sort((a,b)=>b.i.imp-a.i.imp);
 h+='<h3>🔥 Impact</h3>'+(imp.length?'<div class="scroll"><table><tr><th>Kdo</th><th>S ním</th><th>Bez něj</th><th>Rozdíl</th></tr>'+imp.map(z=>'<tr><td>'+nm(z.o.m)+'</td><td>'+cz(z.i.w)+' s <span class="mut small">('+z.i.wn+')</span></td><td>'+cz(z.i.wo)+' s <span class="mut small">('+z.i.won+')</span></td><td>'+impactHtml(z.o.x)+'</td></tr>').join('')+'</table></div>':'<p class="mut">Zatím málo dat.</p>')+
  '<div class="fx-what"><b>Co je Impact?</b> O kolik sekund je průměrný čas mužů lepší, když dotyčný běží, oproti závodům bez něj. Zelené plus znamená, že s ním jsme rychlejší. Počítá se až od 3 platných závodů s ním i bez něj a nejsou v tom netradiční závody ani závody bez zapsané sestavy.</div></section>';
 return h;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fxtm]');if(!b)return;
 TM.mode=b.dataset.fxtm;render();
});

// ---------- Statistiky: povrchy a mezičasy ----------
const INT={kos:['Koš v kádi','#facc15'],voda:['Voda z mašiny','#38bdf8'],rozd:['Voda na rozdělovači','#4ade80'],vystrik:['Výstřik z proudnic','#f472b6']};
const surfBtn=(f,v)=>'<button type="button" class="fx-link" data-fxsurf="'+f+'" data-v="'+esc(v)+'" title="Ukázat závody na tomto povrchu">'+esc(v)+' <span aria-hidden="true">›</span></button>';
function surface(f,v){
 const done=filt(races()).filter(ran).filter(r=>r[f]===v),ok=done.filter(counted),t=ok.map(time),all=filt(races()).filter(ran).filter(counted).map(time);
 const nm=f==='surface'?'trati':'náběhu';
 let h='<h2>🧱 '+esc(v)+' <span class="mut" style="font-size:.6em">povrch '+nm+'</span></h2>';
 if(!done.length)return h+'<p class="mut">Na tomhle povrchu zatím nic není.</p>';
 h+='<div class="fx-kpis"><div><b>'+done.length+'</b><span>startů</span></div><div><b>'+cz(mean(t))+'</b><span>průměr (s)</span></div><div><b>'+(t.length?cz(Math.min(...t)):'–')+'</b><span>nejlepší (s)</span></div></div>';
 if(t.length>=2)h+=lineChart(ok,[{v:t,c:'#38bdf8',area:true,hl:i=>t[i]===Math.min(...t)}],{avg:mean(all),label:'Časy na povrchu '+v})+
  what('Čas každého platného útoku na povrchu '+esc(v)+'. Žlutá čára je průměr všech platných útoků ('+cz(mean(all))+' s), takže vidíš, jestli se tu běhá nad nebo pod ním.');
 return h+'<h3>Závody</h3>'+raceList(done.slice().reverse());
}
function splits(){
 const done=filt(races()).filter(ran).filter(r=>Object.keys(INT).some(k=>+r[k]>0));
 let h='<h2>⏱️ Všechny mezičasy</h2>';
 if(done.length<2)return h+'<p class="mut">Mezičasy jsou zapsané u méně než dvou závodů.</p>';
 const ser=Object.entries(INT).map(([k,[n,c]])=>({k,n,c,v:done.map(r=>+r[k]>0?+r[k]:null)})).filter(z=>z.v.some(v=>v!=null));
 h+='<div class="fx-legend">'+ser.map(z=>'<span><i style="background:'+z.c+'"></i>'+z.n+'</span>').join('')+'</div>'+lineChart(done,ser.map(z=>({v:z.v,c:z.c,w:2,dots:false})),{label:'Mezičasy'});
 h+='<h3>Průměry a nejlepší</h3><div class="fx-bars">'+ser.map(z=>{const a=z.v.filter(v=>v!=null);return '<div class="fx-br"><span>'+z.n+'</span><span class="fx-tr"><i style="width:'+Math.min(100,mean(a)/Math.max(...ser.map(q=>mean(q.v.filter(v=>v!=null))))*100)+'%;background:'+z.c+'"></i></span><b>'+cz(mean(a))+' s</b></div>'}).join('')+'</div>'+
  what('Každá čára je jeden mezičas útoku od startu. Výš znamená rychleji. Nejlepší hodnoty: '+ser.map(z=>z.n.toLowerCase()+' '+cz(Math.min(...z.v.filter(v=>v!=null)))+' s').join(', ')+'.');
 return h;
}
document.addEventListener('click',e=>{
 if(document.body.classList.contains('upr-txt'))return;
 const a=e.target.closest('[data-fxsurf]');if(a){open(surface(a.dataset.fxsurf,a.dataset.v));return}
 if(e.target.closest('[data-fxsplit]'))open(splits());
});

window.Fx={chart,podium,teamTop,impactHtml,surfBtn};
})();
