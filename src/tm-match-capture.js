/** Assistente de leitura do jogo no browser integrado TM (texto já visível).
 * Nunca considera candidatos como titulares confirmados: a página pode incluir suplentes,
 * eventos ou jogadores do adversário. O utilizador valida os onze antes de guardar.
 */
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT').replace(/\s+/g,' ').trim();
const directHost=url=>/^https:\/\/(?:www\.)?trophymanager\.com(?:\/|$)/i.test(String(url||''));
const sections=/^(?:onze inicial|11 inicial|titulares|starting xi|starting eleven|starting lineup|initial lineup|lineup|equipa inicial|equipa titular)(?:\s*[:\-–]?\s*)$/i;
const stops=/^(?:suplentes|substitutos|substituicoes|reservas|bench|substitutes|match events|eventos|golos|goals|match statistics|estatisticas|relatorio|summary)(?:\s*[:\-–]?\s*)$/i;
export function matchPageLineupCandidates(page,players){
 if(!page||!directHost(page.url))throw new Error('Captura não identificada como página do Trophy Manager.');
 const text=String(page.text||'').slice(0,25000);
 if(!text.trim())throw new Error('Esta página não tem texto legível.');
 const roster=(Array.isArray(players)?players:[]).filter(p=>p&&p.id!=null&&String(p.name||'').trim().length>=4)
  .map(p=>({id:String(p.id),name:String(p.name).trim().slice(0,90)}));
 const lines=text.split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,600);
 const clean=lines.map(normalize);
 let segments=[];
 for(let i=0;i<clean.length;i++){
  if(!sections.test(clean[i]))continue;
  const near=[];
  for(let j=i+1;j<Math.min(clean.length,i+38);j++){
   if(stops.test(clean[j])||sections.test(clean[j]))break;
   near.push(clean[j]);
  }
  if(near.length)segments.push(near);
 }
 const unique=new Map();
 // Primeiro procurar nomes na zona de onze inicial. Sem zona explícita, apresentar apenas
 // indícios encontrados na página, sem pré-selecionar titulares.
 const contexts=segments.length?segments:[clean];
 for(const c of contexts){
  for(const player of roster){
   const name=normalize(player.name);
   const mentioned=c.some(line=>line===name||line.startsWith(name+' ')||line.endsWith(' '+name)||
    line.includes(' '+name+' ')||/^\d{1,2}\s/.test(line)&&line.includes(name));
   if(mentioned)unique.set(player.id,player);
  }
 }
 const candidates=[...unique.values()].slice(0,30);
 const explicit=segments.length>0;
 return {
  candidates,
  suggested:explicit&&candidates.length===11?candidates:[],
  explicitLineupSection:explicit,
  title:String(page.title||'').slice(0,150),
  url:String(page.url).slice(0,400),
  note:explicit?'A página inclui um cabeçalho de onze inicial. Confirma que os nomes correspondem à tua equipa e aos titulares desse jogo.':'A página não distingue inequivocamente os titulares. Os nomes encontrados são apenas pistas e não foram pré-selecionados.'
 };
}
