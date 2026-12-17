import {analyzeFormation,compareFormations,parsePositions,rawScore,suitability} from './analysis.js';
const number=v=>v==null||v===''?null:Number.isFinite(Number(v))?Number(v):null;
export function simulateSales(roster,ids,custom=[],opts={},baseline=null){
 const before=baseline||compareFormations(roster,custom,opts)[0];const removed=new Set(ids.map(String));const remaining=roster.filter(p=>!removed.has(String(p.id)));
 const after=before?analyzeFormation(remaining,before.name,custom,opts):null;
 const changes=before&&after?before.starters.map((s,i)=>({position:s.position,before:s.player,after:after.starters[i].player,delta:after.starters[i].score-s.score})).filter(s=>s.before.id!==s.after.id):[];
 return {before,after,changes,loss:before&&after?before.average-after.average:null,benchLoss:before&&after?before.bench.length-after.bench.length:null,remaining:remaining.length,valid:!!after};
}
export function directorReport(roster,custom=[],opts={},profiles={}){
 const baseline=compareFormations(roster,custom,opts)[0];if(!baseline)return {baseline:null,players:[]};
 const players=roster.map(p=>{
 const meta=profiles[p.id]||{};const roles=parsePositions(p.fp);const successors=roles.map(position=>({position,players:roster.filter(q=>q.id!==p.id&&!q.excluded&&parsePositions(q.fp).includes(position)).map(q=>({player:q,score:rawScore(q,position),younger:q.age>0&&p.age>0&&q.age<p.age})).filter(q=>q.score>=rawScore(p,position)-8).sort((a,b)=>b.score-a.score)}));
 const covered=roles.length>0&&successors.every(r=>r.players.length>=2);
 const sim=simulateSales(roster,[p.id],custom,opts,baseline);
 const mature=meta.development==='complete'||(p.age>=27&&meta.development!=='growing');
 const buy=number(meta.buy),sale=number(meta.sale),wage=number(meta.wage),fee=number(meta.fee),paid=number(meta.paid);
 const profit=buy!==null&&sale!==null&&fee!==null&&paid!==null?sale*(1-fee/100)-buy-paid:null;
 const alternative=roles.includes('GK')?[]:['DC','DL','DR','DMC','DML','DMR','MC','ML','MR','OMC','OML','OMR','F'].filter(r=>!roles.includes(r)&&suitability(p,r)>=.8).map(position=>({position,score:rawScore(p,position)})).sort((a,b)=>b.score-a.score).slice(0,2);
 const safe=covered&&sim.valid&&sim.loss<=.7&&sim.benchLoss<=0;
 const action=safe&&mature?'Preparar venda':safe?'Avaliar venda':p.age>0&&p.age<=23&&meta.development!=='complete'?'Desenvolver':'Manter';
 return {player:p,action,successors,sim,mature,covered,profit,wage,alternative,meta,confidence:meta.development?'Relatório registado':'Idade: indicador indireto; potencial desconhecido'};
 });return {baseline,players:players.sort((a,b)=>Number(b.action==='Preparar venda')-Number(a.action==='Preparar venda')||(a.sim.loss??999)-(b.sim.loss??999))};
}
