import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPageLineupCandidates} from '../src/tm-match-capture.js';
const players=Array.from({length:15},(_,i)=>({id:String(i+1),name:'Jogador '+String(i+1).padStart(2,'0')}));
const url='https://trophymanager.com/matches/123';
test('capta candidatos completos sob cabeçalho explícito, nunca os guarda como titulares',()=>{
 const text='Relatório\nStarting XI\n'+players.slice(0,11).map(x=>x.name).join('\n')+'\nBench\n'+players.slice(11).map(x=>x.name).join('\n');
 const r=matchPageLineupCandidates({url,text},players);
 assert.equal(r.explicitLineupSection,true);
 assert.equal(r.suggested.length,11);
 assert.equal(r.candidates.length,11);
 assert.ok(r.note.includes('Confirma'));
});
test('sem separador de titulares recolhe apenas pistas e não pré-seleciona',()=>{
 const text='Eventos de jogo\n'+players.slice(0,11).map(p=>p.name).join('\n');
 const r=matchPageLineupCandidates({url,text},players);
 assert.equal(r.suggested.length,0);
 assert.equal(r.explicitLineupSection,false);
 assert.equal(r.candidates.length,11);
});
test('não importa dados de outros domínios nem inventa jogadores',()=>{
 assert.throws(()=>matchPageLineupCandidates({url:'https://example.com',text:'Starting XI\nJogador 01'},players));
 const x=matchPageLineupCandidates({url,text:'Starting XI\nOutra pessoa'},players);
 assert.equal(x.candidates.length,0);
});
test('nome de suplente não entra na pré-seleção sob secção explícita',()=>{
 const text='Onze inicial\n'+players.slice(0,10).map(p=>p.name).join('\n')+'\nSuplentes\n'+players[12].name;
 const r=matchPageLineupCandidates({url,text},players);
 assert.equal(r.candidates.length,10);
 assert.equal(r.suggested.length,0);
});

test('usa IDs reais do DOM para distinguir titulares de suplentes, mesmo com nomes abreviados',()=>{
 const domLinks=players.map((p,i)=>({
  playerId:p.id,name:'J. '+(i+1),
  tags:i<11?['a player-link','li starting lineup home-team']:['a player-link','li bench home-team']
 }));
 const r=matchPageLineupCandidates({url,kind:'matchDom',text:'Relatório do jogo',domLinks},players);
 assert.equal(r.source,'dom');
 assert.equal(r.matchedById,15);
 assert.equal(r.candidates.length,15);
 assert.equal(r.suggested.length,11);
 assert.deepEqual(r.suggested.map(p=>p.id),players.slice(0,11).map(p=>p.id));
});
test('não pré-seleciona titulares quando o DOM só identifica a pertença ao plantel',()=>{
 const domLinks=players.slice(0,11).map(p=>({playerId:p.id,tags:['a player-link','div match-panel']}));
 const r=matchPageLineupCandidates({url,kind:'matchDom',text:'Relatório do jogo',domLinks},players);
 assert.equal(r.source,'dom');
 assert.equal(r.candidates.length,11);
 assert.equal(r.suggested.length,0);
});
test('marca conflito se o mesmo jogador aparece como titular e no banco',()=>{
 const domLinks=players.slice(0,11).map(p=>({playerId:p.id,tags:['a player-link','div starting lineup']}));
 domLinks.push({playerId:players[0].id,tags:['a player-link','div bench']});
 const r=matchPageLineupCandidates({url,text:'Relatório do jogo',domLinks},players);
 assert.equal(r.suggested.length,0);
 assert.match(r.note,/bloqueada/);
});
test('ignora IDs do adversário que não pertencem ao plantel importado',()=>{
 const domLinks=players.slice(0,11).map(p=>({playerId:p.id,tags:['a link','div starting lineup']}));
 domLinks.push({playerId:'99999',tags:['a link','div starting lineup away-team']});
 const r=matchPageLineupCandidates({url,text:'Relatório do jogo',domLinks},players);
 assert.equal(r.candidates.length,11);
 assert.equal(r.suggested.length,11);
 assert.equal(r.matchedById,11);
});
test('nunca confia em DOM de outro domínio e mantém fallback apenas textual em APK antiga',()=>{
 assert.throws(()=>matchPageLineupCandidates({url:'https://example.com/matches/42',text:'Relatório',domLinks:[{playerId:'1'}]},players));
 const old=matchPageLineupCandidates({url,text:'Starting XI\n'+players.slice(0,11).map(p=>p.name).join('\n')},players);
 assert.equal(old.source,'text');
 assert.equal(old.suggested.length,11);
});
