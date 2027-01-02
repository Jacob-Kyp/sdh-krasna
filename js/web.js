// SDH Krásná – jádro webu: stránky, výpočty, formuláře, ukládání (dřív přímo v index.html)
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LEAGUES={'MSL':'--msl','BLHPS':'--blhps','Netradiční liga':'--netr','VSP':'--vsp','Pohárová soutěž':'--poh','Jiné':'--jine','Trénink':'--tren'};
const POSTS=['Koš','Savice','Stroj','Béčka','Rozdělovač','Levý proud','Pravý proud'];
const MONTHS=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
const col=r=>'style="--c:var('+(LEAGUES[r.league]||'--poh')+')"';
const data={zavody:[],tym:[],odznaky:[],nastaveni:[],galerie:[],aktuality:[],partneri:[],tipy:[]};
let session=null,db=null,canWrite=false,ready={},armed=false,limit=5,planned=false,calList=false,month=null,cmp=['',''],interKey='kos';
const F={y:'',l:'',c:'',q:''};
const MONEY={fee:250,use:10,price:45,other:0,otherNote:''};
const today=new Date().toLocaleDateString('sv-SE');
const time=r=>r.np?null:+r.left>0&&+r.right>0?Math.max(+r.left,+r.right):null;
const training=r=>r.league==='Trénink';
const errPosts=r=>Array.isArray(r.error)?r.error.filter(Boolean):r.error?[r.error]:[];
const errWhos=r=>Array.isArray(r.errWho)?r.errWho.filter(Boolean):r.errWho?[r.errWho]:[];
const errNotesOf=r=>{const n=r&&r.errNotes&&typeof r.errNotes==='object'?r.errNotes:{};return Object.entries(n).filter(([,t])=>String(t||'').trim())};
function errNotesHtml(r){
 if(!see('err_popis'))return '';const items=errNotesOf(r),g=String(r.errText||'').trim();if(!items.length&&!g)return '';
 return '<h3>Co se pokazilo</h3>'+(items.length?'<ul class="errlist">'+items.map(([id,t])=>'<li><b>'+esc(data.tym.find(m=>m.id===id)?.name||'?')+'</b> – '+esc(t)+'</li>').join('')+'</ul>':'')+(g?'<p>'+esc(g)+'</p>':'');
}
const weeklyDates=(from,until)=>{const out=[];if(!from||!until||until<from)return out;let d=new Date(from+'T12:00:00');for(let i=0;i<60;i++){const x=d.toISOString().slice(0,10);if(x>until)break;out.push(x);d.setDate(d.getDate()+7)}return out};
const leagueLabel=r=>r.league==='Jiné'&&String(r.leagueOther||'').trim()?String(r.leagueOther).trim():r.league;
// Které kolonky formuláře závodu skrýt podle ligy / typu
const RACE_HIDE=lg=>{const h=new Set();
 if(lg==='Trénink')['np','text','rank','points','leagueRank','winner','winTime','fee'].forEach(x=>h.add(x));else['focus','utoky'].forEach(x=>h.add(x));
 if(lg==='Pohárová soutěž'){h.add('points');h.add('leagueRank')}
 if(lg!=='Jiné')h.add('leagueOther');
 if(lg!=='Trénink')h.add('repeatUntil');
 return h};
const ran=r=>!!(r.np||r.text||r.rank||time(r)!=null);
const counted=r=>!r.special&&r.league!=='Netradiční liga'&&time(r)!=null;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sum=(a,k)=>a.reduce((x,r)=>x+(+r[k]||0),0);
const fmt=t=>t==null?'–':(+t).toFixed(2).replace('.',',');
const sec=v=>+v>0?String(v).replace('.',','):'NP';
const result=r=>r.np?'NP':r.text?esc(r.text):time(r)==null?'–':esc(sec(+r.left>=+r.right?r.left:r.right));
const day=d=>d?String(d).split('-').reverse().map(Number).join('. '):'';
const startKey=r=>r.start==='noc'?'21:00':r.start||'';
const byDate=(a,b)=>String(a.date).localeCompare(String(b.date))||startKey(a).localeCompare(startKey(b))||a.id.localeCompare(b.id);
const night=r=>r.daytime?r.daytime==='noční':r.start==='noc'||startKey(r)>='19:00'?true:startKey(r)?false:null;
const races=()=>data.zavody.filter(r=>!training(r)).sort(byDate);
const filt=list=>list.filter(r=>(!F.y||String(r.date).startsWith(F.y))&&(!F.c||(r.cat||'muzi')===F.c)&&(!F.l||r.league===F.l));
const lineup=r=>Array.isArray(r.lineup)?r.lineup:[];
// post v konkrétním závodě: r.posty {id člena: post} má přednost, jinak platí post člena z týmu
const postV=(r,m)=>r&&r.posty&&POSTS.includes(r.posty[m.id])?r.posty[m.id]:m.role||'';
const postPor=p=>{const i=POSTS.indexOf(p);return i<0?(p?98:99):i};
const podlePostu=r=>(a,b)=>postPor(postV(r,a))-postPor(postV(r,b))||String(a.name).localeCompare(String(b.name),'cs');
// sestava seřazená odzadu dopředu: od koše po proudy
const sestava=r=>lineup(r).map(i=>data.tym.find(m=>m.id===i)).filter(Boolean).sort(podlePostu(r));
const winT=r=>{const x=parseFloat(String(r.winTime??'').replace(',','.'));return x>0?x:null};
const gap=r=>winT(r)!=null&&time(r)!=null?Math.round((time(r)-winT(r))*1000)/1000:null;
// docházka a absence se počítají jen aktuální sestavě (záložní nikdy); jednotlivce jde vypnout v úpravě člena
const zalozni=m=>m.squad?m.squad==='zalozni':m.role==='Náhradník',skipAbs=m=>zalozni(m)||m.skipAbsence==='ano';
const going=r=>Array.isArray(r.going)?r.going:[];
// akce už začala (docházka a sestava se předvyplní z odpovědí až potom)
const zacala=r=>{if(r.date!==today)return r.date<today;const m=/^(\d{1,2}):(\d{2})$/.exec(r.start||''),n=new Date();return !m||n.getHours()*60+n.getMinutes()>=m[1]*60+ +m[2]};
let predtim='';addEventListener('hashchange',e=>{const o=e.oldURL.split('#')[1]||'';if(!/^(rozpis|sezona)/.test(o))predtim=o});
const zpetSem=vzdy=>{const a=predtim==='sprava'&&canWrite;return a||vzdy?'<div class="row sz-bar zpet"><a class="btn" href="#'+(a?'sprava':'kalendar')+'">← Zpět do '+(a?'admin panelu':'kalendáře')+'</a></div>':''};
const page=()=>{const p=pageRaw();return p==='dashboard'||p==='sezona'||(p==='sprava'&&canWrite)||(p!=='sprava'&&see('tab_'+p))?p:'dashboard'};
const pageRaw=()=>{const h=location.hash.slice(1)||location.pathname.slice(1);if(h.startsWith('clen-'))return 'tym';if(h.startsWith('aktualita-'))return 'aktuality';if(/^sezona(-\d{4})?$/.test(h))return 'sezona';if(/^rozpis(-\d{4})?$/.test(h))return 'rozpis';return ['kalendar','statistiky','tym','galerie','onas','mapa','aktuality','tipovacka','partneri','zprava','zabava','trener','denik','pokuty','sprava','muzi','prehled','ucast','vyzva','vystroj','ankety','pravidla','sazky'].includes(h)?h:'dashboard'};
const CH=k=>' data-chart="'+k+'" role="button" tabindex="0" title="Ukázat graf"';
const tile=(i,l,v,extra='',attr='')=>'<div class="tile"'+attr+'><i>'+i+'</i><span>'+l+'</span><b>'+v+'</b>'+extra+'</div>';
const opt=(vals,sel)=>vals.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(t)+'</option>').join('');
const tbl=(head,rows)=>rows.length?'<div class="scroll"><table><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table></div>':'<p class="mut">Zatím nezapsáno.</p>';
const section=(t,b)=>'<section class="card"><h2>'+t+'</h2>'+b+'</section>';

function filters(search){
 const years=[...new Set(['2026','2027',...data.zavody.map(r=>String(r.date).slice(0,4))])].sort().reverse();
 return '<div class="row">'+(search?'<input id="q" type="search" placeholder="Hledat závod" aria-label="Hledat" value="'+esc(F.q)+'">':'')+
 '<select data-f="c" aria-label="Kategorie">'+opt([['','Muži i dorost'],['muzi','Muži'],['dorost','Dorost']],F.c)+'</select>'+
 '<select data-f="y" aria-label="Rok">'+opt([['','Všechny roky'],...years.map(y=>[y,y])],F.y)+'</select>'+
 '<select data-f="l" aria-label="Liga">'+opt([['','Všechny ligy'],...Object.keys(LEAGUES).filter(l=>l!=='Trénink').map(l=>[l,l])],F.l)+'</select></div>';
}
let pbId=null;
function raceCard(r){
 const pb=r.id===pbId;
 return '<button class="race'+(pb?' pb':'')+(ran(r)?'':' plan')+'" '+col(r)+' data-open="'+esc(r.id)+'"><div><b>'+esc(r.name)+'</b><br><span class="badge">'+esc(leagueLabel(r)||'Pohárová soutěž')+'</span>'+(pb?' <span class="pbtag">🏆 OSOBÁK</span>':'')+''+' <span class="mut small">'+(r.cat==='dorost'?'Dorost':'Muži')+(startKey(r)?' · '+esc(startKey(r)):'')+'</span>'+(videoInfo(r.video)?' <span class="vidt">▶ Video</span>':'')+'</div><div class="res"><b>'+result(r)+'</b><div class="mut small'+(+r.rank>=1&&+r.rank<=3?' medalx':'')+'">'+(r.rank?esc(r.rank)+'. místo'+(+r.rank<=3?' · bedna':''):ran(r)?'':'plánováno')+'</div>'+(r.left||r.right?'<div class="lp">🎯 '+esc(sec(r.left))+' · '+esc(sec(r.right))+'</div>':'')+'</div></button>';
}
function raceList(rows){
 return [...new Set(rows.map(r=>r.date))].map(d=>{const km=sum(data.zavody.filter(r=>r.date===d),'km');return '<div class="day"><span>'+day(d)+'</span><span>'+(km?'≈ '+km+' km':'')+'</span></div>'+rows.filter(r=>r.date===d).map(raceCard).join('')}).join('')||'<p class="mut">Žádné závody neodpovídají.</p>';
}
const costsFor=y=>({...MONEY,...data.nastaveni.find(x=>x.id===y)});
// Startovné a spotřeba: když je u závodu vyplněné, platí to; jinak průměr ze sezóny
const webLink=u=>{u=String(u||'').trim();if(!u)return '';if(/^https?:\/\//i.test(u))return /^https?:\/\/[^\s"'<>]+$/i.test(u)?u:'';if(/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s"'<>]*)?$/i.test(u))return 'https://'+u;return ''};
const feeOf=r=>{const v=String(r.fee??'').trim();if(v==='')return null;const x=parseFloat(v.replace(',','.'));return isNaN(x)?null:Math.max(0,x)};
function costCalc(y){
 const c=costsFor(y),inYear=data.zavody.filter(x=>String(x.date).startsWith(y)&&x.date<=today),r=inYear.filter(x=>!training(x)&&ran(x));
 const km=sum(inYear,'km'),own=r.filter(x=>feeOf(x)!=null).length,ownUse=inYear.filter(x=>num(x.fuelUse)&&+x.km>0).length;
 const fee=r.reduce((a,x)=>a+(feeOf(x)??(+c.fee||0)),0),l=inYear.reduce((a,x)=>a+(+x.km||0)*(num(x.fuelUse)??(+c.use||0))/100,0);
 return {c,r,km,l,fee,fuel:l*(+c.price||0),other:+c.other||0,own,ownUse,avgUse:km>0?l/km*100:null};
}
function costs(){
 const y=seasonYear(),{c,r,l,fee,fuel,other,own,ownUse,avgUse}=costCalc(y),kc=v=>Math.round(v).toLocaleString('cs-CZ')+' Kč';
 return foldSec('💰 Náklady na sezónu '+esc(y),'<div class="tiles">'+tile('💰','Celkem (odhad)',kc(fee+fuel+other))+tile('🎟️','Startovné, '+r.length+' startů',kc(fee))+tile('⛽','Nafta, '+Math.round(l)+' l',kc(fuel),avgUse!=null?'<div class="small mut">průměrná spotřeba '+String(Math.round(avgUse*10)/10).replace('.',',')+' l/100 km</div>':'')+(other?tile('🔧','Ostatní',kc(other),c.otherNote?'<div class="small mut">'+esc(c.otherNote)+'</div>':''):'')+'</div>'+
 '<p class="mut small">'+(own?'Startovné celkem '+kc(fee)+', zapsané u '+own+' z '+r.length+' závodů, u ostatních průměr '+esc(c.fee)+' Kč.':'Startovné '+esc(c.fee)+' Kč za start (průměr).')+' '+(ownUse?'Spotřeba zapsaná u '+ownUse+(ownUse===1?' jízdy':' jízd')+', jinak '+esc(c.use)+' l/100 km.':'Spotřeba '+esc(c.use)+' l/100 km.')+' Nafta '+esc(c.price)+' Kč/l.</p><p class="mut small">Přesnější čísla: u závodu v „Další údaje“ vyplňte Startovné a Průměrnou spotřebu.</p>'+(canWrite?'<div class="row"><button data-costs>✏️ Upravit náklady</button></div>':''));
}
const COSTS=[['fee','Průměrné startovné (Kč)','number'],['use','Spotřeba (l/100 km)','number'],['price','Cena nafty (Kč/l)','number'],['other','Ostatní náklady (Kč)','number'],['otherNote','Co patří do ostatních']];
// ---------- Živé výsledky, mapa, kde nás uvidíte ----------
const HOME=[49.60536,18.43767];
const PLACES={'Nižní Lhoty':[49.6486,18.4336],'Pražmo':[49.6088,18.4862],'Fryčovice':[49.6657,18.2276],'Bystré':[49.5968,18.4144],'Brušperk':[49.7002,18.2221],'Morávka':[49.6010,18.5155],'Vyšní Lhoty':[49.6358,18.4567],'Oprechtice':[49.7261,18.2656],'Svinov':[49.8145,18.1963],'Bruzovice':[49.7172,18.4096],'Metylovice':[49.6088,18.3366],'Velké Karlovice':[49.3602,18.3369],'Janovice':[49.6211,18.4065],'Košatka':[49.7324,18.1593],'Písečná':[49.5747,18.7874],'Nýdek':[49.6567,18.7581],'Krásná - Mohelnice':[49.5702,18.4771],'Písek':[49.5570,18.8070],'Proskovice':[49.7528,18.1994],'Skalice':[49.6538,18.4034],'Dolní Bečva':[49.4548,18.1937],'Stará Ves n. O.':[49.7274,18.1933],'Stanislavice':[49.7581,18.5455],'Kozlovice':[49.5910,18.2563],'Chotěbuz':[49.7656,18.5943],'Komorní Lhotka':[49.6586,18.5281],'Horní Lomná':[49.5296,18.6383],'Dolní Domaslavice':[49.7123,18.4829],'Jistebník':[49.7534,18.1304],'Petřvald':[49.7092,18.1563],'Hájov':[49.6371,18.1874],'Řeka':[49.6411,18.5714],'Dolní Líštná':[49.6868,18.6765],'Kunčice p. O.':[49.5430,18.2731],'Vrbětice':[49.1128,17.9403]};
let geoCache={};try{geoCache=JSON.parse(localStorage.getItem('sdh-geo'))||{}}catch{}
const parseCoords=v=>{const m=String(v||'').match(/(-?\d+[.,]\d+)\s*[,; ]\s*(-?\d+[.,]\d+)/);return m?[+m[1].replace(',','.'),+m[2].replace(',','.')]:null};
const placeKey=n=>String(n||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(19|20)\d\d\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function knownCoords(name,exceptId){const k=placeKey(name);if(!k)return null;const r=data.zavody.filter(x=>x.id!==exceptId&&placeKey(x.name)===k&&parseCoords(x.coords)).sort(byDate).pop();return r?{c:parseCoords(r.coords),raw:String(r.coords).trim(),from:r}:null}
// Místo závodu v 6. pádě i s předložkou („v Morávce“), aby věty jako „Tipni si náš čas …“ zněly česky
const KDE={'Nižní Lhoty':'v Nižních Lhotách','Vyšní Lhoty':'ve Vyšních Lhotách','Pražmo':'v Pražmě','Fryčovice':'ve Fryčovicích','Bystré':'v Bystrém','Brušperk':'v Brušperku','Morávka':'v Morávce','Oprechtice':'v Oprechticích','Svinov':'ve Svinově','Bruzovice':'v Bruzovicích','Metylovice':'v Metylovicích','Velké Karlovice':'ve Velkých Karlovicích','Janovice':'v Janovicích','Košatka':'v Košatce','Písečná':'v Písečné','Nýdek':'v Nýdku','Krásná':'doma v Krásné','Krásná - Mohelnice':'na domácí soutěži v Krásné','Písek':'v Písku','Proskovice':'v Proskovicích','Skalice':'ve Skalici','Dolní Bečva':'v Dolní Bečvě','Stará Ves n. O.':'ve Staré Vsi nad Ondřejnicí','Stará Ves nad Ondřejnicí':'ve Staré Vsi nad Ondřejnicí','Stanislavice':'ve Stanislavicích','Kozlovice':'v Kozlovicích','Chotěbuz':'v Chotěbuzi','Komorní Lhotka':'v Komorní Lhotce','Horní Lomná':'v Horní Lomné','Dolní Domaslavice':'v Dolních Domaslavicích','Domaslavice':'v Domaslavicích','Jistebník':'v Jistebníku','Petřvald':'v Petřvaldě','Hájov':'v Hájově','Řeka':'v Řece','Dolní Líštná':'v Dolní Líštné','Kunčice p. O.':'v Kunčicích pod Ondřejníkem','Kunčice pod Ondřejníkem':'v Kunčicích pod Ondřejníkem','Vrbětice':'ve Vrběticích','Frýdek-Místek':'ve Frýdku-Místku','Ostrava':'v Ostravě','Třinec':'v Třinci','Frýdlant n. O.':'ve Frýdlantu nad Ostravicí','Frýdlant nad Ostravicí':'ve Frýdlantu nad Ostravicí','Raškovice':'v Raškovicích','Pržno':'v Pržně','Baška':'v Bašce','Sviadnov':'ve Sviadnově','Staré Město':'ve Starém Městě','Lučina':'v Lučině','Dobrá':'v Dobré','Palkovice':'v Palkovicích','Hukvaldy':'na Hukvaldech','Ostravice':'v Ostravici','Malenovice':'v Malenovicích'};
const KDE_K={};for(const n in KDE)KDE_K[placeKey(n)]=KDE[n];
function kdeGuess(r){if(!r)return '';const k=placeKey(r.name);
 const prev=k&&data.zavody.filter(x=>x.id!==r.id&&String(x.kde||'').trim()&&placeKey(x.name)===k).sort(byDate).pop();if(prev)return String(prev.kde).trim();
 if(KDE_K[k])return KDE_K[k];const nm=String(r.name||'').trim();return nm?(r.league==='Trénink'?'na tréninku ':'na soutěži ')+nm:'na závodě'}
function kdeZav(r){return String(r&&r.kde||'').trim()||kdeGuess(r)}
const igLink=u=>{const w=webLink(u).replace(/^http:/i,'https:');return /^https:\/\/(www\.)?instagram\.com\/[^\s"'<>]+$/i.test(w)?w:''};
// ---------- Video ze závodu: YouTube a soubor mp4 se pustí rovnou na webu, cokoli jiného se otevře odkazem ----------
function videoInfo(u){
 const w=webLink(u).replace(/^http:/i,'https:');if(!w)return null;
 const m=/^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i.exec(w);
 if(m){const s=/[?&#](?:t|start)=(\d+)/.exec(w);return {t:'yt',u:w,v:/\/shorts\//i.test(w),img:'https://i.ytimg.com/vi/'+m[1]+'/hqdefault.jpg',src:'https://www.youtube-nocookie.com/embed/'+m[1]+'?autoplay=1&playsinline=1&rel=0'+(s?'&start='+s[1]:'')}}
 if(/^[^?#]+\.(mp4|m4v|webm|mov)([?#]|$)/i.test(w))return {t:'soubor',u:w};
 return {t:'odkaz',u:w,kde:igLink(w)?'na Instagramu':/^https:\/\/([\w-]+\.)?(facebook\.com|fb\.watch)\//i.test(w)?'na Facebooku':''};
}
const HRAJ='<span class="vid-p" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg></span>';
function videoBlok(u,popis){
 const v=videoInfo(u);if(!v)return '';
 if(v.t==='odkaz')return '<p><a class="btn" href="'+esc(v.u)+'" target="_blank" rel="noopener">▶ Video '+(v.kde||'útoku')+'</a></p>';
 return '<div class="vid'+(v.v?' svisle':'')+'"><button type="button" data-video="'+esc(v.u)+'" aria-label="Přehrát video'+(popis?': '+esc(popis):'')+'">'+(v.img?'<img src="'+esc(v.img)+'" alt="" loading="lazy">':'')+HRAJ+'</button></div>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-video]');
 if(b){const v=videoInfo(b.dataset.video);if(!v)return;
  b.parentElement.innerHTML=v.t==='yt'?'<iframe src="'+esc(v.src)+'" title="Video ze závodu" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>':'<video src="'+esc(v.u)+'" controls autoplay playsinline></video>';return}
 const g=e.target.closest('[data-vidg]');
 if(g){const x=galItems().find(i=>i.id===g.dataset.vidg);if(!x)return;$('#dlg').innerHTML='<h2>'+esc(x.title||'Video')+'</h2><p class="mut small">'+day(x.date)+'</p>'+videoBlok(x.url,x.title)+'<div class="row">'+(x.kind==='v'?'<button data-open="'+esc(x.id)+'">Detail závodu</button>':'')+'<button data-close>Zavřít</button></div>';if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0;$('#dlg [data-video]')?.click();return}
 const a=e.target.closest('[data-addvid]');if(a&&canWrite)videoForm(a.dataset.addvid);
});
function videoForm(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 $('#dlg').innerHTML='<h2>🎬 Video: '+esc(r.name)+'</h2><p class="mut small">Nahraj video v aplikaci YouTube a u viditelnosti zvol <b>Neveřejné</b>. Na YouTube ho pak nikdo nevyhledá, na webu půjde pustit. Dej Sdílet, Kopírovat odkaz a vlož ho sem. Jde i odkaz z Instagramu nebo Facebooku.</p><form id="vidf" class="xform"><label class="full">Odkaz na video<input name="u" type="text" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://youtu.be/…" value="'+esc(r.video||'')+'"></label><p class="small full" id="vide" role="alert"></p><div class="row full"><button class="pri">Uložit</button>'+(r.video?'<button type="button" data-viddel>Odebrat</button>':'')+'<button type="button" data-open="'+esc(id)+'">Zpět</button></div></form>';
 if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0;const f=$('#vidf'),tl=v=>f.querySelectorAll('button').forEach(b=>b.disabled=v);
 const uloz=async u=>{const o={...data.zavody.find(x=>x.id===id),video:u};delete o.id;tl(true);try{await db.doc('zavody/'+id).set(o);openDetail(id)}catch(e){tl(false);$('#vide').textContent=e&&e.expired?e.message:'Uložení se nepovedlo, zkus to znovu.'}};
 f.onsubmit=e=>{e.preventDefault();const v=videoInfo(f.u.value);if(!v){$('#vide').textContent='Tohle není odkaz. Zkopíruj ho přes Sdílet a vlož celý.';return}uloz(v.u)};
 const d=f.querySelector('[data-viddel]');if(d)d.onclick=()=>uloz('');
}
// zavřené okno nesmí hrát dál
$('#dlg').addEventListener('close',()=>document.querySelectorAll('#dlg .vid :is(iframe,video)').forEach(x=>x.remove()));
function coordsOf(r){
 return parseCoords(r.coords)||knownCoords(r.name,r.id)?.c||PLACES[r.name]||geoCache[r.name]||null;
}
let geoBusy=false;
async function geocodeMissing(names){
 if(geoBusy)return;geoBusy=true;let changed=false;
 for(const n of names.slice(0,5)){
  if(n in geoCache)continue;
  try{const q=encodeURIComponent(n.replace(/\bp\. ?O\./,'pod Ondřejníkem').replace(/\bn\. ?O\./,'nad Ondřejnicí')+', Česko');
   const res=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=cz&q='+q,{headers:{'Accept-Language':'cs'}}),j=await res.json();
   geoCache[n]=j[0]?[+j[0].lat,+j[0].lon]:null;changed=true}catch{geoCache[n]=null}
  await new Promise(r=>setTimeout(r,1100));
 }
 try{localStorage.setItem('sdh-geo',JSON.stringify(geoCache))}catch{}
 geoBusy=false;if(changed&&page()==='mapa')render();
}
function liveBar(){
 const t=data.zavody.filter(r=>r.date===today&&!training(r)).sort(byDate);if(!t.length)return '';
 const d=t.filter(ran);
 return '<div class="live" role="status"><span class="dot"></span>'+(d.length?'<b>DNES</b> '+d.map(r=>'<button class="linkish" data-open="'+esc(r.id)+'">'+esc(r.name)+' <b>'+result(r)+'</b>'+(+r.rank>0?' · '+esc(r.rank)+'. místo':'')+'</button>').join(' <span class="mut">|</span> ')+(d.length<t.length?' <span class="mut">· ještě nás čeká: '+t.filter(r=>!ran(r)).map(r=>esc(r.name)).join(', ')+'</span>':''):'<b>DNES ZÁVODÍME</b> '+t.map(r=>esc(r.name)+(r.start&&r.start!=='noc'?' ('+esc(r.start)+')':r.start==='noc'?' (noční)':'')+(window.Doplnky?Doplnky.live(r):'')).join(', ')+' <span class="mut">· výsledky tu budou hned po útoku</span>')+'</div>';
}
function whereToSee(n){
 if(!n)return '';const c=coordsOf(n),q=c?c.join(','):encodeURIComponent(n.name);
 return '<div class="row" style="margin-top:6px">'+(n.start?'<span class="mut small">🕐 začátek '+(n.start==='noc'?'večer (noční soutěž)':esc(n.start))+'</span>':'')+'<a href="https://mapy.cz/zakladni?q='+q+'" target="_blank" rel="noopener">📍 Jak se tam dostat</a><a href="#mapa">🗺️ Mapa závodů</a></div>';
}
let leafletReady=null;
function loadLeaflet(){
 if(leafletReady)return leafletReady;
 leafletReady=new Promise((ok,bad)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.append(l);
  const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=ok;s.onerror=()=>{leafletReady=null;bad()};document.head.append(s)});
 return leafletReady;
}
let mapT=0,mapN=0;
function mapa(){
 const y=seasonYear(),list=data.zavody.filter(r=>!training(r)&&String(r.date).startsWith(y)&&(!F.l||r.league===F.l)&&(!F.c||(r.cat||'muzi')===F.c)).sort(byDate);
 const missing=[...new Set(list.filter(r=>!coordsOf(r)).map(r=>r.name))];
 if(missing.length)setTimeout(()=>geocodeMissing(missing.filter(n=>!(n in geoCache))),50);
 clearTimeout(mapT);mapT=setTimeout(()=>drawMap(list),0); // při rychlém překreslení jen poslední mapa
 const places=new Set(list.filter(coordsOf).map(r=>coordsOf(r).join()));
 return '<h1>Mapa závodů</h1><p class="mut">Sezóna '+esc(y)+' · '+list.length+' závodů na '+places.size+' místech. Klepněte na tečku.</p>'+filters(false)+
 (window.Fx?Fx.farthest(list):'')+(window.Napady?Napady.evropa():'')+'<div id="map" class="card" style="height:min(70vh,640px);padding:0;overflow:hidden"><p class="mut" style="padding:16px">Načítám mapu…</p></div>'+
 (see('map_legenda')?'<div class="legend"><span style="--c:var(--accent)"><i style="border-radius:50%"></i>Naše hasičárna</span>'+Object.keys(LEAGUES).filter(l=>l!=='Trénink'&&list.some(r=>r.league===l)).map(l=>'<span '+col({league:l})+'><i style="border-radius:50%"></i>'+l+'</span>').join('')+'</div>':'')+
 (window.Fx?Fx.mapBars(list):'')+
 (see('map_chybi')&&missing.filter(n=>!geoCache[n]).length?'<p class="mut small" style="margin-top:8px">Na mapě zatím chybí: '+missing.filter(n=>!geoCache[n]).map(esc).join(', ')+'. Souřadnice doplníte u závodu přes Upravit.</p>':'');
}
async function drawMap(list){
 const el=$('#map'),n=++mapN;if(!el)return;
 try{await loadLeaflet()}catch{el.innerHTML='<p class="mut" style="padding:16px">Mapu se nepodařilo načíst. Zkontrolujte připojení a obnovte stránku.</p>';return}
 if(n!==mapN||!document.body.contains(el)||el._leaflet_id)return;el.innerHTML='';
 const L=window.L,m=L.map(el,{scrollWheelZoom:true,wheelPxPerZoomLevel:90,attributionControl:true}).setView(HOME,10);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
 const cs=getComputedStyle(document.documentElement),cv=v=>cs.getPropertyValue(v).trim()||'#888',bounds=[HOME];
 const groups={};list.forEach(r=>{const c=coordsOf(r);if(!c)return;const k=c.map(v=>v.toFixed(3)).join();(groups[k]=groups[k]||{c,rs:[]}).rs.push(r)});
 const dist=c=>Math.hypot(c[0]-HOME[0],c[1]-HOME[1]),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
 Object.values(groups).sort((x,y)=>dist(x.c)-dist(y.c)).forEach(({c,rs},gi)=>{
  bounds.push(c);const add=()=>{const last=rs[rs.length-1],color=cv(LEAGUES[last.league]||'--poh');
  const ln=L.polyline([HOME,c],{color:'#facc15',weight:1.3,opacity:.38,interactive:false}).addTo(m);if(!reduce){const p=ln._path;if(p){p.setAttribute('pathLength','1');p.classList.add('m-line')}}
  const km=rs.reduce((a,r)=>a+(+r.km||0),0);
  const pop='<div class="mpop"><b>'+esc(rs[0].name)+'</b><table>'+rs.map(r=>'<tr><td>'+day(r.date)+(r.cat==='dorost'?' <i>dorost</i>':'')+'</td><td><b>'+result(r)+'</b></td><td>'+(+r.rank>0?esc(r.rank)+'. místo':ran(r)?'–':'plánováno')+'</td></tr>').join('')+'</table><div class="mut">'+esc(last.league||'')+(km?' · ≈ '+km+' km (tam + zpět)':'')+'</div><button class="linkish" data-open="'+esc(last.id)+'">Detail závodu →</button></div>';
  const dot=L.circleMarker(c,{radius:6+Math.min(rs.length,9)*2.2,color:'#121311',weight:2,fillColor:color,fillOpacity:.95}).addTo(m);dot.bindPopup(pop,{maxWidth:300}).bindTooltip(esc(rs[0].name),{direction:'top'});if(!reduce&&dot._path)dot._path.classList.add('m-pop');
 };
  if(reduce)add();else setTimeout(()=>{if(document.body.contains(el))add()},250+gi*90);
 });
 if(window.Fx)Fx.mapExtras(L,m,Object.values(groups));
 const home=L.divIcon({className:'homeicon',html:'<span class="hring"></span><span class="hring r2"></span><div class="hi"><img src="obrazky/erb.png" alt=""></div>',iconSize:[46,46],iconAnchor:[23,23]});
 L.marker(HOME,{icon:home,zIndexOffset:1000,title:'Naše hasičárna'}).addTo(m).bindPopup('<div class="mpop"><b>🚒 Naše hasičárna</b><div>SDH Krásná, Krásná 331</div><div class="mut">Odsud se počítají všechny kilometry.</div></div>');
 if(bounds.length>1)m.fitBounds(bounds,{padding:[30,30]});
 m.on('popupopen',e=>{const b=e.popup.getElement()?.querySelector('[data-open]');if(b)b.onclick=()=>openDetail(b.dataset.open)});
}
const startOf=r=>{const m=String(r.start||'').match(/(\d{1,2})[:.](\d{2})/),[h,mi]=m?[+m[1],+m[2]]:/noc/i.test(String(r.start||''))?[19,0]:[9,0];return new Date(r.date+'T'+String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')+':00')};
const cdParts=ms=>{const s=Math.floor(Math.max(0,ms)/1000);return {d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}};
const cdBoxes=p=>[['d','dní'],['h','hodin'],['m','minut'],['s','sekund']].map(([k,l])=>'<span class="cdb"><b>'+(k==='d'?p[k]:String(p[k]).padStart(2,'0'))+'</b><i>'+l+'</i></span>').join('');
const cdRow=r=>'<div class="cdrow" data-cd="'+startOf(r).getTime()+'">'+cdBoxes(cdParts(startOf(r)-Date.now()))+'</div>';
setInterval(()=>{document.querySelectorAll('[data-cd]').forEach(el=>{el.innerHTML=cdBoxes(cdParts(+el.dataset.cd-Date.now()))})},1000);
function countdown(){
 const n=data.zavody.filter(r=>!training(r)&&!ran(r)&&r.date>=today).sort(byDate)[0];
 if(!n)return '';
 const dd=Math.round((new Date(n.date)-new Date(today))/864e5);
 if(dd>7){
  const yy=String(n.date).slice(0,4);
  if(data.zavody.some(r=>!training(r)&&ran(r)&&String(r.date).startsWith(yy)))return '';
  return '<button type="button" class="card hov cdbig" data-open="'+esc(n.id)+'"><span class="lbl">⏳ Do první soutěže sezóny '+esc(yy)+'</span>'+cdRow(n)+'<b>'+esc(n.name)+'</b><span class="mut small">'+day(n.date)+' · '+esc(leagueLabel(n)||'')+(n.start?' · start '+(n.start==='noc'?'večer':esc(n.start)):'')+'</span></button>';
 }
 loadWx(n);
 const d=Math.round((new Date(n.date)-new Date(today))/864e5),g=going(n);
 if(d>7)return '';
 return '<button class="race" '+col(n)+' data-open="'+esc(n.id)+'" style="margin-top:12px"><div><span class="mut small">DALŠÍ ZÁVOD</span><br><b>'+esc(n.name)+'</b><br><span class="mut small">'+day(n.date)+' · '+esc(leagueLabel(n))+(g.length?' · jede '+g.length+' lidí':'')+'</span></div><div class="res"><b>'+(d===0?'Dnes!':d===1?'Zítra':'za '+d+' dní')+'</b></div>'+'<div style="grid-column:1/-1">'+cdRow(n)+'</div>'+(wxLine(n)?'<div style="grid-column:1/-1">'+wxLine(n)+'</div>':'')+'</button>'+(window.Doplnky?Doplnky.odhad(n):'')+(window.Fun?Fun.nextExtra(n):'')+whereToSee(n);
}
const ptsF=v=>String(Math.round(v*100)/100).replace('.',',');
const pts=r=>{const x=parseFloat(String(r.points??'').replace(',','.'));return x>0?x:0};
function pointsTile(done){
 // dokud není v lize pořadí ani body, dlaždice se neukazuje
 const by=Object.keys(LEAGUES).map(l=>{const g=done.filter(r=>r.league===l),n=F.y&&g.length?ligNas(ligRec(l,F.y,F.c||'muzi')):null,s=g.reduce((a,r)=>a+pts(r),0);return n?[l,n.p+'. místo',n.b!=null?ptsF(n.b)+' b':'',n.b||0]:s>0?[l,ptsF(s)+' b','',s]:null}).filter(Boolean).sort((a,b)=>b[3]-a[3]);
 if(!by.length)return '';
 if(by.length===1)return tile('🎯',(by[0][2]?'V lize':'Body')+' · '+esc(by[0][0]),by[0][1],by[0][2]?'<div class="small mut">'+by[0][2]+'</div>':'',CH('body'));
 return '<div class="tile" style="grid-column:span 2"'+CH('body')+'><i>🎯</i><span>Podle lig</span><div style="display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:4px">'+by.map(([l,v,m])=>'<div '+col({league:l})+'><span class="badge" style="margin-bottom:2px">'+esc(l)+'</span><b>'+v+'</b>'+(m?'<span class="small mut">'+m+'</span>':'')+'</div>').join('')+'</div></div>';
}
function dashboard(){
 const den=window.Napady?Napady.denZavodu():'';if(den&&!Napady.zbytek())return den;
 const all=filt(races()),done=all.filter(ran),t=done.filter(counted).map(time),best=t.length?Math.min(...t):null;
 const medals=done.filter(r=>+r.rank>=1&&+r.rank<=3).length,last=done.slice(-5);
 const km=sum(data.zavody.filter(r=>r.date<=today&&(!F.y||r.date.startsWith(F.y))),'km');
 const shown=(planned?(F.y===autoY?races().filter(r=>r.date>=today&&(!F.c||(r.cat||'muzi')===F.c)&&(!F.l||r.league===F.l)):all).filter(r=>!ran(r)):done.slice().reverse()).filter(r=>!F.q||r.name.toLowerCase().includes(F.q.toLowerCase()));
 pbId=best==null?null:(done.find(r=>counted(r)&&time(r)===best)||{}).id||null;
 const nw=newsSorted()[0],ot=openTipRaces()[0];
 return den+(window.Extra&&!den?Extra.banner()+Extra.pushHint():'')+'<h1>Týmový Dashboard</h1><p class="mut">SDH Krásná muži: výsledky a analýza požárního útoku</p>'+filters(true)+yearNote()+
 resultCard()+
 (window.Sekce?Sekce.dash():'')+(see('countdown')&&!den?countdown():'')+
 (see('lastres')?lastResultCard():'')+(window.Tymove?Tymove.fotkyVyzva():'')+
 (ot&&tipsOk&&see('tab_tipovacka')?'<a class="tipcta" href="#tipovacka"><span>🎯 Tipni si náš čas '+esc(kdeZav(ot))+'</span><span>→</span></a>':'')+
 wrButtons()+
 (canWrite?'<div class="row"><button class="pri" data-quick>⚡ Rychlý zápis</button><button data-fullpick>+ Zapsat útok (vše)</button></div>':'')+
 (see('stats')?'<div class="hero"'+CH('pb')+'><div><span>🏆 OSOBÁK · ŤUKNI PRO VÝVOJ</span><b>'+fmt(best)+'</b></div><span>'+(best==null?'':esc(done.find(r=>counted(r)&&time(r)===best).name)+', '+day(done.find(r=>counted(r)&&time(r)===best).date))+'</span></div><div class="tiles">'+tile('⏱️','Průměr',fmt(mean(t)),'',CH('avg'))+tile('🏅','Na bedně',medals+'×','',CH('pod'))+
 tile('🔥','Fazóna (bedny)',last.filter(r=>+r.rank>=1&&+r.rank<=3).length+' / '+last.length,'<div class="small mut">posledních 5 závodů</div>',CH('faz'))+
 tile('📊','Úspěšnost',(done.length?Math.round(done.filter(r=>!r.np).length/done.length*100):0)+' %','',CH('ok'))+pointsTile(done)+
 tile('🗺️','Najeto celkem','≈ '+km+' km','<div class="small mut">'+(window.Napady&&Napady.kdeTxt()||'muži i dorost')+'</div>',CH('km')).replace('class="tile','class="tile'+(p=>!p?' sir2':p.includes('span 2')?' sirv':'')(pointsTile(done)))+'</div>':'')+
 (see('goal')?goalCard():'')+
 (see('list')?'<div class="lhead"><h2 style="margin-top:22px">'+(planned?'Plánované akce':'Poslední závody')+'</h2><div class="row"><button data-planned class="'+(planned?'on':'')+'">Zobrazit plánované</button></div></div>'+
 '<div id="list">'+raceList(shown.slice(0,limit))+(shown.length>limit?'<button data-more>Zobrazit dalších '+Math.min(10,shown.length-limit)+' starších závodů</button>':'')+'</div>'+(window.Napady?Napady.odkazSlovnik():'')+'<p class="mut small">Kilometry jsou odhad od naší hasičárny a nejsou přesné.</p>':'')+
 (see('newbadges')?newBadgesCard():'')+
 (see('birthdays')?birthdays():'')+
 (nw&&see('news')&&see('tab_aktuality')?newsCard(nw,true):'')+
 (see('costs')?costs():'')+
 (see('partners')?'<section class="card"><h2>💛 Podporují nás</h2><div class="lstrip">'+partners().map(p=>'<a href="#partneri" title="'+esc(p.name)+'">'+(logoSrc(p)?'<img src="'+esc(logoSrc(p))+'" alt="'+esc(p.name)+'" loading="lazy">':'<span>'+esc(p.name)+'</span>')+'</a>').join('')+'</div>'+(see('tab_partneri')?'<p style="margin-top:10px"><a href="#partneri">Všichni partneři a sponzoři →</a></p>':'')+'</section>':'')+
 '';
}

// Která sezóna se ukazuje sama od sebe: letošní až od prvního výsledku, do té doby poslední odběhnutá.
const liveYear=()=>{const yy=today.slice(0,4),ys=data.zavody.filter(r=>!training(r)&&ran(r)&&r.date<=today).map(r=>String(r.date).slice(0,4)).sort();return ys.pop()||yy};
let autoY=null;
const inWinter=()=>autoY!=null&&F.y===autoY&&autoY<today.slice(0,4);
// tréninky v zimě patří už do nového roku, i když se ještě ukazuje minulá sezóna
const trainYear=()=>inWinter()&&pastTrainings(today.slice(0,4)).length?today.slice(0,4):F.y||'';
const yearNote=()=>inWinter()?'<p class="mut small">Ukazujeme sezónu '+esc(autoY)+'. Po prvním výsledku z roku '+today.slice(0,4)+' se web přepne sám.</p>':'';
const seasonYear=()=>F.y||(data.zavody.filter(r=>!training(r)&&ran(r)).map(r=>r.date.slice(0,4)).sort().pop()||today.slice(0,4));
let downloads=null;
async function save(filename,blob){
 try{await downloads.save({filename,data:blob});return true}catch{return false}
}
// Zbytek databáze do zálohy (co web nemá načtené pořád). Hesla, klíče a seznam správců v záloze nejsou.
const BACKUP_T=[['pokuty','id','pokuty'],['pokladna','id','pokladna'],['pokuty_katalog','id','sazebník pokut'],['pokuty_ucty','email','účty členů'],['hlasky','id','hlášky'],['hlasky_srdce','id','srdíčka u hlášek'],['hlasy','id','hlasy do Oscarů'],['hra','id','reakční hra'],['skore','id','žebříčky her'],['fandeni','id','fandění'],['nabor','id','zájemci o nábor'],['zpetna_vazba','id','zpětná vazba'],['navstevnost','den','návštěvnost'],['vystroj','id','výstroj členů'],['pokuty_namitky','id','nesouhlasy s pokutou'],['zimni_vyzva','id','zimní výzva'],['fotky_clenu','id','fotky ke schválení'],['ucast','created_at','kdo přijde'],['ankety','id','ankety'],['ankety_hlasy','created_at','hlasy v anketách'],['vystroj_podpisy','id','podpisy výstroje'],['vystroj_vraceni','id','vrácená výstroj'],['pravidla','verze','pravidla týmu'],['pravidla_souhlas','created_at','potvrzení pravidel'],['osobni_cile','clen','osobní cíle'],['sazky','id','sázky'],['nepritomnosti','id','nepřítomnosti']];
async function backupRest(){
 const out={},bad=[];
 await Promise.all(BACKUP_T.map(async([t,k,n])=>{
  try{const all=[];for(let i=0;;i+=1000){const {data:x,error}=await sb.from(t).select('*').order(k).range(i,i+999);if(error)throw error;all.push(...(x||[]));if(!x||x.length<1000)break}out[t]=all}catch{bad.push(n)}
 }));
 return {out,bad};
}
let backupBusy=false;
async function backup(){
 if(backupBusy)return;backupBusy=true;const say=t=>document.querySelectorAll('[data-backupmsg]').forEach(m=>m.textContent=t);
 say('Připravuji zálohu…');let rest={out:{},bad:['všechno mimo závody a tým']};try{rest=await backupRest()}catch{}
 const ok=await save('sdh-krasna-zaloha-'+today+'.json',JSON.stringify({datum:today,verze:2,...data,databaze:rest.out,...(rest.bad.length?{chybi:rest.bad}:{})},null,1));backupBusy=false;
 say(!ok?'Záloha se neuložila. Zkuste to znovu a stažení potvrďte.':rest.bad.length?'Pozor, záloha není celá. Chybí: '+rest.bad.join(', ')+'. Zkus to znovu.':'Záloha uložena. Schovej si ji třeba na Google Disk nebo do svého e-mailu.');
 if(ok&&!rest.bad.length&&canWrite){backupJust=true;try{await db.doc('nastaveni/zaloha').set({last:today})}catch{}}
}
// Připomínka zálohy: správci se jednou za 30 dní ukáže na Dashboardu
const BACKUP_DAYS=30;let backupJust=false;
function backupCard(){
 if(!canWrite||!downloads)return '';const last=data.nastaveni.find(x=>x.id==='zaloha')?.last,d=last?Math.round((Date.parse(today)-Date.parse(last))/864e5):null;
 if(backupJust&&d===0)return '<section class="card" style="border:2px solid var(--accent)"><h2>✅ Záloha stažená</h2><p>Díky! Soubor najdeš ve Stažených souborech. Schovej si ho mimo web, třeba na Google Disk nebo do svého e-mailu. Jsou v něm i kontakty zájemců a pokuty, proto ho neposílej dál. Další připomínka přijde za '+BACKUP_DAYS+' dní.</p></section>';
 if(d!=null&&d<BACKUP_DAYS)return '';
 return '<section class="card" style="border:2px dashed var(--accent)"><h2>💾 Je čas na zálohu</h2><p>'+(last?'Poslední záloha byla '+day(last)+', tedy před '+d+' dny.':'Zatím jste si nestáhli žádnou zálohu.')+' Stáhni si soubor se všemi daty webu a schovej ho mimo web, třeba na Google Disk nebo do e-mailu.</p><div class="row"><button class="pri" data-backup>💾 Stáhnout zálohu</button></div><p data-backupmsg role="status" class="small"></p></section>';
}
function drawCard(cv){
 const y=seasonYear(),done=races().filter(r=>ran(r)&&r.date.startsWith(y)&&(!F.c||(r.cat||'muzi')===F.c)),ok=done.filter(counted),t=ok.map(time);
 const best=t.length?Math.min(...t):null,br=ok.find(r=>time(r)===best),ranks=done.map(r=>+r.rank).filter(x=>x>0);
 const g=cv.getContext('2d'),font=(px,w=700)=>g.font=w+' '+px+'px "Barlow Condensed","Arial Narrow",sans-serif';
 const text=(v,x,yy,px,color,w)=>{font(px,w);g.fillStyle=color;g.fillText(v,x,yy,940)};
 g.fillStyle='#121311';g.fillRect(0,0,1080,1350);
 text('SDH KRÁSNÁ',70,150,110,'#facc15',800);
 text('SEZÓNA '+y+' · '+(F.c==='muzi'?'MUŽI':F.c==='dorost'?'DOROST':'MUŽI I DOROST'),70,220,52,'#f4f3ec');
 [['#facc15',250,8],['#d9dde0',258,10],['#facc15',268,8]].forEach(([c,yy,h])=>{g.fillStyle=c;g.fillRect(70,yy,940,h)});
 g.fillStyle='#facc15';g.fillRect(70,320,940,380);
 text('OSOBÁK',110,390,48,'#1a1400');text(fmt(best),100,600,230,'#1a1400',800);
 text(br?br.name+', '+day(br.date):'',110,665,40,'#1a1400');
 [['STARTY',done.length],['PRŮMĚR',fmt(mean(t))],['NA BEDNĚ',ranks.filter(x=>x<=3).length+'×'],['NEJLEPŠÍ MÍSTO',ranks.length?Math.min(...ranks)+'.':'–'],['PLATNÉ ÚTOKY',done.length?Math.round(done.filter(r=>!r.np).length/done.length*100)+' %':'–'],['KM CELKEM','≈ '+sum(data.zavody.filter(r=>r.date.startsWith(y)&&r.date<=today),'km')]].forEach(([l,v],i)=>{
  const x=70+(i%2)*480,yy=740+Math.floor(i/2)*180;
  g.fillStyle='#1c1e1a';g.fillRect(x,yy,460,160);g.fillStyle='#facc15';g.fillRect(x,yy,8,160);
  text(l,x+35,yy+52,36,'#a3a698');text(String(v),x+35,yy+132,80,'#f4f3ec',800);
 });
}
const WR_BG=['linear-gradient(160deg,#facc15,#f97316)','linear-gradient(160deg,#1d4ed8,#0f172a)','linear-gradient(160deg,#dc2626,#7f1d1d)','linear-gradient(160deg,#16a34a,#064e3b)','linear-gradient(160deg,#9333ea,#3b0764)','linear-gradient(160deg,#0ea5e9,#1e3a8a)','linear-gradient(160deg,#f43f5e,#881337)','linear-gradient(160deg,#facc15,#121311 70%)'];
let wr=null;
function wrSlides(pid){
 const y=seasonYear(),season=races().filter(r=>ran(r)&&r.date.startsWith(y)),men=season.filter(r=>(r.cat||'muzi')==='muzi');
 const p=pid&&data.tym.find(m=>m.id===pid),mine=p?season.filter(r=>lineup(r).includes(pid)):season;
 const okM=(p?mine:men).filter(counted),best=okM.length?okM.reduce((a,b)=>time(b)<time(a)?b:a):null;
 const days=[...new Set(mine.map(r=>r.date))],kmAll=sum(data.zavody.filter(r=>r.date.startsWith(y)&&r.date<=today&&(!p||lineup(r).includes(pid))),'km');
 const medals=mine.filter(r=>+r.rank>=1&&+r.rank<=3),wins=mine.filter(r=>+r.rank===1),np=mine.filter(r=>r.np);
 const busiest=days.map(d=>[d,mine.filter(r=>r.date===d)]).sort((a,b)=>b[1].length-a[1].length)[0];
 const lg=Object.entries(mine.reduce((o,r)=>(o[r.league]=(o[r.league]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]);
 const errs=Object.entries(mine.reduce((o,r)=>(errPosts(r).forEach(e=>o[e]=(o[e]||0)+1),o),{})).sort((a,b)=>b[1]-a[1]);
 const months=[...new Set(mine.map(r=>r.date.slice(0,7)))].map(m=>[m,mine.filter(r=>r.date.startsWith(m))]).sort((a,b)=>b[1].filter(r=>+r.rank>=1&&+r.rank<=3).length-a[1].filter(r=>+r.rank>=1&&+r.rank<=3).length||b[1].length-a[1].length)[0];
 const S=[],add=(k,h)=>S.push({k,h}),big=(n,suf='')=>'<div class="wr-big wr-anim" data-n="'+n+'">'+n+suf+'</div>';
 const name=p?esc(p.nick||p.name):'SDH Krásná';
 add('intro','<div class="wr-k wr-anim">'+(p?'Tvoje sezóna':'Sezóna')+' '+esc(y)+'</div><div class="wr-mid wr-anim">'+(p?'Ahoj '+name+'! Takhle vypadal tvůj rok na útoku.':'Takhle vypadal rok SDH Krásná na útoku.')+'</div><div class="wr-p wr-anim">Klepni vpravo pro další, vlevo zpět.</div>'+
  (p?'':'<div class="row wr-anim" style="margin-top:14px"><select id="wrp" aria-label="Osobní Wrapped"><option value="">Chci svůj osobní Wrapped…</option>'+data.tym.filter(m=>season.some(r=>lineup(r).includes(m.id))).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('')+'</select></div>'));
 if(!mine.length){add('empty','<div class="wr-mid wr-anim">'+(p?'V téhle sezóně tě nemáme v žádné sestavě.':'Tahle sezóna je zatím prázdná.')+'</div><div class="wr-p wr-anim">'+(p?'Zaškrtni se u závodů v sestavě a vrať se.':'Zapište první závod a Wrapped se naplní.')+'</div>');return S}
 add('starty','<div class="wr-k wr-anim">'+(p?'Odběhl jsi':'Odběhli jsme')+'</div>'+big(mine.length)+'<div class="wr-mid wr-anim">'+(mine.length===1?'závod':mine.length<5?'závody':'závodů')+'</div><div class="wr-p wr-anim">za '+days.length+' závodních dní'+(p?'':' · muži '+men.length+', dorost '+(season.length-men.length))+'</div>');
 add('km','<div class="wr-k wr-anim">Najeto na závody</div>'+big(kmAll,'')+'<div class="wr-mid wr-anim">kilometrů</div><div class="wr-p wr-anim">To je zhruba '+(kmAll/380).toFixed(1).replace('.',',')+'× z Krásné do Prahy.'+(busiest&&busiest[1].length>1?' Nejnabitější den byl '+day(busiest[0])+': '+busiest[1].map(r=>esc(r.name)).join(' → ')+'.':'')+'</div>');
 if(best)add('osobak','<div class="wr-k wr-anim">'+(p?'Tvůj nejrychlejší útok':'Osobák sezóny')+'</div><div class="wr-big wr-anim">'+fmt(time(best))+'</div><div class="wr-mid wr-anim">'+esc(best.name)+'</div><div class="wr-p wr-anim">'+day(best.date)+(okM.length>1?' · průměr '+fmt(mean(okM.map(time)))+' s':'')+'</div>');
 add('bedny','<div class="wr-k wr-anim">Na bedně</div>'+big(medals.length,'×')+'<div class="wr-p wr-anim">'+(wins.length?'Z toho '+wins.length+'× vítězství 🥇 ('+wins.map(r=>esc(r.name)).join(', ')+').':medals.length?'Vítězství přijde příště. 💪':'Bedna se letos nepovedla. Příští sezóna je naše!')+'</div>'+(medals.length?'<div class="wr-list wr-anim">'+medals.slice(-6).map(r=>'<div><span>'+esc(r.name)+'</span><b>'+r.rank+'. místo</b></div>').join('')+'</div>':''));
 if(lg.length)add('liga','<div class="wr-k wr-anim">'+(p?'Tvoje':'Naše')+' nejčastější liga</div><div class="wr-mid wr-anim">'+esc(lg[0][0])+'</div><div class="wr-list wr-anim">'+lg.slice(0,4).map(([l,n])=>'<div><span>'+esc(l)+'</span><b>'+n+'×</b></div>').join('')+'</div>');
 if(months)add('mesic','<div class="wr-k wr-anim">Měsíc sezóny</div><div class="wr-mid wr-anim">'+MONTHS[+months[0].slice(5)-1]+'</div><div class="wr-p wr-anim">'+months[1].length+' startů, '+months[1].filter(r=>+r.rank>=1&&+r.rank<=3).length+'× na bedně.</div>');
 add('np','<div class="wr-k wr-anim">Neplatné pokusy</div>'+big(np.length,'×')+'<div class="wr-p wr-anim">'+(errs.length?'Nejčastěji zlobil'+(errs[0][0].endsWith('a')?'a':'')+' <b>'+esc(errs[0][0].toLowerCase())+'</b> ('+errs[0][1]+'×).':np.length?'Úspěšnost '+Math.round((mine.length-np.length)/mine.length*100)+' %.':'Ani jeden NP. Čistá sezóna! ✨')+'</div>');
 if(p){const st=playerStats(p,season),bd=badgesOn(p)?badges2().filter(b=>earned(b,p,st,playerStats(p,races().filter(ran)))):[];add('odznaky','<div class="wr-k wr-anim">Tvoje odznaky</div>'+big(bd.length)+'<div class="wr-list wr-anim">'+(bd.slice(0,6).map(b=>'<div><span data-bezikon>'+esc(b.icon||'🎖️')+' '+esc(b.name)+'</span></div>').join('')||'<div><span>Zatím žádný, příště to bude!</span></div>')+'</div>')}
 else{const top=data.tym.map(m=>[m,season.filter(r=>lineup(r).includes(m.id)).length]).filter(x=>x[1]&&!zalozni(x[0])).sort((a,b)=>b[1]-a[1]);if(top.length)add('lide','<div class="wr-k wr-anim">Nejvíc startů</div><div class="wr-mid wr-anim">'+esc(top[0][0].nick||top[0][0].name)+'</div><div class="wr-list wr-anim">'+top.slice(0,5).map(([m,n])=>'<div><span>'+esc(m.name)+'</span><b>'+n+'×</b></div>').join('')+'</div>')}
 wrExtra(add,big,{y,p,mine,okM,best,kmAll});
 add('konec','<div class="wr-k wr-anim">'+esc(y)+' v kostce</div><div class="wr-list wr-anim">'+[['Závodů',mine.length],['Osobák',best?fmt(time(best)):'–'],['Na bedně',medals.length+'×'],['Najeto','≈ '+kmAll+' km']].map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('')+'</div><div class="wr-mid wr-anim" style="margin-top:8px">Díky za sezónu'+(p?', '+name:'')+'! 💛</div><div class="row wr-anim"><button class="wr-btn" data-wr-again>Přehrát znovu</button>'+(p?'<button class="wr-btn ghost" data-wr-team>Týmový Wrapped</button>':'<button class="wr-btn ghost" data-summary>📸 Karta na Instagram</button>').replace(/<button[^>]*data-summary[^>]*>[^<]*<\/button>/,see('summary')?'$&':'')+'</div>');
 return S;
}
function wrExtra(add,big,{y,p,mine,okM,best,kmAll}){
 const kc=v=>Math.round(v).toLocaleString('cs-CZ')+' Kč',byD=[...okM].sort(byDate);
 // zlepšení
 if(byD.length>1&&best&&time(byD[0])>time(best))add('zlepseni','<div class="wr-k wr-anim">Zlepšení během sezóny</div><div class="wr-mid wr-anim">z '+fmt(time(byD[0]))+' na '+fmt(time(best))+'</div>'+'<div class="wr-big wr-anim">−'+fmt(time(byD[0])-time(best))+'</div><div class="wr-p wr-anim">sekund oproti prvnímu platnému útoku ('+esc(byD[0].name)+', '+day(byD[0].date)+').</div>');
 // souboj proudů
 const both=okM.filter(r=>+r.left>0&&+r.right>0);
 if(both.length){const L=both.filter(r=>+r.left<+r.right).length,P=both.filter(r=>+r.right<+r.left).length,mL=mean(both.map(r=>+r.left)),mP=mean(both.map(r=>+r.right)),w=L===P?null:L>P?'Levý':'Pravý';
  add('proudy','<div class="wr-k wr-anim">Souboj proudů</div><div class="wr-mid wr-anim">'+(w?w+' proud vyhrál!':'Remíza!')+'</div><div class="wr-list wr-anim"><div><span>⬅️ Levý byl rychlejší</span><b>'+L+'×</b></div><div><span>➡️ Pravý byl rychlejší</span><b>'+P+'×</b></div><div><span>Průměr levý / pravý</span><b>'+fmt(mL)+' / '+fmt(mP)+'</b></div></div>')}
 // nejtěsnější ztráta
 const gp=mine.filter(r=>gap(r)!=null&&gap(r)>0).sort((a,b)=>gap(a)-gap(b));
 if(gp.length)add('tesne','<div class="wr-k wr-anim">Tak blízko…</div><div class="wr-p wr-anim">K vítězství nám chybělo jen</div><div class="wr-big wr-anim">'+fmt(gap(gp[0]))+'</div><div class="wr-mid wr-anim">sekundy</div><div class="wr-p wr-anim">'+esc(gp[0].name)+', '+day(gp[0].date)+(gp[0].winner?' · vyhrál '+esc(gp[0].winner):'')+'</div>');
 // den × noc
 const dn=okM.filter(r=>night(r)===false),nn=okM.filter(r=>night(r)===true);
 if(dn.length&&nn.length){const a=mean(dn.map(time)),b=mean(nn.map(time));add('dennoc','<div class="wr-k wr-anim">Den nebo noc?</div><div class="wr-mid wr-anim">'+(a<b?'☀️ Ve dne jsme rychlejší':'🌙 Jsme noční tvorové')+'</div><div class="wr-list wr-anim"><div><span>☀️ Denní ('+dn.length+')</span><b>'+fmt(a)+' s</b></div><div><span>🌙 Noční ('+nn.length+')</span><b>'+fmt(b)+' s</b></div></div>')}
 // nejpomalejší
 const slow=okM.length>2?okM.reduce((a,b)=>time(b)>time(a)?b:a):null;
 if(slow)add('pomaly','<div class="wr-k wr-anim">Útok, na který raději zapomeneme</div><div class="wr-big wr-anim">'+fmt(time(slow))+'</div><div class="wr-mid wr-anim">'+esc(slow.name)+' 😅</div><div class="wr-p wr-anim">'+day(slow.date)+(errPosts(slow).length?' · na vině: '+esc(errPosts(slow).join(', ').toLowerCase()):'')+'. I to k útoku patří.</div>');
 // náklady (jen týmový)
 if(!p&&typeof costCalc==='function'){const cc=costCalc(y),n=cc.r.length,tot=cc.fee+cc.fuel+cc.other;
  if(n)add('penize','<div class="wr-k wr-anim">Kolik sezóna stála</div><div class="wr-big wr-anim">'+Math.round(tot/1000)+'k</div><div class="wr-mid wr-anim">'+kc(tot)+'</div><div class="wr-list wr-anim"><div><span>🎟️ Startovné</span><b>'+kc(cc.fee)+'</b></div><div><span>⛽ Nafta</span><b>'+kc(cc.fuel)+'</b></div><div><span>Na jeden start</span><b>'+kc(tot/n)+'</b></div></div>')}
 // srovnání s minulou sezónou
 const py=String(+y-1),prev=races().filter(r=>ran(r)&&r.date.startsWith(py)&&(!p||lineup(r).includes(p.id))&&(p||(r.cat||'muzi')==='muzi'||true)),pOk=prev.filter(counted).filter(r=>p||(r.cat||'muzi')==='muzi');
 if(prev.length){const pb=pOk.length?Math.min(...pOk.map(time)):null,row=(a,b,c)=>'<div><span>'+a+'</span><b>'+b+' → '+c+'</b></div>';
  add('minule','<div class="wr-k wr-anim">'+py+' vs. '+esc(y)+'</div><div class="wr-mid wr-anim">'+(best&&pb!=null?(time(best)<pb?'Rychlejší než loni o '+fmt(pb-time(best))+' s! 🚀':'Loni byl osobák lepší, jdeme ho dohnat 💪'):'Další sezóna v knize')+'</div><div class="wr-list wr-anim">'+row('Závodů',prev.length,mine.length)+row('Osobák',fmt(pb),best?fmt(time(best)):'–')+row('Na bedně',prev.filter(r=>+r.rank>=1&&+r.rank<=3).length,mine.filter(r=>+r.rank>=1&&+r.rank<=3).length)+'</div>')}
}
let wrAudio=null;
function wrMusic(){
 if(wrAudio){wrAudio.stop();wrAudio=null;return false}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;
 const ctx=new A(),out=ctx.createGain();out.gain.value=.08;out.connect(ctx.destination);
 const notes=[0,4,7,12,7,4,2,5,9,14,9,5,4,7,11,16,11,7,5,9,12,17,12,9],bass=[0,0,-5,-3];let step=0,on=true;
 const note=(f,t,d,type,g)=>{const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(out);o.start(t);o.stop(t+d+.05)};
 const hz=n=>261.63*Math.pow(2,n/12);let next=ctx.currentTime+.05;
 const tick=()=>{if(!on)return;while(next<ctx.currentTime+.3){note(hz(notes[step%notes.length]),next,.22,'triangle',.9);if(step%6===0)note(hz(bass[Math.floor(step/6)%4]-12),next,.7,'sine',1);next+=.16;step++}setTimeout(tick,60)};tick();
 wrAudio={stop(){on=false;out.gain.linearRampToValueAtTime(0,ctx.currentTime+.2);setTimeout(()=>ctx.close(),300)}};return true;
}
const SPOTIFY_TRACK='3iBUKOjPr3FTDnWlzocKPc';
let spApi=null,spCtrl=null;const spReady=new Promise(ok=>{window.onSpotifyIframeApiReady=api=>{spApi=api;ok(api)}});
function spLoad(){if(document.getElementById('spapi'))return;const s=document.createElement('script');s.id='spapi';s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;document.head.append(s)}
function wrPlayer(on){
 let d=$('#wrsp');
 if(!on){try{spCtrl?.destroy()}catch{}spCtrl=null;if(d)d.remove();return}
 if(d)return;
 d=document.createElement('div');d.id='wrsp';d.innerHTML='<div id="wrsp-el"></div>';document.body.append(d);
 const plain=()=>{if($('#wrsp')&&!$('#wrsp iframe'))$('#wrsp').innerHTML='<iframe title="Písnička k Wrapped" src="https://open.spotify.com/embed/track/'+SPOTIFY_TRACK+'?utm_source=generator&theme=0" width="100%" height="80" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>'};
 const fail=setTimeout(plain,4000);
 const go=api=>{const el=$('#wrsp-el');if(!el)return;clearTimeout(fail);
  api.createController(el,{uri:'spotify:track:'+SPOTIFY_TRACK,width:'100%',height:80},c=>{
   spCtrl=c;let last=0,dur=0,started=false;
   c.addListener('ready',()=>{try{c.play()}catch{}});
   c.addListener('playback_update',e=>{const x=e.data||{};if(x.duration)dur=x.duration;
    if(!x.isPaused&&x.position>0)started=true;
    // písnička dohrála → hned znovu od začátku (nekonečná smyčka)
    if(started&&dur&&(x.position>=dur-400||(x.isPaused&&last>=dur-2500&&x.position<1500))){started=false;last=0;try{c.seek(0);c.resume()}catch{}setTimeout(()=>{try{c.resume()}catch{}},400);return}
    last=x.position||0});
  });
 };
 if(spApi)go(spApi);else spReady.then(go);
}
// Vlastní hudba: když je vedle index.html soubor wrapped.mp3, hraje ten (i na iPhonu, dokola). Jinak přehrávač Spotify.
let wrMp3=null;
function wrSong(){
 const a=new Audio('wrapped.mp3');a.loop=true;a.preload='auto';wrMp3=a;
 a.play().catch(()=>{if(wrMp3===a){wrMp3=null;if(wr)wrPlayer(true)}});
}
// ---------- Co uvidí návštěvníci (skrývání záložek a částí webu) ----------
const STATS_SECS=['Tréninky','Docházka na tréninky','Porovnání sezón','Srovnání dvou závodů','Průběh sezóny','Podíl útoků','Vývoj časů chronologicky','Ztráta na vítěze','Rekordy tratí','🏛️ Síň slávy','Přehled po ligách','Tabulka ligy','Týmové mezičasy','Analýza povrchů','Souboj světla a tmy','Srovnání variant','Detailní analýza proudů','Karty závodníků a porovnání','Největší absentéři','Kniha hříchů podle jmen','Nejčastější zdržení podle postů'];
const secKey=t=>'st_'+String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
const VIS_STAT=STATS_SECS.map(t=>[secKey(t),t]);
const VIS=[
 ['Záložky v menu',[['tab_aktuality','📰 Aktuality'],['tab_tipovacka','🎯 Tipovačka'],['tab_kalendar','📅 Kalendář'],['tab_statistiky','📈 Detailní statistiky'],['tab_denik','📓 Tréninkový deník'],['tab_trener','🤖 AI Trenér'],['tab_tym','👥 Náš Tým'],['tab_mapa','🗺️ Mapa závodů'],['tab_galerie','🖼️ Galerie'],['tab_onas','🚒 O nás'],['tab_partneri','🤝 Partneři'],['insta','📷 Odkaz na Instagram']]],
 ['V záložce Detailní statistiky',VIS_STAT],
 ['V záložce Náš Tým',[['tm_zalozni','Záložní sestava'],['tm_fotky','Fotky členů'],['tm_vek','Věk na kartách'],['tm_osobni','Stav, oblíbené pití a superschopnost'],['tm_bio','Popis a Instagram člena'],['tm_tabulka','Statistiky na kartách (starty, bedny, docházka…)'],['tm_odznaky','Odznaky na kartách'],['tm_postup','Postup k dalšímu odznaku'],['tm_sberatele','Žebříček sběratelů odznaků'],['tm_prehled','Přehled všech odznaků']]],
 ['V záložce Kalendář',[['kal_treninky','Tréninky v kalendáři'],['kal_odber','Tlačítka Odebírat v mobilu a Stáhnout'],['kal_legenda','Legenda barev'],['tab_rozpis','Rozpis sezóny na jedné stránce'],['roz_chybel','V rozpisu i kdo na závodě chyběl']]],
 ['V záložce Tipovačka',[['tip_tipy','Tipy ostatních na nejbližší závod'],['tip_poradi','Nejlepší tipéři'],['tip_vysledky','Vyhodnocené závody']]],
 ['V záložce Mapa',[['map_legenda','Legenda'],['map_chybi','Seznam míst, která na mapě chybí']]],
 ['V záložce Galerie',[['gal_videa','Videa ze závodů (z Kalendáře)']]],
 ['V záložce O nás',[['on_cisla','Čísla (členové, závody, osobák, sezóny)'],['on_text','Text O nás'],['on_nabor','Nábor a kontakt']]],
 ['V záložce Partneři',[['par_dotace','Podpořili nás z dotací a grantů'],['par_vyzva','Výzva „Chcete nás podpořit?“']]],
 ['Na Dashboardu',[['countdown','⏳ Další závod, počasí a kde nás uvidíte'],['odhad','🕐 Odhad, kdy poběžíme'],['lastres','🏁 Poslední výsledek'],['birthdays','🎂 Narozeniny'],['goal','🎯 Cíl sezóny'],['news','📰 Nejnovější aktualita'],['report','📄 Výroční zpráva'],['newbadges','🎉 Nové odznaky'],['wrapped','🎁 Sezóna Wrapped'],['summary','📸 Shrnutí sezóny'],['stats','🏆 Osobák a statistiky'],['list','📋 Seznam závodů'],['costs','💰 Náklady sezóny'],['partners','💛 Podporují nás']]],
 ['Ostatní',[['live','🔴 Pruh „Právě závodíme“ nahoře'],['autonews','🤖 Výsledky závodů jako zprávy v Aktualitách'],['err_popis','✍️ Popis chyb u závodu (co kdo udělal)']]]];
const vis=()=>({...data.nastaveni.find(x=>x.id==='zobrazeni')});
// Některé záložky jsou pro návštěvníky ve výchozím stavu vypnuté, dokud je správce nezapne.
const VIS_OFF=['tab_trener','roz_chybel'];
// Statistiky mají tři stupně: true = všichni, 'tym' = jen přihlášení, false = jen správci. Dokud správce nic nenastaví, návštěvník vidí jen těchhle pět.
const STAT_VSEM=['🏛️ Síň slávy','Průběh sezóny','Rekordy tratí','Tabulka ligy','Přehled po ligách'].map(secKey);
const prihlaseny=()=>!!session&&!asVisitor;
const kdoVidi=k=>{const v=vis()[k];return v===undefined?(k.startsWith('st_')?STAT_VSEM.includes(k)||'tym':!VIS_OFF.includes(k)):v};
const isOn=k=>{const v=kdoVidi(k);return v==='tym'?prihlaseny():v!==false};
let visOpen=false,asVisitor=false;const visGrp=new Set();
const see=k=>isOn(k)||(canWrite&&!asVisitor);
document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-visbox]'))visOpen=e.target.open;if(e.target.matches?.('[data-visgrp]')){const g=e.target.dataset.visgrp;if(!visGrp.size)visGrp.add(VIS[0][0]);e.target.open?visGrp.add(g):visGrp.delete(g)}},true);
const hidTag=k=>!canWrite||asVisitor?'':kdoVidi(k)==='tym'?' <small class="mut">👥 jen tým</small>':!isOn(k)?' <small class="mut">🙈 skryto</small>':'';
function wrButtons(){
 const b=[],tag=k=>canWrite&&!asVisitor&&!isOn(k)?' <small>(skryto)</small>':'';
 if(see('wrapped'))b.push('<button class="pri" data-wrapped>🎁 Sezóna Wrapped'+tag('wrapped')+'</button>');
 if(see('summary'))b.push('<button data-summary>📸 Shrnutí sezóny'+tag('summary')+'</button>');
 if(see('report'))b.push('<button data-report>📄 Výroční zpráva'+tag('report')+'</button>');
 return b.length?'<div class="row">'+b.join('')+'</div>':'';
}
// ---------- kdo uvidí kterou statistiku ----------
const KDO=[['vse','Všichni'],['tym','Jen tým'],['nikdo','Jen správci']],kdoK=k=>{const v=kdoVidi(k);return v==='tym'?'tym':v===false?'nikdo':'vse'};
const visSouhrn=()=>KDO.map(([h,t])=>[VIS_STAT.filter(([k])=>kdoK(k)===h).length,t]).filter(x=>x[0]).map(([n,t])=>t.toLowerCase()+' '+n).join(', ');
const visStat=()=>'<div class="vis3">'+VIS_STAT.map(([k,t])=>{const v=kdoK(k);return '<label><span>'+esc(t.replace(/^[^\p{L}]+/u,''))+'</span><select data-vis3="'+k+'" class="k-'+v+'">'+opt(KDO,v)+'</select></label>'}).join('')+'</div>';
document.addEventListener('click',e=>{if(!e.target.closest('[data-kdo]')||!canWrite)return;$('#dlg').innerHTML='<h2>👁️ Kdo co vidí</h2><p class="mut small">Jen tým znamená každý, kdo je přihlášený. Ukládá se to hned.</p>'+visStat()+'<p class="small" data-vis3m role="status"></p><div class="row"><button data-close>Zavřít</button></div>';if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0});
document.addEventListener('change',async e=>{const c=e.target.closest('[data-vis3]');if(!c||!canWrite)return;
 const v=vis(),k=c.dataset.vis3,m=t=>document.querySelectorAll('[data-vis3m],#vismsg').forEach(x=>{x.textContent=t});delete v.id;v[k]={vse:true,tym:'tym',nikdo:false}[c.value];c.disabled=true;
 try{await db.doc('nastaveni/zobrazeni').set(v);c.className='k-'+c.value;m('Uloženo.')}catch{c.value=kdoK(k);m('Uložení se nepovedlo, zkus to znovu.')}c.disabled=false});
function visCard(){
 if(!canWrite)return '';const v=vis(),c=(k,t)=>'<label class="npl"><input type="checkbox" data-vis="'+k+'"'+(isOn(k)?' checked':'')+'> '+t+'</label>';
 return '<details class="card" data-visbox'+(visOpen?' open':'')+'><summary><b>👁️ Co uvidí návštěvníci</b> <span class="mut small">(jen pro správce)</span></summary><div style="margin-top:10px">'+
 '<p class="mut small">Co odškrtneš, návštěvníci neuvidí. Ukládá se to hned. Ty jako správce vidíš všechno dál, skryté záložky v menu mají 🙈.</p>'+
 VIS.map(([g,l],i)=>{if(l===VIS_STAT)return '<details class="visgrp" data-visgrp="'+esc(g)+'"'+(visGrp.has(g)?' open':'')+'><summary><b>'+g+'</b> <span class="mut small">'+visSouhrn()+'</span></summary>'+visStat()+'</details>';const off=l.filter(([k])=>!isOn(k)).length;return '<details class="visgrp" data-visgrp="'+esc(g)+'"'+(visGrp.has(g)||(!visGrp.size&&i===0)?' open':'')+'><summary><b>'+g+'</b> <span class="mut small">'+(off?off+' skryto':'vše vidí')+'</span></summary><div class="visgrid">'+l.map(([k,t])=>c(k,t)).join('')+'</div></details>'}).join('')+
 '<h3 style="margin:14px 0 6px">Náhled</h3><label class="npl"><input type="checkbox" data-asvis'+(asVisitor?' checked':'')+'> 👀 Zobrazit web tak, jak ho vidí návštěvník</label><div class="row"><button type="button" data-nahl="vyber">👁️ Zobrazit jako člen</button></div>'+
 '<p id="vismsg" class="small" role="status"></p></div></details>';
}
function applyMenu(){
 document.querySelectorAll('#menu a').forEach(a=>{const h=a.getAttribute('href')||'';if(h==='#sprava'){a.hidden=!canWrite;return}const k=h==='#dashboard'?null:h.startsWith('#')?'tab_'+h.slice(1):a.classList.contains('insta')?'insta':null;if(!k)return;
  a.hidden=!see(k)||(k==='tab_pokuty'&&!(window.Pokuty&&Pokuty.access()));a.classList.toggle('hid',canWrite&&!asVisitor&&!isOn(k))});
 if(window.Sekce)Sekce.menu();else{const m=$('#mclen');if(m)m.hidden=true}
}
document.addEventListener('change',e=>{if(e.target.matches('[data-asvis]')){asVisitor=e.target.checked;render()}});
document.addEventListener('change',async e=>{const c=e.target.closest('[data-vis]');if(!c||!canWrite)return;
 const v=vis();delete v.id;v[c.dataset.vis]=c.checked;c.disabled=true;
 try{await db.doc('nastaveni/zobrazeni').set(v)}catch{const m=$('#vismsg');if(m)m.textContent='Uložení se nepovedlo, zkus to znovu.';c.checked=!c.checked}c.disabled=false});
function openWrapped(pid=''){
 let el=$('#wr');if(!el){el=document.createElement('div');el.id='wr';el.className='wr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Sezóna Wrapped');document.body.append(el)}
 wr={pid,i:0,s:wrSlides(pid)};el.hidden=false;if(!wrAudio)wrMusic();document.body.style.overflow='hidden';wrShow();
}
function wrShow(){
 const el=$('#wr'),n=wr.s.length;wr.i=Math.max(0,Math.min(n-1,wr.i));
 el.style.setProperty('--wbg',WR_BG[wr.i%WR_BG.length]);
 el.innerHTML='<div class="wr-bars">'+wr.s.map((_,i)=>'<i class="'+(i<wr.i?'done':i===wr.i?'now':'')+'"></i>').join('')+'</div><div class="wr-top"><span>SDH Krásná · Wrapped</span><span style="display:flex;gap:8px"><button data-wr-music aria-label="'+(wrAudio?'Vypnout hudbu':'Zapnout hudbu')+'">'+(wrAudio?'🔊':'🔇')+'</button><button data-wr-close aria-label="Zavřít">✕</button></span></div><button class="wr-tap l" data-wr-prev aria-label="Předchozí" style="background:none;border:0"></button><button class="wr-tap r" data-wr-next aria-label="Další" style="background:none;border:0"></button><div class="wr-body">'+wr.s[wr.i].h+'</div>';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 el.querySelectorAll('[data-n]').forEach(x=>{const to=+x.dataset.n,suf=x.textContent.replace(/^[\d\s]+/,'');if(reduce||!(to>1))return;const t0=performance.now(),dur=900;const f=t=>{const k=Math.min(1,(t-t0)/dur);x.textContent=Math.round(to*(1-Math.pow(1-k,3)))+suf;if(k<1&&x.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)});
 const sel=$('#wrp');if(sel)sel.onchange=()=>{if(sel.value)openWrapped(sel.value)};
}
function closeWrapped(){wrPlayer(false);if(wrMp3){wrMp3.pause();wrMp3=null}if(wrAudio){wrAudio.stop();wrAudio=null}const el=$('#wr');if(el)el.hidden=true;document.body.style.overflow='';wr=null}
document.addEventListener('click',e=>{
 if(!wr)return;const t=e.target.closest('[data-wr-music],[data-wr-close],[data-wr-prev],[data-wr-next],[data-wr-again],[data-wr-team],[data-summary]');if(!t)return;
 if(t.matches('[data-wr-music]')){wrMusic();wrShow()}
 else if(t.matches('[data-wr-close]'))closeWrapped();else if(t.matches('[data-wr-prev]')){wr.i--;wrShow()}else if(t.matches('[data-wr-next]')){if(wr.i<wr.s.length-1){wr.i++;wrShow()}}
 else if(t.matches('[data-wr-again]')){wr.i=0;wrShow()}else if(t.matches('[data-wr-team]'))openWrapped('');else if(t.matches('[data-summary]'))closeWrapped();
});
document.addEventListener('keydown',e=>{if(!wr)return;if(e.key==='Escape')closeWrapped();else if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();if(wr.i<wr.s.length-1){wr.i++;wrShow()}}else if(e.key==='ArrowLeft'){wr.i--;wrShow()}});
function openSummary(){
 $('#dlg').innerHTML='<h2>Shrnutí sezóny '+esc(seasonYear())+'</h2><canvas id="cv" width="1080" height="1350" style="width:100%;max-width:360px;display:block;margin:auto" role="img" aria-label="Karta se shrnutím sezóny"></canvas><div class="row">'+(downloads?'<button class="pri" data-save>Stáhnout obrázek</button>':'')+'<button data-close>Zavřít</button></div><p class="mut small" id="savemsg">'+(downloads?'':'Stažení tady není dostupné, udělejte si snímek obrazovky.')+'</p>';
 $('#dlg').showModal();drawCard($('#cv'));document.fonts?.ready.then(()=>{const c=$('#cv');if(c)drawCard(c)});
}
function saveCard(){
 $('#cv').toBlob(async b=>{const ok=await save('sdh-krasna-sezona-'+seasonYear()+'.png',b);$('#savemsg').textContent=ok?'Obrázek uložen.':'Neuložilo se. Udělejte si snímek obrazovky.'},'image/png');
}
function seasons(){
 const pass=r=>(!F.c||(r.cat||'muzi')===F.c)&&(!F.l||r.league===F.l),plan=races().filter(pass),all=plan.filter(ran);
 const years=[...new Set([autoY||today.slice(0,4),...plan.map(r=>r.date.slice(0,4))])].filter(y=>/^\d{4}$/.test(y)).sort();
 const st=years.map(y=>{const d=all.filter(r=>r.date.startsWith(y)),t=d.filter(counted).map(time),rk=d.map(r=>+r.rank).filter(x=>x>0);return {y,d,t,rk,bed:rk.filter(x=>x<=3).length,plan:plan.filter(r=>r.date.startsWith(y)&&!ran(r)&&r.date>=today).length}});
 const row=(n,f)=>[n,...st.map(x=>x.d.length?f(x):'–')],pc=(a,b)=>b?Math.round(a/b*100)+' %':'–';
 const lnk=r=>'<button class="fx-link" data-open="'+esc(r.id)+'">'+esc(r.name)+'</button>';
 const best=st.filter(x=>x.t.length).map(x=>{const l=x.d.filter(counted).sort((a,b)=>time(a)-time(b)).slice(0,3),w=x.d.filter(r=>+r.rank>0).sort((a,b)=>a.rank-b.rank||byDate(b,a)).slice(0,3);
  return '<div class="card szb"><h4>'+x.y+'</h4><p class="mut small">Nejrychlejší časy</p><ul>'+l.map(r=>'<li><b>'+fmt(time(r))+'</b> '+lnk(r)+' <span class="mut small">'+day(r.date)+'</span></li>').join('')+'</ul>'+(w.length?'<p class="mut small">Nejlepší umístění</p><ul>'+w.map(r=>'<li><b>'+r.rank+'.</b> '+lnk(r)+' <span class="mut small">'+day(r.date)+'</span></li>').join('')+'</ul>':'')+'</div>'}).join('');
 // vývoj rekordu: závody, kde se překonal dosavadní nejlepší čas (od prvního zapsaného)
 let m=Infinity;const rec=all.filter(counted).filter(r=>{const v=time(r);if(v<m-1e-9){m=v;return true}return false});
 const none=st.filter(x=>!x.d.length&&!x.plan).map(x=>x.y);
 return foldSec('Porovnání sezón',tbl(['',...years],[row('Závody',x=>x.d.length),['Ještě v plánu',...st.map(x=>x.plan||'–')],row('Nejlepší čas',x=>fmt(x.t.length?Math.min(...x.t):null)),row('Průměrný čas',x=>fmt(mean(x.t))),row('Průměrné umístění',x=>x.rk.length?mean(x.rk).toFixed(1).replace('.',','):'–'),row('Bedny',x=>x.bed),row('Podíl beden',x=>pc(x.bed,x.rk.length)),row('Vítězství',x=>x.rk.filter(v=>v===1).length),row('Platné útoky',x=>pc(x.d.filter(r=>!r.np).length,x.d.length))])+
  (none.length?'<p class="mut small">Za rok '+none.join(' a ')+' zatím není zapsaný žádný závod. Po doplnění do kalendáře se čísla dopočítají sama.</p>':'')+
  (best?'<h3>Nejlepší závody</h3><div class="szbs">'+best+'</div>':'')+
  (rec.length?'<h3>Vývoj týmového rekordu</h3>'+recSteps(rec,all.filter(counted))+tbl(['Čas','Závod','Zlepšení'],rec.slice().reverse().map((r,i,a)=>['<b>'+fmt(time(r))+'</b>',lnk(r)+'<br><span class="mut small">'+day(r.date)+'</span>',i<a.length-1?'−'+fmt(time(a[i+1])-time(r))+' s':'první zapsaný']))+'<p class="mut small">Počítá se od prvního zapsaného závodu.</p>':'')+
  '<p class="mut small">Řídí se filtrem kategorie a ligy, ne roku.</p>');
}
// schodový graf rekordu: tečky = všechny časy, čára = platný rekord
function recSteps(rec,all){
 if(all.length<2)return '';
 const W=innerWidth<600?370:610,T=d=>Date.parse(d+'T12:00'),a=T(all[0].date),b=Math.max(T(all.at(-1).date),a+864e5),ts=all.map(time),lo=Math.min(...ts)-.3,srt=ts.slice().sort((x,y)=>x-y),hi=Math.min(Math.max(...ts),srt[Math.floor(srt.length*.9)]+1.5,time(rec[0])+4)+.3;
 const x=d=>44+(T(d)-a)/(b-a)*(W-60),y=v=>12+(hi-Math.min(v,hi))/(hi-lo)*176;
 let s='<svg viewBox="0 0 '+W+' 226" role="img" aria-label="Vývoj týmového rekordu od '+fmt(time(rec[0]))+' do '+fmt(time(rec.at(-1)))+'">';
 for(let i=0;i<5;i++){const v=lo+(hi-lo)*i/4;s+='<line x1="40" x2="'+(W-12)+'" y1="'+y(v)+'" y2="'+y(v)+'" style="stroke:var(--line)"/><text x="0" y="'+(y(v)+4)+'">'+v.toFixed(1).replace('.',',')+'</text>'}
 for(const yr of new Set(all.map(r=>r.date.slice(0,4)))){const d=yr+'-01-01';if(T(d)>a)s+='<line x1="'+x(d)+'" x2="'+x(d)+'" y1="8" y2="192" style="stroke:var(--line);stroke-dasharray:3 4"/>'}
 s+=all.map(r=>'<circle cx="'+x(r.date).toFixed(1)+'" cy="'+y(time(r)).toFixed(1)+'" r="3" style="fill:var(--mut);opacity:.55"/>').join('');
 let p='M'+x(rec[0].date).toFixed(1)+' '+y(time(rec[0])).toFixed(1);for(const r of rec.slice(1))p+='H'+x(r.date).toFixed(1)+'V'+y(time(r)).toFixed(1);p+='H'+(W-12);
 s+='<path d="'+p+'" fill="none" style="stroke:var(--accent);stroke-width:2.5"/>'+rec.map(r=>'<circle cx="'+x(r.date).toFixed(1)+'" cy="'+y(time(r)).toFixed(1)+'" r="5" style="fill:var(--accent)"/>').join('');
 return s+'<text x="44" y="221">'+day(all[0].date)+'</text><text x="'+(W-12)+'" y="221" text-anchor="end">'+day(all.at(-1).date)+'</text></svg><p class="mut small">Čára je platný rekord, šedé tečky jsou jednotlivé časy.</p>';
}
function ics(){
 const ev=data.zavody.filter(r=>r.date>=today).sort(byDate),d=x=>x.replace(/-/g,''),next=x=>{const t=new Date(x+'T12:00:00');t.setDate(t.getDate()+1);return t.toLocaleDateString('sv-SE').replace(/-/g,'')};
 const e=v=>String(v||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,' ');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SDH Krasna//CS',...ev.flatMap(r=>['BEGIN:VEVENT','UID:'+r.id+'@sdh-krasna','DTSTAMP:'+d(today)+'T000000Z','DTSTART;VALUE=DATE:'+d(r.date),'DTEND;VALUE=DATE:'+next(r.date),'SUMMARY:'+e((r.league==='Trénink'?'Trénink':'SDH Krásná')+': '+r.name),'DESCRIPTION:'+e(r.league+(r.start?', začátek '+r.start:'')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e('Zítra: '+r.name),'TRIGGER:-PT6H','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n');
}
async function exportIcs(){
 const n=data.zavody.filter(r=>r.date>=today).length;
 if(!n){$('#icsmsg').textContent='V kalendáři nejsou žádné budoucí akce.';return}
 const ok=await save('sdh-krasna-kalendar.ics',new Blob([ics()],{type:'text/calendar'}));
 $('#icsmsg').textContent=ok?'Uloženo ('+n+' akcí). Otevřete soubor v mobilu a přidejte do kalendáře. Kalendář připomene každou akci den předem v 18:00.':'Neuložilo se, zkuste to znovu.';
}
function calendar(){
 if(!month)month=today.slice(0,7);
 const shownMonth=month||today.slice(0,7),[y,m]=shownMonth.split('-').map(Number),inMonth=data.zavody.filter(r=>String(r.date).startsWith(shownMonth)&&(see('kal_treninky')||!training(r))).sort(byDate);
 let body;
 if(calList)body=inMonth.length?raceList(inMonth):shownMonth>=today.slice(0,7)&&data.zavody.some(r=>r.date.slice(0,7)>shownMonth)?'':'<p class="mut">V tomto měsíci nic není.</p>';
 else{
  const first=(new Date(y,m-1,1).getDay()+6)%7,n=new Date(y,m,0).getDate();
  body='<div class="cal">'+['Po','Út','St','Čt','Pá','So','Ne'].map(d=>'<div class="h">'+d+'</div>').join('')+'<div class="x"></div>'.repeat(first);
  for(let d=1;d<=n;d++){const iso=shownMonth+'-'+String(d).padStart(2,'0');body+='<div class="'+(iso===today?'today':'')+'">'+d+inMonth.filter(r=>r.date===iso).map(r=>'<button class="ev'+(ran(r)?'':' plan')+'" '+col(r)+' data-open="'+esc(r.id)+'" title="'+esc(r.name)+'">'+esc(r.name)+'</button>').join('')+'</div>'}
  body+='</div>';
 }
 // prázdný nebo už odběhnutý měsíc: ukázat, kdy je další akce, a skočit na ni
 const dalsi=shownMonth>=today.slice(0,7)&&!inMonth.some(r=>r.date>=today)?data.zavody.filter(r=>r.date>=today&&r.date.slice(0,7)>shownMonth&&(see('kal_treninky')||!training(r))).sort(byDate)[0]:null;
 const dal=dalsi?'<div class="kal-dal"><p>'+(inMonth.length?'Tenhle měsíc už nic není.':'V tomhle měsíci nic není.')+' Další akce: <b>'+esc(dalsi.name)+'</b>, '+day(dalsi.date)+'</p><button class="small" data-kmes="'+dalsi.date.slice(0,7)+'">Ukázat '+MONTHS[+dalsi.date.slice(5,7)-1].toLowerCase()+'</button></div>':'';
 return '<h1>Týmový Kalendář</h1><div class="row"><button data-today>📍 Dnešek</button>'+(see('kal_odber')?'<button data-sub>📅 Odebírat v mobilu</button>'+(downloads?'<button data-ics>📲 Stáhnout soubor</button>':''):'')+''+(canWrite?'<button class="pri" data-new="zavody">+ Přidat akci</button><button data-bulk>📋 Hromadně z textu</button>':'')+'<button data-view="0" class="'+(calList?'':'on')+'">Mřížka</button><button data-view="1" class="'+(calList?'on':'')+'">Seznam</button>'+(see('tab_rozpis')?'<a class="btn" href="#rozpis">🗒️ Rozpis sezóny</a>':'')+'</div><p class="mut small" id="icsmsg" role="status"></p>'+
 '<section class="card"><div class="row" style="margin:0 0 10px;justify-content:space-between"><button data-month="-1" aria-label="Předchozí měsíc">‹</button><b>'+MONTHS[m-1]+' '+y+'</b><button data-month="1" aria-label="Další měsíc">›</button></div>'+dal+body+
 (see('kal_legenda')?'<div class="legend">'+Object.keys(LEAGUES).filter(l=>l!=='Trénink'||see('kal_treninky')).map(l=>'<span '+col({league:l})+'><i></i>'+l+'</span>').join('')+'</div>':'')+'</section>';
}
function lines(labels,series){
 const all=series.flatMap(s=>s.v).filter(v=>v!=null);
 if(all.length<2)return '<p class="mut">Graf se ukáže od dvou zapsaných hodnot.</p>';
 const lo=Math.min(...all)-.5,hi=Math.max(...all)+.5,n=labels.length,x=i=>48+i*(540/Math.max(1,n-1)),y=v=>15+(hi-v)/(hi-lo)*180;
 let s='<svg viewBox="0 0 610 230" role="img" aria-label="Graf časů">';
 for(let i=0;i<5;i++){const v=lo+(hi-lo)*i/4;s+='<line x1="42" x2="595" y1="'+y(v)+'" y2="'+y(v)+'" style="stroke:var(--line)"/><text x="0" y="'+(y(v)+4)+'">'+v.toFixed(1)+'</text>'}
 series.forEach(se=>{const pts=se.v.map((v,i)=>v==null?null:[x(i),y(v),i]).filter(Boolean);s+='<polyline class="fx-dl" pathLength="1" fill="none" style="stroke:var('+se.c+');stroke-width:2" points="'+pts.map(p=>p[0]+','+p[1]).join(' ')+'"/>'+pts.map((p,k)=>'<circle class="fx-dd" cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" style="fill:var('+se.c+');animation-delay:'+(.35+Math.min(k,40)*.03)+'s"><title>'+esc(labels[p[2]])+': '+fmt(se.v[p[2]])+'</title></circle>').join('')});
 return s+'<text x="48" y="225">'+esc(labels[0])+'</text><text x="595" y="225" text-anchor="end">'+esc(labels[n-1])+'</text></svg>';
}
const group=(list)=>{const t=list.filter(counted).map(time);return [list.length,fmt(mean(t)),fmt(t.length?Math.min(...t):null)]};
function playerStats(m,list){
 const mine=list.filter(r=>lineup(r).includes(m.id)),rec=list.filter(r=>lineup(r).length);
 const skip=skipAbs(m);
 return {m,list,mine,starts:mine.length,absent:skip?0:rec.length-mine.length,att:skip||!rec.length?null:Math.round(mine.length/rec.length*100),medals:mine.filter(r=>+r.rank>=1&&+r.rank<=3).length,wins:mine.filter(r=>+r.rank===1).length,err:list.filter(r=>errWhos(r).includes(m.id)).length,km:sum(mine,'km')};
}
const INTER={kos:'Koš v kádi',voda:'Voda z mašiny',rozd:'Voda na rozdělovači',vystrik:'Výstřik z proudnic'};
const num=v=>{const x=parseFloat(String(v??'').replace(',','.'));return x>0?x:null};
function attacks(r){
 const out=[[num(r.left),num(r.right)]];
 String(r.utoky||'').split(/[;\n]+/).forEach(p=>{const m=p.trim().match(/^([\d.,]+)?\s*\/\s*([\d.,]+)?$/)||p.trim().match(/^([\d.,]+)$/);if(m)out.push(m.length===3?[num(m[1]),num(m[2])]:[null,num(m[1])])});
 return out.filter(([l,p])=>l||p).map(([l,p])=>({l,p,t:l&&p?Math.max(l,p):l||p}));
}
const OPEN_DEFAULT=['🏛️ Síň slávy'];
let openSecs=null;
function secState(){if(!openSecs)openSecs=[...OPEN_DEFAULT,...(prihlaseny()?[]:['Průběh sezóny'])];return openSecs}
window.addEventListener('hashchange',()=>{openSecs=null},true);
// prázdná sekce (prazdna=true) se ukáže jen správci, aby věděl, co doplnit
const foldSec=(t,b,prazdna)=>{const k=STATS_SECS.includes(t)?secKey(t):null;if(k&&!see(k)||prazdna&&(!canWrite||asVisitor))return '';if(prazdna)b+='<p class="mut small">Dokud je sekce prázdná, vidí ji jen správci.</p>';return '<details class="card fold" data-sec="'+esc(t)+'"'+(secState().includes(t)?' open':'')+'><summary><h2>'+t+(k?hidTag(k):'')+'</h2></summary>'+b+'</details>'};
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('details[data-sec]'))return;const t=d.dataset.sec,st=secState(),i=st.indexOf(t);if(d.open&&i<0)st.push(t);if(!d.open&&i>=0)st.splice(i,1);},true);
function trainings(){
 const t=filt(data.zavody).filter(r=>training(r)&&r.date<=today).sort(byDate);
 if(!t.length)return foldSec('Tréninky','<p class="mut">Zatím žádný odtrénovaný trénink. Naplánované tréninky najdete v Kalendáři. Přidáte ho v Kalendáři přes „+ Přidat akci“ s typem Trénink.</p>');
 const all=t.flatMap(r=>attacks(r).map(a=>({...a,r}))),tt=all.map(a=>a.t),L=all.map(a=>a.l).filter(Boolean),P=all.map(a=>a.p).filter(Boolean);
 return foldSec('Tréninky','<div class="tiles">'+tile('🏋️','Tréninků',t.length)+tile('🔁','Útoků',all.length)+tile('⏱️','Průměr',fmt(mean(tt)))+tile('🏆','Nejlepší',fmt(tt.length?Math.min(...tt):null))+tile('⬅️','Levý průměr',fmt(mean(L)))+tile('➡️','Pravý průměr',fmt(mean(P)))+'</div>'+
 tbl(['Datum','Trénink','Útoky (levý / pravý)','Co se trénovalo'],[...t].reverse().map(r=>[day(r.date),esc(r.name),attacks(r).map(a=>'<b>'+fmt(a.t)+'</b> <span class="lp">'+(a.l?fmt(a.l):'–')+' / '+(a.p?fmt(a.p):'–')+'</span>').join('<br>')||'–',esc(r.focus||r.note||'')]))+
 '<p class="mut small">Když je zapsaný jen jeden proud, počítá se jako čas útoku. Další útoky zapište u tréninku do pole „Další útoky“.</p>');
}
// nadpis skupiny a sekce pod ním; skupina bez viditelné sekce se vynechá
const stSkup=(n,l)=>{const h=l.join('');return h?'<h2 class="stg-h">'+n+'</h2><div class="stg">'+h+'</div>':''};
// ---------- Tabulka ligy: body po závodech, průběžný součet a pořadí v lize ----------
// Oficiální pořadí vkládá správce po závodech: nastaveni/liga-<liga>-<rok>-<kategorie> {liga,rok,cat,kola:[{zavod,datum,nazev,nas,radky:[{p,t,b}]}]}
const ligBez=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ligId=(l,y,c)=>'liga-'+ligBez(l).replace(/ /g,'-')+'-'+y+'-'+(c||'muzi');
const jeLiga=r=>!!r.league&&!['Trénink','Pohárová soutěž','Jiné'].includes(r.league);
function ligRec(l,y,c){
 const x=data.nastaveni.find(x=>x.id===ligId(l,y,c));if(!x||!Array.isArray(x.kola)||!x.kola.length)return null;
 return {...x,kola:x.kola.map(k=>{const r=data.zavody.find(r=>r.id===k.zavod);return {...k,datum:r?r.date:k.datum,nazev:r?r.name:k.nazev}}).sort((a,b)=>a.datum<b.datum?-1:1)};
}
const ligNas=x=>{const k=x&&x.kola[x.kola.length-1];return k?k.radky[k.nas]||null:null};
const bodu=n=>ptsF(n)+' '+(n===1?'bod':n%1?'bodu':n>1&&n<5?'body':'bodů');
let ligV=[];
function ligaOf(x,lg,y,c,li){
 const K=x.kola,k=K[K.length-1],pr=K[K.length-2],R=k.radky,n=R[k.nas],id=ligId(lg,y,c),vid=i=>i<10||Math.abs(i-k.nas)<=2,kr=R.filter((_,i)=>!vid(i)).length>2,cela=!kr||ligV.includes(id),B=r=>r&&r.b!=null;
 const drive=r=>pr?r===n?pr.radky[pr.nas]:pr.radky.find((q,i)=>i!==pr.nas&&ligBez(q.t)===ligBez(r.t)):null;
 const zm=r=>{if(!pr)return '–';const q=drive(r);if(!q)return '<span class="mut">nový</span>';const d=q.p-r.p;return d>0?'<b class="fx-up">▲ '+d+'</b>':d<0?'<b class="fx-down">▼ '+-d+'</b>':'<span class="mut">–</span>'};
 const nad=R.filter(r=>r.p<n.p).pop(),pod=R.find(r=>r.p>n.p),u=[];
 if(B(n)){
  if(B(nad))u.push(nad.b>n.b?'Na '+nad.p+'. místo chybí <b>'+bodu(Math.round((nad.b-n.b)*100)/100)+'</b>':'S '+nad.p+'. místem máte stejně bodů');
  if(B(pod)){const d=Math.round((n.b-pod.b)*100)/100;u.push(d>0?(u.length?'náskok':'Náskok')+' na '+pod.p+'. místo '+(d>1&&d<5&&!(d%1)?'jsou':'je')+' <b>'+bodu(d)+'</b>':(u.length?'s ':'S ')+pod.p+'. místem máte stejně bodů')}
 }
 let pred=-1;const rad=R.map((r,i)=>[r,i]).filter(([,i])=>cela||vid(i)).map(([r,i])=>{const m=i>pred+1?'<tr class="lig-m"><td colspan="4">…</td></tr>':'';pred=i;
  return m+'<tr'+(i===k.nas?' class="lig-my"':'')+'><td>'+r.p+'.</td><td>'+esc(r.t)+'</td><td>'+(B(r)?ptsF(r.b):'–')+'</td><td>'+zm(r)+'</td></tr>'}).join('');
 const na=K.map(q=>q.radky[q.nas]),den=q=>day(q.datum).replace(/ \d{4}$/,'');
 const dalsi=(li||[]).filter(r=>r.date>k.datum).length;
 return '<div class="liga"><h3>'+esc(lg)+' '+esc(y)+(c==='dorost'?', dorost':'')+'</h3><p class="liga-s">Jste <b>'+n.p+'.</b>'+(B(n)?' a máte <b>'+bodu(n.b)+'</b>.':'')+(u.length?' '+u.join(', ')+'.':'')+'</p>'+
  '<p class="mut small">Pořadí '+R.length+' týmů po závodě '+esc(k.nazev)+' '+day(k.datum)+(dalsi?', od té doby '+(dalsi===1?'byl ještě 1 závod':dalsi<5?'byly ještě '+dalsi+' závody':'bylo ještě '+dalsi+' závodů'):'')+'.</p>'+
  '<div class="scroll"><table class="lig-t"><tr><th>#</th><th>Tým</th><th>Body</th><th>Změna</th></tr>'+rad+'</table></div>'+
  (kr?'<div class="row"><button type="button" class="small" data-ligv="'+esc(id)+'">'+(cela?'Ukázat jen začátek':'Ukázat celou tabulku ('+R.length+')')+'</button></div>':'')+
  (K.length>1?(window.Fx?'<h3>Jak se měnilo naše místo</h3>'+Fx.lineChart(K.map(q=>({date:q.datum,name:q.nazev})),[{v:na.map(r=>r.p),c:'#facc15',area:true}],{misto:true,h:200,label:'Naše místo v lize '+lg+' '+y}):'')+
   tbl(['Závod','Přibylo','Celkem','Místo'],K.map((q,i)=>{const a=na[i],b=na[i-1],d=B(a)?i?B(b)?Math.round((a.b-b.b)*100)/100:null:a.b:null;return [esc(q.nazev)+' <span class="mut small nw">'+den(q)+'</span>',d==null?'–':(d>0?'+':'')+ptsF(d),B(a)?ptsF(a.b):'–','<b>'+a.p+'.</b>']})):'')+'</div>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ligv]');if(!b)return;const id=b.dataset.ligv;ligV=ligV.includes(id)?ligV.filter(x=>x!==id):[...ligV,id];const d=$('#dlg');if(d.open&&d.contains(b)){d.close();if(window.Fx)Fx.chart('body')}else render()});
const majiBody=r=>String(r.points??'').trim()!=='';
function ligaTab(list){
 const sk={};for(const r of list.filter(jeLiga))(sk[r.league+'|'+r.date.slice(0,4)+'|'+(r.cat||'muzi')]=sk[r.league+'|'+r.date.slice(0,4)+'|'+(r.cat||'muzi')]||[]).push(r);
 return Object.entries(sk).filter(([k,l])=>ligRec(...k.split('|'))||l.some(r=>majiBody(r)||+r.leagueRank>0)).sort((a,b)=>b[0].split('|')[1]-a[0].split('|')[1]||a[0].localeCompare(b[0],'cs')).map(([k,l])=>{
  const [lg,y,c]=k.split('|');l.sort(byDate);const ofi=ligRec(lg,y,c);if(ofi)return ligaOf(ofi,lg,y,c,l);let s=0;const cel=l.map(r=>s+=pts(r)),por=l.some(r=>+r.leagueRank>0),posl=l.filter(r=>+r.leagueRank>0).pop(),bez=l.filter(r=>!majiBody(r)).length;
  return '<div class="liga"><h3>'+esc(lg)+' '+y+(c==='dorost'?', dorost':'')+'</h3><p class="liga-s"><b>'+ptsF(s)+' b</b> po '+l.length+' '+(l.length===1?'závodě':'závodech')+(posl?', v lize <b>'+posl.leagueRank+'. místo</b>':'')+'</p>'+
   (l.filter(majiBody).length>1?window.Fx?Fx.lineChart(l,[{v:cel,c:'#a78bfa',area:true}],{up:true,jed:' b',h:200,label:'Součet bodů '+lg+' '+y}):'':'')+
   tbl(['Závod','Místo','Body','Celkem',...(por?['V lize']:[])],l.map((r,i)=>['<button type="button" class="fx-link" data-open="'+esc(r.id)+'">'+esc(r.name)+'</button> <span class="mut small nw">'+day(r.date).replace(/ \d{4}$/,'')+'</span>',r.np?'NP':+r.rank>0?r.rank+'.':'–',majiBody(r)?ptsF(pts(r)):'–','<b>'+ptsF(cel[i])+'</b>',...(por?[+r.leagueRank>0?r.leagueRank+'.':'–']:[])]))+
   (bez&&canWrite&&!asVisitor?'<p class="mut small">Bez zapsaných bodů: '+bez+' z '+l.length+'.</p>':'')+'</div>'}).join('');
}
function ligaSec(done){const h=ligaTab(done);return foldSec('Tabulka ligy',h||'<p class="mut">Tady bude pořadí ligy. Po prvním závodě ho vlož v Admin panelu → Závody → Tabulka ligy.</p>',!h)}
function stats(){
 const done=filt(races()).filter(ran),ok=done.filter(counted),labels=ok.map(r=>r.name+' '+day(r.date));
 const np=done.filter(r=>r.np).length,netr=done.filter(r=>!r.np&&r.league==='Netradiční liga').length,valid=done.length-np-netr;
 let off=25;const donut=[[valid,'--green','Platné'],[np,'--red','Neplatné (NP)'],[netr,'--netr','Netradiční']].map(([v,c,l])=>{const p=done.length?v/done.length*100:0,s='<circle r="15.915" cx="21" cy="21" fill="none" style="stroke:var('+c+')" stroke-width="6" stroke-dasharray="'+p+' '+(100-p)+'" stroke-dashoffset="'+off+'"/>';off-=p;return [s,'<span style="--c:var('+c+')"><i></i>'+l+': '+v+'</span>']});
 const sortd=[...ok].sort((a,b)=>time(a)-time(b));
 const side=k=>ok.map(r=>+r[k]),L=side('left'),P=side('right');
 const vs=(t,a,b)=>'<div class="card"><p class="mut small">'+t+'</p><div class="vs"><div><b>'+a+'</b><div class="lp">Levý</div></div><span class="mut">VS</span><div><b>'+b+'</b><div class="lp">Pravý</div></div></div></div>';
 const lSlow=ok.filter(r=>+r.left>+r.right).length,pSlow=ok.filter(r=>+r.right>+r.left).length;
 const inter=done.filter(r=>+r[interKey]>0);
 const SURF=['Beton','Asfalt','Tartan','Kostky','Tráva','Umělá tráva'],surf=SURF.map(s=>[s,...group(done.filter(r=>r.surface===s))]),surfRun=SURF.map(s=>[s,...group(done.filter(r=>r.surfaceRun===s))]);
 const pl=data.tym.map(m=>({m,...playerStats(m,done)}));
 const posts=POSTS.concat('Náběr').map(p=>[p,done.filter(r=>errPosts(r).includes(p)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 const sel=i=>'<select data-cmp="'+i+'" aria-label="Závodník '+(i+1)+'">'+opt([['','Vyberte závodníka'],...data.tym.map(m=>[m.id,m.name])],cmp[i])+'</select>';
 const person=id=>{const p=pl.find(x=>x.m.id===id);return p?'<div class="card"><b>'+esc(p.m.name)+'</b><p>Starty: '+p.starts+'<br>Bedny: '+p.medals+'<br>Vítězství: '+p.wins+'<br>Chyby: '+p.err+'<br>Docházka: '+(p.att??'–')+' %</p></div>':'<div></div>'};
 return '<h1>Hloubková analýza</h1><p class="mut">Sestřiky, mezičasy a osobní karty</p>'+filters(false)+yearNote()+'<div class="foldbar">'+(see('report')?'<button data-report>📄 Výroční zpráva</button>':'')+'<button data-fold="1">Rozbalit vše</button><button data-fold="0">Sbalit vše</button>'+(canWrite&&!asVisitor?'<button data-kdo>👁️ Kdo co vidí</button>':'')+'</div>'+
 stSkup('Časy',[foldSec('🏛️ Síň slávy',(window.Fx&&sortd.length>=3?Fx.podium(sortd.slice(0,3).map(r=>({n:'<b>'+result(r)+'</b>',s:esc(r.name)+'<br>'+day(r.date),open:esc(r.id)}))):'')+(window.Fx&&sortd.length>=3?(sortd.length>3?'<div class="hof">'+tbl(['','Závod','Čas','Datum'],sortd.slice(3,8).map((r,i)=>[(i+4)+'.',esc(r.name),'<b>'+result(r)+' s</b>',day(r.date)]))+'</div>':'')+Fx.what('Tři nejrychlejší útoky podle filtru nahoře stojí na stupních vítězů. Ťukni na stupeň a otevře se závod.'):tbl(['','Čas','Závod'],sortd.slice(0,5).map((r,i)=>[['🥇','🥈','🥉','4.','5.'][i],'<b>'+result(r)+'</b>',esc(r.name)+' <span class="mut">'+day(r.date)+'</span>'])))),
  foldSec('Průběh sezóny',(()=>{const T=tbl(['Měsíc','Závody','Tréninky','Bedny','NP'],[...new Set(filt(data.zavody).filter(ran).map(r=>r.date.slice(0,7)))].sort().map(mm=>{const g=done.filter(r=>r.date.startsWith(mm));return [MONTHS[+mm.slice(5)-1]+' '+mm.slice(0,4),g.length,data.zavody.filter(r=>training(r)&&r.date<=today&&r.date.startsWith(mm)).length,g.filter(r=>+r.rank>=1&&+r.rank<=3).length,g.filter(r=>r.np).length]}));return window.Fx?Fx.seasonChart(ok,T):T})()),
  foldSec('Vývoj časů chronologicky',lines(labels,[{c:'--accent',v:ok.map(time)}])),
  (()=>{const places=[...new Set(ok.map(r=>r.name))].sort((a,b)=>a.localeCompare(b,'cs'));return foldSec('Rekordy tratí',tbl(['Místo','Čas','Datum'],places.map(pl=>{const g=done.filter(r=>r.name===pl),b=ok.filter(r=>r.name===pl).sort((a,b)=>time(a)-time(b))[0];return [b,'<button type="button" class="fx-link" data-open="'+esc(b.id)+'" title="Otevřít detail závodu">'+esc(pl)+' <span aria-hidden="true">›</span></button>'+(g.length>1?' <span class="mut small">· '+g.length+'×</span>':''),'<b>'+result(b)+' s</b>',day(b.date)]}).sort((x,y)=>time(x[0])-time(y[0])).map(x=>x.slice(1)))+'<p class="mut small">Nejlepší platný čas na každém místě (bez netradiční ligy).</p>')})(),
  foldSec('Týmové mezičasy','<div class="tiles tiles4">'+Object.entries(INTER).map(([k,t])=>{const v=done.filter(r=>+r[k]>0).map(r=>+r[k]);return tile({kos:'🧺',voda:'🚒',rozd:'🚰',vystrik:'💦'}[k],t,v.length?fmt(mean(v))+' s':'–',v.length?'<div class="small mut">'+v.length+'× zapsáno · nejlepší '+fmt(Math.min(...v))+'</div>':'')}).join('')+'</div>'+(inter.length?'':(window.Fx?Fx.what('Pro tuhle kategorii nemáme mezičasy. Zkus přepnout na Dorost nebo Obojí.'):''))+'<div class="row" style="margin:10px 0 8px">'+Object.entries(INTER).map(([k,t])=>'<button data-inter="'+k+'" class="'+(k===interKey?'on':'')+'">'+t+'</button>').join('')+'</div>'+lines(inter.map(r=>r.name),[{c:'--gold',v:inter.map(r=>+r[interKey])}])+(window.Fx?'<div class="row fx-split-btn"><button type="button" data-fxsplit>📈 Všechny mezičasy v jednom grafu</button></div>':''),!done.some(r=>Object.keys(INTER).some(k=>+r[k]>0))),
  foldSec('Detailní analýza proudů','<div class="lrhead"><div><span>LEVÝ PROUD</span><b>'+fmt(mean(L))+' s</b><small>pomalejší '+lSlow+'×</small></div><i>VS</i><div><span>PRAVÝ PROUD</span><b>'+fmt(mean(P))+' s</b><small>pomalejší '+pSlow+'×</small></div></div>'+lines(labels,[{c:'--blue',v:L},{c:'--gold',v:P}])+'<div class="legend"><span style="--c:var(--blue)"><i></i>Levý</span><span style="--c:var(--gold)"><i></i>Pravý</span></div><div class="grid2">'+vs('Průměrný čas na terč',fmt(mean(L)),fmt(mean(P)))+vs('Nejrychlejší čas (osobák)',fmt(L.length?Math.min(...L):null),fmt(P.length?Math.min(...P):null))+vs('Kolikrát zdržel',lSlow+'×',pSlow+'×')+vs('Kdo sestřikuje dřív',pSlow+'×',lSlow+'×')+'</div>'),
  foldSec('Analýza povrchů',(()=>{const SI={'Beton':'🛣️','Asfalt':'🛣️','Tartan':'🧱','Kostky':'🧊','Tráva':'🌱','Umělá tráva':'🌿'},tl=(f,t,k)=>{const rs=done.filter(r=>r[f]===k&&counted(r)),a=rs.map(time);return a.length?'<button type="button" class="tile hov" data-fxsurf="'+f+'" data-v="'+esc(k)+'" title="Ukázat závody na tomto povrchu"><i>'+(SI[k]||'📍')+'</i><span>'+esc(k)+'</span><b>'+fmt(mean(a))+' s</b><small>'+a.length+' útoků · nejlepší '+fmt(Math.min(...a))+'</small></button>':''},T=SURF.map(k=>tl('surface','Trať',k)).join(''),R=SURF.map(k=>tl('surfaceRun',  'Náběh',k)).join('');return (T?'<h3>Trať</h3><div class="tiles">'+T+'</div>':'')+(R?'<h3>Náběh</h3><div class="tiles">'+R+'</div>':'')+(window.Fx?Fx.what('Průměrný čas podle povrchu, na kterém stojí základna (trať) a po kterém nabíháme. Ťukni na dlaždici a uvidíš všechny závody na tomto povrchu.'):'')})()),
  foldSec('Souboj světla a tmy',(()=>{const side=(ic,lb,list)=>{const t=list.filter(counted).map(time);return '<div class="card dn"><div class="dn-i">'+ic+'</div><span>'+lb+'</span><b>'+(t.length?fmt(mean(t))+' s':'–')+'</b><small>'+t.length+' útoků'+(t.length?' · nejlepší '+fmt(Math.min(...t)):'')+'</small></div>'},dd=done.filter(r=>night(r)===false),nn=done.filter(r=>night(r)===true),td=dd.filter(counted).map(time),tn=nn.filter(counted).map(time);return '<div class="dngrid">'+side('☀️','VE DNE',dd)+side('🌙','V NOCI',nn)+'</div>'+(td.length&&tn.length&&window.Fx?Fx.what(Math.abs(mean(td)-mean(tn))<0.005?'Ve dne i v noci jsme stejně rychlí.':(mean(tn)<mean(td)?'V noci':'Ve dne')+' jsme v průměru o '+fmt(Math.abs(mean(td)-mean(tn)))+' s rychlejší.'):'')})()),
  foldSec('Srovnání variant',tbl(['Varianta','Starty','Průměr','Nejlepší'],['3B','2B'].map(v=>[v,...group(done.filter(r=>r.variant===v))]).filter(x=>x[1])),!done.some(r=>r.variant))])+
 stSkup('Závody',[foldSec('Podíl útoků',window.Fx?Fx.shareBars(done):'<svg viewBox="0 0 42 42" style="max-width:170px;margin:auto" role="img" aria-label="Podíl útoků">'+donut.map(d=>d[0]).join('')+'</svg><div class="legend">'+donut.map(d=>d[1]).join('')+'</div>'),
  seasons(),
  (window.Doplnky?Doplnky.srovnani():''),
  foldSec('Přehled po ligách',(b=>tbl(['Liga','Nejlepší','Průměr',...(b?['Body']:[])],Object.keys(LEAGUES).filter(l=>!['Trénink','Netradiční liga','Jiné'].includes(l)).map(l=>{const g=done.filter(r=>r.league===l),gr=group(g),np=g.filter(r=>r.np).length;return [l,gr[0],'<span class="badge" style="--c:var('+LEAGUES[l]+')">'+esc(l)+'</span><br><span class="mut small">'+gr[0]+' '+(gr[0]===1?'závod':gr[0]<5?'závody':'závodů')+(np?', '+np+'× NP':'')+'</span>',gr[2],gr[1],(ptsF(g.reduce((a,r)=>a+pts(r),0))==='0'?'–':ptsF(g.reduce((a,r)=>a+pts(r),0)))]}).filter(x=>x[1]).map(x=>x.slice(2,b?6:5))))(done.some(r=>pts(r)>0))),
  ligaSec(done),
  (()=>{const all=done.filter(r=>r.winner||winT(r)!=null),g=all.filter(r=>gap(r)!=null&&gap(r)>0);
 const why=r=>gap(r)==null?(winT(r)==null?'<span class="mut">chybí čas vítěze</span>':r.np?'NP':'<span class="mut">chybí náš čas</span>'):gap(r)<=0?'🥇 vítězství':'<b class="nw">+'+fmt(gap(r))+' s</b>';
 return foldSec('Ztráta na vítěze',all.length?(g.length?'<div class="tiles">'+tile('📏','Průměrná ztráta','+'+fmt(mean(g.map(gap)))+' s')+tile('🎯','Nejtěsněji','+'+fmt(Math.min(...g.map(gap)))+' s')+tile('🧮','Závodů s vítězem',all.length)+'</div>':'')+
 tbl(['Závod','Vítěz','Náš čas','Ztráta'],[...all].reverse().map(r=>[esc(r.name)+' <span class="mut small nw">'+day(r.date)+'</span>',esc(r.winner||'')+(r.winner&&winT(r)!=null?'<br>':'')+(winT(r)!=null?'<b>'+fmt(winT(r))+'</b>':r.winner?'':'–'),result(r),why(r)])):'<p class="mut">Zatím nezapsáno'+(F.c||F.l||F.y?' pro zvolený filtr (kategorie, rok, liga)':'')+'. U závodu vyplňte přes Upravit pole „Vítěz závodu“ a „Čas vítěze“, nebo hromadně v Admin panelu → Závody → Chybějící údaje.</p>',!done.some(r=>r.winner||winT(r)!=null))})()])+
 stSkup('Lidé',[foldSec('Nejčastější zdržení podle postů',(posts.length&&window.Fx?Fx.bars(posts.map(([p,n])=>({l:esc(p),v:n,t:n+'×',c:'#f87171'})))+Fx.what('Kolikrát nás na daném místě útoku něco zdrželo.'):posts.map(([p,n])=>'<p>'+p+': '+n+'×</p><div class="bar"><i style="width:'+n/posts[0][1]*100+'%"></i></div>').join(''))||'<p class="mut">Zatím nezapsáno. Chybu vyplníte u závodu přes Upravit.</p>'),
  foldSec('Kniha hříchů podle jmen',(()=>{const sinners=pl.filter(p=>p.err).sort((a,b)=>b.err-a.err),lastSin=p=>(p.mine||[]).filter(r=>errNotesOf(r).some(([id])=>id===p.m.id)).sort(byDate).pop(),withNote=see('err_popis')&&sinners.some(lastSin);
  return tbl(withNote?['Jméno','Chyby','Poslední hřích']:['Jméno','Chyby'],sinners.map(p=>{const r=lastSin(p);return withNote?[esc(p.m.name),p.err,r?'„'+esc(r.errNotes[p.m.id])+'“ <span class="mut small">'+esc(r.name)+', '+day(r.date)+'</span>':'<span class="mut">–</span>']:[esc(p.m.name),p.err]}))})()),
  foldSec('Karty závodníků a porovnání','<div class="row" style="margin:0">'+sel(0)+sel(1)+'</div><div class="grid2">'+person(cmp[0])+person(cmp[1])+'</div>'),
  foldSec('Největší absentéři',tbl(['Jméno','Absence'],pl.filter(p=>p.att!=null&&!skipAbs(p.m)).sort((a,b)=>b.absent-a.absent).slice(0,5).map(p=>[esc(p.m.name),p.absent]))),
  attendanceSec()])+(!prihlaseny()&&STATS_SECS.some(t=>kdoVidi(secKey(t))==='tym')?'<section class="card"><p><b>Podrobné rozbory vidí jen tým.</b></p><p class="mut small">Členové je uvidí po přihlášení.</p></section>':'');
}
const METRICS={'':'Ručně',starts:'Počet startů',medals:'Umístění na bedně',wins:'Vítězství',night:'Noční závody',km:'Najeté km',clean:'Starty bez zapsané chyby'};
const metric={starts:x=>x.starts,medals:x=>x.medals,wins:x=>x.wins,night:x=>x.mine.filter(r=>night(r)===true).length,km:x=>x.km,clean:x=>x.err?0:x.starts};
// ---------- Další automatické odznaky ----------
const catOf=r=>r.cat||'muzi',medal=r=>+r.rank>=1&&+r.rank<=3;
const streak=(arr,ok)=>{let b=0,c=0;for(const r of arr){c=ok(r)?c+1:0;if(c>b)b=c}return b};
const mineSorted=x=>x.mine.slice().sort(byDate);
function teamBestIds(list){const best={},ids=new Set();for(const r of list.filter(counted)){const c=catOf(r);if(best[c]==null||time(r)<best[c])best[c]=time(r)}for(const r of list.filter(counted))if(time(r)===best[catOf(r)])ids.add(r.id);return ids}
function rocketIds(){const ids=new Set(),best={},n={};for(const r of races().filter(ran).filter(counted)){const c=catOf(r),t=time(r);if(best[c]!=null&&(n[c]||0)>=5&&best[c]-t>0.5)ids.add(r.id);if(best[c]==null||t<best[c])best[c]=t;n[c]=(n[c]||0)+1}return ids}
const proudSide=p=>p==='Levý proud'?'left':p==='Pravý proud'?'right':null;
const firstYear=x=>{const s=parseInt(x.m.since);if(s>1900)return s;const a=races().filter(ran).filter(r=>lineup(r).includes(x.m.id)).map(r=>+r.date.slice(0,4));return a.length?Math.min(...a):null};
const weekendKey=d=>{const t=new Date(d+'T12:00:00'),w=t.getDay();if(w!==5&&w!==6&&w!==0)return null;const sat=new Date(t);sat.setDate(t.getDate()+(w===5?1:w===0?-1:0));return sat.toISOString().slice(0,10)};
Object.assign(METRICS,{
 sub16:'Útoky pod 16 s',sub15:'Útoky pod 15 s',pbmaker:'Útoky s týmovým osobákem',nerves:'Platné pokusy za sebou (bez NP)',rookie:'První sezóna v týmu (1 = ano)',
 aim:'Nejrychlejší proud v týmu (jen proudaři)',sync:'Proudy rozdílem pod 0,1 s',rocket:'Útoky lepší než dosavadní osobák o 0,5 s',fullseason:'Všechny závody sezóny (1 = ano)',
 bday:'Závody v den narozenin',winstreak:'Výhry za sebou',medalstreak:'Bedny za sebou',comeback:'Bedna hned po NP',marathon:'Víkendy se 3 a více závody'});
Object.assign(metric,{
 sub16:x=>x.mine.filter(r=>counted(r)&&time(r)<16).length,
 sub15:x=>x.mine.filter(r=>counted(r)&&time(r)<15).length,
 pbmaker:x=>{const ids=teamBestIds(x.list||[]);return x.mine.filter(r=>ids.has(r.id)).length},
 nerves:x=>streak(mineSorted(x),r=>!r.np),
 rookie:x=>{const f=firstYear(x),ys=[...new Set((x.list||[]).map(r=>+r.date.slice(0,4)))];return f&&ys.length===1&&ys[0]===f&&x.starts?1:0},
 aim:x=>x.mine.filter(r=>{const s=proudSide(postV(r,x.m));if(!s||r.np)return false;const o=s==='left'?'right':'left';return +r[s]>0&&+r[o]>0&&+r[s]<+r[o]}).length,
 sync:x=>x.mine.filter(r=>!r.np&&+r.left>0&&+r.right>0&&Math.abs(+r.left-+r.right)<0.1-1e-9).length,
 rocket:x=>{const ids=rocketIds();return x.mine.filter(r=>ids.has(r.id)).length},
 fullseason:x=>{if(skipAbs(x.m))return 0;const rec=(x.list||[]).filter(r=>lineup(r).length&&catOf(r)===catOf(x.mine[0]||{}));return rec.length>=3&&x.mine.length>0&&rec.every(r=>lineup(r).includes(x.m.id))?1:0},
 bday:x=>{const b=String(x.m.birth||'').slice(5,10);return b?x.mine.filter(r=>r.date.slice(5,10)===b).length:0},
 winstreak:x=>streak(mineSorted(x),r=>+r.rank===1),
 medalstreak:x=>streak(mineSorted(x),medal),
 comeback:x=>{const a=mineSorted(x);let n=0;for(let i=1;i<a.length;i++)if(a[i-1].np&&medal(a[i]))n++;return n},
 marathon:x=>{const c={};for(const r of x.mine){const k=weekendKey(r.date);if(k)c[k]=(c[k]||0)+1}return Object.values(c).filter(v=>v>=3).length}});
const NEW_BADGES=[
 ['b_sub16','⚡','Pod 16 sekund','Byl u útoku rychlejšího než 16 s.','sub16',1,'kariera'],
 ['b_sub15','⚡⚡','Pod 15 sekund','Byl u útoku rychlejšího než 15 s.','sub15',1,'kariera'],
 ['b_pb','🏆','Strůjce osobáku','Běžel v sestavě, která zaběhla týmový osobák sezóny.','pbmaker',1,'sezona'],
 ['b_nerves','🧊','Nervy ze železa','10 platných pokusů za sebou bez NP.','nerves',10,'kariera'],
 ['b_rookie','🆕','Nováček','První sezóna v týmu.','rookie',1,'sezona'],
 ['b_aim','🎯','Přesná muška','Jeho proud byl rychlejší než ten druhý aspoň 5×.','aim',5,'kariera'],
 ['b_sync','⚖️','Dokonalá souhra','Proudy se lišily o méně než 0,1 s.','sync',1,'kariera'],
 ['b_rocket','🚀','Raketový start','Útok lepší než dosavadní týmový osobák o víc než 0,5 s (počítá se od 6. závodu).','rocket',1,'kariera'],
 ['b_full','📅','Celá sezóna','Odběhl všechny závody sezóny.','fullseason',1,'sezona'],
 ['b_100','🔟','Klub stovky','100 startů celkem.','starts',100,'kariera'],
 ['b_bday','🎂','Narozeninový závod','Závodil v den svých narozenin.','bday',1,'kariera'],
 ['b_hattrick','🥇','Zlatý hattrick','3 výhry za sebou.','winstreak',3,'kariera'],
 ['b_train','🔥','Rozjetý vlak','5 beden za sebou.','medalstreak',5,'kariera'],
 ['b_comeback','🆙','Comeback','Po neplatném pokusu hned v dalším závodě bedna.','comeback',1,'kariera'],
 ['b_marathon','🏃','Maratonec','3 závody během jednoho víkendu.','marathon',1,'kariera']];
const missingBadges=()=>NEW_BADGES.filter(([id])=>!data.odznaky.some(b=>b.id===id));
async function addNewBadges(btn){
 btn.disabled=true;const base=Math.max(0,...data.odznaky.map(b=>+b.order||0));let i=0;
 for(const [id,icon,name,desc,met,th,scope] of missingBadges()){i++;try{await db.doc('odznaky/'+id).set({icon,name,desc,metric:met,threshold:String(th),scope,order:String(base+i)})}catch{btn.disabled=false;btn.textContent='Nepovedlo se, zkus znovu';return}}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-tobadges]')){const x=$('#odznaky-sekce');const d=x?.closest('details');if(d)d.open=true;x?.scrollIntoView({behavior:'smooth'})}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-addbadges]');if(b&&canWrite)addNewBadges(b)});
const badgeAt=b=>+b.threshold>0?+b.threshold:1;
function earned(b,m,season,career){
 if(!metric[b.metric])return Array.isArray(m.badges)&&m.badges.includes(b.id);
 return metric[b.metric](b.scope==='sezona'?season:career)>=badgeAt(b);
}
const badges2=()=>[...data.odznaky].sort((a,b)=>(+a.order||99)-(+b.order||99)||String(a.name).localeCompare(String(b.name),'cs'));
const rule=b=>metric[b.metric]?METRICS[b.metric]+': aspoň '+badgeAt(b)+(b.scope==='sezona'?' v sezóně':' za kariéru'):'ručně';
// ---------- Odznaky členů, nové odznaky a žebříček sběratelů ----------
const badgesOn=m=>m.badgesOff!=='vypnuto';
function memberBadges(m){
 if(!badgesOn(m))return [];
 const all=races().filter(ran),year=today.slice(0,4),s=playerStats(m,all.filter(r=>r.date.startsWith(year))),c=playerStats(m,all);
 const years=[...new Set(all.map(r=>r.date.slice(0,4)))].sort(),perYear=years.map(y=>[y,playerStats(m,all.filter(r=>r.date.startsWith(y)))]);
 return badges2().flatMap(b=>b.scope==='sezona'&&metric[b.metric]?perYear.filter(([y,st])=>earned(b,m,st,c)).map(([y])=>({b,y})):earned(b,m,s,c)?[{b,y:''}]:[]);
}
function tipShow(el){let t=$('#tipbox');if(!t){t=document.createElement('div');t.id='tipbox';t.setAttribute('role','tooltip');document.body.append(t)}
 t.textContent=el.dataset.tip;t.hidden=false;const a=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
 t.style.left=Math.max(8,Math.min(innerWidth-w-8,a.left+a.width/2-w/2))+'px';t.style.top=(a.top-h-8<8?a.bottom+8:a.top-h-8)+'px'}
const tipHide=()=>{const t=$('#tipbox');if(t)t.hidden=true};
document.addEventListener('mouseover',e=>{const b=e.target.closest?.('.btip');if(b)tipShow(b)});
let tipTouch=0;document.addEventListener('touchstart',()=>{tipTouch=Date.now()},{passive:true,capture:true});
document.addEventListener('mouseout',e=>{if(e.target.closest?.('.btip')&&Date.now()-tipTouch>1500)tipHide()});
document.addEventListener('focusin',e=>{if(e.target.matches?.('.btip'))tipShow(e.target)});
document.addEventListener('focusout',e=>{if(e.target.matches?.('.btip')&&Date.now()-tipTouch>1500)tipHide()});
document.addEventListener('click',e=>{const b=e.target.closest?.('.btip');if(b){tipShow(b);clearTimeout(tipHide.t);tipHide.t=setTimeout(tipHide,2500)}else tipHide()});
function iconTips(l){const g=new Map();for(const {b,y} of l){const i=b.icon||'🎖️';if(!g.has(i))g.set(i,[]);g.get(i).push(b.name+(y?' '+y:''))}
 return [...g].map(([i,n])=>'<span data-bezikon class="btip" tabindex="0" role="img" aria-label="'+esc(n.join(', '))+'" data-tip="'+esc(n.join(' · '))+'">'+esc(i)+'</span>').join('')}
// Odznaky mají schválně klasické emoji (data-bezikon = js/ikony.js je nevyměňuje).
const badgeLabel=({b,y})=>esc(b.icon||'🎖️')+' '+esc(b.name)+(y?' '+esc(y):'');
const NEWB_DAYS=14;
function recentBadges(){
 const all=races().filter(ran),from=new Date(Date.parse(today)-NEWB_DAYS*864e5).toISOString().slice(0,10),recent=all.filter(r=>r.date>=from&&r.date<=today);
 if(!recent.length)return [];
 const out=[];
 for(const m of data.tym){
  const myRecent=recent.filter(r=>lineup(r).includes(m.id));if(!myRecent.length)continue;
  for(const x of memberBadges(m)){const b=x.b;if(!metric[b.metric])continue;
   const pool=x.y?all.filter(r=>r.date.startsWith(x.y)):all,ok=list=>metric[b.metric](playerStats(m,list))>=badgeAt(b);
   if(ok(pool.filter(r=>r.date<from)))continue;
   const hit=myRecent.find(r=>(!x.y||r.date.startsWith(x.y))&&ok(pool.filter(p=>byDate(p,r)<=0)));
   if(hit)out.push({m,x,r:hit});
  }
 }
 return out.sort((a,b)=>byDate(b.r,a.r));
}
function newBadgesCard(){
 const l=recentBadges();if(!l.length)return '';
 return '<section class="card newb"><h2>🎉 Nové odznaky</h2><ul>'+l.slice(0,8).map(({m,x,r})=>'<li><b>'+esc(m.nick||m.name)+'</b> získal'+(/á$/.test(String(m.name).trim().split(/\s+/).pop())?'a':'')+' <span class="nbb" data-bezikon>'+badgeLabel(x)+'</span> <span class="mut small">· '+esc(r.name)+', '+day(r.date)+'</span></li>').join('')+'</ul>'+(l.length>8?'<p class="mut small">a dalších '+(l.length-8)+' odznaků</p>':'')+(see('tab_tym')?'<p><a href="#tym">Všechny odznaky v Náš Tým →</a></p>':'')+'</section>';
}
function collectors(){
 const rows=data.tym.map(m=>({m,l:memberBadges(m)})).filter(x=>x.l.length).sort((a,b)=>b.l.length-a.l.length||String(a.m.name).localeCompare(String(b.m.name),'cs'));
 if(!rows.length)return '';let rank=0,prev=null;
 return foldSec('🏅 Žebříček sběratelů odznaků',tbl(['#','Jméno a sbírka','Odznaků'],rows.map((x,i)=>{if(x.l.length!==prev){rank=i+1;prev=x.l.length}
  return [rank<=3?['🥇','🥈','🥉'][rank-1]:rank+'.',esc(x.m.name)+(x.m.nick?' <span class="mut small">„'+esc(x.m.nick)+'“</span>':'')+'<div class="nbicons">'+iconTips(x.l)+'</div>','<b>'+x.l.length+'</b>']})));
}
function badgeList(){
 return foldSec('Odznaky','<span id="odznaky-sekce"></span>'+(canWrite?'<div class="row" style="margin:0 0 8px"><button class="pri" data-new="odznaky">+ Nový odznak</button>'+(missingBadges().length?'<button data-addbadges>✨ Přidat '+missingBadges().length+' '+badgeWord(missingBadges().length)+'</button>':'')+'</div>':'')+
 tbl(['','Odznak','Přidává se',''],badges2().map(b=>['<span data-bezikon>'+esc(b.icon||'🎖️')+'</span>','<b>'+esc(b.name)+'</b>'+(b.desc?'<div class="mut small">'+esc(b.desc)+'</div>':''),esc(rule(b)),canWrite?'<button data-badge="'+esc(b.id)+'">Upravit</button>':''])));
}
function team(){
 const season=races().filter(r=>ran(r)),year=liveYear(),yB=Math.max(2027,+today.slice(0,4)),YS=[+year<yB?year:String(yB-1),String(yB)];
 const card=m=>{
  const s=playerStats(m,season.filter(r=>r.date.startsWith(year))),c=playerStats(m,season),cols=[...YS.map(y=>({...playerStats(m,season.filter(r=>r.date.startsWith(y))),y})),{...c,y:''}];
  const age=m.birth?Math.floor((new Date(today)-new Date(m.birth))/31557600000):null;
  const years=[...new Set(season.map(r=>r.date.slice(0,4)))].sort(),perYear=years.map(y=>[y,playerStats(m,season.filter(r=>r.date.startsWith(y)))]);
  const badges=memberBadges(m).map(badgeLabel);
  const insta=/^https:\/\//.test(m.instagram||'')?'<a href="'+esc(m.instagram)+'" target="_blank" rel="noopener">Instagram</a>':'';
  return '<article class="card" id="clen-'+esc(m.id)+'"><h2>'+(isImg(m.photo)&&see('tm_fotky')?'<img data-zoom="'+esc(m.id)+'" role="button" tabindex="0" title="Zvětšit fotku" '+foto(m.photo,'',[256])+' alt="Fotka: '+esc(m.name)+'" style="cursor:zoom-in;width:44px;height:44px;object-fit:cover;border-radius:50%;vertical-align:middle;margin-right:8px">':'👨‍🚒 ')+esc(m.name)+(m.nick?' <span class="mut">„'+esc(m.nick)+'“</span>':'')+'</h2><p><span class="badge" style="--c:var(--blue)">'+esc(m.role||'Bez postu')+'</span> '+(age!=null&&see('tm_vek')?age+' let':'')+'</p>'+
  (see('tm_osobni')?'<p class="small mut">'+[m.status,m.drink&&'🍺 '+m.drink,m.power&&'⚡ '+m.power].filter(Boolean).map(esc).join(' · ')+'</p>':'')+(see('tm_bio')?(m.bio?'<p>'+esc(m.bio)+'</p>':'')+insta:'')+
  (!see('tm_tabulka')?'':tbl(['',...YS,'Kariéra'],[['Starty',x=>x.starts],['Bedny',x=>x.medals],['Winrate',x=>x.starts?Math.round(x.wins/x.starts*100)+' %':'–'],['Docházka závody',x=>x.att==null?'–':x.att+' %'],['Chyběl',x=>x.att==null?'–':x.absent+'×'],['🔥 Impact',x=>window.Fx?Fx.impactHtml(x):'–'],['Docházka tréninky',x=>{const t=trainAtt(x);return t==null?'–':t.pct+' % <span class="mut small">('+t.n+'/'+t.of+')</span>'}],['Tréninky chyběl',x=>{const t=trainAtt(x);return t==null?'–':(t.of-t.n)+'×'}],['Chyby',x=>x.err],['Km',x=>x.km]].map(([n,f])=>[n,...cols.map(f)])))+
  (()=>{const po=see('tm_postup')?badgeProgress(m):'',od=!see('tm_odznaky')?'':!badgesOn(m)?'<p class="small mut">Odznaky má vypnuté.</p>':badges.length?'<div class="badges" data-bezikon>'+badges.map(b=>'<span>'+b+'</span>').join('')+'</div>':'<p class="small mut">Zatím bez odznaků.</p>';
   return badgesOn(m)&&(od||po)?'<details class="fx-all odz"><summary>'+(od?'Odznaky ('+badges.length+')'+(po?' a cesta k dalším':''):'Na cestě k odznakům')+'</summary>'+od+po+'</details>':od+po})()+
  '<div class="row">'+(window.Fun?Fun.memberExtra(m):'')+'<button class="small" data-share="clen-'+esc(m.id)+'" data-title="'+esc(m.name)+'">🔗 Sdílet</button>'+(canWrite?'<button data-member="'+esc(m.id)+'">✏️ Upravit</button>':'')+'</div></article>';
 };
 const isReserve=zalozni;
 const postIdx=m=>{const i=POSTS.indexOf(m.role);return i<0?99:i},byPost=(a,b)=>postIdx(a)-postIdx(b)||String(a.name).localeCompare(String(b.name),'cs');
 const main=data.tym.filter(m=>!isReserve(m)).sort(byPost),res=data.tym.filter(isReserve).sort(byPost),cards=data.tym.length;
 return '<h1>Náš tým</h1><p class="mut">Karty závodníků, síň slávy a analýza výkonu</p>'+(window.Fx&&see('tm_tabulka')?Fx.teamTop():'')+(canWrite?'<div class="row"><button class="pri" data-new="tym">+ Nový člen</button>'+(missingBadges().length?'<button data-addbadges>✨ Přidat '+missingBadges().length+' '+badgeWord(missingBadges().length)+'</button>':'')+'<button data-tobadges>🎖️ Odznaky ↓</button></div>':'')+
 (cards?'<h2 style="margin-top:20px">Aktuální sestava ('+main.length+')</h2>'+(main.length?'<div class="grid2">'+main.map(card).join('')+'</div>':'<p class="mut">Nikdo.</p>')+(see('tm_zalozni')?'<h2 style="margin-top:24px">Záložní sestava ('+res.length+')'+hidTag('tm_zalozni')+'</h2>'+(res.length?'<div class="grid2">'+res.map(card).join('')+'</div>':'<p class="mut">Zatím nikdo. Člena sem přesunete přes ✏️ Upravit → Sestava.</p>'):''):'<section class="card"><p>Zatím tu nikdo není.</p><p class="mut">Přidejte členy tlačítkem „+ Nový člen“. Statistiky se jim začnou počítat, jakmile je u závodů zaškrtnete v sestavě.</p></section>')+(see('tm_sberatele')?collectors():'')+(see('tm_prehled')?badgeList():'');
}
const GALLERY=[['title','Popisek','text'],['date','Datum','date'],['photo','Fotka','photo'],['url','Nebo odkaz (Instagram, YouTube…)','url']];
let galN=12;
const galItems=()=>[...data.galerie.map(g=>({...g,kind:'g'})),...(see('gal_videa')?data.zavody.filter(r=>videoInfo(r.video)).map(r=>({id:r.id,title:r.name,date:r.date,url:r.video,kind:'v'})):[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
function galCard(g){
 const link=webLink(g.url),yt=/youtu/.test(link),ig=/instagram/.test(link),vi=videoInfo(g.url),hraje=!isImg(g.photo)&&vi&&vi.t!=='odkaz';
 return '<article class="card" style="margin:0">'+(isImg(g.photo)?'<button class="gfoto" data-foto="'+esc(g.id)+'" aria-label="Zvětšit fotku'+(g.title?': '+esc(g.title):'')+'"><img '+foto(g.photo,'(min-width:620px) 300px, 92vw')+' alt="'+esc(g.title)+'"></button>':hraje?'<button class="gfoto vid-g" data-vidg="'+esc(g.id)+'" aria-label="Přehrát video'+(g.title?': '+esc(g.title):'')+'">'+(vi.img?'<img src="'+esc(vi.img)+'" alt="" loading="lazy">':'')+HRAJ+'</button>':'<div class="gfoto">'+(yt?'▶️':ig?'📷':g.kind==='v'?'▶️':'🔗')+'</div>')+
 '<p><b>'+esc(g.title||'Bez popisku')+'</b><br><span class="mut small">'+day(g.date)+(g.kind==='v'?' · video ze závodu':'')+(g.autor&&data.tym.some(m=>m.id===g.autor)?' · foto '+esc(data.tym.find(m=>m.id===g.autor).name):'')+'</span></p><div class="row" style="margin-top:6px">'+(link&&!hraje?'<a href="'+esc(link)+'" target="_blank" rel="noopener">'+(yt?'Přehrát na YouTube':ig?'Otevřít na Instagramu':'Otevřít odkaz')+'</a>':'')+(canWrite&&g.kind==='g'?'<button data-gal="'+esc(g.id)+'">Upravit</button>':'')+'</div></article>';
}
const galMore=n=>n>0?'<button data-galmore>Načíst další fotky ('+n+')</button>':'';
function gallery(){
 const items=galItems();queueMicrotask(galWatch);
 return '<h1>Galerie</h1><p class="mut">Fotky a videa ze závodů</p>'+(canWrite?'<div class="row"><button class="pri" data-new="galerie">+ Přidat fotku nebo odkaz</button></div>':'')+(window.Clenove?Clenove.fotky():'')+
 (items.length?'<div class="ggrid">'+items.slice(0,galN).map(galCard).join('')+'</div><div class="gmore">'+galMore(items.length-galN)+'</div>':'<section class="card"><p>Zatím tu nic není.</p><p class="mut">Přidejte fotku nebo odkaz na příspěvek tlačítkem nahoře. Videa, která zapíšete u závodů, se tu ukážou samy.</p></section>');
}
// další dávka se přidá, až když k ní člověk doscrolluje
let galIO=null;
function galWatch(){const b=$('[data-galmore]');if(galIO)galIO.disconnect();if(!b||!('IntersectionObserver' in window))return;galIO=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))galNext()},{rootMargin:'300px'});galIO.observe(b)}
function galNext(){const g=$('.ggrid'),m=$('.gmore');if(!g||!m)return;const items=galItems();g.insertAdjacentHTML('beforeend',items.slice(galN,galN+12).map(galCard).join(''));galN+=12;m.innerHTML=galMore(items.length-galN);galWatch()}
function galOpen(id){
 const l=galItems().filter(g=>isImg(g.photo)),i=l.findIndex(g=>g.id===id),g=l[i];if(!g)return;
 $('#dlg').innerHTML='<div class="lb"><img '+foto(g.photo,'92vw',[828,1080])+' alt="'+esc(g.title)+'"></div><p style="margin:8px 0 0"><b>'+esc(g.title||'Bez popisku')+'</b> <span class="mut small">'+day(g.date)+'</span></p><div class="row">'+(l.length>1?'<button data-foto="'+esc(l[(i-1+l.length)%l.length].id)+'" aria-label="Předchozí fotka">←</button><span class="mut small">'+(i+1)+' / '+l.length+'</span><button data-foto="'+esc(l[(i+1)%l.length].id)+'" aria-label="Další fotka">→</button>':'')+'<button data-close style="margin-left:auto">Zavřít</button></div>';
 if(!$('#dlg').open)$('#dlg').showModal();
}
document.addEventListener('click',e=>{const f=e.target.closest('[data-foto]');if(f)galOpen(f.dataset.foto);else if(e.target.closest('[data-galmore]'))galNext()});
// ---------- Aktuality ----------
const NEWS=[['title','Nadpis','text'],['date','Datum','date'],['text','Text (prázdný řádek = nový odstavec)','textarea'],['photo','Fotka (nepovinné)','photo'],['url','Odkaz (nepovinné, např. Instagram)','url']];
const newsSorted=()=>data.aktuality.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id)));
function newsCard(n,short){
 const link=webLink(n.url),txt=String(n.text||''),cut=short&&txt.length>220?txt.slice(0,220).replace(/\s+\S*$/,'')+'…':txt;
 return '<article class="card news"'+(short?'':' id="aktualita-'+esc(n.id)+'"')+'>'+(isImg(n.photo)?'<img '+foto(n.photo,'(min-width:760px) 400px, 92vw')+' alt="'+esc(n.title)+'">':'')+'<div><span class="mut small">'+day(n.date)+'</span><h2 style="margin:2px 0 8px">'+esc(n.title)+'</h2>'+aboutHtml(cut)+
 '<div class="row" style="margin-top:4px">'+(short&&see('tab_aktuality')?'<a href="#aktuality">Všechny aktuality →</a>':'')+(link?'<a href="'+esc(link)+'" target="_blank" rel="noopener">Otevřít odkaz</a>':'')+(!short?'<button class="small" data-share="aktualita-'+esc(n.id)+'" data-title="'+esc(n.title)+'">🔗 Sdílet</button>':'')+(canWrite&&!short?'<button data-news="'+esc(n.id)+'">Upravit</button>':'')+'</div></div></article>';
}
function news(){
 const man=newsSorted(),auto=see('autonews')?autoNews():[];
 const l=[...(newsF==='vysledky'?[]:man),...(newsF==='nase'?[]:auto)].sort((a,b)=>String(b.date).localeCompare(String(a.date))||(a.auto?1:0)-(b.auto?1:0)).slice(0,newsLimit);
 const total=(newsF==='vysledky'?0:man.length)+(newsF==='nase'?0:auto.length);
 return '<h1>Aktuality</h1><p class="mut">Co je u nás nového</p>'+(canWrite?'<div class="row"><button class="pri" data-new="aktuality">+ Přidat aktualitu</button></div>':'')+
 (auto.length?'<div class="row" role="group" aria-label="Filtr aktualit">'+[['','Vše'],['nase','Naše zprávy'],['vysledky','Výsledky závodů']].map(([k,t])=>'<button data-newsf="'+k+'" class="'+(newsF===k?'on':'')+'">'+t+'</button>').join('')+'</div>':'')+
 (l.length?l.map(n=>n.auto?autoCard(n):newsCard(n,false)).join('')+(total>l.length?'<button data-newsmore>Zobrazit starší</button>':''):'<section class="card"><p>Zatím tu nejsou žádné aktuality.</p>'+(canWrite?'<p class="mut">Přidejte první tlačítkem nahoře, třeba o zimní přípravě.</p>':'')+'</section>');
}
let newsLimit=15;
document.addEventListener('click',e=>{if(e.target.closest('[data-newsmore]')){newsLimit+=15;render()}});
// ---------- Partneři ----------
const PARTNER=[['name','Název','text'],['typ','Druh',['Sponzor','Partner','Podpora z dotací']],['popis','Čím nám pomáhá (nepovinné)'],['url','Web (nepovinné, např. www.krasna.cz)'],['logo','Logo (nepovinné)','photo'],['order','Pořadí (číslo)','number']];
const P_DEF=[
 {id:'obec',name:'Obec Krásná',typ:'Sponzor',order:1},
 {id:'farma',name:'Farma Krásná s.r.o.',typ:'Sponzor',order:2},
 {id:'casal',name:'Casal Kovo s.r.o.',typ:'Sponzor',url:'https://www.casal.cz',order:3},
 {id:'saft',name:'Saft Ferak a.s.',typ:'Sponzor',url:'https://www.saft-ferak.cz/cz',order:4},
 {id:'msk',name:'Moravskoslezský kraj',typ:'Podpora z dotací',popis:'Sportovní stroj, hadice, dresy, přilby a vybavení pro mládež',url:'https://www.msk.cz',order:5},
 {id:'nsa',name:'Národní sportovní agentura',typ:'Podpora z dotací',popis:'Program Můj klub: vybavení, soustředění mládeže a strava na soutěžích',url:'https://www.agenturasport.cz',order:6},
 {id:'posta',name:'Nadace České pošty',typ:'Podpora z dotací',popis:'Grant Pošťáci srdcem: vybavení pro mladé hasiče',order:7},
 {id:'mas',name:'MAS Pobeskydí, z. s.',typ:'Podpora z dotací',order:8}];
const LOGOS={"obec": "obrazky/loga/obec.webp", "farma": "obrazky/loga/farma.webp", "casal": "obrazky/loga/casal.webp", "saft": "obrazky/loga/saft.webp", "msk": "obrazky/loga/msk.webp", "nsa": "obrazky/loga/nsa.webp", "posta": "obrazky/loga/posta.webp", "mas": "obrazky/loga/mas.webp"},logoSrc=p=>isImg(p.logo)?p.logo:LOGOS[p.id]&&!p.logoOff?LOGOS[p.id]:'';
const partners=()=>(data.partneri.length?data.partneri:P_DEF).slice().sort((a,b)=>(+a.order||99)-(+b.order||99)||String(a.name).localeCompare(String(b.name),'cs'));
const initials=n=>String(n||'?').replace(/(s\.r\.o\.|a\.s\.|z\. ?s\.|,)/g,'').split(/\s+/).filter(w=>w.length>2).slice(0,3).map(w=>w[0].toUpperCase()).join('')||String(n||'?')[0];
function partnerCard(p){
 const link=webLink(p.url);
 const inner='<div class="plogo">'+(logoSrc(p)?'<img src="'+esc(logoSrc(p))+'" alt="Logo '+esc(p.name)+'" loading="lazy">':'<span>'+esc(initials(p.name))+'</span>')+'</div><b>'+esc(p.name)+'</b>'+(p.popis?'<span class="mut small">'+esc(p.popis)+'</span>':'')+(link?'<span class="small" style="color:var(--accent)">Navštívit web →</span>':'');
 return '<div class="card partner">'+(link?'<a href="'+esc(link)+'" target="_blank" rel="noopener">'+inner+'</a>':'<div>'+inner+'</div>')+(canWrite?'<button class="small" data-partner="'+esc(p.id)+'">Upravit</button>':'')+'</div>';
}
function partneri(){
 const l=partners(),groups=['Sponzor','Partner','Podpora z dotací'];
 return '<h1>Partneři a sponzoři</h1><p class="mut">Bez nich bychom nejezdili. Děkujeme! 💛</p>'+(canWrite?'<div class="row"><button class="pri" data-new="partneri">+ Přidat partnera</button></div>':'')+
 groups.filter(g=>g!=='Podpora z dotací'||see('par_dotace')).map(g=>{const x=l.filter(p=>(p.typ||'Sponzor')===g);return x.length?'<h2 style="margin-top:20px">'+(g==='Sponzor'?'Sponzoři':g==='Partner'?'Partneři':'Podpořili nás z dotací a grantů')+'</h2><div class="pgrid">'+x.map(partnerCard).join('')+'</div>':''}).join('')+
 (see('par_vyzva')?'<section class="card" style="border:2px solid var(--accent)"><h2>🤝 Chcete nás podpořit?'+hidTag('par_vyzva')+'</h2><p>Rádi vaše logo ukážeme tady na webu i na Instagramu. Ozvěte se nám, kontakt najdete na stránce <a href="#onas">O nás</a>.</p></section>':'');
}
async function seedPartners(){if(data.partneri.length)return;for(const p of P_DEF){const {id,...o}=p;await db.doc('partneri/'+id).set(o)}}
// ---------- Tipovačka ----------
let tipRace=null,tipsOk=true,tipMsg='';
const tipsFor=id=>data.tipy.filter(t=>t.zavod===id).sort((a,b)=>+a.cas-+b.cas);
const openTipRaces=()=>races().filter(r=>!ran(r)&&r.date>=today&&(Date.parse(r.date)-Date.parse(today))/864e5<=7);
function tipRank(r){const t=time(r);if(t==null)return [];return tipsFor(r.id).map(x=>({...x,diff:Math.abs(+x.cas-t)})).sort((a,b)=>a.diff-b.diff||String(a.created_at).localeCompare(String(b.created_at)))}
function tipBoard(y){
 const m={};
 for(const r of races().filter(r=>ran(r)&&r.date.startsWith(y)))tipRank(r).forEach((x,i)=>{const k=String(x.jmeno).trim().toLowerCase(),o=m[k]||(m[k]={name:x.jmeno,pts:0,n:0,wins:0});o.pts+=i<3?3-i:0;o.wins+=i===0?1:0});
 for(const t of data.tipy){const r=data.zavody.find(z=>z.id===t.zavod);if(!r||!ran(r)||!r.date.startsWith(y))continue;const k=String(t.jmeno).trim().toLowerCase(),o=m[k]||(m[k]={name:t.jmeno,pts:0,n:0,wins:0});o.n++}
 return Object.values(m).sort((a,b)=>b.pts-a.pts||b.wins-a.wins||a.name.localeCompare(b.name,'cs'));
}
function tipovacka(){
 const open=openTipRaces();if(!open.some(r=>r.id===tipRace))tipRace=open[0]?.id||null;
 const r=open.find(x=>x.id===tipRace),y=seasonYear(),board=tipBoard(y),past=races().filter(x=>ran(x)&&tipsFor(x.id).length).reverse().slice(0,8);
 let name='';try{name=localStorage.getItem('tipJmeno')||''}catch{}
 const del=t=>canWrite?' <button class="small" data-tipedit="'+esc(t.id)+'" aria-label="Upravit tip">✏️</button> <button class="small" data-tipdel="'+esc(t.id)+'" aria-label="Smazat tip">✕</button>':'';
 if(!tipsOk)return '<h1>Tipovačka</h1><section class="card"><p>Tipovačka se teprve připravuje. Brzy tu bude!</p>'+(canWrite?'<p class="mut small">Pro správce: v Supabase ještě chybí tabulka tipy. Spusťte soubor novinky.sql v SQL Editoru.</p>':'')+'</section>';
 return '<h1>Tipovačka</h1><p class="mut">Tipni si čas našeho útoku. Kdo je nejblíž, bere 3 body, druhý 2 body a třetí 1 bod.</p>'+
 (r?'<section class="card" style="border:2px solid var(--accent)"><h2>🎯 Tipni si čas</h2>'+
  (open.length>1?'<label>Závod<select data-tipr>'+opt(open.map(x=>[x.id,day(x.date)+' · '+x.name+(x.cat==='dorost'?' (dorost)':'')]),r.id)+'</select></label>':'<p><b>'+esc(r.name)+'</b><br><span class="mut small">'+day(r.date)+' · '+esc(leagueLabel(r)||'Pohárová soutěž')+(r.cat==='dorost'?' · dorost':'')+'</span></p>')+
  '<form id="tipf" class="tipf"><label>Tvoje jméno nebo přezdívka<input name="jmeno" maxlength="30" required autocomplete="nickname" value="'+esc(name)+'"></label><label>Čas v sekundách<input name="cas" inputmode="decimal" required placeholder="např. 17,45"></label><button class="pri">Odeslat tip</button></form>'+
  '<p id="tipmsg" role="status" class="small">'+esc(tipMsg)+'</p>'+(window.Fun?Fun.tipShare(r):'')+'<p class="mut small">Tipovat jde do dne závodu. Na jeden závod má každé jméno jen jeden tip. Do tipovačky se počítá čas, který se zapíše jako náš výsledek.</p>'+
  (!see('tip_tipy')?'':'<h3>Tipy na tenhle závod ('+tipsFor(r.id).length+')'+hidTag('tip_tipy')+'</h3>'+(tipsFor(r.id).length?'<div class="badges">'+tipsFor(r.id).map(t=>'<span>'+esc(t.jmeno)+' · <b>'+fmt(t.cas)+'</b>'+del(t)+'</span>').join('')+'</div>':'<p class="mut">Zatím nikdo netipoval. Buď první!</p>'))+'</section>'
 :'<section class="card"><h2>🎯 Teď se netipuje</h2><p>Tipování se otevře týden před dalším závodem. Pak se tu i na Dashboardu objeví výzva k tipu.</p></section>')+
 (see('tip_poradi')?section('🏆 Nejlepší tipéři '+esc(y)+hidTag('tip_poradi'),board.length?tbl(['#','Jméno','Body','Výhry','Tipů'],board.slice(0,20).map((b,i)=>[(i<3?['🥇','🥈','🥉'][i]:i+1+'.'),esc(b.name),'<b>'+b.pts+'</b>',b.wins,b.n])):'<p class="mut">Až proběhne první závod s tipy, objeví se tu pořadí.</p>'):'')+
 (past.length&&see('tip_vysledky')?section('Vyhodnocené závody'+hidTag('tip_vysledky'),past.map(x=>{const rk=tipRank(x);return '<div style="margin-bottom:14px"><b>'+esc(x.name)+'</b> <span class="mut small">'+day(x.date)+' · náš čas '+result(x)+'</span><br>'+
  (rk.length?'<div class="badges">'+rk.slice(0,5).map((t,i)=>'<span>'+(i<3?['🥇','🥈','🥉'][i]+' ':'')+esc(t.jmeno)+' · '+fmt(t.cas)+' <small class="mut">('+(t.diff<0.005?'přesně!':'±'+fmt(t.diff))+')</small>'+del(t)+'</span>').join('')+'</div>':'<span class="mut small">'+(x.np?'Neplatný pokus, tentokrát nikdo nebodoval.':'Bez platného času se nebodovalo.')+'</span>')+'</div>'}).join('')):'');
}
async function loadTips(){
 if(!sb)return;const {data:rows,error}=await sb.from('tipy').select('id,zavod,jmeno,cas,created_at');
 if(error){tipsOk=false}else{tipsOk=true;data.tipy=rows||[]}render();
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='tipf')return;e.preventDefault();
 const f=e.target,btn=f.querySelector('.pri'),jmeno=f.jmeno.value.trim().replace(/\s+/g,' '),cas=parseFloat(f.cas.value.replace(',','.')),msg=t=>{tipMsg=t;$('#tipmsg').textContent=t};
 if(jmeno.length<2)return msg('Napiš jméno aspoň o 2 písmenech.');
 if(!(cas>=10&&cas<=99))return msg('Čas napiš v sekundách, mezi 10 a 99, třeba 17,45.');
 if(!sb)return msg('Tipovačka teď nejde uložit. Zkus to později.');
 btn.disabled=true;try{localStorage.setItem('tipJmeno',jmeno)}catch{}
 const {error}=await sb.from('tipy').insert({zavod:tipRace,jmeno,cas:Math.round(cas*100)/100});
 btn.disabled=false;
 if(error)return msg(error.code==='23505'?'Jméno „'+jmeno+'“ už na tenhle závod tipovalo. Zkus jinou přezdívku.':'Tip se nepodařilo uložit. Tipování na tenhle závod je možná už uzavřené.');
 tipMsg='Tip '+fmt(cas)+' s uložen. Drž nám palce! 🤞';await loadTips();
});
document.addEventListener('change',e=>{if(e.target.matches('[data-tipr]')){tipRace=e.target.value;tipMsg='';render()}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-tipdel]');if(!b||!canWrite)return;
 if(armed!=='tip'+b.dataset.tipdel){armed='tip'+b.dataset.tipdel;b.textContent='Smazat?';return}
 const {error}=await sb.from('tipy').delete().eq('id',b.dataset.tipdel);armed=false;if(!error)loadTips()});
// Správce může opravit jméno a čas v tipu
document.addEventListener('click',e=>{const b=e.target.closest('[data-tipedit]');if(!b||!canWrite)return;
 const t=(data.tipy||[]).find(x=>String(x.id)===b.dataset.tipedit);if(!t)return;const r=data.zavody.find(x=>x.id===t.zavod);armed=false;
 $('#dlg').innerHTML='<h2>✏️ Upravit tip</h2>'+(r?'<p class="mut">'+esc(r.name)+' · '+day(r.date)+'</p>':'')+'<form id="tef"><label>Jméno<input name="jmeno" maxlength="30" required value="'+esc(t.jmeno)+'"></label><label>Čas (s)<input name="cas" inputmode="decimal" required value="'+esc(String(t.cas).replace('.',','))+'"></label><p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit</button><button type="button" data-close>Zavřít</button></div></form>';
 if(!$('#dlg').open)$('#dlg').showModal();
 $('#tef').onsubmit=async ev=>{ev.preventDefault();const f=ev.target,btn=f.querySelector('.pri'),jmeno=f.jmeno.value.replace(/\s+/g,' ').trim(),cas=Math.round(parseFloat(f.cas.value.replace(',','.'))*100)/100;
  if(jmeno.length<2)return $('#err').textContent='Jméno musí mít aspoň 2 znaky.';
  if(!(cas>=10&&cas<=99))return $('#err').textContent='Čas musí být mezi 10 a 99 sekundami, třeba 16,50.';
  btn.disabled=true;try{const {data:rows,error}=await sb.from('tipy').update({jmeno,cas}).eq('id',t.id).select('id');if(error)throw error;if(!rows||!rows.length)throw 0;$('#dlg').close();loadTips()}
  catch(er){btn.disabled=false;$('#err').textContent=er&&er.code==='23505'?'Tohle jméno už na tenhle závod tipovalo.':'Uložení se nepovedlo. Zkus to znovu.'}};
});
// Ve formuláři závodu: u zaškrtnutého chybujícího se ukáže pole „Co udělal“
document.addEventListener('change',e=>{const c=e.target;if(!c.matches?.('#f input[name=errWho]'))return;const l=document.querySelector('#f [data-errnote="'+CSS.escape(c.value)+'"]');if(l)l.hidden=!c.checked});
// ---------- Počasí na závod (Open-Meteo, bez klíče) ----------
const wx={};
const WMO=c=>c==null?['❔','']:c===0?['☀️','jasno']:c<=2?['🌤️','polojasno']:c===3?['☁️','zataženo']:c<=48?['🌫️','mlha']:c<=57?['🌦️','mrholení']:c<=67?['🌧️','déšť']:c<=77?['🌨️','sníh']:c<=82?['🌦️','přeháňky']:c<=86?['🌨️','sněhové přeháňky']:['⛈️','bouřky'];
async function loadWx(r){
 if(wx[r.id])return;const d=Math.round((new Date(r.date)-new Date(today))/864e5);if(d<0||d>15)return;
 wx[r.id]='loading';let c=coordsOf(r);
 if(!c){try{await geocodeMissing([r.name])}catch{}c=coordsOf(r)}
 if(!c){wx[r.id]='none';return}
 try{const u='https://api.open-meteo.com/v1/forecast?latitude='+c[0]+'&longitude='+c[1]+'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Europe%2FPrague&start_date='+r.date+'&end_date='+r.date;
  const j=await (await fetch(u)).json(),y=j.daily;
  wx[r.id]=y?{code:y.weather_code[0],max:y.temperature_2m_max[0],min:y.temperature_2m_min[0],rain:y.precipitation_probability_max[0],wind:y.wind_speed_10m_max[0]}:'none';
 }catch{wx[r.id]='none'}
 render();if($('#dlg').open&&document.querySelector('#dlg h2[data-detail]')?.dataset.detail===r.id)openDetail(r.id);
}
function wxLine(r){
 const w=wx[r.id];if(!w||typeof w!=='object')return '';const [i,t]=WMO(w.code),n=v=>v==null?'–':Math.round(v);
 return '<div class="wx" title="Předpověď počasí v místě závodu"><span class="wxi">'+i+'</span><span><b>'+n(w.max)+'° / '+n(w.min)+'°</b> '+t+'<br><span class="mut small">déšť '+n(w.rain)+' % · vítr '+n(w.wind)+' km/h</span></span></div>';
}
// ---------- Odkazy na konkrétní věc ----------
const deepKey=()=>location.hash.slice(1);
function deep(){
 const h=deepKey();
 if(h.startsWith('zavod-')){const id=h.slice(6);if(data.zavody.some(r=>r.id===id)){openDetail(id);return true}return false}
 if(/^(clen|aktualita)-/.test(h)){const el=document.getElementById(h);if(!el)return false;const oz=el.querySelector('details.odz');if(oz)oz.open=true;el.scrollIntoView({block:'start',behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');return true}
 return false;
}
async function shareLink(key,title,b){
 const url=location.origin+location.pathname+'#'+key;
 if(navigator.share){try{await navigator.share({title:title+' · SDH Krásná',url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);const t=window.Ikony?Ikony.text(b):b.textContent;b.textContent='✓ Odkaz zkopírován';setTimeout(()=>{b.textContent=t},2000)}
 catch{prompt('Zkopírujte odkaz:',url)}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-share]');if(!b||!b.dataset.share)return;e.stopPropagation();shareLink(b.dataset.share,b.dataset.title||'',b)});
// ---------- Rychlé zapsání výsledku ----------
const resultRaces=()=>data.zavody.filter(r=>!training(r)&&r.date<=today&&r.date>=new Date(Date.parse(today)-2*864e5).toISOString().slice(0,10)&&(r.date===today||!ran(r))).sort(byDate);
function resultCard(){
 if(!canWrite)return '';const l=resultRaces();if(!l.length)return '';
 return '<section class="card qres"><h2>📝 Zapsat výsledek</h2><p class="mut small">Rovnou ze závodiště, stačí proudy a umístění.</p><div class="row">'+l.map(r=>'<button class="pri" data-result="'+esc(r.id)+'">'+esc(r.name)+(ran(r)?' · '+result(r):'')+'</button>').join('')+'</div></section>';
}
function openResult(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;armed=false;const v=x=>x==null||x===''?'':String(x).replace('.',',');
 $('#dlg').innerHTML='<h2>'+esc(r.name)+'</h2><p class="mut">'+day(r.date)+(r.cat==='dorost'?' · dorost':'')+'</p><form id="rf" class="rf">'+
 '<label>⬅️ Levý proud<input name="left" inputmode="decimal" autocomplete="off" placeholder="např. 16,85" value="'+esc(v(r.left))+'"></label>'+
 '<label>➡️ Pravý proud<input name="right" inputmode="decimal" autocomplete="off" placeholder="např. 17,02" value="'+esc(v(r.right))+'"></label>'+
 '<label class="npl"><input type="checkbox" name="np"'+(r.np?' checked':'')+'> Neplatný pokus (NP)</label>'+'<label class="full" id="npwhy"'+(r.np?'':' hidden')+'>❌ Důvod NP<input name="errText" maxlength="200" autocomplete="off" placeholder="např. levý proud nedostřikl, rozpojená spojka" value="'+esc(r.errText||'')+'"></label>'+
 '<label>🏅 Umístění<input name="rank" inputmode="numeric" placeholder="např. 3" value="'+esc(r.rank||'')+'"></label>'+
 '<label>🎯 Body (nepovinné)<input name="points" inputmode="decimal" value="'+esc(v(r.points))+'"></label>'+(r.league&&r.league!=='Pohárová soutěž'&&r.league!=='Trénink'?'<label>🏆 Ligové umístění (nepovinné)<input name="leagueRank" inputmode="numeric" value="'+esc(v(r.leagueRank))+'"></label>':'')+
 '<p class="mut small full">Výsledný čas je ten pomalejší z proudů, dopočítá se sám.</p>'+
 '<div class="row full"><button class="pri">Uložit výsledek</button><button type="button" data-close>Zrušit</button></div><p id="err" role="alert" class="full"></p></form>';
 if(!$('#dlg').open)$('#dlg').showModal();
 $('#rf').np.onchange=e=>{$('#npwhy').hidden=!e.target.checked;if(e.target.checked)$('#rf').errText.focus()};
 $('#rf').onsubmit=async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('.pri');if(btn.disabled)return;
  const num=s=>{s=String(s).trim().replace(',','.');return s===''?'':isNaN(+s)?null:String(+s)};
  const o={...r,left:num(f.left.value),right:num(f.right.value),rank:num(f.rank.value),points:num(f.points.value),...(f.leagueRank?{leagueRank:num(f.leagueRank.value)}:{}),np:f.np.checked};if(o.np)o.errText=f.errText.value.replace(/\s+/g,' ').trim().slice(0,200);delete o.id;
  if([o.left,o.right,o.rank,o.points,o.leagueRank].includes(null))return $('#err').textContent='Čísla piš jen s čárkou, třeba 16,85.';
  if(!o.np&&(o.left===''||o.right==='')&&o.rank==='')return $('#err').textContent='Vyplň oba proudy, nebo zaškrtni NP.';
  btn.disabled=true;try{await db.doc('zavody/'+id).set(o);$('#dlg').close()}catch{btn.disabled=false;$('#err').textContent='Uložení se nepovedlo. Zkus to znovu.'}
 };
}
// ---------- Fotky v úložišti Supabase (rychlejší načítání) ----------
const STORE_RE=/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/foto\/[\w\-./]+$/;
let storeOk=true;
async function storePhoto(dataUrl,folder){
 if(!sb||!storeOk||!/^data:image/.test(dataUrl))return dataUrl;
 try{const blob=await (await fetch(dataUrl)).blob(),ext=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg',
  path=folder+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.'+ext;
  const {error}=await sb.storage.from('foto').upload(path,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
  if(error){storeOk=false;return dataUrl}
  return sb.storage.from('foto').getPublicUrl(path).data.publicUrl;
 }catch{return dataUrl}
}
// Zmenšeniny fotek z úložiště dělá Vercel (AVIF/WebP podle telefonu). Když by nešly, ukáže se původní fotka.
const VIMG=window.__VIMG!=null?window.__VIMG:!/^(localhost|127\.|\[)/.test(location.hostname);
const mini=(u,w)=>VIMG&&STORE_RE.test(u)?'/_vercel/image?url='+encodeURIComponent(u)+'&w='+w+'&q=75':u;
function foto(u,sizes,ws=[256,480,828]){
 const m=mini(u,ws[Math.min(1,ws.length-1)]);if(m===u)return 'src="'+esc(u)+'" loading="lazy" decoding="async"';
 return 'loading="lazy" decoding="async" data-full="'+esc(u)+'"'+(ws.length>1?' sizes="'+sizes+'" srcset="'+ws.map(w=>esc(mini(u,w))+' '+w+'w').join(', ')+'"':'')+' src="'+esc(m)+'"';
}
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.dataset.full){const f=t.dataset.full;delete t.dataset.full;t.removeAttribute('srcset');t.src=f}},true);
const PHOTO_FIELDS={tym:['photo'],galerie:['photo'],aktuality:['photo'],partneri:['logo']};
const inlinePhotos=()=>Object.entries(PHOTO_FIELDS).flatMap(([k,fs])=>data[k].flatMap(r=>fs.filter(f=>/^data:image/.test(r[f]||'')).map(f=>[k,r,f])));
function migrateCard(){
 if(!canWrite)return '';const n=inlinePhotos().length;if(!n)return '';
 return '<section class="card" style="border:2px dashed var(--accent)"><h2>⚡ Zrychlit web</h2><p>'+n+' fotek je uložených přímo v databázi, a web je proto musí pokaždé stahovat všechny. Jedním klikem je přesunu do úložiště fotek a web se bude načítat rychleji.</p><div class="row"><button class="pri" data-migrate>Přesunout fotky</button></div><p id="migmsg" role="status" class="small"></p></section>';
}
async function migratePhotos(b){
 b.disabled=true;storeOk=true;const l=inlinePhotos(),msg=t=>{const m=$('#migmsg');if(m)m.textContent=t};let ok=0;
 const byRec=new Map();for(const [k,r,f] of l){const key=k+'/'+r.id;if(!byRec.has(key))byRec.set(key,[k,r,[]]);byRec.get(key)[2].push(f)}
 for(const [key,[k,r,fs]] of byRec){
  const o={...r};delete o.id;let changed=false;
  for(const f of fs){msg('Přesouvám… '+(ok+1)+' / '+l.length);const u=await storePhoto(r[f],k);if(u!==r[f]){o[f]=u;changed=true;ok++}}
  if(!storeOk){msg('Úložiště fotek ještě není zapnuté. Spusťte v Supabase soubor rychlost.sql a zkuste to znovu.');b.disabled=false;return}
  if(changed){try{await db.doc(key).set(o)}catch{msg('Uložení se nepovedlo, zkuste to znovu.');b.disabled=false;return}}
 }
 msg('Hotovo, přesunuto '+ok+' fotek. 🎉');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-migrate]');if(b&&canWrite)migratePhotos(b)});
// ---------- Docházka na tréninky ----------
const attendees=r=>lineup(r).length?lineup(r):going(r);
const dosli=r=>{const a=attendees(r);return data.tym.filter(m=>!skipAbs(m)&&a.includes(m.id))}; // kdo z aktuální sestavy přišel
const pastTrainings=y=>data.zavody.filter(r=>training(r)&&r.date<=today&&(!y||String(r.date).startsWith(y))).sort(byDate);
function trainingAttendance(y,cat){
 const t=pastTrainings(y).filter(r=>(!cat||catOf(r)===cat)&&attendees(r).length);
 const rows=data.tym.filter(m=>!skipAbs(m)).map(m=>{const n=t.filter(r=>attendees(r).includes(m.id)).length;return {m,n,of:t.length,pct:t.length?Math.round(n/t.length*100):0}}).sort((a,b)=>b.n-a.n||String(a.m.name).localeCompare(String(b.m.name),'cs'));
 return {t,rows};
}
const attBar=p=>'<div class="attbar" role="img" aria-label="'+p+' %"><i style="width:'+p+'%"></i><span>'+p+' %</span></div>';
function attendanceSec(){
 const y=trainYear(),{t,rows}=trainingAttendance(y,F.c);
 if(!t.length)return foldSec('Docházka na tréninky','<p class="mut">Zatím žádný trénink se zapsanou docházkou. V Kalendáři u tréninku dejte Upravit a zaškrtněte, kdo na tréninku byl.</p>',true);
 return foldSec('Docházka na tréninky','<p class="mut small">'+t.length+' '+(t.length===1?'trénink':t.length<5?'tréninky':'tréninků')+' se zapsanou docházkou'+(y?' v roce '+esc(y):'')+'.</p>'+tbl(['Jméno','Tréninky','Docházka'],rows.map(x=>[esc(x.m.name),x.n+' / '+x.of,attBar(x.pct)])));
}
METRICS.trainings='Odtrénované tréninky';
const trainAtt=x=>{if(skipAbs(x.m))return null;const t=pastTrainings(x.y||'').filter(r=>attendees(r).length);if(!t.length)return null;const n=t.filter(r=>attendees(r).includes(x.m.id)).length;return {n,of:t.length,pct:Math.round(n/t.length*100)}};
metric.trainings=x=>{if(skipAbs(x.m))return 0;const ys=[...new Set((x.list||[]).map(r=>String(r.date).slice(0,4)))];return pastTrainings(ys.length===1?ys[0]:'').filter(r=>attendees(r).includes(x.m.id)).length};
NEW_BADGES.push(['b_dric','🏋️','Dříč','Byl aspoň na 20 trénincích za sezónu.','trainings',20,'sezona']);
const badgeWord=n=>n===1?'nový odznak':n<5?'nové odznaky':'nových odznaků';

// ---------- Cíl sezóny ----------
const goal=()=>data.nastaveni.find(x=>x.id==='cil')||null;
function goalCard(){
 const g=goal(),target=g&&num(g.cas);
 if(!target)return canWrite?'<section class="card goal"><h2>🎯 Cíl sezóny</h2><p class="mut">Zatím nenastavený. Dejte týmu cíl, třeba „pod 15,50“, a všichni uvidí, kolik zbývá. (Tohle vidí jen správci.)</p><div class="row"><button data-goal>Nastavit cíl</button></div></section>':'';
 const y=String(g.rok||today.slice(0,4)),c=g.cat||'muzi';
 const pool=races().filter(r=>ran(r)&&counted(r)&&catOf(r)===c),list=pool.filter(r=>r.date.startsWith(y)).sort(byDate),prev=pool.filter(r=>r.date<y).map(time);
 const best=list.length?Math.min(...list.map(time)):null,bestR=list.find(r=>time(r)===best),pb=prev.length?Math.min(...prev):null;
 const start=list.length?time(list[0]):pb,done=best!=null&&best<=target+1e-9;
 const pct=done?100:best!=null&&start!=null&&start>target?Math.max(0,Math.min(100,Math.round((start-best)/(start-target)*100))):0;
 return '<section class="card goal'+(done?' goaldone':'')+'"><h2>🎯 Cíl sezóny '+esc(y)+': pod '+fmt(target)+' s</h2><p class="mut small">'+(c==='dorost'?'Dorost':'Muži')+(g.text?' · '+esc(g.text):'')+'</p>'+
 (done?'<p class="goalbig">✅ Splněno! '+fmt(best)+' s</p><p>'+esc(bestR.name)+', '+day(bestR.date)+'</p>'
  :best!=null?'<p class="goalbig">Chybí '+fmt(best-target)+' s</p><p>Nejlepší čas sezóny: <b>'+fmt(best)+' s</b> ('+esc(bestR.name)+')</p>'
  :'<p class="goalbig">Sezóna ještě nezačala</p>'+(pb!=null?'<p>Dosavadní osobák <b>'+fmt(pb)+' s</b>'+(pb>target?', do cíle chybí '+fmt(pb-target)+' s':'')+'</p>':''))+
 '<div class="goalbar" role="progressbar" aria-label="Postup k cíli" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>'+
 (canWrite?'<div class="row"><button class="small" data-goal>✏️ Upravit cíl</button></div>':'')+'</section>';
}
function openGoal(){
 const g=goal()||{},ny=new Date().getMonth()>=9?+today.slice(0,4)+1:+today.slice(0,4);armed=false;
 $('#dlg').innerHTML='<h2>🎯 Cíl sezóny</h2><form id="gf"><label>Cílový čas (s)<input name="cas" inputmode="decimal" required placeholder="např. 15,50" value="'+esc(String(g.cas||'').replace('.',','))+'"></label><label>Sezóna<input name="rok" type="number" min="2020" max="2100" required value="'+esc(g.rok||ny)+'"></label><label>Kategorie<select name="cat">'+opt([['muzi','Muži'],['dorost','Dorost']],g.cat||'muzi')+'</select></label><label class="full">Popis (nepovinné)<input name="text" maxlength="80" placeholder="např. Pokořit 15,50 na domácí trati" value="'+esc(g.text||'')+'"></label><div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button>'+(g.cas?'<button type="button" data-goaldel>Zrušit cíl</button>':'')+'</div><p id="err" class="full" role="alert"></p></form>';
 if(!$('#dlg').open)$('#dlg').showModal();
 $('#gf').onsubmit=async e=>{e.preventDefault();const f=e.target,c=num(f.cas.value);if(!c||c<5||c>99)return $('#err').textContent='Napiš čas v sekundách, třeba 15,50.';
  try{await db.doc('nastaveni/cil').set({cas:String(c),rok:String(f.rok.value),cat:f.cat.value,text:f.text.value.trim()});$('#dlg').close()}catch{$('#err').textContent='Uložení se nepovedlo. Zkus to znovu.'}};
}

// ---------- Postup k odznakům ----------
function badgeProgress(m){
 if(!badgesOn(m))return '';
 const all=races().filter(ran),y=today.slice(0,4),c=playerStats(m,all),s=playerStats(m,all.filter(r=>r.date.startsWith(y)));
 const have=new Set(memberBadges(m).filter(x=>!x.y||x.y===y).map(x=>x.b.id));
 const l=badges2().filter(b=>metric[b.metric]&&!have.has(b.id)&&badgeAt(b)>=3).map(b=>{const v=metric[b.metric](b.scope==='sezona'?s:c),t=badgeAt(b);return {b,v,t,p:v/t}}).filter(x=>x.v>0&&x.p<1).sort((a,b)=>b.p-a.p).slice(0,3);
 if(!l.length)return '';
 return '<div class="bprog"><p class="mut small">Na cestě k odznakům</p>'+l.map(x=>'<div class="bp"><span data-bezikon>'+esc(x.b.icon||'🎖️')+' '+esc(x.b.name)+(x.b.scope==='sezona'?' '+esc(y):'')+'</span><b>'+Math.floor(x.v)+' / '+x.t+'</b><div class="bar"><i style="width:'+Math.round(x.p*100)+'%"></i></div></div>').join('')+'</div>';
}

// ---------- Narozeniny ----------
function birthdays(){
 const md=d=>String(d).slice(5,10),out=[];
 for(let i=0;i<=7;i++){const d=new Date(Date.parse(today)+i*864e5).toISOString().slice(0,10);for(const m of data.tym.filter(m=>m.birth&&md(m.birth)===md(d)))out.push({m,i,d,age:+d.slice(0,4)-+String(m.birth).slice(0,4)})}
 if(!out.length)return '';
 const age=a=>a>0&&a<100?' ('+a+' '+(a===1?'rok':a<5?'roky':'let')+')':'';
 return '<section class="card bday">'+out.map(x=>x.i===0?'<p class="bdnow">🎂 Dnes slaví <b>'+esc(x.m.name)+'</b>'+age(x.age)+'. Všechno nejlepší! 🎉</p>':'<p>🎈 '+(x.i===1?'Zítra':day(x.d))+' slaví <b>'+esc(x.m.name)+'</b>'+age(x.age)+'</p>').join('')+'</section>';
}

// ---------- Poslední výsledek ----------
function lastResultCard(){
 const r=filt(races()).filter(ran).pop();if(!r||(new Date(today)-new Date(r.date))/864e5>7)return '';
 const rk=+r.rank;
 return '<a class="card lastres" href="#zavod-'+esc(r.id)+'"><span class="mut small">🏁 Poslední závod · '+day(r.date)+' · '+esc(leagueLabel(r)||'Pohárová soutěž')+'</span><b>'+esc(r.name)+'</b><span class="lrv">'+(r.np?'❌ Neplatný pokus':result(r)+' s')+(rk?' · '+(rk<=3?['🥇','🥈','🥉'][rk-1]+' ':'')+rk+'. místo':'')+'</span></a>';
}

// ---------- Automatické zprávy v Aktualitách ----------
let newsF='';
function autoNews(){
 return races().filter(r=>ran(r)&&!training(r)).map(r=>({id:'auto-'+r.id,auto:true,date:r.date,r}));
}
function autoHead(r){const rk=+r.rank;return r.np?'❌ Neplatný pokus':rk===1?'🥇 Vítězství!':rk===2?'🥈 2. místo':rk===3?'🥉 3. místo':rk?'🏁 '+rk+'. místo':'🏁 Výsledek'}
function autoCard(n){
 const r=n.r,t=time(r),rk=+r.rank,kde=typeof kdeZav==='function'?kdeZav(r):'',cap=x=>x.charAt(0).toUpperCase()+x.slice(1);
 const ep=typeof errPosts==='function'?errPosts(r):[];
 const head=r.np?cap(kde)+' to nevyšlo':rk===1?'Vítězství '+kde+'!':rk>=2&&rk<=3?'Bedna '+kde+'!':cap(kde)+(t!=null?' za '+fmt(t)+'\u00a0s':rk>0?' jsme skončili '+rk+'.':'');
 const sub=r.np?'Neplatný pokus'+(ep[0]?', zdržel nás '+esc(String(ep[0]).toLowerCase()):'')+'.':(t!=null?'Čas '+fmt(t)+' s':'')+(rk>0?(t!=null?', ':'')+rk+'. místo':'')+(pts(r)>0?', '+ptsF(pts(r))+' b':'')+((t!=null||rk>0)?'.':'');
 return '<article class="card news auto" id="aktualita-'+esc(n.id)+'" style="--c:var('+(LEAGUES[r.league]||'--poh')+');border-left:4px solid var(--c)"><div><span class="mut small">'+day(r.date)+' · '+esc(leagueLabel(r)||'Pohárová soutěž')+(catOf(r)==='dorost'?' · dorost':'')+'</span><h3 style="margin:4px 0;font-size:1.5rem;text-transform:uppercase">'+esc(head)+'</h3>'+
 (sub?'<p class="mut">'+sub+'</p>':'')+
 (r.left||r.right?'<p class="small mut">Levý proud '+(r.left?sec(r.left):'–')+' · pravý '+(r.right?sec(r.right):'–')+(r.winner?' · vítěz '+esc(r.winner)+(winT(r)!=null?' ('+fmt(winT(r))+')':''):'')+'</p>':'')+
 '<a href="#zavod-'+esc(r.id)+'">Detail závodu →</a></div></article>';
}

// ---------- Výroční zpráva ----------
let repYear=null;
function careerEarnedIn(b,m,y){
 const all=races().filter(ran),a=playerStats(m,all.filter(r=>r.date<=y+'-12-31')),p=playerStats(m,all.filter(r=>r.date<y+'-01-01'));
 return metric[b.metric](a)>=badgeAt(b)&&metric[b.metric](p)<badgeAt(b);
}
function report(){
 const ys=[...new Set(races().filter(ran).map(r=>r.date.slice(0,4)))].sort(),y=ys.includes(repYear)?repYear:(ys[ys.length-1]||today.slice(0,4));
 const all=races().filter(r=>ran(r)&&r.date.startsWith(y)),ok=all.filter(counted),cats=['muzi','dorost'].filter(c=>all.some(r=>catOf(r)===c));
 const kc=v=>Math.round(v).toLocaleString('cs-CZ')+' Kč',cn=c=>c==='dorost'?'Dorost':'Muži';
 const summary=c=>{const d=all.filter(r=>catOf(r)===c),t=d.filter(counted).map(time),b=t.length?Math.min(...t):null,bR=d.find(r=>counted(r)&&time(r)===b),cnt=k=>d.filter(r=>+r.rank===k).length;
  return '<h3>'+cn(c)+'</h3><div class="rtiles">'+[['Závodů',d.length],['Platné útoky',d.length?Math.round(d.filter(r=>!r.np).length/d.length*100)+' %':'–'],['Na bedně',d.filter(medal).length+'×'],['🥇 / 🥈 / 🥉',cnt(1)+' / '+cnt(2)+' / '+cnt(3)],['Osobák sezóny',b!=null?fmt(b)+' s':'–'],['Průměr',fmt(mean(t))+(t.length?' s':'')]].map(([l,v])=>'<div><span>'+l+'</span><b>'+v+'</b></div>').join('')+'</div>'+(bR?'<p class="small">Osobák: '+esc(bR.name)+', '+day(bR.date)+'.</p>':'')};
 const tr=pastTrainings(y),km=sum(data.zavody.filter(r=>r.date.startsWith(y)&&r.date<=today),'km'),crew=new Set(all.flatMap(lineup));
 const top=[...ok].sort((a,b)=>time(a)-time(b)).slice(0,5),pod=all.filter(medal).sort(byDate);
 const leagues=[...new Set(all.map(r=>leagueLabel(r)||'Pohárová soutěž'))].map(l=>{const g=all.filter(r=>(leagueLabel(r)||'Pohárová soutěž')===l),t=g.filter(counted).map(time),rk=g.map(r=>+r.rank).filter(x=>x>0);return [esc(l),g.length,fmt(t.length?Math.min(...t):null),rk.length?Math.min(...rk)+'.':'–',g.reduce((a,r)=>a+pts(r),0)?ptsF(g.reduce((a,r)=>a+pts(r),0)):'–']});
 const cc=costCalc(y),c=cc.c,fee=cc.fee,fuel=cc.fuel,other=cc.other;
 const att=trainingAttendance(y,'');
 const people=data.tym.map(m=>{const ps=playerStats(m,all),ta=att.rows.find(x=>x.m.id===m.id);return {m,ps,ta}}).filter(x=>x.ps.starts||(x.ta&&x.ta.n)).sort((a,b)=>b.ps.starts-a.ps.starts||String(a.m.name).localeCompare(String(b.m.name),'cs'));
 const bAll=data.tym.filter(badgesOn).map(m=>({m,l:badges2().filter(b=>metric[b.metric]&&(b.scope==='sezona'?earned(b,m,playerStats(m,races().filter(ran).filter(r=>r.date.startsWith(y))),playerStats(m,races().filter(ran))):careerEarnedIn(b,m,y)))})).filter(x=>x.l.length);
 const g=goal(),gt=g&&num(g.cas)&&String(g.rok)===y?num(g.cas):null,gBest=gt?(()=>{const t=ok.filter(r=>catOf(r)===(g.cat||'muzi')).map(time);return t.length?Math.min(...t):null})():null;
 const sec2=(t,b)=>'<section class="rsec"><h2>'+t+'</h2>'+b+'</section>';
 return '<div class="repbar noprint"><a href="#statistiky">← Zpět</a><label>Sezóna <select data-repyear>'+opt((ys.length?ys:[y]).map(x=>[x,x]),y)+'</select></label><button data-print>🖨️ Vytisknout / PDF</button><button data-repfull>⛶ Na celou obrazovku</button></div>'+
 '<article class="report" id="report"><div class="rhead"><img src="obrazky/erb.png" alt="Znak obce Krásná"><div><p class="rkick">Výroční zpráva sportovního družstva</p><h1>SDH Krásná · sezóna '+esc(y)+'</h1><p class="small">Požární útok · zpracováno '+day(today)+'</p></div></div>'+
 sec2('Sezóna v číslech',cats.map(summary).join('')+'<div class="rtiles">'+[['Odtrénovaných tréninků',tr.length],['Najeto na závody','≈ '+Math.round(km)+' km'],['Závodníků v sestavách',crew.size]].map(([l,v])=>'<div><span>'+l+'</span><b>'+v+'</b></div>').join('')+'</div>')+
 (gt?sec2('Cíl sezóny','<p>Cíl: pod <b>'+fmt(gt)+' s</b> ('+cn(g.cat||'muzi')+'). '+(gBest!=null&&gBest<=gt?'✅ <b>Splněno</b>, nejlepší čas '+fmt(gBest)+' s.':gBest!=null?'Nejlepší čas '+fmt(gBest)+' s, do cíle chybělo '+fmt(gBest-gt)+' s.':'Bez platného času.')+'</p>'):'')+
 (top.length?sec2('Nejlepší útoky',tbl(['','Čas','Závod','Datum','Umístění'],top.map((r,i)=>[(i+1)+'.','<b>'+fmt(time(r))+'</b>',esc(r.name)+(catOf(r)==='dorost'?' (dorost)':''),day(r.date),r.rank?r.rank+'.':'–']))):'')+
 (pod.length?sec2('Umístění na bedně ('+pod.length+'×)',tbl(['Datum','Závod','Liga','Místo','Čas'],pod.map(r=>[day(r.date),esc(r.name)+(catOf(r)==='dorost'?' (dorost)':''),esc(leagueLabel(r)||'Pohárová soutěž'),['🥇 1.','🥈 2.','🥉 3.'][+r.rank-1],result(r)]))):'')+
 (leagues.length?sec2('Ligy a soutěže',tbl(['Liga','Starty','Nejlepší čas','Nejlepší umístění','Body'],leagues)):'')+
 (people.length?sec2('Závodníci a docházka',tbl(['Jméno','Starty','Bedny','Docházka na závody','Tréninky'],people.map(x=>[esc(x.m.name),x.ps.starts,x.ps.medals,x.ps.att==null?'–':x.ps.att+' %',x.ta&&x.ta.of?x.ta.n+' / '+x.ta.of:'–']))):'')+
 (bAll.length?sec2('Odznaky získané v sezóně',tbl(['Jméno','Odznaky'],bAll.map(x=>[esc(x.m.name),'<span data-bezikon>'+x.l.map(b=>esc((b.icon||'🎖️')+' '+b.name)).join(', ')+'</span>']))):'')+
 sec2('Náklady (odhad)',tbl(['Položka','Částka'],[['Startovné ('+cc.r.length+' startů'+(cc.own?', u '+cc.own+' zapsané přesně':', průměr '+esc(c.fee)+' Kč')+')',kc(fee)],['Nafta (≈ '+Math.round(cc.km)+' km, ≈ '+Math.round(cc.l)+' l'+(cc.avgUse!=null?', průměrně '+String(Math.round(cc.avgUse*10)/10).replace('.',',')+' l/100 km':'')+', '+esc(c.price)+' Kč/l)',kc(fuel)],...(other?[['Ostatní'+(c.otherNote?' ('+esc(c.otherNote)+')':''),kc(other)]]:[]),['<b>Celkem</b>','<b>'+kc(fee+fuel+other)+'</b>']]))+
 sec2('Všechny závody ('+all.length+')',tbl(['Datum','Závod','Liga','Čas','Místo'],all.map(r=>[day(r.date),esc(r.name)+(catOf(r)==='dorost'?' (dorost)':''),esc(leagueLabel(r)||'Pohárová soutěž'),result(r),r.rank?r.rank+'.':'–'])))+
 '<div class="small rfoot">Zdroj: web SDH Krásná ('+esc(location.host||'sdh-krasna.vercel.app')+'). Náklady jsou odhad podle zadaných cen.</div></article>';
}

// ---------- Odběr kalendáře ----------
function openSub(){
 const host=location.host||'sdh-krasna.vercel.app',base=host+'/api/kalendar',all='webcal://'+base,races='webcal://'+base+'?typ=zavody',https='https://'+base;
 const g=u=>'https://calendar.google.com/calendar/render?cid='+encodeURIComponent(u);
 $('#dlg').innerHTML='<h2>📅 Kalendář do mobilu</h2><p>Akce se samy objeví v kalendáři telefonu a když tu něco změníme, změní se i u vás (kalendář si změny stahuje zhruba několikrát denně).</p>'+
 '<h3>📱 iPhone</h3><div class="row"><a class="btn pri" href="'+races+'">Jen závody</a><a class="btn" href="'+all+'">Závody i tréninky</a></div><p class="small mut">Otevře se Kalendář a zeptá se „Odebírat“.</p>'+
 '<h3>🤖 Android / Google Kalendář</h3><div class="row"><a class="btn pri" href="'+g(races)+'" target="_blank" rel="noopener">Jen závody</a><a class="btn" href="'+g(all)+'" target="_blank" rel="noopener">Závody i tréninky</a></div><p class="small mut">Otevře Google Kalendář, potvrďte „Přidat“. Pokud nejde, v Google Kalendáři na počítači dejte „Další kalendáře → Přidat podle adresy URL“ a vložte adresu níže.</p>'+
 '<h3>🔗 Adresa kalendáře</h3><p><code class="subcode">'+esc(https+'?typ=zavody')+'</code></p><div class="row"><button data-copysub="'+esc(https+'?typ=zavody')+'">Zkopírovat (jen závody)</button><button data-copysub="'+esc(https)+'">Zkopírovat (vše)</button><button data-close>Zavřít</button></div>';
 if(!$('#dlg').open)$('#dlg').showModal();
}

// ---------- Ovládání nových částí ----------
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if('goal' in d&&canWrite)openGoal();
 else if('goaldel' in d&&canWrite){if(armed!=='goal'){armed='goal';b.textContent='Opravdu zrušit cíl?';return}try{await db.doc('nastaveni/cil').delete();$('#dlg').close()}catch{}}
 else if('report' in d){location.hash='#zprava'}
 else if('print' in d)window.print();
 else if('repfull' in d){try{await $('#report').requestFullscreen()}catch{}}
 else if('sub' in d)openSub();
 else if('copysub' in d){try{await navigator.clipboard.writeText(d.copysub);b.textContent='✓ Zkopírováno'}catch{prompt('Zkopírujte adresu:',d.copysub)}}
 else if('newsf' in d){newsF=d.newsf;render()}
});
document.addEventListener('change',e=>{if(e.target.matches('[data-repyear]')){repYear=e.target.value;render()}});
function raceFieldsHtml(field,rec){
 const EXTRA=['firstArrive','text','variant','daytime','surfaceRun','surface','kos','voda','rozd','vystrik','start','kmTam','kmZpet','fee','fuelUse','coords','kde','winner','winTime','video','insta','note'];
 const main=RACE.filter(f=>!EXTRA.includes(f[0])),extra=RACE.filter(f=>EXTRA.includes(f[0]));
 const has=extra.some(([n])=>{const v=rec[n];return Array.isArray(v)?v.length:v!=null&&String(v)!==''});
 return main.map(field).join('')+'<details class="full more"'+(has?' open':'')+'><summary>➕ Další údaje <span class="mut small">povrch, mezičasy, začátek, km, vítěz, video, Instagram…</span></summary><div class="moregrid">'+extra.map(field).join('')+'</div></details>';
}
// ---------- Karta do Instagram stories ----------
let erbImg=null;const erbReady=new Promise(ok=>{const i=new Image();i.onload=()=>{erbImg=i;ok()};i.onerror=()=>ok();i.src='obrazky/erb.png'});
async function storyCanvas(r){
 await erbReady;try{await document.fonts?.ready}catch{}
 const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const Y='#facc15',F='"Barlow Condensed","Arial Narrow",system-ui,sans-serif',txt=(t,x,y,px,col,w=800)=>{g.font=w+' '+px+'px '+F;g.fillStyle=col;g.textAlign='center';g.fillText(t,x,y,W-120)};
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#1d1f1a');bg.addColorStop(1,'#0d0e0c');g.fillStyle=bg;g.fillRect(0,0,W,H);
 const glow=g.createRadialGradient(W*.85,H*.1,0,W*.85,H*.1,900);glow.addColorStop(0,'#facc1555');glow.addColorStop(1,'#facc1500');g.fillStyle=glow;g.fillRect(0,0,W,H);
 [[Y,170,10],['#d9dde0',180,14],[Y,194,10]].forEach(([col,y,h])=>{g.fillStyle=col;g.fillRect(0,y,W,h)});
 if(erbImg){const h=230,w=erbImg.width*h/erbImg.height;g.drawImage(erbImg,(W-w)/2,300,w,h)}
 txt('SDH KRÁSNÁ',W/2,640,96,Y);
 txt(String(r.name).toUpperCase(),W/2,800,110,'#f4f3ec');
 txt(day(r.date)+' · '+(leagueLabel(r)||'Pohárová soutěž')+(r.cat==='dorost'?' · dorost':''),W/2,880,46,'#a3a698',600);
 g.fillStyle=Y;g.beginPath();g.roundRect?g.roundRect(90,960,W-180,440,24):g.rect(90,960,W-180,440);g.fill();
 const res=r.np?'NP':r.text?String(r.text):time(r)!=null?sec(+r.left>=+r.right?r.left:r.right):'–';
 txt(r.np?'NEPLATNÝ POKUS':'NÁŠ ČAS',W/2,1050,52,'#1a1400');
 txt(res,W/2,1320,260,'#1a1400',800);
 let y=1520;
 if(r.left||r.right){txt('L '+sec(r.left)+'   ·   P '+sec(r.right),W/2,y,64,'#f4f3ec',700);y+=120}
 if(+r.rank>0){txt((+r.rank<=3?['🥇','🥈','🥉'][+r.rank-1]+' ':'')+r.rank+'. MÍSTO'+(pts(r)>0?'  ·  '+String(r.points).replace('.',',')+' b':''),W/2,y,96,Y);y+=110;
  if(+r.leagueRank>0){txt('ligové umístění: '+r.leagueRank+'.',W/2,y-10,52,'#d9dde0',600);y+=80}}
 if(gap(r)!=null&&gap(r)>0)txt('na vítěze +'+fmt(gap(r))+' s',W/2,y,48,'#a3a698',600);
 txt('@sdh_krasna',W/2,H-110,48,'#a3a698',700);
 return c;
}
async function openStory(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;
 $('#dlg').innerHTML='<h2>Karta do stories</h2><p class="mut small">Připravuji…</p>';if(!$('#dlg').open)$('#dlg').showModal();
 const c=await storyCanvas(r),blob=await new Promise(ok=>c.toBlob(ok,'image/png')),file=new File([blob],'sdh-krasna-'+r.date+'.png',{type:'image/png'});
 let canShare=false;try{canShare=!!navigator.canShare?.({files:[file]})}catch{}
 $('#dlg').innerHTML='<h2>Karta do stories</h2><img src="'+c.toDataURL('image/jpeg',.8)+'" alt="Náhled karty" style="display:block;width:100%;max-width:260px;margin:8px auto;border-radius:10px"><div class="row">'+(canShare?'<button class="pri" data-share>📤 Sdílet (Instagram)</button>':'')+'<button '+(canShare?'':'class="pri" ')+'data-dl>⬇️ Stáhnout obrázek</button><button data-close>Zavřít</button></div><p class="mut small" id="storymsg">'+(canShare?'Ve sdílení vyberte Instagram → Příběh.':'Obrázek stáhněte a nahrajte do Instagram příběhu.')+'</p>';
 $('#dlg [data-dl]').onclick=async()=>{try{await downloads.save({filename:file.name,data:blob})}catch{$('#storymsg').textContent='Stažení se nepovedlo.'}};
 const sh=$('#dlg [data-share]');if(sh)sh.onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e?.name!=='AbortError')$('#storymsg').textContent='Sdílení se nepovedlo, stáhněte obrázek.'}};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-story]');if(b)openStory(b.dataset.story)});
// ---------- O nás ----------
const ABOUT_DEF={title:'Jsme SDH Krásná',text:'Sbor dobrovolných hasičů z Krásné v Beskydech. Běháme požární útok v Beskydské lize (BLHPS), Východoslezském poháru (VSP) a na pohárových soutěžích po celém kraji.\n\n(Tenhle text si upravte: historie sboru, čím jsme výjimeční, na co jsme pyšní.)',nabor:'Chceš běhat s námi? Hledáme nové členy do týmu mužů i dorostu. Zkušenosti nejsou potřeba, všechno tě naučíme.',kontakt:'',email:'',telefon:''};
function aboutData(){return {...ABOUT_DEF,...data.nastaveni.find(x=>x.id==='onas')}}
function aboutHtml(t){return esc(t).split(/\n{2,}/).map(p=>'<p style="margin:0 0 10px">'+p.replace(/\n/g,'<br>')+'</p>').join('')}
function about(){
 const a=aboutData(),done=races().filter(ran),t=done.filter(counted).map(time),years=[...new Set(done.map(r=>+String(r.date).slice(0,4)))].filter(Boolean),first=parseInt(a.prvni),last=Math.max(new Date().getFullYear()-(done.some(r=>String(r.date).startsWith(String(new Date().getFullYear())))?0:1),...years),nSeasons=first>1900&&first<=last?last-first+1:years.length;
 const main=data.tym.filter(m=>!zalozni(m));
 const contact=[a.kontakt&&'<div><b>'+esc(a.kontakt)+'</b></div>',a.email&&'<div>✉️ <span style="user-select:all">'+esc(a.email)+'</span></div>',a.telefon&&'<div>📞 <span style="user-select:all">'+esc(a.telefon)+'</span></div>','<div>📷 <a href="https://www.instagram.com/sdh_krasna" target="_blank" rel="noopener">@sdh_krasna</a></div>'].filter(Boolean).join('');
 return '<section class="card ahero"><img src="obrazky/erb.png" alt="Znak obce Krásná" class="aerb"><h1>'+esc(a.title)+'</h1></section>'+
 (see('on_cisla')?'<div class="tiles">'+tile('👥','Členů v týmu',main.length)+tile('🏁','Odběhnutých závodů',done.length)+tile('🏆','Osobák',fmt(t.length?Math.min(...t):null))+tile('📅','Odběhaných sezón',nSeasons)+'</div>':'')+
 '<p style="margin:12px 0"><a href="/muzi">SDH Krásná muži: výsledky dospělých →</a></p>'+
 (see('on_text')?'<section class="card"><h2>O nás'+hidTag('on_text')+'</h2>'+aboutHtml(a.text)+'</section>':'')+
 (see('on_nabor')?'<section class="card" style="border:2px solid var(--accent)"><h2>🔥 Nábor'+hidTag('on_nabor')+'</h2>'+aboutHtml(a.nabor)+'<div style="display:grid;gap:6px;margin-top:8px">'+contact+'</div></section>':'')+
 (window.Sezona&&!(canWrite&&!asVisitor)?Sezona.form():'')+
 (canWrite?'<div class="row"><button class="pri" data-about>✏️ Upravit stránku O nás</button></div>':'');
}
// ---------- Muži: přehled družstva dospělých (adresa /muzi, hlavně pro lidi z vyhledávače) ----------
function muzi(){
 const all=races().filter(r=>r.cat!=='dorost'),done=all.filter(ran).slice().reverse(),next=all.filter(r=>!ran(r)&&r.date>=today),rok=done.length?String(done[0].date).slice(0,4):today.slice(0,4);
 const sez=done.filter(r=>String(r.date).startsWith(rok)),t=sez.filter(counted).map(time),m=sez.map(r=>+r.rank).filter(x=>x>0),kal=see('tab_kalendar');
 return '<h1>SDH Krásná – muži</h1><p>Soutěžní družstvo dospělých hasičů z obce Krásná v Beskydech. Běháme požární útok v Beskydské lize (BLHPS), Východoslezském poháru (VSP) a na pohárových soutěžích.</p>'+
  (kal&&sez.length?'<div class="tiles">'+tile('🏁','Závodů '+rok,sez.length)+tile('🏆','Nejrychlejší útok',fmt(t.length?Math.min(...t):null))+tile('🥇','Nejlepší umístění',m.length?Math.min(...m)+'. místo':'–')+tile('🏅','Na bedně',m.filter(x=>x<=3).length+'×')+'</div>':'')+
  (kal&&next.length?'<h2 style="margin-top:20px">Kde poběžíme</h2>'+raceList(next.slice(0,5)):'')+
  (kal&&sez.length?'<h2 style="margin-top:20px">Výsledky mužů '+rok+'</h2>'+raceList(sez.slice(0,10)):'')+
  '<div class="row" style="margin-top:12px">'+(kal?'<a class="btn" href="#kalendar">Celý kalendář a výsledky</a>':'')+(see('tab_tym')?'<a class="btn" href="#tym">Náš tým</a>':'')+(see('tab_onas')?'<a class="btn" href="#onas">O nás a nábor</a>':'')+'</div>';
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href="/muzi"],a[href="/kalendar"],a[href="/aktuality"],a[href="/onas"]');if(a&&hotovo&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();location.hash=a.getAttribute('href').slice(1)}});
function openAbout(){
 const a=aboutData(),f=(n,l,ta)=>'<label class="full">'+l+(ta?'<textarea name="'+n+'" rows="'+(n==='text'?8:4)+'" style="width:100%">'+esc(a[n])+'</textarea>':'<input name="'+n+'" value="'+esc(a[n])+'">')+'</label>';
 $('#dlg').innerHTML='<h2>Upravit O nás</h2><form id="af">'+f('title','Nadpis')+f('prvni','Rok první odběhnuté sezóny (např. 2019), počet sezón se pak dopočítá sám')+f('text','Text o sboru (prázdný řádek = nový odstavec)',1)+f('nabor','Nábor',1)+f('kontakt','Kontaktní osoba (např. Jakub, velitel družstva)')+f('email','E-mail')+f('telefon','Telefon')+'<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div><p id="err" class="full" role="alert"></p></form>';
 $('#dlg').showModal();
 $('#af').onsubmit=async e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));try{await db.doc('nastaveni/onas').set(o);$('#dlg').close()}catch{$('#err').textContent='Uložení se nepovedlo.'}};
}
document.addEventListener('click',e=>{if(e.target.closest('[data-about]'))openAbout()});
let yearInit=false;
let hotovo=false;
const KOSTRA='<h1 class="kostra-h">SDH Krásná</h1><div class="kostra"></div><div class="kostra v"></div><div class="kostra"></div><div class="kostra n"></div>';
// stránky jen pro členy (js/sekce.js), stáhnou se, až když je někdo otevře nebo se přihlásí
const clenska=k=>()=>{if(window.Sekce)return Sekce.stranka(k);needThen('js/sekce.js');return '<h1>Jen pro členy</h1><p class="mut" data-ceka>Načítám…</p>'};
// zkušební sestava a sázky (js/tymove.js)
const tymova=k=>()=>{if(window.Tymove)return Tymove[k]();needThen('js/tymove.js');return '<h1>Jen pro členy</h1><p class="mut" data-ceka>Načítám…</p>'};
function render(){
 if(!hotovo){$('#view').innerHTML=KOSTRA;applyMenu();return}
 // rok ve filtru se drží aktuální sezóny, dokud ho člověk sám nepřepne
 if(data.zavody.length){const a=liveYear();if(!yearInit||(F.y===autoY&&a!==autoY)){if(data.zavody.some(r=>!training(r)&&String(r.date).startsWith(a)))F.y=a;yearInit=true}autoY=a}
 const pg=page(),focus=document.activeElement?.id,pos=document.activeElement?.selectionStart;
 document.querySelectorAll('#menu a[href^="#"]').forEach(a=>a.hash==='#'+(pg==='rozpis'?'kalendar':pg)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#view').innerHTML=({dashboard,muzi,prehled:clenska('prehled'),ucast:clenska('ucast'),vyzva:clenska('vyzva'),vystroj:clenska('vystroj'),ankety:clenska('ankety'),pravidla:clenska('pravidla'),sazky:tymova('sazky'),kalendar:calendar,statistiky:stats,tym:team,galerie:gallery,onas:about,mapa,aktuality:news,tipovacka,partneri,zprava:report,sezona:()=>window.Sezona?Sezona.page():'',zabava:()=>{if(window.Fun)return Fun.page();needThen('js/zabava.js');return '<h1>Zábava</h1><p class="mut" data-ceka>Načítám hry…</p>'},trener,denik:()=>window.Fx?Fx.diary():'',pokuty:()=>{if(window.Pokuty)return Pokuty.page();needThen('js/pokuty.js');return '<h1>💰 Pokuty</h1><p class="mut" data-ceka>Načítám…</p>'},rozpis:()=>{if(window.Rozpis)return Rozpis.page();needThen('js/rozpis.js');return '<h1>Rozpis sezóny</h1><p class="mut" data-ceka>Načítám…</p>'},sprava:()=>window.Admin?Admin.page():'<h1>⚙️ Admin panel</h1><p class="mut" data-ceka>Načítám…</p>'})[pg]();
 $('#live').innerHTML=see('live')&&!(pg==='dashboard'&&window.Napady&&Napady.dnesni())?liveBar():'';applyMenu();Nahled.lista();if(window.Upravy)Upravy.after();if(window.Napady)Napady.po();
 $('#lock').textContent=canWrite?'🔓 Odhlásit':session?'👤 Odhlásit':'🔒';$('#lock').setAttribute('aria-label',session?'Odhlásit':'Přihlásit');
 if(focus==='q'){$('#q').focus();try{$('#q').setSelectionRange(pos,pos)}catch{}}
}
// ---------- 🤖 AI Trenér (samostatná stránka v Claudovi, běží přes předplatné toho, kdo ji otevře) ----------
const TRENER_URL='https://claude.ai/artifact/GvkNdHUuRpLfg4g5gzsA7C';
function trener(){
 const done=data.zavody.filter(r=>['kos','voda','rozd','vystrik'].some(k=>String(r[k]??'').trim())).length;
 queueMicrotask(()=>need(...TRENER).then(()=>{Trener.mount();Stopky.mount()},()=>{const s=$('#stp-slot');if(s)s.innerHTML='<p class="mut">Stopky se nepodařilo načíst, zkus to znovu.</p>'}));
 return '<h1>🤖 AI Trenér</h1><p class="mut">Stopni útok na tréninku, nebo změř mezičasy z videa. Ručně přímo tady, nebo nech AI, ať je najde a útok zhodnotí.</p>'+
  section('🤖 Rozbor s AI','<p>AI Trenér běží v Claudovi přes předplatné toho, kdo ho otevře. Najde start, koš v kádi, vodu ve stroji, vodu na rozdělovači, výstřik a sestřik terčů, napíše, kdo na koho čekal a co trénovat, a časy i hodnocení uloží k závodu. Hodnocení pak najdeš v detailu závodu.</p><div class="row"><a class="btn pri" href="'+TRENER_URL+'" target="_blank" rel="noopener">Otevřít AI Trenéra</a>'+(see('tab_statistiky')?'<a class="btn" href="#statistiky">Mezičasy ve statistikách</a>':'')+'</div><p class="small mut">AI se může splést, hlavně v noci nebo u kamery z dálky, proto časy vždycky zkontroluj. Otevřít ho může jen ten, s kým ho správce v Claudovi sdílí.'+(done?' Mezičasy jsou zatím zapsané u '+done+' '+(done===1?'závodu':'závodů')+'.':'')+'</p>')+
  '<div id="stp-slot"></div><div id="trn-slot"></div>';
}
// ---------- 🤖 rozbor útoku uložený z AI Trenéra (pole rozbor u závodu) ----------
function rozborHtml(r){
 const z=r.rozbor;if(!z||typeof z!=='object'||!see('tab_trener')&&!(canWrite&&!asVisitor))return '';
 const L=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.trim()).map(x=>'<li>'+esc(x)+'</li>').join(''):'';
 const T=t=>typeof t==='string'&&t.trim()?esc(t):'';
 const zl=Array.isArray(z.zlepsit)?z.zlepsit.filter(x=>x&&typeof x==='object'&&(x.co||x.jak)):[];
 const c=z.casy&&typeof z.casy==='object'?Object.entries(z.casy).filter(([,v])=>v!=null&&v!=='').map(([k,v])=>esc(k)+' '+esc(String(v).replace('.',','))+' s').join(' · '):'';
 return '<details class="rozbor"><summary><b>🤖 Rozbor AI Trenéra</b>'+(T(z.datum)?' <span class="small mut">'+T(z.datum)+'</span>':'')+'</summary>'+
  (c?'<p class="small mut">'+c+'</p>':'')+(T(z.shrnuti)?'<p>'+T(z.shrnuti)+'</p>':'')+(T(z.kdo_cekal)?'<p><b>Kdo na koho čekal:</b> '+T(z.kdo_cekal)+'</p>':'')+
  (L(z.silne)?'<p><b>Co se povedlo</b></p><ul>'+L(z.silne)+'</ul>':'')+
  (zl.length?'<p><b>Co zlepšit</b></p><ul>'+zl.map(x=>'<li><b>'+esc(String(x.post||''))+'</b> '+esc(String(x.co||''))+(x.jak?' <span class="mut">('+esc(String(x.jak))+')</span>':'')+'</li>').join('')+'</ul>':'')+
  (L(z.trenink)?'<p><b>Na trénink</b></p><ul>'+L(z.trenink)+'</ul>':'')+(T(z.nepoznam)?'<p class="small mut">'+T(z.nepoznam)+'</p>':'')+
  (canWrite&&!asVisitor?'<p><button class="small" data-delrozbor="'+esc(r.id)+'">🗑️ Smazat rozbor</button></p>':'')+'</details>';
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-delrozbor]');if(!b||!canWrite)return;
 if(armed!=='rozbor'+b.dataset.delrozbor){armed='rozbor'+b.dataset.delrozbor;b.textContent='🗑️ Opravdu smazat rozbor?';return}
 armed=false;const r=data.zavody.find(x=>x.id===b.dataset.delrozbor);if(!r)return;b.disabled=true;
 try{const o={...r};delete o.id;delete o.rozbor;await db.doc('zavody/'+r.id).set(o);openDetail(r.id)}catch{b.disabled=false;b.textContent='Smazání se nepovedlo'}});
function openDetail(id){
 const r=data.zavody.find(x=>x.id===id);if(!r)return;armed=false;if(!ran(r))loadWx(r);
 const names=sestava(r).map(m=>m.name);
 const day2=data.zavody.filter(x=>x.date===r.date).sort(byDate);
 const ig=igLink(r.insta),link=(ig?'<p><a href="'+esc(ig)+'" target="_blank" rel="noopener">📷 Příspěvek na Instagramu</a></p>':'');
 const kv=a=>tbl(['',''],a.filter(x=>x[1]!==''&&x[1]!=null).map(([k,v])=>[k,esc(v)]));
 $('#dlg').innerHTML='<h2 data-detail="'+esc(r.id)+'">'+esc(r.name)+'</h2><p><span class="badge" '+col(r)+'>'+esc(leagueLabel(r))+'</span> '+day(r.date)+(r.cat==='dorost'?' · dorost':'')+'</p>'+(window.Logy?'<p style="margin:-6px 0 8px">'+Logy.stamp('zavody',r.id)+'</p>':'')+(window.Fx?Fx.raceHero(r):'<h3>Výsledek</h3><p style="font-size:2rem"><b>'+result(r)+'</b></p>')+videoBlok(r.video,r.name)+(window.Fun?Fun.excuseBlock(r):'')+
 kv(window.Fx?[['Startovné (vidí jen správci)',canWrite&&feeOf(r)!=null?feeOf(r)+' Kč':''],['Spotřeba (vidí jen správci)',canWrite&&num(r.fuelUse)?String(num(r.fuelUse)).replace('.',',')+' l/100 km':'']]:[['Umístění',r.rank?r.rank+'.':''],['Vítěz',r.winner||winT(r)!=null?(r.winner||'?')+(winT(r)!=null?' ('+fmt(winT(r))+')':''):''],['Ztráta na vítěze',gap(r)!=null?(gap(r)<=0?'vítězství':'+'+fmt(gap(r))+' s'):winT(r)!=null?(r.np?'NP':'chybí náš čas'):''],['Levý proud',r.left?sec(r.left):''],['Pravý proud',r.right?sec(r.right):''],['Body',r.points],['Varianta',r.variant],['Povrch tratě',r.surface],['Povrch náběhu',r.surfaceRun],['Chyba / zdržení',errPosts(r).join(', ')],['Kdo chyboval',errWhos(r).map(id=>data.tym.find(m=>m.id===id)?.name).filter(Boolean).join(', ')],['Koš v kádi',r.kos],['Voda z mašiny',r.voda],['Voda na rozdělovači',r.rozd],['Výstřik',r.vystrik],['Poznámka',r.note],['Km tam',r.kmTam],['Km zpět',r.kmZpet],['Startovné (vidí jen správci)',canWrite&&feeOf(r)!=null?feeOf(r)+' Kč':''],['Spotřeba (vidí jen správci)',canWrite&&num(r.fuelUse)?String(num(r.fuelUse)).replace('.',',')+' l/100 km':'']])+errNotesHtml(r)+
 (!ran(r)&&data.tym.length&&!(window.Sekce&&Sekce.detail(r))?'<h3>Kdo jede ('+going(r).length+' / '+data.tym.length+')</h3><p>'+(going(r).map(i=>data.tym.find(m=>m.id===i)?.name).filter(Boolean).map(esc).join(', ')||'<span class="mut">Zatím nikdo nepotvrdil</span>')+'</p>':'')+(window.Sekce?Sekce.detail(r):'')+(r.focus?'<h3>Trénink</h3><p>'+esc(r.focus)+'</p>':'')+(window.Fx?'':'<h3>Sestava na startu</h3><p>'+(names.map(esc).join(', ')||'<span class="mut">Nezapsána</span>')+'</p>')+(day2.length>1?'<p class="small mut">Ten den: '+day2.map(x=>esc(x.name)).join(' → ')+'</p>':'')+(window.Napady?Napady.fotkyZavodu(r):'')+link+rozborHtml(r)+
 (!ran(r)?wxLine(r)+(window.Doplnky&&r.date>=today?Doplnky.odhad(r):''):'')+'<div class="row">'+(canWrite&&!training(r)&&r.date<=today?'<button class="pri" data-result="'+esc(r.id)+'">📝 Zapsat výsledek</button>':'')+(ran(r)&&canWrite&&!asVisitor?'<button class="pri" data-story="'+esc(r.id)+'">📸 Do stories</button><button data-gr="'+esc(r.id)+'">🖼️ Grafika na Instagram</button>':'')+(window.Fx?Fx.detailBtns(r):'')+'<button data-share="zavod-'+esc(r.id)+'" data-title="'+esc(r.name)+'">🔗 Sdílet</button>'+(canWrite?(r.date<=today?'<button data-addvid="'+esc(r.id)+'">🎬 '+(r.video?'Změnit video':'Přidat video')+'</button>':'')+'<button data-edit="'+esc(r.id)+'">Upravit</button><button data-del="zavody/'+esc(r.id)+'">Smazat</button>'+(canWrite&&r.series&&data.zavody.filter(x=>x.series===r.series&&x.date>=r.date).length>1?'<button data-delseries="'+esc(r.series)+'|'+esc(r.date)+'">Smazat tento a další v sérii ('+data.zavody.filter(x=>x.series===r.series&&x.date>=r.date).length+')</button>':'')+'':'')+'<button data-close>Zavřít</button></div><p id="err" role="alert"></p>';
 if(!$('#dlg').open)$('#dlg').showModal();
 $('#dlg').scrollTop=0;
 if(window.Fun)Fun.onDetail(r);
}
const RACE=[['name','Název soutěže','text'],['date','Datum','date'],['cat','Kategorie',['muzi','dorost']],['league','Liga / typ',Object.keys(LEAGUES)],['leagueOther','Jaká liga / soutěž?'],['left','Levý proud (s)','number'],['right','Pravý proud (s)','number'],['np','Neplatný pokus',['ne','ano']],['text','Čas v jiném formátu'],['rank','Umístění','number'],['points','Body','number'],['leagueRank','Ligové umístění (nepovinné)','number'],['variant','Varianta',['','3B','2B']],['daytime','Denní / noční',['','denní','noční']],['surfaceRun','Povrch náběhu',['','Beton','Asfalt','Tartan','Kostky','Tráva','Umělá tráva']],['surface','Povrch tratě',['','Beton','Asfalt','Tartan','Kostky','Tráva','Umělá tráva']],['error','Chyba / zdržení (může být víc)',{multi:['Koš','Náběr','Stroj','Béčka','Rozdělovač','Levý proud','Pravý proud']}],['errWho','Kdo chyboval (může být víc)','members'],['errNotes','Co kdo udělal za chybu nebo zdržení','errnotes'],['kos','Koš v kádi (s)','number'],['voda','Voda z mašiny (s)','number'],['rozd','Voda na rozdělovači (s)','number'],['vystrik','Výstřik (s)','number'],['start','Začátek (nepovinné)'],['kmTam','Km tam','number'],['kmZpet','Km zpět','number'],['fee','Startovné (Kč)','number'],['fuelUse','Průměrná spotřeba (l/100 km)','number'],['coords','Souřadnice místa (nepovinné, např. 49.6053, 18.4377 z mapy). Stačí zadat jednou, příště se pro stejné místo doplní samy.'],['kde','Kde – jak to říct ve větě, i s předložkou (nepovinné, např. „v Morávce“). Prázdné = web to odhadne, stačí jednou pro stejné místo.'],['firstArrive','🐓 Kdo přijel na závod první','member'],['winner','Vítěz závodu (sbor)'],['winTime','Čas vítěze (s), např. 15,48'],['video','Video (odkaz z YouTube, Instagramu…)','url'],['insta','Příspěvek na Instagramu (odkaz)','url'],['note','Poznámka'],['focus','Co se trénovalo a co nešlo'],['utoky','Další útoky (levý/pravý, oddělené středníkem, např. 17,5/18,2; 18/17,9)']];
const MEMBER=[['name','Jméno','text'],['photo','Fotka (nepovinné)','photo'],['squad','Sestava',['','hlavni','zalozni']],['skipAbsence','Docházka a absence',['ne','ano']],['nick','Přezdívka'],['role','Post',['',...POSTS,'Náhradník']],['birth','Datum narození','date'],['since','V týmu od roku (pro odznak Nováček)','number'],['badgesOff','Odznaky',['','vypnuto']],['status','Vztahový status',['','Svobodný','Zadaný','Zasnoubený','Ženatý','Na lovu']],['drink','Oblíbený drink'],['power','Superschopnost'],['instagram','Instagram (https odkaz)','url'],['bio','Něco o něm']];
const BADGE=[['icon','Ikona (emoji)'],['name','Název odznaku','text'],['desc','Popis'],['metric','Automatické přidávání podle','metric'],['threshold','Od kolika','number'],['scope','Počítat za',['kariera','sezona']]];
const QUICK=['name','date','cat','league','leagueOther','left','right','np','rank','error','errWho'];
let cropOut=null;
function startCrop(src){
 const box=$('#f .crop');if(!box)return;box.hidden=false;
 box.innerHTML='<div class="cropbox" aria-label="Výřez fotky, posuňte prstem, přibližte dvěma prsty nebo posuvníkem"><img alt=""></div><label class="czl">Přiblížení<input type="range" min="1" max="4" step="0.01" value="1" aria-label="Přiblížení"></label><p class="mut small">Posuňte fotku prstem nebo myší, přibližte dvěma prsty, kolečkem nebo posuvníkem. Kolečko ukazuje, co bude vidět na kartě.</p>';
 const img=box.querySelector('img'),cb=box.querySelector('.cropbox'),rng=box.querySelector('input');
 let W=0,H=0,z=1,x=0,y=0,B=0;const pts=new Map();let pinch=null;
 const base=()=>Math.max(B/W,B/H);
 const clamp=()=>{const sc=base()*z,w=W*sc,h=H*sc;x=Math.min(0,Math.max(B-w,x));y=Math.min(0,Math.max(B-h,y))};
 const out=()=>{const c=document.createElement('canvas'),N=600,k=N/B,sc=base()*z;c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#121311';g.fillRect(0,0,N,N);g.drawImage(img,x*k,y*k,W*sc*k,H*sc*k);cropOut=c.toDataURL('image/jpeg',.85)};
 const draw=()=>{clamp();const sc=base()*z;img.style.width=W*sc+'px';img.style.height=H*sc+'px';img.style.transform='translate('+x+'px,'+y+'px)';rng.value=z;out()};
 const zoomAt=(nz,cx,cy)=>{nz=Math.min(4,Math.max(1,nz));const r=nz/z;x=cx-(cx-x)*r;y=cy-(cy-y)*r;z=nz;draw()};
 img.onload=()=>{W=img.naturalWidth;H=img.naturalHeight;B=cb.clientWidth;z=1;const sc=base();x=(B-W*sc)/2;y=(B-H*sc)/2;draw();$('#f [data-recrop]')?.removeAttribute('hidden')};
 img.onerror=()=>{box.innerHTML='<p class="err">Fotku se nepodařilo načíst. Zkuste jiný soubor (JPG nebo PNG).</p>'};
 if(typeof src==='string'&&!src.startsWith('data:'))img.crossOrigin='anonymous';
 img.src=typeof src==='string'?src:URL.createObjectURL(src);
 rng.oninput=()=>zoomAt(+rng.value,B/2,B/2);
 cb.addEventListener('wheel',e=>{e.preventDefault();const r=cb.getBoundingClientRect();zoomAt(z*(e.deltaY<0?1.08:1/1.08),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 cb.onpointerdown=e=>{cb.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])};
 cb.onpointermove=e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=cb.getBoundingClientRect(),cx=(a[0]+b[0])/2-r.left,cy=(a[1]+b[1])/2-r.top;if(pinch)zoomAt(z*d/pinch,cx,cy);pinch=d}
  else{x+=e.clientX-prev[0];y+=e.clientY-prev[1];draw()}};
 const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null};cb.onpointerup=up;cb.onpointercancel=up;
}
// Web si pamatuje údaje z minulých ročníků stejného závodu
const nkey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(19|20)\d\d\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const dayFromStart=v=>{v=String(v||'').trim().toLowerCase();if(!v)return '';if(/noc/.test(v))return 'noční';const m=v.match(/^(\d{1,2})[:.]?(\d{2})?/);if(!m)return '';const h=+m[1];return h>=19||h<5?'noční':'denní'};
function rememberRace(rec){
 const f=$('#f');if(!f)return;const nm=f.querySelector('input[name=name]');if(!nm)return;
 const KEYS=['league','leagueOther','start','variant','daytime','surface','surfaceRun','kmTam','kmZpet','coords','kde'];
 const touched=new Set();f.addEventListener('input',e=>{if(e.target.name&&e.target!==nm)touched.add(e.target.name)});f.addEventListener('change',e=>{if(e.isTrusted&&e.target.name&&e.target!==nm)touched.add(e.target.name)});
 const names=[...new Set(data.zavody.filter(r=>r.league!=='Trénink'&&r.name).map(r=>r.name))].sort((a,b)=>a.localeCompare(b,'cs'));
 if(!$('#zavnames')){const dl=document.createElement('datalist');dl.id='zavnames';document.body.appendChild(dl)}
 $('#zavnames').innerHTML=names.map(n=>'<option value="'+esc(n)+'">').join('');nm.setAttribute('list','zavnames');
 let hint=f.querySelector('#memhint');if(!hint){hint=document.createElement('p');hint.id='memhint';hint.className='small mut full';hint.hidden=true;(nm.closest('label')||nm).after(hint)}
 const vEl=f.querySelector('[name=variant]');let autoV=false;
 if(!rec.id&&vEl&&!vEl.value&&[...vEl.options].some(o=>o.value==='2B')){vEl.value='2B';autoV=true}
 const fill=()=>{
  const k=nkey(nm.value);if(!k)return;const prev=data.zavody.filter(r=>r.id!==rec.id&&nkey(r.name)===k&&r.league!=='Trénink').sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  if(!prev){hint.hidden=true;return}const done=[];
  for(const key of KEYS){const el=f.querySelector('[name='+key+']');if(!el||touched.has(key)||el.disabled&&key!=='leagueOther')continue;const pv=String(prev[key]??'').trim();if(!pv)continue;
   const cur=String(el.value||'').trim(),isDefault=!cur||(key==='variant'&&autoV&&cur==='2B')||(key==='league'&&!rec.id&&!String(rec.league||'').trim());if(!isDefault)continue;
   if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===pv))continue;el.value=pv;el.dispatchEvent(new Event('change',{bubbles:true}));done.push(key)}
  const st=f.querySelector('[name=start]'),dtm=f.querySelector('[name=daytime]');if(st&&dtm&&!dtm.value&&!touched.has('daytime')){const d=dayFromStart(st.value);if(d){dtm.value=d;done.push('daytime')}}
  hint.hidden=!done.length;if(done.length)hint.textContent='💾 Doplněno podle minulého ročníku ('+day(prev.date)+'). Klidně přepiš.';
 };
 nm.addEventListener('change',fill);nm.addEventListener('blur',fill);if(!rec.id&&nm.value)fill();else if(rec.id)fill();
 const st=f.querySelector('[name=start]'),dtm=f.querySelector('[name=daytime]');
 if(st&&dtm)st.addEventListener('input',()=>{if(touched.has('daytime'))return;const d=dayFromStart(st.value);if(d)dtm.value=d});
}
function quickPick(full=false){
 const t=new Date(today+'T12:00:00'),wd=(t.getDay()+6)%7,iso=x=>x.toISOString().slice(0,10);
 const from=new Date(t);from.setDate(t.getDate()-wd-1);const to=new Date(t);to.setDate(t.getDate()-wd+6);
 const noRes=r=>!r.np&&!String(r.left??'').trim()&&!String(r.right??'').trim()&&!String(r.rank??'').trim()&&!String(r.text??'').trim();
 const L=data.zavody.filter(r=>r.league!=='Trénink'&&r.date>=iso(from)&&r.date<=iso(to)&&noRes(r)).sort((a,b)=>(a.date+(a.start||'')).localeCompare(b.date+(b.start||'')));
 if(!L.length){full?openForm('zavody',{cat:F.c||'muzi',date:today}):openForm('zavody',{cat:F.c||'muzi',date:today},true);return}
 $('#dlg').innerHTML='<h2>'+(full?'📝 Zapsat útok':'⚡ Rychlý zápis')+'</h2><p class="mut small">Závody tento víkend, které ještě nemají výsledek. Vyber, ke kterému zapisuješ.</p><div class="stack">'+L.map(r=>'<button class="card" style="display:block;width:100%;text-align:left" '+(full?'data-edit':'data-result')+'="'+esc(r.id)+'"><b>'+esc(r.name)+'</b><br><span class="small mut">'+day(r.date)+(startKey(r)?' · '+esc(startKey(r)):'')+' · '+esc(r.league)+' · '+esc(r.cat==='dorost'?'Dorost':'Muži')+'</span></button>').join('')+'</div><div class="row" style="margin-top:12px"><button '+(full?'data-new="zavody"':'data-quicknew')+'>+ Jiný závod (nový zápis)</button><button data-close>Zavřít</button></div>';
 if(!$('#dlg').open)$('#dlg').showModal();
}
// ---------- Kdo co běžel: post jen pro jeden závod (r.posty), post člena v týmu se nemění ----------
const POSTY_BOX='<div class="full pst" data-postbox hidden><p class="mut small">Kdo co běžel <span>(změna platí jen pro tenhle závod)</span></p><div class="pstg"></div><p class="small pstw" role="status"></p></div>';
function postyBox(box,r,ids){
 const vol={...(r.posty||{})},lidi=()=>ids().map(i=>data.tym.find(m=>m.id===i)).filter(Boolean),post=m=>postV({posty:vol},m),jm=m=>m.nick||m.name;
 const hlidej=()=>{
  const l=lidi(),po=POSTS.map(p=>[p,l.filter(m=>post(m)===p)]),dva=po.filter(x=>x[1].length>1),bez=l.filter(m=>!POSTS.includes(post(m))),volne=po.filter(x=>!x[1].length).map(x=>x[0]);
  box.querySelectorAll('[data-post]').forEach(s=>s.closest('.pstr').classList.toggle('dup',dva.some(x=>x[1].some(m=>m.id===s.dataset.post))));
  box.querySelector('.pstw').textContent=[...dva.map(([p,x])=>'⚠️ '+p+' tu má víc lidí: '+x.map(jm).join(', ')+'.'),bez.length&&volne.length?'Bez postu: '+bez.map(jm).join(', ')+'.':'',(dva.length||bez.length)&&volne.length?'Volné: '+volne.join(', ')+'.':''].filter(Boolean).join(' ');
 };
 const kresli=()=>{
  const l=lidi().sort(podlePostu({posty:vol}));box.hidden=!l.length;
  box.querySelector('.pstg').innerHTML=l.map(m=>'<label class="pstr"><span>'+esc(jm(m))+'</span><select data-post="'+esc(m.id)+'">'+opt([...(POSTS.includes(m.role)?[]:[['',m.role||'Bez postu']]),...POSTS.map(p=>[p,p])],POSTS.includes(post(m))?post(m):'')+'</select></label>').join('');hlidej();
 };
 box.addEventListener('change',e=>{const id=e.target.dataset.post;if(!id)return;const m=data.tym.find(x=>x.id===id);if(!e.target.value||e.target.value===(m&&m.role))delete vol[id];else vol[id]=e.target.value;hlidej()});
 kresli();
 return {kresli,uloz(o){const p={};for(const m of lidi())if(POSTS.includes(vol[m.id])&&vol[m.id]!==m.role)p[m.id]=vol[m.id];if(Object.keys(p).length||r.posty)o.posty=p}};
}
function openForm(k,rec={},quick=false){
 armed=false;const isRace=k==='zavody',jedePred=!isRace||quick?[]:window.Sekce?Sekce.kdoJede(rec):going(rec); // kdo podle odpovědí členů přijede
 const poAkci=isRace&&rec.id&&window.Sekce&&zacala(rec),slib=poAkci&&!lineup(rec).length?Sekce.slibili(rec):[]; // zápis po akci: předvyplnit ty, co napsali „přijdu“
 const field=([n,l,t='text'])=>{
  let v=n==='np'?(rec.np?'ano':'ne'):String(rec[n]??'');
  if(!rec.id&&n==='league')v='Pohárová soutěž';
  let input;
  if(t==='photo')input=(isImg(rec[n])?'<img src="'+rec[n]+'" alt="" loading="lazy" decoding="async" style="width:64px;height:64px;object-fit:cover;border-radius:50%">':'')+'<input name="'+n+'" type="file" accept="image/*">'+(isImg(rec[n])?'<span class="checks"><label><input type="checkbox" name="'+n+'_del">Odebrat fotku</label></span>':'');
  else if(t==='textarea')input='<textarea name="'+n+'" rows="7" style="width:100%">'+esc(v)+'</textarea>';
  else if(t==='metric')input='<select name="'+n+'">'+opt(Object.entries(METRICS),v)+'</select>';
  else if(t&&t.multi||t==='members'){const cur=n==='error'?errPosts(rec):errWhos(rec),opts=t==='members'?data.tym.map(m=>[m.id,m.name]):t.multi.map(o=>[o,o]);
   return '<div data-f="'+n+'" class="full"><p class="mut small" style="margin:0 0 4px">'+l+'</p><div class="checks">'+(opts.map(([v2,t2])=>'<label><input type="checkbox" name="'+n+'" value="'+esc(v2)+'"'+(cur.includes(v2)?' checked':'')+'>'+esc(t2)+'</label>').join('')||'<span class="mut small">Nejdřív přidejte členy v záložce Náš tým.</span>')+'</div></div>'}
  else if(t==='errnotes'){const notes=rec.errNotes&&typeof rec.errNotes==='object'?rec.errNotes:{},cur=errWhos(rec);
   return '<div data-f="errNotes" class="full errnotes"><p class="mut small" style="margin:0 0 4px">'+l+' <span class="mut">(nepovinné, ukáže se v detailu závodu)</span></p><div class="errgrid">'+data.tym.map(m=>'<label data-errnote="'+esc(m.id)+'"'+(cur.includes(m.id)?'':' hidden')+'>Co udělal '+esc(m.name)+'<input name="errNote_'+esc(m.id)+'" maxlength="200" placeholder="např. upustil béčko" value="'+esc(notes[m.id]||'')+'"></label>').join('')+'<label class="errall">Co se stalo obecně<input name="errText" maxlength="300" placeholder="např. praskla hadice, nešla nastartovat mašina" value="'+esc(rec.errText||'')+'"></label></div></div>'}
  else if(t==='member')input='<select name="'+n+'">'+opt([['','–'],...data.tym.map(m=>[m.id,m.name])],v)+'</select>';
  else if(Array.isArray(t))input='<select name="'+n+'">'+opt(t.map(o=>[o,n==='squad'?({'':'Podle postu (náhradník = záložní)',hlavni:'Aktuální sestava',zalozni:'Záložní sestava'})[o]:n==='badgesOff'?({'':'Zapnuté (přidávají se podle statistik)',vypnuto:'Vypnuté'})[o]:n==='skipAbsence'?({ne:'Počítat (jen v aktuální sestavě)',ano:'Nepočítat'})[o]:o==='muzi'?'Muži':o==='dorost'?'Dorost':o==='kariera'?'Celou kariéru':o==='sezona'?'Aktuální sezónu':o||'–']),v)+'</select>';
  else input='<input name="'+n+'" type="'+t+'"'+(t==='number'?' step="0.001" min="0"':'')+(n==='kde'?' placeholder="'+esc(rec.name?kdeGuess(rec):'např. v Morávce')+'"':'')+(n==='name'||(n==='title'&&k==='aktuality')||(n==='date'&&k!=='galerie'&&k!=='partneri')?' required':'')+' value="'+esc(v)+'">';
  return '<label data-f="'+n+'">'+l+input+'</label>';
 };
 $('#dlg').innerHTML='<h2>'+(k==='aktuality'?(rec.id?'Upravit aktualitu':'Nová aktualita'):k==='partneri'?(rec.id?'Upravit partnera':'Nový partner'):k==='galerie'?(rec.id?'Upravit položku':'Přidat do galerie'):k==='nastaveni'?'Náklady sezóny '+esc(rec.id):isRace?(rec.id?'Upravit záznam':'Nový záznam'):k==='odznaky'?(rec.id?'Upravit odznak':'Nový odznak'):(rec.id?'Upravit člena':'Nový člen'))+'</h2><form id="f">'+(isRace&&!quick?raceFieldsHtml(field,rec):'')+(isRace&&!quick?[]:isRace?RACE.filter(f=>QUICK.includes(f[0])):k==='galerie'?GALLERY:k==='aktuality'?NEWS:k==='partneri'?PARTNER:k==='nastaveni'?COSTS:k==='odznaky'?BADGE:MEMBER).map(field).join('')+
 (isRace&&!rec.id&&!quick?'<label data-f="repeatUntil" class="full">🔁 Opakovat každý týden až do (nepovinné)<input type="date" name="repeatUntil"><span class="small mut" id="rephint">Nech prázdné, když jde o jeden trénink.</span></label>':'')+
 (k==='tym'&&data.odznaky.some(b=>!metric[b.metric])?'<div class="full"><p class="mut small">Ručně přidělené odznaky</p><div class="checks">'+badges2().filter(b=>!metric[b.metric]).map(b=>'<label data-bezikon><input type="checkbox" name="badges" value="'+esc(b.id)+'"'+(Array.isArray(rec.badges)&&rec.badges.includes(b.id)?' checked':'')+'>'+esc(b.icon||'🎖️')+' '+esc(b.name)+'</label>').join('')+'</div></div>':'')+
 (isRace&&!quick?'<div class="full" data-goingbox><p class="mut small">Kdo jede (docházka předem)</p><div class="checks">'+data.tym.map(m=>{const ne=window.Sekce&&rec.id?Sekce.nejede(rec,m.id):'';return '<label><input type="checkbox" name="going" value="'+esc(m.id)+'"'+(jedePred.includes(m.id)?' checked':'')+'>'+esc(m.name)+(ne?' <span class="small pk-red">('+esc(ne)+')</span>':'')+'</label>'}).join('')+'</div>'+(window.Sekce?'<p class="mut small">Vyplňuje se samo podle toho, co členové napíšou v Přijdu / nepřijdu. Můžeš to i změnit.</p>':'')+'</div>':'')+
 (isRace?'<div class="full"><p class="mut small" data-lineuplbl>Sestava na startu</p><div class="checks">'+(data.tym.slice().sort(podlePostu()).map(m=>{const ne=poAkci?Sekce.nejede(rec,m.id):'';return '<label><input type="checkbox" name="lineup" value="'+esc(m.id)+'"'+(lineup(rec).includes(m.id)||slib.includes(m.id)?' checked':'')+'>'+esc(m.name)+(ne?' <span class="small pk-red">(omluva: '+esc(ne)+')</span>':'')+'</label>'}).join('')||'<span class="mut small">Nejdřív přidejte členy v záložce Náš tým.</span>')+'</div>'+(slib.length?'<p class="small" data-slib><b>Předvyplněno podle toho, kdo napsal „přijdu“.</b> Oprav, kdo nakonec nepřišel, a ulož to.</p>':'')+'</div>'+POSTY_BOX:'')+
 '<div class="row full"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button>'+(!isRace&&k!=='nastaveni'&&rec.id?'<button type="button" data-del="'+k+'/'+esc(rec.id)+'">'+(k==='tym'?'Smazat člena':k==='aktuality'?'Smazat aktualitu':k==='partneri'?'Smazat partnera':k==='galerie'?'Smazat z galerie':'Smazat odznak')+'</button>':'')+'</div><p id="err" class="full" role="alert"></p></form>';
 if(!$('#dlg').open)$('#dlg').showModal();
 if(isRace)rememberRace(rec);
 const posty=isRace&&postyBox($('#f [data-postbox]'),rec,()=>$('#f select[name=league]')?.value==='Trénink'?[]:[...document.querySelectorAll('#f input[name=lineup]:checked')].map(i=>i.value));
 if(posty)$('#f').addEventListener('change',e=>{if(e.target.name==='lineup'||e.target.name==='league')posty.kresli()});
 if(isRace){const npS=$('#f select[name=np]'),et=$('#f input[name=errText]');
  if(npS&&et){const lab=npS.closest('label,[data-f]');const w=document.createElement('label');w.className='full';w.id='npwhy2';w.innerHTML='❌ Důvod NP<input maxlength="300" autocomplete="off" placeholder="např. levý proud nedostřikl, rozpojená spojka">';const wi=w.querySelector('input');wi.value=et.value;(lab||npS).after(w);
   const sync=()=>{w.hidden=npS.value!=='ano'||npS.disabled};sync();npS.addEventListener('change',()=>{sync();if(npS.value==='ano')wi.focus()});
   wi.addEventListener('input',()=>{et.value=wi.value});et.addEventListener('input',()=>{wi.value=et.value});
   $('#f').addEventListener('change',e=>{if(e.target.name==='league')setTimeout(sync)})}}
 if(isRace){const lg=$('#f select[name=league]');
  if(lg){const apply=()=>{const h=RACE_HIDE(lg.value);document.querySelectorAll('#f [data-f]').forEach(l=>{const on=!h.has(l.dataset.f);l.hidden=!on;l.querySelectorAll('input,select,textarea').forEach(i=>i.disabled=!on)});
    const oth=$('#f input[name=leagueOther]');if(oth)oth.required=lg.value==='Jiné';
    const ru=$('#f input[name=repeatUntil]'),dt=$('#f input[name=date]');if(ru&&!ru.dataset.w){ru.dataset.w=1;const hint=()=>{const n=weeklyDates(dt.value,ru.value).length;$('#rephint').textContent=!ru.value?'Nech prázdné, když jde o jeden trénink.':n>1?'Vytvoří se '+n+' tréninků, '+['každou neděli','každé pondělí','každé úterý','každou středu','každý čtvrtek','každý pátek','každou sobotu'][new Date(dt.value+'T12:00').getDay()]+' do '+day(weeklyDates(dt.value,ru.value).pop())+'.':'Datum „až do“ musí být aspoň o týden později než datum tréninku.'};ru.addEventListener('input',hint);dt.addEventListener('input',hint)}
    const ll=$('#f [data-lineuplbl]');if(ll)ll.textContent=lg.value==='Trénink'?'Kdo byl na tréninku (docházka)':'Sestava na startu';
    const gb=$('#f [data-goingbox] p');if(gb)gb.textContent=lg.value==='Trénink'?'Kdo přijde (předem)':'Kdo jede (docházka předem)';
    const nl=$('#f [data-f=name]');if(nl&&nl.firstChild.nodeType===3)nl.firstChild.textContent=lg.value==='Trénink'?'Název tréninku':'Název soutěže'};
   lg.addEventListener('change',apply);apply()}}
 if(isRace){const nm=$('#f input[name=name]'),co=$('#f input[name=coords]');
  if(nm&&co){const hint=document.createElement('span');hint.className='small mut';hint.style.display='block';co.after(hint);
   const fill=()=>{if(co.value.trim()&&!co.dataset.auto)return;const kc=knownCoords(nm.value,rec.id);
    if(kc){co.value=kc.raw;co.dataset.auto='1';hint.textContent='📍 Poloha doplněná podle závodu „'+kc.from.name+'“ ('+day(kc.from.date)+').'}
    else if(co.dataset.auto){co.value='';delete co.dataset.auto;hint.textContent=''}};
   co.addEventListener('input',()=>{delete co.dataset.auto;hint.textContent=''});nm.addEventListener('input',fill);fill()}}
 cropOut=null;const phIn=k==='tym'&&$('#f input[name=photo]');
 if(phIn){phIn.insertAdjacentHTML('afterend','<button type="button" class="small" data-recrop style="margin-top:6px"'+(isImg(rec.photo)?'':' hidden')+'>🔍 Upravit výřez</button><div class="crop" hidden></div>');
  phIn.onchange=()=>{if(phIn.files[0])startCrop(phIn.files[0])};
  $('#f [data-recrop]').onclick=()=>startCrop(rec.photo)}
 $('#f').onsubmit=async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('.pri');if(btn.disabled)return;btn.disabled=true;
  const fd=new FormData(e.target),o={...rec,...Object.fromEntries(fd)};delete o.id;
  for(const [n,,t] of (k==='tym'?MEMBER:k==='galerie'?GALLERY:k==='aktuality'?NEWS:k==='partneri'?PARTNER:[])){
   if(t!=='photo')continue;const f=fd.get(n);delete o[n+'_del'];
   if(k==='tym'&&cropOut&&!fd.get(n+'_del')){o[n]=await storePhoto(cropOut,k);continue}
   if(f&&f.size){try{o[n]=await storePhoto(await shrink(f,k==='tym'?320:k==='partneri'?400:1600,k==='tym'?.82:.8,k==='partneri',1),k)}catch{btn.disabled=false;$('#err').textContent='Fotku se nepodařilo načíst. Zkuste jiný soubor (JPG nebo PNG).';return}}
   else o[n]=fd.get(n+'_del')?'':(rec[n]||'');
  }
  if(isRace){o.error=fd.getAll('error');o.errWho=fd.getAll('errWho');{const en={};for(const id of o.errWho){const t=String(fd.get('errNote_'+id)||'').replace(/\s+/g,' ').trim();if(t)en[id]=t.slice(0,200)}for(const key of Object.keys(o))if(key.startsWith('errNote_'))delete o[key];o.errNotes=en;o.errText=String(o.errText||'').replace(/\s+/g,' ').trim().slice(0,300)}for(const n of RACE_HIDE(o.league))o[n]=n==='np'?'ne':'';o.np=o.np==='ano';o.km=(+o.kmTam||0)+(+o.kmZpet||0);o.lineup=fd.getAll('lineup');posty.uloz(o);if(!quick)o.going=fd.getAll('going')}
  if(k==='tym')o.badges=fd.getAll('badges');
  const id=rec.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const rep=isRace&&!rec.id&&o.league==='Trénink'?weeklyDates(o.date,o.repeatUntil):[];delete o.repeatUntil;
  const odpovedi=async()=>{if(isRace&&!quick&&window.Sekce)await Sekce.predem(id,jedePred,o.going)};
  if(rep.length>1){o.series=id;try{for(const [i,dd] of rep.entries()){await db.doc(k+'/'+(i?id+'-'+i:id)).set(i?{...o,date:dd,lineup:[],going:[],left:'',right:'',focus:'',utoky:''}:o)}await odpovedi();$('#dlg').close()}catch{btn.disabled=false;$('#err').textContent='Uložení se nepovedlo celé. Zkontrolujte kalendář a zkuste to znovu.'}return}
  try{if(rec.id)await odpovedi();await db.doc(k+'/'+id).set(o);if(!rec.id)await odpovedi();$('#dlg').close()}catch{btn.disabled=false;$('#err').textContent='Uložení se nepovedlo. Zkuste to znovu.'}
 };
}
function shrink(file,max,q,white,webp){
 return new Promise((ok,bad)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const g2=c.getContext('2d');if(white){g2.fillStyle='#fff';g2.fillRect(0,0,c.width,c.height)}g2.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);const w=webp?c.toDataURL('image/webp',q):'';ok(/^data:image\/webp/.test(w)?w:c.toDataURL('image/jpeg',q))};img.onerror=()=>bad(new Error('obrázek'));img.src=URL.createObjectURL(file)});
}
const isImg=v=>/^data:image\/(jpeg|png|webp);base64,/.test(String(v||''))||STORE_RE.test(String(v||''));
const menu=on=>{$('#menu').classList.toggle('open',on);$('#shade').hidden=!on};
$('#burger').onclick=()=>menu(true);$('#shade').onclick=()=>menu(false);
document.addEventListener('click',e=>{const z=e.target.closest('[data-zoom]');if(!z)return;const m=data.tym.find(x=>x.id===z.dataset.zoom);if(!m||!isImg(m.photo))return;
 $('#dlg').innerHTML='<div class="lb"><img '+foto(m.photo,'92vw',[828])+' alt="Fotka: '+esc(m.name)+'"></div><div class="row"><b style="flex:1">'+esc(m.name)+'</b><button data-close>Zavřít</button></div>';$('#dlg').showModal()});
document.addEventListener('click',async e=>{
 if(e.target.closest('#menu a'))menu(false);
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.open)openDetail(d.open);
 else if('close' in d)$('#dlg').close();
 else if(d.result)openResult(d.result);
 else if('quick' in d)quickPick();
 else if('fullpick' in d)quickPick(true);
 else if('quicknew' in d)openForm('zavody',{cat:F.c||'muzi',date:today},true);
 else if('summary' in d){if(see('summary'))openSummary()}
 else if('wrapped' in d){if(see('wrapped'))openWrapped()}
 else if('save' in d)saveCard();
 else if('backup' in d)backup();
 else if(d.fold){document.querySelectorAll('details[data-sec]').forEach(x=>x.open=d.fold==='1')}
 else if('ics' in d)exportIcs();
 else if('costs' in d)openForm('nastaveni',{...costsFor(seasonYear()),id:seasonYear()});
 else if(d.new==='partneri'){try{await seedPartners()}catch{}openForm('partneri',{typ:'Sponzor',order:partners().length+1})}
 else if(d.new==='aktuality')openForm('aktuality',{date:today});
 else if(d.new)openForm(d.new,d.new==='zavody'||d.new==='galerie'?{cat:F.c||'muzi',date:today}:{});
 else if(d.news)openForm('aktuality',data.aktuality.find(r=>r.id===d.news));
 else if(d.partner){try{await seedPartners()}catch{}openForm('partneri',partners().find(r=>r.id===d.partner))}
 else if(d.edit)openForm('zavody',data.zavody.find(r=>r.id===d.edit));
 else if(d.badge)openForm('odznaky',data.odznaky.find(r=>r.id===d.badge));
 else if(d.gal)openForm('galerie',data.galerie.find(r=>r.id===d.gal));
 else if(d.member)openForm('tym',data.tym.find(r=>r.id===d.member));
 else if(d.delseries){
  if(armed!==d.delseries){armed=d.delseries;b.textContent='Opravdu smazat všechny?';return}
  const [sid,from]=d.delseries.split('|');try{for(const x of data.zavody.filter(x=>x.series===sid&&x.date>=from))await db.doc('zavody/'+x.id).delete();$('#dlg').close()}catch{b.textContent='Smazání se nepovedlo'}
 }
 else if(d.del){
  if(armed!==d.del){armed=d.del;b.textContent='Opravdu smazat?';return}
  try{await db.doc(d.del).delete();$('#dlg').close()}catch{$('#err').textContent='Smazání se nepovedlo.'}
 }
 else if('planned' in d){planned=!planned;limit=10;render()}
 else if('more' in d){limit+=10;render()}
 else if('today' in d){month=today.slice(0,7);render()}
 else if(d.view){calList=d.view==='1';render()}
 else if(d.kmes){month=d.kmes;render()}
 else if(d.month){const [y,m]=(month||today.slice(0,7)).split('-').map(Number),n=new Date(y,m-1+ +d.month,15);month=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0');render()}
 else if(d.inter){interKey=d.inter;render()}
});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.f){F[d.f]=e.target.value;limit=10;render()}if(d.cmp){cmp[d.cmp]=e.target.value;render()}});
document.addEventListener('input',e=>{if(e.target.id==='q'){F.q=e.target.value;render()}});
addEventListener('hashchange',()=>{if(location.pathname!=='/'&&location.hash)history.replaceState(null,'','/'+location.hash);menu(false);render();scrollTo(0,0);deep()});
// Okno nesmí samo označit výběr nebo datum: na iPhonu by pak klepnutí na ně nabídku neotevřelo.
{const d=$('#dlg'),otevri=d.showModal.bind(d);d.tabIndex=-1;d.showModal=()=>{otevri();const a=document.activeElement;if(a&&d.contains(a)&&a.matches('select,input[type=date],input[type=time]'))d.focus({preventScroll:true})}}
$('#dlg').addEventListener('close',()=>{if(location.hash.startsWith('#zavod-'))history.replaceState(null,'',location.pathname+location.search)});
// --- Supabase: ukládání dat a přihlášení ---
// Knihovna se stahuje souběžně a stránka na ni nečeká: data ke čtení si web bere rovnou (window.__rano v index.html).
let sb=null;
const sbReady=new Promise(ok=>{
 const go=()=>{sb=window.supabase&&window.SDH_CONFIG?.url&&!window.SDH_CONFIG.url.includes('DOPLNTE')?window.supabase.createClient(window.SDH_CONFIG.url,window.SDH_CONFIG.anonKey,{global:{fetch:Nahled.dotaz}}):null;ok(sb)};
 const l=document.getElementById('sblib');
 if(window.supabase||!l)go();else{l.addEventListener('load',go);l.addEventListener('error',()=>ok(null))}
});
const TABLES=['zavody','tym','odznaky','nastaveni','galerie','aktuality','partneri'],OPTIONAL=['aktuality','partneri'];
const SNAP='sdh-data-1',raws={};let dataT=0;
const setRows=(k,rows)=>{raws[k]=JSON.stringify(rows);data[k]=rows.map(r=>({...r.data,id:r.id}));ready[k]=true};
const saveSnap=()=>{try{localStorage.setItem(SNAP,JSON.stringify({t:Date.now(),d:Object.fromEntries(TABLES.map(k=>[k,JSON.parse(raws[k]||'[]')]))}))}catch{}};
async function fetchRows(k){
 const r=window.__rano&&window.__rano[k];
 if(r){delete window.__rano[k];try{const x=await r;if(Array.isArray(x))return x}catch{}}
 const c=sb||await sbReady;if(!c)throw new Error('offline');
 const {data:rows,error}=await c.from(k).select('id,data');if(error)throw error;return rows||[];
}
async function load(k){try{setRows(k,await fetchRows(k));saveSnap();render()}catch{}}
// Rozepsaný formulář přímo na stránce (nábor, tip…) překreslení nesmí smazat.
// rozepsaný formulář nebo políčko, ve kterém člověk právě je: stránka se pod rukama nesmí překreslit
const rozepsano=()=>!!document.activeElement?.matches('#view :is(input,textarea,select):not(#q)')||[...document.querySelectorAll('#view :is(input,textarea)')].some(e=>e.id!=='q'&&!e.dataset.f&&(e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.type!=='range'&&e.type!=='file'&&e.value!==e.defaultValue));
let obnova=false;
async function refreshAll(){
 if(obnova||!dataT)return;obnova=true;
 try{
  if(new Date().toLocaleDateString('sv-SE')!==today&&!rozepsano()&&!$('#dlg')?.open){location.reload();return}
  const l=await Promise.all(TABLES.map(k=>fetchRows(k).then(r=>[k,r],()=>null)));let ch=false;
  for(const x of l)if(x&&JSON.stringify(x[1])!==raws[x[0]]){setRows(x[0],x[1]);ch=true}
  if(l.every(Boolean)){dataT=Date.now();saveSnap()}
   if(ch){if(window.Zive)Zive.prekresli(true);else if(!rozepsano())render()}
 }finally{obnova=false}
}
// Části webu, které se stahují, až když jsou potřeba. Po nasazení mají jiná jména (window.__B, viz nastroje/sestav.mjs).
const casti={};
function need(...src){
 return Promise.all(src.map(f=>casti[f]||(casti[f]=new Promise((ok,bad)=>{const e=document.createElement('script');e.src=(window.__B&&window.__B[f])||f;e.async=false;e.onload=ok;e.onerror=()=>{delete casti[f];e.remove();bad(new Error(f))};document.head.append(e)}))));
}
const needThen=(...src)=>need(...src).then(()=>{if(!rozepsano())render()},()=>document.querySelectorAll('#view [data-ceka]').forEach(e=>e.textContent='Tuhle část se nepodařilo načíst. Zkontroluj připojení a otevři ji znovu.'));
const SPRAVA=['js/logy.js','js/qr.js','js/hromadne.js','js/rozpis.js','js/sprava.js'],TRENER=['js/trener.js','js/stopky.js'];
downloads={save:async({filename,data:d})=>{const blob=d instanceof Blob?d:new Blob([d]);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
let kdoJe='';                                          // komu je web právě ukázaný; obnovení přihlášení nic nepřekresluje
async function checkAdmin(){
 let w=false;
 if(session){const {data:rows}=await sb.from('admins').select('email').eq('email',session.user.email);w=!!rows?.length}
 // v náhledu se správce na chvíli stane členem (js/nahled.js)
 const nahled=Nahled.over(w,!!session);canWrite=w&&!nahled;w=canWrite;
 if(session){
  if(w)needThen(...SPRAVA);
  render();
  try{await need('js/pokuty.js','js/clenove.js','js/sekce.js','js/tymove.js');await Pokuty.init()}catch{}
 }
 render();
}
async function logout(){
 // lokální odhlášení nezávisí na síti (na mobilu se serverové odhlášení občas nedokončí a účet zůstal přihlášený)
 try{await sb.auth.signOut({scope:'local'})}catch{}
 try{for(const k of Object.keys(localStorage))if(/^sb-.+-auth-token/.test(k))localStorage.removeItem(k)}catch{}
 session=null;kdoJe='';try{window.Pokuty&&Pokuty.reset&&Pokuty.reset();window.Clenove&&Clenove.reset();window.Sekce&&Sekce.reset();window.Tymove&&Tymove.reset();window.Admin&&Admin.reset()}catch{}
 checkAdmin();
}
// přihlášení, registrace a nové heslo: js/ucet.js
document.addEventListener('click',e=>{if(e.target.closest('[data-login]'))openLogin()});
