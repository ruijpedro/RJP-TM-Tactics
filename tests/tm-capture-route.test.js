import test from 'node:test';
import assert from 'node:assert/strict';
import {routeTMCapture,isFinalTMReport,previewEvidence} from '../src/tm-capture-route.js';
const url='https://trophymanager.com/matches/123';
const preview={url,title:'Preview',text:'Próximo jogo\nA.D.C.R.Pereira vs. Leiria\n2026-12-13'};
const report={url,kind:'matchDom',captureType:'post',text:'A.D.C.R.Pereira\n3 - 1\nLeiria\nRelatório do Jogo\nRelatório dos Jogadores'};
test('pré-jogo confirmado importa como Preview',()=>{
 assert.equal(routeTMCapture(preview,{type:'preview'}),'preview');
 assert.equal(previewEvidence(preview.text),true);
 assert.equal(isFinalTMReport(preview.text),false);
});
test('pós-jogo confirmado importa como Relatório',()=>{
 assert.equal(routeTMCapture(report,{type:'post'}),'post');
 assert.equal(routeTMCapture({...report,captureType:''}),'post');
 assert.equal(isFinalTMReport(report.text),true);
});
test('a importação não mistura páginas nem aceita marcador em direto',()=>{
 assert.throws(()=>routeTMCapture(report,{type:'preview'}),/Pós-jogo/);
 assert.throws(()=>routeTMCapture(preview,{type:'post'}),/não é um relatório final/);
 assert.throws(()=>routeTMCapture({url,text:'00:00\n0 - 0'},{type:'post'}),/não é um relatório final/);
 assert.throws(()=>routeTMCapture({url,text:'Login / Início do jogo'},{type:'preview'}),/antevisão identificável/);
});
test('URL fora do TM e dados inválidos são rejeitados',()=>{
 assert.throws(()=>routeTMCapture({url:'https://example.test/matches/123',text:report.text}),/oficial/);
 assert.throws(()=>routeTMCapture({url:'http://trophymanager.com/matches/123',text:report.text}),/oficial/);
 assert.throws(()=>routeTMCapture(null),/oficial/);
});
test('um pedido de onze com plano existente conserva prioridade',()=>{
 assert.equal(routeTMCapture({url,kind:'matchDom',text:'Onze inicial'}, {matchId:'abc'}),'lineup');
 assert.equal(routeTMCapture({url,kind:'marketPlayer',text:'Perfil'}),'market');
});
test('APK antiga sem tipo explícito continua a encaminhar corretamente',()=>{
 assert.equal(routeTMCapture({url,text:report.text,kind:'matchDom'}),'post');
 assert.equal(routeTMCapture({url,text:preview.text,title:preview.title}),'preview');
});
