// ---------- 📋 Hromadné přidání závodů z textu (jen správce, v Kalendáři) ----------
// Vložíš rozpis (např. z webu ligy), web z každého řádku vytáhne datum, čas a název. Před uložením vše uvidíš a můžeš upravit.
(()=>{
const MES=[['led',1],['uno',2],['bre',3],['dub',4],['kve',5],['cervenc',7],['cerv',6],['srp',8],['zar',9],['rij',10],['lis',11],['pro',12]];
const strip=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const pad=n=>String(n).padStart(2,'0');
const monthOf=w=>{w=strip(w);for(const [k,v] of MES)if(w.startsWith(k))return v;return 0};
const validDate=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d};

// Z jednoho řádku vytáhne {date,time,name}. Vrací null, když v něm není datum nebo název.
function parseLine(line,year){
 let t=String(line||'').replace(/\u00a0/g,' ').trim();if(!t)return null;
 let time='';
 let m=t.match(/(^|[^\d])(\d{1,2}):(\d{2})(?!\d)/);
 if(m){time=pad(+m[2])+':'+m[3];t=t.replace(m[0],m[1]+' ')}
 else if((m=t.match(/(^|[^\d])(\d{1,2})[.,](\d{2})\s*(?:h|hod)\b\.?/i))){time=pad(+m[2])+':'+m[3];t=t.replace(m[0],m[1]+' ')}
 else if((m=t.match(/(^|[^\d])(\d{1,2})\s*(?:h|hod)\b\.?/i))){time=pad(+m[2])+':00';t=t.replace(m[0],m[1]+' ')}
 if(time&&(+time.slice(0,2)>23))time='';
 let y=year,mo=0,d=0;
 if((m=t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))){y=+m[1];mo=+m[2];d=+m[3];t=t.replace(m[0],' ')}
 else if((m=t.match(/(\d{1,2})\s*\.\s*(\d{1,2})\s*\.?(?:\s*(\d{4}))?(?!\d)/))){d=+m[1];mo=+m[2];if(m[3])y=+m[3];t=t.replace(m[0],' ')}
 else if((m=t.match(/(\d{1,2})\s*\.?\s*([A-Za-zÁ-ž]{3,})(?:\s+(\d{4}))?/))&&monthOf(m[2])){d=+m[1];mo=monthOf(m[2]);if(m[3])y=+m[3];t=t.replace(m[0],' ')}
 if(!mo||!validDate(y,mo,d))return null;
 t=t.replace(new RegExp('(^|[\\s,;|(])(?:pondělí|úterý|středa|čtvrtek|pátek|sobota|neděle|po|út|st|čt|pá|so|ne)\\.?(?=$|[\\s,;|)])','gi'),'$1');
 t=t.replace(/[|;\t–—]+/g,' ').replace(/\s-\s/g,' ').replace(/^[\s,\-:.()]+|[\s,\-:.()]+$/g,'').replace(/\s{2,}/g,' ').replace(/^SDH\s+/i,'').trim();
 if(!t)return null;
 return{date:y+'-'+pad(mo)+'-'+pad(d),time,name:t};
}
function defaultYear(){const t=new Date();return t.getMonth()>=9?t.getFullYear()+1:t.getFullYear()}
const parse=(text,year)=>String(text||'').split(/\r?\n/).map(l=>({l,r:parseLine(l,year)})).filter(x=>x.l.trim());

const B={rows:[],year:0,text:'',league:'MSL',cat:'muzi',variant:'2B'};
const optHtml=(a,v)=>a.map(([k,t])=>'<option value="'+esc(k)+'"'+(k===v?' selected':'')+'>'+esc(t)+'</option>').join('');
const leagues=()=>Object.keys(LEAGUES).filter(k=>k!=='Trénink').map(k=>[k,k]);
const dup=r=>data.zavody.some(z=>z.date===r.date&&nkey(z.name)===nkey(r.name)&&z.league!=='Trénink');

function ui(msg){
 const rows=B.rows;
 const prev=rows.length?'<div class="stack" style="margin-top:10px">'+rows.map((x,i)=>x.r?
  '<label class="card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="checkbox" data-bk-i="'+i+'" '+(x.on?'checked':'')+'><b style="flex:1;min-width:110px">'+esc(x.r.name)+'</b><span class="small mut">'+day(x.r.date)+(x.r.time?' · '+esc(x.r.time):'')+'</span>'+(x.dup?'<span class="badge">už v kalendáři</span>':'')+'</label>':
  '<div class="card small mut">⚠️ Nerozumím řádku: '+esc(x.l)+'</div>').join('')+'</div>':'';
 const n=rows.filter(x=>x.r&&x.on).length;
 $('#dlg').innerHTML='<h2>📋 Hromadné přidání závodů</h2><p class="mut small">Vlož text s rozpisem, jeden závod na řádek (např. „5.6. Brušperk 11:00“ nebo „Brušperk – 5. 6. 2027 – 11:00“). Název stačí bez SDH.</p>'+
  '<form id="bkf"><textarea id="bkt" rows="7" style="width:100%" placeholder="5.6. Brušperk 11:00&#10;19.6. Oprechtice 13:00">'+esc(B.text)+'</textarea>'+
  '<div class="row"><label>Rok, když není v textu<input type="number" id="bky" min="2000" max="2100" value="'+B.year+'" style="width:90px"></label><label>Liga<select id="bkl">'+optHtml(leagues(),B.league)+'</select></label><label>Kategorie<select id="bkc">'+optHtml([['muzi','Muži'],['dorost','Dorost']],B.cat)+'</select></label><label>Varianta<select id="bkv">'+optHtml([['','–'],['3B','3B'],['2B','2B']],B.variant)+'</select></label></div>'+
  '<div class="row"><button type="button" class="pri" data-bk-parse>🔍 Zpracovat text</button><button type="button" data-close>Zavřít</button></div></form>'+
  (msg?'<p class="small" role="status">'+esc(msg)+'</p>':'')+prev+
  (n?'<div class="row" style="margin-top:12px"><button class="pri" data-bk-save>✅ Přidat do kalendáře ('+n+')</button></div>':'')+'<p id="err" role="alert" class="err"></p>';
 if(!$('#dlg').open)$('#dlg').showModal();
}
function readForm(){B.text=$('#bkt')?.value??B.text;B.year=+($('#bky')?.value||B.year);B.league=$('#bkl')?.value||B.league;B.cat=$('#bkc')?.value||B.cat;B.variant=$('#bkv')?.value??B.variant}
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-bulk],[data-bk-parse],[data-bk-save]');
 if(!t||!canWrite)return;
 if(t.matches('[data-bulk]')){B.rows=[];B.text='';B.year=defaultYear();ui();return}
 readForm();
 if(t.matches('[data-bk-parse]')){
  B.rows=parse(B.text,B.year).map(x=>({...x,on:!!x.r&&!dup(x.r),dup:!!x.r&&dup(x.r)}));
  ui(B.rows.length?'Zkontroluj seznam a odškrtni, co nechceš přidat.':'V textu jsem nenašel žádný řádek.');return;
 }
 if(t.matches('[data-bk-save]')){
  const pick=B.rows.filter(x=>x.r&&x.on);if(!pick.length)return;
  t.disabled=true;
  const recs=pick.map((x,i)=>({id:Date.now().toString(36)+i+Math.random().toString(36).slice(2,5),data:{name:x.r.name,date:x.r.date,cat:B.cat,league:B.league,variant:B.variant,start:x.r.time,daytime:x.r.time?dayFromStart(x.r.time):'',lineup:[],going:[]}}));
  try{
   const {error}=await sb.from('zavody').upsert(recs);if(error)throw error;
   await load('zavody');
   $('#dlg').innerHTML='<h2>✅ Hotovo</h2><p>Do kalendáře jsem přidal '+recs.length+' závodů.</p><div class="row"><button class="pri" data-close>Zavřít</button></div>';
   render();
  }catch{t.disabled=false;$('#err').textContent='Uložení se nepovedlo. Zkus to znovu.'}
 }
});
document.addEventListener('change',e=>{const i=e.target.dataset?.bkI;if(i!==undefined&&B.rows[+i])B.rows[+i].on=e.target.checked;
 if(i!==undefined){const b=document.querySelector('[data-bk-save]');const n=B.rows.filter(x=>x.r&&x.on).length;if(b){b.textContent='✅ Přidat do kalendáře ('+n+')';b.disabled=!n}}});
window.Hromadne={parseLine};
})();
