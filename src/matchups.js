import {parsePositions,POSITION_NAMES,isPlayerAvailable,rating,suitability} from './analysis.js';
import {identify} from './preview-scout.js';
import {coach} from './coach.js';
import {percent} from './fitness-review.js';
const valid=n=>Number.isFinite(n)&&n>=1&&n<=20;
const id=p=>String(p.id);
const groups={A:['F'],D:['DC','DL','DR'],MD:['DMC','DML','DMR'],M:['MC','ML','MR'],MO:['OMC','OML','OMR'],GR:['GK']};
const needs={F:['pac','str','hea','fin'],DC:['pac','str','hea','mar'],DMC:['tac','pos','str'],OMC:['tec','pas','pac'],MC:['tec','pas','tac']};
export const profileFields=pos=>needs[pos]||['pac','sta','str'];
export function profiles(preview,roster){
 if(!preview?.predicted||![0,1].includes(preview.side))return [];
 const side=1-preview.side,ids=identify(preview.predicted,roster).sides[side].ids;
 return preview.predicted.sides[side].starters.flatMap((line,i)=>{
  const [rawRole,name]=line.split(' · ');
  const role=rawRole==='DM'?'MD':rawRole;
  if(!name||!groups[role]||role==='GR')return [];
  const key=i+'|'+line;
  const stored=preview.observed?.[key];
  const found=ids[i]&&roster.find(p=>id(p)===ids[i]);
  const positions=found?parsePositions(found.fp).filter(pos=>groups[role].includes(pos)):[];
  const position=groups[role].includes(stored?.position)?stored.position:positions.length===1?positions[0]:role==='A'?'F':'';
  const player={...found,name:found?.name||name};
  for(const k of profileFields(position))if(valid(stored?.[k]))player[k]=stored[k];
  const missing=position?profileFields(position).filter(k=>!valid(player[k])):['position'];
  return [{key,player,position,options:groups[role],missing,role,source:stored?.position?'Perfil revisto':'Antevisão e posição habitual',later:!!stored?.later}];
 }).sort((a,b)=>['A','MO','D','MD','M'].indexOf(a.role)-['A','MO','D','MD','M'].indexOf(b.role));
}
export function saveProfile(preview,item,data){
 if(!item)throw Error('Volta a abrir a antevisão.');
 const saved={};
 if(data.later)saved.later=true;
 else{
  if(!item.options.includes(data.position)||!Object.hasOwn(POSITION_NAMES,data.position))throw Error('Confirma a posição.');
  saved.position=data.position;
  for(const k of profileFields(saved.position)){
   if(!data[k])continue;
   const value=Number(data[k]);
   if(!valid(value)||!Number.isInteger(value))throw Error('Usa atributos entre 1 e 20.');
   saved[k]=value;
  }
 }
 preview.observed={...preview.observed,[item.key]:data.later?{...preview.observed?.[item.key],later:true}:saved};
}
const rules=[
 ['DC','F',[['pac','pac','Baixa a linha e protege o espaço nas costas.'],['hea','hea','Coloca o melhor cabeceador na marcação e fecha os cruzamentos.'],['str','str','Evita duelos isolados e aproxima o segundo central.'],['mar','fin','Aperta a marcação na área e corta o último passe.']]],
 ['DMC','OMC',[['tac','tec','Protege a zona entre linhas e limita as receções de frente.'],['pos','pas','Fecha as linhas de passe antes de pressionar.']]],
 ['F','DC',[['pac','pac','Joga em profundidade nas costas do central.'],['hea','hea','Procura cruzamentos para este avançado.'],['fin','mar','Procura desmarcações na área.']]],
 ['OMC','DMC',[['tec','tac','Procura o um contra um entre linhas.'],['pas','pos','Explora passes verticais.']]]
];
export function central(lineup,opponents,flanks=[],history=[],pool=[]){
 if(!lineup?.starters)return [];
 const used=new Set(lineup.starters.map(x=>id(x.player)));
 for(const x of coach(history,pool,lineup))if(x.alternative)used.add(id(x.alternative.p));
 for(const x of flanks)if(x.swap)used.add(id(x.swap.p));
 const entries=[];
 for(const [role,other,metrics] of rules){
  const attacking=['F','OMC'].includes(role);
  const own=lineup.starters.filter(x=>x.position===role);
  const slots=own.length?own:(['DMC','OMC'].includes(role)?lineup.starters.filter(x=>x.position==='MC'):[]);
  const options=[];
  for(const slot of slots)for(const rival of opponents.filter(x=>x.position===other)){
   for(const [k,q,tip] of metrics){
    const value=slot.player[k],vs=rival.player[q];
    if(!valid(value)||!valid(vs))continue;
    const gap=attacking?value-vs:vs-value;
    if(gap>=3)options.push({slot,rival,k,q,tip,gap,attacking});
   }
  }
  if(options.length)entries.push(options.sort((a,b)=>b.gap-a.gap)[0]);
 }
 const replaced=new Set();
 for(const x of entries.sort((a,b)=>b.gap-a.gap)){
  const {player:a,position}=x.slot;
  if(x.attacking||replaced.has(id(a)))continue;
  const candidates=(lineup.bench||[]).map(s=>s.player).filter(p=>{
   const notes=history.slice(0,2).map(m=>m.playerRatings?.find(r=>r.playerId===id(p)));
   return !used.has(id(p))&&isPlayerAvailable(p)&&suitability(p,position)>=0.8&&percent(p.condition)>=85&&
    !notes[0]?.red&&notes[0]?.yellow!==2&&!(notes.length===2&&notes.every(n=>n?.rating<5&&(n.minutes??90)>=30))&&
    valid(p[x.k])&&p[x.k]>=a[x.k]+2&&['mar','tac','pos'].every(k=>!valid(a[k])||(valid(p[k])&&p[k]>=a[k]-2))&&
    rating(p,position)>=rating(a,position)-5;
  }).sort((p,q)=>rating(q,position)-rating(p,position));
  if(candidates.length){
   x.swap=candidates[0];used.add(id(x.swap));replaced.add(id(a));
  }
 }
 return entries;
}
export function deadBalls(lineup){
 const players=(lineup?.starters||[]).filter(s=>s.position!=='GK'&&isPlayerAvailable(s.player)).map(s=>s.player);
 const best=(key,skip)=>players.filter(p=>valid(p[key])&&(!skip||id(p)!==id(skip))).sort((a,b)=>b[key]-a[key]);
 const taker=best('set')[0];
 return {taker,targets:best('hea',taker).slice(0,2)};
}
