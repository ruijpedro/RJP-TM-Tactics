import {percent} from './fitness-review.js';
import {details} from './post-analysis.js';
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
 const fitness=percent(input.fitness);
 return {playerId,playerName,rating:ratingValue,origin,...details(input),...(fitness==null?{}:{fitness})};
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
/** Duas notas <5 desencadeiam análise, mas NÃO são evidência suficiente
 * de baixo rendimento nos dois últimos jogos realmente disputados.
 * Sinalizamos resultados da equipa posteriores/entre as notas sem avaliação,
 * sem presumir sequer que o atleta entrou em campo nessas partidas.
 */
export function assessPlayerForm(matches,playerId,{threshold=5}={}){
 const rows=playerFormHistory(matches,playerId);
 const lastTwo=rows.slice(0,2);
 const alert=lastTwo.length===2&&lastTwo.every(x=>x.rating<threshold&&(x.minutes??90)>=30);
 const avg=rows.length?rows.reduce((n,x)=>n+x.rating,0)/rows.length:null;
 const all=Array.isArray(matches)?matches:[];
 const betweenAndNewer=lastTwo.length===2?all.filter(m=>{
  if(!m?.date||!m?.id||lastTwo.some(x=>x.matchId===String(m.id)))return false;
  // Jogos sem nota na mesma data também impedem afirmar uma sequência.
  return m.date>=lastTwo[1].date;
 }):[];
 const missingKnownStarts=betweenAndNewer.filter(m=>Array.isArray(m.actualStarters)&&m.actualStarters.some(p=>String(p.id)===String(playerId))).length;
 const gaps=betweenAndNewer.length;
 const status=!alert?'sem-alerta':gaps>0?'confirmar-registos':'rever-titularidade';
 return {playerId:String(playerId),gamesRated:rows.length,average:avg,
  lastTwo,alert,lowCount:lastTwo.filter(x=>x.rating<threshold).length,
  gapGames:gaps,missingKnownStarts,status,
  coverage:gaps>0?'incompleta':'sem-lacunas-no-historico',
  caveat:gaps>0?
   'Há jogos posteriores ou intermédios da equipa sem nota deste jogador. Verifica se jogou e importa essas classificações antes de concluir uma sequência de mau rendimento.':
   'Duas últimas notas registadas abaixo do limiar. Confirma posição, minutos e adversários; o histórico pode não conter todos os jogos da época.'};
}
export function recommendRotation(player,roster,{position,limit=3}={}){
 if(!player||!Array.isArray(roster))return {position:null,candidates:[],reason:'Jogador por identificar no plantel.'};
 const natural=parsePositions(player.fp);
 const chosen=position&&POSITIONS.includes(position)?position:(natural[0]||null);
 if(!chosen)return {position:null,candidates:[],reason:'Posição sem dados suficientes.'};
 const incumbentIndex=rating(player,chosen);
 const candidates=roster.filter(x=>String(x.id)!==String(player.id)&&isPlayerAvailable(x)&&suitability(x,chosen)>=0.65)
  .map(x=>{
   const index=rating(x,chosen);
   return {id:String(x.id),name:x.name,position:chosen,fit:suitability(x,chosen),index,
    indexDifference:index-incumbentIndex,natural:parsePositions(x.fp).includes(chosen)};
  })
  .sort((a,b)=>b.index-a.index||b.fit-a.fit||a.name.localeCompare(b.name,'pt'))
  .slice(0,Math.max(1,Math.min(5,limit)));
 return {position:chosen,incumbentIndex,candidates,
  reason:candidates.length?'Alternativas para comparar por compatibilidade posicional e índice RJP, sem decisão automática.':'Sem alternativas disponíveis compatíveis com esta posição.'};
}
export function rotationAlerts(matches,roster,{limit=12}={}){
 if(!Array.isArray(roster))return [];
 return roster.map(p=>({player:p,form:assessPlayerForm(matches,p.id)}))
  .filter(x=>x.form.alert)
  .sort((a,b)=>b.form.lastTwo[0].date.localeCompare(a.form.lastTwo[0].date)||a.player.name.localeCompare(b.player.name,'pt'))
  .slice(0,limit);
}

/** Resumo apenas dos jogadores realmente existentes no plantel importado.
 * Não insere exemplos, placeholders ou novos atletas no armazenamento.
 */
export function formWatchlist(matches,roster){
 const alerts=rotationAlerts(matches,roster,{limit:160});
 return {
  total:alerts.length,
  review:alerts.filter(x=>x.form.status==='rever-titularidade').length,
  incomplete:alerts.filter(x=>x.form.status==='confirmar-registos').length,
  items:alerts
 };
}
