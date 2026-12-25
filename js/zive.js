// ---------- Živá data: co přibude (nábor, zpětná vazba, pokuty, závody…), objeví se samo, bez zavírání a otevírání aplikace ----------
(()=>{
const KROK=3e4,VSE=4;               // správci: nábor a zpětná vazba každých 30 s, všechno ostatní každé 2 minuty
const HRA=['zabava','trener'];      // tady běží minihry a stopky, stránka se pod rukama nepřekresluje
const S={bezi:false,posl:0,ceka:false,tik:0,t:0};
const prihlasen=()=>typeof session!=='undefined'&&!!session&&!!sb;
const spravce=()=>typeof canWrite!=='undefined'&&canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const lze=()=>hotovo&&!rozepsano()&&!HRA.includes(pageRaw())&&!(typeof wr!=='undefined'&&wr);
// vsude: změnila se hlavní data (závody, tým…); jinak stačí stránky, kde jsou data správce a pokuty
function prekresli(vsude){
 if(window.Extra&&Extra.badge)Extra.badge();
 if(!vsude&&!['sprava','dashboard','pokuty'].includes(pageRaw()))return;
 if(!lze()){S.ceka=true;return}
 S.ceka=false;const y=scrollY;render();if(Math.abs(scrollY-y)>2)scrollTo(0,y);
}
async function obnov(vse){
 if(S.bezi||document.hidden||!prihlasen())return;S.bezi=true;S.posl=Date.now();
 try{
  const u=[];
  if(spravce()){if(window.Sezona)u.push(Sezona.obnov);if(window.Vazba)u.push(Vazba.obnov);if(vse){if(window.Extra)u.push(Extra.obnovZar);if(window.Admin)u.push(Admin.obnov)}}
  if(vse&&window.Pokuty)u.push(Pokuty.obnov);
  const r=(await Promise.all(u.map(f=>Promise.resolve().then(f).catch(()=>({}))))).filter(x=>x&&x.zmena);
  if(!prihlasen())return;
  if(r.length)prekresli();
  const n=r.filter(x=>x.zprava);if(n.length)oznam(n);
 }finally{S.bezi=false}
}
// lišta dole: něco nového přišlo, klepnutím se otevře
function oznam(l){
 document.getElementById('zivo')?.remove();const d=document.createElement('div');d.id='zivo';d.className='xask';d.setAttribute('role','status');
 d.innerHTML='<b>'+l.map(x=>esc(x.zprava)).join('<br>')+'</b><div class="row"><button class="pri" data-zivo="'+esc(l[0].sekce)+'">Otevřít</button><button data-zivo="">Zavřít</button></div>';
 document.body.append(d);clearTimeout(S.t);S.t=setTimeout(()=>d.remove(),25000);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-zivo]');
 if(b){document.getElementById('zivo')?.remove();if(b.dataset.zivo&&window.Admin)Admin.otevri('zpravy',b.dataset.zivo);return}
 if(e.target.closest('[data-sprt]')&&Date.now()-S.posl>5e3)obnov(true);
});
// po návratu do aplikace a po otevření admin panelu hned
const hned=()=>{if(!document.hidden&&Date.now()-S.posl>5e3)obnov(true)};
document.addEventListener('visibilitychange',hned);addEventListener('focus',hned);addEventListener('pageshow',e=>{if(e.persisted)hned()});
addEventListener('hashchange',()=>{S.ceka=false;if(location.hash==='#sprava'||location.hash==='#pokuty')hned()});
setInterval(()=>{
 if(document.hidden)return;
 if(S.ceka&&lze())prekresli(true);
 if(!prihlasen())return;
 const vse=++S.tik%VSE===0;obnov(vse);
 if(vse&&!HRA.includes(pageRaw()))refreshAll();
},KROK);
// klepnutí na upozornění pro správce: otevře rovnou zájemce, zpětnou vazbu nebo hlášky ke schválení (adresa z upozornění, počká se na přihlášení)
const CILE={'#sprava-nabor':['sprava','Nábor'],'#sprava-vazba':['sprava','Zpětná vazba'],'#zabava-hlasky':['zabava']};
function cil(){
 const c=CILE[location.hash];if(!c)return;const [str,sec]=c,do_=Date.now()+25e3;
 history.replaceState(null,'',location.pathname+location.search+'#'+str);if(hotovo)render();
 const zkus=()=>{
  if(pageRaw()!==str||Date.now()>do_)return;
  if(spravce()&&hotovo){
   if(sec&&window.Admin&&Sezona.openCount()>=0&&document.querySelector('.sprt')){Admin.otevri('zpravy',sec);return}
   const zed=()=>{const b=document.querySelector('#fun-zed [data-fun=zok]'),d=b&&b.closest('details');if(d)d.open=true;return b};
   if(!sec&&zed()){const jdi=()=>{if(pageRaw()===str)zed()?.closest('.fun-q').scrollIntoView({block:'center'})};setTimeout(jdi,60);setTimeout(jdi,700);return}
  }
  setTimeout(zkus,300);
 };
 zkus();
}
addEventListener('hashchange',cil);cil();
window.Zive={obnov,prekresli};
})();
