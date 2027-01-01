import {parsePositions,rawScore} from './analysis.js';
export function valuationScenarios(meta={}){
 const base=Number(meta.sale);if(!Number.isFinite(base)||base<=0)return null;
 const rates=[meta.lowRate,meta.midRate,meta.highRate].map(v=>v==null||v===''?null:Number(v));
 if(rates.some(v=>v===null||!Number.isFinite(v)||v< -100)||rates[0]>rates[1]||rates[1]>rates[2])return null;
 return [1,2,3].map(season=>({season,low:base*(1+rates[0]/100)**season,mid:base*(1+rates[1]/100)**season,high:base*(1+rates[2]/100)**season}));
}
export function renewalPlan(roster,profiles={},formation=[]){
 const roles=[...new Set(formation)];return [1,2,3].map(season=>({season,positions:roles.map(position=>{
 const required=formation.filter(r=>r===position).length;
 const candidates=roster.filter(p=>!p.excluded&&parsePositions(p.fp).includes(position)).map(p=>({id:p.id,name:p.name,age:p.age>0?p.age+season:null,score:rawScore(p,position),development:profiles[p.id]?.development||'unknown'})).sort((a,b)=>b.score-a.score);
 const younger=candidates.filter(p=>p.age!==null&&p.age<30);
 return {position,required,depth:candidates.length,successors:younger.slice(0,required+1),review:candidates.filter(p=>p.age!==null&&p.age>=30),risk:younger.length<required+1?'Rever cobertura':'Monitorizar'};
 })}));
}
