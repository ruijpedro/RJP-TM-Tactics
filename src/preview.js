import {predictedTeams} from './tm-predicted.js';
import {fixtures,loginPage,reportHeading,previewBlock,kickoffCountdown} from './tm-fixture.js';
/** Captura local de texto da página TM, sem contacto de rede nem execução de ações no jogo.
 * A identificação do adversário é PROVISÓRIA e exige confirmação humana. */
const clampText=(v,n)=>String(v??'').replace(/\r/g,'').replace(/\u0000/g,'').slice(0,n);
const tidy=s=>String(s||'').replace(/^[\s:–-]+|[\s:–-]+$/g,'').replace(/\s+/g,' ').slice(0,110);
export function parsePreviewCapture(source,club=''){
 if(!source||typeof source!=='object')throw new Error('A página importada é inválida.');
 const url=clampText(source.url,500);
 if(url && !/^https:\/\/(www\.)?trophymanager\.com(?:\/|$)/i.test(url))throw new Error('Apenas são aceites capturas do Trophy Manager.');
 const title=clampText(source.title,200),raw=clampText(source.text,25000);
 if(!raw.trim() && !title.trim())throw new Error('Esta página não contém texto legível. Abre a antevisão do jogo no TM.');
 const block=previewBlock([title,raw].join('\n'));
 if(block===null||loginPage(raw)||reportHeading(raw))throw Error('Cola apenas a antevisão, sem dados de sessão, relatórios ou marcadores.');
 const text=block.trim();
 const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);
 const loading=/^(?:a carregar o jogo|loading (?:the )?match)[.…\s]*$/im.test(raw);
 let yours=String(source.club||club||'').trim();
 // A primeira linha sob o título da partida pode identificar o clube da conta.
 // Só usar se o cabeçalho da conta estiver presente e o nome coincidir com uma equipa.
 if(!yours&&/^Match\s*\*.+\*\s*Trophy\s*Manager\.com$/i.test(lines[0])&&
    lines.slice(2,7).some(x=>/^ÉPOCA\s+\d+$/i.test(x))&&
    lines.slice(2,8).some(x=>/^SEDE\s*CLUBE\s*FINANÇAS/i.test(x))){
  const candidate=lines.find(x=>x!==lines[0]);
  if(candidate&&fixtures(lines[0],candidate)[0]?.opponent)yours=candidate;
 }
 const games=fixtures(text,yours);
 const unique=games.length===1?games[0]:null;
 let opponent=unique?.opponent||'',venue=unique?.venue||'';
 let confidence=opponent?'provável':'não identificado';
 let reason=opponent?'Encontrado confronto com o teu clube.':'';
 if(!opponent){
  const m=text.match(/(?:próximo\s+(?:adversário|oponente)|next\s+opponent|pr[oó]ximo\s+rival|prochain\s+adversaire|prossimo\s+avversario|nächster\s+gegner)\s*[:\-–]?\s*([^\n]{3,90})/i);
  if(m&&games.length<=1){opponent=tidy(m[1]);confidence='a confirmar';reason='Texto identificado perto de «próximo adversário».';}
 }
 const predicted=predictedTeams(text,yours);
 if(predicted?.opponent&&games.length<=1){
  if(opponent&&opponent.toLowerCase()!==predicted.opponent.toLowerCase()){
   opponent=venue='';confidence='equipas divergentes';reason='Confirma as equipas no TM.';
  }else if(!opponent){
   opponent=predicted.opponent;confidence='a confirmar';reason='Equipas junto aos onzes previstos.';
  }
 }
 let date='';
 const calendarLines=lines.filter(s=>/(?:próximo\s+jogo|next\s+match|preview|antevisão|match\s+preview)/i.test(s)).slice(0,7);
 const candidates=[...calendarLines,...lines.slice(0,18)].join(' ');
 const dateIso=candidates.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
 const dateEu=candidates.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/);
 if(dateIso)date=`${dateIso[1]}-${dateIso[2]}-${dateIso[3]}`;
 else if(dateEu)date=`${dateEu[3]}-${dateEu[2].padStart(2,'0')}-${dateEu[1].padStart(2,'0')}`;
 if(date){const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)date='';}
 if(loading||games.length>1)date='';
 const indicators=[];
 for(const line of lines){
  if(indicators.length>=6)break;
  if(line.length>=15&&line.length<=170&&/\b(formação|formation|mentalidade|mentality|estilo|style|lesionad|injur|suspens|desfalqu|preview|antevisão)\b/i.test(line)){
   if(!indicators.includes(line))indicators.push(line);
  }
 }
 return {title,url,loading,countdown:kickoffCountdown(text),predicted,club:yours,opponent,date,venue,confidence,reason,indicators,excerpt:lines.slice(0,28).join('\n').slice(0,3500),capturedAt:new Date().toISOString()};
}
