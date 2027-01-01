import test from 'node:test';
import assert from 'node:assert/strict';
import {routeTMCapture} from '../src/tm-capture-route.js';
import {parsePreviewCapture} from '../src/preview.js';
import {previewBlock} from '../src/tm-fixture.js';
const url='https://trophymanager.com/matches/123/',club='Meu FC';
const read=text=>routeTMCapture({url,text},{type:'preview',club});
const game='Antevisão\nMeu FC vs Rival FC\n2098-01-03';
test('histórico não fornece equipas nem datas',()=>{
 for(const title of ['Últimos 5 jogos','Head-to-head','Confrontos diretos','Recent results']){
  const text=game+'\n'+title+'\n2025-01-02\nOutro FC vs Meu FC\n3 - 1';
  assert.equal(read(text),'preview');
  const p=parsePreviewCapture({url,text},club);
  assert.deepEqual([p.opponent,p.venue,p.date],['Rival FC','casa','2098-01-03']);
  assert.ok(!p.excerpt.includes('Outro'));
 }
});
test('histórico anterior à secção da antevisão e colagem manual',()=>{
 const text='Últimos jogos\n0-2\n'+game;
 assert.equal(read(text),'preview');
 assert.equal(parsePreviewCapture({text},club).opponent,'Rival FC');
});
test('zero a zero com data futura e equipas em linhas separadas',()=>{
 const text='Rival FC\n0 - 0\nMeu FC\n03/01/2098';
 assert.equal(read(text),'preview');
 const p=parsePreviewCapture({url,text},club);
 assert.deepEqual([p.opponent,p.venue,p.date],['Rival FC','fora','2098-01-03']);
});
test('marcador incerto, em direto ou final não passa como antevisão',()=>{
 for(const text of ['Preview\n0-0','Meu FC 0-0 Rival FC\n2020-01-01',game+'\n2-0',game+'\nLive 45',game+'\nEm direto',game+'\nFim do jogo',game+'\n0-0\n2099-01-02',game+'\n0-0\nFC Um vs FC Dois']){
  assert.throws(()=>read(text),{code:'marcador-detetado'});
 }
 assert.throws(()=>read(game+'\nRelatório do jogo\nRelatório dos jogadores'),{code:'pagina-pos-jogo'});
});
test('data impossível, dia atual e formação',()=>{
 const now=Date.parse('2027-01-01T10:00Z');
 for(const d of ['31/02/2027','01-01-2027'])assert.equal(previewBlock('Meu FC 0-0 Rival FC\n'+d,now),null);
 assert.equal(read(game+'\nFormação 4-3-3'),'preview');
});
