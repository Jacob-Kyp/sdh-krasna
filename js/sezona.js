/* Přehled sezóny (veřejná stránka ke sdílení) a nábor ("Chci se přidat") */
/* global data,esc,day,today,tbl,races,ran,counted,time,fmt,sec,result,leagueLabel,catOf,tile,canWrite,asVisitor,sb,render,pts,ptsF,training,$ */
(function(){
const yearsOf=()=>[...new Set(races().filter(r=>ran(r)&&!training(r)).map(r=>String(r.date).slice(0,4)))].sort();
const hashYear=()=>{const m=location.hash.match(/^#sezona-(\d{4})/);return m?m[1]:null};
const medalIcon=rk=>+rk===1?'🥇':+rk===2?'🥈':+rk===3?'🥉':'';
function page(){
 const ys=yearsOf(),y=ys.includes(hashYear())?hashYear():(ys[ys.length-1]||today.slice(0,4));
 const all=races().filter(r=>ran(r)&&!training(r)&&String(r.date).startsWith(y)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const cats=['muzi','dorost'].filter(c=>all.some(r=>catOf(r)===c)),cn=c=>c==='dorost'?'Dorost':'Muži';
 const km=all.reduce((a,r)=>a+(+r.km||0),0);
 let h='<section class="card ahero"><img src="obrazky/erb.png" alt="Znak" class="aerb"><h1>Sezóna '+esc(y)+'</h1><p class="mut">SDH Krásná · požární sport</p></section>';
 h+='<div class="row sz-bar">'+ys.slice().reverse().map(v=>'<a class="sz-y'+(v===y?' on':'')+'" href="#sezona-'+v+'">'+v+'</a>').join('')+'<button type="button" class="small" data-share="sezona-'+esc(y)+'" data-title="Sezóna '+esc(y)+'">🔗 Sdílet odkaz</button><button type="button" class="small" data-szprint>🖨️ Tisk / PDF</button></div>';
 if(!all.length)return h+'<section class="card"><p class="mut">V roce '+esc(y)+' zatím nemáme odběhnuté žádné soutěže.</p></section>';
 for(const c of cats){
  const d=all.filter(r=>catOf(r)===c),t=d.filter(counted).map(time),best=t.length?Math.min(...t):null,avg=t.length?t.reduce((a,b)=>a+b,0)/t.length:null;
  const cnt=k=>d.filter(r=>+r.rank===k).length,bedny=cnt(1)+cnt(2)+cnt(3);
  h+=(cats.length>1?'<h2>'+cn(c)+'</h2>':'')+'<div class="tiles">'+tile('🏁','Soutěží',d.length)+tile('🏅','Na bedně',bedny+'×','<div class="small mut">🥇 '+cnt(1)+' · 🥈 '+cnt(2)+' · 🥉 '+cnt(3)+'</div>')+tile('🏆','Nejlepší čas',best!=null?fmt(best)+' s':'–')+tile('⏱️','Průměr',avg!=null?fmt(avg)+' s':'–')+tile('✅','Platné útoky',d.length?Math.round(d.filter(r=>!r.np).length/d.length*100)+' %':'–')+'</div>';
 }
 if(km>0)h+='<p class="mut small" style="margin:8px 2px">Na soutěže jsme za sezónu najeli přibližně '+Math.round(km).toLocaleString('cs-CZ')+' km.</p>';
 const lg=[...new Set(all.map(r=>leagueLabel(r)||'Pohárová soutěž'))].map(l=>{const g=all.filter(r=>(leagueLabel(r)||'Pohárová soutěž')===l),t=g.filter(counted).map(time),rk=g.map(r=>+r.rank).filter(x=>x>0),p=g.reduce((a,r)=>a+pts(r),0);
  return [esc(l),g.length,t.length?fmt(Math.min(...t))+' s':'–',rk.length?Math.min(...rk)+'.':'–',p?ptsF(p):'–']});
 h+='<section class="card"><h2>Podle lig</h2>'+tbl(['Liga','Soutěží','Nejlepší čas','Nejlepší místo','Body'],lg)+'</section>';
 h+='<section class="card"><h2>Všechny soutěže</h2>'+tbl(['Datum','Soutěž','Čas','Místo'],all.map(r=>[day(r.date),esc(r.name)+(catOf(r)==='dorost'?' <span class="mut small">(dorost)</span>':'')+'<div class="mut small">'+esc(leagueLabel(r)||'Pohárová soutěž')+'</div>','<b>'+result(r)+(r.np||r.text||time(r)==null?'':' s')+'</b>',(medalIcon(r.rank)+' '+(+r.rank>0?r.rank+'.':'–')).trim()+(+r.leagueRank>0?' <span class="mut small">(liga '+esc(r.leagueRank)+'.)</span>':'')]))+'</section>';
 return h;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-szprint]'))window.print()});

/* ---------- Nábor ---------- */
const N={rows:null,loading:false,sent:false};
async function load(){
 if(!canWrite||!sb||N.loading||N.rows)return;N.loading=true;
 try{const {data:r,error}=await sb.from('nabor').select('*').order('created_at',{ascending:false}).limit(100);N.rows=error?[]:r||[]}catch{N.rows=[]}
 N.loading=false;render();
}
const admin=()=>canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
function form(){
 if(admin())return '';
 if(N.sent)return '<section class="card"><h2>✋ Chci se přidat</h2><p>Díky! Ozveme se ti co nejdřív. 🚒</p></section>';
 return '<section class="card"><h2>✋ Chci se přidat</h2><p class="mut small">Zanech nám na sebe kontakt a my se ti ozveme. Přijít se podívat na trénink můžeš kdykoli.</p>'+
  '<form id="nbf" class="lgf" style="max-width:520px"><input name="jmeno" required maxlength="80" minlength="2" placeholder="Jméno a příjmení" aria-label="Jméno"><input name="kontakt" required maxlength="120" minlength="5" placeholder="Telefon nebo e-mail" aria-label="Kontakt"><input name="vek" maxlength="20" placeholder="Věk (nepovinné)" aria-label="Věk"><textarea name="zprava" rows="3" maxlength="500" placeholder="Něco o sobě (nepovinné)" aria-label="Zpráva"></textarea><input name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0"><button class="pri lgo">Odeslat</button><p id="nberr" role="alert" class="small" style="margin:0"></p></form></section>';
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='nbf')return;e.preventDefault();
 const f=e.target,m=$('#nberr');if(f.web.value)return;
 try{if(Date.now()-(+localStorage.getItem('nbts')||0)<60000){m.textContent='Chvilku počkej a zkus to znovu.';return}}catch{}
 if(!sb){m.textContent='Odeslání teď nejde.';return}
 f.querySelector('button').disabled=true;
 const rec={jmeno:f.jmeno.value.trim(),kontakt:f.kontakt.value.trim(),vek:f.vek.value.trim()||null,zprava:f.zprava.value.trim()||null};
 try{const {error}=await sb.from('nabor').insert(rec);if(error)throw error;try{localStorage.setItem('nbts',String(Date.now()))}catch{}N.sent=true;render()}
 catch{m.textContent='Odeslání se nepovedlo. Zkus to prosím později nebo se ozvi na kontakt výše.';f.querySelector('button').disabled=false}
});
function list(){
 if(!admin())return '';load();
 if(!N.rows)return '<section class="card"><h2>📩 Zájemci o nábor</h2><p class="mut">Načítám…</p></section>';
 const open=N.rows.filter(x=>!x.vyrizeno).length;
 return '<section class="card"><h2>📩 Zájemci o nábor'+(open?' <small class="mut">('+open+' nových)</small>':'')+'</h2>'+(N.rows.length?'<div class="stack">'+N.rows.map(x=>'<div class="card" style="'+(x.vyrizeno?'opacity:.6':'')+'"><b>'+esc(x.jmeno)+'</b>'+(x.vek?' <span class="mut small">· '+esc(x.vek)+'</span>':'')+'<div>'+esc(x.kontakt)+'</div>'+(x.zprava?'<p class="small">'+esc(x.zprava)+'</p>':'')+'<div class="mut small">'+new Date(x.created_at).toLocaleDateString('cs-CZ')+'</div><div class="row"><button class="small" data-nbdone="'+esc(x.id)+'">'+(x.vyrizeno?'↩ Vrátit mezi nové':'✓ Vyřízeno')+'</button><button class="small" data-nbdel="'+esc(x.id)+'">Smazat</button></div></div>').join('')+'</div>':'<p class="mut">Zatím se nikdo nepřihlásil.</p>')+'</section>';
}
document.addEventListener('click',async e=>{
 const d=e.target.closest('[data-nbdone]'),x=e.target.closest('[data-nbdel]');if(!d&&!x||!canWrite)return;
 try{
  if(d){const r=N.rows.find(v=>v.id===d.dataset.nbdone);await sb.from('nabor').update({vyrizeno:!r.vyrizeno}).eq('id',r.id);r.vyrizeno=!r.vyrizeno}
  else{if(!confirm('Smazat tohoto zájemce?'))return;await sb.from('nabor').delete().eq('id',x.dataset.nbdel);N.rows=N.rows.filter(v=>v.id!==x.dataset.nbdel)}
  render();
 }catch{}
});
function dashCard(){
 if(!admin())return '';load();
 const n=(N.rows||[]).filter(x=>!x.vyrizeno).length;if(!n)return '';
 return '<a class="card" href="#onas" style="display:block;margin:12px 0">📩 <b>'+n+' '+(n===1?'nový zájemce':n<5?'noví zájemci':'nových zájemců')+'</b> o nábor · <span class="mut">otevřít</span></a>';
}
window.Sezona={page,form,list,dashCard};
})();
