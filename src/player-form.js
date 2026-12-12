/**
 * Histórico individual por jogo. Distingue a nota TM (0–10) do índice tático
 * calculado pela RJP (0–100), que não é um prognóstico da nota do jogo.
 */
import {isPlayerAvailable,parsePositions,rating,suitability,POSITIONS} from './analysis.js';
const clip=(v,n)=>String(v??'').trim().slice(0,n);
export function normalizePlayerMatchRating(input){
 if(!input||typeof input!=='object')throw Error('Avaliação de jogador inválida.');
 const playerId=clip(input.playerId,95);
 const playerName=clip(input.playerName,95);
 if(!playerId||!playerName)throw Error('Confirma o jogador avaliado.');
 if(input.rating==null||String(input.rating).trim()==='')throw Error('Introduz a classificação do jogo.');
 const ratingValue=Number(String(input.rating).replace(',','.'));
 if(!Number.isFinite(ratingValue)||ratingValue<0||ratingValue>10||Math.round(ratingValue*10)!==ratingValue*10)
  throw Error('A nota do jogo tem de ser entre 0 e 10, com uma casa decimal.');
 const origin=['manual','tm-confirmado','texto-confirmado'].includes(input.origin)?input.origin:'manual';
 return {playerId,playerName,rating:ratingValue,origin};
}
export function sanitizePlayerMatchRatings(input,{limit=30}={}){
 if(!Array.isArray(input))return [];
 const output=[],seen=new Set();
 for(const x of input.slice(0,100)){
  try{
   const rating=normalizePlayerMatchRating(x);
   if(seen.has(rating.playerId))continue;
   seen.add(rating.playerId);output.push(rating);
   if(output.length>=limit)break;
  }catch{ /* Backups antigos não devem bloquear os resultados. */ }
 }
 return output;
}
export function playerFormHistory(matches,playerId){
 const id=clip(playerId,95);
 if(!id||!Array.isArray(matches))return [];
 const rows=[];
 const seen=new Set();
 for(const match of matches){
  if(!match?.id||seen.has(String(match.id)))continue;
  const r=(Array.isArray(match.playerRatings)?match.playerRatings:[]).find(x=>String(x?.playerId)===id);
  if(!r)continue;
  try{
   const clean=normalizePlayerMatchRating(r);
   seen.add(String(match.id));
   rows.push({matchId:String(match.id),date:String(match.date||''),opponent:String(match.opponent||''),
    ...clean});
  }catch{}
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||b.matchId.localeCompare(a.matchId));
}
/** Alerta se as duas últimas notas associadas a dois jogos distintos forem <5.
 * Isto NÃO prova que o jogador tenha tido duas más prestações consecutivas
 * em todos os jogos: podem faltar classificações de partidas intermédias.
 */
export function assessPlayerForm(matches,playerId,{threshold=5}={}){
 const rows=playerFormHistory(matches,playerId);
 const lastTwo=rows.slice(0,2);
 const alert=lastTwo.length===2&&lastTwo.every(x=>x.rating<threshold);
 const avg=rows.length?rows.reduce((n,x)=>n+x.rating,0)/rows.length:null;
 return {playerId:String(playerId),gamesRated:rows.length,average:avg,
  lastTwo,alert,lowCount:lastTwo.filter(x=>x.rating<threshold).length,
  caveat:'Alerta com base nas últimas duas notas registadas, não necessariamente nos dois últimos jogos da equipa. É preciso confirmar adversários, minutos e posição.'};
}
export function recommendRotation(player,roster,{position,limit=3}={}){
 if(!player||!Array.isArray(roster))return {position:null,candidates:[],reason:'Jogador por identificar no plantel.'};
 const natural=parsePositions(player.fp);
 const chosen=position&&POSITIONS.includes(position)?position:(natural[0]||null);
 if(!chosen)return {position:null,candidates:[],reason:'Posição sem dados suficientes.'};
 const candidates=roster.filter(x=>String(x.id)!==String(player.id)&&isPlayerAvailable(x)&&suitability(x,chosen)>=0.65)
  .map(x=>({id:String(x.id),name:x.name,position:chosen,fit:suitability(x,chosen),index:rating(x,chosen),
   natural:parsePositions(x.fp).includes(chosen)}))
  .sort((a,b)=>b.index-a.index||b.fit-a.fit||a.name.localeCompare(b.name,'pt'))
  .slice(0,Math.max(1,Math.min(5,limit)));
 return {position:chosen,candidates,reason:candidates.length?'Candidatos elegíveis por compatibilidade posicional e índice RJP.':'Sem alternativas disponíveis compatíveis com esta posição.'};
}
export function rotationAlerts(matches,roster,{limit=12}={}){
 if(!Array.isArray(roster))return [];
 return roster.map(p=>({player:p,form:assessPlayerForm(matches,p.id)}))
  .filter(x=>x.form.alert)
  .sort((a,b)=>a.form.lastTwo[0].date<b.form.lastTwo[0].date?1:-1)
  .slice(0,limit);
}
