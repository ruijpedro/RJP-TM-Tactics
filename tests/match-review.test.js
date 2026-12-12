import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeOwnMatch,sanitizeOwnMatches,ownMatchSummary,normalizeActualStarters} from '../src/match-review.js';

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

test('registos antigos mantêm-se válidos, com força do adversário por classificar',()=>{
 const old=normalizeOwnMatch(base,{today:'2026-12-12'});
 assert.equal(old.opponentLevel,'desconhecido');
 assert.equal(sanitizeOwnMatches([base],{today:'2026-12-12'}).length,1);
 assert.throws(()=>normalizeOwnMatch({...base,opponentLevel:'mais ou menos'}, {today:'2026-12-12'}));
});
test('filtra local e nível sem misturar confrontos não equivalentes',()=>{
 const rows=[
  {...base,id:'a',opponentLevel:'superior'},
  {...base,id:'b',date:'2026-11-11',gf:3,ga:0,venue:'fora',opponentLevel:'inferior'},
  {...base,id:'c',date:'2026-11-12',gf:0,ga:2,opponentLevel:'equivalente',formation:'4-4-2'},
  {...base,id:'d',date:'2026-11-13',gf:1,ga:1},
 ];
 const all=ownMatchSummary(rows,{venue:'todos',opponentLevel:'todos'});
 assert.equal(all.allTotal.games,4);
 assert.equal(all.classification.known,3);
 assert.equal(all.classification.unknown,1);
 const comparable=ownMatchSummary(rows,{venue:'casa',opponentLevel:'superior'});
 assert.equal(comparable.total.games,1);
 assert.equal(comparable.total.points,3);
 assert.equal(comparable.formations.length,1);
 assert.equal(comparable.evidence,'insuficiente');
 const weak=ownMatchSummary(rows,{venue:'fora',opponentLevel:'inferior'});
 assert.equal(weak.total.games,1);
 assert.equal(weak.total.gf,3);
 assert.throws(()=>ownMatchSummary(rows,{venue:'internacional'}));
});
test('diferença de pontos entre formações só aparece com amostras mínimas nas mesmas condições',()=>{
 const rows=[];
 for(let i=0;i<5;i++){
  rows.push({...base,id:'a-'+i,date:'2026-11-'+String(i+1).padStart(2,'0'),opponentLevel:'equivalente',venue:'casa',formation:'4-3-3',gf:2,ga:1});
  rows.push({...base,id:'b-'+i,date:'2026-11-'+String(i+11).padStart(2,'0'),opponentLevel:'equivalente',venue:'casa',formation:'4-4-2',gf:1,ga:1});
 }
 const filtered=ownMatchSummary(rows,{venue:'casa',opponentLevel:'equivalente'});
 assert.equal(filtered.comparison.first,'4-3-3');
 assert.equal(filtered.comparison.second,'4-4-2');
 assert.equal(filtered.comparison.ppgDifference,2);
 assert.equal(filtered.comparison.firstGames,5);
 assert.equal(filtered.evidence,'amostra-minima-comparavel');
 assert.match(filtered.note,/não demonstram causalidade/);
 const tooNarrow=ownMatchSummary(rows,{venue:'fora',opponentLevel:'equivalente'});
 assert.equal(tooNarrow.comparison,null);
 assert.equal(tooNarrow.evidence,'sem-jogos');
});
test('interface inclui editor dos jogos antigos, filtros e preserva backup',()=>{
 const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(source,/data-match-level/);
 assert.match(source,/id="reviewVenue"/);
 assert.match(source,/id="reviewLevel"/);
 assert.match(source,/matchHistory:sanitizeOwnMatches\(d\.matchHistory\)/);
});

test('registo pós-jogo antigo sem plano permanece válido; plano opcional é conservado',()=>{
 const old=normalizeOwnMatch(base,{today:'2026-12-12'});
 assert.equal(old.planId,'');
 const newer=normalizeOwnMatch({...base,planId:'rjp-plan-123'},{today:'2026-12-12'});
 assert.equal(newer.planId,'rjp-plan-123');
 const sanitized=sanitizeOwnMatches([newer],{today:'2026-12-12'});
 assert.equal(sanitized[0].planId,'rjp-plan-123');
});

test('o onze utilizado necessita de exatamente 11 IDs distintos com nomes',()=>{
 const actual=Array.from({length:11},(_,i)=>({id:'x'+i,name:'Titular '+i}));
 assert.deepEqual(normalizeActualStarters(actual),actual);
 assert.throws(()=>normalizeActualStarters(actual.slice(0,10)));
 assert.throws(()=>normalizeActualStarters(actual.map((x,i)=>i===1?{id:'x0',name:x.name}:x)));
 assert.throws(()=>normalizeActualStarters(actual.map((x,i)=>i===2?{id:x.id,name:''}:x)));
});
test('resultados antigos e registos incompletos não se perdem ao adicionar onze real',()=>{
 const before=normalizeOwnMatch(base,{today:'2026-12-12'});
 assert.equal(before.actualStarters,null);
 const broken=normalizeOwnMatch({...base,actualStarters:[{id:'x',name:'Só um'}]},{today:'2026-12-12'});
 assert.equal(broken.id,base.id);
 assert.equal(broken.actualStarters,null);
 const complete=Array.from({length:11},(_,i)=>({id:'r'+i,name:'Jogador '+i}));
 const updated=normalizeOwnMatch({...base,actualStarters:complete},{today:'2026-12-12'});
 assert.equal(updated.actualStarters.length,11);
 assert.deepEqual(sanitizeOwnMatches([updated],{today:'2026-12-12'})[0].actualStarters,complete);
});

test('o relatório importado sobrevive ao saneamento do histórico sem alterar o onze',()=>{
 const actual=Array.from({length:11},(_,i)=>({id:'m'+i,name:'Titular '+i}));
 const source={...base,actualStarters:actual,reportEvidence:{
  sourceUrl:'https://trophymanager.com/matches/987',
  homeTeam:'Meu clube',awayTeam:'Rival',
  stats:{shots:{home:8,away:4}},events:['51’ Golo'],ratings:[{name:'T. Abreu',rating:8.4}]
 }};
 const result=normalizeOwnMatch(source,{today:'2026-12-12'});
 assert.equal(result.reportEvidence.stats.shots.home,8);
 assert.equal(result.reportEvidence.ratings[0].rating,8.4);
 assert.equal(result.actualStarters.length,11);
 assert.equal(sanitizeOwnMatches([result],{today:'2026-12-12'})[0].reportEvidence.events.length,1);
});
test('não guarda evidência de fontes alheias ao TM',()=>{
 const value=normalizeOwnMatch({...base,reportEvidence:{sourceUrl:'https://example.org/',stats:{shots:{home:8,away:4}}}},{today:'2026-12-12'});
 assert.equal(value.reportEvidence,null);
});

test('o histórico guarda notas individuais sem perder relatórios, onze ou planos antigos',()=>{
 const original={...base,planId:'plano',playerRatings:[
  {playerId:'001',playerName:'João Simões',rating:4.7,origin:'manual'},
  {playerId:'002',playerName:'Colega',rating:7.1,origin:'manual'}
 ]};
 const value=normalizeOwnMatch(original,{today:'2026-12-12'});
 assert.equal(value.playerRatings.length,2);
 assert.equal(value.playerRatings[0].rating,4.7);
 assert.equal(value.planId,'plano');
 assert.deepEqual(normalizeOwnMatch(base,{today:'2026-12-12'}).playerRatings,[]);
 assert.equal(sanitizeOwnMatches([value],{today:'2026-12-12'})[0].playerRatings.length,2);
});
