import test from 'node:test';
import assert from 'node:assert/strict';
import {routeTMCapture} from '../src/tm-capture-route.js';
import {parsePreviewCapture} from '../src/preview.js';
import {createTMShareableDiagnostic} from '../src/tm-shareable-diagnostic.js';
const url='https://trophymanager.com/matches/321/',club='União FC';
const read=text=>routeTMCapture({url,text},{type:'preview',club});
test('APK antiga, sem palavra-chave e em três linhas',()=>{
 const text='Rival SC\n–\nUnião FC\n03/01/2027';
 assert.equal(read(text),'preview');
 const p=parsePreviewCapture({url,text},club);
 assert.deepEqual([p.opponent,p.venue,p.date],['Rival SC','fora','2027-01-03']);
});
test('sem clube conhecido não inventa o local',()=>{
 const text='Rival SC vs União FC';
 assert.equal(read(text),'preview');
 assert.equal(parsePreviewCapture({text}).venue,'');
});
test('vários jogos não são associados à primeira data',()=>{
 const text='União FC vs Rival SC\n03/01/2027\nClube B vs União FC';
 assert.throws(()=>read(text),{code:'varios-jogos'});
 const p=parsePreviewCapture({text},club);
 assert.equal(p.date+p.opponent+p.venue,'');
});
test('outros idiomas',()=>{
 for(const t of ['Próximo partido','Prochain match','Vorschau','Anteprima','Pré-jogo'])assert.equal(read(t),'preview');
});
test('motivo seguro sem divulgar conteúdo',()=>{
 for(const [text,reason] of [['','pagina-vazia'],['Login / Preview','pagina-login'],['Match report\nPreview','pagina-pos-jogo'],['Preview\n2 - 0','marcador-detetado'],['Menu','antevisao-nao-identificada']]){
  assert.throws(()=>read(text),{code:reason});
  const d=createTMShareableDiagnostic({kind:'failed',type:'preview',reason,reviewText:'privado',source:{title:'privado'}});
  assert.equal(d.issue,reason);
  assert.ok(!JSON.stringify(d).includes('privado'));
 }
 assert.equal(createTMShareableDiagnostic({kind:'failed',type:'preview',reason:'privado'}).issue,'captura-rejeitada');
});
test('a colagem manual também rejeita um relatório final',()=>{
 assert.throws(()=>parsePreviewCapture({text:'Relatório do jogo\nUnião FC vs Rival SC'},club),/antevisão/);
});
