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
