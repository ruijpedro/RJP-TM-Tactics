import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {routeTMCapture} from '../src/tm-capture-route.js';
import {parsePreviewCapture} from '../src/preview.js';
import {parseMatchReportCapture} from '../src/tm-match-report.js';
import {inspectTMExtraction} from '../src/tm-import-status.js';

const url='https://trophymanager.com/matches/9988';
test('Pré-jogo: captura real modelada, adversário/data/local identificados',()=>{
 const payload={kind:'previewCapture',captureType:'preview',url,title:'Preview do próximo jogo',club:'A. D. C. R. Pereira',
  text:'Next match\n2026-12-13\nA.D.C.R.Pereira vs. União Desportiva de Leiria'};
 assert.equal(routeTMCapture(payload,{type:'preview'}),'preview');
 const parsed=parsePreviewCapture(payload,'A. D. C. R. Pereira');
 assert.equal(parsed.opponent,'União Desportiva de Leiria');
 assert.equal(parsed.date,'2026-12-13');
 assert.equal(parsed.venue,'casa');
 assert.equal(inspectTMExtraction('preview',parsed).complete,true);
});
test('Pré-jogo: calendário genérico é recebido como informação parcial, sem inventar adversário',()=>{
 const payload={url,title:'Calendário TM',text:'Calendário\nFC Um vs FC Dois\nFC Três vs FC Quatro\n2026-12-13',club:'A.D.C.R. Pereira'};
 assert.equal(routeTMCapture(payload,{type:'preview'}),'preview');
 const parsed=parsePreviewCapture(payload);
 assert.equal(parsed.opponent,'');
 const assessment=inspectTMExtraction('preview',parsed);
 assert.equal(assessment.complete,false);
 assert.ok(assessment.missing.includes('adversario'));
});
test('Pós-jogo: relatório final 3-1 fornece dados reconhecidos e declara lacunas',()=>{
 const payload={kind:'matchDom',captureType:'post',url,club:'A.D.C.R. Pereira',title:'Relatório do jogo',
  text:['A.D.C.R. Pereira','3 - 1','União Desportiva de Leiria',
   'Relatório do Jogo','45%','Posse','55%','8','Remates','4',
   'Relatório dos Jogadores','GR R. Velasco 7.5',
   'Condições e Espectadores','Pontapé inicial: 2026-12-05'].join('\n')};
 assert.equal(routeTMCapture(payload,{type:'post'}),'post');
 const parsed=parseMatchReportCapture(payload,'A.D.C.R. Pereira');
 assert.equal(parsed.homeGoals,3);assert.equal(parsed.awayGoals,1);
 assert.equal(parsed.date,'2026-12-05');
 assert.deepEqual(parsed.stats.shots,{home:8,away:4});
 assert.equal(inspectTMExtraction('post',parsed).complete,true);
});
test('Pós-jogo: jogo a decorrer não cria resultado importado',()=>{
 const payload={url,title:'Live',text:'A.D.C.R. Pereira\n0 - 0\n00:00\nUnião Desportiva de Leiria'};
 assert.throws(()=>routeTMCapture(payload,{type:'post'}),/relatório final/i);
});
test('ecrã mantém um diagnóstico visível para capturas incompletas e evita corridas',()=>{
 const ui=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(ui,/function renderImportNotice\(\)/);
 assert.match(ui,/state\.importNotice=\{kind:audit\.complete\?'ready':'partial',type:'preview'/);
 assert.match(ui,/state\.importNotice=\{kind:audit\.complete\?'ready':'partial',type:'post'/);
 assert.match(ui,/let nativeImportBusy=false/);
 assert.match(ui,/if\(!isNative\|\|nativeImportBusy\)return/);
 assert.match(ui,/finally\{nativeImportBusy=false;\}/);
 assert.doesNotMatch(ui,/if\(!parsed\.opponent\)throw Error/);
});
