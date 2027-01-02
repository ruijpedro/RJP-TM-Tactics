import test from 'node:test';
import assert from 'node:assert/strict';
import {percent,reviewFitness,atMatch,planFitness} from '../src/fitness-review.js';
import {normalizePlayerMatchRating} from '../src/player-form.js';
import {normalizeMatchPlan} from '../src/match-plan.js';
const player={name:'Luís Silva',id:'17',sta:8,str:15,pac:14,condition:98};
const rating=(fitness,rating=4.5)=>normalizePlayerMatchRating({playerId:player.id,playerName:player.name,rating,fitness,yellow:1,minutes:80});
const game=(i,fitness,score)=>({id:String(i),date:'2027-01-0'+i,opponent:'ABC',planId:'p'+i,playerRatings:[rating(fitness,score)]});
test('nota e cartões preservados, sem projetar o presente no passado',()=>{
 const m=game(1,null),r=m.playerRatings[0];
 assert.equal(r.minutes,80);assert.equal(r.yellow,1);
 assert.equal(reviewFitness(m,r,[m],[],player).value,null);
 assert.equal(percent(0),0);assert.equal(percent(''),null);assert.equal(percent(101),null);
 assert.equal(r.rating,4.5);
});
test('a condição confirmada prevalece sobre o plano e a data tem de coincidir',()=>{
 const m=game(1,null),r=m.playerRatings[0];
 const plan=normalizeMatchPlan({id:m.planId,matchDate:m.date,opponent:'ABC',formation:'4-4-2',index:77,fitness:planFitness([player]),starters:Array.from({length:11},(_,i)=>({id:String(i),name:'Jogador '+i,position:'M',score:75}))});
 assert.deepEqual(atMatch(m,r,[plan]),{value:98,source:'plano'});
 assert.equal(atMatch(m,r,[{...plan,matchDate:'2027-03-01'}]).value,null);
 assert.deepEqual(atMatch(m,rating(83),[plan]),{value:83,source:'jogo'});
});
test('médias individuais exigem dois jogos por grupo e excluem datas futuras',()=>{
 const a=[game(1,82,4),game(2,95,7),game(3,90,8),game(4,86,4.6),game(5,96,10)];
 const view=i=>reviewFitness(a[i],a[i].playerRatings[0],a,[],player);
 assert.equal(view(2).compare,null);
 assert.deepEqual(view(3).compare,{nLow:2,nHigh:2,low:4.3,high:7.5});
 assert.match(view(3).tips.join(' '),/recuperação/);
 assert.match(view(3).tips.join(' '),/resistência/);
});
test('não mistura dados do plano com registos de jogo',()=>{
 const a=[game(1,null,4),game(2,95,7),game(3,90,8),game(4,86,4.6)];
 const plans=[{id:'p1',matchDate:a[0].date,opponent:'ABC',fitness:[{id:'17',condition:80}]}];
 assert.equal(reviewFitness(a[3],a[3].playerRatings[0],a,plans,player).compare,null);
});
