import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createMatchPlan,normalizeMatchPlan,sanitizeMatchPlans,evaluateMatchPlans} from '../src/match-plan.js';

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
