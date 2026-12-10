// ---------- suivi du marché ----------
const prestaOf=(pt,year)=>Object.values(ST.prestations).filter(x=>x.pt===pt&&(!year||String(x.date||'').slice(0,4)===String(year))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
function posteDef(pt,a){const s=SITES.get(pt)||{acts:{}},o=(ST.marche['pt-'+pt]||{}).postes?.[a]||{};
  const inM=[...P.values()].filter(p=>p.pt===pt&&p.act===a&&p.year===PLANYEAR&&!p.hors);
  return{qtt:o.qtt!=null?+o.qtt:(s.acts[a]?+s.acts[a][0]:inM.length),ht:o.ht!=null&&o.ht!==''?+o.ht:(s.acts[a]?+s.acts[a][1]:(inM[0]?inM[0].hTh:0)),o,inM}}
function marcheActs(pt){const s=SITES.get(pt)||{acts:{}},m=ST.marche['pt-'+pt]||{postes:{}};
  return[...new Set(Object.keys(s.acts).concat(Object.keys(m.postes||{})).concat([...P.values()].filter(p=>p.pt===pt&&p.year===PLANYEAR).map(p=>p.act)).concat(Object.values(ST.prestations).filter(x=>x.pt===pt).map(x=>x.act)))].filter(a=>!(m.postes?.[a]?.removed))}
function marcheRows(pt,year){
  const s=SITES.get(pt)||{acts:{}},C=ensureCalc(),pct=(+PR().pct||100)/100;
  return marcheActs(pt).map(a=>{const{qtt,ht,o,inM}=posteDef(pt,a);
    const pr=prestaOf(pt,year).filter(x=>x.act===a);
    const ps=year===PLANYEAR?inM:[...P.values()].filter(p=>p.pt===pt&&p.act===a&&p.year===year);
    const done=ps.filter(p=>C.res.get(p.n)?.status==='Réalisé'),enc=ps.filter(p=>(C.res.get(p.n)?.status||'').startsWith('En cours'));
    const hRealP=ps.reduce((x,p)=>x+(ST.realisations['n'+p.n]?+ST.realisations['n'+p.n].hours||0:0),0);
    const nDone=done.length+pr.length,hReal=hRealP+pr.reduce((x,e)=>x+(+e.hh||0),0);
    return{act:a,qtt,ht,done:nDone,enc:enc.length,rest:Math.max(0,qtt-nDone),hReal,hTheo:nDone*ht,hVise:nDone*ht*pct,ps,pr,mod:o.qtt!=null||(o.ht!=null&&o.ht!==''),ajout:!s.acts[a]}});
}
const ecart=(real,theo)=>{if(!theo)return'<span class="muted">—</span>';const d=real-theo,pc=Math.round(d/theo*100);return`<span style="font-weight:600;color:${d>0.01?'var(--warn)':'var(--forest2)'}">${d>0?'+':''}${fh(d)} (${pc>0?'+':''}${pc} %)</span>`};
// ---------- saisie groupée des prestations ----------
async function putMany(coll,docs){
  docs.forEach(d=>{rec(coll,d.id,d);ST[coll][d.id]=d});render();
  if(mode==='db'){let ko=0;for(const d of docs){try{await db.collection(coll).doc(d.id).set(d)}catch(e){ko++}}if(ko)toast(ko+' ligne(s) non enregistrée(s) en ligne, réessayez')}
  else lsSave();
}
const ALLACTS=()=>[...new Set(Object.values(D.codes).concat(['Sarclage','Débroussaillage','Toiture végétale','Taille arbre','Plantation','Abattage']))];
const numFr=v=>+String(v??'').replace(',','.').trim()||0;
function parseDateFr(t,Y){t=String(t||'').trim();let m;
  if(m=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if(m=t.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?/)){let y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):String(Y);return`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
  if(/^\d{5}$/.test(t)){const d=new Date(Date.UTC(1899,11,30)+(+t)*864e5);return iso(d)}// date Excel en nombre
  return''}
function matchAct(t,pt){const s=String(t||'').trim();if(!s)return'';const all=marcheActs(pt).concat(ALLACTS());const n=x=>x.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  return all.find(a=>n(a)===n(s))||all.find(a=>n(a).startsWith(n(s))||n(s).startsWith(n(a)))||s}
function bulkCheck(r){const e=[];if(!SITES.get(+r.pt))e.push('site');if(!String(r.act||'').trim())e.push('poste');if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date||''))e.push('date');if(!(Math.round(numFr(r.n))>=1))e.push('ouvriers');if(!(numFr(r.duree)>0))e.push('durée');return e}
function bulkCalcCells(r){const n=Math.round(numFr(r.n)),du=numFr(r.duree),pt=+r.pt;const ht=SITES.get(pt)&&r.act?posteDef(pt,String(r.act).trim()).ht:0;
  return{hh:n&&du?fh(n*du):'—',th:ht?fh(ht):'—',ec:n&&du&&ht?ecart(n*du,ht):'—'}}
function renderBulk(pt,Y){
  const box=$('#prBulk');if(!box)return;S.bulk=S.bulk||[];
  if(!S.bulk.length)for(let i=0;i<3;i++)S.bulk.push({pt,act:'',date:'',n:2,duree:'',note:''});
  const siteOpts=D.sites.filter(s=>marcheActs(s.pt).length).sort((a,b)=>a.client.localeCompare(b.client,'fr')||String(a.site).localeCompare(String(b.site),'fr'));
  const sOpt=v=>siteOpts.map(s=>`<option value="${s.pt}" ${+v===s.pt?'selected':''}>${esc(s.client)}${s.site&&s.site!==s.client?' · '+esc(s.site):''}</option>`).join('');
  const ok=S.bulk.filter(r=>!bulkCheck(r).length).length;
  box.innerHTML=`<p class="small muted" style="margin:0 0 8px">Une ligne par prestation. Les lignes incomplètes sont signalées en rouge et ne sont pas enregistrées. Astuce : « Copier » reprend la ligne au-dessous pour enchaîner les dates.</p>
  <div class="bar" style="margin-bottom:8px"><button type="button" id="bkPre">Pré-remplir les passages ${Y} déjà échus de ce site</button><button type="button" class="ghost" id="bkPasteT">Coller depuis Excel</button></div>
  <div id="bkPaste" hidden class="f" style="margin-bottom:10px"><label>Collez ici des lignes copiées depuis Excel : Date · Poste · Ouvriers · Durée (h) · Remarque (dans cet ordre, une prestation par ligne)<textarea id="bkTxt" rows="5" placeholder="15/10/2026	Tonte	2	3,5	haies hautes"></textarea></label>
   <div class="bar" style="margin:0"><button type="button" id="bkImp">Ajouter ces lignes au tableau</button><span class="small muted">Les lignes collées sont affectées au site sélectionné à gauche.</span></div></div>
  <datalist id="dlActs">${[...new Set(marcheActs(pt).concat(ALLACTS()))].map(a=>`<option value="${esc(a)}">`).join('')}</datalist>
  <div class="scroll"><table class="bulk"><thead><tr><th>#</th><th>Site</th><th>Poste</th><th>Date</th><th class="r">Ouvriers</th><th class="r">Durée sur site (h)</th><th class="r">Temps réalisé</th><th class="r">Théorique</th><th class="r">Écart</th><th>Remarque</th><th></th></tr></thead><tbody>${S.bulk.map((r,i)=>{const e=bulkCheck(r),c=bulkCalcCells(r),touched=r.act||r.date||r.duree;
    return`<tr data-i="${i}" class="${touched&&e.length?'bad':''}"><td class="muted small">${i+1}</td>
    <td><select data-k="pt" aria-label="Site ligne ${i+1}" style="min-width:200px">${sOpt(r.pt)}</select></td>
    <td><input data-k="act" list="dlActs" value="${esc(r.act)}" aria-label="Poste ligne ${i+1}" style="min-width:130px" class="${touched&&e.includes('poste')?'err':''}"></td>
    <td><input type="date" data-k="date" value="${esc(r.date)}" aria-label="Date ligne ${i+1}" class="${touched&&e.includes('date')?'err':''}"></td>
    <td class="r"><input type="number" min="1" step="1" data-k="n" value="${esc(r.n)}" aria-label="Ouvriers ligne ${i+1}" style="width:70px;text-align:right" class="${touched&&e.includes('ouvriers')?'err':''}"></td>
    <td class="r"><input inputmode="decimal" data-k="duree" value="${esc(r.duree)}" aria-label="Durée ligne ${i+1}" style="width:80px;text-align:right" class="${touched&&e.includes('durée')?'err':''}"></td>
    <td class="r c-hh"><b>${c.hh}</b></td><td class="r c-th">${c.th}</td><td class="r c-ec">${c.ec}</td>
    <td><input data-k="note" value="${esc(r.note)}" aria-label="Remarque ligne ${i+1}" style="min-width:140px"></td>
    <td style="white-space:nowrap"><button type="button" class="sm ghost" data-bcp="${i}">Copier</button><button type="button" class="sm ghost danger" data-brm="${i}" aria-label="Supprimer la ligne ${i+1}">×</button></td></tr>`}).join('')}</tbody></table></div>
  <div class="bar" style="margin:10px 0 0"><button type="button" id="bkAdd1">+ 1 ligne</button><button type="button" id="bkAdd5">+ 5 lignes</button><button type="button" class="ghost" id="bkClear">Vider le tableau</button><span class="grow"></span><span class="small muted" id="bkCount">${ok} ligne${ok>1?'s':''} prête${ok>1?'s':''} sur ${S.bulk.length}</span><button type="button" class="pri" id="bkSave">Enregistrer les lignes complètes</button></div>`;
  const tb=box.querySelector('tbody');
  tb.addEventListener('input',e=>{const el=e.target,tr=el.closest('tr');if(!tr||!el.dataset.k)return;const r=S.bulk[+tr.dataset.i];r[el.dataset.k]=el.dataset.k==='pt'?+el.value:el.value;
    const c=bulkCalcCells(r);tr.querySelector('.c-hh').innerHTML='<b>'+c.hh+'</b>';tr.querySelector('.c-th').innerHTML=c.th;tr.querySelector('.c-ec').innerHTML=c.ec;
    const ok=S.bulk.filter(x=>!bulkCheck(x).length).length;$('#bkCount').textContent=`${ok} ligne${ok>1?'s':''} prête${ok>1?'s':''} sur ${S.bulk.length}`;
    if(!bulkCheck(r).length){tr.classList.remove('bad');tr.querySelectorAll('.err').forEach(x=>x.classList.remove('err'))}});
  tb.addEventListener('change',e=>{if(e.target.dataset.k==='act'){const tr=e.target.closest('tr'),r=S.bulk[+tr.dataset.i];const m=matchAct(r.act,+r.pt);if(m!==r.act){r.act=m;e.target.value=m;e.target.dispatchEvent(new Event('input',{bubbles:true}))}}});
  const blank=()=>({pt,act:'',date:'',n:2,duree:'',note:''});
  $$('[data-bcp]').forEach(b=>b.onclick=()=>{const i=+b.dataset.bcp;const r={...S.bulk[i]};if(r.date)r.date=add(r.date,1);S.bulk.splice(i+1,0,r);renderBulk(pt,Y)});
  $$('[data-brm]').forEach(b=>b.onclick=()=>{S.bulk.splice(+b.dataset.brm,1);renderBulk(pt,Y)});
  $('#bkAdd1').onclick=()=>{S.bulk.push(blank());renderBulk(pt,Y)};
  $('#bkAdd5').onclick=()=>{for(let i=0;i<5;i++)S.bulk.push(blank());renderBulk(pt,Y)};
  $('#bkClear').onclick=()=>{S.bulk=[];renderBulk(pt,Y)};
  $('#bkPasteT').onclick=()=>{$('#bkPaste').hidden=!$('#bkPaste').hidden;if(!$('#bkPaste').hidden)$('#bkTxt').focus()};
  $('#bkImp').onclick=()=>{const L=$('#bkTxt').value.split(/\r?\n/).map(l=>l.split(/\t|;/)).filter(c=>c.join('').trim());let n=0;
    S.bulk=S.bulk.filter(r=>r.act||r.date||r.duree);
    L.forEach(c=>{const date=parseDateFr(c[0],Y);if(!date&&/date/i.test(c[0]||''))return;S.bulk.push({pt,act:matchAct(c[1],pt),date,n:Math.round(numFr(c[2]))||1,duree:String(c[3]||'').trim(),note:(c[4]||'').trim()});n++});
    $('#bkTxt').value='';renderBulk(pt,Y);toast(n+' ligne'+(n>1?'s':'')+' ajoutée'+(n>1?'s':'')+' au tableau : vérifiez puis enregistrez')};
  $('#bkPre').onclick=()=>{const rows=marcheRows(pt,Y);let n=0;S.bulk=S.bulk.filter(r=>r.act||r.date||r.duree);
    rows.forEach(r=>{const ps=[...P.values()].filter(p=>p.pt===pt&&p.act===r.act&&p.year===PLANYEAR&&!p.hors).sort((a,b)=>a.f1.localeCompare(b.f1));
      const sh=d=>String(Y)+d.slice(4);
      ps.slice(r.done).forEach(p=>{const mid=add(sh(p.f1),Math.round((P0(sh(p.f2))-P0(sh(p.f1)))/864e5/2));if(mid>=today)return;
        const n2=r.ht>8?2:1;S.bulk.push({pt,act:r.act,date:mid,n:n2,duree:String(r2(r.ht/n2)).replace('.',','),note:'',pre:true});n++})});
    if(!S.bulk.length)S.bulk.push(blank());renderBulk(pt,Y);
    toast(n?`${n} passages pré-remplis avec la date prévue et le temps théorique : corrigez date, ouvriers et durée réels, supprimez ceux non faits`:'Aucun passage échu restant à saisir pour ce site')};
  $('#bkSave').onclick=()=>{const good=[],keep=[];S.bulk.forEach(r=>{if(bulkCheck(r).length){if(r.act||r.date||r.duree)keep.push(r);return}good.push(r)});
    if(!good.length){toast('Aucune ligne complète : il faut site, poste, date, ouvriers et durée');renderBulk(pt,Y);return}
    const at=new Date().toISOString();
    const docs=good.map((r,i)=>{const s=SITES.get(+r.pt),n=Math.round(numFr(r.n)),du=numFr(r.duree),act=matchAct(r.act,+r.pt);
      return{id:'e'+Date.now().toString(36)+i.toString(36)+Math.random().toString(36).slice(2,5),pt:+r.pt,client:s.client,site:s.site,act,date:r.date,n,duree:du,hh:r2(n*du),ouvriers:[],note:String(r.note||'').trim(),at,lot:true}});
    S.bulk=keep;putMany('prestations',docs);
    toast(`${docs.length} prestation${docs.length>1?'s':''} enregistrée${docs.length>1?'s':''} (${fh(docs.reduce((a,d)=>a+d.hh,0))})${keep.length?' · '+keep.length+' ligne(s) incomplète(s) gardée(s) dans le tableau':''}`)};
}
// ---------- facturation : forfait à la prestation ou mensualités ----------
const eur=v=>(+v||0).toLocaleString('fr-BE',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const cliDoc=c=>ST.clients[slug(c)]||{client:c};
const prixOf=(pt,act)=>{const o=(ST.marche['pt-'+pt]||{}).postes?.[act];return o&&o.prix!=null&&o.prix!==''?+o.prix:null};
function doneEvents(pt,Y){ // prestations saisies + passages marqués réalisés, avec date et heures
  const ev=prestaOf(pt,Y).map(e=>({date:e.date,act:e.act,hh:+e.hh||0}));
  Object.values(ST.realisations).forEach(r=>{if(r.pt===pt&&r.done&&String(r.date||'').startsWith(String(Y)))ev.push({date:r.date,act:r.act,hh:+r.hours||0})});return ev}
function billingCard(s,pt,Y){
  const c=cliDoc(s.client),mode=c.mode||'',sitesC=D.sites.filter(x=>x.client===s.client&&marcheActs(x.pt).length);
  const months=[...Array(12).keys()];
  let rowsM='';
  const suppD=Object.values(ST.supp).filter(x=>x&&x.statut==='réalisé'&&((SITES.get(+x.pt)||{}).client||x.client)===s.client&&String(x.dateReal||'').startsWith(String(Y))&&x.prix!=null&&x.prix!=='');
  const suppM=m=>suppD.filter(x=>+x.dateReal.slice(5,7)===m+1).reduce((a,x)=>a+(+x.prix||0),0),suppT=suppD.reduce((a,x)=>a+(+x.prix||0),0);
  if(mode==='prestation'){const ev=doneEvents(pt,Y);
    rowsM=months.map(m=>{const L=ev.filter(e=>+e.date.slice(5,7)===m+1);const amt=L.reduce((a,e)=>a+(prixOf(pt,e.act)||0),0),miss=L.filter(e=>prixOf(pt,e.act)==null).length;
      return`<tr><td>${MOISL[m]}</td><td class="r">${L.length||''}</td><td class="r">${L.length?fh(L.reduce((a,e)=>a+e.hh,0)):''}</td><td class="r"><b>${L.length||suppM(m)?eur(amt+suppM(m)):''}</b>${miss?` <span class="pill w">${miss} sans prix</span>`:''}</td></tr>`}).join('');
    const ev2=doneEvents(pt,Y),tot=ev2.reduce((a,e)=>a+(prixOf(pt,e.act)||0),0),hh=ev2.reduce((a,e)=>a+e.hh,0);
    rowsM+=`<tr><td><b>Total ${Y}</b></td><td class="r"><b>${ev2.length}</b></td><td class="r"><b>${fh(hh)}</b></td><td class="r"><b>${eur(tot+suppT)}</b>${suppT?` <span class="muted small">dont ${eur(suppT)} de travaux supplémentaires</span>`:''}${hh?` <span class="muted small">(${eur(tot/hh)} / h réalisée)</span>`:''}</td></tr>`}
  if(mode==='mensuel'){const an=+c.annuel||0,mens=an/12;
    rowsM=months.map(m=>{let hh=0;sitesC.forEach(x=>doneEvents(x.pt,Y).forEach(e=>{if(+e.date.slice(5,7)===m+1)hh+=e.hh}));
      return`<tr><td>${MOISL[m]}</td><td class="r">${eur(mens)}</td><td class="r">${hh?fh(hh):''}</td><td class="r">${hh?eur(mens/hh)+' / h':''}</td></tr>`}).join('');
    let hhT=0;sitesC.forEach(x=>doneEvents(x.pt,Y).forEach(e=>hhT+=e.hh));
    rowsM+=`<tr><td><b>Total ${Y}</b></td><td class="r"><b>${eur(an)}</b></td><td class="r"><b>${fh(hhT)}</b></td><td class="r"><b>${hhT?eur(an/hhT)+' / h':''}</b></td></tr>`}
  return`<div class="card" style="margin:0 0 16px"><div class="bar" style="margin-bottom:8px"><h3 class="grow" style="margin:0">Facturation · ${esc(s.client)}</h3>
   <div class="chips"><label><input type="radio" name="bilMode" value="prestation" ${mode==='prestation'?'checked':''}>Au forfait (paie à la prestation)</label><label><input type="radio" name="bilMode" value="mensuel" ${mode==='mensuel'?'checked':''}>Mensualités (montant annuel ÷ 12)</label>${mode?'<button class="sm ghost" id="bilReset">Non défini</button>':''}</div></div>
   ${!mode?'<p class="small muted" style="margin:0">Choisissez comment ce client paie. Le choix vaut pour tous ses sites.</p>':''}
   ${mode==='mensuel'?`<div class="bar" style="margin-bottom:8px"><label class="small" style="font-weight:600">Montant annuel HTVA (tous les sites du client)<input type="number" id="bilAn" min="0" step="any" value="${esc(c.annuel??'')}" style="width:160px;margin-left:8px"></label><span class="num" style="font-size:22px;font-weight:600">${eur((+c.annuel||0)/12)} / mois</span><span class="small muted">${sitesC.length} site${sitesC.length>1?'s':''} : heures réalisées comptées sur l’ensemble</span></div>`:''}
   ${mode==='prestation'?'<p class="small muted" style="margin:0 0 8px">Indiquez le prix HTVA par passage dans le tableau des postes ci-dessous. Montant = prestations réalisées × prix.</p>':''}
   ${mode?`<details ${S.bilOpen?'open':''} id="bilDet"><summary class="small" style="cursor:pointer;font-weight:600">Détail mois par mois ${Y}</summary><div class="scroll"><table class="stack" style="margin-top:8px"><thead><tr><th>Mois</th>${mode==='prestation'?'<th class="r">Prestations</th><th class="r">Heures réalisées</th><th class="r">À facturer</th>':'<th class="r">Mensualité</th><th class="r">Heures réalisées</th><th class="r">Recette par heure</th>'}</tr></thead><tbody>${rowsM}</tbody></table></div></details>`:''}</div>`;
}
function renderMarche(){
  const q=$('#mkQ').value.trim().toLowerCase(),Y=S.mkYear||(S.mkYear=+today.slice(0,4));if(!S.prMode)S.prMode=Y>=PLANYEAR?'one':'bulk';
  // les lignes « en-tête » du classeur sans aucune prestation (ex. SIBELGA TRANSFERT LAURENTY, EVERECITY) ne sont pas des sites à suivre
  const bf=$('#mkBil').value;
  const sites=D.sites.filter(s=>marcheActs(s.pt).length&&(!bf||(cliDoc(s.client).mode||'none')===bf)&&(!q||[s.client,s.site,s.ville,s.cp].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.client.localeCompare(b.client,'fr')||String(a.site).localeCompare(String(b.site),'fr'));
  if(!S.mkPt||!SITES.get(S.mkPt)||!marcheActs(S.mkPt).length)S.mkPt=sites[0]&&sites[0].pt;
  $('#mkSites').innerHTML=sites.slice(0,300).map(s=>{const rows=marcheRows(s.pt,Y),tot=rows.reduce((a,r)=>a+r.qtt,0),dn=rows.reduce((a,r)=>a+r.done,0);
    return`<button class="mkS ${s.pt===S.mkPt?'on':''}" data-pt="${s.pt}"><b>${esc(s.client)}</b><span class="muted small">${esc(s.site)}</span><span class="bar2"><i style="width:${tot?Math.min(100,dn/tot*100):0}%"></i></span><span class="small">${dn} / ${tot} passages réalisés en ${Y}</span>${cliDoc(s.client).mode?`<span class="pill ${cliDoc(s.client).mode==='mensuel'?'ok':'o'}" style="justify-self:start">${cliDoc(s.client).mode==='mensuel'?'Mensualités':'Au forfait'}</span>`:''}</button>`}).join('')||'<p class="muted">Aucun site.</p>';
  $$('.mkS').forEach(b=>b.onclick=()=>{S.mkPt=+b.dataset.pt;renderMarche()});
  {const rem=removedClients();$('#mkRem').innerHTML=rem.length?`<details style="margin-top:12px"><summary class="small" style="cursor:pointer;font-weight:600">Clients supprimés (${rem.length})</summary>${rem.map(c=>`<div class="bar" style="margin:6px 0;gap:8px"><span class="grow small">${esc(c)}</span><button class="sm ghost" data-restore="${esc(c)}">Restaurer</button></div>`).join('')}</details>`:'';
    $$('[data-restore]').forEach(b=>b.onclick=()=>{const c=b.dataset.restore;put('clients',slug(c),{...cliDoc(c),client:c,removed:false});toast('Client restauré')})}
  const pt=S.mkPt,s=SITES.get(pt);if(!s){$('#mkBody').innerHTML='';return}
  const rows=marcheRows(pt,Y),C=ensureCalc(),T=k=>rows.reduce((a,r)=>a+r[k],0),pct=+PR().pct||100,edit=Y===PLANYEAR,BIL=cliDoc(s.client).mode||'';
  const years=[+today.slice(0,4),PLANYEAR].filter((v,i,a)=>a.indexOf(v)===i);
  const pres=prestaOf(pt,Y);
  $('#mkBody').innerHTML=`<div class="bar"><div class="grow"><h2>${esc(s.client)}</h2><div class="muted">${esc(s.site)} · ${esc([s.adr,s.cp,s.ville].filter(Boolean).join(' '))}${s.fin?' · fin de contrat '+dlabY(s.fin):''}</div></div>
   <div class="chips">${years.map(y=>`<label><input type="radio" name="mkY" value="${y}" ${y===Y?'checked':''}>${y}</label>`).join('')}</div><button class="ghost" id="mkSite">Fiche du site</button>${s.added?'<button class="ghost" id="mkDel">Supprimer ce site</button>':''}<button class="ghost" id="mkDelC">Supprimer le client</button></div>
  ${billingCard(s,pt,Y)}
  <div class="kpis"><div class="kpi"><div class="num">${T('qtt')}</div><span>passages compris dans le marché</span></div><div class="kpi"><div class="num">${T('done')}</div><span>réalisés en ${Y}</span></div><div class="kpi"><div class="num">${T('rest')}</div><span>restant à réaliser</span></div>
   <div class="kpi"><div class="num">${fh(T('hReal'))}</div><span>temps réalisé (heures-homme)</span></div><div class="kpi"><div class="num">${fh(T('hTheo'))}</div><span>temps théorique de ces passages</span></div><div class="kpi"><div class="num" style="font-size:22px">${ecart(T('hReal'),T('hTheo'))}</div><span>écart réalisé / théorique</span></div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Poste</th><th class="r">Passages au marché</th><th class="r">Heures théoriques / passage</th><th class="r">Réalisés</th><th class="r">Restants</th><th class="r">Temps réalisé</th><th class="r">Théorique</th><th class="r">Écart</th><th class="r">Moyenne / passage</th>${BIL==='prestation'?'<th class="r">Prix / passage (HTVA)</th><th class="r">Montant réalisé</th>':''}${edit?'<th></th>':''}</tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.act)}</b>${r.ajout?' <span class="pill o">ajouté</span>':r.mod?' <span class="pill o">modifié</span>':''}<span class="bar2" style="width:110px"><i style="width:${r.qtt?Math.min(100,r.done/r.qtt*100):0}%"></i></span></td>
    <td class="r">${edit?`<input type="number" min="0" step="1" value="${r.qtt}" data-mq="${esc(r.act)}" style="width:80px;min-height:36px;padding:4px 6px;text-align:right" aria-label="Passages au marché">`:r.qtt}</td>
    <td class="r">${edit?`<input type="number" min="0" step="any" value="${r2(r.ht)}" data-mh="${esc(r.act)}" style="width:90px;min-height:36px;padding:4px 6px;text-align:right" aria-label="Heures par passage">`:fh(r.ht)}</td>
    <td class="r">${r.done}${r.enc?` <span class="muted small">+${r.enc} en cours</span>`:''}</td><td class="r"><b>${r.rest}</b></td>
    <td class="r">${r.hReal?fh(r.hReal):'<span class="muted">—</span>'}</td><td class="r">${r.done?fh(r.hTheo):'<span class="muted">—</span>'}</td><td class="r">${r.hReal?ecart(r.hReal,r.hTheo):'<span class="muted">—</span>'}</td>
    <td class="r">${r.done&&r.hReal?fh(r.hReal/r.done):'<span class="muted">—</span>'}</td>
    ${BIL==='prestation'?`<td class="r"><input type="number" min="0" step="any" value="${esc(prixOf(pt,r.act)??'')}" data-mp="${esc(r.act)}" placeholder="€" style="width:100px;min-height:36px;padding:4px 6px;text-align:right" aria-label="Prix par passage"></td><td class="r">${prixOf(pt,r.act)!=null?eur(r.done*prixOf(pt,r.act)):'<span class="muted">—</span>'}</td>`:''}
    ${edit?`<td>${r.ajout||r.mod?`<button class="sm ghost" data-mr="${esc(r.act)}">${r.ajout?'Retirer':'Revenir au classeur'}</button>`:''}</td>`:''}</tr>`).join('')}</tbody></table></div>
  <p class="small muted">Théorique = heures par passage du contrat (Passage-temps) × passages réalisés. Pour mémoire, le planning vise ${pct} % de ce temps. ${Y<PLANYEAR?`Les passages de fin ${Y} encore prévus diminuent à mesure que vous saisissez les prestations effectuées.`:''}</p>
  ${edit?`<form class="bar" id="mkAdd" style="margin-top:4px"><select name="act" aria-label="Poste à ajouter">${Object.values(D.codes).concat(['Sarclage','Débroussaillage','Toiture végétale','Taille arbre','Plantation','Abattage']).filter(a=>!rows.some(r=>r.act===a)).map(a=>`<option>${esc(a)}</option>`).join('')}</select><input type="number" name="q" min="1" value="1" style="width:90px" aria-label="Passages"><input type="number" name="h" min="0" step="any" value="2" style="width:100px" aria-label="Heures par passage"><button>Ajouter un poste au marché</button></form>
  <p class="small muted">Modifier le nombre de passages ou les heures replanifie l’année ${PLANYEAR} : les passages en trop sont retirés (« Hors marché »), les passages ajoutés sont répartis sur la saison du poste.</p>`:''}

  <div class="card" style="margin-top:18px">
   <div class="bar" style="margin-bottom:10px"><h3 class="grow" style="margin:0">Saisir des prestations effectuées</h3><div class="chips"><label><input type="radio" name="prMode" value="bulk" ${S.prMode!=='one'?'checked':''}>Plusieurs à la fois</label><label><input type="radio" name="prMode" value="one" ${S.prMode==='one'?'checked':''}>Une par une</label></div></div>
   <div id="prBulk" ${S.prMode==='one'?'hidden':''}></div>
   <form class="f" id="prForm" autocomplete="off" ${S.prMode!=='one'?'hidden':''}>
    <div class="two"><label>Poste<select name="act">${rows.map(r=>`<option>${esc(r.act)}</option>`).join('')}<option value="__autre">Autre…</option></select></label><label>Date de la prestation<input type="date" name="date" value="${esc(S.prDate||today)}" required></label></div>
    <label id="prAutreL" hidden>Nom du poste<input name="autre" placeholder="ex. Toiture végétale"></label>
    <div class="two"><label>Nombre d’ouvriers sur site<input type="number" name="n" min="1" step="1" value="2" required></label><label>Durée sur site (heures)<input type="number" name="duree" min="0" step="any" value="" required placeholder="ex. 3,5"></label></div>
    <div class="small" id="prCalc" style="font-weight:600"></div>
    <details><summary class="small" style="cursor:pointer">Préciser les ouvriers (facultatif)</summary><div class="chips" style="margin-top:8px">${PEOPLE.map(x=>`<label><input type="checkbox" name="ouv" value="${esc(x.name)}">${esc(x.name)}</label>`).join('')}</div></details>
    <label>Remarque<input name="note" placeholder="ex. haies très développées, accès difficile…"></label>
    <div class="bar" style="margin:0"><button class="pri">Enregistrer la prestation</button><button type="button" class="ghost" id="prCancel" hidden>Annuler la modification</button></div>
   </form>
  </div>

  <div class="bar" style="margin:18px 0 6px"><h3 class="grow" style="margin:0">Prestations effectuées en ${Y} (${pres.length})</h3>${pres.length?'<button class="ghost" id="prCopySel">Copier la sélection dans le tableau</button>':''}</div>
  ${pres.length?`<div class="scroll"><table class="stack"><thead><tr><th><input type="checkbox" id="prAll" aria-label="Tout sélectionner" style="width:20px;min-height:20px"></th><th>Date</th><th>Poste</th><th class="r">Ouvriers</th><th class="r">Durée sur site</th><th class="r">Temps réalisé</th><th class="r">Théorique</th><th class="r">Écart</th><th>Remarque</th><th></th></tr></thead><tbody>${pres.map(e=>{const{ht}=posteDef(pt,e.act);
    return`<tr><td><input type="checkbox" class="prSel" value="${esc(e.id)}" aria-label="Sélectionner" style="width:20px;min-height:20px"></td><td style="white-space:nowrap">${dlabY(e.date)}</td><td>${esc(e.act)}</td><td class="r">${esc(e.n)}${e.ouvriers&&e.ouvriers.length?`<div class="muted small">${esc(e.ouvriers.join(', '))}</div>`:''}</td><td class="r">${fh(e.duree)}</td><td class="r"><b>${fh(e.hh)}</b></td><td class="r">${ht?fh(ht):'—'}</td><td class="r">${ecart(+e.hh||0,ht)}</td><td class="small">${esc(e.note||'')}</td><td style="white-space:nowrap"><button class="sm ghost" data-prc="${esc(e.id)}">Copier</button><button class="sm ghost" data-pre="${esc(e.id)}">Modifier</button><button class="sm ghost danger" data-prd="${esc(e.id)}">Supprimer</button></td></tr>`}).join('')}</tbody></table></div>`:'<div class="card muted">Aucune prestation saisie pour cette année.</div>'}

  <h3 style="margin:18px 0 6px">Passages planifiés ${Y}</h3>
  <div class="scroll"><table class="stack"><thead><tr><th>Poste</th><th>Passage</th><th>Date(s)</th><th>Équipe</th><th>Statut</th><th></th></tr></thead><tbody>${rows.flatMap(r=>r.ps.map(p=>{const x=C.res.get(p.n)||{days:[]};const rl=ST.realisations['n'+p.n];
    return`<tr><td>${esc(p.act)}</td><td>${esc(p.passage)}${p.ajout?' <span class="pill o">ajouté</span>':''}${p.cale?`<div class="small muted">calé sur ${dlabY(p.cale)}</div>`:''}</td><td class="small">${x.days.length?[...new Set(x.days.map(y=>dlab(y.d)))].slice(0,4).join(', ')+(x.days.length>4?'…':''):`fenêtre ${dlab(p.f1)} → ${dlab(p.f2)}`}</td><td class="small">${esc([...new Set(x.days.flatMap(y=>y.team))].join(' + '))}</td><td><span class="pill ${x.status==='Réalisé'||(x.status||'').startsWith('Déjà')?'ok':(x.status||'').startsWith('Planifié')?'':'w'}">${esc(x.status||'')}</span>${rl&&rl.note?`<div class="small muted">${esc(rl.note)}</div>`:''}</td><td>${p.hors?'':`<button class="sm" data-real="${esc(p.n)}">${rl?'Modifier':'Marquer réalisé'}</button>`}</td></tr>`})).join('')||'<tr><td colspan="6" class="muted">Aucun passage planifié pour cette année.</td></tr>'}</tbody></table></div>`;
  $('#mkSite').onclick=()=>openSite(pt);
  $('#mkDelC').onclick=e=>{const b=e.target;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Confirmer : supprimer '+s.client+' ('+D.sites.filter(x=>x.client===s.client).length+' site'+(D.sites.filter(x=>x.client===s.client).length>1?'s':'')+')';return}setCli({removed:true});S.mkPt=null;toast('Client supprimé du planning. Ctrl+Z pour annuler')};
  $('#mkDel')&&($('#mkDel').onclick=e=>{const b=e.target;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Confirmer la suppression';return}del('sitesAdd','pt'+pt);del('marche','pt-'+pt);S.mkPt=null;toast('Site supprimé')});
  $$('[name=mkY]').forEach(i=>i.onchange=()=>{S.mkYear=+i.value;S.prMode=S.mkYear>=PLANYEAR?'one':'bulk';renderMarche()});
  const setPoste=(act,patch)=>{const m=ST.marche['pt-'+pt]||{pt,client:s.client,site:s.site,postes:{}};const po={...(m.postes||{})};po[act]={...(po[act]||{}),...patch};put('marche','pt-'+pt,{...m,postes:po,updated:new Date().toISOString()})};
  $$('[data-mq]').forEach(i=>i.onchange=()=>{setPoste(i.dataset.mq,{qtt:Math.max(0,Math.round(+i.value||0))});toast('Marché mis à jour, planning recalculé')});
  $$('[data-mp]').forEach(i=>i.onchange=()=>{setPoste(i.dataset.mp,{prix:i.value===''?null:Math.max(0,+i.value||0)});toast('Prix enregistré')});
  const setCli=patch=>{const c=cliDoc(s.client);put('clients',slug(s.client),{...c,client:s.client,...patch,updated:new Date().toISOString()})};
  $$('[name=bilMode]').forEach(i=>i.onchange=()=>{setCli({mode:i.value});toast(i.value==='mensuel'?'Client en mensualités':'Client au forfait, payé à la prestation')});
  $('#bilReset')&&($('#bilReset').onclick=()=>setCli({mode:''}));
  $('#bilAn')&&($('#bilAn').onchange=e=>{setCli({annuel:Math.max(0,+e.target.value||0)});toast('Montant annuel enregistré')});
  $('#bilDet')&&($('#bilDet').ontoggle=e=>{S.bilOpen=e.target.open});
  $$('[data-mh]').forEach(i=>i.onchange=()=>{setPoste(i.dataset.mh,{ht:Math.max(0,+i.value||0)});toast('Heures mises à jour, planning recalculé')});
  $$('[data-mr]').forEach(b=>b.onclick=()=>{const m=ST.marche['pt-'+pt];if(!m)return;const po={...m.postes};delete po[b.dataset.mr];put('marche','pt-'+pt,{...m,postes:po})});
  $('#mkAdd')&&($('#mkAdd').onsubmit=e=>{e.preventDefault();const f=e.target;setPoste(f.act.value,{qtt:Math.max(1,+f.q.value||1),ht:+f.h.value||0});toast('Poste ajouté au marché')});
  $$('#mkBody [data-real]').forEach(b=>b.onclick=()=>openReal(b.dataset.real));
  // saisie groupée ou une par une
  $$('[name=prMode]').forEach(i=>i.onchange=()=>{S.prMode=i.value;$('#prBulk').hidden=S.prMode==='one';$('#prForm').hidden=S.prMode!=='one'});
  if(S.bulkPt!==pt){S.bulk=(S.bulk||[]).filter(r=>r.act||r.date||r.duree);S.bulk.forEach(r=>{if(!r.act&&!r.date)r.pt=pt});S.bulkPt=pt}
  renderBulk(pt,Y);
  // saisie d'une prestation
  const f=$('#prForm');
  const calc=()=>{const n=+f.n.value||0,du=+String(f.duree.value).replace(',','.')||0,a=f.act.value==='__autre'?f.autre.value.trim():f.act.value;const{ht}=posteDef(pt,a);
    $('#prAutreL').hidden=f.act.value!=='__autre';
    $('#prCalc').innerHTML=n&&du?`Temps réalisé : ${n} × ${fh(du)} = ${fh(n*du)} · théorique ${ht?fh(ht):'non défini'}${ht?' · écart '+ecart(n*du,ht):''}`:'';};
  f.addEventListener('input',e=>{if(e.target.name==='ouv'){const k=$$('#prForm [name=ouv]:checked').length;if(k)f.n.value=k}calc()});calc();
  const fillEdit=e=>{S.prEdit=e.id;f.act.value=marcheActs(pt).includes(e.act)?e.act:'__autre';if(f.act.value==='__autre')f.autre.value=e.act;f.date.value=e.date;f.n.value=e.n;f.duree.value=e.duree;f.note.value=e.note||'';
    $$('#prForm [name=ouv]').forEach(i=>i.checked=(e.ouvriers||[]).includes(i.value));$('#prCancel').hidden=false;calc();f.scrollIntoView({behavior:'smooth',block:'center'})};
  if(S.prEdit&&ST.prestations[S.prEdit]&&ST.prestations[S.prEdit].pt===pt)fillEdit(ST.prestations[S.prEdit]);else S.prEdit=null;
  $('#prCancel').onclick=()=>{S.prEdit=null;renderMarche()};
  f.onsubmit=e=>{e.preventDefault();const a=f.act.value==='__autre'?f.autre.value.trim():f.act.value;if(!a){toast('Indiquez le poste');return}
    const n=Math.max(1,Math.round(+f.n.value||1)),du=+String(f.duree.value).replace(',','.')||0;if(!(du>0)){toast('Indiquez la durée sur site');return}
    const id=S.prEdit||('e'+Date.now().toString(36)+Math.random().toString(36).slice(2,5));
    put('prestations',id,{id,pt,client:s.client,site:s.site,act:a,date:f.date.value,n,duree:du,hh:r2(n*du),ouvriers:$$('#prForm [name=ouv]:checked').map(i=>i.value),note:f.note.value.trim(),at:new Date().toISOString()});
    S.prDate=f.date.value;S.prEdit=null;toast('Prestation enregistrée : '+fh(n*du)+' réalisées')};
  $$('[data-pre]').forEach(b=>b.onclick=()=>{const e=ST.prestations[b.dataset.pre];if(e)fillEdit(e)});
  const copyTo=ids=>{const L=ids.map(id=>ST.prestations[id]).filter(Boolean);if(!L.length){toast('Cochez au moins une prestation');return}
    S.bulk=(S.bulk||[]).filter(r=>r.act||r.date||r.duree);L.forEach(e=>S.bulk.push({pt:e.pt,act:e.act,date:'',n:e.n,duree:String(e.duree).replace('.',','),note:e.note||''}));
    S.prMode='bulk';$('#prBulk').hidden=false;$('#prForm').hidden=true;$$('[name=prMode]').forEach(i=>i.checked=i.value==='bulk');renderBulk(pt,Y);
    $('#prBulk').scrollIntoView({behavior:'smooth',block:'start'});toast(L.length+' prestation'+(L.length>1?'s copiées':' copiée')+' : indiquez la date, ajustez le nombre d’ouvriers puis enregistrez')};
  $$('[data-prc]').forEach(b=>b.onclick=()=>copyTo([b.dataset.prc]));
  $('#prCopySel')&&($('#prCopySel').onclick=()=>copyTo($$('.prSel:checked').map(i=>i.value)));
  $('#prAll')&&($('#prAll').onchange=e=>$$('.prSel').forEach(i=>i.checked=e.target.checked));
  $$('[data-prd]').forEach(b=>b.onclick=()=>{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer';return}del('prestations',b.dataset.prd);toast('Prestation supprimée')});
}
$('#mkQ').addEventListener('input',()=>renderMarche());$('#mkNewC').addEventListener('click',()=>openClient());$('#mkBil').addEventListener('change',()=>renderMarche());

// ---------- réalisation d'un passage (fin plus tôt, heures réelles) ----------
function openReal(nRaw,dDef,who){
  const n=[...P.keys()].find(k=>String(k)===String(nRaw));const p=P.get(n);if(!p)return;const C=ensureCalc();const r=C.res.get(n)||{days:[]};const rl=ST.realisations['n'+n];
  const team=rl?rl.team:[...new Set(r.days.flatMap(x=>x.team))];const plannedH=r.days.reduce((a,x)=>a+x.h*x.team.length,0);
  const d=rl?rl.date:(dDef||(r.days.length?r.days[r.days.length-1].d:today));
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">${esc(p.client)} · ${esc(p.act)} ${esc(p.passage)}</h2><button id="ovX">Fermer</button></div>
  <p class="muted" style="margin-top:0">${esc(p.site)} · prévu : ${fh(plannedH||r.W)} (homme)${r.days.length>1?' sur '+r.days.length+' jours':''}</p>
  <form class="f" id="rlForm">
   <div class="chips"><label><input type="radio" name="st" value="done" ${!rl||rl.done?'checked':''}>Passage terminé</label><label><input type="radio" name="st" value="enc" ${rl&&!rl.done?'checked':''}>Commencé, il reste du travail</label></div>
   <div class="two"><label>Date (dernier jour travaillé)<input type="date" name="date" value="${esc(d)}" required></label><label>Heures réelles (total des hommes)<input type="number" name="hours" step="any" min="0" value="${esc(rl?rl.hours:r2(plannedH||r.W))}" required></label></div>
   <div><div style="font-size:14px;font-weight:600;margin-bottom:6px">Équipe</div><div class="chips">${ALLP().filter(x=>!x.virtual||team.includes(x.name)).map(x=>`<label><input type="checkbox" name="tm" value="${esc(x.name)}" ${team.includes(x.name)?'checked':''}>${esc(x.name)}</label>`).join('')}</div></div>
   <label>Remarque<input name="note" value="${esc(rl?rl.note||'':'')}" placeholder="ex. terminé plus tôt, client absent…"></label>
   <p class="small muted" style="margin:0">Terminé : les jours encore prévus pour ce passage sont libérés et le planning se recalcule. Commencé : seul le reste est replanifié, à partir du lendemain.</p>
   <div class="bar" style="margin:0"><button class="pri">Enregistrer</button>${rl?'<button type="button" class="danger ghost" id="rlDel">Annuler la saisie</button>':''}</div></form>`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;
  $('#rlForm').onsubmit=e=>{e.preventDefault();const f=e.target;const tm=$$('#rlForm [name=tm]:checked').map(i=>i.value);if(!tm.length){toast('Choisissez au moins un ouvrier');return}
    put('realisations','n'+n,{n:String(n),pt:p.pt,act:p.act,passage:p.passage,client:p.client,done:f.st.value==='done',date:f.date.value,hours:+f.hours.value||0,team:tm,note:f.note.value.trim(),at:new Date().toISOString()});
    closeOv();toast(f.st.value==='done'?'Passage terminé : planning recalculé':'Avancement enregistré : le reste est replanifié')};
  $('#rlDel')&&($('#rlDel').onclick=()=>{del('realisations','n'+n);closeOv();toast('Saisie annulée')});
}

// ---------- confirmation rapide des passages (fait / pas fait) ----------
function quickReal(n,d,mode){
  /* mode : 'done' = passage terminé (les jours restants sont libérés) · 'prog' = avancement comme prévu, il reste du travail · 'none' = pas fait, replanifié à partir du lendemain */
  const C=ensureCalc(),p=P.get(n),r=C.res.get(n);if(!p||!r||ST.realisations['n'+n])return false;
  const ds=r.days.filter(x=>x.d<=d),team=[...new Set(ds.flatMap(x=>x.team||[]))];if(!team.length)return false;
  const h=mode==='none'?0:ds.reduce((a,x)=>a+x.h*x.team.length,0);
  put('realisations','n'+n,{n:String(n),pt:p.pt,act:p.act,passage:p.passage,client:p.client,done:mode==='done',date:d,hours:r2(h),team,note:mode==='done'?'Confirmé comme prévu':mode==='prog'?'Avancement confirmé comme prévu':'Pas fait : replanifié',at:new Date().toISOString()});return true}
function pastToConfirm(d0){
  const C=ensureCalc(),out=[],lo=add(d0,-21);
  C.res.forEach((r,n)=>{if(ST.realisations['n'+n]||r.real||r.status==='Réalisé')return;const p=P.get(n);if(!p||p.hors||!r.days||!r.days.length)return;
    const ds=r.days.filter(x=>x.d<d0&&x.d>=lo&&x.team&&x.team.length);if(!ds.length)return;
    out.push({n,p,r,last:ds.at(-1).d,team:[...new Set(ds.flatMap(x=>x.team))],h:ds.reduce((a,x)=>a+x.h*x.team.length,0),full:ds.length===r.days.length})});
  return out.sort((a,b)=>a.last.localeCompare(b.last)||String(a.p.client).localeCompare(b.p.client))}
function openConfirm(){
  const L=pastToConfirm(nextWork(today)),md=x=>x.full?'done':'prog';
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">Passages passés à confirmer (${L.length})</h2><button id="ovX">Fermer</button></div>
  <p class="muted" style="margin-top:0">Ces passages étaient prévus avant aujourd’hui. « Fait » confirme ce qui était prévu (le passage est terminé s’il n’avait plus de jour à venir, sinon le reste est replanifié). « Pas fait » remet tout dans le planning à partir de demain.</p>
  ${L.length?`<div class="bar" style="margin:0 0 8px"><button class="pri sm" id="cfAll">Tout confirmer comme prévu</button></div>`:''}
  ${L.map(x=>`<div class="todo l0"><div class="grow"><b>${esc(x.p.client)}</b> · ${esc(x.p.act)}${x.p.passage?' '+esc(x.p.passage):''}<div class="small muted">${esc(dshort(x.last))} · ${esc(x.team.join(', '))} · ${fh(x.h)}${x.full?'':' · il reste des jours à venir'}</div></div><button class="sm pri" data-cfy="${esc(x.n)}">Fait</button><button class="sm ghost" data-cfn="${esc(x.n)}">Pas fait</button></div>`).join('')||'<p class="muted">Rien à confirmer.</p>'}`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;
  const again=msg=>{const l=pastToConfirm(nextWork(today));if(l.length)openConfirm();else closeOv();toast(msg)};
  $$('#ovBody [data-cfy]').forEach(b=>b.onclick=()=>{const x=L.find(y=>String(y.n)===b.dataset.cfy);if(x&&quickReal(x.n,x.last,md(x)))again('Confirmé : planning recalculé')});
  $$('#ovBody [data-cfn]').forEach(b=>b.onclick=()=>{const x=L.find(y=>String(y.n)===b.dataset.cfn);if(x&&quickReal(x.n,x.last,'none'))again('Remis dans le planning à partir de demain')});
  const all=$('#cfAll');if(all)all.onclick=()=>{L.forEach(x=>quickReal(x.n,x.last,md(x)));closeOv();toast(L.length+' passages confirmés : planning recalculé. Ctrl+Z pour annuler')}}

// ---------- plans des sites ----------
let ASSETS=null;
const IDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open('laurenty-plans',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async put(k,v){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})},
  async get(k){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('f');const q=t.objectStore('f').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})},
  async del(k){const d=await this.open();return new Promise(res=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=res})}};
const URLC=new Map();
async function planUrl(x){if(x.asset)return'/_blob/'+x.asset;if(x.local){if(URLC.has(x.local))return URLC.get(x.local);try{const b=await IDB.get(x.local);if(!b)return null;const u=URL.createObjectURL(b);URLC.set(x.local,u);return u}catch(e){return null}}return null}
const plansFor=pt=>{const s=SITES.get(pt)||{};return Object.values(ST.plans).filter(x=>x.pt===pt||(x.pt==null&&x.client&&x.client===s.client))};
const plansForC=c=>Object.values(ST.plans).filter(x=>x.cid===c.id||(x.pt==null&&x.client&&x.client===c.client));
async function addPlan(file,pt,scope,label){
  const s=SITES.get(pt)||{};const okT=['image/png','image/jpeg','image/gif','image/webp','application/pdf'];
  const ext=(file.name.split('.').pop()||'').toLowerCase();const type=okT.includes(file.type)?file.type:({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',pdf:'application/pdf'}[ext]);
  if(!type){toast('Format non pris en charge : utilisez une image (JPG, PNG) ou un PDF');return}
  const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);let ref={};
  try{if(ASSETS){const r=await ASSETS.upload(file,{type});ref={asset:r.id}}
    else if(window.top===window){await IDB.put(id,file);ref={local:id}}
    else{toast('Seuls les éditeurs de la page peuvent ajouter un plan');return}}
  catch(e){toast(e&&e.code==='too_large'?'Fichier trop lourd (20 Mo maximum)':'Envoi du plan impossible');return}
  put('plans',id,{id,pt:scope==='client'?null:pt,client:s.client,site:s.site,name:label||file.name,type,size:file.size,...ref,added:new Date().toISOString()});
  toast('Plan ajouté');
}
async function removePlan(x){if(x.asset&&ASSETS){try{await ASSETS.delete(x.asset)}catch(e){}}if(x.local){try{await IDB.del(x.local)}catch(e){}}del('plans',x.id)}
async function fillPlanList(box,pt,editable){
  const L=plansFor(pt);if(!box)return;
  if(!L.length){box.innerHTML='<p class="muted small" style="margin:0">Aucun plan pour ce site.</p>';return}
  box.innerHTML=L.map(x=>`<div class="planI" data-pid="${esc(x.id)}"><div class="pv"></div><div class="small"><b>${esc(x.name)}</b><div class="muted">${x.pt==null?'Tous les sites du client':'Ce site'} · ${x.type==='application/pdf'?'PDF':'image'}</div></div>${editable?`<button class="sm ghost danger" data-prm="${esc(x.id)}">Supprimer</button>`:''}</div>`).join('');
  for(const x of L){const u=await planUrl(x);const el=box.querySelector(`[data-pid="${CSS.escape(x.id)}"] .pv`);if(!el)continue;
    if(!u){el.textContent='Plan non disponible sur cet appareil';continue}
    if(x.type==='application/pdf')el.innerHTML=`<a href="${esc(u)}" target="_blank" rel="noopener" class="btnlink">Ouvrir le PDF</a>`;
    else el.innerHTML=`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(x.name)}"></a>`}
  box.querySelectorAll('[data-prm]').forEach(b=>b.onclick=()=>{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer';return}const x=ST.plans[b.dataset.prm];if(x)removePlan(x).then(()=>fillPlanList(box,pt,editable))});
}
function openPlans(pt){
  const s=SITES.get(pt)||{};
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">Plans · ${esc(s.client||'')}</h2><button id="ovX">Fermer</button></div><p class="muted" style="margin-top:0">${esc(s.site||'')}</p><div id="plBox" class="planL"></div>`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;fillPlanList($('#plBox'),pt,false);
}

// ---------- adresses : géolocalisation et itinéraires ----------
async function geocode(q){
  const u='https://photon.komoot.io/api/?limit=1&lang=fr&bbox=2.5,49.45,6.45,51.55&q='+encodeURIComponent(q);
  const r=await fetch(u);if(!r.ok)throw new Error(r.status);const j=await r.json();const f=j.features&&j.features[0];if(!f)return null;
  return{lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],src:'adresse',label:[f.properties.street,f.properties.housenumber,f.properties.postcode,f.properties.city].filter(Boolean).join(' ')};
}
const addrOf=s=>[s.adr,s.cp,s.ville].filter(Boolean).join(' ');
async function geocodeAll(btn){
  const todo=D.sites.filter(s=>s.adr&&!(ST.besoins['pt-'+s.pt]||{}).geo);if(!todo.length){toast('Toutes les adresses sont déjà localisées');return}
  let ok=0,ko=0;const cache=new Map();
  for(let i=0;i<todo.length;i++){const s=todo[i];btn.textContent=`Localisation ${i+1} / ${todo.length}…`;const q=addrOf(s)+', Belgique';
    try{let g=cache.get(q);if(g===undefined){g=await geocode(q);cache.set(q,g);await new Promise(r=>setTimeout(r,1100))}
      if(g){const b=ST.besoins['pt-'+s.pt]||{pt:s.pt,client:s.client,site:s.site,map:{}};ST.besoins['pt-'+s.pt]={...b,geo:g};ok++}else ko++}
    catch(e){btn.textContent='Localiser les adresses';toast('Service de géolocalisation injoignable ici (version en ligne) : utilisez le site autonome ou saisissez les coordonnées');return}}
  // une seule sauvegarde groupée
  if(mode==='db'){for(const s of todo){const b=ST.besoins['pt-'+s.pt];if(b&&b.geo)await db.collection('besoins').doc('pt-'+s.pt).set(b).catch(()=>{})}}else lsSave();
  render();btn.textContent='Localiser les adresses';toast(`${ok} adresses localisées${ko?', '+ko+' introuvables':''} : trajets recalculés`);
}
function parseLatLon(t){const m=String(t||'').match(/(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)/);if(!m)return null;const lat=+m[1].replace(',','.'),lon=+m[2].replace(',','.');return lat>49&&lat<52&&lon>2&&lon<7?{lat,lon,src:'manuel'}:null}
function stopAddr(s,name){const f=itemInfo(s.items[0],name);return s.loc.exact?`${r2(s.loc.lat*1e4)/1e4},${r2(s.loc.lon*1e4)/1e4}`:(f.adr?f.adr+', Belgique':`${s.loc.lat},${s.loc.lon}`)}
function routeUrl(t,name){
  const pts=t.stops.map(s=>stopAddr(s,name));if(!pts.length)return'';
  const enc=encodeURIComponent;if(pts.length===1)return'https://www.google.com/maps/search/?api=1&query='+enc(pts[0]);
  return`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${enc(pts[0])}&destination=${enc(pts.at(-1))}${pts.length>2?'&waypoints='+enc(pts.slice(1,-1).slice(0,9).join('|')):''}`;
}
function exportGeo(){const o={};Object.values(ST.besoins).forEach(b=>{if(b.geo)o[b.pt]=[b.geo.lat,b.geo.lon]});saveFile('Coordonnees_sites.json',JSON.stringify(o))}
function importGeo(file){const r=new FileReader();r.onload=async()=>{try{const o=JSON.parse(r.result);let n=0;
  for(const[pt,v]of Object.entries(o)){if(!SITES.get(+pt)||!Array.isArray(v))continue;const b=ST.besoins['pt-'+pt]||{pt:+pt,client:SITES.get(+pt).client,site:SITES.get(+pt).site,map:{}};ST.besoins['pt-'+pt]={...b,geo:{lat:+v[0],lon:+v[1],src:'import'}};n++;
    if(mode==='db')await db.collection('besoins').doc('pt-'+pt).set(ST.besoins['pt-'+pt]).catch(()=>{})}
  if(mode!=='db')lsSave();render();toast(n+' coordonnées importées, trajets recalculés')}catch(e){toast('Fichier de coordonnées illisible')}};r.readAsText(file)}

$('#rulesBtn').onclick=openRules;
$('#shareBtn').onclick=()=>openShare();

// ---------- congés ----------
function renderConges(){
  const z=$('#gZone').value;const C=ensureCalc();
  $('#gTbl').innerHTML=`<thead><tr><th>Ouvrier</th><th>Prévus par le classeur</th><th>Absences retenues</th><th class="r">Jours ouvrés</th><th></th></tr></thead><tbody>${PEOPLE.filter(p=>!z||p.zone===z).map(p=>{
    const rec=ST.conges[slug(p.name)],mod=!!(rec&&rec.periods),r=congeRecord(p.name);
    const prev=ranges(D.congesPrevus[p.name]||[]);const n=[...C.cg.get(p.name)].filter(d=>dow(d)<5&&!D.feries[d]).length;
    return`<tr><td><b>${esc(p.name)}</b><div class="muted small">${esc(p.zone||'')}</div></td>
    <td class="small">${prev.map(x=>dlab(x.d1)+' → '+dlab(x.d2)).join('<br>')||'<span class="muted">aucun</span>'}</td>
    <td class="small">${mod?r.periods.map((x,i)=>`<div style="display:flex;gap:6px;align-items:center;justify-content:space-between"><span>${dlabY(x.d1)}${x.d2!==x.d1?' → '+dlabY(x.d2):''} · ${esc(x.type)}${x.note?' · <span class="muted">'+esc(x.note)+'</span>':''}</span><button class="sm ghost danger" data-rm="${esc(p.name)}" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')||'<span class="muted">aucune (tous les congés prévus annulés)</span>':'<span class="muted">congés du classeur</span>'}</td>
    <td class="r">${n}</td><td>${mod?`<button class="sm ghost" data-rz="${esc(p.name)}">Revenir au classeur</button>`:''}<button class="sm ghost" data-gp="${esc(p.name)}">Planning</button></td></tr>`}).join('')}</tbody>`;
  $$('[data-rm]').forEach(b=>b.onclick=()=>{const n=b.dataset.rm,r=congeRecord(n);const per=r.periods.filter((x,i)=>i!==+b.dataset.i);put('conges',slug(n),{person:n,periods:per,updated:new Date().toISOString()});toast('Absence supprimée, planning recalculé')});
  $$('[data-rz]').forEach(b=>b.onclick=()=>{del('conges',slug(b.dataset.rz));toast('Congés du classeur rétablis')});
  $$('[data-gp]').forEach(b=>b.onclick=()=>{S.person=b.dataset.gp;location.hash='planning'});
}
$('#gForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target;
  if(f.d2.value<f.d1.value){toast('La date de fin précède la date de début');return}
  const n=f.person.value,r=congeRecord(n);const rec=ST.conges[slug(n)];
  let per=(rec&&rec.periods)?r.periods.slice():[];
  if(!(rec&&rec.periods)&&r.periods.length){/* première saisie : les congés réels remplacent ceux du classeur */}
  per.push({d1:f.d1.value,d2:f.d2.value,type:f.type.value,note:f.note.value.trim()});
  put('conges',slug(n),{person:n,periods:per.sort((a,b)=>a.d1.localeCompare(b.d1)),updated:new Date().toISOString()});
  toast((rec&&rec.periods)?'Absence ajoutée, planning recalculé':'Congés réels saisis : ils remplacent ceux du classeur');f.note.value='';
});
$('#gForm').d1.addEventListener('input',e=>{const f=$('#gForm');if(!f.d2.value||f.d2.value<f.d1.value)f.d2.value=f.d1.value});
$('#gZone').onchange=renderConges;
