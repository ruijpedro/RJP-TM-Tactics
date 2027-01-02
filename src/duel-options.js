import {POSITION_WEIGHTS,rating,suitability,isPlayerAvailable} from './analysis.js';
import {percent} from './fitness-review.js';
import {opponentPlan} from './opponent-plan.js';

const valid=v=>Number.isInteger(v)&&v>=1&&v<=20;
const id=p=>String(p.id);
const same=(a,b)=>a.x===b.x&&a.k===b.k&&a.q===b.q;
function available(p,history){
 if(!isPlayerAvailable(p)||!(percent(p.condition)>=85))return false;
 const notes=history.slice(0,2).map(m=>m.playerRatings?.find(r=>String(r.playerId)===id(p)));
 return !notes[0]?.red&&notes[0]?.yellow!==2&&!(notes.length===2&&notes.every(r=>r?.rating!=null&&r.rating<5&&(r.minutes??90)>=30));
}
// Cada hipótese altera apenas uma posição do onze original.
export function duelOptions(slots,lineup,plan,threat,history=[]){
 const a=threat.own,q=threat.q;
 const slot=lineup.starters.find(s=>s.player===a);
 if(!slot||threat.diff<3)return [];
 const pos=slot.position,weights=POSITION_WEIGHTS[pos]||{};
 const keys=Object.keys(weights).filter(k=>valid(a[k]));
 const occupied=new Set(lineup.starters.map(s=>id(s.player)));
 const options=[];
 for(const {player:p} of lineup.bench||[]){
  if(!p||occupied.has(id(p))||!available(p,history)||suitability(p,pos)<0.8)continue;
  if(!valid(p[q])||p[q]-a[q]<2||keys.some(k=>!valid(p[k])))continue;
  if(['mar','tac','pos'].some(k=>valid(a[k])&&(!valid(p[k])||a[k]-p[k]>2)))continue;
  const delta=rating(p,pos)-rating(a,pos);
  if(!Number.isFinite(delta)||delta< -5)continue;
  const starters=lineup.starters.map(s=>s===slot?{...slot,player:p}:s);
  const after=opponentPlan(slots,{starters}).duels;
  const risks=after.filter(r=>r.diff>0&&!plan.duels.some(b=>same(b,r)&&b.diff>=r.diff));
  const lost=plan.duels.filter(b=>b.diff<0&&!after.some(r=>same(b,r)&&r.diff<0));
  const losses=keys.filter(k=>a[k]>p[k]).sort((i,j)=>(a[j]-p[j])*weights[j]-(a[i]-p[i])*weights[i]);
  options.push({p,pos,delta,risks,lost,losses,gap:threat.x.player[threat.k]-p[q],adapted:suitability(p,pos)<1});
 }
 return options.sort((a,b)=>a.risks.length-b.risks.length||Number(a.gap>=3)-Number(b.gap>=3)||a.lost.length-b.lost.length||b.delta-a.delta||a.gap-b.gap).slice(0,2);
}
