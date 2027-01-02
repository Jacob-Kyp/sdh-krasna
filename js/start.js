// SDH Krásná – spuštění webu: ukáže data uložená z minula, doplní čerstvá, pak přihlášení a zbytek
(async()=>{
 const authTry=async fn=>{
  if(!sb&&!await sbReady)throw new Error('offline');
  let {error,status}=await fn();
  if(error&&(status===401||status===403||error.code==='42501')){
   const r=await sb.auth.refreshSession().catch(()=>({}));
   if(r&&r.data&&r.data.session){session=r.data.session;({error,status}=await fn())}
  }
  if(error){
   if(status===401||error.code==='42501'){const e=new Error('Přihlášení vypršelo. Odhlas se a přihlas se znovu.');e.expired=true;if(!(await sb.auth.getSession()).data.session){session=null;canWrite=false;render()}throw e}
   throw error
  }
 };
 db={
  doc:p=>{const [k,id]=p.split('/');return{
   set:async o=>{const prev=k==='zavody'&&data.zavody?data.zavody.find(x=>x.id===id):null;await authTry(()=>sb.from(k).upsert({id,data:o}));await load(k);if(k==='zavody'&&window.Extra&&Extra.raceSaved)try{Extra.raceSaved(prev,{...o,id})}catch{}},
   delete:async()=>{await authTry(()=>sb.from(k).delete().eq('id',id));await load(k)}}}
 };
 const st=$('#status'),say=t=>{st.hidden=!t;if(t)st.textContent=t};
 const show=()=>{const first=!hotovo;hotovo=true;render();if(first)setTimeout(deep,50)};
 // 1) data z minulé návštěvy: stránka je hned
 let snap=null;try{snap=JSON.parse(localStorage.getItem(SNAP))}catch{}
 if(snap&&snap.d&&TABLES.every(k=>Array.isArray(snap.d[k]))&&snap.d.zavody.length){TABLES.forEach(k=>setRows(k,snap.d[k]));say('');show()}else{snap=null;render()}
 // 2) čerstvá data
 const timer=snap?0:setTimeout(()=>say('Data se zatím nenačetla. Zkuste stránku otevřít znovu.'),10000);
 const got=await Promise.all(TABLES.map(k=>fetchRows(k).then(r=>[k,r],()=>[k,null])));clearTimeout(timer);
 let ch=false,bad=false;
 for(const [k,r] of got){if(r){if(JSON.stringify(r)!==raws[k]){setRows(k,r);ch=true}}else if(!ready[k]){if(OPTIONAL.includes(k)){setRows(k,[]);ch=true}else bad=true}else bad=true}
 if(!bad){dataT=Date.now();saveSnap();say('')}
 else say(snap?'Nejde se připojit. Ukazuji data uložená '+new Date(snap.t).toLocaleString('cs-CZ',{day:'numeric',month:'numeric',hour:'numeric',minute:'2-digit'})+'.':window.SDH_CONFIG&&window.SDH_CONFIG.url?'Data se nepodařilo načíst.':'Chybí nastavení databáze. Doplňte adresu a klíč v souboru config.js.');
 if(!hotovo||(ch&&!rozepsano()))show();else if(ch&&window.Zive)Zive.prekresli(true);
 // 3) zbytek, na který se nečeká: Zábava (karty na Dashboardu a u členů), přihlášení, tipy
 needThen('js/zabava.js');
 setTimeout(()=>need('js/rozpis.js').catch(()=>{}),4000);
 if(!await sbReady)return;
 loadTips();
 // uvnitř této funkce se nesmí čekat na jiné volání Supabase, jinak se přihlášení zasekne
 sb.auth.onAuthStateChange((ev,s)=>{session=s;if(!s)Nahled.over(false,false);const k=s?.user?.email||'';if(ev==='PASSWORD_RECOVERY')setTimeout(newPassDlg,300);if(k===kdoJe)return;kdoJe=k;setTimeout(checkAdmin,0)});
 if(/type=recovery/.test(location.hash)||/type=recovery/.test(location.search))setTimeout(()=>{if(session)newPassDlg()},1200);
 // po návratu do webu (hlavně v aplikaci z plochy, která zůstává otevřená) se data obnoví; v den závodu i průběžně
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-dataT>15e3)refreshAll()});
 setInterval(()=>{if(!document.hidden&&data.zavody.some(r=>r.date===today&&!training(r))&&Date.now()-dataT>9e4)refreshAll()},3e4);
})();
