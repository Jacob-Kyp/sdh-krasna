/* 💬 Zpětná vazba: tlačítko vpravo dole pro lidi bez práv + přehled pro správce */
/* global esc,canWrite,asVisitor,sb,render,$ */
(function(){
const admin=()=>canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const V={rows:null,loading:false};
const USE=['Výsledky a závody','Kalendář','Statistiky','Zábava a hry','Galerie','Náš tým','Mapa'];
const DEV=[['telefon','📱 Telefon'],['pocitac','💻 Počítač'],['tablet','Tablet']];
const STAR=n=>'★'.repeat(n)+'☆'.repeat(5-n);

function open(){
 const d=$('#dlg');if(!d)return;
 d.innerHTML='<h2 style="margin:6px 0 4px">💬 Zpětná vazba</h2><p class="mut small" style="margin:0 0 12px">Pomoz nám web zlepšit. Zabere to minutu a všechno je nepovinné.</p>'+
 '<form id="vzf" class="vzf">'+
 '<fieldset><legend>Jak se ti web líbí?</legend><div class="vz-stars" role="radiogroup">'+[5,4,3,2,1].map(n=>'<label><input type="radio" name="hod" value="'+n+'"><span aria-label="'+n+' z 5">★</span></label>').join('')+'</div></fieldset>'+
 '<fieldset><legend>Co na webu používáš nejvíc?</legend><div class="checks">'+USE.map(u=>'<label><input type="checkbox" name="use" value="'+esc(u)+'">'+esc(u)+'</label>').join('')+'</div></fieldset>'+
 '<label class="full">Co se ti na webu líbí?<textarea name="like" rows="2" maxlength="600"></textarea></label>'+
 '<label class="full">Co by šlo zlepšit nebo co ti chybí?<textarea name="better" rows="3" maxlength="800"></textarea></label>'+
 '<label class="full">Našel jsi chybu nebo něco, co nefunguje?<textarea name="bug" rows="2" maxlength="600" placeholder="Co jsi dělal a na které stránce"></textarea></label>'+
 '<fieldset><legend>Na čem web nejčastěji otevíráš?</legend><div class="checks">'+DEV.map(([k,l])=>'<label><input type="radio" name="dev" value="'+k+'">'+l+'</label>').join('')+'</div></fieldset>'+
 '<label class="full">Chceš odpověď? Nech nám e-mail nebo telefon<input name="kontakt" maxlength="200" autocomplete="off"></label>'+
 '<input name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">'+
 '<button class="pri">Odeslat zpětnou vazbu</button><p id="vzerr" role="alert" class="small" style="margin:0"></p></form>';
 d.showModal();
}

document.addEventListener('click',e=>{if(e.target.closest('[data-vazba]'))open()});

document.addEventListener('submit',async e=>{
 if(e.target.id!=='vzf')return;e.preventDefault();
 const f=e.target,m=$('#vzerr');if(f.web.value)return;
 const g=n=>String(f[n].value||'').trim(),hod=+((f.querySelector('[name=hod]:checked')||{}).value||0);
 const use=[...f.querySelectorAll('[name=use]:checked')].map(x=>x.value).join(', ');
 const dev=(f.querySelector('[name=dev]:checked')||{}).value||'';
 const o={};
 if(use)o['Používá nejvíc']=use;
 if(g('like'))o['Líbí se mu']=g('like');
 if(g('better'))o['Zlepšit / chybí']=g('better');
 if(g('bug'))o['Chyba']=g('bug');
 if(!hod&&!Object.keys(o).length){m.textContent='Vyplň aspoň hodnocení nebo jednu odpověď.';return}
 try{if(Date.now()-(+localStorage.getItem('vzts')||0)<60000){m.textContent='Chvilku počkej a zkus to znovu.';return}}catch{}
 if(!sb){m.textContent='Odeslání teď nejde.';return}
 const b=f.querySelector('button.pri');b.disabled=true;
 const rec={odpovedi:o};if(hod)rec.hodnoceni=hod;if(g('kontakt'))rec.kontakt=g('kontakt');if(dev)rec.zarizeni=dev;
 try{
  const {error}=await sb.from('zpetna_vazba').insert(rec);if(error)throw error;
  try{localStorage.setItem('vzts',String(Date.now()))}catch{}
  $('#dlg').innerHTML='<h2 style="text-align:center;margin:18px 0 8px">Díky! 🙌</h2><p style="text-align:center">Zpětnou vazbu jsme dostali. Každý nápad nám pomáhá.</p><div class="row" style="justify-content:center"><button type="button" class="pri" onclick="document.getElementById(\'dlg\').close()">Zavřít</button></div>';
 }catch{b.disabled=false;m.textContent='Odeslání se nepovedlo. Zkus to prosím později.'}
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
 const dev={telefon:'📱 telefon',pocitac:'💻 počítač',tablet:'tablet'};
 return '<section class="card"><h2>💬 Zpětná vazba'+(open?' <small class="mut">('+open+' nových)</small>':'')+'</h2>'+
  (avg?'<p class="mut small" style="margin:0 0 8px">Průměrné hodnocení <b style="color:var(--accent)">'+avg.toFixed(1).replace('.',',')+' / 5</b> z '+h.length+' hodnocení</p>':'')+
  (V.rows.length?'<div class="stack">'+V.rows.map(x=>'<div class="card" style="'+(x.vyrizeno?'opacity:.6':'')+'">'+
   (x.hodnoceni?'<b style="color:var(--accent);letter-spacing:2px">'+STAR(x.hodnoceni)+'</b>':'<b class="mut">bez hodnocení</b>')+
   Object.entries(x.odpovedi||{}).map(([k,v])=>'<div class="small"><span class="mut">'+esc(k)+':</span> '+esc(v)+'</div>').join('')+
   (x.kontakt?'<div class="small">📞 '+esc(x.kontakt)+'</div>':'')+
   '<div class="mut small">'+new Date(x.created_at).toLocaleDateString('cs-CZ')+(x.zarizeni?' · '+(dev[x.zarizeni]||esc(x.zarizeni)):'')+'</div>'+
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
window.Vazba={list,dashCard};
})();
