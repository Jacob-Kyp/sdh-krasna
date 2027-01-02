// SDH Krásná – nové funkce (část 2): klikací dlaždice s grafy.
// Samostatný soubor. Nic v databázi nemění, jen čte data, která web už načetl.
// Vypnutí: smazat řádek s js/funkce.js a css/funkce.css v index.html.
/* global data,esc,fmt,day,today,F,filt,races,ran,counted,time,raceList,MONTHS,sum,mean,lineup,sestava,postV,POSTS,catOf,playerStats,skipAbs,render,training,going,byDate,HOME,coordsOf,result,canWrite,db,save,attendees,dosli,attacks,asVisitor,wxLine,tile */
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
 const dl=document.getElementById('dlg'),av=dl&&dl.open?dl.clientWidth-48:(document.getElementById('view')?.clientWidth||700)-60,W=Math.round(Math.max(340,Math.min(960,av||640))),H=o.h||250,L=46,T=14,B=34,Rr=14,pw=W-L-Rr,ph=H-T-B,n=labels.length;
 let lo=Math.min(...all),hi=Math.max(...all);const pad=(hi-lo)*.12||.5;
 if(o.misto){lo=Math.max(1,lo-1);hi++;while((hi-lo)%4)hi++}else{lo=o.up?0:lo-pad;hi+=pad}
 const x=i=>L+(n<2?pw/2:i*pw/(n-1)),y=v=>T+(o.up?hi-v:v-lo)/(hi-lo)*ph,jed=o.jed||' s';   // nahoře je rychlejší (nižší čas), u bodů víc bodů
 let s='<svg class="fx-ch" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'Graf')+'">';
 for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="rgba(255,255,255,.08)"/><text x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+(o.misto?Math.round(v)+'.':cz(v,1))+'</text>'}
 const every=Math.max(1,Math.ceil(n/8));
 labels.forEach((l,i)=>{if(i%every===0&&n-1-i>=every*.7||i===n-1)s+='<text x="'+x(i)+'" y="'+(H-10)+'" text-anchor="middle">'+esc(l)+'</text>'});
 if(o.avg!=null)s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(o.avg)+'" y2="'+y(o.avg)+'" stroke="#facc15" stroke-dasharray="5 6" opacity=".7"/><text x="'+(W-Rr)+'" y="'+(y(o.avg)-6)+'" text-anchor="end" style="fill:#facc15">průměr '+cz(o.avg)+' s</text>';
 series.forEach((se,si)=>{
  const pts=se.v.map((v,i)=>v==null?null:[x(i),y(v),i,v]).filter(Boolean);if(!pts.length)return;
  let d='';
  if(se.step)pts.forEach((p,k)=>{d+=(k?'H'+p[0]+'V'+p[1]:'M'+p[0]+' '+p[1])});else d='M'+pts.map(p=>p[0]+' '+p[1]).join(' L');
  if(se.area&&!se.step)s+='<path d="'+d+' L'+pts[pts.length-1][0]+' '+(T+ph)+' L'+pts[0][0]+' '+(T+ph)+'Z" fill="'+se.c+'" opacity=".08"/>';
  if(se.w!==0)s+='<path class="fx-draw" pathLength="1" d="'+d+'" fill="none" stroke="'+se.c+'" stroke-width="'+(se.w??2.5)+'" stroke-linejoin="round" stroke-linecap="round" style="animation-delay:'+(si*.25)+'s"/>';
  if(se.dots!==false)pts.forEach((p,k)=>{const hl=se.hl&&se.hl(p[2]);s+='<circle class="fx-dot" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(hl||se.w===0?6:4)+'" fill="'+(hl?'#facc15':se.c)+'" stroke="#141511" stroke-width="2" style="animation-delay:'+(.3+k*.05)+'s"><title>'+esc(day(rows[p[2]].date)+' · '+rows[p[2]].name+': '+(o.misto?p[3]+'. místo':cz(p[3])+jed))+'</title></circle>'});
 });
 return s+'</svg>'+(o.up?'':'<p class="tiny mut" style="text-align:right;margin:2px 0 0">'+(o.misto?'výš = lepší místo':'výš = rychleji')+'</p>');
}
const bars=items=>{const mx=Math.max(1,...items.map(i=>i.v));return '<div class="fx-bars">'+items.map((it,k)=>'<div class="fx-br"><span>'+it.l+'</span><span class="fx-tr"><i style="width:'+Math.max(2,it.v/mx*100)+'%;background:'+(it.c||'#38bdf8')+';animation-delay:'+(k*.06)+'s"></i></span><b>'+it.t+'</b></div>').join('')+'</div>'};
const what=t=>'<div class="fx-what"><b>Co tu vidím?</b> '+t+'</div>';

// ---------- okno ----------
function open(html,back){
 const d=$('#dlg');if(!d)return;
 d.innerHTML=html+'<div class="row">'+(back?'<button type="button" data-open="'+esc(back)+'">‹ Zpět k závodu</button>':'')+'<button type="button" data-fxclose>Zavřít</button></div>';
 if(!d.open)d.showModal();d.scrollTop=0;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-fxclose]'))$('#dlg')?.close()});


// ---------- Zisk medailí a úspěšnost (dlaždice "Na bedně" a "Úspěšnost") ----------
const rowsWithDetail=L=>L.length?'<div class="stack">'+L.map(r=>'<div class="fx-rr"><span><b>'+esc(r.name)+'</b><br><span class="tiny mut">'+day(r.date)+' · '+esc(result(r))+'</span></span><button type="button" data-open="'+esc(r.id)+'">Detail závodu</button></div>').join('')+'</div>':'<p class="mut">Zatím nic.</p>';
function medalsHtml(done,sel){
 const by=n=>done.filter(r=>+r.rank===n),c=[by(1),by(2),by(3)];
 const it=(n,i)=>'<button type="button" class="fx-pd p'+n+(sel===n?' fx-sel':'')+'" data-fxmedal="'+n+'"><div class="fx-who"><span>'+['🥇','🥈','🥉'][n-1]+'</span><small>'+c[n-1].length+'×</small></div><div class="fx-blk">'+n+'</div></button>';
 const sh=sel?c[sel-1]:[];
 return '<h2>🏅 Zisk medailí</h2><div class="fx-podium">'+it(2)+it(1)+it(3)+'</div><p class="tiny mut" style="text-align:center">Klikni nebo najeď myší na stupínek pro zobrazení závodů.</p><div id="fx-medals">'+(sel?'<h3>'+['🥇 První místa','🥈 Druhá místa','🥉 Třetí místa'][sel-1]+'</h3>'+rowsWithDetail(sh.slice().reverse()):'')+'</div>';
}
function successHtml(done,sel){
 const okL=done.filter(r=>!r.np),npL=done.filter(r=>r.np),n=done.length||1;
 const card=(k,l,L,c)=>'<button type="button" class="card fx-sc'+(sel===k?' fx-sel':'')+'" data-fxsucc="'+k+'" style="--c:'+c+'"><span class="lbl">'+l+'</span><b>'+L.length+'×</b><span class="tiny mut">('+Math.round(L.length/n*100)+' %)</span></button>';
 return '<h2>📊 Úspěšnost pokusů</h2><div class="grid2">'+card('ok','Platné pokusy',okL,'#4ade80')+card('np','Nedokončeno (DNF)',npL,'#f87171')+'</div><p class="tiny mut">Klikni na kartu pro zobrazení závodů.</p><div id="fx-succ"></div>';
}
document.addEventListener('click',e=>{
 const m=e.target.closest('[data-fxmedal]'),s=e.target.closest('[data-fxsucc]');
 if(!m&&!s)return;
 const done=filt(races()).filter(ran);
 if(m){const n=+m.dataset.fxmedal,box=$('#fx-medals');document.querySelectorAll('[data-fxmedal]').forEach(b=>b.classList.toggle('fx-sel',b===m));box.innerHTML='<h3>'+['🥇 První místa','🥈 Druhá místa','🥉 Třetí místa'][n-1]+'</h3>'+rowsWithDetail(done.filter(r=>+r.rank===n).reverse())}
 if(s){const k=s.dataset.fxsucc;document.querySelectorAll('[data-fxsucc]').forEach(b=>b.classList.toggle('fx-sel',b===s));$('#fx-succ').innerHTML=rowsWithDetail(done.filter(r=>k==='np'?r.np:!r.np).reverse())}
});
document.addEventListener('mouseover',e=>{const m=e.target.closest?.('[data-fxmedal]');if(m&&matchMedia('(hover:hover)').matches&&!m.classList.contains('fx-sel'))m.click()});


// ---------- Detail závodu: nový vzhled (velký čas, proudy, mezičasy, chyby, sestava, podmínky) ----------
function raceHero(r){
 const t=time(r),L=parseFloat(String(r.left??'').replace(',','.')),R=parseFloat(String(r.right??'').replace(',','.'));
 let h='<div class="fx-hero">';
 h+='<div class="fx-big"><b>'+(r.np?'NP':t!=null?cz(t,2)+' s':esc(result(r)))+'</b>'+(+r.rank>0?'<span class="fx-chip">🏁 '+(+r.rank)+'. místo</span>':'')+(+r.leagueRank>0?'<span class="fx-chip">🏆 ligově '+(+r.leagueRank)+'.</span>':'')+'</div>';
 const w=parseFloat(String(r.winTime??'').replace(',','.'));
 if(w>0)h+='<p class="mut small" style="margin:2px 0 0">Vítěz '+esc(r.winner||'?')+' '+cz(w,2)+' s'+(t!=null?' · ztráta '+(t-w<=0?'žádná':'+'+cz(t-w,2)+' s'):'')+'</p>';
 h+='</div>';
 if(L>0||R>0){
  const mx=Math.max(L||0,R||0,.1),slow=Math.max(L||0,R||0);
  const bar=(n,v)=>'<div class="fx-br"><span>'+n+'</span><span class="fx-tr"><i style="width:'+Math.max(4,(v||0)/mx*100)+'%;background:'+(v===slow&&L!==R?'#facc15':'#38bdf8')+'"></i></span><b>'+(v>0?cz(v,2)+' s':'NP')+'</b></div>';
  h+='<h3>Proudy</h3><div class="fx-bars">'+bar('Levý proud',L)+bar('Pravý proud',R)+'</div><p class="tiny mut">Výsledný čas útoku dělá pomalejší proud (žlutě).</p>';
 }
 const sp=[['Koš v kádi',r.kos],['Voda ze stroje',r.voda],['Voda na rozdělovači',r.rozd],['Výstřik z proudnic',r.vystrik]].filter(x=>x[1]!==''&&x[1]!=null&&x[1]!==undefined);
 if(sp.length)h+='<h3>Mezičasy</h3><div class="fx-kv">'+sp.map(([k,v])=>'<div><span>'+k+'</span><b>'+esc(String(v).replace('.',','))+' s</b></div>').join('')+'</div>';
 const ep=errPosts(r),ew=errWhos(r).map(id=>data.tym.find(m=>m.id===id)?.name).filter(Boolean);
 if(ep.length||ew.length)h+='<h3>Co se pokazilo</h3><div class="fx-chips">'+ep.map(x=>'<span class="fx-chip warn">⚠️ '+esc(x)+'</span>').join('')+(ew.length?'<span class="fx-chip">Kdo: '+esc(ew.join(', '))+'</span>':'')+'</div>';
 if(r.note)h+='<h3>Poznámka</h3><p>'+esc(r.note)+'</p>';
 const ms=sestava(r).map(m=>[m,postV(r,m)]);
 h+='<h3>Sestava</h3>'+(ms.length?'<div class="fx-chips">'+ms.map(([m,p])=>'<span class="fx-chip">'+esc(m.nick||m.name)+(p?' <small class="mut">· '+esc(p)+'</small>':'')+'</span>').join('')+'</div>':'<p class="mut">Nezapsána</p>');
 const km=[+r.kmTam>0?['Tam',r.kmTam+' km']:null,(+r.kmTam>0||+r.kmZpet>0)?['Celkem ujeto',((+r.kmTam||0)+(+r.kmZpet||0))+' km']:null,r.surface?['Dráha',r.surface]:null,r.surfaceRun?['Náběh',r.surfaceRun]:null,r.daytime?['Den/noc',r.daytime]:null,r.variant?['Varianta',r.variant]:null,r.points?['Body',r.points]:null].filter(Boolean);
 if(km.length)h+='<h3>Podmínky a místo</h3><div class="fx-kv">'+km.map(([k,v])=>'<div><span>'+k+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
 return h;
}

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
 }else if(k==='pod'){
  h=medalsHtml(done,null);
 }else if(k==='faz'){
  const L=done.slice(-5);
  h='<h2>🔥 Posledních 5 závodů</h2><div id="fx-list">'+(L.length?raceList(L.slice().reverse()):'<p class="mut">Zatím nic.</p>')+'</div>';
 }else if(k==='ok'){
  h=successHtml(done,null)+'<h3 style="margin-top:18px">Po měsících</h3>'+'';
  const m={};done.forEach(r=>{const x=m[r.date.slice(0,7)]||(m[r.date.slice(0,7)]={ok:0,np:0});r.np?x.np++:x.ok++});
  const rows=Object.entries(m).sort();
  h+=(rows.length?bars(rows.map(([mm,x])=>({l:MONTHS[+mm.slice(5)-1]+(F.y?'':' '+mm.slice(2,4)),v:x.ok+x.np,t:x.ok+' ✓ · '+x.np+' NP',
    c:x.np>x.ok?'#f87171':x.np?'linear-gradient(90deg,#4ade80 '+Math.round(x.ok/(x.ok+x.np)*100)+'%,#f87171 0)':'#4ade80'})))+what('Délka pruhu je počet závodů v měsíci. Zelená část jsou platné útoky, červená neplatné (NP).'):'<p class="mut">Zatím nic.</p>');
 }else if(k==='km'){
  const rows=data.zavody.filter(r=>r.date<=today&&(!F.y||r.date.startsWith(F.y))),m={};
  rows.forEach(r=>{const mm=r.date.slice(0,7);m[mm]=(m[mm]||0)+(+r.km||0)});
  const list=Object.entries(m).sort().filter(([,v])=>v>0);
  h='<h2>🗺️ Kilometry po měsících</h2>'+(list.length?bars(list.map(([mm,v])=>({l:MONTHS[+mm.slice(5)-1]+(F.y?'':' '+mm.slice(2,4)),v,t:Math.round(v).toLocaleString('cs-CZ')+' km',c:'#14b8a6'})))+what('Kilometry jsou odhad od naší hasičárny a jsou započítané muži i dorost.')+(window.Napady?Napady.evropa():'')+'<p><a href="#mapa">🗺️ Otevřít mapu závodů</a></p>':'<p class="mut">Zatím nic.</p>');
 }else if(k==='body'){
  const P=r=>{const x=parseFloat(String(r.points??'').replace(',','.'));return x>0?x:0};
  const wp=done.filter(r=>P(r)>0).sort(byDate),by={};
  wp.forEach(r=>{const l=r.league||'Jiné';by[l]=(by[l]||0)+P(r)});
  const lt=ligaTab(done);
  h='<h2>🎯 V lize</h2>'+(lt||'<p class="mut">Pořadí ligy zatím není zapsané.</p>')+
   (wp.length?'<h3>Součet zapsaných bodů</h3>'+bars(Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([l,v])=>({l:esc(l),v,t:String(Math.round(v*100)/100).replace('.',',')+' b',c:'#a78bfa'})))+'<h3>Závody s body</h3><div id="fx-list">'+raceList(wp.slice().reverse())+'</div>':'');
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
// náhradníkům a lidem bez postu se nepočítá
function impactOf(m,list){
 if(!POSTS.includes(m.role))return {none:1,bez:1};
 const rows=list.filter(r=>counted(r)&&lineup(r).length),cm={};
 for(const c of new Set(rows.map(catOf)))cm[c]=mean(rows.filter(r=>catOf(r)===c).map(time));
 const rel=r=>time(r)-cm[catOf(r)],has=r=>lineup(r).includes(m.id);
 const w=rows.filter(has),wo=rows.filter(r=>!has(r));
 if(w.length<3||wo.length<2)return {none:1,wn:w.length,won:wo.length};
 // časy obou sloupců se přepočítají na muže, ať rozdíl v tabulce sedí na to, co je vedle něj
 const zak=cm.muzi??Object.values(cm)[0],s=mean(w.map(rel)),b=mean(wo.map(rel));
 return {imp:b-s,w:zak+s,wo:zak+b,wn:w.length,won:wo.length,low:wo.length<3};
}
function impactHtml(x){
 const i=impactOf(x.m,x.list);
 if(i&&i.bez)return '<span class="mut" title="Náhradníkům a lidem bez postu se Impact nepočítá.">–</span>';
 if(!i||i.none)return '<span class="mut" title="Impact se počítá z platných závodů (muži i dorost, každá kategorie zvlášť) se zapsanou sestavou: aspoň 3 s ním a 2 bez něj.'+(i?' Teď: s ním '+i.wn+', bez něj '+i.won+'.':'')+'">–</span>';
 const up=i.imp>0.005,dn=i.imp<-0.005;
 return '<b class="'+(up?'fx-up':dn?'fx-down':'')+'" title="'+(i.low?'Málo dat (bez něj jen '+i.won+' závody). ':'')+'S ním '+cz(i.w)+' s ('+i.wn+' útoků), bez něj '+cz(i.wo)+' s ('+i.won+' útoků)">'+(up?'+':dn?'−':'')+cz(Math.abs(i.imp))+' s'+(i.low?'*':'')+'</b>';
}

// ---------- vršek stránky Tým: nejvíc startů + Impact, přepínač Sezóna / Kariéra ----------
const TM={mode:'season'};
function teamTop(){
 const all=races().filter(ran),year=liveYear(),list=TM.mode==='season'?all.filter(r=>r.date.startsWith(year)):all;
 const rows=data.tym.map(m=>({m,s:playerStats(m,list),x:{m,list}})).filter(o=>o.s.starts>0).sort((a,b)=>b.s.starts-a.s.starts||String(a.m.name).localeCompare(String(b.m.name),'cs'));
 const nm=m=>esc(m.nick||String(m.name).split(' ')[0]);
 let h='<section class="card fx-top"><div class="row between"><h2 style="margin:0">🏅 Nejvíc startů</h2><div class="fx-seg" role="group" aria-label="Období">'+
  [['season',year],['career','Celá kariéra']].map(([k,t])=>'<button type="button" data-fxtm="'+k+'" aria-pressed="'+(TM.mode===k)+'">'+(k==='season'?'Sezóna ':'')+t+'</button>').join('')+'</div></div>';
 if(!rows.length)return h+'<p class="mut">V tomhle období zatím nejsou zapsané sestavy.</p></section>';
 h+=podium(rows.slice(0,3).map(o=>({n:nm(o.m),s:o.s.starts+' startů'+(o.s.att!=null?' · '+o.s.att+' %':''),href:'#clen-'+encodeURIComponent(o.m.id)})));
 const imp=rows.map(o=>({o,i:impactOf(o.m,list)})).filter(z=>z.i&&!z.i.none).sort((a,b)=>b.i.imp-a.i.imp);
 h+='<h3>🔥 Impact</h3>'+(imp.length?'<div class="scroll imp-t"><table><tr><th>Kdo</th><th>S ním</th><th>Bez něj</th><th>Rozdíl</th></tr>'+imp.map(z=>'<tr><td>'+nm(z.o.m)+'</td><td>'+cz(z.i.w)+' <span class="mut small">('+z.i.wn+')</span></td><td>'+cz(z.i.wo)+' <span class="mut small">('+z.i.won+')</span></td><td>'+impactHtml(z.o.x)+'</td></tr>').join('')+'</table></div>':'<p class="mut">Zatím málo dat.</p>')+
  '<div class="fx-what"><b>Co je Impact?</b> O kolik sekund je průměrný čas týmu lepší, když dotyčný běží, oproti závodům bez něj. Zelené plus znamená, že s ním jsme rychlejší. V závorce je počet závodů. Časy dorostu jsou přepočítané na muže, aby se daly porovnat dohromady. Počítá se od 3 platných závodů s ním a 2 bez něj a nejsou v tom netradiční závody ani závody bez zapsané sestavy. Náhradníkům a lidem bez postu se nepočítá.</div></section>';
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

// ---------- detail závodu: Do kalendáře + Předzávodová analýza ----------
const D8=x=>String(x).replace(/-/g,'');
const nextDay=x=>{const t=new Date(x+'T12:00:00');t.setDate(t.getDate()+1);return t.toLocaleDateString('sv-SE').replace(/-/g,'')};
const icsEsc=v=>String(v||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,' ');
function mkIcs(list){
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SDH Krasna//CS',...list.flatMap(r=>['BEGIN:VEVENT','UID:'+r.id+'@sdh-krasna','DTSTAMP:'+D8(today)+'T000000Z','DTSTART;VALUE=DATE:'+D8(r.date),'DTEND;VALUE=DATE:'+nextDay(r.date),
  'SUMMARY:'+icsEsc('SDH Krásná: '+r.name),'DESCRIPTION:'+icsEsc((r.league||'')+(r.start?', začátek '+(r.start==='noc'?'večer':r.start):'')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc('Zítra: '+r.name),'TRIGGER:-PT6H','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n');
}
function detailBtns(r){
 if(training(r))return '';
 return (r.date>=today||!ran(r)?'<button type="button" data-fxcal="'+esc(r.id)+'">📅 Do kalendáře</button>':'')+(isAdm()?'<button type="button" data-fxpre="'+esc(r.id)+'">📊 Předzávodová analýza</button>':'');
}
const leagueList=r=>{const y=String(r.date).slice(0,4),all=data.zavody.filter(x=>!training(x)&&x.league&&x.league===r.league&&String(x.date).startsWith(y)).sort(byDate),up=all.filter(x=>x.date>=today);return up.length?up:all};
function calDlg(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 const lg=leagueList(r),y=String(r.date).slice(0,4);
 const g='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('SDH Krásná: '+r.name)+'&dates='+D8(r.date)+'/'+nextDay(r.date)+'&details='+encodeURIComponent(r.league||'');
 open('<h2>📅 Do kalendáře</h2><p class="mut">'+esc(r.name)+' · '+day(r.date)+'</p><div class="fx-choice">'+
  '<button type="button" class="pri" data-fxics="one" data-fxid="'+esc(r.id)+'"><b>Jen tuto akci</b><span>soubor .ics, den předem v 18:00 vás upozorní</span></button>'+
  (r.league&&lg.length>1?'<button type="button" data-fxics="league" data-fxid="'+esc(r.id)+'"><b>Celá liga '+esc(r.league)+' '+y+'</b><span>'+lg.length+' akcí najednou</span></button>':'')+
  '<a class="fx-alink" href="'+g+'" target="_blank" rel="noopener">Otevřít v Google Kalendáři ›</a></div><p id="fx-calmsg" class="mut small" role="status"></p>',id);
}
async function icsExport(kind,id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 const list=kind==='league'?leagueList(r):[r],m=$('#fx-calmsg');
 const ok=await save(kind==='league'?'sdh-krasna-'+String(r.league).replace(/[^\p{L}\p{N}]+/gu,'-')+'-'+String(r.date).slice(0,4)+'.ics':'sdh-krasna-'+D8(r.date)+'.ics',new Blob([mkIcs(list)],{type:'text/calendar'}));
 if(m)m.textContent=ok?'Uloženo ('+list.length+' '+(list.length===1?'akce':list.length<5?'akce':'akcí')+'). Otevřete soubor a přidejte ho do kalendáře.':'Neuložilo se, zkuste to znovu.';
}
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(19|20)\d\d\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const hav=(a,b)=>{const t=x=>x*Math.PI/180,q=Math.sin(t(b[0]-a[0])/2)**2+Math.cos(t(a[0]))*Math.cos(t(b[0]))*Math.sin(t(b[1]-a[1])/2)**2;return 12742*Math.asin(Math.sqrt(q))};

// Krátké shrnutí "Co nás čeká" přímo pod tlačítky v detailu závodu (počítá se z našich čísel).
function aiLines(r){
 const cat=x=>x.cat||'muzi',done=races().filter(x=>ran(x)&&x.id!==r.id&&!training(x)),L=[];
 const same=done.filter(x=>norm(x.name)&&norm(x.name)===norm(r.name)).sort(byDate);
 L.push(same.length?'Tady jsme už běželi '+same.length+'×: '+same.map(x=>day(x.date)+' '+(x.np?'NP':counted(x)?cz(time(x))+' s':(+x.rank>0?x.rank+'. místo':'bez času'))).join(', ')+'.':'Na tomhle místě jsme ještě nezávodili, takže žádná domácí data.');
 const base=r.surfaceRun||r.surface;
 if(base){const k=r.surfaceRun?'surfaceRun':'surface',t=done.filter(x=>x[k]===base&&cat(x)===cat(r)&&counted(x)).map(time);if(t.length)L.push('Základna je '+String(base).toLowerCase()+'. Na ní máme v kategorii '+(cat(r)==='dorost'?'dorost':'muži')+' průměr '+cz(mean(t))+' s a nejlepší '+cz(Math.min(...t))+' s ('+t.length+' útoků).')}
 if(r.daytime==='noční'){const n=done.filter(x=>x.daytime==='noční'&&counted(x)).map(time),d=done.filter(x=>x.daytime!=='noční'&&counted(x)).map(time);if(n.length&&d.length){const df=mean(n)-mean(d);L.push('Je to noční závod. V noci jsme v průměru o '+cz(Math.abs(df))+' s '+(df<0?'rychlejší':'pomalejší')+' než ve dne.')}}
 const y=String(r.date).slice(0,4),ec={};done.filter(x=>String(x.date).startsWith(y)).forEach(x=>errPosts(x).forEach(e=>ec[e]=(ec[e]||0)+1));
 const top=Object.entries(ec).sort((a,b)=>b[1]-a[1])[0];if(top)L.push('Pozor na '+top[0].toLowerCase()+': letos nás zdržel '+top[1]+'×. Před startem projděte spojky a navazování.');
 const ok=done.filter(x=>cat(x)===cat(r)&&counted(x)),form=ok.slice(-5).map(time),hOk=same.filter(counted).map(time),tg=[form.length?mean(form):null,hOk.length?mean(hOk):null].filter(v=>v!=null);
 if(tg.length)L.push('Reálný cíl podle formy: kolem '+cz(mean(tg))+' s.');
 return L;
}
function aiToggle(b){
 const id=b.dataset.fxpre,old=document.getElementById('fx-ai-'+id);
 if(old){old.remove();return}
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 const row=b.closest('.row')||b.parentElement,box=document.createElement('div');
 box.id='fx-ai-'+id;box.className='fx-ai';
 box.innerHTML='<b>🤖 Co nás čeká '+esc(typeof kdeZav==='function'?kdeZav(r):'')+'</b> <span class="fx-demo">ukázka</span><ul>'+aiLines(r).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><p class="tiny mut">Spočítané z vašich čísel. <button type="button" class="fx-link" data-fxpre2="'+esc(id)+'">Víc podrobností ›</button></p>';
 row.after(box);
}
function pre(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 const cat=(x)=>(x.cat||'muzi'),mine=races().filter(x=>ran(x)&&x.id!==r.id&&cat(x)===cat(r)),ok=mine.filter(counted);
 const hist=mine.filter(x=>norm(x.name)&&norm(x.name)===norm(r.name)).sort(byDate),hOk=hist.filter(counted).map(time);
 const y=String(today).slice(0,4),season=ok.filter(x=>x.date.startsWith(y)).map(time),form=ok.slice(-5).map(time);
 const lg=r.league?ok.filter(x=>x.league===r.league&&x.date.startsWith(y)).map(time):[],sf=r.surface?ok.filter(x=>x.surface===r.surface).map(time):[];
 const c=coordsOf(r),dist=c?Math.round(hav(HOME,c)):(+r.kmTam>0?+r.kmTam:null);
 const kp=(v,l)=>'<div><b>'+v+'</b><span>'+l+'</span></div>';
 let h='<h2>📊 Předzávodová analýza</h2><p class="mut">'+esc(r.name)+' · '+day(r.date)+(r.league?' · '+esc(r.league):'')+'</p>';
 h+='<div class="fx-kpis fx-k2">'+kp(season.length?cz(mean(season)):'–','průměr sezóny (s)')+kp(form.length?cz(mean(form)):'–','forma, posledních '+Math.min(5,form.length)+' (s)')+kp(season.length?cz(Math.min(...season)):'–','osobák sezóny (s)')+kp(dist!=null?dist+' km':'–',c?'vzdušnou čarou':'vzdálenost')+'</div>';
 h+='<h3>Tenhle závod z minulosti</h3>';
 if(hist.length){
  h+='<div class="scroll"><table><tr><th>Datum</th><th>Čas</th><th>Místo</th></tr>'+hist.slice().reverse().map(x=>'<tr><td>'+day(x.date)+'</td><td><b>'+result(x)+'</b></td><td>'+(+x.rank>0?esc(x.rank)+'.':'–')+'</td></tr>').join('')+'</table></div>';
  if(hOk.length>=2)h+=lineChart(hist.filter(counted),[{v:hOk,c:'#38bdf8',area:true}],{avg:season.length?mean(season):null,label:'Historie závodu'});
  if(hOk.length)h+=what('Tady jsme nejlíp běželi '+cz(Math.min(...hOk))+' s a v průměru '+cz(mean(hOk))+' s.'+(season.length?' Letošní průměr je '+cz(mean(season))+' s, takže '+(mean(hOk)<mean(season)?'trať nám tradičně sedí.':'trať nám tradičně nejde nejlíp.'):''));
 }else h+='<p class="mut">Na tomhle závodě jsme zatím nebyli, nebo se jmenoval jinak.</p>';
 const rows=[];
 if(lg.length)rows.push(['Liga '+esc(r.league)+' letos',cz(mean(lg))+' s','nejlepší '+cz(Math.min(...lg))+' s']);
 if(sf.length)rows.push(['Povrch '+esc(r.surface),cz(mean(sf))+' s',sf.length+'× za kariéru']);
 if(rows.length)h+='<h3>Co víme o podmínkách</h3>'+tbl(['','Průměr','Poznámka'],rows);
 const names=going(r).map(i=>data.tym.find(m=>m.id===i)?.name).filter(Boolean);
 h+='<h3>Kdo jede</h3><p>'+(names.map(esc).join(', ')||'<span class="mut">Zatím nikdo nepotvrdil.</span>')+'</p>';
 const tg=[form.length?mean(form):null,hOk.length?mean(hOk):null].filter(v=>v!=null);
 if(tg.length)h+='<div class="fx-what"><b>Orientační cíl:</b> kolem '+cz(mean(tg))+' s. Je to průměr naší aktuální formy'+(hOk.length?' a historie tohoto závodu':'')+'. Berte to jako vodítko, ne slib.</div>';
 if(typeof wxLine==='function')h+=wxLine(r);
 open(h,id);
}

// ---------- mapa: kruhy od Krásné, nejvzdálenější místo ----------
function farthestOf(list){
 let best=null;list.forEach(r=>{const c=coordsOf(r);if(!c)return;const d=hav(HOME,c);if(!best||d>best.d)best={r,c,d}});
 if(best)best.visits=list.filter(x=>x.name===best.r.name).length;return best;
}
function farthest(list){
 const kb=list.filter(r=>+r.km>0).sort((a,b)=>+b.km-+a.km)[0],b=kb?{r:kb,d:+kb.km}:farthestOf(list);if(!b)return '';
 const places=new Set(list.filter(coordsOf).map(r=>coordsOf(r).join())).size,tot=Math.round(sum(list.filter(r=>r.date<=today),'km'));
 const T=(l,i,v,x,a)=>'<'+(a?'button type="button" data-open="'+esc(b.r.id)+'"':'div')+' class="tile fx-mt"><i>'+i+'</i><span>'+l+'</span><b>'+v+'</b>'+(x||'')+'</'+(a?'button':'div')+'>';
 return '<div class="tiles fx-maptiles">'+T('Počet destinací','📍',places)+T('Najeto celkem','🚒',tot.toLocaleString('cs-CZ')+' km')+T('Nejdál od domova','🧭',Math.round(b.d)+' km','<div class="small mut">'+esc(b.r.name)+' · ťukni pro detail</div>',1)+'</div>'+
  '<p class="mut small" style="margin:6px 2px">Čárkované kroužky jsou vzdálenost vzdušnou čarou od Krásné. Čím větší tečka, tím víckrát jsme tam byli.</p>';
}
function mapBars(list){
 const m={};list.filter(r=>r.date<=today&&+r.km>0).forEach(r=>{const x=m[r.name]||(m[r.name]={n:r.name,km:0,col:getComputedStyle(document.body).getPropertyValue(LEAGUES[r.league]||'--poh')||'#38bdf8',id:r.id});x.km=Math.max(x.km,+r.km)});
 const it=Object.values(m).sort((a,b)=>b.km-a.km).slice(0,12);if(!it.length)return '';
 return '<section class="card"><h2>Místa podle vzdálenosti</h2>'+bars(it.map(x=>({l:'<button type="button" class="linkish" data-open="'+esc(x.id)+'">'+esc(x.n)+'</button>',v:x.km,t:Math.round(x.km)+' km',c:x.col.trim()||'#38bdf8'})))+what('Kilometry tam podle zápisu u závodu. Ťukni na místo a otevře se závod.')+'</section>';
}
function mapExtras(L,m,groups){
 const far=farthestOf(groups.flatMap(g=>g.rs));if(!far)return;
 const max=far.d;
 [25,50,100,150,200,300].filter((k,i,a)=>k<=max*1.2||i===a.findIndex(z=>z>=max*1.2)).forEach(k=>{
  L.circle(HOME,{radius:k*1000,color:'#facc15',weight:1,opacity:.4,fill:false,dashArray:'3 7',interactive:false}).addTo(m);
  L.marker([HOME[0]+k/111.2,HOME[1]],{interactive:false,icon:L.divIcon({className:'fx-ring-l',html:'<span>'+k+' km</span>',iconSize:[50,16],iconAnchor:[25,8]})}).addTo(m);
 });
 L.circleMarker(far.c,{radius:22,color:'#facc15',weight:2,fill:false,dashArray:'4 4',interactive:false}).addTo(m);
}

// ---------- Náš tým: karty jako v testovací verzi (avatar, 6 čísel, odznaky) ----------
const RC={'Koš':['#38bdf8','#0ea5e9'],'Savice':['#a78bfa','#7c3aed'],'Stroj':['#f87171','#dc2626'],'Béčka':['#fb923c','#ea580c'],'Rozdělovač':['#facc15','#ca8a04'],'Levý proud':['#4ade80','#16a34a'],'Pravý proud':['#f472b6','#db2777'],'Náhradník':['#94a3b8','#475569']};
function restyleTeam(){
 const year=liveYear();
 document.querySelectorAll('article.card[id^="clen-"]:not([data-fxm])').forEach(a=>{
  const h=a.querySelector('h2');const tb=a.querySelector('table');if(!h||!tb)return;
  a.dataset.fxm='1';
  const img=h.querySelector('img'),nickEl=h.querySelector('.mut'),nick=nickEl?nickEl.textContent.trim():'';
  const name=[...h.childNodes].filter(n=>n!==img&&n!==nickEl).map(n=>n.textContent).join('').replace(/^[^\p{L}]+/u,'').trim();
  const badge=a.querySelector('.badge'),role=badge?badge.textContent.trim():'',meta=badge?badge.parentElement:null;
  const age=meta?(meta.textContent.replace(role,'').trim()):'';
  const rows=[...tb.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent.trim()));
  const head=rows[0]||[],ci=TM.mode==='season'?(head.indexOf(year)>0?head.indexOf(year):1):head.indexOf('Kariéra'),col=ci>0?ci:1;
  const g=l=>{const r=rows.find(x=>x[0].replace('🔥','').trim()===l);return r?r[col]:'–'};
  const c=RC[role]||RC['Náhradník'],ini=name.split(/\s+/).map(x=>x[0]||'').join('').slice(0,2).toUpperCase();
  const imp=g('Impact'),cls=/^\+/.test(imp)?'up':/^[−-]/.test(imp)&&imp.length>1?'down':'';
  const ava='<span class="fx-ava" style="--c1:'+c[0]+';--c2:'+c[1]+'"><span>'+(img?'<img src="'+esc(img.getAttribute('src'))+'"'+(img.dataset.full?' data-full="'+esc(img.dataset.full)+'"':'')+' alt=""'+(img.dataset.zoom?' data-zoom="'+esc(img.dataset.zoom)+'" role="button" tabindex="0" title="Zvětšit fotku" style="cursor:zoom-in"':'')+'>':esc(ini))+'</span></span>';
  const top='<div class="fx-mtop">'+ava+'<div><div class="fx-nm">'+esc(name)+'</div>'+(nick?'<span class="fx-nk">'+esc(nick)+'</span> ':'')+(role?'<span class="badge" style="--c:'+c[0]+'">'+esc(role)+'</span>':'')+(age?' <span class="tiny mut">'+esc(age)+'</span>':'')+'</div></div>';
  const kv='<div class="fx-kv fx-kv3">'+[['Starty',g('Starty')],['Bedny',g('Bedny')],['Winrate',g('Winrate')],['🔥 Impact',imp,cls],['Chyběl',g('Chyběl')],['Chyby',g('Chyby')]].map(([l,v,k])=>'<div class="'+(k?'imp '+k:'')+'"><span>'+l+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
  const keep=[...a.children].filter(x=>x!==h&&x!==meta&&x!==tb.parentElement&&!(x.matches('p.small.mut')&&!x.textContent.trim()));
  const det='<details class="fx-all"><summary>Všechna čísla</summary>'+tb.parentElement.outerHTML+'</details>';
  a.innerHTML=top+kv;
  keep.forEach(x=>a.appendChild(x));
  a.insertAdjacentHTML('beforeend',det);
  a.classList.add('fx-mem');
 });
}

// ---------- Detailní statistiky: Průběh sezóny (graf) a Podíl útoků (pruhy) jako v testovací verzi ----------
function seasonChart(ok,tableHtml){
 const t=ok.map(time),best=t.length?Math.min(...t):null;
 return lineChart(ok,[{v:t,c:'#38bdf8',area:true,hl:i=>t[i]===best}],{avg:mean(t),label:'Průběh sezóny'})+
  what('Čára vede od jara k podzimu. Čím výš, tím rychlejší útok. Žlutá tečka je osobák.')+
  '<details class="fx-all" style="margin-top:10px"><summary>Tabulka po měsících</summary>'+tableHtml+'</details>';
}
function shareBars(done){
 const ok=done.filter(counted).length,np=done.filter(r=>r.np).length,rest=Math.max(0,done.length-ok-np);
 return bars([{l:'Platné s časem',v:ok,t:String(ok),c:'#4ade80'},{l:'Neplatné (NP)',v:np,t:String(np),c:'#f87171'},{l:'Bez času / netradiční',v:rest,t:String(rest),c:'#a3a3a3'}])+what('Z '+done.length+' závodů jich '+ok+' mělo platný čas.');
}

// ---------- Tréninkový deník ----------
const TYPY=['Plný útok','Koš','Náběr','Sestřik','Jiné'];
const stars=n=>n>0?'<span class="fx-stars" role="img" aria-label="'+n+' z 5">'+'★'.repeat(n)+'<i>'+'★'.repeat(5-n)+'</i></span>':'';
const isAdm=()=>canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
function denCard(r){
 const al=Array.isArray(r.utoky_list)?r.utoky_list:[],old=attacks(r),n=dosli(r).length;
 let h='<article class="card fx-den"><div class="row between"><div><b>'+esc(r.name)+'</b><div class="mut small">'+day(r.date)+(r.pocasi?' · '+esc(r.pocasi):'')+(n?' · 👥 '+n:'')+(r.focus?' · '+esc(r.focus):'')+'</div></div>'+stars(+r.hodnoceni||0)+'</div>';
 if(r.gril)h+='<p class="fx-gril">🌭 Byl gril!</p>';
 if(al.length)h+='<div class="scroll"><table><tr><th>Typ</th><th>Čas</th><th>Chyba</th><th>Poznámka</th></tr>'+al.map(a=>{
   const note=String(a.pozn||''),vid=/^https:\/\/\S+$/.test(note);
   return '<tr><td>'+esc(a.typ||'')+'</td><td><b>'+(a.cas!==''&&a.cas!=null&&isFinite(+a.cas)?cz(+a.cas):'–')+'</b></td><td>'+esc(a.chyba||'')+'</td><td>'+(vid?'<a href="'+esc(note)+'" target="_blank" rel="noopener">▶ Video</a>':esc(note))+'</td></tr>'}).join('')+'</table></div>';
 else if(old.length)h+='<p class="small">Útoky z časů: '+old.map(a=>'<b>'+cz(a.t)+'</b>').join(' · ')+'</p>';
 if(r.slovo_trenera)h+='<blockquote class="fx-slovo"><span class="small mut">🗣️ Slovo trenéra</span><br>'+esc(r.slovo_trenera)+'</blockquote>';
 if(isAdm())h+='<div class="row"><button type="button" data-fxden="'+esc(r.id)+'">✏️ '+(al.length||r.slovo_trenera||r.hodnoceni?'Upravit zápis':'Zapsat do deníku')+'</button></div>';
 return h+'</article>';
}

// ---------- počasí u tréninků (historická data Open-Meteo) ----------
const WD=['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'];
function whenTxt(d){
 const n=Math.round((new Date(d+'T12:00:00')-new Date(today+'T12:00:00'))/864e5),dt=new Date(d+'T12:00:00'),dd=dt.getDate()+'. '+(dt.getMonth()+1)+'.';
 return n===0?'Dnes':n===1?'Zítra ('+WD[dt.getDay()]+' '+dd+')':n>1&&n<7?WD[dt.getDay()].charAt(0).toUpperCase()+WD[dt.getDay()].slice(1)+' '+dd:n>0?'Za '+n+' dní ('+day(d)+')':day(d);
}
const trWx={},trTried={};let trErr='';
function wxIcon(c){return typeof WMO==='function'?WMO(c)[0]:'🌡️'}
async function loadTrWx(list){
 let fresh=false;
 await Promise.all(list.filter(r=>!(r.id in trWx)&&!trTried[r.id]).map(async r=>{
  trTried[r.id]=1;trWx[r.id]=null;
  const c=(typeof coordsOf==='function'&&coordsOf(r))||HOME,q='latitude='+c[0]+'&longitude='+c[1]+'&daily=weather_code,temperature_2m_max,wind_speed_10m_max&timezone=Europe%2FPrague&start_date='+r.date+'&end_date='+r.date;
  for(const base of ['https://archive-api.open-meteo.com/v1/archive?','https://historical-forecast-api.open-meteo.com/v1/forecast?','https://api.open-meteo.com/v1/forecast?']){
   try{
    const j=await (await fetch(base+q)).json(),y=j&&j.daily;
    if(y&&y.weather_code&&y.weather_code[0]!=null&&y.temperature_2m_max[0]!=null){trWx[r.id]={code:y.weather_code[0],t:y.temperature_2m_max[0],w:y.wind_speed_10m_max[0]};fresh=true;break}
    trErr=(j&&j.reason)||'zdroj nevrátil data pro '+r.date;
   }catch(e){trErr=String(e&&e.message||e)}
  }
  if(!trWx[r.id])delete trWx[r.id];
 }));
 if(fresh){const hs=location.hash.slice(1);if(hs==='denik'&&!$('#dlg')?.open&&typeof render==='function')render()}
}
const wxTxt=r=>{const w=trWx[r.id];return w?wxIcon(w.code)+' '+Math.round(w.t)+' °C':(r.pocasi?esc(r.pocasi):'')};
const alist=r=>Array.isArray(r.utoky_list)?r.utoky_list:[];
const atime=a=>a.cas!==''&&a.cas!=null&&isFinite(+String(a.cas).replace(',','.'))&&+String(a.cas).replace(',','.')>0?+String(a.cas).replace(',','.'):null;
function denRow(r){
 const al=alist(r),ok=al.map(atime).filter(v=>v!=null),old=attacks(r).map(a=>a.t),best=ok.length?Math.min(...ok):old.length?Math.min(...old):null,n=dosli(r).length,cnt=al.length||old.length,np=al.filter(a=>atime(a)==null).length;
 return '<button type="button" class="race" style="--c:#38bdf8" data-fxtr="'+esc(r.id)+'"><div><b>'+day(r.date)+' · '+esc(r.name)+'</b><br><span class="mut small">'+(wxTxt(r)?wxTxt(r)+' · ':'')+cnt+' '+(cnt===1?'útok':cnt>=2&&cnt<5?'útoky':'útoků')+(np?' · '+np+' NP':'')+(n?' · '+n+' lidí':'')+(r.gril?' · 🌭 gril':'')+(window.Tymove?Tymove.hodRadek(r):'')+'</span></div><div class="res">'+stars(+r.hodnoceni||0)+'<div class="mut small">nejlepší '+(best!=null?cz(best)+' s':'–')+'</div></div></button>';
}
function denModal(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 if(!(id in trWx)&&!trTried[id])loadTrWx([r]).then(()=>{if($('#dlg')?.open&&$('#dlg').dataset.den===id)denModal(id)});
 const al=alist(r),old=attacks(r),n=dosli(r).length;
 const W=trWx[r.id],tot=data.tym.filter(m=>!skipAbs(m)).length;
 const kvs=[['Počasí',W?wxIcon(W.code)+' '+Math.round(W.t)+' °C':(r.pocasi||'')],['Vítr',W?Math.round(W.w)+' km/h':''],['Hodnocení',''],['Docházka',n?n+(tot?' / '+tot:''):''],['Gril',r.gril?'🌭 ano':'ne'],['Útoků',al.length||old.length||'']].filter(x=>x[0]==='Hodnocení'?+r.hodnoceni>0:x[1]!=='');
 let h='<div class="row"><span class="mut small">'+day(r.date)+'</span></div><h2>Trénink · '+esc(r.name)+'</h2><div class="fx-kv">'+kvs.map(([k,v])=>'<div><span>'+k+'</span><b>'+(k==='Hodnocení'?stars(+r.hodnoceni):esc(v))+'</b></div>').join('')+'</div>';
 if(al.length)h+='<h3>Jednotlivé útoky</h3><div class="scroll"><table><tr><th>#</th><th>Typ</th><th>Výsledek</th><th>Chyba</th><th>Poznámka</th></tr>'+al.map((a,i)=>{
   const note=String(a.pozn||''),vid=/^https:\/\/\S+$/.test(note),t=atime(a);
   return '<tr><td>'+(i+1)+'</td><td>'+esc(a.typ||'')+'</td><td>'+(t!=null?'<b>'+cz(t)+' s</b>':'<b>NP</b>')+'</td><td>'+(a.chyba?'⚠️ '+esc(a.chyba):'<span class="mut">–</span>')+'</td><td>'+(vid?'<a href="'+esc(note)+'" target="_blank" rel="noopener">▶ Video</a>':esc(note))+'</td></tr>'}).join('')+'</table></div>';
 else if(old.length)h+='<h3>Jednotlivé útoky</h3><p class="small">'+old.map(a=>'<b>'+cz(a.t)+' s</b>').join(' · ')+'</p>';
 if(window.Tymove)h+=Tymove.hodBlok(r);
 if(r.slovo_trenera)h+='<div class="card" style="margin-top:14px"><div class="mut small">🗣️ Slovo trenéra</div><p>'+esc(r.slovo_trenera)+'</p></div>';
 if(isAdm())h+='<div class="row"><button type="button" data-fxden="'+esc(r.id)+'">✏️ '+(al.length||r.slovo_trenera||r.hodnoceni?'Upravit zápis':'Zapsat do deníku')+'</button></div>';
h+='';open(h);$('#dlg').dataset.den=id;
}
function diary(){
 const t=data.zavody.filter(r=>training(r)&&r.date<=today).sort(byDate).reverse();
 loadTrWx(t.slice(0,30));
 let h='<h1>📓 Tréninkový deník</h1><p class="mut">Každý trénink útok po útoku: co se trénovalo, jak to šlo a co řekl trenér.</p>';
 const nx=data.zavody.filter(r=>training(r)&&r.date>today).sort(byDate)[0];
 if(nx&&typeof loadWx==='function')loadWx(nx);
 if(nx)h+='<button type="button" class="card hov fx-next2" data-open="'+esc(nx.id)+'"><span class="lbl">Příští trénink</span><b>'+esc(nx.name)+'</b><span class="mut">'+whenTxt(nx.date)+(nx.place?' · '+esc(nx.place):'')+'</span>'+(typeof wxLine==='function'?wxLine(nx):'')+'</button>';
 const add=isAdm()?'<div class="row"><button class="pri" type="button" data-fxpick>📝 Zapsat trénink</button></div>':'';
 if(!t.length)return h+add+'<section class="card"><p class="mut">Zatím žádný odtrénovaný trénink.'+(isAdm()?' Přidej ho v Kalendáři jako akci typu Trénink.':' Objeví se tu, až první proběhne a správce ho zapíše.')+'</p></section>';
 const nAt=t.reduce((a,r)=>a+(alist(r).length||attacks(r).length),0),rt=t.map(r=>+r.hodnoceni).filter(v=>v>0);
 const times=t.flatMap(r=>alist(r).length?alist(r).map(atime):attacks(r).map(a=>a.t)).filter(v=>v!=null);
 const bad=t.reduce((a,r)=>a+alist(r).filter(x=>x.chyba||atime(x)==null).length,0);
 h+='<div class="tiles">'+tile('🗓️','Tréninků',t.length)+tile('🏃','Celkem útoků',nAt)+tile('⏱️','Průměr útoků',times.length?cz(mean(times))+' s':'–')+tile('⭐','Hodnocení',rt.length?cz(mean(rt),1)+' / 5':'–')+tile('❌','NP / chyby',bad)+tile('🌭','Gril',t.filter(r=>r.gril).length+'×')+'</div>';
 return h+add+'<h2>Zapsané tréninky</h2><div class="stack">'+t.map(denRow).join('')+'</div>'+(trErr&&!t.some(r=>trWx[r.id])?'<p class="mut small">Počasí se nepodařilo stáhnout: '+esc(trErr)+'</p>':'');
}
const arow=a=>'<div class="fx-arow"><select name="typ" aria-label="Typ útoku">'+TYPY.map(o=>'<option'+(o===(a.typ||'Plný útok')?' selected':'')+'>'+o+'</option>').join('')+'</select>'+
 '<input name="cas" inputmode="decimal" autocomplete="off" placeholder="čas" aria-label="Čas" value="'+esc(a.cas??'')+'"><input name="chyba" maxlength="80" placeholder="chyba" aria-label="Chyba" value="'+esc(a.chyba||'')+'">'+
 '<input name="pozn" maxlength="300" placeholder="poznámka nebo odkaz na video" aria-label="Poznámka" value="'+esc(a.pozn||'')+'"><button type="button" data-fxdelrow aria-label="Smazat útok">✕</button></div>';
function pickTraining(){
 if(!isAdm())return;const t=data.zavody.filter(r=>training(r)&&r.date<=today).sort(byDate).reverse();
 $('#dlg').innerHTML='<h2>📝 Zapsat trénink</h2><p class="mut small">Vyber trénink z kalendáře.</p>'+(t.length?'<div class="fx-choice">'+t.map(r=>{const done=(Array.isArray(r.utoky_list)&&r.utoky_list.length)||r.slovo_trenera||r.hodnoceni;return '<button type="button" data-fxden="'+esc(r.id)+'"><b>'+esc(r.name)+(done?' ✓':'')+'</b><span>'+day(r.date)+(done?' · už zapsáno, ťukni pro úpravu':'')+'</span></button>'}).join('')+'</div>':'<p class="mut">V kalendáři zatím není žádný proběhlý trénink. Přidej ho v Kalendáři jako akci typu Trénink.</p>')+'<div class="row"><button type="button" data-close>Zavřít</button></div>';
 if(!$('#dlg').open)$('#dlg').showModal();
}
function denForm(id){
 const r=data.zavody.find(x=>x.id===id);if(!r||!isAdm())return;
 const al=Array.isArray(r.utoky_list)?r.utoky_list:[];
 $('#dlg').innerHTML='<h2>📓 '+esc(r.name)+'</h2><p class="mut">'+day(r.date)+'</p><form id="fxdf" class="rf">'+
  '<label>⭐ Hodnocení<select name="hodnoceni"><option value="">–</option>'+[1,2,3,4,5].map(n=>'<option value="'+n+'"'+(+r.hodnoceni===n?' selected':'')+'>'+'★'.repeat(n)+'</option>').join('')+'</select></label>'+
  '<label>🌦️ Počasí<input name="pocasi" maxlength="60" autocomplete="off" placeholder="např. 18 °C, polojasno" value="'+esc(r.pocasi||'')+'"></label>'+
  '<label class="npl"><input type="checkbox" name="gril"'+(r.gril?' checked':'')+'> Byl gril? 🌭</label>'+
  '<label class="full">🗣️ Slovo trenéra<textarea name="slovo_trenera" rows="3" maxlength="600" placeholder="Co se povedlo, na čem zapracovat…">'+esc(r.slovo_trenera||'')+'</textarea></label>'+
  (()=>{const prev=data.zavody.filter(x=>training(x)&&x.id!==r.id&&x.date<=r.date).sort(byDate).reverse();const pv=k=>r[k]!=null&&String(r[k])!==''?r[k]:(prev.find(x=>x[k]!=null&&String(x[k])!=='')||{})[k]??'';
   const sel=(k,l,opts)=>'<label>'+l+'<select name="'+k+'"><option value="">–</option>'+opts.map(o=>'<option'+(String(pv(k))===o?' selected':'')+'>'+o+'</option>').join('')+'</select></label>',S=['Beton','Asfalt','Tartan','Kostky','Tráva','Umělá tráva'];
   const at=new Set(attendees(r));
   return '<div class="full fx-trmeta"><p class="mut small">Údaje o tréninku (předvyplněno podle minulého tréninku, klidně přepiš)</p><div class="moregrid">'+
    '<label>🕐 Začátek<input name="start" autocomplete="off" placeholder="např. 17:30" value="'+esc(pv('start'))+'"></label>'+sel('variant','Varianta',['3B','2B'])+sel('daytime','Denní / noční',['denní','noční'])+sel('surfaceRun','Povrch náběhu',S)+sel('surface','Povrch dráhy',S)+
    '<label>🚗 Km tam<input name="kmTam" inputmode="decimal" autocomplete="off" value="'+esc(pv('kmTam'))+'"></label><label>🚗 Km zpět<input name="kmZpet" inputmode="decimal" autocomplete="off" value="'+esc(pv('kmZpet'))+'"></label></div>'+
    '<p class="mut small" style="margin-top:10px">Docházka</p><div class="fx-att">'+data.tym.map(m=>'<label class="npl"><input type="checkbox" name="lineup" value="'+esc(m.id)+'"'+(at.has(m.id)?' checked':'')+'> '+esc(m.nick||m.name)+'</label>').join('')+'</div></div>'})()+
  '<div class="full"><p class="mut small">Útoky (typ, čas, chyba, poznámka nebo video)</p><div id="fx-rows">'+(al.length?al:[{}]).map(arow).join('')+'</div><button type="button" data-fxaddrow>+ Přidat útok</button></div>'+
  '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="fx-err" role="alert" class="full"></p></form>';
 if(!$('#dlg').open)$('#dlg').showModal();
 $('#fxdf').onsubmit=async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('.pri');if(btn.disabled)return;
  const rows=[...f.querySelectorAll('.fx-arow')].map(w=>{const g=n=>w.querySelector('[name='+n+']').value.trim(),c=g('cas').replace(',','.');return {typ:g('typ'),cas:c,chyba:g('chyba'),pozn:g('pozn')}}).filter(a=>a.cas!==''||a.chyba||a.pozn);
  if(rows.some(a=>a.cas!==''&&!isFinite(+a.cas)))return $('#fx-err').textContent='Čas piš jen číslem s čárkou, třeba 17,2.';
  const o={...r,hodnoceni:f.hodnoceni.value,pocasi:f.pocasi.value.trim(),gril:f.gril.checked,slovo_trenera:f.slovo_trenera.value.trim(),utoky_list:rows};for(const k of ['start','variant','daytime','surfaceRun','surface'])o[k]=f[k].value.trim();for(const k of ['kmTam','kmZpet']){const v=String(f[k].value).replace(',','.').trim();o[k]=v}o.km=(+o.kmTam||0)+(+o.kmZpet||0);o.lineup=[...f.querySelectorAll('input[name=lineup]:checked')].map(x=>x.value);delete o.id;
  btn.disabled=true;try{await db.doc('zavody/'+r.id).set(o);$('#dlg').close()}catch{btn.disabled=false;$('#fx-err').textContent='Uložení se nepovedlo. Zkus to znovu.'}
 };
}
document.addEventListener('click',e=>{
 if(document.body.classList.contains('upr-txt'))return;
 const t=e.target,q=s=>t.closest(s);let b;
 if(b=q('[data-fxcal]'))calDlg(b.dataset.fxcal);
 else if(b=q('[data-fxpre2]'))pre(b.dataset.fxpre2);
 else if(b=q('[data-fxpre]'))aiToggle(b);
 else if(b=q('[data-fxics]'))icsExport(b.dataset.fxics,b.dataset.fxid);
 else if(q('[data-fxpick]'))pickTraining();
 else if(b=q('[data-fxtr]'))denModal(b.dataset.fxtr);
 else if(b=q('[data-fxden]'))denForm(b.dataset.fxden);
 else if(q('[data-fxaddrow]'))$('#fx-rows')?.insertAdjacentHTML('beforeend',arow({}));
 else if(b=q('[data-fxdelrow]')){const rs=$('#fx-rows');if(rs&&rs.children.length>1)b.closest('.fx-arow').remove();else b.closest('.fx-arow').querySelectorAll('input').forEach(i=>i.value='')}
});

window.Fx={bars,lineChart,what,seasonChart,shareBars,restyleTeam,mapBars,raceHero,chart,podium,teamTop,impactHtml,surfBtn,detailBtns,farthest,mapExtras,diary,loadWxFor:loadTrWx,wxTxt};
})();

// ---------- Všechna okna: křížek vpravo nahoře a dole tlačítko Zavřít ----------
(function(){
 const d=document.getElementById('dlg');if(!d||!window.MutationObserver)return;
 const fix=()=>{
  if(!d.querySelector(':scope>.dlg-x')){const x=document.createElement('button');x.type='button';x.className='dlg-x';x.setAttribute('aria-label','Zavřít');x.setAttribute('data-fxclose','');x.textContent='✕';d.prepend(x)}
  const hasClose=[...d.querySelectorAll('button')].some(b=>!b.classList.contains('dlg-x')&&/^(zavřít|zrušit|zpět|storno)/i.test(b.textContent.trim()));
  if(!hasClose&&!d.querySelector('form,.xvyz')&&!d.querySelector(':scope>.dlg-bot')){const r=document.createElement('div');r.className='row dlg-bot';r.innerHTML='<button type="button" data-fxclose>Zavřít</button>';d.append(r)}
 };
 new MutationObserver(fix).observe(d,{childList:true});
})();
