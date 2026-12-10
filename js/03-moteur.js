// ---------- localisation & trajets ----------
const BXL=cp=>cp>=1000&&cp<=1210;
function geoCp(cp,zone){const g=D.geo[String(parseInt(cp,10))];return g?{lat:g[0],lon:g[1],cp:parseInt(cp,10)}:{lat:(D.zoneGeo[zone]||D.zoneGeo['À définir'])[0],lon:(D.zoneGeo[zone]||D.zoneGeo['À définir'])[1],cp:null,approx:true}}
const SLOC=new Map();
function siteLoc(pt){
  const b=ST.besoins['pt-'+pt],s=SITES.get(pt)||{};
  let cp=(b&&b.cp)||s.cp;
  if(!cp){const o=D.sites.find(x=>x.client===s.client&&x.cp);cp=o&&o.cp}
  const base=geoCp(cp,s.zone);
  if(b&&b.geo&&isFinite(b.geo.lat))return{...base,lat:+b.geo.lat,lon:+b.geo.lon,exact:true,approx:false,key:'pt'+pt};
  return{...base,key:'pt'+pt};
}
const ponctLoc=c=>{const g=geoCp(c.cp,c.zone);return c.geo&&isFinite(c.geo.lat)?{...g,lat:+c.geo.lat,lon:+c.geo.lon,exact:true,approx:false,key:'c'+c.id}:{...g,key:'c'+c.id}};
// calage saisonnier : chaque prestation de l'an dernier fixe la fenêtre du passage le plus proche, à la même date cette année
function alignSeason(arr,pt,act){
  const prev=Object.values(ST.prestations).filter(x=>x.pt===pt&&x.act===act&&String(x.date||'').startsWith(String(PLANYEAR-1))).map(x=>x.date).sort();
  if(!prev.length)return arr;
  const tol=Math.max(0,+PR().calTol||10),used=new Set(),res=arr.slice(),y0=PLANYEAR+'-01-04',y1=PLANYEAR+'-12-31';
  const mid=p=>add(p.f1,Math.round((P0(p.f2)-P0(p.f1))/864e5/2));
  prev.forEach(dp=>{const d=iso(P0(String(PLANYEAR)+dp.slice(4)));let bi=-1,bd=1e15;
    res.forEach((p,i)=>{if(p.hors||used.has(i))return;const dd=Math.abs(P0(mid(p))-P0(d));if(dd<bd){bd=dd;bi=i}});
    if(bi<0)return;used.add(bi);let f1=add(d,-tol),f2=add(d,tol);if(f1<y0)f1=y0;if(f2>y1)f2=y1;res[bi]={...res[bi],f1,f2,cale:dp}});
  return res;
}
// passages effectifs : classeur + fin d'année, corrigés par le suivi du marché (quantités, heures, postes ajoutés)
function effPassages(){
  const out=[],byKey=new Map();
  const cur=new Map();
  const M=MODE(),vide=M.base==='vide',incl=new Set((M.incl||[]).map(Number)),okPt=pt=>!vide||incl.has(+pt)||!!ST.sitesAdd['pt'+pt];
  BASEPASS.filter(p=>okPt(p.pt)).forEach(p=>{if(p.year!==PLANYEAR){const k=p.pt+'|'+p.act;(cur.get(k)||cur.set(k,[]).get(k)).push(p);return}const k=p.pt+'|'+p.act;(byKey.get(k)||byKey.set(k,[]).get(k)).push(p)});
  // année en cours : les prestations déjà saisies réduisent les passages de fin d'année encore à faire
  cur.forEach((l,k)=>{const[pt,act]=[+k.split('|')[0],k.split('|').slice(1).join('|')];const y=l[0].year;const st=SITES.get(pt)||{acts:{}};
    const o=(ST.marche['pt-'+pt]||{}).postes?.[act]||{};const q=o.qtt!=null?+o.qtt:(st.acts[act]?+st.acts[act][0]:null);
    const done=M.ignoreDone?0:Object.values(ST.prestations).filter(x=>x.pt===pt&&x.act===act&&String(x.date||'').startsWith(String(y))).length;
    l.sort((a,b)=>a.f1.localeCompare(b.f1));const keep=q==null?l.length-Math.min(done,l.length):Math.max(0,Math.min(l.length,q-done));
    l.forEach((p,i)=>out.push(i<keep?p:{...p,hors:true,horsMotif:'Déjà réalisé ('+y+')'}))});
  const extra=(pt,act,i,q,ht,l,o0)=>{const st=SITES.get(pt)||{};let a=PLANYEAR+'-04-01',b=PLANYEAR+'-10-31';
    if(o0&&o0.m1&&o0.m2){const pad=n=>String(n).padStart(2,'0');a=PLANYEAR+'-'+pad(o0.m1)+'-01';b=iso(new Date(Date.UTC(PLANYEAR,+o0.m2,0)))}
    if(l.length){a=l.reduce((m,p)=>p.f1<m?p.f1:m,'9');b=l.reduce((m,p)=>p.f2>m?p.f2:m,'0')}
    const j=i-l.length,m=q-l.length,span=(P0(b)-P0(a))/864e5,c=add(a,Math.round(span*(j+0.5)/m));
    let f1=add(c,-10),f2=add(c,10);if(f1<a)f1=a;if(f2>b)f2=b;
    return{n:'x'+pt+'_'+slug(act)+'_'+i,pt,client:st.client,site:st.site,zone:st.zone,act,passage:(i+1)+'/'+q,hTh:+ht||0,f1,f2,year:PLANYEAR,ajout:true}};
  byKey.forEach((l,k)=>{const[pt,act]=[+k.split('|')[0],k.split('|').slice(1).join('|')];const o=(ST.marche['pt-'+pt]||{}).postes?.[act];
    l.sort((a,b)=>a.f1.localeCompare(b.f1)||String(a.n).localeCompare(String(b.n)));
    const q=o&&o.qtt!=null?+o.qtt:l.length,ht=o&&o.ht!=null&&o.ht!==''?+o.ht:null;
    const arr=l.map((p,i)=>i<q?(ht!=null?{...p,hTh:ht}:p):{...p,hors:true});
    for(let i=l.length;i<q;i++)arr.push(extra(pt,act,i,q,ht!=null?ht:(l[0]?l[0].hTh:0),l));
    alignSeason(arr,pt,act).forEach(p=>out.push(p))});
  Object.values(ST.marche).forEach(m=>Object.entries(m.postes||{}).forEach(([act,o])=>{if(!okPt(m.pt)||byKey.has(m.pt+'|'+act)||o.removed)return;const arr=[];for(let i=0;i<(+o.qtt||0);i++)arr.push(extra(m.pt,act,i,+o.qtt,o.ht,[],o));alignSeason(arr,m.pt,act).forEach(p=>out.push(p))}));
  Object.values(ST.supp||{}).forEach(x=>{if(!x||!x.id||x.statut==='réalisé'||x.statut==='annulé'||!x.d1)return;const st=SITES.get(+x.pt)||{};
    out.push({n:'s'+x.id,pt:+x.pt,client:st.client||x.client,site:st.site||x.site,zone:st.zone,act:'Supplément · '+(x.label||'travaux'),passage:'Supplément',hTh:+x.h||0,f1:x.d1,f2:x.d2||add(x.d1,6),year:PLANYEAR,ajout:true,supp:true,suppTeam:x.team&&x.team!=='auto'?x.team:null})});
  return REMC.size?out.filter(p=>{const st=SITES.get(p.pt);return!(st&&REMC.has(st.client))}):out;
}
function km(a,b){const R=6371,t=Math.PI/180,dl=(b.lat-a.lat)*t,dn=(b.lon-a.lon)*t;const x=Math.sin(dl/2)**2+Math.cos(a.lat*t)*Math.cos(b.lat*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
let PRc=DEF;
function trav(a,b){
  if(a.key===b.key)return 0;
  if(a.cp&&a.cp===b.cp&&!(a.exact&&b.exact))return PRc.same/60;
  const k=km(a,b)*PRc.detour;const v=(BXL(a.cp)&&BXL(b.cp))?PRc.vBxl:PRc.vRoute;
  return k/v+PRc.hop/60;
}
const roadKm=(a,b)=>a.key===b.key?0:a.cp&&a.cp===b.cp?2:km(a,b)*PRc.detour;

// ---------- congés ----------
function congeBase(name){
  const r=ST.conges[slug(name)];
  if(r&&r.periods)return new Set(r.periods.flatMap(p=>allDays(p.d1,p.d2)));
  return new Set(D.congesPrevus[name]||[]);
}
function congeDays(name){
  if(!CE.size&&PEOPLE.length)buildCE();
  let s=CGC.get(name);if(s)return s;
  s=congeBase(name);const e=CE.get(name);if(e)e.ok.forEach(d=>s.add(d))
  CGC.set(name,s);return s}
// ---------- chômage économique : semaines obligatoires par couleur + propositions ----------
const SEED_CE={'Sebastien Cappiau':'B','Ali Cesur':'J','Olivier Charlier':'B','Jean-Philippe Colson':'B','Jean-Pierre Corthouts':'B','Arnaud De Potter':'J','André Mossay':'R','Agostino Quarta':'J','Christian Schmitz':'J','Guillaume Jacqmin':'J','Antonio Sosa':'B','Thierry Spits':'B','Pierre Wollseifein':'R','Besarion Gelenidze':'J','Julien Sibille':'R','Pierre Schroeders':'J','Erik Custermans':'B','Kesters Serge':'B','Wim Jansen':'B'};
const CE_COL={J:{n:'Jaune',c:'#f2d230',ink:'#4a3d00'},R:{n:'Rose',c:'#f08fc9',ink:'#5c1840'},B:{n:'Bleue',c:'#4cb8ee',ink:'#04364f'}};
const CE_CYCLE=['J','R','B','',''],CE_REF='2026-01-19';
/* Calendriers officiels « 2026 - semaine obligatoire » et « 2027 - semaine obligatoire » (lundi de la semaine : J jaune, R rose, B bleue, vide : aucune) et listes de couleurs « Espaces verts » (EV) et « Balayage » (BAL). Les numéros nationaux ne sont pas repris. */
const CE_OFF={"2025-12-29":"B","2026-01-05":"","2026-01-12":"","2026-01-19":"J","2026-01-26":"R","2026-02-02":"B","2026-02-09":"","2026-02-16":"","2026-02-23":"J","2026-03-02":"R","2026-03-09":"B","2026-03-16":"","2026-03-23":"","2026-03-30":"J","2026-04-06":"R","2026-04-13":"B","2026-04-20":"","2026-04-27":"","2026-05-04":"J","2026-05-11":"R","2026-05-18":"B","2026-05-25":"","2026-06-01":"","2026-06-08":"J","2026-06-15":"R","2026-06-22":"B","2026-06-29":"","2026-07-06":"","2026-07-13":"J","2026-07-20":"R","2026-07-27":"B","2026-08-03":"","2026-08-10":"","2026-08-17":"J","2026-08-24":"R","2026-08-31":"B","2026-09-07":"","2026-09-14":"","2026-09-21":"J","2026-09-28":"R","2026-10-05":"B","2026-10-12":"","2026-10-19":"","2026-10-26":"J","2026-11-02":"R","2026-11-09":"B","2026-11-16":"","2026-11-23":"","2026-11-30":"J","2026-12-07":"R","2026-12-14":"B","2026-12-21":"","2026-12-28":"","2027-01-04":"J","2027-01-11":"R","2027-01-18":"B","2027-01-25":"","2027-02-01":"","2027-02-08":"J","2027-02-15":"R","2027-02-22":"B","2027-03-01":"","2027-03-08":"","2027-03-15":"J","2027-03-22":"R","2027-03-29":"B","2027-04-05":"","2027-04-12":"","2027-04-19":"J","2027-04-26":"R","2027-05-03":"B","2027-05-10":"","2027-05-17":"","2027-05-24":"J","2027-05-31":"R","2027-06-07":"B","2027-06-14":"","2027-06-21":"","2027-06-28":"J","2027-07-05":"R","2027-07-12":"B","2027-07-19":"","2027-07-26":"","2027-08-02":"J","2027-08-09":"R","2027-08-16":"B","2027-08-23":"","2027-08-30":"","2027-09-06":"J","2027-09-13":"R","2027-09-20":"B","2027-09-27":"","2027-10-04":"","2027-10-11":"J","2027-10-18":"R","2027-10-25":"B","2027-11-01":"","2027-11-08":"","2027-11-15":"J","2027-11-22":"R","2027-11-29":"B","2027-12-06":"","2027-12-13":"","2027-12-20":"J","2027-12-27":"R"};
const CE_LIST=[["AHMETI Binak","R","EV"],["CROES BERNARD","R","EV"],["CEULEMANS MAXENCE","R","EV"],["CUSSE Jérémy","R","EV"],["DE BERNARDI Ayrton","R","EV"],["GAERTNER Fabian","R","EV"],["ILLIA Kharchun","R","EV"],["KHAN YAYA","R","EV"],["LAMBORELLE Michael","R","EV"],["LEJEUNE Michael","R","EV"],["LERUTTE Mickaël","R","EV"],["LETROYE Dylan","R","EV"],["MAISSINHugo","R","EV"],["MICHAUX Pierre","R","EV"],["MOSSAY André","R","EV"],["NISSENNE Frédéric","R","EV"],["OCTAVE Patrice","R","EV"],["PERIN Tom","R","EV"],["PERRIN Michel","R","EV"],["PINNA David","R","EV"],["SGARLATA Solène","R","EV"],["SIBILLE Julien","R","EV"],["SNAUWAERT Louis","R","EV"],["UNGUREANU Ionut Mihai","R","EV"],["VAN DEN BERGH Julian","R","EV"],["VERLAINE FLORIAN","R","EV"],["WOLLSEIFEIN Pierre","R","EV"],["AL TAMEEMI","B","EV"],["AMORIM MOREIRA","B","EV"],["BAILLOT Corentin","B","EV"],["BION DOLILLO Salvatore","B","EV"],["BOVY Damien","B","EV"],["BRIALMONT Frédéric","B","EV"],["BRIJSSE SEBASTIEN","B","EV"],["BURLET GAEL","B","EV"],["CAPPIAU SEBASTIEN","B","EV"],["CASALICCHIO Giuseppe","B","EV"],["CATTELAIN VINCENT","B","EV"],["CHARLIER Olivier","B","EV"],["COLSON Jean-Philippe","B","EV"],["CORTHOUTS Jean-Pierre","B","EV"],["CUSTERMANS Erik","B","EV"],["CUSUMANO Angelo","B","EV"],["DE FRENZA Mattéo","B","EV"],["FONTAINE Frédéric","B","EV"],["GHISLOTTI Ugo","B","EV"],["GODIN Sébastien","B","EV"],["GRILLI Vicenzo","B","EV"],["HAJDARAJ UKA","B","EV"],["JANSSEN Win","B","EV"],["KESTERS SERGE","B","EV"],["LEJEUNE Damien","B","EV"],["LICHT Raphael","B","EV"],["LIEKENDAEL Laurent","B","EV"],["LOUIS Nathan","B","EV"],["LOOTS Koen","B","EV"],["MALPAS Christian","B","EV"],["MARIJSSE Romain","B","EV"],["MEAN Sébastien","B","EV"],["MESTRE Jonathan","B","EV"],["MICHEL jean","B","EV"],["MOSSAY René","B","EV"],["NEJMAOUI Karim","B","EV"],["SONNET Pierre","B","EV"],["SOSA Antonio","B","EV"],["SPITS Thierry","B","EV"],["TESFAWET kifle","B","EV"],["VAN MUYLDER DORIAN","B","EV"],["BERHIN Robin","B","EV"],["VANO Jaroslav","B","EV"],["WIAME Christopher","B","EV"],["BARBACH Jamel","B","EV"],["BENICHOU Hadrien","B","EV"],["BAH Boubacar","J","EV"],["BOUCHERIT Djaafar","J","EV"],["BINNEMANNS","J","EV"],["BIONDOLILLO Salvatore","J","EV"],["Binis Mehdi","J","EV"],["CARA Julien","J","EV"],["CESUR Ali","J","EV"],["CHERET Frédéric","J","EV"],["CRESP Benjamin","J","EV"],["DAFOUN Ali","J","EV"],["DECAMPS Bruno","J","EV"],["DEFRAINE Michel","J","EV"],["DE POTTER Arnaud","J","EV"],["DIGIOSIA Fabrizio","J","EV"],["DURIEUX Florian","J","EV"],["ELALAOUI ELADELLAOUI Mohamed","J","EV"],["FRANSOLET Denis","J","EV"],["GANCI Salvatore","J","EV"],["GELENIDZE Besarion","J","EV"],["GILMAN Bastien","J","EV"],["GERLIANI Tamazi","J","EV"],["GOFFIN Jean-Philippe","J","EV"],["HENNEN Loic","J","EV"],["JACQMIN GUILLAUME","J","EV"],["JORIS Dominique","J","EV"],["LEENAERTS Alexandre","J","EV"],["LEBGUIRET Samir","J","EV"],["LINOTTE Dylan","J","EV"],["LO PRESTI Hugo","J","EV"],["LORENZI Nikos","J","EV"],["MACHIROUX Geoffrey","J","EV"],["MARNETTE Eric","J","EV"],["MASLOWSKI Aymerick","J","EV"],["MASLOWSKI Roderik","J","EV"],["MEHAIA TAYEB","J","EV"],["MOULINAY Noam","J","EV"],["OUSSAR Mohamed","J","EV"],["QOQAICHE Adil","J","EV"],["QUARTA Agostino","J","EV"],["RETH Jonathan","J","EV"],["SCHMITZ Christian","J","EV"],["SCHROEDERS Pierre","J","EV"],["STRACQUADANIO Rosario","J","EV"],["TALBI Rachid","J","EV"],["TATSE Ghislain","J","EV"],["TOURE Sekou","J","EV"],["VANHOVE Pascal","J","EV"],["VELDEMAN Christopher","J","EV"],["COLLET Florian","R","BAL"],["JACOB Rudy","R","BAL"],["PLUMER Christian","R","BAL"],["RIGA OLIVIER","R","BAL"],["SWAELENS Fréderic","R","BAL"],["COVILLERS René","R","BAL"],["BIERNA Roger","B","BAL"],["CROIBIEN Claudy","B","BAL"],["KASIMOV Radik","B","BAL"],["MBAED Eyad","B","BAL"],["VERHAUWEN Thierry","B","BAL"],["BLAFFART Nico","J","BAL"],["BOUHLAL Abdelhakim","J","BAL"],["BOUNEKLA FREDERIC","J","BAL"],["GEORGES Dominique","J","BAL"],["GRENSON Michaël","J","BAL"],["MAROUF Samir","J","BAL"],["WEYKAMP xavier","J","BAL"]];
const ceNorm=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]+/g,' ').trim().split(' ').filter(Boolean).sort().join(' ');
const CE_ALIAS={'jansen wim':'janssen win'};
const CE_BY=new Map();CE_LIST.forEach(([n,c,dep])=>{const k=ceNorm(n);if(!CE_BY.has(k))CE_BY.set(k,{n,c,dep})});
const ceListOf=name=>{const k=ceNorm(name);return CE_BY.get(CE_ALIAS[k]||k)||null};
const ceDefColor=mon=>mon in CE_OFF?CE_OFF[mon]:CE_CYCLE[(((Math.round((P0(mon)-P0(CE_REF))/6048e5))%5)+5)%5];
const monOf=d=>add(d,-dow(d));
function ceWeekColor(mon){const o=ST.cesem[mon];if(o)return o.color||'';return ceDefColor(mon)}
const ceSet=()=>({on:true,m1:1,m2:12,...(ST.params.ce||{})});
const ceColorOf=name=>{const o=ST.cecolors[slug(name)];if(o)return o.color||'';return SEED_CE[name]||(ceListOf(name)||{}).c||''};
const ceEligible=p=>!p.virtual&&/^(CDI|Saisonnier)/i.test(p.contrat||'');
const ceChip=c=>c&&CE_COL[c]?`<span class="pill" style="background:${CE_COL[c].c};color:${CE_COL[c].ink}">${CE_COL[c].n}</span>`:'<span class="muted small">Aucune</span>';
let CE=new Map();
function buildCE(){const S0=ceSet(),m=new Map(),end='2028-01-03';
  PEOPLE.forEach(p=>{const ob=new Set(),ok=new Set(),prot=new Set();
    if(ceEligible(p)){
      const col=ceColorOf(p.name);
      if(S0.on&&col)for(let mon='2025-12-29';mon<=end;mon=add(mon,7))if(ceWeekColor(mon)===col)for(let i=0;i<5;i++){const d=add(mon,i),mo=+d.slice(5,7);if(mo>=S0.m1&&mo<=S0.m2)prot.add(d)}
      Object.values(ST.chomeco).forEach(x=>{if(x&&x.person===p.name&&x.status==='ok')(x.days||[]).forEach(d=>ok.add(d))})}
    m.set(p.name,{ob,ok,prot})});
  CE=m;CGC.clear()}
const ceKind=(name,d)=>{if(congeBase(name).has(d))return'';const e=CE.get(name);return e?(e.ok.has(d)?'ok':''):''};
const ceProt=(name,d)=>{const e=CE.get(name);return!!(e&&e.prot.has(d))};
const absLabel=(name,d)=>ceKind(name,d)?'Chômage économique':'Absent';

function ranges(dates){const s=[...dates].sort(),o=[];s.forEach(d=>{const l=o.at(-1);if(l&&(P0(d)-P0(l.d2))/864e5<=3)l.d2=d;else o.push({d1:d,d2:d})});return o}
function congeRecord(name){const r=ST.conges[slug(name)];if(r&&r.periods)return r;return{person:name,periods:ranges(D.congesPrevus[name]||[]).map(x=>({...x,type:'Congé',note:'Prévu dans le classeur'}))}}

// ---------- moteur de planification ----------
let CALC=null,CALCKEY='';
function calcKey(){return JSON.stringify([ST.params.mode||{},ST.params.jourfix||{},ST.cecolors,ST.cesem,ST.chomeco,ST.params.ce||{},ST.competences,ST.skilltypes,ST.supp,Object.values(ST.clients).map(c=>JSON.stringify([c.info&&c.info.days,c.info&&c.info.suppDays,c.mode])),Object.values(ST.besoins).map(b=>JSON.stringify([b.info&&b.info.days,b.info&&b.info.suppDays])),Object.values(ST.clients).map(c=>(c.info&&c.info.arr)||''),Object.values(ST.besoins).map(b=>(b.info&&b.info.arr)||''),removedClients(),ST.sitesAdd,ST.epingles,Object.values(ST.prestations).map(x=>x.pt+'|'+x.act+'|'+x.date),ST.marche,ST.realisations,ST.intemperies,ST.chantiers,ST.besoins,ST.conges,ST.params.general||{},ST.personnel,Object.values(ST.machines).filter(m=>isNacelle(m)||m.removed).map(m=>m.id)])}
const BXZ=new Set(['Bruxelles Sud + BW','Bruxelles Nord + Flandre','À définir','',undefined,null]);
const zoneOk=(a,b)=>a===b||(BXZ.has(a)&&BXZ.has(b));
// meilleure équipe de k : 1 fixe + saisonnier(s) de préférence, jamais uniquement des saisonniers si possible
function pickTeam(opts,k,req){
  if(opts.length<k)return null;
  if(k===1){let b=null;for(const o of opts){if(req&&!o.kn)continue;const c=o.c+(o.fixe?0:SOLO);if(!b||c<b.c)b={c,t:[o]}}return b}
  const by=a=>a.slice().sort((x,y)=>x.c-y.c);
  const top=[...new Set(by(opts.filter(o=>o.kn)).slice(0,5).concat(by(opts.filter(o=>o.fixe)).slice(0,6),by(opts.filter(o=>!o.fixe)).slice(0,4)))];
  let best=null;const arr=[];
  const rec=st=>{if(arr.length===k){if(req&&!arr.some(o=>o.kn))return;const nf=arr.filter(o=>o.fixe).length,ns=k-nf;const pen=nf===0?3:ns===0?1.2:0;const c=arr.reduce((a,o)=>a+o.c,0)+pen;if(!best||c<best.c)best={c,t:arr.slice()};return}
    for(let i=st;i<top.length;i++){arr.push(top[i]);rec(i+1);arr.pop()}};
  rec(0);return best;
}
function compute(){
  refreshPeople();buildCE();
  const pr=PR();PRc=pr;const CAP=+pr.cap||8,PCT=(+pr.pct||100)/100;
  const FRI=pr.friOn===false?CAP:Math.min(CAP,+pr.friH||4),capD=d=>dow(d)===4?FRI:CAP;
  const cal=new Map(),cg=new Map(),res=new Map(),virt=[];
  const pool=PEOPLE.slice();
  const addPerson=p=>{pool.push(p);cal.set(p.name,new Map());cg.set(p.name,congeDays(p.name))};
  PEOPLE.forEach(p=>{cal.set(p.name,new Map());cg.set(p.name,congeDays(p.name))});
  const cell=(n,d)=>{const m=cal.get(n);let c=m.get(d);if(!c){c={work:0,trav:0,stops:[],items:[]};m.set(d,c)}return c};
  P=new Map(effPassages().map(p=>[p.n,p]));
  const INT=new Set(Object.values(ST.intemperies).map(x=>x.date+'|'+x.zone));
  const intem=(z,d)=>INT.has(d+'|'+z)||INT.has(d+'|*');
  const FXJ=ST.params.jourfix||{},fx=(n,d)=>{const j=FXJ[d];return !!(j&&j.rows&&j.rows.some(r=>r.name===n))};
  const avail=(p,d)=>dow(d)<5&&!D.feries[d]&&inContract(p,d)&&!cg.get(p.name).has(d)&&!intem(p.zone,d)&&!fx(p.name,d);
  const ins=(c,loc)=>{if(!c.stops.length)return 0;let m=1e9;for(const s of c.stops){const t=trav(s,loc);if(t<m)m=t;if(!m)break}return m};
  const place=(name,d,loc,item)=>{const c=cell(name,d);if(!c.stops.some(s=>s.key===loc.key)){c.trav+=ins(c,loc);c.stops.push(loc)}c.work+=item.h;c.items.push(item)};
  const MACH=machines(),nac=new Set(MACH.filter(isNacelle).map(m=>m.id));
  // 1. chantiers ponctuels : réservés en priorité
  chantiers().forEach(c=>{if(c.statut==='Annulé')return;const loc=ponctLoc(c),lim=c.statut==='Réalisé'?(c.dateReal||String(c.updated||c.d2).slice(0,10)):null;
    cDays(c).forEach(d=>(c.ouvriers||[]).forEach(o=>{if(!cal.has(o)||(lim&&d>lim))return;place(o,d,loc,{k:'ponct',id:c.id,h:+c.h||0,team:c.ouvriers,loc})}))});
  // 2. passages récurrents
  let prefCache=new Map();
  const cands=s=>{if(prefCache.has(s.pt))return prefCache.get(s.pt);
    const jard=new Set(knowers(s.pt));const l=[];
    pool.forEach(p=>{let pen;
      if(jard.has(p.name))pen=0;else if(!zoneOk(p.zone,s.zone))return;
      else if(p.zone===s.zone||!s.zone||s.zone==='À définir')pen=(jard.size&&!s.ouvert?0.8:0.3)+(p.virtual?0.5:0);else pen=1.6+(p.virtual?0.5:0);
      l.push({p,pen})});
    prefCache.set(s.pt,l);return l};
  const vCount={};
  const addVirtual=(zone,d)=>{const z=zone&&zone!=='À définir'?zone:'Bruxelles Sud + BW';const m=P0(d).getUTCMonth()+1;
    if(m<pr.s1||m>pr.s2)return false;vCount[z]=(vCount[z]||0)+1;if(vCount[z]>pr.maxS)return false;
    const short=z.replace('Bruxelles ','').replace(' + ','+');
    const v={name:`Saisonnier à recruter ${short} ${vCount[z]}`,contrat:'Saisonnier à recruter',zone:z,m1:pr.s1,m2:pr.s2,fixe:false,virtual:true};
    virt.push(v);addPerson(v);prefCache=new Map();return true};
  const SK=buildSK(),STY=skillTypes(),SKACT=new Set();SK.forEach(a=>a.forEach((l,t)=>SKACT.add(t)));const REQMAP=new Map();
  const SOLOS=new Set(),PEERN=PEOPLE.filter(x=>x.zone==='Peer').length;
  {const m=new Map();Object.values(ST.prestations||{}).forEach(x=>{if(!x||x.pt==null)return;const n=+x.n;if(!(n>0))return;const a=m.get(+x.pt)||{mx:0};a.mx=Math.max(a.mx,n);m.set(+x.pt,a)});m.forEach((a,pt)=>{if(a.mx===1)SOLOS.add(pt)})}
  const jobs=[];
  P.forEach(p=>{
    const s=SITES.get(p.pt)||{zone:p.zone,pt:p.pt};
    let W=p.supp?(p.hTh||0):(p.hTh||0)*PCT;
    if(p.hors){res.set(p.n,{W:0,k:0,days:[],planned:0,status:p.horsMotif||'Hors marché'});return}
    const rl=MODE().ignoreDone?null:ST.realisations['n'+p.n];
    if(rl){const team=(rl.team||[]).filter(n=>cal.has(n));const loc=siteLoc(p.pt);const hh=+rl.hours||0;
      if(team.length&&rl.date)team.forEach(n=>place(n,rl.date,loc,{k:'rec',n:p.n,h:hh/team.length,team,loc,done:!!rl.done}));
      if(rl.done){res.set(p.n,{W:hh,k:team.length,days:rl.date?[{d:rl.date,team,h:team.length?hh/team.length:0}]:[],planned:hh,status:'Réalisé',real:rl});return}
      W=Math.max(0,W-hh);if(W<=0.01){res.set(p.n,{W:hh,k:team.length,days:[{d:rl.date,team,h:hh/Math.max(1,team.length)}],planned:hh,status:'Réalisé',real:rl});return}
      p={...p,f1:rl.date&&add(rl.date,1)>p.f1?add(rl.date,1):p.f1};if(p.f2<p.f1)p.f2=add(p.f1,10)}
    if(!(W>0)){res.set(p.n,{W:0,k:0,days:[],planned:0,status:'À chiffrer'});return}
    const b=ST.besoins['pt-'+p.pt]||{};
    const need=needs(p.pt,p.act);const nacelle=need.some(id=>nac.has(id));
    const auto=!nacelle&&!p.suppTeam&&!(b.team&&b.team!=='auto');
    const isPeer=(s.zone==='Peer'||p.zone==='Peer')&&pr.peerAll!==false&&PEERN>1&&!nacelle&&!p.suppTeam&&!(b.team&&b.team!=='auto');
    const solo=pr.soloKeep!==false&&SOLOS.has(+p.pt)&&!isPeer&&!nacelle&&!p.suppTeam&&!(b.team&&b.team!=='auto');
    const k=nacelle?3:isPeer?Math.max(2,Math.min(PEERN,Math.floor(W/Math.min(CAP,+pr.pairMin||3)+1e-6))):solo?1:(p.suppTeam?+p.suppTeam:b.team&&b.team!=='auto'?+b.team:(pr.pairs!==false?(W>=2*Math.min(CAP,+pr.pairMin||3)-1e-6?2:1):(W>CAP?(pr.fill!==false&&W<2*Math.min(CAP,+pr.minDay||7)?1:2):1)));
    const rq=new Set();STY.forEach(t=>{if((t.acts||[]).includes(String(p.act||'').replace(/^Supplément · /,''))||(nacelle&&t.nacelle))rq.add(t.id)});
    ((clientInfo((SITES.get(p.pt)||{}).client).reqSkills)||[]).forEach(x=>rq.add(x));
    (((ST.besoins['pt-'+p.pt]||{}).info||{}).reqSkills||[]).forEach(x=>rq.add(x));
    const req=[...rq].filter(t=>SKACT.has(t));REQMAP.set(p.n,req);
    jobs.push({p,s,W,k,nacelle,auto:auto&&!isPeer&&!solo,peer:isPeer,solo,req,loc:siteLoc(p.pt)});
  });
  jobs.sort((a,b)=>a.p.f2.localeCompare(b.p.f2)||(a.p.f1.localeCompare(b.p.f1)*-1)||b.W-a.W);
  const lastLeaf=new Map(),PIN=ST.epingles||{};jobs.sort((a,b)=>(PIN['n'+b.p.n]?1:0)-(PIN['n'+a.p.n]?1:0));
  const EMPTY=pr.fill!==false?1.2:0.35,FILLW=pr.fill!==false?-0.6:0.15;
  for(const j of jobs){
    const{p,s,W,k,loc}=j;const per=W/k,RQ=j.req||[];const missingFor=(team,d)=>RQ.filter(t=>!team.some(n=>hasSk(SK,n,t,d)));
    const r={W,k,nacelle:j.nacelle,days:[],planned:0,status:''};res.set(p.n,r);
    const pin=PIN['n'+p.n];
    const pteam=pin?(pin.team&&pin.team.length?pin.team:pin.person?[pin.person]:[]).filter(n=>cal.has(n)&&!cg.get(n).has(pin.date)):[];
    if(pin&&pteam.length&&(pin.team&&pin.team.length||k===1)&&W/pteam.length<=CAP+1e-6){const ph=W/pteam.length;
      pteam.forEach(n=>place(n,pin.date,loc,{k:'rec',n:p.n,h:ph,team:pteam,loc,pinned:true,miss:missingFor(pteam,pin.date)}));r.days.push({d:pin.date,team:pteam,h:ph,pinned:true});r.planned=W;r.k=pteam.length;r.pinned=true;r.status='Planifié';continue}
    let win=range(p.f1,p.f2);const AL=allowedDays(p),GAP=leafGap(p),KN=new Set(knowers(p.pt)),REQ=KN.size>0;
    if(AL){const w2=win.filter(d=>AL.has(dow(d)));if(w2.length)win=w2;else r.horsJours=true}
    if(GAP){const last=lastLeaf.get(p.pt+'|'+p.act);if(last){const w3=win.filter(d=>d>=add(last,GAP));if(w3.length)win=w3;else r.gapIgnored=true}}
    const optsFor=(d,h,minFree)=>{const o=[];for(const x of cands(s)){const pp=x.p;if(!avail(pp,d))continue;const c=cal.get(pp.name).get(d)||{work:0,trav:0,stops:[]};
      const i=c.stops.some(st=>st.key===loc.key)?0:ins(c,loc);const free=capD(d)-c.work-(pr.inclTrav?c.trav+i:0);
      if(h!=null?free<h-1e-6:free<minFree)continue;
      o.push({c:x.pen+i*1.5+(c.stops.length?0:EMPTY)+c.work/capD(d)*FILLW+RQ.reduce((a,t)=>a+(hasSk(SK,pp.name,t,d)?0:4),0)-(ceProt(pp.name,d)?1.5:0),name:pp.name,fixe:pp.fixe,kn:KN.has(pp.name),free})}return o};
    if(per<=CAP+1e-6){
      let best=null,k2=k,per2=per;
      const tryWin=(days,extra,req=REQ)=>{days.forEach((d,idx)=>{const t=pickTeam(optsFor(d,per2),k2,req);if(!t)return;const cost=t.c+idx*0.004+extra;
        if(!best||cost<best.cost)best={cost,d,team:t.t.map(x=>x.name)}})};
      tryWin(win,0);
      if(j.peer)for(let q=k-1;!best&&q>=2;q--){k2=q;per2=W/q;if(per2>CAP+1e-6)break;tryWin(win,0)}
      for(let a=0;!best&&a<k&&addVirtual(s.zone||p.zone,win[0]||p.f1);a++)tryWin(win,0);
      const ext=range(add(p.f1,-7),add(p.f1,-1)).concat(range(add(p.f2,1),add(p.f2,10))).filter(d=>!AL||AL.has(dow(d)));
      if(!best){tryWin(ext,3);if(best)r.horsFenetre=true}
      if(!best&&REQ){tryWin(win,0,false);if(!best){tryWin(ext,3,false);if(best)r.horsFenetre=true}if(best)r.unknown=true}
      if(best){const ph=W/best.team.length;best.team.forEach(n=>place(n,best.d,loc,{k:'rec',n:p.n,h:ph,team:best.team,loc,unknown:!!r.unknown,miss:missingFor(best.team,best.d)}));r.days.push({d:best.d,team:best.team,h:ph});r.planned=W;r.k=best.team.length}
    }else{
      let rem=W,prev=[];
      const loop=(req=REQ)=>{for(const d of win){if(rem<=0.01)break;
        const kk=(j.auto&&k===2&&(pr.pairs!==false?rem<2*Math.min(CAP,+pr.pairMin||3)-1e-6:(pr.fill!==false&&rem<2*Math.min(CAP,+pr.minDay||7)-1e-6)))?1:k;
        const o=optsFor(d,null,2).map(x=>({...x,c:x.c+(prev.includes(x.name)?-0.6:0)-x.free*0.05}));
        let t=pickTeam(o,kk,req);if(!t&&j.peer)for(let q=kk-1;!t&&q>=2;q--)t=pickTeam(o,q,req);if(!t)continue;
        const h=Math.min(Math.min(...t.t.map(x=>x.free)),rem/t.t.length);const team=t.t.map(x=>x.name);const unk=REQ&&!team.some(n=>KN.has(n));if(unk)r.unknown=true;
        team.forEach(n=>place(n,d,loc,{k:'rec',n:p.n,h,team,loc,unknown:unk,miss:missingFor(team,d)}));r.days.push({d,team,h,unknown:unk});rem-=h*team.length;prev=team}};
      loop();
      for(let a=0;rem>0.01&&a<k+1&&addVirtual(s.zone||p.zone,win[0]||p.f1);a++)loop();
      if(rem>0.01&&REQ)loop(false);
      r.planned=W-Math.max(0,rem);r.days.sort((a,b)=>a.d.localeCompare(b.d));
    }
    if(GAP&&r.days.length)lastLeaf.set(p.pt+'|'+p.act,r.days.map(x=>x.d).sort().at(-1));
    r.status=r.planned>=W-0.01?(r.horsFenetre?'Planifié hors fenêtre':'Planifié'):r.planned>0?'Partiel':'Non planifié';
    const rl=ST.realisations['n'+p.n];if(rl&&!rl.done){r.real=rl;r.status='En cours · '+r.status;r.planned+=+rl.hours||0;r.W+=+rl.hours||0;r.days.unshift({d:rl.date,team:rl.team||[],h:(+rl.hours||0)/Math.max(1,(rl.team||[]).length)})}
  }
  // 3. journées complètes : chaque homme qui travaille doit avoir une journée pleine, sinon ses passages sont regroupés ailleurs
  const MIN=Math.min(CAP,+pr.minDay||7),minD=d=>Math.min(capD(d),+pr.minDay||7);
  const ld=c=>c.work+(pr.inclTrav?c.trav:0);
  const rebuild=c=>{c.stops=[];c.trav=0;c.work=0;c.items.forEach(it=>{if(!c.stops.some(s=>s.key===it.loc.key)){c.trav+=ins(c,it.loc);c.stops.push(it.loc)}c.work+=it.h})};
  const frozen=it=>it.k!=='rec'||it.done||it.team.length!==1||ST.realisations['n'+it.n]||PIN['n'+it.n];
  if(pr.fill!==false){
    for(let pass=0;pass<5;pass++){
      const cells=[];cal.forEach((m,name)=>m.forEach((c,d)=>{if(c.items.length){const l=ld(c);if(l>0.01&&l<minD(d)-0.01&&!c.items.some(frozen))cells.push({name,d,c,l})}}));
      cells.sort((a,b)=>a.l-b.l||(a.name+a.d<b.name+b.d?-1:1));let prog=0;
      for(const src of cells){
        const c=src.c;if(!c.items.length||ld(c)>=minD(src.d)-0.01||c.items.some(frozen))continue;
        const log=[];const save=cc=>{if(!log.some(x=>x[0]===cc))log.push([cc,cc.items.slice()])};save(c);
        const moves=[];let ok=true;
        for(const it of c.items.slice()){
          const p=P.get(it.n);if(!p||src.d<p.f1||src.d>p.f2||leafGap(p)){ok=false;break}
          const AL2=allowedDays(p);const s=SITES.get(p.pt)||{zone:p.zone,pt:p.pt},KN=new Set(knowers(p.pt)),REQ=KN.size>0;
          const names=new Set(cands(s).map(x=>x.p.name));names.add(src.name);
          let best=null;
          for(const d2 of range(p.f1,p.f2)){if(d2===src.d||(AL2&&!AL2.has(dow(d2))))continue;
            for(const nm of names){if(nm===src.name&&false)continue;const pp=pool.find(x=>x.name===nm);if(!pp||!avail(pp,d2))continue;if(REQ&&!it.unknown&&!KN.has(nm))continue;
              if((REQMAP.get(it.n)||[]).some(t=>!hasSk(SK,nm,t,d2)))continue;
              const tc=cal.get(nm).get(d2);if(!tc||!tc.items.length)continue;const tl=ld(tc);
              if(!(tl>src.l+1e-6||(Math.abs(tl-src.l)<=1e-6&&nm+d2>src.name+src.d)))continue;
              const i=tc.stops.some(st=>st.key===it.loc.key)?0:ins(tc,it.loc);const after=tc.work+it.h+(pr.inclTrav?tc.trav+i:0);if(after>capD(d2)+1e-6)continue;
              const sc=after+(nm===src.name?0.01:0);if(!best||sc>best.sc)best={sc,nm,d2,tc}}}
          if(!best){ok=false;break}
          save(best.tc);best.tc.items.push({...it,team:[best.nm],miss:[]});rebuild(best.tc);moves.push({it,nm:best.nm,d2:best.d2});
        }
        if(ok){c.items=[];rebuild(c);prog++;
          moves.forEach(m=>{const r=res.get(m.it.n);if(!r)return;const e=r.days.find(x=>x.d===src.d&&(x.team||[]).length===1&&x.team[0]===src.name);if(e){e.d=m.d2;e.team=[m.nm]}r.days.sort((a,b)=>a.d.localeCompare(b.d))})}
        else log.forEach(([cc,items])=>{cc.items=items;rebuild(cc)});
      }
      if(!prog)break}
  }
  let incomplete=0;cal.forEach((m,name)=>m.forEach((c,d)=>{if(c.items.length){const l=ld(c);if(l<minD(d)-0.01)incomplete++}}));
  // saisonniers proposés : période et heures réellement utilisées
  virt.forEach(v=>{let h=0,days=0,d1='9',d2='0';cal.get(v.name).forEach((c,d)=>{if(c.work>0){h+=c.work;days++;if(d<d1)d1=d;if(d>d2)d2=d}});Object.assign(v,{h,days,d1,d2})});
  const used=virt.filter(v=>v.h>0);
  used.forEach(v=>{v.m1=+v.d1.slice(5,7);v.m2=+v.d2.slice(5,7)});
  return{cal,res,cg,CAP,MIN,capD,minD,pr,virt:used,intem,incomplete,reqmap:REQMAP};
}
function ensureCalc(){syncSites();const k=calcKey();if(!CALC||k!==CALCKEY){const t=performance.now();CALC=compute();CALCKEY=k;TOURS.clear();CALC.ms=Math.round(performance.now()-t)}return CALC}

// ---------- tournées ----------
const TOURS=new Map();
// ---------- compétences et permis des ouvriers ----------
const SEED_TYPES=[
 {id:'permis-b',label:'Permis B',kind:'permis'},{id:'permis-be',label:'Permis BE (remorque)',kind:'permis'},{id:'permis-c',label:'Permis C',kind:'permis'},
 {id:'pemp',label:'Nacelle (PEMP / CACES)',kind:'permis',nacelle:true},{id:'phyto',label:'Phytolicence (pulvérisation)',kind:'permis',acts:['Pulvérisation']},
 {id:'vca',label:'VCA / SCC (sécurité)',kind:'permis'},{id:'hauteur',label:'Travail en hauteur (harnais)',kind:'permis'},{id:'sst',label:'Secouriste (SST)',kind:'permis'},
 {id:'tronc',label:'Tronçonneuse / élagage',kind:'skill',acts:['Élagage']},{id:'grimp',label:'Grimpeur-élagueur',kind:'skill'},{id:'autoport',label:'Tondeuse autoportée',kind:'skill'},{id:'chef',label:'Chef d’équipe',kind:'skill'}];
function skillTypes(){const m=new Map(SEED_TYPES.map(t=>[t.id,{...t}]));Object.values(ST.skilltypes).forEach(t=>{if(!t||!t.id)return;if(t.removed)m.delete(t.id);else m.set(t.id,{...(m.get(t.id)||{}),...t})});return[...m.values()]}
const typeLabel=id=>(skillTypes().find(t=>t.id===id)||{}).label||id;
const compsOf=name=>Object.values(ST.competences).filter(c=>c&&c.person===name);
function buildSK(){const m=new Map();Object.values(ST.competences).forEach(c=>{if(!c||!c.person||!c.type)return;let a=m.get(c.person);if(!a)m.set(c.person,a=new Map());let l=a.get(c.type);if(!l)a.set(c.type,l=[]);l.push([c.obtained||'',c.expiry||'9999'])});return m}
const hasSk=(SK,name,type,d)=>{const l=SK.get(name)?.get(type);return!!l&&l.some(([a,b])=>a<=d&&b>=d)};
function expState(c){if(!c.expiry)return'';const dd=Math.round((new Date(c.expiry)-new Date(today))/864e5);return dd<0?'exp':dd<=60?'soon':''}
