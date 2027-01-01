const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\d]/gu,'');
const team=s=>s.length>=2&&s.length<=70&&/\p{L}/u.test(s)&&!/[|<>:@/]|https?|\b(?:login|password|entrar|trophy manager|preview|antevisão)\b/i.test(s);
export function fixtures(text,club){
 const rows=String(text||'').slice(0,25000).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,200);
 const matches=new Map();
 for(let i=0;i<rows.length;i++){
  let line=rows[i];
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
export const scorePage=s=>/^\s*(?:\d{1,2}\s*[-–]\s*\d{1,2}|live|ao vivo|em direto|full time|finalizado)\s*$|[^\d-]\s+\d{1,2}\s*[-–]\s*\d{1,2}\s+[^\d-]/im.test(s);
