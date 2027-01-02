// Cada regra compara um atributo rival com a resposta do nosso onze.
const speed=['pac','pac','Protege a profundidade com uma segunda cobertura.','Encurta o espaço e antecipa a receção.'];
const air=['hea','hea','Corta os cruzamentos na origem.','Disputa a primeira bola pelo ar.'];
const build=['pas','pos','Fecha as linhas de passe antes de pressionar.','Pressiona a saída e antecipa o passe.'];
const dribble=['tec','tac','Evita o desarme isolado e aproxima um segundo médio.','Pressiona quando receber de costas.'];
const routes={
 F:[['DC'],speed,air,['fin','mar','Aperta a marcação dentro da área.','Mantém a marcação e força o remate de longe.']],
 DC:[['F'],['pac','pac','Pede apoio frontal em vez de uma corrida longa.','Ataca as costas do central com passes em profundidade.'],
 ['hea','hea','Prefere cruzamentos rasteiros.','Procura o avançado com cruzamentos altos.'],
 ['mar','fin','Arrasta o central para fora da área e procura o segundo avançado.','Procura desmarcações curtas na área.']],
 DMC:[['OMC','MC'],['tac','tec','Circula a bola antes do contacto.','Procura o drible entre linhas.'],['pos','pas','Muda o centro do jogo para contornar o médio.','Procura passes verticais entre linhas.']],
 MC:[['MC','DMC'],dribble,build,['tac','tec','Joga a um toque para evitar o desarme.','Conduz pelo centro até atrair a pressão.']],
 OMC:[['DMC','MC'],dribble,build]
};
const valid=n=>Number.isInteger(n)&&n>=1&&n<=20;
function route(pos){
 if(routes[pos])return routes[pos];
 if(!/^(D|DM|M|OM)[RL]$/.test(pos))return null;
 const side=pos.endsWith('R')?'L':'R',wing=side==='L'?'esquerda':'direita';
 if(pos.startsWith('D'))return [['OM'+side,'M'+side],['pac','pac',
  'Na tua '+wing+', combina por dentro para evitar a corrida direta.',
  'Lança o teu ala pela '+wing+' nas costas do lateral.']];
 return [['D'+side,'DM'+side,'M'+side],['pac','pac',
  'Dá cobertura ao defensor da tua '+wing+' e fecha o corredor.',
  'Na tua '+wing+', aproxima o defensor para pressionar a receção.']];
}
const sector=pos=>/^(DC|DL|DR)$/.test(pos)?'Defesa':pos==='F'?'Ataque':'Meio-campo';
export function opponentPlan(slots,selection){
 const rows=[],groups=new Map();
 let evaluated=0;
 const field=slots.filter(x=>x.position!=='GK');
 for(const x of field){
  const rules=route(x.position);
  if(!rules||!x.player)continue;
  const [positions,...metrics]=rules;
  let compared=false;
  for(const [k,q,stop,exploit] of metrics){
   const value=x.player[k];
   if(!valid(value))continue;
   const ours=positions.map(pos=>(selection?.starters||[]).filter(s=>s.position===pos&&valid(s.player?.[q]))).find(a=>a.length);
   if(!ours)continue;
   compared=true;
   // Só declarar vantagem se ela se mantiver contra todas as opções nesta posição.
   const peers=ours.map(s=>s.player).sort((a,b)=>a[q]-b[q]);
   if(value>=peers[0][q]&&value<=peers.at(-1)[q])continue;
   const own=value>peers.at(-1)[q]?peers.at(-1):peers[0];
   const diff=value-own[q];
   if(Math.abs(diff)<3)continue;
   const row={x,own,k,q,diff,tip:diff>0?stop:exploit,sector:sector(x.position)};
   rows.push(row);
   const id=[row.sector,k,q,Math.sign(diff)].join('|');
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(row);
  }
  if(compared)evaluated++;
 }
 function best(sign){
  const found=new Set();
  return rows.filter(r=>r.diff*sign>0).sort((a,b)=>(b.diff-a.diff)*sign).filter(r=>{
   if(found.has(r.x))return false;
   found.add(r.x);return true;
  });
 }
 return {duels:rows,total:field.length,evaluated,strong:best(1),weak:best(-1),
  patterns:[...groups.values()].filter(g=>new Set(g.map(r=>r.x.player.id||r.x.player.name)).size>=2)};
}
