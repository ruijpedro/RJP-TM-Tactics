export function percent(v){
 if(v==null||!['string','number'].includes(typeof v)||String(v).trim()==='')return null;
 const n=Number(String(v).replace(',','.'));
 return Number.isFinite(n)&&n>=0&&n<=100?n:null;
}
export function planFitness(players){
 if(!Array.isArray(players))return [];
 return players.filter(p=>p?.id!=null&&percent(p.condition)!=null).slice(0,150)
  .map(p=>({id:String(p.id).slice(0,95),condition:percent(p.condition)}));
}
export function atMatch(match,row,plans){
 const exact=percent(row.fitness);
 if(exact!=null)return {value:exact,source:'jogo'};
 const plan=match.planId&&plans.find(p=>p.id===match.planId&&p.matchDate===match.date&&p.opponent.trim().toLowerCase()===match.opponent.trim().toLowerCase());
 const value=percent(plan?.fitness?.find(p=>p.id===String(row.playerId))?.condition);
 return {value,source:value==null?'':'plano'};
}
export function reviewFitness(match,row,history,plans,player){
 const {value,source}=atMatch(match,row,plans);
 const rated=history.filter(m=>m.id===match.id||m.date<match.date)
  .map(m=>({m,r:m.playerRatings?.find(x=>x.playerId===row.playerId)})).filter(x=>x.r);
 const points=rated.map(({m,r})=>({...atMatch(m,r,plans),note:r.rating})).filter(x=>source&&x.source===source);
 const low=points.filter(x=>x.value<90),high=points.filter(x=>x.value>=90);
 const avg=a=>a.reduce((s,x)=>s+x.note,0)/a.length;
 const compare=low.length>=2&&high.length>=2?{low:avg(low),high:avg(high),nLow:low.length,nHigh:high.length}:null;
 const skills=[['Resistência',player?.sta],['Força',player?.str],['Velocidade',player?.pac]]
  .filter(([,n])=>Number.isFinite(n)&&n>=1&&n<=20);
 const weakest=[...skills].sort((a,b)=>a[1]-b[1])[0];
 const tips=[];
 if(row.red)tips.push('Confirma a suspensão no TM antes de o convocar.');
 if(row.rating<5){
  if(value!==null&&value<90)tips.push('Nota baixa com condição abaixo de 90%. Verifica a recuperação e pondera reduzir os minutos.');
  else tips.push('Revê a posição, a função e os minutos jogados antes de mudar o treino.');
  if(weakest&&weakest[1]<12)tips.push('Prioridade física a avaliar no treino · '+weakest[0].toLowerCase()+' ('+weakest[1]+'/20).');
 }else if(value!==null&&value<90)tips.push('Verifica a recuperação antes de repetir a carga.');
 if(compare&&compare.high-compare.low>=0.5)tips.push('As notas foram inferiores com menos de 90%. Compara também a posição e a dificuldade dos jogos.');
 if(!tips.length&&row.rating>=7)tips.push('Boa nota. Mantém a função como referência se estiver disponível.');
 return {value,source,compare,skills,tips};
}
