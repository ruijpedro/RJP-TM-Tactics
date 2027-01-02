export const labels={possession:'Posse (%)',shots:'Remates',shotsOnTarget:'À baliza',setPieces:'Bolas paradas',corners:'Cantos',fouls:'Faltas',offsides:'Foras de jogo',saves:'Defesas',yellowCards:'Amarelos',redCards:'Vermelhos'};
const markers={yellow:/🟨|cart[aã]o amarelo|yellow card/gi,red:/🟥|cart[aã]o vermelho|red card/gi,goals:/⚽\uFE0F?|\bgolos?\b|\bgoals?\b/gi,assists:/\bassist[eê]ncias?\b|\bassists?\b/gi};
export function playerRows(lines){
 const out=[];
 for(let i=0;i<lines.length&&out.length<40;i++){
  let s=lines[i],extra={};
  if(/^(?:nota|nome|jogador|equipa|minutos|rating|player|posição|total|média)\b/i.test(s))continue;
  for(const [k,re] of Object.entries(markers)){
   const found=s.match(re);
   if(found){extra[k]=found.length;s=s.replace(re,' ').trim();}
  }
  s=s.replace(/\b(\d{1,3})\s*(?:min\b|['’′])/i,(_,v)=>{if(+v<=130)extra.minutes=+v;return ' ';});
  s=s.replace(/^(?:GR|GK|MD|MO|DM|D|M|A|Sub|SUB)(?:\s+|(?=\p{Lu}\.))/u,'').trim();
  const next=lines[i+1]||'';
  if(/^[\p{L}][\p{L} .’'-]{2,65}$/u.test(s)&&/^(?:\d|10)[.,]\d$/.test(next))s+=' '+lines[++i];
  const m=s.match(/^([\p{L}][\p{L} .’'-]{2,65}?)(?:\s+(?:(?:nota|rating)\s*:?\s*)?|(?=\d[.,]))(10|[0-9])([.,]\d)?$/iu);
  if(!m)continue;
  const rating=Number(m[2]+(m[3]||'').replace(',','.'));
  if(rating<=10)out.push({name:m[1].trim(),rating,...extra});
 }
 return out;
}
export function details(row){
 const out={};
 for(const k of ['yellow','red','goals','assists','minutes']){
  const n=row[k];
  if(Number.isInteger(n)&&n>=0&&n<=({yellow:2,red:1,minutes:130}[k]||30))out[k]=n;
 }
 return out;
}
const key=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}]+/gu)||[];
export function suggestions(rows,roster){
 const ids=rows.map(row=>{
  const a=key(row.name);
  if(a.length<2)return '';
  const matches=roster.filter(p=>{
   const b=key(p.name);
   return b.length>=a.length&&(a[0].length===1?b[0].startsWith(a[0]):b[0]===a[0])&&a.slice(1).join(' ')===b.slice(1-a.length).join(' ');
  });
  return matches.length===1?String(matches[0].id):'';
 });
 return ids.map(id=>id&&ids.indexOf(id)===ids.lastIndexOf(id)?id:'');
}
export function advice(m,previous){
 if(!m)return [];
 const s=m.reportEvidence?.stats||{},own=m.venue==='casa'?'home':'away',other=own==='away'?'home':'away';
 const get=k=>s[k]?.[own],shots=get('shots'),target=get('shotsOnTarget'),opp=s.shotsOnTarget?.[other],tips=[];
 if(get('redCards')>0)tips.push('Houve expulsão na tua equipa. Confirma no TM quem está suspenso e prepara uma alternativa antes de fechar o onze.');
 if(get('yellowCards')>=3)tips.push(get('yellowCards')+' amarelos. Revê os jogadores em risco de suspensão e a agressividade dos desarmes.');
 if(opp>=6)tips.push('Permitiste '+opp+' remates à baliza. Testa um médio defensivo a proteger os centrais e revê a cobertura nas transições.');
 if(shots>=6&&target!=null&&target/shots<1/3)tips.push('Só '+target+' de '+shots+' remates foram à baliza. Privilegia apoio próximo do avançado e compara a finalização dos titulares com a do banco.');
 if(get('possession')>=55&&shots<=5)tips.push(get('possession')+'% de posse e '+shots+' remates. Testa um médio ofensivo entre linhas para criar mais situações de remate.');
 if(target>=5&&m.gf===0)tips.push('Criaste '+target+' remates à baliza sem marcar. Revê os finalizadores antes de mudar a formação.');
 for(const r of m.playerRatings||[]){
  const before=previous?.playerRatings?.find(x=>x.playerId===r.playerId);
  if(r.rating<5&&before?.rating<5&&(r.minutes??90)>=30&&(before.minutes??90)>=30)tips.push(r.playerName+' teve '+before.rating+' e '+r.rating+' nos dois últimos jogos registados. Compara uma alternativa da mesma posição antes de o manter no onze.');
 }
 if(!tips.length&&m.ga>=3)tips.push('Sofreste '+m.ga+' golos. Revê como surgiram antes de decidir entre reforçar o meio-campo e alterar a defesa.');
 if(!tips.length&&m.gf>m.ga)tips.push('Mantém o onze vencedor como referência e confirma a condição física e as suspensões antes de repetir a equipa.');
 if(!tips.length)tips.push('Não há indicação suficiente para mudar o onze. Compara as notas recentes e a antevisão do próximo adversário.');
 return tips;
}
export function confirmedStats(data){
 const stats={};
 for(const [k,label] of Object.entries(labels)){
  const pair=['home','away'].map(side=>String(data['stat_'+k+'_'+side]??'').trim());
  if(pair.every(v=>!v))continue;
  if(pair.some(v=>!/^\d{1,3}$/.test(v)||+v>100))throw Error('Confirma os dois valores de '+label+'.');
  stats[k]={home:+pair[0],away:+pair[1]};
 }
 for(const side of ['home','away']){
  if(stats.shotsOnTarget?.[side]>stats.shots?.[side])throw Error('Os remates à baliza excedem os remates totais.');
 }
 if(stats.possession&&Math.abs(stats.possession.home+stats.possession.away-100)>1)throw Error('Confirma a soma da posse de bola.');
 return stats;
}
