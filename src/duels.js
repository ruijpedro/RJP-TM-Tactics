import {parsePositions,rating,suitability,isPlayerAvailable} from './analysis.js';
import {identify} from './preview-scout.js';
import {percent} from './fitness-review.js';
import {coach} from './coach.js';
const valid=n=>Number.isFinite(n)&&n>=1&&n<=20;
const id=p=>String(p.id);
const flank=/^(D|DM|M|OM)[LR]$/;
const metric=(a,b,k)=>valid(a[k])&&valid(b[k])?b[k]-a[k]:null;
const roles=(side,attack)=>(attack?['OM','M','DM']:['D','DM','M']).map(x=>x+side);
export function rivals(roster,preview,probable){
 if(preview?.predicted&&[0,1].includes(preview.side)){
  const ids=identify(preview.predicted,roster).sides[1-preview.side].ids;
  return ids.flatMap(key=>{
   const player=key&&roster.find(p=>id(p)===key);
   if(!player)return [];
   const positions=parsePositions(player.fp);
   if(!positions.length||!positions.every(x=>flank.test(x)&&x.at(-1)===positions[0].at(-1)))return [];
   return [{player,position:positions[0],source:'Antevisão e posição habitual'}];
  });
 }
 return (probable?.starters||[]).filter(s=>flank.test(s.position)).map(s=>({...s,source:'Onze estimado pela RJP'}));
}
function substitute(slot,rival,bank,history,used){
 const a=slot.player,pos=slot.position;
 const eligible=bank.map(x=>x.player).filter(p=>{
  const notes=history.slice(0,2).map(m=>m.playerRatings?.find(x=>x.playerId===id(p)));
  const last=notes[0];
  return !used.has(id(p))&&isPlayerAvailable(p)&&suitability(p,pos)>=0.8
   &&valid(p.pac)&&p.pac-a.pac>=2&&valid(p.mar)&&valid(p.tac)
   &&percent(p.condition)!=null&&p.condition>=85&&!last?.red&&last?.yellow!==2
   &&!(notes.length===2&&notes.every(x=>x?.rating<5&&(x.minutes??90)>=30))
   &&(!valid(a.mar)||p.mar>=a.mar-2)&&(!valid(a.tac)||p.tac>=a.tac-2);
 });
 return eligible.map(p=>({p,delta:rating(p,pos)-rating(a,pos),gap:rival.pac-p.pac}))
  .filter(x=>x.delta>=-5&&x.gap<3)
  .sort((x,y)=>y.delta-x.delta||x.gap-y.gap)[0];
}
export function flankReport(lineup,opponents,manual={},history=[],pool=[]){
 if(!lineup?.starters)return [];
 const used=new Set(lineup.starters.map(x=>id(x.player)));
 const rotations=coach(history,pool,lineup);
 for(const r of rotations)if(r.alternative)used.add(id(r.alternative.p));
 const reports=[];
 for(const side of ['L','R']){
  const mirror=side==='L'?'R':'L';
  const slot=roles(side,false).map(pos=>lineup.starters.find(s=>s.position===pos)).find(Boolean);
  const candidates=opponents.filter(x=>roles(mirror,true).includes(x.position)&&valid(x.player.pac))
   .sort((a,b)=>b.player.pac-a.player.pac);
  const threat=valid(manual?.[mirror]?.pac)?{player:manual[mirror],source:'Observação manual'}:candidates[0];
  const wing=roles(side,true).slice(0,2).map(pos=>lineup.starters.find(s=>s.position===pos)).find(Boolean);
  const back=opponents.find(x=>x.position==='D'+mirror);
  const edge=wing&&back?metric(back.player,wing.player,'pac'):null;
  const attack=edge>=3?{wing:wing.player,back:back.player,edge,source:back.source}:null;
  const gap=slot&&threat?metric(slot.player,threat.player,'pac'):null;
  reports.push({side,mirror,slot,threat,gap,attack,risks:[]});
 }
 for(const r of [...reports].sort((a,b)=>(b.gap??-99)-(a.gap??-99))){
  if(!r.slot||!r.threat)continue;
  const a=r.slot.player,b=r.threat.player;
  for(const [k,label] of [['str','força'],['sta','resistência']]){
   if(metric(a,b,k)>=3)r.risks.push(label+' '+a[k]+' contra '+b[k]);
  }
  if(r.gap==null||r.gap<3)continue;
  const planned=rotations.find(x=>id(x.p)===id(a))?.alternative;
  if(planned){
   r.rotation=planned.p;
   continue;
  }
  r.swap=substitute(r.slot,b,lineup.bench||[],history,used);
  if(r.swap)used.add(id(r.swap.p));
 }
 return reports;
}
