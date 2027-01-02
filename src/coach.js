import {POSITION_WEIGHTS,LABELS,parsePositions,suitability,rating,unavailableReason} from './analysis.js';
import {percent} from './fitness-review.js';

const id=p=>String(p.id);
const scores=(m,p)=>m?.playerRatings?.find(r=>r.playerId===id(p));
const short=r=>r?.minutes!=null&&r.minutes<30;
const low=r=>r&&r.rating<5&&!short(r);
const tired=p=>percent(p.condition)!=null&&percent(p.condition)<85;
const unavailable={lesionado:'lesionado',suspenso:'suspenso',excluido:'excluído'};
export function training(p,pos){
 const weights=POSITION_WEIGHTS[pos]||{};
 const skill=Object.entries(weights).filter(([k])=>p[k]>0&&p[k]<12)
  .sort(([a,x],[b,y])=>y*(12-p[b])-x*(12-p[a]))[0]?.[0];
 return skill?{name:LABELS[skill],value:p[skill]}:null;
}
export function coach(history,roster,lineup){
 const [match,previous]=history;
 if(!match)return [];
 const starters=lineup?.starters||[],bench=lineup?.bench||[];
 const selected=new Set(starters.map(x=>id(x.player)));
 const used=new Set();
 const result=[];
 for(const p of roster){
  const slot=starters.find(x=>id(x.player)===id(p));
  const last=scores(match,p),prev=scores(previous,p);
  if(!last&&!slot)continue;
  const pos=slot?.position||parsePositions(p.fp)[0];
  const values=history.map(m=>scores(m,p)?.rating).filter(Number.isFinite).slice(0,5);
  const average=values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
  const reason=unavailableReason(p);
  const repeat=low(last)&&low(prev);
  const fitness=percent(p.condition);
  let action='Manter sob observação',priority=0;
  if(reason){priority=6;action='Fora das opções · '+unavailable[reason];}
  else if(last?.red||last?.yellow===2){priority=5;action='Confirmar suspensão no TM antes de convocar';}
  else if(tired(p)){priority=4;action='Ponderar descanso ou menos minutos · condição atual abaixo de 85%';}
  else if(repeat){priority=3;action='Rever titularidade · duas notas seguidas abaixo de 5';}
  else if(short(last)){priority=1;action='Apenas '+last.minutes+' min · aguardar mais tempo de jogo para avaliar';}
  else if(low(last)){priority=2;action='Rever a função · uma nota baixa não basta para trocar';}
  else if(last?.rating>=7){action=slot?'Manter a função se estiver disponível':'Considerar no próximo onze';}
  else if(!last&&slot)action='Sem nota no último jogo';
  const skill=training(p,pos);
  result.push({p,pos,slot:!!slot,priority,action,fitness,values,average,skill,last});
 }
 result.sort((a,b)=>b.priority-a.priority||(a.last?.rating??11)-(b.last?.rating??11));
 // O banco já pertence à convocatória, logo a troca preserva a quota.
 for(const row of result){
  if(row.priority<3||!row.slot||!row.pos)continue;
  const candidates=bench.map(x=>x.player).filter(p=>{
   const r=scores(match,p);
   return !used.has(id(p))&&!selected.has(id(p))&&!unavailableReason(p)&&!tired(p)
    &&!r?.red&&r?.yellow!==2&&!(low(r)&&low(scores(previous,p)))&&suitability(p,row.pos)>=0.65;
  }).map(p=>({p,index:rating(p,row.pos),fitness:percent(p.condition)}))
    .filter(x=>x.index>0).sort((a,b)=>b.index-a.index);
  if(candidates.length){
   row.alternative=candidates[0];
   row.delta=candidates[0].index-rating(row.p,row.pos);
   used.add(id(candidates[0].p));
  }
 }
 return result;
}
