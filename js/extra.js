/* Extra: světlý režim, tématické banery, týdenní souhrn, aplikace (PWA), upozornění do telefonu,
   QR kód, plakát pozvánky a diplom (PDF). Většina nástrojů je jen pro správce. */
/* global esc,canWrite,asVisitor,sb,db,render,$,data,today,day,ran,time,fmt,result,save,foldSec,qrcode,training */
(function(){
const admin=()=>canWrite&&!(typeof asVisitor!=='undefined'&&asVisitor);
const VAPID='BOB2XIRbUDeyWdeMjPRAaqNGiZYFkxwg32k3biNeiGub4h2hvBwzno2QnE3Xg8UuOh1SZ0SbNJ-lmfqSTc1iBBw';
const ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const cfgDoc=id=>(typeof data!=='undefined'&&data.nastaveni||[]).find(x=>x.id===id)||{};
const stripTags=s=>String(s==null?'':s).replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const toast=t=>{const m=document.getElementById('xmsg');if(m)m.textContent=t};

/* ---------- 1) Světlý / tmavý režim ---------- */
const MODES=['auto','light','dark'],MODE_TXT={auto:'🌓 Vzhled: podle telefonu',light:'☀️ Vzhled: světlý',dark:'🌙 Vzhled: tmavý'};
const mode=()=>'auto';
const systemLight=()=>matchMedia('(prefers-color-scheme:light)').matches;
const effective=()=>{const m=mode();return m==='auto'?(systemLight()?'light':'dark'):m};
function applyTheme(){
 const t=effective();
 document.documentElement.dataset.theme=t;
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#f4f3ec':'#121311';
 const b=document.getElementById('themebtn');if(b)b.textContent=MODE_TXT[mode()];
}
try{matchMedia('(prefers-color-scheme:light)').addEventListener('change',()=>{if(mode()==='auto')applyTheme()})}catch{}

/* ---------- 2) Banery podle období ---------- */
const md=s=>String(s).slice(5,10);
const inRange=(a,b)=>{const t=md(today);return a<=b?t>=a&&t<=b:t>=a||t<=b};
function bannerDef(){
 const c=cfgDoc('banery');if(c.vyp)return null;
 if(c.zalozeni&&/^\d{4}-\d\d-\d\d$/.test(c.zalozeni)){
  const t=new Date(today+'T12:00:00Z'),z=new Date(c.zalozeni+'T12:00:00Z');
  for(let k=0;k<=3;k++){const d=new Date(t.getTime()-k*864e5);
   if(d.getUTCMonth()===z.getUTCMonth()&&d.getUTCDate()===z.getUTCDate()){const n=t.getUTCFullYear()-z.getUTCFullYear();
    return {id:'nar',ico:'🎂',t:'Našemu týmu je dnes '+(n>0?n+' '+(n===1?'rok':n<5?'roky':'let'):'… narozeniny')+'!',s:'Díky všem, kdo s námi běhají, fandí a drží nám stříkačky. Na další roky!'};}}
 }
 if(inRange('12-20','12-26'))return {id:'vanoce',ico:'🎄',t:'Veselé Vánoce!',s:'Přejeme klidné svátky, pevné zdraví a v novém roce rychlé útoky.'};
 if(inRange('12-27','12-31'))return {id:'silvestr',ico:'🎆',t:'Šťastný Silvestr!',s:'Ať vám nic nedohoří a nový rok trefí všechny terče.'};
 if(inRange('01-01','01-03'))return {id:'novy',ico:'🥂',t:'Šťastný nový rok!',s:'Ať je sezóna rychlá, zdravá a plná bedýnek.'};
 if(inRange('03-20','04-20'))return {id:'sezona',ico:'🚒',t:'Sezóna začíná!',s:'Stříkačky jsou nachystané. Sledujte kalendář a přijďte nám zafandit.'};
 return null;
}
function banner(){
 const b=bannerDef();if(!b)return '';
 if(ls.get('xbn-'+b.id+'-'+today.slice(0,4))==='1')return '';
 return '<div class="xbn" role="note"><span class="xbn-i" aria-hidden="true">'+b.ico+'</span><div><b>'+esc(b.t)+'</b><span>'+esc(b.s)+'</span></div><button type="button" class="xbn-x" data-xbn="'+b.id+'" aria-label="Skrýt">✕</button></div>';
}

/* ---------- 3) Týdenní souhrn ---------- */
const addDays=(s,n)=>new Date(new Date(s+'T12:00:00Z').getTime()+n*864e5).toISOString().slice(0,10);
const short=d=>{const a=String(d).split('-');return +a[2]+'. '+ +a[1]+'.'};
async function countSince(table,from){
 try{const {count,error}=await sb.from(table).select('id',{count:'exact',head:true}).gte('created_at',from+'T00:00:00');if(error)return null;return count}catch{return null}
}
async function countOpen(table){
 try{const {count,error}=await sb.from(table).select('id',{count:'exact',head:true}).eq('vyrizeno',false);if(error)return null;return count}catch{return null}
}
async function weeklyText(){
 const from=addDays(today,-7),to=addDays(today,7);
 const done=data.zavody.filter(r=>ran(r)&&r.date>from&&r.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
 const next=data.zavody.filter(r=>!ran(r)&&r.date>=today&&r.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
 const L=['🚒 SDH Krásná – souhrn týdne ('+short(from)+' – '+short(today)+')',''];
 L.push('🏁 Výsledky');
 if(done.length)done.forEach(r=>L.push('• '+r.name+' ('+short(r.date)+')'+(stripTags(result(r))?': '+stripTags(result(r)):'')+(+r.rank>0?', '+r.rank+'. místo':'')));
 else L.push('• tenhle týden bez závodu');
 L.push('','📅 Příští týden');
 if(next.length)next.forEach(r=>L.push('• '+r.name+' ('+short(r.date)+(r.start?', '+r.start:'')+')'));
 else L.push('• nic v kalendáři');
 try{const P=window.Pokuty&&Pokuty.state;
  if(P&&P.loaded){const due=P.pokuty.filter(p=>p.stav==='potvrzena'),sum=due.reduce((a,p)=>a+(+p.castka||0),0),who=new Set(due.map(p=>p.clen)).size;
   L.push('','💰 Pokuty: dluh '+sum+' Kč ('+who+' '+(who===1?'člověk':who<5?'lidé':'lidí')+')')}}catch{}
 const [nn,no,vn,vo]=await Promise.all([countSince('nabor',from),countOpen('nabor'),countSince('zpetna_vazba',from),countOpen('zpetna_vazba')]);
 if(nn!=null)L.push('','✋ Noví zájemci o nábor: '+nn+(no?' (nevyřízených celkem '+no+')':''));
 if(vn!=null)L.push('💬 Zpětná vazba: '+vn+' nových'+(vo?' (nepřečtených celkem '+vo+')':''));
 return L.join('\n');
}

/* ---------- Ikony do admin panelu (stejný styl jako menu: linkové SVG místo emoji) ---------- */
const ICO={'⚙':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
'💾':'<path d="M5 4h11l3 3v13H5zM8 4v5h7M8 20v-6h8v6"/>','👁':'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>','👀':'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
'✋':'<path d="M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="3.5"/><path d="M19 8v6M22 11h-6"/>','📩':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
'💬':'<path d="M4 5h16v11H9l-5 4z"/>','📜':'<path d="M7 3h10v18H7z"/><path d="M10 8h4M10 12h4M10 16h3"/>','🧰':'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
'📊':'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>','🛠':'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
'📱':'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>','🖼':'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
'🏅':'<circle cx="12" cy="9" r="5"/><path d="m8.5 13-1.500 8 4.500-3 4.500 3-1.500-8"/>','🗓':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>','📅':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
'📣':'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>','🎄':'<path d="m12 3 6 8h-3l4 6H5l4-6H6z"/><path d="M12 17v4"/>',
'✏':'<path d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/>','📋':'<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 3h6v4H9zM9 12h6M9 16h4"/>','📤':'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
'⚡':'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>','✅':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>','🔄':'<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>',
'🔔':'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>','💻':'<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 20h20"/>','📲':'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
'🗑':'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>','💰':'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v10M14.500 9.500c-.5-.8-1.400-1.200-2.500-1.200-1.400 0-2.500.8-2.500 1.900s1 1.600 2.500 1.900 2.500.8 2.500 1.900-1.100 1.900-2.500 1.900c-1.100 0-2-.4-2.500-1.200"/>','🤖':'<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13v1M15 13v1"/>'};
function ico(html){
 return String(html).replace(/(<(?:h1|h2|h3|button|summary|b|a)\b[^>]*>(?:<h2>)?)(\p{Extended_Pictographic})\uFE0F?\s*/gu,(m,a,e)=>{const p=ICO[e];return p?a+'<svg class="vz-ic xic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>':m});
}

/* ---------- Zařízení s upozorněními (jen správce) ---------- */
const DV={rows:null,ucty:[],err:'',busy:false};
async function loadDev(force){
 if(DV.busy||(DV.rows&&!force))return;DV.busy=true;
 try{
  const [a,b]=await Promise.all([sb.from('push_odber').select('id,zarizeni,created_at,email').order('created_at',{ascending:false}),sb.from('pokuty_ucty').select('email,clen')]);
  if(a.error)throw a.error;DV.rows=a.data||[];DV.ucty=b.data||[];DV.err='';
 }catch(e){DV.rows=[];DV.err='Zařízení se nepodařilo načíst: '+(e.message||e)}
 DV.busy=false;render();
}
const devName=z=>({iphone:'iPhone',android:'Android',pocitac:'Počítač'}[z]||'Neznámé zařízení');
function devicesCard(){
 if(!admin())return '';
 loadDev();
 if(!DV.rows)return foldSec('📱 Zařízení s upozorněními','<p class="mut">Načítám…</p>');
 const mem=id=>(data.tym||[]).find(m=>m.id===id),by={},free=[];
 DV.rows.forEach(r=>{const u=DV.ucty.find(x=>String(x.email).toLowerCase()===String(r.email||'').toLowerCase()),m=u&&mem(u.clen);if(m)(by[m.id]=by[m.id]||{m,l:[]}).l.push(r);else free.push(r)});
 const one=r=>'<div class="xdev"><span>'+esc(devName(r.zarizeni))+' <span class="mut small">· od '+new Date(r.created_at).toLocaleDateString('cs-CZ')+'</span></span><button class="small" data-xdevdel="'+esc(r.id)+'" aria-label="Odebrat zařízení">Odebrat</button></div>';
 const ppl=Object.values(by).sort((a,b)=>a.m.name.localeCompare(b.m.name,'cs'));
 const without=(data.tym||[]).filter(m=>!by[m.id]&&!(m.squad?m.squad==='zalozni':m.role==='Náhradník'));
 return foldSec('📱 Zařízení s upozorněními',
  '<p class="mut small">Kdo má zapnutá upozornění. Zařízení se k členovi přiřadí, když se na něm přihlásí jeho účet (propojený v Pokutách).</p>'+
  '<p><b>'+DV.rows.length+'</b> '+(DV.rows.length===1?'zařízení':DV.rows.length>1&&DV.rows.length<5?'zařízení':'zařízení')+' · <b>'+ppl.length+'</b> '+(ppl.length===1?'člen':'členů')+' z týmu</p>'+
  (DV.err?'<p role="alert">'+esc(DV.err)+'</p>':'')+
  (ppl.length?'<div class="xdevg">'+ppl.map(x=>'<div class="xdevp"><b>'+esc(x.m.name)+'</b>'+x.l.map(one).join('')+'</div>').join('')+'</div>':'')+
  (free.length?'<div class="xdevp"><b>Bez přiřazení</b> <span class="mut small">(návštěvníci a nepřihlášená zařízení)</span>'+free.map(one).join('')+'</div>':'')+
  (!DV.rows.length&&!DV.err?'<p class="mut">Zatím nikdo nemá upozornění zapnutá.</p>':'')+
  (without.length&&DV.rows.length?'<p class="mut small" style="margin-top:10px">Bez zařízení: '+without.map(m=>esc(m.name)).join(', ')+'</p>':'')+
  '<div class="row"><button class="small" data-xdevref>🔄 Obnovit</button></div>');
}
/* poslat upozornění jednomu členovi (např. připomenutí dluhu z Pokut) */
async function pushTo(clen,title,body,url){
 const {data:r,error}=await sb.functions.invoke('poslat-push',{body:{title,body,url:url||'/',clen}});
 if(error)throw error;return r&&r.odeslano!=null?r.odeslano:0;
}
function weeklyCard(){
 if(!admin())return '';
 const dow=new Date(today+'T12:00:00Z').getUTCDay();
 if(dow!==1||ls.get('xwk-'+today)==='1')return '';
 return '<section class="card xwk"><h2>🗓️ Souhrn týdne</h2><textarea rows="9" data-wk readonly aria-label="Souhrn týdne">Načítám…</textarea><div class="row"><button class="pri" data-xcopy>📋 Zkopírovat</button><button data-xwa>💬 Poslat přes WhatsApp</button><button data-xwkx>Skrýt do příště</button></div></section>';
}
let wkBusy=false;
async function fillWeekly(){
 const t=document.querySelector('textarea[data-wk]:not([data-done])');if(!t||wkBusy)return;wkBusy=true;t.dataset.done='1';
 try{t.value=await weeklyText()}catch{t.value='Souhrn se nepodařilo sestavit.'}wkBusy=false;
}
async function copyText(txt){
 try{await navigator.clipboard.writeText(txt);return true}catch{}
 try{const t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch{return false}
}

/* ---------- 4) QR kód ---------- */
const ORIGIN=location.origin;
function qrModules(url){
 const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount();
 return {n,at:(r,c)=>q.isDark(r,c)};
}
function drawQR(ctx,url,x,y,size,fg,bg){
 const m=qrModules(url),pad=2,cell=size/(m.n+pad*2);
 ctx.fillStyle=bg;ctx.fillRect(x,y,size,size);ctx.fillStyle=fg;
 for(let r=0;r<m.n;r++)for(let c=0;c<m.n;c++)if(m.at(r,c))ctx.fillRect(Math.floor(x+(c+pad)*cell),Math.floor(y+(r+pad)*cell),Math.ceil(cell),Math.ceil(cell));
}
const targets=()=>{
 const seen=new Set(),out=[['Web (úvodní stránka)',ORIGIN+'/']];
 document.querySelectorAll('#menu a[href^="#"]').forEach(a=>{const h=a.getAttribute('href');if(h==='#dashboard'||h==='#sprava'||seen.has(h))return;seen.add(h);out.push([a.textContent.replace(/NOVÉ/,'').replace(/[^\p{L}\p{N} ]+/gu,'').trim(),ORIGIN+'/'+h])});
 if(!seen.has('#sezona'))out.push(['Přehled sezóny',ORIGIN+'/#sezona']);
 out.push(['Nábor: formulář „Chci se přidat“ (O nás)',ORIGIN+'/#onas']);
 return out;
};
const targetOpts=T=>T.map((t,i)=>'<option value="'+i+'">'+esc(t[0])+'</option>').join('');
function openQR(){
 const d=$('#dlg'),T=targets();
 d.innerHTML='<h2>📱 QR kód</h2><p class="mut small">Pro plakáty, auto nebo dres. Kdo ho vyfotí telefonem, otevře stránku.</p>'+
 '<label class="full">Kam má odkaz vést<select id="qr-t">'+targetOpts(T)+'<option value="x">Vlastní adresa…</option></select></label>'+
 '<label class="full" id="qr-ul" hidden>Adresa<input id="qr-u" type="url" placeholder="https://" maxlength="300"></label>'+
 '<canvas id="qr-c" width="1000" height="1000" style="display:block;width:100%;max-width:260px;margin:12px auto;border-radius:8px;background:#fff"></canvas>'+
 '<p class="mut small" id="qr-url" style="text-align:center;word-break:break-all"></p><p class="small" id="xmsg" role="status"></p>'+
 '<div class="row"><button class="pri" data-qrdl>⬇️ Stáhnout PNG</button><button data-qrdl="svg">⬇️ Stáhnout SVG</button><button data-close>Zavřít</button></div>';
 const sel=$('#qr-t'),inp=$('#qr-u');
 const url=()=>sel.value==='x'?(inp.value.trim()||ORIGIN+'/'):T[+sel.value][1];
 const draw=()=>{$('#qr-ul').hidden=sel.value!=='x';const u=url();try{const c=$('#qr-c');drawQR(c.getContext('2d'),u,0,0,1000,'#121311','#ffffff');$('#qr-url').textContent=u;toast('')}catch{toast('Tuhle adresu se nepodařilo zakódovat (je moc dlouhá).')}};
 sel.onchange=draw;inp.oninput=draw;draw();
 d.querySelectorAll('[data-qrdl]').forEach(b=>b.onclick=async()=>{
  const u=url(),slug='sdh-krasna-qr';
  if(b.dataset.qrdl==='svg'){const m=qrModules(u),pad=2,N=m.n+pad*2;let p='';for(let r=0;r<m.n;r++)for(let c=0;c<m.n;c++)if(m.at(r,c))p+='M'+(c+pad)+' '+(r+pad)+'h1v1h-1z';
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+N+' '+N+'" shape-rendering="crispEdges"><rect width="'+N+'" height="'+N+'" fill="#fff"/><path d="'+p+'" fill="#121311"/></svg>';
   toast(await save(slug+'.svg',new Blob([svg],{type:'image/svg+xml'}))?'Uloženo.':'Stažení se nepovedlo.');return}
  const blob=await new Promise(ok=>$('#qr-c').toBlob(ok,'image/png'));
  toast(await save(slug+'.png',blob)?'Uloženo.':'Stažení se nepovedlo.');
 });
 if(!d.open)d.showModal();
}

/* ---------- 5) Obrázky: plakát a diplom ---------- */
const img=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
async function fonts(){try{await Promise.all(['800 100px "Barlow Condensed"','700 40px "Outfit"','500 40px "Outfit"'].map(f=>document.fonts.load(f)))}catch{}}
const FD='"Barlow Condensed","Arial Narrow",system-ui,sans-serif',FB='"Outfit",system-ui,sans-serif';
function wrap(ctx,text,maxW){
 const out=[];String(text||'').split('\n').forEach(par=>{let line='';par.split(/\s+/).filter(Boolean).forEach(w=>{const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});out.push(line)});
 return out;
}
function fitText(ctx,text,font,size,maxW,minSize){
 let s=size;do{ctx.font=font(s);if(ctx.measureText(text).width<=maxW)break;s-=4}while(s>minSize);return s;
}
async function drawPoster(c,o){
 const W=c.width=o.w,H=c.height=o.h,x=c.getContext('2d'),u=W/1080,light=o.light;
 const ink=light?'#1c1e1a':'#f4f3ec',mut=light?'#5b5f52':'#bcbfb1',acc=light?'#b45309':'#facc15';
 if(light){x.fillStyle='#fff';x.fillRect(0,0,W,H)}else{
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1c1e1a');g.addColorStop(1,'#121311');x.fillStyle=g;x.fillRect(0,0,W,H);
  const r=x.createRadialGradient(W*.9,H*.12,0,W*.9,H*.12,W*.9);r.addColorStop(0,'rgba(250,204,21,.28)');r.addColorStop(1,'rgba(250,204,21,0)');x.fillStyle=r;x.fillRect(0,0,W,H)}
 x.fillStyle=acc;x.fillRect(0,0,W,14*u);x.fillRect(0,H-14*u,W,14*u);
 x.textAlign='center';x.textBaseline='alphabetic';
 let y=(o.h/o.w>1.6?150:110)*u;
 const logo=await img('obrazky/erb.png');
 if(logo){const s=(o.h/o.w>1.6?230:190)*u,k=Math.min(s/logo.width,s/logo.height);x.drawImage(logo,(W-logo.width*k)/2,y,logo.width*k,logo.height*k);y+=logo.height*k+60*u}else y+=40*u;
 x.fillStyle=mut;x.font='600 '+(40*u)+'px '+FB;x.fillText('SDH KRÁSNÁ',W/2,y);y+=50*u;
 x.fillStyle=ink;
 const title=(o.title||'').toUpperCase();
 const ts=fitText(x,title,s=>'800 '+s+'px '+FD,170*u,W-120*u,70*u);
 x.font='800 '+ts+'px '+FD;const tl=wrap(x,title,W-120*u);
 tl.forEach(l=>{y+=ts*.95;x.fillText(l,W/2,y)});y+=30*u;
 if(o.sub){x.fillStyle=acc;x.font='700 '+(58*u)+'px '+FD;wrap(x,o.sub.toUpperCase(),W-140*u).forEach(l=>{y+=64*u;x.fillText(l,W/2,y)});y+=30*u}
 const rows=[['📅',o.date],['🕘',o.time],['📍',o.place]].filter(r=>r[1]);
 y+=30*u;
 rows.forEach(([ic,t])=>{x.fillStyle=ink;x.font='700 '+(62*u)+'px '+FB;const ls_=wrap(x,t,W-260*u);
  ls_.forEach((l,i)=>{y+=70*u;x.textAlign='center';x.fillText((i===0?ic+'  ':'')+l,W/2,y)});y+=26*u});
 if(o.line){y+=24*u;x.fillStyle=mut;x.font='500 '+(44*u)+'px '+FB;wrap(x,o.line,W-200*u).forEach(l=>{y+=54*u;x.fillText(l,W/2,y)})}
 if(o.qr){const qs=Math.min(300*u,Math.max(220*u,(H-y)*.28)),by=H-qs-120*u,qx=(W-qs)/2;
  try{const pad=14*u;x.fillStyle='#fff';x.fillRect(qx-pad,by-pad,qs+pad*2,qs+pad*2);drawQR(x,o.qr,qx,by,qs,'#121311','#ffffff')}catch{}
  x.fillStyle=mut;x.font='600 '+(36*u)+'px '+FB;x.textAlign='center';x.fillText(o.qr.replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,by+qs+62*u)}
 else{x.fillStyle=mut;x.font='600 '+(38*u)+'px '+FB;x.fillText(location.host,W/2,H-70*u)}
}
async function drawDiplom(c,o){
 const W=c.width=2339,H=c.height=1654,x=c.getContext('2d');
 x.fillStyle='#fbf8ee';x.fillRect(0,0,W,H);
 x.strokeStyle='#b45309';x.lineWidth=14;x.strokeRect(70,70,W-140,H-140);
 x.strokeStyle='#dc2626';x.lineWidth=4;x.strokeRect(105,105,W-210,H-210);
 x.textAlign='center';x.textBaseline='alphabetic';
 const logo=await img('obrazky/erb.png');let y=170;
 if(logo){const s=230,k=Math.min(s/logo.width,s/logo.height);x.drawImage(logo,(W-logo.width*k)/2,y,logo.width*k,logo.height*k);y+=logo.height*k+30}
 x.fillStyle='#1c1e1a';x.font='800 200px '+FD;x.fillText('DIPLOM',W/2,y+150);y+=150;
 x.fillStyle='#b45309';const ts=fitText(x,(o.typ||'').toUpperCase(),s=>'700 '+s+'px '+FD,120,W-420,60);x.font='700 '+ts+'px '+FD;x.fillText((o.typ||'').toUpperCase(),W/2,y+ts+20);y+=ts+20;
 x.fillStyle='#5b5f52';x.font='500 46px '+FB;x.fillText('se uděluje',W/2,y+80);y+=80;
 x.fillStyle='#1c1e1a';const ns=fitText(x,o.jmeno||'',s=>'800 '+s+'px '+FD,230,W-420,90);x.font='800 '+ns+'px '+FD;x.fillText(o.jmeno||'',W/2,y+ns);y+=ns+10;
 {const nw=x.measureText(o.jmeno||'').width/2;x.strokeStyle='#b45309';x.lineWidth=3;x.beginPath();x.moveTo(W/2-nw,y+20);x.lineTo(W/2+nw,y+20);x.stroke()}
 if(o.text){x.fillStyle='#3a3e35';x.font='500 52px '+FB;wrap(x,o.text,W-520).slice(0,4).forEach((l,i)=>x.fillText(l,W/2,y+95+i*66))}
 x.fillStyle='#1c1e1a';x.font='500 44px '+FB;x.textAlign='left';x.fillText((o.misto?o.misto+', ':'')+(o.datum||''),210,H-210);
 x.textAlign='right';x.strokeStyle='#1c1e1a';x.lineWidth=2;x.beginPath();x.moveTo(W-640,H-240);x.lineTo(W-210,H-240);x.stroke();
 x.fillStyle='#5b5f52';x.font='500 36px '+FB;x.fillText(o.podpis||'Velitel sboru',W-210,H-190);
}
/* Minimální PDF z jednoho JPEG obrázku (bez knihoven) */
async function pdfFromCanvas(c,dpi){
 const jpg=new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg',.93))).arrayBuffer());
 const w=c.width,h=c.height,pw=+(w*72/dpi).toFixed(2),ph=+(h*72/dpi).toFixed(2),enc=new TextEncoder(),parts=[],offs=[];let len=0;
 const push=b=>{if(typeof b==='string')b=enc.encode(b);parts.push(b);len+=b.length};
 const obj=(n,b)=>{offs[n]=len;push(n+' 0 obj\n'+b+'\nendobj\n')};
 push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');
 obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+pw+' '+ph+']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>');
 offs[4]=len;push('4 0 obj\n<</Type/XObject/Subtype/Image/Width '+w+'/Height '+h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jpg.length+'>>\nstream\n');push(jpg);push('\nendstream\nendobj\n');
 const cs='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';obj(5,'<</Length '+cs.length+'>>\nstream\n'+cs+'\nendstream');
 const xr=len;push('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)push(String(offs[i]).padStart(10,'0')+' 00000 n \n');
 push('trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');
 return new Blob(parts,{type:'application/pdf'});
}
const pickKind=k=>({story:{w:1080,h:1920,dpi:200,name:'plakat-story'},a4:{w:1654,h:2339,dpi:200,name:'plakat-A4'}}[k]);
async function openPoster(){
 const d=$('#dlg'),PT=targets();await fonts();
 d.innerHTML='<h2>🖼️ Plakát pozvánky</h2><p class="mut small">Vyplň údaje, vedle se hned kreslí náhled. Stáhneš ho jako obrázek nebo PDF.</p>'+
 '<form id="xp" class="xform" onsubmit="return false">'+
 '<label class="full">Nadpis<input name="title" value="Pozvánka na soutěž" maxlength="60"></label>'+
 '<label class="full">Podnadpis<input name="sub" value="O pohár starosty obce" maxlength="80"></label>'+
 '<label>Datum<input name="date" value="" placeholder="sobota 20. června 2027" maxlength="60"></label>'+
 '<label>Čas<input name="time" value="" placeholder="od 9:00" maxlength="40"></label>'+
 '<label class="full">Místo<input name="place" value="" placeholder="Hřiště v Krásné" maxlength="80"></label>'+
 '<label class="full">Dodatek<input name="line" value="Občerstvení zajištěno, vstup volný." maxlength="120"></label>'+
 '<label>Formát<select name="kind"><option value="story">Instagram story (9:16)</option><option value="a4">A4 na tisk</option></select></label>'+
 '<label class="chk"><input type="checkbox" name="qr" checked> QR kód</label>'+'<label class="full">QR vede na<select name="qrt">'+targetOpts(PT)+'</select></label>'+
 '<label class="chk"><input type="checkbox" name="light"> Světlý (úsporný tisk)</label></form>'+
 '<canvas id="xp-c" style="display:block;width:100%;max-width:300px;margin:12px auto;border-radius:10px;border:1px solid var(--line)"></canvas><p class="small" id="xmsg" role="status"></p>'+
 '<div class="row"><button class="pri" data-xpdl="png">⬇️ Obrázek</button><button data-xpdl="pdf">⬇️ PDF</button><button data-close>Zavřít</button></div>';
 const f=$('#xp');let t=0;
 const vals=()=>{const k=pickKind(f.kind.value);return {w:k.w,h:k.h,title:f.title.value,sub:f.sub.value,date:f.date.value,time:f.time.value,place:f.place.value,line:f.line.value,qr:f.qr.checked?PT[+f.qrt.value][1]:null,light:f.light.checked}};
 const paint=()=>drawPoster($('#xp-c'),vals());
 f.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(paint,150)});f.addEventListener('change',paint);paint();
 d.querySelectorAll('[data-xpdl]').forEach(b=>b.onclick=async()=>{
  const k=pickKind(f.kind.value),c=document.createElement('canvas');await drawPoster(c,vals());toast('Připravuji…');
  try{
   if(b.dataset.xpdl==='pdf')toast(await save(k.name+'.pdf',await pdfFromCanvas(c,k.dpi))?'Uloženo.':'Stažení se nepovedlo.');
   else toast(await save(k.name+'.png',await new Promise(ok=>c.toBlob(ok,'image/png')))?'Uloženo.':'Stažení se nepovedlo.');
  }catch{toast('Stažení se nepovedlo.')}
 });
 if(!d.open)d.showModal();
}
const AWARDS=['Člen měsíce','Nejlepší útok sezóny','Hasič roku','Nejlepší parťák','Nejspolehlivější člen','Nováček roku','Za věrnost sboru'];
async function openDiplom(){
 const d=$('#dlg');await fonts();
 const names=(data.tym||[]).map(m=>m.name).filter(Boolean).sort((a,b)=>a.localeCompare(b,'cs'));
 d.innerHTML='<h2>🏅 Diplom / ocenění</h2><p class="mut small">Vyber ocenění a jméno, výsledek je A4 na šířku v PDF.</p>'+
 '<form id="xd" class="xform" onsubmit="return false">'+
 '<label class="full">Ocenění<input name="typ" list="xd-aw" value="'+esc(AWARDS[0])+'" maxlength="50"></label><datalist id="xd-aw">'+AWARDS.map(a=>'<option value="'+esc(a)+'">').join('')+'</datalist>'+
 '<label class="full">Jméno<input name="jmeno" list="xd-nm" placeholder="Vyber ze seznamu nebo napiš" maxlength="60"></label><datalist id="xd-nm">'+names.map(a=>'<option value="'+esc(a)+'">').join('')+'</datalist>'+
 '<label class="full">Text<textarea name="text" rows="3" maxlength="220" placeholder="Za skvělé výkony, nasazení a dobrou partu.">Za skvělé výkony, nasazení a dobrou partu v týmu.</textarea></label>'+
 '<label>Místo<input name="misto" value="Krásná" maxlength="40"></label><label>Datum<input name="datum" value="'+esc(day(today))+'" maxlength="30"></label>'+
 '<label class="full">Podpis pod čárou<input name="podpis" value="Velitel sboru" maxlength="40"></label></form>'+
 '<canvas id="xd-c" style="display:block;width:100%;margin:12px auto;border-radius:6px;border:1px solid var(--line)"></canvas><p class="small" id="xmsg" role="status"></p>'+
 '<div class="row"><button class="pri" data-xddl="pdf">⬇️ PDF na tisk</button><button data-xddl="png">⬇️ Obrázek</button><button data-close>Zavřít</button></div>';
 const f=$('#xd');let t=0;const vals=()=>Object.fromEntries(new FormData(f));
 const paint=()=>drawDiplom($('#xd-c'),vals());
 f.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(paint,150)});paint();
 d.querySelectorAll('[data-xddl]').forEach(b=>b.onclick=async()=>{
  const c=document.createElement('canvas');await drawDiplom(c,vals());const nm='diplom-'+String(f.jmeno.value||'bez-jmena').normalize('NFD').replace(/[^\w ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase();
  try{toast(b.dataset.xddl==='pdf'?(await save(nm+'.pdf',await pdfFromCanvas(c,200))?'Uloženo.':'Stažení se nepovedlo.'):(await save(nm+'.png',await new Promise(ok=>c.toBlob(ok,'image/png')))?'Uloženo.':'Stažení se nepovedlo.'))}catch{toast('Stažení se nepovedlo.')}
 });
 if(!d.open)d.showModal();
}

/* ---------- 6) Aplikace (PWA) a upozornění ---------- */
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;navPlace()});
window.addEventListener('appinstalled',()=>{deferred=null;navPlace()});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
function installApp(){
 const d=$('#dlg');
 const tabs={
  ios:'<ol class="xsteps"><li>Otevři web v <b>Safari</b> (v jiném prohlížeči to na iPhonu nejde).</li><li>Dole klepni na <b>Sdílet</b> (čtvereček se šipkou nahoru).</li><li>Sjeď v nabídce dolů a vyber <b>Přidat na plochu</b>.</li><li>Vpravo nahoře potvrď <b>Přidat</b>.</li><li>Ikonu <b>SDH Krásná</b> najdeš na ploše. Web otevírej odtud.</li></ol><p class="mut small">Upozornění na iPhonu fungují jen z aplikace přidané na plochu (iOS 16.4 a novější).</p>',
  and:(deferred?'<div class="row" style="margin:0 0 10px"><button class="pri" data-xinstgo>📲 Nainstalovat teď</button></div><p class="mut small">Nebo ručně:</p>':'')+'<ol class="xsteps"><li>Otevři web v <b>Chrome</b>.</li><li>Vpravo nahoře klepni na <b>⋮</b> (tři tečky).</li><li>Vyber <b>Přidat na plochu</b> nebo <b>Nainstalovat aplikaci</b>.</li><li>Potvrď <b>Nainstalovat</b> a ikonu <b>SDH Krásná</b> najdeš na ploše.</li></ol>'
 };
 const draw=k=>{d.innerHTML='<h2>📲 Aplikace na ploše</h2><div class="xtabs" role="tablist"><button type="button" role="tab" class="'+(k==='ios'?'on':'')+'" data-xtab="ios" aria-selected="'+(k==='ios')+'">🍎 iPhone</button><button type="button" role="tab" class="'+(k==='and'?'on':'')+'" data-xtab="and" aria-selected="'+(k==='and')+'">🤖 Android</button></div>'+tabs[k]+'<p class="mut small">Aplikace se otevře na celou obrazovku a rychleji se načítá i při slabém signálu.</p><div class="row"><button data-close>Zavřít</button></div>'};
 draw(isIOS?'ios':'and');
 d.onclick=async e=>{const t=e.target.closest('[data-xtab]');if(t){draw(t.dataset.xtab);return}
  if(e.target.closest('[data-xinstgo]')&&deferred){deferred.prompt();try{await deferred.userChoice}catch{}deferred=null;d.close();navPlace()}};
 if(!d.open)d.showModal();
}
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function pushState(){
 if(!pushOk())return 'nelze';
 try{const reg=await navigator.serviceWorker.ready;const s=await reg.pushManager.getSubscription();return s?'zapnuto':Notification.permission==='denied'?'zakazano':'vypnuto'}catch{return 'nelze'}
}
async function openPush(){
 const d=$('#dlg'),st=await pushState();
 const needInstall=isIOS&&!standalone();
 d.innerHTML='<h2>🔔 Upozornění</h2><p class="mut small">Pošleme ti zprávu, když přibude závod, výsledek nebo důležité oznámení. Nic jiného, žádný spam.</p>'+
 (needInstall?'<p class="small">Na iPhonu to jde, jen když si web nejdřív přidáš na plochu (Sdílet → Přidat na plochu) a otevřeš ho odtamtud.</p>':
  st==='nelze'?'<p class="small">Tohle zařízení nebo prohlížeč upozornění nepodporuje.</p>':
  st==='zakazano'?'<p class="small">Upozornění jsou v prohlížeči zakázaná. Povol je v nastavení webu a zkus to znovu.</p>':
  st==='zapnuto'?'<p class="small">✅ Upozornění máš zapnutá.</p><div class="row"><button data-xpush="off">Vypnout</button></div>':
  '<div class="row"><button class="pri" data-xpush="on">🔔 Zapnout upozornění</button></div>')+
 '<p class="small" id="xmsg" role="status"></p><div class="row"><button data-close>Zavřít</button></div>';
 if(!d.open)d.showModal();
}
async function pushToggle(on){
 try{
  if(on){const perm=await Notification.requestPermission();if(perm!=='granted'){toast('Upozornění nebyla povolena.');return}}
  const reg=await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();
  if(!on){if(s){const ep=s.endpoint;await s.unsubscribe();try{await sb.from('push_odber').delete().eq('endpoint',ep)}catch{}}toast('Upozornění vypnuta.');return}
  s=s||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(VAPID)});
  const j=s.toJSON();
  const {error}=await sb.from('push_odber').insert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,zarizeni:isIOS?'iphone':/Android/.test(navigator.userAgent)?'android':'pocitac'});
  if(error&&error.code!=='23505')throw error;
  toast('✅ Hotovo, upozornění máš zapnutá.');setTimeout(openPush,900);
 }catch(er){toast('Zapnutí se nepovedlo: '+(er&&(er.message||er.name)||'neznámá chyba'))}
}
const PRESETS=[
 ['Nový závod','Nový závod v kalendáři','Podívej se, kam pojedeme.','/#kalendar'],
 ['Výsledek','Nový výsledek','Máme čerstvé výsledky ze závodu.','/#dashboard'],
 ['Závod zítra','Zítra závodíme!','Nezapomeň na sraz a výbavu. Detaily v kalendáři.','/#kalendar'],
 ['Trénink','Trénink','Dnes je trénink. Přijď včas a nezapomeň si rukavice.','/#kalendar'],
 ['Sraz a odjezd','Sraz před závodem','Sejdeme se na hasičárně. Čas a místo v kalendáři.','/#kalendar'],
 ['Zrušeno / změna','Změna termínu','Pozor, upravili jsme termín nebo místo. Mrkni do kalendáře.','/#kalendar'],
 ['Přijď fandit','Přijď nám fandit','Domácí soutěž se blíží. Čím víc fanoušků, tím rychlejší útok.','/#kalendar'],
 ['Brigáda','Brigáda','Potřebujeme pomocníky. Napiš, jestli můžeš.','/'],
 ['Nové fotky','Nové fotky v galerii','Podívej se na fotky z posledního závodu.','/#galerie'],
 ['Aktualita','Nová aktualita','Na webu je něco nového.','/#aktuality'],
 ['Pokuty','Pokuty a pokladna','Mrkni, jestli nemáš nezaplacenou pokutu.','/#pokuty'],
 ['Přání','SDH Krásná','Přejeme všem pevné zdraví a rychlé útoky!','/']
];
function openSend(){
 const d=$('#dlg');
 d.innerHTML='<h2>📣 Poslat upozornění</h2><p class="mut small">Přijde všem, kdo si zapnuli upozornění. Vyber předvolbu a případně uprav text.</p>'+
 '<div class="row xpres" style="margin:0 0 8px">'+PRESETS.map((x,i)=>'<button type="button" class="small" data-xpre="'+i+'">'+esc(x[0])+'</button>').join('')+'</div>'+
 '<form id="xs" class="xform" onsubmit="return false"><label class="full">Nadpis<input name="t" maxlength="60" value="SDH Krásná"></label><label class="full">Text<textarea name="b" rows="3" maxlength="160"></textarea></label><input type="hidden" name="u" value="/"></form>'+
 '<p class="small" id="xmsg" role="status"></p><div class="row"><button class="pri" data-xsend>📣 Odeslat všem</button><button data-close>Zavřít</button></div>';
 if(!d.open)d.showModal();
}

/* Soukromé upozornění o nové pokutě: dostane ho jen člen, jehož účet je propojený s tímto zařízením */
let fineQ={},fineT=0;
function fineAdded(f){
 if(!admin()||!f.clen)return;
 (fineQ[f.clen]=fineQ[f.clen]||[]).push(f);clearTimeout(fineT);fineT=setTimeout(flushFines,2000);
}
async function flushFines(){
 const q=fineQ;fineQ={};
 for(const clen of Object.keys(q)){
  const l=q[clen],sum=l.reduce((a,p)=>a+(+p.castka||0),0);
  const title=l.length===1?'Nová pokuta':l.length+(l.length<5?' nové pokuty':' nových pokut');
  const body=l.length===1?(l[0].nazev||'Pokuta')+' – '+sum+' Kč':l.slice(0,2).map(p=>p.nazev).join(', ')+(l.length>2?' a další':'')+' – celkem '+sum+' Kč';
  try{
   const {data:r,error}=await sb.functions.invoke('poslat-push',{body:{title,body,url:'/#pokuty',clen}});
   if(error)throw error;
   const m=(data.tym||[]).find(x=>x.id===clen),n=r&&r.odeslano||0;
   flash(n?'📣 Upozornění o pokutě odesláno: '+(m?m.name:'člen'):'ℹ️ '+(m?m.name:'Člen')+' nemá zapnutá upozornění, pokuta se mu pošle jen na web.');
  }catch{flash('Upozornění o pokutě se nepodařilo odeslat.')}
 }
}
function flash(t){
 const el=document.createElement('div');el.className='xask xflash';el.setAttribute('role','status');el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),4500);
}
/* Přihlášený člen: spáruj odběr upozornění s jeho účtem (aby mu šla soukromá upozornění) */
let linked='';
async function linkPush(){
 try{
  const em=(typeof session!=='undefined'&&session&&session.user&&session.user.email||'').toLowerCase();
  if(!em||!pushOk()||Notification.permission!=='granted'||linked===em)return;
  const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(!sub)return;
  linked=em;
  await sb.from('push_odber').update({zarizeni:isIOS?'iphone':/Android/.test(navigator.userAgent)?'android':'pocitac'}).eq('endpoint',sub.endpoint);
 }catch{}
}
async function pushNow(title,body,url){
 const {data:r,error}=await sb.functions.invoke('poslat-push',{body:{title,body,url}});
 if(error)throw error;return r&&r.odeslano!=null?r.odeslano:0;
}
async function sendPush(){
 const f=$('#xs');if(!f||!f.b.value.trim()){toast('Napiš text zprávy.');return}
 if(!confirm('Opravdu odeslat upozornění všem odběratelům?'))return;
 toast('Odesílám…');
 try{const n=await pushNow(f.t.value.trim()||'SDH Krásná',f.b.value.trim(),f.u.value||'/');toast('✅ Odesláno ('+n+' zařízení).')}
 catch(er){let m='';try{const j=await er.context.json();m=j.error||''}catch{}toast('Odeslání se nepovedlo'+(m?': '+m:'')+'.')}
}

/* Po uložení závodu s výsledkem (nebo nového závodu) se správce zeptá, jestli poslat upozornění */
let raceQ=[],raceT=0;
function raceSaved(prev,cur){
 if(!admin()||training(cur))return;
 const wasRan=prev?ran(prev):false,isRan=ran(cur);
 let kind=null;
 if(isRan&&!wasRan)kind='vysledek';else if(!prev&&!isRan)kind='novy';
 if(!kind)return;
 raceQ.push({kind,r:cur});clearTimeout(raceT);raceT=setTimeout(askRace,1200);
}
async function askRace(){
 const q=raceQ;raceQ=[];if(!q.length||ls.get('xask-off')==='1')return;
 let n=null;try{const {count}=await sb.from('push_odber').select('id',{count:'exact',head:true});n=count}catch{}
 if(!n)return;
 let title,body,url;
 if(q.length===1){const {kind,r}=q[0];
  if(kind==='vysledek'){title='Nový výsledek: '+r.name;body=(stripTags(result(r))||'')+(+r.rank>0?' · '+r.rank+'. místo':'')||'Máme čerstvý výsledek.';url='/#zavod-'+r.id}
  else{title='Nový závod v kalendáři';body=r.name+' ('+day(r.date)+')';url='/#kalendar'}}
 else{title=q.every(x=>x.kind==='vysledek')?'Nové výsledky':'Změny v kalendáři';body=q.slice(0,3).map(x=>x.r.name).join(', ')+(q.length>3?' a další':'');url='/#dashboard'}
 document.querySelector('.xask')?.remove();
 const el=document.createElement('div');el.className='xask';el.setAttribute('role','alertdialog');
 el.innerHTML='<b>📣 Poslat upozornění?</b><span>'+esc(title)+'<br><i>'+esc(body)+'</i></span><span class="mut small">Přijde '+n+' '+(n===1?'zařízení':n<5?'zařízením':'zařízením')+'.</span><div class="row"><button class="pri small" data-xaskyes>Odeslat</button><button class="small" data-xaskno>Ne</button></div>';
 document.body.appendChild(el);
 el.onclick=async e=>{
  if(e.target.closest('[data-xaskno]')){el.remove();return}
  if(e.target.closest('[data-xaskyes]')){const b=e.target.closest('button');b.disabled=true;b.textContent='Odesílám…';
   try{const k=await pushNow(title,body,url);el.innerHTML='<b>✅ Odesláno</b><span class="mut small">'+k+' zařízení</span>'}catch{el.innerHTML='<b>Odeslání se nepovedlo</b><span class="mut small">Zkus to ručně v admin panelu.</span>'}
   setTimeout(()=>el.remove(),2500)}
 };
 setTimeout(()=>{if(el.isConnected&&el.querySelector('[data-xaskyes]'))el.remove()},45000);
}

/* ---------- 7) Nabídky v menu a ve Správě ---------- */
function navPlace(){
 const nav=document.getElementById('menu');if(!nav)return;
 let box=document.getElementById('xnav');
 if(!box){box=document.createElement('div');box.id='xnav';const insta=nav.querySelector('a.insta');nav.insertBefore(box,insta||null)}
 box.innerHTML=''+
  (standalone()?'':'<button type="button" data-xinst>📲 Aplikace na ploše</button>')+
  (pushOk()||isIOS?'<button type="button" data-xnotif>🔔 Upozornění</button>':'');
 applyTheme();
}
function badge(){
 const el=document.getElementById('spbadge');if(!el)return;
 let n=0;
 try{if(admin()){n=(window.Sezona?Sezona.openCount():0)+(window.Vazba?Vazba.openCount():0)}}catch{}
 el.textContent=n?String(n):'';el.hidden=!n;
}
function toolsCard(){
 if(!admin())return '';
 const c=cfgDoc('banery');
 return foldSec('🧰 Tisk, sdílení a upozornění','<p class="mut small">Pomůcky pro plakáty, ocenění a zprávy týmu.</p>'+
  '<div class="row"><button data-xqr>📱 QR kód</button><button data-xposter>🖼️ Plakát pozvánky</button><button data-xdiplom>🏅 Diplom</button><button data-xweek>🗓️ Souhrn týdne</button><button data-xsendopen>📣 Poslat upozornění</button></div>'+
  '<h3 style="margin:16px 0 6px;font-size:1rem">🎄 Úvodní banery</h3><p class="mut small" style="margin:0 0 8px">Vánoce, Silvestr, nový rok a začátek sezóny se ukážou samy. Narozeniny týmu se ukážou podle data založení.</p>'+
  '<form id="xbf" class="xform" onsubmit="return false"><label class="chk"><input type="checkbox" name="zap"'+(c.vyp?'':' checked')+'> Zobrazovat banery</label><label>Tým byl založen<input type="date" name="zalozeni" value="'+esc(c.zalozeni||'')+'"></label></form>'+
  '<div class="row"><button data-xbsave>Uložit banery</button></div><p class="small" id="xbmsg" role="status"></p>');
}
async function openWeek(){
 const d=$('#dlg');d.innerHTML='<h2>🗓️ Souhrn týdne</h2><textarea rows="12" data-wk readonly style="width:100%">Načítám…</textarea><p class="small" id="xmsg" role="status"></p><div class="row"><button class="pri" data-xcopy>📋 Zkopírovat</button><button data-xwa>💬 WhatsApp</button><button data-close>Zavřít</button></div>';
 if(!d.open)d.showModal();fillWeekly();
}

document.addEventListener('click',async e=>{
 const t=e.target,q=s=>t.closest(s);
  if(q('[data-xinst]')){installApp();return}
 if(q('[data-xnotif]')){openPush();return}
 const px=q('[data-xpush]');if(px){pushToggle(px.dataset.xpush==='on');return}
 const bx=q('[data-xbn]');if(bx){ls.set('xbn-'+bx.dataset.xbn+'-'+today.slice(0,4),'1');bx.closest('.xbn').remove();return}
 if(!admin())return;
 if(q('[data-xqr]')){openQR();return}
 if(q('[data-xposter]')){openPoster();return}
 if(q('[data-xdiplom]')){openDiplom();return}
 if(q('[data-xweek]')){openWeek();return}
 if(q('[data-xsendopen]')){openSend();return}
 if(q('[data-xdevref]')){loadDev(true);return}
 const dd=q('[data-xdevdel]');if(dd){if(!confirm('Odebrat toto zařízení z odběru upozornění?'))return;const {error}=await sb.from('push_odber').delete().eq('id',dd.dataset.xdevdel);if(error){alert('Odebrání se nepovedlo.');return}DV.rows=DV.rows.filter(r=>r.id!==dd.dataset.xdevdel);render();return}
 if(q('[data-xsend]')){sendPush();return}
 const pre=q('[data-xpre]');if(pre){const x=PRESETS[+pre.dataset.xpre],f=$('#xs');if(f){f.t.value=x[1];f.b.value=x[2];f.u.value=x[3]}return}
 if(q('[data-xcopy]')){const ta=t.closest('dialog,section').querySelector('textarea[data-wk]');toast(ta&&await copyText(ta.value)?'Zkopírováno. Vlož to do zprávy.':'Kopírování se nepovedlo, označ text ručně.');return}
 if(q('[data-xwa]')){const ta=t.closest('dialog,section').querySelector('textarea[data-wk]');if(ta)window.open('https://wa.me/?text='+encodeURIComponent(ta.value),'_blank','noopener');return}
 if(q('[data-xwkx]')){ls.set('xwk-'+today,'1');render();return}
 if(q('[data-xbsave]')){const f=$('#xbf'),m=$('#xbmsg');
  try{await db.doc('nastaveni/banery').set({vyp:!f.zap.checked,zalozeni:f.zalozeni.value||''});m.textContent='✓ Uloženo.';render()}catch(er){m.textContent=er&&er.expired?er.message:'Uložení se nepovedlo. Zkus to znovu.'}return}
});

let ft=0;
new MutationObserver(()=>{clearTimeout(ft);ft=setTimeout(()=>{if(!document.getElementById('xnav'))navPlace();fillWeekly();linkPush();badge()},120)}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',navPlace);if(document.readyState!=='loading')navPlace();
window.Extra={pushTo,devicesCard,ico,fineAdded,raceSaved,banner,weeklyCard,toolsCard,weeklyText};
})();
