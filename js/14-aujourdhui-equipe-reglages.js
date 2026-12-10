/* ===== Navigation par groupes, écran « Aujourd’hui », « Mon équipe », réglages ===== */
const TABGRP={today:'today',planning:'plan',equipej:'plan',meteo:'plan',manuel:'plan',carte:'carte',marche:'chant',clients:'chant',cdc:'chant',chantiers:'chant',supp:'chant',restant:'chant',compare:'chant',equipe:'equipe',conges:'equipe',skills:'equipe',chomeco:'equipe',reglages:'regl',machines:'regl',interroger:'regl'};
const FIRSTTAB={today:'today',plan:'planning',carte:'carte',chant:'marche',equipe:'equipe',regl:'reglages'};
const UI={m:(()=>{try{return localStorage.getItem('laurenty-ui')||'simple'}catch(e){return'simple'}})(),hide:(()=>{try{return new Set(JSON.parse(localStorage.getItem('laurenty-hide')||'[]'))}catch(e){return new Set()}})()};
const NOHIDE=['today','reglages'];
const grpVisible=g=>Object.entries(TABGRP).some(([t,gg])=>gg===g&&(!UI.hide.has(t)||NOHIDE.includes(t)));
const saveHide=()=>{try{localStorage.setItem('laurenty-hide',JSON.stringify([...UI.hide]))}catch(e){}};
const nextWork=d=>{while(!isWorkDay(d))d=add(d,1);return d};
const prevWork=d=>{do{d=add(d,-1)}while(!isWorkDay(d));return d};
const dshort=d=>JOURS[dow(d)].slice(0,3)+'. '+dlab(d);
function clientColor(c){if(!MCOL||MCOL._n!==SITES.size){mapColors();MCOL._n=SITES.size}const m=MCOL.get(c);return m?`hsl(${m.h} ${m.sat}% 48%)`:'#9ca3af'}
function nextBusyDay(d){for(let i=0;i<40;i++){d=nextWork(add(d,1));if(ALLP().some(p=>tour(p.name,d)))return d}return null}
function todoList(d0){
  const C=ensureCalc(),L=[],lim3=add(d0,3),lim14=add(d0,14);
  if(WX.status==='ok'){let d=d0,k=0;for(let i=0;i<10&&k<5;i++,d=add(d,1)){if(!isWorkDay(d))continue;k++;
    const hit=WXZ().map(z=>({z,w:wxEval(z,d)})).filter(x=>x.w&&x.w.lvl>0&&!isIntem(x.z,d));if(!hit.length)continue;
    const lv=Math.max(...hit.map(x=>x.w.lvl));
    L.push({lvl:lv===2&&d<=lim3?2:1,d,t:`${lv===2?'Alerte':'Vigilance'} météo · ${dshort(d)}`,s:hit.map(x=>x.z+' : '+(x.w.reasons[0]||'')).join(' · '),btn:'Voir la météo',go:{hash:'meteo'}})}}
  noticeList(today,add(today,60)).filter(g=>!g.done&&g.warnBy<=lim14).forEach(g=>L.push({lvl:g.warnBy<=add(d0,1)?2:1,d:g.warnBy,t:`Prévenir ${g.client}`,s:`${[...g.acts].join(', ')} · passage ${dshort(g.d)}${g.warnBy<=today?' · à faire maintenant':' · avant le '+dlab(g.warnBy)}${g.info.noticeWho?' · '+g.info.noticeWho:''}`,btn:'C’est fait',prev:g.key}));
  const un=[...C.res.entries()].filter(([n,r])=>r.status==='Non planifié'||r.status==='Partiel').map(([n,r])=>({p:P.get(n),r})).filter(x=>x.p);
  if(un.length){un.sort((a,b)=>String(a.p.f2).localeCompare(String(b.p.f2)));const e=un[0].p.f2;
    L.push({lvl:e<=lim14?2:1,d:e,t:`${un.length} passage${un.length>1?'s':''} non ou partiellement planifié${un.length>1?'s':''}`,s:'Les plus urgents : '+un.slice(0,3).map(x=>x.p.client+' ('+x.p.act+')').join(' · '),btn:'Voir la liste',more:1})}
  const byD=new Map();C.cal.forEach((m,n)=>m.forEach((c,d)=>{if(d>=d0&&d<=lim14&&c.items.length){const l=c.work+(C.pr.inclTrav?c.trav:0);if(l<C.minD(d)-0.01){const e=byD.get(d)||byD.set(d,{n:0,miss:0}).get(d);e.n++;e.miss+=C.capD(d)-l}}}));
  {const ds=[...byD.keys()].sort(),urg=ds.filter(d=>d<=lim3),lat=ds.filter(d=>d>lim3);
   const mk=(arr,lvl)=>{if(!arr.length)return;const n=arr.reduce((a,d)=>a+byD.get(d).n,0),miss=arr.reduce((a,d)=>a+byD.get(d).miss,0);
     L.push({lvl,d:arr[0],t:`${n} journée${n>1?'s':''} incomplète${n>1?'s':''} ${lvl===2?'dans les 3 prochains jours':'dans les 2 semaines'}`,s:`${arr.map(dshort).join(' · ')} · il manque ${fh(miss)} au total`,btn:'Ouvrir le '+dshort(arr[0]),go:{hash:'planning',day:arr[0],view:'day',person:'__team'}})};
   mk(urg,2);mk(lat,1)}
  {const pc=pastToConfirm(d0);if(pc.length)L.push({lvl:1,d:pc[0].last,t:`${pc.length} passage${pc.length>1?'s':''} passé${pc.length>1?'s':''} à confirmer`,s:'Terminés comme prévu ? Le planning se met à jour dès que vous confirmez · '+pc.slice(0,3).map(x=>x.p.client).join(' · ')+(pc.length>3?' …':''),btn:'Confirmer',confirm:1})}
  {const pr=ceProposals().filter(x=>x.mon<=lim14&&add(x.mon,4)>=d0);
   if(pr.length){let lw='';C.cal.forEach(m=>m.forEach((c,d)=>{if(c.items.length&&d>lw)lw=d}));
     const who=[...new Set(pr.map(x=>x.person))],nd=pr.reduce((a,x)=>a+x.days.length,0),fin=lw&&lw<lim14;
     L.push({lvl:fin?2:1,d:pr[0].mon,t:fin?`Plus de chantier planifié après le ${dlab(lw)} : chômage économique à valider`:`Chômage économique à valider : ${who.length} ouvrier${who.length>1?'s':''}`,s:`${nd} jour${nd>1?'s':''} sans chantier sur ${who.length} ouvrier${who.length>1?'s':''}, hors semaines obligatoires de couleur (protégées) · ${who.slice(0,3).join(', ')}${who.length>3?' …':''}`,btn:'Voir les propositions',go:{hash:'chomeco'}})}}
  {const mand=new Map();PEOPLE.forEach(p=>{if(!ceEligible(p))return;for(let d=d0;d<=lim14;d=add(d,1)){if(!isWorkDay(d)||!ceProt(p.name,d)||!inContract(p,d)||congeBase(p.name).has(d)||tour(p.name,d)||fixRow(p.name,d))continue;(mand.get(p.name)||mand.set(p.name,[]).get(p.name)).push(d)}});
   if(mand.size)L.push({lvl:1,d:[...mand.values()][0][0],t:`Semaine obligatoire sans chantier : ${mand.size} ouvrier${mand.size>1?'s':''}`,s:'Ils doivent travailler cette semaine (couleur obligatoire) : prévoir un chantier, une formation ou l’entretien du matériel · '+[...mand.keys()].slice(0,4).join(', ')+(mand.size>4?' …':''),btn:'Voir l’équipe',go:{hash:'chomeco'}})}
  Object.values(ST.competences).filter(c=>c&&c.expiry&&PEOPLE.some(p=>p.name===c.person)&&expState(c)).forEach(c=>{const ex=expState(c)==='exp';L.push({lvl:ex?2:1,d:c.expiry,t:`${typeLabel(c.type)} · ${c.person}`,s:ex?'Expiré le '+dlab(c.expiry):'À renouveler avant le '+dlab(c.expiry),btn:'Voir',go:{hash:'skills'}})});
  const nc=[...C.res.values()].filter(r=>String(r.status).startsWith('À chiffrer')).length;
  if(nc)L.push({lvl:0,t:`${nc} passages à chiffrer`,s:'Heures non saisies pour ces postes : ils restent sans durée dans le planning',btn:'Chiffrer',go:{hash:'marche'}});
  if(C.virt.length)L.push({lvl:0,t:`${C.virt.length} saisonniers à recruter`,s:'Besoin calculé par le planning (avril → octobre)',btn:'Équipe',go:{hash:'equipe'}});
  L.sort((a,b)=>b.lvl-a.lvl||String(a.d||'9').localeCompare(String(b.d||'9')));return L}
function goTo(g){if(g.person)S.person=g.person;if(g.view)S.view=g.view;if(g.day)setDay(g.day);location.hash=g.hash;renderNow()}
function renderToday(){
  const el=$('#todayBody');if(!el)return;const C=ensureCalc(),dF=nextWork(today);
  if(!S.todayD||!isWorkDay(S.todayD))S.todayD=dF;const d=S.todayD;
  const L=todoList(dF),n2=L.filter(x=>x.lvl===2).length,n1=L.filter(x=>x.lvl===1).length,n0=L.filter(x=>x.lvl===0).length,lim=S.todoAll?99:6,shown=L.slice(0,lim);
  const ppl=ALLP().filter(p=>visibleIn(p,[d])),work=ppl.filter(p=>tour(p.name,d));
  const gs=crewsOf(work,d).sort((a,b)=>String(a.names[0].zone||'').localeCompare(String(b.names[0].zone||''))||crewName(a).localeCompare(crewName(b)));
  const fxs=ppl.filter(p=>!tour(p.name,d)&&fixRow(p.name,d)),abs=ppl.filter(p=>!p.virtual&&C.cg.get(p.name)?.has(d)),ci=ppl.some(p=>!p.virtual&&isIntem(p.zone,d)&&inContract(p,d));
  const crew=g=>{const t=g.t,nm=g.names[0].name;const sts=t.stops.map(s=>{const f=itemInfo(s.items[0],nm),acts=[...new Set(s.items.map(i=>itemInfo(i,nm).act))].join(', '),fin=s.items.length>0&&s.items.every(i=>i.k==='rec'&&(i.done||(ST.realisations['n'+i.n]||{}).done));
      return`<div class="tstop${fin?' tfin':''}"><span class="hr">${clock(s.arr)}</span><i class="cdot" style="background:${clientColor(f.client)}"></i><b>${esc(f.client||'')}</b>${f.site&&f.site!==f.client?' · '+esc(f.site):''}<div class="small muted" style="margin-left:56px">${esc(acts)} · ${fh(s.work)}${fin?` <span class="tag ok">✓ Terminé</span> <button class="sm ghost qund" data-qu="${esc(s.items[0].n)}">Annuler</button>`:s.items.filter(i=>i.k==='rec'&&!i.done&&!ST.realisations['n'+i.n]).map(i=>` <button class="sm ghost qfin" data-qf="${esc(i.n)}" data-qd="${d}">Terminé${s.items.length>1?' · '+esc(itemInfo(i,nm).act):''}</button>`).join('')}</div></div>`}).join('');
    const inc=t.work+(C.pr.inclTrav?t.travel:0)<C.minD(d)-0.01;
    return`<div class="tcard" data-p="${esc(nm)}" style="border-left-color:${clientColor(itemInfo(t.stops[0].items[0],nm).client)}"><div class="bar" style="margin:0 0 4px;gap:6px"><b class="grow">${esc(crewName(g))}</b><span class="pill">${g.names.length} homme${g.names.length>1?'s':''}</span>${inc?'<span class="pill w">incomplète</span>':''}</div>${sts}<div class="small muted">${esc(g.names[0].zone||'')} · ${fh(t.work)} de travail</div></div>`};
  el.innerHTML=`<div class="bar" style="margin-bottom:4px"><h2 class="grow" style="margin:0">${d===today?'Aujourd’hui':'Jour affiché'} · ${esc(dayTitle(d))}</h2><button id="tdPrev" aria-label="Jour précédent">←</button><button id="tdNext" aria-label="Jour suivant">→</button>${d!==dF?'<button class="ghost" id="tdNow">Revenir à '+(dF===today?'aujourd’hui':dshort(dF))+'</button>':''}</div>
  ${dF!==today&&d===dF?`<div class="small muted">Pas de travail aujourd’hui : prochain jour travaillé.</div>`:''}
  <h3 style="margin:14px 0 4px">À traiter</h3>
  <div class="tsum">${n2?`<span class="r">${n2} à faire maintenant</span>`:''}${n1?`<span class="o">${n1} à surveiller</span>`:''}${!n2&&!n1?'<span class="g">Rien d’urgent</span>':''}${n0?`<span class="n">${n0} info${n0>1?'s':''}</span>`:''}</div>
  ${shown.map((x,i)=>`<div class="todo l${x.lvl}"><div class="grow"><b>${esc(x.t)}</b><div class="small muted">${esc(x.s||'')}</div></div><button class="${x.lvl===2?'pri':'ghost'}" data-todo="${i}">${esc(x.btn||'Voir')}</button></div>`).join('')}
  ${L.length>6?`<button class="ghost" id="tdAll">${S.todoAll?'Réduire':'Voir les '+(L.length-6)+' autres'}</button>`:''}
  <h3 style="margin:20px 0 6px">Équipes du jour</h3>
  ${D.feries[d]?`<div class="warnbox" style="margin-bottom:10px">Jour férié · ${esc(D.feries[d])}</div>`:''}
  ${ci?`<div class="warnbox" style="margin-bottom:10px"><b>Chômage intempéries déclaré ce jour</b></div>`:''}
  <div class="small" style="margin-bottom:8px"><span class="wxh">${WXZ().map(z=>isIntem(z,d)||((wxEval(z,d)||{}).lvl>0)?wxChip(z,d):'').join('')}</span> ${abs.length?`<span class="muted">· ${abs.length} absent${abs.length>1?'s':''} : ${esc(abs.map(p=>p.name).join(', '))}</span>`:''}</div>
  <div class="tgrid">${gs.map(crew).join('')}${fxs.length?fxHTML(d,fxs):''}</div>
  ${!gs.length&&!fxs.length?(()=>{const nb=nextBusyDay(d);return`<div class="card muted">Aucun chantier planifié ce jour.${nb?` <button class="ghost" id="tdBusy">Aller au ${esc(dshort(nb))}</button>`:''}</div>`})():''}
  <p class="small muted" style="margin-top:10px">Cliquez sur une équipe pour ouvrir sa journée. Page « Mon équipe » (menu Planning) : version à imprimer ou envoyer aux contremaîtres.</p>`;
  $('#tdPrev').onclick=()=>{S.todayD=prevWork(d);renderToday()};$('#tdNext').onclick=()=>{S.todayD=nextWork(add(d,1));renderToday()};
  const tb=$('#tdBusy');if(tb)tb.onclick=()=>{S.todayD=nextBusyDay(d);renderToday()};
  const nw=$('#tdNow');if(nw)nw.onclick=()=>{S.todayD=dF;renderToday()};const ta=$('#tdAll');if(ta)ta.onclick=()=>{S.todoAll=!S.todoAll;renderToday()};
  $$('#todayBody [data-todo]').forEach(b=>b.onclick=()=>{const x=shown[+b.dataset.todo];
    if(x.prev){put('prevenus',x.prev,{key:x.prev,at:new Date().toISOString()});toast('Noté : client prévenu')}
    else if(x.confirm)openConfirm();
    else if(x.more){$('#synDet').open=true;$('#synDet').scrollIntoView({behavior:'smooth'})}
    else if(x.go)goTo(x.go)});
  $$('#todayBody .qund').forEach(b=>b.onclick=e=>{e.stopPropagation();const k='n'+b.dataset.qu;if(ST.realisations[k]){del('realisations',k);toast('Saisie annulée : le passage est de nouveau prévu')}else toast('Utilisez la fiche du passage pour modifier')});
  $$('#todayBody .qfin').forEach(b=>b.onclick=e=>{e.stopPropagation();const n=[...P.keys()].find(k=>String(k)===b.dataset.qf);if(n!=null&&quickReal(n,b.dataset.qd,'done'))toast('Passage terminé : planning recalculé. Ctrl+Z pour annuler')});
  $$('#todayBody .tcard[data-p]').forEach(c=>c.onclick=()=>{S.person=c.dataset.p;S.view='day';setDay(d);location.hash='planning';renderNow()});
  renderSynthese();
}
function consHTML(inf){if(!inf||!inf.has)return'';const cons=[...inf.contacts.map(c=>'Contact : '+[esc(c.name||''),c.role?'('+esc(c.role)+')':'',c.tel?`<a href="tel:${esc(String(c.tel).replace(/[^+\d]/g,''))}">${esc(c.tel)}</a>`:''].filter(Boolean).join(' ')),inf.acces?esc(inf.acces):'',inf.consignes?esc(inf.consignes):'',inf.siteNotes?esc(inf.siteNotes):''].filter(Boolean);
  return`<div>${inf.arr?`<span class="tag w">Arrivée à ${esc(inf.arr)}</span>`:''}${inf.badge==='oui'?`<span class="tag w">Badge requis${inf.badgeNote?' : '+esc(inf.badgeNote):''}</span>`:''}${inf.permis==='oui'?`<span class="tag w">Permis de travail requis${inf.permisNote?' : '+esc(inf.permisNote):''}</span>`:''}</div>${cons.length?`<div class="cons">${cons.join('<br>')}</div>`:''}`}
function ejText(g,d){const nm=g.names[0].name,t=g.t;const lines=[`${crewName(g)} · ${dayTitle(d)}`];
  t.stops.forEach(s=>{const f=itemInfo(s.items[0],nm),inf=f.pt!=null?infoOf(f.pt):null;
    lines.push('',`${clock(s.arr)} ${f.client||''}${f.site&&f.site!==f.client?' · '+f.site:''}`,f.adr||'',[...new Set(s.items.map(i=>itemInfo(i,nm).act))].join(', ')+' · '+fh(s.work));
    if(inf&&inf.has){if(inf.arr)lines.push('Arrivée à '+inf.arr);if(inf.badge==='oui')lines.push('Badge requis');if(inf.consignes)lines.push(inf.consignes);if(inf.acces)lines.push(inf.acces);(inf.contacts||[]).forEach(c=>lines.push('Contact : '+[c.name,c.tel].filter(Boolean).join(' ')))}});
  lines.push('',routeUrl(t,nm));return lines.filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n')}
function renderEquipeJ(){
  const el=$('#ejBody');if(!el)return;const C=ensureCalc(),d0=nextWork(today);if(!S.ejD||!isWorkDay(S.ejD))S.ejD=d0;const d=S.ejD;
  const ppl=ALLP().filter(p=>visibleIn(p,[d])),work=ppl.filter(p=>tour(p.name,d));
  const gs=crewsOf(work,d).sort((a,b)=>String(a.names[0].zone||'').localeCompare(String(b.names[0].zone||''))||crewName(a).localeCompare(crewName(b)));
  const sel=S.ejWho&&gs.some(g=>g.names.some(p=>p.name===S.ejWho))?S.ejWho:'';const shown=sel?gs.filter(g=>g.names.some(p=>p.name===sel)):gs;
  const d1=nextWork(add(d0,1));
  const card=g=>{const t=g.t,nm=g.names[0].name;
    return`<div class="tcard" style="border-left-color:${clientColor(itemInfo(t.stops[0].items[0],nm).client)}"><div class="mnames">${esc(crewName(g))}</div><div class="muted small">${esc(g.names[0].zone||'')} · ${fh(t.work)} de travail · départ ${esc(C.pr.depart||'06:00')}</div>
    ${t.stops.map(s=>{const f=itemInfo(s.items[0],nm),inf=f.pt!=null?infoOf(f.pt):null,infos=s.items.map(i=>({...itemInfo(i,nm),h:i.h})),mach=[...new Set(infos.flatMap(x=>x.mach))];
      return`<div class="mstop"><div class="mcl"><span class="hr">${clock(s.arr)}</span> <i class="cdot" style="background:${clientColor(f.client)}"></i>${esc(f.client||'')}</div>${f.site&&f.site!==f.client?`<div>${esc(f.site)}</div>`:''}${f.adr?`<div class="muted">${esc(f.adr)}</div>`:''}
       <div style="margin:4px 0">${infos.map(x=>`<div>${esc(x.act)}${x.passage?' · '+esc(x.passage):''} · <b>${fh(x.h)}</b></div>`).join('')}${mach.length?`<div>${mach.map(m=>`<span class="tag m">${esc(mName(m))}</span>`).join('')}</div>`:''}</div>${consHTML(inf)}
       <div class="acts2" style="margin-top:6px"><a class="btnlink" href="${esc('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(stopAddr(s,nm)))}" target="_blank" rel="noopener">Adresse</a>${f.pt!=null&&plansFor(f.pt).length?`<button class="ghost" data-plan="${f.pt}">Plan</button>`:''}</div></div>`}).join('')}
    <div class="acts2 noprint" style="margin-top:8px"><a class="btnlink" href="${esc(routeUrl(t,nm))}" target="_blank" rel="noopener">Itinéraire de la journée</a><button class="ghost" data-ejcopy="${esc(nm)}">Copier le texte</button><a class="btnlink" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(ejText(g,d))}">WhatsApp</a></div></div>`};
  el.innerHTML=`<div class="bar noprint"><h2 class="grow" style="margin:0">Mon équipe · ${esc(dayTitle(d))}</h2></div>
  <div class="bar noprint"><button data-ejd="${d0}" ${d===d0?'class="pri"':''}>${d0===today?'Aujourd’hui':dshort(d0)}</button><button data-ejd="${d1}" ${d===d1?'class="pri"':''}>${d1===add(today,1)?'Demain':dshort(d1)}</button><input type="date" id="ejDate" value="${d}" style="width:170px" aria-label="Autre date"><select id="ejWho" aria-label="Équipe"><option value="">Toutes les équipes (${gs.length})</option>${gs.map(g=>`<option value="${esc(g.names[0].name)}" ${sel===g.names[0].name?'selected':''}>${esc(crewName(g))}</option>`).join('')}</select><span class="grow"></span><button class="pri" id="ejPrint">Imprimer</button></div>
  ${D.feries[d]?`<div class="warnbox" style="margin-bottom:10px">Jour férié · ${esc(D.feries[d])}</div>`:''}${ppl.some(p=>!p.virtual&&isIntem(p.zone,d)&&inContract(p,d))?'<div class="warnbox" style="margin-bottom:10px"><b>Chômage intempéries déclaré ce jour</b></div>':''}
  <div class="tgrid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${shown.map(card).join('')}</div>${!shown.length?(()=>{const nb=nextBusyDay(d);return`<div class="card muted">Aucun chantier planifié ce jour.${nb?` <button class="ghost" data-ejd="${nb}">Aller au ${esc(dshort(nb))}</button>`:''}</div>`})():''}`;
  $$('#ejBody [data-ejd]').forEach(b=>b.onclick=()=>{S.ejD=b.dataset.ejd;renderEquipeJ()});
  $('#ejDate').onchange=e=>{let v=e.target.value;if(v){S.ejD=nextWork(v);renderEquipeJ()}};
  $('#ejWho').onchange=e=>{S.ejWho=e.target.value;renderEquipeJ()};
  $('#ejPrint').onclick=()=>{document.body.classList.add('pmy');window.onafterprint=()=>document.body.classList.remove('pmy');window.print();setTimeout(()=>document.body.classList.remove('pmy'),1500)};
  $$('#ejBody [data-ejcopy]').forEach(b=>b.onclick=async()=>{const g=gs.find(x=>x.names[0].name===b.dataset.ejcopy);try{await navigator.clipboard.writeText(ejText(g,d));toast('Texte copié : collez-le dans WhatsApp ou un SMS')}catch(e){toast('Copie refusée par le navigateur')}});
  bindCards(el);
}
function renderReglages(){
  const el=$('#rgBody');if(!el)return;const p=PR();
  el.innerHTML=`<h2 style="margin:0 0 10px">Réglages</h2><div class="syn">
  <div class="card"><h3 style="margin-top:0">Règles de planification : l’essentiel</h3>
   <div>Temps réel visé : <b>${esc(p.pct)} %</b> des heures du contrat</div><div>Heures effectives par homme et par jour : <b>${esc(p.cap)} h</b></div><div>Journée complète à partir de : <b>${esc(p.minDay)} h</b></div>
   <div>Départ : <b>${esc(p.depart||'06:00')}</b> · début de chantier : <b>${esc(p.start)}</b></div><div>Vendredi : <b>${p.friOn!==false?esc(p.friH??4)+' h le matin seulement':'journée normale'}</b></div><div>Binômes privilégiés : <b>${p.pairs!==false?'oui':'non'}</b></div>
   <div class="bar" style="margin:12px 0 0"><button class="pri" id="rgRules">Modifier (essentiel + avancé)</button></div></div>
  <div class="card"><h3 style="margin-top:0">Affichage</h3><div class="chips"><label><input type="radio" name="uim" value="simple" ${UI.m==='simple'?'checked':''}>Simple (textes d’aide masqués)</label><label><input type="radio" name="uim" value="complet" ${UI.m==='complet'?'checked':''}>Complet (tous les textes d’aide)</label></div>
   <p class="small muted">Ne change aucun calcul : seulement ce qui est affiché dans le planning.</p></div>
  <div class="card" style="grid-column:1/-1"><h3 style="margin-top:0">Partager et sauvegarder mes saisies</h3>
   <p class="small muted" style="margin:0 0 8px">Vos saisies (congés, ouvriers, réglages de sites, prestations réalisées…) sont enregistrées dans ce navigateur. Pour qu’un collègue complète le planning : envoyez-lui l’application, il saisit ses données, clique sur « Exporter mes saisies » et vous renvoie le fichier. Vous cliquez sur « Importer des saisies » : un aperçu s’affiche avant la fusion.</p>
   <div class="bar" style="margin:0"><button class="pri" id="svExp">Exporter mes saisies</button><label class="btnlink" style="cursor:pointer">Importer des saisies<input type="file" id="svImp" accept=".json,application/json" hidden></label><button class="ghost" id="svTuto">Revoir le tutoriel</button></div>
   <p class="small muted" style="margin:8px 0 0">Limite : une suppression faite par un collègue n’est pas reprise à l’import. Si la même saisie a été modifiée des deux côtés, la plus récente est gardée.</p></div>
  <div class="card" style="grid-column:1/-1"><h3 style="margin-top:0">Onglets visibles</h3><p class="small muted" style="margin:0 0 8px">Décochez les onglets que vous ne voulez pas voir dans le menu. Rien n’est supprimé : vous pouvez les réafficher ici à tout moment. Réglage propre à cet appareil.</p>
   <div class="syn">${[['plan','Planning'],['carte','Carte'],['chant','Chantiers'],['equipe','Équipe'],['regl','Réglages']].map(([g,l])=>`<div><b>${l}</b>${Object.entries(TABGRP).filter(([t,gg])=>gg===g&&t!=='synthese').map(([t])=>{const a=document.querySelector('#nav a[href="#'+t+'"]'),lab=a?a.textContent:(t==='carte'?'Carte':t),lock=NOHIDE.includes(t);return`<label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:4px 0"><input type="checkbox" data-vis="${t}" ${UI.hide.has(t)&&!lock?'':'checked'} ${lock?'disabled':''} style="width:20px;min-height:20px">${esc(lab)}</label>`}).join('')}</div>`).join('')}</div>
   <div class="bar" style="margin:10px 0 0"><button class="ghost" id="visAll">Tout afficher</button><button class="ghost" id="visEss">Garder l’essentiel</button></div></div>
  <div class="card"><h3 style="margin-top:0">Autres outils</h3><div class="bar" style="margin:0"><button class="ghost" data-rgo="machines">Machines</button><button class="ghost" data-rgo="interroger">Interroger le tableau</button></div></div></div>`;
  $('#rgRules').onclick=openRules;
  $('#svExp').onclick=exportSaisies;$('#svImp').onchange=e=>{const f=e.target.files[0];if(f)importSaisies(f)};$('#svTuto').onclick=()=>openTuto(0);
  $$('[data-vis]').forEach(i=>i.onchange=()=>{i.checked?UI.hide.delete(i.dataset.vis):UI.hide.add(i.dataset.vis);saveHide();renderNow()});
  $('#visAll').onclick=()=>{UI.hide.clear();saveHide();renderNow()};
  $('#visEss').onclick=()=>{['compare','restant','cdc','supp','chantiers','manuel','interroger','machines','skills','chomeco'].forEach(t=>UI.hide.add(t));saveHide();renderNow();toast('Onglets avancés masqués : réaffichez-les ici quand vous voulez')};
  $$('[name=uim]').forEach(i=>i.onchange=()=>{UI.m=i.value;try{localStorage.setItem('laurenty-ui',UI.m)}catch(e){}renderNow()});
  $$('[data-rgo]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.rgo});
}
function route(){const h=location.hash.slice(1);S.tab=h==='synthese'?'today':Object.keys(TABGRP).includes(h)?h:'today';renderNow()}
window.addEventListener('hashchange',route);
/* Chômage intempéries du jeudi 10/12/2026 et planning réel du mardi 8/12/2026 (équipe René) : ajoutés une seule fois, retirables ensuite */
setTimeout(()=>{try{let sd={...(ST.params.seeds||{})};
  if(!sd.ci20261210){const id='2026-12-10_tous';if(!ST.intemperies[id])put('intemperies',id,{date:'2026-12-10',zone:'*',motif:'Chômage intempéries (CI)',declared:new Date().toISOString()});sd.ci20261210=true}
  if(!sd.jour20261208){const R=(name,nom,prenom,c,t)=>({name,nom,prenom,c,t:t||''});
    put('params','jourfix',{...FXD(),'2026-12-08':{titre:'Équipe René',debut:'06:00',saisi:new Date().toISOString(),rows:[
      R('Pierre Wollseifein','WOLFSEIFEN','Pierre','Elia'),R('Arnaud De Potter','DEPOTTER','Arnaud','Elia'),
      R('Christian Schmitz','SCHMITZ','Christian','Sibelga'),R('Antonio Sosa','SOSSA','Antonio','Sibelga'),
      R('Olivier Charlier','CHARLIERS','Olivier','Evere'),R('Jean-Philippe Colson','COLSON','Jeanphi','Evere','Tracteur'),R("Logan D'Hulst","D'HULST",'Logan','Evere'),R('Agostino Quarta','QUARTA','Agostino','Evere','Tracteur'),
      R('Julien Sibille','SIBILLE','Julien','ML'),
      R('Ali Cesur','CESURE','Ali','Défense'),R('Pierre Schroeders','SCHROEDERS','Pierre','Défense'),R('André Mossay','MOSSAY','André','Défense')]}});
    sd.jour20261208=true}
  put('params','seeds',sd)}catch(e){}},3000);
$('#pSel').onchange=e=>{S.person=e.target.value;renderNow()};
$('#zSel').onchange=e=>{S.zone=e.target.value;renderNow()};
$('#wPrev').onclick=()=>{stepPeriod(-1);renderNow()};
$('#wNext').onclick=()=>{stepPeriod(1);renderNow()};
$('#vSel').onchange=e=>{S.view=e.target.value;if(S.view==='day'&&!isWorkDay(S.day)){let d=S.day;while(dow(d)>4)d=add(d,1);setDay(d)}renderNow()};
$('#wDate').onchange=e=>{if(e.target.value){setDay(e.target.value);renderNow()}};
$('#wBusy').onclick=()=>{const w=busyWeek(add(S.week,7),0.01);if(w){setDay(w);if(S.view==='month')setDay(w);renderNow()}else toast('Plus rien de planifié après cette semaine')};
$('#mPrev').onclick=()=>{S.mweek=add(S.mweek,-7);renderNow()};
$('#mNext').onclick=()=>{S.mweek=add(S.mweek,7);renderNow()};
['qTxt','qZone','qAct','qWho','qMonth','qStat','qView'].forEach(id=>$('#'+id).addEventListener('input',()=>{qLimit=200;renderQuery()}));
$('#qReset').onclick=()=>{['qZone','qAct','qWho','qMonth','qStat'].forEach(id=>$('#'+id).value='');$('#qTxt').value='';renderQuery()};
$('#cFilt').onchange=renderChantiers;
