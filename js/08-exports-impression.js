// ---------- exports ----------
function dayRows(name,d){
  const t=tour(name,d);if(!t)return[];
  return t.stops.flatMap((s,i)=>s.items.map((it,j)=>{const x=itemInfo(it,name);return[JOURS[dow(d)],d,j?'':i+1,j?'':clock(s.arr),j?'':clock(s.dep),j?'':Math.round(s.legH*60),j?'':Math.round(s.legKm),x.act,x.client||'',x.site||'',x.adr||'',r2(it.h),x.partner.join(', '),x.mach.map(mName).join(', '),it.k==='ponct'?'Ponctuel':'Récurrent']}));
}
function weekAoa(){
  const m=S.week;
  if(S.person==='__team'){const days=weekDays(m,false);return[[wLabel(m)],['Ouvrier','Zone',...days.map(d=>JOURS[dow(d)]+' '+dlab(d)),'Total travail (h)','Total trajet (h)'],...teamRows(m).map(r=>[r.p.name,r.p.zone,...r.cells.map(c=>c.conge?'Absent':c.ferie?'Férié':c.tour?c.tour.stops.map(s=>clock(s.arr)+' '+(itemInfo(s.items[0],r.p.name).client||'')+' ('+String(r2(s.work)).replace('.',',')+' h)').join('\n'):''),r2(r.cells.reduce((a,c)=>a+(c.tour?c.tour.work:0),0)),r2(r.cells.reduce((a,c)=>a+(c.tour?c.tour.travel:0),0))])]}
  const rows=[[S.person+' – '+wLabel(m)],['Jour','Date','Ordre','Arrivée','Départ','Trajet (min)','Trajet (km)','Activité','Client','Site','Adresse','Heures','Avec','Machines','Type']];
  weekDays(m,true).forEach(d=>{if(congeDays(S.person).has(d))rows.push([JOURS[dow(d)],d,'','','','','',absLabel(S.person,d)]);else rows.push(...dayRows(S.person,d))});
  return rows;
}
async function saveFile(filename,data){
  if(!dl){if(window.top===window){const u=URL.createObjectURL(new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return}
    toast('Téléchargement indisponible ici : utilisez « Copier »');return}
  try{await dl.save({filename,data})}catch(e){if(e&&e.code!=='declined')toast('Téléchargement impossible ('+(e.code||'erreur')+')')}
}
function xlsx(sheets){
  if(!window.XLSX){toast('Module Excel non chargé');return null}
  const wb=XLSX.utils.book_new();sheets.forEach(([n,a])=>{const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=(a[1]||a[0]).map(()=>({wch:20}));XLSX.utils.book_append_sheet(wb,ws,n.slice(0,31))});
  return new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
function fiche(){
  const m=S.week,p=person(S.person)||{};
  const days=weekDays(m,true).filter((d,i)=>i<5||tour(S.person,d));
  return`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(S.person)} – ${esc(wLabel(m))}</title><style>body{font:14px/1.4 Arial,sans-serif;margin:24px;color:#111}h1{font-size:22px;margin:0}h2{font-size:16px;margin:18px 0 6px;border-bottom:2px solid #1f3d2b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eef3ef}.p{background:#fff1e6}.leg{color:#8a3d00;font-size:12px}@media print{h2{break-after:avoid}}</style></head><body>
  <h1>Feuille de route – ${esc(S.person)}</h1><div>${esc(p.zone||'')} · ${esc(wLabel(m))}</div>
  ${days.map(d=>{const t=tour(S.person,d);if(congeDays(S.person).has(d))return`<h2>${JOURS[dow(d)]} ${dlabY(d)} — ${absLabel(S.person,d)}</h2>`;if(D.feries[d])return`<h2>${JOURS[dow(d)]} ${dlabY(d)} — Férié</h2>`;if(!t)return`<h2>${JOURS[dow(d)]} ${dlabY(d)}</h2><p>Rien de planifié.</p>`;
    return`<h2>${JOURS[dow(d)]} ${dlabY(d)} — ${fh(t.work)} de travail, ${fm(t.travel)} de trajet, fin ${clock(t.end)}</h2><table><tr><th>#</th><th>Heure</th><th>Client / site</th><th>Adresse</th><th>Travaux</th><th>Avec</th><th>Machines</th></tr>${t.stops.map((s,i)=>{const xs=s.items.map(it=>itemInfo(it,S.person));return`<tr class="${s.items.some(i=>i.k==='ponct')?'p':''}"><td>${i+1}</td><td>${clock(s.arr)} → ${clock(s.dep)}${i?`<div class="leg">trajet ${fm(s.legH)} · ${Math.round(s.legKm)} km</div>`:''}</td><td>${esc(xs[0].client)}<br>${esc(xs[0].site)}</td><td>${esc(xs[0].adr)}</td><td>${xs.map((x,j)=>esc(x.act)+' ('+fh(s.items[j].h)+')').join('<br>')}</td><td>${esc([...new Set(xs.flatMap(x=>x.partner))].join(', '))}</td><td>${esc([...new Set(xs.flatMap(x=>x.mach))].map(mName).join(', '))}</td></tr>`}).join('')}</table>`}).join('')}
  <p style="margin-top:24px;color:#666">Généré depuis le planning Laurenty le ${dlabY(today)}. Trajets estimés de commune à commune.</p></body></html>`;
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-exp]');if(!b)return;const k=b.dataset.exp,wk='S'+wno(S.week||today);
  if(k==='week'){const d=xlsx([['Planning',weekAoa()]]);d&&saveFile(`Planning_${S.person==='__team'?'Equipe':slug(S.person)}_${wk}.xlsx`,d)}
  if(k==='copy'){try{await navigator.clipboard.writeText(weekAoa().map(r=>r.map(c=>String(c??'').replace(/\s*\n\s*/g,' / ')).join('\t')).join('\n'));toast('Planning copié : collez-le dans Excel')}catch(_){toast('Copie refusée par le navigateur')}}
  if(k==='search'){const v=$('#qView').value;let a;
    if(v==='sites')a=[['Client','Site','Adresse','CP','Ville','Zone','H/an','Jardiniers','Machines'],...D.sites.map(s=>[s.client,s.site,s.adr||'',s.cp||'',s.ville||'',s.zone||'',s.hAn||0,(s.jard||[]).join(', '),[...new Set(Object.values((ST.besoins['pt-'+s.pt]||{}).map||{}).flat())].map(mName).join(', ')])];
    else a=[['Début','Fin','Type','Client','Site','Zone','Activité','Passage','H contrat','H planif.','Équipe','Statut'],...filtered().map(r=>[r.d1||'',r.d2||'',r.type==='ponct'?'Ponctuel':'Récurrent',r.client,r.site,r.zone||'',r.act,r.passage,r.hTh??'',r2(r.hPl),r.team.join(' + '),r.statut])];
    const d=xlsx([['Résultat',a]]);d&&saveFile('Extraction_planning.xlsx',d)}
  if(k==='all'){const d=xlsx([
    ['Chantiers ponctuels',[['Client','Chantier','Adresse','CP','Ville','Zone','Du','Au','Activités','H/ouvrier/jour','Ouvriers','Machines','Statut','Remarque'],...chantiers().map(c=>[c.client,c.site,c.adr,c.cp,c.ville,c.zone,c.d1,c.d2,(c.acts||[]).join(', '),c.h,(c.ouvriers||[]).join(', '),(c.machines||[]).map(mName).join(', '),c.statut,c.note])]],
    ['Congés',[['Ouvrier','Du','Au','Motif','Remarque'],...PEOPLE.flatMap(p=>congeRecord(p.name).periods.map(x=>[p.name,x.d1,x.d2,x.type,x.note||'']))]],
    ['Facturation clients',[['Client','Mode','Montant annuel HTVA','Mensualité HTVA'],...Object.values(ST.clients).filter(c=>c.mode).map(c=>[c.client,c.mode==='mensuel'?'Mensualités':'Au forfait (à la prestation)',c.mode==='mensuel'?+c.annuel||0:'',c.mode==='mensuel'?r2((+c.annuel||0)/12):''])]],
    ['Prestations effectuées',[['Date','Client','Site','Poste','Ouvriers','Durée sur site (h)','Temps réalisé (h-homme)','Théorique (h)','Écart (h)','Noms','Remarque'],...Object.values(ST.prestations).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(e=>{const ht=posteDef(e.pt,e.act).ht;return[e.date,e.client,e.site,e.act,e.n,e.duree,e.hh,r2(ht),r2((+e.hh||0)-ht),(e.ouvriers||[]).join(', '),e.note||'']})]],
    ['Machines',[['N°','Type','Modèle','Immatriculation','Affectée à','Zone','Remarque','Origine'],...machines().map(m=>[m.id,m.type,m.modele,m.immat||'',m.affecte||'',m.zone||'',m.remarque||'',m.base?'Classeur':'Ajoutée'])]],
    ['Réglages par site',[['Client','Site','CP corrigé','Équipe imposée','Connaissent le chantier','Activité','Machines'],...Object.values(ST.besoins).flatMap(b=>{const e=Object.entries(b.map||{});return(e.length?e:[['*',[]]]).map(([k,v])=>[b.client,b.site,b.cp||'',b.team||'',Array.isArray(b.connait)?b.connait.join(', '):'(classeur)',k==='*'?'Toutes':k,v.map(mName).join(', ')])})]]]);
    d&&saveFile('Chantiers_conges_machines.xlsx',d)}
});

// ---------- feuilles à imprimer / à partager (dessinées sur canvas) ----------
const K={forest:'#1f3d2b',forest2:'#2f5a40',hv:'#ff7a1a',hvbg:'#fff1e6',hvink:'#8a3d00',ink:'#18211b',mute:'#5d6a61',line:'#dfe3dc',bg:'#f6f6f1',chip:'#eceee9',warn:'#b3261e',warnbg:'#fde3df',white:'#ffffff'};
const FB='Barlow, "Helvetica Neue", Arial, sans-serif',FC='"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const setF=(x,sz,w=400,c=false)=>{x.font=`${w} ${sz}px ${c?FC:FB}`};
function wrapT(x,t,maxW,maxL=9){const words=String(t||'').split(/\s+/).filter(Boolean),L=[];let cur='';
  for(const w of words){const tr=cur?cur+' '+w:w;if(x.measureText(tr).width<=maxW||!cur)cur=tr;else{L.push(cur);cur=w}}if(cur)L.push(cur);
  if(L.length>maxL){L.length=maxL;L[maxL-1]=fitT(x,L[maxL-1]+'…',maxW)}return L.map(l=>fitT(x,l,maxW))}
function fitT(x,t,maxW){t=String(t||'');if(x.measureText(t).width<=maxW)return t;while(t.length>1&&x.measureText(t+'…').width>maxW)t=t.slice(0,-1);return t+'…'}
function rr(x,X,Y,w,h,r,fill,stroke){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke()}}
function chipsRow(x,X,Y,maxW,chips){let cx=X,cy=Y;setF(x,15,600);for(const c of chips){const w=x.measureText(c.t).width+18;if(cx+w>X+maxW&&cx>X){cx=X;cy+=28}rr(x,cx,cy,w,24,12,c.bg||K.chip);x.fillStyle=c.fg||K.ink;x.fillText(c.t,cx+9,cy+17);cx+=w+6}return chips.length?cy+24-Y:0}
const hTxt=h=>String(r2(h)).replace('.',',')+' h';

// blocs : chacun dessine à partir de y et renvoie sa hauteur
function bHeader(title,sub,meta){return(x,y,W)=>{const h=meta?150:124;x.fillStyle=K.forest;x.fillRect(0,y,W,h);
  setF(x,15,600);x.fillStyle='#cfe3d5';x.fillText('LAURENTY · PLANNING DES ÉQUIPES',40,y+34);
  setF(x,40,600,true);x.fillStyle=K.white;x.fillText(fitT(x,title,W-80),40,y+78);
  setF(x,20,500);x.fillStyle='#e6f0e9';x.fillText(fitT(x,sub,W-80),40,y+108);
  if(meta){setF(x,17,400);x.fillStyle='#cfe3d5';x.fillText(fitT(x,meta,W-80),40,y+134)}return h+18}}
function bStats(items){return(x,y,W)=>{const n=items.length,gap=12,w=(W-80-gap*(n-1))/n;
  items.forEach((it,i)=>{const X=40+i*(w+gap);rr(x,X,y,w,74,12,it.hv?K.hvbg:K.bg);setF(x,30,600,true);x.fillStyle=it.hv?K.hvink:K.ink;x.fillText(fitT(x,it.v,w-24),X+14,y+38);setF(x,14,500);x.fillStyle=K.mute;x.fillText(fitT(x,it.l,w-24),X+14,y+60)});return 92}}
function bStop(name,s,idx,last){return(x,y,W)=>{
  const infos=s.items.map(it=>({it,...itemInfo(it,name)})),f=infos[0],ponct=s.items.some(i=>i.k==='ponct');
  const X=150,CW=W-X-40,pad=16;
  setF(x,22,600);const tl=wrapT(x,f.client||'',CW-2*pad,2);
  setF(x,17,400);const sl=f.site&&f.site!==f.client?wrapT(x,f.site,CW-2*pad,2):[];const al=f.adr?wrapT(x,f.adr,CW-2*pad,2):[];
  const partner=[...new Set(infos.flatMap(i=>i.partner))],mach=[...new Set(infos.flatMap(i=>i.mach))];
  const chips=[];if(ponct)chips.push({t:'Chantier ponctuel',bg:K.hvbg,fg:K.hvink});if(partner.length)chips.push({t:(s.team===3?'Équipe de 3 avec ':'Avec ')+partner.join(', ')});
  mach.forEach(m=>chips.push({t:mName(m),bg:K.hvbg,fg:K.hvink}));if(s.items.some(i=>i.unknown))chips.push({t:'Personne ne connaît ce chantier',bg:K.warnbg,fg:K.warn});
  const mx=document.createElement('canvas').getContext('2d');const chH=chipsRow(mx,0,0,CW-2*pad,chips);
  const h=pad+tl.length*27+sl.length*22+al.length*22+8+infos.length*26+(chH?chH+10:0)+pad;
  // colonne horaire + fil
  x.strokeStyle=K.line;x.lineWidth=3;x.beginPath();x.moveTo(118,y+(idx?0:20));x.lineTo(118,y+h+(last?-h+20:12));x.stroke();
  x.beginPath();x.arc(118,y+22,idx?8:11,0,Math.PI*2);x.fillStyle=idx?K.forest2:K.hv;x.fill();
  setF(x,26,600,true);x.fillStyle=K.ink;x.textAlign='right';x.fillText(clock(s.arr),100,y+30);setF(x,16,500);x.fillStyle=K.mute;x.fillText('→ '+clock(s.dep),100,y+52);x.textAlign='left';
  rr(x,X,y,CW,h,14,ponct?K.hvbg:K.white,K.line);x.fillStyle=ponct?K.hv:(ACTC[infos.find(i=>i.code)?.code]||K.forest2);x.fillRect(X,y+10,5,h-20);
  let cy=y+pad+20;setF(x,22,600);x.fillStyle=K.ink;tl.forEach(l=>{x.fillText(l,X+pad+4,cy);cy+=27});
  setF(x,17,400);x.fillStyle=K.ink;sl.forEach(l=>{x.fillText(l,X+pad+4,cy);cy+=22});x.fillStyle=K.mute;al.forEach(l=>{x.fillText(l,X+pad+4,cy);cy+=22});cy+=8;
  infos.forEach(i=>{setF(x,18,500);x.fillStyle=K.ink;x.fillText(fitT(x,i.act+(i.passage?' · passage '+i.passage:''),CW-130),X+pad+4,cy);setF(x,20,600,true);x.textAlign='right';x.fillText(hTxt(i.it.h),X+CW-pad,cy);x.textAlign='left';cy+=26});
  if(chH)chipsRow(x,X+pad+4,cy-12,CW-2*pad,chips);
  return h+(last?14:6)}}
function bLeg(s){return(x,y,W)=>{x.strokeStyle=K.line;x.lineWidth=3;x.beginPath();x.moveTo(118,y);x.lineTo(118,y+40);x.stroke();
  setF(x,17,600);x.fillStyle=K.hvink;x.fillText('↓ Trajet '+fm(s.legH)+' · '+Math.round(s.legKm)+' km',150,y+26);return 40}}
function bPause(m){return(x,y,W)=>{x.strokeStyle=K.line;x.lineWidth=3;x.beginPath();x.moveTo(118,y);x.lineTo(118,y+34);x.stroke();setF(x,16,500);x.fillStyle=K.mute;x.fillText('Pause de midi · '+m+' min',150,y+23);return 34}}
function bNote(t,col=K.mute,sz=17){return(x,y,W)=>{setF(x,sz,500);const L=wrapT(x,t,W-80,6);x.fillStyle=col;L.forEach((l,i)=>x.fillText(l,40,y+20+i*(sz+6)));return L.length*(sz+6)+14}}
function bBox(t,bg,fg){return(x,y,W)=>{rr(x,40,y,W-80,64,12,bg);setF(x,24,600,true);x.fillStyle=fg;x.fillText(fitT(x,t,W-120),60,y+40);return 80}}
function bDayHead(t,meta,over){return(x,y,W)=>{x.fillStyle=K.forest;x.fillRect(40,y+8,W-80,2);setF(x,26,600,true);x.fillStyle=K.ink;x.fillText(t,40,y+44);
  setF(x,16,500);x.fillStyle=over?K.warn:K.mute;x.textAlign='right';x.fillText(fitT(x,meta,W/2),W-40,y+44);x.textAlign='left';return 58}}
function bRow(cols,opts={}){return(x,y,W)=>{ // ligne compacte : [heure, texte principal, sous-texte, droite]
  const[t,main,sub,right]=cols;setF(x,16,400);const sl=sub?wrapT(x,sub,W-80-150-90,2):[];const h=30+sl.length*20+6;
  if(opts.ponct)rr(x,40,y,W-80,h,8,K.hvbg);
  setF(x,20,600,true);x.fillStyle=K.ink;x.fillText(t,52,y+24);setF(x,18,600);x.fillText(fitT(x,main,W-80-150-100),150,y+24);
  setF(x,16,400);x.fillStyle=opts.warn?K.warn:K.mute;sl.forEach((l,i)=>x.fillText(l,150,y+46+i*20));
  setF(x,18,600,true);x.fillStyle=K.ink;x.textAlign='right';x.fillText(right||'',W-52,y+24);x.textAlign='left';
  x.fillStyle=K.line;x.fillRect(40,y+h-1,W-80,1);return h}}
function bFooter(){return(x,y,W)=>{setF(x,14,400);x.fillStyle=K.mute;x.fillText(`Édité le ${dlabY(today)} · trajets estimés de commune à commune · départ ${PR().start}`,40,y+28);return 44}}

// ---- contenus ----
const dayTitle=d=>`${JOURS[dow(d)]} ${dlabY(d)}`;
function blocksPersonDay(name,d){
  const p=person(name)||{},t=tour(name,d),w=wxEval(p.zone,d),out=[bHeader('Tournée du '+dayTitle(d).toLowerCase(),name,`${p.contrat||''} · ${p.zone||''}${w?' · météo : '+w.sum:''}`)];
  if(isIntem(p.zone,d))return out.concat(bBox('Chômage intempéries déclaré ce jour',K.warnbg,K.warn),bFooter());
  {const fr=fixRow(name,d);if(fr&&!t)return out.concat(bBox('Planning saisi : '+fr.c+(fr.t?' · '+fr.t:'')+' · début '+((FXD()[d]||{}).debut||''),K.chip,K.mute),bFooter())}
  if(w&&w.lvl)out.push(bNote((w.lvl===2?'Alerte intempéries : ':'Vigilance météo : ')+w.reasons.join(', '),w.lvl===2?K.warn:K.hvink,18));
  if(congeDays(name).has(d))return out.concat(bBox(absLabel(name,d)+' ce jour',K.chip,K.mute),bFooter());
  if(D.feries[d])return out.concat(bBox('Jour férié · '+D.feries[d],K.chip,K.mute),bFooter());
  if(!t)return out.concat(bBox('Aucun chantier planifié',K.bg,K.mute),bFooter());
  out.push(bStats([{v:clock(t.start)+' → '+clock(t.end),l:'début et fin estimés'},{v:hTxt(t.work),l:'de travail'},{v:fm(t.travel),l:'de trajet · '+Math.round(t.dist)+' km',hv:true},{v:String(t.stops.length),l:t.stops.length>1?'chantiers':'chantier'}]));
  t.stops.forEach((s,i)=>{if(i)out.push(bLeg(s));out.push(bStop(name,s,i,i===t.stops.length-1));if(s.pause)out.push(bPause(PR().pause))});
  if(t.over)out.push(bNote('Attention : la journée dépasse '+CALC.capD(d)+' h (travail + trajets).',K.warn));
  return out.concat(bFooter());
}
function blocksPersonWeek(name,m){
  const p=person(name)||{},days=weekDays(m,true).filter((d,i)=>i<5||tour(name,d));
  let W=0,T=0;days.forEach(d=>{const t=tour(name,d);if(t&&!congeDays(name).has(d)){W+=t.work;T+=t.travel}});
  const out=[bHeader('Semaine '+wno(m)+' · '+dlab(m)+' → '+dlabY(add(m,4)),name,`${p.contrat||''} · ${p.zone||''}`),bStats([{v:hTxt(W),l:'de travail'},{v:fm(T),l:'de trajet',hv:true},{v:String(days.filter(d=>congeDays(name).has(d)).length),l:'jours d’absence'}])];
  days.forEach(d=>{const t=tour(name,d);
    if(congeDays(name).has(d)){out.push(bDayHead(dayTitle(d),absLabel(name,d)));return}
    if(D.feries[d]){out.push(bDayHead(dayTitle(d),'Férié · '+D.feries[d]));return}
    if(!t){out.push(bDayHead(dayTitle(d),'Rien de planifié'));return}
    out.push(bDayHead(dayTitle(d),`${hTxt(t.work)} · trajet ${fm(t.travel)} · fin ${clock(t.end)}`,t.over));
    t.stops.forEach(s=>{const inf=s.items.map(it=>itemInfo(it,name)),f=inf[0],pa=[...new Set(inf.flatMap(i=>i.partner))],ma=[...new Set(inf.flatMap(i=>i.mach))].map(mName);
      out.push(bRow([clock(s.arr),f.client+(f.site&&f.site!==f.client?' · '+f.site:''),[inf.map(i=>i.act).join(', '),f.adr,infoLine(f.pt),pa.length?'avec '+pa.join(', '):'',ma.join(', '),s.items.some(i=>i.unknown)?'personne ne connaît ce chantier':''].filter(Boolean).join(' · '),hTxt(s.work)],{ponct:s.items.some(i=>i.k==='ponct')}))})});
  return out.concat(bFooter());
}
function blocksTeamDay(zone,d){
  const ppl=ALLP().filter(p=>(!zone||p.zone===zone)&&visibleIn(p,[d]));const abs=[],free=[],out=[bHeader('Équipe · '+dayTitle(d),zone||'Toutes les zones')];
  if(D.feries[d])return out.concat(bBox('Jour férié · '+D.feries[d],K.chip,K.mute),bFooter());
  let W=0,n=0;const rows=[];
  const ci=[],fxl=[];ppl.forEach(p=>{if(congeDays(p.name).has(d)){abs.push(p.name);return}const t=tour(p.name,d);if(!t){if(inContract(p,d)){const fr=fixRow(p.name,d);if(fr)fxl.push(p.name+' ('+fr.c+(fr.t?', '+fr.t:'')+')');else if(isIntem(p.zone,d))ci.push(p.name);else free.push(p.name)}return}W+=t.work;n++});
  crewsOf(ppl.filter(p=>!congeDays(p.name).has(d)),d).forEach(g=>rows.push([g.names[0],g.t,crewName(g),g.names.map(q=>q.name)]));
  out.push(bStats([{v:String(n),l:'personnes au travail'},{v:hTxt(W),l:'de travail planifié'},{v:String(abs.length),l:'absents'}]));
  rows.forEach(([p,t,cn,cm])=>{out.push(bDayHead(cn,`${p.zone||''} · ${hTxt(t.work)} · fin ${clock(t.end)}`,t.over));
    t.stops.forEach(s=>{const inf=s.items.map(it=>itemInfo(it,p.name)),f=inf[0],pa=[...new Set(inf.flatMap(i=>i.partner))].filter(x=>!cm.includes(x));
      out.push(bRow([clock(s.arr),f.client+(f.site&&f.site!==f.client?' · '+f.site:''),[inf.map(i=>i.act).join(', '),f.adr,infoLine(f.pt),pa.length?'avec '+pa.join(', '):''].filter(Boolean).join(' · '),hTxt(s.work)],{ponct:s.items.some(i=>i.k==='ponct')}))})});
  if(fxl.length)out.push(bNote(((FXD()[d]||{}).titre||'Planning saisi')+' · début '+((FXD()[d]||{}).debut||'')+' : '+fxl.join(', ')));if(ci.length)out.push(bNote('Chômage intempéries (CI) : '+ci.join(', ')));if(abs.length)out.push(bNote('Absents : '+abs.join(', ')));if(free.length)out.push(bNote('Sans chantier ce jour : '+free.join(', ')));
  return out.concat(bFooter());
}
function blocksTeamWeek(zone,m){
  const days=weekDays(m,false),ppl=ALLP().filter(p=>(!zone||p.zone===zone)&&visibleIn(p,days));
  const out=[bHeader('Planning de l’équipe · semaine '+wno(m),dlab(m)+' → '+dlabY(add(m,4))+(zone?' · '+zone:''))];
  out.push((x,y,W)=>{const cw=(W-80-190)/5;x.fillStyle=K.forest;x.fillRect(40,y,W-80,38);setF(x,17,600);x.fillStyle=K.white;x.fillText('Ouvrier',52,y+25);days.forEach((d,i)=>x.fillText(JOURS[dow(d)]+' '+dlab(d),40+190+i*cw+10,y+25));return 38});
  ppl.forEach((p,pi)=>out.push((x,y,W)=>{const cw=(W-80-190)/5;
    const cells=days.map(d=>{if(congeDays(p.name).has(d))return{t:[absLabel(p.name,d)],g:true};if(D.feries[d])return{t:['Férié'],g:true};const t=tour(p.name,d);if(!t)return{t:inContract(p,d)?['—']:[''],g:false};
      return{t:t.stops.map(s=>clock(s.arr)+' '+(itemInfo(s.items[0],p.name).client||'')),h:t.work,pon:t.stops.some(s=>s.items.some(i=>i.k==='ponct'))}});
    const lines=Math.max(1,...cells.map(c=>c.t.length)),h=Math.max(52,16+lines*19+(cells.some(c=>c.h)?20:0));
    if(pi%2)x.fillStyle=K.bg,x.fillRect(40,y,W-80,h);
    setF(x,17,600);x.fillStyle=K.ink;wrapT(x,p.name,170,2).forEach((l,i)=>x.fillText(l,52,y+24+i*20));setF(x,13,400);x.fillStyle=K.mute;x.fillText(fitT(x,p.zone||'',170),52,y+h-10);
    cells.forEach((c,i)=>{const X=40+190+i*cw;if(c.g){x.fillStyle=K.chip;x.fillRect(X+2,y+2,cw-4,h-4)}if(c.pon){x.fillStyle=K.hvbg;x.fillRect(X+2,y+2,cw-4,h-4)}
      if(c.h!=null){setF(x,17,600,true);x.fillStyle=K.forest2;x.fillText(hTxt(c.h),X+10,y+22)}
      setF(x,14,400);x.fillStyle=c.g?K.mute:K.ink;c.t.forEach((l,j)=>x.fillText(fitT(x,l,cw-18),X+10,y+(c.h!=null?42:24)+j*19))});
    x.fillStyle=K.line;x.fillRect(40,y+h-1,W-80,1);return h}));
  out.push(bNote('Surligné orange : chantier ponctuel ce jour-là. Heures = travail sur chantier, hors trajets.'));
  return out.concat(bFooter());
}

// ---- mise en page : image unique (WhatsApp) ou pages A4 (PDF) ----
async function fontsReady(){try{await Promise.all(['600 20px "Barlow Condensed"','400 16px Barlow','600 16px Barlow','500 16px Barlow'].map(f=>document.fonts.load(f)))}catch(e){}}
function renderPages(blocks,{W,pageH,scale}){
  const scratch=document.createElement('canvas').getContext('2d');
  const hs=blocks.map(b=>{scratch.save();const h=b(scratch,0,W);scratch.restore();return h});
  const pages=[];
  if(!pageH){pages.push({items:blocks.map((b,i)=>[b,hs[i]]),H:hs.reduce((a,b)=>a+b,0)+20})}
  else{let cur=[],y=0;const head=blocks[0],hh=hs[0];
    blocks.forEach((b,i)=>{if(y+hs[i]>pageH-24&&cur.length){pages.push({items:cur,H:pageH});cur=[[bHeaderSmall(),36]];y=36}cur.push([b,hs[i]]);y+=hs[i]});
    pages.push({items:cur,H:pageH})}
  return pages.map((pg,pi)=>{const c=document.createElement('canvas');c.width=Math.round(W*scale);c.height=Math.round(pg.H*scale);const x=c.getContext('2d');x.scale(scale,scale);
    x.fillStyle=K.white;x.fillRect(0,0,W,pg.H);x.textBaseline='alphabetic';let y=0;pg.items.forEach(([b,h])=>{x.save();b(x,y,W);x.restore();y+=h});
    if(pageH&&pages.length>1){setF(x,13,400);x.fillStyle=K.mute;x.textAlign='right';x.fillText(`Page ${pi+1} / ${pages.length}`,W-40,pg.H-14);x.textAlign='left'}
    return c});
}
let SHTITLE='';const bHeaderSmall=()=>(x,y,W)=>{x.fillStyle=K.forest;x.fillRect(0,y,W,30);setF(x,15,600);x.fillStyle=K.white;x.fillText(fitT(x,SHTITLE+' (suite)',W-80),40,y+20);return 36};
function b64ToBytes(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function makePDF(canvases,landscape){
  const PW=landscape?841.89:595.28,PH=landscape?595.28:841.89,enc=new TextEncoder(),parts=[],off=[];let len=0;
  const push=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);len+=b.length};
  const n=canvases.length;const pageIds=canvases.map((_,i)=>3+i*3);
  push('%PDF-1.4\n%âãÏÓ\n');
  const obj=(id,f)=>{off[id]=len;push(id+' 0 obj\n');f();push('\nendobj\n')};
  obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>push(`<< /Type /Pages /Kids [${pageIds.map(i=>i+' 0 R').join(' ')}] /Count ${n} >>`));
  canvases.forEach((c,i)=>{const pid=pageIds[i],cid=pid+1,iid=pid+2;const h=PW*c.height/c.width;
    obj(pid,()=>push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>`));
    const cs=`q ${PW.toFixed(2)} 0 0 ${h.toFixed(2)} 0 ${(PH-h).toFixed(2)} cm /Im${i} Do Q`;
    obj(cid,()=>push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    const jpg=b64ToBytes(c.toDataURL('image/jpeg',0.9).split(',')[1]);
    obj(iid,()=>{push(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);push(jpg);push('\nendstream')})});
  const xref=len,total=3+n*3;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`+Array.from({length:total-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join(''));
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out=new Uint8Array(len);let p=0;parts.forEach(b=>{out.set(b,p);p+=b.length});return out;
}

// ---- fenêtre « Imprimer / WhatsApp » ----
const SH={what:'pday',fmt:'png',name:'',zone:'',day:''};
function shareBlocks(){
  const m=S.week;SHTITLE='';
  if(SH.what==='pday'){SHTITLE=SH.name+' · '+dayTitle(SH.day);return blocksPersonDay(SH.name,SH.day)}
  if(SH.what==='pweek'){SHTITLE=SH.name+' · semaine '+wno(m);return blocksPersonWeek(SH.name,m)}
  if(SH.what==='tday'){SHTITLE='Équipe · '+dayTitle(SH.day);return blocksTeamDay(SH.zone,SH.day)}
  SHTITLE='Équipe · semaine '+wno(m);return blocksTeamWeek(SH.zone,m);
}
function bPlan(img,title){return(x,y,W)=>{const maxW=W-80,maxH=940;let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;const k=Math.min(maxW/w,maxH/h,1e9);w*=k;h*=k;
  setF(x,20,600,true);x.fillStyle=K.ink;x.fillText(fitT(x,'Plan · '+title,W-80),40,y+26);try{x.drawImage(img,40,y+40,w,h)}catch(e){}x.strokeStyle=K.line;x.strokeRect(40,y+40,w,h);return h+60}}
let PLIMG=[];
async function loadPlanImgs(){
  PLIMG=[];if(SH.fmt!=='pdf'||!SH.plans||!SH.what.startsWith('p'))return;
  const days=SH.what==='pday'?[SH.day]:weekDays(S.week,true);const pts=new Set();
  days.forEach(d=>{const t=tour(SH.name,d);t&&t.stops.forEach(st=>st.items.forEach(it=>{if(it.k==='rec'){const pp=P.get(it.n);if(pp)pts.add(pp.pt)}}))});
  const seen=new Set();
  for(const pt of pts)for(const x of plansFor(pt)){if(seen.has(x.id)||x.type==='application/pdf')continue;seen.add(x.id);const u=await planUrl(x);if(!u)continue;
    const im=new Image();im.src=u;try{await im.decode();PLIMG.push([im,(x.client||'')+(x.site&&x.pt!=null?' · '+x.site:'')+' — '+x.name])}catch(e){}}
}
function shareOpts(){const land=SH.what==='tweek';return SH.fmt==='png'?{W:land?1400:1080,scale:1.5}:{W:land?1123:794,pageH:land?794:1123,scale:2}}
async function sharePreview(){
  await fontsReady();const box=$('#shPrev');if(!box)return;await loadPlanImgs();
  const bl=shareBlocks();if(PLIMG.length){const f=bl.pop();PLIMG.forEach(([im,t])=>bl.push(bPlan(im,t)));bl.push(f)}
  const pages=renderPages(bl,shareOpts());SH.pages=pages;
  box.innerHTML='';pages.forEach(c=>{const im=document.createElement('img');im.src=c.toDataURL('image/png');im.alt='Aperçu';im.style.cssText='width:100%;display:block;border:1px solid var(--line);border-radius:8px;margin-bottom:10px;background:#fff';box.appendChild(im)});
  $('#shInfo').textContent=SH.fmt==='png'?`Image ${pages[0].width} × ${pages[0].height} px`:`PDF · ${pages.length} page${pages.length>1?'s':''} A4 ${SH.what==='tweek'?'paysage':'portrait'}`;
}
function openShare(){
  const m=S.week,days=weekDays(m,true).filter((d,i)=>i<5||ALLP().some(p=>tour(p.name,d)));
  if(!SH.day||!days.includes(SH.day))SH.day=days.includes(today)?today:days[0];
  SH.name=S.person!=='__team'?S.person:(SH.name||PEOPLE[0].name);SH.zone=S.zone;
  if(S.person==='__team'&&SH.what.startsWith('p'))SH.what='tday';if(S.person!=='__team'&&SH.what.startsWith('t'))SH.what='pday';
  const opt=(v,l,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(l)}</option>`;
  $('#ovBody').innerHTML=`<div class="bar"><h2 class="grow">Imprimer ou envoyer sur WhatsApp</h2><button id="ovX">Fermer</button></div>
  <div class="split" style="grid-template-columns:minmax(0,320px) minmax(0,1fr)"><div class="f">
   <label>Contenu<select id="shWhat">${opt('pday','Tournée du jour d’un ouvrier',SH.what)}${opt('pweek','Semaine d’un ouvrier',SH.what)}${opt('tday','Journée de toute l’équipe',SH.what)}${opt('tweek','Semaine de toute l’équipe',SH.what)}</select></label>
   <label id="shNameL">Ouvrier<select id="shName">${ALLP().map(p=>opt(p.name,p.name,SH.name)).join('')}</select></label>
   <label id="shZoneL">Zone<select id="shZone">${opt('','Toutes les zones',SH.zone)}${ZONES.map(z=>opt(z,z,SH.zone)).join('')}</select></label>
   <label id="shDayL">Jour<select id="shDay">${days.map(d=>opt(d,dayTitle(d),SH.day)).join('')}</select></label>
   <div><div style="font-size:14px;font-weight:600;margin-bottom:6px">Format</div><div class="chips"><label><input type="radio" name="shFmt" value="png" ${SH.fmt==='png'?'checked':''}>Image pour WhatsApp</label><label><input type="radio" name="shFmt" value="pdf" ${SH.fmt==='pdf'?'checked':''}>PDF à imprimer (A4)</label></div></div>
   <label id="shPlL" style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="shPl" ${SH.plans?'checked':''} style="width:20px;min-height:20px"> Joindre les plans des chantiers (PDF)</label>
   <button class="pri" id="shGo">Télécharger</button>
   <p class="small muted" id="shInfo" style="margin:0"></p>
   <p class="small muted" style="margin:0">Sur téléphone, le téléchargement ouvre le menu de partage : choisissez WhatsApp. Sur ordinateur, glissez le fichier dans WhatsApp Web ou imprimez le PDF.</p>
  </div><div id="shPrev" style="max-height:72vh;overflow:auto"><p class="muted">Préparation de l’aperçu…</p></div></div>`;
  $('#ov').classList.add('on');$('#ovX').onclick=closeOv;
  const sync=()=>{SH.what=$('#shWhat').value;SH.name=$('#shName').value;SH.zone=$('#shZone').value;SH.day=$('#shDay').value;SH.fmt=$$('[name=shFmt]').find(i=>i.checked).value;
    SH.plans=$('#shPl').checked;$('#shPlL').hidden=!(SH.fmt==='pdf'&&SH.what.startsWith('p'));
    $('#shNameL').hidden=SH.what.startsWith('t');$('#shZoneL').hidden=SH.what.startsWith('p');$('#shDayL').hidden=SH.what.endsWith('week');sharePreview()};
  ['#shWhat','#shName','#shZone','#shDay','#shPl'].forEach(s=>$(s).onchange=sync);$$('[name=shFmt]').forEach(i=>i.onchange=sync);
  $('#shGo').onclick=async()=>{const pages=SH.pages||[];if(!pages.length)return;
    const base=(SH.what.startsWith('p')?slug(SH.name):'Equipe'+(SH.zone?'_'+slug(SH.zone):''))+'_'+(SH.what.endsWith('week')?'S'+wno(S.week):SH.day);
    if(SH.fmt==='png'){const blob=await new Promise(r=>pages[0].toBlob(r,'image/png'));saveFile(`Planning_${base}.png`,blob)}
    else saveFile(`Planning_${base}.pdf`,makePDF(pages,SH.what==='tweek'))};
  sync();
}
