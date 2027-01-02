// Prioridades de observação, não uma avaliação de qualidade do jogador.
const roles={
 A:[6,'Confirma se os teus centrais precisam de cobertura nas costas ou nos cruzamentos.'],
 MO:[5,'Verifica se consegue receber entre linhas ou acelerar pelo corredor.'],
 D:[4,'Procura espaço para o teu avançado ou para o extremo.'],
 M:[3,'Confirma se pode lançar ataques ou ganhar vantagem na ala.'],
 MD:[3,'Avalia se pode travar a progressão do teu meio-campo.']
};
const valid=n=>Number.isInteger(n)&&n>=1&&n<=20;
function rank(x,ours){
 let [score,reason]=roles[x.role];
 const pos=x.position,p=x.player;
 let targets=[],skill='pac',rivalSkill='pac',label='velocidade';
 if(pos==='F')targets=['DC'];
 else if(pos==='DC')targets=['F'];
 else if(pos==='OMC'){targets=['DMC','MC'];skill='tac';rivalSkill='tec';label='desarme';}
 else if(/^(D|DM|M|OM)[RL]$/.test(pos)){
  const side=pos.endsWith('R')?'L':'R';
  targets=(pos.length===2?['OM','M']:['D','DM','M']).map(r=>r+side);
  reason='Verifica a velocidade para preparar o duelo na tua '+(side==='L'?'esquerda.':'direita.');
 }
 const pair=ours.filter(s=>targets.includes(s.position)&&valid(s.player?.[skill])).sort((a,b)=>a.player[skill]-b.player[skill])[0];
 if(pair){
  const n=pair.player[skill],other=p[rivalSkill];
  const risk=valid(other)?other-n:14-n;
  score+=Math.max(0,Math.min(6,risk));
  reason=pair.player.name+' tem '+n+'/20 de '+label+'. '+reason;
 }
 const rec=Number(p.rec);
 if(rec>0&&rec<=5){score+=rec;reason+=' REC '+rec.toLocaleString('pt-PT')+'.';}
 if(valid(p.pac)&&p.pac>=17){score+=2;reason+=' Velocidade de '+p.pac+'/20.';}
 return {x,score,reason};
}
export function priorities(list,selection,observed={}){
 const candidates=list.filter(x=>x.missing.length&&!x.later&&!observed[x.key]?.position)
  .map(x=>rank(x,selection?.starters||[]));
 const touched=list.filter(x=>x.later||observed[x.key]?.position);
 const used=new Set(touched.map(x=>x.role)),chosen=[];
 const weight=c=>c.score-(used.has(c.x.role)?4:0);
 while(candidates.length&&chosen.length+touched.length<3){
  candidates.sort((a,b)=>weight(b)-weight(a));
  const top=candidates.shift();
  chosen.push(top);
  used.add(top.x.role);
 }
 return chosen;
}
