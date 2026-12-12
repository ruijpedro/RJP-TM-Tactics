/**
 * Leitura orientativa de relatórios de jogo do Trophy Manager.
 * Não retira dados privados, não acede ao TM nem guarda automaticamente resultados.
 * Interpreta apenas texto de página fornecido pela captura voluntária no navegador.
 */
const clip=(v,max)=>String(v??'').trim().slice(0,max);
const official=url=>/^https:\/\/(?:www\.)?trophymanager\.com(?:\/|$)/i.test(String(url||''));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT').replace(/[^a-z0-9]/g,'');
const reportStart=/relat[oó]rio do jogo|match report|game report/i;
const playerStart=/relat[oó]rio dos jogadores|player report|player ratings/i;
const isScore=s=>/^\d{1,2}\s*[-–:]\s*\d{1,2}$/u.test(s);
const validDate=value=>{
 if(!/^20\d\d-\d\d-\d\d$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
};
function findScore(lines){
 const idx=lines.findIndex(x=>reportStart.test(x));
 const header=lines.slice(0,idx<0?35:idx).slice(-35);
 for(let i=header.length-1;i>=0;i--){
  const m=header[i].match(/^(\d{1,2})\s*[-–:]\s*(\d{1,2})$/u);
  if(!m)continue;
  const before=header.slice(Math.max(0,i-5),i).filter(x=>x.length>2&&!/^\(/.test(x)&&!isScore(x));
  const after=header.slice(i+1,i+5).filter(x=>x.length>2&&!/^\(/.test(x)&&!isScore(x));
  return {homeGoals:Number(m[1]),awayGoals:Number(m[2]),
   homeTeam:clip(before.at(-1),90),awayTeam:clip(after[0],90)};
 }
 // Formatação em linha, com espaços separando os clubes e o resultado.
 for(const line of header.slice().reverse()){
  const m=line.match(/^(.{3,90}?)\s+(\d{1,2})\s*[-–:]\s*(\d{1,2})\s+(.{3,90})$/u);
  if(m)return {homeGoals:Number(m[2]),awayGoals:Number(m[3]),homeTeam:clip(m[1],90),awayTeam:clip(m[4],90)};
 }
 return {homeGoals:null,awayGoals:null,homeTeam:'',awayTeam:''};
}
function extractStat(lines,name){
 const rx=name==='possession'?/^(?:posse|possession)$/i
 :name==='shots'?/^(?:remates|shots)$/i
 :name==='shotsOnTarget'?/^(?:remates [àa] baliza|shots on target)$/i
 :name==='setPieces'?/^(?:bolas paradas|set pieces)$/i
 :name==='yellowCards'?/^(?:cart[oõ]es amarelos|yellow cards)$/i
 :/^(?:cart[oõ]es vermelhos|red cards)$/i;
 const numeric=x=>{const m=String(x||'').match(/^(\d{1,3})(%?)$/);return m?Number(m[1]):null;};
 for(let i=0;i<lines.length;i++){
  const line=lines[i].replace(/[🟨🟥]/gu,'').trim();
  if(rx.test(line)){
   const h=numeric(lines[i-1]?.trim()),a=numeric(lines[i+1]?.trim());
   if(h!=null&&a!=null&&h<=100&&a<=100)return {home:h,away:a};
  }
  const m=line.match(/^(\d{1,3})%?\s+(.{3,35}?)\s+(\d{1,3})%?$/u);
  if(m&&rx.test(m[2])&&Number(m[1])<=100&&Number(m[3])<=100)
   return {home:Number(m[1]),away:Number(m[3])};
 }
 return null;
}
export function parseMatchReportCapture(page,club=''){
 if(!page||!(official(page.url)||(page.captureMethod==='manual'&&!page.url)))throw Error('Apenas capturas do domínio oficial do Trophy Manager ou texto colado manualmente.');
 const text=clip(page.text,30000);
 const lines=text.split(/\r?\n/).map(x=>x.replace(/\s+/gu,' ').trim()).filter(Boolean).slice(0,900);
 const start=lines.findIndex(x=>reportStart.test(x));
 const ratingsStart=lines.findIndex(x=>playerStart.test(x));
 if(start<0||ratingsStart<=start)throw Error('Não foi reconhecido um relatório de jogo terminado. Abre o relatório final no TM.');
 const score=findScore(lines);
 const own=norm(page.club||club);
 let venue='';
 // Nunca interpretar automaticamente os golos do utilizador sem correspondência verificável.
 if(own&&score.homeTeam&&norm(score.homeTeam)===own)venue='casa';
 else if(own&&score.awayTeam&&norm(score.awayTeam)===own)venue='fora';
 let date='';
 const dateText=text.match(/(?:pontap[eé]\s+inicial|kick[- ]?off)\s*:\s*(20\d{2}-\d{2}-\d{2})/i);
 if(dateText&&validDate(dateText[1]))date=dateText[1];
 const statLines=lines.slice(start+1,ratingsStart);
 const stats={};
 for(const key of ['possession','shots','shotsOnTarget','setPieces','yellowCards','redCards']){
  const value=extractStat(statLines,key);if(value)stats[key]=value;
 }
 // Tratamos os acontecimentos e classificações como indícios textuais, nunca
 // como eventos oficialmente estruturados nem atribuímos equipas por adivinhação.
 const events=statLines.filter(x=>/^\d{1,3}\s*[’'′°]/u.test(x)||/^\d{1,3}'?\s+.{3,90}$/u.test(x)).slice(0,60).map(x=>clip(x,150));
 const ratingsEnd=lines.findIndex((x,i)=>i>ratingsStart&&/condi[cç][oõ]es e espectadores|conditions and spectators/i.test(x));
 const playerLines=lines.slice(ratingsStart+1,ratingsEnd>ratingsStart?ratingsEnd:ratingsStart+110);
 const ratings=playerLines.map(x=>{
  const m=x.match(/^(?:GR|GK|D|MD|M|MO|A|Sub|SUB)?\s*([\p{L}][\p{L} .'-]{2,65}?)\s+(\d{1,2}[.,]\d)$/u);
  return m&&Number(m[2].replace(',','.'))<=10?{name:clip(m[1],70),rating:Number(m[2].replace(',','.'))}:null;
 }).filter(Boolean).slice(0,40);
 return {
  sourceUrl:clip(page.url,500),sourceKind:page.captureMethod==='manual'?'manual':clip(page.kind||'text',30),
  date,homeTeam:score.homeTeam,awayTeam:score.awayTeam,
  homeGoals:score.homeGoals,awayGoals:score.awayGoals,
  suggestedVenue:venue,stats,events,ratings,
  completeHeader:score.homeGoals!=null&&score.awayGoals!=null,
  note:page.captureMethod==='manual'?'Texto colado manualmente: não é possível verificar a origem. Confirma todos os campos antes de guardar.':'Informação lida da página do relatório; confirma as equipas, a data, o resultado e a formação antes de guardar. Eventos e notas individuais podem estar incompletos.'
 };
}
export function sanitizeMatchReportEvidence(raw){
 if(!raw||typeof raw!=='object')return null;
 const sourceUrl=clip(raw.sourceUrl,500);
 const sourceKind=raw.sourceKind==='manual'?'manual':'tm';
 if(sourceKind==='manual'?Boolean(sourceUrl):!official(sourceUrl))return null;
 const stats={};
 for(const [key,value] of Object.entries(raw.stats&&typeof raw.stats==='object'?raw.stats:{}).slice(0,10)){
  if(!['possession','shots','shotsOnTarget','setPieces','yellowCards','redCards'].includes(key))continue;
  const home=Number(value?.home),away=Number(value?.away);
  if(Number.isInteger(home)&&Number.isInteger(away)&&home>=0&&away>=0&&home<=100&&away<=100)stats[key]={home,away};
 }
 const events=(Array.isArray(raw.events)?raw.events:[]).slice(0,60).map(x=>clip(x,150)).filter(Boolean);
 const ratings=(Array.isArray(raw.ratings)?raw.ratings:[]).slice(0,40).map(x=>{
  const rating=Number(x?.rating);
  return Number.isFinite(rating)&&rating>=0&&rating<=10?{name:clip(x?.name,70),rating}:null;
 }).filter(x=>x?.name);
 return {sourceUrl,sourceKind,homeTeam:clip(raw.homeTeam,90),awayTeam:clip(raw.awayTeam,90),stats,events,ratings};
}

/** Texto colado voluntariamente: origem não verificada, sem acesso à sessão do navegador. */
export function parsePastedMatchReport(text,club=''){
 const raw=String(text??'');
 if(raw.length>30000)throw Error('Texto demasiado extenso (limite 30 000 carateres).');
 if(!raw.trim())throw Error('Cola o texto do relatório do jogo.');
 return parseMatchReportCapture({captureMethod:'manual',text:raw},club);
}
