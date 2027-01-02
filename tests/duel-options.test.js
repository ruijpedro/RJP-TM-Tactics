import test from 'node:test';
import assert from 'node:assert/strict';
import {duelOptions} from '../src/duel-options.js';
import {opponentPlan} from '../src/opponent-plan.js';
const player=(id,pac,attrs={})=>({id,name:id,fp:'D C',condition:96,mar:15,pos:15,tac:15,hea:17,str:15,pac,...attrs});
const starter=player('a',11);
const rivals=[{position:'F',player:{name:'Rival',pac:18,hea:14}}];
function simulate(bench,history=[]){
 const lineup={starters:[{position:'DC',player:starter}],bench:bench.map(player=>({player}))};
 const plan=opponentPlan(rivals,lineup);
 const before=JSON.stringify(lineup);
 const result=duelOptions(rivals,lineup,plan,plan.strong[0],history);
 assert.equal(JSON.stringify(lineup),before);
 return result;
}
test('calcula ganho de velocidade e perda da vantagem aérea',()=>{
 const [option]=simulate([player('b',17,{hea:15})]);
 assert.equal(option.gap,1);
 assert.deepEqual(option.losses,['hea']);
 assert.equal(option.lost[0].k,'hea');
 assert.equal(option.risks.length,0);
});
test('prefere a alternativa sem nova ameaça e identifica o risco da outra',()=>{
 const options=simulate([player('b',20,{hea:11}),player('c',17)]);
 assert.equal(options[0].p.id,'c');
 assert.equal(options[1].risks[0].k,'hea');
 assert.equal(options[1].gap,-2);
});
test('aplica restrições do banco e do estado físico',()=>{
 for(const data of [{id:'a'},{condition:null},{condition:84},{inj:1},{ban:1},{fp:'GK'},{pac:12},{mar:12},{hea:0}])
  assert.deepEqual(simulate([player('b',17,data)]),[]);
});
test('evita expulso e duas notas baixas com minutos relevantes',()=>{
 const p=player('b',17);
 const match=(row)=>({playerRatings:[{playerId:'b',...row}]});
 const low=match({rating:4,minutes:80});
 assert.deepEqual(simulate([p],[low,low]),[]);
 assert.deepEqual(simulate([p],[match({red:true})]),[]);
 assert.equal(simulate([p],[low,match({rating:4,minutes:12})]).length,1);
});
