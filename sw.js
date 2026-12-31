/* SDH Krásná: service worker. Stránka samotná se vždy zkusí načíst čerstvá, ale na slabém signálu se čeká jen chvíli
   a ukáže se naposledy uložená. Soubory ze složky /b/ mají jméno podle obsahu, takže se stáhnou jen jednou.
   Závody, tým a další veřejná data si web ukládá sám (localStorage). Také doručuje upozornění. */
const V='sdh-v2',CEKAT=2500;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(['/','/manifest.webmanifest','/obrazky/erb.png','/obrazky/ikony/icon-192.png'].map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const dobre=r=>r&&r.ok&&r.type==='basic';
// starší verze stejného souboru (web.<otisk>.js) z mezipaměti pryč
async function uklid(c,url){const m=/^\/b\/([\w-]+)\.\w+\.(js|css)$/.exec(url.pathname);if(!m)return;for(const k of await c.keys()){const p=new URL(k.url).pathname,n=/^\/b\/([\w-]+)\.\w+\.(js|css)$/.exec(p);if(n&&n[1]===m[1]&&n[2]===m[2]&&p!==url.pathname)c.delete(k)}}
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname==='/verze.json'||u.pathname.startsWith('/_vercel/insights')||u.pathname.startsWith('/_vercel/speed')||r.headers.has('range'))return;
 if(r.mode==='navigate'){
  e.respondWith((async()=>{
   const c=await caches.open(V),net=fetch(r).then(x=>{if(dobre(x)){const k=x.clone();c.put(u.pathname==='/'?'/':r,k)}return x});
   const hit=()=>c.match(u.pathname==='/'?'/':r).then(x=>x||c.match('/'));
   try{return await Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(new Error('pomalé')),CEKAT))])}
   catch{
    const h=await hit();if(h){net.catch(()=>{});return h}
    try{return await net}catch{return new Response('<meta charset=utf-8><body style="font:18px system-ui;padding:30px"><h2>Jsi offline</h2><p>Otevři web znovu, až budeš mít signál.</p>',{headers:{'Content-Type':'text/html;charset=utf-8'}})}
   }
  })());return;
 }
 // /b/ a zmenšené fotky: jednou stažené už se nemění. Ostatní: hned z mezipaměti a na pozadí obnovit.
 const pevne=u.pathname.startsWith('/b/')||u.pathname.startsWith('/_vercel/image');
 e.respondWith((async()=>{
  const c=await caches.open(V),h=await c.match(r);
  if(h&&pevne)return h;
  const net=fetch(r).then(async x=>{if(dobre(x)){await c.put(r,x.clone());uklid(c,u)}return x});
  if(h&&!/\.(js|css)$/.test(u.pathname)){net.catch(()=>{});return h}
  try{return await net}catch(err){if(h)return h;throw err}
 })());
});
// Číslo na ikoně aplikace: stránka sem pošle, kolik čeho na člena čeká, a upozornění k tomu přidá novou věc, i když je aplikace zavřená
const IK='/ikona.json';
async function ikona(zmena,uloz){
 try{
  const c=await caches.open(V),h=uloz?null:await c.match(IK),d=uloz||(h?await h.json():{});for(const k in zmena||{})d[k]=zmena[k]?Math.max(+d[k]||0,1):0;
  await c.put(IK,new Response(JSON.stringify(d)));if(uloz)return;
  const n=Object.values(d).reduce((a,x)=>a+(+x||0),0),N=self.navigator;if(n&&N.setAppBadge)await N.setAppBadge(n);else if(!n&&N.clearAppBadge)await N.clearAppBadge();
 }catch{}
}
// jen upozornění, po kterých má člen něco udělat; výsledky, fotky a zprávy správcům číslo nemění
function coPribylo(d){
 const t=String(d.title||''),u=d.url;
 if(u==='/#ucast')return /^(Přijdeš|Pojedeš)/.test(t)?{ucast:1}:null;
 if(u==='/#pokuty')return /Už nic nedlužíš/.test(d.body||'')?{pokuty:0}:/^(Nová pokuta|\d+ nov|Nezaplacené)/.test(t)?{pokuty:1}:null;
 if(u==='/#vystroj')return /podpis|podepiš/i.test(t)?{vystroj:1}:null;
 if(u==='/#prehled')return /^Máš fotky/.test(t)?{fotky:1}:null;
 return u==='/#ankety'?{ankety:1}:u==='/#pravidla'?{pravidla:1}:null;
}
self.addEventListener('message',e=>{if(e.data&&e.data.ikona)e.waitUntil(ikona(null,e.data.ikona))});
self.addEventListener('push',e=>{
 let d={};try{d=e.data?e.data.json():{}}catch{d={body:e.data&&e.data.text()}}
 const z=coPribylo(d);
 e.waitUntil(Promise.all([self.registration.showNotification(d.title||'SDH Krásná',{body:d.body||'',icon:'/obrazky/ikony/icon-192.png',badge:'/obrazky/ikony/icon-192.png',data:{url:d.url||'/'}}),z&&ikona(z)]));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'/';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
  for(const c of l){if('focus' in c){c.navigate&&c.navigate(url);return c.focus()}}
  return self.clients.openWindow(url);
 }));
});
