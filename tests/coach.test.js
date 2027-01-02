import test from 'node:test';
import assert from 'node:assert/strict';
import {coach,training} from '../src/coach.js';
const p=(id,changes={})=>({id,name:'Teste '+id,fp:'D C',condition:97,mar:8,tac:12,pos:13,hea:14,str:14,...changes});
const lineup=(players,bank)=>({starters:players.map(player=>({position:'DC',player})),bench:bank.map(player=>({player}))});
const match=(rating,extra={})=>({playerRatings:[{playerId:'a',rating,...extra}]});
const a=p('a'),b=p('b'),c=p('c');
test('uma nota isolada ou uma passagem curta não exige rotação',()=>{
 for(const games of [[match(4)],[match(4),match(7)],[match(4,{minutes:12}),match(4)],[match(4),match(4,{minutes:12})],[match(4),{},match(3)]]){
 const row=coach(games,[a,b],lineup([a],[b]))[0];
 assert.ok(row.priority<3);assert.equal(row.alternative,undefined);
 }
});
test('duas notas fracas selecionam uma opção elegível do banco',()=>{
 const bench=[p('x',{ban:1}),p('y',{inj:3}),p('z',{condition:78}),p('g',{fp:'GK'}),b];
 const row=coach([match(4),match(4.5)],[a,...bench],lineup([a],bench))[0];
 assert.equal(row.alternative.p.id,'b');assert.equal(row.average,4.25);
});
test('um suplente não cobre duas trocas simultâneas',()=>{
 const players=[p('a',{condition:70}),p('b',{condition:75})];
 const rows=coach([match(7)],players,lineup(players,[c]));
 assert.equal(rows.filter(r=>r.alternative).length,1);
});
test('treino adaptado e ausência de dados',()=>{
 assert.equal(training(a,'DC').name,'Marcação');
 assert.equal(training({...a,fin:8},'F').name,'Finalização');
 assert.equal(training({},'GK'),null);
});
test('alerta disciplinar pede confirmação sem declarar suspensão',()=>{
 const row=coach([match(7,{red:1})],[a],lineup([a],[]))[0];
 assert.match(row.action,/Confirmar suspensão/);
});
import {assessPlayerForm} from '../src/player-form.js';
test('os alertas do histórico respeitam os minutos',()=>{
 const rows=[10,90].map((minutes,i)=>({id:String(i),date:'2027-01-0'+(i+1),playerRatings:[{playerId:'a',playerName:'Teste',rating:4,minutes}]}));
 assert.equal(assessPlayerForm(rows,'a').alert,false);
});
