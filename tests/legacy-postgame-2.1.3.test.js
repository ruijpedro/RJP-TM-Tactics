import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parsePastedMatchReport} from '../src/tm-match-report.js';
import {inspectTMExtraction} from '../src/tm-import-status.js';
import {routeTMCapture} from '../src/tm-capture-route.js';
const app=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');

test('na APK antiga, Ler antevisão pode ser encaminhado como Pós-jogo por intenção já registada',()=>{
 const payload={url:'https://trophymanager.com/matches/100',title:'Jogo concluído',
  text:'A.D.C.R.Pereira\n0 - 1\nRival\nRelatório do Jogo\nPosse 54%\nRelatório dos Jogadores'};
 assert.equal(routeTMCapture(payload,{type:'post'}),'post');
 assert.match(app,/if\(type==='post'&&!state\.nativeFocusedImport&&!window\.confirm\(/);
 assert.match(app,/«⇩ Ler antevisão»/);
 assert.match(app,/localStorage\.setItem\(TM_CAPTURE_KEY,JSON\.stringify\(\{type,createdAt:Date\.now\(\)\}\)\)/);
 assert.match(app,/routeTMCapture\(payload,pending\|\|\{\}\)/);
});
test('Pós-jogo por texto copiado acessível no ecrã, não escondido em detalhes',()=>{
 const a=app.indexOf('function renderPostgameImport(){');
 const b=app.indexOf('function renderImport(){',a);
 assert.ok(a>=0&&b>a);
 const panel=app.slice(a,b);
 assert.match(panel,/class="tm-post-paste"/);
 assert.match(panel,/data-action="pasteClipboardPost"/);
 assert.match(panel,/id="matchReportPaste"/);
 assert.match(panel,/data-action="parsePastedMatchReport"/);
 assert.doesNotMatch(panel,/<details>/);
});
test('Android sem acesso à área de transferência tem opção de colagem manual',()=>{
 assert.match(app,/if\(action==='pasteClipboardPost'\)/);
 assert.match(app,/navigator\.clipboard\.readText\(\)/);
 assert.match(app,/if\(!navigator\.clipboard\?\.readText\)/);
 assert.match(app,/field\.focus\(\)/);
 assert.match(app,/if\(action==='parsePastedMatchReport'\)/);
 assert.match(app,/inspectTMExtraction\('post',parsed\)/);
});
test('texto colado de relatório final cria apenas rascunho com origem manual',()=>{
 const text=['A.D.C.R.Pereira','0 - 1','Rival',
 'Relatório do Jogo','54%','Posse','46%',
 'Relatório dos Jogadores','GR José Teste 7.5',
 'Pontapé inicial: 2026-12-01'].join('\n');
 const parsed=parsePastedMatchReport(text,'A.D.C.R.Pereira');
 assert.equal(parsed.sourceKind,'manual');
 assert.equal(parsed.sourceUrl,'');
 assert.equal(parsed.homeGoals,0);
 assert.equal(parsed.awayGoals,1);
 assert.equal(parsed.date,'2026-12-01');
 assert.ok(inspectTMExtraction('post',parsed).fields.resultado);
 assert.match(app,/id="matchReportForm"/);
 assert.match(app,/if\(e\.target\.id==='matchReportForm'\)/);
});
test('texto colado não passa por relatório terminado sem as duas secções',()=>{
 assert.throws(()=>parsePastedMatchReport('0 - 1\nRelatório do Jogo'),'relatório final');
});
