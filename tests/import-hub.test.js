import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');

test('Importar TM tem Pré-jogo, Pós-jogo e Plantel na mesma interface',()=>{
 assert.match(source,/function renderImportHub\(/);
 assert.match(source,/item\('preview'/);
 assert.match(source,/item\('post'/);
 assert.match(source,/item\('plantel'/);
 assert.match(source,/data-stage=/);
 assert.match(source,/state\.tab==='importar'\?renderImportHub\(\)/);
 assert.match(source,/if\(action==='importStage'\)/);
});
test('capturas do Preview e do Relatório encaminhadas para o separador correto',()=>{
 assert.match(source,/state\.tab='importar';state\.importStage='preview';persist\(\);render\(\)/);
 assert.match(source,/state\.tab='importar';state\.importStage='post';render\(\)/);
 assert.match(source,/data-action="openImportPreview"/);
 assert.match(source,/data-action="openImportPost"/);
});
test('notas TM só são associadas por confirmação de identidade do jogador',()=>{
 assert.match(source,/if\(e\.target\.id==='matchRatingEvidenceForm'\)/);
 assert.match(source,/if\(!match\|\|!item\|\|!player\)/);
 assert.match(source,/normalizePlayerMatchRating\(/);
 assert.match(source,/reportEvidence\.sourceKind==='manual'/);
 assert.match(source,/if\(action==='compareLowForm'\)/);
});
test('não muda a aplicação instalada nem as chaves de armazenamento em nova versão',()=>{
 assert.match(source,/localStorage\.setItem\(STORAGE,JSON\.stringify\(db\)\)/);
 assert.match(source,/renderPlayerFormEvolution/);
 assert.match(source,/rotationAlerts\(db\.matchHistory,db\.players\)/);
});
