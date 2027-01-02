import test from 'node:test';
import assert from 'node:assert/strict';
import {opponentPlan} from '../src/opponent-plan.js';
import {priorities} from '../src/scout-priority.js';
const slot=(position,name,skills)=>({position,player:{name,...skills}});
const lineup={starters:[slot('F','Ponta',{pac:16,hea:12}),slot('DL','Esquerdo',{pac:12}),slot('DR','Direito',{pac:20})]};
test('distingue força aérea e fragilidade nas costas do mesmo defesa',()=>{
 const p=opponentPlan([slot('DC','Central',{pac:13,hea:18})],lineup);
 assert.equal(p.strong[0].diff,6);
 assert.equal(p.weak[0].diff,-3);
 assert.equal(p.evaluated,1);
 assert.equal(p.patterns.length,0);
});
test('não extrapola a partir de valores em falta, posições desconhecidas ou guarda-redes',()=>{
 const p=opponentPlan([slot('GK','GR',{pac:1}),slot('DC','A',{pac:0,hea:21}),slot('','B',{pac:19})],lineup);
 assert.deepEqual([p.total,p.evaluated,p.strong.length,p.weak.length],[2,0,0,0]);
});
test('não generaliza quando os dois centrais oferecem respostas diferentes',()=>{
 const p=opponentPlan([slot('F','Rival',{pac:15})],{starters:[slot('DC','Um',{pac:10}),slot('DC','Dois',{pac:18})]});
 assert.equal(p.strong.length+p.weak.length,0);
});
test('repete o alerta por setor só quando há dois jogadores com a mesma fragilidade',()=>{
 const p=opponentPlan([slot('DC','Um',{pac:11}),slot('DC','Dois',{pac:12}),slot('DC','Três',{pac:14})],lineup);
 assert.equal(p.patterns.length,1);
 assert.equal(p.patterns[0].length,2);
 assert.equal(p.weak[0].x.player.name,'Um');
});
test('a direita rival enfrenta a esquerda da nossa equipa',()=>{
 const p=opponentPlan([slot('MR','Ala',{pac:19})],lineup);
 assert.equal(p.strong[0].own.name,'Esquerdo');
 assert.match(p.strong[0].tip,/esquerda/);
});
test('prioriza a confirmação de uma oportunidade concreta',()=>{
 const list=['A','B'].map((name,i)=>({...slot('DC',name,{pac:i?9:15}),role:'D',key:name,missing:['mar']}));
 assert.equal(priorities(list,lineup)[0].x.key,'B');
});
