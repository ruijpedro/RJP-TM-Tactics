import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePreviewCapture} from '../src/preview.js';
const title='Match * Clube A vs. Clube B * TrophyManager.com';
const text='Clube A\nÉPOCA 92\nSEDECLUBEFINANÇASESTÁDIOCONTA\nA carregar o jogo\nSAIR 20:00:50';
test('título e cabeçalho durante o carregamento',()=>{
 const p=parsePreviewCapture({title,text});
 assert.deepEqual([p.opponent,p.venue,p.date,p.loading],['Clube B','casa','',true]);
});
test('o clube configurado prevalece e um terceiro clube não é associado',()=>{
 assert.equal(parsePreviewCapture({title,text},'Clube B').venue,'fora');
 assert.equal(parsePreviewCapture({title,text},'Clube C').opponent,'');
 assert.equal(parsePreviewCapture({title,text:'A carregar o jogo'}).venue,'');
});
test('data da partida carregada',()=>{
 const p=parsePreviewCapture({title,text:'03/01/2027'},'Clube A');
 assert.deepEqual([p.opponent,p.date,p.loading],['Clube B','2027-01-03',false]);
});
