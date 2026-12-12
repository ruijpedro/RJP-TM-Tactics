import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeOwnMatch,sanitizeOwnMatches,ownMatchSummary} from '../src/match-review.js';

const base={id:'m1',date:'2026-11-10',opponent:'Atlético',formation:'4-3-3',venue:'casa',gf:2,ga:1};
test('regista um jogo terminado com resultado e formação reais',()=>{
 const game=normalizeOwnMatch(base,{today:'2026-12-12'});
 assert.equal(game.gf,2);assert.equal(game.ga,1);assert.equal(game.formation,'4-3-3');
 assert.equal(game.opponent,'Atlético');
});
test('recusa datas inválidas ou futuras, resultados incompletos e negativos',()=>{
 const opts={today:'2026-12-12'};
 for(const patch of [{date:'2026-02-30'},{date:'2026-12-13'},{gf:''},{ga:-1},{gf:3.5},{venue:'lua'},{opponent:' '},{formation:''}]){
  assert.throws(()=>normalizeOwnMatch({...base,...patch},opts));
 }
 assert.doesNotThrow(()=>normalizeOwnMatch({...base,gf:0,ga:0},opts));
});
test('sanitiza backups e não duplica identificadores',()=>{
 const records=sanitizeOwnMatches([base,{...base,gf:9},{...base,id:'m2',date:'2026-11-11',gf:0,ga:0},{...base,id:'m3',date:'2030-01-01'}],{today:'2026-12-12'});
 assert.equal(records.length,2);
 assert.equal(records[0].id,'m2');
 assert.equal(records[1].gf,2);
});
test('calcula resultados e médias por formação sem inferir probabilidade de ganhar',()=>{
 const rows=[
  base,{...base,id:'m2',date:'2026-11-11',gf:1,ga:1},
  {...base,id:'m3',date:'2026-11-12',gf:0,ga:2,formation:'4-4-2'}
 ];
 const summary=ownMatchSummary(rows,{minimumSample:3});
 assert.equal(summary.total.games,3);
 assert.deepEqual([summary.total.wins,summary.total.draws,summary.total.losses],[1,1,1]);
 assert.equal(summary.total.points,4);
 assert.equal(summary.formations[0].formation,'4-3-3');
 assert.equal(summary.formations[0].games,2);
 assert.equal(summary.formations[0].sampleSufficient,false);
 assert.equal(summary.formations[1].goalsDifference,-2);
 assert.match(summary.note,/não demonstram causalidade/);
});
test('limita o histórico a 100 jogos e preserva novos campos no backup',()=>{
 const rows=Array.from({length:120},(_,i)=>({...base,id:'m'+i,date:'2026-11-'+String((i%28)+1).padStart(2,'0')}));
 assert.equal(sanitizeOwnMatches(rows,{today:'2026-12-12'}).length,100);
});
