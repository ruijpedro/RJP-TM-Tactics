import test from 'node:test';
import assert from 'node:assert/strict';
import {createTMShareableDiagnostic} from '../src/tm-shareable-diagnostic.js';
test('diagnóstico do relatório parcial contém apenas dados estruturais',()=>{
 const n={type:'post',kind:'partial',message:'Rival privado 123: texto secreto',missing:['data','local'],
  source:{path:'/matches/1900199',title:'Jogo FC Privado',textLength:1900,
  url:'https://trophymanager.com/matches/1900199?password=valor'}};
 const actual=createTMShareableDiagnostic(n,{version:'2.1.1',focusedImport:true});
 assert.equal(actual.state,'partial');assert.equal(actual.type,'post');
 assert.deepEqual(actual.missingFields,['data','local']);
 assert.deepEqual(actual.extractedFields,['resultado','equipas']);
 assert.equal(actual.textSize,'400-1999');
 assert.equal(actual.input,'botao-nativo-especifico');
 assert.doesNotMatch(JSON.stringify(actual),/1900199|Rival|Privado|secreto|password|valor|FC/);
});
test('capturas falhadas não afirmam que algum campo foi extraído',()=>{
 const r=createTMShareableDiagnostic({type:'preview',kind:'failed',message:'Falhou o parser',source:null});
 assert.deepEqual(r.extractedFields,[]);assert.deepEqual(r.missingFields,[]);
 assert.equal(r.issue,'captura-rejeitada');
 assert.equal(r.received,false);
});
test('captura pendente não se confunde com sucesso',()=>{
 const r=createTMShareableDiagnostic({type:'post',kind:'awaiting'});
 assert.equal(r.state,'awaiting');assert.equal(r.issue,'aguarda-captura');
 assert.equal(r.textSize,'indisponivel');
});
test('não aceita metadados de controlo desconhecidos',()=>{
 for(const bad of [{type:'market',kind:'ready'},{type:'post',kind:'admin'},null])
  assert.throws(()=>createTMShareableDiagnostic(bad));
});
test('versões ou campos maliciosos não são incluídos nos dados exportáveis',()=>{
 const r=createTMShareableDiagnostic({
  type:'preview',kind:'ready',missing:['senha','token'],source:{textLength:12000,path:'/home/?abc'}
 },{version:'2.1.1<script>alert(1)</script>'});
 assert.equal(r.appVersion,'desconhecida');
 assert.deepEqual(r.missingFields,[]);
 assert.deepEqual(r.extractedFields,[]);
 assert.doesNotMatch(JSON.stringify(r),/script|senha|token|abc/);
});

test('quando não há auditoria não presume que campos foram reconhecidos',()=>{
 const n={type:'post',kind:'partial',source:{title:'Relatório TM',textLength:7000}};
 const r=createTMShareableDiagnostic(n);
 assert.deepEqual(r.extractedFields,[]);
 assert.deepEqual(r.missingFields,[]);
});
