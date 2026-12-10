/* ===== Carte satellite des chantiers (fond Esri World Imagery, sans bibliothèque externe) ===== */
const MAPZC={'Bruxelles Nord + Flandre':'#2f9e44','Bruxelles Sud + BW':'#3b82f6','Peer':'#f59e0b','À définir':'#9ca3af'};
const MAPDEPOT={lat:50.6437,lon:5.4905};
S.map={col:'client',zone:'',cli:'',act:'',q:'',mode:'tous',day:today,who:'',base:'sat',lab:true,sel:null,view:null,drag:null};
const MP={tiles:new Map(),ok:0,fail:0,list:[],route:[],raf:0,zt:0};
const mWX=(lon,z)=>(lon+180)/360*256*2**z;
const mWY=(lat,z)=>{const s=Math.sin(lat*Math.PI/180);return(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256*2**z};
const mLon=(x,z)=>x/(256*2**z)*360-180;
const mLat=(y,z)=>{const n=Math.PI-2*Math.PI*y/(256*2**z);return 180/Math.PI*Math.atan(0.5*(Math.exp(n)-Math.exp(-n)))};
const mNorm=s=>cdcDe(String(s||'')).toLowerCase();
let MCOL=null;
function mapColors(){const by=new Map();[...SITES.values()].filter(s=>s&&s.pt!=null).forEach(s=>{(by.get(s.client)||by.set(s.client,[]).get(s.client)).push(s)});
  const cl=[...by.keys()].sort((a,b)=>String(a).localeCompare(b,'fr'));MCOL=new Map();
  cl.forEach((c,i)=>{const h=Math.round((i*137.508)%360),sites=by.get(c).sort((a,b)=>String(a.site).localeCompare(b.site,'fr')),sat=i%2?82:62;
    MCOL.set(c,{h,sat,sites:new Map(sites.map((x,j)=>[x.pt,j])),n:sites.length})})}
function mapColor(m){
  if(m.ponct)return'#111827';
  if(S.map.col==='zone')return MAPZC[m.zone]||MAPZC['À définir'];
  if(!MCOL)mapColors();const c=MCOL.get(m.title);if(!c)return'#9ca3af';
  const j=m.pt!=null&&c.sites.has(m.pt)?c.sites.get(m.pt):0,L=c.n>1?[46,58,36,66][j%4]:50;
  return`hsl(${c.h} ${c.sat}% ${L}%)`}
function mapDayStops(d){const m=new Map();ALLP().forEach(p=>{const t=tour(p.name,d);if(!t)return;t.stops.forEach(s=>{const e=m.get(s.key)||m.set(s.key,{key:s.key,loc:s.loc,names:[],work:0,items:[],arr:s.arr}).get(s.key);if(!e.names.includes(p.name))e.names.push(p.name);e.work+=s.work;s.items.forEach(i=>e.items.push(i));e.arr=Math.min(e.arr,s.arr)})});return m}
function mapData(){
  const f=S.map,out=[],route=[];let n=0;
  const sites=[...SITES.values()].filter(s=>s&&s.pt!=null&&!REMC.has(s.client));
  const mk=(s,extra)=>{const l=siteLoc(s.pt);return{id:'pt'+s.pt,pt:s.pt,lat:l.lat,lon:l.lon,q:l.exact?'gps':(l.approx?'zone':'cp'),cp:l.cp,zone:s.zone||'À définir',title:s.client||'',sub:s.site||'',...extra}};
  if(f.mode==='tournee'){
    const t=f.who?tour(f.who,f.day):null;
    if(t){route.push({lat:MAPDEPOT.lat,lon:MAPDEPOT.lon});
      t.stops.forEach((st,i)=>{const it=st.items[0],inf=itemInfo(it,f.who),pt=/^pt\d+$/.test(st.key)?+st.key.slice(2):null,s=pt!=null?SITES.get(pt):null;
        const base=s?mk(s,{}):{id:st.key,pt:null,lat:st.loc.lat,lon:st.loc.lon,q:st.loc.exact?'gps':'cp',zone:'À définir',title:inf.client||'Chantier ponctuel',sub:inf.site||''};
        out.push({...base,num:i+1,arr:st.arr,work:st.work,act:inf.act,names:[f.who],ponct:pt==null});route.push({lat:st.loc.lat,lon:st.loc.lon})})}
    return{list:out,route,tour:t};
  }
  const day=f.mode==='jour'?mapDayStops(f.day):null;
  const q=mNorm(f.q);
  sites.forEach(s=>{
    if(f.zone&&s.zone!==f.zone)return;if(f.cli&&s.client!==f.cli)return;if(f.act&&!(s.acts&&s.acts[f.act]))return;
    if(q&&!mNorm([s.client,s.site,s.adr,s.ville,s.cp].join(' ')).includes(q))return;
    const dd=day&&day.get('pt'+s.pt);
    if(day&&!dd)return;
    out.push(mk(s,dd?{num:++n,arr:dd.arr,work:dd.work,names:dd.names,act:[...new Set(dd.items.map(i=>itemInfo(i,dd.names[0]).act))].join(', ')}:{}));
  });
  if(day)day.forEach((e,k)=>{if(/^pt\d+$/.test(k))return;const inf=itemInfo(e.items[0],e.names[0]);if(f.zone||f.cli||f.act)return;out.push({id:k,pt:null,lat:e.loc.lat,lon:e.loc.lon,q:e.loc.exact?'gps':'cp',zone:'À définir',title:inf.client||'Chantier ponctuel',sub:inf.site||'',num:++n,arr:e.arr,work:e.work,names:e.names,act:inf.act,ponct:true})});
  // écarte légèrement les repères superposés (même position)
  const g=new Map();out.forEach(m=>{const k=m.lat.toFixed(4)+'|'+m.lon.toFixed(4);(g.get(k)||g.set(k,[]).get(k)).push(m)});
  g.forEach(L=>{if(L.length<2)return;L.forEach((m,i)=>{if(!i){m.spread=true;return}const r=38*Math.sqrt(i),a=i*2.39996;m.spread=true;m.lat+=r*Math.cos(a)/111320;m.lon+=r*Math.sin(a)/(111320*Math.cos(m.lat*Math.PI/180))})});
  return{list:out,route};
}
function mapFit(){
  const box=$('#mapBox');if(!box)return;const W=box.clientWidth||800,H=box.clientHeight||500;
  const pts=MP.list.map(m=>[m.lat,m.lon]).concat(MP.route.map(r=>[r.lat,r.lon]));
  if(!pts.length){S.map.view={lat:50.75,lon:4.6,z:9};return}
  const la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]),a=Math.min(...la),b=Math.max(...la),c=Math.min(...lo),d=Math.max(...lo);
  let z=17;for(;z>6;z--){const w=Math.abs(mWX(d,z)-mWX(c,z)),h=Math.abs(mWY(a,z)-mWY(b,z));if(w<=W-90&&h<=H-90)break}
  S.map.view={lat:(a+b)/2,lon:(c+d)/2,z};
}
function mapTileUrl(L,z,x,y){
  if(L==='plan')return`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  if(L==='lab')return`https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;
  return`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`}
function mapDraw(){
  const box=$('#mapBox');if(!box||!S.map.view)return;const W=box.clientWidth,H=box.clientHeight,v=S.map.view,z=v.z;
  const x0=mWX(v.lon,z)-W/2,y0=mWY(v.lat,z)-H/2,n=2**z;
  const layers=S.map.base==='plan'?['plan']:(S.map.lab?['sat','lab']:['sat']);const need=new Set();
  const tx0=Math.floor(x0/256),tx1=Math.floor((x0+W)/256),ty0=Math.max(0,Math.floor(y0/256)),ty1=Math.min(n-1,Math.floor((y0+H)/256));
  const tl=$('#mapTiles');
  layers.forEach(L=>{for(let tx=tx0;tx<=tx1;tx++)for(let ty=ty0;ty<=ty1;ty++){
    const k=L+'/'+z+'/'+tx+'/'+ty;need.add(k);let im=MP.tiles.get(k);
    if(!im){im=new Image();im.className='mt';im.alt='';im.draggable=false;im.onload=()=>{MP.ok++;im.style.opacity=1;mapMsg()};im.onerror=()=>{MP.fail++;im.remove();mapMsg()};
      im.src=mapTileUrl(L,z,((tx%n)+n)%n,ty);im.style.opacity=0;tl.appendChild(im);MP.tiles.set(k,im)}
    im.style.left=Math.round(tx*256-x0)+'px';im.style.top=Math.round(ty*256-y0)+'px'}});
  MP.tiles.forEach((im,k)=>{if(!need.has(k)){im.remove();MP.tiles.delete(k)}});
  const px=(lat,lon)=>[mWX(lon,z)-x0,mWY(lat,z)-y0],sm=z<11;
  let h='';const sel=S.map.sel;
  MP.list.forEach((m,i)=>{const[x,y]=px(m.lat,m.lon);if(x<-30||y<-30||x>W+30||y>H+30)return;
    const col=mapColor(m);
    h+=`<div class="mk ${m.q==='gps'?'':'apx'} ${sm&&!m.num?'sm':''} ${m.num?'num':''} ${m.id===sel?'sel':''}" data-i="${i}" role="button" tabindex="0" aria-label="${esc(m.title+' · '+m.sub)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${col}" title="${esc(m.title+' · '+m.sub)}">${m.num||''}</div>`});
  if(MP.route.length){const[dx,dy]=px(MAPDEPOT.lat,MAPDEPOT.lon);h+=`<div class="mk depot" style="left:${dx.toFixed(1)}px;top:${dy.toFixed(1)}px" title="Dépôt (Grâce-Hollogne, position approximative)">D</div>`}
  $('#mapMk').innerHTML=h;
  const svg=$('#mapSvg');svg.setAttribute('width',W);svg.setAttribute('height',H);
  if(MP.route.length>1){const P=MP.route.map(r=>px(r.lat,r.lon));
    svg.innerHTML=`<polyline points="${P.slice(0,2).map(p=>p.join(',')).join(' ')}" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="6 6" opacity=".95"/><polyline points="${P.slice(1).map(p=>p.join(',')).join(' ')}" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linejoin="round" opacity=".95"/>`}else svg.innerHTML='';
  $('#mapZ').textContent='z'+z;
}
function mapMsg(){const el=$('#mapMsg');if(!el)return;el.hidden=!(MP.fail>=3&&MP.ok===0)}
function mapZoom(dz,mx,my){const box=$('#mapBox'),v=S.map.view;if(!box||!v)return;const z2=Math.max(6,Math.min(18,v.z+dz));if(z2===v.z)return;
  const W=box.clientWidth,H=box.clientHeight,ox=(mx==null?W/2:mx)-W/2,oy=(my==null?H/2:my)-H/2;
  const cx=mWX(v.lon,v.z),cy=mWY(v.lat,v.z),la=mLat(cy+oy,v.z),lo=mLon(cx+ox,v.z);
  const X=mWX(lo,z2),Y=mWY(la,z2);S.map.view={z:z2,lat:mLat(Y-oy,z2),lon:mLon(X-ox,z2)};mapDraw()}
function mapLive(){return(S.map.view&&S.map.view.z)||0}
function mapSideHTML(){
  const f=S.map,C=ensureCalc(),m=MP.list.find(x=>x.id===f.sel);
  if(m){
    const s=m.pt!=null?SITES.get(m.pt):null,b=m.pt!=null?(ST.besoins['pt-'+m.pt]||{}):{};
    const adr=s?[s.adr,[s.cp,s.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '):'';
    const qual=m.q==='gps'?'<span class="pill ok">Position exacte (GPS)</span>':m.q==='cp'?`<span class="pill w">Approximative : centre du code postal ${esc(m.cp||'')}</span>`:'<span class="pill w">Très approximative : centre de la zone</span>';
    const pass=s?[...P.values()].filter(p=>p.pt===m.pt).map(p=>({p,r:C.res.get(p.n)||{days:[]}})).filter(x=>x.r.days.length&&x.r.days[x.r.days.length-1].d>=today).sort((a,b)=>a.r.days[0].d.localeCompare(b.r.days[0].d)):[];
    const acts=s?Object.keys(s.acts||{}):[];
    const dest=m.q==='gps'?`${m.lat.toFixed(5)},${m.lon.toFixed(5)}`:encodeURIComponent((adr||m.sub)+', Belgique');
    const info=m.pt!=null&&typeof infoLine==='function'?infoLine(m.pt):'';
    return`<div class="card"><div class="bar" style="margin:0 0 6px"><h3 class="grow" style="margin:0"><span class="mlg" style="background:${mapColor(m)};margin-right:6px"></span>${esc(m.title)}</h3><button class="sm ghost" id="mapUnsel">Fermer</button></div>
    <div><b>${esc(m.sub)}</b></div>${adr?`<div class="small muted" style="margin:2px 0 6px">${esc(adr)}</div>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><span class="pill" style="background:${MAPZC[m.zone]||'#999'};color:#fff">${esc(m.zone)}</span>${qual}${s&&s.statutContrat?`<span class="pill">${esc(s.statutContrat)}</span>`:''}</div>
    ${m.num?`<p class="small" style="margin:6px 0"><b>${esc(dlab(f.day))}</b> · arrivée ${clock(m.arr)} · ${fh(m.work)} de travail${m.act?' · '+esc(m.act):''}<br>${esc((m.names||[]).join(', '))}</p>`:''}
    ${acts.length?`<div class="small" style="margin:6px 0"><b>Activités :</b> ${acts.map(esc).join(', ')}</div>`:''}
    ${s&&s.jard&&s.jard.length?`<div class="small" style="margin:6px 0"><b>Jardiniers attitrés :</b> ${s.jard.map(esc).join(', ')}</div>`:''}
    ${info?`<div class="small muted" style="margin:6px 0">${esc(info)}</div>`:''}
    ${pass.length?`<div class="small" style="margin:8px 0 2px"><b>Prochains passages</b></div><ul class="small" style="margin:0;padding-left:18px">${pass.slice(0,6).map(({p,r})=>`<li>${esc(dlab(r.days[0].d))}${r.days.length>1?' …':''} · ${esc(p.act)} ${esc(p.passage||'')}</li>`).join('')}</ul>${pass.length>6?`<div class="small muted">+ ${pass.length-6} autres</div>`:''}`:(s?'<div class="small muted" style="margin:6px 0">Aucun passage planifié à venir.</div>':'')}
    <div class="bar" style="margin:12px 0 0;gap:8px"><a class="btnlink" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${dest}">Itinéraire</a>${m.pt!=null?`<button class="sm" id="mapFiche">Fiche du site</button>${plansFor(m.pt).length?`<button class="sm ghost" id="mapPlans">Plans</button>`:''}`:''}</div></div>`;
  }
  const L=MP.list.filter(x=>x.num).sort((a,b)=>f.mode==='tournee'?a.num-b.num:a.arr-b.arr);
  if(f.mode==='tournee'){
    return`<div class="card"><h3 style="margin:0 0 6px">Tournée${f.who?' · '+esc(f.who):''}</h3>${!f.who?'<p class="muted small" style="margin:0">Choisissez un ouvrier et un jour.</p>':!L.length?`<p class="muted small" style="margin:0">Aucun chantier pour ${esc(f.who)} le ${esc(dlabY(f.day))}.</p>`:`<p class="small muted" style="margin:0 0 8px">${esc(dlabY(f.day))} · départ du dépôt (Grâce-Hollogne, position approximative) ${esc(ensureCalc().pr.depart||'06:00')}</p><ol style="margin:0;padding-left:20px">${L.map(m=>`<li data-sel="${esc(m.id)}" style="cursor:pointer;margin:0 0 8px"><b>${clock(m.arr)}</b> · ${esc(m.title)}<div class="small muted">${esc(m.sub)} · ${esc(m.act||'')} · ${fh(m.work)}</div></li>`).join('')}</ol>`}</div>`}
  if(f.mode==='jour')return`<div class="card"><h3 style="margin:0 0 6px">Chantiers du ${esc(dlabY(f.day))}</h3>${L.length?`<ol style="margin:0;padding-left:20px">${L.map(m=>`<li data-sel="${esc(m.id)}" style="cursor:pointer;margin:0 0 8px"><b>${clock(m.arr)}</b> · ${esc(m.title)}<div class="small muted">${esc(m.sub)} · ${esc((m.names||[]).join(', '))}</div></li>`).join('')}</ol>`:'<p class="muted small" style="margin:0">Aucun chantier planifié ce jour (ou ouvriers en congé, en intempéries ou au planning saisi).</p>'}</div>`;
  const cnt=new Map();MP.list.forEach(x=>{const e=cnt.get(x.title)||cnt.set(x.title,{n:0,m:x}).get(x.title);e.n++});
  const leg=f.col==='zone'?Object.entries(MAPZC).map(([z,c])=>`<div class="small" style="margin:3px 0"><span class="mlg" style="background:${c}"></span>${esc(z)}</div>`).join(''):
    `<div style="max-height:46vh;overflow:auto">${[...cnt.entries()].sort((a,b)=>String(a[0]).localeCompare(b[0],'fr')).map(([c,e])=>`<div class="small lgrow" data-lgc="${esc(c)}" style="margin:3px 0;cursor:pointer"><span class="mlg" style="background:${mapColor(e.m)}"></span>${esc(c)} <span class="muted">· ${e.n}</span></div>`).join('')||'<span class="muted small">Aucun chantier affiché.</span>'}</div><p class="small muted" style="margin:6px 0 0">Une couleur par client ; plusieurs sites d’un même client = nuances proches. Cliquez sur un client pour ne garder que lui.</p>`;
  return`<div class="card"><h3 style="margin:0 0 6px">Légende · ${f.col==='zone'?'par zone':'par client'}</h3>${leg}<div class="small" style="margin:10px 0 2px"><span class="mlg"></span>Bordure pleine : position GPS exacte</div><div class="small"><span class="mlg apx"></span>Bordure en pointillés : position approximative (centre du code postal)</div><p class="small muted" style="margin:10px 0 0">Cliquez sur un repère pour voir le site. Glissez pour déplacer, molette ou boutons + / − pour zoomer. « Localiser les adresses » (internet requis) remplace les positions approximatives par des positions exactes.</p></div>`;
}
function mapBindSide(){
  const s=$('#mapSide');s.innerHTML=mapSideHTML();
  $('#mapUnsel')&&($('#mapUnsel').onclick=()=>{S.map.sel=null;mapDraw();mapBindSide()});
  $('#mapFiche')&&($('#mapFiche').onclick=()=>{const m=MP.list.find(x=>x.id===S.map.sel);if(m&&m.pt!=null)openSite(m.pt)});
  $('#mapPlans')&&($('#mapPlans').onclick=()=>{const m=MP.list.find(x=>x.id===S.map.sel);if(m&&m.pt!=null)openPlans(m.pt)});
  s.querySelectorAll('[data-sel]').forEach(li=>li.onclick=()=>mapSelect(li.dataset.sel,true));
  s.querySelectorAll('[data-lgc]').forEach(el=>el.onclick=()=>{const c=el.dataset.lgc;$('#mpCli').value=c;S.map.cli=c;mapRefresh(true)});
}
function mapSelect(id,center){S.map.sel=id;const m=MP.list.find(x=>x.id===id);
  if(m&&center){const v=S.map.view;S.map.view={...v,lat:m.lat,lon:m.lon,z:Math.max(v.z,14)}}
  mapDraw();mapBindSide()}
function mapRefresh(fit){
  mapColors();const d=mapData();MP.list=d.list;MP.route=d.route;
  const nx=MP.list.filter(m=>m.q==='gps').length,na=MP.list.length-nx;
  $('#mapStat').innerHTML=`<b>${MP.list.length}</b> chantier${MP.list.length>1?'s':''} affiché${MP.list.length>1?'s':''} · ${nx} position${nx>1?'s':''} exacte${nx>1?'s':''}${na?` · <span style="color:var(--warn)">${na} approximative${na>1?'s':''}</span>`:''}`;
  if(S.map.sel&&!MP.list.some(m=>m.id===S.map.sel))S.map.sel=null;
  if(fit||!S.map.view)mapFit();
  mapDraw();mapBindSide();
}
function renderCarte(){
  const f=S.map,T=$('#mapTools');
  if(!T.dataset.built){
    const sites=[...SITES.values()].filter(s=>s&&!REMC.has(s.client));
    const cli=[...new Set(sites.map(s=>s.client))].sort((a,b)=>String(a).localeCompare(b,'fr'));
    const acts=[...new Set(sites.flatMap(s=>Object.keys(s.acts||{})))].sort((a,b)=>a.localeCompare(b,'fr'));
    const zones=[...new Set(sites.map(s=>s.zone).filter(Boolean))];
    T.innerHTML=`<div class="two" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
     <label>Affichage<select id="mpMode"><option value="tous">Tous les sites</option><option value="jour">Chantiers d’un jour</option><option value="tournee">Tournée d’un ouvrier</option></select></label>
     <label id="mpDayL">Jour<input type="date" id="mpDay"></label>
     <label id="mpWhoL">Ouvrier<select id="mpWho"><option value="">—</option>${PEOPLE.filter(p=>!p.virtual).map(p=>`<option>${esc(p.name)}</option>`).join('')}</select></label>
     <label class="mpf">Zone<select id="mpZone"><option value="">Toutes</option>${zones.map(z=>`<option>${esc(z)}</option>`).join('')}</select></label>
     <label class="mpf">Client<select id="mpCli"><option value="">Tous</option>${cli.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
     <label class="mpf">Activité<select id="mpAct"><option value="">Toutes</option>${acts.map(a=>`<option>${esc(a)}</option>`).join('')}</select></label>
     <label class="mpf">Recherche<input id="mpQ" type="search" placeholder="client, site, commune, code postal"></label></div>
     <div class="bar" style="margin:10px 0 0;gap:12px"><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="radio" name="mpBase" value="sat" checked style="width:18px;min-height:18px"> Satellite</label><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="radio" name="mpBase" value="plan" style="width:18px;min-height:18px"> Plan</label><label style="display:flex;gap:6px;align-items:center;font-weight:500">Couleurs <select id="mpCol" style="width:auto"><option value="client">par client</option><option value="zone">par zone</option></select></label><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" id="mpLab" checked style="width:18px;min-height:18px"> Noms de lieux</label><button class="sm" id="mpGeo">Localiser les adresses</button><button class="sm ghost" id="mpFit">Recentrer</button><span class="small grow" id="mapStat"></span></div>`;
    T.dataset.built='1';
    const upd=fit=>{f.mode=$('#mpMode').value;f.day=$('#mpDay').value||today;f.who=$('#mpWho').value;f.zone=$('#mpZone').value;f.cli=$('#mpCli').value;f.act=$('#mpAct').value;f.q=$('#mpQ').value;mapShow();mapRefresh(fit)};
    ['mpMode','mpDay','mpWho','mpZone','mpCli','mpAct'].forEach(id=>$('#'+id).onchange=()=>upd(true));
    $('#mpQ').oninput=()=>{clearTimeout(MP.zt);MP.zt=setTimeout(()=>upd(true),250)};
    $$('input[name=mpBase]').forEach(r=>r.onchange=()=>{f.base=r.value;MP.tiles.forEach(im=>im.remove());MP.tiles.clear();MP.ok=0;MP.fail=0;mapDraw()});
    $('#mpLab').onchange=e=>{f.lab=e.target.checked;MP.tiles.forEach(im=>im.remove());MP.tiles.clear();mapDraw()};
    $('#mpCol').onchange=e=>{f.col=e.target.value;mapDraw();mapBindSide()};
    $('#mpFit').onclick=()=>{mapFit();mapDraw()};
    $('#mpGeo').onclick=async e=>{await geocodeAll(e.target);mapRefresh(false)};
    const box=$('#mapBox');
    $('#mapZin').onclick=()=>mapZoom(1);$('#mapZout').onclick=()=>mapZoom(-1);
    box.addEventListener('wheel',e=>{e.preventDefault();const t=Date.now();if(t-(MP.wt||0)<180)return;MP.wt=t;const r=box.getBoundingClientRect();mapZoom(e.deltaY<0?1:-1,e.clientX-r.left,e.clientY-r.top)},{passive:false});
    box.addEventListener('dblclick',e=>{if(e.target.closest('.mk,.mapctl'))return;const r=box.getBoundingClientRect();mapZoom(1,e.clientX-r.left,e.clientY-r.top)});
    box.addEventListener('pointerdown',e=>{if(e.target.closest('.mk,.mapctl'))return;const v=S.map.view;if(!v)return;f.drag={x:e.clientX,y:e.clientY,v:{...v},moved:false};box.setPointerCapture(e.pointerId);box.classList.add('drag')});
    box.addEventListener('pointermove',e=>{const dr=f.drag;if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(Math.abs(dx)+Math.abs(dy)>3)dr.moved=true;
      const z=dr.v.z;S.map.view={z,lat:mLat(mWY(dr.v.lat,z)-dy,z),lon:mLon(mWX(dr.v.lon,z)-dx,z)};if(!MP.raf)MP.raf=requestAnimationFrame(()=>{MP.raf=0;mapDraw()})});
    const end=()=>{if(f.drag){f.drag=null;box.classList.remove('drag')}};box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
    $('#mapMk').addEventListener('click',e=>{const el=e.target.closest('.mk[data-i]');if(!el)return;const m=MP.list[+el.dataset.i];if(m)mapSelect(m.id,false)});
    $('#mapMk').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const el=e.target.closest('.mk[data-i]');if(!el)return;e.preventDefault();const m=MP.list[+el.dataset.i];if(m)mapSelect(m.id,false)});
    window.addEventListener('resize',()=>{if(S.tab==='carte')mapDraw()});
    $('#mpDay').value=f.day;
  }
  mapShow();
  mapRefresh(!f.view);
  if(!MP.autoGeo){MP.autoGeo=true;const todo=D.sites.filter(x=>x.adr&&!(ST.besoins['pt-'+x.pt]||{}).geo);
    if(todo.length&&navigator.onLine!==false)setTimeout(()=>{toast('Localisation des '+todo.length+' adresses en cours (environ '+Math.ceil(todo.length*1.1/60)+' min) : les repères deviennent exacts au fur et à mesure');geocodeAll($('#mpGeo')).then(()=>{if(S.tab==='carte')mapRefresh(false)}).catch(()=>{})},1200)}
}
function mapShow(){const m=S.map.mode;$('#mpDayL').hidden=m==='tous';$('#mpWhoL').hidden=m!=='tournee';$$('.mpf').forEach(l=>l.hidden=m==='tournee')}

function renderChomeco(){
  const C=ensureCalc(),S0=ceSet(),props=ceProposals(),Y=PLANYEAR;
  const months=[...new Set(props.map(x=>x.mon.slice(0,7)))];
  const def=months.find(m=>m>=today.slice(0,7))||months[0]||today.slice(0,7);
  if(!S.ceMonth||!months.includes(S.ceMonth))S.ceMonth=def;
  const inM=props.filter(x=>x.mon.slice(0,7)===S.ceMonth||add(x.mon,4).slice(0,7)===S.ceMonth);
  const byW=new Map();inM.forEach(x=>{if(!byW.has(x.mon))byW.set(x.mon,[]);byW.get(x.mon).push(x)});
  const wk=[];for(let m=monOf(add(today,-7));m<=Y+'-12-31';m=add(m,7))wk.push(m);
  const val=Object.values(ST.chomeco).filter(x=>x&&x.status==='ok').sort((a,b)=>a.mon.localeCompare(b.mon)||a.person.localeCompare(b.person));
  const el=PEOPLE.filter(ceEligible).sort((a,b)=>(b.fixe-a.fixe)||a.name.localeCompare(b.name));
  const dl=d=>JOURS[dow(d)].slice(0,3)+' '+dlab(d);
  $('#ceBody').innerHTML=`
  <p class="muted small" style="margin:0 0 12px">Les semaines obligatoires viennent de vos calendriers officiels 2026 et 2027 (cycle de 5 semaines : jaune, rose, bleue, puis 2 semaines sans couleur) et chaque ouvrier est rattaché à une couleur d’après vos listes Espaces verts et Balayage. L’ouvrier doit travailler pendant la semaine de sa couleur : l’outil ne lui propose jamais de chômage économique cette semaine-là et lui donne la priorité pour les chantiers. Sur les autres semaines, il propose du chômage économique aux jours où un ouvrier n’a aucun chantier. Vous acceptez ou refusez chaque proposition. Les intérimaires et sous-traitants sont exclus.</p>
  <div class="card"><h3 style="margin-top:0">Réglages</h3>
   <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="ceOn" ${S0.on?'checked':''} style="width:20px;min-height:20px"> Protéger les semaines de couleur : l’ouvrier doit travailler, aucun chômage proposé</label>
   <div class="two" style="margin-top:8px"><label>Pendant les mois : de<select id="ceM1">${MOISL.map((m,i)=>`<option value="${i+1}" ${S0.m1===i+1?'selected':''}>${m}</option>`).join('')}</select></label><label>à<select id="ceM2">${MOISL.map((m,i)=>`<option value="${i+1}" ${S0.m2===i+1?'selected':''}>${m}</option>`).join('')}</select></label></div>
   <p class="small muted" style="margin:6px 0 0">Calendriers officiels 2026 et 2027 importés (ils suivent tous les deux le cycle de 5 semaines). Vous pouvez encore corriger une semaine ci-dessous.</p></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Propositions de chômage économique</h3>
   ${months.length?`<div class="bar" style="margin:0 0 10px"><select id="ceMon" aria-label="Mois">${months.map(m=>`<option value="${m}" ${m===S.ceMonth?'selected':''}>${MOISL[+m.slice(5,7)-1]} ${m.slice(0,4)}</option>`).join('')}</select><button class="sm" id="ceAll">Tout accepter ce mois</button><span class="small muted">${inM.length} proposition${inM.length>1?'s':''}</span></div>`:''}
   ${byW.size?[...byW.entries()].sort().map(([mon,l])=>`<div style="margin:10px 0 4px"><b>${wLabel(mon)}</b> ${ceChip(ceWeekColor(mon))}</div>${l.sort((a,b)=>b.days.length-a.days.length||a.person.localeCompare(b.person)).map(x=>`<div class="bar" style="margin:3px 0;gap:8px"><span class="grow small"><b>${esc(x.person)}</b> ${x.col?ceChip(x.col):''} · ${x.full?'<b>toute la semaine</b>':x.days.length+' jour'+(x.days.length>1?'s':'')+' sur '+x.avail} sans chantier<span class="muted"> (${x.days.map(dl).join(', ')})</span></span><button class="sm" data-ceok="${esc(x.person)}|${x.mon}">Accepter</button><button class="sm ghost" data-ceno="${esc(x.person)}|${x.mon}">Refuser</button></div>`).join('')}`).join(''):'<p class="muted">Aucune proposition pour ce mois : tous les ouvriers ont des chantiers ou sont déjà absents.</p>'}
  </div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Chômage économique validé</h3>
   ${val.length?`<div class="scroll"><table class="stack"><thead><tr><th>Ouvrier</th><th>Semaine</th><th>Jours</th><th></th></tr></thead><tbody>${val.map(x=>`<tr><td><b>${esc(x.person)}</b></td><td>${wLabel(x.mon)}</td><td>${(x.days||[]).map(dl).join(', ')}</td><td><button class="sm ghost" data-cerm="${esc(slug(x.person)+'_'+x.mon)}">Retirer</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Aucune proposition acceptée.</p>'}
  </div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Couleur de chaque ouvrier</h3>
   <div class="scroll"><table class="stack"><thead><tr><th>Ouvrier</th><th>Contrat</th><th>Couleur</th><th>Jours de travail obligatoire ${Y}</th><th>Jours acceptés ${Y}</th></tr></thead><tbody>${el.map(p=>{const col=ceColorOf(p.name),n=ceYearCount(p.name,Y);return`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.contrat||'')}</td><td><select data-cecol="${esc(p.name)}" aria-label="Couleur de ${esc(p.name)}"><option value="">Aucune</option>${Object.entries(CE_COL).map(([k,v])=>`<option value="${k}" ${col===k?'selected':''}>${v.n}</option>`).join('')}</select></td><td>${n.ob}</td><td>${n.ok}</td></tr>`}).join('')}</tbody></table></div>
   <p class="small muted" style="margin:8px 0 0">Les couleurs viennent de vos listes (par nom ; Wim Jansen est repris sous « JANSSEN Win », bleue). Logan D’Hulst, Gaetan Loquy et Iacob Pop-Hotcas ne figurent dans aucune liste : choisissez leur couleur si nécessaire.</p></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Calendrier des semaines obligatoires</h3>
   <div class="scroll" style="max-height:420px"><table class="stack"><thead><tr><th>Semaine</th><th>Couleur</th><th>Ouvriers concernés</th></tr></thead><tbody>${wk.map(m=>{const c=ceWeekColor(m),who=c?el.filter(p=>ceColorOf(p.name)===c).map(p=>p.name):[];return`<tr><td>${wLabel(m)}</td><td><select data-cewk="${m}" aria-label="Couleur de la semaine du ${m}"><option value="">Aucune</option>${Object.entries(CE_COL).map(([k,v])=>`<option value="${k}" ${c===k?'selected':''}>${v.n}</option>`).join('')}</select>${ST.cesem[m]?' <span class="small muted">modifiée</span>':''}</td><td class="small">${who.length?esc(who.join(', ')):'<span class="muted">—</span>'}</td></tr>`}).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Listes de couleurs importées <span class="muted small">(${CE_LIST.length} ouvriers)</span></h3>
   <p class="small muted" style="margin:0 0 8px">${['EV','BAL'].map(dp=>{const l=CE_LIST.filter(x=>x[2]===dp);return `<b>${dp==='EV'?'Espaces verts':'Balayage'}</b> : ${l.length} ouvriers (${Object.entries(CE_COL).map(([k,v])=>l.filter(x=>x[1]===k).length+' '+v.n.toLowerCase()).join(', ')})`}).join(' · ')}. Un ouvrier ajouté dans l’équipe reçoit automatiquement sa couleur si son nom figure dans une liste. Le service Balayage est supposé suivre le même calendrier de semaines obligatoires.</p>
   <details><summary class="small">Voir toutes les listes</summary><div class="scroll" style="max-height:360px;margin-top:8px"><table class="stack"><thead><tr><th>Nom</th><th>Service</th><th>Couleur</th><th>Dans l’équipe</th></tr></thead><tbody>${CE_LIST.map(([n,c,dp])=>`<tr><td>${esc(n)}</td><td>${dp==='EV'?'Espaces verts':'Balayage'}</td><td>${ceChip(c)}</td><td>${PEOPLE.some(p=>ceListOf(p.name)&&ceNorm(ceListOf(p.name).n)===ceNorm(n))?'oui':'<span class="muted">non</span>'}</td></tr>`).join('')}</tbody></table></div></details></div>`;
  const setCe=o=>put('params','ce',{...S0,...o});
  $('#ceOn').onchange=e=>{setCe({on:e.target.checked});toast('Planning recalculé')};
  $('#ceM1').onchange=e=>setCe({m1:+e.target.value});$('#ceM2').onchange=e=>setCe({m2:+e.target.value});
  const mo=$('#ceMon');if(mo)mo.onchange=e=>{S.ceMonth=e.target.value;renderChomeco()};
  const accept=x=>put('chomeco',slug(x.person)+'_'+x.mon,{id:slug(x.person)+'_'+x.mon,person:x.person,mon:x.mon,days:x.days,status:'ok',at:new Date().toISOString()});
  const find=v=>{const[n,m]=v.split('|');return props.find(x=>x.person===n&&x.mon===m)};
  $$('[data-ceok]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.ceok);if(x){accept(x);toast('Chômage économique accepté, planning recalculé')}});
  $$('[data-ceno]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.ceno);if(x)put('chomeco',slug(x.person)+'_'+x.mon,{id:slug(x.person)+'_'+x.mon,person:x.person,mon:x.mon,days:[],status:'no'})});
  const all=$('#ceAll');if(all)all.onclick=()=>{inM.forEach(x=>accept(x));toast(inM.length+' propositions acceptées. Ctrl+Z pour annuler')};
  $$('[data-cerm]').forEach(b=>b.onclick=()=>{del('chomeco',b.dataset.cerm);toast('Retiré')});
  $$('[data-cecol]').forEach(s=>s.onchange=()=>put('cecolors',slug(s.dataset.cecol),{name:s.dataset.cecol,color:s.value}));
  $$('[data-cewk]').forEach(s=>s.onchange=()=>{const m=s.dataset.cewk,def=ceDefColor(m);if(s.value===def)del('cesem',m);else put('cesem',m,{date:m,color:s.value})});
}
function renderSkills(){
  const q=($('#skQ').value||'').toLowerCase(),T=skillTypes();
  const ppl=PEOPLE.slice().sort((a,b)=>(b.fixe-a.fixe)||a.name.localeCompare(b.name)).filter(p=>!q||p.name.toLowerCase().includes(q));
  if(!S.skSel||!PEOPLE.some(p=>p.name===S.skSel))S.skSel=(ppl[0]||PEOPLE[0]||{}).name;
  $('#skList').innerHTML=ppl.map(p=>{const l=compsOf(p.name),bad=l.filter(c=>expState(c)==='exp').length,soon=l.filter(c=>expState(c)==='soon').length;
    return`<button class="cliS" data-sk="${esc(p.name)}" ${p.name===S.skSel?'aria-current="true"':''}><b>${esc(p.name)}</b><span class="small muted">${l.length?l.slice(0,4).map(c=>esc(typeLabel(c.type).replace(/ \(.*\)/,''))).join(' · ')+(l.length>4?' …':''):'Aucune compétence saisie'}${bad?' · <span style="color:var(--warn);font-weight:600">'+bad+' expiré'+(bad>1?'s':'')+'</span>':''}${soon?' · '+soon+' à renouveler':''}</span></button>`}).join('')||'<p class="muted small">Aucun ouvrier.</p>';
  const nm=S.skSel,items=compsOf(nm).sort((a,b)=>typeLabel(a.type).localeCompare(typeLabel(b.type),'fr'));
  const acts=ALLACTS();
  $('#skBody').innerHTML=`<div class="card"><h2 style="margin:0 0 8px">${esc(nm||'')}</h2>
   ${items.length?`<div class="scroll"><table class="stack"><thead><tr><th>Compétence / permis</th><th>N° ou référence</th><th>Obtenu le</th><th>Expire le</th><th>Remarque</th><th></th></tr></thead><tbody>${items.map(c=>{const e=expState(c);return`<tr data-cid="${esc(c.id)}"><td><b>${esc(typeLabel(c.type))}</b>${e==='exp'?' <span class="pill w">Expiré</span>':e==='soon'?' <span class="pill w">À renouveler</span>':''}</td><td><input data-f="num" value="${esc(c.num||'')}" aria-label="Numéro"></td><td><input type="date" data-f="obtained" value="${esc(c.obtained||'')}" aria-label="Obtenu le"></td><td><input type="date" data-f="expiry" value="${esc(c.expiry||'')}" aria-label="Expire le"></td><td><input data-f="note" value="${esc(c.note||'')}" aria-label="Remarque"></td><td><button class="sm ghost" data-cdel="${esc(c.id)}">Supprimer</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="muted">Aucune compétence ni permis saisi pour cet ouvrier.</p>'}
   <form class="f" id="skForm" style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px"><h3 style="margin:0">Ajouter</h3>
    <div class="two"><label>Type<select name="type">${T.map(t=>`<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}</select></label><label>N° ou référence<input name="num"></label></div>
    <div class="two"><label>Obtenu le<input type="date" name="obtained"></label><label>Expire le<input type="date" name="expiry"></label></div>
    <label>Remarque<input name="note"></label><div class="bar" style="margin:0"><button class="pri" type="submit">Ajouter à ${esc(nm||'')}</button></div></form></div>
   <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Types de compétences et de permis</h3><p class="small muted" style="margin:0 0 8px">Vous pouvez en ajouter ou en supprimer. Cochez les activités ou la nacelle pour que le planning exige ce permis.</p>
   ${T.map(t=>`<div class="bar" style="margin:4px 0;gap:8px"><span class="grow small"><b>${esc(t.label)}</b> <span class="muted">${t.kind==='permis'?'Permis':'Compétence'}${(t.acts||[]).length?' · exigé pour : '+esc(t.acts.join(', ')):''}${t.nacelle?' · exigé pour la nacelle':''}</span></span><button class="sm ghost" data-tedit="${esc(t.id)}">Modifier</button><button class="sm ghost" data-tdel="${esc(t.id)}">Supprimer</button></div>`).join('')}
   <form class="f" id="tyForm" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><h3 style="margin:0" id="tyTitle">Nouveau type</h3>
    <div class="two"><label>Nom<input name="label" required placeholder="Ex. Permis feu"></label><label>Catégorie<select name="kind"><option value="permis">Permis</option><option value="skill">Compétence</option></select></label></div>
    <div class="small" style="font-weight:600">Exigé pour ces activités</div><div class="chips">${acts.map(a=>`<label><input type="checkbox" name="acts" value="${esc(a)}">${esc(a)}</label>`).join('')}<label><input type="checkbox" name="nacelle">Travail à la nacelle</label></div>
    <div class="bar" style="margin:0"><button class="pri" type="submit" id="tySave">Ajouter le type</button><button type="button" class="ghost" id="tyCancel" hidden>Annuler</button></div></form></div>`;
  $$('[data-sk]').forEach(b=>b.onclick=()=>{S.skSel=b.dataset.sk;renderSkills()});
  $$('#skBody tr[data-cid] input').forEach(i=>i.onchange=()=>{const id=i.closest('tr').dataset.cid,c=ST.competences[id];put('competences',id,{...c,[i.dataset.f]:i.value.trim()});toast('Enregistré');setTimeout(()=>{if(S.tab==='skills')renderSkills()},400)});
  $$('[data-cdel]').forEach(b=>b.onclick=()=>{del('competences',b.dataset.cdel);toast('Supprimé. Ctrl+Z pour annuler')});
  $('#skForm').onsubmit=e=>{e.preventDefault();const f=e.target,id=slug(nm)+'__'+Date.now().toString(36);put('competences',id,{id,person:nm,type:f.type.value,num:f.num.value.trim(),obtained:f.obtained.value,expiry:f.expiry.value,note:f.note.value.trim(),created:new Date().toISOString()});toast('Ajouté, planning recalculé')};
  $$('[data-tdel]').forEach(b=>b.onclick=()=>{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer';setTimeout(()=>{b.dataset.c='';b.textContent='Supprimer'},4000);return}
    const id=b.dataset.tdel;put('skilltypes',id,{id,removed:true});toast('Type supprimé. Ctrl+Z pour annuler')});
  $$('[data-tedit]').forEach(b=>b.onclick=()=>{const t=T.find(x=>x.id===b.dataset.tedit),f=$('#tyForm');S.tyEdit=t.id;f.label.value=t.label;f.kind.value=t.kind||'permis';f.querySelectorAll('[name=acts]').forEach(i=>i.checked=(t.acts||[]).includes(i.value));f.nacelle.checked=!!t.nacelle;$('#tyTitle').textContent='Modifier : '+t.label;$('#tySave').textContent='Enregistrer';$('#tyCancel').hidden=false;f.scrollIntoView({behavior:'smooth',block:'center'})});
  $('#tyCancel').onclick=()=>{S.tyEdit=null;renderSkills()};
  $('#tyForm').onsubmit=e=>{e.preventDefault();const f=e.target,label=f.label.value.trim();if(!label)return;const id=S.tyEdit||('t-'+slug(label)+'-'+Date.now().toString(36).slice(-3));
    put('skilltypes',id,{id,label,kind:f.kind.value,acts:[...f.querySelectorAll('[name=acts]:checked')].map(i=>i.value),nacelle:f.nacelle.checked});S.tyEdit=null;toast(S.tyEdit?'Type modifié':'Type ajouté, planning recalculé')};
}
$('#skQ').addEventListener('input',()=>renderSkills());
function renderSupp(){
  const f=$('#spForm'),C=ensureCalc();const cl=[...new Set(D.sites.map(x=>x.client))].sort((a,b)=>a.localeCompare(b,'fr'));
  const curC=f.client.value||cl[0];
  f.client.innerHTML=cl.map(c=>{const m=(ST.clients[slug(c)]||{}).mode;return`<option ${c===curC?'selected':''} value="${esc(c)}">${esc(c)}${m==='prestation'?' · forfait':m==='mensuel'?' · mensualités':''}</option>`}).join('');
  const fillSites=()=>{const cur=f.pt.value;f.pt.innerHTML=D.sites.filter(x=>x.client===f.client.value).map(x=>`<option value="${x.pt}" ${String(x.pt)===cur?'selected':''}>${esc(x.site)}</option>`).join('');showInfo()};
  const showInfo=()=>{const pt=+f.pt.value;const ex=allowedDays({pt,supp:true,act:''});const i=pt?infoOf(pt):{};$('#spInfo').textContent=ex?'Jours prévus pour les travaux supplémentaires : '+[...ex].sort().map(x=>JL[x]).join(' ')+'.':'Aucune restriction de jours pour ce client.'};
  fillSites();f.client.onchange=fillSites;f.pt.onchange=showInfo;
  const flt=$('#spF').value,L=Object.values(ST.supp).filter(x=>x&&x.id).filter(x=>flt==='all'||(flt==='done'?x.statut==='réalisé':x.statut!=='réalisé'&&x.statut!=='annulé')).sort((a,b)=>(a.d1||'').localeCompare(b.d1||''));
  $('#spList').innerHTML=L.length?L.map(x=>{const r=C.res.get('s'+x.id),days=r?r.days.map(e=>dlab(e.d)+' '+(e.team||[]).join(' + ')).join(' ; '):'';
    const st=x.statut==='réalisé'?'Réalisé le '+dlab(x.dateReal||x.d2||x.d1):x.statut==='annulé'?'Annulé':r?(r.status+(days?' : '+days:'')):'À planifier';
    const site=(SITES.get(+x.pt)||{}).site||x.site||'';
    return`<div class="card" style="margin-bottom:10px"><div class="bar" style="gap:8px"><div class="grow"><b>${esc(x.client)}</b> · ${esc(site)}<br>${esc(x.label)}<div class="small muted">Du ${dlab(x.d1)} au ${dlab(x.d2||add(x.d1,6))} · ${fh(+x.h||0)}${x.prix!=null&&x.prix!==''?' · '+eur(x.prix):''}${x.team&&x.team!=='auto'?' · équipe de '+esc(x.team):''}${x.note?' · '+esc(x.note):''}</div><div class="small" style="margin-top:4px"><span class="pill ${x.statut==='réalisé'?'ok':'w'}">${esc(st)}</span>${r&&r.horsJours?' <span class="pill w">hors des jours prévus</span>':''}</div></div>
     <div style="display:flex;gap:6px;flex-wrap:wrap">${x.statut==='réalisé'?`<button class="sm ghost" data-sp-undo="${esc(x.id)}">Remettre à faire</button>`:`<button class="sm" data-sp-done="${esc(x.id)}">Réalisé</button><button class="sm ghost" data-sp-edit="${esc(x.id)}">Modifier</button>`}<button class="sm ghost" data-sp-del="${esc(x.id)}">Supprimer</button></div></div></div>`}).join(''):'<p class="muted">Aucune demande.</p>';
  $$('[data-sp-done]').forEach(b=>b.onclick=()=>{const x=ST.supp[b.dataset.spDone],r=ensureCalc().res.get('s'+x.id);put('supp',x.id,{...x,statut:'réalisé',dateReal:(r&&r.days[0]&&r.days[0].d)||today});toast('Marqué réalisé')});
  $$('[data-sp-undo]').forEach(b=>b.onclick=()=>{const x=ST.supp[b.dataset.spUndo];put('supp',x.id,{...x,statut:'à planifier'})});
  $$('[data-sp-del]').forEach(b=>b.onclick=()=>{del('supp',b.dataset.spDel);toast('Supprimé. Ctrl+Z pour annuler')});
  $$('[data-sp-edit]').forEach(b=>b.onclick=()=>{const x=ST.supp[b.dataset.spEdit];S.spEdit=x.id;f.client.value=x.client;fillSites();f.pt.value=String(x.pt);f.label.value=x.label||'';f.d1.value=x.d1||'';f.d2.value=x.d2||'';f.h.value=x.h??'';f.team.value=x.team||'auto';f.prix.value=x.prix??'';f.note.value=x.note||'';$('#spTitle').textContent='Modifier la demande';$('#spSave').textContent='Enregistrer';$('#spCancel').hidden=false;showInfo();window.scrollTo({top:0})});
}
$('#spF').addEventListener('change',()=>renderSupp());
$('#spCancel').onclick=()=>{S.spEdit=null;$('#spForm').reset();$('#spTitle').textContent='Nouvelle demande';$('#spSave').textContent='Ajouter la demande';$('#spCancel').hidden=true;renderSupp()};
$('#spForm').onsubmit=async e=>{e.preventDefault();const f=e.target,id=S.spEdit||('s'+Date.now().toString(36));const old=ST.supp[id]||{};
  await put('supp',id,{...old,id,client:f.client.value,pt:+f.pt.value,site:(SITES.get(+f.pt.value)||{}).site||'',label:f.label.value.trim(),d1:f.d1.value,d2:f.d2.value||'',h:+f.h.value||0,team:f.team.value,prix:f.prix.value===''?null:+f.prix.value,note:f.note.value.trim(),statut:old.statut||'à planifier',created:old.created||new Date().toISOString()});
  S.spEdit=null;f.reset();$('#spTitle').textContent='Nouvelle demande';$('#spSave').textContent='Ajouter la demande';$('#spCancel').hidden=true;toast('Demande ajoutée et planifiée')};
function renderClients(){
  const q=($('#cliQ').value||'').toLowerCase(),f=$('#cliF').value;
  const all=[...new Set(D.sites.map(x=>x.client))].sort((a,b)=>a.localeCompare(b,'fr'));
  const I=c=>clientInfo(c);
  const has=c=>{const i=I(c);return i.arr||i.badge==='oui'||i.permis==='oui'||+i.noticeDays>0||(i.days&&i.days.length)||contactsOf(i).length||i.acces||i.consignes};
  const list=all.filter(c=>(!q||c.toLowerCase().includes(q))&&(!f||(f==='badge'&&I(c).badge==='oui')||(f==='notice'&&+I(c).noticeDays>0)||(f==='arr'&&I(c).arr)||(f==='none'&&!has(c))));
  if(!S.cliSel||!all.includes(S.cliSel))S.cliSel=list[0]||all[0];
  $('#cliList').innerHTML=list.slice(0,300).map(c=>{const i=I(c);return`<button class="cliS" data-c="${esc(c)}" ${c===S.cliSel?'aria-current="true"':''}><b>${esc(c)}</b><span class="small muted">${[i.numero?'N° '+i.numero:'',i.arr?'Arrivée '+i.arr:'',i.days&&i.days.length?i.days.map(x=>JL[x]).join(' '):'',i.badge==='oui'?'Badge':'',i.permis==='oui'?'Permis':'',+i.noticeDays>0?'Prévenir '+i.noticeDays+' j':''].filter(Boolean).join(' · ')||'Aucune consigne'}</span></button>`}).join('')||'<p class="muted small">Aucun client.</p>';
  const c=S.cliSel;if(!c){$('#cliBody').innerHTML='';return}
  const i=I(c),sites=D.sites.filter(x=>x.client===c);
  $('#cliBody').innerHTML=`<form class="card f" id="cliForm" autocomplete="off"><h2 style="margin:0">${esc(c)}</h2>
   <div class="two"><label>Numéro de client<input name="numero" value="${esc(i.numero||'')}" placeholder="Ex. 31157"></label><label>Adresse du client (facturation)<input name="adrFact" value="${esc(i.adrFact||'')}"></label></div>
   <div class="two"><label>Heure d’arrivée sur site<input type="time" name="arr" value="${esc(i.arr||'')}"><span class="small muted">Vide = ${esc(PR().start)} (règle générale)</span></label>
   <label>Badge nécessaire<select name="badge"><option value="">Non précisé</option><option value="non" ${i.badge==='non'?'selected':''}>Non</option><option value="oui" ${i.badge==='oui'?'selected':''}>Oui</option></select></label></div>
   <label>Badge : où et comment l’obtenir<input name="badgeNote" value="${esc(i.badgeNote||'')}" placeholder="Ex. à l’accueil, pièce d’identité, demandé la veille"></label>
   <div class="two"><label>Prévenir à l’avance (jours)<input type="number" name="noticeDays" min="0" step="1" value="${esc(i.noticeDays||'')}" placeholder="0 = pas de préavis"></label>
   <label>Type de jours<select name="noticeType"><option value="ouv" ${i.noticeType!=='cal'?'selected':''}>Jours ouvrables</option><option value="cal" ${i.noticeType==='cal'?'selected':''}>Jours calendrier</option></select></label></div>
   <label>Prévenir qui, et comment<input name="noticeWho" value="${esc(i.noticeWho||'')}" placeholder="Ex. facility manager, par mail"></label>
   <div class="two"><label>Permis de travail<select name="permis"><option value="">Non précisé</option><option value="non" ${i.permis==='non'?'selected':''}>Non</option><option value="oui" ${i.permis==='oui'?'selected':''}>Oui, requis</option></select></label><label>Permis : à qui le demander<input name="permisNote" value="${esc(i.permisNote||'')}" placeholder="Ex. responsable du bâtiment, 48 h avant"></label></div>
   <div><div class="small" style="font-weight:600;margin:4px 0">Jours du contrat d’entretien (vide = tous les jours)</div>${daysBox('day',(i.days||[]))}</div>
   <div><div class="small" style="font-weight:600;margin:4px 0">Jours pour les travaux supplémentaires (vide = les jours qui restent)</div>${daysBox('sday',(i.suppDays||[]))}</div>
   <div><div class="small" style="font-weight:600;margin:4px 0">Compétences ou permis exigés des ouvriers sur ce client</div><div class="chips">${skillTypes().map(t=>`<label><input type="checkbox" name="req" value="${esc(t.id)}" ${(i.reqSkills||[]).includes(t.id)?'checked':''}>${esc(t.label)}</label>`).join('')}</div></div>
   ${contactsBox('c',contactsOf(i))}
   <label>Accès, parking, clés<textarea name="acces" rows="2">${esc(i.acces||'')}</textarea></label>
   <label>Consignes (sécurité, équipement, déchets…)<textarea name="consignes" rows="3">${esc(i.consignes||'')}</textarea></label>
   <p class="small muted" style="margin:0">Enregistré automatiquement. Ctrl+Z annule la dernière modification.</p></form>
   <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Particularités par site</h3><p class="small muted" style="margin:0 0 8px">Remplacent les consignes du client pour ce site seulement.</p>
   ${sites.map(x=>{const o=((ST.besoins['pt-'+x.pt]||{}).info)||{};return`<div style="border-top:1px solid var(--line);padding:8px 0"><b class="small">${o.lettre?`<span class="pill">${esc(o.lettre)}</span> `:''}${esc(x.site)}</b><div class="two" style="margin-top:4px"><label class="small">N° client du chantier<input data-sp="${x.pt}" data-k="numero" value="${esc(o.numero||'')}"></label><label class="small">Lettre du chantier<input data-sp="${x.pt}" data-k="lettre" maxlength="3" value="${esc(o.lettre||'')}"></label></div><label class="small">Nom du chantier (dans le logiciel)<input data-sp="${x.pt}" data-k="chantierNom" value="${esc(o.chantierNom||'')}"></label><div class="two" style="margin-top:4px"><label class="small">Arrivée<input type="time" data-sp="${x.pt}" data-k="arr" value="${esc(o.arr||'')}"></label><label class="small">Badge<select data-sp="${x.pt}" data-k="badge"><option value="">Comme le client</option><option value="non" ${o.badge==='non'?'selected':''}>Non</option><option value="oui" ${o.badge==='oui'?'selected':''}>Oui</option></select></label></div>
   <div class="two"><label class="small">Permis de travail<select data-sp="${x.pt}" data-k="permis"><option value="">Comme le client</option><option value="non" ${o.permis==='non'?'selected':''}>Non</option><option value="oui" ${o.permis==='oui'?'selected':''}>Oui, requis</option></select></label><label class="small">Permis : précision<input data-sp="${x.pt}" data-k="permisNote" value="${esc(o.permisNote||'')}"></label></div>
   <div class="small" style="margin:4px 0 2px">Jours du contrat pour ce site (vide = comme le client)</div><div class="chips" data-sd="${x.pt}">${JL.map((l,i)=>`<label><input type="checkbox" value="${i}" ${(o.days||[]).includes(i)?'checked':''}>${l}</label>`).join('')}</div>
   <label class="small">Notes pour ce site<input data-sp="${x.pt}" data-k="notes" value="${esc(o.notes||'')}"></label>${contactsBox(x.pt,Array.isArray(o.contacts)?o.contacts:[])}</div>`}).join('')}</div>`;
  $$('.cliS').forEach(b=>b.onclick=()=>{S.cliSel=b.dataset.c;renderClients()});
  $('#cliForm').onchange=()=>{const f=$('#cliForm'),g=n=>f[n].value.trim(),info={numero:g('numero'),adrFact:g('adrFact'),arr:g('arr'),badge:f.badge.value,badgeNote:g('badgeNote'),noticeDays:+g('noticeDays')||0,noticeType:f.noticeType.value,noticeWho:g('noticeWho'),permis:f.permis.value,permisNote:g('permisNote'),days:[...f.querySelectorAll('[name=day]:checked')].map(x=>+x.value),suppDays:[...f.querySelectorAll('[name=sday]:checked')].map(x=>+x.value),reqSkills:[...f.querySelectorAll('[name=req]:checked')].map(x=>x.value),acces:g('acces'),consignes:g('consignes')};
    const cur=ST.clients[slug(c)]||{};put('clients',slug(c),{...cur,client:c,info:{...(cur.info||{}),...info},updated:new Date().toISOString()});toast('Consignes enregistrées')};
  bindContacts($('#cliBody'));
  $$('[data-sd]').forEach(box=>box.onchange=()=>{const pt=box.dataset.sd,k='pt-'+pt,b=ST.besoins[k]||{};put('besoins',k,{...b,info:{...(b.info||{}),days:[...box.querySelectorAll('input:checked')].map(x=>+x.value)}});toast('Jours enregistrés')});
  $$('[data-sp]').forEach(el=>el.onchange=()=>{const pt=el.dataset.sp,k='pt-'+pt,b=ST.besoins[k]||{},o={...(b.info||{}),[el.dataset.k]:el.value.trim()};put('besoins',k,{...b,info:o});toast('Particularité enregistrée')});
}
$('#cliQ').addEventListener('input',()=>renderClients());$('#cliF').addEventListener('change',()=>renderClients());
function renderSynthese(){
  const C=ensureCalc(),Y=+today.slice(0,4);
  const unpl=[...C.res.entries()].filter(([n,r])=>r.status==='Non planifié'||r.status==='Partiel').map(([n])=>P.get(n)).filter(Boolean);
  let dTot=0,dInc=0,hTot=0;C.cal.forEach(m=>m.forEach((c,d)=>{if(c.items.length){dTot++;hTot+=c.work;if(c.work+(C.pr.inclTrav?c.trav:0)<C.minD(d)-0.01)dInc++}}));
  const incAll=[];C.cal.forEach((m,n)=>m.forEach((c,d)=>{if(d>=today&&c.items.length){const l=c.work+(C.pr.inclTrav?c.trav:0);if(l<C.minD(d)-0.01)incAll.push({n,d,miss:C.capD(d)-l})}}));
  incAll.sort((a,b)=>a.d.localeCompare(b.d)||a.n.localeCompare(b.n));const incs=incAll.slice(0,10),nInc=incAll.length;
  let nF=0,nM=0,nN=0;const cl=new Map();D.sites.filter(x=>marcheActs(x.pt).length).forEach(x=>cl.set(x.client,1));cl.forEach((v,c)=>{const m=cliDoc(c).mode;m==='mensuel'?nM++:m==='prestation'?nF++:nN++});
  let q=0,dn=0;D.sites.forEach(x=>{if(!marcheActs(x.pt).length)return;marcheRows(x.pt,Y).forEach(r=>{q+=r.qtt;dn+=r.done})});
  const next=Object.values(ST.conges).flatMap(c=>(c.periods||[]).map(x=>({p:c.person,...x}))).filter(x=>x.d2>=today).sort((a,b)=>a.d1.localeCompare(b.d1)).slice(0,6);
  $('#synBody').innerHTML=`<div class="kpis">
   <div class="kpi"><div class="num">${fh(hTot)}</div><span>heures de travail planifiées (planning calculé)</span></div>
   <div class="kpi ${dInc?'w':''}"><div class="num">${dInc} / ${dTot}</div><span>journées de moins de ${C.MIN} h</span></div>
   <div class="kpi ${unpl.length?'w':''}"><div class="num">${unpl.length}</div><span>passages non ou partiellement planifiés</span></div>
   <div class="kpi"><div class="num">${dn} / ${q}</div><span>prestations ${Y} réalisées / au marché</span></div>
   <div class="kpi"><div class="num">${C.virt.length}</div><span>saisonniers à recruter</span></div></div>
  <div class="syn">
   <div class="card"><h3 style="margin-top:0">Facturation des clients</h3><p style="margin:4px 0">${nF} au forfait · ${nM} en mensualités · ${nN} à définir</p><a href="#marche">Définir dans Marché &amp; prestations</a></div>
   <div class="card"><h3 style="margin-top:0">Prochaines absences</h3>${next.length?next.map(x=>`<div>${esc(x.p)} · ${dlab(x.d1)} → ${dlab(x.d2)} <span class="muted">${esc(x.type||'')}</span></div>`).join(''):'<span class="muted">Aucune absence saisie à venir.</span>'}</div>
   <div class="card"><h3 style="margin-top:0">Chômage économique</h3>${(()=>{const m0=today.slice(0,7),m1=add(m0+'-01',32).slice(0,7);const cnt=(m)=>{let ob=0,ok=0;PEOPLE.forEach(p=>{const e=CE.get(p.name);if(!e)return;e.prot.forEach(d=>{if(d.startsWith(m)&&d>=today&&dow(d)<5&&!D.feries[d]&&!congeBase(p.name).has(d)&&inContract(p,d)){const c=ensureCalc().cal.get(p.name).get(d);if(!c||!c.items.length)ob++}});e.ok.forEach(d=>{if(d.startsWith(m)&&dow(d)<5&&!D.feries[d]&&inContract(p,d))ok++})});return{ob,ok}};const a=cnt(m0),b=cnt(m1),np=ceProposals().filter(x=>x.mon.slice(0,7)<=m1).length;return`<div class="small" style="margin:4px 0">${MOISL[+m0.slice(5)-1]} : <b>${a.ob}</b> jour(s) de semaine obligatoire encore sans chantier, <b>${a.ok}</b> chômage(s) accepté(s)</div><div class="small" style="margin:4px 0">${MOISL[+m1.slice(5)-1]} : <b>${b.ob}</b> jour(s) de semaine obligatoire sans chantier, <b>${b.ok}</b> accepté(s)</div><div class="small" style="margin:4px 0"><b>${np}</b> proposition(s) à examiner d’ici fin ${MOISL[+m1.slice(5)-1].toLowerCase()}</div><div style="margin-top:6px"><a href="#chomeco">Gérer le chômage économique</a></div>`})()}</div>
   <div class="card"><h3 style="margin-top:0">Permis et compétences à renouveler</h3>${(()=>{const l=Object.values(ST.competences).filter(c=>c&&c.expiry&&PEOPLE.some(p=>p.name===c.person)&&expState(c)).sort((a,b)=>a.expiry.localeCompare(b.expiry));return l.length?l.slice(0,10).map(c=>`<div class="small" style="margin:4px 0"><b>${esc(c.person)}</b> · ${esc(typeLabel(c.type))} · <span style="${expState(c)==='exp'?'color:var(--warn);font-weight:600':''}">${expState(c)==='exp'?'expiré le ':'expire le '}${dlabY(c.expiry)}</span></div>`).join('')+(l.length>10?`<div class="muted small">+ ${l.length-10} autres</div>`:''):'<span class="muted">Rien à renouveler dans les 60 prochains jours.</span>'})()}<div style="margin-top:6px"><a href="#skills">Gérer les compétences et permis</a></div></div>
   <div class="card"><h3 style="margin-top:0">Clients à prévenir</h3>${(()=>{const l=noticeList(today,add(today,60)).filter(g=>!g.done&&g.warnBy<=add(today,14)).slice(0,10);return l.length?noticeHTML(l):'<span class="muted">Personne à prévenir dans les 14 prochains jours.</span>'})()}</div>
   <div class="card"><h3 style="margin-top:0">Journées incomplètes à traiter</h3>${incs.length?incs.map(x=>`<div><button class="sm ghost" data-goday="${x.d}" data-p="${esc(x.n)}" style="margin:2px 0">${esc(x.n)} · ${dlab(x.d)} · manque ${fh(x.miss)}</button></div>`).join('')+`<div class="muted small">${nInc} journées au total à partir d’aujourd’hui</div>`:'<span class="muted">Aucune journée incomplète à venir.</span>'}</div>
   <div class="card"><h3 style="margin-top:0">À vérifier</h3>${unpl.slice(0,8).map(p=>`<div>${esc(p.client)} · ${esc(p.act)} <span class="muted">${esc(C.res.get(p.n).status)}</span></div>`).join('')||'<span class="muted">Tous les passages sont planifiés.</span>'}${unpl.length>8?`<div class="muted">+ ${unpl.length-8} autres</div>`:''}</div>
  </div>`;
  bindNotice($('#synBody'));
  $$('#synBody [data-goday]').forEach(el=>el.onclick=()=>{S.person=el.dataset.p;S.view='day';setDay(el.dataset.goday);location.hash='planning';renderNow()});
}
