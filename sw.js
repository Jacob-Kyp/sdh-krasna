/* SDH Krásná: service worker. Web se vždy snaží načíst čerstvý, a když je signál slabý nebo žádný,
   ukáže naposledy uložený. Data ze Supabase se neukládají (jsou jen online). Také doručuje upozornění. */
const V='sdh-v1';
const SHELL=['/','/manifest.webmanifest','/obrazky/erb.png','/obrazky/ikony/icon-192.png','/css/extra.css','/css/svetly.css','/css/vzhled.css','/css/funkce.css','/css/zabava.css','/css/trener.css','/css/pokuty.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const fresh=(req,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('timeout')),ms);fetch(req).then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);no(e)})});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 e.respondWith((async()=>{
  const c=await caches.open(V);
  try{
   const res=await fresh(r,r.mode==='navigate'?5000:4000);
   if(res&&res.ok&&res.type==='basic')c.put(r,res.clone());
   return res;
  }catch{
   const hit=(await c.match(r))||(r.mode==='navigate'?await c.match('/'):await c.match(r,{ignoreSearch:true}));
   if(hit)return hit;
   return r.mode==='navigate'?new Response('<meta charset=utf-8><body style="font:18px system-ui;padding:30px"><h2>Jsi offline</h2><p>Otevři web znovu, až budeš mít signál.</p>',{headers:{'Content-Type':'text/html;charset=utf-8'}}):Response.error();
  }
 })());
});
self.addEventListener('push',e=>{
 let d={};try{d=e.data?e.data.json():{}}catch{d={body:e.data&&e.data.text()}}
 e.waitUntil(self.registration.showNotification(d.title||'SDH Krásná',{body:d.body||'',icon:'/obrazky/ikony/icon-192.png',badge:'/obrazky/ikony/icon-192.png',data:{url:d.url||'/'}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'/';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
  for(const c of l){if('focus' in c){c.navigate&&c.navigate(url);return c.focus()}}
  return self.clients.openWindow(url);
 }));
});
