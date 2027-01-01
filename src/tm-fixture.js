const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\d]/gu,'');
const team=s=>s.length>=2&&s.length<=70&&/\p{L}/u.test(s)&&!/[|<>:@/]|https?|\b(?:login|password|entrar|trophy manager|preview|antevisão)\b/i.test(s);
export function fixtures(text,club){
 const rows=String(text||'').slice(0,25000).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,200);
 const matches=new Map();
 for(let i=0;i<rows.length;i++){
  let line=rows[i].replace(/^Match\s*\*\s*(.+?)\s*\*\s*Trophy\s*Manager\.com\s*$/i,'$1');
  if(line.length>180)continue;
  if(/^(?:vs?\.?|versus|x|×|[-–—])$/i.test(rows[i+1])&&rows[i+2])
   line+=' '+rows[i+1]+' '+rows[i+2];
  const m=line.replace(/\s*[|]\s*.*$/,'').replace(/\s+[-—–]\s+Trophy Manager.*$/i,'')
    .replace(/^(?:preview|antevisão|next match|próximo jogo|previa)\s*:\s*/i,'')
    .match(/^(.{2,70}?)\s+(?:vs?\.?|versus|x|×|[-–—])\s+(.{2,70})$/i);
  if(!m)continue;
  const a=m[1].trim(),b=m[2].trim();
  if(!team(a)||!team(b)||fold(a)===fold(b))continue;
  const home=fold(a)===fold(club),away=fold(b)===fold(club);
  matches.set(fold(a)+'/'+fold(b),{opponent:home?b:away?a:'',venue:home?'casa':away?'fora':''});
 }
 return [...matches.values()];
}
export const reportHeading=s=>/relat[oó]rio do jogo|match report|game report|informe del partido|rapport du match|spielbericht|resoconto della partita/i.test(s);
export const loginPage=s=>/^(?:login|sign in|iniciar sess[aã]o|entrar|password|palavra-passe|contrase[nñ]a)\s*[:/]?/im.test(s);

// Só o bloco do jogo em análise pode fornecer a data e as equipas.
const history=/^(?:[úu]ltimos(?:\s+\d+)?\s+(?:jogos|resultados|confrontos)|hist[oó]rico(?: de confrontos)?|confrontos anteriores$|confrontos diretos|resultados anteriores|last(?:\s+\d+)?\s+(?:matches|games|results)|recent results|head[ -]to[ -]head|h2h|previous meetings|forma recente)\b/i;
const restart=/^(?:onzes? iniciais previstos|pr[oó]ximo jogo|antevis[aã]o|next match|match preview|preview|pr[eé]-jogo)\b/i;
const active=/^(?:live|ao vivo|em direto|em curso|intervalo|half time|full[ -]time|finalizado|terminado|jogo terminado|fim do jogo|ft|ht)\b|^\d{1,3}\s*['’′](?:\s|$)/im;
const score=/\b(\d{1,2})\s*[-–—]\s*(\d{1,2})\b/g;
function futureDay(s,now){
 const dates=[...s.matchAll(/\b(?:(20\d\d)-(\d\d)-(\d\d)|(\d{1,2})[./-](\d{1,2})[./-](20\d\d))\b/g)];
 if(dates.length!==1)return false;
 const [,y,m,d,dd,mm,yy]=dates[0];
 const iso=[y||yy,(m||mm).padStart(2,'0'),(d||dd).padStart(2,'0')].join('-');
 const t=Date.parse(iso+'T00:00:00Z');
 return t>now&&new Date(t).toISOString().slice(0,10)===iso;
}
export function kickoffCountdown(text){
 const matches=[...text.matchAll(/^kick[- ]?off in:[ \t\u00a0]*((?:\d{1,3}[dhms][ \t\u00a0]*){1,4})$/gim)];
 if(matches.length!==1||!/[1-9]/.test(matches[0][1]))return '';
 return matches[0][1].trim().replace(/\s+/g,' ');
}
function scheduledHeader(block){
 const rows=block.split('\n').filter(Boolean);
 const idx=rows.findIndex(x=>/^0\s*[-–—]\s*0$/.test(x));
 if(idx<1||!kickoffCountdown(block))return false;
 const alias=x=>/^\(.+\)$/.test(x);
 const home=rows[idx-(alias(rows[idx-1])?2:1)];
 const away=rows[idx+1];
 const next=rows[idx+(alias(rows[idx+2])?3:2)];
 if(!home||!away||!next||!kickoffCountdown(next))return false;
 const titles=rows.filter(x=>/^Match\s*\*.+\*\s*Trophy\s*Manager\.com$/i.test(x));
 if(titles.length!==1||fixtures(block,home).length!==1)return false;
 const game=fixtures(titles[0],home)[0];
 return game?.venue==='casa'&&fold(game.opponent)===fold(away);
}
export function previewBlock(raw,now=Date.now()){
 const rows=String(raw||'').split(/\r?\n/).map(x=>x.trim());
 let skip=false;
 const keep=[];
 for(const [index,line] of rows.entries()){
  if(/^Confrontos anteriores$/i.test(line)&&/^Estádio$/i.test(rows[index-1])&&/^Chat$/i.test(rows[index+1]))continue;
  if(history.test(line)){skip=true;continue;}
  if(restart.test(line))skip=false;
  if(!skip)keep.push(line);
 }
 const block=keep.join('\n');
 if(active.test(block))return null;
 const masked=block.replace(/\b(?:20\d\d-\d\d-\d\d|\d{1,2}[./-]\d{1,2}[./-]20\d\d|\d(?:\s*-\s*\d){2,4})\b/g,x=>' '.repeat(x.length));
 const scores=[...masked.matchAll(score)];
 if(!scores.length)return block;
 if(scores.length!==1)return null;
 const [token,h,a]=scores[0];
 if(+h||+a)return null;
 if(!/\b(?:20\d\d-\d\d-\d\d|\d{1,2}[./-]\d{1,2}[./-]20\d\d)\b/.test(block)&&scheduledHeader(block))return block;
 if(!futureDay(block,now))return null;
 // Um 0-0 futuro pode ser o separador entre os nomes das equipas.
 const i=scores[0].index;
 const normalized=block.slice(0,i)+' vs '+block.slice(i+token.length);
 return fixtures(normalized,'').length===1?normalized:null;
}

export const scorePage=s=>previewBlock(s)===null;
