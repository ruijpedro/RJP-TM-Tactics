/**
 * Diagnóstico local e NÃO persistente da importação Trophy Manager.
 * Nunca guardar conteúdo completo da página, credenciais, cookies, query ou hash.
 * Informações sobre resultados só são confirmadas pelo utilizador.
 */
const clip=(x,n)=>String(x??'').trim().slice(0,n);
export function inspectTMExtraction(type,parsed){
 if(type==='preview'){
  const fields={adversario:Boolean(parsed?.opponent),data:Boolean(parsed?.date),local:['casa','fora'].includes(parsed?.venue)};
  const missing=Object.entries(fields).filter(([,v])=>!v).map(([k])=>k);
  return {type,complete:!missing.length,fields,missing,
   message:missing.length?'A página foi recebida, mas há campos por confirmar: '+missing.join(', ')+'.':'Adversário, data e local reconhecidos; confirma-os antes de guardar.'};
 }
 if(type==='post'){
  const fields={resultado:Number.isInteger(parsed?.homeGoals)&&Number.isInteger(parsed?.awayGoals),
   equipas:Boolean(parsed?.homeTeam)&&Boolean(parsed?.awayTeam),
   data:Boolean(parsed?.date),local:['casa','fora'].includes(parsed?.suggestedVenue)};
  const missing=Object.entries(fields).filter(([,v])=>!v).map(([k])=>k);
  return {type,complete:!missing.length,fields,missing,
   message:missing.length?'Relatório recebido, mas há campos por confirmar: '+missing.join(', ')+'.':'Resultado, equipas, data e local reconhecidos; confirma-os antes de guardar.'};
 }
 throw Error('Tipo de importação desconhecido.');
}
export function importedSourceSummary(payload){
 const title=clip(payload?.title,110);
 let path='';
 try{
  const u=new URL(String(payload?.url||''));
  if(u.protocol==='https:'&&['trophymanager.com','www.trophymanager.com'].includes(u.hostname))
   path=clip(u.pathname,150);
 }catch{}
 const length=clip(payload?.text,30000).length;
 return {title,path,textLength:length};
}
export function pendingTMIntent(raw,{now=Date.now(),ttlMs=60*60*1000}={}){
 try{
  const value=typeof raw==='string'?JSON.parse(raw):raw;
  const age=now-Number(value?.createdAt);
  if(!Number.isFinite(age)||age<0||age>ttlMs)return null;
  if(['preview','post'].includes(value?.type))return {type:value.type,createdAt:Number(value.createdAt)};
  if(typeof value?.matchId==='string'&&value.matchId.length<100)return {matchId:value.matchId,createdAt:Number(value.createdAt)};
 }catch{}
 return null;
}
