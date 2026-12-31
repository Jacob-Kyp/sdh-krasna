// Sestavení webu při nasazení (Vercel ho spustí sám, viz vercel.json → buildCommand).
// Spojí a zmenší soubory js/ a css/, dá jim jméno podle obsahu (b/web.ab12cd34.js) a přepíše odkazy v index.html.
// Díky tomu si je telefon stáhne jen jednou a po každé změně zase nově. Ručně se nic spouštět nemusí:
// web funguje i bez sestavení (třeba při zkoušení na počítači), jen se načítá pomaleji.
// Když se sestavení nepovede, Vercel nechá na webu předchozí verzi.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
const ROOT=path.resolve(process.argv[2]||'.'),R=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),OUT=path.join(ROOT,'b');
const LAZY=['js/zabava.js','js/pokuty.js','js/clenove.js','js/sekce.js','js/trener.js','js/stopky.js','js/logy.js','js/qr.js','js/hromadne.js','js/sprava.js','js/rozpis.js','js/tymove.js','js/evropa.js'].filter(f=>fs.existsSync(path.join(ROOT,f)));
const CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT);
let zmenseno=0,nezmenseno=0;
function min(src,ext){
 try{const o=execFileSync('npx',['--yes','esbuild@0.24.2','--loader='+ext,'--minify','--charset=utf8','--legal-comments=inline','--target='+(ext==='css'?'safari15,chrome90':'es2021')],{input:src,maxBuffer:3e7,stdio:['pipe','pipe','pipe'],cwd:process.env.TMPDIR||'/tmp'}).toString();if(o.trim().length>50){zmenseno++;return o}}catch(e){console.warn('Nezmenšeno ('+ext+'):',String(e.message).split('\n')[0])}
 nezmenseno++;return src;
}
function put(name,ext,src){const h=crypto.createHash('sha256').update(src).digest('hex').slice(0,10),f='b/'+name+'.'+h+'.'+ext;fs.writeFileSync(path.join(ROOT,f),src);return '/'+f}
let html=R('index.html');
const block=(n,fn)=>{const re=new RegExp('<!--spojit:'+n+'-->([\\s\\S]*?)<!--/spojit-->');const m=re.exec(html);if(!m)throw new Error('V index.html chybí blok spojit:'+n);const t=fn(m[1]);html=html.replace(re,()=>t)};
// styly: odkazy na obrázky jsou ve zdroji ../obrazky, ze složky b/ platí stejně
block('styl',t=>{const l=[...t.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);return '<link rel="stylesheet" href="'+put('styl','css',min(l.map(R).join('\n'),'css'))+'">'});
// líné části dostanou nová jména do window.__B
const B=Object.fromEntries(LAZY.map(f=>[f,put(path.basename(f,'.js'),'js',min(R(f),'js'))]));
block('web',t=>{const l=[...t.matchAll(/src="([^"]+)"/g)].map(m=>m[1]);const u=put('web','js',min(l.map(f=>'/* '+f+' */\n'+R(f)).join('\n;\n'),'js'));
 html=html.replace('</head>',()=>'<link rel="preload" as="script" href="'+u+'">\n</head>');
 return '<script>window.__B='+JSON.stringify(B)+'</script>\n<script src="'+u+'"></script>'});
html=html.replace('<script src="config.js"></script>',()=>'<script>'+R('config.js').replace(/^\s*\/\/.*$/gm,'').trim()+'</script>');
// knihovna Supabase z našeho webu místo z cizího (o jedno spojení míň); když se nestáhne, zůstane původní odkaz
try{const r=await fetch(CDN,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(r.status);const t=await r.text();if(t.length<50000||!/supabase/.test(t))throw new Error('divný obsah');html=html.replace(CDN,()=>put('supabase','js',t))}catch(e){console.warn('Supabase zůstává z CDN:',e.message)}
// verze webu: otevřená aplikace podle ní pozná, že je nasazená novější, a nabídne obnovení (js/zive.js)
const verze=crypto.createHash('sha256').update(html).digest('hex').slice(0,12);
html=html.replace('<script>window.__B=',()=>'<script>window.__V="'+verze+'";window.__B=');
fs.writeFileSync(path.join(ROOT,'verze.json'),JSON.stringify({v:verze}));
fs.writeFileSync(path.join(ROOT,'index.html'),html);
if(/<!--\/?spojit/.test(html)||!/\/b\/web\./.test(html)||!html.includes('window.__V='))throw new Error('Sestavení se nepovedlo');
console.log('Hotovo:',fs.readdirSync(OUT).map(f=>f+' '+Math.round(fs.statSync(path.join(OUT,f)).size/1024)+' kB').join(', '),'| zmenšeno',zmenseno,'/ nezmenšeno',nezmenseno);
