/* 💬 Zpětná vazba: tlačítko vpravo dole pro lidi bez práv + přehled pro správce */
/* global esc,canWrite,asVisitor,sb,render,$ */
(function(){
const admin=()=>canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const V={rows:null,loading:false};
const DEF={nadpis:'💬 Zpětná vazba',popis:'Pomoz nám web zlepšit. Zabere to minutu a všechno je nepovinné.',tlacitko:'Odeslat zpětnou vazbu',podekovani:'Díky! 🙌 Zpětnou vazbu jsme dostali. Každý nápad nám pomáhá.',pole:[
 {id:'hod',label:'Jak se ti web líbí?',typ:'stars',povinne:false},
 {id:'pouziva',label:'Co na webu používáš nejvíc?',typ:'checks',povinne:false,volby:'Výsledky a závody, Kalendář, Statistiky, Zábava a hry, Galerie, Náš tým, Mapa'},
 {id:'libi',label:'Co se ti na webu líbí?',typ:'textarea',povinne:false},
 {id:'zlepsit',label:'Co by šlo zlepšit nebo co ti chybí?',typ:'textarea',povinne:false},
 {id:'chyba',label:'Našel jsi chybu nebo něco, co nefunguje?',typ:'textarea',povinne:false},
 {id:'zarizeni',label:'Na čem web nejčastěji otevíráš?',typ:'radio',povinne:false,volby:'Telefon, Počítač, Tablet'},
 {id:'kontakt',label:'Chceš odpověď? Nech nám e-mail nebo telefon',typ:'text',povinne:false}]};
const cfg=()=>{const c=(typeof data!=='undefined'&&data.nastaveni||[]).find(x=>x.id==='vazba_form')||{};return {...DEF,...c,pole:Array.isArray(c.pole)&&c.pole.length?c.pole:DEF.pole}};
const TYPY=[['stars','Hodnocení hvězdičkami'],['checks','Zaškrtávací možnosti'],['radio','Výběr jedné možnosti'],['text','Krátký text'],['textarea','Delší text']];
const opts=f=>String(f.volby||'').split(',').map(x=>x.trim()).filter(Boolean);
const STAR=n=>'★'.repeat(n)+'☆'.repeat(5-n);

function fieldHtml(f,i){
 const nm='f'+i,lb=esc(f.label||''),req=f.povinne?' required':'';
 const leg=t=>'<fieldset><legend>'+lb+(f.povinne?' *':'')+'</legend>'+t+'</fieldset>';
 if(f.typ==='stars')return leg('<div class="vz-stars" role="radiogroup">'+[5,4,3,2,1].map(n=>'<label><input type="radio" name="'+nm+'" value="'+n+'"'+(f.povinne&&n===5?' required':'')+'><span aria-label="'+n+' z 5">★</span></label>').join('')+'</div>');
 if(f.typ==='checks')return leg('<div class="checks">'+opts(f).map(o=>'<label><input type="checkbox" name="'+nm+'" value="'+esc(o)+'">'+esc(o)+'</label>').join('')+'</div>');
 if(f.typ==='radio')return leg('<div class="checks">'+opts(f).map((o,k)=>'<label><input type="radio" name="'+nm+'" value="'+esc(o)+'"'+(f.povinne&&!k?' required':'')+'>'+esc(o)+'</label>').join('')+'</div>');
 if(f.typ==='textarea')return '<label class="full">'+lb+(f.povinne?' *':'')+'<textarea name="'+nm+'" rows="3" maxlength="800"'+req+'></textarea></label>';
 return '<label class="full">'+lb+(f.povinne?' *':'')+'<input name="'+nm+'" maxlength="200" autocomplete="off"'+req+'></label>';
}
function open(){
 const d=$('#dlg');if(!d)return;const c=cfg();
 d.innerHTML='<h2 style="margin:6px 0 4px">'+esc(c.nadpis)+'</h2>'+(c.popis?'<p class="mut small" style="margin:0 0 12px">'+esc(c.popis)+'</p>':'')+
 '<form id="vzf" class="vzf">'+c.pole.map(fieldHtml).join('')+
 '<input name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">'+
 '<button class="pri">'+esc(c.tlacitko||'Odeslat')+'</button><p id="vzerr" role="alert" class="small" style="margin:0"></p></form>';
 d.showModal();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-vazba]'))open()});

document.addEventListener('submit',async e=>{
 if(e.target.id!=='vzf')return;e.preventDefault();
 const f=e.target,m=$('#vzerr'),c=cfg();if(f.web.value)return;
 const o={},rec={};let any=false;
 c.pole.forEach((p,i)=>{
  const nm='f'+i;let v='';
  if(p.typ==='checks')v=[...f.querySelectorAll('[name='+nm+']:checked')].map(x=>x.value).join(', ');
  else if(p.typ==='radio'||p.typ==='stars')v=(f.querySelector('[name='+nm+']:checked')||{}).value||'';
  else v=String(f[nm].value||'').trim();
  if(!v)return;any=true;
  if(p.typ==='stars'){if(rec.hodnoceni==null)rec.hodnoceni=+v;else o[p.label||p.id]=v+' / 5';return}
  if(p.id==='kontakt'){rec.kontakt=v.slice(0,200);return}
  if(p.id==='zarizeni'){rec.zarizeni=v.slice(0,40);return}
  o[p.label||p.id]=v;
 });
 if(!any){m.textContent='Vyplň aspoň jednu odpověď.';return}
 try{if(Date.now()-(+localStorage.getItem('vzts')||0)<60000){m.textContent='Chvilku počkej a zkus to znovu.';return}}catch{}
 if(!sb){m.textContent='Odeslání teď nejde.';return}
 const b=f.querySelector('button.pri');b.disabled=true;rec.odpovedi=o;
 try{
  const {error}=await sb.from('zpetna_vazba').insert(rec);if(error)throw error;
  try{localStorage.setItem('vzts',String(Date.now()))}catch{}
  $('#dlg').innerHTML='<h2 style="text-align:center;margin:18px 0 8px">'+esc(c.podekovani)+'</h2><div class="row" style="justify-content:center"><button type="button" class="pri" onclick="document.getElementById(\'dlg\').close()">Zavřít</button></div>';
 }catch{b.disabled=false;m.textContent='Odeslání se nepovedlo. Zkus to prosím později.'}
});

/* ---------- editor formuláře (správce) ---------- */
const rowEd=p=>'<div class="card nbe" data-id="'+esc(p.id||'')+'" style="margin:8px 0"><label class="full">Otázka<input name="label" value="'+esc(p.label||'')+'" maxlength="120"></label><div class="row"><label>Typ<select name="typ">'+TYPY.map(([k,l])=>'<option value="'+k+'"'+(p.typ===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label><label class="npl"><input type="checkbox" name="povinne"'+(p.povinne?' checked':'')+'> Povinné</label></div><label class="full" data-volby'+(p.typ==='checks'||p.typ==='radio'?'':' hidden')+'>Možnosti (oddělené čárkou)<input name="volby" value="'+esc(p.volby||'')+'" maxlength="400"></label><div class="row"><button type="button" class="small" data-vzup>↑</button><button type="button" class="small" data-vzdn>↓</button><button type="button" class="small" data-vzrm>🗑️ Odebrat</button></div></div>';
function editor(){
 const c=cfg();
 $('#dlg').innerHTML='<h2>Zpětná vazba: úprava formuláře</h2><form id="vzef"><label class="full">Nadpis<input name="nadpis" value="'+esc(c.nadpis)+'" maxlength="80"></label><label class="full">Úvodní text<textarea name="popis" rows="3" maxlength="400">'+esc(c.popis)+'</textarea></label><label class="full">Text tlačítka<input name="tlacitko" value="'+esc(c.tlacitko)+'" maxlength="40"></label><label class="full">Poděkování po odeslání<input name="podekovani" value="'+esc(c.podekovani)+'" maxlength="200"></label><h3>Otázky</h3><div id="vzrows">'+c.pole.map(rowEd).join('')+'</div><div class="row"><button type="button" data-vzadd>+ Přidat otázku</button></div><div class="row full"><button class="pri">Uložit</button><button type="button" data-vzreset>Obnovit výchozí</button></div><p id="vzeerr" role="alert" class="small"></p></form>';
 $('#dlg').showModal();
}
const readRows=()=>[...document.querySelectorAll('#vzrows .nbe')].map(r=>{const g=n=>r.querySelector('[name='+n+']');return {id:r.dataset.id||('f'+Math.random().toString(36).slice(2,8)),label:g('label').value.trim(),typ:g('typ').value,povinne:g('povinne').checked,volby:g('volby').value.trim()}}).filter(p=>p.label);
document.addEventListener('change',e=>{const r=e.target.closest('#vzrows .nbe');if(r&&e.target.name==='typ'){const t=e.target.value;r.querySelector('[data-volby]').hidden=!(t==='checks'||t==='radio')}});
document.addEventListener('click',e=>{
 if(!admin())return;
 if(e.target.closest('[data-vzedit]')){editor();return}
 const row=e.target.closest('#vzrows .nbe');
 if(e.target.closest('[data-vzadd]')){$('#vzrows').insertAdjacentHTML('beforeend',rowEd({label:'',typ:'text',povinne:false}));return}
 if(row&&e.target.closest('[data-vzrm]')){row.remove();return}
 if(row&&e.target.closest('[data-vzup]')){if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);return}
 if(row&&e.target.closest('[data-vzdn]')){if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);return}
 if(e.target.closest('[data-vzreset]')){if(confirm('Obnovit výchozí formulář? Vlastní úpravy se ztratí.'))db.doc('nastaveni/vazba_form').set({id:'vazba_form',...DEF}).then(()=>$('#dlg').close()).catch(err=>{$('#vzeerr').textContent=err&&err.expired?err.message:'Uložení se nepovedlo.'});return}
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='vzef')return;e.preventDefault();
 const f=e.target,pole=readRows();
 if(!pole.length){$('#vzeerr').textContent='Formulář musí mít aspoň jednu otázku.';return}
 try{await db.doc('nastaveni/vazba_form').set({id:'vazba_form',nadpis:f.nadpis.value.trim()||DEF.nadpis,popis:f.popis.value.trim(),tlacitko:f.tlacitko.value.trim()||DEF.tlacitko,podekovani:f.podekovani.value.trim()||DEF.podekovani,pole});$('#dlg').close()}
 catch(err){$('#vzeerr').textContent=err&&err.expired?err.message:'Uložení se nepovedlo.'}
});

/* plovoucí tlačítko jen pro lidi bez práv */
function fab(){
 let b=document.getElementById('vz-fab');
 if(admin()){if(b)b.remove();return}
 if(b)return;
 b=document.createElement('button');b.id='vz-fab';b.type='button';b.setAttribute('data-vazba','');b.setAttribute('aria-label','Zpětná vazba');b.innerHTML='<span aria-hidden="true">💬</span><span class="vz-t">Zpětná vazba</span>';
 document.body.appendChild(b);
}
setInterval(fab,1000);
document.addEventListener('DOMContentLoaded',fab);
fab();

/* ---------- přehled pro správce ---------- */
async function load(){
 if(!admin()||!sb||V.loading||V.rows)return;V.loading=true;
 try{const {data:r,error}=await sb.from('zpetna_vazba').select('*').order('created_at',{ascending:false}).limit(200);V.rows=error?[]:r||[]}catch{V.rows=[]}
 V.loading=false;render();
}
function list(){
 if(!admin())return '';load();
 if(!V.rows)return '<section class="card"><h2>💬 Zpětná vazba</h2><p class="mut">Načítám…</p></section>';
 const open=V.rows.filter(x=>!x.vyrizeno).length,h=V.rows.map(x=>x.hodnoceni).filter(Boolean),avg=h.length?h.reduce((a,b)=>a+b,0)/h.length:null;
 const ord=cfg().pole.map(p=>p.label||''),pos=k=>{const i=ord.indexOf(k);return i<0?999:i};
 const dev={telefon:'📱 telefon',pocitac:'💻 počítač','počítač':'💻 počítač',tablet:'tablet'};
 return '<section class="card"><h2>💬 Zpětná vazba'+(open?' <small class="mut">('+open+' nových)</small>':'')+'</h2><div class="row" style="margin:0 0 10px"><button class="pri small" data-vzedit>✏️ Upravit formulář zpětné vazby</button></div>'+
  (avg?'<p class="mut small" style="margin:0 0 8px">Průměrné hodnocení <b style="color:var(--accent)">'+avg.toFixed(1).replace('.',',')+' / 5</b> z '+h.length+' hodnocení</p>':'')+
  (V.rows.length?'<div class="stack">'+V.rows.map(x=>'<div class="card" style="'+(x.vyrizeno?'opacity:.6':'')+'">'+
   (x.hodnoceni?'<b style="color:var(--accent);letter-spacing:2px">'+STAR(x.hodnoceni)+'</b>':'<b class="mut">bez hodnocení</b>')+
   Object.entries(x.odpovedi||{}).sort((p,q)=>pos(p[0])-pos(q[0])).map(([k,v])=>'<div class="small"><span class="mut">'+esc(k)+':</span> '+esc(v)+'</div>').join('')+
   (x.kontakt?'<div class="small">📞 '+esc(x.kontakt)+'</div>':'')+
   '<div class="mut small">'+new Date(x.created_at).toLocaleDateString('cs-CZ')+(x.zarizeni?' · '+(dev[x.zarizeni]||dev[String(x.zarizeni).toLowerCase()]||esc(x.zarizeni)):'')+'</div>'+
   '<div class="row"><button class="small" data-vzdone="'+esc(x.id)+'">'+(x.vyrizeno?'↩ Vrátit mezi nové':'✓ Přečteno')+'</button><button class="small" data-vzdel="'+esc(x.id)+'">Smazat</button></div></div>').join('')+'</div>':'<p class="mut">Zatím žádná zpětná vazba.</p>')+'</section>';
}
document.addEventListener('click',async e=>{
 const d=e.target.closest('[data-vzdone]'),x=e.target.closest('[data-vzdel]');if(!d&&!x||!admin())return;
 try{
  if(d){const r=V.rows.find(v=>v.id===d.dataset.vzdone);await sb.from('zpetna_vazba').update({vyrizeno:!r.vyrizeno}).eq('id',r.id);r.vyrizeno=!r.vyrizeno}
  else{if(!confirm('Smazat tuhle zpětnou vazbu?'))return;await sb.from('zpetna_vazba').delete().eq('id',x.dataset.vzdel);V.rows=V.rows.filter(v=>v.id!==x.dataset.vzdel)}
  render();
 }catch{}
});
function dashCard(){
 if(!admin())return '';load();
 const n=(V.rows||[]).filter(x=>!x.vyrizeno).length;if(!n)return '';
 return '<a class="card" href="#onas" style="display:block;margin:12px 0">💬 <b>'+n+' '+(n===1?'nová zpětná vazba':n<5?'nové zpětné vazby':'nových zpětných vazeb')+'</b> · <span class="mut">otevřít</span></a>';
}
const openCount=()=>{if(!admin())return 0;load();return(V.rows||[]).filter(x=>!x.vyrizeno).length};
// průběžné hlídání (js/zive.js)
async function obnov(){
 if(!admin()||!sb||V.loading)return {};if(!V.rows){await load();return {}}
 const {data:r,error}=await sb.from('zpetna_vazba').select('*').order('created_at',{ascending:false}).limit(200);if(error||!r||JSON.stringify(r)===JSON.stringify(V.rows))return {};
 const zn=new Set(V.rows.map(x=>x.id)),nove=r.filter(x=>!zn.has(x.id)&&!x.vyrizeno);V.rows=r;
 return {zmena:true,sekce:'Zpětná vazba',zprava:nove.length>1?'💬 Nové zpětné vazby: '+nove.length:nove.length?'💬 Přišla nová zpětná vazba':''};
}
window.Vazba={list,dashCard,openCount,obnov};
})();
