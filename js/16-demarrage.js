// ---------- démarrage ----------
lsLoad();
(window.__DATA?Promise.resolve(window.__DATA):fetch('data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()})).then(d=>{
  D=d;build();fillSelects();
  S.week=busyWeek(mon(today),40)||mon(today);S.mweek=S.week;S.day=S.week<=today&&today<=add(S.week,4)?today:S.week;
  resetC();resetM();resetE();setSync();route();loadWeather();maybeTuto();
}).catch(e=>{console.error(e);$('#sync').textContent='Erreur';document.querySelector('main').innerHTML='<div class="card">Les données du classeur n’ont pas pu être chargées. Si vous avez ouvert la page depuis un fichier .zip, extrayez d’abord tout le contenu du zip (clic droit › Extraire tout), puis ouvrez index.html depuis le dossier extrait.</div>'});

(async()=>{
  try{dl=window.claude?await claude.use('downloads'):null}catch(e){dl=null}
  try{ASSETS=window.claude?await claude.use('assets'):null}catch(e){ASSETS=null}
  if(!dl&&window.top!==window)$$('[data-exp]:not([data-exp=copy])').forEach(b=>b.hidden=true);
  let d=null;try{d=window.claude?await claude.use('db'):null}catch(e){}
  if(!d){setSync();return}
  db=d;mode='db';
  const local={};for(const k in ST)local[k]={...ST[k]};
  let pending=COLLS.length;const timer=setTimeout(()=>{$('#sync').textContent='Connexion lente · données peut-être pas à jour'},10000);
  for(const coll of COLLS){
    let first=true;
    db.collection(coll).onSnapshot(snap=>{
      const o={};snap.docs.forEach(x=>{const v=x.data();if(v)o[x.id]=v});
      if(first&&!snap.metadata.fromCache){first=false;
        for(const id in local[coll])if(!o[id]){o[id]=local[coll][id];db.collection(coll).doc(id).set(local[coll][id]).catch(()=>{})}
        if(--pending===0){clearTimeout(timer);setSync();try{localStorage.removeItem(LSK)}catch(e){}}}
      ST[coll]=o;render();
    },err=>{clearTimeout(timer);$('#sync').textContent='Hors ligne · modifications non partagées';mode='local'});
  }
})();
