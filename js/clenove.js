// ---------- Pro přihlášené členy: fotky do galerie (schvaluje správce) a zimní výzva. Načte se až po přihlášení. ----------
(()=>{
const adm=()=>!!canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const ja=()=>(!(typeof asVisitor!=='undefined'&&asVisitor)&&session&&window.Pokuty&&Pokuty.state.me)||null;
const jmeno=id=>{const m=data.tym.find(x=>x.id===id);return m?m.name:'Člen týmu'};
const D=()=>$('#dlg'),otevri=h=>{D().innerHTML=h;if(!D().open)D().showModal()};
const S={fot:null,vyz:null,busy:false,err:'',pop:{}};
// ----- načtení -----
async function stahni(){
 const out={fot:S.fot,vyz:S.vyz};
 const [a,b]=await Promise.all([sb.from('fotky_clenu').select('*').order('created_at',{ascending:true}),sb.from('zimni_vyzva').select('*').order('datum',{ascending:false}).limit(3000)].map(q=>q.then(x=>x,()=>({error:1}))));
 if(!a.error&&Array.isArray(a.data))out.fot=a.data;if(!b.error&&Array.isArray(b.data))out.vyz=b.data;
 return out;
}
async function load(){
 if(S.busy||!sb||!session||!(ja()||adm()))return;S.busy=true;
 try{Object.assign(S,await stahni())}catch{}
 S.fot=S.fot||[];S.vyz=S.vyz||[];S.busy=false;if(!rozepsano())render();
}
const chci=()=>{if(!S.fot&&!S.busy)queueMicrotask(load)};
// průběžné hlídání (js/zive.js)
async function obnov(){
 if(!S.fot||S.busy||!session)return {};const pred=JSON.stringify([S.fot,S.vyz]),stare=new Set(S.fot.map(x=>x.id));
 try{Object.assign(S,await stahni())}catch{return {}}
 const nove=adm()?S.fot.filter(x=>!stare.has(x.id)).length:0;
 return {zmena:JSON.stringify([S.fot,S.vyz])!==pred,cil:'galerie-fotky',zprava:nove?'📷 Nové fotky ke schválení: '+nove:''};
}
async function znovu(){try{Object.assign(S,await stahni())}catch{}render()}
function reset(){S.fot=S.vyz=null;S.err=''}

// ----- fotky od členů -----
const nahled=(x,b)=>'<div class="pk-row fot-r"><img '+foto(x.foto,'120px',[256])+' alt="'+esc(x.popis||'Fotka')+'"><div class="fot-t">'+b+'</div></div>';
function fotky(){
 if(!session||!(ja()||adm()))return '';chci();const l=S.fot||[],me=ja();let h='';
 if(me&&!adm())h+='<div class="row"><button class="pri" data-fot-posli>📷 Poslat fotku do galerie</button></div>';
 if(adm()&&l.length)h+='<section class="card" id="fot-ceka"><h2>📷 Fotky ke schválení <b class="pk-n">'+l.length+'</b></h2>'+l.map(x=>nahled(x,'<p class="small"><b>'+esc(jmeno(x.clen))+'</b> <span class="mut">'+day(x.datum)+(x.zavod?', '+esc((data.zavody.find(r=>r.id===x.zavod)||{}).name||''):'')+'</span></p><input data-fot-popis="'+esc(x.id)+'" maxlength="120" aria-label="Popisek" placeholder="Popisek" value="'+esc(S.pop[x.id]??x.popis??'')+'"><div class="row"><button class="pri small" data-fot-ok="'+esc(x.id)+'">Schválit</button><button class="small" data-fot-ne="'+esc(x.id)+'">Zamítnout</button><button class="small" data-fot-velka="'+esc(x.id)+'">Zvětšit</button></div>')).join('')+(l.length>1?'<div class="row"><button data-fot-vse>Schválit všechny ('+l.length+')</button></div>':'')+'<p class="small" role="alert">'+esc(S.err)+'</p></section>';
 else if(me&&!adm()&&l.length)h+='<section class="card"><h2>📷 Čekají na schválení</h2>'+l.map(x=>nahled(x,'<p>'+esc(x.popis||'Bez popisku')+'<br><span class="mut small">'+day(x.datum)+'</span></p><div class="row"><button class="small" data-fot-zpet="'+esc(x.id)+'">Vzít zpět</button></div>')).join('')+'</section>';
 return h;
}
const cesta=u=>(/\/foto\/(clenove\/[\w.-]+)$/.exec(u)||[])[1];
function posliForm(z=''){
 const rz=z&&data.zavody.find(r=>r.id===z),zl=races().filter(r=>ran(r)).slice(-15).reverse();
 otevri('<h2>📷 Poslat fotku do galerie</h2><p class="mut small">Vyber až 10 fotek. V galerii se ukážou, až je správce schválí.</p><form id="fotf" class="xform"><label class="full">Fotky<input type="file" name="f" accept="image/*" multiple required></label><label class="full">Co je na nich (nepovinné)<input name="popis" maxlength="120" placeholder="např. Závod v Řece"></label><label>K závodu<select name="zavod"><option value="">Žádný</option>'+zl.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===z?' selected':'')+'>'+esc(r.name)+', '+day(r.date)+'</option>').join('')+'</select></label><label>Datum<input type="date" name="datum" value="'+(rz?rz.date:today)+'" max="'+today+'" required></label><div class="row full"><button class="pri">Odeslat</button><button type="button" data-close>Zrušit</button></div><p class="small full" id="fotm" role="status"></p></form>');
}
async function posli(f){
 const l=[...f.f.files].slice(0,10),m=$('#fotm'),b=f.querySelector('.pri'),popis=f.popis.value.trim(),datum=f.datum.value||today,clen=ja(),zavod=f.zavod.value;
 if(!l.length||!clen)return;b.disabled=true;let ok=0,chyba='';const moje=[];
 for(const [i,file] of l.entries()){
  m.textContent='Nahrávám '+(i+1)+' z '+l.length+'…';
  try{
   const blob=await (await fetch(await shrink(file,1600,.82))).blob(),p='clenove/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg';
   const u=await sb.storage.from('foto').upload(p,blob,{contentType:'image/jpeg',cacheControl:'31536000',upsert:false});if(u.error)throw u.error;
   const u2=sb.storage.from('foto').getPublicUrl(p).data.publicUrl,{error}=await sb.from('fotky_clenu').insert({clen,foto:u2,popis,datum,zavod});if(error)throw error;moje.push(u2);ok++;
  }catch(e){chyba=/obrázek/.test(e&&e.message||'')?'„'+file.name+'“ není fotka, kterou jde načíst.':/row-level|policy/i.test(e&&e.message||'')?'Čeká už moc fotek na schválení. Zkus to, až je správce projde.':'Některé fotky se nenahrály. Zkontroluj signál a zkus to znovu.'}
 }
 if(ok){const hned=adm();f.innerHTML='<p class="full"><b>'+(hned?'Hotovo, '+(ok===1?'fotka je':ok<5?ok+' fotky jsou':ok+' fotek je')+' v galerii.':'Díky! '+(ok===1?'Fotka čeká':ok<5?ok+' fotky čekají':ok+' fotek čeká')+' na schválení.')+'</b>'+(chyba?' '+esc(chyba):'')+'</p><div class="row full"><button type="button" data-close>Zavřít</button></div>';if(hned){try{Object.assign(S,await stahni())}catch{}await schval(S.fot.filter(x=>moje.includes(x.foto)).map(x=>x.id))}else znovu()}
 else{b.disabled=false;m.textContent=chyba}
}
// schválení: fotka se zapíše do galerie a teprve potom zmizí z čekajících
let hotove={},hotT=0;
async function schval(ids){
 S.err='';const popisy=Object.fromEntries([...document.querySelectorAll('[data-fot-popis]')].map(i=>[i.dataset.fotPopis,i.value.trim()]));
 document.querySelectorAll('#fot-ceka button').forEach(b=>b.disabled=true);
 for(const id of ids){
  const x=S.fot.find(y=>y.id===id);if(!x)continue;
  try{
   await db.doc('galerie/f'+id.replace(/\W/g,'').slice(0,16)).set({title:popisy[id]??x.popis??'',date:x.datum,photo:x.foto,url:'',cat:'muzi',autor:x.clen,...(x.zavod?{zavod:x.zavod}:{})});
   const {error}=await sb.from('fotky_clenu').delete().eq('id',id);if(error)throw error;
   hotove[x.clen]=(hotove[x.clen]||0)+1;
  }catch{S.err='Uložení se nepovedlo. Zkus to znovu.';break}
 }
 await znovu();clearTimeout(hotT);hotT=setTimeout(()=>{const h=hotove;hotove={};if(window.Extra)for(const [c,n] of Object.entries(h))if(c!==ja())Extra.pushTo(c,'Fotky v galerii',n===1?'Tvoje fotka je v galerii. Díky!':'Tvoje fotky jsou v galerii ('+n+'). Díky!','/#galerie').catch(()=>{})},2500);
}
async function zahod(id,otazka){
 const x=S.fot.find(y=>y.id===id);if(!x||!confirm(otazka))return;S.err='';
 const {error}=await sb.from('fotky_clenu').delete().eq('id',id);if(error)S.err='Smazání se nepovedlo. Zkus to znovu.';else if(adm()&&cesta(x.foto))sb.storage.from('foto').remove([cesta(x.foto)]).then(()=>{},()=>{});
 znovu();
}

// ----- zimní výzva: kdo přes zimu natrénuje nejvíc (listopad až duben) -----
const TYP=[['beh','🏃 Běh'],['posilovna','💪 Posilovna'],['kolo','🚲 Kolo'],['plavani','🏊 Plavání'],['chuze','🥾 Chůze'],['jine','✨ Jiné']],TYPN=Object.fromEntries(TYP.map(([k,t])=>[k,t.replace(/^\S+ (?=\S)/,'')]));
const zima=()=>{const y=+today.slice(0,4),m=+today.slice(5,7);if(m>4&&m<11)return null;const z=m>=11?y:y-1;return {od:z+'-11-01',do:(z+1)+'-04-30',t:'Zima '+z+'/'+String(z+1).slice(2)}};
const hm=n=>{const h=Math.floor(n/60),m=n%60;return (h?h+' h'+(m?' ':''):'')+(m||!h?m+' min':'')};
const cz1=n=>String(Math.round(n*10)/10).replace('.',',');
function poradi(){
 const z=zima();if(!z||!S.vyz)return [];const o={};
 for(const x of S.vyz){const d=String(x.datum);if(d<z.od||d>z.do)continue;const r=o[x.clen]=o[x.clen]||{clen:x.clen,min:0,n:0,km:0,tyden:0};r.min+=+x.minuty||0;r.n++;if(x.typ==='beh')r.km+=+x.km||0;if((Date.parse(today)-Date.parse(d))/864e5<7)r.tyden+=+x.minuty||0}
 return Object.values(o).filter(r=>data.tym.some(m=>m.id===r.clen)).sort((a,b)=>b.min-a.min||b.n-a.n);
}
const vidi=()=>session&&(ja()||adm())&&zima();
const akt=x=>x.typ==='jine'&&x.cinnost?x.cinnost:TYPN[x.typ]||x.typ;
const moje=()=>{chci();const p=poradi(),i=p.findIndex(r=>r.clen===ja());return {i,cas:i>=0?hm(p[i].min):'',ok:!!S.vyz}};
// jeden záznam: co, jak dlouho, kdy a fotka jako důkaz
const zaznam=(x,kdo)=>'<div class="pk-row vyz-r">'+(x.foto?'<button class="vyz-f" data-vyz-foto="'+esc(x.id)+'" aria-label="Zvětšit fotku"><img '+foto(x.foto,'64px',[128,256])+' alt="Fotka z tréninku" loading="lazy"></button>':'')+'<div class="vyz-i">'+(kdo?'<b>'+esc(jmeno(x.clen))+'</b> · ':'')+(kdo?esc(akt(x)):'<b>'+esc(akt(x))+'</b>')+' · '+hm(+x.minuty)+(x.km?' · '+cz1(+x.km)+' km':'')+'<br><span class="mut small">'+day(x.datum)+(x.pozn?' · '+esc(x.pozn):'')+(x.foto?'':' · bez fotky')+'</span></div>'+(x.clen===ja()||adm()?'<button class="small" data-vyz-del="'+esc(x.id)+'" aria-label="Smazat záznam">Smazat</button>':'')+'</div>';
function stranka(){
 const h='<h1>❄️ Zimní výzva</h1>';if(!zima())return h+'<section class="card"><p>Zimní výzva běží od listopadu do konce dubna. Uvidíme se v listopadu!</p></section>';
 const z=zima(),l=(S.vyz||[]).filter(x=>x.datum>=z.od&&x.datum<=z.do&&data.tym.some(m=>m.id===x.clen)).sort((a,b)=>String(b.datum).localeCompare(String(a.datum))||String(b.created_at).localeCompare(String(a.created_at)));
 return h+vyzva()+(l.length?'<section class="card"><h2>📷 Poslední tréninky</h2>'+l.slice(0,S.vic?200:10).map(x=>zaznam(x,true)).join('')+(l.length>10&&!S.vic?'<div class="row"><button data-vyz-vic>Ukázat všechny ('+l.length+')</button></div>':'')+'</section>':'');
}
function vyzva(){
 if(!vidi())return '';chci();const z=zima(),p=poradi(),me=ja(),max=p.length?p[0].min:1,bez=data.tym.filter(m=>!zalozni(m)&&!p.some(r=>r.clen===m.id));
 return '<section class="card" id="vyzva"><h2>🏆 Pořadí</h2><p class="mut small">'+z.t+', do konce dubna. Zapisuj běh, posilovnu nebo cokoli, co tě připraví na sezónu, a přidej fotku jako důkaz. Vyhrává, kdo natrénuje nejvíc času. Ťukni na jméno a uvidíš jeho tréninky i fotky. Vidí to jen přihlášení.</p>'+
  (!S.vyz?'<p class="mut">Načítám…</p>':p.length?'<ol class="vyz">'+p.map((r,i)=>'<li'+(r.clen===me?' class="ja"':'')+'><b class="vyz-p">'+(i+1)+'.</b><div><button type="button" class="fx-link" data-vyz-kdo="'+esc(r.clen)+'"><b>'+esc(jmeno(r.clen))+'</b> <span aria-hidden="true">›</span></button> <span class="vyz-c">'+hm(r.min)+'</span><div class="bar"><i style="width:'+Math.max(3,Math.round(r.min/max*100))+'%"></i></div><span class="mut small">'+r.n+'× trénink'+(r.km?' · běh '+cz1(r.km)+' km':'')+(r.tyden?' · za 7 dní '+hm(r.tyden):'')+'</span></div></li>').join('')+'</ol>'+(bez.length?'<p class="mut small">Ještě nezačali: '+bez.map(m=>esc(m.name)).join(', ')+'</p>':''):'<p>Zatím nikdo nic nezapsal. Buď první!</p>')+
  (me?'<div class="row"><button class="pri" data-vyz-new>+ Zapsat trénink</button><button data-vyz-moje>Moje záznamy</button></div>':'')+'</section>';
}
function vyzForm(){
 const od=new Date(Date.parse(today)-14*864e5).toISOString().slice(0,10),z=zima();
 otevri('<h2>❄️ Zapsat trénink</h2><form id="vyzf" class="xform"><div class="full vyz-t" role="radiogroup" aria-label="Co jsi dělal">'+TYP.map(([k,t],i)=>'<label><input type="radio" name="typ" value="'+k+'"'+(i?'':' checked')+'><span>'+t+'</span></label>').join('')+'</div><label class="full" data-vyz-co hidden>Co to bylo<input name="cinnost" maxlength="40" autocomplete="off" placeholder="např. brusle, florbal, lyže"></label><label>Jak dlouho (minut)<input type="number" name="minuty" min="5" max="300" step="1" inputmode="numeric" required></label><label data-vyz-km>Kolik km (nepovinné)<input name="km" inputmode="decimal" autocomplete="off" placeholder="např. 5,2"></label><label>Datum<input type="date" name="datum" value="'+today+'" min="'+(z&&od<z.od?z.od:od)+'" max="'+today+'" required></label><label class="full">📷 Fotka jako důkaz<input type="file" name="foto" accept="image/*" aria-required="true"><span class="mut small">Bez fotky trénink nejde zapsat.</span></label><label class="full">Poznámka (nepovinná)<input name="pozn" maxlength="100"></label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p class="small full" id="vyzm" role="alert"></p></form>');
}
async function vyzUloz(f){
 const m=$('#vyzm'),b=f.querySelector('.pri'),typ=f.typ.value,min=Math.round(+f.minuty.value),kmT=f.km.value.trim().replace(',','.'),km=['beh','kolo','chuze','plavani'].includes(typ)&&kmT?+kmT:null;
 if(!(min>=5&&min<=300)){m.textContent='Napiš čas v minutách, od 5 do 300.';return}
 if(km!=null&&!(km>0&&km<=200)){m.textContent='Kilometry napiš číslem, třeba 5,2.';return}
 const cinnost=typ==='jine'?f.cinnost.value.replace(/\s+/g,' ').trim():'';if(typ==='jine'&&!cinnost){m.textContent='Napiš, co to bylo za aktivitu.';f.cinnost.focus();return}
 let url=null,p='';const file=f.foto.files[0];if(!file){m.textContent='Přidej fotku jako důkaz, bez ní trénink nejde zapsat.';return}
 b.disabled=true;{m.textContent='Nahrávám fotku…';try{const blob=await (await fetch(await shrink(file,1400,.8))).blob();p='vyzva/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg';const u=await sb.storage.from('foto').upload(p,blob,{contentType:'image/jpeg',cacheControl:'31536000',upsert:false});if(u.error)throw u.error;url=sb.storage.from('foto').getPublicUrl(p).data.publicUrl}
  catch(e){b.disabled=false;m.textContent=/obrázek/.test(e&&e.message||'')?'Tohle není fotka, kterou jde načíst. Vyber jinou.':'Fotka se nenahrála. Zkontroluj signál a zkus to znovu.';return}}
 m.textContent='';const {error}=await sb.from('zimni_vyzva').insert({clen:ja(),datum:f.datum.value,typ,cinnost,minuty:min,km:km==null?null:Math.round(km*10)/10,pozn:f.pozn.value.trim(),foto:url}).then(x=>x,e=>({error:e}));
 if(error){if(p)sb.storage.from('foto').remove([p]).then(()=>{},()=>{});b.disabled=false;m.textContent='Uložení se nepovedlo. Zkus to za chvíli.';return}
 D().close();znovu();
}
let vyzKdo=null;
function vyzMoje(kdo){
 vyzKdo=kdo||ja();const z=zima(),l=(S.vyz||[]).filter(x=>x.clen===vyzKdo&&z&&x.datum>=z.od);
 otevri('<h2>'+(vyzKdo===ja()?'Moje tréninky':esc(jmeno(vyzKdo)))+'</h2>'+(l.length?l.map(x=>zaznam(x)).join(''):'<p class="mut">Zatím nic zapsaného.</p>')+'<div class="row"><button data-close>Zavřít</button></div>');
}
document.addEventListener('click',async e=>{
 const q=s=>e.target.closest(s);let b;
 if(b=q('[data-fot-posli]')){posliForm(b.dataset.fotZ||'');return}
 if(b=q('[data-fot-ok]')){schval([b.dataset.fotOk]);return}
 if(q('[data-fot-vse]')){if(confirm('Schválit všechny fotky a dát je do galerie?'))schval(S.fot.map(x=>x.id));return}
 if(b=q('[data-fot-ne]')){zahod(b.dataset.fotNe,'Zamítnout a smazat tuhle fotku?');return}
 if(b=q('[data-fot-zpet]')){zahod(b.dataset.fotZpet,'Vzít tuhle fotku zpět?');return}
 if(b=q('[data-fot-velka]')){const x=S.fot.find(y=>y.id===b.dataset.fotVelka);if(x)otevri('<div class="lb"><img '+foto(x.foto,'92vw',[828,1080])+' alt=""></div><div class="row"><button data-close>Zavřít</button></div>');return}
 if(q('[data-vyz-new]')){vyzForm();return}
 if(q('[data-vyz-moje]')){vyzMoje();return}
 if(b=q('[data-vyz-kdo]')){vyzMoje(b.dataset.vyzKdo);return}
 if(q('[data-vyz-vic]')){S.vic=true;render();return}
 if(b=q('[data-vyz-foto]')){const x=(S.vyz||[]).find(y=>y.id===b.dataset.vyzFoto),zp=!!b.closest('#dlg');if(x)otevri('<h2>'+esc(jmeno(x.clen))+'</h2><p class="mut small">'+esc(akt(x))+' · '+hm(+x.minuty)+' · '+day(x.datum)+'</p><div class="lb"><img '+foto(x.foto,'92vw',[828,1080])+' alt="Fotka z tréninku"></div><div class="row">'+(zp?'<button data-vyz-kdo="'+esc(x.clen)+'">Zpět</button>':'')+'<button data-close>Zavřít</button></div>');return}
 if(b=q('[data-vyz-del]')){const id=b.dataset.vyzDel,x=(S.vyz||[]).find(y=>y.id===id),vD=!!b.closest('#dlg');if(!x||!confirm(x.clen===ja()?'Smazat tenhle záznam?':'Smazat záznam člena '+jmeno(x.clen)+'?'))return;b.disabled=true;const {error}=await sb.from('zimni_vyzva').delete().eq('id',id);if(error){b.disabled=false;b.textContent='Nešlo to';return}const c=x.foto&&(/\/foto\/(vyzva\/[\w.-]+)$/.exec(x.foto)||[])[1];if(c)sb.storage.from('foto').remove([c]).then(()=>{},()=>{});await znovu();if(vD)vyzMoje(vyzKdo)}
});
document.addEventListener('submit',e=>{const id=e.target.getAttribute('id');if(id==='fotf'){e.preventDefault();posli(e.target)}else if(id==='vyzf'){e.preventDefault();vyzUloz(e.target)}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.fotPopis;if(k)S.pop[k]=e.target.value});
document.addEventListener('change',e=>{if(e.target.matches('#vyzf [name=typ]')){const k=document.querySelector('[data-vyz-km]');if(k)k.hidden=['posilovna','jine'].includes(e.target.value);const c=document.querySelector('[data-vyz-co]');if(c){c.hidden=e.target.value!=='jine';if(!c.hidden)c.querySelector('input').focus()}}});
window.Clenove={zaznamy:()=>{chci();return S.vyz||[]},cekaFotka:(z,c)=>{chci();return !S.fot||S.fot.some(x=>x.zavod===z&&x.clen===c)},stranka,moje,bezi:()=>!!zima(),fotky,vyzva,obnov,reset,poradi};
})();
