import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const ui=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
test('as três ações de Importar TM estão sempre no cabeçalho, independentemente do separador selecionado',()=>{
 const a=ui.indexOf('function renderImportHub(){');
 const b=ui.indexOf('function renderPostgameImport(){',a);
 assert.ok(a>=0&&b>a);
 const hub=ui.slice(a,b);
 assert.match(hub,/class="import-direct-actions"/);
 assert.match(hub,/data-action="importTMPreview"/);
 assert.match(hub,/data-action="importTMPost"/);
 assert.match(hub,/data-action="importStage" data-stage="plantel"/);
 assert.ok(hub.indexOf('data-action="importTMPost"')<hub.indexOf("stage==='preview'"),'botão de pós-jogo não pode depender do estado de Pré-jogo');
});
test('a ação Pós-jogo desencadeia a importação nativa e também existe no separador próprio',()=>{
 assert.match(ui,/if\(action==='importTMPost'\|\|action==='openTMReport'\)/);
 assert.match(ui,/beginTMMatchImport\('post'\)/);
 assert.match(ui,/function renderPostgameImport\(\)/);
 assert.match(ui,/data-action="parsePastedMatchReport"/);
});
test('em telemóvel os botões principais são apresentados em linhas independentes, sem esconder Pós-jogo',()=>{
 assert.match(css,/\.import-direct-actions\{display:grid/);
 assert.match(css,/@media\(max-width:680px\)\{\.import-direct-actions\{grid-template-columns:1fr/);
 assert.match(css,/\.import-direct-post\{/);
 assert.match(css,/\.import-direct:focus-visible\{/);
});
test('as importações preservam estado, histórico e dados do Diretor',()=>{
 assert.match(ui,/const STORAGE='rjp_tm_tactics_v1'/);
 assert.match(ui,/db\.matchHistory=sanitizeOwnMatches/);
 assert.match(ui,/function renderDirector\(/);
});
