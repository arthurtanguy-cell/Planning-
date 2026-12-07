// ---------- cahier des charges : import, analyse et planification ----------
const cdcDe=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'');
const CDC_MOIS={janvier:1,janv:1,fevrier:2,fevr:2,mars:3,avril:4,avr:4,mai:5,juin:6,juillet:7,juil:7,aout:8,septembre:9,sept:9,octobre:10,oct:10,novembre:11,nov:11,decembre:12,dec:12};
const CDC_MR='(janvier|janv|fevrier|fevr|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)';
const CDC_JOURS={lundi:0,mardi:1,mercredi:2,jeudi:3,vendredi:4};
const CDC_ACTS=[
  ['Taille arbre',/taille\s+(?:des?\s+|d['’]\s*)?arbres?/],['Élagage',/elag/],['Abattage',/abattage|abattre/],['Débroussaillage',/debroussaill/],
  ['Désherbage',/desherb/],['Sarclage',/sarcl/],['Pulvérisation',/pulveris|phytosanit|traitement phyto/],['Fauchage',/fauch/],
  ['Tonte',/\btont(?:e|es|re)\b|\bpelouses?\b|\bgazons?\b/],['Taille',/\btaill(?:e|es|er)\b|\bhaies?\b|\barbustes?\b/],
  ['Engrais',/engrais|fertilis/],['Bêchage',/bechage|binage|griffage/],['Ramassage feuilles',/\bfeuilles?\b|feuillage/],
  ['Ramassage déchets',/dechets|proprete|detritus|ramassage des papiers/],['Nettoyage',/nettoyage|balayage|souffl/],['Scarification',/scarifi/],
  ['Arrosage',/arros/],['Toiture végétale',/toitures?\s+vegetal|toit(?:s)?\s+vert/],['Plantation',/plantation|\bplanter\b/],
  ['Entretien',/entretien (?:courant|general|regulier)/]];
const CDC_NB={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12};
const cdcNum=s=>parseFloat(String(s).replace(/\s/g,'').replace(',','.'));
const cdcPrep=n=>n.replace(/\b(une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze)\b(?=\s*(?:fois|passages?|interventions?|visites?|tontes?|tailles?|ouvriers?|jardiniers?|personnes?))/g,(a,w)=>CDC_NB[w]).replace(/(\d+)\s*h\s*(\d{2})\b/g,(a,h,m)=>(+h+m/60).toFixed(2)+' h');

function cdcSegments(text){
  const out=[];let para=0;
  String(text||'').replace(/\r/g,'').split('\n').forEach(raw=>{
    const l=raw.replace(/\u00a0/g,' ').replace(/\t/g,'|').trim();if(!l){para++;return}
    para++;
    if(l.includes('|')){let cells=l.split('|').map(x=>x.trim());while(cells.length&&!cells[0])cells.shift();while(cells.length&&!cells.at(-1))cells.pop();
      if(cells.length&&cells.every(c=>/^[-:=\s]*$/.test(c)))return;
      if(cells.length>=2){out.push({t:cells.join(' | '),tab:true,cells,para});return}}
    l.replace(/\b(M|Mme|Mr|Dr|Mlle|St|Ste|av|bd|n|tel|t[ée]l)\.\s/gi,'$1§ ').replace(/([.;!?])\s+(?=[A-ZÉÈÀ0-9•\-])/g,'$1\n').split('\n').forEach(x=>{x=x.replace(/§/g,'.').replace(/^[•\-–·*\u2022]\s*/,'').trim();if(x)out.push({t:x,para})})});
  out.forEach(s=>{s.n=cdcDe(s.t).toLowerCase();if(s.cells)s.cn=s.cells.map(c=>cdcDe(c).toLowerCase())});
  return out}
function cdcWindow(n){
  const D1='(?:\\d{1,2}\\s*(?:er)?\\s+)?',P1='(?:fin |mi-?|debut |la fin de |le )?';
  const m=new RegExp('\\b'+D1+CDC_MR+'\\b\\.?\\s*(?:\\d{4})?\\s*(?:a|au|-|–|—|jusqu\\w*\\s*(?:a|au|en)?|et|/)\\s*'+D1+P1+CDC_MR+'\\b').exec(n);
  if(m)return[CDC_MOIS[m[1]],CDC_MOIS[m[2]]];
  if(/toute l.annee|12 mois/.test(n))return[1,12];
  return null}
function cdcQty(n,win){
  n=cdcPrep(n);const m1=win?win[0]:4,m2=win?win[1]:10,mo=Math.max(1,m2>=m1?m2-m1+1:12-m1+1+m2),wk=mo*4.33;let m;
  if((m=/(\d{1,2})\s*(?:fois|x|passages?|interventions?|visites?|tontes?|tailles?)?\s*(?:par|\/|chaque)\s*(semaine|mois|an|annee)\b/.exec(n))){const k=+m[1],u=m[2];return{qtt:Math.max(1,Math.round(u==='semaine'?k*wk:u==='mois'?k*mo:k)),how:k+' par '+(u==='annee'?'an':u)}}
  if((m=/(?:toutes?|tous|chaque)\s+les\s+(\d{1,2})\s*(semaines?|mois|jours)/.exec(n))){const k=+m[1],u=m[2];const q=u[0]==='s'?wk/k:u==='mois'?mo/k:(k===15?wk/2:k===7?wk:mo*30.4/k);return{qtt:Math.max(1,Math.round(q)),how:'tous les '+k+' '+u}}
  if(/hebdomadaire|chaque semaine|toutes les semaines/.test(n))return{qtt:Math.round(wk),how:'hebdomadaire'};
  if(/bimensuel|quinzaine|quinze jours/.test(n))return{qtt:Math.round(wk/2),how:'tous les 15 jours'};
  if(/bimestriel/.test(n))return{qtt:Math.max(1,Math.round(mo/2)),how:'bimestriel'};
  if(/trimestriel/.test(n))return{qtt:Math.max(1,Math.round(mo/3)),how:'trimestriel'};
  if(/semestriel/.test(n))return{qtt:2,how:'semestriel'};
  if(/mensuel|chaque mois|tous les mois/.test(n)&&!/mensualit|facturation|paiement/.test(n))return{qtt:mo,how:'mensuel'};
  if((m=/(?:nombre\s+(?:de\s+)?(?:passages?|interventions?|visites?)|passages?)\s*(?:annuels?|par an)?\s*[:=]?\s*(\d{1,3})\b/.exec(n)))return{qtt:+m[1],how:'nombre indiqué'};
  if((m=/\b(\d{1,3})\s*(?:passages?|interventions?|visites?|tontes?|tailles?|coupes?|cycles?|operations?|traitements?|ramassages?|nettoyages?|fois)\b/.exec(n)))return{qtt:+m[1],how:'nombre indiqué'};
  return null}
function cdcHours(n,qtt){
  n=cdcPrep(n);let m;
  if((m=/(\d+(?:[.,]\d+)?)\s*(?:h|heures?)\s*(?:\/|par|pour chaque|a chaque)\s*(?:passage|intervention|visite|tonte|taille|operation)/.exec(n)))return{ht:cdcNum(m[1])};
  if((m=/(\d+(?:[.,]\d+)?)\s*(?:min|minutes)\s*(?:\/|par)\s*(?:passage|intervention|visite)/.exec(n)))return{ht:cdcNum(m[1])/60};
  if((m=/(\d[\d ]*(?:[.,]\d+)?)\s*(?:h|heures?)\s*(?:\/|par)\s*(?:an|annee)|(\d[\d ]*(?:[.,]\d+)?)\s*heures?\s*annuelles?|volume (?:horaire )?annuel\D{0,15}(\d[\d ]*)/.exec(n))){const a=cdcNum(m[1]||m[2]||m[3]);return qtt?{ht:a/qtt,annual:a}:{annual:a}}
  if((m=/(?:duree|temps|estime\w*|prevu\w*|compter|environ|d.environ)\D{0,25}?(\d+(?:[.,]\d+)?)\s*(?:h|heures?)\b/.exec(n)))return{ht:cdcNum(m[1])};
  return null}
function cdcTeam(n){let m=/(\d)\s*(?:ouvriers?|jardiniers?|personnes?|hommes?|agents?|operateurs?)/.exec(cdcPrep(n));if(m&&+m[1]>=1&&+m[1]<=4)return String(m[1]);if(/binome/.test(n))return'2';if(/equipe de (\d)/.test(n))return n.match(/equipe de (\d)/)[1];return''}
function cdcActsIn(n){const f=CDC_ACTS.filter(([a,rx])=>rx.test(n)).map(([a])=>a);let r=f;if(r.includes('Taille arbre'))r=r.filter(a=>a!=='Taille');if(r.includes('Élagage'))r=r.filter(a=>a!=='Taille arbre'||true);
  if(r.includes('Ramassage feuilles')&&!/ramassage|evacuation|souffl|nettoyage|enlevement|balayage/.test(n))r=r.filter(a=>a!=='Ramassage feuilles');return r}
function cdcHdr(cn){const h={};cn.forEach((c,i)=>{
  if(h.act==null&&/^(poste|prestations?|designation|description|nature|travaux|intitule|activite|libelle|tache)/.test(c))h.act=i;
  else if(h.qty==null&&/(nombre|nbre|passages?|frequence|quantite|qte|interventions?|\bnb\b|fois)/.test(c))h.qty=i;
  else if(h.hrs==null&&/(heures?|duree|temps|\bh\b|\bh\/)/.test(c))h.hrs=i;
  else if(h.per==null&&/(periode|mois|saison|date|calendrier)/.test(c))h.per=i;
  else if(h.prix==null&&/(prix|montant|tarif|forfait|total|€)/.test(c))h.prix=i});
  h.cn=cn;return h.act!=null&&Object.keys(h).length>=3?h:null}

function cdcAnalyze(text){
  const segs=cdcSegments(text),P={client:'',site:'',adr:'',cp:'',ville:'',zone:'',mode:'',clientMatch:'',postes:[],unq:[],team:'',
    info:{arr:'',badge:'',permis:'',permisNote:'',days:[],noticeDays:0,noticeType:'ouv',noticeWho:'',req:[],notes:[]},contacts:[],src:{},warn:[]};
  const snip=t=>t.length>150?t.slice(0,147)+'…':t;
  // ---- client / site
  const kv=rx=>{for(const s of segs){const tt=s.tab&&s.cells.length===2?s.cells[0]+' : '+s.cells[1]:s.t;const m=rx.exec(tt);if(m){const v=m[1].split(/\s{2,}| \| |;/)[0].trim().replace(/[.,]$/,'');if(v.length>1&&v.length<90)return{v,src:s.t}}}return null};
  let r=kv(/(?:^|\b)(?:client|ma[iî]tre d['’]ouvrage|donneur d['’]ordre|soci[ée]t[ée]|propri[ée]taire|copropri[ée]t[ée])\s*[:：]\s*(.+)/i);if(r){P.client=r.v;P.src.client=snip(r.src)}
  r=kv(/(?:^|\b)(?:site|chantier|lieu(?: d['’]intervention)?|projet|immeuble|r[ée]sidence|objet(?: du march[ée])?)\s*[:：]\s*(.+)/i);if(r){P.site=r.v;P.src.site=snip(r.src)}
  if(!P.site){const s=segs.find(s=>!s.tab&&/cahier des charges/i.test(s.t));if(s){const v=s.t.replace(/cahier des (?:charges|clauses techniques)/i,'').replace(/^[\s:–—\-|]+|[\s:–—\-|]+$/g,'').trim();if(v.length>2&&v.length<90){P.site=v;P.src.site=snip(s.t)}}}
  const all=segs.map(s=>s.n).join('\n');
  const norm=x=>cdcDe(x).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  if(P.client){const c=norm(P.client);const ex=CLIENTS.find(x=>norm(x)===c)||CLIENTS.find(x=>c.length>=4&&(norm(x).includes(c)||c.includes(norm(x))&&norm(x).length>=5));if(ex)P.clientMatch=ex}
  else{const ex=CLIENTS.filter(x=>norm(x).length>=6&&all.includes(norm(x).split(' ').slice(0,2).join(' '))).sort((a,b)=>b.length-a.length)[0];if(ex){P.clientMatch=ex;P.client=ex;P.src.client='Client déjà connu, retrouvé dans le texte'}}
  if(P.clientMatch&&P.client&&norm(P.client)!==norm(P.clientMatch)){P.client=P.clientMatch}
  // ---- adresse
  const adrRx=/\b((?:rue|avenue|av\.|boulevard|bd\.?|chauss[ée]e|place|quai|chemin|clos|square|all[ée]e|dr[èe]ve|route|rond-point|parvis)\s+[^,\n|;]{2,60}?)\s*[,;–-]?\s*(\d{4})\s+([A-ZÉÈ][A-Za-zéèêëïôûüç'’ -]{2,28})/i;
  for(const s of segs){const m=adrRx.exec(s.t);if(m&&D.zones[m[2]]){P.adr=m[1].trim().replace(/[,\s]+$/,'');P.cp=m[2];P.ville=m[3].trim();P.src.adr=snip(s.t);break}}
  if(!P.cp){for(const s of segs){const m=/\b(\d{4})\s+([A-ZÉÈ][A-Za-zéèêëïôûüç'’-]{2,25})/.exec(s.t);if(m&&D.zones[m[1]]){P.cp=m[1];P.ville=m[2];P.src.adr=snip(s.t);break}}}
  if(!P.adr){const r2=kv(/(?:adresse|situ[ée]e? (?:au|à|a))\s*[:：]?\s*(.+)/i);if(r2){P.adr=r2.v.replace(/\b\d{4}\b.*$/,'').replace(/[,\s]+$/,'');P.src.adr=snip(r2.src)}}
  if(P.cp&&D.zones[P.cp]){P.zone=D.zones[P.cp][1];if(!P.ville)P.ville=D.zones[P.cp][0]}
  // ---- fenêtre générale
  let docWin=null;for(const s of segs){if(!cdcActsIn(s.n).length){const w=cdcWindow(s.n);if(w&&/(periode|saison|duree|du contrat|prestations? (?:de|du|d')|entretien|interventions?|du \d)/.test(s.n)){docWin=w;P.src.win=snip(s.t);break}}}
  P.docWin=docWin;
  // ---- postes
  const cand=[];let hdr=null,prev=null;
  segs.forEach((s,i)=>{
    if(s.tab){
      const h=cdcHdr(s.cn);if(h){hdr=h;prev=null;return}
      const actCell=hdr&&hdr.act!=null?s.cn[hdr.act]:s.n;let acts=cdcActsIn(actCell||s.n);
      if(!acts.length&&hdr)acts=cdcActsIn(s.n);
      if(!acts.length){if(hdr&&s.cells.length>=2&&hdr.act!=null&&s.cells[hdr.act]&&/[a-z]{4,}/i.test(s.cells[hdr.act])&&/\d/.test(s.n))P.unq.push({t:s.t,why:'poste non reconnu'});return}
      let win=cdcWindow(hdr&&hdr.per!=null&&s.cn[hdr.per]?s.cn[hdr.per]:s.n);
      let q=null,ht=null,prix=null;
      if(hdr&&hdr.qty!=null&&s.cn[hdr.qty]){const c=s.cn[hdr.qty];q=cdcQty(c,win||docWin);if(!q){const m=/^\D{0,3}(\d{1,3})\b/.exec(c);if(m)q={qtt:+m[1],how:'colonne passages'}}}
      if(!q)q=cdcQty(s.n,win||docWin);
      if(hdr&&hdr.hrs!=null&&s.cn[hdr.hrs]){const c=cdcPrep(s.cn[hdr.hrs]),m=/(\d+(?:[.,]\d+)?)/.exec(c);if(m){let v=cdcNum(m[1]);if(/min/.test(c)&&!/\bh\b|heure/.test(c))v/=60;const hc=hdr.cn[hdr.hrs],annual=/\ban\b|annu|total/.test(hc)||(!/passage|unit|interv/.test(hc)&&v>24);ht={v,annual}}}
      if(!ht){const th=cdcHours(s.n,q&&q.qtt);if(th&&th.ht!=null)ht={v:th.ht,annual:false};else if(th&&th.annual&&q)ht={v:th.annual/q.qtt,annual:false}}
      else if(ht.annual){ht=q?{v:ht.v/q.qtt,annual:false}:{v:null}}
      if(hdr&&hdr.prix!=null&&s.cn[hdr.prix]){const m=/(\d[\d ]*(?:[.,]\d+)?)/.exec(s.cn[hdr.prix]);if(m)prix=cdcNum(m[1])}
      acts.forEach(a=>cand.push({act:a,qtt:q?q.qtt:null,how:q?q.how:'',ht:ht&&ht.v!=null?+ht.v.toFixed(2):null,m1:win?win[0]:null,m2:win?win[1]:null,team:cdcTeam(s.n),prix,src:snip(s.t),para:s.para,tab:true}));
      prev=null;return}
    hdr=null;
    const acts=cdcActsIn(s.n),win=cdcWindow(s.n),q=cdcQty(s.n,win||docWin),h=cdcHours(s.n,q&&q.qtt),tm=cdcTeam(s.n);
    if(acts.length){
      const items=acts.map(a=>({act:a,qtt:q?q.qtt:null,how:q?q.how:'',ht:h&&h.ht!=null?+h.ht.toFixed(2):null,m1:win?win[0]:null,m2:win?win[1]:null,team:tm,prix:null,src:snip(s.t),para:s.para}));
      if(q||h||win){items.forEach(x=>cand.push(x));prev=items}
      else{if(s.t.length<=200&&!/cahier des charges/i.test(s.t))P.unq.push({t:s.t,acts,why:'quantité non trouvée'});prev=items.map(x=>({...x,pend:true}));}
    }else if(prev&&prev[0]&&prev[0].para===s.para&&(q||h||win)){
      prev.forEach(x=>{if(x.pend){x.pend=false;cand.push(x);P.unq=P.unq.filter(u=>!(u.acts&&u.acts.includes(x.act)&&u.t===x.src))}
        if(x.qtt==null&&q){x.qtt=q.qtt;x.how=q.how}if(x.ht==null&&h&&h.ht!=null)x.ht=+h.ht.toFixed(2);if(x.m1==null&&win){x.m1=win[0];x.m2=win[1]}if(!x.team&&tm)x.team=tm});
    }else prev=null});
  // fusion par poste
  const by=new Map();cand.forEach(c=>{const k=c.act;if(!by.has(k))by.set(k,{...c,dup:[]});else{const b=by.get(k);if(b.qtt==null&&c.qtt!=null){Object.assign(b,{qtt:c.qtt,how:c.how})}if(b.ht==null&&c.ht!=null)b.ht=c.ht;if(b.m1==null&&c.m1!=null){b.m1=c.m1;b.m2=c.m2}b.dup.push(c.src)}});
  by.forEach(b=>{const def=b.act==='Ramassage feuilles'?[10,12]:(docWin||[4,10]);b.defWin=b.m1==null;if(b.m1==null){b.m1=def[0];b.m2=def[1]}b.on=true;P.postes.push(b)});
  // ---- équipe
  const tms=[...new Set(P.postes.map(p=>p.team))];if(tms.length===1&&tms[0])P.team=tms[0];
  // ---- facturation
  const fo=/forfait|a la prestation|par passage/.test(all),me=/mensualit|facturation mensuelle|redevance mensuelle|1\/12|paiement mensuel/.test(all);
  if(me&&!fo)P.mode='mensuel';else if(fo&&!me)P.mode='prestation';
  // ---- consignes
  const I=P.info;
  segs.forEach(s=>{const n=s.n;let m;
    if(!I.arr&&!s.tab&&(m=/(?:arriv\w*|presents? sur (?:site|place)|presence sur|debut des (?:prestations|interventions|travaux)|commenc\w*|a partir de|horaires?|prise de service|sur site a)[^.\n]{0,45}?\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?/.exec(n))&&+m[1]>=5&&+m[1]<=12){I.arr=String(m[1]).padStart(2,'0')+':'+(m[2]||'00');P.src.arr=snip(s.t)}
    if(!I.badge&&/badge|carte d.acces|controle d.acces/.test(n)){I.badge='oui';P.src.badge=snip(s.t)}
    if(!I.permis&&/permis de travail|permis feu|plan de prevention|\bppss\b|\blmra\b|autorisation de travail/.test(n)){I.permis='oui';I.permisNote=snip(s.t);P.src.permis=snip(s.t)}
    if(!I.noticeDays&&(m=/(?:preven\w*|inform\w*|avert\w*|avis\w*|preavis)[^.\n]{0,90}?(\d{1,2})\s*(jours?|heures?|semaines?|h\b)/.exec(n))){let d=+m[1];const u=m[2][0];if(u==='h')d=1;else if(u==='s')d*=7;I.noticeDays=d;I.noticeType=/calendrier|calendaires?/.test(n)?'cal':'ouv';const w=/(?:aupr[èe]s de|contacter|:)\s*(?:M\.\s+|Mme\s+)?([A-ZÉÈ][a-zéèêëïôûüç'’-]+\s+[A-ZÉÈ][A-Za-zéèêëïôûüç'’-]+)/.exec(s.t);if(w)I.noticeWho=w[1];P.src.notice=snip(s.t)}
    if(!I.days.length&&(m=/(?:uniquement|exclusivement|seulement|les|chaque)\s+((?:lundi|mardi|mercredi|jeudi|vendredi)s?(?:\s*(?:,|et|&|ou)\s*(?:lundi|mardi|mercredi|jeudi|vendredi)s?)*)/.exec(n))&&!/du lundi au|lundi au vendredi/.test(n)){const ds=[...new Set((m[1].match(/lundi|mardi|mercredi|jeudi|vendredi/g)||[]).map(d=>CDC_JOURS[d]))];if(ds.length&&ds.length<5){I.days=ds.sort();P.src.days=snip(s.t)}}
    [['vca',/\bvca\b|\bscc\b/],['phyto',/phytolicence|phyto licence|certificat phyto/],['pemp',/nacelle|\bpemp\b|\bcaces\b/],['hauteur',/travail (?:en|a la) hauteur|harnais/],['sst',/secouriste|\bsst\b/],['permis-b',/permis b\b/],['tronc',/tronconneuse/]].forEach(([id,rx])=>{if(rx.test(n)&&!I.req.some(x=>x.id===id))I.req.push({id,src:snip(s.t)})});
    if(/(?:cle|clef|code d.acces|parking|stationnement|portail|livraison|evacuation|consigne|interdit|riverains|bruit|point d.eau|local (?:technique|materiel)|compost|epi\b|securite|accueil|gardien|reglement)/.test(n)&&s.t.length<260&&!s.tab&&!/^\s*article/i.test(s.t)){I.notes.push(s.t)}
  });
  I.notes=[...new Set(I.notes)].slice(0,10);
  // ---- contacts
  const seenM=new Set();
  segs.forEach(s=>{const em=s.t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g);const tel=(s.t.match(/(?:\+32|0)[\d\s./-]{8,13}\d/)||[])[0]||'';
    if(em){em.forEach(e=>{if(seenM.has(e.toLowerCase()))return;seenM.add(e.toLowerCase());const rest=s.t.replace(e,' ').replace(tel,' ');
      const nm=(rest.match(/\b(?:M\.|Mme|Mr|Monsieur|Madame)?\s*([A-ZÉÈ][a-zéèêëïôûüç'’-]+(?:\s+[A-ZÉÈ][A-Za-zéèêëïôûüç'’-]+){0,2})\b/g)||[]).map(x=>x.replace(/^(?:M\.|Mme|Mr|Monsieur|Madame)\s*/,'').trim()).find(x=>!/^(Contact|Email|E-mail|Mail|Tel|Téléphone|Responsable|Gsm|Mobile|Courriel|Adresse|Le|La|Les)$/i.test(x));
      let ro='';{const lo=cdcDe(s.t).toLowerCase(),at=nm?lo.indexOf(cdcDe(nm).toLowerCase()):0;let best=1e9;const rr=/responsable|gestionnaire|conducteur de travaux|chef de chantier|facility manager|gardien|syndic|technicien|coordinat(?:eur|rice)|directeur|directrice/g;let q;while((q=rr.exec(lo))){const d=Math.abs(q.index-Math.max(0,at));if(d<best){best=d;ro=q[0]}}}
      P.contacts.push({name:nm||'',role:ro?ro[0].toUpperCase()+ro.slice(1):'',email:e,tel});P.src.contacts='Adresses e-mail trouvées dans le texte'})}
    else if(tel&&/contact|responsable|gardien|permanence|urgence/.test(s.n)&&P.contacts.length<6){const nm=(s.t.match(/\b([A-ZÉÈ][a-zéèêëïôûüç'’-]+\s+[A-ZÉÈ][A-Za-zéèêëïôûüç'’-]+)\b/)||[])[1]||'';if(!P.contacts.some(c=>c.tel===tel))P.contacts.push({name:nm,role:(cdcDe(s.t).toLowerCase().match(/responsable|gardien|permanence|urgence|contact/)||[''])[0],email:'',tel})}});
  if(/sur devis|travaux supplementaires|hors forfait|a la demande|prestations ponctuelles/.test(all))P.warn.push('Le texte parle de travaux supplémentaires ou sur devis : à saisir au cas par cas dans l’onglet « Travaux supplémentaires ».');
  if(!P.postes.length)P.warn.push('Aucun poste avec quantité n’a été reconnu : ajoutez-les à la main ci-dessous.');
  return P}

// ---- lecture des fichiers
async function cdcUnzip(buf,want){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=u8.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('zip');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);
  for(let i=0;i<n;i++){if(dv.getUint32(p,true)!==0x02014b50)break;const method=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));
    if(name===want){const lnl=dv.getUint16(off+26,true),lel=dv.getUint16(off+28,true),st=off+30+lnl+lel,data=u8.subarray(st,st+cs);if(method===0)return data;
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(stream).arrayBuffer())}
    p+=46+nl+el+cl}
  return null}
async function cdcDocx(buf){const x=await cdcUnzip(buf,'word/document.xml');if(!x)throw new Error('Fichier Word non lisible');
  const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',doc=new DOMParser().parseFromString(new TextDecoder().decode(x),'application/xml'),body=doc.getElementsByTagNameNS(W,'body')[0];
  const ptxt=p=>{let t='';const walk=n=>{for(const c of n.childNodes){if(c.nodeType!==1)continue;const ln=c.localName;if(ln==='t')t+=c.textContent;else if(ln==='tab')t+=' ';else if(ln==='br')t+=' ';else walk(c)}};walk(p);return t.trim()};
  const out=[];const para=(n)=>{for(const c of n.childNodes){if(c.nodeType!==1)continue;if(c.localName==='p'){out.push(ptxt(c))}else if(c.localName==='tbl'){for(const tr of c.childNodes){if(tr.nodeType!==1||tr.localName!=='tr')continue;const cells=[];for(const tc of tr.childNodes){if(tc.nodeType!==1||tc.localName!=='tc')continue;const ps=[];for(const p of tc.getElementsByTagNameNS(W,'p'))ps.push(ptxt(p));cells.push(ps.filter(Boolean).join(' / '))}out.push(cells.length>1?cells.join(' | '):cells.join(''))}out.push('')}else if(c.localName==='sdt'||c.localName==='sdtContent')para(c)}};
  para(body);return out.join('\n')}
function cdcLoadScript(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('Bibliothèque PDF indisponible (connexion internet nécessaire)'));document.head.appendChild(s)})}
async function cdcPdf(buf){if(!window.pdfjsLib){await cdcLoadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'}
  const pdf=await pdfjsLib.getDocument({data:buf}).promise,out=[];
  for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i),tc=await pg.getTextContent();let line='',y0=null,xl=0;
    tc.items.forEach(it=>{const y=Math.round(it.transform[5]);if(y0!==null&&Math.abs(y-y0)>3){out.push(line.trim());line=''}else if(y0!==null&&it.transform[4]-xl>25)line+=' | ';else if(line&&!/\s$/.test(line)&&it.str&&!/^\s/.test(it.str))line+=' ';line+=it.str;y0=y;xl=it.transform[4]+(it.width||0)});out.push(line.trim());out.push('')}
  return out.join('\n')}
async function cdcRead(file){const nm=file.name.toLowerCase();
  if(/\.(txt|md|csv|text)$/.test(nm))return file.text();
  if(/\.docx$/.test(nm))return cdcDocx(await file.arrayBuffer());
  if(/\.pdf$/.test(nm))return cdcPdf(await file.arrayBuffer());
  if(/\.(xlsx|xlsm|xls)$/.test(nm)){if(!window.XLSX)throw new Error('Lecture Excel indisponible (connexion internet nécessaire)');const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});return wb.SheetNames.map(n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}).map(r=>r.filter(x=>String(x).trim()!=='').join(' | ')).filter(Boolean).join('\n')).join('\n\n')}
  if(/\.doc$/.test(nm))throw new Error('Ancien format .doc non lu : enregistrez le fichier en .docx ou en PDF, ou collez le texte');
  return file.text()}

// ---- écran
const JLC=['Lun.','Mar.','Mer.','Jeu.','Ven.'];
function cdcSitesOf(client){const c=cdcDe(client||'').toLowerCase().trim();if(!c)return[];return D.sites.filter(s=>cdcDe(s.client).toLowerCase()===c).map(s=>({pt:s.pt,site:s.site}))}
function cdcRender(){
  const P=S.cdcP;if(!P){$('#cdcRes').innerHTML='';return}
  const acts=ALLACTS(),T=skillTypes(),sites=cdcSitesOf(P.clientMatch||P.client),I=P.info;
  const mo=(v,i)=>`<select data-cp="m${i}" aria-label="Mois">${MOISL.map((m,k)=>`<option value="${k+1}" ${+v===k+1?'selected':''}>${m.slice(0,4)}.</option>`).join('')}</select>`;
  const reqIds=new Set(I.req.map(x=>x.id));
  $('#cdcRes').innerHTML=`<form class="card f" id="cdcF" autocomplete="off"><h2 style="margin:0">Ce que l’outil a compris</h2>
   <p class="small muted" style="margin:0">Vérifiez et corrigez : chaque ligne indique la phrase du document d’où vient l’information. Rien n’est enregistré tant que vous n’avez pas cliqué sur « Planifier ».</p>
   ${P.warn.map(w=>`<p class="small" style="margin:0;color:var(--warn)">${esc(w)}</p>`).join('')}
   <div class="two"><label>Client<input name="client" list="cdcCli" value="${esc(P.client)}" required><datalist id="cdcCli">${CLIENTS.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>${P.clientMatch?'<span class="small muted">Client déjà connu</span>':''}${P.src.client?`<span class="small muted">« ${esc(P.src.client)} »</span>`:''}</label>
    <label>Site / chantier<input name="site" value="${esc(P.site)}" required>${P.src.site?`<span class="small muted">« ${esc(P.src.site)} »</span>`:''}</label></div>
   <label>Où l’enregistrer<select name="target"><option value="new">Créer un nouveau site</option>${sites.map(s=>`<option value="${s.pt}">Compléter le site existant : ${esc(s.site)}</option>`).join('')}</select></label>
   <label>Adresse<input name="adr" value="${esc(P.adr)}">${P.src.adr?`<span class="small muted">« ${esc(P.src.adr)} »</span>`:''}</label>
   <div class="two"><label>Code postal<input name="cp" inputmode="numeric" value="${esc(P.cp)}"></label><label>Commune<input name="ville" value="${esc(P.ville)}"></label></div>
   <div class="two"><label>Zone<select name="zone">${ZONES.filter(z=>z!=='À définir').map(z=>`<option ${P.zone===z?'selected':''}>${esc(z)}</option>`).join('')}<option ${!P.zone?'selected':''}>À définir</option></select></label>
    <label>Facturation<select name="mode"><option value="">À définir plus tard</option><option value="prestation" ${P.mode==='prestation'?'selected':''}>Au forfait (paie à la prestation)</option><option value="mensuel" ${P.mode==='mensuel'?'selected':''}>Mensualités (montant annuel ÷ 12)</option></select></label></div>
   <h3 style="margin:8px 0 2px">Prestations et passages</h3>
   <div id="cdcPostes">${P.postes.map((p,i)=>cdcPosteRow(p,i,acts,mo)).join('')}</div>
   <div class="bar" style="margin:0"><button type="button" class="ghost sm" id="cdcAddP">+ Ajouter un poste</button></div>
   ${P.unq.length?`<div class="small" style="margin-top:4px"><b>Passages du texte sans quantité ou sans poste reconnu</b> (à ajouter à la main si besoin) :</div>${P.unq.slice(0,12).map(u=>`<div class="small muted" style="margin:2px 0">· ${esc(snipT(u.t))} <span class="pill w">${esc(u.why)}</span></div>`).join('')}`:''}
   <h3 style="margin:10px 0 2px">Consignes et contraintes</h3>
   <div class="two"><label>Heure d’arrivée sur site<input type="time" name="arr" value="${esc(I.arr)}">${P.src.arr?`<span class="small muted">« ${esc(P.src.arr)} »</span>`:''}</label>
    <label>Équipe imposée<select name="team"><option value="">Automatique</option>${['1','2','3'].map(n=>`<option value="${n}" ${P.team===n?'selected':''}>${n} homme${n>1?'s':''}</option>`).join('')}</select></label></div>
   <div class="two"><label>Badge<select name="badge"><option value="">Comme le client</option><option value="oui" ${I.badge==='oui'?'selected':''}>Oui</option><option value="non" ${I.badge==='non'?'selected':''}>Non</option></select>${P.src.badge?`<span class="small muted">« ${esc(P.src.badge)} »</span>`:''}</label>
    <label>Permis de travail<select name="permis"><option value="">Comme le client</option><option value="oui" ${I.permis==='oui'?'selected':''}>Oui, requis</option><option value="non" ${I.permis==='non'?'selected':''}>Non</option></select></label></div>
   <label>Précision sur le permis<input name="permisNote" value="${esc(I.permisNote)}"></label>
   <div class="small" style="font-weight:600">Jours d’intervention imposés (vide = tous les jours)</div>
   <div class="chips">${JLC.map((l,i)=>`<label><input type="checkbox" name="day" value="${i}" ${I.days.includes(i)?'checked':''}>${l}</label>`).join('')}</div>${P.src.days?`<span class="small muted">« ${esc(P.src.days)} »</span>`:''}
   <div class="two"><label>Prévenir le client à l’avance (jours)<input type="number" name="noticeDays" min="0" max="60" value="${I.noticeDays||''}">${P.src.notice?`<span class="small muted">« ${esc(P.src.notice)} »</span>`:''}</label><label>Qui prévenir<input name="noticeWho" value="${esc(I.noticeWho)}"></label></div>
   <div class="small" style="font-weight:600">Compétences ou permis exigés des ouvriers</div>
   <div class="chips">${T.map(t=>`<label><input type="checkbox" name="req" value="${esc(t.id)}" ${reqIds.has(t.id)?'checked':''}>${esc(t.label)}</label>`).join('')}</div>
   ${I.req.length?`<span class="small muted">Repérés : ${I.req.map(x=>esc(typeLabel(x.id))+' (« '+esc(x.src)+' »)').join(' ; ')}</span>`:''}
   <label>Accès et consignes (une par ligne)<textarea name="notes" rows="${Math.min(8,Math.max(3,I.notes.length+1))}">${esc(I.notes.join('\n'))}</textarea></label>
   <div class="small" style="font-weight:600">Contacts et responsables</div>
   <div id="cdcCt">${P.contacts.map((c,i)=>cdcContactRow(c,i)).join('')}</div>
   <div class="bar" style="margin:0"><button type="button" class="ghost sm" id="cdcAddC">+ Ajouter un contact</button></div>
   <div class="bar" style="margin:8px 0 0"><button class="pri" type="submit">Planifier d’après ce cahier des charges</button><span class="small muted" id="cdcErr" style="color:var(--warn)"></span></div></form>`;
  cdcBind()}
const snipT=t=>t.length>140?t.slice(0,137)+'…':t;
function cdcPosteRow(p,i,acts,mo){
  const miss=[];if(p.qtt==null)miss.push('passages');if(p.ht==null)miss.push('heures');
  return`<div class="cdcP" data-i="${i}" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0">
   <div class="bar" style="gap:6px;flex-wrap:wrap;margin:0"><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-cp="on" ${p.on!==false?'checked':''} style="width:20px;min-height:20px">Retenir</label>
   <select data-cp="act" aria-label="Poste">${acts.map(a=>`<option ${a===p.act?'selected':''}>${esc(a)}</option>`).join('')}</select>
   <input type="number" data-cp="qtt" min="0" placeholder="Passages" value="${p.qtt==null?'':p.qtt}" style="width:100px" aria-label="Passages par an">
   <input type="number" data-cp="ht" min="0" step="any" placeholder="Heures / passage" value="${p.ht==null?'':p.ht}" style="width:130px" aria-label="Heures par passage">
   <span class="small">du</span>${mo(p.m1,'1')}<span class="small">au</span>${mo(p.m2,'2')}
   <input type="number" data-cp="prix" min="0" step="any" placeholder="Prix / passage" value="${p.prix==null?'':p.prix}" style="width:110px" aria-label="Prix par passage (HTVA)"></div>
   <div class="small muted" style="margin-top:4px">${p.how?esc(p.how)+' · ':''}${p.defWin?'<span class="pill w">période par défaut</span> ':''}${miss.length?'<span class="pill w">à compléter : '+miss.join(', ')+'</span> ':''}« ${esc(p.src||'ajouté à la main')} »${(p.dup||[]).length?' · aussi : '+esc(snipT(p.dup[0])):''}</div></div>`}
function cdcContactRow(c,i){return`<div class="ctRow cdcC" data-i="${i}"><input data-cc="name" placeholder="Nom" value="${esc(c.name||'')}" aria-label="Nom"><input data-cc="role" placeholder="Fonction" value="${esc(c.role||'')}" aria-label="Fonction"><input data-cc="email" placeholder="E-mail" value="${esc(c.email||'')}" aria-label="E-mail"><input data-cc="tel" placeholder="Téléphone" value="${esc(c.tel||'')}" aria-label="Téléphone"><button type="button" class="sm ghost" data-ccdel="${i}">Supprimer</button></div>`}
function cdcReadForm(){const f=$('#cdcF'),g=n=>f[n].value.trim(),P=S.cdcP;
  const postes=[...f.querySelectorAll('.cdcP')].map(r=>{const v=k=>r.querySelector(`[data-cp="${k}"]`);const src=P.postes[+r.dataset.i]||{};
    return{...src,on:v('on').checked,act:v('act').value,qtt:v('qtt').value===''?null:Math.round(+v('qtt').value),ht:v('ht').value===''?null:+v('ht').value,m1:+v('m1').value,m2:+v('m2').value,prix:v('prix').value===''?null:+v('prix').value}});
  const contacts=[...f.querySelectorAll('.cdcC')].map(r=>Object.fromEntries([...r.querySelectorAll('[data-cc]')].map(i=>[i.dataset.cc,i.value.trim()]))).filter(c=>c.name||c.email||c.tel);
  return{...P,client:g('client'),site:g('site'),target:f.target.value,adr:g('adr'),cp:g('cp'),ville:g('ville'),zone:f.zone.value,mode:f.mode.value,postes,contacts,team:f.team.value,
    info:{...P.info,arr:f.arr.value,badge:f.badge.value,permis:f.permis.value,permisNote:g('permisNote'),days:[...f.querySelectorAll('[name=day]:checked')].map(x=>+x.value),noticeDays:+g('noticeDays')||0,noticeWho:g('noticeWho'),
      req:[...f.querySelectorAll('[name=req]:checked')].map(x=>({id:x.value})),notes:f.notes.value.split('\n').map(x=>x.trim()).filter(Boolean)}}}
function cdcBind(){const f=$('#cdcF');
  f.cp.addEventListener('input',()=>{const z=D.zones[f.cp.value.trim()];if(z){f.zone.value=z[1];if(!f.ville.value)f.ville.value=z[0]}});
  f.client.addEventListener('change',()=>{const p=cdcReadForm();S.cdcP=p;const m=CLIENTS.find(c=>cdcDe(c).toLowerCase()===cdcDe(p.client).toLowerCase());S.cdcP.clientMatch=m||'';cdcRender()});
  $('#cdcAddP').onclick=()=>{S.cdcP=cdcReadForm();S.cdcP.postes.push({act:'Tonte',qtt:null,ht:null,m1:4,m2:10,on:true,src:'',how:''});cdcRender()};
  $('#cdcAddC').onclick=()=>{S.cdcP=cdcReadForm();S.cdcP.contacts.push({name:'',role:'',email:'',tel:''});cdcRender()};
  $$('[data-ccdel]').forEach(b=>b.onclick=()=>{S.cdcP=cdcReadForm();S.cdcP.contacts.splice(+b.dataset.ccdel,1);cdcRender()});
  f.onsubmit=e=>{e.preventDefault();const p=cdcReadForm();S.cdcP=p;cdcApply(p)}}
function cdcApply(p){
  const err=m=>{$('#cdcErr').textContent=m},now=new Date().toISOString();
  const postes={};p.postes.filter(x=>x.on&&x.qtt>0).forEach(x=>{const m1=Math.min(12,Math.max(1,x.m1||4)),m2=Math.min(12,Math.max(m1,x.m2||10));postes[x.act]={qtt:Math.round(x.qtt),ht:+x.ht||0,m1,m2,...(x.prix!=null?{prix:x.prix}:{})}});
  if(!p.client){err('Indiquez le client.');return}if(!p.site){err('Indiquez le site.');return}
  if(!Object.keys(postes).length){err('Retenez au moins un poste avec un nombre de passages.');return}
  const noH=p.postes.filter(x=>x.on&&x.qtt>0&&!(x.ht>0));if(noH.length){err('Complétez les heures par passage : '+noH.map(x=>x.act).join(', ')+'.');return}
  if(p.target==='new'&&!(parseInt(p.cp,10)>0)){err('Indiquez le code postal du nouveau site.');return}
  err('');let pt;
  if(p.target==='new'){
    pt=Math.max(90000,...D.sites.map(x=>+x.pt||0),...Object.values(ST.sitesAdd).map(x=>+x.pt||0))+1;
    const hAn=Object.values(postes).reduce((a,o)=>a+o.qtt*o.ht,0),np=Object.values(postes).reduce((a,o)=>a+o.qtt,0);
    put('sitesAdd','pt'+pt,{pt,client:p.client,site:p.site,adr:p.adr,cp:parseInt(p.cp,10)||null,ville:p.ville,zone:p.zone,hAn,passages:np,created:now});
    put('marche','pt-'+pt,{pt,client:p.client,site:p.site,postes,updated:now});
  }else{
    pt=+p.target;const m=ST.marche['pt-'+pt]||{pt,client:p.client,site:p.site,postes:{}};
    put('marche','pt-'+pt,{...m,postes:{...(m.postes||{}),...postes},updated:now});
  }
  const k='pt-'+pt,b=ST.besoins[k]||{pt,client:p.client,site:p.site,map:{}},I=p.info,old=b.info||{};
  const info={...old};
  if(I.arr)info.arr=I.arr;if(I.badge)info.badge=I.badge;if(I.permis){info.permis=I.permis;if(I.permisNote)info.permisNote=I.permisNote}
  if(I.days.length)info.days=I.days;
  if(I.notes.length)info.notes=[old.notes,I.notes.join(' · ')].filter(Boolean).join(' · ');
  if(I.req.length)info.reqSkills=[...new Set([...(old.reqSkills||[]),...I.req.map(x=>x.id)])];
  if(p.contacts.length){const have=new Set((Array.isArray(old.contacts)?old.contacts:[]).map(c=>(c.email||c.name||'').toLowerCase()));info.contacts=(Array.isArray(old.contacts)?old.contacts:[]).concat(p.contacts.filter(c=>!have.has((c.email||c.name||'').toLowerCase())))}
  const nb={...b,info};if(p.team)nb.team=p.team;
  if(Object.keys(info).length||p.team)put('besoins',k,nb);
  // client : mode et préavis seulement s'ils ne sont pas déjà renseignés
  const cur=ST.clients[slug(p.client)]||{},ci={...(cur.info||{})};let chg=false;
  if(I.noticeDays&&!ci.noticeDays){ci.noticeDays=I.noticeDays;ci.noticeType=I.noticeType||'ouv';if(I.noticeWho)ci.noticeWho=I.noticeWho;chg=true}
  const mode=p.mode&&!cur.mode?p.mode:cur.mode;
  if(chg||(p.mode&&!cur.mode))put('clients',slug(p.client),{...cur,client:p.client,mode,info:ci,updated:now});
  const id='cdc'+Date.now().toString(36);
  put('cdc',id,{id,name:S.cdcName||'Cahier des charges',text:String(S.cdcText||'').slice(0,150000),client:p.client,site:p.site,pt,postes:Object.keys(postes).length,created:now});
  S.cdcP=null;S.cdcDone={pt,id,client:p.client,site:p.site,keys:Object.keys(postes)};S.mkPt=pt;S.mkYear=PLANYEAR;
  $('#cdcText').value='';$('#cdcRes').innerHTML='';cdcResult();toast('Cahier des charges planifié. Ctrl+Z pour annuler')}
function cdcResult(){
  const el=$('#cdcOut');if(!S.cdcDone){el.innerHTML='';return}
  const d=S.cdcDone,C=ensureCalc();
  const rows=[...C.res.entries()].map(([n,r])=>({p:P.get(n),r})).filter(x=>x.p&&x.p.pt===d.pt&&!x.p.supp);
  const by=new Map();rows.forEach(x=>{const a=by.get(x.p.act)||by.set(x.p.act,{n:0,ok:0,h:0,days:[],who:new Set(),unp:0}).get(x.p.act);a.n++;if(x.r.days&&x.r.days.length){a.ok++;x.r.days.forEach(dd=>{a.days.push(dd.d);(dd.team||[]).forEach(w=>a.who.add(w))});a.h+=+x.p.hTh||0}else a.unp++});
  el.innerHTML=`<div class="card" style="margin-top:14px"><h2 style="margin:0 0 6px">Planning obtenu : ${esc(d.client)} · ${esc(d.site)}</h2>
   ${by.size?`<div class="scroll"><table class="stack"><thead><tr><th>Poste</th><th>Passages planifiés</th><th>Premier / dernier</th><th>Heures</th><th>Ouvriers</th></tr></thead><tbody>${[...by.entries()].map(([a,x])=>{x.days.sort();return`<tr><td><b>${esc(a)}</b></td><td>${x.ok} / ${x.n}${x.unp?` <span class="pill w">${x.unp} non planifié${x.unp>1?'s':''}</span>`:''}</td><td>${x.days.length?dlabY(x.days[0])+' → '+dlabY(x.days.at(-1)):'—'}</td><td>${fh(x.h)}</td><td class="small">${esc([...x.who].slice(0,6).join(', '))}${x.who.size>6?' …':''}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="muted">Aucun passage trouvé pour ce site : vérifiez l’année et les périodes.</p>'}
   <p class="small muted" style="margin:8px 0 0">Les passages sont répartis dans les périodes indiquées, en respectant les jours imposés, les congés, les permis exigés et les journées complètes. <a href="#marche">Voir le marché de ce site</a> · <a href="#planning">Voir le planning</a> · <a href="#clients">Consignes du client</a></p></div>`}
