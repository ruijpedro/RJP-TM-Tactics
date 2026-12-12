/** Leitura local do relatório TM. Extração de candidatos apenas:
 * não confirma titulares, não lê cookies nem executa ações no TM.
 * A variante DOM requer a APK nativa atualizada; a anterior usa texto.
 */
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT').replace(/\s+/g,' ').trim();
const directHost=url=>/^https:\/\/(?:www\.)?trophymanager\.com(?:\/|$)/i.test(String(url||''));
const sections=/^(?:onze inicial|11 inicial|titulares|starting xi|starting eleven|starting lineup|initial lineup|lineup|equipa inicial|equipa titular)(?:\s*[:\-–]?\s*)$/i;
const stops=/^(?:suplentes|substitutos|substituicoes|reservas|bench|substitutes|match events|eventos|golos|goals|match statistics|estatisticas|relatorio|summary)(?:\s*[:\-–]?\s*)$/i;
const starterSignal=/(?:^|[\s._/-])(?:starters?|starting|starting-xi|lineup|line-up|initial|titulares|titular|onze-inicial)(?:$|[\s._/-])/;
const benchSignal=/(?:^|[\s._/-])(?:bench|substitutes?|subs|reserve|reservas|suplentes|suplente|banco)(?:$|[\s._/-])/;
const idFromUrl=url=>String(url||'').match(/\/players\/(\d+)(?:[/?#]|$)/i)?.[1]||'';
function textLineupCandidates(text,roster){
 const lines=String(text||'').slice(0,25000).split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,600);
 const clean=lines.map(normalize);
 const segments=[];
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
 for(const linesOfSection of segments.length?segments:[clean]){
  for(const player of roster){
   const name=normalize(player.name);
   const mentioned=linesOfSection.some(line=>line===name||line.startsWith(name+' ')||line.endsWith(' '+name)||
    line.includes(' '+name+' ')||/^\d{1,2}\s/.test(line)&&line.includes(name));
   if(mentioned)unique.set(player.id,player);
  }
 }
 return {candidates:[...unique.values()].slice(0,30),explicit:segments.length>0};
}
function domCandidates(page,roster){
 if(!Array.isArray(page.domLinks)||!page.domLinks.length)return null;
 const rosterById=new Map(roster.map(p=>[p.id,p]));
 const found=new Map();
 for(const link of page.domLinks.slice(0,250)){
  if(!link||typeof link!=='object')continue;
  const id=String(link.playerId??'').trim()||idFromUrl(link.href);
  if(!/^\d{1,20}$/.test(id))continue;
  const player=rosterById.get(id);
  if(!player)continue;
  // Apenas marcadores de tipo/classe dos antepassados, não texto genérico de toda a página.
  const markers=(Array.isArray(link.tags)?link.tags:[]).slice(0,6).map(x=>normalize(x).slice(0,180)).join(' ');
  const flags={starter:starterSignal.test(markers),bench:benchSignal.test(markers)};
  let entry=found.get(id);
  if(!entry){entry={player,starter:false,bench:false,mentions:0};found.set(id,entry);}
  entry.starter ||= flags.starter;
  entry.bench ||= flags.bench;
  entry.mentions++;
 }
 const entries=[...found.values()];
 if(!entries.length)return null; // site sem IDs compatíveis: recuperar análise textual tradicional
 const candidates=entries.map(e=>e.player).slice(0,30);
 const explicit=entries.some(e=>e.starter);
 // Uma marcação explícita e inequívoca de 11 titulares é condição necessária,
 // não suficiente: o utilizador tem sempre de confirmar antes de gravar.
 const onlyStarters=entries.filter(e=>e.starter&&!e.bench);
 const conflicts=entries.some(e=>e.starter&&e.bench);
 const suggested=explicit&&!conflicts&&onlyStarters.length===11?onlyStarters.map(e=>e.player):[];
 return {candidates,suggested,explicit,matchedById:entries.length,conflicts};
}
export function matchPageLineupCandidates(page,players){
 if(!page||!directHost(page.url))throw new Error('Captura não identificada como página do Trophy Manager.');
 const text=String(page.text||'').slice(0,25000);
 if(!text.trim()&&!(Array.isArray(page.domLinks)&&page.domLinks.length))throw new Error('Esta página não tem dados legíveis.');
 const roster=(Array.isArray(players)?players:[]).filter(p=>p&&p.id!=null&&String(p.name||'').trim().length>=4)
  .map(p=>({id:String(p.id),name:String(p.name).trim().slice(0,90)}));
 const dom=domCandidates(page,roster);
 const fallback=dom?null:textLineupCandidates(text,roster);
 const candidates=dom?.candidates||fallback.candidates;
 const explicit=dom?dom.explicit:fallback.explicit;
 const suggested=dom?.suggested||(explicit&&candidates.length===11?candidates:[]);
 return {
  candidates,suggested,explicitLineupSection:explicit,
  source:dom?'dom':'text',matchedById:dom?.matchedById||0,
  title:String(page.title||'').slice(0,150),
  url:String(page.url).slice(0,400),
  note:dom
   ?(dom.conflicts?'Os marcadores DOM de alguns jogadores indicam simultaneamente banco e titulares; pré-seleção bloqueada. Confirma os onze manualmente.'
     :suggested.length===11?'Foram identificados IDs TM e 11 marcações explícitas de titulares. Confirma a tua equipa e cada jogador.'
     :'Foram encontrados IDs de jogadores do teu plantel, mas não 11 titulares inequívocos. Revê os candidatos manualmente.')
   :(explicit?'A página inclui um cabeçalho de onze inicial. Confirma que os nomes correspondem à tua equipa e aos titulares desse jogo.'
     :'A página não distingue inequivocamente os titulares. Os nomes encontrados são apenas pistas e não foram pré-selecionados.')
 };
}
