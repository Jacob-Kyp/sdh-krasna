// ---------- Náhled: správce se podívá na web očima vybraného člena. Jen ke čtení. ----------
// Koho, to si pamatuje jen tahle záložka prohlížeče. Databáze dostane jeho id v hlavičce x-nahled-clen a když se ptá správce,
// vrátí přesně to, co vidí ten člen (funkce nahled_clena v databázi). Komukoli jinému hlavičku ignoruje. Zápisy se tady zastaví.
window.Nahled=(()=>{
const KLIC='sdh-nahled',cti=()=>{try{const v=sessionStorage.getItem(KLIC)||'';return /^[\w-]{1,40}$/.test(v)?v:''}catch{return ''}};
const N={id:cti()};
// čtení přes funkce databáze chodí jako POST, proto jsou vyjmenované
const CTENI=/\/rest\/v1\/rpc\/(pokladna_stav|ucty_registrovane|neomluvene|neodpovedeli|moje_vystroj|pruvodce_stav|ucast_lhuty|hodnoceni_treninku|sazky_stav)\b/;
const TISE=/\/rpc\/(zapis_navstevu|push_propojit|pruvodce_plocha)\b/;
const dotaz=(u,o={})=>{
 const url=String(u&&u.url||u),m=String(o.method||'GET').toUpperCase();
 if(!N.id||url.includes('/auth/v1/'))return fetch(u,o);
 const rest=url.includes('/rest/v1/');
 if(m==='GET'||m==='HEAD'||CTENI.test(url)||url.includes('/storage/v1/object/sign/')){if(!rest)return fetch(u,o);const h=new Headers(o.headers);h.set('x-nahled-clen',N.id);return fetch(u,{...o,headers:h})}
 if(!TISE.test(url))rekni();
 return Promise.resolve(new Response(JSON.stringify({message:'V náhledu nejde nic měnit.',code:'NAHLED'}),{status:400,headers:{'Content-Type':'application/json'}}));
};
const clen=()=>data.tym.find(m=>m.id===N.id),jm=m=>m?m.name:'člen';
let tm=0;
function rekni(){const b=document.getElementById('nahl');if(!b)return;b.querySelector('small').textContent='Nic se neuložilo, je to jen náhled.';b.classList.remove('cuk');void b.offsetWidth;b.classList.add('cuk');clearTimeout(tm);tm=setTimeout(()=>{const s=b.querySelector('small');if(s)s.textContent='Jen ke čtení'},4000)}
function lista(){
 let b=document.getElementById('nahl');document.documentElement.classList.toggle('nahled',!!N.on);
 if(!N.on){if(b)b.remove();return}
 const m=clen();if(!b){b=document.createElement('div');b.id='nahl';b.setAttribute('role','status');document.body.append(b)}
 const k=N.id+'|'+jm(m);if(b.dataset.k===k)return;b.dataset.k=k;
 b.innerHTML='<div><b>👁️ '+esc(jm(m))+'</b><small>Jen ke čtení</small></div><button type="button" data-nahl="vyber">Jiný</button><button type="button" class="pri" data-nahl="konec">Ukončit</button>';
}
// volá se po ověření přihlášení: náhled smí jen správce
function over(spravce,prihlasen){
 if(N.id&&!(spravce&&prihlasen))zrus();
 N.on=!!(N.id&&spravce);lista();return N.on;
}
const zrus=()=>{N.id='';N.on=false;try{sessionStorage.removeItem(KLIC)}catch{}};
function jdi(id,kam){if(id){try{sessionStorage.setItem(KLIC,id)}catch{return}}else zrus();history.replaceState(null,'','/'+kam);location.reload()}
function vyber(){
 const l=data.tym.filter(m=>!zalozni(m)),z=data.tym.filter(zalozni),U=(window.Pokuty&&Pokuty.state.ucty||[]).map(u=>u.clen),T=m=>'<button type="button" data-nahl="'+esc(m.id)+'"'+(m.id===N.id?' class="pri"':'')+'>'+esc(m.name)+(canWrite&&!U.includes(m.id)?' <small class="mut">bez účtu</small>':'')+'</button>';
 $('#dlg').innerHTML='<h2>👁️ Zobrazit jako člen</h2><p class="mut small">Uvidíš web přesně tak, jak ho má vybraný člen po přihlášení. Nic se při tom neuloží ani neodešle. Cíl, který si nechal pro sebe, neuvidíš ani tady.</p><div class="nahl-l">'+l.map(T).join('')+(z.length?'<p class="mut small">Záložní sestava</p>'+z.map(T).join(''):'')+'</div><div class="row"><button data-close>Zavřít</button></div>';
 $('#dlg').removeAttribute('data-den');if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0;
}
// co se ukládá jen do tohohle telefonu (upozornění, „teď ne“), v náhledu taky nejde
document.addEventListener('click',e=>{if(N.on&&e.target.closest('[data-xpush],[data-pruvne],[data-np="fotne"]')){e.preventDefault();e.stopImmediatePropagation();rekni()}},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-nahl]');if(!b||!(canWrite||N.on))return;const d=b.dataset.nahl;
 if(d==='vyber')vyber();else if(d==='konec')jdi('','#sprava');else jdi(d,'#prehled');
});
return Object.assign(N,{dotaz,over,lista,zrus,rekni});
})();
