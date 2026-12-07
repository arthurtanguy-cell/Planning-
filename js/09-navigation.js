// ---------- navigation ----------
let rT;
function render(){clearTimeout(rT);rT=setTimeout(renderNow,30)}
function renderNow(){try{renderNow2()}catch(e){console.error(e);showErr(e)}}
function showErr(e){let b=$('#errBanner');if(!b){b=document.createElement('div');b.id='errBanner';b.className='warnbox';b.style.margin='12px max(4vw,16px)';document.querySelector('main').before(b)}
  b.textContent='Erreur d’affichage : '+(e&&e.message||e)+' — envoyez ce message à Claude pour correction. Les données du classeur ne sont pas perdues.'}
window.addEventListener('error',e=>showErr(e.error||e.message));window.addEventListener('unhandledrejection',e=>showErr(e.reason));
function renderNow2(){
  if(!D)return;syncSites();ensureCalc();fillPeople();
  const GRP=TABGRP[S.tab]||'today';(S.lastTab=S.lastTab||{})[GRP]=S.tab;document.body.classList.toggle('simple',UI.m==='simple');
  $$('#grp button').forEach(b=>{b.toggleAttribute('aria-current',b.dataset.g===GRP);b.hidden=!(grpVisible(b.dataset.g)||b.dataset.g===GRP)});
  let nv=0;$$('nav a').forEach(a=>{const tn=a.getAttribute('href').slice(1);a.hidden=a.dataset.g!==GRP||(UI.hide.has(tn)&&tn!==S.tab&&!NOHIDE.includes(tn));if(!a.hidden)nv++;a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+S.tab)});$('#nav').hidden=!nv;document.querySelector('.top').classList.toggle('nonav',!nv);
  if(S.tab==='today')renderToday();
  if(S.tab==='equipej'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select')&&a.closest('#v-equipej')))renderEquipeJ()}
  if(S.tab==='reglages')renderReglages();
  $$('main>section').forEach(s=>s.hidden=s.id!=='v-'+S.tab);
  if(S.tab==='planning')renderPlanning();
  if(S.tab==='conges')renderConges();
  if(S.tab==='equipe')renderEquipeTab();
  if(S.tab==='meteo')renderMeteo();
  if(S.tab==='marche'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#prBulk,#prForm,#mkBody table')))renderMarche()}
  if(S.tab==='interroger')renderQuery();
  if(S.tab==='chantiers'){renderChantiers();if(!$('#cForm').contains(document.activeElement))refreshAvail()}
  if(S.tab==='machines')renderMachines();
  {const nm=document.querySelector('a[href="#manuel"]');if(nm)nm.textContent=MODE().base==='vide'?'Planning manuel (actif)':'Planning manuel'}
  if(S.tab==='manuel')renderManuel();
  if(S.tab==='cdc'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#v-cdc')))renderCdc()}
  if(S.tab==='restant'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select')&&a.closest('#rstBody')))renderRestant()}
  if(S.tab==='carte'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select')&&a.closest('#mapTools')))renderCarte()}
  if(S.tab==='compare'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select')&&a.closest('#cmpBody')))renderCompare()}
  if(S.tab==='chomeco'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#ceBody')))renderChomeco()}
  if(S.tab==='skills'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#skBody')))renderSkills()}
  if(S.tab==='supp'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#spForm')))renderSupp()}
  if(S.tab==='clients'){const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea')&&a.closest('#cliBody')))renderClients()}
}
$('#undoBtn').onclick=undo;$('#redoBtn').onclick=redo;undoUI();
$$('#grp button').forEach(b=>b.onclick=()=>{const g=b.dataset.g;location.hash=(S.lastTab&&S.lastTab[g])||FIRSTTAB[g]});
const daysBox=(name,sel)=>`<div class="chips">${JL.map((l,i)=>`<label><input type="checkbox" name="${name}" value="${i}" ${(sel||[]).includes(i)?'checked':''}>${l}</label>`).join('')}</div>`;
const contactsBox=(scope,list)=>`<div class="ctBox" data-scope="${esc(scope)}"><div class="small" style="font-weight:600;margin:4px 0">Responsables et contacts</div>${list.map((c,i)=>`<div class="ctRow"><input data-f="name" value="${esc(c.name||'')}" placeholder="Nom" aria-label="Nom"><input data-f="role" value="${esc(c.role||'')}" placeholder="Fonction (responsable…)" aria-label="Fonction"><input data-f="email" type="email" value="${esc(c.email||'')}" placeholder="E-mail" aria-label="E-mail"><input data-f="tel" inputmode="tel" value="${esc(c.tel||'')}" placeholder="Téléphone" aria-label="Téléphone"><button type="button" class="sm ghost" data-ctdel="${i}" aria-label="Retirer">✕</button></div>`).join('')}<button type="button" class="sm ghost" data-ctadd="1">+ Ajouter un responsable</button></div>`;
function bindContacts(root){root.querySelectorAll('.ctBox').forEach(box=>{
  const scope=box.dataset.scope,read=()=>[...box.querySelectorAll('.ctRow')].map(r=>Object.fromEntries([...r.querySelectorAll('input')].map(i=>[i.dataset.f,i.value.trim()])));
  const save=list=>{if(scope==='c'){const c=S.cliSel,cur=ST.clients[slug(c)]||{},inf={...(cur.info||{}),contacts:list,contactName:'',contactTel:''};put('clients',slug(c),{...cur,client:c,info:inf,updated:new Date().toISOString()})}
    else{const k='pt-'+scope,b=ST.besoins[k]||{};put('besoins',k,{...b,info:{...(b.info||{}),contacts:list}})}};
  box.addEventListener('change',e=>{if(e.target.matches('input'))save(read())});
  box.querySelectorAll('[data-ctadd]').forEach(b=>b.onclick=()=>{save(read().concat([{name:'',role:'',email:'',tel:''}]));renderClients()});
  box.querySelectorAll('[data-ctdel]').forEach(b=>b.onclick=()=>{const l=read();l.splice(+b.dataset.ctdel,1);save(l);renderClients()})})}
