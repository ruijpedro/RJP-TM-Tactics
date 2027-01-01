import test from 'node:test';
import assert from 'node:assert/strict';
import {identify,scout,compareXI,snapshot} from '../src/preview-scout.js';
import {createMatchPlan,sanitizeMatchPlans} from '../src/match-plan.js';
const roster=['Alves','Brito','Campos','Dias','Esteves','Faria','Gomes','Henriques','Inácio','Jesus','Lima','Maia'].map((n,id)=>({name:'Rui '+n,id:String(id)}));
const side=(pos,own)=>({starters:pos.split(' ').map((p,i)=>p+' · '+(own?roster[i].name.replace('Rui ','R. '):'B. Jogador')),subs:[]});
const predicted={sides:[side('GR D D D MD M M M M A A',false),side('GR D D D MD MD M M M MO A',true)],tactics:['Normal'],doubts:['R Dias']};
const lineup={name:'alternativa',average:80,starters:roster.slice(1).map(player=>({position:'DC',score:80,player})),bench:[]};
test('listas invertidas, acentos e posições',()=>{
 const r=identify(predicted,roster);
 assert.equal(r.auto,1);
 assert.deepEqual(r.sides.map(s=>s.shape),['3-1-4-2','3-2-3-1-1']);
 assert.equal(identify({sides:[...predicted.sides].reverse()},roster).auto,0);
});
test('não escolhe com uma pista ou empate e exclui homónimos',()=>{
 assert.equal(identify(predicted,roster.slice(0,1)).auto,-1);
 assert.equal(identify({sides:[predicted.sides[1],predicted.sides[1]]},roster).auto,-1);
 const players=[...roster,{id:'x',name:'Rafael Dias'}];
 const r=scout(predicted,players,1,lineup);
 assert.equal(r.ours.hits,10); assert.deepEqual(r.comparison.extra,[]);
});
test('comparação, alerta e cobertura defensiva',()=>{
 const r=scout(predicted,roster,1,lineup,predicted.doubts);
 assert.deepEqual(r.watch,['Rui Dias']);
 assert.deepEqual(r.comparison,{known:11,hits:10,extra:['Rui Maia']});
 assert.ok(r.advice.some(t=>t.includes('cobertura')));
});
test('plano preserva previsões e os IDs mesmo depois de alterações no plantel',()=>{
 const data={opponent:'Visitado',matchDate:'2027-01-03'};
 const op={name:data.opponent,date:data.matchDate,venue:'fora',previewEvidence:{predicted,opponent:data.opponent,date:data.matchDate,venue:'fora',side:1}};
 const plan=createMatchPlan({...data,id:'teste',lineup});
 assert.equal(sanitizeMatchPlans([plan])[0].preview,undefined);
 plan.preview=snapshot(op,data,roster);
 const saved=sanitizeMatchPlans(JSON.parse(JSON.stringify([plan])))[0];
 assert.equal(saved.preview.shape,'3-2-3-1-1');
 assert.equal(compareXI(saved.preview.ids,roster.slice(0,11)).hits,11);
 assert.equal(snapshot(op,{...data,matchDate:'2027-02-01'},roster),undefined);
 assert.equal(snapshot({...op,name:'Outro'},data,roster),undefined);
});
test('sem onze completo não atribui esquema',()=>{
 const p={sides:[{starters:predicted.sides[0].starters.slice(0,3)},predicted.sides[1]]};
 assert.equal(scout(p,roster,1,lineup).rival.valid,false);
});
