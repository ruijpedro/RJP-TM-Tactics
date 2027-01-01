import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const packageData=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
test('V2.1 usa uma versão superior à 2.0 publicada e mantém o identificador de armazenamento',()=>{
 const versionParts=packageData.version.split('.').map(Number);
 assert.equal(versionParts.length,3);
 assert.ok(versionParts.every(Number.isInteger));
 assert.ok(packageData.version.split('.').map(Number).reduce((n,v)=>n*1000+v,0)>=2001000,'Deve manter versão 2.1.0 ou posterior');
 assert.match(app,/const STORAGE='rjp_tm_tactics_v1'/);
 assert.match(app,/const TM_CAPTURE_KEY='rjp_tm_tactics_tm_capture_pending'/);
});
test('menu e navegação incluem novo Clube e Diretor 2.0, sem remover importações',()=>{
 assert.match(app,/data-tab="clube"/);
 assert.match(app,/data-tab="director"/);
 assert.match(app,/state\.tab==='clube'\?renderClubPanel\(result\)/);
 assert.match(app,/state\.tab==='director'\?renderDirector\(\)/);
 assert.match(app,/state\.tab==='importar'\?renderImportHub\(\)/);
 assert.match(app,/data-action="importTMPreview"/);
 assert.match(app,/data-action="importTMPost"/);
 assert.match(app,/TMBridge\.consumePreview\(\)/);
});
test('recupera perfis, ações e relatórios do Diretor, sem vendas automáticas',()=>{
 assert.match(app,/import \{directorReport,simulateSales\} from '\.\/director\.js'/);
 assert.match(app,/import \{valuationScenarios,renewalPlan\} from '\.\/renewal\.js'/);
 assert.match(app,/function renderDirector\(/);
 assert.match(app,/if\(action==='directorToggle'\)/);
 assert.match(app,/if\(action==='directorReset'\)/);
 assert.match(app,/if\(e\.target\.dataset\.directorId\)/);
 assert.match(app,/db\.directorProfiles=\{\.\.\.db\.directorProfiles,\[id\]:data\}/);
});
test('Clube apresenta dados guardados e explica origem e limites dos índices',()=>{
 assert.match(app,/function renderClubPanel\(/);
 assert.match(app,/clubDashboard\(db,formations\)/);
 assert.match(app,/Últimos jogos registados/);
 assert.match(app,/Comparar formações/);
 assert.match(app,/fora de posição natural/);
 assert.match(app,/não por época oficial do TM/);
});
