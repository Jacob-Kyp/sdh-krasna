// ---------- 📜 Logy: kdo kdy co na webu změnil (jen pro správce) ----------
// Záznamy zapisuje sama databáze (triggery), web je jen čte. Číst je smí jen správci.
(()=>{
const SEC='📜 Logy',PAGE=50;
const L={rows:null,loading:false,more:false,f:'vse',q:'',err:'',pub:null,msg:''};
const client=()=>{try{return typeof sb!=='undefined'?sb:null}catch{return null}};

// Popisky polí bereme z formulářů webu, ať jsou v logu stejné jako tam.
const lbl=a=>Object.fromEntries((Array.isArray(a)?a:[]).map(([k,l])=>[k,String(l).split(/ \(| – |, např/)[0]]));
let LBLc=null;
const LBL=()=>LBLc||(LBLc={
 zavody:{...lbl(typeof RACE!=='undefined'?RACE:[]),lineup:'Sestava na startu',posty:'Kdo co běžel',going:'Kdo jede',rozbor:'Rozbor AI Trenéra',insta:'Instagram',kde:'Kde',odhad:'Odhad, kdy poběžíme',sraz:'Sraz',utoky_list:'Útoky v deníku'},
 tym:lbl(typeof MEMBER!=='undefined'?MEMBER:[]),galerie:lbl(typeof GALLERY!=='undefined'?GALLERY:[]),
 aktuality:lbl(typeof NEWS!=='undefined'?NEWS:[]),partneri:lbl(typeof PARTNER!=='undefined'?PARTNER:[]),
 odznaky:{icon:'Ikona',name:'Název',desc:'Popis',metric:'Co se počítá',threshold:'Hranice',scope:'Rozsah',order:'Pořadí'},
 hlasky:{text:'Text',kdo:'Kdo to řekl',kdy:'Kdy',schvaleno:'Schváleno'},
 hra:{jmeno:'Jméno',ms:'Čas (ms)'},skore:{jmeno:'Jméno',ms:'Čas (ms)'},tipy:{jmeno:'Jméno',cas:'Čas (s)'},
 pokuty:{clen:'Člen',nazev:'Název',castka:'Částka',datum:'Datum',poznamka:'Poznámka',stav:'Stav',zaplaceno:'Zaplaceno dne',katalogId:'Položka sazebníku',zavod:'Závod',zdroj:'Původ',potvrzeno:'Potvrzeno dne',puvodne:'Původní částka',zolikDne:'Žolík použit'},
 vystroj:{name:'Popis',typ:'Druh',vel:'Velikost',inv:'Inventární číslo',clen:'Člen',od:'Přiděleno dne',vraceno:'Vráceno dne',dalsi:'Příští kontrola',stav:'Stav',pozn:'Poznámka',kontroly:'Kontroly a výměny',historie:'Kdo ji měl dřív'},
 ucast:{clen:'Člen',stav:'Přijde',pozde:'Pozdní omluva'},
 pokladna:{typ:'Typ',castka:'Částka',datum:'Datum',popis:'Popis'},
 pokuty_katalog:{nazev:'Název',popis:'Popis',castka:'Částka',auto:'Navrhovat automaticky',predem:'Kolik dní předem se omluvit',poradi:'Pořadí',od:'Návrhy od data'},
 nastaveni:typeof VIS!=='undefined'?Object.fromEntries(VIS.flatMap(([,l])=>l)):{}
});
const CO={zavody:'závod',tym:'člena týmu',galerie:'položku v galerii',aktuality:'aktualitu',partneri:'partnera',odznaky:'odznak',nastaveni:'nastavení',hlasky:'hlášku',tipy:'tip',hra:'výsledek reakční hry',skore:'skóre ve hře',hlasy:'hlas v anketě',nabor:'zájemce o nábor',zpetna_vazba:'zpětnou vazbu',pokuty:'pokutu',pokladna:'záznam v pokladně',pokuty_katalog:'položku sazebníku pokut',pokuty_ucty:'účet člena pro pokuty',vystroj:'výstroj',pokuty_namitky:'nesouhlas s pokutou',fotky_clenu:'fotku ke schválení',zimni_vyzva:'trénink do zimní výzvy',ankety:'anketu',ucast:'odpověď',vystroj_podpisy:'podpis výstroje',vystroj_vraceni:'vrácení výstroje',pravidla:'pravidla týmu',pravidla_souhlas:'potvrzení pravidel',nepritomnosti:'nepřítomnost'};
const NAST={zobrazeni:'Co uvidí návštěvníci',cil:'Cíl sezóny',onas:'O nás',memfoto:'Fotky do memů',oscary:'Hasičské Oscary',zabava:'Zábava',zaloha:'Záloha dat',nabor_form:'Formulář náboru',vazba_form:'Formulář zpětné vazby',banery:'Úvodní banery'};
const UNDO=['zavody','tym','odznaky','nastaveni','galerie','aktuality','partneri'];
const ICON={pridani:'➕',uprava:'✏️',smazani:'🗑️',prihlaseni:'🔑'};

const who=k=>k==null?'<span class="log-who" title="Někdo bez přihlášení">👤 Návštěvník</span>'
 :k==='mimo web'?'<span class="log-who" title="Změna přímo v databázi, třeba uložení z AI Trenéra nebo úprava od Clauda">🤖 Mimo web</span>'
 :k==='server'?'<span class="log-who">⚙️ Server</span>'
 :'<b class="log-who" title="'+esc(k)+'">'+esc(String(k).split('@')[0])+'</b>';
const isoDay=s=>String(s||'').replace(/\((\d{4}-\d\d-\d\d)\)/,(m,d)=>'('+day(d)+')');
const race=id=>(data.zavody||[]).find(r=>r.id===id);
const member=id=>(data.tym||[]).find(m=>m.id===id);
function what(r){
 const t=r.tabulka,id=r.zaznam,n=isoDay(r.nazev||id||'');
 if(t==='zavody'&&race(id))return '<a href="#zavod-'+esc(id)+'">'+esc(n)+'</a>';
 if(t==='tym'&&member(id))return '<a href="#clen-'+esc(id)+'">'+esc(n)+'</a>';
 if(t==='zpetna_vazba')return '';
 if(t==='nastaveni')return '„'+esc(NAST[id]||id)+'“';
 return n?'<b>'+esc(n)+'</b>':'';
}
const onRace=id=>{const r=race(id);return r?' na závod <a href="#zavod-'+esc(id)+'">'+esc(r.name)+'</a>':''};
function line(r){
 const t=r.tabulka,a=r.akce,z=r.zmeny||{};
 if(a==='prihlaseni')return who(r.kdo)+' se přihlásil';
 if(t==='nastaveni'&&r.zaznam==='zaloha'&&a!=='smazani')return who(r.kdo)+' stáhl zálohu dat';
 if(t==='tipy'&&a==='pridani')return who(r.kdo)+' poslal tip <b>'+esc(r.nazev)+'</b>'+onRace(r.zaznam);
 if(t==='tipy'&&a==='smazani')return who(r.kdo)+' smazal tip <b>'+esc(r.nazev)+'</b>'+onRace(r.zaznam);
 if(t==='hlasky'&&a==='pridani'&&r.kdo==null)return who(null)+' navrhl hlášku „'+esc(r.nazev)+'“';
 if(t==='hlasky'&&a==='uprava'&&Array.isArray(z.schvaleno)&&z.schvaleno[1]===true)return who(r.kdo)+' schválil hlášku „'+esc(r.nazev)+'“';
 if(t==='pokuty'&&a==='uprava'&&Array.isArray(z.stav)&&z.stav[1]==='zolik')return who(r.kdo)+' použil žolíka na pokutu <b>'+esc(r.nazev||'')+'</b>';
 if(t==='pokuty'&&a==='uprava'&&Array.isArray(z.stav)){const to=z.stav[1];return who(r.kdo)+' '+(to==='zaplacena'?'označil jako zaplacenou':to==='zamitnuta'?'zamítl':to==='potvrzena'&&z.stav[0]==='zaplacena'?'vrátil platbu u':'změnil stav u')+' pokut'+(to==='zaplacena'?'u':to==='zamitnuta'?'u':'y')+' <b>'+esc(r.nazev||'')+'</b>'}
 if(t==='ucast')return who(r.kdo)+(a==='smazani'?' zrušil odpověď: <b>':' zapsal: <b>')+esc(isoDay(r.nazev))+'</b>';
 if(t==='vystroj_podpisy')return who(r.kdo)+' podepsal převzetí výstroje: <b>'+esc(r.nazev)+'</b>';
 if(t==='vystroj_vraceni')return who(r.kdo)+' převzal zpět výstroj: <b>'+esc(r.nazev)+'</b>';
 if(t==='pravidla')return who(r.kdo)+' vydal pravidla týmu';
 if(t==='pravidla_souhlas')return who(r.kdo)+' potvrdil pravidla týmu: <b>'+esc(r.nazev)+'</b>';
 if(t==='nepritomnosti')return who(r.kdo)+(a==='smazani'?' zrušil nepřítomnost: <b>':' zadal nepřítomnost: <b>')+esc(isoDay(r.nazev).replace(/\(([^)]*)\) – \(([^)]*)\)/,'$1 – $2'))+'</b>';
 if(t==='nastaveni'&&/^liga-/.test(r.zaznam||'')){const m=/^liga-(.+)-(\d{4})-(muzi|dorost)$/.exec(r.zaznam);return who(r.kdo)+(a==='smazani'?' smazal':' upravil')+' tabulku ligy <b>'+esc(m?m[1].toUpperCase().replace(/-/g,' ')+' '+m[2]+(m[3]==='dorost'?', dorost':''):r.zaznam)+'</b>'}
 const verb={pridani:'přidal',uprava:'upravil',smazani:'smazal'}[a]||a;
 return who(r.kdo)+' '+verb+' '+(CO[t]||esc(t))+' '+what(r);
}
function val(k,v,t,id){
 if(t==='nastaveni'&&id==='zobrazeni'&&(typeof v==='boolean'||v==='tym'))return v==='tym'?'👥 jen tým':v?'👁️ vidí':'🙈 skryto';
 if(v==null||v==='')return '<span class="mut">–</span>';
 if(v===true)return 'ano';if(v===false)return 'ne';
 if(k==='odhad'&&v&&typeof v==='object')return esc('číslo '+v.cislo+', '+String(v.tempo).replace('.',',')+' min na tým'+(v.start?', začátek '+v.start:'')+(v.ted?', běželo číslo '+v.ted:''));
 if(t==='vystroj'&&Array.isArray(v))return v.length?esc(v.map(x=>k==='kontroly'?day(x.d)+' '+x.co+(x.p?' ('+x.p+')':''):(x.jmeno||'?')+(x.od||x.do?' '+(x.od?day(x.od):'?')+' – '+(x.do?day(x.do):'?'):'')).join('; ')):'<span class="mut">–</span>';
 if(k==='posty'&&typeof v==='object'){const e=Object.entries(v);return e.length?esc(e.map(([i,p])=>(member(i)?.name||'?')+': '+p).join(', ')):'<span class="mut">–</span>'}
 if(t==='nastaveni'&&v&&Array.isArray(v.radky)){const n=v.radky[v.nas];return esc('po závodě '+(v.nazev||'?')+(n?': '+n.p+'. místo':'')+' ('+v.radky.length+' týmů)')}
 if(typeof v==='object')return '<code>'+esc(JSON.stringify(v).slice(0,160))+'</code>';
 const s=String(v),m=member(s);if(m)return esc(m.name);
 const ids=s.split(',').map(x=>x.trim());if(ids.length>1&&ids.every(member))return esc(ids.map(x=>member(x).name).join(', '));
 if(/^\d{4}-\d\d-\d\d$/.test(s))return day(s);
 if(k==='cat')return s==='muzi'?'Muži':s==='dorost'?'Dorost':esc(s);
 if(/^\d+\.\d+$/.test(s))return s.replace('.',',');
 if(/^https:\/\/[^\s"'<>]+$/.test(s))return '<a href="'+esc(s)+'" target="_blank" rel="noopener">'+esc(s.replace(/^https:\/\/(www\.)?/,'').slice(0,40))+(s.length>48?'…':'')+'</a>';
 return esc(s.length>160?s.slice(0,160)+'…':s);
}
function changes(r){
 const z=r.zmeny;if(r.akce!=='uprava'||!z||typeof z!=='object')return '';
 const lb=LBL()[r.tabulka]||{};
 return '<ul class="log-ch">'+Object.entries(z).map(([k,v])=>{
  const em=/^errNotes\.(.+)$/.exec(k),pm=/^posty\.(.+)$/.exec(k),name=esc(em?'Co udělal '+(member(em[1])?.name||'?'):pm?'Post v závodě, '+(member(pm[1])?.name||'?'):lb[k]||k.replace(/\./g,' › '));
  if(Array.isArray(v))return '<li><b>'+name+'</b>: <span class="log-old">'+val(k,v[0],r.tabulka,r.zaznam)+'</span> → '+val(k,v[1],r.tabulka,r.zaznam)+'</li>';
  const p=Array.isArray(v?.['+'])?v['+']:[],m=Array.isArray(v?.['-'])?v['-']:[];
  if(!p.length&&!m.length)return '<li><b>'+name+'</b>: změněné pořadí</li>';
  return '<li><b>'+name+'</b>: '+(p.length?'<span class="log-add">+ '+p.map(x=>val(k,x,r.tabulka,r.zaznam)).join(', ')+'</span>':'')+(p.length&&m.length?' · ':'')+(m.length?'<span class="log-del">− '+m.map(x=>val(k,x,r.tabulka,r.zaznam)).join(', ')+'</span>':'')+'</li>';
 }).join('')+'</ul>';
}
function deleted(r){
 if(r.akce!=='smazani'||!r.pred||typeof r.pred!=='object')return '';
 const lb=LBL()[r.tabulka]||{},rows=Object.entries(r.pred).filter(([k,v])=>v!==''&&v!=null&&!(Array.isArray(v)&&!v.length)).slice(0,14);
 return rows.length?'<ul class="log-ch">'+rows.map(([k,v])=>'<li><b>'+esc(lb[k]||k)+'</b>: '+(Array.isArray(v)?v.map(x=>val(k,x,r.tabulka,r.zaznam)).join(', '):val(k,v,r.tabulka,r.zaznam))+'</li>').join('')+'</ul>':'';
}
function undoBtn(r){
 if(!r.pred||!UNDO.includes(r.tabulka)||!r.zaznam)return '';
 const now=(data[r.tabulka]||[]).some(x=>x.id===r.zaznam);
 if(r.akce==='smazani')return now?'<p class="small mut">Tenhle záznam už na webu zase je.</p>':'<button class="small" data-logundo="'+esc(r.id)+'">↩ Obnovit smazaný záznam</button>';
 if(r.akce==='uprava'&&now)return '<button class="small" data-logundo="'+esc(r.id)+'">↩ Vrátit stav před touto změnou</button>';
 return '';
}
const hhmm=c=>new Date(c).toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Prague'});
const dkey=c=>new Date(c).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
function dayHead(k){
 const t=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'}),y=new Date(Date.now()-864e5).toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
 if(k===t)return 'Dnes';if(k===y)return 'Včera';
 const wd=new Date(k+'T12:00:00').toLocaleDateString('cs-CZ',{weekday:'short'});return wd+' '+day(k);
}
const plain=h=>String(h).replace(/<[^>]*>/g,' ').replace(/&#(\d+);/g,(m,c)=>String.fromCharCode(+c)).replace(/\s+/g,' ').toLowerCase();
function body(){
 if(L.err)return '<p class="err">Logy se nenačetly ('+esc(L.err)+'). Zkus to za chvíli znovu.</p><button class="small" data-logref>↻ Zkusit znovu</button>';
 if(!L.rows)return '<p class="mut">Načítám…</p>';
 const q=L.q.trim().toLowerCase();
 const items=L.rows.filter(r=>!(r.tabulka==='pokladna'&&String(r.zaznam||'').startsWith('p-'))).map(r=>({r,h:line(r)})).filter(x=>!q||plain(x.h+' '+(x.r.kdo||'')+' '+(x.r.nazev||'')+' '+JSON.stringify(x.r.zmeny||'')).includes(q));
 let out='',last='';
 for(const {r,h} of items){
  const k=dkey(r.cas);if(k!==last){out+='<h3 class="log-day">'+esc(dayHead(k))+'</h3>';last=k}
  const det=changes(r)+deleted(r),u=undoBtn(r),n=r.akce==='uprava'&&r.zmeny?Object.keys(r.zmeny).length:0;
  const head='<span class="log-t">'+hhmm(r.cas)+'</span><span class="log-i" aria-hidden="true">'+(ICON[r.akce]||'•')+'</span><span class="log-l">'+h+(n?' <span class="mut small">· '+n+(n===1?' změna':n<5?' změny':' změn')+'</span>':'')+'</span>';
  out+=det||u?'<details class="log-r"><summary>'+head+'</summary><div class="log-d">'+det+u+'</div></details>':'<div class="log-r">'+head+'</div>';
 }
 if(!items.length)out='<p class="mut">'+(q?'Nic takového v načtených záznamech není.':'Zatím tu nic není. Jakmile někdo něco na webu změní nebo se přihlásí, objeví se to tady.')+'</p>';
 return (L.msg?'<p class="small" role="status">'+esc(L.msg)+'</p>':'')+out+(L.loading?'<p class="mut">Načítám…</p>':L.more?'<div class="row"><button data-logmore>Načíst starší</button></div>':'');
}
const pubHtml=()=>L.pub==null?'':L.pub;
function paint(){const b=document.getElementById('logbox');if(b)b.innerHTML=body();const p=document.getElementById('logpub');if(p)p.innerHTML=pubHtml()}
async function load(more,keepMsg){
 const c=client();if(!c||L.loading)return;L.loading=true;L.err='';if(!more&&!keepMsg)L.msg='';paint();
 const from=more&&L.rows?L.rows.length:0;
 let q=c.from('logy').select('*').order('cas',{ascending:false}).range(from,from+PAGE-1);
 if(L.f==='sprava')q=q.not('kdo','is',null).neq('akce','prihlaseni');
 else if(L.f==='smazani')q=q.eq('akce','smazani');
 else if(L.f==='prihlaseni')q=q.eq('akce','prihlaseni');
 else if(L.f==='navstevnici')q=q.is('kdo',null);
 try{const {data:rows,error}=await q;if(error)throw error;L.rows=more&&L.rows?[...L.rows,...rows]:rows;L.more=rows.length===PAGE}
 catch(e){L.err=e?.message||e?.code||'chyba';if(!more)L.rows=null}
 L.loading=false;paint();
}
async function loadPub(){
 const c=client();if(!c)return;const since=new Date(Date.now()-7*864e5).toISOString();
 const T=[['fandeni','fandění'],['tipy','tipy'],['hra','reakční hra'],['skore','terč a savice'],['hlasky','návrhy hlášek'],['hlasky_srdce','srdíčka']];
 const res=await Promise.all(T.map(async([t,l])=>{try{const {count,error}=await c.from(t).select('id',{count:'exact',head:true}).gte('created_at',since);return error?null:[l,count||0]}catch{return null}}));
 const ok=res.filter(Boolean);
 L.pub=ok.length?'👥 Návštěvníci za posledních 7 dní: '+ok.map(([l,n])=>esc(l)+' <b>'+n+'</b>').join(' · '):'';paint();
}
function card(){
 if(!canWrite){L.rows=null;L.pub=null;return ''}
 const open=typeof secState==='function'&&secState().includes(SEC);
 if(open&&!L.rows&&!L.loading&&!L.err)queueMicrotask(()=>{load();if(L.pub==null)loadPub()});
 const opt=[['vse','Všechno'],['sprava','Změny od správců'],['smazani','Jen smazané'],['prihlaseni','Přihlášení'],['navstevnici','Od návštěvníků (tipy, hlášky)']];
 return foldSec(SEC,'<p class="mut small">Kdo kdy co na webu přidal, upravil nebo smazal a kdo se přihlásil. Vidí to jen správci. Zapisuje to sama databáze, takže se to nedá obejít ani z webu smazat. Záznamy starší než rok se mažou samy.</p>'+
  '<div class="row log-f"><label class="small">Zobrazit<select id="logf">'+opt.map(([v,t])=>'<option value="'+v+'"'+(L.f===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
  '<label class="small log-q">Hledat<input id="logq" type="search" placeholder="jméno, závod, pole…" value="'+esc(L.q)+'"></label><button class="small" data-logref title="Načíst nejnovější">↻ Obnovit</button></div>'+
  '<p class="small mut" id="logpub">'+pubHtml()+'</p><div id="logbox" aria-live="polite">'+body()+'</div>');
}
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details[data-sec]')&&d.dataset.sec===SEC&&d.open&&canWrite){if(!L.rows&&!L.loading)load();if(L.pub==null)loadPub()}},true);
document.addEventListener('change',e=>{if(e.target.id==='logf'){L.f=e.target.value;L.rows=null;load()}});
document.addEventListener('input',e=>{if(e.target.id==='logq'){L.q=e.target.value;const b=document.getElementById('logbox');if(b)b.innerHTML=body()}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-logmore],[data-logref],[data-logundo]');if(!b||!canWrite)return;
 if('logmore' in b.dataset)return load(true);
 if('logref' in b.dataset){L.pub=null;load();loadPub();return}
 const r=(L.rows||[]).find(x=>String(x.id)===b.dataset.logundo);if(!r)return;
 if(armed!=='log'+r.id){armed='log'+r.id;b.textContent=r.akce==='smazani'?'Opravdu obnovit?':'Opravdu vrátit? Přepíše to i pozdější změny tohohle záznamu';b.classList.add('pri');return}
 armed=false;b.disabled=true;b.textContent='Ukládám…';
 try{await db.doc(r.tabulka+'/'+r.zaznam).set(r.pred);L.msg=r.akce==='smazani'?'✓ Záznam je zpátky na webu.':'✓ Vráceno do stavu před změnou.';L.rows=null;load(false,true)}
 catch{b.disabled=false;b.classList.remove('pri');b.textContent='Nepovedlo se, zkus to znovu'}
});
// ---------- „Naposledy upravil…“ u závodů a pokut (jen správci) ----------
const LAST={};
async function lastMap(t){
 const c=LAST[t];if(c&&Date.now()-c.at<60000)return c.m;
 const cl=client();if(!cl)return {};
 let m={};
 try{const {data:r}=await cl.from('logy').select('cas,kdo,akce,zaznam').eq('tabulka',t).order('cas',{ascending:false}).limit(500);
  (r||[]).forEach(x=>{if(!m[x.zaznam])m[x.zaznam]=x})}catch{}
 LAST[t]={at:Date.now(),m};return m;
}
const ago=c=>{const d=new Date(c),k=dkey(c),t=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
 return (k===t?'dnes':new Date(c).toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Europe/Prague'}))+' v '+hhmm(c)};
const who2=k=>!k?'neznámý':k==='mimo web'?'mimo web':String(k).split('@')[0];
const stamp=(t,id)=>canWrite?'<span class="log-last small mut" data-loglast="'+esc(t)+'" data-logid="'+esc(id)+'"></span>':'';
async function fill(){
 if(!canWrite)return;
 const els=[...document.querySelectorAll('[data-loglast]:not([data-logdone])')];if(!els.length)return;
 const by={};els.forEach(e=>{(by[e.dataset.loglast]=by[e.dataset.loglast]||[]).push(e)});
 for(const t of Object.keys(by)){const m=await lastMap(t);by[t].forEach(e=>{e.dataset.logdone='1';const x=m[e.dataset.logid];
  e.textContent=x?'✏️ '+(x.akce==='pridani'?'Přidal ':'Naposledy upravil ')+who2(x.kdo)+' · '+ago(x.cas):''})}
}
let ft=0;new MutationObserver(()=>{clearTimeout(ft);ft=setTimeout(fill,150)}).observe(document.body,{childList:true,subtree:true});
window.Logy={card,stamp};
})();
