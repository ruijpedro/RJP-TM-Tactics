/**
 * Painel do clube: indicadores derivados exclusivamente dos registos locais.
 * Não reproduz Club Card / Tactics Pro nem utiliza índices externos.
 */
import {availabilitySummary,rawScore,suitability,parsePositions} from './analysis.js';
const n=(x)=>Number(x);
const mean=arr=>arr.length?arr.reduce((s,x)=>s+x,0)/arr.length:null;
const round=x=>x==null?null:Math.round(x*10)/10;
const validMatch=m=>m&&/^\d{4}-\d{2}-\d{2}$/.test(String(m.date||''))&&
 Number.isInteger(n(m.gf))&&Number.isInteger(n(m.ga))&&n(m.gf)>=0&&n(m.ga)>=0;
export function auditFormation(f){
 if(!f||!Array.isArray(f.starters)||f.starters.length!==11)return null;
 const lines=f.starters.map(s=>({
  role:s.position,playerId:String(s.player?.id||''),
  playerName:String(s.player?.name||''),
  technical:rawScore(s.player,s.position),
  suitability:suitability(s.player,s.position),
  adapted:rawScore(s.player,s.position)*suitability(s.player,s.position),
  adjusted:Number(s.score)||0,
  outside:!parsePositions(s.player?.fp).includes(s.position)
 }));
 return {
  name:String(f.name||''),score:round(mean(lines.map(s=>s.adjusted))),
  technical:round(mean(lines.map(s=>s.technical))),
  adapted:round(mean(lines.map(s=>s.adapted))),
  positionLoss:round(mean(lines.map(s=>s.technical-s.adapted))),
  positionFit:round(mean(lines.map(s=>100*s.suitability))),
  outside:lines.filter(s=>s.outside).length,
  lines
 };
}
export function clubDashboard(data,formations=[]){
 const players=Array.isArray(data?.players)?data.players:[];
 const demo=Boolean(data?.demo);
 const matches=demo?[]:(Array.isArray(data?.matchHistory)?data.matchHistory:[])
  .filter(validMatch)
  .sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(a.id||'').localeCompare(String(b.id||'')));
 const recent=matches.slice(0,5).map(m=>{
  const gf=n(m.gf),ga=n(m.ga);
  return {date:m.date,opponent:String(m.opponent||'Adversário não identificado'),
   venue:m.venue||'',gf,ga,
   result:gf>ga?'V':gf<ga?'D':'E',
   points:gf>ga?3:gf<ga?0:1};
 });
 const wins=recent.filter(m=>m.result==='V').length;
 const draws=recent.filter(m=>m.result==='E').length;
 const losses=recent.filter(m=>m.result==='D').length;
 const gf=recent.reduce((s,m)=>s+m.gf,0),ga=recent.reduce((s,m)=>s+m.ga,0);
 const audited=demo?[]:(Array.isArray(formations)?formations:[]).map(auditFormation).filter(Boolean)
  .sort((a,b)=>b.score-a.score).slice(0,12);
 const best=audited[0]||null;
 const top=best?.lines.slice().sort((a,b)=>b.adjusted-a.adjusted).slice(0,3)||[];
 // Anos civis são apenas grupos de datas; NÃO correspondem à época oficial do TM.
 const years=[...new Set(matches.map(m=>String(m.date).slice(0,4)))].sort().reverse().slice(0,6).map(year=>{
  const games=matches.filter(m=>m.date.startsWith(year+'-'));
  return {year,played:games.length,won:games.filter(m=>m.gf>m.ga).length,
   drawn:games.filter(m=>m.gf===m.ga).length,lost:games.filter(m=>m.gf<m.ga).length,
   gf:games.reduce((s,m)=>s+n(m.gf),0),ga:games.reduce((s,m)=>s+n(m.ga),0)};
 });
 return {
  club:String(data?.club||'').trim().slice(0,110)||null,demo,
  roster:players.length,availability:availabilitySummary(players),
  index:best?.score??null,best,
  formations:audited,recent,top,years,
  recentSummary:{played:recent.length,wins,draws,losses,points:recent.reduce((s,m)=>s+m.points,0),gf,ga},
  recordedMatches:matches.length,
  individualRatings:matches.reduce((s,m)=>s+(Array.isArray(m.playerRatings)?m.playerRatings.length:0),0),
  evidenceMatches:matches.filter(m=>m.reportEvidence).length,
  provenance:'Plantel importado e jogos guardados localmente pelo utilizador; os jogos registados podem não corresponder à totalidade das partidas disputadas.'
 };
}
