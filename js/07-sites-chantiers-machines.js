// ---------- interroger ----------
function allRows(){
  const C=ensureCalc();
  const rec=[...P.values()].map(p=>{const r=C.res.get(p.n)||{days:[]};const ds=r.days.map(x=>x.d).sort();
    return{type:'rec',n:p.n,d1:ds[0],d2:ds.at(-1),mo:+(ds[0]||p.f1||'0000-00').slice(5,7),client:p.client,site:p.site,zone:p.zone,act:p.act,passage:p.passage,hTh:p.hTh,hPl:r.planned||0,W:r.W||0,team:[...new Set(r.days.flatMap(x=>x.team))],k:r.k||0,nacelle:r.nacelle,statut:r.status||'',unknown:!!r.unknown,pt:p.pt,f1:p.f1,f2:p.f2}});
  const pon=chantiers().map(c=>{const n=cDays(c).length,o=c.ouvriers||[];return{type:'ponct',id:c.id,d1:c.d1,d2:c.d2,mo:+(c.d1||'0000-00').slice(5,7),client:c.client,site:c.site,zone:c.zone,act:(c.acts||[]).join(', '),passage:'',hTh:null,hPl:(+c.h||0)*n*o.length,W:(+c.h||0)*n*o.length,team:o,k:o.length,statut:'Ponctuel · '+c.statut}});
  return rec.concat(pon);
}
function filtered(){
  const q=$('#qTxt').value.trim().toLowerCase(),z=$('#qZone').value,a=$('#qAct').value,w=$('#qWho').value,mo=+$('#qMonth').value,st=$('#qStat').value;
  return allRows().filter(r=>{
    if(z&&r.zone!==z)return false;if(a&&!(r.act||'').includes(a))return false;if(w&&!r.team.includes(w))return false;if(mo&&r.mo!==mo)return false;
    if(st==='ponct'&&r.type!=='ponct')return false;if(st==='k2'&&r.k!==2)return false;if(st==='k3'&&r.k!==3)return false;if(st==='hors'&&!r.statut.includes('hors'))return false;if(st==='unk'&&!r.unknown)return false;
    if(st&&!['ponct','k2','k3','hors','unk'].includes(st)&&!(r.statut||'').startsWith(st))return false;
    if(q){const s=SITES.get(r.pt)||{};if(![r.client,r.site,r.act,r.team.join(' '),s.adr,s.ville,s.cp].join(' ').toLowerCase().includes(q))return false}
    return true}).sort((x,y)=>(x.d1||x.f1||'9999').localeCompare(y.d1||y.f1||'9999'));
}
let qLimit=200;
function renderQuery(){
  const v=$('#qView').value;$('#qFilters').hidden=v==='equipe';
  if(v==='sites')return renderSites();if(v==='equipe')return renderEquipe();
  const rows=filtered();const sum=k=>rows.reduce((a,r)=>a+(+r[k]||0),0);
  const bad=rows.filter(r=>r.statut==='Non planifié'||r.statut==='Partiel');
  $('#qKpi').innerHTML=`<div class="kpi"><div class="num">${rows.length}</div><span>passages</span></div><div class="kpi"><div class="num">${fh(sum('hTh'))}</div><span>heures du contrat (Passage-temps)</span></div><div class="kpi"><div class="num">${fh(sum('hPl'))}</div><span>heures planifiées (homme)</span></div><div class="kpi ${bad.length?'w':''}"><div class="num">${bad.length}</div><span>non ou partiellement planifiés (${fh(bad.reduce((a,r)=>a+r.W-r.hPl,0))} manquantes)</span></div><div class="kpi"><div class="num">${new Set(rows.map(r=>r.client)).size}</div><span>clients</span></div>`;
  $('#qBody').innerHTML=`<div class="scroll"><table class="stack"><thead><tr><th>Date(s)</th><th>Client · site</th><th>Activité</th><th>Passage</th><th class="r">H contrat</th><th class="r">H planif.</th><th>Équipe</th><th>Statut</th></tr></thead><tbody>${rows.slice(0,qLimit).map(r=>`<tr class="click" data-pt="${r.pt??''}" data-id="${esc(r.id||'')}"><td style="white-space:nowrap">${r.d1?dlabY(r.d1)+(r.d2&&r.d2!==r.d1?' → '+dlab(r.d2):''):`<span class="muted">fenêtre ${dlab(r.f1)} → ${dlab(r.f2)}</span>`}</td><td><b>${esc(r.client)}</b><div class="muted small">${esc(r.site)} · ${esc(r.zone||'')}</div></td><td>${esc(r.act)}</td><td>${esc(r.passage)}</td><td class="r">${r.hTh==null?'':fh(r.hTh)}</td><td class="r">${fh(r.hPl)}</td><td>${esc(r.team.join(' + '))}${r.k>1?`<div class="muted small">${r.k===3?'Équipe de 3 · nacelle':'Binôme'}</div>`:''}</td><td><span class="pill ${r.type==='ponct'?'o':(r.statut||'').startsWith('Planifié')?'ok':'w'}">${esc(r.statut)}</span>${r.unknown?'<div><span class="tag w">Personne ne connaît le chantier</span></div>':''}</td></tr>`).join('')}</tbody></table></div>
  ${rows.length>qLimit?`<p><button id="qMore">Afficher ${Math.min(200,rows.length-qLimit)} de plus (${rows.length-qLimit} restants)</button></p>`:''}${rows.length?'':'<p class="muted">Aucun passage ne correspond à ces critères.</p>'}`;
  $('#qMore')&&($('#qMore').onclick=()=>{qLimit+=200;renderQuery()});
  $$('#qBody tr.click').forEach(tr=>tr.onclick=()=>{if(tr.dataset.id)editChantier(tr.dataset.id);else if(tr.dataset.pt)openSite(+tr.dataset.pt)});
}
function renderSites(){
  const q=$('#qTxt').value.trim().toLowerCase(),z=$('#qZone').value,a=$('#qAct').value,w=$('#qWho').value;
  const rows=D.sites.filter(s=>(!z||s.zone===z)&&(!a||s.acts[a])&&(!w||knowers(s.pt).includes(w))&&(!q||[s.client,s.site,s.adr,s.ville,s.cp,(s.jard||[]).join(' ')].join(' ').toLowerCase().includes(q)));
  $('#qKpi').innerHTML=`<div class="kpi"><div class="num">${rows.length}</div><span>sites / contrats</span></div><div class="kpi"><div class="num">${new Set(rows.map(r=>r.client)).size}</div><span>clients</span></div><div class="kpi"><div class="num">${fh(rows.reduce((x,r)=>x+(r.hAn||0),0))}</div><span>heures / an</span></div>`;
  $('#qBody').innerHTML=`<p class="muted small" style="margin-top:-6px">Cliquez sur un site pour voir son détail, corriger sa localisation, imposer la taille d’équipe et lui associer des machines.</p><div class="scroll"><table class="stack"><thead><tr><th>Client · site</th><th>Adresse</th><th>Zone</th><th class="r">H / an</th><th class="r">Passages</th><th>Connaissent le chantier</th><th>Équipe · machines</th></tr></thead><tbody>${rows.map(s=>{const b=ST.besoins['pt-'+s.pt]||{};const ms=Object.values(b.map||{}).flat();return`<tr class="click" data-pt="${s.pt}"><td><b>${esc(s.client)}</b><div class="muted small">${esc(s.site)}</div></td><td class="small">${esc([s.adr,b.cp||s.cp,s.ville].filter(Boolean).join(' '))}${b.cp?' <span class="pill o">CP corrigé</span>':''}</td><td class="small">${esc(s.zone||'')}</td><td class="r">${fh(s.hAn)}</td><td class="r">${esc(s.passages??'')}</td><td class="small">${esc(knowers(s.pt).join(', ')||(s.ouvert?'Ouvert à tous':'À attribuer'))}${Array.isArray(b.connait)?' <span class="pill o">modifié</span>':''}</td><td>${b.team&&b.team!=='auto'?`<span class="tag">${esc(b.team)} pers.</span>`:''}${[...new Set(ms)].map(m=>`<span class="tag m">${esc(mName(m))}</span>`).join('')}</td></tr>`}).join('')}</tbody></table></div>`;
  $$('#qBody tr.click').forEach(tr=>tr.onclick=()=>openSite(+tr.dataset.pt));
}
function renderEquipe(){
  const C=ensureCalc(),q=$('#qTxt').value.trim().toLowerCase();
  const rows=ALLP().filter(p=>!q||[p.name,p.zone,p.contrat].join(' ').toLowerCase().includes(q)).map(p=>{let w=0,days=0;C.cal.get(p.name).forEach(c=>{if(c.work>0){w+=c.work;days++}});return{p,w,days,cg:[...C.cg.get(p.name)].filter(d=>dow(d)<5&&!D.feries[d]).length}});
  $('#qKpi').innerHTML=`<div class="kpi"><div class="num">${rows.length}</div><span>personnes (CDI, en place et renfort prévu)</span></div><div class="kpi"><div class="num">${fh(rows.reduce((a,r)=>a+r.w,0))}</div><span>de travail planifié sur l’année</span></div>`;
  $('#qBody').innerHTML=`<div class="scroll"><table class="stack"><thead><tr><th>Ouvrier</th><th>Contrat</th><th>Secteur</th><th class="r">Chantiers attitrés</th><th class="r">H planifiées</th><th class="r">Jours travaillés</th><th class="r">Jours d’absence</th><th class="r">Ponctuels</th></tr></thead><tbody>${zRows(rows,r=>r.p.zone,8,({p,w,days,cg})=>`<tr class="click" data-p="${esc(p.name)}"><td><b>${esc(p.name)}</b>${p.remarque?`<div class="muted small">${esc(p.remarque)}</div>`:''}</td><td>${esc(p.contrat)}</td><td class="small">${esc(p.zone)}</td><td class="r">${esc(p.chantiers??'')}</td><td class="r">${fh(w)}</td><td class="r">${days}</td><td class="r">${cg}</td><td class="r">${chantiers().filter(c=>(c.ouvriers||[]).includes(p.name)).length}</td></tr>`)}</tbody></table></div><p class="small muted">Cliquez sur un ouvrier pour ouvrir ses tournées.</p>`;
  $$('#qBody tr.click').forEach(tr=>tr.onclick=()=>{S.person=tr.dataset.p;location.hash='planning'});
}

// ---------- fiche site ----------
function openSite(pt){
  const s=SITES.get(pt);if(!s)return;const C=ensureCalc();
  const b=ST.besoins['pt-'+pt]||{pt,map:{}};const bm=b.map||{};const acts=Object.keys(s.acts);
  const ms=machines();const loc=siteLoc(pt);
  const pass=[...P.values()].filter(p=>p.pt===pt).map(p=>({p,r:C.res.get(p.n)||{days:[]}})).sort((a,b)=>(a.r.days[0]?.d||a.p.f1).localeCompare(b.r.days[0]?.d||b.p.f1));
  const picker=key=>`<div class="chips hvc" data-k="${esc(key)}">${ms.map(m=>`<label><input type="checkbox" value="${esc(m.id)}" ${(bm[key]||[]).includes(m.id)?'checked':''}>${esc(m.id)} · ${esc(m.modele||m.type)}</label>`).join('')}</div>`;
  $('#ovBody').innerHTML=`<div class="bar"><div class="grow"><h2>${esc(s.client)}</h2><div class="muted">${esc(s.site)} · ${esc([s.adr,s.cp,s.ville].filter(Boolean).join(' '))} · ${esc(s.zone||'')}</div></div><button id="ovX">Fermer</button></div>
  <div class="kpis"><div class="kpi"><div class="num">${fh(s.hAn)}</div><span>heures / an (contrat)</span></div><div class="kpi"><div class="num">${esc(s.passages??0)}</div><span>passages</span></div><div class="kpi"><div class="num">${esc(s.statutContrat||'')}</div><span>contrat${s.fin?' · fin '+dlabY(s.fin):''}</span></div></div>
  <h3 style="margin:6px 0 4px">Ouvriers qui connaissent ce chantier</h3>
  <p class="small muted" style="margin:0 0 8px">Chaque équipe envoyée sur ce site comprend au moins l’un d’eux ; sinon le passage est décalé, et en dernier recours signalé. ${Array.isArray(b.connait)?'Liste modifiée (classeur : '+esc((s.jard||[]).join(', ')||'aucun')+').':'Liste reprise du classeur (Affectations Chantiers).'}</p>
  <div class="chips" id="ovKn">${ZONES.map(z=>{const l=PEOPLE.filter(p=>p.zone===z);return l.length?`<div style="width:100%;font-size:13px;color:var(--mute);margin-top:4px">${esc(z)}</div>`+l.map(p=>`<label><input type="checkbox" value="${esc(p.name)}" ${knowers(pt).includes(p.name)?'checked':''}>${esc(p.name)}${p.fixe?'':' · '+esc(p.contrat)}</label>`).join(''):''}).join('')}</div>
  ${Array.isArray(b.connait)?'<p style="margin:8px 0 0"><button class="sm ghost" id="ovKnReset">Revenir à la liste du classeur</button></p>':''}
  <table><thead><tr><th>Activité</th><th class="r">Passages (QTT)</th><th class="r">Heures / passage</th></tr></thead><tbody>${acts.map(a=>`<tr><td>${esc(a)}</td><td class="r">${esc(s.acts[a][0])}</td><td class="r">${fh(s.acts[a][1])}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Aucune activité chiffrée</td></tr>'}</tbody></table>
  <div class="two" style="margin-top:16px"><label class="f" style="gap:4px;font-size:14px;font-weight:600">Code postal du lieu d’intervention<input id="ovCp" inputmode="numeric" value="${esc(b.cp||s.cp||'')}" placeholder="ex. 1140"><span class="small muted" style="font-weight:400">Placé à ${esc(loc.cp?D.zones[String(loc.cp)]?.[0]||loc.cp:'(zone, approximatif)')}. À corriger si l’adresse du classeur est celle du siège.</span></label>
  <label class="f" style="gap:4px;font-size:14px;font-weight:600">Taille de l’équipe<select id="ovTeam"><option value="auto">Automatique (1 homme, binôme si le chantier remplit deux journées, 3 si nacelle)</option><option value="1" ${b.team=='1'?'selected':''}>1 homme</option><option value="2" ${b.team=='2'?'selected':''}>Binôme</option><option value="3" ${b.team=='3'?'selected':''}>3 hommes</option></select></label></div>
  <div class="two" style="margin-top:12px"><label class="f" style="gap:4px;font-size:14px;font-weight:600">Coordonnées GPS (latitude, longitude)<input id="ovGeo" value="${b.geo?esc(r2(b.geo.lat*1e4)/1e4+', '+r2(b.geo.lon*1e4)/1e4):''}" placeholder="ex. 50.8466, 4.3528"><span class="small muted" style="font-weight:400">${b.geo?'Trajets calculés depuis cette position ('+esc(b.geo.src||'')+').':'Vide : centre de la commune.'} Dans Google Maps, clic droit sur le lieu puis copier les coordonnées.</span></label>
  <div class="f" style="gap:6px;align-content:start"><a class="btnlink" target="_blank" rel="noopener" href="${esc('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(addrOf({...s,cp:b.cp||s.cp})+', Belgique'))}">Voir l’adresse sur Google Maps</a><button type="button" id="ovLoc">Localiser cette adresse</button></div></div>
  <h3 style="margin:18px 0 6px">Plans du site</h3>
  <div id="ovPlans" class="planL"></div>
  <div class="bar" style="margin:8px 0 0"><label class="btnlink" style="cursor:pointer">Joindre un plan (image ou PDF)<input type="file" id="ovPlanF" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" hidden></label><select id="ovPlanScope" aria-label="Portée du plan"><option value="site">Pour ce site</option><option value="client">Pour tous les sites du client</option></select></div>
  <h3 style="margin:18px 0 6px">Machines nécessaires</h3>
  <p class="small muted" style="margin:0 0 8px">Pour toutes les activités de ce site (une nacelle impose une équipe de 3) :</p>${picker('*')}
  ${acts.map(a=>`<p class="small" style="margin:14px 0 6px"><b>Seulement pour ${esc(a)} :</b></p>${picker(a)}`).join('')}
  <div class="bar" style="margin-top:14px"><button class="pri" id="ovSave">Enregistrer et recalculer</button></div>
  <h3 style="margin:18px 0 6px">Passages planifiés</h3>
  <div class="scroll"><table class="stack"><thead><tr><th>Date(s)</th><th>Activité</th><th>Passage</th><th class="r">H planif.</th><th>Équipe</th><th>Statut</th></tr></thead><tbody>${pass.map(({p,r})=>`<tr><td>${r.days.length?r.days.map(x=>dlab(x.d)).slice(0,4).join(', ')+(r.days.length>4?' … ('+r.days.length+' j)':''):'—'}</td><td>${esc(p.act)}</td><td>${esc(p.passage)}</td><td class="r">${fh(r.planned)}</td><td>${esc([...new Set(r.days.flatMap(x=>x.team))].join(' + '))}</td><td>${esc(r.status)}</td></tr>`).join('')}</tbody></table></div>`;
  $('#ov').classList.add('on');$('#ovX').focus();$('#ovX').onclick=closeOv;
  fillPlanList($('#ovPlans'),pt,true);
  $('#ovPlanF').onchange=async e=>{const f=e.target.files[0];if(!f)return;await addPlan(f,pt,$('#ovPlanScope').value);fillPlanList($('#ovPlans'),pt,true)};
  $('#ovLoc').onclick=async e=>{const btn=e.target;btn.textContent='Recherche…';try{const g=await geocode(addrOf({...s,cp:$('#ovCp').value||s.cp})+', Belgique');if(g){$('#ovGeo').value=r2(g.lat*1e4)/1e4+', '+r2(g.lon*1e4)/1e4;toast('Adresse trouvée : '+(g.label||''))}else toast('Adresse introuvable : collez les coordonnées depuis Google Maps')}catch(err){toast('Localisation automatique indisponible ici : collez les coordonnées depuis Google Maps')}btn.textContent='Localiser cette adresse'};
  $('#ovKnReset')&&($('#ovKnReset').onclick=()=>{$$('#ovKn input').forEach(i=>i.checked=(s.jard||[]).includes(i.value));$('#ovKn').dataset.reset='1'});
  $('#ovSave').onclick=()=>{const map={};$$('#ovBody .chips[data-k]').forEach(c=>{const v=[...c.querySelectorAll('input:checked')].map(i=>i.value);if(v.length)map[c.dataset.k]=v});
    const cp=$('#ovCp').value.trim(),team=$('#ovTeam').value;const o={pt,client:s.client,site:s.site,map};
    if(cp&&cp!==String(s.cp||''))o.cp=cp;if(team!=='auto')o.team=team;
    const kn=$$('#ovKn input:checked').map(i=>i.value).sort(),orig=(s.jard||[]).slice().sort();
    if($('#ovKn').dataset.reset!=='1'&&kn.join('|')!==orig.join('|'))o.connait=kn;
    const gv=$('#ovGeo').value.trim();if(gv){const g=parseLatLon(gv);if(!g){toast('Coordonnées non reconnues (format : 50.8466, 4.3528, en Belgique)');return}o.geo=b.geo&&Math.abs(b.geo.lat-g.lat)<1e-4&&Math.abs(b.geo.lon-g.lon)<1e-4?b.geo:g}
    if(Object.keys(map).length||o.cp||o.team||o.connait||o.geo)put('besoins','pt-'+pt,o);else del('besoins','pt-'+pt);toast('Site enregistré, planning recalculé');closeOv()};
}
function openClient(){
  const acts=ALLACTS(),rowN=4;
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">Nouveau client</h2><button id="ovX">Fermer</button></div>
  <form class="f" id="ncForm" autocomplete="off">
  <div class="two"><label>Client<input name="client" list="ncCli" required placeholder="Nom du client"><datalist id="ncCli">${CLIENTS.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label><label>Nom du site / chantier<input name="site" required placeholder="Ex. Jardin principal"></label></div>
  <label>Adresse<input name="adr" placeholder="Rue et numéro"></label>
  <div class="two"><label>Code postal<input name="cp" inputmode="numeric" required></label><label>Commune<input name="ville"></label></div>
  <label>Zone<select name="zone">${ZONES.filter(z=>z!=='À définir').map(z=>`<option value="${esc(z)}">${esc(zl(z))}</option>`).join('')}<option>À définir</option></select></label>
  <label>Facturation<select name="mode"><option value="">À définir plus tard</option><option value="prestation">Au forfait (paie à la prestation)</option><option value="mensuel">Mensualités (montant annuel ÷ 12)</option></select></label>
  <h3 style="margin:8px 0 2px">Prestations comprises dans le marché</h3>
  <p class="small muted" style="margin:0">Poste, nombre de passages par an, heures par passage et mois de réalisation. Les passages sont répartis sur cette période dans le planning 2027.</p>
  ${[...Array(rowN).keys()].map(i=>`<div class="bar" style="gap:6px;flex-wrap:wrap"><select name="a${i}" aria-label="Poste"><option value="">— poste —</option>${acts.map(a=>`<option>${esc(a)}</option>`).join('')}</select><input type="number" name="q${i}" min="0" placeholder="Passages" style="width:100px"><input type="number" name="h${i}" min="0" step="any" placeholder="Heures / passage" style="width:130px"><input type="number" name="m${i}" min="1" max="12" value="4" style="width:70px" aria-label="Du mois"><span class="muted small">à</span><input type="number" name="n${i}" min="1" max="12" value="10" style="width:70px" aria-label="Au mois"></div>`).join('')}
  <div class="bar" style="margin:0"><button class="pri" type="submit">Ajouter le client</button><span class="small muted" id="ncErr" style="color:var(--warn)"></span></div></form>`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;
  const f=$('#ncForm');f.cp.addEventListener('input',()=>{const z=D.zones[f.cp.value.trim()];if(z){f.zone.value=z[1];if(!f.ville.value)f.ville.value=z[0]}});
  f.onsubmit=async e=>{e.preventDefault();const g=n=>f[n].value.trim();const postes={};
    for(let i=0;i<rowN;i++){const a=g('a'+i),q=+g('q'+i);if(a&&q>0){const m1=Math.min(12,Math.max(1,+g('m'+i)||4)),m2=Math.min(12,Math.max(m1,+g('n'+i)||10));postes[a]={qtt:Math.round(q),ht:+g('h'+i)||0,m1,m2}}}
    if(!Object.keys(postes).length){$('#ncErr').textContent='Ajoutez au moins un poste avec un nombre de passages.';return}
    const pt=Math.max(90000,...D.sites.map(x=>+x.pt||0))+1,client=g('client'),site=g('site');
    const hAn=Object.values(postes).reduce((a,o)=>a+o.qtt*o.ht,0),np=Object.values(postes).reduce((a,o)=>a+o.qtt,0);
    await put('sitesAdd','pt'+pt,{pt,client,site,adr:g('adr'),cp:parseInt(g('cp'),10)||null,ville:g('ville'),zone:f.zone.value,hAn,passages:np,created:new Date().toISOString()});
    await put('marche','pt-'+pt,{pt,client,site,postes,updated:new Date().toISOString()});
    if(f.mode.value&&!(ST.clients[slug(client)]||{}).mode)await put('clients',slug(client),{...(ST.clients[slug(client)]||{}),client,mode:f.mode.value});
    S.mkPt=pt;S.mkYear=PLANYEAR;closeOv();location.hash='marche';toast('Client ajouté : passages planifiés, planning recalculé')};
}
function closeOv(){$('#ov').classList.remove('on')}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeOv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeOv()});

// ---------- chantiers ponctuels ----------
const F=()=>$('#cForm');
function machineUse(date){
  const C=ensureCalc(),u=new Map(),push=(id,x)=>{(u.get(id)||u.set(id,[]).get(id)).push(x)};const seen=new Set();
  C.cal.forEach((m,name)=>{const c=m.get(date);if(!c)return;c.items.forEach(it=>{if(it.k!=='rec')return;const p=P.get(it.n);needs(p.pt,p.act).forEach(id=>{const k=id+'|'+p.pt;if(seen.has(k))return;seen.add(k);push(id,{label:p.client+' · '+p.site,who:it.team.join(', '),src:'rec'})})})});
  chantiers().forEach(c=>{if(c.statut!=='Annulé'&&cDays(c).includes(date))(c.machines||[]).forEach(id=>push(id,{label:c.client+' · '+c.site,who:(c.ouvriers||[]).join(', '),src:'ponct',id:c.id}))});
  return u;
}
function refreshAvail(){
  const f=F(),days=range(f.d1.value,f.d2.value,f.we.checked),h=+f.h.value||0,cur=S.editC,C=ensureCalc();
  const sel=new Set([...f.querySelectorAll('#cWho input:checked')].map(i=>i.value));
  const msel=new Set([...f.querySelectorAll('#cMach input:checked')].map(i=>i.value));
  $('#cAvailNote').textContent=days.length?`· ${days.length} jour${days.length>1?'s':''} : ${dlab(days[0])}${days.length>1?' → '+dlab(days.at(-1)):''} · charge récurrente actuelle (elle sera replanifiée autour)`:'· choisissez les dates';
  const zone=f.zone.value;
  const ppl=[...PEOPLE].sort((a,b)=>(b.zone===zone)-(a.zone===zone));
  $('#cWho').innerHTML=ppl.map(p=>{
    let cg=0,out=0,minFree=C.CAP,fixed=0;days.forEach(d=>{const c=C.cal.get(p.name).get(d);if(C.cg.get(p.name).has(d))cg++;else if(!inContract(p,d))out++;else{const pon=c?c.items.filter(i=>i.k==='ponct'&&i.id!==cur).reduce((a,i)=>a+i.h,0):0;fixed=Math.max(fixed,pon);minFree=Math.min(minFree,C.CAP-(c?c.work:0))}});
    let pill='';if(!days.length)pill='';else if(cg)pill=`<span class="pill w">absent ${cg} j</span>`;else if(out)pill=`<span class="pill w">hors contrat</span>`;else if(fixed+h>C.CAP+0.01)pill=`<span class="pill w">déjà ${fh(fixed)} en ponctuel</span>`;else if(minFree>=h-0.01)pill=`<span class="pill ok">libre ${fh(minFree)}</span>`;else pill=`<span class="pill o">récurrent à déplacer</span>`;
    return`<label><input type="checkbox" value="${esc(p.name)}" ${sel.has(p.name)?'checked':''}><span class="nm">${esc(p.name)}<span class="muted small"> · ${esc(p.zone||'')}</span></span>${pill}</label>`}).join('');
  const uses=days.map(d=>machineUse(d));
  $('#cMach').innerHTML=machines().map(m=>{
    const busy=uses.flatMap(u=>(u.get(m.id)||[]).filter(x=>x.id!==cur));
    return`<label><input type="checkbox" value="${esc(m.id)}" ${msel.has(m.id)?'checked':''}><span class="nm">${esc(m.id)} · ${esc(m.modele||'')}<span class="muted small"> · ${esc(m.type)}${m.affecte?' · '+esc(m.affecte):''}</span></span>${days.length?(busy.length?`<span class="pill w" title="${esc([...new Set(busy.map(b=>b.label))].join(' / '))}">occupée ${new Set(busy.map(b=>b.label)).size}×</span>`:'<span class="pill ok">libre</span>'):''}</label>`}).join('');
  teamWarn();
}
function teamWarn(){const f=F();const ms=machines().filter(m=>[...f.querySelectorAll('#cMach input:checked')].some(i=>i.value===m.id));const n=f.querySelectorAll('#cWho input:checked').length;
  $('#cTeamWarn').innerHTML=ms.some(isNacelle)&&n<3?`<div class="warnbox">Nacelle sélectionnée : il faut 3 ouvriers (${n} choisi${n>1?'s':''}).</div>`:'';}
function resetC(){const f=F();f.reset();S.editC=null;$('#cTitle').textContent='Nouveau chantier ponctuel';$('#cDel').hidden=true;f.h.value=PR().cap;
  const d=S.week&&S.week>today?S.week:mon(add(today,7));f.d1.value=d;f.d2.value=d;refreshAvail()}
function editChantier(id){const c=ST.chantiers[id];if(!c)return;location.hash='chantiers';closeOv();
  setTimeout(()=>{const f=F();S.editC=id;['client','site','adr','cp','ville','zone','d1','d2','h','statut','note'].forEach(k=>f[k].value=c[k]??'');f.geo.value=c.geo?c.geo.lat+', '+c.geo.lon:'';f.we.checked=!!c.we;
  f.querySelectorAll('[name=acts]').forEach(i=>i.checked=(c.acts||[]).includes(i.value));
  refreshAvail();f.querySelectorAll('#cWho input').forEach(i=>i.checked=(c.ouvriers||[]).includes(i.value));f.querySelectorAll('#cMach input').forEach(i=>i.checked=(c.machines||[]).includes(i.value));teamWarn();
  $('#cTitle').textContent='Modifier le chantier';$('#cDel').hidden=false;f.scrollIntoView({behavior:'smooth',block:'start'})},0)}
F().addEventListener('input',e=>{const f=F();
  if(e.target.name==='cp'){const z=D.zones[f.cp.value.trim()];if(z){f.zone.value=z[1];if(!f.ville.value)f.ville.value=z[0]}}
  if(e.target.name==='client'){const s=D.sites.find(s=>s.client===f.client.value);if(s&&!f.adr.value){f.adr.value=s.adr||'';f.cp.value=s.cp||'';f.ville.value=s.ville||'';if(s.zone)f.zone.value=s.zone}}
  if(e.target.name==='d1'&&(!f.d2.value||f.d2.value<f.d1.value))f.d2.value=f.d1.value;
  if(['d1','d2','we','h','zone','cp','client'].includes(e.target.name))refreshAvail();
  if(e.target.closest('#cMach,#cWho'))teamWarn()});
F().addEventListener('submit',e=>{e.preventDefault();const f=F();
  if(f.d2.value<f.d1.value){toast('La date de fin précède la date de début');return}
  const o=[...f.querySelectorAll('#cWho input:checked')].map(i=>i.value);
  const id=S.editC||('c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  const gv=f.geo.value.trim(),geo=gv?parseLatLon(gv):null;if(gv&&!geo){toast('Coordonnées non reconnues (format : 50.8466, 4.3528)');return}
  const c={id,geo,client:f.client.value.trim(),site:f.site.value.trim(),adr:f.adr.value.trim(),cp:f.cp.value.trim(),ville:f.ville.value.trim(),zone:f.zone.value,d1:f.d1.value,d2:f.d2.value,h:+f.h.value,we:f.we.checked,statut:f.statut.value,note:f.note.value.trim(),
    acts:[...f.querySelectorAll('[name=acts]:checked')].map(i=>i.value),ouvriers:o,machines:[...f.querySelectorAll('#cMach input:checked')].map(i=>i.value),updated:new Date().toISOString(),created:(ST.chantiers[id]||{}).created||new Date().toISOString()};
  put('chantiers',id,c);toast(S.editC?'Chantier modifié, planning recalculé':'Chantier ajouté, planning recalculé');resetC()});
$('#cCancel').onclick=resetC;
$('#cDel').onclick=()=>{const b=$('#cDel');if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer la suppression';setTimeout(()=>{b.dataset.c='';b.textContent='Supprimer'},4000);return}
  b.dataset.c='';b.textContent='Supprimer';del('chantiers',S.editC);toast('Chantier supprimé');resetC()};
function renderChantiers(){
  const flt=$('#cFilt').value;
  const L=chantiers().filter(c=>flt==='tous'||(flt==='avenir'?c.d2>=today&&c.statut!=='Réalisé'&&c.statut!=='Annulé':(c.d2<today||c.statut==='Réalisé'||c.statut==='Annulé')));
  $('#cList').innerHTML=L.length?L.map(c=>{const n=cDays(c).length,o=c.ouvriers||[];const nac=machines().some(m=>isNacelle(m)&&(c.machines||[]).includes(m.id));return`<div class="card ch"><div class="hd"><div><h3>${esc(c.client)}</h3><div class="muted">${esc(c.site)}${c.adr||c.ville?' · '+esc([c.adr,c.cp,c.ville].filter(Boolean).join(' ')):''}</div></div>
  <div style="text-align:right"><span class="pill ${c.statut==='Annulé'?'w':c.statut==='Prévu'?'o':'ok'}">${esc(c.statut)}</span><div class="num" style="font-size:20px;font-weight:600">${dlabY(c.d1)}${c.d2!==c.d1?' → '+dlabY(c.d2):''}</div></div></div>
  <div style="margin-top:6px">${(c.acts||[]).map(a=>`<span class="tag">${esc(a)}</span>`).join('')}<span class="tag">${n} j × ${fh(c.h)} × ${o.length} pers. = ${fh(n*c.h*o.length)}</span>${nac&&o.length<3?'<span class="tag w">Nacelle : 3 ouvriers requis</span>':''}</div>
  <div class="small" style="margin-top:6px"><b>Équipe :</b> ${esc(o.join(', ')||'à attribuer')}</div>
  <div class="small"><b>Machines :</b> ${(c.machines||[]).map(m=>`<span class="tag m">${esc(mName(m))}</span>`).join('')||'aucune'}</div>
  ${c.note?`<div class="small muted" style="margin-top:4px">${esc(c.note)}</div>`:''}
  <div class="bar" style="margin:10px 0 0">${c.statut!=='Réalisé'&&c.statut!=='Annulé'?`<button data-chdone="${esc(c.id)}" class="pri">Chantier terminé</button>`:''}<button data-ed="${esc(c.id)}">Modifier</button><button data-dup="${esc(c.id)}" class="ghost">Dupliquer</button><button data-go="${esc(c.d1)}" class="ghost">Voir dans le planning</button></div></div>`}).join(''):`<div class="card muted">Aucun chantier ponctuel ${flt==='avenir'?'à venir':flt==='passes'?'passé':''}. Remplissez le formulaire pour en ajouter un.</div>`;
  $$('[data-chdone]').forEach(b=>b.onclick=()=>{const c=ST.chantiers[b.dataset.chdone];if(!c)return;const t=new Date().toISOString().slice(0,10);put('chantiers',c.id,{...c,statut:'Réalisé',dateReal:t,updated:new Date().toISOString()});toast('Chantier terminé : les jours restants sont libérés et le planning est recalculé. Ctrl+Z pour annuler')});
  $$('[data-ed]').forEach(b=>b.onclick=()=>editChantier(b.dataset.ed));
  $$('[data-dup]').forEach(b=>b.onclick=()=>{const c=ST.chantiers[b.dataset.dup];editChantier(c.id);setTimeout(()=>{S.editC=null;$('#cTitle').textContent='Nouveau chantier (copie)';$('#cDel').hidden=true},10)});
  $$('[data-go]').forEach(b=>b.onclick=()=>{setDay(b.dataset.go);S.person='__team';location.hash='planning'});
}

// ---------- machines ----------
const MF=()=>$('#mForm');
function nextMid(){const n=machines().map(m=>+String(m.id).replace(/\D/g,'')||0);return'M'+String(Math.max(0,...n)+1).padStart(3,'0')}
function resetM(){const f=MF();f.reset();S.editM=null;f.id.value=nextMid();f.id.readOnly=false;$('#mTitle').textContent='Ajouter une machine';$('#mDel').hidden=true}
MF().addEventListener('submit',e=>{e.preventDefault();const f=MF();const id=f.id.value.trim();
  if(!S.editM&&machines().some(m=>m.id===id)){toast('Ce numéro existe déjà');return}
  const o={id,type:f.type.value,modele:f.modele.value.trim(),immat:f.immat.value.trim(),affecte:f.affecte.value.trim(),zone:f.zone.value,remarque:f.remarque.value.trim(),updated:new Date().toISOString()};
  put('machines',id,{...(ST.machines[id]||{}),...o});toast(S.editM?'Machine modifiée':'Machine ajoutée au parc');resetM()});
$('#mCancel').onclick=resetM;
$('#mDel').onclick=()=>{const b=$('#mDel'),id=S.editM;if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer';setTimeout(()=>{b.dataset.c='';b.textContent='Retirer du parc'},4000);return}
  b.dataset.c='';b.textContent='Retirer du parc';const base=D.machines.some(m=>m.id===id);
  if(base)put('machines',id,{id,removed:true});else del('machines',id);toast('Machine retirée');resetM()};
function editM(id){const m=machines().find(x=>x.id===id);if(!m)return;const f=MF();S.editM=id;
  ['id','modele','immat','affecte','zone','remarque'].forEach(k=>f[k].value=m[k]??'');if(!MTYPES.includes(m.type))f.type.insertAdjacentHTML('beforeend',`<option>${esc(m.type)}</option>`);f.type.value=m.type;f.id.readOnly=true;
  $('#mTitle').textContent='Modifier '+id;$('#mDel').hidden=false;f.scrollIntoView({behavior:'smooth',block:'start'})}
function renderMachines(){
  const m=S.mweek,days=weekDays(m,false),ms=machines();$('#mLbl').textContent=wLabel(m);
  const uses=days.map(machineUse);const used=ms.filter(x=>uses.some(u=>u.has(x.id)));
  $('#mOcc').innerHTML=used.length?`<table class="stack"><thead><tr><th>Machine</th>${days.map(d=>`<th>${JOURS[dow(d)].slice(0,3)}. ${dlab(d)}</th>`).join('')}</tr></thead><tbody>${used.map(x=>`<tr><td><b>${esc(x.id)}</b> ${esc(x.modele||'')}<div class="muted small">${esc(x.type)}</div></td>${uses.map(u=>{const l=u.get(x.id)||[];const sites=[...new Set(l.map(i=>i.label))];return`<td class="small" style="${sites.length>1?'background:var(--warnbg)':''}">${sites.length>1?'<b style="color:var(--warn)">Conflit · </b>':''}${[...new Set(l.map(i=>`<div>${i.src==='ponct'?'★ ':''}${esc(i.label)}<span class="muted"> · ${esc(i.who)}</span></div>`))].join('')}</td>`}).join('')}</tr>`).join('')}</tbody></table><p class="small muted">★ = chantier ponctuel. « Conflit » = la machine est demandée sur plusieurs sites le même jour : à vérifier.</p>`:'<div class="card muted">Aucune machine réservée cette semaine.</div>';
  $('#mTbl').innerHTML=`<thead><tr><th>N°</th><th>Type</th><th>Modèle</th><th>Immatriculation</th><th>Affectée à</th><th class="r">Sites récurrents</th><th class="r">Ponctuels</th><th></th></tr></thead><tbody>${ms.map(x=>{
    const ns=Object.values(ST.besoins).filter(b=>Object.values(b.map||{}).flat().includes(x.id)).length;
    const nc=chantiers().filter(c=>(c.machines||[]).includes(x.id)&&c.d2>=today).length;
    return`<tr><td><b>${esc(x.id)}</b>${x.base?'':' <span class="pill o">ajoutée</span>'}</td><td>${esc(x.type)}</td><td>${esc(x.modele)}</td><td>${esc(x.immat||'')}</td><td>${esc(x.affecte||'')}</td><td class="r">${ns||''}</td><td class="r">${nc||''}</td><td><button class="ghost" data-em="${esc(x.id)}">Modifier</button></td></tr>`}).join('')}</tbody>`;
  $$('[data-em]').forEach(b=>b.onclick=()=>editM(b.dataset.em));
}
