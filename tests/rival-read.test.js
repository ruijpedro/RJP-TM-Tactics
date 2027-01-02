import test from 'node:test';
import assert from 'node:assert/strict';
import {readRival,validRequest,scopeOf} from '../src/rival-read.js';
import {parseMarketProfile} from '../src/market-profile.js';
import {profiles,saveProfile} from '../src/matchups.js';
const e={opponent:'Visitante',date:'2027-01-03',side:1,predicted:{sides:[{starters:['A · J. Sul','D · B. Norte']},{starters:[]}]}};
const list=profiles(e,[]),key=list[0].key;
const payload={kind:'marketPlayer',url:'https://trophymanager.com/players/123/Joao-Sul/',id:'123',rows:[[{text:'Pace'},{icons:['silver']},{text:'Força'},{classes:['gold']}]]};
test('perfil individual só altera o jogo após confirmação',()=>{
 const draft=readRival(list,key,payload);
 assert.deepEqual(draft.values,{pac:19,str:20});
 assert.equal(e.observed,undefined);
 const copy=structuredClone(e);
 saveProfile(copy,list[0],{...draft.values,position:'F'});
 assert.deepEqual(profiles(copy,[])[0].missing,['hea','fin']);
 assert.equal(parseMarketProfile(payload).pac,19);
});
test('texto PT e EN limita os campos à posição',()=>{
 assert.deepEqual(readRival(list,key,'João Sul\nVelocidade: 14\nStrength\n15\nPasse 16\nFinalização 21').values,{pac:14,str:15});
});
test('recusa nomes ambíguos, errados ou valores contraditórios',()=>{
 for(const t of ['José Norte\nPace 15','J. Sul\nPace 13\nVelocidade 15','J. Sul\nForça 0'])assert.throws(()=>readRival(list,key,t));
 assert.throws(()=>readRival([...list,{...list[0],key:'outro'}],key,payload));
});
test('recusa outra origem e identificadores diferentes',()=>{
 assert.throws(()=>readRival(list,key,{...payload,url:'https://example.org/players/123/Joao-Sul/'}));
 assert.throws(()=>readRival([{...list[0],player:{id:99,name:'João Sul'}}],key,payload));
});
test('limita o pedido ao jogo e aos 15 minutos seguintes',()=>{
 const r={key,time:1000,scope:scopeOf(e)};
 assert.ok(validRequest(r,e,1001));
 assert.ok(!validRequest(r,e,901000));
 assert.ok(!validRequest(r,{...e,date:'outro'},1001));
});
