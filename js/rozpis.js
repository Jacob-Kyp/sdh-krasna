// ---------- Rozpis sezóny: všechny závody roku v jedné tabulce (doplňuje se sám z kalendáře) + ukládání tabulek do Excelu ----------
(()=>{
// ===== malý zapisovač souborů .xlsx (bez cizích knihoven) =====
const enc=new TextEncoder();
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=~0>>>0;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return (~c)>>>0}})();
function zip(files){
 const parts=[],dir=[];let off=0;
 const h=(sig,rest)=>{const a=[];const w=(v,n)=>{for(let i=0;i<n;i++)a.push((v>>>(8*i))&255)};w(sig,4);rest.forEach(([v,n])=>w(v,n));return new Uint8Array(a)};
 for(const [name,txt] of files){
  const n=enc.encode(name),d=enc.encode(txt),c=CRC(d),spol=[[0x0800,2],[0,2],[0,2],[0x5A21,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
  const l=h(0x04034b50,[[20,2],...spol]);parts.push(l,n,d);
  dir.push(h(0x02014b50,[[20,2],[20,2],...spol,[0,2],[0,2],[0,2],[0,4],[off,4]]),n);off+=l.length+n.length+d.length;
 }
 const size=dir.reduce((s,x)=>s+x.length,0);
 return new Blob([...parts,...dir,h(0x06054b50,[[0,2],[0,2],[files.length,2],[files.length,2],[size,4],[off,4],[0,2]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const X=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colN=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
const serial=d=>Math.round((Date.parse(d+'T00:00:00Z')-Date.UTC(1899,11,30))/864e5);
// styly: 0 nic, 1 hlavička, 2 text, 3 datum, 4 čas 0,00, 5 nadpis, 6 procenta, 7 celé číslo
const STY='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="d/m/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDE68A"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9CA3AF"/></left><right style="thin"><color rgb="FF9CA3AF"/></right><top style="thin"><color rgb="FF9CA3AF"/></top><bottom style="thin"><color rgb="FF9CA3AF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="2" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf fontId="2" applyFont="1"/><xf numFmtId="9" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="1" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
function cell(c,ref){
 if(c==null)return '';let v=c,s=2;if(typeof c==='object'){v=c.v;s=c.s??2}
 if(s===3&&/^\d{4}-\d\d-\d\d$/.test(v||''))return '<c r="'+ref+'" s="3"><v>'+serial(v)+'</v></c>';
 if(typeof v==='number'&&isFinite(v))return '<c r="'+ref+'" s="'+(s===2?7:s)+'"><v>'+v+'</v></c>';
 return v===''||v==null?'<c r="'+ref+'" s="'+s+'"/>':'<c r="'+ref+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+X(v)+'</t></is></c>';
}
// list: {jmeno, sirky:[…], nadpis, hlava:[…], radky:[[…]], jedna: vejít na jednu stránku, navysku}
function xlsx(listy){
 const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/',R=NS+'officeDocument/2006/relationships';
 const sheets=listy.map(l=>{
  const rows=[[{v:l.nadpis,s:5}],l.hlava.map(v=>({v,s:1})),...l.radky],vyska=l.vyska||22;
  return H+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>'+l.sirky.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+
   rows.map((r,i)=>'<row r="'+(i+1)+'" ht="'+(i===0?26:vyska)+'" customHeight="1">'+r.map((c,j)=>cell(c,colN(j)+(i+1))).join('')+'</row>').join('')+'</sheetData><autoFilter ref="A2:'+colN(l.hlava.length-1)+(rows.length)+'"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="'+(l.navysku?'portrait':'landscape')+'" fitToWidth="1" fitToHeight="'+(l.jedna?1:0)+'"/></worksheet>'});
 const jm=listy.map(l=>l.jmeno.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31));
 return zip([['[Content_Types].xml',H+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
  ['_rels/.rels',H+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',H+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheets>'+jm.map((n,i)=>'<sheet name="'+X(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',H+'<Relationships xmlns="'+NS+'package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId99" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],
  ['xl/styles.xml',STY],...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',s])]);
}

// ===== stránka Rozpis sezóny =====
const DNY=['ne','po','út','st','čt','pá','so'];
const vsechny=()=>races().filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.date||''));
const roky=()=>[...new Set(vsechny().map(r=>r.date.slice(0,4)))].sort();
function rok(){
 const m=/^#?rozpis-(\d{4})$/.exec(location.hash.slice(1));if(m)return m[1];
 const nx=vsechny().find(r=>r.date>=today);return nx?nx.date.slice(0,4):roky().pop()||today.slice(0,4);
}
const rada=y=>vsechny().filter(r=>r.date.startsWith(y)&&(!F.c||(r.cat||'muzi')===F.c));
const zac=r=>r.start==='noc'?'noční':r.start||'';
const den=r=>DNY[new Date(r.date+'T12:00').getDay()]+' '+day(r.date);
const misto=r=>+r.rank>0?r.rank+'.':'';
const zaklad=()=>data.tym.filter(m=>!skipAbs(m)),stridaci=()=>data.tym.filter(skipAbs);
const chybeli=r=>{const l=lineup(r);return l.length?zaklad().filter(m=>!l.includes(m.id)):null};
const chybTxt=r=>{const c=chybeli(r);return c?c.length?c.map(m=>m.name).join(', '):'nikdo':''};
const casTxt=r=>ran(r)?r.np?'NP':r.text?String(r.text):time(r)==null?'':sec(+r.left>=+r.right?r.left:r.right):'';
const jmZav=r=>r.name+((r.cat||'muzi')==='dorost'?' (dorost)':'');
const ukazChyb=()=>see('roz_chybel');

function page(){
 const y=rok(),ys=roky(),l=rada(y),ch=ukazChyb(),adm=canWrite&&!asVisitor,nx=l.find(r=>r.date>=today&&!ran(r));
 const h=zpetSem(true)+'<h1>Rozpis sezóny '+esc(y)+'</h1><p class="mut">Všechny závody roku na jedné stránce. Jakmile do kalendáře přibude soutěž nebo výsledek, objeví se i tady.</p>';
 const bar='<div class="row sz-bar">'+ys.map(v=>'<a class="sz-y'+(v===y?' on':'')+'" href="#rozpis-'+v+'">'+v+'</a>').join('')+
  '<select data-f="c" aria-label="Kategorie">'+opt([['muzi','Muži'],['dorost','Dorost'],['','Muži i dorost']],F.c)+'</select>'+
  (l.length?'<button data-rozprint>🖨️ Vytisknout</button>'+(downloads?'<button data-rozxls>📊 Stáhnout do Excelu</button>':''):'')+(adm?'<button class="pri" data-new="zavody">+ Přidat akci</button>':'')+'</div><p class="small mut" id="rozmsg" role="status"></p>';
 if(!l.length)return h+bar+'<section class="card"><p>Na rok '+esc(y)+' zatím není zapsaný žádný závod.</p><p class="mut">Přidej ho v Kalendáři a rozpis se doplní sám.</p></section>';
 const hot=l.filter(ran),bed=hot.filter(r=>+r.rank>=1&&+r.rank<=3).length;
 return h+bar+'<section class="card rozpis" data-rozpis="'+esc(y)+'"><h2 class="rozh">SDH Krásná – rozpis sezóny '+esc(y)+'</h2><table class="roz"><thead><tr><th>Název soutěže</th><th>Datum a čas</th><th>Liga</th><th>Čas</th><th>Umístění</th>'+(ch?'<th>Kdo chyběl</th>':'')+(adm?'<th class="rozed"></th>':'')+'</tr></thead><tbody>'+
  l.map(r=>'<tr class="'+(r===nx?'nx':'')+(ran(r)?' hot':'')+'"><td class="rz-n"><button class="fx-link" data-open="'+esc(r.id)+'">'+esc(jmZav(r))+'</button></td><td class="rz-d">'+esc(den(r))+(zac(r)?' <b>'+esc(zac(r))+'</b>':'')+'</td><td class="rz-l">'+esc(leagueLabel(r)||'')+'</td><td class="rz-c">'+esc(casTxt(r))+'</td><td class="rz-m">'+esc(misto(r))+'</td>'+(ch?'<td class="rz-k">'+esc(chybTxt(r))+'</td>':'')+(adm?'<td class="rozed"><button class="small" data-rozed="'+esc(r.id)+'" aria-label="Zapsat výsledek a kdo chyběl: '+esc(r.name)+'">'+(ran(r)?'✏️ Upravit':'✏️ Vyplnit')+'</button></td>':'')+'</tr>').join('')+
  '</tbody></table><p class="mut small rozs">Závodů: '+l.length+' · odběhnuto: '+hot.length+(hot.length?' · na bedně: '+bed:'')+'</p></section>'+zpetSem(true);
}

// ===== vyplnění řádku (čas, umístění, kdo chyběl) =====
function edit(id){
 const r=data.zavody.find(x=>x.id===id);if(!r||!canWrite)return;
 const slib=!lineup(r).length&&window.Sekce&&zacala(r)?Sekce.slibili(r):[],l=slib.length?slib:lineup(r);let znam=l.length>0; // po závodě se předvyplní ti, co napsali „přijdu“
 const chyb=new Set(l.length?zaklad().filter(m=>!l.includes(m.id)).map(m=>m.id):[]),zask=new Set(stridaci().filter(m=>l.includes(m.id)).map(m=>m.id));
 const d=$('#dlg'),ch=(set,m,t)=>'<button type="button" class="rzch" data-'+t+'="'+esc(m.id)+'" aria-pressed="'+set.has(m.id)+'">'+esc(m.name)+'</button>',num=v=>v==null||v===''?'':esc(String(v).replace('.',','));
 d.innerHTML='<h2>✏️ '+esc(r.name)+'</h2><p class="mut small">'+esc(den(r))+(zac(r)?' · '+esc(zac(r)):'')+' · '+esc(leagueLabel(r)||'')+'</p><form id="rzf" autocomplete="off"><div class="rzg"><label>Levý proud (s)<input name="left" inputmode="decimal" value="'+num(r.left)+'"></label><label>Pravý proud (s)<input name="right" inputmode="decimal" value="'+num(r.right)+'"></label><label>Umístění<input name="rank" inputmode="numeric" value="'+num(r.rank)+'"></label></div>'+
  '<label class="npl"><input type="checkbox" name="np"'+(r.np?' checked':'')+'> Neplatný pokus (NP)</label>'+
  '<h3>Kdo chyběl</h3>'+(slib.length?'<p class="small" data-slib><b>Předvyplněno podle odpovědí v Přijdu / nepřijdu.</b> Zkontroluj to a ulož.</p>':'')+'<p class="mut small" id="rzst"></p><div class="rzl">'+zaklad().map(m=>ch(chyb,m,'rzc')).join('')+'</div><div class="row"><button type="button" class="small" data-rzall>Byli všichni</button></div>'+
  (stridaci().length?'<h3>Zaskočil náhradník</h3><div class="rzl">'+stridaci().map(m=>ch(zask,m,'rzz')).join('')+'</div>':'')+POSTY_BOX+
  '<p id="err" class="err" role="alert"></p><div class="row"><button class="pri">Uložit</button><button type="button" data-close>Zrušit</button></div></form>';
 const st=()=>{$('#rzst').textContent=!znam?'Zatím nezapsáno. Klepni na jména, kdo nejel, nebo na „Byli všichni“.':chyb.size?'Chybí: '+chyb.size+'. Ostatní se zapíšou do sestavy.':'Nikdo nechyběl.'};st();
 const kdo=()=>znam?[...zaklad().filter(m=>!chyb.has(m.id)),...stridaci().filter(m=>zask.has(m.id))].map(m=>m.id):[],posty=postyBox(d.querySelector('[data-postbox]'),r,kdo);
 d.onclick=null;
 $('#rzf').addEventListener('click',e=>{
  const b=e.target.closest('[data-rzc],[data-rzz]'),a=e.target.closest('[data-rzall]');
  if(b){const s=b.dataset.rzc?chyb:zask,k=b.dataset.rzc||b.dataset.rzz;s.has(k)?s.delete(k):s.add(k);b.setAttribute('aria-pressed',s.has(k));znam=true;st();posty.kresli()}
  if(a){chyb.clear();znam=true;d.querySelectorAll('[data-rzc]').forEach(x=>x.setAttribute('aria-pressed','false'));st();posty.kresli()}
 });
 $('#rzf').onsubmit=async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('.pri'),bad=t=>{$('#err').textContent=t;btn.disabled=false},p=(v,max)=>{v=v.trim().replace(',','.');if(!v)return '';const n=+v;return n>0&&n<=max?String(n):null};
  const L=p(f.left.value,200),R=p(f.right.value,200),U=p(f.rank.value,500);
  if(L==null||R==null)return bad('Čas napiš v sekundách, třeba 17,43.');
  if(U==null||(U&&!/^\d+$/.test(U)))return bad('Umístění napiš jako číslo, třeba 3.');
  const cur=data.zavody.find(x=>x.id===id);if(!cur)return bad('Závod už v kalendáři není.');
  const o={...cur,left:L,right:R,rank:U,np:f.np.checked};delete o.id;
  if(znam){const zn=new Set(data.tym.map(m=>m.id));o.lineup=[...zaklad().filter(m=>!chyb.has(m.id)).map(m=>m.id),...zask,...lineup(cur).filter(i=>!zn.has(i))];posty.uloz(o)}
  btn.disabled=true;$('#err').textContent='';
  try{await db.doc('zavody/'+id).set(o);d.close()}catch(er){bad(er&&er.expired?er.message:'Uložení se nepovedlo. Zkus to znovu.')}
 };
 if(!d.open)d.showModal();
}

// ===== tisk a Excel =====
// tisk se vejde na jednu stránku A4: do 20 závodů na šířku, víc na výšku s nižšími řádky
const TISK=(n,ch)=>{const sir=n<=20,h=Math.max(4.6,Math.min(9,((sir?172:258)-10)/(n+1))),f=h<6?8:sir?10:9;
 return '@page{size:A4 '+(sir?'landscape':'portrait')+';margin:9mm}@media print{header,#menu,#shade,#live,#lock,#status,.sz-bar,#rozmsg,#view>h1,#view>p,.v-orbs,.rozed,#upbtn,footer,dialog{display:none!important}html,body{background:#fff!important;min-height:0!important;height:auto!important}body{padding:0!important;margin:0!important}#view,main{margin:0!important;padding:0!important;max-width:none!important;min-height:0!important}.rozpis,.rozpis *{visibility:visible!important}.rozpis{border:0!important;padding:0!important;margin:0!important;background:#fff!important;box-shadow:none!important;backdrop-filter:none!important;opacity:1!important;transform:none!important}.rozh{display:block!important;font-size:15pt!important;line-height:1!important;color:#000!important;margin:0 0 3mm!important}.roz{table-layout:fixed;font-size:'+f+'pt!important;line-height:1.1!important}.roz *{color:#000!important;background:none!important;box-shadow:none!important}.roz .fx-link{font-size:inherit!important;padding:0!important;min-height:0!important}.roz .fx-link span{display:none!important}.roz thead th{background:#e5e7eb!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.roz :is(th,td){border:1px solid #777!important;height:'+h.toFixed(2)+'mm;padding:0 5px!important;white-space:normal!important}.roz tr{break-inside:avoid}.roz .rz-k{font-size:'+(f-1.5)+'pt!important}'+
 [ch?20:32,ch?22:24,ch?16:20,ch?8:12,ch?8:12,26].map((w,i)=>'.roz th:nth-child('+(i+1)+'){width:'+w+'%}').join('')+'.roz thead th{font-size:'+(f-1.5)+'pt!important}.rozs{display:none!important}}'};
function tisk(){
 let s=document.getElementById('rozcss');if(!s){s=document.createElement('style');s.id='rozcss';document.head.append(s)}s.textContent=TISK(rada(rok()).length,ukazChyb());
 const pryc=()=>{s.remove();window.removeEventListener('hashchange',pryc)};window.addEventListener('afterprint',()=>setTimeout(pryc,300),{once:true});window.addEventListener('hashchange',pryc);
 window.print();
}
async function excel(){
 const y=rok(),l=rada(y),ch=ukazChyb();
 const b=xlsx([{jedna:true,navysku:l.length>20,jmeno:'Rozpis '+y,nadpis:'SDH Krásná – rozpis sezóny '+y,sirky:[30,12,10,20,10,11,...(ch?[44]:[])],hlava:['Název soutěže','Datum','Začátek','Liga','Čas','Umístění',...(ch?['Kdo chyběl']:[])],
  radky:l.map(r=>{const c=casTxt(r),n=/^\d+([.,]\d+)?$/.test(c)?+c.replace(',','.'):c;return [jmZav(r),{v:r.date,s:3},zac(r),leagueLabel(r)||'',typeof n==='number'?{v:n,s:4}:n,+r.rank>0?+r.rank:'',...(ch?[chybTxt(r)]:[])]})}]);
 const ok=await save('sdh-krasna-rozpis-'+y+'.xlsx',b),m=$('#rozmsg');if(m)m.textContent=ok?'Uloženo do souboru sdh-krasna-rozpis-'+y+'.xlsx.':'Stažení se nepovedlo.';
}
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);const ed=q('[data-rozed]');if(ed)edit(ed.dataset.rozed);else if(q('[data-rozprint]'))tisk();else if(q('[data-rozxls]'))excel()});
window.Rozpis={page,xlsx,rok};
})();
