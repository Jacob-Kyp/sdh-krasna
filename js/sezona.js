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
 let h=zpetSem(false)+'<section class="card ahero"><img src="obrazky/erb.png" alt="Znak" class="aerb"><h1>Sezóna '+esc(y)+'</h1><p class="mut">SDH Krásná · požární sport</p></section>';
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
const DEF_FORM={nadpis:'✋ Chci se přidat',popis:'Zanech nám na sebe kontakt a my se ti ozveme. Přijít se podívat na trénink můžeš kdykoli.',tlacitko:'Odeslat',podekovani:'Díky! Ozveme se ti co nejdřív. 🚒',pole:[
 {id:'jmeno',label:'Jméno a příjmení',typ:'text',povinne:true},{id:'kontakt',label:'Telefon nebo e-mail',typ:'text',povinne:true},{id:'vek',label:'Věk (nepovinné)',typ:'text',povinne:false},{id:'zprava',label:'Něco o sobě (nepovinné)',typ:'textarea',povinne:false}]};
const cfg=()=>{const c=data.nastaveni.find(x=>x.id==='nabor_form')||{};return {...DEF_FORM,...c,pole:Array.isArray(c.pole)&&c.pole.length?c.pole:DEF_FORM.pole}};
const TYPY=[['text','Krátký text'],['textarea','Delší text'],['tel','Telefon'],['email','E-mail'],['select','Výběr z možností']];
function fieldHtml(f,i){
 const nm='f'+i,req=f.povinne?' required':'',lb=esc(f.label||'');
 if(f.typ==='textarea')return '<textarea name="'+nm+'" rows="3" maxlength="800"'+req+' placeholder="'+lb+'" aria-label="'+lb+'"></textarea>';
 if(f.typ==='select')return '<select name="'+nm+'"'+req+' aria-label="'+lb+'"><option value="">'+lb+(f.povinne?'':' (nepovinné)')+'</option>'+String(f.volby||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>';
 return '<input name="'+nm+'" type="'+(f.typ==='tel'?'tel':f.typ==='email'?'email':'text')+'" maxlength="200"'+req+' placeholder="'+lb+'" aria-label="'+lb+'">';
}
function form(){
 const c=cfg();
 if(admin())return '<section class="card"><h2>'+esc(c.nadpis)+'</h2><p class="mut small">Takhle vidí formulář návštěvníci. Ty ho vidíš jako správce jen v úpravách.</p><div class="row"><button class="pri" data-nbedit>✏️ Upravit nábor. formulář</button></div></section>';
 if(N.sent)return '<section class="card"><h2>'+esc(c.nadpis)+'</h2><p>'+esc(c.podekovani)+'</p></section>';
 return '<section class="card"><h2>'+esc(c.nadpis)+'</h2>'+(c.popis?'<p class="mut small">'+esc(c.popis)+'</p>':'')+
  '<form id="nbf" class="lgf" style="max-width:520px">'+c.pole.map(fieldHtml).join('')+'<input name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0"><button class="pri lgo">'+esc(c.tlacitko||'Odeslat')+'</button><p id="nberr" role="alert" class="small" style="margin:0"></p></form></section>';
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='nbf')return;e.preventDefault();
 const f=e.target,m=$('#nberr'),c=cfg();if(f.web.value)return;
 try{if(Date.now()-(+localStorage.getItem('nbts')||0)<60000){m.textContent='Chvilku počkej a zkus to znovu.';return}}catch{}
 if(!sb){m.textContent='Odeslání teď nejde.';return}
 f.querySelector('button').disabled=true;
 const odp={},rec={};
 c.pole.forEach((p,i)=>{const v=String(f['f'+i].value||'').trim();if(!v)return;odp[p.label||('Pole '+(i+1))]=v;if(['jmeno','kontakt','vek','zprava'].includes(p.id))rec[p.id]=v});
 rec.odpovedi=odp;
 try{const {error}=await sb.from('nabor').insert(rec);if(error)throw error;try{localStorage.setItem('nbts',String(Date.now()))}catch{}N.sent=true;render()}
 catch{m.textContent='Odeslání se nepovedlo. Zkus to prosím později nebo se ozvi na kontakt výše.';f.querySelector('button').disabled=false}
});
/* ---------- Editor formuláře (správce) ---------- */
const rowEd=(p,i)=>'<div class="card nbe" data-id="'+esc(p.id||'')+'" style="margin:8px 0"><label class="full">Název pole<input name="label" value="'+esc(p.label||'')+'" maxlength="80"></label><div class="row"><label>Typ<select name="typ">'+TYPY.map(([k,l])=>'<option value="'+k+'"'+(p.typ===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label><label class="npl"><input type="checkbox" name="povinne"'+(p.povinne?' checked':'')+'> Povinné</label></div><label class="full" data-volby'+(p.typ==='select'?'':' hidden')+'>Možnosti (oddělené čárkou)<input name="volby" value="'+esc(p.volby||'')+'" maxlength="300"></label><div class="row"><button type="button" class="small" data-nbup>↑</button><button type="button" class="small" data-nbdn>↓</button><button type="button" class="small" data-nbrm>🗑️ Odebrat</button></div></div>';
function editor(){
 const c=cfg();
 $('#dlg').innerHTML='<h2>Nábor: úprava formuláře</h2><form id="nbef"><label class="full">Nadpis<input name="nadpis" value="'+esc(c.nadpis)+'" maxlength="80"></label><label class="full">Úvodní text<textarea name="popis" rows="3" maxlength="400">'+esc(c.popis)+'</textarea></label><label class="full">Text tlačítka<input name="tlacitko" value="'+esc(c.tlacitko)+'" maxlength="30"></label><label class="full">Poděkování po odeslání<input name="podekovani" value="'+esc(c.podekovani)+'" maxlength="200"></label><h3>Pole formuláře</h3><div id="nbrows">'+c.pole.map(rowEd).join('')+'</div><div class="row"><button type="button" data-nbadd>+ Přidat pole</button></div><div class="row full"><button class="pri">Uložit</button><button type="button" data-nbreset>Obnovit výchozí</button></div><p id="nbeerr" role="alert" class="small"></p></form>';
 $('#dlg').showModal();
}
const readRows=()=>[...document.querySelectorAll('#nbrows .nbe')].map(r=>{const g=n=>r.querySelector('[name='+n+']');const id0=r.dataset.id;return {id:id0||('f'+Math.random().toString(36).slice(2,8)),label:g('label').value.trim(),typ:g('typ').value,povinne:g('povinne').checked,volby:g('volby').value.trim()}}).filter(p=>p.label);
document.addEventListener('click',e=>{
 if(!canWrite)return;
 if(e.target.closest('[data-nbedit]')){editor();return}
 const row=e.target.closest('#nbrows .nbe');
 if(e.target.closest('[data-nbadd]')){$('#nbrows').insertAdjacentHTML('beforeend',rowEd({label:'',typ:'text',povinne:false},0));return}
 if(row&&e.target.closest('[data-nbrm]')){row.remove();return}
 if(row&&e.target.closest('[data-nbup]')){if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);return}
 if(row&&e.target.closest('[data-nbdn]')){if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);return}
 if(e.target.closest('[data-nbreset]')){if(confirm('Obnovit výchozí formulář? Vlastní úpravy se ztratí.'))db.doc('nastaveni/nabor_form').set({id:'nabor_form',...DEF_FORM}).then(()=>$('#dlg').close());return}
});
document.addEventListener('change',e=>{const r=e.target.closest('#nbrows .nbe');if(r&&e.target.name==='typ')r.querySelector('[data-volby]').hidden=e.target.value!=='select'});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='nbef')return;e.preventDefault();
 const f=e.target,pole=readRows();
 if(!pole.length){$('#nbeerr').textContent='Formulář musí mít aspoň jedno pole.';return}
 // zachovat id výchozích polí podle pořadí názvů
 try{await db.doc('nastaveni/nabor_form').set({nadpis:f.nadpis.value.trim()||DEF_FORM.nadpis,popis:f.popis.value.trim(),tlacitko:f.tlacitko.value.trim()||'Odeslat',podekovani:f.podekovani.value.trim()||DEF_FORM.podekovani,pole});$('#dlg').close()}
 catch(err){$('#nbeerr').textContent=err&&err.expired?err.message:'Uložení se nepovedlo.'}
});
function head(o){
 const ord=cfg().pole.map(p=>p.label||''),pos=k=>{const i=ord.indexOf(k);return i<0?999:i};
 const e=Object.entries(o).sort((x,y)=>pos(x[0])-pos(y[0]));
 let n=e.find(([k])=>/jm[eé]no|name/i.test(k)),a=e.find(([k])=>/v[eě]k|age/i.test(k));
 if(!n)n=e.find(([k])=>k!==(a&&a[0]));
 const rest=e.filter(t=>t!==n&&t!==a);
 return '<b>'+esc(n?n[1]:'')+'</b>'+(a&&a!==n?' <span class="mut small">· '+esc(a[1])+'</span>':'')+rest.map(([k,v])=>'<div class="small"><span class="mut">'+esc(k)+':</span> '+esc(v)+'</div>').join('')
}
function list(){
 if(!admin())return '';load();
 if(!N.rows)return '<section class="card"><h2>📩 Zájemci o nábor</h2><p class="mut">Načítám…</p></section>';
 const open=N.rows.filter(x=>!x.vyrizeno).length;
 return '<section class="card"><h2>📩 Zájemci o nábor'+(open?' <small class="mut">('+open+' nových)</small>':'')+'</h2>'+(N.rows.length?'<div class="stack">'+N.rows.map(x=>'<div class="card" style="'+(x.vyrizeno?'opacity:.6':'')+'">'+(x.odpovedi&&Object.keys(x.odpovedi).length?head(x.odpovedi):'<b>'+esc(x.jmeno||'')+'</b>'+(x.vek?' <span class="mut small">· '+esc(x.vek)+'</span>':'')+'<div>'+esc(x.kontakt||'')+'</div>'+(x.zprava?'<p class="small">'+esc(x.zprava)+'</p>':''))+'<div class="mut small">'+new Date(x.created_at).toLocaleDateString('cs-CZ')+'</div><div class="row"><button class="small" data-nbdone="'+esc(x.id)+'">'+(x.vyrizeno?'↩ Vrátit mezi nové':'✓ Vyřízeno')+'</button><button class="small" data-nbdel="'+esc(x.id)+'">Smazat</button></div></div>').join('')+'</div>':'<p class="mut">Zatím se nikdo nepřihlásil.</p>')+'</section>';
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
const openCount=()=>{if(!admin())return 0;load();return(N.rows||[]).filter(x=>!x.vyrizeno).length};
// průběžné hlídání (js/zive.js): stáhne zájemce znovu a řekne, jestli někdo přibyl
async function obnov(){
 if(!admin()||!sb||N.loading)return {};if(!N.rows){await load();return {}}
 const {data:r,error}=await sb.from('nabor').select('*').order('created_at',{ascending:false}).limit(100);if(error||!r||JSON.stringify(r)===JSON.stringify(N.rows))return {};
 const zn=new Set(N.rows.map(x=>x.id)),nove=r.filter(x=>!zn.has(x.id)&&!x.vyrizeno);N.rows=r;
 return {zmena:true,sekce:'Nábor',zprava:nove.length>1?'✋ Noví zájemci o nábor: '+nove.length:nove.length?'✋ Nový zájemce o nábor'+(nove[0].jmeno?': '+nove[0].jmeno:''):''};
}
window.Sezona={page,form,list,dashCard,openCount,obnov};
})();
