// ---------- planning ----------
function busyWeek(from,minH){
  const C=ensureCalc(),tot=new Map();
  C.cal.forEach(m=>m.forEach((c,d)=>{if(d>=from){const w=mon(d);tot.set(w,(tot.get(w)||0)+c.work)}}));
  return[...tot].filter(([,h])=>h>=minH).map(([w])=>w).sort()[0]||null;
}
const weekDays=(m,all)=>{const d=[0,1,2,3,4,5,6].map(i=>add(m,i));return all?d:d.slice(0,5)};
const wLabel=m=>'Sem. '+wno(m)+' · '+dlab(m)+' → '+dlabY(add(m,4));

function stopHTML(s,name,d){
  const infos=s.items.map(it=>({it,...itemInfo(it,name)}));const f=infos[0];
  const ponct=s.items.some(i=>i.k==='ponct');const code=infos.find(x=>x.code)?.code;
  const mach=[...new Set(infos.flatMap(x=>x.mach))],partner=[...new Set(infos.flatMap(x=>x.partner))];
  const warn=s.team>1?syncWarn(name,d,s):[];
  const inf=f.pt!=null?infoOf(f.pt):null,cons=inf&&inf.has?[...inf.contacts.map(c=>'Contact : '+[esc(c.name||''),c.role?'('+esc(c.role)+')':'',c.email?`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`:'',c.tel?`<a href="tel:${esc(String(c.tel).replace(/[^+\d]/g,''))}">${esc(c.tel)}</a>`:''].filter(Boolean).join(' ')),inf.acces?esc(inf.acces):'',inf.consignes?esc(inf.consignes):'',inf.siteNotes?esc(inf.siteNotes):''].filter(Boolean):[];
  return`${s.legH?`<div class="leg">↓ ${fm(s.legH)} · ${Math.round(s.legKm)} km</div>`:''}
  <div class="it ${ponct?'ponct':''} ${s.items.every(i=>i.done)?'done':''}" style="${code&&!ponct?'--c:'+ACTC[code]:''}">
  <div class="t"><span class="hr">${clock(s.arr)} → ${clock(s.dep)}</span><span>${fh(s.work)}</span></div>
  <div><i class="cdot" style="background:${clientColor(f.client)}"></i><b>${esc(f.client)}</b>${f.site&&f.site!==f.client?' · '+esc(f.site):''}</div>
  ${f.adr?`<div class="muted">${esc(f.adr)}${s.loc.approx?' · localisation approximative':''}</div>`:''}
  ${inf&&inf.has?`<div>${inf.arr?`<span class="tag w">Arrivée à ${esc(inf.arr)}</span>`:''}${inf.badge==='oui'?`<span class="tag w" title="${esc(inf.badgeNote||'')}">Badge requis${inf.badgeNote?' : '+esc(inf.badgeNote):''}</span>`:''}${inf.permis==='oui'?`<span class="tag w">Permis de travail requis${inf.permisNote?' : '+esc(inf.permisNote):''}</span>`:''}${+inf.noticeDays>0?`<span class="tag w">Prévenir ${esc(inf.noticeDays)} j ${inf.noticeType==='cal'?'':'ouvrables '}avant${inf.noticeWho?' ('+esc(inf.noticeWho)+')':''}</span>`:''}</div>${cons.length?`<div class="cons">${cons.join('<br>')}</div>`:''}`:''}
  <div class="sub">${infos.map(x=>`<div><span>${esc(x.act)}${x.passage?' · '+esc(x.passage):''}</span><span>${fh(x.it.h)}</span></div>`).join('')}</div>
  <div>${ponct?'<span class="tag m">Ponctuel</span>':''}${s.items.length&&s.items.every(i=>i.done)?'<span class="tag ok">✓ Terminé</span>':''}${partner.length?`<span class="tag">${s.team===3?'Équipe de 3':'Binôme'} avec ${esc(partner.join(', '))}</span>`:''}${mach.map(m=>`<span class="tag m">${esc(mName(m))}</span>`).join('')}${warn.map(w=>`<span class="tag w">Décalage : ${esc(w)}</span>`).join('')}${s.items.some(i=>i.unknown)?'<span class="tag w">Personne ne connaît ce chantier</span>':''}${(()=>{const m=[...new Set(s.items.flatMap(i=>i.miss||[]))];return m.length?`<span class="tag w">Compétence manquante : ${esc(m.map(typeLabel).join(', '))}</span>`:''})()}${s.team>1&&!infos.some(x=>(x.it.team||[]).some(n=>(person(n)||{}).fixe))?'<span class="tag w">Sans homme fixe</span>':''}${s.items.some(i=>i.done)?'<span class="tag" style="background:var(--okbg);color:var(--forest2)">Réalisé</span>':''}${s.items.some(i=>i.pinned)?'<span class="tag">Déplacé à la main</span>':''}</div>
  <div class="acts2">${s.items.filter(i=>i.pinned).map(i=>`<button class="ghost" data-unpin="${esc(i.n)}">Libérer le passage</button>`).join('')}${infos.filter(x=>x.it.k==='rec').map(x=>`<button class="ghost" data-real="${esc(x.it.n)}" data-rd="${d}">${x.it.done||ST.realisations['n'+x.it.n]?'Réalisation ✓':'Terminé'}${infos.length>1?' · '+esc(x.act):''}</button>`).join('')}${f.pt!=null&&plansFor(f.pt).length?`<button class="ghost" data-plan="${f.pt}">Plan</button>`:''}${f.adr||s.loc.exact?`<a class="btnlink" href="${esc('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(stopAddr(s,name)))}" target="_blank" rel="noopener">Adresse</a>`:''}</div></div>
  ${s.pause?`<div class="leg" style="border-color:var(--line);color:var(--mute)">Pause ${PR().pause} min</div>`:''}`;
}
function mapSVG(t){
  if(!t||t.stops.length<2)return'';
  const pts=t.stops.map(s=>s.loc);const la=pts.map(p=>p.lat),lo=pts.map(p=>p.lon);
  const a0=Math.min(...la),a1=Math.max(...la),o0=Math.min(...lo),o1=Math.max(...lo);
  const sx=v=>12+(o1===o0?.5:(v-o0)/(o1-o0))*276,sy=v=>98-(a1===a0?.5:(v-a0)/(a1-a0))*86;
  const xy=t.stops.map((s,i)=>[sx(s.loc.lon)+(i%3)*2,sy(s.loc.lat)+(i%2)*2]);
  return`<div class="map" aria-hidden="true"><svg viewBox="0 0 300 110" preserveAspectRatio="none"><polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#ff7a1a" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>${xy.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i?5:7}" fill="${i?'#2f5a40':'#ff7a1a'}" vector-effect="non-scaling-stroke"/>`).join('')}</svg></div>`;
}
// saisonniers : affichés seulement s'ils sont présents ou ont du travail sur la période
const visibleIn=(p,days)=>p.fixe||days.some(d=>tour(p.name,d))||(!p.virtual&&days.some(d=>inContract(p,d)));
function setDay(d){S.day=d;S.week=mon(d)}
const isWorkDay=d=>dow(d)<5&&!D.feries[d];
function stepPeriod(k){
  if(S.view==='day'){let d=S.day;do{d=add(d,k)}while(dow(d)>4);setDay(d)}
  else if(S.view==='month'){const[y,m]=S.day.split('-').map(Number);const n=new Date(Date.UTC(y,m-1+k,1));setDay(iso(n))}
  else setDay(add(S.week,7*k));
}
function periodLabel(){if(S.view==='day')return dayTitle(S.day);if(S.view==='month'){const[y,m]=S.day.split('-').map(Number);return MOISL[m-1]+' '+y}return wLabel(S.week)}
function monthDays(){const[y,m]=S.day.split('-').map(Number);const a=`${y}-${String(m).padStart(2,'0')}-01`,b=iso(new Date(Date.UTC(y,m,0)));return allDays(a,b)}
function dayStatus(p,d){const C=ensureCalc();
  if(C.cg.get(p.name)?.has(d))return{k:'cg',t:absLabel(p.name,d)};
  if(D.feries[d])return{k:'fe',t:'Férié'};
  if(isIntem(p.zone,d))return{k:'in',t:'Intempéries'};
  if(fixRow(p.name,d)&&!tour(p.name,d))return{k:'fix',t:'Planning saisi'};
  if(!inContract(p,d))return{k:'out',t:'Hors contrat'};
  const t=tour(p.name,d);if(!t)return{k:'free',t:ceProt(p.name,d)?'Libre · semaine obligatoire':'Libre'};
  const l=t.work+(C.pr.inclTrav?t.travel:0);
  if(l>C.capD(d)+0.05)return{k:'over',t:'Trop chargée',l,tour:t};
  if(l<C.minD(d)-0.01)return{k:'inc',t:'Incomplète',miss:C.capD(d)-l,l,tour:t};
  return{k:'ok',t:'Complète',l,tour:t}}
const legendHTML=()=>{const C=ensureCalc();return`<div class="lg"><span><i class="s-ok"></i>Journée complète (${C.MIN} h ou plus${C.pr.friOn!==false?` ; ${C.capD('2026-12-11')} h le vendredi`:''})</span><span><i class="s-inc"></i>Incomplète</span><span><i class="s-over"></i>Trop chargée</span><span><i style="background:#fff"></i>Libre (aucun chantier)</span><span><i class="s-cg"></i>Absent / chômage éco. / férié</span><span><i class="s-in"></i>Intempéries</span></div>`};
const insT=(cc,loc)=>{if(!cc||!cc.stops.length)return 0;let m=1e9;for(const s of cc.stops){const t=trav(s,loc);if(t<m)m=t}return m};
// propositions pour compléter une journée : passages d'un autre jour qui peuvent venir ici sans sortir de leur fenêtre
function proposals(name,d){
  const C=ensureCalc(),pe=person(name);if(!pe)return[];const c=C.cal.get(name)?.get(d);if(!c||!c.items.length)return[];
  const ld=x=>x.work+(C.pr.inclTrav?x.trav:0),load=ld(c),out=[];
  const SKp=buildSK();
  C.res.forEach((r,n)=>{const pp=P.get(n);if(!pp||pp.hors||!pp.f1||d<pp.f1||d>pp.f2||leafGap(pp))return;if((C.reqmap.get(n)||[]).some(t=>!hasSk(SKp,name,t,d)))return;const ALp=allowedDays(pp);if(ALp&&!ALp.has(dow(d)))return;if(ST.realisations['n'+n]||(ST.epingles||{})['n'+n]&&false)return;
    if(r.k!==1||r.days.length!==1)return;const e=r.days[0];if(e.d===d||e.d<=today||(e.team||[]).length!==1||e.pinned&&false)return;
    const dn=e.team[0],dc=C.cal.get(dn)?.get(e.d);if(!dc)return;
    const KN=new Set(knowers(pp.pt)),st=SITES.get(pp.pt)||{};
    if(KN.size){if(!KN.has(name))return}else if(!zoneOk(pe.zone,st.zone||pp.zone))return;
    const loc=siteLoc(pp.pt),i=c.stops.some(x=>x.key===loc.key)?0:insT(c,loc);
    const after=load+e.h+(C.pr.inclTrav?i:0);if(after>C.capD(d)+1e-6)return;
    const dRest=ld(dc)-e.h,emptied=dRest<0.01;if(!emptied&&dRest<C.minD(e.d)-0.01)return;
    out.push({n,from:dn,fromD:e.d,h:e.h,after,emptied,client:pp.client,site:pp.site,act:pp.act,i,score:(emptied?3:0)+e.h*2-i})});
  return out.sort((a,b)=>b.score-a.score).slice(0,3);
}
function proposalsHTML(p,d,x){
  const miss=x.miss,props=proposals(p.name,d);
  return`<div class="prop"><b>Journée de moins de ${ensureCalc().minD(d)} h : il manque ${fh(miss)} pour atteindre ${ensureCalc().capD(d)} h.</b>
  ${props.length?`<div class="small" style="margin:4px 0">Passages qui peuvent venir ici sans sortir de leur fenêtre :</div>${props.map(q=>`<div class="bar" style="margin:4px 0;gap:8px"><div class="grow small"><b>${esc(q.client)}</b> · ${esc(q.act)} · ${fh(q.h)}<br><span class="muted">aujourd’hui prévu le ${dlab(q.fromD)} avec ${esc(q.from)}${q.emptied?' (sa journée est alors libérée)':''}${q.i?' · +'+fm(q.i)+' de trajet':''}</span></div><button class="sm" data-pin="${esc(q.n+'|'+d+'|'+p.name)}">Avancer ici</button></div>`).join('')}`:`<div class="small" style="margin:4px 0">Aucun passage ne peut être déplacé ici sans sortir de sa fenêtre ou laisser une autre journée incomplète.</div>`}
  <div class="small muted" style="margin:6px 0 4px">Autres pistes : formation, entretien du matériel, renfort à une autre équipe, ou un chantier ponctuel.</div>
  <button class="sm ghost" data-pct="${esc(d+'|'+p.name+'|'+(Math.floor(miss*4)/4))}">Ajouter un chantier ponctuel de ${fh(Math.floor(miss*4)/4)}</button></div>`;
}
function crewsOf(ppl,d){const m=new Map();ppl.forEach(p=>{const t=tour(p.name,d);if(!t)return;
    const sig=t.stops.map(s=>s.key+':'+s.items.map(i=>(i.n||i.id)+'/'+r2(i.h)).sort().join(',')).sort().join('|');let g=m.get(sig);if(!g){g={names:[],t};m.set(sig,g)}g.names.push(p)});return[...m.values()]}
const crewName=g=>g.names.map(p=>p.name).join(' + ');
function dayCard(p,d,withName,crew){
  const C=ensureCalc(),x=dayInfo(p.name,d),t=x.tour,P_=`data-p="${esc(p.name)}"`;
  const multi=crew&&crew.length>1,CR=multi?`data-crew="${esc(crew.map(q=>q.name).join('|'))}"`:'';
  const title=withName?(multi?`<b>${esc(crew.map(q=>q.name).join(' + '))}</b><span class="muted small">${esc(p.zone||'')} · équipe de ${crew.length}</span>`:`<b>${esc(p.name)}</b><span class="muted small">${esc(p.zone||'')}${p.fixe?'':' · '+esc(p.contrat||'')}</span>`):`<b>${JOURS[dow(d)]} ${dlab(d)}</b>`;
  const head=`<header>${title}${multi||ceKind(p.name,d)?'':`<button class="sm ghost" ${P_} data-abs="${d}" title="Poser ou retirer une absence ce jour">${x.conge?'Retirer l’absence':'Poser une absence'}</button>`}<span class="wxh">${wxChip(p.zone,d)}</span></header>`;
  if(x.conge)return`<div class="day">${head}<div class="items"><div class="it conge">${ceKind(p.name,d)==='ok'?'Chômage économique (validé)':'Absent (congé)'}</div>${t?'<div class="empty" style="color:var(--warn)">Un chantier ponctuel est pourtant prévu ce jour.</div>':''}</div></div>`;
  if(x.ferie)return`<div class="day">${head}<div class="items"><div class="it conge">Férié · ${esc(x.ferie)}</div></div></div>`;
  if(isIntem(p.zone,d)&&!t)return`<div class="day">${head}<div class="items"><div class="it conge">Chômage intempéries</div></div></div>`;
  {const fr=fixRow(p.name,d);if(fr&&!t){const j=FXD()[d];return`<div class="day">${head}<div class="items"><div class="it"><b>${esc(fr.c)}</b>${fr.t?' · '+esc(fr.t):''}<div class="muted small">${esc(j.titre||'Planning saisi')} · début ${esc(j.debut||'')}${fr.r?' · '+esc(fr.r):''}</div></div></div></div>`}}
  if(!t)return`<div class="day">${head}<div class="items"><div class="empty">${x.out?'Hors contrat (présent du mois '+esc(p.m1)+' au mois '+esc(p.m2)+')':'Disponible · '+fh(C.capD(d))}</div></div></div>`;
  const wpc=Math.min(100,t.work/C.capD(d)*100),tpc=Math.min(100-wpc,t.travel/C.capD(d)*100);
  return`<div class="day">${head}
  <div class="meter" title="Travail ${fh(t.work)}, trajets ${fm(t.travel)}"><i style="width:${wpc}%"></i><i class="t" style="width:${tpc}%"></i></div>
  <div class="sum ${t.over?'over':''}">départ ${esc(C.pr.depart||'06:00')} · chantier dès ${clock(t.start)} · ${fh(t.work)} de travail · ${fm(t.travel)} de trajet · fin ${clock(t.end)}${t.over?' · dépasse '+fh(C.capD(d)):''} ${(()=>{const q=dayStatus(p,d);return q.k==='ok'?'<span class="pill ok">Journée complète</span>':q.k==='inc'?'<span class="pill w">Incomplète · manque '+fh(q.miss)+'</span>':''})()}</div>
  ${(!multi&&(()=>{const q=dayStatus(p,d);return q.k==='inc'&&d>=today?proposalsHTML(p,d,q):''})())||''}
  ${t.stops.length>1?`<select class="first" ${P_} ${CR} data-first="${d}" aria-label="Premier chantier de la journée">${t.stops.map(s=>{const f=itemInfo(s.items[0],p.name);return`<option value="${esc(s.key)}" ${s.key===t.firstKey?'selected':''}>Commencer par : ${esc(f.client)}${f.site&&f.site!==f.client?' · '+esc(f.site).slice(0,24):''}</option>`}).join('')}</select>`:''}
  ${mapSVG(t)}
  <div class="acts2" style="margin:-2px 8px 8px"><a class="btnlink" href="${esc(routeUrl(t,p.name))}" target="_blank" rel="noopener">Itinéraire Google Maps</a><button class="ghost" ${P_} data-cpr="${d}">Copier le lien</button></div>
  <div class="items">${t.stops.map(s=>stopHTML(s,p.name,d)).join('')}
  ${C.capD(d)-t.work-(C.pr.inclTrav?t.travel:0)>0.25?`<div class="empty">▸ ${fh(C.capD(d)-t.work-(C.pr.inclTrav?t.travel:0))} encore libres</div>`:''}</div></div>`;
}
function bindCards(root){
  root.querySelectorAll('[data-first]').forEach(s=>s.onchange=()=>{(s.dataset.crew||s.dataset.p).split('|').forEach(n=>put('tournees',slug(n)+'_'+s.dataset.first,{person:n,date:s.dataset.first,first:s.value}))});
  root.querySelectorAll('[data-solo]').forEach(b=>b.onclick=()=>{const k='pt-'+b.dataset.solo;put('besoins',k,{...(ST.besoins[k]||{}),team:'1'});toast('Équipe de 1 homme pour ce site. Ctrl+Z pour annuler')});
  root.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{const[n,dt,who]=b.dataset.pin.split('|');put('epingles','n'+n,{n,date:dt,person:who,updated:new Date().toISOString()});toast('Passage déplacé, planning recalculé')});
  root.querySelectorAll('[data-unpin]').forEach(b=>b.onclick=()=>{del('epingles','n'+b.dataset.unpin);toast('Passage libéré, replanifié automatiquement')});
  root.querySelectorAll('[data-pct]').forEach(b=>b.onclick=()=>{const[dt,who,h]=b.dataset.pct.split('|');S.tab='chantiers';location.hash='chantiers';renderNow();resetC();const f=F();f.d1.value=dt;f.d2.value=dt;f.h.value=h;refreshAvail();const cb=[...f.querySelectorAll('#cWho input')].find(i=>i.value===who);if(cb)cb.checked=true;teamWarn();f.client.focus()});
  root.querySelectorAll('[data-abs]').forEach(b=>b.onclick=()=>toggleAbs(b.dataset.p,b.dataset.abs));
  root.querySelectorAll('[data-real]').forEach(b=>b.onclick=()=>openReal(b.dataset.real,b.dataset.rd));
  root.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>openPlans(+b.dataset.plan));
  root.querySelectorAll('[data-cpr]').forEach(b=>b.onclick=async()=>{const t=tour(b.dataset.p,b.dataset.cpr);try{await navigator.clipboard.writeText(routeUrl(t,b.dataset.p));toast('Lien d’itinéraire copié : collez-le dans WhatsApp')}catch(e){toast('Copie refusée par le navigateur')}});
  root.querySelectorAll('[data-goday]').forEach(el=>el.onclick=()=>{if(el.dataset.p)S.person=el.dataset.p;S.view='day';setDay(el.dataset.goday);renderNow()});
}
function renderPlanning(){renderPlanning0();try{renderNoticePanel();renderIncPanel()}catch(e){console.error(e)}}
function renderNoticePanel(){const el=$('#pNotice');if(!el)return;
  let a,b;if(S.view==='day')a=b=S.day;else if(S.view==='month'){const m=monthDays();a=m[0];b=m.at(-1)}else{a=S.week;b=add(S.week,6)}
  let l=noticeList(a,b);if(S.person!=='__team'){const C=ensureCalc();const mine=new Set();C.cal.get(S.person)&&C.cal.get(S.person).forEach((c,d)=>c.items.forEach(it=>{const p=it.k==='rec'?P.get(it.n):null;if(p)mine.add(slug(p.client)+'_'+d)}));l=l.filter(g=>mine.has(g.key))}
  l=l.filter(g=>g.d>=today);
  el.innerHTML=l.length?`<div class="card" style="margin:0 0 14px;border-color:#d98a00"><h3 style="margin:0 0 4px">À prévenir à l’avance (${l.filter(g=>!g.done).length} sur ${l.length})</h3>${noticeHTML(l)}</div>`:'';bindNotice(el)}
function renderIncPanel(){
  const el=$('#pProp');if(!el)return;const C=ensureCalc();
  let days;if(S.view==='day')days=[S.day];else if(S.view==='month')days=monthDays();else days=allDays(S.week,add(S.week,6));
  days=days.filter(d=>d>=today&&isWorkDay(d));
  const ppl=S.person==='__team'?ALLP().filter(p=>(!S.zone||p.zone===S.zone)&&visibleIn(p,days)):[person(S.person)].filter(Boolean);
  const list=[];ppl.forEach(p=>days.forEach(d=>{const q=dayStatus(p,d);if(q.k==='inc')list.push({p,d,q})}));
  if(!list.length){el.innerHTML=`<div class="card" style="margin-top:14px"><b>Aucune journée incomplète sur cette période.</b></div>`;return}
  // une équipe de plusieurs hommes n'apparaît qu'une fois
  const seen=new Set(),rows=[];list.sort((a,b)=>a.d.localeCompare(b.d)||a.p.name.localeCompare(b.p.name));
  list.forEach(x=>{const c=C.cal.get(x.p.name).get(x.d);const rec=(c?c.items:[]).filter(i=>i.k==='rec'&&(i.team||[]).length>1);
    if(rec.length){const key=x.d+'|'+rec.map(i=>i.n).sort().join(',');if(seen.has(key))return;seen.add(key);rows.push({...x,team:rec})}else rows.push(x)});
  const shown=rows.slice(0,12);
  el.innerHTML=`<div class="card" style="margin-top:14px"><div class="bar" style="margin-bottom:6px"><h3 class="grow" style="margin:0">Propositions pour compléter les journées (${rows.length})</h3></div>
   <p class="small muted" style="margin:0 0 8px">Journées de moins de ${C.MIN} h sur la période affichée. « Avancer ici » rapproche un passage d’un autre jour, sans sortir de sa fenêtre.</p>
   ${shown.map(x=>{const head=`<div class="bar" style="margin:0 8px;gap:8px"><b class="grow">${esc(x.team?x.team.length&&C.cal.get(x.p.name).get(x.d).items.filter(i=>(i.team||[]).length>1).flatMap(i=>i.team).filter((v,i,a)=>a.indexOf(v)===i).join(' + '):x.p.name)} · ${JOURS[dow(x.d)].slice(0,3)}. ${dlab(x.d)}</b><button class="sm ghost" data-goday="${x.d}" data-p="${esc(x.p.name)}">Ouvrir la journée</button></div>`;
     if(x.team){const it=x.team[0],pp=P.get(it.n)||{};return`<div style="margin:10px 0">${head}<div class="prop"><b>Équipe de ${it.team.length} : ${fh(x.q.l)} par homme, il manque ${fh(x.q.miss)}.</b><div class="small" style="margin:4px 0">Un seul homme sur ce chantier remplirait mieux la journée.</div><button class="sm" data-solo="${esc(pp.pt)}">Mettre 1 seul homme sur ${esc(pp.client||'ce site')}</button></div></div>`}
     return`<div style="margin:10px 0">${head}${proposalsHTML(x.p,x.d,x.q)}</div>`}).join('')}
   ${rows.length>shown.length?`<div class="small muted">+ ${rows.length-shown.length} autres journées : changez de jour ou de période pour les voir.</div>`:''}</div>`;
  bindCards(el);
}
function renderPlanning0(){
  if(!S.day)S.day=S.week;S.week=mon(S.day);
  $('#wLbl').textContent=periodLabel();$('#wDate').value=S.day;$('#vSel').value=S.view;
  $('#pSel').value=S.person;$('#zSel').value=S.zone;$('#zSel').hidden=S.person!=='__team';
  if(S.view==='day')return S.person==='__team'?renderTeamDay():renderPersonDay();
  if(S.view==='month')return S.person==='__team'?renderTeamMonth():renderPersonMonth();
  if(S.person==='__team')return renderTeam(S.week);
  renderPersonWeek();
}
function personKpis(p,days){
  const C=ensureCalc(),info=days.map(d=>dayInfo(p.name,d));
  const work=info.reduce((a,x)=>a+(x.tour?x.tour.work:0),0),trv=info.reduce((a,x)=>a+(x.tour?x.tour.travel:0),0),dist=info.reduce((a,x)=>a+(x.tour?x.tour.dist:0),0);
  const pres=days.filter((d,i)=>isWorkDay(d)&&!info[i].conge&&!info[i].out&&!isIntem(p.zone,d)).length;
  const ab=days.filter((d,i)=>isWorkDay(d)&&info[i].conge).length;
  return`<div class="kpis"><div class="kpi"><div class="num">${esc(p.name)}</div><span>${esc(p.contrat||'')} · ${esc(p.zone||'')}${p.remarque?' · '+esc(p.remarque):''}</span></div>
   <div class="kpi"><div class="num">${fh(work)}</div><span>de travail / ${fh(pres*C.CAP)} disponibles</span></div>
   <div class="kpi"><div class="num">${fm(trv)}</div><span>de trajet entre chantiers · ${Math.round(dist)} km</span></div>
   <div class="kpi"><div class="num">${info.reduce((a,x)=>a+(x.tour?x.tour.stops.length:0),0)}</div><span>arrêts</span></div>
   <div class="kpi"><div class="num">${ab}</div><span>jour${ab>1?'s':''} d’absence</span></div></div>`;
}
function renderPersonWeek(){
  const C=ensureCalc(),p=person(S.person)||{name:S.person};
  const all=weekDays(S.week,true),days=all.filter((d,i)=>i<5||tour(p.name,d));
  $('#pHead').innerHTML=personKpis(p,all)+`<p class="small muted" style="margin:-6px 0 12px">Chaque journée est une tournée : elle commence au premier chantier choisi (par défaut le chantier en équipe, sinon le plus excentré), puis enchaîne le chantier le plus proche. Départ ${esc(C.pr.start)}.</p>`;
  $('#pBody').innerHTML=`<div class="week" style="--n:${days.length}">${days.map(d=>dayCard(p,d,false)).join('')}</div>`;bindCards($('#pBody'));
}
function renderPersonDay(){
  const p=person(S.person)||{name:S.person};
  $('#pHead').innerHTML=personKpis(p,[S.day]);
  $('#pBody').innerHTML=`<div style="max-width:760px">${dayCard(p,S.day,false)}</div>`;bindCards($('#pBody'));
}
function renderTeamDay(){
  const C=ensureCalc(),d=S.day,ppl=ALLP().filter(p=>(!S.zone||p.zone===S.zone)&&visibleIn(p,[d]));
  const work=ppl.filter(p=>tour(p.name,d)),abs=ppl.filter(p=>C.cg.get(p.name)?.has(d)),ci=ppl.filter(p=>!p.virtual&&!tour(p.name,d)&&!C.cg.get(p.name)?.has(d)&&inContract(p,d)&&!D.feries[d]&&isIntem(p.zone,d)),free=ppl.filter(p=>!tour(p.name,d)&&!C.cg.get(p.name)?.has(d)&&inContract(p,d)&&!isIntem(p.zone,d)&&!fixRow(p.name,d)),fxs=ppl.filter(p=>!tour(p.name,d)&&fixRow(p.name,d));
  const W=work.reduce((a,p)=>a+tour(p.name,d).work,0),T=work.reduce((a,p)=>a+tour(p.name,d).travel,0);
  $('#pHead').innerHTML=`<div class="kpis"><div class="kpi"><div class="num">${work.length}</div><span>personnes au travail</span></div><div class="kpi"><div class="num">${fh(W)}</div><span>de travail planifié</span></div><div class="kpi"><div class="num">${fh(T)}</div><span>de trajets</span></div><div class="kpi"><div class="num">${abs.length}</div><span>absents</span></div>${fxs.length?`<div class="kpi"><div class="num">${fxs.length}</div><span>au planning saisi</span></div>`:''}${ci.length?`<div class="kpi"><div class="num">${ci.length}</div><span>en chômage intempéries</span></div>`:''}</div>
  ${fxs.length?(()=>{const j=FXD()[d],g=new Map();fxs.forEach(p=>{const r=fixRow(p.name,d);(g.get(r.c)||g.set(r.c,[]).get(r.c)).push({p,r})});return`<div class="card" style="margin-bottom:12px"><b>${esc(j.titre||'Planning saisi')} · ${fxs.length} ouvrier${fxs.length>1?'s':''} · début ${esc(j.debut||'')}</b><div class="muted small">Planning réel saisi à la main ; les chantiers précis ne sont pas détaillés.</div><div class="scroll"><table><thead><tr><th>Ouvrier</th><th>Chantier</th><th>Tâche</th><th>Début</th></tr></thead><tbody>${fxs.map(p=>{const r=fixRow(p.name,d);return`<tr><td>${esc(p.name)}</td><td><b>${esc(r.c)}</b></td><td>${esc(r.t||'')}</td><td>${esc(j.debut||'')}</td></tr>`}).join('')}</tbody></table></div><div class="chips" style="margin-top:8px">${[...g.entries()].map(([c,l])=>`<span class="pill">${esc(c)} : ${l.length}</span>`).join('')}</div></div>`})():''}
  ${ci.length?`<div class="warnbox" style="margin-bottom:12px"><b>Chômage intempéries (CI)</b> · ${ci.length} ouvrier${ci.length>1?'s':''} sans chantier ce jour<div class="chips" style="margin-top:6px">${ci.map(p=>`<span class="pill">${esc(p.name)}</span>`).join('')}</div></div>`:''}
  ${D.feries[d]?`<div class="warnbox" style="margin-bottom:12px">Jour férié · ${esc(D.feries[d])}</div>`:''}`;
  $('#pBody').innerHTML=`<div class="week" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${crewsOf(work,d).map(g=>dayCard(g.names[0],d,true,g.names)).join('')}</div>${(()=>{const C=ensureCalc(),lib=ppl.filter(p=>!p.virtual&&!tour(p.name,d)&&!C.cg.get(p.name)?.has(d)&&inContract(p,d)&&!isIntem(p.zone,d)&&!fixRow(p.name,d));return lib.length?`<div class="card" style="margin-top:12px"><b>Sans chantier ce jour (${lib.length})</b><div class="chips" style="margin-top:6px">${lib.map(p=>`<span class="pill">${esc(p.name)}</span>`).join('')}</div></div>`:''})()}
   ${abs.length?`<p><b>Absents :</b> ${abs.map(p=>`<button class="sm ghost" data-goday="${d}" data-p="${esc(p.name)}">${esc(p.name)}</button>`).join(' ')}</p>`:''}
   ${free.length?`<p><b>Sans chantier :</b> ${free.map(p=>`<button class="sm ghost" data-goday="${d}" data-p="${esc(p.name)}">${esc(p.name)}</button>`).join(' ')}</p>`:''}
   ${!work.length?'<div class="card muted">Aucun chantier planifié ce jour.</div>':''}`;
  bindCards($('#pBody'));
}
function cellState(p,d){const C=ensureCalc();if(C.cg.get(p.name)?.has(d))return'cg';if(D.feries[d])return'fe';if(isIntem(p.zone,d))return'in';return''}
function renderPersonMonth(){
  const C=ensureCalc(),p=person(S.person)||{name:S.person},md=monthDays(),first=md[0],last=md.at(-1);
  const we=md.some(d=>dow(d)>4&&tour(p.name,d));const cols=we?7:5;
  const weeks=[];for(let m=mon(first);m<=last;m=add(m,7))weeks.push(m);
  $('#pHead').innerHTML=personKpis(p,md)+'<p class="small muted" style="margin:-6px 0 12px">Cliquez sur un jour pour voir la tournée et les propositions pour compléter les journées.</p>'+legendHTML();
  $('#pBody').innerHTML=`<div class="scroll"><table class="cal"><thead><tr>${JOURS.slice(0,cols).map(j=>`<th>${j}</th>`).join('')}</tr></thead><tbody>${weeks.map(w=>`<tr>${[...Array(cols).keys()].map(i=>{const d=add(w,i);if(d<first||d>last)return'<td class="out"></td>';
    const t=tour(p.name,d),ds=dayStatus(p,d),lab=['cg','fe','in'].includes(ds.k)?ds.t:'';
    return`<td class="s-${ds.k} ${t?'has':''}" data-goday="${d}" data-p="${esc(p.name)}"><div class="dn">${+d.slice(8)}</div>${lab?`<div class="small muted">${lab}</div>`:''}${t?`<div class="h">${fh(t.work)}</div><div class="small" style="font-weight:600">${ds.k==='inc'?'Incomplète · manque '+fh(ds.miss):ds.k==='ok'?'Complète':ds.k==='over'?'Trop chargée':''}</div>${t.stops.slice(0,3).map(s=>`<div class="small">${clock(s.arr)} ${esc((itemInfo(s.items[0],p.name).client||'').slice(0,20))}</div>`).join('')}${t.stops.length>3?`<div class="small muted">+${t.stops.length-3}</div>`:''}`:(!lab&&isWorkDay(d)&&inContract(p,d)?'<div class="small muted">Libre</div>':'')}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
  bindCards($('#pBody'));
}
function renderTeamMonth(){
  const C=ensureCalc(),md=monthDays().filter(d=>dow(d)<5),ppl=ALLP().filter(p=>(!S.zone||p.zone===S.zone)&&visibleIn(p,md));
  let W=0;ppl.forEach(p=>md.forEach(d=>{const t=tour(p.name,d);if(t)W+=t.work}));
  $('#pHead').innerHTML=`<div class="kpis"><div class="kpi"><div class="num">${fh(W)}</div><span>de travail planifié sur le mois</span></div><div class="kpi"><div class="num">${ppl.length}</div><span>personnes</span></div></div><p class="small muted" style="margin:-6px 0 10px">Heures de travail par jour. A = absent, F = férié, I = intempéries. Cliquez sur une case pour ouvrir la tournée.</p>${legendHTML()}`;
  $('#pBody').innerHTML=`<div class="scroll"><table class="team mth"><thead><tr><th>Ouvrier</th>${md.map(d=>`<th class="r">${JOURS[dow(d)].slice(0,2)}<br>${+d.slice(8)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>${ppl.map(p=>{let tot=0;return`<tr><td class="name">${esc(p.name)}<div class="muted small" style="font-weight:400">${esc(p.zone||'')}</div></td>${md.map(d=>{const ds=dayStatus(p,d),st=ds.k;if(st==='cg'||st==='fe'||st==='in')return`<td class="cell s-${st==='in'?'in':'cg'}" data-goday="${d}" data-p="${esc(p.name)}">${st==='cg'?'A':st==='fe'?'F':'I'}</td>`;
    const t=tour(p.name,d);if(!t)return`<td class="cell ${inContract(p,d)?'':'muted'}" data-goday="${d}" data-p="${esc(p.name)}">${inContract(p,d)?'':'—'}</td>`;tot+=t.work;
    return`<td class="cell s-${st} r" data-goday="${d}" data-p="${esc(p.name)}" title="${esc(t.stops.map(s=>clock(s.arr)+' '+(itemInfo(s.items[0],p.name).client||'')).join('\n'))}">${String(r2(t.work)).replace('.',',')}</td>`}).join('')}<td class="r num" style="font-size:17px">${fh(tot)}</td></tr>`}).join('')}</tbody></table></div>`;
  bindCards($('#pBody'));
}
function toggleAbs(name,d){
  const r=congeRecord(name);let per=r.periods.map(x=>({...x}));
  const isOff=congeDays(name).has(d);
  if(isOff){const o=[];per.forEach(x=>{if(d<x.d1||d>x.d2)o.push(x);else{if(x.d1<d)o.push({...x,d2:add(d,-1)});if(x.d2>d)o.push({...x,d1:add(d,1)})}});per=o}
  else per.push({d1:d,d2:d,type:'Congé',note:'Posé depuis le planning'});
  put('conges',slug(name),{person:name,periods:per.sort((a,b)=>a.d1.localeCompare(b.d1)),updated:new Date().toISOString()});
  toast(isOff?'Absence retirée, planning recalculé':'Absence posée, planning recalculé');
}
function teamRows(m){
  const days=weekDays(m,false);
  return ALLP().filter(p=>(!S.zone||p.zone===S.zone)&&visibleIn(p,days)).map(p=>({p,cells:days.map(d=>({d,...dayInfo(p.name,d)}))}));
}
function renderTeam(m){
  const C=ensureCalc(),days=weekDays(m,false),rows=teamRows(m);
  const W=c=>c.tour?c.tour.work:0,T=c=>c.tour?c.tour.travel:0;
  const tot=rows.reduce((a,r)=>a+r.cells.reduce((b,c)=>b+W(c),0),0),trv=rows.reduce((a,r)=>a+r.cells.reduce((b,c)=>b+T(c),0),0);
  const cap=rows.reduce((a,r)=>a+r.cells.reduce((b,c,i)=>b+((!c.conge&&!c.ferie&&!c.out)?C.capD(days[i]):0),0),0);
  const cgN=rows.reduce((a,r)=>a+r.cells.filter(c=>c.conge).length,0);
  const incW=rows.reduce((a,r)=>a+r.cells.filter((c,i)=>c.tour&&c.tour.work+(C.pr.inclTrav?c.tour.travel:0)<C.minD(days[i])-0.01).length,0);
  const unpl=[...C.res.values()].filter(r=>r.status==='Non planifié'||r.status==='Partiel').length;
  $('#pHead').innerHTML=`<div class="kpis"><div class="kpi"><div class="num">${fh(tot)}</div><span>de travail planifié cette semaine</span></div>
  <div class="kpi"><div class="num">${fh(trv)}</div><span>de trajets entre chantiers</span></div>
  <div class="kpi"><div class="num">${cap?Math.round((tot+(C.pr.inclTrav?trv:0))/cap*100):0} %</div><span>de la capacité (${fh(cap)}, ${C.CAP} h/homme)</span></div>
  <div class="kpi"><div class="num">${cgN}</div><span>jours d’absence</span></div>
  <div class="kpi ${incW?'w':''}"><div class="num">${incW}</div><span>journées incomplètes (moins de ${C.MIN} h) cette semaine</span></div>
  <div class="kpi ${unpl?'w':''}"><div class="num">${unpl}</div><span>passages de l’année non ou partiellement planifiés</span></div></div>
  <p class="muted small" style="margin:-6px 0 10px">Cliquez sur une case pour ouvrir la tournée de l’ouvrier. Calcul refait en ${CALC.ms} ms avec les congés, chantiers ponctuels et règles actuels.</p>`;
  const tg=`<div class="chips" style="margin-bottom:10px"><label><input type="radio" name="tby" value="crew" ${S.teamBy!=='person'?'checked':''}>Par chantier (une ligne par équipe)</label><label><input type="radio" name="tby" value="person" ${S.teamBy==='person'?'checked':''}>Par ouvrier</label></div>`;
  if(S.teamBy!=='person'){
    const ppl=rows.map(r=>r.p);
    $('#pBody').innerHTML=tg+`<div class="scroll"><table class="team crewt"><thead><tr>${days.map(d=>`<th>${JOURS[dow(d)].slice(0,3)}. ${dlab(d)}<span class="wxh">${S.zone?wxChip(S.zone,d):WXZ().map(z=>isIntem(z,d)||((wxEval(z,d)||{}).lvl===2)?wxChip(z,d):'').join('')}</span></th>`).join('')}</tr></thead><tbody><tr>${days.map(d=>{
      if(D.feries[d])return`<td class="cell cg">Férié · ${esc(D.feries[d])}</td>`;
      const gs=crewsOf(ppl,d),ab=ppl.filter(p=>C.cg.get(p.name)?.has(d)),lib=ppl.filter(p=>!p.virtual&&!tour(p.name,d)&&!C.cg.get(p.name)?.has(d)&&inContract(p,d)&&!isIntem(p.zone,d)&&!fixRow(p.name,d)),fxs=ppl.filter(p=>fixRow(p.name,d)&&!tour(p.name,d));
      return`<td class="cell" style="vertical-align:top">${gs.map(g=>{const t=g.t,h=t.work+(C.pr.inclTrav?t.travel:0),inc=h<C.minD(d)-0.01;const labC={};const lab=[...new Set(t.stops.map(s=>{const f=itemInfo(s.items[0],g.names[0].name);const x=(s.items.some(i=>i.k==='ponct')?'★ ':'')+(f.client||'').slice(0,22);labC[x]=clientColor(f.client);return x}))];
        return`<div class="crewc ${inc?'inc':''}" data-p="${esc(g.names[0].name)}" data-d="${d}" style="border-left:6px solid ${labC[lab[0]]||'#9ca3af'}"><b>${esc(crewName(g))}</b> <span class="muted small">${g.names.length} homme${g.names.length>1?'s':''}</span><div class="h">${fh(t.work)}${t.travel?` <span class="muted xtra">+ ${fm(t.travel)} trajet</span>`:''}${inc?' <span class="pill w">incomplète</span>':''}</div>${lab.slice(0,3).map(x=>`<div><i class="cdot" style="background:${labC[x]}"></i>${esc(x)}</div>`).join('')}${lab.length>3?`<div class="muted">+${lab.length-3}</div>`:''}</div>`}).join('')||(fxs.length?'':'<span class="muted">Aucun chantier</span>')}${fxs.length?fxHTML(d,fxs):''}${lib.length?`<div class="small" style="margin-top:6px"><b>Sans chantier (${lib.length})</b> : ${esc(lib.map(p=>p.name).join(', '))}</div>`:''}${ab.length?`<div class="muted small" style="margin-top:6px">Absents : ${esc(ab.map(p=>p.name).join(', '))}</div>`:''}</td>`}).join('')}</tr></tbody></table></div>
  ${legendHTML()}<p class="small muted">Une ligne par équipe : deux hommes sur le même chantier n’apparaissent qu’une fois. ★ = chantier ponctuel. « Incomplète » = moins de ${C.MIN} h dans la journée.</p>`;
    $$('.crewc').forEach(el=>el.onclick=()=>{S.person=el.dataset.p;S.view='day';setDay(el.dataset.d);renderNow()});
    $$('[name=tby]').forEach(i=>i.onchange=()=>{S.teamBy=i.value;renderNow()});return}
  const RW=r=>`<tr><td class="name">${esc(r.p.name)}<div class="muted small" style="font-weight:400">${esc(r.p.zone||'')}</div></td>${r.cells.map(c=>{
    if(c.conge)return`<td class="cell cg" data-p="${esc(r.p.name)}">${ceKind(r.p.name,c.d)?'Chômage éco.':'Absent'}</td>`;
    if(isIntem(r.p.zone,c.d))return`<td class="cell cg" data-p="${esc(r.p.name)}">Intempéries</td>`;
    {const fr=fixRow(r.p.name,c.d);if(fr&&!c.tour)return`<td class="cell s-ok" data-p="${esc(r.p.name)}"><div class="h">${esc(fr.c)}</div>${fr.t?`<div>${esc(fr.t)}</div>`:''}<div class="muted small">saisi · ${esc((FXD()[c.d]||{}).debut||'')}</div></td>`}
    if(c.ferie)return`<td class="cell cg" data-p="${esc(r.p.name)}">Férié</td>`;
    if(c.out&&!c.tour)return`<td class="cell muted" data-p="${esc(r.p.name)}">—</td>`;
    const t=c.tour,qs=dayStatus(r.p,c.d);
    const lab=t?[...new Set(t.stops.map(s=>{const f=itemInfo(s.items[0],r.p.name);return(s.items.some(i=>i.k==='ponct')?'★ ':'')+(f.client||'').slice(0,18)}))]:[];
    return`<td class="cell s-${qs.k}" data-p="${esc(r.p.name)}"><div class="h">${t?fh(t.work):'Libre'}</div>${qs.k==='inc'?`<div class="small" style="font-weight:600">Manque ${fh(qs.miss)}</div>`:''}${t&&t.travel?`<div class="muted">+ ${fm(t.travel)} trajet · ${t.stops.length} arrêt${t.stops.length>1?'s':''}</div>`:''}${lab.slice(0,3).map(x=>`<div>${esc(x)}</div>`).join('')}${lab.length>3?`<div class="muted">+${lab.length-3}</div>`:''}</td>`}).join('')}
    <td class="r num" style="font-size:18px">${fh(r.cells.reduce((a,c)=>a+W(c),0))}</td></tr>`;
  $('#pBody').innerHTML=tg+`<div class="scroll"><table class="team"><thead><tr><th>Ouvrier</th>${days.map(d=>`<th>${JOURS[dow(d)].slice(0,3)}. ${dlab(d)}<span class="wxh">${S.zone?wxChip(S.zone,d):WXZ().map(z=>isIntem(z,d)||((wxEval(z,d)||{}).lvl===2)?wxChip(z,d):'').join('')}</span></th>`).join('')}<th class="r">Total</th></tr></thead><tbody>${S.zone?rows.map(RW).join(''):zRows(rows,r=>r.p.zone,days.length+2,RW)}</tbody></table></div>
  ${legendHTML()}<p class="small muted">★ = chantier ponctuel. Journée complète = ${C.MIN} h ou plus (travail${C.pr.inclTrav?' + trajets':''}). Cliquez sur une case incomplète pour voir les propositions.</p>`;
  $$('.team td.cell').forEach(td=>td.onclick=()=>{S.person=td.dataset.p;renderNow()});
  $$('[name=tby]').forEach(i=>i.onchange=()=>{S.teamBy=i.value;renderNow()});
}

// ---------- règles ----------
function openRules(){
  const p=PR();
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">Règles de planification</h2><button id="ovX">Fermer</button></div>
  <form class="f" id="rForm">
  <h3 style="margin:4px 0 0">Réglages essentiels</h3>
  <div class="two"><label>Heures effectives par homme et par jour<input type="number" name="cap" step="0.25" min="4" max="12" value="${esc(p.cap)}"></label>
  <label>Temps réel visé (% des heures du contrat)<input type="number" name="pct" min="10" max="150" value="${esc(p.pct)}"><span class="small muted" style="font-weight:400">100 % : les heures du classeur sont déjà celles à prévoir (marge de 50 % comprise)</span></label></div>
  <div class="two"><label>Départ du dépôt (Grâce-Hollogne) ou de chez eux<input type="time" name="depart" value="${esc(p.depart||'06:00')}"></label><label>Début habituel du chantier (arrivée sur le premier chantier)<input type="time" name="start" value="${esc(p.start)}"></label></div>
  <label>Journée considérée complète à partir de (heures)<input type="number" name="minDay" step="0.25" min="1" max="12" value="${esc(p.minDay)}"></label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="friOn" ${p.friOn!==false?'checked':''} style="width:20px;min-height:20px"> Le vendredi, on ne travaille que le matin</label>
  <label>Heures de travail le vendredi (matin seulement)<input type="number" name="friH" step="0.25" min="1" max="8" value="${esc(p.friH??4)}"></label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="pairs" ${p.pairs!==false?'checked':''} style="width:20px;min-height:20px"> Privilégier les équipes de 2 (binôme dès que le passage le permet)</label>
  <details class="adv"><summary>Réglages avancés (trajets, saisons, équipes, météo, adresses)</summary>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="inclTrav" ${p.inclTrav?'checked':''} style="width:20px;min-height:20px"> Les trajets entre chantiers sont comptés dans ces heures</label>
  <label>Pause de midi (min)<input type="number" name="pause" min="0" max="90" value="${esc(p.pause)}"></label>
  <div class="two"><label>Vitesse en Région bruxelloise (km/h)<input type="number" name="vBxl" min="10" max="60" value="${esc(p.vBxl)}"></label><label>Vitesse hors Bruxelles (km/h)<input type="number" name="vRoute" min="20" max="100" value="${esc(p.vRoute)}"></label></div>
  <div class="two"><label>Détour route / vol d’oiseau<input type="number" name="detour" step="0.05" min="1" max="2" value="${esc(p.detour)}"></label><label>Chargement / stationnement par trajet (min)<input type="number" name="hop" min="0" max="30" value="${esc(p.hop)}"></label></div>
  <div class="two"><label>Saison des saisonniers : du mois<input type="number" name="s1" min="1" max="12" value="${esc(p.s1)}"></label><label>au mois<input type="number" name="s2" min="1" max="12" value="${esc(p.s2)}"></label></div>
  <label>Saisonniers à recruter au maximum par zone<input type="number" name="maxS" min="0" max="40" value="${esc(p.maxS)}"></label>
  <label>Trajet entre deux sites du même code postal (min)<input type="number" name="same" min="0" max="40" value="${esc(p.same)}"></label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="fill" ${p.fill!==false?'checked':''} style="width:20px;min-height:20px"> Regrouper les passages pour que chaque homme qui travaille ait une journée complète</label>
  <label>Heures minimum par homme pour former un binôme<input type="number" name="pairMin" step="0.25" min="1" max="8" value="${esc(p.pairMin)}"></label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="soloKeep" ${p.soloKeep!==false?'checked':''} style="width:20px;min-height:20px"> Garder à 1 personne les chantiers déjà réalisés par un seul homme (vidéos de secteur)</label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="peerAll" ${p.peerAll!==false?'checked':''} style="width:20px;min-height:20px"> Peer : mettre tous les ouvriers de Peer sur les chantiers de Peer</label>
  <label>Écart minimum entre deux ramassages de feuilles, clients au forfait (jours)<input type="number" name="leafGap" min="0" max="90" value="${esc(p.leafGap)}"></label>
  <label>Calage sur l’an dernier : tolérance autour de la date de la prestation (jours)<input type="number" name="calTol" min="0" max="60" value="${esc(p.calTol)}"></label>
  <h3 style="margin-top:6px">Seuils d’alerte intempéries (heures de travail)</h3>
  <div class="two"><label>Alerte : pluie ≥ (mm)<input type="number" name="rainMm" step="0.5" value="${esc(p.rainMm)}"></label><label>Alerte : heures de pluie ≥<input type="number" name="rainH" value="${esc(p.rainH)}"></label></div>
  <div class="two"><label>Vigilance : pluie ≥ (mm)<input type="number" name="vigMm" step="0.5" value="${esc(p.vigMm)}"></label><label>Vigilance : heures de pluie ≥<input type="number" name="vigH" value="${esc(p.vigH)}"></label></div>
  <div class="two"><label>Alerte gel : maximum ≤ (°C)<input type="number" name="frostMax" value="${esc(p.frostMax)}"></label><label>Vigilance gel matinal ≤ (°C)<input type="number" name="frostMin" value="${esc(p.frostMin)}"></label></div>
  <div class="two"><label>Alerte rafales ≥ (km/h)<input type="number" name="gust" value="${esc(p.gust)}"></label><label>Vigilance rafales ≥ (km/h)<input type="number" name="gustVig" value="${esc(p.gustVig)}"></label></div>
  <div class="two"><label>Alerte neige ≥ (cm)<input type="number" name="snowCm" step="0.5" value="${esc(p.snowCm)}"></label><label>Alerte chaleur ≥ (°C)<input type="number" name="heat" value="${esc(p.heat)}"></label></div>
  <h3 style="margin-top:6px">Adresses des chantiers</h3>
  <p class="small muted" style="margin:0">${Object.values(ST.besoins).filter(b=>b.geo).length} sites localisés à l’adresse, les autres au centre de leur commune. La localisation automatique fonctionne dans le site autonome ; la version en ligne peut importer le fichier de coordonnées qu’il exporte.</p>
  <div class="bar" style="margin:0"><button type="button" id="geoAll">Localiser les adresses</button><button type="button" class="ghost" id="geoExp">Exporter les coordonnées</button><label class="btnlink" style="cursor:pointer">Importer des coordonnées<input type="file" id="geoImp" accept=".json,application/json" hidden></label></div>
  <div class="card small" style="background:var(--bg)"><b>Composition des équipes :</b> avec « Privilégier les équipes de 2 » (réglage par défaut), un passage est confié à un binôme dès que chaque homme a au moins le nombre d’heures minimum choisi (3 h par défaut), sinon à 1 homme ; sans cette option : 1 homme si le passage tient dans la journée, binôme seulement si chaque homme a une journée complète ; équipe de 3 dès qu’une nacelle est nécessaire. Un binôme associe de préférence un homme fixe et un saisonnier ; deux fixes seulement s’il n’y a pas de saisonnier disponible, jamais deux saisonniers si un fixe peut venir. Quand les fixes ne suffisent pas, un saisonnier à recruter est ajouté (pendant la saison). La taille peut être imposée site par site (Interroger › Vue sites).<br><b>Ordre de priorité :</b> chaque équipe comprend au moins un ouvrier qui connaît le chantier (sinon le passage est décalé, et signalé en dernier recours) ; ensuite jardiniers attitrés au site, puis même zone, puis autre zone, puis renforts à engager. Les chantiers proches sont regroupés sur la même journée.<br><b>Localisation :</b> chaque site est placé au centre de sa commune (code postal) ; corrigez le code postal d’un site dans sa fiche si l’adresse du classeur est celle du siège. Un chantier dont tous les passages réalisés (vidéos de secteur) l’ont été par 1 seul homme reste à 1 personne. Chantiers de Peer : tous les ouvriers de Peer disponibles y sont affectés ensemble (au moins le nombre d’heures minimum par homme).</div>
  </details>
  <div class="bar" style="margin:0"><button class="pri" type="submit">Enregistrer et recalculer</button><button type="button" class="ghost" id="rReset">Valeurs par défaut</button></div></form>`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;
  $('#rForm').onsubmit=e=>{e.preventDefault();const f=e.target;const o={};['leafGap','pairMin','friH','minDay','calTol','cap','pct','pause','vBxl','vRoute','detour','hop','same','s1','s2','maxS','rainMm','rainH','vigMm','vigH','frostMax','frostMin','gust','gustVig','snowCm','heat'].forEach(k=>o[k]=+f[k].value);o.pctOk=1;o.start=f.start.value||'07:30';o.depart=f.depart.value||'06:00';o.inclTrav=f.inclTrav.checked;o.fill=f.fill.checked;o.pairs=f.pairs.checked;o.soloKeep=f.soloKeep.checked;o.peerAll=f.peerAll.checked;o.friOn=f.friOn.checked;put('params','general',o);closeOv();toast('Règles enregistrées, planning recalculé')};
  $('#geoAll').onclick=e=>geocodeAll(e.target);$('#geoExp').onclick=exportGeo;$('#geoImp').onchange=e=>{const f=e.target.files[0];if(f)importGeo(f)};
  $('#rReset').onclick=()=>{put('params','general',{...DEF});closeOv();toast('Valeurs par défaut rétablies')};
}
// ---------- météo & intempéries ----------
const WX={zones:{},status:'idle',when:null};
const WXZ=()=>ZONES.filter(z=>z!=='À définir'&&D.zoneGeo[z]);
async function loadWeather(force){
  try{const c=JSON.parse(localStorage.getItem('laurenty-wx')||'null');if(!force&&c&&Date.now()-c.t<3*3600e3){WX.zones=c.z;WX.status='ok';WX.when=c.t;return}}catch(e){}
  WX.status='loading';
  try{const pr=PR(),[sh]=String(pr.start||'07:30').split(':').map(Number);const z={};
    for(const zone of WXZ()){const[la,lo]=D.zoneGeo[zone];
      const u=`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=precipitation,temperature_2m,wind_gusts_10m,snowfall&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FBrussels&forecast_days=16`;
      const r=await fetch(u);if(!r.ok)throw new Error(r.status);const j=await r.json();const days={};
      j.hourly.time.forEach((t,i)=>{const d=t.slice(0,10),h=+t.slice(11,13);const o=days[d]||(days[d]={rain:0,rainH:0,maxRate:0,gust:0,snow:0,tmin:99,tmax:-99,twMin:99});
        const T=j.hourly.temperature_2m[i];o.tmin=Math.min(o.tmin,T);o.tmax=Math.max(o.tmax,T);
        if(h>=sh&&h<sh+9){const pr_=j.hourly.precipitation[i]||0;o.rain+=pr_;if(pr_>=0.5)o.rainH++;o.maxRate=Math.max(o.maxRate,pr_);o.gust=Math.max(o.gust,j.hourly.wind_gusts_10m[i]||0);o.snow+=j.hourly.snowfall[i]||0;o.twMin=Math.min(o.twMin,T)}});
      z[zone]=days}
    WX.zones=z;WX.status='ok';WX.when=Date.now();try{localStorage.setItem('laurenty-wx',JSON.stringify({t:WX.when,z}))}catch(e){}
  }catch(e){WX.status='off'}
  render();
}
function wxEval(zone,d){
  const z=WX.zones[zone]||WX.zones[WXZ()[0]];const o=z&&z[d];if(!o)return null;const p=PR();const R=[],V=[];
  if(o.rain>=p.rainMm)R.push(`pluie ${r2(o.rain)} mm sur la journée`);else if(o.rain>=p.vigMm)V.push(`pluie ${r2(o.rain)} mm`);
  if(o.rainH>=p.rainH)R.push(`${o.rainH} h de pluie`);else if(o.rainH>=p.vigH)V.push(`${o.rainH} h de pluie`);
  if(o.tmax<=p.frostMax)R.push(`gel toute la journée (max ${Math.round(o.tmax)} °C)`);else if(o.twMin<=p.frostMin)V.push(`gel le matin (${Math.round(o.twMin)} °C)`);
  if(o.snow>=p.snowCm)R.push(`neige ${r2(o.snow)} cm`);
  if(o.gust>=p.gust)R.push(`rafales ${Math.round(o.gust)} km/h`);else if(o.gust>=p.gustVig)V.push(`rafales ${Math.round(o.gust)} km/h`);
  if(o.tmax>=p.heat)R.push(`chaleur ${Math.round(o.tmax)} °C`);else if(o.tmax>=p.heatVig)V.push(`chaleur ${Math.round(o.tmax)} °C`);
  return{lvl:R.length?2:V.length?1:0,reasons:R.concat(V),sum:`${Math.round(o.tmin)}–${Math.round(o.tmax)} °C · pluie ${r2(o.rain)} mm · rafales ${Math.round(o.gust)} km/h`,o};
}
const FXD=()=>ST.params.jourfix||{};
function fixRow(n,d){const j=FXD()[d];return j&&j.rows?(j.rows.find(r=>r.name===n)||null):null}
function fxHTML(d,ps){const j=FXD()[d],g=new Map();ps.forEach(p=>{const r=fixRow(p.name,d);if(!r)return;(g.get(r.c)||g.set(r.c,[]).get(r.c)).push(p.name.split(' ').slice(-1)[0]+(r.t?' ('+r.t+')':''))});
  return`<div class="crewc" style="cursor:default;border-style:dashed"><b>${esc((j&&j.titre)||'Planning saisi')}</b><div class="muted small">saisi · début ${esc((j&&j.debut)||'')}</div>${[...g.entries()].map(([c,l])=>`<div><b>${esc(c)}</b> · ${l.length}<div class="muted small">${esc(l.join(', '))}</div></div>`).join('')}</div>`}
const isIntem=(zone,d)=>Object.values(ST.intemperies).some(x=>x.date===d&&(x.zone===zone||x.zone==='*'));
function wxChip(zone,d){
  if(isIntem(zone,d))return'<span class="tag w">Chômage intempéries déclaré</span>';
  const w=wxEval(zone,d);if(!w)return'';
  return`<span class="tag ${w.lvl===2?'w':w.lvl===1?'m':''}" title="${esc(w.sum)}">${w.lvl===2?'Alerte intempéries':w.lvl===1?'Vigilance météo':'Météo'} · ${esc(w.reasons[0]||Math.round(w.o.tmax)+' °C, '+r2(w.o.rain)+' mm')}</span>`;
}
function declareIntem(zone,d,motif){const id=d+'_'+slug(zone);put('intemperies',id,{date:d,zone,motif:motif||'Intempéries',declared:new Date().toISOString()});toast('Chômage intempéries déclaré : planning de la zone recalculé')}
function intemDaysByPerson(){
  const C=ensureCalc(),out=new Map(),Y=String(+today.slice(0,4));
  Object.values(ST.intemperies).forEach(x=>ALLP().forEach(p=>{if((x.zone==='*'||x.zone===p.zone)&&dow(x.date)<5&&!D.feries[x.date]&&inContract(p,x.date)&&!C.cg.get(p.name)?.has(x.date)){const y=x.date.slice(0,4);const k=p.name+'|'+y;out.set(k,(out.get(k)||0)+1)}}));
  return out;
}
function renderMeteo(){
  const zs=WXZ(),days=[];for(let i=0;i<16;i++)days.push(add(today,i));
  const ok=WX.status==='ok';
  $('#wxState').innerHTML=ok?`Prévisions Open-Meteo par zone, mises à jour ${new Date(WX.when).toLocaleString('fr-BE',{dateStyle:'short',timeStyle:'short'})}. <button class="sm ghost" id="wxRe">Actualiser</button>`:WX.status==='loading'?'Chargement des prévisions…':`<span style="color:var(--warn);font-weight:600">Prévisions météo indisponibles ici</span> : ${window.top===window?'pas de connexion au service météo (vérifiez internet puis « Actualiser »). <button class="sm ghost" id="wxRe">Actualiser</button> En attendant, consultez':'la version publiée sur claude.ai ne peut pas joindre de service météo ; elles s’affichent dans le site autonome. Ici, consultez'} <a href="https://www.meteo.be/fr/belgique" target="_blank" rel="noopener">meteo.be</a> puis déclarez les jours d'intempéries ci-dessous.`;
  $('#wxRe')&&($('#wxRe').onclick=()=>loadWeather(true));
  $('#wxTbl').innerHTML=`<thead><tr><th>Jour</th>${zs.map(z=>`<th>${esc(z)}</th>`).join('')}</tr></thead><tbody>${days.filter(d=>dow(d)<5).map(d=>`<tr><td style="white-space:nowrap"><b>${JOURS[dow(d)].slice(0,3)}. ${dlab(d)}</b>${D.feries[d]?'<div class="muted small">Férié</div>':''}</td>${zs.map(z=>{const w=wxEval(z,d),dec=isIntem(z,d);
    return`<td style="${dec?'background:var(--warnbg)':w&&w.lvl===2?'background:var(--warnbg)':w&&w.lvl===1?'background:var(--hvbg)':''}">${w?`<div class="small"><b>${w.lvl===2?'Alerte : chômage intempéries probable':w.lvl===1?'Vigilance':'Travail possible'}</b></div><div class="small muted">${esc(w.sum)}</div>${w.reasons.length?`<div class="small">${esc(w.reasons.join(' · '))}</div>`:''}`:(ok?'<span class="muted small">—</span>':'')}
    ${dec?`<div class="small" style="color:var(--warn);font-weight:600">Déclaré</div><button class="sm ghost" data-undec="${esc(d+'_'+slug(z))}">Annuler</button>`:(w&&w.lvl===2?`<button class="sm" data-dec="${esc(z)}" data-d="${d}">Déclarer chômage intempéries</button>`:'')}</td>`}).join('')}</tr>`).join('')}</tbody>`;
  $$('[data-dec]').forEach(b=>b.onclick=()=>{const w=wxEval(b.dataset.dec,b.dataset.d);declareIntem(b.dataset.dec,b.dataset.d,w?w.reasons.join(', '):'')});
  $$('[data-undec]').forEach(b=>b.onclick=()=>{del('intemperies',b.dataset.undec);toast('Déclaration annulée, planning recalculé')});
  const L=Object.entries(ST.intemperies).sort((a,b)=>b[1].date.localeCompare(a[1].date));
  const C=ensureCalc();
  $('#wxList').innerHTML=L.length?`<table class="stack"><thead><tr><th>Jour</th><th>Zone</th><th>Motif</th><th>Ouvriers concernés</th><th></th></tr></thead><tbody>${L.map(([id,x])=>{const ppl=ALLP().filter(p=>(x.zone==='*'||p.zone===x.zone)&&inContract(p,x.date)&&!C.cg.get(p.name)?.has(x.date)).map(p=>p.name);
    return`<tr><td>${dayTitleS(x.date)}</td><td>${esc(x.zone==='*'?'Toutes':x.zone)}</td><td class="small">${esc(x.motif||'')}</td><td class="small">${ppl.length} : ${esc(ppl.join(', '))}</td><td><button class="sm ghost danger" data-undec="${esc(id)}">Annuler</button></td></tr>`}).join('')}</tbody></table>`:'<div class="card muted">Aucun jour d’intempéries déclaré.</div>';
  $$('#wxList [data-undec]').forEach(b=>b.onclick=()=>{del('intemperies',b.dataset.undec);toast('Déclaration annulée, planning recalculé')});
  const cnt=intemDaysByPerson(),Y=today.slice(0,4);const top=[...cnt].filter(([k])=>k.endsWith('|'+Y)).sort((a,b)=>b[1]-a[1]);
  $('#wxCount').innerHTML=top.length?top.map(([k,v])=>`<span class="tag ${v>=40?'w':''}">${esc(k.split('|')[0])} · ${v} j</span>`).join(''):'<span class="muted small">Aucun jour cette année.</span>';
}
const dayTitleS=d=>`${JOURS[dow(d)].slice(0,3)}. ${dlabY(d)}`;
$('#wxForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!f.d.value)return;declareIntem(f.zone.value,f.d.value,f.motif.value.trim()||'Intempéries');f.motif.value=''});
