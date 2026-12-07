// ---------- consignes par client / site ----------
const toH=t=>{const[a,b]=String(t||'').split(':').map(Number);return isNaN(a)?0:a+(b||0)/60};
const SEED_CLIENT={'EQUANS SERVICES S.A. / N.V.':{days:[1,3]}}; // contrat d'entretien Sibelga : mardi et jeudi (modifiable dans Clients & consignes)
const JL=['Lun.','Mar.','Mer.','Jeu.','Ven.'];
const legacyContacts=i=>(i.contactName||i.contactTel)?[{name:i.contactName||'',role:'',email:'',tel:i.contactTel||''}]:[];
const contactsOf=i=>(Array.isArray(i.contacts)?i.contacts:[]).concat(Array.isArray(i.contacts)&&i.contacts.length?[]:legacyContacts(i));
function clientInfo(client){return{...(SEED_CLIENT[client]||{}),...(((ST.clients[slug(client||'')]||{}).info)||{})}}
function infoOf(pt){const st=SITES.get(pt)||{},c=clientInfo(st.client),o=((ST.besoins['pt-'+pt]||{}).info)||{};
  const r={...c};if(o.arr)r.arr=o.arr;if(o.badge)r.badge=o.badge;if(o.badgeNote)r.badgeNote=o.badgeNote;if(o.permis)r.permis=o.permis;if(o.permisNote)r.permisNote=o.permisNote;
  if(Array.isArray(o.days)&&o.days.length)r.days=o.days;if(Array.isArray(o.suppDays)&&o.suppDays.length)r.suppDays=o.suppDays;
  r.siteNotes=o.notes||'';r.contacts=contactsOf(c).concat(contactsOf(o));
  r.has=!!(r.arr||r.badge==='oui'||r.permis==='oui'||+r.noticeDays>0||r.contacts.length||r.acces||r.consignes||r.siteNotes||(r.days&&r.days.length));return r}
function allowedDays(p){const i=infoOf(p.pt),dd=Array.isArray(i.days)&&i.days.length?i.days:null,sd=Array.isArray(i.suppDays)&&i.suppDays.length?i.suppDays:null;
  if(p.supp){if(sd)return new Set(sd);if(dd)return new Set([0,1,2,3,4].filter(x=>!dd.includes(x)));return null}
  return dd?new Set(dd):null}
function leafGap(p){if(!/feuille/i.test(p.act||''))return 0;const st=SITES.get(p.pt)||{};if((ST.clients[slug(st.client||'')]||{}).mode!=='prestation')return 0;return Math.max(0,+PR().leafGap||0)}
const ctLine=c=>[c.name,c.role?'('+c.role+')':'',c.email,c.tel].filter(Boolean).join(' ');
function infoLine(pt){if(pt==null)return'';const i=infoOf(pt);if(!i.has)return'';const o=[];
  if(i.arr)o.push('Arrivée '+i.arr);if(i.badge==='oui')o.push('Badge requis'+(i.badgeNote?' ('+i.badgeNote+')':''));
  if(+i.noticeDays>0)o.push('Prévenir '+i.noticeDays+' j '+(i.noticeType==='cal'?'':'ouvrables ')+'avant'+(i.noticeWho?' ('+i.noticeWho+')':''));
  if(i.permis==='oui')o.push('Permis de travail requis'+(i.permisNote?' ('+i.permisNote+')':''));
  if(i.contacts.length)o.push((i.contacts.length>1?'Contacts : ':'Contact : ')+i.contacts.map(ctLine).join(' ; '));
  if(i.acces)o.push(i.acces);if(i.consignes)o.push(i.consignes);if(i.siteNotes)o.push(i.siteNotes);return o.join(' · ')}
function noticeDate(d,n,type){n=Math.round(+n||0);if(type==='cal')return add(d,-n);let x=d;while(n>0){x=add(x,-1);if(dow(x)<5&&!D.feries[x])n--}return x}
function noticeList(from,to){const C=ensureCalc(),m=new Map();
  C.res.forEach((r,n)=>{const p=P.get(n);if(!p)return;const i=infoOf(p.pt);if(!(+i.noticeDays>0))return;
    r.days.forEach(e=>{if(e.d<from||e.d>to)return;const key=slug(p.client)+'_'+e.d;let g=m.get(key);
      if(!g){g={key,client:p.client,d:e.d,warnBy:noticeDate(e.d,i.noticeDays,i.noticeType),info:i,sites:new Set(),acts:new Set(),done:!!ST.prevenus[key]};m.set(key,g)}
      g.sites.add(p.site);g.acts.add(p.act)})});
  return[...m.values()].sort((a,b)=>a.warnBy.localeCompare(b.warnBy)||a.client.localeCompare(b.client))}
function noticeHTML(list,withDate){return list.map(g=>{const late=!g.done&&g.warnBy<=today;
  return`<div class="bar" style="margin:6px 0;gap:8px"><label class="grow small" style="display:flex;gap:8px;align-items:flex-start;font-weight:500"><input type="checkbox" data-prev="${esc(g.key)}" ${g.done?'checked':''} style="width:20px;min-height:20px;margin-top:2px"><span><b>${esc(g.client)}</b> · ${esc([...g.acts].join(', '))} · passage ${JOURS[dow(g.d)].slice(0,3)}. ${dlab(g.d)}<br><span class="${late?'':'muted'}" style="${late?'color:var(--warn);font-weight:600':''}">${g.done?'Prévenu':'À prévenir '+(late?'maintenant':'avant le '+dlab(g.warnBy))}${g.info.noticeWho?' · '+esc(g.info.noticeWho):''}${g.info.contactTel?' · '+esc(g.info.contactName||'')+' '+esc(g.info.contactTel):''}</span></span></label></div>`}).join('')}
function bindNotice(root){root.querySelectorAll('[data-prev]').forEach(i=>i.onchange=()=>{const k=i.dataset.prev;if(i.checked)put('prevenus',k,{key:k,at:new Date().toISOString()});else del('prevenus',k)})}
function itemInfo(it,name){
  if(it.k==='ponct'){const c=ST.chantiers[it.id]||{};return{act:(c.acts||[]).join(', ')||'Chantier ponctuel',client:c.client,site:c.site,adr:[c.adr,c.cp,c.ville].filter(Boolean).join(' '),mach:c.machines||[],partner:(it.team||[]).filter(x=>x!==name),code:''}}
  const p=P.get(it.n)||{},s=SITES.get(p.pt)||{};const code=Object.keys(D.codes).find(k=>D.codes[k]===p.act)||'';
  return{act:p.act,client:p.client,site:p.site,adr:[s.adr,s.cp,s.ville].filter(Boolean).join(' '),mach:needs(p.pt,p.act),partner:(it.team||[]).filter(x=>x!==name),passage:p.passage,code,pt:p.pt};
}
function tour(name,d){
  const key=name+'|'+d;if(TOURS.has(key))return TOURS.get(key);
  const C=ensureCalc();const c=C.cal.get(name)?.get(d);
  if(!c||!c.items.length){TOURS.set(key,null);return null}
  const byKey=new Map();
  c.items.forEach(it=>{const k=it.loc.key;let s=byKey.get(k);if(!s){s={key:k,loc:it.loc,items:[],work:0,team:1};byKey.set(k,s)}s.items.push(it);s.work+=it.h;s.team=Math.max(s.team,(it.team||[]).length)});
  const stops=[...byKey.values()];
  const tk=slug(name)+'_'+d,ch=ST.tournees[tk]&&ST.tournees[tk].first;
  const startH=toH(C.pr.start||'07:00'),req=s=>Math.max(0,...s.items.map(it=>{const p=it.k==='rec'?P.get(it.n):null;return p?toH(infoOf(p.pt).arr):0}));
  let first=stops.find(s=>s.key===ch);
  if(!first){const tm=stops.filter(s=>s.team>1).sort((a,b)=>b.team-a.team||b.work-a.work);
    if(tm.length)first=tm[0];else{const cx=stops.reduce((a,s)=>a+s.loc.lat,0)/stops.length,cy=stops.reduce((a,s)=>a+s.loc.lon,0)/stops.length;
      first=stops.reduce((a,s)=>km(s.loc,{lat:cx,lon:cy})>km(a.loc,{lat:cx,lon:cy})?s:a,stops[0])}
    const free=stops.filter(s=>req(s)<=startH+0.01);if(free.length&&free.length<stops.length&&req(first)>startH+0.01)first=free.find(s=>s.team>1)||free[0]}
  // plus proche voisin depuis le premier chantier, puis 2-opt (départ fixé)
  const order=[first],rest=stops.filter(s=>s!==first);
  while(rest.length){const l=order.at(-1);let bi=0,bt=1e9;rest.forEach((s,i)=>{const t=trav(l.loc,s.loc);if(t<bt){bt=t;bi=i}});order.push(rest.splice(bi,1)[0])}
  const T=(a,b)=>trav(a.loc,b.loc);
  for(let imp=true,g=0;imp&&g<50;g++){imp=false;for(let i=1;i<order.length-1;i++)for(let j=i+1;j<order.length;j++){
    const a=order[i-1],b=order[i],c2=order[j],e=order[j+1];const before=T(a,b)+(e?T(c2,e):0),after=T(a,c2)+(e?T(b,e):0);
    if(after<before-1e-9){order.splice(i,j-i+1,...order.slice(i,j+1).reverse());imp=true}}}
  const pr=C.pr;const[hh,mm]=String(pr.start||'07:30').split(':').map(Number);let t=hh+(mm||0)/60,paused=false,travel=0,dist=0,work=0,wait=0;
  order.forEach((s,i)=>{if(i){const tt=T(order[i-1],s);s.legH=tt;s.legKm=roadKm(order[i-1].loc,s.loc);t+=tt;travel+=tt;dist+=s.legKm}else{s.legH=0;s.legKm=0}
    const rq=req(s);if(rq>t){wait+=rq-t;t=rq}s.arr=t;t+=s.work;work+=s.work;s.dep=t;if(!paused&&t>=12&&i<order.length-1&&pr.pause){t+=pr.pause/60;s.pause=true;paused=true}});
  const out={stops:order,travel,dist,work,wait,end:t,start:hh+(mm||0)/60,over:work+(pr.inclTrav?travel:0)>C.capD(d)+0.05,firstKey:first.key,chosen:!!ch};
  TOURS.set(key,out);return out;
}
function dayInfo(name,d){
  const C=ensureCalc();const p=person(name)||{};
  return{conge:C.cg.get(name)?.has(d),ferie:D.feries[d],out:!inContract(p,d),tour:tour(name,d)};
}
function syncWarn(name,d,stop){
  const w=[];stop.items.forEach(it=>(it.team||[]).filter(x=>x!==name).forEach(o=>{const t=tour(o,d);const s=t&&t.stops.find(x=>x.key===stop.key);if(s&&Math.abs(s.arr-stop.arr)>0.34)w.push(o+' arrive à '+clock(s.arr))}));
  return[...new Set(w)];
}

// ---------- options ----------
function fillSelects(){
  const zo='<option value="">Toutes les zones</option>'+ZONES.map(z=>`<option value="${esc(z)}">${esc(zl(z))}</option>`).join('');
  $('#zSel').innerHTML=zo;$('#qZone').innerHTML=zo;$('#gZone').innerHTML=zo;
  $('#qAct').innerHTML='<option value="">Toutes les activités</option>'+Object.values(D.codes).map(a=>`<option>${esc(a)}</option>`).join('');
  $('#qMonth').innerHTML='<option value="">Toute l’année</option>'+MOISL.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');
  $('#qStat').innerHTML='<option value="">Tous les statuts</option><option>Planifié</option><option value="Partiel">Partiel</option><option value="Non planifié">Non planifié</option><option value="hors">Planifié hors fenêtre</option><option value="À chiffrer">À chiffrer (heures vides)</option><option value="ponct">Chantiers ponctuels</option><option value="k2">Binômes</option><option value="k3">Équipes de 3 (nacelle)</option><option value="unk">Personne ne connaît le chantier</option><option value="Réalisé">Réalisés</option><option value="En cours">En cours</option><option value="Hors marché">Hors marché</option>';
  $('#dlClients').innerHTML=CLIENTS.map(c=>`<option value="${esc(c)}">`).join('');
  const zf='<option value="">À définir</option>'+ZONES.map(z=>`<option value="${esc(z)}">${esc(zl(z))}</option>`).join('');
  $('#cForm').zone.innerHTML=zf;$('#wxZone').innerHTML='<option value="*">Toutes les zones</option>'+ZONES.filter(z=>z!=='À définir').map(z=>`<option value="${esc(z)}">${esc(zl(z))}</option>`).join('');$('#mForm').zone.innerHTML=zf;$('#eForm').zone.innerHTML=ZONES.filter(z=>z!=='À définir').map(z=>`<option value="${esc(z)}">${esc(zl(z))}</option>`).join('');
  const mo=MOISL.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');$('#eForm').m1.innerHTML=mo;$('#eForm').m2.innerHTML=mo;
  $('#mForm').type.innerHTML=MTYPES.map(t=>`<option>${t}</option>`).join('');
  $('#cActs').innerHTML=Object.values(D.codes).concat(['Abattage','Plantation','Autre']).map(a=>`<label><input type="checkbox" name="acts" value="${esc(a)}">${esc(a)}</label>`).join('');
  $('#annTbl').innerHTML='<thead><tr><th>Client</th><th>N°</th><th>Prestations (passages/an)</th><th>Échéance</th></tr></thead><tbody>'+D.annuels.map(a=>`<tr><td>${esc(a.client)}</td><td>${esc(a.num)}</td><td>${Object.entries(a.acts).map(([k,v])=>`<span class="tag">${esc(k)} ×${esc(v)}</span>`).join('')||'<span class="muted">—</span>'}</td><td>${a.echeance&&/^\d{4}-/.test(a.echeance)?dlabY(a.echeance):esc(a.echeance||'')}</td></tr>`).join('')+'</tbody>';
}

let PSIG='';
function fillPeople(){
  const all=ALLP(),sig=all.map(p=>p.name).join('|');if(sig===PSIG)return;PSIG=sig;
  const lab=p=>`<option value="${esc(p.name)}">${esc(p.name)}${p.contrat&&!p.fixe?' · '+esc(p.contrat):''}</option>`;
  const grouped=ZONES.map(z=>{const l=PEOPLE.filter(p=>p.zone===z);return l.length?`<optgroup label="${esc(z)}">${l.map(lab).join('')}</optgroup>`:''}).join('');
  const v=VIRT();
  const keep=[$('#pSel').value,$('#gForm').person.value,$('#qWho').value];
  $('#pSel').innerHTML='<option value="__team">Toute l’équipe (vue d’ensemble)</option>'+grouped+(v.length?`<optgroup label="Saisonniers à recruter (proposés)">${v.map(lab).join('')}</optgroup>`:'');
  $('#gForm').person.innerHTML=grouped;
  $('#qWho').innerHTML='<option value="">Tous les ouvriers</option>'+all.map(p=>`<option>${esc(p.name)}</option>`).join('');
  if(keep[1])$('#gForm').person.value=keep[1];$('#qWho').value=keep[2]||'';
  if(S.person!=='__team'&&!person(S.person))S.person='__team';
}
// ---------- regroupement par secteur ----------
const SECT={'Bruxelles Nord + Flandre':'J1','Bruxelles Sud + BW':'P1'};const zl=z=>SECT[z]?z+' ('+SECT[z]+')':z;
const zRank=z=>{const i=ZONES.indexOf(z||'');return i<0?99:i};
const zSort=(arr,get)=>arr.slice().sort((a,b)=>zRank(get(a))-zRank(get(b))||String(get(a)||'').localeCompare(String(get(b)||''),'fr'));
function zRows(arr,get,cols,row,info){let last=null,out='';const n={};arr.forEach(x=>{const z=get(x)||'Sans secteur';n[z]=(n[z]||0)+1});
  zSort(arr,get).forEach(x=>{const z=get(x)||'Sans secteur';if(z!==last){last=z;out+=`<tr class="zrow"><td colspan="${cols}" style="background:#e4eee7;color:var(--forest);font-weight:700;padding:8px 10px">${esc(zl(z))} · ${n[z]} personne${n[z]>1?'s':''}${info?esc(info(z)):''}</td></tr>`}out+=row(x)});return out}
// ---------- équipe & saisonniers ----------
function renderEquipeTab(){
  const C=ensureCalc();
  const hrs=n=>{let w=0,d=0;(C.cal.get(n)||new Map()).forEach(c=>{if(c.work>0){w+=c.work;d++}});return[w,d]};
  $('#eVirtWrap').hidden=!C.virt.length;
  $('#eVirt').innerHTML=C.virt.length?C.virt.map(v=>`<div class="card ch"><div class="hd"><div><h3>${esc(v.name)}</h3><div class="muted">${esc(v.zone)} · du ${dlab(v.d1)} au ${dlabY(v.d2)}</div></div><div style="text-align:right"><div class="num" style="font-size:22px;font-weight:600">${fh(v.h)}</div><div class="small muted">${v.days} jours de travail</div></div></div>
    <div class="bar" style="margin:10px 0 0"><button data-hire="${esc(v.name)}" class="pri">Ajouter à l’équipe…</button><button data-see="${esc(v.name)}" class="ghost">Voir son planning</button></div></div>`).join(''):'<div class="card muted">Aucun saisonnier supplémentaire nécessaire avec l’équipe et les règles actuelles.</div>';
  const by=S.eBy!=='liste',zopt=cur=>[...new Set(ZONES.concat(cur?[cur]:[]))].map(z=>`<option value="${esc(z)}" ${z===cur?'selected':''}>${esc(zl(z))}</option>`).join('');
  const ROW=p=>{const[w,d]=hrs(p.name);return`<tr><td><b>${esc(p.name)}</b>${p.remarque?`<div class="muted small">${esc(p.remarque)}</div>`:''}</td><td><span class="pill ${p.fixe?'ok':'o'}">${esc(p.fixe?'Fixe · '+p.contrat:p.contrat)}</span></td><td><select class="sm" data-ezone="${esc(p.name)}" aria-label="Secteur de ${esc(p.name)}">${zopt(p.zone||'')}</select></td><td class="small">${MOISL[(p.m1||1)-1]} → ${MOISL[(p.m2||12)-1]}</td><td class="r">${fh(w)}</td><td class="r">${d}</td><td>${p.fixe?'':`<button class="sm ghost" data-eed="${esc(p.name)}">Modifier</button>`}<button class="sm ghost danger" data-erm="${esc(p.name)}">Supprimer</button><button class="sm ghost" data-see="${esc(p.name)}">Planning</button></td></tr>`};
  const sorted=PEOPLE.slice().sort((a,b)=>(b.fixe-a.fixe)||a.name.localeCompare(b.name));
  const zinfo=z=>{const l=PEOPLE.filter(p=>(p.zone||'Sans secteur')===z),v=C.virt.filter(p=>(p.zone||'Sans secteur')===z).length,hh=l.reduce((a,p)=>a+hrs(p.name)[0],0);return' · '+fh(hh)+' planifiées'+(v?' · + '+v+' saisonnier'+(v>1?'s':'')+' à recruter':'')};
  $('#eTbl').innerHTML=`<thead><tr><th>Nom</th><th>Contrat</th><th>Secteur</th><th>Présence</th><th class="r">H planifiées</th><th class="r">Jours</th><th></th></tr></thead><tbody>${by?zRows(sorted,p=>p.zone,7,ROW,zinfo):sorted.map(ROW).join('')}</tbody>`;
  $$('[name=eby]').forEach(i=>{i.checked=i.value===(by?'zone':'liste');i.onchange=()=>{S.eBy=i.value;renderEquipeTab()}});
  $$('[data-ezone]').forEach(s=>s.onchange=()=>{const n=s.dataset.ezone,p=PEOPLE.find(x=>x.name===n);if(!p)return;const id=slug(n),cur=ST.personnel[id]||{};
    put('personnel',id,p.base?{...cur,name:n,zone:s.value,updated:new Date().toISOString()}:{...cur,...p,zone:s.value,updated:new Date().toISOString()});toast(n+' passe dans le secteur « '+s.value+' », planning recalculé')});
  $$('[data-see]').forEach(b=>b.onclick=()=>{S.person=b.dataset.see;location.hash='planning'});
  $$('[data-hire]').forEach(b=>b.onclick=()=>{const v=C.virt.find(x=>x.name===b.dataset.hire);const f=$('#eForm');resetE();f.zone.value=v.zone;f.m1.value=v.m1;f.m2.value=v.m2;f.name.focus();$('#eTitle').textContent='Recruter : '+v.name;f.scrollIntoView({behavior:'smooth',block:'start'})});
  $$('[data-eed]').forEach(b=>b.onclick=()=>{const p=person(b.dataset.eed),f=$('#eForm');S.editE=p.name;f.name.value=p.name;f.name.readOnly=true;f.contrat.value=['Saisonnier','Intérim'].includes(p.contrat)?p.contrat:/^CDI/i.test(p.contrat||'')?'CDI':'Saisonnier';f.zone.value=p.zone;f.m1.value=p.m1||1;f.m2.value=p.m2||12;$('#eTitle').textContent='Modifier '+p.name;f.scrollIntoView({behavior:'smooth',block:'start'})});
  $$('[data-erm]').forEach(b=>b.onclick=()=>{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer';setTimeout(()=>{b.dataset.c='';b.textContent='Supprimer'},4000);return}
    const n=b.dataset.erm,base=BASEP.some(p=>p.name===n);if(base)put('personnel',slug(n),{name:n,removed:true});else del('personnel',slug(n));toast(n+' retiré de l’équipe, planning recalculé')});
}
function resetE(){const f=$('#eForm');f.reset();S.editE=null;f.name.readOnly=false;const p=PR();f.m1.value=p.s1;f.m2.value=p.s2;$('#eTitle').textContent='Ajouter un ouvrier'}
$('#eCancel').onclick=resetE;
$('#eForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,n=f.name.value.trim().replace(/\s+/g,' ');
  if(!n)return;if(!S.editE&&person(n)&&!person(n).virtual){toast('Ce nom existe déjà');return}
  if(+f.m2.value<+f.m1.value){toast('Le mois de fin précède le mois de début');return}
  put('personnel',slug(n),{name:n,contrat:f.contrat.value,zone:f.zone.value,m1:f.contrat.value==='CDI'?1:+f.m1.value,m2:f.contrat.value==='CDI'?12:+f.m2.value,actif:'Oui',updated:new Date().toISOString()});
  toast(S.editE?'Ouvrier modifié, planning recalculé':n+' ajouté, planning recalculé');resetE()});
