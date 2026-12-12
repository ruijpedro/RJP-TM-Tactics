/**
 * Auditoria pré/pós-jogo da RJP TM Tactics.
 * Guarda o onze e o índice recomendados no momento da decisão.
 * Não reproduz o motor oficial do Trophy Manager nem prova causalidade.
 */
const clip=(v,max)=>String(v??'').trim().slice(0,max);
const goodDate=v=>{
 const s=clip(v,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
};
export function normalizeMatchPlan(raw){
 if(!raw||typeof raw!=='object')throw Error('Plano inválido.');
 const id=clip(raw.id,95),opponent=clip(raw.opponent,95),matchDate=clip(raw.matchDate,10);
 const formation=clip(raw.formation,45),capturedAt=clip(raw.capturedAt,30);
 const index=Number(raw.index);
 if(!id||opponent.length<2||!goodDate(matchDate)||!formation)throw Error('Completa o adversário, data e formação.');
 if(!Number.isFinite(index)||index<0||index>100)throw Error('Índice recomendado inválido.');
 const starters=Array.isArray(raw.starters)?raw.starters:[];
 if(starters.length!==11)throw Error('O plano precisa de onze jogadores.');
 const seen=new Set(),normalized=[];
 for(const rawPlayer of starters){
  const playerId=clip(rawPlayer?.id,95),name=clip(rawPlayer?.name,90),position=clip(rawPlayer?.position,12);
  const score=Number(rawPlayer?.score);
  if(!playerId||!name||!position||seen.has(playerId)||!Number.isFinite(score)||score<0||score>100)
   throw Error('O onze contém jogadores duplicados ou dados inválidos.');
  seen.add(playerId);normalized.push({id:playerId,name,position,score});
 }
 return {id,opponent,matchDate,formation,index,starters:normalized,capturedAt};
}
export function createMatchPlan({id,opponent,matchDate,lineup,capturedAt=new Date().toISOString()}){
 if(!lineup?.starters?.length)throw Error('Não há onze recomendado.');
 return normalizeMatchPlan({
  id,opponent,matchDate,capturedAt,
  formation:lineup.name,index:lineup.average,
  starters:lineup.starters.map(x=>({id:x.player?.id,name:x.player?.name,position:x.position,score:x.score}))
 });
}
export function sanitizeMatchPlans(input,{limit=60}={}){
 if(!Array.isArray(input))return [];
 const output=[],seen=new Set();
 for(const x of input.slice(0,200)){
  try{
   const p=normalizeMatchPlan(x);
   if(seen.has(p.id))continue;
   seen.add(p.id);output.push(p);
  }catch{ /* ignorar apenas o plano inválido, nunca apagar o plantel */ }
 }
 return output.sort((a,b)=>b.matchDate.localeCompare(a.matchDate)||b.id.localeCompare(a.id)).slice(0,limit);
}
/** Confere apenas se o sistema tático recomendado coincidiu com o utilizado.
 * A escala 0–100 é uma estimativa interna e não se confronta com golos reais.
 */
export function evaluateMatchPlans(plans,matches){
 const saved=sanitizeMatchPlans(plans);
 const byId=new Map(saved.map(p=>[p.id,p]));
 const used=new Set();
 const linked=[];
 for(const m of Array.isArray(matches)?matches:[]){
  const p=byId.get(m?.planId);
  if(!p||used.has(p.id))continue;
  used.add(p.id);
  const usedFormation=clip(m.formation,45);
  linked.push({
   planId:p.id,opponent:clip(m.opponent,95),matchDate:m.date,
   recommended:p.formation,used:usedFormation,
   followedFormation:p.formation===usedFormation,
   indexAtDecision:p.index,result:`${m.gf}–${m.ga}`,
   outcome:m.gf>m.ga?'vitória':m.gf===m.ga?'empate':'derrota'
  });
 }
 const followed=linked.filter(x=>x.followedFormation).length;
 return {total:saved.length,linked:linked.length,pending:saved.length-linked.length,
  followed,changed:linked.length-followed,
  rows:linked.sort((a,b)=>String(b.matchDate).localeCompare(String(a.matchDate))),
  note:'A coincidência de formação não confirma que os onze titulares tenham sido os mesmos nem demonstra impacto causal da recomendação.'};
}
