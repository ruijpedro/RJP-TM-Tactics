import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectTMExtraction,importedSourceSummary,pendingTMIntent} from '../src/tm-import-status.js';
test('antevisão parcial identifica lacunas sem inventar adversário',()=>{
 const partial=inspectTMExtraction('preview',{opponent:'',date:'2026-12-13',venue:''});
 assert.equal(partial.complete,false);assert.deepEqual(partial.missing,['adversario','local']);
 assert.match(partial.message,/por confirmar/);
 const complete=inspectTMExtraction('preview',{opponent:'União de Leiria',date:'2026-12-13',venue:'casa'});
 assert.equal(complete.complete,true);
});
test('relatório com resultado mas sem data / local requer confirmação',()=>{
 const result=inspectTMExtraction('post',{homeGoals:3,awayGoals:1,homeTeam:'ADC Pereira',awayTeam:'Leiria'});
 assert.equal(result.complete,false);
 assert.equal(result.fields.resultado,true);
 assert.deepEqual(result.missing,['data','local']);
});
test('uma partida sem marcador não é sinalizada como resultado reconhecido',()=>{
 const result=inspectTMExtraction('post',{homeGoals:null,awayGoals:null});
 assert.equal(result.fields.resultado,false);
 assert.equal(result.complete,false);
});
test('o diagnóstico nunca incorpora texto, token no URL ou query privada',()=>{
 const src=importedSourceSummary({title:'Trophy Manager',url:'https://trophymanager.com/matches/321?token=secreto#frag',text:'Password: segredo'});
 assert.deepEqual(src,{title:'Trophy Manager',path:'/matches/321',textLength:17});
 assert.doesNotMatch(JSON.stringify(src),/secreto|Password/);
 assert.equal(importedSourceSummary({url:'https://evil.example/'}).path,'');
});
test('intenção é conservada apenas dentro da validade e sem IDs inesperados',()=>{
 const now=1000000000;
 assert.deepEqual(pendingTMIntent(JSON.stringify({type:'preview',createdAt:now-1000}),{now}),{type:'preview',createdAt:now-1000});
 assert.deepEqual(pendingTMIntent(JSON.stringify({matchId:'abc',createdAt:now-1000}),{now}),{matchId:'abc',createdAt:now-1000});
 assert.equal(pendingTMIntent(JSON.stringify({type:'post',createdAt:now-3700000}),{now}),null);
 assert.equal(pendingTMIntent('{"type":"unknown","createdAt":99}',{now:99}),null);
 assert.equal(pendingTMIntent('{}'),null);
});
