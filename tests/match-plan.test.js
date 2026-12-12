import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createMatchPlan,normalizeMatchPlan,sanitizeMatchPlans,evaluateMatchPlans,compareActualEleven} from '../src/match-plan.js';

const sample={
 name:'4-3-3',average:82.4,
 starters:Array.from({length:11},(_,i)=>({player:{id:'tm'+i,name:'Jogador '+i},position:i===0?'GK':i<5?'DC':'MC',score:80+i}))
};
const p=createMatchPlan({id:'plan-1',opponent:'Atlético Norte',matchDate:'2026-12-13',lineup:sample,capturedAt:'2026-12-12T19:00:00Z'});
test('guarda fotografia imutável do onze recomendado com IDs e índice',()=>{
 assert.equal(p.starters.length,11);assert.equal(p.index,82.4);
 sample.starters[0].player.name='MUDADO';
 assert.equal(p.starters[0].name,'Jogador 0');
 assert.equal(p.matchDate,'2026-12-13');
});
test('recusa duplicação de titulares, índice inválido e onze incompleto',()=>{
 assert.throws(()=>normalizeMatchPlan({...p,starters:p.starters.slice(1)}));
 assert.throws(()=>normalizeMatchPlan({...p,index:101}));
 assert.throws(()=>normalizeMatchPlan({...p,matchDate:'2026-02-30'}));
 assert.throws(()=>normalizeMatchPlan({...p,starters:p.starters.map((x,i)=>i===1?{...x,id:'tm0'}:x)}));
});
test('preserva planos válidos e remove duplicados, com limite',()=>{
 assert.equal(sanitizeMatchPlans([p,{...p,opponent:'Duplicado'},{...p,id:'a2'}]).length,2);
 assert.equal(sanitizeMatchPlans([p,{...p,starters:[]}]).length,1);
});
test('compara sistema recomendado e utilizado sem inferir êxito do motor',()=>{
 const matches=[{id:'m1',date:'2026-12-13',opponent:'Atlético Norte',formation:'4-3-3',planId:'plan-1',gf:0,ga:3}];
 const stats=evaluateMatchPlans([p],matches);
 assert.equal(stats.total,1);assert.equal(stats.linked,1);
 assert.equal(stats.followed,1);assert.equal(stats.pending,0);
 assert.equal(stats.rows[0].outcome,'derrota');
 assert.match(stats.note,/não confirma/);
 const changed=evaluateMatchPlans([p],[{...matches[0],formation:'4-4-2'}]);
 assert.equal(changed.changed,1);assert.equal(changed.followed,0);
});
test('jogos anteriores sem plano e referências inválidas não geram correspondências',()=>{
 const m={date:'2026-12-13',formation:'4-3-3',gf:2,ga:1};
 const stats=evaluateMatchPlans([p],[m,{...m,planId:'inexistente'}]);
 assert.equal(stats.pending,1);
 assert.equal(stats.linked,0);
});
test('app mantém planos e histórico em backups e nas ações de resultados',()=>{
 const s=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(s,/db\.matchPlans/);
 assert.match(s,/sanitizeMatchPlans\(d\.matchPlans\)/);
 assert.match(s,/pregamePlanForm/);
 assert.match(s,/planId/);
});

test('confirma os mesmos 11 por identidade, não pela ordem da lista',()=>{
 const actual=[...p.starters].reverse().map(x=>({id:x.id,name:x.name}));
 const diff=compareActualEleven(p,actual);
 assert.equal(diff.sameEleven,true);
 assert.equal(diff.common,11);
 assert.equal(diff.changes,0);
 const record=evaluateMatchPlans([p],[{id:'m1',date:p.matchDate,opponent:p.opponent,
  formation:'4-3-3',planId:p.id,gf:0,ga:4,actualStarters:actual}]);
 assert.equal(record.actualCompared,1);
 assert.equal(record.actualIdentical,1);
 assert.equal(record.rows[0].outcome,'derrota');
});
test('deteta substituições reais e não confunde alteração de formação com titulares',()=>{
 const actual=p.starters.slice(0,9).map(x=>({id:x.id,name:x.name}));
 actual.push({id:'extra1',name:'Novo A'},{id:'extra2',name:'Novo B'});
 const compared=evaluateMatchPlans([p],[{id:'m1',date:p.matchDate,opponent:p.opponent,
  formation:'4-3-3',planId:p.id,gf:3,ga:0,actualStarters:actual}]);
 assert.equal(compared.followed,1);
 assert.equal(compared.actualDifferent,1);
 assert.equal(compared.rows[0].actualEleven.common,9);
 assert.deepEqual(compared.rows[0].actualEleven.added.map(x=>x.name),['Novo A','Novo B']);
 assert.equal(compared.rows[0].actualEleven.removed.length,2);
});
test('sem onze real confirmado não é falsamente contado como onze idêntico',()=>{
 const rows=evaluateMatchPlans([p],[{id:'m1',date:p.matchDate,opponent:p.opponent,
  formation:'4-3-3',planId:p.id,gf:1,ga:0}]);
 assert.equal(rows.actualUnverified,1);
 assert.equal(rows.actualCompared,0);
 assert.equal(rows.actualIdentical,0);
 assert.equal(rows.rows[0].actualEleven,null);
});
test('interface apresenta o editor, exige confirmação e preserva os titulares nos backups',()=>{
 const code=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(code,/id="actualElevenForm"/);
 assert.match(code,/normalizeActualStarters\(/);
 assert.match(code,/data-action="editActualEleven"/);
 assert.match(code,/db\.matchHistory=sanitizeOwnMatches/);
});

test('captura assistida reutiliza navegador TM sem confirmar automaticamente os titulares',()=>{
 const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(source,/TM_CAPTURE_KEY/);
 assert.match(source,/importActualElevenTM/);
 assert.match(source,/matchPageLineupCandidates\(/);
 assert.match(source,/actualElevenSuggestion/);
 assert.match(source,/importActualElevenTM[\s\S]*?openTM\('home'\)/);
 assert.match(source,/data-action="openTMUpcoming"/);
});
