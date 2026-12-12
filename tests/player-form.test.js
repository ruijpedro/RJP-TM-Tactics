import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePlayerMatchRating,sanitizePlayerMatchRatings,assessPlayerForm,
 playerFormHistory,recommendRotation,rotationAlerts} from '../src/player-form.js';
const p={id:'111',name:'João Simões',fp:'M C',inj:'0',ban:'0',pas:12,tec:13,wor:14,pos:12,sta:15};
const alt={id:'222',name:'Pedro Costa',fp:'M C',inj:'0',ban:'0',pas:16,tec:15,wor:17,pos:15,sta:16};
const bad={id:'333',name:'Suspenso',fp:'M C',inj:'0',ban:'3',pas:20,tec:20,wor:20,pos:20};
const row=(id,date,score)=>({id,date,opponent:'Rival '+id,playerRatings:[{playerId:'111',playerName:'João Simões',rating:score,origin:'manual'}]});
test('nota individual válida só tem uma casa decimal e exige identidade confirmada',()=>{
 assert.equal(normalizePlayerMatchRating({playerId:'111',playerName:'João Simões',rating:'4,8'}).rating,4.8);
 for(const rating of ['',null,-1,10.1,4.86,'texto'])assert.throws(()=>normalizePlayerMatchRating({playerId:'111',playerName:'João',rating}));
 assert.throws(()=>normalizePlayerMatchRating({playerId:'',playerName:'João',rating:4}));
});
test('guarda uma única nota por jogador e jogo sem destruir histórico antigo',()=>{
 const source=[{playerId:'111',playerName:'João',rating:4.7},{playerId:'111',playerName:'João',rating:3.3},{playerId:'222',playerName:'Pedro',rating:6.5}];
 assert.equal(sanitizePlayerMatchRatings(source).length,2);
 assert.deepEqual(sanitizePlayerMatchRatings(null),[]);
});
test('João Simões: duas notas abaixo de cinco em dois jogos => revisão e rotação proposta',()=>{
 const matches=[row('a','2026-12-05',4.7),row('b','2026-12-10',4.5)];
 const assessment=assessPlayerForm(matches,'111');
 assert.equal(assessment.alert,true);
 assert.equal(assessment.gamesRated,2);
 assert.equal(assessment.lastTwo[0].rating,4.5);
 assert.equal(rotationAlerts(matches,[p,alt]).length,1);
 const rotation=recommendRotation(p,[p,alt,bad]);
 assert.equal(rotation.position,'MC');
 assert.equal(rotation.candidates[0].name,'Pedro Costa');
 assert.equal(rotation.candidates.some(x=>x.name==='Suspenso'),false);
});
test('a nota igual a 5 não gera alerta e jogos diferentes são obrigatórios',()=>{
 const m1=row('a','2026-12-05',4.1);
 const m2=row('b','2026-12-09',5.0);
 assert.equal(assessPlayerForm([m1,m2],'111').alert,false);
 assert.equal(assessPlayerForm([m1,{...m1}],'111').alert,false);
 assert.equal(playerFormHistory([m1,{...m1}],'111').length,1);
});
test('uma nota superior posterior desativa o alerta; classificação por TM não muda índice teórico',()=>{
 const rows=[row('a','2026-12-01',4.6),row('b','2026-12-03',4.1),row('c','2026-12-07',7.0)];
 assert.equal(assessPlayerForm(rows,'111').alert,false);
 assert.ok(recommendRotation(p,[p,alt]).candidates[0].index>0);
});
