import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,saveProfile,central,deadBalls} from '../src/matchups.js';
const p=(id,m={})=>({id,name:'Jogador '+id,fp:'D C',mar:13,pos:14,tac:14,pac:12,hea:14,str:13,condition:96,...m});
const slot=(position,player)=>({position,player});
const preview=()=>({side:1,predicted:{sides:[{starters:['GR · A. Silva','D · J. Sul','A · A. Norte','MO · P. Rio']},{starters:[]}]}});
test('pede primeiro o avançado e guarda dados parciais sem criar valores',()=>{
 const e=preview(),a=profiles(e,[])[0];
 assert.equal(a.player.name,'A. Norte');
 saveProfile(e,a,{position:'F',pac:'18',fin:'16'});
 assert.deepEqual(profiles(e,[])[0].missing,['str','hea']);
 saveProfile(e,a,{later:true});
 assert.equal(profiles(e,[])[0].later,true);
 assert.equal(profiles(e,[])[0].player.pac,18);
 assert.throws(()=>saveProfile(e,a,{position:'F',pac:21}));
 assert.throws(()=>saveProfile(e,a,{position:'DC'}));
 saveProfile(e,a,{position:'F',pac:18,hea:13,str:14,fin:16});
 assert.deepEqual(profiles(e,[])[0].missing,[]);
 assert.equal(profiles(preview(),[])[0].player.pac,undefined);
});
test('respeita nomes ambíguos e lados desconhecidos',()=>{
 const a=p('a',{name:'José Sul',fp:'D LR'});
 const b=p('b',{name:'João Sul',fp:'D C'});
 assert.equal(profiles(preview(),[a]).at(-1).position,'');
 assert.equal(profiles(preview(),[a,b]).at(-1).position,'');
 assert.equal(profiles(preview(),[b]).at(-1).position,'DC');
});
test('substituição central respeita reservas de outras trocas e indisponibilidades',()=>{
 const sub=p('b',{pac:17}),lineup={starters:[slot('DC',p('a'))],bench:[{player:sub}]};
 const rivals=[slot('F',{pac:19})];
 assert.equal(central(lineup,rivals)[0].swap.id,'b');
 assert.equal(central(lineup,rivals,[{swap:{p:sub}}])[0].swap,undefined);
 sub.inj=1;
 assert.equal(central(lineup,rivals)[0].swap,undefined);
 assert.deepEqual(central(lineup,[slot('F',{})]),[]);
});
test('avançado e meio campo comparam atributos complementares',()=>{
 const lineup={starters:[slot('DMC',p('d',{tac:11})),slot('F',p('f',{fin:19}))]};
 const rows=central(lineup,[slot('OMC',{tec:17}),slot('DC',{mar:12})]);
 assert.deepEqual(rows.map(x=>[x.k,x.q]),[['fin','mar'],['tac','tec']]);
});
test('bolas paradas não repetem executante e excluem guarda-redes',()=>{
 const r=deadBalls({starters:[slot('GK',p('g',{set:20})),slot('MC',p('m',{set:18,hea:20})),slot('F',p('f',{hea:18})),slot('DC',p('c',{hea:17}))]});
 assert.equal(r.taker.id,'m');
 assert.deepEqual(r.targets.map(x=>x.id),['f','c']);
 assert.equal(deadBalls({starters:[]}).taker,undefined);
});
