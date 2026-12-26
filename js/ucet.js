// ---------- Účet: přihlášení, registrace, nové heslo. A hláška pro ty, kdo web otevřeli uvnitř Instagramu, Messengeru apod. ----------
// políčko na heslo s tlačítkem, které ho na chvíli ukáže
const hesloPole=(id,ph,ac)=>'<span class="lgp"><input id="'+id+'" type="password" autocomplete="'+ac+'" required placeholder="'+ph+'" aria-label="'+ph+'"><button type="button" data-oko="'+id+'" aria-pressed="false">Ukázat</button></span>';
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-oko]');if(!b)return;const i=document.getElementById(b.dataset.oko);if(!i)return;
 const u=i.type==='password';i.type=u?'text':'password';b.textContent=u?'Skrýt':'Ukázat';b.setAttribute('aria-pressed',u);
});
// chyby z přihlašování česky
function chybaUctu(er){
 const m=String(er&&(er.code||'')+' '+(er&&er.message||er||''));
 if(/already.*(registered|exists)|user_already_exists|email_exists/i.test(m))return 'Tenhle e-mail už účet má.';
 if(/not.?confirmed/i.test(m))return 'E-mail ještě není potvrzený. Zkontroluj poštu (i spam), nebo napiš správci, ať ti účet potvrdí.';
 if(/invalid.*(credential|login)|invalid_grant/i.test(m))return 'Nesedí e-mail nebo heslo. Zkontroluj překlepy a velká písmena, pomůže tlačítko Ukázat.';
 if(/invalid.*email|email.*invalid|validate email/i.test(m))return 'Tohle nevypadá jako platný e-mail. Zkontroluj překlepy.';
 if(/same.?password|different from the old/i.test(m))return 'Tohle heslo už máš. Zvol si jiné.';
 if(/weak|password should|at least \d+ char|pwned/i.test(m))return 'Heslo je moc slabé. Dej aspoň 8 znaků, nejlíp písmena i čísla.';
 if(/rate.?limit|too many|security purposes|429/i.test(m))return 'Moc pokusů za sebou. Počkej pár minut a zkus to znovu.';
 if(/signups? not allowed|signup_disabled/i.test(m))return 'Registrace je teď vypnutá. Napiš správci webu.';
 if(/expired|session.*missing/i.test(m))return 'Odkaz už neplatí. Nech si poslat nový přes Zapomněl jsem heslo.';
 if(/fetch|network|load failed|timeout/i.test(m))return 'Nejde se připojit. Zkontroluj internet a zkus to znovu.';
 return 'Nepovedlo se to. Zkus to za chvíli, a když to nepůjde, napiš správci webu.';
}
function newPassDlg(){
 const d=$('#dlg');if(!d||!session)return;
 d.innerHTML='<h2 class="lgh">Nové heslo</h2><form id="npf" class="lgf">'+hesloPole('np1','Nové heslo (aspoň 8 znaků)','new-password')+hesloPole('np2','Nové heslo znovu','new-password')+'<button class="pri lgo" id="npgo">Uložit heslo</button><p id="nperr" role="alert" class="small lgm"></p></form>';
 if(!d.open)d.showModal();
 $('#npf').onsubmit=async e=>{e.preventDefault();const a=$('#np1').value,b=$('#np2').value,m=$('#nperr');
  if(a.length<8){m.textContent='Heslo musí mít aspoň 8 znaků.';return}if(a!==b){m.textContent='Hesla se neshodují.';return}
  const {error}=await sb.auth.updateUser({password:a});
  if(error){m.textContent=chybaUctu(error);return}
  m.textContent='Heslo je změněné. Jsi přihlášený.';history.replaceState(null,'',location.pathname+'#dashboard');setTimeout(()=>d.close(),1200)};
}
function openLogin(){
 if(session){logout();return}
 let reg=false;const d=$('#dlg'),app=vAplikaci();
 d.innerHTML='<h2 class="lgh" id="lgt">Přihlášení</h2>'+(app?'<p class="small lgw">Jsi v prohlížeči '+app.v+'. Přihlášení se odsud do '+prohlizec()+' nepřenese a upozornění tu zapnout nejdou.<br>'+venBtn(' small')+'</p>':'')+
  '<form id="lf" class="lgf"><input id="le" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required placeholder="E-mail" aria-label="E-mail">'+hesloPole('lp','Heslo','current-password')+
  '<button class="pri lgo" id="lgo">Přihlásit se</button><p id="err" role="alert" class="small lgm"></p><div class="row lgr" id="lgr" hidden></div>'+
  '<p class="small lgm"><a href="#" id="forg">Zapomněl jsem heslo</a> · <a href="#" id="regl">Nemáš účet? Registrace (členové týmu)</a></p></form>';
 d.showModal();
 const msg=(t,b='')=>{$('#err').textContent=t;$('#lgr').innerHTML=b;$('#lgr').hidden=!b};
 const rezim=(r,t)=>{reg=r;$('#lgt').textContent=r?'Registrace člena':'Přihlášení';$('#lgo').textContent=r?'Vytvořit účet':'Přihlásit se';$('#regl').textContent=r?'Už máš účet? Přihlášení':'Nemáš účet? Registrace (členové týmu)';$('#lp').autocomplete=r?'new-password':'current-password';msg(t??(r?'Napiš e-mail, který má správce u tvého jména, a vymysli si heslo (aspoň 8 znaků).':''))};
 const zapomnel=async()=>{const em=$('#le').value.trim();if(!em){msg('Napiš nahoře svůj e-mail a klepni znovu.');$('#le').focus();return}
  msg('Odesílám…');const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});msg(error?chybaUctu(error):'Pokud je e-mail zaregistrovaný, přijde ti odkaz na nové heslo. Koukni i do spamu.')};
 $('#forg').onclick=ev=>{ev.preventDefault();zapomnel()};
 $('#regl').onclick=ev=>{ev.preventDefault();rezim(!reg)};
 $('#lgr').onclick=ev=>{const b=ev.target.closest('[data-lg]');if(!b)return;if(b.dataset.lg==='in'){rezim(false,'Napiš heslo k účtu '+$('#le').value.trim()+'.');$('#lp').value='';$('#lp').focus()}else if(b.dataset.lg==='reg')rezim(true);else zapomnel()};
 const vstup=(em,pw)=>sb.auth.signInWithPassword({email:em,password:pw});
 $('#lf').onsubmit=async e=>{
  e.preventDefault();const em=$('#le').value.trim(),pw=$('#lp').value,go=$('#lgo');
  if(reg&&pw.length<8){msg('Heslo musí mít aspoň 8 znaků.');return}
  if(!sb){msg('Nejde se připojit. Zkontroluj internet a zkus to znovu.');return}
  go.disabled=true;msg(reg?'Zakládám účet…':'Přihlašuji…');
  try{
   if(!reg){
    const {error}=await vstup(em,pw);if(!error){d.close();return}
    const spatne=/^Nesedí/.test(chybaUctu(error));msg(chybaUctu(error),spatne?'<button type="button" class="small" data-lg="zap">Poslat nové heslo</button><button type="button" class="small" data-lg="reg">Ještě nemám účet</button>':'');return;
   }
   const {data:su,error}=await sb.auth.signUp({email:em,password:pw});
   // účet už existuje: když sedí heslo, rovnou přihlásit, jinak nabídnout přihlášení
   if(error?/už účet má/.test(chybaUctu(error)):su&&su.user&&Array.isArray(su.user.identities)&&!su.user.identities.length){
    const r=await vstup(em,pw);if(!r.error){d.close();return}
    msg('Tenhle e-mail už účet má, stačí se přihlásit.','<button type="button" class="pri small" data-lg="in">Přihlásit se</button><button type="button" class="small" data-lg="zap">Zapomněl jsem heslo</button>');return;
   }
   if(error){msg(chybaUctu(error));return}
   if(su&&su.session){msg('Hotovo, účet máš a jsi přihlášený.');setTimeout(()=>{if(d.open&&$('#lf'))d.close()},1600)}
   else msg('Účet je založený. Přišel ti e-mail s potvrzením, klepni v něm na odkaz a pak se přihlas. Koukni i do spamu.');
  }catch(er){msg(chybaUctu(er))}
  finally{if(go.isConnected)go.disabled=false}
 };
}

// ---------- Web otevřený uvnitř jiné aplikace (Instagram, Messenger…): nejdou tam upozornění, ikona na ploše ani přenést přihlášení ----------
const UA=navigator.userAgent,ANDROID=/Android/.test(UA),IOS=/iPad|iPhone|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const prohlizec=()=>IOS?'Safari':'Chrome';
function vAplikaci(){
 const o=(n,v)=>({n,v});
 if(/Barcelona/.test(UA))return o('Threads','Threads');
 if(/Instagram/i.test(UA))return o('Instagram','Instagramu');
 if(/MESSENGER|FB_IAB\/Orca|MessengerLite|FBAN\/Messenger/i.test(UA))return o('Messenger','Messengeru');
 if(/FBAN|FBAV|FB_IAB|FBIOS/i.test(UA))return o('Facebook','Facebooku');
 if(/WhatsApp/i.test(UA))return o('WhatsApp','WhatsAppu');
 if(/Snapchat/i.test(UA))return o('Snapchat','Snapchatu');
 if(/TikTok|musical_ly|BytedanceWebview/i.test(UA))return o('TikTok','TikToku');
 if(/Viber/i.test(UA))return o('Viber','Viberu');
 if(/Telegram/i.test(UA)||window.TelegramWebviewProxy)return o('Telegram','Telegramu');
 if(/Discord/i.test(UA))return o('Discord','Discordu');
 // ostatní aplikace: Android se hlásí jako „wv“, na iPhonu chybí slovo Safari (kromě webu přidaného na plochu)
 if(ANDROID&&/; wv\)/.test(UA))return o('','téhle aplikace');
 if(IOS&&/AppleWebKit/.test(UA)&&!/Safari\//.test(UA)&&navigator.standalone===false)return o('','téhle aplikace');
 return null;
}
const ODKAZ=()=>location.origin+'/';
// Kudy ven, je v každé aplikaci jinak (ověřeno podle testů z podzimu 2026): Instagram a Threads pouštějí jen svůj vlastní odkaz,
// Facebook a Messenger nové okno po klepnutí, ostatní na iPhonu x-safari-https. Android má pro všechny intent.
function venUrl(){
 const u=ODKAZ(),a=vAplikaci(),n=a?a.n:'';
 if(ANDROID)return 'intent://'+location.host+'/#Intent;scheme=https;package=com.android.chrome;end';
 if(n==='Instagram')return 'instagram://extbrowser/?url='+encodeURIComponent(u);
 if(n==='Threads')return 'barcelona://extbrowser/?url='+encodeURIComponent(u);
 return 'x-safari-'+u;
}
const venBtn=c=>'<a class="btn'+c+'" data-ven href="'+esc(venUrl())+'">Otevřít v '+prohlizec()+'</a>';
function ven(e){
 const a=vAplikaci(),u=venUrl();
 if(IOS&&a&&(a.n==='Facebook'||a.n==='Messenger')){e.preventDefault();let w=null;try{w=window.open(u,'_blank')}catch{}if(!w)setTimeout(()=>{if(!document.hidden)location.href=u},400)}
 // jinak odejde samotný odkaz. Když se nic nestalo, ukáže se návod ručně
 setTimeout(()=>{if(!document.hidden){const m=document.getElementById('vappm');if(m)m.hidden=false;if($('#dlg').open&&document.querySelector('#dlg .lgw'))$('#dlg').close();document.getElementById('vapp')?.scrollIntoView({block:'start'})}},2500);
}
// ruční cesta: kde má která aplikace nabídku
const rucne=n=>IOS?(n==='Instagram'||n==='Threads'?'klepni vpravo nahoře na <b>⋯</b> a vyber <b>Otevřít v externím prohlížeči</b>':n==='Facebook'||n==='Messenger'?'klepni na <b>⋯</b> (nebo na ikonu kompasu či sdílení) a vyber <b>Otevřít v externím prohlížeči</b> nebo <b>Otevřít v Safari</b>':'klepni na <b>⋯</b> nebo na ikonu kompasu a vyber <b>Otevřít v Safari</b>'):'klepni vpravo nahoře na tři tečky <b>⋮</b> a vyber <b>Otevřít v externím prohlížeči</b> nebo <b>Otevřít v Chrome</b>';
async function kopirujOdkaz(b){
 let ok=false;try{await navigator.clipboard.writeText(ODKAZ());ok=true}catch{const t=document.createElement('textarea');t.value=ODKAZ();t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}
 b.textContent=ok?'Zkopírováno':ODKAZ();
}
function vAppHlaska(){
 const a=vAplikaci();let el=document.getElementById('vapp'),zav=false;try{zav=sessionStorage.getItem('vapp')==='0'}catch{}
 if(!a||zav){if(el)el.remove();return}if(el)return;
 const p=prohlizec(),v=document.getElementById('view');if(!v)return;
 el=document.createElement('section');el.id='vapp';el.className='card';el.setAttribute('role','note');
 el.innerHTML='<h2>Otevři mě v '+p+'</h2><p>Teď jsi v prohlížeči '+a.v+'. Upozornění ani ikona na ploše tu nefungují a přihlášení se odsud do '+p+' nepřenese.</p><div class="row">'+venBtn(' pri')+'<button type="button" data-odkaz>Zkopírovat odkaz</button><button type="button" data-vappx>Teď ne</button></div>'+
  (IOS&&/^(Instagram|Threads|Facebook|Messenger)$/.test(a.n)?'<p class="mut small">'+a.n+' se ještě může zeptat, jestli smí otevřít jinou aplikaci. Potvrď to.</p>':'')+
  '<p class="small" id="vappm" hidden>Když se nic neotevřelo: '+rucne(a.n)+'. Nebo si odkaz zkopíruj a vlož ho do '+p+'.</p>';
 v.before(el);
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-ven]')){ven(e);return}
 let b;if(b=e.target.closest('[data-odkaz]')){kopirujOdkaz(b);return}
 if(e.target.closest('[data-vappx]')){try{sessionStorage.setItem('vapp','0')}catch{}document.getElementById('vapp')?.remove()}
});
vAppHlaska();
