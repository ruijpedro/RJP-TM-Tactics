const tokens=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\d]+/gu)||[];
const clean=s=>String(s).split('·').at(-1).trim();
const same=(a,b)=>tokens(a).join('')===tokens(b).join('');
function resolve(name,pool){
 const t=tokens(clean(name)),surname=t.slice(1).join(' ');
 if(!surname)return '';
 const candidates=pool.filter(p=>{
  const n=tokens(p.name);
  return n.length>1&&(t[0].length===1?n[0][0]===t[0]:n[0]===t[0])&&n.slice(-t.length+1).join(' ')===surname;
 });
 return candidates.length===1?String(candidates[0].id??''):'';
}
function describe(list,players){
 const rows=list.starters,ids=rows.map(s=>resolve(s,players));
 const unique=ids.map(id=>id&&ids.indexOf(id)===ids.lastIndexOf(id)?id:'');
 const positions=rows.map(x=>x.split('·')[0].trim()).map(x=>x==='DM'?'MD':x);
 const [g,d,md,m,mo,a]=['GR','D','MD','M','MO','A'].map(p=>positions.filter(x=>x===p).length);
 const valid=g===1&&d>0&&rows.length===11&&d+md+m+mo+a===10;
 return {ids:unique,hits:unique.filter(Boolean).length,d,md,m,mo,a,valid,
  shape:valid?[d,md,m,mo,a].filter(Boolean).join('-'):'por confirmar'};
}
export function identify(predicted,players){
 const sides=predicted.sides.map(s=>describe(s,players));
 const best=sides[0].hits>sides[1].hits?0:1;
 // Uma inicial e apelido isolados não identificam um clube.
 const auto=sides[best].hits>=5&&sides[best].hits-sides[1-best].hits>=4?best:-1;
 return {sides,auto};
}
export function compareXI(ids,players){
 const selected=new Set(players.map(x=>String(x.id)));
 const hits=ids.filter(id=>id&&selected.has(id)).length;
 const known=ids.filter(Boolean).length;
 return {hits,known,extra:known===11?players.filter(p=>!ids.includes(String(p.id))).map(p=>p.name):[]};
}
export function scout(predicted,players,side,selection,doubts=[]){
 if(![0,1].includes(side))return null;
 const sides=identify(predicted,players).sides;
 const ours=sides[side],rival=sides[1-side];
 const xi=selection?.starters.map(x=>x.player)||[];
 const comparison=compareXI(ours.ids,xi);
 const advice=[];
 if(rival.valid){
  if(rival.a>=2)advice.push('Dois ou mais avançados podem prender os centrais. Mantém cobertura à frente da defesa.');
  if(rival.md>=2)advice.push('Dois ou mais médios defensivos protegem a zona central. Explora os corredores se tiveres jogadores adaptados.');
  if(rival.m>=4)advice.push('A linha de quatro ou mais médios pode dificultar a circulação. Procura apoios entre linhas.');
  if(rival.d===3)advice.push('Com três defesas, testa a largura e verifica se os médios adversários fecham os flancos.');
  if(rival.d>=5)advice.push('A última linha tem pelo menos cinco jogadores. Evita isolar o avançado e procura apoio próximo.');
  if(rival.md===0)advice.push('Não aparece um médio defensivo de raiz. Procura espaço atrás do meio-campo.');
  if(!advice.length)advice.push('Sem desequilíbrio evidente na distribuição por linhas. Começa com o estilo mais adequado ao teu onze.');
 }
 const doubtful=new Set(doubts.map(x=>resolve(x,players)).filter(Boolean));
 return {ours,rival,comparison,advice,watch:xi.filter(p=>doubtful.has(String(p.id))).map(p=>p.name)};
}
export function linkedPreview(op){
 const e=op?.previewEvidence;
 if(!e?.predicted||!same(op.name,e.opponent)||op.venue!==e.venue||op.date!==e.date)return null;
 return e;
}
export function snapshot(op,data,players){
 const e=linkedPreview(op);
 if(!e||!same(op.name,data.opponent)||!op.date||op.date!==data.matchDate||![0,1].includes(e.side))return;
 const {ours,rival}=scout(e.predicted,players,e.side);
 return {own:e.predicted.sides[e.side].starters,other:e.predicted.sides[1-e.side].starters,
  ids:ours.ids,shape:ours.shape,rivalShape:rival.shape,tactics:e.predicted.tactics,doubts:e.predicted.doubts};
}
export function normalizeSnapshot(s){
 if(!s||!Array.isArray(s.own)||!Array.isArray(s.other)||!Array.isArray(s.ids)||s.ids.length!==s.own.length||s.ids.length>11)return;
 const list=(a,n)=>Array.isArray(a)?a.slice(0,n).map(x=>String(x??'').slice(0,100)):[];
 const ids=list(s.ids,11);
 if(new Set(ids.filter(Boolean)).size!==ids.filter(Boolean).length)return;
 return {own:list(s.own,11),other:list(s.other,11),ids,shape:String(s.shape||'').slice(0,25),rivalShape:String(s.rivalShape||'').slice(0,25),tactics:list(s.tactics,6),doubts:list(s.doubts,12)};
}
