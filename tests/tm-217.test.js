import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePreviewCapture} from '../src/preview.js';
import {routeTMCapture} from '../src/tm-capture-route.js';
const url='https://trophymanager.com/matches/123/',club='Clube A';
const text='GRB. Um\nMDO. Dois\nMD. Três\nSubA. Quatro\nClube A U.D.R.\n123456789\nOnze iniciais previstos\nQuestionável\nA UmB Dois\nNormalMentalidadeNormal\nEquilibradoEstilo de ataqueEquilibrado\nGRR. Cinco';
test('confronto sem separador, posições e táticas',()=>{
 assert.equal(routeTMCapture({url,text},{type:'preview',club}),'preview');
 const p=parsePreviewCapture({url,text},club);
 assert.deepEqual([p.opponent,p.date,p.venue],['U.D.R.','','']);
 assert.deepEqual(p.predicted.sides[0].starters,['GR · B. Um','MD · O. Dois','M · D. Três']);
 assert.equal(p.predicted.sides[0].subs.length,1);
 assert.equal(p.predicted.sides[1].starters.length,1);
 assert.deepEqual(p.predicted.doubts,['A Um','B Dois']);
 assert.equal(p.predicted.tactics.length,2);
});
test('resultados anteriores isolados, direto rejeitado',()=>{
 assert.equal(parsePreviewCapture({text:text+'\nConfrontos anteriores\n3-1'},club).opponent,'U.D.R.');
 assert.throws(()=>routeTMCapture({url,text:'Em direto\n'+text},{type:'preview'}));
 assert.equal(parsePreviewCapture({text},'Outro').opponent,'');
});
test('confronto explícito com o clube visitante mantém o adversário e o local',()=>{
 const p=parsePreviewCapture({url,text:text.replace('Clube A U.D.R.','U.D.R. vs Clube A')},club);
 assert.deepEqual([p.opponent,p.venue],['U.D.R.','fora']);
});
