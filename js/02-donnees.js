// ---------- persistance ----------
const LSK='laurenty-planning-v1';
function lsLoad(){try{const o=JSON.parse(localStorage.getItem(LSK)||'{}');for(const k in ST)Object.assign(ST[k],o[k]||{})}catch(e){}}
function lsSave(){try{localStorage.setItem(LSK,JSON.stringify(ST))}catch(e){}}
// ---------- annuler / rétablir (Ctrl+Z, Ctrl+Y) ----------
const UNDO=[],REDO=[];let undoBusy=false;
const UL={conges:'congé',chantiers:'chantier ponctuel',machines:'machine',besoins:'réglage de site',personnel:'équipe',realisations:'passage terminé',marche:'marché',intemperies:'intempéries',plans:'plan',prestations:'prestation',clients:'facturation',sitesAdd:'client ajouté',epingles:'passage déplacé',prevenus:'client prévenu',supp:'travail supplémentaire',competences:'compétence ou permis',cecolors:'couleur chômage',cdc:'cahier des charges',epingles:'passage placé',cesem:'semaine de chômage',chomeco:'chômage économique',skilltypes:'type de compétence',params:'règles',tournees:'premier chantier'};
const cl=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
function rec(coll,id,next){if(undoBusy)return;const op={coll,id,prev:cl(ST[coll][id]),next:cl(next)},t=Date.now(),g=UNDO.at(-1);
  if(g&&t-g.t<700){g.ops.push(op);g.t=t}else UNDO.push({t,ops:[op]});if(UNDO.length>100)UNDO.shift();REDO.length=0;undoUI()}
function undoUI(){const u=$('#undoBtn'),r=$('#redoBtn');if(!u)return;u.disabled=!UNDO.length;r.disabled=!REDO.length;
  u.title=UNDO.length?'Annuler : '+[...new Set(UNDO.at(-1).ops.map(o=>UL[o.coll]||o.coll))].join(', ')+' (Ctrl+Z)':'Rien à annuler';r.title=REDO.length?'Rétablir (Ctrl+Y)':'Rien à rétablir'}
function applyOps(ops,key){undoBusy=true;try{ops.slice().reverse().forEach(o=>{const v=o[key];if(v===undefined)del(o.coll,o.id);else put(o.coll,o.id,cl(v))})}finally{undoBusy=false}}
function undo(){const g=UNDO.pop();if(!g){toast('Rien à annuler');return}
  undoBusy=true;try{g.ops.slice().reverse().forEach(o=>{if(o.prev===undefined)del(o.coll,o.id);else put(o.coll,o.id,cl(o.prev))})}finally{undoBusy=false}
  REDO.push(g);undoUI();toast('Annulé : '+[...new Set(g.ops.map(o=>UL[o.coll]||o.coll))].join(', '))}
function redo(){const g=REDO.pop();if(!g){toast('Rien à rétablir');return}
  undoBusy=true;try{g.ops.forEach(o=>{if(o.next===undefined)del(o.coll,o.id);else put(o.coll,o.id,cl(o.next))})}finally{undoBusy=false}
  UNDO.push(g);undoUI();toast('Rétabli')}
document.addEventListener('input',e=>{if(e.target&&e.target.matches&&e.target.matches('input,textarea'))e.target._dirty=true},true);
document.addEventListener('change',e=>{if(e.target)e.target._dirty=false},true);
document.addEventListener('blur',e=>{if(e.target)e.target._dirty=false},true);
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;
  const a=document.activeElement;if(a&&a.matches&&a.matches('input,textarea,[contenteditable]')&&a._dirty)return; // frappe en cours : annulation native du champ
  if(a&&a.blur&&a.matches&&a.matches('input,textarea,select'))a.blur();
  e.preventDefault();if(k==='y'||(k==='z'&&e.shiftKey))redo();else undo()});
const CGC=new Map();
async function put(coll,id,obj){
  rec(coll,id,obj);ST[coll][id]=obj;CGC.clear();render();
  if(mode==='db'){try{await db.collection(coll).doc(id).set(obj)}catch(e){toast(e&&e.code==='invalid_argument'?'Vous n’avez pas le droit de modifier ce planning':'Enregistrement impossible, réessayez')}}
  else lsSave();
}
async function del(coll,id){
  if(ST[coll][id]!==undefined)rec(coll,id,undefined);delete ST[coll][id];CGC.clear();render();
  if(mode==='db'){try{await db.collection(coll).doc(id).delete()}catch(e){toast('Suppression impossible')}}else lsSave();
}
function setSync(){$('#sync').textContent=mode==='db'?'Enregistré en ligne · partagé avec l’équipe':'Enregistré dans ce navigateur'}

// ---------- sites ajoutés dans l'interface ----------
let SA_KEY='';
let REMC=new Set();
const removedClients=()=>Object.values(ST.clients).filter(c=>c&&c.removed).map(c=>c.client).sort();
function syncSites(){if(!D)return;const rem=removedClients(),k=JSON.stringify([ST.sitesAdd,rem]);if(k===SA_KEY)return;SA_KEY=k;
  if(!D.sitesAll)D.sitesAll=D.sites.filter(s=>!s.added);REMC=new Set(rem);
  SITES.forEach((s,pt)=>{if(s.added)SITES.delete(pt)});const add=[];
  Object.values(ST.sitesAdd).forEach(a=>{if(!a||!a.pt)return;const s={acts:{},jard:[],hAn:0,passages:0,statutContrat:'Ajouté dans l’interface',ouvert:true,...a,added:true};add.push(s);SITES.set(s.pt,s)});
  D.sites=D.sitesAll.concat(add).filter(s=>!REMC.has(s.client));
  CLIENTS=[...new Set(D.sites.map(s=>s.client).concat(D.annuels.map(a=>a.client)))].sort((a,b)=>a.localeCompare(b,'fr'));
  ZONES=[...new Set(ZONES.concat(D.sites.map(s=>s.zone)).filter(Boolean))];SLOC.clear&&SLOC.clear()}
// ---------- index ----------
function build(){
  const pc=D.passagesCols;
  D.sites.forEach(s=>SITES.set(s.pt,s));
  D.passages.forEach(r=>{const o={};pc.forEach((k,i)=>o[k]=r[i]);o.year=PLANYEAR;BASEPASS.push(o)});
  // fin d'année en cours : passages de novembre-décembre du profil 2027, ramenés sur l'année en cours
  const Y=+today.slice(0,4);
  if(Y===PLANYEAR-1){const sh=d=>d?String(+d.slice(0,4)-1)+d.slice(4):d;const start=add(today,1);
    BASEPASS.filter(p=>p.year===PLANYEAR&&sh(p.f2)>=start).forEach(p=>{const st=SITES.get(p.pt)||{};let f1=sh(p.f1);if(f1<start)f1=start;
      if(st.fin&&st.fin<f1)return;BASEPASS.push({...p,n:'y'+p.n,f1,f2:sh(p.f2),d1:null,d2:null,year:Y,passage:p.passage})})}
  P=new Map(effPassages().map(p=>[p.n,p]));
  // les renforts « à engager » du classeur sont remplacés par les saisonniers proposés par le calcul
  BASEP=D.people.filter(p=>p.actif!=='Non'&&!/engager/i.test(p.groupe||p.contrat||'')&&!/^sous-?traitant/i.test(p.name||'')).map(p=>({...p,base:true}));
  refreshPeople();
  ZONES=[...new Set(PEOPLE.map(p=>p.zone).concat(D.sites.map(s=>s.zone)).filter(Boolean))];
  CLIENTS=[...new Set(D.sites.map(s=>s.client).concat(D.annuels.map(a=>a.client)))].sort((a,b)=>a.localeCompare(b,'fr'));
}
const machines=()=>{const o=new Map();D.machines.forEach(m=>o.set(m.id,{...m,base:true}));Object.values(ST.machines).forEach(m=>{if(m.removed)o.delete(m.id);else o.set(m.id,{...(o.get(m.id)||{}),...m})});return[...o.values()].sort((a,b)=>String(a.id).localeCompare(String(b.id)))};
const isNacelle=m=>m&&(m.type==='Nacelle'||/nacelle/i.test(m.modele||''));
const mName=id=>{const m=machines().find(x=>x.id===id);return m?(m.modele||m.type)+(m.immat?' ('+m.immat+')':''):id};
const knowers=pt=>{const b=ST.besoins['pt-'+pt];if(b&&Array.isArray(b.connait))return b.connait;return(SITES.get(pt)||{}).jard||[]};
const needs=(pt,act)=>{const b=ST.besoins['pt-'+pt];if(!b||!b.map)return[];return[...new Set([...(b.map['*']||[]),...(b.map[act]||[])])]};
const chantiers=()=>Object.values(ST.chantiers).sort((a,b)=>(a.d1||'').localeCompare(b.d1||''));
const cDays=c=>range(c.d1,c.d2,c.we);
const isFixe=p=>/^CDI/i.test(p.contrat||'');
function refreshPeople(){
  const rm=new Set(Object.values(ST.personnel).filter(x=>x.removed).map(x=>x.name));
  const add=Object.values(ST.personnel).filter(x=>!x.removed&&x.name);
  const byName=new Map();
  BASEP.forEach(p=>{if(!rm.has(p.name))byName.set(p.name,{...p})});
  add.forEach(x=>byName.set(x.name,{...(byName.get(x.name)||{}),...x,actif:'Oui'}));
  PEOPLE=[...byName.values()].map(p=>({...p,fixe:isFixe(p)}));
}
const VIRT=()=>CALC?CALC.virt:[];
const ALLP=()=>PEOPLE.concat(VIRT());
const person=n=>ALLP().find(p=>p.name===n);
const inContract=(p,date)=>{const m=P0(date).getUTCMonth()+1;return m>=(p.m1||1)&&m<=(p.m2||12)};
