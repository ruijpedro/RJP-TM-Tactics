/**
 * Histórico de jogos da própria equipa. Indicadores descritivos, nunca
 * previsão causal nem reprodução do motor privado do Trophy Manager.
 */
const maxText=(value,limit)=>String(value??'').replace(/[<>]/g,'').trim().slice(0,limit);
const numericScore=(value,label)=>{
 if(value===null||value===undefined||String(value).trim()==='')throw Error('Indica '+label+'.');
 const n=Number(value);
 if(!Number.isInteger(n)||n<0||n>30)throw Error(label+' deve estar entre 0 e 30.');
 return n;
};
const validDate=value=>{
 const date=maxText(value,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const d=new Date(date+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date;
};
export function normalizeOwnMatch(raw,{today=new Date().toISOString().slice(0,10)}={}){
 if(!raw||typeof raw!=='object')throw Error('Registo inválido.');
 const date=maxText(raw.date,10);
 if(!validDate(date)||date>today)throw Error('Indica uma data válida de um jogo já realizado.');
 const opponent=maxText(raw.opponent??raw.rival,95);
 if(opponent.length<2)throw Error('Indica o adversário.');
 const formation=maxText(raw.formation,45);
 if(!formation)throw Error('Indica a formação realmente utilizada.');
 const venue=maxText(raw.venue||'casa',12).toLowerCase();
 if(!['casa','fora','neutro'].includes(venue))throw Error('Local do jogo inválido.');
 const gf=numericScore(raw.gf??raw.goalsFor,'os golos marcados');
 const ga=numericScore(raw.ga??raw.goalsAgainst,'os golos sofridos');
 const id=maxText(raw.id,95)||'tm-match-'+date+'-'+maxText(opponent,35).toLowerCase().replace(/\s+/g,'-');
 return {id,date,opponent,formation,venue,gf,ga,notes:maxText(raw.notes,300)};
}
export function sanitizeOwnMatches(input,{today=new Date().toISOString().slice(0,10),limit=100}={}){
 if(!Array.isArray(input))return [];
 const output=[],seen=new Set();
 for(const entry of input.slice(0,300)){
  try{
   const match=normalizeOwnMatch(entry,{today});
   if(seen.has(match.id))continue;
   seen.add(match.id);output.push(match);
  }catch{ /* Backups antigos não devem bloquear a abertura da APP. */ }
 }
 return output.sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,limit);
}
const stats=rows=>{
 const games=rows.length;
 const wins=rows.filter(m=>m.gf>m.ga).length;
 const draws=rows.filter(m=>m.gf===m.ga).length;
 const losses=games-wins-draws;
 const gf=rows.reduce((n,m)=>n+m.gf,0),ga=rows.reduce((n,m)=>n+m.ga,0);
 return {games,wins,draws,losses,gf,ga,points:3*wins+draws,
  ppg:games?(3*wins+draws)/games:null,
  goalsDifference:gf-ga,
  gdPerGame:games?(gf-ga)/games:null};
};
/** Com poucos jogos descrevemos apenas a amostra, sem sugerir superioridade tática. */
export function ownMatchSummary(matches,{minimumSample=5}={}){
 const rows=sanitizeOwnMatches(matches);
 const byFormation=new Map();
 for(const m of rows){
  if(!byFormation.has(m.formation))byFormation.set(m.formation,[]);
  byFormation.get(m.formation).push(m);
 }
 const formations=[...byFormation.entries()].map(([formation,values])=>({
  formation,...stats(values),sampleSufficient:values.length>=minimumSample
 })).sort((a,b)=>b.games-a.games||a.formation.localeCompare(b.formation));
 return {total:stats(rows),formations,minimumSample,
  note:'Resultados históricos descritivos. Diferenças entre formações não demonstram causalidade nem medem a qualidade do motor TM.'};
}
