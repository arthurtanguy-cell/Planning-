const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=x=>Math.round((+x||0)*100)/100;
const fh=h=>r2(h).toLocaleString('fr-BE',{maximumFractionDigits:2})+' h';
const fm=h=>{const m=Math.round((h||0)*60);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const clock=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const MOISL=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const JOURS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const MTYPES=['Véhicule','Camion / benne','Tracteur','Nacelle','Tondeuse autoportée','Tondeuse','Débroussailleuse','Taille-haie','Souffleur','Tronçonneuse','Broyeur','Scarificateur','Pulvérisateur','Remorque','Autre'];
const ACTC={TON:'#2e8b57',FAU:'#2e8b57',SCA:'#2e8b57',DES:'#a07a2c',PUL:'#a07a2c',ENG:'#a07a2c',TAI:'#1f8a8a',ELA:'#1f8a8a',ENT:'#5b6b8c',NET:'#5b6b8c',DEC:'#5b6b8c',FEU:'#5b6b8c',ARR:'#5b6b8c',BEC:'#5b6b8c'};
const DEF={calTol:10,cap:8,pct:100,start:'07:00',pause:30,vBxl:25,vRoute:60,detour:1.3,hop:5,same:8,inclTrav:true,fill:true,pairs:true,pairMin:3,friOn:true,friH:4,depart:'06:00',soloKeep:true,peerAll:true,minDay:7,leafGap:14,s1:4,s2:10,maxS:12,
  rainMm:10,rainH:4,vigMm:4,vigH:2,frostMax:0,frostMin:-2,snowCm:1,gust:75,gustVig:55,heat:35,heatVig:30};
const PLANYEAR=2027;
const SOLO=1.5;// pénalité : saisonnier seul sur un chantier
// dates (UTC)
const P0T=new Map();const P0t=s=>{let t=P0T.get(s);if(t===undefined){const[a,b,c]=s.split('-').map(Number);t=Date.UTC(a,b-1,c);P0T.set(s,t)}return t};const P0=s=>new Date(P0t(s));
const iso=d=>d.toISOString().slice(0,10);
const ADDC=new Map();const add=(s,n)=>{const k=s+'|'+n;let r=ADDC.get(k);if(r===undefined){r=new Date(P0t(s)+n*864e5).toISOString().slice(0,10);ADDC.set(k,r)}return r};
const dow=s=>(P0(s).getUTCDay()+6)%7;
const mon=s=>add(s,-dow(s));
const wno=s=>{const d=P0(s);d.setUTCDate(d.getUTCDate()+3-dow(s));const y=new Date(Date.UTC(d.getUTCFullYear(),0,4));return 1+Math.round(((d-y)/864e5-3+(y.getUTCDay()+6)%7)/7)};
const dlab=s=>{const d=P0(s);return d.getUTCDate()+' '+MOIS[d.getUTCMonth()]};
const dlabY=s=>s?dlab(s)+' '+P0(s).getUTCFullYear():'';
const range=(a,b,we)=>{const o=[];if(!a||!b||a>b)return o;for(let s=a;s<=b&&o.length<400;s=add(s,1))if(we||(dow(s)<5&&!D.feries[s]))o.push(s);return o};
const allDays=(a,b)=>{const o=[];if(!a||!b||a>b)return o;for(let s=a;s<=b&&o.length<400;s=add(s,1))o.push(s);return o};
const now=new Date(),today=iso(new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())));
const slug=s=>String(s).normalize('NFD').replace(/[^\w]+/g,'_').replace(/^_|_$/g,'');
let toastT;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2800)};

let BASEPASS=[];let D,P=new Map(),SITES=new Map(),BASEP=[],PEOPLE=[],ZONES=[],CLIENTS=[];
const ST={chantiers:{},machines:{},besoins:{},conges:{},tournees:{},params:{},personnel:{},realisations:{},marche:{},intemperies:{},plans:{},prestations:{},clients:{},sitesAdd:{},epingles:{},prevenus:{},supp:{},competences:{},skilltypes:{},cecolors:{},cesem:{},chomeco:{},cdc:{}};
const COLLS=Object.keys(ST);
let mode='local',db=null,dl=null;
const S={teamBy:'crew',view:'week',day:null,prMode:null,bulk:[],bulkPt:null,prEdit:null,mkYear:null,tab:'planning',person:'__team',zone:'',week:null,mweek:null,editC:null,editM:null,editE:null};
const PR=()=>{const g=ST.params.general||{};return{...DEF,...g,...(g.pct===50&&!g.pctOk?{pct:100}:{})}};
