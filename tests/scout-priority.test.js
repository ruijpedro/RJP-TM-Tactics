import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,saveProfile} from '../src/matchups.js';
import {priorities} from '../src/scout-priority.js';
const preview=()=>({side:1,predicted:{sides:[{starters:['GR · A. Norte','D · J. Sul','A · A. Mar','A · C. Serra','MO · B. Rio','DM · L. Sol','M · F. Luz']},{starters:[]}]}});
test('sem plantel pede três setores, nunca atribui velocidades desconhecidas',()=>{
 const list=profiles(preview(),[]);
 const q=priorities(list);
 assert.deepEqual(q.map(c=>c.x.role),['A','MO','D']);
 assert.ok(list.some(x=>x.role==='MD'));
 assert.ok(q.every(c=>!c.reason.includes('/20')));
});
test('ficha parcial e adiamento fazem avançar a lista, sem quarto pedido',()=>{
 const e=preview();
 for(let n=3;n>0;n--){
  const q=priorities(profiles(e,[]),null,e.observed);
  assert.equal(q.length,n);
  saveProfile(e,q[0].x,n===3?{position:'F',pac:14}:{later:true});
 }
 assert.deepEqual(priorities(profiles(e,[]),null,e.observed),[]);
 assert.equal(profiles(e,[])[0].player.pac,14);
});
test('a ala direita rival confronta o lado esquerdo e uma ficha completa sai da fila',()=>{
 const p={name:'Bruno Rio',id:10,fp:'OM R',pac:18};
 const selection={starters:[{position:'DL',player:{name:'Lateral',pac:9}},{position:'DR',player:{name:'Outro',pac:8}}]};
 const q=priorities(profiles(preview(),[p]),selection);
 assert.match(q[0].reason,/Lateral tem 9.*esquerda/);
 assert.equal(q[0].x.player.id,10);
 assert.ok(priorities(profiles(preview(),[{...p,str:13,sta:15}]),selection).every(c=>c.x.player.id!==10));
});
test('avaliação distingue candidatos da mesma posição',()=>{
 const q=priorities(profiles(preview(),[{name:'Carlos Serra',id:3,fp:'F',rec:4.5}]));
 assert.equal(q[0].x.player.name,'Carlos Serra');
});
