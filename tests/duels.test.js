import test from 'node:test';
import assert from 'node:assert/strict';
import {flankReport,rivals} from '../src/duels.js';
const p=(id,pac,fp='D L',extra={})=>({name:'Atleta '+id,id,pac,fp,mar:15,tac:15,sta:13,str:14,condition:96,...extra});
const home=p('a',11),quick=p('b',17),wing=p('c',18,'OM R');
const lineup=(...bank)=>({starters:[{position:'DL',player:home}],bench:bank.map(player=>({player}))});
const away=[{position:'OMR',player:wing}];
test('direita rival enfrenta a esquerda e sugere lateral mais rápido',()=>{
 const rows=flankReport(lineup(quick),away);
 assert.equal(rows[0].gap,7);assert.equal(rows[0].swap.p.id,'b');assert.equal(rows[1].threat,undefined);
});
test('não trocar por indisponível, condição incerta ou defesa demasiado fraca',()=>{
 for(const item of [{inj:1},{ban:1},{condition:82},{condition:null},{mar:7},{tac:9},{fp:'GK'},{pac:13}]){
  assert.equal(flankReport(lineup({...quick,...item}),away)[0].swap,undefined);
 }
});
test('sem velocidade não há alerta inventado e o valor manual prevalece',()=>{
 assert.equal(flankReport(lineup(),[{...away[0],player:{...wing,pac:0}}])[0].gap,null);
 assert.equal(flankReport(lineup(quick),away,{R:{name:'Outro',pac:12}})[0].swap,undefined);
});
test('não confunde uma posição genérica nem usa outro nome',()=>{
 const preview={side:0,predicted:{sides:[{starters:[]},{starters:['M · A. Silva']}]}};
 const candidate={...wing,name:'António Silva'};
 assert.equal(rivals([candidate],preview,null)[0].position,'OMR');
 for(const fp of ['M C','M LR','M'])assert.equal(rivals([{...candidate,fp}],preview,null).length,0);
 assert.equal(rivals([candidate,{...candidate,id:'z',name:'André Silva'}],preview,null).length,0);
});
test('reconhece espaço para o nosso extremo contra o lateral oposto',()=>{
 const l=lineup();l.starters.push({position:'OML',player:p('d',18,'OM L')});
 assert.equal(flankReport(l,[{position:'DR',player:p('e',13,'D R')}])[0].attack.edge,5);
});
test('não repete a mesma alternativa nas duas alas',()=>{
 const l=lineup({...quick,fp:'D LR'});l.starters.push({position:'DR',player:p('f',11,'D R')});
 assert.equal(flankReport(l,[...away,{position:'OML',player:p('g',19,'OM L')}]).filter(r=>r.swap).length,1);
});
